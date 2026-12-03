export type SectorId =
  | "tech"
  | "finance"
  | "fintech-crypto"
  | "food-drink"
  | "fashion"
  | "auto"
  | "sports"
  | "entertainment"
  | "media"
  | "retail"
  | "travel"
  | "health"
  | "education"
  | "nonprofit-political"
  | "consumer-goods"
  | "industrial";

export const SECTORS: { id: SectorId; name: string; blurb: string }[] = [
  { id: "tech", name: "Technology", blurb: "Software, hardware and the companies that built them" },
  { id: "finance", name: "Finance", blurb: "Banks, markets and money at scale" },
  { id: "fintech-crypto", name: "Fintech & crypto", blurb: "Payments, crypto and financial software" },
  { id: "food-drink", name: "Food & drink", blurb: "What people eat, drink and remember" },
  { id: "fashion", name: "Fashion", blurb: "Clothes, beauty houses and style" },
  { id: "auto", name: "Automotive", blurb: "Cars, bikes and the road" },
  { id: "sports", name: "Sports", blurb: "Teams, kit and the stories around the game" },
  { id: "entertainment", name: "Entertainment", blurb: "Film, music, games and shows" },
  { id: "media", name: "Media", blurb: "News, publishing and the press" },
  { id: "retail", name: "Retail", blurb: "Shops, chains and how things are sold" },
  { id: "travel", name: "Travel", blurb: "Hotels, airlines and getting there" },
  { id: "health", name: "Health", blurb: "Medicine, care and public health" },
  { id: "education", name: "Education", blurb: "Schools, books and how people learn" },
  { id: "nonprofit-political", name: "Nonprofit & public", blurb: "Causes, campaigns and civic work" },
  { id: "consumer-goods", name: "Consumer goods", blurb: "Everyday products and household names" },
  { id: "industrial", name: "Industrial", blurb: "Making, shipping and heavy industry" },
];

export const SECTOR_IDS = SECTORS.map((s) => s.id);

export const ERAS: { id: string; name: string; blurb: string }[] = [
  { id: "pre-1800", name: "Before 1700", blurb: "Stories from before the eighteenth century" },
  { id: "1700s", name: "The 1700s", blurb: "The eighteenth century" },
  { id: "1800s", name: "The 1800s", blurb: "The nineteenth century" },
  { id: "1900-1949", name: "1900–1949", blurb: "The first half of the twentieth century" },
  { id: "1950s", name: "1950s", blurb: "The 1950s" },
  { id: "1960s", name: "1960s", blurb: "The 1960s" },
  { id: "1970s", name: "1970s", blurb: "The 1970s" },
  { id: "1980s", name: "1980s", blurb: "The 1980s" },
  { id: "1990s", name: "1990s", blurb: "The 1990s" },
  { id: "2000s", name: "2000s", blurb: "The 2000s" },
  { id: "2010s", name: "2010s", blurb: "The 2010s" },
  { id: "2020s", name: "2020s", blurb: "The 2020s" },
];

export function yearDisplay(s: { year: number; yearLabel?: string | null; toldIn?: string | null }): string {
  const label = (s.yearLabel ?? "").trim();
  return label || String(tellingYear(s));
}

/** Year of the public telling, from toldIn when present, otherwise the stored year. */
export function tellingYear(s: { year: number; toldIn?: string | null }): number {
  const text = (s.toldIn ?? "").trim();
  if (!text) return s.year;
  const years = [...text.matchAll(/\b(1[5-9]\d{2}|20[0-2]\d)\b/g)].map((m) => Number(m[1]));
  if (!years.length) return s.year;
  if (years.includes(s.year)) return s.year;
  return years[years.length - 1];
}

export function eraOfStory(s: { year: number; toldIn?: string | null }): string {
  return eraOf(tellingYear(s));
}

export function eraOf(year: number): string {
  if (year < 1700) return "pre-1800";
  if (year < 1800) return "1700s";
  if (year < 1900) return "1800s";
  if (year < 1950) return "1900-1949";
  const decade = Math.floor(year / 10) * 10;
  if (decade >= 2020) return "2020s";
  return `${decade}s`;
}

export function eraName(id: string): string {
  return ERAS.find((e) => e.id === id)?.name ?? id;
}

export function sectorName(id: string): string {
  return SECTORS.find((s) => s.id === id)?.name ?? id;
}

const INDUSTRY_TO_SECTOR: Record<string, SectorId> = {
  crypto: "fintech-crypto",
  fintech: "fintech-crypto",
  defi: "fintech-crypto",
  web3: "fintech-crypto",
  "food & drink": "food-drink",
  food: "food-drink",
  drink: "food-drink",
  beverage: "food-drink",
  automotive: "auto",
  auto: "auto",
  automobile: "auto",
  vehicles: "auto",
  "personal care": "consumer-goods",
  beauty: "fashion",
  "consumer goods": "consumer-goods",
  appliances: "consumer-goods",
  toys: "consumer-goods",
  jewellery: "fashion",
  jewelry: "fashion",
  "outdoor apparel": "fashion",
  travel: "travel",
  hospitality: "travel",
  airline: "travel",
  sportswear: "sports",
  sports: "sports",
  nonprofit: "nonprofit-political",
  charity: "nonprofit-political",
  political: "nonprofit-political",
  software: "tech",
  technology: "tech",
  "tech talent": "tech",
  electronics: "tech",
  computing: "tech",
  fashion: "fashion",
  apparel: "fashion",
  media: "media",
  publishing: "media",
  news: "media",
  music: "entertainment",
  games: "entertainment",
  gaming: "entertainment",
  film: "entertainment",
  entertainment: "entertainment",
  finance: "finance",
  banking: "finance",
  insurance: "finance",
  retail: "retail",
  supermarket: "retail",
  health: "health",
  healthcare: "health",
  pharma: "health",
  pharmaceutical: "health",
  medical: "health",
  education: "education",
  industrial: "industrial",
  manufacturing: "industrial",
  energy: "industrial",
  oil: "industrial",
  shipping: "industrial",
};

export function inferSector(industry: string, categories: string[] = [], text = ""): SectorId {
  const hay = `${industry} ${categories.join(" ")} ${text}`.toLowerCase();
  const direct = INDUSTRY_TO_SECTOR[industry.trim().toLowerCase()];
  if (direct) return direct;
  for (const [k, v] of Object.entries(INDUSTRY_TO_SECTOR)) {
    if (hay.includes(k)) return v;
  }
  if (/\b(bank|bourse|stock exchange|insurance|hedge fund)\b/.test(hay)) return "finance";
  if (/\b(crypto|bitcoin|ethereum|blockchain|fintech|payments)\b/.test(hay)) return "fintech-crypto";
  if (/\b(car|automobile|vehicle|motorcycle)\b/.test(hay)) return "auto";
  if (/\b(hotel|airline|tourism|railway)\b/.test(hay)) return "travel";
  if (/\b(university|school|textbook)\b/.test(hay)) return "education";
  if (/\b(hospital|vaccine|drug|clinic)\b/.test(hay)) return "health";
  if (/\b(newspaper|magazine|publisher|broadcaster)\b/.test(hay)) return "media";
  if (/\b(software|computer|internet|semiconductor|smartphone)\b/.test(hay)) return "tech";
  if (/\b(beer|wine|whisky|whiskey|soft drink|food|restaurant|coffee|tea|chocolate)\b/.test(hay)) return "food-drink";
  if (/\b(fashion|couture|cosmetic|perfume)\b/.test(hay)) return "fashion";
  if (/\b(retail|supermarket|department store)\b/.test(hay)) return "retail";
  if (/\b(sport|football|soccer|olympic)\b/.test(hay)) return "sports";
  if (/\b(charity|foundation|ngo|campaign for)\b/.test(hay)) return "nonprofit-political";
  if (/\b(steel|mining|chemical|locomotive|shipyard)\b/.test(hay)) return "industrial";
  return "consumer-goods";
}
