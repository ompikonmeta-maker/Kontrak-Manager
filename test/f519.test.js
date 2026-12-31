// v5.19.0: nama customer mirip — satu keputusan per nama, diingat; angka beda = customer beda; Pisahkan, Gabungkan, Memang sama, Batalkan; migrasi skema 14.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const KD = require('../src/shared/kd.js');
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 600)); return r.data; };
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' })); return { g, t };
}
function user(g, t, username, role, alias) {
  const r = ok(g.api(t, 'users.simpan', { baru: true, username, nama: username, alias, role })), tk = g.api(null, 'login', { username, password: r.passwordAcak }).data.token;
  ok(g.api(tk, 'gantiPassword', { baru: 'Rahasia2026x' })); return tk;
}
const K = (g, no) => g.tab('Kontrak').find(x => x.NoKontrak === no);
const buat = (g, t, no, pel, end, pic) => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'J', NamaPelanggan: pel, EndCustomer: end || pel, PIC: pic || '' } } })).bundle.k;
const nama = (g, t, no, kol) => KD.namaBaku(K(g, no), kol || 'pel', KD.siapkanRef(ok(g.api(t, 'data.ref')).ref));
const BSI = 'PT Bank Syariah Indonesia Tbk', BSI2 = 'BANK SYARIAH INDONESIA (BSI)';

test('KD: angka romawi, angka beda, kemiripan', () => {
  assert.equal(KD.normBaku('Telkom Regional IV'), KD.normBaku('TELKOM REGIONAL 4')); assert.equal(KD.normBaku('KODAM XVI'), 'KODAM16'); assert.equal(KD.normBaku('KODAM XIV'), 'KODAM14');
  assert.equal(KD.normBaku('PT Maju, Tbk. (Persero)'), 'MAJU'); assert.equal(KD.normBaku('VI Nusantara'), 'VINUSANTARA', 'kata pertama tidak dibaca angka');
  assert.equal(KD.angkaBeda('TELKOM REGIONAL 4', 'TELKOM REGIONAL 1'), true); assert.equal(KD.angkaBeda('TREG 04', 'TREG 4'), false); assert.equal(KD.angkaBeda('TELKOM REGIONAL', 'TELKOM REGIONAL 1'), false);
  const cu = KD.siapkanCustomer([{ CustID: 'C1', Nama: 'TELKOM REGIONAL 1' }, { CustID: 'C2', Nama: BSI }, { CustID: 'C3', Nama: BSI2, Ke: 'C2' }]);
  assert.equal(KD.bakuMirip(cu, 'TELKOM REGIONAL 4'), null); assert.equal(KD.bakuMirip(cu, 'TELKOM REGIONAL').CustID, 'C1');
  assert.equal(cu.list.length, 2); assert.equal(cu.id.C3.CustID, 'C2'); assert.equal(cu.nm[KD.normBaku(BSI2)].CustID, 'C2');
  const putar = KD.siapkanCustomer([{ CustID: 'A', Nama: 'aa', Ke: 'B' }, { CustID: 'B', Nama: 'bb', Ke: 'A' }]); assert.ok(putar.id.A && putar.id.B, 'Ke berputar tidak macet');
});

test('satu keputusan untuk semua kontrak, diingat, bisa dibatalkan; REGIONAL 1/4 tidak ditanya', () => {
  const { g, t } = siapkan(), edo = user(g, t, 'edo', 'STAFF', 'Edo');
  buat(g, t, 'R1', 'TELKOM REGIONAL 1'); buat(g, t, 'R4', 'TELKOM REGIONAL 4'); assert.equal(K(g, 'R4').CustMirip, ''); assert.notEqual(K(g, 'R4').CustID, K(g, 'R1').CustID);
  const b = buat(g, t, 'B1', 'TELKOM REGIONAL 1', BSI), id = b.EndCustID;
  buat(g, t, 'B2', 'TELKOM REGIONAL 4', BSI2, 'Edo'); buat(g, t, 'B3', BSI2, BSI2, 'Bayu'); buat(g, t, 'B4', 'Bank Syariah Indonesia BSI', 'Pemkab Sorong');
  assert.equal(K(g, 'B2').CustMirip, 'end:' + id); assert.equal(K(g, 'B3').CustMirip, 'pel:' + id);
  const v0 = K(g, 'B3').Version, seq0 = ok(g.api(t, 'data.perubahan', { sejak: 0 })).seq;
  const r = ok(g.api(edo, 'customer.putus', { nama: BSI2, ke: id, sama: true }));   // PIC salah satu kontraknya boleh
  assert.equal(r.n, 3); assert.equal(r.baku.length, 3); assert.equal(K(g, 'B3').Version, v0, 'versi tidak naik');
  assert.deepEqual([K(g, 'B2').EndCustID, K(g, 'B3').CustID, K(g, 'B3').EndCustID, K(g, 'B4').CustID], [id, id, id, id]); assert.ok(['B2', 'B3', 'B4'].every(n => K(g, n).CustMirip === ''));
  assert.equal(K(g, 'B2').CustID, K(g, 'R4').CustID, 'kolom lain tidak tersentuh');
  const feed = ok(g.api(t, 'data.perubahan', { sejak: seq0 })); assert.ok(feed.entri.some(e => e.muatRef && e.baku && e.baku.length === 3));
  assert.equal(g.tab('Log').filter(l => l.Aksi === 'BAKU_CUSTOMER' && /berlaku untuk 3 kontrak/.test(l.Catatan)).length, 3);
  buat(g, t, 'B5', 'bank syariah indonesia - BSI'); assert.equal(K(g, 'B5').CustID, id, 'kontrak baru: diingat'); assert.equal(K(g, 'B5').CustMirip, '');
  const lagi = g.api(edo, 'customer.putus', { nama: BSI2, ke: id, sama: true }); assert.equal(lagi.kode, 'KOSONG');
  // batalkan: kembali menunggu; nama ingatan masih dipakai? tidak dipakai kontrak (Ke) → dihapus
  assert.equal(g.api(t, 'customer.batalkan', { id: r.urung }).kode, 'KOSONG', 'hanya oleh orangnya');
  assert.equal(ok(g.api(edo, 'customer.batalkan', { id: r.urung })).n, 3); assert.equal(K(g, 'B2').CustMirip, 'end:' + id); assert.equal(K(g, 'B3').CustID, ''); assert.equal(g.tab('Customer').some(c => c.Ke), false);
  assert.equal(g.api(edo, 'customer.batalkan', { id: r.urung }).ok, false);
  // customer beda: juga untuk semua + diingat
  const r2 = ok(g.api(t, 'customer.putus', { nama: BSI2, ke: id, sama: false })); assert.equal(r2.n, 3); const id2 = K(g, 'B3').CustID; assert.ok(id2 && id2 !== id); assert.equal(K(g, 'B4').CustID, id2);
  buat(g, t, 'B6', BSI2); assert.equal(K(g, 'B6').CustID, id2);
  // sudah dipakai kontrak baru → nama tidak ikut terhapus saat dibatalkan
  ok(g.api(t, 'customer.batalkan', { id: r2.urung })); assert.equal(K(g, 'B3').CustMirip, 'pel:' + id); assert.ok(g.tab('Customer').some(c => c.CustID === id2));
});

test('izin: PIC tanpa kontrak terkait ditolak; Pisahkan / Gabungkan / Memang sama hanya pengelola aturan', () => {
  const { g, t } = siapkan(), edo = user(g, t, 'edo', 'STAFF', 'Edo');
  const id = buat(g, t, 'B1', BSI).CustID; buat(g, t, 'B2', BSI2, '', 'Bayu');
  assert.equal(g.api(edo, 'customer.putus', { nama: BSI2, ke: id, sama: true }).kode, 'IZIN_DITOLAK'); assert.equal(K(g, 'B2').CustMirip, 'pel:' + id);
  ['customer.pisah', 'customer.gabung', 'customer.ingat'].forEach(a => assert.equal(g.api(edo, a, { CustID: id, dari: id, ke: id, nama: 'x' }).kode, 'IZIN_DITOLAK'));
});

test('Pisahkan, Gabungkan (tulisan ikut), batalkan; ubah nama baku mengingat nama lama', () => {
  const { g, t } = siapkan(), id = buat(g, t, 'B1', BSI).CustID; buat(g, t, 'B2', BSI2); buat(g, t, 'B3', BSI2, 'Pemkab Sorong');
  ok(g.api(t, 'customer.putus', { nama: BSI2, ke: id, sama: true }));
  const p = ok(g.api(t, 'customer.pisah', { CustID: id, nama: BSI2 })); assert.equal(p.n, 2); const id2 = K(g, 'B2').CustID; assert.notEqual(id2, id); assert.equal(K(g, 'B2').EndCustID, id2); assert.equal(nama(g, t, 'B3'), BSI2); assert.equal(K(g, 'B1').CustID, id);
  buat(g, t, 'B4', BSI2); assert.equal(K(g, 'B4').CustID, id2, 'sesudah dipisahkan: jadi customer sendiri');
  ok(g.api(t, 'customer.batalkan', { id: p.urung })); assert.equal(K(g, 'B2').CustID, id);
  const x = buat(g, t, 'X1', 'Bank BSI').CustID, r = ok(g.api(t, 'customer.gabung', { dari: id, ke: x })); assert.equal(r.nama, 'Bank BSI'); assert.ok(['B1', 'B2', 'B3', 'B4'].every(n => K(g, n).CustID === x), 'semua tulisan ikut');
  buat(g, t, 'B5', BSI); assert.equal(K(g, 'B5').CustID, x); assert.equal(KD.siapkanCustomer(g.tab('Customer')).list.filter(c => /BSI|Syariah/i.test(c.Nama)).length, 1);
  assert.equal(g.api(t, 'customer.gabung', { dari: id, ke: x }).ok, false, 'sudah satu nama');
  assert.equal(g.api(t, 'customer.ubahNama', { CustID: id, nama: 'BSI baru' }).kode, 'KONFLIK');
  ok(g.api(t, 'customer.ubahNama', { CustID: x, nama: 'Bank Syariah Nasional' })); buat(g, t, 'B6', 'BANK BSI'); assert.equal(K(g, 'B6').CustID, x, 'nama lama tetap cocok'); assert.equal(nama(g, t, 'B6'), 'Bank Syariah Nasional');
});

test('migrasi skema 14: beda angka beres sendiri, "Pakai" lama diingat, "Pakai" beda angka tidak diingat (Cek lagi) lalu Pisahkan / Memang sama', () => {
  const { g, t } = siapkan(), R = g.ctx.Repo;
  const r1 = buat(g, t, 'R1', 'TELKOM REGIONAL 1').CustID, bs = buat(g, t, 'B1', BSI).CustID; ['R3a', 'R3b', 'R3c', 'R2a'].forEach(n => buat(g, t, n, 'TELKOM REGIONAL ' + n[1])); ['B2', 'B3'].forEach(n => buat(g, t, n, BSI2)); buat(g, t, 'J1', 'Bank Jateng'); buat(g, t, 'J2', 'Bank Jatenng');
  // tiru database v5.18: REGIONAL 3a salah klik "Pakai REGIONAL 1"; lainnya menunggu; B2 sudah "Pakai BSI"
  const set = (no, c, m) => R.besarTulis('Kontrak', Object.assign({}, K(g, no), { CustID: c, EndCustID: c, CustMirip: m }));
  set('R3a', r1, ''); set('R3b', '', 'pel:' + r1); set('R3c', '', 'pel:' + r1); set('R2a', '', 'pel:' + r1); set('B2', bs, ''); set('B3', '', 'pel:' + bs);
  R.gantiSemua('Customer', g.tab('Customer').filter(c => [r1, bs, K(g, 'J1').CustID].includes(c.CustID)).map(c => Object.assign({}, c, { Ke: '' }))); R.ubah('_Meta', 'F519_DATA', { Nilai: '' });
  g.props.SKEMA_TERPASANG = '13'; R.ubah('_Meta', 'SKEMA_VERSI', { Nilai: '13' }); R.lupakan('Kontrak'); g.ctx.doGet({ parameter: {} });
  assert.equal(g.props.SKEMA_TERPASANG, '16');
  const r3 = K(g, 'R3b').CustID; assert.ok(r3 && r3 !== r1); assert.equal(K(g, 'R3c').CustID, r3); assert.ok(K(g, 'R2a').CustID && K(g, 'R2a').CustID !== r3); assert.equal(K(g, 'R3a').CustID, r1, 'salah klik tidak dipisah otomatis');
  assert.equal(K(g, 'B3').CustID, bs, 'keputusan Pakai lama berlaku untuk yang menunggu'); assert.match(K(g, 'J2').CustMirip, /^pel:/, 'yang memang perlu ditanya tetap menunggu');
  assert.deepEqual(g.tab('Customer').filter(c => c.Ke).map(c => c.Nama), [BSI2]); assert.ok(g.tab('Log').some(l => l.Aksi === 'MIGRASI_SKEMA' && /1 tulisan ditandai Cek lagi/.test(l.Catatan)), g.tab('Log').map(l => l.Catatan).join('\n'));
  assert.equal(g.api(t, 'customer.ingat', { CustID: r1, nama: 'TELKOM REGIONAL 3' }).kode, 'DOBEL', 'REGIONAL 3 sudah nama baku sendiri');
  const n0 = g.tab('Customer').length, p = ok(g.api(t, 'customer.pisah', { CustID: r1, nama: 'TELKOM REGIONAL 3' })); assert.equal(p.n, 1); assert.equal(K(g, 'R3a').CustID, r3); assert.equal(g.tab('Customer').length, n0);
  set('R2a', r1, ''); R.lupakan('Kontrak'); R.gantiSemua('Customer', g.tab('Customer').filter(c => c.Nama !== 'TELKOM REGIONAL 2')); ok(g.api(t, 'customer.ingat', { CustID: r1, nama: 'TELKOM REGIONAL 2' })); buat(g, t, 'R2z', 'telkom regional II'); assert.equal(K(g, 'R2z').CustID, r1);
});
