import type { Story } from "./types";
import { SECTOR_IDS } from "./taxonomy";
import { SEED_ID_SET } from "./seed-ids";

/** Generic lessons written by the first compose pass. */
export const TEMPLATE_LESSONS = [
  "A launch is a story when the record still names the year, the product and what it changed.",
  "A campaign earns a place when people can still point to what it said or what followed.",
  "Origin stories last when the first move is specific enough to retell.",
  "A short line lasts when people can repeat it without looking it up.",
  "Keep the fact that can be checked, and drop the rest.",
];

const PRONUNCIATION = /\b(pronounced|pronunciation|ipa|german for|literally ["']|hepburn:|english:)\b/i;
const IPA_OR_SLASH = /\([^)]{0,80}[/ˌˈːəɪæɑɔʊʌθʃŋ]|\s\/[^/\n]{1,40}\//;
const ENCYCLOPEDIA_LEAD = /\bis an?\b.{0,80}\b(company|studio|corporation|conglomerate|manufacturer|bank|airline|publisher|website|video game|video-game|television|film|restaurant|brewery|distillery|channel|organisation|organization|subsidiary|brand of)\b/i;
const IS_A_AFTER_NAME = /^\s*.{1,60}?\b(is|was|are|were)\s+an?\s+/i;
const OUTCOME = /\b(sold|sales|raised|grew|growth|became|become|award|awarded|million|billion|percent|per cent|%|customers?|users?|subscribers?|viewers?|best[- ]sell(?:er|ing)s?|widely|iconic|famous|leading|largest|first\b|market share|revenue|profit|acquired|acquisition|won|wins|winning|victory|medal|world[- ]record|champion|beat|defeated|marched|patented|published|coined)\b/i;

/** Years or eras in parentheses are allowed in a headline; other parentheticals are still noise. */
const YEARISH_PAREN = /^(?:c\.?\s*)?(?:early|mid|late)?\s*\d{3,4}s?(?:\s*[-–]\s*\d{2,4})?$/i;

export function hookHasNoise(hook: string): boolean {
  if (PRONUNCIATION.test(hook) || IPA_OR_SLASH.test(hook)) return true;
  if (/[()]/.test(hook)) {
    const parts = [...hook.matchAll(/\(([^)]*)\)/g)].map((m) => m[1].trim());
    if (!parts.length) return true;
    // Years, eras, and short glosses/translations are allowed; encyclopedia noise is not.
    if (parts.some((part) => !YEARISH_PAREN.test(part) && !isShortGloss(part))) return true;
  }
  return false;
}

function isShortGloss(part: string): boolean {
  if (!part || part.length > 60) return false;
  if (PRONUNCIATION.test(part) || IPA_OR_SLASH.test(part)) return false;
  return true;
}

export type GateIssue = { code: string; detail: string };

export function hasUsableSource(s: Pick<Story, "sources">): boolean {
  return (s.sources ?? []).some((x) => /^https:\/\//i.test(x.url ?? ""));
}

export function isCleanCompany(name: string): boolean {
  const c = (name ?? "").trim();
  const bare = c.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim();
  if (bare.length < 2 || bare.length > 80) return false;
  if (c.length > 140) return false;
  if (/\n/.test(c)) return false;
  if (/\.\s+(It|The|As|He|She|They|Announced|Introduced|Directed|Based|Founded|Launched)\b/.test(c)) return false;
  return true;
}

export function isEncyclopediaHeadline(hook: string, company?: string): boolean {
  const h = hook.trim();
  if (ENCYCLOPEDIA_LEAD.test(h)) return true;
  if (company) {
    const prefix = company.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`^${prefix}\\s+(is|was|are|were)\\s+an?\\s+`, "i").test(h)) return true;
  }
  if (IS_A_AFTER_NAME.test(h) && ENCYCLOPEDIA_LEAD.test(h)) return true;
  return false;
}

export function isTemplateOrRepeat(text: string, other: string[]): boolean {
  const t = text.trim().toLowerCase().replace(/\s+/g, " ");
  if (!t) return true;
  if (TEMPLATE_LESSONS.some((x) => x.toLowerCase() === t)) return true;
  for (const o of other) {
    const n = (o ?? "").trim().toLowerCase().replace(/\s+/g, " ");
    if (n && (t === n || (t.length > 40 && n.includes(t)) || (n.length > 40 && t.includes(n)))) return true;
  }
  return false;
}

export function storySentenceCount(story: string): number {
  // Closing quotes after a stop (." or .') are still a sentence end.
  const prepared = story
    .replace(/\b(a|p)\.m\./gi, "$1m")
    .replace(/\b(U\.S|U\.K|Dr|Mr|Mrs|Ms|Jr|Sr)\./g, "$1")
    .replace(/([.!?])['"’”]+(?=\s|$)/g, "$1");
  return prepared.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean).length;
}


/** Product specs, launch dates and company profiles are not stories. */
const PRODUCT_OR_PROFILE = /\b(is|was|are|were)\s+an?\s+(?:(?:[\w'"’-]+|and|or|of|the|a)\s+){0,8}(smartphone|computer|head-worn|handheld|camera|console|vehicle|wristwatch|device|application|protocol|bus|network|station|manufacturer|conglomerate|corporation|company|studio|publisher|organisation|organization|subsidiary)\b/i;
const LAUNCH_FACT = /\b(announced on|announced in \w+ \d{4}|released on|unveiled on|launched on \d)\b/i;
const COMPANY_FOUNDED = /\b(was founded in|founded on|is the parent company|is a multinational)\b/i;

/** Language that states the belief, identity or invitation people bought into. */
const BELIEF = /\b(belief|believe|bought into|bought was|what (?:people|you|they) (?:really )?bought|identity|the idea that|story of|feel like|part of|tribe|badge|misfits|ordinary people|rebellion|grit|symbol of|attitude rather than|kind of person|who they get to be|membership|sold the (?:idea|fantasy|story|myth|belief)|home for|what you (?:were |are )?buying|invitation to|invited to|belong|fantasy of|never leave home|patience as|crime against|became the journalist|other women might resent)\b/i;

const FIGURE = /(?:[$€£]\s*\d|\b\d+(?:\.\d+)?\s*(?:million|billion|bn|percent|per cent|%)|\b\d{1,3}(?:,\d{3})+(?:\.\d+)?\b)/i;

export function hasSourcedFigureText(text: string): boolean {
  return FIGURE.test(text ?? "");
}

export function isProductOrProfile(s: Pick<Story, "hook" | "story"> & { beliefSold?: string | null }): boolean {
  const hook = (s.hook ?? "").trim();
  const lead = (s.story ?? "").trim().slice(0, 220);
  if (PRODUCT_OR_PROFILE.test(hook) || PRODUCT_OR_PROFILE.test(lead)) return true;
  if (LAUNCH_FACT.test(hook)) return true;
  // A founding date in the hook is not a profile when the entry also states the belief people bought into.
  if (COMPANY_FOUNDED.test(hook) && !(s.beliefSold ?? "").trim()) return true;
  return false;
}

export function hasBeliefNarrative(s: Pick<Story, "hook" | "story" | "why"> & { beliefSold?: string | null; whoItWasFor?: string | null }): boolean {
  if ((s.beliefSold ?? "").trim()) return true;
  const text = `${s.hook ?? ""} ${s.story ?? ""} ${s.why ?? ""} ${s.beliefSold ?? ""} ${s.whoItWasFor ?? ""}`;
  return BELIEF.test(text);
}

/** Small public caveat for medium-confidence research entries. */
export function sourceNote(s: Pick<Story, "confidence" | "notes"> & { sourceNote?: string | null }): string | null {
  const explicit = (s.sourceNote ?? "").trim();
  let inferred: string | null = null;
  if (s.confidence === "medium") {
    const notes = (s.notes ?? "").toLowerCase();
    if (/campaign group|campaign-group|partisan/.test(notes)) inferred = "Based on campaign-group accounts.";
    else if (/origin myth/.test(notes)) inferred = "Based on widely told accounts; some sources call this an origin story.";
    else inferred = "Based on company/campaign accounts.";
  }
  if (explicit && inferred && explicit !== inferred) return `${explicit} ${inferred}`;
  return explicit || inferred;
}

/** Quality gate for a story that may appear on the public site. */
export function qualityIssues(s: Story): GateIssue[] {
  const issues: GateIssue[] = [];
  const hook = (s.hook ?? "").trim();
  const story = (s.story ?? "").trim();
  const why = (s.why ?? "").trim();
  const lesson = (s.lesson ?? "").trim();

  if (hook.length < 12) issues.push({ code: "hook-short", detail: "Headline is too short." });
  if (hook.length > 110) issues.push({ code: "hook-long", detail: `Headline is ${hook.length} characters (max 110).` });
  if (hookHasNoise(hook)) {
    issues.push({ code: "hook-noise", detail: "Headline has parentheses, pronunciation or encyclopedia noise." });
  }
  if (isEncyclopediaHeadline(hook, s.company)) {
    issues.push({ code: "hook-encyclopedia", detail: "Headline reads like a definition, not a story." });
  }

  const sentences = storySentenceCount(story);
  if (sentences < 2 || sentences > 8) issues.push({ code: "story-length", detail: `Story has ${sentences} sentences (want 2–8).` });
  if (story.length < 120 || story.length > 1200) issues.push({ code: "story-size", detail: "Story is too short or too long." });
  if (ENCYCLOPEDIA_LEAD.test(story.slice(0, 180)) && !OUTCOME.test(story)) {
    issues.push({ code: "story-encyclopedia", detail: "Story opens as a definition and has no clear event." });
  }
  const result = (s.result ?? "").trim();
  const eventText = `${hook} ${story} ${why} ${result}`;
  if (!OUTCOME.test(eventText) && !(s.proof?.text ?? "").trim() && result.length < 40) {
    issues.push({ code: "no-event", detail: "No clear move or result in the narrative." });
  }

  // A proof box is optional. If one is present, it must carry a real sourced figure, not a date or a vague outcome.
  if (s.proof) {
    const proofText = (s.proof.text ?? "").trim();
    if (!hasSourcedFigureText(proofText)) {
      issues.push({ code: "proof-no-figure", detail: "Proof is present but has no sourced figure; omit the proof instead." });
    }
    if (s.proof.url && !s.sources.some((x) => x.url === s.proof!.url)) {
      issues.push({ code: "proof-url", detail: "Proof URL is not in the sources list." });
    }
  }

  if (why.length < 40) issues.push({ code: "why-short", detail: "Why it worked is too thin." });
  if (isTemplateOrRepeat(why, [story, hook, lesson])) {
    issues.push({ code: "why-repeat", detail: "Why it worked repeats the summary or a template." });
  }

  const stealThis = (s.stealThis ?? "").trim();
  if (lesson.length < 20 && stealThis.length < 20) issues.push({ code: "lesson-short", detail: "Lesson is too short." });
  if (lesson.length >= 20 && isTemplateOrRepeat(lesson, [story, hook, why, ...TEMPLATE_LESSONS])) {
    issues.push({ code: "lesson-template", detail: "Lesson is generic or a repeat of the summary." });
  }

  if (isProductOrProfile(s) || !hasBeliefNarrative(s)) {
    issues.push({ code: "not-a-story", detail: "Reads as a product, launch or company profile, not a belief people bought into." });
  }

  if (!isCleanCompany(s.company)) issues.push({ code: "company", detail: "Company name is messy." });
  if (!hasUsableSource(s)) issues.push({ code: "source", detail: "Needs at least one https source URL." });
  if (!s.sector || !(SECTOR_IDS as string[]).includes(s.sector)) issues.push({ code: "sector", detail: "Sector is missing or unknown." });
  if (!s.storyType || s.storyType.trim().length < 3) issues.push({ code: "type", detail: "Story type is missing." });
  if (!s.year || s.year < 1500 || s.year > 2026) issues.push({ code: "year", detail: "Year is out of range." });
  if (!s.mechanisms?.length && !(s.stealThis ?? "").trim()) issues.push({ code: "steal", detail: "No steal-this mechanism or template assigned." });

  return issues;
}

export function passesQualityGate(s: Story): boolean {
  return qualityIssues(s).length === 0;
}

/** Public site rule: published AND (seed or passes the gate). Seeds stay up even if a later check tightens. */
export function isPublicStory(s: Story): boolean {
  if (s.status !== "published") return false;
  if (SEED_ID_SET.has(s.id)) return true;
  return passesQualityGate(s);
}
