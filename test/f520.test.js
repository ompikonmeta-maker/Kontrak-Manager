// v5.20.0: Ubah target satu halaman. Server: pratinjau dengan pengaturan baru, isi orang lain di kolom baru (Biarkan / Timpa), kosongkan tulisan SKM di kolom lama.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
const URL = 'https://script.google.com/macros/s/AKfycbUNIT_UBH/exec', T1 = 'Kompulir Eviden';
const ok = r => { assert.ok(r.ok, r.pesan); return r.data; };
const kol = (j, lain) => [['KUNCI', 'KUNCI', 'NOMOR WO'], ['UPDATE_SI', 'TULIS', j]].concat(lain || []).map(x => ({ Field: x[0], Arah: x[1], JudulHeader: x[2] }));
function mulai(versi) {
  const isi = () => [['NO', 'NOMOR WO', 'DETAIL', 'UPDATE SI', 'UIC'], [1, 'KL.1/2026', '', '', 'FF'], [2, 'KL.2/2026', '', 'menunggu ttd', 'FF'], [3, 'KL.3/2026', '', '', 'FF'], [4, 'KL.9/2026', 'punya unit', 'punya unit', 'LAIN']];
  const unit = createUnit({ url: URL, secret: 'rahasia-uji', nama: 'U', versi, tabs: { A: isi(), B: isi() } }), g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; g.api(t, 'gantiPassword', { baru: 'Rahasia2026' });
  [1, 2, 3].forEach(n => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: `KL.${n}/2026`, JudulKontrak: 'x', NamaPelanggan: 'PT', EndCustomer: 'PT', PIC: 'omPik' }, tahapAwal: 'KOMPULIR' } })));
  const T = { Nama: 'U', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'A', BarisHeader: '1', FilterJudul: 'UIC', FilterTeks: 'FF' }, id = ok(g.api(t, 'target.simpan', { target: T, kolom: kol('DETAIL'), rahasia: 'rahasia-uji' })).id; ok(g.api(t, 'target.tes', { id }));
  const maju = () => g.clock.tambah(61000), x = { g, t, id, T, unit, sh: unit.tab('A'), isi: (c, s) => (s || x.sh).data.slice(1).map(r => r[c - 1] || '').join('|'),
    kid: no => g.tab('Kontrak').find(k => k.NoKontrak === no).KontrakID, prop: () => JSON.parse(g.props['KOLTULIS_' + id] || '{}'),
    lihat: (kolom, target, rahasia) => ok(g.api(t, 'target.cek', { id, konfig: { target: { ...T, ...target }, kolom, nilai: [], rahasia } })),
    simpan: (kolom, p, target) => ok(g.api(t, 'target.simpan', { target: { ...T, ...target, TargetID: id }, kolom, ...p })),
    cek: () => { maju(); return ok(g.api(t, 'target.cek', { id })).rows.map(r => (r.sel || []).map(c => c.act).join()).join(' '); },
    up: kid => { maju(); return ok(g.api(t, 'target.update', { id, kid })); } };
  assert.equal(x.up().ditulis, 3); return x;
}

for (const versi of [undefined, 1]) test(`pratinjau = kejadian sesudah disimpan; tidak dicatat, tidak menulis${versi ? ' (script penerima v1)' : ''}`, () => {
  const x = mulai(versi), log0 = x.g.api(x.t, 'target.list').data.log.length, st0 = x.g.tab('Target')[0].TerakhirCek, r = x.lihat(kol('UPDATE SI'));
  assert.deepEqual([r.n.tulis, r.n.tulisKosong, r.n.biar, r.n.diluarFilter], [2, 2, 1, 1]); assert.equal(r.titikAwal, false);
  assert.deepEqual(r.ubah.contoh.map(c => [c.r, c.no, c.now, c.v]), [[3, 'KL.2/2026', 'menunggu ttd', T1]]); assert.deepEqual(r.ubah.bersih, [{ field: 'UPDATE_SI', judul: 'DETAIL', huruf: 'C', n: 3 }]); assert.deepEqual([r.ubah.ganti, r.ubah.isi, r.ubah.kosongkan], [true, 'BIAR', false]);
  assert.deepEqual(r.warn, []); assert.equal(x.g.api(x.t, 'target.list').data.log.length, log0); assert.equal(x.g.tab('Target')[0].TerakhirCek, st0); assert.equal(x.isi(4), '|menunggu ttd||punya unit');
});

test('Biarkan (bawaan): isi orang lain tidak ditimpa, tetap alarm, baru ditulis saat status SKM berubah; kolom lama tidak disentuh', () => {
  const x = mulai(); x.simpan(kol('UPDATE SI'), {}); assert.equal(x.cek(), 'TULIS LUAR TULIS'); const r = x.up(); assert.equal(r.ditulis, 2); assert.equal(r.dikosongkan, 0);
  assert.equal(x.isi(4), `${T1}|menunggu ttd|${T1}|punya unit`); assert.equal(x.isi(3), `${T1}|${T1}|${T1}|punya unit`); assert.equal(x.cek(), 'SAMA LUAR SAMA'); assert.equal(x.up().ditulis, 0);
  // status di SKM berubah → nilai barunya ditulis, tulisan orang diganti
  x.g.clock.tambah(61000); const K = x.g.tab('Kontrak').find(k => k.NoKontrak === 'KL.2/2026'), tb = n => x.g.tab(n).filter(y => y.KontrakID === K.KontrakID), s = x.g.api(x.t, 'kontrak.op', { op: 'kendala.pilih', kid: K.KontrakID, versi: K.Version, bundle: { bast: tb('BAST'), order: tb('OrderInternal'), kend: tb('Kendala') }, data: { Jenis: 'KENDALA_CUST', UpdateDetil: 'dokumen dikirim' } }); assert.ok(s.ok, s.pesan); assert.equal(x.up().ditulis, 1); assert.notEqual(x.sh.data[2][3], 'menunggu ttd'); assert.equal(x.cek(), 'SAMA SAMA SAMA');
});

test('Timpa + kosongkan kolom lama: ditulis semua; hanya sel yang masih persis tulisan SKM yang dikosongkan; sekali saja; tercatat', () => {
  const x = mulai(); x.sh.set(2, 3, 'diubah orang'); x.simpan(kol('UPDATE SI'), { isi: 'TIMPA', bersih: true }); assert.deepEqual(x.prop().bersih, { UPDATE_SI: 'DETAIL' });
  const r = x.up(); assert.equal(r.ditulis, 3); assert.equal(r.dikosongkan, 2); assert.equal(x.isi(4), `${T1}|${T1}|${T1}|punya unit`); assert.equal(x.isi(3), 'diubah orang|||punya unit');
  assert.equal(x.prop().bersih, undefined); assert.equal(x.prop().isi, undefined); x.sh.set(3, 3, T1); assert.equal(x.up().dikosongkan, 0); assert.equal(x.isi(3), `diubah orang|${T1}||punya unit`);
  const p = ok(x.g.api(x.t, 'target.riwayatTulis', { id: x.id })).rows.filter(y => y.Field === 'LAMA:UPDATE_SI'); assert.equal(p.length, 2); assert.equal(p[0].NilaiBaru, ''); assert.equal(x.g.ctx.SKD.infoField('LAMA:UPDATE_SI')[1], 'UPDATE SI · kolom lama');
});

test('pilihan menunggu Update berikutnya: kirim satu kontrak tidak menghabiskannya; kolom lama dipakai lagi → tidak dikosongkan', () => {
  const x = mulai(); x.simpan(kol('UPDATE SI'), { isi: 'BIAR', bersih: true }); const r = x.up(x.kid('KL.1/2026')); assert.equal(r.ditulis, 1); assert.equal(r.dikosongkan, 0); assert.equal(x.cek(), 'SAMA LUAR TULIS');
  let p = x.lihat(kol('UPDATE SI')); assert.deepEqual([p.ubah.ganti, p.ubah.isi, p.ubah.kosongkan, p.ubah.bersih[0].n], [false, 'BIAR', true, 3]);
  const y = mulai(); y.simpan(kol('UPDATE SI'), { bersih: true }); ok(y.g.api(y.t, 'target.filter', { id: y.id, judul: 'DETAIL' })); y.g.ctx.Repo.ubah && y.up(); assert.match(y.isi(3), new RegExp(`${T1}.*punya unit`), 'kini kolom filter: isinya tetap');
  const u = x.up(); assert.equal(u.ditulis, 1); assert.equal(u.dikosongkan, 3); assert.equal(x.isi(4), `${T1}|menunggu ttd|${T1}|punya unit`);
  const z = mulai(); z.simpan(kol('UPDATE SI'), { bersih: true }); z.simpan(kol('DETAIL'), {}); assert.equal(z.prop().bersih, undefined); assert.equal(z.cek(), 'SAMA SAMA SAMA');
});

test('tab diganti: tulisan SKM lama (disalin dari tab lama) tetap diperbarui, isi orang lain dibiarkan bila dipilih; tanpa pilihan = titik awal seperti dulu', () => {
  const x = mulai(), B = x.unit.tab('B'); B.set(2, 3, T1); B.set(3, 3, 'catatan B'); const r = x.lihat(kol('DETAIL'), { TabNama: 'B' });
  assert.deepEqual([r.titikAwal, r.n.biar, r.n.tulis, r.ubah.ganti, r.ubah.bersih.length], [true, 1, 1, true, 0]);
  x.simpan(kol('DETAIL'), { isi: 'BIAR' }, { TabNama: 'B' }); x.up(x.kid('KL.3/2026')); assert.equal(x.isi(3, B), `${T1}|catatan B|${T1}|punya unit`);
  assert.equal(x.up().ditulis, 0); assert.equal(x.isi(3, B), `${T1}|catatan B|${T1}|punya unit`); assert.equal(x.cek(), 'SAMA LUAR SAMA');
  const y = mulai(), C = y.unit.tab('B'); C.set(3, 3, 'catatan B'); y.simpan(kol('DETAIL'), {}, { TabNama: 'B' }); assert.equal(y.up().ditulis, 3);
});

test('URL & kode baru dipakai pratinjau; kode salah ditolak, kode lama tetap; kode tersimpan tidak bisa dikirim ke URL lain tanpa izin; sheet nonaktif tetap nonaktif', () => {
  const x = mulai(); const s = x.g.api(x.t, 'target.cek', { id: x.id, konfig: { target: x.T, kolom: kol('DETAIL'), rahasia: 'salah' } }); assert.equal(s.kode, 'KODE_RAHASIA'); assert.equal(x.g.tab('Target')[0].StatusTerakhir === 'ERROR', false); assert.equal(x.cek(), 'SAMA SAMA SAMA');
  const lain = 'https://script.google.com/macros/s/AKfycbPENCURI/exec', r = ok(x.g.api(x.t, 'users.simpan', { baru: true, username: 'ani01', nama: 'Ani', alias: 'Ani', role: 'STAFF' })), t2 = x.g.api(null, 'login', { username: 'ani01', password: r.passwordAcak }).data.token; x.g.api(t2, 'gantiPassword', { baru: 'Akun2026x' });
  const peta = {}; ok(x.g.api(x.t, 'roles.list')).roles.forEach(q => { peta[q.role] = q.izin.concat(q.role === 'STAFF' ? ['sinkron.jalankan'] : []); }); ok(x.g.api(x.t, 'roles.simpan', { peta })); {
    for (const [a, p] of [['target.tes', { id: x.id, url: lain }], ['target.cek', { id: x.id, konfig: { target: { ...x.T, WebAppUrl: lain }, kolom: kol('DETAIL') } }], ['target.cek', { konfig: { target: { ...x.T, TargetID: x.id, WebAppUrl: lain }, kolom: kol('DETAIL') } }]]) assert.equal(x.g.api(t2, a, p).kode, 'IZIN_DITOLAK', a);
    ok(x.g.api(t2, 'target.tes', { id: x.id }));
  }
  ok(x.g.api(x.t, 'target.aktif', { id: x.id, aktif: false })); x.simpan(kol('DETAIL'), {}, { Nama: 'U2' }); const T = x.g.tab('Target')[0]; assert.equal(T.Nama, 'U2'); assert.equal(String(T.Aktif).toUpperCase(), 'FALSE'); assert.equal(T.SeqCek, '');
});
