// Ambil gambar layar SKM asli (data contoh) + nomor penunjuk untuk Panduan Pemula.
// node tools/manual/shots.js <folder-keluar>
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { seed } = require('./seed');
const OUT = process.argv[2] || 'manual-shots'; fs.mkdirSync(OUT, { recursive: true });
const BRIDGE = mode => `<script>try{localStorage.setItem('skm-login-mode','${mode}')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const W = { width: 1280, height: 800 };
async function halaman(browser, g, mode, vp) {
  const page = await browser.newPage({ viewport: vp || W, deviceScaleFactor: 2 });
  page.on('pageerror', e => console.log('ERR', e.message));
  await page.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE(mode) + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await page.goto('http://skm.test/'); await page.waitForSelector('#login');
  return page;
}
async function masuk(browser, g, user, vp) {
  const page = await halaman(browser, g, 'kucing', vp);
  await page.fill('#lu', user); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
  await page.waitForSelector('#content', { timeout: 20000 }); await page.waitForTimeout(2500);
  return page;
}
// nomor penunjuk: [penunjuk, nomor] — penunjuk = CSS, atau 't:Teks' (elemen terkecil yang teksnya persis itu)
async function tandai(page, marks) {
  await page.evaluate(marks => {
    document.querySelectorAll('.mk-badge').forEach(e => e.remove());
    const cari = s => {
      if (s.startsWith('p:')) { const t = s.slice(2), all = [...document.querySelectorAll('body *')].filter(e => (e.textContent || '').trim().startsWith(t) && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().top < innerHeight && e.getBoundingClientRect().bottom > 0); return all.filter(e => !all.some(o => o !== e && e.contains(o)))[0]; }
      if (!s.startsWith('t:')) return [...document.querySelectorAll(s)].find(e => { const r = e.getBoundingClientRect(); return r.width && r.height && r.bottom > 0 && r.top < innerHeight; });
      const t = s.slice(2), all = [...document.querySelectorAll('body *')].filter(e => (e.textContent || '').trim() === t && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().top < innerHeight);
      return all.filter(e => !all.some(o => o !== e && e.contains(o)))[0];
    };
    for (const [s, n, pos] of marks) {
      const e = cari(s); if (!e) { console.log('TIDAK ADA ' + s); continue; }
      const r = e.getBoundingClientRect(), b = document.createElement('div'); b.className = 'mk-badge'; b.textContent = n;
      const kecil = r.height < 60; let x = pos === 'c' ? r.left + r.width / 2 - 13 : kecil ? r.left - 8 : r.left - 10, y = pos === 'c' ? r.top + r.height / 2 - 13 : kecil ? r.top - 22 : r.top - 10;
      x = Math.max(2, Math.min(innerWidth - 28, x)); y = Math.max(2, Math.min(innerHeight - 28, y));
      Object.assign(b.style, { position: 'fixed', left: x + 'px', top: y + 'px', width: '24px', height: '24px', borderRadius: '50%', background: '#C94127', color: '#fff', font: '700 13px Poppins,sans-serif', display: 'grid', placeItems: 'center', zIndex: 99999, boxShadow: '0 0 0 3px #fff, 0 2px 8px rgba(0,0,0,.35)', pointerEvents: 'none' });
      document.body.appendChild(b);
    }
  }, marks);
}
const shot = async (page, nama, marks) => { await page.waitForTimeout(600); if (marks) await tandai(page, marks); await page.screenshot({ path: path.join(OUT, nama + '.png') }); await page.evaluate(() => document.querySelectorAll('.mk-badge').forEach(e => e.remove())); console.log(nama); };
const go = async (page, p) => { await page.evaluate(p => go(p), p); await page.waitForTimeout(1500); };
const tutup = async page => { await page.keyboard.press('Escape'); await page.mouse.click(1250, 790); await page.waitForTimeout(400); };
page_log = p => p.on('console', m => { if (/TIDAK ADA/.test(m.text())) console.log('  ' + m.text()); });

const M = {
  beranda: [['#railLogo', 1], ['#palBtn', 2], ['#syncChip', 3], ['#bellBtn', 4], ['#themeBtn', 5], ['#meBtn', 6], ['t:Tim SI', 7], ['.kpis', 8], ['#vbars', 9], ['#donut', 10]],
  kontrak: [['.ktabs', 1], ['.ktools input', 2], ['t:Filter', 3], ['#addK', 4], ['t:Upload Excel', 5], ['t:Export', 6], ['.chipf', 7], ['#content tbody tr td:nth-child(2)', 8], ['p:Aging', 9]],
  detail: [['#dprev', 1], ['#dpic', 2], ['t:Riwayat', 3], ['.ost.cur', 4], ['#dkend', 5], ['#duic', 6], ['#dupd', 7], ['p:Tampil di sheet unit', 8], ['#dmore', 9]],
  perhatian: [['t:Milik saya', 1], ['t:Mengerti', 2], ['p:BAST lewat batas aging tahap', 3], ['t:Lihat di Kontrak', 4]],
  antrian: [['t:Mengerti', 1], ['#content tbody tr input', 2], ['t:Aliaskan', 3], ['t:Pilih semua', 4]],
  laporan: [['t:Tahunan', 1], ['.lp-bar select', 2], ['t:Filter', 3], ['t:Buat ulang', 4], ['t:Cetak / PDF', 5], ['t:Unduh xlsx', 6], ['.lp-kpis', 7], ['#lpCh', 8]],
  gsheet: [['#gsAdd', 1], ['p:Sinkron otomatis', 2], ['#otoJalan', 3], ['t:Cek', 4], ['t:Update', 5], ['t:Tes koneksi', 6], ['t:Lihat riwayat tulis', 7]],
  pengaturan: [['.dtabs', 1], ['t:Tahap baru', 2], ['#content input[type=number],#content td input', 3], ['t:Tersimpan otomatis', 4]],
  users: [['#content input', 1], ['t:Tambah user', 2], ['.chipf', 3], ['#content tbody tr td:last-child button,#content tbody tr td:last-child', 4]],
  role: [['p:Matriks izin', 1], ['t:Role baru', 2], ['#content tbody tr input', 3]],
  sistem: [['.dtabs', 1], ['p:Database', 2], ['t:Jalankan', 3]],
  upload: [['t:Unduh template', 1], ['t:Pilih file', 2], ['t:Import sheet FF lama', 3]],
};
(async () => {
  const { g } = seed();
  const browser = await chromium.launch();
  let p = await halaman(browser, g, 'tongkat');
  await p.waitForTimeout(1200); await shot(p, 'login-1', [['#wand', 1, 'c']]);
  await p.focus('#wand'); await p.keyboard.press('Enter'); await p.waitForFunction(() => document.getElementById('login').classList.contains('lit')); await p.waitForTimeout(1800);
  await shot(p, 'login-2', [['#lu', 1], ['#lp', 2], ['#lbtn', 3]]); await p.close();
  for (const [user, kode] of [['admin', 'a'], ['edo', 'm'], ['rina', 'v']]) {
    p = await masuk(browser, g, user); page_log(p);
    if (kode === 'v') { await p.click('text=Tim SI'); await p.waitForTimeout(1200); }
    await shot(p, kode + '-beranda', M.beranda);
    await p.mouse.move(700, 500); await p.mouse.wheel(0, 640); await p.waitForTimeout(700);
    await shot(p, kode + '-beranda2', [['p:Tim per PIC', 1], ['p:Perlu tindakan', 2]]);
    await p.evaluate(() => scrollTo(0, 0));
    await p.click('#railLogo'); await p.waitForTimeout(600); await shot(p, kode + '-menu', [['#lockBtn', 1], ['#outBtn', 2]]); await p.click('#railLogo'); await p.waitForTimeout(400);
    await p.click('#meBtn'); await shot(p, kode + '-akun', [['t:Ganti password', 1], ['.modal .acts .btn.pri', 2]]); await tutup(p);
    await p.click('#bellBtn'); await shot(p, kode + '-lonceng', [['t:Belum dibaca', 1], ['t:Tandai semua sudah dibaca', 2]]); await tutup(p);
    await p.click('#palBtn'); await p.keyboard.type('Bank'); await shot(p, kode + '-cari'); await tutup(p);
    for (const pg of ['kontrak', 'perhatian', 'antrian', 'laporan', 'gsheet', 'pengaturan', 'users', 'role', 'sistem', 'upload']) {
      const boleh = await p.evaluate(pg => !!document.querySelector(`[data-go="${pg}"]`) || (pg === 'upload' && can('kontrak.import')), pg);
      if (!boleh) continue;
      await go(p, pg); await shot(p, kode + '-' + pg, M[pg]);
      if (pg === 'kontrak') {
        await p.click('#content tbody tr td:nth-child(3)'); await p.waitForTimeout(1500); await shot(p, kode + '-detail', M.detail);
        await p.mouse.move(900, 500); await p.mouse.wheel(0, 700); await p.waitForTimeout(600); await shot(p, kode + '-detail2', [['p:Kelengkapan data', 1], ['t:Ubah', 2]]);
        await p.click('text=Riwayat'); await p.waitForTimeout(900); await shot(p, kode + '-riwayat');
        await tutup(p);
      }
      if (pg === 'antrian' && kode !== 'v') { await p.click('#content tbody tr input'); await p.waitForTimeout(600); await shot(p, kode + '-antrian2'); }
      if (pg === 'sistem') { await p.click('[data-systab="backup"]'); await p.waitForTimeout(800); await shot(p, kode + '-backup'); }
    }
    await p.close();
  }
  p = await masuk(browser, g, 'edo', { width: 390, height: 844 }); await shot(p, 'hp-beranda'); await p.close();
  await browser.close();
})();
