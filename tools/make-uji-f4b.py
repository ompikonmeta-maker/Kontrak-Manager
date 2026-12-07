"""Panduan uji F4b (install/uji-f4b.html), dibuat dari panduan uji F4a. Jalankan: python3 tools/make-uji-f4b.py"""
import os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
s = open(R + 'install/uji-f4a.html', encoding='utf-8').read()
VERSI = '4.7.2'
INSTALL = 'https://claude.ai/artifact/3SkCoG5pArFxRKX4vTzxRM'
MOCK = 'https://claude.ai/artifact/LTJywkMrU7fWsNFBzYH4Wy'
UJI_F4A = 'https://claude.ai/artifact/Fv3DptUofDmdusTMpEBggQ'


def rep(a, b):
    global s
    assert s.count(a) == 1, a[:70]
    s = s.replace(a, b)


rep('<title>Panduan Uji F4a</title>', '<title>Panduan Uji F4b</title>')
i = s.index('<div class="eyebrow">Status Kontrak Manager'); j = s.index('</h1>', i) + 5
s = s[:i] + f'<div class="eyebrow">Status Kontrak Manager · F4b v{VERSI}</div><h1>Panduan uji F4b</h1>' + s[j:]
i = s.index(' <div class="card"><h2>Persiapan</h2>')
j = s.index(' <section class="sec" id="secF4a"></section>')
s = s[:i] + f''' <div class="card"><h2>Persiapan</h2>
  <div class="prep">
   <div><b>Akun Gmail khusus FF</b>Project Status Kontrak Manager (v4.3.0 lulus F4a, atau v4.4.0 yang sudah terpasang), dengan salinan sheet unit (mis. salinan Mansol) yang sudah terhubung.</div>
   <div><b>Akun kedua (MASTER)</b>Satu user role STAFF/MASTER yang punya Alias PIC, dan beberapa kontrak di salinan dengan PIC = alias itu. Buka di jendela Incognito untuk melihat lonceng PIC.</div>
   <div><b>±60 menit</b>Pasang ±10 menit, uji ±50 menit. Langkah pagi (F23) dicek besok pagi setelah 07:00. Centang tersimpan di browser ini.</div>
  </div>
  <div class="links">
   <a class="lk main" href="{INSTALL}" target="_blank" rel="noopener"><b>① Halaman pasang F4b →</b><span>Update project + tombol Salin untuk 2 file F4b</span></a>
   <a class="lk" href="{MOCK}" target="_blank" rel="noopener"><b>Mockup F4b →</b><span>Pembanding tampilan (layar 1–6)</span></a>
   <a class="lk" href="{UJI_F4A}" target="_blank" rel="noopener"><b>Panduan uji F4a →</b><span>Langkah lama, bila perlu mengulang</span></a>
  </div>
  <p class="muted" style="font-size:12.5px;margin-top:12px">Tetap pakai <b>salinan</b> sheet unit. <b>Script penerima tidak perlu diganti</b> (tetap v4), tetapi fungsi <span class="mono">skmPasang</span> harus pernah dijalankan di project script penerima supaya edit manual tercatat. Untuk langkah data kontrak (F17), petakan satu kolom BACA (mis. <i>Nilai kontrak</i> atau <i>SO</i>) di wizard bila belum.</p>
 </div>

''' + s[j:]
rep(' <section class="sec" id="secF4a"></section>', ' <section class="sec" id="secF4b"></section>')
i = s.index('var F4=[')
j = s.index("var KEY='skm-uji-f4a';")
langkah = r"""var F4=[
 ['Pasang F4b','Buka halaman pasang <b>①</b>, pilih <b>Update project yang sudah ada</b>, ikuti 6 langkahnya (termasuk cek Triggers).','Log setup menulis migrasi ke <span class="mono">v7</span> (tab Notifikasi, DataUnit; "N target: sinkron otomatis mulai Cek saja") dan <b>Pemicu sinkron otomatis dipasang</b>. Triggers: <span class="mono">sinkronOtomatis</span> tiap 15 menit. Kiri bawah <b>Versi 4.4.0 · F4b</b>. Kanan atas ada lonceng dan label <b>ADMIN · nama</b>.'],
 ['MASTER','Buka Users dan Role &amp; izin. Login user kedua (role STAFF) di Incognito.','Role STAFF tampil sebagai <b>MASTER</b> (Users, filter, Role &amp; izin). Kanan atas user kedua: <b>MASTER · Nama</b>. Izinnya tidak berubah.'],
 ['Kartu Sinkron otomatis','Buka <b>Google Sheet</b>.','Ada kartu <b>Sinkron otomatis</b>: saklar Aktif, jam aktif 07:00–20:00 setiap hari, "berikutnya ±jam:menit", dan putaran terakhir. Tabel sheet punya kolom <b>Kolom filter FF</b> dan <b>Otomatis</b>; salinan Mansol berstatus <b>Cek saja</b> "s.d. tanggal…, lalu diingatkan".'],
 ['Putaran Cek saja','Klik <b>Jalankan putaran sekarang</b>.','Toast "Putaran selesai: Mansol cek". Di salinan tidak ada sel yang berubah. Riwayat sinkron: baris CEK dengan Oleh <b>otomatis</b>.'],
 ['Ganti ke Update','Kolom Otomatis salinan Mansol → <b>Update</b>. Ubah Update detil satu kontrak di SKM. Klik <b>Jalankan putaran sekarang</b> (atau tunggu ≤15 menit di jam aktif).','Nilai baru tertulis di salinan tanpa menekan Update. Riwayat sinkron: UPDATE Oleh <b>otomatis</b>; kolom Update terakhir diberi tanda <span class="mono">otomatis</span>.'],
 ['Tanpa perubahan = dilewati','Tanpa mengubah apa pun, klik <b>Jalankan putaran sekarang</b> lagi.','Toast / baris Putaran terakhir menulis Mansol <b>tidak ada perubahan</b> (lewat). Tidak ada baris baru di riwayat sinkron.'],
 ['Edit manual → lonceng','Di salinan, ketik nilai lain di kolom UPDATE SI satu kontrak milik user kedua (mis. BAST DONE). Jalankan putaran (atau Cek saja).','Lonceng admin dan user kedua (PIC) menampilkan angka merah. Isi: <b>UPDATE SI diubah di luar SKM</b>, nomor kontrak, sheet · tab · baris, "lama" → "baru", <b>oleh email</b> (atau "pelaku tidak tercatat · antara jam–jam" untuk akun yang tidak memberi email). Sel di salinan tidak ditimpa.'],
 ['Buka dari lonceng','Klik notif tadi. Lalu klik lonceng → <b>Tandai semua sudah dibaca</b>.','Detail kontrak terbuka di tab <b>Sheet unit</b>: baris UPDATE SI berstatus <b>diubah di luar</b> dengan pelaku. Angka merah lonceng hilang; notif tetap terlihat redup sampai beres.'],
 ['Update FF menang','Ubah tahap/Update detil kontrak itu di SKM → jalankan putaran.','Nilai baru SKM tertulis di salinan; notif "diubah di luar" hilang dari lonceng sendiri.'],
 ['Pindah unit → Tetap FF','Di salinan ganti kolom UIC (yang diisi SKM) satu kontrak OPEN ke unit lain (mis. COMM-ENS). Jalankan putaran. Di notif klik <b>Tetap FF</b>, lalu jalankan putaran lagi.','Notif <b>Kontrak dipindah ke unit lain di sheet</b> ke PIC + admin dengan tombol <b>Ikuti sheet (UIC COMM-ENS)…</b> dan <b>Tetap FF</b>. Setelah Tetap FF: notif hilang dan SO-FF ditulis lagi ke sel itu.'],
 ['Pindah unit → Ikuti sheet','Ulangi di kontrak lain, klik <b>Ikuti sheet…</b>. Coba simpan tanpa keterangan, lalu isi keterangan.','Tanpa keterangan ditolak. Setelah diisi: UIC kontrak di SKM jadi unit itu (tercatat di Riwayat), kontrak tetap OPEN, notif hilang. Log: <span class="mono">PUTUS_NOTIF</span> … IKUTI · keterangan.'],
 ['Kolom penanda FF berganti','Di salinan, ganti isi kolom filter (mis. UIC TSAT 21/11) satu kontrak OPEN dari FF ke unit lain. Jalankan putaran.','Notif pindah unit menyebut kolom filter ("bukan FF"). <b>Tetap FF</b> → toast mengingatkan bahwa kolom penanda tidak diisi SKM: hubungi pemilik sheet.'],
 ['Kontrak CLOSE: notif hilang','Buat lagi satu notif edit manual untuk kontrak A (seperti F7), lalu pindahkan kontrak A ke BAST Takeout (CLOSE).','Notif kontrak A hilang dari lonceng (belum dibaca pun). Putaran berikutnya menulis AR. Edit manual lain di baris kontrak CLOSE tidak memunculkan notif.'],
 ['Kontrak CLOSE jadi FF lagi','Di salinan, ganti UIC kontrak A (sekarang AR) menjadi SO-FF. Jalankan putaran. Klik <b>Tetap CLOSE…</b> (keterangan boleh kosong) lalu jalankan putaran lagi.','Notif <b>Kontrak CLOSE ditandai FF lagi di sheet</b> ke PIC + admin, berisi "Konfirmasi ke PIC unit terkait kenapa kontrak ini dibuka lagi". Setelah Tetap CLOSE: notif hilang dan tidak muncul lagi untuk nilai yang sama.'],
 ['Buka kembali dari notif','Ulangi F14 pada kontrak B (CLOSE), lalu di notif klik <b>Buka kembali…</b>, pilih kendala pemicu reopen, isi keterangan hasil konfirmasi.','Detail kontrak terbuka dengan jendela Buka kendala. Setelah disimpan: kontrak OPEN, UIC kembali SO-FF, notif hilang. Putaran berikutnya menulis status baru ke salinan.'],
 ['Kontrak di arsip (bila ada)','Bila ada kontrak CLOSE di arsip yang barisnya ada di salinan: ganti UIC-nya ke SO-FF, jalankan putaran, klik <b>Buka kembali…</b>.','Notif "(arsip) ditandai FF lagi". Kontrak lama terbuka; tombol <b>Buka kembali (reopen)</b> dengan keterangan wajib. (Lewati bila belum ada kontrak di arsip.)'],
 ['Data kontrak berubah di sheet','Pastikan satu kolom BACA dipetakan (mis. Nilai kontrak). Jalankan putaran sekali (titik awal). Lalu ubah nilai itu di salinan untuk kontrak milik user kedua, jalankan putaran.','Cek pertama tanpa notif. Setelah diubah: notif <b>Data kontrak di sheet berubah</b> hanya ke PIC (admin tidak), "lama" → "baru" dan nilai di SKM, tombol <b>Salin ke SKM</b> / <b>Tidak perlu</b>. Salin → nilai SKM berubah (Riwayat). Tidak perlu → notif hilang dan tidak muncul lagi untuk nilai itu.'],
 ['Tab Sheet unit','Buka detail satu kontrak yang ada di salinan → tab <b>Sheet unit</b>.','Tampil: posisi (sheet · tab · baris, cek terakhir), tiap kolom yang diisi SKM: di sheet sekarang vs dari SKM + status; sheet lain "belum ditemukan"; Data kontrak dari sheet (sama / berubah / bisa dilengkapi / beda sejak awal); Info tambahan; Riwayat tulis SKM (Oleh otomatis atau nama).'],
 ['Kirim ke sheet sekarang','Ubah Update detil kontrak itu, lalu di tab Sheet unit klik <b>Kirim ke sheet sekarang</b>.','Toast "Kirim ke sheet: Mansol: N sel". Di salinan hanya baris kontrak itu yang berubah.'],
 ['Perlu Perhatian dari sheet','Kosongkan SO/MI satu kontrak di SKM yang di salinan punya isi SO (kolom BACA SO dipetakan). Jalankan putaran. Buka <b>Perlu Perhatian</b>.','Kartu <b>Data kontrak berubah di sheet</b> (dengan tombol Salin/Tidak perlu) dan <b>Bisa dilengkapi dari sheet</b> (centang). <b>Salin ke SKM untuk yang dicentang</b> mengisi SO/MI. Nilai yang beda antar-sheet tidak dicentang otomatis.'],
 ['Kolom filter FF dari tabel','Google Sheet → kolom <b>Kolom filter FF</b> → pilih judul lain (mis. UIC TSAT 30/11).','Pratinjau (Cek saja, tidak menulis): "N baris milik FF, M baris unit lain dilewati". <b>Simpan filter</b> → kolom tersimpan; Log <span class="mono">UBAH_TARGET</span> "kolom filter FF". Judul yang mirip (UIC TSAT …) di atas, tanggal terbaru dulu.'],
 ['Nomor baru → notif Antrian','Di salinan tambahkan satu baris FF dengan nomor kontrak baru. Jalankan putaran. Daftarkan/abaikan nomor itu di Antrian.','Notif <b>1 nomor baru masuk Antrian</b> ke user yang boleh mengurus Antrian. Klik → halaman Antrian. Setelah diproses, notif hilang sendiri.'],
 ['Pemeriksaan pagi (besok)','Besok setelah 07:00 buka SKM (akun admin dan user kedua). Hari berikutnya buat kontrak baru tanpa SO/MI dengan PIC user kedua.','Hari pertama: tiap PIC dapat <b>satu ringkasan</b> "N hal perlu perhatian · M kontrak perlu dilengkapi" (admin juga untuk kontrak tanpa PIC). Pagi berikutnya: notif <b>Data kontrak perlu dilengkapi</b> hanya untuk kontrak baru itu (tidak diulang untuk yang lama). Hilang sendiri setelah dilengkapi.'],
 ['PIC ditugaskan','Admin: Kontrak → centang 3 kontrak → Terapkan PIC ke user kedua.','User kedua dapat satu notif <b>Anda jadi PIC 3 kontrak</b> (bukan 3 notif).'],
 ['Galat sinkron','Di salinan ganti judul kolom UPDATE SI (tambah "X"). Jalankan putaran. Kembalikan judulnya, jalankan putaran lagi.','Admin dapat notif <b>Update ditahan: Mansol</b> (KOLOM_BERUBAH) sekali saja walau putaran berulang. Setelah judul benar dan putaran berhasil, notif hilang sendiri.'],
 ['Pengingat Cek saja','(Bisa dicek nanti.) Ganti mode salinan ke Cek saja, tunggu sampai lewat tanggal "s.d." (2 hari).','Admin dapat notif <b>ganti sinkron otomatis ke Update?</b> sekali, dengan tombol <b>Ganti ke Update</b>. Mode tidak berubah sendiri.'],
 ['Jam aktif','Ganti jam aktif ke 06:00–21:00, lalu kembalikan ke 07:00–20:00. Matikan saklar, nyalakan lagi.','Tersimpan (Log <span class="mono">ATUR_OTOMATIS</span>). Saat mati: "berikutnya —" dan putaran pemicu tidak memproses apa pun. Cek/Update manual tetap bisa.'],
 ['Kecepatan putaran','Setelah beberapa putaran otomatis, lihat baris "terakhir" di kartu Sinkron otomatis.','Catat durasi putaran (detik) dan jumlah sheet dicek/di-update. Kirim angkanya ke Claude (belum pernah diukur di akun FF).'],
 ['Log','Sistem › Buka log audit bulan ini.','Ada <span class="mono">PUTUS_NOTIF</span>, <span class="mono">UBAH_TARGET</span> (otomatis / kolom filter), <span class="mono">ATUR_OTOMATIS</span>, <span class="mono">JALANKAN_OTOMATIS</span>. Kode rahasia tidak muncul di mana pun.'],
 ['v4.5.0: pasang','Halaman pasang ①: tempel 2 file, <span class="mono">setup()</span>, New version. Script penerima <b>tidak</b> diganti.','Log setup menulis migrasi ke <span class="mono">v8</span>, "N BAST: tanggal BAST Done diisi dari tanggal masuk tahap", dan "N kontrak: UPDATE SI dihitung ulang". Kiri bawah <b>Versi 4.5.0</b>.'],
 ['v4.5.0: BAST Done','Buka kontrak di tahap Sirkulir. Klik tahap <b>BAST Done</b>.','Jendela minta <b>Tanggal BAST Done</b> (bawaan hari ini, wajib) dan memberi tahu Update detil akan dikosongkan. Setelah Pindah: kartu BAST menulis "BAST Done tanggal …", kotak Update detil kosong, pratinjau UPDATE SI <span class="mono">BAST DONE tanggal dd/mm/yyyy</span>. Riwayat mencatat Update detil lama.'],
 ['v4.5.0: BAST Done + kendala','Pilih Kendala (mis. Kendala Sisi Customer), isi Update detil singkat. Lalu pilih Tidak ada kendala.','UPDATE SI: <span class="mono">Kendala Sisi Customer; BAST DONE tanggal dd/mm/yyyy; isi update</span>. Setelah kendala ditutup: <span class="mono">BAST DONE tanggal dd/mm/yyyy; isi update</span>. Update detil tidak dikosongkan saat memilih kendala.'],
 ['v4.5.0: serah terima AR','Klik tahap <b>BAST Takeout</b>. Coba Pindah tanpa nama, lalu isi tanggal & nama penerima di AR.','Tanpa nama ditolak ("Nama penerima di AR wajib"). Setelah diisi: kontrak CLOSE, UIC AR, kartu BAST "Serah terima AR tanggal … · penerima Nama", UPDATE SI <span class="mono">BAST serah terima AR tanggal dd/mm/yyyy oleh Nama</span>. Nama yang pernah dipakai muncul sebagai saran.'],
 ['v4.5.0: ke sheet unit','Jalankan Update (atau tunggu putaran otomatis bila mode Update).','Kolom UPDATE SI di salinan berisi teks baru dari F31–F33. Kontrak CLOSE lama yang sudah tertulis ditulis ulang <b>sekali</b> dengan rumus baru, lalu "CLOSE · tidak ditulis lagi".'],
 ['v4.5.0: ubah tanggal & nama','Di kartu BAST klik <b>Ubah</b>: ganti tanggal serah terima atau nama penerima. Lalu kosongkan nama penerima.','Tersimpan dan UPDATE SI ikut berubah. Saat nama dikosongkan: kontrak muncul di Perlu Perhatian kelompok <b>Nama penerima AR belum diisi</b> dengan tombol <b>Isi nama</b>.'],
 ['v4.5.0: pindah tahap mengosongkan Update detil','Isi Update detil, lalu pindah tahap (maju atau mundur dengan keterangan).','Kotak Update detil kosong setelah pindah; UPDATE SI hanya "Tahap" sampai diisi update baru. Riwayat: UPDATE_DETIL "→ (kosong) · dikosongkan: pindah tahap".'],
 ['v4.5.0: SO/MI apa adanya','Detail → Data kontrak → Ubah: isi SO/MI <span class="mono">123456, MI.9800</span> → Simpan. Buka Ubah lagi.','Tampil persis <span class="mono">123456, MI.9800</span> (tidak jadi "SO 123456" / "MI 9800"). Kontrak lama yang terlanjur "MI 9800": ketik ulang sesuai keinginan, tersimpan tanpa membuat nomor dobel.'],
 ['v4.5.0: tabel Kontrak','Buka menu Kontrak.','Kolom <b>UPDATE SI (di sheet)</b> tidak ada. Kontrak dengan kendala aktif menampilkan label kendala kecil di bawah tahap. UPDATE SI tetap terlihat di detail kontrak, tab Sheet unit, dan hasil Cek/Update.']
,
 ['v4.5.1: baris FF + baris unit lain','Pasang v4.5.1 (tempel 2 file, <span class="mono">setup()</span>, New version). Jalankan Cek saja dua kali pada salinan yang punya nomor kontrak di beberapa baris (sebagian FF, sebagian unit lain, mis. BILLCO/AR).','Kontrak yang masih punya baris milik FF <b>tidak</b> lagi dianggap pindah unit (tidak ada notif/alarm PINDAH_UIC untuknya). Nomor baru seperti itu masuk Antrian sekali dan tetap di Menunggu diproses; Cek kedua tidak lagi menulis "N nomor … ditutup otomatis" dan "N baru masuk Antrian" berulang-ulang.'],
 ['v4.5.1: Ikuti sheet','Pada notif pindah unit yang nilainya UIC nonaktif (mis. BILLCO), klik <b>Ikuti sheet…</b>.','Dropdown UIC berisi juga UIC nonaktif, ditandai "(nonaktif)", dan nilai dari sheet sudah terpilih. Nilai sheet yang belum ada di daftar UIC muncul sebagai "(dari sheet, belum ada di daftar UIC)".'],
 ['v4.6.0: pasang','Halaman pasang ①: tempel 2 file, <span class="mono">setup()</span>, New version. Script penerima <b>tidak</b> diganti.','Log setup: migrasi ke <span class="mono">v9</span>, "Jenis kendala Kontrak Perpanjangan ditambah", "N jenis kendala: UIC otomatis bawaan diisi". Kiri bawah <b>Versi 4.6.0</b>.'],
 ['v4.6.0: salin nomor','Kontrak → klik ikon salin di sebelah nomor kontrak, lalu tempel di mana saja.','Nomor tersalin persis; detail kontrak tidak terbuka.'],
 ['v4.6.0 (diubah v4.7.0): arsip dari tabel','Centang 1 kontrak CLOSE + 1 kontrak belum CLOSE → <b>Arsipkan…</b> → isi catatan (boleh kosong) → Arsipkan.','Alasan selalu <b>Selesai</b>. Kontrak CLOSE diarsipkan (filter Diarsipkan, nilai akhir ditulis sekali ke sheet). Kontrak belum CLOSE dilewati dengan pesan "1 kontrak belum CLOSE dilewati" + petunjuk kendala CANCEL (batal) dan Gabungkan (dobel).'],
 ['v4.6.0: UIC & Kendala di atas','Buka detail kontrak OPEN. Pindah tahap maju.','UIC (kiri) dan Kendala (kanan) berada di atas kotak Update detil. Jendela pindah tahap maju tidak lagi punya kolom keterangan (mundur tetap wajib keterangan).'],
 ['v4.6.0: kendala → UIC otomatis','Pengaturan › Kendala: cek kolom UIC otomatis. Lalu di kontrak dengan Segment terisi (mis. LBCS) pilih Kendala Revisi Kontrak, lalu Revisi Dokumen, lalu Tidak ada kendala. Di kontrak tanpa Segment pilih Kendala Sisi Customer.','Bawaan: Revisi Kontrak, Kendala Sisi Customer, AO_SID → COMM-[segment]; Revisi Dokumen, Return Customer → SO-FF; (v4.7.0: Kendala Lainnya tidak ada lagi.) UIC berubah COMM-LBCS → SO-FF → SO-FF, dengan toast "(otomatis)". Tanpa Segment: toast minta pilih UIC COMM-…; memilih COMM-GOS ikut mengisi Segment GOS.'],
 ['v4.6.0: Kontrak Perpanjangan','Pilih Kendala <b>Kontrak Perpanjangan</b> → konfirmasi. Jalankan Update. Lalu klik <b>Buka lagi</b>.','Jendela konfirmasi menyebut UIC SO-SLAM, Update detil "Butuh BAPL/BAPLA", diarsipkan. Setelah Update: sheet berisi UIC SO-SLAM dan UPDATE SI <span class="mono">Kontrak Perpanjangan; Butuh BAPL/BAPLA</span>; Update berikutnya "Diarsipkan · tidak ditulis lagi". Buka lagi: kontrak aktif, UIC SO-FF, Update detil kosong.'],
 ['v4.6.0: arsip Selesai ditulis sekali (K-000020)','Pada kontrak CLOSE yang sudah diarsipkan sebelum nilai akhirnya tertulis (mis. K-000020), jalankan Update.','Sheet menerima UIC AR + UPDATE SI serah terima sekali. Cek berikutnya: "Diarsipkan · tidak ditulis lagi". Lalu ubah UIC di sheet ke SO-FF dan Cek: notif "ditandai FF lagi" (langkah F16 kini bisa diuji).'],
 ['v4.6.0: nomor mirip','Di salinan sheet tambahkan baris FF dengan nomor kontrak terdaftar yang diketik beda (mis. titik dobel <span class="mono">LG..270</span> atau <span class="mono">//</span>). Jalankan Cek. Buka Antrian: klik <b>Samakan</b> pada satu, <b>Beda</b> pada yang lain.','Lonceng: "N nomor mirip perlu dikonfirmasi". Antrian punya kotak <b>Nomor mirip</b> (nomor di sheet ↔ kontrak yang mirip). Samakan → nomor dicatat sebagai nomor lama kontrak itu dan ikut di-update. Beda → pindah ke Menunggu diproses dan tidak ditanyakan lagi.'],
 ['v4.6.0: nilai ribuan','Buka detail kontrak → Ubah → ketik nilai kontrak. Buka tab Sheet unit.','Isian nilai otomatis bertitik ribuan saat mengetik (mis. 2.500.000) dan tersimpan sebagai angka. Kolom SKM di "Data kontrak dari sheet" tampil Rp 1.860.000.'],
 ['v4.6.0: daftar dari Antrian → notif PIC','Daftarkan satu nomor dari Antrian, lalu atur PIC-nya ke user kedua.','User kedua mendapat notif "Anda jadi PIC kontrak". Notif nomor baru di Antrian hilang setelah semua nomornya diproses.'],
 ['v4.6.1: tanda sedang proses','Klik tombol yang memanggil server: Daftarkan di Antrian, Salin ke SKM / Tidak perlu / Tetap FF di lonceng, Ikuti sheet, Simpan filter.','Tombol berputar "Memproses…" sampai selesai; klik berulang diabaikan; jendela baru tertutup setelah berhasil.'],
 ['v4.6.1: Kendala → UIC → Update detil','Buka detail kontrak OPEN. Pilih Kendala tanpa mengisi Update detil dulu.','Urutan: <b>1 · Kendala</b> (kiri), <b>2 · UIC</b> (kanan), <b>3 · Update detil</b> (bawah). Kendala bisa dipilih walau Update detil kosong; UIC terisi otomatis; kursor pindah ke kotak Update detil.'],
 ['v4.6.1: salin nomor di semua tempat','Cek ikon salin di Antrian (menunggu, mirip, sudah diproses), Perlu Perhatian, hasil Cek/Update, daftar sel ditulis.','Setiap nomor kontrak punya ikon salin; klik tidak membuka kontrak/baris.'],
 ['v4.6.1: arsipkan tidak muncul untuk yang sudah diarsipkan','Kontrak → filter Diarsipkan → centang kontrak.','Tombol <b>Arsipkan…</b> tidak tampil bila semua yang dicentang sudah diarsipkan.'],
 ['v4.6.1: nilai = jumlah baris FF','Jalankan Cek pada sheet yang punya kontrak dengan beberapa baris FF (mis. Bank Jateng 8 baris × 3.348.000).','Antrian / tab Sheet unit: Nilai Rp 26.784.000 "(jumlah 8 baris)". Baris milik unit lain tidak ikut dijumlah. Kontrak yang di SKM masih nilai 1 baris mendapat notif <b>Data kontrak di sheet berubah</b> sekali → Salin ke SKM.'],
 ['v4.6.1: UIC di sheet (Antrian)','Jalankan Cek, buka Antrian.','Kolom baru <b>UIC di sheet</b>: isi kolom UIC (mis. UIC TSAT 30/11) dan kolom penanda FF di baris itu. Nilai UIC yang bukan FF diberi tanda "bukan FF?" (mis. COMM-ENS yang terlewat dipindah pemilik sheet).'],
 ['v4.6.1: Riwayat langsung terbarui','Ubah UIC / kendala sebuah kontrak, lalu buka tab Riwayat.','Perubahan barusan langsung tampil (tidak menunggu 1 menit).'],
 ['v4.7.0: pasang','Halaman pasang ①: tempel 2 file, <span class="mono">setup()</span>, New version. Script penerima <b>tidak</b> diganti. Buka Pengaturan › Kendala.','Log setup: "Jenis kendala (v4.7.0): kode LAINNYA (\"Kontrak Perpanjangan\") → KONTRAK_PERPANJANGAN; Kontrak Perpanjangan: Update detil otomatis …; arsipkan otomatis; CANCEL: arsipkan otomatis …". Kiri bawah <b>Versi 4.7.0</b>. Tabel kendala: Revisi Kontrak, Revisi Dokumen, Return Customer, Kendala Sisi Customer, <b>Kontrak Perpanjangan</b> (kode KONTRAK_PERPANJANGAN, SO-SLAM, "Butuh BAPL/BAPLA", arsipkan), AO_SID NOK, CANCEL (COMM-[segment], arsipkan). Tidak ada baris LAINNYA.'],
 ['v4.7.0: CANCEL (kontrak batal)','Kontrak OPEN dengan Segment terisi → 1 · Kendala → <b>CANCEL</b>. Kosongkan keterangan → Ya, arsipkan. Lalu isi keterangan → Ya, arsipkan. Jalankan Update.','Jendela konfirmasi: UIC → COMM-[segment], kolom <b>Keterangan (wajib)</b>. Kosong ditolak. Setelah diisi: kontrak diarsipkan "karena kendala" (alasan "CANCEL — keterangan"), tetap ada di filter <b>Diarsipkan</b> dan pencarian. Sheet menerima UIC COMM-… dan UPDATE SI <span class="mono">CANCEL; keterangan</span> sekali, lalu "Diarsipkan · tidak ditulis lagi". Tombol <b>Buka lagi</b> (PIC boleh) → aktif lagi, UIC SO-FF.'],
 ['v4.7.0: dobel → Gabungkan','Buka detail kontrak dobel (belum CLOSE) → <b>Arsipkan</b>. Ketik nomor atau ID kontrak yang benar → Gabungkan.','Jendela: arsip manual hanya untuk CLOSE; petunjuk CANCEL; isian <b>Gabungkan ke kontrak lain</b> (daftar pilihan). Setelah Gabungkan: kontrak dobel diarsipkan "Dobel — Digabung ke … (K-…)"; nomornya jadi <b>nomor lama</b> kontrak tujuan (terlihat di detail tujuan & bisa dicari). Baris sheet dengan nomor dobel kini dikenali sebagai kontrak tujuan.'],
 ['v4.7.0: Ikuti sheet = pindah unit','Di salinan ganti kolom penanda FF satu kontrak OPEN ke unit lain (mis. BILLCO). Jalankan putaran. Di notif klik <b>Ikuti sheet…</b> → pilih UIC → isi keterangan → Ikuti sheet. Jalankan Update.','Kontrak diarsipkan <b>Pindah unit</b> ("Pindah unit ke BILLCO — keterangan"), tetap bisa dicari dan dilihat di filter Diarsipkan. Update menulis <b>sekali</b>: kolom UIC = BILLCO, UPDATE SI <b>dikosongkan</b> (kolom lain tidak disentuh). Isi sel itu sesudahnya tidak ditimpa lagi; tidak ada notif pindah unit lagi untuk kontrak itu.'],
 ['v4.7.0: Buka lagi kontrak pindah unit','Detail kontrak pindah unit → <b>Buka lagi</b> → isi keterangan (boleh kosong).','Kontrak aktif lagi, UIC SO-FF, Update detil kosong; Riwayat "dibuka lagi (arsip pindah unit): …". Bila barisnya di sheet sudah FF lagi, Update berikutnya menulis status FF.'],
 ['v4.7.0: cari nomor diabaikan','Abaikan satu nomor di Antrian. Lalu di Kontrak ketik nomor itu di kotak cari (min. 3 huruf); juga coba Ctrl+K.','Di bawah hasil muncul kotak <b>Di Antrian · diabaikan / bukan FF</b> (nomor, status, alasan, oleh siapa, sheet · tab · baris) dengan tombol <b>Kembalikan ke Antrian</b>. Ctrl+K: baris "Antrian · diabaikan". Kembalikan → nomor kembali di Menunggu diproses (Log <span class="mono">BUKA_ANTRIAN</span>).'],
 ['v4.7.0: kembalikan dari daftar Antrian','Antrian → kotak Sudah diproses → nomor berstatus DIABAIKAN / BUKAN FF.','Ada tombol <b>Kembalikan ke Antrian</b>. Nomor BUKAN FF yang barisnya masih milik unit lain ditutup lagi otomatis pada Cek berikutnya (wajar).'],
 ['v4.7.0: estimasi durasi Cek / Update','Google Sheet → klik <b>Cek</b> satu sheet. Sambil berjalan pindah ke menu Kontrak. Ulangi Cek sheet yang sama.','Di bawah tombol: "±N dtk lagi · selesai ±jam:menit". Di halaman lain muncul kotak kecil kanan bawah "Cek Mansol · ±N dtk lagi · lihat" (klik → kembali ke Google Sheet); hilang setelah selesai. Cek kedua memakai durasi Cek pertama (lebih tepat). Perkiraan disimpan di browser ini saja.'],
 ['v4.7.0: estimasi Update semua','Klik <b>Update semua</b> (atau Cek semua), lalu pindah halaman.','Baris judul: "· perkiraan ±N mnt lagi (selesai ±jam:menit)"; sheet yang antre menampilkan ±durasinya; catatan "Boleh pindah ke halaman lain…". Kotak kanan bawah "Update semua · 2/5 · ±N lagi". Jangan tutup/muat ulang tab SKM selama proses.'],
 ['v4.7.1: kendala masih dipakai','Pengaturan › Kendala. Lihat kolom <b>Dipakai kontrak</b>. Klik tanda kuning pada satu kendala. Lalu kembali, matikan saklar <b>Aktif</b> kendala yang masih dipakai.','Kolom berisi <b>● Masih dipakai · N ›</b> (kuning) atau <b>Tidak dipakai</b> (abu). Klik tanda kuning → menu Kontrak tersaring <b>Kendala aktif</b> = kendala itu (termasuk kontrak yang diarsipkan karena kendala). Mematikan Aktif → peringatan "masih dipakai N kontrak" + daftar kontrak (nomor, customer, PIC, sejak) dengan tombol Batal / Lihat di menu Kontrak / Tetap nonaktifkan. Kendala yang tidak dipakai langsung mati tanpa peringatan.'],
 ['v4.7.2: CANCEL tanpa Segment','Kontrak OPEN yang <b>Segment-nya kosong</b> → 1 · Kendala → CANCEL. Isi keterangan, jangan pilih UIC → Ya, arsipkan. Lalu pilih UIC (mis. COMM-GOS) → Ya, arsipkan. Jalankan Update. (Kontrak K-000002 yang sudah terlanjur CANCEL tanpa UIC: Kembalikan ke aktif dulu, lalu pilih CANCEL lagi.)','Jendela konfirmasi punya isian <b>UIC (wajib) · segment kontrak belum diisi</b>. Tanpa UIC ditolak ("Pilih UIC dulu"). Setelah dipilih: UIC COMM-GOS, Segment ikut terisi GOS, kontrak diarsipkan. Sheet menerima UIC COMM-GOS + UPDATE SI <span class="mono">CANCEL; keterangan</span> sekali. Kontrak yang Segment-nya terisi tetap otomatis COMM-[segment] tanpa isian UIC.'],
 ['v4.7.2: kontrak diarsipkan terkunci','Buka detail kontrak yang diarsipkan.','PIC tampil sebagai teks (bukan pilihan). Di kotak Update detil, Kendala dan UIC tampil sebagai label "Kendala: … · UIC: …" (bukan pilihan), dengan catatan "kembalikan ke aktif dulu". Tombol di atas: <b>Buka lagi</b> (karena kendala / pindah unit) atau <b>Kembalikan dari arsip</b> (Selesai / Dobel).'],
 ['v4.7.2: centang kontrak diarsipkan','Kontrak → filter Diarsipkan → centang 1–2 kontrak → <b>Kembalikan ke aktif (N)</b> → isi keterangan (boleh kosong) → Kembalikan.','Bilah atas hanya menampilkan <b>Kembalikan ke aktif (N)</b> dan Batal (tidak ada Pilih PIC / Pilih UIC). Kalau centang campur aktif + diarsipkan, PIC/UIC hanya diterapkan ke yang aktif. Setelah Kembalikan: kontrak aktif lagi; yang diarsipkan karena kendala / pindah unit → UIC SO-FF, kendala selesai, Update detil kosong.']
];
"""
s = s[:i] + langkah + s[j:]
rep("var KEY='skm-uji-f4a';", "var KEY='skm-uji-f4b';")
i = s.index("sec('secF4a'"); j = s.index('\n', i)
s = s[:i] + "sec('secF4b','F','Uji F4b: sinkron otomatis, notifikasi, tab Sheet unit · F30–F38: v4.5.0 (F4b.1) · F39–F40: v4.5.1 · F41–F50: v4.6.0 (F4b.2) · F51–F57: v4.6.1 · F58–F66: v4.7.0 · F67: v4.7.1 · F68–F70: v4.7.2','Pakai SALINAN sheet unit. \"Jalankan putaran sekarang\" = satu putaran sinkron otomatis tanpa menunggu 15 menit. Lonceng PIC dicek di akun kedua (Incognito).',F4);" + s[j:]
rep("[['E',F4]].forEach(", "[['F',F4]].forEach(")
i = s.index("var lines=['Laporan uji SKM F4a"); j = s.index("];", i) + 2
s = s[:i] + f"var lines=['Laporan uji SKM F4b v{VERSI}'];" + s[j:]
rep("[['E','F4a',F4]].forEach(", "[['F','F4b',F4]].forEach(")
open(R + 'install/uji-f4b.html', 'w', encoding='utf-8').write(s)
print('ok')

# 4 Des: langkah yang belum diuji, gagal, atau punya catatan dikumpulkan di paling bawah (halaman & laporan) supaya mudah dicari
s = open(R + 'install/uji-f4b.html', encoding='utf-8').read()
def rep2(a, b):
    global s
    assert s.count(a) == 1, a[:70]
    s = s.replace(a, b)
rep2(".opt{", ".divider{margin:22px 0 4px;padding-top:14px;border-top:2px dashed var(--line);display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}.divider h2{font-size:18px;margin:0}\n.opt{")
rep2("""sec('secF4b',""", """function perluCek(k){var e=st[k]||{};return e.v!=='OK'||!!(e.n&&e.n.trim());}
function kelompok(k){var e=st[k]||{};return e.v==='GAGAL'?1:(e.v==='OK'&&e.n&&e.n.trim())?2:e.v==='OK'?0:3;}
/** urutan tampil: yang sudah OK tanpa catatan di atas; GAGAL, ada catatan, belum diuji di bawah (dalam urutan nomor) */
function urut(){var sec=document.getElementById('secF4b'),steps=[].slice.call(sec.querySelectorAll('.step')),dv=document.getElementById('divCek');
  if(!dv){dv=document.createElement('div');dv.id='divCek';dv.className='divider';}
  steps.sort(function(a,b){var ka=kelompok(a.id.slice(3)),kb=kelompok(b.id.slice(3));if((ka>0)!==(kb>0))return ka>0?1:-1;if(ka!==kb)return ka-kb;return (+a.id.split('-')[2])-(+b.id.split('-')[2]);});
  var n=steps.filter(function(x){return kelompok(x.id.slice(3))>0;}).length;
  dv.innerHTML='<h2>Perlu dicek · '+n+' langkah</h2><span class="muted" style="font-size:13px">gagal → ada catatan → belum diuji. Klik <b>Urutkan ulang</b> setelah menandai.</span>';
  steps.forEach(function(x){if(kelompok(x.id.slice(3))>0&&!dv.parentNode)sec.appendChild(dv);sec.appendChild(x);});
  if(!n&&dv.parentNode)dv.remove(); else if(n&&!dv.parentNode)sec.appendChild(dv);
  if(n){var first=steps.filter(function(x){return kelompok(x.id.slice(3))>0;})[0];sec.insertBefore(dv,first);}
}
sec('secF4b',""")
rep2("""function report(){
  var lines=['Laporan uji SKM F4b""", """function report(){
  var ok=[],cek=[];
  [['F','F4b',F4]].forEach(function(x){x[2].forEach(function(s,i){var k=x[0]+'-'+(i+1),e=st[k]||{},l=x[0]+(i+1)+' '+s[0]+': '+(e.v||'belum')+(e.n?' — '+e.n:'');(kelompok(k)?cek:ok).push([kelompok(k),i,l]);});});
  cek.sort(function(a,b){return a[0]-b[0]||a[1]-b[1];});
  return ['Laporan uji SKM F4b v""" + VERSI + """','','[Sudah OK]'].concat(ok.map(function(x){return x[2];}),cek.length?['','[Perlu dicek: gagal / ada catatan / belum]']:[],cek.map(function(x){return x[2];})).join('\\n');
}
function reportLama(){
  var lines=['Laporan uji SKM F4b""")
rep2("""<button class="btn" id="copy">Salin laporan</button>""", """<button class="btn" id="copy">Salin laporan</button><button class="btn ghost" id="urutBtn">Urutkan ulang</button>""")
rep2("""paint();
</script>""", """document.getElementById('urutBtn').onclick=function(){urut();var d=document.getElementById('divCek');if(d)d.scrollIntoView({behavior:'smooth',block:'start'});};
paint();urut();
</script>""")
rep2("""  <p class="muted">Laporan berisi status setiap langkah dan catatan Anda.""", """  <p class="muted">Laporan: langkah yang sudah OK di atas; yang gagal, punya catatan, atau belum diuji dikumpulkan di bawah (sama dengan urutan di halaman).""")
open(R + 'install/uji-f4b.html', 'w', encoding='utf-8').write(s)
print('ok urut')
