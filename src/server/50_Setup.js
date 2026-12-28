/**
 * Dijalankan dari editor Apps Script (pilih fungsi → Run). Hasilnya tampil di Execution log.
 */

/** Sekali saat pemasangan: membuat database, migrasi skema, isi awal, dan admin awal. Aman dijalankan ulang. */
function setup() {
  pastikanIzin_();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Ada proses lain yang sedang berjalan' + (Repo.pemegangKunci() ? ' (' + Repo.pemegangKunci() + ')' : '') + '. Coba lagi sebentar.');
  Repo.label('setup()'); Repo.tandaiKunci();
  try {
    var props = PropertiesService.getScriptProperties(), id = props.getProperty('DB_ID');
    if (id) {
      try { SpreadsheetApp.openById(id); }
      catch (e) { throw new Error('Database tersimpan (DB_ID) tidak bisa dibuka: ' + e.message + '. Bila memang ingin membuat database baru, hapus properti DB_ID di Project Settings › Script properties.'); }
      console.log('Database sudah ada. Memeriksa migrasi skema …');
    } else {
      Repo.buatDatabase();
      console.log('Membuat file database "' + APP.NAMA_DB + '" di My Drive akun ini …  OK');
    }
    var langkah = Repo.migrasi('setup()');
    langkah.forEach(function (l) { console.log('  ' + l); });
    if (!langkah.length) console.log('  Skema sudah versi terbaru (v' + APP.SKEMA + ').');
    rapikanFolder_();

    if (!Repo.semua('Users').length) {
      var pw = buatAdmin_('admin', 'Admin awal', 'setup()');
      Repo.tulisLog({ user: 'sistem', aksi: 'SETUP', entitas: '_Meta', id: APP.NAMA_DB, catatan: 'database & admin awal dibuat' });
      console.log('Admin awal dibuat →  username: admin   password sementara: ' + pw);
      console.log('  Simpan password ini sekarang. Tidak ditampilkan lagi; wajib diganti saat login pertama.');
    } else {
      console.log('User sudah ada; admin awal tidak dibuat ulang. Lupa password admin? Jalankan pulihkanAdmin().');
    }
    try { console.log(pasangPemicuArsip_() ? 'Pemicu pindah arsip bulanan dipasang (tanggal 1, ±01.00).' : 'Pemicu pindah arsip bulanan sudah ada.'); }
    catch (e) { console.log('Pemicu arsip belum bisa dipasang: ' + e.message + ' — jalankan mintaIzin lalu setup() lagi.'); }
    try { console.log(pasangPemicuSinkron_() ? 'Pemicu sinkron otomatis dipasang (tiap 15 menit; jam aktif ' + aturJam_().dari + '–' + aturJam_().sampai + ').' : 'Pemicu sinkron otomatis sudah ada.'); }
    catch (e) { console.log('Pemicu sinkron otomatis belum bisa dipasang: ' + e.message + ' — jalankan mintaIzin lalu setup() lagi.'); }
    try { console.log(pasangPemicuHarian_(false) ? 'Pemicu harian dipasang (±' + aturBackup_().jam + '.00: backup mingguan, laporan tahunan).' : 'Pemicu harian sudah ada.'); }
    catch (e) { console.log('Pemicu harian belum bisa dipasang: ' + e.message + ' — jalankan mintaIzin lalu setup() lagi.'); }
    console.log(piknikCatatan_());
    console.log('Selesai (aplikasi v' + APP.VERSI + ', skema v' + APP.SKEMA + '). Buka Web app URL untuk login.');
  } finally { try { Repo.flushLog(); } finally { Repo.lepasTanda(); lock.releaseLock(); } }
}

/**
 * v5.6.0 · Semua file SKM ke satu folder "si_SKM" di My Drive: database, file Log/Arsip per tahun, folder Backup & Laporan.
 * Dipanggil setup(). Aman diulang (memindah ke folder yang sama tidak mengubah apa-apa). Proyek Apps Script tidak ikut (pindah manual).
 */
function rapikanFolder_() {
  var folder = Repo.folderSkm(), n = 0;
  console.log('Folder SKM: "' + APP.NAMA_FOLDER + '" (My Drive). Merapikan file …');
  if (Repo.keFolder(Repo.idDb())) n++;
  Repo.semua('_Meta').forEach(function (m) {
    if (!m.Nilai) return;
    if (/^FILE_/.test(m.Key)) { if (Repo.keFolder(m.Nilai)) n++; return; }
    if (m.Key === 'BACKUP_FOLDER' || m.Key === 'LAPORAN_FOLDER') {   // Backup/Tahunan tetap di dalam Backup
      try { var f = DriveApp.getFolderById(m.Nilai); if (!f.isTrashed || !f.isTrashed()) { f.moveTo(folder); n++; } }
      catch (e) { console.error('Folder ' + m.Key + ' tidak bisa dipindah: ' + e.message); }
    }
  });
  console.log('  ' + n + ' file/folder ada di ' + APP.NAMA_FOLDER + '.');
  return n;
}

// ---------------------------------------------------------------- v5.6.0 · reset untuk mulai dari nol
var MIME_SHEET_ = 'application/vnd.google-apps.spreadsheet';

/** Daftar yang akan dipindah oleh reset. Tidak mengubah apa pun. */
function rencanaReset_() {
  var props = PropertiesService.getScriptProperties(), p = props.getProperties(), item = [], sudah = {};
  function tambah(id, nama, jenis, ambil) {
    if (!id || sudah[id]) return; sudah[id] = 1;
    try { var x = ambil(id); if (x.isTrashed && x.isTrashed()) return; item.push({ id: id, nama: x.getName(), jenis: jenis, obj: x }); }
    catch (e) { console.log('  (lewati ' + nama + ': tidak bisa dibuka — ' + e.message + ')'); }
  }
  var file = function (id) { return DriveApp.getFileById(id); }, folder = function (id) { return DriveApp.getFolderById(id); };
  tambah(p.FOLDER_SKM, 'folder ' + APP.NAMA_FOLDER, 'folder', folder);
  var dalam = {}; if (item.length) dalam[item[0].id] = 1;   // isi si_SKM ikut terbawa bersama foldernya
  function diLuar(x) { try { var it = x.getParents(); while (it.hasNext()) if (dalam[it.next().getId()]) return false; } catch (e) { /* anggap di luar */ } return true; }
  var meta = [];
  if (p.DB_ID) {
    try { meta = Repo.semua('_Meta'); } catch (e) { console.log('  (database tidak bisa dibaca: ' + e.message + ')'); }
    tambah(p.DB_ID, 'database', 'database', file);
  }
  meta.forEach(function (m) {
    if (!m.Nilai) return;
    if (/^FILE_/.test(m.Key)) tambah(m.Nilai, m.Key, 'file ' + m.Key.slice(5), file);
    else if (m.Key === 'BACKUP_FOLDER' || m.Key === 'LAPORAN_FOLDER') tambah(m.Nilai, m.Key, 'folder', folder);
  });
  // Spreadsheet lain bernama SKM_… yang lepas di My Drive (sisa uji). Hanya milik akun ini, hanya yang langsung di My Drive.
  try {
    var root = DriveApp.getRootFolder().getId(), it = DriveApp.searchFiles('title contains "SKM" and mimeType = "' + MIME_SHEET_ + '" and trashed = false and "me" in owners');
    while (it.hasNext()) {
      var f = it.next(); if (sudah[f.getId()] || !/^SKM_/.test(f.getName())) continue;
      var par = f.getParents(), diRoot = false; while (par.hasNext()) if (par.next().getId() === root) diRoot = true;
      if (diRoot) tambah(f.getId(), f.getName(), 'spreadsheet lepas', file);
    }
  } catch (e) { console.log('  (pencarian file SKM_ lepas gagal: ' + e.message + ')'); }
  item = item.filter(function (x, i) { return i === 0 && x.jenis === 'folder' && x.id === p.FOLDER_SKM ? true : diLuar(x.obj); });
  return { item: item, nProps: Object.keys(p).length, nRahasia: Object.keys(p).filter(function (k) { return /^RAHASIA_/.test(k); }).length,
    pemicu: ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction ? t.getHandlerFunction() : '?'; }), seq: Number(p.FEED_SEQ || 0) };
}

/**
 * LANGKAH 1 reset: coba dulu (tidak mengubah apa pun). Jalankan dari editor, baca Execution log.
 */
function resetSKM() {
  pastikanIzin_();
  var r = rencanaReset_();
  console.log('=== COBA RESET (belum ada yang diubah) ===');
  console.log('Akan DIPINDAH (tidak dihapus) ke folder ' + APP.NAMA_FOLDER + ' › uji_lama_<tanggal>:');
  if (!r.item.length) console.log('  (tidak ada file SKM)');
  r.item.forEach(function (x) { console.log('  • ' + x.nama + '  [' + x.jenis + ']'); });
  console.log('Akan DIHAPUS: ' + r.nProps + ' Script Properties (termasuk ' + r.nRahasia + ' kode rahasia target, DB_ID, penomoran, preferensi tampilan).');
  console.log('Akan DIHAPUS: ' + r.pemicu.length + ' pemicu (' + (r.pemicu.join(', ') || '-') + '). setup() memasang lagi.');
  console.log('Semua user akan keluar (sesi lama tidak berlaku).');
  console.log('Script penerima di Google Sheet unit TIDAK disentuh. Data di sheet unit TIDAK berubah.');
  console.log('Lanjut? Pilih fungsi resetSKMSekarang → Run. Setelah itu jalankan setup().');
  return r.item.map(function (x) { return x.nama; });
}

/**
 * LANGKAH 2 reset: mulai dari nol. File lama DIPINDAH ke si_SKM › uji_lama_<tanggal> (tidak dihapus).
 * Script Properties & pemicu dihapus, cache dibersihkan, semua sesi berakhir. Lalu jalankan setup().
 */
function resetSKMSekarang() {
  pastikanIzin_();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Ada proses lain yang sedang berjalan' + (Repo.pemegangKunci() ? ' (' + Repo.pemegangKunci() + ')' : '') + '. Coba lagi sebentar.');
  Repo.label('resetSKMSekarang()'); Repo.tandaiKunci();
  try {
    var r = rencanaReset_(), props = PropertiesService.getScriptProperties(), c = CacheService.getScriptCache();
    // kunci cache yang dikenal: dibuang supaya database baru tidak membaca sisa data lama
    var buang = ['snap', 'dash7', 'infoTabs', 'bulanLog'];
    Object.keys(Repo.SKEMA_TAB).concat(Object.keys(Repo.BESAR)).forEach(function (t) { buang.push('hdr:' + t, 'tab:' + t, 'idx:' + t, 'n:' + t); });
    r.item.forEach(function (x) {
      if (!/^file /.test(x.jenis)) return;
      try { x.obj && SpreadsheetApp.openById(x.id).getSheets().forEach(function (sh) { buang.push('n:' + x.jenis.slice(5) + ':' + sh.getName()); }); } catch (e) { /* abaikan */ }
    });
    for (var i = Math.max(1, r.seq - 2000); i <= r.seq; i++) buang.push('feed:' + i);

    var stamp = Utilities.formatDate(new Date(), APP.TZ, 'yyyy-MM-dd HHmm');
    props.deleteAllProperties();
    var induk = Repo.folderSkm();   // si_SKM baru (id baru di FOLDER_SKM)
    var lama = induk.createFolder('uji_lama_' + stamp), n = 0;
    r.item.forEach(function (x) {
      try {
        if (x.jenis === 'folder' && x.nama === APP.NAMA_FOLDER) x.obj.setName(APP.NAMA_FOLDER + '_lama');
        x.obj.moveTo(lama); n++;
      } catch (e) { console.error('Tidak bisa dipindah: ' + x.nama + ' — ' + e.message); }
    });
    var nPemicu = 0;
    ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); nPemicu++; });
    for (var j = 0; j < buang.length; j += 100) c.removeAll(buang.slice(j, j + 100));
    Repo._reset();
    console.log('Reset selesai.');
    console.log('  ' + n + ' file/folder lama dipindah ke ' + APP.NAMA_FOLDER + ' › uji_lama_' + stamp + ' (tidak ada yang dihapus).');
    console.log('  ' + r.nProps + ' Script Properties dihapus, ' + nPemicu + ' pemicu dihapus, cache dibersihkan, semua sesi berakhir.');
    console.log('LANGKAH BERIKUT: pilih fungsi setup → Run. Catat password admin yang baru.');
    return { dipindah: n, folder: 'uji_lama_' + stamp };
  } finally { Repo.lepasTanda(); lock.releaseLock(); }
}

/**
 * Darurat: bila tidak ada admin yang bisa login. Mengaktifkan/membuat user "admin" dengan role ADMIN
 * dan password sementara baru. Hanya bisa dijalankan pemilik script dari editor.
 */
function pulihkanAdmin() {
  pastikanIzin_();
  return Repo.kunci(function () {
    var peta = Domain.petaRole(Repo.semua('Ref_Role'));
    if (!peta.ADMIN || peta.ADMIN.indexOf('user.kelola') < 0) {
      if (peta.ADMIN) Repo.ubah('Ref_Role', 'ADMIN', { Izin: ROLE_AWAL.ADMIN.join(',') }, 'pulihkanAdmin()');
      else Repo.tambah('Ref_Role', { Role: 'ADMIN', Izin: ROLE_AWAL.ADMIN.join(','), UpdatedBy: 'pulihkanAdmin()' });
      console.log('Role ADMIN dikembalikan ke izin penuh.');
    }
    var pw;
    if (Repo.cari('Users', 'admin')) {
      pw = Auth.passwordAcak();
      var salt = Auth.saltBaru(), u = Repo.cari('Users', 'admin');
      Repo.ubah('Users', 'admin', { Role: 'ADMIN', Aktif: 'TRUE', PasswordHash: Auth.hash(pw, salt), Salt: salt, WajibGantiPassword: 'TRUE',
        GagalLogin: '0', TerkunciSampai: '', SesiVersi: String(Domain.num(u.SesiVersi, 0) + 1) }, 'pulihkanAdmin()');
    } else pw = buatAdmin_('admin', 'Admin awal', 'pulihkanAdmin()');
    Repo.tulisLog({ user: 'sistem', aksi: 'PULIHKAN_ADMIN', entitas: 'Users', id: 'admin', catatan: 'dijalankan dari editor' });
    console.log('User "admin" aktif dengan password sementara: ' + pw + '  (wajib diganti saat login)');
  });
}

/** Jalankan dari editor bila aplikasi melapor izin Google belum lengkap. */
function mintaIzin() {
  pastikanIzin_();
  console.log('Semua izin sudah diberikan. Muat ulang halaman web app.');
}

/** Memunculkan layar izin Google bila ada izin yang belum dicentang (layar ber-kotak-centang tidak muncul otomatis lagi). */
function pastikanIzin_() {
  if (typeof ScriptApp !== 'undefined' && ScriptApp.requireAllScopes) ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
}

function buatAdmin_(username, nama, oleh) {
  var pw = Auth.passwordAcak(), salt = Auth.saltBaru();
  Repo.tambah('Users', { Username: username, Nama: nama, AliasPIC: '', Role: 'ADMIN', PasswordHash: Auth.hash(pw, salt), Salt: salt,
    Aktif: 'TRUE', WajibGantiPassword: 'TRUE', GagalLogin: '0', TerkunciSampai: '', LoginTerakhir: '', PunyaAktivitas: 'TRUE',
    SesiVersi: '0', CreatedBy: oleh, UpdatedBy: oleh });
  return pw;
}
