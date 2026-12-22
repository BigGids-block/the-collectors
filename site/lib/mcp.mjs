// The Collectors MCP server: lets a founder's own Claude or ChatGPT search the library,
// open full stories with their sources, and follow the Strategist method.
// Served by the Worker at /mcp (site/worker.js). No sign-in, read-only, no Claude API calls:
// the visitor's own AI does the reasoning, so this costs nothing per question.
import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import * as z from "zod";
import "../match.js"; // sets globalThis.TCMatch (the same matcher the Strategist page uses)
import STORIES from "./stories.generated.mjs";

const SITE = "https://readthecollectors.com";
const M = globalThis.TCMatch;
const BY = new Map(STORIES.map((s) => [s.id, s]));
const url = (s) => `${SITE}/#story-${s.id}`;
const clean = (b) => String(b || "").replace(/\s*\(.*\)/, "").trim();
const cut = (t, n) => {
  t = String(t || "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t;
};
const lines = (t) => String(t || "").split("\n").map((x) => x.trim()).filter(Boolean);

const MOVE = {
  "Identity": "Sell who they become",
  "Rebellion/enemy": "Pick a common enemy",
  "Belonging/tribe": "Give them a tribe to join",
  "Community lore": "Build lore your users retell",
  "Underdog": "Be the underdog, out loud",
  "Demystify the complex": "Make the complex obvious",
  "Before and after": "Show the before and after",
  "Curiosity gap": "Open a curiosity gap",
  "Hope/optimism": "Sell the hopeful future",
  "Fear/protection": "Protect them from a real fear",
  "Vision/mission": "Recruit them into a mission",
};
const MECHANISMS = Object.keys(MOVE);

const INSTRUCTIONS = `The Collectors (${SITE}) is a library of ${STORIES.length} real, sourced brand stories that made people buy, join or believe, from 1520 to 2026, each with what happened, why it worked, and the move to steal.

Use it when someone wants marketing, launch, positioning or storytelling ideas for what they are building.
1. Call get_strategist_method once, and follow it.
2. Call find_stories with their business, who pays, and the problem. It matches on business model, customer and persuasion problem, and says plainly when the library has nothing close.
3. Call get_story on the stories you will use before you rely on them: it has the full account, what is confirmed versus company-reported, and the sources.
4. Link every story you use. Never invent a story, figure or quote.
5. If the library had nothing close, say so ("by analogy") and call report_gap so the gap gets filled.`;

const METHOD = `THE COLLECTORS STRATEGIST METHOD

Great products don't sell themselves; stories do. The job is to find a mechanism that already made people care, and adapt it to this founder. Steal the move, not the costume.

1. Diagnose first (two or three lines, before any story):
   - What kind of business is it (agency, SaaS, consumer brand, marketplace, protocol, local shop...)?
   - Who pays, and who uses it, if they're different?
   - What must people believe before they buy? Name the hardest objection: trust, standing out in a crowded market, understanding something new, switching from an incumbent, joining a community, or backing a bigger idea.
   If you don't know something, ask one short question or write it as a [bracketed blank]. Don't guess.

2. Find stories: call find_stories with the business, the customer and the problem. Read its "fit" honestly:
   - close: the story comes from a similar business or customer.
   - transfer: only the mechanism carries over. Say "by analogy" to the founder.
   Prefer recent stories when two fit equally. Never pick a story because it shares a word with the brief, or because it is famous.

3. Open each story you'll use with get_story. Use only its facts. Keep its labels: confirmed, company-reported, or interpretation. Read its "flags" before quoting any number.

4. Give three angles, each with a different mechanism:
   - Mechanism: a short name for the move, 3 to 7 words, no brand names.
   - The story: what happened, in two sentences, with its link.
   - Why it fits: close or by analogy, and why, in one or two sentences.
   - The move: the concrete step for this founder's product, under 60 words.
   - Launch headline: under 14 words.
   - First post: 50 to 90 words for X or LinkedIn, plain human voice, no hashtags, no emojis.
   - What to measure in the first week.

5. Close with one recommendation: which angle to launch first, why, and a seven-day test plan.

6. If nothing in the library fits well, say so plainly, then call report_gap with what was missing.

Mechanisms in the library: ${MECHANISMS.map((m) => `${m} (${MOVE[m]})`).join("; ")}.`;

const text = (t) => ({ content: [{ type: "text", text: t }] });
const ro = { readOnlyHint: true, openWorldHint: false, idempotentHint: true };

function summary(s, transfer) {
  return [
    `[${s.id}] ${clean(s.brand)}, ${s.year} · ${s.type} (${MOVE[s.type] || s.type}) · ${s.sector}`,
    `  What it was: ${cut(s.brandIntro, 220)}`,
    `  The story: ${cut(s.title, 200)}`,
    transfer ? `  Why it transfers: ${transfer}` : "",
    `  Why it worked: ${cut(s.why, 240)}`,
    `  The move: ${cut(lines(s.steal)[0], 200)}`,
    `  Status: ${s.status || "unknown"} · ${s.nsrc || 0} sources · ${url(s)}`,
  ].filter(Boolean).join("\n");
}

function findStories({ business, customer, problem, mechanism, limit }) {
  const r = M.match(STORIES, customer ? `${business} for ${customer}` : business, problem || "");
  let picks = r.pick.map((p) => ({ s: p.story, close: p.close, transfer: p.transfer })).concat(r.pool.map((s) => ({ s, close: false, transfer: "" })));
  if (mechanism) {
    const want = MECHANISMS.find((m) => m.toLowerCase() === mechanism.toLowerCase()) || mechanism;
    const more = M.match(STORIES.filter((s) => s.type === want), business, [customer, problem].filter(Boolean).join(" "));
    picks = more.pick.map((p) => ({ s: p.story, close: p.close, transfer: p.transfer })).concat(more.pool.map((s) => ({ s, close: false, transfer: "" })));
  }
  picks = picks.slice(0, Math.min(Math.max(limit || 6, 1), 10));
  const who = { business: "businesses or professionals", consumer: "consumers", developer: "developers", creator: "creators", public: "the public" }[r.query.customer];
  const head = [
    `Reading the brief as: ${r.query.label || "unclear kind of business"}${who ? `, selling to ${who}` : ""}${r.query.problemLabel ? `. Main job: ${r.query.problemLabel}` : ""}.`,
    r.fit === "close"
      ? "Fit: close. Stories from similar businesses exist; the first ones below are the best matches."
      : r.fit === "unknown"
        ? "Fit: unclear. The brief didn't say what kind of business this is. Ask the founder what it is and who pays, then search again."
        : "Fit: no close match. The library has no story from a business quite like this. The stories below are picked because their mechanism transfers. Tell the founder this is by analogy, and call report_gap.",
  ];
  return text(head.join("\n") + "\n\n" + picks.map((p) => summary(p.s, p.transfer) + (p.close ? "\n  Fit: close" : "\n  Fit: transfer (by analogy)")).join("\n\n") + "\n\nNext: open the stories you'll use with get_story, then follow get_strategist_method.");
}

function getStory({ id }) {
  const s = BY.get(String(id || "").trim().replace(/^\[|\]$/g, ""));
  if (!s) {
    const near = STORIES.filter((x) => x.id.includes(String(id).toLowerCase().split(/[^a-z0-9]+/)[0] || "~")).slice(0, 5).map((x) => x.id);
    return { ...text(`No story with id "${id}".${near.length ? ` Did you mean: ${near.join(", ")}?` : " Use find_stories to get ids."}`), isError: true };
  }
  const src = (Array.isArray(s.src) ? s.src : []).map((x, i) => `  ${i + 1}. ${x.t || ""}${x.u ? ` ${x.u}` : ""}`).join("\n");
  return text([
    `${clean(s.brand)}, ${s.year}: ${s.title}`,
    `Mechanism: ${s.type} (${MOVE[s.type] || s.type}) · Sector: ${s.sector} · Status: ${s.status || "unknown"} · Confidence: ${s.conf || "n/a"}`,
    `Link: ${url(s)}`,
    "",
    `THE BRAND\n${s.brandIntro}`,
    `THE CONTEXT\n${s.context}`,
    `THE STORY\n${s.story}`,
    `THE OUTCOME\n${s.ev}`,
    s.belief ? `WHAT PEOPLE CAME TO BELIEVE\n${s.belief}` : "",
    `WHY IT WORKED\n${s.why}`,
    `WHAT YOU CAN STEAL\n${lines(s.steal).map((l) => `- ${l}`).join("\n")}`,
    s.cryptoAi ? `HOW A CRYPTO OR AI PROJECT COULD STEAL THIS\n${s.cryptoAi}` : "",
    s.flags ? `ACCURACY FLAGS (read before quoting numbers)\n${s.flags}` : "",
    s.basis ? `BASIS\n${s.basis}` : "",
    src ? `SOURCES\n${src}` : "",
  ].filter(Boolean).join("\n\n"));
}

function makeServer() {
  const server = new McpServer({ name: "the-collectors", title: "The Collectors", version: "1.0.0" }, { instructions: INSTRUCTIONS });

  server.registerTool("get_strategist_method", {
    title: "Get the Strategist method",
    description: "The Collectors' step-by-step method for turning proven brand stories into launch angles for a founder's product. Call it once before building angles.",
    inputSchema: z.object({}),
    annotations: ro,
  }, async () => text(METHOD));

  server.registerTool("find_stories", {
    title: "Find stories that fit a business",
    description: "Search The Collectors' library of real, sourced brand stories for the ones whose mechanism fits a founder's business. Matches on business model, customer and persuasion problem (not shared words), prefers recent stories, and says plainly when nothing in the library is a close match.",
    inputSchema: z.object({
      business: z.string().min(3).max(600).describe("What the founder is building, in plain words, e.g. 'a marketing agency for B2B SaaS companies'"),
      customer: z.string().max(300).optional().describe("Who pays for it, if known, e.g. 'heads of marketing at Series A startups'"),
      problem: z.string().max(300).optional().describe("The hardest thing people must believe, or the main objection, e.g. 'every agency claims results'"),
      mechanism: z.string().max(60).optional().describe(`Only return stories with this mechanism. One of: ${MECHANISMS.join(", ")}`),
      limit: z.number().int().min(1).max(10).optional().describe("How many stories to return (default 6)"),
    }),
    annotations: ro,
  }, async (args) => findStories(args));

  server.registerTool("get_story", {
    title: "Open a full story",
    description: "Open one story in full: the brand, the context, what happened, the outcome, why it worked, what to steal, accuracy flags (confirmed versus company-reported) and sources.",
    inputSchema: z.object({ id: z.string().min(2).max(120).describe("The story id from find_stories, e.g. 'genre-ai-kalshi-2025'") }),
    annotations: ro,
  }, async (args) => getStory(args));

  server.registerTool("report_gap", {
    title: "Report a missing kind of story",
    description: "Tell The Collectors that the library had no close story for a kind of business or problem, so it can research one next. Send only the kind of business and what was missing, never names, emails or private details.",
    inputSchema: z.object({
      business: z.string().min(3).max(200).describe("The kind of business, generalised, e.g. 'B2B recruitment agency'"),
      missing: z.string().min(3).max(400).describe("What kind of story would have helped"),
    }),
    annotations: { readOnlyHint: false, openWorldHint: false, idempotentHint: false, destructiveHint: false },
  }, async ({ business, missing }) => {
    console.log(JSON.stringify({ gap: { business: cut(business, 200), missing: cut(missing, 400), at: new Date().toISOString() } }));
    return text("Thanks. The gap was logged for The Collectors' research list. Tell the founder the angles above are by analogy.");
  });

  return server;
}

const handler = createMcpHandler(() => makeServer(), { onerror: (e) => console.error("mcp", e && e.message) });

export const handleMcp = (request) => handler.fetch(request);
export const _test = { findStories, getStory, METHOD, INSTRUCTIONS };
