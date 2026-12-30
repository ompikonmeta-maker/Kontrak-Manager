/**
 * v5.16.0 · Draft wizard Tambah / Ubah target sheet unit.
 * Disimpan per akun di Script Properties (isinya memuat kode rahasia): tidak pernah masuk database maupun Log.
 * Satu draft untuk Tambah target ("BARU") + satu untuk tiap target yang sedang diubah. Terhapus sendiri 30 hari sejak terakhir diubah / dilanjutkan.
 */
var DRAF_HARI_ = 30, DRAF_MAKS_ = 8900;   // batas Google: 9 KB per nilai
function awalanDraf_(user) { return 'DRAF_' + user + '|'; }
function kunciDraf_(user, id) { return awalanDraf_(user) + (id || 'BARU'); }
function bacaDraf_(teks) { try { var x = JSON.parse(teks || 'null'); return x && x.d && typeof x.d === 'object' ? x : null; } catch (e) { return null; } }
/** Sisa hari sebelum terhapus sendiri; 0 atau kurang = kedaluwarsa. */
function sisaDraf_(x) { return Math.ceil(DRAF_HARI_ - (Date.now() - Number(x.p || 0)) / 864e5); }
/** Untuk kartu di halaman Sheet unit: tanpa kode rahasia dan tanpa isian lain. */
function ringkasDraf_(id, x) { return { id: id === 'BARU' ? '' : id, nama: String((x.d.t || {}).Nama || ''), step: Number(x.d.step) || 1, ubah: (Array.isArray(x.d.ubah) ? x.d.ubah : []).slice(0, 12).map(function (s) { return String(s).slice(0, 60); }), waktu: x.w || '', sisa: sisaDraf_(x) }; }
function drafSaya_(user) {
  var awal = awalanDraf_(user), p = PropertiesService.getScriptProperties().getProperties(), out = [];
  Object.keys(p).forEach(function (k) {
    if (k.indexOf(awal) !== 0) return;
    var x = bacaDraf_(p[k]); if (x && sisaDraf_(x) > 0) out.push(ringkasDraf_(k.slice(awal.length), x));
  });
  return out.sort(function (a, b) { return !a.id ? -1 : !b.id ? 1 : a.waktu < b.waktu ? 1 : -1; });
}
function hapusDraf_(user, id) { PropertiesService.getScriptProperties().deleteProperty(kunciDraf_(user, id)); }
/** Sekali sehari (bersama pemeriksaan pagi): draft kedaluwarsa dan draft akun yang sudah dihapus dibuang. */
function bersihkanDraf_() {
  var props = PropertiesService.getScriptProperties(), p = props.getProperties(), n = 0;
  Object.keys(p).forEach(function (k) {
    if (k.indexOf('DRAF_') !== 0) return;
    var x = bacaDraf_(p[k]), user = k.slice(5, k.lastIndexOf('|'));
    if (!x || sisaDraf_(x) <= 0 || !Repo.cari('Users', user)) { props.deleteProperty(k); n++; }
  });
  return n;
}
/** Sidik pengaturan target: berubah hanya bila pengaturannya diubah orang, bukan karena sinkron berjalan (kolom Version ikut naik di setiap Cek). */
function sidikTarget_(t) {
  var isi = ['Nama', 'WebAppUrl', 'ModeTab', 'TabNama', 'CaraTerbaru', 'BarisHeader', 'AliasHeaderKunci', 'FilterJudul', 'FilterTeks', 'FormatTanggal'].map(function (k) { return String(t[k] || ''); });
  var kol = Repo.semua('TargetKolom').filter(function (k) { return k.TargetID === t.TargetID; }).map(function (k) { return [k.Field, k.Arah, k.JudulHeader, k.AliasHeader || '', Domain.bool(k.Terjemah)].join('|'); }).sort();
  var nil = Repo.semua('TargetNilai').filter(function (k) { return k.TargetID === t.TargetID; }).map(function (k) { return [k.Field, k.NilaiSKM, k.NilaiSheet].join('|'); }).sort();
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify([isi, kol, nil]), Utilities.Charset.UTF_8)).slice(0, 24);
}

AKSI['draf.simpan'] = { izin: 'target.kelola', fn: function (ctx) {
  var id = String(ctx.payload.id || ''), d = ctx.payload.d;
  wajib_(d && typeof d === 'object' && Number(d.step) >= 1 && Number(d.step) <= 5, 'Isi draft tidak dikenal.');
  wajib_(!id || Repo.cari('Target', id), 'Target tidak ditemukan.', 'TIDAK_ADA');
  var x = { w: Repo.sekarang(), p: Date.now(), d: d }, teks = JSON.stringify(x);
  wajib_(encodeURIComponent(teks).replace(/%../g, 'x').length <= DRAF_MAKS_, 'Isian terlalu panjang untuk disimpan sebagai draft.', 'DRAF_BESAR');
  PropertiesService.getScriptProperties().setProperty(kunciDraf_(ctx.user.Username, id), teks);
  return { draf: ringkasDraf_(id || 'BARU', x) };
} };
/** Isi lengkap satu draft (hanya milik akun ini). Membukanya memperpanjang 30 hari lagi. */
AKSI['draf.buka'] = { izin: 'target.kelola', fn: function (ctx) {
  var id = String(ctx.payload.id || ''), props = PropertiesService.getScriptProperties(), k = kunciDraf_(ctx.user.Username, id), x = bacaDraf_(props.getProperty(k));
  wajib_(x && sisaDraf_(x) > 0, 'Draft ini sudah tidak ada.', 'TIDAK_ADA');
  x.p = Date.now(); props.setProperty(k, JSON.stringify(x));
  return { d: x.d, draf: ringkasDraf_(id || 'BARU', x) };
} };
AKSI['draf.buang'] = { izin: 'target.kelola', fn: function (ctx) { hapusDraf_(ctx.user.Username, String(ctx.payload.id || '')); return { draf: drafSaya_(ctx.user.Username) }; } };
/** Siapa yang terakhir mengubah pengaturan target ini (dari Log bulan ini + bulan lalu). */
AKSI['target.pengubah'] = { izin: 'target.kelola', fn: function (ctx) {
  var id = String(ctx.payload.id || ''), ym = Repo.sekarang().slice(0, 7), y = +ym.slice(0, 4), m = +ym.slice(5, 7), lalu = m === 1 ? (y - 1) + '-12' : y + '-' + ('0' + (m - 1)).slice(-2), hit = null;
  [lalu, ym].forEach(function (b) { Repo.logBulan(b).forEach(function (l) { if (l.Aksi === 'UBAH_TARGET' && l.EntitasID === id && l.Hasil !== 'DITOLAK') hit = l; }); });
  return hit ? { oleh: hit.Username, waktu: String(hit.Timestamp) } : { oleh: '', waktu: '' };
} };
