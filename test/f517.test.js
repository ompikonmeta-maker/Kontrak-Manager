// v5.17.0 (server): saringan Antrian (aturan sama di browser & server), periksa nomor, UIC ikut sheet saat mendaftarkan.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
const SKD = require('../src/shared/sync.js');
const URL = 'https://script.google.com/macros/s/AKfycbUNIT_SRG/exec', HDR = ['NO', 'NO KONTRAK', 'UIC', 'kendala Update', 'NAMA CUSTOMER', 'KET', 'TAHUN'];
const ok = r => { assert.ok(r.ok, r.pesan); return r.data; }, J = x => JSON.parse(JSON.stringify(x));
const BARIS = [
  [1, 'TEL.4517/LG.270/2024', 'SO-SLAM', '2. BELUM ADA BAST FF', 'Bank Jateng', 'menunggu tanda tangan', '2024'],
  [2, 'TEL.0881/LG.270/2025', 'COMM-ENS', '2. BELUM ADA BAST FF', 'Bank Papua', '', ''],
  [3, 'TEL.0900/LG.270/2025', 'SO-FF', '1. BAST ADA FF', 'Bank Papua', '', '2025'],
  [4, 'TEL.0901/LG.270/2023', 'SLAM JKT', '2.  BELUM ADA BAST FF', 'Kemenkes', '', ''],
  [5, 'TEL.0902/LG.270/2023', '', '1. BAST ADA FF', 'Kemenkes', '', ''],
  [6, 'TEL.0903/LG.270/2023', 'slam pusat', '1. BAST ADA FF', 'Kemenkes', '', '']];
function siapkan(baris, kontrak) {
  const unit = createUnit({ url: URL, secret: 'rahasia-uji', nama: 'Data', tabs: { A: [HDR].concat(baris.map(r => r.slice())) } }), g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; g.api(t, 'gantiPassword', { baru: 'Rahasia2026' });
  (kontrak || []).forEach(no => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'x', NamaPelanggan: 'PT', EndCustomer: 'PT', PIC: 'omPik' }, tahapAwal: 'KOMPULIR' } })));
  const kolom = [['KUNCI', 'KUNCI', 'NO KONTRAK'], ['UIC', 'TULIS', 'UIC', 'TRUE'], ['PELANGGAN', 'BACA', 'NAMA CUSTOMER'], ['KET_UPDATE', 'BACA', 'KET'], ['TAHUN', 'BACA', 'TAHUN']].map(x => ({ Field: x[0], Arah: x[1], JudulHeader: x[2], Terjemah: x[3] || 'FALSE' }));
  const id = ok(g.api(t, 'target.simpan', { target: { Nama: 'DATA 368M', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'A', BarisHeader: '1', FilterJudul: 'kendala Update', FilterTeks: 'FF' }, kolom, nilai: [['COMM-OLOS', 'SLAM PUSAT'], ['SO-FF', 'SO-FF'], ['SO-SLAM', 'SO-SLAM']].map(v => ({ Field: 'UIC', NilaiSKM: v[0], NilaiSheet: v[1] })), rahasia: 'rahasia-uji' })).id; ok(g.api(t, 'target.tes', { id }));
  return { g, t, id, unit, api: (a, p) => ok(g.api(t, a, p || {})) };
}
const no = xs => xs.map(a => a.NoKontrak.slice(4, 8)).join();

test('saringan: cari, banyak nomor, filter gabungan, angka pilihan, dan "bila dilepas"', () => {
  const x = siapkan(BARIS); x.api('target.cek', { id: x.id }); const A = x.api('antrian.list').baru, S = f => J(SKD.saringAntrian(A, f)); assert.equal(A.length, 6);
  assert.equal(S({}).n, 6); assert.equal(S({}).judulFv, 'kendala Update');
  assert.equal(no(S({ q: 'bank papua' }).rows), '0881,0900'); assert.equal(no(S({ q: 'tel 4517 lg' }).rows), '4517'); assert.equal(no(S({ q: 'tanda tangan' }).rows), '4517');
  const b = S({ q: 'TEL 4517 LG 270 2024\r\nTEL.0900/LG.270/2025\n\nTEL.9999/LG.270/2022\nTEL.0900/LG.270/2025' }); assert.equal(no(b.rows), '4517,0900'); assert.deepEqual(b.tidak, ['TEL.9999/LG.270/2022']);
  assert.deepEqual(S({ q: 'TEL.7777' }).tidak, ['TEL.7777']); assert.deepEqual(S({ q: 'TEL.4517/LG.270/2024\n' }).rows.length, 1, 'baris kosong di akhir tetap satu pencarian');
  const u = S({}).opsi.uic; assert.deepEqual(u.map(o => o.l + ':' + o.n), ['COMM-ENS:1', 'slam pusat:1', 'SLAM JKT:1', 'SO-FF:1', 'SO-SLAM:1', '(kosong):1'].sort((p, q) => (p[0] === '(') - (q[0] === '(') || p.localeCompare(q, 'id', { numeric: true })));
  const belum = '2. BELUM ADA BAST FF', bukan = u.filter(o => SKD.bukanFF(o.v)).map(o => o.v); assert.equal(bukan.length, 4);
  const h = S({ uic: bukan, fv: [belum] }); assert.equal(no(h.rows), '4517,0881,0901', 'spasi dobel di sheet dianggap sama');
  assert.deepEqual(h.opsi.fv.map(o => o.n), [1, 3], 'angka satu filter mengikuti filter lainnya'); assert.equal(h.opsi.uic.find(o => o.v === 'SO-FF').n, 0);
  const k = S({ uic: ['SO-FF'], fv: [belum], q: 'papua' }); assert.equal(k.n, 0); assert.deepEqual(k.lepas, { uic: 1, fv: 1 });
  assert.deepEqual(S({}).opsi.th.map(o => o.l + ':' + o.n), ['2025:2', '2024:1', '2023:3'], 'tahun dari nomor bila kolomnya kosong'); assert.equal(S({ ket: ['ADA'] }).n, 1);
  assert.equal(S({ uic: ['SUDAH-HILANG'] }).opsi.uic.some(o => o.v === 'SUDAH-HILANG' && o.n === 0), true); assert.equal(S({ uic: ['constructor'] }).n, 0);
});

test('UIC ikut sheet: SO-SLAM tetap, terjemahan target dipakai, yang tidak dikenal wajib dipilih; Update tidak mengubah sheet', () => {
  const x = siapkan(BARIS); x.api('target.cek', { id: x.id }); const A = x.api('antrian.list').baru, id = n => A.find(a => a.NoKontrak.includes(n)).AntrianID;
  assert.deepEqual(A.map(a => a.U), ['SO-SLAM', 'COMM-ENS', undefined, '', undefined, 'COMM-OLOS']);
  const items = A.map(a => ({ id: a.AntrianID }));
  assert.equal(x.g.api(x.t, 'antrian.daftar', { items, uic: 'SHEET', padan: { 'SLAM JKT': 'NGAWUR' } }).kode, 'VALIDASI'); assert.equal(x.g.tab('Kontrak').length, 0);
  const d = x.api('antrian.daftar', { items, uic: 'SHEET' }); assert.equal(d.dibuat.length, 5); assert.equal(d.gagal.length, 1); assert.match(d.gagal[0].pesan, /"SLAM JKT" di sheet belum dikenal SKM/); assert.equal(d.antrian.baru.length, 1);
  assert.equal(x.api('antrian.daftar', { items: [{ id: id('0901') }], uic: 'SHEET', padan: { 'slam  jkt': 'SO-SLAM' }, ringkas: true }).antrian, null);
  const per = Object.fromEntries(x.g.tab('Kontrak').map(k => [k.NoKontrak.slice(4, 8), k.UIC])); assert.deepEqual(per, { 4517: 'SO-SLAM', '0881': 'COMM-ENS', '0900': 'SO-FF', '0902': 'SO-FF', '0903': 'COMM-OLOS', '0901': 'SO-SLAM' });
  const u = x.api('target.update', { id: x.id }), sel = r => x.unit.tab('A').sel(r, 3); assert.deepEqual([2, 3, 4, 5, 6, 7].map(sel), ['SO-SLAM', 'COMM-ENS', 'SO-FF', 'SO-SLAM', 'SO-FF', 'SLAM PUSAT']);
  assert.ok(!u.ditulisSel.some(s => [2, 3, 4].includes(s.r)), 'baris yang UIC-nya sudah benar tidak ditulis'); assert.deepEqual(u.alarm.filter(a => a.j === 'TANPA_TERJEMAH'), []);
  x.g.clock.tambah(61000); x.api('target.cek', { id: x.id }); assert.deepEqual(x.g.tab('Notifikasi').filter(n => ['PINDAH_UIC', 'DIUBAH_LUAR'].includes(n.Jenis)), []); assert.ok(x.g.tab('Kontrak').every(k => k.Arsip === 'FALSE'));
});

test('tanpa pilihan UIC (halaman lama yang masih terbuka) atau "FF" → SO-FF seperti dulu', () => {
  const x = siapkan(BARIS); x.api('target.cek', { id: x.id }); const A = x.api('antrian.list').baru;
  x.api('antrian.daftar', { items: [{ id: A[0].AntrianID }] }); x.api('antrian.daftar', { items: [{ id: A[3].AntrianID }], uic: 'FF' }); assert.deepEqual(x.g.tab('Kontrak').map(k => k.UIC), ['SO-FF', 'SO-FF']);
});

test('periksa: nomor yang tidak ada di Antrian disebut keadaannya', () => {
  const x = siapkan(BARIS, ['KL.77/ABC/2026']); x.api('target.cek', { id: x.id }); const A = x.api('antrian.list').baru; x.api('antrian.abaikan', { ids: [A[2].AntrianID], alasan: 'baris uji' });
  const P = no => J(x.api('antrian.periksa', { no })).hasil;
  const r = P(['KL 77 ABC 2026', 'TEL.0900/LG.270/2025', 'TEL.4517/LG.270/2024', 'XX.1/2020', '']); assert.deepEqual(r.map(h => (h.x[0] || {}).st), ['TERDAFTAR', 'DIABAIKAN', undefined, undefined, undefined]);
  assert.equal(r[0].x[0].kid, 'K-000001'); assert.equal(r[0].x[0].arsip, false); assert.equal(r[1].x[0].cat, 'baris uji'); assert.equal(P(['77/ABC'])[0].x[0].kid, 'K-000001', 'potongan nomor'); assert.deepEqual(P(['abc'])[0].x, []);
});

test('lebih dari 2.000 nomor: disaring server, angka lengkap, semua ID yang cocok ikut', () => {
  const U = ['SO-FF', 'SO-SLAM', 'COMM-ENS', 'SLAM JKT'], baris = Array.from({ length: 6000 }, (_, i) => [i, 'SPK.' + (10000 + i) + '/2026', U[i % 4], i % 3 ? 'x FF' : 'y FF', 'PT ' + i % 9, '', '']);
  const x = siapkan(baris); x.api('target.cek', { id: x.id }); const urai = A => A.ids.map(g => { let n = 0; return [g.u, g.k, g.d.split(',').map(d => n += +d)]; });
  const A = x.api('antrian.list'); assert.equal(A.besar, true); assert.equal(A.n, 6000); assert.equal(A.baru.length, 2000); assert.equal(urai(A).reduce((a, g) => a + g[2].length, 0), 6000);
  const f = { q: 'pt 3', uic: ['SO-SLAM', 'SLAM JKT'], fv: ['Y FF'] }, B = x.api('antrian.list', { saring: f }), semua = x.g.tab('Antrian').map(a => ({ ...a, data: JSON.parse(a.Data), NamaTarget: 'DATA 368M' })), H = SKD.saringAntrian(semua, f);
  assert.ok(H.n > 100); assert.equal(B.n, H.n); assert.deepEqual(J(B.opsi), J(H.opsi)); assert.deepEqual(urai(B).flatMap(g => g[2]).sort((a, b) => a - b), H.rows.map(a => +a.AntrianID.slice(2)).sort((a, b) => a - b));
  assert.deepEqual(urai(B).map(g => g.slice(0, 2)).sort(), [['SLAM JKT', ''], ['SO-SLAM', 'SO-SLAM']]); assert.ok(JSON.stringify(A.ids).length < 40000);
  const d = x.api('antrian.abaikan', { ids: [B.baru[0].AntrianID], alasan: 'uji', saring: f }); assert.equal(d.antrian.n, H.n - 1); assert.equal(d.antrian.nBaru, 5999);
});
