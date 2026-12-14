// v5.10.0 (Mockup v5.10 rev 4): kontrak saling terkait — adendum, BAKD / BAST Eksepsi, preceding (perpanjangan),
// hitungan Laporan / export, sel sheet berisi beberapa nomor.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const KD = require('../src/shared/kd.js');
const SKD = require('../src/shared/sync.js');

const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 600)); return r.data; };
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  return { g, t };
}
function userBaru(g, t, username, role, alias) {
  const r = ok(g.api(t, 'users.simpan', { baru: true, username, nama: username, alias, role }));
  const tk = g.api(null, 'login', { username, password: r.passwordAcak }).data.token;
  ok(g.api(tk, 'gantiPassword', { baru: 'Rahasia2026x' }));
  return tk;
}
const K = (g, kid) => g.tab('Kontrak').find(x => x.KontrakID === kid);
const KN = (g, no) => g.tab('Kontrak').find(x => x.NoKontrak === no);
const B = (g, kid) => g.tab('BAST').filter(b => b.KontrakID === kid);
const kop = (g, t, kid, op, data) => { const k = K(g, kid);
  return g.api(t, 'kontrak.op', { op, kid, versi: k.Version, bundle: { bast: B(g, kid), order: [], kend: g.tab('Kendala').filter(x => x.KontrakID === kid),
    alias: g.tab('KontrakAlias').filter(x => x.KontrakID === kid) }, data }); };
const buat = (g, t, no, f) => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'Judul ' + no, NamaPelanggan: 'Bank Jateng', NilaiKontrak: '100000000', ...(f || {}) } } })).bundle.k.KontrakID;

test('KD: awalan UPDATE SI, pecah sel, peran hitung', () => {
  assert.equal(KD.awalanSI('BAKD', 'BAKD/12', { nilai: 'Kompulir' }), 'BAST diproses dengan BAKD BAKD/12 tahap Kompulir');
  assert.equal(KD.awalanSI('PRECEDING', 'P-1', { nilai: 'Revisi', kondisi: 'KENDALA:REV' }), 'BAST Preceding P-1 kendala Revisi');
  assert.equal(KD.awalanSI('ADENDUM', 'ADD-1', { nilai: 'Kompulir' }), 'BAST diproses berdasarkan nomor kontrak addendum ADD-1 tahap Kompulir');
  assert.deepEqual(KD.pecahSel('KL-001 / KL-002; KL-003\nKL-004'), ['KL-001', 'KL-002', 'KL-003', 'KL-004']);
  const list = [
    { KontrakID: 'K-1', Grup: 'BAKD', NilaiKontrak: '900' }, { KontrakID: 'K-2', IndukID: 'K-1', Ikut: 'BAKD', NilaiKontrak: '900' },
    { KontrakID: 'K-3', Grup: 'EKSEPSI', NilaiKontrak: '500' }, { KontrakID: 'K-5', IndukID: 'K-3', Ikut: 'EKSEPSI', NilaiKontrak: '500' }, { KontrakID: 'K-4', IndukID: 'K-3', Ikut: 'EKSEPSI', NilaiKontrak: '500' },
    { KontrakID: 'K-6', NilaiKontrak: '70' }, { KontrakID: 'K-7', IndukID: 'K-6', Ikut: 'PRECEDING', NilaiKontrak: '80' }];
  const p = KD.peranHitung(list);
  assert.deepEqual([p['K-1'].dihitung, p['K-1'].nilai, p['K-2'].dihitung], [true, 900, false]);
  assert.deepEqual([p['K-3'].dihitung, p['K-4'].dihitung, p['K-4'].nilai, p['K-4'].pertama, p['K-5'].nilai], [false, true, 500, true, 0]);
  assert.deepEqual([p['K-6'].dihitung, p['K-6'].nilai, p['K-7'].dihitung], [true, 70, false]);
});

test('adendum: nomor baru jadi No. kontrak, nomor lama jadi alias ADENDUM; hanya ADMIN / PIC; nomor dipakai → DOBEL; cari nomor lama tetap ketemu', () => {
  const { g, t } = siapkan();
  const kid = buat(g, t, 'KL.LAMA/2026', { PIC: 'Baim' });
  buat(g, t, 'KL.LAIN/2026');
  const tb = userBaru(g, t, 'baim', 'STAFF', 'Baim'), tc = userBaru(g, t, 'cici', 'STAFF', 'Cici');
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.ubah', kid, versi: K(g, kid).Version, bundle: { bast: B(g, kid), order: [], kend: [], alias: [] }, data: { f: { PIC: 'Cici' } } }));
  assert.equal(kop(g, tb, kid, 'kontrak.ubah', { f: {}, adendum: 'ADD-1' }).kode, 'IZIN_DITOLAK', 'bukan PIC kontrak ini');
  assert.equal(kop(g, tc, kid, 'kontrak.ubah', { f: {}, adendum: 'KL.LAIN/2026' }).kode, 'DOBEL');
  const r = ok(kop(g, tc, kid, 'kontrak.ubah', { f: { NilaiKontrak: '120000000' }, adendum: 'KL.ADD1/2026' }));
  assert.equal(r.adendum, 1);
  const k = K(g, kid);
  assert.equal(k.NoKontrak, 'KL.ADD1/2026'); assert.equal(k.NilaiKontrak, '120000000');
  const al = g.tab('KontrakAlias').filter(a => a.KontrakID === kid);
  assert.equal(al.length, 1); assert.equal(al[0].Sumber, 'ADENDUM'); assert.equal(al[0].NoAsli, 'KL.LAMA/2026'); assert.match(al[0].Catatan, /adendum ke-1/);
  assert.ok(g.tab('Log').some(l => l.Aksi === 'ADENDUM' && l.NilaiLama === 'KL.LAMA/2026' && l.NilaiBaru === 'KL.ADD1/2026'));
  ok(kop(g, t, kid, 'kontrak.ubah', { f: {}, adendum: 'KL.ADD2/2026' }));
  assert.equal(KD.adendumKe({ alias: g.tab('KontrakAlias').filter(a => a.KontrakID === kid) }), 2);
  // nomor lama sudah dipakai sebagai alias → kontrak baru dengan nomor itu ditolak
  assert.equal(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.LAMA/2026', JudulKontrak: 'x' } } }).kode, 'DOBEL');
  // sinkron: sheet masih memakai nomor lama → UPDATE SI diberi awalan adendum
  const ix = g.ctx.indeksSync_();
  const hit = ix[KD.normKey('KL.LAMA/2026')];
  assert.ok(hit && hit.adendum, 'indeks sinkron tahu nomor lama = adendum');
});

test('BAKD: buat dari kontrak yang dicentang; induk pegang BAST; anggota ikut tahap & UPDATE SI; BAST terkunci sampai No. BAKD Perikatan diisi', () => {
  const { g, t } = siapkan();
  const a = buat(g, t, 'KL.A/2026', { PIC: 'omPik' }), b = buat(g, t, 'KL.B/2026');
  assert.equal(g.api(t, 'grup.atur', { aksi: 'buat', jenis: 'BAKD', kids: [a, b] }).kode, 'VALIDASI', 'nilai total wajib');
  const r = ok(g.api(t, 'grup.atur', { aksi: 'buat', jenis: 'BAKD', nilai: '250.000.000', kids: [a, b] }));
  const ik = K(g, r.induk.k.KontrakID);
  assert.equal(ik.Grup, 'BAKD'); assert.equal(ik.KodeGrup, 'BAKD-0001'); assert.equal(ik.NoKontrak, 'BAKD-0001', 'belum ada nomor perikatan');
  assert.equal(ik.NilaiKontrak, '250000000');
  assert.match(ik.KendalaUmum, /^BAST diproses dengan BAKD \(nomor perikatan menyusul\) tahap /);
  for (const kid of [a, b]) {
    const k = K(g, kid);
    assert.equal(k.IndukID, ik.KontrakID); assert.equal(k.Ikut, 'BAKD'); assert.equal(k.KodeGrup, 'BAKD-0001');
    assert.equal(k.KendalaUmum, ik.KendalaUmum); assert.equal(k.NilaiKontrak, '250000000'); assert.equal(k.PIC, ik.PIC);
  }
  assert.ok(g.tab('Log').some(l => l.Aksi === 'GABUNG_GRUP' && l.NilaiBaru === 'BAKD-0001'));
  // anggota tidak bisa proses BAST sendiri
  assert.equal(kop(g, t, a, 'kendala.pilih', { Jenis: 'KENDALA_CUST' }).kode, 'IKUT_INDUK');
  assert.equal(kop(g, t, a, 'kontrak.ubah', { f: { NilaiKontrak: '1' } }).kode, 'IKUT_INDUK');
  // induk: BAST terkunci sampai nomor perikatan
  const bi = B(g, ik.KontrakID)[0];
  assert.ok(bi, 'induk punya BAST');
  assert.equal(kop(g, t, ik.KontrakID, 'bast.tahap', { id: bi.BASTID, ke: 'BAST_DONE', TglBastDone: '2026-10-03' }).kode, 'BAKD_PERIKATAN');
  ok(kop(g, t, ik.KontrakID, 'kontrak.ubah', { f: { NoKontrak: 'BAKD/0099/2026' }, alasan: 'nomor perikatan terbit' }));
  ok(kop(g, t, ik.KontrakID, 'bast.tahap', { id: bi.BASTID, ke: 'BAST_DONE', TglBastDone: '2026-10-03' }));
  const ik2 = K(g, ik.KontrakID);
  assert.equal(ik2.TahapKontrak, 'BAST_DONE');
  assert.match(ik2.KendalaUmum, /^BAST diproses dengan BAKD BAKD\/0099\/2026 tahap /);
  for (const kid of [a, b]) { assert.equal(K(g, kid).TahapKontrak, 'BAST_DONE'); assert.equal(K(g, kid).KendalaUmum, ik2.KendalaUmum); }
  assert.ok(g.tab('Log').some(l => l.Aksi === 'IKUT_INDUK' && l.EntitasID === a));
  // gabung kontrak lain + keluar
  const c = buat(g, t, 'KL.C/2026');
  ok(g.api(t, 'grup.atur', { aksi: 'gabung', induk: ik.KontrakID, kids: [c] }));
  assert.equal(K(g, c).TahapKontrak, 'BAST_DONE');
  assert.equal(g.api(t, 'grup.atur', { aksi: 'gabung', induk: ik.KontrakID, kids: [c] }).kode, 'SUDAH_IKUT');
  ok(g.api(t, 'grup.atur', { aksi: 'keluar', kids: [c] }));
  assert.equal(K(g, c).IndukID, ''); assert.equal(K(g, c).Ikut, '');
  assert.ok(!/BAKD/.test(K(g, c).KendalaUmum), 'UPDATE SI dihitung ulang dari BAST sendiri');
  // kontrak baru langsung masuk BAKD dari form Tambah kontrak
  const r2 = ok(g.api(t, 'grup.atur', { aksi: 'gabung', induk: ik.KontrakID, kids: [], baru: { f: { NoKontrak: 'KL.D/2026', JudulKontrak: 'Baru D' } } }));
  const d = KN(g, 'KL.D/2026');
  assert.equal(d.IndukID, ik.KontrakID); assert.equal(B(g, d.KontrakID).length, 0, 'kontrak baru tanpa BAST sendiri');
  assert.equal(r2.kontrak.length, 1);
});

test('BAST Eksepsi: tiap kontrak dihitung, nilai total sekali; Eksepsi tidak pernah terkunci', () => {
  const { g, t } = siapkan();
  const a = buat(g, t, 'KL.E1/2026'), b = buat(g, t, 'KL.E2/2026');
  const r = ok(g.api(t, 'grup.atur', { aksi: 'buat', jenis: 'EKSEPSI', nilai: '300000000', kids: [a, b] }));
  const ik = K(g, r.induk.k.KontrakID);
  assert.equal(ik.KodeGrup, 'EKS-0001'); assert.equal(ik.Grup, 'EKSEPSI');
  assert.ok(!/BAKD/.test(ik.KendalaUmum), 'Eksepsi memakai teks UPDATE SI biasa');
  const bi = B(g, ik.KontrakID)[0];
  ok(kop(g, t, ik.KontrakID, 'bast.tahap', { id: bi.BASTID, ke: 'BAST_DONE', TglBastDone: '2026-10-03' }));
  assert.equal(K(g, a).TahapKontrak, 'BAST_DONE');
  const p = KD.peranHitung(g.tab('Kontrak'));
  assert.equal(p[ik.KontrakID].dihitung, false);
  assert.equal(p[a].dihitung && p[b].dihitung, true);
  assert.equal(p[a].nilai + p[b].nilai, 300000000);
  // export: kolom BAKD/Eksepsi, Dihitung, Nilai dihitung; SUM nilai dihitung = 300 jt
  const d = g.ctx.dataSemua_(null, ['Kontrak', 'BAST', 'RiwayatTahap', 'Kendala', 'OrderInternal', 'KontrakAlias']);
  const x = g.ctx.aoaExport_(d, null, {}, KD.siapkanRef(g.ctx.refRaw_()));
  const h = x.tabs[0].aoa[0], rows = x.tabs[0].aoa.slice(1);
  const iD = h.indexOf('Dihitung'), iN = h.indexOf('Nilai dihitung'), iG = h.indexOf('BAKD / Eksepsi');
  assert.ok(iD > 0 && iN > 0 && iG > 0);
  assert.equal(rows.filter(r => r[iD] === 'Ya').reduce((s, r) => s + r[iN], 0), 300000000);
  assert.ok(rows.some(r => r[iG] === 'BAST Eksepsi EKS-0001'));
});

test('Laporan: BAKD dihitung 1 kontrak (nomor BAKD); kontrak terkait tidak', () => {
  const { g, t } = siapkan();
  const a = buat(g, t, 'KL.L1/2026'), b = buat(g, t, 'KL.L2/2026'); buat(g, t, 'KL.L3/2026');
  ok(g.api(t, 'grup.atur', { aksi: 'buat', jenis: 'BAKD', nilai: '200000000', perikatan: 'BAKD/7/2026', kids: [a, b] }));
  const th = Number(g.ctx.Utilities.formatDate(new g.ctx.Date(), 'Asia/Jakarta', 'yyyy'));
  const L = ok(g.api(t, 'laporan.buat', { periode: { jenis: 'TAHUN', tahun: th } }));
  assert.equal(L.ringkas.masuk, 2, 'BAKD + KL.L3 (anggota BAKD tidak dihitung)');
  // kode BAKD-0001 tetap bisa dicari (alias KODE)
  assert.ok(g.tab('KontrakAlias').some(x => x.NoAsli === 'BAKD-0001' && x.Sumber === 'KODE'));
});

test('preceding: kendala BAST Preceding → kontrak preceding baru; perpanjangan ikut tahap; preceding CLOSE → perpanjangan CLOSE; nomor sudah ada → ditautkan', () => {
  const { g, t } = siapkan();
  assert.ok(g.tab('Ref_Kendala').some(k => k.Kode === 'BAST_PRECEDING'));
  const pp = buat(g, t, 'KL.PANJANG/2026', { Segment: 'GOS', JumlahLokasi: '3', PIC: 'omPik' });
  assert.equal(g.api(t, 'preceding.atur', { kid: pp, no: 'KL.PRE/2025' }).kode, 'VALIDASI', 'judul wajib bila nomor baru');
  const r = ok(g.api(t, 'preceding.atur', { kid: pp, no: 'KL.PRE/2025', judul: 'Kontrak lama', tahun: '2025', nilai: '50000000' }));
  assert.equal(r.dibuat, true);
  const pre = KN(g, 'KL.PRE/2025');
  assert.equal(pre.Segment, 'GOS'); assert.equal(pre.JumlahLokasi, '3'); assert.equal(pre.PIC, 'omPik'); assert.equal(pre.SumberAwal, 'PRECEDING');
  const k = K(g, pp);
  assert.equal(k.IndukID, pre.KontrakID); assert.equal(k.Ikut, 'PRECEDING');
  assert.match(k.KendalaUmum, /^BAST Preceding KL\.PRE\/2025 tahap /);
  assert.ok(g.tab('Kendala').some(x => x.KontrakID === pp && x.Jenis === 'BAST_PRECEDING' && x.Status === 'AKTIF'));
  assert.equal(kop(g, t, pp, 'kendala.tutup', { id: g.tab('Kendala').find(x => x.KontrakID === pp).KendalaID }).kode, 'IKUT_INDUK');
  // preceding jalan → perpanjangan ikut; CLOSE → CLOSE dengan tanggal sama
  const bp = B(g, pre.KontrakID)[0];
  ok(kop(g, t, pre.KontrakID, 'bast.tahap', { id: bp.BASTID, ke: 'TAKEOUT', TglBastDone: '2026-10-03', TglSertimAR: '2026-10-10', PenerimaAR: 'Rina' }));
  const pre2 = K(g, pre.KontrakID), k2 = K(g, pp);
  assert.equal(pre2.StatusKontrak, 'CLOSE'); assert.equal(k2.StatusKontrak, 'CLOSE'); assert.equal(k2.TglClose, pre2.TglClose);
  // Laporan: preceding dihitung, perpanjangan tidak
  const p = KD.peranHitung(g.tab('Kontrak'));
  assert.equal(p[pre.KontrakID].dihitung, true); assert.equal(p[pp].dihitung, false);
  // nomor sudah ada → langsung ditautkan, tidak membuat kontrak baru
  const q = buat(g, t, 'KL.Q/2026'), ada = buat(g, t, 'KL.ADA/2025');
  const r2 = ok(g.api(t, 'preceding.atur', { kid: q, no: 'kl.ada/2025' }));
  assert.equal(r2.dibuat, false); assert.equal(K(g, q).IndukID, ada);
  // lepas preceding → kendala ditutup
  ok(g.api(t, 'grup.atur', { aksi: 'keluar', kids: [q] }));
  assert.equal(K(g, q).IndukID, '');
  assert.ok(!g.tab('Kendala').some(x => x.KontrakID === q && x.Status === 'AKTIF'));
});

test('sinkron: sel berisi beberapa nomor — satu kelompok → baris ditulis; campur → MULTI (Perlu Perhatian)', () => {
  const h = (kid, induk, ikut) => ({ status: 'AKTIF', bundle: { k: { KontrakID: kid, IndukID: induk || '', Ikut: ikut || '', Grup: '' } } });
  const idx = { 'NO-A001': h('K-1', 'K-9', 'BAKD'), 'NO-A002': h('K-2', 'K-9', 'BAKD'), 'NO-A003': h('K-3') };
  const cari = no => idx[KD.normKey(no)] || null;
  const satu = SKD.cekMulti('NO-A001 / NO-A002', cari);
  assert.ok(satu.hit && satu.n === 2, JSON.stringify(satu));
  const campur = SKD.cekMulti('NO-A001; NO-A003; NO-X009', cari);
  assert.equal(campur.st, 'MULTI'); assert.equal(campur.semuaAda, false); assert.equal(campur.nomor.length, 3);
});

test('upload Excel: sel berisi beberapa nomor → wajib pilih jenis; N kontrak + 1 BAKD; upload ulang → Sudah ada', () => {
  const { g, t } = siapkan();
  const base = { baris: 2, no: 'KL.U1/2026, KL.U2/2026, KL.U3/2026', judul: 'Pengadaan bersama', pel: 'Bank Jateng', end: 'Bank Jateng', nilai: '600000000', tglBast: '2026-10-01' };
  let r = ok(g.api(t, 'upload.simpan', { mode: 'lewati', file: 'x.xlsx', rows: [base], so: [] }));
  assert.equal(r.dibuat.length, 0); assert.match(r.gagal[0].err.join('|'), /pilih BAKD atau BAST Eksepsi/);
  r = ok(g.api(t, 'upload.simpan', { mode: 'lewati', file: 'x.xlsx', rows: [{ ...base, grupJenis: 'BAKD' }], so: [] }));
  assert.equal(r.dibuat.length, 4, '3 kontrak + 1 BAKD');
  const ik = g.tab('Kontrak').find(k => k.Grup === 'BAKD');
  assert.equal(ik.NilaiKontrak, '600000000'); assert.equal(ik.TahapKontrak, 'BAST_DONE', 'BAST-1 dari tanggal baris dipegang induk');
  ['KL.U1/2026', 'KL.U2/2026', 'KL.U3/2026'].forEach(no => { const k = KN(g, no); assert.equal(k.IndukID, ik.KontrakID); assert.equal(k.TahapKontrak, 'BAST_DONE'); assert.equal(B(g, k.KontrakID).length, 0); });
  r = ok(g.api(t, 'upload.simpan', { mode: 'lewati', file: 'x.xlsx', rows: [{ ...base, grupJenis: 'BAKD' }], so: [] }));
  assert.equal(r.dilewati, 1); assert.equal(r.dibuat.length, 0);
  // campuran nomor lama + baru → error
  r = ok(g.api(t, 'upload.simpan', { mode: 'lewati', file: 'x.xlsx', rows: [{ ...base, no: 'KL.U1/2026; KL.U9/2026', grupJenis: 'EKSEPSI' }], so: [] }));
  assert.match(r.gagal[0].err.join('|'), /sudah ada di SKM/);
});

test('v5.10.2: No. SO disimpan angkanya saja, MI tidak diubah (so-010272, SO 10271, SO.10222, SO11323); data lama ikut dirapikan saat setup; banding sheet tetap sama', () => {
  const { g, t } = siapkan();
  const kid = ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.SO1/2026', JudulKontrak: 'J', NamaPelanggan: 'Bank Jateng' },
    orders: [{ JenisOrder: 'SO', NoOrder: 'so-010272' }, { JenisOrder: 'SO', NoOrder: 'SO 10271' }, { JenisOrder: 'SO', NoOrder: 'SO.10222' }, { JenisOrder: 'MI', NoOrder: 'MI.9801/ABC/DEF/GHI/2026' }] } })).bundle.k.KontrakID;
  const O = () => g.tab('OrderInternal').filter(o => o.KontrakID === kid);
  assert.deepEqual(O().map(o => o.JenisOrder + ':' + o.NoOrder), ['SO:010272', 'SO:10271', 'SO:10222', 'MI:MI.9801/ABC/DEF/GHI/2026']);
  assert.equal(KD.angkaOrder('SO11323'), '11323'); assert.equal(KD.angkaOrder('MI.9801/X/2026'), 'MI.9801/X/2026'); assert.equal(KD.angkaOrder('SO-A'), 'SO-A');
  // upload: kolom No. SO
  const h = KD.periksaUpload(KD.barisDariAoa([['No. Kontrak *', 'Judul Kontrak *', 'No. SO'], ['KL.SO2/2026', 'B', 'SO 11323, so-1']], KD.KOL_UPLOAD), { ref: KD.siapkanRef({}), cfg: {}, pic: [], bolehPic: true, alias: '', hariIni: '2026-12-14', cariNomor: () => null });
  assert.deepEqual(h[0].orders.map(o => o.NoOrder), ['11323', '1']);
  // data lama dengan awalan → setup merapikan + Log
  const R = g.ctx.Repo;
  R.besarTulis('OrderInternal', Object.assign({}, O()[1], { NoOrder: 'SO 10271', NoOrderNorm: 'SO10271' }));
  R.besarTulis('OrderInternal', Object.assign({}, O()[3], { NoOrder: 'MI.9801/ABC/DEF/GHI/2026' }));
  R.ubah('_Meta', 'SO_ANGKA', { Nilai: '' }, 'uji'); R._reset();
  g.ctx.setup(); g.baru();
  assert.equal(O()[1].NoOrder, '10271'); assert.equal(O()[3].NoOrder, 'MI.9801/ABC/DEF/GHI/2026', 'MI tidak disentuh'); assert.equal(O()[1].NoOrderNorm, '10271');
  assert.ok(g.tab('Log').some(l => l.Aksi === 'UBAH_ORDER' && l.NilaiLama === 'SO 10271' && l.NilaiBaru === '10271'));
  // sheet unit menulis "SO 10271" → dianggap sama dengan SKM "10271"
  assert.equal(g.ctx.samaNilai_('NO_ORDER', 'SO 10271, so-010272', '010272, 10271'), true);
});
