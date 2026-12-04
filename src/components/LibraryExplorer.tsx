"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { CompactStory } from "@/lib/compact";
import { SECTORS, ERAS, sectorName, eraName } from "@/lib/taxonomy";
import { filterCompact } from "@/lib/filter-compact";
import { filtersToQuery, hasActiveFilters, type Filters } from "@/lib/query";
import StoryCard from "./StoryCard";
import { useClaimNavSlot } from "./NavFilterSlot";

const PAGE = 24;

function Chip({ on, children, onClick }: { on: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className={on ? "chip on" : "chip"} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}

function Caret() {
  return (
    <svg className="fmenu-caret" width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * One filter in the bar. Opens on hover for pointers, and on click or Enter
 * for everything else — hover alone would leave the whole filter set
 * unreachable by touch and by keyboard.
 */
function FilterMenu({
  label, value, children,
}: { label: string; value?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const hoverable = useRef(false);

  useEffect(() => {
    hoverable.current = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const enter = () => {
    if (!hoverable.current) return;
    window.clearTimeout(timer.current);
    setOpen(true);
  };
  const leave = () => {
    if (!hoverable.current) return;
    window.clearTimeout(timer.current);
    // a short grace period, so crossing the gap to the panel doesn't close it
    timer.current = window.setTimeout(() => setOpen(false), 140);
  };

  return (
    <div className="fmenu" ref={box} onMouseEnter={enter} onMouseLeave={leave}>
      <button
        type="button"
        className={value ? "fmenu-btn is-set" : "fmenu-btn"}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="fmenu-label">{label}</span>
        <span className="fmenu-value">{value ?? "All"}</span>
        <Caret />
      </button>
      <div className="fmenu-pop" hidden={!open} role="group" aria-label={label}>
        <div className="fmenu-grid" onClick={() => setOpen(false)}>{children}</div>
      </div>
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
  /* The home page opens on the hero, whose masthead is part of that design
     (refs/sites/timed-cards-opening.md): logo, links, search, one button. The
     filters belong to the library proper, not to the front door. */
  const slot = useClaimNavSlot(basePath !== "/");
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
      {slot && createPortal(
        <div className="nav-filters">
          <div className="lib-search">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
              <path d="M16 16l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <label className="sr-only" htmlFor="lib-q">Search stories</label>
            <input
              id="lib-q"
              type="search"
              placeholder="Search stories and brands"
              value={f.q ?? ""}
              onChange={(e) => setF((prev) => ({ ...prev, q: e.target.value }))}
              autoComplete="off"
              enterKeyHint="search"
              spellCheck={false}
            />
          </div>
          <FilterMenu label="Sector" value={f.sector ? sectorName(f.sector) : undefined}>
            <Chip on={!f.sector} onClick={() => setF((p) => ({ ...p, sector: undefined }))}>All</Chip>
            {SECTORS.map((x) => (
              <Chip key={x.id} on={f.sector === x.id} onClick={() => toggle("sector", x.id)}>{x.name}</Chip>
            ))}
          </FilterMenu>
          <FilterMenu label="Era" value={f.era ? eraName(f.era) : undefined}>
            <Chip on={!f.era} onClick={() => setF((p) => ({ ...p, era: undefined }))}>All</Chip>
            {ERAS.map((e) => (
              <Chip key={e.id} on={f.era === e.id} onClick={() => toggle("era", e.id)}>{e.name}</Chip>
            ))}
          </FilterMenu>
          <FilterMenu label="Story type" value={f.storyType}>
            <Chip on={!f.storyType} onClick={() => setF((p) => ({ ...p, storyType: undefined }))}>All</Chip>
            {storyTypes.map((v) => (
              <Chip key={v} on={f.storyType === v} onClick={() => toggle("storyType", v)}>{v}</Chip>
            ))}
          </FilterMenu>
          {active && <button type="button" className="lib-clear" onClick={clear}>Clear</button>}
        </div>,
        slot,
      )}

      <div className="wrap lib-status">
        <p className="lib-count" aria-live="polite">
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
