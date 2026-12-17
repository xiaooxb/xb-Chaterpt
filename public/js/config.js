export const MODS={
general:{i:'brain',n:'01 · General Command Center',d:'Asisten AI umum & produktivitas',t:{'Ask Anything':'message-circle','Research':'search','Writing':'pen-line','Translation':'languages','Summarizer':'file-text','Educational':'graduation-cap','Problem Solver':'puzzle','Brainstorming':'lightbulb','Project Planner':'clipboard-list','Prompt Generator':'sliders-horizontal','Ideas':'sparkles','Knowledge':'book-open'}},
code:{i:'code-xml',n:'02 · Code Development Studio',d:'Frontend, backend, debugging, struktur proyek',t:{'Website':'monitor','Component':'blocks','API':'plug','Database':'database','Debugger':'bug','Explainer':'book-open-text','Optimizer':'gauge','Structure':'folder-tree'}},
roblox:{i:'gamepad-2',n:'03 · Roblox Studio Lab',d:'Luau, sistem game, GUI, map, pengujian',t:{'Script':'scroll-text','RemoteEvent':'radio-tower','Inventory':'backpack','Shop GUI':'shopping-cart','Map Concept':'map','Test Plan':'flask-conical','Anti-Cheat':'shield-check','Lighting':'sun'}},
creative:{i:'palette',n:'04 · Creative Design Studio',d:'Poster, logo, thumbnail, aset visual',t:{'Poster':'image','Logo':'hexagon','Thumbnail':'square-play','Social Post':'smartphone','TCG Card':'layers','Wallpaper':'mountain','Banner':'flag','Profile Pic':'user-round'}}
};
export const THEMES={Cyan:'#22d3ee',Red:'#ef4444',Blue:'#3b82f6',Purple:'#a855f7',Green:'#22c55e',Pink:'#ec4899',Orange:'#f97316',Yellow:'#facc15',White:'#e5e7eb'};
export const BGS={Black:'#07090f',Navy:'#0a1230',Ungu:'#140a24',Merah:'#1f0a0a',Hijau:'#0a1f12',Abu:'#1c1f26',Putih:'#f4f6fb'};
export const DESC={'Ask Anything':['Tanya apa saja','Ajukan pertanyaan umum apa pun dan dapatkan jawaban yang jelas dan terstruktur.'],'Research':['Riset topik','Mengumpulkan, membandingkan, dan merangkum informasi tentang suatu topik menjadi poin-poin penting.'],'Writing':['Bantu menulis','Membuat dan memperbaiki esai, email, artikel, atau teks lain sesuai gaya yang Anda inginkan.'],'Translation':['Terjemahkan teks','Menerjemahkan teks antarbahasa dengan nada yang sesuai konteks.'],'Summarizer':['Ringkas teks','Meringkas teks atau dokumen panjang menjadi inti yang singkat dan mudah dibaca.'],'Educational':['Belajar & materi','Menjelaskan konsep langkah demi langkah, lengkap dengan contoh dan latihan.'],'Problem Solver':['Pecahkan masalah','Menguraikan masalah logika, hitungan, atau situasi sehari-hari menjadi langkah-langkah solusi.'],'Brainstorming':['Cari ide','Menghasilkan banyak opsi dari sudut pandang berbeda untuk dipilih dan dikembangkan.'],'Project Planner':['Susun rencana','Membuat rencana proyek: tujuan, tahapan, jadwal, dan daftar tugas.'],'Prompt Generator':['Buat prompt','Menyusun prompt yang jelas dan detail untuk dipakai di alat AI lain.'],'Ideas':['Generator ide','Memunculkan ide kreatif untuk konten, produk, nama, atau proyek.'],'Knowledge':['Jelajah wawasan','Menjelajahi sebuah topik bertahap dari dasar hingga tingkat lanjut.'],'Website':['Buat website','Membuat kerangka situs lengkap: HTML, CSS, JavaScript, dan struktur halaman yang responsif.'],'Component':['Komponen UI','Membuat komponen antarmuka yang bisa dipakai ulang, misalnya untuk React atau Vue.'],'API':['Buat REST API','Merancang endpoint REST: rute, validasi, penanganan galat, dan dokumentasinya.'],'Database':['Desain database','Merancang skema tabel, relasi, dan indeks untuk SQL, PostgreSQL, atau MongoDB.'],'Debugger':['Cari bug','Menganalisis kode dan pesan error untuk menemukan penyebab serta perbaikannya.'],'Explainer':['Jelaskan kode','Menjelaskan cara kerja kode baris demi baris dengan bahasa sederhana.'],'Optimizer':['Optimasi kode','Meningkatkan kecepatan, keterbacaan, dan efisiensi kode yang sudah ada.'],'Structure':['Struktur proyek','Menyusun struktur folder dan file proyek beserta fungsi tiap bagiannya.'],'Script':['Skrip Luau','Membuat Script, LocalScript, atau ModuleScript Luau lengkap dengan letak penempatannya di Roblox Studio.'],'RemoteEvent':['Klien dan server','Membuat RemoteEvent dan RemoteFunction yang aman untuk komunikasi klien dan server.'],'Inventory':['Sistem inventaris','Membuat sistem inventaris: item, slot, penyimpanan data, dan GUI-nya.'],'Shop GUI':['Antarmuka toko','Membuat GUI toko lengkap dengan hierarki objek, skrip, dan petunjuk pemasangan.'],'Map Concept':['Konsep peta','Merancang konsep map: tema, tata letak, area, dan alur perjalanan pemain.'],'Test Plan':['Rencana uji','Menyusun rencana uji gameplay, bug, performa, dan kompatibilitas mobile. Hasilnya simulasi, bukan eksekusi di Roblox Studio.'],'Anti-Cheat':['Keamanan server','Validasi sisi server, pengamanan RemoteEvent, dan pencegahan eksploit untuk game Anda sendiri.'],'Lighting':['Desain cahaya','Mengatur pencahayaan, bayangan, atmosfer, dan kamera untuk membangun suasana scene.'],'Poster':['Desain poster','Membuat konsep poster: tata letak, tipografi, palet warna, dan gaya seni. Di mode demo hanya berupa deskripsi, bukan gambar AI.'],'Logo':['Konsep logo','Membuat ide dan arahan desain logo: bentuk, warna, dan font.'],'Thumbnail':['Sampul video','Merancang konsep thumbnail yang menarik untuk video atau konten Anda.'],'Social Post':['Post media sosial','Membuat konsep dan teks untuk postingan atau story media sosial.'],'TCG Card':['Kartu koleksi','Membuat kartu karakter atau TCG: ilustrasi, statistik, dan tata letak.'],'Wallpaper':['Latar layar','Membuat konsep wallpaper sesuai gaya dan ukuran layar yang Anda pilih.'],'Banner':['Spanduk visual','Membuat banner horizontal atau vertikal untuk promosi atau acara.'],'Profile Pic':['Foto profil','Membuat konsep foto profil yang sesuai karakter atau gaya Anda.']};
Object.assign(MODS.roblox.t,{'Script Debugger':'bug','Game Systems':'settings','GUI Generator':'mouse-pointer-click'});
Object.assign(DESC,{'Script Debugger':['Perbaiki skrip','Menganalisis skrip Luau dan pesan error di Output untuk menemukan penyebab bug dan cara memperbaikinya.'],'Game Systems':['Sistem game','Membuat sistem game lengkap seperti quest, level, pet, tycoon, atau combat beserta struktur skripnya.'],'GUI Generator':['Buat GUI','Membuat antarmuka Roblox: menu, HUD, loading screen, dan GUI mobile lengkap dengan hierarki objek.']});
export const IDEAS={'Script':['animasi rumput tertiup angin','pintu otomatis saat pemain dekat','sistem checkpoint obby','lompat ganda (double jump)','sprint dengan stamina','siklus siang-malam'],'RemoteEvent':['beli item dari klien ke server','notifikasi ke semua pemain','klaim hadiah harian','skill dengan cooldown di server'],'Inventory':['inventaris grid dengan stack item','hotbar 1-9 dan tombol drop','simpan inventaris dengan DataStore','sistem equip senjata'],'Shop GUI':['toko dengan tab kategori','toko gamepass dan developer product','toko mata uang koin','popup konfirmasi pembelian'],'Map Concept':['kota futuristik cyberpunk','dunia fantasi pulau melayang','dungeon 5 ruangan dengan boss','obby 30 stage bertema candy'],'Test Plan':['uji game simulator sebelum rilis','uji performa di HP low-end','uji multiplayer 10 pemain','uji edge case DataStore'],'Anti-Cheat':['validasi jarak serangan di server','pengecekan kecepatan pemain','rate limit RemoteEvent','validasi pembelian item di server'],'Lighting':['suasana senja hangat','malam berkabut misterius','atmosfer cyberpunk neon','kamera sinematik intro game'],'Script Debugger':['error attempt to index nil','skrip lag saat banyak pemain','RemoteEvent tidak terpanggil','DataStore gagal menyimpan'],'Game Systems':['sistem quest harian','sistem level dan XP','sistem pet','sistem tycoon dengan dropper','sistem combat dengan skill'],'GUI Generator':['main menu beranimasi','HUD health bar dan stamina','loading screen dengan progress bar','GUI mobile dengan tombol lompat']};
export const tpl=(t,i)=>'Bantu saya membuat '+i+' di Roblox Studio menggunakan Luau (alat: '+t+').\n\nSertakan:\n1. Kode lengkap siap pakai\n2. Jenis script (Script/LocalScript/ModuleScript) dan letak penempatannya\n3. Hierarki objek yang dibutuhkan\n4. Langkah pemasangan\n5. Catatan keamanan (validasi di server) bila relevan\n\nGaya: kode rapi dengan komentar. Hanya untuk game saya sendiri.';



// Petunjuk isian per alat (placeholder), supaya pengguna tahu apa yang perlu ditulis.
export const HINTS={
 'Ask Anything':'Tulis pertanyaanmu…',
 'Research':'Topik yang ingin diteliti, mis. dampak AI pada pekerjaan kreatif…',
 'Writing':'Jenis tulisan, tujuan, nada, dan panjangnya. Tempel draf kalau mau diperbaiki…',
 'Translation':'Tempel teks lalu sebutkan bahasa tujuan (mis. ke Inggris)…',
 'Summarizer':'Tempel teks yang ingin diringkas…',
 'Educational':'Topik dan tingkatmu, mis. Jelaskan pecahan untuk kelas 5 SD…',
 'Problem Solver':'Tulis soal lengkap dengan angkanya…',
 'Brainstorming':'Topik atau masalah, mis. ide konten TikTok untuk usaha kopi…',
 'Project Planner':'Tujuan proyek, tenggat, dan jumlah orang yang terlibat…',
 'Prompt Generator':'Tujuanmu dan AI yang dipakai, mis. prompt untuk meringkas notulen rapat…',
 'Ideas':'Bidangnya, mis. ide bisnis kecil untuk pelajar…',
 'Knowledge':'Konsep yang ingin dipahami, mis. cara kerja blockchain…',
 'Website':'Jenis website, bagian halaman, gaya desain, dan warna…',
 'Component':'Komponen apa, framework yang dipakai, dan perilakunya…',
 'API':'Fungsi API, data yang dikelola, dan stack (mis. Express + PostgreSQL)…',
 'Database':'Aplikasinya dan data yang disimpan, mis. toko online…',
 'Debugger':'Tempel kode dan pesan error lengkap…',
 'Explainer':'Tempel kode yang ingin dijelaskan…',
 'Optimizer':'Tempel kode dan tujuan optimasi (kecepatan, kerapian, keamanan)…',
 'Structure':'Jenis proyek dan stack, mis. aplikasi chat React + Node…',
 'Script':'Apa yang harus dilakukan skrip, mis. pintu terbuka saat pemain mendekat…',
 'RemoteEvent':'Fitur yang butuh komunikasi client-server, mis. membeli item…',
 'Inventory':'Jenis item, batas slot, dan apakah datanya perlu disimpan…',
 'Shop GUI':'Item yang dijual, mata uang, dan gaya tampilan…',
 'Map Concept':'Tema map, jenis game, dan ukuran…',
 'Test Plan':'Fitur game yang diuji dan perangkat targetnya…',
 'Anti-Cheat':'Fitur yang mau diamankan, mis. sistem uang atau damage…',
 'Lighting':'Suasana yang diinginkan, mis. kota cyberpunk malam hari…',
 'Script Debugger':'Tempel skrip Luau dan pesan error dari jendela Output…',
 'Game Systems':'Sistem yang dibuat, mis. quest harian dengan hadiah…',
 'GUI Generator':'GUI yang dibuat, mis. menu utama dengan tombol Play dan Settings…',
 'Poster':'Contoh: poster promo es jeruk berjudul "Es Jeruk Segar Pak Aldis", warna oranye cerah, ada gelas es dan irisan jeruk',
 'Logo':'Nama brand, bidang usaha, gaya (minimalis/modern), dan warna…',
 'Thumbnail':'Topik video, objek atau ekspresi utama, dan teks pendek di thumbnail…',
 'Social Post':'Tujuan postingan, judul singkat, dan suasana warnanya…',
 'TCG Card':'Nama karakter, elemen atau tema, dan suasana kartu…',
 'Wallpaper':'Pemandangan atau tema, suasana, dan warna dominan…',
 'Banner':'Judul banner, produk atau acara, dan warna brand…',
 'Profile Pic':'Gaya (anime, realistis, maskot), ciri tokoh, dan warna latar…'
};
