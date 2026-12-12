// F4b.2: UIC otomatis per kendala, Kontrak Perpanjangan (arsip + buka lagi), arsip manual Selesai/Dobel/Batal + tulis sekali ke sheet, nomor mirip, migrasi. (Dasar dari F4b.1:) tanggal BAST Done & serah terima AR, UPDATE SI baru, Update detil dikosongkan saat pindah tahap, SO/MI apa adanya, migrasi data.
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
RAW.kendala.forEach(k => { k.UicOtomatis = { REV_KONTRAK: 'COMM-SEG', REV_DOKUMEN: 'SO-FF', RETURN_CUST: 'SO-FF', KENDALA_CUST: 'COMM-SEG', LAINNYA: 'MANUAL' }[k.Kode]; });
RAW.kendala.push({ Kode: 'KONTRAK_PERPANJANGAN', Label: 'Kontrak Perpanjangan', WajibKeterangan: 'FALSE', MemicuReopen: 'FALSE', Aktif: 'TRUE', Urutan: '6', UicOtomatis: 'SO-SLAM', DetilOtomatis: 'Butuh BAPL/BAPLA', Arsipkan: 'TRUE' });
const ref = KD.siapkanRef(RAW);
const cfg = { TAHAP_REOPEN: 'DRAFTING', DOKTAGIH_DEFAULT_DIRECT: 'BAA', DOKTAGIH_DEFAULT_INDIRECT: 'BAST', DOKTAGIH_DEFAULT_BELUM: 'BAST' };
let seq = 0;
const ctx = (o = {}) => ({ user: 'edo', nama: 'Edo', alias: 'Edo', now: '2026-11-20 10:00:00', ref, cfg, izin: ['kontrak.lihat', 'kontrak.update', 'kontrak.daftar', 'kontrak.arsip', 'pic.atur'],
  idKontrak: () => 'K-' + String(++seq).padStart(6, '0'), ...o });
const buat = (f, extra = {}, c = ctx()) => KD.jalankan('kontrak.buat', null, { f: { NoKontrak: 'KL.1/2026', JudulKontrak: 'Uji', ...f }, ...extra }, c);

const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
const jalan = (op, b, data, c = ctx()) => KD.jalankan(op, b, data, c).bundle;

test('kendala → UIC otomatis: COMM-[segment], SO-FF, pilih manual; tanpa kendala = SO-FF', () => {
  let b = buat({ Segment: 'LBCS', UIC: 'SO-FF', UpdateDetil: 'x' }, { buatBast: true }).bundle;
  b = jalan('kendala.pilih', b, { Jenis: 'REV_KONTRAK' }); assert.equal(b.k.UIC, 'COMM-LBCS');
  b = jalan('kendala.pilih', b, { Jenis: 'REV_DOKUMEN' }); assert.equal(b.k.UIC, 'SO-FF');
  b = jalan('kontrak.ubah', b, { f: { UIC: 'COMM-GOS' } });
  b = jalan('kendala.pilih', b, { Jenis: 'LAINNYA' }); assert.equal(b.k.UIC, 'COMM-GOS', 'pilih manual: tidak diubah');
  b = jalan('kendala.pilih', b, { Jenis: '' }); assert.equal(b.k.UIC, 'SO-FF', 'tanpa kendala = FF');
  // segment kosong → UIC tidak diubah (dipilih manual)
  let c = buat({ UIC: 'SO-FF', UpdateDetil: 'x' }, { buatBast: true }).bundle;
  const r = KD.jalankan('kendala.pilih', c, { Jenis: 'KENDALA_CUST' }, ctx());
  assert.equal(r.bundle.k.UIC, 'SO-FF'); assert.equal(r.uicManual, true);
});

test('Kontrak Perpanjangan: UIC SO-SLAM, Update detil otomatis, UPDATE SI, diarsipkan; Buka lagi oleh PIC', () => {
  let b = buat({ UIC: 'SO-FF', UpdateDetil: 'lama' }, { buatBast: true }).bundle;
  b = jalan('kendala.pilih', b, { Jenis: 'KONTRAK_PERPANJANGAN' }, ctx({ izin: ['kontrak.lihat', 'kontrak.update'] }));
  assert.equal(b.k.UIC, 'SO-SLAM'); assert.equal(b.k.UpdateDetil, 'Butuh BAPL/BAPLA');
  assert.equal(KD.updateSI(b, ref), 'Kontrak Perpanjangan; Butuh BAPL/BAPLA');
  assert.equal(b.k.Arsip, 'TRUE'); assert.equal(b.k.JenisArsip, 'KENDALA'); assert.ok(KD.arsipTulis(b.k));
  b = jalan('kontrak.unarsip', b, {}, ctx({ izin: ['kontrak.lihat', 'kontrak.update'] }));
  assert.equal(b.k.Arsip, 'FALSE'); assert.equal(b.k.UIC, 'SO-FF'); assert.equal(b.k.UpdateDetil, '');
  assert.equal(KD.kendalaAktif(b).length, 0);
  assert.equal(KD.updateSI(b, ref), 'Kompulir Eviden');
});

test('arsip manual: Selesai / Dobel / Batal; catatan wajib untuk Dobel/Batal; data lama tanpa jenis', () => {
  const b = buat({}, { buatBast: true }).bundle;
  assert.throws(() => jalan('kontrak.arsip', b, { jenis: 'DOBEL' }), /Catatan wajib/);
  const d = jalan('kontrak.arsip', b, { jenis: 'DOBEL', catatan: 'dobel K-000009' });
  assert.equal(d.k.JenisArsip, 'DOBEL'); assert.equal(d.k.AlasanArsip, 'Dobel — dobel K-000009'); assert.ok(!KD.arsipTulis(d.k));
  const s = jalan('kontrak.arsip', b, { jenis: 'SELESAI' }); assert.ok(KD.arsipTulis(s.k));
  const lama = jalan('kontrak.arsip', b, { alasan: 'kontrak batal' }); assert.equal(lama.k.JenisArsip, 'BATAL');
  assert.throws(() => jalan('kontrak.arsip', b, { jenis: 'SELESAI' }, ctx({ izin: ['kontrak.lihat', 'kontrak.update'] })), /izin/);
});

test('server: arsip Selesai ditulis sekali lalu dilewati; Dobel tidak ditulis; nomor mirip → Samakan / Beda; migrasi menambah Kontrak Perpanjangan', () => {
  const URL = 'https://script.google.com/macros/s/AKfycbF4B2/exec';
  const unit = createUnit({ url: URL, secret: 'r', nama: 'Mansol', tabs: { Data: [['No SPK', 'UIC', 'UPDATE SI'], ['KL.0001/TSAT/2026', 'SO-FF', 'Kompulir Eviden'], ['KL.0002/TSAT/2026', 'SO-FF', 'Kompulir Eviden'],
    ['KL.0001//TSAT/2026', '', ''], ['KL.0003.TSAT/2026', '', '']] } });
  const g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; g.api(t, 'gantiPassword', { baru: 'Rahasia2026' });
  const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
  assert.ok(g.tab('Ref_Kendala').some(k => k.Kode === 'KONTRAK_PERPANJANGAN' && k.UicOtomatis === 'SO-SLAM' && k.Arsipkan === 'TRUE'));
  for (const no of ['KL.0001/TSAT/2026', 'KL.0002/TSAT/2026', 'KL.0003/TSAT/2026']) ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'K', UIC: 'SO-FF' } } }));
  const B = kid => g.tab('BAST').find(x => x.KontrakID === kid);
  const kop = (kid, op, data) => { const k = g.tab('Kontrak').find(x => x.KontrakID === kid);
    return ok(g.api(t, 'kontrak.op', { op, kid, versi: k.Version, bundle: { bast: g.tab('BAST').filter(x => x.KontrakID === kid), order: [], kend: [], alias: [] }, data })); };
  const id = ok(g.api(t, 'target.simpan', { target: { Nama: 'Mansol', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'Data' }, kolom: [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: 'UIC' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI' }], rahasia: 'r' })).id;
  ok(g.api(t, 'target.tes', { id }));
  ok(g.api(t, 'target.update', { id }));
  // K-1 CLOSE lalu diarsipkan Selesai SEBELUM Update (kasus K-000020); K-2 diarsipkan Dobel
  kop('K-000001', 'bast.tahap', { id: B('K-000001').BASTID, ke: 'TAKEOUT', TglBastDone: '2026-01-05', TglSertimAR: '2026-12-04', PenerimaAR: 'Facrul' });
  kop('K-000001', 'kontrak.arsip', { jenis: 'SELESAI' });
  kop('K-000002', 'kontrak.arsip', { jenis: 'DOBEL', catatan: 'dobel' });
  let u = ok(g.api(t, 'target.update', { id }));
  assert.equal(unit.tab('Data').sel(2, 2), 'AR'); assert.equal(unit.tab('Data').sel(2, 3), 'BAST serah terima AR tanggal 04/12/2026 oleh Facrul');
  assert.equal(u.rows.find(x => x.r === 3).st, 'DIARSIPKAN', 'Dobel: dilewati');
  const c = ok(g.api(t, 'target.cek', { id }));
  assert.equal(c.rows.find(x => x.r === 2).st, 'ARSIP_DITULIS', 'sesudah ditulis sekali: tidak ditulis lagi');
  // nomor mirip: KL.0001//TSAT/2026 dan KL.0003.TSAT/2026
  const A = ok(g.api(t, 'antrian.list'));
  assert.deepEqual(A.mirip.map(a => a.NoKontrak).sort(), ['KL.0001//TSAT/2026', 'KL.0003.TSAT/2026']);
  assert.equal(A.baru.length, 0);
  assert.ok(g.tab('Notifikasi').some(n => /nomor mirip perlu dikonfirmasi/.test(n.Judul)));
  const m1 = A.mirip.find(a => a.NoKontrak === 'KL.0001//TSAT/2026'), m3 = A.mirip.find(a => a.NoKontrak === 'KL.0003.TSAT/2026');
  assert.equal(m1.KontrakID, 'K-000001');
  ok(g.api(t, 'antrian.alias', { id: m3.AntrianID, kid: m3.KontrakID }));
  const r2 = ok(g.api(t, 'antrian.beda', { id: m1.AntrianID }));
  assert.equal(r2.antrian.baru[0].NoKontrak, 'KL.0001//TSAT/2026'); assert.equal(r2.antrian.mirip.length, 0);
  ok(g.api(t, 'target.cek', { id }));
  const A2 = ok(g.api(t, 'antrian.list'));
  assert.equal(A2.mirip.length, 0, 'tidak ditanyakan lagi'); assert.equal(A2.baru.length, 1);
  // migrasi pada DB lama tanpa Kontrak Perpanjangan
  const R = g.ctx.Repo;
  R.gantiSemua('Ref_Kendala', g.tab('Ref_Kendala').filter(k => k.Kode !== 'KONTRAK_PERPANJANGAN').map(k => ({ ...k, UicOtomatis: '', Arsipkan: '' })));
  R.ubah('_Meta', 'F4B2_DATA', { Nilai: '' }, 'uji'); R._reset();
  g.ctx.setup(); g.baru();
  const K = g.tab('Ref_Kendala');
  assert.ok(K.some(k => k.Kode === 'KONTRAK_PERPANJANGAN'));
  assert.equal(K.find(k => k.Kode === 'REV_KONTRAK').UicOtomatis, 'COMM-SEG'); assert.equal(K.find(k => k.Kode === 'AO_SID').UicOtomatis, 'COMM-SEG');
});

test('v4.6.1: nilai kontrak = jumlah semua baris FF nomor yang sama; Antrian menyimpan UIC di sheet', () => {
  const URL = 'https://script.google.com/macros/s/AKfycbF461/exec';
  const unit = createUnit({ url: URL, secret: 'r', nama: 'Mansol', tabs: { Data: [['No SPK', 'Penanda', 'UIC', 'UPDATE SI', 'Nilai'],
    ['TEL.9023/LG.270/DR4-11400000/2022', 'FF', 'SO-FF', '', '3.348.000'], ['TEL.9023/LG.270/DR4-11400000/2022', 'FF', 'SO-FF', '', '3.348.000'], ['TEL.9023/LG.270/DR4-11400000/2022', 'FF', 'SO-FF', '', '3.348.000'],
    ['TEL.9023/LG.270/DR4-11400000/2022', 'BILLCO', 'BILLCO', '', '3.348.000'], ['TEL.339/LG.270/DR5-11300000/2020', 'FF', 'COMM-ENS', '', '223.325.000']] } });
  const g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; g.api(t, 'gantiPassword', { baru: 'Rahasia2026' });
  const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
  const id = ok(g.api(t, 'target.simpan', { target: { Nama: 'Mansol', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'Data', FilterJudul: 'Penanda', FilterTeks: 'FF' }, kolom: [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: 'UIC' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI' }, { Field: 'NILAI', Arah: 'BACA', JudulHeader: 'Nilai' }], rahasia: 'r' })).id;
  ok(g.api(t, 'target.tes', { id }));
  ok(g.api(t, 'target.cek', { id }));
  const A = ok(g.api(t, 'antrian.list')).baru;
  const a1 = A.find(a => a.NoKontrak.startsWith('TEL.9023')), a2 = A.find(a => a.NoKontrak.startsWith('TEL.339'));
  assert.equal(a1.data.NILAI, '10044000', '3 baris FF dijumlah (baris BILLCO tidak)'); assert.equal(a1.data.__NILAI_BARIS, '3');
  assert.equal(a2.data._uic, 'COMM-ENS'); assert.equal(a2.data._uj, 'UIC'); assert.equal(a2.data._fv, 'FF');
  const r = ok(g.api(t, 'antrian.daftar', { items: [{ id: a1.AntrianID }] }));
  assert.equal(g.tab('Kontrak').find(k => k.KontrakID === r.dibuat[0].KontrakID).NilaiKontrak, '10044000');
});
