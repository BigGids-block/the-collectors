"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Story, Mechanism } from "@/lib/types";
import { readSaved, SAVED_EVENT } from "@/lib/saved";
import StoryCard from "./StoryCard";

export default function SavedList({ stories, mechs }: { stories: Story[]; mechs: Mechanism[] }) {
  const [ids, setIds] = useState<string[] | null>(null);
  useEffect(() => {
    const sync = () => setIds(readSaved());
    sync();
    window.addEventListener(SAVED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(SAVED_EVENT, sync); window.removeEventListener("storage", sync); };
  }, []);
  const saved = useMemo(() => {
    if (!ids) return [];
    const map = new Map(stories.map((s) => [s.id, s]));
    return ids.map((id) => map.get(id)).filter((s): s is Story => !!s);
  }, [ids, stories]);

  if (ids === null) return <p className="kv">Loading your saved stories…</p>;
  if (!saved.length) {
    return (
      <div className="empty" data-shot="saved-empty">
        <p className="empty-mark">□</p>
        <h2>Nothing saved yet</h2>
        <p>Tap the bookmark on a story to keep it here, on this phone.</p>
        <Link className="btn" href="/browse">Browse the library</Link>
      </div>
    );
  }
  return (
    <>
      <p className="kv">{saved.length} saved {saved.length === 1 ? "story" : "stories"}</p>
      <div className="cards">{saved.map((s) => <StoryCard key={s.id} s={s} mechs={mechs} />)}</div>
    </>
  );
}
