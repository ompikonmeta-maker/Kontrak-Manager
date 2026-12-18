// v5.6.1 · tabel Google Sheet di HP: mulai terlipat, kolom tambahan tersembunyi, tombol aksi satu baris. (Pembuka sama dengan f4b.ui.test.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const BRIDGE = `<script>/* v5.7.0: tes memakai login mode kucing (form langsung tampil) kecuali diatur lain */try{localStorage.getItem('skm-login-mode')||localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const OUT = process.env.SKM_SHOT || '';
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
const URL = 'https://script.google.com/macros/s/AKfycbMANSOL/exec';
function siapkan() {
  const unit = createUnit({ url: URL, secret: 'r', nama: 'Mansol', tabs: { 'Data Mansol': [['No SPK', 'UIC TSAT 21/11', 'UIC TSAT 30/11', 'UPDATE SI', 'Nilai', 'SO'],
    ['KL.0001/TSAT/2026', 'SO-FF', '', '', 'Rp 412.500.000', ''], ['KL.0002/TSAT/2026', 'FF', '', '', '100000000', '4100012345'], ['KL.0003/TSAT/2026', 'SO-FF', '', '', '', '']] } });
  const g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  ok(g.api(t, 'users.simpan', { baru: true, username: 'edo', nama: 'Edo', alias: 'Edo', role: 'STAFF', password: { mode: 'ketik', nilai: 'Sementara2026' } }));
  const te = g.api(null, 'login', { username: 'edo', password: 'Sementara2026' }).data.token; ok(g.api(te, 'gantiPassword', { baru: 'RahasiaEdo2026' }));
  for (const [no, nilai, pic] of [['KL.0001/TSAT/2026', '412500000', 'omPik'], ['KL.0002/TSAT/2026', '100000000', 'omPik'], ['KL.0003/TSAT/2026', '', 'Edo']])
    ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'K', UIC: 'SO-FF', PIC: pic, NilaiKontrak: nilai } } }));
  const kol = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: 'UIC TSAT 30/11' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI' },
    { Field: 'NILAI', Arah: 'BACA', JudulHeader: 'Nilai' }, { Field: 'NO_ORDER', Arah: 'BACA', JudulHeader: 'SO' }];
  const id = ok(g.api(t, 'target.simpan', { target: { Nama: 'Mansol', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'Data Mansol', FilterJudul: 'UIC TSAT 21/11', FilterTeks: 'FF' }, kolom: kol, rahasia: 'r' })).id;
  ok(g.api(t, 'target.tes', { id }));
  unit.ctx.skmPasang();
  ok(g.api(t, 'target.update', { id }));
  // kejadian: edit manual di sheet, data kontrak berubah, kontrak dipindah unit
  unit.edit('Data Mansol', 2, 4, 'BAST DONE', 'staf.mansol@contoh.co.id');
  unit.tab('Data Mansol').set(2, 5, 'Rp 415.000.000');
  unit.edit('Data Mansol', 3, 3, 'COMM-ENS', '');
  ok(g.api(t, 'target.cek', { id }));
  return { g, t, unit, id };
}
async function buka(g, user, pw, vp) {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: vp || { width: 1400, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => { await new Promise(r => setTimeout(r, 20)); return JSON.stringify(g.api(...JSON.parse(a))); });
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  try {
    await page.goto('http://skm.test/'); await page.fill('#lu', user); await page.fill('#lp', pw); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 });
  } catch (e) { await browser.close(); throw e; }
  return { browser, page, errors };
}


test('UI v5.6.1: Google Sheet di HP terlipat rapi; menu kiri pakai label pendek', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = siapkan();
  const { browser, page, errors } = await buka(g, 'admin', 'Rahasia2026', { width: 390, height: 844 });
  try {
    await page.waitForSelector('.loadov', { state: 'detached', timeout: 15000 }).catch(() => {});
    await page.evaluate(() => go('gsheet')); await page.waitForSelector('tr.grow');
    assert.equal(await page.$$eval('tr.gdet', x => x.length), 0, 'mulai terlipat di HP');
    assert.deepEqual(await page.$$eval('tr.grow td.hp-x', x => x.map(e => getComputedStyle(e).display)), ['none', 'none', 'none'], 'kolom tambahan tersembunyi');
    const tombol = await page.$$eval('tr.grow td.gakt > button', x => x.map(b => { const r = b.getBoundingClientRect(); return Math.round((r.top + r.bottom) / 2); }));
    assert.ok(tombol.length >= 3 && new Set(tombol).size === 1, 'tombol aksi satu baris: ' + tombol);
    await page.click('tr.grow td.ttl b'); await page.waitForSelector('tr.gdet');
    await page.click('tr.grow td.ttl b'); await page.waitForFunction(() => !document.querySelector('tr.gdet'));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, 'tidak melebar');
    // laptop: tetap terbuka seperti dulu
    await page.setViewportSize({ width: 1300, height: 820 }); await page.evaluate(() => { S.gsBuka = ''; go('gsheet'); }); await page.waitForSelector('tr.gdet');
    assert.equal(await page.$eval('[data-go="gsheet"] .sl', e => e.textContent), 'Sheet unit');
    assert.equal(await page.$eval('[data-go="gsheet"] .sl', e => getComputedStyle(e).display), 'block');
    assert.ok(await page.$eval('[data-go="gsheet"] .sl', e => e.scrollWidth <= e.clientWidth + 1), 'v5.12.0: label "Sheet unit" tidak terpotong');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
