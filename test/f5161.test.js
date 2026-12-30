// v5.16.1 (server): Cek sheet puluhan ribu baris tetap ringan (tulis Antrian sekali, jawaban kecil), hasil bisa diambil lagi bila sambungan putus.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
const { createUnit } = require('./helpers/fakeunit');
const URL = 'https://script.google.com/macros/s/AKfycbUNIT_BSR/exec', HDR = ['NO', 'NO KONTRAK', 'NAMA CUSTOMER', 'STATUS BAST FF', 'NILAI'];
const K = [['KUNCI', 'KUNCI', 'NO KONTRAK'], ['UPDATE_SI', 'TULIS', 'STATUS BAST FF'], ['PELANGGAN', 'BACA', 'NAMA CUSTOMER'], ['NILAI', 'BACA', 'NILAI']].map(x => ({ Field: x[0], Arah: x[1], JudulHeader: x[2] }));
const ok = r => { assert.ok(r.ok, r.pesan); return r.data; };
function siapkan(baris, kontrak) {
  const unit = createUnit({ url: URL, secret: 'rahasia-uji', nama: 'Besar', tabs: { A: [HDR].concat(baris) } }), g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; g.api(t, 'gantiPassword', { baru: 'Rahasia2026' });
  (kontrak || []).forEach(no => ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: 'x', NamaPelanggan: 'PT', EndCustomer: 'PT', PIC: 'omPik' }, tahapAwal: 'KOMPULIR' } })));
  const id = ok(g.api(t, 'target.simpan', { target: { Nama: 'Besar', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'A', BarisHeader: '1' }, kolom: K, rahasia: 'rahasia-uji' })).id; ok(g.api(t, 'target.tes', { id }));
  const hitung = {}; ['ubah', 'ubahBanyak', 'tambah', 'tambahBanyak'].forEach(k => { const f = g.ctx.Repo[k]; g.ctx.Repo[k] = function (tab) { hitung[tab] = (hitung[tab] || 0) + 1; return f.apply(this, arguments); }; });
  return { g, t, id, unit, hitung };
}
const nomor = (n, tiap) => Array.from({ length: n }, (_, i) => [i + 1, 'SPK.' + Math.floor(i / tiap) + '/2026', 'PT ' + (i % 9), '', '1.000']);

test('Antrian: ditulis sekali per Cek, isinya sama seperti dulu (baris terakhir, nomor urut, status yang sudah diputus tidak berubah)', () => {
  const x = siapkan(nomor(40, 8)); const c = ok(x.g.api(x.t, 'target.cek', { id: x.id })); assert.equal(c.baru, 5); assert.equal(c.antrianBaru, 5); assert.equal(c.padat, null); assert.equal(c.rows.length, 40);
  assert.equal(x.hitung.Antrian, 2, 'satu ubahBanyak (kosong) + satu tambahBanyak');
  let a = x.g.tab('Antrian'); assert.deepEqual(a.map(r => r.AntrianID), ['A-0001', 'A-0002', 'A-0003', 'A-0004', 'A-0005']); assert.deepEqual(a.map(r => r.Baris), ['9', '17', '25', '33', '41']);
  ok(x.g.api(x.t, 'antrian.abaikan', { ids: ['A-0002', 'A-0004'], alasan: 'bukan kontrak' })); x.g.clock.tambah(61000); x.hitung.Antrian = 0;
  const c2 = ok(x.g.api(x.t, 'target.cek', { id: x.id })); assert.equal(x.hitung.Antrian, 1); assert.equal(c2.baru, 3); assert.equal(c2.antrianBaru, 0);
  const b = x.g.tab('Antrian'); assert.deepEqual(b.map(r => r.Status), ['BARU', 'DIABAIKAN', 'BARU', 'DIABAIKAN', 'BARU']); assert.equal(b[1].Catatan, 'bukan kontrak');
  assert.equal(b[0].PertamaDilihat, a[0].PertamaDilihat); assert.notEqual(b[0].TerakhirDilihat, a[0].TerakhirDilihat); assert.equal(b[1].TerakhirDilihat, a[1].TerakhirDilihat);
});

test('sheet 40.000 baris: jumlah tulis tetap, jawaban kecil, jumlah sebenarnya benar, tidak menabrak batas 50.000 huruf per sel', () => {
  const satu = Array.from({ length: 12000 }, (_, i) => [i, 'KL.1/2026', 'PT', '', '1']);   // satu kontrak di 12.000 baris
  const x = siapkan(satu.concat(nomor(28000, 4)), ['KL.1/2026']), err = []; const ce = x.g.ctx.console.error; x.g.ctx.console.error = m => { err.push(String(m)); };
  const jwb = x.g.api(x.t, 'target.cek', { id: x.id }), c = ok(jwb); x.g.ctx.console.error = ce;
  assert.deepEqual(err.filter(e => /gagal/i.test(e)), []); assert.equal(x.hitung.Antrian, 2); assert.ok(JSON.stringify(jwb).length < 200000, 'jawaban ' + JSON.stringify(jwb).length);
  assert.equal(c.baru, 7000); assert.equal(c.padat.baris, 40000); assert.deepEqual({ ...c.padat.kel.baru }, { baris: 28000, nomor: 7000, gab: 7000 }); assert.equal(c.rows.filter(r => r.st === 'BARU').length, 300);
  assert.deepEqual({ ...c.padat.kel.tulis }, { baris: 12000, nomor: 1, gab: 1, kontrak: 1 }); const tl = c.rows.find(r => r.st === 'TULIS'); assert.equal(JSON.stringify(tl.rs), '{"nb":12000,"rp":[[2,12001]]}');
  assert.equal(x.g.tab('Antrian').length, 7000);
  const nt = x.g.tab('Notifikasi').find(n => n.Jenis === 'ANTRIAN_BARU'); assert.equal(nt.Data, JSON.stringify({ semua: x.id })); assert.equal(nt.Selesai, '');
  const L = ok(x.g.api(x.t, 'antrian.list')); assert.equal(L.nBaru, 7000); assert.equal(L.baru.length, 2000);
  const u = ok(x.g.api(x.t, 'target.update', { id: x.id })); assert.equal(u.ditulis, 12000); assert.equal(u.ditulisSel.length, 500); assert.equal(x.unit.tab('A').sel(12001, 4) !== '', true);
  assert.ok(x.g.tab('JejakSel').every(j => j.Baris.length <= 40000));
});

test('lebih dari 9.999 nomor di Antrian: ID tidak kembar', () => {
  const x = siapkan(nomor(10050, 1)); ok(x.g.api(x.t, 'target.cek', { id: x.id })); const a = x.g.tab('Antrian').map(r => r.AntrianID);
  assert.equal(new Set(a).size, 10050); assert.equal(a[0], 'A-0001'); assert.equal(a[10049], 'A-10050');
  ok(x.g.api(x.t, 'antrian.abaikan', { ids: ['A-0001'], alasan: 'uji' })); assert.deepEqual(x.g.tab('Antrian').filter(r => r.Status === 'DIABAIKAN').map(r => r.AntrianID), ['A-0001']);
});

test('target.hasil: jawaban Cek bisa diambil lagi, hanya oleh akun yang meminta; galat ikut tersimpan', () => {
  const x = siapkan(nomor(5, 1)), req = 'abcdefgh1234';
  assert.equal(ok(x.g.api(x.t, 'target.hasil', { req })).st, 'TIDAK_ADA');
  const c = ok(x.g.api(x.t, 'target.cek', { id: x.id, _req: req })), h = ok(x.g.api(x.t, 'target.hasil', { req }));
  assert.equal(h.st, 'SELESAI'); assert.equal(JSON.stringify(h.jwb.data), JSON.stringify(c));
  x.g.ctx.simpanHasil_('admin', 'sedangjalan1', null); assert.equal(ok(x.g.api(x.t, 'target.hasil', { req: 'sedangjalan1' })).st, 'JALAN');
  const p = ok(x.g.api(x.t, 'users.simpan', { baru: true, username: 'ani01', nama: 'Ani', alias: 'Ani', role: 'ADMIN' })).passwordAcak, t2 = ok(x.g.api(null, 'login', { username: 'ani01', password: p })).token; x.g.api(t2, 'gantiPassword', { baru: 'Akun2026x' });
  assert.equal(ok(x.g.api(t2, 'target.hasil', { req })).st, 'TIDAK_ADA');
  const e = x.g.api(x.t, 'target.cek', { id: 'T99', _req: 'galatgalat1' }); assert.equal(e.ok, false); assert.equal(ok(x.g.api(x.t, 'target.hasil', { req: 'galatgalat1' })).jwb.pesan, e.pesan);
  assert.equal(ok(x.g.api(x.t, 'target.hasil', { req: '../x' })).st, 'TIDAK_ADA'); assert.ok(!JSON.stringify(h).includes('rahasia-uji'));
});
