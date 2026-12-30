// v5.16.1 (UI): sambungan putus saat Cek / Update → hasil diambil lagi dari server; sheet besar & Antrian panjang tetap ringan.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const FOTO = process.env.FOTO || '';
const BRIDGE = require('fs').readFileSync(__dirname + '/f4a.ui.test.js', 'utf8').match(/const BRIDGE = `([\s\S]*?)`;/)[1].replace(/\\\//g, '/');
const URL = 'https://script.google.com/macros/s/AKfycbUNIT_PTS/exec', HDR = ['NO', 'NO KONTRAK', 'NAMA CUSTOMER', 'STATUS BAST FF'];
const nomor = (n, tiap) => Array.from({ length: n }, (_, i) => [i + 2, 'SPK.' + Math.floor(i / tiap) + '/2026', 'PT ' + (i % 9), '']);
const PUTUS = 'NetworkError: Kegagalan sambungan akibat HTTP -1';

async function siapkan(baris) {
  const unit = createUnit({ url: URL, secret: 'rahasia-uji', nama: 'Besar', tabs: { A: [HDR, [1, 'KL.1/2026', 'PT', 'LAMA']].concat(baris) } });
  const g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; g.api(t, 'gantiPassword', { baru: 'Rahasia2026' });
  g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.1/2026', JudulKontrak: 'x', NamaPelanggan: 'PT', EndCustomer: 'PT', PIC: 'omPik' }, tahapAwal: 'KOMPULIR' } });
  const kolom = [['KUNCI', 'KUNCI', 'NO KONTRAK'], ['UPDATE_SI', 'TULIS', 'STATUS BAST FF'], ['PELANGGAN', 'BACA', 'NAMA CUSTOMER']].map(k => ({ Field: k[0], Arah: k[1], JudulHeader: k[2] }));
  const id = g.api(t, 'target.simpan', { target: { Nama: 'Besar', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'A', BarisHeader: '1' }, kolom, rahasia: 'rahasia-uji' }).data.id; g.api(t, 'target.tes', { id });
  // putus: SESUDAH = server selesai tapi jawabannya hilang; SEBELUM = tidak pernah sampai ke server
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const x = { g, unit, id, putus: '', n: {}, errors: [], browser, page }; page.on('pageerror', e => x.errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => {
    const args = JSON.parse(a), aksi = args[1], lama = aksi === 'target.cek' || aksi === 'target.update', p = lama ? x.putus : '';
    if (lama) x.n[aksi] = (x.n[aksi] || 0) + 1;
    if (p === 'SEBELUM') throw new Error(PUTUS);
    const r = JSON.stringify(g.api(...args));
    if (p === 'SESUDAH') throw new Error(PUTUS);
    return r;
  });
  await page.route('http://skm.test/**', r => r.fulfill({ body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML, contentType: 'text/html; charset=utf-8' }));
  await page.goto('http://skm.test/'); await page.evaluate(() => { window.__jedaAntre = 0.05; });
  await page.waitForSelector('#lform'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
  await page.waitForFunction(() => S.me && D.siap && document.querySelector('[data-go="gsheet"]'), null, { timeout: 30000 });
  await page.evaluate(() => go('gsheet')); await page.waitForSelector('[data-gcek]');
  return x;
}
const foto = async (page, n) => { if (FOTO) { await page.waitForTimeout(700); await page.screenshot({ path: FOTO + '/' + n + '.png' }); } };
const isi = page => page.textContent('#content');
const modalTutup = page => page.waitForFunction(() => !document.querySelector('.scrim'));

test('Cek & Update: sambungan putus sesudah server selesai → hasil tetap tampil, Update tidak dijalankan dua kali', { skip: !chromium, timeout: 180000 }, async () => {
  const x = await siapkan(nomor(6, 2)), { page } = x;
  try {
    x.putus = 'SESUDAH'; await page.click('[data-gcek]'); await page.waitForSelector('.ghas');
    assert.equal(await page.$('.scrim'), null, 'tidak ada pesan gagal'); assert.match(await isi(page), /Hasil cek/); assert.equal(x.n['target.cek'], 1);
    await page.click('[data-gupd]'); await page.click('.modal .btn.pri');
    await page.waitForFunction(() => /Hasil menulis ke sheet/.test(document.querySelector('#content').textContent)); assert.equal(x.n['target.update'], 1);
    assert.notEqual(x.unit.tab('A').sel(2, 4), 'LAMA'); assert.deepEqual(x.errors, []);
  } finally { await x.browser.close(); }
});

test('permintaan tidak sampai ke server: Cek diulang sekali lalu diberi tahu; Update tidak pernah diulang sendiri', { skip: !chromium, timeout: 180000 }, async () => {
  const x = await siapkan(nomor(6, 2)), { page } = x;
  try {
    x.putus = 'SEBELUM'; await page.click('[data-gcek]'); await page.waitForSelector('.modal .note.crit'); assert.equal(x.n['target.cek'], 2);
    const m = await page.textContent('.modal'); assert.match(m, /Sambungan putus[\s\S]*sebelum cek dimulai \(sudah dicoba 2 kali\)[\s\S]*Tidak ada yang ditulis\. Klik Cek dulu sekali lagi\./); assert.doesNotMatch(m, /HTTP -1|NetworkError/); await foto(page, 'putus');
    await page.click('.modal .btn.pri'); await modalTutup(page); await page.click('[data-gupd]'); await page.click('.modal .btn.pri');
    await page.waitForFunction(() => /sebelum menulis ke sheet dimulai/.test((document.querySelector('.modal') || {}).textContent || '')); assert.equal(x.n['target.update'], 1); assert.equal(x.unit.tab('A').sel(2, 4), 'LAMA');
    x.putus = ''; await page.click('.modal .btn.pri'); await modalTutup(page); await page.click('[data-gcek]'); await page.waitForSelector('.ghas'); assert.deepEqual(x.errors, []);
  } finally { await x.browser.close(); }
});

test('20.000 baris: angka benar, tabel 300 baris; Antrian digambar 200 per kali dan bisa didaftarkan banyak sekaligus', { skip: !chromium, timeout: 240000 }, async () => {
  const x = await siapkan(nomor(20000, 8)), { page } = x;
  try {
    await page.click('[data-gcek]'); await page.waitForSelector('.ghas', { timeout: 60000 });
    const s = (await isi(page)).replace(/\s+/g, ' '); assert.match(s, /20\.000 baris sheet/); assert.match(s, /Menampilkan 300 dari 2\.500 di kelompok ini/); await foto(page, 'besar');
    await page.click('.ghas [data-brs]'); assert.match(await page.textContent('.ghas tr.anak:not([hidden])'), /Baris 3 sampai 10/);
    await page.evaluate(() => go('antrian')); await page.waitForSelector('#anLagi'); assert.equal((await page.$$('[data-ansel]')).length, 200);
    assert.match(await isi(page), /Menampilkan 200 dari 2\.500 nomor\./); await page.evaluate(() => document.querySelector('#anLagi').scrollIntoView()); await foto(page, 'antrian');
    await page.click('#anLagi'); assert.equal((await page.$$('[data-ansel]')).length, 400); assert.equal(await page.textContent('[data-cnt="antrian"]'), '999+');
    await page.evaluate(() => { S.antr.baru.slice(0, 230).forEach(a => S.antrSel.add(a.AntrianID)); renderAntrian(); }); await page.click('#anDaftar'); await page.waitForSelector('.modal .btn.pri'); await page.click('.modal .btn.pri');
    await page.waitForFunction(() => /230 kontrak didaftarkan/.test((document.querySelector('.toast') || {}).textContent || ''), null, { timeout: 60000 });
    assert.equal(await page.evaluate(() => jmlAntr(S.antr)), 2270); assert.deepEqual(x.errors, []);
  } finally { await x.browser.close(); }
});
