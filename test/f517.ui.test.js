// v5.17.0 (UI): cari & saring Antrian, pilih hasil saringan, tempel banyak nomor, UIC ditanya saat mendaftarkan, HP, > 2.000 nomor.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const FOTO = process.env.FOTO || '';
const BRIDGE = require('fs').readFileSync(__dirname + '/f4a.ui.test.js', 'utf8').match(/const BRIDGE = `([\s\S]*?)`;/)[1].replace(/\\\//g, '/');
const URL = 'https://script.google.com/macros/s/AKfycbUNIT_SRG/exec', HDR = ['NO', 'NO KONTRAK', 'UIC', 'kendala Update', 'NAMA CUSTOMER', 'END CUSTOMER', 'JUDUL', 'NILAI', 'TAHUN', 'KET'];
const U = ['SO-FF', 'SO-FF', 'SO-SLAM', 'COMM-ENS', 'SLAM JKT'], EC = ['Bank Jateng', 'Bank Papua', 'Kemenkes'], KD_ = ['1. BAST SUDAH ADA', '2. BELUM ADA BAST/BAPLA/BAPP'];
const isi = n => Array.from({ length: n }, (_, i) => [i + 1, `TEL.${10000 + i}/LG.270/T3R-00000000/${2023 + i % 3}`, U[i % 5], KD_[i % 2], 'TELKOM REGIONAL 3', EC[i % 3], 'Perpanjangan sewa layanan M2M', '32.157.048', 2023 + i % 3, i % 4 ? '' : 'menunggu tanda tangan']);
async function buka(n, opt) {
  const unit = createUnit({ url: URL, secret: 'rahasia-uji', nama: 'Data', tabs: { 'Data 368M': [HDR].concat(isi(n)) } }), g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; g.api(t, 'gantiPassword', { baru: 'Rahasia2026' });
  g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.77/ABC/2026', JudulKontrak: 'x', NamaPelanggan: 'PT', EndCustomer: 'PT', PIC: 'omPik' }, tahapAwal: 'KOMPULIR' } });
  const kolom = [['KUNCI', 'KUNCI', 'NO KONTRAK'], ['UIC', 'TULIS', 'UIC'], ['PELANGGAN', 'BACA', 'NAMA CUSTOMER'], ['END_CUSTOMER', 'BACA', 'END CUSTOMER'], ['JUDUL', 'BACA', 'JUDUL'], ['NILAI', 'BACA', 'NILAI'], ['TAHUN', 'BACA', 'TAHUN'], ['KET_UPDATE', 'BACA', 'KET']].map(k => ({ Field: k[0], Arah: k[1], JudulHeader: k[2] }));
  const id = g.api(t, 'target.simpan', { target: { Nama: 'DATA 368M', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'Data 368M', BarisHeader: '1', FilterJudul: 'kendala Update', FilterTeks: 'BAST' }, kolom, rahasia: 'rahasia-uji' }).data.id; g.api(t, 'target.tes', { id });
  const c = g.api(t, 'target.cek', { id }); assert.ok(c.ok, c.pesan);
  const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 1366, height: 800 }, ...opt })).newPage(), x = { g, unit, id, t, browser, page, errors: [], n: {} }; page.on('pageerror', e => x.errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => { const p = JSON.parse(a); x.n[p[1]] = (x.n[p[1]] || 0) + 1; if (p[1] === 'antrian.daftar') { x.kirim = (x.kirim || []).concat(p[2].items.length); if (x.lambat) await new Promise(r => setTimeout(r, x.lambat(x.kirim.length))); } return JSON.stringify(g.api(...p)); });
  await page.route('http://skm.test/**', r => r.fulfill({ body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML, contentType: 'text/html; charset=utf-8' }));
  await page.goto('http://skm.test/'); await page.waitForSelector('#lform'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
  await page.waitForFunction(() => S.me && D.siap && document.querySelector('[data-go="gsheet"]'), null, { timeout: 30000 });
  await page.evaluate(() => go('antrian')); await page.waitForSelector('#anQ'); if (FOTO) await page.waitForTimeout(4000); return x;
}
const foto = async (page, n) => { if (FOTO) { await page.waitForTimeout(600); await page.screenshot({ path: FOTO + '/' + n + '.png' }); } };
const kep = page => page.textContent('#anKep').then(s => s.replace(/\s+/g, ' '));
const tungguKep = (page, re) => page.waitForFunction(r => new RegExp(r).test(document.querySelector('#anKep').textContent), re.source);

test('cari, filter UIC bukan FF + BELUM ADA BAST, pilih hasil saringan, centang bertahan, UIC ikut sheet', { skip: !chromium, timeout: 180000 }, async () => {
  const x = await buka(300), { page } = x;
  try {
    assert.match(await kep(page), /Menunggu diproses 300 nomor ?Pilih semua/); await foto(page, 'saring-awal');
    await page.click('[data-anb="uic"]'); assert.equal(await page.isVisible('.anp'), true); await page.click('#anBukan'); await tungguKep(page, /180 dari 300/);
    assert.equal(await page.isVisible('.anp'), true, 'daftar pilihan tetap terbuka'); await foto(page, 'saring-uic');
    await page.click('[data-anb="fv"]'); await page.click('.anp label:has-text("BELUM ADA BAST")'); await tungguKep(page, /90 dari 300/); await page.keyboard.press('Escape'); assert.equal(await page.$('.anp'), null);
    // v5.17.1: kotak centang di kepala tabel: kosong → sebagian → semua hasil saringan → kosong lagi
    const kotak = () => page.evaluate(() => { const c = document.querySelector('#anSemua'); return [c.checked, c.indeterminate, S.antrSel.size, document.activeElement === c]; }); assert.deepEqual(await kotak(), [false, false, 0, false]);
    await page.click('tbody [data-ansel]'); assert.deepEqual(await kotak(), [false, true, 1, false]); await foto(page, 'kepala-sebagian'); await page.click('#anSemua'); assert.deepEqual(await kotak(), [true, false, 90, true]); assert.match(await page.textContent('#anAll'), /Batal pilih/); await foto(page, 'kepala-semua');
    await page.keyboard.press('Space'); assert.deepEqual(await kotak(), [false, false, 0, true]); assert.equal(await page.$('.bulk'), null);
    assert.match(await page.textContent('.af'), /UIC di sheet: semua yang bukan FF[\s\S]*kendala Update: 2\. BELUM ADA BAST/); await page.click('#anAll');
    assert.match(await page.textContent('.bulk'), /90 nomor dipilih/); await foto(page, 'saring-pilih');
    // kursor tetap di kotak cari; centang di luar saringan disebut
    await page.click('#anQ'); await page.keyboard.type('bank jateng', { delay: 30 }); await tungguKep(page, /30 dari 300/); assert.equal(await page.evaluate(() => document.activeElement.id), 'anQ'); assert.equal(await page.inputValue('#anQ'), 'bank jateng');
    assert.match(await page.textContent('.bulk'), /60 di antaranya di luar saringan ini/); assert.ok(await page.$('mark.cr'));
    await page.click('[data-anx="semua"]'); await tungguKep(page, /^Menunggu diproses 300 nomor/); assert.equal(await page.inputValue('#anQ'), '');
    // daftarkan 90: 30 SO-SLAM, 30 COMM-ENS, 30 SLAM JKT (tidak dikenal)
    await page.click('#anDaftar'); const m = (await page.textContent('.modal')).replace(/\s+/g, ' '); assert.match(m, /Daftarkan 90 kontrak\?/); assert.match(m, /Semuanya ber-UIC bukan FF di sheet: (SO-SLAM|COMM-ENS|SLAM JKT) 30, /); assert.equal(await page.isChecked('[value="SHEET"]'), true); await foto(page, 'daftar-uic');
    await page.click('.modal .btn.pri'); assert.match(await page.textContent('.toast'), /Pilih UIC untuk “SLAM JKT” dulu/); assert.equal(x.n['antrian.daftar'] || 0, 0);
    await page.selectOption('[data-anpad]', 'SO-SLAM'); await page.click('.modal .btn.pri'); await page.waitForFunction(() => /90 kontrak didaftarkan\./.test((document.querySelector('.toast') || {}).textContent || ''), null, { timeout: 60000 });
    const per = {}; x.g.tab('Kontrak').forEach(k => { per[k.UIC] = (per[k.UIC] || 0) + 1; }); assert.equal(per['SO-SLAM'], 60); assert.equal(per['COMM-ENS'], 30); assert.equal(await page.$('.bulk'), null); assert.match(await kep(page), /210 nomor/);
    assert.equal(await page.$('.scrim.jalan'), null);
    // satu nomor SO-FF: tidak ditanya
    await page.click('[data-andaf]'); assert.equal(await page.$('.modal .anuic'), null); assert.match(await page.textContent('.modal'), /UIC SO-FF/); assert.deepEqual(x.errors, []);
  } finally { await x.browser.close(); }
});

test('tempel banyak nomor, nomor yang sudah terdaftar, dan saringan tanpa hasil', { skip: !chromium, timeout: 180000 }, async () => {
  const x = await buka(40), { page } = x;
  try {
    await page.fill('#anQ', 'TEL 10000 LG 270 T3R 00000000 2023\nTEL.10005/LG.270/T3R-00000000/2025\nKL 77 ABC 2026\nTEL.99999/LG.1/2020'); await tungguKep(page, /2 dari 40/);
    await page.waitForFunction(() => /K-000001/.test(document.querySelector('#anIsi .note').textContent)); const s = (await page.textContent('#anIsi .note')).replace(/\s+/g, ' ');
    assert.match(s, /2 nomor yang dicari tidak ada di Antrian/); assert.match(s, /1 sudah terdaftar di SKM: KL\.77\/ABC\/2026 \(K-000001\)/); assert.match(s, /1 tidak ada di Antrian maupun SKM: TEL\.99999/); await foto(page, 'saring-tempel');
    await page.fill('#anQ', 'KL 77 ABC 2026\nTEL.99999/LG.1/2020\nabc'); await page.waitForFunction(() => /K-000001/.test((document.querySelector('.kksg') || {}).textContent)); const z = (await page.textContent('.kksg')).replace(/\s+/g, ' ');
    assert.match(z, /Tidak satu pun dari 3 nomor itu ada di Antrian/); assert.match(z, /1 sudah terdaftar di SKM/); assert.match(z, /terlalu pendek untuk diperiksa di SKM: abc/); await foto(page, 'saring-tidak-ada');
    // sambungan putus saat memeriksa: tidak boleh mengaku "tidak ada di SKM"
    await page.evaluate(() => { window.__call = call; call = (a, p) => a === 'antrian.periksa' ? Promise.reject(new Error('putus')) : window.__call(a, p); }); await page.fill('#anQ', 'KL.77/ABC/2026'); await page.waitForFunction(() => /Belum bisa diperiksa/.test((document.querySelector('.kksg') || {}).textContent)); await page.evaluate(() => { call = window.__call; });
    await page.fill('#anQ', 'KL.77/ABC/202'); await page.fill('#anQ', 'KL.77/ABC/2026'); await page.waitForSelector('.kksg [data-ank]');
    await page.fill('#anQ', 'KL.77/ABC'); await page.waitForFunction(() => /^\s*KL\.77\/ABC tidak/.test(document.querySelector('.kksg').textContent) && document.querySelector('.kksg [data-ank]')); assert.match(await page.textContent('.kksg'), /KL\.77\/ABC tidak ada di Antrian[\s\S]*sudah terdaftar sebagai K-000001, tahap/); await foto(page, 'saring-kosong');
    await page.click('.kksg [data-ank]'); await page.waitForSelector('.drawer'); await page.evaluate(() => closeDrawer && closeDrawer());
    await page.evaluate(() => { S.antrF = { ...antrKosong(), q: 'bank jateng', uic: ['SO-SLAM'], th: ['2025'] }; S.antrH = null; renderAntrian(); }); assert.match(await page.textContent('.kksg'), /Tidak ada nomor dengan saringan ini[\s\S]*yang cocok bila/);
    await page.click('.kksg [data-anx]'); await page.waitForSelector('[data-ansel]'); assert.deepEqual(x.errors, []);
  } finally { await x.browser.close(); }
});

test('v5.17.2 progres mendaftarkan: kiriman kecil dulu, angka naik, batang tidak mundur, jendela tidak tertutup klik di luar', { skip: !chromium, timeout: 180000 }, async () => {
  const x = await buka(400), { page } = x;
  try {
    x.lambat = () => 1200; await page.click('#anAll'); await page.click('#anDaftar'); await page.click('.modal [value="FF"]'); await page.click('.modal .btn.pri'); await page.waitForSelector('.mj');
    const L = []; for (let i = 0; i < 200; i++) { const s = await page.evaluate(() => { const m = document.querySelector('.mj'); return m && [+m.querySelector('[data-mj=n]').textContent.replace(/\D/g, ''), parseFloat(m.querySelector('.mjb i').style.width), m.querySelector('[data-mj=t]').textContent]; }); if (!s) break; L.push(s);
      if (i === 4) { await page.mouse.click(20, 400); await page.keyboard.press('Escape'); } if (i === 8) await foto(page, 'progres-awal'); if (L.length > 1 && s[0] > 60 && !x.f) { x.f = 1; await foto(page, 'progres-tengah'); await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await foto(page, 'progres-gelap'); await page.setViewportSize({ width: 390, height: 800 }); await foto(page, 'progres-hp'); await page.setViewportSize({ width: 1366, height: 800 }); }
      await page.waitForTimeout(60); }
    if (FOTO) console.log(JSON.stringify(L.filter((s, i) => i < 14 || i % 8 === 0)), x.kirim);
    assert.equal(L[0][0], 0); assert.ok(L.some(s => s[0] === 0 && s[1] > 0.1), 'batang bergerak sebelum jawaban pertama'); assert.ok(L.filter(s => s[0] === 0).every(s => s[1] <= 10 / 400 * 100), 'tidak melewati kiriman yang sedang jalan');
    assert.ok(L.every((s, i) => !i || (s[0] >= L[i - 1][0] && s[1] >= L[i - 1][1])), 'tidak pernah mundur'); assert.ok(L.some(s => /Kira-kira \d+ detik lagi|Sebentar lagi/.test(s[2]))); assert.deepEqual(L[L.length - 1].slice(1), [100, 'Selesai']); assert.equal(L[L.length - 1][0], 400);
    assert.equal(x.kirim[0], 10); assert.equal(x.kirim[1], 25); assert.ok(Math.max(...x.kirim) <= 130); assert.equal(x.kirim.reduce((a, b) => a + b), 400); await page.waitForFunction(() => /400 kontrak didaftarkan/.test((document.querySelector('.toast') || {}).textContent || '')); assert.equal(x.g.tab('Kontrak').length, 401);
    await page.waitForFunction(() => !document.querySelector('.scrim')); assert.deepEqual(x.errors, []);
  } finally { await x.browser.close(); }
});

test('v5.17.2 gagal di tengah: yang sudah masuk disebut, jendela progres hilang, sisanya tetap di Antrian', { skip: !chromium, timeout: 120000 }, async () => {
  const x = await buka(100), { page } = x;
  try {
    await page.evaluate(() => { const asli = call; let n = 0; call = (a, p) => a === 'antrian.daftar' && ++n === 3 ? Promise.reject({ kode: 'UJI', pesan: 'Server menolak.' }) : asli(a, p); });
    await page.click('#anAll'); await page.click('#anDaftar'); await page.click('.modal [value="FF"]'); await page.click('.modal .btn.pri');
    await page.waitForFunction(() => /35 kontrak sudah terdaftar sebelum gagal/.test(document.querySelector('#overlay-root').textContent)); await page.waitForFunction(() => !document.querySelector('.mj')); await tungguKep(page, /65 nomor/); assert.equal(x.g.tab('Kontrak').length, 36); assert.deepEqual(x.errors, []);
  } finally { await x.browser.close(); }
});

test('HP: panel filter dari bawah, tidak ada geser ke samping', { skip: !chromium, timeout: 180000 }, async () => {
  const x = await buka(60, { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }), { page } = x;
  try {
    assert.equal(await page.isVisible('[data-anb="uic"]'), false); await foto(page, 'hp-antrian'); await page.click('#anHp'); await page.waitForSelector('.anfw.buka'); await page.click('#anBukan'); await page.waitForFunction(() => /Lihat 36 nomor/.test(document.querySelector('#anHpOk').textContent)); await foto(page, 'hp-filter');
    const kotak = await page.evaluate(() => { const r = document.querySelector('.anfw').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(innerHeight - r.bottom)]; }); assert.deepEqual(kotak, [0, 390, 0]);
    await page.click('#anHpOk'); assert.equal(await page.isVisible('.anfw'), false); assert.match(await kep(page), /36 dari 60/); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); await foto(page, 'hp-hasil'); assert.deepEqual(x.errors, []);
  } finally { await x.browser.close(); }
});

test('5.000 nomor: saringan mencakup semuanya, pilih hasil saringan lebih dari yang digambar', { skip: !chromium, timeout: 240000 }, async () => {
  const x = await buka(5000), { page } = x;
  try {
    assert.match(await kep(page), /5\.000 nomor/); await page.click('[data-anb="uic"]'); await page.click('#anBukan'); await tungguKep(page, /3\.000 dari 5\.000/); await page.waitForSelector('#anAll:not([disabled])'); await page.click('#anAll'); assert.match(await page.textContent('.bulk'), /3\.000 nomor dipilih/);
    const awal = x.n['antrian.list']; await page.click('#anQ'); await page.keyboard.type('TEL.14999', { delay: 40 }); await tungguKep(page, /1 dari 5\.000/); assert.ok(x.n['antrian.list'] - awal <= 2, 'server tidak ditanya tiap huruf'); assert.match(await page.textContent('.bulk'), /2\.999 di antaranya di luar saringan/);
    await page.click('#anBatal'); await page.click('#anAll'); await page.click('#anDaftar'); assert.match(await page.textContent('.modal'), /TEL\.14999[\s\S]*UIC-nya di sheet SLAM JKT, bukan FF/); await page.click('[value="FF"]'); await page.click('.modal .btn.pri');
    await page.waitForFunction(() => /TEL\.14999\S* didaftarkan/.test((document.querySelector('.toast') || {}).textContent || '')); assert.equal(x.g.tab('Kontrak').find(k => /14999/.test(k.NoKontrak)).UIC, 'SO-FF'); assert.deepEqual(x.errors, []);
  } finally { await x.browser.close(); }
});
