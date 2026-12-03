#!/usr/bin/env python3
"""Resumable rewrite + quality-gate apply for The Collectors.

Usage:
  python3 scripts/ingest/rewrite.py index      # build URL -> extract map
  python3 scripts/ingest/rewrite.py candidates # rank rewrite candidates
  python3 scripts/ingest/rewrite.py apply      # merge progress.jsonl into stories.json

Progress file: data/ingest/rewrite/progress.jsonl (one JSON object per line)
Each rewritten record:
  {"id": "...", "status": "rewritten", "story": {fields to merge}}
or skipped:
  {"id": "...", "status": "skipped", "reason": "no usable story in extract"}
"""
from __future__ import annotations

import json, re, sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path("/workspace/story-archive")
INGEST = ROOT / "data" / "ingest"
REWRITE = INGEST / "rewrite"
PAGES = INGEST / "pages"
STORIES = ROOT / "data" / "stories.json"
INDEX = REWRITE / "url-index.json"
CANDIDATES = REWRITE / "candidates.jsonl"
PROGRESS = REWRITE / "progress.jsonl"
REPORT = REWRITE / "report.json"

SEED_IDS = json.loads((ROOT / "src" / "lib" / "seed-ids.ts").read_text().split("=", 1)[1].split(";")[0])
SEED = set(SEED_IDS)

TEMPLATE_LESSONS = {
    "A launch is a story when the record still names the year, the product and what it changed.",
    "A campaign earns a place when people can still point to what it said or what followed.",
    "Origin stories last when the first move is specific enough to retell.",
    "A short line lasts when people can repeat it without looking it up.",
    "Keep the fact that can be checked, and drop the rest.",
}

PRIORITY = re.compile(
    r"\b(campaign|slogan|motto|tagline|rebrand|advertis|commercial|jingle|"
    r"launch(?:ed|es|ing)?|introduced|released|unveiled|comeback|turnaround|"
    r"pivot(?:ed)?|founded|founding|origin|invented|introduced|product launch|"
    r"super bowl|billboard|poster)\b",
    re.I,
)
OUTCOME = re.compile(
    r"\b(sold|sales|raised|grew|growth|became|become|award|awarded|million|billion|"
    r"percent|per cent|%|customers?|users?|subscribers?|viewers?|best[- ]selling|"
    r"widely|iconic|famous|leading|largest|first\b|market share|revenue|profit|"
    r"acquired|acquisition|copies sold|units)\b",
    re.I,
)
ENCYC = re.compile(
    r"\bis an?\b.{0,80}\b(company|studio|corporation|conglomerate|manufacturer|"
    r"bank|airline|publisher|website|video game|restaurant|brewery|channel)\b",
    re.I,
)
PRON = re.compile(r"\b(pronounced|pronunciation|german for|hepburn:)\b", re.I)

def load_stories() -> list[dict]:
    return json.loads(STORIES.read_text())

def build_index() -> dict:
    REWRITE.mkdir(parents=True, exist_ok=True)
    if INDEX.exists():
        try:
            data = json.loads(INDEX.read_text())
            if len(data) > 1000:
                print(f"index cached: {len(data)}")
                return data
        except Exception:
            pass
    idx = {}
    n = 0
    for path in PAGES.glob("*.json"):
        n += 1
        try:
            rec = json.loads(path.read_text())
        except Exception:
            continue
        url = rec.get("canonicalurl") or rec.get("source_url") or ""
        title = rec.get("title") or ""
        entry = {
            "path": path.name,
            "title": title,
            "extract": rec.get("extract") or "",
            "categories": rec.get("categories") or [],
            "years_mentioned": rec.get("years_mentioned") or [],
            "url": url,
        }
        if url:
            idx[url] = entry
            # also bare wiki title key
            if "/wiki/" in url:
                idx.setdefault(url.split("/wiki/")[-1].replace("_", " "), entry)
        if title:
            idx.setdefault("title:" + title.lower(), entry)
        if n % 5000 == 0:
            print(f"  indexed {n}")
    INDEX.write_text(json.dumps(idx))
    print(f"index built: {len(idx)} keys from {n} pages")
    return idx

def extract_for(story: dict, idx: dict) -> dict | None:
    for src in story.get("sources") or []:
        url = src.get("url") or ""
        if url in idx:
            return idx[url]
        if "/wiki/" in url:
            key = url.split("/wiki/")[-1].replace("_", " ")
            if key in idx:
                return idx[key]
    title = story.get("title") or ""
    hit = idx.get("title:" + re.sub(r"\s*\(\d{4}\)\s*$", "", title).strip().lower())
    return hit

def score_candidate(story: dict, ext: dict | None) -> tuple[float, list[str]]:
    if story["id"] in SEED:
        return (-1, ["seed"])
    extract = (ext or {}).get("extract") or story.get("story") or ""
    reasons = []
    sc = 0.0
    hay = f"{story.get('title','')} {story.get('hook','')} {extract}"
    if PRIORITY.search(hay):
        sc += 3
        reasons.append("priority-event")
    typ = (story.get("storyType") or "").lower()
    if typ in {"advertising campaign", "slogan", "product launch", "founding", "slogan campaign", "rebrand"}:
        sc += 2
        reasons.append("typed")
    if OUTCOME.search(extract):
        sc += 2.5
        reasons.append("outcome")
    if ENCYC.search((extract[:240] if extract else "")) and not OUTCOME.search(extract):
        sc -= 3
        reasons.append("definition-only")
    if PRON.search(extract[:200]):
        sc -= 0.5
    if story.get("year") == 2026:
        sc -= 0.8
        reasons.append("year-2026")
    # length of extract: need enough to rewrite
    if len(extract) < 280:
        sc -= 2
        reasons.append("short-extract")
    elif len(extract) > 500:
        sc += 0.5
    # diversity hints later
    return sc, reasons

def cmd_candidates():
    idx = build_index()
    stories = load_stories()
    rows = []
    missing = 0
    for s in stories:
        if s["id"] in SEED:
            continue
        ext = extract_for(s, idx)
        if not ext:
            missing += 1
        sc, reasons = score_candidate(s, ext)
        if sc < 2.5:
            continue
        extract = (ext or {}).get("extract") or ""
        rows.append({
            "id": s["id"],
            "score": round(sc, 2),
            "reasons": reasons,
            "company": s.get("company"),
            "title": s.get("title"),
            "year": s.get("year"),
            "sector": s.get("sector"),
            "storyType": s.get("storyType"),
            "url": (s.get("sources") or [{}])[0].get("url"),
            "extract": extract,
            "years_mentioned": (ext or {}).get("years_mentioned") or [],
            "categories": (ext or {}).get("categories") or [],
        })
    rows.sort(key=lambda r: r["score"], reverse=True)
    # quota diversity: take top per sector/era then fill
    def era(y):
        if y < 1800: return "pre-1800"
        if y < 1900: return "1800s"
        if y < 1950: return "1900-1949"
        return f"{(y//10)*10}s" if y < 2020 else "2020s"
    picked, used = [], set()
    def take(pred, n):
        got = 0
        for r in rows:
            if r["id"] in used: continue
            if pred(r):
                picked.append(r); used.add(r["id"]); got += 1
                if got >= n: break
    for sec in {r["sector"] for r in rows}:
        take(lambda r, sec=sec: r["sector"] == sec, 20)
    for e in ["pre-1800","1800s","1900-1949","1950s","1960s","1970s","1980s","1990s","2000s","2010s","2020s"]:
        take(lambda r, e=e: era(r["year"]) == e, 25)
    take(lambda r: True, 500)
    REWRITE.mkdir(parents=True, exist_ok=True)
    with CANDIDATES.open("w") as f:
        for r in picked:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    print(f"candidates {len(picked)} (from {len(rows)} scored>=2.5; missing extract {missing})")
    print("by sector", dict(Counter(r["sector"] for r in picked)))
    print("by era", dict(Counter(era(r["year"]) for r in picked)))

def load_progress() -> dict[str, dict]:
    out = {}
    if not PROGRESS.exists():
        return out
    for line in PROGRESS.read_text().splitlines():
        if not line.strip():
            continue
        rec = json.loads(line)
        out[rec["id"]] = rec
    return out

def append_progress(rec: dict):
    REWRITE.mkdir(parents=True, exist_ok=True)
    rec = {**rec, "at": datetime.now(timezone.utc).isoformat()}
    with PROGRESS.open("a") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")

def cmd_apply():
    stories = load_stories()
    byid = {s["id"]: s for s in stories}
    prog = load_progress()
    rewritten = skipped = 0
    for sid, rec in prog.items():
        if sid not in byid:
            print("unknown id in progress", sid)
            continue
        if rec.get("status") == "rewritten" and rec.get("story"):
            # merge fields, keep id
            for k, v in rec["story"].items():
                if k == "id":
                    continue
                byid[sid][k] = v
            byid[sid]["status"] = "published"
            rewritten += 1
        elif rec.get("status") == "skipped":
            byid[sid]["status"] = "draft"
            skipped += 1
    # everything else: seed stays published; unrestored bulk -> draft
    for s in stories:
        if s["id"] in SEED:
            s["status"] = "published"
            continue
        if s["id"] in prog and prog[s["id"]].get("status") == "rewritten":
            continue
        s["status"] = "draft"
    # write
    STORIES.write_text(json.dumps(stories, indent=2, ensure_ascii=False) + "\n")
    pub = [s for s in stories if s["status"] == "published"]
    drafts = [s for s in stories if s["status"] == "draft"]
    def era(y):
        if y < 1800: return "pre-1800"
        if y < 1900: return "1800s"
        if y < 1950: return "1900-1949"
        return f"{(y//10)*10}s" if y < 2020 else "2020s"
    report = {
        "published": len(pub),
        "drafts": len(drafts),
        "rewritten_applied": rewritten,
        "skipped_in_progress": skipped,
        "seed": len(SEED),
        "by_sector": dict(Counter(s["sector"] for s in pub)),
        "by_era": dict(Counter(era(s["year"]) for s in pub)),
        "by_type": dict(Counter(s["storyType"] for s in pub)),
    }
    REPORT.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))

def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "apply"
    if cmd == "index":
        build_index()
    elif cmd == "candidates":
        cmd_candidates()
    elif cmd == "apply":
        cmd_apply()
    elif cmd == "status":
        prog = load_progress()
        print("progress", len(prog),
              "rewritten", sum(1 for r in prog.values() if r.get("status")=="rewritten"),
              "skipped", sum(1 for r in prog.values() if r.get("status")=="skipped"))
        if REPORT.exists():
            print(REPORT.read_text())
    else:
        sys.exit(f"unknown command {cmd}")

if __name__ == "__main__":
    main()
