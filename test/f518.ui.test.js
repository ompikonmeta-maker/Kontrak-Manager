// v5.18.0: progres (logo terisi) di Upload Excel dan Import data lama; kiriman kecil dulu; gagal di tengah; baris dilewati tidak ikut dikirim.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const FOTO = process.env.FOTO || '';
const BRIDGE = require('fs').readFileSync(__dirname + '/f4a.ui.test.js', 'utf8').match(/const BRIDGE = `([\s\S]*?)`;/)[1].replace(/\\\//g, '/');
const urut = n => Array.from({ length: n }, (_, i) => i + 1);
async function buka(ada) {
  const g = createGas(); g.ctx.setup(); const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; g.api(t, 'gantiPassword', { baru: 'Rahasia2026' });
  urut(ada).forEach(i => { const r = g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.' + i + '/TSAT/2026', JudulKontrak: 'Lama ' + i, NamaPelanggan: 'PT', EndCustomer: 'PT' }, tahapAwal: 'KOMPULIR' } }); assert.ok(r.ok, r.pesan); });
  const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 1366, height: 800 } })).newPage(), x = { g, t, browser, page, errors: [], kirim: [], tunggu: 0, gagalKe: 0 }; page.on('pageerror', e => x.errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => { const p = JSON.parse(a); if (/^(upload|import)\.simpan$/.test(p[1])) { x.kirim.push(p[2].rows.length); if (x.tunggu) await new Promise(r => setTimeout(r, x.tunggu)); if (x.kirim.length === x.gagalKe) return JSON.stringify({ ok: false, kode: 'UJI', pesan: 'Server menolak.' }); } return JSON.stringify(g.api(...p)); });
  await page.route('http://skm.test/**', r => r.fulfill({ body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML, contentType: 'text/html; charset=utf-8' }));
  await page.goto('http://skm.test/'); await page.waitForSelector('#lform'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn'); await page.waitForFunction(() => S.me && D.siap && document.querySelector('[data-go="kontrak"]'), null, { timeout: 30000 }); if (FOTO) await page.waitForTimeout(4000);
  await page.evaluate(() => { XLSXR.baca = async b => [{ nama: 'Kontrak', aoa: JSON.parse(new TextDecoder().decode(b)) }]; });   // pembacaan .xlsx asli diuji di f2.ui dan f3.ui
  x.file = aoa => ({ name: 'uji.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from(JSON.stringify(aoa)) });
  x.foto = async n => { if (FOTO) await page.screenshot({ path: FOTO + '/' + n + '.png' }); };
  /** Baca panel terus-menerus sampai hilang: [angka, lebar batang %, teks]. */
  x.ikuti = async tiap => { const L = []; for (let i = 0; i < 600; i++) { const s = await page.evaluate(() => { const m = document.querySelector('.scrim:not(.closing) .mj'); return m && [+m.querySelector('[data-mj=n]').textContent.replace(/\D/g, ''), parseFloat(m.querySelector('.mjb i').style.width), m.querySelector('[data-mj=t]').textContent, m.querySelector('.mjn').textContent.trim()]; }); if (!s) break; L.push(s); if (tiap) await tiap(i, s); await page.waitForTimeout(50); } return L; };
  return x;
}
const naik = L => L.every((s, i) => !i || (s[0] >= L[i - 1][0] && s[1] >= L[i - 1][1]));
const aoaUp = n => [['No. Kontrak', 'Judul Kontrak', 'Tahun Project', 'Direct Customer', 'End Customer', 'Nilai Kontrak', 'No. SO']].concat(urut(n).map(i => ['KL.' + i + '/TSAT/2026', 'Internet ' + i, '2026', 'PT Telkom', 'Bank BRI', '1000000', 'SO-' + i]));

test('Upload Excel: angka naik, kiriman kecil dulu, tidak bisa ditutup, yang dilewati tidak dikirim; gagal di tengah lalu upload lagi', { skip: !chromium, timeout: 180000 }, async () => {
  const x = await buka(5), { page, g } = x;
  try {
    const mulai = async () => { await page.evaluate(() => { resetUpload(); go('upload'); }); await page.setInputFiles('#upFile', x.file(aoaUp(205))); await page.waitForSelector('#upSave:not([disabled])', { timeout: 9000 }); assert.match(await page.textContent('.bulk'), new RegExp((205 - g.tab('Kontrak').length) + ' SO/MI ikut'), 'SO/MI kontrak yang dilewati tidak dihitung'); await page.click('#upSave'); await page.click('.modal [data-a="1"]'); await page.waitForSelector('.mj'); };
    x.tunggu = 700; x.gagalKe = 3; await mulai();
    let L = await x.ikuti(async i => { if (i === 3) { await page.mouse.click(20, 400); await page.keyboard.press('Escape'); await page.keyboard.press('Control+k'); assert.equal(await page.$('#palq'), null); assert.equal(await page.evaluate(() => document.getElementById('root').inert), true); } });
    assert.match(L[0][3], /0 dari 200 baris/, '5 baris yang dilewati tidak dihitung'); assert.ok(naik(L)); assert.deepEqual(x.kirim.slice(0, 2), [10, 25]);
    await page.waitForFunction(() => /Upload terhenti/.test(document.querySelector('#overlay-root').textContent) && /35 kontrak sudah tersimpan/.test(document.querySelector('#overlay-root').textContent)); await page.waitForFunction(() => !document.querySelector('.mj')); await x.foto('up-gagal'); await page.click('.modal .btn.pri'); await page.waitForFunction(() => !document.querySelector('.scrim'));
    assert.equal(await page.textContent('.udone h3'), 'Upload berhenti di tengah'); await x.foto('up-gagal2');
    const h = await page.evaluate(() => [S.up.hasil.dibuat.length, S.up.hasil.gagal.length, S.up.hasil.dilewati, document.getElementById('root').inert]); assert.deepEqual(h, [35, 165, 5, false]); assert.equal(g.tab('Kontrak').length, 40);
    x.gagalKe = 0; x.kirim = []; await mulai(); let f = 0;
    L = await x.ikuti(async (i, s) => { if (s[0] > 30 && !f) { f = 1; await x.foto('up-progres'); if (FOTO) { await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await page.setViewportSize({ width: 390, height: 800 }); await page.waitForTimeout(400); await x.foto('up-progres-hp'); await page.setViewportSize({ width: 1366, height: 800 }); } } });
    assert.ok(naik(L)); assert.deepEqual(L[L.length - 1].slice(0, 3), [165, 100, 'Selesai']); assert.equal(x.kirim.reduce((a, b) => a + b), 165); assert.ok(Math.max(...x.kirim) <= 195);
    await page.waitForSelector('.udone'); assert.equal(await page.textContent('.udone h3'), 'Upload selesai'); assert.deepEqual(await page.evaluate(() => [S.up.hasil.dibuat.length, S.up.hasil.gagal.length, S.up.hasil.dilewati, semuaKontrak().length]), [165, 0, 40, 205]); assert.equal(g.tab('Kontrak').length, 205); assert.equal(g.tab('OrderInternal').length, 200);
    // mode Perbarui: kontrak yang sudah ada ikut dikirim dan berubah
    x.tunggu = 0; x.kirim = []; await page.evaluate(() => { resetUpload(); go('upload'); }); await page.setInputFiles('#upFile', x.file(aoaUp(12))); await page.waitForSelector('[data-umode="perbarui"]', { timeout: 9000 }); await page.click('[data-umode="perbarui"]'); await page.click('#upSave'); await page.click('.modal [data-a="1"]'); await page.waitForSelector('.udone', { timeout: 9000 });
    assert.deepEqual(x.kirim, [12]); assert.equal(await page.evaluate(() => S.up.hasil.diperbarui.length), 5); assert.ok(g.tab('Kontrak').some(k => k.JudulKontrak === 'Internet 3')); assert.deepEqual(x.errors, []);
  } finally { await x.browser.close(); }
});

test('Import data lama: progres sama, semua masuk; gagal di kiriman pertama tidak menyimpan apa pun', { skip: !chromium, timeout: 180000 }, async () => {
  const x = await buka(3), { page, g } = x;
  try {
    const aoa = [['NO WO/SPK/KL', 'STATUS AWAL', 'CUSTOMER', 'NAMA PELANGGAN', 'JUDUL KONTRAK']].concat(urut(120).map(i => ['KL.' + i + '/TSAT/2026', i % 2 ? 'SIRKULIR' : 'REVIEW', 'PT Telkom', 'Bank BRI', 'Judul ' + i]));
    const mulai = async () => { await page.evaluate(() => { resetImport(); go('import'); }); await page.setInputFiles('#impFile', x.file(aoa)); await page.waitForSelector('#impLanjut:not([disabled])', { timeout: 9000 }); await page.click('#impLanjut'); await page.click('#impSimpan'); await page.click('.modal [data-a="1"]'); await page.waitForSelector('.mj'); };
    x.tunggu = 500; x.gagalKe = 1; await mulai(); await page.waitForFunction(() => /Import terhenti/.test(document.querySelector('#overlay-root').textContent)); assert.equal(g.tab('Kontrak').length, 3); await page.click('.modal .btn.pri'); await page.waitForFunction(() => !document.querySelector('.scrim'));
    x.gagalKe = 0; x.kirim = []; await mulai(); let f = 0; const L = await x.ikuti(async (i, s) => { if (s[0] >= 10 && !f) { f = 1; await x.foto('imp-progres'); } });
    assert.match(L[0][3], /0 dari 117 baris/); assert.ok(naik(L)); assert.deepEqual(L[L.length - 1].slice(0, 3), [117, 100, 'Selesai']); assert.equal(x.kirim[0], 10); assert.equal(x.kirim.reduce((a, b) => a + b), 117);
    await page.waitForSelector('.udone'); await page.waitForFunction(() => /117 kontrak diimport/.test((document.querySelector('.toast') || {}).textContent || '')); assert.equal(g.tab('Kontrak').length, 120); assert.equal(await page.evaluate(() => semuaKontrak().length), 120); assert.deepEqual(x.errors, []);
  } finally { await x.browser.close(); }
});

test('v5.21.0: backup sekali sebelum upload; backup gagal = upload belum dimulai, data tidak berubah, Coba lagi melanjutkan', { skip: !chromium, timeout: 120000 }, async () => {
  const x = await buka(1), { page, g } = x, asli = g.ctx.AKSI['backup.sebelumUpload'].fn; let n = 0, gagal = true;
  g.ctx.AKSI['backup.sebelumUpload'].fn = c => { n++; if (gagal) throw g.ctx.Repo.galat('BACKUP', 'Kuota Drive penuh'); return asli(c); };
  try {
    await page.evaluate(() => { resetUpload(); go('upload'); }); await page.setInputFiles('#upFile', x.file(aoaUp(60))); await page.waitForSelector('#upSave:not([disabled])'); await page.click('#upSave'); assert.match(await page.textContent('.modal'), /membuat backup dulu/); await page.click('.modal [data-a="1"]');
    await page.waitForFunction(() => /Upload belum dimulai/.test(document.querySelector('#overlay-root').textContent)); const teks = await page.textContent('.scrim:not(.closing) .modal'); assert.match(teks, /Data Anda tidak berubah/); assert.match(teks, /Kuota Drive penuh/);
    assert.equal(x.kirim.length, 0); assert.equal(g.tab('Kontrak').length, 1); assert.equal(await page.evaluate(() => [S.up.step, document.getElementById('root').inert].join()), '3,false', 'halaman hasil periksa tetap'); await x.foto('b-gagal');
    gagal = false; x.tunggu = 600; await page.waitForFunction(() => document.querySelectorAll('.scrim').length === 1); await page.click('.modal .btn.pri'); await page.waitForSelector('.mjs .ok'); await page.waitForTimeout(300); await x.foto('b-jalan');
    assert.match(await page.textContent('.mjs'), /Membuat backup.*Menyimpan kontrak/s); await page.waitForSelector('.udone', { timeout: 20000 });
    assert.equal(n, 2, 'satu gagal + satu berhasil, bukan per kiriman'); assert.ok(x.kirim.length > 1); assert.equal(g.tab('Kontrak').length, 60); assert.deepEqual(x.errors, []);
  } finally { await x.browser.close(); }
});
