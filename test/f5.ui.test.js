// F5 UI · v4.8.0: halaman Laporan (periode, KPI, grafik, daftar, unduh), Export xlsx di Kontrak & Log, Sistem › Backup (sekarang, jadwal, pulihkan),
// notif laporan tahunan, Ctrl+K, tampilan ponsel.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const BRIDGE = `<script>/* v5.7.0: tes memakai login mode kucing (form langsung tampil) kecuali diatur lain */try{localStorage.getItem('skm-login-mode')||localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 600)); return r.data; };
const HARI = 864e5;
const OUT = process.env.SKM_SHOT || '';
const foto = (page, nama, full) => OUT ? page.screenshot({ path: OUT + '/f5-' + nama + '.png', fullPage: !!full }) : null;

test('UI F5: Laporan, Export xlsx, Backup & Pulihkan, Log export, notif laporan tahunan', { skip: !chromium, timeout: 180000 }, async () => {
  const g = createGas(); if (new Date(Date.now() + 9 * 36e5 + 2 * HARI).getUTCFullYear() !== new Date(Date.now() + 7 * 36e5).getUTCFullYear()) g.clock.tambah(-10 * HARI);   // jam tiruan maju 2 hari di bawah: 30–31 Des jangan sampai melompat tahun
  g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  let t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  const hariIni = () => g.ctx.Utilities.formatDate(new g.ctx.Date(), 'Asia/Jakarta', 'yyyy-MM-dd'), th = hariIni().slice(0, 4);
  const K = kid => g.tab('Kontrak').find(x => x.KontrakID === kid), bast = kid => g.tab('BAST').find(b => b.KontrakID === kid);
  const kop = (kid, op, data) => ok(g.api(t, 'kontrak.op', { op, kid, versi: K(kid).Version, bundle: { bast: g.tab('BAST').filter(b => b.KontrakID === kid), order: [], kend: g.tab('Kendala').filter(x => x.KontrakID === kid), alias: [] }, data }));
  for (const [no, seg] of [['KL.0001/2026', 'ENS'], ['KL.0002/2026', 'ENS'], ['KL.0003/2026', 'GOS']])
    ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'Judul ' + no, UIC: 'SO-FF', Segment: seg, NamaPelanggan: 'Bank Jateng', EndCustomer: 'Bank Jateng', NilaiKontrak: '1000000', PIC: 'omPik' }, buatBast: true } }));
  g.clock.tambah(2 * HARI); t = g.api(null, 'login', { username: 'admin', password: 'Rahasia2026' }).data.token;
  kop('K-000001', 'bast.tahap', { id: bast('K-000001').BASTID, ke: 'BAST_DONE', TglBastDone: hariIni() });
  kop('K-000001', 'bast.tahap', { id: bast('K-000001').BASTID, ke: 'TAKEOUT', TglBastDone: '2026-01-05', TglSertimAR: hariIni(), PenerimaAR: 'Rina AR' });
  kop('K-000002', 'kendala.pilih', { Jenis: 'CANCEL', UpdateDetil: 'customer batal' });
  g.ctx.laporanTahunanOtomatis_(Number(th));   // notif LAPORAN_SIAP (biasanya 1 Januari untuk tahun lalu)

  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await page.exposeFunction('__gas', async (k, a) => { await new Promise(r => setTimeout(r, 20)); return JSON.stringify(g.api(...JSON.parse(a))); });
    const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
    await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
    await page.goto('http://skm.test/'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 });
    await page.evaluate(y => { S.lp = lpAwal(); S.lp.tahun = +y; }, th);   // tahun server tiruan (jam browser bisa beda)

    // 1 · menu Laporan → Buat laporan tahunan
    await page.click('[data-go="laporan"]'); await page.waitForSelector('.lp-kpis', { timeout: 20000 });   // v5.4.0: langsung dibuat saat dibuka
    const kpi = await page.$$eval('.lp-kpis .kpi', els => els.map(e => e.querySelector('.l').textContent + '=' + e.querySelector('.v').textContent));
    assert.ok(kpi.includes('Masuk=3'), kpi.join(' | ')); assert.ok(kpi.includes('Selesai (CLOSE)=1'), kpi.join(' | '));
    assert.ok(kpi.some(x => /^Keluar dari FF .*=1$/.test(x)), kpi.join(' | '));  assert.ok(kpi.includes('BAST Done=1'), kpi.join(' | '));   // v5.12.1: label Keluar dari FF punya ⓘ
    // v5.5.0 (2D): rincian terdaftar menjumlah pas
    const tdf = await page.$eval('.lp-kpis .kpi', e => [e.querySelector('.v').textContent, e.querySelector('.s').textContent]);
    assert.equal(tdf[1].match(/\d+/g).reduce((a, x) => a + +x, 0), +tdf[0], 'rincian terdaftar = total: ' + tdf.join(' / '));
    // v5.4.0: kartu Rata-rata disembunyikan bila belum ada data (rata-rata mulai RATA_MULAI 2027) → 6 kartu + catatan
    assert.equal(kpi.length, 6, 'v5.5.0: 3 + 3 kartu'); assert.ok(kpi.some(x => /^Nilai selesai=Rp 1 jt$/.test(x)) && !kpi.some(x => /^Rata-rata/.test(x)), kpi.join(' | '));
    // v5.9.0 (4D): RATA_MULAI dihapus; rata-rata ikut tanggal dokumen, kontrak susulan tidak ikut
    assert.match(await page.textContent('.lp-cat'), /Rata-rata pengurusan BAST: belum cukup data \(baru 1 kontrak, minimal 5\)\./);   // v5.12.0 (1.4)
    assert.match(await page.textContent('.lp-doc h2'), new RegExp('Laporan Tahunan ' + th));
    const nBln = await page.$$eval('#lpCh rect.hit', r => r.length);   // v5.4.0: grafik mulai bulan pertama ada data
    assert.ok(nBln >= 1 && nBln <= 12, 'grafik tahunan: 1–12 bulan, dapat ' + nBln);
    assert.match(await page.textContent('.lp-doc'), /KL\.0001\/2026/);                       // daftar selesai
    await foto(page, 'laporan', true);
    await page.click('[data-lpd="keluar"]'); assert.match(await page.textContent('.lp-doc'), /KL\.0002\/2026/);
    await page.click('[data-lpk="segment"]'); assert.match(await page.textContent('.lp-doc'), /GOS/);
    // unduh xlsx
    let [dl] = await Promise.all([page.waitForEvent('download'), page.click('#lpUnduh')]);
    assert.equal(dl.suggestedFilename(), 'SKM_Laporan_' + th + '_Tahunan.xlsx');
    // filter Segment GOS → hanya 1 masuk
    await page.click('#lpF'); await page.selectOption('[data-lpf="segment"]', 'GOS'); await page.click('#lpFGo');
    await page.waitForFunction(() => !S.lp.memuat && /Segment: GOS/.test((document.querySelector('.lp-head') || {}).textContent || ''), null, { timeout: 20000 });
    assert.equal(await page.textContent('.lp-kpis .kpi:first-child .v'), '1');
    assert.match(await page.textContent('.lp-head'), /Segment: GOS/);
    // triwulan: tombol Q; periode belum dimulai → pesan
    await page.click('[data-lprm="segment"]');   // hapus filter lewat pil
    await page.click('[data-lpj="TRIWULAN"]'); await page.waitForSelector('[data-lpq="4"]');
    await page.evaluate(() => { S.lp.tahun = S.lp.tahun + 1; }); await page.click('[data-lpq="1"]');
    await page.waitForSelector('#lpHasil .note.crit', { timeout: 20000 }); assert.match(await page.textContent('#lpHasil'), /belum dimulai/);
    // klik baris daftar → detail kontrak
    await page.click('[data-lpj="TAHUN"]'); await page.evaluate(y => { S.lp.tahun = +y; }, th); await page.click('#lpBuat'); await page.waitForSelector('.lp-kpis');
    await page.click('[data-lpd="selesai"]'); await page.click('[data-lpk-id="K-000001"]'); await page.waitForSelector('.drawer'); await page.keyboard.press('Escape');

    // 2 · Kontrak › Export xlsx (modal: hasil filter / semua aktif)
    await page.click('[data-go="kontrak"]'); await page.waitForSelector('#kExport');
    await page.click('#kExport'); await page.waitForSelector('.modal [name=excak]');
    assert.match(await page.textContent('.modal'), /Hasil filter sekarang/); await foto(page, 'export');
    await page.check('.modal [name=excak][value=aktif]'); await page.check('.modal [data-extab="Kendala"]');
    [dl] = await Promise.all([page.waitForEvent('download'), page.click('.modal .btn.pri')]);
    assert.match(dl.suggestedFilename(), /^SKM_Kontrak_\d{4}-\d{2}-\d{2}_\d{4}\.xlsx$/);

    // 3 · Ctrl+K: perintah Laporan & Export
    await page.keyboard.press('Control+k'); await page.fill('#palq', 'Export kontrak');
    assert.match(await page.textContent('#palr'), /Export kontrak ke Excel/); await page.keyboard.press('Escape');

    // 4 · notif laporan tahunan → halaman Laporan tahun itu
    await page.click('#bellBtn'); await page.waitForSelector('.notif-i');
    assert.match(await page.textContent('#notifPanel'), /Laporan tahunan .* siap/); assert.ok(await page.$('#notifPanel [data-nlink]'), 'tombol Buka file di Drive');
    await page.click('#notifPanel .notif-i:has-text("Laporan tahunan") b'); await page.waitForSelector('.lp-kpis');
    assert.match(await page.textContent('.lp-doc h2'), new RegExp('Laporan Tahunan ' + th));

    // 5 · Log audit › Export xlsx
    await page.click('[data-go="sistem"]'); await page.click('[data-systab="backup"]'); await page.waitForSelector('#bkSlot #bkJalan'); await page.click('[data-systab="arsip"]');
    await page.click('[data-go2="log"]'); await page.waitForSelector('#logExp');
    [dl] = await Promise.all([page.waitForEvent('download'), page.click('#logExp')]);
    assert.equal(dl.suggestedFilename(), 'SKM_Log_30-hari.xlsx');

    // 6 · Sistem › Backup: sekarang, jadwal, pulihkan
    await page.click('[data-go2="sistem"]'); await page.click('[data-systab="backup"]'); await page.waitForSelector('#bkSlot #bkJalan');
    assert.match(await page.textContent('#bkSlot'), /belum pernah/); assert.match(await page.textContent('#bkSlot'), /terpasang/);
    await page.click('#bkJalan'); await page.waitForSelector('.toast:has-text("Backup selesai")');
    await page.waitForSelector('#bkSlot [data-bkpulih]'); assert.match(await page.textContent('#bkSlot'), /● OK/);
    await page.selectOption('#bkHari', 'SABTU'); await page.fill('#bkSimpan', '5'); await page.click('#bkJadwal'); await page.waitForSelector('.toast:has-text("Jadwal backup disimpan")');
    assert.equal(g.tab('Config').find(c => c.Key === 'BACKUP_HARI').Nilai, 'SABTU'); assert.equal(g.tab('Config').find(c => c.Key === 'BACKUP_SIMPAN').Nilai, '5');
    await page.waitForSelector('#bkSlot:has-text("dari maks. 5")'); await page.$eval('#bkSlot', e => e.scrollIntoView()); await foto(page, 'backup');
    // pulihkan: tanpa ketik PULIHKAN → ditolak di jendela
    await page.click('#bkSlot [data-bkpulih]'); await page.waitForSelector('.modal #pkKonf');
    await page.click('.modal .btn.pri'); assert.match(await page.textContent('#pkErr'), /Ketik PULIHKAN/);
    await page.fill('.modal #pkKonf', 'pulihkan'); await page.click('.modal .btn.pri');
    await page.waitForSelector('#lu', { timeout: 15000 });   // semua sesi berakhir → layar masuk
    assert.match(await page.textContent('body'), /Database dipulihkan dari SKM_DB_/);

    // 7 · ponsel: halaman Laporan tidak melebar
    await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn'); await page.waitForSelector('.kpis', { timeout: 20000 });
    await page.setViewportSize({ width: 390, height: 800 });
    await page.evaluate(y => { S.lp = lpAwal(); S.lp.tahun = +y; go('laporan'); }, th); await page.click('#lpBuat'); await page.waitForSelector('.lp-kpis');
    await foto(page, 'ponsel', true);
    const lebar = await page.evaluate(() => document.documentElement.scrollWidth); assert.ok(lebar <= 392, 'lebar halaman ponsel ' + lebar);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
