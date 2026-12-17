export const VERSION = "4.0.0";
export const PROJECT = "XB.CHATERPT";

export const SETTINGS = {
  maxMessageLength: 10000,
  maxBodyBytes: 64 * 1024,
  temperature: 0.7,
  timeoutMs: 45000,
  retryDelayMs: 700,
  rateLimit: { max: 20, windowMs: 60000 }
};

// Model bisa diganti lewat env (mis. GEMINI_MODEL) tanpa mengubah kode.
export const PROVIDERS = {
  gemini: { priority: 1, envKey: "GEMINI_API_KEY", modelEnv: "GEMINI_MODEL", defaultModel: "gemini-2.5-flash" },
  groq: { priority: 2, envKey: "GROQ_API_KEY", modelEnv: "GROQ_MODEL", defaultModel: "llama-3.3-70b-versatile" },
  openrouter: { priority: 3, envKey: "OPENROUTER_API_KEY", modelEnv: "OPENROUTER_MODEL", defaultModel: "openrouter/free" }
};

export const MODULES = ["general", "code", "roblox", "creative"];

// Pembuat gambar: Cloudflare Workers AI (binding `AI`, tanpa API key).
// Model dipilih lewat env IMAGE_MODEL. Perkiraan biaya per gambar 1024x1024 (dari halaman harga Cloudflare):
//   klein-4b ~104 neuron (~95 gambar/hari gratis) | schnell ~77 | klein-9b ~1364 (~7/hari) | phoenix ~2400 (~4/hari)
// Kuota gratis: 10.000 neuron/hari.
export const IMAGE = {
  defaultModel: "klein-4b",
  models: {
    "klein-4b": { id: "@cf/black-forest-labs/flux-2-klein-4b", label: "flux-2-klein-4b", kind: "flux2" },
    "klein-9b": { id: "@cf/black-forest-labs/flux-2-klein-9b", label: "flux-2-klein-9b", kind: "flux2" },
    phoenix: { id: "@cf/leonardo/phoenix-1.0", label: "phoenix-1.0", kind: "leonardo", steps: 25, guidance: 4 },
    schnell: { id: "@cf/black-forest-labs/flux-1-schnell", label: "flux-1-schnell", kind: "schnell", steps: 8 }
  },
  negativePrompt: "blurry, low quality, deformed, extra fingers, distorted or misspelled text, watermark, signature, cropped",
  timeoutMs: 40000,
  promptMaxChars: 2000,
  enhancerTimeoutMs: 12000,
  maxBase64Chars: 8_000_000,
  rateLimit: { max: 6, windowMs: 60000 }
};

export const ADMIN = {
  rateLimit: { max: 5, windowMs: 60000 }
};
