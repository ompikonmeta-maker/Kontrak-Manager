// F5.1 v4.9.0: PIC pindah ke MASTER yang mengubah kontrak dari detail kontrak (bukan ADMIN, bukan aksi massal/notif/Perlu Perhatian/Antrian/Gabungkan),
// kontrak tanpa PIC hanya diambil pemilik izin Atur PIC (bisa diberikan per user), semua MASTER boleh mengembalikan arsip.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const KD = require('../src/shared/kd.js');

const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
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
  const te = userBaru(g, t, 'edo', 'STAFF', 'Edo'), tu = userBaru(g, t, 'unggul', 'STAFF', 'Unggul'), tb = userBaru(g, t, 'baim', 'STAFF', 'Baim', ['pic.atur']);
  const tn = userBaru(g, t, 'tanpa', 'STAFF', ''), tv = userBaru(g, t, 'vina', 'VIEWER', 'Vina');
  for (const [no, pic] of [['KL.0001/2026', 'Edo'], ['KL.0002/2026', ''], ['KL.0003/2026', 'Edo']])
    ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'K', UIC: 'SO-FF', Segment: 'ENS', PIC: pic }, buatBast: true } }));
  return { g, t, te, tu, tb, tn, tv };
}
const kop = (g, t, kid, op, data) => { const k = g.tab('Kontrak').find(x => x.KontrakID === kid);
  return g.api(t, 'kontrak.op', { op, kid, versi: k.Version, bundle: { bast: g.tab('BAST').filter(b => b.KontrakID === kid), order: g.tab('OrderInternal').filter(o => o.KontrakID === kid),
    kend: g.tab('Kendala').filter(x => x.KontrakID === kid), alias: g.tab('KontrakAlias').filter(a => a.KontrakID === kid) }, data }); };
const K = (g, kid) => g.tab('Kontrak').find(x => x.KontrakID === kid);

test('izin Atur PIC bisa diberikan per user (IZIN_TAMBAHAN)', () => {
  const { g, t } = siapkan();
  const d = ok(g.api(t, 'users.list', {}));
  assert.ok(d.izinTambahan.indexOf('pic.atur') >= 0);
  assert.deepEqual(d.users.find(u => u.username === 'baim').izinTambahan, ['pic.atur']);
});

test('MASTER lain mengubah dari detail (ambil) → PIC pindah ke dia + log PIC_OTOMATIS, tanpa notif ke PIC lama; PIC sendiri tidak membuat catatan baru', () => {
  const { g, te, tu } = siapkan();
  const nPic = () => g.tab('Notifikasi').filter(n => n.Jenis === 'PIC_DITUGASKAN').length, n0 = nPic();
  ok(kop(g, tu, 'K-000001', 'kontrak.ubah', { f: { UpdateDetil: 'TTD customer sudah' }, ambil: true }));
  assert.equal(K(g, 'K-000001').PIC, 'Unggul');
  assert.equal(K(g, 'K-000001').UpdateDetil, 'TTD customer sudah');
  const log = g.ctx.Repo.logEntitas('K-000001', [new Date(g.clock.now() + 7 * 3600000).toISOString().slice(0, 7)]);
  const p = log.filter(l => l.Aksi === 'PIC_OTOMATIS');
  assert.equal(p.length, 1); assert.equal(p[0].NilaiLama, 'Edo'); assert.equal(p[0].NilaiBaru, 'Unggul'); assert.match(p[0].Catatan, /otomatis: unggul mengubah kontrak/);
  assert.ok(!log.some(l => l.Username === 'unggul' && /bantu/.test(l.Catatan)), 'PIC pindah: tidak dicatat "bantu"');
  // tidak ada notif ke PIC lama, dan pengubah sendiri tidak diberi notif "Anda jadi PIC"
  assert.equal(nPic(), n0);
  // perubahan berikutnya oleh orang yang sama: tidak ada catatan PIC baru
  ok(kop(g, tu, 'K-000001', 'bast.tahap', { id: 'K-000001-B1', ke: 'DRAFTING', ambil: true }));
  assert.equal(g.ctx.Repo.logEntitas('K-000001', [new Date(g.clock.now() + 7 * 3600000).toISOString().slice(0, 7)]).filter(l => l.Aksi === 'PIC_OTOMATIS').length, 1);
  // PIC lama mengubah lagi → kembali ke Edo
  ok(kop(g, te, 'K-000001', 'kendala.pilih', { Jenis: 'KENDALA_CUST', ambil: true }));
  assert.equal(K(g, 'K-000001').PIC, 'Edo');
});

test('tidak memindah PIC: tanpa tanda detail (notif/Perlu Perhatian/centang/Antrian), ADMIN, user tanpa Alias PIC, VIEWER, atur PIC manual', () => {
  const { g, t, tu, tn, tv, tb } = siapkan();
  ok(kop(g, tu, 'K-000001', 'kontrak.ubah', { f: { UpdateDetil: 'dari notif' } }));                 // tanpa ambil
  ok(kop(g, tu, 'K-000001', 'kontrak.ubah', { f: { UIC: 'COMM-ENS' } }));                            // centang Terapkan UIC
  assert.equal(K(g, 'K-000001').PIC, 'Edo');
  ok(kop(g, t, 'K-000001', 'kontrak.ubah', { f: { UpdateDetil: 'admin' }, ambil: true }));           // ADMIN
  assert.equal(K(g, 'K-000001').PIC, 'Edo');
  ok(kop(g, tn, 'K-000001', 'kontrak.ubah', { f: { UpdateDetil: 'tanpa alias' }, ambil: true }));    // MASTER tanpa Alias PIC
  assert.equal(K(g, 'K-000001').PIC, 'Edo');
  const rv = kop(g, tv, 'K-000001', 'kontrak.ubah', { f: { UpdateDetil: 'viewer' }, ambil: true });  // VIEWER ditolak
  assert.equal(rv.ok, false);
  // MASTER ber-Atur PIC memilih PIC orang lain di form → PIC sesuai pilihan, bukan dirinya
  ok(kop(g, tb, 'K-000001', 'kontrak.ubah', { f: { PIC: 'Unggul', UpdateDetil: 'serah ke Unggul' }, ambil: true }));
  assert.equal(K(g, 'K-000001').PIC, 'Unggul');
  // atur PIC & arsip bukan "mengubah kontrak"
  ok(kop(g, tb, 'K-000001', 'kontrak.pic', { PIC: 'Edo', ambil: true }));
  assert.equal(K(g, 'K-000001').PIC, 'Edo');
  // perubahan tanpa isi baru tidak memindah PIC
  ok(kop(g, tu, 'K-000001', 'kontrak.ubah', { f: { UpdateDetil: K(g, 'K-000001').UpdateDetil }, ambil: true }));
  assert.equal(K(g, 'K-000001').PIC, 'Edo');
});

test('kontrak tanpa PIC: MASTER biasa tidak bisa mengubah (v4.9.1: tidak terlihat); MASTER ber-Atur PIC → jadi miliknya', () => {
  const { g, tu, tb } = siapkan();
  const r = kop(g, tu, 'K-000002', 'kontrak.ubah', { f: { UpdateDetil: 'cek cepat' }, ambil: true });
  assert.equal(r.ok, false); assert.equal(r.kode, 'TIDAK_ADA');
  assert.equal(K(g, 'K-000002').PIC, '');
  ok(kop(g, tb, 'K-000002', 'order.daftar', { teks: 'SO 4100012345', ambil: true }));
  assert.equal(K(g, 'K-000002').PIC, 'Baim');
  // MASTER ber-Atur PIC tetap kena aturan pindah otomatis untuk kontrak orang lain
  ok(kop(g, tb, 'K-000003', 'bast.ubah', { id: 'K-000003-B1', Keterangan: 'lokasi 1', ambil: true }));
  assert.equal(K(g, 'K-000003').PIC, 'Baim');
});

test('arsip: semua MASTER boleh mengembalikan (Selesai/Dobel/Batal), dari detail = PIC pindah; Arsipkan tetap ADMIN', () => {
  const { g, t, tu } = siapkan();
  ok(kop(g, t, 'K-000003', 'bast.tahap', { id: 'K-000003-B1', ke: 'TAKEOUT', TglBastDone: '2026-01-05', PenerimaAR: 'Sari' }));
  assert.equal(K(g, 'K-000003').StatusKontrak, 'CLOSE');
  assert.equal(kop(g, tu, 'K-000003', 'kontrak.arsip', { jenis: 'SELESAI' }).ok, false, 'arsipkan butuh izin kontrak.arsip');
  ok(kop(g, t, 'K-000003', 'kontrak.arsip', { jenis: 'SELESAI' }));
  assert.equal(K(g, 'K-000003').Arsip, 'TRUE');
  ok(kop(g, tu, 'K-000003', 'kontrak.unarsip', { catatan: 'salah arsip', ambil: true }));
  assert.equal(K(g, 'K-000003').Arsip, 'FALSE');
  assert.equal(K(g, 'K-000003').PIC, 'Unggul');
});

test('KD.picAmbil: aturan dasar (dipakai browser & server)', () => {
  const c = (alias, role, izin) => ({ alias, role, izin: izin || [] });
  assert.equal(KD.picAmbil({ PIC: 'Edo' }, c('Unggul', 'STAFF')), 'Unggul');
  assert.equal(KD.picAmbil({ PIC: 'Edo' }, c('Edo', 'STAFF')), '');
  assert.equal(KD.picAmbil({ PIC: 'Edo' }, c('omPik', 'ADMIN')), '');
  assert.equal(KD.picAmbil({ PIC: 'Edo' }, c('', 'STAFF')), '');
  assert.equal(KD.picAmbil({ PIC: '' }, c('Unggul', 'STAFF')), '');
  assert.equal(KD.picAmbil({ PIC: '' }, c('Baim', 'STAFF', ['pic.atur'])), 'Baim');
});
