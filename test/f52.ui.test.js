// F5.2 UI · v4.9.1: MASTER biasa tidak melihat kontrak tanpa PIC (daftar, chip, filter, Perlu Perhatian); PIC ditunjuk → muncul; PIC dikosongkan saat dibuka → panel ditutup.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const BRIDGE = `<script>/* v5.7.0: tes memakai login mode kucing (form langsung tampil) kecuali diatur lain */try{localStorage.getItem('skm-login-mode')||localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 600)); return r.data; };
const OUT = process.env.SKM_SHOT || '';
const foto = (page, nama, full) => OUT ? page.screenshot({ path: OUT + '/f52-' + nama + '.png', fullPage: !!full }) : null;

test('UI F5.2: kontrak tanpa PIC tersembunyi untuk MASTER biasa; muncul setelah PIC ditunjuk; hilang saat PIC dikosongkan', { skip: !chromium, timeout: 120000 }, async () => {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  const r = ok(g.api(t, 'users.simpan', { baru: true, username: 'edo', nama: 'Edo', alias: 'Edo', role: 'STAFF' }));
  ok(g.api(g.api(null, 'login', { username: 'edo', password: r.passwordAcak }).data.token, 'gantiPassword', { baru: 'Rahasia2026x' }));
  const K = kid => g.tab('Kontrak').find(x => x.KontrakID === kid);
  const kop = (kid, op, data) => ok(g.api(t, 'kontrak.op', { op, kid, versi: K(kid).Version, bundle: { bast: g.tab('BAST').filter(b => b.KontrakID === kid), order: [], kend: g.tab('Kendala').filter(x => x.KontrakID === kid), alias: [] }, data }));
  for (const [no, pic] of [['KL.0001/2026', 'Edo'], ['KL.0002/2026', ''], ['KL.0003/2026', '']])
    ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'Judul ' + no, UIC: 'SO-FF', Segment: 'ENS', PIC: pic }, buatBast: true } }));

  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r2 => r2.abort());
    await page.exposeFunction('__gas', async (k, a) => { await new Promise(r2 => setTimeout(r2, 20)); return JSON.stringify(g.api(...JSON.parse(a))); });
    const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
    await page.route('http://skm.test/**', r2 => r2.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
    await page.goto('http://skm.test/'); await page.fill('#lu', 'edo'); await page.fill('#lp', 'Rahasia2026x'); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 });
    assert.doesNotMatch(await page.textContent('#content'), /Tanpa PIC/);

    // 1 · daftar: hanya K-000001, tanpa chip/opsi Tanpa PIC
    await page.click('[data-go="kontrak"]'); await page.waitForSelector('tr[data-k="K-000001"]');
    assert.equal(await page.$$eval('tr[data-k]', r2 => r2.length), 1);
    assert.equal(await page.$$eval('[data-kq="nopic"]', r2 => r2.length), 0);
    assert.equal(await page.$$eval('#kfp option[value="__none"]', r2 => r2.length), 0);
    assert.equal(await page.evaluate(() => !!kontrak('K-000002')), false, 'data tidak ada di browser');
    await foto(page, 'daftar');

    // 2 · Perlu Perhatian: tidak ada kartu "Kontrak tanpa PIC"
    await page.click('[data-go="perhatian"]'); await page.waitForSelector('#content .pplist');
    assert.doesNotMatch(await page.textContent('#content'), /Kontrak tanpa PIC/);

    // 3 · admin menunjuk PIC Edo → muncul setelah tarikan
    kop('K-000002', 'kontrak.pic', { PIC: 'Edo' });
    await page.click('[data-go="kontrak"]'); await page.evaluate(() => tarik(true));
    await page.waitForSelector('tr[data-k="K-000002"]');

    // 4 · Edo membuka K-000001, admin mengosongkan PIC → panel ditutup + pesan
    await page.click('tr[data-k="K-000001"] td:nth-child(3)'); await page.waitForSelector('#dupd');
    kop('K-000001', 'kontrak.pic', { PIC: '' });
    await page.evaluate(() => tarik(true));
    await page.waitForFunction(() => !S.drawer);
    assert.match(await page.textContent('.toast'), /tidak lagi ber-PIC/);
    assert.equal(await page.$$eval('tr[data-k="K-000001"]', r2 => r2.length), 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
