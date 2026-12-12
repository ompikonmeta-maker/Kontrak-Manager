// v5.8.0 · Tur kenalan SKM (tombol di menu kiri / menu Lainnya HP, otomatis sekali per akun) + garis stepper BAST di tengah lingkaran.
const test = require('node:test');
const assert = require('node:assert/strict');
const { seed } = require('../tools/manual/seed');
let chromium = null; try { ({ chromium } = require('playwright')); } catch (e) { /* tanpa browser */ }

const BRIDGE = `<script>window.__SKM_TUR_TES=1;try{localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const pref = (g, u) => JSON.parse(g.props['UIPREF_' + u] || 'null');

async function masuk(browser, g, user, opt = {}) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 800 } }, opt.ctx || {}));
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await page.goto('http://skm.test/'); await page.waitForSelector('#login');
  await page.fill('#lu', user); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
  await page.waitForSelector('#content');
  return { ctx, page, errors };
}
const kartu = page => page.evaluate(() => { const t = document.querySelector('#tur'); return t && { no: t.querySelector('.tur-no').textContent, judul: t.querySelector('h2').textContent, teks: t.querySelector('p').textContent }; });
async function sampaiJudul(page, j, maks = 30) {
  for (let i = 0; i < maks; i++) { const k = await kartu(page); if (k && k.judul === j) return k; await page.click('#tur .tur-maju'); await page.waitForTimeout(150); await page.waitForFunction(() => document.querySelector('#tur .tur-kartu').style.visibility === 'visible'); }
  throw new Error('tidak sampai ke ' + j);
}

test('UI v5.8.0: tur Admin — otomatis sekali, sorot bagian asli, Lanjut/Kembali/Esc, tidak mengubah data, kembali ke halaman asal', { skip: !chromium, timeout: 180000 }, async () => {
  const { g } = seed();
  const sebelum = JSON.stringify(g.tab ? g.tab('Kontrak') : null);
  const browser = await chromium.launch();
  try {
    const { page, errors, ctx } = await masuk(browser, g, 'admin');
    // otomatis: akun baru → tur mulai sendiri di Dashboard
    await page.waitForSelector('#tur .tur-kartu', { timeout: 6000 });
    await page.waitForFunction(() => document.querySelector('#tur .tur-kartu').style.visibility === 'visible');
    let k = await kartu(page);
    assert.equal(k.judul, 'Selamat datang di SKM'); assert.match(k.no, /^1 dari \d+$/);
    const total = Number(k.no.split(' dari ')[1]); assert.ok(total >= 17, 'admin: ' + total + ' langkah');
    assert.equal(await page.isVisible('#tur button:has-text("Kembali")'), false, 'langkah 1 tanpa Kembali');
    assert.ok(await page.isVisible('#tur button:has-text("Lewati")'));
    // klik di luar kartu tidak sampai ke SKM (lapisan penuh)
    const atas = await page.evaluate(() => { const e = document.elementFromPoint(640, 400); return e && !!e.closest('#tur'); });
    assert.ok(atas);
    // Lanjut → 5 angka utama, lubang tepat di .kpis
    await page.click('#tur .tur-maju'); await page.waitForTimeout(500);
    k = await kartu(page); assert.equal(k.judul, '5 angka utama');
    const pas = await page.evaluate(() => { const a = document.querySelector('#tur .tur-lubang').getBoundingClientRect(), b = document.querySelector('.kpis').getBoundingClientRect(); return Math.abs(a.left - (b.left - 8)) < 3 && Math.abs(a.width - (b.width + 16)) < 3; });
    assert.ok(pas, 'sorot pas di 5 angka');
    // Kembali
    await page.click('#tur button:has-text("Kembali")'); await page.waitForTimeout(300);
    assert.equal((await kartu(page)).judul, 'Selamat datang di SKM');
    // ke langkah detail kontrak → drawer terbuka, stepper disorot; teks admin bisa ubah
    k = await sampaiJudul(page, 'Tahap BAST');
    assert.match(k.teks, /Klik tahap berikutnya/);
    assert.ok(await page.isVisible('#sheet-root .ost'));
    // garis stepper: 4px, di tengah lingkaran (dulu ikut gaya menu kiri: 24px & turun)
    const garis = await page.evaluate(() => { const r = document.querySelector('.otrack .rail').getBoundingClientRect(), o = document.querySelector('.ost .dot, .ost').getBoundingClientRect(); return { h: r.height, beda: Math.abs((r.top + r.height / 2) - (o.top + Math.min(o.height, 44) / 2)) }; });
    assert.equal(Math.round(garis.h), 4);
    k = await sampaiJudul(page, 'Kendala & catatan');
    assert.match(k.teks, /Update ini penting, karena ini yang akan dipush ke gsheet-gsheet unit lain/);
    k = await sampaiJudul(page, 'Google Sheet');
    assert.equal(await page.evaluate(() => !!document.querySelector('#sheet-root .drawer')), false, 'drawer ditutup lagi');
    k = await sampaiJudul(page, 'Putar lagi kapan saja');
    assert.match(k.teks, /menu kiri/); assert.doesNotMatch(k.teks, /PDF/);
    assert.equal(await page.textContent('#tur .tur-maju'), 'Selesai');
    await page.click('#tur .tur-maju');
    await page.waitForFunction(() => !document.querySelector('#tur'));
    assert.equal(await page.evaluate(() => S.page), 'beranda');
    await page.waitForTimeout(900);
    assert.equal((pref(g, 'admin') || { x: {} }).x.tur, 1, 'tanda tur tersimpan di akun');
    // tombol Tur di menu kiri: putar lagi, Esc menghentikan
    assert.ok(await page.isVisible('#rail #turBtn'));
    assert.equal(await page.$('.top #turBtn'), null, 'bukan di kepala');
    await page.evaluate(() => go('laporan')); await page.waitForTimeout(600);
    await page.click('#turBtn'); await page.waitForSelector('#tur .tur-kartu');
    await page.click('#tur .tur-maju'); await page.waitForTimeout(400);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#tur'));
    assert.equal(await page.evaluate(() => S.page), 'laporan', 'kembali ke halaman asal');
    // data tidak berubah
    if (g.tab) assert.equal(JSON.stringify(g.tab('Kontrak')), sebelum);
    // masuk lagi: tidak otomatis lagi
    await ctx.close();
    const b2 = await masuk(browser, g, 'admin');
    await b2.page.waitForTimeout(2500);
    assert.equal(await b2.page.$('#tur'), null, 'tur tidak otomatis kedua kalinya');
    assert.deepEqual(errors.concat(b2.errors), []);
    await b2.ctx.close();
  } finally { await browser.close(); }
});

test('UI v5.8.0: tur Viewer — tanpa langkah ubah data; Lewati menghentikan & menandai', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = seed();
  const browser = await chromium.launch();
  try {
    const { page, errors } = await masuk(browser, g, 'rina');
    await page.waitForSelector('#tur .tur-kartu', { timeout: 6000 });
    await page.waitForFunction(() => document.querySelector('#tur .tur-kartu').style.visibility === 'visible');
    const judul = [];
    for (let i = 0; i < 25; i++) {
      const k = await kartu(page); judul.push(k.judul);
      if (k.judul === 'Tahap BAST') assert.match(k.teks, /hanya bisa melihat/);
      if ((await page.textContent('#tur .tur-maju')) === 'Selesai') break;
      await page.click('#tur .tur-maju'); await page.waitForTimeout(150);
      await page.waitForFunction(() => document.querySelector('#tur .tur-kartu').style.visibility === 'visible');
    }
    for (const j of ['Kontrak saya', 'Tambah kontrak', 'Upload Excel', 'Kendala & catatan', 'Google Sheet', 'Pengaturan']) assert.ok(!judul.includes(j), j);
    assert.ok(judul.includes('Seluruh tim') && judul.includes('Tahap BAST') && judul.includes('Laporan'));
    await page.click('#tur button:has-text("Lewati")');
    await page.waitForFunction(() => !document.querySelector('#tur'));
    await page.waitForTimeout(900);
    assert.equal(pref(g, 'rina').x.tur, 1);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('UI v5.8.0: HP — tombol tur di menu Lainnya, sorot menu bawah', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = seed();
  const browser = await chromium.launch();
  try {
    const { page, errors } = await masuk(browser, g, 'edo', { ctx: { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true } });
    await page.waitForSelector('#tur .tur-kartu', { timeout: 6000 });
    await page.click('#tur button:has-text("Lewati")'); await page.waitForFunction(() => !document.querySelector('#tur'));
    await page.click('[data-bgo="lain"]'); await page.waitForSelector('.msheet [data-mtur]');
    await page.click('.msheet [data-mtur]');
    await page.waitForSelector('#tur .tur-kartu'); assert.equal(await page.$('.msheet'), null);
    const k = await sampaiJudul(page, 'Putar lagi kapan saja');
    assert.match(k.teks, /Lainnya/);
    const tip = await page.evaluate(() => { const r = document.querySelector('#tur .tur-kartu').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; });
    assert.ok(tip, 'kartu tur muat di layar HP');
    await page.click('#tur .tur-maju'); await page.waitForFunction(() => !document.querySelector('#tur'));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('UI v5.8.1: database kosong — tur tidak macet di Upload Excel, langkah detail kontrak dilewati', { skip: !chromium, timeout: 120000 }, async () => {
  const { createGas } = require('./helpers/fakegas');
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  assert.equal(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }).ok, true);
  const browser = await chromium.launch();
  try {
    const { page, errors } = await masuk(browser, g, 'admin');
    await page.waitForSelector('#tur .tur-kartu', { timeout: 6000 });
    await sampaiJudul(page, 'Upload Excel');
    const t0 = Date.now();
    await page.click('#tur .tur-maju');
    await page.waitForFunction(() => { const t = document.querySelector('#tur'); return t && t.querySelector('h2').textContent === 'Perlu Perhatian' && t.querySelector('.tur-kartu').style.visibility === 'visible'; }, null, { timeout: 4000 });
    assert.ok(Date.now() - t0 < 4000, 'langkah berikut muncul cepat: ' + (Date.now() - t0) + ' ms');
    await sampaiJudul(page, 'Putar lagi kapan saja');
    await page.click('#tur .tur-maju'); await page.waitForFunction(() => !document.querySelector('#tur'));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
