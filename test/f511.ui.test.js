// v5.11.0 · hasil pemeriksaan per kelompok: Upload / Import / Sinkronisasi dibuka di yang perlu diperiksa.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 500)); return r.data; };
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  return { g, t };
}

test('UI: upload dibuka di Error, alasan bisa disaring, pesan dobel diringkas, "Sudah ada" dilipat; sinkron dibuka di nomor baru', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = siapkan();
  const BRIDGE = `<script>try{localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.__jedaAntre=0.3;window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1300, height: 850 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  try {
    await page.goto('http://skm.test/'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 });
    await page.evaluate(() => go('upload')); await page.waitForSelector('#upFile', { state: 'attached', timeout: 15000 });
    await page.evaluate(() => {
      const U = S.up, c = { pel: 'PT Contoh', end: 'PT Contoh' };
      Object.assign(U, { file: 'uji.xlsx', soRaw: [], step: 3, tab: 'kontrak', abai: [], ada: { [KD.normKey('LAMA-1')]: { KontrakID: 'K-000900', NoKontrak: 'LAMA-1', lokasi: 'ARSIP_2025' } }, rowsRaw: [
        Object.assign({ baris: 2, no: 'KTR-001', judul: 'Satu', nilai: '1000' }, c),
        Object.assign({ baris: 3, no: 'KTR-002, KTR-003', judul: 'Grup', nilai: '5000', mi: 'MI.1/X/2026, MI.2/X/2026' }, c),
        Object.assign({ baris: 4, no: 'KTR-002, KTR-003', judul: 'Grup dobel', nilai: '5000', mi: 'MI.1/X/2026, MI.2/X/2026' }, c),
        Object.assign({ baris: 5, no: 'KTR-004', judul: '' }, c),
        Object.assign({ baris: 6, no: 'KTR-005', judul: 'Lima', tahun: '2024-2025' }, c),
        { baris: 7, no: 'LAMA-1', judul: 'Lama' }] });
      periksaUlang(); U.f = tabAwalUpload(); renderUpload();
    });
    await page.waitForSelector('.utbl');
    assert.deepEqual(await page.$$eval('.utile b', e => e.map(x => x.textContent)), ['3', '1', '1', '1', '6'], 'error / peringatan / siap / sudah ada / semua');
    assert.equal(await page.$eval('.utile.on', e => e.dataset.uf), 'error', 'dibuka di Error');
    assert.equal(await page.$$eval('.utile .ulihat', e => e.length), 4, '"Lihat ›" di tab lain');
    const isi = await page.textContent('.utbl');
    assert.match(isi, /Dobel dengan baris 3 di file ini \(2 nomor kontrak, 2 MI\)/);
    assert.doesNotMatch(isi, /sama dengan baris 3/);
    assert.equal(await page.$$eval('tr.u-error', e => e.length), 3);
    assert.equal(await page.$$eval('tr.u-ada, tr.u-baru', e => e.length), 0, 'hanya error di tab Error');
    assert.deepEqual(await page.$$eval('[data-ual]', e => e.map(x => x.textContent.trim())), ['Pilih BAKD / Eksepsi 1', 'Dobel di file 1', 'Kolom wajib kosong 1']);
    await page.click('[data-ual="Dobel di file"]');
    assert.equal(await page.$$eval('tr.u-error', e => e.length), 1, 'saring alasan');
    assert.match(await page.textContent('.bulk'), /2 kontrak akan dibuat/);
    assert.match(await page.textContent('.bulk'), /1 lengkap \+ 1 dengan peringatan/);
    // tab Semua: urut kelompok, Sudah ada dilipat
    await page.click('[data-uf="all"]');
    assert.deepEqual(await page.$$eval('tr.ugh b', e => e.map(x => x.textContent)), ['Error · tidak disimpan', 'Peringatan · tetap disimpan', 'Siap disimpan', 'Sudah ada · dilewati']);
    assert.equal(await page.$$eval('tr.u-ada', e => e.length), 0, 'dilipat');
    await page.click('tr.ugh.lipat');
    assert.equal(await page.$$eval('tr.u-ada', e => e.length), 1, 'dibuka');
    // pilih BAKD di baris 3 → baris 3 tidak error lagi; tab tetap
    await page.click('[data-uf="error"]');
    await page.selectOption('[data-ugrup="3"]', 'BAKD');
    assert.equal(await page.$$eval('tr.u-error', e => e.length), 2);
    // layar hasil: gagal per alasan
    const h = await page.evaluate(() => gagalPerAlasan([{ baris: 4, no: 'A-2', err: ['Nomor A-2 sama dengan baris 3 di file ini', 'Nomor A-3 sama dengan baris 3 di file ini'] }, { baris: 9, no: 'A-9', err: ['Tidak tersimpan: koneksi'] }]));
    assert.match(h, /2 baris tidak disimpan/); assert.match(h, /Dobel di file/); assert.match(h, /Gagal tersimpan \(koneksi\)/); assert.match(h, /Dobel dengan baris 3 di file ini \(2 nomor kontrak\)/);
    // sinkron: nomor baru dulu, lalu alarm; "Tidak perlu" dilipat di Semua
    const s = await page.evaluate(() => {
      const res = { tab: 'NOV', rows: [{ r: 2, raw: 'SAMA-1', st: 'SAMA', sel: [] }, { r: 3, raw: 'BARU-1', st: 'BARU', sel: [] }, { r: 4, raw: 'LUAR-1', st: 'LUAR', sel: [] }, { r: 5, raw: 'TULIS-1', st: 'TULIS', sel: [] }], tulis: [], alarm: [], n: { baris: 4, tulis: 1 }, huruf: {} };
      const res2 = Object.assign({}, res, { rows: res.rows.filter(r => r.st !== 'BARU') }), res3 = Object.assign({}, res, { rows: [res.rows[0], res.rows[3]] });
      return { a: fAwalGs(res), b: fAwalGs(res2), c: fAwalGs(res3), semua: hasilCekHtml({ TargetID: 'T9', kolom: [] }, res, 'semua'), alarm: hasilCekHtml({ TargetID: 'T9', kolom: [] }, res, 'alarm') };
    });
    assert.deepEqual([s.a, s.b, s.c], ['baru', 'alarm', 'tulis']);
    assert.match(s.semua, /data-gbuka="T9"/); assert.doesNotMatch(s.semua, /SAMA-1/); assert.match(s.semua, /BARU-1[\s\S]*LUAR-1[\s\S]*TULIS-1/);
    assert.match(s.alarm, /LUAR-1/); assert.doesNotMatch(s.alarm, /BARU-1|TULIS-1/);
    // v5.11.1: kelompok "Tidak perlu" bisa dibuka (dulu salah memakai S.gsBuka)
    assert.match(await page.evaluate(() => { S.gsLipat.T9 = true; return hasilCekHtml({ TargetID: 'T9', kolom: [] }, { tab: 'NOV', rows: [{ r: 2, raw: 'SAMA-1', st: 'SAMA', sel: [] }], tulis: [], alarm: [], n: { baris: 1 }, huruf: {} }, 'semua'); }), /SAMA-1/);
    // v5.11.1: tombol Buka sheet → file Google Sheet di tab baru; tanpa ID → abu "tes koneksi dulu"; alarm & notif sheet ikut
    const b = await page.evaluate(() => {
      const t = { TargetID: 'T9', Nama: 'Sheet Uji', SpreadsheetID: '1AbC_xyz-9' };
      D.targets = [t, { TargetID: 'T8', Nama: 'Lama', SpreadsheetID: '' }];
      const res = { tab: 'NOV', rows: [], tulis: [], alarm: [{ j: 'DIUBAH_LUAR', r: 9, txt: 'diubah' }], n: { baris: 0 }, huruf: {} };
      return { ada: tombolSheet(t), tanpa: tombolSheet(D.targets[1]), alarm: hasilCekHtml(t, res, 'semua'),
        notif: aksiNotifHtml({ NotifID: 'N1', Jenis: 'DIUBAH_LUAR', TargetID: 'T9', Data: {} }), notifMode: aksiNotifHtml({ NotifID: 'N2', Jenis: 'MODE_CEK', TargetID: 'T9', Data: {} }),
        notifLama: aksiNotifHtml({ NotifID: 'N3', Jenis: 'DIUBAH_LUAR', TargetID: 'T8', Data: {} }) };
    });
    assert.match(b.ada, /href="https:\/\/docs\.google\.com\/spreadsheets\/d\/1AbC_xyz-9\/edit" target="_blank" rel="noopener"/);
    assert.match(b.ada, /Buka sheet/); assert.match(b.tanpa, /tes koneksi dulu/); assert.doesNotMatch(b.tanpa, /href=/);
    assert.match(b.alarm, /Sel diubah di luar SKM[\s\S]*docs\.google\.com\/spreadsheets\/d\/1AbC_xyz-9/);
    assert.match(b.notif, /data-nlink="1"/); assert.doesNotMatch(b.notifMode, /docs\.google/); assert.doesNotMatch(b.notifLama, /Buka sheet/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('server v5.11.1: daftar sheet unit membawa SpreadsheetID (untuk tombol Buka sheet), tanpa kode rahasia', () => {
  const { g } = siapkan();
  g.ctx.Repo.tambah('Target', { TargetID: 'T01', Nama: 'Sheet Uji', ModeKoneksi: 'RECEIVER', WebAppUrl: 'https://script.google.com/macros/s/x/exec', SpreadsheetID: '1AbC_xyz-9', Aktif: 'TRUE' });
  const t = g.ctx.daftarTargetKlien_(false).find(x => x.TargetID === 'T01');
  assert.equal(t.SpreadsheetID, '1AbC_xyz-9');
  assert.ok(!JSON.stringify(t).match(/RAHASIA|rahasia/));
});
