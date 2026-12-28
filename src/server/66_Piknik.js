/**
 * v5.15.0 · Login piknik: gambar & suara dari file HTML "piknik" di project ini, dan cuaca dari BMKG.
 * Dua aksi publik (dipakai sebelum login). Isinya hanya berkas gambar/suara dan prakiraan cuaca umum; tidak ada data SKM.
 */
var CUACA_URL = 'https://www.bmkg.go.id/publik/cuaca/31.74.03.1005';   // Kelurahan Kuningan Barat (Telkom Landmark Tower). Alamat lama api.bmkg.go.id dialihkan ke sini
var PIKNIK_BAGIAN = ['inti', 'cerah', 'senja', 'hujan', 'suara', 'suara-cerah', 'suara-senja', 'suara-hujan'];

/** Isi file piknik.html; '' bila filenya belum ditambahkan. */
function piknikFile_() {
  try { return HtmlService.createTemplateFromFile('piknik').getRawContent() || ''; } catch (e) { return ''; }
}
/** 'ADA' | 'BEDA' (berkas dari versi lain) | 'BELUM' */
function piknikStatus_(isi) {
  var v = (String(isi).slice(0, 400).match(/versi:([0-9a-f]+)/) || [])[1];
  return !v ? 'BELUM' : v === PIKNIK_VERSI && isi.indexOf('<!--SELESAI-->') > 0 ? 'ADA' : 'BEDA';
}
/** Untuk halaman login: versi bila siap dipakai. Hanya jawaban "ada" yang diingat, jadi file yang baru dipasang langsung dikenal. */
function piknikInfo_() {
  var c = CacheService.getScriptCache(), k = 'piknik:' + APP.VERSI + ':' + PIKNIK_VERSI, ada = c.get(k) === '1';
  if (!ada && piknikStatus_(piknikFile_()) === 'ADA') { ada = true; c.put(k, '1', 21600); }
  return { versi: ada ? PIKNIK_VERSI : '', slot: cuacaSimpanan_() };
}
/** Bagian yang diminta, sebagai teks JSON (dibaca di browser). */
function piknikAmbil_(nama) {
  var daftar = (Array.isArray(nama) ? nama : []).filter(function (n, i, a) { return PIKNIK_BAGIAN.indexOf(n) >= 0 && a.indexOf(n) === i; });
  wajib_(daftar.length, 'Bagian piknik tidak dikenal.', 'TIDAK_VALID');
  var f = piknikFile_(); wajib_(piknikStatus_(f) === 'ADA', 'File piknik belum dipasang atau versinya berbeda.', 'PIKNIK_BELUM');
  var isi = {};
  daftar.forEach(function (n) {
    var a = f.indexOf('<pre data-b="' + n + '">'); if (a < 0) return;
    a = f.indexOf('>', a) + 1; isi[n] = f.slice(a, f.indexOf('</pre>', a)).replace(/\s+/g, '');
  });
  return { versi: PIKNIK_VERSI, isi: isi };
}
/** Baris untuk catatan setup(). */
function piknikCatatan_() {
  var s = piknikStatus_(piknikFile_());
  return s === 'ADA' ? 'Login piknik: file piknik terpasang.'
    : s === 'BEDA' ? 'Login piknik: isi file piknik tidak lengkap atau dari versi lain. Tempel ulang piknik.html dari halaman pasang. Sementara itu login memakai tongkat / kucing.'
    : 'Login piknik: file "piknik" belum ada (+ › HTML, beri nama piknik, tempel isinya). Sementara itu login memakai tongkat / kucing.';
}

/** Prakiraan BMKG → [[ms mulai, 1 bila hujan], …] untuk ±36 jam ke depan. Bentuk jawaban yang tidak dikenal → []. */
function cuacaSlot_(json, kini) {
  var h = [], batas = kini + 36 * 3600000;
  (function gali(x) {
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x)) { x.forEach(gali); return; }
    if (x.weather === undefined && x.weather_desc === undefined) { if (x.data || x.cuaca) { gali(x.data); gali(x.cuaca); } return; }
    var t = x.utc_datetime ? Date.parse(String(x.utc_datetime).replace(' ', 'T') + 'Z') : x.local_datetime ? Date.parse(String(x.local_datetime).replace(' ', 'T') + '+07:00') : Date.parse(x.datetime);
    if (!t || t + 3 * 3600000 < kini || t > batas) return;
    h.push([t, Number(x.weather) >= 60 || /hujan|petir/i.test(String(x.weather_desc || '')) ? 1 : 0]);   // kode BMKG: 60 ke atas = hujan / hujan petir
  })(json);
  return h.sort(function (a, b) { return a[0] - b[0]; });
}
function cuacaSimpanan_() { var s = CacheService.getScriptCache().get('cuaca'); return s ? JSON.parse(s) : null; }
/** Simpanan 3 jam; gagal diingat 15 menit supaya login tidak berulang kali menunggu BMKG. */
function cuaca_() {
  var s = cuacaSimpanan_(); if (s) return s;
  var slot = [];
  try {
    var r = UrlFetchApp.fetch(CUACA_URL, { muteHttpExceptions: true });
    if (r.getResponseCode() === 200) slot = cuacaSlot_(JSON.parse(r.getContentText()), Date.now());
    else console.warn('Cuaca BMKG: kode ' + r.getResponseCode());
  } catch (e) { console.warn('Cuaca BMKG: ' + e.message); }
  CacheService.getScriptCache().put('cuaca', JSON.stringify(slot), slot.length ? 10800 : 900);
  return slot;
}
