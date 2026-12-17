// Cloudflare Pages Function: POST /api/strategist
// Needs one secret in Cloudflare Pages settings: ANTHROPIC_API_KEY (optional CLAUDE_MODEL).
import { handleStrategist } from "../../lib/strategist-core.mjs";
import library from "../../lib/library.generated.mjs";

// Light per-visitor limit (6 a minute) so nobody can drain the API key.
// It lives in one Cloudflare instance's memory, so it is best effort, not exact.
const hits = new Map();
function tooMany(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 6;
}

export async function onRequestPost({ request, env }) {
  const ip = request.headers.get("cf-connecting-ip") || "anon";
  if (tooMany(ip)) {
    return new Response(JSON.stringify({ error: "busy" }), { status: 429, headers: { "content-type": "application/json" } });
  }
  return handleStrategist(request, { apiKey: env.ANTHROPIC_API_KEY, model: env.CLAUDE_MODEL, library });
}
