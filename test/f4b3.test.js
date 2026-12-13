// v4.7.0: daftar kendala bawaan baru (Perpanjangan, AO_SID NOK, CANCEL) + migrasi LAINNYA → KONTRAK_PERPANJANGAN, kontrak pindah unit (ditulis sekali: UIC benar + UPDATE SI kosong),
// gabung kontrak dobel (alias + arsip Dobel), CANCEL = kendala yang mengarsipkan (keterangan wajib), nomor diabaikan di Antrian ikut dicari & bisa dikembalikan.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');

const URL = 'https://script.google.com/macros/s/AKfycbF4B3/exec';
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
const KOLOM = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: 'UIC TSAT 30/11' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI' },
  { Field: 'NILAI', Arah: 'BACA', JudulHeader: 'Nilai' }];
const TARGET = { Nama: 'Mansol', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'Data', FilterJudul: 'UIC TSAT 21/11', FilterTeks: 'FF' };

function siapkan(baris) {
  const unit = createUnit({ url: URL, secret: 'r', nama: 'Mansol', tabs: { Data: [['No SPK', 'UIC TSAT 21/11', 'UIC TSAT 30/11', 'UPDATE SI', 'Nilai'],
    ['KL.0001/TSAT/2026', 'SO-FF', '', '', '1000'], ['KL.0002/TSAT/2026', 'SO-FF', '', '', '2000'], ['KL.0003/TSAT/2026', 'SO-FF', '', '', '3000']].concat(baris || []) } });
  const g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  for (const no of ['KL.0001/TSAT/2026', 'KL.0002/TSAT/2026', 'KL.0003/TSAT/2026'])
    ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'K', UIC: 'SO-FF', Segment: 'ENS' }, buatBast: true } }));
  const id = ok(g.api(t, 'target.simpan', { target: TARGET, kolom: KOLOM, rahasia: 'r' })).id;
  ok(g.api(t, 'target.tes', { id }));
  return { g, t, unit, id };
}
const sel = (u, r, c) => u.tab('Data').sel(r, c);
const kop = (g, t, kid, op, data) => { const k = g.tab('Kontrak').find(x => x.KontrakID === kid);
  return g.api(t, 'kontrak.op', { op, kid, versi: k.Version, bundle: { bast: g.tab('BAST').filter(b => b.KontrakID === kid), order: [], kend: g.tab('Kendala').filter(x => x.KontrakID === kid),
    alias: g.tab('KontrakAlias').filter(a => a.KontrakID === kid) }, data }); };
const K = (g, kid) => g.tab('Kontrak').find(x => x.KontrakID === kid);

test('kendala bawaan v4.7.0 + migrasi: LAINNYA berlabel Kontrak Perpanjangan → KONTRAK_PERPANJANGAN (juga catatan kendala); CANCEL & AO_SID ditambah', () => {
  const { g, t } = siapkan();
  const kode = g.tab('Ref_Kendala').map(k => k.Kode);
  assert.deepEqual(kode, ['REV_KONTRAK', 'REV_DOKUMEN', 'RETURN_CUST', 'KENDALA_CUST', 'KONTRAK_PERPANJANGAN', 'BAST_PRECEDING', 'AO_SID', 'CANCEL']);
  const C = g.tab('Ref_Kendala').find(k => k.Kode === 'CANCEL');
  assert.equal(C.UicOtomatis, 'COMM-SEG'); assert.equal(C.Arsipkan, 'TRUE'); assert.equal(C.WajibKeterangan, 'TRUE');
  assert.equal(g.tab('Ref_Kendala').find(k => k.Kode === 'AO_SID').Label, 'AO_SID NOK');
  // DB lama seperti milik pengguna: LAINNYA dilabeli "Kontrak Perpanjangan" (UIC SO-SLAM, tanpa detil/arsip), CANCEL tanpa arsip, belum ada AO_SID
  const R = g.ctx.Repo;
  const lama = g.tab('Ref_Kendala').filter(k => k.Kode !== 'AO_SID').map(k => k.Kode === 'KONTRAK_PERPANJANGAN' ? { ...k, Kode: 'LAINNYA', DetilOtomatis: '', Arsipkan: 'FALSE' } : k.Kode === 'CANCEL' ? { ...k, Arsipkan: 'FALSE' } : k);
  R.gantiSemua('Ref_Kendala', lama);
  // satu catatan kendala lama memakai kode LAINNYA
  ok(kop(g, t, 'K-000001', 'kendala.pilih', { Jenis: 'KENDALA_CUST' }));
  const kd = g.tab('Kendala')[0]; R.besarTulis('Kendala', { ...kd, Jenis: 'LAINNYA' });
  R.ubah('_Meta', 'F4B3_DATA', { Nilai: '' }, 'uji'); R._reset();
  g.ctx.setup(); g.baru();
  const KK = g.tab('Ref_Kendala');
  assert.ok(!KK.some(k => k.Kode === 'LAINNYA'), 'kode LAINNYA diganti');
  const P = KK.find(k => k.Kode === 'KONTRAK_PERPANJANGAN');
  assert.equal(P.Label, 'Kontrak Perpanjangan'); assert.equal(P.DetilOtomatis, 'Butuh BAPL/BAPLA'); assert.equal(P.Arsipkan, 'TRUE'); assert.equal(P.UicOtomatis, 'SO-SLAM');
  assert.equal(KK.find(k => k.Kode === 'CANCEL').Arsipkan, 'TRUE');
  assert.equal(KK.find(k => k.Kode === 'AO_SID').UicOtomatis, 'COMM-SEG');
  assert.equal(g.tab('Kendala')[0].Jenis, 'KONTRAK_PERPANJANGAN', 'catatan kendala ikut diganti');
  assert.ok(g.tab('_Meta').some(m => m.Key === 'F4B3_DATA' && m.Nilai));
});

test('CANCEL: keterangan wajib, UIC COMM-[segment], diarsipkan; nilai akhirnya ditulis sekali; tetap tersimpan & bisa dibuka lagi', () => {
  const { g, t, unit, id } = siapkan();
  ok(g.api(t, 'target.update', { id }));
  const r0 = kop(g, t, 'K-000002', 'kendala.pilih', { Jenis: 'CANCEL' });
  assert.equal(r0.ok, false); assert.match(r0.pesan, /Keterangan wajib/);
  ok(kop(g, t, 'K-000002', 'kendala.pilih', { Jenis: 'CANCEL', UpdateDetil: 'customer batal, surat 05/12' }));
  const k = K(g, 'K-000002');
  assert.equal(k.UIC, 'COMM-ENS'); assert.equal(k.Arsip, 'TRUE'); assert.equal(k.JenisArsip, 'KENDALA'); assert.equal(k.UpdateDetil, 'customer batal, surat 05/12');
  assert.match(k.AlasanArsip, /^CANCEL — customer batal/);
  ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 3, 3), 'COMM-ENS'); assert.match(sel(unit, 3, 4), /CANCEL; customer batal/);
  const c = ok(g.api(t, 'target.cek', { id }));
  assert.ok(['ARSIP_DITULIS', 'SAMA'].includes(c.rows.find(x => x.r === 3).st));
  // tetap di Kontrak (filter Diarsipkan), bisa dibuka lagi oleh PIC
  ok(kop(g, t, 'K-000002', 'kontrak.unarsip', { catatan: 'customer jadi lanjut' }));
  assert.equal(K(g, 'K-000002').Arsip, 'FALSE'); assert.equal(K(g, 'K-000002').UIC, 'SO-FF');
  assert.ok(g.tab('Log').some(l => l.Aksi === 'ARSIP_KONTRAK' && /customer jadi lanjut/.test(l.Catatan)));
});

test('pindah unit (Ikuti sheet): diarsipkan "Pindah unit", ditulis sekali (UIC benar + UPDATE SI kosong) juga di baris luar filter; Buka lagi → SO-FF', () => {
  const { g, t, unit, id } = siapkan();
  ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 2, 3), 'SO-FF'); assert.equal(sel(unit, 2, 4), 'Kompulir Eviden');
  // unit lain mengganti kolom filter → baris di luar filter FF → notif PINDAH_UIC
  unit.tab('Data').set(2, 2, 'BILLCO');
  ok(g.api(t, 'target.cek', { id }));
  const n = g.tab('Notifikasi').find(x => x.Jenis === 'PINDAH_UIC' && !x.Selesai);
  assert.ok(n, 'notif pindah unit');
  assert.equal(kop(g, t, 'K-000001', 'kontrak.pindahUnit', { UIC: 'BILLCO' }).kode, 'VALIDASI', 'keterangan wajib');
  assert.equal(kop(g, t, 'K-000001', 'kontrak.pindahUnit', { UIC: 'SO-FF', catatan: 'x' }).kode, 'VALIDASI', 'bukan ke SO-FF');
  ok(kop(g, t, 'K-000001', 'kontrak.pindahUnit', { UIC: 'BILLCO', catatan: 'dikonfirmasi PIC Mansol' }));
  ok(g.api(t, 'notif.putus', { id: n.NotifID, pilih: 'IKUTI', catatan: 'dikonfirmasi PIC Mansol · UIC → BILLCO' }));
  const k = K(g, 'K-000001');
  assert.equal(k.UIC, 'BILLCO'); assert.equal(k.Arsip, 'TRUE'); assert.equal(k.JenisArsip, 'PINDAH'); assert.match(k.AlasanArsip, /Pindah unit ke BILLCO — dikonfirmasi/);
  assert.ok(!g.tab('Notifikasi').some(x => x.KontrakID === 'K-000001' && !x.Selesai && x.Jenis === 'PINDAH_UIC'), 'notif selesai');
  // Update: baris 2 (di luar filter) ditulis sekali: UIC BILLCO, UPDATE SI kosong
  const u = ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 2, 3), 'BILLCO'); assert.equal(sel(unit, 2, 4), '');
  assert.equal(u.ditulisSel.filter(x => x.kid === 'K-000001').length, 2);
  // sekali saja: Update berikutnya tidak menulis apa pun untuk kontrak itu, walau sel diubah orang lain
  unit.tab('Data').set(2, 4, 'diisi unit BILLCO');
  const u2 = ok(g.api(t, 'target.update', { id }));
  assert.equal(u2.ditulisSel.filter(x => x.kid === 'K-000001').length, 0); assert.equal(sel(unit, 2, 4), 'diisi unit BILLCO');
  // tidak ada alarm pindah unit lagi untuk kontrak ini
  const c = ok(g.api(t, 'target.cek', { id }));
  assert.ok(!c.alarm.some(a => a.j === 'PINDAH_UIC' && a.kid === 'K-000001'));
  // Buka lagi oleh PIC: UIC SO-FF, aktif lagi
  ok(kop(g, t, 'K-000001', 'kontrak.unarsip', { catatan: 'kembali ke FF' }));
  assert.equal(K(g, 'K-000001').UIC, 'SO-FF'); assert.equal(K(g, 'K-000001').Arsip, 'FALSE');
});

test('pindah unit tanpa filter (UIC diganti di kolom UIC): UPDATE SI dikosongkan sekali, kolom lain dibiarkan', () => {
  const { g, t, unit, id } = siapkan();
  ok(g.api(t, 'target.update', { id }));
  unit.tab('Data').set(3, 3, 'COMM-ENS');
  ok(g.api(t, 'target.cek', { id }));
  ok(kop(g, t, 'K-000002', 'kontrak.pindahUnit', { UIC: 'COMM-ENS', catatan: 'pindah ke ENS' }));
  const u = ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 3, 3), 'COMM-ENS'); assert.equal(sel(unit, 3, 4), '');
  assert.deepEqual(u.ditulisSel.filter(x => x.kid === 'K-000002').map(x => x.field), ['UPDATE_SI']);
  const c = ok(g.api(t, 'target.cek', { id }));
  assert.equal(c.rows.find(x => x.r === 3).st, 'ARSIP_DITULIS');
});

test('gabung kontrak dobel: nomor jadi alias kontrak tujuan, kontrak dobel diarsipkan "Dobel"; sheet mengenali nomor itu sebagai kontrak tujuan', () => {
  const { g, t, unit, id } = siapkan([['KL 0003 TSAT 2026', 'FF', '', '', '500']]);
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL 0003 TSAT 2026 (dobel)', JudulKontrak: 'K', UIC: 'SO-FF' }, buatBast: true } }));
  // nomor baris 5 di sheet = nomor kontrak dobel (dibuat ulang dengan penulisan lain)
  unit.tab('Data').set(5, 1, 'KL 0003 TSAT 2026 (dobel)');
  ok(kop(g, t, 'K-000003', 'alias.tambah', { NoAsli: 'KL 0003 TSAT 2026 (dobel)', sumber: 'GABUNG', catatan: 'digabung dari K-000004' }));
  ok(kop(g, t, 'K-000004', 'kontrak.arsip', { jenis: 'DOBEL', catatan: 'Digabung ke KL.0003/TSAT/2026 (K-000003)' }));
  assert.equal(K(g, 'K-000004').JenisArsip, 'DOBEL');
  const c = ok(g.api(t, 'target.cek', { id }));
  const r5 = c.rows.find(x => x.r === 5);
  assert.equal(r5.kid, 'K-000003', 'nomor dobel → kontrak tujuan'); assert.equal(r5.st, 'TULIS');
});

test('nomor diabaikan di Antrian ikut keluar saat mencari, lalu bisa dikembalikan ke Antrian', () => {
  const { g, t, id } = siapkan([['KL.0099/TSAT/2026', 'FF', '', '', '700']]);
  ok(g.api(t, 'target.cek', { id }));
  const a = ok(g.api(t, 'antrian.list')).baru.find(x => x.NoKontrak === 'KL.0099/TSAT/2026');
  ok(g.api(t, 'antrian.abaikan', { ids: [a.AntrianID], alasan: 'baris total' }));
  const s = ok(g.api(t, 'arsip.cari', { q: '0099' }));
  assert.equal(s.antrian.length, 1); assert.equal(s.antrian[0].Status, 'DIABAIKAN'); assert.equal(s.antrian[0].Catatan, 'baris total'); assert.equal(s.antrian[0].NamaTarget, 'Mansol');
  const r = ok(g.api(t, 'antrian.buka', { id: a.AntrianID, catatan: 'UIC kembali FF' }));
  assert.ok(r.antrian.baru.some(x => x.AntrianID === a.AntrianID));
  assert.equal(ok(g.api(t, 'arsip.cari', { q: '0099' })).antrian.length, 0);
  assert.equal(g.api(t, 'antrian.buka', { id: a.AntrianID }).kode, 'VALIDASI', 'sudah BARU');
  assert.ok(g.tab('Log').some(l => l.Aksi === 'BUKA_ANTRIAN'));
});

test('v4.7.2: CANCEL di kontrak tanpa Segment → UIC wajib dipilih di konfirmasi; COMM-… ikut mengisi Segment; UPDATE SI tetap CANCEL', () => {
  const { g, t, unit, id } = siapkan();
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'TEL.1098.4432', JudulKontrak: 'M2M', UIC: 'SO-FF' }, buatBast: true } }));
  const r0 = kop(g, t, 'K-000004', 'kendala.pilih', { Jenis: 'CANCEL', UpdateDetil: 'Cancel informasi PM' });
  assert.equal(r0.ok, false); assert.match(r0.pesan, /Pilih UIC/);
  assert.equal(K(g, 'K-000004').Arsip, 'FALSE', 'tidak diarsipkan tanpa UIC');
  ok(kop(g, t, 'K-000004', 'kendala.pilih', { Jenis: 'CANCEL', UpdateDetil: 'Cancel informasi PM', UIC: 'COMM-GOS' }));
  const k = K(g, 'K-000004');
  assert.equal(k.UIC, 'COMM-GOS'); assert.equal(k.Segment, 'GOS'); assert.equal(k.Arsip, 'TRUE'); assert.equal(k.KendalaUmum, 'CANCEL');
  // kontrak dengan Segment: UIC dari kendala, pilihan dari jendela tidak dipakai
  ok(kop(g, t, 'K-000003', 'kendala.pilih', { Jenis: 'CANCEL', UpdateDetil: 'batal', UIC: 'COMM-GOS' }));
  assert.equal(K(g, 'K-000003').UIC, 'COMM-ENS');
});
