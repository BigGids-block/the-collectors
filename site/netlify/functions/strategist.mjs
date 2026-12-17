// The Collectors AI Strategist.
// A founder says what they are building; Claude reads the whole library of stories
// and returns three proven historical angles, each tied to a real story in stories.json.
//
// Needs one environment variable in Netlify: ANTHROPIC_API_KEY.
// Without it the endpoint answers 503 {"error":"no-key"} and the page falls back to its
// built-in matcher plus an "Open in Claude" prompt, so the site works either way.
import Anthropic from "@anthropic-ai/sdk";

export const config = {
  path: "/api/strategist",
  // Protects the API key from being drained: 6 requests per minute per visitor.
  rateLimit: { windowLimit: 6, windowSize: 60, aggregateBy: ["ip", "domain"] },
};

const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";

const cut = (s, n) => {
  s = String(s || "").replace(/\s+/g, " ").trim();
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
};

let LIBRARY = null; // built once per warm function instance
async function library(origin) {
  if (LIBRARY) return LIBRARY;
  const r = await fetch(new URL("/stories.json", origin));
  if (!r.ok) throw new Error("stories.json " + r.status);
  const stories = await r.json();
  const ids = new Set();
  const lines = stories.map((s) => {
    ids.add(s.id);
    return [
      `[${s.id}] ${s.brand} (${s.year}) · ${s.type} · ${s.sector}`,
      `  story: ${cut(s.title, 200)}`,
      `  why it worked: ${cut(s.why, 260)}`,
      `  the move: ${cut(String(s.steal || "").split("\n").join(" / "), 260)}`,
      s.cryptoAi ? `  for tech/crypto/AI: ${cut(s.cryptoAi, 200)}` : "",
    ].filter(Boolean).join("\n");
  });
  LIBRARY = { ids, text: lines.join("\n\n"), count: stories.length };
  return LIBRARY;
}

const SYSTEM = `You are The Collectors AI Strategist. The Collectors (readthecollectors.com) is a library of real, sourced brand stories that made people buy, join or believe. Its view: great products don't sell themselves, stories do.

A founder tells you what they are building. Pick the three stories from the library below whose underlying mechanism fits their product best, and show them exactly how to steal each one.

Rules:
- Use only stories from the library, by their exact [id]. Never invent a story, brand, figure or quote.
- Pick three different mechanisms (different story types where possible). Prefer the mechanism that fits over the famous brand.
- Separate the mechanism from the brand's details: the founder steals the move, not the costume.
- Be specific to their product. No generic marketing advice, no jargon, plain English.
- Never invent facts about the founder's product. Where a detail is unknown, write it as a [bracketed blank] they fill in.
- mechanism: a short name for the move, 3 to 7 words, like a chapter title (e.g. "Cast the doubter as the hero"). No brand names in it.
- Keep it tight. whyItFits: one or two short sentences. theMove: two or three sentences, the concrete step for their product, under 60 words.
- headline: one line they could launch with (under 14 words).
- firstPost: a ready-to-post launch post for X or LinkedIn, 50 to 90 words, in a plain human voice, no hashtags, no emojis.
- read: one or two sentences on what the founder is really selling (the belief people must buy before they buy the product).

THE LIBRARY`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["read", "angles"],
  properties: {
    read: { type: "string" },
    angles: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["storyId", "mechanism", "whyItFits", "theMove", "headline", "firstPost"],
        properties: {
          storyId: { type: "string" },
          mechanism: { type: "string" },
          whyItFits: { type: "string" },
          theMove: { type: "string" },
          headline: { type: "string" },
          firstPost: { type: "string" },
        },
      },
    },
  },
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export default async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (!process.env.ANTHROPIC_API_KEY) return json({ error: "no-key" }, 503);

  let body;
  try { body = await req.json(); } catch { return json({ error: "bad-json" }, 400); }
  const product = cut(body.product, 900);
  const audience = cut(body.audience, 300);
  if (product.length < 8) return json({ error: "too-short" }, 400);

  let lib;
  try { lib = await library(req.url); } catch (e) { return json({ error: "library" }, 500); }

  const client = new Anthropic();
  const enc = new TextEncoder();
  const send = (ctl, obj) => ctl.enqueue(enc.encode(JSON.stringify(obj) + "\n"));

  // Streamed as NDJSON so the response starts at once (no 10s synchronous limit)
  // and the page can show progress while Claude writes.
  const stream = new ReadableStream({
    async start(ctl) {
      try {
        const s = client.beta.messages.stream({
          model: MODEL,
          max_tokens: 6000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
          system: [{ type: "text", text: SYSTEM + "\n\n" + lib.text, cache_control: { type: "ephemeral" } }],
          messages: [{
            role: "user",
            content: `What I'm building: ${product}${audience ? `\nWho it's for: ${audience}` : ""}\n\nGive me my three angles.`,
          }],
        });
        let chars = 0;
        s.on("text", (d) => { chars += d.length; send(ctl, { p: chars }); });
        const msg = await s.finalMessage();
        if (msg.stop_reason === "refusal") { send(ctl, { error: "refusal" }); return ctl.close(); }
        const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
        const out = JSON.parse(text);
        out.angles = (out.angles || []).filter((a) => lib.ids.has(a.storyId)).slice(0, 3);
        if (!out.angles.length) { send(ctl, { error: "empty" }); return ctl.close(); }
        send(ctl, { done: out, model: msg.model });
      } catch (e) {
        const status = e instanceof Anthropic.APIError ? e.status : 0;
        console.error("strategist", status, e && e.message);
        send(ctl, { error: status === 429 ? "busy" : "failed" });
      }
      ctl.close();
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
};
