import { PROVIDERS, SETTINGS } from "../config.js";
import { run as runGemini } from "./gemini.js";
import { run as runGroq } from "./groq.js";
import { run as runOpenRouter } from "./openrouter.js";
import { demoReply } from "./demo.js";

const HANDLERS = { gemini: runGemini, groq: runGroq, openrouter: runOpenRouter };

export function configuredProviders(env) {
  return Object.entries(PROVIDERS)
    .filter(([, cfg]) => env?.[cfg.envKey])
    .sort((a, b) => a[1].priority - b[1].priority)
    .map(([name]) => name);
}

export function isKnownProvider(name) {
  return Object.prototype.hasOwnProperty.call(PROVIDERS, name);
}

export async function generate(prompt, env, requested) {
  const active = configuredProviders(env);
  const queue = requested && active.includes(requested)
    ? [requested, ...active.filter((n) => n !== requested)]
    : active;

  const failed = [];
  const errors = [];
  for (const name of queue) {
    const cfg = PROVIDERS[name];
    const model = env?.[cfg.modelEnv] || cfg.defaultModel;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SETTINGS.timeoutMs);
    try {
      const reply = await HANDLERS[name]({
        prompt, model, temperature: SETTINGS.temperature, apiKey: env[cfg.envKey], signal: controller.signal
      });
      return { mode: "live", provider: name, model, reply };
    } catch (err) {
      // Detail error hanya di log server, tidak dikirim ke pengguna.
      console.error(`[provider:${name}]`, err?.message || err);
      failed.push(name);
      // Hanya label aman (kode HTTP / timeout), bukan isi error dari provider.
      const msg = String(err?.message || "");
      const label = /^HTTP \d{3}$/.test(msg) ? msg
        : err?.name === "AbortError" ? "timeout"
        : msg === "empty response" ? "respons kosong"
        : "error jaringan";
      errors.push(`${name}: ${label}`);
    } finally {
      clearTimeout(timer);
    }
  }

  const reason = queue.length ? "providers_failed" : "not_configured";
  return { mode: "demo", provider: "demo", model: "demo", reason, failed, errors, reply: demoReply(prompt, reason) };
}
