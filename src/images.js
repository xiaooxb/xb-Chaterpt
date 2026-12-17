import { IMAGE } from "./config.js";
import { generate } from "./providers/index.js";

const TOOL_HINTS = {
  Poster: "a poster design",
  Logo: "a minimalist logo on a clean plain background",
  Thumbnail: "a bold, eye-catching video thumbnail",
  "Social Post": "a social media post graphic",
  "TCG Card": "a collectible trading card illustration",
  Wallpaper: "a phone wallpaper with detailed scenery",
  Banner: "a wide web banner graphic",
  "Profile Pic": "a profile picture avatar portrait"
};

export function imageAvailable(env) {
  return typeof env?.AI?.run === "function";
}

const clamp = (text) => text.slice(0, IMAGE.promptMaxChars);

export function fallbackImagePrompt(message, tool) {
  const hint = TOOL_HINTS[tool];
  return clamp(hint ? `${hint}: ${message}` : message);
}

// Model gambar jauh lebih baik dengan prompt bahasa Inggris yang deskriptif.
// Bila penerjemah (teks AI) gagal, pakai pesan asli: pembuatan gambar tidak boleh ikut gagal.
export async function buildImagePrompt(message, tool, env) {
  const hint = TOOL_HINTS[tool] || "an image";
  const instruction = `Rewrite the request below as ONE English prompt for a text-to-image model.
Rules: output only the prompt, at most 90 words, no quotes around it, no explanations.
Describe the subject, art style, colors, lighting and composition so it looks like ${hint}.
If the request contains text that must appear in the image (a title or a name), keep it EXACTLY as written, in double quotes, and describe it as large, clean, legible lettering. Keep such text short.

Request: ${message}`;
  try {
    const r = await generate(instruction, env, undefined, message, { timeoutMs: IMAGE.enhancerTimeoutMs, retry503: false });
    if (r.mode === "live") {
      let cleaned = String(r.reply).replace(/\s+/g, " ").trim();
      const wrapped = cleaned.match(/^(["'`])([\s\S]*)\1$/); // buang kutip pembungkus saja, bukan kutip di dalam
      if (wrapped) cleaned = wrapped[2].trim();
      if (cleaned.length >= 10) return { prompt: clamp(cleaned), enhanced: true };
    }
  } catch (err) {
    console.error("[image-prompt]", err?.message || err);
  }
  return { prompt: fallbackImagePrompt(message, tool), enhanced: false };
}

function sniffMime(b64) {
  if (b64.startsWith("/9j/")) return "image/jpeg";
  if (b64.startsWith("iVBOR")) return "image/png";
  if (b64.startsWith("UklGR")) return "image/webp";
  return null;
}

function errorLabel(err) {
  const msg = String(err?.message || "");
  if (err?.name === "TimeoutError") return "timeout";
  const code = msg.match(/^(\d{4})\b/);
  if (code) return `kode ${code[1]}`;
  if (msg === "invalid image") return "respons tidak valid";
  return "error";
}

// Mengembalikan { ok:true, image:"data:image/...;base64,..." } atau { ok:false, label }.
export async function generateImage(prompt, env, opts = {}) {
  const timeoutMs = opts.timeoutMs ?? IMAGE.timeoutMs;
  let timer;
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(Object.assign(new Error("timeout"), { name: "TimeoutError" })), timeoutMs);
    });
    const out = await Promise.race([env.AI.run(IMAGE.model, { prompt, steps: IMAGE.steps }), timeout]);
    const b64 = typeof out === "string" ? out : out?.image;
    if (typeof b64 !== "string" || b64.length < 8 || b64.length > IMAGE.maxBase64Chars || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) {
      throw new Error("invalid image");
    }
    const mime = sniffMime(b64);
    if (!mime) throw new Error("invalid image");
    return { ok: true, image: `data:${mime};base64,${b64}` };
  } catch (err) {
    // Detail error hanya di log server.
    console.error("[workers-ai]", err?.message || err);
    return { ok: false, label: errorLabel(err) };
  } finally {
    clearTimeout(timer);
  }
}
