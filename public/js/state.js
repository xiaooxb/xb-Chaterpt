export const GAP = 5000;
export const CODE_COUNT = 6;

export const sg = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
export const ss = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

function randomCode() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return String(100000 + (a[0] % 900000));
}

// 6 kode demo yang berbeda, bertahan selama sesi (sessionStorage) agar tidak hilang saat refresh.
// CATATAN: ini hanya demo sisi klien. Siapa pun bisa melihatnya lewat DevTools.
export function loadCodes() {
  try {
    const saved = JSON.parse(sessionStorage.getItem('xb.codes'));
    if (Array.isArray(saved) && saved.length === CODE_COUNT && saved.every((c) => /^\d{6}$/.test(c))) return saved;
  } catch (e) {}
  const set = new Set();
  while (set.size < CODE_COUNT) set.add(randomCode());
  const codes = [...set];
  try { sessionStorage.setItem('xb.codes', JSON.stringify(codes)); } catch (e) {}
  return codes;
}

export const S = {
  page: 'welcome', hist: [], mod: null, tool: null, info: null,
  inp: '', out: '', msg: '', ok: false, busy: false,
  img: null, imgW: null, imgH: null, imgPrompt: '', imgEnhanced: false, admin: false,
  theme: sg('xb.theme', 'Cyan'), bg: sg('xb.bg', '#07090f'), shape: sg('xb.shape', 'round'),
  codes: loadCodes(), chk: [false, false, false], at: [0, 0, 0], copied: false, unlocked: false,
  status: { state: 'checking', providers: [] }
};
