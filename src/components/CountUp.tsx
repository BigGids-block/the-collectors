"use client";

import { useEffect, useRef } from "react";
import { formatSplit, prefersReducedMotion, splitStat } from "@/lib/stat";

export default function CountUp({ text }: { text: string }) {
  const live = useRef<HTMLSpanElement>(null);
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const parts = splitStat(text);
    const node = live.current;
    const wrap = root.current;
    if (!node || !wrap || !parts || prefersReducedMotion()) return;

    let raf = 0;
    let started = false;
    const duration = 900;

    const run = () => {
      if (started) return;
      started = true;
      const from = 0;
      const t0 = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - t0) / duration);
        const eased = 1 - (1 - t) ** 3;
        const cur = from + (parts.value - from) * eased;
        node.textContent = formatSplit(parts, t === 1 ? parts.value : cur);
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      node.textContent = formatSplit(parts, 0);
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { run(); io.disconnect(); } },
      { threshold: 0.4 },
    );
    io.observe(wrap);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [text]);

  return (
    <span className="count-up" ref={root}>
      <span className="count-up-ph" aria-hidden="true">{text}</span>
      <span className="count-up-live" ref={live} aria-hidden="true">{text}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}
