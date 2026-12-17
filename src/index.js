import { VERSION, PROJECT, SETTINGS, MODULES, IMAGE, ADMIN } from "./config.js";
import { imageAvailable, buildImagePrompt, generateImage } from "./images.js";
import { json, cleanLabel, sha256Hex, timingSafeEqualStr } from "./utils.js";
import { isOriginAllowed, corsHeaders, rateLimit } from "./middleware/security.js";
import { generate, configuredProviders, isKnownProvider } from "./providers/index.js";

function buildPrompt(message, moduleName, tool) {
  if (moduleName === "general" && (!tool || tool === "Ask Anything")) return message;
  const toolPart = tool ? ` (alat: ${tool})` : "";
  return `Kamu adalah asisten AI untuk modul ${moduleName}${toolPart}. Bantu permintaan berikut secara jelas dan terstruktur:\n\n${message}`;
}

async function handleImage(env, cors, { message, tool, moduleName, ip }) {
  const base = { project: PROJECT, version: VERSION, module: moduleName };
  if (!imageAvailable(env)) {
    return json({ ...base, mode: "demo", provider: "demo", reason: "not_configured", image: null,
      reply: "[MODE DEMO – bukan gambar AI] Pembuat gambar belum aktif di server (binding Workers AI belum dipasang)." }, 200, cors);
  }
  const rl = rateLimit(`design:${ip}`, IMAGE.rateLimit);
  if (!rl.ok) return json({ error: "Terlalu banyak permintaan gambar. Coba lagi sebentar." }, 429, { ...cors, "Retry-After": String(rl.retryAfter) });

  const { prompt, enhanced } = await buildImagePrompt(message, tool, env);
  const img = await generateImage(prompt, env);
  if (!img.ok) {
    return json({ ...base, mode: "demo", provider: "demo", reason: "providers_failed", failed: ["workers-ai"],
      errors: [`workers-ai: ${img.label}`], image: null, reply: "Pembuat gambar gagal merespons." }, 200, cors);
  }
  return json({ ...base, mode: "live", provider: "workers-ai", model: IMAGE.modelLabel, image: img.image, prompt, enhanced, reply: "Gambar berhasil dibuat." }, 200, cors);
}

async function handleAdmin(request, env, cors) {
  if (!isOriginAllowed(request, env)) return json({ error: "Origin tidak diizinkan." }, 403);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rl = rateLimit(`admin:${ip}`, ADMIN.rateLimit);
  if (!rl.ok) return json({ error: "Terlalu banyak percobaan. Coba lagi sebentar." }, 429, { ...cors, "Retry-After": String(rl.retryAfter) });
  if (Number(request.headers.get("Content-Length") || 0) > 2048) return json({ error: "Permintaan terlalu besar." }, 413, cors);

  // Dua cara masuk: token panjang (hanya hash-nya di repo) dan/atau kode tetap OWNER_CODE (Secret Cloudflare).
  const expected = String(env?.ADMIN_TOKEN_SHA256 || "").trim().toLowerCase();
  const hasHash = /^[0-9a-f]{64}$/.test(expected);
  const owner = String(env?.OWNER_CODE || "").trim();
  if (!hasHash && !owner) return json({ error: "Login admin belum dikonfigurasi di server." }, 503, cors);

  let body;
  try { body = await request.json(); } catch { return json({ error: "Body harus JSON yang valid." }, 400, cors); }
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  if (!token || token.length > 200) return json({ error: "Token tidak valid." }, 401, cors);

  const byHash = hasHash && timingSafeEqualStr(await sha256Hex(token), expected);
  const byOwner = owner !== "" && timingSafeEqualStr(token, owner);
  const ok = byHash || byOwner;
  return ok ? json({ ok: true }, 200, cors) : json({ error: "Token tidak valid." }, 401, cors);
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

  if (kind === "design") return handleImage(env, cors, { message, tool, moduleName, ip });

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

    if (url.pathname === "/api/auth/admin" && request.method === "POST") return handleAdmin(request, env, cors);

    const aiRoute = url.pathname.match(/^\/api\/ai\/(chat|code|design)$/);
    if (aiRoute && request.method === "POST") {
      return handleAI(request, env, cors, aiRoute[1]);
    }

    if (url.pathname.startsWith("/api/")) return json({ error: "Endpoint tidak ditemukan." }, 404, cors);

    return env.ASSETS.fetch(request);
  }
};
