// Panduan Pemula SKM per role → PDF. node tools/manual/build-pdf.js <folder-jpg> <folder-keluar>
// Gambar dari tools/manual/shots.js (layar SKM asli, data contoh). Nomor merah di gambar = nomor di teks.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const JPG = process.argv[2], OUT = process.argv[3] || 'docs/panduan';
const FONT = path.join(__dirname, '../../src/ui/fonts/');
const VERSI = '5.7.4';

const ROLE = {
  A: { kode: 'a', nama: 'Admin', file: 'Admin', warna: '#123B3F', sebut: 'Admin',
    siapa: 'Pengelola SKM: akun tim, aturan tahap, sinkron ke sheet unit, backup.',
    bisa: ['Semua yang bisa dilakukan MASTER dan Viewer', 'Upload Excel & import data lama', 'Atur PIC, sinkron Google Sheet unit', 'Kelola user, role & izin, tahap & aturan, sistem & backup'],
    tidak: ['Tidak ada batasan menu. Hati-hati: perubahan aturan berlaku untuk semua orang.'] },
  M: { kode: 'm', nama: 'MASTER', file: 'MASTER', warna: '#155E63', sebut: 'MASTER',
    siapa: 'PIC kontrak. Meng-update tahap BAST/BAA, kendala, dan data kontrak setiap hari.',
    bisa: ['Melihat Dashboard, Kontrak, Perlu Perhatian, Antrian, Laporan', 'Meng-update tahap, kendala, UIC dan catatan kontrak', 'Menambah kontrak satu per satu & mendaftarkan dari Antrian', 'Export ke Excel'],
    tidak: ['Mengganti PIC orang lain (diatur Admin)', 'Upload Excel, sinkron Google Sheet, menu Pengaturan', 'Bisa diberi izin tambahan oleh Admin bila perlu'] },
  V: { kode: 'v', nama: 'Viewer (Senior)', file: 'Viewer', warna: '#2E8A8F', sebut: 'Viewer',
    siapa: 'Memantau status kontrak tim. Hanya membaca, tidak mengubah data.',
    bisa: ['Melihat Dashboard, Kontrak, Perlu Perhatian, Antrian, Laporan', 'Mencari dan membuka detail kontrak', 'Membuat laporan & export ke Excel'],
    tidak: ['Mengubah data apa pun (kotak isian terkunci)', 'Menu Google Sheet & Pengaturan tidak tampil'] }
};
const MENU = [
  ['Dashboard', 'Ringkasan angka dan grafik status kontrak.', 'AMV'],
  ['Kontrak', 'Daftar semua kontrak. Klik baris untuk melihat detail.', 'AMV'],
  ['Perlu Perhatian', 'Daftar kerja: kontrak yang harus segera diurus.', 'AMV'],
  ['Antrian', 'Nomor kontrak baru dari sheet unit yang belum ada di SKM.', 'AMV'],
  ['Laporan', 'Laporan tahunan, triwulan, bulanan + unduh Excel.', 'AMV'],
  ['Google Sheet', 'Sinkron SKM ke sheet unit (Cek saja & Update).', 'A'],
  ['Tahap & aturan', 'Tahap BAST, batas aging, kendala, referensi, config.', 'A'],
  ['Users', 'Akun tim: tambah, reset password, buka kunci.', 'A'],
  ['Role & izin', 'Atur izin tiap role.', 'A'],
  ['Sistem', 'Kesehatan database, backup, arsip, log.', 'A']
];
// Bagian panduan. img: nama gambar tanpa awalan role ('*' = sama untuk semua). n: nomor di gambar. r: role yang melihatnya.
const B = [
  { id: 'masuk', judul: 'Masuk ke SKM', untuk: 'Halaman pertama saat SKM dibuka. Pakai username & password dari Admin.', r: 'AMV', blok: [
    { img: '*login-1', cap: 'Mode tongkat (bawaan)', n: [[1, 'Klik tongkat (atau tekan Enter) sampai ujungnya menyala. Form masuk muncul.']],
      tips: ['Ikon kucing di kanan atas = ganti ke mode kucing (form langsung tampil, tanpa tongkat).', 'Ikon speaker = suara nyala/mati.'] },
    { img: '*login-2', cap: 'Form masuk', n: [[1, 'Ketik username.'], [2, 'Ketik password. Ikon mata untuk melihat isinya.'], [3, 'Klik Masuk.']],
      tips: ['Login pertama: wajib membuat password baru (minimal 8 karakter).', 'Salah password 5 kali → akun terkunci 15 menit.', 'Lupa password: minta Admin untuk reset.', 'Sesi berakhir sendiri setelah 6 jam tanpa aktivitas.'] }] },
  { id: 'peta', judul: 'Mengenal layar utama', untuk: 'Setelah masuk, kamu langsung di Dashboard. Bagian atas layar sama di semua menu.', r: 'AMV', blok: [
    { img: 'beranda', n: [[1, 'Logo. Klik untuk membuka menu kiri yang panjang (dengan nama menu).', 'AMV'], [2, 'Kotak cari. Pintas: Ctrl K.', 'AMV'], [3, 'Data terbaru: kapan data terakhir diambil dari server.', 'AMV'],
      [4, 'Lonceng notifikasi. Angka merah = ada kabar baru.', 'AMV'], [5, 'Ganti tema terang / gelap. Tersimpan di akunmu.', 'AMV'], [6, 'Akun: role · nama. Klik untuk ganti password atau keluar.', 'AMV'],
      [7, 'Tim SI = semua kontrak tim. Milik saya = hanya kontrak dengan PIC kamu.', 'AM'], [7, 'Tim SI = semua kontrak tim. Pakai Tim SI: Milik saya kosong karena Viewer bukan PIC.', 'V'],
      [8, '5 angka utama: Kontrak OPEN, BAST OPEN, Nilai kontrak OPEN, Kendala aktif, Close bulan ini. Klik angka untuk melihat daftarnya.', 'AMV'],
      [9, 'Kontrak OPEN per tahap. Label merah "x lewat" = jumlah yang lewat batas aging.', 'AMV'], [10, 'Umur di tahap: hijau Aman, kuning Mendekati batas, merah Lewat batas.', 'AMV']] },
    { img: 'beranda2', cap: 'Gulir ke bawah di Dashboard', n: [[1, 'Tim per PIC: jumlah kontrak dan yang lewat batas, per orang.'], [2, 'Perlu tindakan: ringkasan kerja. Tombol Buka Perlu Perhatian membawa ke daftar lengkap.']] }] },
  { id: 'menu', judul: 'Menu kiri', untuk: 'Pintu ke semua halaman. Menu yang tampil mengikuti role kamu.', r: 'AMV', blok: [
    { img: 'menu', menu: true, n: [[1, 'Kunci menu terbuka: menu tetap panjang. Klik lagi untuk kembali jadi ikon.'], [2, 'Keluar dari SKM. Wajib di komputer bersama.']],
      tips: ['Saat menu tertutup, arahkan kursor ke ikon untuk melihat nama menunya.', 'Di HP, menu pindah ke bawah layar: Beranda, Kontrak, Perhatian, Laporan, Lainnya.'] }] },
  { id: 'cari', judul: 'Cari cepat (Ctrl K)', untuk: 'Cara tercepat membuka kontrak tanpa membuka menu Kontrak.', r: 'AMV', blok: [
    { img: 'cari', n: [], langkah: ['Tekan Ctrl K atau klik kotak cari di atas.', 'Ketik nomor kontrak, SO/MI, atau nama pelanggan.', 'Pilih dengan panah ↑ ↓, lalu Enter. Esc untuk menutup.'],
      tips: ['Kontrak yang sudah diarsipkan dan nomor di Antrian ikut dicari.', 'Kotak ini juga bisa menjalankan perintah, mis. "Export kontrak ke Excel".'] }] },
  { id: 'kontrak', judul: 'Menu Kontrak', untuk: 'Daftar semua kontrak dan tempat membuka detailnya.', r: 'AMV', blok: [
    { img: 'kontrak', n: [[1, 'Tab status: OPEN, CLOSE, Semua, Diarsipkan.', 'AMV'], [2, 'Cari di daftar: nomor, SO/MI, pelanggan.', 'AMV'], [3, 'Filter: tahap, PIC, UIC, segment, customer.', 'AMV'],
      [4, 'Tambah kontrak: daftarkan satu kontrak baru.', 'AM'], [5, 'Upload Excel: tambah banyak kontrak sekaligus.', 'A'], [6, 'Export: unduh daftar ke Excel (hasil filter, semua, atau termasuk arsip).', 'AMV'],
      [7, 'Filter cepat: Lewat batas aging, Ada kendala, Tanpa PIC, Lainnya.', 'AMV'], [8, 'Klik baris kontrak untuk membuka detail di kanan.', 'AMV'], [9, 'Aging: berapa hari di tahap sekarang. Klik judul kolom untuk mengurutkan.', 'AMV']],
      tips: { A: ['Centang beberapa baris untuk mengubah PIC atau UIC sekaligus.'], M: ['Centang beberapa baris untuk mengubah UIC sekaligus.'], V: [] } }] },
  { id: 'detail', judul: 'Detail kontrak', untuk: 'Semua isi satu kontrak: tahap BAST/BAA, kendala, data, riwayat.', r: 'AMV', blok: [
    { img: 'detail', n: [[1, '✕ tutup. ‹ › pindah ke kontrak sebelum/sesudah (tombol J / K). Esc menutup.', 'AMV'],
      [2, 'PIC. Admin bisa mengganti (bisa dibatalkan 8 detik).', 'A'], [2, 'PIC. MASTER yang mengubah kontrak tanpa PIC otomatis jadi PIC-nya. Ganti PIC lewat Admin.', 'M'], [2, 'PIC: siapa yang mengurus kontrak ini.', 'V'],
      [3, 'Tab Detail, Sheet unit (isi di sheet unit), Riwayat (siapa mengubah apa).', 'AMV'],
      [4, 'Tahap BAST. Klik lingkaran tahap berikutnya untuk memindah tahap. Tersimpan otomatis.', 'AM'], [4, 'Tahap BAST sekarang. Lingkaran bercentang = tahap yang sudah lewat.', 'V'],
      [5, 'Kendala: pilih satu kendala utama bila ada hambatan.', 'AM'], [6, 'UIC: unit yang sedang memegang. Terisi otomatis dari kendala, bisa diganti.', 'AM'],
      [7, 'Update detil: tulis kondisi terkini. Tersimpan otomatis. Ctrl + Enter = simpan langsung.', 'AM'], [5, 'Kendala, UIC dan Update detil hanya bisa dibaca. Kotaknya terkunci untuk Viewer.', 'V'],
      [8, 'Tampil di sheet unit: apa yang terlihat di Google Sheet unit untuk kontrak ini.', 'AMV'],
      [9, 'Aksi lain: Salin nomor kontrak, Pindah unit, Arsipkan kontrak.', 'A'], [9, 'Aksi lain: Salin nomor kontrak, Pindah unit.', 'M'], [9, 'Aksi lain: Salin nomor kontrak.', 'V']],
      tips: { A: ['Tambah BAST/BAA parsial: bila tagihan dipecah per sebagian lokasi.'], M: ['Tambah BAST/BAA parsial: bila tagihan dipecah per sebagian lokasi.', 'Tidak ada tombol Simpan. Jangan tutup tab saat tulisan Menyimpan… masih tampil.'], V: [] } },
    { img: 'detail2', cap: 'Gulir ke bawah di detail', n: [[1, 'Kelengkapan data: field wajib yang belum terisi (mis. Tahun project, Segment, SO/MI).', 'AMV'], [2, 'Ubah: melengkapi data kontrak (customer, nilai, segment, SO/MI…).', 'AM']] },
    { img: 'riwayat', cap: 'Tab Riwayat', n: [], langkah: ['Riwayat tahap: kapan kontrak masuk tiap tahap dan berapa lama.', 'Log perubahan: siapa mengubah apa dan kapan.'] }] },
  { id: 'perhatian', judul: 'Menu Perlu Perhatian', untuk: 'Daftar kerja harian. Kontrak hilang sendiri dari daftar saat masalahnya beres.', r: 'AMV', blok: [
    { img: 'perhatian', n: [[1, 'Semua / Milik saya (hanya kontrak dengan PIC kamu).', 'AMV'], [2, 'Mengerti: tutup kotak penjelasan.', 'AMV'], [3, 'Kelompok masalah. Klik judulnya untuk melipat.', 'AMV'], [4, 'Lihat di Kontrak: buka semua kontrak kelompok ini di menu Kontrak.', 'AM']],
      daftar: ['BAST lewat batas aging tahap', 'Kendala aktif lebih dari 14 hari', 'Sheet unit: perlu dicek', 'Kontrak tanpa PIC', 'Data kontrak belum lengkap', 'Data berubah di sheet', 'Bisa dilengkapi dari sheet', 'Data import belum diverifikasi', 'Nama penerima AR belum diisi'],
      tips: { A: ['Klik baris untuk membuka detail kontraknya.'], M: ['Buka menu ini tiap pagi. Kerjakan kelompok merah dulu.', 'Klik baris untuk membuka detail kontraknya.'], V: ['Klik baris untuk membuka detail kontraknya.'] } }] },
  { id: 'antrian', judul: 'Menu Antrian', untuk: 'Nomor kontrak FF yang ada di sheet unit tapi belum terdaftar di SKM.', r: 'AMV', blok: [
    { img: 'antrian', n: [[1, 'Mengerti: tutup kotak penjelasan.', 'AMV'], [2, 'Centang nomor yang mau diproses.', 'AM'], [3, 'Aliaskan: nomor ini sebenarnya kontrak yang sudah ada di SKM (penulisannya berbeda).', 'AM'], [4, 'Pilih semua.', 'AM']],
      tips: { A: [], M: [], V: ['Viewer hanya melihat. Pendaftaran dilakukan MASTER atau Admin.'] } },
    { img: 'antrian2', r: 'AM', cap: 'Setelah mencentang', n: [], langkah: ['Daftarkan: buat kontrak baru dari data sheet (mulai di tahap pertama, UIC SO-FF).', 'Abaikan…: nomor ini bukan urusan FF / tidak perlu didaftarkan.'] }] },
  { id: 'laporan', judul: 'Menu Laporan', untuk: 'Rekap pengurusan kontrak per periode. Bisa dicetak dan diunduh.', r: 'AMV', blok: [
    { img: 'laporan', n: [[1, 'Periode: Tahunan, Triwulan, Bulanan, Pilih bulan.'], [2, 'Pilih tahun.'], [3, 'Filter (mis. per PIC).'], [4, 'Buat ulang: hitung dari data terbaru.'], [5, 'Cetak / PDF.'], [6, 'Unduh xlsx.'], [7, 'Angka ringkas periode: terdaftar, masuk, BAST Done, selesai, nilai, keluar dari FF.'], [8, 'Grafik masuk vs selesai per bulan.']] }] },
  { id: 'lonceng', judul: 'Lonceng notifikasi', untuk: 'Kabar penting: nomor baru di Antrian, perubahan di sheet unit, tugas PIC.', r: 'AMV', blok: [
    { img: 'lonceng', n: [[1, 'Semua / Belum dibaca.'], [2, 'Tandai semua sudah dibaca.']], tips: ['Klik notifikasi untuk membuka kontrak atau menu terkait.', 'Yang tampil: 30 hari terakhir.'] }] },
  { id: 'akun', judul: 'Akun, password & keluar', untuk: 'Klik nama kamu di kanan atas.', r: 'AMV', blok: [
    { img: 'akun', n: [[1, 'Ganti password.'], [2, 'Keluar.']], tips: ['Tema terang/gelap dan kunci menu tersimpan di akunmu, ikut di komputer lain.'] }] },
  { id: 'gsheet', judul: 'Menu Google Sheet', untuk: 'Menghubungkan SKM ke Google Sheet tiap unit. SKM menulis kolom milik FF di sheet unit.', r: 'A', blok: [
    { img: 'gsheet', n: [[1, 'Tambah target: daftarkan sheet unit baru (lewat wizard).'], [2, 'Sinkron otomatis: tiap 15 menit di jam aktif (bawaan 07:00–20:00), hanya bila ada perubahan.'], [3, 'Jalankan sekarang: sinkron otomatis tanpa menunggu.'],
      [4, 'Cek: lihat perbedaan saja, tidak menulis apa pun.'], [5, 'Update: tulis data SKM ke sheet unit.'], [6, 'Tes koneksi ke script penerima di sheet unit.'], [7, 'Lihat riwayat tulis: apa saja yang pernah ditulis.']],
      tips: ['Script penerima dipasang sekali oleh pemilik sheet unit.', 'Kode rahasia target hanya disimpan di Script Properties. Jangan ditulis di chat atau sheet.', 'Bila judul kolom atau urutan baris di sheet berubah, SKM membatalkan seluruh tab itu (aman).'] }] },
  { id: 'upload', judul: 'Upload Excel', untuk: 'Kontrak → Upload Excel. Menambah banyak kontrak sekaligus.', r: 'A', blok: [
    { img: 'upload', n: [[1, 'Unduh template. Satu baris = satu kontrak. Kolom merah wajib.'], [2, 'Pilih file .xlsx (atau tarik ke kotak).'], [3, 'Import sheet FF lama: memindahkan data format lama sekali jalan.']],
      langkah: ['Unduh template → isi → pilih file.', 'Periksa ringkasan: dibuat, dilewati, gagal.', 'Klik Simpan. Belum ada yang tersimpan sebelum Simpan.'], tips: ['Nomor yang sudah ada dilewati atau diperbarui sesuai pilihan. Maksimal 1.000 baris.', 'Backup dulu sebelum upload besar.'] }] },
  { id: 'aturan', judul: 'Menu Tahap & aturan', untuk: 'Aturan kerja yang dipakai semua orang.', r: 'A', blok: [
    { img: 'pengaturan', n: [[1, 'Tab: Tahap, Kendala, Referensi, Config.'], [2, 'Tahap baru.'], [3, 'Label tahap. Di sebelahnya: batas aging (hari), Penutup, Aktif, jumlah BAST berjalan.'], [4, 'Tersimpan otomatis.']],
      tips: ['Urutan tahap diubah dengan panah naik/turun.', 'Tahap dan kendala tidak dihapus, hanya dinonaktifkan.', 'Batas aging menentukan warna: kuning mulai 75% batas, merah lewat batas.'] }] },
  { id: 'users', judul: 'Menu Users', untuk: 'Akun tim.', r: 'A', blok: [
    { img: 'users', n: [[1, 'Cari username, nama, alias PIC.'], [2, 'Tambah user: isi nama, alias PIC, role, password sementara.'], [3, 'Filter: role, wajib ganti password, terkunci, nonaktif.'], [4, '⋮ aksi: Ubah data & role, Reset password, Buka kunci (bila terkunci).']],
      tips: ['Alias PIC = nama pendek yang muncul di kolom PIC.', 'User baru wajib mengganti password sementara saat login pertama.'] }] },
  { id: 'role', judul: 'Menu Role & izin', untuk: 'Hak akses tiap role. Bisa diubah tanpa mengubah kode.', r: 'A', blok: [
    { img: 'role', n: [[1, 'Matriks izin: baris = izin, kolom = role.'], [2, 'Role baru.'], [3, 'Centang = role itu punya izin tersebut.']],
      tips: ['Izin tambahan per user (Upload Excel, sinkron, atur PIC) diberikan di Users, tanpa mengubah role.'] }] },
  { id: 'sistem', judul: 'Menu Sistem', untuk: 'Kesehatan database, backup, arsip dan log.', r: 'A', blok: [
    { img: 'sistem', n: [[1, 'Tab: Ringkasan, Backup, Arsip & log, Tab & migrasi, Config.'], [2, 'Info database: file, versi aplikasi, versi skema.'], [3, 'Pemeriksaan kesehatan: klik Jalankan.']] },
    { img: 'backup', cap: 'Tab Backup', n: [], langkah: ['Backup sekarang: salin database ke folder Drive backup.', 'Jadwal otomatis: bawaan tiap Minggu 02.00, simpan 8 salinan terakhir.', 'Daftar salinan: untuk memulihkan bila data rusak.'],
      tips: ['Tab Arsip & log: kontrak CLOSE lebih dari 90 hari dipindah ke arsip tiap bulan (tetap bisa dicari); log audit semua aksi.'] }] }
];
const ISTILAH = [
  ['Kontrak', 'Satu nomor kontrak/SPK pelanggan.'], ['BAST / BAA', 'Dokumen tagih. Satu kontrak bisa punya lebih dari satu (parsial).'],
  ['Tahap', 'Kompulir Eviden → Drafting Dokumen → Draft Review Customer → Sirkulir Dokumen → BAST Done → Takeout.'],
  ['Aging', 'Berapa hari BAST ada di tahap sekarang. Batas bawaan 14 hari per tahap.'], ['Warna aging', 'Hijau aman · kuning mendekati batas (75%) · merah lewat batas.'],
  ['Kendala', 'Hambatan yang membuat tahap tertahan, mis. Revisi Dokumen.'], ['PIC', 'Orang yang mengurus kontrak (MASTER).'], ['UIC', 'Unit yang sedang memegang kontrak, mis. SO-FF.'],
  ['OPEN / CLOSE', 'Masih diurus / sudah selesai.'], ['Sheet unit', 'Google Sheet milik unit lain yang ikut di-update SKM.'],
  ['Antrian', 'Nomor kontrak dari sheet unit yang belum ada di SKM.'], ['Alias', 'Nomor lain (penulisan berbeda) untuk kontrak yang sama.'],
  ['Arsip', 'Kontrak lama yang disimpan terpisah. Tetap bisa dicari.'], ['SO / MI', 'Nomor order internal kontrak.']
];
const MASALAH = {
  A: [['Sinkron gagal', 'Buka Google Sheet, baca pesan di baris target dan di lonceng.'], ['Server sibuk', 'Tunggu ±1 menit, lalu coba lagi.'], ['Data rusak', 'Sistem → Backup → pulihkan dari salinan.'], ['User terkunci', 'Users → ⋮ → Buka kunci.']],
  M: [['Akun terkunci', 'Tunggu 15 menit atau minta Admin membuka kunci.'], ['Kontrak tidak ketemu', 'Cari dengan Ctrl K (arsip ikut dicari). Cek juga Antrian. Masih tidak ada → tanya Admin.'], ['Data aneh', 'Catat nomor kontrak, kirim ke Admin.'], ['Server sibuk', 'Tunggu ±1 menit, lalu coba lagi.']],
  V: [['Data salah', 'Hubungi PIC kontrak (MASTER) yang tertulis di kolom PIC.'], ['Akun terkunci', 'Tunggu 15 menit atau minta Admin.'], ['Butuh akses lebih', 'Minta ke Admin.']]
};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const img = (R, n) => { const f = path.join(JPG, (n[0] === '*' ? n.slice(1) : R.kode + '-' + n) + '.jpg'); return 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64'); };
const punya = (x, k) => !x || x.indexOf(k) >= 0;
function bagian(R, k, b, no) {
  const kepala = `<h2><span class="no">${no}</span>${esc(b.judul)}</h2><p class="untuk">${esc(b.untuk)}</p>`;
  return `<section class="sec">` + b.blok.filter(x => punya(x.r, k)).map((x, bi) => {
    const n = x.n.filter(i => punya(i[2], k)), tips = Array.isArray(x.tips) ? x.tips : x.tips ? x.tips[k] : [];
    const menu = x.menu ? `<table class="mt">${MENU.filter(m => m[2].indexOf(k) >= 0).map(m => `<tr><th>${esc(m[0])}</th><td>${esc(m[1])}</td></tr>`).join('')}</table>` : '';
    return `<div class="blk">${bi === 0 ? kepala : ''}${x.cap ? `<div class="cap">${esc(x.cap)}</div>` : ''}<img src="${img(R, x.img)}">
      ${n.length ? `<ol class="nl">${n.map(i => `<li><span class="b">${i[0]}</span><span>${esc(i[1])}</span></li>`).join('')}</ol>` : ''}
      ${x.langkah ? `<ol class="st">${x.langkah.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}${menu}
      ${x.daftar ? `<div class="dl"><b>Kelompok yang bisa muncul:</b> ${x.daftar.map(esc).join(' · ')}</div>` : ''}
      ${tips && tips.length ? `<div class="tip"><b>Perlu tahu</b><ul>${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}</div>`;
  }).join('') + '</section>';
}
function html(k) {
  const R = ROLE[k], bs = B.filter(b => b.r.indexOf(k) >= 0), tgl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const ff = [400, 500, 600, 700].map(w => `@font-face{font-family:P;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(FONT + 'poppins-' + w + '.woff2').toString('base64')})}`).join('');
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Panduan Pemula SKM · ${esc(R.nama)}</title><style>${ff}
@page{size:A4;margin:16mm 15mm 18mm}
*{box-sizing:border-box}body{margin:0;font:10.5pt/1.55 P,sans-serif;color:#24393C;--c:${R.warna}}
.cover{height:262mm;display:flex;flex-direction:column;break-after:page}
.band{background:var(--c);color:#fff;border-radius:6mm;padding:14mm 12mm 12mm}
.band small{font-size:10pt;opacity:.85}.band h1{font-size:34pt;line-height:1.05;margin:4mm 0 2mm;letter-spacing:-.02em}.band p{margin:0;font-size:12pt;opacity:.95}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:6mm;margin-top:8mm}.box{border:1px solid #DDE3E6;border-radius:4mm;padding:5mm 6mm}.box h3{margin:0 0 2mm;font-size:12pt;color:#123B3F}
.box ul{margin:0;padding-left:5mm}.box.ok{background:#EEF6F4;border-color:#CFE5DF}.box.no{background:#FFF1EC;border-color:#F6D5C9}
.toc{margin-top:8mm;columns:2;column-gap:8mm}.toc div{display:flex;gap:3mm;padding:1.2mm 0;border-bottom:1px dotted #CBD3D6;break-inside:avoid}.toc span{color:var(--c);font-weight:700;width:7mm}
.howto{margin-top:auto;background:#EEF1F3;border-radius:4mm;padding:4mm 6mm;font-size:9.5pt;display:flex;gap:4mm;align-items:center}
.howto .b{flex:none}
.sec{margin-top:4mm}.sec.akhir{break-before:page}
h2{font-size:18pt;margin:0 0 1mm;color:#123B3F;display:flex;align-items:center;gap:3mm;letter-spacing:-.01em}
h2 .no{background:var(--c);color:#fff;border-radius:2mm;font-size:11pt;padding:.5mm 2.5mm}
.untuk{margin:0 0 4mm;color:#5E6F73;font-size:11pt}
.blk{margin-bottom:5mm}.blk img{break-inside:avoid;break-after:avoid}.blk h2,.blk .untuk,.blk .cap{break-after:avoid}.tip,.nl li,.st,.mt tr{break-inside:avoid}.cap{font-weight:600;font-size:10pt;color:#5E6F73;margin-bottom:1.5mm}
img{width:150mm;margin:0 auto;border-radius:2.5mm;border:1px solid #DDE3E6;display:block}
.nl{list-style:none;padding:0;margin:3mm 0 0;display:grid;grid-template-columns:1fr 1fr;gap:1.6mm 6mm}
.nl li{display:flex;gap:2.5mm;align-items:flex-start;break-inside:avoid}
.b{flex:none;width:5.6mm;height:5.6mm;border-radius:50%;background:#C94127;color:#fff;font-weight:700;font-size:8.5pt;display:grid;place-items:center;margin-top:.4mm}
.st{margin:3mm 0 0;padding-left:5mm}.st li{margin:.8mm 0}
.mt{width:100%;border-collapse:collapse;margin-top:3mm;font-size:10pt}.mt th{text-align:left;width:38mm;padding:1.4mm 2mm;color:var(--c);border-bottom:1px solid #E4E8EB}.mt td{padding:1.4mm 2mm;border-bottom:1px solid #E4E8EB}
.dl{margin-top:3mm;font-size:9.5pt;color:#40585C}
.tip{margin-top:3mm;background:#DCEBEC;border-radius:3mm;padding:3mm 5mm;font-size:9.8pt;color:#123B3F}.tip ul{margin:1mm 0 0;padding-left:5mm}
.gl{display:grid;grid-template-columns:34mm 1fr;border-top:1px solid #E4E8EB;font-size:10pt}.gl>*{padding:1.8mm 2mm;border-bottom:1px solid #E4E8EB}.gl b{color:var(--c)}
.ms{margin-top:6mm;display:grid;grid-template-columns:1fr 1fr;gap:4mm}.ms div{border:1px solid #DDE3E6;border-radius:3mm;padding:3mm 4mm;font-size:10pt}.ms b{display:block;color:#123B3F}
.hp{display:flex;gap:6mm;align-items:flex-start;margin-top:6mm}.hp img{width:52mm;flex:none}
</style></head><body>
<div class="cover"><div class="band"><small>Panduan Pemula · Status-Kontrak Manager (SKM) · Unit Fulfillment</small><h1>${esc(R.nama)}</h1><p>${esc(R.siapa)}</p></div>
<div class="grid"><div class="box ok"><h3>Yang bisa kamu lakukan</h3><ul>${R.bisa.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div><div class="box no"><h3>Yang tidak bisa / bukan tugasmu</h3><ul>${R.tidak.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div></div>
<h3 style="margin:9mm 0 0;font-size:13pt;color:#123B3F">Isi panduan</h3>
<div class="toc">${bs.map((b, i) => `<div><span>${i + 1}</span>${esc(b.judul)}</div>`).join('')}<div><span>${bs.length + 1}</span>Istilah & kalau ada masalah</div></div>
<div class="howto"><span class="b">1</span><span>Lingkaran merah bernomor di gambar = nomor penjelasan di bawah gambar. Gambar diambil dari layar SKM v${VERSI} asli dengan <b>data contoh</b> (nama dan nomor kontrak bukan data sungguhan).</span></div>
<div style="font-size:9pt;color:#7F8E92;margin-top:3mm">Berlaku SKM v${VERSI} · dibuat ${esc(tgl)}</div></div>
${bs.map((b, i) => bagian(R, k, b, i + 1)).join('')}
<section class="sec akhir"><h2><span class="no">${bs.length + 1}</span>Istilah & kalau ada masalah</h2><p class="untuk">Kata yang sering muncul di SKM.</p>
<div class="gl">${ISTILAH.map(([a, b]) => `<b>${esc(a)}</b><span>${esc(b)}</span>`).join('')}</div>
<h3 style="margin:7mm 0 0;font-size:13pt;color:#123B3F">Kalau ada masalah</h3><div class="ms">${MASALAH[k].map(([a, b]) => `<div><b>${esc(a)}</b>${esc(b)}</div>`).join('')}</div>
<div class="hp"><img src="${img(R, '*hp-beranda')}"><div><h3 style="margin:0;font-size:13pt;color:#123B3F">Di HP</h3><p style="margin:2mm 0 0">SKM bisa dibuka di HP. Menu pindah ke bawah layar: Beranda, Kontrak, Perhatian, Laporan, dan <b>Lainnya</b> untuk menu lain, tema dan keluar. Tabel berubah menjadi kartu.</p></div></div></section>
</body></html>`;
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage();
  for (const k of ['A', 'M', 'V']) {
    const R = ROLE[k], h = html(k);
    await p.setContent(h, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
    const f = path.join(OUT, `Panduan-SKM-${R.file}.pdf`);
    await p.pdf({ path: f, format: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
      footerTemplate: `<div style="font:8px sans-serif;color:#7F8E92;width:100%;padding:0 15mm;display:flex;justify-content:space-between"><span>Panduan Pemula SKM · ${esc(R.nama)}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`, margin: { top: '16mm', bottom: '18mm', left: '15mm', right: '15mm' } });
    console.log(f, fs.statSync(f).size);
  }
  await b.close();
})();
