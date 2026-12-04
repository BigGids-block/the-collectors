# The Collectors — reference library

Everything Gids pastes into a session lands here. This file is the index; the
rules below say where each kind of resource goes and what has to be true before
it is filed.

Goal: the best storytelling library ever built. That is won on two fronts —
**what the archive knows** (stories, sourced) and **how it presents them**
(sites worth stealing from). One folder each.

---

## Where a pasted resource goes

| You paste | It becomes | Folder |
|---|---|---|
| A website / app URL to learn from | A style teardown | `refs/sites/<slug>.md` |
| An article, paper, archive page, ad, speech, book extract | A source digest | `refs/sources/<slug>.md` |
| A story that clears the bar | A verified entry | `research-inbox/head-of-research.jsonl` |
| A rule, taste call, or "always do X" | A line in this file | below, under House rules |

A resource is never filed in two places. A source digest that produces a story
entry links to it; the entry links back.

---

## Rules that do not bend

These come from the project brief and apply to every item added here.

1. **Sources are https links, opened and checked.** Never invent a quote, a
   number, or a source. If a page will not open, it is not a source.
2. **Quality over quantity.** If there is no real telling and no real buy-in
   evidence, skip it and say why. A skip with a reason is a result, not a
   failure — record it in the digest.
3. **A story is what the brand TOLD the public**, not how it was founded. Every
   candidate passes all five tests in `research-inbox/FORMAT.md`: Mac, Pointing,
   Feeling, Delete-the-timeline, Nike.
4. **Numbers only where a source gives them.** A widely-repeated figure that is
   absent from the primary paper does not go in. Prefer a sourced qualitative
   account over a famous number nobody can trace.
5. **Figures are shown inside their own sentence**, never as a standalone stat.
   Apple's result opens with "$2 billion in losses" — alone it reads as failure.
6. **Logos**: a real mark from Wikidata/Commons, or the monogram fallback.
   Never a wrong logo. See `src/lib/logos.ts`, `scripts/ingest/logos.py`.
7. **Legacy stories stay hidden.** `SHOW_LEGACY=0`. Do not change it.
8. **Never commit secrets or .env files.** `.env.example` holds names only.

---

## Site teardowns — `refs/sites/`

One file per site, named `<slug>.md`, in the format of `refs/miranda-style.md`:
a one-line thesis, then colours with roles, typography with real measurements,
layout, components, motion. Then two sections that matter more than the rest:

- **Steal this** — the specific, transferable moves.
- **Don't steal this** — what belongs to that site's content and would break ours.

Capture screenshots at desktop and 390px into `refs/sites/shots/<slug>-*.png`
so a later session can see what the words describe.

Judge a site on what it does with *its own* content, then ask what the
equivalent is for a story archive. fontinlogo's lesson was not "use white
cards" — it was "the specimen is the hero, the text is a thin strip."

### Filed

| Site | File | Thesis | Status |
|---|---|---|---|
| fontinlogo.com | `refs/sites/fontinlogo.md` | Specimen-first cards; the artefact is the hero | current design base |
| handsomefrank.com | `refs/sites/handsome-frank.md` | Curator's atelier; museum-label restraint | candidate — closest structural match |
| intercom.com | `refs/sites/intercom.md` | Logos are typography, not artwork | adopted — the card grid |
| Dribbble 11012652 | `refs/sites/timed-cards-opening.md` | Dark cinematic hero, nav on the image, carousel inside it | adopted — the home page |
| oddritualgolf.com | `refs/sites/odd-ritual.md` | Heritage in the imagery, modern in the chrome | candidate — premium vintage |
| Miranda (broadsheet) | `refs/miranda-style.md` | Warm parchment, woodblock display type | retired — previous design |

---

## Source digests — `refs/sources/`

One file per source, named `<slug>.md`:

```
# <Title>
url: https://...
accessed: YYYY-MM-DD
kind: article | paper | archive | ad | speech | book | report
about: <brand / movement>

## What it actually says
Close paraphrase or short quote. No embellishment.

## The telling it points to
The named campaign/ad/speech/text and its year, or "none — this is history".

## Evidence of buy-in
Figures with the sentence they sit in, or the qualitative account. Mark any
figure that is repeated elsewhere but absent here.

## Verdict
filed -> <story id>  |  skipped -> <which test it failed, in one line>
```

### Filed

| Source | About | Verdict |
|---|---|---|
| [Moonb, Brand Story Examples](refs/sources/moonb-brand-story-examples.md) | Nike, Patagonia, Dove, Airbnb, Ben & Jerry's, Jaguar | skipped as source; yielded 2 upgrades, both filed (`nike-1988`, `dove-2013`) |

---

## House rules

Taste calls Gids has made, so they are not re-litigated each session.

- The archive is named **The Collectors**, and the name leads the homepage. It
  is not a small wordmark in a header.
- Design base is **fontinlogo**: light, white surfaces, pill tags, Inter, one
  orange accent. The broadsheet/parchment conceit is retired.
- Cards lead with the **brand mark**, large. Text is a tight strip beneath.
- The named campaign inside "Told in" is picked out in the accent colour.
- Prefer concrete, sourced data on the surface over prose about the data.

---

## How to add to this library

Paste the resource. Expect it to be read, not skimmed: pages get opened,
figures get checked against the primary source, and a teardown gets written
from what is actually on screen rather than from memory. Then it is filed in
the right folder, indexed above, and the verdict is reported — including the
skips and the reason for each.
