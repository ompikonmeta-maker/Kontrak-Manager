// F4a.2 UI: tab Detail (Proses + Data kontrak), Update detil + UIC + Kendala, kendala di bawah tahap, UPDATE SI, SO/MI teks + "belum ditemukan", PIC/UIC sekaligus.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const BRIDGE = `<script>/* v5.7.0: tes memakai login mode kucing (form langsung tampil) kecuali diatur lain */try{localStorage.getItem('skm-login-mode')||localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const OUT = process.env.SKM_SHOT || '';

function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; g.api(t, 'gantiPassword', { baru: 'Rahasia2026' });
  g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin awal', alias: 'omPik', role: 'ADMIN' });
  g.api(t, 'users.simpan', { baru: true, username: 'edo01', nama: 'Edo', alias: 'Edo', role: 'STAFF' });
  for (let i = 1; i <= 4; i++) g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'TEL.12' + i + '/LG.270/DR3-114000000/2019', JudulKontrak: 'VSAT MANGOESKY', NamaPelanggan: 'TREG', EndCustomer: 'DES(PT DAYAH ANUGR ' + i, NilaiKontrak: '15968600', TahunProject: '2019', UIC: 'SO-FF' } } });
  return { g, t };
}
async function buka(g, viewport) {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: viewport || { width: 1400, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await page.goto('http://skm.test/');
  await page.waitForSelector('#lform'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
  await page.waitForSelector('.kpis', { timeout: 20000 });
  return { browser, page, errors };
}
const tunggu = (page, fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 10000 });

test('UI F4a.2: detail ringkas, Update detil + Kendala → UPDATE SI, SO/MI teks, PIC & UIC sekaligus', { skip: !chromium, timeout: 180000 }, async () => {
  const { g } = siapkan();
  const { browser, page, errors } = await buka(g);
  try {
    await page.click('[data-go="kontrak"]'); await page.waitForSelector('tr[data-k]');
    assert.doesNotMatch(await page.textContent('thead'), /UPDATE SI/, 'F4b.1: kolom UPDATE SI tidak tampil di tabel Kontrak');
    // PIC & UIC sekaligus
    assert.equal(await page.$('.bulk.top'), null, 'v5.5.0: bar pilih baru muncul setelah ada yang dicentang');
    await page.click('.rowchk[data-id="K-000001"]'); await page.click('.rowchk[data-id="K-000002"]');
    await page.selectOption('#bulkPic', 'Edo'); await page.click('#bulkGo');
    await page.click('.rowchk[data-id="K-000003"]'); await page.selectOption('#bulkUic', 'COMM-ENS'); await page.click('#bulkUicGo');
    await tunggu(page, () => D.antre.length === 0);
    assert.deepEqual(g.tab('Kontrak').map(k => k.PIC), ['Edo', 'Edo', '', '']);
    assert.equal(g.tab('Kontrak')[2].UIC, 'COMM-ENS');
    // detail: tab Detail + Riwayat saja
    await page.click('tr[data-k="K-000004"] td:nth-child(2) .sub'); await page.waitForSelector('.drawer #dupd');
    assert.deepEqual(await page.$$eval('[data-dtab]', e => e.map(x => x.textContent)), ['Detail', 'Sheet unit', 'Riwayat']);
    const teks = await page.textContent('.drawer');
    for (const x of ['Jenis dok', 'Populasi', 'Sumber', 'Tandai terverifikasi', 'Cakupan order']) assert.ok(!teks.includes(x), 'tidak tampil: ' + x);
    assert.match((await page.textContent('.drawer .push')).replace(/\s+/g, ' ').trim(), /^UIC ?SO-FF ?UPDATE SI ?Kompulir Eviden$/);
    // mengetik: gambar ulang dari latar tidak mencuri kursor; simpan lewat tombol / 3 detik / keluar kotak
    await page.click('#dupd'); await page.keyboard.type('Eviden 18/24');
    await page.evaluate(() => segarkanTampilan());
    assert.equal(await page.evaluate(() => document.activeElement.id), 'dupd', 'kursor tetap di kotak saat panel disegarkan');
    await page.keyboard.type(' lokasi');
    assert.match(await page.textContent('#dupdSt'), /Belum disimpan/);
    await page.press('#dupd', 'Control+Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'dupd', 'tombol Simpan tidak memindah kursor');
    await tunggu(page, () => /Kompulir Eviden; Eviden 18\/24 lokasi/.test(document.querySelector('.drawer .push').textContent));
    await page.selectOption('#dkend', 'KENDALA_CUST');
    await tunggu(page, () => D.antre.length === 0 && /Kendala Sisi Customer; Eviden/.test(document.querySelector('.drawer .push').textContent));
    assert.match(await page.textContent('.drawer .bast .kend'), /Kendala Sisi Customer/);
    if (OUT) await page.screenshot({ path: OUT + 'f4a2-detail.png', fullPage: false });
    await page.selectOption('#dkend', '');
    await tunggu(page, () => D.antre.length === 0 && !document.querySelector('.drawer .bast .kend'));
    assert.equal(g.tab('Kendala').filter(k => k.Status === 'AKTIF').length, 0);
    // SO/MI: belum ditemukan → kelengkapan; lalu daftar teks
    await page.click('#editK'); await page.waitForSelector('#fSoTeks');
    assert.equal(await page.$('#fJenis'), null); assert.equal(await page.$('#fPop'), null);
    await page.check('#fSoBelum'); await page.click('#kfSave');
    await tunggu(page, () => D.antre.length === 0 && KD.bool(kontrak('K-000004').k.SOBelum));
    assert.match(await page.textContent('.drawer'), /belum ditemukan/);
    await page.click('#editK'); await page.waitForSelector('#fSoTeks'); await page.uncheck('#fSoBelum');
    await page.fill('#fSoTeks', 'SO 4100012345, MI 22-0451'); await page.click('#kfSave');
    await tunggu(page, () => D.antre.length === 0 && KD.hidup(kontrak('K-000004').order).length === 2);
    assert.match(await page.textContent('.drawer'), /SO 4100012345, MI 22-0451/);
    assert.deepEqual(g.tab('OrderInternal').map(o => o.NoOrder), ['SO 4100012345', 'MI 22-0451'], 'F4b.1: disimpan persis seperti diketik');
    // CLOSE → UIC AR
    // v5.9.0: Sertim AR terkunci sampai BAST Done bertanggal
    assert.equal(await page.$eval('.ost[data-t="TAKEOUT"]', b => b.disabled && b.classList.contains('kunci')), true);
    await page.click('.ost[data-t="BAST_DONE"]'); await page.waitForSelector('.modal #mTglD');
    await page.click('.modal [data-a="1"]'); await tunggu(page, () => D.antre.length === 0 && kontrak('K-000004').bast[0].KodeTahap === 'BAST_DONE');
    await page.click('.ost[data-t="TAKEOUT"]'); await page.waitForSelector('.modal #mPen');
    await page.click('.modal [data-a="1"]'); await page.waitForSelector('.toast:has-text("Nama penerima di AR wajib")');
    await page.fill('.modal #mPen', 'Facrul'); await page.click('.modal [data-a="1"]');
    await tunggu(page, () => D.antre.length === 0 && kontrak('K-000004').k.UIC === 'AR');
    assert.equal(await page.$eval('#dkend', s => s.disabled), true);
    // ponsel
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300);
    if (OUT) await page.screenshot({ path: OUT + 'f4a2-hp.png', fullPage: false });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
