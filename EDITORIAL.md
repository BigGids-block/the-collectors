# The Collectors editorial standard

Adopted 8 December 2026. Applies to every story on readthecollectors.com, existing and new.

The Collectors collects brand stories, campaigns and marketing strategies that people can learn from.

**The ultimate test:** someone who has never heard of the brand should be able to read the story, understand what happened, understand why it mattered and walk away with something useful. They should never need to open another Google tab just to understand what they are reading.

## The rules

1. **Always introduce the brand.** Never assume readers know the company. Say what it does, where it operates, what product or service it is known for, and any background needed to understand the story. For a person, movement or organisation rather than a company, introduce them the same way.
2. **Explain the situation before telling the story.** What was the problem? What was happening in the market? What was the cultural or social situation? Don't jump straight into what the brand did.
3. **Explain unfamiliar names, events and terminology.** People, organisations, cultural events, festivals, products, industries and technical terms all get a short plain explanation the first time they appear. Example: in Kinh Do's Mid-Autumn Festival campaign, explain what the festival is, how people celebrate it, and why it mattered to the campaign.
4. **Tell the story in a logical sequence.** What was happening, what problem or opportunity the brand saw, what it did, how it executed the idea, what happened. No gaps that force the reader to work it out.
5. **Explain why it worked.** The marketing thinking, the audience insight, the emotional connection and the strategy, not just a description.
6. **End with what people can steal.** Practical lessons founders, marketers and business owners can apply to their own business. Focus on the underlying idea, not copying the campaign.

## Writing style

- Plain, natural English. Assume the reader knows nothing about the subject.
- No unnecessary jargon or corporate language. Don't overcomplicate simple ideas.
- Don't cut important context to make an article shorter.
- Make it interesting enough that people want to finish it, informative without sounding like a textbook.
- No filler or repeated explanations.

## Factual accuracy

- Research the original campaign and verify the important details before writing or rewriting.
- Never invent statistics, outcomes, quotes or campaign details.
- Separate **confirmed results** (independent sources, official data), **company-reported figures** (the brand, its agency or award entries) and **our interpretation**.
- Cite sources for factual claims.
- Where something cannot be verified, flag it rather than assume.

## Story structure

| # | Section | Field in `site/stories.json` |
|---|---------|------------------------------|
| 1 | Title: a headline that tells readers what the story is about | `title` |
| 2 | The brand: who they are and what they do | `brandIntro` |
| 3 | The context: what was happening before the campaign | `context` |
| 4 | The story: what the brand did and how it executed it | `story` |
| 5 | The outcome: what happened, with each figure labelled as confirmed or company-reported | `ev` |
| 6 | Why it worked: the strategic and psychological thinking | `why` |
| 7 | What you can steal: practical lessons, one per line | `steal` |

Other fields:

- `flags`: anything that could not be verified, in plain words. Shown on the story page under "What we couldn't verify". Leave empty when there is nothing to flag.
- `src`: list of `{t, u}` sources. Each `t` says what the source supports.
- `feel`, `belief`, `who`, `told`, `type`, `sector`, `conf`, `basis`, `status`: kept from the original archive format. `feel` is still shown under the headline; `belief` and `who` should be reflected in "Why it worked".
- `std`: set to `"2026-12"` once a story meets this standard.

Paragraphs inside a field are separated by `\n`. In `steal`, each lesson is its own line and starts with a short bold-free lead phrase followed by a colon, e.g. `Find the hidden ritual: ...`.

## The visual summary

Every story opens with a visual summary, so a reader who only skims still gets the story. It lives in `site/visuals.json`, one line per story, keyed by the story's `id`:

- `from` / `to`: the belief before, and the belief the story sold. Under 46 characters each, in words a person would say.
- `beats`: exactly three short sentences: the problem, the move, the result. Be honest when the result was mixed or a failure.
- `x`: one or two exhibits. Pick the one that fits the evidence:
  - `bars`: values on the same scale, `[label, number, text shown]`. The last bar is highlighted, so put the one the story is about last.
  - `up`: one percentage change, `v`. `share`: one percentage of a whole, `v`.
  - `time`: dated events, `[date, event]`. `nums`: standalone figures, `[figure, what it is]`.
  - `quote`: words from the story, exactly as written there.
- `by`: who the figure comes from. Say "Company figure" or "Agency figure" when it is one.

Every number must already be in the story's text. No figures worth showing? Use a quote or a timeline. Run `npm run check` inside `site/` before publishing: it fails on any number or quote the story doesn't contain. A story with no entry yet shows only the belief it sold.

## Checklist before a story goes live

- [ ] Could a stranger to this brand, country and industry follow every sentence?
- [ ] Every person, event, festival, product and term explained on first mention?
- [ ] Context comes before the campaign?
- [ ] Every number has a source and a label (confirmed / company-reported)?
- [ ] No invented quotes, figures or details; unverifiable points are in `flags`?
- [ ] "Why it worked" explains the thinking, not just the events?
- [ ] At least two practical lessons in "What you can steal"?
- [ ] Visual summary added to `site/visuals.json`, and `npm run check` passes?

## Adding new stories

Write each one as a complete JSON object, one per line, in `editorial/new-stories/<date>.jsonl`, then run `python3 scripts/editorial/add.py`. It puts new stories first within their year. The site treats the newest year in the archive and the year before it as "Fresh", so nothing else needs changing.

## The proof grade

Every story needs one line in `editorial/proof/grades-*.txt`, then `python3 scripts/editorial/proof.py` (it checks
the lines and writes `site/proof.json`). The map, the cards, the story page, Research and the MCP server all read it.

`id|grade|who recorded it|safe to say|don't claim|outcome|tags`

- Grade: 4 on the record (public records, elections, independent studies), 3 seen from outside (press, researchers,
  outside data), 2 their own numbers (brand, agency, award entry), 1 no measured result.
- Safe to say: one sentence a reader can repeat, with whose number it is. Don't claim: the tempting overstatement.
- Outcome: `$` sales, users or money; `b` behaviour or opinion; `v` attention only; `0` nothing measured.
- Tags: `c` next to no paid media, `e` names an enemy, `w` says something unflattering about itself, `p` the public
  takes part, `a` an act or object rather than an advert, `n` product barely mentioned, `r` takes on a rival by name.

Each line in a story's `steal` field becomes a card in Explore, so write it as `Short name: the lesson.`
