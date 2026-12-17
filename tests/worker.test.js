import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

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
