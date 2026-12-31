/**
 * F4a · Sinkron ke sheet unit lewat script penerima (§8): target, wizard, Cek saja, Update ke GSheet, jejak sel, riwayat push.
 * Pemanggilan ke sheet unit dilakukan DI LUAR kunci global supaya simpan kontrak tim tidak tertahan; kunci hanya saat mencatat hasil.
 */
var KOL_PUSH_ = ['Waktu', 'Oleh', 'Jenis', 'TargetID', 'Tab', 'Baris', 'KontrakID', 'NoKontrak', 'Field', 'NilaiLama', 'NilaiBaru', 'Pelaku', 'WaktuKejadian'];
var KOL_SINKRON_ = ['Waktu', 'Oleh', 'Jenis', 'TargetID', 'Tab', 'BarisCocok', 'SelDitulis', 'Gagal', 'Alarm', 'Detail'];

function rahasia_(id) { return PropertiesService.getScriptProperties().getProperty('RAHASIA_' + id) || ''; }
function cekUrl_(url) {
  url = String(url || '').trim();
  wajib_(/^https:\/\/script\.google\.com\/(a\/[^\/]+\/)?macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url), 'Web App URL harus berbentuk https://script.google.com/macros/s/…/exec (salin dari Deploy › Manage deployments di sheet unit).');
  return url;
}
/** Panggil script penerima. Galat yang dimengerti pengguna bila URL/akses/kode salah. */
var WAKTU_ = { t0: 0, sheet: [] };   // catatan waktu satu aksi (Cek/Update/Tes): total & tiap panggilan ke sheet unit
function mulaiWaktu_() { WAKTU_ = { t0: Date.now(), sheet: [], skm: [] }; }
/** Catat lama satu langkah di SKM sejak t0 (rincian "di SKM" pada hasil Cek/Update). */
function tandaWaktu_(nama, t0) { if (WAKTU_.skm) WAKTU_.skm.push({ nama: nama, ms: Date.now() - t0 }); return Date.now(); }
function ringkasWaktu_() { var tot = WAKTU_.t0 ? Date.now() - WAKTU_.t0 : 0, sh = WAKTU_.sheet.reduce(function (a, x) { return a + x.ms; }, 0); return { total: tot, sheet: WAKTU_.sheet.slice(), skm: Math.max(0, tot - sh), skmLangkah: (WAKTU_.skm || []).slice(), penerima: WAKTU_.penerima || null }; }
/** Isi jawaban yang bukan JSON (halaman galat Google), dipendekkan untuk pesan. */
function cuplik_(teks) {
  var t = String(teks || ''), m = t.match(/<title>([^<]*)<\/title>/i), isi = t.replace(/<head[\s\S]*?<\/head>|<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  return ((m && m[1].trim() ? m[1].trim() + ' — ' : '') + isi).slice(0, 220);
}
function panggilPenerima_(url, secret, aksi, data) {
  var body = { secret: secret, aksi: aksi }; for (var k in (data || {})) body[k] = data[k];
  var opsi = { method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true, followRedirects: true,
    // token akun SKM: perlu bila web app sheet unit diset "Siapa saja yang memiliki Akun Google"; tidak berpengaruh bila "Siapa saja"
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } };
  var res, code, teks, j = null, coba = 0, t0;
  // jawaban bukan JSON / HTTP 5xx biasanya gangguan sesaat di Google: coba sekali lagi (aman juga untuk "tulis": nilai sama & kunci dicek ulang)
  while (true) {
    coba++; t0 = Date.now();
    try { res = UrlFetchApp.fetch(url, opsi); }
    catch (e) { WAKTU_.sheet.push({ aksi: aksi, ms: Date.now() - t0, gagal: 1 }); throw Repo.galat('KONEKSI', 'Tidak bisa menghubungi script penerima: ' + e.message); }
    WAKTU_.sheet.push({ aksi: aksi, ms: Date.now() - t0 });
    code = res.getResponseCode(); teks = res.getContentText ? res.getContentText() : ''; j = null;
    if (code === 401 || code === 403) throw Repo.galat('KONEKSI', 'Web app sheet unit menolak akses (HTTP ' + code + '). Di sheet unit buka Deploy › Manage deployments › Edit, lalu pilih Who has access: "Anyone" / "Siapa saja" (bukan "Siapa saja yang memiliki Akun Google"), Version: New version › Deploy.');
    if (code === 200) { try { j = JSON.parse(teks); } catch (e) { j = null; } }
    if (j || coba >= 2 || (code !== 200 && code < 500)) break;
    Utilities.sleep(1500);
  }
  if (code !== 200) throw Repo.galat('KONEKSI', 'Script penerima menjawab HTTP ' + code + (coba > 1 ? ' (sudah dicoba 2×)' : '') + '. Cek URL dan deployment-nya. Isi jawaban: ' + cuplik_(teks));
  if (!j) throw Repo.galat('KONEKSI', 'Jawaban bukan dari script penerima SKM (sudah dicoba 2×). Isi jawaban: "' + cuplik_(teks) + '". Bila isinya pesan galat Google, buka project script penerima › Eksekusi untuk melihat penyebabnya. Pastikan juga URL berakhiran /exec dan akses web app "Siapa saja".');
  if (!j.ok) throw Repo.galat(j.kode === 'KODE_SALAH' || j.kode === 'BELUM_DIISI' ? 'KODE_RAHASIA' : (j.kode || 'PENERIMA'), j.pesan || 'Script penerima menolak permintaan.');
  return j;
}
function targetLengkap_(id) {
  var t = Repo.cari('Target', id); wajib_(t, 'Target tidak ditemukan.', 'TIDAK_ADA');
  return { t: bersih_(t), kolom: Repo.semua('TargetKolom').filter(function (k) { return k.TargetID === id; }).map(bersih_), secret: rahasia_(id) };
}
/** Kode rahasia tersimpan hanya boleh dipakai ke URL lain oleh yang boleh mengelola target (v5.20.0). */
function cekUrlLain_(ctx, id, url) {
  var t = id && Repo.cari('Target', id);
  if (t && String(url || '').trim() !== t.WebAppUrl) wajib_(ctx.izin.indexOf('target.kelola') >= 0, 'Mengganti Web App URL butuh izin mengelola target.', 'IZIN_DITOLAK');
}
/** Konfigurasi dari payload wizard (belum disimpan) atau dari DB. */
function konfig_(p, ctx) {
  if (p.id) {
    var c = targetLengkap_(p.id), kf = p.konfig;
    if (kf) {   // pratinjau dari wizard (belum disimpan): pakai pengaturan wizard, bukan yang tersimpan; tidak mengisi Antrian
      if (kf.kolom) c.kolom = kf.kolom;
      if (kf.nilai) c.nilai = kf.nilai;
      if (kf.target) { var t0 = c.t, kol0 = Repo.semua('TargetKolom').filter(function (k) { return k.TargetID === p.id; }); c.t = Object.assign({}, c.t); ['FilterJudul', 'FilterTeks', 'ModeTab', 'TabNama', 'CaraTerbaru', 'FormatTanggal', 'AliasHeaderKunci', 'BarisHeader', 'VersiScript'].forEach(function (k) { if (kf.target[k] !== undefined) c.t[k] = kf.target[k]; });
        // v5.20.0: Ubah target → dicek dengan URL, kode, tab, dan kolom baru; hasilnya sama dengan yang terjadi sesudah disimpan
        if (kf.target.WebAppUrl !== undefined) { cekUrlLain_(ctx, p.id, kf.target.WebAppUrl); c.t.WebAppUrl = cekUrl_(kf.target.WebAppUrl); }
        if (kf.rahasia) c.secret = String(kf.rahasia).trim();
        if (tabGanti_(t0, c.t)) c.t.TabTerakhirDipakai = '';
        c.kt = kolTulisBaru_(t0, kol0, c.t, c.kolom, 'BIAR'); c.kt.semuaLama = true; }
      c.pratinjau = true;
    }
    return c;
  }
  var k = p.konfig || {};
  wajib_(k.target, 'Konfigurasi target kosong.');
  if (!k.rahasia) cekUrlLain_(ctx, k.target.TargetID, k.target.WebAppUrl);
  return { t: k.target, kolom: k.kolom || [], nilai: k.nilai || [], secret: String(k.rahasia || (k.target.TargetID ? rahasia_(k.target.TargetID) : '')), baru: true };
}
function logBulan_(prefix, kolom, rows) {
  if (!rows.length) return;
  var ym = Repo.sekarang().slice(0, 7), kunci = 'LOG_' + ym.slice(0, 4);
  Repo.tambahKeFile(Repo.bukaFile(kunci, true), kunci, prefix + '-' + ym, kolom, rows.map(function (o) { return kolom.map(function (c) { return o[c] === undefined || o[c] === null ? '' : String(o[c]); }); }));
}
function bacaLogBulan_(prefix, kolom, ym) {
  var f = Repo.bukaFile('LOG_' + ym.slice(0, 4), false), sh = f && f.getSheetByName(prefix + '-' + ym);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, kolom.length).getValues().map(function (r) { var o = {}; kolom.forEach(function (c, i) { o[c] = String(r[i]); }); return o; });
}
function syncLogTerbaru_(n) {
  var ym = Repo.sekarang().slice(0, 7), rows = bacaLogBulan_('Sinkron', KOL_SINKRON_, ym);
  if (rows.length < n) { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); rows = bacaLogBulan_('Sinkron', KOL_SINKRON_, Utilities.formatDate(d, APP.TZ, 'yyyy-MM')).concat(rows); }
  return rows.slice(-n).reverse();
}
/** Indeks kontrak untuk pencocokan nomor: aktif (bundle), nomor lama, arsip tahunan, diarsipkan manual. */
function indeksSync_() {
  var semuaB = bundleSemua_(), byNorm = {}, out = {}, alias = Repo.semua('KontrakAlias'), milik = {};
  alias.forEach(function (a) { milik[a.AliasNorm] = a.KontrakID; });
  Object.keys(semuaB).forEach(function (kid) { var b = semuaB[kid], ada = byNorm[b.k.NoKontrakNorm]; if (!ada || (KD.jenisArsip(ada.k) === 'DOBEL' && KD.bool(ada.k.Arsip))) byNorm[b.k.NoKontrakNorm] = b; });   // nomor sama: yang digabung (Dobel) kalah
  Repo.semua('Indeks').forEach(function (r) { if (r.Lokasi && r.Lokasi !== 'AKTIF') out[r.NoKontrakNorm] = { status: 'ARSIP', kid: r.KontrakID }; });
  // F4b.2: diarsipkan "Selesai" / karena kendala → nilai akhirnya tetap ditulis sekali (lalu dilewati lewat jejak sel); Dobel/Batal → dilewati
  var dasar = function (b) { return !KD.bool(b.k.Arsip) ? { status: 'AKTIF', bundle: b } : KD.arsipTulis(b.k) ? { status: 'AKTIF', bundle: b, arsip: true, pindah: KD.jenisArsip(b.k) === 'PINDAH' } : { status: 'DIARSIPKAN', kid: b.k.KontrakID, dobel: KD.jenisArsip(b.k) === 'DOBEL' }; };
  // v5.22.0 · Ganti kontrak: baris nomor awal terus diisi, mengikuti kontrak penggantinya (tahap, kendala, UIC, BAST)
  var stArsip = function (b) {
    if (!KD.t(b.k.PenggantiID) || !KD.bool(b.k.Arsip)) return dasar(b);
    var r = b, lihat = {};
    while (r && KD.t(r.k.PenggantiID) && KD.bool(r.k.Arsip) && !lihat[r.k.KontrakID]) {
      lihat[r.k.KontrakID] = 1; r = semuaB[r.k.PenggantiID];
      if (r && KD.bool(r.k.Arsip) && KD.jenisArsip(r.k) === 'DOBEL') r = semuaB[milik[r.k.NoKontrakNorm]];   // pengganti digabung ke kontrak lain
    }
    var x = r && !lihat[r.k.KontrakID] ? dasar(r) : null;
    if (!x || x.status !== 'AKTIF') return { status: 'DIARSIPKAN', kid: b.k.KontrakID };   // pengganti sudah pindah ke arsip tahunan (nilai akhirnya sudah tertulis) / dibatalkan
    var k = {}, c; for (c in b.k) k[c] = b.k[c];
    ['TahapKontrak', 'StatusKontrak', 'KendalaDetil', 'UIC', 'PIC', 'PerluVerifikasi', 'Arsip', 'JenisArsip'].forEach(function (f) { k[f] = r.k[f]; });
    k.KendalaUmum = SKD.siNomor('GANTI', r);
    x.bundle = { k: k, bast: r.bast, kend: r.kend, order: b.order, alias: b.alias, riwayatKid: r.k.KontrakID }; x.ganti = r.k.KontrakID; x.gantiNo = r.k.NoKontrak;
    return x;
  };
  Object.keys(byNorm).forEach(function (nk) { out[nk] = stArsip(byNorm[nk]); });
  alias.forEach(function (a) {
    if (out[a.AliasNorm] && !out[a.AliasNorm].dobel) return;   // v4.7.0: nomor kontrak dobel yang sudah digabung → dikenali sebagai kontrak tujuan
    var b = semuaB[a.KontrakID];
    if (b) { out[a.AliasNorm] = stArsip(b); if (a.Sumber === 'ADENDUM' && !out[a.AliasNorm].ganti) out[a.AliasNorm].adendum = true; }   // v5.10.0: nomor sebelum adendum
  });
  return out;
}
function jejakTarget_(id, tab) {
  var m = {};
  Repo.semua('JejakSel').forEach(function (j) { if (j.TargetID === id && j.Tab === tab) m[j.NoKontrakNorm + '|' + j.Field] = j.NilaiDitulis; });
  return m;
}

/**
 * v5.19.1: jejak sel hanya berlaku untuk kolom tempat nilai itu ditulis. Kolom terakhir yang ditulis per field disimpan di Script Properties
 * KOLTULIS_<id> = {tab, k: {field: [judul dinormalkan, posisi, judul]}, isi, bersih}.
 * v5.20.0: isi & bersih = pilihan di Ubah target yang menunggu Update berikutnya. isi 'TIMPA' / 'BIAR' = isi orang lain di kolom/tab tujuan baru;
 * bersih {field: judul} = kolom lama yang tulisan SKM-nya dikosongkan.
 * Hasil: {baru: {field}} = kolom tujuan sudah diganti (jejak lama tidak dipakai), {ragu: {field}} = belum tercatat, atau hanya judulnya / hanya posisinya yang berubah
 * (sel kosong dianggap belum pernah ditulis; yang berisi teks lain tetap tidak ditimpa).
 */
function kolTulis_(id) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('KOLTULIS_' + id) || '{}') || {}; } catch (e) { return {}; } }
function tabGanti_(lama, baru) { return lama.ModeTab !== baru.ModeTab || lama.TabNama !== String(baru.TabNama || '').trim(); }
/** Catatan kolom sesudah pengaturan `lama` diganti `baru` (belum disimpan). isi: pilihan pengguna, '' = tidak dipilih. */
function kolTulisBaru_(lama, kolLama, baru, kolBaru, isi) {
  var x = kolTulis_(lama.TargetID), tab = tabGanti_(lama, baru), pernah = !!lama.TabTerakhirDipakai, ganti = false, pakai = {}, jBaru = {}, bersih = {};
  if (pernah && x.tab !== lama.TabTerakhirDipakai) x = { tab: lama.TabTerakhirDipakai, k: {} };
  x.k = x.k || {};
  kolBaru.forEach(function (k) { var j = SKD.normHeader(k.JudulHeader); pakai[j] = 1; if (k.Arah === 'TULIS') jBaru[k.Field] = j; });
  if (String(baru.FilterJudul || '').trim()) pakai[SKD.normHeader(baru.FilterJudul)] = 1;
  kolLama.forEach(function (k) {
    if (k.Arah !== 'TULIS' || k.Field === 'TGL_UPDATE') return;
    var j = SKD.normHeader(k.JudulHeader), d = x.k[k.Field];
    if (d && d[0] === j && !d[2]) d[2] = k.JudulHeader;
    if (!jBaru[k.Field] || jBaru[k.Field] === j) return;
    ganti = true; if (!d && pernah) x.k[k.Field] = [j, 0, k.JudulHeader];   // belum tercatat (sebelum v5.19.1): kolom lama = yang tersimpan
  });
  if (!tab && pernah) Object.keys(x.k).forEach(function (f) { var d = x.k[f]; if (jBaru[f] && d[0] !== jBaru[f] && !pakai[d[0]]) bersih[f] = d[2] || d[0]; });
  x.ganti = (ganti || (tab && pernah)); x.bisaBersih = bersih;
  if (isi && (x.ganti || x.isi)) x.isi = isi; else if (x.ganti) delete x.isi;
  return x;
}
function kolomJejak_(id, tab, kolom, pos, kt) {
  var x = kt || kolTulis_(id), out = { baru: {}, ragu: {}, kini: {}, kt: x }, k0 = x.tab === tab && x.k || {}; out.dulu = k0;
  kolom.forEach(function (k) {
    if (k.Arah !== 'TULIS' || k.Field === 'TGL_UPDATE') return;
    var kini = out.kini[k.Field] = [SKD.normHeader(k.JudulHeader), pos[k.Field], k.JudulHeader], d = k0[k.Field];
    if (!d) out.ragu[k.Field] = 1;
    else if (d[0] !== kini[0] || d[1] !== kini[1]) out[d[0] !== kini[0] && d[1] !== kini[1] ? 'baru' : 'ragu'][k.Field] = 1;
  });
  return out;
}

/** Filter baris (F4a.1): hanya baris yang kolom FilterJudul berisi salah satu teks (mis. "FF"). */
function filterTarget_(t) {
  var j = String(t.FilterJudul || '').trim();
  return j ? { judul: j, teks: String(t.FilterTeks || 'FF').split(',').map(function (x) { return x.trim(); }).filter(Boolean) } : null;
}
/** Terjemahan nilai per field (F4a.1): { field: { nilaiSKM: nilaiSheet } } untuk kolom yang Terjemah = TRUE. */
function terjemahTarget_(c) {
  var on = {}; c.kolom.forEach(function (k) { if (k.Arah === 'TULIS' && Domain.bool(k.Terjemah)) on[k.Field] = {}; });
  var src = c.nilai || Repo.semua('TargetNilai').filter(function (x) { return x.TargetID === c.t.TargetID; });
  src.forEach(function (x) { if (on[x.Field] && String(x.NilaiSheet || '').trim()) on[x.Field][x.NilaiSKM] = String(x.NilaiSheet).trim(); });
  return on;
}
/** Script penerima v1: info → baca judul → baca kolom (3 panggilan); filter dikerjakan di SKM. */
function bacaV1_(c, tab, filter) {
  var t = c.t, h = panggilPenerima_(t.WebAppUrl, c.secret, 'baca', { tab: tab, header: 15 }), out = { err: [], warn: [], pos: {}, rows: [], luar: [] };
  var kunci = c.kolom.filter(function (k) { return k.Arah === 'KUNCI'; })[0];
  out.hdrRow = SKD.cariBarisHeader(h.header, kunci.JudulHeader, String(kunci.AliasHeader || t.AliasHeaderKunci || '').split(','));
  if (!out.hdrRow) { out.err.push('Header "' + kunci.JudulHeader + '" tidak ditemukan (atau lebih dari sekali) di 15 baris teratas'); return out; }
  var kol = c.kolom.concat(filter ? [{ Field: '__FILTER', Arah: 'KUNCI', JudulHeader: filter.judul }] : []), pm = SKD.petakan(h.header[out.hdrRow - 1], kol);
  out.pos = pm.pos; out.err = pm.err; out.warn = pm.warn; out.header = h.header[out.hdrRow - 1];
  if (out.err.length) return out;
  var tulis = c.kolom.filter(function (k) { return k.Arah === 'TULIS'; }).map(function (k) { return k.Field; }), baca = c.kolom.filter(function (k) { return k.Arah === 'BACA' && pm.pos[k.Field]; }).map(function (k) { return k.Field; });
  var cols = [pm.pos.KUNCI].concat(tulis.concat(baca).map(function (f) { return pm.pos[f]; }), filter ? [pm.pos.__FILTER] : []);
  var d = panggilPenerima_(t.WebAppUrl, c.secret, 'baca', { tab: tab, dari: out.hdrRow + 1, kolom: cols, formula: tulis.map(function (f) { return pm.pos[f]; }) });
  var fset = {}; tulis.forEach(function (f) { (d.formula[pm.pos[f]] || []).forEach(function (r) { fset[r + ',' + f] = 1; }); });
  var teks = filter ? filter.teks.map(function (x) { return x.toUpperCase(); }) : [];
  (d.kolom[pm.pos.KUNCI] || []).forEach(function (v, i) {
    if (!String(v).trim()) return;
    var r = out.hdrRow + 1 + i, fv = filter ? String((d.kolom[pm.pos.__FILTER] || [])[i] || '') : '';
    if (filter && !teks.some(function (x) { return fv.toUpperCase().indexOf(x) >= 0; })) { out.luar.push({ r: r, kunci: v, fv: fv }); return; }
    var row = { r: r, kunci: v, v: {}, fm: [], fv: fv };
    tulis.concat(baca).forEach(function (f) { row.v[f] = (d.kolom[pm.pos[f]] || [])[i]; if (fset[r + ',' + f]) row.fm.push(f); });
    out.rows.push(row);
  });
  return out;
}
/** Script penerima v2: satu panggilan "ambil" (penerima mencari kolom lewat judul dan menyaring baris). */
function bacaV2_(c, tab, filter) {
  var kol = c.kolom.map(function (k) { return { f: k.Field, arah: k.Arah, judul: k.JudulHeader, alias: k.Field === 'KUNCI' ? String(k.AliasHeader || c.t.AliasHeaderKunci || '') : String(k.AliasHeader || '') }; });
  var a = panggilPenerima_(c.t.WebAppUrl, c.secret, 'ambil', { tab: tab, hdrRow: Number(c.t.BarisHeader) || 0, kolom: kol, filter: filter });
  if (a && a.ms) WAKTU_.penerima = a.ms;   // v4: rincian waktu di dalam script penerima
  return a;
}
/**
 * Inti Cek saja: pilih tab → cari kolom lewat judul → (saring baris milik FF) → rencana. Tidak menulis apa pun ke sheet unit.
 * Script penerima v2: 1 panggilan; v1: 3 panggilan.
 */
function jalankanCek_(c) {
  mulaiWaktu_();
  var t = c.t, v2 = Number(t.VersiScript || 0) >= 2, filter = filterTarget_(t), a = null, tabs, info;
  var kunci = c.kolom.filter(function (k) { return k.Arah === 'KUNCI'; })[0];
  wajib_(kunci, 'Target belum punya kolom kunci.');
  // v5.20.0: kolom tujuan lama ikut dibaca bila tulisan SKM di sana diminta dikosongkan (pratinjau: dihitung dulu)
  var kt = c.kt || kolTulis_(t.TargetID), lamaK = t.TabTerakhirDipakai ? (kt.semuaLama ? kt.bisaBersih : kt.bersih) || {} : {}, asli = c, pakai = {};
  c.kolom.forEach(function (k) { pakai[SKD.normHeader(k.JudulHeader)] = 1; }); if (filter) pakai[SKD.normHeader(filter.judul)] = 1;
  lamaK = Object.keys(lamaK).reduce(function (o, f) { if (!pakai[SKD.normHeader(lamaK[f])]) o[f] = lamaK[f]; return o; }, {});   // kolom lama yang kini dipakai lagi tidak pernah dikosongkan
  if (Object.keys(lamaK).length) c = Object.assign({}, c, { kolom: c.kolom.concat(Object.keys(lamaK).map(function (f) { return { Field: 'LAMA:' + f, Arah: 'BACA', JudulHeader: lamaK[f] }; })) });
  if (v2) {
    try { a = bacaV2_(c, t.ModeTab === 'FIXED' ? t.TabNama : (t.TabTerakhirDipakai || ''), filter); }
    catch (e) { if (e.kode !== 'AKSI') throw e; v2 = false; a = null; }   // script di sheet ternyata masih v1
  }
  if (v2) {
    tabs = a.tabs; info = { versi: Number(t.VersiScript), tabs: tabs, panggilan: 1 };
  } else {
    var i0 = panggilPenerima_(t.WebAppUrl, c.secret, 'info', {});
    tabs = i0.tabs.map(function (x) { return x.nama; }); info = { nama: i0.nama, versi: i0.versi, pencatat: i0.pencatat, tabs: tabs, panggilan: 3 };
  }
  var out = { target: t.TargetID || '', nama: t.Nama, info: info, alarm: [], tabBaru: '', filter: filter };
  var pilih = SKD.pilihTab(tabs, t), tab = pilih;
  if (!pilih) throw Repo.galat('TAB_TIDAK_ADA', t.ModeTab === 'TERBARU' ? 'Tidak ada tab yang cocok dengan pola "' + t.TabNama + '".' : 'Tab "' + t.TabNama + '" tidak ada di sheet unit.');
  if (t.ModeTab === 'TERBARU' && t.TabTerakhirDipakai && pilih !== t.TabTerakhirDipakai) {
    out.tabBaru = pilih;
    if (Domain.bool(Repo.config('KONFIRMASI_TAB_BARU', 'TRUE')) && tabs.indexOf(t.TabTerakhirDipakai) >= 0) {
      tab = t.TabTerakhirDipakai;
      out.alarm.push({ j: 'TAB_BERGANTI', txt: 'Tab baru "' + pilih + '" terdeteksi. Sampai dikonfirmasi (Pakai tab baru), target ini hanya Cek saja pada tab ' + tab + '.' });
    }
  }
  out.tab = tab; out.titikAwal = !t.TabTerakhirDipakai || tab !== t.TabTerakhirDipakai;
  if (v2) { if (a.tabTidakAda || a.tab !== tab) { a = bacaV2_(c, tab, filter); info.panggilan = 2; } }
  else a = bacaV1_(c, tab, filter);
  c = asli;
  out.hdrRow = a.hdrRow; out.warn = (a.warn || []).filter(function (w) { return !Object.keys(lamaK).some(function (f) { return String(w).indexOf('Header "' + lamaK[f] + '"') === 0; }); }); out.pos = {}; Object.keys(a.pos || {}).forEach(function (f) { if (f !== '__FILTER') out.pos[f] = a.pos[f]; });
  if (a.pos && a.pos.__FILTER) out.posFilter = a.pos.__FILTER;
  if ((a.err || []).length) { out.batal = true; out.alarm.push({ j: 'KOLOM_BERUBAH', txt: a.err.join('; ') + ' di tab ' + tab + '. Seluruh tab dilewati; SKM tidak menebak kolom. Perbaiki judul di sheet atau ubah pemetaan.' }); return out; }
  var tulis = c.kolom.filter(function (k) { return k.Arah === 'TULIS'; }).map(function (k) { return k.Field; });
  var bacaF = c.kolom.filter(function (k) { return k.Arah === 'BACA'; }).map(function (k) { return k.Field; });
  var baris = (a.rows || []).map(function (row) {
    var sel = {}, baca = {};
    tulis.forEach(function (f) { sel[f] = { v: (row.v || {})[f], formula: (row.fm || []).indexOf(f) >= 0 }; });
    bacaF.forEach(function (f) { if (row.v && row.v[f] !== undefined) baca[f] = String(row.v[f]); });
    var lm = null; Object.keys(lamaK).forEach(function (f) { var v = String((row.v || {})['LAMA:' + f] || '').trim(); if (v) (lm = lm || {})[f] = v; });
    return { r: row.r, kunci: row.kunci, sel: sel, baca: baca, fv: row.fv, lama: lm };
  });
  // v4.6.1: Nilai kontrak dari sheet = jumlah nilai semua baris milik FF dengan nomor yang sama (mis. 8 baris periode tagih × 3.348.000)
  var jml = {};
  baris.forEach(function (b) { if (b.baca.NILAI === undefined) return; var v = KD.bacaRupiah(b.baca.NILAI).v; if (v === null || v === undefined || v === '' || !isFinite(Number(v))) return;
    var nk0 = SKD.normKey(b.kunci), j = jml[nk0] = jml[nk0] || { n: 0, s: 0 }; j.n++; j.s += Number(v); });
  baris.forEach(function (b) { var j = jml[SKD.normKey(b.kunci)]; if (j && j.n > 1) { b.baca.NILAI = String(Math.round(j.s * 100) / 100); b.baca.__NILAI_BARIS = String(j.n); } });
  var tW = Date.now();
  var idx = indeksSync_(), jejak = out.titikAwal ? {} : jejakTarget_(t.TargetID, tab);
  if (out.titikAwal) baris.forEach(function (b) { var hit = idx[SKD.normKey(b.kunci)]; if (hit && hit.status === 'AKTIF') tulis.forEach(function (f) { if (f !== 'TGL_UPDATE' && !b.sel[f].formula) jejak[hit.bundle.k.NoKontrakNorm + '|' + f] = String(b.sel[f].v || '').trim(); }); });
  out.jejakAwal = out.titikAwal ? jejak : null;
  var jejakAsli = jejak, jmlBaris = {}, kj = out.kolomJejak = kolomJejak_(t.TargetID, tab, c.kolom, out.pos, kt);   // v5.19.1
  if (!out.titikAwal) {
    jejak = {}; Object.keys(jejakAsli).forEach(function (k) { if (!kj.baru[k.slice(k.indexOf('|') + 1)]) jejak[k] = jejakAsli[k]; });
    Repo.semua('JejakSel').forEach(function (j) { if (j.TargetID === t.TargetID && j.Tab === tab && j.Baris) jmlBaris[j.NoKontrakNorm + '|' + j.Field] = String(j.Baris).split(',').length; });
  }
  // v5.20.0: kolom tujuan diganti → isi orang lain di kolom baru dibiarkan kecuali dipilih Timpa; tab diganti → hanya bila dipilih Biarkan
  var biar = {}, jejakLama = jejakAsli;
  if (out.titikAwal) { if (kt.isi === 'BIAR') { tulis.forEach(function (f) { if (f !== 'TGL_UPDATE') biar[f] = 1; }); jejakLama = kt.tab ? jejakTarget_(t.TargetID, kt.tab) : {}; } }
  else if (kt.isi !== 'TIMPA') biar = kj.baru;
  var riwayat = tulis.some(function (f) { return f.indexOf('TGL_TAHAP:') === 0; }) ? Repo.semua('RiwayatTahap') : [];
  var ref = KD.siapkanRef(refRaw_());
  tW = tandaWaktu_('baca database', tW);
  out.rencana = SKD.rencana({ baris: baris, tulis: tulis, cari: function (nk) { return idx[nk] || null; }, jejak: jejak, jejakAsli: jejakAsli, kolomRagu: out.titikAwal ? {} : kj.ragu, jmlBaris: jmlBaris, biar: biar, jejakLama: jejakLama, ref: ref, riwayat: riwayat,
    fmtTgl: t.FormatTanggal || 'dd/MM/yyyy', hariIni: Repo.sekarang().slice(0, 10), terjemah: terjemahTarget_(c), luar: a.luar || [] });
  out.alarm = out.alarm.concat(out.rencana.alarm);
  tandaWaktu_('rencana', tW);
  out.tulis = tulis;
  // tulisan SKM di kolom lama: hanya sel yang isinya masih sama persis dengan yang terakhir ditulis SKM
  var nkKid = {}, barisB = {}; out.bersih = [];
  if (Object.keys(lamaK).length) {
    Object.keys(idx).forEach(function (nk) { var h = idx[nk]; if (h.bundle) nkKid[h.bundle.k.KontrakID] = h.bundle.k.NoKontrakNorm; });
    baris.forEach(function (b) { if (b.lama) barisB[b.r] = b.lama; });
    out.rencana.rows.forEach(function (x) {
      var lm = x.kid && barisB[x.r]; if (!lm) return;
      Object.keys(lm).forEach(function (f) { if (kj.baru[f] && out.pos['LAMA:' + f] && lm[f] === jejakAsli[nkKid[x.kid] + '|' + f]) out.bersih.push({ r: x.r, field: f, c: out.pos['LAMA:' + f], judul: lamaK[f], raw: x.raw, kid: x.kid, now: lm[f] }); });
    });
  }
  if (c.pratinjau && kt.semuaLama) {
    var nB = {}; out.bersih.forEach(function (x) { nB[x.field] = (nB[x.field] || 0) + 1; });
    var tunggu = kt.ganti ? {} : kolTulis_(t.TargetID);   // pilihan yang sudah disimpan tapi belum dijalankan Update
    out.ubah = { ganti: !!kt.ganti, isi: tunggu.isi || 'BIAR', kosongkan: !!tunggu.bersih, contoh: out.rencana.biar.slice(0, 3).map(function (x) { return { r: x.r, no: x.no, field: x.field, now: x.now, v: x.v }; }),
      bersih: Object.keys(nB).map(function (f) { return { field: f, judul: lamaK[f], huruf: SKD.huruf(out.pos['LAMA:' + f]), n: nB[f] }; }) };
  }
  // kontrak baru dari sheet (baris milik FF yang nomornya belum ada di SKM) → Antrian
  var perBaris = {}; baris.forEach(function (b) { perBaris[b.r] = b; });
  // nomor yang dulu sudah diabaikan di Antrian tidak dihitung lagi sebagai nomor baru (F4a.2)
  var statusAntrian = {}; Repo.semua('Antrian').forEach(function (a) { statusAntrian[a.NoKontrakNorm] = a.Status; });
  out.rencana.n.abai = 0;
  out.rencana.rows.forEach(function (x) { if (x.st === 'BARU' && statusAntrian[SKD.normKey(x.raw)] === 'DIABAIKAN') { x.st = 'ABAI'; out.rencana.n.baru--; out.rencana.n.abai++; } });
  var kolUic = c.kolom.filter(function (k) { return k.Field === 'UIC'; })[0];
  out.baru = out.rencana.rows.filter(function (x) { return x.st === 'BARU'; }).map(function (x) { var pb = perBaris[x.r];
    // v4.6.1: isi kolom UIC & kolom penanda FF di baris itu ikut disimpan (Antrian menampilkan "UIC di sheet")
    return { r: x.r, raw: x.raw, baca: pb.baca, uic: kolUic && pb.sel.UIC ? String(pb.sel.UIC.v || '') : undefined, uj: kolUic ? kolUic.JudulHeader : '', fv: pb.fv, fj: filter ? filter.judul : '' }; });
  // F4b.2: nomor baru yang "mirip" nomor kontrak yang sudah ada (sama bila titik, garis miring, strip, spasi diabaikan) → dikonfirmasi dulu, tidak disamakan otomatis
  if (out.baru.length) {
    var longgar = {}; Object.keys(idx).forEach(function (nk) { var h = idx[nk], lk = kunciLonggar_(nk); if (lk && !longgar[lk]) longgar[lk] = { nk: nk, kid: h.bundle ? h.bundle.k.KontrakID : h.kid, no: h.bundle ? h.bundle.k.NoKontrak : '' }; });
    out.baru.forEach(function (x) { var m = longgar[kunciLonggar_(SKD.normKey(x.raw))]; if (m) x.mirip = m; });
  }
  out.luar = a.luar || []; out.pratinjau = !!c.pratinjau;
  out.barisData = baris; out.idx = idx; out.jejakMap = jejakAsli; out.header = a.header || [];
  return out;
}
/** Simpan nomor baru ke Antrian sekali per nomor (§9); yang masih BARU diperbarui datanya. Dipanggil di dalam kunci. */
function kunciLonggar_(nk) { return String(nk || '').replace(/[^A-Z0-9]/g, ''); }
/** v5.16.1: dihitung dulu per NOMOR, lalu ditulis sekali. Dulu satu kali tulis per BARIS sheet (ribuan) sambil memegang kunci. */
function simpanAntrian_(id, tab, baru, hasil) {
  hasil = hasil || {}; hasil.mirip = 0;
  if (!baru || !baru.length) return 0;
  var now = Repo.sekarang(), ada = {}, n = 0, peta = {}, tambah = [], punya = Object.prototype.hasOwnProperty;
  Repo.semua('Antrian').forEach(function (a) { ada[a.NoKontrakNorm] = { a: a, st: a.Status }; });
  baru.forEach(function (x) {
    var dd = {}; Object.keys(x.baca || {}).forEach(function (k) { dd[k] = x.baca[k]; });
    if (x.uic !== undefined) { dd._uic = x.uic; dd._uj = x.uj; } if (x.fj) { dd._fv = String(x.fv || ''); dd._fj = x.fj; }
    var nk = SKD.normKey(x.raw), e = punya.call(ada, nk) ? ada[nk] : null, data = JSON.stringify(dd), m = x.mirip;
    if (!e) {
      var o = { TargetID: id, Tab: tab, Baris: String(x.r), NoKontrak: String(x.raw).trim(), NoKontrakNorm: nk, Data: data, Status: m ? 'MIRIP' : 'BARU',
        KontrakID: m ? m.kid : '', Catatan: m ? 'mirip dengan ' + (m.no || m.nk) : '', PertamaDilihat: now, TerakhirDilihat: now };
      tambah.push(o); ada[nk] = { o: o, st: o.Status }; if (m) hasil.mirip++; else n++;
      return;
    }
    if (e.st !== 'BARU' && e.st !== 'BUKAN_FF') return;
    var isi = { TargetID: id, Tab: tab, Baris: String(x.r), Data: data, TerakhirDilihat: now };   // nomor berulang: baris terakhir yang dipakai
    if (e.st === 'BUKAN_FF') { isi.Status = 'BARU'; isi.Catatan = 'dibuka lagi: kini di baris milik FF'; isi.DiprosesOleh = ''; isi.DiprosesPada = ''; e.st = 'BARU'; n++; }   // kini baris milik FF
    var tuju = e.o || (peta[e.a.AntrianID] = peta[e.a.AntrianID] || {}); for (var k in isi) tuju[k] = isi[k];
  });
  Repo.ubahBanyak('Antrian', peta);
  if (tambah.length) {
    var no = Repo.nomorBaru('ANTRIAN', tambah.length);
    tambah.forEach(function (o, i) { var x = String(no + i); while (x.length < 4) x = '0' + x; o.AntrianID = 'A-' + x; });
    Repo.tambahBanyak('Antrian', tambah);
  }
  return n;
}
/** Nomor di Antrian yang ternyata ada di baris milik unit lain (di luar filter FF) → ditutup otomatis, bukan tugas FF. */
function bersihkanAntrian_(luar, baru) {
  if (!luar || !luar.length) return 0;
  var peta = {}, now = Repo.sekarang(), n = 0, ff = {}, tutup = {};
  (baru || []).forEach(function (x) { ff[SKD.normKey(x.raw)] = 1; });   // nomor yang juga ada di baris milik FF tetap milik FF (tidak bolak-balik)
  luar.forEach(function (x) { var nk = SKD.normKey(x.kunci); if (!ff[nk]) peta[nk] = x; });
  Repo.semua('Antrian').forEach(function (a) {
    var x = a.Status === 'BARU' && peta[a.NoKontrakNorm]; if (!x) return;
    tutup[a.AntrianID] = { Status: 'BUKAN_FF', Catatan: 'Otomatis: di sheet baris ' + x.r + ' milik UIC "' + String(x.fv || '').trim() + '" (bukan FF)', DiprosesOleh: 'SISTEM', DiprosesPada: now }; n++;
  });
  Repo.ubahBanyak('Antrian', tutup);
  return n;
}
/** v5.16.0: jumlah NOMOR kontrak (satu nomor bisa tertulis di banyak baris sheet). */
function nomorBeda_(baru) { var u = {}; (baru || []).forEach(function (x) { u[SKD.normKey(x.raw)] = 1; }); return Object.keys(u).length; }
/** Ringkasan untuk browser (tanpa data internal). */
/**
 * v5.16.1: sheet bisa puluhan ribu baris → jawaban ke browser dijaga kecil. Sampai PADAT_MULAI_ baris: semua baris dikirim apa adanya.
 * Lebih dari itu: baris dengan isi & hasil persis sama digabung, paling banyak PADAT_MAKS_ per kelompok (sama dengan yang ditampilkan),
 * dan jumlah sebenarnya dikirim di `padat`. Yang ditulis ke sheet & Antrian tidak terpengaruh.
 */
var PADAT_MULAI_ = 500, PADAT_MAKS_ = 300, PADAT_POTONGAN_ = 200;
var URUT_ALARM_ = ['LUAR', 'FORMULA', 'MULTI', 'TANPA_ATURAN', 'TANPA_TERJEMAH'];
function kelompokSt_(st) { return st === 'BARU' ? 'baru' : URUT_ALARM_.indexOf(st) >= 0 ? 'alarm' : st === 'TULIS' ? 'tulis' : 'sama'; }
function salinKel_(x) { return { r: x.r, raw: x.raw, kid: x.kid || '', st: x.st, sel: x.sel, multi: x.multi || null, grup: x.grup || 0 }; }
/** Nomor-nomor baris (urut naik) → { nb: jumlah, rp: [[dari, sampai], …] }; paling banyak PADAT_POTONGAN_ potongan. */
function catatBaris_(rs, r) {
  rs.nb++; var z = rs.rp[rs.rp.length - 1];
  if (z && r === z[1] + 1) z[1] = r; else if (rs.rp.length < PADAT_POTONGAN_) rs.rp.push([r, r]); else rs.lebih = 1;
}
function padatkan_(list, kunci, maks) {
  var m = {}, out = [];
  list.forEach(function (x) {
    var k = '#' + kunci(x), e = m[k];
    if (!e) { e = m[k] = { x: x, rs: { nb: 0, rp: [] } }; out.push(e); }
    catatBaris_(e.rs, Number(x.r) || 0);
  });
  return { total: out.length, list: out.slice(0, maks) };
}
function padatRows_(rows) {
  var kel = { baru: [], alarm: [], tulis: [], sama: [] }, P = { baris: rows.length, kel: {}, st: {} }, out = [];
  var beda = function (xs) { var u = {}, n = 0; xs.forEach(function (x) { var k = '#' + SKD.normKey(x.raw); if (!u[k]) { u[k] = 1; n++; } }); return n; };
  rows.forEach(function (x) { kel[kelompokSt_(x.st)].push(x); });
  URUT_ALARM_.forEach(function (st) { var xs = kel.alarm.filter(function (x) { return x.st === st; }); if (xs.length) P.st[st] = beda(xs); });
  kel.alarm.sort(function (a, b) { return URUT_ALARM_.indexOf(a.st) - URUT_ALARM_.indexOf(b.st) || a.r - b.r; });
  var kon = {}; kel.tulis.forEach(function (x) { kon[x.kid || x.raw] = 1; });
  Object.keys(kel).forEach(function (k) {
    var g = padatkan_(kel[k], function (x) { return JSON.stringify([x.st, String(x.raw).trim(), x.kid || '', (x.sel || []).map(function (c) { return [c.act, c.now, c.next, c.asli, c.why]; })]); }, PADAT_MAKS_);
    P.kel[k] = { baris: kel[k].length, nomor: beda(kel[k]), gab: g.total };
    g.list.forEach(function (e) { var o = salinKel_(e.x); o.rs = e.rs; out.push(o); });
  });
  P.kel.tulis.kontrak = Object.keys(kon).length;
  return { rows: out, padat: P };
}
/** Alarm: yang menahan seluruh sheet selalu ikut; sisanya digabung bila isinya sama. */
function padatAlarm_(alarm) {
  if (alarm.length <= PADAT_MULAI_) return alarm;
  var besar = function (a) { return a.j === 'KOLOM_BERUBAH' || a.j === 'TAB_BERGANTI'; };
  return alarm.filter(besar).concat(padatkan_(alarm.filter(function (a) { return !besar(a); }), function (a) { return JSON.stringify([a.j, a.kid || '', a.txt]); }, PADAT_MAKS_)
    .list.map(function (e) { var o = {}; for (var k in e.x) o[k] = e.x[k]; o.rs = e.rs; return o; }));
}
function ringkasCek_(r) {
  var semua = r.rencana ? r.rencana.rows : [], pd = semua.length > PADAT_MULAI_ ? padatRows_(semua) : null, rows = pd ? pd.rows : semua.map(salinKel_);
  return { target: r.target, nama: r.nama, tab: r.tab, tabBaru: r.tabBaru, titikAwal: r.titikAwal, hdrRow: r.hdrRow, info: r.info, batal: !!r.batal, warn: r.warn || [],
           pos: r.pos || {}, huruf: Object.keys(r.pos || {}).reduce(function (o, f) { o[f] = SKD.huruf(r.pos[f]); return o; }, {}),
           alarm: padatAlarm_(r.alarm), nAlarm: r.alarm.length, n: r.rencana ? r.rencana.n : null, rows: rows, padat: pd ? pd.padat : null, tulis: r.tulis || [], filter: r.filter || null, hurufFilter: r.posFilter ? SKD.huruf(r.posFilter) : '',
           baru: nomorBeda_(r.baru), antrianBaru: r.antrianBaru || 0, antrianBersih: r.antrianBersih || 0, pratinjau: !!r.pratinjau, ubah: r.ubah || null, waktu: ringkasWaktu_() };
}
/** Nomor baris jadi teks "5,6,9". Batas satu sel Google Sheet 50.000 huruf → dipotong di 40.000. */
function teksNoBaris_(rs) { var s = rs.join(','); return s.length <= 40000 ? s : s.slice(0, s.lastIndexOf(',', 40000)); }
function catatHasil_(id, patch, logRow, cek, galat) {
  Repo.kunci(function () {
    if (id && cek && !cek.pratinjau && cek.header && cek.header.length) patch.DaftarJudul = JSON.stringify(cek.header.map(function (h) { return String(h).trim(); }).slice(0, 200));
    if (id) { patch.SeqCek = String(Repo.dataSeq()); if (logRow.Oleh === 'otomatis') patch.TerakhirOtomatis = Repo.sekarang(); Repo.ubah('Target', id, patch, logRow.Oleh); }
    if (id && cek && !cek.pratinjau) { var hs = {}; cek.antrianBaru = simpanAntrian_(id, cek.tab, cek.baru, hs); cek.miripBaru = hs.mirip; cek.antrianBersih = bersihkanAntrian_(cek.luar, cek.baru); }
    logBulan_('Sinkron', KOL_SINKRON_, [logRow]);
    if (id) { try { notifSinkron_(id, cek, galat); } catch (e) { console.error('Notif sinkron gagal: ' + (e.stack || e.message)); Notif.lupakan(); } }
  });
  Repo.feedTambah({ muatRef: true });
}
/**
 * v5.20.1: semua alarm disimpan (dulu 20 pertama saja, jadi sisanya tidak pernah tampil di Perlu Perhatian).
 * Dibatasi hanya oleh ukuran: ±60.000 huruf dibagi jumlah sheet, supaya tab Target tetap muat di cache (100 KB) dan di satu sel (50.000 huruf).
 * Yang tidak muat dicatat jumlahnya di butir terakhir {j: 'SISA', n}.
 */
function alarmSingkat_(a) {
  a = a || []; var maks = Math.max(10000, Math.min(30000, Math.floor(60000 / Math.max(1, Repo.semua('Target').length)))), pj = 60, out = [];
  for (var i = 0; i < a.length; i++) {
    var x = a[i], s = JSON.stringify({ j: x.j, r: x.r || '', kid: x.kid || '', txt: String(x.txt).slice(0, 300) });
    if (pj + s.length + 1 > maks) break;
    out.push(s); pj += s.length + 1;
  }
  if (out.length < a.length) out.push(JSON.stringify({ j: 'SISA', n: a.length - out.length }));
  return '[' + out.join(',') + ']';
}
function daftarTargetKlien_(lengkap) {
  var auto = null; try { auto = JSON.parse(PropertiesService.getScriptProperties().getProperty('AUTO_TERAKHIR') || 'null'); } catch (e) { auto = null; }
  return Repo.semua('Target').map(function (t) {
    var o = { TargetID: t.TargetID, Nama: t.Nama, ModeTab: t.ModeTab, TabNama: t.TabNama, Tab: t.TabTerakhirDipakai, TabBaru: t.TabBaru, Aktif: Domain.bool(t.Aktif),
              TerakhirCek: t.TerakhirCek, TerakhirUpdate: t.TerakhirUpdate, StatusTerakhir: t.StatusTerakhir, PesanTerakhir: t.PesanTerakhir, Otomatis: t.Otomatis || 'CEK', TerakhirOtomatis: t.TerakhirOtomatis, SpreadsheetID: t.SpreadsheetID || '', alarm: [] };   // v5.11.1: SpreadsheetID untuk tombol Buka sheet
    try { o.alarm = JSON.parse(t.AlarmTerakhir || '[]'); } catch (e) { o.alarm = []; }
    var ak = o.alarm[o.alarm.length - 1], sisa = ak && ak.j === 'SISA' ? Number(o.alarm.pop().n) || 0 : 0; o.nAlarm = o.alarm.length + sisa;   // v5.20.1: satu angka alarm untuk semua halaman
    // v5.2.1: putaran otomatis terakhir yang melihat sheet ini (LEWAT = tidak ada perubahan, jadi tidak dicek ulang)
    var a = auto && auto.waktu ? (auto.sheet || []).filter(function (s) { return s.id === t.TargetID; })[0] : null;
    if (a) { o.DilihatOtomatis = auto.waktu; o.HasilOtomatis = a.st; }
    if (lengkap) {
      Object.keys(t).forEach(function (k) { if (k !== '_row' && !(k in o)) o[k] = t[k]; });
      o.adaRahasia = !!rahasia_(t.TargetID); o.Sidik = sidikTarget_(t);
      o.kolom = Repo.semua('TargetKolom').filter(function (k) { return k.TargetID === t.TargetID; }).map(bersih_);
      o.nilai = Repo.semua('TargetNilai').filter(function (k) { return k.TargetID === t.TargetID; }).map(bersih_);
    }
    return o;
  });
}

AKSI['target.list'] = { izin: 'sinkron.jalankan', fn: function (ctx) {
  // F4a.3: ringkasan tulis hari ini per target (dari log Push bulan ini)
  var hariIni = Repo.sekarang().slice(0, 10), tulis = {};
  bacaLogBulan_('Push', KOL_PUSH_, hariIni.slice(0, 7)).forEach(function (x) {
    if (String(x.Waktu).slice(0, 10) !== hariIni) return;
    var o = tulis[x.TargetID] = tulis[x.TargetID] || { kali: {}, sel: 0 }; o.kali[x.Waktu] = 1; o.sel++;
  });
  Object.keys(tulis).forEach(function (id) { tulis[id] = { kali: Object.keys(tulis[id].kali).length, sel: tulis[id].sel }; });
  return { targets: daftarTargetKlien_(true), log: syncLogTerbaru_(30), versiScript: RECEIVER_VERSI, tulisHariIni: tulis, otomatis: statusOtomatis_(), draf: ctx.izin.indexOf('target.kelola') >= 0 ? drafSaya_(ctx.user.Username) : [] };
} };
/** F4a.3: riwayat sel yang ditulis SKM ke satu sheet unit (bulan ini + bulan lalu), terbaru dulu. */
AKSI['target.riwayatTulis'] = { izin: 'sinkron.jalankan', fn: function (ctx) {
  var id = String(ctx.payload.id || ''); wajib_(Repo.cari('Target', id), 'Target tidak ditemukan.', 'TIDAK_ADA');
  var ym = Repo.sekarang().slice(0, 7), y = +ym.slice(0, 4), m = +ym.slice(5, 7), lalu = (m === 1 ? (y - 1) + '-12' : y + '-' + ('0' + (m - 1)).slice(-2)), rows = [];
  [lalu, ym].forEach(function (b) { rows = rows.concat(bacaLogBulan_('Push', KOL_PUSH_, b).filter(function (x) { return x.TargetID === id; })); });
  rows.sort(function (a, b) { return a.Waktu < b.Waktu ? 1 : a.Waktu > b.Waktu ? -1 : 0; });
  return { rows: rows.slice(0, 1000).map(function (x) { return { Waktu: x.Waktu, Oleh: x.Oleh, Tab: x.Tab, Baris: x.Baris, KontrakID: x.KontrakID, NoKontrak: x.NoKontrak, Field: x.Field, NilaiLama: x.NilaiLama, NilaiBaru: x.NilaiBaru }; }),
           total: rows.length, dari: lalu };
} };
AKSI['target.script'] = { izin: 'target.kelola', fn: function () { return { kode: RECEIVER_CODE, versi: RECEIVER_VERSI }; } };
AKSI['target.rahasiaBaru'] = { izin: 'target.kelola', fn: function () { return { rahasia: Utilities.getUuid().replace(/-/g, '').slice(0, 24) }; } };
AKSI['target.rahasia'] = { izin: 'target.kelola', fn: function (ctx) {
  var id = String(ctx.payload.id || ''); wajib_(Repo.cari('Target', id), 'Target tidak ditemukan.', 'TIDAK_ADA');
  catat_(ctx, 'LIHAT_RAHASIA', 'Target', id, 'kode rahasia ditampilkan');
  return { rahasia: rahasia_(id) };
} };
/** Tes koneksi: info dari script penerima (tab, versi, pencatat). */
AKSI['target.tes'] = { izin: 'sinkron.jalankan', fn: function (ctx) {
  if (ctx.payload.url && !ctx.payload.rahasia) cekUrlLain_(ctx, ctx.payload.id, ctx.payload.url);
  var p = ctx.payload, c = p.id && !p.url ? targetLengkap_(p.id) : { t: { WebAppUrl: cekUrl_(p.url) }, secret: String(p.rahasia || (p.id ? rahasia_(p.id) : '')) };
  wajib_(c.secret, 'Kode rahasia belum diisi.');
  mulaiWaktu_();
  var i = panggilPenerima_(c.t.WebAppUrl, c.secret, 'info', {});
  if (p.id && !p.url) Repo.kunci(function () { Repo.ubah('Target', p.id, { VersiScript: String(i.versi), SpreadsheetID: i.id, NamaFile: i.nama }, ctx.user.Username); });
  return { nama: i.nama, id: i.id, versi: i.versi, versiTerbaru: RECEIVER_VERSI, pencatat: i.pencatat, tabs: i.tabs, zona: i.zona, waktu: ringkasWaktu_() };
} };
/** 15 baris teratas sebuah tab (wizard langkah pemetaan). */
AKSI['target.header'] = { izin: 'target.kelola', fn: function (ctx) {
  var p = ctx.payload, c = p.id && !p.url ? targetLengkap_(p.id) : { t: { WebAppUrl: cekUrl_(p.url) }, secret: String(p.rahasia || (p.id ? rahasia_(p.id) : '')) };
  var h = panggilPenerima_(c.t.WebAppUrl, c.secret, 'baca', { tab: String(p.tab || ''), header: 15 });
  return { header: h.header, lastRow: h.lastRow, lastCol: h.lastCol };
} };
AKSI['target.simpan'] = { izin: 'target.kelola', ubah: true, fn: function (ctx) {
  var p = ctx.payload, t = p.target || {}, kolom = (p.kolom || []).filter(function (k) { return String(k.JudulHeader || '').trim(); }), oleh = ctx.user.Username;
  var nama = String(t.Nama || '').trim(); wajib_(nama && nama.length <= 80, 'Nama target wajib diisi (maks 80 karakter).');
  var url = cekUrl_(t.WebAppUrl);
  wajib_(t.ModeTab === 'FIXED' || t.ModeTab === 'TERBARU', 'Mode tab harus FIXED atau TERBARU.');
  wajib_(String(t.TabNama || '').trim(), t.ModeTab === 'TERBARU' ? 'Pola nama tab wajib diisi.' : 'Tab wajib dipilih.');
  if (t.ModeTab === 'TERBARU') wajib_(SKD.polaRegex(t.TabNama).urut.length >= 1, 'Pola nama tab harus memuat MMM/MM dan YYYY/YY.');
  if (String(t.FilterJudul || '').trim()) wajib_(String(t.FilterTeks || '').trim(), 'Isi teks filter (mis. FF).');   // v5.16.0: dicek sebelum menulis, bukan sesudahnya
  var e = SKD.validasi(kolom); wajib_(!e.length, e.join(' '));
  kolom.forEach(function (k) { wajib_(['KUNCI', 'TULIS', 'BACA'].indexOf(k.Arah) >= 0 && SKD.arahField(k.Field) === k.Arah || (k.Field === 'KUNCI' && k.Arah === 'KUNCI'), 'Arah kolom ' + k.Field + ' tidak sesuai.'); });
  var id = String(t.TargetID || ''), lama = id ? Repo.cari('Target', id) : null, rahasia = String(p.rahasia || '').trim();
  if (id) wajib_(lama, 'Target tidak ditemukan.', 'TIDAK_ADA');
  wajib_(rahasia || (lama && rahasia_(id)), 'Kode rahasia wajib diisi.');
  if (!id) id = 'T' + ('0' + Repo.nomorBaru('TARGET')).slice(-2);
  var data = { Nama: nama, ModeKoneksi: 'RECEIVER', WebAppUrl: url, ModeTab: t.ModeTab, TabNama: String(t.TabNama).trim(), CaraTerbaru: t.CaraTerbaru === 'POSISI_TERAKHIR' ? 'POSISI_TERAKHIR' : 'TANGGAL_DI_NAMA',
               BarisHeader: String(t.BarisHeader || ''), AliasHeaderKunci: String(t.AliasHeaderKunci || ''), FilterJudul: String(t.FilterJudul || '').trim(), FilterTeks: String(t.FilterTeks || '').trim(), FormatTanggal: String(t.FormatTanggal || 'dd/MM/yyyy'), Aktif: t.Aktif === false || (t.Aktif === undefined && lama && !Domain.bool(lama.Aktif)) ? 'FALSE' : 'TRUE',   // v5.20.0: mengubah sheet nonaktif tidak mengaktifkannya diam-diam
               VersiScript: String(t.VersiScript || (lama && lama.VersiScript) || ''), SpreadsheetID: String(t.SpreadsheetID || (lama && lama.SpreadsheetID) || ''), NamaFile: String(t.NamaFile || (lama && lama.NamaFile) || '') };
  var kt = null, kolLama = [], ketU = [];
  if (lama) {
    kolLama = Repo.semua('TargetKolom').filter(function (k) { return k.TargetID === id; }).map(bersih_);
    kt = kolTulisBaru_(bersih_(lama), kolLama, data, kolom, p.isi === 'TIMPA' || p.isi === 'BIAR' ? p.isi : '');
    kolom.forEach(function (k) { var o = kolLama.filter(function (y) { return y.Field === k.Field; })[0]; if (k.Arah !== 'BACA' && o && SKD.normHeader(o.JudulHeader) !== SKD.normHeader(k.JudulHeader)) ketU.push(k.Field + ': ' + o.JudulHeader + ' → ' + k.JudulHeader); });
    if (kt.ganti && kt.isi) ketU.push('isi lain di tujuan baru ' + (kt.isi === 'TIMPA' ? 'ditimpa' : 'dibiarkan'));
    if (p.bersih && Object.keys(kt.bisaBersih).length) { kt.bersih = kt.bisaBersih; ketU.push('kolom lama dikosongkan'); }
    else if (kt.ganti || p.bersih === false) delete kt.bersih;
    data.SeqCek = '';   // pengaturan berubah: putaran otomatis berikutnya tidak melewati sheet ini
    if (lama.ModeTab !== data.ModeTab || lama.TabNama !== data.TabNama) { data.TabTerakhirDipakai = ''; data.TabBaru = ''; }
    // v5.16.0: dibandingkan lewat isi pengaturan. Dulu lewat Version, padahal Tes koneksi & sinkron otomatis juga menaikkannya → "Ubah target" ditolak terus.
    if (p.sidik) wajib_(String(p.sidik) === sidikTarget_(lama), 'Pengaturan sheet ini baru saja diubah orang lain. Muat ulang lalu coba lagi.', 'KONFLIK');
    Repo.ubah('Target', id, data, oleh, p.sidik ? undefined : p.version);
  } else { data.TargetID = id; data.CreatedBy = oleh; data.UpdatedBy = oleh; data.StatusTerakhir = 'BARU'; data.PesanTerakhir = 'Belum pernah dicek';
    data.Otomatis = 'CEK'; data.CekSampai = tanggalPlusHari_(Domain.num(Repo.config('CEK_SAJA_HARI', '2'), 2));   // F4b: sheet baru mulai "Cek saja" dulu
    Repo.tambah('Target', data); }
  if (rahasia) PropertiesService.getScriptProperties().setProperty('RAHASIA_' + id, rahasia);
  var lain = Repo.semua('TargetKolom').filter(function (k) { return k.TargetID !== id; }).map(bersih_);
  Repo.gantiSemua('TargetKolom', lain.concat(kolom.map(function (k) { return { TargetID: id, Field: k.Field, Arah: k.Arah, JudulHeader: String(k.JudulHeader).trim(), AliasHeader: String(k.AliasHeader || ''), KolomTerakhir: String(k.KolomTerakhir || ''), Terjemah: k.Arah === 'TULIS' && Domain.bool(k.Terjemah) ? 'TRUE' : '' }; })));
  if (p.nilai) {
    var nl = Repo.semua('TargetNilai').filter(function (x) { return x.TargetID !== id; }).map(bersih_);
    Repo.gantiSemua('TargetNilai', nl.concat((p.nilai || []).filter(function (x) { return String(x.NilaiSKM || '').trim(); }).map(function (x) { return { TargetID: id, Field: String(x.Field), NilaiSKM: String(x.NilaiSKM).trim(), NilaiSheet: String(x.NilaiSheet || '').trim() }; })));
  }
  catat_(ctx, lama ? 'UBAH_TARGET' : 'BUAT_TARGET', 'Target', id, nama + ' · ' + data.ModeTab + ' ' + data.TabNama + ' · ' + kolom.length + ' kolom (' + kolom.filter(function (k) { return k.Arah === 'TULIS'; }).map(function (k) { return k.Field; }).join(', ') + ')' + (rahasia ? ' · kode rahasia ' + (lama ? 'diganti' : 'disimpan') : '') + (ketU.length ? ' · ' + ketU.join(' · ') : ''));
  if (kt) { delete kt.ganti; delete kt.bisaBersih; if (kt.tab) PropertiesService.getScriptProperties().setProperty('KOLTULIS_' + id, JSON.stringify(kt)); }
  Repo.feedTambah({ muatRef: true });
  hapusDraf_(oleh, lama ? id : '');   // v5.16.0: draftnya selesai
  return { id: id, targets: daftarTargetKlien_(true) };
} };
AKSI['target.aktif'] = { izin: 'target.kelola', ubah: true, fn: function (ctx) {
  var id = String(ctx.payload.id || ''), aktif = !!ctx.payload.aktif;
  Repo.ubah('Target', id, { Aktif: aktif ? 'TRUE' : 'FALSE' }, ctx.user.Username);
  catat_(ctx, 'UBAH_TARGET', 'Target', id, aktif ? 'diaktifkan' : 'dinonaktifkan');
  Repo.feedTambah({ muatRef: true });
  return { targets: daftarTargetKlien_(true) };
} };
/** Cek saja: tidak menulis apa pun ke sheet unit. Untuk target tersimpan, hasilnya dicatat di riwayat sinkron. */
AKSI['target.cek'] = { izin: 'sinkron.jalankan', hasil: true, fn: function (ctx) { return cekTarget_(konfig_(ctx.payload, ctx), ctx.user.Username); } };
/** Cek saja satu target (manual atau otomatis). Untuk target tersimpan: hasil, Antrian, potret data & notifikasi dicatat. */
function cekTarget_(c, oleh) {
  var r;
  wajib_(c.secret, 'Kode rahasia belum diisi.');
  try { r = jalankanCek_(c); }
  catch (e) {
    if (!c.baru && !c.pratinjau && e.kode) catatHasil_(c.t.TargetID, { TerakhirCek: Repo.sekarang(), StatusTerakhir: 'ERROR', PesanTerakhir: e.message, AlarmTerakhir: alarmSingkat_([{ j: e.kode, txt: e.message }]) },
      { Waktu: Repo.sekarang(), Oleh: oleh, Jenis: 'CEK', TargetID: c.t.TargetID, Tab: '', BarisCocok: 0, SelDitulis: 0, Gagal: 1, Alarm: 1, Detail: e.kode + ': ' + e.message }, null, e);
    throw e;
  }
  if (!c.baru && !c.pratinjau) { if (c.editAwal) r.edit = c.editAwal; ambilEdit_(c, r); }
  if (!c.baru && !c.pratinjau) {   // v5.20.0: pratinjau tidak mengubah status sheet dan tidak dicatat sebagai Cek
    var tC = Date.now(), n = r.rencana ? r.rencana.n : { cocok: 0, tulis: 0 };
    catatHasil_(c.t.TargetID, { TerakhirCek: Repo.sekarang(), StatusTerakhir: r.batal || r.tabBaru ? 'ALARM' : r.alarm.length ? 'PERINGATAN' : 'OK', TabBaru: r.tabBaru && r.tab !== r.tabBaru ? r.tabBaru : '',
      PesanTerakhir: r.batal ? r.alarm[0].j + ': tab dilewati' : (n.cocok + ' baris cocok · ' + n.tulis + ' sel akan ditulis' + (r.alarm.length ? ' · ' + r.alarm.length + ' alarm' : '') + ((r.baru || []).length ? ' · ' + nomorBeda_(r.baru) + ' nomor baru' : '')), AlarmTerakhir: alarmSingkat_(r.alarm) },
      { Waktu: Repo.sekarang(), Oleh: oleh, Jenis: 'CEK', TargetID: c.t.TargetID, Tab: r.tab, BarisCocok: n.cocok || 0, SelDitulis: 0, Gagal: 0, Alarm: r.alarm.length, Detail: r.batal ? r.alarm[0].txt : (r.filter ? (n.diluarFilter || 0) + ' baris bukan milik FF dilewati' : '') }, r);
    tandaWaktu_('simpan hasil & Antrian', tC);
  }
  return ringkasCek_(r);
}
/** v5.16.1: hasil Cek/Update yang jawabannya tidak sampai ke browser (sambungan putus). Hanya milik akun yang meminta. */
AKSI['target.hasil'] = { izin: 'sinkron.jalankan', fn: function (ctx) { return ambilHasil_(ctx.user.Username, ctx.payload.req); } };
/** Update ke GSheet: Cek ulang, lalu satu permintaan tulis (penerima mengunci, membaca ulang judul & kunci, menulis). */
AKSI['target.update'] = { izin: 'sinkron.jalankan', hasil: true, fn: function (ctx) {
  var p = ctx.payload, out = updateTarget_(String(p.id || ''), ctx.user.Username, { kid: p.kid ? String(p.kid) : '' });
  catat_(ctx, 'SINKRON_UPDATE', 'Target', String(p.id || ''), out.nama + ' · tab ' + out.tab + ' · ' + (out.ditulis || 0) + ' sel ditulis' + (p.kid ? ' (hanya kontrak ' + p.kid + ')' : ''));
  return out;
} };
/** Update ke GSheet satu target. opt.kid: hanya sel kontrak itu (tombol "Kirim ke sheet sekarang"). */
function updateTarget_(id, oleh, opt) {
  opt = opt || {};
  var c = targetLengkap_(id), now = Repo.sekarang(), r;
  wajib_(Domain.bool(c.t.Aktif), 'Target nonaktif. Aktifkan dulu.');
  var props = PropertiesService.getScriptProperties(), kunciSibuk = 'SIBUK_' + id, sibuk = Number(props.getProperty(kunciSibuk) || 0);
  if (sibuk && Date.now() - sibuk < 5 * 60000) throw Repo.galat('SIBUK', 'SKM sedang menulis ke sheet ' + c.t.Nama + ' (otomatis atau oleh anggota tim lain). Coba lagi sebentar.');
  props.setProperty(kunciSibuk, String(Date.now()));
  try { return updateTarget2_(c, id, oleh, opt, now); }
  catch (e) {
    if (e.kode && e.kode !== 'SIBUK' && e.kode !== 'VALIDASI') catatHasil_(id, { TerakhirCek: now, StatusTerakhir: 'ERROR', PesanTerakhir: e.message, AlarmTerakhir: alarmSingkat_([{ j: e.kode, txt: e.message }]) },
      { Waktu: now, Oleh: oleh, Jenis: 'UPDATE', TargetID: id, Tab: '', BarisCocok: 0, SelDitulis: 0, Gagal: 1, Alarm: 1, Detail: e.kode + ': ' + e.message }, null, e);
    throw e;
  } finally { props.deleteProperty(kunciSibuk); }
}
function updateTarget2_(c, id, oleh, opt, now) {
  var r = jalankanCek_(c), log = { Waktu: now, Oleh: oleh, Jenis: 'UPDATE', TargetID: id, Tab: r.tab, BarisCocok: r.rencana ? r.rencana.n.cocok : 0, SelDitulis: 0, Gagal: 0, Alarm: r.alarm.length, Detail: '' };
  if (r.batal || (r.tabBaru && r.tab !== r.tabBaru)) {
    log.Jenis = 'BATAL'; log.Gagal = 1; log.Detail = r.alarm[0] ? r.alarm[0].j + ': ' + r.alarm[0].txt : 'dibatalkan';
    catatHasil_(id, { TerakhirCek: now, StatusTerakhir: 'ALARM', TabBaru: r.tabBaru && r.tab !== r.tabBaru ? r.tabBaru : '', PesanTerakhir: 'Update ditahan: ' + (r.alarm[0] ? r.alarm[0].j : ''), AlarmTerakhir: alarmSingkat_(r.alarm) }, log, r);
    var hb = ringkasCek_(r); hb.ditahan = true; return hb;
  }
  if (opt.edit) r.edit = opt.edit;
  ambilEdit_(c, r);
  var plan = r.rencana, kunciBaris = {}, sel = [];
  if (opt.kid) plan.tulis = plan.tulis.filter(function (x) { return x.kid === opt.kid; });
  plan.tulis.forEach(function (x) { kunciBaris[x.r] = SKD.normKey(x.raw || plan.rows.filter(function (y) { return y.r === x.r; })[0].raw); sel.push({ r: x.r, c: r.pos[x.field], v: x.v }); });
  var harap = c.kolom.filter(function (k) { return k.Arah !== 'BACA'; }).map(function (k) { return { c: r.pos[k.Field], judul: k.JudulHeader }; });
  // v5.20.0: kosongkan tulisan SKM di kolom lama (diminta di Ubah target), sekali, bersama penulisan ke kolom baru
  var bersih = opt.kid ? [] : r.bersih || [], judulB = {};
  bersih.forEach(function (x) { kunciBaris[x.r] = SKD.normKey(x.raw); sel.push({ r: x.r, c: x.c, v: '' }); judulB[x.c] = x.judul; });
  Object.keys(judulB).forEach(function (cc) { harap.push({ c: Number(cc), judul: judulB[cc] }); });
  var hasil = { ok: true, ditulis: 0, dilewati: [] };
  if (sel.length || (r.titikAwal && !opt.kid)) {
    try {
      hasil = panggilPenerima_(c.t.WebAppUrl, c.secret, 'tulis', { tab: r.tab, hdrRow: r.hdrRow, harap: harap, kunci: { c: r.pos.KUNCI, baris: kunciBaris }, sel: sel,
        pantau: { judul: c.kolom.filter(function (k) { return k.Arah === 'TULIS'; }).map(function (k) { return k.JudulHeader; }), hdr: (function () { var o = {}; o[r.tab] = r.hdrRow; return o; })(), hdrDefault: r.hdrRow } });
    } catch (e) {
      log.Jenis = 'BATAL'; log.Gagal = 1; log.Detail = (e.kode || 'ERROR') + ': ' + e.message;
      catatHasil_(id, { TerakhirCek: now, StatusTerakhir: 'ALARM', PesanTerakhir: 'Update dibatalkan: ' + e.message, AlarmTerakhir: alarmSingkat_([{ j: e.kode || 'ERROR', txt: e.message }].concat(r.alarm)) }, log, null, e);
      var hg = ringkasCek_(r); hg.batalTulis = { kode: e.kode || 'ERROR', pesan: e.message }; return hg;
    }
  }
  var lewat = {}; (hasil.dilewati || []).forEach(function (x) { lewat[x.r + ',' + x.c] = 1; });
  var ditulis = plan.tulis.filter(function (x) { return !lewat[x.r + ',' + r.pos[x.field]]; });
  bersih = bersih.filter(function (x) { return !lewat[x.r + ',' + x.c]; });
  var tunda = !!opt.kid && r.titikAwal && r.kolomJejak.kt.isi === 'BIAR';   // satu kontrak dikirim ke tab baru: pilihan "Biarkan" menunggu Update penuh
  var tS = Date.now();
  Repo.kunci(function () {
    // jejak sel: titik awal tab baru + nilai yang baru ditulis (TGL_UPDATE tidak dijejak)
    var jejakAda = Repo.semua('JejakSel').map(bersih_), keep = jejakAda.filter(function (j) { return j.TargetID !== id || (tunda && j.Tab !== r.tab); }), mine = {};
    jejakAda.forEach(function (j) { if (j.TargetID === id && j.Tab === r.tab) mine[j.NoKontrakNorm + '|' + j.Field] = j; });   // tab lama dibuang
    var kj = r.kolomJejak, ganti = Object.keys(kj.baru);   // v5.19.1: kolom tujuan diganti → jejak kolom lama dibuang (kecuali kontrak yang sudah pindah unit)
    if (ganti.length && !opt.kid) Object.keys(mine).forEach(function (k) { if (kj.baru[mine[k].Field] && !plan.pindahNk[mine[k].NoKontrakNorm]) delete mine[k]; });
    if (r.jejakAwal && !opt.kid) Object.keys(r.jejakAwal).forEach(function (k) { if (!mine[k]) { var p = k.split('|'); mine[k] = { TargetID: id, Tab: r.tab, NoKontrakNorm: p[0], Field: p[1], NilaiDitulis: r.jejakAwal[k], WaktuTulis: now, Baris: '', KontrakID: '' }; } });
    ditulis.forEach(function (x) { if (x.field === 'TGL_UPDATE') return; mine[x.nk + '|' + x.field] = { TargetID: id, Tab: r.tab, NoKontrakNorm: x.nk, Field: x.field, NilaiDitulis: x.v, WaktuTulis: now, Baris: String(x.r), KontrakID: x.kid }; });
    // v5.20.0: sel yang dibiarkan dicatat seperti sudah ditulis → tetap alarm "diubah di luar SKM", baru ditulis saat status di SKM berubah
    if (!opt.kid) plan.biar.forEach(function (x) { var k = x.nk + '|' + x.field; if (!mine[k] || mine[k].NilaiDitulis !== x.v) mine[k] = { TargetID: id, Tab: r.tab, NoKontrakNorm: x.nk, Field: x.field, NilaiDitulis: x.v, WaktuTulis: now, Baris: String(x.r), KontrakID: x.kid }; });
    // semua baris tempat kontrak itu muncul (bisa lebih dari satu karena periode tagih)
    var barisK = {}; plan.rows.forEach(function (row) { if (row.kid) (barisK[row.kid] = barisK[row.kid] || []).push(row.r); });
    var kidNomor = {}; plan.rows.forEach(function (row) { if (!row.kid) return; var nk = SKD.normKey(row.raw); if (!kidNomor[nk]) kidNomor[nk] = row.kid; });
    Object.keys(barisK).forEach(function (kid) { barisK[kid] = teksNoBaris_(barisK[kid]); });
    Object.keys(mine).forEach(function (k) { var m = mine[k]; if (m.TargetID !== id) return;
      if (!m.KontrakID && kidNomor[m.NoKontrakNorm]) m.KontrakID = kidNomor[m.NoKontrakNorm];
      if (m.KontrakID && barisK[m.KontrakID] && (!opt.kid || m.KontrakID === opt.kid)) m.Baris = barisK[m.KontrakID]; });
    Repo.gantiSemua('JejakSel', keep.concat(Object.keys(mine).map(function (k) { return mine[k]; })));
    var kt = {}; Object.keys(kj.kini).forEach(function (f) { if (!opt.kid || (!kj.ragu[f] && !kj.baru[f])) kt[f] = kj.kini[f]; else if (kj.dulu[f]) kt[f] = kj.dulu[f]; });   // hanya satu kontrak dikirim: yang belum pasti tetap belum pasti
    PropertiesService.getScriptProperties().setProperty('KOLTULIS_' + id, JSON.stringify(tunda ? kj.kt : opt.kid ? { tab: r.tab, k: kt, isi: kj.kt.isi, bersih: kj.kt.bersih } : { tab: r.tab, k: kt }));
    logBulan_('Push', KOL_PUSH_, ditulis.map(function (x) { return { Waktu: now, Oleh: oleh, Jenis: 'TULIS', TargetID: id, Tab: r.tab, Baris: x.r, KontrakID: x.kid, NoKontrak: x.no, Field: x.field, NilaiLama: x.now, NilaiBaru: x.v }; }).concat(bersih.map(function (x) { return { Waktu: now, Oleh: oleh, Jenis: 'TULIS', TargetID: id, Tab: r.tab, Baris: x.r, KontrakID: x.kid, NoKontrak: x.raw, Field: 'LAMA:' + x.field, NilaiLama: x.now, NilaiBaru: '' }; })));
  });
  log.SelDitulis = ditulis.length; log.Detail = (bersih.length ? bersih.length + ' sel di kolom lama dikosongkan. ' : '') + (hasil.dilewati || []).length ? (hasil.dilewati.length + ' sel berformula dilewati saat menulis') : (r.titikAwal ? 'tab ' + r.tab + ' pertama kali dipakai: nilai yang ada dijadikan titik awal' : '');
  catatHasil_(id, { TerakhirCek: now, TerakhirUpdate: now, TabTerakhirDipakai: tunda ? '' : r.tab, TabBaru: '', StatusTerakhir: r.alarm.length ? 'PERINGATAN' : 'OK',
    PesanTerakhir: plan.n.cocok + ' baris cocok · ' + ditulis.length + ' sel ditulis' + (r.alarm.length ? ' · ' + r.alarm.length + ' alarm' : ''), AlarmTerakhir: alarmSingkat_(r.alarm), VersiScript: String(r.info.versi) }, log, r);
  tandaWaktu_('simpan jejak, log & hasil', tS);
  var out = ringkasCek_(r); out.ditulisSel = ditulis.slice(0, 500).map(function (x) { return { r: x.r, field: x.field, huruf: SKD.huruf(r.pos[x.field]), now: x.now, v: x.v, kid: x.kid, no: x.no }; });
  out.dikosongkan = bersih.length; out.ditulis = ditulis.length; out.dilewatiTulis = (hasil.dilewati || []).length; return out;
}
/** Konfirmasi tab bulan baru (§8.3): tab baru dipakai; nilai yang ada menjadi titik awal pada Update berikutnya. */
AKSI['target.tabBaru'] = { izin: 'target.kelola', ubah: true, fn: function (ctx) {
  var id = String(ctx.payload.id || ''), t = Repo.cari('Target', id);
  wajib_(t && t.TabBaru, 'Tidak ada tab baru yang menunggu konfirmasi.');
  Repo.ubah('Target', id, { TabTerakhirDipakai: '', TabBaru: '', StatusTerakhir: 'OK', PesanTerakhir: 'Tab ' + t.TabBaru + ' dipakai; jalankan Cek saja / Update', AlarmTerakhir: '[]' }, ctx.user.Username);
  catat_(ctx, 'TAB_BARU', 'Target', id, (t.TabTerakhirDipakai || '—') + ' → ' + t.TabBaru, '', 'Tab', t.TabTerakhirDipakai, t.TabBaru);
  Notif.selesai(function (r) { return r.Jenis === 'TAB_BERGANTI' && r.TargetID === id; }, 'OTOMATIS', ctx.user.Username); Notif.simpan();
  Repo.feedTambah({ muatRef: true });
  return { targets: daftarTargetKlien_(true) };
} };
/** Posisi kontrak di sheet unit (dari jejak sel) dan riwayat push bulan ini — untuk panel detail. */
AKSI['target.posisi'] = { izin: 'kontrak.lihat', fn: function (ctx) {
  var kid = String(ctx.payload.kid || ''), nama = {};
  cekTerlihat_(ctx, Repo.besarBaca('Indeks', kid));
  Repo.semua('Target').forEach(function (t) { nama[t.TargetID] = t.Nama; });
  var pos = {};
  Repo.semua('JejakSel').forEach(function (j) {
    if (j.KontrakID !== kid) return;
    var k = j.TargetID + '|' + j.Tab, p = pos[k] = pos[k] || { TargetID: j.TargetID, Nama: nama[j.TargetID] || j.TargetID, Tab: j.Tab, Baris: {}, Nilai: {}, Waktu: '' };
    String(j.Baris || '').split(',').forEach(function (x) { if (x) p.Baris[x] = 1; }); p.Nilai[j.Field] = j.NilaiDitulis; if (j.WaktuTulis > p.Waktu) p.Waktu = j.WaktuTulis;
  });
  var ym = Repo.sekarang().slice(0, 7), push = bacaLogBulan_('Push', KOL_PUSH_, ym).filter(function (x) { return x.KontrakID === kid; }).slice(-30).reverse();
  return { posisi: Object.keys(pos).map(function (k) { var p = pos[k]; p.Baris = Object.keys(p.Baris).sort(function (a, b) { return a - b; }); return p; }), luarFF: luarFFKontrak_(kid, nama), push: push, nama: nama };
} };

/** Isi berbeda di satu kolom sheet unit (wizard: pilihan terjemahan nilai). */
AKSI['target.nilaiKolom'] = { izin: 'target.kelola', fn: function (ctx) {
  var p = ctx.payload, c = p.id && !p.url ? targetLengkap_(p.id) : { t: { WebAppUrl: cekUrl_(p.url) }, secret: String(p.rahasia || (p.id ? rahasia_(p.id) : '')) };
  var d = panggilPenerima_(c.t.WebAppUrl, c.secret, 'baca', { tab: String(p.tab || ''), dari: (Number(p.hdrRow) || 1) + 1, kolom: [Number(p.c)], validasi: [Number(p.c)] }), hit = {};
  (d.kolom[Number(p.c)] || []).forEach(function (v) { v = String(v).trim(); if (v && v.length <= 120) hit[v] = (hit[v] || 0) + 1; });
  // daftar = isi dropdown kolom itu (script penerima v3); null = script lama, belum bisa membaca dropdown
  return { nilai: Object.keys(hit).sort(function (a, b) { return hit[b] - hit[a]; }).slice(0, 80).map(function (v) { return { v: v, n: hit[v] }; }),
           daftar: d.validasi ? (d.validasi[Number(p.c)] || []) : null };
} };

// ---------------- Antrian: nomor kontrak dari sheet unit (baris milik FF) yang belum ada di SKM (§9)
var ANTRIAN_KIRIM_ = 2000;
/** v5.17.0: UIC di sheet → kode UIC SKM, per target (memakai terjemahan target itu). '' = tidak dikenal. */
function pembacaUicAntrian_() {
  var tj = {}, ingat = {};
  return function (tid, v) {
    var k = tid + '|' + normTeks_(v); if (k in ingat) return ingat[k];
    if (!(tid in tj)) { try { tj[tid] = terjemahTarget_(targetLengkap_(tid)); } catch (e) { tj[tid] = {}; } }
    return (ingat[k] = uicDariSheet_(v, tj[tid]));
  };
}
/**
 * v5.17.0: sampai ANTRIAN_KIRIM_ nomor → semuanya dikirim, disaring di browser. Lebih dari itu (`besar`) → disaring di sini dengan
 * aturan yang sama (SKD.saringAntrian); `ids` = semua nomor yang cocok (angka ID, selisih berurutan) per UIC, supaya "Pilih hasil saringan" lengkap.
 */
function daftarAntrian_(saring) {
  var nama = {}; Repo.semua('Target').forEach(function (t) { nama[t.TargetID] = t.Nama; });
  var rows = Repo.semua('Antrian').map(function (a) { var o = bersih_(a); try { o.data = JSON.parse(a.Data || '{}'); } catch (e) { o.data = {}; } o.NamaTarget = nama[a.TargetID] || a.TargetID; delete o.Data; return o; });
  var noK = {}; rows.forEach(function (a) { if (a.Status === 'MIRIP' && a.KontrakID && !noK[a.KontrakID]) { var ix = Repo.besarBaca('Indeks', a.KontrakID); noK[a.KontrakID] = ix ? { no: ix.NoKontrak, cust: ix.EndCustomer || ix.NamaPelanggan } : { no: '', cust: '' }; } });
  rows.forEach(function (a) { if (a.Status === 'MIRIP') a.Mirip = noK[a.KontrakID] || {}; });
  var baru = rows.filter(function (a) { return a.Status === 'BARU'; }), mirip = rows.filter(function (a) { return a.Status === 'MIRIP'; });
  var uicK = pembacaUicAntrian_(); baru.forEach(function (a) { if (SKD.bukanFF(a.data._uic)) a.U = uicK(a.TargetID, a.data._uic); });
  var out = { nBaru: baru.length, nMirip: mirip.length, baru: baru, mirip: mirip.slice(0, 500), selesai: rows.filter(function (a) { return a.Status !== 'BARU' && a.Status !== 'MIRIP'; }).sort(function (a, b) { return a.DiprosesPada < b.DiprosesPada ? 1 : -1; }).slice(0, 40) };
  if (baru.length <= ANTRIAN_KIRIM_) return out;
  var h = SKD.saringAntrian(baru, saring), per = {};
  out.besar = true; out.n = h.n; out.opsi = h.opsi; out.lepas = h.lepas; out.tidak = h.tidak; out.judulFv = h.judulFv; out.baru = h.rows.slice(0, ANTRIAN_KIRIM_);
  h.rows.forEach(function (a) { var u = a.U === undefined ? '' : String(a.data._uic).trim(), k = u + '\n' + (a.U || ''); (per[k] = per[k] || { u: u, k: a.U, x: [] }).x.push(Number(String(a.AntrianID).slice(2))); });
  out.ids = Object.keys(per).map(function (k) { var g = per[k], z = 0; g.d = g.x.sort(function (a, b) { return a - b; }).map(function (n) { var s = n - z; z = n; return s; }).join(','); delete g.x; return g; });
  return out;
}
AKSI['antrian.list'] = { izin: 'kontrak.lihat', fn: function (ctx) { return daftarAntrian_(ctx.payload.saring); } };
/** v5.17.0: nomor yang dicari tapi tidak ada di Antrian → sebenarnya di mana (sudah jadi kontrak, diabaikan, bukan FF, mirip). */
AKSI['antrian.periksa'] = { izin: 'kontrak.lihat', fn: function (ctx) {
  var minta = [].concat(ctx.payload.no || []).slice(0, 500).map(String), peta = petaNomor_(), ix = Object.create(null), an = Object.create(null), satu = minta.length === 1;
  Object.keys(peta).forEach(function (nk) { var l = SKD.longgar(nk); if (l && !ix[l]) ix[l] = peta[nk]; });
  Repo.semua('Antrian').forEach(function (a) { if (a.Status !== 'BARU') an[SKD.longgar(a.NoKontrak)] = a; });
  var hasil = function (no, l) {
    if (ix[l]) return { no: ix[l].NoKontrak || no, st: 'TERDAFTAR', kid: ix[l].KontrakID, arsip: ix[l].lokasi !== 'AKTIF' };
    var a = an[l]; return a && a.Status !== 'DIDAFTARKAN' && a.Status !== 'DIALIASKAN' ? { no: a.NoKontrak, st: a.Status, cat: a.Catatan } : null;
  };
  return { hasil: minta.map(function (no) {
    var l = SKD.longgar(no), h = l && hasil(no, l), x = [];
    if (h) x = [h];
    else if (satu && l.length >= 4 && /\d/.test(l)) Object.keys(ix).concat(Object.keys(an)).some(function (k) { if (k.indexOf(l) >= 0) { var y = hasil(no, k); if (y && !x.some(function (z) { return z.no === y.no; })) x.push(y); } return x.length >= 3; });
    return { cari: no, x: x };
  }) };
} };
/** Daftarkan dari Antrian (F4a.2): langsung 1 BAST di tahap pertama, tanpa verifikasi; Update detil diisi keterangan update terakhir di sheet. */
AKSI['antrian.daftar'] = { izin: 'kontrak.daftar', ubah: true, fn: function (ctx) {
  var items = ctx.payload.items || [], c = ctxKD_(ctx), peta = petaNomor_(), now = Repo.sekarang(), out = { dibuat: [], gagal: [] }, selesai = {};
  // v5.17.0: uic 'SHEET' = UIC bukan FF di sheet dipertahankan; padan = { nilai di sheet: kode UIC } untuk nilai yang tidak dikenal SKM
  var ikut = ctx.payload.uic === 'SHEET', uicK = pembacaUicAntrian_(), padan = {}, kodeU = {};
  Repo.semua('Ref_UIC').forEach(function (u) { if (KD.bool(u.Aktif)) kodeU[u.Kode] = 1; });
  Object.keys(ctx.payload.padan || {}).forEach(function (v) { var k = String(ctx.payload.padan[v]); wajib_(kodeU[k], 'UIC "' + k + '" tidak ada di daftar UIC.'); padan[normTeks_(v)] = k; });
  var tambah = { Kontrak: [], BAST: [], OrderInternal: [], Kendala: [], RiwayatTahap: [], Indeks: [] }, bundles = [], nama = {};
  wajib_(items.length <= 200, 'Maksimal 200 nomor sekali daftar.');
  Repo.semua('Target').forEach(function (t) { nama[t.TargetID] = t.Nama; });
  items.forEach(function (it) {
    var a = Repo.cari('Antrian', String(it.id || ''));
    if (!a || a.Status !== 'BARU') { out.gagal.push({ id: it.id, pesan: 'Sudah diproses' }); return; }
    var data = {}; try { data = JSON.parse(a.Data || '{}'); } catch (e) { data = {}; }
    var f = it.f || {}, no = String(f.NoKontrak || a.NoKontrak).trim(), nk = KD.normKey(no);
    if (peta[nk]) { out.gagal.push({ id: a.AntrianID, pesan: 'Nomor sudah ada: ' + peta[nk].KontrakID }); return; }
    var uicS = ikut && f.UIC === undefined && SKD.bukanFF(data._uic) ? uicK(a.TargetID, data._uic) || padan[normTeks_(data._uic)] || '' : null;
    if (uicS === '') { out.gagal.push({ id: a.AntrianID, pesan: 'UIC "' + String(data._uic).trim() + '" di sheet belum dikenal SKM. Pilih padanannya dulu' }); return; }
    var info = (nama[a.TargetID] || a.TargetID) + ' · tab ' + a.Tab + ' baris ' + a.Baris + (data.KET_UPDATE ? ' · update terakhir: "' + data.KET_UPDATE + '"' : '') + ' (dibaca ' + String(a.TerakhirDilihat).slice(0, 10) + ')';
    try {
      var r = KD.jalankan('kontrak.buat', null, { f: { NoKontrak: no, JudulKontrak: String(f.JudulKontrak || data.JUDUL || ('Kontrak ' + (data.END_CUSTOMER || data.PELANGGAN || no))).trim(), NamaPelanggan: f.NamaPelanggan !== undefined ? f.NamaPelanggan : (data.PELANGGAN || ''),
        EndCustomer: f.EndCustomer !== undefined ? f.EndCustomer : (data.END_CUSTOMER || ''), NilaiKontrak: KD.bacaRupiah(f.NilaiKontrak !== undefined ? f.NilaiKontrak : (data.NILAI || '')).v || '', TahunProject: /^(19|20)\d\d$/.test(String(f.TahunProject || data.TAHUN || '').trim()) ? String(f.TahunProject || data.TAHUN).trim() : '',
        PIC: f.PIC || '', UIC: f.UIC !== undefined ? f.UIC : uicS ? uicS : (Repo.semua('Ref_UIC').some(function (u) { return u.Kode === 'SO-FF'; }) ? 'SO-FF' : ''),
        UpdateDetil: f.UpdateDetil !== undefined ? f.UpdateDetil : String(data.KET_UPDATE || '').slice(0, 500) },
        buatBast: true, tahapAwal: f.KodeTahap || '', sumber: 'SHEET', infoSumber: info, catatan: 'dari Antrean ' + a.AntrianID + (uicS ? ' · UIC ikut sheet: ' + uicS : '') + ' · ' + info }, c);   // F4a.2: langsung 1 BAST di tahap pertama, tanpa verifikasi
      var b = r.bundle;
      tambah.Kontrak.push(b.k); tambah.Indeks.push(barisIndeks_(b.k));
      b.bast.forEach(function (x) { tambah.BAST.push(x); }); r.riwayat.forEach(function (x) { tambah.RiwayatTahap.push(x); }); b.kend.forEach(function (x) { tambah.Kendala.push(x); });
      peta[nk] = { KontrakID: b.k.KontrakID, NoKontrak: b.k.NoKontrak, lokasi: 'AKTIF' };
      r.log.forEach(function (l) { Repo.tulisLog({ user: ctx.user.Username, aksi: l.aksi, entitas: l.entitas, id: l.id, field: l.field, lama: l.lama, baru: l.baru, catatan: l.catatan }); });
      selesai[a.AntrianID] = { Status: 'DIDAFTARKAN', KontrakID: b.k.KontrakID, DiprosesOleh: ctx.user.Username, DiprosesPada: now };
      bundles.push(b); out.dibuat.push({ id: a.AntrianID, KontrakID: b.k.KontrakID, no: b.k.NoKontrak });
    } catch (e) { out.gagal.push({ id: a.AntrianID, pesan: e.message }); }
  });
  Object.keys(tambah).forEach(function (tab) { if (tambah[tab].length) Repo.besarTambah(tab, tambah[tab]); });
  Repo.ubahBanyak('Antrian', selesai);
  if (out.dibuat.length) catat_(ctx, 'DAFTAR_ANTRIAN', 'Antrian', '—', out.dibuat.length + ' kontrak didaftarkan dari Antrean');
  // F4b.2: kontrak dari Antrian yang langsung diberi PIC → notif ke PIC itu; Antrian yang sudah habis → notif Antrian selesai
  try { bundles.forEach(function (b) { notifSetelahOp_(null, b.k, ctx); }); tutupAntrian_(); Notif.simpan(); } catch (e) { Notif.lupakan(); }
  out.seq = bundles.length ? Repo.feedTambah({ bundles: bundles }) : Repo.seq();
  out.bundles = bundles; out.antrian = ctx.payload.ringkas ? null : daftarAntrian_(ctx.payload.saring);   // ringkas: kiriman di tengah (mendaftarkan >100 nomor)
  return out;
} };
/** v5.22.0: nomor yang baru dicatat (adendum / kontrak pengganti) keluar dari Antrean. Hasil: jumlah baris yang keluar. */
function antrianKeluar_(nk, kid, status, ctx) {
  var ubah = {}, n = 0;
  Repo.semua('Antrian').forEach(function (a) { if (a.NoKontrakNorm === nk && (a.Status === 'BARU' || a.Status === 'MIRIP')) { ubah[a.AntrianID] = { Status: status, KontrakID: kid, DiprosesOleh: ctx.user.Username, DiprosesPada: Repo.sekarang() }; n++; } });
  if (n) { Repo.ubahBanyak('Antrian', ubah); try { tutupAntrian_(); Notif.simpan(); } catch (e) { Notif.lupakan(); } }
  return n;
}
/** Nomor di sheet = kontrak yang sudah ada dengan penulisan berbeda → simpan sebagai nomor lama (alias). v5.22.0: jenis GANTI / ADENDUM = nomor baru kontrak itu. */
AKSI['antrian.alias'] = { izin: 'kontrak.update', ubah: true, fn: function (ctx) {
  var a = Repo.cari('Antrian', String(ctx.payload.id || '')), kid = String(ctx.payload.kid || '');
  wajib_(a && (a.Status === 'BARU' || a.Status === 'MIRIP'), 'Nomor ini sudah diproses.');
  var row = Repo.besarBaca('Kontrak', kid); wajib_(row, 'Kontrak tidak ditemukan.', 'TIDAK_ADA'); cekTerlihat_(ctx, row);
  var jenis = String(ctx.payload.jenis || '');
  if (jenis === 'GANTI') { var rg = gantiKontrak_(ctx, kid, a.NoKontrak); rg.antrian = daftarAntrian_(ctx.payload.saring); return rg; }
  var semuaB = bundleSemua_(), lama = semuaB[kid];
  lama.alias = Repo.semua('KontrakAlias').filter(function (x) { return x.KontrakID === kid; }).map(bersih_);
  if (jenis === 'ADENDUM') { var da = cariNomor_(a.NoKontrakNorm, kid); if (da) throw Repo.galat('DOBEL', 'No. kontrak adendum: ' + pesanDobel_(da)); }
  var hasil = jenis === 'ADENDUM' ? KD.jalankan('kontrak.ubah', lama, { f: {}, adendum: a.NoKontrak }, ctxKD_(ctx)) : KD.jalankan('alias.tambah', lama, { NoAsli: a.NoKontrak, sumber: 'ANTRIAN', catatan: 'dari Antrean ' + a.AntrianID }, ctxKD_(ctx));
  var seq = terapkanHasil_(lama, hasil, ctx);
  Repo.ubah('Antrian', a.AntrianID, { Status: 'DIALIASKAN', KontrakID: kid, DiprosesOleh: ctx.user.Username, DiprosesPada: Repo.sekarang() });
  return { bundle: hasil.bundle, seq: seq, antrian: daftarAntrian_(ctx.payload.saring) };
} };
AKSI['antrian.abaikan'] = { izin: 'kontrak.daftar', ubah: true, fn: function (ctx) {
  var ids = [].concat(ctx.payload.ids || ctx.payload.id || []), alasan = String(ctx.payload.alasan || '').trim();
  wajib_(alasan, 'Alasan wajib diisi (mis. baris total, bukan kontrak).');
  var pilih = {}, ubah = {}, now = Repo.sekarang(); ids.forEach(function (id) { pilih[String(id)] = 1; });
  Repo.semua('Antrian').forEach(function (a) { if (pilih[a.AntrianID] && a.Status === 'BARU') ubah[a.AntrianID] = { Status: 'DIABAIKAN', Catatan: alasan, DiprosesOleh: ctx.user.Username, DiprosesPada: now }; });
  Repo.ubahBanyak('Antrian', ubah);
  catat_(ctx, 'ABAIKAN_ANTRIAN', 'Antrian', ids.length > 200 ? ids.slice(0, 200).join(',') + ', … (' + ids.length + ' nomor)' : ids.join(','), alasan);
  return { antrian: daftarAntrian_(ctx.payload.saring) };
} };

/** v4.7.0: nomor yang diabaikan / bukan FF di Antrian ikut keluar di pencarian (UIC di sheet bisa kembali ke FF). */
function cariAntrian_(ql, qn) {
  var nama = {}; Repo.semua('Target').forEach(function (t) { nama[t.TargetID] = t.Nama; });
  return Repo.semua('Antrian').filter(function (a) {
    if (a.Status !== 'DIABAIKAN' && a.Status !== 'BUKAN_FF') return false;
    var d = {}; try { d = JSON.parse(a.Data || '{}'); } catch (e) { d = {}; }
    var teks = (a.NoKontrak + ' ' + (d.PELANGGAN || '') + ' ' + (d.END_CUSTOMER || '') + ' ' + (d.JUDUL || '') + ' ' + a.AntrianID).toLowerCase();
    return teks.indexOf(ql) >= 0 || (qn.length >= 4 && String(a.NoKontrakNorm).indexOf(qn) >= 0);
  }).slice(0, 20).map(function (a) {
    var d = {}; try { d = JSON.parse(a.Data || '{}'); } catch (e) { d = {}; }
    return { AntrianID: a.AntrianID, NoKontrak: a.NoKontrak, Status: a.Status, Catatan: a.Catatan, NamaTarget: nama[a.TargetID] || a.TargetID, Tab: a.Tab, Baris: a.Baris,
             DiprosesOleh: a.DiprosesOleh, DiprosesPada: a.DiprosesPada, Cust: d.END_CUSTOMER || d.PELANGGAN || '', Uic: d._uic || '' };
  });
}
/** v4.7.0: nomor yang diabaikan / bukan FF dikembalikan ke Antrian (Status BARU) supaya bisa didaftarkan. */
AKSI['antrian.buka'] = { izin: 'kontrak.daftar', ubah: true, fn: function (ctx) {
  var a = Repo.cari('Antrian', String(ctx.payload.id || '')), ket = String(ctx.payload.catatan || '').trim();
  wajib_(a && (a.Status === 'DIABAIKAN' || a.Status === 'BUKAN_FF'), 'Nomor ini tidak sedang diabaikan.');
  Repo.ubah('Antrian', a.AntrianID, { Status: 'BARU', Catatan: 'dikembalikan ke Antrean' + (ket ? ': ' + ket : '') + ' (sebelumnya ' + a.Status + (a.Catatan ? ': ' + a.Catatan : '') + ')', DiprosesOleh: '', DiprosesPada: '' });
  catat_(ctx, 'BUKA_ANTRIAN', 'Antrian', a.AntrianID, a.NoKontrak + (ket ? ' · ' + ket : ''));
  return { antrian: daftarAntrian_(ctx.payload.saring) };
} };

function jumlahAntrian_() { return Repo.semua('Antrian').filter(function (a) { return a.Status === 'BARU' || a.Status === 'MIRIP'; }).length; }
/** F4b.2: nomor mirip → Samakan (dicatat sebagai nomor lama kontrak itu, lewat antrian.alias) atau Beda (masuk Antrian biasa). */
AKSI['antrian.beda'] = { izin: 'kontrak.daftar', ubah: true, fn: function (ctx) {
  var a = Repo.cari('Antrian', String(ctx.payload.id || '')); wajib_(a && a.Status === 'MIRIP', 'Nomor ini sudah diproses.');
  Repo.ubah('Antrian', a.AntrianID, { Status: 'BARU', KontrakID: '', Catatan: 'dikonfirmasi beda dari ' + (a.Catatan || '').replace(/^mirip dengan /, '') });
  catat_(ctx, 'ANTRIAN_BEDA', 'Antrian', a.AntrianID, a.NoKontrak + ' · ' + a.Catatan);
  tutupAntrian_(); Notif.simpan();
  return { antrian: daftarAntrian_(ctx.payload.saring) };
} };

// ---------------- migrasi data F4a.2 (sekali, dipanggil dari Repo.migrasi)
/**
 * - Semua kontrak yang masih "perlu verifikasi" ditandai terverifikasi (verifikasi dihapus).
 * - Kontrak CLOSE → UIC AR.
 * - Pemetaan target: Kendala Umum (atau Kendala Detil) → UPDATE SI; field lama lain dibuang. Terjemahan field lama dibuang.
 * - Config FIELD_WAJIB bawaan lama → bawaan baru (tanpa Populasi, dengan Tahun).
 * - Kolom turunan dihitung ulang (Kendala Umum/Detil kini = label kendala/tahap dan Update detil).
 */
function migrasiF4a2_(catatan, oleh) {
  var rows = Repo.semua('Kontrak'), maks = 1, peta = {}, nVerif = 0, nAR = 0;
  rows.forEach(function (r) { maks = Math.max(maks, r._row); peta[r._row] = r; });
  if (rows.length) {
    var blokV = [], blokU = [];
    for (var i = 2; i <= maks; i++) {
      var r = peta[i];
      if (!r) { blokV.push(['']); blokU.push(['']); continue; }
      var v = String(r.PerluVerifikasi).toUpperCase() === 'TRUE'; if (v) nVerif++;
      var ar = r.StatusKontrak === 'CLOSE' && String(r.UIC || '').trim() !== 'AR'; if (ar) nAR++;
      blokV.push([v ? 'FALSE' : r.PerluVerifikasi]); blokU.push([ar ? 'AR' : r.UIC]);
    }
    if (nVerif) Repo.besarTulisKolom('Kontrak', 'PerluVerifikasi', blokV);
    if (nAR) Repo.besarTulisKolom('Kontrak', 'UIC', blokU);
    if (nVerif || nAR) Repo.lupakan('Kontrak');
  }
  if (nVerif) catatan.push(nVerif + ' kontrak "perlu verifikasi" ditandai terverifikasi');
  if (nAR) catatan.push(nAR + ' kontrak Closed: UIC diganti AR');
  // pemetaan target
  var kol = Repo.semua('TargetKolom').map(bersih_), baru = [], ubahT = [];
  var perT = {}; kol.forEach(function (k) { (perT[k.TargetID] = perT[k.TargetID] || []).push(k); });
  Object.keys(perT).forEach(function (id) {
    var xs = perT[id], adaSI = xs.some(function (k) { return k.Field === 'UPDATE_SI'; });
    var sumber = adaSI ? null : (xs.filter(function (k) { return k.Field === 'KENDALA_UMUM'; })[0] || xs.filter(function (k) { return k.Field === 'KENDALA_DETIL'; })[0]);
    xs.forEach(function (k) {
      if (k === sumber) { baru.push(Object.assign({}, k, { Field: 'UPDATE_SI', Arah: 'TULIS', Terjemah: '' })); ubahT.push(id + ': ' + SKD.infoField(k.Field)[1] + ' → UPDATE SI (' + k.JudulHeader + ')'); return; }
      if (SKD.fieldLama(k.Field)) { ubahT.push(id + ': ' + SKD.infoField(k.Field)[1] + ' dibuang'); return; }
      baru.push(k);
    });
  });
  if (ubahT.length) { Repo.gantiSemua('TargetKolom', baru); catatan.push('Pemetaan target: ' + ubahT.join('; ')); }
  var nl = Repo.semua('TargetNilai').map(bersih_), nl2 = nl.filter(function (x) { return !SKD.fieldLama(x.Field); });
  if (nl2.length !== nl.length) Repo.gantiSemua('TargetNilai', nl2);
  var fw = Repo.cari('Config', 'FIELD_WAJIB');
  if (fw && String(fw.Nilai).replace(/\s/g, '') === 'Customer,EndCustomer,NilaiKontrak,Segment,Populasi,OrderInternal') { Repo.ubah('Config', 'FIELD_WAJIB', { Nilai: KD.FIELD_WAJIB_AWAL }, oleh); catatan.push('FIELD_WAJIB → ' + KD.FIELD_WAJIB_AWAL); }
  var n = rows.length ? hitungUlang_() : 0;
  if (n) catatan.push(n + ' kontrak: Kendala Umum/Detil dihitung ulang (UPDATE SI = kendala atau tahap; update detil)');
}
