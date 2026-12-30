// v5.17.3: filter "Sheet unit" di daftar Kontrak (kontrak mana ada di sheet mana).
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const FOTO = process.env.FOTO || '';
const BRIDGE = require('fs').readFileSync(__dirname + '/f4a.ui.test.js', 'utf8').match(/const BRIDGE = `([\s\S]*?)`;/)[1].replace(/\\\//g, '/');
const alamat = n => 'https://script.google.com/macros/s/AKfycbUNIT_' + n + '/exec', HDR = ['NO KONTRAK', 'UIC', 'KENDALA'];
const ok = r => { assert.ok(r.ok, r.pesan); return r.data; }, urai = s => (s || '').split(',').filter(Boolean).map(Number).sort((a, b) => a - b);
/** Sheet A: 1, 2, 3 (3 bukan FF) + 9 (baru). Sheet B: 2, 4. Kontrak 5 tidak ada di sheet mana pun. */
function siapkan() {
  const A = createUnit({ url: alamat('A'), secret: 'rahasia-uji', nama: 'A', tabs: { S: [HDR, ['KL.1/2026', 'SO-FF', 'FF'], ['KL.2/2026', 'SO-FF', 'FF'], ['KL.3/2026', 'SO-FF', 'FF'], ['KL.9/2026', 'SO-FF', 'FF']] } });
  const B = createUnit({ url: alamat('B'), secret: 'rahasia-uji', nama: 'B', tabs: { S: [HDR, ['KL.2/2026', 'SO-FF', 'FF'], ['KL.4/2026', 'SO-FF', 'FF']] } });
  const g = createGas({ units: [A, B] }); g.ctx.setup(); const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; g.api(t, 'gantiPassword', { baru: 'Rahasia2026' });
  [1, 2, 3, 4, 5].forEach(i => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.' + i + '/2026', JudulKontrak: 'Judul ' + i, NamaPelanggan: 'PT', EndCustomer: 'PT', PIC: 'omPik', UIC: 'SO-FF' }, tahapAwal: 'KOMPULIR' } })));
  const kolom = [['KUNCI', 'KUNCI', 'NO KONTRAK'], ['UIC', 'TULIS', 'UIC']].map(k => ({ Field: k[0], Arah: k[1], JudulHeader: k[2] }));
  const buat = (n, nama) => { const id = ok(g.api(t, 'target.simpan', { target: { Nama: nama, WebAppUrl: alamat(n), ModeTab: 'FIXED', TabNama: 'S', BarisHeader: '1', FilterJudul: 'KENDALA', FilterTeks: 'FF' }, kolom, rahasia: 'rahasia-uji' })).id; ok(g.api(t, 'target.tes', { id })); ok(g.api(t, 'target.cek', { id })); return id; };
  return { g, t, A, B, idA: buat('A', 'DATA 368M'), idB: buat('B', 'SRG Bali Nusra'), ada: () => ok(g.api(t, 'sheet.ringkas')).ada };
}

test('server: kontrak per sheet dari Cek terakhir; bukan FF tetap dihitung; baru didaftarkan langsung ikut; baris hilang ikut hilang', () => {
  const x = siapkan(); assert.deepEqual([urai(x.ada()[x.idA]), urai(x.ada()[x.idB])], [[1, 2, 3], [2, 4]]);
  x.g.clock.tambah(61000); ok(x.g.api(x.t, 'antrian.daftar', { items: [{ id: ok(x.g.api(x.t, 'antrian.list')).baru[0].AntrianID }] })); assert.deepEqual(urai(x.ada()[x.idA]), [1, 2, 3, 6], 'didaftarkan dari Antrian: tanpa menunggu Cek');
  x.A.tab('S').data[3][2] = 'SLAM'; x.g.clock.tambah(61000); ok(x.g.api(x.t, 'target.cek', { id: x.idA })); assert.deepEqual(urai(x.ada()[x.idA]), [1, 2, 3, 6], 'baris bukan FF masih ada di sheet itu');
  x.B.tab('S').data.splice(1, 1); x.g.clock.tambah(61000); ok(x.g.api(x.t, 'target.cek', { id: x.idB })); assert.deepEqual(urai(x.ada()[x.idB]), [4]);
});

test('UI: pilih sheet, lebih dari satu, tidak ada di mana pun; chip, reset, gagal dimuat, HP', { skip: !chromium, timeout: 120000 }, async () => {
  const x = siapkan(), { g } = x, browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 1366, height: 800 } })).newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); let gagal = true;
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); await page.exposeFunction('__gas', async (k, a) => { const p = JSON.parse(a); return JSON.stringify(gagal && p[1] === 'sheet.ringkas' ? { ok: false, kode: 'UJI', pesan: 'gagal' } : g.api(...p)); });
    await page.route('http://skm.test/**', r => r.fulfill({ body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML, contentType: 'text/html; charset=utf-8' }));
    await page.goto('http://skm.test/'); await page.waitForSelector('#lform'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn'); await page.waitForFunction(() => S.me && D.siap && document.querySelector('[data-go="kontrak"]'), null, { timeout: 30000 });
    await page.evaluate(() => go('kontrak')); await page.waitForSelector('#kfBtn'); if (FOTO) await page.waitForTimeout(4000);
    const ids = () => page.$$eval('tr[data-k]', r => r.map(e => +e.dataset.k.slice(2)).sort((a, b) => a - b)), pilih = async v => { await page.selectOption('#kfsheet', v); return ids(); };
    await page.click('#kfBtn'); await page.waitForFunction(() => /Gagal dimuat/.test(document.querySelector('#kfsheet').textContent)); assert.equal(await page.isDisabled('#kfsheet'), true); await page.click('#kfTutup'); gagal = false;
    await page.click('#kfBtn'); await page.waitForSelector('#kfsheet:not([disabled])'); assert.deepEqual(await page.$$eval('#kfsheet option', o => o.map(e => e.textContent)), ['Semua', 'DATA 368M', 'SRG Bali Nusra', '(Ada di lebih dari satu sheet)', '(Tidak ada di sheet mana pun)']);
    assert.deepEqual(await pilih(x.idA), [1, 2, 3]); assert.equal(await page.isVisible('#kfPanel'), true); if (FOTO) await page.screenshot({ path: FOTO + '/kf-sheet.png' });
    assert.match(await page.textContent('.af'), /Sheet unit: DATA 368M/); assert.deepEqual(await pilih(x.idB), [2, 4]); assert.deepEqual(await pilih('__banyak'), [2]); assert.deepEqual(await pilih('__none'), [5]); assert.match(await page.textContent('.af'), /Sheet unit: tidak ada di sheet mana pun/);
    await page.click('#kfClr'); assert.equal((await ids()).length, 5); assert.equal(await page.inputValue('#kfsheet'), '');
    await pilih(x.idB); await page.click('#kfTutup'); await page.click('[data-krm="sheet"]'); assert.equal((await ids()).length, 5);
    await page.setViewportSize({ width: 390, height: 800 }); await page.click('#kfBtn'); await page.locator('#kfsheet').scrollIntoViewIfNeeded(); await page.selectOption('#kfsheet', x.idB); if (FOTO) { await page.waitForTimeout(500); await page.screenshot({ path: FOTO + '/kf-sheet-hp.png' }); }
    assert.equal(await page.locator('.kc').count(), 2); assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
