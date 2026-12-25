/* ================= Isi tab 5: bug yang sudah diperbaiki & usul kemudahan (data contoh, nama rekaan) ================= */
const FOTO = {
  besar: [['kontrak-sebelum', '<b>Dulu.</b> Laptop 1366, menu kiri terkunci: kolom Nilai hilang ke kanan, tidak bisa digeser.', 1100, 494],
    ['kontrak-sesudah', '<b>Sekarang.</b> Tabel mengikuti lebar kotaknya. Nilai selalu kelihatan.', 1100, 494]],
  kecil: [['antrian-sebelum', '<b>Dulu.</b> HP: tombol Daftarkan tertutup menu bawah.', 420, 435], ['antrian-sesudah', '<b>Sekarang.</b> Dua tombolnya utuh.', 420, 435],
    ['filter-sebelum', '<b>Dulu.</b> HP: pilihan Segment tertutup menu bawah.', 420, 435], ['filter-sesudah', '<b>Sekarang.</b> Menu bawah menyingkir selama Filter dibuka.', 420, 435]]
};
const BUG = [
  '<b>Kontrak, laptop.</b> Kolom Nilai dan Umur di tahap bisa hilang kalau menu kiri dikunci. Ini temuan terbesar.',
  '<b>Sheet unit, laptop.</b> Tombol Cek dan Update keluar dari layar kalau menu kiri dikunci.',
  '<b>Beranda, Laporan, Log, Upload, Import, laptop.</b> Kolom paling kanan terpotong.',
  '<b>Form kontrak.</b> Kursor bisa pindah sendiri waktu baru mulai mengetik. Angka Nilai bisa masuk ke kolom nomor.',
  '<b>Form kontrak.</b> Isian salah sekarang ditandai merah, tulisannya di bawah kolomnya, layar bergulir ke sana.',
  '<b>Upload dan Import, HP.</b> Alasan baris yang gagal dulu di luar layar. Sekarang langsung terbaca.',
  '<b>HP.</b> Tombol Antrian, Upload, Import, Peran, dan Filter tertutup menu bawah.',
  '<b>Menu kiri, layar pendek.</b> Menu paling bawah tidak terjangkau.',
  '<b>Pesan salah</b> muncul dengan centang hijau. Sekarang merah.',
  '<b>Kode mesin</b> diganti kata biasa. Contoh: KOLOM_BERUBAH jadi "judul kolom di sheet berubah".',
  '<b>Angka merah di Perlu Perhatian</b> dulu baru lengkap setelah halamannya dibuka.',
  '<b>Tulisan abu-abu</b> terlalu pucat. Sekarang lebih gelap, kontrasnya minimal 4,5.'];
const BUG_LAGI = [
  'Menu "Dashboard" jadi "Beranda". Ctrl+K tetap mengenali dua-duanya.', '"BAKD BAKD-0001" jadi "BAKD-0001".', 'Kontrak kelompok UPDATE SI: nomor yang memakai spasi dikenali.',
  'Antrian: kalimat "petakan kolom…" tidak lagi berulang di tiap baris, cukup sekali di ⓘ.', 'Kontrak yang ikut BAKD atau Eksepsi di Antrian: dijelaskan bahwa itu normal.', 'Satu BAST tanpa cakupan lokasi tertulis "semua lokasi".',
  'Saran ubah label tidak lagi merusak singkatan.', 'Rupiah tidak terpotong jadi dua baris.', 'Bar pilihan di Kontrak tidak menutupi filter.', 'Panel Filter tidak tertindih kotak di bawahnya.', 'Tepi kosong 8 px di sekeliling layar hilang.',
  'Tombol ⋮ di detail kontrak selalu di ujung kanan.', 'Hasil Upload: ID tidak patah, "baris 9 · · No. kontrak kosong" dirapikan.', 'Log: tulisan panjang turun baris, kolom Hasil kelihatan.', 'Hasil Cek saja yang lebar bergulir di kotaknya sendiri.',
  'Riwayat tulis: huruf pertama yang diketik cepat di kotak cari tidak hilang.', 'Pilihan BAST di jendela kendala dan tombol Salin password sementara: langsung bisa dipakai begitu jendela muncul.', 'Beranda, HP: tombol saring tidak menempel ke batang pertama.', 'Sepuluh kolom di Tahap & aturan punya nama untuk pembaca layar.'];

const nmr = 'K.TEL.1207/HK.810/DES-01/2026', tb = (t, k = '') => `<span class="bt kecil ${k}">${t}</span>`, pl = (t, k = '') => `<span class="pil ${k}">${t}</span>`;
const USUL = [
  { id: '5B', t: 'BAKD dan Eksepsi: PIC otomatis, tidak perlu memilih', bug: 1, opsi: ['Setuju', 'Ubah sedikit'],
    skg: `<b>Import Excel: sudah benar</b><div class="brs"><span>1 baris berisi kontrak 1, 2, 3</span>${pl('PIC Bagas')}</div><div class="brs"><span>Hasilnya: nomor Eksepsi dan ketiganya</span>${pl('Bagas')}</div><b style="margin-top:10px">Tombol "Jadikan BAKD / BAST Eksepsi": salah</b><div class="brs"><span>Kontrak 1</span>${pl('Belum ada PIC', 'wr')}</div><div class="brs"><span>Kontrak 2</span>${pl('Bagas')}</div><div class="brs"><span>Hasilnya: semua</span>${pl('Belum ada PIC', 'wr')}</div><span>SKM hanya melihat PIC kontrak pertama. Kalau kosong, PIC Bagas ikut terhapus.</span>`,
    usl: `<b>Import Excel: tidak diubah</b><div class="brs"><span>1 baris = 1 PIC, untuk semua kontraknya</span>${pl('Bagas', 'c2')}</div><b style="margin-top:10px">Tombol "Jadikan BAKD / BAST Eksepsi": PIC ikut yang sudah ada</b><div class="brs"><span>Kontrak 1</span><span class="brsp"><s class="mu">Belum ada PIC</s>${pl('Bagas', 'c2')}</span></div><div class="brs"><span>Kontrak 2</span>${pl('Bagas', 'c2')}</div><div class="brs"><span>Nomor Eksepsi</span>${pl('Bagas', 'c2')}</div><ul class="dft"><li>Tidak ada isian atau pilihan PIC baru.</li><li>PIC yang sudah ada tidak pernah terhapus lagi.</li><li>Berlaku juga untuk kontrak preceding.</li></ul>` },
  { id: '5C', t: 'Antrian: Daftarkan langsung dari barisnya', b: '3 klik jadi 2',
    skg: `<b>${nmr}</b><div class="brsp">${tb('Aliaskan')}</div><span class="mu">Mau mendaftarkan? Centang dulu, cari bar di bawah, klik Daftarkan, lalu konfirmasi. "Aliaskan" juga kata yang asing.</span>`,
    usl: `<b>${nmr}</b><div class="brsp">${tb('Daftarkan', 'ac')}${tb('⋮')}</div><span class="mu">Isi ⋮: "Ini kontrak lama, ganti nomor" (dulu Aliaskan) dan "Abaikan". Centang tetap ada untuk banyak nomor sekaligus.</span>` },
  { id: '5D', t: 'Ctrl+K: tulis kenapa hasil itu muncul', b: 'Lebih jelas',
    skg: `<span class="mu">Cari: jateng</span><div class="brs"><div><b>Pemkot Semarang</b><br><span class="mu">${nmr}</span></div></div><span class="mu">Tidak ada kata "jateng" di situ. Orang mengira salah hasil.</span>`,
    usl: `<span class="mu">Cari: jateng</span><div class="brs"><div><b>Pemkot Semarang</b><br><span class="mu">${nmr}</span><br>${pl('Judul', 'c2')} Managed Service Kominfo <b>Jateng</b></div></div><span class="mu">Bagian yang cocok ditebalkan, dan ditulis cocok di mana.</span>` },
  { id: '5E', t: 'Tur kenalan: 19 langkah jadi 6', b: 'Lebih singkat',
    skg: `<div class="brsp">${pl('1 dari 19', 'cr')}<span class="mu">untuk admin</span></div><span>5 angka utama, perjalanan kontrak, warna umur, cari cepat, daftar, tambah, upload, tahap, kendala, antrian, laporan, dan seterusnya.</span><span class="mu">Terlalu panjang untuk hari pertama.</span>`,
    usl: `<div class="brsp">${pl('1 dari 6', 'ok')}</div><span>Beranda, cari cepat, daftar kontrak, pindah tahap, Perlu Perhatian, putar lagi.</span><span class="mu">Sisanya jadi satu kartu kecil waktu halamannya dibuka pertama kali: Upload, Antrian, Laporan, Sheet unit, Pengaturan.</span>` },
  { id: '5F', t: 'Peran & izin: kata manusia di depan', b: 'Kurang robot',
    skg: `<span class="mu">Hak akses berupa data, bisa diubah tanpa ubah kode</span><div class="brs"><div><span class="kode">dashboard.lihat</span><br>Lihat dashboard</div>${pl('Ya', 'ok')}</div>`,
    usl: `<span class="mu">Siapa boleh melakukan apa</span><div class="brs"><b>Melihat Beranda</b>${pl('Ya', 'ok')}</div><span class="mu">Kodenya pindah ke ⓘ.</span>` },
  { id: '5G', t: 'Log audit: kalimat, bukan kode', b: 'Kurang robot',
    skg: `<div class="brsp"><span class="kode">BUAT_BAST</span><span class="kode">BAST</span><span class="kode">BERHASIL</span></div><span>DokTagih: → BAST dibuat bersama kontrak · bantu (PIC Bagas)</span>`,
    usl: `<div class="brs"><span><b>omPik</b> membuat BAST 1 untuk <b>K.TEL.1207</b> (dibantu, PIC Bagas)</span>${pl('Berhasil', 'ok')}</div><span class="mu">Kalimatnya sama dengan tab Riwayat di detail kontrak. File export tetap memakai kode, untuk penelusuran.</span>` },
  { id: '5H', t: 'Jendela akun: Enter jangan sampai keluar', b: 'Cegah salah klik',
    skg: `<div class="brsp">${tb('Ganti password')}${tb('Keluar', 'ac')}</div><span class="mu">Keluar jadi tombol utama. Buka jendela ini lalu tekan Enter: langsung keluar dari SKM.</span>`,
    usl: `<div class="brsp">${tb('Keluar')}${tb('Ganti password')}${tb('Tutup', 'c2')}</div><span class="mu">Enter menutup jendela saja.</span>` },
  { id: '5I', t: 'Sheet unit: istilah teknis jadi kata biasa', b: 'Kurang robot',
    skg: `<div class="brsp">${pl('FILTER')}${pl('KUNCI')}${pl('TULIS')}${pl('BACA')}</div><span>Waktu 4,2 dtk · ke sheet unit: cek 3,1 dtk (di dalam script penerima: buka 0,9 dtk, judul 0,2 dtk, data 1,4 dtk, rumus 0,3 dtk) · di SKM 1,1 dtk</span>`,
    usl: `<div class="brsp">${pl('Baris yang diambil', 'c2')}${pl('Dicocokkan lewat', 'c2')}${pl('SKM menulis', 'c2')}${pl('SKM membaca', 'c2')}</div><span>Selesai dalam 4 detik.</span><span class="mu">Rincian waktu dilipat, dibuka kalau perlu saja.</span>` },
  { id: '5J', t: 'Form ubah: judulnya nomor kontrak', b: 'Lebih jelas',
    skg: `<span class="mu">Ubah data kontrak</span><b style="font-size:18px">K-000008</b><span class="mu">Kunci pencocokan: <span class="kode">${nmr}</span>. Kontrak lama di arsip dicek saat menyimpan.</span>`,
    usl: `<span class="mu">Ubah kontrak · Pemkot Semarang</span><b style="font-size:16px;overflow-wrap:anywhere">${nmr}</b><span class="mu">Huruf besar-kecil dan spasi tidak berpengaruh waktu SKM mencocokkan nomor.</span>` },
  { id: '5K', t: 'Beranda 56, Laporan 51: jelaskan bedanya', b: 'Lebih jelas',
    skg: `<div class="brs"><span>Beranda: Kontrak OPEN</span><b>56</b></div><div class="brs"><span>Laporan: Kontrak OPEN</span><b>51</b></div><span class="mu">Dua-duanya benar, tapi orang mengira salah satunya salah.</span>`,
    usl: `<div class="brs"><span>Kontrak OPEN ⓘ</span><b>56</b></div><span class="mu">Isi ⓘ: "Di Laporan 51. Lima kontrak ikut BAKD atau preceding, jadi di sana tidak dihitung dua kali."</span>` },
  { id: '5L', t: 'HP: tiga tempat dirapikan', b: 'Lebih enak di HP',
    skg: `<ul class="dft"><li>Filter, Tambah, Upload, Export di Kontrak makan dua baris.</li><li>Lima langkah "Tambah sheet unit" makan tiga baris.</li><li>Pengaturan Kendala: yang tampil di atas kode mesin (REV_KONTRAK), panahnya kecil.</li></ul>`,
    usl: `<ul class="dft"><li>Filter dan Tambah tetap tombol. Upload dan Export masuk ⋮.</li><li>Cukup "Langkah 1 dari 5: Sheet & koneksi" dengan garis kemajuan.</li><li>Nama kendala di atas, panahnya jelas. Kode pindah ke ⓘ.</li></ul>` }];
