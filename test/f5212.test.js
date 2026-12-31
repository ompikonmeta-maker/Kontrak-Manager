// v5.21.2: "Terakhir diubah" tidak lagi tertutup pembagian PIC (Kontrak.UbahAkhir, skema 17 diisi dari Log).
const test = require('node:test'), assert = require('node:assert'); const { createGas } = require('./helpers/fakegas');
const ok = r => { assert.ok(r.ok, JSON.stringify(r).slice(0, 400)); return r.data; };
const K = (g, kid) => g.tab('Kontrak').find(x => x.KontrakID === kid), J = o => JSON.parse(JSON.stringify(o));
function siapkan(n) {
  const g = createGas(); g.ctx.setup(); const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }); g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' });
  const pn = ok(g.api(t, 'users.simpan', { baru: true, username: 'unggul', nama: 'U', alias: 'Unggul', role: 'STAFF', mode: 'acak' })).passwordAcak, tu = g.api(null, 'login', { username: 'unggul', password: pn }).data.token; ok(g.api(tu, 'gantiPassword', { baru: 'Rahasia2026' }));
  const kid = Array.from({ length: n || 1 }, (_, i) => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.' + i, NamaPelanggan: 'PT ' + i, JudulKontrak: 'J' + i, PIC: 'Unggul' } } })).bundle.k.KontrakID);
  const op = (tok, id, op, data) => ok(g.api(tok, 'kontrak.op', { op, kid: id, versi: K(g, id).Version, bundle: { bast: g.tab('BAST').filter(b => b.KontrakID === id), order: [], kend: [], alias: [] }, data }));
  return { g, t, tu, kid, op, KD: g.ctx.KD };
}
test('pembagian PIC (satu maupun lewat form) tidak menggeser; perubahan nilai oleh admin tercatat dan PIC tetap', () => {
  const { g, t, tu, kid: [a], op, KD } = siapkan(), u = () => J(KD.ubahAkhir(K(g, a)));
  assert.equal(K(g, a).UbahAkhir, ''); assert.equal(u().buat, true); assert.equal(u().user, 'admin');
  op(tu, a, 'kontrak.ubah', { f: { JudulKontrak: 'dari Unggul' }, ambil: true }); const x = u(); assert.deepEqual([x.user, x.apa, x.buat], ['unggul', 'Judul', false]);
  const v = K(g, a).Version; op(t, a, 'kontrak.pic', { PIC: 'omPik' }); op(t, a, 'kontrak.ubah', { f: { PIC: 'Unggul' } }); assert.deepEqual(u(), x); assert.equal(K(g, a).UpdatedBy, 'admin'); assert.notEqual(K(g, a).Version, v);
  op(t, a, 'kontrak.ubah', { f: { NilaiKontrak: '900' }, ambil: true }); assert.deepEqual([u().user, u().apa, K(g, a).PIC], ['admin', 'Nilai', 'Unggul']);
  const y = u(); op(t, a, 'kontrak.ubah', { f: { NilaiKontrak: '900' } }); assert.deepEqual(u(), y);   // simpan tanpa perubahan
  op(tu, a, 'bast.tahap', { id: g.tab('BAST').find(b => b.KontrakID === a).BASTID, ke: g.tab('Ref_Tahap').filter(z => z.Penutup !== 'TRUE')[1].Kode, ambil: true }); assert.deepEqual([u().user, u().apa], ['unggul', 'Tahap']);
});
test('KD.apaUbah & kontrak terkait: perubahan induk yang lebih baru ikut dihitung', () => {
  const { KD } = siapkan(), a = (...l) => KD.apaUbah(l.map(x => ({ aksi: x[0], field: x[1], catatan: x[2] || '' })));
  assert.equal(a(['ATUR_PIC', 'PIC'], ['PIC_OTOMATIS', 'PIC'], ['VERIFIKASI']), ''); assert.equal(a(['UBAH_TAHAP'], ['UPDATE_DETIL', 'Update detil', 'dikosongkan: pindah tahap'], ['ATUR_UIC', 'UIC', 'otomatis: BAST Done']), 'Tahap');
  assert.equal(a(['TAMBAH_ORDER'], ['HAPUS_ORDER'], ['BUKA_KENDALA'], ['UBAH_KONTRAK', 'Nilai'], ['UBAH_BAST']), 'SO/MI, Kendala, Nilai, …');
  const k = { UbahAkhir: 'a~2026-12-01 10:00:00~Nilai', CreatedAt: 'x', CreatedBy: 'c' }; assert.equal(KD.ubahAkhir(k, { UbahAkhir: 'b~2026-12-02 10:00:00~Tahap' }).user, 'b'); assert.equal(KD.ubahAkhir(k, { UbahAkhir: 'b~2026-11-02 10:00:00~Tahap' }).user, 'a'); assert.equal(KD.ubahAkhir(k, null).user, 'a');
});
test('migrasi skema 17: yang tertutup pembagian PIC dikembalikan dari Log, yang lain sama dengan UpdatedAt; data lain tetap; ulang aman', () => {
  const { g, t, tu, kid, op } = siapkan(4), R = g.ctx.Repo;
  op(tu, kid[0], 'kontrak.ubah', { f: { JudulKontrak: 'U' } }); const benar = K(g, kid[0]).UbahAkhir; op(t, kid[0], 'kontrak.pic', { PIC: 'omPik' });   // tertutup admin
  op(t, kid[1], 'kontrak.pic', { PIC: 'omPik' });                                                                                                          // hanya dibagi PIC
  op(tu, kid[2], 'kontrak.ubah', { f: { NilaiKontrak: '5' } });                                                                                             // terakhir memang Unggul
  R.flushLog(); const kolom = 'UbahAkhir', lain = () => kid.map(k => { const x = Object.assign({}, K(g, k)); delete x[kolom]; delete x._row; return x; }), dulu = J(lain()), c2 = K(g, kid[2]).UbahAkhir;
  const sh = g.ctx.SpreadsheetApp.openById(R.idDb()).getSheetByName('Kontrak'), n = sh.getLastColumn() - 1; assert.equal(sh.getRange(1, n, 1, 1).getValues()[0][0], kolom);
  const ulang = () => { sh.getRange(1, n, sh.getLastRow(), 2).setValues(Array.from({ length: sh.getLastRow() }, () => ['', ''])); g.props.SKEMA_TERPASANG = '16'; R.ubah('_Meta', 'SKEMA_VERSI', { Nilai: '16' }); R.ubah('_Meta', 'F5212_DATA', { Nilai: '' }); R.lupakan('Kontrak'); g.baru(); g.ctx.doGet({ parameter: {} }); };
  for (let i = 0; i < 2; i++) { ulang(); assert.equal(g.props.SKEMA_TERPASANG, '18');
    const h = kid.map(k => K(g, k)[kolom]); assert.equal(h[0].split('~')[0], 'unggul'); assert.equal(h[0].split('~')[2], benar.split('~')[2]); assert.equal(h[1], ''); assert.equal(h[2].split('~')[0], 'unggul'); assert.equal(h[2].split('~')[1], c2.split('~')[1]); assert.equal(h[3], ''); assert.deepEqual(J(lain()), dulu); }
});
test('migrasi: Log tidak terbaca → isi sama dengan UpdatedAt/UpdatedBy, tidak gagal', () => {
  const { g, tu, kid, op } = siapkan(1), R = g.ctx.Repo; op(tu, kid[0], 'kontrak.ubah', { f: { JudulKontrak: 'U' } }); R.flushLog();
  R.ubah('Kontrak', kid[0], { UbahAkhir: '' }); const k = K(g, kid[0]), cat = [], asli = R.logBulan; R.logBulan = () => { throw new Error('x'); }; try { g.ctx.migrasiF5212_(cat); } finally { R.logBulan = asli; }
  assert.equal(K(g, kid[0]).UbahAkhir, [k.UpdatedBy, k.UpdatedAt, ''].join('~')); assert.match(cat[0], /belum terbaca/);
});
