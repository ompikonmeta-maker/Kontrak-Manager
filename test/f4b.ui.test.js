// F4b UI: lonceng (badge, daftar, aksi), tab Sheet unit, Perlu Perhatian dari sheet, sinkron otomatis & kolom filter di halaman Google Sheet, label MASTER.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const BRIDGE = `<script>/* v5.7.0: tes memakai login mode kucing (form langsung tampil) kecuali diatur lain */try{localStorage.getItem('skm-login-mode')||localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const OUT = process.env.SKM_SHOT || '';
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
const URL = 'https://script.google.com/macros/s/AKfycbMANSOL/exec';
function siapkan() {
  const unit = createUnit({ url: URL, secret: 'r', nama: 'Mansol', tabs: { 'Data Mansol': [['No SPK', 'UIC TSAT 21/11', 'UIC TSAT 30/11', 'UPDATE SI', 'Nilai', 'SO'],
    ['KL.0001/TSAT/2026', 'SO-FF', '', '', 'Rp 412.500.000', ''], ['KL.0002/TSAT/2026', 'FF', '', '', '100000000', '4100012345'], ['KL.0003/TSAT/2026', 'SO-FF', '', '', '', '']] } });
  const g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  ok(g.api(t, 'users.simpan', { baru: true, username: 'edo', nama: 'Edo', alias: 'Edo', role: 'STAFF', password: { mode: 'ketik', nilai: 'Sementara2026' } }));
  const te = g.api(null, 'login', { username: 'edo', password: 'Sementara2026' }).data.token; ok(g.api(te, 'gantiPassword', { baru: 'RahasiaEdo2026' }));
  for (const [no, nilai, pic] of [['KL.0001/TSAT/2026', '412500000', 'omPik'], ['KL.0002/TSAT/2026', '100000000', 'omPik'], ['KL.0003/TSAT/2026', '', 'Edo']])
    ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'K', UIC: 'SO-FF', PIC: pic, NilaiKontrak: nilai } } }));
  const kol = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: 'UIC TSAT 30/11' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI' },
    { Field: 'NILAI', Arah: 'BACA', JudulHeader: 'Nilai' }, { Field: 'NO_ORDER', Arah: 'BACA', JudulHeader: 'SO' }];
  const id = ok(g.api(t, 'target.simpan', { target: { Nama: 'Mansol', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'Data Mansol', FilterJudul: 'UIC TSAT 21/11', FilterTeks: 'FF' }, kolom: kol, rahasia: 'r' })).id;
  ok(g.api(t, 'target.tes', { id }));
  unit.ctx.skmPasang();
  ok(g.api(t, 'target.update', { id }));
  // kejadian: edit manual di sheet, data kontrak berubah, kontrak dipindah unit
  unit.edit('Data Mansol', 2, 4, 'BAST DONE', 'staf.mansol@contoh.co.id');
  unit.tab('Data Mansol').set(2, 5, 'Rp 415.000.000');
  unit.edit('Data Mansol', 3, 3, 'COMM-ENS', '');
  ok(g.api(t, 'target.cek', { id }));
  return { g, t, unit, id };
}
async function buka(g, user, pw, vp) {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: vp || { width: 1400, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => { await new Promise(r => setTimeout(r, 20)); return JSON.stringify(g.api(...JSON.parse(a))); });
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  try {
    await page.goto('http://skm.test/'); await page.fill('#lu', user); await page.fill('#lp', pw); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 });
  } catch (e) { await browser.close(); throw e; }
  return { browser, page, errors };
}

test('UI F4b: lonceng → aksi; tab Sheet unit; Perlu Perhatian dari sheet; sinkron otomatis & kolom filter; label MASTER', { skip: !chromium, timeout: 180000 }, async () => {
  const { g } = siapkan();
  const { browser, page, errors } = await buka(g, 'admin', 'Rahasia2026');
  try {
    // lonceng: badge & daftar
    await page.waitForFunction(() => { const c = document.querySelector('#bellBtn .bcnt'); return c && !c.hidden; });
    const n = +(await page.$eval('#bellBtn .bcnt', e => e.textContent));
    assert.ok(n >= 3, 'ada notif baru: ' + n);
    await page.click('#bellBtn'); await page.waitForSelector('#notifPanel.open .notif-i');
    const judul = await page.$$eval('#notifPanel .notif-i b', e => e.map(x => x.textContent));
    assert.ok(judul.some(j => /UPDATE SI diubah di luar SKM/.test(j)), judul.join('|'));
    assert.ok(judul.some(j => /dipindah ke unit lain/.test(j)));
    assert.ok(await page.$eval('#notifPanel', e => /staf\.mansol@contoh\.co\.id/.test(e.textContent)), 'pelaku tampil');
    if (OUT) await page.screenshot({ path: OUT + 'f4b-lonceng.png' });
    // aksi Tetap FF dari lonceng
    await page.click('#notifPanel [data-nact$="|TETAP_FF"]');
    await page.waitForFunction(() => !document.querySelector('#notifPanel [data-nact$="|TETAP_FF"]'));
    assert.equal(g.tab('Notifikasi').filter(x => x.Jenis === 'PINDAH_UIC' && x.Selesai === 'PUTUS:TETAP_FF').length, 1);
    // klik notif edit di luar → detail kontrak tab Sheet unit
    await page.click('#notifPanel .notif-i:has-text("diubah di luar") b');
    await page.waitForSelector('#sheet-root [data-dtab="sheet"].on');
    await page.waitForSelector('#sheet-root #dbody table');
    const teks = await page.$eval('#sheet-root #dbody', e => e.textContent);
    assert.match(teks, /Posisi di sheet unit/); assert.match(teks, /diubah di luar/); assert.match(teks, /Data kontrak dari sheet/); assert.match(teks, /Rp 415\.000\.000/);
    assert.ok(await page.$('#sheet-root #sKirim'), 'tombol Kirim ke sheet sekarang');
    if (OUT) { await page.waitForTimeout(900); await page.screenshot({ path: OUT + 'f4b-sheetunit.png' }); }
    // Salin ke SKM dari tab Sheet unit
    await page.click('#sheet-root [data-ssalin^="NILAI|N"]');
    await page.waitForFunction(() => !D.antre.length, null, { timeout: 15000 });
    assert.equal(g.tab('Kontrak').find(k => k.KontrakID === 'K-000001').NilaiKontrak, '415000000');
    // Kirim ke sheet sekarang
    await page.click('#sheet-root #sKirim'); await page.waitForSelector('.toast:has-text("Kirim ke sheet")');
    await page.keyboard.press('Escape');
    // Perlu Perhatian: bisa dilengkapi dari sheet (SO/MI K-000002)
    await page.evaluate(() => go('perhatian'));
    await page.waitForSelector('#content [data-pdl]');
    assert.match(await page.$eval('#content', e => e.textContent), /Bisa dilengkapi dari sheet/);
    if (OUT) { await page.waitForTimeout(600); await page.screenshot({ path: OUT + 'f4b-perhatian.png', fullPage: true }); }
    // v5.4.1: tidak ada yang tercentang dulu; tombol mati sampai ada yang dicentang; isi tampil "kosong → nilai"
    assert.equal(await page.$eval('#pdlSalin', b => b.disabled), true);
    assert.match(await page.$eval('#content', e => e.textContent), /kosong → 4100012345 \(dari sheet\)/);
    await page.check('#pdlAll'); assert.match(await page.textContent('#pdlSalin'), /Salin ke SKM \(\d+ dicentang\)/);
    await page.click('#pdlSalin');
    await page.waitForFunction(() => !D.antre.length, null, { timeout: 15000 });
    assert.ok(g.tab('OrderInternal').some(o => o.KontrakID === 'K-000002' && o.NoOrder === '4100012345'));
    // halaman Google Sheet: sinkron otomatis, mode & kolom filter
    await page.evaluate(() => go('gsheet')); await page.waitForSelector('#content [data-gmode]');
    assert.match(await page.$eval('#content', e => e.textContent), /Sinkron otomatis/);
    assert.equal(await page.$eval('[data-gmode="T01"]', e => e.value), 'CEK');
    if (OUT) { await page.waitForTimeout(900); await page.screenshot({ path: OUT + 'f4b-gsheet.png' }); }
    await page.selectOption('[data-gmode="T01"]', 'UPDATE'); await page.waitForSelector('.toast:has-text("Otomatis: menulis ke sheet")');
    assert.equal(g.tab('Target')[0].Otomatis, 'UPDATE');
    await page.selectOption('[data-gfilter="T01"]', 'UIC TSAT 30/11');
    await page.waitForSelector('.modal:has-text("Simpan kolom filter FF?")');
    await page.click('.modal .btn.pri'); await page.waitForSelector('.toast:has-text("Kolom filter FF")');
    assert.equal(g.tab('Target')[0].FilterJudul, 'UIC TSAT 30/11');
    await page.click('#otoJalan'); await page.waitForSelector('.toast:has-text("Putaran selesai")', { timeout: 20000 });
    // label MASTER; v5.7.3: kotak akun = role · alias
    assert.match(await page.$eval('#meBtn', e => e.textContent), /ADMIN · omPik/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('UI F4b: STAFF tampil MASTER; lonceng hanya notif miliknya; tampilan HP', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = siapkan();
  const { browser, page, errors } = await buka(g, 'edo', 'RahasiaEdo2026', { width: 390, height: 844 });
  try {
    assert.match(await page.$eval('#meBtn', e => e.textContent), /MASTER · Edo/);
    await page.click('#bellBtn'); await page.waitForSelector('#notifPanel.open');
    await page.waitForFunction(() => S.notif && S.notif.list);
    const semua = await page.evaluate(() => S.notif.list.map(n => n.Untuk));
    assert.ok(semua.every(u => u === 'edo'));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 392));
    if (OUT) await page.screenshot({ path: OUT + 'f4b-hp.png' });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
