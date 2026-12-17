// Dipakai Groq dan OpenRouter (format chat/completions ala OpenAI).
export function makeOpenAICompat(url) {
  return async function run({ prompt, model, temperature, apiKey, signal }) {
    const res = await fetch(url, {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], temperature })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error("empty response");
    return text;
  };
}
