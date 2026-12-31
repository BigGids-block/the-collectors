// Sources and templates for the preview, taken from the live site's own code so the two never disagree.
import { readFileSync as r, writeFileSync as w } from "node:fs";
const R = new URL("../../", import.meta.url).pathname;
const x = r(R + "site/explore.js", "utf8"), h = r(R + "site/index.html", "utf8");
const block = x.slice(x.indexOf("const KIND="), x.indexOf("let HOSTS=null"));
const kindOf = new Function(block + ";return kindOf")();
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const m = new Map();
for (const s of JSON.parse(r(R + "site/stories.json", "utf8"))) for (const c of s.src) { const k = host(c.u); if (!k) continue; if (!m.has(k)) m.set(k, [k, kindOf(k), []]); m.get(k)[2].push([s.id, c.t, c.u]); }
w(R + "public/look/sources.json", JSON.stringify([...m.values()].sort((a, b) => b[2].length - a[2].length || a[0].localeCompare(b[0]))));
const T = h.match(/^const TPL=(\[\[.*\]\]);?\s*$/m)[1];
w(R + "public/look/templates.json", JSON.stringify(new Function("return " + T)()));
