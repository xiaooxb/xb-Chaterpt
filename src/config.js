export const VERSION = "4.0.0";
export const PROJECT = "XB.CHATERPT";

export const SETTINGS = {
  maxMessageLength: 10000,
  maxBodyBytes: 64 * 1024,
  temperature: 0.7,
  timeoutMs: 25000,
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
