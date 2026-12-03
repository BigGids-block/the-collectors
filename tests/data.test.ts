import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { CATEGORIES, type Story, type Mechanism } from "@/lib/types";
import { dedupeKey } from "@/lib/normalize";
import { isPublicStory, passesQualityGate, qualityIssues, storySentenceCount, TEMPLATE_LESSONS } from "@/lib/quality";
import { SEED_IDS, SEED_ID_SET } from "@/lib/seed-ids";

const root = path.join(__dirname, "..", "data");
const stories: Story[] = JSON.parse(fs.readFileSync(path.join(root, "stories.json"), "utf8"));
const mechs: Mechanism[] = JSON.parse(fs.readFileSync(path.join(root, "mechanisms.json"), "utf8"));

describe("seed data integrity", () => {
  const published = stories.filter(isPublicStory);
  const drafts = stories.filter((s) => s.status === "draft");

  it("keeps the original 40 seed stories published", () => {
    expect(SEED_IDS).toHaveLength(40);
    for (const id of SEED_IDS) {
      const s = stories.find((x) => x.id === id);
      expect(s, id).toBeTruthy();
      expect(s!.status).toBe("published");
      expect(isPublicStory(s!)).toBe(true);
    }
  });

  it("has at least 40 published stories that pass the public-site rule", () => {
    expect(published.length).toBeGreaterThanOrEqual(40);
  });

  it("holds failing bulk entries as drafts, not on the public site", () => {
    expect(drafts.length).toBeGreaterThan(0);
    for (const s of drafts) expect(isPublicStory(s)).toBe(false);
  });

  it("every public story passes the quality gate (seeds may be force-kept)", () => {
    for (const s of published) {
      if (SEED_ID_SET.has(s.id)) continue;
      expect(qualityIssues(s), `${s.id}: ${qualityIssues(s).map((i) => i.code).join(",")}`).toEqual([]);
      expect(passesQualityGate(s), s.id).toBe(true);
    }
  });

  it("flags encyclopedia headlines and template lessons", () => {
    const bad: Story = { ...stories[0], id: "quality-probe", hook: "Kurzgesagt is a German animation and design studio.", why: stories[0].story, lesson: TEMPLATE_LESSONS[0], mechanisms: [], proof: null };
    const codes = qualityIssues(bad).map((i) => i.code);
    expect(codes).toEqual(expect.arrayContaining(["hook-encyclopedia", "lesson-template", "steal", "not-a-story"]));
  });

  it("rejects product descriptions and launch facts that are not a belief people bought into", () => {
    const bad: Story = {
      ...stories[0],
      id: "vision-pro-probe",
      hook: "Apple Vision Pro is a head-worn computer announced in June.",
      story: "The Apple Vision Pro is a head-worn computer developed by Apple and announced on June 5, 2023 at the Worldwide Developers Conference.",
      why: "It combined a display with spatial computing features and a new headset design.",
      lesson: "A precise product launch can still be remembered if the date is clear.",
      mechanisms: ["stunt-spectacle"],
      proof: null,
    };
    const codes = qualityIssues(bad).map((i) => i.code);
    expect(codes).toEqual(expect.arrayContaining(["not-a-story"]));
  });
  it("has unique ids and unique title+company keys", () => {
    expect(new Set(stories.map((s) => s.id)).size).toBe(stories.length);
    expect(new Set(stories.map((s) => dedupeKey(s.title, s.company))).size).toBe(stories.length);
  });
  it("covers every category with at least 3 published stories", () => {
    for (const c of CATEGORIES) expect(published.filter((s) => s.category === c.id).length, c.id).toBeGreaterThanOrEqual(3);
  });
  it("has at least 2 Nigerian/African published entries", () => { expect(published.filter((s) => ["Nigeria", "Kenya", "Ghana", "South Africa", "Africa"].includes(s.region)).length).toBeGreaterThanOrEqual(2); });
  it.each(stories.map((s) => [s.id, s] as const))("%s has every required field and sane content", (_id, s) => {
    for (const k of ["title", "company", "storyType", "industry", "hook", "story", "why", "lesson"] as const) expect(String(s[k]).trim().length, k).toBeGreaterThan(["storyType","industry","company","title"].includes(k) ? 2 : 20);
    expect(s.year).toBeGreaterThanOrEqual(1500); expect(s.year).toBeLessThanOrEqual(2026);
    expect(s.sector, `${s.id} sector`).toBeTruthy();
    expect(CATEGORIES.map((c) => c.id)).toContain(s.category);
    for (const m of s.mechanisms) expect(mechs.map((x) => x.slug), `${s.id} mechanism ${m}`).toContain(m);
    expect(s.sources.length).toBeGreaterThan(0);
    for (const src of s.sources) expect(src.url).toMatch(/^https:\/\//);
    const sentences = storySentenceCount(s.story);
    expect(sentences, "story sentences").toBeGreaterThanOrEqual(2); expect(sentences).toBeLessThanOrEqual(8);
    expect(s.story.length).toBeLessThanOrEqual(1200); // summaries, not copied passages
    if (s.proof) { expect(s.proof.verify.length).toBeGreaterThan(0); expect(s.sources.map((x) => x.url)).toContain(s.proof.url); }
  });

  it("every local logo file declared in the catalog actually exists", () => {
    const logos: { file: string | null; monogram: string; companies: string[] }[] = JSON.parse(fs.readFileSync(path.join(root, "logos.json"), "utf8"));
    for (const entry of logos) {
      expect(entry.monogram.length, entry.companies.join(",")).toBeGreaterThan(0);
      if (entry.file) {
        const rel = entry.file.replace(/^\//, "");
        expect(fs.existsSync(path.join(__dirname, "..", "public", rel)), entry.file).toBe(true);
      }
    }
  });

  it("every mechanism has a fill-in-the-blank template and is used by a story", () => {
    for (const m of mechs) {
      expect(m.template, m.slug).toMatch(/\[[^\]]+\]/);
      expect(published.some((s) => s.mechanisms.includes(m.slug)), `${m.slug} unused`).toBe(true);
    }
  });
});
