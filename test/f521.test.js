// v5.21.0 (Bagian B2): backup harian 14 salinan, backup "Sebelum upload" berjatah 5 sendiri, migrasi skema 15
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 600)); return r.data; };
function siapkan(opts) {
  const g = createGas(opts); g.ctx.setup();
  const t = g.api(null, 'login', { username: 'admin', password: g.logs.join('\n').match(/password sementara: (\S+)/)[1] }).data.token;
  ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' })); return { g, t };
}
const masuk = g => g.api(null, 'login', { username: 'admin', password: 'Rahasia2026' }).data.token;

test('tugasHarian membuat backup setiap hari, sekali per hari, walau ada backup sebelum upload sesudahnya', () => {
  const { g } = siapkan();
  for (let i = 0; i < 16; i++) { g.clock.tambah(864e5); g.baru(); g.ctx.tugasHarian(); }
  let t = masuk(g), d = ok(g.api(t, 'backup.info', {})).daftar;
  assert.equal(d.length, 14); assert.equal(new Set(d.map(b => b.waktu.slice(0, 10))).size, 14, 'satu per hari');
  ok(g.api(t, 'backup.sebelumUpload', {})); g.baru(); g.ctx.tugasHarian();
  d = ok(g.api(t, 'backup.info', {})).daftar;
  assert.equal(d.filter(b => b.jenis === 'OTOMATIS').length, 14); assert.equal(d.filter(b => b.jenis === 'SEBELUM_UPLOAD').length, 1);
});

test('"Sebelum upload": simpan 5 sendiri, tidak membuang salinan harian; yang lama ke Sampah', () => {
  const { g, t } = siapkan(); ok(g.api(t, 'backup.jadwal', { jam: 2, simpan: 3 }));
  g.baru(); g.ctx.tugasHarian(); const harian = ok(g.api(t, 'backup.info', {})).daftar[0].id;
  for (let i = 0; i < 8; i++) { g.clock.tambah(60000); ok(g.api(t, 'backup.sebelumUpload', {})); }
  const d = ok(g.api(t, 'backup.info', {})).daftar;
  assert.equal(d.filter(b => b.jenis === 'SEBELUM_UPLOAD').length, 5); assert.ok(d.some(b => b.id === harian)); assert.match(d[0].nama, /_sebelum_upload$/);
  assert.equal(Object.values(g.drive).filter(x => x.trashed && /_sebelum_upload$/.test(x.name)).length, 3); assert.ok(!g.drive[harian].trashed);
});

test('backup sebelum upload gagal: galat berisi sebabnya, tidak ada kontrak berubah; tanpa izin import ditolak', () => {
  const opts = {}, { g, t } = siapkan(opts); opts.driveGagal = 'Kuota Drive penuh';
  const r = g.api(t, 'backup.sebelumUpload', {}); assert.equal(r.ok, false); assert.equal(r.kode, 'BACKUP'); assert.equal(r.pesan, 'Kuota Drive penuh');
  const n = g.tab('Notifikasi').find(x => x.Jenis === 'BACKUP_GAGAL'); assert.match(n.Pesan, /Backup sebelum upload gagal: .*data tidak berubah/i);
  delete opts.driveGagal; const u = ok(g.api(t, 'users.simpan', { baru: true, username: 'budi', nama: 'Budi', alias: 'Budi', role: 'STAFF' }));
  const pw = u.password || u.sementara || (JSON.stringify(u).match(/"(?:password|pw|sementara)[^"]*":"([^"]+)"/i) || [])[1];
  const tb = g.api(null, 'login', { username: 'budi', password: pw }).data.token; ok(g.api(tb, 'gantiPassword', { baru: 'Rahasia2027' }));
  assert.equal(g.api(tb, 'backup.sebelumUpload', {}).kode, 'IZIN_DITOLAK');
});

test('migrasi skema 15: BACKUP_HARI dibuang, 8 → 14; pilihan di atas 14 tetap', () => {
  for (const [lama, baru] of [['8', '14'], ['20', '20']]) {
    const { g, t } = siapkan(), R = g.ctx.Repo;
    R.tambah('Config', { Key: 'BACKUP_HARI', Nilai: 'MINGGU', Keterangan: 'x' }); R.ubah('Config', 'BACKUP_SIMPAN', { Nilai: lama }); R.ubah('_Meta', 'F521_DATA', { Nilai: '' });
    g.props.SKEMA_TERPASANG = '14'; R.ubah('_Meta', 'SKEMA_VERSI', { Nilai: '14' }); g.baru(); g.ctx.doGet({ parameter: {} });
    assert.equal(g.props.SKEMA_TERPASANG, '17'); const c = Object.fromEntries(g.tab('Config').map(x => [x.Key, x.Nilai]));
    assert.equal(c.BACKUP_HARI, undefined); assert.equal(c.BACKUP_SIMPAN, baru); assert.ok(g.tab('Log').some(l => l.Aksi === 'MIGRASI_SKEMA' && /mingguan → setiap hari/.test(l.Catatan)));
    ok(g.api(t, 'backup.info', {}));
  }
});
