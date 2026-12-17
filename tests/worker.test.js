import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { generateImage, fallbackImagePrompt } from '../src/images.js';
import { sha256Hex } from '../src/utils.js';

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

// ---------- Creative Studio: gambar (Workers AI) ----------
const JPEG = '/9j/4AAQSkZJRgABAQEASABIAAD';
const designReq = (body, ip = nextIp()) => new Request('https://app.test/api/ai/design', {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip }, body: JSON.stringify(body)
});
const geminiSays = (text) => async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 });
const makeAI = (impl) => { const calls = []; return { calls, run: async (model, input) => { calls.push({ model, input }); return impl(model, input); } }; };

test('design: tanpa binding AI → demo, tanpa gambar', async () => {
  const data = await (await worker.fetch(designReq({ message: 'poster', module: 'creative' }), { ASSETS: assets })).json();
  assert.equal(data.mode, 'demo');
  assert.equal(data.reason, 'not_configured');
  assert.equal(data.image, null);
});

test('design: sukses → gambar data URI, prompt diterjemahkan Gemini dikirim ke FLUX', async () => {
  globalThis.fetch = geminiSays('A vivid orange juice poster, bold lettering "Es Jeruk Segar", flat style.');
  const ai = makeAI(() => ({ image: JPEG }));
  const res = await worker.fetch(designReq({ message: 'Poster es jeruk segar', module: 'creative', tool: 'Poster' }), { ASSETS: assets, GEMINI_API_KEY: 'k', AI: ai });
  const data = await res.json();
  assert.equal(data.mode, 'live');
  assert.equal(data.provider, 'workers-ai');
  assert.equal(data.model, 'flux-1-schnell');
  assert.ok(data.image.startsWith('data:image/jpeg;base64,'));
  assert.equal(data.enhanced, true);
  assert.equal(ai.calls[0].model, '@cf/black-forest-labs/flux-1-schnell');
  assert.equal(ai.calls[0].input.prompt, 'A vivid orange juice poster, bold lettering "Es Jeruk Segar", flat style.');
});

test('design: kutip pembungkus dibuang, kutip di dalam tetap', async () => {
  globalThis.fetch = geminiSays('"A poster with the title \"Es Jeruk\""');
  const ai = makeAI(() => ({ image: JPEG }));
  await worker.fetch(designReq({ message: 'x', tool: 'Poster' }), { ASSETS: assets, GEMINI_API_KEY: 'k', AI: ai });
  assert.equal(ai.calls[0].input.prompt, 'A poster with the title "Es Jeruk"');
});

test('design: penerjemah gagal (503) → tetap jadi gambar dengan prompt asli, tanpa retry', async () => {
  let calls = 0;
  globalThis.fetch = async () => { calls++; return new Response('busy', { status: 503 }); };
  const ai = makeAI(() => ({ image: JPEG }));
  const data = await (await worker.fetch(designReq({ message: 'Poster es jeruk', tool: 'Poster' }), { ASSETS: assets, GEMINI_API_KEY: 'k', AI: ai })).json();
  assert.equal(calls, 1);
  assert.equal(data.mode, 'live');
  assert.equal(data.enhanced, false);
  assert.match(ai.calls[0].input.prompt, /a poster design: Poster es jeruk/);
});

test('design: tanpa key Gemini → prompt asli; prompt dipotong maksimal 2000 karakter', async () => {
  const ai = makeAI(() => ({ image: JPEG }));
  await worker.fetch(designReq({ message: 'x'.repeat(5000), tool: 'Logo' }), { ASSETS: assets, AI: ai });
  assert.ok(ai.calls[0].input.prompt.length <= 2000);
  assert.match(fallbackImagePrompt('hai', 'Logo'), /^a minimalist logo/);
  assert.equal(fallbackImagePrompt('hai', 'Tidak Ada'), 'hai');
});

test('design: Workers AI error → demo dengan kode saja, detail tidak bocor', async () => {
  const ai = makeAI(() => { throw new Error('4006: you have used up your daily free allocation of 10,000 neurons'); });
  const res = await worker.fetch(designReq({ message: 'poster' }), { ASSETS: assets, AI: ai });
  const text = await res.text();
  const data = JSON.parse(text);
  assert.equal(data.mode, 'demo');
  assert.equal(data.reason, 'providers_failed');
  assert.deepEqual(data.errors, ['workers-ai: kode 4006']);
  assert.equal(data.image, null);
  assert.ok(!text.includes('daily free allocation'));
});

test('design: respons bukan gambar valid ditolak', async () => {
  for (const bad of [{ image: 'bukan base64!!' }, { image: 'AAAAAAAAAAAA' }, {}, null, { image: 123 }]) {
    const ai = makeAI(() => bad);
    const data = await (await worker.fetch(designReq({ message: 'poster' }), { ASSETS: assets, AI: ai })).json();
    assert.equal(data.mode, 'demo');
    assert.deepEqual(data.errors, ['workers-ai: respons tidak valid']);
  }
});

test('generateImage: timeout', async () => {
  const r = await generateImage('x', { AI: { run: () => new Promise(() => {}) } }, { timeoutMs: 20 });
  assert.deepEqual(r, { ok: false, label: 'timeout' });
});

test('design: batas 6 gambar per menit per IP (429), validasi tetap berlaku', async () => {
  const ai = makeAI(() => ({ image: JPEG }));
  const env = { ASSETS: assets, AI: ai };
  const ip = nextIp();
  const statuses = [];
  for (let i = 0; i < 7; i++) statuses.push((await worker.fetch(designReq({ message: 'poster' }, ip), env)).status);
  assert.deepEqual(statuses, [200, 200, 200, 200, 200, 200, 429]);
  assert.equal((await worker.fetch(designReq({ message: '' }), env)).status, 400);
  assert.equal((await worker.fetch(designReq({ message: 'x', module: 'hack' }), env)).status, 400);
});

// ---------- Login admin (pengujian) ----------
const TOKEN = 'TEST-TOKEN-123';
const adminReq = (body, { ip = nextIp(), origin, raw } = {}) => new Request('https://app.test/api/auth/admin', {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip, ...(origin ? { Origin: origin } : {}) }, body: raw ?? JSON.stringify(body)
});

test('admin: token benar → 200; salah/kosong/bukan string → 401', async () => {
  const env = { ASSETS: assets, ADMIN_TOKEN_SHA256: await sha256Hex(TOKEN) };
  const ok = await worker.fetch(adminReq({ token: TOKEN }), env);
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { ok: true });
  assert.equal((await worker.fetch(adminReq({ token: ` ${TOKEN} ` }), env)).status, 200); // spasi di tepi diabaikan
  for (const bad of [{ token: 'salah' }, { token: '' }, { token: 123 }, {}, { token: 'x'.repeat(500) }]) {
    const res = await worker.fetch(adminReq(bad), env);
    const text = await res.text();
    assert.equal(res.status, 401);
    assert.ok(!text.includes(TOKEN) && !text.includes(env.ADMIN_TOKEN_SHA256));
  }
});

test('admin: hash tidak dikonfigurasi/rusak → 503; JSON rusak → 400', async () => {
  assert.equal((await worker.fetch(adminReq({ token: TOKEN }), { ASSETS: assets })).status, 503);
  assert.equal((await worker.fetch(adminReq({ token: TOKEN }), { ASSETS: assets, ADMIN_TOKEN_SHA256: 'bukan-hash' })).status, 503);
  const env = { ASSETS: assets, ADMIN_TOKEN_SHA256: await sha256Hex(TOKEN) };
  assert.equal((await worker.fetch(adminReq(null, { raw: '{rusak' }), env)).status, 400);
});

test('admin: batas 5 percobaan per menit per IP; origin asing ditolak', async () => {
  const env = { ASSETS: assets, ADMIN_TOKEN_SHA256: await sha256Hex(TOKEN) };
  const ip = nextIp();
  const statuses = [];
  for (let i = 0; i < 6; i++) statuses.push((await worker.fetch(adminReq({ token: 'salah' }, { ip }), env)).status);
  assert.deepEqual(statuses, [401, 401, 401, 401, 401, 429]);
  assert.equal((await worker.fetch(adminReq({ token: TOKEN }, { origin: 'https://evil.test' }), env)).status, 403);
});

test('admin: kode tetap OWNER_CODE (Secret) berfungsi sendiri maupun bersama hash', async () => {
  const onlyOwner = { ASSETS: assets, OWNER_CODE: '246810' };
  assert.equal((await worker.fetch(adminReq({ token: '246810' }), onlyOwner)).status, 200);
  assert.equal((await worker.fetch(adminReq({ token: '000000' }), onlyOwner)).status, 401);
  assert.equal((await worker.fetch(adminReq({ token: '' }), onlyOwner)).status, 401);
  const both = { ASSETS: assets, OWNER_CODE: ' 246810 ', ADMIN_TOKEN_SHA256: await sha256Hex(TOKEN) };
  assert.equal((await worker.fetch(adminReq({ token: '246810' }), both)).status, 200);
  assert.equal((await worker.fetch(adminReq({ token: TOKEN }), both)).status, 200);
  assert.equal((await worker.fetch(adminReq({ token: '246811' }), both)).status, 401);
  assert.equal((await worker.fetch(adminReq({ token: '246810' }), { ASSETS: assets })).status, 503);
});
