// Builds site/sources.json (every link in the library, by publication) and site/templates.json.
import { readFileSync as r, writeFileSync as w } from "node:fs";
import { kindOf } from "./kinds.mjs";
const R = new URL("../../", import.meta.url).pathname;
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const m = new Map();
for (const s of JSON.parse(r(R + "site/stories.json", "utf8"))) for (const c of s.src) { const k = host(c.u); if (!k) continue; if (!m.has(k)) m.set(k, [k, kindOf(k), []]); m.get(k)[2].push([s.id, c.t, c.u]); }
w(R + "site/sources.json", JSON.stringify([...m.values()].sort((a, b) => b[2].length - a[2].length || a[0].localeCompare(b[0]))));
w(R + "site/templates.json", JSON.stringify(JSON.parse(r(R + "scripts/look/templates.json", "utf8"))));
