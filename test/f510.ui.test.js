// v5.10.0 · UI kontrak saling terkait: BAKD dari daftar (centang → BAKD / Eksepsi ▾), detail induk (kunci perikatan, tab Kontrak),
// detail kontrak terkait (hanya lihat + Buka / Keluarkan), adendum di form Ubah, kendala BAST Preceding → 4 kotak.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const BRIDGE = `<script>try{localStorage.getItem('skm-login-mode')||localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 500)); return r.data; };
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  for (const no of ['KL.A/2026', 'KL.B/2026', 'KL.C/2026', 'KL.P/2026'])
    ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'Judul ' + no, NamaPelanggan: 'Bank Jateng', EndCustomer: 'Bank Jateng', UIC: 'SO-FF', PIC: 'omPik', NilaiKontrak: '100000000' } } }));
  return { g, t };
}
const KN = (g, no) => g.tab('Kontrak').find(x => x.NoKontrak === no);
async function buka(g) {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1400, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => { await new Promise(r => setTimeout(r, 10)); return JSON.stringify(g.api(...JSON.parse(a))); });
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  try {
    await page.goto('http://skm.test/'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 });
    await page.waitForSelector('.loadov', { state: 'detached', timeout: 15000 }).catch(() => {});
  } catch (e) { await browser.close(); throw e; }
  return { browser, page, errors };
}
const tunggu = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: 8000 });

test('UI v5.10.0: BAKD dari daftar, detail induk & kontrak terkait, adendum, preceding', { skip: !chromium, timeout: 180000 }, async () => {
  const { g } = siapkan();
  const { browser, page, errors } = await buka(g);
  try {
    await page.evaluate(() => go('kontrak')); await page.waitForSelector('tr[data-k]');
    const a = KN(g, 'KL.A/2026').KontrakID, b = KN(g, 'KL.B/2026').KontrakID;
    await page.check(`.rowchk[data-id="${a}"]`); await page.check(`.rowchk[data-id="${b}"]`);
    await page.click('#bulkGrup'); await page.click('text=Buat BAKD / BAST Eksepsi baru…');
    await page.selectOption('.modal [data-g="jenis"]', 'BAKD');
    assert.equal(await page.inputValue('.modal [data-g="nilai"]'), '200.000.000', 'nilai total usulan = jumlah nilai');
    await page.click('.modal .btn.pri');
    await tunggu(page, () => document.querySelector('#sheet-root .dtabs') && /Kontrak/.test(document.querySelector('#sheet-root .dtabs').textContent));
    const ik = g.tab('Kontrak').find(k => k.Grup === 'BAKD');
    assert.ok(ik, 'induk dibuat'); assert.equal(KN(g, 'KL.A/2026').IndukID, ik.KontrakID);
    // induk: BAST terkunci sampai nomor perikatan
    assert.match(await page.textContent('#sheet-root .kunciNote'), /Isi No\. BAKD Perikatan dulu/);
    assert.ok(await page.$eval('#sheet-root .ost:not(.cur)', x => x.disabled));
    assert.equal(await page.$('#sheet-root #addBast'), null);
    await page.click('#sheet-root [data-dtab="anggota"]');
    await tunggu(page, () => document.querySelectorAll('#sheet-root [data-keluar]').length === 2);
    await page.click('#sheet-root #dbody [data-dtab], #sheet-root [data-dtab="detail"]');
    await page.click('#sheet-root #dPerikatan'); await page.fill('.modal #mPer', 'BAKD/77/2026'); await page.click('.modal .btn.pri');
    await tunggu(page, () => !document.querySelector('#sheet-root #dPerikatan') && !document.querySelector('#sheet-root .ost.kunci:not(.closer)'));
    // kontrak terkait: proses hanya dilihat, tombol Buka & Keluarkan
    await page.evaluate(kid => openDrawer(kid), a);
    await tunggu(page, () => /BAST kontrak ini diproses lewat/.test(document.querySelector('#sheet-root').textContent));
    assert.match(await page.textContent('#sheet-root .dhero'), /ikut BAKD-0001/);
    assert.equal(await page.$('#sheet-root .ost'), null, 'tidak ada stepper sendiri');
    assert.ok(await page.$eval('#sheet-root #dpic', x => x.disabled), 'PIC ikut induk');
    assert.ok(await page.isVisible('#sheet-root #dKeluar'));
    // adendum di form Ubah (kontrak bebas)
    const c = KN(g, 'KL.C/2026').KontrakID;
    await page.evaluate(kid => openDrawer(kid), c); await page.waitForSelector('#sheet-root #editK');
    await page.click('#sheet-root #editK'); await page.waitForSelector('#kform-root #fAdd');
    await page.fill('#kform-root #fAdd', 'KL.C-ADD1/2026'); await page.check('#kform-root #fJnADENDUM'); await page.click('#kform-root #kfSave');
    await tunggu(page, () => !document.querySelector('#kform-root'));
    await tunggu(page, kid => { const x = D.base[kid]; return x && x.k.NoKontrak === 'KL.C-ADD1/2026' && !D.antre.length; }, c);
    assert.equal(KN(g, 'KL.C-ADD1/2026').KontrakID, c);
    assert.ok(g.tab('KontrakAlias').some(x => x.KontrakID === c && x.Sumber === 'ADENDUM' && x.NoAsli === 'KL.C/2026'));
    await tunggu(page, () => /Adendum ke-1/.test(document.querySelector('#sheet-root .dhero').textContent));
    // kendala BAST Preceding → 4 kotak → kontrak preceding baru
    const p = KN(g, 'KL.P/2026').KontrakID;
    await page.evaluate(kid => openDrawer(kid), p);
    await tunggu(page, () => /KL\.P\/2026/.test(document.querySelector('#sheet-root .dhero').textContent) && document.querySelector('#sheet-root #dkend'));
    await page.selectOption('#sheet-root #dkend', 'BAST_PRECEDING');
    await page.waitForSelector('.modal #pNo');
    await page.fill('.modal #pNo', 'KL.PRE/2025'); await page.fill('.modal #pTahun', '2025'); await page.click('.modal .btn.pri');
    await page.waitForSelector('.modal #pNo', { state: 'detached', timeout: 10000 });
    await tunggu(page, () => /BAST kontrak ini diproses lewat/.test(document.querySelector('#sheet-root').textContent) && /KL\.P\/2026/.test(document.querySelector('#sheet-root .dhero').textContent));
    const pre = KN(g, 'KL.PRE/2025'); assert.ok(pre, JSON.stringify(g.tab('Kontrak').map(x => [x.KontrakID, x.NoKontrak, x.IndukID, x.Ikut])) + ' | ' + await page.evaluate(() => Object.values(D.base).map(x => x.k.KontrakID + ':' + x.k.NoKontrak + ':' + x.k.IndukID).join(','))); assert.equal(KN(g, 'KL.P/2026').IndukID, pre.KontrakID);
    assert.match(await page.textContent('#sheet-root .dhero'), /ikut preceding KL\.PRE\/2025/);
    await page.evaluate(kid => openDrawer(kid), pre.KontrakID);
    await tunggu(page, () => /Kontrak baru · preceding/.test(document.querySelector('#sheet-root .dhero').textContent));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
