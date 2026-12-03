#!/usr/bin/env python3
"""Fetch missing logos for listed stories from Wikidata / Commons.

Existing public/logos files are kept. Companies already resolved via alias
are only attached to the catalog. People, movements and speeches use a flag
or official emblem, never a portrait (no Wikidata P18).
"""
from __future__ import annotations

import json, re, time, hashlib, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STORIES = ROOT / "data" / "stories.json"
LOGOS = ROOT / "data" / "logos.json"
PUB = ROOT / "public" / "logos"
UA = "TheCollectors/1.0 (public story archive; https://the-collectors-big-gids-projects.vercel.app)"
MAX_BYTES = 40_000
SLEEP = 0.3

# Exact company name -> list of attempts.
# Each attempt is "reuse:/logos/file", "commons:File Name.svg",
# "qid:Q123", or "search:Query".
OVERRIDES: dict[str, list[str]] = {
    # Existing files, attach as aliases
    "Apple (Think Different)": ["reuse:/logos/apple.svg"],
    "Apple China (Three Minutes)": ["reuse:/logos/apple.svg"],
    "Amul (Kaira District Cooperative Milk Producers' Union)": ["reuse:/logos/amul.png"],
    "Base (Coinbase)": ["search:Base blockchain", "search:Base (blockchain)", "reuse:/logos/coinbase.svg"],
    "Coca-Cola (Small World Machines)": ["reuse:/logos/coca-cola.svg"],
    "Guinness (Never Alone)": ["reuse:/logos/guinness.jpg"],
    "Listerine (Lambert Pharmacal) halitosis campaign": ["reuse:/logos/listerine.png"],
    "Rexona Chile / Unilever (Mujeres, Nunca Bajemos Los Brazos)": ["search:Rexona", "reuse:/logos/unilever-plc.png"],
    "Google India (Search: Reunion)": ["reuse:/logos/google.png"],
    "Milo Chile / Nestlé (Raising Billboards, Milo te hace grande)": ["search:Milo (drink)", "search:Nestlé", "qid:Q16059866"],
    "Dorival / Bayer (Princesses on Periods)": ["search:Bayer", "qid:Q152095"],
    "Seda (Sunsilk) Brazil (A Princesa e a Coroa)": ["search:Sunsilk", "search:Unilever"],
    "Clinic Plus / HUL (Beti Bann Ke Aana)": ["search:Clinic Plus", "search:Hindustan Unilever"],
    "Ariel India (P&G)": ["search:Ariel (detergent)", "search:Procter & Gamble"],
    "PepsiCo India / Mountain Dew (No Fear Is Too Small)": ["search:Mountain Dew", "search:PepsiCo"],
    "Barbie (Warner Bros. / Mattel)": ["search:Barbie", "search:Mattel"],
    "BTS / Big Hit Entertainment": ["search:HYBE", "search:Big Hit Entertainment", "search:BTS"],
    "MSD Colombia / Liga Colombiana Contra el Cáncer (El 7 Mujeres)": ["search:Merck & Co.", "search:Liga Colombiana Contra el Cáncer"],
    "Mondelez Kinh Do (One Day of Togetherness / Một ngày Trung Thu sum vầy)": ["search:Mondelēz International", "search:Kinh Do"],
    "Wardah / ParagonCorp (Menangkan Langkah Kebaikan)": ["search:Wardah (cosmetics)", "search:ParagonCorp"],
    "Australian Lamb / MLA (The Generation Gap)": ["search:Meat & Livestock Australia"],
    "This Girl Can (Sport England)": ["search:This Girl Can", "search:Sport England"],
    "State Street Global Advisors (Fearless Girl)": ["search:State Street Global Advisors", "search:State Street Corporation"],
    "Henry Dunant / Red Cross (ICRC)": ["search:International Committee of the Red Cross", "commons:International Committee of the Red Cross logo.svg", "search:Red Cross"],
    "Mahatma Gandhi / Indian National Congress": ["search:Indian National Congress", "commons:INC Logo New.png", "commons:Flag of India.svg"],
    "Uniqlo (Fast Retailing)": ["search:Uniqlo", "search:Fast Retailing"],
    "Marlboro (Philip Morris / Leo Burnett)": ["search:Marlboro", "search:Philip Morris"],
    "Absolut Vodka (V&S Vin & Sprit)": ["search:Absolut Vodka"],
    "Wedgwood (anti-slavery medallion)": ["search:Wedgwood"],
    "Fenty Beauty (by Rihanna)": ["search:Fenty Beauty"],
    "Jollibee (Kwentong Jollibee)": ["search:Jollibee"],
    "Heineken (Worlds Apart)": ["search:Heineken"],
    "KFC South Africa (Anything for the Taste)": ["search:KFC"],
    "KFC Thailand (This is NOT KFC)": ["search:KFC"],
    "Levi's Philippines (Studs)": ["search:Levi Strauss & Co.", "search:Levi's"],
    "Lifebuoy India (Help a Child Reach 5)": ["search:Lifebuoy"],
    "Vaseline Kenya (Love Hurts)": ["search:Vaseline"],
    "Vicks India (Touch of Care)": ["search:Vicks"],
    "Savlon India (Haath Dhona Cool Hai)": ["search:Savlon"],
    "Tata Tea (Jaago Re)": ["search:Tata Tea", "search:Tata Consumer Products"],
    "Cadbury Celebrations India (Not Just a Cadbury Ad)": ["search:Cadbury", "search:Cadbury Celebrations"],
    "Carling Black Label (#NoExcuse)": ["search:Carling Black Label", "search:Carling"],
    "Converse South Africa (Unity Laces)": ["search:Converse (shoe company)", "search:Converse"],
    "Philips South Africa (#ShavetoRemember)": ["search:Philips"],
    "Pedigree Brazil (Caramelo)": ["search:Pedigree Petfoods", "search:Pedigree (brand)"],
    "Nikka Whisky (No Labels)": ["search:Nikka Whisky"],
    "Thai Life Insurance (Under My Skin / ผิวของแม่)": ["search:Thai Life Insurance"],
    "Thai Life Insurance (Unfading Love / รอยสักของแม่)": ["search:Thai Life Insurance"],
    "Thai Life Insurance (Unsung Hero)": ["search:Thai Life Insurance"],
    "TrueMove H (Giving)": ["search:TrueMove H", "search:True Corporation"],
    "Union Bank of Nigeria (Enabling Success / Don't Be an Uncle Thomas)": ["search:Union Bank of Nigeria"],
    "Nedbank YouthX (The Signwriter / Honouring the Class of '76)": ["search:Nedbank"],
    "Mobilink Microfinance Bank (Invisible Heirs)": ["search:Mobilink", "search:Jazz (mobile network)"],
    "Piramal Finance (Hum Kagaz Se Zyada, Neeyat Dekhte Hain)": ["search:Piramal Finance", "search:Piramal Group"],
    "Astro Malaysia (Lain Macamnya Raya / Meriah Lain Macam)": ["search:Astro Malaysia", "search:Astro (television)"],
    "Hum Log (Doordarshan's first home-made TV soap)": ["search:Doordarshan"],
    "Twende na Wakati (Radio Tanzania serial)": ["search:Tanzania Broadcasting Corporation", "commons:Flag of Tanzania.svg"],
    "Save the Children Mexico (Fer)": ["search:Save the Children"],
    "St. Jude India ChildCare Centres (The Impossible Choice)": ["search:St. Jude India ChildCare Centres"],
    "ARTICLE 19 (El Último Viaje)": ["search:ARTICLE 19"],
    "Sign (formerly EthSign)": ["search:Sign Protocol", "search:EthSign"],
    "The Salvation Army: In Darkest England and the Way Out": ["search:The Salvation Army", "commons:The Salvation Army.svg"],
    "Baden-Powell's Scouting for Boys": ["search:World Organization of the Scout Movement", "commons:World Scout Emblem 1955.svg", "commons:Fleur-de-lis-scout.svg"],
    "Reliance Jio": ["search:Jio", "search:Reliance Jio"],
    "Tony's Chocolonely": ["search:Tony's Chocolonely"],
    "Liquid Death": ["search:Liquid Death"],
    "BrewDog": ["search:BrewDog"],
    "Canva": ["search:Canva"],
    "Discord": ["search:Discord"],
    "Kickstarter": ["search:Kickstarter"],
    "Kodak": ["search:Kodak"],
    "Nubank": ["search:Nubank"],
    "Oatly": ["search:Oatly"],
    "Peloton": ["search:Peloton"],
    "Ecosia": ["search:Ecosia"],
    "Ushahidi": ["search:Ushahidi"],
    "Brutal Fruit Spritzer (SheBeen)": ["search:Brutal Fruit"],
    "Everyday Pad / Taiwan Kang-Chuang (Ain't I A Woman)": ["search:Kang-Chuang", "search:Everyday Pad"],
    "Goel TMT (Band Baaja Bitiya)": ["search:Goel TMT"],
    "Zeva (Stain Not Shame)": ["search:Zeva"],

    # People, movements, speeches: flags and official emblems, no portraits
    "Abraham Lincoln's Cooper Union address": ["commons:Flag of the United States.svg"],
    "George Washington's Farewell Address": ["commons:Flag of the United States.svg"],
    "Washington's Newburgh Address to the officers of the Army": ["commons:Flag of the United States.svg"],
    "Thomas Jefferson's First Inaugural Address": ["commons:Flag of the United States.svg"],
    "Frederick Douglass's Fourth of July oration at Corinthian Hall, Rochester": ["commons:Flag of the United States.svg"],
    "Booker T. Washington's Atlanta Exposition Address": ["commons:Flag of the United States.svg"],
    "John Dickinson's Letters from a Farmer in Pennsylvania": ["commons:Flag of the United States (1777–1795).svg", "commons:Flag of the United States.svg"],
    "Join, or Die (Benjamin Franklin)": ["commons:Join or Die.svg", "commons:Benjamin Franklin Join or Die cartoon.jpg"],
    "The North Star (Frederick Douglass)": ["search:The North Star (anti-slavery newspaper)", "commons:Flag of the United States.svg"],
    "Seneca Falls Declaration of Sentiments": ["commons:Flag of the United States.svg"],
    "Barack Obama campaign (Obama for America)": ["commons:Obama logo.svg", "commons:Logo Obama campaign 2008.svg", "commons:Obama08Logo.svg", "search:Barack Obama 2008 presidential campaign"],
    "Churchill's first speech as Prime Minister to the House of Commons": ["commons:Flag of the United Kingdom.svg"],
    "Kitchener's call for volunteers (Britain)": ["commons:Flag of the United Kingdom.svg"],
    "Dig for Victory (Britain's wartime food campaign)": ["commons:Dig for Victory logo.jpg", "commons:DigforVictory.jpg", "commons:Flag of the United Kingdom.svg"],
    "The Beveridge Report (Social Insurance and Allied Services), Britain": ["commons:Flag of the United Kingdom.svg"],
    "The People's Charter (Chartism)": ["commons:Flag of the United Kingdom.svg"],
    "Anti-Corn Law Association / League (Manchester)": ["search:Anti-Corn Law League", "commons:Flag of the United Kingdom.svg"],
    "Rowland Hill's Post Office Reform pamphlet (uniform penny postage)": ["search:Royal Mail", "commons:Royal Mail.svg", "commons:Flag of the United Kingdom.svg"],
    "Gladstone's Bulgarian Horrors pamphlet": ["commons:Flag of the United Kingdom.svg"],
    "William Fox's sugar abstention pamphlet (British anti-slavery boycott)": ["commons:Official medallion of the British Anti-Slavery Society (1795).jpg", "commons:SlaveMedallionWedgwood.jpg", "commons:Flag of the United Kingdom.svg"],
    "Mary Wollstonecraft's Vindication of the Rights of Woman": ["commons:Flag of the United Kingdom.svg"],
    "Olaudah Equiano's Interesting Narrative": ["commons:Flag of the United Kingdom.svg"],
    "Elizabeth I at Tilbury": ["commons:Royal Arms of England (1558-1603).svg", "commons:Royal Arms of England.svg", "commons:Flag of England.svg"],
    "Martin Luther and the German Reformation printers": ["commons:Lutherrose.svg", "commons:Luther rose.svg"],
    "Declaration of the Rights of Man and of the Citizen (France)": ["commons:Flag of France.svg"],
    "Emile Zola's 'J'accuse...!' (Dreyfus Affair)": ["commons:Flag of France.svg"],
    "Haitian Declaration of Independence": ["commons:Flag of Haiti.svg"],
    "Japan's Charter Oath of 1868": ["commons:Imperial Seal of Japan.svg", "commons:Flag of Japan.svg"],
    "Kwame Nkrumah's Ghana independence speech": ["commons:Flag of Ghana.svg"],
    "Convention People's Party ('Self-Government Now')": ["search:Convention People's Party", "commons:Flag of Ghana.svg"],
    "Arusha Declaration (Julius Nyerere)": ["commons:Flag of Tanzania.svg", "search:Tanganyika African National Union"],
    "Harambee (Kenya's 'Let's all pull together')": ["commons:Coat of arms of Kenya.svg", "commons:Flag of Kenya.svg"],
    "Ho Chi Minh's Declaration of Independence (Vietnam)": ["commons:Flag of Vietnam.svg"],
    "Nasser's Suez Canal nationalisation speech": ["commons:Flag of Egypt.svg"],
    "Lumumba's Congo independence day speech": ["commons:Flag of the Democratic Republic of the Congo.svg", "commons:Flag of Congo-Léopoldville (1960-1963).svg", "commons:Flag of the Republic of the Congo (Léopoldville) (1960-1963).svg"],
    "Haile Selassie's appeal to the League of Nations": ["search:League of Nations", "commons:Flag of the League of Nations (1939).svg", "commons:Emblem of the League of Nations.svg", "commons:Flag of Ethiopia (1897-1936; 1941-1974).svg"],
    "Nelson Mandela's Rivonia Trial statement from the dock": ["search:African National Congress", "commons:African National Congress logo.svg", "commons:Flag of the African National Congress.svg"],
    "The Freedom Charter (Congress of the People, South Africa)": ["search:African National Congress", "commons:African National Congress logo.svg", "commons:Flag of the African National Congress.svg"],
    "Gorbachev's address to the United Nations General Assembly": ["reuse:/logos/united-nations.png", "commons:Flag of the United Nations.svg"],
    "Pope John Paul II's Victory Square homily in Warsaw": ["commons:Flag of the Vatican City.svg", "commons:Coat of arms of the Vatican City.svg"],
    "King Juan Carlos's televised message during the 23-F coup attempt": ["commons:Flag of Spain.svg"],
    "Corazon Aquino's 1986 snap-election campaign (Philippines)": ["commons:Flag of the Philippines.svg"],
    "Roh Tae-woo's June 29 Declaration (South Korea)": ["commons:Flag of South Korea.svg"],
    "March First Movement (Korea)": ["commons:Flag of South Korea.svg", "commons:Flag of the Provisional Government of the Republic of Korea.svg"],
    "Korea's National Debt Redemption Movement (Daegu women's declarations)": ["commons:Flag of South Korea.svg", "commons:Flag of Korea (1899).svg"],
    "Tongnip Sinmun (The Independent), Korea": ["search:The Independent (Seoul)", "commons:Flag of Korea (1899).svg", "commons:Flag of South Korea.svg"],
    "Sumpah Pemuda (Indonesia's Youth Pledge)": ["commons:Flag of Indonesia.svg"],
    "Plan de Ayala (Zapata)": ["commons:Flag of Mexico.svg", "search:Liberation Army of the South"],
    "Mexican muralism": ["commons:Flag of Mexico.svg"],
    "Zapatistas (EZLN) First Declaration of the Lacandon Jungle": ["search:Zapatista Army of National Liberation", "commons:Flag of the EZLN.svg", "commons:EZLN logo.svg", "commons:Flag of Mexico.svg"],
    "Mothers of the Plaza de Mayo": ["search:Mothers of the Plaza de Mayo", "commons:Pañuelo de las Madres de Plaza de Mayo.svg", "commons:Flag of Argentina.svg"],
    "Chile's 'No' campaign (Concertación por el NO) plebiscite television campaign": ["search:Concertación", "commons:Logo Campaña del No.svg", "commons:Franja del No.svg", "commons:Flag of Chile.svg"],
    "Sarney's Cruzado Plan address (Brazil)": ["commons:Flag of Brazil.svg"],
    "'O petróleo é nosso' (Brazil's oil campaign)": ["commons:Flag of Brazil.svg"],
    "'History Will Absolve Me' (Fidel Castro's Moncada defence pamphlet)": ["commons:Flag of Cuba.svg", "commons:July 26 Movement flag.svg"],
    "Aung San Suu Kyi's Shwedagon Pagoda speech (Burma)": ["commons:Flag of Myanmar (1974–2010).svg", "commons:Flag of Myanmar.svg"],
    "The 21 Demands of Gdansk (Solidarity)": ["search:Solidarity (Polish trade union)", "commons:Logo Solidarnosc.svg", "commons:Solidarność logo.svg", "commons:Flag of Poland.svg"],
    "Two Thousand Words (Ludvík Vaculík, Prague Spring, Czechoslovakia)": ["commons:Flag of Czechoslovakia.svg"],
    "The May Fourth manifesto of the Peking students (China)": ["commons:Flag of China (1912–1928).svg", "commons:Five-colored flag of the Republic of China.svg"],
    "Chinese anti-American boycott (Shanghai merchant guilds)": ["commons:Flag of the Qing Dynasty (1889-1912).svg", "commons:Flag of the Qing dynasty.svg"],
    "Chen Duxiu's 'Call to Youth' (Youth Magazine / New Youth)": ["commons:Flag of China (1912–1928).svg"],
    "Swami Vivekananda at the World's Parliament of Religions": ["search:Ramakrishna Mission", "commons:Ramakrishna Mission emblem.svg", "commons:Flag of India.svg"],
    "Bankim Chandra Chattopadhyay's 'Vande Mataram'": ["commons:Flag of India.svg"],
    "Jotirao Phule's Gulamgiri (Slavery)": ["commons:Flag of India.svg"],
    "Mile Sur Mera Tumhara (India's national integration film)": ["commons:Flag of India.svg"],
    "Irishtown meeting (Land League beginnings), County Mayo": ["search:Irish National Land League", "commons:Flag of Ireland.svg", "commons:Green Harp Flag of Ireland.svg"],
    "Parnell's Ennis speech on shunning (Irish Land League)": ["search:Irish National Land League", "commons:Flag of Ireland.svg"],
    "Theodor Herzl's Der Judenstaat (The Jewish State)": ["commons:Flag of the Zionist Movement.svg", "commons:Theodor Herzl Zionist flag.svg", "commons:Flag of Israel.svg"],
    "Qasim Amin's 'Tahrir al-Mar'a' (The Liberation of Women)": ["commons:Flag of Egypt.svg"],
    "Multatuli's novel Max Havelaar (Dutch East Indies)": ["commons:Flag of the Netherlands.svg"],
    "The Communist Manifesto (Marx and Engels)": [],  # no later political emblem; monogram
    "Australia's 'Grim Reaper' AIDS television advertisement (National Advisory Committee on AIDS)": ["commons:Coat of Arms of Australia.svg", "commons:Flag of Australia.svg"],
    "The Communist Manifesto (Marx and Engels)": [],
}

# Duplicate key above is fine in spirit; I'll set manifesto once in post.
# Default search hints for remaining companies (first significant phrase).
SEARCH_HINTS = {
    "The Communist Manifesto (Marx and Engels)": [],
}


def get(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def monogram(company: str) -> str:
    parts = re.sub(r"\(.*?\)", "", company).replace("/", " ").split()
    parts = [w for w in parts if not re.match(r"^(the|of|and|a|an)$", w, re.I)]
    letters = "".join(w[0] for w in parts if w)[:4].upper()
    return letters or "?"


def slug(company: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", company.lower()).strip("-")
    return s[:40] or hashlib.sha1(company.encode()).hexdigest()[:10]


def load_catalog():
    if LOGOS.exists():
        return json.loads(LOGOS.read_text())
    return []


def is_new_standard(s):
    return s.get("status") == "published" and s.get("toldIn") and s.get("feeling")


def valid_image(path: Path) -> bool:
    if not path.exists() or path.stat().st_size < 40:
        return False
    data = path.read_bytes()
    head = data[:64].lower()
    if path.suffix.lower() == ".svg":
        return b"<svg" in head or b"<?xml" in head
    try:
        from PIL import Image
        with Image.open(path) as im:
            im.verify()
        with Image.open(path) as im:
            im.load()
            if im.size[0] < 16 or im.size[1] < 16:
                return False
        return True
    except Exception:
        return data.startswith(b"\x89PNG") or data.startswith(b"\xff\xd8") or data.startswith(b"GIF") or data.startswith(b"RIFF")


def compress(path: Path):
    try:
        from PIL import Image
        im = Image.open(path)
        im = im.convert("RGBA")
        im.thumbnail((320, 320))
        png = path.with_suffix(".png")
        tmp_png = png.with_name(png.stem + ".tmp.png")
        im.save(tmp_png, format="PNG", optimize=True)
        if tmp_png.stat().st_size <= MAX_BYTES:
            if path.exists() and path.resolve() != tmp_png.resolve():
                path.unlink(missing_ok=True)
            tmp_png.replace(png)
            return png
        bg = Image.new("RGB", im.size, (226, 222, 219))
        bg.paste(im, mask=im.split()[-1] if im.mode == "RGBA" else None)
        jpg = path.with_suffix(".jpg")
        tmp_jpg = jpg.with_name(jpg.stem + ".tmp.jpg")
        bg.save(tmp_jpg, format="JPEG", quality=80, optimize=True)
        tmp_png.unlink(missing_ok=True)
        if path.exists() and path.resolve() != tmp_jpg.resolve() and path.resolve() != jpg.resolve():
            path.unlink(missing_ok=True)
        tmp_jpg.replace(jpg)
        return jpg
    except Exception as e:
        print("compress fail", path, e)
    return path if path.exists() else None


def commons_thumb(filename: str) -> str | None:
    fname = filename.removeprefix("File:")
    api = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query", "titles": "File:" + fname, "prop": "imageinfo",
        "iiprop": "url", "iiurlwidth": "320", "format": "json"
    })
    try:
        info = json.loads(get(api, 20).decode())
        pages = info.get("query", {}).get("pages", {})
        for p in pages.values():
            if int(p.get("ns", 0) or 0) == -1 or p.get("missing") is not None:
                continue
            ii = (p.get("imageinfo") or [{}])[0]
            url = ii.get("thumburl") or ii.get("url")
            if url:
                return url
    except Exception as e:
        print("commons fail", filename, e)
    return None


def search_qid(name: str) -> str | None:
    url = "https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode({
        "action": "wbsearchentities", "search": name, "language": "en", "limit": 5, "format": "json"
    })
    try:
        data = json.loads(get(url, 20).decode())
        hits = data.get("search") or []
        return hits[0]["id"] if hits else None
    except Exception:
        return None


def entity_image(qid: str, props=("P154", "P41", "P94")) -> str | None:
    url = "https://www.wikidata.org/wiki/Special:EntityData/" + qid + ".json"
    try:
        data = json.loads(get(url, 20).decode())
        ent = data["entities"][qid]
        claims = ent.get("claims", {})
        for prop in props:
            for claim in claims.get(prop) or []:
                mainsnak = claim.get("mainsnak") or {}
                fname = mainsnak.get("datavalue", {}).get("value")
                if fname:
                    return commons_thumb(fname)
    except Exception as e:
        print("entity fail", qid, e)
    return None


def ext_from_url(url: str, data: bytes) -> str:
    path = url.lower().split("?")[0]
    # Commons thumbs look like Name.svg/330px-Name.svg.png
    if path.endswith(".svg.png") or path.endswith(".png"):
        return ".png"
    if path.endswith(".jpg") or path.endswith(".jpeg"):
        return ".jpg"
    if path.endswith(".gif"):
        return ".gif"
    if path.endswith(".webp"):
        return ".webp"
    if path.endswith(".svg"):
        return ".svg"
    if data.lstrip().startswith(b"<svg") or data.lstrip().startswith(b"<?xml"):
        return ".svg"
    if data.startswith(b"\x89PNG"):
        return ".png"
    if data.startswith(b"\xff\xd8"):
        return ".jpg"
    return ".png"


def download(url: str, dest_base: Path) -> Path | None:
    try:
        data = get(url, 30)
    except Exception as e:
        print("dl fail", url, e)
        return None
    ext = ext_from_url(url, data)
    dest = dest_base.with_suffix(ext)
    # Never clobber a valid logo already on disk (maybe under another extension).
    for existing in dest_base.parent.glob(dest_base.name + ".*"):
        if valid_image(existing):
            return existing
    try:
        if ext == ".svg":
            if len(data) > 80_000:
                return None
            dest.write_bytes(data)
            if not valid_image(dest):
                dest.unlink(missing_ok=True)
                return None
            return dest
        dest.write_bytes(data)
        dest = compress(dest)
        if dest and dest.exists() and dest.stat().st_size <= 80_000 and valid_image(dest):
            return dest
        if dest and dest.exists():
            dest.unlink()
    except Exception as e:
        print("save fail", dest, e)
        if dest.exists():
            dest.unlink(missing_ok=True)
    return None


def find_entry_by_file(catalog, file_path: str):
    for e in catalog:
        if e.get("file") == file_path:
            return e
    return None


def attach(catalog, company: str, entry: dict):
    if company not in (entry.get("companies") or []):
        entry.setdefault("companies", []).append(company)


def default_searches(company: str) -> list[str]:
    stripped = re.sub(r"\([^)]*\)", " ", company)
    stripped = re.sub(r"\s+", " ", stripped).strip()
    names = []
    if stripped:
        names.append(stripped)
    for part in re.split(r"\s*/\s*", stripped):
        part = part.strip()
        if part and part not in names and len(part) > 2:
            names.append(part)
    # drop very long speech-like names as hopeless searches if they have "'s "
    return names[:3]


def resolve_url(attempt: str) -> tuple[str | None, str | None]:
    """Return (local_reuse_path or None, remote_url or None)."""
    if attempt.startswith("reuse:"):
        return attempt[len("reuse:"):], None
    if attempt.startswith("commons:"):
        time.sleep(SLEEP)
        return None, commons_thumb(attempt[len("commons:"):])
    if attempt.startswith("qid:"):
        time.sleep(SLEEP)
        return None, entity_image(attempt[len("qid:"):])
    if attempt.startswith("search:"):
        time.sleep(SLEEP)
        qid = search_qid(attempt[len("search:"):])
        if not qid:
            return None, None
        time.sleep(SLEEP)
        return None, entity_image(qid)
    return None, None



def normalize_name(s: str) -> str:
    s = s.lower()
    s = re.sub(r"\([^)]*\)", " ", s)
    s = re.sub(r"[^a-z0-9]+", " ", s)
    stop = {"the","of","and","a","an","inc","incorporated","ltd","limited","co","company","corp","corporation","group","plc"}
    return " ".join(w for w in s.split() if w not in stop)


def variants(company: str) -> list[str]:
    out = []
    def add(raw):
        t = re.sub(r"\s+", " ", raw).strip()
        if t:
            out.append(t)
        stripped = re.sub(r"\s+", " ", re.sub(r"\([^)]*\)", " ", t)).strip()
        if stripped and stripped not in out:
            out.append(stripped)
    add(company)
    for part in re.split(r"\s*/\s*", company):
        add(part)
    return list(dict.fromkeys(out))


def build_indexes(catalog):
    by_company = {}
    by_norm = {}
    prefix = []
    def prefer(prev, nxt):
        if not prev:
            return nxt
        if not prev.get("file") and nxt.get("file"):
            return nxt
        return prev
    for e in catalog:
        for c in e.get("companies") or []:
            by_company[c] = prefer(by_company.get(c), e)
            n = normalize_name(c)
            if not n:
                continue
            chosen = prefer(by_norm.get(n), e)
            by_norm[n] = chosen
            if chosen.get("file"):
                prefix.append((n, chosen))
    prefix.sort(key=lambda x: len(x[0]), reverse=True)
    return by_company, by_norm, prefix


def resolve_existing(company, by_company, by_norm, prefix):
    def exact(name):
        direct = by_company.get(name)
        if direct and direct.get("file"):
            return direct
        n = normalize_name(name)
        normed = by_norm.get(n) if n else None
        if normed and normed.get("file"):
            return normed
        return direct if direct and direct.get("file") else normed
    entry = None
    for v in variants(company):
        entry = exact(v)
        if entry and entry.get("file"):
            return entry
    for v in variants(company):
        n = normalize_name(v)
        if not n or len(n) < 3:
            continue
        for pn, e in prefix:
            if len(pn) < 3:
                continue
            if n == pn or n.startswith(pn + " "):
                if e.get("file"):
                    return e
    return None


def upsert_logo(catalog, company, file_path, source):
    # Upgrade a monogram stub for this company, or attach to the file entry, or append.
    for e in catalog:
        if company in (e.get("companies") or []):
            if not e.get("file"):
                e["file"] = file_path
                e["source"] = source or e.get("source") or "wikidata-commons"
                if source and str(source).startswith("http"):
                    e["sourceUrl"] = source
                return e
    entry = find_entry_by_file(catalog, file_path)
    if entry:
        attach(catalog, company, entry)
        return entry
    rec = {
        "slug": slug(company),
        "file": file_path,
        "monogram": monogram(company),
        "companies": [company],
        "source": source or "wikidata-commons",
        "sourceUrl": source if source and str(source).startswith("http") else None,
    }
    catalog.append(rec)
    return rec


def main():
    stories = json.loads(STORIES.read_text())
    catalog = load_catalog()
    PUB.mkdir(parents=True, exist_ok=True)

    shown = [s for s in stories if is_new_standard(s)]
    companies = []
    seen = set()
    for s in shown:
        if s["company"] not in seen:
            seen.add(s["company"])
            companies.append(s["company"])
    print(f"{len(shown)} shown stories, {len(companies)} unique companies")

    results = {}  # company -> file or None
    added_files = 0
    reused = 0
    already = 0
    failed = []

    for i, company in enumerate(companies, 1):
        by_company, by_norm, prefix = build_indexes(catalog)
        existing = resolve_existing(company, by_company, by_norm, prefix)
        if existing and existing.get("file"):
            name = existing["file"].rsplit("/", 1)[-1]
            path = PUB / name
            if path.exists() and valid_image(path):
                upsert_logo(catalog, company, existing["file"], existing.get("source") or "existing")
                already += 1
                results[company] = existing["file"]
                print(f"have {company} -> {existing['file']}")
                continue
        attempts = OVERRIDES.get(company)
        if attempts is None:
            attempts = [f"search:{q}" for q in default_searches(company)]
        resolved_file = None
        source = None
        for attempt in attempts:
            local, url = resolve_url(attempt)
            if local:
                name = local.rsplit("/", 1)[-1]
                p = PUB / name
                if p.exists() and valid_image(p):
                    resolved_file = f"/logos/{p.name}"
                    source = f"reuse:{local}"
                    break
                print("reuse missing", company, local)
                continue
            if url:
                dest = download(url, PUB / slug(company))
                if dest:
                    resolved_file = f"/logos/{dest.name}"
                    source = url
                    added_files += 1
                    print(f"logo {company} -> {dest.name} {dest.stat().st_size}")
                    break
        if resolved_file:
            upsert_logo(catalog, company, resolved_file, source)
            if source and str(source).startswith("reuse:"):
                reused += 1
            results[company] = resolved_file
        else:
            have = any(company in (e.get("companies") or []) for e in catalog)
            if not have:
                catalog.append({
                    "slug": slug(company),
                    "file": None,
                    "monogram": monogram(company),
                    "companies": [company],
                    "source": "monogram",
                })
            failed.append(company)
            print(f"NO LOGO {company}")
        if i % 20 == 0:
            LOGOS.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n")
            print(f"progress {i}/{len(companies)} files+{added_files} reuse+{reused} fail {len(failed)}")

    LOGOS.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n")
    print(f"done: downloaded {added_files}, reused {reused}, already {already}, no logo {len(failed)}, catalog {len(catalog)}")
    if failed:
        print("FAILED:")
        for c in failed:
            print(" -", c)


if __name__ == "__main__":
    main()
