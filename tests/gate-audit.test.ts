import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { Story } from "@/lib/types";
import { isPublicStory, qualityIssues } from "@/lib/quality";

const stories: Story[] = JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "data", "stories.json"), "utf8"),
);

describe("published vs public audit", () => {
  it("lists published stories the gate hides", () => {
    const hidden = stories.filter((s) => s.status === "published" && !isPublicStory(s));
    const lines = hidden.map((s) => `${s.id} :: ${qualityIssues(s).map((i) => i.code + ":" + i.detail).join(" | ")}`);
    console.log("hidden count", hidden.length);
    for (const l of lines) console.log(l);
    console.log("public", stories.filter(isPublicStory).length, "status-published", stories.filter((s) => s.status === "published").length);
    expect(hidden.map((s) => s.id)).toEqual([]);
  });
});
