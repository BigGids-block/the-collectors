import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resultLead, publicResult, tokenizeFigures, archiveStats, sentences, hasFigure } from "../src/lib/evidence";

const rows = JSON.parse(readFileSync("data/stories.json", "utf8"));
const listed = rows.filter((r: any) => r.status === "published" && (r.toldIn || "").trim() && (r.feeling || "").trim());

describe("evidence", () => {
  it("strips researcher voice", () => {
    expect(publicResult("I did not find a figure. The brand sold 2 million units.")).toBe("The brand sold 2 million units.");
    expect(resultLead("I could not verify this.")).toBe("");
  });
  it("keeps decimals and abbreviations whole", () => {
    expect(sentences("Sales hit $1.36 billion. Then more.")).toEqual(["Sales hit $1.36 billion.", "Then more."]);
  });
  it("tokenizes figures", () => {
    const t = tokenizeFigures("It raised $115 million in 2014 from 17,000 donors.");
    expect(t.filter((x) => x.figure).map((x) => x.text)).toEqual(["$115 million", "17,000"]);
  });
  it("reports real coverage", () => {
    const leads = listed.map((s: any) => resultLead(s.result));
    const nonEmpty = leads.filter(Boolean);
    const st = archiveStats(listed);
    console.log("listed", listed.length, "leads", nonEmpty.length, "stats", st);
    const voice = nonEmpty.filter((l: string) => /\bI (did|could|opened|found|was)\b/.test(l));
    console.log("leaked researcher voice:", voice.length, voice.slice(0, 3));
    const tooLong = nonEmpty.filter((l: string) => l.length > 133);
    console.log("over limit:", tooLong.length);
    console.log("SAMPLE:"); nonEmpty.slice(0, 10).forEach((l: string) => console.log("  •", l));
    expect(voice.length).toBe(0);
    expect(tooLong.length).toBe(0);
  });
});

describe("figure regex is stateless", () => {
  it("finds figures no matter how many strings were scanned before", () => {
    const texts = [
      "Raised $115 million in 2014.",
      "Apple reported two years and $2 billion in losses; market share rose to 4.1 percent.",
      "Sales grew to 3 million cases.",
      "Over 27,000 community members.",
    ];
    for (const t of texts) {
      expect(hasFigure(t)).toBe(true);
      expect(tokenizeFigures(t).some((x) => x.figure)).toBe(true);
    }
    // the Apple clause must yield BOTH figures
    const apple = tokenizeFigures(texts[1]).filter((x) => x.figure).map((x) => x.text);
    expect(apple).toEqual(["$2 billion", "4.1 percent"]);
  });
});
