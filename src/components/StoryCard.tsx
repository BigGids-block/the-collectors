import Link from "next/link";
import type { Story, Mechanism } from "@/lib/types";
import type { CompactStory } from "@/lib/compact";
import { proofStat } from "@/lib/visual";
import Cover from "./Cover";
import { yearDisplay } from "@/lib/taxonomy";
import BookmarkButton from "./BookmarkButton";
import CountUp from "./CountUp";

type CardStory = Story | CompactStory;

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
  const stat = "proof" in s ? proofStat(s) : null;
  if (variant === "feature") {
    return (
      <article className="feature-card">
        <Link href={`/story/${s.id}`} className="feature-link">
          <Cover s={s} size="feature" />
          <div className="feature-body">
            <div className="feature-kicker">
              <span>{s.company} · {yearDisplay(s)}</span>
            </div>
            {"toldIn" in s && s.toldIn ? <p className="told-in-kicker">{s.toldIn}</p> : null}
            <h2 className="feature-hook">{s.hook}</h2>
            {"feeling" in s && s.feeling ? <p className="feeling-kicker">{s.feeling}</p> : null}
            {stat && <p className="feature-proof"><b><CountUp text={stat.short} /></b> {stat.label}</p>}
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
        <Cover s={s} size="card" />
        <div className="scard-body">
          <div className="scard-co">{s.company}</div>
          {"toldIn" in s && s.toldIn ? <p className="scard-told">{s.toldIn}</p> : null}
          <h3 className="scard-hook">{s.hook}</h3>
          {"feeling" in s && s.feeling ? <p className="scard-feeling">{s.feeling}</p> : null}
          <div className="scard-meta">{yearDisplay(s)}</div>
          {mech && <div className="scard-mech">{mech.name}</div>}
        </div>
      </Link>
      <div className="scard-save"><BookmarkButton id={s.id} compact /></div>
    </article>
  );
}
