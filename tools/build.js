#!/usr/bin/env node
// Menggabungkan src/server/*.js + UI (src/ui) menjadi satu dist/Code.gs, plus dist/appsscript.json.
// Pemakaian: node tools/build.js
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const srv = path.join(root, 'src', 'server');
const ui = path.join(root, 'src', 'ui');
const shared = path.join(root, 'src', 'shared');
const sharedCode = fs.readdirSync(shared).filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(path.join(shared, f), 'utf8').trim()).join('\n');
const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });

// ---------- v5.15.0 · gambar & suara login piknik → dist/piknik.html (file HTML kedua di Apps Script) ----------
const PIKNIK = (() => {
  const dir = path.join(root, 'src', 'piknik'), b64 = (...f) => fs.readFileSync(path.join(dir, ...f)).toString('base64');
  const G = n => b64('gambar', n + '.webp'), bagian = { inti: { komposisi: JSON.parse(fs.readFileSync(path.join(dir, 'komposisi.json'), 'utf8')), peta: { A: G('peta-A'), C: G('peta-C') } }, suara: {} }, kecil = {};
  for (const [c, t] of [['cerah', 'C'], ['senja', 'S'], ['hujan', 'A']]) { bagian[c] = { gambar: G(c), bawah: G('bawah-' + c), topeng: G('topeng-' + t) }; kecil[c] = 'data:image/webp;base64,' + G('kecil-' + c); }
  const latar = { hutan: 'cerah', jangkrik: 'senja', hujan: 'hujan' };
  for (const f of fs.readdirSync(path.join(dir, 'suara')).filter(f => f.endsWith('.mp3')).sort()) { const n = f.slice(0, -4), b = latar[n] ? 'suara-' + latar[n] : 'suara'; (bagian[b] = bagian[b] || {})[n] = b64('suara', f); }
  // baris dipotong 1.000 huruf supaya ringan di editor Apps Script; spasi & baris baru dibuang lagi oleh server
  const isi = Object.keys(bagian).map(n => `<pre data-b="${n}">\n${JSON.stringify(bagian[n]).replace(/(.{1000})/g, '$1\n')}\n</pre>`).join('\n');
  if (/\s/.test(JSON.stringify(bagian))) throw new Error('piknik: isi tidak boleh mengandung spasi');
  const versi = require('crypto').createHash('sha256').update(isi).digest('hex').slice(0, 10);
  return { versi, kecil, html: `<!-- SKM · gambar dan suara halaman login piknik. versi:${versi} · Hasil build, jangan diubah. Suara: rekaman CC0 (OpenGameArt). -->\n${isi}\n<!--SELESAI-->\n` };
})();
fs.writeFileSync(path.join(dist, 'piknik.html'), PIKNIK.html);

// ---------- UI ----------
function buildUi() {
  const tpl = path.join(ui, 'index.html');
  if (!fs.existsSync(tpl)) return '<p>UI belum dibuat.</p>';
  const read = f => fs.readFileSync(path.join(ui, f), 'utf8');
  let html = read('index.html');
  for (const [ph, file] of [['/*STYLES*/', 'styles.css'], ['/*ICONS*/', 'icons.js'], ['/*APP*/', 'app.js']]) {
    if (html.includes(ph)) html = html.split(ph).join(file === 'styles.css' ? read(file) + '\n' + read('ui5.css') + '\n' + read('login.css') : read(file));
  }
  // v5.0.0 · font Poppins (latin 400/500/600/700, OFL) ditanam sebagai base64: tampil sama di semua perangkat, tanpa Google Fonts
  const b64 = f => fs.readFileSync(path.join(ui, 'fonts', f)).toString('base64');
  const fonts = [400, 500, 600, 700].map(w => `@font-face{font-family:Poppins;font-style:normal;font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${b64('poppins-' + w + '.woff2')}) format("woff2")}`)
    // simbol (panah, centang) & teks kode: potongan DejaVu, diganti nama (lisensi di src/ui/fonts)
    .concat([`@font-face{font-family:"SKM Simbol";font-style:normal;font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${b64('skm-simbol.woff2')}) format("woff2")}`,
      `@font-face{font-family:"SKM Mono";font-style:normal;font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${b64('skm-mono.woff2')}) format("woff2")}`,
      // v5.7.0: tulisan mantra login (Lumos/Nox): potongan IM Fell English Italic (OFL), hanya huruf L u m o s N x
      `@font-face{font-family:"SKM Mantra";font-style:italic;font-weight:400;font-display:swap;src:url(data:font/woff2;base64,${b64('fell-mantra.woff2')}) format("woff2")}`,
      // v5.14.0: sapaan setelah masuk (ditulis cahaya tongkat). Calibri dari perangkat dipakai dulu; potongan Carlito (OFL) untuk perangkat tanpa Calibri
      `@font-face{font-family:"SKM Sapaan";font-style:normal;font-weight:400;font-display:swap;src:url(data:font/woff2;base64,${b64('carlito-sapaan.woff2')}) format("woff2")}`]).join('\n');
  html = html.split('/*FONTS*/').join(fonts);
  html = html.split('/*SHARED*/').join(sharedCode);
  html = html.split('/*F2*/').join(['data.js', 'xlsx.js', 'kontrak.js', 'terkait.js', 'upload.js', 'pengaturan.js', 'customer.js', 'dashboard.js', 'import.js', 'sync.js', 'draf.js', 'ubah.js', 'notif.js', 'tur.js', 'laporan.js', 'gerak.js', 'kucing-tinta.js', 'pentas-tinta.js', 'suara-kucing.js', 'tongkat.js', 'piknik.js', 'suara-piknik.js', 'piknik-login.js', 'login.js'].map(read).join('\n'));
  html = html.split('/*PIKNIK_KECIL*/{}').join(JSON.stringify(PIKNIK.kecil));
  // v5.7.0: rekaman kucing login (CC0, base64) — disalin apa adanya dari file, tidak diformat ulang
  html = html.split('<!--REKAMAN-->').join(read('rekaman-kucing.html'));
  return html;
}

// ---------- server ----------
const files = fs.readdirSync(srv).filter(f => f.endsWith('.js')).sort();
const versi = (fs.readFileSync(path.join(srv, '00_Config.js'), 'utf8').match(/VERSI:\s*'([^']+)'/) || [])[1] || '?';
let code = files.map(f => `// ===== ${f} =====\n` + fs.readFileSync(path.join(srv, f), 'utf8').trim() + '\n' +
  (f === '00_Config.js' ? `\n// ===== src/shared (dipakai server dan browser) =====\n${sharedCode}\n` : '')).join('\n');
// script penerima untuk sheet unit (F4a): disalin dari wizard
const penerima = fs.readFileSync(path.join(root, 'src', 'receiver', 'Penerima.gs'), 'utf8');
code += `\n// ===== src/receiver/Penerima.gs (teks untuk disalin pemilik sheet unit) =====\nvar RECEIVER_CODE = ${JSON.stringify(penerima)};\nvar RECEIVER_VERSI = ${(penerima.match(/var SKM_VERSI = (\d+);/) || [])[1] || 1};\n`;
code += `\nvar PIKNIK_VERSI = ${JSON.stringify(PIKNIK.versi)};   // versi file piknik.html yang cocok\n`;
code += `\n// ===== UI (src/ui, disematkan saat build) =====\nvar UI_HTML = ${JSON.stringify(buildUi())};\n`;
fs.writeFileSync(path.join(dist, 'Code.gs'), code);

const manifest = {
  timeZone: 'Asia/Jakarta',
  runtimeVersion: 'V8',
  exceptionLogging: 'STACKDRIVER',
  webapp: { executeAs: 'USER_DEPLOYING', access: 'ANYONE' }
};
fs.writeFileSync(path.join(dist, 'appsscript.json'), JSON.stringify(manifest, null, 2) + '\n');

console.log(`dist/Code.gs (${(code.length / 1024).toFixed(0)} KB, v${versi}) dist/piknik.html (${(PIKNIK.html.length / 1024).toFixed(0)} KB, versi ${PIKNIK.versi}) dan dist/appsscript.json ditulis`);
