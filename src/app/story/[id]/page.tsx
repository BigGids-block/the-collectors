import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getStory, getListed, getMechanisms } from "@/lib/store";
import { relatedStories } from "@/lib/query";
import { sectorName, yearDisplay } from "@/lib/taxonomy";
import { neighbors, proofStat, hasSourcedFigure } from "@/lib/visual";
import { isPublicStory, sourceNote } from "@/lib/quality";
import StoryCard from "@/components/StoryCard";
import Cover from "@/components/Cover";
import StealCard from "@/components/StealCard";
import BookmarkButton from "@/components/BookmarkButton";
import CountUp from "@/components/CountUp";


function StealTemplate({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\])/g);
  return (
    <div className="steal">
      <p className="tpl">
        {parts.map((part, i) =>
          part.startsWith("[") && part.endsWith("]")
            ? <mark key={i}>{part.slice(1, -1)}</mark>
            : <span key={i}>{part}</span>
        )}
      </p>
    </div>
  );
}

export async function generateStaticParams() {
  const all = await getListed();
  return all.map((s) => ({ id: s.id }));
}
export const dynamicParams = true;

type P = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const s = await getStory((await params).id);
  if (!s || !isPublicStory(s)) return { title: "Story not found" };
  return { title: s.title, description: s.hook };
}

export default async function StoryPage({ params }: P) {
  const { id } = await params;
  const [s, all, mechs] = await Promise.all([getStory(id), getListed(), getMechanisms()]);
  if (!s || !isPublicStory(s)) notFound();
  const mine = s.mechanisms.map((m) => mechs.find((x) => x.slug === m)).filter((m): m is NonNullable<typeof m> => !!m);
  const related = relatedStories(all, s);
  const showProof = hasSourcedFigure(s);
  const stat = showProof ? proofStat(s) : null;
  const { prev, next } = neighbors(all, s.id);
  const why = (s.why ?? "").trim();
  const lesson = (s.lesson ?? "").trim();
  const story = (s.story ?? "").trim();
  const sources = s.sources ?? [];
  const belief = (s.beliefSold ?? "").trim();
  const who = (s.whoItWasFor ?? "").trim();
  const stealThis = (s.stealThis ?? "").trim();
  const resultText = (s.result ?? "").trim();
  const toldIn = (s.toldIn ?? "").trim();
  const feeling = (s.feeling ?? "").trim();
  const showLesson = lesson && lesson !== stealThis;
  const note = sourceNote(s);

  return (
    <article id="article" className="story-page">
      <div className="story-shell">
        <div className="story-toolbar">
          <Link className="crumb" href="/browse">← All stories</Link>
          <BookmarkButton id={s.id} compact />
        </div>

        <div className="story-cover">
          <Cover s={s} size="hero" />
        </div>

        <div className="byline">
          <span>{s.company}</span>
          <span>{yearDisplay(s)}</span>
          <span>{sectorName(s.sector)}</span>
          <span>{s.storyType}</span>
        </div>

        {toldIn ? (
          <p className="told-in"><span className="block-label">Told in</span> {toldIn}</p>
        ) : null}

        <h1 className="dek">{s.hook}</h1>

        {feeling ? (
          <p className="feeling-line"><span className="block-label">The feeling</span> {feeling}</p>
        ) : null}

        {story ? (
          <div className="prose">
            <p className="block-label">The story</p>
            <p className="story-lead">{story}</p>
          </div>
        ) : null}

        {belief ? (
          <div className="belief-block reveal-on-scroll">
            <p className="block-label">The belief sold</p>
            <p>{belief}</p>
          </div>
        ) : null}

        {who ? (
          <div className="belief-block reveal-on-scroll">
            <p className="block-label">Who it was for</p>
            <p>{who}</p>
          </div>
        ) : null}

        {why ? (
          <div className="why why-inflow reveal-on-scroll">
            <p className="block-label">Why it worked</p>
            <blockquote>{why}</blockquote>
          </div>
        ) : null}

        {showProof && s.proof ? (
          <div className="proof-block reveal-on-scroll">
            <p className="block-label">The result</p>
            {stat && <div className="stat"><CountUp text={stat.short} /></div>}
            {stat?.label && <p style={{ marginBottom: 8 }}>{stat.label}</p>}
            <p>{s.proof.text} {s.proof.url ? <a href={s.proof.url} target="_blank" rel="noopener noreferrer">Source</a> : null}</p>
          </div>
        ) : resultText ? (
          <div className="prose reveal-on-scroll">
            <p className="block-label">The result</p>
            <p>{resultText}</p>
          </div>
        ) : null}

        {showLesson ? (
          <div className="prose">
            <p className="block-label">The lesson you can reuse</p>
            <p>{lesson}</p>
          </div>
        ) : null}

        {(stealThis || mine.length > 0) ? (
          <div className="prose">
            <p className="block-label">Steal this</p>
            {stealThis ? <StealTemplate text={stealThis} /> : null}
            {mine.map((m) => <StealCard key={m.slug} m={m} />)}
          </div>
        ) : null}

        {sources.length > 0 ? (
          <div className="prose">
            <p className="block-label">Sources</p>
            {note ? <p className="source-note">{note}</p> : null}
            <ul className="sources">{sources.map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noopener noreferrer">{x.label}</a></li>)}</ul>
            <p className="hint">Summary is in our own words. Read the original for the full account.</p>
          </div>
        ) : null}

        <nav className="pager" aria-label="Next and previous stories">
          {prev ? (
            <Link href={`/story/${prev.id}`}>
              <div className="dir">Previous</div>
              <h3>{prev.company}</h3>
            </Link>
          ) : <span />}
          {next ? (
            <Link href={`/story/${next.id}`} className="next">
              <div className="dir">Next</div>
              <h3>{next.company}</h3>
            </Link>
          ) : <span />}
        </nav>
      </div>

      {related.length > 0 && (
        <section className="section">
          <div className="wrap">
            <h2>Similar stories</h2>
            <div className="cards">{related.map((r) => <StoryCard key={r.id} s={r} mechs={mechs} />)}</div>
          </div>
        </section>
      )}
    </article>
  );
}
