import Link from "next/link";
import type { Story, Mechanism } from "@/lib/types";
import type { CompactStory } from "@/lib/compact";
import { resultLead, sourceCount } from "@/lib/evidence";
import Cover from "./Cover";
import Mark from "./Mark";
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

function Pills({ s, category }: { s: CardStory; category?: string }) {
  const conf = confidenceOf(s);
  return (
    <div className="scard-pills">
      {category ? <span className="pill-tag is-category">{category}</span> : null}
      <span className="pill-tag">{yearDisplay(s)}</span>
      {conf === "high" ? (
        <span className="pill-tag is-verified">Verified</span>
      ) : conf === "medium" ? (
        <span className="pill-tag is-reported">Reported</span>
      ) : null}
    </div>
  );
}

function Meta({ s, go = false, category }: { s: CardStory; go?: boolean; category?: string }) {
  const n = sourcesOf(s);
  const conf = confidenceOf(s);
  return (
    <div className="scard-meta">
      {category ? <span className="scard-cat">{category}</span> : null}
      <span className="scard-sector">{sectorName(s.sector)}</span>
      {n > 0 && (
        <span className="scard-sources">
          {n} {n === 1 ? "source" : "sources"}
        </span>
      )}
      {/* Only the distinguishing badge. 166 of 178 public stories are
          "Reported", so printing it on every card is noise that crowds the
          sector out of the rail; the source count carries provenance here and
          the story page states the confidence in full. */}
      {conf === "high" ? (
        <span className="scard-conf is-verified">Verified</span>
      ) : null}
      {go && <span className="scard-go" aria-hidden="true">&#8599;</span>}
    </div>
  );
}

/**
 * The "Told in" line, with the named campaign/ad/text picked out in the accent
 * colour. Many toldIn values quote the name; when none is quoted the line just
 * renders plain rather than guessing where the name ends.
 */
function ToldIn({ text }: { text: string }) {
  const m = text.match(/['\u2018\u201c]([^'\u2019\u201d]{2,60})['\u2019\u201d]/);
  if (!m || m.index === undefined) return <>Told in {text}</>;
  const start = m.index;
  const end = start + m[0].length;
  return (
    <>
      Told in {text.slice(0, start)}
      <span className="told-name">{m[0]}</span>
      {text.slice(end)}
    </>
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
        <div className="scard-head">
          <Mark s={s} />
          <span className="scard-co">{s.company}</span>
          <span className="scard-yr">{yearDisplay(s)}</span>
        </div>
        <h3 className="scard-hook">{s.hook}</h3>
        {toldIn ? (
          <p className="scard-told"><ToldIn text={toldIn} /></p>
        ) : null}
        {evidence ? (
          <p className="scard-result">
            <Figures text={evidence} />
          </p>
        ) : null}
        <Meta s={s} go category={mech?.name} />
      </Link>
      <div className="scard-save"><BookmarkButton id={s.id} compact /></div>
    </article>
  );
}
