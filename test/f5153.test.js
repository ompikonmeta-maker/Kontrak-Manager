// v5.15.3: BAST Done tanpa UIC → SO-FF; UIC kosong di SKM tidak pernah mengosongkan sel UIC di sheet unit; data lama dirapikan sekali.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');

const URL = 'https://script.google.com/macros/s/AKfycbMANSOL/exec';
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
function siapkan(opts = {}) {
  const unit = createUnit({ url: URL, secret: 'r', nama: 'Mansol', versi: opts.versi, tabs: { 'Data Mansol': [['No SPK', 'UIC TSAT 21/11', 'UIC TSAT 30/11', 'UPDATE SI', 'Update Detail 21/11'],
    ['KL.0001/TSAT/2026', 'SO-FF', '', 'lama', 'catatan unit'], ['KL.0002/TSAT/2026', 'FF', '', '', ''], ['KL.0777/TSAT/2026', 'SO-FF', '', '', 'baru dari sheet'], ['KL.0888/TSAT/2026', 'COMM-GOS', '', '', '']] } });
  const g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  return { g, t, unit };
}
const sel = (u, r, c) => u.tab('Data Mansol').sel(r, c);
const kop = (g, t, kid, op, data) => { const k = g.tab('Kontrak').find(x => x.KontrakID === kid);
  return g.api(t, 'kontrak.op', { op, kid, versi: k.Version, bundle: { bast: g.tab('BAST').filter(b => b.KontrakID === kid), order: g.tab('OrderInternal').filter(o => o.KontrakID === kid), kend: g.tab('Kendala').filter(x => x.KontrakID === kid), alias: [] }, data }); };
const KOLOM = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: 'UIC TSAT 30/11' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI' },
  { Field: 'KET_UPDATE', Arah: 'BACA', JudulHeader: 'Update Detail 21/11' }];
const TARGET = { Nama: 'Mansol', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'Data Mansol', FilterJudul: 'UIC TSAT 21/11', FilterTeks: 'FF' };


const buat = (g, t, no, f) => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: Object.assign({ NoKontrak: no, JudulKontrak: 'K' }, f) } }));
const K = (g, id) => g.tab('Kontrak').find(k => k.KontrakID === id);
const keDone = (g, t, kid) => ok(kop(g, t, kid, 'bast.tahap', { id: g.tab('BAST').find(x => x.KontrakID === kid).BASTID, ke: 'BAST_DONE', TglBastDone: '2026-07-10' }));

test('BAST Done tanpa UIC → SO-FF (tercatat); UIC lain dan kendala aktif tidak disentuh', () => {
  const { g, t } = siapkan();
  buat(g, t, 'KL.0001/TSAT/2026'); buat(g, t, 'KL.0002/TSAT/2026', { UIC: 'COMM-GOS' });
  assert.equal(K(g, 'K-000001').UIC, '', 'tahap lain: tidak diisi otomatis');
  keDone(g, t, 'K-000001'); keDone(g, t, 'K-000002');
  assert.equal(K(g, 'K-000001').UIC, 'SO-FF'); assert.equal(K(g, 'K-000002').UIC, 'COMM-GOS');
  assert.equal(g.tab('Log').filter(l => l.Aksi === 'ATUR_UIC' && l.NilaiBaru === 'SO-FF').length, 1);
  const KD = g.ctx.KD, k = { UIC: '', TahapKontrak: 'BAST_DONE', StatusKontrak: 'OPEN' };
  assert.equal(KD.uicBastDone(k, false), true); assert.equal(KD.uicBastDone(k, true), false);
  assert.equal(KD.uicBastDone(Object.assign({}, k, { StatusKontrak: 'CLOSE' }), false), false);
});

test('Upload Excel: baris bertanggal BAST tanpa UIC → langsung SO-FF; baris tanpa tanggal juga SO-FF (v5.16.0)', () => {
  const { g, t } = siapkan();
  const r = ok(g.api(t, 'upload.simpan', { mode: 'lewati', file: 'x.xlsx', so: [], rows: [{ baris: 2, no: 'PO100813', judul: 'A', pel: 'TSGN', ec: 'TSGN', thn: '2026', tglBast: '2026-04-09' }, { baris: 3, no: 'PO100814', judul: 'B', pel: 'TSGN', ec: 'TSGN', thn: '2026' }] }));
  assert.equal(r.gagal.length, 0, JSON.stringify(r.gagal));
  const k = g.tab('Kontrak'); assert.deepEqual(k.map(x => x.TahapKontrak === 'BAST_DONE'), [true, false]); assert.deepEqual(k.map(x => x.UIC), ['SO-FF', 'SO-FF'], 'v5.16.0: Upload tahap mana pun tanpa UIC = SO-FF');
});

test('sinkron: UIC kosong di SKM tidak mengosongkan "SO-FF" di sheet; BAST Done menulis SO-FF di sel kosong; sel yang telanjur dikosongkan terisi lagi', () => {
  const { g, t, unit } = siapkan(), T = unit.tab('Data Mansol');
  T.set(2, 3, 'SO-FF');
  buat(g, t, 'KL.0001/TSAT/2026'); buat(g, t, 'KL.0002/TSAT/2026');
  const id = ok(g.api(t, 'target.simpan', { target: TARGET, kolom: KOLOM, rahasia: 'r' })).id; ok(g.api(t, 'target.tes', { id }));
  const c = ok(g.api(t, 'target.cek', { id })), u = c.rows.find(r => r.r === 2).sel.find(x => x.field === 'UIC');
  assert.equal(u.act, 'SAMA'); assert.equal(u.next, 'SO-FF');
  ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 2, 3), 'SO-FF', 'tidak dikosongkan'); assert.equal(sel(unit, 2, 4), 'Kompulir Eviden');
  keDone(g, t, 'K-000001'); keDone(g, t, 'K-000002'); ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 2, 3), 'SO-FF'); assert.equal(sel(unit, 3, 3), 'SO-FF', 'sel kosong terisi');
  assert.match(sel(unit, 3, 4), /^BAST DONE/i);
});

test('sinkron (aturan): terjemahan nilai tanpa UIC tidak jadi alarm; unit lain mengisi sesudah ditulis kosong → tetap alarm; jejak kosong → SO-FF ditulis', () => {
  const S = siapkan().g.ctx.SKD, r = (uic, now, jejak, tj) => { const o = { baris: [{ r: 2, kunci: 'KL.0001/TSAT/2026', sel: { UIC: { v: now } } }], tulis: ['UIC'], jejak, terjemah: tj ? { UIC: tj } : {},
    cari: () => ({ status: 'AKTIF', bundle: { k: { KontrakID: 'K-1', NoKontrak: 'KL.0001/TSAT/2026', NoKontrakNorm: 'N', UIC: uic, StatusKontrak: 'OPEN' }, bast: [], kend: [] } }) }; const x = S.rencana(o); return [x.rows[0].sel[0].act, x.tulis.length, x.alarm.length]; };
  assert.deepEqual([...r('', 'SO-FF', {})], ['SAMA', 0, 0]);
  assert.deepEqual([...r('', 'SO-FF', { 'N|UIC': '' })], ['SAMA', 0, 0]);
  assert.deepEqual([...r('', 'SO-FF', {}, { 'SO-FF': 'SO-FF' })], ['SAMA', 0, 0]);
  assert.deepEqual([...r('', 'COMM-GOS', { 'N|UIC': '' })], ['LUAR', 0, 1]);
  assert.deepEqual([...r('SO-FF', '', { 'N|UIC': '' })], ['TULIS', 1, 0]);
});

test('setup(): kontrak BAST Done lama tanpa UIC dirapikan sekali, tercatat di Log; lainnya tetap', () => {
  const { g, t } = siapkan(), R = g.ctx.Repo;
  for (const n of [1, 2, 3]) buat(g, t, 'KL.000' + n + '/TSAT/2026');
  for (const n of [1, 2]) keDone(g, t, 'K-00000' + n);
  for (const n of [1, 2]) R.besarTulis('Kontrak', Object.assign({}, R.besarBaca('Kontrak', 'K-00000' + n), { UIC: n === 1 ? '' : 'COMM-GOS' }));
  R.ubah('_Meta', 'UIC_BASTDONE', { Nilai: '' }, 'uji'); R._reset(); g.ctx.setup(); g.baru();
  assert.deepEqual(g.tab('Kontrak').map(k => k.UIC), ['SO-FF', 'COMM-GOS', '']);
  assert.ok(g.tab('Log').some(l => l.Aksi === 'ATUR_UIC' && l.EntitasID === 'K-000001' && /v5\.15\.3/.test(l.Catatan)));
});
