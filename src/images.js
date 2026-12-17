import { IMAGE } from "./config.js";
import { generate } from "./providers/index.js";

// Per jenis desain: ukuran (kelipatan 16), apa yang dibuat, dan arahan gaya.
const TOOLS = {
  Poster: {
    size: [768, 1024], what: "a professionally designed poster",
    style: "strong single focal subject, clear visual hierarchy, a large headline in bold legible lettering and one short supporting line, balanced negative space, cohesive limited color palette, print-quality graphic design"
  },
  Logo: {
    size: [1024, 1024], what: "a professional brand logo",
    style: "simple memorable mark, flat vector look, centered on a plain solid background with generous padding, 2-3 colors, clean geometric shapes, no photo realism, no clutter; if a name is given the lettering is part of the logo"
  },
  Thumbnail: {
    size: [1024, 576], what: "a high-impact video thumbnail",
    style: "16:9, one expressive main subject in close-up, vivid saturated colors, strong contrast, dramatic lighting, large bold short text (at most 3 words) on one side, uncluttered background"
  },
  "Social Post": {
    size: [832, 1040], what: "a polished social media post graphic",
    style: "4:5 portrait, eye-catching on-brand color palette, one clear short headline, modern layout, plenty of breathing room"
  },
  "TCG Card": {
    size: [720, 1008], what: "a collectible trading card",
    style: "portrait card with an ornate decorative border and frame, central character or creature artwork, title banner on top, stat boxes and a text area at the bottom, rich detailed fantasy illustration"
  },
  Wallpaper: {
    size: [576, 1024], what: "a vertical phone wallpaper",
    style: "9:16, no text, immersive scenery or abstract art, cinematic lighting, depth, harmonious colors, high detail, calm empty areas near the top and bottom for the clock and icons"
  },
  Banner: {
    size: [1280, 448], what: "a wide web banner",
    style: "horizontal composition, subject on one side and clean empty space on the other for text, one short headline, consistent brand colors, modern style"
  },
  "Profile Pic": {
    size: [768, 768], what: "a profile picture",
    style: "centered head-and-shoulders portrait or emblem, clean simple background, strong silhouette, expressive, readable at small sizes"
  }
};
const DEFAULT_TOOL = { size: [1024, 1024], what: "an image", style: "" };
const toolInfo = (tool) => (Object.prototype.hasOwnProperty.call(TOOLS, tool) ? TOOLS[tool] : DEFAULT_TOOL);

export function imageAvailable(env) {
  return typeof env?.AI?.run === "function";
}

export function imageModel(env) {
  const key = String(env?.IMAGE_MODEL || "").trim();
  const chosen = Object.prototype.hasOwnProperty.call(IMAGE.models, key) ? key : IMAGE.defaultModel;
  return { key: chosen, ...IMAGE.models[chosen] };
}

const clamp = (text) => text.slice(0, IMAGE.promptMaxChars);

export function fallbackImagePrompt(message, tool) {
  const t = toolInfo(tool);
  return clamp(t.style ? `${t.what}. ${t.style}. Subject: ${message}` : message);
}

// Model gambar jauh lebih baik dengan prompt bahasa Inggris yang deskriptif dan spesifik per jenis desain.
// Bila penerjemah (teks AI) gagal, pakai prompt cadangan: pembuatan gambar tidak boleh ikut gagal.
export async function buildImagePrompt(message, tool, env) {
  const t = toolInfo(tool);
  const instruction = `Rewrite the request below as ONE English prompt for a text-to-image model.
Output only the prompt: 60-110 words, no quotes around it, no explanations, no markdown.
It must read as ${t.what}.${t.style ? ` Apply this direction: ${t.style}.` : ""}
Describe the main subject, art style, colors, lighting, composition and mood concretely.
If the request contains text that must appear in the image (a title, a name, a price), keep it EXACTLY as written, in double quotes, and describe it as large, clean, correctly spelled lettering. Use at most two short text elements. Do not add text the user did not ask for.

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

function buildInput(model, prompt, size) {
  if (model.kind === "flux2") {
    // FLUX.2 di Workers AI menerima multipart/form-data, bahkan hanya untuk prompt.
    const form = new FormData();
    form.append("prompt", prompt);
    form.append("width", String(size[0]));
    form.append("height", String(size[1]));
    const wrapped = new Response(form);
    return { multipart: { body: wrapped.body, contentType: wrapped.headers.get("content-type") } };
  }
  if (model.kind === "leonardo") {
    return { prompt, width: size[0], height: size[1], num_steps: model.steps, guidance: model.guidance, negative_prompt: IMAGE.negativePrompt };
  }
  return { prompt, steps: model.steps }; // schnell: ukuran tidak bisa diatur
}

const MAX_BYTES = 6_000_000;

// Hasil model bisa {image: base64}, string base64, atau aliran byte (ReadableStream/Response/ArrayBuffer).
async function toBase64(out) {
  if (typeof out === "string") return out;
  if (out && typeof out === "object" && typeof out.image === "string") return out.image;
  let buf;
  if (out instanceof Response) buf = await out.arrayBuffer();
  else if (out instanceof ArrayBuffer || ArrayBuffer.isView(out) || out instanceof Blob || (typeof ReadableStream !== "undefined" && out instanceof ReadableStream)) {
    buf = await new Response(out).arrayBuffer();
  } else return null;
  const bytes = new Uint8Array(buf);
  if (bytes.length === 0 || bytes.length > MAX_BYTES) return null;
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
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

// Mengembalikan { ok:true, image, model, width, height } atau { ok:false, label }.
export async function generateImage(prompt, env, opts = {}) {
  const timeoutMs = opts.timeoutMs ?? IMAGE.timeoutMs;
  const model = imageModel(env);
  const size = toolInfo(opts.tool).size;
  let timer;
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(Object.assign(new Error("timeout"), { name: "TimeoutError" })), timeoutMs);
    });
    const work = (async () => toBase64(await env.AI.run(model.id, buildInput(model, prompt, size))))();
    const b64 = await Promise.race([work, timeout]);
    if (typeof b64 !== "string" || b64.length < 8 || b64.length > IMAGE.maxBase64Chars || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) {
      throw new Error("invalid image");
    }
    const mime = sniffMime(b64);
    if (!mime) throw new Error("invalid image");
    const sized = model.kind !== "schnell";
    return { ok: true, image: `data:${mime};base64,${b64}`, model: model.label, width: sized ? size[0] : null, height: sized ? size[1] : null };
  } catch (err) {
    // Detail error hanya di log server.
    console.error("[workers-ai]", err?.message || err);
    return { ok: false, label: errorLabel(err) };
  } finally {
    clearTimeout(timer);
  }
}
