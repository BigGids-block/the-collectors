/* The Collectors: Strategist story matcher.
   Used two ways:
   - in the browser (window.TCMatch) when the Claude-powered Strategist is not available
   - at build time (tools/build.mjs) to label every story with what kind of business it was,
     so Claude can judge fit on business model and customer, not on shared words.
   It matches on three things, in this order: what kind of business you are, who you sell to,
   and the persuasion problem you face. Shared words only break ties. When nothing in the
   library is from a similar business, it says so instead of forcing a famous story. */
(function (root) {
  "use strict";

  // Kinds of business. `q` is tested on what the founder typed, `s` on a story's brand intro.
  const KINDS = {
    pro: { label: "agency or professional service", q: /\b(agency|agencies|consultancy|consulting|consultants?|firm|done[- ]for[- ]you|outsourc\w*|fractional|recruit\w*|staffing|law|lawyers?|legal|accounting|accountants?|bookkeep\w*|advisory|freelancers? (who|that)|studio that|we (design|build|run|manage))\b/, s: /\b(is an? (advertising|creative|marketing|design) agency|half advertising agency|consultancy|law firm|accounting (and advisory )?firms|small studio)\b/ },
    service: { label: "subscription service (telecom, insurance and the like)", q: /\b(telecom|mobile network|isp|broadband|insurance|subscription|membership)\b/, s: /\b(insurance compan\w*|insurers?|mobile network|mobile phone brand|telecoms?|pay-tv|airline|operator)\b/ },
    software: { label: "software company", q: /\b(saas|software|app|apps|platform|tool|tools|api|apis|sdk|dashboard|plugin|extension|crm|database|databases|devtools?|open[- ]source|infrastructure|no[- ]code|website builder)\b/, s: /\b(software|\bapp\b|website|search (engine|company)|online|design tool|chat app|technology company)\b/ },
    ai: { label: "AI product", q: /\b(ai|a\.i\.|llm|llms|gpt|agent|agents|agentic|chatbot|copilot|machine learning)\b/, s: /\b(artificial intelligence|language models?|image generator)\b/ },
    crypto: { label: "crypto or web3 project", q: /\b(crypto|web3|token|tokens|onchain|on-chain|defi|nft|nfts|blockchain|dao|stablecoins?|bitcoin|ethereum|solana|memecoin|protocol|l1|l2|crypto wallet)\b/, s: /\b(crypto\w*|bitcoin|ethereum|blockchain|nfts?)\b/ },
    finance: { label: "finance company", q: /\b(fintech|bank|banking|neobank|payments?|lend\w*|loans?|credit|invest\w*|insurtech|remittances?|savings|trading|brokerage|wealth|payroll|stablecoins?|wallet)\b/, s: /\b(bank|lending|lender|loans?|asset manager|investment|insurance|insurers?|payments?|finance)\b/ },
    goods: { label: "consumer product brand", q: /\b(brand|dtc|d2c|skincare|beauty|cosmetics?|make-?up|apparel|clothing|fashion|shoes|sneakers|drinks?|beverages?|snacks?|food|coffee|tea|beer|wine|spirits|candles?|supplements?|soaps?|toys?|furniture|jewel\w*|pet food|packaged|handmade|leather|luxury|perfume|fragrance|chocolate|sauce)\b/, s: /\b(brand|beer|brewer|stout|whisky|vodka|tea|coffee|milk|chocolate|soap|shampoo|deodorant|detergent|shaver|mouthwash|drinks?|cola|snacks?|fashion label|clothing|jeans|sneaker|sportswear|food company|cosmetics|make-up|petroleum jelly|sanitary pads|medicine|cigarette|doll|toy)\b/ },
    shop: { label: "shop, restaurant or local service", q: /\b(shop|store|stores|restaurant|cafe|café|bakery|bakeries|bar|gym|retail|boutique|local|diner|food truck|clinic|salon|barber\w*|spa|repair|cleaning|contractor|plumb\w*|walking|sitting|groom\w*|daycare|dental|dentist|studio|hotel)\b/, s: /\b(restaurant chain|fried-chicken|fast-food chain|clothing retailer|retailer|supermarket|chain)\b/ },
    market: { label: "marketplace", q: /\b(marketplace|ecommerce|e-commerce|sold online|online store|etsy|amazon sellers?|two-sided|booking)\b/, s: /\b(where (ordinary )?people (rent|raise|buy|sell))\b/ },
    media: { label: "media or creator business", q: /\b(newsletter|podcast|youtube|creator|content|media|magazine|blog|channel|music|musician|band|artist|film|show|book|author|game|games|gaming|community|discord)\b/, s: /\b(newspaper|magazine|pay-tv|television|tv (serial|programme)|radio|film|pop group|band|singer|musician|record label|game|publisher|podcast)\b/ },
    health: { label: "health or fitness business", q: /\b(health|healthcare|medical|doctors?|patients?|clinics?|therapy|therapists?|mental|wellness|fitness|nutrition|pharma\w*|telehealth|nurses?|hospitals?|dental|dentist)\b/, s: /\b(health|medical|medicine|pain-relief|antiseptic|hospital|fitness|pharmaceutical|cold-and-cough)\b/ },
    education: { label: "education business", q: /\b(edtech|education|schools?|students?|tutor\w*|teach\w*|learn\w*|courses?|bootcamp|university|cohort)\b/, s: /\b(school|education|university|children's tv|learning)\b/ },
    hardware: { label: "hardware or devices company", q: /\b(hardware|device|devices|wearables?|robots?|drones?|chips?|gadgets?|ev|evs|cars?|e-?bikes?|phones?|3d print\w*)\b/, s: /\b(computers?|iphone|electronics|carmaker|exercise bikes|steel)\b/ },
    cause: { label: "nonprofit, cause or campaign", q: /\b(nonprofit|non-profit|charity|ngo|cause|movement|foundation|donat\w*|volunteer\w*|petition|activis\w*|political|election|plants? trees)\b/, s: null },
  };
  // A few stories sold to businesses, which the intro alone doesn't make obvious.
  const B2B = new Set(["genre-ai-kalshi-2025", "state-street-global-advisors-2017", "goel-tmt-2026", "sign-2021", "australian-lamb-mla-2024"]);
  const TECHKINDS = ["software", "ai", "crypto"];
  // Kinds of business close enough that a story from one usually transfers to the other.
  const NEAR = { pro: ["software", "finance", "service"], service: ["finance", "shop", "pro"], software: ["ai", "crypto", "market"], ai: ["software"], crypto: ["finance", "software"], finance: ["crypto", "service"], goods: ["shop"], shop: ["goods", "service"], market: ["software", "shop"], media: ["cause"], health: ["goods"], education: ["media"], hardware: ["goods", "software"], cause: ["media"] };
  const firstSentence = (t) => String(t || "").replace(/\s*\([^)]*\)/g, "").split(/(?<=[a-z)'])\. /).slice(0, 2).join(". ").slice(0, 420).toLowerCase();

  const BIZ = /\b(b2b|doctors|clinics|hospitals|dentists|lawyers|law firms|accountants|landlords|realtors|teachers|schools|businesses|companies|company|teams?|enterprises?|enterprise|startups?|founders?|smbs?|sme|smes|small business\w*|brands|clients?|agencies|sales|marketers|marketing teams|hr|recruiters|operators|retailers|restaurants|merchants|advertisers|investors|institutions|employers)\b/;
  const DEV = /\b(developers?|devs?|engineers?|builders?|programmers?|api|sdk)\b/;
  const CREATOR = /\b(creators?|artists?|musicians?|writers?|influencers?|streamers?|youtubers?)\b/;
  const BUYERS = { business: "clients", consumer: "customers", developer: "developers", creator: "creators", public: "supporters" };

  // The persuasion problem the founder faces, read from their words and their kind of business.
  // Each problem points at the story mechanisms (types) that answer it, strongest first.
  const PROBLEMS = [
    { id: "crowded", label: "standing out in a crowded market", q: /\b(crowded|another|commodity|competitive|stand out|differentiat\w*|saturated|everyone|like \w+ but|alternative)\b/, types: ["Rebellion/enemy", "Identity", "Underdog", "Curiosity gap"] },
    { id: "trust", label: "earning trust before the first sale", q: /\b(trust|credib\w*|safe|safety|secure|security|privacy|risk|scam|reliable|proof|results|roi|guarantee)\b/, types: ["Before and after", "Fear/protection", "Demystify the complex", "Identity"] },
    { id: "complex", label: "explaining something new or complicated", q: /\b(new category|complex|complicated|technical|infrastructure|protocol|explain|understand|confusing|nobody gets|first ever|new kind)\b/, types: ["Demystify the complex", "Before and after", "Curiosity gap", "Vision/mission"] },
    { id: "incumbent", label: "taking customers from a big incumbent", q: /\b(cheaper|instead of|replace\w*|replaces|switch\w*|vs|versus|disrupt\w*|legacy|incumbent|big banks|old way)\b/, types: ["Rebellion/enemy", "Underdog", "Before and after"] },
    { id: "community", label: "building a community that spreads the word", q: /\b(community|discord|fans?|members?|tribe|club|followers|holders|word of mouth|referral)\b/, types: ["Belonging/tribe", "Community lore", "Identity"] },
    { id: "mission", label: "getting people to back a bigger idea", q: /\b(mission|future|vision|change the world|impact|climate|sustainab\w*|open source|decentrali\w*)\b/, types: ["Vision/mission", "Hope/optimism", "Rebellion/enemy"] },
  ];
  // What each kind of business usually has to overcome, when the words alone don't say.
  const KIND_PROBLEM = { pro: ["trust", "crowded"], service: ["trust", "crowded"], market: ["community", "trust"], software: ["crowded", "complex"], ai: ["complex", "trust"], crypto: ["trust", "complex", "community"], finance: ["trust", "incumbent"], goods: ["crowded", "community"], shop: ["crowded", "community"], media: ["community", "crowded"], health: ["trust", "complex"], education: ["trust", "complex"], hardware: ["complex", "incumbent"], cause: ["mission", "community"] };

  const WHY = {
    "Identity": "Your {b} buy who they become by choosing you, not only what you do. {brand} sold that identity first, and the product came with it.",
    "Rebellion/enemy": "In a crowded market, naming what you stand against is the fastest way to be remembered. {brand} picked a clear enemy, and the people who shared it picked a side.",
    "Belonging/tribe": "People stay where they feel they belong. {brand} turned buyers into members of a group with its own name and habits, and you can do that for your {b}.",
    "Community lore": "Stories your {b} retell do the selling for you. {brand} built lore that people passed on without being asked.",
    "Underdog": "If the names you compete with are bigger, say so out loud. {brand} made being the underdog the reason to back them.",
    "Demystify the complex": "If what you do is hard to picture, the first job is making it obvious. {brand} turned something complicated into one idea anyone could repeat.",
    "Before and after": "Your {b} pay for a result they can't see yet. {brand} made the before and after visible, so the result felt real before anyone paid.",
    "Curiosity gap": "When attention is scarce, an open question earns the click. {brand} left people needing to know more.",
    "Hope/optimism": "People back a future they want to live in. {brand} sold the hopeful version of tomorrow, not the features of today.",
    "Fear/protection": "People act fastest on a risk they already feel. {brand} named the fear plainly and made itself the protection.",
    "Vision/mission": "A big enough mission recruits people, not just customers. {brand} asked people to join something larger than a purchase.",
  };

  const words = (t) => String(t || "").toLowerCase().match(/[a-z0-9]+/g) || [];
  const STOP = new Set("a an the and or for of to in on with my our your is are it its that this who what we i me be by at as from into build building built make makes help helps people users user using use new like than not but they them their which so do does can will just get gets".split(" "));
  const cleanBrand = (b) => String(b || "").replace(/\s*\(.*\)/, "").trim();
  const first = (t, n) => String(t || "").slice(0, n);

  // What kind of business a story was about, and who it sold to.
  function tagStory(s) {
    const intro = firstSentence(s.brandIntro);
    const kinds = new Set();
    const sec = s.sector || "";
    const old = (s.year || 0) < 1950;
    if (/Nonprofit/.test(sec) || (/Media/.test(sec) && old)) kinds.add("cause");
    if (/Fintech|^Finance/.test(sec)) kinds.add("finance");
    if (/Consumer goods|Food|Fashion|Sports/.test(sec)) kinds.add("goods");
    if (/Media|Entertainment/.test(sec)) kinds.add("media");
    if (/Health/.test(sec)) kinds.add("health");
    if (/Education/.test(sec)) kinds.add("education");
    if (/Technology/.test(sec)) kinds.add("software");
    if (/Automotive|Industrial/.test(sec)) kinds.add("hardware");
    if (/Travel/.test(sec)) kinds.add("market");
    if (!kinds.has("cause")) for (const [k, v] of Object.entries(KINDS)) if (v.s && v.s.test(intro)) kinds.add(k);
    if (kinds.has("crypto") || kinds.has("ai")) kinds.delete("software");
    if (kinds.has("shop")) kinds.delete("goods");
    if (kinds.has("service") && kinds.has("software") && /mobile|telecom/.test(intro)) kinds.delete("software");
    let customer = "consumer";
    if (kinds.has("cause")) customer = "public";
    else if (B2B.has(s.id) || /\b(businesses|for companies|advertisers|institutional investors|b2b|business contracts|finance teams|data teams|firms)\b/.test(intro)) customer = "business";
    else if (/\b(developers|programmers)\b/.test(intro) || s.id === "ethereum-2014") customer = "developer";
    return { kinds: [...kinds], customer };
  }

  function readQuery(product, audience) {
    const prod = String(product || "").toLowerCase();
    const text = (prod + " " + String(audience || "")).toLowerCase();
    // "A marketing agency for SaaS companies": what comes before "for" says what you are,
    // what comes after says who you sell to.
    const head = prod.split(/\b(for|to help|that helps|helping|aimed at|serving)\b/)[0];
    const tail = text.slice(head.length);
    const kinds = Object.entries(KINDS).filter(([, v]) => v.q.test(head)).map(([k]) => k);
    const side = Object.entries(KINDS).filter(([k, v]) => !kinds.includes(k) && ["health", "education", "finance", "media", "cause", "crypto", "goods", "shop"].includes(k) && v.q.test(tail)).map(([k]) => k);
    if (kinds.includes("pro") && !/\b(saas|software|app|platform|api)\b/.test(head)) for (const k of ["software", "service"]) { const i = kinds.indexOf(k); if (i >= 0) kinds.splice(i, 1); }
    if (kinds.includes("ai") || kinds.includes("crypto")) { const i = kinds.indexOf("software"); if (i >= 0 && kinds.length > 1) kinds.splice(i, 1); }
    let customer = null;
    if (DEV.test(tail) || DEV.test(head) && !kinds.includes("pro")) customer = "developer";
    else if (CREATOR.test(tail)) customer = "creator";
    else if (BIZ.test(tail) || BIZ.test(head) && !kinds.includes("goods") || kinds.includes("pro")) customer = "business";
    else if (kinds.includes("cause")) customer = "public";
    else if (kinds.length || side.length) customer = "consumer";
    const probs = PROBLEMS.filter((p) => p.q.test(text)).map((p) => p.id);
    for (const k of kinds.concat(side)) for (const p of KIND_PROBLEM[k] || []) if (!probs.includes(p)) probs.push(p);
    const main = kinds[0] || side[0];
    return { text, kinds, side, customer, problems: probs.slice(0, 3), problemLabel: (PROBLEMS.find((p) => p.id === probs[0]) || {}).label || "", label: main ? KINDS[main].label : "" };
  }

  let DF = null, TAGS = null, TAGGED = null;
  function prepare(S) {
    if (TAGGED === S) return;
    TAGGED = S;
    TAGS = S.map(tagStory);
    DF = {};
    S.forEach((s) => new Set(words(s.brandIntro + " " + s.context + " " + s.title)).forEach((w) => (DF[w] = (DF[w] || 0) + 1)));
  }

  function match(S, product, audience) {
    prepare(S);
    const Q = readQuery(product, audience);
    const tech = Q.kinds.some((k) => TECHKINDS.includes(k));
    const qw = [...new Set(words(Q.text).filter((w) => w.length > 2 && !STOP.has(w)))];
    const typeW = {};
    Q.problems.forEach((p, i) => {
      const P = PROBLEMS.find((x) => x.id === p);
      P.types.forEach((t, j) => (typeW[t] = Math.max(typeW[t] || 0, (3 - i) * (1 - j * 0.22))));
    });
    // When few stories come from a business like yours, the mechanism matters more than the industry.
    const alike = TAGS.filter((tg) => Q.kinds.concat(Q.side).some((x) => tg.kinds.includes(x))).length;
    const typeF = alike >= 4 ? 1.4 : 3;
    const scored = S.map((s, k) => {
      const tg = TAGS[k];
      const kindHit = Q.kinds.filter((x) => tg.kinds.includes(x)).length;
      const sideHit = Q.side.filter((x) => tg.kinds.includes(x)).length;
      const nearHit = !kindHit && Q.kinds.some((x) => (NEAR[x] || []).some((y) => tg.kinds.includes(y)));
      const custHit = Q.customer && tg.customer === Q.customer;
      let sc = 0;
      sc += kindHit ? 6 + 2 * (kindHit - 1) : 0;
      sc += sideHit ? 2.5 : 0;
      sc += nearHit ? 2 : 0;
      sc += custHit ? (Q.customer === "consumer" ? 1.5 : 3.5) : 0;
      sc += (typeW[s.type] || 0) * typeF;
      // shared words only break ties, and only on what the story is about (not on its AI/crypto tips)
      const doc = new Set(words(s.brandIntro + " " + s.context + " " + s.title));
      let wsc = 0;
      for (const w of qw) if (doc.has(w)) wsc += Math.log(1 + S.length / (1 + (DF[w] || 0))) * 0.5;
      sc += Math.min(wsc, 3);
      // fresh stories first, all else equal
      sc += s.year >= 2018 ? 1.6 : s.year >= 2005 ? 1 : s.year >= 1980 ? 0.3 : s.year >= 1900 ? -1 : -2;
      if (tg.kinds.includes("cause") && !Q.kinds.includes("cause")) sc -= 2;
      // a famous tech launch is not a match for a non-tech business just because it is famous
      if (!tech && Q.kinds.length && tg.kinds.some((x) => TECHKINDS.includes(x)) && !kindHit) sc -= 3;
      sc += Math.min(s.nsrc || 0, 6) * 0.1 + (s.status === "Verified" ? 0.3 : 0);
      return { s, sc, kindHit, custHit };
    }).sort((a, b) => b.sc - a.sc);

    const pick = [], types = new Set(), secs = {};
    for (const x of scored) {
      if (pick.length === 3) break;
      if (types.has(x.s.type)) continue;
      if ((secs[x.s.sector] || 0) >= 2) continue;
      pick.push(x); types.add(x.s.type); secs[x.s.sector] = (secs[x.s.sector] || 0) + 1;
    }
    const close = pick.filter((x) => x.kindHit && (x.custHit || !Q.customer)).length;
    const fit = !Q.kinds.length && !Q.customer ? "unknown" : close >= 2 ? "close" : close || pick.some((x) => x.kindHit || x.custHit) ? "partial" : "none";
    const buyers = BUYERS[Q.customer] || "customers";
    const why = (s) => (WHY[s.type] || "{brand} made people care before they bought.").replace("{b}", buyers).replace("{brand}", cleanBrand(s.brand));
    return {
      query: Q, fit,
      pick: pick.map((x) => ({ story: x.s, close: !!x.kindHit, transfer: why(x.s) })),
      pool: scored.slice(0, 14).map((x) => x.s).filter((s) => !pick.some((p) => p.story === s)).slice(0, 7),
    };
  }

  // One line per story for Claude: what kind of business it was and who it sold to.
  function storyKind(s) {
    const t = tagStory(s);
    const k = t.kinds.map((x) => KINDS[x].label).join(", ") || "other";
    return `${k}; sold to ${({ business: "businesses", consumer: "consumers", developer: "developers", public: "the public" })[t.customer]}`;
  }

  const api = { match, readQuery, tagStory, storyKind, KINDS };
  root.TCMatch = api;
})(typeof globalThis !== "undefined" ? globalThis : self);
