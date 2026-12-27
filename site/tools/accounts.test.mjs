// Login and saved stories against a real local D1 database. Google is stood in for by a key made here.
// Run with `npm test` inside site/.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { getPlatformProxy } from "wrangler";
import { handleAccounts } from "../lib/accounts.mjs";

const O = "https://readthecollectors.com";
const CLIENT = "test-client";
const storyIds = new Set(["nike-2018", "patagonia-2011", "nubank-2013"]);
const b64 = (v) => Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64url");
const algo = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) };
let proxy, env, good, evil, load;

before(async () => {
  proxy = await getPlatformProxy({ persist: false, configPath: new URL("../wrangler.jsonc", import.meta.url).pathname });
  env = { DB: proxy.env.DB, GOOGLE_CLIENT_ID: CLIENT };
  good = await crypto.subtle.generateKey(algo, true, ["sign", "verify"]);
  evil = await crypto.subtle.generateKey(algo, true, ["sign", "verify"]);
  const jwk = { ...(await crypto.subtle.exportKey("jwk", good.publicKey)), kid: "k1" };
  load = async () => Response.json({ keys: [jwk] });
});
after(() => proxy.dispose());

const call = (path, init = {}) => handleAccounts(new Request(O + path, { redirect: "manual", ...init }), env, { storyIds, load });
const cookieOf = (res, name) => res.headers.getSetCookie().find((c) => c.startsWith(name + "="))?.split(";")[0];

async function login({ claims = {}, key = good, next = "", state, flowCookie } = {}) {
  const begin = await call("/auth/google" + (next && `?next=${encodeURIComponent(next)}`));
  const to = new URL(begin.headers.get("location"));
  assert.equal(to.searchParams.get("redirect_uri"), O + "/auth/callback");
  const c = { iss: "https://accounts.google.com", aud: CLIENT, sub: "g1", email: "ada@example.com", email_verified: true, name: "Ada Obi", exp: Date.now() / 1000 + 600, nonce: to.searchParams.get("nonce"), ...claims };
  const body = `${b64({ alg: "RS256", kid: "k1" })}.${b64(c)}`;
  const sig = Buffer.from(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key.privateKey, new TextEncoder().encode(body))).toString("base64url");
  return call("/auth/callback", {
    method: "POST",
    headers: { cookie: flowCookie ?? cookieOf(begin, "__Host-tc-login"), origin: "https://accounts.google.com" },
    body: new URLSearchParams({ id_token: `${body}.${sig}`, state: state ?? to.searchParams.get("state") }),
  });
}
const session = async (opt) => cookieOf(await login(opt), "__Host-tc-session");
const api = (cookie, path, method = "GET", body, origin = O) => call(path, { method, headers: { cookie, origin }, body: body && JSON.stringify(body) });

test("logs in, returns to the story, and keeps saved stories across devices", async () => {
  const res = await login({ next: "story-nike-2018" });
  assert.equal(res.headers.get("location"), "/#story-nike-2018");
  const phone = cookieOf(res, "__Host-tc-session"), laptop = await session();
  await api(phone, "/api/saved", "POST", { add: ["nike-2018", "nubank-2013", "made-up"] });
  await api(phone, "/api/saved", "POST", { remove: ["nubank-2013"] });
  assert.deepEqual(await (await api(laptop, "/api/me")).json(), { user: { email: "ada@example.com", name: "Ada Obi" }, saved: ["nike-2018"] });
});

test("refuses forged, stale or misdirected logins", async () => {
  const bad = [
    { key: evil }, { claims: { aud: "someone-else" } }, { claims: { iss: "https://evil.example" } }, { claims: { exp: 1 } },
    { claims: { nonce: "old" } }, { claims: { email_verified: false } }, { state: "wrong" }, { flowCookie: "" },
  ];
  for (const b of bad) {
    const res = await login(b);
    assert.equal(res.headers.get("location"), "/?login=failed#login", JSON.stringify(b));
    assert.equal(cookieOf(res, "__Host-tc-session"), undefined);
  }
});

test("never sends people to another site after login", async () => {
  assert.equal((await login({ next: "//evil.example" })).headers.get("location"), "/#saved");
});

test("keeps accounts apart and refuses other sites and strangers", async () => {
  const other = await session({ claims: { sub: "g2", email: "b@example.com" } });
  assert.deepEqual((await (await api(other, "/api/me")).json()).saved, []);
  assert.equal((await api(other, "/api/saved", "POST", { add: ["nike-2018"] }, "https://evil.example")).status, 403);
  assert.equal((await api("", "/api/me")).status, 401);
  assert.equal((await api("__Host-tc-session=guess", "/api/me")).status, 401);
});

test("log out ends one session; delete removes everything", async () => {
  const a = await session(), b = await session();
  await api(a, "/api/logout", "POST");
  assert.equal((await api(a, "/api/me")).status, 401);
  assert.equal((await api(b, "/api/me")).status, 200);
  await api(b, "/api/me", "DELETE");
  assert.equal((await api(b, "/api/me")).status, 401);
  const left = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM users WHERE google_sub='g1') + (SELECT COUNT(*) FROM saved) AS n").first();
  assert.equal(left.n, 0);
});

test("without a Google client ID, login says it is off", async () => {
  const res = await handleAccounts(new Request(O + "/auth/google"), { DB: env.DB, GOOGLE_CLIENT_ID: "" }, { storyIds });
  assert.equal(res.headers.get("location"), "/?login=off#login");
});
