// v5.18.1: Bagi rata — pilih dibagi ke siapa saja (centang per nama, Pilih semua, Kosongkan, angka sekarang → sesudah).
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const FOTO = process.env.FOTO || '';
const BRIDGE = require('fs').readFileSync(__dirname + '/f4a.ui.test.js', 'utf8').match(/const BRIDGE = `([\s\S]*?)`;/)[1].replace(/\\\//g, '/');
const ORANG = ['Akhmad', 'Alif', 'Baim', 'Dafi', 'Edo', 'Icha', 'Nadya', 'Nova', 'Putri', 'Rizal', 'Unggul'];

test('Bagi rata hanya ke yang dicentang; angka sesudah = hasil sebenarnya; kosong ditolak; HP', { skip: !chromium, timeout: 120000 }, async () => {
  const g = createGas(); g.ctx.setup(); const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; g.api(t, 'gantiPassword', { baru: 'Rahasia2026' });
  ORANG.forEach(a => assert.ok(g.api(t, 'users.simpan', { baru: true, username: a.toLowerCase(), nama: a, alias: a, role: 'STAFF' }).ok));
  for (let i = 1; i <= 30; i++) { const r = g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.' + i + '/2026', JudulKontrak: 'J' + i, NamaPelanggan: 'PT', EndCustomer: 'PT', PIC: i <= 9 ? 'Akhmad' : i <= 11 ? 'Alif' : '' }, tahapAwal: 'KOMPULIR' } }); assert.ok(r.ok, r.pesan); }
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 1366, height: 800 } })).newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); await page.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
    await page.route('http://skm.test/**', r => r.fulfill({ body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML, contentType: 'text/html; charset=utf-8' }));
    await page.goto('http://skm.test/'); await page.waitForSelector('#lform'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn'); await page.waitForFunction(() => S.me && D.siap && document.querySelector('[data-go="kontrak"]'), null, { timeout: 30000 });
    await page.evaluate(() => { go('kontrak'); terfilter().filter(b => !b.k.PIC).forEach(b => S.sel.add(b.k.KontrakID)); rerenderKontrak(); }); if (FOTO) await page.waitForTimeout(4000); await page.click('[data-bmode="rata"]');
    const kep = () => page.textContent('.bbk b'), chip = p => page.locator(`[data-brata="${p}"]`), isi = async p => (await chip(p).textContent()).replace(/\s+/g, ' ').trim(), semua = await page.locator('[data-brata]').count();
    assert.equal(await kep(), `Dibagi ke semua PIC (${semua})`); assert.equal(await page.isDisabled('[data-bsemua="1"]'), true); assert.equal(await isi('Akhmad'), 'Akhmad 9', 'sudah paling banyak: tidak dapat'); if (FOTO) await page.screenshot({ path: FOTO + '/bagi-semua.png' });
    await chip('Dafi').click(); assert.equal(await chip('Dafi').getAttribute('aria-checked'), 'false'); assert.equal(await isi('Dafi'), 'Dafi 0'); assert.equal(await kep(), `Dibagi ke ${semua - 1} dari ${semua} PIC`); assert.equal(await page.evaluate(() => document.activeElement.dataset.brata), 'Dafi'); if (FOTO) await page.screenshot({ path: FOTO + '/bagi-sebagian.png' });
    await page.click('[data-bsemua="0"]'); assert.match(await page.textContent('.bbn'), /Belum ada yang dipilih/); await page.click('#bulkGo'); assert.match(await page.textContent('.toast'), /Pilih minimal satu PIC/); assert.equal(g.tab('Kontrak').filter(k => !k.PIC).length, 19);
    await chip('Alif').click(); await chip('Edo').click(); await chip('Nova').click(); assert.deepEqual([await isi('Alif'), await isi('Edo'), await isi('Nova'), await isi('Akhmad')], ['Alif 2 → 7', 'Edo 0 → 7', 'Nova 0 → 7', 'Akhmad 9']);
    await page.setViewportSize({ width: 390, height: 800 }); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); if (FOTO) { await page.waitForTimeout(400); await page.locator('.bbagi').scrollIntoViewIfNeeded(); await page.screenshot({ path: FOTO + '/bagi-hp.png' }); await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await page.setViewportSize({ width: 1366, height: 800 }); await page.waitForTimeout(400); await page.screenshot({ path: FOTO + '/bagi-gelap.png' }); }
    await page.setViewportSize({ width: 1366, height: 800 }); await page.click('#bulkGo'); await page.waitForFunction(() => !D.antre.length && !D.kirim, null, { timeout: 30000 });
    const n = {}; g.tab('Kontrak').forEach(k => { n[k.PIC] = (n[k.PIC] || 0) + 1; }); assert.deepEqual(n, { Akhmad: 9, Alif: 7, Edo: 7, Nova: 7 });
    // pindah tangan: kontrak terpilih yang sudah punya PIC dihitung berkurang dari pemilik lama
    await page.evaluate(() => { semuaKontrak().filter(b => b.k.PIC === 'Akhmad').slice(0, 4).forEach(b => S.sel.add(b.k.KontrakID)); S.bulkTanpa = new Set(picList().filter(p => p !== 'Icha')); rerenderKontrak(); }); assert.deepEqual([await isi('Akhmad'), await isi('Icha')], ['Akhmad 9 → 5', 'Icha 0 → 4']); assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
