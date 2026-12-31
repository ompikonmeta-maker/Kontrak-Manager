// v5.21.1 (server): PicPindah = "PIC lama → PIC baru", migrasi skema 16 mengisinya dari Log tanpa menyentuh data lain.
const test = require('node:test'), assert = require('node:assert'); const { createGas } = require('./helpers/fakegas');
const ok = r => { assert.ok(r.ok, JSON.stringify(r).slice(0, 400)); return r.data; };
const K = (g, kid) => g.tab('Kontrak').find(x => x.KontrakID === kid);
function siapkan() {
  const g = createGas(); g.ctx.setup(); const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }); g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' });
  const kid = [1, 2, 3, 4].map(i => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.' + i, NamaPelanggan: 'PT ' + i, JudulKontrak: 'J' + i, PIC: i === 4 ? 'Nadya' : 'Akhmad' } } })).bundle.k.KontrakID);
  return { g, t, kid };
}
test('KD: PIC berpindah otomatis → PicPindah; atur manual tidak mencatat; tampil hanya bila PIC sekarang hasil perpindahan', () => {
  const { g } = siapkan(), KD = g.ctx.KD, p = (PIC, PicPindah) => KD.picPindah({ PIC, PicPindah });
  assert.deepEqual({ ...p('Nadya', 'Akhmad → Nadya') }, { lama: 'Akhmad', baru: 'Nadya' }); assert.equal(p('Budi', 'Akhmad → Nadya'), null); assert.equal(p('', 'Akhmad → '), null); assert.equal(p('Nadya', ''), null); assert.equal(KD.picPindah(null), null);
});
test('migrasi skema 16: kolom ditambah, diisi dari Log bila PIC masih cocok; UpdatedAt & Version tetap; dijalankan ulang tidak mengubah', () => {
  const { g, kid } = siapkan(), R = g.ctx.Repo, lg = (id, lama, baru) => R.tulisLog({ user: 'x', aksi: 'PIC_OTOMATIS', entitas: 'Kontrak', id, field: 'PIC', lama, baru });
  lg(kid[3], 'Akhmad', 'Sari'); lg(kid[3], 'Sari', 'Nadya'); lg(kid[1], 'Akhmad', 'Nadya'); lg(kid[2], '', 'Akhmad'); R.flushLog();   // [1]: PIC sekarang Akhmad lagi → kosong; [2]: dulu tanpa PIC → kosong
  const dulu = kid.map(k => { const x = K(g, k); return [x.UpdatedAt, x.UpdatedBy, x.Version, x.PIC, x.NoKontrak]; });
  const ulang = () => { g.props.SKEMA_TERPASANG = '15'; R.ubah('_Meta', 'SKEMA_VERSI', { Nilai: '15' }); R.ubah('_Meta', 'F5211_DATA', { Nilai: '' }); R.lupakan('Kontrak'); g.baru(); g.ctx.doGet({ parameter: {} }); };
  ulang(); assert.equal(g.props.SKEMA_TERPASANG, '18'); assert.deepEqual(kid.map(k => K(g, k).PicPindah), ['', '', '', 'Sari → Nadya']);
  assert.deepEqual(kid.map(k => { const x = K(g, k); return [x.UpdatedAt, x.UpdatedBy, x.Version, x.PIC, x.NoKontrak]; }), dulu);
  ulang(); assert.equal(K(g, kid[3]).PicPindah, 'Sari → Nadya');
});
test('migrasi skema 16: database lama tanpa kolom PicPindah → kolom ditambah di kanan, isi lain tidak bergeser', () => {
  const { g, kid } = siapkan(), R = g.ctx.Repo, sh = g.ctx.SpreadsheetApp.openById(R.idDb()).getSheetByName('Kontrak'); const n = sh.getLastColumn() - 2;
  assert.equal(sh.getRange(1, n, 1, 1).getValues()[0][0], 'PicPindah'); sh.getRange(1, n, sh.getLastRow(), 3).setValues(Array.from({ length: sh.getLastRow() }, () => ['', '', '']));   // PicPindah, UbahAkhir (v5.21.2), PenggantiID (v5.22.0)
  g.props.SKEMA_TERPASANG = '15'; R.ubah('_Meta', 'SKEMA_VERSI', { Nilai: '15' }); R.lupakan('Kontrak'); g.baru(); g.ctx.doGet({ parameter: {} });
  assert.equal(sh.getRange(1, n, 1, 1).getValues()[0][0], 'PicPindah'); assert.equal(sh.getLastColumn(), n + 2); assert.equal(K(g, kid[0]).PIC, 'Akhmad');
});
