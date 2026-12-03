#!/usr/bin/env python3
"""Validate rewrite records and append to progress.jsonl if they pass."""
import json, re, sys
from pathlib import Path

ROOT = Path("/workspace/story-archive")
sys.path.insert(0, str(ROOT / "scripts" / "ingest"))
from rewrite import extract_for, build_index, load_stories, append_progress, load_progress, TEMPLATE_LESSONS, PROGRESS

PRON = re.compile(r"\b(pronounced|pronunciation|german for|hepburn:)\b", re.I)
ENCYC = re.compile(r"\bis an?\b.{0,80}\b(company|studio|corporation|conglomerate|manufacturer|bank|airline|publisher|website|video game)\b", re.I)
FIG = re.compile(r"(?:\$\s*)?\d[\d,]*(?:\.\d+)?(?:\s*(?:million|billion|thousand|percent|per cent))?", re.I)
MECHS = {m["slug"] for m in json.loads((ROOT/"data/mechanisms.json").read_text())}

def figures(text: str) -> set[str]:
    return {m.group(0).lower().replace(" ", "") for m in FIG.finditer(text or "")}

def issues(story: dict, extract: str) -> list[str]:
    out = []
    hook = (story.get("hook") or "").strip()
    body = (story.get("story") or "").strip()
    why = (story.get("why") or "").strip()
    lesson = (story.get("lesson") or "").strip()
    if not (12 <= len(hook) <= 110):
        out.append(f"hook length {len(hook)}")
    if re.search(r"[()]", hook) or PRON.search(hook):
        out.append("hook noise")
    if ENCYC.search(hook):
        out.append("hook encyclopedia")
    sents = [s for s in re.split(r"(?<=[.!?])\s+", body) if s.strip()]
    if not (2 <= len(sents) <= 4):
        out.append(f"story sentences {len(sents)}")
    if not (120 <= len(body) <= 900):
        out.append(f"story size {len(body)}")
    if why.strip().lower() in {body.lower(), hook.lower()} or why in TEMPLATE_LESSONS:
        out.append("why repeat")
    if len(why) < 40:
        out.append("why short")
    if lesson in TEMPLATE_LESSONS or lesson.strip().lower() in {body.lower(), hook.lower(), why.lower()}:
        out.append("lesson template")
    if len(lesson) < 20:
        out.append("lesson short")
    proof = story.get("proof") or {}
    if not (proof.get("text") or "").strip():
        out.append("no proof")
    if proof.get("url") and proof["url"] not in [s.get("url") for s in story.get("sources") or []]:
        out.append("proof url not in sources")
    if not story.get("mechanisms"):
        out.append("no mechanisms")
    for m in story.get("mechanisms") or []:
        if m not in MECHS:
            out.append(f"unknown mech {m}")
    if not story.get("sources"):
        out.append("no sources")
    # figures used in hook/story/why/proof must appear in extract (allow the story year)
    year = str(story.get("year") or "")
    allowed = figures(extract) | {year, f"{year}"}
    used = figures(hook + " " + body + " " + why + " " + (proof.get("text") or ""))
    invented = []
    for fig in used:
        ok = any(fig in a or a in fig for a in allowed)
        # allow simple years already in extract as 4-digit
        if re.fullmatch(r"\d{4}", fig) and fig in extract:
            ok = True
        if not ok:
            invented.append(fig)
    if invented:
        out.append("invented figures: " + ", ".join(invented))
    return out

def main():
    src = Path(sys.argv[1])
    recs = json.loads(src.read_text())
    if isinstance(recs, dict):
        recs = [recs]
    idx = build_index()
    stories = {s["id"]: s for s in load_stories()}
    prog = load_progress()
    ok = fail = skip = 0
    for rec in recs:
        sid = rec["id"]
        if sid not in stories:
            print("MISSING", sid); fail += 1; continue
        if rec.get("status") == "skipped":
            append_progress(rec)
            skip += 1
            print("SKIP", sid, rec.get("reason"))
            continue
        story = rec["story"]
        # fill sources from original if omitted
        if not story.get("sources"):
            story["sources"] = stories[sid].get("sources")
        if story.get("proof") and not story["proof"].get("url"):
            story["proof"]["url"] = story["sources"][0]["url"]
        ext = extract_for(stories[sid], idx)
        extract = (ext or {}).get("extract") or ""
        probs = issues(story, extract)
        if probs:
            print("FAIL", sid, probs)
            fail += 1
            continue
        append_progress({"id": sid, "status": "rewritten", "story": story})
        ok += 1
        print("OK", sid)
    print(f"ok={ok} fail={fail} skipped={skip} progress={len(load_progress())}")

if __name__ == "__main__":
    main()
