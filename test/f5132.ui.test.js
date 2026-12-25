// v5.13.2 · tabel di laptop dengan menu kiri terkunci (1366 & 1280 px): tidak ada kolom / tombol yang keluar dari kotaknya.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 500)); return r.data; };
const BRIDGE = `<script>try{localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.__jedaAntre=0.3;window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const U1 = 'https://script.google.com/macros/s/AKfycbSATU/exec';
function siapkan() {
  const u1 = createUnit({ url: U1, secret: 'a', nama: 'Mansol 2026', tabs: { 'Data Mansol': [['No SPK', 'UIC TSAT 21/11', 'UIC TSAT 30/11', 'UPDATE SI', 'Nilai'], ['K.TEL.1201/HK.810/DES-01/2026', 'FF', '', 'lama', '1'], ['K.TEL.1202/HK.810/DES-01/2026', 'FF', '', '', '2'], ['K.TEL.9999/HK.810/DES-01/2026', 'FF', '', '', '3']] } });
  const g = createGas({ units: [u1] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  for (let i = 1; i <= 6; i++) ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'K.TEL.120' + i + '/HK.810/DES-01/2026', JudulKontrak: 'Internet satelit ' + i + ' lokasi', EndCustomer: 'Dinas Kominfo Jawa Tengah', NamaPelanggan: 'PT Telkom Satelit', Segment: 'LBCS', NilaiKontrak: '640000000', JumlahLokasi: '31', UIC: 'SO-FF', PIC: i < 6 ? 'omPik' : '' } } }));
  const kol = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: 'UIC TSAT 30/11' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI' }];
  const id = ok(g.api(t, 'target.simpan', { target: { Nama: 'Mansol', WebAppUrl: U1, ModeTab: 'FIXED', TabNama: 'Data Mansol', FilterJudul: 'UIC TSAT 21/11', FilterTeks: 'FF' }, kolom: kol, rahasia: 'a' })).id; ok(g.api(t, 'target.tes', { id })); ok(g.api(t, 'target.cek', { id }));
  return { g, t };
}
/** wadah yang isinya lebih lebar dari kotaknya, dan tombol yang keluar dari kotak kartunya */
const lebih = (page, s) => page.$$eval(s, es => es.map(e => e.scrollWidth - e.clientWidth));

test('laptop v5.13.2: menu terkunci di 1366 & 1280 px, semua kolom dan tombol terlihat (Sheet unit, Beranda, Laporan, Log, Upload)', { skip: !chromium, timeout: 150000 }, async () => {
  const { g } = siapkan(), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1366, height: 760 } }), errors = [];
  page.setDefaultTimeout(12000); page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  const tiap = async (nama, f) => { for (const w of [1366, 1280]) { await page.setViewportSize({ width: w, height: 760 }); await page.waitForTimeout(250); await f(nama + ' @' + w); } };
  try {
    await page.goto('http://skm.test/'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 }); await page.waitForSelector('.loadov', { state: 'detached', timeout: 15000 }).catch(() => {});
    await page.evaluate(() => { const s = document.querySelector('.side'); if (!s.classList.contains('open')) document.querySelector('.nb.lock').click(); });
    await page.waitForFunction(() => document.querySelector('.side').getBoundingClientRect().width > 200);
    // Beranda: Tim per PIC
    await page.waitForSelector('#timTbl .spark, #timTbl .dim'); await tiap('Tim per PIC', async n => assert.deepEqual((await lebih(page, '#timTbl .tbl-wrap')).filter(x => x > 1), [], n));
    // Sheet unit: sebelum dan sesudah Cek saja
    const tombolGs = async n => {
      assert.deepEqual((await lebih(page, '.tgw')).filter(x => x > 1), [], n);
      const r = await page.$eval('tr.grow td.gakt', td => { const k = td.closest('.tgw').getBoundingClientRect(); return [...td.children].map(x => { const q = x.getBoundingClientRect(); return { nama: x.textContent.trim() || x.getAttribute('aria-label'), dalam: q.right <= k.right + 1 && q.left >= k.left, y: Math.round(q.top + q.height / 2) }; }); });
      assert.equal(r.length, 4, 'Buka, Cek, Update, ⋮'); assert.ok(r.every(x => x.dalam), n + ' ' + JSON.stringify(r)); assert.ok(Math.max(...r.map(x => x.y)) - Math.min(...r.map(x => x.y)) < 6, 'satu baris ' + JSON.stringify(r));
    };
    await page.evaluate(() => go('gsheet')); await page.waitForSelector('tr[data-grow]'); await tiap('Sheet unit', tombolGs);
    assert.match(await page.textContent('.tgdet'), /Terakhir menulis/, 'waktu menulis tetap ada di rincian');
    await page.click('[data-gcek]'); await page.waitForSelector('.gdet .utiles, .gdet .utile'); await tiap('Sheet unit sesudah Cek', tombolGs);
    // Laporan & Log
    await page.evaluate(() => go('laporan')); await page.waitForSelector('.lpw'); await tiap('Laporan', async n => { assert.deepEqual((await lebih(page, '.lpw')).filter(x => x > 1), [], n); assert.deepEqual((await lebih(page, '.lpkel .seg')).filter(x => x > 1), [], n + ' pilihan kelompok'); });
    await page.evaluate(() => go('log')); await page.waitForSelector('.ldet'); await tiap('Log', async n => assert.deepEqual((await lebih(page, '#content .tbl-wrap')).filter(x => x > 1), [], n));
    // Upload: hasil pemeriksaan
    await page.evaluate(() => go('upload')); await page.waitForSelector('#upFile', { state: 'attached' });
    await page.evaluate(() => {
      const U = S.up, c = { pel: 'PT Telkom Satelit Indonesia', end: 'Dinas Komunikasi dan Informatika' };
      Object.assign(U, { file: 'uji.xlsx', soRaw: [], step: 3, tab: 'kontrak', abai: [], ada: {}, rowsRaw: [
        Object.assign({ baris: 2, no: 'K.TEL.5001/HK.810/DES-01/2026', judul: 'Internet satelit 40 puskesmas dan 12 kantor kecamatan', nilai: '1836000000', pic: 'Alif', mi: 'MI.9801/HK.810/DES/2026' }, c),
        Object.assign({ baris: 3, no: 'K.TEL.5002/HK.810/DES-01/2026', judul: '', nilai: 'sekitar 900 juta' }, c)] });
      periksaUlang(); U.f = 'all'; renderUpload();
    });
    await page.waitForSelector('.utbl .u-error'); await tiap('Upload', async n => {
      assert.deepEqual((await lebih(page, '.utw')).filter(x => x > 1), [], n);
      const s = await page.$eval('#upSave', e => { const r = e.getBoundingClientRect(), k = e.parentElement.getBoundingClientRect(); return { kanan: k.right - r.right, atas: r.top - k.top }; }); assert.ok(s.kanan < 14 && s.atas < 14, n + ' Simpan di kanan bar ' + JSON.stringify(s));
    });
    // HP: hasil Upload jadi kartu, alasan error terlihat tanpa menggeser
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(250);
    assert.deepEqual((await lebih(page, '.utw')).filter(x => x > 1), [], 'upload HP'); assert.ok(await page.$$eval('.utbl .umsg li', e => e.length > 1 && e.every(x => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })), 'alasan di dalam layar HP');
    assert.equal(await page.$eval('.utbl .u-error td.num', e => getComputedStyle(e, '::before').content), '"Nilai"'); await page.setViewportSize({ width: 1280, height: 760 });
    // form kontrak: fokus awal tidak merebut kursor dari kotak yang sudah dipakai (laptop lambat)
    await page.evaluate(() => { go('kontrak'); openKontrakForm(kontrak('K-000001')); document.querySelector('#fNilai').focus(); }); await page.waitForTimeout(260);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'fNilai'); await page.keyboard.press('End'); await page.keyboard.type('55');
    assert.deepEqual(await page.evaluate(() => [document.querySelector('#fNo').value, document.querySelector('#fNilai').value]), ['K.TEL.1201/HK.810/DES-01/2026', '64.000.000.055']);
    await page.evaluate(() => { closeKForm(); openKontrakForm(kontrak('K-000001')); }); await page.waitForTimeout(260);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'fNo', 'tanpa ketikan: kursor mulai di No. kontrak'); await page.evaluate(() => closeKForm());
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
