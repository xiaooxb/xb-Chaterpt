// src/config/ai.js
export const AI_CONFIG = {
  project: "XB.CHATERPT",
  version: "1.2.0",

  // Ubah ke: "gemini" | "groq" | "openrouter" | "demo"
  defaultProvider: "gemini",

  providers: {
    gemini: {
      enabled: true,
      priority: 1,
      model: "gemini-4-hydrogen",
      envKey: "GEMINI_API_KEY"
    },

    groq: {
      enabled: false,
      priority: 2,
      model: "openai/gpt-oss-20b",
      envKey: "GROQ_API_KEY"
    },

    openrouter: {
      enabled: false,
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
