# readthecollectors.com

The static site (index.html + stories.json + images) and the AI Strategist, hosted on
Cloudflare Workers with static assets.

- `npm run build` copies the site into `dist/` and builds `lib/library.generated.mjs`
  (the story library the Strategist reads) from `stories.json`.
- `worker.js` serves `dist/` and answers `POST /api/strategist`.
- Cloudflare builds this folder (root directory `site`) on every push to the production
  branch set in Settings > Build > Branch control.
- Secret `ANTHROPIC_API_KEY` (Settings > Variables and Secrets) turns on the Claude-written
  angles. Without it the Strategist page uses its built-in keyword matcher.
- `explore.js` and `explore.css` hold Explore (map and cards), Sources, How we grade, Research, Connect and Pass.
  `index.html` hands them the loaded library through `TCX.init()`. Every count is worked out from `stories.json`
  and `proof.json`, so nothing needs updating by hand when a story is added.
- The Pass page takes no payment. Its form joins the newsletter list.
