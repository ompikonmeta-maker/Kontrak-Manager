/**
 * SKM · Script Penerima — dipasang SEKALI oleh pemilik sheet unit.
 * Semua nama di file ini berawalan skm/SKM_ supaya aman berdampingan dengan script lain di project yang sama.
 * File ini TIDAK punya doGet, jadi web app/dashboard lain di project yang sama tidak terganggu.
 *
 * Pilih SATU cara pasang:
 *  A. Project terpisah (disarankan bila sheet sudah punya script lain):
 *     script.google.com → New project (login sebagai pemilik/editor sheet) → tempel script ini di Code.gs
 *     → isi SKM_SHEET_ID dengan ID sheet (bagian URL di antara /d/ dan /edit).
 *  B. Di sheet itu sendiri: Extensions › Apps Script → klik "+" › Script → beri nama SKM_Penerima → tempel di file BARU itu.
 *     Jangan menghapus atau mengubah file lain. SKM_SHEET_ID boleh dibiarkan kosong.
 *
 * Lalu:
 *  1. Ganti ISI-KODE-RAHASIA dengan kode rahasia dari tim FF. Simpan (Ctrl+S).
 *  2. Pilih fungsi `skmPasang` → Run → izinkan akses (memasang pencatat edit manual di kolom milik FF).
 *  3. Deploy › New deployment › Web app · Execute as: Me · Who has access: Anyone → Deploy
 *     → kirim Web app URL (berakhiran /exec) ke tim FF. Deployment lama (bila ada) tidak perlu diubah.
 *
 * Yang dilakukan script ini:
 *  - Hanya menjawab permintaan yang membawa kode rahasia yang benar.
 *  - Membaca judul kolom dan kolom yang diminta saja (tidak mengirim seluruh sheet).
 *  - Menulis HANYA sel kolom milik FF yang diminta. Tidak pernah menambah/menghapus baris atau kolom,
 *    tidak mengubah format, dan tidak menimpa sel berisi rumus.
 *  - Sebelum menulis, membaca ulang judul kolom dan kolom nomor kontrak; bila ada yang berubah,
 *    seluruh penulisan dibatalkan.
 *  - Mencatat edit manual di kolom milik FF (siapa & kapan) supaya tidak ditimpa SKM.
 */
var SKM_SECRET = 'ISI-KODE-RAHASIA';
var SKM_SHEET_ID = '';      // isi bila script dipasang di project terpisah (cara A)
var SKM_VERSI = 4;
var SKM_MAKS_CATATAN = 300; // catatan edit manual yang disimpan

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return skmKeluar_({ ok: false, kode: 'FORMAT', pesan: 'Permintaan bukan JSON.' }); }
  if (!SKM_SECRET || SKM_SECRET === 'ISI-KODE-RAHASIA') return skmKeluar_({ ok: false, kode: 'BELUM_DIISI', pesan: 'Kode rahasia (SKM_SECRET) di script penerima belum diisi.' });
  if (req.secret !== SKM_SECRET) return skmKeluar_({ ok: false, kode: 'KODE_SALAH', pesan: 'Kode rahasia tidak cocok.' });
  try {
    if (req.aksi === 'info') return skmKeluar_(skmInfo_());
    if (req.aksi === 'baca') return skmKeluar_(skmBaca_(req));
    if (req.aksi === 'ambil') return skmKeluar_(skmAmbil_(req));
    if (req.aksi === 'tulis') return skmKeluar_(skmTulis_(req));
    if (req.aksi === 'edit') return skmKeluar_(skmAmbilEdit_(req));
    return skmKeluar_({ ok: false, kode: 'AKSI', pesan: 'Aksi tidak dikenal: ' + req.aksi });
  } catch (err) {
    return skmKeluar_({ ok: false, kode: 'ERROR', pesan: String(err && err.message || err) });
  }
}

/** Jalankan SEKALI (tombol Run): memasang pencatat edit manual. Aman dijalankan ulang. */
function skmPasang() {
  var ss = skmSs_();
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'skmCatatEdit') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('skmCatatEdit').forSpreadsheet(ss).onEdit().create();
  Logger.log('Pencatat edit manual terpasang untuk "' + ss.getName() + '". Lanjutkan: Deploy › New deployment › Web app.');
}

// ------------------------------------------------------------------ aksi
function skmInfo_() {
  var ss = skmSs_();
  return { ok: true, versi: SKM_VERSI, nama: ss.getName(), id: ss.getId(), zona: ss.getSpreadsheetTimeZone(),
           tabs: ss.getSheets().map(function (sh) { return { nama: sh.getName() }; }),   // nama saja: menghitung baris tiap tab memperlambat Tes koneksi
           pencatat: ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'skmCatatEdit'; }),
           catatan: skmDaftarEdit_().length };
}
/** {tab, header: jumlah baris teratas, dari: baris data pertama, kolom: [c…], formula: [c…], validasi: [c…] (v3: daftar pilihan dropdown)} */
function skmBaca_(req) {
  var sh = skmTab_(req.tab), last = sh.getLastRow(), lastCol = Math.max(sh.getLastColumn(), 1), out = { ok: true, tab: sh.getName(), lastRow: last, lastCol: lastCol, kolom: {}, formula: {} };
  if (req.header) out.header = last ? sh.getRange(1, 1, Math.min(req.header, last), lastCol).getDisplayValues() : [];
  var dari = Number(req.dari) || 2, n = last - dari + 1;
  (req.kolom || []).forEach(function (c) { out.kolom[c] = n > 0 ? sh.getRange(dari, c, n, 1).getDisplayValues().map(function (r) { return r[0]; }) : []; });
  (req.formula || []).forEach(function (c) {
    var f = n > 0 ? sh.getRange(dari, c, n, 1).getFormulas() : [], idx = [];
    f.forEach(function (r, i) { if (r[0]) idx.push(dari + i); });
    out.formula[c] = idx;
  });
  if (req.validasi) out.validasi = {};
  (req.validasi || []).forEach(function (c) { out.validasi[c] = skmDaftarPilihan_(sh, dari, c, n); });
  return out;
}
/** v3 · isi daftar pilihan (dropdown / validasi data) di satu kolom: gabungan semua daftar yang dipakai sel kolom itu. */
function skmDaftarPilihan_(sh, dari, c, n) {
  var jml = Math.max(1, Math.min(n > 0 ? n : 1, 3000)), dv = sh.getRange(dari, c, jml, 1).getDataValidations(), kr = SpreadsheetApp.DataValidationCriteria;
  var out = [], ada = {}, sudah = {};
  dv.forEach(function (r) {
    var v = r[0]; if (!v) return;
    var tipe = v.getCriteriaType(), arg = v.getCriteriaValues() || [], isi = [];
    if (tipe === kr.VALUE_IN_LIST) isi = arg[0] || [];
    else if (tipe === kr.VALUE_IN_RANGE && arg[0]) {
      var kunci = arg[0].getSheet().getName() + '!' + arg[0].getA1Notation(); if (sudah[kunci]) return; sudah[kunci] = 1;
      isi = arg[0].getDisplayValues().reduce(function (a, x) { return a.concat(x); }, []);
    } else return;
    isi.forEach(function (x) { x = String(x).trim(); if (x && !ada[x]) { ada[x] = 1; out.push(x); } });
  });
  return out.slice(0, 200);
}
/**
 * v2 · satu panggilan untuk Cek saja: cari baris judul & kolom lewat JUDUL, saring baris (mis. UIC berisi "FF"),
 * kirim hanya kolom yang diminta untuk baris yang lolos. {tab, hdrRow, kolom: [{f, arah, judul, alias}], filter: {judul, teks: []}}
 */
function skmAmbil_(req) {
  var t0 = Date.now(), ms = {};
  var ss = skmSs_(), tabs = ss.getSheets().map(function (x) { return x.getName(); }), sh = req.tab ? ss.getSheetByName(req.tab) : null;
  if (!sh) return { ok: true, tabs: tabs, tabTidakAda: true };
  var last = sh.getLastRow(), lastCol = Math.max(sh.getLastColumn(), 1), out = { ok: true, tabs: tabs, tab: sh.getName(), lastRow: last, err: [], warn: [], pos: {}, rows: [], luar: [] };
  ms.buka = Date.now() - t0;
  var top = last ? sh.getRange(1, 1, Math.min(15, last), lastCol).getDisplayValues() : [], kol = req.kolom || [];
  ms.judul = Date.now() - t0 - ms.buka;
  out.ms = ms;
  var cari = function (k) { return [skmNormHeader_(k.judul)].concat(String(k.alias || '').split(',').map(skmNormHeader_)).filter(function (x) { return x; }); };
  var kunci = kol.filter(function (k) { return k.arah === 'KUNCI'; })[0];
  if (!kunci) return { ok: false, kode: 'FORMAT', pesan: 'Kolom kunci tidak dikirim.' };
  var ck = cari(kunci), hdr = Number(req.hdrRow) || 0;
  var adaKunci = function (row) { return (row || []).filter(function (v) { return ck.indexOf(skmNormHeader_(v)) >= 0; }).length === 1; };
  if (!hdr || !adaKunci(top[hdr - 1])) { hdr = 0; for (var i = 0; i < top.length; i++) if (adaKunci(top[i])) { hdr = i + 1; break; } }
  out.hdrRow = hdr;
  if (!hdr) { out.err.push('Header "' + kunci.judul + '" tidak ditemukan (atau lebih dari sekali) di 15 baris teratas'); return out; }
  var hs = top[hdr - 1].map(skmNormHeader_), semua = kol.slice();
  if (req.filter && req.filter.judul) semua.push({ f: '__FILTER', arah: 'KUNCI', judul: req.filter.judul });
  semua.forEach(function (k) {
    var c = cari(k), cs = []; hs.forEach(function (h, j) { if (h && c.indexOf(h) >= 0) cs.push(j + 1); });
    if (cs.length === 1) { out.pos[k.f] = cs[0]; return; }
    var pesan = cs.length ? 'Header "' + k.judul + '" ditemukan lebih dari sekali (kolom ' + cs.map(skmHuruf_).join(', ') + ')' : 'Header "' + k.judul + '" tidak ditemukan';
    (k.arah === 'BACA' ? out.warn : out.err).push(pesan);
  });
  out.header = top[hdr - 1];
  if (out.err.length) return out;
  var dari = hdr + 1, n = last - hdr;
  if (n <= 0) return out;
  // v4 · baca semua kolom yang dipakai dalam SATU blok (lebih cepat dari satu panggilan per kolom); bila terlalu lebar, per kolom
  var cs = Object.keys(out.pos).map(function (f) { return out.pos[f]; }), c0 = Math.min.apply(null, cs), c1 = Math.max.apply(null, cs), blok = null, t1 = Date.now();
  if (c1 - c0 + 1 <= 80) blok = sh.getRange(dari, c0, n, c1 - c0 + 1).getDisplayValues();
  var bacaKol = function (c) { return blok ? blok.map(function (x) { return x[c - c0]; }) : sh.getRange(dari, c, n, 1).getDisplayValues().map(function (x) { return x[0]; }); };
  var kv = bacaKol(out.pos[kunci.f]), fv = out.pos.__FILTER ? bacaKol(out.pos.__FILTER) : null, teks = ((req.filter || {}).teks || []).map(function (x) { return String(x).toUpperCase(); });
  var lolos = [];
  kv.forEach(function (v, i) {
    if (!String(v).trim()) return;
    if (fv && !teks.some(function (x) { return String(fv[i]).toUpperCase().indexOf(x) >= 0; })) { out.luar.push({ r: dari + i, kunci: v, fv: fv[i] }); return; }
    lolos.push(i);
  });
  var nilai = {}, rumus = {};
  kol.forEach(function (k) { if (k.arah === 'KUNCI' || !out.pos[k.f]) return; nilai[k.f] = bacaKol(out.pos[k.f]); });
  ms.data = Date.now() - t1; t1 = Date.now();
  // rumus hanya untuk kolom TULIS, juga satu blok
  var ct = kol.filter(function (k) { return k.arah === 'TULIS' && out.pos[k.f]; }).map(function (k) { return out.pos[k.f]; });
  if (ct.length) {
    var r0 = Math.min.apply(null, ct), r1 = Math.max.apply(null, ct), fb = r1 - r0 + 1 <= 80 ? sh.getRange(dari, r0, n, r1 - r0 + 1).getFormulas() : null;
    kol.forEach(function (k) { if (k.arah !== 'TULIS' || !out.pos[k.f]) return; var c = out.pos[k.f];
      rumus[k.f] = fb ? fb.map(function (x) { return !!x[c - r0]; }) : sh.getRange(dari, c, n, 1).getFormulas().map(function (x) { return !!x[0]; }); });
  }
  ms.rumus = Date.now() - t1;
  lolos.forEach(function (i) {
    var row = { r: dari + i, kunci: kv[i], v: {}, fm: [] };
    Object.keys(nilai).forEach(function (f) { row.v[f] = nilai[f][i]; if (rumus[f] && rumus[f][i]) row.fm.push(f); });
    if (fv) row.fv = fv[i];
    out.rows.push(row);
  });
  ms.total = Date.now() - t0;
  return out;
}

/**
 * {tab, hdrRow, harap: [{c, judul}], kunci: {c, baris: {r: normKey}}, sel: [{r, c, v}]}
 * Dikunci; judul & kunci dibaca ulang; bila berubah → seluruh tab dibatalkan. Sel berformula dilewati.
 */
function skmTulis_(req) {
  var lock = LockService.getDocumentLock() || LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sh = skmTab_(req.tab), lastCol = Math.max(sh.getLastColumn(), 1), hdr = sh.getRange(req.hdrRow, 1, 1, lastCol).getDisplayValues()[0];
    var normH = hdr.map(skmNormHeader_), salah = [];
    (req.harap || []).forEach(function (h) {
      var n = skmNormHeader_(h.judul), di = normH[h.c - 1], jml = normH.filter(function (x) { return x === n; }).length;
      if (di !== n) salah.push('kolom ' + skmHuruf_(h.c) + ' seharusnya "' + h.judul + '", sekarang "' + (hdr[h.c - 1] || '') + '"');
      else if (jml > 1) salah.push('judul "' + h.judul + '" ada lebih dari satu');
    });
    if (salah.length) return { ok: false, kode: 'KOLOM_BERUBAH', pesan: 'Judul kolom berubah: ' + salah.join('; ') + '. Tidak ada yang ditulis.' };
    var rows = Object.keys((req.kunci || {}).baris || {}).map(Number);
    if (rows.length) {
      var r0 = Math.min.apply(null, rows), r1 = Math.max.apply(null, rows), kv = sh.getRange(r0, req.kunci.c, r1 - r0 + 1, 1).getDisplayValues(), geser = [];
      rows.forEach(function (r) { if (skmNormKey_(kv[r - r0][0]) !== req.kunci.baris[r]) geser.push(r); });
      if (geser.length) return { ok: false, kode: 'URUTAN_BERUBAH', pesan: 'Urutan baris berubah (baris ' + geser.slice(0, 5).join(', ') + (geser.length > 5 ? ', …' : '') + '). Tidak ada yang ditulis; coba lagi.' };
    }
    // lewati sel berformula; kelompokkan per nilai supaya satu panggilan per nilai
    var perKolom = {}, dilewati = [], grup = {}, n = 0;
    (req.sel || []).forEach(function (x) { (perKolom[x.c] = perKolom[x.c] || []).push(x); });
    Object.keys(perKolom).forEach(function (c) {
      var xs = perKolom[c], a = Math.min.apply(null, xs.map(function (x) { return x.r; })), b = Math.max.apply(null, xs.map(function (x) { return x.r; }));
      var f = sh.getRange(a, Number(c), b - a + 1, 1).getFormulas();
      xs.forEach(function (x) {
        if (f[x.r - a][0]) { dilewati.push({ r: x.r, c: x.c, alasan: 'FORMULA' }); return; }
        var key = String(x.v); (grup[key] = grup[key] || []).push(skmHuruf_(x.c) + x.r);
      });
    });
    Object.keys(grup).forEach(function (v) {
      for (var i = 0; i < grup[v].length; i += 500) { sh.getRangeList(grup[v].slice(i, i + 500)).setValue(v); }
      n += grup[v].length;
    });
    if (req.pantau) PropertiesService.getScriptProperties().setProperty('PANTAU', JSON.stringify(req.pantau));
    return { ok: true, ditulis: n, dilewati: dilewati };
  } finally { lock.releaseLock(); }
}
/** Edit manual sejak waktu tertentu (ISO). */
function skmAmbilEdit_(req) {
  var sejak = String(req.sejak || '');
  return { ok: true, edit: skmDaftarEdit_().filter(function (e) { return e.w > sejak; }) };
}

// ------------------------------------------------------------------ pencatat edit manual (trigger onEdit terpasang)
function skmCatatEdit(e) {
  try {
    var p = JSON.parse(PropertiesService.getScriptProperties().getProperty('PANTAU') || 'null');
    if (!p || !e || !e.range) return;
    var sh = e.range.getSheet(), hdrRow = (p.hdr || {})[sh.getName()] || p.hdrDefault;
    if (!hdrRow || e.range.getRow() <= hdrRow) return;
    var judul = (p.judul || []).map(skmNormHeader_), c0 = e.range.getColumn(), nc = e.range.getNumColumns();
    var hdr = sh.getRange(hdrRow, c0, 1, nc).getDisplayValues()[0], oleh = '';
    try { oleh = e.user && e.user.getEmail ? e.user.getEmail() : ''; } catch (x) { oleh = ''; }
    var props = PropertiesService.getScriptProperties(), seq = Number(props.getProperty('E_SEQ') || 0), banyak = e.range.getNumRows() > 1 || nc > 1;
    for (var i = 0; i < nc; i++) {
      if (judul.indexOf(skmNormHeader_(hdr[i])) < 0) continue;
      seq++;
      props.setProperty('E_' + seq, JSON.stringify({ w: new Date().toISOString(), tab: sh.getName(), r: e.range.getRow(), n: e.range.getNumRows(), c: c0 + i, judul: hdr[i],
        lama: banyak ? '' : String(e.oldValue == null ? '' : e.oldValue), baru: banyak ? '(banyak sel)' : String(e.value == null ? '' : e.value), oleh: oleh }));
      props.deleteProperty('E_' + (seq - SKM_MAKS_CATATAN));
    }
    props.setProperty('E_SEQ', String(seq));
  } catch (err) { /* pencatat tidak boleh mengganggu pengguna sheet */ }
}
function skmDaftarEdit_() {
  var all = PropertiesService.getScriptProperties().getProperties(), out = [];
  Object.keys(all).forEach(function (k) { if (/^E_\d+$/.test(k)) { try { out.push(JSON.parse(all[k])); } catch (x) { /* abaikan */ } } });
  return out.sort(function (a, b) { return a.w < b.w ? -1 : 1; });
}

// ------------------------------------------------------------------ bantuan
function skmSs_() { return SKM_SHEET_ID ? SpreadsheetApp.openById(SKM_SHEET_ID) : SpreadsheetApp.getActive(); }
function skmTab_(nama) { var sh = skmSs_().getSheetByName(nama); if (!sh) throw new Error('Tab "' + nama + '" tidak ada.'); return sh; }
function skmNormHeader_(v) { return String(v == null ? '' : v).normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]+/g, ''); }
function skmNormKey_(x) { return String(x == null ? '' : x).normalize('NFKC').toUpperCase().replace(/[‐-―−]/g, '-').replace(/\s+/g, '').replace(/\.+$/, ''); }
function skmHuruf_(c) { var r = ''; while (c > 0) { var m = (c - 1) % 26; r = String.fromCharCode(65 + m) + r; c = Math.floor((c - 1) / 26); } return r; }
function skmKeluar_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
