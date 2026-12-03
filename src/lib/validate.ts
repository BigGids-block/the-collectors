import { CATEGORIES } from "./types";

export interface SubmissionInput {
  title: string; company: string; year: string; category: string; storyType: string; industry: string;
  hook: string; story: string; why: string; lesson: string; proof: string; mechanisms: string[]; sources: string; website?: string;
}
export type Errors = Partial<Record<keyof SubmissionInput, string>>;

const URL_RE = /^https?:\/\/[^\s/$.?#][^\s]*$/i;

export function parseSources(raw: string): string[] {
  return raw.split(/[\s,]+/).map((x) => x.trim()).filter(Boolean);
}

export function validateSubmission(i: SubmissionInput, knownMechanisms: string[], now = new Date()): Errors {
  const e: Errors = {};
  const need = (k: keyof SubmissionInput, min: number, max: number, label: string) => {
    const v = String(i[k] ?? "").trim();
    if (v.length < min) e[k] = `${label} is too short (at least ${min} characters).`;
    else if (v.length > max) e[k] = `${label} is too long (at most ${max} characters).`;
  };
  need("title", 4, 120, "Title"); need("company", 2, 80, "Company or person"); need("storyType", 3, 40, "Story type");
  need("industry", 2, 40, "Industry"); need("hook", 10, 200, "One-line hook"); need("story", 120, 1200, "The story");
  need("why", 40, 800, "Why it worked"); need("lesson", 20, 400, "Lesson");
  const y = Number(i.year);
  if (!Number.isInteger(y) || y < 1500 || y > now.getFullYear()) e.year = "Enter a real year.";
  if (!CATEGORIES.some((c) => c.id === i.category)) e.category = "Choose a category.";
  if (!i.mechanisms.length) e.mechanisms = "Pick at least one mechanism.";
  else if (i.mechanisms.some((m) => !knownMechanisms.includes(m))) e.mechanisms = "Unknown mechanism.";
  const urls = parseSources(i.sources);
  if (!urls.length) e.sources = "Add at least one source link.";
  else if (urls.length > 5) e.sources = "At most 5 links.";
  else if (urls.some((u) => !URL_RE.test(u))) e.sources = "Every source must be a full link starting with http:// or https://";
  if (i.proof && i.proof.trim().length > 300) e.proof = "Proof is too long (300 characters max).";
  return e;
}
