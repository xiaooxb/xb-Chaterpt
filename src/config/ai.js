export const AI_CONFIG = {
  project: "XB.CHATERPT",
  version: "1.2.0",

  defaultProvider: "demo",

  providers: {
    demo: {
      enabled: true,
      priority: 1
    },

    gemini: {
      enabled: false,
      priority: 2
    },

    groq: {
      enabled: false,
      priority: 3
    },

    openrouter: {
      enabled: false,
      priority: 4
    }
  },

  settings: {
    maxMessageLength: 10000,
    temperature: 0.7
  }
};
