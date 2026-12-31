/**
 * F4b · Notifikasi lonceng (§10.9).
 * Satu baris per penerima. Kunci = identitas kejadian (mis. "LUAR|T01|K-000001|UPDATE_SI|BAST DONE"): selama ada notif terbuka
 * dengan kunci & penerima yang sama, tidak dibuat lagi (tidak banjir). Selesai:
 *   ''            masih tampil di lonceng
 *   OTOMATIS      kondisinya sudah beres (mis. SKM sudah menulis nilai baru) → hilang; kejadian yang sama boleh muncul lagi nanti
 *   AUTO_CLOSE    kontrak CLOSE → hilang
 *   PUTUS:<x>     sudah diputuskan (Salin ke SKM, Tidak perlu, Tetap CLOSE, Ikuti sheet, Tetap FF) → kunci yang sama tidak muncul lagi
 * Dibaca: '' (belum), waktu baca, atau RINGKAS (dicatat diam-diam saat pemasangan pertama; hanya untuk mencegah notif ganda).
 */
var Notif = (function () {
  var buf = null;
  var HARI_SIMPAN = 120;

  function muat() {
    if (!buf) {
      buf = { rows: Repo.semua('Notifikasi').map(bersih_), baru: [], ubah: {}, idx: {} };
      buf.rows.forEach(function (r) { var k = r.Kunci + '\n' + r.Untuk; (buf.idx[k] = buf.idx[k] || []).push(r); });   // v5.16.1: dicari lewat indeks, bukan menyisir semua notif tiap kali
    }
    return buf;
  }
  function terbuka(r) { return !r.Selesai; }
  function terblokir(r) { return !r.Selesai || /^PUTUS/.test(r.Selesai); }

  /** Penerima aktif yang alias PIC-nya = pic. */
  function pic(p) {
    p = String(p || '').trim().toUpperCase(); if (!p) return [];
    return Repo.semua('Users').filter(function (u) { return Domain.bool(u.Aktif) && String(u.AliasPIC || '').trim().toUpperCase() === p; }).map(function (u) { return u.Username; });
  }
  /** Penerima aktif yang punya izin tertentu (role atau izin tambahan). */
  function izin(iz) {
    var peta = Domain.petaRole(Repo.semua('Ref_Role'));
    return Repo.semua('Users').filter(function (u) { return Domain.bool(u.Aktif) && Domain.izinUser(u, peta).indexOf(iz) >= 0; }).map(function (u) { return u.Username; });
  }
  function admin() { return izin('target.kelola'); }
  function gabung() { var o = []; [].slice.call(arguments).forEach(function (l) { (l || []).forEach(function (u) { if (u && o.indexOf(u) < 0) o.push(u); }); }); return o; }

  /** v5.16.1: nomor notif dipesan per 50 (dulu satu kali tulis properti per notif). Nomor yang tidak terpakai dilewati. */
  var stok = null;
  function idBaru() { if (!stok || stok.a > stok.b) { var f = Repo.nomorBaru('NOTIF', 50); stok = { a: f, b: f + 49 }; } return 'N' + stok.a++; }

  /**
   * o: { jenis, kunci, untuk: [username], judul, pesan, kid, tid, data, diam (Dibaca=RINGKAS), perbarui (kejadian sama: perbarui pesan),
   *      saatBaru(username) (v5.4.0: dipanggil untuk tiap penerima yang dapat baris baru) }
   * Mengembalikan jumlah baris baru.
   */
  function kirim(o) {
    var b = muat(), now = Repo.sekarang(), n = 0;
    (o.untuk || []).forEach(function (u) {
      var ik = o.kunci + '\n' + u, ada = (b.idx[ik] || []).filter(terblokir)[0];
      if (ada) {
        if (o.perbarui && terbuka(ada) && (ada.Pesan !== o.pesan)) { ada.Pesan = o.pesan; ada.Data = JSON.stringify(o.data || {}); ada.Waktu = now; if (ada.Dibaca !== 'RINGKAS') ada.Dibaca = ''; b.ubah[ada.NotifID] = ada; }
        return;
      }
      var r = { NotifID: idBaru(), Untuk: u, Jenis: o.jenis, Kunci: o.kunci, Judul: String(o.judul || '').slice(0, 200), Pesan: String(o.pesan || '').slice(0, 1000),
                KontrakID: o.kid || '', TargetID: o.tid || '', Data: JSON.stringify(o.data || {}), Dibaca: o.diam ? 'RINGKAS' : '', Waktu: now, Selesai: '', SelesaiOleh: '' };
      b.rows.push(r); b.baru.push(r); (b.idx[ik] = b.idx[ik] || []).push(r); n++;
      if (o.saatBaru) o.saatBaru(u);
    });
    return n;
  }
  /** Tandai selesai semua notif terbuka yang cocok. */
  function selesai(cocok, alasan, oleh) {
    var b = muat(), n = 0;
    b.rows.forEach(function (r) { if (terbuka(r) && cocok(r)) { r.Selesai = alasan || 'OTOMATIS'; r.SelesaiOleh = oleh || 'sistem'; if (!r._baru) b.ubah[r.NotifID] = r; n++; } });
    return n;
  }
  /** Kontrak CLOSE: semua notif terbukanya hilang dari lonceng, kecuali "Kembali ke FF" (kontrak justru sedang CLOSE). */
  function tutupKontrak(kid) { return selesai(function (r) { return r.KontrakID === kid && r.Jenis !== 'KEMBALI_FF'; }, 'AUTO_CLOSE'); }
  function semua() { return muat().rows; }

  /** Tulis perubahan ke database. Panggil di dalam Repo.kunci. */
  function simpan() {
    if (!buf) return;
    var b = buf, ids = Object.keys(b.ubah).filter(function (id) { return b.baru.indexOf(b.ubah[id]) < 0; });
    if (!b.baru.length && !ids.length) { buf = null; return; }
    var batas = new Date(Date.now() - HARI_SIMPAN * 864e5), batasStr = Utilities.formatDate(batas, APP.TZ, 'yyyy-MM-dd HH:mm:ss');
    var lama = b.rows.filter(function (r) { return r.Selesai && r.Waktu < batasStr; }).length;
    if (ids.length > 30 || lama > 200) {
      Repo.gantiSemua('Notifikasi', b.rows.filter(function (r) { return !(r.Selesai && r.Waktu < batasStr); }));
    } else {
      ids.forEach(function (id) { var r = b.ubah[id]; Repo.ubah('Notifikasi', id, { Pesan: r.Pesan, Data: r.Data, Waktu: r.Waktu, Dibaca: r.Dibaca, Selesai: r.Selesai, SelesaiOleh: r.SelesaiOleh }); });
      Repo.tambahBanyak('Notifikasi', b.baru);
    }
    PropertiesService.getScriptProperties().setProperty('NOTIF_ADA', '1');
    PropertiesService.getScriptProperties().setProperty('NOTIF_SEQ', String(Number(PropertiesService.getScriptProperties().getProperty('NOTIF_SEQ') || 0) + 1));
    buf = null;
  }
  function seq() { return Number(PropertiesService.getScriptProperties().getProperty('NOTIF_SEQ') || 0); }
  function lupakan() { buf = null; }

  return { kirim: kirim, selesai: selesai, tutupKontrak: tutupKontrak, simpan: simpan, semua: semua, seq: seq, lupakan: lupakan, pic: pic, izin: izin, admin: admin, gabung: gabung };
})();

/** Notif untuk browser: milik user, belum selesai, 30 hari terakhir, terbaru dulu. */
function notifSaya_(u) {
  // murah: belum pernah ada notif → tanpa baca sheet; selain itu hasil per user di-cache sampai ada notif baru/berubah (NOTIF_SEQ)
  var sq = Notif.seq(), ck = 'notif:' + u;
  if (!PropertiesService.getScriptProperties().getProperty('NOTIF_ADA')) return { list: [], baru: 0, seq: sq };
  var c = Repo.cacheGet(ck); if (c && c.seq === sq) return c;
  var hasil = notifSaya2_(u); hasil.seq = sq; Repo.cachePut(ck, hasil, 21600); return hasil;
}
function notifSaya2_(u) {
  var batas = Utilities.formatDate(new Date(Date.now() - 30 * 864e5), APP.TZ, 'yyyy-MM-dd HH:mm:ss');
  var rows = Repo.semua('Notifikasi').filter(function (r) { return r.Untuk === u && !r.Selesai && r.Dibaca !== 'RINGKAS' && r.Waktu >= batas; })
    .sort(function (a, b) { return a.Waktu < b.Waktu ? 1 : a.Waktu > b.Waktu ? -1 : 0; }).slice(0, 100)
    .map(function (r) { var o = bersih_(r); try { o.Data = JSON.parse(r.Data || '{}'); } catch (e) { o.Data = {}; } return o; });
  return { list: rows, baru: rows.filter(function (r) { return !r.Dibaca; }).length, seq: Notif.seq() };
}
AKSI['notif.list'] = { fn: function (ctx) { return notifSaya_(ctx.user.Username); } };
AKSI['notif.baca'] = { ubah: true, fn: function (ctx) {
  var p = ctx.payload, ids = p.semua ? null : [].concat(p.ids || p.id || []), me = ctx.user.Username, now = Repo.sekarang(), kena = [];
  Repo.semua('Notifikasi').forEach(function (r) { if (r.Untuk === me && !r.Dibaca && !r.Selesai && (!ids || ids.indexOf(r.NotifID) >= 0)) kena.push(r); });
  if (kena.length > 20) { var all = Repo.semua('Notifikasi').map(bersih_), set = {}; kena.forEach(function (r) { set[r.NotifID] = 1; }); all.forEach(function (r) { if (set[r.NotifID]) r.Dibaca = now; }); Repo.gantiSemua('Notifikasi', all); }
  else kena.forEach(function (r) { Repo.ubah('Notifikasi', r.NotifID, { Dibaca: now }); });
  if (kena.length) PropertiesService.getScriptProperties().setProperty('NOTIF_SEQ', String(Notif.seq() + 1));
  return notifSaya_(me);
} };
/**
 * Keputusan dari notif / tab Sheet unit. pilih:
 *   SALIN | TIDAK (data kontrak berubah di sheet; SALIN dicatat setelah browser menyimpan nilai ke SKM),
 *   TETAP_CLOSE (kontrak CLOSE ditandai FF lagi), IKUTI | TETAP_FF (kontrak dipindah ke unit lain di sheet).
 * Semua penerima notif yang sama ikut selesai. Keterangan wajib untuk TETAP_CLOSE? tidak; IKUTI: wajib (dicatat di Log).
 */
AKSI['notif.putus'] = { izin: 'kontrak.update', ubah: true, fn: function (ctx) {
  var p = ctx.payload, pilih = String(p.pilih || ''), catatan = String(p.catatan || '').trim();
  var n0 = Repo.cari('Notifikasi', String(p.id || '')); wajib_(n0, 'Notifikasi tidak ditemukan.', 'TIDAK_ADA');
  var boleh = { DATA_BERUBAH: ['SALIN', 'TIDAK'], KEMBALI_FF: ['TETAP_CLOSE', 'BUKA'], PINDAH_UIC: ['IKUTI', 'TETAP_FF'], NOMOR_SHEET: ['GRUP', 'ADENDUM', 'ABAIKAN'] }[n0.Jenis] || [];
  wajib_(boleh.indexOf(pilih) >= 0, 'Pilihan tidak sesuai untuk notifikasi ini.');
  if (pilih === 'IKUTI') wajib_(catatan, 'Keterangan wajib diisi.');
  var data = {}; try { data = JSON.parse(n0.Data || '{}'); } catch (e) { data = {}; }
  if (pilih === 'TETAP_FF' && data.field && data.tab) {
    // sel kolom yang diisi SKM: jejak dihapus → Update berikutnya menulis lagi nilai SKM (SO-FF)
    var js = Repo.semua('JejakSel').map(bersih_), sisa = js.filter(function (j) { return !(j.TargetID === n0.TargetID && j.Tab === data.tab && j.KontrakID === (data.asal || n0.KontrakID) && j.Field === data.field); });
    if (sisa.length !== js.length) Repo.gantiSemua('JejakSel', sisa);
  }
  Notif.selesai(function (r) { return r.Kunci === n0.Kunci; }, 'PUTUS:' + pilih, ctx.user.Username);
  Notif.simpan();
  catat_(ctx, 'PUTUS_NOTIF', 'Kontrak', n0.KontrakID || n0.TargetID, n0.Jenis + ' → ' + pilih + (catatan ? ' · ' + catatan : '') + ' · ' + n0.Pesan.slice(0, 200));
  return notifSaya_(ctx.user.Username);
} };
