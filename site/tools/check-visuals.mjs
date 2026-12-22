// Checks visuals.json against stories.json (run with `npm run check`).
// Every figure in a visual must appear in that story's own text, every quote must be
// word for word, and every story needs a visual. Exits 1 if anything is wrong.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = join(dirname(fileURLToPath(import.meta.url)), "..");
const stories = JSON.parse(readFileSync(join(site, "stories.json"), "utf8"));
const visuals = JSON.parse(readFileSync(join(site, "visuals.json"), "utf8"));

const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const figures = (t) => (t.match(/\d[\d,]*(?:\.\d+)?/g) || []).map((x) => x.replace(/,/g, ""));
const plain = (t) => t.toLowerCase().replace(/[’‘“”"]/g, "'").replace(/\s+/g, " ");
const KINDS = ["bars", "up", "share", "time", "nums", "quote"];

const problems = [];
const byId = new Map(stories.map((s) => [s.id, s]));
for (const id of Object.keys(visuals)) if (!byId.has(id)) problems.push(`${id}: no such story`);

for (const s of stories) {
  const v = visuals[s.id];
  const bad = (msg) => problems.push(`${s.id}: ${msg}`);
  if (!v) { bad("has no visual"); continue; }
  const text = Object.values(s).map((x) => (Array.isArray(x) ? x.map((y) => y.t).join(" ") : x)).join(" ");
  const known = new Set(figures(text));
  for (const w of text.toLowerCase().match(/[a-z]+/g)) if (WORDS[w]) known.add(String(WORDS[w]));

  if (!v.from || !v.to || v.beats?.length !== 3 || v.beats.some((b) => !b)) bad("needs from, to and three beats");
  if (!v.x?.length) bad("needs at least one exhibit");
  const shown = [v.from, v.to, ...(v.beats || [])];
  for (const e of v.x || []) {
    if (!KINDS.includes(e.k)) bad(`unknown exhibit kind "${e.k}"`);
    shown.push(e.t || "", e.by || "", e.q || "", String(e.v ?? ""));
    for (const row of e.d || []) shown.push(String(row[0]), String(row[row.length - 1]));
    if (e.k === "quote" && !plain(text).includes(plain(e.q))) bad(`quote is not word for word: ${e.q}`);
  }
  for (const n of figures(shown.join(" "))) if (!known.has(n)) bad(`${n} is not in the story`);
}

if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`${stories.length} stories, every visual checks out`);
