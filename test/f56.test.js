// v5.6.0 · semua file SKM di satu folder "si_SKM" + reset untuk mulai dari nol (file lama dipindah, tidak dihapus).
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  return { g, t };
}
const folderSkm = g => g.props.FOLDER_SKM;
const metaNilai = (g, k) => (g.tab('_Meta').find(m => m.Key === k) || {}).Nilai;

test('v5.6.0: versi', () => { assert.equal(siapkan().g.ctx.APP.VERSI, '5.13.2'); });

test('v5.6.0: setup membuat folder si_SKM; database, file Log, Backup & Laporan ada di dalamnya', () => {
  const { g, t } = siapkan();
  const fd = folderSkm(g); assert.ok(fd); assert.equal(g.drive[fd].name, 'si_SKM'); assert.equal(g.drive[fd].folder, 'root');
  assert.equal(g.drive[g.props.DB_ID].folder, fd, 'SKM_DB di si_SKM');
  const log = metaNilai(g, 'FILE_LOG_2026'); assert.ok(log); assert.equal(g.drive[log].folder, fd, 'SKM_LOG_2026 di si_SKM');
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.0001/2026', JudulKontrak: 'K', UIC: 'SO-FF', PIC: 'omPik', NilaiKontrak: 1 } } }));
  const b = ok(g.api(t, 'backup.jalankan', {})).backup;
  const bf = metaNilai(g, 'BACKUP_FOLDER'); assert.equal(g.drive[bf].name, 'Backup'); assert.equal(g.drive[bf].folder, fd); assert.equal(g.drive[b.id].folder, bf);
  g.baru(); g.ctx.laporanTahunanOtomatis_(2026, true);
  const lf = metaNilai(g, 'LAPORAN_FOLDER'); assert.equal(g.drive[lf].name, 'Laporan'); assert.equal(g.drive[lf].folder, fd);
});

test('v5.6.0: setup() lagi merapikan pemasangan lama (file lepas di My Drive dipindah ke si_SKM)', () => {
  const { g } = siapkan();
  const fd = folderSkm(g), log = metaNilai(g, 'FILE_LOG_2026');
  g.drive[g.props.DB_ID].folder = 'root'; g.drive[log].folder = 'root';   // seperti v5.5.x: lepas di My Drive
  g.logs.length = 0; g.baru(); g.ctx.setup();
  assert.equal(g.drive[g.props.DB_ID].folder, fd); assert.equal(g.drive[log].folder, fd);
  assert.match(g.logs.join('\n'), /Folder SKM: "si_SKM"[\s\S]*file\/folder ada di si_SKM/);
  assert.equal(folderSkm(g), fd, 'folder tidak dibuat dobel');
});

test('v5.6.0: resetSKM() hanya mencoba — tidak ada yang berubah', () => {
  const { g, t } = siapkan();
  g.ctx.SpreadsheetApp.create('SKM_DB_uji_lama');   // sisa uji lepas di My Drive
  const props = JSON.stringify(g.props), pemicu = g.triggers.length;
  g.logs.length = 0; g.baru();
  const daftar = g.ctx.resetSKM();
  assert.equal(JSON.stringify(g.props), props); assert.equal(g.triggers.length, pemicu);
  assert.ok(daftar.includes('si_SKM') && daftar.includes('SKM_DB_uji_lama'), JSON.stringify(daftar));
  assert.ok(!daftar.includes('SKM_DB'), 'isi si_SKM ikut foldernya, tidak didaftar sendiri');
  assert.match(g.logs.join('\n'), /COBA RESET[\s\S]*Akan DIHAPUS: \d+ Script Properties[\s\S]*resetSKMSekarang/);
  assert.equal(g.api(t, 'me').ok, true, 'sesi masih berlaku');
});

test('v5.6.0: resetSKMSekarang() → file lama ke si_SKM › uji_lama_…, properti & pemicu bersih, sesi lama habis; setup() mulai dari nol', () => {
  const { g, t } = siapkan();
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.0001/2026', JudulKontrak: 'K', UIC: 'SO-FF', PIC: 'omPik', NilaiKontrak: 1 } } }));
  const dbLama = g.props.DB_ID, fdLama = folderSkm(g);
  const lepas = g.ctx.SpreadsheetApp.create('SKM_LOG_2025').getId();     // sisa uji lepas di My Drive
  const unit = g.ctx.SpreadsheetApp.create('Monitoring SO 2026').getId(); // sheet unit: bukan SKM_ → tidak disentuh
  g.props.RAHASIA_T1 = 'rahasia';
  g.baru(); const r = g.ctx.resetSKMSekarang();
  const fdBaru = folderSkm(g); assert.ok(fdBaru && fdBaru !== fdLama); assert.equal(g.drive[fdBaru].name, 'si_SKM');
  assert.deepEqual(Object.keys(g.props), ['FOLDER_SKM'], 'semua Script Properties lama dihapus');
  assert.equal(g.triggers.length, 0, 'pemicu dihapus');
  const uji = Object.keys(g.drive).find(id => /^uji_lama_\d{4}-\d\d-\d\d \d{4}$/.test(g.drive[id].name));
  assert.ok(uji); assert.equal(g.drive[uji].folder, fdBaru); assert.equal(r.folder, g.drive[uji].name);
  assert.equal(g.drive[fdLama].folder, uji); assert.equal(g.drive[fdLama].name, 'si_SKM_lama');
  assert.equal(g.drive[dbLama].folder, fdLama, 'DB lama tetap di folder lamanya (ikut pindah)');
  assert.equal(g.drive[lepas].folder, uji); assert.ok(!g.drive[unit] || g.drive[unit].folder !== uji, 'sheet unit tidak dipindah');
  assert.ok(g.files[dbLama] && !g.drive[dbLama].trashed, 'tidak ada yang dihapus');
  // sesi lama tidak berlaku, juga setelah database baru dibuat (username sama "admin")
  g.baru(); g.logs.length = 0; g.ctx.setup();
  assert.notEqual(g.props.DB_ID, dbLama); assert.equal(g.drive[g.props.DB_ID].folder, fdBaru);
  const x = g.api(t, 'me'); assert.equal(x.ok, false); assert.equal(x.kode, 'SESI_HABIS');
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t2 = ok(g.api(null, 'login', { username: 'admin', password: pw })).token;
  ok(g.api(t2, 'gantiPassword', { baru: 'Rahasia2027' }));
  assert.equal(g.tab('Kontrak').length, 0, 'database baru kosong');
  assert.ok(g.triggers.length >= 3, 'setup memasang pemicu lagi');
});
