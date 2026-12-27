// Accounts for readthecollectors.com: sign in with Google, keep saved stories.
// Runs in the Cloudflare Worker (site/worker.js) and stores three small tables in D1 (binding DB).
// The Google client ID is public, so it lives in wrangler.jsonc. No client secret is needed: Google posts
// a signed ID token back to /auth/callback and we check the signature against Google's public keys.
const DAY = 86400;
const SESSION_DAYS = 90;
const MAX_SAVED = 1000;
const JWKS = "https://www.googleapis.com/oauth2/v3/certs";
const SESSION = "__Host-tc-session";
const FLOW = "__Host-tc-login";

const now = () => Math.floor(Date.now() / 1000);
const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const parse = (s) => JSON.parse(new TextDecoder().decode(unb64(s)));
const random = () => b64url(crypto.getRandomValues(new Uint8Array(32)));
const sha = async (s) => b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });
const cookies = (req) => Object.fromEntries((req.headers.get("cookie") || "").split(/;\s*/).filter(Boolean).map((c) => {
  const i = c.indexOf("=");
  return [c.slice(0, i), c.slice(i + 1)];
}));
const redirect = (location, set = []) => {
  const headers = new Headers({ location, "cache-control": "no-store" });
  for (const c of set) headers.append("set-cookie", c);
  return new Response(null, { status: 303, headers });
};
const sessionCookie = (value, age) => `${SESSION}=${value}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Lax`;
// tc-in carries no secret: it only tells the page whether asking /api/me is worth a request.
const hintCookie = (age) => `tc-in=1; Path=/; Max-Age=${age}; Secure; SameSite=Lax`;
const clearFlow = `${FLOW}=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=None`;

let tablesReady = false;
async function tables(db) {
  if (tablesReady) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, google_sub TEXT UNIQUE NOT NULL, email TEXT NOT NULL, name TEXT NOT NULL, created INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS saved (user_id TEXT NOT NULL, story_id TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (user_id, story_id))"),
  ]);
  tablesReady = true;
}

let keys = null;
async function googleKey(kid, load) {
  const find = () => keys?.list.find((k) => k.kid === kid);
  if (!find() || Date.now() - keys.at > 3600_000) keys = { at: Date.now(), list: (await (await load(JWKS)).json()).keys };
  return find();
}

export async function verifyIdToken(token, { clientId, nonceHash, load = fetch }) {
  const [h, p, s, extra] = String(token).split(".");
  if (!s || extra !== undefined) throw new Error("malformed token");
  const head = parse(h);
  if (head.alg !== "RS256") throw new Error("unexpected algorithm");
  const jwk = await googleKey(head.kid, load);
  if (!jwk) throw new Error("unknown key");
  const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, unb64(s), new TextEncoder().encode(`${h}.${p}`)))) throw new Error("bad signature");
  const c = parse(p);
  if (!["https://accounts.google.com", "accounts.google.com"].includes(c.iss)) throw new Error("wrong issuer");
  if (c.aud !== clientId) throw new Error("wrong audience");
  if (!(c.exp > now() - 60)) throw new Error("expired");
  if (c.nonce !== nonceHash) throw new Error("wrong nonce");
  if (!c.sub || !c.email || c.email_verified !== true) throw new Error("no verified email");
  return c;
}

async function start(url, env) {
  if (!env.GOOGLE_CLIENT_ID || !env.DB) return redirect("/?login=off#login");
  const secret = random();
  const next = /^[\w-]{1,100}$/.test(url.searchParams.get("next") || "") ? url.searchParams.get("next") : "saved";
  const to = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  to.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID, redirect_uri: `${url.origin}/auth/callback`, response_type: "id_token", response_mode: "form_post",
    scope: "openid email profile", state: await sha(`state.${secret}`), nonce: await sha(`nonce.${secret}`), prompt: "select_account",
  });
  // SameSite=None because Google returns with a cross-site POST.
  return redirect(to.href, [`${FLOW}=${secret}.${next}; Path=/; Max-Age=600; Secure; HttpOnly; SameSite=None`]);
}

async function callback(request, env, load) {
  try {
    const form = await request.formData();
    const [secret, next] = (cookies(request)[FLOW] || "").split(".");
    if (form.get("error") === "access_denied") return redirect("/#login", [clearFlow]);
    if (!secret || form.get("state") !== (await sha(`state.${secret}`))) throw new Error("login did not start here");
    const c = await verifyIdToken(form.get("id_token"), { clientId: env.GOOGLE_CLIENT_ID, nonceHash: await sha(`nonce.${secret}`), load });
    await tables(env.DB);
    const user = await env.DB.prepare(
      "INSERT INTO users (id, google_sub, email, name, created) VALUES (?, ?, ?, ?, ?) ON CONFLICT(google_sub) DO UPDATE SET email = excluded.email, name = excluded.name RETURNING id",
    ).bind(crypto.randomUUID(), c.sub, c.email, String(c.name || c.email).slice(0, 120), now()).first();
    const token = random();
    await env.DB.batch([
      env.DB.prepare("DELETE FROM sessions WHERE expires < ?").bind(now()),
      env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires) VALUES (?, ?, ?)").bind(await sha(token), user.id, now() + SESSION_DAYS * DAY),
    ]);
    return redirect(`/#${/^[\w-]{1,100}$/.test(next || "") ? next : "saved"}`, [sessionCookie(token, SESSION_DAYS * DAY), hintCookie(SESSION_DAYS * DAY), clearFlow]);
  } catch (e) {
    console.error("login failed:", e.message);
    return redirect("/?login=failed#login", [clearFlow]);
  }
}

export const isAccountPath = (path) => path.startsWith("/auth/") || ["/api/me", "/api/saved", "/api/logout"].includes(path);

export async function handleAccounts(request, env, { storyIds, load = fetch } = {}) {
  const url = new URL(request.url);
  const at = `${request.method} ${url.pathname}`;
  if (at === "GET /auth/google") return start(url, env);
  if (at === "POST /auth/callback") return env.DB ? callback(request, env, load) : redirect("/?login=off#login");
  if (!url.pathname.startsWith("/api/")) return redirect("/#login");

  // Only our own pages may change anything.
  if (request.method !== "GET" && request.headers.get("origin") !== url.origin) return json({ error: "origin" }, 403);
  const signedOut = (status = 401) => {
    const headers = new Headers({ "content-type": "application/json", "cache-control": "no-store" });
    for (const c of [sessionCookie("", 0), hintCookie(0)]) headers.append("set-cookie", c);
    return new Response(JSON.stringify({ user: null }), { status, headers });
  };
  const token = cookies(request)[SESSION];
  if (!token || !env.DB) return signedOut();
  await tables(env.DB);
  const hash = await sha(token);
  const user = await env.DB.prepare("SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires > ?").bind(hash, now()).first();
  if (!user) return signedOut();
  const savedIds = async () => (await env.DB.prepare("SELECT story_id FROM saved WHERE user_id = ? ORDER BY at, rowid").bind(user.id).all()).results.map((r) => r.story_id);

  if (at === "GET /api/me") return json({ user: { email: user.email, name: user.name }, saved: await savedIds() });
  if (at === "POST /api/logout") {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(hash).run();
    return signedOut(200);
  }
  if (at === "DELETE /api/me") {
    await env.DB.batch(["DELETE FROM saved WHERE user_id = ?", "DELETE FROM sessions WHERE user_id = ?", "DELETE FROM users WHERE id = ?"].map((q) => env.DB.prepare(q).bind(user.id)));
    return signedOut(200);
  }
  if (at === "POST /api/saved") {
    const body = await request.json().catch(() => ({}));
    const list = (v) => [...new Set(Array.isArray(v) ? v : [])].filter((id) => storyIds.has(id)).slice(0, 200);
    const work = [
      ...list(body.add).map((id) => env.DB.prepare("INSERT OR IGNORE INTO saved (user_id, story_id, at) SELECT ?1, ?2, ?3 WHERE (SELECT COUNT(*) FROM saved WHERE user_id = ?1) < ?4").bind(user.id, id, now(), MAX_SAVED)),
      ...list(body.remove).map((id) => env.DB.prepare("DELETE FROM saved WHERE user_id = ? AND story_id = ?").bind(user.id, id)),
    ];
    if (work.length) await env.DB.batch(work);
    return json({ saved: await savedIds() });
  }
  return json({ error: "not found" }, 404);
}
