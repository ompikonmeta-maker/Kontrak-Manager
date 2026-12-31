/**
 * F2: kontrak, BAST, kendala, arsip tahunan, upload Excel, pengaturan referensi.
 * Operasi kontrak dijalankan dengan aturan bersama KD (src/shared/kd.js) — sama persis dengan yang dijalankan browser
 * untuk tampilan instan; server adalah keputusan akhir (§4.4).
 */

// ---------------------------------------------------------------- helper
var TAB_REF_ = { customer: 'Customer', tahap: 'Ref_Tahap', kendala: 'Ref_Kendala', push: 'Ref_NilaiPush', jenisDok: 'Ref_JenisDok', populasi: 'Ref_Populasi', segment: 'Ref_Segment', dokTagih: 'Ref_DokTagih', uic: 'Ref_UIC' };
function refRaw_() {
  var o = {};
  Object.keys(TAB_REF_).forEach(function (k) { o[k] = Repo.semua(TAB_REF_[k]).map(function (r) { var x = {}; for (var c in r) if (c !== '_row') x[c] = r[c]; return x; }); });
  return o;
}
function idCustomer_() { var n = String(Repo.nomorBaru('CUSTOMER')); while (n.length < 5) n = '0' + n; return 'C-' + n; }
function ctxKD_(ctx) {
  // v5.9.0: nama customer baku baru dikumpulkan di ctx._custBaru, disimpan sekali setelah aksi berhasil (simpanCustomerBaru_)
  var baru = ctx._custBaru = ctx._custBaru || [];
  return { user: ctx.user.Username, nama: ctx.user.Nama, alias: ctx.user.AliasPIC || '', role: ctx.user.Role || '', now: Repo.sekarang(), ref: KD.siapkanRef(refRaw_()),
           cfg: Repo.semuaConfig(), izin: ctx.izin, custBaru: baru,
           idCustomer: idCustomer_,
           idKontrak: function () { var n = String(Repo.nomorBaru('KONTRAK')); while (n.length < 6) n = '0' + n; return 'K-' + n; } };
}
/** v5.9.0: simpan nama customer baku baru hasil aksi (sekali, satu setValues) + kabari browser memuat ulang referensi. */
function simpanCustomerBaru_(ctx) {
  var l = (ctx && ctx._custBaru) || [];
  if (!l.length) return 0;
  var ada = {}; Repo.semua('Customer').forEach(function (r) { ada[r.CustID] = 1; });
  var tulis = l.filter(function (r) { if (ada[r.CustID]) return false; ada[r.CustID] = 1; return true; });
  Repo.tambahBanyak('Customer', tulis);
  ctx._custBaru.length = 0;
  if (tulis.length) Repo.feedTambah({ muatRef: true, alasan: 'nama customer baku baru' });
  return tulis.length;
}
function bersih_(o) { var x = {}; for (var c in o) if (c !== '_row') x[c] = o[c]; return x; }
function hariIni_() { return Utilities.formatDate(new Date(), APP.TZ, 'yyyy-MM-dd'); }
function daftarUserPic_() {
  return Repo.semua('Users').map(function (u) { return { username: u.Username, nama: u.Nama, alias: u.AliasPIC, aktif: Domain.bool(u.Aktif), role: u.Role }; });
}
function cfgKlien_() {
  var c = Repo.semuaConfig(), o = {};
  ['TAHAP_REOPEN', 'AGING_BATAS', 'AGING_MENDEKATI_PERSEN', 'KENDALA_BATAS_HARI', 'FIELD_WAJIB', 'DOKTAGIH_DEFAULT_DIRECT', 'DOKTAGIH_DEFAULT_INDIRECT', 'DOKTAGIH_DEFAULT_BELUM',
   'ARSIP_SETELAH_HARI', 'SINKRON_KLIEN_DETIK'].forEach(function (k) { o[k] = c[k] !== undefined ? c[k] : nilaiAwalConfig_(k); });
  return o;
}
function nilaiAwalConfig_(k) { var c = CONFIG_AWAL.filter(function (x) { return x[0] === k; })[0]; return c ? c[1] : undefined; }
/** v5.5.0 · semua key Config (urut CONFIG_AWAL); key yang belum ada barisnya memakai nilai awal. Arti dari kode (selalu terbaru). */
function daftarConfig_() {
  var ada = {}; Repo.semua('Config').forEach(function (r) { ada[r.Key] = r; });
  var out = CONFIG_AWAL.map(function (c) { var r = ada[c[0]]; return { key: c[0], nilai: r ? r.Nilai : c[1], ket: c[2], baru: !r }; });
  Object.keys(ada).forEach(function (k) { if (!CONFIG_AWAL.some(function (c) { return c[0] === k; })) out.push({ key: k, nilai: ada[k].Nilai, ket: ada[k].Keterangan }); });
  return out;
}
function barisIndeks_(k, lokasi) {
  return { NoKontrakNorm: k.NoKontrakNorm, KontrakID: k.KontrakID, NoKontrak: k.NoKontrak, NamaPelanggan: k.NamaPelanggan, EndCustomer: k.EndCustomer,
           JudulKontrak: k.JudulKontrak, StatusKontrak: k.StatusKontrak, TahapKontrak: k.TahapKontrak, PIC: k.PIC, Lokasi: lokasi || 'AKTIF', TglClose: k.TglClose, Arsip: k.Arsip };
}
var KOL_INDEKS_ = ['NoKontrakNorm', 'NoKontrak', 'NamaPelanggan', 'EndCustomer', 'JudulKontrak', 'StatusKontrak', 'TahapKontrak', 'PIC', 'TglClose', 'Arsip'];

/** Cari nomor (normKey) di Indeks semua kontrak lalu di nomor lama. Dipakai cek dobel. */
function cariNomor_(nk, kecuali) {
  var cariKolom = function (tab, col) {
    var sh = Repo.besarSheet(tab), lr = sh.getLastRow();
    if (lr < 2) return null;
    var c = sh.getRange(2, col, lr - 1, 1).createTextFinder(nk).matchEntireCell(true).findNext();
    return c ? Repo.besarBarisKe(tab, c.getRow()) : null;
  };
  var ix = cariKolom('Indeks', 1);
  if (ix && ix.KontrakID !== kecuali) return { KontrakID: ix.KontrakID, NoKontrak: ix.NoKontrak, lokasi: ix.Lokasi, viaAlias: false };
  var al = cariKolom('KontrakAlias', 1);
  if (al && al.KontrakID !== kecuali) { var i2 = Repo.besarBaca('Indeks', al.KontrakID); return { KontrakID: al.KontrakID, NoKontrak: i2 ? i2.NoKontrak : '', lokasi: i2 ? i2.Lokasi : 'AKTIF', viaAlias: true, noLama: al.NoAsli }; }
  return null;
}
/** Peta normKey → kontrak dari Indeks + alias (satu kali baca; dipakai upload). */
function petaNomor_() {
  var m = {}, ix = Repo.semua('Indeks'), lok = {};
  ix.forEach(function (r) { m[r.NoKontrakNorm] = { KontrakID: r.KontrakID, NoKontrak: r.NoKontrak, lokasi: r.Lokasi, viaAlias: false }; lok[r.KontrakID] = r; });
  Repo.semua('KontrakAlias').forEach(function (a) { if (!m[a.AliasNorm]) { var r = lok[a.KontrakID] || {}; m[a.AliasNorm] = { KontrakID: a.KontrakID, NoKontrak: r.NoKontrak || '', lokasi: r.Lokasi || 'AKTIF', viaAlias: true }; } });
  return m;
}
function pesanDobel_(d) {
  return 'No. kontrak sudah terdaftar sebagai ' + d.KontrakID + (d.viaAlias ? ' (sebagai nomor lama)' : '') + (d.lokasi && d.lokasi !== 'AKTIF' ? ', tersimpan di arsip ' + d.lokasi.replace('ARSIP_', '') : '') + '.';
}

/** Tulis hasil operasi KD ke database: baris berubah, baris baru, riwayat, alias, Indeks, Log, feed. Panggil di dalam kunci. */
function terapkanHasil_(lama, hasil, ctx, opt) {
  opt = opt || {};
  var d = KD.beda(lama, hasil.bundle);
  ['Kontrak', 'OrderInternal', 'BAST', 'Kendala'].forEach(function (tab) {
    (d.ubah[tab] || []).forEach(function (r) { Repo.besarTulis(tab, r); });
    if ((d.tambah[tab] || []).length) Repo.besarTambah(tab, d.tambah[tab]);
  });
  if (hasil.riwayat.length) Repo.besarTambah('RiwayatTahap', hasil.riwayat);
  if (hasil.alias.length) Repo.besarTambah('KontrakAlias', hasil.alias);
  var k = hasil.bundle.k;
  if (!lama) Repo.besarTambah('Indeks', [barisIndeks_(k)]);
  else if (opt.indeksPenuh || KOL_INDEKS_.some(function (c) { return String(lama.k[c]) !== String(k[c]); })) Repo.besarTulis('Indeks', barisIndeks_(k, 'AKTIF'));
  hasil.log.forEach(function (l) {
    Repo.tulisLog({ user: ctx.user.Username, aksi: l.aksi, entitas: l.entitas, id: l.id, field: l.field, lama: l.lama, baru: l.baru, catatan: l.catatan });
  });
  notifSetelahOp_(lama, k, ctx);
  // v5.10.0: induk (BAKD / BAST Eksepsi / preceding) berubah → kontrak pengikutnya ikut
  hasil.ikut = perluIkut_(lama, k) ? ikutInduk_(hasil.bundle, ctx, null, !!KD.t(lama.k.PIC) && !KD.t(k.PIC)) : [];
  if (!opt.tanpaFeed) return Repo.feedTambah(hasil.ikut.length ? { kid: k.KontrakID, bundle: hasil.bundle, kontrak: hasil.ikut } : { kid: k.KontrakID, bundle: hasil.bundle });
  return Repo.seq();
}
/** F4b: notif saat kontrak CLOSE (notif lama hilang), reopen (Kembali ke FF beres), dan PIC baru ditugaskan. */
function notifSetelahOp_(lama, k, ctx) {
  try {
    var dulu = lama ? lama.k : {}, kid = k.KontrakID;
    if (k.StatusKontrak === 'CLOSE' && dulu.StatusKontrak !== 'CLOSE') Notif.tutupKontrak(kid);
    if (KD.bool(k.Arsip) && !KD.bool(dulu.Arsip)) Notif.tutupKontrak(kid);   // F4b.2: diarsipkan → notif terbuka hilang
    if (lama && KD.bool(dulu.Arsip) && !KD.bool(k.Arsip)) Notif.selesai(function (r) { return r.KontrakID === kid && r.Jenis === 'KEMBALI_FF'; }, 'PUTUS:BUKA', ctx.user.Username);
    if (lama && dulu.StatusKontrak === 'CLOSE' && k.StatusKontrak !== 'CLOSE') Notif.selesai(function (r) { return r.KontrakID === kid && r.Jenis === 'KEMBALI_FF'; }, 'PUTUS:BUKA', ctx.user.Username);
    if (k.PIC && String(k.PIC) !== String(dulu.PIC || '') && k.StatusKontrak !== 'CLOSE') {
      var untuk = Notif.pic(k.PIC).filter(function (u) { return u !== ctx.user.Username; });
      if (untuk.length) {
        // atur PIC sekaligus: digabung jadi satu notif per penerima (5 menit, oleh orang yang sama)
        var batas = Utilities.formatDate(new Date(Date.now() - 5 * 60000), APP.TZ, 'yyyy-MM-dd HH:mm:ss'), sisa = [];
        untuk.forEach(function (u) {
          var g = Notif.semua().filter(function (r) { return r.Jenis === 'PIC_DITUGASKAN' && r.Untuk === u && !r.Dibaca && !r.Selesai && r.Waktu >= batas && r.Kunci.indexOf('PIC|' + ctx.user.Username + '|') === 0; })[0];
          if (!g) { sisa.push(u); return; }
          var d = {}; try { d = JSON.parse(g.Data || '{}'); } catch (e) { d = {}; }
          d.kids = (d.kids || []); if (d.kids.indexOf(kid) < 0) d.kids.push(kid);
          Notif.kirim({ jenis: 'PIC_DITUGASKAN', kunci: g.Kunci, untuk: [u], perbarui: true, judul: g.Judul, pesan: 'Anda jadi PIC ' + d.kids.length + ' kontrak · diatur oleh ' + (ctx.user.Nama || ctx.user.Username), data: d });
        });
        if (sisa.length) Notif.kirim({ jenis: 'PIC_DITUGASKAN', kunci: 'PIC|' + ctx.user.Username + '|' + kid + '|' + Repo.sekarang(), untuk: sisa, kid: kid, judul: 'Anda jadi PIC kontrak',
          pesan: k.NoKontrak + ' · ' + (k.EndCustomer || k.NamaPelanggan || k.JudulKontrak || '') + ' · diatur oleh ' + (ctx.user.Nama || ctx.user.Username), data: { kids: [kid] } });
      }
    }
    Notif.simpan();
  } catch (e) { console.error('Notif gagal: ' + e.message); Notif.lupakan(); }
}
function bundleDariBaris_(rows) {
  var b = { k: null, bast: [], order: [], kend: [], alias: [] };
  (rows.Kontrak || []).forEach(function (r) { b.k = bersih_(r); });
  (rows.BAST || []).forEach(function (r) { b.bast.push(bersih_(r)); });
  (rows.OrderInternal || []).forEach(function (r) { b.order.push(bersih_(r)); });
  (rows.Kendala || []).forEach(function (r) { b.kend.push(bersih_(r)); });
  (rows.KontrakAlias || []).forEach(function (r) { b.alias.push(bersih_(r)); });
  return b;
}
/** Bundle lengkap beberapa kontrak dari SKM_DB (baca utuh 4 tab; dipakai pekerjaan massal). */
function bundleSemua_() {
  var m = {};
  Repo.semua('Kontrak').forEach(function (r) { m[r.KontrakID] = { k: bersih_(r), bast: [], order: [], kend: [], alias: [], _row: r._row }; });
  [['BAST', 'bast'], ['OrderInternal', 'order'], ['Kendala', 'kend']].forEach(function (p) {
    Repo.semua(p[0]).forEach(function (r) { if (m[r.KontrakID]) m[r.KontrakID][p[1]].push(bersih_(r)); });
  });
  return m;
}
/** Hitung ulang kolom turunan semua kontrak aktif (setelah tahap/aturan push diubah). */
function hitungUlang_() {
  var ref = KD.siapkanRef(refRaw_()), now = Repo.sekarang(), m = bundleSemua_(), rows = Repo.semua('Kontrak'), maks = 1, peta = {};
  rows.forEach(function (r) { maks = Math.max(maks, r._row); peta[r._row] = r; });
  var blok = [], ubah = 0, statusBaru = {};
  for (var i = 2; i <= maks; i++) {
    var r = peta[i];
    if (!r) { blok.push(KD.KOL_TURUNAN.map(function () { return ''; })); continue; }
    var t = KD.turunan(m[r.KontrakID], ref, now);
    if (KD.KOL_TURUNAN.some(function (c) { return String(t[c]) !== String(r[c]); })) ubah++;
    statusBaru[r.KontrakID] = t;
    blok.push(KD.KOL_TURUNAN.map(function (c) { return t[c]; }));
  }
  if (blok.length && ubah) {
    Repo.besarTulisKolom('Kontrak', KD.KOL_TURUNAN[0], blok);
    var ix = Repo.semua('Indeks'), mx = 1, pi = {};
    ix.forEach(function (x) { mx = Math.max(mx, x._row); pi[x._row] = x; });
    var b2 = [];
    for (var j = 2; j <= mx; j++) { var x = pi[j], t2 = x && statusBaru[x.KontrakID]; b2.push(x ? [t2 ? t2.StatusKontrak : x.StatusKontrak, t2 ? t2.TahapKontrak : x.TahapKontrak] : ['', '']); }
    if (b2.length) Repo.besarTulisKolom('Indeks', 'StatusKontrak', b2);
  }
  return ubah;
}

// ---------------------------------------------------------------- arsip tahunan (§4.3)
/** Pindahkan kontrak CLOSE lama ke arsip per tahun close. Paling banyak `maks` kontrak per jalan. */
function pindahArsip_(oleh, maks) {
  maks = maks || 300;
  var hari = Domain.num(Repo.config('ARSIP_SETELAH_HARI', '90'), 90), hi = hariIni_(), calon = [];
  Repo.semua('Kontrak').forEach(function (k) {
    if (k.StatusKontrak !== 'CLOSE' || !k.TglClose) return;
    var h = KD.hariSejak(k.TglClose, hi);
    if (h !== null && h > hari) calon.push(k);
  });
  var pilih = calon.slice(0, maks), peta = {};
  pilih.forEach(function (k) { peta[k.KontrakID] = k.TglClose.slice(0, 4); });
  var baris = pilih.length ? Repo.arsipPindah(peta) : 0;
  if (pilih.length) {
    Repo.tulisLog({ user: oleh, aksi: 'PINDAH_ARSIP', entitas: 'Kontrak', id: pilih.length + ' kontrak', catatan: baris + ' baris dipindah; ' + Object.keys(peta).map(function (k) { return k + '→' + peta[k]; }).slice(0, 20).join(', ') + (pilih.length > 20 ? ', …' : '') });
    Repo.feedTambah({ muatUlang: true, alasan: 'pindah arsip' });
  }
  Repo.setMeta('ARSIP_TERAKHIR', Repo.sekarang() + ' · ' + pilih.length + ' kontrak');
  return { dipindah: pilih.length, sisa: calon.length - pilih.length };
}
/** Dijalankan pemicu bulanan (dan lanjutan bila masih ada sisa). */
function pindahArsipTerjadwal() {
  Repo.label('pindah arsip bulanan');
  var r = Repo.kunci(function () { return pindahArsip_('pemicu', 300); }, 60000);
  if (r.sisa > 0) ScriptApp.newTrigger('pindahArsipTerjadwal').timeBased().after(60 * 1000).create();
  console.log('Pindah arsip: ' + r.dipindah + ' kontrak, sisa ' + r.sisa);
  return r;
}
function pemicuArsip_() {
  return ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'pindahArsipTerjadwal'; });
}
/** Pasang pemicu bulanan (tanggal 1, ±01.00). Aman diulang. */
function pasangPemicuArsip_() {
  if (pemicuArsip_().length) return false;
  ScriptApp.newTrigger('pindahArsipTerjadwal').timeBased().onMonthDay(1).atHour(1).create();
  return true;
}

// ---------------------------------------------------------------- Excel (template & laporan) lewat Google Sheet sementara
function xlsxDari_(nama, isi) {
  var f = SpreadsheetApp.create('SKM_sementara_' + nama);
  try {
    isi(f);
    SpreadsheetApp.flush();
    var r = UrlFetchApp.fetch('https://docs.google.com/spreadsheets/d/' + f.getId() + '/export?format=xlsx',
      { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw Repo.galat('EXPORT', 'Gagal membuat file Excel (HTTP ' + r.getResponseCode() + '). Coba lagi sebentar.');
    return Utilities.base64Encode(r.getBlob().getBytes());
  } finally {
    try { DriveApp.getFileById(f.getId()).setTrashed(true); } catch (e) { console.error('File sementara tidak terhapus: ' + e.message); }
  }
}
// v5.9.0: 14 kolom. Tahap BAST-1 dibaca dari tanggal; Jenis Dok, Populasi, Dok Tagih, Tahap Awal, Tgl Masuk Tahap, Kendala, Catatan dihapus.
var KOLOM_TEMPLATE_ = [
  ['No. Kontrak', 1, 40, 'Nomor KL/WO/SPK persis seperti di dokumen. Menjadi kunci pencocokan; tidak boleh dobel.'],
  ['Judul Kontrak', 1, 40, 'Judul/nama pekerjaan.'],
  ['Tahun Project', 0, 12, 'Angka 4 digit, mis. 2026.'],
  ['Customer', 0, 32, 'Direct customer. Sama dengan End customer → DIRECT; beda → INDIRECT; kosong → BELUM TERDEFINISI. Nama yang mirip nama baku SKM dicocokkan otomatis atau masuk Perlu Perhatian.'],
  ['End Customer', 0, 32, 'Pengguna akhir / nama pelanggan.'],
  ['Nilai Kontrak', 0, 18, 'Angka rupiah. Teks seperti "Rp 95,352,000.00" juga dibaca.'],
  ['Segment', 0, 11, 'Pilih dari daftar.', 'segment'],
  ['Jumlah Lokasi', 0, 12, 'Total lokasi di kontrak.'],
  ['No. SO', 0, 26, 'Nomor SO. Lebih dari satu: pisahkan dengan koma, mis. SO-2026-001, SO-2026-002.'],
  ['No. MI', 0, 22, 'Nomor MI. Lebih dari satu: pisahkan dengan koma.'],
  ['PIC BAST', 0, 12, 'Alias PIC sesuai menu Pengguna. Kosong = tanpa PIC.', 'pic'],
  ['Tanggal BAST', 0, 15, 'Tanggal BAST Done (tanggal dokumen). Diisi → BAST-1 di tahap BAST Done, umur di tahap dihitung dari tanggal ini. Kosong → tahap pertama.', 'tanggal'],
  ['Tanggal Sertim BAST', 0, 17, 'Tanggal serah terima BAST ke AR. Diisi bersama Tanggal BAST & Penerima → BAST-1 langsung Sertim AR (Closed).', 'tanggal'],
  ['Penerima Sertim', 0, 24, 'Nama penerima di AR. Wajib bila Tanggal Sertim BAST diisi.']
];
var KOLOM_SO_ = [['No. Kontrak', 1, 40, 'Sama dengan No. Kontrak di tab Kontrak, atau kontrak yang sudah ada di SKM.'], ['Jenis', 1, 8, 'SO atau MI.', 'order'],
  ['No. Order', 1, 22, 'Nomor SO / MI.'], ['Jenis Layanan', 0, 20, ''], ['Jenis Pekerjaan', 0, 20, ''], ['Jumlah Lokasi', 0, 12, ''], ['Keterangan', 0, 32, '']];
function isiTemplate_(f) {
  var ref = KD.siapkanRef(refRaw_()), aktif = function (l) { return l.filter(function (x) { return x.Aktif; }); };
  var daftar = {
    segment: aktif(ref.segment).map(function (x) { return x.Kode; }),
    pic: daftarUserPic_().filter(function (u) { return u.aktif && u.alias; }).map(function (u) { return u.alias; }), order: ['SO', 'MI']
  };
  var pet = f.getSheets()[0]; pet.setName('Petunjuk');
  var kon = f.insertSheet('Kontrak'), rf = f.insertSheet('Referensi');
  var rng = {}, kolRef = Object.keys(daftar);
  rf.getRange(1, 1).setValue('Daftar pilihan dropdown, dibuat dari Pengaturan SKM saat template diunduh. Jangan diubah.');
  kolRef.forEach(function (k, i) {
    var v = daftar[k].length ? daftar[k] : ['-'];
    rf.getRange(3, i + 1).setValue(k);
    rf.getRange(4, i + 1, v.length, 1).setValues(v.map(function (x) { return [x]; }));
    rng[k] = rf.getRange(4, i + 1, v.length, 1);
  });
  var tabel = function (sh, kolom) {
    var n = sh.getMaxRows() - 1;   // sheet baru: 1.000 baris (1 judul + 999 isi)
    sh.getRange(1, 1, 1, kolom.length).setValues([kolom.map(function (c) { return c[0] + (c[1] ? ' *' : ''); })]).setFontWeight('bold').setFontColor('#ffffff');
    kolom.forEach(function (c, i) {
      sh.getRange(1, i + 1).setBackground(c[1] ? '#b4232f' : '#1e2a4a');
      if (c[3]) sh.getRange(1, i + 1).setNote(c[3]);
      sh.setColumnWidth(i + 1, c[2] * 7);
      var isi = sh.getRange(2, i + 1, n, 1);
      if (c[4] === 'tanggal') isi.setNumberFormat('dd/mm/yyyy').setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build());
      else if (c[0] === 'Nilai Kontrak') isi.setNumberFormat('#,##0');
      else isi.setNumberFormat('@');
      if (c[4] && rng[c[4]]) isi.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(rng[c[4]], true).setAllowInvalid(false).build());
    });
    sh.setFrozenRows(1);
  };
  tabel(kon, KOLOM_TEMPLATE_);
  var langkah = [['Template upload kontrak — Status Kontrak Manager', ''], ['Versi', 'SKM-UPLOAD-2 · diunduh ' + Repo.sekarang().slice(0, 10) + ' · jangan ubah judul kolom (baris 1)'], ['', ''],
    ['1. Isi tab Kontrak', 'Satu baris = satu kontrak. Kolom merah (*) wajib: No. Kontrak dan Judul Kontrak.'],
    ['3. Upload di SKM', 'Menu Kontrak → Upload Excel. SKM memeriksa setiap baris SEBELUM ada data yang disimpan.'],
    ['SO / MI', 'Tulis di kolom No. SO dan No. MI pada baris kontraknya. Satu kontrak banyak SO/MI: pisahkan dengan koma. Detail layanan per SO/MI bisa dilengkapi di SKM.'],
    ['4. Periksa pratinjau', 'Baris Error tidak disimpan. Baris Peringatan tetap disimpan (mis. Customer kosong → BELUM TERDEFINISI).'],
    ['5. Simpan', 'Kontrak dibuat dengan BAST-1 otomatis dan tercatat di Log atas nama Anda.'], ['', ''],
    ['Tahap BAST-1', 'Dibaca dari tanggal: kosong → tahap pertama · Tanggal BAST → BAST Done · Tanggal BAST + Tanggal Sertim BAST + Penerima → Sertim AR (Closed). Tanggal Sertim tanpa Tanggal BAST → BAST Done tanpa tanggal, masuk Perlu Perhatian.'],
    ['Template lama', 'File dengan kolom lama (Jenis Dok, Populasi, Dok Tagih, Tahap Awal, Tgl Masuk Tahap, Kendala, Catatan) tetap dibaca; kolom lama itu diabaikan.'],
    ['Nomor sudah ada', 'Default dilewati. Pilihan "Perbarui": hanya kolom yang DIISI yang menimpa data SKM.'],
    ['Nomor lama', 'Nomor lama yang sudah dikoreksi dikenali sebagai kontrak yang sudah ada.'],
    ['Penulisan nomor', 'Beda spasi, huruf besar/kecil, jenis tanda strip, atau titik di akhir dianggap nomor yang sama.'],
    ['Batas', 'Maksimal 1.000 kontrak per file.'],
    ['Dropdown', 'Dropdown template mengikuti Pengaturan SKM saat diunduh. Bila sejak itu ada tahap/kendala/referensi yang diganti atau dinonaktifkan, baris yang memakai nilai lama ditandai di pratinjau (tidak membuat error sistem). Unduh template baru bila ragu.']];
  pet.getRange(1, 1, langkah.length, 2).setValues(langkah);
  pet.getRange(1, 1).setFontWeight('bold').setFontSize(14);
  pet.setColumnWidth(1, 200); pet.setColumnWidth(2, 640);
}

// ---------------------------------------------------------------- aksi
/** Data aktif untuk browser + perubahan sejak snapshot (supaya browser tidak perlu panggilan kedua). */
// ---------------- v4.9.1 (F5.2): kontrak tanpa PIC hanya terlihat oleh pemilik izin pic.atur (ADMIN, MASTER ber-Atur PIC)
var PESAN_TANPA_PIC_ = 'Kontrak tidak ditemukan atau belum ber-PIC.';
function lihatTanpaPic_(ctx) { return ((ctx && ctx.izin) || []).indexOf('pic.atur') >= 0; }
/** true bila kontrak/baris indeks k tidak boleh dilihat user ini (tanpa PIC & user tanpa pic.atur). */
function tersembunyi_(ctx, k) { return !!k && !KD.t(k.PIC) && !lihatTanpaPic_(ctx); }
function cekTerlihat_(ctx, k) { if (tersembunyi_(ctx, k)) throw Repo.galat('TIDAK_ADA', PESAN_TANPA_PIC_); }
/** Snapshot data aktif tanpa kontrak tersembunyi (salinan; cache bersama tidak diubah). */
function saringSnap_(snap, ctx) {
  if (lihatTanpaPic_(ctx)) return snap;
  var K = snap.tabs.Kontrak, iId = K.c.indexOf('KontrakID'), iPic = K.c.indexOf('PIC'), sembunyi = {}, tabs = {};
  K.r.forEach(function (r) { if (!KD.t(r[iPic])) sembunyi[r[iId]] = 1; });
  Object.keys(snap.tabs).forEach(function (n) {
    var T = snap.tabs[n], i = T.c.indexOf('KontrakID');
    tabs[n] = i < 0 ? T : { c: T.c, r: T.r.filter(function (r) { return !sembunyi[r[i]]; }) };
  });
  return { seq: snap.seq, skema: snap.skema, dibuat: snap.dibuat, tabs: tabs };
}
/** Feed perubahan: bundle kontrak tersembunyi diganti tanda hapus (browser membuangnya, mis. PIC dikosongkan). */
function saringFeed_(feed, ctx) {
  if (!feed || !feed.entri || lihatTanpaPic_(ctx)) return feed;
  feed.entri = feed.entri.map(function (e) {
    if (e.kontrak && !lihatTanpaPic_(ctx)) e = Object.assign({}, e, { kontrak: e.kontrak.filter(function (k) { return !tersembunyi_(ctx, k); }) });
    if (!e.bundle && !e.bundles) return e;
    var x = {}; for (var c in e) if (c !== 'bundle' && c !== 'bundles') x[c] = e[c];   // e.kontrak ikut tersalin
    var semua = e.bundle ? [e.bundle] : e.bundles, tampil = [], hapus = [];
    semua.forEach(function (b) { if (tersembunyi_(ctx, b.k)) hapus.push(b.k.KontrakID); else tampil.push(b); });
    if (tampil.length) x.bundles = tampil;
    if (hapus.length) x.hapus = hapus;
    return x;
  });
  return feed;
}
function muatDataKlien_(ctx) {
  var snap = saringSnap_(Repo.snapshot(), ctx);
  return { snap: snap, feed: saringFeed_(Repo.feedAmbil(snap.seq), ctx), ref: refRaw_(), cfg: cfgKlien_(), users: daftarUserPic_(), targets: daftarTargetKlien_(false), antrianBaru: jumlahAntrian_(), hariIni: hariIni_(), sekarang: Repo.sekarang() };
}
AKSI['data.muat'] = { izin: 'kontrak.lihat', fn: function (ctx) { return muatDataKlien_(ctx); } };
AKSI['data.ref'] = { izin: 'kontrak.lihat', fn: function () { return { ref: refRaw_(), cfg: cfgKlien_(), users: daftarUserPic_(), targets: daftarTargetKlien_(false), antrianBaru: jumlahAntrian_() }; } };
AKSI['data.perubahan'] = { izin: 'kontrak.lihat', fn: function (ctx) { var r = saringFeed_(Repo.feedAmbil(ctx.payload.sejak), ctx); r.hariIni = hariIni_(); r.notifSeq = Notif.seq(); return r; } };

AKSI['kontrak.op'] = { izin: 'kontrak.lihat', ubah: true, fn: function (ctx) {
  var p = ctx.payload, op = String(p.op || ''), c = ctxKD_(ctx), lama = null, hasil;
  if (p.data) delete p.data.KontrakID;   // ID kontrak baru selalu dibuat server
  if (op === 'kontrak.buat') {
    var no = KD.t((p.data && p.data.f || {}).NoKontrak);
    if (no) { var d = cariNomor_(KD.normKey(no)); if (d) throw Repo.galat('DOBEL', pesanDobel_(d)); }
    hasil = KD.jalankan(op, null, p.data, c);
  } else {
    var row = Repo.besarBaca('Kontrak', p.kid);
    if (!row) {
      var ix = Repo.besarBaca('Indeks', p.kid);
      throw Repo.galat(ix ? 'DI_ARSIP' : 'TIDAK_ADA', ix ? 'Kontrak ini sudah dipindah ke arsip ' + ix.Lokasi.replace('ARSIP_', '') + '. Cari di bagian Kontrak lama untuk membukanya.' : 'Kontrak tidak ditemukan.');
    }
    cekTerlihat_(ctx, row);
    if (String(row.Version) !== String(p.versi)) throw Repo.galat('KONFLIK', 'Kontrak ' + p.kid + ' baru saja diubah orang lain. Tampilan dimuat ulang; ulangi perubahan Anda bila masih perlu.');
    var b = p.bundle || {};
    lama = { k: bersih_(row), bast: b.bast || [], order: b.order || [], kend: b.kend || [], alias: b.alias || [] };
    if (op === 'kontrak.ubah' && p.data && p.data.f && KD.t(p.data.f.NoKontrak) && KD.normKey(p.data.f.NoKontrak) !== row.NoKontrakNorm) {
      var d2 = cariNomor_(KD.normKey(p.data.f.NoKontrak), p.kid);
      if (d2) throw Repo.galat('DOBEL', pesanDobel_(d2));
    }
    if (op === 'kontrak.ubah' && p.data && KD.t(p.data.adendum)) {   // v5.10.0: nomor adendum tidak boleh sudah dipakai kontrak lain
      var d3 = cariNomor_(KD.normKey(p.data.adendum), p.kid);
      if (d3) throw Repo.galat('DOBEL', 'No. kontrak adendum: ' + pesanDobel_(d3));
    }
    hasil = KD.jalankan(op, lama, p.data, c);
    if (hasil.kosong) return { bundle: lama, seq: Repo.seq(), tempKid: p.tempKid || '' };
  }
  var seq = terapkanHasil_(lama, hasil, ctx);
  if (hasil.adendum && antrianKeluar_(hasil.bundle.k.NoKontrakNorm, hasil.bundle.k.KontrakID, 'DIALIASKAN', ctx)) seq = Repo.feedTambah({ muatRef: true });
  return { bundle: hasil.bundle, seq: seq, tempKid: p.tempKid || '', ikut: hasil.ikut || [], adendum: hasil.adendum || 0 };
} };

AKSI['kontrak.riwayat'] = { izin: 'kontrak.lihat', fn: function (ctx) {
  var kid = String(ctx.payload.kid || ''), lokasi = String(ctx.payload.lokasi || 'AKTIF'), riw;
  cekTerlihat_(ctx, Repo.besarBaca('Indeks', kid));
  if (lokasi === 'AKTIF') riw = Repo.besarCari('RiwayatTahap', 'KontrakID', kid);
  else riw = Repo.arsipAmbil(kid, lokasi).RiwayatTahap;
  var bulan = [], d = new Date();
  for (var i = 0; i < 3; i++) { bulan.push(Utilities.formatDate(new Date(d.getFullYear(), d.getMonth() - i, 1), APP.TZ, 'yyyy-MM')); }
  var log = Repo.logEntitas(kid, bulan).map(function (l) {
    return { waktu: l.Timestamp, user: l.Username, aksi: l.Aksi, id: l.EntitasID, field: l.Field, lama: l.NilaiLama, baru: l.NilaiBaru, catatan: l.Catatan };
  });
  return { riwayat: riw.map(bersih_), log: log.sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; }), bulan: bulan };
} };

AKSI['arsip.cari'] = { izin: 'kontrak.lihat', fn: function (ctx) {
  var q = KD.t(ctx.payload.q), ql = q.toLowerCase(), qn = KD.normKey(q);
  if (q.length < 3) return { hasil: [] };
  var ix = Repo.semua('Indeks').filter(function (r) { return r.Lokasi && r.Lokasi !== 'AKTIF' && !tersembunyi_(ctx, r); }), ids = {};
  ix.forEach(function (r) { ids[r.KontrakID] = r; });
  var alias = {};
  Repo.semua('KontrakAlias').forEach(function (a) {
    if (!ids[a.KontrakID]) return;
    if (String(a.NoAsli).toLowerCase().indexOf(ql) >= 0 || (qn.length >= 4 && String(a.AliasNorm).indexOf(qn) >= 0)) alias[a.KontrakID] = bersih_(a);
  });
  var hasil = ix.filter(function (r) {
    var teks = (r.NoKontrak + ' ' + r.NamaPelanggan + ' ' + r.EndCustomer + ' ' + r.JudulKontrak + ' ' + r.KontrakID).toLowerCase();
    return teks.indexOf(ql) >= 0 || (qn.length >= 4 && String(r.NoKontrakNorm).indexOf(qn) >= 0) || alias[r.KontrakID];
  }).slice(0, 50).map(function (r) { var o = bersih_(r); o.aliasCocok = alias[r.KontrakID] || null; return o; });
  return { hasil: hasil, antrian: cariAntrian_(ql, qn) };
} };

AKSI['arsip.buka'] = { izin: 'kontrak.lihat', fn: function (ctx) {
  var kid = String(ctx.payload.kid || ''), ix = Repo.besarBaca('Indeks', kid);
  if (!ix) throw Repo.galat('TIDAK_ADA', 'Kontrak tidak ditemukan di indeks.');
  cekTerlihat_(ctx, ix);
  if (ix.Lokasi === 'AKTIF') return { lokasi: 'AKTIF' };
  var rows = Repo.arsipAmbil(kid, ix.Lokasi);
  rows.KontrakAlias = Repo.besarCari('KontrakAlias', 'KontrakID', kid);
  return { lokasi: ix.Lokasi, bundle: bundleDariBaris_(rows), riwayat: rows.RiwayatTahap.map(bersih_) };
} };

AKSI['arsip.reopen'] = { izin: 'kontrak.update', ubah: true, fn: function (ctx) {
  var p = ctx.payload, kid = String(p.kid || ''), ix = Repo.besarBaca('Indeks', kid);
  if (!ix) throw Repo.galat('TIDAK_ADA', 'Kontrak tidak ditemukan di indeks.');
  cekTerlihat_(ctx, ix);
  if (ix.Lokasi === 'AKTIF') throw Repo.galat('KONFLIK', 'Kontrak ini sudah berada di data aktif. Muat ulang tampilan.');
  var c = ctxKD_(ctx), rows = Repo.arsipAmbil(kid, ix.Lokasi);
  rows.KontrakAlias = Repo.besarCari('KontrakAlias', 'KontrakID', kid);
  var b = bundleDariBaris_(rows), bast = p.bastId || (b.bast.filter(function (x) { return !KD.bool(x.Dihapus); }).slice(-1)[0] || {}).BASTID;
  var data = { bastId: bast, Jenis: p.Jenis, Keterangan: p.Keterangan, tahapReopen: p.tahapReopen, dariArsip: ix.Lokasi.replace('ARSIP_', ''), ambil: true };   // v4.9.0: reopen = ambil alih PIC
  var hasil = KD.jalankan('kendala.buka', b, data, c);      // validasi dulu sebelum memindah apa pun
  KD.segarMirip(hasil.bundle.k, c, hasil);   // v5.19.0: keputusan nama customer selama kontrak ini di arsip
  Repo.arsipKeluarkan(kid, ix.Lokasi);
  var seq = terapkanHasil_(b, hasil, ctx, { indeksPenuh: true });
  Repo.tulisLog({ user: ctx.user.Username, aksi: 'REOPEN_DARI_ARSIP', entitas: 'Kontrak', id: kid, field: 'Lokasi', lama: ix.Lokasi, baru: 'AKTIF', catatan: KD.t(p.Keterangan) });
  return { bundle: hasil.bundle, seq: seq };
} };

AKSI['arsip.jalankan'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) { return pindahArsip_(ctx.user.Username, 300); } };
AKSI['arsip.pemicu'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
  var baru = pasangPemicuArsip_();
  if (baru) catat_(ctx, 'PASANG_PEMICU', 'Sistem', 'pindahArsipTerjadwal', 'bulanan, tanggal 1 ±01.00');
  return { dipasang: baru, aktif: pemicuArsip_().length > 0 };
} };

AKSI['upload.template'] = { izin: 'kontrak.import', fn: function () {
  return { nama: 'Template_Upload_Kontrak_SKM.xlsx', base64: xlsxDari_('template', isiTemplate_) };
} };
AKSI['upload.laporan'] = { izin: 'kontrak.import', fn: function (ctx) {
  var tabs = ctx.payload.tabs || [];
  return { nama: 'Laporan_error_upload.xlsx', base64: xlsxDari_('laporan', function (f) {
    tabs.forEach(function (t, i) {
      var sh = i === 0 ? f.getSheets()[0] : f.insertSheet(String(t.nama));
      if (i === 0) sh.setName(String(t.nama));
      var aoa = (t.aoa || []).map(function (r) { return r.map(String); }), w = aoa.reduce(function (a, r) { return Math.max(a, r.length); }, 1);
      if (aoa.length) sh.getRange(1, 1, aoa.length, w).setNumberFormat('@').setValues(aoa.map(function (r) { while (r.length < w) r.push(''); return r; }));
    });
  }) };
} };
AKSI['upload.cekNomor'] = { izin: 'kontrak.import', fn: function (ctx) {
  var m = petaNomor_(), out = {};
  (ctx.payload.nomor || []).forEach(function (nk) { if (m[nk]) out[nk] = m[nk]; });
  return { ada: out };
} };

/** Upload & import: izin kontrak.import sudah mencakup membuat kontrak. */
function ctxImport_(ctx) { var c = ctxKD_(ctx); if (c.izin.indexOf('kontrak.daftar') < 0) c.izin = c.izin.concat(['kontrak.daftar']); return c; }

AKSI['upload.simpan'] = { izin: 'kontrak.import', ubah: true, fn: function (ctx) {
  var p = ctx.payload, mode = p.mode === 'perbarui' ? 'perbarui' : 'lewati', file = String(p.file || 'file'), c = ctxImport_(ctx);
  if ((p.rows || []).length > 300) throw Repo.galat('VALIDASI', 'Maksimal 300 baris per bagian.');
  var peta = petaNomor_(), picAktif = daftarUserPic_().filter(function (u) { return u.aktif && u.alias; }).map(function (u) { return u.alias; });
  var hasil = KD.periksaUpload(p.rows || [], { ref: c.ref, cfg: c.cfg, pic: picAktif, bolehPic: ctx.izin.indexOf('pic.atur') >= 0, alias: c.alias, hariIni: hariIni_(),
    cariNomor: function (nk) { return peta[nk] || null; } });
  var so = KD.periksaSO(p.so || [], hasil, function (nk) { return peta[nk] || null; });
  var out = { dibuat: [], diperbarui: [], dilewati: 0, gagal: [], so: 0 }, tambah = { Kontrak: [], BAST: [], OrderInternal: [], Kendala: [], RiwayatTahap: [], Indeks: [] }, bundles = [];
  var semuaB = null;
  hasil.forEach(function (o) {
    if (o.st === 'error') { out.gagal.push({ baris: o.baris, no: o.no, err: o.err }); return; }
    var orders = (o.orders || []).concat(so.filter(function (x) { return x.st === 'ok' && x.kontrak && KD.normKey(x.kontrak.no) === KD.normKey(o.no); })
      .map(function (x) { return { JenisOrder: x.j, NoOrder: x.ono, JenisLayanan: x.lay, JenisPekerjaan: x.pek, JumlahLokasi: x.lok, Keterangan: x.ket }; }));
    var dlm = {}; orders = orders.filter(function (x) { var k = KD.normKey(KD.tanpaAwalan(x.NoOrder)); if (dlm[k]) return false; dlm[k] = 1; return true; });
    if (o.st === 'ada') {
      if (mode !== 'perbarui' || !o.ada || o.ada.lokasi !== 'AKTIF') { out.dilewati++; return; }
      semuaB = semuaB || bundleSemua_();
      var bl = semuaB[o.ada.KontrakID];
      if (!bl) { out.dilewati++; return; }
      var ch = KD.perubahanUpload(o, bl.k), f = {};
      ch.forEach(function (x) { f[x[0]] = x[2]; });
      if (!c.izin || ctx.izin.indexOf('pic.atur') < 0) delete f.PIC;
      var lamaB = { k: bl.k, bast: bl.bast, order: bl.order, kend: bl.kend, alias: [] }, cur = lamaB, logs = [], riw = [];
      try {
        if (Object.keys(f).length) { var r1 = KD.jalankan('kontrak.ubah', cur, { f: f }, c); cur = r1.bundle; logs = logs.concat(r1.log); }
        orders.forEach(function (od) {
          if (KD.hidup(cur.order).some(function (x) { return x.NoOrderNorm === KD.normKey(od.NoOrder); })) return;
          var r2 = KD.jalankan('order.simpan', cur, { o: od }, c); cur = r2.bundle; logs = logs.concat(r2.log); out.so++;
        });
      } catch (e) { out.gagal.push({ baris: o.baris, no: o.no, err: [e.message] }); return; }
      if (cur === lamaB) { out.dilewati++; return; }
      logs.forEach(function (l) { l.catatan = [l.catatan, 'upload Excel ' + file + ' baris ' + o.baris].filter(Boolean).join(' · '); });
      terapkanHasil_(lamaB, { bundle: cur, log: logs, riwayat: riw, alias: [] }, ctx, { tanpaFeed: true });
      bundles.push(cur); out.diperbarui.push({ baris: o.baris, KontrakID: cur.k.KontrakID, no: cur.k.NoKontrak });
      return;
    }
    if (o.multi) {   // v5.10.0: satu sel beberapa nomor → N kontrak + 1 BAKD / BAST Eksepsi
      try {
        var g = buatGrupDariSel_(ctx, c, { nomor: o.multi, jenis: o.grupJenis, nilai: o.nilai, orders: orders, sumber: 'UPLOAD', catatan: 'upload Excel ' + file + ' baris ' + o.baris,
          f: { JudulKontrak: o.judul, JenisDok: o.jenis, TahunProject: o.tahun, Populasi: o.pop, NamaPelanggan: o.pel, EndCustomer: o.end, Segment: o.seg, JumlahLokasi: o.lok, PIC: o.pic },
          bast: { dokTagih: o.docFinal, tahapAwal: o.tahap, tglTahap: o.tgl ? o.tgl + ' 08:00:00' : '', tglBastDone: o.tglBast, tglSertim: o.tglSertim, penerimaAR: o.penerima, sertimTunda: o.sertimTunda } });
        [g.induk].concat(g.anggota).forEach(function (b) { peta[b.k.NoKontrakNorm] = { KontrakID: b.k.KontrakID, NoKontrak: b.k.NoKontrak, lokasi: 'AKTIF' }; bundles.push(b); out.dibuat.push({ baris: o.baris, KontrakID: b.k.KontrakID, no: b.k.NoKontrak }); });
        out.so += orders.length;
      } catch (e) { out.gagal.push({ baris: o.baris, no: o.no, err: [e.message] }); }
      return;
    }
    try {
      var tgl = o.tgl ? o.tgl + ' 08:00:00' : '';
      var r = KD.jalankan('kontrak.buat', null, {
        f: { NoKontrak: o.no, JudulKontrak: o.judul, JenisDok: o.jenis, TahunProject: o.tahun, Populasi: o.pop, NamaPelanggan: o.pel, EndCustomer: o.end,
             Segment: o.seg, NilaiKontrak: o.nilai, JumlahLokasi: o.lok, PIC: o.pic },
        orders: orders, dokTagih: o.docFinal, tahapAwal: o.tahap, tglTahap: tgl,
        tglBastDone: o.tglBast, tglSertim: o.tglSertim, penerimaAR: o.penerima, sertimTunda: o.sertimTunda, sumber: 'UPLOAD', catatan: 'upload Excel ' + file + ' baris ' + o.baris
      }, c);
      var b = r.bundle;
      tambah.Kontrak.push(b.k); tambah.BAST = tambah.BAST.concat(b.bast); tambah.OrderInternal = tambah.OrderInternal.concat(b.order);
      tambah.Kendala = tambah.Kendala.concat(b.kend); tambah.RiwayatTahap = tambah.RiwayatTahap.concat(r.riwayat); tambah.Indeks.push(barisIndeks_(b.k));
      peta[b.k.NoKontrakNorm] = { KontrakID: b.k.KontrakID, NoKontrak: b.k.NoKontrak, lokasi: 'AKTIF' };
      r.log.forEach(function (l) { Repo.tulisLog({ user: ctx.user.Username, aksi: l.aksi, entitas: l.entitas, id: l.id, field: l.field, lama: l.lama, baru: l.baru, catatan: l.catatan }); });
      out.so += b.order.length;
      bundles.push(b); out.dibuat.push({ baris: o.baris, KontrakID: b.k.KontrakID, no: b.k.NoKontrak });
    } catch (e) { out.gagal.push({ baris: o.baris, no: o.no, err: [e.message] }); }
  });
  Object.keys(tambah).forEach(function (tab) { if (tambah[tab].length) Repo.besarTambah(tab, tambah[tab]); });
  catat_(ctx, 'UPLOAD_EXCEL', 'Kontrak', file, out.dibuat.length + ' dibuat, ' + out.diperbarui.length + ' diperbarui, ' + out.dilewati + ' dilewati, ' + out.gagal.length + ' error' + (p.bagian ? ' (bagian ' + p.bagian + ')' : ''));
  out.seq = bundles.length ? Repo.feedTambah({ bundles: bundles }) : Repo.seq();
  out.bundles = bundles;
  return out;
} };

// ---------------- import sheet FF format lama (§11.1, F3)
AKSI['import.simpan'] = { izin: 'kontrak.import', ubah: true, fn: function (ctx) {
  var p = ctx.payload, file = String(p.file || 'file'), rows = p.rows || [];
  if (rows.length > 300) throw Repo.galat('VALIDASI', 'Maksimal 300 baris per bagian.');
  wajib_(p.map && p.map.no >= 0, 'Kolom No. kontrak belum dipetakan.');
  // referensi baru yang dicentang: tambahkan sekali (bagian berikutnya melihatnya sudah ada)
  var refBaru = p.refBaru || {}, ditambah = [], TAB = { Populasi: 'Ref_Populasi', Segment: 'Ref_Segment' };
  Object.keys(refBaru).forEach(function (k) {
    if (!refBaru[k]) return;
    var tab = TAB[k.split(':')[0]], val = String(k.slice(k.indexOf(':') + 1)).trim();
    if (!tab || !val || val.length > 40) return;
    var ada = Repo.semua(tab), sama = ada.some(function (r) { return String(r.Kode).toLowerCase() === val.toLowerCase() || String(r.Label).toLowerCase() === val.toLowerCase(); });
    if (sama) return;
    var urut = ada.reduce(function (m, r) { return Math.max(m, Domain.num(r.Urutan, 0)); }, 0) + 1;
    Repo.tambah(tab, { Kode: val, Label: val, Aktif: 'TRUE', Urutan: String(urut), UpdatedBy: ctx.user.Username });
    ditambah.push(k);
  });
  if (ditambah.length) catat_(ctx, 'UBAH_PENGATURAN', 'Referensi', '—', 'tambah dari import data lama: ' + ditambah.join(', '));
  var c = ctxImport_(ctx), peta = petaNomor_();
  var aliasAktif = {}; daftarUserPic_().forEach(function (u) { if (u.aktif && u.alias) aliasAktif[u.alias] = 1; });
  var petaPic = {}; Object.keys(p.pic || {}).forEach(function (k) { if (aliasAktif[p.pic[k]]) petaPic[k] = p.pic[k]; });
  var hasil = KD.periksaImport(rows, { map: p.map, nilai: p.nilai || {}, pic: petaPic, refBaru: refBaru, ref: c.ref, cfg: c.cfg,
    bolehPic: ctx.izin.indexOf('pic.atur') >= 0, alias: ctx.user.AliasPIC || '', cariNomor: function (nk) { return peta[nk] || null; } });
  var out = { dibuat: [], dilewati: 0, gagal: [], refBaru: ditambah }, tambah = { Kontrak: [], BAST: [], OrderInternal: [], Kendala: [], RiwayatTahap: [], Indeks: [] }, bundles = [];
  hasil.forEach(function (x) {
    if (x.st === 'error') { out.gagal.push({ baris: x.baris, no: x.no, err: x.err }); return; }
    if (x.st === 'ada') { out.dilewati++; return; }
    if (x.multi) {   // v5.10.0: satu sel beberapa nomor → N kontrak + 1 BAKD / BAST Eksepsi
      try {
        var di = KD.dataImport(x, file), gi = buatGrupDariSel_(ctx, c, { nomor: x.multi, jenis: x.grupJenis, nilai: x.nilai, sumber: 'IMPORT', catatan: di.catatan, f: di.f, ekstra: { verifikasi: true },
          bast: { dokTagih: di.dokTagih, tahapAwal: di.tahapAwal, ketBast: di.ketBast, kendala: di.kendala, verifikasi: true } });
        [gi.induk].concat(gi.anggota).forEach(function (b) { peta[b.k.NoKontrakNorm] = { KontrakID: b.k.KontrakID, NoKontrak: b.k.NoKontrak, lokasi: 'AKTIF' }; bundles.push(b); out.dibuat.push({ baris: x.baris, KontrakID: b.k.KontrakID, no: b.k.NoKontrak, status: b.k.StatusKontrak }); });
      } catch (e) { out.gagal.push({ baris: x.baris, no: x.no, err: [e.message] }); }
      return;
    }
    try {
      var r = KD.jalankan('kontrak.buat', null, KD.dataImport(x, file), c), b = r.bundle;
      tambah.Kontrak.push(b.k); tambah.BAST = tambah.BAST.concat(b.bast); tambah.Kendala = tambah.Kendala.concat(b.kend);
      tambah.RiwayatTahap = tambah.RiwayatTahap.concat(r.riwayat); tambah.Indeks.push(barisIndeks_(b.k));
      peta[b.k.NoKontrakNorm] = { KontrakID: b.k.KontrakID, NoKontrak: b.k.NoKontrak, lokasi: 'AKTIF' };
      r.log.forEach(function (l) { Repo.tulisLog({ user: ctx.user.Username, aksi: l.aksi, entitas: l.entitas, id: l.id, field: l.field, lama: l.lama, baru: l.baru, catatan: l.catatan }); });
      bundles.push(b); out.dibuat.push({ baris: x.baris, KontrakID: b.k.KontrakID, no: b.k.NoKontrak, status: b.k.StatusKontrak });
    } catch (e) { out.gagal.push({ baris: x.baris, no: x.no, err: [e.message] }); }
  });
  Object.keys(tambah).forEach(function (tab) { if (tambah[tab].length) Repo.besarTambah(tab, tambah[tab]); });
  catat_(ctx, 'IMPORT_DATA_LAMA', 'Kontrak', file, out.dibuat.length + ' diimport, ' + out.dilewati + ' dilewati, ' + out.gagal.length + ' error' + (p.bagian ? ' (bagian ' + p.bagian + ')' : ''));
  if (ditambah.length) Repo.feedTambah({ muatRef: true });
  out.seq = bundles.length ? Repo.feedTambah({ bundles: bundles }) : Repo.seq();
  out.bundles = bundles;
  if (ditambah.length) out.ref = refRaw_();
  return out;
} };

// ---------------- dashboard: jumlah update 7 hari per user dari Log, diringkas sekali per jam (§10)
var AKSI_UPDATE_ = { Kontrak: 1, BAST: 1, Kendala: 1, OrderInternal: 1 };
function ringkasUpdate_() {
  var hari = [], now = new Date();
  for (var i = 6; i >= 0; i--) hari.push(Utilities.formatDate(new Date(now.getTime() - i * 864e5), APP.TZ, 'yyyy-MM-dd'));
  var bulan = {}; hari.forEach(function (h) { bulan[h.slice(0, 7)] = 1; });
  var alias = {}; Repo.semua('Users').forEach(function (u) { alias[u.Username] = u.AliasPIC || ''; });
  var per = {};
  Object.keys(bulan).forEach(function (ym) {
    Repo.logBulan(ym).forEach(function (l) {
      if (!AKSI_UPDATE_[l.Entitas] || l.Hasil === 'GAGAL' || l.Hasil === 'DITOLAK') return;
      var h = String(l.Timestamp).slice(0, 10), i = hari.indexOf(h);
      if (i < 0) return;
      var u = per[l.Username] = per[l.Username] || { username: l.Username, alias: alias[l.Username] || '', n: [0, 0, 0, 0, 0, 0, 0], bantu: 0, terakhir: null };
      u.n[i]++;
      if (/bantu \(PIC/.test(l.Catatan || '') && !/^BUAT_(KONTRAK|BAST)$/.test(l.Aksi)) u.bantu++;   // mendaftarkan kontrak untuk PIC lain bukan "bantu"
      if (!u.terakhir || String(l.Timestamp) > u.terakhir.waktu) u.terakhir = { waktu: String(l.Timestamp), aksi: l.Aksi, id: l.EntitasID };
    });
  });
  return { dibuat: Repo.sekarang(), hari: hari, user: Object.keys(per).map(function (k) { return per[k]; }) };
}
AKSI['dashboard.ringkas'] = { izin: 'dashboard.lihat', fn: function (ctx) {
  var c = CacheService.getScriptCache(), x = !ctx.payload.segarkan && c.get('dash7');
  if (x) return JSON.parse(x);
  var r = ringkasUpdate_();
  c.put('dash7', JSON.stringify(r), 3600);
  return r;
} };

// ---------------- pengaturan referensi (§5.1, §5.2, §5.5)
function cekKode_(kode) { return /^[A-Z][A-Z0-9_]{1,31}$/.test(kode); }
function simpanDaftar_(ctx, tab, list, kunci, label) {
  var lama = Repo.semua(tab), kodeLama = lama.map(function (r) { return r[kunci]; }), kodeBaru = list.map(function (r) { return r[kunci]; });
  kodeLama.forEach(function (k) { wajib_(kodeBaru.indexOf(k) >= 0, label + ' "' + k + '" tidak boleh dihapus. Nonaktifkan saja supaya riwayat tetap utuh.'); });
  wajib_(new Set(kodeBaru).size === kodeBaru.length, 'Ada kode yang dobel.');
  var by = {}; lama.forEach(function (r) { by[r[kunci]] = r; });
  var catatan = [];
  list.forEach(function (r) {
    var l = by[r[kunci]];
    if (!l) catatan.push('tambah ' + r[kunci]);
    else Object.keys(r).forEach(function (c) { if (c !== 'UpdatedAt' && c !== 'UpdatedBy' && String(l[c]) !== String(r[c])) catatan.push(r[kunci] + '.' + c + ': ' + l[c] + ' → ' + r[c]); });
    r.UpdatedBy = ctx.user.Username;
  });
  if (!catatan.length) return false;
  Repo.gantiSemua(tab, list);
  catat_(ctx, 'UBAH_PENGATURAN', tab, '—', catatan.slice(0, 30).join('; ') + (catatan.length > 30 ? '; …' : ''));
  return true;
}
function bastOpenPerTahap_() {
  var ref = KD.siapkanRef(refRaw_()), n = {};
  Repo.semua('BAST').forEach(function (b) { if (!KD.bool(b.Dihapus) && !KD.bastClose(b, ref)) n[b.KodeTahap] = (n[b.KodeTahap] || 0) + 1; });
  return n;
}

AKSI['pengaturan.tahap'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
  var list = (ctx.payload.list || []).map(function (r, i) {
    var o = { Kode: KD.t(r.Kode).toUpperCase(), Urutan: String(i + 1), Label: KD.t(r.Label), Penutup: KD.bool(r.Penutup) ? 'TRUE' : 'FALSE',
              BatasAgingHari: KD.t(r.BatasAgingHari) || '14', Aktif: KD.bool(r.Aktif) ? 'TRUE' : 'FALSE' };
    wajib_(cekKode_(o.Kode), 'Kode tahap "' + o.Kode + '" harus 2–32 huruf kapital/angka/garis bawah, diawali huruf.');
    wajib_(o.Label, 'Label tahap ' + o.Kode + ' wajib diisi.');
    wajib_(/^\d+$/.test(o.BatasAgingHari) && +o.BatasAgingHari >= 1 && +o.BatasAgingHari <= 365, 'Batas umur ' + o.Kode + ' harus 1–365 hari.');
    return o;
  });
  wajib_(list.filter(function (r) { return r.Aktif === 'TRUE' && r.Penutup === 'TRUE'; }).length === 1, 'Harus ada tepat satu tahap penutup yang aktif.');
  wajib_(list.some(function (r) { return r.Aktif === 'TRUE' && r.Penutup !== 'TRUE'; }), 'Harus ada minimal satu tahap aktif yang bukan penutup.');
  var open = bastOpenPerTahap_(), refT = KD.siapkanRef(refRaw_());
  list.forEach(function (r) { if (r.Aktif !== 'TRUE' && open[r.Kode]) {   // v5.20.1: sebut yang ada di kontrak diarsipkan / ikut kelompok, karena angka di layar tidak menghitungnya
    var ars = {}, nA = 0; Repo.semua('Kontrak').forEach(function (k) { if (KD.bool(k.Arsip) || KD.t(k.IndukID)) ars[k.KontrakID] = 1; });
    Repo.semua('BAST').forEach(function (b) { if (b.KodeTahap === r.Kode && ars[b.KontrakID] && !KD.bool(b.Dihapus) && !KD.bastClose(b, refT)) nA++; });
    throw Repo.galat('MASIH_DIPAKAI', 'Tahap ' + r.Label + ' masih dipakai ' + open[r.Kode] + ' BAST Open' + (nA ? ' (' + nA + ' di kontrak yang diarsipkan atau ikut kelompok)' : '') + '. Pindahkan dulu ke tahap lain.');
  } });
  var lamaPenutup = Repo.semua('Ref_Tahap').filter(function (r) { return KD.bool(r.Penutup); }).map(function (r) { return r.Kode; }).join();
  list.forEach(function (r) { if (r.Penutup === 'TRUE' && lamaPenutup.split(',').indexOf(r.Kode) < 0 && open[r.Kode]) throw Repo.galat('VALIDASI', 'Tahap ' + r.Label + ' masih berisi BAST Open; tidak bisa dijadikan penutup.'); });
  var berubah = simpanDaftar_(ctx, 'Ref_Tahap', list, 'Kode', 'Tahap');
  var n = berubah ? hitungUlang_() : 0;
  if (berubah) Repo.feedTambah({ muatUlang: true, alasan: 'tahap diubah' });
  return { berubah: berubah, dihitungUlang: n, ref: refRaw_() };
} };

AKSI['pengaturan.pindahTahap'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
  var dari = String(ctx.payload.dari || ''), ke = String(ctx.payload.ke || ''), ket = KD.t(ctx.payload.ket), c = ctxKD_(ctx), tk = c.ref.T[ke];
  wajib_(tk && tk.Aktif && !tk.Penutup, 'Tahap tujuan harus aktif dan bukan tahap penutup.');
  wajib_(dari !== ke, 'Tahap asal dan tujuan sama.');
  var m = bundleSemua_(), n = 0;
  Object.keys(m).forEach(function (kid) {
    var b = m[kid], lama = { k: b.k, bast: b.bast, order: b.order, kend: b.kend, alias: [] }, cur = lama, logs = [], riw = [];
    b.bast.filter(function (x) { return x.KodeTahap === dari && !KD.bool(x.Dihapus) && !KD.bastClose(x, c.ref); }).forEach(function (x) {
      var r = KD.jalankan('bast.tahap', cur, { id: x.BASTID, ke: ke, ket: ket || 'dipindah massal dari tahap ' + dari }, c);
      cur = r.bundle; logs = logs.concat(r.log); riw = riw.concat(r.riwayat); n++;
    });
    if (cur !== lama) terapkanHasil_(lama, { bundle: cur, log: logs, riwayat: riw, alias: [] }, ctx, { tanpaFeed: true });
  });
  catat_(ctx, 'PINDAH_TAHAP_MASSAL', 'Ref_Tahap', dari + '→' + ke, n + ' BAST');
  if (n) Repo.feedTambah({ muatUlang: true, alasan: 'pindah tahap massal' });
  return { dipindah: n };
} };

AKSI['pengaturan.kendala'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
  var list = (ctx.payload.list || []).map(function (r, i) {
    var o = { Kode: KD.t(r.Kode).toUpperCase(), Label: KD.t(r.Label), WajibKeterangan: KD.bool(r.WajibKeterangan) ? 'TRUE' : 'FALSE',
              MemicuReopen: KD.bool(r.MemicuReopen) ? 'TRUE' : 'FALSE', Aktif: KD.bool(r.Aktif) ? 'TRUE' : 'FALSE', Urutan: String(i + 1),
              UicOtomatis: KD.t(r.UicOtomatis) || 'MANUAL', DetilOtomatis: KD.t(r.DetilOtomatis).slice(0, 200), Arsipkan: KD.bool(r.Arsipkan) ? 'TRUE' : 'FALSE' };
    wajib_(cekKode_(o.Kode), 'Kode kendala "' + o.Kode + '" harus 2–32 huruf kapital/angka/garis bawah, diawali huruf.');
    wajib_(o.Label, 'Label kendala ' + o.Kode + ' wajib diisi.');
    return o;
  });
  var berubah = simpanDaftar_(ctx, 'Ref_Kendala', list, 'Kode', 'Jenis kendala');
  if (berubah) Repo.feedTambah({ muatRef: true });
  return { berubah: berubah, ref: refRaw_() };
} };

AKSI['pengaturan.push'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
  var ref = KD.siapkanRef(refRaw_()), kondisi = {};
  var list = (ctx.payload.list || []).map(function (r, i) {
    var o = { Urutan: String(i + 1), Kondisi: KD.t(r.Kondisi).toUpperCase(), Nilai: KD.t(r.Nilai), Aktif: KD.bool(r.Aktif) ? 'TRUE' : 'FALSE' };
    var k = o.Kondisi, sah = ['CLOSE', 'SISA_LOKASI', 'BELUM_ADA_BAST', 'KENDALA:*'].indexOf(k) >= 0 ||
      (k.indexOf('KENDALA:') === 0 && ref.KD[k.slice(8)]) || (k.indexOf('TAHAP:') === 0 && ref.T[k.slice(6)]);
    wajib_(sah, 'Kondisi "' + k + '" tidak dikenal.');
    wajib_(o.Nilai, 'Teks Kendala Umum untuk ' + k + ' wajib diisi.');
    wajib_(o.Nilai.length <= 80, 'Teks Kendala Umum maksimal 80 karakter.');
    wajib_(!kondisi[k], 'Kondisi ' + k + ' muncul dua kali.');
    kondisi[k] = 1;
    return o;
  });
  wajib_(list.length, 'Minimal satu aturan.');
  var lama = Repo.semua('Ref_NilaiPush').map(function (r) { return [r.Kondisi, r.Nilai, r.Aktif].join('|'); }).join('\n');
  var baru = list.map(function (r) { return [r.Kondisi, r.Nilai, r.Aktif].join('|'); }).join('\n');
  if (lama === baru) return { berubah: false, ref: refRaw_() };
  list.forEach(function (r) { r.UpdatedBy = ctx.user.Username; });
  Repo.gantiSemua('Ref_NilaiPush', list);
  catat_(ctx, 'UBAH_NILAI_PUSH', 'Ref_NilaiPush', '—', list.length + ' aturan');
  var n = hitungUlang_();
  Repo.feedTambah({ muatUlang: true, alasan: 'aturan Nilai Push diubah' });
  return { berubah: true, dihitungUlang: n, ref: refRaw_() };
} };

AKSI['pengaturan.ref'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
  var tab = { jenisDok: 'Ref_JenisDok', populasi: 'Ref_Populasi', segment: 'Ref_Segment', dokTagih: 'Ref_DokTagih', uic: 'Ref_UIC' }[ctx.payload.jenis];
  wajib_(tab, 'Jenis referensi tidak dikenal.');
  var list = (ctx.payload.list || []).map(function (r, i) {
    var o = { Kode: KD.t(r.Kode), Label: KD.t(r.Label) || KD.t(r.Kode), Aktif: KD.bool(r.Aktif) ? 'TRUE' : 'FALSE', Urutan: String(i + 1) };
    wajib_(o.Kode && o.Kode.length <= 40, 'Kode referensi wajib diisi (maks. 40 karakter).');
    return o;
  });
  if (tab === 'Ref_DokTagih') wajib_(list.some(function (r) { return r.Kode === 'BAST' && r.Aktif === 'TRUE'; }) && list.some(function (r) { return r.Kode === 'BAA' && r.Aktif === 'TRUE'; }), 'BAST dan BAA harus tetap aktif.');
  var berubah = simpanDaftar_(ctx, tab, list, 'Kode', 'Referensi');
  if (berubah) Repo.feedTambah({ muatRef: true });
  return { berubah: berubah, ref: refRaw_() };
} };

// ---------------- v5.9.0 · nama customer baku
/** Migrasi sekali (skema 12): Config RATA_MULAI dihapus; kontrak lama diberi nama baku (urut tanggal dibuat: nama pertama jadi baku; nama ≥85% mirip → Perlu Perhatian). */
function migrasiF59_(catatan, oleh) {
  if (Repo.cari('Config', 'RATA_MULAI')) { Repo.hapus('Config', 'RATA_MULAI'); catatan.push('Config RATA_MULAI dihapus (rata-rata Laporan ikut tanggal dokumen)'); }
  var rows = Repo.semua('Kontrak'); if (!rows.length) return;
  var c = { ref: KD.siapkanRef(refRaw_()), now: Repo.sekarang(), user: oleh || 'sistem', custBaru: [],
            idCustomer: idCustomer_ };
  var urut = rows.slice().sort(function (a, b) { return String(a.CreatedAt) < String(b.CreatedAt) ? -1 : String(a.CreatedAt) > String(b.CreatedAt) ? 1 : a._row - b._row; });
  var peta = {}, maks = 1, nMirip = 0;
  urut.forEach(function (r) {
    var k = { NamaPelanggan: r.NamaPelanggan, EndCustomer: r.EndCustomer, CustID: r.CustID, EndCustID: r.EndCustID, CustMirip: r.CustMirip };
    if (!KD.t(r.CustID) && !KD.t(r.EndCustID) && !KD.t(r.CustMirip)) KD.aturBaku(k, c, null);
    if (k.CustMirip) nMirip++;
    peta[r._row] = [k.CustID || '', k.EndCustID || '', k.CustMirip || ''];
    maks = Math.max(maks, r._row);
  });
  var blok = [];
  for (var i = 2; i <= maks; i++) blok.push(peta[i] || ['', '', '']);
  Repo.besarTulisKolom('Kontrak', 'CustID', blok); Repo.lupakan('Kontrak');
  if (c.custBaru.length) Repo.tambahBanyak('Customer', c.custBaru);
  catatan.push(rows.length + ' kontrak diberi nama customer baku (' + c.custBaru.length + ' nama baku; ' + nMirip + ' kontrak dengan nama mirip masuk Perlu Perhatian)');
}

/** Ubah nama baku: berlaku untuk semua kontrak yang memakainya; tercatat di Log & riwayat setiap kontrak terkait. ADMIN semua; MASTER bila PIC kontrak yang dibuka. */
AKSI['customer.ubahNama'] = { izin: 'kontrak.update', ubah: true, fn: function (ctx) {
  var p = ctx.payload, id = String(p.CustID || ''), nama = KD.t(p.nama), cu = Repo.cari('Customer', id);
  wajib_(cu, 'Nama baku tidak ditemukan. Muat ulang data.');
  wajib_(nama && nama.length <= 120, 'Nama baku wajib diisi (maksimal 120 karakter).');
  var norm = KD.normBaku(nama);
  wajib_(norm, 'Nama baku harus berisi huruf atau angka.');
  var dc = KD.siapkanCustomer(Repo.semua('Customer')), lain = dc.nm[norm];
  if (dc.id[id] && dc.id[id].CustID !== id) throw Repo.galat('KONFLIK', 'Nama ini sudah digabungkan ke ' + dc.id[id].Nama + '. Muat ulang data.');
  if (lain && lain.CustID !== id) throw Repo.galat('DOBEL', 'Nama "' + nama + '" sama dengan nama baku lain: ' + lain.Nama + '. Pakai nama lain.');
  var terkait = Repo.semua('Kontrak').filter(function (k) { return k.CustID === id || k.EndCustID === id; });
  if (String(ctx.user.Role).toUpperCase() !== 'ADMIN') {
    var al = KD.t(ctx.user.AliasPIC), k0 = terkait.filter(function (k) { return k.KontrakID === String(p.kid || ''); })[0];
    if (!(al && k0 && KD.t(k0.PIC) === al)) throw Repo.galat('IZIN_DITOLAK', 'Hanya ADMIN atau PIC kontrak ini yang bisa mengubah nama baku.');
  }
  if (cu.Nama === nama) return { kosong: true, n: terkait.length, ref: refRaw_() };
  Repo.ubah('Customer', id, { Nama: nama, NamaNorm: norm }, ctx.user.Username);
  var normLama = KD.normBaku(cu.Nama);   // v5.19.0: nama lama diingat, supaya kontrak baru dengan tulisan lama tetap cocok
  if (normLama !== norm && !Repo.semua('Customer').some(function (r) { return r.NamaNorm === normLama; })) Repo.tambah('Customer', { CustID: idCustomer_(), Nama: cu.Nama, NamaNorm: normLama, Ke: id, CreatedBy: ctx.user.Username, UpdatedBy: ctx.user.Username });
  terkait.forEach(function (k) {
    Repo.tulisLog({ user: ctx.user.Username, aksi: 'UBAH_NAMA_BAKU', entitas: 'Kontrak', id: k.KontrakID, field: k.CustID === id ? 'Customer baku' : 'End customer baku',
      lama: cu.Nama, baru: nama, catatan: 'nama baku diubah dari kontrak ' + (p.kid || '-') + ' · berlaku untuk ' + terkait.length + ' kontrak' });
  });
  catat_(ctx, 'UBAH_NAMA_BAKU', 'Customer', id, terkait.length + ' kontrak', '', 'Nama', cu.Nama, nama);
  Repo.feedTambah({ muatRef: true, alasan: 'nama customer baku diubah' });
  return { n: terkait.length, ref: refRaw_() };
} };
