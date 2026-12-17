# XB.CHATERPT

AI Multi-Purpose Command Center · XiaoXB Edition · v4.0.0

Aplikasi SPA (vanilla JS, ES modules) dengan backend Cloudflare Worker. Semua navigasi berjalan lokal di browser; hanya tombol Generate yang memanggil API.

## Struktur

```
public/                 ← frontend statis (di-serve Cloudflare)
├── index.html
├── _headers            ← CSP & security headers
├── css/style.css
└── js/
    ├── app.js          ← event handler + inisialisasi
    ├── state.js        ← state global, kode demo, localStorage
    ├── render.js       ← semua tampilan
    ├── config.js       ← data modul, tema, deskripsi alat
    ├── api.js          ← pemanggilan backend
    └── utils.js        ← esc() (escape HTML), dll.
src/                    ← backend Worker
├── index.js            ← router + validasi
├── config.js           ← versi, batas, daftar provider
├── utils.js
├── middleware/security.js   ← cek origin + rate limit
└── providers/          ← gemini, groq, openrouter, demo
tests/                  ← node:test (backend + frontend)
docs/
```

## Menjalankan lokal

```bash
npm install
cp .dev.vars.example .dev.vars   # isi minimal satu API key (opsional)
npm run dev                      # http://localhost:8787
npm test
```

Tanpa API key aplikasi berjalan dalam **mode demo**. Mode ini dilabeli jelas dan bukan jawaban AI.

## Deploy (Cloudflare Workers + static assets)

```bash
npx wrangler login
npx wrangler secret put GEMINI_API_KEY    # dan/atau GROQ_API_KEY, OPENROUTER_API_KEY
npm run deploy
```

Jangan pakai `wrangler pages deploy`. Proyek ini memakai mode Worker (`wrangler.toml` → `main`).

## Variabel lingkungan

| Nama | Fungsi |
|---|---|
| `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY` | Kunci provider (rahasia, jangan di-commit) |
| `GEMINI_MODEL`, `GROQ_MODEL`, `OPENROUTER_MODEL` | Opsional, ganti model tanpa ubah kode |
| `ALLOWED_ORIGINS` | Opsional, origin lain yang boleh memanggil API |

## API

- `GET /api/health` → `{status, version, ai:{mode:"live"|"demo", providers:[]}}`
- `POST /api/ai/design` → body `{message, module:"creative", tool?, ratio?}`; `ratio` ∈ `portrait|square|landscape`. Respons memuat `svg` (SVG yang sudah dibersihkan, atau `null`). Dipakai tombol **Buat Gambar (SVG)** di Creative Studio.
- `POST /api/ai/chat` (juga `/code`, `/design`) → body `{message, module, tool?, provider?}`; `module` ∈ `general|code|roblox|creative`. Respons memuat `mode` (`live`/`demo`), `provider`, `model`, `reply`.

## Keamanan

- Same-origin secara default; origin lain harus didaftarkan di `ALLOWED_ORIGINS`.
- Rate limit 20 permintaan/menit/IP di memori Worker (best effort). Tambahkan juga Rate Limiting Rule di dashboard Cloudflare untuk perlindungan nyata.
- Detail error provider hanya masuk log server, tidak dikirim ke pengguna.
- Semua teks dinamis di-escape sebelum masuk `innerHTML`.
- **Kode akses 6 digit hanyalah demo sisi klien**, bukan autentikasi. Siapa pun bisa melihatnya lewat DevTools. Jangan dipakai untuk melindungi sesuatu yang penting.

## Batasan saat ini

- Percakapan satu giliran (riwayat chat belum dikirim ke provider).
- Gambar di Creative Studio berupa SVG buatan AI (vektor/ilustrasi), bukan foto. Pembuat gambar sungguhan belum ada.
- Belum ada editor kode, kontrol desain lengkap, dan penyimpanan proyek.

© XiaoXB · All rights reserved
