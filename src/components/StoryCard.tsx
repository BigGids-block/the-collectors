import Link from "next/link";
import type { Story, Mechanism } from "@/lib/types";
import type { CompactStory } from "@/lib/compact";
import { resultLead, sourceCount } from "@/lib/evidence";
import Cover from "./Cover";
import Figures from "./Figures";
import { yearDisplay, sectorName } from "@/lib/taxonomy";
import BookmarkButton from "./BookmarkButton";

type CardStory = Story | CompactStory;

/** Works for both the compact list shape and a full Story record. */
function evidenceOf(s: CardStory): string {
  if ("resultLead" in s) return s.resultLead;
  return resultLead(s.result ?? s.proof?.text ?? "");
}
function sourcesOf(s: CardStory): number {
  if ("sources" in s && typeof s.sources === "number") return s.sources;
  return sourceCount(s as Story);
}
function confidenceOf(s: CardStory): "high" | "medium" | null {
  return (s as { confidence?: "high" | "medium" | null }).confidence ?? null;
}

function Pills({ s }: { s: CardStory }) {
  const conf = confidenceOf(s);
  return (
    <div className="scard-pills">
      <span className="pill-tag">{yearDisplay(s)}</span>
      {conf === "high" ? (
        <span className="pill-tag is-verified">Verified</span>
      ) : conf === "medium" ? (
        <span className="pill-tag is-reported">Reported</span>
      ) : null}
    </div>
  );
}

function Meta({ s }: { s: CardStory }) {
  const n = sourcesOf(s);
  return (
    <div className="scard-meta">
      <span className="scard-sector">{sectorName(s.sector)}</span>
      {n > 0 && (
        <span className="scard-sources">
          {n} {n === 1 ? "source" : "sources"}
        </span>
      )}
    </div>
  );
}

export default function StoryCard({
  s, mechs = [], variant = "grid",
}: {
  s: CardStory;
  mechs?: Mechanism[];
  variant?: "grid" | "rail" | "feature" | "plain";
}) {
  const mech = "mechanisms" in s && mechs.length
    ? mechs.find((x) => x.slug === s.mechanisms[0])
    : undefined;
  const evidence = evidenceOf(s);
  const toldIn = ("toldIn" in s && s.toldIn) || "";

  if (variant === "feature") {
    return (
      <article className="feature-card">
        <Link href={`/story/${s.id}`} className="feature-link">
          <div className="feature-specimen">
            <Cover s={s} size="feature" />
            <Pills s={s} />
          </div>
          <div className="feature-body">
            <div className="feature-kicker">{s.company}</div>
            <h2 className="feature-hook">{s.hook}</h2>
            {toldIn ? <p className="told-in-kicker">Told in {toldIn}</p> : null}
            {evidence ? (
              <p className="feature-proof">
                <span className="block-label">What happened next</span>
                <Figures text={evidence} />
              </p>
            ) : null}
            <Meta s={s} />
            <span className="text-link">Read the story</span>
          </div>
        </Link>
        <div className="feature-bookmark"><BookmarkButton id={s.id} compact /></div>
      </article>
    );
  }

  return (
    <article className={`scard scard-${variant}`}>
      <Link href={`/story/${s.id}`} className="scard-link">
        <div className="scard-specimen">
          <Cover s={s} size="card" />
          <Pills s={s} />
        </div>
        <div className="scard-body">
          <div className="scard-co">{s.company}</div>
          <h3 className="scard-hook">{s.hook}</h3>
          {toldIn ? <p className="scard-told">Told in {toldIn}</p> : null}
          {evidence ? (
            <p className="scard-result">
              <Figures text={evidence} />
            </p>
          ) : null}
          <Meta s={s} />
          {mech && <div className="scard-mech">{mech.name}</div>}
        </div>
      </Link>
      <div className="scard-save"><BookmarkButton id={s.id} compact /></div>
    </article>
  );
}
