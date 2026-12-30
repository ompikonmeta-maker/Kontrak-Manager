// v5.20.0 (UI): Ubah target satu halaman (ganti kolom 3 klik, Cek sebelum simpan, kode rahasia, koneksi gagal, kolom hilang, draft, HP).
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const FOTO = process.env.FOTO || '';
const BRIDGE = require('fs').readFileSync(__dirname + '/f4a.ui.test.js', 'utf8').match(/const BRIDGE = `([\s\S]*?)`;/)[1].replace(/\\\//g, '/');
const URL = 'https://script.google.com/macros/s/AKfycbUNIT_UBU/exec', RAHASIA = 'rahasia-sangat-khusus-77', T1 = 'Kompulir Eviden';
const ok = r => { assert.ok(r.ok, r.pesan); return r.data; };
function siapkan() {
  const isi = () => [['NO', 'NOMOR WO', 'DETAIL', 'UPDATE SI', 'UIC', 'KET', 'NAMA CUSTOMER'], [1, 'KL.1/2026', '', '', 'SO-FF', '', 'PT Satu'], [2, 'KL.2/2026', '', 'menunggu ttd', 'SO-FF', '', 'PT Dua'], [3, 'KL.3/2026', '', '', 'SO-FF', '', 'PT Tiga'], [4, 'KL.9/2026', '', 'punya unit', 'LAIN', '', 'PT X']];
  const unit = createUnit({ url: URL, secret: RAHASIA, nama: 'Billcom 2026', tabs: { DATA: isi(), LAIN: isi(), 'NOV 2026': isi() } }), g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; g.api(t, 'gantiPassword', { baru: 'Rahasia2026' });
  [1, 2, 3].forEach(n => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: `KL.${n}/2026`, JudulKontrak: 'x', NamaPelanggan: 'PT', EndCustomer: 'PT', PIC: 'omPik' }, tahapAwal: 'KOMPULIR' } })));
  const T = { Nama: 'Billcom', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'DATA', BarisHeader: '1', FilterJudul: 'UIC', FilterTeks: 'FF' }, K = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'NOMOR WO', KolomTerakhir: 'B' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'DETAIL', KolomTerakhir: 'C' }, { Field: 'PELANGGAN', Arah: 'BACA', JudulHeader: 'NAMA CUSTOMER', KolomTerakhir: 'G' }];
  const id = ok(g.api(t, 'target.simpan', { target: T, kolom: K, rahasia: RAHASIA })).id; ok(g.api(t, 'target.tes', { id })); g.clock.tambah(61000); assert.equal(ok(g.api(t, 'target.update', { id })).ditulis, 3); g.clock.tambah(61000);
  return { g, unit, t, id, T, K, sh: unit.tab('DATA'), panggil: [], kolom: c => unit.tab('DATA').data.slice(1).map(r => r[c - 1] || '').join('|') };
}
async function buka(x, viewport) {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: viewport || { width: 1366, height: 768 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => { const args = JSON.parse(a); x.panggil.push([args[1], args[2]]); await new Promise(r => setTimeout(r, args[1] === 'target.cek' ? 250 : 20)); return JSON.stringify(x.g.api(...args)); });
  await page.route('http://skm.test/**', r => r.fulfill({ body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + x.g.ctx.UI_HTML, contentType: 'text/html; charset=utf-8' }));
  await page.goto('http://skm.test/'); await page.evaluate(() => { window.__jedaAntre = 0.05; });
  await page.waitForSelector('#lform'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn'); await page.waitForFunction(() => S.me && document.querySelector('#content') && document.querySelector('#content').children.length, null, { timeout: 20000 });
  return { browser, page, errors };
}
const tunggu = (page, fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 15000 });
const isi = page => page.textContent('#content');
const foto = async (page, n) => { if (FOTO) { await page.waitForTimeout(600); await page.screenshot({ path: FOTO + '/u-' + n + '.png', fullPage: true }); } };
const lebar = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
async function ubah(page) { await page.evaluate(() => go('gsheet')); await page.waitForSelector('[data-gmenu]'); await page.click('[data-gmenu]'); await page.click('[data-m="ubah"]'); await page.waitForSelector('.ubt #uCek'); }
const siap = page => tunggu(page, () => S.wz && S.wz.tes && S.wz.header && !S.wz.muat);
const mati = (page, s) => page.$eval(s, b => b.disabled);
const sel = (page, q) => page.$eval(q, e => e.value);

test('ganti kolom: Ubah → pilih → Cek & simpan → Simpan perubahan; Biarkan bawaan; kolom lama dikosongkan bila dicentang', { skip: !chromium, timeout: 240000 }, async () => {
  const x = siapkan(), { browser, page, errors } = await buka(x);
  try {
    x.panggil.length = 0; await ubah(page); await siap(page); assert.match(await isi(page), /Terhubung · script v4/); assert.match(await isi(page), /Belum ada perubahan/); assert.equal(await mati(page, '#uCek'), true); assert.equal(await page.$('.wiz-steps'), null);
    assert.equal(x.panggil.filter(p => p[0] === 'target.tes').length, 1, 'koneksi dites sendiri sekali'); assert.equal(x.panggil.filter(p => p[0] === 'target.header').length, 1); assert.equal(x.g.props['DRAF_admin|' + x.id], undefined); await foto(page, '1');
    await page.click('#uBuka-kol'); assert.equal(await sel(page, '#uk-UPDATE_SI'), 'DETAIL'); await page.selectOption('#uk-UPDATE_SI', 'NOMOR WO'); assert.match(await page.textContent('#uKaki'), /Satu kolom dipakai dua kali\./); assert.equal(await mati(page, '#uCek'), true);
    await page.selectOption('#uk-UPDATE_SI', 'UPDATE SI'); assert.match(await isi(page), /Tadinya C · DETAIL/); assert.match(await page.textContent('#uKaki'), /1 perubahan belum disimpan/); assert.match(await page.textContent('[data-ukep="kol"]'), /Diubah/);
    await page.click('[data-ubalik]'); assert.equal(await sel(page, '#uk-UPDATE_SI'), 'DETAIL'); assert.match(await page.textContent('#uKaki'), /Belum ada perubahan/); await page.selectOption('#uk-UPDATE_SI', 'UPDATE SI'); await foto(page, '2-kolom');
    await page.click('#uCek'); await tunggu(page, () => /Membaca sheet dengan pengaturan baru/.test(document.querySelector('#content').textContent)); await page.waitForSelector('#uSimpan'); await foto(page, '3-cek');
    const c = (await isi(page)).replace(/\s+/g, ' '); assert.match(c, /Kolom UPDATE SI ?DETAIL ?→ ?UPDATE SI/); assert.match(c, /2 ?sel kosong akan diisi/); assert.match(c, /1 ?sel sudah berisi teks lain/); assert.match(c, /1 ?baris unit lain tidak disentuh/); assert.match(c, /Contoh baris 3: "menunggu ttd" → "Kompulir Eviden"/); assert.match(c, /kolom lama C · DETAIL \(3 sel\)/);
    assert.equal(await page.isChecked('input[value=BIAR]'), true); assert.equal(await page.isChecked('#uBersih'), false); assert.equal(await page.isChecked('#wUpd'), true); assert.doesNotMatch(c, /alarm lain/);
    await page.click('#uRinci'); await page.waitForSelector('.ghas'); await foto(page, '4-rinci'); await page.click('#uRinci');
    await page.click('#uKembali'); await page.waitForSelector('#uCek'); assert.equal(await sel(page, '#uk-UPDATE_SI'), 'UPDATE SI'); await page.click('#uCek'); await page.waitForSelector('#uSimpan');
    await page.click('#uBersih'); await page.click('#uSimpan'); await tunggu(page, () => S.page === 'gsheet' && Object.values(S.gsCek).some(r => r.ditulis !== undefined) && !Object.keys(S.gsSibuk).length);
    assert.equal(x.kolom(4), `${T1}|menunggu ttd|${T1}|punya unit`); assert.equal(x.kolom(3), '|||'); await tunggu(page, () => /3 sel di kolom lama dikosongkan/.test(document.querySelector('#content').textContent)); await foto(page, '5-hasil');
    assert.equal(x.g.tab('Target')[0].Aktif, 'TRUE'); assert.equal(x.g.tab('TargetKolom').filter(k => k.TargetID === x.id).length, 3); assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('hanya nama → langsung simpan tanpa Cek; Timpa; tanpa Update; kode rahasia: lihat, ganti, batal, salah', { skip: !chromium, timeout: 240000 }, async () => {
  const x = siapkan(), { browser, page, errors } = await buka(x);
  try {
    await ubah(page); await page.click('#uBuka-kon'); await page.fill('#wNama', 'Billcom baru'); await tunggu(page, () => document.querySelector('#uCek').textContent === 'Simpan'); assert.match(await page.textContent('[data-ukep="kon"]'), /Diubah/); x.panggil.length = 0; await page.click('#uCek');
    await tunggu(page, () => S.page === 'gsheet' && S.gs && S.gs.targets[0].Nama === 'Billcom baru'); assert.equal(x.panggil.some(p => p[0] === 'target.cek' || p[0] === 'target.update'), false); assert.deepEqual(x.g.tab('TargetKolom').map(k => k.KolomTerakhir), ['B', 'C', 'G']);
    await ubah(page); await siap(page); await page.click('#uBuka-kon'); assert.match(await isi(page), /Kode rahasia\s*Tersimpan/); assert.ok(!(await page.content()).includes(RAHASIA)); await foto(page, '6-koneksi');
    await page.click('#uKodeLihat'); await page.waitForSelector('#uKode'); assert.equal(await page.textContent('#uKode'), RAHASIA); await page.click('#uKodeLihat'); assert.equal(await page.$('#uKode'), null);
    await page.click('#uKodeGanti'); await page.waitForSelector('#wRahasia'); assert.match(await isi(page), /Kode di script sheet harus ikut diganti/); await page.click('#wRahasia'); await page.keyboard.type('kode-salah'); assert.equal(await sel(page, '#wRahasia'), 'kode-salah', 'ketikan tidak hilang'); assert.match(await page.textContent('#uKaki'), /1 perubahan/); await foto(page, '7-kode');
    await page.click('#uCek'); await page.waitForSelector('.note.crit'); assert.match(await isi(page), /Pengaturan lama tetap aman/); assert.equal(await page.evaluate(() => S.wz.hal || 'isi'), 'isi');
    await page.click('#uKodeBatal'); await siap(page); assert.match(await page.textContent('#uKaki'), /Belum ada perubahan/); assert.equal(await page.$('.note.crit'), null);
    await page.click('#uBuka-kol'); await page.selectOption('#uk-UPDATE_SI', 'UPDATE SI'); await page.click('#uCek'); await page.waitForSelector('#uSimpan'); await page.click('input[value=TIMPA]'); await page.click('#wUpd'); await foto(page, '8-timpa'); x.panggil.length = 0; await page.click('#uSimpan');
    await tunggu(page, () => S.page === 'gsheet' && S.gs && !S.wz); await page.waitForTimeout(500); assert.equal(x.panggil.some(p => p[0] === 'target.update'), false); assert.equal(x.kolom(4), '|menunggu ttd||punya unit');
    // dibuka lagi sebelum Update: tidak dianggap perubahan, pilihannya tetap; Update → ditimpa
    await ubah(page); await siap(page); assert.match(await page.textContent('#uKaki'), /Belum ada perubahan/); x.g.clock.tambah(61000); assert.equal(ok(x.g.api(x.t, 'target.update', { id: x.id })).ditulis, 3); assert.equal(x.kolom(4), `${T1}|${T1}|${T1}|punya unit`);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('koneksi gagal → pengaturan aman, Coba lagi; kolom hilang → bagian Kolom terbuka; tab diganti; draft kartu & Lanjutkan', { skip: !chromium, timeout: 240000 }, async () => {
  const x = siapkan(), { browser, page, errors } = await buka(x);
  try {
    const url = x.unit.url; x.unit.url = 'https://mati/'; await ubah(page); await page.waitForSelector('#uUlang'); assert.match(await isi(page), /Pengaturan lama tetap aman\. Kolom dan tab belum bisa diubah\./); await foto(page, '9-gagal');
    await page.click('#uBuka-kol'); assert.match(await isi(page), /Bagian ini bisa diubah sesudah koneksi berhasil/); await page.click('#uUbahKon'); await page.waitForSelector('#wUrl'); await page.click('#uBuka-kon'); x.unit.url = url; await page.click('#uUlang'); await siap(page);
    // judul bergeser satu baris: diikuti, bukan perubahan
    x.sh.data.unshift(['Laporan']); await ubah(page); await siap(page); assert.equal(await page.evaluate(() => S.wz.hdrRow), 2); assert.match(await page.textContent('#uKaki'), /Belum ada perubahan/); x.sh.data.shift();
    x.sh.data[0][2] = 'DETAIL BARU'; x.sh.data[0][6] = 'PELANGGAN X'; await ubah(page); await siap(page); assert.match(await page.textContent('[data-ukep="kol"]'), /Kolom DETAIL untuk UPDATE SI tidak ada lagi di tab ini\.[\s\S]*Tutup/); assert.match(await page.textContent('[data-ukep="kol"]'), /Pilih ulang/); assert.match(await page.textContent('#uKaki'), /Pilih ulang kolom UPDATE SI/); assert.match(await isi(page), /hanya dibaca tidak ada lagi: NAMA CUSTOMER/); await foto(page, '10-hilang');
    await page.selectOption('#uk-UPDATE_SI', 'KET'); assert.equal(await mati(page, '#uCek'), false); await page.evaluate(() => go('kontrak')); await tunggu(page, () => /Draft Ubah target tersimpan/.test((document.querySelector('.toast') || {}).textContent || ''));
    await page.evaluate(() => go('gsheet')); await page.waitForSelector('#kartuDraf .draf'); assert.match(await page.textContent('#kartuDraf'), /1 perubahan: kolom UPDATE SI\.\s*Disimpan hari ini/); assert.doesNotMatch(await page.textContent('#kartuDraf'), /langkah/); await foto(page, '11-draft');
    await page.click('[data-dlanjut]'); await siap(page); await page.click('#uBuka-kol'); if (await page.$('#uk-UPDATE_SI') === null) await page.click('#uBuka-kol'); assert.equal(await sel(page, '#uk-UPDATE_SI'), 'KET');
    // tab diganti → judul kolom dibaca ulang, isi di tab baru tidak ditimpa diam-diam
    await page.click('[data-ubalik]'); await page.click('#uBuka-tab'); await page.selectOption('#wTab', 'LAIN'); await siap(page); assert.match(await page.textContent('#uKaki'), /1 perubahan/); await page.click('#uCek'); await page.waitForSelector('#uSimpan'); assert.match(await isi(page), /Tab\s*DATA\s*→\s*LAIN/); await page.click('#uKembali');
    await page.click('input[value=TERBARU]'); await siap(page); assert.match(await page.textContent('[data-ukep="tab"]'), /pola MMM YYYY · sekarang NOV 2026/); await foto(page, '12-tab'); await page.click('input[value=FIXED]'); await siap(page); assert.equal(await sel(page, '#wTab'), 'DATA'); assert.match(await page.textContent('[data-ukep="kol"]'), /tidak ada lagi/);
    await page.waitForTimeout(800); assert.equal(x.g.props['DRAF_admin|' + x.id], undefined, 'kembali seperti semula = draft hilang');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('Baris & nilai: filter, terjemahan UIC; isi otomatis bukan perubahan; Buang perubahan', { skip: !chromium, timeout: 240000 }, async () => {
  const x = siapkan(), { browser, page, errors } = await buka(x);
  try {
    x.sh.pilihan(6, ['SO-FF', 'LAIN']);
    await ubah(page); await siap(page); await page.click('#uBuka-bar'); assert.equal(await sel(page, '#wzFKol'), 'UIC'); await page.fill('#wzFTeks', 'FF, LAIN'); await tunggu(page, () => /1 perubahan/.test(document.querySelector('#uKaki').textContent)); assert.match(await page.textContent('[data-ukep="bar"]'), /berisi FF, LAIN/); await foto(page, '13-baris');
    // mengetik lalu langsung klik Cek & simpan: klik pertama harus sampai
    await page.click('#uCek'); await page.waitForSelector('#uSimpan'); assert.match(await isi(page), /Baris FF\s*UIC berisi FF\s*→\s*UIC berisi FF, LAIN/); await page.click('#uKembali'); await page.click('#uBuang'); await tunggu(page, () => /Belum ada perubahan/.test(document.querySelector('#uKaki').textContent)); assert.equal(await sel(page, '#wzFTeks'), 'FF');
    await page.click('#uBuka-kol'); await page.selectOption('#uk-UIC', 'KET'); await page.click('#uBuka-bar'); await page.click('[data-wztj-on="UIC"]'); await tunggu(page, () => S.wz.pilihan.UIC && !S.wz.pilihan.UIC.muat); await foto(page, '14-nilai'); assert.equal(await page.evaluate(() => S.wz.nilai.UIC['SO-FF']), 'SO-FF'); assert.match(await page.textContent('#uKaki'), /2 perubahan/); await page.click('#uBuang'); await page.click('.modal .btn.danger'); await tunggu(page, () => /Belum ada perubahan/.test(document.querySelector('#uKaki').textContent));
    await page.click('#uBuka-kol'); await page.click('#uLain'); assert.equal(await sel(page, '#uk-PELANGGAN'), 'NAMA CUSTOMER'); await foto(page, '15-lain'); await page.click('#wInfoAdd'); await page.fill('#uil0', 'Ket'); await page.selectOption('#uih0', 'KET'); assert.match(await page.textContent('#uKaki'), /1 perubahan/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

for (const [w, tema] of [[390, 'light'], [390, 'dark'], [1280, 'dark']]) test(`tampilan tidak terpotong · ${w}px ${tema}`, { skip: !chromium, timeout: 180000 }, async () => {
  const x = siapkan(), { browser, page, errors } = await buka(x, { width: w, height: 844 });
  try {
    if (tema === 'dark') await page.evaluate(() => { S.theme = 'dark'; applyTheme(); });
    await ubah(page); await siap(page); for (const b of ['kon', 'tab', 'bar', 'kol']) { await page.click('#uBuka-' + b); await page.waitForTimeout(150); assert.ok(await lebar(page) <= 0, b); if (w === 390) await foto(page, `hp-${b}-${tema}`); }
    await page.click('#uLain'); assert.ok(await lebar(page) <= 0); await page.click('#uLain'); await page.selectOption('#uk-UPDATE_SI', 'UPDATE SI'); await page.click('#uCek'); await page.waitForSelector('#uSimpan'); assert.ok(await lebar(page) <= 0); await foto(page, `cek-${w}-${tema}`); await page.click('#uRinci'); await page.waitForSelector('.ghas'); assert.ok(await lebar(page) <= 0);
    const luar = await page.evaluate(() => [...document.querySelectorAll('.ubt *')].filter(e => e.offsetParent && !e.closest('.ghw,.tbl-wrap') && e.getBoundingClientRect().right > innerWidth + 1).length); assert.equal(luar, 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
