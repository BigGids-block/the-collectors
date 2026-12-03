import type { Story, Mechanism } from "./types";
import { eraOf, eraOfStory } from "./taxonomy";
export { eraOf, eraOfStory } from "./taxonomy";

export interface Filters {
  q?: string;
  category?: string;
  mechanism?: string;
  industry?: string;
  sector?: string;
  era?: string;
  storyType?: string;
  company?: string;
}

function tokens(s: string) { return s.toLowerCase().split(/[^a-z0-9$€%]+/).filter(Boolean); }

export function searchScore(story: Story, q: string, mechs: Mechanism[]): number {
  const words = tokens(q);
  if (!words.length) return 1;
  const mechNames = story.mechanisms.map((m) => mechs.find((x) => x.slug === m)?.name ?? m).join(" ");
  const fields: [string, number][] = [
    [story.title, 5], [story.company, 5], [story.storyType, 4], [story.hook, 3], [story.tags.join(" "), 3], [mechNames, 3],
    [story.industry, 2], [story.sector, 3], [story.region, 3], [story.toldIn ?? "", 3], [story.feeling ?? "", 2], [story.story, 1], [story.why, 1], [story.lesson, 1],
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

export function filterStories(all: Story[], f: Filters, mechs: Mechanism[]): Story[] {
  const scored = all
    .filter((s) => s.status === "published")
    .filter((s) => !f.category || s.category === f.category)
    .filter((s) => !f.mechanism || s.mechanisms.includes(f.mechanism))
    .filter((s) => !f.industry || s.industry === f.industry)
    .filter((s) => !f.sector || s.sector === f.sector)
    .filter((s) => !f.era || eraOfStory(s) === f.era)
    .filter((s) => !f.storyType || s.storyType === f.storyType)
    .filter((s) => !f.company || s.company === f.company)
    .map((s) => ({ s, score: f.q ? searchScore(s, f.q, mechs) : 1 }))
    .filter((x) => x.score > 0);
  scored.sort((a, b) => b.score - a.score || b.s.year - a.s.year || a.s.title.localeCompare(b.s.title));
  return scored.map((x) => x.s);
}

export function facets(all: Story[]) {
  const pub = all.filter((s) => s.status === "published");
  const uniq = (xs: string[]) => [...new Set(xs)].sort((a, b) => a.localeCompare(b));
  const count = (xs: string[]) => {
    const out: Record<string, number> = {};
    for (const x of xs) out[x] = (out[x] ?? 0) + 1;
    return out;
  };
  return {
    industries: uniq(pub.map((s) => s.industry)),
    sectors: uniq(pub.map((s) => s.sector)),
    sectorCounts: count(pub.map((s) => s.sector)),
    eras: uniq(pub.map((s) => eraOfStory(s))),
    eraCounts: count(pub.map((s) => eraOfStory(s))),
    storyTypes: uniq(pub.map((s) => s.storyType)),
    companies: uniq(pub.map((s) => s.company)),
  };
}

export function mechanismCounts(all: Story[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of all) if (s.status === "published") for (const m of s.mechanisms) out[m] = (out[m] ?? 0) + 1;
  return out;
}

export function relatedStories(all: Story[], story: Story, limit = 3): Story[] {
  return all
    .filter((s) => s.status === "published" && s.id !== story.id)
    .map((s) => ({
      s,
      n: s.mechanisms.filter((m) => story.mechanisms.includes(m)).length
        + (s.category === story.category ? 0.5 : 0)
        + (s.sector === story.sector ? 0.25 : 0),
    }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, limit).map((x) => x.s);
}

const FILTER_KEYS = ["q", "category", "mechanism", "industry", "sector", "era", "storyType", "company"] as const;

export function filtersFromRecord(sp: Record<string, string | string[] | undefined>): Filters {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
  const f: Filters = {};
  for (const k of FILTER_KEYS) {
    const v = one(sp[k]);
    if (v) f[k] = v;
  }
  return f;
}

export function filtersToQuery(f: Filters): string {
  const sp = new URLSearchParams();
  for (const k of FILTER_KEYS) {
    const v = f[k]?.trim();
    if (v) sp.set(k, v);
  }
  return sp.toString();
}

export function hasActiveFilters(f: Filters): boolean {
  return FILTER_KEYS.some((k) => Boolean(f[k]?.trim()));
}
