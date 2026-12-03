import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { normalize, dedupeKey, isDuplicate, slugify } from "@/lib/normalize";
import { filterStories, eraOf, relatedStories, mechanismCounts } from "@/lib/query";
import { validateSubmission, parseSources, type SubmissionInput } from "@/lib/validate";
import type { Story, Mechanism } from "@/lib/types";
import { splitStat, formatSplit } from "@/lib/stat";

const mk = (o: Partial<Story>): Story => ({ id: "x", title: "T", company: "C", year: 2000, category: "classic", storyType: "ad", region: "Global", industry: "Food", sector: "food-drink",
  hook: "h", story: "s", why: "w", proof: null, lesson: "l", mechanisms: ["underdog"], tags: [], sources: [{ label: "a", url: "https://a.com" }], status: "published", submittedAt: null, ...o });
const mechs: Mechanism[] = [{ slug: "underdog", name: "Underdog", plain: "", template: "[x]" }, { slug: "pattern-break", name: "Pattern break", plain: "", template: "[x]" }];

describe("normalize + dedupe", () => {
  it("ignores case, punctuation, accents and legal suffixes", () => {
    expect(normalize("  The Ice-Bucket Challenge!! ")).toBe("ice bucket challenge");
    expect(normalize("Café, Inc.")).toBe("cafe");
    expect(normalize("Ben & Jerry's")).toBe("ben and jerry s");
  });
  it("treats same title + company as duplicate regardless of formatting", () => {
    expect(dedupeKey("Share a Coke!", "Coca-Cola Company")).toBe(dedupeKey("share a coke", "coca cola"));
    expect(isDuplicate({ title: "Share a  COKE", company: "Coca-Cola" }, [{ title: "Share a Coke", company: "Coca-Cola Co." }])).toBe(true);
  });
  it("does not flag different companies with the same title", () => {
    expect(isDuplicate({ title: "Our origin", company: "A" }, [{ title: "Our origin", company: "B" }])).toBe(false);
  });
  it("makes a short slug", () => { expect(slugify("Hello, World! A very long title with many many words here", "Acme Inc").split("-").length).toBeLessThanOrEqual(8); });
});

describe("search and filters", () => {
  const a = mk({ id: "a", title: "Underdog cereal", company: "Airbnb", year: 2008, category: "founder-origin", industry: "Travel", sector: "travel", tags: ["startup"] });
  const b = mk({ id: "b", title: "Bold slogan", company: "Nike", year: 1988, industry: "Sportswear", sector: "sports", mechanisms: ["pattern-break"] });
  const c = mk({ id: "c", title: "Hidden", company: "Zed", status: "pending" });
  const all = [a, b, c];
  it("returns only published stories", () => { expect(filterStories(all, {}, mechs).map((s) => s.id).sort()).toEqual(["a", "b"]); });
  it("filters by category, mechanism, industry and era", () => {
    expect(filterStories(all, { category: "founder-origin" }, mechs).map((s) => s.id)).toEqual(["a"]);
    expect(filterStories(all, { mechanism: "pattern-break" }, mechs).map((s) => s.id)).toEqual(["b"]);
    expect(filterStories(all, { industry: "Sportswear" }, mechs).map((s) => s.id)).toEqual(["b"]);
    expect(filterStories(all, { era: "2000s" }, mechs).map((s) => s.id)).toEqual(["a"]);
    expect(eraOf(1988)).toBe("1980s");
  });
  it("searches titles, companies, tags and mechanism names; every word must match", () => {
    expect(filterStories(all, { q: "airbnb" }, mechs).map((s) => s.id)).toEqual(["a"]);
    expect(filterStories(all, { q: "startup" }, mechs).map((s) => s.id)).toEqual(["a"]);
    expect(filterStories(all, { q: "pattern break" }, mechs).map((s) => s.id)).toEqual(["b"]);
    expect(filterStories(all, { q: "airbnb nike" }, mechs)).toEqual([]);
  });
  it("combines filters with search", () => { expect(filterStories(all, { q: "nike", category: "founder-origin" }, mechs)).toEqual([]); });
  it("buckets eras and filters by sector", () => {
    expect(eraOf(1765)).toBe("1700s");
    expect(eraOf(1520)).toBe("pre-1800");
    expect(eraOf(1886)).toBe("1800s");
    expect(eraOf(1947)).toBe("1900-1949");
    expect(eraOf(1988)).toBe("1980s");
    const old = mk({ id: "o", year: 1765, sector: "food-drink", status: "published" });
    expect(filterStories([old], { era: "1700s" }, mechs).map((s) => s.id)).toEqual(["o"]);
    expect(filterStories([a, b], { sector: "travel" }, mechs).map((s) => s.id)).toEqual(["a"]);
  });
  it("filters by story type and company, and searches story type", () => {

    expect(filterStories(all, { storyType: "ad" }, mechs).map((s) => s.id).sort()).toEqual(["a", "b"]);
    expect(filterStories(all, { company: "Nike" }, mechs).map((s) => s.id)).toEqual(["b"]);
    const typed = [mk({ id: "t", title: "Launch night", company: "Acme", storyType: "product launch", status: "published" })];
    expect(filterStories(typed, { q: "launch" }, mechs).map((s) => s.id)).toEqual(["t"]);
  });
  it("counts mechanisms and finds related stories", () => {
    expect(mechanismCounts(all)).toEqual({ underdog: 1, "pattern-break": 1 });
    const d = mk({ id: "d", mechanisms: ["underdog"] });
    expect(relatedStories([a, b, d], a).map((s) => s.id)).toEqual(["d"]);
  });
});

describe("submission validation", () => {
  const good: SubmissionInput = { title: "A good story", company: "Acme", year: "2015", category: "classic", storyType: "campaign", industry: "Food",
    hook: "A short but clear hook line.", story: "x".repeat(150), why: "y".repeat(60), lesson: "z".repeat(30), proof: "", mechanisms: ["underdog"], sources: "https://example.com/a" };
  it("accepts a good submission", () => { expect(validateSubmission(good, ["underdog"])).toEqual({}); });
  it("rejects missing source, bad url, unknown mechanism, bad year, bad category", () => {
    expect(validateSubmission({ ...good, sources: "" }, ["underdog"]).sources).toBeTruthy();
    expect(validateSubmission({ ...good, sources: "javascript:alert(1)" }, ["underdog"]).sources).toBeTruthy();
    expect(validateSubmission({ ...good, sources: "ftp://x.com/a" }, ["underdog"]).sources).toBeTruthy();
    expect(validateSubmission({ ...good, mechanisms: ["nope"] }, ["underdog"]).mechanisms).toBeTruthy();
    expect(validateSubmission({ ...good, mechanisms: [] }, ["underdog"]).mechanisms).toBeTruthy();
    expect(validateSubmission({ ...good, year: "3020" }, ["underdog"]).year).toBeTruthy();
    expect(validateSubmission({ ...good, category: "x" }, ["underdog"]).category).toBeTruthy();
  });
  it("parses several links", () => { expect(parseSources("https://a.com, https://b.com\nhttps://c.com")).toHaveLength(3); });
});

describe("store: moderation queue (JSON files)", () => {
  let dir: string;
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), "retold-")); fs.writeFileSync(path.join(dir, "stories.json"), JSON.stringify([mk({ id: "seed", title: "Seed story", company: "Seed Co" })])); process.env.DATA_DIR = dir; });
  afterEach(() => { delete process.env.DATA_DIR; });
  it("holds a submission as pending, hides it, then publishes on approve", async () => {
    const s = await import("@/lib/store");
    const r = await s.addSubmission(mk({ id: "new-one", title: "New thing", company: "NewCo", status: "pending" }));
    expect(r).toEqual({ ok: true, id: "new-one" });
    expect((await s.getPublished()).map((x) => x.id)).toEqual(["seed"]);
    expect((await s.getPending()).map((x) => x.id)).toEqual(["new-one"]);
    expect(await s.approve("new-one")).toBe(true);
    expect((await s.getPublished()).map((x) => x.id).sort()).toEqual(["new-one", "seed"]);
    expect(await s.getPending()).toEqual([]);
  });
  it("rejects duplicates of published and pending stories", async () => {
    const s = await import("@/lib/store");
    expect(await s.addSubmission(mk({ id: "d1", title: "SEED story!", company: "seed co." }))).toEqual({ ok: false, reason: "duplicate" });
    expect((await s.addSubmission(mk({ id: "p1", title: "Brand new", company: "Q" }))).ok).toBe(true);
    expect(await s.addSubmission(mk({ id: "p2", title: "brand new", company: "Q Inc" }))).toEqual({ ok: false, reason: "duplicate" });
  });
  it("reject removes from the queue without publishing", async () => {
    const s = await import("@/lib/store");
    await s.addSubmission(mk({ id: "r1", title: "Reject me", company: "R" }));
    expect(await s.reject("r1")).toBe(true);
    expect(await s.getPending()).toEqual([]);
    expect((await s.getPublished()).map((x) => x.id)).toEqual(["seed"]);
    expect(await s.reject("missing")).toBe(false);
  });
  it("makes ids unique when titles collide across companies", async () => {
    const s = await import("@/lib/store");
    await s.addSubmission(mk({ id: "same", title: "Same", company: "A" }));
    const r = await s.addSubmission(mk({ id: "same", title: "Same", company: "B" }));
    expect(r).toEqual({ ok: true, id: "same-2" });
  });
});

import { isLocalHost } from "@/lib/auth";
describe("admin access", () => {
  it("is only open for localhost hosts", () => {
    expect(isLocalHost("localhost:3000")).toBe(true);
    expect(isLocalHost("127.0.0.1:4310")).toBe(true);
    expect(isLocalHost("the-collectors.vercel.app")).toBe(false);
    expect(isLocalHost("localhost.evil.com")).toBe(false);
    expect(isLocalHost(null)).toBe(false);
  });
});


describe("splitStat", () => {
  it("splits currency and suffix", () => {
    expect(splitStat("$200M")).toEqual({ prefix: "$", value: 200, decimals: 0, suffix: "M" });
    expect(splitStat("$9.2B")).toEqual({ prefix: "$", value: 9.2, decimals: 1, suffix: "B" });
    expect(splitStat("700:4")).toEqual({ prefix: "", value: 700, decimals: 0, suffix: ":4" });
    expect(splitStat("+2%")).toEqual({ prefix: "+", value: 2, decimals: 0, suffix: "%" });
  });
  it("returns null when there is no number", () => {
    expect(splitStat("none")).toBeNull();
  });
  it("formats mid-count values without jumping width of decimals", () => {
    const parts = splitStat("$9.2B")!;
    expect(formatSplit(parts, 0)).toBe("$0.0B");
    expect(formatSplit(parts, 9.2)).toBe("$9.2B");
  });
});
