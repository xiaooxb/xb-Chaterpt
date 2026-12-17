import test from 'node:test';
import assert from 'node:assert/strict';

// --- stub browser minimal ---
const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
globalThis.localStorage = store();
globalThis.sessionStorage = store();
globalThis.setInterval = () => 0;
const handlers = {};
const fetchCalls = [];
const designBodies = [];
let inputValue = '';
let codeValue = '';
const appEl = { innerHTML: '' };
globalThis.document = {
  documentElement: { style: { setProperty() {} } },
  body: { className: '' },
  getElementById: (id) => (id === 'app' ? appEl : id === 'in' ? { value: inputValue } : id === 'cd' ? { value: codeValue } : null),
  addEventListener: (type, fn) => { handlers[type] = fn; }
};
globalThis.fetch = async (url, opts) => {
  fetchCalls.push(String(url));
  if (String(url) === '/api/health') return new Response(JSON.stringify({ status: 'online', ai: { mode: 'demo', providers: [] } }), { status: 200 });
  if (String(url) === '/api/ai/design') {
    designBodies.push(JSON.parse(opts.body));
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080"><rect width="1080" height="1080" fill="#f90"/><text x="540" y="540">Es "Jeruk" <\'x\'></text></svg>';
    return new Response(JSON.stringify({ mode: 'live', provider: 'gemini', model: 'm', ratio: designBodies.at(-1).ratio, reply: 'Desain berhasil dibuat.', svg }), { status: 200 });
  }
  return new Response(JSON.stringify({ mode: 'demo', reason: 'not_configured', provider: 'demo', model: 'demo', reply: '[MODE DEMO] <b>x</b>' }), { status: 200 });
};

await import('../public/js/app.js');
const { S } = await import('../public/js/state.js');
await new Promise((r) => setTimeout(r, 20));

const tap = (a, k) => handlers.click({ target: { closest: () => ({ dataset: { a, k } }) }, preventDefault() {} });
const tick = () => new Promise((r) => setTimeout(r, 20));

test('welcome tampil dan status mengikuti /api/health (bukan LIVE AI palsu)', () => {
  assert.match(appEl.innerHTML, /SYSTEM READY/);
  assert.match(appEl.innerHTML, /DEMO MODE/);
  assert.doesNotMatch(appEl.innerHTML, /LIVE AI/);
});

test('ada 6 kode berbeda, 6 digit', () => {
  assert.equal(S.codes.length, 6);
  assert.equal(new Set(S.codes).size, 6);
  assert.ok(S.codes.every((c) => /^\d{6}$/.test(c)));
});

test('navigasi tidak mengirim request AI', async () => {
  tap('play'); assert.match(appEl.innerHTML, /ACCESS CODE/);
  codeValue = '000000'; tap('login'); assert.match(appEl.innerHTML, /Kode tidak valid/);
  codeValue = '12'; tap('login'); assert.match(appEl.innerHTML, /6 digit/);
  tap('getcode'); assert.match(appEl.innerHTML, /GET THE CODE/);
  tap('back');
  assert.equal(fetchCalls.filter((u) => u.startsWith('/api/ai/')).length, 0);
});

test('keenam kode berfungsi untuk login, dashboard punya 4 modul', () => {
  for (const code of S.codes) {
    S.unlocked = false; S.page = 'access'; S.hist = [];
    codeValue = code; tap('login');
    assert.equal(S.page, 'dashboard', `kode ${code} harus berhasil`);
  }
  assert.equal((appEl.innerHTML.match(/data-a="mod"/g) || []).length, 4);
});

test('semua modul terbuka, Back berfungsi', () => {
  for (const k of ['general', 'code', 'roblox', 'creative']) {
    tap('home'); tap('mod', k);
    assert.equal(S.page, 'module'); assert.equal(S.mod, k);
  }
  tap('back'); assert.equal(S.page, 'dashboard');
});

test('input berisi </textarea><script> tidak merusak HTML (XSS/escape)', () => {
  tap('mod', 'code');
  inputValue = '</textarea><script>alert(1)</script>';
  tap('tool', 'API');
  assert.doesNotMatch(appEl.innerHTML, /<script>alert/);
  assert.match(appEl.innerHTML, /&lt;\/textarea&gt;&lt;script&gt;/);
});

test('Generate: kirim input mentah ke backend & tandai mode demo', async () => {
  inputValue = 'buat API login';
  tap('gen'); await tick();
  const call = fetchCalls.filter((u) => u.startsWith('/api/ai/'));
  assert.equal(call.length, 1);
  assert.match(appEl.innerHTML, /BUKAN jawaban AI/);
  assert.match(appEl.innerHTML, /&lt;b&gt;x&lt;\/b&gt;/); // output di-escape
});

test('Generate dengan input kosong tidak memanggil backend', async () => {
  const before = fetchCalls.length;
  inputValue = '   '; tap('gen'); await tick();
  assert.equal(fetchCalls.length, before);
  assert.match(appEl.innerHTML, /Tulis permintaan dulu/);
});

test('tema & bentuk tombol tersimpan lokal; lock kembali ke welcome', () => {
  tap('settings'); tap('theme', 'Red'); tap('shape', 'pill');
  assert.equal(S.theme, 'Red'); assert.equal(localStorage.getItem('xb.theme'), '"Red"');
  tap('lock'); assert.equal(S.page, 'welcome'); assert.equal(S.unlocked, false);
});

test('tombol Buat Gambar & pilihan ukuran hanya di Creative Studio', () => {
  S.unlocked = true; S.page = 'dashboard'; S.hist = [];
  tap('mod', 'general');
  assert.doesNotMatch(appEl.innerHTML, /data-a="genimg"/);
  tap('home'); tap('mod', 'creative');
  assert.match(appEl.innerHTML, /data-a="genimg"/);
  assert.equal((appEl.innerHTML.match(/data-a="ratio"/g) || []).length, 3);
});

test('Buat Gambar: input kosong tidak memanggil backend', async () => {
  const before = designBodies.length;
  inputValue = ' '; tap('genimg'); await tick();
  assert.equal(designBodies.length, before);
  assert.match(appEl.innerHTML, /Tulis deskripsi desain dulu/);
});

test('Buat Gambar: kirim ratio terpilih, tampilkan <img> data URI aman + tombol unduh', async () => {
  tap('ratio', 'square');
  inputValue = 'Poster es jeruk segar pak Aldis';
  tap('genimg'); await tick();
  assert.equal(designBodies.at(-1).ratio, 'square');
  assert.equal(designBodies.at(-1).message, 'Poster es jeruk segar pak Aldis');
  assert.match(appEl.innerHTML, /<img class="poster"[^>]*src="data:image\/svg\+xml;charset=utf-8,%3Csvg/);
  assert.doesNotMatch(appEl.innerHTML, /src="[^"]*"[^>]*"[^>]*<svg/);   // svg mentah tidak bocor ke HTML
  assert.match(appEl.innerHTML, /data-a="dlsvg"/);
  assert.match(appEl.innerHTML, /data-a="dlpng"/);
  assert.match(appEl.innerHTML, /aspect-ratio:2160\/2160/);
});

test('pindah modul membersihkan pratinjau; SVG rusak memunculkan pesan', async () => {
  tap('home'); tap('mod', 'creative');
  assert.equal(S.svg, null);
  S.svg = '<svg/>'; S.svgRatio = 'portrait'; render_();
  handlers.error({ target: { classList: { contains: (c) => c === 'poster' } } });
  assert.equal(S.svg, null);
  assert.match(appEl.innerHTML, /SVG dari AI rusak/);
});
function render_() { tap('settings'); tap('back'); }
