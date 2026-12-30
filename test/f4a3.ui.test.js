// F4a.3: halaman Google Sheet sebagai daftar ringkas; Cek/Update semua dengan progres & durasi; detail sel yang ditulis; riwayat tulis.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const BRIDGE = `<script>/* v5.7.0: tes memakai login mode kucing (form langsung tampil) kecuali diatur lain */try{localStorage.getItem('skm-login-mode')||localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const OUT = process.env.SKM_SHOT || '';
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
const U1 = 'https://script.google.com/macros/s/AKfycbSATU/exec', U2 = 'https://script.google.com/macros/s/AKfycbDUA/exec';
const tab = () => [['No SPK', 'UIC', 'UPDATE SI'], ['KL.0001/TSAT/2026', '', ''], ['KL.0002/TSAT/2026', '', 'lama']];
function siapkan() {
  const u1 = createUnit({ url: U1, secret: 'a', nama: 'Mansol', tabs: { Data: tab() } }), u2 = createUnit({ url: U2, secret: 'b', nama: 'Billcom', id: 'ID-2', tabs: { Data: tab() } });
  const g = createGas({ units: [u1, u2] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'A', alias: 'omPik', role: 'ADMIN' }));
  for (const no of ['KL.0001/TSAT/2026', 'KL.0002/TSAT/2026']) ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'K', UIC: 'SO-FF', UpdateDetil: 'eviden 18/24' } } }));
  const kol = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: 'UIC' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI' }];
  for (const [nama, url, r] of [['Mansol', U1, 'a'], ['Billcom', U2, 'b']]) { const id = ok(g.api(t, 'target.simpan', { target: { Nama: nama, WebAppUrl: url, ModeTab: 'FIXED', TabNama: 'Data' }, kolom: kol, rahasia: r })).id; ok(g.api(t, 'target.tes', { id })); }
  return { g, t, u1, u2 };
}
test('server: Update membawa daftar sel yang ditulis; riwayat tulis & ringkasan hari ini per sheet', () => {
  const { g, t } = siapkan();
  const r = ok(g.api(t, 'target.update', { id: 'T01' }));
  assert.equal(r.ditulis, 4);
  assert.deepEqual(r.ditulisSel.map(x => [x.r, x.field, x.huruf, x.now, x.v]), [[2, 'UIC', 'B', '', 'SO-FF'], [2, 'UPDATE_SI', 'C', '', 'Kompulir Eviden; eviden 18/24'], [3, 'UIC', 'B', '', 'SO-FF'], [3, 'UPDATE_SI', 'C', 'lama', 'Kompulir Eviden; eviden 18/24']]);
  const L = ok(g.api(t, 'target.list'));
  assert.deepEqual(L.tulisHariIni.T01, { kali: 1, sel: 4 }); assert.equal(L.tulisHariIni.T02, undefined);
  const rw = ok(g.api(t, 'target.riwayatTulis', { id: 'T01' }));
  assert.equal(rw.rows.length, 4); assert.equal(rw.rows[0].NilaiBaru.length > 0, true);
  assert.equal(ok(g.api(t, 'target.riwayatTulis', { id: 'T02' })).rows.length, 0);
});
test('UI F4a.3: daftar ringkas, buka satu per satu, Update semua dengan progres & detail sel, riwayat tulis', { skip: !chromium, timeout: 180000 }, async () => {
  const { g, u1, u2 } = siapkan();
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1400, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await page.exposeFunction('__gas', async (k, a) => { await new Promise(r => setTimeout(r, 30)); return JSON.stringify(g.api(...JSON.parse(a))); });
    const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
    await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
    await page.goto('http://skm.test/'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 });
    await page.evaluate(() => go('gsheet')); await page.waitForSelector('tr[data-grow]');
    assert.equal(await page.$$eval('tr[data-grow]', e => e.length), 2);
    assert.equal(await page.$$eval('tr.gdet', e => e.length), 1, 'satu baris terbuka');
    await page.click('tr[data-grow="T02"] td:nth-child(2)');
    assert.equal(await page.$eval('tr.grow.open', e => e.dataset.grow), 'T02');
    await page.click('tr[data-grow="T02"] td:nth-child(2)');
    assert.equal(await page.$$eval('tr.gdet', e => e.length), 0, 'klik lagi = tutup');
    // Update semua
    await page.click('#gsUpdSemua'); await page.click('#overlay-root .acts .btn.pri');
    await page.waitForFunction(() => S.gsMassal && !S.gsMassal.jalan, null, { timeout: 20000 });
    assert.match(await page.textContent('#content'), /Menulis ke semua sheet · 2 dari 2[\s\S]*selesai dalam/);
    assert.equal(u1.tab('Data').sel(3, 3), 'Kompulir Eviden; eviden 18/24'); assert.equal(u2.tab('Data').sel(2, 2), 'SO-FF');
    await page.click('[data-gmlihat="T01"] td:nth-child(2)');
    assert.match(await page.textContent('#content'), /Sebelum[\s\S]*lama[\s\S]*Kompulir Eviden; eviden 18\/24/);
    if (OUT) await page.screenshot({ path: OUT + 'f4a3-semua.png' });
    // riwayat tulis
    await page.click('tr[data-grow="T01"] td:nth-child(2)'); await page.waitForSelector('[data-griw="T01"]');
    assert.match(await page.textContent('tr.gdet'), /hari ini 1 kali · 4 sel/);
    await page.click('[data-griw="T01"]'); await page.waitForSelector('#rwQ');
    assert.match(await page.textContent('#rwIsi'), /4 sel/);
    await page.fill('#rwQ', '0002'); await page.waitForFunction(() => /2 sel/.test(document.querySelector('#rwIsi').textContent), null, { timeout: 5000 });
    assert.match(await page.textContent('#rwIsi'), /2 sel/);
    await page.click('#overlay-root .acts .btn.pri'); await page.waitForTimeout(300);
    assert.equal(await page.$('#rwQ'), null, 'pencarian tidak dianggap isian: tutup tanpa konfirmasi');
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300);
    if (OUT) await page.screenshot({ path: OUT + 'f4a3-hp.png' });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
