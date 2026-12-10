// F5 · v4.8.0: laporan pengurusan kontrak (definisi: selesai = Sertim AR), export xlsx kontrak/laporan/Log, backup mingguan/manual + pulihkan,
// backup file tahunan, laporan tahunan otomatis + notif.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');

const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 600)); return r.data; };
const HARI = 864e5;

function siapkan(opts) {
  const g = createGas(opts); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  return { g, t };
}
/** Majukan jam; sesi 6 jam berakhir → masuk lagi. */
const maju = (g, ms) => { g.clock.tambah(ms); return g.api(null, 'login', { username: 'admin', password: 'Rahasia2026' }).data.token; };
const J = x => JSON.parse(JSON.stringify(x));
const K = (g, kid) => g.tab('Kontrak').find(x => x.KontrakID === kid);
const kop = (g, t, kid, op, data) => { const k = K(g, kid);
  return g.api(t, 'kontrak.op', { op, kid, versi: k.Version, bundle: { bast: g.tab('BAST').filter(b => b.KontrakID === kid), order: [], kend: g.tab('Kendala').filter(x => x.KontrakID === kid),
    alias: g.tab('KontrakAlias').filter(a => a.KontrakID === kid) }, data }); };
const buat = (g, t, no, f) => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'Judul ' + no, UIC: 'SO-FF', Segment: 'ENS', NamaPelanggan: 'Bank Jateng', EndCustomer: 'Bank Jateng', NilaiKontrak: '1000000', PIC: '', ...(f || {}) }, buatBast: true } }));
const bast = (g, kid) => g.tab('BAST').find(b => b.KontrakID === kid);
const tahun = g => g.ctx.Utilities.formatDate(new g.ctx.Date(), 'Asia/Jakarta', 'yyyy');
const hariIni = g => g.ctx.Utilities.formatDate(new g.ctx.Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
const sementara = (g, nama) => Object.values(g.files).filter(f => f.name === 'SKM_sementara_' + nama).pop();
const isiTab = (f, tab) => { const sh = f.getSheetByName(tab); return sh ? sh.data.filter(r => r && r.some(v => v !== '' && v !== undefined)) : null; };

/** K1 selesai (Sertim AR), K2 CANCEL (keluar), K3 masih OPEN. */
function skenario() {
  const s = siapkan();
  const { g } = s; let t = s.t;
  buat(g, t, 'KL.0001/2026'); buat(g, t, 'KL.0002/2026'); buat(g, t, 'KL.0003/2026', { Segment: 'GOS', PIC: '' });
  t = maju(g, 3 * HARI);
  ok(kop(g, t, 'K-000001', 'bast.tahap', { id: bast(g, 'K-000001').BASTID, ke: 'BAST_DONE', TglBastDone: hariIni(g) }));
  t = maju(g, 2 * HARI);
  ok(kop(g, t, 'K-000001', 'bast.tahap', { id: bast(g, 'K-000001').BASTID, ke: 'TAKEOUT', TglSertimAR: hariIni(g), PenerimaAR: 'Rina AR' }));
  ok(kop(g, t, 'K-000002', 'kendala.pilih', { Jenis: 'CANCEL', UpdateDetil: 'customer batal' }));
  s.t = t; return s;
}

test('LAP.periode: tahunan, triwulan, bulanan, rentang + validasi; grafik per minggu untuk ≤ 3 bulan', () => {
  const g = createGas(), L = g.ctx.LAP;
  let p = L.periode({ jenis: 'TAHUN', tahun: 2026 }, '2026-12-07');
  assert.deepEqual([p.dari, p.sampai, p.akhir, p.berjalan, p.kode], ['2026-01-01', '2026-12-31', '2026-12-07', true, '2026_Tahunan']);
  p = L.periode({ jenis: 'TRIWULAN', tahun: 2026, q: 2 }, '2026-12-07');
  assert.deepEqual([p.dari, p.sampai, p.berjalan], ['2026-04-01', '2026-06-30', false]); assert.match(p.judul, /Q2 2026 \(Apr–Jun\)/);
  p = L.periode({ jenis: 'BULAN', bulan: '2024-02' }, '2026-12-07'); assert.equal(p.sampai, '2024-02-29');
  p = L.periode({ jenis: 'RENTANG', dari: '2025-11', sampai: '2026-02' }, '2026-12-07'); assert.deepEqual([p.dari, p.sampai], ['2025-11-01', '2026-02-28']);
  assert.throws(() => L.periode({ jenis: 'RENTANG', dari: '2026-05', sampai: '2026-02' }, '2026-12-07'), /sebelum/);
  assert.throws(() => L.periode({ jenis: 'TRIWULAN', tahun: 2026, q: 5 }, '2026-12-07'), /Q1–Q4/);
  assert.throws(() => L.periode({ jenis: 'TAHUN', tahun: 2027 }, '2026-12-07'), /belum dimulai/);
  assert.equal(L.kelompok(L.periode({ jenis: 'TAHUN', tahun: 2026 }, '2026-12-31')).kel.length, 12);
  const kw = L.kelompok(L.periode({ jenis: 'TRIWULAN', tahun: 2026, q: 4 }, '2026-12-31'));
  assert.equal(kw.per, 'minggu'); assert.equal(kw.kel.length, 14); assert.equal(kw.kel[0].label, '01/10'); assert.equal(kw.kel[13].sampai, '2026-12-31');
  const rentang = L.kelompok(L.periode({ jenis: 'RENTANG', dari: '2025-11', sampai: '2026-02' }, '2026-12-31'));
  assert.equal(rentang.per, 'bulan'); assert.deepEqual(J(rentang.kel.map(k => k.label)), ['Nov 25', 'Des 25', 'Jan 26', 'Feb 26']);
});

test('LAP.hitung: selesai hanya dengan tanggal Sertim AR; OPEN akhir periode termasuk bawaan; keluar (CANCEL/pindah) terpisah; lama & tahap', () => {
  const g = createGas(), L = g.ctx.LAP, KD = g.ctx.KD;
  const ref = KD.siapkanRef({ tahap: g.ctx.REF_AWAL.Ref_Tahap, kendala: g.ctx.REF_AWAL.Ref_Kendala });
  const k = (id, o) => ({ KontrakID: id, NoKontrak: 'NO-' + id, NilaiKontrak: '100', PIC: 'Edo', Segment: 'ENS', NamaPelanggan: 'A', EndCustomer: 'A', StatusKontrak: 'OPEN', Arsip: 'FALSE', ...o });
  const data = {
    Kontrak: [
      k('K1', { CreatedAt: '2026-03-01 10:00:00', StatusKontrak: 'CLOSE', TglClose: '2026-03-21 10:00:00' }),                      // selesai Maret, 20 hari
      k('K2', { CreatedAt: '2026-03-05 10:00:00', StatusKontrak: 'CLOSE', TglClose: '2026-03-25 10:00:00' }),                      // CLOSE tanpa Sertim AR → tidak selesai
      k('K3', { CreatedAt: '2026-02-10 10:00:00', PIC: 'Unggul' }),                                                                // masuk sebelum periode, masih OPEN → bawaan
      k('K4', { CreatedAt: '2026-03-10 10:00:00', Arsip: 'TRUE', JenisArsip: 'KENDALA', UpdatedAt: '2026-03-20 09:00:00' }),       // CANCEL
      k('K5', { CreatedAt: '2026-03-11 10:00:00', Arsip: 'TRUE', JenisArsip: 'PINDAH', UpdatedAt: '2026-03-15 09:00:00', Segment: 'GOS' }),
      k('K6', { CreatedAt: '2026-04-02 10:00:00' })                                                                               // setelah periode
    ],
    BAST: [{ KontrakID: 'K1', BASTID: 'K1-B1', TglSertimAR: '2026-03-21', TglBastDone: '2026-03-18', PenerimaAR: 'Rina', TglTahapMulai: '2026-03-21 10:00:00' },
           { KontrakID: 'K2', BASTID: 'K2-B1', TglSertimAR: '', TglTahapMulai: '2026-03-25 10:00:00' },
           { KontrakID: 'K3', BASTID: 'K3-B1', TglTahapMulai: '2026-01-15' }],                                                      // tanggal tahap dari file lebih awal
    RiwayatTahap: [{ KontrakID: 'K1', BASTID: 'K1-B1', Siklus: '1', KodeTahap: 'KOMPULIR', Masuk: '2026-03-01 10:00:00' },
                   { KontrakID: 'K1', BASTID: 'K1-B1', Siklus: '1', KodeTahap: 'DRAFTING', Masuk: '2026-03-06 10:00:00' },
                   { KontrakID: 'K1', BASTID: 'K1-B1', Siklus: '1', KodeTahap: 'BAST_DONE', Masuk: '2026-03-18 10:00:00' },
                   { KontrakID: 'K1', BASTID: 'K1-B1', Siklus: '1', KodeTahap: 'TAKEOUT', Masuk: '2026-03-21 10:00:00' }],
    Kendala: [{ KontrakID: 'K4', KendalaID: 'D1', Jenis: 'CANCEL', Status: 'AKTIF', Mulai: '2026-03-19 08:00:00' },
              { KontrakID: 'K3', KendalaID: 'D2', Jenis: 'REV_DOKUMEN', Status: 'SELESAI', Mulai: '2026-03-02 08:00:00', Selesai: '2026-03-12 08:00:00' },
              { KontrakID: 'K3', KendalaID: 'D3', Jenis: 'KENDALA_CUST', Status: 'AKTIF', Mulai: '2026-03-25 08:00:00' }],
    lokasi: { K1: 'ARSIP_2026' }
  };
  const per = L.periode({ jenis: 'BULAN', bulan: '2026-03' }, '2026-12-07');
  const R = L.hitung(data, ref, { per, filter: {} });
  assert.equal(R.ringkas.masuk, 4, 'K1, K2, K4, K5 (K3 masuk Januari via tanggal tahap)');
  assert.equal(R.ringkas.selesai, 1); assert.equal(R.ringkas.nilaiSelesai, 100);
  assert.equal(R.ringkas.closeTanpaSertim, 1, 'K2 CLOSE tanpa Sertim AR');
  assert.equal(R.ringkas.open, 1); assert.equal(R.ringkas.openBawaan, 1); assert.equal(R.daftar.open[0].kid, 'K3');
  assert.equal(R.ringkas.keluar, 2); assert.deepEqual(J(R.ringkas.keluarPer.map(x => x.jenis).sort()), ['CANCEL', 'Pindah unit']);
  assert.equal(R.daftar.keluar.find(x => x.kid === 'K4').tgl, '2026-03-19', 'tanggal keluar = mulai kendala CANCEL');
  assert.equal(R.ringkas.rataLama, 20); assert.equal(R.daftar.selesai[0].penerima, 'Rina'); assert.equal(R.daftar.selesai[0].lokasi, 'ARSIP_2026');
  assert.equal(R.ringkas.bastDone, 1);
  assert.equal(R.ringkas.kendalaBuka, 3); assert.equal(R.ringkas.kendalaSelesai, 1); assert.equal(R.ringkas.kendalaRata, 10);
  const kc = R.kendala.find(x => x.kode === 'KENDALA_CUST'); assert.equal(kc.aktif, 1);
  assert.equal(R.kendala.find(x => x.kode === 'CANCEL').arsip, true);
  // v4.8.1: kontrak cancel terpisah dari keluar lain; urutan kendala = urutan di Pengaturan
  assert.equal(R.ringkas.batal, 1); assert.equal(R.ringkas.nilaiBatal, R.daftar.keluar.find(x => x.kid === 'K4').nilai);
  const urutRef = ref.kendala.map(x => x.Kode), urutLap = R.kendala.map(x => x.kode);
  assert.deepEqual(J(urutLap), J(urutRef.filter(k => urutLap.includes(k))), 'urutan kendala mengikuti Pengaturan');
  const T = Object.fromEntries(R.tahap.map(x => [x.kode, x]));
  assert.equal(T.KOMPULIR.rata, 5); assert.equal(T.DRAFTING.rata, 12); assert.equal(T.BAST_DONE.rata, 3); assert.match(T.BAST_DONE.label, /→ BAST Sertim AR/);
  assert.equal(T.DRAFTING.lewat, 0);
  assert.equal(R.pic.find(x => x.nama === 'Unggul').open, 1);
  assert.equal(R.seri.per, 'minggu');
  // filter
  const R2 = L.hitung(data, ref, { per, filter: { segment: 'GOS' } });
  assert.equal(R2.ringkas.masuk, 1); assert.equal(R2.ringkas.keluar, 1); assert.ok(R2.pilihan.segment.includes('ENS'));
  // tab xlsx
  const tabs = L.tabXlsx(R); assert.equal(tabs[0].nama, 'Ringkasan'); assert.ok(tabs.some(x => x.nama === 'Kontrak selesai' && x.aoa.length === 2));
});

test('laporan.buat di server (aktif + arsip tahunan), cache, filter, unduh xlsx; izin export', () => {
  const s0 = skenario(), g = s0.g; let t = s0.t;
  const th = Number(tahun(g));
  // v4.9.1: rata-rata hari mulai Config RATA_MULAI (bawaan 2027-01-01) → di 2026 kosong; dikosongkan = semua kontrak
  let L0 = ok(g.api(t, 'laporan.buat', { periode: { jenis: 'TAHUN', tahun: th } }));
  if (th < 2027) { assert.equal(L0.ringkas.rataLama, null); assert.equal(L0.ringkas.mulaiRata, '2027-01-01'); assert.equal(L0.daftar.selesai[0].lama, null); }
  assert.equal(g.api(t, 'config.simpan', { key: 'RATA_MULAI', nilai: '1/1/2027' }).kode, 'VALIDASI');
  ok(g.api(t, 'config.simpan', { key: 'RATA_MULAI', nilai: '' }));
  let L = ok(g.api(t, 'laporan.buat', { periode: { jenis: 'TAHUN', tahun: th } }));
  assert.equal(L.ringkas.masuk, 3); assert.equal(L.ringkas.selesai, 1); assert.equal(L.ringkas.keluar, 1); assert.equal(L.ringkas.open, 1);
  assert.equal(L.ringkas.bastDone, 1); assert.equal(L.ringkas.rataLama, 5); assert.equal(L.daftar.selesai[0].penerima, 'Rina AR');
  assert.equal(L.daftar.keluar[0].jenis, 'CANCEL');
  assert.ok(g.tab('Log').some(l => l.Aksi === 'LAPORAN'));
  const n = g.tab('Log').filter(l => l.Aksi === 'LAPORAN').length;
  L = ok(g.api(t, 'laporan.buat', { periode: { jenis: 'TAHUN', tahun: th } }));
  assert.equal(L.dariCache, true); assert.equal(g.tab('Log').filter(l => l.Aksi === 'LAPORAN').length, n, 'hasil cache tidak dicatat lagi');
  L = ok(g.api(t, 'laporan.buat', { periode: { jenis: 'TAHUN', tahun: th }, filter: { segment: 'GOS' } }));
  assert.equal(L.ringkas.masuk, 1); assert.equal(L.ringkas.open, 1);
  const r = g.api(t, 'laporan.buat', { periode: { jenis: 'RENTANG', dari: th + '-05', sampai: th + '-01' } });
  assert.equal(r.ok, false); assert.equal(r.kode, 'VALIDASI');
  // kontrak selesai pindah ke arsip tahunan (> 90 hari) → laporan tetap menghitung dari file arsip
  t = maju(g, 95 * HARI);
  ok(g.api(t, 'arsip.jalankan', {}));
  assert.ok(!K(g, 'K-000001'), 'K-000001 sudah di arsip tahunan');
  L = ok(g.api(t, 'laporan.buat', { periode: { jenis: 'TAHUN', tahun: th } }));
  assert.equal(L.ringkas.selesai, 1); assert.equal(L.daftar.selesai[0].lokasi, 'ARSIP_' + th); assert.deepEqual(J(L.arsipDibaca), [String(th)]);
  const u = ok(g.api(t, 'laporan.unduh', { periode: { jenis: 'TAHUN', tahun: th } }));
  assert.equal(u.nama, 'SKM_Laporan_' + th + '_Tahunan.xlsx'); assert.ok(u.base64);
  const f = sementara(g, 'laporan');
  assert.ok(isiTab(f, 'Ringkasan')[0][0].startsWith('Laporan Tahunan ' + th));
  const ks = isiTab(f, 'Kontrak selesai'); assert.equal(ks.length, 2); assert.equal(ks[1][0], 'K-000001');
  assert.ok(g.drive[f.id].trashed, 'file sementara dibuang');
  // VIEWER (izin export) boleh membuat laporan
  const uv = ok(g.api(t, 'users.simpan', { baru: true, username: 'lihat', role: 'VIEWER', nama: 'Lihat', alias: '' }));
  const tv = g.api(null, 'login', { username: 'lihat', password: uv.passwordAcak }).data.token; ok(g.api(tv, 'gantiPassword', { baru: 'Lihat20261' }));
  assert.equal(ok(g.api(tv, 'laporan.buat', { periode: { jenis: 'TAHUN', tahun: th } })).ringkas.selesai, 1);
  assert.equal(g.api(tv, 'backup.jalankan', {}).kode, 'IZIN_DITOLAK');
  assert.equal(g.api(tv, 'log.export', {}).kode, 'IZIN_DITOLAK');
});

test('export.kontrak: hasil filter / semua aktif / termasuk arsip; tab BAST, SO/MI, Kendala, Riwayat; nilai angka; Log EXPORT', () => {
  const s0 = skenario(), g = s0.g; let t = s0.t;
  let x = ok(g.api(t, 'export.kontrak', { cakupan: 'filter', ids: ['K-000001'], tabs: { BAST: true } }));
  assert.equal(x.n, 1); assert.match(x.nama, /^SKM_Kontrak_\d{4}-\d{2}-\d{2}_\d{4}\.xlsx$/);
  let f = sementara(g, 'export'), kon = isiTab(f, 'Kontrak');
  const h = kon[0], v = c => kon[1][h.indexOf(c)];
  assert.equal(kon.length, 2); assert.equal(v('ID'), 'K-000001'); assert.equal(v('Nilai Kontrak'), 1000000); assert.equal(v('Status'), 'CLOSE');
  assert.equal(v('Penerima AR'), 'Rina AR'); assert.match(v('Tgl Sertim AR'), /^\d{2}\/\d{2}\/\d{4}$/); assert.equal(v('Lokasi data'), 'Aktif');
  assert.equal(isiTab(f, 'BAST').length, 2); assert.equal(isiTab(f, 'Kendala'), null);
  x = ok(g.api(t, 'export.kontrak', { cakupan: 'aktif', tabs: { Kendala: true, Riwayat: true, SO: true } }));
  assert.equal(x.n, 3); f = sementara(g, 'export');
  assert.equal(isiTab(f, 'Kendala')[1][3], 'CANCEL'); assert.ok(isiTab(f, 'Riwayat tahap').length >= 4); assert.ok(isiTab(f, 'SO-MI'));
  const k2 = isiTab(f, 'Kontrak').find(r => r[0] === 'K-000002'); assert.equal(k2[isiTab(f, 'Kontrak')[0].indexOf('Diarsipkan')], 'Ya');
  t = maju(g, 95 * HARI); ok(g.api(t, 'arsip.jalankan', {}));
  assert.equal(ok(g.api(t, 'export.kontrak', { cakupan: 'aktif' })).n, 2);
  x = ok(g.api(t, 'export.kontrak', { cakupan: 'semua' })); assert.equal(x.n, 3);
  kon = isiTab(sementara(g, 'export'), 'Kontrak'); assert.match(kon.find(r => r[0] === 'K-000001')[kon[0].indexOf('Lokasi data')], /^Arsip \d{4}$/);
  // hasil filter berisi kontrak arsip → file arsip ikut dibaca
  x = ok(g.api(t, 'export.kontrak', { cakupan: 'filter', ids: ['K-000001', 'K-000003'] })); assert.equal(x.n, 2);
  assert.equal(g.api(t, 'export.kontrak', { cakupan: 'filter', ids: [] }).kode, 'VALIDASI');
  assert.ok(g.tab('Log').filter(l => l.Aksi === 'EXPORT').length >= 4);
  // Log export
  const le = ok(g.api(t, 'log.export', { aksi: 'EXPORT' })); assert.ok(le.n >= 3, '30 hari terakhir'); assert.match(le.nama, /^SKM_Log_/);
  const lt = isiTab(sementara(g, 'log'), 'Log 30-hari'); assert.equal(lt[0][0], 'Waktu'); assert.ok(lt.slice(1).every(r => r[2] === 'EXPORT'));
});

test('backup manual & otomatis: salinan di SKM_Backup, maks BACKUP_SIMPAN, jadwal, gagal → notif + coba ulang, pemicu harian', () => {
  const opts = {}, { g, t } = siapkan(opts);
  buat(g, t, 'KL.0001/2026');
  assert.ok(g.triggers.some(x => x.fn === 'tugasHarian' && x.jam === 2 && x.hariN === 1), 'pemicu harian dipasang setup()');
  let info = ok(g.api(t, 'backup.info', {}));
  assert.equal(info.daftar.length, 0); assert.equal(info.atur.hari, 'MINGGU'); assert.equal(info.atur.simpan, 8); assert.equal(info.pemicu, true); assert.match(info.berikutnya, /^Minggu /);
  const b = ok(g.api(t, 'backup.jalankan', {})).backup;
  assert.match(b.nama, /^SKM_DB_.*_manual$/); assert.equal(b.jenis, 'MANUAL'); assert.equal(b.oleh, 'admin');
  const salin = g.files[b.id]; assert.ok(salin.getSheetByName('Kontrak').data.length >= 2, 'isi SKM_DB tersalin');
  const folder = g.tab('_Meta').find(m => m.Key === 'BACKUP_FOLDER').Nilai; assert.equal(g.drive[folder].name, 'SKM_Backup'); assert.equal(g.drive[b.id].folder, folder);
  for (let i = 0; i < 9; i++) { g.clock.tambah(60000); ok(g.api(t, 'backup.jalankan', {})); }   // 9 menit: sesi masih berlaku
  info = ok(g.api(t, 'backup.info', {}));
  assert.equal(info.daftar.length, 8); assert.equal(Object.keys(g.drive).filter(id => g.drive[id].folder === folder && g.drive[id].trashed).length, 2, '2 salinan paling lama ke Sampah');
  assert.ok(g.tab('Log').filter(l => l.Aksi === 'BACKUP').length === 10);
  // jadwal
  ok(g.api(t, 'backup.jadwal', { hari: 'SABTU', jam: 3, simpan: 5 }));
  assert.ok(g.triggers.filter(x => x.fn === 'tugasHarian').length === 1 && g.triggers.find(x => x.fn === 'tugasHarian').jam === 3);
  assert.equal(g.api(t, 'backup.jadwal', { hari: 'X', jam: 3, simpan: 5 }).kode, 'VALIDASI');
  assert.equal(g.api(t, 'backup.jadwal', { hari: 'SABTU', jam: 3, simpan: 2 }).kode, 'VALIDASI');
  ok(g.api(t, 'backup.jalankan', {})); assert.equal(ok(g.api(t, 'backup.info', {})).daftar.length, 5);
  // gagal → kartu merah + notif admin; berhasil lagi → notif selesai
  opts.driveGagal = 'Kuota Drive penuh';
  const r = g.api(t, 'backup.jalankan', {}); assert.equal(r.ok, false); assert.match(r.pesan, /Kuota Drive penuh/);
  info = ok(g.api(t, 'backup.info', {})); assert.equal(info.terakhir.ok, false);
  assert.ok(ok(g.api(t, 'notif.list', {})).list.some(n => n.Jenis === 'BACKUP_GAGAL'));
  // otomatis: tugasHarian pada hari backup → gagal → pemicu coba ulang 1 jam
  const hariWib = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'][new Date(g.clock.now() + 7 * 3600000).getUTCDay()];
  ok(g.api(t, 'backup.jadwal', { hari: hariWib, jam: 3, simpan: 5 }));
  g.baru(); g.ctx.tugasHarian();
  assert.ok(g.triggers.some(x => x.fn === 'backupUlang' && x.ms === 3600000));
  delete opts.driveGagal;
  g.baru(); assert.match(g.ctx.backupUlang(), /^SKM_DB_/);
  assert.ok(!g.triggers.some(x => x.fn === 'backupUlang'), 'pemicu coba ulang dihapus');
  assert.ok(!ok(g.api(t, 'notif.list', {})).list.some(n => n.Jenis === 'BACKUP_GAGAL'), 'notif gagal hilang setelah berhasil');
  info = ok(g.api(t, 'backup.info', {})); assert.equal(info.terakhir.ok, true); assert.equal(info.terakhir.jenis, 'OTOMATIS');
  const n = info.daftar.length; g.baru(); g.ctx.tugasHarian();
  assert.equal(ok(g.api(t, 'backup.info', {})).daftar.length, n, 'hari yang sama: tidak backup otomatis dua kali');
});

test('pulihkan dari salinan: ketik PULIHKAN, DB lama disimpan "_sebelum_pulih", data kembali, semua sesi berakhir, file Log tetap', () => {
  const { g, t } = siapkan();
  buat(g, t, 'KL.0001/2026');
  const b = ok(g.api(t, 'backup.jalankan', {})).backup;
  buat(g, t, 'KL.0002/2026');
  assert.ok(K(g, 'K-000002'));
  const lamaId = g.props.DB_ID, fileLog = g.tab('_Meta').find(m => /^FILE_LOG_/.test(m.Key));
  assert.equal(g.api(t, 'backup.pulihkan', { id: b.id, konfirmasi: 'ya' }).kode, 'VALIDASI');
  assert.equal(g.api(t, 'backup.pulihkan', { id: 'zzz', konfirmasi: 'PULIHKAN' }).kode, 'VALIDASI');
  const r = ok(g.api(t, 'backup.pulihkan', { id: b.id, konfirmasi: 'pulihkan' }));
  assert.match(r.lama, /_sebelum_pulih$/);
  assert.notEqual(g.props.DB_ID, lamaId); assert.notEqual(g.props.DB_ID, b.id, 'salinan backup tetap utuh (disalin lagi)');
  assert.equal(g.files[lamaId].name, r.lama); assert.equal(g.files[g.props.DB_ID].name, 'SKM_DB');
  g.baru();
  assert.ok(K(g, 'K-000001')); assert.ok(!K(g, 'K-000002'), 'kontrak sesudah tanggal salinan hilang');
  assert.equal(g.api(t, 'backup.info', {}).kode, 'SESI_HABIS');
  const t2 = g.api(null, 'login', { username: 'admin', password: 'Rahasia2026' }).data.token;
  const info = ok(g.api(t2, 'backup.info', {}));
  assert.ok(info.daftar.some(x => x.jenis === 'SEBELUM_PULIH' && x.id === lamaId));
  assert.equal(g.tab('_Meta').find(m => m.Key === fileLog.Key).Nilai, fileLog.Nilai);
  assert.ok(g.tab('Log').some(l => l.Aksi === 'PULIHKAN_BACKUP'));
  // nomor kontrak berikutnya tidak bentrok dengan yang ada di DB lama? (penomoran ikut salinan: K-000002 dipakai lagi — kontrak itu memang tidak ada di DB ini)
  buat(g, t2, 'KL.0003/2026'); assert.ok(K(g, 'K-000002') || K(g, 'K-000003'));
});

test('laporan tahunan otomatis (Drive SKM_Laporan + notif admin, sekali) & backup file Log tahun lalu (sekali)', () => {
  const { g, t } = skenario(), th = Number(tahun(g));   // sesi baru dari skenario()
  g.baru(); assert.equal(g.ctx.buatLaporanTahunan(th), 'SKM_Laporan_' + th + '_Tahunan');
  const f = g.fileBernama('SKM_Laporan_' + th + '_Tahunan'); assert.ok(f.getSheetByName('Ringkasan') && f.getSheetByName('Per PIC'));
  const folder = g.tab('_Meta').find(m => m.Key === 'LAPORAN_FOLDER').Nilai; assert.equal(g.drive[folder].name, 'SKM_Laporan'); assert.equal(g.drive[f.id].folder, folder);
  const n = ok(g.api(t, 'notif.list', {})).list.find(x => x.Jenis === 'LAPORAN_SIAP'); assert.ok(n); assert.match(n.Pesan, /SKM_Laporan/);
  g.baru(); assert.equal(g.ctx.Repo.kunci(() => g.ctx.laporanTahunanOtomatis_(th)), null, 'tidak dibuat dua kali');
  // file Log tahun lalu
  const lalu = g.ctx.SpreadsheetApp.create('SKM_LOG_' + (th - 1));
  g.baru(); g.ctx.Repo.setMeta('FILE_LOG_' + (th - 1), lalu.getId());
  g.baru(); assert.deepEqual(J(g.ctx.Repo.kunci(g.ctx.backupTahunan_)), ['LOG_' + (th - 1)]);
  g.baru(); assert.deepEqual(J(g.ctx.Repo.kunci(g.ctx.backupTahunan_)), []);
  assert.ok(Object.values(g.files).some(x => x.name.startsWith('SKM_LOG_' + (th - 1) + '_backup_')));
  // file arsip tahun ini belum lengkap → belum dibackup
  assert.ok(!JSON.parse(g.tab('_Meta').find(m => m.Key === 'BACKUP_TAHUNAN').Nilai).some(x => /^ARSIP_/.test(x.kunci)));
});

test('migrasi skema 10: Config BACKUP_* ditambah, pemicu harian dipasang; config.simpan memvalidasi BACKUP_*', () => {
  const { g, t } = siapkan();
  const cfg = Object.fromEntries(g.tab('Config').map(c => [c.Key, c.Nilai]));
  assert.equal(cfg.BACKUP_HARI, 'MINGGU'); assert.equal(cfg.BACKUP_JAM, '2'); assert.equal(cfg.BACKUP_SIMPAN, '8');
  assert.equal(g.tab('_Meta').find(m => m.Key === 'SKEMA_VERSI').Nilai, '11');
  assert.equal(g.api(t, 'config.simpan', { key: 'BACKUP_HARI', nilai: 'Libur' }).kode, 'VALIDASI');
  assert.equal(g.api(t, 'config.simpan', { key: 'BACKUP_SIMPAN', nilai: '99' }).kode, 'VALIDASI');
  ok(g.api(t, 'config.simpan', { key: 'BACKUP_JAM', nilai: '4' }));
  assert.equal(g.triggers.find(x => x.fn === 'tugasHarian').jam, 4);
});
