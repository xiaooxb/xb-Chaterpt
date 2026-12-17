import { RATIOS, MAX_SVG_CHARS } from "./config.js";

export function buildSvgPrompt(message, tool, ratio) {
  const { w, h } = RATIOS[ratio] || RATIOS.portrait;
  const kind = tool ? ` Design type: ${tool}.` : "";
  return `You are a professional graphic designer who outputs ONLY valid SVG code.
Create a finished, good-looking design as ONE self-contained SVG.${kind}

Strict rules:
- Output ONLY the SVG code. It must start with <svg and end with </svg>. No markdown fences, no explanations.
- Use viewBox="0 0 ${w} ${h}" (canvas ${w}x${h}).
- Self-contained: no <image>, no external fonts/links/URLs, no scripts, no animation, no foreignObject.
- Use only basic shapes, paths, gradients (linearGradient/radialGradient), simple filters, and <text>.
- Fonts: generic families only (sans-serif, serif, Georgia, Arial). Keep all text inside the canvas with margins. Use text-anchor="middle" for centered text and split long titles into several <text> lines.
- Escape special characters in text (&amp; &lt;).
- Composition: strong gradient background, one clear main illustration built from simple shapes, a large readable headline, optional subtitle/price/call-to-action, decorative elements. High contrast, balanced spacing.
- Keep it compact: at most about 120 elements.
- Write all visible text in the same language as the request, spelled exactly as given.

Design request:
${message}`;
}

const BLOCKED = "script|foreignObject|iframe|embed|object|audio|video|canvas|animate|animateTransform|animateMotion|set|image";

// Cek struktur tag seimbang (SVG yang rusak tidak bisa tampil sebagai gambar).
function isBalanced(markup) {
  const stack = [];
  const re = /<(\/?)([a-zA-Z][\w:.-]*)\b[^>]*?(\/?)>/g;
  let m;
  while ((m = re.exec(markup))) {
    const [, closing, name, selfClosing] = m;
    if (selfClosing) continue;
    if (closing) {
      if (stack.pop() !== name) return false;
    } else {
      stack.push(name);
    }
  }
  return stack.length === 0;
}

// Ambil SVG dari balasan model dan bersihkan. Mengembalikan string SVG atau null.
// Lapisan utama keamanan: tampilan memakai <img> (skrip tidak jalan). Ini pertahanan tambahan
// untuk file SVG yang diunduh.
export function sanitizeSvg(raw, ratio) {
  if (typeof raw !== "string") return null;
  let text = raw.replace(/```(?:svg|xml|html)?/gi, "");
  const start = text.search(/<svg[\s>]/i);
  const end = text.toLowerCase().lastIndexOf("</svg>");
  if (start === -1 || end === -1 || end < start) return null;
  text = text.slice(start, end + 6);

  const open = text.match(/^<svg\b[^>]*>/i);
  if (!open || /\/>$/.test(open[0])) return null;
  let inner = text.slice(open[0].length, text.length - 6);

  inner = inner
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!(?:DOCTYPE|ENTITY)[^>]*>/gi, "")
    .replace(new RegExp(`<(${BLOCKED})\\b[^>]*?(?<!\\/)>[\\s\\S]*?<\\/\\1\\s*>`, "gi"), "")
    .replace(new RegExp(`<(?:${BLOCKED})\\b[^>]*\\/>`, "gi"), "")
    .replace(new RegExp(`<\\/?(?:${BLOCKED})\\b[^>]*>`, "gi"), "")
    .replace(/<\/?a\b[^>]*>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s+(?:xlink:)?href\s*=\s*(?:"(?!#)[^"]*"|'(?!#)[^']*')/gi, "")
    .replace(/javascript:/gi, "")
    .replace(/@import[^;<]*;?/gi, "")
    .replace(/url\(\s*(?!['"]?(?:#|data:))[^)]*\)/gi, "none")
    .replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);)/gi, "&amp;");

  if (!isBalanced(inner)) return null;

  const { w, h } = RATIOS[ratio] || RATIOS.portrait;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" font-family="'Segoe UI', Roboto, Arial, sans-serif">${inner}</svg>`;
  return svg.length > MAX_SVG_CHARS ? null : svg;
}
