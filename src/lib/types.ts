import type { SectorId } from "./taxonomy";
export type { SectorId };
export { SECTORS, ERAS } from "./taxonomy";

export type CategoryId = "founder-origin" | "customer" | "campaign-brand" | "product-launch" | "community-movement" | "crypto-fintech" | "classic";
export type Status = "published" | "draft" | "pending" | "rejected";

export interface Source { label: string; url: string }
export interface Proof { text: string; url: string; verify: string }

/** One story. Maps 1:1 to a `stories` table row in Supabase later (arrays -> text[] / jsonb). */
export interface Story {
  id: string;            // slug, unique
  title: string;
  company: string;
  year: number;
  /** Display label when the numeric year is approximate, e.g. "c. 1700s". */
  yearLabel?: string | null;
  category: CategoryId;
  storyType: string;
  region: string;
  industry: string;
  sector: SectorId;
  hook: string;
  story: string;
  why: string;
  proof: Proof | null;
  lesson: string;
  mechanisms: string[];  // slugs from mechanisms.json
  tags: string[];
  sources: Source[];
  featured?: boolean;
  /** Reserved for a later paid tier. Ignored for now — nothing is gated. */
  premium?: boolean;
  status: Status;
  submittedAt: string | null;
  /** Belief/identity the brand sold. Optional on older records. */
  beliefSold?: string | null;
  /** Who the story was for. Optional on older records. */
  whoItWasFor?: string | null;
  /** Concrete outcome text; the proof box is only shown when this (or proof) has a sourced figure. */
  result?: string | null;
  /** Fill-in-the-blank template from research, shown as Steal this. */
  stealThis?: string | null;
  confidence?: "high" | "medium" | null;
  /** Researcher caveats. Stored, not shown raw on the public page. */
  notes?: string | null;
  /** Inbox file the entry was imported from, e.g. head-of-research. */
  researchSource?: string | null;
  /** Public caveat shown near sources (date corrections, company-account notes). */
  sourceNote?: string | null;
  /** The campaign, speech or text in which the story was told, plus its year. */
  toldIn?: string | null;
  /** The identity or feeling the buyer walked away with, in one sentence. */
  feeling?: string | null;
}

export interface Mechanism { slug: string; name: string; plain: string; template: string }

export const CATEGORIES: { id: CategoryId; name: string; blurb: string }[] = [
  { id: "founder-origin", name: "Founder & origin", blurb: "How a company or idea began" },
  { id: "customer", name: "Customer stories", blurb: "Stories where the customer is the star" },
  { id: "campaign-brand", name: "Campaign & brand", blurb: "Campaigns, stunts and brand moves" },
  { id: "product-launch", name: "Product launch", blurb: "How something new reached the world" },
  { id: "community-movement", name: "Community & movement", blurb: "Stories people joined and spread" },
  { id: "crypto-fintech", name: "Crypto, fintech & web3", blurb: "Including African and Nigerian stories" },
  { id: "classic", name: "Non-tech classics", blurb: "Old-school stories that still work" },
];
