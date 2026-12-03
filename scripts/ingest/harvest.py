#!/usr/bin/env python3
"""Resumable harvest of Wikipedia/Wikidata pages for The Collectors.

Writes:
  data/ingest/titles.jsonl     discovered titles (one JSON object per line)
  data/ingest/pages/<sha1>.json  extract + metadata
  data/ingest/state.json       progress

Never invents stories. This script only collects source text.
"""
from __future__ import annotations

import hashlib, json, os, re, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
INGEST = ROOT / "data" / "ingest"
PAGES = INGEST / "pages"
TITLES = INGEST / "titles.jsonl"
STATE = INGEST / "state.json"
UA = "TheCollectors/1.0 (public story archive; https://the-collectors-big-gids-projects.vercel.app; harvest script)"
API = "https://en.wikipedia.org/w/api.php"
SLEEP = 0.35

SKIP_PREFIX = (
    "List of ", "Lists of ", "Index of ", "Outline of ", "Timeline of ",
    "Category:", "Template:", "File:", "Wikipedia:", "Portal:", "Help:",
    "Module:", "Draft:", "User:", "Talk:", "MOS:",
)

def sha(s: str) -> str:
    return hashlib.sha1(s.encode()).hexdigest()

def get(params: dict, timeout=40) -> dict:
    import urllib.error
    params = {**params, "format": "json", "formatversion": "2"}
    url = API + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    for attempt in range(8):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            retry = e.headers.get("Retry-After") if e.headers else None
            wait = float(retry) if retry and str(retry).isdigit() else min(90, 4 * (2 ** attempt))
            if e.code in (429, 503, 502) and attempt < 7:
                print(f"HTTP {e.code}, sleeping {wait}s")
                time.sleep(wait)
                continue
            raise
        except Exception as e:
            if attempt == 7:
                raise
            time.sleep(1.5 * (attempt + 1))
    raise RuntimeError("unreachable")

def load_state() -> dict:
    if STATE.exists():
        return json.loads(STATE.read_text())
    return {"phase": "discover", "cursors": {}, "fetched": 0}

def save_state(st: dict) -> None:
    INGEST.mkdir(parents=True, exist_ok=True)
    STATE.write_text(json.dumps(st, indent=2) + "\n")

def append_title(title: str, source: str) -> None:
    INGEST.mkdir(parents=True, exist_ok=True)
    if not title or title.startswith(SKIP_PREFIX):
        return
    rec = {"title": title, "source": source}
    with TITLES.open("a") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")

def known_titles() -> set[str]:
    seen: set[str] = set()
    if not TITLES.exists():
        return seen
    with TITLES.open() as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                seen.add(json.loads(line)["title"])
            except Exception:
                pass
    return seen

def category_members(cat: str, cmtype: str | None = None):
    cont = None
    while True:
        params = {
            "action": "query", "list": "categorymembers", "cmtitle": cat,
            "cmlimit": "500", "cmprop": "title", "maxlag": "5",
        }
        if cmtype:
            params["cmtype"] = cmtype
        if cont:
            params["cmcontinue"] = cont
        data = get(params)
        for m in data.get("query", {}).get("categorymembers", []):
            yield m["title"]
        cont = data.get("continue", {}).get("cmcontinue")
        time.sleep(SLEEP)
        if not cont:
            break

def allpages(prefix: str, namespace: int):
    cont = None
    while True:
        params = {
            "action": "query", "list": "allpages", "apprefix": prefix,
            "apnamespace": namespace, "aplimit": "500", "maxlag": "5",
        }
        if cont:
            params["apcontinue"] = cont
        data = get(params)
        for p in data.get("query", {}).get("allpages", []):
            yield p["title"]
        cont = data.get("continue", {}).get("apcontinue")
        time.sleep(SLEEP)
        if not cont:
            break

def parse_links(page: str):
    cont = None
    while True:
        params = {"action": "parse", "page": page, "prop": "links", "redirects": "1"}
        if cont:
            params["plcontinue"] = cont  # parse uses continue differently
        # parse API paginates with 'continue' / 'plcontinue' in some versions; links may come all at once
        try:
            data = get(params, timeout=60)
        except Exception as e:
            print("parse fail", page, e)
            return
        for link in data.get("parse", {}).get("links", []):
            if link.get("ns") == 0 and "exists" in link:
                yield link["title"] if "title" in link else link.get("*")
            elif link.get("ns") == 0:
                title = link.get("title") or link.get("*")
                if title:
                    yield title
        cont = data.get("continue", {}).get("plcontinue")
        time.sleep(SLEEP)
        if not cont:
            break

def discover(st: dict) -> None:
    seen = known_titles()
    print(f"already have {len(seen)} titles")

    def add(title: str, source: str):
        if title in seen:
            return
        if title.startswith(SKIP_PREFIX):
            return
        seen.add(title)
        append_title(title, source)

    # 1. Product introductions by year (high yield, all eras)
    if not st["cursors"].get("products_done"):
        n = 0
        after = int(st["cursors"].get("products_after") or 0)
        for cat in allpages("Products introduced in ", 14):
            if not re.match(r"^Category:Products introduced in \d{4}$", cat):
                continue
            year = int(cat.rsplit(" ", 1)[-1])
            if year < after:
                continue
            for title in category_members(cat, "page"):
                add(title, f"products-{year}")
                n += 1
            for sub in category_members(cat, "subcat"):
                if "introduced in" in sub.lower():
                    for title in category_members(sub, "page"):
                        add(title, f"products-sub-{year}")
                        n += 1
            st["cursors"]["products_after"] = year + 1
            save_state(st)
            if year % 10 == 0:
                print(f"products through {year}, titles {len(seen)}")
        st["cursors"]["products_done"] = True
        save_state(st)
        print(f"product introductions collected, titles now {len(seen)} (added ~{n})")

    # 2. Advertising / campaign / slogan / viral trees (depth-limited)
    if not st["cursors"].get("ads_done"):
        roots = [
            "Category:Advertising campaigns",
            "Category:Advertising slogans",
            "Category:Viral marketing",
            "Category:Advertisements",
            "Category:Television advertisements",
            "Category:History of advertising",
            "Category:Advertising characters",
            "Category:Advertising campaigns in the United States",
            "Category:British advertising campaigns",
        ]
        queue = [(r, 0) for r in roots]
        walked = set()
        while queue:
            cat, depth = queue.pop(0)
            if cat in walked or depth > 3:
                continue
            walked.add(cat)
            try:
                for title in category_members(cat, "page"):
                    add(title, f"cat:{cat}")
                if depth < 3:
                    for sub in category_members(cat, "subcat"):
                        # skip huge agency/people dumps
                        low = sub.lower()
                        if any(x in low for x in ("advertising agencies", "advertising people", "advertising executives", "alumni", "staff")):
                            continue
                        queue.append((sub, depth + 1))
            except Exception as e:
                print("walk fail", cat, e)
        st["cursors"]["ads_done"] = True
        save_state(st)
        print(f"ad trees collected, titles now {len(seen)}")

    # 3. Oldest companies + regional company lists
    if not st["cursors"].get("lists_done"):
        lists = [
            "List of oldest companies",
            "List of companies of Nigeria",
            "List of companies of Kenya",
            "List of companies of Ghana",
            "List of companies of South Africa",
            "List of companies of Egypt",
            "List of companies of Ethiopia",
            "List of companies of India",
            "List of companies of Brazil",
            "List of companies of Japan",
            "List of companies of Mexico",
            "List of companies of Indonesia",
            "List of banks",
            "List of automobile manufacturers",
            "List of fashion designers",
            "List of supermarket chains",
        ]
        for page in lists:
            try:
                for title in parse_links(page):
                    add(title, f"list:{page}")
            except Exception as e:
                print("list fail", page, e)
        st["cursors"]["lists_done"] = True
        save_state(st)
        print(f"lists collected, titles now {len(seen)}")

    # 4. Historic company founding years (pre-1900 pages only, not all country subcats)
    if not st["cursors"].get("oldcos_done"):
        for cat in allpages("Companies established in ", 14):
            m = re.match(r"^Category:Companies established in (\d{4})$", cat)
            if not m:
                continue
            year = int(m.group(1))
            if year >= 1900:
                continue
            try:
                for title in category_members(cat, "page"):
                    add(title, f"founded-{year}")
            except Exception as e:
                print("oldco fail", cat, e)
        st["cursors"]["oldcos_done"] = True
        save_state(st)
        print(f"pre-1900 companies collected, titles now {len(seen)}")

    st["phase"] = "fetch"
    save_state(st)
    print(f"discover done: {len(seen)} titles")


def unique_titles() -> list[str]:
    seen = set()
    out = []
    if not TITLES.exists():
        return out
    with TITLES.open() as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            t = json.loads(line)["title"]
            if t not in seen and not t.startswith(SKIP_PREFIX):
                seen.add(t)
                out.append(t)
    return out


YEAR_RE = re.compile(r"\b(1[5-9]\d{2}|20[0-2]\d)\b")


def fetch_all(st: dict) -> None:
    PAGES.mkdir(parents=True, exist_ok=True)
    titles = unique_titles()
    pending = []
    for t in titles:
        path = PAGES / f"{sha(t)}.json"
        if not path.exists():
            pending.append(t)
    print(f"fetch {len(pending)} of {len(titles)} remaining")
    batch = 20
    done = len(titles) - len(pending)
    for i in range(0, len(pending), batch):
        chunk = pending[i:i + batch]
        params = {
            "action": "query",
            "prop": "extracts|pageprops|categories|info|pageimages",
            "exintro": "1",
            "explaintext": "1",
            "exlimit": str(batch),
            "cllimit": "40",
            "piprop": "thumbnail",
            "pithumbsize": "160",
            "inprop": "url",
            "redirects": "1",
            "titles": "|".join(chunk),
            "maxlag": "5",
        }
        try:
            data = get(params, timeout=60)
        except Exception as e:
            print("batch fail", chunk[:2], e)
            time.sleep(2)
            continue
        # map normalized titles including redirects
        redirects = {r["from"]: r["to"] for r in data.get("query", {}).get("redirects", [])}
        pages = data.get("query", {}).get("pages", [])
        by_title = {p.get("title"): p for p in pages}
        for orig in chunk:
            resolved = orig
            # follow redirect chain
            for _ in range(5):
                if resolved in redirects:
                    resolved = redirects[resolved]
                else:
                    break
            p = by_title.get(resolved) or by_title.get(orig)
            rec = {
                "requested": orig,
                "title": resolved,
                "source_url": f"https://en.wikipedia.org/wiki/{urllib.parse.quote(resolved.replace(' ', '_'))}",
            }
            if not p or p.get("missing"):
                rec["error"] = "missing"
            else:
                extract = (p.get("extract") or "").strip()
                rec.update({
                    "pageid": p.get("pageid"),
                    "extract": extract,
                    "wikibase": (p.get("pageprops") or {}).get("wikibase_item"),
                    "disambiguation": "disambiguation" in (p.get("pageprops") or {}),
                    "categories": [c.get("title") for c in p.get("categories") or []],
                    "canonicalurl": p.get("canonicalurl") or rec["source_url"],
                    "thumbnail": (p.get("thumbnail") or {}).get("source"),
                    "years_mentioned": [int(y) for y in YEAR_RE.findall(extract[:1200])],
                })
            (PAGES / f"{sha(orig)}.json").write_text(json.dumps(rec, ensure_ascii=False, indent=2) + "\n")
        done += len(chunk)
        st["fetched"] = done
        st["phase"] = "fetch"
        if done % 100 == 0 or i + batch >= len(pending):
            save_state(st)
            print(f"fetched {done}/{len(titles)}")
        time.sleep(SLEEP)
    st["phase"] = "done"
    save_state(st)
    print("fetch done")


def main():
    INGEST.mkdir(parents=True, exist_ok=True)
    PAGES.mkdir(parents=True, exist_ok=True)
    st = load_state()
    if st.get("phase") != "fetch" and st.get("phase") != "done":
        discover(st)
        st = load_state()
    if st.get("phase") in {"fetch", "discover"}:
        # discover may have set phase fetch
        fetch_all(st)
    else:
        fetch_all(st)


if __name__ == "__main__":
    main()
