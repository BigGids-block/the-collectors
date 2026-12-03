import Link from "next/link";
import { getListed, getMechanisms } from "@/lib/store";
import { filtersFromRecord, facets } from "@/lib/query";
import { toCompactList } from "@/lib/compact";
import { SECTORS, ERAS } from "@/lib/taxonomy";
import { editionDate, countLine } from "@/lib/edition";
import LibraryExplorer from "@/components/LibraryExplorer";

type SP = Record<string, string | string[] | undefined>;

export default async function Home({ searchParams }: { searchParams: Promise<SP> }) {
  const [stories, , sp] = await Promise.all([getListed(), getMechanisms(), searchParams]);
  const initial = filtersFromRecord(sp);
  const compact = toCompactList(stories);
  const { sectorCounts, eraCounts } = facets(stories);
  const years = stories.map((s) => s.year);
  const dateline = countLine(stories.length, years);

  return (
    <>
      <header className="masthead">
        <div className="wrap">
          <p className="masthead-kicker">
            <span className="stamp">Est. 2026</span>
            Vol. I · No. 1 · {editionDate()}
          </p>
          <h1 className="masthead-title">The Collectors</h1>
          <p className="masthead-dek">{dateline}</p>
          <p className="masthead-line">A public library of stories that worked for brands — from every sector, and every century.</p>
        </div>
      </header>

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
            <p className="sec-blurb">The desk, by beat.</p>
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
