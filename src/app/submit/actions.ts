"use server";
import { getMechanisms, addSubmission } from "@/lib/store";
import { canPersistSubmissions } from "@/lib/persist";
import { validateSubmission, parseSources, type Errors, type SubmissionInput } from "@/lib/validate";
import { slugify } from "@/lib/normalize";
import type { Story, CategoryId } from "@/lib/types";
import { inferSector } from "@/lib/taxonomy";

export interface SubmitState { ok?: boolean; message?: string; errors?: Errors; values?: Record<string, string | string[]> }

export async function submitStory(_prev: SubmitState, fd: FormData): Promise<SubmitState> {
  const g = (k: string) => String(fd.get(k) ?? "").trim();
  const input: SubmissionInput = {
    title: g("title"), company: g("company"), year: g("year"), category: g("category"), storyType: g("storyType"), industry: g("industry"),
    hook: g("hook"), story: g("story"), why: g("why"), lesson: g("lesson"), proof: g("proof"), sources: g("sources"),
    mechanisms: fd.getAll("mechanisms").map(String), website: g("website"),
  };
  const values = { ...input } as Record<string, string | string[]>;
  if (!canPersistSubmissions()) return { message: "Submissions are not open on this live version yet. Nothing was saved." };
  if (input.website) return { ok: true, message: "Thanks! Your story is waiting for review." }; // honeypot: pretend success
  const mechs = await getMechanisms();
  const errors = validateSubmission(input, mechs.map((m) => m.slug));
  if (Object.keys(errors).length) return { errors, values, message: "Please fix the highlighted fields." };

  const urls = parseSources(input.sources);
  const story: Story = {
    id: slugify(input.title, input.company), title: input.title, company: input.company, year: Number(input.year),
    category: input.category as CategoryId, storyType: input.storyType, region: "Global", industry: input.industry,
    sector: inferSector(input.industry, [], `${input.title} ${input.hook} ${input.story}`),
    hook: input.hook, story: input.story, why: input.why, lesson: input.lesson,
    proof: input.proof ? { text: input.proof, url: urls[0], verify: "" } : null,
    mechanisms: input.mechanisms, tags: [], sources: urls.map((u) => ({ label: new URL(u).hostname.replace(/^www\./, ""), url: u })),
    premium: false,
    status: "pending", submittedAt: new Date().toISOString(),
  };
  const r = await addSubmission(story);
  if (!r.ok) return { values, message: r.reason === "duplicate" ? "We already have (or are reviewing) that story. Thank you!" : "Could not save right now. Please try again later." };
  return { ok: true, message: "Thanks! Your story is waiting for review. We check the source before it goes live." };
}
