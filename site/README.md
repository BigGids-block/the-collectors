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
- The page is `index.html`, `look.css`, `look.js` (home, wall, stories, cards, research), `pages.js` (strategist,
  templates, sources, proof, connect, saved, submit, about), `reports.js` and `join.js` (the email ask).
- After changing `stories.json`, `proof.json` or a picture, run `python3 scripts/look/build.py` and
  `node scripts/look/sources.mjs` from the repo root. They rewrite `data.js`, `moves.json`, `lib.json`, `s/`,
  `sources.json` and `templates.json`.
- Picture sizes: every picture is in `img/` (up to 3840 wide), `img/l`, `img/m` and `img/s` as webp, and the browser picks one. Make them from a
  large master with `python3 scripts/look/images.py folder-of-masters`, then run `build.py`. Start from the largest original there is: a YouTube
  still is 1280 wide at most, which is too small for a full-width picture on a Mac, so it has to be enlarged first (`scripts/look/enlarged.txt`
  lists those). Better still is a real full HD frame of the video (1920 wide), which is what the biggest home pictures start from. `img/hero` holds the
  founder stills shown before each clip plays: 3840 wide, black and white, each a frame of its own clip.
- Pictures: `scripts/look/pictures.txt` lists every picture taken from the web with its source and owner.
  To take one down, delete its line and run `build.py`: the story goes back to words and colour.
- `OLD` in `look.js` sends links from the previous site (`#browse`, `#steal`, `#era-...`) to the matching new page.
