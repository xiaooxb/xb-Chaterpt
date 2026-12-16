import { AI_CONFIG } from "../config/ai.js";
import { generateDemo } from "./demo.js";
import { generateGemini } from "./gemini.js";

export async function generateAI(message, env) {
  const provider = env.AI_PROVIDER ||
    AI_CONFIG.defaultProvider;

  try {
    if (
      provider === "gemini" &&
      AI_CONFIG.providers.gemini.enabled
    ) {
      const result = await generateGemini(message, env);

      return {
        status: "success",
        ...result
      };
    }

    if (
      provider === "demo" &&
      AI_CONFIG.providers.demo.enabled
    ) {
      return {
        status: "demo",
        ...await generateDemo(message)
      };
    }

    throw new Error("Provider tidak tersedia: " + provider);

  } catch (error) {
    const fallback = await generateDemo(message);

    return {
      status: "fallback",
      provider: "demo",
      error: error.message,
      ...fallback
    };
  }
}
