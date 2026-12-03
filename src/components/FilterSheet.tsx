"use client";
import { useRef } from "react";
import Link from "next/link";
import { CATEGORIES, type Mechanism } from "@/lib/types";
import type { Filters } from "@/lib/query";

export default function FilterSheet({
  filters, industries, eras, mechs, counts, resultCount,
}: {
  filters: Filters;
  industries: string[];
  eras: string[];
  mechs: Mechanism[];
  counts: Record<string, number>;
  resultCount: number;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const active = [filters.category, filters.mechanism, filters.industry, filters.era].filter(Boolean).length;
  const open = () => { dlg.current?.showModal(); };
  const close = () => { dlg.current?.close(); };

  return (
    <>
      <div className="browse-sticky">
        <form className="searchbar" action="/browse" method="get" role="search">
          {filters.category && <input type="hidden" name="category" value={filters.category} />}
          {filters.mechanism && <input type="hidden" name="mechanism" value={filters.mechanism} />}
          {filters.industry && <input type="hidden" name="industry" value={filters.industry} />}
          {filters.era && <input type="hidden" name="era" value={filters.era} />}
          <label className="sr-only" htmlFor="q">Search stories</label>
          <input id="q" name="q" type="search" defaultValue={filters.q ?? ""} placeholder="Search underdog, Nigeria, Super Bowl…" />
          <button className="btn" type="submit">Search</button>
        </form>
        <div className="browse-actions">
          <button type="button" className="btn ghost filter-btn" data-shot="filters" onClick={open}>
            Filters{active > 0 ? <span className="badge">{active}</span> : null}
          </button>
          {active > 0 && <Link className="btn ghost" href={filters.q ? `/browse?q=${encodeURIComponent(filters.q)}` : "/browse"}>Clear</Link>}
        </div>
      </div>

      <form className="filters-desktop filters" action="/browse" method="get">
        {filters.q && <input type="hidden" name="q" value={filters.q} />}
        <Fields filters={filters} industries={industries} eras={eras} mechs={mechs} counts={counts} />
        <div className="full filter-actions">
          <button className="btn" type="submit">Apply</button>
          {active > 0 && <Link className="btn ghost" href={filters.q ? `/browse?q=${encodeURIComponent(filters.q)}` : "/browse"}>Clear</Link>}
        </div>
      </form>

      <dialog ref={dlg} className="sheet" aria-labelledby="filter-title">
        <form className="sheet-form" action="/browse" method="get">
          {filters.q && <input type="hidden" name="q" value={filters.q} />}
          <div className="sheet-head">
            <h2 id="filter-title">Filters</h2>
            <button type="button" className="iconbtn" onClick={close} aria-label="Close filters">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg>
            </button>
          </div>
          <Fields filters={filters} industries={industries} eras={eras} mechs={mechs} counts={counts} />
          <div className="sheet-actions">
            <button className="btn" type="submit">Show {resultCount} {resultCount === 1 ? "story" : "stories"}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}

function Fields({
  filters, industries, eras, mechs, counts,
}: {
  filters: Filters;
  industries: string[];
  eras: string[];
  mechs: Mechanism[];
  counts: Record<string, number>;
}) {
  return (
    <>
      <div>
        <label htmlFor="category">Type</label>
        <select id="category" name="category" defaultValue={filters.category ?? ""}>
          <option value="">All</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="mechanism">What to steal</label>
        <select id="mechanism" name="mechanism" defaultValue={filters.mechanism ?? ""}>
          <option value="">All</option>
          {mechs.filter((m) => counts[m.slug]).map((m) => <option key={m.slug} value={m.slug}>{m.name} ({counts[m.slug]})</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="industry">Industry</label>
        <select id="industry" name="industry" defaultValue={filters.industry ?? ""}>
          <option value="">All</option>
          {industries.map((i) => <option key={i}>{i}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="era">Year</label>
        <select id="era" name="era" defaultValue={filters.era ?? ""}>
          <option value="">Any</option>
          {eras.map((e) => <option key={e}>{e}</option>)}
        </select>
      </div>
    </>
  );
}
