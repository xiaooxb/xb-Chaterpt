import { generateAI } from "./providers/index.js";
const VERSION = "1.1.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    }
  });
}

async function handleChat(request, env) {
  let body;

  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const message = body.message?.trim();

  if (!message) {
    return json({ error: "Message is required" }, 400);
  }

  if (message.length > 10000) {
    return json({ error: "Message is too long" }, 413);
  }

  // Gemini activation is intentionally disabled.
  // Enable only when API access is permitted
  // and the provider has been configured.

  return json({
    status: "demo",
    project: "XB.CHATERPT",
    provider: "none",
    mode: "DEMO",
    message,
    reply: "Backend XB.CHATERPT berhasil menerima pesan. AI provider belum diaktifkan.",
    version: VERSION
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: corsHeaders
      });
    }

    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({
        status: "online",
        project: "XB.CHATERPT",
        version: VERSION,
        backend: "Cloudflare Workers",
        ai: "not_configured"
      });
    }

    if (url.pathname === "/api/ai/chat" && request.method === "POST") {
      return handleChat(request, env);
    }

    if (url.pathname.startsWith("/api/")) {
      return json({ error: "API endpoint not found" }, 404);
    }

    return env.ASSETS.fetch(request);
  }
};
