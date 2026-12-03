import catalog from "../../data/logos.json";

export type LogoEntry = {
  slug: string;
  file: string | null;
  monogram: string;
  companies: string[];
  source: string;
  sourceFile?: string | null;
  sourceUrl?: string | null;
};

export type LogoInfo = {
  slug: string;
  src: string | null;
  monogram: string;
};

const entries = catalog as LogoEntry[];

const STOP = new Set(["the", "of", "and", "a", "an", "inc", "incorporated", "ltd", "limited", "co", "company", "corp", "corporation", "group", "plc"]);

export function monogramFor(company: string): string {
  return (
    company
      .replace(/\([^)]*\)/g, " ")
      .replace(/\/.*/, " ")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .trim()
      .split(/\s+/)
      .filter((w) => w && !/^(the|of|and|a|an)$/i.test(w))
      .map((w) => w[0])
      .join("")
      .slice(0, 4)
      .toUpperCase() || "?"
  );
}

export function normalizeLogoName(s: string): string {
  return s
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))
    .join(" ")
    .trim();
}

export function companyVariants(company: string): string[] {
  const out: string[] = [];
  const add = (raw: string) => {
    const t = raw.replace(/\s+/g, " ").trim();
    if (t) out.push(t);
    const stripped = t.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
    if (stripped && stripped !== t) out.push(stripped);
  };
  add(company);
  for (const part of company.split(/\s*\/\s*/)) add(part);
  return [...new Set(out)];
}

const byCompany = new Map<string, LogoEntry>();
const byNorm = new Map<string, LogoEntry>();
const prefixIndex: { norm: string; entry: LogoEntry }[] = [];

function prefer(prev: LogoEntry | undefined, next: LogoEntry): LogoEntry {
  if (!prev) return next;
  if (!prev.file && next.file) return next;
  return prev;
}

for (const entry of entries) {
  for (const company of entry.companies) {
    byCompany.set(company, prefer(byCompany.get(company), entry));
    const n = normalizeLogoName(company);
    if (!n) continue;
    const chosen = prefer(byNorm.get(n), entry);
    byNorm.set(n, chosen);
    if (chosen.file) prefixIndex.push({ norm: n, entry: chosen });
  }
}

prefixIndex.sort((a, b) => b.norm.length - a.norm.length);

function lookupExact(name: string): LogoEntry | undefined {
  const direct = byCompany.get(name);
  if (direct?.file) return direct;
  const n = normalizeLogoName(name);
  const normed = n ? byNorm.get(n) : undefined;
  if (normed?.file) return normed;
  return direct?.file ? direct : normed;
}

function lookupPrefix(name: string): LogoEntry | undefined {
  const n = normalizeLogoName(name);
  if (!n || n.length < 3) return undefined;
  for (const row of prefixIndex) {
    if (row.norm.length < 3) continue;
    if (n === row.norm) return row.entry;
    if (n.startsWith(row.norm + " ")) return row.entry;
  }
  return undefined;
}

export function logoFor(company: string): LogoInfo {
  const variants = companyVariants(company);
  let entry: LogoEntry | undefined;
  for (const v of variants) {
    entry = lookupExact(v);
    if (entry?.file) break;
  }
  if (!entry?.file) {
    for (const v of variants) {
      entry = lookupPrefix(v);
      if (entry?.file) break;
    }
  }
  if (entry) return { slug: entry.slug, src: entry.file, monogram: entry.monogram || monogramFor(company) };
  return { slug: "unknown", src: null, monogram: monogramFor(company) };
}

export function logoCatalog(): LogoEntry[] {
  return entries;
}
