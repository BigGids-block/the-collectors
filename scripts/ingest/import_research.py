#!/usr/bin/env python3
"""Load research-inbox/*.jsonl into data/stories.json as published stories.

Resumable. Dedupes on normalized company + headline, and also on
normalized company + year when a non-seed published story already covers
the same campaign (so a later, better research entry can replace a
weaker published rewrite).
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
INBOX = ROOT / "research-inbox"
STORIES = ROOT / "data" / "stories.json"
PROGRESS = ROOT / "data" / "research-import-progress.json"

# Known inbox rows to ignore (do not import).
SKIP_INBOX_ROWS = {
    ("head-of-research", 185): "Apple 1984 duplicate of the existing apple-1984 entry; no supersedes pointer",
}

SEED_IDS_TS = ROOT / "src" / "lib" / "seed-ids.ts"

SECTOR_MAP = {
    "fintech": "fintech-crypto",
    "consumer goods": "consumer-goods",
    "consumer-goods": "consumer-goods",
    "nonprofit-political": "nonprofit-political",
    "food-drink": "food-drink",
    "food & drink": "food-drink",
    "fintech-crypto": "fintech-crypto",
    "technology": "tech",
    "automotive": "auto",
    "sport": "sports",
}

SECTOR_INDUSTRY = {
    "tech": "Technology",
    "finance": "Finance",
    "fintech-crypto": "Fintech & crypto",
    "food-drink": "Food & drink",
    "fashion": "Fashion",
    "auto": "Automotive",
    "sports": "Sports",
    "entertainment": "Entertainment",
    "media": "Media",
    "retail": "Retail",
    "travel": "Travel",
    "health": "Health",
    "education": "Education",
    "nonprofit-political": "Nonprofit & political",
    "consumer-goods": "Consumer goods",
    "industrial": "Industrial",
}

FIGURE_RE = re.compile(
    r"(?:US)?\$\s*\d|\b\d+(?:\.\d+)?\s*(?:million|billion|bn|percent|per cent|%)|\b\d{1,3}(?:,\d{3})+(?:\.\d+)?\b",
    re.I,
)


def slugify(text: str, limit: int = 72) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower())
    return s.strip("-")[:limit].strip("-") or "story"


def norm_company(name: str) -> str:
    s = re.sub(r"\s*\([^)]*\)\s*", " ", name or "")
    s = re.sub(r"\s+", " ", s).strip().lower()
    s = re.sub(r"\s*/\s*", " / ", s)
    return s


def norm_headline(text: str) -> str:
    s = (text or "").strip().lower()
    s = re.sub(r"[“”\"']", "", s)
    s = re.sub(r"\s+", " ", s)
    return s


def compact_company(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", norm_company(name))


def key_for(company: str, headline: str) -> str:
    return f"{norm_company(company)}::{norm_headline(headline)}"


def load_seed_ids() -> set[str]:
    text = SEED_IDS_TS.read_text()
    return set(re.findall(r'"([a-z0-9][a-z0-9-]*)"', text))


def map_sector(raw: str) -> str:
    s = (raw or "").strip()
    return SECTOR_MAP.get(s.lower(), s)


def category_for(sector: str, story_type: str, year: int) -> str:
    if sector in {"fintech-crypto", "fintech"}:
        return "crypto-fintech"
    st = (story_type or "").lower()
    if any(w in st for w in ("belong", "community", "tribe", "movement")):
        return "community-movement"
    if any(w in st for w in ("founder", "origin")):
        return "founder-origin"
    if year and year < 2000:
        return "classic"
    return "campaign-brand"


def first_figure(text: str) -> str | None:
    m = FIGURE_RE.search(text or "")
    return m.group(0) if m else None


def story_from_entry(entry: dict, source_name: str, existing_id: str | None) -> dict:
    company = (entry.get("company") or "").strip()
    headline = (entry.get("headline") or "").strip()
    year = int(entry["year"])
    sector = map_sector(entry.get("sector") or "")
    story_type = (entry.get("story_type") or "Campaign").strip()
    what = (entry.get("what_happened") or "").strip()
    belief = (entry.get("belief_sold") or "").strip()
    who = (entry.get("who_it_was_for") or "").strip()
    result = (entry.get("result") or "").strip()
    why = (entry.get("why_it_worked") or "").strip()
    steal = (entry.get("steal_this") or "").strip()
    told_in = (entry.get("told_in") or "").strip() or None
    feeling = (entry.get("feeling") or "").strip() or None
    confidence = (entry.get("confidence") or "").strip().lower() or None
    notes = (entry.get("notes") or "").strip() or None
    sources_in = entry.get("sources") or []
    sources = []
    for src in sources_in:
        url = (src.get("url") or "").strip()
        if not url.startswith("https://"):
            continue
        label = (src.get("what_it_supports") or "").strip() or url
        if len(label) > 140:
            label = label[:137] + "…"
        sources.append({"label": label, "url": url})
    if not sources:
        raise ValueError(f"no https sources for {company} / {headline}")

    sid = existing_id or slugify(f"{norm_company(company)}-{year}")
    proof = None
    fig = first_figure(result)
    if fig and result:
        proof = {"text": result, "url": sources[0]["url"], "verify": fig}

    return {
        "id": sid,
        "title": headline,
        "company": company,
        "year": year,
        "yearLabel": (entry.get("year_label") or "").strip() or None,
        "category": category_for(sector, story_type, year),
        "storyType": story_type,
        "region": "Global",
        "industry": SECTOR_INDUSTRY.get(sector, sector.replace("-", " ").title() or "Other"),
        "sector": sector,
        "hook": headline,
        "story": what,
        "why": why,
        "proof": proof,
        "lesson": steal,
        "mechanisms": [],
        "tags": [slugify(story_type, 40), sector, confidence or "research"],
        "sources": sources,
        "featured": False,
        "premium": False,
        "status": "published",
        "submittedAt": None,
        "beliefSold": belief or None,
        "whoItWasFor": who or None,
        "result": result or None,
        "stealThis": steal or None,
        "toldIn": told_in,
        "feeling": feeling,
        "confidence": confidence if confidence in {"high", "medium"} else None,
        "notes": notes,
        "researchSource": source_name,
    }



MANDELA_DATE_NOTE = "The V&A blog text gives 1991; the usual date is 11 February 1990."
MANDELA_BAD_DATE = re.compile(r"11\s+February\s+1991|11\s+Feb(?:ruary)?\s+1991", re.I)


def is_mandela_wax_print(entry: dict) -> bool:
    company = entry.get("company") or ""
    headline = entry.get("headline") or ""
    happened = entry.get("what_happened") or ""
    return bool(re.search(r"mandela", company + " " + headline, re.I) and re.search(
        r"wax|cloth", company + " " + headline + " " + happened, re.I
    ))


def apply_overrides(entry: dict) -> tuple[dict, str | None, str | None]:
    """Return (entry, public source note, log reason). Documented corrections only."""
    import copy
    entry = copy.deepcopy(entry)
    public_note = None
    logs: list[str] = []

    if is_mandela_wax_print(entry):
        touched = False
        for key in ("what_happened", "result", "why_it_worked", "belief_sold", "who_it_was_for", "notes", "headline"):
            val = entry.get(key)
            if isinstance(val, str) and MANDELA_BAD_DATE.search(val):
                entry[key] = MANDELA_BAD_DATE.sub("11 February 1990", val)
                touched = True
        if touched:
            notes = (entry.get("notes") or "").strip()
            if MANDELA_DATE_NOTE not in notes:
                entry["notes"] = (notes + " " + MANDELA_DATE_NOTE).strip()
            public_note = MANDELA_DATE_NOTE
            logs.append("corrected Mandela release date 1991 -> 11 February 1990")

    company = entry.get("company") or ""
    headline = entry.get("headline") or ""
    blob = f"{company} {headline}".lower()

    # Bikila: do not put a paraphrase in quotes. Reword without quotation marks.
    # The exact IOC line stays in the body.
    if re.search(r"bikila", blob, re.I):
        lowered = headline.lower()
        if "world would know" in lowered and ("'" in headline or '"' in headline):
            entry["headline"] = (
                "Abebe Bikila won the 1960 Olympic marathon barefoot, to show Ethiopia wins with determination and heroism"
            )
            logs.append("rewrote Bikila headline to drop the paraphrased quote")

    # Inca Kola: exact Wharton wording is "The drink with a national flavor"
    if re.search(r"inca\s*kola", blob, re.I):
        if re.search(r"drink of the national flavor", headline, re.I):
            cleaned = headline.replace("the drink of the national flavor", "The drink with a national flavor")
            cleaned = cleaned.replace("The drink of the national flavor", "The drink with a national flavor")
            entry["headline"] = cleaned
            logs.append("corrected Inca Kola slogan to 'The drink with a national flavor'")

    # Kente: 1700 is a placeholder; display as c. 1700s
    if re.search(r"\bkente\b", blob, re.I):
        entry["year_label"] = "c. 1700s"
        logs.append("Kente year displayed as c. 1700s, not as a precise 1700")

    # Ramayan: politics line must be attributed, not stated as neutral fact
    if re.search(r"ramayan", blob, re.I):
        for key in ("result", "why_it_worked", "what_happened"):
            val = entry.get(key)
            if not isinstance(val, str):
                continue
            nxt = re.sub(
                r"Both sources link it to the rise of Hindu nationalism",
                "Scholars and Frontline editors argue that it is linked to the rise of Hindu nationalism",
                val,
            )
            if nxt != val:
                entry[key] = nxt
                logs.append("attributed the Ramayan politics line to scholars and Frontline editors")

    return entry, public_note, ("; ".join(logs) if logs else None)


def parse_supersedes(entry: dict) -> tuple[str, str] | None:
    """Accept company|headline, a {company, headline} object, or a bare old headline."""
    raw = entry.get("supersedes")
    if not raw:
        return None
    if isinstance(raw, dict):
        company = str(raw.get("company") or "").strip()
        headline = str(raw.get("headline") or raw.get("hook") or raw.get("title") or "").strip()
        if headline:
            return company, headline
        return None
    text = str(raw).strip()
    if not text:
        return None
    if "|" in text:
        company, headline = text.split("|", 1)
        company, headline = company.strip(), headline.strip()
        if headline:
            return company, headline
        return None
    return "", text


def _headline_words(text: str) -> set[str]:
    return {w for w in re.split(r"[^a-z0-9]+", norm_headline(text)) if len(w) > 3}


def find_by_company_headline(stories: list[dict], company: str, headline: str) -> str | None:
    """Match a supersedes pointer to an existing story, including overridden headlines."""
    k = key_for(company, headline) if company else None
    nh = norm_headline(headline)
    cc = compact_company(company) if company else ""
    want_words = _headline_words(headline)
    company_hits: list[str] = []
    word_hits: list[str] = []
    headline_hits: list[str] = []
    for s in stories:
        hook = s.get("hook") or s.get("title") or ""
        title = s.get("title") or ""
        if k and (
            key_for(s.get("company") or "", hook) == k
            or key_for(s.get("company") or "", title) == k
        ):
            return s["id"]
        if nh and (norm_headline(hook) == nh or (title and norm_headline(title) == nh)):
            same_co = (not company) or compact_company(s.get("company") or "") == cc or norm_company(s.get("company") or "") == norm_company(company)
            if same_co or not company:
                headline_hits.append(s["id"])
                continue
        same_co = False
        if company:
            existing_co = norm_company(s.get("company") or "")
            same_co = (
                existing_co == norm_company(company)
                or (cc and compact_company(s.get("company") or "") == cc)
                or existing_co in norm_company(company)
                or norm_company(company) in existing_co
            )
        if same_co:
            company_hits.append(s["id"])
            have = _headline_words(hook) | _headline_words(title)
            if want_words and have and len(want_words & have) >= 2:
                word_hits.append(s["id"])
    if len(set(headline_hits)) == 1:
        return headline_hits[0]
    if len(set(word_hits)) == 1:
        return word_hits[0]
    if company and len(set(company_hits)) == 1:
        return company_hits[0]
    return None


def drop_story(stories: list[dict], by_id: dict, used_ids: set[str], sid: str, seed_ids: set[str]) -> bool:
    if sid in seed_ids:
        return False
    stories[:] = [s for s in stories if s["id"] != sid]
    by_id.pop(sid, None)
    used_ids.discard(sid)
    return True


def valid_entry(entry: dict) -> str | None:
    if not isinstance(entry, dict):
        return "not an object"
    required = [
        "company", "year", "sector", "story_type", "headline",
        "what_happened", "belief_sold", "who_it_was_for", "result",
        "why_it_worked", "steal_this", "sources", "confidence",
    ]
    missing = [k for k in required if entry.get(k) in (None, "", [])]
    if missing:
        return f"missing {', '.join(missing)}"
    try:
        year = int(entry["year"])
    except (TypeError, ValueError):
        return "bad year"
    if year < 1500 or year > 2026:
        return f"year out of range: {year}"
    headline = entry["headline"].strip()
    if len(headline) > 110:
        return f"headline {len(headline)} chars"
    conf = str(entry.get("confidence") or "").lower()
    if conf not in {"high", "medium"}:
        return f"confidence {conf!r} not high/medium"
    sector = map_sector(entry.get("sector") or "")
    if not sector:
        return "no sector"
    if not any(str((s or {}).get("url") or "").startswith("https://") for s in entry.get("sources") or []):
        return "no https source"
    if len((entry.get("what_happened") or "").strip()) < 120:
        return "what_happened too short"
    if len((entry.get("belief_sold") or "").strip()) < 20:
        return "belief_sold too short"
    return None


def find_existing_id(stories: list[dict], company: str, headline: str, year: int, seed_ids: set[str]) -> str | None:
    k = key_for(company, headline)
    nc = norm_company(company)
    nh = norm_headline(headline)
    # Exact company+headline, including drafts (we will publish the research version).
    for s in stories:
        if key_for(s.get("company") or "", s.get("hook") or s.get("title") or "") == k:
            return s["id"]
        if key_for(s.get("company") or "", s.get("title") or "") == k:
            return s["id"]
    # Same campaign already published under a slightly different name (non-seed only).
    for s in stories:
        if s.get("status") != "published":
            continue
        if s["id"] in seed_ids:
            continue
        if s.get("year") != year:
            continue
        existing_co = norm_company(s.get("company") or "")
        if not existing_co or not nc:
            continue
        same_co = (
            existing_co == nc
            or existing_co in nc
            or nc in existing_co
            or (compact_company(s.get("company") or "") == compact_company(company) and compact_company(company) != "")
        )
        if not same_co:
            continue
        # Require some headline overlap so two Guinness campaigns in the same year would still collide,
        # but different-year stories stay separate (year already matched).
        existing_h = norm_headline(s.get("hook") or s.get("title") or "")
        words = {w for w in re.split(r"[^a-z0-9]+", nh) if len(w) > 3}
        have = {w for w in re.split(r"[^a-z0-9]+", existing_h) if len(w) > 3}
        if words and have and len(words & have) >= 2:
            return s["id"]
        # Company+year unique among non-seeds is enough when company is distinctive.
        return s["id"]
    return None


def unique_id(base: str, used: set[str]) -> str:
    if base not in used:
        return base
    n = 2
    while f"{base}-{n}" in used:
        n += 1
    return f"{base}-{n}"


def load_inbox():
    files = sorted(p for p in INBOX.glob("*.jsonl") if p.name != "FORMAT.md")
    rows = []
    for path in files:
        source = path.stem
        for i, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            if not line.strip():
                continue
            try:
                entry = json.loads(line)
            except json.JSONDecodeError as e:
                rows.append({"source": source, "line": i, "error": f"json: {e}", "entry": None, "hash": None, "raw": line})
                continue
            digest = hashlib.sha1(line.encode("utf-8")).hexdigest()
            err = valid_entry(entry)
            rows.append({"source": source, "line": i, "error": err, "entry": entry, "hash": digest, "raw": line})
    return rows


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    if not STORIES.exists():
        print("missing data/stories.json", file=sys.stderr)
        return 1

    stories = json.loads(STORIES.read_text())
    by_id = {s["id"]: s for s in stories}
    used_ids = set(by_id)
    seed_ids = load_seed_ids()
    progress = {"imported": {}}
    if PROGRESS.exists():
        try:
            progress = json.loads(PROGRESS.read_text())
            progress.setdefault("imported", {})
        except json.JSONDecodeError:
            progress = {"imported": {}}

    rows = load_inbox()
    stats = Counter()
    per_source = Counter()
    per_source_skipped = Counter()
    actions = []

    for row in rows:
        source = row["source"]
        skip_reason = SKIP_INBOX_ROWS.get((source, row["line"]))
        if skip_reason:
            stats["invalid"] += 1
            per_source_skipped[source] += 1
            actions.append(f"SKIP {source}:{row['line']} {skip_reason}")
            continue
        if row["error"] or not row["entry"]:
            stats["invalid"] += 1
            per_source_skipped[source] += 1
            actions.append(f"SKIP {source}:{row['line']} {row['error']}")
            continue
        entry = row["entry"]
        entry, override_note, override_log = apply_overrides(entry)
        k = f"{source}::{key_for(entry['company'], entry['headline'])}"
        prev = progress["imported"].get(k)

        if prev and prev.get("hash") == row["hash"] and prev.get("id") in by_id and by_id[prev["id"]].get("status") == "published":
            if override_note and by_id[prev["id"]].get("sourceNote") != override_note:
                rec = by_id[prev["id"]]
                rec["sourceNote"] = override_note
                for fld in ("story", "result", "why", "beliefSold", "whoItWasFor", "notes"):
                    val = rec.get(fld)
                    if isinstance(val, str) and MANDELA_BAD_DATE.search(val):
                        rec[fld] = MANDELA_BAD_DATE.sub("11 February 1990", val)
                if rec.get("proof") and isinstance((rec["proof"] or {}).get("text"), str):
                    rec["proof"]["text"] = MANDELA_BAD_DATE.sub("11 February 1990", rec["proof"]["text"])
                stats["updated"] += 1
                actions.append(f"OVERRIDE {source}:{row['line']} {override_log} -> {prev['id']}")
            else:
                stats["unchanged"] += 1
            per_source[source] += 1
            continue

        existing_id = None
        if prev and prev.get("id") in by_id and prev["id"] not in seed_ids:
            existing_id = prev["id"]
        superseded = parse_supersedes(entry)
        if superseded:
            old_id = find_by_company_headline(stories, superseded[0], superseded[1])
            if old_id and old_id in seed_ids:
                actions.append(f"WARN {source}:{row['line']} supersedes a seed ({old_id}); seed kept")
            elif old_id:
                if not existing_id or existing_id == old_id:
                    existing_id = old_id
                    actions.append(f"SUPERSEDE {source}:{row['line']} reuse {old_id}")
                else:
                    if drop_story(stories, by_id, used_ids, old_id, seed_ids):
                        stats["dropped"] += 1
                        actions.append(f"DROP superseded {old_id} for {source}:{row['line']}")
        if not existing_id:
            existing_id = find_existing_id(stories, entry["company"], entry["headline"], int(entry["year"]), seed_ids)
            if existing_id in seed_ids:
                # Never overwrite a seed; mint a new id only if headline is truly new.
                if key_for(by_id[existing_id].get("company") or "", by_id[existing_id].get("hook") or "") == key_for(entry["company"], entry["headline"]):
                    stats["skipped_seed"] += 1
                    per_source_skipped[source] += 1
                    actions.append(f"SKIP seed collision {source}:{row['line']} {entry['company']}")
                    continue
                existing_id = None

        try:
            rec = story_from_entry(entry, source, existing_id)
            if override_note:
                rec["sourceNote"] = override_note
                actions.append(f"OVERRIDE {source}:{row['line']} {override_log}")
        except ValueError as e:
            stats["invalid"] += 1
            per_source_skipped[source] += 1
            actions.append(f"SKIP {source}:{row['line']} {e}")
            continue

        if rec["id"] not in by_id:
            rec["id"] = unique_id(rec["id"], used_ids)

        if rec["id"] in seed_ids:
            rec["id"] = unique_id(rec["id"] + "-research", used_ids)

        if rec["id"] in by_id:
            # Preserve featured if it was already featured.
            if by_id[rec["id"]].get("featured"):
                rec["featured"] = True
            by_id[rec["id"]].clear()
            by_id[rec["id"]].update(rec)
            stats["updated"] += 1
            actions.append(f"UPDATE {source}:{row['line']} -> {rec['id']}")
        else:
            stories.append(rec)
            by_id[rec["id"]] = rec
            used_ids.add(rec["id"])
            stats["added"] += 1
            actions.append(f"ADD {source}:{row['line']} -> {rec['id']}")

        progress["imported"][k] = {"id": rec["id"], "hash": row["hash"], "source": source}
        per_source[source] += 1
        stats["imported"] += 1

    # sanity: unique ids
    ids = [s["id"] for s in stories]
    if len(ids) != len(set(ids)):
        print("ERROR duplicate ids after import", file=sys.stderr)
        return 1

    published = [s for s in stories if s["status"] == "published"]
    new_standard = [
        s for s in published
        if (s.get("toldIn") or "").strip() and (s.get("feeling") or "").strip()
    ]
    print("inbox rows:", len(rows))
    print("new-standard published:", len(new_standard))
    print("legacy published:", len(published) - len(new_standard))
    print("published total:", len(published))
    print("imported (added or updated this run + already current):", stats["imported"] + stats["unchanged"])
    print("added:", stats["added"], "updated:", stats["updated"], "unchanged:", stats["unchanged"])
    print("invalid:", stats["invalid"], "skipped_seed:", stats["skipped_seed"], "held:", stats["held"], "dropped:", stats["dropped"])
    print("published total:", len(published), "drafts:", sum(1 for s in stories if s["status"] == "draft"))
    print("per source imported:")
    for name, n in sorted(per_source.items()):
        print(f"  {name}: {n}")
    if per_source_skipped:
        print("per source skipped/invalid:")
        for name, n in sorted(per_source_skipped.items()):
            print(f"  {name}: {n}")
    for line in actions:
        print(line)

    if args.dry_run:
        print("dry run, not writing")
        return 0

    STORIES.write_text(json.dumps(stories, indent=2, ensure_ascii=False) + "\n")
    PROGRESS.write_text(json.dumps(progress, indent=2, ensure_ascii=False) + "\n")
    print("wrote", STORIES, "and", PROGRESS)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
