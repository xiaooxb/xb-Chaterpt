import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { sanitizeSvg, buildSvgPrompt } from '../src/svg.js';

const assets = { fetch: async () => new Response('static', { status: 200 }) };
let ipN = 0;
const nextIp = () => `10.0.0.${++ipN}`;

function post(body, { ip = nextIp(), origin, raw } = {}) {
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip };
  if (origin) headers.Origin = origin;
  return new Request('https://app.test/api/ai/chat', { method: 'POST', headers, body: raw ?? JSON.stringify(body) });
}

const realFetch = globalThis.fetch;
test.afterEach(() => { globalThis.fetch = realFetch; });

test('health: mode demo tanpa API key', async () => {
  const res = await worker.fetch(new Request('https://app.test/api/health'), { ASSETS: assets });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.status, 'online');
  assert.equal(data.ai.mode, 'demo');
  assert.deepEqual(data.ai.providers, []);
});

test('health: mode live bila key ada, key tidak bocor', async () => {
  const res = await worker.fetch(new Request('https://app.test/api/health'), { ASSETS: assets, GEMINI_API_KEY: 'SECRET123' });
  const text = await res.text();
  assert.equal(JSON.parse(text).ai.mode, 'live');
  assert.ok(!text.includes('SECRET123'));
});

test('validasi: pesan kosong, JSON rusak, terlalu panjang, modul/provider salah', async () => {
  const env = { ASSETS: assets };
  assert.equal((await worker.fetch(post({ message: '  ' }), env)).status, 400);
  assert.equal((await worker.fetch(post(null, { raw: '{bukan json' }), env)).status, 400);
  assert.equal((await worker.fetch(post({ message: 'x'.repeat(10001) }), env)).status, 413);
  assert.equal((await worker.fetch(post({ message: 'hai', module: 'hack' }), env)).status, 400);
  assert.equal((await worker.fetch(post({ message: 'hai', provider: '__proto__' }), env)).status, 400);
  assert.equal((await worker.fetch(post({ message: 123 }), env)).status, 400);
});

test('tanpa API key: respons demo dengan label jelas', async () => {
  const res = await worker.fetch(post({ message: 'halo', module: 'general' }), { ASSETS: assets });
  const data = await res.json();
  assert.equal(data.mode, 'demo');
  assert.equal(data.reason, 'not_configured');
  assert.match(data.reply, /MODE DEMO/);
});

test('provider gagal: fallback demo, detail upstream tidak bocor', async () => {
  globalThis.fetch = async () => new Response('UPSTREAM-SECRET-DETAIL key=abc', { status: 500 });
  const res = await worker.fetch(post({ message: 'halo' }), { ASSETS: assets, GEMINI_API_KEY: 'k' });
  const text = await res.text();
  const data = JSON.parse(text);
  assert.equal(data.mode, 'demo');
  assert.equal(data.reason, 'providers_failed');
  assert.deepEqual(data.failed, ['gemini']);
  assert.deepEqual(data.errors, ['gemini: HTTP 500']);
  assert.ok(!text.includes('UPSTREAM-SECRET-DETAIL'));
});

test('provider sukses: mode live, fallback ke provider berikutnya', async () => {
  const seen = [];
  globalThis.fetch = async (url) => {
    seen.push(String(url));
    if (String(url).includes('googleapis')) return new Response('x', { status: 429 });
    return new Response(JSON.stringify({ choices: [{ message: { content: 'jawaban groq' } }] }), { status: 200 });
  };
  const res = await worker.fetch(post({ message: 'halo' }), { ASSETS: assets, GEMINI_API_KEY: 'a', GROQ_API_KEY: 'b' });
  const data = await res.json();
  assert.equal(data.mode, 'live');
  assert.equal(data.provider, 'groq');
  assert.equal(data.reply, 'jawaban groq');
  assert.equal(seen.length, 2);
});

test('model bisa diganti lewat env', async () => {
  let called;
  globalThis.fetch = async (url) => { called = String(url); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }), { status: 200 }); };
  await worker.fetch(post({ message: 'halo' }), { ASSETS: assets, GEMINI_API_KEY: 'a', GEMINI_MODEL: 'model-custom' });
  assert.match(called, /models\/model-custom:generateContent/);
});

test('origin asing ditolak (403), origin terdaftar diizinkan', async () => {
  const env = { ASSETS: assets };
  assert.equal((await worker.fetch(post({ message: 'hai' }, { origin: 'https://evil.test' }), env)).status, 403);
  assert.equal((await worker.fetch(post({ message: 'hai' }, { origin: 'https://app.test' }), env)).status, 200);
  const ok = await worker.fetch(post({ message: 'hai' }, { origin: 'https://ok.test' }), { ...env, ALLOWED_ORIGINS: 'https://ok.test' });
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('Access-Control-Allow-Origin'), 'https://ok.test');
});

test('rate limit: request ke-21 dari IP sama dapat 429', async () => {
  const env = { ASSETS: assets };
  const ip = nextIp();
  let last;
  for (let i = 0; i < 21; i++) last = await worker.fetch(post({ message: 'hai' }, { ip }), env);
  assert.equal(last.status, 429);
  assert.ok(Number(last.headers.get('Retry-After')) >= 1);
});

test('endpoint tak dikenal 404; non-API diteruskan ke aset', async () => {
  const env = { ASSETS: assets };
  assert.equal((await worker.fetch(new Request('https://app.test/api/nope'), env)).status, 404);
  assert.equal(await (await worker.fetch(new Request('https://app.test/'), env)).text(), 'static');
});

test('HTTP 503: dicoba ulang sekali, lalu sukses', async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    if (calls === 1) return new Response('busy', { status: 503 });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }), { status: 200 });
  };
  const data = await (await worker.fetch(post({ message: 'halo' }), { ASSETS: assets, GEMINI_API_KEY: 'k' })).json();
  assert.equal(calls, 2);
  assert.equal(data.mode, 'live');
});

test('HTTP 503 terus-menerus: berhenti setelah 2 percobaan, label error muncul', async () => {
  let calls = 0;
  globalThis.fetch = async () => { calls++; return new Response('busy', { status: 503 }); };
  const data = await (await worker.fetch(post({ message: 'halo' }), { ASSETS: assets, GEMINI_API_KEY: 'k' })).json();
  assert.equal(calls, 2);
  assert.deepEqual(data.errors, ['gemini: HTTP 503']);
});

test('balasan demo menampilkan pesan asli, bukan prompt internal', async () => {
  const res = await worker.fetch(post({ message: 'pesan asli saya', module: 'general', tool: 'Translation' }), { ASSETS: assets });
  const data = await res.json();
  assert.match(data.reply, /pesan asli saya/);
  assert.doesNotMatch(data.reply, /asisten AI untuk modul/);
});

// ---------- Creative Studio: gambar SVG ----------
const designReq = (body, ip = nextIp()) => new Request('https://app.test/api/ai/design', {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip }, body: JSON.stringify(body)
});
const geminiSays = (text) => async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 });
const envLive = { ASSETS: assets, GEMINI_API_KEY: 'k' };

const DIRTY = '```svg\n<svg width="10" height="10" onload="alert(1)"><script>alert(1)</script>' +
  '<rect width="5" height="5" fill="url(http://evil.test/x)" onclick="x()"/>' +
  '<image href="https://evil.test/a.png"/><a xlink:href="javascript:alert(1)"><text x="1" y="2">Es & Jeruk</text></a>' +
  '<foreignObject><div>x</div></foreignObject><circle r="1" fill="url(#g)"/></svg>\n```';

test('sanitizeSvg: buang skrip/handler/gambar/URL luar, perbaiki &, paksa viewBox', () => {
  const svg = sanitizeSvg(DIRTY, 'portrait');
  assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.match(svg, /viewBox="0 0 900 1200"/);
  for (const bad of ['<script', 'onload', 'onclick', 'evil.test', '<image', 'foreignObject', 'javascript:', 'alert']) {
    assert.ok(!svg.includes(bad), `tidak boleh ada: ${bad}`);
  }
  assert.match(svg, /Es &amp; Jeruk/);
  assert.match(svg, /url\(#g\)/);       // referensi lokal tetap
  assert.match(svg, /<text x="1" y="2">/);
});

test('sanitizeSvg: tanpa <svg>, tag tidak seimbang, atau terlalu besar → null', () => {
  assert.equal(sanitizeSvg('maaf, saya tidak bisa', 'portrait'), null);
  assert.equal(sanitizeSvg('<svg><g><rect></g></svg>', 'portrait'), null);
  assert.equal(sanitizeSvg(`<svg>${'<rect/>'.repeat(40000)}</svg>`, 'portrait'), null);
  assert.equal(sanitizeSvg(undefined, 'portrait'), null);
});

test('buildSvgPrompt memuat ukuran kanvas sesuai rasio', () => {
  assert.match(buildSvgPrompt('x', 'Poster', 'landscape'), /viewBox="0 0 1280 720"/);
  assert.match(buildSvgPrompt('x', 'Poster', 'square'), /1080x1080/);
});

test('design: sukses → svg bersih, bukan balasan mentah', async () => {
  globalThis.fetch = geminiSays(DIRTY);
  const data = await (await worker.fetch(designReq({ message: 'poster es jeruk', module: 'creative', tool: 'Poster', ratio: 'square' }), envLive)).json();
  assert.equal(data.mode, 'live');
  assert.equal(data.ratio, 'square');
  assert.match(data.svg, /viewBox="0 0 1080 1080"/);
  assert.equal(data.reply, 'Desain berhasil dibuat.');
  assert.ok(!data.svg.includes('<script'));
});

test('design: prompt ke model memuat permintaan & ukuran', async () => {
  let sent;
  globalThis.fetch = async (url, opts) => { sent = JSON.parse(opts.body).contents[0].parts[0].text; return geminiSays('<svg></svg>')(); };
  await worker.fetch(designReq({ message: 'Es Jeruk Segar Pak Aldis', ratio: 'landscape' }), envLive);
  assert.match(sent, /Es Jeruk Segar Pak Aldis/);
  assert.match(sent, /viewBox="0 0 1280 720"/);
});

test('design: model tidak menghasilkan SVG → svg null dengan pesan jelas', async () => {
  globalThis.fetch = geminiSays('Berikut ide poster: warna oranye...');
  const data = await (await worker.fetch(designReq({ message: 'poster' }), envLive)).json();
  assert.equal(data.mode, 'live');
  assert.equal(data.svg, null);
  assert.match(data.reply, /tidak menghasilkan SVG yang valid/);
});

test('design: tanpa API key → demo, tanpa svg; rasio tak dikenal → 400', async () => {
  const demo = await (await worker.fetch(designReq({ message: 'poster' }), { ASSETS: assets })).json();
  assert.equal(demo.mode, 'demo');
  assert.equal(demo.svg, null);
  assert.equal((await worker.fetch(designReq({ message: 'poster', ratio: 'giant' }), envLive)).status, 400);
  assert.equal((await worker.fetch(designReq({ message: 'poster', ratio: '__proto__' }), envLive)).status, 400);
});
