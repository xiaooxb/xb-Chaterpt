import { S, GAP, ss } from './state.js';
import { IDEAS, tpl } from './config.js';
import { render } from './render.js';
import { health, generate, generateImage, adminLogin } from './api.js';
import { downloadImage } from './download.js';

const readInput = () => (document.getElementById('in') || { value: S.inp }).value;

function go(p, x) { S.hist.push(S.page); S.page = p; Object.assign(S, x || {}); S.msg = ''; S.ok = false; render(); }
function back() { S.page = S.hist.pop() || (S.unlocked ? 'dashboard' : 'welcome'); S.msg = ''; S.ok = false; render(); }
function note(msg, ok = false) { S.msg = msg; S.ok = ok; }

function demoNote(data) {
  S.status.state = 'demo';
  note('Mode demo: ini BUKAN jawaban AI. ' + (data.reason === 'providers_failed' ? 'Provider AI gagal merespons' + (data.errors && data.errors.length ? ' (' + data.errors.join(', ') + ')' : '') + '.' : 'API key belum dikonfigurasi.'));
}

function imageNote(data) {
  S.status.state = 'demo';
  if (data.reason === 'providers_failed') note('Pembuat gambar gagal merespons' + (data.errors && data.errors.length ? ' (' + data.errors.join(', ') + ')' : '') + '.');
  else note('Pembuat gambar belum aktif di server (binding Workers AI belum dipasang).');
}

function copyText(text, onDone) {
  try { navigator.clipboard.writeText(text).then(onDone, onDone); } catch (x) { onDone(); }
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-a]'); if (!t) return;
  const a = t.dataset.a, k = t.dataset.k;
  if (a === 'tt') { if (!S.at[0]) S.at[0] = Date.now() + GAP; setTimeout(render, 0); return; }
  e.preventDefault();

  if (a === 'play') go('access');
  else if (a === 'about') go('about');
  else if (a === 'back') back();
  else if (a === 'getcode') go('codes');
  else if (a === 'viewcode') go('codeview', { copied: false });
  else if (a === 'copycode') copyText(S.codes[+k] || '', () => { S.copied = true; render(); });
  else if (a === 'toaccess') { S.hist = ['welcome']; S.page = 'access'; render(); }
  else if (a === 'login') {
    const v = (document.getElementById('cd') || {}).value || '';
    if (!/^\d{6}$/.test(v)) { note('Masukkan 6 digit angka.'); render(); return; }
    if (S.codes.includes(v)) { S.unlocked = true; S.hist = []; S.page = 'dashboard'; note(''); render(); return; }
    // Bukan salah satu kode demo: coba sebagai kode tetap pemilik (diperiksa di server).
    note(''); S.busy = 'login'; render();
    adminLogin(v)
      .then(() => { S.unlocked = true; S.admin = true; S.hist = []; S.page = 'dashboard'; note(''); })
      .catch((err) => { note(err.status === 429 || err.name === 'AbortError' ? (err.message || 'Permintaan timeout.') : 'Kode tidak valid.'); })
      .finally(() => { S.busy = false; render(); });
  }
  else if (a === 'home') go('dashboard');
  else if (a === 'settings') go('settings');
  else if (a === 'lock') { S.unlocked = false; S.admin = false; S.hist = []; S.page = 'welcome'; render(); }
  else if (a === 'admin') go('admin');
  else if (a === 'adminlogin') {
    const token = ((document.getElementById('adm') || {}).value || '').trim();
    if (!token) { note('Masukkan token admin.'); render(); return; }
    note(''); S.busy = 'adm'; render();
    adminLogin(token)
      .then(() => { S.unlocked = true; S.admin = true; S.hist = []; S.page = 'dashboard'; note(''); })
      .catch((err) => { note(err.name === 'AbortError' ? 'Permintaan timeout.' : (err.message || 'Koneksi backend gagal.')); })
      .finally(() => { S.busy = false; render(); });
  }
  else if (a === 'mod') go('module', { mod: k, tool: null, inp: '', out: '', info: null, img: null, imgPrompt: '' });
  else if (a === 'info') { S.inp = readInput(); S.info = k; render(); }
  else if (a === 'closeinfo') { S.info = null; render(); }
  else if (a === 'idea') { const L = IDEAS[S.tool] || []; S.inp = tpl(S.tool, +k < 0 ? '[tulis idemu di sini]' : L[+k]); S.out = ''; note(''); render(); }
  else if (a === 'tool') { S.inp = readInput(); S.tool = k; S.out = ''; S.info = null; render(); }
  else if (a === 'gen') {
    S.inp = readInput();
    if (!S.inp.trim()) { note('Tulis permintaan dulu.'); render(); return; }
    note(''); S.busy = 'txt'; render();
    // Backend yang menyusun prompt modul/alat; frontend hanya mengirim input mentah.
    generate({ message: S.inp, module: S.mod, tool: S.tool })
      .then((data) => {
        S.out = data.reply || '';
        if (data.mode === 'demo') {
          demoNote(data);
        } else {
          S.status.state = 'live';
          note(`Provider: ${data.provider} · ${data.model}`, true);
        }
      })
      .catch((err) => { S.out = ''; note(err.name === 'AbortError' ? 'Permintaan timeout.' : (err.message || 'Koneksi backend gagal.')); })
      .finally(() => { S.busy = false; render(); });
  }
  else if (a === 'genimg') {
    S.inp = readInput();
    if (!S.inp.trim()) { note('Tulis deskripsi gambar dulu.'); render(); return; }
    note(''); S.busy = 'img'; render();
    generateImage({ message: S.inp, tool: S.tool })
      .then((data) => {
        if (data.image && /^data:image\/(jpeg|png|webp);base64,/.test(data.image)) {
          S.img = data.image; S.imgW = data.width || null; S.imgH = data.height || null; S.imgPrompt = data.prompt || ''; S.imgEnhanced = !!data.enhanced; S.status.state = 'live';
          note(`Provider: ${data.provider} · ${data.model}${data.width ? ` · ${data.width}×${data.height}` : ''}`, true);
        } else {
          S.img = null; imageNote(data);
        }
      })
      .catch((err) => { note(err.name === 'AbortError' ? 'Permintaan timeout.' : (err.message || 'Koneksi backend gagal.')); })
      .finally(() => { S.busy = false; render(); });
  }
  else if (a === 'dlimg') {
    if (S.img) {
      try { downloadImage(S.img, (S.tool || 'gambar').toLowerCase().replace(/\s+/g, '-')); }
      catch (err) { note(err.message || 'Unduhan gagal.'); render(); }
    }
  }
  else if (a === 'copy') copyText(S.out || S.inp, () => {});
  else if (a === 'paste') {
    S.inp = readInput();
    if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then((x) => { S.inp += x; note(''); render(); }, () => { note('Izin clipboard ditolak. Tempel manual (tahan lama di kolom teks).'); render(); });
    else { note('Peramban tidak mendukung Paste otomatis. Tempel manual.'); render(); }
  }
  else if (a === 'clear') { S.inp = ''; S.out = ''; S.img = null; S.imgPrompt = ''; note(''); render(); }
  else if (a === 'theme') { S.theme = k; ss('xb.theme', k); render(); }
  else if (a === 'bg') { S.bg = k; ss('xb.bg', k); render(); }
  else if (a === 'shape') { S.shape = k; ss('xb.shape', k); render(); }
  else if (a === 'reset') { S.theme = 'Cyan'; S.bg = '#07090f'; S.shape = 'round'; ss('xb.theme', 'Cyan'); ss('xb.bg', '#07090f'); ss('xb.shape', 'round'); render(); }
});

document.addEventListener('change', (e) => {
  const d = e.target.dataset || {};
  if (d.c !== undefined) { const i = +d.c; S.chk[i] = true; if (i < 2) S.at[i + 1] = Date.now() + GAP; render(); }
  else if (d.bg !== undefined) { S.bg = e.target.value; ss('xb.bg', S.bg); render(); }
});

// Jika SVG dari AI tidak bisa dimuat sebagai gambar, beri tahu pengguna.
document.addEventListener('error', (e) => {
  const t = e.target;
  if (t && t.classList && t.classList.contains('poster')) { S.img = null; note('Gambar tidak bisa ditampilkan. Coba buat ulang.'); render(); }
}, true);

document.addEventListener('input', (e) => { if (e.target.id === 'in') S.inp = e.target.value; });

setInterval(() => { if (S.page === 'codes' && S.at.some((x, i) => x && !S.chk[i] && Date.now() < x + 1000)) render(); }, 500);

render();
health().then((h) => {
  if (!h) S.status.state = 'offline';
  else { S.status.state = h.ai && h.ai.mode === 'live' ? 'live' : 'demo'; S.status.providers = (h.ai && h.ai.providers) || []; }
  render();
});
