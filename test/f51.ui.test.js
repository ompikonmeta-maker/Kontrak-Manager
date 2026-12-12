// F5.1 UI · v4.9.0: MASTER lain mengubah dari detail kontrak → PIC pindah (tanpa banner, tanpa tombol Kembalikan), filter Diarsipkan & Kembalikan untuk MASTER.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const BRIDGE = `<script>/* v5.7.0: tes memakai login mode kucing (form langsung tampil) kecuali diatur lain */try{localStorage.getItem('skm-login-mode')||localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 600)); return r.data; };
const OUT = process.env.SKM_SHOT || '';
const foto = (page, nama, full) => OUT ? page.screenshot({ path: OUT + '/f51-' + nama + '.png', fullPage: !!full }) : null;

test('UI F5.1: PIC pindah ke MASTER yang mengubah dari detail; arsip terlihat & bisa dikembalikan MASTER', { skip: !chromium, timeout: 120000 }, async () => {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  for (const [u, a] of [['edo', 'Edo'], ['unggul', 'Unggul']]) {
    const r = ok(g.api(t, 'users.simpan', { baru: true, username: u, nama: a, alias: a, role: 'STAFF' }));
    const tk = g.api(null, 'login', { username: u, password: r.passwordAcak }).data.token; ok(g.api(tk, 'gantiPassword', { baru: 'Rahasia2026x' }));
  }
  const K = kid => g.tab('Kontrak').find(x => x.KontrakID === kid);
  const kop = (kid, op, data) => ok(g.api(t, 'kontrak.op', { op, kid, versi: K(kid).Version, bundle: { bast: g.tab('BAST').filter(b => b.KontrakID === kid), order: [], kend: g.tab('Kendala').filter(x => x.KontrakID === kid), alias: [] }, data }));
  for (const no of ['KL.0001/2026', 'KL.0002/2026'])
    ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'Judul ' + no, UIC: 'SO-FF', Segment: 'ENS', PIC: 'Edo' }, buatBast: true } }));
  // K-000002 selesai lalu diarsipkan (Selesai) oleh admin
  const bid = g.tab('BAST').find(b => b.KontrakID === 'K-000002').BASTID;
  kop('K-000002', 'bast.tahap', { id: bid, ke: 'TAKEOUT', TglBastDone: '2026-01-05', PenerimaAR: 'Sari' }); kop('K-000002', 'kontrak.arsip', { jenis: 'SELESAI' });

  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await page.exposeFunction('__gas', async (k, a) => { await new Promise(r => setTimeout(r, 20)); return JSON.stringify(g.api(...JSON.parse(a))); });
    const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
    await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
    await page.goto('http://skm.test/'); await page.fill('#lu', 'unggul'); await page.fill('#lp', 'Rahasia2026x'); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 });

    // 1 · Unggul membuka kontrak milik Edo: tidak ada banner "milik Edo"
    await page.click('[data-go="kontrak"]'); await page.waitForSelector('tr[data-k="K-000001"]');
    await page.click('tr[data-k="K-000001"] td:nth-child(3)'); await page.waitForSelector('#dupd');
    assert.doesNotMatch(await page.textContent('#sheet-root'), /milik Edo/);
    await page.fill('#dupd', 'TTD customer sudah'); await page.press('#dupd', 'Control+Enter');
    await page.waitForSelector('.toast'); assert.match(await page.textContent('.toast'), /PIC kontrak ini sekarang Anda/);
    assert.equal(await page.$$eval('.toast button', b => b.length), 0, 'T2: tanpa tombol Kembalikan');
    await page.waitForFunction(() => !D.antre.length && !D.kirim);
    assert.equal(K('K-000001').PIC, 'Unggul'); assert.equal(K('K-000001').UpdateDetil, 'TTD customer sudah');
    assert.equal(await page.evaluate(() => kontrak('K-000001').k.PIC), 'Unggul');
    await foto(page, 'detail');
    await page.keyboard.press('Escape');

    // 2 · filter Diarsipkan terlihat untuk MASTER; kontrak arsip Selesai bisa dikembalikan
    await page.click('[data-kst="ARSIP"]'); await page.waitForSelector('tr[data-k="K-000002"]');
    await page.click('tr[data-k="K-000002"] td:nth-child(3)'); await page.waitForSelector('#dunarsip');
    await page.click('#dunarsip'); await page.waitForSelector('.modal #mUa'); await page.click('.modal .btn.pri');
    await page.waitForFunction(() => !D.antre.length && !D.kirim);
    assert.equal(K('K-000002').Arsip, 'FALSE'); assert.equal(K('K-000002').PIC, 'Unggul');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
