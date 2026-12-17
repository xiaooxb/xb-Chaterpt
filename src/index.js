import { VERSION, PROJECT, SETTINGS, MODULES, RATIOS } from "./config.js";
import { buildSvgPrompt, sanitizeSvg } from "./svg.js";
import { json, cleanLabel } from "./utils.js";
import { isOriginAllowed, corsHeaders, rateLimit } from "./middleware/security.js";
import { generate, configuredProviders, isKnownProvider } from "./providers/index.js";

function buildPrompt(message, moduleName, tool) {
  if (moduleName === "general" && (!tool || tool === "Ask Anything")) return message;
  const toolPart = tool ? ` (alat: ${tool})` : "";
  return `Kamu adalah asisten AI untuk modul ${moduleName}${toolPart}. Bantu permintaan berikut secara jelas dan terstruktur:\n\n${message}`;
}

async function handleAI(request, env, cors, kind) {
  if (!isOriginAllowed(request, env)) return json({ error: "Origin tidak diizinkan." }, 403);

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rl = rateLimit(ip, SETTINGS.rateLimit);
  if (!rl.ok) return json({ error: "Terlalu banyak permintaan. Coba lagi sebentar." }, 429, { ...cors, "Retry-After": String(rl.retryAfter) });

  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > SETTINGS.maxBodyBytes) return json({ error: "Permintaan terlalu besar." }, 413, cors);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Body harus JSON yang valid." }, 400, cors);
  }

  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message) return json({ error: "Pesan wajib diisi." }, 400, cors);
  if (message.length > SETTINGS.maxMessageLength) return json({ error: "Pesan terlalu panjang." }, 413, cors);

  const moduleName = body?.module === undefined ? "general" : body.module;
  if (!MODULES.includes(moduleName)) return json({ error: "Modul tidak dikenal." }, 400, cors);

  let requested;
  if (body?.provider !== undefined) {
    if (typeof body.provider !== "string" || !isKnownProvider(body.provider)) return json({ error: "Provider tidak dikenal." }, 400, cors);
    requested = body.provider;
  }

  const tool = cleanLabel(body?.tool);

  if (kind === "design") {
    const ratio = body?.ratio === undefined ? "portrait" : body.ratio;
    if (typeof ratio !== "string" || !Object.prototype.hasOwnProperty.call(RATIOS, ratio)) return json({ error: "Rasio tidak dikenal." }, 400, cors);
    const design = await generate(buildSvgPrompt(message, tool, ratio), env, requested, message);
    const base = { project: PROJECT, version: VERSION, module: moduleName, ratio, ...design };
    if (design.mode !== "live") return json({ ...base, svg: null }, 200, cors);
    const svg = sanitizeSvg(design.reply, ratio);
    return json({ ...base, reply: svg ? "Desain berhasil dibuat." : "AI tidak menghasilkan SVG yang valid.", svg }, 200, cors);
  }

  const result = await generate(buildPrompt(message, moduleName, tool), env, requested, message);
  return json({ project: PROJECT, version: VERSION, module: moduleName, ...result }, 200, cors);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (request.method === "OPTIONS" && url.pathname.startsWith("/api/")) {
      if (!isOriginAllowed(request, env)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: cors });
    }

    if (url.pathname === "/api/health" && request.method === "GET") {
      const providers = configuredProviders(env);
      return json({
        status: "online",
        project: PROJECT,
        version: VERSION,
        ai: { mode: providers.length ? "live" : "demo", providers }
      }, 200, cors);
    }

    const aiRoute = url.pathname.match(/^\/api\/ai\/(chat|code|design)$/);
    if (aiRoute && request.method === "POST") {
      return handleAI(request, env, cors, aiRoute[1]);
    }

    if (url.pathname.startsWith("/api/")) return json({ error: "Endpoint tidak ditemukan." }, 404, cors);

    return env.ASSETS.fetch(request);
  }
};
