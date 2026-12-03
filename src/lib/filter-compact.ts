import type { CompactStory } from "./compact";
import type { Filters } from "./query";

function tokens(s: string) { return s.toLowerCase().split(/[^a-z0-9$€%]+/).filter(Boolean); }

function score(s: CompactStory, q: string): number {
  const words = tokens(q);
  if (!words.length) return 1;
  const fields: [string, number][] = [
    [s.title, 5], [s.company, 5], [s.storyType, 4], [s.hook, 3], [s.tags.join(" "), 3],
    [s.sector, 3], [s.industry, 2], [s.region, 3], [s.era, 2],
  ];
  let total = 0;
  for (const w of words) {
    let hit = 0;
    for (const [text, weight] of fields) if (text.toLowerCase().includes(w)) hit += weight;
    if (hit === 0) return 0;
    total += hit;
  }
  return total;
}

export function filterCompact(all: CompactStory[], f: Filters): CompactStory[] {
  const scored = all
    .filter((s) => !f.category || s.category === f.category)
    .filter((s) => !f.industry || s.industry === f.industry)
    .filter((s) => !f.sector || s.sector === f.sector)
    .filter((s) => !f.era || s.era === f.era)
    .filter((s) => !f.storyType || s.storyType === f.storyType)
    .filter((s) => !f.company || s.company === f.company)
    .map((s) => ({ s, score: f.q ? score(s, f.q) : 1 }))
    .filter((x) => x.score > 0);
  scored.sort((a, b) => b.score - a.score || b.s.year - a.s.year || a.s.title.localeCompare(b.s.title));
  return scored.map((x) => x.s);
}
