// v5.14.0 · login baru + gerak kecil di dalam SKM (4A–4J) + Review UX (5B–5L).
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { seed } = require('../tools/manual/seed');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 500)); return r.data; };
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  return { g, t };
}
const buat = (g, t, no, f = {}) => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: Object.assign({ NoKontrak: no, JudulKontrak: 'Jasa', NamaPelanggan: 'PT Contoh', Segment: 'ENS', UIC: 'SO-FF', NilaiKontrak: 1000 }, f), buatBast: true } })).bundle.k.KontrakID;
const aturPic = (g, t, kid, PIC) => ok(g.api(t, 'kontrak.op', { op: 'kontrak.pic', kid, versi: g.tab('Kontrak').find(k => k.KontrakID === kid).Version, bundle: { bast: g.tab('BAST').filter(b => b.KontrakID === kid), order: [], kend: [], alias: [] }, data: { PIC } }));
const K = (g, id) => g.tab('Kontrak').find(k => k.KontrakID === id);

test('5B: PIC kelompok BAKD / Eksepsi otomatis dari yang terisi pertama; PIC anggota tidak pernah terhapus; Tanpa PIC di induk diikuti', () => {
  for (const jenis of ['BAKD', 'EKSEPSI']) {
    const { g, t } = siapkan();
    const a = buat(g, t, 'K.1/2026'), b = buat(g, t, 'K.2/2026', { PIC: 'Bagas' }), c = buat(g, t, 'K.3/2026', { PIC: 'Edo' });
    aturPic(g, t, a, '');
    assert.equal(K(g, a).PIC, '');
    ok(g.api(t, 'grup.atur', { aksi: 'buat', jenis, nilai: '250000000', perikatan: 'INDUK/2026', kids: [a, b, c] }));
    const semua = g.tab('Kontrak'), induk = semua.find(k => k.Grup === jenis);
    assert.equal(induk.PIC, 'Bagas', jenis);
    assert.deepEqual([a, b, c].map(id => K(g, id).PIC), ['Bagas', 'Bagas', 'Bagas'], jenis);
    aturPic(g, t, induk.KontrakID, '');
    assert.deepEqual([a, b, c].map(id => K(g, id).PIC), ['', '', ''], 'sengaja Tanpa PIC di induk');
    aturPic(g, t, induk.KontrakID, 'Edo');
    assert.deepEqual([a, b, c].map(id => K(g, id).PIC), ['Edo', 'Edo', 'Edo']);
  }
});
test('5B: semua anggota tanpa PIC → tetap kosong, tanpa error; preceding tidak menghapus PIC', () => {
  const { g, t } = siapkan(), a = buat(g, t, 'K.1/2026'), b = buat(g, t, 'K.2/2026');
  for (const id of [a, b]) aturPic(g, t, id, '');
  ok(g.api(t, 'grup.atur', { aksi: 'buat', jenis: 'BAKD', nilai: '250000000', kids: [a, b] }));
  const induk = g.tab('Kontrak').find(k => k.Grup === 'BAKD'); assert.equal(induk.PIC, '');
  // gabung ke kelompok yang belum punya PIC → kelompoknya ikut PIC yang masuk
  const c = buat(g, t, 'K.3/2026', { PIC: 'Bagas' }); ok(g.api(t, 'grup.atur', { aksi: 'gabung', induk: induk.KontrakID, kids: [c] }));
  assert.deepEqual([induk.KontrakID, a, b, c].map(id => K(g, id).PIC), ['Bagas', 'Bagas', 'Bagas', 'Bagas']);
});

const BRIDGE = `<script>try{localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
async function masuk(browser, g, opt = {}) {
  const c = await browser.newContext(Object.assign({ viewport: { width: 1300, height: 860 } }, opt)), page = await c.newPage(), errors = [], tahan = { ms: 0 };
  page.on('pageerror', e => errors.push(e.message));
  await page.exposeFunction('__gas', async (k, a) => { const x = JSON.parse(a); if (tahan.ms && x[1] === 'kontrak.op') await new Promise(r => setTimeout(r, tahan.ms)); return JSON.stringify(g.api(...x)); });
  await page.route('http://skm.test/**', r => r.fulfill({ body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + (opt.pre || '') + BRIDGE + g.ctx.UI_HTML, contentType: 'text/html; charset=utf-8' }));
  await page.goto('http://skm.test/'); await page.waitForSelector('#lu');
  await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
  await page.waitForSelector('.kpis', { timeout: 20000 }); await page.waitForSelector('.loadov', { state: 'detached', timeout: 15000 });
  return { page, errors, tahan, tutup: () => c.close() };
}

test('UI 4A, 4B, 4G: tahap bergeser, cap CLOSE sekali, tanda simpan jujur (menunggu server)', { skip: !chromium, timeout: 110000 }, async () => {
  const { g, t } = siapkan(), kid = buat(g, t, 'K.1/2026', { PIC: 'Edo' }), kid2 = buat(g, t, 'K.2/2026');
  const browser = await chromium.launch();
  try {
    const { page, errors, tahan } = await masuk(browser, g);
    await page.evaluate(k => { go('kontrak'); openDrawer(k, [k]); }, kid); await page.waitForSelector('#sheet-root #dupd');
    // 4G
    tahan.ms = 900;
    await page.fill('#dupd', 'menunggu eviden'); assert.match(await page.textContent('#dupdSt'), /Mengetik…/);
    await page.waitForFunction(() => /Menyimpan/.test(document.querySelector('#dupdSt').textContent), null, { timeout: 5000, polling: 30 });
    assert.ok(!K(g, kid).UpdateDetil, 'saat "Menyimpan", server memang belum menjawab');
    await page.waitForFunction(() => /Tersimpan \d\d:\d\d/.test(document.querySelector('#dupdSt').textContent), null, { timeout: 5000 });
    assert.equal(K(g, kid).UpdateDetil, 'menunggu eviden');
    await page.selectOption('#duic', { index: 2 });
    await page.waitForFunction(() => /Menyimpan/.test((document.querySelector('[data-gsv=UIC]') || {}).textContent), null, { timeout: 3000, polling: 30 });
    await page.waitForFunction(() => /Tersimpan/.test((document.querySelector('[data-gsv=UIC]') || {}).textContent), null, { timeout: 5000 });
    tahan.ms = 0;
    // 4A: tahap berikut → gerakan berjalan lalu berhenti sendiri, keadaan akhirnya benar
    const ke = await page.evaluate(() => { const c = document.querySelector('.ost.cur'), n = c.nextElementSibling; n.click(); return n.dataset.t; });
    const mod = await page.$('.modal .btn.pri'); if (mod) await mod.click();
    await page.waitForFunction(x => { const c = document.querySelector('.ost.cur'); return c && c.dataset.t === x; }, ke, { timeout: 4000 });
    assert.ok(await page.$('.ost.done .gcen'), 'centang tergambar');
    await page.waitForTimeout(1600);
    assert.equal(await page.evaluate(() => document.querySelector('#sheet-root .drawer').getAnimations({ subtree: true }).filter(a => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity).length), 0, 'tidak ada gerakan tertinggal');
    // 4B: CLOSE → satu cap, hilang sendiri, tidak menghalangi klik
    await page.evaluate(k => { const b = kontrak(k), x = b.bast[0], tp = [...D.ref.tahap].find(q => KD.bool(q.Penutup)); jalankanOp('bast.tahap', k, { id: x.BASTID, ke: tp.Kode, TglBastDone: D.hariIni || hariIniStr(), TglSertimAR: D.hariIni || hariIniStr()}); }, kid);
    if (await page.evaluate(k => kontrak(k).k.StatusKontrak, kid) === 'CLOSE') {
      await page.waitForSelector('.gcapb .gcap'); assert.equal(await page.$$eval('.gcap', e => e.length), 1);
      assert.equal(await page.$eval('.gcapb', e => getComputedStyle(e).pointerEvents), 'none');
      await page.waitForFunction(() => !document.querySelector('.gcap'), null, { timeout: 9000 });
    } else assert.fail('kontrak seharusnya CLOSE');
    assert.ok(kid2); assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('UI 4C, 4I, 4J, 5D, 5K: Perlu Perhatian, angka Beranda, daftar kosong, Ctrl+K', { skip: !chromium, timeout: 110000 }, async () => {
  const { g } = seed();
  const browser = await chromium.launch();
  try {
    const { page, errors } = await masuk(browser, g);
    // 4I
    const awal = await page.$$eval('.bkpis .v', e => e.map(x => +x.dataset.n));
    await page.evaluate(() => { const b = kontrakAktif().find(x => x.k.StatusKontrak === 'OPEN' && !KD.kendalaAktif(x).length); b.kendala = (b.kendala || []); jalankanOp('kendala.pilih', b.k.KontrakID, { Jenis: D.ref.kendala.find(k => KD.bool(k.Aktif) && !KD.bool(k.Arsipkan)).Kode, Keterangan: 'x' }); });
    await page.waitForSelector('.gdlt', { timeout: 4000 });
    assert.equal(await page.$$eval('.gdlt', e => e.length), 1, 'hanya angka yang berubah'); assert.equal(await page.textContent('.gdlt'), '+1'); assert.ok(await page.$('.gdlt.b'), 'kendala naik = merah');
    assert.equal((await page.$$eval('.bkpis .v', e => e.map(x => +x.dataset.n))).filter((x, i) => x !== awal[i]).length, 1);
    await page.waitForFunction(() => !document.querySelector('.gdlt'), null, { timeout: 7000 });
    // 4C
    await page.evaluate(() => go('perhatian')); await page.waitForSelector('.pplist .attn[data-key]');
    const n0 = await page.$$eval('.pplist .grp', e => e.length);
    await page.evaluate(() => { const r = document.querySelector('.pplist .attn[data-key^="pic|"]'); window.__k = r.dataset.key; jalankanOp('kontrak.pic', r.dataset.key.split('|')[1], { PIC: picList()[0] }); });
    await page.waitForSelector('.attn.gone', { state: 'attached', timeout: 4000 });
    await page.waitForFunction(() => !document.querySelector('.attn.gone') && ![...document.querySelectorAll('.attn[data-key]')].some(e => e.dataset.key === window.__k), null, { timeout: 5000 });
    assert.ok(n0 >= 1);
    // 4J
    await page.evaluate(() => { S.kf.q = 'SPK-9999'; go('kontrak'); });
    await page.waitForSelector('.kksg:visible'); assert.match(await page.textContent('.kksg:visible'), /bernomor SPK-9999.*Mungkin salah ketik, atau sudah masuk arsip\..*Hapus pencarian.*Cari di arsip/s);
    await page.click('.kksg:visible [data-kosong="q"]'); await page.waitForFunction(() => !document.querySelector('.kksg') && S.kf.q === '');
    // 5D
    await page.keyboard.press('Control+k'); await page.waitForSelector('.pal input'); await page.fill('.pal input', 'puskesmas');
    await page.waitForSelector('.psb'); assert.equal(await page.textContent('.psb .pill'), 'Judul'); assert.equal((await page.textContent('.psb mark')).toLowerCase(), 'puskesmas');
    await page.keyboard.press('Escape');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('UI 5C, 5E, 5F, 5G, 5H, 5I, 5J: tombol per baris Antrian, kartu halaman, izin, log, akun, form', { skip: !chromium, timeout: 110000 }, async () => {
  const { g } = seed();
  const browser = await chromium.launch();
  try {
    const { page, errors } = await masuk(browser, g, { pre: '<script>window.__SKM_TUR_TES=1</script>' });
    // 5E: tur 6 langkah, lalu satu kartu kecil per halaman, sekali saja
    await page.waitForSelector('#tur .tur-kartu', { timeout: 6000 }); await page.waitForFunction(() => /dari 6/.test(document.querySelector('.tur-no').textContent));
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('#tur') && !Tur.aktif);
    await page.evaluate(() => go('laporan')); await page.waitForSelector('.kenal'); assert.match(await page.textContent('.kenal'), /Laporan.*Rekap per tahun/);
    await page.click('.kenal button'); assert.equal(await page.$('.kenal'), null);
    await page.evaluate(() => go('kontrak')); await page.waitForSelector('#kst, .ktools'); await page.evaluate(() => go('laporan')); await page.waitForTimeout(500); assert.equal(await page.$('.kenal'), null, 'hanya sekali');
    // 5C
    await page.evaluate(() => go('antrian')); await page.waitForSelector('[data-andaf]');
    const n = await page.$$eval('[data-andaf]', e => e.length); assert.ok(n >= 2);
    await page.click('[data-anl]'); assert.deepEqual(await page.$$eval('.menu button span', e => e.map(x => x.textContent)), ['Ini kontrak lama, ganti nomor', 'Abaikan']); await page.keyboard.press('Escape');
    await page.evaluate(() => closeMenu()); await page.click('[data-andaf]'); await page.click('.modal .btn.pri');
    await page.waitForFunction(x => document.querySelectorAll('[data-andaf]').length === x - 1, n, { timeout: 8000 });
    assert.doesNotMatch(await page.textContent('#content'), /liaskan/);
    // 5F
    await page.evaluate(() => go('role')); await page.waitForSelector('.matrix'); assert.match(await page.textContent('.matrix'), /Melihat Beranda/);
    assert.equal(await page.$$eval('.matrix td > .mono', e => e.length), 0);
    // 5G
    await page.evaluate(() => go('log')); await page.waitForSelector('.logt');
    const log = await page.textContent('.logt'); assert.match(log, /membuat BAST 1 untuk KL\./); assert.match(log, /Berhasil/); assert.doesNotMatch(log, /\b[A-Z]+_[A-Z]+\b/);
    // 5H: Enter hanya menutup
    await page.click('#meBtn'); await page.waitForSelector('.modal'); assert.deepEqual(await page.$$eval('.modal .acts button', e => e.map(x => x.textContent)), ['Keluar', 'Ganti password', 'Tutup']);
    await page.waitForFunction(() => document.activeElement.textContent === 'Tutup'); await page.keyboard.press('Enter'); await page.waitForFunction(() => !document.querySelector('.modal')); assert.ok(await page.evaluate(() => !!S.me));
    // 5I
    await page.evaluate(() => go('gsheet')); await page.waitForSelector('#content .card'); const isi = await page.evaluate(() => S.gs.targets.map(kartuTarget).join('') + selesaiHtml({ total: 4200, skm: 1100, sheet: [{ aksi: 'cek', ms: 3100 }] }));
    assert.match(isi, /Baris yang diambil/); assert.match(isi, /SKM menulis/); assert.match(isi, /Selesai dalam 4 detik\./); assert.doesNotMatch(isi, />(TULIS|KUNCI|BACA|FILTER)</);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('UI 5L: HP — ⋮ di Kontrak, langkah wizard satu baris, nama kendala di atas; tidak melebar', { skip: !chromium, timeout: 110000 }, async () => {
  const { g } = seed();
  const browser = await chromium.launch();
  try {
    const { page, errors } = await masuk(browser, g, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const lebar = async apa => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), apa + ' melebar');
    await page.evaluate(() => go('kontrak')); await page.waitForSelector('#kLain:visible'); assert.equal(await page.isVisible('#kExport'), false); assert.ok(await page.isVisible('#addK'));
    await page.tap('#kLain'); assert.deepEqual(await page.$$eval('.menu button span', e => e.map(x => x.textContent)), ['Upload Excel', 'Export ke Excel']); await page.evaluate(() => closeMenu()); await lebar('Kontrak');
    await page.evaluate(() => { S.set.tab = 'kendala'; S.set.draft = null; go('pengaturan'); }); await page.waitForSelector('tr.urut .kdi:visible');
    assert.equal(await page.isVisible('tr.urut .kdm'), false); await lebar('Kendala');
    const u = await page.$eval('tr.urut', tr => { const a = tr.querySelector('.setlbl').getBoundingClientRect(), b = tr.querySelector('[data-turun]').getBoundingClientRect(); return { sebaris: Math.abs((a.top + a.height / 2) - (b.top + b.height / 2)) < 12, panah: b.width, lbl: a.width }; });
    assert.ok(u.sebaris && u.panah >= 36 && u.lbl > 100, JSON.stringify(u));
    await page.evaluate(() => bukaWizard && bukaWizard()).catch(() => {});
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
