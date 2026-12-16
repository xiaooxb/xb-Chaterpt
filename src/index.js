const VERSION = "1.2.0";

const AI_CONFIG = {
  project: "XB.CHATERPT",
  version: VERSION,
  defaultProvider: "gemini",
  providers: {
    gemini: {
      enabled: true,
      priority: 1,
      model: "gemini-2.5-flash",
      envKey: "GEMINI_API_KEY"
    },
    groq: {
      enabled: true,
      priority: 2,
      model: "llama-3.3-70b-versatile",
      envKey: "GROQ_API_KEY"
    },
    openrouter: {
      enabled: true,
      priority: 3,
      model: "openrouter/free",
      envKey: "OPENROUTER_API_KEY"
    },
    demo: {
      enabled: true,
      priority: 99
    }
  },
  settings: {
    maxMessageLength: 10000,
    temperature: 0.7
  }
};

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

async function callGemini({ message, model, temperature, apiKey }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: message }] }],
      generationConfig: { temperature }
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!reply) throw new Error("Gemini returned empty response");
  return reply;
}

async function callGroq({ message, model, temperature, apiKey }) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: message }],
      temperature
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Groq error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const reply = data?.choices?.[0]?.message?.content;
  if (!reply) throw new Error("Groq returned empty response");
  return reply;
}

async function callOpenRouter({ message, model, temperature, apiKey }) {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: message }],
      temperature
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenRouter error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const reply = data?.choices?.[0]?.message?.content;
  if (!reply) throw new Error("OpenRouter returned empty response");
  return reply;
}

async function callDemo({ message, providerErrors }) {
  const detail = providerErrors.length
    ? ` (${providerErrors.join(" | ")})`
    : " (API key belum terbaca di env)";
  return `[Demo mode] Pesan diterima: "${message}".${detail}`;
}

const PROVIDERS = {
  gemini: callGemini,
  groq: callGroq,
  openrouter: callOpenRouter,
  demo: callDemo
};

async function generateAI(message, env, requestedProvider) {
  const activeNames = Object.entries(AI_CONFIG.providers)
    .filter(([, cfg]) => cfg.enabled)
    .sort((a, b) => a[1].priority - b[1].priority)
    .map(([name]) => name);

  const preferred =
    requestedProvider && AI_CONFIG.providers[requestedProvider]
      ? requestedProvider
      : AI_CONFIG.defaultProvider;

  const queue = [
    ...(activeNames.includes(preferred) ? [preferred] : []),
    ...activeNames.filter((name) => name !== preferred)
  ];

  const providerErrors = [];

  for (const name of queue) {
    const cfg = AI_CONFIG.providers[name];
    const handler = PROVIDERS[name];
    if (!cfg || !handler) continue;

    if (name === "demo") {
      const reply = await callDemo({ message, providerErrors });
      return { provider: "demo", model: "demo", reply };
    }

    const apiKey = cfg.envKey ? env?.[cfg.envKey] : null;
    if (cfg.envKey && !apiKey) {
      providerErrors.push(`${name}: ${cfg.envKey} kosong`);
      continue;
    }

    try {
      const reply = await handler({
        message,
        model: cfg.model,
        temperature: AI_CONFIG.settings.temperature,
        apiKey
      });
      return { provider: name, model: cfg.model, reply };
    } catch (err) {
      providerErrors.push(`${name}: ${err?.message || "gagal"}`);
    }
  }

  throw new Error(providerErrors.join(" | ") || "No available AI provider configured");
}

async function handleAIRequest(request, env, pathname) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const rawInput = (body?.message ?? body?.input ?? body?.prompt ?? "").trim();
  const provider = body?.provider?.trim();
  const moduleName = body?.module || pathname.replace("/api/ai/", "") || "chat";
  const toolName = body?.tool ? ` (${body.tool})` : "";

  if (!rawInput) {
    return json({ error: "Message/input is required" }, 400);
  }

  if (rawInput.length > AI_CONFIG.settings.maxMessageLength) {
    return json({ error: "Input is too long" }, 413);
  }

  const prompt =
    moduleName === "chat"
      ? rawInput
      : `Kamu adalah asisten AI untuk modul ${moduleName}${toolName}. Bantu permintaan berikut secara jelas dan terstruktur:\n\n${rawInput}`;

  try {
    const result = await generateAI(prompt, env, provider);
    return json({
      project: AI_CONFIG.project,
      version: VERSION,
      module: moduleName,
      ...result
    });
  } catch (err) {
    return json({ error: err?.message || "Failed to generate AI response" }, 500);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({
        status: "online",
        project: AI_CONFIG.project,
        version: VERSION,
        backend: "Cloudflare Workers",
        ai: "provider_engine_ready"
      });
    }

    if (url.pathname.startsWith("/api/ai/") && request.method === "POST") {
      return handleAIRequest(request, env, url.pathname);
    }

    if (url.pathname.startsWith("/api/")) {
      return json({ error: "API endpoint not found" }, 404);
    }

    return env.ASSETS.fetch(request);
  }
};
