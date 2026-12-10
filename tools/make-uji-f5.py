"""Panduan uji F5 (install/uji-f5.html), dibuat dari panduan uji F4b (sudah berisi urutan "perlu dicek di bawah").
Jalankan: python3 tools/make-uji-f4b.py && python3 tools/make-uji-f5.py"""
import os, subprocess
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
subprocess.run(['python3', R + 'tools/make-uji-f4b.py'], check=True, capture_output=True)
s = open(R + 'install/uji-f4b.html', encoding='utf-8').read()
VERSI = '4.9.1'
MOCK51 = 'https://claude.ai/artifact/2bEeMoYpZzfX4kUgPYupE3'
MOCK52 = 'https://claude.ai/artifact/DqmBLhDRXAcr3gGzaASqkP'
INSTALL = 'https://claude.ai/artifact/G4HZJn9f57z4YFPTBop5Ph'
MOCK = 'https://claude.ai/artifact/Pcf6KDsqHivshViYE4yL2v'
UJI_F4B = 'https://claude.ai/artifact/MYg2n3ohzxKdezhFBLi3kj'


def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a))
    s = s.replace(a, b)


rep('<title>Panduan Uji F4b</title>', '<title>Panduan Uji F5</title>')
i = s.index('<div class="eyebrow">Status Kontrak Manager'); j = s.index('</h1>', i) + 5
s = s[:i] + f'<div class="eyebrow">Status Kontrak Manager · F5 v{VERSI}</div><h1>Panduan uji F5</h1>' + s[j:]
i = s.index(' <div class="card"><h2>Persiapan</h2>')
j = s.index(' <section class="sec" id="secF4b"></section>')
s = s[:i] + f''' <div class="card"><h2>Persiapan</h2>
  <div class="prep">
   <div><b>Akun Gmail khusus FF</b>Project Status Kontrak Manager v4.7.2 (lulus F4b) dengan data kontrak sungguhan. F5 tidak menulis ke sheet unit kecuali saat menguji Pulihkan (G29–G30).</div>
   <div><b>Akun kedua (MASTER) &amp; VIEWER</b>Satu user MASTER dan, bila ada, satu VIEWER. Buka di jendela Incognito untuk G2, G22, G33.</div>
   <div><b>±60 menit</b>Pasang ±10 menit, uji ±50 menit. G28 dicek Senin pagi (backup Minggu 02.00). Centang tersimpan di browser ini.</div>
  </div>
  <div class="links">
   <a class="lk main" href="{INSTALL}" target="_blank" rel="noopener"><b>① Halaman pasang F5 →</b><span>Update project + tombol Salin Code.gs</span></a>
   <a class="lk" href="{MOCK}" target="_blank" rel="noopener"><b>Mockup F5 →</b><span>Pembanding tampilan (layar 1–6)</span></a>
   <a class="lk" href="{MOCK51}" target="_blank" rel="noopener"><b>Mockup F5.1 →</b><span>PIC pindah ke yang mengupdate (G38–G47)</span></a>
   <a class="lk" href="{MOCK52}" target="_blank" rel="noopener"><b>Mockup F5.2 →</b><span>Kontrak tanpa PIC disembunyikan (G48–G57)</span></a>
   <a class="lk" href="{UJI_F4B}" target="_blank" rel="noopener"><b>Panduan uji F4b →</b><span>Langkah lama, bila perlu mengulang</span></a>
  </div>
  <p class="muted" style="font-size:12.5px;margin-top:12px"><b>G38–G47 (v4.9.0)</b> butuh 2 akun MASTER ber-Alias PIC (mis. Edo &amp; Unggul; Unggul membuka di jendela Incognito), 1 VIEWER bila ada, dan beberapa kontrak milik Edo + 1 kontrak tanpa PIC. Kontrak yang PIC-nya berpindah saat uji bisa dikembalikan admin lewat dropdown PIC.</p>
  <p class="muted" style="font-size:12.5px;margin-top:12px"><b>G48–G57 (v4.9.1)</b> butuh: admin, 1 MASTER biasa tanpa izin Atur PIC (mis. Unggul, Incognito), 1 MASTER dengan Atur PIC (mis. Baim), VIEWER bila ada, dan minimal 2 kontrak tanpa PIC. Catat dulu nomor kontrak tanpa PIC (admin: Kontrak → chip <b>Tanpa PIC</b>).</p>
  <p class="muted" style="font-size:12.5px;margin-top:12px"><b>Script penerima tidak perlu diganti</b> (tetap v4). Catat lama proses (detik) di kolom catatan untuk G3, G17, G21, G25: kecepatan di akun FF belum pernah diukur.</p>
 </div>

''' + s[j:]
rep(' <section class="sec" id="secF4b"></section>', ' <section class="sec" id="secF5"></section>')
i = s.index('var F4=[')
j = s.index("var KEY='skm-uji-f4b';")
langkah = r"""var F4=[
 ['Pasang F5','Buka halaman pasang <b>①</b>, pilih <b>Update project yang sudah ada</b>, ikuti 6 langkahnya (termasuk cek Triggers).','Log setup: <span class="mono">Isi awal Config: BACKUP_HARI=MINGGU, BACKUP_JAM=2, BACKUP_SIMPAN=8</span>, <span class="mono">Pemicu harian dipasang</span>, <span class="mono">Selesai (aplikasi v4.8.0, skema v10)</span>. Triggers: <span class="mono">tugasHarian</span> (Day timer ±02.00) satu saja. Kiri bawah <b>Versi 4.8.0 · F5</b>.'],
 ['Menu Laporan','Lihat menu kiri di akun admin dan akun MASTER.','Ada menu <b>Laporan</b> (ikon batang) di bawah Antrian untuk ADMIN dan MASTER (juga VIEWER). Halaman berisi pilihan Tahunan / Triwulan / Bulanan / Pilih bulan, filter PIC / Segment / Populasi / Customer, tombol <b>Buat laporan</b>.'],
 ['Laporan tahunan','Pilih <b>Tahunan</b> tahun ini → <b>Buat laporan</b>.','Ada hitungan detik saat menunggu. Hasil: judul <b>Laporan Tahunan 2026</b>, "01/01/2026 – hari ini (periode berjalan)", 8 kotak angka (masuk, selesai, BAST Done, OPEN akhir periode, rata-rata lama, kendala, batal, keluar lainnya). <b>Catat lamanya (detik).</b>'],
 ['Angka masuk masuk akal','Bandingkan angka <b>Kontrak masuk</b> dengan perkiraan Anda. Klik daftar <b>Masuk</b> di bawah, buka 2 kontrak.','Jumlah baris daftar Masuk = angka kotak. Tanggal masuk kontrak yang dibuka ada di tahun ini. Bila angka jauh dari perkiraan, tulis di catatan (data import lama bisa mempengaruhi).'],
 ['Selesai = Sertim AR','Klik daftar <b>Selesai</b>. Buka 2 kontrak di daftar itu.','Setiap baris punya tanggal <b>Sertim AR</b> dan lama (hari). Kontrak yang dibuka: CLOSE, BAST-nya punya tanggal serah terima AR. Kontrak CLOSE yang dibatalkan (CANCEL) tidak ada di daftar Selesai.'],
 ['CLOSE tanpa Sertim AR','Lihat di bawah kotak angka.','Bila ada kontrak CLOSE tanpa tanggal Sertim AR: kotak kuning "<b>N kontrak CLOSE belum punya tanggal Sertim AR</b>, tidak dihitung selesai". Bila tidak muncul: tulis "tidak ada" di catatan (bukan gagal).'],
 ['Grafik','Arahkan kursor ke beberapa bulan. Buka <b>Lihat sebagai tabel</b>.','Batang hijau = Masuk, ungu = Selesai; kotak angka muncul saat kursor di atas bulan. Angka sumbu bilangan bulat. Total di tabel = angka Kontrak masuk dan Selesai di atas.'],
 ['Triwulan','Pilih <b>Triwulan</b> → Q4 → Buat laporan.','Judul "Laporan Triwulan Q4 2026 (Okt–Des)". Grafik per <b>minggu</b> (14 batang, label tanggal dd/mm).'],
 ['Bulanan','Pilih <b>Bulanan</b> → bulan lalu → Buat laporan.','Judul "Laporan Bulan November 2026", periode 1–30 Nov (bukan berjalan), grafik per minggu.'],
 ['Pilih bulan','Pilih <b>Pilih bulan</b>: Agu 2026 s.d. Nov 2026 → Buat. Lalu coba awal Nov 2026, akhir Agu 2026.','Rentang benar, grafik per bulan (4 batang). Urutan terbalik → pesan merah "Bulan awal harus sebelum bulan akhir".'],
 ['Filter PIC','Kembali ke Tahunan, pilih satu PIC → Buat laporan.','Semua angka mengecil; judul menyebut "PIC nama". Tabel Per PIC hanya berisi PIC itu. Pilih <b>(tanpa PIC)</b> → hanya kontrak tanpa PIC.'],
 ['Filter lain','Kosongkan PIC. Coba Segment, lalu Populasi, lalu Customer (satu per satu).','Angka berubah sesuai filter; judul menyebut filter yang dipakai. Pilihan di daftar filter berasal dari semua kontrak (termasuk arsip).'],
 ['Tahap & kendala','Lihat kartu <b>Rata-rata hari di tiap tahap</b> dan <b>Kendala per jenis</b>.','Tahap urut dari awal ke akhir; baris terakhir "BAST Done → BAST Sertim AR" (atau nama tahap penutup Anda). Kendala yang mengarsipkan (CANCEL, Kontrak Perpanjangan) bertanda "arsip". Angka masuk akal menurut Anda (tulis bila aneh).'],
 ['Per PIC & per kelompok','Lihat tabel <b>Per PIC</b>. Di kartu Per kelompok klik Segment / Populasi / Jenis customer / 10 customer teratas.','Baris Total = angka kotak di atas (Masuk, Selesai, OPEN akhir). 10 customer teratas diurut dari nilai selesai terbesar.'],
 ['Daftar → detail','Klik satu baris daftar Selesai. Bila ada baris berlabel <b>arsip 2025</b> (atau tahun lain), klik juga.','Detail kontrak terbuka di kanan. Kontrak dari arsip terbuka sebagai kontrak lama (hanya baca).'],
 ['Hasil disimpan 6 jam','Buat laporan yang sama sekali lagi. Lalu Sistem › Log audit, saring aksi LAPORAN.','Laporan kedua muncul cepat (± 1–2 detik). Log LAPORAN hanya tercatat sekali untuk laporan yang sama (yang kedua dari simpanan).'],
 ['Unduh xlsx laporan','Klik <b>Unduh xlsx</b>. Buka file di Excel.','File <span class="mono">SKM_Laporan_2026_Tahunan.xlsx</span>, 13 tab: Ringkasan, Per bulan, Per tahap, Kendala, Per PIC, Per segment, Per populasi, Per jenis customer, 10 customer teratas, Kontrak selesai, Kontrak masuk, OPEN akhir periode, Keluar dari FF. Kolom nilai (Rp) berupa angka (bisa dijumlah). Baris judul tebal &amp; dibekukan. <b>Catat lamanya.</b>'],
 ['Cetak / PDF','Klik <b>Cetak / PDF</b> → Simpan sebagai PDF.','Pratinjau cetak tanpa menu kiri, tanpa kotak pilihan periode, tanpa tombol; latar putih; judul + periode + tanggal dibuat di atas.'],
 ['Export kontrak: hasil filter','Menu Kontrak → saring OPEN + satu PIC → klik <b>Export xlsx</b> (kanan, di samping jumlah kontrak) → <b>Hasil filter sekarang</b> → Unduh.','Jendela menulis jumlah kontrak sama dengan tabel + ringkasan filter. File <span class="mono">SKM_Kontrak_yyyy-mm-dd_hhmm.xlsx</span>: tab Kontrak (jumlah baris = jumlah kontrak), BAST, SO-MI. Kolom ID, No. Kontrak, Customer, … Nilai (angka), Tahap, PIC, UIC, Update detil, UPDATE SI, tanggal BAST Done / Sertim AR, Lokasi data.'],
 ['Export semua aktif + tab lain','Export lagi: <b>Semua kontrak di database aktif</b>, centang <b>Kendala</b> dan <b>Riwayat tahap</b>.','File berisi semua kontrak aktif; tab Kendala (buka–selesai, lama hari) dan Riwayat tahap ada.'],
 ['Export termasuk arsip','Export: <b>Semua, termasuk arsip tahunan</b>.','Berhasil (bisa ±30–60 detik; <b>catat lamanya</b>). Kontrak dari arsip punya kolom Lokasi data <span class="mono">ARSIP_tahun</span>. Bila belum ada file arsip: sama dengan semua aktif.'],
 ['Export oleh MASTER / VIEWER','Di akun MASTER (dan VIEWER bila ada) coba Export xlsx di Kontrak dan Buat laporan.','Keduanya bisa. Log audit (admin): <span class="mono">EXPORT</span> dengan user masing-masing, jumlah kontrak, cakupan.'],
 ['Export Log','Sistem › Buka log audit → saring bulan ini (dan satu Aksi) → <b>Export xlsx</b>.','File <span class="mono">SKM_Log_2026-12.xlsx</span>; jumlah baris = jumlah entri sesuai filter (bisa lebih banyak dari yang tampil di layar). Password tidak ada di file.'],
 ['Kartu Backup','Buka <b>Sistem</b>.','Ada kartu <b>Backup database</b>: status "belum pernah", Berikutnya "Minggu dd/mm/yyyy ±02.00", Pemicu harian <b>terpasang</b>, Disimpan 8 salinan, jadwal (Hari/Jam/Simpan), daftar salinan kosong.'],
 ['Backup sekarang','Klik <b>Backup sekarang</b>. Lalu <b>Buka folder</b> dan <b>Buka</b> salinan.','Toast "Backup selesai: SKM_DB_…_manual"; status <b>● OK</b>; baris Manual oleh Anda, jumlah kontrak. Di Drive akun FF ada folder <span class="mono">SKM_Backup</span> berisi salinan; salinan terbuka dan isinya sama (tab Kontrak, Users, …). Log: <span class="mono">BACKUP</span>. <b>Catat lamanya.</b>'],
 ['Ubah jadwal','Ganti Hari Sabtu, Jam 03.00–04.00 → Simpan jadwal. Cek Triggers di editor. Lalu kembalikan Minggu 02.00, 8 salinan.','Toast "Jadwal backup disimpan"; Berikutnya berubah ke Sabtu ±03.00; Triggers: tugasHarian pindah ke jam 3 (tetap satu). Log <span class="mono">UBAH_CONFIG</span>. Setelah dikembalikan: Minggu ±02.00.'],
 ['Batas salinan','Set Simpan = 3 → Simpan jadwal. Klik Backup sekarang 3 kali. Lalu kembalikan ke 8.','Daftar tidak pernah lebih dari 3; salinan paling lama hilang dari daftar dan ada di <b>Sampah</b> Drive. Isi angka 2 atau 31 → ditolak "3–30".'],
 ['Backup otomatis (Senin)','Senin pagi buka Sistem.','Ada baris <b>Otomatis</b> (oleh pemicu) Minggu ±02.00; status OK. Bila tidak ada: cek Executions di editor (tugasHarian) dan kirim screenshot.'],
 ['Pulihkan (uji aman)','Ubah <b>Update detil</b> satu kontrak (tulis "UJI PULIH"). Sistem › salinan sebelum perubahan → <b>Pulihkan…</b>. Klik Pulihkan tanpa mengetik, lalu ketik <span class="mono">PULIHKAN</span> → Pulihkan.','Tanpa ketik: pesan merah. Setelah ketik: layar masuk dengan pesan "Database dipulihkan dari …". Akun lain (Incognito) juga harus masuk lagi. Setelah masuk: Update detil "UJI PULIH" <b>hilang</b>. Daftar salinan punya baris <b>Sebelum pulih</b>; Drive: file lama berganti nama <span class="mono">SKM_DB_…_sebelum_pulih</span>.'],
 ['Pulihkan balik','Pada baris <b>Sebelum pulih</b> klik Pulihkan… → PULIHKAN. Masuk lagi. Lalu Google Sheet → <b>Cek saja</b> semua sheet.','"UJI PULIH" kembali. Log: dua <span class="mono">PULIHKAN_BACKUP</span>. Cek saja tidak menunjukkan perubahan aneh (bila ada, kirim screenshot). Hapus teks "UJI PULIH".'],
 ['Laporan tahunan otomatis','Di editor Apps Script pilih fungsi <span class="mono">buatLaporanTahunan</span> → Run (membuat laporan 2025).','Drive: folder <span class="mono">SKM_Laporan</span> berisi Google Sheet <span class="mono">SKM_Laporan_2025_Tahunan</span> (tab sama dengan G17). Lonceng admin: <b>Laporan tahunan 2025 siap</b> dengan tombol <b>Buka file di Drive</b>; klik notif → halaman Laporan Tahunan 2025. Sistem › kartu Backup mencantumkan laporan itu. Tiap 1 Januari ini berjalan sendiri.'],
 ['Ctrl+K','Tekan Ctrl+K, ketik "laporan", lalu "export", lalu "backup".','Muncul perintah <b>Laporan pengurusan kontrak</b>, <b>Export kontrak ke Excel</b> (membuka jendela export), dan (admin) <b>Backup database sekarang</b>.'],
 ['Izin','Di akun MASTER: cek menu Sistem dan Log. Di VIEWER: Kontrak (tanpa tombol ubah) + Export.','MASTER/VIEWER tidak melihat Sistem/Backup/Log; Export &amp; Laporan bisa. Admin saja yang bisa Backup &amp; Pulihkan.'],
 ['Ponsel','Buka Laporan di HP, buat laporan tahunan.','Tidak ada geser ke samping di halaman; grafik boleh digeser di dalam kartunya; tabel bisa digeser; tombol Unduh xlsx bisa ditekan.'],
 ['1 Januari (nanti)','Tanggal 1–2 Januari 2027 buka lonceng dan Drive.','Notif <b>Laporan tahunan 2026 siap</b>, file di SKM_Laporan, dan salinan <span class="mono">SKM_LOG_2026</span> di SKM_Backup/Tahunan. (Tandai belum sampai tanggalnya.)'],
 ['v4.8.1: kartu laporan','Pasang v4.8.1 (halaman pasang ①: tempel Code.gs, <span class="mono">setup()</span>, New version). Buka Laporan → Tahunan → Buat laporan.','Kiri bawah <b>Versi 4.8.1</b>. Ada <b>7 kartu</b>, urut: Kontrak terdaftar · Kontrak OPEN · BAST Done · Kontrak CLOSE · Kontrak CANCEL · Rata-rata pengurusan BAST · Nilai kontrak CLOSE. Kartu "Kendala dibuka/selesai" dan "Keluar lainnya" tidak ada lagi (angkanya tetap di tabel Kendala dan daftar Keluar dari FF). Angka CANCEL = jumlah baris CANCEL di daftar <b>Keluar dari FF</b>.'],
 ['v4.8.1: urutan kendala','Lihat kartu <b>Kendala per jenis</b>, bandingkan dengan Pengaturan › Kendala. Lalu ubah urutan satu kendala di Pengaturan, buat laporan lagi.','Urutan baris sama dengan urutan di Pengaturan (Revisi Kontrak, Revisi Dokumen, Return Customer, Kendala Sisi Customer, AO_SID NOK, CANCEL, Kontrak Perpanjangan), bukan dari yang terbanyak. Setelah urutan diubah, laporan ikut berubah. Tab Kendala di xlsx juga.'],
 ['v4.9.0: pasang','Pasang v4.9.0 (halaman pasang ①: tempel Code.gs, <span class="mono">setup()</span>, New version).','Log setup <span class="mono">Selesai (aplikasi v4.9.0, skema v10)</span>, tanpa migrasi baru. Kiri bawah <b>Versi 4.9.0 · F5</b>.'],
 ['v4.9.0: izin Atur PIC','Admin: Users → ubah satu MASTER (mis. Baim) → bagian Izin tambahan.','Ada pilihan <b>Atur PIC</b> (<span class="mono">pic.atur</span>). Centang → Simpan → di daftar user muncul <span class="mono">+ Atur PIC</span> di bawah role. Log: perubahan izin tambahan tercatat.'],
 ['v4.9.0: ambil alih dari detail','Login sebagai <b>Unggul</b> (MASTER, Incognito). Buka satu kontrak milik <b>Edo</b>. Ketik di <b>Update detil</b> → Simpan.','Tidak ada tulisan "milik Edo" (T1). Pesan bawah: "Update detil disimpan · <b>PIC kontrak ini sekarang Anda</b>." Tanpa tombol Kembalikan (T2). PIC di detail jadi <b>Unggul</b>. Di daftar kontrak, filter PIC Edo tidak lagi memuat kontrak ini.'],
 ['v4.9.0: riwayat &amp; log','Kontrak yang sama → tab <b>Riwayat</b> → Log perubahan. Admin: Sistem › Log audit, saring aksi <span class="mono">PIC_OTOMATIS</span>.','Ada baris <span class="mono">PIC_OTOMATIS</span> · PIC Edo → Unggul · "otomatis: Unggul mengubah kontrak". Baris Update detil-nya <b>tidak</b> diberi catatan "bantu". Edo <b>tidak</b> mendapat notifikasi apa pun.'],
 ['v4.9.0: perubahan lain dari detail','Sebagai Unggul, di kontrak lain milik Edo: pindah tahap (atau pilih kendala / ganti UIC / Ubah data / tambah SO/MI / ubah BAST). Ulangi satu jenis lain di kontrak Edo yang lain lagi.','Setiap kali: PIC jadi Unggul, pesan menyebut "PIC kontrak ini sekarang Anda". Pindah tahap tidak lagi menulis "(dicatat bantu)". Perubahan kedua oleh Unggul di kontrak yang sama tidak membuat baris PIC_OTOMATIS baru.'],
 ['v4.9.0: yang tidak memindah PIC','Sebagai Unggul pada kontrak milik Edo, coba yang ada: (a) Perlu Perhatian → Salin dari sheet / isi penerima AR / Lengkapi; (b) tombol di lonceng notif; (c) centang beberapa kontrak → Terapkan UIC; (d) Antrian → jadikan nomor lama; (e) Gabungkan dobel.','PIC tetap <b>Edo</b> di semua kasus. Yang tidak bisa dicoba (tidak ada contoh) tulis "tidak ada" di catatan, bukan gagal.'],
 ['v4.9.0: ADMIN tidak memindah','Login admin. Buka kontrak milik Edo, ubah Update detil.','PIC tetap <b>Edo</b>. Log dicatat "bantu (PIC Edo)" seperti sebelumnya. Admin tetap bisa mengganti PIC lewat dropdown PIC / centang Terapkan PIC.'],
 ['v4.9.0: kontrak tanpa PIC','(1) Unggul (tanpa Atur PIC) mengubah Update detil kontrak <b>tanpa PIC</b>. (2) Baim (punya Atur PIC) mengubah kontrak tanpa PIC lain. (3) Baim mengubah kontrak milik Edo.','(1) PIC tetap kosong (T3). (2) PIC jadi <b>Baim</b>. (3) PIC pindah ke Baim. Baim juga bisa memilih PIC di dropdown detail dan memakai <b>Terapkan PIC</b> lewat centang; Unggul tidak.'],
 ['v4.9.0: arsip untuk semua','Sebagai Unggul: Kontrak → tombol <b>Diarsipkan</b>. Buka satu kontrak arsip Selesai (CLOSE) → <b>Kembalikan dari arsip</b>.','Filter Diarsipkan ada untuk MASTER (dulu hanya ADMIN). Kontrak kembali aktif, PIC jadi Unggul (T4). Tombol <b>Arsipkan</b> tetap tidak ada untuk MASTER.'],
 ['v4.9.0: VIEWER','Login VIEWER (bila ada). Kontrak → Diarsipkan, buka satu kontrak aktif dan satu kontrak arsip.','Filter Diarsipkan terlihat. Tidak ada tombol Kembalikan; dropdown PIC/UIC/kendala dan Update detil tidak bisa diubah. Bila tidak ada akun VIEWER, tulis "tidak ada".'],
 ['v4.9.1: pasang','Pasang v4.9.1 (halaman pasang ①: tempel Code.gs, <span class="mono">setup()</span>, New version).','Log setup: <span class="mono">Isi awal Config: RATA_MULAI=2027-01-01</span> lalu <span class="mono">Selesai (aplikasi v4.9.1, skema v11)</span>. Kiri bawah <b>Versi 4.9.1 · F5</b>.'],
 ['v4.9.1: daftar MASTER biasa','Login <b>Unggul</b> (MASTER tanpa Atur PIC). Buka Kontrak. Cari nomor kontrak tanpa PIC yang dicatat tadi (kotak cari &amp; Ctrl+K).','Kontrak tanpa PIC <b>tidak ada</b>. Tidak ada chip <b>Tanpa PIC</b>; filter PIC tidak punya pilihan <b>(Tanpa PIC)</b>. Kontrak ber-PIC milik siapa pun (bukan hanya Unggul) tetap terlihat.'],
 ['v4.9.1: Beranda &amp; Perlu Perhatian','Masih sebagai Unggul: lihat Beranda, lalu Perlu Perhatian, lalu lonceng notif.','Angka Beranda = jumlah kontrak ber-PIC (lebih kecil dari angka di akun admin sebanyak kontrak tanpa PIC). Tidak ada kartu/kelompok <b>Kontrak tanpa PIC</b>. Tidak ada kontrak tanpa PIC di daftar mana pun.'],
 ['v4.9.1: tempat lain','Masih sebagai Unggul: Arsip (filter Diarsipkan, cari), Antrian, halaman Google Sheet, Kontrak → <b>Export xlsx</b>.','Kontrak tanpa PIC tidak muncul di semua tempat itu. File export hanya berisi kontrak yang terlihat. Bila tidak ada contoh (mis. arsip tanpa PIC), tulis "tidak ada".'],
 ['v4.9.1: PIC ditunjuk → muncul','Admin: buka satu kontrak tanpa PIC → pilih PIC (siapa saja, mis. Edo). Di jendela Unggul tunggu ±30 detik (atau muat ulang).','Kontrak itu <b>muncul</b> di daftar Unggul dan bisa dibuka/diubah. (Bila Unggul mengubahnya dari detail, PIC pindah ke Unggul seperti G40.)'],
 ['v4.9.1: PIC dikosongkan → hilang','Unggul membuka detail kontrak dari G52 dan membiarkannya terbuka. Admin mengosongkan PIC kontrak itu. Tunggu ±30 detik di jendela Unggul.','Panel detail Unggul <b>tertutup sendiri</b>, pesan bawah: "Kontrak … tidak lagi ber-PIC, jadi tidak ditampilkan lagi." Kontrak hilang dari daftar. Admin lalu mengisi PIC-nya lagi.'],
 ['v4.9.1: Atur PIC &amp; ADMIN tetap melihat','Login <b>Baim</b> (punya Atur PIC), lalu admin. Kontrak → chip <b>Tanpa PIC</b>.','Keduanya melihat semua kontrak tanpa PIC + catatan "N kontrak belum ber-PIC … Terapkan PIC". Baim bisa memilih PIC; kontrak lalu terlihat untuk semua.'],
 ['v4.9.1: daftar kontrak baru','Sebagai Unggul (punya Alias PIC): <b>+ Kontrak</b> → isi nomor &amp; judul, PIC dibiarkan → Simpan.','Kontrak baru PIC-nya <b>Unggul</b> dan langsung terlihat. (MASTER tanpa Alias PIC: kontrak baru tanpa PIC → langsung tersembunyi darinya; beri tahu admin.)'],
 ['v4.9.1: Laporan','Unggul: Laporan → Tahunan 2026 → Buat laporan. Bandingkan angka dengan admin. Di daftar kontrak laporan, klik baris yang PIC-nya kosong.','Angka Unggul = angka admin (semua kontrak dihitung). Baris tanpa PIC tampil tapi <b>tidak bisa diklik</b> (bagi admin/Baim bisa).'],
 ['v4.9.1: rata-rata mulai 2027','Laporan Tahunan 2026 (admin). Lihat kotak rata-rata pengurusan BAST, tabel Per tahap, Kendala. Lalu Sistem › Config: ubah <span class="mono">RATA_MULAI</span> ke <span class="mono">2026-01-01</span> → Simpan → buat laporan lagi. Kembalikan ke <span class="mono">2027-01-01</span>.','Dengan 2027-01-01: rata-rata tertulis <b>—</b> dengan keterangan "dihitung mulai 01/01/2027"; Per tahap menulis belum dihitung. Dengan 2026-01-01: angka rata-rata muncul. Isi tanggal salah (mis. 2026-13-01) ditolak.']
];
"""
s = s[:i] + langkah + s[j:]
rep("var KEY='skm-uji-f4b';", "var KEY='skm-uji-f5';")
i = s.index("sec('secF4b'"); j = s.index('\n', i)
s = s[:i] + "sec('secF5','G','Uji F5: laporan pengurusan kontrak, export xlsx, backup & pulihkan, laporan tahunan otomatis (v4.8.0) · G36–G37: v4.8.1 · G38–G47: v4.9.0 (PIC pindah ke yang mengupdate) · G48–G57: v4.9.1 (kontrak tanpa PIC disembunyikan)','Pakai data sungguhan. G29–G30 mengganti database sementara lalu mengembalikannya: lakukan di luar jam sibuk.',F4);" + s[j:]
rep("document.getElementById('secF4b')", "document.getElementById('secF5')")
rep("[['F',F4]].forEach(", "[['G',F4]].forEach(")
rep("[['F','F4b',F4]].forEach(", "[['G','F5',F4]].forEach(", 2)
rep("Laporan uji SKM F4b v4.7.2", "Laporan uji SKM F5 v" + VERSI, 2)
open(R + 'install/uji-f5.html', 'w', encoding='utf-8').write(s)
print('ok')
