// v5.22.0 · Ganti kontrak (mockup rev 4): kontrak awal cancel & diarsipkan, dikaitkan ke kontrak pengganti; baris sheet nomor awal terus diisi mengikuti pengganti;
// kalimat adendum baru di sheet; Antrean dengan pilihan Ganti / Adendum; kaitan dilepas saat kontrak awal dibuka lagi.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
const KD = require('../src/shared/kd.js');
const SKD = require('../src/shared/sync.js');

const URL = 'https://script.google.com/macros/s/AKfycbMANSOL/exec';
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 700)); return r.data; };
const KOLOM = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: 'UIC' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI' }, { Field: 'NILAI', Arah: 'BACA', JudulHeader: 'Nilai' }];
const TARGET = { Nama: 'Mansol', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'Data', FilterJudul: 'Filter', FilterTeks: 'FF' };
function siapkan(baris) {
  const unit = createUnit({ url: URL, secret: 'r', nama: 'Mansol', tabs: { Data: [['No SPK', 'Filter', 'UIC', 'UPDATE SI', 'Nilai']].concat((baris || ['KL.011/2026', 'KL.012/2026']).map(no => [no, 'FF', '', '', '412500000'])) } });
  const g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' })); ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  const id = ok(g.api(t, 'target.simpan', { target: TARGET, kolom: KOLOM, rahasia: 'r' })).id; ok(g.api(t, 'target.tes', { id }));
  return { g, t, unit, id };
}
const user = (g, t, u, role, alias) => { const r = ok(g.api(t, 'users.simpan', { baru: true, username: u, nama: u, alias, role })), tk = g.api(null, 'login', { username: u, password: r.passwordAcak }).data.token; ok(g.api(tk, 'gantiPassword', { baru: 'Rahasia2026x' })); return tk; };
const K = (g, kid) => g.tab('Kontrak').find(x => x.KontrakID === kid), KN = (g, no) => g.tab('Kontrak').find(x => x.NoKontrak === no);
const B = (g, kid, tab) => g.tab(tab || 'BAST').filter(b => b.KontrakID === kid);
const kop = (g, t, kid, op, data) => g.api(t, 'kontrak.op', { op, kid, versi: K(g, kid).Version, bundle: { bast: B(g, kid), order: B(g, kid, 'OrderInternal'), kend: B(g, kid, 'Kendala'), alias: B(g, kid, 'KontrakAlias') }, data });
const buat = (g, t, no, f, orders) => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { orders: orders || [], f: { NoKontrak: no, JudulKontrak: 'Judul ' + no, NamaPelanggan: 'Samudra Contoh', EndCustomer: 'Samudra Contoh', TahunProject: '2026', NilaiKontrak: '412500000', PIC: 'omPik', UIC: 'SO-FF', ...(f || {}) } } })).bundle.k.KontrakID;
const tahap = (g, t, kid, ke, x) => ok(kop(g, t, kid, 'bast.tahap', { id: B(g, kid)[0].BASTID, ke, ...(x || {}) }));
const baris = (u, no) => { const d = u.tab('Data').data.find(r => r[0] === no); return { uic: d[2], si: d[3] }; };
const tulis = (g, t, id) => ok(g.api(t, 'target.update', { id }));

test('kalimat di sheet: pengganti / adendum + tahap atau kendala; kontrak yang ikut preceding tidak dobel kata tahap', () => {
  const b = (si, kend, x) => ({ k: { NoKontrak: 'KL.099', KendalaUmum: si, StatusKontrak: 'OPEN', ...(x || {}) }, kend: kend ? [{ Status: 'AKTIF' }] : [] });
  assert.equal(SKD.siNomor('GANTI', b('Kompulir Eviden')), 'Kontrak pengganti KL.099 tahap Kompulir Eviden');
  assert.equal(SKD.siNomor('ADENDUM', b('Revisi Dokumen', 1)), 'Kontrak adendum KL.099 kendala Revisi Dokumen');
  assert.equal(SKD.siNomor('GANTI', b('BAST Preceding P-1 tahap OGP', 0, { IndukID: 'K-9' })), 'Kontrak pengganti KL.099, BAST Preceding P-1 tahap OGP');
});

test('Ganti kontrak: nomor baru → kontrak dibuat dengan data disalin; kontrak awal cancel & utuh; baris sheet nomor awal ikut penggantinya sampai Closed', () => {
  const { g, t, unit, id } = siapkan(), a = buat(g, t, 'KL.011/2026', {}, [{ JenisOrder: 'SO', NoOrder: '1002003001' }]);
  buat(g, t, 'KL.012/2026'); tahap(g, t, a, 'KOMPULIR'); tulis(g, t, id);
  const siAwal = baris(unit, 'KL.011/2026').si; assert.doesNotMatch(siAwal, /pengganti/);
  const r = ok(g.api(t, 'ganti.atur', { kid: a, no: 'KL.099/2026' })), n = KN(g, 'KL.099/2026'), k = K(g, a);
  assert.equal(r.dibuat, true); assert.equal(r.bundles.length, 2);
  // kontrak awal
  assert.deepEqual([k.NoKontrak, KD.bool(k.Arsip), k.PenggantiID, k.StatusKontrak], ['KL.011/2026', true, n.KontrakID, 'OPEN']);
  assert.match(k.AlasanArsip, /diganti dengan kontrak KL\.099\/2026/); assert.ok(B(g, a, 'Kendala').some(x => x.Jenis === 'CANCEL' && x.Status === 'AKTIF'));
  assert.equal(B(g, a).length, 1); assert.equal(B(g, a)[0].KodeTahap, 'KOMPULIR'); assert.equal(B(g, a, 'OrderInternal').length, 1);
  assert.match(KD.ubahAkhir(k).apa || k.UbahAkhir, /Ganti kontrak/);
  // kontrak pengganti: Q1 tahap awal, Q2 data disalin
  const awal = g.tab('Ref_Tahap').filter(x => KD.bool(x.Aktif)).sort((x, y) => x.Urutan - y.Urutan)[0].Kode;
  assert.deepEqual([n.JudulKontrak, n.NamaPelanggan, n.TahunProject, n.NilaiKontrak, n.PIC, n.UIC, n.StatusKontrak, KD.bool(n.Arsip)], ['Judul KL.011/2026', 'Samudra Contoh', '2026', '412500000', 'omPik', 'SO-FF', 'OPEN', false]);
  assert.equal(B(g, n.KontrakID).length, 1); assert.equal(B(g, n.KontrakID)[0].KodeTahap, awal); assert.equal(B(g, n.KontrakID, 'OrderInternal')[0].NoOrder, '1002003001');
  const log = g.tab('Log').filter(l => l.Aksi === 'GANTI_KONTRAK'); assert.deepEqual(log.map(l => l.EntitasID || l.ID || l.Id).sort(), [a, n.KontrakID].sort());
  // sheet: baris nomor awal
  tulis(g, t, id); assert.match(baris(unit, 'KL.011/2026').si, /^Kontrak pengganti KL\.099\/2026 tahap /); assert.equal(baris(unit, 'KL.011/2026').uic, 'SO-FF', 'Q7: UIC ikut kontrak pengganti, bukan COMM');
  assert.doesNotMatch(baris(unit, 'KL.012/2026').si, /pengganti/);
  tahap(g, t, n.KontrakID, 'REVIEW_CUST'); tulis(g, t, id); assert.match(baris(unit, 'KL.011/2026').si, /^Kontrak pengganti KL\.099\/2026 tahap .*[Rr]eview/);
  ok(kop(g, t, n.KontrakID, 'kendala.pilih', { Jenis: 'KENDALA_CUST' }));
  tulis(g, t, id); assert.match(baris(unit, 'KL.011/2026').si, /^Kontrak pengganti KL\.099\/2026 kendala /);
  ok(kop(g, t, n.KontrakID, 'kendala.pilih', { Jenis: '' }));
  tahap(g, t, n.KontrakID, 'TAKEOUT', { TglBastDone: '2026-10-03', TglSertimAR: '2026-10-10', PenerimaAR: 'Rina' }); tulis(g, t, id);
  const tutup = baris(unit, 'KL.011/2026'); assert.match(tutup.si, /^Kontrak pengganti KL\.099\/2026 tahap .*Rina/); assert.equal(tutup.uic, 'AR');
  assert.equal(K(g, a).StatusKontrak, 'OPEN', 'kontrak awal tidak ikut Closed');
});

test('sheet memakai nomor pengganti → baris biasa; notif baris nomor awal masuk ke kontrak pengganti; nilai di sheet nomor awal tidak ditawarkan', () => {
  const { g, t, unit, id } = siapkan(['KL.011/2026', 'KL.099/2026']), a = buat(g, t, 'KL.011/2026', { NilaiKontrak: '1' });
  ok(g.api(t, 'ganti.atur', { kid: a, no: 'KL.099/2026' })); const n = KN(g, 'KL.099/2026').KontrakID; tulis(g, t, id);
  assert.match(baris(unit, 'KL.011/2026').si, /^Kontrak pengganti/); assert.doesNotMatch(baris(unit, 'KL.099/2026').si, /pengganti|adendum/);
  assert.ok(!g.tab('Notifikasi').some(x => x.Jenis === 'DATA_BERUBAH' && x.KontrakID === a && !x.Selesai));
  g.clock.tambah(3600000); unit.tab('Data').set(2, 3, 'BILLCO'); unit.tab('Data').set(2, 4, 'diubah unit'); const tk = g.api(null, 'login', { username: 'admin', password: 'Rahasia2026' }).data.token;
  ok(g.api(tk, 'target.cek', { id })); const nt = g.tab('Notifikasi').filter(x => ['PINDAH_UIC', 'DIUBAH_LUAR'].includes(x.Jenis) && !x.Selesai);
  assert.ok(nt.length >= 1, 'ada notif'); assert.ok(nt.every(x => x.KontrakID === n), JSON.stringify(nt.map(x => [x.Jenis, x.KontrakID]))); assert.ok(nt.every(x => /diganti KL\.099/.test(x.Pesan)));
  const p = nt.find(x => x.Jenis === 'PINDAH_UIC'); if (p) { ok(g.api(tk, 'notif.putus', { id: p.NotifID, pilih: 'TETAP_FF' })); ok(g.api(tk, 'target.update', { id })); assert.equal(baris(unit, 'KL.011/2026').uic, 'SO-FF', 'Tetap FF menulis ulang baris nomor awal'); }
});

test('nomor sudah ada di SKM → hanya dikaitkan; rantai pengganti & adendum pengganti diikuti; pengikut preceding pindah ke pengganti', () => {
  const { g, t, unit, id } = siapkan(), a = buat(g, t, 'KL.011/2026'), b = buat(g, t, 'KL.050/2026', { NilaiKontrak: '900', JudulKontrak: 'Judul sendiri' }), p = buat(g, t, 'KL.012/2026');
  tahap(g, t, b, 'REVIEW_CUST'); ok(g.api(t, 'preceding.atur', { kid: p, no: 'KL.011/2026' })); assert.equal(K(g, p).IndukID, a);
  const r = ok(g.api(t, 'ganti.atur', { kid: a, no: 'KL.050/2026' })); assert.equal(r.dibuat, false);
  assert.deepEqual([K(g, b).NilaiKontrak, K(g, b).JudulKontrak, B(g, b).length], ['900', 'Judul sendiri', 1]); assert.equal(K(g, p).IndukID, b, 'kontrak perpanjangan ikut penggantinya');
  tulis(g, t, id); assert.match(baris(unit, 'KL.011/2026').si, /^Kontrak pengganti KL\.050\/2026 tahap /); assert.match(baris(unit, 'KL.012/2026').si, /^BAST Preceding KL\.050\/2026/);
  ok(kop(g, t, b, 'kontrak.ubah', { f: {}, adendum: 'KL.050-A/2026' })); tulis(g, t, id); assert.match(baris(unit, 'KL.011/2026').si, /^Kontrak pengganti KL\.050-A\/2026 tahap /);
  ok(g.api(t, 'ganti.atur', { kid: b, no: 'KL.077/2026' })); tulis(g, t, id); assert.match(baris(unit, 'KL.011/2026').si, /^Kontrak pengganti KL\.077\/2026 tahap /, 'pengganti dari pengganti');
  // pengganti ternyata dobel, digabung ke kontrak lain → baris mengikuti kontrak tujuannya
  const c = KN(g, 'KL.077/2026').KontrakID, z = buat(g, t, 'KL.088/2026'); ok(kop(g, t, z, 'alias.tambah', { NoAsli: 'KL.077/2026', sumber: 'GABUNG', catatan: 'x' })); ok(kop(g, t, c, 'kontrak.arsip', { jenis: 'DOBEL', catatan: 'digabung' }));
  tulis(g, t, id); assert.match(baris(unit, 'KL.011/2026').si, /^Kontrak pengganti KL\.088\/2026 tahap /, 'pengganti yang digabung');
});

test('izin & penolakan: tidak ada yang berubah bila ditolak', () => {
  const { g, t } = siapkan(), a = buat(g, t, 'KL.011/2026', { PIC: 'Baim' }), tb = user(g, t, 'baim', 'STAFF', 'Baim'), tc = user(g, t, 'cici', 'STAFF', 'Cici');
  const tolak = (tk, no, kode, kid) => { const r = g.api(tk, 'ganti.atur', { kid: kid || a, no }); assert.equal(r.ok, false, no); assert.equal(r.kode, kode, r.pesan); return r.pesan; };
  const n0 = g.tab('Kontrak').length; tolak(tc, 'KL.099/2026', 'IZIN_DITOLAK'); tolak(t, '  ', 'VALIDASI'); assert.match(tolak(t, ' kl.011/2026 ', 'VALIDASI'), /sama dengan nomor sekarang/);
  const c = buat(g, t, 'KL.CLOSED'); tahap(g, t, c, 'TAKEOUT', { TglBastDone: '2026-10-03', TglSertimAR: '2026-10-10', PenerimaAR: 'Rina' }); tolak(t, 'KL.099/2026', 'SUDAH_CLOSE', c);
  const e = buat(g, t, 'KL.EX'), f = buat(g, t, 'KL.PRE'); ok(g.api(t, 'preceding.atur', { kid: e, no: 'KL.PRE' })); tolak(t, 'KL.099/2026', 'SUDAH_IKUT', e); assert.match(tolak(t, 'KL.EX', 'SUDAH_IKUT', f), /preceding/);
  assert.equal(g.tab('Kontrak').length, n0 + 3); assert.equal(K(g, a).PenggantiID || '', ''); assert.equal(KD.bool(K(g, a).Arsip), false);
  ok(g.api(tb, 'ganti.atur', { kid: a, no: 'KL.099/2026' })); assert.equal(KN(g, 'KL.099/2026').PIC, 'Baim'); tolak(t, 'KL.100/2026', 'DIARSIPKAN');
  const z = buat(g, t, 'KL.Z'); tolak(t, 'KL.011/2026', 'DIARSIPKAN', z); ok(g.api(t, 'ganti.atur', { kid: z, no: 'KL.CLOSED' })); assert.equal(K(g, z).PenggantiID, c, 'pengganti yang sudah Closed boleh dikaitkan');
});

test('salah pilih: kontrak awal dibuka lagi → kaitan dilepas, pengganti tetap ada; Laporan: awal Cancel, nilainya tidak di Open', () => {
  const { g, t, unit, id } = siapkan(), a = buat(g, t, 'KL.011/2026'); buat(g, t, 'KL.012/2026', { NilaiKontrak: '100' }); ok(g.api(t, 'ganti.atur', { kid: a, no: 'KL.099/2026' }));
  const L = ok(g.api(t, 'laporan.buat', { periode: { jenis: 'TAHUN', tahun: g.ctx.Repo.sekarang().slice(0, 4) } })), teks = JSON.stringify(L); assert.match(teks, /KL\.099\/2026/);
  const cari = (o, re, jalur, out) => { if (o && typeof o === 'object') Object.keys(o).forEach(k => cari(o[k], re, jalur + '.' + k, out)); else if (re.test(String(jalur.split('.').pop()))) out.push([jalur, o]); return out; };
  const batal = cari(L, /batal|cancel/i, '', []).filter(x => typeof x[1] === 'number'); assert.ok(batal.some(x => x[1] === 1), JSON.stringify(batal)); const nilai = cari(L, /nilai.*open|open.*nilai/i, '', []).filter(x => typeof x[1] === 'number' && x[1] > 0);
  assert.ok(!nilai.some(x => x[1] === 825000100), JSON.stringify(nilai));
  ok(kop(g, t, a, 'kontrak.unarsip', {})); const k = K(g, a); assert.equal(k.PenggantiID, ''); assert.equal(KD.bool(k.Arsip), false); assert.ok(g.tab('Log').some(l => l.Aksi === 'LEPAS_GANTI'));
  assert.equal(KD.bool(KN(g, 'KL.099/2026').Arsip), false); tulis(g, t, id); assert.doesNotMatch(baris(unit, 'KL.011/2026').si, /pengganti/);
});

test('Antrean: nomor baru dari sheet → Ganti / Adendum / beda penulisan; nomor yang dicatat lewat form keluar dari Antrean', () => {
  const { g, t, unit, id } = siapkan(['KL.099/2026', 'KL.022-A/2026', 'KL-033 X/2026', 'KL.088/2026', 'KL.066-A/2026']), [a, b, c, d, e] = ['KL.011/2026', 'KL.022/2026', 'KL.033/2026', 'KL.044/2026', 'KL.066/2026'].map(no => buat(g, t, no));
  ok(g.api(t, 'target.cek', { id })); const A = no => g.tab('Antrian').find(x => x.NoKontrak === no), st = no => A(no).Status; assert.equal(g.tab('Antrian').filter(x => x.Status === 'BARU' || x.Status === 'MIRIP').length, 5);
  const r = ok(g.api(t, 'antrian.alias', { id: A('KL.099/2026').AntrianID, kid: a, jenis: 'GANTI' })); assert.ok(r.antrian); assert.equal(r.bundles.length, 2);
  assert.equal(st('KL.099/2026'), 'DIDAFTARKAN'); assert.equal(K(g, a).PenggantiID, KN(g, 'KL.099/2026').KontrakID);
  const r2 = ok(g.api(t, 'antrian.alias', { id: A('KL.022-A/2026').AntrianID, kid: b, jenis: 'ADENDUM' })); assert.equal(r2.bundle.k.NoKontrak, 'KL.022-A/2026'); assert.equal(st('KL.022-A/2026'), 'DIALIASKAN'); assert.equal(B(g, b, 'KontrakAlias')[0].Sumber, 'ADENDUM');
  ok(g.api(t, 'antrian.alias', { id: A('KL-033 X/2026').AntrianID, kid: c })); assert.equal(K(g, c).NoKontrak, 'KL.033/2026');
  ok(g.api(t, 'ganti.atur', { kid: d, no: 'KL.088/2026' })); assert.equal(st('KL.088/2026'), 'DIDAFTARKAN');
  ok(kop(g, t, e, 'kontrak.ubah', { f: {}, adendum: 'KL.066-A/2026' })); assert.equal(st('KL.066-A/2026'), 'DIALIASKAN');
  tulis(g, t, id); assert.doesNotMatch(baris(unit, 'KL.022-A/2026').si, /adendum/, 'sheet sudah memakai nomor adendum → tulisan biasa');
});

test('adendum: baris nomor awal → "Kontrak adendum [no] tahap …"; kalimat lama ikut berganti', () => {
  const { g, t, unit, id } = siapkan(), a = buat(g, t, 'KL.011/2026'); ok(kop(g, t, a, 'kontrak.ubah', { f: {}, adendum: 'KL.011-A/2026' })); tulis(g, t, id);
  assert.match(baris(unit, 'KL.011/2026').si, /^Kontrak adendum KL\.011-A\/2026 tahap /); tahap(g, t, a, 'REVIEW_CUST'); tulis(g, t, id); assert.match(baris(unit, 'KL.011/2026').si, /^Kontrak adendum KL\.011-A\/2026 tahap .*[Rr]eview/);
});

test('database lama (skema 17): kolom PenggantiID ditambah saat dibuka, isi lama tetap', () => {
  const { g, t } = siapkan(), a = buat(g, t, 'KL.011/2026'), R = g.ctx.Repo; g.props.SKEMA_TERPASANG = '17'; R.ubah('_Meta', 'SKEMA_VERSI', { Nilai: '17' }); g.baru(); g.ctx.doGet({ parameter: {} });
  assert.equal(g.props.SKEMA_TERPASANG, '18'); assert.equal(K(g, a).NoKontrak, 'KL.011/2026'); assert.equal(K(g, a).PenggantiID || '', '');
});
