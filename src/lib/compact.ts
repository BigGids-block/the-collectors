import type { Story } from "./types";
import { eraOfStory } from "./taxonomy";
import { logoFor } from "./logos";
import { resultLead, sourceCount } from "./evidence";

export type CompactStory = {
  id: string;
  title: string;
  company: string;
  year: number;
  yearLabel?: string | null;
  hook: string;
  sector: string;
  era: string;
  storyType: string;
  industry: string;
  region: string;
  category: string;
  tags: string[];
  logoSrc: string | null;
  monogram: string;
  toldIn?: string | null;
  feeling?: string | null;
  /** Lead evidence clause, researcher notes stripped. Shown as the card's hard data. */
  resultLead: string;
  /** Number of distinct https sources behind the story. */
  sources: number;
  confidence: "high" | "medium" | null;
};

export function toCompact(s: Story): CompactStory {
  const logo = logoFor(s.company);
  return {
    id: s.id,
    title: s.title,
    company: s.company,
    year: s.year,
    yearLabel: s.yearLabel ?? null,
    hook: s.hook,
    sector: s.sector,
    era: eraOfStory(s),
    storyType: s.storyType,
    industry: s.industry,
    region: s.region,
    category: s.category,
    tags: s.tags,
    logoSrc: logo.src,
    monogram: logo.monogram,
    toldIn: s.toldIn ?? null,
    feeling: s.feeling ?? null,
    resultLead: resultLead(s.result ?? s.proof?.text ?? ""),
    sources: sourceCount(s),
    confidence: s.confidence ?? null,
  };
}

export function toCompactList(stories: Story[]): CompactStory[] {
  return stories.map(toCompact);
}
