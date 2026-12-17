// Same-origin secara default. Origin lain harus didaftarkan di ALLOWED_ORIGINS (pisahkan dengan koma).
export function isOriginAllowed(request, env) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  if (origin === new URL(request.url).origin) return true;
  return allowedList(env).includes(origin);
}

function allowedList(env) {
  return String(env?.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
}

export function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin && allowedList(env).includes(origin)) {
    return {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      Vary: "Origin"
    };
  }
  return {};
}

// Rate limit sederhana per IP, disimpan di memori isolate (best effort).
// Untuk perlindungan sungguhan, tambahkan juga Rate Limiting Rule di dashboard Cloudflare.
const hits = new Map();

export function rateLimit(key, { max, windowMs }, now = Date.now()) {
  if (hits.size > 5000) {
    for (const [k, list] of hits) if (!list.some((t) => now - t < windowMs)) hits.delete(k);
  }
  const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return { ok: false, retryAfter: Math.max(1, Math.ceil((windowMs - (now - recent[0])) / 1000)) };
  }
  recent.push(now);
  hits.set(key, recent);
  return { ok: true, retryAfter: 0 };
}
