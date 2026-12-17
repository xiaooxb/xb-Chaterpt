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
const adminBodies = [];
let designMode = 'on';
let admValue = '';
let inputValue = '';
let codeValue = '';
const appEl = { innerHTML: '' };
globalThis.document = {
  documentElement: { style: { setProperty() {} } },
  body: { className: '' },
  getElementById: (id) => (id === 'app' ? appEl : id === 'in' ? { value: inputValue } : id === 'cd' ? { value: codeValue } : id === 'adm' ? { value: admValue } : null),
  addEventListener: (type, fn) => { handlers[type] = fn; }
};
globalThis.fetch = async (url, opts) => {
  fetchCalls.push(String(url));
  if (String(url) === '/api/health') return new Response(JSON.stringify({ status: 'online', ai: { mode: 'demo', providers: [] } }), { status: 200 });
  if (String(url) === '/api/auth/admin') {
    const b = JSON.parse(opts.body);
    adminBodies.push(b);
    return (b.token === 'TEST-OK' || b.token === '246810') ? new Response(JSON.stringify({ ok: true }), { status: 200 }) : new Response(JSON.stringify({ error: 'Token tidak valid.' }), { status: 401 });
  }
  if (String(url) === '/api/ai/design') {
    designBodies.push(JSON.parse(opts.body));
    if (designMode === 'off') return new Response(JSON.stringify({ mode: 'demo', reason: 'not_configured', image: null }), { status: 200 });
    return new Response(JSON.stringify({ mode: 'live', provider: 'workers-ai', model: 'flux-2-klein-4b', width: 768, height: 1024, image: 'data:image/jpeg;base64,/9j/4AAQ', prompt: 'An orange poster "Es Jeruk"', enhanced: true }), { status: 200 });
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
  codeValue = '000000'; tap('login'); await tick(); assert.match(appEl.innerHTML, /Kode tidak valid/);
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

const { render } = await import('../public/js/render.js');
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{25B6}\u{2139}\u{23E9}-\u{23FF}]/u;

test('tidak ada emoji di tampilan mana pun; ikon vektor (svg) dipakai', () => {
  S.unlocked = true;
  const pages = [['welcome'], ['about'], ['access'], ['admin'], ['codes'], ['codeview'], ['dashboard'], ['settings'], ['module', 'general'], ['module', 'code'], ['module', 'roblox'], ['module', 'creative']];
  for (const [page, mod] of pages) {
    S.page = page; S.mod = mod || null; S.tool = null; S.info = null; S.chk = [true, true, true];
    render();
    assert.doesNotMatch(appEl.innerHTML, EMOJI, `emoji ditemukan di halaman ${page} ${mod || ''}`);
    if (page !== 'about') assert.match(appEl.innerHTML, /<svg/, `halaman ${page}`);
  }
  S.page = 'module'; S.mod = 'roblox'; S.tool = 'Script'; S.info = 'Script'; render();
  assert.doesNotMatch(appEl.innerHTML, EMOJI);
  S.info = null; S.chk = [false, false, false]; S.unlocked = false;
});

test('Creative Studio: hanya tombol Buat Gambar (tanpa Generate/Copy biasa)', () => {
  S.unlocked = true; S.page = 'dashboard'; S.hist = [];
  tap('mod', 'general');
  assert.match(appEl.innerHTML, /data-a="gen"/);
  assert.match(appEl.innerHTML, /data-a="copy"/);
  assert.doesNotMatch(appEl.innerHTML, /data-a="genimg"/);
  tap('home'); tap('mod', 'creative');
  assert.match(appEl.innerHTML, /data-a="genimg"/);
  assert.doesNotMatch(appEl.innerHTML, /data-a="gen"/);
  assert.doesNotMatch(appEl.innerHTML, /data-a="copy"/);
  assert.doesNotMatch(appEl.innerHTML, /data-a="ratio"/);
  assert.match(appEl.innerHTML, /data-a="paste"/);
  assert.match(appEl.innerHTML, /data-a="clear"/);
});

test('Buat Gambar: input kosong tidak memanggil backend', async () => {
  const before = designBodies.length;
  inputValue = ' '; tap('genimg'); await tick();
  assert.equal(designBodies.length, before);
  assert.match(appEl.innerHTML, /Tulis deskripsi gambar dulu/);
});

test('Buat Gambar: tampilkan <img> hasil, prompt (di-escape) dan tombol unduh', async () => {
  tap('tool', 'Poster');
  inputValue = 'Poster es jeruk segar pak Aldis';
  tap('genimg'); await tick();
  assert.equal(designBodies.at(-1).message, 'Poster es jeruk segar pak Aldis');
  assert.equal(designBodies.at(-1).tool, 'Poster');
  assert.equal(designBodies.at(-1).module, 'creative');
  assert.ok(!('ratio' in designBodies.at(-1)));
  assert.match(appEl.innerHTML, /<img class="poster"[^>]*src="data:image\/jpeg;base64,\/9j\/4AAQ"/);
  assert.match(appEl.innerHTML, /data-a="dlimg"/);
  assert.match(appEl.innerHTML, /Prompt yang dipakai \(diterjemahkan AI\)/);
  assert.match(appEl.innerHTML, /&quot;Es Jeruk&quot;/);
  assert.match(appEl.innerHTML, /Provider: workers-ai · flux-2-klein-4b · 768×1024/);
  assert.match(appEl.innerHTML, /aspect-ratio:768\/1024/);
});

test('pindah modul membersihkan gambar; gambar rusak memunculkan pesan', () => {
  tap('home'); tap('mod', 'creative');
  assert.equal(S.img, null);
  S.img = 'data:image/jpeg;base64,/9j/4AAQ'; tap('settings'); tap('back');
  assert.match(appEl.innerHTML, /class="poster"/);
  handlers.error({ target: { classList: { contains: (c) => c === 'poster' } } });
  assert.equal(S.img, null);
  assert.match(appEl.innerHTML, /Gambar tidak bisa ditampilkan/);
});

test('Buat Gambar: pembuat gambar belum aktif → pesan jelas, tanpa gambar', async () => {
  designMode = 'off';
  inputValue = 'logo kopi'; tap('genimg'); await tick();
  assert.equal(S.img, null);
  assert.match(appEl.innerHTML, /Pembuat gambar belum aktif/);
  designMode = 'on';
});

test('login admin: token salah ditolak, token benar masuk dengan badge ADMIN, kunci menghapusnya', async () => {
  S.unlocked = false; S.admin = false; S.page = 'access'; S.hist = [];
  tap('admin');
  assert.equal(S.page, 'admin');
  assert.match(appEl.innerHTML, /id="adm"/);
  assert.match(appEl.innerHTML, /type="password"/);

  const base = adminBodies.length;
  admValue = ''; tap('adminlogin'); await tick();
  assert.match(appEl.innerHTML, /Masukkan token admin/);
  assert.equal(adminBodies.length, base);

  admValue = 'SALAH'; tap('adminlogin'); await tick();
  assert.equal(S.unlocked, false);
  assert.match(appEl.innerHTML, /Token tidak valid/);

  admValue = 'TEST-OK'; tap('adminlogin'); await tick();
  assert.equal(S.unlocked, true);
  assert.equal(S.admin, true);
  assert.equal(S.page, 'dashboard');
  assert.match(appEl.innerHTML, /ADMIN/);
  assert.deepEqual(adminBodies.slice(base).map((b) => b.token), ['SALAH', 'TEST-OK']);

  tap('lock');
  assert.equal(S.admin, false);
  assert.doesNotMatch(appEl.innerHTML, /badge/);
});

test('kotak ACCESS CODE biasa: kode tetap pemilik diperiksa ke server, kode demo tidak', async () => {
  S.unlocked = false; S.admin = false; S.page = 'access'; S.hist = [];
  const before = adminBodies.length;
  codeValue = S.codes[0]; tap('login');
  assert.equal(S.unlocked, true);
  assert.equal(S.admin, false);                       // kode demo: tanpa panggilan server
  assert.equal(adminBodies.length, before);

  S.unlocked = false; S.page = 'access'; S.hist = [];
  codeValue = '246810'; tap('login'); await tick();
  assert.equal(adminBodies.at(-1).token, '246810');
  assert.equal(S.unlocked, true);
  assert.equal(S.admin, true);
  assert.match(appEl.innerHTML, /ADMIN/);

  tap('lock');
  codeValue = '135790'; tap('play'); tap('login'); await tick();
  assert.equal(S.unlocked, false);
  assert.match(appEl.innerHTML, /Kode tidak valid/);
});

test('petunjuk isian (placeholder) berbeda per alat dan di-escape', () => {
  S.unlocked = true; S.page = 'dashboard'; S.hist = [];
  tap('mod', 'code'); tap('tool', 'Debugger');
  assert.match(appEl.innerHTML, /placeholder="Tempel kode dan pesan error lengkap/);
  tap('tool', 'API');
  assert.match(appEl.innerHTML, /placeholder="Fungsi API, data yang dikelola/);
  tap('home'); tap('mod', 'creative'); tap('tool', 'Poster');
  assert.match(appEl.innerHTML, /placeholder="Contoh: poster promo es jeruk berjudul &quot;Es Jeruk Segar Pak Aldis&quot;/);
  tap('tool', 'Logo');
  assert.match(appEl.innerHTML, /placeholder="Nama brand, bidang usaha/);
});
