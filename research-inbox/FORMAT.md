# Research inbox format (The Collectors)

Write entries as one JSON Lines file per researcher: research-inbox/<your-name>.jsonl (one JSON object per line). Append only.

A STORY is the narrative a brand or movement told the public: a belief, identity, or feeling people accepted, which made them buy the product, join the community, or give the thing value. It is NOT how the brand came to be, a founder biography, a product spec, or a company timeline.

The test is the buyer's experience. When someone buys a Mac, they are not buying Steve Jobs's founding history. They are buying the story they were told, and the feeling it created: if you want to change the world, you need a Mac. That story was Think Different, which told the stories of past heroes. Nike's "Just Do It" is a story of grit; Nike sells shoes, but what people buy is belief. Model entries: Apple 1984 / Think Different, Nike Just Do It, Bitcoin as rebellion against big money, BAYC, CryptoPunks, Sign, Pudgy.

Litmus tests (all must pass, or do not file the entry):
- Mac test: if the buyer is pictured reading a founder biography, you have the wrong story. If they are pictured believing something about themselves because of a campaign, ad, speech, slogan, manifesto, or whitepaper framing, you may have the right one.
- Pointing test: name the exact public moment the story was told (campaign, ad, speech, text) and its year. If you can only point to a founding year, you do not have an entry yet.
- Feeling test: name the identity or feeling the buyer walked away with in one sentence ("I am the kind of person who…" / "I felt…"). If you cannot, you are still describing events.
- Delete-the-timeline test: strip founding dates, offices, and the founder's childhood. If the belief disappears, the entry was a history.
- Nike test: if the entry could be rewritten as a product comparison, reject it.

Read the full brief, with worked examples, at /workspace/story-archive/refs/gids-story-definition.md.

Fields (all required unless marked optional):
{
  "company": "Nike",
  "year": 1988,
  "told_in": "the Just Do It campaign (Wieden+Kennedy), 1988",
  "sector": "consumer-goods|auto|food-drink|tech|finance|media|entertainment|sports|fashion|fintech-crypto|retail|travel|industrial|health|education|nonprofit-political",
  "story_type": "e.g. Underdog, Rebellion/enemy, Belonging/tribe, Scarcity, Before and after, Demystify the complex, Community lore, Curiosity gap, Identity",
  "headline": "the belief in plain words, max 110 chars (e.g. Nike's Just Do It is a story of grit, not a slogan)",
  "what_happened": "3-5 sentences: the story told to customers, in the brand's own public message. Quote or closely paraphrase the campaign, ad, speech, or manifesto. This is not a plot of how the company started.",
  "belief_sold": "1-2 sentences: the belief or identity people accepted",
  "feeling": "1 sentence: the feeling or identity the buyer walked away with",
  "who_it_was_for": "1 sentence: the tribe or hero the story spoke to and for, not a demographic segment",
  "result": "evidence that people bought in (acted, joined, paid, spread the story). A sourced figure only if one exists; otherwise a sourced qualitative account. Funding rounds and valuations are not the default.",
  "why_it_worked": "2-3 sentences: which tribe it spoke for, what feeling it created, why it was simple enough to spread, and why that telling fit that moment. Not 'because the product was good'.",
  "steal_this": "a fill-in-the-blank template that steals the telling (how to sell a belief), not a founding tactic",
  "sources": [{"url": "https://...", "what_it_supports": "claim", "accessed": "2026-12-03"}],
  "confidence": "high|medium",
  "notes": "optional: caveats"
}

Year is the year of that public telling, never the company's founding year unless those are genuinely the same public moment (the 1984 Macintosh launch can be; "founded in 1976" cannot).

Reject, or rewrite, if the draft is mainly: founding history (garage, incorporation, "two students met"); founder biography; product specs; company timelines (funding, reorgs, roadmaps); an event chronicle with no belief or feeling; a slogan with no story behind it; empty or invented proof. "Founder origin" is allowed only when the origin myth was itself the customer-facing campaign, and you write the myth as customers heard it, not as a Wikipedia timeline.

Rules: every factual claim and figure must be supported by a source URL you actually opened. No invented quotes or numbers. Prefer primary sources (the campaign itself, company, archive, press, books, filings) over Wikipedia; Wikipedia only as a pointer. Mix regions (include Africa, Asia, LatAm, Europe, US). Quality over count. Do not repeat these already in the library: see research-inbox/EXISTING.txt.

If an earlier line you filed is a founding history, append a rewritten line with "supersedes": "<company>|<old headline>" once you can point to the real public telling. If you cannot find that telling, leave the old line and say so in a note to Software Engineer; do not invent a campaign.
