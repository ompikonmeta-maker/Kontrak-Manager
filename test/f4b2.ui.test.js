// F4b.2 UI: salin nomor & arsip massal di tabel, UIC/Kendala di atas Update detil, kendala → UIC otomatis, Kontrak Perpanjangan, Pengaturan kendala, nilai ribuan. (dari F4b.1 UI:) jendela pindah tahap (tanggal BAST Done, serah terima AR + penerima), kartu BAST, Update detil dikosongkan, tabel tanpa UPDATE SI, Perlu Perhatian nama penerima AR.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const BRIDGE = `<script>/* v5.7.0: tes memakai login mode kucing (form langsung tampil) kecuali diatur lain */try{localStorage.getItem('skm-login-mode')||localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const OUT = process.env.SKM_SHOT || '';
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
test('UI F4b.2: salin nomor, arsip massal, UIC otomatis dari kendala, Kontrak Perpanjangan + Buka lagi, Pengaturan kendala, nilai ribuan', { skip: !chromium, timeout: 150000 }, async () => {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'TEL.1276/LG.270/DR3-114000000/2019', JudulKontrak: 'VSAT', EndCustomer: 'DES', NamaPelanggan: 'TREG', PIC: 'omPik', UIC: 'SO-FF', Segment: 'LBCS', NilaiKontrak: '15968600', UpdateDetil: 'menunggu' } } }));
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.2/2026', JudulKontrak: 'B', PIC: 'omPik', UIC: 'SO-FF' } } }));
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.3/2026', JudulKontrak: 'C', PIC: 'omPik', UIC: 'SO-FF' } } }));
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
    // salin nomor tidak membuka detail
    await page.evaluate(() => { window.__salin = ''; window.copyText = v => { window.__salin = v; }; });
    await page.click('[data-kcopy="KL.2/2026"]');
    assert.equal(await page.evaluate(() => window.__salin), 'KL.2/2026'); assert.equal(await page.$('#sheet-root .drawer'), null);
    // v4.7.0: arsip massal hanya untuk CLOSE (Selesai); yang belum CLOSE dilewati + petunjuk CANCEL
    await page.click('.rowchk[data-id="K-000002"]'); await page.click('.rowchk[data-id="K-000003"]');
    await page.click('#bulkArsip'); await page.waitForSelector('.modal:has-text("2 kontrak belum Closed dilewati")');
    assert.match(await page.textContent('.modal'), /CANCEL/); assert.equal(await page.$('.modal .btn.pri'), null, 'tidak ada tombol Arsipkan');
    await page.click('.modal .btn:has-text("Batal")'); await page.waitForSelector('.modal', { state: 'detached' });
    await page.click('.rowchk[data-id="K-000002"]'); await page.click('.rowchk[data-id="K-000003"]');
    // dobel: Arsipkan di detail → Gabungkan ke kontrak lain
    await page.click('tr[data-k="K-000002"] td:nth-child(2) .sub'); await page.waitForSelector('.drawer #dmore'); await page.click('#dmore'); await page.click('#darsip');
    await page.waitForSelector('.modal #mGb'); await page.fill('.modal #mGb', 'K-000003'); await page.click('.modal .btn.pri');
    await page.waitForFunction(() => !D.antre.length && KD.bool(kontrak('K-000002').k.Arsip) && kontrak('K-000003').alias.length === 1, null, { timeout: 15000 });
    assert.equal(g.tab('Kontrak').find(k => k.KontrakID === 'K-000002').JenisArsip, 'DOBEL');
    assert.match(g.tab('Kontrak').find(k => k.KontrakID === 'K-000002').AlasanArsip, /Digabung ke KL\.3\/2026 \(K-000003\)/);
    assert.equal(g.tab('KontrakAlias').find(a => a.KontrakID === 'K-000003').NoAsli, 'KL.2/2026');
    await page.keyboard.press('Escape');
    // detail: UIC & Kendala di atas Update detil; kendala → UIC otomatis
    await page.click('tr[data-k="K-000001"] td:nth-child(2) .sub'); await page.waitForSelector('.drawer #dkend'); await page.waitForSelector('.drawer #dupd');
    const atas = await page.evaluate(() => document.querySelector('#dkend').getBoundingClientRect().top < document.querySelector('#dupd').getBoundingClientRect().top);
    assert.ok(atas, 'Kendala di atas kotak Update detil');
    assert.match(await page.textContent('.drawer'), /Rp 15\.968\.600/);
    await page.selectOption('#dkend', 'REV_KONTRAK');
    await page.waitForFunction(() => !D.antre.length && kontrak('K-000001').k.UIC === 'COMM-LBCS', null, { timeout: 15000 });
    await page.waitForSelector('.toast:has-text("UIC → COMM-LBCS")');
    if (OUT) { await page.waitForTimeout(400); await page.screenshot({ path: OUT + 'f4b2-detail.png' }); }
    // Kontrak Perpanjangan: konfirmasi → arsip → Buka lagi
    await page.selectOption('#dkend', 'KONTRAK_PERPANJANGAN'); await page.waitForSelector('.modal:has-text("Diarsipkan")');
    await page.click('.modal .btn.pri');
    await page.waitForFunction(() => !D.antre.length && KD.bool(kontrak('K-000001').k.Arsip), null, { timeout: 15000 });
    const k1 = g.tab('Kontrak').find(k => k.KontrakID === 'K-000001');
    assert.equal(k1.UIC, 'SO-SLAM'); assert.equal(k1.KendalaUmum, 'Kontrak Perpanjangan'); assert.equal(k1.KendalaDetil, 'Butuh BAPL/BAPLA');
    await page.waitForSelector('.drawer #dunarsip'); assert.match(await page.textContent('#dunarsip'), /Buka lagi/);
    if (OUT) { await page.waitForTimeout(400); await page.screenshot({ path: OUT + 'f4b2-arsip.png' }); }
    await page.click('#dunarsip'); await page.waitForSelector('.modal:has-text("SO-FF")'); await page.click('.modal .btn.pri');
    await page.waitForFunction(() => !D.antre.length && !KD.bool(kontrak('K-000001').k.Arsip), null, { timeout: 15000 });
    assert.equal(g.tab('Kontrak').find(k => k.KontrakID === 'K-000001').UIC, 'SO-FF');
    await page.keyboard.press('Escape');
    // form: nilai dengan titik ribuan
    await page.click('tr[data-k="K-000001"] td:nth-child(2) .sub'); await page.waitForSelector('.drawer #editK'); await page.click('#editK'); await page.waitForSelector('#fNilai');
    assert.equal(await page.inputValue('#fNilai'), '15.968.600');
    await page.fill('#fNilai', ''); await page.type('#fNilai', '2500000');
    assert.equal(await page.inputValue('#fNilai'), '2.500.000');
    await page.click('#kfSave');
    await page.waitForFunction(() => !D.antre.length && kontrak('K-000001').k.NilaiKontrak === '2500000', null, { timeout: 15000 });
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    // Pengaturan kendala: kolom baru
    await page.evaluate(() => go('pengaturan')); await page.waitForSelector('#content');
    await page.evaluate(() => { S.set.tab = 'kendala'; S.set.draft = null; segarkanTampilan(); rerenderSet && rerenderSet(); });
    await page.waitForSelector('[data-tf="UicOtomatis"]');
    assert.match(await page.textContent('#content thead'), /UIC otomatis.*Update detil otomatis.*Arsipkan otomatis/);
    if (OUT) { await page.waitForTimeout(400); await page.screenshot({ path: OUT + 'f4b2-pengaturan.png' }); }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
