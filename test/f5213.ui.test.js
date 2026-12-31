// v5.21.3: label status & umur kontrak yang ikut kelompok / preceding mengikuti induknya (laporan pengguna: preceding Closed, kontrak EX masih tertulis Open).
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
  for (const no of ['TEL.77/2024', 'EX TEL.77/2024', 'KL.A/2026', 'KL.B/2026'])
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

const K = (g, kid) => g.tab('Kontrak').find(x => x.KontrakID === kid);
const kop = (g, t, no, op, data) => { const k = KN(g, no), i = k.KontrakID, a = n => g.tab(n).filter(x => x.KontrakID === i); return ok(g.api(t, 'kontrak.op', { op, kid: i, versi: k.Version, bundle: { bast: a('BAST'), order: [], kend: a('Kendala'), alias: [] }, data })); };
const closed = (g, t, no) => kop(g, t, no, 'bast.tahap', { id: g.tab('BAST').find(x => x.KontrakID === KN(g, no).KontrakID).BASTID, ke: 'TAKEOUT', TglBastDone: '2026-10-03', TglSertimAR: '2026-10-10', PenerimaAR: 'Rina' });

test('KD.statusKontrak: kontrak yang ikut induk memakai status tersimpan, bukan BAST sendiri', () => {
  const KD = require('../src/shared/kd.js'), ref = { T: { A: { Kode: 'A' }, Z: { Kode: 'Z', Penutup: true } } }, b = (st, kode, ik) => ({ k: { StatusKontrak: st, IndukID: ik, JumlahLokasi: '3', SisaLokasi: '1' }, bast: [{ KodeTahap: kode }] });
  assert.deepEqual(KD.statusKontrak(b('CLOSE', 'A', 'K-1'), ref), { status: 'CLOSE', menunggu: false, sisa: '1' }); assert.equal(KD.statusKontrak(b('OPEN', 'Z', 'K-1'), ref).status, 'OPEN');
  assert.equal(KD.statusKontrak(b('CLOSE', 'A', ''), ref).status, 'OPEN');
});
test('pemeriksaan pagi: BAST dan kendala kontrak yang ikut preceding tidak ditagih lagi; induknya tetap', () => {
  const { g, t } = siapkan(), ex = KN(g, 'EX TEL.77/2024').KontrakID, pre = KN(g, 'TEL.77/2024').KontrakID, R = g.ctx.Repo;
  ok(g.api(t, 'preceding.atur', { kid: ex, no: 'TEL.77/2024' }));
  g.tab('BAST').forEach(b => R.besarTulis('BAST', Object.assign({}, b, { TglTahapMulai: '2026-01-01' }))); g.tab('Kendala').forEach(x => R.besarTulis('Kendala', Object.assign({}, x, { Mulai: '2026-01-01 08:00:00' })));
  ok(g.api(t, 'scan.jalankan', {})); const n = g.tab('Notifikasi').filter(x => x.Jenis === 'PERLU_PERHATIAN').map(x => x.KontrakID);
  assert.ok(n.includes(pre), 'induk ditagih'); assert.ok(!n.includes(ex), 'pengikut tidak ditagih');
});
test('UI: preceding Closed → label kontrak EX Closed di daftar, kartu HP, dan detail; umur ikut induk', { skip: !chromium, timeout: 180000 }, async () => {
  const { g, t } = siapkan(), ex = KN(g, 'EX TEL.77/2024').KontrakID, a = KN(g, 'KL.A/2026').KontrakID, b = KN(g, 'KL.B/2026').KontrakID, R = g.ctx.Repo;
  closed(g, t, 'TEL.77/2024'); ok(g.api(t, 'preceding.atur', { kid: ex, no: 'TEL.77/2024' }));   // kasus pengguna: preceding sudah Closed saat ditautkan
  R.besarTulis('BAST', Object.assign({}, g.tab('BAST').find(x => x.KontrakID === b), { TglTahapMulai: '2026-01-01' })); ok(g.api(t, 'preceding.atur', { kid: a, no: 'KL.B/2026' }));   // induk masih jalan & lewat batas
  assert.equal(K(g, ex).StatusKontrak, 'CLOSE'); const { browser, page, errors } = await buka(g);
  try {
    await page.evaluate(() => { S.kf.st = ''; go('kontrak'); }); await page.waitForSelector(`tr[data-k="${ex}"]`);
    const baris = id => page.$$eval(`tr[data-k="${id}"] td`, l => l.map(x => x.textContent.trim())), x = await baris(ex);
    if (process.env.FOTO) await page.screenshot({ path: process.env.FOTO + '-l.png' });
    assert.ok(x.includes('Closed'), x.join(' | ')); assert.ok(!x.some(v => v === 'Open' || /^\d+ hari$/.test(v)), x.join(' | '));
    const [ua, ub] = [await baris(a), await baris(b)].map(l => l.find(v => /^\d+ hari$/.test(v))); assert.ok(ub && ua === ub, ua + ' = ' + ub);
    assert.deepEqual(await page.evaluate(([e, i, j]) => { const z = kontrak(e); return [statusPill(z).includes('Closed'), agingKontrak(z), bastLewat(kontrak(i)).length, bastLewat(kontrak(j)).length, parsialJalan(z)]; }, [ex, a, b]), [true, null, 0, 1, false]);
    await page.evaluate(id => openDrawer(id), ex); await page.waitForSelector('#sheet-root .dhero'); const h = await page.textContent('#sheet-root .dhero'); assert.match(h, /Closed/); assert.match(h, /ikut preceding TEL\.77\/2024/); assert.doesNotMatch(h, /Open/);
    await page.evaluate(() => closeDrawer()); await page.setViewportSize({ width: 390, height: 800 }); await page.waitForSelector(`[data-kc="${ex}"]`, { state: 'visible' }); assert.match(await page.textContent(`[data-kc="${ex}"]`), /Closed/);
    if (process.env.FOTO) await page.screenshot({ path: process.env.FOTO + '-h.png' }); assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
