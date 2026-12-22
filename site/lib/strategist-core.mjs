// The Collectors AI Strategist, used by the Cloudflare Worker (site/worker.js).
// A founder says what they are building; Claude reads the whole library of stories and returns three proven angles, each tied to a real story.
import Anthropic from "@anthropic-ai/sdk";

export const DEFAULT_MODEL = "claude-opus-5-5";

const cut = (s, n) => {
  s = String(s || "").replace(/\s+/g, " ").trim();
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
};

// Turns stories.json into the compact library text Claude reads. Runs at build time
// (tools/build.mjs), so the function never has to parse the 1 MB JSON per request.
// kindOf (from match.js) labels each story with the kind of business it was and who it sold to,
// so Claude can judge fit on business model and customer, not on shared words.
export function buildLibrary(stories, kindOf) {
  const ids = stories.map((s) => s.id);
  const text = stories
    .map((s) =>
      [
        `[${s.id}] ${s.brand} (${s.year}) · ${s.type} · ${s.sector}`,
        kindOf ? `  business: ${kindOf(s)}` : "",
        `  story: ${cut(s.title, 200)}`,
        `  why it worked: ${cut(s.why, 260)}`,
        `  the move: ${cut(String(s.steal || "").split("\n").join(" / "), 260)}`,
        s.cryptoAi ? `  for tech/crypto/AI: ${cut(s.cryptoAi, 200)}` : "",
      ].filter(Boolean).join("\n"),
    )
    .join("\n\n");
  return { ids, text };
}

const SYSTEM = `You are The Collectors AI Strategist. The Collectors (readthecollectors.com) is a library of real, sourced brand stories that made people buy, join or believe. Its view: great products don't sell themselves, stories do.

A founder tells you what they are building. Pick the three stories from the library below whose underlying mechanism fits their product best, and show them exactly how to steal each one.

How to choose (do this before you pick anything):
1. Work out the founder's business model (agency, SaaS, consumer brand, marketplace, protocol, local shop and so on), who pays, and the hardest thing they must make people believe (trust, standing out in a crowded market, understanding something new, switching from an incumbent, joining a community).
2. Pick stories whose mechanism answers that problem for that kind of customer. Each story's "business" line says what kind of business it was and who it sold to: use it.
3. Never pick a story because it shares a word with the brief, or because it is a famous tech or AI launch. ChatGPT is not a fit for a marketing agency just because both involve marketing or AI.
4. When two stories fit equally, prefer the more recent one: founders want moves that work in today's market.
5. Many founders build things the library has no close story for. Then say so plainly in "read", set fit to "transfer" on those angles, and make whyItFits say why the mechanism carries over despite the different industry. Honest beats forced.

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
- read: one or two sentences: what kind of business this is and who pays, then what the founder is really selling (the belief people must buy before they buy the product). If no story is a close match, say so here.
- fit: "close" when the story comes from a similar business or customer, "transfer" when only the mechanism carries over.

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
        required: ["storyId", "fit", "mechanism", "whyItFits", "theMove", "headline", "firstPost"],
        properties: {
          storyId: { type: "string" },
          fit: { type: "string", enum: ["close", "transfer"] },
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

// Handles one POST. Answers 503 {"error":"no-key"} when no key is set: the page then
// falls back to its built-in matcher plus an "Open in Claude" prompt.
export async function handleStrategist(request, { apiKey, model, library }) {
  if (request.method !== "POST") return json({ error: "method" }, 405);
  if (!apiKey) return json({ error: "no-key" }, 503);

  let body;
  try { body = await request.json(); } catch { return json({ error: "bad-json" }, 400); }
  const product = cut(body.product, 900);
  const audience = cut(body.audience, 300);
  if (product.length < 8) return json({ error: "too-short" }, 400);

  const ids = new Set(library.ids);
  const client = new Anthropic({ apiKey });
  const enc = new TextEncoder();
  const send = (ctl, obj) => ctl.enqueue(enc.encode(JSON.stringify(obj) + "\n"));

  // Streamed as NDJSON so the response starts at once and the page can show progress.
  const stream = new ReadableStream({
    async start(ctl) {
      try {
        const s = client.beta.messages.stream({
          model: model || DEFAULT_MODEL,
          max_tokens: 6000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
          system: [{ type: "text", text: SYSTEM + "\n\n" + library.text, cache_control: { type: "ephemeral" } }],
          messages: [{
            role: "user",
            content: `What I'm building: ${product}${audience ? `\nWho it's for: ${audience}` : ""}\n\nGive me my three angles.`,
          }],
        });
        let chars = 0;
        s.on("text", (d) => { chars += d.length; send(ctl, { p: chars }); });
        const msg = await s.finalMessage();
        if (msg.stop_reason === "refusal") { send(ctl, { error: "refusal" }); ctl.close(); return; }
        const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
        const out = JSON.parse(text);
        out.angles = (out.angles || []).filter((a) => ids.has(a.storyId)).slice(0, 3);
        if (!out.angles.length) send(ctl, { error: "empty" });
        else send(ctl, { done: out, model: msg.model });
      } catch (e) {
        const status = e instanceof Anthropic.APIError ? e.status : 0;
        console.error("strategist", status, e && e.message);
        send(ctl, { error: status === 429 ? "busy" : "failed" });
      }
      ctl.close();
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
}
