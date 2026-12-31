// v5.9.0 (Mockup v5.9 rev 2): template upload 14 kolom (tahap dari tanggal), kunci Sertim AR sampai BAST Done bertanggal,
// Sertim tanpa tanggal BAST → Perlu Perhatian, nama customer baku (cocok/mirip/ubah nama), rata-rata Laporan ikut tanggal dokumen.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const KD = require('../src/shared/kd.js');

const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 600)); return r.data; };
const HARI = 864e5;
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  return { g, t };
}
function userBaru(g, t, username, role, alias) {
  const r = ok(g.api(t, 'users.simpan', { baru: true, username, nama: username, alias, role }));
  const tk = g.api(null, 'login', { username, password: r.passwordAcak }).data.token;
  assert.equal(g.api(tk, 'gantiPassword', { baru: 'Rahasia2026x' }).ok, true);
  return tk;
}
const K = (g, kid) => g.tab('Kontrak').find(x => x.KontrakID === kid);
const KN = (g, no) => g.tab('Kontrak').find(x => x.NoKontrak === no);
const B = (g, kid) => g.tab('BAST').filter(b => b.KontrakID === kid);
const kop = (g, t, kid, op, data) => { const k = K(g, kid);
  return g.api(t, 'kontrak.op', { op, kid, versi: k.Version, bundle: { bast: B(g, kid), order: [], kend: g.tab('Kendala').filter(x => x.KontrakID === kid), alias: [] }, data }); };
const buat = (g, t, no, f) => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'Judul ' + no, ...(f || {}) } } })).bundle;
const hariIni = g => g.ctx.Utilities.formatDate(new g.ctx.Date(), 'Asia/Jakarta', 'yyyy-MM-dd');

test('KD: kunci nama baku & kemiripan', () => {
  assert.equal(KD.normBaku('PT. Bank Jateng (Persero) Tbk'), KD.normBaku('bank jateng'));
  assert.equal(KD.normBaku('Perum Peruri'), KD.normBaku('PERURI'));
  assert.equal(KD.normBaku('CV Maju-Jaya'), 'MAJUJAYA');
  assert.ok(KD.skorMirip(KD.normBaku('Bank Jatenng'), KD.normBaku('Bank Jateng')) >= 0.85);
  assert.ok(KD.skorMirip(KD.normBaku('Bank Jatim'), KD.normBaku('Bank Jateng')) < 0.85);
  assert.equal(KD.skorMirip('BNI', 'BRI') < 0.85, true);
});

test('upload 14 kolom: tahap dari tanggal; Sertim tanpa tanggal BAST → BAST Done tanpa tanggal + Perlu Perhatian; template lama diabaikan', () => {
  const { g, t } = siapkan();
  const hi = hariIni(g);
  const rows = [
    { baris: 2, no: 'KL.A/2026', judul: 'Tanpa tanggal', pel: 'Bank Jateng', end: 'Bank Jateng' },
    { baris: 3, no: 'KL.B/2026', judul: 'BAST saja', tglBast: '2026-10-01' },
    { baris: 4, no: 'KL.C/2026', judul: 'Sertim lengkap', tglBast: '2026-10-01', tglSertim: '2026-10-21', penerima: 'Rina AR' },
    { baris: 5, no: 'KL.D/2026', judul: 'Sertim tanpa BAST', tglSertim: '2026-10-21', penerima: 'Rina AR' },
    { baris: 6, no: 'KL.E/2026', judul: 'Sertim tanpa penerima', tglBast: '2026-10-01', tglSertim: '2026-10-21' },
    { baris: 7, no: 'KL.F/2026', judul: 'Masa depan', tglBast: '2099-01-01' }
  ];
  const r = ok(g.api(t, 'upload.simpan', { mode: 'lewati', file: 'baru.xlsx', rows, so: [] }));
  assert.deepEqual(r.dibuat.map(x => x.baris), [2, 3, 4, 5]);
  assert.deepEqual(r.gagal.map(x => x.baris), [6, 7]);
  assert.match(r.gagal[0].err.join('|'), /Penerima Sertim wajib/);
  assert.match(r.gagal[1].err.join('|'), /masa depan/);
  const a = KN(g, 'KL.A/2026'), b = KN(g, 'KL.B/2026'), c = KN(g, 'KL.C/2026'), d = KN(g, 'KL.D/2026');
  assert.equal(a.TahapKontrak, 'KOMPULIR'); assert.equal(B(g, a.KontrakID)[0].TglTahapMulai.slice(0, 10), hi); assert.equal(a.JenisDok, 'KL', 'Jenis Dok ditebak dari nomor');
  assert.equal(B(g, a.KontrakID)[0].DokTagih, 'BAA', 'DIRECT → BAA otomatis');
  assert.equal(b.TahapKontrak, 'BAST_DONE'); assert.equal(B(g, b.KontrakID)[0].TglBastDone, '2026-10-01'); assert.equal(B(g, b.KontrakID)[0].TglTahapMulai, '2026-10-01 08:00:00');
  assert.equal(c.StatusKontrak, 'CLOSE'); assert.equal(c.UIC, 'AR'); const bc = B(g, c.KontrakID)[0];
  assert.equal(bc.TglBastDone, '2026-10-01'); assert.equal(bc.TglSertimAR, '2026-10-21'); assert.equal(bc.PenerimaAR, 'Rina AR');
  assert.equal(d.StatusKontrak, 'OPEN'); assert.equal(d.TahapKontrak, 'BAST_DONE'); const bd = B(g, d.KontrakID)[0];
  assert.equal(bd.TglBastDone, ''); assert.equal(bd.TglSertimAR, '2026-10-21'); assert.equal(bd.SertimTunda, 'TRUE');
  const ref = KD.siapkanRef(ok(g.api(t, 'data.ref')).ref);
  assert.equal(KD.sertimTunda(bd, ref), true);
  // Isi tanggal BAST → langsung Sertim AR memakai tanggal & penerima dari file
  const tanpa = kop(g, t, d.KontrakID, 'bast.tahap', { id: bd.BASTID, ke: 'TAKEOUT' });
  assert.equal(tanpa.ok, false); assert.equal(tanpa.kode, 'BAST_DONE_DULU');
  ok(kop(g, t, d.KontrakID, 'bast.tahap', { id: bd.BASTID, ke: 'TAKEOUT', TglBastDone: '2026-10-15' }));
  const bd2 = B(g, d.KontrakID)[0];
  assert.equal(KN(g, 'KL.D/2026').StatusKontrak, 'CLOSE'); assert.equal(bd2.TglBastDone, '2026-10-15'); assert.equal(bd2.TglSertimAR, '2026-10-21'); assert.equal(bd2.PenerimaAR, 'Rina AR'); assert.equal(bd2.SertimTunda, '');
  // pratinjau browser: kolom template lama diabaikan & disebut
  const hdr = ['No. Kontrak *', 'Judul Kontrak *', 'Jenis Dok', 'Populasi', 'Tahap Awal BAST-1', 'Kendala', 'Catatan', 'PIC'];
  assert.deepEqual(KD.kolomDiabaikan(hdr), ['Jenis Dok', 'Populasi', 'Tahap Awal BAST-1', 'Kendala', 'Catatan']);
  const rw = KD.barisDariAoa([hdr, ['KL.X', 'X', 'KL', 'TREG', 'BAST Done', 'Revisi Dokumen', 'abc', '']], KD.KOL_UPLOAD);
  assert.deepEqual(Object.keys(rw[0]).sort(), ['baris', 'judul', 'no', 'pic']);
});

test('kunci Sertim AR: semua role & jalur; Sertim tidak boleh sebelum BAST Done', () => {
  const { g, t } = siapkan();
  const b = buat(g, t, 'KL.K/2026', { PIC: '' }), kid = b.k.KontrakID, bid = b.bast[0].BASTID;
  const r = kop(g, t, kid, 'bast.tahap', { id: bid, ke: 'TAKEOUT', TglSertimAR: '2026-10-21', PenerimaAR: 'X' });
  assert.equal(r.ok, false); assert.equal(r.kode, 'BAST_DONE_DULU'); assert.match(r.pesan, /Isi BAST Done dulu \(tanggal BAST\), baru bisa pindah ke Sertim AR\./);
  const r2 = kop(g, t, kid, 'bast.tahap', { id: bid, ke: 'TAKEOUT', TglBastDone: '2026-10-25', TglSertimAR: '2026-10-21', PenerimaAR: 'X' });
  assert.equal(r2.ok, false); assert.match(r2.pesan, /tidak boleh sebelum/);
  // langsung lompat ke BAST Done boleh, lalu Takeout terbuka
  ok(kop(g, t, kid, 'bast.tahap', { id: bid, ke: 'BAST_DONE', TglBastDone: '2026-10-03' }));
  ok(kop(g, t, kid, 'bast.tahap', { id: bid, ke: 'TAKEOUT', TglSertimAR: '2026-10-21', PenerimaAR: 'Rina' }));
  assert.equal(K(g, kid).StatusKontrak, 'CLOSE');
  // input manual dengan tahap awal Sertim AR tanpa tanggal BAST ditolak
  const m = g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.M/2026', JudulKontrak: 'M' }, tahapAwal: 'TAKEOUT' } });
  assert.equal(m.ok, false); assert.equal(m.kode, 'BAST_DONE_DULU');
});

test('nama customer baku: nama pertama jadi baku, sama setelah dibersihkan → cocok, mirip → Perlu Perhatian, DIRECT satu nama', () => {
  const { g, t } = siapkan();
  const a = buat(g, t, 'KL.1/2026', { NamaPelanggan: 'PT Bank Jateng', EndCustomer: 'PT Bank Jateng' });
  assert.ok(a.k.CustID); assert.equal(a.k.EndCustID, a.k.CustID, 'DIRECT → satu nama baku'); assert.equal(a.k.CustMirip, '');
  assert.equal(g.tab('Customer').length, 1); assert.equal(g.tab('Customer')[0].Nama, 'PT Bank Jateng');
  const b = buat(g, t, 'KL.2/2026', { NamaPelanggan: 'bank jateng (Persero) Tbk.', EndCustomer: 'Pemkab Sorong' });
  assert.equal(b.k.CustID, a.k.CustID, 'sama setelah dibersihkan'); assert.notEqual(b.k.EndCustID, a.k.CustID);
  assert.equal(g.tab('Customer').length, 2, 'INDIRECT: End customer punya nama baku sendiri (daftar tetap satu)');
  const c = buat(g, t, 'KL.3/2026', { NamaPelanggan: 'Bank Jatenng', EndCustomer: 'Pemkab Sorong', PIC: '' });
  assert.equal(c.k.CustID, ''); assert.equal(c.k.CustMirip, 'pel:' + a.k.CustID); assert.equal(c.k.EndCustID, b.k.EndCustID);
  assert.equal(g.tab('Customer').length, 2, 'nama mirip belum jadi baku');
  const ref = KD.siapkanRef(ok(g.api(t, 'data.ref')).ref);
  assert.equal(KD.namaBaku(K(g, c.k.KontrakID), 'pel', ref), 'Bank Jatenng', 'sementara pakai tulisan sendiri');
  // MASTER bukan PIC tidak bisa memutuskan; ADMIN bisa
  const tm = userBaru(g, t, 'edo', 'STAFF', 'Edo');
  const tolak = g.api(tm, 'customer.putus', { nama: 'Bank Jatenng', ke: a.k.CustID, sama: true });
  assert.equal(tolak.ok, false); assert.equal(tolak.kode, 'IZIN_DITOLAK');
  ok(g.api(t, 'customer.putus', { nama: 'Bank Jatenng', ke: a.k.CustID, sama: true }));
  assert.equal(K(g, c.k.KontrakID).CustID, a.k.CustID); assert.equal(K(g, c.k.KontrakID).CustMirip, '');
  assert.ok(g.tab('Log').some(l => l.Aksi === 'BAKU_CUSTOMER' && l.EntitasID === c.k.KontrakID));
  // "Customer beda" → tulisan sendiri jadi nama baku baru
  const d = buat(g, t, 'KL.4/2026', { NamaPelanggan: 'Bank Jatengg', EndCustomer: 'Bank Jatengg', PIC: 'Edo' });
  assert.equal(d.k.CustMirip, 'pel:' + a.k.CustID);
  ok(g.api(tm, 'customer.putus', { nama: 'Bank Jatengg', ke: a.k.CustID, sama: false }));
  const d2 = K(g, d.k.KontrakID);
  assert.ok(d2.CustID && d2.CustID !== a.k.CustID); assert.equal(d2.EndCustID, d2.CustID); assert.equal(d2.CustMirip, '');
  assert.equal(g.tab('Customer').find(x => x.CustID === d2.CustID).Nama, 'Bank Jatengg');
  // ubah nama di kontrak yang sudah ada → cocok ulang
  ok(kop(g, t, b.k.KontrakID, 'kontrak.ubah', { f: { EndCustomer: 'PEMKAB  SORONG' } }));
  assert.equal(K(g, b.k.KontrakID).EndCustID, b.k.EndCustID);
});

test('ubah nama baku: semua kontrak ikut, tercatat per kontrak; MASTER hanya dari kontrak yang ia pegang', () => {
  const { g, t } = siapkan();
  const tm = userBaru(g, t, 'edo', 'STAFF', 'Edo');
  const a = buat(g, t, 'KL.1/2026', { NamaPelanggan: 'Bank Jateng', EndCustomer: 'Bank Jateng', PIC: 'Edo' });
  const b = buat(g, t, 'KL.2/2026', { NamaPelanggan: 'BANK JATENG', EndCustomer: 'Bank Jateng', PIC: 'Bayu' });
  const id = a.k.CustID;
  const tolak = g.api(tm, 'customer.ubahNama', { CustID: id, nama: 'Bank Jateng Syariah', kid: b.k.KontrakID });
  assert.equal(tolak.ok, false); assert.equal(tolak.kode, 'IZIN_DITOLAK');
  const r = ok(g.api(tm, 'customer.ubahNama', { CustID: id, nama: 'PT Bank Pembangunan Daerah Jawa Tengah', kid: a.k.KontrakID }));
  assert.equal(r.n, 2);
  assert.equal(g.tab('Customer').find(x => x.CustID === id).Nama, 'PT Bank Pembangunan Daerah Jawa Tengah');
  const lg = g.tab('Log').filter(l => l.Aksi === 'UBAH_NAMA_BAKU' && l.Entitas === 'Kontrak');
  assert.deepEqual(lg.map(l => l.EntitasID).sort(), [a.k.KontrakID, b.k.KontrakID]);
  assert.equal(lg[0].NilaiLama, 'Bank Jateng'); assert.equal(lg[0].NilaiBaru, 'PT Bank Pembangunan Daerah Jawa Tengah'); assert.equal(lg[0].Username, 'edo');
  const ref = KD.siapkanRef(r.ref);
  assert.equal(KD.namaBaku(K(g, b.k.KontrakID), 'end', ref), 'PT Bank Pembangunan Daerah Jawa Tengah');
  assert.equal(K(g, b.k.KontrakID).NamaPelanggan, 'BANK JATENG', 'tulisan kontrak (dan sheet unit) tidak diubah');
  // nama yang sama dengan nama baku lain ditolak
  buat(g, t, 'KL.3/2026', { NamaPelanggan: 'Telkomsel', EndCustomer: 'Telkomsel' });
  const dobel = g.api(t, 'customer.ubahNama', { CustID: id, nama: 'PT Telkomsel' });
  assert.equal(dobel.ok, false); assert.equal(dobel.kode, 'DOBEL');
});

test('migrasi skema 12: kontrak lama diberi nama baku (urut tanggal dibuat), nama mirip → Perlu Perhatian; Config RATA_MULAI dihapus', () => {
  const { g, t } = siapkan();
  buat(g, t, 'KL.1/2026', { NamaPelanggan: 'Bank Jateng', EndCustomer: 'Bank Jateng' });
  buat(g, t, 'KL.2/2026', { NamaPelanggan: 'Bank Jatenng', EndCustomer: 'Bank Jatenng' });
  // tiru database v5.8: kolom baku kosong, tab Customer kosong, Config RATA_MULAI masih ada
  g.tab('Kontrak').forEach(k => { g.ctx.Repo.besarTulis('Kontrak', Object.assign({}, k, { CustID: '', EndCustID: '', CustMirip: '' })); });
  g.ctx.Repo.gantiSemua('Customer', []);
  g.ctx.Repo.tambah('Config', { Key: 'RATA_MULAI', Nilai: '2027-01-01', Keterangan: 'lama' });
  g.ctx.Repo.ubah('_Meta', 'F59_DATA', { Nilai: '' });
  g.props.SKEMA_TERPASANG = '11'; g.ctx.Repo.ubah('_Meta', 'SKEMA_VERSI', { Nilai: '11' });
  g.ctx.Repo.lupakan('Kontrak');
  g.ctx.doGet({ parameter: {} });
  assert.equal(g.props.SKEMA_TERPASANG, '16');
  const k1 = KN(g, 'KL.1/2026'), k2 = KN(g, 'KL.2/2026');
  assert.ok(k1.CustID); assert.equal(k1.EndCustID, k1.CustID);
  assert.equal(k2.CustID, ''); assert.equal(k2.CustMirip, 'pel:' + k1.CustID);
  assert.equal(g.tab('Customer').length, 1);
  assert.equal(g.tab('Config').find(c => c.Key === 'RATA_MULAI'), undefined);
  assert.ok(g.tab('Log').some(l => l.Aksi === 'MIGRASI_SKEMA' && /nama customer baku/.test(l.Catatan)));
});

test('template 14 kolom + export: kolom Customer baku, tanpa Jenis Dok', () => {
  const { g, t } = siapkan();
  ok(g.api(t, 'upload.template'));
  const tmp = Object.values(g.files).find(f => /^SKM_sementara_template/.test(f.name));
  assert.deepEqual(tmp.getSheetByName('Kontrak').data[0].filter(Boolean), ['No. Kontrak *', 'Judul Kontrak *', 'Tahun Project', 'Customer', 'End Customer', 'Nilai Kontrak', 'Segment', 'Jumlah Lokasi',
    'No. SO', 'No. MI', 'PIC BAST', 'Tanggal BAST', 'Tanggal Sertim BAST', 'Penerima Sertim']);
  const kol = g.ctx.KOL_EXPORT_;
  assert.ok(kol.indexOf('Customer baku') > 0 && kol.indexOf('End customer baku') > 0); assert.equal(kol.indexOf('Jenis Dok'), -1);
});

test('LAP rata-rata (4D): mulai tahap pertama → tanggal Sertim; susulan tidak ikut rata-rata tapi tetap selesai; per tahap pakai tanggal dokumen', () => {
  const LAP = createGas().ctx.LAP, ref = KD.siapkanRef({ tahap: [['KOMPULIR', 1], ['SIRKULIR', 2], ['BAST_DONE', 3], ['TAKEOUT', 4]].map(([k, u]) => ({ Kode: k, Urutan: String(u), Label: k, Penutup: k === 'TAKEOUT' ? 'TRUE' : 'FALSE', BatasAgingHari: '14', Aktif: 'TRUE' })) });
  const data = {
    Kontrak: [{ KontrakID: 'K1', StatusKontrak: 'CLOSE', CreatedAt: '2026-03-01 09:00:00', NilaiKontrak: '10' }, { KontrakID: 'K2', StatusKontrak: 'CLOSE', CreatedAt: '2026-12-10 09:00:00', NilaiKontrak: '5' }],
    BAST: [{ BASTID: 'K1-B1', KontrakID: 'K1', KodeTahap: 'TAKEOUT', TglBastDone: '2026-03-20', TglSertimAR: '2026-03-31', TglTahapMulai: '2026-04-02 10:00:00' },
           { BASTID: 'K2-B1', KontrakID: 'K2', KodeTahap: 'TAKEOUT', TglBastDone: '2026-10-01', TglSertimAR: '2026-10-21', TglTahapMulai: '2026-12-10 09:00:00' }],
    RiwayatTahap: [{ KontrakID: 'K1', BASTID: 'K1-B1', Siklus: '1', KodeTahap: 'KOMPULIR', Masuk: '2026-03-01 09:00:00' }, { KontrakID: 'K1', BASTID: 'K1-B1', Siklus: '1', KodeTahap: 'SIRKULIR', Masuk: '2026-03-10 09:00:00' },
                   { KontrakID: 'K1', BASTID: 'K1-B1', Siklus: '1', KodeTahap: 'BAST_DONE', Masuk: '2026-03-25 09:00:00' }, { KontrakID: 'K1', BASTID: 'K1-B1', Siklus: '1', KodeTahap: 'TAKEOUT', Masuk: '2026-04-02 10:00:00' },
                   { KontrakID: 'K2', BASTID: 'K2-B1', Siklus: '1', KodeTahap: 'TAKEOUT', Masuk: '2026-12-10 09:00:00' }],
    Kendala: [], lokasi: {}
  };
  const L = LAP.hitung(data, ref, { per: LAP.periode({ jenis: 'TAHUN', tahun: 2026 }, '2026-12-31'), filter: {} });
  assert.equal(L.ringkas.selesai, 2, 'K2 (susulan) tetap selesai di bulan Sertim-nya');
  assert.equal(L.ringkas.rataLama, 30, 'K1: 01/03 → Sertim 31/03 (bukan tanggal klik 02/04)');
  assert.equal(L.ringkas.nRata, 1); assert.equal(L.ringkas.nSusulan, 1);
  const tp = kode => L.tahap.find(x => x.kode === kode);
  assert.equal(tp('SIRKULIR').rata, 10, 'Sirkulir berakhir di tanggal BAST Done 20/03');
  assert.equal(tp('BAST_DONE').rata, 11, 'BAST Done 20/03 → Sertim 31/03');
  assert.equal(L.daftar.selesai.find(x => x.kid === 'K2').tgl, '2026-10-21');
  const bulan = L.seri.label.indexOf('Okt'); assert.equal(L.seri.selesai[bulan], 1, 'CLOSE dihitung di bulan Sertim (Oktober), bukan Desember');
});
