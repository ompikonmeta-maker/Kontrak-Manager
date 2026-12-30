// v5.12.0 · Review UX 3: Update SI dikelompokkan, umur di tahap satu sumber, tanggal tidak mentah, teks dirapikan.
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

test('server v5.12.0 (2.1): sel tanggal (bukan teks) dibaca sebagai yyyy-MM-dd[ HH:mm:ss], bukan "Mon Dec 14 … GMT"', () => {
  const { g } = siapkan(), R = g.ctx.Repo;
  R.besarTambah('Kontrak', [{ KontrakID: 'K-000777', NoKontrak: 'TGL-1', CreatedAt: '2026-12-14 19:09:07' }]);
  const sh = R.besarSheet('Kontrak'), h = R.header('Kontrak'), col = h.indexOf('CreatedAt'), ri = sh.data.findIndex(r => r && r[0] === 'K-000777');
  sh.data[ri][col] = new Date(Date.UTC(2026, 11, 14, 12, 9, 7));          // 19:09:07 WIB
  sh.data[ri][h.indexOf('TglClose')] = new Date(Date.UTC(2026, 0, 0, 17)); // 00:00 WIB 1 Jan 2026 → tanpa jam
  const k = R.semua('Kontrak').find(x => x.KontrakID === 'K-000777');
  assert.equal(k.CreatedAt, '2026-12-14 19:09:07');
  assert.equal(k.TglClose, '2026-01-01');
  assert.equal(g.ctx.APP.VERSI, '5.21.0');
});

test('UI v5.12.0: kelompok Update SI, nama BAST, catatan log, tanggal, migrasi, menu', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = siapkan();
  const BRIDGE = `<script>try{localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.__jedaAntre=0.3;window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1300, height: 850 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  try {
    await page.goto('http://skm.test/'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 });
    const r = await page.evaluate(() => ({
      si: ['BAST DONE tanggal 19/02/2026', 'BAST DONE', 'Menunggu TTD; BAST DONE tanggal 05/03/2026', 'BAST diproses dengan BAKD BAKD-0001 tahap BAST DONE tanggal 01/03/2026',
        'BAST Preceding EL1/2025 kendala Menunggu TTD; BAST DONE tanggal 01/03/2026', KD.LABEL_TANPA_BAST, 'Review customer; catatan bebas'].map(kelompokSI),
      bast: [namaBast('K-000010-B1'), namaBast('K-000010-B12'), namaBast('X')],
      cat: [catatanLog({ aksi: 'BUAT_KONTRAK', catatan: 'upload Excel SKM Log BAST 2026.xlsx baris 14; PIC Akhmad · bantu (PIC Akhmad)' }), catatanLog({ aksi: 'BAKU_CUSTOMER', catatan: 'pakai nama baku yang sudah ada' })],
      kal: [kalimatLog({ aksi: 'BUAT_KONTRAK', catatan: 'upload Excel a.xlsx baris 2' }, 'K-1'), kalimatLog({ aksi: 'BAKU_CUSTOMER', field: 'Customer baku', lama: 'Telkom DCS', baru: 'Telkom DCS', catatan: 'pakai nama baku yang sudah ada' }, 'K-1'),
        kalimatLog({ aksi: 'UBAH_BAST', field: 'TglBastDone', id: 'K-1-B1', lama: '2026-01-01', baru: 'Mon Dec 15 2025 19:09:07 GMT+0700 (Western Indonesia Time)' }, 'K-1')],
      tgl: [wkt('Mon Dec 14 2025 19:09:07 GMT+0700 (Western Indonesia Time)'), tglId('Thu Jan 01 2026 00:00:00 GMT+0700')],
      bb: kalimatLog({ aksi: 'BUAT_BAST', id: 'K-1-B1', baru: 'BAA' }, 'K-1'), link: linkMenuSheet(),
      mig: [ringkasMigrasi(['Tab A dibuat (3 kolom)', 'Tab Kontrak: kolom ditambah X, Y', 'Tab BAST: kolom ditambah Z']), ringkasMigrasi([])],
      menu: menuList().filter(Array.isArray).map(x => x[1]), pendek: [MENU_PENDEK.beranda, MENU_PENDEK.gsheet, MENU_PENDEK.users, MENU_PENDEK.role]
    }));
    assert.deepEqual(r.si, ['BAST Done', 'BAST Done', 'Menunggu TTD', 'BAST Done', 'Menunggu TTD', 'Sedang dikonfirmasi ke stakeholder terkait', 'Review customer']);
    assert.deepEqual(r.bast, ['BAST 1', 'BAST 12', 'X']);
    assert.equal(r.cat[0], 'SKM Log BAST 2026.xlsx, baris 14 · dibantu, PIC Akhmad');
    assert.equal(r.cat[1], '');
    assert.equal(r.kal[0], 'membuat kontrak dari file Excel');
    assert.match(r.kal[1], /^menyamakan nama customer ke nama baku <b>Telkom DCS<\/b>$/);
    assert.equal(r.kal[2], 'mengubah TglBastDone BAST 1: 1 Jan 2026 → 15 Des 2025, 19:09');
    assert.deepEqual(r.tgl, ['14 Des 2025, 19:09', '1 Jan 2026']);
    assert.equal(r.bb, 'membuat BAST 1 (BAA)');   // v5.12.1
    assert.match(r.link, /data-go2="gsheet">Sheet unit</);
    assert.deepEqual(r.mig, ['1 tab baru, kolom baru di 2 tab', 'tidak ada perubahan tab']);
    assert.ok(r.menu.includes('Sheet unit') && r.menu.includes('Pengguna') && r.menu.includes('Peran & izin') && !r.menu.includes('Users'), r.menu.join());
    assert.deepEqual(r.pendek, ['Beranda', 'Sheet unit', 'Pengguna', 'Peran']);
    // Dashboard: kartu BAST OPEN menjelaskan bedanya; subjudul penjelasan sistem hilang; ⓘ FF/UIC ada
    const kpi = await page.$$eval('.kpi', e => e.map(x => x.textContent));
    assert.ok(kpi.some(x => /BAST Open/.test(x) && /tiap kontrak punya 1 BAST|lebih dari 1 BAST/.test(x)), kpi.join(' | '));
    assert.equal(await page.$$eval('#content small.muted', e => e.filter(x => /ber-BAST|dihitung per kontrak/.test(x.textContent)).length), 0);
    assert.match(await page.innerHTML('#content'), /Unit Fulfillment/);
    // Sistem: nama tab database hanya di Detail teknis
    await page.evaluate(() => go('sistem')); await page.waitForTimeout(800);
    const sis = await page.evaluate(() => { const c = document.querySelector('#content'); const d = [...c.querySelectorAll('details.dtek')]; d.forEach(x => x.remove()); return { dtek: d.length, teks: c.textContent }; });
    if (sis.dtek) assert.doesNotMatch(sis.teks, /Ref_Role|_Meta/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('v5.12.1 (Review UX 4): tidak ada sisa "aging", "menu Google Sheet", "di-update", "Config" di teks pengguna', () => {
  const { g } = siapkan(), h = g.ctx.UI_HTML;
  for (const t of ['batas aging', 'Aging terus', 'menu <b>Google Sheet</b>', 'menu Google Sheet', "'di-update'", 'sebelum di-update', "['config', 'Config']", '<h2>Config</h2>', 'Antrian kosong.', 'BAST ${pd(l.id)}'])
    assert.ok(!h.includes(t), 'masih ada: ' + t);
  for (const t of ['linkMenuSheet', 'Akan ditulis ke sheet seperti ini', 'Kontrak baru dari sheet unit akan muncul di sini', "['config', 'Pengaturan']", 'membantu ${t.u.bantu}</div>'])
    assert.ok(h.includes(t), 'belum ada: ' + t);
});
