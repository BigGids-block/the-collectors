"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { CompactStory } from "@/lib/compact";
import { SECTORS, ERAS, sectorName, eraName } from "@/lib/taxonomy";
import { filterCompact } from "@/lib/filter-compact";
import { filtersToQuery, hasActiveFilters, type Filters } from "@/lib/query";
import StoryCard from "./StoryCard";

const PAGE = 24;

function Chip({ on, children, onClick }: { on: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className={on ? "chip on" : "chip"} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}

function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="chip-block">
      <p className="chip-label">{label}</p>
      <div className="chip-row" role="group" aria-label={label}>{children}</div>
    </div>
  );
}

export default function LibraryExplorer({
  stories, initial = {}, basePath, types,
}: {
  stories: CompactStory[];
  initial?: Filters;
  basePath: string;
  types?: string[];
}) {
  const router = useRouter();
  const [f, setF] = useState<Filters>(initial);
  const [shown, setShown] = useState(PAGE);
  const skip = useRef(true);
  const storyTypes = useMemo(
    () => types ?? [...new Set(stories.map((s) => s.storyType))].sort((a, b) => a.localeCompare(b)),
    [stories, types],
  );
  const results = useMemo(() => filterCompact(stories, f), [stories, f]);
  const active = hasActiveFilters(f);
  const n = results.length;
  const visible = results.slice(0, shown);

  useEffect(() => { setShown(PAGE); }, [f]);

  useEffect(() => {
    if (skip.current) { skip.current = false; return; }
    const qs = filtersToQuery(f);
    const url = qs ? `${basePath}?${qs}` : basePath;
    const t = window.setTimeout(() => router.replace(url, { scroll: false }), 160);
    return () => window.clearTimeout(t);
  }, [f, basePath, router]);

  const toggle = (key: keyof Filters, value: string) => {
    setF((prev) => ({ ...prev, [key]: prev[key] === value ? undefined : value }));
  };
  const clear = () => setF({});
  const clearKey = (key: keyof Filters) => setF((prev) => ({ ...prev, [key]: undefined }));

  const pills: { key: keyof Filters; label: string }[] = [];
  if (f.q?.trim()) pills.push({ key: "q", label: `“${f.q.trim()}”` });
  if (f.sector) pills.push({ key: "sector", label: sectorName(f.sector) });
  if (f.era) pills.push({ key: "era", label: eraName(f.era) });
  if (f.storyType) pills.push({ key: "storyType", label: f.storyType });
  if (f.category) pills.push({ key: "category", label: f.category });
  if (f.company) pills.push({ key: "company", label: f.company });

  return (
    <div className="library">
      <div className="lib-toolbar">
        <div className="wrap">
          <div className="lib-search">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.6" />
              <path d="M16 16l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <label className="sr-only" htmlFor="lib-q">Search stories</label>
            <input
              id="lib-q"
              type="search"
              placeholder="Search companies, titles, sectors…"
              value={f.q ?? ""}
              onChange={(e) => setF((prev) => ({ ...prev, q: e.target.value }))}
              autoComplete="off"
              enterKeyHint="search"
              spellCheck={false}
            />
            {active && <button type="button" className="lib-clear" onClick={clear}>Clear</button>}
          </div>

          <ChipRow label="Sector">
            <Chip on={!f.sector} onClick={() => setF((p) => ({ ...p, sector: undefined }))}>All</Chip>
            {SECTORS.map((s) => (
              <Chip key={s.id} on={f.sector === s.id} onClick={() => toggle("sector", s.id)}>{s.name}</Chip>
            ))}
          </ChipRow>
          <ChipRow label="Era">
            <Chip on={!f.era} onClick={() => setF((p) => ({ ...p, era: undefined }))}>All</Chip>
            {ERAS.map((e) => (
              <Chip key={e.id} on={f.era === e.id} onClick={() => toggle("era", e.id)}>{e.name}</Chip>
            ))}
          </ChipRow>
          <ChipRow label="Story type">
            <Chip on={!f.storyType} onClick={() => setF((p) => ({ ...p, storyType: undefined }))}>All</Chip>
            {storyTypes.map((v) => (
              <Chip key={v} on={f.storyType === v} onClick={() => toggle("storyType", v)}>{v}</Chip>
            ))}
          </ChipRow>

          <div className="lib-results-row">
            <p className="lib-results" aria-live="polite">
              {n} {n === 1 ? "story" : "stories"}{active ? " match" : ""}
            </p>
            {pills.length > 0 && (
              <div className="active-pills">
                {pills.map((p) => (
                  <button key={p.key} type="button" className="pill" onClick={() => clearKey(p.key)}>
                    {p.label} ×
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {n ? (
        <div className="wrap">
          <div className="cards cards-dense">
            {visible.map((s) => <StoryCard key={s.id} s={s} />)}
          </div>
          {shown < n && (
            <div className="load-more">
              <button type="button" className="btn ghost" onClick={() => setShown((x) => x + PAGE)}>
                Load more ({n - shown} remaining)
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="wrap">
          <div className="empty">
            <p className="empty-mark">?</p>
            <h2>Nothing matches</h2>
            <p>Try a different search, or clear the filters.</p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              <button type="button" className="btn ghost" onClick={clear}>Clear filters</button>
              <Link className="btn" href="/submit">Submit a story</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
