import Link from "next/link";
import { getListed, getMechanisms } from "@/lib/store";
import { filtersFromRecord, facets } from "@/lib/query";
import { toCompactList } from "@/lib/compact";
import { archiveStats } from "@/lib/evidence";
import { countLine } from "@/lib/edition";
import SpecimenMarquee from "@/components/SpecimenMarquee";
import { SECTORS, ERAS } from "@/lib/taxonomy";
import LibraryExplorer from "@/components/LibraryExplorer";
import StoryCard from "@/components/StoryCard";
import { storyOfTheDay } from "@/lib/visual";

type SP = Record<string, string | string[] | undefined>;

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="stat-cell">
      <span className="stat-num">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<SP> }) {
  const [stories, mechs, sp] = await Promise.all([getListed(), getMechanisms(), searchParams]);
  const initial = filtersFromRecord(sp);
  const compact = toCompactList(stories);
  const { sectorCounts, eraCounts } = facets(stories);
  const st = archiveStats(stories);
  const featured = storyOfTheDay(stories);
  const featuredCompact = compact.find((c) => c.id === featured.id);

  return (
    <>
      <header className="hero">
        <div className="hero-paper">
          <div className="wrap hero-head">
            <p className="hero-kicker">
              <span className="stamp">Est. 2026</span>
              {countLine(st.stories, stories.map((s) => s.year))}
            </p>
            <h1 className="hero-title">The Collectors</h1>
            <p className="hero-line">
              The stories brands told.
              <span className="hero-dim"> And the proof people believed them.</span>
            </p>
            <div className="hero-actions">
              <Link href="/browse" className="btn">Browse the archive →</Link>
              <Link href="/steal" className="btn ghost">See the mechanisms</Link>
            </div>
          </div>
          <SpecimenMarquee stories={stories} />
        </div>
        <div className="wrap">
          <div className="stat-strip">
            <Stat value={st.stories.toLocaleString("en-GB")} label="stories" />
            <Stat value={st.companies.toLocaleString("en-GB")} label="brands & movements" />
            <Stat value={st.sources.toLocaleString("en-GB")} label="sources cited" />
            <Stat value={`${st.withFigure}`} label="with a sourced figure" />
            <Stat value={`${st.earliest}–${st.latest}`} label="years covered" />
          </div>
        </div>
      </header>

      {featuredCompact && (
        <section className="section featured-section">
          <div className="wrap">
            <div className="sechead">
              <h2>Story of the day</h2>
              <p className="sec-lede">
                Every entry names the campaign, ad, speech or text where the story was told, the
                year it was told, the feeling it created, and sourced evidence that people bought
                in. Not company history — the belief that made people buy, join or give something
                value.
              </p>
              <p className="sec-blurb">Changes at midnight, Lagos time.</p>
            </div>
            <StoryCard s={featuredCompact} mechs={mechs} variant="feature" />
          </div>
        </section>
      )}

      <LibraryExplorer stories={compact} initial={initial} basePath="/" />

      <section className="section eras-section" id="eras">
        <div className="wrap">
          <div className="sechead">
            <h2>Eras</h2>
            <p className="sec-blurb">Read the library by century and decade.</p>
          </div>
          <div className="era-strip">
            {ERAS.map((e) => {
              const n = eraCounts[e.id] ?? 0;
              return (
                <Link key={e.id} href={`/era/${e.id}`} className={`era-tick${n ? "" : " is-empty"}`}>
                  <span className="era-name">{e.name}</span>
                  <span className="era-count">{n}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section sectors-section" id="sectors">
        <div className="wrap">
          <div className="sechead">
            <h2>Sectors</h2>
            <p className="sec-blurb">The archive, by beat.</p>
          </div>
          <div className="sector-grid">
            {SECTORS.map((s) => {
              const n = sectorCounts[s.id] ?? 0;
              return (
                <Link key={s.id} href={`/sector/${s.id}`} className="sector-tile">
                  <h3>{s.name}</h3>
                  <p>{s.blurb}</p>
                  <span className="sector-count">{n} {n === 1 ? "story" : "stories"}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
