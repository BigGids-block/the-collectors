# oddritualgolf.com — Style Reference
> Heritage sold without a single nostalgic cliché. Sharp, quiet, one electric accent.

url: https://oddritualgolf.com/
accessed: 2026-12-04
found via: landdding.com, tagged "A Modern Expression of Heritage"
role: candidate reference for a premium vintage direction

Measured off the live page with `getComputedStyle`. Counts in brackets are
rendered elements carrying that value.

## The one idea

The site sells heritage, and it does it with **almost no vintage styling at
all**. The warmth comes entirely from one full-bleed photograph — a figure in
a chair, hidden behind an open newspaper, headline set in a serif: "The
traditions that shape us." The chrome around it is modern, sharp and silent.

That is the lesson worth stealing: **put the age in the content, keep the
interface contemporary.** A parchment background and a woodblock typeface say
"old website". A photograph of someone reading a newspaper says "old world",
while the site still feels built this year.

## Colors

| Value | Role | Uses |
|---|---|---|
| `#000000` | Text, nearly everything | 1285 |
| `#ffffff` | Surfaces | 376 bg 86 |
| `#f4f4f4` | The only secondary surface | 85 |
| `#818181` | Muted text, the single grey | 94 |
| `#050fff` | Electric blue — the one accent | 46 text / 22 bg |

No cream. No parchment. A heritage brand on plain white with an almost violent
blue, used sparingly.

## Typography — two voices

- **PP Neue Montreal Variable** [1801] carries the entire interface.
- **Instrument Serif** [7] appears seven times. Display only.

That ratio is the point. The serif is a guest, not the host.

- **Sizes:** 16px workhorse [1384], 14px [418], then display at 28–30px.
- **Weights:** 400 [1398] and 600 [413]. Nothing heavier in the chrome.

## Geometry

- **Radius: 2px, and nothing else** [80]. Sharp corners throughout.
  Compare MindMarket's 50px pill radii, which read playful rather than premium.

## Motion — restrained to the point of invisibility

Every transition on the page is short and quiet:

- `color 0.1s ease-out` on nav links
- `opacity 0.3s ease-out` on buttons
- `transform 0.3s ease-out` on the nav

**There is no hero carousel and no looping animation.** The one piece of
"motion design" is a black loading curtain before the reveal, which is what
creates the sense of arriving somewhere.

## Steal this

- **Heritage in the imagery, modern in the chrome.** The single most useful
  move here.
- **A loading curtain, then a reveal.** This is the "moment someone opens it"
  feeling, and it costs one element, not a carousel.
- **Two typefaces at a brutal ratio** — a grotesque for everything, a serif
  used a handful of times for display.
- **2px radius.** Sharp reads expensive; soft reads friendly.
- **One accent at full saturation**, used rarely.
- **Transitions of 0.1–0.3s ease-out.** Premium is quiet.

## Don't steal this

- The persistent newsletter modal over the hero. It blocks the thing the site
  is selling and could not be dismissed with Escape.
- The electric blue specifically — it belongs to a golf brand, not to an
  archive of brand stories.
