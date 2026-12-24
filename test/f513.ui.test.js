// v5.13.0 · animasi tunggu di tombol Masuk (air, dua mode) + bola benang di mode kucing.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 500)); return r.data; };
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  return g;
}
const BRIDGE = m => `<script>try{localStorage.setItem('skm-login-mode','${m}')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
/** Halaman login yang jawabannya ditahan sampai lepas() dipanggil. */
async function halaman(browser, g, mode, opt = {}) {
  const c = await browser.newContext(Object.assign({ viewport: { width: 1200, height: 800 } }, opt)), page = await c.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  let buka; const tahan = new Promise(r => { buka = r; });
  await page.exposeFunction('__gas', async (k, a) => { const x = JSON.parse(a); if (x[1] === 'login') await tahan; return JSON.stringify(g.api(...x)); });
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE(mode) + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await page.goto('http://skm.test/'); await page.waitForSelector('#lbtn', { state: 'attached' });
  if (mode === 'tongkat') { await page.focus('#wand'); await page.keyboard.press('Enter'); await page.waitForSelector('#lu:visible', { timeout: 15000 }); }
  return { c, page, errors, lepas: () => buka() };
}
const lihat = page => page.evaluate(() => {
  const b = document.querySelector('#lbtn'), x = document.querySelector('.lm-air .a1').getAttribute('transform') || '';
  return { air: b.classList.contains('air'), mati: b.disabled, teks: b.querySelector('.lm-bt').textContent, gambar: [...document.querySelectorAll('.lm-air text')].map(t => t.textContent),
    x: +(x.match(/\(([-\d.]+)/) || [0, NaN])[1], lebar: b.clientWidth, bola: !!document.querySelector('.bola'), mood: (document.querySelector('#lcats[data-mood], #lcats [data-mood]') || { dataset: {} }).dataset.mood };
});

test('login v5.13.0 kucing: air mengisi tombol selama menunggu, tidak penuh sebelum server menjawab; bola benang; gagal → tombol kembali', { skip: !chromium, timeout: 90000 }, async () => {
  const g = siapkan(), browser = await chromium.launch();
  try {
    const { page, errors, lepas } = await halaman(browser, g, 'kucing');
    await page.fill('#lu', 'admin'); await page.fill('#lp', 'salah99'); await page.press('#lp', 'Enter');
    await page.waitForTimeout(1800); const a = await lihat(page);
    assert.equal(a.air, true); assert.equal(a.mati, true); assert.equal(a.teks, 'Memeriksa akun…'); assert.deepEqual(a.gambar, ['Memeriksa akun…', 'Memeriksa akun…']);
    assert.equal(a.bola, true); assert.notEqual(a.mood, 'shy');
    await page.waitForTimeout(1500); const b = await lihat(page);
    assert.ok(b.x > a.x, `air maju: ${a.x} → ${b.x}`); assert.ok(b.x < b.lebar * .95, 'belum penuh sebelum dijawab');
    lepas(); await page.waitForFunction(() => /salah/i.test(document.querySelector('#note').textContent), null, { timeout: 10000 });
    await page.waitForFunction(() => { const b = document.querySelector('#lbtn'); return !b.classList.contains('air') && !b.disabled && b.innerText.trim() === 'Masuk' && !document.querySelector('.bola'); }, null, { timeout: 8000 });
    await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn'); await page.waitForSelector('.kpis', { timeout: 20000 });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('login v5.13.0: tongkat hanya air (tanpa bola); server lama → "Masih menunggu server…"; kurangi gerakan → air diam', { skip: !chromium, timeout: 90000 }, async () => {
  const g = siapkan(), browser = await chromium.launch();
  try {
    const [t, k] = await Promise.all([halaman(browser, g, 'tongkat'), halaman(browser, g, 'kucing', { reducedMotion: 'reduce' })]);
    for (const h of [t, k]) { await h.page.fill('#lu', 'admin'); await h.page.fill('#lp', 'Rahasia2026'); await h.page.press('#lp', 'Enter'); }
    await k.page.waitForTimeout(500); const k1 = await lihat(k.page); await k.page.waitForTimeout(700); const k2 = await lihat(k.page), t1 = await lihat(t.page);
    assert.equal(t1.air, true); assert.equal(t1.teks, 'Memeriksa akun…'); assert.equal(t1.bola, false);
    assert.equal(k1.air, true); assert.equal(k1.x, k2.x);
    for (const h of [t, k]) await h.page.waitForFunction(() => document.querySelector('.lm-bt').textContent === 'Masih menunggu server…', null, { timeout: 12000 });
    assert.ok((await lihat(t.page)).x < 1200 * .95);
    t.lepas(); k.lepas();
    await Promise.all([t, k].map(h => h.page.waitForSelector('.kpis', { timeout: 25000 })));
    assert.deepEqual([t.errors, k.errors], [[], []]);
  } finally { await browser.close(); }
});
