// v5.20.1 · perbaikan Bagian A dari analisa UI/UX: angka antarhalaman, alarm, kartu Beranda, batang Takeout, bar aksi, layar sempit.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { createGas } = require('./helpers/fakegas'); const { createUnit } = require('./helpers/fakeunit'); const { chromium } = require('playwright');
const BRIDGE = fs.readFileSync(path.join(__dirname, 'f4a.ui.test.js'), 'utf8').match(/const BRIDGE = `([\s\S]*?)`;/)[1].replace(/\\\//g, '/');
const URL = 'https://script.google.com/macros/s/AKfycbUNIT_X/exec', RAH = 'rahasia-sangat-khusus-77', N = 34, NA = 28;
const ok = r => { assert.ok(r.ok, JSON.stringify(r).slice(0, 400)); return r.data; };

/** N kontrak biasa + kelompok BAST Eksepsi (2 kontrak, Sertim bulan lalu, ditutup hari ini) + 1 kontrak CANCEL (arsip) yang BAST-nya masih jalan + NA alarm "diubah di luar SKM". */
function siapkan() {
  const rows = [['NO', 'NOMOR WO', 'UPDATE SI', 'UIC']]; for (let i = 1; i <= N; i++) rows.push([i, `KL.${String(i).padStart(3, '0')}/HK.810/DES-0${i % 10}/2026`, i <= NA ? 'tulisan unit lain ' + i : '', 'SO-FF']);
  const unit = createUnit({ url: URL, secret: RAH, nama: 'Billcom 2026', tabs: { DATA: rows } }), g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }); g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' });
  const hari = g.ctx.hariIni_(), y = +hari.slice(0, 4), m = +hari.slice(5, 7), lalu = m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0');
  const K = kid => g.tab('Kontrak').find(x => x.KontrakID === kid), B = kid => g.tab('BAST').filter(b => b.KontrakID === kid);
  const kop = (kid, op, data) => g.api(t, 'kontrak.op', { op, kid, versi: K(kid).Version, bundle: { bast: B(kid), order: [], kend: g.tab('Kendala').filter(x => x.KontrakID === kid), alias: g.tab('KontrakAlias').filter(x => x.KontrakID === kid) }, data });
  const buat = (f, tahapAwal) => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: Object.assign({ JudulKontrak: 'J' }, f), tahapAwal } })).bundle.k.KontrakID;
  const id = []; for (let i = 1; i <= N; i++) id.push(buat({ NoKontrak: rows[i][1], NamaPelanggan: 'Bank Contoh ' + i, EndCustomer: 'Bank Contoh ' + i, PIC: i <= 20 ? 'omPik' : '', NilaiKontrak: '9600000', Segment: 'BPM' }, 'KOMPULIR'));
  const done = kid => { if (!B(kid).length) ok(kop(kid, 'bast.tambah', { DokTagih: 'BAST' })); const b = B(kid)[0].BASTID; ok(kop(kid, 'bast.tahap', { id: b, ke: 'BAST_DONE', TglBastDone: lalu + '-03' })); return b; };
  const tutup = (kid, tgl) => ok(kop(kid, 'bast.tahap', { id: done(kid), ke: 'TAKEOUT', TglSertimAR: tgl, PenerimaAR: 'X' }));
  const e1 = buat({ NoKontrak: 'EK.1/2026', NamaPelanggan: 'PT E' }), e2 = buat({ NoKontrak: 'EK.2/2026', NamaPelanggan: 'PT E' });
  ok(g.api(t, 'grup.atur', { aksi: 'buat', jenis: 'EKSEPSI', nilai: '300000000', kids: [e1, e2] })); tutup(g.tab('Kontrak').find(x => x.Grup === 'EKSEPSI').KontrakID, lalu + '-20');
  tutup(id[N - 2], lalu + '-21'); tutup(id[N - 3], hari);                                    // 1 selesai bulan lalu, 1 selesai hari ini
  done(id[N - 1]); ok(kop(id[N - 1], 'kendala.pilih', { Jenis: 'CANCEL', UpdateDetil: 'batal, surat 05/12', UIC: 'COMM-BPM' })); done(id[0]); done(id[1]);
  ok(kop(id[2], 'kendala.pilih', { Jenis: 'KENDALA_CUST', UpdateDetil: 'menunggu' }));
  const T = { Nama: 'Billcom', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'DATA', BarisHeader: '1', FilterJudul: 'UIC', FilterTeks: 'FF' }, KL = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'NOMOR WO', KolomTerakhir: 'B' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI', KolomTerakhir: 'C' }];
  const tid = ok(g.api(t, 'target.simpan', { target: T, kolom: KL, rahasia: RAH })).id; ok(g.api(t, 'target.tes', { id: tid })); g.clock.tambah(61000);
  ok(g.api(t, 'target.update', { id: tid })); g.clock.tambah(61000);
  const d = unit.tab('DATA').data; for (let i = 1; i <= NA; i++) d[i][2] = 'diubah unit ' + i; g.clock.tambah(61000); ok(g.api(t, 'target.cek', { id: tid })); g.clock.tambah(61000);
  return { g, t, unit, id, tid, hari, lalu, y };
}
async function buka(X, br, viewport, hp) {
  const c = await br.newContext({ viewport, hasTouch: !!hp, isMobile: !!hp }), page = await c.newPage(); page.galat = []; page.on('pageerror', e => page.galat.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); await page.exposeFunction('__gas', async (k, a) => JSON.stringify(X.g.api(...JSON.parse(a))));
  await page.route('http://skm.test/**', r => r.fulfill({ body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + X.g.ctx.UI_HTML, contentType: 'text/html; charset=utf-8' }));
  await page.goto('http://skm.test/'); await page.waitForSelector('#lform'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
  await page.waitForFunction(() => typeof S !== 'undefined' && S.me && D.siap && document.querySelector('#content .bkpis'), null, { timeout: 8000 }).catch(async e => { throw new Error('beranda tidak muncul: ' + JSON.stringify(await page.evaluate(() => [typeof S, (document.getElementById('content')||{}).innerText, document.body.innerText.slice(0,300)])) + page.galat.join()); });
  await page.waitForFunction(() => !document.querySelector('#login:not([hidden]) #lform')); await page.evaluate(() => document.querySelectorAll('#tur').forEach(x => x.remove())); await page.waitForTimeout(1200); return page;
}
const foto = async (p, n) => { if (process.env.FOTO) { await p.waitForTimeout(500); await p.screenshot({ path: process.env.FOTO + '/' + n + '.png' }); } };
const kotak = (p, s) => p.evaluate(q => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; }, s);

test('v5.20.1 · Bagian A', { timeout: 240000 }, async t => {
  const X = siapkan(), br = await chromium.launch(); t.after(() => br.close());
  const p = await buka(X, br, { width: 1366, height: 900 });

  await t.test('A6: Beranda, Kontrak, Laporan, dan Aturan memakai hitungan yang sama', async () => {
    const L = ok(X.g.api(X.t, 'laporan.buat', { periode: { jenis: 'BULAN', bulan: X.hari.slice(0, 7) }, filter: {} })), LT = ok(X.g.api(X.t, 'laporan.buat', { periode: { jenis: 'RENTANG', dari: X.lalu, sampai: X.hari.slice(0, 7) }, filter: {} }));
    const a = await p.evaluate(() => { const b = D.hariIni.slice(0, 7); return { takeout: +document.querySelector('.vbar.closer .vn').textContent, kartu: +document.querySelectorAll('.bkpis .kpi .v')[4].dataset.n, open: +document.querySelectorAll('.bkpis .kpi .v')[0].dataset.n, bln: kontrakAktif().filter(x => bulanTakeout(x) === b).map(x => x.k.NoKontrak) }; });
    assert.equal(a.takeout, L.ringkas.selesai, 'batang Takeout = Laporan bulan ini'); assert.equal(a.kartu, L.ringkas.selesai); assert.equal(L.ringkas.selesai, 1);
    assert.equal(LT.ringkas.selesai, 4, 'EK.1, EK.2, dan 1 kontrak bulan lalu + 1 bulan ini');
    assert.equal(await p.evaluate(b => kontrakAktif().filter(x => bulanTakeout(x) === b).length, X.lalu), 3, 'kontrak BAST Eksepsi masuk bulan Sertim kelompoknya, bukan bulan input');
    // Kontrak › CLOSE: 5 (termasuk nomor kelompok), Laporan 4 → bedanya tertulis dan bisa dibuka
    await p.evaluate(() => goKontrak({ st: 'CLOSE' })); await p.waitForSelector('.ktnote [data-klap]');
    assert.match(await p.textContent('.ktnote'), /Laporan menghitung 4 dari 5 kontrak Closed\. Tidak dihitung: 1 nomor kelompok/);
    await p.click('[data-klap="dobel"]'); assert.equal(await p.evaluate(() => terfilter().length + '|' + terfilter()[0].k.Grup), '1|EKSEPSI');
    // Aturan › Tahap: kontrak yang diarsipkan disebut terpisah
    await p.evaluate(() => { S.set.tab = 'tahap'; S.set.draft = null; go('pengaturan'); }); await p.waitForSelector('.ttot');
    const bd = await p.evaluate(() => document.querySelector('[data-pindah="BAST_DONE"]').closest('td').innerText.replace(/\s+/g, ' '));
    assert.equal(bd, '2 · pindahkan +1 diarsipkan'); assert.equal(await p.evaluate(() => kontrakAktif().filter(b => b.k.StatusKontrak === 'OPEN' && b.k.TahapKontrak === 'BAST_DONE').length), 2);
    assert.match(await p.textContent('.ttot'), new RegExp(a.open + ' kontrak\\s*\\+1 diarsipkan\\s*\\+2 ikut kelompok'), 'jumlah kontrak = Kontrak OPEN di Beranda');
    // mematikan tahap yang masih dipakai: pesan menyebut yang diarsipkan
    const r = X.g.api(X.t, 'pengaturan.tahap', { list: X.g.tab('Ref_Tahap').map(x => Object.assign({}, x, x.Kode === 'BAST_DONE' ? { Aktif: 'FALSE' } : {})) });
    assert.equal(r.kode, 'MASIH_DIPAKAI'); assert.match(r.pesan, /3 BAST Open \(1 di kontrak yang diarsipkan atau ikut kelompok\)/);
  });

  await t.test('A5: jumlah alarm sama di semua tempat, tidak ada yang hilang', async () => {
    const a = X.g.tab('Target')[0]; assert.match(a.PesanTerakhir, new RegExp(NA + ' alarm')); assert.equal(JSON.parse(a.AlarmTerakhir).length, NA, 'semua alarm tersimpan');
    await p.evaluate(() => go('beranda')); await p.waitForSelector('[data-pgrp="sync"]'); assert.equal(await p.textContent('[data-pgrp="sync"] .qn'), String(NA));
    await p.evaluate(() => go('perhatian')); await p.waitForSelector('[data-grp="sync"] .gh .pill'); assert.equal(await p.textContent('[data-grp="sync"] .gh .pill'), String(NA));
    await p.evaluate(() => go('gsheet')); await p.waitForSelector('[data-galarm]'); assert.match(await p.textContent('[data-galarm]'), new RegExp('^' + NA + ' alarm')); assert.match(await p.textContent('[id^=galm-]'), new RegExp('Alarm terakhir · ' + NA));
    assert.doesNotMatch(await p.textContent('#content'), /tidak ada yang perlu dicek/);
    // sangat banyak alarm: yang tidak muat disebut jumlahnya, angka tetap utuh, ukuran aman
    const banyak = X.g.ctx.alarmSingkat_(Array.from({ length: 4000 }, (_, i) => ({ j: 'DIUBAH_LUAR', r: i + 2, kid: 'K-' + String(i).padStart(6, '0'), txt: 'x'.repeat(200) }))); assert.ok(banyak.length <= 30000, String(banyak.length));
    const l = JSON.parse(banyak), s = l.pop(); assert.equal(s.j, 'SISA'); assert.equal(l.length + s.n, 4000);
    const asli = await p.evaluate(() => { const t = D.targets[0], a = t.nAlarm; t.nAlarm = a + 500; go('perhatian'); return a; }); await p.waitForSelector('[data-grp="sync"]'); assert.equal(await p.textContent('[data-grp="sync"] .gh .pill'), String(asli + 500));
    await p.click('[data-more="sync"]'); assert.match(await p.textContent('[data-grp="sync"]'), /Masih ada 500 alarm lain/); await p.evaluate(n => { D.targets[0].nAlarm = n; S.ppLebih = {}; }, asli);
  });

  await t.test('A3: batang Takeout membuka kontrak yang sama, dengan chip yang bisa dihapus', async () => {
    await p.evaluate(() => { S.dMine = false; go('beranda'); }); await p.waitForSelector('.vbar.closer'); const n = +await p.textContent('.vbar.closer .vn'); assert.equal(n, 1);
    await p.click('.vbar.closer'); await p.waitForSelector('[data-krm="bln"]'); assert.equal(await p.evaluate(() => terfilter().length), n); assert.equal(await p.evaluate(() => S.kf.st), 'CLOSE');
    assert.match(await p.textContent('[data-krm="bln"]'), /^Sertim AR: \S+ \d{4}/); await p.click('[data-krm="bln"]'); assert.equal(await p.$('[data-krm="bln"]'), null); assert.equal(await p.evaluate(() => terfilter().length), 5);
    await p.evaluate(b => goKontrak({ st: 'CLOSE', bln: b }), X.lalu); await p.click('#kreset'); assert.equal(await p.evaluate(() => S.kf.bln), '');
  });

  await t.test('A2: kelima kartu angka bisa diklik & dibuka dengan keyboard, isi daftarnya cocok', async () => {
    const beranda = async () => { await p.evaluate(() => { S.dMine = false; S.ksort = null; go('beranda'); }); await p.waitForSelector('.kgo[data-dkpi="open"]'); };
    const angka = k => p.evaluate(k => +document.querySelector(`.kgo[data-dkpi="${k}"]`).closest('.kpi').querySelector('.v').dataset.n, k), kaki = () => p.textContent('#kcount');
    for (const [k, st, cek] of [['open', 'OPEN'], ['bast', '', n => n + ' BAST Open'], ['kend', '', n => n + ' kendala aktif'], ['close', 'CLOSE'], ['nilai', 'OPEN', n => 'total Rp ' + n.toLocaleString('id-ID')]]) {
      await beranda(); const n = await angka(k); assert.ok(n > 0, k + ' berisi');
      const c = await p.evaluate(k => { const r = document.querySelector(`.kgo[data-dkpi="${k}"]`).closest('.kpi').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * .6]; }, k); await p.mouse.click(c[0], c[1]);   // tengah kartu, bukan hanya tombolnya
      await p.waitForSelector('#kcount'); assert.equal(await p.evaluate(() => S.page + S.kf.st), 'kontrak' + st, k); const teks = (await kaki()).replace(/\u00a0/g, ' ');
      if (cek) assert.ok(teks.includes(cek(n)), k + ': ' + teks); if (k !== 'nilai') assert.match(teks, new RegExp('dari ' + n + ' kontrak'), k);
    }
    await beranda(); await p.focus('.kgo[data-dkpi="kend"]'); await p.keyboard.press('Enter'); await p.waitForSelector('#kcount'); assert.equal(await p.evaluate(() => S.kf.quick), 'kend');
    // ⓘ di dalam kartu tetap membuka penjelasan, tidak pindah halaman
    await beranda(); await p.click('.bkpis .kpi:nth-child(2) .tip'); assert.equal(await p.evaluate(() => S.page), 'beranda'); assert.ok(await p.$('.tippop')); await p.keyboard.press('Escape');
    assert.deepEqual(await p.evaluate(() => { const g = semuaKontrak().find(b => b.k.Grup === 'EKSEPSI'); return [nilaiSekali(g), ...semuaKontrak().filter(b => b.k.IndukID === g.k.KontrakID).map(nilaiSekali)]; }), [300000000, 0, 0], 'nilai kelompok dijumlahkan sekali');
    // Milik saya: angka & daftar sama-sama disaring
    await p.evaluate(() => { S.dMine = true; go('beranda'); }); await p.waitForSelector('.kgo'); const m = await angka('open'); await p.click('.kgo[data-dkpi="open"]', { position: { x: 60, y: 60 } }); await p.waitForSelector('#kcount'); assert.equal(await p.evaluate(() => terfilter().length), m); await p.evaluate(() => { S.dMine = false; });
  });

  await t.test('A1: baris tidak bergeser saat bar pilih muncul / hilang; bar di bawah layar, tidak menutup baris terakhir', async () => {
    await p.evaluate(() => { S.sel.clear(); goKontrak({}); }); await p.waitForSelector('.rowchk'); await p.waitForTimeout(500); const a = await kotak(p, '.rowchk');
    await p.mouse.click(a.l + 7, a.t + 7); await p.waitForSelector('.bulk.kbk'); assert.deepEqual(await kotak(p, '.rowchk'), a, 'bar muncul → baris tetap');
    const b = await kotak(p, '.bulk.kbk'); assert.ok(b.b <= 900 && b.b >= 860, 'bar menempel di bawah layar: ' + b.b); assert.ok(b.h <= 62, 'bar satu baris di 1366 px: ' + b.h); await foto(p, 'a1-bar');
    await p.mouse.click(a.l + 7, a.t + 7); await p.waitForFunction(() => !document.querySelector('.bulk.kbk')); assert.deepEqual(await kotak(p, '.rowchk'), a, 'klik kedua di titik yang sama = batal centang');
    assert.equal(await p.$('.modal'), null);
    await p.click('.rowchk'); await p.click('[data-bmode="rata"]'); await foto(p, 'a1-rata'); await p.evaluate(() => window.scrollTo(0, 1e6)); await p.waitForTimeout(200);
    const akhir = await p.evaluate(() => [[...document.querySelectorAll('tr[data-k]')].pop().getBoundingClientRect().bottom, document.querySelector('.pf').getBoundingClientRect().bottom, document.querySelector('.bulk.kbk').getBoundingClientRect().top]); assert.ok(akhir[1] <= akhir[2] + 1 && akhir[0] < akhir[2], 'digulir habis: baris terakhir & nomor halaman terlihat ' + akhir);
    await p.evaluate(() => { S.bulkMode = 'satu'; S.sel.clear(); rerenderKontrak(); window.scrollTo(0, 0); });
  });

  const hp = await buka(X, br, { width: 390, height: 844 }, true);
  await t.test('A1 di HP: bar di atas menu bawah, daftar masih terlihat', async () => {
    await hp.evaluate(() => goKontrak({ quick: 'nopic' })); await hp.click('#kPilihNopic'); await hp.waitForSelector('.bulk.kbk'); await hp.evaluate(() => window.scrollTo(0, 300)); await hp.waitForTimeout(300); await foto(hp, 'a1-hp');
    const b = await kotak(hp, '.bulk.kbk'), n = await kotak(hp, '.bnav'); assert.ok(b.b <= n.t, `bar ${b.b} di atas menu bawah ${n.t}`); assert.ok(b.h <= 390, 'tinggi bar ' + b.h); assert.equal(await hp.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    await hp.evaluate(() => { S.sel.clear(); rerenderKontrak(); });
  });

  await t.test('A4: Sheet unit di 768–1024 px: tidak ada isi yang tertutup atau terpotong; laptop tetap tabel', async () => {
    const pt = await buka(X, br, { width: 774, height: 1000 });
    const ukur = () => pt.evaluate(() => { const w = document.querySelector('.tgw'), tr = w.querySelector('tr.grow'), sel = [...tr.children].filter(e => getComputedStyle(e).display !== 'none').map(e => ({ n: e.className || 'x', r: e.getBoundingClientRect(), p: e.scrollWidth - e.clientWidth }));
      const tindih = []; sel.forEach((a, i) => sel.slice(i + 1).forEach(b => { if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 1) tindih.push(a.n + ' × ' + b.n); }));
      return { kartu: getComputedStyle(tr).display === 'grid', tindih, potong: sel.filter(x => x.p > 1).map(x => x.n), geser: w.scrollWidth - w.clientWidth, luar: document.documentElement.scrollWidth - innerWidth, n: sel.length }; });
    for (const w of [768, 774, 834, 900, 1024, 1100, 1140, 1180, 1220, 1280, 1366]) for (const kunci of [false, true]) {
      if (kunci && w < 1200) continue; await pt.setViewportSize({ width: w, height: 1000 }); await pt.evaluate(k => { document.querySelector('.side').classList.toggle('open', k); go('gsheet'); }, kunci); await pt.waitForSelector('.tgw tr.grow'); await pt.waitForTimeout(450); const u = await ukur();
      assert.deepEqual([u.tindih, u.potong, u.geser, u.luar], [[], [], 0, 0], w + 'px' + (kunci ? ' menu terbuka' : '')); if (w <= 1220) { assert.ok(u.kartu && u.n === 9, w + ' = kartu lengkap'); } if (w >= 1280) assert.equal(u.kartu, false); if (w === 774 || w === 1024) await foto(pt, 'a4-' + w);
    }
    assert.deepEqual(pt.galat, []); await pt.context().close();
  });

  await t.test('A7: perbaikan tampilan di laptop', async () => {
    // Rp singkat satu angka di belakang koma
    assert.deepEqual(await p.evaluate(() => [9600000, 10000000, 1250000000, 0].map(rpShort)), ['Rp 9,6 jt', 'Rp 10 jt', 'Rp 1,3 M', 'Rp 0']);
    // menu samping: tidak ada label melayang
    await p.hover('[data-go="pengaturan"]'); await p.waitForTimeout(250); assert.equal(await p.$('.railtip'), null);
    // Beres-beres data: hanya tautan yang bergaris bawah
    await p.evaluate(() => go('perhatian')); await p.waitForSelector('[data-beres]'); await p.click('[data-beres]'); await p.click('#bbMulai'); await p.waitForSelector('#bbForm');
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#bbForm .bbisi, #bbForm .bbisi *')].filter(e => getComputedStyle(e).textDecorationLine !== 'none').length), 0); await foto(p, 'a7-beres'); await p.evaluate(() => document.querySelectorAll('#overlay-root > *').forEach(x => x.remove()));
    // Tinjau → alarm yang dipilih terlihat dan disorot, juga yang di luar 30 pertama dan setelah Cek
    const pilih = async n => { await p.evaluate(() => { S.ppLebih.sync = 1; go('perhatian'); }); await p.waitForSelector('[data-grp="sync"] [data-ptinjau]'); const e = (await p.$$('[data-grp="sync"] .attn'))[n], no = await e.$eval('.mono', x => x.textContent); await (await e.$('[data-ptinjau]')).click(); await p.waitForSelector('.sorot', { timeout: 8000 }); await p.waitForTimeout(700); return { no, teks: await p.$eval('.sorot', x => x.textContent), t: await p.$eval('.sorot', x => { const r = x.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }) }; };
    await p.evaluate(() => { S.gsCek = {}; S.gsAlm = {}; S.gsBuka = '__tutup'; }); const a = await pilih(NA - 1); assert.ok(a.t && a.teks.includes(a.no), JSON.stringify(a)); await foto(p, 'a7-tinjau');
    await p.waitForFunction(() => !document.querySelector('.sorot'), null, { timeout: 6000 });
    await p.click('[data-gcek]'); await p.waitForFunction(() => Object.keys(S.gsCek).length > 0, null, { timeout: 15000 }); const c = await pilih(3); assert.ok(c.t && c.teks.includes(c.no), JSON.stringify(c)); await p.evaluate(() => { S.gsCek = {}; });
    // Beranda › Milik saya tanpa kontrak: kalimat, bukan bar penuh
    await p.evaluate(() => { S.meAlias = S.me.alias; S.me.alias = 'Kosong'; S.dMine = true; go('beranda'); }); await p.waitForSelector('.tindak'); assert.equal(await p.$('.tindak .lbar'), null); assert.match(await p.textContent('.tindak'), /Belum ada kontrak Open dengan PIC Kosong/); await p.evaluate(() => { S.me.alias = S.meAlias; S.dMine = false; });
    // Gabungkan: aktif hanya bila tujuannya ketemu
    await p.evaluate(() => { const o = semuaKontrak().filter(b => b.k.StatusKontrak === 'OPEN' && !b.k.IndukID && !b.k.Grup); S.uji = o[1].k.NoKontrak; arsipModal([o[0].k.KontrakID]); }); await p.waitForSelector('#mGb'); const mati = () => p.$eval('.modal [data-a="1"]', b => b.disabled);
    assert.equal(await mati(), true); await p.fill('#mGb', 'salah'); assert.equal(await mati(), true); await p.fill('#mGb', await p.evaluate(() => S.uji)); assert.equal(await mati(), false); assert.match(await p.textContent('#mGbKet'), /Tujuan: KL\./); await foto(p, 'a7-gabung'); await p.fill('#mGb', ''); await p.click('.modal [data-a="0"]'); await p.waitForFunction(() => !document.querySelector('.modal'));
  });

  await t.test('A7: Perlu Perhatian di tablet, detail dan angka merah di HP', async () => {
    const tb = await buka(X, br, { width: 774, height: 1000 }); await tb.waitForSelector('.loadov', { state: 'detached', timeout: 15000 }).catch(() => {});
    for (const w of [774, 1024, 1366]) { await tb.setViewportSize({ width: w, height: 1000 }); await tb.evaluate(() => go('perhatian')); await tb.waitForSelector('.grp .pr .mono'); await tb.waitForTimeout(400); await foto(tb, 'a7-pp-' + w);
      const u = await tb.evaluate(() => ({ baris: Math.max(...[...document.querySelectorAll('.grp .pr .pm .mono')].map(e => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight) || 1))), luar: document.documentElement.scrollWidth - innerWidth })); assert.ok(u.baris <= (w < 1366 ? 1 : 2) && u.luar === 0, w + ' ' + JSON.stringify(u)); }
    assert.deepEqual(tb.galat, []); await tb.context().close();
    // HP: satu penunjuk tahap; daftar lengkap tegak lewat tombol; tahap tetap bisa dipindah dari sana
    await hp.evaluate(() => { go('beranda'); openDrawer(semuaKontrak().find(b => b.k.StatusKontrak === 'OPEN' && KD.hidup(b.bast)[0] && KD.hidup(b.bast)[0].KodeTahap === 'KOMPULIR' && !b.k.IndukID).k.KontrakID); }); await hp.waitForSelector('.ostm'); await hp.waitForTimeout(500);
    const lihat = () => hp.evaluate(() => { const v = s => { const e = document.querySelector('#sheet-root ' + s); return !!e && e.offsetHeight > 0; }, b = document.querySelector('#sheet-root .bast'); return [v('.otrack'), v('.ostm'), b.scrollWidth - b.clientWidth]; });
    assert.deepEqual(await lihat(), [false, true, 0]); await foto(hp, 'a7-hp-ringkas'); await hp.click('[data-ostall]'); assert.deepEqual(await lihat(), [true, true, 0]); assert.equal(await hp.evaluate(() => document.querySelectorAll('#sheet-root .ost').length === D.ref.tahap.filter(t => t.Aktif).length), true); await foto(hp, 'a7-hp-tahap');
    await hp.evaluate(() => renderDrawer(false)); assert.deepEqual(await lihat(), [true, true, 0], 'gambar ulang: daftar tetap terbuka'); await hp.click('[data-ostall]'); assert.deepEqual(await lihat(), [false, true, 0]);
    await hp.evaluate(() => closeDrawer()); await hp.waitForTimeout(400); await foto(hp, 'a7-hp-beranda');
    // angka merah hanya menyentuh sudut ikon
    const tutup = await hp.evaluate(() => [['.bellbtn .bcnt', '.bellbtn svg'], ['.bnav .bbadge', '.bnav [data-bgo="perhatian"] svg']].map(([a, b]) => { const x = document.querySelector(a).getBoundingClientRect(), y = document.querySelector(b).getBoundingClientRect(); return Math.max(0, Math.min(x.right, y.right) - Math.max(x.left, y.left)) * Math.max(0, Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top)) / (y.width * y.height); }));
    assert.ok(tutup.every(x => x < .22), 'bagian ikon yang tertutup: ' + tutup.map(x => x.toFixed(2)));
    assert.equal(await hp.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  });

  await t.test('v5.20.2: isi Kontrak masuk ke belakang kepala halaman saat digulir, panel Filter tetap di depan', async () => {
    await p.evaluate(() => { S.sel.clear(); goKontrak({ quick: 'nopic' }); }); await p.waitForSelector('.ktools'); await p.evaluate(() => { S.kf.quick = ''; rerenderKontrak(); }); await p.waitForTimeout(300);
    const timpa = []; for (let y = 0; y < 260; y += 13) { await p.evaluate(y => window.scrollTo(0, y), y); timpa.push(...await p.evaluate(() => { const t = document.querySelector('.top'), b = t.getBoundingClientRect(), o = []; for (let x = b.left + 5; x < b.right - 5; x += 23) for (let v = 4; v < b.bottom - 6; v += 9) { const e = document.elementFromPoint(x, v); if (e && !t.contains(e) && e.closest('#content')) o.push(scrollY); } return o; })); }
    assert.deepEqual([...new Set(timpa)], []); await p.evaluate(() => window.scrollTo(0, 0)); await p.click('.fbtn'); await p.waitForSelector('.fpanel:not([hidden])');
    assert.ok(await p.evaluate(() => { const f = document.querySelector('.fpanel'), r = f.getBoundingClientRect(); return [[.1, .1], [.5, .5], [.9, .9]].every(([a, b]) => f.contains(document.elementFromPoint(r.left + r.width * a, r.top + Math.min(r.height, innerHeight - r.top) * b))); })); await p.keyboard.press('Escape');
  });

  await t.test('tidak ada galat di layar', () => assert.deepEqual(p.galat.concat(hp.galat), []));
});
