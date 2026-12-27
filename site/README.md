# readthecollectors.com

The static site (index.html + stories.json + images) and the AI Strategist, hosted on
Cloudflare Workers with static assets.

- `npm run build` copies the site into `dist/` and builds `lib/library.generated.mjs`
  (the story library the Strategist reads) from `stories.json`.
- `worker.js` serves `dist/` and answers `POST /api/strategist`.
- `lib/accounts.mjs` is login (Google only) and saved stories, kept in the D1 database `DB`.
  Reading never needs an account. It needs `GOOGLE_CLIENT_ID` in `wrangler.jsonc`, from a Google
  "Web application" client whose redirect URI is `https://readthecollectors.com/auth/callback`.
- Cloudflare builds this folder (root directory `site`) on every push to the production
  branch set in Settings > Build > Branch control.
- Secret `ANTHROPIC_API_KEY` (Settings > Variables and Secrets) turns on the Claude-written
  angles. Without it the Strategist page uses its built-in keyword matcher.
