// v4.7.0 UI: CANCEL (keterangan di konfirmasi), Ikuti sheet = pindah unit, nomor diabaikan di Antrian ikut dicari + Kembalikan, estimasi durasi Cek/Update + indikator di halaman lain.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const BRIDGE = `<script>/* v5.7.0: tes memakai login mode kucing (form langsung tampil) kecuali diatur lain */try{localStorage.getItem('skm-login-mode')||localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const OUT = process.env.SKM_SHOT || '';
const URL = 'https://script.google.com/macros/s/AKfycbF4B3UI/exec';
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };

test('UI v4.7.0: CANCEL, Ikuti sheet → pindah unit, cari nomor diabaikan di Antrian, estimasi durasi Cek', { skip: !chromium, timeout: 150000 }, async () => {
  const unit = createUnit({ url: URL, secret: 'r', nama: 'Mansol', tabs: { Data: [['No SPK', 'UIC TSAT 21/11', 'UIC TSAT 30/11', 'UPDATE SI'],
    ['KL.0001/TSAT/2026', 'SO-FF', '', ''], ['KL.0002/TSAT/2026', 'SO-FF', '', ''], ['KL.0099/TSAT/2026', 'FF', '', '']] } });
  const g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  for (const no of ['KL.0001/TSAT/2026', 'KL.0002/TSAT/2026'])
    ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'K', PIC: 'omPik', UIC: 'SO-FF', Segment: 'ENS' }, buatBast: true } }));
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'TEL.1098.4432', JudulKontrak: 'M2M', PIC: 'omPik', UIC: 'SO-FF' }, buatBast: true } }));
  const id = ok(g.api(t, 'target.simpan', { target: { Nama: 'Mansol', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'Data', FilterJudul: 'UIC TSAT 21/11', FilterTeks: 'FF' },
    kolom: [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: 'UIC TSAT 30/11' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI' }], rahasia: 'r' })).id;
  ok(g.api(t, 'target.tes', { id })); ok(g.api(t, 'target.update', { id }));
  const a99 = ok(g.api(t, 'antrian.list')).baru.find(x => x.NoKontrak === 'KL.0099/TSAT/2026');
  ok(g.api(t, 'antrian.abaikan', { ids: [a99.AntrianID], alasan: 'baris total' }));
  unit.tab('Data').set(3, 2, 'BILLCO'); ok(g.api(t, 'target.cek', { id }));   // K-000002 pindah unit di sheet → notif
  let lambat = 0;
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1400, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await page.exposeFunction('__gas', async (k, a) => { const arg = JSON.parse(a); await new Promise(r => setTimeout(r, arg[1] === 'target.cek' ? lambat : 20)); return JSON.stringify(g.api(...arg)); });
    const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
    await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
    await page.goto('http://skm.test/'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 });
    // 1 · CANCEL: konfirmasi dengan keterangan wajib
    await page.click('[data-go="kontrak"]'); await page.waitForSelector('tr[data-k]');
    await page.click('tr[data-k="K-000001"] td:nth-child(2) .sub'); await page.waitForSelector('.drawer #dkend');
    await page.selectOption('#dkend', 'CANCEL'); await page.waitForSelector('.modal #kaKet');
    assert.match(await page.textContent('.modal'), /COMM-ENS/);
    await page.fill('.modal #kaKet', ''); await page.click('.modal .btn.pri'); await page.waitForSelector('.toast:has-text("Keterangan wajib")');
    await page.fill('.modal #kaKet', 'customer batal'); await page.click('.modal .btn.pri');
    await page.waitForFunction(() => !D.antre.length && KD.bool(kontrak('K-000001').k.Arsip), null, { timeout: 15000 });
    const k1 = g.tab('Kontrak').find(k => k.KontrakID === 'K-000001');
    assert.equal(k1.UIC, 'COMM-ENS'); assert.equal(k1.UpdateDetil, 'customer batal'); assert.match(k1.AlasanArsip, /CANCEL/);
    await page.waitForSelector('.drawer #dunarsip'); assert.match(await page.textContent('#dunarsip'), /Buka lagi/);
    await page.keyboard.press('Escape');
    // 1a · v4.7.2: CANCEL di kontrak tanpa Segment → pilih UIC di jendela konfirmasi
    await page.click('tr[data-k="K-000003"] td:nth-child(2) .sub'); await page.waitForSelector('.drawer #dkend');
    await page.selectOption('#dkend', 'CANCEL'); await page.waitForSelector('.modal #kaUic');
    await page.fill('.modal #kaKet', 'Cancel informasi PM'); await page.click('.modal .btn.pri'); await page.waitForSelector('.toast:has-text("Pilih UIC")');
    await page.selectOption('.modal #kaUic', 'COMM-GOS'); await page.click('.modal .btn.pri');
    await page.waitForFunction(() => !D.antre.length && KD.bool(kontrak('K-000003').k.Arsip), null, { timeout: 15000 });
    assert.equal(g.tab('Kontrak').find(k => k.KontrakID === 'K-000003').UIC, 'COMM-GOS');
    assert.equal(await page.$('.drawer #duic'), null, 'diarsipkan: UIC tidak bisa diubah'); assert.equal(await page.$('.drawer #dpic'), null, 'diarsipkan: PIC tidak tampil sebagai pilihan');
    await page.keyboard.press('Escape');
    // 1c · v4.7.2: centang kontrak diarsipkan → hanya Kembalikan ke aktif
    await page.click('[data-kst="ARSIP"]'); await page.waitForSelector('.rowchk[data-id="K-000003"]');
    await page.click('.rowchk[data-id="K-000003"]'); await page.waitForSelector('#bulkRestore');
    assert.equal(await page.$('#bulkPic'), null); assert.equal(await page.$('#bulkUic'), null);
    await page.click('#bulkRestore'); await page.waitForSelector('.modal #mRs'); await page.click('.modal .btn.pri');
    await page.waitForFunction(() => !D.antre.length && !KD.bool(kontrak('K-000003').k.Arsip), null, { timeout: 15000 });
    assert.equal(g.tab('Kontrak').find(k => k.KontrakID === 'K-000003').UIC, 'SO-FF');
    await page.click('[data-kst="OPEN"]');
    // 1b · v4.7.1: Pengaturan › Kendala: tanda dipakai, peringatan saat dinonaktifkan, lompat ke Kontrak tersaring
    await page.evaluate(() => { go('pengaturan'); S.set.tab = 'kendala'; S.set.draft = null; rerenderSet(); });
    await page.waitForSelector('[data-kpakai="CANCEL"]');
    assert.match(await page.textContent('[data-kpakai="CANCEL"]'), /Masih dipakai · 1/);
    assert.match(await page.textContent('#content thead'), /Dipakai kontrak/);
    const iC = await page.evaluate(() => S.set.draft.findIndex(x => x.Kode === 'CANCEL'));
    await page.click(`[data-aktif="${iC}"]`); await page.waitForSelector('.modal:has-text("masih dipakai")');
    assert.match(await page.textContent('.modal'), /KL\.0001\/TSAT\/2026/);
    if (OUT) { await page.waitForTimeout(300); await page.screenshot({ path: OUT + 'f4b3-nonaktif.png' }); }
    await page.click('.modal .btn:has-text("Lihat di menu Kontrak")');
    await page.waitForSelector('tr[data-k="K-000001"]');
    assert.equal(await page.inputValue('#kfkend'), 'CANCEL'); assert.equal(await page.$$eval('tr[data-k]', r => r.length), 1);
    await page.click('#kreset'); await page.waitForFunction(() => !S.kf.kend);
    // 2 · Ikuti sheet dari lonceng → pindah unit (diarsipkan, bisa dibuka lagi)
    await page.click('#bellBtn'); await page.waitForSelector('[data-nact$="|IKUTI"]'); await page.click('[data-nact$="|IKUTI"]');
    await page.waitForSelector('.modal #niU'); assert.match(await page.textContent('.modal'), /Pindah unit/);
    await page.selectOption('.modal #niU', 'BILLCO'); await page.fill('.modal #niKet', 'dikonfirmasi PIC Mansol'); await page.click('.modal .btn.pri');
    await page.waitForFunction(() => !D.antre.length && KD.bool(kontrak('K-000002').k.Arsip), null, { timeout: 15000 });
    const k2 = g.tab('Kontrak').find(k => k.KontrakID === 'K-000002');
    assert.equal(k2.JenisArsip, 'PINDAH'); assert.equal(k2.UIC, 'BILLCO');
    // 3 · cari nomor yang diabaikan di Antrian → Kembalikan ke Antrian
    await page.evaluate(() => go('kontrak')); await page.waitForSelector('#kq');
    await page.fill('#kq', '0099'); await page.waitForSelector('[data-arsantr]', { timeout: 15000 });
    assert.match(await page.textContent('#arsipSlot'), /baris total/);
    if (OUT) { await page.waitForTimeout(300); await page.screenshot({ path: OUT + 'f4b3-cari-antrian.png' }); }
    await page.click('[data-arsantr]'); await page.waitForSelector('.modal #abKet'); await page.fill('.modal #abKet', 'UIC kembali FF'); await page.click('.modal .btn.pri');
    await page.waitForSelector('.toast:has-text("kembali ke Antrean")');
    assert.equal(g.tab('Antrian').find(a => a.AntrianID === a99.AntrianID).Status, 'BARU');
    // 4 · estimasi durasi saat Cek berjalan + indikator di halaman lain
    lambat = 4000;
    await page.evaluate(() => go('gsheet')); await page.waitForSelector('[data-gcek]');
    await page.click(`[data-gcek="${id}"]`);
    await page.waitForFunction(i => { const el = document.querySelector(`[data-gest="${i}"]`); return el && /lagi/.test(el.textContent); }, id, { timeout: 5000 });
    assert.match(await page.textContent(`[data-gest="${id}"]`), /±\d+ dtk lagi · selesai ±\d\d:\d\d/);
    if (OUT) await page.screenshot({ path: OUT + 'f4b3-estimasi.png' });
    await page.evaluate(() => go('kontrak')); await page.waitForSelector('#bgJob', { timeout: 3000 });
    assert.match(await page.textContent('#bgJob'), /Mengecek Mansol · ±\d+ dtk lagi/);
    if (OUT) await page.screenshot({ path: OUT + 'f4b3-latar.png' });
    await page.waitForSelector('#bgJob', { state: 'detached', timeout: 15000 });
    const dur = await page.evaluate(() => JSON.parse(localStorage.getItem('skm-dur')));
    assert.ok(dur[id].cek >= 3500, 'durasi Cek disimpan untuk perkiraan berikutnya');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
