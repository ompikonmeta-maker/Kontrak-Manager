// v5.4.1 · perbaikan review UX putaran 2: pesan Sheet unit jujur, isi sheet "-" dianggap kosong, centang default mati,
// wizard "Dihentikan", menu samping tidak bergeser saat membidik, panel Filter di atas bar pilih, drawer tidak menggulir halaman.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
let chromium = null; try { ({ chromium } = require('playwright')); } catch (e) { /* tanpa browser */ }
const BRIDGE = `<script>/* v5.7.0: tes memakai login mode kucing (form langsung tampil) kecuali diatur lain */try{localStorage.getItem('skm-login-mode')||localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
const URL = 'https://script.google.com/macros/s/AKfycbMANSOL/exec';
function siapkan() {
  const unit = createUnit({ url: URL, secret: 'r', nama: 'Mansol', tabs: { 'Data Mansol': [['No SPK', 'UIC TSAT 21/11', 'UIC TSAT 30/11', 'UPDATE SI', 'Nilai', 'SO'],
    ['KL.0001/TSAT/2026', 'SO-FF', '', '', 'Rp 412.500.000', ''], ['KL.0002/TSAT/2026', 'FF', '', '', '100000000', '4100012345'], ['KL.0003/TSAT/2026', 'SO-FF', '', '', '', '']] } });
  const g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  ok(g.api(t, 'users.simpan', { baru: true, username: 'edo', nama: 'Edo', alias: 'Edo', role: 'STAFF', password: { mode: 'ketik', nilai: 'Sementara2026' } }));
  const te = g.api(null, 'login', { username: 'edo', password: 'Sementara2026' }).data.token; ok(g.api(te, 'gantiPassword', { baru: 'RahasiaEdo2026' }));
  for (const [no, nilai, pic] of [['KL.0001/TSAT/2026', '412500000', 'omPik'], ['KL.0002/TSAT/2026', '100000000', 'omPik'], ['KL.0003/TSAT/2026', '', 'Edo']])
    ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'K', UIC: 'SO-FF', PIC: pic, NilaiKontrak: nilai } } }));
  const kol = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: 'UIC TSAT 30/11' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI' },
    { Field: 'NILAI', Arah: 'BACA', JudulHeader: 'Nilai' }, { Field: 'NO_ORDER', Arah: 'BACA', JudulHeader: 'SO' }];
  const id = ok(g.api(t, 'target.simpan', { target: { Nama: 'Mansol', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'Data Mansol', FilterJudul: 'UIC TSAT 21/11', FilterTeks: 'FF' }, kolom: kol, rahasia: 'r' })).id;
  ok(g.api(t, 'target.tes', { id }));
  unit.ctx.skmPasang();
  ok(g.api(t, 'target.update', { id }));
  return { g, t, unit, id };
}
async function buka(g, user, pw, vp) {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: vp || { width: 1400, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => { await new Promise(r => setTimeout(r, 20)); return JSON.stringify(g.api(...JSON.parse(a))); });
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  try {
    await page.goto('http://skm.test/'); await page.fill('#lu', user); await page.fill('#lp', pw); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 });
  } catch (e) { await browser.close(); throw e; }
  return { browser, page, errors };
}

test('v5.4.1: versi', () => { const { g } = siapkan(); assert.equal(g.ctx.APP.VERSI, '5.20.1'); });

test('Sheet unit: baris ada tapi kolom penanda bukan FF → luarFF (bukan "belum ditemukan"); tetap ada setelah diputus, hilang bila kembali FF', () => {
  const { g, t, unit, id } = siapkan();
  unit.edit('Data Mansol', 4, 2, 'BILLCO', 'x@contoh.co.id');
  ok(g.api(t, 'target.cek', { id }));
  const kid = g.tab('Kontrak').find(k => k.NoKontrak === 'KL.0003/TSAT/2026').KontrakID;
  const r = ok(g.api(t, 'sheet.kontrak', { kid }));
  assert.equal(r.posisi.length, 0);
  assert.deepEqual(r.luarFF.map(z => [z.Nama, z.Tab, z.Baris, z.Nilai, z.Kolom]), [['Mansol', 'Data Mansol', '4', 'BILLCO', 'UIC TSAT 21/11']]);
  assert.equal(ok(g.api(t, 'target.posisi', { kid })).luarFF.length, 1);
  // kontrak lain tidak ikut
  assert.equal(ok(g.api(t, 'sheet.kontrak', { kid: 'K-000001' })).luarFF.length, 0);
  // diputus "tetap FF" → barisnya masih bukan FF, info tetap ditampilkan
  const n = g.tab('Notifikasi').find(x => x.Jenis === 'PINDAH_UIC' && x.KontrakID === kid && x.Untuk === 'admin');
  ok(g.api(t, 'notif.putus', { id: n.NotifID, pilih: 'TETAP_FF' }));
  assert.equal(ok(g.api(t, 'sheet.kontrak', { kid })).luarFF.length, 1);
  // kembali FF → sheet itu punya baris FF lagi → tidak dilaporkan
  unit.edit('Data Mansol', 4, 2, 'SO-FF', 'x@contoh.co.id');
  ok(g.api(t, 'target.cek', { id }));
  assert.equal(ok(g.api(t, 'sheet.kontrak', { kid })).posisi.length, 1);
  assert.equal(ok(g.api(t, 'sheet.kontrak', { kid })).luarFF.length, 0);
});

test('Bisa dilengkapi: isi sheet "-", "N/A", "#N/A", Rp 0 / bukan angka dianggap kosong', () => {
  const { g } = siapkan();
  const f = g.ctx.isiKosongSheet_;
  for (const v of ['', ' ', '-', '--', '–', '—', 'N/A', 'n/a', '#N/A', 'NA', 'null', 'kosong', 'TBD', '.']) assert.equal(f('PELANGGAN', v), true, JSON.stringify(v));
  for (const v of ['0', 'Rp 0', 'abc', 'Rp -']) assert.equal(f('NILAI', v), true, v);
  for (const v of ['PT Mitra', 'A', '2026']) assert.equal(f('PELANGGAN', v), false, v);
  assert.equal(f('NILAI', 'Rp 12.345.000'), false);
});

test('Bisa dilengkapi: nilai "-" di sheet tidak ditawarkan', () => {
  const { g, t, unit, id } = siapkan();
  // KL.0003 belum punya nilai; isi sheet "-" → tidak muncul. Isi angka → muncul.
  unit.tab('Data Mansol').set(4, 5, '-'); ok(g.api(t, 'target.cek', { id }));
  const kid = g.tab('Kontrak').find(k => k.NoKontrak === 'KL.0003/TSAT/2026').KontrakID;
  assert.equal((ok(g.api(t, 'sheet.ringkas', {})).per[kid] || {}).NILAI, undefined);
  unit.tab('Data Mansol').set(4, 5, 'Rp 12.345.000'); ok(g.api(t, 'target.cek', { id }));
  assert.equal(ok(g.api(t, 'sheet.ringkas', {})).per[kid].NILAI[0][0], 'Rp 12.345.000');
});

test('UI v5.4.1: menu samping (v5.6.1: buka dengan klik logo), panel Filter di atas bar, drawer, wizard Dihentikan, Sheet unit', { skip: !chromium, timeout: 120000 }, async () => {
  const { g, t, unit, id } = siapkan();
  unit.edit('Data Mansol', 4, 2, 'BILLCO', 'x@contoh.co.id'); ok(g.api(t, 'target.cek', { id }));
  const { browser, page, errors } = await buka(g, 'admin', 'Rahasia2026', { width: 1300, height: 800 });
  try {
    await page.waitForSelector('.loadov', { state: 'detached', timeout: 15000 }).catch(() => {});
    const terbuka = () => page.$eval('#side', s => s.classList.contains('open'));
    const r = await page.$eval('#rail', e => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + 200 }; });
    // v5.6.1: hover tidak membuka; label pendek di bawah ikon. v5.20.1: label melayang dihapus (menutupi isi halaman)
    await page.hover('[data-go="pengaturan"]'); await page.waitForTimeout(400);
    assert.equal(await terbuka(), false, 'hover tidak membuka');
    assert.equal(await page.$('#railTip'), null); assert.equal(await page.getAttribute('[data-go="pengaturan"]', 'aria-label'), 'Tahap & aturan');
    assert.equal(await page.$eval('[data-go="beranda"] .sl', e => e.textContent), 'Beranda');
    assert.ok(await page.$eval('[data-go="pengaturan"] svg', e => !e.innerHTML.includes('circle cx="12" cy="12" r="3"')), 'ikon Tahap & aturan bukan bentuk matahari');
    // klik logo membuka; isi bergeser; klik menu → pindah halaman dan menu menutup
    const x0 = await page.$eval('#content', e => e.getBoundingClientRect().left);
    await page.click('#railLogo'); await page.waitForTimeout(450); assert.equal(await terbuka(), true, 'logo → terbuka');
    assert.ok(await page.$eval('#content', e => e.getBoundingClientRect().left) > x0 + 100, 'isi ikut bergeser');
    await page.mouse.move(600, r.y, { steps: 4 }); await page.waitForTimeout(900);
    assert.equal(await terbuka(), true, 'kursor keluar menu tidak menutup');
    await page.click('[data-go="laporan"]'); await page.waitForTimeout(400); assert.equal(await terbuka(), false, 'pilih menu → menutup');
    await page.click('#railLogo'); await page.waitForTimeout(300); await page.mouse.click(900, 400); await page.waitForTimeout(300);
    assert.equal(await terbuka(), false, 'klik di luar → menutup');
    await page.click('#railLogo'); await page.waitForTimeout(300); await page.click('#railLogo'); await page.waitForTimeout(300);
    assert.equal(await terbuka(), false, 'klik logo lagi → menutup');
    await page.mouse.move(1250, 780);

    // panel Filter tidak tertutup bar "Centang kontrak…"
    await page.evaluate(() => go('kontrak')); await page.waitForSelector('#kfBtn');
    await page.click('#kfBtn'); await page.waitForSelector('#kfPanel:not([hidden])');
    const tutup = await page.evaluate(() => { const p = document.querySelector('#kfPanel'), b = p.getBoundingClientRect(), out = [];
      for (let y = b.top + 4; y < b.bottom - 4; y += 12) { const e = document.elementFromPoint(b.left + 40, y); if (!p.contains(e)) out.push(Math.round(y) + ':' + e.className); } return out; });
    assert.deepEqual(tutup, [], 'tidak ada bagian panel yang tertindih');
    await page.click('#kfTutup');

    // drawer: gulir berhenti di drawer
    await page.click('tbody tr[data-k]');
    await page.waitForSelector('.dbody');
    assert.equal(await page.$eval('.dbody', e => getComputedStyle(e).overscrollBehaviorY), 'contain');
    assert.ok(!/direct customer/.test(await page.textContent('.drawer')));
    await page.keyboard.press('Escape');

    // kontrak yang barisnya bukan FF: pesan jujur di tab Sheet unit
    const kid = g.tab('Kontrak').find(k => k.NoKontrak === 'KL.0003/TSAT/2026').KontrakID;
    await page.evaluate(k => openDrawer(k), kid); await page.waitForSelector('.drawer [data-dtab="sheet"]');
    await page.click('.drawer [data-dtab="sheet"]');
    await page.waitForFunction(() => /bukan FF/.test(document.querySelector('#dbody').textContent));
    const tx = await page.textContent('#dbody');
    assert.match(tx, /baris 4, tapi UIC TSAT 21\/11 = "BILLCO" \(bukan FF\) → SKM tidak menulis baris ini/);
    assert.ok(!/Belum ditemukan di sheet unit mana pun/.test(tx));
    await page.keyboard.press('Escape');

    // wizard: keluar di tengah → "Dihentikan"
    await page.evaluate(() => bukaBeres()); await page.waitForSelector('#bbMulai');
    await page.click('#bbMulai'); await page.waitForSelector('#bbKeluar'); await page.click('#bbKeluar');
    await page.waitForSelector('.bbdone');
    assert.match(await page.textContent('.bbdone'), /Dihentikan.*0 dilengkapi · 0 dilewati · sisa \d+ kontrak/s);
    assert.ok(!/Selesai/.test(await page.textContent('.bbdone h3')));
    await page.click('#bbTutup');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
