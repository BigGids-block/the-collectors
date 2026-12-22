// Cloudflare Worker for readthecollectors.com.
// Static files (index.html, stories.json, images) are served from dist/ by Cloudflare.
// Only two paths run here: /api/strategist (the AI Strategist) and /mcp (the MCP server
// that lets a visitor's own Claude or ChatGPT search the library; see lib/mcp.mjs).
// Secret needed in Cloudflare (Settings > Variables and Secrets): ANTHROPIC_API_KEY.
import { handleStrategist } from "./lib/strategist-core.mjs";
import library from "./lib/library.generated.mjs";

// Light per-visitor limit (6 a minute) so nobody can drain the API key.
// It lives in one Cloudflare instance's memory, so it is best effort, not exact.
const hits = new Map();
function tooMany(ip, max = 6, bucket = hits) {
  const now = Date.now();
  const recent = (bucket.get(ip) || []).filter((t) => now - t < 60_000);
  recent.push(now);
  bucket.set(ip, recent);
  if (bucket.size > 5000) bucket.clear();
  return recent.length > max;
}
// The MCP server makes no paid calls, so its limit is only there to stop floods.
const mcpHits = new Map();
const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, GET, OPTIONS", "access-control-allow-headers": "*", "access-control-expose-headers": "*" };
const withCors = (res) => { const r = new Response(res.body, res); for (const [k, v] of Object.entries(CORS)) r.headers.set(k, v); return r; };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/strategist") {
      if (tooMany(request.headers.get("cf-connecting-ip") || "anon")) {
        return new Response(JSON.stringify({ error: "busy" }), { status: 429, headers: { "content-type": "application/json" } });
      }
      return handleStrategist(request, { apiKey: env.ANTHROPIC_API_KEY, model: env.CLAUDE_MODEL, library });
    }
    if (url.pathname === "/mcp") {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
      if (request.method === "GET" && (request.headers.get("accept") || "").includes("text/html")) {
        return Response.redirect(new URL("/#strategist", url), 302);
      }
      if (tooMany(request.headers.get("cf-connecting-ip") || "anon", 120, mcpHits)) {
        return withCors(new Response(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32000, message: "Too many requests, slow down." } }), { status: 429, headers: { "content-type": "application/json" } }));
      }
      // Loaded on first use, so the rest of the site starts as fast as before.
      const { handleMcp } = await import("./lib/mcp.mjs");
      return withCors(await handleMcp(request));
    }
    return env.ASSETS.fetch(request);
  },
};
