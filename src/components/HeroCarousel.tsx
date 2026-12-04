"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Cover from "./Cover";
import { yearDisplay } from "@/lib/taxonomy";

type Slide = {
  id: string;
  company: string;
  year: number;
  yearLabel?: string | null;
  logoSrc?: string | null;
  monogram?: string;
  hook: string;
};

/**
 * The carousel inside the hero, after refs/sites/timed-cards-opening.md.
 *
 * The reference runs photographs of places off the right edge of the screen.
 * We have no photographs, so the brand mark is the picture: bright card faces
 * on the dark field, which is what made the reference's photos read.
 *
 * Scroll-driven rather than index-driven — the track is a real scroller, so a
 * trackpad, a touch swipe and the arrows all do the same thing, and the cards
 * keep running off the edge instead of snapping to a page.
 */
export default function HeroCarousel({ slides }: { slides: Slide[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [ends, setEnds] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>(".hcard");
    const step = card ? card.offsetWidth + 16 : 1;
    setAt(Math.min(slides.length - 1, Math.round(el.scrollLeft / step)));
    setEnds({
      start: el.scrollLeft <= 2,
      end: el.scrollLeft >= el.scrollWidth - el.clientWidth - 2,
    });
  }, [slides.length]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      el.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const nudge = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>(".hcard");
    const step = card ? card.offsetWidth + 16 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  if (!slides.length) return null;

  return (
    <div className="hcar">
      <div className="hcar-track" ref={track} role="list">
        {slides.map((s) => (
          <Link key={s.id} href={`/story/${s.id}`} className="hcard" role="listitem">
            <span className="hcard-face">
              <Cover s={s} size="card" />
            </span>
            <span className="hcard-cap">
              <span className="hcard-co">{s.company}</span>
              <span className="hcard-yr">{yearDisplay(s)}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="hcar-controls">
        <button
          type="button"
          className="hcar-arrow"
          onClick={() => nudge(-1)}
          disabled={ends.start}
          aria-label="Previous stories"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M14.5 5 8 12l6.5 7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          className="hcar-arrow"
          onClick={() => nudge(1)}
          disabled={ends.end}
          aria-label="More stories"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M9.5 5 16 12l-6.5 7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <p className="hcar-count" aria-live="polite">
          <span className="hcar-now">{String(at + 1).padStart(2, "0")}</span>
          <span className="hcar-of">/ {String(slides.length).padStart(2, "0")}</span>
        </p>
      </div>
    </div>
  );
}
