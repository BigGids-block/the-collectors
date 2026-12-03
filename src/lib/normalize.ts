/** Lowercase, strip accents/punctuation/legal suffixes and collapse spaces. Used for dedupe. */
export function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/\b(inc|llc|ltd|plc|corp|co|company|the)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim().replace(/\s+/g, " ");
}

export function dedupeKey(title: string, company: string): string {
  return `${normalize(title)}|${normalize(company)}`;
}

export function slugify(title: string, company: string): string {
  return normalize(`${company} ${title}`).split(" ").slice(0, 8).join("-");
}

export function isDuplicate(candidate: { title: string; company: string }, existing: { title: string; company: string }[]): boolean {
  const k = dedupeKey(candidate.title, candidate.company);
  return existing.some((e) => dedupeKey(e.title, e.company) === k);
}
