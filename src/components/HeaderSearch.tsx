"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

/** Persistent search in the masthead; hands off to the library explorer on /browse. */
export default function HeaderSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      className="hsearch"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const v = q.trim();
        router.push(v ? `/browse?q=${encodeURIComponent(v)}` : "/browse");
      }}
    >
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
        <path d="M16 16l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <label className="sr-only" htmlFor="hsearch-q">Search stories and brands</label>
      <input
        id="hsearch-q"
        type="search"
        placeholder="Search stories and brands"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoComplete="off"
        enterKeyHint="search"
        spellCheck={false}
      />
    </form>
  );
}
