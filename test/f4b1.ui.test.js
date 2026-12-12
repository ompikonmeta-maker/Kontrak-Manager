// F4b.1 UI: jendela pindah tahap (tanggal BAST Done, serah terima AR + penerima), kartu BAST, Update detil dikosongkan, tabel tanpa UPDATE SI, Perlu Perhatian nama penerima AR.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const BRIDGE = `<script>/* v5.7.0: tes memakai login mode kucing (form langsung tampil) kecuali diatur lain */try{localStorage.getItem('skm-login-mode')||localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const OUT = process.env.SKM_SHOT || '';
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
test('UI F4b.1: tanggal BAST Done & serah terima AR, Update detil kosong, penerima AR di Perlu Perhatian', { skip: !chromium, timeout: 150000 }, async () => {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'TEL.1276/LG.270/DR3-114000000/2019', JudulKontrak: 'VSAT', EndCustomer: 'DES(PT DAYAH ANUGR', NamaPelanggan: 'TREG', PIC: 'omPik', UIC: 'SO-FF', UpdateDetil: 'eviden lengkap' } } }));
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1400, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await page.exposeFunction('__gas', async (k, a) => { await new Promise(r => setTimeout(r, 20)); return JSON.stringify(g.api(...JSON.parse(a))); });
    const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
    await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
    await page.goto('http://skm.test/'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 });
    await page.click('[data-go="kontrak"]'); await page.waitForSelector('tr[data-k]');
    assert.doesNotMatch(await page.textContent('thead'), /UPDATE SI/);
    await page.click('tr[data-k="K-000001"]'); await page.waitForSelector('.drawer .ost');
    // BAST Done: tanggal wajib, Update detil dikosongkan
    await page.click('.ost[data-t="BAST_DONE"]'); await page.waitForSelector('.modal #mTglD');
    assert.match(await page.textContent('.modal'), /Update detil dikosongkan/);
    await page.fill('.modal #mTglD', '2026-12-02');
    if (OUT) await page.screenshot({ path: OUT + 'f4b1-done.png' });
    await page.click('.modal [data-a="1"]');
    await page.waitForFunction(() => !D.antre.length && kontrak('K-000001').bast[0].TglBastDone === '2026-12-02', null, { timeout: 15000 });
    assert.equal(g.tab('Kontrak')[0].UpdateDetil, '');
    assert.equal(g.tab('Kontrak')[0].KendalaUmum, 'BAST DONE tanggal 02/12/2026');
    await page.waitForSelector('.drawer :text("BAST Done tanggal 02/12/2026")');
    assert.equal(await page.$eval('#dpushSI', e => e.textContent), 'BAST DONE tanggal 02/12/2026');
    // serah terima AR: tanggal + penerima wajib
    await page.click('.ost[data-t="TAKEOUT"]'); await page.waitForSelector('.modal #mPen');
    await page.fill('.modal #mTglS', '2026-12-16');
    await page.click('.modal [data-a="1"]'); await page.waitForSelector('.toast:has-text("Nama penerima di AR wajib")');
    await page.fill('.modal #mPen', 'Facrul');
    if (OUT) await page.screenshot({ path: OUT + 'f4b1-ar.png' });
    await page.click('.modal [data-a="1"]');
    await page.waitForFunction(() => !D.antre.length && kontrak('K-000001').k.StatusKontrak === 'CLOSE', null, { timeout: 15000 });
    assert.equal(g.tab('Kontrak')[0].KendalaUmum, 'BAST serah terima AR tanggal 16/12/2026 oleh Facrul');
    assert.match(await page.textContent('.drawer'), /Serah terima AR tanggal 16 Des 2026 · penerima Facrul/);
    if (OUT) { await page.waitForTimeout(500); await page.screenshot({ path: OUT + 'f4b1-kartu.png' }); }
    // nama penerima dikosongkan → Perlu Perhatian
    await page.click('.drawer [data-editb]'); await page.waitForSelector('.modal #bPen');
    await page.fill('.modal #bPen', ''); await page.click('.modal .btn.pri');
    await page.waitForFunction(() => !D.antre.length && !kontrak('K-000001').bast[0].PenerimaAR, null, { timeout: 15000 });
    await page.keyboard.press('Escape');
    await page.evaluate(() => go('perhatian')); await page.waitForSelector('#content [data-par]');
    assert.match(await page.textContent('#content'), /Nama penerima AR belum diisi/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
