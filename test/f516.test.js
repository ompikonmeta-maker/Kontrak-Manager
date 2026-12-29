// v5.16.0 (server): draft wizard sheet unit, simpan target tidak lagi bentrok palsu, jumlah nomor (bukan baris), UIC awal Upload/Import = SO-FF.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
const URL = 'https://script.google.com/macros/s/AKfycbUNIT_DRAF/exec', RAHASIA = 'rahasia-sangat-khusus-77';
const ok = r => { assert.equal(r.ok, true, r.pesan); return r.data; };
const T = { Nama: 'Unit A', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'DATA', BarisHeader: '1' };
const K = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'NO KONTRAK' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'STATUS BAST FF' }];
const D = (o) => Object.assign({ step: 4, sidik: '', rahasia: RAHASIA, hdrRow: 1, t: T, map: { KUNCI: 'NO KONTRAK', UPDATE_SI: 'STATUS BAST FF' }, info: [], terjemah: {}, nilai: {} }, o || {});
function siapkan() {
  const unit = createUnit({ url: URL, secret: RAHASIA, nama: 'Unit A', tabs: { DATA: [['NO', 'NO KONTRAK', 'STATUS BAST FF']].concat([[1, 'KL.1/2026', '']], Array.from({ length: 40 }, (_, i) => [i + 2, 'SPK.SAMA/2026', '']), [[50, 'spk.sama/2026 ', ''], [51, 'SPK.LAIN/2026', '']]) } });
  const g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = ok(g.api(null, 'login', { username: 'admin', password: pw })).token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  const akun = (u, role) => { const r = ok(g.api(t, 'users.simpan', { baru: true, username: u, nama: u, alias: u, role })); const x = ok(g.api(null, 'login', { username: u, password: r.passwordAcak })).token; ok(g.api(x, 'gantiPassword', { baru: 'Akun2026x' })); return x; };
  return { g, t, unit, akun };
}
const prop = (g, k) => g.ctx.PropertiesService.getScriptProperties().getProperty(k);
const taruh = (g, k, v) => g.ctx.PropertiesService.getScriptProperties().setProperty(k, v);
const umur = (g, k, hari) => { const x = JSON.parse(prop(g, k)); x.p = Date.now() - hari * 864e5; taruh(g, k, JSON.stringify(x)); };

test('draft: hanya akun pembuatnya, kode rahasia tidak pernah ikut di daftar, database, atau Log', () => {
  const { g, t, akun } = siapkan(), adm2 = akun('ani01', 'ADMIN'), staf = akun('edo01', 'STAFF');
  const r = ok(g.api(t, 'draf.simpan', { id: '', d: D() })); assert.equal(r.draf.nama, 'Unit A'); assert.equal(r.draf.step, 4); assert.equal(r.draf.sisa, 30);
  const l = ok(g.api(t, 'target.list', {})); assert.equal(l.draf.length, 1); assert.ok(!JSON.stringify(l).includes(RAHASIA));
  const b = ok(g.api(t, 'boot', {})); assert.equal(b.draf.length, 1); assert.ok(!JSON.stringify(b).includes(RAHASIA));
  assert.equal(ok(g.api(null, 'login', { username: 'admin', password: 'Rahasia2026' })).draf.length, 1);
  assert.equal(ok(g.api(adm2, 'target.list', {})).draf.length, 0, 'admin lain tidak melihat');
  assert.equal(g.api(adm2, 'draf.buka', { id: '' }).kode, 'TIDAK_ADA');
  assert.equal(g.api(staf, 'draf.simpan', { id: '', d: D() }).kode, 'IZIN_DITOLAK'); assert.equal(g.api(staf, 'draf.buka', { id: '' }).kode, 'IZIN_DITOLAK');
  assert.equal(ok(g.api(t, 'draf.buka', { id: '' })).d.rahasia, RAHASIA);
  if (g.ctx.Repo.flushLog) g.ctx.Repo.flushLog();
  Object.keys(g.ctx.Repo).length; ['Target', 'TargetKolom', '_Meta', 'Config', 'Users'].forEach(x => { let rows = []; try { rows = g.tab(x); } catch (e) { /* tab tidak ada */ } assert.ok(!JSON.stringify(rows).includes(RAHASIA), x); });
  assert.ok(!JSON.stringify(g.ctx.Repo.logBulan(g.ctx.Repo.sekarang().slice(0, 7))).includes(RAHASIA), 'Log'); assert.ok(!g.logs.join('\n').includes(RAHASIA));
  assert.equal(ok(g.api(t, 'draf.buang', { id: '' })).draf.length, 0);
});

test('draft: 30 hari lalu terhapus sendiri; dibuka = diperpanjang; akun dihapus = draft ikut hilang; isian terlalu besar ditolak jelas', () => {
  const { g, t } = siapkan(), k = 'DRAF_admin|BARU';
  ok(g.api(t, 'draf.simpan', { id: '', d: D() })); umur(g, k, 27.5);
  assert.equal(ok(g.api(t, 'target.list', {})).draf[0].sisa, 3);
  assert.equal(ok(g.api(t, 'draf.buka', { id: '' })).draf.sisa, 30); assert.equal(ok(g.api(t, 'target.list', {})).draf[0].sisa, 30);
  umur(g, k, 30.1); assert.equal(ok(g.api(t, 'target.list', {})).draf.length, 0); assert.equal(g.api(t, 'draf.buka', { id: '' }).kode, 'TIDAK_ADA');
  taruh(g, 'DRAF_hantu|BARU', JSON.stringify({ w: '', p: Date.now(), d: D() })); taruh(g, 'RAHASIA_T-9', 'jangan');
  assert.equal(g.ctx.bersihkanDraf_(), 2); assert.equal(prop(g, k), null); assert.equal(prop(g, 'RAHASIA_T-9'), 'jangan');
  ok(g.api(t, 'users.simpan', { baru: true, username: 'baru01', nama: 'B', alias: 'B', role: 'ADMIN' }));
  taruh(g, 'DRAF_baru01|BARU', JSON.stringify({ w: '', p: Date.now(), d: D() }));
  ok(g.api(t, 'users.hapus', { username: 'baru01' })); assert.equal(prop(g, 'DRAF_baru01|BARU'), null);
  const besar = g.api(t, 'draf.simpan', { id: '', d: D({ nilai: { UIC: { x: 'é'.repeat(5000) } } }) }); assert.equal(besar.kode, 'DRAF_BESAR');
  ok(g.api(t, 'draf.simpan', { id: '', d: D({ nilai: { UIC: { x: 'a'.repeat(7800) } } }) }));
});

test('ubah target: Cek / Tes koneksi tidak lagi membuat simpan ditolak; perubahan orang lain tetap ditolak; draft selesai saat tersimpan', () => {
  const { g, t, akun } = siapkan(), adm2 = akun('ani01', 'ADMIN');
  ok(g.api(t, 'draf.simpan', { id: '', d: D() }));
  const id = ok(g.api(t, 'target.simpan', { target: T, kolom: K, rahasia: RAHASIA })).id;
  assert.equal(ok(g.api(t, 'target.list', {})).draf.length, 0, 'draft Tambah target selesai');
  const S = () => ok(g.api(t, 'target.list', {})).targets[0], a = S();
  ok(g.api(t, 'target.tes', { id })); ok(g.api(t, 'target.cek', { id })); assert.notEqual(S().Version, a.Version); assert.equal(S().Sidik, a.Sidik);
  ok(g.api(t, 'draf.simpan', { id, d: D({ sidik: a.Sidik }) })); ok(g.api(adm2, 'draf.simpan', { id, d: D() }));
  ok(g.api(t, 'target.simpan', { target: { ...T, TargetID: id, Nama: 'Unit A2' }, kolom: K, sidik: a.Sidik }));
  assert.equal(ok(g.api(t, 'target.list', {})).draf.length, 0); assert.equal(ok(g.api(adm2, 'target.list', {})).draf.length, 1, 'draft akun lain tidak ikut dihapus');
  const r = g.api(adm2, 'target.simpan', { target: { ...T, TargetID: id, Nama: 'Punya Ani' }, kolom: K, sidik: a.Sidik }); assert.equal(r.kode, 'KONFLIK'); assert.equal(S().Nama, 'Unit A2');
  const p = ok(g.api(adm2, 'target.pengubah', { id })); assert.equal(p.oleh, 'admin'); assert.match(p.waktu, /^\d{4}-\d\d-\d\d/);
  assert.notEqual(S().Sidik, a.Sidik);
  // kolom saja yang berubah juga dikenali
  const s2 = S().Sidik; ok(g.api(t, 'target.simpan', { target: { ...T, TargetID: id, Nama: 'Unit A2' }, kolom: K.concat([{ Field: 'UIC', Arah: 'TULIS', JudulHeader: 'NO' }]), sidik: s2 })); assert.notEqual(S().Sidik, s2);
  assert.equal(g.api(t, 'draf.simpan', { id: 'T-TIDAKADA', d: D() }).kode, 'TIDAK_ADA');
});

test('hasil Cek: "nomor baru" menghitung nomor, bukan baris sheet', () => {
  const { g, t } = siapkan(), id = ok(g.api(t, 'target.simpan', { target: T, kolom: K, rahasia: RAHASIA })).id;
  const r = ok(g.api(t, 'target.cek', { id })); assert.equal(r.rows.filter(x => x.st === 'BARU').length, 43, 'baris tetap semua');
  assert.equal(r.baru, 3); assert.match(ok(g.api(t, 'target.list', {})).targets[0].PesanTerakhir, / 3 nomor baru/); assert.equal(g.tab('Antrian').length, 3);
});

test('UIC awal: Upload / Import tanpa UIC → SO-FF; UIC dari kendala & isian sendiri menang; sumber lain tidak diubah', () => {
  const { g } = siapkan(), KD = g.ctx.KD, ref = KD.siapkanRef({ tahap: g.tab('Ref_Tahap'), kendala: g.tab('Ref_Kendala') });
  let n = 0; const ctx = { user: 'admin', alias: 'omPik', izin: ['*', 'kontrak.daftar', 'pic.atur'], now: '2026-12-29 10:00:00', ref, idKontrak: () => 'K-' + (++n) };
  const buat = (d, f) => KD.jalankan('kontrak.buat', null, Object.assign({ f: Object.assign({ NoKontrak: 'X.' + n, JudulKontrak: 'J', Segment: 'GOS' }, f), orders: [] }, d), ctx).bundle.k.UIC;
  assert.equal(buat({ sumber: 'UPLOAD' }), 'SO-FF'); assert.equal(buat({ sumber: 'IMPORT' }), 'SO-FF'); assert.equal(buat({ sumber: 'UPLOAD' }, { UIC: 'COMM-GOS' }), 'COMM-GOS'); assert.equal(buat({ sumber: 'MANUAL' }), '');
  const kd = g.tab('Ref_Kendala').find(x => x.UicOtomatis && x.UicOtomatis !== 'MANUAL' && !/^COMM-SEG|SO-FF/.test(x.UicOtomatis)); assert.ok(kd, 'ada kendala ber-UIC');
  assert.equal(buat({ sumber: 'IMPORT', kendala: [{ Jenis: kd.Kode, Keterangan: 'uji' }] }), kd.UicOtomatis);
});
