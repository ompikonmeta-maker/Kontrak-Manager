// v5.22.0 · Ganti kontrak di layar: dua centang di form Ubah kontrak, pita dua arah di detail, pencarian nomor awal, jendela Antrean, 390 px.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const BRIDGE = `<script>try{localStorage.getItem('skm-login-mode')||localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 500)); return r.data; };
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  for (const no of ['KL.011/2026', 'KL.022/2026', 'KL.033/2026', 'KL.050/2026'])
    ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'Judul ' + no, NamaPelanggan: 'Samudra Contoh', EndCustomer: 'Samudra Contoh', UIC: 'SO-FF', PIC: 'omPik', NilaiKontrak: '100000000' } } }));
  const now = g.ctx.Repo.sekarang(); g.ctx.Repo.tambah('Antrian', { AntrianID: 'A-0001', NoKontrakNorm: g.ctx.KD.normKey('KL.077/2026'), NoKontrak: 'KL.077/2026', Status: 'BARU', DitemukanPada: now });
  return { g, t };
}
const KN = (g, no) => g.tab('Kontrak').find(x => x.NoKontrak === no);
async function buka(g, lebar) {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: lebar || 1400, height: 900 } }), errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => { await new Promise(r => setTimeout(r, 10)); return JSON.stringify(g.api(...JSON.parse(a))); });
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  try {
    await page.goto('http://skm.test/'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 }); await page.waitForSelector('.loadov', { state: 'detached', timeout: 15000 }).catch(() => {});
  } catch (e) { await browser.close(); throw e; }
  return { browser, page, errors };
}
const foto = (page, n) => process.env.FOTO ? page.screenshot({ path: `${process.env.FOTO}-${n}.png` }) : null;
const form = async (page, kid) => { await page.evaluate(k => { openKontrakForm(kontrak(k)); }, kid); await page.waitForSelector('#fAdd'); };

test('form Ubah: centang muncul setelah nomor diisi, hanya satu aktif, pesan salah dekat kotaknya; Ganti kontrak → detail & pencarian dua arah', { skip: !chromium, timeout: 180000 }, async () => {
  const { g } = siapkan(), a = KN(g, 'KL.011/2026').KontrakID, { browser, page, errors } = await buka(g);
  try {
    await page.evaluate(() => go('kontrak')); await page.waitForSelector(`tr[data-k="${a}"]`); await form(page, a);
    const tampil = () => page.$eval('#fJnBox', e => !e.hidden), salah = () => page.textContent('#fErrDekat'), simpan = () => page.click('#kfSave');
    assert.equal(await tampil(), false); await page.fill('#fAdd', 'KL.099/2026'); assert.equal(await tampil(), true);
    await simpan(); assert.match(await salah(), /Pilih dulu: Ganti kontrak atau Adendum kontrak/);
    await page.check('#fJnGANTI'); assert.match(await page.textContent('#fJnKet'), /dibuat baru/); await page.check('#fJnADENDUM'); assert.equal(await page.isChecked('#fJnGANTI'), false); assert.match(await page.textContent('#fJnKet'), /adendum ke-1/);
    await page.fill('#fAdd', 'KL.011/2026'); await simpan(); assert.match(await salah(), /Nomor baru sama dengan nomor sekarang/); assert.equal(await page.isChecked('#fJnADENDUM'), true, 'pilihan tidak hilang');
    await page.check('#fJnGANTI'); await page.fill('#fAdd', 'KL.050/2026'); assert.match(await page.textContent('#fJnKet'), /sudah ada di SKM.*tidak ditimpa/);
    await page.fill('#fAdd', 'KL.099/2026'); await page.fill('#fJudul', 'Judul lain'); await simpan(); assert.match(await salah(), /isian lain yang juga berubah/); await page.fill('#fJudul', 'Judul KL.011/2026');
    await page.$eval('#fAdd', e => e.scrollIntoView({ block: 'center' })); await foto(page, 'form'); await simpan(); await page.waitForSelector('#dMenggantikan', { timeout: 8000 });
    const n = KN(g, 'KL.099/2026').KontrakID; assert.equal(await page.evaluate(() => S.drawer), n); await foto(page, 'baru');
    assert.match(await page.textContent('#dMenggantikan'), /Menggantikan kontrak KL\.011\/2026 \(cancel\)/);
    await page.click('#dMenggantikan [data-bukak]'); await page.waitForSelector('#dGanti'); assert.match(await page.textContent('#dGanti'), /Cancel\. Diganti dengan kontrak KL\.099\/2026/); assert.match(await page.textContent('#dpushSI'), /^Kontrak pengganti KL\.099\/2026 tahap /); if (process.env.FOTO) await page.waitForTimeout(700); await foto(page, 'awal');
    await page.click('[data-dtab="riwayat"]'); await page.waitForFunction(() => /mengganti kontrak ini dengan KL\.099\/2026/.test(document.getElementById('dbody').textContent), null, { timeout: 8000 });
    await page.click('#dGanti [data-bukak]'); await page.waitForSelector('#dMenggantikan'); await page.evaluate(() => closeDrawer(true));
    // cari nomor awal → keduanya
    await page.evaluate(() => { S.kf.st = 'OPEN'; S.kf.q = 'KL.011'; rerenderKontrak(); }); await page.waitForSelector(`tr[data-k="${n}"]`); assert.match(await page.textContent(`tr[data-k="${n}"]`), /Menggantikan KL\.011/); assert.ok(await page.$(`.arsres tr[data-k="${a}"]`)); await foto(page, 'cari');
    // dibuka lagi → kaitan lepas
    await page.evaluate(k => openDrawer(k), a); await page.click('#dunarsip'); await page.waitForSelector('#mUa'); assert.match(await page.textContent('#overlay-root .modal'), /Kaitan ke kontrak pengganti KL\.099\/2026 dilepas/); await page.click('#overlay-root .btn.pri');
    await page.waitForFunction(() => !document.getElementById('dGanti'), null, { timeout: 8000 }); await page.waitForFunction(() => !D.antre.length, null, { timeout: 8000 }); assert.equal(KN(g, 'KL.011/2026').PenggantiID, '');
    assert.equal(await page.evaluate(k => digantikan(k).length, n), 0); assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('form Ubah: Adendum kontrak tetap satu kontrak; kontrak yang ikut preceding tidak bisa Ganti kontrak', { skip: !chromium, timeout: 180000 }, async () => {
  const { g, t } = siapkan(), b = KN(g, 'KL.022/2026').KontrakID, c = KN(g, 'KL.033/2026').KontrakID; ok(g.api(t, 'preceding.atur', { kid: c, no: 'KL.050/2026' })); const n0 = g.tab('Kontrak').length, { browser, page, errors } = await buka(g);
  try {
    await page.evaluate(() => go('kontrak')); await page.waitForSelector(`tr[data-k="${b}"]`); await form(page, b); await page.fill('#fAdd', 'KL.022-A/2026'); await page.check('#fJnADENDUM'); await page.click('#kfSave');
    await page.waitForFunction(() => !D.antre.length && !document.querySelector('#kform-root #fAdd'), null, { timeout: 8000 }); assert.equal(KN(g, 'KL.022-A/2026').KontrakID, b); assert.equal(g.tab('Kontrak').length, n0);
    await form(page, c); await page.fill('#fAdd', 'KL.X'); assert.equal(await page.isDisabled('#fJnGANTI'), true); assert.match(await page.textContent('#fJnBox'), /ikut kontrak preceding\. Keluarkan dulu/); assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('Antrean di HP 390 px: jendela "Ini kontrak lama, ganti nomor" punya dua centang; Ganti kontrak tersimpan; tidak ada yang keluar layar', { skip: !chromium, timeout: 180000 }, async () => {
  const { g } = siapkan(), a = KN(g, 'KL.011/2026').KontrakID, { browser, page, errors } = await buka(g, 390);
  try {
    await page.evaluate(() => go('antrian')); await page.waitForSelector('[data-anl="A-0001"]'); await page.evaluate(() => document.querySelector('[data-anl="A-0001"]').click()); await page.getByText('Ini kontrak lama, ganti nomor').first().click();
    await page.waitForSelector('#anK'); assert.match(await page.textContent('#anKet'), /Tanpa centang: hanya beda penulisan/); await page.fill('#anK', a); await page.check('#anJnADENDUM'); assert.match(await page.textContent('#anKet'), /nomor adendum KL\.011\/2026/); await page.check('#anJnGANTI'); assert.equal(await page.isChecked('#anJnADENDUM'), false); assert.match(await page.textContent('#anKet'), /KL\.011\/2026 jadi CANCEL/);
    await foto(page, 'antrean'); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.modal').scrollWidth <= document.querySelector('.modal').clientWidth + 1));
    await page.click('#overlay-root .btn.pri'); await page.waitForFunction(() => !document.querySelector('#anK'), null, { timeout: 8000 }); assert.equal(KN(g, 'KL.011/2026').PenggantiID, KN(g, 'KL.077/2026').KontrakID);
    await page.evaluate(k => { go('kontrak'); openDrawer(k); }, a); await page.waitForSelector('#dGanti'); await page.waitForTimeout(700); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await foto(page, 'hp-awal');
    await page.evaluate(k => { closeDrawer(true); openKontrakForm(kontrak(k)); }, KN(g, 'KL.022/2026').KontrakID); await page.fill('#fAdd', 'KL.022-A/2026'); await page.waitForTimeout(700); await page.$eval('#fJnBox', e => e.scrollIntoView({ block: 'center' })); await foto(page, 'hp-form'); assert.ok(await page.evaluate(() => { const e = document.querySelector('#fJnBox').getBoundingClientRect(); return e.left >= 0 && e.right <= innerWidth; })); assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
