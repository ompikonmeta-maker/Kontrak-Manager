// F5.2 v4.9.1: kontrak tanpa PIC tidak terlihat oleh MASTER tanpa Atur PIC & VIEWER (disaring di server: data awal, feed, buka, riwayat, arsip, export);
// Laporan tetap menghitung semua; rata-rata hari Laporan mulai Config RATA_MULAI.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');

const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 400)); return r.data; };
function userBaru(g, t, username, role, alias, ekstra) {
  const r = ok(g.api(t, 'users.simpan', { baru: true, username, nama: username, alias, role, izinTambahan: ekstra }));
  const tk = g.api(null, 'login', { username, password: r.passwordAcak }).data.token;
  assert.equal(g.api(tk, 'gantiPassword', { baru: 'Rahasia2026x' }).ok, true);
  return tk;
}
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  const te = userBaru(g, t, 'edo', 'STAFF', 'Edo'), tb = userBaru(g, t, 'baim', 'STAFF', 'Baim', ['pic.atur']), tv = userBaru(g, t, 'vina', 'VIEWER', 'Vina');
  for (const [no, pic] of [['KL.0001/2026', 'Edo'], ['KL.0002/2026', ''], ['KL.0003/2026', '']])
    ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'K', UIC: 'SO-FF', Segment: 'ENS', PIC: pic }, buatBast: true } }));
  return { g, t, te, tb, tv };
}
const K = (g, kid) => g.tab('Kontrak').find(x => x.KontrakID === kid);
const kop = (g, t, kid, op, data) => { const k = K(g, kid);
  return g.api(t, 'kontrak.op', { op, kid, versi: k.Version, bundle: { bast: g.tab('BAST').filter(b => b.KontrakID === kid), order: [], kend: g.tab('Kendala').filter(x => x.KontrakID === kid), alias: [] }, data }); };
const idSnap = d => { const T = d.snap.tabs.Kontrak, i = T.c.indexOf('KontrakID'); return T.r.map(r => r[i]).sort(); };
const kidTab = (d, tab) => { const T = d.snap.tabs[tab], i = T.c.indexOf('KontrakID'); return [...new Set(T.r.map(r => r[i]))].sort(); };

test('data awal: MASTER biasa & VIEWER tidak menerima kontrak tanpa PIC (beserta BAST-nya); ADMIN & MASTER ber-Atur PIC menerima semua', () => {
  const { g, t, te, tb, tv } = siapkan();
  assert.deepEqual(idSnap(ok(g.api(t, 'data.muat', {}))), ['K-000001', 'K-000002', 'K-000003']);
  assert.deepEqual(idSnap(ok(g.api(tb, 'data.muat', {}))), ['K-000001', 'K-000002', 'K-000003']);
  const de = ok(g.api(te, 'data.muat', {}));
  assert.deepEqual(idSnap(de), ['K-000001']); assert.deepEqual(kidTab(de, 'BAST'), ['K-000001']);
  assert.deepEqual(idSnap(ok(g.api(tv, 'data.muat', {}))), ['K-000001']);
  // boot (data ikut panggilan pertama) juga disaring
  const b = ok(g.api(te, 'boot', { data: true }));
  assert.deepEqual(idSnap(b.data), ['K-000001']);
  // cache snapshot bersama tidak ikut terpotong
  assert.deepEqual(idSnap(ok(g.api(t, 'data.muat', {}))), ['K-000001', 'K-000002', 'K-000003']);
});

test('feed: PIC ditunjuk → kontrak masuk ke browser MASTER; PIC dikosongkan → tanda hapus', () => {
  const { g, t, te, tb } = siapkan();
  const s0 = ok(g.api(te, 'data.muat', {})).snap.seq;
  ok(kop(g, tb, 'K-000002', 'kontrak.pic', { PIC: 'Edo' }));
  let f = ok(g.api(te, 'data.perubahan', { sejak: s0 }));
  assert.ok(f.entri.some(e => (e.bundles || []).some(b => b.k.KontrakID === 'K-000002' && b.k.PIC === 'Edo')));
  ok(kop(g, t, 'K-000001', 'kontrak.pic', { PIC: '' }));
  f = ok(g.api(te, 'data.perubahan', { sejak: s0 }));
  const last = f.entri[f.entri.length - 1];
  assert.deepEqual(last.hapus, ['K-000001']); assert.equal(last.bundles, undefined);
  // ADMIN tetap menerima bundle-nya
  const fa = ok(g.api(t, 'data.perubahan', { sejak: s0 }));
  assert.equal(fa.entri[fa.entri.length - 1].bundle.k.KontrakID, 'K-000001');
});

test('buka / ubah / riwayat / arsip / sheet kontrak tanpa PIC ditolak untuk MASTER biasa & VIEWER: "Kontrak tidak ditemukan atau belum ber-PIC."', () => {
  const { g, te, tv, tb } = siapkan();
  for (const [tk, aksi, p] of [[te, 'kontrak.riwayat', { kid: 'K-000002' }], [tv, 'kontrak.riwayat', { kid: 'K-000002' }], [te, 'arsip.buka', { kid: 'K-000002' }],
                              [te, 'sheet.kontrak', { kid: 'K-000002' }], [te, 'target.posisi', { kid: 'K-000002' }]]) {
    const r = g.api(tk, aksi, p); assert.equal(r.ok, false, aksi); assert.equal(r.kode, 'TIDAK_ADA', aksi); assert.match(r.pesan, /belum ber-PIC/);
  }
  const r = kop(g, te, 'K-000002', 'kendala.pilih', { Jenis: 'KENDALA_CUST', ambil: true });
  assert.equal(r.kode, 'TIDAK_ADA');
  ok(g.api(tb, 'kontrak.riwayat', { kid: 'K-000002' }));
  ok(g.api(te, 'kontrak.riwayat', { kid: 'K-000001' }));
});

test('export hanya kontrak yang terlihat; laporan tetap menghitung semua kontrak (P2)', () => {
  const { g, t, te } = siapkan();
  assert.equal(ok(g.api(te, 'export.kontrak', { cakupan: 'aktif' })).n, 1);
  assert.equal(ok(g.api(te, 'export.kontrak', { cakupan: 'filter', ids: ['K-000001', 'K-000002'] })).n, 1);
  assert.equal(ok(g.api(t, 'export.kontrak', { cakupan: 'aktif' })).n, 3);
  const th = Number(g.ctx.Utilities.formatDate(new g.ctx.Date(), 'Asia/Jakarta', 'yyyy'));
  const L = ok(g.api(te, 'laporan.buat', { periode: { jenis: 'TAHUN', tahun: th } }));
  assert.equal(L.ringkas.masuk, 3);
  assert.ok(L.daftar.masuk.some(r => r.kid === 'K-000002' && r.pic === ''), 'baris tanpa PIC tetap ada (tidak bisa dibuka di browser)');
});

test('Config RATA_MULAI: migrasi skema 11 menambah baris 2027-01-01; validasi tanggal', () => {
  const { g, t } = siapkan();
  assert.equal(g.tab('Config').find(c => c.Key === 'RATA_MULAI').Nilai, '2027-01-01');
  assert.equal(g.tab('_Meta').find(m => m.Key === 'SKEMA_VERSI').Nilai, '11');
  assert.equal(g.api(t, 'config.simpan', { key: 'RATA_MULAI', nilai: '2027-13-45' }).kode, 'VALIDASI');
  ok(g.api(t, 'config.simpan', { key: 'RATA_MULAI', nilai: '2026-06-01' }));
  assert.equal(g.ctx.APP.VERSI, '5.5.1');
});
