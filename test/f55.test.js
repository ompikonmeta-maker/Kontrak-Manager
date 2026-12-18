// v5.5.0 · Mockup UI4: satu skala aging (AGING_MENDEKATI_PERSEN), Config per kelompok (config.list), format tanggal tglId/wkt,
// laporan 3+3 + rincian terdaftar, tampilan HP (menu bawah berlabel, lonceng tetap di kepala).
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium = null; try { ({ chromium } = require('playwright')); } catch (e) { /* tanpa browser */ }
const BRIDGE = `<script>/* v5.7.0: tes memakai login mode kucing (form langsung tampil) kecuali diatur lain */try{localStorage.getItem('skm-login-mode')||localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  for (const [no, nilai] of [['KL.0001/TSAT/2026', '412500000'], ['KL.0002/TSAT/2026', '100000000']])
    ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'K', UIC: 'SO-FF', PIC: 'omPik', NilaiKontrak: nilai } } }));
  return { g, t };
}

test('v5.5.0: versi & skema tetap', () => { const { g } = siapkan(); assert.equal(g.ctx.APP.VERSI, '5.12.0'); });

test('v5.5.0: AGING_MENDEKATI_PERSEN — default 75, batas 50–95, baris Config ditambah bila belum ada', () => {
  const { g, t } = siapkan();
  // DB lama: hapus baris AGING_MENDEKATI_PERSEN (tidak ada migrasi skema)
  const sh = g.db().getSheetByName('Config'), r = sh.data.findIndex(x => x[0] === 'AGING_MENDEKATI_PERSEN');
  if (r >= 0) sh.deleteRow(r + 1);
  const L = ok(g.api(t, 'config.list')).config, a = L.find(x => x.key === 'AGING_MENDEKATI_PERSEN');
  assert.ok(a, 'config.list memuat key baru walau belum ada di DB'); assert.equal(String(a.nilai), '75');
  assert.equal(g.api(t, 'config.simpan', { key: 'AGING_MENDEKATI_PERSEN', nilai: '40' }).ok, false, 'di bawah 50 ditolak');
  assert.equal(g.api(t, 'config.simpan', { key: 'AGING_MENDEKATI_PERSEN', nilai: '99' }).ok, false, 'di atas 95 ditolak');
  ok(g.api(t, 'config.simpan', { key: 'AGING_MENDEKATI_PERSEN', nilai: '80' }));
  assert.ok(sh.data.some(x => x[0] === 'AGING_MENDEKATI_PERSEN' && String(x[1]) === '80'), 'baris ditambahkan ke tab Config');
  assert.equal(String(ok(g.api(t, 'config.list')).config.find(x => x.key === 'AGING_MENDEKATI_PERSEN').nilai), '80');
});

test('v5.5.0: laporan — rincian terdaftar menjumlah pas, seri punya impor', () => {
  const { g, t } = siapkan();
  const th = new Date().getFullYear();
  const d0 = ok(g.api(t, 'laporan.buat', { periode: { jenis: 'TAHUN', tahun: th }, filter: {} })), L = d0.laporan || d0;
  const R = L.ringkas, d = R.terdaftar;
  assert.ok(d, 'ringkas.terdaftar ada');
  assert.equal(d.open + d.close + d.cancel + d.arsip, R.totalKontrak);
  assert.equal(L.seri.impor.length, L.seri.label.length);
});

test('UI v5.5.0: kelasAging, tanggal, laporan 3+3, HP: menu bawah berlabel + lonceng tetap', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = siapkan();
  const browser = await chromium.launch(), errors = [];
  try {
    const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
    const buka = async vp => {
      const page = await browser.newPage({ viewport: vp }); page.on('pageerror', e => errors.push(e.message));
      await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
      await page.exposeFunction('__gas', async (k, a) => { await new Promise(r => setTimeout(r, 10)); return JSON.stringify(g.api(...JSON.parse(a))); });
      await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
      await page.goto('http://skm.test/'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
      await page.waitForSelector('.kpis', { timeout: 20000 });
      return page;
    };
    const page = await buka({ width: 1400, height: 900 });
    const r = await page.evaluate(() => ({
      a: [kelasAging(5, 10), kelasAging(8, 10), kelasAging(10, 10), kelasAging(11, 10)],
      tg: tglId('2026-12-11'), lbl: LABEL_AGING,
      w: [wkt(new Date().toISOString()).startsWith('Hari ini'), wkt('')]
    }));
    assert.deepEqual(r.a, ['fresh', 'stale', 'stale', 'cold'], '75%: 8 dari 10 = mendekati; 11 > 10 = lewat');
    assert.equal(r.tg, '11 Des 2026'); assert.equal(r.lbl.cold, 'Lewat batas'); assert.equal(r.w[0], true);
    // laporan: 3 + 3 kartu, tanpa catatan "Kolom … disembunyikan"
    await page.click('[data-go="laporan"]'); await page.waitForSelector('.lp-kpis', { timeout: 20000 });
    assert.equal(await page.$$eval('.lp-kpis .kpi', e => e.length), 6);
    assert.doesNotMatch(await page.textContent('.lp-doc'), /disembunyikan/);
    await page.close();
    // HP 390: menu bawah berlabel, lonceng tampil, tombol tema pindah ke Lainnya
    const hp = await buka({ width: 390, height: 844 });
    assert.ok(await hp.isVisible('#bellBtn'), 'lonceng tetap di kepala HP (Q5)');
    assert.equal(await hp.isVisible('#themeBtn'), false, 'tombol tema tidak di kepala HP');
    const lbl = await hp.$$eval('.bnav button small', e => e.map(x => x.textContent));
    assert.ok(lbl.includes('Kontrak') && lbl.includes('Lainnya'), lbl.join(','));
    assert.equal(await hp.$$eval('.bkpis > .kpi', e => e.filter(x => getComputedStyle(x).display !== 'none').length), 4, '4 kartu ringkasan di HP');
    const lebar = await hp.evaluate(() => document.documentElement.scrollWidth); assert.ok(lebar <= 390, 'tidak ada gulir samping: ' + lebar);
    await hp.click('[data-bgo="lain"]'); await hp.waitForSelector('[data-mtema]');
    await hp.close();
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
