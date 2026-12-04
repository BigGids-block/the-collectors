# intercom.com — Style Reference
> Logos are typography, not artwork. The words lead; imagery is punctuation.

url: https://www.intercom.com/
accessed: 2026-12-04
found via: styles.refero.design
role: model for the archive index — the card grid

**Provenance:** these are Refero's published figures, not measurements I took.
The live site was blocked from this session's browser, so unlike
`fontinlogo.md` and `odd-ritual.md` nothing here was verified against real
CSS. Refero also states its own measurements are "normalized" and roles
"interpreted". Treat every number as a claim. Two of its rules contradict
themselves, noted below.

## Why this one

The archive's grid had a problem the other references could not solve. We had
made the brand mark a hero image in a 4:3 box, which is fontinlogo's model —
but fontinlogo's specimens are **movie posters that fill the frame**. A brand
mark is a small shape with transparent padding, so it left dead white space,
and the 19% of entries with only a monogram fallback rendered as enormous grey
letters in an empty box.

Intercom is the only reference of the four examined that states a rule for
exactly this:

- **"Render all third-party customer logos in grayscale (#b8b8b8 or #888888)"**
- **"Never render customer logos in their native brand colors"**
- Its logo grid places them at **16px**, described as "a quiet social-proof
  band rather than a visual centerpiece"

At 16–18px in grey, a logo reads as a typographic marker. A two-letter
monogram at the same size and colour then looks like part of the system rather
than a missing image. The 19% stops being a defect.

Refero summarises the density as **text-dominant, with imagery as punctuation
and atmosphere, not the hero** — which is what an archive of sentences needs.

## Colors

| Value | Role |
|---|---|
| `#faf9f6` | Canvas cream — page background |
| `#ffffff` | Cards |
| `#f1eee9` | Linen — sectioned blocks, alternating bands |
| `#dedbd6` | Hairline — borders, dividers, nav separators |
| `#111111` | Ink — primary text and headings |
| `#414141` / `#585858` | Secondary / tertiary text |
| `#888888`, `#b8b8b8` | Muted labels; **and the logo greys** |
| `#0007cb` | Electric violet, once or twice per screen, never a button fill |

## Typography

- **Saans** at weights **300 and 400**. Display and headings at 300 — Refero
  calls the whisper-weight "the brand's most recognizable choice". Body at 400.
- **SaansMono** at 12px with **1.2px letter-spacing** for every tag, label and
  piece of micro-copy. This is the metadata system.
- A serif (Serrif, 300/16px) as an editorial counterpoint in pull quotes only.
- Index-relevant steps: heading-sm 24px/1.4/-0.48px, body 16px/1.5/-0.16px,
  body-sm 14px/1.4, caption 12px/1.4/+1.2px.

## Geometry

- **4px radius on everything** — "no 8px, no 12px, no 9999px pills".
- **No shadows anywhere.**
- Base unit 4px, max width 1200px, card padding 24–32px.

## Steal this

- **Logos at 16–18px in grey, inline with the text.** The whole reason this
  file exists.
- **Monograms at the same size and grey** so the fallback is invisible.
- **A mono micro-label system** at 12px with positive tracking for "Told in",
  sector and source counts.
- **Headline at 24px weight 300**, not bold — quiet enough to sit in a dense
  grid without shouting.
- **4px radius, no shadow.** Flat rows read as paper rather than product tiles.

## Don't steal this

- The 80px display sizes and 64–96px section gaps. They belong on a marketing
  page, not an index.
- **"Never add a hard divider line between sections."** A dense grid of 178
  entries needs row separation. Getclockwise's rule is the better one here:
  *"Use #d6d6d6 hairline dividers (1px) between repeated items"*. We follow
  Clockwise on separation and Intercom on everything else.
- The violet. We have an accent already.

## Contradictions in the source, for the record

- It says never promote Carbon `#000000` to the primary CTA colour, and also
  to use it for filled primary buttons.
- It says never set body copy below 14px, then specifies 12px mono captions.
