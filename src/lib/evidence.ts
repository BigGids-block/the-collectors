import type { Story } from "./types";

/**
 * Evidence layer: turns the researcher's `result` prose into something the public
 * site can show as concrete, in-context data.
 *
 * Two rules drive everything here:
 *  1. Never show a bare figure. A number out of context misleads — Apple's result
 *     text leads with "$2 billion in losses", which on its own reads as failure.
 *     Figures are always rendered inside the clause they came from.
 *  2. Never show the researcher's own voice. Some rows carry first-person notes
 *     ("I did not find a sourced figure…") that are working notes, not evidence.
 */

/** Sentences written in the researcher's own voice, not evidence about the story. */
const RESEARCHER_VOICE =
  /(?<!['"\u2018\u201c])\b(?:I|we)\b(?=[^.?!]{0,40}?\b(?:open|opened|verify|verified|find|found|locate|located|check|checked|confirm|confirmed|access|accessed)\b)/i;

/** Abbreviations that must not be treated as a sentence end. */
const ABBREVIATIONS = /\b(?:Mr|Mrs|Ms|Dr|St|Jr|Sr|No|vs|etc|al|Inc|Ltd|Co|Corp|Fig|pp|ed|eds|approx|est|c)\.$/i;

/** Split prose into sentences, keeping decimals, initials and abbreviations intact. */
export function sentences(text: string): string[] {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const out: string[] = [];
  let buf = "";
  // A sentence ends at . ! ? (plus any closing quote) followed by space + a capital, digit or quote.
  const re = /([.!?]['"’”)]*)(\s+)(?=[A-Z0-9'"‘“])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(clean)) !== null) {
    const candidate = clean.slice(last, m.index + m[1].length);
    buf += candidate;
    // "U.S." / "No." / a single initial should not break the sentence.
    if (ABBREVIATIONS.test(buf.trim()) || /\b[A-Z]\.$/.test(buf.trim())) {
      buf += m[2];
      last = m.index + m[0].length;
      continue;
    }
    out.push(buf.trim());
    buf = "";
    last = m.index + m[0].length;
  }
  const tail = (buf + clean.slice(last)).trim();
  if (tail) out.push(tail);
  return out;
}

/** The part of `result` that is safe to show publicly: evidence only, no working notes. */
export function publicResult(text: string | null | undefined): string {
  return sentences(text ?? "")
    .filter((s) => !RESEARCHER_VOICE.test(s))
    .join(" ")
    .trim();
}

/** Trim to a word boundary, adding an ellipsis only when something was cut. */
export function clampWords(text: string, limit: number): string {
  const t = (text ?? "").trim();
  if (t.length <= limit) return t;
  const cut = t.slice(0, limit).replace(/\s+\S*$/, "");
  return `${cut.replace(/[\s,;:·—–-]+$/, "")}…`;
}

/**
 * The lead evidence clause: the first publishable sentence of `result`.
 * This is what a card shows — concrete, sourced, and carrying its own context.
 */
export function resultLead(text: string | null | undefined, limit = 132): string {
  const safe = publicResult(text);
  if (!safe) return "";
  const first = sentences(safe)[0] ?? safe;
  return clampWords(first, limit);
}

/**
 * Figures inside a piece of evidence: money, percentages, scaled counts and
 * comma-grouped numbers. Used to highlight the hard data in a sentence.
 *
 * Built fresh on each call: a shared global regex carries `lastIndex` between
 * calls, which silently skips matches when several strings are scanned in a row.
 */
const FIGURE_SOURCE =
  "((?:US\\s?)?[$£€]\\s?\\d[\\d,]*(?:\\.\\d+)?\\s*(?:billion|million|trillion|bn|m\\b|k\\b)?|\\b\\d[\\d,]*(?:\\.\\d+)?\\s*(?:billion|million|trillion|percent|per cent)\\b|\\b\\d[\\d,]*(?:\\.\\d+)?\\s?%|\\b\\d{1,3}(?:,\\d{3})+\\b)";

export const figureRe = (flags = "gi") => new RegExp(FIGURE_SOURCE, flags);

export type Token = { text: string; figure: boolean };

/** Split a sentence into plain and figure tokens so figures can be marked up. */
export function tokenizeFigures(text: string): Token[] {
  const t = (text ?? "").trim();
  if (!t) return [];
  const out: Token[] = [];
  let last = 0;
  for (const m of t.matchAll(figureRe())) {
    const i = m.index ?? 0;
    if (i > last) out.push({ text: t.slice(last, i), figure: false });
    out.push({ text: m[0].trim(), figure: true });
    last = i + m[0].length;
  }
  if (last < t.length) out.push({ text: t.slice(last), figure: false });
  return out;
}

export function hasFigure(text: string | null | undefined): boolean {
  return figureRe("i").test(text ?? "");
}

/** Count of distinct https sources backing a story. */
export function sourceCount(s: Pick<Story, "sources">): number {
  const urls = (s.sources ?? [])
    .map((x) => (x.url ?? "").trim())
    .filter((u) => /^https:\/\//i.test(u));
  return new Set(urls).size;
}

/** Publisher host for a source link, e.g. "bbc.co.uk". */
export function sourceHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export type ArchiveStats = {
  stories: number;
  companies: number;
  sources: number;
  withFigure: number;
  earliest: number;
  latest: number;
  sectors: number;
};

/** Headline counts for the archive, computed from the listed stories themselves. */
export function archiveStats(
  stories: (Pick<Story, "company" | "year" | "sector" | "sources"> & { result?: string | null })[],
): ArchiveStats {
  const years = stories.map((s) => s.year).filter((y) => Number.isFinite(y) && y > 0);
  return {
    stories: stories.length,
    companies: new Set(stories.map((s) => s.company.trim())).size,
    sources: stories.reduce((n, s) => n + sourceCount(s), 0),
    withFigure: stories.filter((s) => hasFigure(publicResult(s.result))).length,
    earliest: years.length ? Math.min(...years) : 0,
    latest: years.length ? Math.max(...years) : 0,
    sectors: new Set(stories.map((s) => s.sector)).size,
  };
}
