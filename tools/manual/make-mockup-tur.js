// Mockup Tur & Bantuan rev 1 → satu file HTML (gambar tertanam). node tools/manual/make-mockup-tur.js <folder-gambar+tur.json> <keluar.html>
const fs = require('fs'), path = require('path');
const DIR = process.argv[2], OUT = process.argv[3];
const tur = JSON.parse(fs.readFileSync(path.join(DIR, 'tur.json'), 'utf8'));
const IMG = {};
for (const k of Object.keys(tur)) for (const s of tur[k]) IMG[s.img] = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(DIR, s.img)).toString('base64');
const data = JSON.stringify(tur).replace(/</g, '\\u003c');
const html = `<title>Mockup tur SKM</title>
<meta name="claude:search" content="Mockup rev 1 tur kenalan dan tombol bantuan untuk aplikasi Status-Kontrak Manager. Pengguna memutar tur langkah demi langkah di atas layar asli per role (Admin, MASTER, Viewer) dengan tombol Lewati dan Lanjut. Bagian bernomor untuk memberi koreksi.">
<meta name="claude:viewport-fit-sides" content="cover">
<style>
/* VOICE work · IDEA tur sorot di layar SKM asli · PICTURE pemutar tur 16:10 · COLOUR putih, teal SKM, koral penanda · TYPE Poppins · LAYOUT pemutar penuh lebar, daftar langkah di samping (HP: di bawah) */
@font-face{font-family:P;src:local('Poppins')}
:root{color-scheme:light dark;--bg:light-dark(#F3F6F7,#0E1A1C);--card:light-dark(#fff,#16272A);--ink:light-dark(#14292D,#E6EEEF);--mut:light-dark(#4D6166,#9DB1B4);--line:light-dark(#DDE3E6,#2A3F43);--c2:light-dark(#155E63,#7FD1C7);--acc:#C94127;--hl:#FF6A4D}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.6 Poppins,'Segoe UI',system-ui,sans-serif;overflow-x:clip}
.band{padding-block:22px;padding-left:max(4vw,16px,env(safe-area-inset-left,0px));padding-right:max(4vw,16px,env(safe-area-inset-right,0px))}
.wrap{max-width:1240px;margin:0 auto}
h1{font-size:clamp(26px,3.4vw,38px);line-height:1.08;letter-spacing:-.02em;margin:0}
h2{font-size:20px;margin:0 0 6px;display:flex;gap:10px;align-items:center}
.lab{flex:none;min-width:30px;height:30px;padding:0 8px;border-radius:15px;background:var(--acc);color:#fff;font:700 13px/30px Poppins,sans-serif;text-align:center}
.lead{color:var(--mut);margin:6px 0 0;max-width:70ch}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px;margin-top:16px}
.tabs{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 14px}
.tabs button{min-height:40px;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:99px;padding:0 16px;font:inherit;font-weight:600;cursor:pointer}
.tabs button[aria-pressed=true]{background:var(--c2);color:light-dark(#fff,#0E1A1C);border-color:var(--c2)}
.player{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;align-items:start}
.stage{position:relative;aspect-ratio:16/10;border-radius:14px;overflow:hidden;background:#0b1416}
.stage img{position:absolute;inset:0;width:100%;height:100%;display:block}
.hole{position:absolute;border-radius:14px;box-shadow:0 0 0 3px var(--hl),0 0 0 2000px rgba(6,25,28,.62);transition:all .35s cubic-bezier(.2,.8,.2,1);pointer-events:none}
.hole.none{box-shadow:0 0 0 2000px rgba(6,25,28,.62);width:0!important;height:0!important;left:50%!important;top:50%!important}
.tip{position:absolute;width:min(330px,calc(100% - 20px));padding:16px 18px 12px;border-radius:18px;background:#fff;color:#14292D;box-shadow:0 18px 44px rgba(0,0,0,.35);font-size:14px;line-height:1.5}
.tip .no{font-size:12.5px;color:#4D6166}.tip h3{margin:2px 0 4px;font-size:17px;line-height:1.3}.tip p{margin:0}
.tip .aksi{display:flex;gap:4px;align-items:center;margin-top:12px}
.tip button{min-height:44px;padding:0 14px;border:0;border-radius:99px;background:transparent;color:inherit;font:inherit;font-weight:600;cursor:pointer}
.tip button.maju{margin-left:auto;background:#155E63;color:#fff}
.tip button:focus-visible,.tabs button:focus-visible,.steps button:focus-visible{outline:3px solid var(--hl);outline-offset:2px}
.tlab{position:absolute;right:-8px;top:-10px}
.end{position:absolute;inset:0;display:grid;place-items:center;background:rgba(6,25,28,.7);color:#fff;text-align:center;padding:20px}
.end button{min-height:44px;border:0;border-radius:99px;padding:0 18px;background:#fff;color:#155E63;font:inherit;font-weight:600;cursor:pointer;margin-top:10px}
.steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;max-height:min(70vh,640px);overflow:auto}
.steps button{width:100%;text-align:left;display:flex;gap:10px;align-items:flex-start;border:0;background:transparent;color:var(--ink);font:inherit;font-size:13.5px;padding:8px 10px;border-radius:10px;cursor:pointer}
.steps button[aria-current=true]{background:light-dark(#DCEBEC,#1F3A3D)}
.steps i{font-style:normal;flex:none;width:22px;height:22px;border-radius:50%;background:var(--c2);color:light-dark(#fff,#0E1A1C);font-size:11.5px;font-weight:700;display:grid;place-items:center;margin-top:1px}
.steps small{display:block;color:var(--mut);font-size:12.5px;line-height:1.45}
.g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px}
.shot{position:relative;border-radius:12px;overflow:hidden;border:1px solid var(--line)}.shot img{display:block;width:100%}
.mk{position:absolute;border:2.5px solid var(--acc);border-radius:8px;box-shadow:0 0 0 2px rgba(255,255,255,.8)}.mk b{position:absolute;left:-12px;top:-12px;width:24px;height:24px;border-radius:50%;background:var(--acc);color:#fff;font:700 12.5px/24px sans-serif;text-align:center}
ul.rules{margin:8px 0 0;padding-left:20px}ul.rules li{margin:4px 0}
.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:14px}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--mut);font-weight:600}
.q{border-left:4px solid var(--acc);padding:4px 0 4px 14px;margin:12px 0}
@media(max-width:900px){.player{grid-template-columns:minmax(0,1fr)}.steps{max-height:none}}
@media(max-width:600px){.tip{width:calc(100% - 16px);left:8px!important;top:auto!important;bottom:8px;font-size:13px;padding:12px 14px 8px}.tip h3{font-size:15px}.tip button{min-height:40px;padding:0 10px}}
@media(prefers-reduced-motion:reduce){.hole{transition:none}}
</style>
<div class="band"><div class="wrap">
<h1>Tur kenalan & tombol bantuan SKM</h1>
<p class="lead">Mockup rev 1 · 12 Des 2026. Semua gambar = layar SKM v5.7.4 asli dengan data contoh. Tombol <b>?</b> belum ada di SKM; di gambar sudah ditempel supaya terlihat posisinya. Sebut nomor bagian (mis. "3B langkah 6") untuk koreksi.</p>

<section class="card" id="b1"><h2><span class="lab">1</span>Tombol ? di kepala halaman</h2>
<p class="lead">Di kanan atas, tepat sebelum tombol tema. Tooltip: "Bantuan: panduan &amp; putar ulang". Di HP: masuk ke menu <b>Lainnya</b> di bawah.</p>
<div class="g2" style="margin-top:12px">
<div><div class="shot" id="shot1"></div><p class="lead">1A tombol ? · 1B menu yang muncul saat diklik</p></div>
<table><tr><th>Pilihan</th><th>Aksi</th></tr><tr><td><b>User guide (PDF)</b></td><td>Membuka PDF panduan untuk role yang sedang masuk (Admin / MASTER / Viewer).</td></tr><tr><td><b>Putar ulang tur</b></td><td>Menjalankan tur di layar asli, langkah 1 dari bagian 3.</td></tr></table>
</div></section>

<section class="card" id="b3"><h2><span class="lab">3</span>Tur di layar asli · coba putar</h2>
<p class="lead">Klik <b>Lanjut</b> atau panah →. <b>Kembali</b> = ←. <b>Lewati</b> atau Esc = hentikan tur. Pilih role:</p>
<div class="tabs" role="group" aria-label="Pilih role"><button data-r="A">3A · Admin</button><button data-r="M">3B · MASTER</button><button data-r="V">3C · Viewer (Senior)</button></div>
<div class="player">
<div class="stage" id="stage"><img id="simg" alt=""><div class="hole" id="hole"></div>
<div class="tip" id="tip" role="dialog" aria-labelledby="tj" aria-describedby="tt"><div class="no" id="tn"></div><h3 id="tj"></h3><p id="tt"></p>
<div class="aksi"><button type="button" id="bLewati">Lewati</button><button type="button" id="bKembali">Kembali</button><button type="button" class="maju" id="bLanjut">Lanjut</button></div></div>
<div class="end" id="end" hidden><div><b id="endT" style="font-size:18px"></b><div id="endS" style="opacity:.85;margin-top:4px"></div><button type="button" id="bUlang">Putar dari awal</button></div></div>
</div>
<div><b style="font-size:14px">Daftar langkah</b> <span class="lead" id="jml"></span><ol class="steps" id="steps"></ol></div>
</div></section>

<section class="card" id="b4"><h2><span class="lab">4</span>Cara kerja tur</h2>
<ul class="rules">
<li><b>Otomatis sekali</b> setelah login pertama (setelah membuat password baru). Selanjutnya hanya lewat <b>? › Putar ulang tur</b>.</li>
<li><b>"Sudah dilihat" disimpan di server per akun</b> (bersama tema & kunci menu). Jadi tidak muncul lagi di komputer atau HP lain. Lewati juga dihitung sudah dilihat.</li>
<li><b>Tombol di layar</b>: Lewati (hentikan), Kembali, Lanjut. Langkah terakhir: Selesai. Keyboard: → ← Esc.</li>
<li><b>Langsung ke langkah 1</b>, tanpa animasi pembuka. Langkah 1 berupa kartu sambutan "SKM itu apa".</li>
<li><b>Pindah halaman sendiri</b> (Dashboard → Kontrak → detail). Selesai atau dilewati → kembali ke halaman semula, detail kontrak ditutup.</li>
<li><b>Aman untuk data</b>: selama tur, klik dan ketikan tidak sampai ke layar di belakang. Tidak ada data kontrak yang berubah.</li>
<li><b>Isi menurut izin</b>: langkah untuk tombol yang tidak dimiliki role itu tidak muncul. Elemen yang tidak ada di layar (mis. menu kiri di HP) dilewati otomatis.</li>
<li><b>Jumlah langkah</b>: Admin 19 · MASTER 16 · Viewer 14 (±2–3 menit). Bisa ditambah/dikurangi.</li>
</ul></section>

<section class="card" id="b5"><h2><span class="lab">5</span>Perlu keputusan Anda</h2>
<div class="q"><b>5A · Viewer.</b> Handoff BAA.flow: peran yang hanya melihat → tombol ? langsung membuka panduan, tanpa menu. Karena Anda ingin tur untuk semua role, mockup ini memberi Viewer menu yang sama (PDF + Putar ulang). Setuju?</div>
<div class="q"><b>5B · User guide.</b> Mockup ini memakai 3 PDF yang sudah jadi (per role). Halaman panduan interaktif di dalam SKM (bagian 2 handoff) belum dibuat. Cukup PDF dulu?</div>
<div class="q"><b>5C · Istilah dari pemilik.</b> Handoff minta Anda mengisi arti UIC, FF, SO/MI, AR, Takeout, Sertim, dan satu kalimat per tahap. Tur tidak membutuhkannya, tapi panduan akan lebih baik. Mau dikirim sekarang atau nanti?</div>
</section>

<section class="card" id="b6"><h2><span class="lab">6</span>Bila disetujui ("build"), yang berubah</h2>
<div class="scroll"><table><tr><th>Yang harus diganti</th><th>Berubah?</th></tr>
<tr><td>Code.gs (+ appsscript.json)</td><td>Ya: tombol ?, tur, PDF panduan per role, simpan "tur sudah dilihat" per akun.</td></tr>
<tr><td>Script penerima (sheet unit)</td><td>Tidak berubah.</td></tr>
<tr><td>Database (tab & kolom)</td><td>Tidak berubah. Tanda "sudah dilihat" disimpan di Script Properties seperti tema.</td></tr></table></div>
<p class="lead">Belum diukur: tambahan ukuran Code.gs karena PDF ikut tertanam (±2,4–3,8 MB per PDF). Pilihan lain: PDF di folder Drive SKM. Akan saya ukur saat build.</p>
</section>
</div></div>
<script>
{
const T = ${data};
const IMG = ${JSON.stringify(IMG)};
const $ = s => document.getElementById(s);
let R = 'A', i = 0;
const stage = $('stage'), hole = $('hole'), tip = $('tip');
function pasang() {
  const s = T[R][i], W = stage.clientWidth, H = stage.clientHeight, k = s.kotak;
  if (!k) { hole.classList.add('none'); tip.style.left = (W - tip.offsetWidth) / 2 + 'px'; tip.style.top = (H - tip.offsetHeight) / 2 + 'px'; return; }
  hole.classList.remove('none');
  const x = k.x / 100 * W, y = k.y / 100 * H, w = k.w / 100 * W, h = k.h / 100 * H;
  Object.assign(hole.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  if (innerWidth <= 600) return;
  const tw = tip.offsetWidth, th = tip.offsetHeight, g = 14; let tx, ty = y;
  if (x + w + g + tw < W - 8) tx = x + w + g; else if (x - g - tw > 8) tx = x - g - tw;
  else { tx = x + w / 2 - tw / 2; ty = y + h + g + th < H - 8 ? y + h + g : y - g - th; }
  tip.style.left = Math.max(8, Math.min(W - tw - 8, tx)) + 'px'; tip.style.top = Math.max(8, Math.min(H - th - 8, ty)) + 'px';
}
function tampil() {
  const L = T[R], s = L[i];
  $('end').hidden = true; tip.hidden = false; hole.hidden = false;
  $('simg').src = IMG[s.img]; $('simg').alt = 'Layar SKM: ' + s.judul;
  $('tn').textContent = (i + 1) + ' dari ' + L.length; $('tj').textContent = s.judul; $('tt').textContent = s.teks;
  $('bKembali').hidden = i === 0; $('bLanjut').textContent = i === L.length - 1 ? 'Selesai' : 'Lanjut';
  document.querySelectorAll('#steps button').forEach((b, j) => b.setAttribute('aria-current', j === i));
  requestAnimationFrame(pasang);
}
function akhir(lewat) {
  tip.hidden = true; hole.hidden = true; $('end').hidden = false;
  $('endT').textContent = lewat ? 'Tur dihentikan' : 'Tur selesai';
  $('endS').textContent = 'Kembali ke halaman semula. Putar lagi kapan saja lewat tombol ? › Putar ulang tur.';
}
function role(r) {
  R = r; i = 0;
  document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === r));
  $('jml').textContent = T[R].length + ' langkah';
  $('steps').innerHTML = T[R].map((s, j) => '<li><button type="button" data-j="' + j + '"><i>' + (j + 1) + '</i><span><b></b><small></small></span></button></li>').join('');
  document.querySelectorAll('#steps button').forEach((b, j) => { b.querySelector('b').textContent = T[R][j].judul; b.querySelector('small').textContent = T[R][j].teks; b.onclick = () => { i = j; tampil(); }; });
  tampil();
}
$('bLanjut').onclick = () => { if (i < T[R].length - 1) { i++; tampil(); } else akhir(false); };
$('bKembali').onclick = () => { if (i > 0) { i--; tampil(); } };
$('bLewati').onclick = () => akhir(true);
$('bUlang').onclick = () => { i = 0; tampil(); };
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => role(b.dataset.r));
document.addEventListener('keydown', e => {
  if (!$('end').hidden || e.target.closest('input,textarea')) return;
  const r = stage.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); $('bLanjut').click(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); $('bKembali').click(); } else if (e.key === 'Escape') $('bLewati').click();
});
new ResizeObserver(() => pasang()).observe(stage);
// bagian 1: gambar menu bantuan (langkah terakhir Admin) + penanda
const b = T.A[T.A.length - 1], sh = $('shot1');
sh.innerHTML = '<img alt="Kepala halaman SKM dengan tombol ? dan menunya">';
sh.querySelector('img').src = IMG[b.img];
const k = b.kotak;
sh.insertAdjacentHTML('beforeend', '<span class="mk" style="left:' + k.x + '%;top:' + k.y + '%;width:' + k.w + '%;height:' + k.h + '%"><b>1A</b></span><span class="mk" style="left:' + (k.x - 12) + '%;top:' + (k.y + k.h + 1) + '%;width:17%;height:13%"><b>1B</b></span>');
role('A');
}
</script>`;
fs.writeFileSync(OUT, html);
console.log(OUT, (fs.statSync(OUT).size / 1e6).toFixed(1) + ' MB');
