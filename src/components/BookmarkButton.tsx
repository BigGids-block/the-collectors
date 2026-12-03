"use client";
import { useEffect, useState } from "react";
import { readSaved, toggleSaved, SAVED_EVENT } from "@/lib/saved";

export default function BookmarkButton({ id, compact = false }: { id: string; compact?: boolean }) {
  const [on, setOn] = useState(false);
  const [pop, setPop] = useState(false);
  useEffect(() => {
    const sync = () => setOn(readSaved().includes(id));
    sync();
    window.addEventListener(SAVED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(SAVED_EVENT, sync); window.removeEventListener("storage", sync); };
  }, [id]);
  return (
    <button
      type="button"
      className={`iconbtn bookmark ${on ? "on" : ""} ${pop ? "pop" : ""}`}
      aria-pressed={on}
      aria-label={on ? "Remove from saved" : "Save this story"}
      title={on ? "Saved" : "Save"}
      onAnimationEnd={() => setPop(false)}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const next = toggleSaved(id).includes(id);
        setOn(next);
        if (next) setPop(true);
      }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M6 4.5h12a1 1 0 0 1 1 1V20l-7-4-7 4V5.5a1 1 0 0 1 1-1z" />
      </svg>
      {!compact && <span className="sr-only" />}
    </button>
  );
}
