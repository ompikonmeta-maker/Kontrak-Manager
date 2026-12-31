/**
 * F4b · Sinkron otomatis tiap 15 menit (§8.1) dan pemeriksaan pagi Perlu Perhatian (§5.6 → notif ke PIC).
 * Pemicu waktu "sinkronOtomatis" dipasang oleh setup() (atau dari halaman Google Sheet). Berjalan sebagai pemilik project (akun FF).
 * Per target: mode UPDATE (menulis seperti tombol Update), CEK (hanya membaca: Antrian, alarm, notif, data sheet), MATI.
 * Sheet hanya diproses bila ada yang berubah: data kontrak di SKM, edit baru di sheet (pencatat edit), status error/ditahan,
 * atau sudah ≥ 6 jam sejak Cek terakhir (menemukan nomor baru & perubahan kolom data).
 */
var BATAS_PUTARAN_MS_ = 270000;   // berhenti sebelum batas 6 menit Apps Script; sisanya di putaran berikutnya

function jamWib_() { var d = new Date(Date.now() + 7 * 3600000); return { hm: ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2), hari: d.getUTCDay() }; }
function aturJam_() {
  var m = String(Repo.config('SINKRON_JAM', '07:00-20:00')).match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/), p = function (h, mm) { return ('0' + h).slice(-2) + ':' + mm; };
  return { dari: m ? p(m[1], m[2]) : '07:00', sampai: m ? p(m[3], m[4]) : '20:00', hari: String(Repo.config('SINKRON_HARI', 'SETIAP')).toUpperCase() === 'KERJA' ? 'KERJA' : 'SETIAP' };
}
function dalamJam_() {
  var a = aturJam_(), j = jamWib_();
  if (a.hari === 'KERJA' && (j.hari === 0 || j.hari === 6)) return false;
  return j.hm >= a.dari && j.hm < a.sampai;
}
function pemicuSinkron_() { return ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'sinkronOtomatis'; }); }
function pasangPemicuSinkron_() {
  if (pemicuSinkron_().length) return false;
  ScriptApp.newTrigger('sinkronOtomatis').timeBased().everyMinutes(15).create();
  return true;
}
function statusOtomatis_() {
  var a = aturJam_(), t = null; try { t = JSON.parse(PropertiesService.getScriptProperties().getProperty('AUTO_TERAKHIR') || 'null'); } catch (e) { t = null; }
  var pem = false; try { pem = pemicuSinkron_().length > 0; } catch (e) { pem = false; }
  return { aktif: Domain.bool(Repo.config('SINKRON_OTOMATIS', 'TRUE')), jam: a.dari + '-' + a.sampai, hari: a.hari, pemicu: pem, terakhir: t, dalamJam: dalamJam_(), cekSajaHari: Domain.num(Repo.config('CEK_SAJA_HARI', '2'), 2) };
}

/** Handler pemicu waktu (tiap 15 menit). Juga bisa dijalankan dari editor untuk mencoba. */
function sinkronOtomatis() { return putaranOtomatis_(false); }
function putaranOtomatis_(paksa) {
  if (!Repo.siap()) return null;
  Repo.label('sinkron otomatis' + (paksa ? ' (dijalankan manual)' : ''));
  try { Repo.pastikanMigrasi(); } catch (e) { console.error('Migrasi: ' + e.message); }
  var props = PropertiesService.getScriptProperties(), mulai = Date.now(), jalan = Number(props.getProperty('AUTO_JALAN') || 0);
  if (jalan && mulai - jalan < 10 * 60000) return { lewat: 'putaran lain masih berjalan' };
  props.setProperty('AUTO_JALAN', String(mulai));
  var hasil = { waktu: Repo.sekarang(), sheet: [], dicek: 0, diupdate: 0, sel: 0, ms: 0 };
  try {
    if (!paksa && !Domain.bool(Repo.config('SINKRON_OTOMATIS', 'TRUE'))) { hasil.catatan = 'sinkron otomatis dimatikan'; return hasil; }
    if (!paksa && !dalamJam_()) { hasil.catatan = 'di luar jam aktif'; return hasil; }
    try { var sc = scanHarian_(false); if (sc) hasil.scan = sc; } catch (e) { console.error('Scan harian: ' + (e.stack || e.message)); Notif.lupakan(); }
    Repo.semua('Target').map(bersih_).forEach(function (t) {
      var mode = t.Otomatis || 'CEK', baris = { id: t.TargetID, nama: t.Nama, mode: mode };
      if (!Domain.bool(t.Aktif) || mode === 'MATI') return;
      if (Date.now() - mulai > BATAS_PUTARAN_MS_) { baris.st = 'NANTI'; hasil.sheet.push(baris); return; }
      if (mode === 'CEK' && t.CekSampai && Repo.sekarang() >= t.CekSampai) Repo.kunci(function () {
        Notif.kirim({ jenis: 'MODE_CEK', kunci: 'MODE|' + t.TargetID, untuk: Notif.admin(), tid: t.TargetID, judul: t.Nama + ': ganti sinkron otomatis ke Tulis ke sheet?',
          pesan: t.Nama + ' sudah ' + Repo.config('CEK_SAJA_HARI', '2') + ' hari dicek otomatis (Cek saja, tidak menulis). Bila hasilnya sudah benar, ganti mode Otomatis ke Tulis ke sheet di menu Sheet unit.' });
        Notif.simpan();
      });
      var c = targetLengkap_(t.TargetID); if (!c.secret) return;
      var sejakCek = t.TerakhirCek ? (Date.now() - new Date(t.TerakhirCek.replace(' ', 'T') + '+07:00').getTime()) / 3600000 : 99;
      var perlu = Number(t.SeqCek === '' ? -1 : t.SeqCek) < Repo.dataSeq() || sejakCek >= 6 || ['ERROR', 'ALARM', 'BARU'].indexOf(t.StatusTerakhir) >= 0 || !!t.TabBaru, edit = null;
      if (!perlu) {
        try { var e = panggilPenerima_(c.t.WebAppUrl, c.secret, 'edit', { sejak: c.t.EditSejak || '' }); if ((e.edit || []).length) { perlu = true; edit = e.edit; } }
        catch (x) { perlu = true; }
      }
      if (!perlu) { baris.st = 'LEWAT'; hasil.sheet.push(baris); return; }
      var t0 = Date.now();
      try {
        if (mode === 'UPDATE') { var u = updateTarget_(t.TargetID, 'otomatis', { edit: edit }); baris.st = u.ditahan || u.batalTulis ? 'DITAHAN' : 'UPDATE'; baris.sel = u.ditulis || 0; hasil.diupdate++; hasil.sel += baris.sel; }
        else { c.editAwal = edit; cekTarget_(c, 'otomatis'); baris.st = 'CEK'; hasil.dicek++; }
      } catch (e2) { baris.st = 'GAGAL'; baris.pesan = String(e2.message).slice(0, 200); }
      baris.ms = Date.now() - t0; hasil.sheet.push(baris);
    });
    return hasil;
  } finally {
    hasil.ms = Date.now() - mulai;
    props.setProperty('AUTO_TERAKHIR', JSON.stringify(hasil).slice(0, 8000));
    props.deleteProperty('AUTO_JALAN');
    try { Repo.flushLog(); } catch (e) { /* abaikan */ }
  }
}

var LABEL_WAJIB_ = { Customer: 'Customer', EndCustomer: 'End customer', TahunProject: 'Tahun', NilaiKontrak: 'Nilai kontrak', Segment: 'Segment', OrderInternal: 'SO/MI', Populasi: 'Populasi', JudulKontrak: 'Judul' };
var WAJIB_KE_SHEET_ = { Customer: 'PELANGGAN', EndCustomer: 'END_CUSTOMER', TahunProject: 'TAHUN', NilaiKontrak: 'NILAI', Segment: 'SEGMENT', OrderInternal: 'NO_ORDER', JudulKontrak: 'JUDUL' };
/**
 * Sekali sehari (putaran pertama ≥ 07:00): kontrak yang masuk Perlu Perhatian / perlu dilengkapi.
 * v5.4.0: tiap hal dicatat diam-diam (Dibaca = RINGKAS, tidak tampil di lonceng; hanya ingatan "sudah pernah masuk", hilang sendiri bila
 * beres). Tiap orang dapat SATU notif per hari "Ringkasan pagi" berisi jumlah kontrak yang baru masuk, bukan 1 notif per kontrak per masalah.
 */
function scanHarian_(paksa) {
  var props = PropertiesService.getScriptProperties(), now = Repo.sekarang(), hari = now.slice(0, 10);
  if (!paksa && (props.getProperty('SCAN_HARIAN') === hari || jamWib_().hm < '07:00')) return null;
  try { bersihkanDraf_(); } catch (e) { console.error('Bersihkan draft: ' + e.message); }   // v5.16.0
  Repo.label('scan pagi Perlu Perhatian');
  return Repo.kunci(function () {
    var m = bundleSemua_(), ref = KD.siapkanRef(refRaw_()), cfg = Repo.semuaConfig(), kendBatas = Domain.num(cfg.KENDALA_BATAS_HARI, 14);
    var nama = {}; Repo.semua('Target').forEach(function (t) { nama[t.TargetID] = t.Nama; });
    var hint = {}; Repo.semua('DataUnit').forEach(function (d) { var o = {}; try { o = JSON.parse(d.Data || '{}'); } catch (e) { return; } var x = hint[d.KontrakID] = hint[d.KontrakID] || {}; Object.keys(o.b || {}).forEach(function (f) { if (String(o.b[f]).trim() && !x[f]) x[f] = [String(o.b[f]).trim(), nama[d.TargetID] || d.TargetID]; }); });
    var cur = {}, per = {}, n = 0, pengatur = Notif.izin('pic.atur');
    var tambah = function (o) {
      cur[o.kunci] = 1; o.diam = true;
      o.saatBaru = function (u) { var p = per[u] = per[u] || { pp: {}, lk: {}, np: {} }; p[o.jenis === 'PERLU_LENGKAP' ? 'lk' : /\|PIC$/.test(o.kunci) ? 'np' : 'pp'][o.kid] = 1; };
      n += Notif.kirim(o);
    };
    Object.keys(m).forEach(function (kid) {
      var b = m[kid], k = b.k; if (KD.bool(k.Arsip) || k.StatusKontrak === 'CLOSE') return;
      var pic = Notif.pic(k.PIC), cust = k.EndCustomer || k.NamaPelanggan || k.JudulKontrak || '';
      var ikut = !!KD.t(k.IndukID);   // v5.21.3: umur BAST & kendala kontrak yang ikut kelompok / preceding sudah diwakili induknya
      if (!ikut) KD.bastOpen(b, ref).forEach(function (x) {
        var h = KD.hariSejak(x.TglTahapMulai, hari), t = ref.T[x.KodeTahap], bt = t ? t.BatasAgingHari : 14;
        if (h !== null && h > bt && pic.length) tambah({ jenis: 'PERLU_PERHATIAN', kunci: 'PP|' + kid + '|AGING|' + x.BASTID + '|' + x.KodeTahap, untuk: pic, kid: kid, judul: 'Kontrak Anda masuk Perlu Perhatian',
          pesan: k.NoKontrak + ' · ' + cust + ' · ' + x.BASTID + ' di ' + (t ? t.Label : x.KodeTahap) + ' ' + h + ' hari (batas ' + bt + ').' });
      });
      if (!ikut) KD.kendalaAktif(b).forEach(function (x) {
        var h = KD.hariSejak(x.Mulai, hari) || 0, kj = ref.KD[x.Jenis];
        if (h > kendBatas && pic.length) tambah({ jenis: 'PERLU_PERHATIAN', kunci: 'PP|' + kid + '|KEND|' + x.KendalaID, untuk: pic, kid: kid, judul: 'Kontrak Anda masuk Perlu Perhatian',
          pesan: k.NoKontrak + ' · ' + cust + ' · kendala ' + (kj ? kj.Label : x.Jenis) + ' aktif ' + h + ' hari (batas ' + kendBatas + ').' });
      });
      if (!k.PIC && pengatur.length) tambah({ jenis: 'PERLU_PERHATIAN', kunci: 'PP|' + kid + '|PIC', untuk: pengatur, kid: kid, judul: 'Kontrak Open tanpa PIC', pesan: k.NoKontrak + ' · ' + cust + '. Atur PIC di Perlu Perhatian.' });
      var kurang = KD.fieldKurang(b, cfg);
      if (kurang.length && pic.length) {
        var dari = kurang.map(function (f) { var h = (hint[kid] || {})[WAJIB_KE_SHEET_[f]]; return h ? (LABEL_WAJIB_[f] || f) + ' "' + h[0] + '" (' + h[1] + ')' : ''; }).filter(Boolean);
        tambah({ jenis: 'PERLU_LENGKAP', kunci: 'LK|' + kid + '|' + kurang.join(','), untuk: pic, kid: kid, judul: 'Data kontrak perlu dilengkapi',
          pesan: k.NoKontrak + ' · ' + cust + ' · kosong: ' + kurang.map(function (f) { return LABEL_WAJIB_[f] || f; }).join(', ') + '.' + (dari.length ? ' Sheet unit punya isinya: ' + dari.join(', ') + ' → Salin ke SKM di tab Sheet unit.' : ''),
          data: { kurang: kurang } });
      }
    });
    Notif.selesai(function (x) { return (x.Jenis === 'PERLU_PERHATIAN' || x.Jenis === 'PERLU_LENGKAP') && !cur[x.Kunci]; });
    var jml = function (o) { return Object.keys(o).length; }, kirim = 0;
    Object.keys(per).forEach(function (u) {
      var p = per[u], bagian = [];
      if (jml(p.pp)) bagian.push(jml(p.pp) + ' kontrak Anda masuk Perlu Perhatian');
      if (jml(p.np)) bagian.push(jml(p.np) + ' kontrak Open tanpa PIC');
      if (jml(p.lk)) bagian.push(jml(p.lk) + ' kontrak perlu dilengkapi');
      if (!bagian.length) return;
      kirim += Notif.kirim({ jenis: 'RINGKASAN', kunci: 'RINGKAS|' + u + '|' + hari, untuk: [u], judul: 'Ringkasan pagi',
        pesan: 'Pagi ini ' + bagian.join(' · ') + '. Daftarnya di Perlu Perhatian.', data: { pp: jml(p.pp), np: jml(p.np), lk: jml(p.lk) } });
    });
    if (!Repo.meta('F4B_SCAN_AWAL')) Repo.setMeta('F4B_SCAN_AWAL', now);
    Notif.simpan();
    props.setProperty('SCAN_HARIAN', hari);
    return { hal: n, ringkasan: kirim };
  }, 60000);
}

AKSI['otomatis.atur'] = { izin: 'target.kelola', ubah: true, fn: function (ctx) {
  var p = ctx.payload, ubah = [];
  var set = function (key, nilai) { var r = Repo.cari('Config', key); if (r && r.Nilai === nilai) return; if (r) Repo.ubah('Config', key, { Nilai: nilai }, ctx.user.Username); else Repo.tambah('Config', { Key: key, Nilai: nilai, UpdatedBy: ctx.user.Username }); ubah.push(key + '=' + nilai); };
  if (p.aktif !== undefined) set('SINKRON_OTOMATIS', p.aktif ? 'TRUE' : 'FALSE');
  if (p.jam !== undefined) { wajib_(/^\d{2}:\d{2}-\d{2}:\d{2}$/.test(String(p.jam)), 'Jam aktif harus berbentuk 07:00-20:00.'); set('SINKRON_JAM', String(p.jam)); }
  if (p.hari !== undefined) set('SINKRON_HARI', p.hari === 'KERJA' ? 'KERJA' : 'SETIAP');
  var baru = false; try { baru = pasangPemicuSinkron_(); } catch (e) { throw Repo.galat('IZIN_GOOGLE', 'Pemicu sinkron otomatis belum bisa dipasang: ' + e.message + '. Jalankan setup() dari editor Apps Script.'); }
  if (ubah.length || baru) catat_(ctx, 'ATUR_OTOMATIS', 'Config', 'SINKRON_OTOMATIS', ubah.join(', ') + (baru ? ' · pemicu 15 menit dipasang' : ''));
  return { otomatis: statusOtomatis_() };
} };
/** Jalankan satu putaran sekarang (abaikan jam aktif) — untuk mencoba dan untuk uji. */
AKSI['otomatis.jalankan'] = { izin: 'target.kelola', fn: function (ctx) {
  var h = putaranOtomatis_(true);
  catat_(ctx, 'JALANKAN_OTOMATIS', 'Target', '—', h && h.sheet ? h.sheet.map(function (x) { return x.nama + ': ' + x.st; }).join(', ') : JSON.stringify(h));
  return { hasil: h, otomatis: statusOtomatis_(), targets: daftarTargetKlien_(true) };
} };
AKSI['scan.jalankan'] = { izin: 'target.kelola', fn: function (ctx) { var h = scanHarian_(true); catat_(ctx, 'SCAN_PERHATIAN', 'Notifikasi', '—', JSON.stringify(h)); return h; } };
