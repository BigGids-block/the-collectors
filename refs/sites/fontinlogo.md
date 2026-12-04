# fontinlogo.com — Style Reference
> The specimen is the hero. Everything else is a thin label strip.

url: https://www.fontinlogo.com/
accessed: 2026-12-04
role: current design base for The Collectors

Measurements below were read off the live page with `getComputedStyle`, not
estimated from screenshots. Counts in brackets are how many rendered elements
carried that value, so the dominant token is obvious.

## The one idea

A card is a display case. The artefact — a movie poster, the Adidas wordmark,
the Adobe logo — fills roughly **80% of the card's height**. The text under it
is two short lines and an arrow. The site never explains a specimen when it can
show it.

For a story archive the artefact is the **brand mark**, and the equivalent
discipline is: show the mark big, keep the words to a strip.

## Colors — Tailwind Zinc, essentially

| Value | Role | Uses |
|---|---|---|
| `#09090b` | Text, and the fill of primary buttons | 1081 text / 82 bg |
| `#ffffff` | Card and surface background | 157 |
| `#f4f4f5` | Page background behind the cards | 59 |
| `#a1a1aa` | Muted text — the quiet second line | 191 |
| `#52525b` | Secondary body text | 136 |
| `#e4e4e7` | Every border. One weight, one colour | 74 |
| `#f59e0b` | The single accent (amber), used sparingly | 22 |

**No shadows anywhere.** Every card returns `box-shadow: none`. Depth is border
and background contrast only.

## Typography — Geist, and remarkably light

- **Family:** Geist [1708 elements]. Poppins appears in marketing blocks [77].
  Display faces (Orbitron, Cinzel, Anton) only ever render *specimen* text.
- **Weights:** 400 [1588], 500 [273], 600 [4]. There is effectively **no bold**.
  Hierarchy comes from size and colour, not weight.
- **Sizes:** 15px is the workhorse [1220], then 14 [255], 13 [211], 18 [68],
  11 [53]. Display headline 30.4px / 44px.

## Geometry

- **Radius:** full pill [142] for tags and buttons, then 18px [129] for cards,
  14px [48], 10px [41], 22px [36].
- **Card:** 190 x 355px, `border-radius: 18px`, `border: 1px solid #e4e4e7`,
  no shadow, **image occupies 0.80 of card height**.
- **Borders:** a single 1px #e4e4e7 everywhere. No double rules, no dividers
  inside cards.

## Steal this

- **Specimen at ~80% of card height.** This is the whole look. A smaller image
  with more text is a different site wearing the same colours.
- **Pill tags over the specimen, top-left**, for the category.
- **A circular arrow bottom-right** as the "go" affordance, filling on hover.
- **One accent, used almost nowhere.** 22 elements out of thousands.
- **Kill shadows.** Border + background does the separation.
- **Stop at weight 500.** Size and colour carry hierarchy.
- Two-tone headline: the subject in black, the qualifier in the accent.

## Don't steal this

- **The text budget.** A font name is two words; a story headline is a
  sentence with sourced evidence under it. Copying their 2-line strip exactly
  would throw away the data that makes this archive worth visiting. Take the
  *proportion* (specimen dominant), not the word count.
- Marketing furniture — the partner banner, the "30k+ active users" avatar row,
  the "Join for free" CTA. The Collectors has nothing to sign up for.
- Poppins. It is used for promo blocks, not the product surface.

## Where our build diverges, deliberately or not

| Token | fontinlogo | The Collectors | Note |
|---|---|---|---|
| Font | Geist 400/500 | Inter, up to 700 | heavier than the reference |
| Accent | `#f59e0b` amber | `#e8521f` orange-red | ours is hotter |
| Card radius | 18px | 18px | matches |
| Border | `#e4e4e7` | `#e7e7ec` | effectively matches |
| Shadow | none | hover shadow | we add depth they refuse |
| Specimen share | 0.80 | ~0.5 (4:3 + text strip) | **the biggest remaining gap** |

Unresolved: whether to close the specimen-share gap. Going to 0.80 means
cutting the evidence line from the card, which fights the "more concrete data"
goal. Worth a deliberate decision rather than drift.

## Shots

`refs/sites/shots/fontinlogo-hero.jpg`, `refs/sites/shots/fontinlogo-cards.jpg`
