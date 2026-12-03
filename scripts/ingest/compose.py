#!/usr/bin/env python3
"""Turn harvested Wikipedia extracts into grounded Collectors stories.

Only uses facts present in the stored extract. Drops pages we cannot ground.
Merges with data/stories.json (existing stories win on id or company+title).
Resumable: writes data/ingest/candidates.json then data/stories.json.
"""
from __future__ import annotations

import hashlib, json, re, unicodedata
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
INGEST = ROOT / "data" / "ingest"
PAGES = INGEST / "pages"
STORIES = ROOT / "data" / "stories.json"
CANDIDATES = INGEST / "candidates.json"
REPORT = INGEST / "compose-report.json"

SECTORS = {
    "tech","finance","fintech-crypto","food-drink","fashion","auto","sports",
    "entertainment","media","retail","travel","health","education",
    "nonprofit-political","consumer-goods","industrial",
}

INDUSTRY_TO_SECTOR = {
    "crypto": "fintech-crypto", "fintech": "fintech-crypto", "defi": "fintech-crypto", "web3": "fintech-crypto",
    "food": "food-drink", "drink": "food-drink", "beverage": "food-drink", "beer": "food-drink",
    "automotive": "auto", "automobile": "auto", "vehicle": "auto",
    "fashion": "fashion", "apparel": "fashion", "beauty": "fashion", "cosmetic": "fashion",
    "travel": "travel", "airline": "travel", "hotel": "travel",
    "sport": "sports", "sportswear": "sports",
    "nonprofit": "nonprofit-political", "charity": "nonprofit-political",
    "software": "tech", "computer": "tech", "technology": "tech", "internet": "tech", "smartphone": "tech",
    "bank": "finance", "insurance": "finance", "finance": "finance",
    "media": "media", "newspaper": "media", "publisher": "media",
    "music": "entertainment", "film": "entertainment", "game": "entertainment",
    "retail": "retail", "supermarket": "retail",
    "health": "health", "pharma": "health", "medical": "health",
    "education": "education", "university": "education",
    "industrial": "industrial", "steel": "industrial", "mining": "industrial",
    "consumer": "consumer-goods",
}

NOISY_TITLE = re.compile(
    r"^(List of|Lists of|Index of|Outline of|Timeline of|Category:|File:|Wikipedia:|Portal:|Template:|"
    r"History of|Historiography of|Architecture of|Cinema of|Censorship in|"
    r"Sculpture in|Geography of|Politics of|Demographics of|Culture of|"
    r"Economy of|Religion in|Languages? of|Military (of|history)|"
    r"Armed forces|Indigenous peoples|Mass sexual)",
    re.I,
)
TOPIC_PAGE = re.compile(
    r"^(History|Historiography|Architecture|Cinema|Censorship|Sculpture|"
    r"Geography|Politics|Demographics|Culture|Economy|Religion|Languages?|"
    r"Tourism|Retailing|Banking|Education|Transport(?:ation)?|Energy|"
    r"Agriculture|Mining|Climate|Wildlife|Telecommunications|Health care|"
    r"Media|Literature|Sport|Sports|Football|Cuisine|Science|Art|Music|"
    r"Film|Television|Radio|Internet|Defence industry|Defense industry|"
    r"LGBTQ (rights|literature)|Human rights|Crime|Military|Armed forces|"
    r"Indigenous peoples|Mass sexual assault|Economic history|"
    r"Postage stamps and postal history|Postal history|Oil and gas industry|"
    r"Automotive industry|Cannabis|Abortion|COVID-19 pandemic|Corruption|"
    r"Foreign trade|Land reform|Caste War|Literature) (in|of)\b",
    re.I,
)

NOISY_TITLE_ANY = re.compile(
    r"(historical view|\bconquests$|^Battle of\b|^Coup |^Poverty in\b|"
    r"^Early history\b|^Prehistory\b|dictatorship in\b|historiography|"
    r"Penal Code|industry in |industry of |economic impact of|"
    r"guidelines on |protest against |marketing and release of)",
    re.I,
)
NOISY_CAT = re.compile(
    r"(directors?|actors?|actresses|alumni|staff|film directors|"
    r"living people|\bbirths\b|\bdeaths\b|countries in |member states of the united nations|"
    r"ethnic groups|indigenous peoples|populated places|cities in |capital cities|"
    r"human settlements|provinces of |geography of |histories of |"
    r"sovereign states|islands of |departments of france|national sports teams)",
    re.I,
)
SKIP_LEAD = re.compile(
    r"(officially the ([\w-]+ ){0,4}(republic|kingdom|commonwealth|department|state|united|grand duchy|federal|special capital|capital region))"
    r"|\b(is|are|was|were) (an?|the) ([\w-]+ ){0,4}("
    r"country\b|sovereign( state)?|city\b|capital\b|"
    r"town\b|village\b|municipality\b|province\b|"
    r"ethnic group|continent\b|archipelago\b|island (nation|country|in)|"
    r"federal republic|colony\b|sultanate\b|regency\b|"
    r"historiographical|filmmaker|film director|"
    r"politician\b|actress\b|actor\b|writer\b|singer\b|footballer\b|"
    r"rapper\b|poet\b|naval (service|force)|navy\b|armed force|"
    r"military branch|landmark\b|monument\b|territory\b|"
    r"war\b|pandemic\b|song\b|mascot\b)"
    r"|is a widespread issue"
    r"|is the antarctic"
    r"|covers the .{0,40}period of .{0,20}history"
    r"|includes all types of suppression"
    r"|\bare (an? |the )?([\w-]+ ){0,4}ethnic group",
    re.I,
)

YEAR_RE = re.compile(r"\b(1[5-9]\d{2}|20[0-2]\d)\b")
SENT_SPLIT = re.compile(r"(?<=[.!?])\s+(?=[A-Z\"“])")

def slugify(title: str, company: str) -> str:
    raw = f"{company} {title}".lower()
    raw = unicodedata.normalize("NFKD", raw)
    raw = "".join(ch for ch in raw if not unicodedata.combining(ch))
    raw = re.sub(r"[^a-z0-9]+", "-", raw).strip("-")
    parts = [p for p in raw.split("-") if p][:8]
    return "-".join(parts)[:80] or "story"

def normalize(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).lower()
    s = "".join(ch for ch in s if not unicodedata.combining(ch))
    s = s.replace("&", " and ")
    s = re.sub(r"\b(inc|ltd|llc|co|corp|company|the)\b", " ", s)
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()

def sentences(text: str) -> list[str]:
    text = re.sub(r"\s+", " ", text).strip()
    parts = SENT_SPLIT.split(text)
    out = []
    for p in parts:
        p = p.strip()
        if len(p) < 40:
            continue
        if re.search(r"may refer to|disambiguation|this article", p, re.I):
            continue
        out.append(p)
    return out

def clean_name(title: str) -> str:
    t = re.sub(r"\s*\(.*?\)\s*$", "", title).strip()
    t = t.replace("_", " ")
    return t or title

# Sentence leftovers that got glued onto a company during extract (e.g. "Nintendo. It").
_LEFTOVER = {
    "it", "its", "it's", "as", "the", "a", "an", "and", "or", "of", "for", "in", "on", "by",
    "he", "she", "they", "we", "this", "that", "these", "those", "also", "officially",
    "commonly", "founded", "established", "launched", "released", "introduced", "announced",
    "directed", "based", "known", "headquartered", "expanded", "prior", "all", "according",
    "originally", "currently", "formerly", "stylised", "stylized", "often", "usually",
    "typically", "developed", "published", "produced", "owned", "acquired", "operated",
    "located", "created", "designed", "manufactured", "sold", "bought", "opened", "closed",
    "became", "is", "was", "are", "were", "has", "had", "have", "can", "may", "will",
    "would", "should", "could", "though", "while", "during", "their", "unveiled",
    "following", "after", "before", "when", "where", "which", "who", "whose",
    "later", "then", "today", "now", "once", "including", "alongside", "under",
}
_ABBREV = {
    "dr", "mr", "mrs", "ms", "st", "lt", "col", "jr", "sr", "inc", "ltd", "co", "corp",
    "plc", "llc", "nv", "sa", "spa", "gmbh", "ag", "kg", "bv", "pty", "lp", "llp", "pc",
    "us", "uk", "eu", "un", "os", "ig", "nw", "al", "el", "la", "le", "van", "von",
    "prof", "rev", "sgt", "gen", "adm", "hon",
}
_ORG_END = re.compile(
    r"\b(Corporation|Company|Group|Holdings|International|Electronics|Studios|"
    r"Entertainment|Industries|Limited|Incorporated|Partners|Motors|Bank|Spirits|"
    r"Inc|Ltd|LLC|PLC|AG|SA|GmbH|N\.V|S\.p\.A|S\.A)\.?$",
    re.I,
)
_LEGAL_END = re.compile(r"\b(Inc|Ltd|Co|Corp|Llc|PLC|S\.p\.A|S\.A|N\.V|GmbH)$", re.I)

def page_title_company(title: str) -> str:
    t = re.sub(r"\s*\(\d{4}\)\s*$", "", (title or "")).strip()
    t = re.sub(r"\s+", " ", t)
    return t

def tidy_company(company: str, title: str = "") -> str:
    """Strip extract leftovers from a company name. Never invent; fall back to the page title."""
    c = (company or "").replace("\u00a0", " ")
    c = re.sub(r"[\r\n]+", " ", c)
    c = re.sub(r"\s+", " ", c).strip()
    page = page_title_company(title)
    if page and c.rstrip("?.! ") == page.rstrip("?.! "):
        return c
    if "(" in c and ")" not in c:
        c = c.split("(", 1)[0].strip()
    changed = True
    while changed and c:
        changed = False
        for m in re.finditer(r"\.\s+", c):
            head = c[: m.start()].strip()
            last = re.search(r"([A-Za-zÀ-ÿ]+)$", head.rstrip("."))
            if last and (len(last.group(1)) <= 2 or last.group(1).lower() in _ABBREV):
                continue
            tail = c[m.end() :].lstrip()
            first = re.match(r"[A-Za-zÀ-ÿ']+", tail)
            first_l = first.group(0).lower() if first else ""
            cut = False
            if first_l in _LEFTOVER:
                cut = True
            elif _ORG_END.search(head):
                cut = True
            elif re.search(r"\.\s+[A-Z]", c) and first and first.group(0)[:1].isupper():
                # "Heineken. Danish Royal Unibrew" — not cleanable; prefer the page title later
                cut = False
                # leave for still_messy
            if cut:
                c = head
                if _LEGAL_END.search(c) and not c.endswith("."):
                    c += "."
                changed = True
                break
    # Only strip a trailing function word when the token is letters-only
    # (do not eat legal suffixes like A/S) and is a short pronoun/article.
    _TRAIL = {
        "it", "its", "it's", "the", "a", "an", "and", "or", "of", "for", "in", "on",
        "by", "he", "she", "they", "we", "this", "that", "all", "prior", "as",
    }
    parts = c.split()
    while len(parts) >= 2:
        token = parts[-1]
        if re.search(r"[^A-Za-zÀ-ÿ']", token):
            break
        if token.lower() not in _TRAIL:
            break
        parts = parts[:-1]
        c = " ".join(parts)
    c = c.strip(" ,;:-")

    def still_messy(x: str) -> bool:
        if len(x) < 2:
            return True
        if "(" in x and ")" not in x:
            return True
        for m in re.finditer(r"\.\s+([A-Z])", x):
            last = re.search(r"([A-Za-zÀ-ÿ]+)$", x[: m.start()].rstrip("."))
            if last and (len(last.group(1)) <= 2 or last.group(1).lower() in _ABBREV):
                continue
            return True
        return False

    if still_messy(c) and title:
        alt = page_title_company(title)
        if alt and len(alt) >= 2:
            c = alt
    return c


def year_from(rec: dict, source: str) -> int | None:
    cats = rec.get("categories") or []
    for c in cats:
        m = re.search(r"(introduced|established|founded|created) in (\d{4})", c, re.I)
        if m:
            y = int(m.group(2))
            if 1500 <= y <= 2026:
                return y
    m = re.search(r"products-(?:sub-)?(\d{4})$", source or "")
    if m:
        return int(m.group(1))
    m = re.search(r"founded-(\d{4})$", source or "")
    if m:
        return int(m.group(1))
    ext = rec.get("extract") or ""
    # prefer a year that appears near founded/introduced/launched
    m = re.search(r"(founded|introduced|launched|established|released|invented|opened|chartered|incorporated)\D{0,16}(1[5-9]\d{2}|20[0-2]\d)", ext, re.I)
    if m:
        y = int(m.group(2))
        if 1500 <= y <= 2026:
            return y
    m = re.search(r"(1[5-9]\d{2}|20[0-2]\d)\D{0,12}(found|introduc|launch|establish|releas|invent|charter|incorporat)", ext, re.I)
    if m:
        y = int(m.group(1))
        if 1500 <= y <= 2026:
            return y
    years = YEAR_RE.findall(ext[:900])
    years = [int(y) for y in years if 1500 <= int(y) <= 2026]
    # "is a 2011 video game" / "released in 1989"
    m = re.search(r"\bis an? (1[5-9]\d{2}|20[0-2]\d)\b", ext)
    if m:
        y = int(m.group(1))
        if 1500 <= y <= 2026:
            return y
    # drop "as of 2025" / citation years if other years remain
    asof = {int(y) for y in re.findall(r"\bas of (1[5-9]\d{2}|20[0-2]\d)", ext, re.I)}
    usable = [y for y in years if y not in asof]
    if usable:
        years = usable
    if not years:
        return None
    recent_launch = re.search(r"(released|launched|introduced|announced)\D{0,16}(202[5-6])", ext, re.I)
    if recent_launch and not re.search(r"(founded|established|chartered|incorporated)\D{0,16}(1[5-9]\d{2}|20[0-2]\d)", ext, re.I):
        return int(recent_launch.group(2))
    early = [y for y in years if y < 2025]
    if early:
        return early[0]
    return years[0]

COMPANY_PAT = re.compile(
    r"(?:designed and marketed by|marketed by|manufactured by|produced by|developed by|created by|published by|owned by|made by|sold by|a product of|subsidiary of)\s+([A-Z][\w&.'’\-]+(?:\s+[A-Z][\w&.'’\-]+){0,5})",
)

def company_from(title: str, extract: str) -> str:
    m = COMPANY_PAT.search(extract)
    if m:
        name = m.group(1).strip().rstrip(".,;:")
        name = re.sub(r"\s+(in|of|and)$", "", name)
        if 1 < len(name) < 60:
            return tidy_company(name, title)
    m = re.search(r"^([A-Z][^.]{1,60}?)\s+is an? ", extract)
    if m and not m.group(1).lower().startswith("the "):
        # 'Apple Inc. is an American...'
        name = m.group(1).strip()
        if len(name.split()) <= 6:
            return tidy_company(clean_name(name), title)
    return tidy_company(clean_name(title), title)

def infer_sector(industry: str, cats: list[str], text: str) -> str:
    hay = f"{industry} {' '.join(cats)} {text}".lower()
    for k, v in INDUSTRY_TO_SECTOR.items():
        if k in hay:
            return v
    return "consumer-goods"

def infer_industry(cats: list[str], extract: str, sector: str) -> str:
    labels = {
        "tech": "Technology", "finance": "Finance", "fintech-crypto": "Fintech",
        "food-drink": "Food & drink", "fashion": "Fashion", "auto": "Automotive",
        "sports": "Sports", "entertainment": "Entertainment", "media": "Media",
        "retail": "Retail", "travel": "Travel", "health": "Health",
        "education": "Education", "nonprofit-political": "Nonprofit",
        "consumer-goods": "Consumer goods", "industrial": "Industrial",
    }
    return labels.get(sector, "Consumer goods")

def infer_region(cats: list[str], extract: str) -> str:
    hay = " ".join(cats) + " " + extract[:500]
    mapping = [
        ("Nigeria", "Nigeria"), ("Kenya", "Kenya"), ("Ghana", "Ghana"),
        ("South Africa", "South Africa"), ("Egypt", "Egypt"), ("Ethiopia", "Ethiopia"),
        ("India", "India"), ("Brazil", "Brazil"), ("Japan", "Japan"),
        ("Mexico", "Mexico"), ("Indonesia", "Indonesia"), ("China", "China"),
        ("United Kingdom", "United Kingdom"), ("England", "United Kingdom"),
        ("United States", "United States"), ("France", "France"),
        ("Germany", "Germany"), ("Canada", "Canada"), ("Australia", "Australia"),
        ("Italy", "Italy"), ("Spain", "Spain"), ("South Korea", "South Korea"),
        ("Africa", "Africa"),
    ]
    for needle, label in mapping:
        if re.search(rf"\b{re.escape(needle)}\b", hay):
            return label
    return "Global"

def infer_type(source: str, cats: list[str], extract: str) -> tuple[str, str]:
    hay = f"{source} {' '.join(cats)} {extract[:400]}".lower()
    if "slogan" in hay or "motto" in hay:
        return "Slogan", "campaign-brand"
    if "campaign" in hay or "advertis" in hay or "commercial" in hay:
        return "Advertising campaign", "campaign-brand"
    if "rebrand" in hay:
        return "Rebrand", "campaign-brand"
    if "founded" in (source or "") or re.search(r"\bfounded\b", extract[:400], re.I):
        if "products-" in (source or ""):
            return "Product launch", "product-launch"
        return "Founding", "founder-origin"
    if "products-" in (source or "") or "introduced" in hay or "launched" in hay or "released" in hay:
        return "Product launch", "product-launch"
    if "viral" in hay or "meme" in hay:
        return "Viral moment", "community-movement"
    return "Brand story", "classic"

OUTCOME = re.compile(
    r"\b(became|become|sold|sales|popular|award|awarded|grew|growth|leading|largest|"
    r"first\b|widely|known for|best[- ]selling|million|billion|iconic|famous|"
    r"success|successful|remains|still (sold|produced|available|used)|market share|"
    r"customers?|users?|subscribers?)\b",
    re.I,
)

def tighten(s: str) -> str:
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"\[.*?\]", "", s)
    s = s.replace(" (disambiguation)", "")
    # drop very wiki-ish parenthetical birth/death
    s = re.sub(r"\s*\([^)]*\b\d{4}[^)]*\)", "", s)
    s = re.sub(r"\s{2,}", " ", s).strip()
    return s

def hook_from(company: str, year: int, title: str, sents: list[str], story_type: str) -> str:
    lead = tighten(sents[0]) if sents else f"{title} dates to {year}."
    # keep hook to one short sentence, max ~160 chars
    if len(lead) > 180:
        lead = lead[:177].rsplit(" ", 1)[0] + "."
    # If the lead doesn't mention the year, that's ok
    return lead

def story_from(sents: list[str]) -> str:
    picked = []
    for s in sents[:6]:
        t = tighten(s)
        if t and t not in picked:
            picked.append(t)
        if len(picked) >= 3:
            break
    if len(picked) < 2 and sents:
        # allow 2 short ones
        for s in sents:
            t = tighten(s)
            if t not in picked:
                picked.append(t)
            if len(picked) >= 2:
                break
    text = " ".join(picked[:4])
    while len(text) >= 900 and len(picked) > 2:
        picked.pop()
        text = " ".join(picked)
    if len(text) >= 900:
        text = text[:897].rsplit(" ", 1)[0] + "."
    return text

def why_from(sents: list[str], extract: str) -> str | None:
    hits = [tighten(s) for s in sents if OUTCOME.search(s)]
    if not hits:
        # maybe a later sentence in the intro
        for s in SENT_SPLIT.split(extract):
            if OUTCOME.search(s) and len(s) > 40:
                hits.append(tighten(s))
                break
    if not hits:
        return None
    # write a compact why from the first outcome sentence, in plain words
    why = hits[0]
    if len(why) > 400:
        why = why[:397].rsplit(" ", 1)[0] + "."
    return why

def lesson_from(story_type: str, why: str, year: int) -> str:
    if story_type == "Product launch":
        return "A launch is a story when the record still names the year, the product and what it changed."
    if story_type == "Advertising campaign":
        return "A campaign earns a place when people can still point to what it said or what followed."
    if story_type == "Founding":
        return "Origin stories last when the first move is specific enough to retell."
    if story_type == "Slogan":
        return "A short line lasts when people can repeat it without looking it up."
    return "Keep the fact that can be checked, and drop the rest."

def tags_for(extract: str, story_type: str, region: str) -> list[str]:
    tags = []
    low = extract.lower()
    for word, tag in [
        ("nigeria", "nigeria"), ("kenya", "kenya"), ("africa", "africa"),
        ("slogan", "slogan"), ("advertis", "advertising"), ("launch", "launch"),
        ("found", "founding"), ("bitcoin", "crypto"), ("crypto", "crypto"),
        ("bank", "banking"),
    ]:
        if word in low and tag not in tags:
            tags.append(tag)
    typ = story_type.lower().replace(" ", "-")
    if typ not in tags:
        tags.append(typ)
    if region not in ("Global",) and region.lower() not in tags:
        tags.append(region.lower().split()[0])
    return tags[:6]

def load_pages():
    titles_map = {}
    tpath = INGEST / "titles.jsonl"
    if tpath.exists():
        with tpath.open() as f:
            for line in f:
                if not line.strip():
                    continue
                rec = json.loads(line)
                titles_map.setdefault(rec["title"], rec.get("source", ""))
    out = []
    if not PAGES.exists():
        return out
    for path in PAGES.glob("*.json"):
        rec = json.loads(path.read_text())
        if rec.get("error") or rec.get("disambiguation"):
            continue
        extract = (rec.get("extract") or "").strip()
        if len(extract) < 280:
            continue
        title = rec.get("title") or rec.get("requested")
        cats = rec.get("categories") or []
        if not title or is_encyclopedia_page(title, extract, cats):
            continue
        source = titles_map.get(rec.get("requested") or title) or titles_map.get(title, "")
        out.append((rec, source))
    return out

BRANDISH = re.compile(
    r"\b(company|companies|corporation|incorporated|inc\.|ltd\.?|\bllc\b|\bplc\b|gmbh|\bag\b|"
    r"brand|trademark|manufacturer|manufactured|founded|founder|"
    r"advertis|campaign|slogan|tagline|\bproduct\b|launched|released|"
    r"\bbank\b|banking|hotel|restaurant|airline|newspaper|magazine|publisher|bookseller|"
    r"brewery|distillery|motors|automaker|automobile|"
    r"retailer|supermarket|studio|\blabel\b|franchise|\bchain\b|"
    r"enterprise|conglomerate|subsidiary|limited|"
    r"video game|game console|soft drink|established|"
    r"chartered|trading company|insurance|factory|nurseries|nursery)\b",
    re.I,
)

def is_encyclopedia_page(title: str, extract: str, cats: list[str]) -> bool:
    if not title:
        return True
    if NOISY_TITLE.search(title) or TOPIC_PAGE.search(title) or NOISY_TITLE_ANY.search(title):
        return True
    if any(NOISY_CAT.search(c or "") for c in (cats or [])[:20]):
        if "advertis" not in title.lower() and "campaign" not in title.lower():
            return True
    lead = (extract or "")[:500]
    if SKIP_LEAD.search(lead):
        return True
    if re.search(r"(Republic|Sultanate|Colony|Armed Forces|\bNavy)$", title):
        if not BRANDISH.search(title + " " + (extract or "")[:400]):
            return True
    first = " ".join(re.split(r"(?<=[.!?])\s+", (extract or "").strip())[:2])
    hay = f"{title} {first}"
    if not BRANDISH.search(hay):
        return True
    return False

def compose_one(rec: dict, source: str) -> dict | None:
    extract = rec["extract"]
    title_raw = rec["title"]
    if is_encyclopedia_page(title_raw, extract, rec.get("categories") or []):
        return None
    sents = sentences(extract)
    if len(sents) < 2:
        return None
    year = year_from(rec, source)
    if not year:
        return None
    company = company_from(title_raw, extract)
    if not company or "officially" in company.lower() or company.endswith(","):
        return None
    name = clean_name(title_raw)
    if is_encyclopedia_page(name, extract, rec.get("categories") or []):
        return None
    story_type, category = infer_type(source, rec.get("categories") or [], extract)
    sector = infer_sector("", rec.get("categories") or [], extract)
    industry = infer_industry(rec.get("categories") or [], extract, sector)
    region = infer_region(rec.get("categories") or [], extract)
    why = why_from(sents, extract)
    if not why:
        return None
    story = story_from(sents)
    if len(story) < 160:
        return None
    hook = hook_from(company, year, name, sents, story_type)
    lesson = lesson_from(story_type, why, year)
    url = rec.get("canonicalurl") or rec.get("source_url")
    if not url or not url.startswith("http"):
        return None
    ident = slugify(name, company)
    return {
        "id": ident,
        "title": name if name.lower() != company.lower() else f"{company} ({year})",
        "company": company,
        "year": year,
        "category": category,
        "storyType": story_type,
        "region": region,
        "industry": industry,
        "sector": sector,
        "hook": hook,
        "story": story,
        "why": why,
        "proof": None,
        "lesson": lesson,
        "mechanisms": [],
        "tags": tags_for(extract, story_type, region),
        "sources": [{"label": f"Wikipedia: {title_raw}", "url": url}],
        "premium": False,
        "status": "published",
        "submittedAt": None,
        "_source_kind": source.split("-")[0] if source else "wiki",
        "_extract_len": len(extract),
    }

def diversify(rows: list[dict], target: int) -> list[dict]:
    # score: longer extract, plus boosts for old eras, Africa, campaigns
    def score(s):
        sc = min(s["_extract_len"], 2000) / 2000
        if s["year"] < 1800: sc += 0.8
        elif s["year"] < 1900: sc += 0.5
        elif s["year"] < 1950: sc += 0.25
        if s["region"] in {"Nigeria","Kenya","Ghana","South Africa","Egypt","Ethiopia","Africa"}:
            sc += 0.45
        if s["region"] in {"India","Brazil","Japan","Mexico","Indonesia","China"}:
            sc += 0.15
        if s["storyType"] in {"Advertising campaign","Slogan","Founding"}:
            sc += 0.2
        return sc
    rows = sorted(rows, key=score, reverse=True)
    # quotas
    era_of = lambda y: "pre-1800" if y < 1800 else "1800s" if y < 1900 else "1900-1949" if y < 1950 else f"{(y//10)*10}s"
    picked = []
    used = set()
    def take(pred, n):
        got = 0
        for s in rows:
            key = (normalize(s["company"]), normalize(s["title"]))
            if key in used:
                continue
            if pred(s):
                picked.append(s)
                used.add(key)
                got += 1
                if got >= n:
                    break
    # ensure coverage
    take(lambda s: s["year"] < 1800, 80)
    take(lambda s: 1800 <= s["year"] < 1900, 150)
    take(lambda s: 1900 <= s["year"] < 1950, 150)
    for sec in SECTORS:
        take(lambda s, sec=sec: s["sector"] == sec, 40)
    for typ in ("Advertising campaign", "Slogan", "Founding", "Product launch"):
        take(lambda s, typ=typ: s["storyType"] == typ, 80)
    take(lambda s: True, target)
    return picked[:target]

def main(target: int = 1800):
    existing = json.loads(STORIES.read_text()) if STORIES.exists() else []
    seen_id = {s["id"] for s in existing}
    seen_key = {(normalize(s["company"]), normalize(s["title"])) for s in existing}
    pages = load_pages()
    print(f"usable pages: {len(pages)}; existing stories: {len(existing)}")
    built = []
    dropped = Counter()
    for rec, source in pages:
        s = compose_one(rec, source)
        if not s:
            dropped["ungrounded"] += 1
            continue
        key = (normalize(s["company"]), normalize(s["title"]))
        if key in seen_key or s["id"] in seen_id:
            dropped["duplicate"] += 1
            continue
        built.append(s)
    print(f"composed raw: {len(built)} dropped: {dict(dropped)}")
    chosen = diversify(built, target)
    # unique ids
    final_new = []
    ids = set(seen_id)
    for s in chosen:
        ident = s["id"]
        n = 2
        while ident in ids:
            ident = f"{s['id']}-{n}"
            n += 1
        s["id"] = ident
        ids.add(ident)
        final_new.append(s)
    CANDIDATES.write_text(json.dumps(final_new, ensure_ascii=False, indent=2) + "\n")
    # strip internal fields and merge
    clean_new = []
    for s in final_new:
        s = {k: v for k, v in s.items() if not k.startswith("_")}
        clean_new.append(s)
    merged = existing + clean_new
    STORIES.write_text(json.dumps(merged, ensure_ascii=False, indent=2) + "\n")
    def era(y):
        if y < 1800: return "pre-1800"
        if y < 1900: return "1800s"
        if y < 1950: return "1900-1949"
        return f"{(y//10)*10}s"
    report = {
        "existing": len(existing),
        "added": len(clean_new),
        "total": len(merged),
        "dropped": dict(dropped),
        "raw_composed": len(built),
        "by_sector": dict(Counter(s["sector"] for s in merged)),
        "by_era": dict(Counter(era(s["year"]) for s in merged)),
        "by_type": dict(Counter(s["storyType"] for s in merged)),
        "year_min": min(s["year"] for s in merged),
        "year_max": max(s["year"] for s in merged),
        "sources": "Wikipedia introductions (en.wikipedia.org), plus the original 40 sourced entries",
    }
    REPORT.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))

if __name__ == "__main__":
    import sys
    target = int(sys.argv[1]) if len(sys.argv) > 1 else 1800
    main(target)
