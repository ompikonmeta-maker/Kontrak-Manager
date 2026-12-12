// F4b: notifikasi (edit di luar + pelaku, pindah unit, kembali FF, data berubah), sinkron otomatis, pemeriksaan pagi, kirim per kontrak, filter.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');

const URL = 'https://script.google.com/macros/s/AKfycbMANSOL/exec';
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
const KOLOM = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: 'UIC TSAT 30/11' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI' },
  { Field: 'NILAI', Arah: 'BACA', JudulHeader: 'Nilai' }, { Field: 'NO_ORDER', Arah: 'BACA', JudulHeader: 'SO' }];
const TARGET = { Nama: 'Mansol', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'Data Mansol', FilterJudul: 'UIC TSAT 21/11', FilterTeks: 'FF' };

function siapkan() {
  const unit = createUnit({ url: URL, secret: 'r', nama: 'Mansol', tabs: { 'Data Mansol': [['No SPK', 'UIC TSAT 21/11', 'UIC TSAT 30/11', 'UPDATE SI', 'Nilai', 'SO'],
    ['KL.0001/TSAT/2026', 'SO-FF', '', '', 'Rp 412.500.000', ''], ['KL.0002/TSAT/2026', 'FF', '', '', '100000000', '4100012345'], ['KL.0003/TSAT/2026', 'SO-FF', '', '', '', '']] } });
  const g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  // PIC kontrak = Edo (role STAFF / tampil MASTER)
  ok(g.api(t, 'users.simpan', { baru: true, username: 'edo', nama: 'Edo', alias: 'Edo', role: 'STAFF', password: { mode: 'ketik', nilai: 'RahasiaEdo2026' } }));
  const te = null;
  for (const [no, nilai] of [['KL.0001/TSAT/2026', '412500000'], ['KL.0002/TSAT/2026', '100000000'], ['KL.0003/TSAT/2026', '']])
    ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'K', UIC: 'SO-FF', PIC: 'Edo', NilaiKontrak: nilai } } }));
  const id = ok(g.api(t, 'target.simpan', { target: TARGET, kolom: KOLOM, rahasia: 'r' })).id;
  ok(g.api(t, 'target.tes', { id }));
  return { g, t, te, unit, id };
}
const sel = (u, r, c) => u.tab('Data Mansol').sel(r, c);
const notif = (g, u, semua) => g.tab('Notifikasi').filter(n => n.Untuk === u && !n.Selesai && n.Dibaca !== 'RINGKAS' && (semua || n.Jenis !== 'PIC_DITUGASKAN'));
const masuk = g => g.api(null, 'login', { username: 'admin', password: 'Rahasia2026' }).data.token;
const kop = (g, t, kid, op, data) => { const k = g.tab('Kontrak').find(x => x.KontrakID === kid);
  return g.api(t, 'kontrak.op', { op, kid, versi: k.Version, bundle: { bast: g.tab('BAST').filter(b => b.KontrakID === kid), order: g.tab('OrderInternal').filter(o => o.KontrakID === kid), kend: g.tab('Kendala').filter(x => x.KontrakID === kid), alias: [] }, data }); };
/** Majukan jam tiruan ke jam hh:mm WIB berikutnya. */
function keJam(g, hh, mm = 0) {
  const now = g.clock.now(), w = new Date(now + 7 * 3600000);
  let tgt = Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate(), hh, mm) - 7 * 3600000;
  if (tgt <= now) tgt += 864e5;
  g.clock.tambah(tgt - now);
}

test('edit di luar SKM: notif ke PIC + admin dengan pelaku dari pencatat edit; hilang setelah SKM menulis nilai baru', () => {
  const { g, t, unit, id } = siapkan();
  unit.ctx.skmPasang();
  ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 2, 4), 'Kompulir Eviden');
  unit.edit('Data Mansol', 2, 4, 'BAST DONE', 'staf.mansol@contoh.co.id');
  ok(g.api(t, 'target.cek', { id }));
  const n = notif(g, 'edo');
  assert.equal(n.length, 1); assert.equal(n[0].Jenis, 'DIUBAH_LUAR');
  assert.match(n[0].Pesan, /staf\.mansol@contoh\.co\.id/); assert.match(n[0].Pesan, /"Kompulir Eviden" → "BAST DONE"/);
  assert.equal(notif(g, 'admin').filter(x => x.Jenis === 'DIUBAH_LUAR').length, 1, 'admin juga');
  // Cek lagi: tidak dobel
  ok(g.api(t, 'target.cek', { id }));
  assert.equal(notif(g, 'edo').length, 1);
  // lonceng di browser
  const L = ok(g.api(t, 'notif.list'));
  assert.equal(L.baru, 1); assert.equal(L.list[0].Jenis, 'DIUBAH_LUAR');
  ok(g.api(t, 'notif.baca', { semua: true }));
  assert.equal(ok(g.api(t, 'notif.list')).baru, 0);
  // status di SKM berubah → Update menulis nilai baru → notif selesai sendiri
  ok(kop(g, t, 'K-000001', 'kontrak.ubah', { f: { UpdateDetil: 'eviden 18/24' } }));
  ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 2, 4), 'Kompulir Eviden; eviden 18/24');
  assert.equal(notif(g, 'edo').length, 0);
});

test('kontrak OPEN dipindah ke unit lain di sheet → PINDAH_UIC; "Tetap FF" menulis ulang SO-FF; "Ikuti sheet" wajib keterangan', () => {
  const { g, t, unit, id } = siapkan();
  ok(g.api(t, 'target.update', { id }));
  unit.edit('Data Mansol', 2, 3, 'COMM-ENS');
  ok(g.api(t, 'target.cek', { id }));
  let n = notif(g, 'edo').find(x => x.Jenis === 'PINDAH_UIC');
  assert.ok(n); assert.equal(JSON.parse(n.Data).saran, 'COMM-ENS');
  assert.equal(g.api(t, 'notif.putus', { id: n.NotifID, pilih: 'IKUTI' }).kode, 'VALIDASI', 'keterangan wajib');
  ok(g.api(t, 'notif.putus', { id: n.NotifID, pilih: 'TETAP_FF' }));
  assert.equal(notif(g, 'edo').filter(x => x.Jenis === 'PINDAH_UIC').length, 0);
  ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 2, 3), 'SO-FF', 'SO-FF ditulis lagi');
  // diputuskan: nilai yang sama tidak menimbulkan notif lagi
  unit.edit('Data Mansol', 3, 3, 'COMM-GOS');
  ok(g.api(t, 'target.cek', { id }));
  n = notif(g, 'edo').find(x => x.Jenis === 'PINDAH_UIC');
  ok(g.api(t, 'notif.putus', { id: n.NotifID, pilih: 'IKUTI', catatan: 'dikonfirmasi PIC Mansol' }));
  assert.ok(g.tab('Log').some(l => l.Aksi === 'PUTUS_NOTIF' && /IKUTI · dikonfirmasi/.test(l.Catatan)));
  // kolom filter berganti ke unit lain → PINDAH_UIC (filter)
  unit.tab('Data Mansol').set(4, 2, 'COMM-LBCS');
  ok(g.api(t, 'target.cek', { id }));
  n = notif(g, 'edo').find(x => x.Jenis === 'PINDAH_UIC');
  assert.ok(n && JSON.parse(n.Data).filter); assert.match(n.Pesan, /UIC TSAT 21\/11: "COMM-LBCS"/);
});

test('kontrak CLOSE ditandai FF lagi di sheet → KEMBALI_FF ke PIC + admin; notif lain kontrak CLOSE hilang; reopen menutupnya', () => {
  const { g, t, unit, id } = siapkan();
  ok(g.api(t, 'target.update', { id }));
  unit.edit('Data Mansol', 3, 4, 'BAST DONE');
  ok(g.api(t, 'target.cek', { id }));
  assert.equal(notif(g, 'edo').filter(x => x.KontrakID === 'K-000002').length, 1);
  const b = g.tab('BAST').find(x => x.KontrakID === 'K-000002');
  ok(kop(g, t, 'K-000002', 'bast.tahap', { id: b.BASTID, ke: 'TAKEOUT', TglBastDone: '2026-01-05' }));
  assert.equal(notif(g, 'edo').filter(x => x.KontrakID === 'K-000002').length, 0, 'CLOSE → notif lama hilang');
  assert.equal(g.tab('Notifikasi').find(x => x.KontrakID === 'K-000002' && x.Untuk === 'edo').Selesai, 'AUTO_CLOSE');
  ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 3, 3), 'AR');
  unit.edit('Data Mansol', 3, 4, 'apa saja');   // edit lain di kontrak CLOSE: tanpa notif
  unit.edit('Data Mansol', 3, 3, 'SO-FF');
  ok(g.api(t, 'target.cek', { id }));
  const n = notif(g, 'edo').filter(x => x.KontrakID === 'K-000002');
  assert.deepEqual(n.map(x => x.Jenis), ['KEMBALI_FF']);
  assert.match(n[0].Pesan, /Konfirmasi ke PIC unit terkait/);
  assert.equal(notif(g, 'admin').filter(x => x.Jenis === 'KEMBALI_FF').length, 1);
  // Tetap CLOSE: tidak muncul lagi untuk nilai yang sama
  ok(g.api(t, 'notif.putus', { id: n[0].NotifID, pilih: 'TETAP_CLOSE' }));
  ok(g.api(t, 'target.cek', { id }));
  assert.equal(notif(g, 'edo').filter(x => x.Jenis === 'KEMBALI_FF').length, 0);
});

test('reopen kontrak CLOSE yang ditandai FF lagi: notif Kembali ke FF selesai', () => {
  const { g, t, unit, id } = siapkan();
  ok(g.api(t, 'target.update', { id }));
  const b = g.tab('BAST').find(x => x.KontrakID === 'K-000002');
  ok(kop(g, t, 'K-000002', 'bast.tahap', { id: b.BASTID, ke: 'TAKEOUT', TglBastDone: '2026-01-05' }));
  ok(g.api(t, 'target.update', { id }));
  unit.edit('Data Mansol', 3, 3, 'SO-FF');
  ok(g.api(t, 'target.cek', { id }));
  assert.equal(notif(g, 'edo').filter(x => x.Jenis === 'KEMBALI_FF').length, 1);
  ok(kop(g, t, 'K-000002', 'kendala.buka', { bastId: b.BASTID, Jenis: 'REV_KONTRAK', Keterangan: 'Dikonfirmasi PIC Mansol 02/12: revisi kontrak' }));
  assert.equal(g.tab('Kontrak').find(k => k.KontrakID === 'K-000002').StatusKontrak, 'OPEN');
  assert.equal(notif(g, 'edo').filter(x => x.Jenis === 'KEMBALI_FF').length, 0);
});

test('data kontrak berubah di sheet → notif ke PIC; titik awal tanpa notif; "Tidak perlu" tidak ditawarkan lagi; bisa dilengkapi', () => {
  const { g, t, unit, id } = siapkan();
  ok(g.api(t, 'target.cek', { id }));
  assert.equal(notif(g, 'edo').length, 0, 'Cek pertama = titik awal');
  unit.tab('Data Mansol').set(2, 5, 'Rp 415.000.000');
  ok(g.api(t, 'target.cek', { id }));
  let n = notif(g, 'edo').filter(x => x.Jenis === 'DATA_BERUBAH');
  assert.equal(n.length, 1); assert.match(n[0].Pesan, /Nilai kontrak: "Rp 412\.500\.000" → "Rp 415\.000\.000"/);
  assert.equal(notif(g, 'admin').filter(x => x.Jenis === 'DATA_BERUBAH').length, 0, 'hanya PIC');
  ok(g.api(t, 'notif.putus', { id: n[0].NotifID, pilih: 'TIDAK' }));
  ok(g.api(t, 'target.cek', { id }));
  assert.equal(notif(g, 'edo').filter(x => x.Jenis === 'DATA_BERUBAH').length, 0);
  // Salin ke SKM: nilai SKM disamakan → notif selesai sendiri
  unit.tab('Data Mansol').set(2, 5, '420000000');
  ok(g.api(t, 'target.cek', { id }));
  assert.equal(notif(g, 'edo').filter(x => x.Jenis === 'DATA_BERUBAH').length, 1);
  ok(kop(g, t, 'K-000001', 'kontrak.ubah', { f: { NilaiKontrak: '420000000' } }));
  ok(g.api(t, 'target.cek', { id }));
  assert.equal(notif(g, 'edo').filter(x => x.Jenis === 'DATA_BERUBAH').length, 0);
  // potret & tab Sheet unit
  const s = ok(g.api(t, 'sheet.kontrak', { kid: 'K-000002' }));
  assert.equal(s.posisi.length, 1); assert.equal(s.posisi[0].d.b.NO_ORDER, '4100012345'); assert.deepEqual(s.posisi[0].Baris, ['3']);
  const R = ok(g.api(t, 'sheet.ringkas'));
  assert.equal(R.per['K-000002'].NO_ORDER[0][0], '4100012345', 'SO/MI bisa dilengkapi dari sheet');
});

test('Kirim ke sheet sekarang: hanya sel kontrak itu yang ditulis', () => {
  const { g, t, unit, id } = siapkan();
  const o = ok(g.api(t, 'target.update', { id, kid: 'K-000002' }));
  assert.equal(o.ditulis, 2);
  assert.equal(sel(unit, 3, 3), 'SO-FF'); assert.equal(sel(unit, 2, 3), '', 'kontrak lain tidak ditulis');
});

test('kolom filter FF diganti dari tabel; daftar judul tersimpan dari Cek', () => {
  const { g, t, id } = siapkan();
  ok(g.api(t, 'target.cek', { id }));
  const tg = ok(g.api(t, 'target.list')).targets.find(x => x.TargetID === id);
  assert.deepEqual(JSON.parse(tg.DaftarJudul).slice(0, 3), ['No SPK', 'UIC TSAT 21/11', 'UIC TSAT 30/11']);
  ok(g.api(t, 'target.filter', { id, judul: 'UIC TSAT 30/11' }));
  assert.equal(g.tab('Target')[0].FilterJudul, 'UIC TSAT 30/11');
  assert.ok(g.tab('Log').some(l => l.Aksi === 'UBAH_TARGET' && /kolom filter FF/.test(l.Catatan)));
});

test('sinkron otomatis: mode awal Cek saja (tidak menulis), di luar jam tidak jalan, Update menulis, tanpa perubahan dilewati, pengingat Cek saja', () => {
  const { g, unit, id } = siapkan(); let t;
  const T0 = g.tab('Target')[0];
  assert.equal(T0.Otomatis, 'CEK'); assert.ok(T0.CekSampai > g.ctx.Repo.sekarang());
  keJam(g, 21);
  let h = g.ctx.sinkronOtomatis(); g.baru();
  assert.equal(h.catatan, 'di luar jam aktif');
  keJam(g, 9);
  h = g.ctx.sinkronOtomatis(); g.baru();
  assert.equal(h.sheet[0].st, 'CEK'); assert.equal(sel(unit, 2, 3), '', 'Cek saja tidak menulis');
  assert.equal(g.logTab('Sinkron').slice(-1)[0].Oleh, 'otomatis');
  // tanpa perubahan apa pun → dilewati
  g.clock.tambah(15 * 60000);
  h = g.ctx.sinkronOtomatis(); g.baru();
  assert.equal(h.sheet[0].st, 'LEWAT');
  t = masuk(g);
  ok(g.api(t, 'target.otomatis', { id, mode: 'UPDATE' }));
  g.clock.tambah(15 * 60000);
  h = g.ctx.sinkronOtomatis(); g.baru();
  assert.equal(h.sheet[0].st, 'LEWAT', 'tetap dilewati: data kontrak tidak berubah');
  ok(kop(g, t, 'K-000001', 'kontrak.ubah', { f: { UpdateDetil: 'eviden 5/9' } }));
  g.clock.tambah(15 * 60000);
  h = g.ctx.sinkronOtomatis(); g.baru();
  assert.equal(h.sheet[0].st, 'UPDATE'); assert.equal(sel(unit, 2, 4), 'Kompulir Eviden; eviden 5/9');
  // edit manual di sheet memicu putaran berikutnya (pencatat edit)
  unit.ctx.skmPasang();
  ok(g.api(t, 'target.update', { id }));   // memasang daftar kolom yang dipantau
  g.clock.tambah(15 * 60000); g.ctx.sinkronOtomatis(); g.baru();
  unit.edit('Data Mansol', 3, 4, 'manual', 'x@contoh.co.id');
  g.clock.tambah(15 * 60000);
  h = g.ctx.sinkronOtomatis(); g.baru();
  assert.equal(h.sheet[0].st, 'UPDATE');
  assert.ok(notif(g, 'edo').some(n => n.Jenis === 'DIUBAH_LUAR' && /x@contoh\.co\.id/.test(n.Pesan)));
  // pengingat Cek saja: setelah batas lewat, admin diingatkan sekali
  ok(g.api(t, 'target.otomatis', { id, mode: 'CEK' }));
  g.clock.tambah(3 * 864e5); keJam(g, 9);
  g.ctx.sinkronOtomatis(); g.baru(); g.ctx.sinkronOtomatis(); g.baru();
  assert.equal(notif(g, 'admin').filter(n => n.Jenis === 'MODE_CEK').length, 1);
  t = masuk(g);
  ok(g.api(t, 'target.otomatis', { id, mode: 'UPDATE' }));
  assert.equal(notif(g, 'admin').filter(n => n.Jenis === 'MODE_CEK').length, 0);
});

test('pemeriksaan pagi (v5.4.0): satu "Ringkasan pagi" per orang per hari, hanya kontrak yang baru masuk; hal per kontrak tidak tampil di lonceng', () => {
  const { g } = siapkan(); let t = masuk(g);
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.0009/TSAT/2026', JudulKontrak: 'K', UIC: 'SO-FF' } } }));
  keJam(g, 7, 5);
  g.ctx.sinkronOtomatis(); g.baru();
  let n = notif(g, 'edo');
  assert.deepEqual(n.map(x => x.Jenis), ['RINGKASAN']); assert.equal(n[0].Judul, 'Ringkasan pagi'); assert.match(n[0].Pesan, /3 kontrak perlu dilengkapi/);
  const adm = notif(g, 'admin').filter(x => x.Jenis === 'RINGKASAN');
  assert.equal(adm.length, 1, 'admin: kontrak tanpa PIC'); assert.match(adm[0].Pesan, /1 kontrak OPEN tanpa PIC/);
  // hari berikutnya: hal yang sama tidak memicu ringkasan baru
  keJam(g, 7, 5);
  g.ctx.sinkronOtomatis(); g.baru();
  assert.equal(notif(g, 'edo').filter(x => x.Jenis === 'RINGKASAN').length, 1);
  // kontrak baru yang belum lengkap → ringkasan hari itu menyebut 1 kontrak; tidak ada notif per kontrak di lonceng
  t = masuk(g);
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.0010/TSAT/2026', JudulKontrak: 'K', UIC: 'SO-FF', PIC: 'Edo' } } }));
  keJam(g, 7, 5);
  g.ctx.sinkronOtomatis(); g.baru();
  n = notif(g, 'edo');
  assert.equal(n.filter(x => x.Jenis === 'PERLU_LENGKAP' || x.Jenis === 'PERLU_PERHATIAN').length, 0);
  const r = n.filter(x => x.Jenis === 'RINGKASAN'); assert.equal(r.length, 2); assert.match(r[1].Pesan, /Pagi ini 1 kontrak perlu dilengkapi/);
  // BAST lewat batas aging → ringkasan "masuk Perlu Perhatian"
  g.clock.tambah(16 * 864e5); keJam(g, 7, 5);
  g.ctx.sinkronOtomatis(); g.baru();
  assert.ok(notif(g, 'edo').some(x => x.Jenis === 'RINGKASAN' && /kontrak Anda masuk Perlu Perhatian/.test(x.Pesan)));
  // dua kali jalan di hari yang sama (paksa) tetap satu ringkasan
  const sebelum = notif(g, 'edo').filter(x => x.Jenis === 'RINGKASAN').length;
  t = masuk(g); ok(g.api(t, 'scan.jalankan', {})); g.baru();
  assert.equal(notif(g, 'edo').filter(x => x.Jenis === 'RINGKASAN').length, sebelum);
});

test('PIC ditugaskan → notif ke PIC baru (digabung bila atur sekaligus); kontrak CLOSE tidak memunculkan notif', () => {
  const { g, t } = siapkan();
  ok(g.api(t, 'users.simpan', { baru: true, username: 'rina', nama: 'Rina', alias: 'Rina', role: 'STAFF', password: { mode: 'ketik', nilai: 'RahasiaRina2026' } }));
  for (const kid of ['K-000001', 'K-000002', 'K-000003']) ok(kop(g, t, kid, 'kontrak.pic', { PIC: 'Rina', massal: true }));
  const n = notif(g, 'rina', true);
  assert.equal(n.length, 1); assert.match(n[0].Pesan, /Anda jadi PIC 3 kontrak/);
  assert.deepEqual(JSON.parse(n[0].Data).kids, ['K-000001', 'K-000002', 'K-000003']);
});

test('v4.5.1: nomor di baris FF dan baris unit lain sekaligus → tetap FF (tidak pindah unit, Antrian tidak bolak-balik)', () => {
  const { g, t, unit, id } = siapkan();
  const sh = unit.tab('Data Mansol');
  // K-000001 punya baris lain (periode tagih) milik BILLCO; nomor baru KL.0099 ada di baris FF dan baris AR
  sh.set(5, 1, 'KL.0001/TSAT/2026'); sh.set(5, 2, 'BILLCO');
  sh.set(6, 1, 'KL.0099/TSAT/2026'); sh.set(6, 2, 'SO-FF');
  sh.set(7, 1, 'KL.0099/TSAT/2026'); sh.set(7, 2, 'AR');
  let c = ok(g.api(t, 'target.cek', { id }));
  assert.ok(!c.alarm.some(a => a.j === 'PINDAH_UIC'), 'masih ada baris FF → bukan pindah');
  assert.equal(notif(g, 'edo').filter(n => n.Jenis === 'PINDAH_UIC').length, 0);
  assert.equal(c.antrianBaru, 1); assert.equal(c.antrianBersih, 0);
  c = ok(g.api(t, 'target.cek', { id }));
  assert.equal(c.antrianBaru, 0, 'Cek berikutnya tidak membuka ulang'); assert.equal(c.antrianBersih, 0);
  assert.equal(g.tab('Antrian').find(a => a.NoKontrak === 'KL.0099/TSAT/2026').Status, 'BARU');
  // semua baris kontrak pindah ke unit lain → baru dianggap pindah
  sh.set(2, 2, 'COMM-ENS');
  c = ok(g.api(t, 'target.cek', { id }));
  assert.ok(c.alarm.some(a => a.j === 'PINDAH_UIC' && /KL.0001/.test(a.txt)));
});
