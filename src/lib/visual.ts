import type { Story } from "./types";

export interface ProofStat { short: string; label: string }

/** Curated, sourced short stats. Only used when the story has a cited proof. */
const STATS: Record<string, ProofStat> = {
  "airbnb-cereal": { short: "$30K", label: "raised from cereal sales" },
  "charity-water-100": { short: "$65M", label: "raised by 2013" },
  "glossier-into-the-gloss": { short: "$2M", label: "seed funding" },
  "hony-portraits": { short: "30M", label: "followers, as of 2025" },
  "lego-ideas": { short: "82", label: "sets produced" },
  "ice-bucket-challenge": { short: "$115M", label: "raised in 2014" },
  "bitcoin-pizza-day": { short: "$41", label: "value of 10,000 BTC at the time" },
  "dogecoin-bobsled": { short: "$36K", label: "donated within two days" },
  "uniswap-uni-airdrop": { short: "400 UNI", label: "for every past user" },
  "cryptokitties-congestion": { short: "1M", label: "cats bred by October 2018" },
  "wise-hidden-fees": { short: "€10M", label: "first-year transactions" },
  "paystack-from-lagos": { short: "$200M", label: "acquisition by Stripe, 2020" },
  "mpesa-airtime-as-money": { short: "17M", label: "Kenyan accounts by 2012" },
  "andela-700-for-4": { short: "700:4", label: "applications for first cohort" },
  "avis-we-try-harder": { short: "50 yrs", label: "the slogan lasted" },
  "just-do-it": { short: "$9.2B", label: "worldwide sales by 1998" },
  "old-spice-man": { short: "60M", label: "YouTube views by 2022" },
  "oreo-dunk-in-the-dark": { short: "15K", label: "retweets" },
  "patagonia-black-friday": { short: "$10M", label: "donated from one Friday" },
  "red-bull-stratos": { short: "9.5M", label: "concurrent live viewers" },
  "dove-real-beauty-sketches": { short: "30M", label: "views in the first ten days" },
  "share-a-coke": { short: "+2%", label: "US sales, after a decade of decline" },
  "dollar-shave-club-launch": { short: "12K", label: "orders in the first 48 hours" },
};

export function proofStat(story: Pick<Story, "id" | "proof">): ProofStat | null {
  if (!story.proof) return null;
  if (STATS[story.id]) return STATS[story.id];
  return extractStat(story.proof.text);
}

/** Only a real sourced figure should ever render a proof box. */
export function hasSourcedFigure(story: Pick<Story, "id" | "proof">): boolean {
  return Boolean(story.proof) && proofStat(story) !== null;
}


/** Conservative fallback for community submissions. Prefers currency and large figures. */
export function extractStat(text: string): ProofStat | null {
  const variants = [text, text.replace(/,/g, "")];
  const patterns: [RegExp, (n: string) => string][] = [
    [/(?:US)?\$(\d+(?:\.\d+)?)\s*(billion|bn)\b/i, (n) => `$${trimNum(n)}B`],
    [/€(\d+(?:\.\d+)?)\s*(million|m)\b/i, (n) => `€${trimNum(n)}M`],
    [/(?:US)?\$(\d+(?:\.\d+)?)\s*(million|m)\b/i, (n) => `$${trimNum(n)}M`],
    [/\$(\d{1,3}(?:,\d{3})+(?:\.\d+)?)/, (n) => formatDollar(Number(n.replace(/,/g, "")))],
    [/\$(\d{4,})(?!\d)/, (n) => formatDollar(Number(n))],
    [/\b(\d+(?:\.\d+)?)\s*billion\b/i, (n) => `$${trimNum(n)}B`],
    [/\b(\d+(?:\.\d+)?)\s*million\b/i, (n) => `${trimNum(n)}M`],
    [/\b(\d{1,3}(?:,\d{3})*)\s*%/, (n) => `${n}%`],
    [/\b(\d{2,4})\s*%/, (n) => `${n}%`],
    [/\b(\d{1,3}(?:,\d{3})+)\b/, (n) => formatCount(Number(n.replace(/,/g, "")))],
  ];
  for (const variant of variants) {
    for (const [re, fmt] of patterns) {
      const m = variant.match(re);
      if (m) return { short: fmt(m[1]), label: "" };
    }
  }
  return null;
}

function formatCount(n: number): string {
  if (n >= 1_000_000_000) return `${trimNum(String(n / 1_000_000_000))}B`;
  if (n >= 1_000_000) return `${trimNum(String(n / 1_000_000))}M`;
  if (n >= 1_000) return `${trimNum(String(n / 1_000))}K`;
  return String(n);
}
function trimNum(n: string): string {
  const x = Number(n);
  return Number.isInteger(x) ? String(x) : String(x);
}
function formatDollar(n: number): string {
  if (n >= 1_000_000_000) return `$${trimNum(String(n / 1_000_000_000))}B`;
  if (n >= 1_000_000) return `$${trimNum(String(n / 1_000_000))}M`;
  if (n >= 1_000) return `$${trimNum(String(n / 1_000))}K`;
  return `$${n}`;
}

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Story of the day, keyed to midnight in Africa/Lagos so it stays put all day. */
export function storyOfTheDay(stories: Story[], now = new Date()): Story {
  const featured = stories.filter((s) => s.featured);
  const withStat = featured.filter((s) => proofStat(s));
  const list = withStat.length ? withStat : featured.length ? featured : stories;
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const idx = hashStr(day) % list.length;
  return list[idx];
}

export function neighbors(all: Story[], id: string): { prev: Story | null; next: Story | null } {
  const list = [...all].sort((a, b) => a.year - b.year || a.title.localeCompare(b.title));
  const i = list.findIndex((s) => s.id === id);
  if (i < 0) return { prev: null, next: null };
  return { prev: i > 0 ? list[i - 1] : null, next: i < list.length - 1 ? list[i + 1] : null };
}

export const AFRICA_REGIONS = new Set(["Africa", "Nigeria", "Kenya", "Ghana", "South Africa"]);
export const isAfrican = (s: Story) => AFRICA_REGIONS.has(s.region) || /nigeria|africa|kenya|lagos|nairobi/i.test(`${s.region} ${s.industry} ${s.tags.join(" ")} ${s.title} ${s.company}`);
