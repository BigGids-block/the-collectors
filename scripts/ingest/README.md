# Story ingestion

Resumable, source-grounded pipeline for The Collectors.

1. `python3 scripts/ingest/harvest.py` — discovers Wikipedia titles (product introductions by year, advertising categories, company lists, pre-1900 foundings) and fetches intro extracts. State lives in `data/ingest/`.
2. `python3 scripts/ingest/compose.py [target]` — writes grounded stories from those extracts into `data/stories.json`. Existing stories win on id or company+title. Drops pages without a year, a two-sentence extract, or a documented outcome. Never invents facts.

Re-run harvest any time; it skips titles and pages already stored. Then re-run compose. Ingest cache is not deployed.
