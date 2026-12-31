#!/usr/bin/env node
// Membuat halaman instalasi bertombol "Salin" dari file Apps Script.
// Pemakaian: node tools/build-install.js f0   → install/install-f0.html (dari f0/)
//            node tools/build-install.js f1   → install/install-f1.html (dari dist/, jalankan tools/build.js dulu)
const fs = require('fs');
const path = require('path');

const phase = process.argv[2] || 'f0';
const root = path.join(__dirname, '..');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const MOCK_F0 = 'https://claude.ai/artifact/1FfXMRSWQ9Taa9f54uACLn';
const INSTALL_F0 = 'https://claude.ai/artifact/LLpsSLLDSBvuWoAjSsmk74';

const S_BARU = ['Buka project baru', 'Login dengan <b>akun Gmail khusus FF</b>, buka <b>script.google.com</b> → <b>New project</b>. Ganti nama project (kiri atas) menjadi <b>Status Kontrak Manager</b>.'];
const S_MANIFEST = ['Tampilkan file manifest', 'Klik ikon roda gigi <b>Project Settings</b> → centang <b>Show "appsscript.json" manifest file in editor</b>.'];
const S_PIKNIK = ['Tambah file piknik', '<b>Sudah ada file <span class="mono">piknik</span> dari v5.15.0? Lewati langkah ini.</b> '+'Di samping tulisan <b>Files</b> klik <b>+</b> → <b>HTML</b> → beri nama <span class="mono">piknik</span> (huruf kecil, tanpa .html) → <kbd>Enter</kbd>. Klik di isinya → <kbd>Ctrl</kbd>+<kbd>A</kbd> → hapus → tempel hasil <b>Salin piknik.html</b> (±1,8 MB, tunggu sampai selesai). Simpan dengan <kbd>Ctrl</kbd>+<kbd>S</kbd>. Lakukan <b>sebelum</b> New version.'];
const S_TEMPEL = ['Tempel ke 2 file terpisah', 'Kembali ke <b>Editor</b> (ikon &lt;&gt;). Di panel kiri ada dua file. Klik <span class="mono">appsscript.json</span> → <kbd>Ctrl</kbd>+<kbd>A</kbd> → hapus → tempel hasil <b>Salin appsscript.json</b>. Lalu klik <span class="mono">Code.gs</span> → <kbd>Ctrl</kbd>+<kbd>A</kbd> → hapus → tempel hasil <b>Salin Code.gs</b>. Simpan dengan <kbd>Ctrl</kbd>+<kbd>S</kbd>. <b>Jangan digabung dalam satu file.</b>'];
const S_IZIN = 'Bila diminta: <b>Review permissions</b> → pilih akun FF → <b>Advanced</b> → <b>Go to Status Kontrak Manager (unsafe)</b>. Bila muncul daftar izin dengan kotak centang, pilih <b>Select all</b> (semua izin harus tercentang) → <b>Allow</b>. Peringatan ini normal untuk script buatan sendiri.';
const S_SETUP = ['Jalankan setup()', 'Di toolbar editor, pilih fungsi <span class="mono">setup</span> lalu klik <b>Run</b>. ' + S_IZIN];
const S_CATAT = ['Catat password admin', 'Di <b>Execution log</b> muncul baris <span class="mono">username: admin &nbsp; password sementara: xxx-xxx-xxx</span>. Catat sekarang; password ini tidak ditampilkan lagi.'];

const IZIN_UJI = 'Bila diminta: <b>Review permissions</b> → pilih akun FF → <b>Advanced</b> → <b>Go to SKM Uji Beban (unsafe)</b> → <b>Select all</b> → <b>Allow</b>. Izinnya: membuat file Sheet, memindahkan file uji ke folder & ke Sampah, dan membuat pemicu waktu untuk melanjutkan otomatis.';
const PHASES = {
  uji: {
    dir: 'uji', judul: 'Uji Beban SKM', h1: 'Uji beban: seberapa cepat Google Sheet di akun FF',
    versi: code => (code.match(/UJI_VERSI = '([^']+)'/) || [])[1],
    intro: 'Membuat database tiruan setara ±3 tahun data (18.000 kontrak, 300.000 baris Log) lalu mengukur waktu nyata: buka daftar, cari, simpan, buka arsip, pindah ke arsip, dan 15 orang bersamaan. Kerja Anda ±15 menit; sisanya menunggu. <b>Tidak menyentuh SKM_DB maupun project SKM.</b>',
    pre: `<div class="card warn"><h2>Sebelum mulai</h2><p class="muted" style="margin-top:8px">Pakai <b>akun Gmail khusus FF</b> (supaya kuota dan kecepatannya sama dengan SKM nanti), tetapi buat <b>project baru terpisah</b> bernama <b>SKM Uji Beban</b>. Data uji (±7 juta sel di 6 file) dibuat di folder Drive <span class="mono">SKM_UJI_BEBAN</span> dan dihapus di langkah terakhir. Drive akun FF butuh ruang kosong ±200 MB.</p></div>
     <div class="card"><h2>Yang diukur</h2><div class="checks">
      <div><i></i><span>Kerja harian di DB aktif kecil (3.000 kontrak) vs satu file besar tanpa arsip (18.000 kontrak)</span></div>
      <div><i></i><span>Cari nomor di indeks 18.000 kontrak, lalu buka detail kontrak di file arsip tahunnya</span></div>
      <div><i></i><span>Simpan perubahan status (kunci + kontrak + riwayat + Log 300.000 baris)</span></div>
      <div><i></i><span>Pindah 300 kontrak ke arsip, reopen kontrak dari arsip</span></div>
      <div><i></i><span>Dari browser PC kantor: waktu sampai layar, dan 15 orang membuka/menyimpan bersamaan</span></div>
      <div><i></i><span>Kecepatan tulis massal (untuk upload/import)</span></div></div></div>`,
    steps: { utama: [
      ['Buat project terpisah', 'Login dengan <b>akun Gmail khusus FF</b>, buka <b>script.google.com</b> → <b>New project</b>. Ganti nama project menjadi <b>SKM Uji Beban</b>. <b>Jangan</b> memakai project Status Kontrak Manager.'],
      S_MANIFEST, S_TEMPEL,
      ['Siapkan data (siapkanData)', 'Pilih fungsi <span class="mono">siapkanData</span> → <b>Run</b>. ' + IZIN_UJI + ' Satu kali jalan ±4,5 menit, lalu otomatis berlanjut sendiri tiap ±1 menit sampai selesai (perkiraan 10–40 menit total). Editor boleh ditutup.'],
      ['Tunggu sampai SIAP', 'Sesekali pilih fungsi <span class="mono">status</span> → <b>Run</b>. Execution log menampilkan persentase. Lanjut bila tertulis <span class="mono">Data uji SIAP (100%)</span>. Folder <span class="mono">SKM_UJI_BEBAN</span> di My Drive boleh dibuka untuk melihat filenya.'],
      ['Ukur di server (ukurServer)', 'Pilih fungsi <span class="mono">ukurServer</span> → <b>Run</b> (±3–6 menit). Bila log menulis <span class="mono">Jalankan ukurServer sekali lagi</span>, klik Run lagi sampai tertulis <span class="mono">Selesai</span>.'],
      ['Deploy sebagai Web app', '<b>Deploy › New deployment</b> → ikon roda gigi → <b>Web app</b>. Execute as: <b>Me</b> · Who has access: <b>Only myself</b> → <b>Deploy</b> → salin <b>Web app URL</b>.'],
      ['Uji dari PC kantor', 'Buka Web app URL di Chrome/Edge di PC kantor (jaringan kantor), login dengan akun FF. Klik <b>1. Uji berurutan</b>, tunggu selesai, lalu <b>2. Uji 15 orang bersamaan</b>. Klik <b>Salin laporan</b> dan tempel di chat.'],
      ['Bersihkan', 'Setelah laporan terkirim, pilih fungsi <span class="mono">bersihkan</span> → <b>Run</b>. Semua file uji pindah ke Sampah Drive. Project <b>SKM Uji Beban</b> boleh dihapus.']] },
    fileDesc: ['Pengaturan project: zona Asia/Jakarta, izin (Sheet, Drive, pemicu), Web app hanya untuk Anda.', 'Pembuat data tiruan, pengukur, dan halaman uji browser.'],
    post: `<div class="card"><h2>Kalau ada masalah</h2><div class="checks one">
      <div><i></i><span><b>status</b> tidak bertambah lebih dari 5 menit → jalankan <span class="mono">siapkanData</span> lagi; ia melanjutkan dari posisi terakhir, tidak mengulang dari awal.</span></div>
      <div><i></i><span>Error <b>"limit of 10000000 cells"</b> atau <b>kuota</b> → kirim screenshot-nya; itu juga hasil uji yang penting.</span></div>
      <div><i></i><span>Halaman Web app menulis <b>"Data belum siap"</b> atau <b>"hasil server belum ada"</b> → selesaikan langkah siapkanData / ukurServer dulu, lalu muat ulang halaman.</span></div>
      <div><i></i><span>Laporan di Execution log juga bisa dicetak ulang dengan fungsi <span class="mono">laporan</span>.</span></div></div></div>`
  },
  f0: {
    dir: 'f0', judul: 'Instalasi SKM F0', h1: 'Pasang web app uji',
    versi: code => (code.match(/F0_VERSI = '([^']+)'/) || [])[1],
    intro: 'F0 hanya memastikan aplikasi bisa dibuka dari jaringan kantor sebelum fitur dibangun. Butuh sekitar 10 menit. Setelah lulus, file ini diganti dengan aplikasi lengkap di F1 dengan cara yang sama.',
    pre: `<div class="card"><h2>Yang dicek halaman uji</h2><div class="checks">
      <div><i></i><span>Halaman Google Apps Script terbuka dari jaringan kantor</span></div>
      <div><i></i><span>Browser bisa memanggil server (google.script.run)</span></div>
      <div><i></i><span>Font Google termuat, atau aplikasi perlu memakai font sistem</span></div>
      <div><i></i><span>Server bisa memanggil Web App lain, syarat script penerima di F4</span></div></div></div>`,
    steps: { utama: [S_BARU, S_MANIFEST, S_TEMPEL,
      ['Deploy sebagai Web app', '<b>Deploy › New deployment</b> → ikon roda gigi → <b>Web app</b>. Description: <span class="mono">F0</span> · Execute as: <b>Me</b> · Who has access: <b>Anyone with Google account</b> → <b>Deploy</b>.'],
      ['Izinkan akses', 'Klik <b>Authorize access</b> → pilih akun FF → <b>Advanced</b> → <b>Go to Status Kontrak Manager (unsafe)</b>. Bila muncul daftar izin dengan kotak centang, pilih <b>Select all</b> (semua izin harus tercentang) → <b>Allow</b>. Peringatan ini normal untuk script buatan sendiri.'],
      ['Uji dari PC kantor', 'Salin <b>Web app URL</b> (berakhiran <span class="mono">/exec</span>). Buka di Chrome atau Edge di PC kantor, memakai jaringan kantor. Tunggu semua baris selesai, klik <b>Salin hasil</b>, lalu tempel di chat.']] },
    fileDesc: ['Pengaturan project: zona Asia/Jakarta, izin, dan mode Web app.', 'Kode server + halaman uji.'],
    post: `<div class="card"><h2>Bila baris "panggil Web App lain" merah karena izin</h2><p class="muted" style="margin-top:8px">Di editor pilih fungsi <span class="mono">mintaIzin</span> → <b>Run</b> → <b>Select all</b> → <b>Allow</b>, lalu muat ulang halaman uji. Bila layar izin tetap tidak muncul: buka <b>myaccount.google.com/connections</b>, pilih <b>Status Kontrak Manager</b> → hapus aksesnya, lalu ulangi.</p></div>
    <div class="card"><h2>Setelah hasil keluar</h2><p class="muted" style="margin-top:8px">Klik <b>Salin hasil</b> dan tempel di chat, apa pun hasilnya. Arti setiap hasil dan langkah berikutnya ada di tabel <a href="${MOCK_F0}" target="_blank" rel="noopener">Kalau hasilnya… di mockup F0</a>. Kalau ada langkah yang berbeda dari layar Anda, kirim screenshot-nya.</p></div>`
  },
  f1: {
    dir: 'dist', judul: 'Instalasi SKM F1', h1: 'Pasang fondasi aplikasi',
    versi: code => (code.match(/VERSI: '([^']+)'/) || [])[1],
    intro: 'F1 memasang aplikasi sungguhan: database, login, Users, Role &amp; izin, Log, dan halaman Sistem. Butuh sekitar 15 menit. Data yang dibuat di F1 tetap dipakai di fase berikutnya.',
    pre: `<div class="card warn"><h2>Sebelum mulai</h2><p class="muted" style="margin-top:8px">Pasang di <b>akun Gmail khusus FF</b>, karena akun yang menjalankan <span class="mono">setup()</span> menjadi pemilik database. Pilih <b>Akun ini belum punya project SKM</b> bila akun tersebut belum pernah dipasangi SKM (uji F0 tidak perlu diulang; hasil jaringan kantor tetap berlaku). Pilih <b>Update project yang sudah ada</b> untuk memperbarui ke versi baru.</p></div>`,
    steps: {
      'Akun ini belum punya project SKM': [S_BARU, S_MANIFEST, S_TEMPEL, S_SETUP, S_CATAT,
        ['Deploy sebagai Web app', '<b>Deploy › New deployment</b> → ikon roda gigi → <b>Web app</b>. Description: <span class="mono">F1</span> · Execute as: <b>Me</b> · Who has access: <b>Anyone with Google account</b> → <b>Deploy</b> → salin <b>Web app URL</b>.'],
        ['Login pertama', 'Buka Web app URL → masuk dengan <span class="mono">admin</span> + password sementara → buat password baru.']],
      'Update project yang sudah ada': [
        ['Buka project yang sama', 'Login dengan <b>akun Gmail khusus FF</b>, buka <b>script.google.com</b> → project <b>Status Kontrak Manager</b> yang dipakai untuk F0.'],
        ['Ganti isi 2 file terpisah', 'Di panel kiri editor, klik <span class="mono">appsscript.json</span> → <kbd>Ctrl</kbd>+<kbd>A</kbd> → hapus → tempel hasil <b>Salin appsscript.json</b>. Lalu klik <span class="mono">Code.gs</span> → <kbd>Ctrl</kbd>+<kbd>A</kbd> → hapus → tempel hasil <b>Salin Code.gs</b>. Simpan dengan <kbd>Ctrl</kbd>+<kbd>S</kbd>. <b>Jangan digabung dalam satu file.</b>'],
        S_SETUP, S_CATAT,
        ['Perbarui deployment', '<b>Deploy › Manage deployments</b> → pilih deployment F0 → ikon pensil (<b>Edit</b>) → Version: <b>New version</b> → Description <span class="mono">F1</span> → <b>Deploy</b>. URL web app tetap sama.'],
        ['Login pertama', 'Buka Web app URL → masuk dengan <span class="mono">admin</span> + password sementara → buat password baru.']]
    },
    fileDesc: ['Pengaturan project: zona Asia/Jakarta dan mode Web app. Izin dideteksi otomatis oleh Google.', 'Seluruh aplikasi (server + tampilan) dalam satu file.'],
    post: `<div class="card"><h2>Setelah login pertama</h2><div class="checks one">
      <div><i></i><span><b>Users → Tambah user</b>: buat akun pribadi Anda dengan role <b>ADMIN</b>, lalu akun anggota tim (username bebas, mis. NIK). Isi <b>Alias PIC</b> sesuai nama di kolom PIC sheet lama.</span></div>
      <div><i></i><span>Sampaikan password sementara ke tiap orang; mereka wajib menggantinya saat login pertama.</span></div>
      <div><i></i><span>Setelah akun pribadi Anda jalan, akun <span class="mono">admin</span> awal boleh dinonaktifkan.</span></div>
      <div><i></i><span><b>Sistem → Jalankan</b> pemeriksaan kesehatan. Semua harus centang hijau.</span></div></div></div>
     <div class="card"><h2>Kalau ada masalah</h2><div class="checks one">
      <div><i></i><span>Halaman menulis <b>"Database belum dibuat"</b> → jalankan <span class="mono">setup</span> di editor (langkah setup()).</span></div>
      <div><i></i><span>Halaman menulis <b>"Izin Google untuk aplikasi belum lengkap"</b> → di editor jalankan <span class="mono">mintaIzin</span> → <b>Select all</b> → <b>Allow</b>.</span></div>
      <div><i></i><span><b>Lupa password admin / semua admin terkunci</b> → di editor pilih fungsi <span class="mono">pulihkanAdmin</span> → Run. Password sementara baru muncul di Execution log.</span></div>
      <div><i></i><span>Ada error merah saat <b>Run</b> atau halaman tidak tampil → kirim screenshot-nya di chat.</span></div></div></div>`
  }
};

const S_IZIN_F2 = ['Berikan izin baru (mintaIzin)', 'Pilih fungsi <span class="mono">mintaIzin</span> → <b>Run</b> → <b>Review permissions</b> → akun FF → <b>Advanced</b> → <b>Go to Status Kontrak Manager (unsafe)</b> → <b>Select all</b> → <b>Allow</b>. F2 butuh izin baru: Google Drive (file arsip, log, template Excel sementara), akses URL (mengubah Google Sheet sementara menjadi .xlsx), dan pemicu waktu (pindah arsip bulanan). Log menulis <span class="mono">Semua izin sudah diberikan</span>.'];
const S_SETUP_F2 = ['Jalankan setup()', 'Pilih fungsi <span class="mono">setup</span> → <b>Run</b>. Log menulis migrasi skema <span class="mono">v1 → v2</span>: 14 tab baru, isi awal tahap/kendala/Nilai Push/referensi, Log F1 disalin ke file <span class="mono">SKM_LOG_2026</span>, dan <span class="mono">Pemicu pindah arsip bulanan dipasang</span>.'];
PHASES.f2 = {
  dir: 'dist', judul: 'Instalasi SKM F2', h1: 'Pasang F2: kontrak, BAST/BAA, upload Excel',
  versi: code => (code.match(/VERSI: '([^']+)'/) || [])[1],
  intro: 'F2 menambahkan kontrak, BAST/BAA, tahap, kendala, Nilai Push, upload Excel, arsip tahunan, dan Log per bulan. Data F1 (users, role, log) tetap dipakai. Butuh sekitar 15 menit.',
  pre: `<div class="card warn"><h2>Sebelum mulai</h2><p class="muted" style="margin-top:8px">Pakai <b>akun Gmail khusus FF</b> dan project <b>Status Kontrak Manager</b> yang sudah berjalan (F1). Pilih <b>Update project yang sudah ada</b>. Migrasi berjalan otomatis dan <b>hanya menambah</b>: tidak ada data F1 yang dihapus. Tab <span class="mono">Log</span> lama di SKM_DB dibiarkan sebagai cadangan.</p></div>
    <div class="card"><h2>Yang baru di F2</h2><div class="checks">
      <div><i></i><span>Kontrak, SO/MI, BAST/BAA bertahap, tahap fleksibel, kendala, reopen</span></div>
      <div><i></i><span>Nilai Push (Kendala Umum) dihitung otomatis; pratinjau per kontrak</span></div>
      <div><i></i><span>Data aktif dimuat sekali ke browser: daftar, filter, cari, detail instan</span></div>
      <div><i></i><span>Simpan di latar dengan tanda Menyimpan → Tersimpan; perubahan tim masuk otomatis</span></div>
      <div><i></i><span>Upload Excel dengan template SKM (tanpa CDN)</span></div>
      <div><i></i><span>Kontrak CLOSE > 90 hari pindah ke arsip tahunan; tetap bisa dicari & di-reopen</span></div></div></div>`,
  steps: {
    'Update project yang sudah ada': [
      ['Buka project yang sama', 'Login dengan <b>akun Gmail khusus FF</b>, buka <b>script.google.com</b> → project <b>Status Kontrak Manager</b>.'],
      ['Ganti isi 2 file terpisah', 'Klik <span class="mono">appsscript.json</span> → <kbd>Ctrl</kbd>+<kbd>A</kbd> → hapus → tempel hasil <b>Salin appsscript.json</b>. Lalu klik <span class="mono">Code.gs</span> → <kbd>Ctrl</kbd>+<kbd>A</kbd> → hapus → tempel hasil <b>Salin Code.gs</b>. Simpan dengan <kbd>Ctrl</kbd>+<kbd>S</kbd>. <b>Jangan digabung dalam satu file.</b>'],
      S_IZIN_F2, S_SETUP_F2,
      ['Perbarui deployment', '<b>Deploy › Manage deployments</b> → deployment yang ada → ikon pensil (<b>Edit</b>) → Version: <b>New version</b> → Description <span class="mono">F2</span> → <b>Deploy</b>. URL web app tetap sama.'],
      ['Buka aplikasi', 'Buka Web app URL dan login. Setelah login muncul layar <b>Memuat data aktif</b>, lalu Beranda dengan kotak angka. Di kiri bawah tertulis <b>Versi {{VERSI}} · F2</b>. Bila masih versi lama: deployment belum diperbarui (langkah sebelumnya), lalu muat ulang dengan <kbd>Ctrl</kbd>+<kbd>F5</kbd>.']],
    'Akun ini belum punya project SKM': [S_BARU, S_MANIFEST, S_TEMPEL, S_IZIN_F2, S_SETUP, S_CATAT,
      ['Deploy sebagai Web app', '<b>Deploy › New deployment</b> → ikon roda gigi → <b>Web app</b>. Execute as: <b>Me</b> · Who has access: <b>Anyone with Google account</b> → <b>Deploy</b> → salin <b>Web app URL</b>.'],
      ['Login pertama', 'Buka Web app URL → masuk dengan <span class="mono">admin</span> + password sementara → buat password baru.']]
  },
  fileDesc: ['Pengaturan project: zona Asia/Jakarta dan mode Web app. Izin dideteksi otomatis oleh Google.', 'Seluruh aplikasi (server + tampilan) dalam satu file.'],
  post: `<div class="card"><h2>Kalau ada masalah</h2><div class="checks one">
      <div><i></i><span>Halaman menulis <b>"Izin Google untuk aplikasi belum lengkap"</b> → jalankan <span class="mono">mintaIzin</span> → <b>Select all</b> → <b>Allow</b>, lalu muat ulang.</span></div>
      <div><i></i><span><b>Sistem › Pemeriksaan</b> menulis pemicu arsip belum terpasang → klik <b>Pasang pemicu arsip</b> di halaman Sistem (atau jalankan <span class="mono">setup</span> lagi).</span></div>
      <div><i></i><span>Tombol <b>Unduh template</b> tidak mengunduh apa-apa → kirim screenshot; browser kantor mungkin memblokir unduhan dari halaman Google Apps Script.</span></div>
      <div><i></i><span>Tanda di bilah atas lama tertulis <b>Mencoba lagi…</b> → koneksi terputus; perubahan tetap antre dan dikirim ulang otomatis. Jangan tutup tab sampai tertulis <b>Tersimpan</b>.</span></div>
      <div><i></i><span>Ada error merah saat <b>Run</b> atau halaman tidak tampil → kirim screenshot-nya di chat.</span></div></div></div>`
};
const MOCK_F3 = 'https://claude.ai/artifact/FEw7zDeptPgLgBLUcLskeT';
const CONTOH_FF = 'mockup/Contoh_Data_FF_Lama.xlsx';
PHASES.f3 = {
  dir: 'dist', judul: 'Instalasi SKM F3', h1: 'Pasang F3: dashboard, perlu perhatian, import data lama',
  versi: code => (code.match(/VERSI: '([^']+)'/) || [])[1],
  intro: 'F3 menambahkan Dashboard, Perlu Perhatian, pencarian cepat Ctrl+K, Import data lama (sheet FF format lama), dan izin tambahan per user. Data F2 tetap dipakai. Butuh sekitar 10 menit.',
  pre: `<div class="card warn"><h2>Sebelum mulai</h2><p class="muted" style="margin-top:8px">Pakai <b>akun Gmail khusus FF</b> dan project <b>Status Kontrak Manager</b> yang sudah berjalan (F2). Pilih <b>Update project yang sudah ada</b>. Migrasi skema <b>v2 → v3</b> berjalan otomatis dan <b>hanya menambah</b>: kolom <span class="mono">IzinTambahan</span> di tab Users, dan izin <span class="mono">kontrak.import</span> untuk role admin. Tidak perlu izin Google baru.</p></div>
    <div class="card warn"><h2>Perubahan akses</h2><p class="muted" style="margin-top:8px"><b>Upload Excel</b> dan <b>Import data lama</b> sekarang memakai izin <span class="mono">kontrak.import</span>, bawaan <b>hanya ADMIN</b>. Setelah F3 terpasang, STAFF tidak lagi melihat tombol Upload Excel, kecuali user yang Anda centang izin tambahannya di <b>Users</b> (panel user → Izin tambahan di luar role). Tambah kontrak satu per satu tetap boleh untuk STAFF.</p></div>
    <div class="card"><h2>Yang baru di F3</h2><div class="checks">
      <div><i></i><span>Dashboard: angka utama, alur per tahap, tim per PIC (update 7 hari), Kendala Umum, kualitas data</span></div>
      <div><i></i><span>Perlu Perhatian: aging lewat batas, kendala lama, tanpa PIC, perlu verifikasi, data belum lengkap, dengan aksi cepat</span></div>
      <div><i></i><span>Tim FF / Milik saya; STAFF dibuka dengan Milik saya</span></div>
      <div><i></i><span>Ctrl+K: cari kontrak aktif, kontrak lama di arsip, dan perintah</span></div>
      <div><i></i><span>Import data lama: pemetaan kolom & nilai status, pratinjau, semua ditandai perlu verifikasi</span></div>
      <div><i></i><span>Izin tambahan per user (Upload Excel & import data lama)</span></div></div></div>`,
  steps: {
    'Update project yang sudah ada': [
      ['Buka project yang sama', 'Login dengan <b>akun Gmail khusus FF</b>, buka <b>script.google.com</b> → project <b>Status Kontrak Manager</b>.'],
      ['Ganti isi 2 file terpisah', 'Klik <span class="mono">appsscript.json</span> → <kbd>Ctrl</kbd>+<kbd>A</kbd> → hapus → tempel hasil <b>Salin appsscript.json</b>. Lalu klik <span class="mono">Code.gs</span> → <kbd>Ctrl</kbd>+<kbd>A</kbd> → hapus → tempel hasil <b>Salin Code.gs</b>. Simpan dengan <kbd>Ctrl</kbd>+<kbd>S</kbd>. <b>Jangan digabung dalam satu file.</b>'],
      ['Jalankan setup()', 'Pilih fungsi <span class="mono">setup</span> → <b>Run</b>. Log menulis migrasi skema <span class="mono">v2 → v3</span>: <span class="mono">Tab Users: kolom ditambah IzinTambahan</span> dan <span class="mono">Role ADMIN: izin kontrak.import ditambahkan</span>. Tidak ada error merah.'],
      ['Perbarui deployment', '<b>Deploy › Manage deployments</b> → deployment yang ada → ikon pensil (<b>Edit</b>) → Version: <b>New version</b> → Description <span class="mono">F3</span> → <b>Deploy</b>. URL web app tetap sama.'],
      ['Buka aplikasi', 'Buka Web app URL dan login. Setelah memuat data aktif muncul <b>Dashboard</b> (Selamat pagi/siang/…). Di kiri bawah tertulis <b>Versi {{VERSI}} · F3</b>. Bila masih versi lama: deployment belum diperbarui, lalu muat ulang dengan <kbd>Ctrl</kbd>+<kbd>F5</kbd>.']],
    'Akun ini belum punya project SKM': [S_BARU, S_MANIFEST, S_TEMPEL, S_IZIN_F2, S_SETUP, S_CATAT,
      ['Deploy sebagai Web app', '<b>Deploy › New deployment</b> → ikon roda gigi → <b>Web app</b>. Execute as: <b>Me</b> · Who has access: <b>Anyone with Google account</b> → <b>Deploy</b> → salin <b>Web app URL</b>.'],
      ['Login pertama', 'Buka Web app URL → masuk dengan <span class="mono">admin</span> + password sementara → buat password baru.']]
  },
  fileDesc: ['Pengaturan project: zona Asia/Jakarta dan mode Web app. Izin dideteksi otomatis oleh Google.', 'Seluruh aplikasi (server + tampilan) dalam satu file.'],
  post: `<div class="card"><h2>Kalau ada masalah</h2><div class="checks one">
      <div><i></i><span>Kiri bawah masih <b>Versi 2.0.x</b> → deployment belum di-<i>New version</i>, atau browser memakai halaman lama (<kbd>Ctrl</kbd>+<kbd>F5</kbd>).</span></div>
      <div><i></i><span>Admin tidak melihat tombol <b>Upload Excel</b> → buka <b>Role &amp; izin</b>, pastikan kolom role Anda mencentang <span class="mono">kontrak.import</span> (migrasi menambahkannya ke role yang punya <span class="mono">user.kelola</span>).</span></div>
      <div><i></i><span>Kolom <b>Update 7 hari</b> di Dashboard masih berputar lama → server sedang meringkas Log sekali per jam; tunggu sebentar atau klik <b>Segarkan</b>.</span></div>
      <div><i></i><span>Ada error merah saat <b>Run</b> atau halaman tidak tampil → kirim screenshot-nya di chat.</span></div></div></div>`
};
PHASES.f4a = {
  dir: 'dist', judul: 'Instalasi SKM F4a', h1: 'Pasang F4a: sinkron ke sheet unit',
  versi: code => (code.match(/VERSI: '([^']+)'/) || [])[1],
  intro: 'F4a menambahkan menu Google Sheet: script penerima untuk sheet unit, wizard target, Cek saja, dan Update ke GSheet dengan pengaman kolom. Data F3 tetap dipakai. Butuh sekitar 10 menit (belum termasuk memasang script di sheet unit).',
  pre: `<div class="card warn"><h2>Sebelum mulai</h2><p class="muted" style="margin-top:8px">Pakai <b>akun Gmail khusus FF</b> dan project <b>Status Kontrak Manager</b> yang sudah berjalan (F3). Pilih <b>Update project yang sudah ada</b>. Migrasi skema ke <b>v6</b> berjalan otomatis dan <b>hanya menambah</b> (tab & kolom baru untuk sinkron, UIC, terjemahan nilai, dan Antrian). Tidak perlu izin Google baru.</p></div>
    <div class="card warn"><h2>Uji di salinan dulu</h2><p class="muted" style="margin-top:8px">Untuk F4a, hubungkan SKM ke <b>salinan</b> sheet unit (File → Make a copy), bukan sheet aslinya. Setelah semua langkah uji lulus, baru pasang script penerima di sheet asli bersama pemiliknya.</p></div>
    <div class="card"><h2>Yang baru di F4a</h2><div class="checks">
      <div><i></i><span>Menu Google Sheet (ADMIN; bisa dibuka per user lewat izin tambahan "Jalankan Cek saja / Update")</span></div>
      <div><i></i><span>Script penerima untuk sheet unit: kode rahasia, baca kolom yang diminta saja, tulis kolom FF saja, pencatat edit manual</span></div>
      <div><i></i><span>Wizard 5 langkah: koneksi, tab (tetap / bulanan), pemetaan kolom lewat judul, Cek saja, simpan</span></div>
      <div><i></i><span>Cek saja & Update ke GSheet; edit manual tidak ditimpa; kontrak CLOSE tidak ditulis lagi</span></div>
      <div><i></i><span>Pengaman: kolom disisipkan tetap benar; judul berubah / urutan bergeser → dibatalkan; tab bulan baru perlu konfirmasi</span></div>
      <div><i></i><span>Status sinkron di Dashboard, Perlu Perhatian, dan detail kontrak</span></div>
      <div><i></i><span>F4a.2: detail kontrak ringkas (Update detil, UIC, Kendala), UPDATE SI = kendala atau tahap; update detil, satu kendala prioritas, CLOSE → UIC AR, tanpa verifikasi, PIC/UIC sekaligus, script penerima v4 lebih cepat</span></div>
      <div><i></i><span>F4a.1: UIC per kontrak, filter baris milik FF, terjemahan nilai per sheet (saran dari dropdown sheet, status "tidak tersedia di sheet"), Antrian kontrak baru dari sheet, Cek saja 1 panggilan</span></div></div></div>`,
  steps: {
    'Update project yang sudah ada': [
      ['Buka project yang sama', 'Login dengan <b>akun Gmail khusus FF</b>, buka <b>script.google.com</b> → project <b>Status Kontrak Manager</b>.'],
      ['Ganti isi 2 file terpisah', 'Klik <span class="mono">appsscript.json</span> → <kbd>Ctrl</kbd>+<kbd>A</kbd> → hapus → tempel hasil <b>Salin appsscript.json</b>. Lalu klik <span class="mono">Code.gs</span> → <kbd>Ctrl</kbd>+<kbd>A</kbd> → hapus → tempel hasil <b>Salin Code.gs</b>. Simpan dengan <kbd>Ctrl</kbd>+<kbd>S</kbd>. <b>Jangan digabung dalam satu file.</b>'],
      ['Jalankan setup()', 'Pilih fungsi <span class="mono">setup</span> → <b>Run</b>. Log menulis migrasi skema ke <span class="mono">v6</span> (F4a.2: kolom UpdateDetil &amp; SOBelum, kontrak ditandai terverifikasi, CLOSE → UIC AR, pemetaan Kendala → UPDATE SI). Sebelumnya: dari F3 dibuat tab Target, TargetKolom, JejakSel; dari F4a dibuat tab <span class="mono">Ref_UIC</span>, <span class="mono">TargetNilai</span>, <span class="mono">Antrian</span> dan kolom baru <span class="mono">UIC</span>, <span class="mono">InfoSumber</span> (Kontrak), <span class="mono">FilterJudul</span>, <span class="mono">FilterTeks</span> (Target), <span class="mono">Terjemah</span> (TargetKolom). Bila aplikasi sudah dibuka duluan, migrasi sudah berjalan otomatis. Tidak ada error merah.'],
      ['Perbarui deployment', '<b>Deploy › Manage deployments</b> → deployment yang ada → ikon pensil (<b>Edit</b>) → Version: <b>New version</b> → Description <span class="mono">F4a</span> → <b>Deploy</b>. URL web app tetap sama.'],
      ['Buka aplikasi', 'Buka Web app URL dan login sebagai admin. Di menu kiri ada <b>Google Sheet</b>. Kiri bawah tertulis <b>Versi {{VERSI}} · F4a</b>. Bila masih versi lama: deployment belum diperbarui, lalu muat ulang dengan <kbd>Ctrl</kbd>+<kbd>F5</kbd>.']],
    'Akun ini belum punya project SKM': [S_BARU, S_MANIFEST, S_TEMPEL, S_IZIN_F2, S_SETUP, S_CATAT,
      ['Deploy sebagai Web app', '<b>Deploy › New deployment</b> → ikon roda gigi → <b>Web app</b>. Execute as: <b>Me</b> · Who has access: <b>Anyone with Google account</b> → <b>Deploy</b> → salin <b>Web app URL</b>.'],
      ['Login pertama', 'Buka Web app URL → masuk dengan <span class="mono">admin</span> + password sementara → buat password baru.']]
  },
  fileDesc: ['Pengaturan project: zona Asia/Jakarta dan mode Web app. Izin dideteksi otomatis oleh Google.', 'Seluruh aplikasi (server + tampilan + teks script penerima) dalam satu file.'],
  post: `<div class="card"><h2>Kalau ada masalah</h2><div class="checks one">
      <div><i></i><span><b>Tes koneksi</b> menulis "Kode rahasia tidak cocok" → isi baris <span class="mono">SECRET</span> di script penerima persis sama dengan kode di wizard, simpan, lalu <b>Deploy › Manage deployments › Edit › New version</b> di sheet unit.</span></div>
      <div><i></i><span>"Jawaban bukan dari script penerima" atau "menolak akses" → di sheet unit, deployment harus <b>Web app</b> dengan <b>Execute as: Me</b> dan <b>Who has access: Anyone</b>; URL yang dipakai berakhiran <span class="mono">/exec</span>.</span></div>
      <div><i></i><span>Script penerima diubah di sheet unit tapi tidak berpengaruh → setiap perubahan script perlu <b>New version</b> pada deployment-nya.</span></div>
      <div><i></i><span>Halaman menulis <b>"Izin Google untuk aplikasi belum lengkap"</b> → jalankan <span class="mono">mintaIzin</span> → <b>Select all</b> → <b>Allow</b>, lalu muat ulang.</span></div>
      <div><i></i><span>Ada error merah saat <b>Run</b> atau halaman tidak tampil → kirim screenshot-nya di chat.</span></div></div></div>`
};
PHASES.f4b = {
  dir: 'dist', judul: 'Instalasi SKM F4b', h1: 'Pasang F4b: sinkron otomatis & notifikasi',
  versi: code => (code.match(/VERSI: '([^']+)'/) || [])[1],
  intro: 'v4.7.2: CANCEL di kontrak tanpa Segment wajib pilih UIC di jendela konfirmasi; kontrak diarsipkan terkunci (PIC/UIC tidak bisa diubah) dengan tombol Kembalikan ke aktif, juga lewat centang. v4.7.1: Pengaturan › Kendala menandai kendala yang masih dipakai (klik → Kontrak tersaring), peringatan saat menonaktifkan, filter Kendala aktif. v4.7.0: daftar kendala bawaan baru (Kontrak Perpanjangan, AO_SID NOK, CANCEL), kontrak batal = kendala CANCEL, kontrak dobel = Gabungkan, Ikuti sheet = pindah unit (ditulis sekali), nomor diabaikan di Antrian ikut dicari, perkiraan durasi Cek/Update. v4.6.1: tanda sedang proses di tombol, urutan Kendala → UIC → Update detil, salin nomor di semua tempat, nilai kontrak = jumlah baris FF, kolom UIC di sheet di Antrian. v4.6.0 (F4b.2): arsip & salin nomor di tabel, UIC otomatis per kendala, Kontrak Perpanjangan, tiga jenis arsip, nomor mirip, pemisah ribuan. v4.5.0 (F4b.1): tanggal BAST Done, serah terima AR + nama penerima, UPDATE SI baru, Update detil dikosongkan saat pindah tahap, SO/MI disimpan apa adanya. F4b membuat sinkron ke sheet unit berjalan sendiri tiap 15 menit, menambah lonceng notifikasi, tab Sheet unit di detail kontrak, dan kelompok baru di Perlu Perhatian. Data F4a tetap dipakai. Butuh sekitar 10 menit. <b>Script penerima di sheet unit tidak perlu diganti.</b>',
  pre: `<div class="card warn"><h2>Sebelum mulai</h2><p class="muted" style="margin-top:8px">Pakai <b>akun Gmail khusus FF</b> dan project <b>Status Kontrak Manager</b> yang sudah berjalan (v4.3.0 atau v4.4.0). Pilih <b>Update project yang sudah ada</b>. Migrasi skema ke <b>v9</b> berjalan otomatis dan <b>hanya menambah</b> (v7: tab Notifikasi &amp; DataUnit, kolom baru di Target, Config jam sinkron; v8: kolom BAST TglBastDone, TglSertimAR, PenerimaAR; v9: kolom Ref_Kendala UicOtomatis, DetilOtomatis, Arsipkan + Kontrak JenisArsip, jenis kendala Kontrak Perpanjangan). Tidak perlu izin Google baru (pemicu waktu sudah diizinkan sejak F2).</p></div>
    <div class="card"><h2>Yang harus diganti</h2><div class="checks one">
      <div><i></i><span><b>Code.gs + appsscript.json</b>: <b>ya</b> → tempel 2 file, jalankan <span class="mono">setup()</span> (memasang pemicu sinkron 15 menit), New version.</span></div>
      <div><i></i><span><b>Script penerima di sheet unit</b>: <b>tidak</b> (tetap v4). Pastikan fungsi <span class="mono">skmPasang</span> pernah dijalankan di tiap sheet; tanpa itu pelaku edit manual tidak tercatat.</span></div>
      <div><i></i><span><b>Database</b>: migrasi otomatis ke skema 9 (hanya menambah; v4.7.0 tidak mengubah skema). v4.7.0: kode kendala LAINNYA berlabel "Kontrak Perpanjangan" diganti KONTRAK_PERPANJANGAN (Update detil "Butuh BAPL/BAPLA" + arsipkan), CANCEL diberi arsipkan otomatis, AO_SID NOK / CANCEL ditambah bila belum ada. Dari v4.3.0: target yang sudah ada mulai dengan sinkron otomatis <b>Cek saja</b> selama 2 hari. v4.5.0: BAST yang sudah BAST Done / serah terima AR diberi tanggal dari tanggal masuk tahap; UPDATE SI dihitung ulang.</span></div></div></div>
    <div class="card"><h2>Baru di v4.7.0</h2><div class="checks">
      <div><i></i><span>Kendala bawaan: Revisi Kontrak, Revisi Dokumen, Return Customer, Kendala Sisi Customer, <b>Kontrak Perpanjangan</b>, <b>AO_SID NOK</b>, <b>CANCEL</b> (Kendala Lainnya dihapus dari bawaan)</span></div>
      <div><i></i><span>Kontrak <b>batal</b> = kendala CANCEL (keterangan wajib): UIC COMM-[segment], ditulis sekali ke sheet, diarsipkan, tetap bisa dicari & dibuka lagi</span></div>
      <div><i></i><span>Arsip manual hanya untuk kontrak <b>CLOSE</b> (Selesai). Kontrak <b>dobel</b> → <b>Gabungkan ke kontrak lain</b> (nomornya jadi nomor lama kontrak tujuan)</span></div>
      <div><i></i><span><b>Ikuti sheet</b> = kontrak pindah unit: diarsipkan "Pindah unit", ke sheet ditulis sekali (UIC yang benar + UPDATE SI dikosongkan); <b>Buka lagi</b> bila kembali ke FF</span></div>
      <div><i></i><span>Nomor yang <b>diabaikan / bukan FF</b> di Antrian ikut keluar saat mencari, bisa <b>Kembalikan ke Antrian</b></span></div>
      <div><i></i><span><b>Perkiraan durasi</b> saat Cek / Update / Update semua berjalan + kotak progres kanan bawah di halaman lain</span></div></div></div>
    <div class="card"><h2>Baru di v4.6.0 (F4b.2)</h2><div class="checks">
      <div><i></i><span>Tabel Kontrak: tombol <b>salin nomor</b> dan <b>Arsipkan…</b> untuk kontrak yang dicentang (alasan Selesai / Dobel / Batal)</span></div>
      <div><i></i><span>Detail: <b>UIC (kiri) & Kendala (kanan) di atas</b> kotak Update detil; pindah tahap maju tanpa kolom keterangan</span></div>
      <div><i></i><span><b>UIC otomatis per kendala</b> (Pengaturan › Kendala): COMM-[segment], SO-FF, pilih manual; tanpa kendala = SO-FF</span></div>
      <div><i></i><span><b>Kontrak Perpanjangan</b>: UIC SO-SLAM, Update detil "Butuh BAPL/BAPLA", kontrak diarsipkan; <b>Buka lagi</b> bila butuh BAST</span></div>
      <div><i></i><span>Arsip <b>Selesai</b> & karena kendala: nilai akhir tetap ditulis sekali ke sheet; Dobel/Batal tidak</span></div>
      <div><i></i><span><b>Nomor mirip</b> (beda titik/garis miring/strip/spasi) dikumpulkan di Antrian: Samakan / Beda</span></div>
      <div><i></i><span>Nilai kontrak dengan <b>titik ribuan</b> di form dan tab Sheet unit; daftar dari Antrian dengan PIC → notif ke PIC</span></div></div></div>
    <div class="card"><h2>Baru di v4.5.0 (F4b.1)</h2><div class="checks">
      <div><i></i><span>Pindah ke <b>BAST Done</b>: isi tanggal BAST Done (wajib) → UPDATE SI <span class="mono">BAST DONE tanggal dd/mm/yyyy</span> (didahului kendala bila ada)</span></div>
      <div><i></i><span>Pindah ke <b>BAST Takeout</b>: tanggal serah terima AR + nama penerima di AR (wajib) → <span class="mono">BAST serah terima AR tanggal dd/mm/yyyy oleh Nama</span></span></div>
      <div><i></i><span><b>Update detil dikosongkan</b> setiap pindah tahap (juga reopen); isi lama tetap di Riwayat</span></div>
      <div><i></i><span>SO/MI disimpan <b>persis seperti diketik</b>; kolom UPDATE SI tidak lagi tampil di tabel Kontrak; Perlu Perhatian "Nama penerima AR belum diisi"</span></div></div></div>
    <div class="card"><h2>Yang baru di F4b</h2><div class="checks">
      <div><i></i><span>Sinkron otomatis tiap 15 menit, jam aktif 07:00–20:00; per sheet: Update / Cek saja / Mati; hanya bila ada yang berubah (minimal tiap 6 jam)</span></div>
      <div><i></i><span>Lonceng notifikasi: edit di luar SKM (dengan pelaku), pindah unit, kontrak CLOSE/arsip jadi FF lagi, data kontrak berubah di sheet, Antrian, galat, tab baru</span></div>
      <div><i></i><span>Notif ke PIC saat kontrak masuk Perlu Perhatian / perlu dilengkapi (dicek tiap pagi 07:00; pemasangan pertama = satu ringkasan)</span></div>
      <div><i></i><span>Tab <b>Sheet unit</b> di detail kontrak: posisi di semua sheet, isi kolom sekarang vs SKM, data dari sheet, Salin ke SKM, Kirim ke sheet sekarang</span></div>
      <div><i></i><span>Perlu Perhatian: data kontrak berubah di sheet, bisa dilengkapi dari sheet (salin sekaligus)</span></div>
      <div><i></i><span>Halaman Google Sheet: kartu Sinkron otomatis, dropdown <b>kolom filter FF</b> dan mode <b>Otomatis</b> per sheet</span></div>
      <div><i></i><span>Kontrak CLOSE: notif belum dibaca hilang dari lonceng; reopen dari notif "Kembali ke FF" dengan keterangan wajib</span></div>
      <div><i></i><span>Role STAFF tampil sebagai <b>MASTER</b>; label kanan atas "ROLE · Nama"</span></div></div></div>`,
  steps: {
    'Update project yang sudah ada': [
      ['Buka project yang sama', 'Login dengan <b>akun Gmail khusus FF</b>, buka <b>script.google.com</b> → project <b>Status Kontrak Manager</b>.'],
      ['Ganti isi 2 file terpisah', 'Klik <span class="mono">appsscript.json</span> → <kbd>Ctrl</kbd>+<kbd>A</kbd> → hapus → tempel hasil <b>Salin appsscript.json</b>. Lalu klik <span class="mono">Code.gs</span> → <kbd>Ctrl</kbd>+<kbd>A</kbd> → hapus → tempel hasil <b>Salin Code.gs</b>. Simpan dengan <kbd>Ctrl</kbd>+<kbd>S</kbd>. <b>Jangan digabung dalam satu file.</b>'],
      ['Jalankan setup()', 'Pilih fungsi <span class="mono">setup</span> → <b>Run</b>. Log menulis migrasi skema ke <span class="mono">v9</span> (v9: kolom kendala otomatis, "Jenis kendala Kontrak Perpanjangan ditambah", "N jenis kendala: UIC otomatis bawaan diisi"; v8: kolom BAST TglBastDone, TglSertimAR, PenerimaAR; "N BAST: tanggal BAST Done diisi dari tanggal masuk tahap…"; "N kontrak: UPDATE SI dihitung ulang"; bila dari v4.3.0 juga v7: tab <span class="mono">Notifikasi</span>, <span class="mono">DataUnit</span>; kolom Otomatis, CekSampai, DaftarJudul, EditSejak, SeqCek, TerakhirOtomatis di Target; Config SINKRON_OTOMATIS, SINKRON_JAM, SINKRON_HARI, CEK_SAJA_HARI), "N target: sinkron otomatis mulai Cek saja", dan <b>Pemicu sinkron otomatis dipasang (tiap 15 menit; jam aktif 07:00–20:00)</b>. Tidak ada error merah.'],
      ['Perbarui deployment', '<b>Deploy › Manage deployments</b> → deployment yang ada → ikon pensil (<b>Edit</b>) → Version: <b>New version</b> → Description <span class="mono">F4b</span> → <b>Deploy</b>. URL web app tetap sama.'],
      ['Buka aplikasi', 'Buka Web app URL dan login sebagai admin. Kanan atas ada <b>lonceng</b> dan label <b>ADMIN · nama</b>. Kiri bawah tertulis <b>Versi {{VERSI}} · F4b</b>. Bila masih versi lama: deployment belum diperbarui, lalu muat ulang dengan <kbd>Ctrl</kbd>+<kbd>F5</kbd>.'],
      ['Cek pemicu', 'Di editor Apps Script buka ikon jam (<b>Triggers</b>): ada <span class="mono">sinkronOtomatis</span> · Time-based · Every 15 minutes, dan <span class="mono">pindahArsipTerjadwal</span> (bulanan). Jangan dobel; bila ada dua <span class="mono">sinkronOtomatis</span>, hapus satu.']],
    'Akun ini belum punya project SKM': [S_BARU, S_MANIFEST, S_TEMPEL, S_IZIN_F2, S_SETUP, S_CATAT,
      ['Deploy sebagai Web app', '<b>Deploy › New deployment</b> → ikon roda gigi → <b>Web app</b>. Execute as: <b>Me</b> · Who has access: <b>Anyone with Google account</b> → <b>Deploy</b> → salin <b>Web app URL</b>.'],
      ['Login pertama', 'Buka Web app URL → masuk dengan <span class="mono">admin</span> + password sementara → buat password baru.']]
  },
  fileDesc: ['Pengaturan project: zona Asia/Jakarta dan mode Web app. Izin dideteksi otomatis oleh Google.', 'Seluruh aplikasi (server + tampilan + teks script penerima) dalam satu file.'],
  post: `<div class="card"><h2>Kalau ada masalah</h2><div class="checks one">
      <div><i></i><span>Halaman Google Sheet menulis <b>"Pemicu 15 menit belum terpasang"</b> → jalankan <span class="mono">setup()</span> sekali lagi, atau klik <b>Pasang pemicu</b> di kartu Sinkron otomatis.</span></div>
      <div><i></i><span>Notif "diubah di luar SKM" menulis <b>pelaku tidak tercatat</b> → di project script penerima sheet itu jalankan <span class="mono">skmPasang</span> sekali (pencatat edit). Untuk sebagian akun Gmail biasa, Google memang tidak memberi email pelaku; yang tampil hanya waktunya.</span></div>
      <div><i></i><span>Sinkron otomatis tidak jalan → cek jam aktif (bawaan 07:00–20:00), saklar <b>Aktif</b>, dan mode per sheet (Mati = hanya manual). Riwayat sinkron mencatat Oleh <b>otomatis</b>.</span></div>
      <div><i></i><span>Halaman menulis <b>"Izin Google untuk aplikasi belum lengkap"</b> → jalankan <span class="mono">mintaIzin</span> → <b>Select all</b> → <b>Allow</b>, lalu muat ulang.</span></div>
      <div><i></i><span>Ada error merah saat <b>Run</b> atau halaman tidak tampil → kirim screenshot-nya di chat.</span></div></div></div>`
};
PHASES.f5 = {
  dir: 'dist', judul: 'Instalasi SKM F5', h1: 'Pasang F5: laporan, export Excel & backup',
  versi: code => (code.match(/VERSI: '([^']+)'/) || [])[1],
  intro: '<b>v4.9.1 (F5.2)</b>: kontrak <b>tanpa PIC</b> hanya terlihat oleh ADMIN dan MASTER yang punya izin <b>Atur PIC</b> (MASTER biasa &amp; VIEWER tidak melihatnya di mana pun; muncul setelah PIC ditunjuk). Laporan tetap menghitung semua kontrak. Rata-rata hari di Laporan dihitung mulai kontrak yang masuk SKM 1 Januari 2027 (Config <span class="mono">RATA_MULAI</span>). <b>Code.gs diganti; database naik ke skema 11 otomatis (hanya menambah 1 baris Config).</b> v4.9.0 (F5.1): MASTER yang mengubah kontrak milik PIC lain dari detail kontrak otomatis jadi PIC-nya (ADMIN tidak; tanpa notif ke PIC lama). Izin <b>Atur PIC</b> bisa diberikan ke MASTER (Users › izin tambahan). Semua user bisa melihat filter <b>Diarsipkan</b>; semua MASTER bisa mengembalikan kontrak dari arsip. v4.8.1: kartu Laporan jadi 7 (Kontrak terdaftar, OPEN, BAST Done, CLOSE, CANCEL, rata-rata pengurusan BAST, nilai kontrak CLOSE); tabel Kendala per jenis urut sesuai Pengaturan › Kendala. <b>Hanya Code.gs yang diganti.</b> v4.8.0: F5 menambah menu <b>Laporan</b> (tahunan, triwulan, bulanan, pilih bulan; selesai = Sertim AR), tombol <b>Export xlsx</b> di Kontrak dan Log audit, dan <b>Backup</b> database (otomatis tiap minggu, manual, pulihkan) di halaman Sistem. Laporan tahunan dibuat otomatis tiap 1 Januari. Data F4b tetap dipakai. Butuh sekitar 10 menit. <b>Script penerima di sheet unit tidak perlu diganti.</b>',
  pre: `<div class="card warn"><h2>Sebelum mulai</h2><p class="muted" style="margin-top:8px">Pakai <b>akun Gmail khusus FF</b> dan project <b>Status Kontrak Manager</b> yang sudah berjalan (v4.7.x atau v4.8.0). Migrasi skema ke <b>v11</b> berjalan otomatis dan <b>hanya menambah</b> (Config RATA_MULAI; dari v4.7.x juga BACKUP_HARI, BACKUP_JAM, BACKUP_SIMPAN dan pemicu harian <span class="mono">tugasHarian</span>). Izin Google yang dipakai sama dengan sebelumnya (Drive, Sheet, pemicu). Bila Google tetap meminta izin saat Run, ikuti langkahnya (Select all → Allow).</p></div>
    <div class="card"><h2>Yang harus diganti</h2><div class="checks one">
      <div><i></i><span><b>Code.gs</b>: <b>ya</b> → tempel, jalankan <span class="mono">setup()</span> (memasang pemicu harian backup/laporan), New version.</span></div>
      <div><i></i><span><b>appsscript.json</b>: tidak berubah (boleh ditempel ulang, isinya sama).</span></div>
      <div><i></i><span><b>Script penerima di sheet unit</b>: <b>tidak</b> (tetap v4).</span></div>
      <div><i></i><span><b>Database</b>: migrasi otomatis ke <b>skema 11</b> saat <span class="mono">setup()</span>: hanya <b>menambah 1 baris Config</b> <span class="mono">RATA_MULAI = 2027-01-01</span>. Tidak ada kolom/tab baru, data tidak diubah. Dari v4.7.x: sekalian menambah 3 baris Config backup (skema 10). Folder Drive <span class="mono">SKM_Backup</span> dan <span class="mono">SKM_Laporan</span> dibuat otomatis saat pertama dipakai.</span></div></div></div>
    <div class="card"><h2>Yang baru di v4.9.1 (F5.2)</h2><div class="checks">
      <div><i></i><span>Kontrak <b>tanpa PIC</b> disembunyikan (di server) dari MASTER tanpa izin Atur PIC dan VIEWER: daftar, Beranda, Perlu Perhatian, Antrian, Google Sheet, Export, pencarian arsip, lonceng</span></div>
      <div><i></i><span>Setelah PIC ditunjuk → kontrak muncul untuk semua (±30 detik). PIC dikosongkan → hilang lagi; bila sedang dibuka, panel detail ditutup + pesan</span></div>
      <div><i></i><span>MASTER biasa tidak melihat chip/filter <b>Tanpa PIC</b> dan kartu "Kontrak tanpa PIC"; kontrol PIC tetap terkunci</span></div>
      <div><i></i><span>MASTER yang mendaftarkan kontrak baru otomatis jadi PIC-nya</span></div>
      <div><i></i><span><b>Laporan</b> tetap menghitung semua kontrak; baris tanpa PIC tampil tapi tidak bisa diklik oleh MASTER biasa</span></div>
      <div><i></i><span>Rata-rata hari (pengurusan BAST, per tahap, kendala) hanya untuk kontrak yang masuk SKM mulai <b>01/01/2027</b>; atur di Sistem › Config <span class="mono">RATA_MULAI</span></span></div></div></div>
    <div class="card"><h2>Yang baru di v4.9.0 (F5.1)</h2><div class="checks">
      <div><i></i><span>Perubahan dari <b>detail kontrak</b> oleh MASTER lain (Update detil, tahap, kendala, UIC, data, BAST, SO/MI, buka lagi/kembalikan arsip, Salin ke SKM di tab Sheet unit) → <b>PIC pindah ke dia</b>; tercatat <span class="mono">PIC_OTOMATIS</span> di Riwayat &amp; Log</span></div>
      <div><i></i><span>Tidak memindah PIC: tombol di lonceng notif, Perlu Perhatian, Antrian, Gabungkan, centang banyak, sinkron, upload/import, dan semua perubahan oleh ADMIN</span></div>
      <div><i></i><span>Kontrak <b>tanpa PIC</b>: tetap tanpa PIC bila diubah MASTER biasa; jadi milik MASTER yang punya izin <b>Atur PIC</b></span></div>
      <div><i></i><span>Users › izin tambahan <b>Atur PIC</b> untuk MASTER tertentu</span></div>
      <div><i></i><span>Filter <b>Diarsipkan</b> untuk semua user; <b>Kembalikan dari arsip</b> untuk semua MASTER (Arsipkan tetap ADMIN)</span></div></div></div>
    <div class="card"><h2>Yang baru di F5 (v4.8.0)</h2><div class="checks">
      <div><i></i><span>Menu <b>Laporan</b>: periode Tahunan / Triwulan / Bulanan / Pilih bulan, filter PIC / Segment / Populasi / Customer</span></div>
      <div><i></i><span>Angka utama, grafik masuk vs selesai, rata-rata hari per tahap, kendala per jenis, per PIC, per kelompok, daftar kontrak (klik → detail)</span></div>
      <div><i></i><span><b>Selesai = Sertim AR</b>. CLOSE tanpa tanggal Sertim AR tidak dihitung selesai (ditandai)</span></div>
      <div><i></i><span>Unduh laporan <b>xlsx</b> (13 tab) dan <b>Cetak / PDF</b></span></div>
      <div><i></i><span>Kontrak › <b>Export xlsx</b>: hasil filter / semua aktif / termasuk arsip; tab BAST, SO/MI, Kendala, Riwayat tahap</span></div>
      <div><i></i><span>Log audit › <b>Export xlsx</b> sesuai filter</span></div>
      <div><i></i><span>Sistem › <b>Backup</b>: otomatis Minggu ±02.00, simpan 8 salinan, Backup sekarang, jadwal, <b>Pulihkan</b> (ketik PULIHKAN), gagal → notif + coba lagi 1 jam</span></div>
      <div><i></i><span>Tiap 1 Januari: <b>laporan tahunan otomatis</b> ke Drive (SKM_Laporan) + notif; file arsip &amp; log tahun lalu dibackup sekali</span></div></div></div>`,
  steps: {
    'Update project yang sudah ada': [
      ['Buka project yang sama', 'Login dengan <b>akun Gmail khusus FF</b>, buka <b>script.google.com</b> → project <b>Status Kontrak Manager</b>.'],
      ['Ganti isi Code.gs', 'Klik <span class="mono">Code.gs</span> → <kbd>Ctrl</kbd>+<kbd>A</kbd> → hapus → tempel hasil <b>Salin Code.gs</b>. Simpan dengan <kbd>Ctrl</kbd>+<kbd>S</kbd>. (<span class="mono">appsscript.json</span> tidak berubah; boleh ditempel ulang dari <b>Salin appsscript.json</b>.) <b>Jangan digabung dalam satu file.</b>'],
      ['Jalankan setup()', 'Pilih fungsi <span class="mono">setup</span> → <b>Run</b>. Log menulis migrasi skema ke <span class="mono">v11</span>: <span class="mono">Isi awal Config: RATA_MULAI=2027-01-01</span> (dari v4.7.x juga <span class="mono">BACKUP_HARI, BACKUP_JAM, BACKUP_SIMPAN</span>), <span class="mono">Pemicu harian dipasang</span>, lalu <span class="mono">Selesai (aplikasi v{{VERSI}}, skema v11)</span>. ' + 'Bila diminta izin: <b>Review permissions</b> → akun FF → <b>Advanced</b> → <b>Go to Status Kontrak Manager (unsafe)</b> → <b>Select all</b> → <b>Allow</b>. Tidak ada error merah.'],
      ['Perbarui deployment', '<b>Deploy › Manage deployments</b> → deployment yang ada → ikon pensil (<b>Edit</b>) → Version: <b>New version</b> → Description <span class="mono">F5</span> → <b>Deploy</b>. URL web app tetap sama.'],
      ['Buka aplikasi', 'Buka Web app URL dan login sebagai admin. Menu kiri punya <b>Laporan</b>. Kiri bawah tertulis <b>Versi {{VERSI}} · F5</b>. Bila masih versi lama: deployment belum diperbarui, lalu muat ulang dengan <kbd>Ctrl</kbd>+<kbd>F5</kbd>.'],
      ['Cek pemicu', 'Di editor Apps Script buka ikon jam (<b>Triggers</b>): ada <span class="mono">tugasHarian</span> · Time-based · Day timer ±02.00, <span class="mono">sinkronOtomatis</span> (15 menit), dan <span class="mono">pindahArsipTerjadwal</span> (bulanan). Masing-masing satu saja; bila dobel, hapus satu.']],
    'Akun ini belum punya project SKM': [S_BARU, S_MANIFEST, S_TEMPEL, S_IZIN_F2, S_SETUP, S_CATAT,
      ['Deploy sebagai Web app', '<b>Deploy › New deployment</b> → ikon roda gigi → <b>Web app</b>. Execute as: <b>Me</b> · Who has access: <b>Anyone with Google account</b> → <b>Deploy</b> → salin <b>Web app URL</b>.'],
      ['Login pertama', 'Buka Web app URL → masuk dengan <span class="mono">admin</span> + password sementara → buat password baru.']]
  },
  fileDesc: ['Pengaturan project: zona Asia/Jakarta dan mode Web app. Tidak berubah sejak F4b.', 'Seluruh aplikasi (server + tampilan + teks script penerima) dalam satu file.'],
  post: `<div class="card"><h2>Kalau ada masalah</h2><div class="checks one">
      <div><i></i><span>Kartu Backup menulis <b>"Pemicu harian belum terpasang"</b> → klik <b>Pasang pemicu</b>, atau jalankan <span class="mono">setup()</span> sekali lagi.</span></div>
      <div><i></i><span><b>Unduh xlsx</b> / <b>Export</b> gagal dengan pesan izin → jalankan <span class="mono">mintaIzin</span> → <b>Select all</b> → <b>Allow</b>, lalu muat ulang.</span></div>
      <div><i></i><span>Laporan lambat (&gt; 30 detik) → wajar untuk periode yang membaca banyak arsip; hasil disimpan 6 jam, buka ulang langsung muncul. Catat lamanya di laporan uji.</span></div>
      <div><i></i><span>Setelah <b>Pulihkan</b>: semua orang login ulang. Di halaman Google Sheet jalankan <b>Cek saja</b> dulu sebelum Update.</span></div>
      <div><i></i><span>Laporan tahunan bisa dibuat manual dari editor: pilih fungsi <span class="mono">buatLaporanTahunan</span> → Run (tahun lalu).</span></div>
      <div><i></i><span>Ada error merah saat <b>Run</b> atau halaman tidak tampil → kirim screenshot-nya di chat.</span></div></div></div>`
};
PHASES.ui5 = Object.assign({}, PHASES.f5, {
  judul: 'Instalasi SKM v5', h1: 'Pasang v5: tampilan baru',
  intro: '<b>v5.22.1</b> (patch): pertanyaan <b>belum disimpan</b> memakai jendela SKM, tanpa alamat Google yang panjang. Sudah memasang v5.22.0 → ganti Code.gs saja. Belum → ikuti juga catatan v5.22.0. <b>v5.22.0</b>: <b>Ganti kontrak</b>. Kontrak awal yang cancel dikaitkan ke kontrak penggantinya, dan baris nomor awal di sheet unit terus diisi. Yang diganti: Code.gs, lalu jalankan <span class="mono">setup()</span>. <b>Uji dulu di salinan</b>, jangan langsung ke versi yang dipakai tim. <b>v5.21.3</b> (patch): kontrak yang ikut preceding, BAKD, atau BAST Eksepsi sekarang <b>berlabel sama dengan induknya</b> (Closed ikut Closed). Yang diganti hanya Code.gs. <b>v5.21.2</b> (patch): kolom Terakhir diubah <b>tidak lagi tertutup pembagian PIC</b>, jadi update teman terlihat. Yang diganti: Code.gs, lalu jalankan <span class="mono">setup()</span>. <b>v5.21.1</b>: kolom <b>Terakhir diubah</b> di tabel Kontrak, lengkap dengan perpindahan PIC. Yang diganti: Code.gs, lalu jalankan <span class="mono">setup()</span>. <b>v5.21.0</b>: <b>backup setiap hari</b> dan sebelum upload, <b>warna tombol baru</b>, dan <b>kata yang lebih mudah</b> (Closed, Antrean, Cek dulu, Tulis ke sheet). Yang diganti: Code.gs, lalu jalankan <span class="mono">setup()</span> (database naik ke skema 17 otomatis). <b>Uji dulu di salinan</b>, jangan langsung ke versi yang dipakai tim. <b>v5.20.2</b> (patch): kotak cari di Kontrak tidak lagi menimpa judul halaman saat digulir. Termasuk semua isi v5.20.1. Yang diganti hanya Code.gs. <b>v5.20.1</b> (patch): <b>perbaikan Bagian A</b> dari telaah UI/UX: angka sama di semua halaman, alarm tidak ada yang hilang, kartu Beranda bisa diklik. Yang diganti hanya Code.gs. <b>Uji dulu di salinan</b>, jangan langsung ke versi yang dipakai tim. <b>v5.20.0</b>: <b>Ubah target jadi satu halaman</b>, dengan cek sebelum disimpan. Yang diganti hanya Code.gs. <b>v5.19.1</b> (patch): kolom tujuan di sheet unit yang <b>diganti</b> sekarang diikuti. Yang diganti hanya Code.gs. <b>v5.19.0</b>: <b>nama customer mirip</b> cukup diputuskan sekali per nama, dan diingat untuk kontrak baru. Yang diganti: Code.gs, lalu jalankan <span class="mono">setup()</span> (database naik ke skema 14 otomatis). <b>v5.18.1</b> (patch): <b>Bagi rata</b> menampilkan jelas dibagi ke siapa saja. Yang diganti hanya Code.gs. <b>v5.18.0</b>: <b>progres terlihat</b> juga saat Upload Excel dan Import data lama. Yang diganti hanya Code.gs. <b>v5.17.3</b> (patch): <b>filter Sheet unit</b> di daftar Kontrak. Yang diganti hanya Code.gs. <b>v5.17.2</b> (patch): <b>progres terlihat</b> saat mendaftarkan banyak nomor dari Antrian. Yang diganti hanya Code.gs. <b>v5.17.1</b> (patch): <b>kotak centang di kepala tabel Antrian</b> untuk memilih semua hasil saringan. Yang diganti hanya Code.gs. <b>v5.17.0</b>: <b>cari dan filter di Antrian</b>, dan UIC di sheet yang bukan FF tidak lagi diganti SO-FF tanpa ditanya. Yang diganti hanya Code.gs. <b>v5.16.1</b> (patch): <b>Cek dan Update sheet unit</b> kuat untuk sheet puluhan ribu baris, dan hasilnya tetap diambil bila sambungan putus. Yang diganti hanya Code.gs. <b>v5.16.0</b>: <b>draft sheet unit</b> (isian Tambah / Ubah target tidak hilang lagi saat pindah menu) dan <b>hasil Cek diringkas per nomor kontrak</b>. Yang diganti hanya Code.gs. <b>v5.15.3</b> (patch): kontrak <b>BAST Done tanpa UIC otomatis SO-FF</b>, dan UIC di sheet unit tidak lagi dikosongkan SKM. <b>v5.15.2</b> (patch): <b>suara halaman login</b> mulai dari klik atau ketikan pertama, tidak perlu mute lalu unmute lagi. <b>v5.15.1</b> (patch): tema login dipilih langsung dari <b>tiga ikon</b> (tongkat, kucing, bunga). File <span class="mono">piknik</span> tidak perlu ditempel lagi bila sudah terpasang dari v5.15.0. <b>v5.15.0</b>: <b>login piknik</b>. Halaman login jadi tepi sungai yang bisa disentuh; gambarnya ikut jam dan cuaca. <b>Sejak versi ini ada satu file tambahan: piknik.html.</b> Database dan script penerima tidak berubah. <b>v5.14.1</b> (patch): pilihan warna tongkat di halaman login dihapus, tongkatnya satu saja. <b>v5.14.0</b>: <b>login baru dan SKM lebih enak dipakai</b>. Kucing gambar tinta, tongkat lebih rinci, sapaan dari cahaya; cap CLOSE, tahap bergeser, angka bergulir; Antrian, Log, Peran, dan tur lebih mudah dibaca. Database dan script penerima tidak berubah. <b>v5.13.1 dan v5.13.2</b> (patch): perbaikan bug dan tabel yang keluar kotak. <b>v5.13.0</b>: <b>animasi tunggu saat tombol Masuk ditekan</b>. Tombol terisi air dari kiri ke kanan selama server memeriksa akun (tema kucing dan tongkat); di tema kucing, kucing juga bermain bola benang. Database dan script penerima tidak berubah. <b>v5.12.1</b> (patch, Review UX 4): sisa teks lama dirapikan (aging → umur di tahap, menu Google Sheet → Sheet unit, Config → Pengaturan, di-update → ditulis ke sheet, K-…-B1 → BAST 1), Tim per PIC tidak melebar lagi, ⓘ FF dan script penerima, Antrian kosong memandu. <b>v5.12.0</b>: <b>rapikan hasil Review UX 3</b>. Update SI di Dashboard dikelompokkan (tanpa tanggal); umur di tahap satu angka di semua layar; tanggal tidak lagi tampil mentah; rata-rata dari kurang dari 5 kontrak ditulis belum cukup data; nama menu Indonesia; ⓘ arti UIC/FF/SO/MI/AR/Sertim; halaman Sistem dan Sheet unit lebih ringkas. Database dan script penerima tidak berubah. <b>v5.11.1</b> (patch): tombol <b>Buka sheet ↗</b> ke file Google Sheet unit (daftar, detail, alarm, notifikasi); kelompok Tidak perlu di hasil Cek bisa dibuka lagi. <b>v5.11.0</b>: <b>hasil pemeriksaan per kelompok</b>. Upload Excel, Import data lama dan Sinkronisasi sheet unit langsung dibuka di yang perlu diperiksa (Error, Peringatan, Nomor baru, Alarm); yang dilewati dilipat; error bisa disaring per alasan. Hanya tampilan; database dan script penerima tidak berubah. <b>v5.10.3</b> (patch): <b>simpan bersamaan tidak ditolak lagi</b>. Bila server sedang dipakai orang lain, perubahan <b>antre</b> dan dikirim ulang sendiri (tanda "Menunggu giliran menyimpan…"), untuk semua aksi yang menyimpan (ganti password, simpan user, kontrak, BAKD, upload, pengaturan…). Server menunggu giliran 45 detik (dulu 20); Log ditulis sesudah giliran selesai sehingga giliran lebih singkat. <b>v5.10.2</b> (patch): <b>No. SO disimpan angkanya saja</b> (so-010272 → 010272, SO 10271 → 10271, SO.10222 → 10222); SO lama di database ikut dirapikan saat setup(). <b>No. MI tidak diubah</b> (tetap MI.9801/xxx/…/2026). <b>v5.10.0</b>: <b>kontrak saling terkait</b>. <b>Adendum</b> dicatat di Ubah kontrak (nomor lama tetap dikenali sheet). <b>BAKD / BAST Eksepsi</b>: beberapa kontrak diproses lewat satu nomor (BAKD-0007 / EKS-0003); BAST BAKD terkunci sampai No. BAKD Perikatan diisi. Kendala baru <b>BAST Preceding</b> untuk kontrak perpanjangan. Laporan &amp; Export menghitung kelompok sekali. Upload Excel: satu sel berisi beberapa nomor → pilih BAKD / BAST Eksepsi. <b>Database naik ke skema 13 otomatis</b> (4 kolom baru di Kontrak, kendala baru). <b>Script penerima tidak perlu diganti.</b> <b>v5.9.0</b>: <b>database naik ke skema 12 otomatis</b> (tab baru Customer, kolom baru). Label form seragam; <b>Jenis Dok dihapus</b> dari form, Pengaturan, Field wajib, Beres-beres, template &amp; Export; <b>template upload 14 kolom</b> (tahap ditentukan dari Tanggal BAST / Sertim); <b>Sertim AR terkunci</b> sampai BAST Done bertanggal; Perlu Perhatian baru: <b>Sertim ada, tanggal BAST kosong</b> dan <b>Nama customer mirip</b>; <b>nama customer baku</b> (✎ ubah sekali, semua kontrak ikut, tercatat); Takeout dihitung menurut <b>bulan tanggal Sertim AR</b>; rata-rata Laporan ikut tanggal dokumen (kontrak input susulan tidak ikut; Config RATA_MULAI dihapus). <b>Script penerima tidak perlu diganti.</b> <b>v5.7.4</b> (patch): tanpa garis antara kepala &amp; tab; kartu HP Tahap/Kendala/Referensi: kode kiri, panah di kanannya. <b>v5.7.3</b> (patch): kepala halaman terkunci saat menggulir, kotak akun = role · alias, halaman Sistem bertab. <b>v5.7.2</b> (patch): sapaan Beranda per role, layar memuat "Halo, [Nama]!". <b>v5.7.1</b> (patch): logo menu kiri pas di tengah, kartu Beranda bawah tidak bercelah. <b>v5.7.0</b>: <b>warna baru</b> (terang: abu kabut, teal, coral · gelap: navy, mint, pink) dan <b>halaman login baru</b> dua mode: <b>tongkat</b> (ayunkan → Lumos → form muncul) dan <b>kucing</b> dengan suara rekaman asli. <b>v5.6.1</b>: menu kiri dibuka dengan klik logo, label pendek di bawah ikon, ikon Tahap &amp; aturan baru, tabel Google Sheet di HP terlipat rapi. <b>v5.6.0</b>: semua file SKM masuk satu folder <b>si_SKM</b> di My Drive, plus fungsi <b>reset</b> untuk mulai dari nol (file uji lama dipindah ke folder uji, tidak dihapus). Berisi juga perbaikan login v5.5.1 dan Mockup UI4 (v5.5.0). Hanya Code.gs yang diganti.',
  pre: `<div class="card warn"><h2>Sebelum mulai</h2><p class="muted" style="margin-top:8px">Pakai <b>akun Gmail khusus FF</b> dan project yang sudah berjalan (v4.9.1 atau v5.x). <b>v5.10.0: migrasi skema 12 → 13 berjalan otomatis</b> saat setup() / aplikasi dibuka: kolom baru Kontrak <span class="mono">IndukID, Ikut, Grup, KodeGrup</span> dan kendala baru <span class="mono">BAST Preceding</span>. Dari versi lebih lama, migrasi v5.9.0 (skema 12) ikut jalan dulu. <b>v5.9.0: migrasi skema 11 → 12 berjalan otomatis</b> saat setup() / aplikasi dibuka: tab baru <span class="mono">Customer</span>, kolom baru <span class="mono">CustID, EndCustID, CustMirip</span> (Kontrak) dan <span class="mono">SertimTunda</span> (BAST), Config <span class="mono">RATA_MULAI</span> dihapus, semua kontrak lama diberi nama customer baku. Data lama tidak dihapus. Izin Google sama dengan sebelumnya. Ukuran Code.gs naik ke ±1,1 MB karena huruf ikut tertanam: menempel di editor bisa butuh beberapa detik.</p></div>
    <div class="card"><h2>Yang harus diganti</h2><div class="checks one">
      <div><i></i><span><b>Code.gs</b>: <b>ya</b> → tempel, jalankan <span class="mono">setup()</span>, New version.</span></div>
      <div><i></i><span><b>File HTML baru <span class="mono">piknik</span></b>: <b>tidak, bila sudah ditambah di v5.15.0</b> (isinya sama). Belum ada → tambah sekali (gambar dan suara login piknik, ±1,8 MB).</span></div>
      <div><i></i><span><b>appsscript.json</b>: tidak berubah (boleh ditempel ulang, isinya sama).</span></div>
      <div><i></i><span><b>Script penerima di sheet unit</b>: <b>tidak</b> (tetap v4).</span></div>
      <div><i></i><span><b>Database</b>: <b>v5.22.1 tidak mengubah database</b>. <b>v5.22.0 → skema 18 otomatis</b> saat <span class="mono">setup()</span>: satu kolom baru <span class="mono">PenggantiID</span> di tab Kontrak, kosong. Data lain tidak diubah. <b>v5.21.3 tidak mengubah database</b>. <b>v5.21.2 → skema 17 otomatis</b> saat <span class="mono">setup()</span>: satu kolom baru <span class="mono">UbahAkhir</span> di tab Kontrak, diisi dari data dan Log yang ada. Data lain tidak diubah. <b>v5.21.1 → skema 16 otomatis</b> saat <span class="mono">setup()</span>: satu kolom baru <span class="mono">PicPindah</span> di tab Kontrak, diisi dari Log. Data lain tidak diubah. <b>v5.21.0 → skema 15 otomatis</b> saat <span class="mono">setup()</span>: jadwal backup jadi setiap hari, simpan 14 salinan. Bila jumlahnya sudah diatur di atas 14, angka itu tetap dipakai. Data kontrak tidak diubah. <b>v5.20.2, v5.20.1, v5.20.0, dan v5.19.1 tidak mengubah database</b>. <b>v5.19.0 → skema 14 otomatis</b> saat <span class="mono">setup()</span>: kolom baru <span class="mono">Ke</span> di tab <span class="mono">Customer</span>; keputusan “Pakai” yang lama diingat; nama yang hanya beda angka jadi customer sendiri. Tulisan nama di kontrak tidak diubah. Hasilnya tercatat di Log. <b>v5.16.0 sampai v5.18.1 tidak mengubah database</b> (draft disimpan di Script Properties, bukan di database). <b>v5.15.3</b>: skema tetap 13, tapi saat <span class="mono">setup()</span> kontrak BAST Done yang UIC-nya kosong <b>diisi SO-FF sekali</b> (tercatat di Log). <b>v5.11.0 sampai v5.15.2 tidak mengubah database</b>. <b>v5.10.2</b>: tab <span class="mono">OrderInternal</span> kolom NoOrder baris SO ditulis angkanya saja (awalan SO dibuang; baris MI tidak disentuh; tiap perubahan tercatat di Log UBAH_ORDER); skema tetap 13. <b>v5.10.0 → skema 13 otomatis</b>: kolom Kontrak <span class="mono">IndukID, Ikut, Grup, KodeGrup</span> (kosong untuk kontrak lama), baris Ref_Kendala <span class="mono">BAST_PRECEDING</span> "BAST Preceding". Data lama tidak diubah. <b>v5.9.0 → skema 12</b>: tab <span class="mono">Customer</span> (daftar nama baku), kolom Kontrak <span class="mono">CustID, EndCustID, CustMirip</span>, kolom BAST <span class="mono">SertimTunda</span>, baris Config <span class="mono">RATA_MULAI</span> dihapus, kontrak lama diberi nama baku (urut tanggal dibuat; nama mirip masuk Perlu Perhatian). Kolom JenisDok tetap ada di database (tidak dipakai lagi). Kontrak di file arsip tidak dimigrasi (memakai nama tertulis). Sejak v5.0: baris Config <span class="mono">APP_NAMA</span> bila masih nama lama "Status Kontrak Manager" diganti jadi "Status-Kontrak Manager" (bila Anda pernah mengganti nama sendiri, tidak disentuh). Pilihan tema &amp; kunci menu tiap akun disimpan di Script Properties (<span class="mono">UIPREF_username</span>), bukan di database.</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.22.1</h2><div class="checks">
      <div><i></i><span><b>Pertanyaan “belum disimpan”</b> memakai jendela SKM: form kontrak, jendela lain yang berisi isian, Tahap &amp; aturan, dan Keluar. Dulu memakai kotak bawaan Chrome yang menulis alamat Google panjang</span></div>
      <div><i></i><span><b>Pesan gagal</b> yang muncul selagi form kontrak terbuka sekarang tampil di depan form. Dulu tertutup form</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.22.0 (Ganti kontrak)</h2><div class="checks">
      <div><i></i><span><b>Form Ubah kontrak</b>: kotak <b>No. kontrak baru</b>, lalu pilih <b>Ganti kontrak</b> atau <b>Adendum kontrak</b>. Hanya ADMIN dan PIC kontrak itu</span></div>
      <div><i></i><span><b>Ganti kontrak</b>: kontrak awal cancel dan diarsipkan, tidak dihapus. Kontrak pengganti dibuat dari tahap awal, data dan SO/MI disalin. Bila nomornya sudah ada di SKM, hanya dikaitkan. Dua-duanya saling bisa diklik, dan nomor awal tetap bisa dicari</span></div>
      <div><i></i><span><b>Di sheet unit</b>, baris nomor awal ditulis <i>Kontrak pengganti [no] tahap …</i> atau <i>Kontrak adendum [no] tahap …</i> (atau <i>kendala …</i>). UIC mengikuti kontrak pengganti. Kalimat adendum yang lama ikut berganti saat Tulis ke sheet berikutnya</span></div>
      <div><i></i><span><b>Antrean</b>: menu <b>Ini kontrak lama, ganti nomor</b> punya dua centang yang sama. Nomor yang dicatat lewat form juga keluar dari Antrean</span></div>
      <div><i></i><span><b>Salah pilih</b>: buka lagi kontrak awal, kaitannya lepas. Kontrak pengganti tetap ada</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.21.3</h2><div class="checks">
      <div><i></i><span><b>Label status</b>: kontrak yang ikut preceding, BAKD, atau BAST Eksepsi tertulis Closed bila induknya Closed. Dulu datanya sudah Closed, tetapi labelnya masih Open</span></div>
      <div><i></i><span><b>Umur di tahap</b> kontrak itu mengikuti BAST induknya. Ringkasan pagi tidak lagi menagih BAST dan kendala yang sudah diwakili induknya</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.21.2</h2><div class="checks">
      <div><i></i><span><b>Kontrak, kolom Terakhir diubah</b>: admin membagi PIC tidak lagi mengganti nama dan jamnya. Yang tampil perubahan terakhir yang sebenarnya, termasuk bila admin mengubah nilai kontrak. PIC tidak berubah jadi admin</span></div>
      <div><i></i><span><b>Belum pernah diubah</b>: tertulis tanggal kontrak dibuat dan “dibuat …”</span></div>
      <div><i></i><span><b>Update lama</b> diisi dari Log saat <span class="mono">setup()</span>. Pembagian PIC tetap tercatat di tab Riwayat</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.21.1</h2><div class="checks">
      <div><i></i><span><b>Kontrak</b>: kolom <b>Terakhir diubah</b> berisi tanggal, jam, dan nama pengubah, di paling kanan. PIC berpindah karena PIC baru mengubah kontrak → tertulis <b>Akhmad → Nadya</b>. Klik judulnya untuk mengurutkan. Di HP tertulis di kartu. Di jendela yang sempit kolom ini disembunyikan</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.21.0 (Bagian B)</h2><div class="checks">
      <div><i></i><span><b>Backup</b>: setiap hari sekitar pukul 02.00, simpan 14 salinan terakhir</span></div>
      <div><i></i><span><b>Backup sebelum upload</b>: Upload Excel dan Import data lama membuat salinan dulu, simpan 5 terakhir. Backup gagal → data belum diubah, bisa dicoba lagi</span></div>
      <div><i></i><span><b>Warna tombol</b>: utama hijau tua (tema gelap: mint). Merah hanya untuk tindakan berisiko: merah muda di daftar, merah penuh di konfirmasi terakhir. Tombol Tutup putih</span></div>
      <div><i></i><span><b>Sheet unit</b>: tombol jadi <b>Cek dulu</b> dan <b>Tulis ke sheet</b>, hasilnya ditulis sebagai kalimat</span></div>
      <div><i></i><span><b>Kata</b>: Open, Closed, dan Antrean di layar. Isi database, kolom Status di Excel, dan tulisan ke sheet unit tetap</span></div>
      <div><i></i><span><b>Kalimat</b>: lonceng, penjelasan ⓘ, Antrean kosong, Perlu Perhatian, Beres-beres, dan tunggu laporan lebih pendek dan jelas</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.20.2</h2><div class="checks">
      <div><i></i><span><b>Kontrak</b>: kotak cari, Filter, dan Tambah kontrak tidak lagi menimpa judul halaman saat daftar digulir</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.20.1 (perbaikan Bagian A)</h2><div class="checks">
      <div><i></i><span><b>Angka sama</b> di Beranda, Kontrak, Laporan, dan Tahap &amp; aturan. Kontrak yang tidak dihitung disebut jumlah dan alasannya</span></div>
      <div><i></i><span><b>Semua alarm sheet unit terlihat</b>. Dulu paling banyak 20 per sheet. Jumlahnya baru lengkap setelah Cek berikutnya</span></div>
      <div><i></i><span><b>Beranda</b>: lima kartu angka dan batang Takeout membuka daftar kontraknya</span></div>
      <div><i></i><span><b>Kontrak</b>: bar aksi menempel di bawah layar, jadi baris tidak bergeser saat mencentang</span></div>
      <div><i></i><span><b>Sheet unit</b> jadi kartu di layar 768 sampai 1260 px. <b>Tinjau</b> langsung ke alarm yang dipilih</span></div>
      <div><i></i><span>Perbaikan tampilan lain: Rp 9,6 jt, tahap di HP, angka merah di lonceng, tombol Gabungkan, garis bawah di Beres-beres, label menu samping, kolom Ukuran backup</span></div>
      <div><i></i><span>Script penerima tetap <b>v4</b>. File <span class="mono">piknik</span>, appsscript.json, dan database tidak berubah</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.20.0 (Ubah target satu halaman)</h2><div class="checks">
      <div><i></i><span><b>Satu halaman</b>, bukan lima langkah: Koneksi, Tab, Kolom, Baris &amp; nilai. Koneksi dites sendiri. Kode rahasia tertulis <b>Tersimpan</b>, tidak perlu diisi ulang</span></div>
      <div><i></i><span><b>Cek sebelum simpan</b>: apa yang berubah dan berapa sel yang akan ditulis, sebelum ada yang ditulis</span></div>
      <div><i></i><span>Kolom atau tab baru sudah berisi teks orang lain → <b>Biarkan</b> (pilihan awal) atau <b>Timpa</b></span></div>
      <div><i></i><span>Bisa mengosongkan tulisan SKM di <b>kolom lama</b>. Awalnya tidak dicentang; hanya sel yang isinya masih sama persis</span></div>
      <div><i></i><span>Tambah target tetap lima langkah. Script penerima tetap <b>v4</b>, file <span class="mono">piknik</span>, appsscript.json, dan database tidak berubah</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.19.1 (kolom tujuan diganti)</h2><div class="checks">
      <div><i></i><span>Kolom tujuan diganti di <b>Ubah target</b> → Update berikutnya menulis ke kolom baru. Dulu dikira “Diubah di luar SKM” dan tidak ditulis. Teks di kolom lama tidak dihapus SKM</span></div>
      <div><i></i><span>Baris baru di sheet untuk kontrak yang sudah pernah ditulis sekarang ikut diisi</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.19.0 (nama customer mirip)</h2><div class="checks">
      <div><i></i><span><b>Perlu Perhatian</b>: satu baris per nama, bukan per kontrak. Klik <b>Sama</b> atau <b>Customer beda</b> sekali → berlaku untuk semua kontrak dengan nama itu, dan diingat untuk kontrak baru. Salah klik: <b>Batalkan</b></span></div>
      <div><i></i><span>Angkanya beda = customer beda (TELKOM REGIONAL 1 dan 4), tidak ditanya lagi. REGIONAL IV dibaca sama dengan REGIONAL 4</span></div>
      <div><i></i><span><b>Tahap &amp; aturan → Nama customer</b>: lihat nama yang dianggap sama, <b>Pisahkan</b>, <b>Gabungkan</b>. Yang dulu mungkin salah klik ditandai <b>Cek lagi</b></span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.18.1 (Bagi rata ke siapa saja)</h2><div class="checks">
      <div><i></i><span>Kontrak → centang beberapa → <b>Bagi rata</b>: tiap nama punya kotak centang, ada <b>Pilih semua</b> dan <b>Kosongkan</b>. Angka di nama = kontrak OPEN sekarang → sesudah dibagi</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.18.0 (progres Upload &amp; Import)</h2><div class="checks">
      <div><i></i><span><b>Upload Excel</b> dan <b>Import data lama</b>: jendela progres dengan logo yang terisi, angka baris yang sudah tersimpan, dan perkiraan sisa waktu. Sama seperti Daftarkan di Antrian</span></div>
      <div><i></i><span>Bila berhenti di tengah, judul hasilnya <b>berhenti di tengah</b>, bukan “selesai”</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.17.3 (filter Sheet unit)</h2><div class="checks">
      <div><i></i><span>Kontrak → <b>Filter</b> → <b>Sheet unit</b>: tampilkan kontrak yang ada di satu Google Sheet, ada di lebih dari satu sheet, atau tidak ada di sheet mana pun. Menurut Cek terakhir tiap sheet</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.17.2 (progres mendaftarkan)</h2><div class="checks">
      <div><i></i><span><b>Logo terisi, batang maju, dan angka naik</b> selama nomor didaftarkan, dengan perkiraan sisa waktu. Kiriman pertama hanya 10 nomor supaya angkanya cepat bergerak</span></div>
      <div><i></i><span>Selama jalan, klik di luar atau Esc <b>tidak lagi menutup</b> jendelanya</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.17.1 (pilih semua di tabel Antrian)</h2><div class="checks">
      <div><i></i><span><b>Kotak centang di kepala tabel</b>: sekali klik memilih semua nomor yang cocok dengan saringan, klik lagi melepasnya. Tanda garis berarti baru sebagian yang dipilih</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.17.0 (cari dan filter Antrian)</h2><div class="checks">
      <div><i></i><span><b>Cari</b> nomor, customer, end customer, judul, atau keterangan. <b>Bisa menempel banyak nomor</b> dari Excel; nomor yang tidak ada di Antrian disebut keadaannya (sudah terdaftar, pernah diabaikan, atau belum ada)</span></div>
      <div><i></i><span><b>Filter</b>: UIC di sheet (ada pilihan <b>Semua yang bukan FF</b>), kolom penanda FF, sheet, tahun, keterangan update. Berlaku untuk seluruh Antrian, bukan hanya yang tampil</span></div>
      <div><i></i><span><b>Pilih hasil saringan</b> hanya mencentang nomor yang cocok. Centang tidak hilang saat saringan diganti</span></div>
      <div><i></i><span><b>Daftarkan</b>: bila UIC di sheet bukan FF, SKM bertanya dulu. Pilihan awalnya <b>Ikut UIC di sheet</b>. Dulu selalu jadi SO-FF lalu Update menimpa UIC di sheet</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.16.1 (Cek sheet besar)</h2><div class="checks">
      <div><i></i><span><b>Cek jauh lebih ringan</b>: Antrian ditulis sekali per Cek, bukan sekali per baris sheet. Simpan kontrak tim tidak lagi tertahan lama menunggu Cek</span></div>
      <div><i></i><span><b>Sambungan putus</b> (pesan "HTTP -1"): SKM mengambil hasilnya dari server. Cek yang belum sampai diulang sekali. <b>Update tidak pernah diulang sendiri</b></span></div>
      <div><i></i><span><b>Sheet puluhan ribu baris</b>: layar menampilkan paling banyak 300 baris per kelompok, jumlahnya tetap jumlah sebenarnya. Yang ditulis ke sheet tidak berubah</span></div>
      <div><i></i><span><b>Antrian</b> ditampilkan 200 nomor per kali. Daftarkan lebih dari 200 nomor sekaligus tidak lagi ditolak</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.16.0 (draft sheet unit)</h2><div class="checks">
      <div><i></i><span><b>Isian Tambah / Ubah target tersimpan sendiri</b>. Pindah menu, muat ulang, atau tutup tab: lanjutkan dari kartu di halaman <b>Sheet unit</b></span></div>
      <div><i></i><span>Saat dilanjutkan, SKM <b>membaca ulang koneksi dan judul kolom</b>, lalu Cek saja jalan lagi. Kolom yang hilang ditunjukkan namanya</span></div>
      <div><i></i><span>Draft hanya terlihat <b>akun pembuatnya</b> dan terhapus sendiri setelah <b>30 hari</b> tidak disentuh</span></div>
      <div><i></i><span><b>Hasil Cek dan Update</b>: baris dengan nomor dan isi yang sama jadi satu, mis. "40 baris". Angka di kartu menghitung <b>nomor</b>, bukan baris sheet. Yang ditulis ke sheet tetap semua barisnya</span></div>
      <div><i></i><span><b>Ubah target</b> tidak lagi ditolak "baru saja diubah orang lain" hanya karena sinkron otomatis berjalan</span></div>
      <div><i></i><span><b>Peran &amp; izin</b>: centang yang belum disimpan tetap ada saat pindah menu</span></div>
      <div><i></i><span>Kontrak dari <b>Upload dan Import</b> tanpa UIC langsung <b>SO-FF</b> di semua tahap. Kontrak lama tidak diubah</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.15.3 (UIC BAST Done)</h2><div class="checks">
      <div><i></i><span>Kontrak <b>BAST Done</b> yang UIC-nya kosong otomatis <b>SO-FF</b>, termasuk dari Upload dan Import. Kontrak lama dirapikan saat <span class="mono">setup()</span></span></div>
      <div><i></i><span>UIC di SKM kosong → <b>isi UIC di sheet unit dibiarkan</b>, tidak dihapus. Berlaku di semua tahap</span></div>
      <div><i></i><span>Sel yang telanjur dikosongkan terisi SO-FF lagi di <b>Update</b> berikutnya (hanya BAST Done)</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.15.2 (suara login)</h2><div class="checks">
      <div><i></i><span>Suara mulai dari <b>klik atau ketikan pertama</b> di mana saja, di semua tema. Dulu kucing bisa tetap diam</span></div>
      <div><i></i><span><b>Klik pertama di speaker</b> saat masih diam = menyalakan. Dulu malah mematikan</span></div>
      <div><i></i><span>Selama browser menahan suara, <b>ikon speaker berdenyut</b></span></div>
      <div><i></i><span>Setelah <b>Keluar</b>, halaman login langsung berbunyi</span></div>
      <div><i></i><span>Mau bunyi tanpa klik sama sekali? Di Chrome buka <span class="mono">chrome://settings/content/sound</span> → <b>Allowed to play sound</b> → <b>Add</b> → <span class="mono">https://script.google.com</span> (per komputer)</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.15.1 (ikon tema login)</h2><div class="checks">
      <div><i></i><span><b>Tiga ikon di kanan atas</b>: tongkat, kucing, bunga (= Piknik). Sekali klik langsung ganti; yang dipakai ditandai warna</span></div>
      <div><i></i><span><b>Garis tipis</b> memisahkan ikon tema dan ikon speaker</span></div>
      <div><i></i><span>HP: nama aplikasi jadi dua baris supaya ikon muat</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.15.0 (login piknik)</h2><div class="checks">
      <div><i></i><span><b>Halaman login Piknik</b>: daun, rumput, bunga, dan buku bisa disentuh. Tiap benda punya suara sendiri</span></div>
      <div><i></i><span><b>Gambar ikut jam</b>: 05.00 sampai 14.59 cerah, mulai 15.00 senja. <b>Hujan</b> menurut BMKG (Kuningan Barat) → gambar hujan, jam berapa pun</span></div>
      <div><i></i><span><b>Pilih tema login</b> di kanan atas: Tongkat sihir, Kucing, Piknik (sejak v5.15.1 berupa tiga ikon). Pilihan diingat di perangkat itu</span></div>
      <div><i></i><span><b>Yang tampil pertama</b>: Piknik. Perangkat yang dulu memilih Kucing tetap Kucing</span></div>
      <div><i></i><span>File piknik belum ada, internet lambat, atau komputer tanpa WebGL → <b>login tetap bisa</b></span></div>
      <div><i></i><span>Tetap: tongkat, kucing, aturan password, kunci akun, dan semua halaman setelah login</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.14.0 (login baru + rapikan pemakaian)</h2><div class="checks">
      <div><i></i><span><b>Login</b>: kucing gambar tinta (laptop tanpa garis pembatas), tongkat rinci (satu warna sejak v5.14.1), sapaan nama dari cahaya, suara baru, tanda Caps Lock</span></div>
      <div><i></i><span><b>Ganti password</b> memakai kucing yang sama</span></div>
      <div><i></i><span><b>Detail kontrak</b>: tahap bergeser, cap CLOSE + kertas warna + lama selesai, tanda Tersimpan di dekat kotak</span></div>
      <div><i></i><span><b>Beranda</b>: angka bergulir dengan selisih. <b>Perlu Perhatian</b>: baris yang selesai pergi. <b>Kontrak</b>: pencarian kosong menyebut yang dicari</span></div>
      <div><i></i><span><b>Kelompok BAKD/Eksepsi</b>: PIC otomatis dari kontraknya, tidak ditanya</span></div>
      <div><i></i><span><b>Antrian</b>: Daftarkan dan ⋮ di tiap baris. <b>Ctrl+K</b>: label di mana katanya cocok</span></div>
      <div><i></i><span><b>Log</b> dan <b>Peran &amp; izin</b> jadi kalimat biasa; izin tiap role tidak berubah. <b>Tur</b> jadi 6 langkah + kartu kecil per halaman</span></div>
      <div><i></i><span>Tetap: aturan password, kunci akun, tahap, umur, cara sinkron, isi laporan</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.13.0 (animasi tunggu saat Masuk)</h2><div class="checks">
      <div><i></i><span><b>Air di tombol Masuk</b> (tema kucing, tema tongkat, laptop, HP): air maju ke kanan makin pelan, penuh hanya setelah server menjawab. Tulisan <b>Memeriksa akun…</b></span></div>
      <div><i></i><span><b>Bola benang</b> (tema kucing saja): dioper dari kepala ke kepala, semua mata mengikuti. Berhasil → bola terbang, kucing loncat. Gagal → bola jatuh, kucing kesal</span></div>
      <div><i></i><span>Server belum menjawab setelah 8 detik → tulisan <b>Masih menunggu server…</b></span></div>
      <div><i></i><span>Perangkat dengan setelan "kurangi gerakan": air dan bola diam, tulisan tetap berubah</span></div>
      <div><i></i><span>Tetap: gerak dan cahaya tongkat, layar "Memuat data kontrak", aturan password &amp; kunci akun, suara</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.12.1 (patch: sisa Review UX 4)</h2><div class="checks">
      <div><i></i><span>Kata <b>aging</b> di teks diganti <b>umur di tahap</b> (Perlu tindakan, Perlu Perhatian, ⓘ, Import, Tur)</span></div>
      <div><i></i><span>"menu Google Sheet" → <b>Sheet unit</b> (bisa diklik). <b>Config</b> → <b>Pengaturan</b>. "di-update" → "ditulis ke sheet"</span></div>
      <div><i></i><span>Perlu Perhatian &amp; Riwayat: <b>BAST 1</b> (bukan K-000010-B1 / B1); satu BAST saja → "Di BAST Done sudah N hari (batas N hari)"</span></div>
      <div><i></i><span>Tim per PIC: "membantu N" pindah ke baris kecil, tabel tidak melebar lagi (bug dari v5.12.0)</span></div>
      <div><i></i><span>ⓘ arti FF di Laporan; Antrian menulis "milik FF (Unit Fulfillment)"; ⓘ script penerima; Antrian kosong memandu; "Akan ditulis ke sheet seperti ini" di Tampil di sheet unit</span></div>
      <div><i></i><span>Tetap: Takeout, Cek saja / Update, dibantu, jam pakai titik dua, batas umur tiap tahap (diatur di Aturan › Tahap)</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.12.0 (rapikan hasil Review UX 3)</h2><div class="checks">
      <div><i></i><span>Dashboard › <b>Update SI</b>: dikelompokkan (BAST Done, kendala, tahap), paling banyak 6 + Lainnya, tanpa tanggal di label. Klik baris → kontrak kelompok itu</span></div>
      <div><i></i><span><b>Umur di tahap</b>: Riwayat memakai tanggal dokumen seperti Detail ("BAST Done sejak 1 Jan 2026 · 350 hari", dicatat di SKM … jadi baris kecil)</span></div>
      <div><i></i><span>Tanggal tidak lagi tampil mentah ("Mon Dec 14 … GMT"): server membaca sel tanggal sebagai teks rapi; tampilan juga mengenali teks lama</span></div>
      <div><i></i><span>Kartu <b>BAST OPEN</b> menjelaskan bedanya dengan Kontrak OPEN; Laporan: BAST Done "termasuk yang sudah CLOSE"; rata-rata &lt; 5 kontrak → "belum cukup data"</span></div>
      <div><i></i><span>Riwayat: kalimat customer baku, "dibantu, PIC X", sumber upload di baris kecil; isi Log di database tidak diubah</span></div>
      <div><i></i><span>Menu: Beranda, Sheet unit, Pengguna, Peran &amp; izin, Umur di tahap. ⓘ arti UIC, FF, SO, MI, AR, Sertim</span></div>
      <div><i></i><span>Sistem: nama tab database &amp; daftar kolom migrasi pindah ke <b>Detail teknis</b>; Kode tahap kecil abu; setting Fresh/Warm/Stale lama tidak ditampilkan; Sheet unit: teks pemicu pindah ke ⓘ</span></div>
      <div><i></i><span>Tetap: Master/Viewer, Cek saja/Update, batas umur tiap tahap (diatur di Tahap &amp; aturan), kontrak impor tetap ikut merah bila lewat batas</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.11.1 (patch: tombol Buka sheet)</h2><div class="checks">
      <div><i></i><span>Tombol <b>Buka sheet ↗</b> membuka file Google Sheet unit di tab baru: di daftar Google Sheet, detail sheet, setiap alarm hasil Cek, dan notifikasi dari sheet unit. Hanya ke file, tidak ke tab/sel</span></div>
      <div><i></i><span>Sheet yang ID file-nya belum tersimpan: tombol abu "tes koneksi dulu" (jalankan Tes koneksi sekali). Akun tanpa akses ke file: Google menampilkan Minta akses</span></div>
      <div><i></i><span>Perbaikan: kelompok <b>Tidak perlu</b> di hasil Cek kini bisa dibuka (v5.11.0 tidak bisa)</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.11.0 (hasil pemeriksaan per kelompok)</h2><div class="checks">
      <div><i></i><span><b>Upload Excel, Import data lama, Sinkronisasi sheet unit</b> langsung dibuka di yang perlu diperiksa: Error (lalu Peringatan) · Nomor baru / Alarm untuk sheet unit</span></div>
      <div><i></i><span>Daftar dikelompokkan dan diurutkan (Error → Peringatan → Siap → Sudah ada). <b>Sudah ada · dilewati</b> dan <b>Tidak perlu</b> dilipat. Kotak angka bertulisan <b>Lihat ›</b></span></div>
      <div><i></i><span>Error bisa disaring per alasan (Dobel di file, Pilih BAKD / Eksepsi, Kolom wajib kosong…); pesan dobel diringkas jadi satu baris; layar hasil mengelompokkan baris gagal per alasan</span></div>
      <div><i></i><span>Bilah simpan menyebut rinciannya: mis. <b>152 kontrak akan dibuat · 140 lengkap + 12 dengan peringatan</b>. Cara simpan, database, script penerima: tidak berubah</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.10.3 (patch: antre simpan)</h2><div class="checks">
      <div><i></i><span><b>Tidak ditolak, tapi antre</b>: bila banyak orang menyimpan bersamaan (mis. 14 orang ganti password), yang belum dapat giliran melihat tanda <b>Menunggu giliran menyimpan…</b> di bawah layar dan dikirim ulang sendiri sampai tersimpan. Tidak perlu klik ulang. Berlaku untuk semua aksi yang menyimpan</span></div>
      <div><i></i><span>Server menunggu giliran <b>45 detik</b> (dulu 20) sebelum browser mencoba ulang; percobaan ulang sampai ±10 menit. Menutup tab saat masih antre → browser memperingatkan</span></div>
      <div><i></i><span><b>Giliran lebih singkat</b>: catatan Log ditulis sesudah giliran dilepas (bukan selama memegang giliran)</span></div>
      <div><i></i><span>Kesalahan biasa (password lemah, nomor dobel, izin) tetap langsung ditampilkan, tidak diantre</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.10.2 (patch)</h2><div class="checks">
      <div><i></i><span><b>No. SO angka saja</b>: awalan <b>SO</b> dengan titik, spasi, strip, atau tanpa pemisah dibuang, di semua jalur (form, daftar SO/MI, Upload Excel, tab SO, import data lama, lengkapi dari sheet). Nol di depan tetap (010272). Isi sheet unit "SO 10271" dianggap sama dengan SKM "10271". <b>No. MI disimpan persis seperti diketik</b> (MI.9801/xxx/xxx/xxx/2026)</span></div>
      <div><i></i><span>Data lama: saat <span class="mono">setup()</span> nomor SO yang masih berawalan ditulis ulang angkanya saja, tercatat di Log. Kontrak di file arsip tahunan tidak diubah</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.10.0 (kontrak saling terkait)</h2><div class="checks">
      <div><i></i><span><b>Adendum</b>: Ubah kontrak › isian <b>No. kontrak adendum (baru)</b> (ADMIN / PIC kontrak). Nomor lama jadi "nomor sebelum adendum"; chip <b>Adendum ke-N</b>; sheet yang masih memakai nomor lama ditulis <i>BAST diproses berdasarkan nomor kontrak addendum …</i></span></div>
      <div><i></i><span><b>BAKD / BAST Eksepsi</b>: dari form Tambah kontrak, atau centang di daftar → <b>BAKD / Eksepsi ▾</b>. Induk memegang BAST; kontrak terkait ikut tahap, UPDATE SI, nilai total &amp; PIC. Tab <b>Kontrak</b> di detail induk, tombol <b>Buka</b> / <b>Keluarkan</b> di detail kontrak terkait</span></div>
      <div><i></i><span><b>BAKD tanpa No. BAKD Perikatan</b>: BAST terkunci + Perlu Perhatian "BAKD belum ada nomor perikatan". UPDATE SI: <i>BAST diproses dengan BAKD [no] tahap …</i></span></div>
      <div><i></i><span><b>Kendala BAST Preceding</b> → 4 kotak (No. preceding, Judul, Tahun, Nilai). Kontrak preceding mengatur tahap; perpanjangan ikut dan ikut CLOSE. UPDATE SI: <i>BAST Preceding [no] tahap …</i>. Chip <b>Kontrak baru · preceding</b> (7 hari)</span></div>
      <div><i></i><span><b>Laporan &amp; Export</b>: BAKD dihitung 1 kontrak; BAST Eksepsi per kontrak, nilai total sekali; perpanjangan ber-preceding tidak dihitung. Export: kolom <b>BAKD / Eksepsi, Dihitung, Nilai dihitung, Nomor sebelum adendum, Preceding</b></span></div>
      <div><i></i><span><b>Sel berisi beberapa nomor</b>: Upload Excel / import → pilih BAKD / BAST Eksepsi per baris. Sheet unit: bila satu kelompok, baris ditulis biasa; bila belum jelas → notifikasi dengan tombol <b>Jadikan BAKD / Eksepsi</b>, <b>Adendum dari …</b>, <b>Abaikan</b></span></div>
      <div><i></i><span>Filter cepat baru (Lainnya): <b>BAKD / BAST Eksepsi</b>, <b>Preceding</b>, <b>Adendum</b>, <b>BAKD belum ada nomor perikatan</b></span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.9.0</h2><div class="checks">
      <div><i></i><span><b>Label form</b> seragam di semua form: label di atas kotak tanpa latar, jarak sama, kotak 44px</span></div>
      <div><i></i><span><b>Jenis Dok dihapus</b> dari form kontrak, Pengaturan › Referensi, Field wajib, Beres-beres, template upload, Export</span></div>
      <div><i></i><span><b>Template upload 14 kolom</b>: tahap dari tanggal (BAST + Sertim + penerima → CLOSE; BAST saja → BAST Done; Sertim tanpa BAST → BAST Done menunggu tanggal BAST). Template lama tetap diterima, kolom lebihnya diabaikan dan disebut</span></div>
      <div><i></i><span><b>Sertim AR terkunci</b> (gembok) sampai BAST Done bertanggal, untuk semua role dan semua jalur. Perlu Perhatian: <b>Sertim ada, tanggal BAST kosong</b> + tombol Isi tanggal BAST</span></div>
      <div><i></i><span><b>Nama customer baku</b>: nama pertama jadi baku, tulisan yang sama setelah dibersihkan otomatis cocok, yang mirip (≥85%) masuk Perlu Perhatian <b>Nama customer mirip</b> (ADMIN / PIC: Pakai atau Customer beda). ✎ di detail mengubah nama baku untuk semua kontrak, tercatat di Log &amp; Riwayat. Dipakai di Laporan, Export, Cari. Sheet unit tidak berubah</span></div>
      <div><i></i><span><b>Takeout · Sertim AR bulan ini</b> dihitung dari bulan tanggal Sertim AR. <b>Rata-rata Laporan</b>: tahap pertama → tanggal Sertim; kontrak input susulan tidak ikut rata-rata (tetap dihitung Selesai)</span></div>
      <div><i></i><span><b>Beres-beres</b>: BAST Done / Sertim tanpa tanggal, termasuk kontrak CLOSE lama</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.7.0 (warna baru + login tongkat &amp; kucing)</h2><div class="checks">
      <div><i></i><span><b>Warna terang</b>: alas abu kabut, kartu putih, judul &amp; menu aktif teal tua, tombol utama coral. <b>Warna gelap</b>: alas navy, judul &amp; menu aktif mint, tombol utama pink (teks navy). Menu kiri &amp; menu bawah HP sedikit lebih terang dari alas</span></div>
      <div><i></i><span>Coral/pink hanya untuk tombol utama dan tanda "baru" (angka lonceng, titik menu). Logo: garis teal/mint, isi coral/pink. Layar memuat ikut tema akun</span></div>
      <div><i></i><span><b>Login tongkat</b> (bawaan): ayunkan atau ketuk tongkat → menyala (Lumos) → form muncul; ketuk lagi → padam (Nox). Salah → percikan api. Berhasil → cahaya memenuhi layar, lalu layar memuat</span></div>
      <div><i></i><span><b>Login kucing</b> (ikon kucing kanan atas): dengkur sebelum login, diam &amp; tutup mata saat password, desis saat salah, meong saat berhasil. Rekaman asli (CC0), tanpa efek. Ikon speaker untuk mematikan suara. Pilihan mode &amp; suara diingat di perangkat</span></div>
      <div><i></i><span>Halaman login <b>selalu gelap</b>. Setelah masuk: tema akun seperti biasa. Tanpa panggilan ke layanan luar (font &amp; suara ditanam di aplikasi)</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.6.1 (menu kiri &amp; Google Sheet di HP)</h2><div class="checks">
      <div><i></i><span><b>Menu kiri</b> tidak lagi membesar saat disentuh kursor. <b>Klik logo</b> untuk membuka / menutup. Menutup juga saat memilih menu, klik di luar menu, atau Esc. Kunci menu tetap ada</span></div>
      <div><i></i><span>Saat tertutup: <b>label pendek</b> di bawah tiap ikon (Dash, Kontrak, Perhatian, Antrian, Laporan, GSheet, Aturan, Users, Role, Sistem, Kunci, Keluar). Kursor di ikon → nama lengkap muncul di samping</span></div>
      <div><i></i><span>Ikon <b>Tahap &amp; aturan</b> diganti (tuas pengatur), tidak lagi mirip ikon mode terang</span></div>
      <div><i></i><span><b>Google Sheet di HP</b>: kartu sheet unit mulai terlipat, kolom tambahan tidak tampil, tombol Cek / Update / ⋮ satu baris</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.6.0 (folder si_SKM + reset)</h2><div class="checks">
      <div><i></i><span><b>Satu folder</b>: setup() membuat folder <b>si_SKM</b> di My Drive dan memindah ke situ: <span class="mono">SKM_DB</span>, file <span class="mono">SKM_LOG_&lt;tahun&gt;</span> &amp; <span class="mono">SKM_ARSIP_&lt;tahun&gt;</span>, folder backup &amp; laporan. File baru (log tahun baru, arsip, backup, laporan tahunan) langsung dibuat di dalamnya. Link file tidak berubah</span></div>
      <div><i></i><span>Folder baru bernama <b>Backup</b> dan <b>Laporan</b> (di dalam si_SKM). Folder lama <span class="mono">SKM_Backup</span> / <span class="mono">SKM_Laporan</span> ikut dipindah, namanya tidak diganti. Proyek Apps Script tidak ikut dipindah (boleh dipindah sendiri)</span></div>
      <div><i></i><span><b>Reset</b> (opsional, untuk mulai dengan data asli): <span class="mono">resetSKM</span> = coba dulu, hanya menulis daftar di log. <span class="mono">resetSKMSekarang</span> = file lama <b>dipindah</b> ke <span class="mono">si_SKM › uji_lama_&lt;tanggal&gt;</span> (tidak dihapus), Script Properties &amp; pemicu dihapus, semua user keluar. Lalu jalankan <span class="mono">setup()</span> → database baru kosong + password admin baru</span></div>
      <div><i></i><span>Yang ikut dipindah saat reset: database, file log/arsip, folder backup/laporan, folder si_SKM lama, dan spreadsheet bernama <span class="mono">SKM_…</span> yang lepas langsung di My Drive. Sheet unit &amp; script penerima <b>tidak disentuh</b>. Kode rahasia target ikut terhapus (target baru dibuat lagi)</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.5.1 (perbaikan login)</h2><div class="checks">
      <div><i></i><span><b>Login tidak lagi terhalang</b>: password dicek dulu tanpa antre. Bila server sedang dipakai proses lain (sinkron otomatis, scan pagi, backup, setup), login dengan password benar tetap berhasil</span></div>
      <div><i></i><span>Pesan <b>"Server sedang sibuk"</b> kini menyebut proses yang sedang berjalan dan sudah berapa lama, mis. "(sedang dipakai: sinkron otomatis, sudah 1 menit 35 detik)". Kirim teks ini bila masih muncul</span></div>
      <div><i></i><span>Layar login mencoba ulang sendiri 2× ("Menunggu server…") sebelum menampilkan pesan</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.5.0 (Mockup UI4)</h2><div class="checks">
      <div><i></i><span><b>Aging satu skala</b>: Aman / Mendekati batas (kuning, mulai <span class="mono">AGING_MENDEKATI_PERSEN</span> = 75% dari batas tahap atau batas kendala) / Lewat batas. Donut, tabel, kartu HP, Tim per PIC &amp; chip cepat memakai hitungan yang sama</span></div>
      <div><i></i><span><b>Tanggal seragam</b> di semua halaman: "Hari ini 17:50", "Kemarin", "7 Des, 09:21", "11 Des 2026". Grafik tahap: angka di atas batang, "Takeout · CLOSE bulan ini". Update SI berwarna dengan legenda</span></div>
      <div><i></i><span><b>Tahap &amp; aturan</b>: tersimpan otomatis (tanpa tombol Simpan), saran huruf besar → huruf biasa, kolom "BAST berjalan" + total, Referensi pakai sub-tab, <b>Config per kelompok</b> dengan isian sesuai jenis</span></div>
      <div><i></i><span><b>Perlu Perhatian</b>: tombol aksi kecil per baris (Atur PIC ▾, Periksa, Lengkapi, Tinjau). <b>Google Sheet</b>: "Dicek … / Terakhir menulis …", tombol "N alarm ›", riwayat digabung, Antrian dengan chip status &amp; menu ⋯</span></div>
      <div><i></i><span><b>Kontrak</b>: Reset di Filter, bar pilih muncul hanya bila ada yang dicentang, chip kendala oranye, chip kelengkapan bisa diklik, stepper ringkas di HP</span></div>
      <div><i></i><span><b>Laporan</b>: 3 + 3 kartu, "Kontrak terdaftar" dirinci sampai pas, kalimat "Belum ada kontrak selesai di 2026", sumbu grafik pas + tanda "impor awal", kendala penutup ditulis angka + chip "berakhir di arsip". <b>Sistem</b>: nama tab dengan label, email pemilik sekali. <b>Users</b>: chip 0 diredupkan</span></div>
      <div><i></i><span><b>HP</b>: kepala 1 baris (salam pendek, Cari, lonceng, akun; tema pindah ke Lainnya), menu bawah berlabel + angka Perlu Perhatian, 4 kartu ringkasan, tombol berlabel, tab bisa digeser</span></div>
      <div><i></i><span><b>Database</b>: skema tetap 11. Baris Config <span class="mono">AGING_MENDEKATI_PERSEN</span> ditambahkan otomatis saat pertama kali disimpan; sebelum itu dipakai 75</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.4.1 (perbaikan review putaran 2)</h2><div class="checks">
      <div><i></i><span><b>Menu kiri</b> tetap mendorong isi, tapi: terbuka hanya bila kursor berhenti sebentar di menu (lewat sekilas tidak), dan tidak menutup selama kursor masih bergerak/membidik → isi tidak bergeser di bawah kursor, klik tidak meleset. Menutup setelah kursor diam ±⅔ detik di luar menu, atau kursor keluar jendela</span></div>
      <div><i></i><span>Kontrak: panel <b>Filter</b> di atas bar "Centang kontrak…". Detail kontrak: gulir tidak lagi menggulir tabel di belakang; "(direct customer)" dihapus</span></div>
      <div><i></i><span>Tab <b>Sheet unit</b> &amp; kartu "Tampil di sheet unit": kontrak yang barisnya diberi UIC unit lain ditulis apa adanya ("ada di baris 387, tapi UIC = BILLCO (bukan FF) → SKM tidak menulis baris ini"), bukan "Belum ditemukan"</span></div>
      <div><i></i><span>Perlu Perhatian › <b>Bisa dilengkapi dari sheet</b>: tidak ada yang tercentang dulu, tombol menyebut jumlah yang dicentang, tiap baris "kosong → nilai (dari sheet)". Isi sheet "-", "N/A", "#N/A", Rp 0 tidak ditawarkan</span></div>
      <div><i></i><span>Beres-beres: keluar di tengah → "<b>Dihentikan</b> · sisa N". HP: warna aging kartu = tabel (merah bila lewat batas tahap), Pencarian punya tombol ×, petunjuk keyboard disembunyikan, chip tahap di bawah nama, grafik Laporan langsung di bulan terbaru, "Rp 0" bukan "Rp 0 jt"</span></div>
    </div></div>
    <div class="card"><h2>Yang baru di v5.4.0</h2><div class="checks">
      <div><i></i><span>Teks bantu panjang → ikon <b>ⓘ</b> (arahkan kursor / sentuh). Penjelasan di Perlu Perhatian &amp; Antrian bisa ditutup dengan <b>Mengerti</b> (diingat per akun). Data kosong ditulis seragam: "Belum diisi" / "Belum ada PIC" / "Kosong". Menu "Pengaturan" jadi <b>Tahap &amp; aturan</b></span></div>
      <div><i></i><span>Perlu Perhatian: dikelompokkan per masalah (lewat batas aging, kendala, tanpa PIC, data belum lengkap, data dari sheet, …), grup bisa dilipat; angka merah di menu = jumlah <b>kontrak</b>. Beranda: kartu <b>Perlu tindakan</b></span></div>
      <div><i></i><span>Lonceng hanya kabar. Hal Perlu Perhatian tidak lagi 1 notif per kontrak: tiap pagi <b>1 notif "Ringkasan pagi"</b> per orang (klik → Perlu Perhatian)</span></div>
      <div><i></i><span>Detail kontrak: menu <b>⋯</b> (Salin nomor, Pindah unit, Arsipkan); Update detil <b>tersimpan otomatis</b> ("Tersimpan ✓ jam"); ganti PIC → toast <b>Batalkan</b> 8 detik; Riwayat berupa kalimat biasa</span></div>
      <div><i></i><span>Tabel Kontrak: klik judul kolom untuk urut (bawaan: Aging terlama); chip cepat utama + "Lainnya"; kolom Status hanya di tab Semua/Arsip</span></div>
      <div><i></i><span>Laporan: langsung dibuat saat dibuka (pilihan terakhir diingat), filter dilipat, kartu kosong disembunyikan, grafik pas lebar</span></div>
      <div><i></i><span><b>Beres-beres data</b> (Beranda / Ctrl+K): lengkapi kontrak satu per satu, Enter = simpan &amp; lanjut. <b>PIC sekaligus</b>: centang kontrak → Satu PIC atau <b>Bagi rata</b> (yang bebannya paling sedikit dulu), bisa dibatalkan</span></div>
      <div><i></i><span>HP: kepala detail kecil &amp; ikut tergulir, tab menempel; tab Sheet unit jadi kartu; semua tabel jadi kartu (Tahap &amp; Kendala: ringkas + ▾); kartu panjang (Sinkron otomatis, Riwayat sinkron, Izin per role, kartu Sistem kecuali Backup) bisa dilipat; kepala halaman satu baris, tab halaman tidak terpotong</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.3.0</h2><div class="checks">
      <div><i></i><span>Login: 4 kucing baru berbulu halus (navy, teal, oranye, kuning), badan tinggi bulat, telinga kecil, mata besar putih. Muncul pelan (fade) setelah bulu selesai digambar</span></div>
      <div><i></i><span>Laptop: bernapas, berkedip, mata &amp; badan mengikuti kursor dengan halus; diam sebentar → melirik sendiri; saat mengetik username melihat ke tulisan</span></div>
      <div><i></i><span>Kotak password: keempat kucing tutup mata (malu); ikon mata → navy &amp; teal mengintip (buka mata), oranye &amp; kuning tetap tutup</span></div>
      <div><i></i><span>Password salah: cemberut + geleng. Berhasil: ancang-ancang lalu loncat, lalu layar logo</span></div>
      <div><i></i><span>HP, keyboard naik: kucing mengintip dari balik garis atas form (naik, miring, menunduk, bergantian), kucing di tepi tidak terpotong layar</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.2.1</h2><div class="checks">
      <div><i></i><span>Detail kontrak → tab Sheet unit: judul &amp; isi tidak bertumpuk lagi, kotak peringatan berisi tulisan, tanpa geser ke samping</span></div>
      <div><i></i><span>Esc menutup panel notifikasi; klik kotak Cari lalu langsung mengetik: huruf pertama tidak hilang</span></div>
      <div><i></i><span>Angka Perlu Perhatian di menu = angka di halamannya</span></div>
      <div><i></i><span>Dashboard: donut Umur di tahap bertulis "kontrak ber-BAST" + baris "Tanpa BAST berjalan"; kartu Status sinkron menampilkan "Dilihat jj:mm · tak berubah"</span></div>
      <div><i></i><span>Aging lewat batas tahap berwarna merah (detail &amp; tabel Kontrak); keterangan di tab OPEN/CLOSE/Semua untuk kontrak yang sebagian BAST-nya selesai</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.2.0</h2><div class="checks">
      <div><i></i><span>Login di HP, keyboard belum naik: kucing berdiri seperti biasa (sama dengan v5.0.5); keyboard tidak naik sendiri</span></div>
      <div><i></i><span>Keyboard naik: kucing turun ke balik garis atas form, lalu berebut mengintip dari situ (posisi acak, terus berubah); logo kecil + nama aplikasi di atas kotak Username</span></div>
      <div><i></i><span>Kotak password: kucing diam &amp; tutup mata; ikon mata: navy &amp; teal naik sedikit dan membuka mata</span></div>
      <div><i></i><span>Password salah: keyboard turun, kucing berdiri, diam, cemberut. Berhasil: kucing loncat-loncat lalu layar logo</span></div>
      <div><i></i><span>Laptop: tidak berubah</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.0.5</h2><div class="checks">
      <div><i></i><span>Login: kucing mengikuti kursor; melihat ke tulisan hanya saat mengetik username</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.0.4</h2><div class="checks">
      <div><i></i><span>Beranda: angka 5 kartu atas <b>naik dari 0</b> saat halaman dibuka; di bawah salam hanya tanggal</span></div>
      <div><i></i><span>Google Sheet › <b>Sinkron otomatis</b>: tata letak rapi (judul, saklar, tombol Jalankan sekarang; kotak Berikutnya / Terakhir / Hasil terakhir; 3 kolom sama lebar), teks dipersingkat</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.0.3</h2><div class="checks">
      <div><i></i><span>Beranda: tombol <b>Tim FF</b> → <b>Tim SI</b>; tulisan di bawah judul "ringkasan tim SI"</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.0.2</h2><div class="checks">
      <div><i></i><span>Grafik tahap: kotak angka hanya saat kursor di atas batang (tidak menutupi judul); angka "lewat batas" pindah ke atas batangnya</span></div>
      <div><i></i><span>Menu kiri (tidak dikunci): pindah menu selagi kursor di menu → tetap terbuka; menutup saat kursor keluar</span></div>
      <div><i></i><span>Semua tanda memuat (Memuat…) memakai logo kecil bergelombang</span></div>
      <div><i></i><span>Menu kiri sedikit lebih lebar: tulisan di samping logo tidak mepet tepi</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.0.1</h2><div class="checks">
      <div><i></i><span>Layar logo di tengah saat memuat data; selesai → tulisan &amp; garis hilang, <b>logo terbang ke kiri atas</b> (tepat ke logo menu kiri), lalu halaman terbuka melingkar dari logo itu. Di HP logo terbang ke pojok kiri atas lalu hilang.</span></div></div></div>
    <div class="card"><h2>Yang baru di v5.0.0</h2><div class="checks">
      <div><i></i><span>Menu kiri pil: tertutup = ikon saja; arahkan kursor → terbuka dan <b>konten ikut bergeser</b> (tidak tertimpa); tombol <b>Kunci</b> → tetap terbuka</span></div>
      <div><i></i><span>Login baru (kucing mengikuti kursor) · layar logo terisi saat memuat data <b>setelah login</b></span></div>
      <div><i></i><span>Tema terang (bawaan) / gelap, tombol di kanan atas; tema &amp; kunci menu diingat <b>per akun</b></span></div>
      <div><i></i><span>Beranda: batang per tahap, donut umur kontrak OPEN, tabel tim per PIC, kualitas data</span></div>
      <div><i></i><span>Kontrak: tab status, panel <b>Filter</b>, chip filter aktif, <b>40 kontrak per halaman</b> dengan nomor halaman; di HP tampil sebagai kartu</span></div>
      <div><i></i><span>HP: menu bawah (Beranda, Kontrak, Perhatian, Laporan, Lainnya)</span></div>
      <div><i></i><span>Huruf &amp; ikon tertanam (tanpa Google Fonts), simbol panah/centang selalu tampil</span></div></div></div>`,
  steps: Object.assign({}, PHASES.f5.steps, {
    'Update project yang sudah ada': [
      ['Buka project yang sama', 'Login dengan <b>akun Gmail khusus FF</b>, buka <b>script.google.com</b> → project <b>Status Kontrak Manager</b>.'],
      ['Ganti isi Code.gs', 'Klik <span class="mono">Code.gs</span> → <kbd>Ctrl</kbd>+<kbd>A</kbd> → hapus → tempel hasil <b>Salin Code.gs</b> (±1,8 MB, tunggu sampai selesai). Simpan dengan <kbd>Ctrl</kbd>+<kbd>S</kbd>. <span class="mono">appsscript.json</span> tidak berubah.'],
      S_PIKNIK,
      ['Jalankan setup()', 'Pilih fungsi <span class="mono">setup</span> → <b>Run</b>. Cari baris <span class="mono">Login piknik: file piknik terpasang.</span> Bila tertulis <b>belum ada</b>: nama filenya harus <span class="mono">piknik</span>, huruf kecil. Dari versi di bawah v5.9.0, log juga menulis migrasi skema: <span class="mono">Tab baru: Customer</span>, kolom Kontrak <span class="mono">CustID, EndCustID, CustMirip</span>, kolom BAST <span class="mono">SertimTunda</span>, <span class="mono">N kontrak diberi nama customer baku (… nama mirip masuk Perlu Perhatian)</span>, <span class="mono">Config RATA_MULAI dihapus</span>, lalu <span class="mono">Selesai (aplikasi v{{VERSI}}, skema v13)</span>. Tidak ada error merah.'],
      ['Perbarui deployment', '<b>Deploy › Manage deployments</b> → deployment yang ada → ikon pensil (<b>Edit</b>) → Version: <b>New version</b> → Description <span class="mono">v5 UI</span> → <b>Deploy</b>. URL web app tetap sama.'],
      ['Buka aplikasi', 'Buka Web app URL. Muncul halaman login <b>Piknik</b> (perangkat yang dulu memilih Kucing: tetap kucing). Masuk sebagai admin → layar logo terisi → Beranda. Di bawah menu kiri tertulis <b>v{{VERSI}} · skema 17</b>. Bila masih tampilan lama: deployment belum diperbarui, lalu muat ulang dengan <kbd>Ctrl</kbd>+<kbd>F5</kbd>.']]
  }),
  fileDesc: ['Pengaturan project: zona Asia/Jakarta dan mode Web app. Tidak berubah sejak F4b.', 'Seluruh aplikasi (server + tampilan + huruf tertanam + teks script penerima) dalam satu file.', 'Gambar dan suara halaman login piknik. File HTML terpisah, ditambah sekali.']
});
PHASES.ui5.steps['Akun ini belum punya project SKM'] = PHASES.f5.steps['Akun ini belum punya project SKM'].flatMap(x => x === S_TEMPEL ? [x, S_PIKNIK] : [x]);
const P = PHASES[phase];
if (!P) { console.error('Fase tidak dikenal: ' + phase); process.exit(1); }
const src = path.join(root, P.dir);
const code = fs.readFileSync(path.join(src, 'Code.gs'), 'utf8');
const manifest = fs.readFileSync(path.join(src, 'appsscript.json'), 'utf8');
const versi = P.versi(code) || '-';
const tabs = Object.keys(P.steps);
const olHtml = (list, i) => `<ol class="steps" data-tab="${i}" ${i ? 'hidden' : ''}>${list.map(([t, d]) => `<li><div><b class="t">${t}</b><span class="muted">${d}</span></div></li>`).join('')}</ol>`;

const html = `<title>${P.judul}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap">
<style>
/* Layout: satu kolom panduan; langkah bernomor karena urutannya memang wajib; kartu file dengan tombol Salin. */
:root{--bg:#edf2f5;--surface:#fff;--surface2:#f3f7f9;--line:#d9e3e9;--fg:#0c1a24;--muted:#4d606d;--accent:#07857b;--on-accent:#fff;--accent-bg:rgba(7,133,123,.10);--violet:#5559e8;--ok:#14905a;--warn:#9c6205;--warn-bg:rgba(214,150,30,.15);
  --font:"Plus Jakarta Sans","Segoe UI",system-ui,sans-serif;--mono:"JetBrains Mono",Consolas,monospace}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#060b14;--surface:#0d1522;--surface2:#121d2e;--line:#1b293d;--fg:#e4edf6;--muted:#93a6bb;--accent:#37e2cb;--on-accent:#022320;--accent-bg:rgba(55,226,203,.12);--violet:#9ca2ff;--ok:#4fd897;--warn:#f4c552;--warn-bg:rgba(244,197,82,.12);color-scheme:dark}}
:root[data-theme="dark"]{--bg:#060b14;--surface:#0d1522;--surface2:#121d2e;--line:#1b293d;--fg:#e4edf6;--muted:#93a6bb;--accent:#37e2cb;--on-accent:#022320;--accent-bg:rgba(55,226,203,.12);--violet:#9ca2ff;--ok:#4fd897;--warn:#f4c552;--warn-bg:rgba(244,197,82,.12);color-scheme:dark}
*{box-sizing:border-box}
body{background:var(--bg);color:var(--fg);font-family:var(--font);line-height:1.55}
.wrap{max-width:860px;margin:0 auto;padding-block:36px 64px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));display:flex;flex-direction:column;gap:22px}
.eyebrow{font-size:11.5px;letter-spacing:.1em;text-transform:uppercase;font-weight:700;color:var(--accent)}
h1{font-size:clamp(26px,4vw,36px);margin:4px 0 6px;font-weight:800;letter-spacing:-.03em;line-height:1.1;text-wrap:balance}
h2{font-size:17px;margin:0;font-weight:800;letter-spacing:-.01em}
p{margin:0;max-width:68ch}
a{color:var(--accent)}
.muted{color:var(--muted)}
.mono{font-family:var(--mono);font-size:.9em;font-variant-ligatures:none}
kbd{font-family:var(--mono);font-size:11px;border:1px solid var(--line);border-bottom-width:2px;border-radius:6px;padding:0 6px;background:var(--surface2)}
.card{background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:20px}
.card.warn{background:var(--warn-bg);border-color:transparent}
.checks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}
.checks.one{grid-template-columns:minmax(0,1fr)}
.checks div{display:flex;gap:10px;align-items:flex-start;font-size:13.5px}
.checks i{width:8px;height:8px;border-radius:50%;background:var(--accent);margin-top:7px;flex:none}
.seg{display:inline-flex;flex-wrap:wrap;background:var(--surface2);border:1px solid var(--line);border-radius:999px;padding:3px;gap:2px;margin-top:12px}
.seg button{font:inherit;border:0;background:none;padding:6px 14px;border-radius:999px;cursor:pointer;color:var(--muted);font-weight:700;font-size:12.5px}
.seg button.on{background:var(--surface);color:var(--fg);box-shadow:0 1px 4px rgba(0,0,0,.12)}
ol.steps{list-style:none;margin:14px 0 0;padding:0;display:flex;flex-direction:column;gap:14px;counter-reset:s}
ol.steps[hidden]{display:none}
ol.steps li{display:grid;grid-template-columns:34px minmax(0,1fr);gap:12px;counter-increment:s}
ol.steps li::before{content:counter(s);width:30px;height:30px;border-radius:50%;background:var(--accent);color:var(--on-accent);display:grid;place-items:center;font-weight:800;font-size:13px}
ol.steps b.t{display:block;margin-bottom:2px}
.file{display:flex;flex-direction:column;gap:10px}
.fh{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.fh .sp{flex:1}
.btn{font:inherit;font-weight:700;font-size:13px;border:0;border-radius:999px;padding:8px 16px;background:var(--accent);color:var(--on-accent);cursor:pointer}
.btn:active{transform:scale(.97)}
pre{font-variant-ligatures:none;margin:0;max-height:260px;overflow:auto;background:var(--surface2);border:1px solid var(--line);border-radius:12px;padding:14px;font:12px/1.55 var(--mono);color:var(--muted)}
.ok{color:var(--ok);font-size:12.5px;font-weight:700}
@media (max-width:620px){.checks{grid-template-columns:minmax(0,1fr)}}
</style>
<div class="wrap">
 <div><div class="eyebrow">Status Kontrak Manager · ${phase === 'uji' ? 'Uji beban' : 'Fase ' + phase.toUpperCase()} · v${esc(versi)}</div><h1>${P.h1}</h1>
  <p class="muted">${P.intro}</p></div>
 ${P.pre}
 <div class="card"><h2>Langkah</h2>${tabs.length > 1 ? `<div class="seg" role="group" aria-label="Kondisi">${tabs.map((t, i) => `<button type="button" data-seg="${i}" class="${i ? '' : 'on'}">${t}</button>`).join('')}</div>` : ''}
  ${tabs.map((t, i) => olHtml(P.steps[t], i)).join('')}</div>
 ${[['appsscript.json', manifest, P.fileDesc[0]], ['Code.gs', code, P.fileDesc[1]]].concat(P.fileDesc[2] ? [['piknik.html', fs.readFileSync(path.join(src, 'piknik.html'), 'utf8'), P.fileDesc[2]]] : []).map(([n, c, d], i) => `
 <div class="card file"><div class="fh"><h2 class="mono" style="font-family:var(--mono)">${n}</h2><span class="muted" style="font-size:13px">${d}</span><span class="sp"></span><span class="ok" id="ok${i}" hidden>Tersalin</span><button class="btn" data-i="${i}">Salin ${n}</button></div>
 <pre id="f${i}">${esc(c)}</pre></div>`).join('')}
 ${P.post}
</div>
<script>
document.querySelectorAll('[data-i]').forEach(function(b){b.addEventListener('click',function(){
  var i=b.dataset.i,pre=document.getElementById('f'+i),ok=document.getElementById('ok'+i);
  var sel=function(){var r=document.createRange();r.selectNodeContents(pre);getSelection().removeAllRanges();getSelection().addRange(r);ok.textContent='Teks dipilih, tekan Ctrl+C';ok.hidden=false;};
  try{navigator.clipboard.writeText(pre.textContent).then(function(){ok.textContent='Tersalin';ok.hidden=false;setTimeout(function(){ok.hidden=true},2500);},sel);}catch(e){sel();}
});});
document.querySelectorAll('[data-seg]').forEach(function(b){b.addEventListener('click',function(){
  document.querySelectorAll('[data-seg]').forEach(function(x){x.classList.toggle('on',x===b);});
  document.querySelectorAll('ol[data-tab]').forEach(function(o){o.hidden=o.dataset.tab!==b.dataset.seg;});
});});
</script>
`;
fs.mkdirSync(path.join(root, 'install'), { recursive: true });
const outFile = path.join(root, 'install', `install-${phase}.html`);
fs.writeFileSync(outFile, html.split('{{VERSI}}').join(versi));
console.log('ditulis:', path.relative(root, outFile));
