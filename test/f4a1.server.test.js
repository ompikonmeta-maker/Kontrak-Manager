// F4a.1: UIC, filter baris milik FF, terjemahan nilai, 1 panggilan (penerima v2) + cadangan v1, Antrian kontrak baru dari sheet.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');

const URL = 'https://script.google.com/macros/s/AKfycbMANSOL/exec';
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
function mansol(versi) {
  return createUnit({ url: URL, secret: 'r-mansol', nama: 'Komitmen Payment Plan Mansol', versi, tabs: {
    'Data Mansol': [['Tahun Project', 'Divisi', 'Nama pelanggan', 'No SPK', 'UIC TSAT 21/11', 'Update Isu 30/11', 'UIC TSAT 30/11', 'UPDATE SI'],
      ['2024', 'DGS', 'BANK DANAMON', 'KL.0001/TSAT/2026', 'SO-FF', 'menunggu review', '', 'Proses kompulir eviden'],
      ['2025', 'DES', 'PT Mitra', 'KL.0002/TSAT/2026', 'BILLCO', 'diserahkan AR', 'BILLCO', 'Selesai'],
      ['2026', 'DBS', 'Pemkab Sorong', 'KL.0099/TSAT/2026', 'SO-FF', 'kompulir eviden belum lengkap', '', ''],
      ['2026', 'DBS', 'PT Lain', 'KL.0777/TSAT/2026', 'COMM-GOS', 'x', '', ''],
      ['2026', 'DGS', 'Bank Kalsel', 'KL 0003/TSAT/2026', 'FF', 'proses TTD', '', '']],
    Rekap: [['x']] } });
}
function siapkan(versi) {
  const unit = mansol(versi), g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  for (let i = 1; i <= 2; i++) ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.000' + i + '/TSAT/2026', JudulKontrak: 'Kontrak ' + i, NamaPelanggan: 'PT Telkom', EndCustomer: 'Bank BRI', UIC: 'SO-FF' }, tahapAwal: 'REVIEW_CUST' } }));
  return { g, t, unit };
}
const KOLOM = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: 'UIC TSAT 30/11' },
  { Field: 'KENDALA_UMUM', Arah: 'TULIS', JudulHeader: 'UPDATE SI', Terjemah: 'TRUE' }, { Field: 'PELANGGAN', Arah: 'BACA', JudulHeader: 'Divisi' },
  { Field: 'END_CUSTOMER', Arah: 'BACA', JudulHeader: 'Nama pelanggan' }, { Field: 'TAHUN', Arah: 'BACA', JudulHeader: 'Tahun Project' }, { Field: 'KET_UPDATE', Arah: 'BACA', JudulHeader: 'Update Isu 30/11' }];
const NILAI = [{ Field: 'KENDALA_UMUM', NilaiSKM: 'Draft Review Customer', NilaiSheet: 'Review customer' }, { Field: 'KENDALA_UMUM', NilaiSKM: 'Kompulir Eviden', NilaiSheet: 'Proses kompulir eviden' }];
const TARGET = { Nama: 'Komitmen Payment Plan Mansol', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'Data Mansol', FilterJudul: 'UIC TSAT 21/11', FilterTeks: 'FF' };
const sel = (u, r, c) => u.tab('Data Mansol').sel(r, c);

test('UIC: referensi awal, field kontrak, diubah staff (ATUR_UIC), ikut ke browser', () => {
  const { g, t } = siapkan(2);
  assert.deepEqual(g.tab('Ref_UIC').map(x => x.Kode), ['SO-FF', 'SO-SLAM', 'COMM-ENS', 'COMM-LBCS', 'COMM-GOS', 'COMM-OLOS', 'AR']);
  assert.equal(g.tab('Kontrak')[0].UIC, 'SO-FF');
  const r = ok(g.api(t, 'users.simpan', { baru: true, username: 'edo', nama: 'Edo', alias: 'Edo', role: 'STAFF' }));
  const ts = g.api(null, 'login', { username: 'edo', password: r.passwordAcak }).data.token; ok(g.api(ts, 'gantiPassword', { baru: 'Staf2026x' }));
  const k0 = g.tab('Kontrak')[0];   // v4.9.1: kontrak tanpa PIC tidak terlihat oleh MASTER biasa → tunjuk PIC dulu
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.pic', kid: k0.KontrakID, versi: k0.Version, bundle: { bast: g.tab('BAST').filter(b => b.KontrakID === k0.KontrakID), order: [], kend: [], alias: [] }, data: { PIC: 'Edo' } }));
  const k = g.tab('Kontrak')[0];
  ok(g.api(ts, 'kontrak.op', { op: 'kontrak.ubah', kid: k.KontrakID, versi: k.Version, bundle: { bast: g.tab('BAST').filter(b => b.KontrakID === k.KontrakID), order: [], kend: [], alias: [] }, data: { f: { UIC: 'COMM-ENS' } } }));
  assert.equal(g.tab('Kontrak')[0].UIC, 'COMM-ENS');
  assert.ok(g.tab('Log').some(l => l.Aksi === 'ATUR_UIC' && l.NilaiBaru === 'COMM-ENS'));
  assert.ok(ok(g.api(t, 'data.ref')).ref.uic.length === 7);
});

test('penerima v2: Cek saja 1 panggilan, filter FF, terjemahan nilai, PINDAH_UIC, tanpa verifikasi (langsung dikirim), nomor baru → Antrian', () => {
  const { g, t, unit } = siapkan(2);
  const id = ok(g.api(t, 'target.simpan', { target: TARGET, kolom: KOLOM, nilai: NILAI, rahasia: 'r-mansol' })).id;
  ok(g.api(t, 'target.tes', { id }));                       // simpan versi script (2)
  // F4a.2: verifikasi dihapus → kontrak 3 (dulu "perlu verifikasi") langsung ikut dikirim
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL 0003/TSAT/2026', JudulKontrak: 'K3' }, verifikasi: true } }));
  const p0 = unit.panggilan;
  const c = ok(g.api(t, 'target.cek', { id }));
  assert.equal(unit.panggilan - p0, 1, 'satu panggilan ke sheet');
  assert.equal(c.info.panggilan, 1);
  const st = Object.fromEntries(c.rows.map(r => [r.r, r.st]));
  assert.deepEqual(st, { 2: 'TULIS', 4: 'BARU', 6: 'TULIS' });
  assert.equal(c.n.diluarFilter, 2, 'BILLCO & COMM-GOS bukan milik FF');
  assert.ok(c.alarm.some(a => a.j === 'PINDAH_UIC' && /KL.0002/.test(a.txt) && /BILLCO/.test(a.txt)));
  const row2 = c.rows.find(r => r.r === 2), ku = row2.sel.find(x => x.field === 'KENDALA_UMUM');
  assert.equal(ku.next, 'Review customer'); assert.equal(ku.asli, 'Draft Review Customer');
  assert.equal(row2.sel.find(x => x.field === 'UIC').next, 'SO-FF');
  assert.equal(c.baru, 1); assert.equal(c.antrianBaru, 1);
  // Antrian berisi data dari kolom BACA, sekali per nomor
  const an = g.tab('Antrian');
  assert.equal(an.length, 1); assert.equal(an[0].NoKontrak, 'KL.0099/TSAT/2026');
  const dAn = JSON.parse(an[0].Data);
  assert.deepEqual({ PELANGGAN: dAn.PELANGGAN, END_CUSTOMER: dAn.END_CUSTOMER, TAHUN: dAn.TAHUN, KET_UPDATE: dAn.KET_UPDATE }, { PELANGGAN: 'DBS', END_CUSTOMER: 'Pemkab Sorong', TAHUN: '2026', KET_UPDATE: 'kompulir eviden belum lengkap' });
  assert.equal(dAn._fj, 'UIC TSAT 21/11', 'v4.6.1: kolom penanda FF ikut disimpan (UIC di sheet)');
  ok(g.api(t, 'target.cek', { id }));
  assert.equal(g.tab('Antrian').length, 1);
  // Update: hanya baris FF; nilai diterjemahkan; baris BILLCO tidak disentuh
  ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 2, 8), 'Review customer'); assert.equal(sel(unit, 2, 7), 'SO-FF');
  assert.equal(sel(unit, 3, 8), 'Selesai'); assert.equal(sel(unit, 3, 7), 'BILLCO');
  assert.equal(sel(unit, 6, 8), 'Proses kompulir eviden', 'tanpa verifikasi: langsung dikirim');
  // nilai tanpa terjemahan → tidak ditulis, alarm
  const b1 = g.tab('BAST').find(b => b.KontrakID === 'K-000001'), k1 = g.tab('Kontrak').find(k => k.KontrakID === 'K-000001');
  ok(g.api(t, 'kontrak.op', { op: 'bast.tahap', kid: 'K-000001', versi: k1.Version, bundle: { bast: [b1], order: [], kend: [], alias: [] }, data: { id: b1.BASTID, ke: 'SIRKULIR' } }));
  const c2 = ok(g.api(t, 'target.cek', { id }));
  assert.equal(c2.rows.find(r => r.r === 2).st, 'TANPA_TERJEMAH');
  assert.ok(c2.alarm.some(a => a.j === 'TANPA_TERJEMAH' && /Sirkulir Dokumen/.test(a.txt)));
});

test('cadangan: script penerima v1 tetap jalan (3 panggilan, filter dikerjakan SKM)', () => {
  const { g, t, unit } = siapkan(1);
  const id = ok(g.api(t, 'target.simpan', { target: TARGET, kolom: KOLOM, nilai: NILAI, rahasia: 'r-mansol' })).id;
  const p0 = unit.panggilan, c = ok(g.api(t, 'target.cek', { id }));
  assert.equal(unit.panggilan - p0, 3); assert.equal(c.info.panggilan, 3);
  assert.deepEqual(Object.fromEntries(c.rows.map(r => [r.r, r.st])), { 2: 'TULIS', 4: 'BARU', 6: 'BARU' });
  assert.equal(c.n.diluarFilter, 2);
  // VersiScript tercatat 2 di DB tapi sheet masih v1 → otomatis kembali ke cara v1
  g.ctx.Repo.ubah('Target', id, { VersiScript: '2' });
  assert.equal(ok(g.api(t, 'target.cek', { id })).info.panggilan, 3);
});

test('Antrian: daftarkan (1 BAST di tahap pertama, tanpa verifikasi, UIC SO-FF, Update detil & info sumber), aliaskan, abaikan; izin', () => {
  const { g, t } = siapkan(2);
  const id = ok(g.api(t, 'target.simpan', { target: TARGET, kolom: KOLOM, nilai: NILAI, rahasia: 'r-mansol' })).id;
  ok(g.api(t, 'target.tes', { id })); ok(g.api(t, 'target.cek', { id }));
  const an = ok(g.api(t, 'antrian.list'));
  assert.equal(an.baru.length, 2);
  const a99 = an.baru.find(a => a.NoKontrak === 'KL.0099/TSAT/2026'), a3 = an.baru.find(a => a.NoKontrak === 'KL 0003/TSAT/2026');
  assert.equal(a99.data.KET_UPDATE, 'kompulir eviden belum lengkap'); assert.equal(a99.NamaTarget, 'Komitmen Payment Plan Mansol');
  // daftarkan
  const d = ok(g.api(t, 'antrian.daftar', { items: [{ id: a99.AntrianID }] }));
  assert.equal(d.dibuat.length, 1);
  const k = g.tab('Kontrak').find(x => x.NoKontrak === 'KL.0099/TSAT/2026');
  assert.equal(k.PerluVerifikasi, 'FALSE'); assert.equal(k.SumberAwal, 'SHEET'); assert.equal(k.UIC, 'SO-FF'); assert.equal(k.UpdateDetil, 'kompulir eviden belum lengkap');
  assert.equal(k.EndCustomer, 'Pemkab Sorong'); assert.equal(k.TahunProject, '2026');
  assert.match(k.InfoSumber, /Komitmen Payment Plan Mansol · tab Data Mansol baris 4 · update terakhir: "kompulir eviden belum lengkap"/);
  const bk = g.tab('BAST').filter(b => b.KontrakID === k.KontrakID);
  assert.equal(bk.length, 1); assert.equal(bk[0].KodeTahap, 'KOMPULIR'); assert.equal(k.TahapKontrak, 'KOMPULIR');
  assert.equal(g.tab('RiwayatTahap').filter(r => r.KontrakID === k.KontrakID).length, 1);
  assert.equal(g.tab('Antrian').find(x => x.AntrianID === a99.AntrianID).Status, 'DIDAFTARKAN');
  // aliaskan "KL 0003/TSAT/2026" ke kontrak baru KL.0003
  const kb = ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.0003-A/TSAT/2026', JudulKontrak: 'K3' } } })).bundle;
  ok(g.api(t, 'antrian.alias', { id: a3.AntrianID, kid: kb.k.KontrakID }));
  assert.ok(g.tab('KontrakAlias').some(x => x.NoAsli === 'KL 0003/TSAT/2026' && x.KontrakID === kb.k.KontrakID && x.Sumber === 'ANTRIAN'));
  // nomor yang dialiaskan sekarang dikenali saat cek
  const c = ok(g.api(t, 'target.cek', { id }));
  assert.equal(c.rows.find(r => r.r === 6).kid, kb.k.KontrakID);
  // abaikan perlu alasan
  g.unit = null;
  assert.equal(g.api(t, 'antrian.abaikan', { ids: ['A-9999'] }).kode, 'VALIDASI');
  // STAFF tanpa kontrak.daftar? (STAFF punya) — VIEWER ditolak
  const r = ok(g.api(t, 'users.simpan', { baru: true, username: 'mgr', nama: 'Mgr', role: 'VIEWER' }));
  const tv = g.api(null, 'login', { username: 'mgr', password: r.passwordAcak }).data.token; ok(g.api(tv, 'gantiPassword', { baru: 'Viewer2026x' }));
  assert.equal(g.api(tv, 'antrian.list').ok, true);
  assert.equal(g.api(tv, 'antrian.daftar', { items: [] }).kode, 'IZIN_DITOLAK');
});

test('wizard: isi berbeda di satu kolom untuk saran terjemahan', () => {
  const { g, t } = siapkan(2);
  const v = ok(g.api(t, 'target.nilaiKolom', { url: URL, rahasia: 'r-mansol', tab: 'Data Mansol', hdrRow: 1, c: 8 })).nilai;
  assert.deepEqual(v.map(x => x.v), ['Proses kompulir eviden', 'Selesai']);
});

test('v4.1.1: daftar UIC lama disesuaikan sekali (BILLCO, REVAS nonaktif; COMM-OLOS ditambah)', () => {
  const { g } = siapkan(3);
  const R = g.ctx.Repo;
  R.gantiSemua('Ref_UIC', ['SO-FF', 'SO-SLAM', 'BILLCO', 'COMM-ENS', 'COMM-LBCS', 'COMM-GOS', 'AR', 'REVAS'].map((x, i) => ({ Kode: x, Label: x, Aktif: 'TRUE', Urutan: String(i + 1) })));
  R.ubah('_Meta', 'UIC_F4A11', { Nilai: '' }, 'uji'); R._reset();
  g.ctx.setup(); g.baru();
  const u = g.tab('Ref_UIC');
  assert.deepEqual(u.filter(x => x.Aktif === 'TRUE').map(x => x.Kode), ['SO-FF', 'SO-SLAM', 'COMM-ENS', 'COMM-LBCS', 'COMM-GOS', 'COMM-OLOS', 'AR']);
  assert.deepEqual(u.filter(x => x.Aktif !== 'TRUE').map(x => x.Kode), ['BILLCO', 'REVAS'], 'tidak dihapus, hanya nonaktif');
  // setup berikutnya tidak mengubah lagi (mis. admin mengaktifkan BILLCO kembali)
  R.ubah('Ref_UIC', 'BILLCO', { Aktif: 'TRUE' }, 'uji'); R._reset(); g.ctx.setup(); g.baru();
  assert.equal(g.tab('Ref_UIC').find(x => x.Kode === 'BILLCO').Aktif, 'TRUE');
});

test('v4.1.1: saran terjemahan dari daftar dropdown sheet (penerima v3); v2 → daftar null', () => {
  const { g, t, unit } = siapkan(3);
  unit.tab('Data Mansol').pilihan(7, ['AR', 'AR/BILLCO', 'BILLCO', 'SO-FF', 'SO-SLAM', 'COMM-LBCS', 'COMM-ENS', 'COMM-GOS', 'PAID', 'TBC', 'Takeout']);
  const r = ok(g.api(t, 'target.nilaiKolom', { url: URL, rahasia: 'r-mansol', tab: 'Data Mansol', hdrRow: 1, c: 7 }));
  assert.deepEqual(r.daftar, ['AR', 'AR/BILLCO', 'BILLCO', 'SO-FF', 'SO-SLAM', 'COMM-LBCS', 'COMM-ENS', 'COMM-GOS', 'PAID', 'TBC', 'Takeout']);
  assert.deepEqual(r.nilai.map(x => x.v), ['BILLCO'], 'isi sel tetap dikirim');
  const lama = siapkan(2);
  assert.equal(ok(lama.g.api(lama.t, 'target.nilaiKolom', { url: URL, rahasia: 'r-mansol', tab: 'Data Mansol', hdrRow: 1, c: 7 })).daftar, null);
});

test('v4.1.1: nilai SKM "tidak tersedia di sheet" → sel dibiarkan, status TIDAK_ADA, bukan alarm', () => {
  const { g, t, unit } = siapkan(3);
  const kol = KOLOM.map(k => (k.Field === 'UIC' ? Object.assign({}, k, { Terjemah: 'TRUE' }) : k));
  const nilai = NILAI.concat([{ Field: 'UIC', NilaiSKM: 'SO-FF', NilaiSheet: 'SO-FF' }, { Field: 'UIC', NilaiSKM: 'COMM-OLOS', NilaiSheet: '__TIDAK_ADA__' }]);
  const id = ok(g.api(t, 'target.simpan', { target: TARGET, kolom: kol, nilai, rahasia: 'r-mansol' })).id;
  ok(g.api(t, 'target.tes', { id }));
  const k1 = g.tab('Kontrak').find(k => k.KontrakID === 'K-000001');
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.ubah', kid: k1.KontrakID, versi: k1.Version, bundle: { bast: g.tab('BAST').filter(b => b.KontrakID === k1.KontrakID), order: [], kend: [], alias: [] }, data: { f: { UIC: 'COMM-OLOS' } } }));
  unit.tab('Data Mansol').set(2, 7, 'TBC');
  const c = ok(g.api(t, 'target.cek', { id })), row2 = c.rows.find(r => r.r === 2), u = row2.sel.find(x => x.field === 'UIC');
  assert.equal(u.act, 'TIDAK_ADA'); assert.equal(u.asli, 'COMM-OLOS'); assert.equal(u.next, 'TBC');
  assert.equal(c.n.tidakAda, 1);
  assert.ok(!c.alarm.some(a => /COMM-OLOS/.test(a.txt)), 'bukan alarm');
  assert.equal(row2.st, 'TULIS', 'kolom lain tetap ditulis');
  ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 2, 7), 'TBC', 'sel UIC tidak disentuh');
  assert.equal(sel(unit, 2, 8), 'Review customer');
});

test('v4.1.2: Cek di wizard memakai filter wizard (pratinjau, tidak mengisi Antrian); nomor bukan FF di Antrian ditutup otomatis', () => {
  const { g, t, unit } = siapkan(3);
  // target lama tanpa filter → Cek → semua nomor baru masuk Antrian (kasus di lapangan)
  const tanpa = Object.assign({}, TARGET, { FilterJudul: '', FilterTeks: '' });
  const id = ok(g.api(t, 'target.simpan', { target: tanpa, kolom: KOLOM, nilai: NILAI, rahasia: 'r-mansol' })).id;
  ok(g.api(t, 'target.tes', { id }));
  ok(g.api(t, 'target.cek', { id }));
  assert.deepEqual(g.tab('Antrian').filter(a => a.Status === 'BARU').map(a => a.NoKontrak).sort(), ['KL.0099/TSAT/2026', 'KL.0777/TSAT/2026', 'KL 0003/TSAT/2026'].sort());
  // wizard: filter dinyalakan, Cek saja sebelum disimpan → filter dipakai, Antrian tidak berubah
  const t0 = g.tab('Target').find(x => x.TargetID === id);
  const pv = ok(g.api(t, 'target.cek', { id, konfig: { target: Object.assign({}, t0, { FilterJudul: 'UIC TSAT 21/11', FilterTeks: 'FF' }), kolom: KOLOM, nilai: NILAI } }));
  assert.equal(pv.pratinjau, true); assert.equal(pv.n.diluarFilter, 2); assert.equal(pv.antrianBersih, 0);
  assert.equal(g.tab('Antrian').filter(a => a.Status === 'BARU').length, 3, 'pratinjau tidak mengubah Antrian');
  // simpan dengan filter → Cek → KL.0777 (COMM-GOS) ditutup otomatis
  ok(g.api(t, 'target.simpan', { target: Object.assign({}, TARGET, { TargetID: id }), kolom: KOLOM, nilai: NILAI, version: g.tab('Target').find(x => x.TargetID === id).Version }));
  const c = ok(g.api(t, 'target.cek', { id }));
  assert.equal(c.antrianBersih, 1);
  const an = g.tab('Antrian'), x = an.find(a => a.NoKontrak === 'KL.0777/TSAT/2026');
  assert.equal(x.Status, 'BUKAN_FF'); assert.match(x.Catatan, /COMM-GOS/);
  assert.deepEqual(an.filter(a => a.Status === 'BARU').map(a => a.NoKontrak).sort(), ['KL.0099/TSAT/2026', 'KL 0003/TSAT/2026'].sort());
  void unit;
});

test('v4.1.3: jawaban bukan JSON dicoba ulang sekali; tetap gagal → pesan memuat isi jawaban; catatan waktu ikut di hasil', () => {
  const { g, t, unit } = siapkan(3);
  const id = ok(g.api(t, 'target.simpan', { target: TARGET, kolom: KOLOM, nilai: NILAI, rahasia: 'r-mansol' })).id;
  const tes = ok(g.api(t, 'target.tes', { id }));
  assert.ok(tes.waktu && tes.waktu.sheet.length === 1 && tes.waktu.sheet[0].aksi === 'info');
  assert.deepEqual(Object.keys(tes.tabs[0]), ['nama']);
  unit.galatHtml = 1;                                   // gangguan sesaat → coba ulang berhasil
  const c = ok(g.api(t, 'target.cek', { id }));
  assert.deepEqual(c.waktu.sheet.map(x => x.aksi), ['ambil', 'ambil']);
  assert.ok(c.waktu.total >= c.waktu.skm);
  unit.galatHtml = 2;                                   // gagal dua kali → pesan jelas
  const r = g.api(t, 'target.cek', { id });
  assert.equal(r.ok, false); assert.match(JSON.stringify(r), /Kesalahan — Maaf, tidak dapat membuka file saat ini/);
  // Update: ambil + tulis tercatat
  const u = ok(g.api(t, 'target.update', { id }));
  assert.deepEqual(u.waktu.sheet.map(x => x.aksi), ['ambil', 'tulis']);
});
