import { providerError } from "./errors.js";

// temperature sengaja tidak dikirim: Google menyarankan nilai bawaan model untuk seri Gemini 3.
export async function run({ prompt, model, apiKey, signal }) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    }
  );
  if (!res.ok) throw await providerError(res);
  const data = await res.json();
  const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p?.text || "").join("");
  if (!text) throw new Error("empty response");
  return text;
}
