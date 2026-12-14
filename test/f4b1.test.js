// F4b.1: tanggal BAST Done & serah terima AR, UPDATE SI baru, Update detil dikosongkan saat pindah tahap, SO/MI apa adanya, migrasi data.
const test = require('node:test');
const assert = require('node:assert/strict');
const KD = require('../src/shared/kd.js');

const RAW = {
  tahap: [['KOMPULIR', 'Kompulir Eviden'], ['DRAFTING', 'Drafting Dokumen'], ['REVIEW_CUST', 'Draft Review Customer'], ['SIRKULIR', 'Sirkulir Dokumen'], ['BAST_DONE', 'BAST Done'], ['TAKEOUT', 'BAST Takeout / BAST Sertim AR']]
    .map(([Kode, Label], i) => ({ Kode, Label, Urutan: String(i + 1), Penutup: Kode === 'TAKEOUT' ? 'TRUE' : 'FALSE', BatasAgingHari: '14', Aktif: 'TRUE' })),
  kendala: [['REV_KONTRAK', 'Revisi Kontrak', 1], ['REV_DOKUMEN', 'Revisi Dokumen', 1], ['RETURN_CUST', 'Return Customer', 1], ['KENDALA_CUST', 'Kendala Sisi Customer', 0], ['LAINNYA', 'Kendala Lainnya', 0]]
    .map(([Kode, Label, r], i) => ({ Kode, Label, WajibKeterangan: 'TRUE', MemicuReopen: r ? 'TRUE' : 'FALSE', Aktif: 'TRUE', Urutan: String(i + 1) })),
  push: [['CLOSE', 'BAST TAKEOUT/SERTIM AR'], ['KENDALA:REV_KONTRAK', 'REVISI KONTRAK'], ['KENDALA:REV_DOKUMEN', 'REVISI DOKUMEN'], ['KENDALA:RETURN_CUST', 'RETURN CUSTOMER'],
    ['KENDALA:KENDALA_CUST', 'KENDALA CUSTOMER'], ['KENDALA:*', 'KENDALA LAINNYA'], ['SISA_LOKASI', 'BAST PARSIAL - MENUNGGU SISA LOKASI'], ['TAHAP:BAST_DONE', 'BAST DONE'],
    ['TAHAP:SIRKULIR', 'SIRKULIR DOKUMEN'], ['TAHAP:REVIEW_CUST', 'DRAFT REVIEW CUSTOMER'], ['TAHAP:DRAFTING', 'DRAFTING DOKUMEN'], ['TAHAP:KOMPULIR', 'KOMPULIR EVIDEN'], ['BELUM_ADA_BAST', 'BELUM DIPROSES']]
    .map(([Kondisi, Nilai], i) => ({ Urutan: String(i + 1), Kondisi, Nilai, Aktif: 'TRUE' })),
  jenisDok: ['KL', 'WO', 'SPK', 'PO'].map((Kode, i) => ({ Kode, Label: Kode, Aktif: 'TRUE', Urutan: String(i + 1) })),
  populasi: ['TREG', 'SDA', 'PRM', 'DIRECT'].map((Kode, i) => ({ Kode, Label: Kode, Aktif: 'TRUE', Urutan: String(i + 1) })),
  segment: ['LBCS', 'GOS', 'ENS', 'OLOS'].map((Kode, i) => ({ Kode, Label: Kode, Aktif: 'TRUE', Urutan: String(i + 1) })),
  dokTagih: [{ Kode: 'BAST', Label: 'BAST', Aktif: 'TRUE', Urutan: '1' }, { Kode: 'BAA', Label: 'BAA', Aktif: 'TRUE', Urutan: '2' }]
};
const ref = KD.siapkanRef(RAW);
const cfg = { TAHAP_REOPEN: 'DRAFTING', DOKTAGIH_DEFAULT_DIRECT: 'BAA', DOKTAGIH_DEFAULT_INDIRECT: 'BAST', DOKTAGIH_DEFAULT_BELUM: 'BAST' };
let seq = 0;
const ctx = (o = {}) => ({ user: 'edo', nama: 'Edo', alias: 'Edo', now: '2026-11-20 10:00:00', ref, cfg, izin: ['kontrak.lihat', 'kontrak.update', 'kontrak.daftar', 'kontrak.arsip', 'pic.atur'],
  idKontrak: () => 'K-' + String(++seq).padStart(6, '0'), ...o });
const buat = (f, extra = {}, c = ctx()) => KD.jalankan('kontrak.buat', null, { f: { NoKontrak: 'KL.1/2026', JudulKontrak: 'Uji', ...f }, ...extra }, c);

const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
const jalan = (op, b, data, c = ctx()) => KD.jalankan(op, b, data, c).bundle;
const bid = b => b.bast[0].BASTID;

test('UPDATE SI: BAST Done (tanpa/dengan kendala), serah terima AR dengan nama, Update detil di belakang', () => {
  let b = buat({ UpdateDetil: 'eviden 18/24' }, { buatBast: true }).bundle;
  assert.equal(KD.updateSI(b, ref), 'Kompulir Eviden; eviden 18/24');
  b = jalan('bast.tahap', b, { id: bid(b), ke: 'BAST_DONE', TglBastDone: '02/12/2026' });
  assert.equal(b.bast[0].TglBastDone, '2026-12-02');
  assert.equal(b.k.UpdateDetil, '', 'pindah tahap → Update detil dikosongkan');
  assert.equal(KD.updateSI(b, ref), 'BAST DONE tanggal 02/12/2026');
  b = jalan('kendala.pilih', jalan('kontrak.ubah', b, { f: { UpdateDetil: 'tunggu TTD' } }), { Jenis: 'KENDALA_CUST' });
  assert.equal(KD.updateSI(b, ref), 'Kendala Sisi Customer; BAST DONE tanggal 02/12/2026; tunggu TTD');
  b = jalan('kendala.pilih', b, { Jenis: '' });
  const r = KD.jalankan('bast.tahap', b, { id: bid(b), ke: 'TAKEOUT', TglBastDone: '2026-01-05', TglSertimAR: '2026-12-16', PenerimaAR: 'Facrul' }, ctx());
  b = r.bundle;
  assert.equal(b.k.StatusKontrak, 'CLOSE'); assert.equal(b.k.UIC, 'AR');
  assert.equal(KD.updateSI(b, ref), 'BAST serah terima AR tanggal 16/12/2026 oleh Facrul');
  assert.equal(b.k.KendalaUmum, 'BAST serah terima AR tanggal 16/12/2026 oleh Facrul');
  assert.ok(r.log.some(l => l.aksi === 'UPDATE_DETIL' && l.lama === 'tunggu TTD' && /pindah tahap/.test(l.catatan)), 'isi lama tercatat di Riwayat');
  // tanggal & nama bisa diubah
  b = jalan('bast.ubah', b, { id: bid(b), TglSertimAR: '17/12/2026', PenerimaAR: 'Rina AR' });
  assert.equal(KD.updateSI(b, ref), 'BAST serah terima AR tanggal 17/12/2026 oleh Rina AR');
  assert.throws(() => jalan('bast.ubah', b, { id: bid(b), TglBastDone: '31-13-2026' }), /Tanggal BAST Done/);
  // tanpa tanggal dari API/impor: hari ini
  let c2 = buat({}, { buatBast: true }).bundle;
  c2 = jalan('bast.tahap', c2, { id: bid(c2), ke: 'BAST_DONE' });
  assert.equal(c2.bast[0].TglBastDone, '2026-11-20');
});

test('reopen mengosongkan Update detil; tahap lain tetap "Tahap; Update detil"', () => {
  let b = buat({}, { buatBast: true }).bundle;
  b = jalan('bast.tahap', b, { id: bid(b), ke: 'TAKEOUT', TglBastDone: '2026-01-05', TglSertimAR: '2026-12-16', PenerimaAR: 'Facrul' });
  b = jalan('kontrak.ubah', b, { f: { UpdateDetil: 'catatan setelah close' } });
  b = jalan('kendala.buka', b, { bastId: bid(b), Jenis: 'REV_DOKUMEN', Keterangan: 'revisi', tahapReopen: 'DRAFTING' });
  assert.equal(b.k.StatusKontrak, 'OPEN'); assert.equal(b.k.UpdateDetil, '');
  b = jalan('kendala.pilih', b, { Jenis: '' });
  b = jalan('kontrak.ubah', b, { f: { UpdateDetil: 'draft v2' } });
  assert.equal(KD.updateSI(b, ref), 'Drafting Dokumen; draft v2');
  // Update detil tidak dikosongkan saat kendala dipilih
  b = jalan('kendala.pilih', b, { Jenis: 'KENDALA_CUST' });
  assert.equal(b.k.UpdateDetil, 'draft v2');
});

test('v5.10.2: SO disimpan angkanya saja, MI seperti diketik; data lama ikut ditulis ulang tanpa dihapus; SO-A ≠ MI-A', () => {
  let b = buat({}).bundle;
  b = jalan('order.daftar', b, { teks: '123456, MI.9800' });
  assert.deepEqual(KD.hidup(b.order).map(o => [o.JenisOrder, o.NoOrder]), [['SO', '123456'], ['MI', 'MI.9800']]);
  assert.deepEqual(KD.hidup(b.order).map(KD.teksOrder), ['123456', 'MI.9800']);
  // data lama (sebelum F4b.1): MI tersimpan tanpa awalan
  b.order[1].NoOrder = '9800'; b.order[1].NoOrderNorm = '9800';
  assert.equal(KD.teksOrder(b.order[1]), 'MI 9800');
  const r = KD.jalankan('order.daftar', b, { teks: '123456, MI.9800' }, ctx());
  assert.equal(KD.hidup(r.bundle.order).length, 2, 'tidak dihapus/ditambah ulang');
  assert.equal(r.bundle.order[1].NoOrder, 'MI.9800');
  assert.ok(r.log.some(l => l.aksi === 'UBAH_ORDER' && l.baru === 'MI.9800'));
  b = jalan('order.daftar', buat({}).bundle, { teks: 'MI.9801/ABC/DEF/GHI/2026' });
  assert.deepEqual(KD.hidup(b.order).map(o => o.JenisOrder + ':' + o.NoOrder), ['MI:MI.9801/ABC/DEF/GHI/2026']);
  // bentuk dari gambar pengguna
  b = jalan('order.daftar', buat({}).bundle, { teks: 'so-010272\nSO 10271\nSO.10222\nSO 11323\nSO11323' });
  assert.deepEqual(KD.hidup(b.order).map(o => o.JenisOrder + ':' + o.NoOrder), ['SO:010272', 'SO:10271', 'SO:10222', 'SO:11323']);
  b = jalan('order.daftar', buat({}).bundle, { teks: 'SO-A, MI-A' });
  assert.deepEqual(KD.hidup(b.order).map(o => o.JenisOrder + ':' + o.NoOrder), ['SO:SO-A', 'MI:MI-A']);
});

test('server: migrasi F4b.1 mengisi tanggal dari tanggal masuk tahap; Update menulis rumus baru sekali untuk kontrak CLOSE', () => {
  const URL = 'https://script.google.com/macros/s/AKfycbF4B1/exec';
  const unit = createUnit({ url: URL, secret: 'r', nama: 'Mansol', tabs: { Data: [['No SPK', 'UIC', 'UPDATE SI'], ['KL.0001/TSAT/2026', '', ''], ['KL.0002/TSAT/2026', '', '']] } });
  const g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; g.api(t, 'gantiPassword', { baru: 'Rahasia2026' });
  const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
  for (const no of ['KL.0001/TSAT/2026', 'KL.0002/TSAT/2026']) ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'K', UIC: 'SO-FF' } } }));
  const kop = (kid, op, data) => { const k = g.tab('Kontrak').find(x => x.KontrakID === kid);
    return ok(g.api(t, 'kontrak.op', { op, kid, versi: k.Version, bundle: { bast: g.tab('BAST').filter(x => x.KontrakID === kid), order: [], kend: [], alias: [] }, data })); };
  const B = kid => g.tab('BAST').find(x => x.KontrakID === kid);
  kop('K-000001', 'bast.tahap', { id: B('K-000001').BASTID, ke: 'BAST_DONE', TglBastDone: '2026-11-30' });
  kop('K-000002', 'bast.tahap', { id: B('K-000002').BASTID, ke: 'TAKEOUT', TglBastDone: '2026-01-05', TglSertimAR: '2026-12-01', PenerimaAR: 'Facrul' });
  const id = ok(g.api(t, 'target.simpan', { target: { Nama: 'Mansol', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'Data' }, kolom: [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: 'UIC' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI' }], rahasia: 'r' })).id;
  ok(g.api(t, 'target.tes', { id }));
  ok(g.api(t, 'target.update', { id }));
  assert.equal(unit.tab('Data').sel(2, 3), 'BAST DONE tanggal 30/11/2026');
  assert.equal(unit.tab('Data').sel(3, 3), 'BAST serah terima AR tanggal 01/12/2026 oleh Facrul');
  // tiru data sebelum F4b.1: kolom tanggal kosong, UPDATE SI lama di sheet & jejak
  const R = g.ctx.Repo;
  for (const kid of ['K-000001', 'K-000002']) R.besarTulis('BAST', Object.assign({}, B(kid), { TglBastDone: '', TglSertimAR: '', PenerimaAR: '' }));
  R.ubah('_Meta', 'F4B1_DATA', { Nilai: '' }, 'uji'); R._reset();
  g.ctx.setup(); g.baru();
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(B('K-000001').TglBastDone), 'tanggal BAST Done dari tanggal masuk tahap');
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(B('K-000002').TglSertimAR)); assert.equal(B('K-000002').PenerimaAR, '');
  const kk = g.tab('Kontrak').find(x => x.KontrakID === 'K-000002');
  assert.match(kk.KendalaUmum, /^BAST serah terima AR tanggal \d\d\/\d\d\/\d{4}$/, 'tanpa nama → tanpa "oleh"');
  // Update menulis rumus baru sekali untuk kontrak CLOSE, lalu "tidak ditulis lagi"
  const u = ok(g.api(t, 'target.update', { id }));
  assert.ok(u.ditulisSel.some(x => x.r === 3 && x.field === 'UPDATE_SI'));
  const c = ok(g.api(t, 'target.cek', { id }));
  assert.equal(c.rows.find(x => x.r === 3).st, 'SELESAI');
});
