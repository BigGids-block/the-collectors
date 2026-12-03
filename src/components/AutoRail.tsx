"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { prefersReducedMotion } from "@/lib/stat";

type Props = {
  children: ReactNode;
  direction?: 1 | -1;
  speed?: number;
  arrows?: boolean;
  className?: string;
  label?: string;
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
};

export default function AutoRail({
  children,
  direction = 1,
  speed = 0.4,
  arrows = false,
  className = "",
  label,
  headerLeft,
  headerRight,
}: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const firstSet = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const reduced = useRef(false);
  const offscreen = useRef(false);
  const programmatic = useRef(false);
  const resumeTimer = useRef<number>(0);

  const setWidth = useCallback(() => {
    const el = scroller.current;
    const set = firstSet.current;
    if (!el || !set) return 0;
    const gap = Number.parseFloat(getComputedStyle(el).columnGap || getComputedStyle(el).gap) || 0;
    return set.offsetWidth + gap;
  }, []);

  const wrap = useCallback(() => {
    const el = scroller.current;
    const w = setWidth();
    if (!el || w <= 0) return;
    programmatic.current = true;
    if (el.scrollLeft >= w) el.scrollLeft -= w;
    else if (el.scrollLeft < 0) el.scrollLeft += w;
    programmatic.current = false;
  }, [setWidth]);

  const pause = useCallback(() => {
    paused.current = true;
    window.clearTimeout(resumeTimer.current);
  }, []);

  const resumeSoon = useCallback((ms = 1400) => {
    window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => {
      wrap();
      paused.current = false;
    }, ms);
  }, [wrap]);

  const nudge = useCallback((dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    pause();
    const item = el.querySelector<HTMLElement>(".auto-rail-set > *");
    const styles = getComputedStyle(el);
    const gap = Number.parseFloat(styles.columnGap || styles.gap) || 0;
    const step = (item?.offsetWidth ?? 280) + gap;
    const reducedNow = prefersReducedMotion();
    programmatic.current = true;
    el.scrollBy({ left: dir * step, behavior: reducedNow ? "auto" : "smooth" });
    window.setTimeout(() => { programmatic.current = false; wrap(); }, reducedNow ? 20 : 420);
    resumeSoon(1800);
  }, [pause, resumeSoon, wrap]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    reduced.current = prefersReducedMotion();

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMq = () => { reduced.current = mq.matches; };
    mq.addEventListener("change", onMq);

    const place = () => {
      const w = setWidth();
      if (w > 0 && direction < 0) {
        programmatic.current = true;
        el.scrollLeft = w;
        programmatic.current = false;
      }
    };
    place();

    const io = new IntersectionObserver(
      ([e]) => { offscreen.current = !e.isIntersecting; },
      { rootMargin: "80px 0px" },
    );
    io.observe(el);

    let raf = 0;
    let last = performance.now();
    let acc = 0; // fractional px — browsers snap scrollLeft to whole pixels
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(32, now - last);
      last = now;
      if (paused.current || reduced.current || offscreen.current || document.hidden) return;
      const w = setWidth();
      if (w <= 0 || el.scrollWidth <= el.clientWidth + 4) return;
      acc += direction * speed * (dt / 16.67);
      const step = acc > 0 ? Math.floor(acc) : Math.ceil(acc);
      if (step === 0) return;
      acc -= step;
      programmatic.current = true;
      let next = el.scrollLeft + step;
      if (next >= w) next -= w;
      if (next < 0) next += w;
      el.scrollLeft = next;
      programmatic.current = false;
    };
    raf = requestAnimationFrame(tick);

    const onUser = () => { pause(); resumeSoon(); };
    const onLeave = () => resumeSoon(600);
    const onUp = () => resumeSoon();

    el.addEventListener("pointerdown", pause);
    el.addEventListener("pointerenter", pause);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("wheel", onUser, { passive: true });
    el.addEventListener("touchstart", pause, { passive: true });

    const onVis = () => { last = performance.now(); };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("resize", place);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      mq.removeEventListener("change", onMq);
      el.removeEventListener("pointerdown", pause);
      el.removeEventListener("pointerenter", pause);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("wheel", onUser);
      el.removeEventListener("touchstart", pause);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", place);
      window.clearTimeout(resumeTimer.current);
    };
  }, [direction, speed, pause, resumeSoon, setWidth]);

  const showHead = headerLeft || headerRight || arrows;

  return (
    <div className={`auto-rail-root ${className}`.trim()}>
      {showHead && (
        <div className="wrap sechead">
          {headerLeft}
          <div className="sechead-actions">
            {arrows && (
              <div className="rail-arrows">
                <button type="button" className="rail-arrow" aria-label="Previous stories" onClick={() => nudge(-1)}>
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 3.5 6 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
                <button type="button" className="rail-arrow" aria-label="Next stories" onClick={() => nudge(1)}>
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.5 10 8 5.5 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              </div>
            )}
            {headerRight}
          </div>
        </div>
      )}
      <div className="auto-rail-fade">
        <div className="auto-rail" ref={scroller} role="list" aria-label={label}>
          <div className="auto-rail-set" ref={firstSet}>{children}</div>
          <div className="auto-rail-set" aria-hidden="true">{children}</div>
        </div>
      </div>
    </div>
  );
}
