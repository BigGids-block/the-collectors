import Link from "next/link";
import type { Story, Mechanism } from "@/lib/types";
import type { CompactStory } from "@/lib/compact";
import { resultLead, sourceCount, clampWords } from "@/lib/evidence";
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
 * Just the campaign's name. Most toldIn values are "'Name', a film by X for Y,
 * launched in Z" — on a card the tail is wordage, and the name is the thing
 * being archived. When nothing is quoted there is no name to lift, so the line
 * is clamped rather than guessed at.
 */
function campaignName(text: string): string {
  const m = text.match(/['\u2018\u201c]([^'\u2019\u201d]{2,70})['\u2019\u201d]/);
  return m ? m[0] : clampWords(text, 52);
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
        <div className="scard-stage">
          <Cover s={s} size="card" />
        </div>
        <div className="scard-body">
          <div className="scard-head">
            <span className="scard-co">{s.company}</span>
            <span className="scard-yr">{yearDisplay(s)}</span>
          </div>
          <h3 className="scard-hook">{s.hook}</h3>
          {toldIn ? (
            <p className="scard-told">
              <span className="scard-lbl">Told in</span>
              <span className="told-name">{campaignName(toldIn)}</span>
            </p>
          ) : null}
          {evidence ? (
            <p className="scard-result">
              <Figures text={evidence} />
            </p>
          ) : null}
          <Meta s={s} go category={mech?.name} />
        </div>
      </Link>
      <div className="scard-save"><BookmarkButton id={s.id} compact /></div>
    </article>
  );
}
