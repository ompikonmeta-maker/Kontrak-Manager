// v5.22.1 · pertanyaan "belum disimpan" memakai jendela SKM, bukan kotak bawaan Chrome (yang menulis alamat googleusercontent di atasnya). Laporan pengguna.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const BRIDGE = `<script>try{localStorage.getItem('skm-login-mode')||localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 500)); return r.data; };
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.011/2026', JudulKontrak: 'Judul', NamaPelanggan: 'Samudra Contoh', PIC: 'omPik' } } }));
  return { g, t };
}
async function buka(g, lebar) {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: lebar || 1400, height: 900 } }), errors = [], asli = []; page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => { asli.push(d.message()); d.dismiss(); });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => { await new Promise(r => setTimeout(r, 10)); return JSON.stringify(g.api(...JSON.parse(a))); });
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  try {
    await page.goto('http://skm.test/'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 }); await page.waitForSelector('.loadov', { state: 'detached', timeout: 15000 }).catch(() => {});
  } catch (e) { await browser.close(); throw e; }
  return { browser, page, errors, asli };
}
const JT = '#overlay-root .scrim:not(.closing) .jtidak', JY = '#overlay-root .scrim:not(.closing) .bhy', hilang = page => page.waitForFunction(() => !document.querySelector('.jtidak'), null, { timeout: 5000 });

test('tidak ada confirm / alert / prompt bawaan browser di kode tampilan', () => {
  const dir = path.join(__dirname, '../src/ui');
  fs.readdirSync(dir).filter(f => /\.(js|html)$/.test(f)).forEach(f => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach((l, i) => assert.ok(!/(^|[^\w.$-])(window\.)?(confirm|alert|prompt)\(/.test(l.replace(/\/\*.*?\*\//g, '').replace(/^\s*(\/\*\*?|\*|\/\/).*$/, '')), `${f}:${i + 1} ${l.slice(0, 120)}`)));
});

for (const lebar of [1400, 390]) test(`form Ubah kontrak ${lebar} px: ✕, Batal, Esc → jendela SKM; Lanjut mengisi menjaga isian; Buang perubahan menutup`, { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = siapkan(), { browser, page, errors, asli } = await buka(g, lebar), kid = g.tab('Kontrak')[0].KontrakID;
  try {
    await page.evaluate(k => { go('kontrak'); openKontrakForm(kontrak(k)); }, kid); await page.waitForSelector('#fAdd'); await page.waitForTimeout(500);
    await page.click('#kfClose'); assert.equal(await page.$('#kform-root'), null, 'tanpa perubahan langsung tutup');
    await page.evaluate(k => openKontrakForm(kontrak(k)), kid); await page.fill('#fAdd', 'dasda'); await page.waitForTimeout(500);
    await page.click('#kfClose'); await page.waitForSelector(JT); assert.match(await page.textContent('#overlay-root .scrim .modal'), /Buang perubahan\?.*belum disimpan/); await page.waitForFunction(() => document.activeElement.classList.contains('jtidak'));
    await page.waitForTimeout(300); if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}-${lebar}.png` }); assert.ok(await page.evaluate(() => { const m = document.querySelector('.scrim .modal').getBoundingClientRect(), e = document.elementFromPoint(m.left + m.width / 2, m.top + 20); return m.left >= 0 && m.right <= innerWidth && !!e.closest('.modal'); }), 'jendela di depan form');
    await page.keyboard.press('Enter'); await hilang(page); assert.equal(await page.inputValue('#fAdd'), 'dasda', 'Enter = pilihan aman');
    await page.click('#kfCancel'); await page.waitForSelector(JT); await page.keyboard.press('Escape'); await hilang(page); assert.equal(await page.inputValue('#fAdd'), 'dasda');
    await page.focus('#fAdd'); await page.keyboard.press('Escape'); await page.waitForSelector(JT); await page.click(JY); await page.waitForFunction(() => !document.getElementById('kform-root')); await hilang(page);
    assert.deepEqual(asli, []); assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('jendela berisi isian & Keluar: jendela SKM; batal → tetap; ya → lanjut', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = siapkan(), { browser, page, errors, asli } = await buka(g);
  try {
    const bukaIsi = () => page.evaluate(() => modal('Contoh', '<input class="inp" id="cth">', [{ l: 'Batal' }, { l: 'Simpan', pri: true, fn: () => false }]));
    await bukaIsi(); await page.fill('#cth', 'x'); await page.locator('#overlay-root .modal .acts .btn', { hasText: /^Batal$/ }).click(); await page.waitForSelector(JT); await page.click(JT); await hilang(page); assert.equal(await page.inputValue('#cth'), 'x');
    await page.focus('#cth'); await page.keyboard.press('Escape'); await page.waitForSelector(JT); await page.click(JY); await page.waitForFunction(() => !document.getElementById('cth'));
    await bukaIsi(); await page.locator('#overlay-root .modal .acts .btn', { hasText: /^Batal$/ }).click(); await page.waitForFunction(() => !document.getElementById('cth')); assert.equal(await page.$('.jtidak'), null, 'tanpa isian tidak bertanya');
    await page.evaluate(() => { S.roleDraft = {}; keluar(); }); await page.waitForSelector(JT); assert.match(await page.textContent('#overlay-root .modal'), /Tetap keluar\?.*Peran & izin belum disimpan/); await page.click(JT); await hilang(page); assert.ok(await page.evaluate(() => !!S.me));
    await page.evaluate(() => { keluar(); }); await page.waitForSelector(JT); await page.click(JY); await page.waitForSelector('#lform', { timeout: 8000 });
    assert.deepEqual(asli, []); assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
