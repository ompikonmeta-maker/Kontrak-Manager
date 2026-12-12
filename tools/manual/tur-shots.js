// Mockup tur rev 1: potret layar SKM asli per langkah tur + posisi sorotan (persen). node tools/manual/tur-shots.js <folder>
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { seed } = require('./seed');
const OUT = process.argv[2] || 'tur-shots'; fs.mkdirSync(OUT, { recursive: true });
const BRIDGE = `<script>try{localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
// r = role (A Admin, M MASTER, V Viewer). target: CSS | 't:Teks persis' | 'all:css' (gabungan). teks boleh per role.
const BAB = [
  { id: 'sambut', r: 'AMV', hal: 'beranda', judul: 'Selamat datang di SKM', teks: 'SKM (Status-Kontrak Manager) mencatat perjalanan dokumen tagih BAST/BAA setiap kontrak sampai selesai. Tur singkat ini menunjukkan bagian pentingnya.' },
  { id: 'angka', r: 'AMV', hal: 'beranda', target: '.kpis', judul: '5 angka utama', teks: 'Kondisi kontrak tim hari ini. Klik angka untuk membuka daftarnya.' },
  { id: 'tahap', r: 'AMV', hal: 'beranda', target: '#vbars', judul: 'Perjalanan kontrak', teks: 'Setiap kontrak melewati tahap BAST dari kiri ke kanan. Label merah = kontrak yang terlalu lama di tahap itu.' },
  { id: 'umur', r: 'AMV', hal: 'beranda', target: '#donut', judul: 'Warna umur', teks: 'Hijau aman, kuning mendekati batas, merah lewat batas. Yang merah perlu segera diurus.' },
  { id: 'milik', r: 'AM', hal: 'beranda', target: 't:Milik saya', judul: 'Kontrak saya', teks: 'Pilih Milik saya untuk melihat kontrak dengan PIC kamu saja. Tim SI = seluruh tim.' },
  { id: 'tim', r: 'V', hal: 'beranda', target: 't:Tim SI', judul: 'Seluruh tim', teks: 'Tim SI menampilkan semua kontrak tim. Viewer memakai tampilan ini.' },
  { id: 'tindak', r: 'AMV', hal: 'beranda', target: '.card.tindak', judul: 'Perlu tindakan', teks: 'Ringkasan kerja yang harus diurus. Tombol di kanan atasnya membuka daftar lengkap.' },
  { id: 'cari', r: 'AMV', hal: 'beranda', target: '#palBtn', judul: 'Cari cepat', teks: 'Ketik nomor kontrak, SO/MI, atau nama pelanggan. Pintas: Ctrl K.' },
  { id: 'daftar', r: 'AMV', hal: 'kontrak', target: '#content table', judul: 'Daftar kontrak', teks: 'Semua kontrak ada di menu Kontrak. Klik satu baris untuk membuka detailnya.' },
  { id: 'tambah', r: 'AM', hal: 'kontrak', target: '#addK', judul: 'Tambah kontrak', teks: 'Daftarkan kontrak baru satu per satu dari sini.' },
  { id: 'upload', r: 'A', hal: 'kontrak', target: 't:Upload Excel', judul: 'Upload Excel', teks: 'Tambah banyak kontrak sekaligus memakai template Excel.' },
  { id: 'bast', r: 'AMV', hal: 'kontrak', detail: 1, target: 'all:.ost', judul: 'Tahap BAST', teks: { A: 'Klik tahap berikutnya untuk memindahkan kontrak. Tersimpan otomatis, tanpa tombol Simpan.', M: 'Klik tahap berikutnya untuk memindahkan kontrak. Tersimpan otomatis, tanpa tombol Simpan.', V: 'Posisi kontrak di tahap BAST. Viewer hanya bisa melihat, tidak mengubah.' } },
  { id: 'catat', r: 'AM', hal: 'kontrak', detail: 1, target: 'all:#dkend,#duic,#dupd', judul: 'Kendala & catatan', teks: 'Catat hambatan, UIC, dan kondisi terkini di sini. Semua tersimpan otomatis.' },
  { id: 'perhatian', r: 'AMV', hal: 'beranda', target: '[data-go=perhatian]', judul: 'Perlu Perhatian', teks: 'Daftar kerja harian. Kontrak hilang sendiri dari daftar saat sudah beres.' },
  { id: 'antrian', r: 'AMV', hal: 'beranda', target: '[data-go=antrian]', judul: 'Antrian', teks: { A: 'Nomor kontrak baru dari sheet unit. Daftarkan atau aliaskan dari sini.', M: 'Nomor kontrak baru dari sheet unit. Daftarkan atau aliaskan dari sini.', V: 'Nomor kontrak baru dari sheet unit yang belum terdaftar di SKM.' } },
  { id: 'laporan', r: 'AMV', hal: 'beranda', target: '[data-go=laporan]', judul: 'Laporan', teks: 'Rekap per tahun, triwulan, atau bulan. Bisa dicetak dan diunduh ke Excel.' },
  { id: 'gsheet', r: 'A', hal: 'beranda', target: '[data-go=gsheet]', judul: 'Google Sheet', teks: 'SKM menulis status ke sheet unit lain. Cek saja dulu, lalu Update.' },
  { id: 'atur', r: 'A', hal: 'beranda', target: 'all:[data-go=pengaturan],[data-go=users],[data-go=role],[data-go=sistem]', judul: 'Pengaturan', teks: 'Tahap & batas aging, akun tim, izin role, dan backup database.' },
  { id: 'lonceng', r: 'AMV', hal: 'beranda', target: '#bellBtn', judul: 'Notifikasi', teks: 'Kabar baru muncul di lonceng: antrian, perubahan di sheet, tugas PIC.' },
  { id: 'bantuan', r: 'AMV', hal: 'beranda', target: '#helpBtn', menu: 1, judul: 'Butuh bantuan?', teks: 'Tombol ? membuka panduan PDF untuk role kamu dan memutar tur ini lagi.' }
];
const PASANG_TANYA = () => {   // tombol ? tiruan (belum ada di SKM): tepat sebelum tombol tema
  if (document.getElementById('helpBtn')) return;
  const t = document.getElementById('themeBtn'); const b = t.cloneNode(false); b.id = 'helpBtn'; b.title = 'Bantuan: panduan & putar ulang';
  b.innerHTML = '<span style="font:700 17px Poppins,sans-serif;line-height:1">?</span>'; t.before(b);
};
(async () => {
  const { g } = seed();
  const browser = await chromium.launch();
  const hasil = {};
  for (const [user, k] of [['admin', 'A'], ['edo', 'M'], ['rina', 'V']]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });
    page.on('pageerror', e => console.log('ERR', e.message));
    await page.exposeFunction('__gas', async (n, a) => JSON.stringify(g.api(...JSON.parse(a))));
    const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
    await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
    await page.goto('http://skm.test/'); await page.waitForSelector('#login');
    await page.fill('#lu', user); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('#content'); await page.waitForTimeout(2500);
    if (k === 'V') { await page.click('text=Tim SI'); await page.waitForTimeout(1000); }
    hasil[k] = [];
    let halNow = 'beranda', detailBuka = false;
    for (const b of BAB.filter(b => b.r.includes(k))) {
      if (b.hal !== halNow || (detailBuka && !b.detail)) {
        await page.keyboard.press('Escape'); await page.evaluate(h => go(h), b.hal); await page.waitForTimeout(1400); halNow = b.hal; detailBuka = false;
        if (k === 'V' && b.hal === 'beranda') { await page.click('text=Tim SI'); await page.waitForTimeout(900); }
      }
      if (b.detail && !detailBuka) { await page.click('#content tbody tr td:last-child'); await page.waitForTimeout(1500); detailBuka = true; }
      await page.evaluate(PASANG_TANYA);
      await page.evaluate(() => document.querySelectorAll('.menu').forEach(m => m.remove()));
      const kotak = await page.evaluate(t => {
        if (!t) return null;
        let l;
        if (t.startsWith('all:')) l = [...document.querySelectorAll(t.slice(4))];
        else if (t.startsWith('t:')) { const s = t.slice(2), a = [...document.querySelectorAll('body *')].filter(e => (e.textContent || '').trim() === s && e.getBoundingClientRect().width); l = a.filter(e => !a.some(o => o !== e && e.contains(o))).slice(0, 1); }
        else l = [document.querySelector(t)];
        l = l.filter(e => e && e.getBoundingClientRect().width);
        if (!l.length) return null;
        l[0].scrollIntoView({ block: 'center', behavior: 'instant' });
        const r = l.map(e => e.getBoundingClientRect()), p = 8;
        const x = Math.max(6, Math.min(...r.map(q => q.left)) - p), y = Math.max(6, Math.min(...r.map(q => q.top)) - p);
        const x2 = Math.min(innerWidth - 6, Math.max(...r.map(q => q.right)) + p), y2 = Math.min(innerHeight - 6, Math.max(...r.map(q => q.bottom)) + p);
        return { x: x / innerWidth * 100, y: y / innerHeight * 100, w: (x2 - x) / innerWidth * 100, h: (y2 - y) / innerHeight * 100 };
      }, b.target || '');
      if (b.target && !kotak) { console.log('LEWAT', k, b.id); continue; }
      if (b.menu) await page.evaluate(() => menuAksi(document.getElementById('helpBtn'), [{ i: 'doc', l: 'User guide (PDF)', fn() {} }, { i: 'sync', l: 'Putar ulang tur', fn() {} }]));
      await page.waitForTimeout(500);
      const f = `${k}-${b.id}.jpg`;
      await page.screenshot({ path: path.join(OUT, f), type: 'jpeg', quality: 80 });
      hasil[k].push({ id: b.id, judul: b.judul, teks: typeof b.teks === 'string' ? b.teks : b.teks[k], img: f, kotak });
      if (b.menu) await page.evaluate(() => closeMenu());
      if (!b.detail) await page.evaluate(() => scrollTo(0, 0));
    }
    console.log(k, hasil[k].length, 'langkah');
    await page.close();
  }
  fs.writeFileSync(path.join(OUT, 'tur.json'), JSON.stringify(hasil, null, 1));
  await browser.close();
})();
