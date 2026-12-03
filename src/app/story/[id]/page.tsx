import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getStory, getListed, getMechanisms } from "@/lib/store";
import { relatedStories } from "@/lib/query";
import { sectorName, yearDisplay } from "@/lib/taxonomy";
import { neighbors } from "@/lib/visual";
import { isPublicStory, sourceNote } from "@/lib/quality";
import { publicResult, sourceCount, sourceHost } from "@/lib/evidence";
import StoryCard from "@/components/StoryCard";
import Cover from "@/components/Cover";
import StealCard from "@/components/StealCard";
import BookmarkButton from "@/components/BookmarkButton";
import Figures from "@/components/Figures";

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

function Fact({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={wide ? "fact fact-wide" : "fact"}>
      <dt>{label}</dt>
      <dd>{children}</dd>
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
  const { prev, next } = neighbors(all, s.id);
  const why = (s.why ?? "").trim();
  const lesson = (s.lesson ?? "").trim();
  const story = publicResult(s.story);
  const sources = s.sources ?? [];
  const belief = (s.beliefSold ?? "").trim();
  const who = (s.whoItWasFor ?? "").trim();
  const stealThis = (s.stealThis ?? "").trim();
  const resultText = publicResult(s.result ?? s.proof?.text ?? "");
  const toldIn = (s.toldIn ?? "").trim();
  const feeling = (s.feeling ?? "").trim();
  const showLesson = lesson && lesson !== stealThis;
  const note = sourceNote(s);
  const nSources = sourceCount(s);

  return (
    <article id="article" className="story-page">
      <div className="story-shell">
        <div className="story-toolbar">
          <Link className="crumb" href="/browse">← All stories</Link>
          <BookmarkButton id={s.id} compact />
        </div>

        <div className="story-head">
          <div className="story-cover">
            <Cover s={s} size="hero" />
          </div>
          <div className="story-head-text">
            <div className="byline">
              <span className="byline-co">{s.company}</span>
              <span className="pill-tag">{yearDisplay(s)}</span>
              {s.confidence === "high" ? (
                <span className="pill-tag is-verified">Verified</span>
              ) : s.confidence === "medium" ? (
                <span className="pill-tag is-reported">Reported</span>
              ) : null}
            </div>
            <h1 className="dek">{s.hook}</h1>
            {feeling ? <p className="feeling-line">{feeling}</p> : null}
          </div>
        </div>

        {/* Fact sheet: the checkable spine of the entry, above the prose. */}
        <dl className="factsheet">
          {toldIn ? <Fact label="Told in" wide>{toldIn}</Fact> : null}
          <Fact label="Year of telling">{yearDisplay(s)}</Fact>
          <Fact label="Sector">
            <Link href={`/sector/${s.sector}`}>{sectorName(s.sector)}</Link>
          </Fact>
          <Fact label="Story type">{s.storyType}</Fact>
          <Fact label="Sources">
            {nSources > 0 ? <a href="#sources">{nSources} cited</a> : "None cited"}
          </Fact>
          <Fact label="Confidence">
            {s.confidence === "high"
              ? "High — primary or corroborated sources"
              : s.confidence === "medium"
                ? "Medium — based on company or campaign accounts"
                : "Not rated"}
          </Fact>
        </dl>

        {resultText ? (
          <div className="evidence-block">
            <p className="block-label">The evidence people bought in</p>
            <p className="evidence-text"><Figures text={resultText} /></p>
          </div>
        ) : null}

        {story ? (
          <div className="prose">
            <p className="block-label">The story as it was told</p>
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
          <div className="prose" id="sources">
            <p className="block-label">Sources</p>
            {note ? <p className="source-note">{note}</p> : null}
            <ol className="sources">
              {sources.map((x) => (
                <li key={x.url}>
                  <a href={x.url} target="_blank" rel="noopener noreferrer">{x.label}</a>
                  {sourceHost(x.url) ? <span className="source-host">{sourceHost(x.url)}</span> : null}
                </li>
              ))}
            </ol>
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
