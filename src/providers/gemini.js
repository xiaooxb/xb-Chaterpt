export async function generateGemini(message, env) {
  if (!env.GEMINI_API_KEY) {
    throw new Error("Gemini API Key belum tersedia.");
  }

  throw new Error(
    "Gemini provider belum diaktifkan."
  );
}
