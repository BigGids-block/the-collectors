// Network check: every source URL must load, and each proof figure must appear on its page.
import fs from "node:fs";
const stories = JSON.parse(fs.readFileSync(new URL("./data/stories.json", import.meta.url)));
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/&#160;|&nbsp;/g, " ").replace(/&amp;/g,"&").replace(/\s+/g, " ").toLowerCase();
const cache = new Map();
async function get(u) {
  if (cache.has(u)) return cache.get(u);
  const once = () => fetch(u, { redirect: "follow", signal: AbortSignal.timeout(30000), headers: { "user-agent": "Mozilla/5.0 story-archive-verify" } }).then(async (r) => ({ ok: r.ok, status: r.status, text: strip(await r.text()) }));
  const p = (async () => { for (let i = 0; i < 3; i++) { try { return await once(); } catch (e) { if (i === 2) return { ok: false, status: String(e), text: "" }; } } })();
  cache.set(u, p); return p;
}
let bad = 0;
for (const s of stories) {
  for (const src of s.sources) {
    const r = await get(src.url);
    if (!r.ok) { bad++; console.log("FAIL load", s.id, r.status, src.url); }
  }
  if (s.proof) {
    const r = await get(s.proof.url);
    if (!r.text.includes(s.proof.verify.toLowerCase())) { bad++; console.log("FAIL proof", s.id, JSON.stringify(s.proof.verify)); }
  }
}
console.log(bad ? `${bad} problem(s)` : `OK: ${stories.length} stories, all sources load and proof figures found`);
process.exit(bad ? 1 : 0);
