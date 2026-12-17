import { MODS, THEMES, BGS, DESC, IDEAS, HINTS } from './config.js';
import { S } from './state.js';
import { esc, lum } from './utils.js';
import { icon } from './icons.js';

const logo=s=>`<svg width="${s}" height="${s}" viewBox="0 0 40 40"><polygon points="20,2 36,11 36,29 20,38 4,29 4,11" fill="none" stroke="var(--ac)" stroke-width="2.5"/><text x="20" y="25" text-anchor="middle" font-size="13" font-weight="800" fill="var(--ac)" font-family="system-ui">XB</text></svg>`;

function wait(i){return S.at[i]?Math.max(0,Math.ceil((S.at[i]-Date.now())/1000)):null}

function statusInfo(){
 const s=S.status.state;
 if(s==='live')return{cls:'live',txt:'LIVE AI'};
 if(s==='demo')return{cls:'',txt:'DEMO MODE'};
 if(s==='offline')return{cls:'off',txt:'OFFLINE'};
 return{cls:'',txt:'CHECKING…'};
}

const btn=(a,label,ic,cls='',extra='')=>`<button class="btn ${cls}" data-a="${a}" ${extra}>${ic?icon(ic)+' ':''}${label}</button>`;

function modulePage(m){
 const tl=Object.entries(m.t);if(!S.tool)S.tool=tl[0][0];
 const creative=S.mod==='creative';
 const tiles=tl.map(([t,i])=>`<div class="tile ${t===S.tool?'on':''}" data-a="tool" data-k="${t}"><span class="ic">${icon(i)}</span><b>${t}</b><small>${DESC[t][0]}</small><span class="dots" data-a="info" data-k="${t}" title="Deskripsi lengkap">${icon('ellipsis-vertical')}</span></div>`).join('');
 const modal=S.info?`<div class="modal" data-a="closeinfo"><div data-a="noop"><h3>${icon(m.t[S.info])} ${S.info}</h3><p>${DESC[S.info][1]}</p><div class="row"><button class="btn solid" data-a="tool" data-k="${S.info}">Pilih alat ini</button><button class="btn ghost" data-a="closeinfo">Tutup</button></div></div></div>`:'';
 const ideas=IDEAS[S.tool]&&S.mod==='roblox'?`<div class="tag" style="margin-top:8px">${icon('lightbulb')} Ide cepat — ketuk untuk mengisi prompt otomatis</div><div class="chips">${IDEAS[S.tool].map((x,j)=>`<button class="chip" data-a="idea" data-k="${j}">${x}</button>`).join('')}<button class="chip" data-a="idea" data-k="-1">${icon('file-pen')} Template kosong</button></div>`:'';
 // Creative Studio hanya punya tombol pembuat gambar (tanpa Generate teks).
 const buttons=creative
  ?`<button class="btn solid" data-a="genimg" ${S.busy?'disabled':''}>${S.busy==='img'?icon('loader','spin')+' Membuat gambar...':icon('image')+' Buat Gambar'}</button>${btn('paste','Paste','clipboard-paste')}${btn('clear','Clear','eraser','ghost')}`
  :`<button class="btn solid" data-a="gen" ${S.busy?'disabled':''}>${S.busy==='txt'?icon('loader','spin')+' Generating...':icon('zap')+' Generate'}</button>${btn('paste','Paste','clipboard-paste')}${btn('copy','Copy','copy')}${btn('clear','Clear','eraser','ghost')}`;
 const placeholder=esc(HINTS[S.tool]||(creative?'Deskripsikan gambar yang ingin dibuat (bahasa Indonesia boleh)…':'Tulis permintaan Anda…'));
 const preview=creative&&S.img?`<div class="preview"><img class="poster" alt="Hasil gambar" ${S.imgW?`style="aspect-ratio:${S.imgW}/${S.imgH}" `:''}src="${esc(S.img)}"><div class="row">${btn('dlimg','Unduh Gambar','download')}</div>${S.imgPrompt?`<details class="tag"><summary>Prompt yang dipakai${S.imgEnhanced?' (diterjemahkan AI)':''}</summary><p>${esc(S.imgPrompt)}</p></details>`:''}</div>`:'';
 return `<h2>${icon(m.i)} ${m.n}</h2><div class="tiles">${tiles}</div>${modal}
  <div class="panel"><b>${icon(m.t[S.tool])} ${S.tool}</b>${ideas}<textarea id="in" placeholder="${placeholder}">${esc(S.inp)}</textarea><div class="row">${buttons}</div><p class="${S.ok?'ok':'err'}">${esc(S.msg)}</p>${preview}${!creative&&S.out?`<div class="out">${esc(S.out)}</div>`:''}</div>`;
}

export function render(){
 const R=document.documentElement.style;
 R.setProperty('--ac',THEMES[S.theme]);R.setProperty('--bg',S.bg);R.setProperty('--tx',lum(S.bg)>.6?'#10131a':'#e8edf7');
 document.body.className=S.shape==='square'?'sq':S.shape==='pill'?'pill':'';
 const m=S.mod?MODS[S.mod]:null;
 const st=statusInfo();
 const nav=S.unlocked?`<button class="btn ghost" data-a="home" aria-label="Dashboard">${icon('house')}</button><button class="btn ghost" data-a="settings" aria-label="Settings">${icon('settings')}</button><button class="btn ghost" data-a="lock" aria-label="Kunci">${icon('lock')}</button>`:'';
 let h=`<header>${S.hist.length?btn('back','Back','arrow-left','ghost'):''}<span class="logo">${logo(26)}XB.CHATERPT</span><span class="tag">${m&&S.page==='module'?icon(m.i)+' '+m.n:''}</span><span class="sp"></span>${S.admin?`<span class="tag badge">${icon('shield-user')} ADMIN</span>`:''}<span class="tag"><i class="dot ${st.cls}"></i>${st.txt}</span>${nav}</header><main>`;
 const P=S.page;
 if(P==='welcome')h+=`<div class="center">${logo(96)}<div class="tag">AI MULTI-PURPOSE COMMAND CENTER · XIAOXB EDITION</div><h1>XB.CHATERPT</h1><div>VERSION 4.00 · Status: <b style="color:var(--ac)">SYSTEM READY</b></div><p class="tag">CREATE. DEVELOP. DESIGN. EXPLORE.</p><button class="btn solid" data-a="play" style="font-size:20px;padding:14px 40px">${icon('play')} [ PLAY ]</button><div class="row" style="justify-content:center">${btn('about','About','info','ghost')}</div></div>`;
 else if(P==='about')h+=`<div class="panel"><b>${logo(22)} XB.CHATERPT v4.00</b><p>Pemilik: XiaoXB. Fondasi SPA dengan 4 modul terhubung ke backend API.</p></div>`;
 else if(P==='access')h+=`<div class="center">${logo(64)}<h2>${icon('key-round')} ACCESS CODE</h2><input class="code" id="cd" maxlength="6" inputmode="numeric" placeholder="······"><div class="row" style="justify-content:center"><button class="btn solid" data-a="login" ${S.busy==='login'?'disabled':''}>${S.busy==='login'?icon('loader','spin')+' Memeriksa...':icon('log-in')+' LOGIN'}</button>${btn('getcode','GET THE CODE','ticket')}</div><p class="err">${esc(S.msg)}</p><p class="warn">Kode akses ini hanya demonstrasi sisi klien, bukan autentikasi yang aman.</p><div class="row" style="justify-content:center">${btn('admin','Masuk Admin (pengujian)','shield-user','ghost')}</div></div>`;
 else if(P==='admin')h+=`<div class="center">${logo(64)}<h2>${icon('shield-user')} LOGIN ADMIN</h2><p class="tag">Khusus pengujian. Token diperiksa di server.</p><input class="code" id="adm" type="password" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Token admin" style="letter-spacing:2px;font-size:18px"><div class="row" style="justify-content:center"><button class="btn solid" data-a="adminlogin" ${S.busy==='adm'?'disabled':''}>${S.busy==='adm'?icon('loader','spin')+' Memeriksa...':icon('log-in')+' MASUK'}</button></div><p class="err">${esc(S.msg)}</p></div>`;
 else if(P==='codes'){const done=S.chk.every(Boolean);
  const L=['1. Follow TikTok: <a href="https://tiktok.com/@xiaoxb_ofc" target="_blank" rel="noopener" data-a="tt" style="color:var(--ac)">@xiaoxb_ofc</a>','2. Like the first video.','3. Follow the main account.'];
  const ics=['music','heart','user-plus'];
  h+=`<div class="panel"><h3>${logo(22)} GET THE CODE</h3>${L.map((t,i)=>{const w=wait(i);const ok=!S.chk[i]&&w===0;
   return `<label class="chk"><input type="checkbox" data-c="${i}" ${S.chk[i]?'checked':''} ${ok?'':'disabled'}><span>${icon(ics[i])} ${t} ${S.chk[i]?'':w===null?'<small class="tag">'+(i===0?'(buka tautan dulu)':'(selesaikan langkah sebelumnya)')+'</small>':w>0?'<small class="tag">'+icon('clock')+' tunggu '+w+' dtk</small>':'<small class="tag">'+icon('circle-check')+' siap dicentang</small>'}</span></label>`}).join('')}
  <p class="tag">Ada jeda minimal 5 detik antar langkah. Kondisi 2 dan 3 dikonfirmasi pengguna; aktivitas TikTok tidak diverifikasi otomatis.</p></div>
  ${done?`<div class="panel"><b style="color:var(--ac)">ACCESS COMPLETED!</b><div class="row">${btn('viewcode','Lihat Kode','key-round','solid')}</div></div>`:''}`}
 else if(P==='codeview')h+=`<div class="panel" style="padding-top:20px"><h3>${icon('ticket')} KODE AKSES DEMO</h3><p class="tag">Keenam kode di bawah berlaku selama sesi ini. Ini demo sisi klien, bukan autentikasi yang aman.</p>${S.codes.map((c,i)=>`<div class="codeline"><span class="tag">CODE 0${i+1}</span><b class="mono">${c}</b>${btn('copycode','Copy','copy','ghost',`data-k="${i}"`)}</div>`).join('')}<div class="row" style="justify-content:center">${btn('toaccess','BACK TO INSERT CODE','arrow-left','',S.copied?'':'disabled')}</div><p class="tag">${S.copied?icon('circle-check')+' Kode tersalin. Silakan kembali dan tempel.':'Salin salah satu kode dulu untuk membuka tombol kembali.'}</p></div>`;
 else if(P==='dashboard')h+=`<h2>${icon('house')} Dashboard</h2><div class="grid">${Object.entries(MODS).map(([k,v])=>`<div class="card" data-a="mod" data-k="${k}"><span class="ic">${icon(v.i)}</span><b>${v.n}</b><small>${v.d}</small></div>`).join('')}</div>`;
 else if(P==='module')h+=modulePage(m);
 else if(P==='settings')h+=`<h2>${icon('settings')} Settings</h2>
  <div class="panel"><b>${icon('palette')} Warna aksen/teks</b><div class="sw" style="margin-top:8px">${Object.entries(THEMES).map(([n,c])=>`<button title="${n}" style="background:${c};${S.theme===n?'border-color:var(--tx)':''}" data-a="theme" data-k="${n}"></button>`).join('')}</div></div>
  <div class="panel"><b>${icon('paint-bucket')} Warna latar belakang</b><div class="sw" style="margin-top:8px">${Object.entries(BGS).map(([n,c])=>`<button title="${n}" style="background:${c};${S.bg===c?'border-color:var(--ac)':''}" data-a="bg" data-k="${c}"></button>`).join('')}<label class="tag">Custom <input type="color" data-bg value="${S.bg}"></label></div></div>
  <div class="panel"><b>${icon('shapes')} Bentuk tombol</b><div class="row">${[['round','Rounded'],['square','Square'],['pill','Pill']].map(([k,l])=>`<button class="btn ${S.shape===k?'solid':''}" data-a="shape" data-k="${k}">${l}</button>`).join('')}</div></div>
  <div class="panel">${btn('reset','Reset Preferences','rotate-ccw','ghost')}<p class="tag">Disimpan lokal di peramban. Tidak ada kata sandi atau kunci API yang disimpan.</p></div>`;
 h+=`</main><footer>${logo(18)}<br>XB.CHATERPT | XIAOXB EDITION<br>©XiaoXB</footer>`;
 document.getElementById('app').innerHTML=h}
