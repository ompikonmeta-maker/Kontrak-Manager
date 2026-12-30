// v5.19.1: kolom tujuan diganti di Ubah target → SKM mengikuti kolom baru; baris baru untuk kontrak lama diisi; editan orang lain tetap tidak ditimpa.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
const URL = 'https://script.google.com/macros/s/AKfycbUNIT_BSR/exec', TEKS = 'Kompulir Eviden';
const ok = r => { assert.ok(r.ok, r.pesan); return r.data; };
const kol = j => [['KUNCI', 'KUNCI', 'NOMOR WO'], ['UPDATE_SI', 'TULIS', j]].map(x => ({ Field: x[0], Arah: x[1], JudulHeader: x[2] }));
function mulai(judul) {
  const unit = createUnit({ url: URL, secret: 'rahasia-uji', nama: 'U', tabs: { A: [['NO', 'NOMOR WO', 'DETAIL', 'UPDATE SI', 'X'], [1, 'KL.1/2026', '', '', 'x'], [2, 'KL.2/2026', '', '', 'x'], [3, 'KL.1/2026', '', '', 'x']] } }), g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; g.api(t, 'gantiPassword', { baru: 'Rahasia2026' });
  ['KL.1/2026', 'KL.2/2026'].forEach(no => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'x', NamaPelanggan: 'PT', EndCustomer: 'PT', PIC: 'omPik' }, tahapAwal: 'KOMPULIR' } })));
  const target = { Nama: 'U', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'A', BarisHeader: '1' }, id = ok(g.api(t, 'target.simpan', { target, kolom: kol(judul), rahasia: 'rahasia-uji' })).id; ok(g.api(t, 'target.tes', { id }));
  const sh = unit.tab('A'), maju = () => g.clock.tambah(61000);
  return { g, t, id, sh, ganti: j => ok(g.api(t, 'target.simpan', { target: Object.assign({ TargetID: id }, target), kolom: kol(j) })),
    cek: () => { maju(); return ok(g.api(t, 'target.cek', { id })).rows.map(r => (r.sel || []).map(c => c.act).join()).join(' '); },
    up: kid => { maju(); return ok(g.api(t, 'target.update', { id, kid })).ditulis; }, isi: c => sh.data.slice(1).map(r => r[c - 1] || '').join('|') };
}

test('kolom tujuan diganti → ditulis ke kolom baru; kolom lama tidak disentuh; sesudahnya editan orang lain tetap tidak ditimpa', () => {
  const x = mulai('DETAIL'); assert.equal(x.up(), 3); x.ganti('UPDATE SI'); assert.equal(x.cek(), 'TULIS TULIS TULIS'); assert.equal(x.up(), 3);
  assert.equal(x.isi(4), [TEKS, TEKS, TEKS].join('|')); assert.equal(x.isi(3), [TEKS, TEKS, TEKS].join('|')); assert.equal(x.cek(), 'SAMA SAMA SAMA');
  x.sh.set(2, 4, ''); x.sh.set(3, 4, 'catatan unit'); assert.equal(x.cek(), 'LUAR LUAR SAMA', 'dikosongkan / diganti orang: tidak ditimpa'); assert.equal(x.up(), 0); assert.equal(x.sh.sel(3, 4), 'catatan unit');
});

test('sudah macet sebelum v5.19.1 (belum ada catatan kolom): sel kosong terisi sekali, sel berisi teks lain tetap', () => {
  const x = mulai('DETAIL'); x.up(); x.ganti('UPDATE SI'); delete x.g.props['KOLTULIS_' + x.id]; x.sh.set(3, 4, 'catatan unit');
  assert.equal(x.cek(), 'TULIS LUAR TULIS'); const k1 = x.g.tab('Kontrak').find(k => k.NoKontrak === 'KL.2/2026').KontrakID;
  assert.equal(x.up(k1), 0); assert.equal(x.cek(), 'TULIS LUAR TULIS', 'kirim satu kontrak tidak menutup yang lain'); assert.equal(x.up(), 2);
  x.sh.set(2, 4, ''); assert.equal(x.cek(), 'LUAR LUAR SAMA', 'hanya sekali');
});

test('kirim satu kontrak sesudah kolom diganti: kontrak lain tetap ditulis pada Update berikutnya', () => {
  const x = mulai('DETAIL'); x.up(); x.ganti('UPDATE SI'); const k2 = x.g.tab('Kontrak').find(k => k.NoKontrak === 'KL.2/2026').KontrakID;
  assert.equal(x.up(k2), 1); assert.equal(x.cek(), 'TULIS SAMA TULIS'); assert.equal(x.up(), 2);
});

test('baris baru untuk kontrak yang sudah pernah ditulis: diisi; kolom disisipkan: tetap sama; judul ditukar di sheet: diisi', () => {
  const x = mulai('UPDATE SI'); x.up(); x.sh.data.push([4, 'KL.2/2026', '', '', 'x']); const k1 = x.g.tab('Kontrak').find(k => k.NoKontrak === 'KL.1/2026').KontrakID;
  x.up(k1); assert.equal(x.cek(), 'SAMA SAMA SAMA TULIS', 'kirim kontrak lain tidak menandai baris ini'); assert.equal(x.up(), 1); assert.equal(x.sh.sel(5, 4), TEKS);
  x.sh.set(5, 4, ''); assert.equal(x.cek(), 'SAMA SAMA SAMA LUAR', 'jumlah baris sama: dikosongkan orang');
  const y = mulai('UPDATE SI'); y.up(); y.sh.data.forEach((r, i) => r.splice(3, 0, i ? '' : 'BARU')); assert.equal(y.cek(), 'SAMA SAMA SAMA'); assert.equal(y.up(), 0);
  const z = mulai('UPDATE SI'); z.up(); z.sh.data[0][2] = 'UPDATE SI'; z.sh.data[0][3] = 'DETAIL'; assert.equal(z.cek(), 'TULIS TULIS TULIS');
});
