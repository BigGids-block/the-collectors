#!/usr/bin/env python3
"""Download a limited set of company logos from Wikidata P154 / Commons.

Existing files in public/logos/ are kept. New downloads are resized/compressed
and capped so the repo stays small. Everyone else uses a monogram plate.
"""
from __future__ import annotations

import json, re, time, hashlib, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STORIES = ROOT / "data" / "stories.json"
LOGOS = ROOT / "data" / "logos.json"
PUB = ROOT / "public" / "logos"
UA = "TheCollectors/1.0 (public story archive; https://the-collectors-big-gids-projects.vercel.app)"
MAX_NEW = 250
MAX_BYTES = 40_000

def get(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()

def monogram(company: str) -> str:
    parts = re.sub(r"\(.*?\)", "", company).replace("/", " ").split()
    parts = [w for w in parts if not re.match(r"^(the|of|and|a)$", w, re.I)]
    letters = "".join(w[0] for w in parts if w)[:4].upper()
    return letters or "?"

def load_catalog():
    if LOGOS.exists():
        return json.loads(LOGOS.read_text())
    return []

def already_have(catalog):
    have = set()
    for e in catalog:
        for c in e.get("companies") or []:
            have.add(c)
    return have

def search_qid(name: str) -> str | None:
    url = "https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode({
        "action": "wbsearchentities", "search": name, "language": "en", "limit": 1, "format": "json"
    })
    try:
        data = json.loads(get(url, 20).decode())
        hits = data.get("search") or []
        return hits[0]["id"] if hits else None
    except Exception:
        return None

def logo_url(qid: str) -> str | None:
    url = "https://www.wikidata.org/wiki/Special:EntityData/" + qid + ".json"
    try:
        data = json.loads(get(url, 20).decode())
        ent = data["entities"][qid]
        claims = ent.get("claims", {}).get("P154") or []
        if not claims:
            return None
        mainsnak = claims[0]["mainsnak"]
        fname = mainsnak.get("datavalue", {}).get("value")
        if not fname:
            return None
        # commons filename to a special thumbnail
        file_u = urllib.parse.quote(fname.replace(" ", "_"))
        # use commons api
        api = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
            "action": "query", "titles": "File:" + fname, "prop": "imageinfo",
            "iiprop": "url", "iiurlwidth": "320", "format": "json"
        })
        info = json.loads(get(api, 20).decode())
        pages = info.get("query", {}).get("pages", {})
        for p in pages.values():
            ii = (p.get("imageinfo") or [{}])[0]
            return ii.get("thumburl") or ii.get("url")
    except Exception:
        return None
    return None

def slug(company: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", company.lower()).strip("-")
    return s[:40] or hashlib.sha1(company.encode()).hexdigest()[:10]

def compress(path: Path):
    try:
        from PIL import Image
        im = Image.open(path)
        im = im.convert("RGBA")
        # shrink
        im.thumbnail((320, 320))
        # try png then jpeg-with-matte if still large
        im.save(path, format="PNG", optimize=True)
        if path.stat().st_size > MAX_BYTES:
            bg = Image.new("RGB", im.size, (226, 222, 219))
            bg.paste(im, mask=im.split()[-1] if im.mode=="RGBA" else None)
            jpg = path.with_suffix(".jpg")
            bg.save(jpg, format="JPEG", quality=80, optimize=True)
            if jpg.stat().st_size < path.stat().st_size:
                path.unlink()
                return jpg
            jpg.unlink(missing_ok=True)
    except Exception as e:
        print("compress fail", path, e)
    return path

def main():
    stories = json.loads(STORIES.read_text())
    catalog = load_catalog()
    have = already_have(catalog)
    companies = []
    seen = set()
    for s in stories:
        if s["company"] in seen or s["company"] in have:
            continue
        seen.add(s["company"])
        companies.append(s["company"])
    print(f"{len(companies)} companies without a catalog entry; will try up to {MAX_NEW}")
    PUB.mkdir(parents=True, exist_ok=True)
    added = 0
    tried = 0
    for company in companies:
        if added >= MAX_NEW:
            break
        tried += 1
        qid = search_qid(company)
        time.sleep(0.25)
        url = logo_url(qid) if qid else None
        time.sleep(0.25)
        rec = {"slug": slug(company), "file": None, "monogram": monogram(company), "companies": [company], "source": "monogram"}
        if url:
            ext = ".svg" if url.lower().endswith(".svg") else ".png"
            dest = PUB / f"{rec['slug']}{ext}"
            if dest.exists():
                rec["file"] = f"/logos/{dest.name}"
                rec["source"] = "existing-file"
            else:
                try:
                    data = get(url, 30)
                    if ext == ".svg" and len(data) <= 80_000:
                        dest.write_bytes(data)
                    elif ext != ".svg":
                        dest.write_bytes(data)
                        dest = compress(dest)
                    else:
                        dest = None
                    if dest and dest.exists() and dest.stat().st_size <= 80_000:
                        rec["file"] = f"/logos/{dest.name}"
                        rec["source"] = url
                        rec["sourceUrl"] = url
                        added += 1
                        print("logo", company, dest.name, dest.stat().st_size)
                    elif dest and dest.exists():
                        dest.unlink()
                except Exception as e:
                    print("dl fail", company, e)
        catalog.append(rec)
        if tried % 25 == 0:
            LOGOS.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n")
            print(f"progress {tried} tried, {added} files")
    # still add monogram-only entries for remaining companies so the catalog is complete
    have = already_have(catalog)
    for company in companies:
        if company not in have:
            catalog.append({"slug": slug(company), "file": None, "monogram": monogram(company), "companies": [company], "source": "monogram"})
    LOGOS.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n")
    print(f"done: {added} downloaded, catalog {len(catalog)}")

if __name__ == "__main__":
    main()
