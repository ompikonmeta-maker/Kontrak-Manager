// v5.10.3 · antre simpan: server sibuk → tidak ditolak, browser mengirim ulang sendiri; Log ditulis sesudah kunci dilepas (appendRow).
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 500)); return r.data; };
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  return { g, t };
}

test('server: kunci tidak didapat → SIBUK + antre (belum ada yang ditulis); setelah kunci lepas → tersimpan', () => {
  const { g, t } = siapkan();
  const asli = g.ctx.LockService.getScriptLock;
  g.ctx.LockService.getScriptLock = () => ({ tryLock: () => false, waitLock() {}, hasLock: () => false, releaseLock() {} });
  const r = g.api(t, 'users.simpan', { baru: true, username: 'rizal', nama: 'Rizal Hardi', alias: 'Rizal', role: 'STAFF' });
  assert.equal(r.ok, false); assert.equal(r.kode, 'SIBUK'); assert.equal(r.antre, true);
  assert.equal(g.tab('Users').some(u => u.Username === 'rizal'), false, 'tidak ada yang ditulis');
  g.ctx.LockService.getScriptLock = asli;
  ok(g.api(t, 'users.simpan', { baru: true, username: 'rizal', nama: 'Rizal Hardi', alias: 'Rizal', role: 'STAFF' }));
  assert.ok(g.tab('Users').some(u => u.Username === 'rizal'));
});

test('Log: ≤40 baris ditulis sesudah kunci dilepas lewat appendRow, urut & lengkap; >40 baris tetap lewat jalur berkunci', () => {
  const { g, t } = siapkan();
  for (let i = 1; i <= 3; i++) ok(g.api(t, 'users.simpan', { baru: true, username: 'user' + i, nama: 'User ' + i, alias: 'U' + i, role: 'STAFF' }));
  const L = g.tab('Log').filter(l => l.Aksi === 'BUAT_USER').map(l => l.EntitasID);
  assert.deepEqual(L, ['user1', 'user2', 'user3']);
  // tulis langsung: 3 baris tanpa kunci, lalu 50 baris (berkunci) — semua ada, tidak saling timpa
  const R = g.ctx.Repo;
  for (let i = 0; i < 3; i++) R.tulisLog({ user: 'uji', aksi: 'UJI_KECIL', id: 'k' + i }); R.flushLog();
  for (let i = 0; i < 50; i++) R.tulisLog({ user: 'uji', aksi: 'UJI_BESAR', id: 'b' + i }); R.flushLog();
  for (let i = 0; i < 2; i++) R.tulisLog({ user: 'uji', aksi: 'UJI_KECIL2', id: 'c' + i }); R.flushLog();
  const semua = g.tab('Log');
  assert.equal(semua.filter(l => l.Aksi === 'UJI_KECIL').length, 3);
  assert.equal(semua.filter(l => l.Aksi === 'UJI_BESAR').length, 50);
  assert.equal(semua.filter(l => l.Aksi === 'UJI_KECIL2').length, 2);
  // nol di depan tetap teks (baris berformat teks disiapkan sebelum appendRow)
  R.tulisLog({ user: 'uji', aksi: 'UJI_NOL', lama: '010272' }); R.flushLog();
  assert.equal(g.tab('Log').find(l => l.Aksi === 'UJI_NOL').NilaiLama, '010272');
});

test('UI: aksi simpan saat server sibuk → "Menunggu giliran menyimpan…", dikirim ulang sendiri, lalu tersimpan (tanpa pesan merah)', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = siapkan();
  const BRIDGE = `<script>try{localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.__jedaAntre=0.3;window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
  let sibuk = 0;
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1300, height: 850 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => {
    const arg = JSON.parse(a);
    if (arg[1] === 'users.simpan' && sibuk > 0) { sibuk--; return JSON.stringify({ ok: false, kode: 'SIBUK', pesan: 'Server sedang sibuk', antre: true, siapa: 'aksi gantiPassword, sudah 12 detik' }); }
    return JSON.stringify(g.api(...arg));
  });
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  try {
    await page.goto('http://skm.test/'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 });
    sibuk = 3;
    const hasil = page.evaluate(() => call('users.simpan', { baru: true, username: 'rizal', nama: 'Rizal Hardi', alias: 'Rizal', role: 'STAFF' }).then(() => 'ok', e => 'gagal: ' + e.pesan));
    await page.waitForSelector('#antrePill', { timeout: 5000 });
    assert.match(await page.textContent('#antrePill'), /Menunggu giliran menyimpan/);
    assert.match(await page.textContent('#antrePill'), /Sedang dipakai: aksi gantiPassword/);
    assert.equal(await hasil, 'ok');
    await page.waitForSelector('#antrePill', { state: 'detached', timeout: 5000 });
    assert.equal(sibuk, 0);
    assert.ok(g.tab('Users').some(u => u.Username === 'rizal'));
    // kesalahan biasa (bukan antre) tetap langsung ditolak
    const r2 = await page.evaluate(() => call('users.simpan', { baru: true, username: 'rizal', nama: 'X', role: 'STAFF' }).then(() => 'ok', e => e.kode));
    assert.notEqual(r2, 'ok');
    assert.equal(await page.$('#antrePill'), null);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
