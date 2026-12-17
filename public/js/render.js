import { MODS, THEMES, BGS, DESC, IDEAS, RATIOS, RATIO_DIMS } from './config.js';
import { S } from './state.js';
import { esc, lum } from './utils.js';

const logo=s=>`<svg width="${s}" height="${s}" viewBox="0 0 40 40"><polygon points="20,2 36,11 36,29 20,38 4,29 4,11" fill="none" stroke="var(--ac)" stroke-width="2.5"/><text x="20" y="25" text-anchor="middle" font-size="13" font-weight="800" fill="var(--ac)" font-family="system-ui">XB</text></svg>`;

function wait(i){return S.at[i]?Math.max(0,Math.ceil((S.at[i]-Date.now())/1000)):null}

function statusInfo(){
 const s=S.status.state;
 if(s==='live')return{cls:'live',txt:'LIVE AI'};
 if(s==='demo')return{cls:'',txt:'DEMO MODE'};
 if(s==='offline')return{cls:'off',txt:'OFFLINE'};
 return{cls:'',txt:'CHECKING…'};
}
export function render(){
 const R=document.documentElement.style;
 R.setProperty('--ac',THEMES[S.theme]);R.setProperty('--bg',S.bg);R.setProperty('--tx',lum(S.bg)>.6?'#10131a':'#e8edf7');
 document.body.className=S.shape==='square'?'sq':S.shape==='pill'?'pill':'';
 const m=S.mod?MODS[S.mod]:null;
 const st=statusInfo();
 const nav=S.unlocked?`<button class="btn ghost" data-a="home">🏠</button><button class="btn ghost" data-a="settings">⚙️</button><button class="btn ghost" data-a="lock">🔒</button>`:'';
 let h=`<header>${S.hist.length?'<button class="btn ghost" data-a="back">⬅️ Back</button>':''}<span class="logo">${logo(26)}XB.CHATERPT</span><span class="tag">${m&&S.page==='module'?m.i+' '+m.n:''}</span><span class="sp"></span><span class="tag"><i class="dot ${st.cls}"></i>${st.txt}</span>${nav}</header><main>`;
 const P=S.page;
 if(P==='welcome')h+=`<div class="center">${logo(96)}<div class="tag">AI MULTI-PURPOSE COMMAND CENTER · XIAOXB EDITION</div><h1>XB.CHATERPT</h1><div>VERSION 4.00 · Status: <b style="color:var(--ac)">SYSTEM READY</b></div><p class="tag">CREATE. DEVELOP. DESIGN. EXPLORE.</p><button class="btn solid" data-a="play" style="font-size:20px;padding:14px 40px">▶️ [ PLAY ]</button><div class="row" style="justify-content:center"><button class="btn ghost" data-a="about">ℹ️ About</button></div></div>`;
 else if(P==='about')h+=`<div class="panel"><b>${logo(22)} XB.CHATERPT v4.00</b><p>Pemilik: XiaoXB. Fondasi SPA dengan 4 modul terhubung ke backend API.</p></div>`;
 else if(P==='access')h+=`<div class="center">${logo(64)}<h2>🔑 ACCESS CODE</h2><input class="code" id="cd" maxlength="6" inputmode="numeric" placeholder="······"><div class="row" style="justify-content:center"><button class="btn solid" data-a="login">🔓 LOGIN</button><button class="btn" data-a="getcode">🎟️ GET THE CODE</button></div><p class="err">${esc(S.msg)}</p><p class="warn">Kode akses ini hanya demonstrasi sisi klien, bukan autentikasi yang aman.</p></div>`;
 else if(P==='codes'){const done=S.chk.every(Boolean);
  const L=['1. Follow TikTok: <a href="https://tiktok.com/@xiaoxb_ofc" target="_blank" rel="noopener" data-a="tt" style="color:var(--ac)">@xiaoxb_ofc</a>','2. Like the first video.','3. Follow the main account.'];
  const ic=['🎵','❤️','➕'];
  h+=`<div class="panel"><h3>${logo(22)} GET THE CODE</h3>${L.map((t,i)=>{const w=wait(i);const ok=!S.chk[i]&&w===0;
   return `<label class="chk"><input type="checkbox" data-c="${i}" ${S.chk[i]?'checked':''} ${ok?'':'disabled'}><span>${ic[i]} ${t} ${S.chk[i]?'':w===null?'<small class="tag">'+(i===0?'(buka tautan dulu)':'(selesaikan langkah sebelumnya)')+'</small>':w>0?'<small class="tag">⏳ tunggu '+w+' dtk</small>':'<small class="tag">✅ siap dicentang</small>'}</span></label>`}).join('')}
  <p class="tag">Ada jeda minimal 5 detik antar langkah. Kondisi 2 dan 3 dikonfirmasi pengguna; aktivitas TikTok tidak diverifikasi otomatis.</p></div>
  ${done?`<div class="panel"><b style="color:var(--ac)">ACCESS COMPLETED!</b><div class="row"><button class="btn solid" data-a="viewcode">🔑 Lihat Kode</button></div></div>`:''}`}
 else if(P==='codeview')h+=`<div class="panel" style="padding-top:20px"><h3>🎟️ KODE AKSES DEMO</h3><p class="tag">Keenam kode di bawah berlaku selama sesi ini. Ini demo sisi klien, bukan autentikasi yang aman.</p>${S.codes.map((c,i)=>`<div class="codeline"><span class="tag">CODE 0${i+1}</span><b class="mono">${c}</b><button class="btn ghost" data-a="copycode" data-k="${i}">📋 Copy</button></div>`).join('')}<div class="row" style="justify-content:center"><button class="btn" data-a="toaccess" ${S.copied?'':'disabled'}>⬅️ BACK TO INSERT CODE</button></div><p class="tag">${S.copied?'✅ Kode tersalin. Silakan kembali dan tempel.':'Salin salah satu kode dulu untuk membuka tombol kembali.'}</p></div>`;
 else if(P==='dashboard')h+=`<h2>🏠 Dashboard</h2><div class="grid">${Object.entries(MODS).map(([k,v])=>`<div class="card" data-a="mod" data-k="${k}"><span class="ic">${v.i}</span><b>${v.n}</b><small>${v.d}</small></div>`).join('')}</div>`;
 else if(P==='module'){const tl=Object.entries(m.t);if(!S.tool)S.tool=tl[0][0];
  h+=`<h2>${m.i} ${m.n}</h2><div class="tiles">${tl.map(([t,i])=>`<div class="tile ${t===S.tool?'on':''}" data-a="tool" data-k="${t}"><span class="ic">${i}</span><b>${t}</b><small>${DESC[t][0]}</small><span class="dots" data-a="info" data-k="${t}" title="Deskripsi lengkap">⋮</span></div>`).join('')}</div>${S.info?`<div class="modal" data-a="closeinfo"><div data-a="noop"><h3>${m.t[S.info]} ${S.info}</h3><p>${DESC[S.info][1]}</p><div class="row"><button class="btn solid" data-a="tool" data-k="${S.info}">Pilih alat ini</button><button class="btn ghost" data-a="closeinfo">Tutup</button></div></div></div>`:''}
  <div class="panel"><b>${m.t[S.tool]} ${S.tool}</b>${IDEAS[S.tool]&&S.mod==='roblox'?`<div class="tag" style="margin-top:8px">💡 Ide cepat — ketuk untuk mengisi prompt otomatis</div><div class="chips">${IDEAS[S.tool].map((x,j)=>`<button class="chip" data-a="idea" data-k="${j}">${x}</button>`).join('')}<button class="chip" data-a="idea" data-k="-1">📝 Template kosong</button></div>`:''}<textarea id="in" placeholder="Tulis permintaan Anda…">${esc(S.inp)}</textarea>${S.mod==='creative'?`<div class="row"><span class="tag">Ukuran:</span>${RATIOS.map(([k,l])=>`<button class="btn ${S.ratio===k?'solid':''}" data-a="ratio" data-k="${k}">${l}</button>`).join('')}</div>`:''}<div class="row"><button class="btn solid" data-a="gen" ${S.busy?'disabled':''}>${S.busy==='txt'?'⏳ Generating...':'⚡ Generate'}</button>${S.mod==='creative'?`<button class="btn solid" data-a="genimg" ${S.busy?'disabled':''}>${S.busy==='img'?'⏳ Membuat gambar...':'🖼️ Buat Gambar (SVG)'}</button>`:''}<button class="btn" data-a="paste">📥 Paste</button><button class="btn" data-a="copy">📋 Copy</button><button class="btn ghost" data-a="clear">🧹 Clear</button></div><p class="${S.ok?'ok':'err'}">${esc(S.msg)}</p>${S.mod==='creative'&&S.svg?`<div class="preview"><img class="poster" alt="Hasil desain" style="aspect-ratio:${RATIO_DIMS[S.svgRatio][0]}/${RATIO_DIMS[S.svgRatio][1]}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(S.svg)}"><div class="row"><button class="btn" data-a="dlsvg">⬇️ Unduh SVG</button><button class="btn" data-a="dlpng">⬇️ Unduh PNG</button></div></div>`:''}${S.out?`<div class="out">${esc(S.out)}</div>`:''}</div>`}
 else if(P==='settings')h+=`<h2>⚙️ Settings</h2>
  <div class="panel"><b>🎨 Warna aksen/teks</b><div class="sw" style="margin-top:8px">${Object.entries(THEMES).map(([n,c])=>`<button title="${n}" style="background:${c};${S.theme===n?'border-color:var(--tx)':''}" data-a="theme" data-k="${n}"></button>`).join('')}</div></div>
  <div class="panel"><b>🌆 Warna latar belakang</b><div class="sw" style="margin-top:8px">${Object.entries(BGS).map(([n,c])=>`<button title="${n}" style="background:${c};${S.bg===c?'border-color:var(--ac)':''}" data-a="bg" data-k="${c}"></button>`).join('')}<label class="tag">Custom <input type="color" data-bg value="${S.bg}"></label></div></div>
  <div class="panel"><b>🔘 Bentuk tombol</b><div class="row">${[['round','Rounded'],['square','Square'],['pill','Pill']].map(([k,l])=>`<button class="btn ${S.shape===k?'solid':''}" data-a="shape" data-k="${k}">${l}</button>`).join('')}</div></div>
  <div class="panel"><button class="btn ghost" data-a="reset">♻️ Reset Preferences</button><p class="tag">Disimpan lokal di peramban. Tidak ada kata sandi atau kunci API yang disimpan.</p></div>`;
 h+=`</main><footer>${logo(18)}<br>XB.CHATERPT | XIAOXB EDITION<br>©XiaoXB</footer>`;
 document.getElementById('app').innerHTML=h}
