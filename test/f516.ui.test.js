// v5.16.0 (UI): draft Tambah / Ubah target, centang Peran & izin tidak hilang, hasil Cek digabung per nomor.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const FOTO = process.env.FOTO || '';
const BRIDGE = require('fs').readFileSync(__dirname + '/f4a.ui.test.js', 'utf8').match(/const BRIDGE = `([\s\S]*?)`;/)[1].replace(/\\\//g, '/');
const URL = 'https://script.google.com/macros/s/AKfycbUNIT_DRAF/exec', RAHASIA = 'rahasia-sangat-khusus-77';
const HDR = ['NO', 'NO KONTRAK', 'NAMA CUSTOMER', 'STATUS BAST FF', 'KETERANGAN FF'];
function siapkan(target) {
  const isi = [HDR, [1, 'KL.0001/2026', 'PT Telkom', '', ''], [2, 'KL.0001/2026', 'PT Telkom', '', ''], [3, 'KL.0001/2026', 'PT Telkom', 'LAMA', '']]
    .concat(Array.from({ length: 33 }, (_, i) => [i + 4, '6000003600', 'PT Satu', '', '']), [[37, '0010/SPK/2026', 'PT Dua', '', '']], Array.from({ length: 7 }, (_, i) => [i + 38, '6000003600', 'PT Satu', '', '']));
  const unit = createUnit({ url: URL, secret: RAHASIA, nama: 'Revass 2026', tabs: { DATA: isi, LAIN: [['x']] } });
  const g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; g.api(t, 'gantiPassword', { baru: 'Rahasia2026' });
  const r = g.api(t, 'users.simpan', { baru: true, username: 'ani01', nama: 'Ani', alias: 'Ani', role: 'ADMIN' }).data;
  const t2 = g.api(null, 'login', { username: 'ani01', password: r.passwordAcak }).data.token; g.api(t2, 'gantiPassword', { baru: 'Akun2026x' });
  g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.0001/2026', JudulKontrak: 'Satu', NamaPelanggan: 'PT Telkom', EndCustomer: 'PT Telkom', PIC: 'Ani' }, tahapAwal: 'KOMPULIR' } });
  const T = { Nama: 'Revass', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'DATA', BarisHeader: '1' }, K = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'NO KONTRAK' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'STATUS BAST FF' }];
  let id = ''; if (target) { const s = g.api(t, 'target.simpan', { target: T, kolom: K, rahasia: RAHASIA }); assert.ok(s.ok, s.pesan); id = s.data.id; }
  return { g, unit, t, t2, T, K, id, putus: { v: false, tunda: 0 } };
}
async function buka(x, viewport, dark) {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: viewport || { width: 1366, height: 768 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => { const args = JSON.parse(a); await new Promise(r => setTimeout(r, 20)); if (x.putus.tunda && args[1] === 'target.cek') await new Promise(r => setTimeout(r, x.putus.tunda)); if (x.putus.v && args[1] === 'draf.simpan') return JSON.stringify({ ok: false, kode: 'JARINGAN', pesan: 'putus' }); return JSON.stringify(x.g.api(...args)); });
  await page.route('http://skm.test/**', r => r.fulfill({ body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + x.g.ctx.UI_HTML, contentType: 'text/html; charset=utf-8' }));
  await page.goto('http://skm.test/'); await page.evaluate(() => { window.__jedaAntre = 0.05; });
  return { browser, page, errors };
}
const tunggu = (page, fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 15000 });
async function masuk(page, u, p) { await page.waitForSelector('#lform'); await page.fill('#lu', u); await page.fill('#lp', p); await page.click('#lbtn'); await tunggu(page, () => S.me && document.querySelector('#content') && document.querySelector('#content').children.length, null, 20000); }
const ke = (page, h) => page.evaluate(h => go(h), h);
const isi = page => page.textContent('#content');
const kartu = page => page.waitForSelector('#kartuDraf .draf');
async function sampaiCek(page) {
  await page.click('#gsAdd'); await page.waitForSelector('#wNama'); await page.fill('#wNama', 'Revass 2026'); await page.fill('#wRahasia', RAHASIA); await page.fill('#wUrl', URL);
  await page.click('#wTes'); await page.waitForSelector('.note.ok'); await page.click('#wNext');
  await tunggu(page, () => S.wz.step === 2); if (await page.$('#wTab')) await page.selectOption('#wTab', 'DATA'); else await page.evaluate(() => { S.wz.t.TabNama = 'DATA'; renderWz(); });
  await page.click('#wNext'); await page.waitForSelector('[data-wmap="KUNCI"]'); assert.equal(await page.$eval('[data-wmap="UPDATE_SI"]', s => s.value), 'STATUS BAST FF');
  await page.click('#wNext'); await page.waitForSelector('.ghas');
}
const DP = 'DRAF_admin|BARU', prop = (x, k) => x.g.ctx.PropertiesService.getScriptProperties().getProperty(k);
const lebar = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const foto = async (page, n) => { if (FOTO) { await page.waitForTimeout(700); await page.screenshot({ path: FOTO + '/' + n + '.png', fullPage: true }); } };

test('draft Tambah target: pindah menu di langkah 4 → kartu & titik menu → muat ulang halaman → Lanjutkan → langkah 4 lagi, Cek jalan ulang, sampai tersimpan', { skip: !chromium, timeout: 240000 }, async () => {
  const x = siapkan(), { browser, page, errors } = await buka(x);
  try {
    await masuk(page, 'admin', 'Rahasia2026'); await ke(page, 'gsheet'); await page.waitForSelector('#gsAdd');
    assert.equal(await page.$('#kartuDraf .draf'), null); assert.equal(await page.$eval('[data-cnt="draf"]', e => e.hidden), true);
    await page.click('#gsAdd'); await page.waitForSelector('#wNama'); await page.waitForTimeout(900); assert.equal(prop(x, DP), null, 'form kosong bukan draft');
    await page.click('#wBatal'); await page.waitForSelector('#gsAdd'); assert.equal(await page.$('.scrim'), null, 'form kosong: Batal tanpa pertanyaan');
    await sampaiCek(page); await tunggu(page, () => /Draft tersimpan \d\d:?\.?\d\d/.test(document.querySelector('#wDraf').textContent)); await foto(page, 'a-langkah4');
    await page.click('[data-go="kontrak"]'); await tunggu(page, () => /Draft Tambah target tersimpan\. Lanjutkan di Sheet unit\./.test((document.querySelector('.toast') || {}).textContent || ''));
    assert.equal(await page.$eval('[data-cnt="draf"]', e => e.hidden), false); assert.equal(await page.evaluate(() => S.wz), null);
    await page.reload(); await page.evaluate(() => { window.__jedaAntre = 0.05; }); await tunggu(page, () => S.me && document.querySelector('[data-go="gsheet"]'), null, 20000); await tunggu(page, () => !document.querySelector('[data-cnt="draf"]').hidden);
    await ke(page, 'gsheet'); await kartu(page); await foto(page, 'b-kartu');
    const k = await page.textContent('#kartuDraf'); assert.match(k, /Revass 2026/); assert.match(k, /Draft Tambah target/); assert.match(k, /Berhenti di langkah 4 dari 5: Cek dulu/); assert.match(k, /Disimpan hari ini/); assert.doesNotMatch(k, /Terhapus sendiri/);
    assert.ok(!(await page.content()).includes(RAHASIA), 'kode rahasia tidak ada di halaman daftar');
    // Tambah target saat ada draft → ditanya
    await page.click('#gsAdd'); await page.waitForSelector('.scrim'); assert.match(await page.textContent('.modal'), /Masih ada draft yang belum selesai/); await foto(page, 'c-tanya');
    await page.click('.modal .btn.pri'); await page.waitForSelector('.ghas'); assert.match(await isi(page), /Draft dilanjutkan\. Koneksi dan judul kolom masih sama\./);
    assert.equal(await page.evaluate(() => S.wz.rahasia), RAHASIA); await foto(page, 'd-lanjut');
    await page.click('#wNext'); await tunggu(page, () => S.wz.step === 5); await page.click('#wNext'); await tunggu(page, () => S.page === 'gsheet' && S.gs && S.gs.targets.length === 1);
    await page.waitForTimeout(800); assert.equal(prop(x, DP), null, 'tersimpan → draft hilang'); assert.equal(await page.$('#kartuDraf .draf'), null); assert.equal(await page.$eval('[data-cnt="draf"]', e => e.hidden), true);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('draft: pindah menu saat Cek masih berjalan; koneksi putus → tetap ada di tab & dicoba lagi; Buang / Batal', { skip: !chromium, timeout: 240000 }, async () => {
  const x = siapkan(), { browser, page, errors } = await buka(x);
  try {
    await masuk(page, 'admin', 'Rahasia2026'); await ke(page, 'gsheet'); await page.waitForSelector('#gsAdd');
    await page.click('#gsAdd'); await page.waitForSelector('#wNama'); x.putus.v = true; await page.fill('#wNama', 'Unit putus');
    await tunggu(page, () => /Belum tersimpan, dicoba lagi/.test(document.querySelector('#wDraf').textContent)); await ke(page, 'gsheet'); await kartu(page);
    assert.match(await page.textContent('#kartuDraf'), /Unit putus[\s\S]*Belum tersimpan di server/); assert.equal(await page.evaluate(() => !!drafBelum()), true);
    await page.click('[data-dlanjut]'); await page.waitForSelector('#wNama'); assert.equal(await page.$eval('#wNama', e => e.value), 'Unit putus');
    x.putus.v = false; await tunggu(page, () => /Draft tersimpan/.test(document.querySelector('#wDraf').textContent)); assert.match(prop(x, DP), /Unit putus/);
    // Batal → 3 pilihan
    await page.click('#wBatal'); await page.waitForSelector('.scrim'); assert.deepEqual(await page.$$eval('.modal .acts .btn', b => b.map(y => y.textContent)), ['Kembali mengisi', 'Buang', 'Simpan draft']); await foto(page, 'e-batal');
    await page.click('.modal .acts .btn:nth-child(1)'); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => S.page), 'wizard');
    await page.click('#wBatal'); await page.click('.modal .acts .btn:nth-child(3)'); await kartu(page);
    await page.click('[data-dbuang]'); await page.waitForSelector('.modal .btn.danger'); assert.match(await page.textContent('.modal'), /Buang draft ini\?/); await page.click('.modal .btn.danger'); await tunggu(page, () => !document.querySelector('#kartuDraf .draf')); assert.equal(prop(x, DP), null);
    await page.waitForTimeout(300);
    // pindah menu saat Cek berjalan
    x.putus.tunda = 1500; await page.click('#gsAdd'); await page.waitForSelector('#wNama'); await page.fill('#wNama', 'Unit cek'); await page.fill('#wRahasia', RAHASIA); await page.fill('#wUrl', URL); await page.click('#wTes'); await page.waitForSelector('.note.ok'); await page.click('#wNext');
    await page.evaluate(() => { S.wz.t.TabNama = 'DATA'; renderWz(); }); await page.click('#wNext'); await page.waitForSelector('[data-wmap="KUNCI"]'); await page.click('#wNext'); await tunggu(page, () => S.wz.step === 4 && S.wz.sibuk === 'cek');
    await page.click('[data-go="kontrak"]'); await page.waitForTimeout(2200); assert.equal(await page.evaluate(() => S.page), 'kontrak'); assert.equal(await page.$('.scrim'), null); assert.equal(JSON.parse(prop(x, DP)).d.step, 4);
    // keluar lalu akun lain masuk: tidak melihat apa pun
    x.putus.tunda = 0; await page.evaluate(() => keluar()); await masuk(page, 'ani01', 'Akun2026x'); await ke(page, 'gsheet'); await page.waitForSelector('#gsAdd'); await page.waitForTimeout(400); assert.equal(await page.$('#kartuDraf .draf'), null); assert.equal(await page.evaluate(() => S.wz), null);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('lanjutkan: script penerima mati → langkah 1, isian aman; kolom hilang → langkah 3, hanya pasangan itu kosong; judul bergeser → tetap ketemu', { skip: !chromium, timeout: 240000 }, async () => {
  const x = siapkan(), { browser, page, errors } = await buka(x);
  try {
    await masuk(page, 'admin', 'Rahasia2026'); await ke(page, 'gsheet'); await page.waitForSelector('#gsAdd'); await sampaiCek(page); await ke(page, 'gsheet'); await kartu(page); await tunggu(page, () => !drafBelum());
    const sh = x.unit.ss.getSheetByName('DATA');
    sh.data[0][3] = 'STATUS BARU'; await page.click('[data-dlanjut]'); await tunggu(page, () => S.wz && S.wz.pulih && S.wz.step === 3); assert.match(await isi(page), /Kolom STATUS BAST FF tidak ada lagi di tab DATA\. Pilih ulang kolom untuk/); await foto(page, 'f-kolom');
    assert.equal(await page.$eval('[data-wmap="UPDATE_SI"]', s => s.value), ''); assert.equal(await page.$eval('[data-wmap="KUNCI"]', s => s.value), 'NO KONTRAK'); assert.equal(await page.$eval('#wNext', b => b.disabled), true);
    await page.selectOption('[data-wmap="UPDATE_SI"]', 'STATUS BARU'); await tunggu(page, () => !document.querySelector('#wNext').disabled); await page.click('#wNext'); await page.waitForSelector('.ghas'); await tunggu(page, () => !drafBelum()); await ke(page, 'gsheet'); await kartu(page);
    sh.data.unshift(['Judul laporan']); await page.click('[data-dlanjut]'); await page.waitForSelector('.ghas'); assert.equal(await page.evaluate(() => S.wz.hdrRow), 2); await tunggu(page, () => !drafBelum()); await ke(page, 'gsheet'); await kartu(page);
    const url = x.unit.url; x.unit.url = 'https://mati/'; await page.click('[data-dlanjut]'); await tunggu(page, () => S.wz && S.wz.pulih && S.wz.step === 1); assert.match(await isi(page), /Isian draft tetap aman/); assert.equal(await page.$eval('#wNama', e => e.value), 'Revass 2026'); await foto(page, 'g-mati');
    await page.waitForTimeout(800); assert.equal(JSON.parse(prop(x, DP)).d.step, 4, 'langkah terakhir tidak hilang');
    x.unit.url = url; await page.click('#wTes'); await page.waitForSelector('.ghas'); assert.equal(await page.evaluate(() => S.wz.step), 4);
    // koneksi putus, isian baru belum terkirim, lalu pindah menu tepat saat draft dibaca ulang → tetap tidak hilang
    await tunggu(page, () => !drafBelum()); x.putus.v = true; await page.evaluate(() => { S.wz.t.Nama = 'Nama terakhir'; go('gsheet'); }); await tunggu(page, () => /Nama terakhir/.test((document.querySelector('#kartuDraf') || {}).textContent || ''));
    await page.click('[data-dlanjut]'); await tunggu(page, () => S.wz && S.wz.baca && S.wz.t.Nama === 'Nama terakhir'); await ke(page, 'gsheet'); await kartu(page); assert.match(await page.textContent('#kartuDraf'), /Nama terakhir/);
    x.putus.v = false; await tunggu(page, () => !drafBelum()); const ak = JSON.parse(prop(x, DP)).d; assert.equal(ak.t.Nama, 'Nama terakhir'); assert.equal(ak.step, 4);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('Ubah target: Cek otomatis di antaranya tidak membuat simpan ditolak; diubah orang lain → pilih versi; peringatan 3 hari', { skip: !chromium, timeout: 240000 }, async () => {
  const x = siapkan(true), { browser, page, errors } = await buka(x);
  try {
    await masuk(page, 'admin', 'Rahasia2026'); await ke(page, 'gsheet'); await page.waitForSelector('#gsAdd'); await tunggu(page, () => S.gs && S.gs.targets.length === 1);
    const ubah = () => page.evaluate(() => bukaWizard(S.gs.targets[0]));
    const kon = async () => { await page.waitForSelector('#uCek'); if (!await page.$('#wNama')) await page.click('#uBuka-kon'); await page.waitForSelector('#wNama'); };
    await ubah(); await kon(); await page.waitForTimeout(700); assert.equal(prop(x, 'DRAF_admin|' + x.id), null, 'tanpa perubahan bukan draft');
    await page.fill('#wNama', 'Revass draft'); await page.click('[data-go="kontrak"]'); await tunggu(page, () => /Draft Ubah target tersimpan/.test((document.querySelector('.toast') || {}).textContent || '')); const k = 'DRAF_admin|' + x.id; assert.ok(prop(x, k));
    x.g.api(x.t2, 'target.cek', { id: x.id });
    const p = JSON.parse(prop(x, k)); p.p = Date.now() - 27.5 * 864e5; x.g.ctx.PropertiesService.getScriptProperties().setProperty(k, JSON.stringify(p));
    await ke(page, 'gsheet'); await tunggu(page, () => /Terhapus sendiri 3 hari lagi\. Klik Lanjutkan untuk memperpanjang\./.test((document.querySelector('#kartuDraf') || {}).textContent || '')); assert.match(await page.textContent('#kartuDraf'), /Draft Ubah target/); await foto(page, 'h-3hari');
    await page.click('[data-dlanjut]'); await kon(); assert.equal(await page.$eval('#wNama', e => e.value), 'Revass draft', 'sinkron saja tidak dianggap diubah orang');
    await ke(page, 'gsheet'); await kartu(page); await tunggu(page, () => !drafBelum());
    assert.ok(x.g.api(x.t2, 'target.simpan', { target: { ...x.T, TargetID: x.id, Nama: 'Revass Ani' }, kolom: x.K }).ok);
    await page.click('[data-dlanjut]'); await page.waitForSelector('#wTetap'); await tunggu(page, () => /diubah Ani/.test(document.querySelector('#content').textContent)); await foto(page, 'i-beda');
    await page.click('#wTetap'); await kon(); assert.equal(await page.$eval('#wNama', e => e.value), 'Revass draft'); await tunggu(page, () => S.wz.header); await page.click('#uBuka-bar'); await page.click('#wzFOn'); await page.selectOption('#wzFKol', 'NAMA CUSTOMER'); await page.fill('#wzFTeks', 'PT'); await page.click('#uCek'); await page.waitForSelector('#uSimpan');
    x.g.api(x.t2, 'target.cek', { id: x.id });   // sinkron jalan lagi tepat sebelum disimpan
    await page.click('#uSimpan'); await tunggu(page, () => S.page === 'gsheet' && S.gs && S.gs.targets[0].Nama === 'Revass draft' && !Object.keys(S.gsSibuk).length); assert.equal(prop(x, k), null);
    // Pakai yang terbaru
    await ubah(); await kon(); await page.fill('#wNama', 'X'); await ke(page, 'gsheet'); await kartu(page); await tunggu(page, () => !drafBelum());
    assert.ok(x.g.api(x.t2, 'target.simpan', { target: { ...x.T, TargetID: x.id, Nama: 'Terbaru' }, kolom: x.K }).ok);
    await page.click('[data-dlanjut]'); await page.waitForSelector('#wBaru'); await page.click('#wBaru'); await tunggu(page, () => /Ubah Terbaru/.test(document.querySelector('#content').textContent)); assert.equal(prop(x, k), null);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('Peran & izin: centang tetap ada setelah pindah menu; izin baru dari admin lain tidak tertimpa', { skip: !chromium, timeout: 120000 }, async () => {
  const x = siapkan(), { browser, page, errors } = await buka(x);
  try {
    await masuk(page, 'admin', 'Rahasia2026'); await ke(page, 'role'); await page.waitForSelector('[data-perm]');
    const c = await page.evaluate(() => { const r = S.roles.roles.find(z => z.role === 'VIEWER'), kosong = S.roles.katalog.map(k => k[0]).filter(p => r.izin.indexOf(p) < 0); return kosong.slice(0, 2); });
    const sel = p => `[data-perm="VIEWER|${p}"]`; await page.click(sel(c[0])); assert.match(await isi(page), /1 perubahan belum disimpan/);
    await ke(page, 'kontrak'); const daftar = x.g.api(x.t2, 'roles.list', {}).data, peta = {}; daftar.roles.forEach(r => { peta[r.role] = r.izin.slice(); }); peta.VIEWER.push(c[1]); assert.ok(x.g.api(x.t2, 'roles.simpan', { peta }).ok);
    await ke(page, 'role'); await page.waitForSelector(sel(c[0])); await tunggu(page, s => document.querySelector(s).checked, sel(c[1])); assert.equal(await page.isChecked(sel(c[0])), true); assert.match(await isi(page), /1 perubahan belum disimpan/); await foto(page, 'j-role');
    await page.click(sel(c[0])); assert.equal(await page.$('#roleSave'), null, 'centang dikembalikan = tidak ada perubahan'); await page.click(sel(c[0])); await page.click('#roleSave'); await tunggu(page, () => !document.querySelector('#roleSave'));
    const v = x.g.api(x.t, 'roles.list', {}).data.roles.find(r => r.role === 'VIEWER').izin; assert.ok(v.includes(c[0]) && v.includes(c[1])); assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

for (const [w, h, tema] of [[1366, 768, 'light'], [1280, 720, 'dark'], [390, 844, 'light']]) test(`hasil Cek digabung per nomor, tidak terpotong · ${w}px`, { skip: !chromium, timeout: 180000 }, async () => {
  const x = siapkan(true), { browser, page, errors } = await buka(x, { width: w, height: h });
  try {
    await masuk(page, 'admin', 'Rahasia2026'); if (tema === 'dark') await page.evaluate(() => { S.theme = 'dark'; applyTheme(); });
    await ke(page, 'gsheet'); await page.waitForSelector('[data-gcek]'); await page.click('[data-gcek]'); await page.waitForSelector('.ghas'); await page.waitForTimeout(600);
    const kartu = await page.$$eval('.utiles > *', e => e.map(y => y.textContent.replace(/\s+/g, ' ').trim())); assert.ok(kartu.some(k => /^2 ?Nomor baru → Antrean ?41 baris sheet/.test(k)), JSON.stringify(kartu)); assert.ok(kartu.some(k => /1 kontrak/.test(k)), JSON.stringify(kartu));
    const muat = async n => { const r = await page.evaluate(() => { const b = document.querySelector('.ghw'), bk = b.getBoundingClientRect(); return { lebar: b.scrollWidth - b.clientWidth, luar: [...b.querySelectorAll('td:not([hidden]) .pill,td .brsb')].filter(e => e.offsetParent && (e.getBoundingClientRect().right > bk.right + 1 || e.getBoundingClientRect().right > innerWidth)).length }; }); assert.ok(r.lebar <= 1 && r.luar === 0, n + ' ' + JSON.stringify(r)); };
    await muat('tulis'); await foto(page, `k-tulis-${w}`);
    await page.evaluate(() => [...document.querySelectorAll('.utiles > *')].find(e => /Nomor baru/.test(e.textContent)).click()); await tunggu(page, () => !document.querySelector('.ghas .hc-v')); await page.waitForTimeout(300); await muat('baru');
    assert.equal(await page.$$eval('.ghas tbody tr:not(.anak):not(.ugh):not(.ugh2)', e => e.length), 2); assert.match(await page.textContent('.ghas'), /40 baris/);
    const an = page.locator('.ghas tr.anak').first(); assert.equal(await an.isVisible(), false); await page.click('.ghas .brsb'); assert.equal(await an.isVisible(), true); assert.match(await an.textContent(), /Baris 5 sampai 37 dan 39 sampai 45/); assert.equal(await page.getAttribute('.ghas .brsb', 'aria-expanded'), 'true'); await muat('buka'); await foto(page, `l-baru-${w}`);
    assert.ok(await lebar(page) <= 0); await page.click('.ghas .brsb'); assert.equal(await an.isVisible(), false);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
