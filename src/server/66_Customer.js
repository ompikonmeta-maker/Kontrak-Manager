/**
 * v5.19.0 · nama customer mirip: satu keputusan berlaku untuk semua kontrak dengan nama itu, dan diingat untuk kontrak baru.
 * Tulisan yang dianggap sama disimpan sebagai baris Customer ber-kolom Ke (= CustID nama bakunya).
 * Versi kontrak TIDAK dinaikkan: hanya kolom turunan nama baku yang berubah, jadi perubahan orang lain di kontrak itu tidak bentrok.
 */
/** Kontrak aktif + kolom nama yang lolos saring(baris, x) (x = KD.kolBaku). */
function cariBaku_(saring) {
  return Repo.semua('Kontrak').map(function (r) { return { r: r, x: KD.kolBaku(r).filter(function (x) { return saring(r, x); }) }; }).filter(function (o) { return o.x.length; });
}
var KOL_BAKU_ = ['CustID', 'EndCustID', 'CustMirip'];
function tigaBaku_(k) { return KOL_BAKU_.map(function (c) { return String(k[c] || ''); }); }
/** Tulis CustID/EndCustID/CustMirip beberapa kontrak dengan satu kali tulis. peta: {KontrakID: [CustID, EndCustID, CustMirip]}. */
function tulisTigaBaku_(peta) {
  var rows = Repo.semua('Kontrak'), per = {}, awal = Infinity, akhir = 0;
  rows.forEach(function (r) { per[r._row] = r; if (peta[r.KontrakID]) { awal = Math.min(awal, r._row); akhir = Math.max(akhir, r._row); } });
  if (!akhir) return;
  var blok = [];
  for (var i = awal; i <= akhir; i++) blok.push(per[i] ? peta[per[i].KontrakID] || tigaBaku_(per[i]) : ['', '', '']);
  Repo.besarTulisKolom('Kontrak', 'CustID', blok, awal); Repo.lupakan('Kontrak');
}
/**
 * Pasang nama baku id ke semua kena (hasil cariBaku_), catat di Log per kontrak, simpan bahan Batalkan 15 menit, kabari browser lain.
 * cust: { tambah: [baris Customer], ubah: {CustID: Ke} }
 */
function pasangBakuBanyak_(ctx, kena, id, nama, catatan, cust) {
  var cu = KD.siapkanCustomer(Repo.semua('Customer')), u = ctx.user.Username, peta = {}, jejak = [], keLama = {};
  (cust.tambah || []).forEach(function (r) { Repo.tambah('Customer', Object.assign({ CreatedBy: u, UpdatedBy: u }, r)); });
  Object.keys(cust.ubah || {}).forEach(function (c) { keLama[c] = String(Repo.cari('Customer', c).Ke || ''); Repo.ubah('Customer', c, { Ke: cust.ubah[c] }, u); });
  kena.forEach(function (o) {
    var k = { NamaPelanggan: o.r.NamaPelanggan, EndCustomer: o.r.EndCustomer, CustID: o.r.CustID, EndCustID: o.r.EndCustID, CustMirip: o.r.CustMirip }, dulu = tigaBaku_(k);
    o.x.forEach(function (x) {
      var lama = x.id && cu.id[x.id] ? cu.id[x.id].Nama : x.tulis;
      KD.pasangBaku(k, x, id);
      Repo.tulisLog({ user: u, aksi: 'BAKU_CUSTOMER', entitas: 'Kontrak', id: o.r.KontrakID, field: x.kol === 'end' ? 'End customer baku' : 'Customer baku', lama: lama, baru: nama,
        catatan: catatan + (kena.length > 1 ? ' · berlaku untuk ' + kena.length + ' kontrak' : '') });
    });
    peta[o.r.KontrakID] = tigaBaku_(k); jejak.push([o.r.KontrakID].concat(dulu, peta[o.r.KontrakID]));
  });
  tulisTigaBaku_(peta);
  var urung = Utilities.getUuid();
  Repo.cachePut('urungBaku:' + u, { id: urung, jejak: jejak, tambah: (cust.tambah || []).map(function (r) { return r.CustID; }), keLama: keLama }, 900);
  return hasilBaku_(peta, { n: kena.length, urung: urung, nama: nama }, 'keputusan nama customer');
}
function hasilBaku_(peta, out, alasan) {
  out.baku = Object.keys(peta).map(function (kid) { return [kid].concat(peta[kid]); });
  Repo.feedTambah({ muatRef: true, baku: out.baku, alasan: alasan });
  out.ref = refRaw_();
  return out;
}
function namaBakuWajib_(cu, id) { var b = cu.id[String(id || '')]; if (!b) throw Repo.galat('TIDAK_ADA', 'Nama baku tidak ditemukan. Muat ulang data.'); return b; }

/** Keputusan satu nama mirip. {nama, ke: CustID nama baku yang dilihat pengguna, sama: true/false}. ADMIN, atau PIC salah satu kontraknya. */
AKSI['customer.putus'] = { izin: 'kontrak.update', ubah: true, fn: function (ctx) {
  var p = ctx.payload, nama = KD.t(p.nama), n = KD.normBaku(nama), cu = KD.siapkanCustomer(Repo.semua('Customer')), ke = namaBakuWajib_(cu, p.ke), ada = cu.nm[n];
  var kena = cariBaku_(function (r, x) { return x.mirip && KD.normBaku(x.tulis) === n; }), al = KD.t(ctx.user.AliasPIC);
  if (!n || !kena.length) throw Repo.galat('KOSONG', 'Nama ini sudah diputuskan. Tampilan akan diperbarui sebentar lagi.');
  if (String(ctx.user.Role).toUpperCase() !== 'ADMIN' && !(al && kena.some(function (o) { return KD.t(o.r.PIC) === al; }))) throw Repo.galat('IZIN_DITOLAK', 'Hanya ADMIN atau PIC salah satu kontraknya yang bisa memutuskan nama ini.');
  if (p.sama) {
    if (ada && ada.CustID !== ke.CustID) throw Repo.galat('DOBEL', '"' + nama + '" sudah jadi nama baku sendiri (' + ada.Nama + '). Bila memang sama, gabungkan di Tahap & aturan › Nama customer.');
    return pasangBakuBanyak_(ctx, kena, ke.CustID, ke.Nama, 'pakai nama baku yang sudah ada', { tambah: ada ? [] : [{ CustID: idCustomer_(), Nama: nama, NamaNorm: n, Ke: ke.CustID }] });
  }
  var id = ada ? ada.CustID : idCustomer_();
  return pasangBakuBanyak_(ctx, kena, id, ada ? ada.Nama : nama, 'customer berbeda (nama baku baru)', { tambah: ada ? [] : [{ CustID: id, Nama: nama, NamaNorm: n }] });
} };

/** Perbaikan salah klik "Sama": tulisan nama dipisahkan dari nama baku CustID. */
AKSI['customer.pisah'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
  var p = ctx.payload, nama = KD.t(p.nama), n = KD.normBaku(nama), semua = Repo.semua('Customer'), cu = KD.siapkanCustomer(semua), dari = namaBakuWajib_(cu, p.CustID);
  wajib_(n && n !== dari.NamaNorm, 'Nama ini adalah nama bakunya sendiri.');
  var kena = cariBaku_(function (r, x) { return x.id && cu.id[x.id] === dari && KD.normBaku(x.tulis) === n; });
  var baris = semua.filter(function (r) { return r.Ke && r.NamaNorm === n && cu.id[r.CustID] === dari; })[0], lain = cu.nm[n] && cu.nm[n] !== dari ? cu.nm[n] : null, cust = {}, id;
  if (!baris && !kena.length) throw Repo.galat('KOSONG', 'Tulisan ini sudah tidak ada di ' + dari.Nama + '. Muat ulang data.');
  if (lain) id = lain.CustID;
  else if (baris) { id = baris.CustID; cust.ubah = {}; cust.ubah[id] = ''; }
  else { id = idCustomer_(); cust.tambah = [{ CustID: id, Nama: nama, NamaNorm: n }]; }
  return pasangBakuBanyak_(ctx, kena, id, lain ? lain.Nama : baris ? baris.Nama : nama, 'dipisahkan dari ' + dari.Nama, cust);
} };

/** Perbaikan salah klik "Customer beda": nama baku dari digabungkan ke nama baku ke, beserta semua tulisannya. */
AKSI['customer.gabung'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
  var p = ctx.payload, semua = Repo.semua('Customer'), cu = KD.siapkanCustomer(semua), dari = namaBakuWajib_(cu, p.dari), ke = namaBakuWajib_(cu, p.ke), ubah = {};
  wajib_(dari !== ke, 'Pilih nama yang berbeda.');
  semua.forEach(function (r) { if (cu.id[r.CustID] === dari) ubah[r.CustID] = ke.CustID; });
  return pasangBakuBanyak_(ctx, cariBaku_(function (r, x) { return x.id && cu.id[x.id] === dari; }), ke.CustID, ke.Nama, 'digabungkan dari ' + dari.Nama, { ubah: ubah });
} };

/** "Memang sama": tulisan yang angkanya beda (ditandai Cek lagi) dibenarkan dan diingat. Kontraknya tidak berubah. */
AKSI['customer.ingat'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
  var p = ctx.payload, nama = KD.t(p.nama), n = KD.normBaku(nama), cu = KD.siapkanCustomer(Repo.semua('Customer')), ke = namaBakuWajib_(cu, p.CustID);
  wajib_(n, 'Nama tidak terbaca.');
  if (cu.nm[n]) throw Repo.galat('DOBEL', '"' + nama + '" sudah tercatat di ' + cu.nm[n].Nama + '. Muat ulang data.');
  return pasangBakuBanyak_(ctx, [], ke.CustID, ke.Nama, '', { tambah: [{ CustID: idCustomer_(), Nama: nama, NamaNorm: n, Ke: ke.CustID }] });
} };

/** Batalkan keputusan terakhir pengguna ini (15 menit). Kontrak yang sesudahnya sudah berubah lagi tidak disentuh. */
AKSI['customer.batalkan'] = { izin: 'kontrak.update', ubah: true, fn: function (ctx) {
  var u = ctx.user.Username, x = Repo.cacheGet('urungBaku:' + u), peta = {};
  if (!x || x.id !== String(ctx.payload.id || '')) throw Repo.galat('KOSONG', 'Keputusan ini sudah tidak bisa dibatalkan dari sini. Perbaiki di Tahap & aturan › Nama customer.');
  var per = {}; Repo.semua('Kontrak').forEach(function (r) { per[r.KontrakID] = r; });
  x.jejak.forEach(function (j) { var r = per[j[0]]; if (r && tigaBaku_(r).join('|') === j.slice(4).join('|')) peta[j[0]] = j.slice(1, 4); });
  tulisTigaBaku_(peta);
  Object.keys(x.keLama || {}).forEach(function (c) { if (Repo.cari('Customer', c)) Repo.ubah('Customer', c, { Ke: x.keLama[c] }, u); });
  x.tambah.forEach(function (c) {   // nama yang baru dibuat dihapus lagi, kecuali sudah dipakai kontrak / nama lain
    var pakai = Repo.semua('Kontrak').some(function (r) { return r.CustID === c || r.EndCustID === c; }) || Repo.semua('Customer').some(function (r) { return r.Ke === c; });
    if (!pakai && Repo.cari('Customer', c)) Repo.hapus('Customer', c);
  });
  Object.keys(peta).forEach(function (kid) { Repo.tulisLog({ user: u, aksi: 'BAKU_CUSTOMER', entitas: 'Kontrak', id: kid, field: 'Customer baku', catatan: 'keputusan nama customer dibatalkan' }); });
  Repo.cachePut('urungBaku:' + u, {}, 1);
  return hasilBaku_(peta, { n: Object.keys(peta).length }, 'keputusan nama customer dibatalkan');
} };

/**
 * Migrasi sekali (skema 14): kunci nama dihitung ulang (angka romawi), keputusan "Pakai" lama diingat dari kontrak yang ada,
 * nama yang masih menunggu dicocokkan ulang (yang hanya beda angka jadi nama baku sendiri). "Pakai" yang angkanya beda TIDAK diingat → ditandai Cek lagi.
 */
function migrasiF519_(catatan, oleh) {
  var cust = Repo.semua('Customer'); if (!cust.length) return;
  var baru = cust.map(function (r) { return Object.assign(bersih_(r), { NamaNorm: KD.normBaku(r.Nama), Ke: r.Ke || '' }); }), cu = KD.siapkanCustomer(baru), rows = Repo.semua('Kontrak'), ingat = 0, cek = {}, now = Repo.sekarang();
  rows.forEach(function (r) { KD.kolBaku(r).forEach(function (x) {
    var b = x.id && cu.id[x.id], n = b && KD.normBaku(x.tulis); if (!b || !n || n === b.NamaNorm) return;
    if (KD.angkaBeda(x.tulis, b.Nama)) { cek[n] = 1; return; }
    if (cu.nm[n]) return;
    baru.push({ CustID: idCustomer_(), Nama: x.tulis, NamaNorm: n, Ke: b.CustID, CreatedAt: now, CreatedBy: 'sistem', UpdatedAt: now, UpdatedBy: 'sistem' }); cu.nm[n] = b; ingat++;
  }); });
  var c = { ref: { customer: KD.siapkanCustomer(baru) }, now: now, user: oleh || 'sistem', custBaru: [], idCustomer: idCustomer_ }, peta = {}, sisa = {};
  rows.slice().sort(function (a, b) { return String(a.CreatedAt) < String(b.CreatedAt) ? -1 : String(a.CreatedAt) > String(b.CreatedAt) ? 1 : a._row - b._row; }).forEach(function (r) {
    if (!KD.t(r.CustMirip)) return;
    var k = bersih_(r); if (KD.segarMirip(k, c, null)) peta[k.KontrakID] = tigaBaku_(k);
    KD.kolBaku(k).forEach(function (x) { if (x.mirip) sisa[KD.normBaku(x.tulis)] = 1; });
  });
  Repo.gantiSemua('Customer', baru.concat(c.custBaru)); tulisTigaBaku_(peta);
  catatan.push('Nama customer: ' + ingat + ' tulisan diingat, ' + Object.keys(peta).length + ' kontrak beres sendiri (beda angka / sudah diputuskan), ' + Object.keys(sisa).length + ' nama masih perlu diputuskan, ' + Object.keys(cek).length + ' tulisan ditandai Cek lagi');
}
