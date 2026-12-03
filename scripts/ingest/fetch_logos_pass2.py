#!/usr/bin/env python3
"""Second pass: explicit Commons files + smarter Wikidata picks for remaining gaps."""
from __future__ import annotations
import json, re, time, urllib.parse, urllib.request, hashlib
from pathlib import Path
import fetch_missing_logos as f

# company -> list of attempts (commons:/search:/qid:/reuse:)
PASS2 = {
    "Canva": ["commons:Canva Logo.jpg", "commons:Canva logo.png"],
    "Oatly": ["commons:Oatly logo.svg", "commons:Oatly Logo quer.svg"],
    "Peloton": ["commons:Peloton (Unternehmen) logo.svg", "qid:Q56276186"],
    "Tony's Chocolonely": ["commons:Tony's Chocolonely Logo NL.svg", "qid:Q14942622"],
    "St. Jude India ChildCare Centres (The Impossible Choice)": [
        "commons:St. Jude India ChildCare Centres Logo.png"
    ],
    "Converse South Africa (Unity Laces)": ["commons:Converse logo.svg", "qid:Q319515"],
    "Barack Obama campaign (Obama for America)": [
        "commons:Barack Obama presidential campaign, 2008.png",
        "commons:AFT-Obama-Biden-2008-logo.png",
        "search:Barack Obama 2008 presidential campaign",
    ],
    "Join, or Die (Benjamin Franklin)": [
        "commons:Join-or-Die.svg",
        "commons:Benjamin Franklin - Join or Die.png",
        "commons:Franklin join or die.jpg",
    ],
    "Cadbury Celebrations India (Not Just a Cadbury Ad)": [
        "commons:Cadbury logo.svg",
        "commons:Cadbury-Logo.svg",
        "commons:Logo Cadbury.svg",
        "commons:CadburyWordmark.svg",
        "search:Cadbury",
    ],
    "BrewDog": [
        "commons:BrewDog logo.svg",
        "commons:Brewdog logo.svg",
        "commons:BrewDog logo.png",
        "qid:Q911367",
    ],
    "Wedgwood (anti-slavery medallion)": [
        "commons:Wedgwood logo.svg",
        "commons:Logo Wedgwood.svg",
        "commons:Wedgwood mark.png",
        "qid:Q595544",
    ],
    "Fenty Beauty (by Rihanna)": [
        "commons:Fenty Beauty logo.svg",
        "commons:Fenty Beauty logo.png",
        "qid:Q51135597",
    ],
    "Vicks India (Touch of Care)": [
        "commons:Vicks logo.svg",
        "commons:Vicks logo.png",
        "commons:Vicks Logo.svg",
        "reuse:/logos/procter-gamble.png" if False else "commons:Procter & Gamble logo.svg",
        "commons:P&G logo.svg",
        "qid:Q212405",
    ],
    "Lifebuoy India (Help a Child Reach 5)": [
        "commons:Lifebuoy logo.svg",
        "commons:Lifebuoy logo.png",
        "reuse:/logos/unilever-plc.png",
    ],
    "Savlon India (Haath Dhona Cool Hai)": [
        "commons:Savlon logo.svg",
        "commons:Savlon logo.png",
        "search:ITC Limited",
    ],
    "Pedigree Brazil (Caramelo)": [
        "commons:Pedigree logo.svg",
        "commons:Pedigree (brand) logo.svg",
        "commons:Pedigree logo.png",
        "search:Mars Inc",
        "search:Mars, Incorporated",
    ],
    "Nikka Whisky (No Labels)": [
        "commons:Nikka Whisky logo.svg",
        "commons:Nikka logo.svg",
        "commons:Logo Nikka Whisky.svg",
        "search:Nikka Whisky Distilling",
    ],
    "ARTICLE 19 (El Último Viaje)": [
        "commons:ARTICLE 19 logo.svg",
        "commons:Article 19 logo.svg",
        "commons:ARTICLE19 logo.png",
        "qid:Q2533114",
    ],
    "Hum Log (Doordarshan's first home-made TV soap)": [
        "commons:Doordarshan logo.svg",
        "commons:Doordarshan Logo.png",
        "commons:DD National logo.svg",
        "commons:Dd-news logo.png",
        "qid:Q1763315",
    ],
    "This Girl Can (Sport England)": [
        "commons:This Girl Can logo.svg",
        "commons:This Girl Can logo.png",
        "commons:Sport England logo.svg",
        "commons:Sport England logo.png",
        "qid:Q843265",
        "qid:Q30688285",
    ],
    "Nedbank YouthX (The Signwriter / Honouring the Class of '76)": [
        "commons:Nedbank logo.svg",
        "commons:Nedbank Logo.png",
        "commons:Logo Nedbank Namibia.png",
        "qid:Q2751701",
    ],
    "Union Bank of Nigeria (Enabling Success / Don't Be an Uncle Thomas)": [
        "commons:Union Bank of Nigeria logo.svg",
        "commons:Union Bank of Nigeria logo.png",
        "qid:Q7885401",
    ],
    "Wardah / ParagonCorp (Menangkan Langkah Kebaikan)": [
        "commons:Wardah logo.svg",
        "commons:Wardah Logo.png",
        "commons:Logo Wardah.svg",
        "qid:Q112642193",
    ],
    "Piramal Finance (Hum Kagaz Se Zyada, Neeyat Dekhte Hain)": [
        "commons:Piramal logo.svg",
        "commons:Piramal Group logo.svg",
        "commons:Piramal logo.png",
        "qid:Q17083122",
    ],
    "Australian Lamb / MLA (The Generation Gap)": [
        "commons:Meat and Livestock Australia logo.svg",
        "commons:MLA logo.svg",
        "commons:Meat & Livestock Australia logo.png",
        "qid:Q6804254",
    ],
    "Mobilink Microfinance Bank (Invisible Heirs)": [
        "commons:Jazz Pakistan logo.svg",
        "commons:Mobilink logo.svg",
        "commons:Jazz logo.svg",
        "search:Jazz (mobile network operator)",
        "search:Mobilink",
    ],
    "Brutal Fruit Spritzer (SheBeen)": [
        "commons:Brutal Fruit logo.svg",
        "commons:Brutal Fruit logo.png",
        "search:Distell",
        "search:Heineken",
    ],
    "Goel TMT (Band Baaja Bitiya)": ["commons:Goel TMT logo.png", "commons:Goel TMT logo.svg"],
    "Zeva (Stain Not Shame)": ["commons:Zeva logo.png", "commons:Zeva logo.svg"],
    "Everyday Pad / Taiwan Kang-Chuang (Ain't I A Woman)": [
        "commons:Kang Chuang logo.png",
        "commons:Everyday Pad logo.png",
    ],
    "Sign (formerly EthSign)": [
        "commons:Sign Protocol logo.svg",
        "commons:EthSign logo.svg",
        "search:Sign Protocol",
    ],
    # Aliases for Gids's three examples (files already on disk)
    "Bitcoin (P2P Foundation announcement)": ["reuse:/logos/bitcoin.svg"],
    "Ethereum": ["reuse:/logos/ethereum.svg"],
    "California Milk Processor Board": ["reuse:/logos/got-milk.svg"],
}

# Communist Manifesto intentionally left as monogram (no later political emblem).


def commons_search_logo(query: str) -> str | None:
    api = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query", "list": "search", "srsearch": query,
        "srnamespace": 6, "srlimit": 10, "format": "json",
    })
    try:
        data = json.loads(f.get(api, 20).decode())
    except Exception as e:
        print("commons search fail", query, e)
        return None
    hits = (data.get("query") or {}).get("search") or []
    ranked = []
    for h in hits:
        title = (h.get("title") or "").removeprefix("File:")
        low = title.lower()
        if any(x in low for x in [".pdf", "interacting", "inaugurat", "photograph", "homepage", "with magnifying"]):
            continue
        score = 0
        if "logo" in low or "wordmark" in low or "emblem" in low:
            score += 5
        if low.endswith(".svg") or ".svg" in low:
            score += 2
        if "campaign" in low:
            score += 1
        if score:
            ranked.append((score, title))
    ranked.sort(reverse=True)
    for _, title in ranked[:4]:
        time.sleep(f.SLEEP)
        url = f.commons_thumb(title)
        if url:
            return url
    return None


def wd_logo_smarter(name: str) -> str | None:
    url = "https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode({
        "action": "wbsearchentities", "search": name, "language": "en", "limit": 8, "format": "json"
    })
    try:
        hits = json.loads(f.get(url, 20).decode()).get("search") or []
    except Exception:
        return None

    def score(h):
        label = (h.get("label") or "")
        desc = (h.get("description") or "").lower()
        s = 0
        if label.lower() == name.lower():
            s += 10
        if name.lower() in label.lower():
            s += 4
        if any(w in desc for w in ["company", "brand", "business", "organisation", "organization",
                                    "campaign", "bank", "broadcaster", "brewery", "cosmetics",
                                    "confectionery", "manufacturer", "nonprofit", "party"]):
            s += 6
        if any(w in desc for w in ["painting", "fabric", "family name", "disambiguation",
                                    "given name", "human", "lake", "village", "wikimedia",
                                    "scientific article", "scholarly"]):
            s -= 12
        return s

    hits = sorted(hits, key=score, reverse=True)
    for h in hits:
        if score(h) < 0:
            continue
        time.sleep(f.SLEEP)
        # brands: logo only
        u = f.entity_image(h["id"], props=("P154",))
        if u:
            return u
    return None


def main():
    stories = json.loads(f.STORIES.read_text())
    catalog = f.load_catalog()
    f.PUB.mkdir(parents=True, exist_ok=True)
    shown = [s for s in stories if f.is_new_standard(s)]
    companies = list(dict.fromkeys(s["company"] for s in shown))

    got, fail = [], []
    for company in companies:
        by_c, by_n, prefix = f.build_indexes(catalog)
        existing = f.resolve_existing(company, by_c, by_n, prefix)
        if existing and existing.get("file"):
            name = existing["file"].rsplit("/", 1)[-1]
            if (f.PUB / name).exists() and f.valid_image(f.PUB / name):
                f.upsert_logo(catalog, company, existing["file"], existing.get("source") or "existing")
                got.append(company)
                continue

        attempts = list(PASS2.get(company) or [])
        # also try a cleaned commons logo search
        cleaned = re.sub(r"\([^)]*\)", " ", company)
        cleaned = re.sub(r"\s+", " ", cleaned).strip().split("/")[0].strip()
        resolved = None
        source = None
        for attempt in attempts:
            local, url = f.resolve_url(attempt)
            if local:
                p = f.PUB / local.rsplit("/", 1)[-1]
                if p.exists() and f.valid_image(p):
                    resolved, source = f"/logos/{p.name}", f"reuse:{local}"
                    break
                print("reuse missing", company, local)
                continue
            if url:
                dest = f.download(url, f.PUB / f.slug(company))
                if dest:
                    resolved, source = f"/logos/{dest.name}", url
                    print(f"logo {company} -> {dest.name} {dest.stat().st_size}")
                    break
        if not resolved and company in PASS2:
            time.sleep(f.SLEEP)
            url = commons_search_logo(cleaned + " logo") or wd_logo_smarter(cleaned)
            if url:
                dest = f.download(url, f.PUB / f.slug(company))
                if dest:
                    resolved, source = f"/logos/{dest.name}", url
                    print(f"logo-search {company} -> {dest.name} {dest.stat().st_size}")

        if resolved:
            f.upsert_logo(catalog, company, resolved, source)
            got.append(company)
        else:
            if company in PASS2 or True:
                # only report still-missing
                pass
            fail.append(company)
            print(f"STILL NO LOGO {company}")

    f.LOGOS.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n")
    missing = [c for c in companies if c in fail]
    print(f"done pass2: resolved {len(got)} still missing {len(missing)}")
    for c in missing:
        print(" -", c)


if __name__ == "__main__":
    main()
