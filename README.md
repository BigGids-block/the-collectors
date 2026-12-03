# The Collectors

A searchable archive of stories that brands and movements **told the public**, and that people accepted — the belief or feeling that made them buy, join, or give something value.

This is not a company-history encyclopedia. A story here names the campaign, ad, speech or text where it was told, the year, the feeling it gave people, and sourced proof that people bought in. Examples include Apple’s Think Different, Nike’s Dream Crazy, Bitcoin’s 2009 P2P Foundation announcement, and Got Milk?.

Live site: [the-collectors-big-gids-projects.vercel.app](https://the-collectors-big-gids-projects.vercel.app) (also [retold-chi.vercel.app](https://retold-chi.vercel.app)).

## Run locally

```bash
npm install
cp .env.example .env.local
# Optionally set ADMIN_SECRET in .env.local to lock /admin off localhost.
npm run dev          # http://localhost:3000
npm test
npm run build
```

To hide older history-style entries (stories with no `told_in` and `feeling`), build and run with `SHOW_LEGACY=0` — the same flag used in production:

```bash
SHOW_LEGACY=0 npm run build
SHOW_LEGACY=0 npm start
```

Unset `SHOW_LEGACY`, or set it to anything other than `0`, to show those older entries again.

## What’s in the repo

- `src/` — Next.js app (App Router).
- `data/stories.json` — the archive (published new-standard stories, hidden legacy entries, and unpublished drafts).
- `data/logos.json` and `public/logos/` — brand marks and emblems shown on cards and story pages.
- `research-inbox/` — JSONL lines from researchers (`head-of-research.jsonl`, `trend-scout.jsonl`), plus `FORMAT.md`.
- `refs/` — the story definition and research brief.
- `scripts/ingest/import_research.py` — the importer.

## How the importer works

Researchers append one JSON object per line to the inbox files. Then:

```bash
python3 scripts/ingest/import_research.py
```

The importer is resumable. It accepts https sources only, dedupes on company and headline, and can replace an older published entry when a new line sets `supersedes`. A few known bad rows are skipped (for example Head of Research line 185, a duplicate of the existing Apple 1984 seed). Progress is stored in `data/research-import-progress.json`, which is not committed.

New stories should include `told_in` (the named telling and its year) and `feeling` (one sentence). Those fields are what the live site uses when `SHOW_LEGACY=0`.

## Admin

`/admin` is open on localhost. Anywhere else it needs `ADMIN_SECRET` in the environment; if that is not set, the page is switched off. The Submit form cannot save on Vercel until a database is added — the public site is read-only for submissions.
