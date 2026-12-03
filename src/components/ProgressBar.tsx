"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export default function ProgressBar() {
  const path = usePathname();
  const on = path.startsWith("/story/");
  const [p, setP] = useState(0);
  useEffect(() => {
    if (!on) return;
    const tick = () => {
      const el = document.getElementById("article");
      if (!el) return setP(0);
      const start = el.offsetTop;
      const h = el.scrollHeight - window.innerHeight;
      const y = window.scrollY - start;
      setP(h <= 0 ? 1 : Math.min(1, Math.max(0, y / h)));
    };
    tick();
    window.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", tick);
    return () => { window.removeEventListener("scroll", tick); window.removeEventListener("resize", tick); };
  }, [on, path]);
  if (!on) return null;
  return (
    <div className="progress" role="progressbar" aria-label="Reading progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)}>
      <span style={{ transform: `scaleX(${p})` }} />
    </div>
  );
}
