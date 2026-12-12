// F4a.2: UPDATE SI (kendala/tahap; update detil), satu kendala, CLOSE → AR, tanpa verifikasi, migrasi data, Antrian "diabaikan", script penerima v4.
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

test('UPDATE SI ke sheet: "Tahap; Update detil", lalu "Kendala; Update detil"; hanya UIC + UPDATE SI yang ditulis; CLOSE → AR', () => {
  const { g, t, unit } = siapkan();
  for (const no of ['KL.0001/TSAT/2026', 'KL.0002/TSAT/2026']) ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'K', UIC: 'SO-FF', UpdateDetil: no.includes('0001') ? 'eviden 18/24' : '' } } }));
  const id = ok(g.api(t, 'target.simpan', { target: TARGET, kolom: KOLOM, rahasia: 'r' })).id;
  ok(g.api(t, 'target.tes', { id }));
  ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 2, 4), 'Kompulir Eviden; eviden 18/24'); assert.equal(sel(unit, 2, 3), 'SO-FF');
  assert.equal(sel(unit, 3, 4), 'Kompulir Eviden', 'tanpa update detil: tanpa "; …"');
  assert.equal(sel(unit, 2, 5), 'catatan unit', 'kolom lain tidak disentuh');
  ok(kop(g, t, 'K-000001', 'kendala.pilih', { Jenis: 'KENDALA_CUST' }));
  ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 2, 4), 'Kendala Sisi Customer; eviden 18/24');
  // selesai → kembali ke tahap
  ok(kop(g, t, 'K-000001', 'kendala.pilih', { Jenis: '' }));
  ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 2, 4), 'Kompulir Eviden; eviden 18/24');
  // CLOSE → UIC AR ditulis
  const b = g.tab('BAST').find(x => x.KontrakID === 'K-000002');
  ok(kop(g, t, 'K-000002', 'bast.tahap', { id: b.BASTID, ke: 'TAKEOUT', TglBastDone: '2026-01-05' }));
  assert.equal(g.tab('Kontrak').find(k => k.KontrakID === 'K-000002').UIC, 'AR');
  ok(g.api(t, 'target.update', { id }));
  assert.equal(sel(unit, 3, 3), 'AR');
});

test('Antrian: nomor yang sudah diabaikan tidak dihitung lagi sebagai nomor baru; BUKAN_FF yang kini milik FF dibuka lagi', () => {
  const { g, t } = siapkan();
  const id = ok(g.api(t, 'target.simpan', { target: TARGET, kolom: KOLOM, rahasia: 'r' })).id;
  ok(g.api(t, 'target.tes', { id }));
  let c = ok(g.api(t, 'target.cek', { id }));
  assert.equal(c.n.baru, 3);
  const a1 = g.tab('Antrian').find(a => a.NoKontrak === 'KL.0001/TSAT/2026');
  ok(g.api(t, 'antrian.abaikan', { ids: [a1.AntrianID], alasan: 'baris uji' }));
  c = ok(g.api(t, 'target.cek', { id }));
  assert.equal(c.n.baru, 2); assert.equal(c.n.abai, 1); assert.equal(c.rows.find(r => r.r === 2).st, 'ABAI');
  // BUKAN_FF dibuka lagi bila kini di baris FF
  const a2 = g.tab('Antrian').find(a => a.NoKontrak === 'KL.0002/TSAT/2026');
  g.ctx.Repo.ubah('Antrian', a2.AntrianID, { Status: 'BUKAN_FF' }); g.baru();
  c = ok(g.api(t, 'target.cek', { id }));
  assert.equal(g.tab('Antrian').find(a => a.AntrianID === a2.AntrianID).Status, 'BARU'); assert.equal(c.antrianBaru, 1);
});

test('migrasi data F4a.2 (sekali): verifikasi dihapus, CLOSE → AR, pemetaan Kendala Umum → UPDATE SI, field lama dibuang, FIELD_WAJIB baru', () => {
  const { g, t } = siapkan();
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.0001/TSAT/2026', JudulKontrak: 'K', UIC: 'SO-FF' } } }));
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.0002/TSAT/2026', JudulKontrak: 'K', UIC: 'SO-FF' } } }));
  const lama = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'KENDALA_DETIL', Arah: 'TULIS', JudulHeader: 'UPDATE SI' }, { Field: 'TAHAP', Arah: 'TULIS', JudulHeader: 'UIC TSAT 30/11' }];
  const id = ok(g.api(t, 'target.simpan', { target: TARGET, kolom: lama, rahasia: 'r' })).id;
  const R = g.ctx.Repo;
  // tiru data sebelum F4a.2
  const row = kid => Object.assign({}, g.tab('Kontrak').find(k => k.KontrakID === kid));
  R.besarTulis('Kontrak', Object.assign(row('K-000001'), { PerluVerifikasi: 'TRUE' }));
  R.besarTulis('Kontrak', Object.assign(row('K-000002'), { StatusKontrak: 'CLOSE' }));
  R.ubah('Config', 'FIELD_WAJIB', { Nilai: 'Customer,EndCustomer,NilaiKontrak,Segment,Populasi,OrderInternal' }, 'uji');
  R.ubah('_Meta', 'F4A2_DATA', { Nilai: '' }, 'uji'); R._reset();
  g.ctx.setup(); g.baru();
  const K = kid => g.tab('Kontrak').find(k => k.KontrakID === kid);
  assert.equal(K('K-000001').PerluVerifikasi, 'FALSE');
  assert.equal(K('K-000002').UIC, 'AR');
  assert.deepEqual(g.tab('TargetKolom').filter(k => k.TargetID === id).map(k => k.Field + ':' + k.JudulHeader), ['KUNCI:No SPK', 'UPDATE_SI:UPDATE SI']);
  assert.equal(g.tab('Config').find(c => c.Key === 'FIELD_WAJIB').Nilai, 'Customer,EndCustomer,TahunProject,NilaiKontrak,Segment,OrderInternal');
  assert.ok(g.tab('Log').some(l => l.Aksi === 'MIGRASI_SKEMA' && /UPDATE SI/.test(l.Catatan)) || g.logs.some(x => /UPDATE SI/.test(x)));
});

test('script penerima v4: rincian waktu di dalam penerima ikut di hasil Cek', () => {
  const { g, t } = siapkan();
  const id = ok(g.api(t, 'target.simpan', { target: TARGET, kolom: KOLOM, rahasia: 'r' })).id;
  assert.equal(ok(g.api(t, 'target.tes', { id })).versi, 4);
  const c = ok(g.api(t, 'target.cek', { id }));
  assert.ok(c.waktu.penerima && ['buka', 'judul', 'data', 'rumus', 'total'].every(k => typeof c.waktu.penerima[k] === 'number'));
});
