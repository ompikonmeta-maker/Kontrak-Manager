# SPEC — Status Kontrak Manager

Versi 1.77 · 31 Des 2026 · Pemilik: omPik (Unit Fulfillment)
Referensi konsep: BAA.flow (BAA Generator). Mockup UI yang disetujui: `mockup/mockup.html` (desain "Orbit").

**v5.22.1** (31 Des, patch, laporan pengguna: "kenapa ada bahasa robot seperti ini di atas?") · **Tidak ada lagi kotak `confirm()` bawaan Chrome** (Chrome selalu menulis "An embedded page at n-….googleusercontent.com says" di atasnya, tidak bisa dimatikan). Pengganti: `tanya(judul, teks, ya, tidak)` → Promise (app.js), dipakai di form kontrak, `modal()` berisi isian, Tahap & aturan, dan Keluar. Tombol aman jadi fokus awal, Esc / klik di luar = tidak. `modal()` menerima fungsi `tutup` sebagai argumen ke-4. `#kform-root~.scrim` z-index 62: jendela di depan form kontrak (dulu pesan gagal pun tertutup form). Yang tetap milik browser: peringatan saat tab ditutup / dimuat ulang (`beforeunload`). Skema tetap 18, script penerima tetap v4.

**v5.22.0** (31 Des, minor; mockup rev 4 https://claude.ai/artifact/DboECBWZuSvjVBXt8Pipqk, salinan `mockup/ganti-kontrak-rev4.html`; Q1, Q2, Q4, Q7 = ya; tanpa penanganan khusus EX dan tanpa menu baru) · **Ganti kontrak**. **Skema 18**: Kontrak + `PenggantiID` (di kontrak awal, KontrakID penggantinya; terisi hanya selama kontrak awal diarsipkan).
- Form Ubah kontrak: "No. kontrak baru" + dua centang (satu aktif): **Ganti kontrak** (kontrak awal cancel, diganti kontrak lain) dan **Adendum kontrak** (seperti v5.10.0). Tampil hanya untuk ADMIN dan PIC kontrak itu.
- Aksi `ganti.atur {kid, no}` (`gantiKontrak_`, 65_Terkait.js). Semua syarat dicek sebelum menulis: kontrak awal aktif, belum Closed, bukan nomor kelompok, tidak ikut kelompok / preceding; nomor tujuan bukan nomor sendiri, tidak diarsipkan, bukan nomor kelompok. Nomor baru → kontrak dibuat (judul, tahun, nilai, customer, segment, lokasi, PIC, SO/MI disalin; UIC SO-FF; BAST tahap awal). Nomor sudah ada (boleh sudah Closed) → hanya dikaitkan. Kontrak awal: kendala CANCEL dan arsip (tanpa BAST atau CANCEL nonaktif → arsip jenis Batal), Update detil "diganti dengan kontrak …". Kontrak lain yang ikut kontrak awal sebagai preceding pindah ke pengganti.
- Sheet unit (`indeksSync_`): baris nomor awal memakai BAST, tahap, kendala, UIC, PIC kontrak pengganti yang terakhir (rantai pengganti, adendum pengganti, dan pengganti yang digabung ikut diikuti). UPDATE SI = `SKD.siNomor`: "Kontrak pengganti [no] tahap/kendala …"; adendum: "Kontrak adendum [no] tahap/kendala …" (mengganti "BAST diproses berdasarkan nomor kontrak addendum …"). Pengganti yang ikut BAKD / preceding: "Kontrak pengganti [no], BAST Preceding …". Baris yang memakai nomor barunya = kontrak biasa. Pengganti pindah ke arsip tahunan → baris tidak ditulis lagi, nilai terakhir tetap. Notif baris nomor awal masuk ke kontrak pengganti; DATA_BERUBAH tidak dibuat.
- Antrean: `antrian.alias` + `jenis` '' | GANTI | ADENDUM. Nomor yang dicatat lewat form ikut keluar dari Antrean (`antrianKeluar_`).
- Dibuka lagi (`kontrak.unarsip`) → `PenggantiID` dikosongkan, Log LEPAS_GANTI. Log GANTI_KONTRAK dicatat di kedua kontrak.
- Laporan: kontrak awal = cancel (aturan lama), pengganti = kontrak biasa. Script penerima tetap v4.

**v5.21.3** (31 Des, patch, laporan pengguna: preceding sudah Closed, kontrak EX-nya masih tertulis Open) · **Label kontrak yang ikut induk = status induknya**. Data (`Kontrak.StatusKontrak`) sudah benar sejak v5.10.0; label di layar dihitung ulang dari BAST milik kontrak itu sendiri yang berhenti. Sekarang `KD.statusKontrak` memakai status tersimpan bila `IndukID` terisi; umur (`agingInfo`, `agingKontrak`) memakai BAST induk (`bastUmur`); `hitungBast` dan `bastLewat` = 0 untuk pengikut (angka "lewat batas" Beranda dan Tim per PIC, label parsial). Pemeriksaan pagi tidak menagih umur BAST dan kendala milik pengikut (sudah diwakili induk, sama dengan halaman Perlu Perhatian). Skema tetap 17, script penerima tidak berubah.

**v5.21.2** (31 Des, patch; pengguna: "tetap di last update aja, tidak perlu ada kolom baru update PIC") · **Terakhir diubah tidak lagi tertutup pembagian PIC**. **Skema 17**: Kontrak + `UbahAkhir` = "akun~waktu~apa", ditulis `KD.jalankan` bila `KD.apaUbah(log)` tidak kosong. Tidak dihitung: ATUR_PIC (satu, massal, lewat form), verifikasi, isian otomatis yang ikut. Dihitung: data kontrak, tahap, BAST, SO/MI, kendala, UIC, arsip, adendum, masuk/keluar kelompok, siapa pun pengubahnya (termasuk ADMIN; PIC tidak berubah jadi ADMIN, `picAmbil`). Tampil lewat `KD.ubahAkhir(k, induk)`: kosong → waktu dan nama pembuat kontrak ("dibuat …"); kontrak terkait ikut perubahan induknya. Tooltip menulis apa yang diubah. PIC yang diatur manual mengosongkan `PicPindah`. `UpdatedAt`/`UpdatedBy` tetap seperti dulu (sinkron, konflik, Laporan). Migrasi `F5212_DATA`: hanya kontrak yang UpdatedAt-nya dari ATUR_PIC yang dicari lagi di Log (paling lama 12 bulan / 150 detik), lainnya disalin dari UpdatedAt. Mockup `update-pic-rev1/rev2` (kolom Update PIC, rekap) **ditolak**. Script penerima v4 dan Export tidak berubah.

**v5.21.1** (31 Des, patch, masukan saat uji) · **Kontrak: kolom Terakhir diubah** (`Kontrak.UpdatedAt` + nama dari `UpdatedBy`; `wkt()`), bisa diurutkan (klik pertama terbaru dulu), di kartu HP jadi baris "Diubah … · nama". Naik pada setiap perubahan kontrak, BAST, order, atau kendala di SKM; perubahan di sheet unit tidak. Lebar kotak tabel: ≤ 1240 kolom Kontrak mengalah, ≤ 1160 jarak dirapatkan, ≤ 1040 kolom ini disembunyikan, ≤ 960 UIC, ≤ 780 kartu. Kolom paling kanan, sesudah Status. **Skema 16**: Kontrak + `PicPindah` ("PIC lama → PIC baru"), diisi hanya oleh perpindahan PIC otomatis (`KD.jalankan`, `data.ambil`), disalin ke pengikut BAKD/Eksepsi (`turunanIkut`). Ditampilkan hanya bila PIC sekarang masih hasil perpindahan itu (`KD.picPindah`), jadi PIC yang diatur manual sesudahnya menyembunyikannya. Pengubah terakhir bukan PIC baru → nama pengubah dan "PIC lama → baru" ditulis dua baris. Migrasi `F5211_DATA` mengisi dari Log 3 bulan terakhir tanpa mengubah UpdatedAt/Version. Script penerima v4 dan Export tidak berubah.

**v5.21.0** (30 Des; mockup `mockup/bagian-b-rev1.html` rev 1, "semua setuju kecuali Q5. build") · **Bagian B: backup harian, warna tombol, kata**. Skema 15. (B2) Backup otomatis setiap hari (jam di `BACKUP_JAM`, `BACKUP_HARI` dihapus), simpan `BACKUP_SIMPAN` = 14; `backup.sebelumUpload` (izin kontrak.import) sebelum Upload Excel dan Import, jenis SEBELUM_UPLOAD, jatah sendiri 5; gagal → tidak ada yang dikirim, ditawari ulang. Migrasi `migrasiF521_`. (B4) `.btn.pri` hijau tua / mint; `.danger` merah muda = langkah awal; `.bhy` merah penuh = tombol konfirmasi terakhir; `.polos` = tombol yang hanya menutup; di bar hijau tua tombol utama putih. (Q4) "Cek dulu", "Tulis ke sheet", "Cek semua dulu", "Tulis ke semua sheet"; mode otomatis: Tulis ke sheet / Cek saja / Mati; nilai UPDATE/CEK/MATI tetap. Ringkasan `PesanTerakhir` di server tetap, dijadikan kalimat oleh `pesanGs`. (B6) Layar: Open, Closed, Antrean. Nilai database, kunci halaman, kolom Status Excel, isi Excel Laporan, dan tulisan ke sheet unit tetap CLOSE/OPEN. Sembilan kalimat baru; ⓘ PIC mengikuti `KD.picAmbil` (`infoPic`): ADMIN tidak otomatis jadi PIC, dan 8 detik hanya untuk ganti PIC. Q5 (Pelanggan/Pengguna/Unduh) ditolak: customer, user, Export tetap.

**v5.20.2** (patch, 30 Des; laporan pengguna dengan gambar) · Lapisan `.ktools` di laptop 25 → 10, di bawah kepala halaman (20). Dulu kotak cari dan tombol menimpa judul saat digulir, sejak 1,4 detik setelah halaman dibuka (selama animasi masuk halaman belum tampak).

**v5.20.1** (patch, 30 Des; `SKM-analisa-UI-UX.md` Bagian A, "gas dengan build A") · **Perbaikan Bagian A**. (A1) Bar aksi Kontrak (`.bulk.kbk`) sesudah tabel dan menempel di bawah layar; gambar ulang daftar tidak memutar animasi masuk halaman. (A2) Kartu angka Beranda = tombol; kaki daftar menulis jumlah BAST / kendala / rupiah yang sama; nilai kelompok dijumlahkan sekali (`nilaiSekali`). (A3) Saringan `bln` (Sertim AR per bulan) untuk batang Takeout dan Close bulan ini. (A4) Sheet unit jadi kartu bila kotaknya ≤ 1060 px. (A5) Semua alarm disimpan (`alarmSingkat_`, 60.000 huruf dibagi jumlah sheet; yang tidak muat = butir `SISA`), `nAlarm` dari server dipakai di semua tempat. (A6) Close bulan ini memakai aturan Laporan (`bulanTakeout`: anggota Eksepsi ikut Sertim induknya; tanpa Sertim atau kontrak yang tidak dihitung → tidak masuk); BAST OPEN tanpa sisa BAST pengikut kelompok (`bastJalan`); Kontrak › CLOSE menyebut yang tidak dihitung Laporan. (A7) Sepuluh perbaikan tampilan. Tanpa perubahan skema, script penerima, piknik, atau appsscript.json.

**Keputusan Bagian B** (30 Des): B1 UIC ditulis ke Target Penyelesaian Delivery = benar; B2 backup harian, 14 salinan, dan otomatis sebelum Upload Excel = dibuat v5.21.0; B3 batas hari per tahap = tidak perlu; B4 tombol utama hijau tua, merah hanya tindakan berisiko = dibuat v5.21.0; B5 menu 10 → 7 = paling akhir, lewat mockup; B6 "Takeout" tetap, "CLOSE" → "Closed", "Antrian" → "Antrean" = dibuat v5.21.0; B7 izin MASTER = tetap seperti sekarang.

**v5.20.0** (30 Des; mockup `mockup/ubah-target-rev1.html` disetujui "setuju q1 q2 build") · **Ubah target satu halaman**. Tambah target tetap 5 langkah. (1) Koneksi dites sendiri saat dibuka; empat bagian Koneksi / Tab / Kolom / Baris & nilai, satu terbuka; kode rahasia "Tersimpan", Lihat kode (tercatat), Ganti kode (dites dulu, gagal = kode lama tetap). Daftar perubahan dihitung dari pengaturan tersimpan; hanya nama berubah → simpan tanpa cek sheet. (2) **Cek sebelum simpan**: `target.cek {id, konfig}` memakai URL, kode, tab, kolom baru; hasilnya sama dengan sesudah disimpan, dan tidak lagi dicatat sebagai Cek (status & riwayat sheet tidak berubah). (3) Kolom/tab tujuan diganti dan sudah berisi teks lain: **Biarkan** (bawaan; sel jadi DIUBAH_LUAR, ditulis lagi saat status di SKM berubah) atau **Timpa**. Tab bulanan yang berganti sendiri tetap seperti dulu (titik awal). (4) **Kosongkan tulisan SKM di kolom lama** (bawaan tidak): hanya sel yang masih sama persis dengan jejak SKM, sekali, pada Update penuh berikutnya, tercatat di Riwayat tulis sebagai "kolom lama"; kolom lama yang dipakai lagi tidak pernah dikosongkan. Pilihan disimpan di `KOLTULIS_<id>` (`isi`, `bersih`) sampai Update penuh; kirim satu kontrak tidak menghabiskannya. (5) Judul hilang: bagiannya terbuka sendiri, simpan ditahan; kolom yang hanya dibaca cukup peringatan. (6) Kartu draft menulis isi perubahan. (7) Perbaikan: mengubah sheet nonaktif tidak mengaktifkannya; sakelar filter FF menyala walau UIC belum dipasangkan; kode tersimpan tidak bisa dikirim ke URL lain tanpa izin mengelola target; sesudah pengaturan berubah, putaran otomatis berikutnya pasti memeriksa sheet itu.

**v5.19.1** (patch, 30 Des; laporan "saya ganti target kolomnya, tapi … kenapa ini malah liat kolom lain?") · **Kolom tujuan diganti → SKM mengikuti**. Dulu jejak sel (`JejakSel`) hanya per kontrak + field; sesudah pemetaan DETAIL FULLFILLMENT diganti UPDATE SI, sel kosong di kolom baru dikira dikosongkan orang (DIUBAH_LUAR) dan tidak pernah ditulis. Sekarang kolom terakhir yang ditulis disimpan di Script Properties `KOLTULIS_<id>` {tab, k:{field:[judul, posisi]}} (`kolomJejak_`): judul & posisi berganti → jejak field itu tidak dipakai lagi, ditulis seperti kolom baru; belum tercatat, atau hanya salah satunya berganti → hanya sel kosong yang ditulis, sel berisi teks lain tetap LUAR. Baris baru untuk kontrak yang sudah pernah ditulis (jumlah barisnya bertambah) → sel kosongnya diisi. Kirim satu kontrak tidak menandai kontrak lain. Kolom lama tidak dihapus SKM. Aturan "diubah di luar SKM tidak ditimpa" tidak berubah. Skema tetap 14, script penerima tetap v4.
**v5.19.0** (30 Des; mockup `mockup/nama-mirip-rev1.html` rev 1 disetujui, "Build sesuai usul") · **Nama customer mirip: satu keputusan per nama, diingat**. Skema 14. (1) Tab `Customer` + kolom `Ke`: baris ber-Ke = tulisan lain dari nama baku Ke. `KD.siapkanCustomer` → `list` (nama baku), `id`/`nm` (langsung ke nama baku akhir), `tulisan`. (2) Aturan angka: dua nama sama-sama berangka dan angkanya beda → customer berbeda, tidak ditanya (`KD.angkaBeda`); angka romawi (bukan kata pertama) dibaca angka, juga di `normBaku`; hanya satu yang berangka → tetap ditanya. (3) `customer.putus` {nama, ke, sama}: semua kontrak aktif yang menunggu dengan nama itu, sekali tulis; ADMIN, atau PIC salah satu kontraknya. "Sama" → baris Ke; "beda" → nama baku baru. Dua-duanya berlaku untuk kontrak baru. (4) `customer.batalkan`: keputusan terakhir orang itu, 15 menit di cache server (tombol di pesan 8 detik); kontrak yang sudah berubah lagi tidak disentuh, nama yang sudah dipakai kontrak lain tidak dihapus. (5) Tahap & aturan › Nama customer (izin `pengaturan.kelola`): `customer.pisah`, `customer.gabung` (semua tulisannya ikut), `customer.ingat` ("Memang sama": menghapus tanda Cek lagi). Cek lagi = angka tulisan beda dari nama baku dan tulisan itu tidak diingat. (6) `customer.ubahNama` mengingat nama lama. (7) Versi kontrak tidak dinaikkan (hanya kolom turunan CustID, EndCustID, CustMirip); browser lain menerima `baku` di feed. (8) Migrasi `F519_DATA`: "Pakai" lama diingat dari kontrak yang ada kecuali yang angkanya beda; nama yang menunggu dicocokkan ulang. Kontrak di file arsip tidak diubah; saat dibuka kembali, nama yang menunggu dicocokkan ulang. `kontrak.baku` dihapus. Perbaikan: tombol Batalkan di pesan tidak terlihat di tema terang (sejak v5.7.0); bentuk pesan di HP.
**v5.18.1** (patch, 30 Des; permintaan "dibagi rata ke siapa2nya seperti harus ada fiturnya") · **Bagi rata: dibagi ke siapa saja**. Memilih orangnya sudah bisa sejak v5.4.0 (chip nama), tapi tidak terlihat bisa diklik. Sekarang panel sendiri: "Dibagi ke N dari M PIC", kotak centang per nama, Pilih semua, Kosongkan, angka OPEN sekarang → sesudah dibagi (pengganti kalimat "Hasil: …"). Kontrak terpilih yang sudah punya PIC dihitung berkurang dari pemilik lama. Aturan pembagian tidak berubah. Pilihan orang diingat sampai halaman dimuat ulang.
**v5.18.0** (30 Des; pengguna setuju progres v5.17.2 dipasang di Upload dan Import, "build") · **Progres Upload Excel & Import data lama**. `kirimBertahap(items, maks, maju, kirim)` (sync.js) dipakai bersama oleh Daftarkan (maks 100), Upload dan Import (maks 150): kiriman pertama 10 baris, lalu menyesuaikan ±8 detik per kiriman. Angka = baris yang sudah dijawab server. Mode Lewati: baris yang sudah ada tidak dikirim lagi (dulu dikirim lalu dilewati server). Selama jalan: halaman di belakang `inert`, Ctrl+K mati, menutup tab ditanya dulu. Berhenti di tengah: judul hasil "berhenti di tengah" (dulu "selesai"). Jumlah "SO/MI ikut" tidak lagi menghitung kontrak yang dilewati. Batang lama `.upbar` dihapus. Server tidak berubah; Log per kiriman tertulis "(bagian N)". Skema tetap 13.
**v5.17.3** (patch, 30 Des; permintaan "nampaknya harus ada tambahan filter Source Gsheet juga disini") · **Filter Sheet unit di daftar Kontrak**. `S.kf.sheet` = TargetID, `__banyak` (lebih dari satu sheet), atau `__none` (tidak ada di sheet mana pun). Artinya "ada di sheet itu", bukan "pertama didaftarkan dari sheet itu". Server: `sheet.ringkas` mengirim `ada {TargetID: 'angka ID,…'}` (`kontrakPerSheet_`): DataUnit (Cek terakhir) + baris bukan FF (notif PINDAH_UIC yang masih berlaku) + nomor dari Antrian yang didaftarkan/disamakan sesudah Cek terakhir. Dimuat menyusul (sama seperti Perlu Perhatian), disegarkan saat Filter dibuka. Ikut Export "hasil filter". Tanpa sheet terhubung: isian tidak tampil. Skema tetap 13.
**v5.17.2** (patch, 30 Des; permintaan "ga keliatan progresnya saat loading gini. buat animasi progres loadingnya") · **Progres Daftarkan dari Antrian**. `panelMaju(d, judul, total, satuan)` di sync.js: logo terisi, batang, angka, perkiraan sisa. Angka = yang sudah dijawab server; batang boleh mendahului di dalam satu kiriman (paling jauh 92% kiriman itu), tidak pernah mundur. Kiriman 10 → 25 → menyesuaikan ±8 detik, 25 sampai 100 nomor (`kirimanBerikut`); dulu tetap 100, jadi angkanya diam di 0. Lebih dari 3× perkiraan dan 20 detik → "Server sedang sibuk". Selama jalan (`.scrim.jalan`) jendela tidak tertutup klik di luar/Esc. Satu nomor: tetap tombol berputar.
**v5.17.1** (patch, 30 Des; masukan "saat filter aktif mekanisme pilih semua juga kayaknya perlu nih") · **Pilih semua di kepala tabel Antrian**: `#anSemua` = tombol `#anAll` (semua yang cocok dengan saringan, termasuk yang belum digambar); garis bila baru sebagian. Tombol di kanan atas diberi garis tepi supaya terlihat (di HP kepala tabel tidak ada, jadi tombol ini yang dipakai). Fokus papan ketik bertahan sesudah mencentang.
**v5.17.0** (30 Des; mockup `mockup/filter-antrian-rev1.html` rev 1 disetujui, "Q1 ditanya dulu, Q2 cukup dulu, BUILD") · **Cari & saring Antrian, UIC ditanya saat mendaftarkan**. (1) Aturan saringan satu tempat: `SKD.saringAntrian(rows, f)` dipakai browser (sampai 2.000 nomor, seketika) dan server (`daftarAntrian_(saring)`, `besar`, lebih dari 2.000). f = { q, uic[], fv[], sh[], th[], ket[] }; nilai tidak peduli huruf besar/kecil & spasi dobel; tahun dari kolom TAHUN, kalau kosong dari nomornya; angka tiap pilihan mengikuti filter lainnya. Mode besar mengirim `ids` semua nomor yang cocok (angka ID, selisih, per UIC) supaya "Pilih N hasil saringan" lengkap. (2) Cari: satu teks = nomor/customer/end customer/judul/keterangan/ID; lebih dari satu baris = daftar nomor, dicocokkan utuh tanpa tanda baca. Nomor yang tidak ada → `antrian.periksa` (TERDAFTAR, DIABAIKAN, BUKAN_FF, MIRIP, atau tidak ada). (3) Centang bertahan saat saringan berubah; yang di luar saringan disebut jumlahnya. (4) Daftarkan: `antrian.daftar` menerima `uic: 'SHEET'|'FF'` dan `padan {nilai sheet: kode}`. UIC di sheet yang memuat "FF" atau kosong → SO-FF, tidak ditanya. SHEET memakai terjemahan target (dibalik) atau kode Ref_UIC; tidak dikenal → wajib dipilih padanannya. Tanpa `uic` (halaman lama yang masih terbuka) → SO-FF seperti dulu. Kiriman tengah memakai `ringkas`. (5) Sinkron: UIC di sheet yang sudah sama dengan SKM tidak lagi jadi alarm TANPA_TERJEMAH. Skema 13, script penerima v4, file piknik tidak berubah.
**v5.16.1** (patch, 30 Des; laporan "begini terus nih pas proses cek" + "data gsheet bisa puluhan ribu") · **Cek/Update sheet besar & sambungan putus**. (1) Antrian dihitung per nomor lalu ditulis sekali (`Repo.ubahBanyak`, `simpanAntrian_`, `bersihkanAntrian_`); dulu satu kali tulis per baris sheet di dalam kunci global. Nomor A-… dan N… dipesan sekaligus. (2) Jawaban Cek/Update: sampai 500 baris dikirim apa adanya; lebih dari itu digabung di server, maks. 300 per kelompok, `rs`={nb, rp}, jumlah asli di `padat` dan `nAlarm`. (3) Permintaan `target.cek`/`target.update` membawa `_req`; jawabannya disimpan 15 menit di cache per akun dan diambil lewat `target.hasil` bila sambungan putus (`callTahan`, `tungguHasil`). Cek yang tidak sampai diulang sekali; Update tidak pernah diulang otomatis. (4) Batas 50.000 huruf per sel dijaga: daftar baris (JejakSel, DataUnit) dipotong di 40.000 huruf, notif Antrian >500 nomor menyimpan targetnya saja. (5) Antrian: dikirim maks. 2.000 nomor, digambar 200 per kali, daftar dikirim 100 per kali. Skema 13 dan script penerima v4 tidak berubah.
**v5.16.0** (29 Des; mockup `mockup/draf-rev2.html` disetujui "setuju semua. build") · **Draft sheet unit & hasil Cek per nomor**. (1) Isian wizard Tambah/Ubah target tersimpan sendiri per akun di Script Properties `DRAF_<username>|<TargetID atau BARU>` (termasuk kode rahasia; tidak pernah di DB, Log, daftar, atau boot; isi lengkap hanya lewat `draf.buka` milik akun itu). Satu draft Tambah + satu per target yang diubah. Kedaluwarsa 30 hari sejak terakhir disimpan/dibuka, peringatan ≤3 hari; dibersihkan harian; batas isi 8.900 byte. (2) Lanjutkan = Tes koneksi, baca judul, dan Cek saja diulang; koneksi gagal → langkah 1; tab hilang → 2; kolom hilang → 3, hanya pasangan itu dikosongkan (filter FF yang hilang wajib dipilih ulang). (3) `target.simpan` membandingkan `Sidik` (isi pengaturan), bukan `Version` yang ikut naik di setiap Cek/Tes; Version lama masih diterima. Target diubah orang lain sejak draft → pilih "Pakai yang terbaru" / "Tetap pakai draft saya". (4) Hasil Cek/Update: baris bernomor sama dengan isi & hasil persis sama digabung (tombol "N baris"), kartu & `baru` menghitung nomor unik; penulisan ke sheet tidak berubah. (5) Peran & izin: centang belum disimpan bertahan saat pindah menu; perubahan admin lain tidak tertimpa. (6) `kontrak.buat` sumber UPLOAD/IMPORT tanpa UIC → UIC otomatis kendala, kalau tidak ada SO-FF; kontrak lama tidak diisi massal. Skema 13, script penerima v4, file piknik tidak berubah.
**v5.15.3** (patch, 29 Des; permintaan pengguna "BAST DONE kayak gini mending lgsg default SO-FF aja. dan yg udah SO-FF jangan malah dikosongin") · **UIC BAST Done**. Penyebab: kontrak dari Upload/Import dibuat tanpa UIC, lalu sinkron menulis nilai kosong itu ke kolom UIC sheet unit. Sekarang: (1) kontrak OPEN di BAST Done dengan UIC kosong → SO-FF otomatis di setiap operasi (`KD.uicBastDone`; tercatat ATUR_UIC; tidak berlaku bila ada kendala aktif atau kontrak pengikut, yang mengikuti induk); (2) UIC kosong di SKM **tidak pernah mengosongkan** sel UIC sheet, di semua tahap (`uicKosong` di `SKD.rencana`; pindah unit tidak berubah); bila unit lain mengisi sel yang dulu ditulis kosong, alarm LUAR tetap ada; (3) data lama dirapikan sekali saat setup() (`migrasiUicBastDone_`, _Meta `UIC_BASTDONE`). Tahap lain tanpa UIC tidak diisi otomatis. Skema 13, script penerima v4 tidak berubah.

**v5.15.2** (patch, 29 Des; laporan pengguna "suara … tidak otomatis bunyi … harus dimute unmute dulu") · **suara halaman login**. Browser menahan suara sampai ada klik/ketikan di halaman (aturan browser). Sekarang: (1) saat halaman dibuka suara langsung dicoba (`mulaiSuara`) → bunyi tanpa klik bila sudah diizinkan (sesudah Keluar/sesi berakhir, atau izin Sound di Chrome); (2) klik, ketikan, atau sentuhan pertama di mana saja memulainya, di semua tema (`onKetuk`); (3) selama tertahan ikon speaker berdenyut (`.tunggu`); klik pertama di speaker = memulai, bukan mematikan (`tadiDiam`); (4) bug: dengkur yang diminta sebelum suara diizinkan tidak pernah diulang → `flush` memanggil `setelDengkur`; (5) desiran pertama tongkat tidak lagi terlewat (`lastSwish` −9). Tongkat tidak punya suara latar sebelum menyala. Suara yang dimatikan tetap mati.

**v5.15.1** (patch, 28 Des; permintaan pengguna) · **tema login = tiga ikon** di kanan atas: tongkat, kucing, bunga (Piknik), lalu garis tipis (`.lm-batas`), lalu speaker. Menggantikan tombol + menu Halaman login (`#modeBtn`, `#modeMenu` dihapus); tombolnya `#ltema [data-mode]` dengan `aria-pressed`. Piknik tidak terpasang → dua ikon. Penyimpanan pilihan tidak berubah. HP: nama aplikasi dua baris, subjudul disembunyikan. **Logo SKM di login** memakai warna tetap (`--logo` di `#login`), tidak ikut tema terang/gelap akun, karena latar login selalu gelap/bergambar. **Password tersimpan di browser**: ketiga tema memakai form yang sama; lihat HASIL-UJI v5.15.1.

**v5.15.0** (28 Des; Mockup "Login piknik SKM" rev 7 https://claude.ai/artifact/1SjJATgcE6UNamJmruBZVt, sumber `mockup/login-piknik3/`; pengguna menulis "Build") · **halaman login ketiga: Piknik**. **Yang terlihat:** gambar kartun tepi sungai memenuhi layar, kotak login kaca bening, sapaan ikut jam. Daun pohon depan, rumput, bunga, dan tanaman besar menyibak saat disentuh; halaman buku dibalik ke kiri/kanan; tiap benda punya bunyi sendiri, latar ikut cuaca, satu tombol suara (`lumos-suara`, sama dengan mode lain). Gagal: satu kalimat + angin kecil. Berhasil: angin sepoi 2,5 dtk → cahaya 1 dtk → SKM (data sudah diambil sejak awal lewat `siap`). Kurangi gerakan: langsung masuk. **Gambar mana:** hujan (BMKG) menang di jam berapa pun; 05.00–14.59 cerah; selain itu senja (`LoginPiknik.pilih`, jam perangkat; diperiksa ulang tiap menit selama halaman terbuka). **Cuaca:** server `cuaca_()` → `www.bmkg.go.id/publik/cuaca/31.74.03.1005` (Kel. Kuningan Barat; alamat lama `api.bmkg.go.id` dialihkan ke sini), prakiraan per 3 jam, kode ≥ 60 atau kata hujan/petir = hujan; disimpan 3 jam, gagal diingat 15 menit; tidak ada data pengguna yang dikirim. Sumber "Cuaca: BMKG Kuningan Barat" tampil hanya bila datanya ada. **Berkas:** gambar & suara di file HTML kedua `piknik.html` (`dist/piknik.html`, dari `src/piknik/`, hash isi = `PIKNIK_VERSI`); dibaca server hanya saat diminta (`login.piknik`, aksi publik, daftar bagian tetap), browser menyimpannya di IndexedDB `skm-piknik`. Sebelum datang: gambar kecil buram + kaca CSS (`.pk-css`), form sudah bisa dipakai. Tidak ada / terpotong / beda versi → Piknik tidak ditawarkan, login memakai tongkat; `setup()` menulis statusnya. Tanpa WebGL2 → gambar diam. **Menu Halaman login** (`#modeMenu`) menggantikan tombol tukar tongkat/kucing. Bawaan = Piknik; `skm-login-mode` = kucing dihormati; 'tongkat' lama hanya dihormati bila ada tanda `skm-login-pilih` (dulu tersimpan sendiri tanpa dipilih). Skema, izin Google, script penerima tidak berubah.

**v5.14.1** (patch, 28 Des; permintaan pengguna "hilangkan menu pilih warna tongkat. biarkan 1 tongkat aja") · **pilihan kayu tongkat dihapus**: tombol `#kayuBtn`, daftar `#lkayu`, `KAYU`, uniform `uKayuK/uKayuT`, CSS `.lm-kyb/.lm-kayu` dibuang. Tongkat selalu warna gelap (bawaan). `skm-login-kayu` di localStorage lama tidak dibaca lagi. Skema, server, script penerima tidak berubah.

**v5.14.0** (25 Des; Mockup "Login baru SKM" rev 4 https://claude.ai/artifact/WMUZuFb558WYe2ejGPeqDD, sumber `mockup/login-baru/`; pengguna menulis "Build") · **login baru + animasi kecil + usul UX 5B–5L**. **Login:** empat kucing gambar tinta (Canvas 2D, tanpa WebGL), laptop tanpa garis pembatas, HP tetap terbagi; tongkat HD dengan pilihan kayu (diingat di perangkat); sapaan "Selamat siang, nama" ditulis cahaya dari ujung tongkat (huruf Carlito tegak); suara baru; "Caps Lock menyala"; kucing loncat 1,5 detik; tulisan "Ayunkan tongkatnya" dihapus; Ganti password memakai kucing yang sama. **Animasi:** 4A tahap bergeser, 4B cap CLOSE + kertas warna sekali + "Selesai dalam N hari sejak dicatat di SKM" (hanya bila ≥ 1 hari), 4C baris Perlu Perhatian pergi satu per satu, 4G tanda Tersimpan dekat kotak, 4I angka Beranda bergulir dengan selisih, 4J daftar kosong menyebut yang dicari. Tidak ada animasi kucing di dalam SKM. "Kurangi gerakan" di perangkat mematikan semuanya. **PIC kelompok (5B, perilaku baru):** BAKD/Eksepsi tidak menanyakan PIC; induk memakai PIC pertama yang terisi di kontraknya; bila kontrak digabung ke induk tanpa PIC, induk memakai PIC kontrak itu (Log ATUR_PIC) dan anggota ikut; induk yang PIC-nya sengaja dikosongkan → anggota ikut kosong. **UX:** 5C Daftarkan/⋮ per baris di Antrian; 5D label tempat cocok di Ctrl+K; 5E tur 6 langkah + kartu sekali per halaman (akun yang sudah melihat tur lama tidak mendapat kartu); 5F izin dalam kata kerja (kode di ⓘ, izin tiap role tidak berubah); 5G Log audit satu kalimat per kejadian; 5H jendela akun Keluar/Ganti password/Tutup; 5I kalimat Sheet unit; 5J judul form ubah menyebut nomor; 5K ⓘ OPEN di Beranda; 5L HP (⋮ di Kontrak, langkah wizard satu baris, nama kendala di atas). Skema 13 dan script penerima v4 tidak berubah.

**v5.13.2** (patch, 25 Des; lanjutan sapu bersih) · **tabel yang keluar dari kotaknya di laptop**, tanpa perilaku baru. Di layar 1366 px dengan menu kiri terkunci, tombol **Cek** dan **Update** di halaman Sheet unit berada di luar bagian yang terlihat (harus digeser ke samping, tanpa petunjuk). Diperiksa di semua halaman; yang ikut kena: Beranda (Tim per PIC, kolom Update 7 hari), Laporan (10 customer teratas, kolom OPEN akhir; pilihan kelompok), Sistem › Log (kolom Hasil), hasil Upload Excel (Nilai, BAST-1 & PIC), pratinjau Import (Catatan). Sekarang tabel ikut lebar kotaknya (container query di akhir ui5.css: `.tgw` Sheet unit, `.timw` Tim per PIC, `.lpw`/`.lpkel` Laporan, `.utw` Upload/Import; `.ldet` detail Log turun baris). Sheet unit: kolom tombol lengket di kanan; ⋮ sebaris dengan tombol lain; kolom Tab dan Terakhir menulis disembunyikan bila sempit, isinya tetap di rincian baris (baris baru **Terakhir menulis**); tabel hasil Cek yang lebar digeser di kotaknya sendiri. Upload/Import: tombol Simpan tetap di kanan bar; di HP hasil pemeriksaan jadi kartu, alasan error langsung terlihat (dulu di luar layar). Form kontrak, modal, form pengguna, Beres-beres: kursor awal tidak lagi direbut dari kotak yang sudah dipakai (`fokusAwal`; di laptop lambat ketikan Nilai bisa masuk ke No. kontrak). Kotak cari Riwayat tulis, pilihan BAST di Buka kendala, dan tombol Salin password sementara langsung bekerja saat jendela muncul (dulu setelah 50–60 md). Database (skema 13), script penerima (v4), appsscript.json tidak berubah.

**v5.13.1** (patch, 25 Des; permintaan pengguna "sweeping kembali seluruh SKM, apakah masih ada bug, masih ada yg terlalu robotik"; semua halaman × 3 role × laptop/HP × terang/gelap, menu terkunci, jendela 800–1920 px, laptop pendek 620–1080 px) · **perbaikan hasil sapu bersih**, tanpa perilaku baru. **Dua layar:** pesan validasi merah (dulu centang hijau); pesan salah di bawah kotak isiannya, form bergulir ke sana (`tunjukErrForm`, `KF_KOTAK`); kode mesin → kalimat (`ALARM_KAL`/`kalAlarm`, `pesanGs` untuk ringkasan server, `namaBast`, `namaGrup`); "Dashboard" → "Beranda" di menu & Ctrl+K; `kelompokSI` mengenali nomor berspasi; induk BAKD/Eksepsi: `catatanInduk` (dulu disuruh "aliaskan"); satu BAST tanpa cakupan → "semua lokasi"; saran huruf Label menjaga singkatan (`SINGKATAN`); abu-abu teks digelapkan (kontras ≥4,5); lencana Perlu Perhatian lengkap sejak awal (`susulSheet`, `sheet.ringkas` 4 dtk setelah data termuat). **Laptop:** tabel Kontrak ikut lebar kotaknya (`.ktk` container query: ≤1086 px kolom nomor mengalah, ≤960 px UIC disembunyikan, ≤780 px jadi kartu) — dulu mentok 1.087 px dan kolom Umur & Nilai hilang tanpa bisa digeser (menu terkunci di laptop 1366 px, jendela sempit); Antrian: keterangan kosong hanya "—" (arti di ⓘ), kolom tombol lengket di kanan (`.aklk`); menu kiri muat di layar pendek (`navGulir`, `navLekat`); bar pilih tidak menutup chip; margin 8 px bawaan browser hilang; rupiah satu baris. **HP:** menu bawah menyingkir saat Filter/form terbuka; bar aksi di atas menu bawah; form tidak meloncat (`gulungForm`), Simpan selalu terlihat; ⋮ detail di kanan; tombol Sheet unit bernama & 44 px; catatan `npic`; sela Beranda/Laporan. Script penerima (v4), appsscript.json, database (skema 13), dan tulisan ke sheet unit tidak berubah. Tes baru `test/f5131.ui.test.js`.

**v5.13.0** (24 Des; Mockup rev 1 "3 ide animasi loading masuk" https://claude.ai/artifact/FtvSn4Um7Cjfmb1eERhjVF, sumber `mockup/loading-masuk/gen.py`; jawaban: ide 1 (1A) + bola benang ide 2 (2A) untuk tema kucing, 2B ditolak, tongkat hanya memakai air di tombol) · **animasi tunggu saat tombol Masuk ditekan**. Dulu tombol hanya redup + "Masuk…". (1) **Air di tombol**, dua mode, laptop & HP: `airTombol()` (SVG) + `Air` di login.js. Air surut ke kiri lalu maju ke kanan makin pelan (tujuan 10% → ±72%, setelah 8 dtk naik sampai ±90%), penuh hanya setelah server menjawab; teks "Memeriksa akun…" digambar dua warna (terang di luar air, gelap di dalam air). Belum dijawab 8 dtk (`LAMA`) → "Masih menunggu server…"; coba ulang SIBUK tetap "Menunggu server…". Selesai: "Berhasil" atau kembali "Masuk". (2) **Bola benang**, mode kucing saja: `OPER`, `BOLA`, `langkahBola()` dan `KC.E.bola('mulai'|'lempar'|'jatuh')` di app.js; dioper kepala ke kepala, kepala mengempis sedikit, semua mata ikut bola (`KC.main` → mood idle walau kursor di kolom password). Berhasil: bola terbang ke atas + kucing loncat; gagal: bola jatuh + kucing kesal. (3) Kurangi gerakan: air dan bola diam, teks tetap berubah. Tongkat, layar "Memuat data kontrak", suara, aturan login, database (skema 13), appsscript.json dan script penerima (v4) tidak berubah.

**v5.12.1** (patch, 19 Des; Review UX 4, dinilai di chat; jawaban Q1 Takeout tetap, Q2 batas BAST Done diatur sendiri di Aturan › Tahap) · **sisa teks**. Kata "aging" di teks pengguna → "umur di tahap"; "menu Google Sheet" → tautan `linkMenuSheet()` (sync.js, kelas `.golink`) ke menu Sheet unit; notif server (tab baru, Cek saja otomatis) menyebut "menu Sheet unit"; tab "Config" (Aturan, Sistem) → "Pengaturan"; "di-update" → "ditulis ke sheet"; Perlu Perhatian BAST lewat batas: "BAST n di …" atau "Di …" bila kontrak hanya punya satu BAST hidup, "(batas N hari)"; AR/Sertim tanpa BAST & Beres-beres memakai `namaBast`; kalimat Log BUAT_BAST/UBAH_TAHAP/UBAH_BAST/REOPEN memakai "BAST n"; Tim per PIC "membantu N" baris kedua (v5.12.0 membuat tabel melebar); title "dibantu" di Riwayat; ⓘ FF di Laporan, Antrian "milik FF (Unit Fulfillment)", ⓘ script penerima di Sheet unit kosong; Antrian kosong memandu; "Akan ditulis ke sheet seperti ini" di Tampil di sheet unit. Database, appsscript.json dan script penerima tidak berubah.

**v5.12.0** (18 Des; penilaian Review UX 3, Mockup rev 1 https://claude.ai/artifact/KiX2S55utLomQqiisMjRx1, salinan `mockup/review3-rev1.html`; jawaban Q1 batas BAST Done tetap diatur di Tahap & aturan, Q2 kontrak impor tidak diberi tanda "data lama" (tetap ikut merah karena bisa memang belum Sertim AR), Q3 jam tetap pakai titik dua, Q4–Q5 setuju, Q6 arti singkatan dari pemilik, Q7 dijelaskan (kartu BAST OPEN tetap, subjudul diganti), Q8 semua dibuild) · **rapikan tampilan**. (1.1) Grafik Update SI memakai `kelompokSI()` (kontrak.js): tanpa awalan BAKD/preceding/addendum, tanpa "; …" dan " tanggal …", "BAST DONE" → label tahap; paling banyak 6 kelompok + "Lainnya" (`S.kuLain`); saringan Kontrak `ku` memakai kelompok yang sama. Isi UPDATE SI di sheet unit tidak berubah. (1.2) Riwayat tahap memakai `TglTahapMulai` BAST untuk tahap yang masih berjalan ("<tahap> sejak <tgl> · N hari", baris kecil "Dicatat di SKM … oleh …"). (1.4) Kartu BAST OPEN: ⓘ + subjudul jumlah kontrak dengan >1 BAST OPEN; Laporan: "BAST selesai … termasuk yang sudah CLOSE"; rata-rata pengurusan dari < 5 kontrak (`RATA_MIN`) ditulis "belum cukup data"; kalimat susulan diganti "masuk SKM sudah di tahap lanjut, jadi tanggal mulainya tidak diketahui". (1.5) Log BAKU_CUSTOMER sebagai kalimat. (2.1) `Repo.keObjek` memakai `teksSel()`: sel bertipe tanggal dibaca `yyyy-MM-dd[ HH:mm:ss]` (zona APP.TZ); `urai_` mengenali teks "Mon Dec 14 2026 …" lama; nilai lama/baru di Log yang berupa tanggal ditulis via `wkt` (`nilaiTgl`). (2.2) Sistem: nama tab & daftar kolom migrasi di `details.dtek`; satu kalimat per migrasi (`ringkasMigrasi`); kolom Kode di Tahap & aturan kecil abu ("Kode sistem"). (2.3) Detail: "ID K-…" kecil; kartu dokumen "BAST n" (`namaBast`). (2.4) Config jenis 'lama' tidak ditampilkan. (3.2) "Tidak ada kendala" / "Belum diisi" tanpa tanda pisah. (3.3) Menu: Beranda, Sheet unit, Pengguna, Peran & izin; kolom/Config "Umur di tahap"; "bantu" ditampilkan "dibantu"/"membantu" (Log tetap "bantu (PIC X)"); ⓘ arti UIC, FF, SO, MI, AR, Sertim (`ISTILAH`). (3.4) Hasil sinkron otomatis paling banyak 2 info (lengkap di title); catatan Log jadi baris kecil (`catatanLog`). (4) Teks Sheet unit "Kapan diproses" / pemicu pindah ke ⓘ; Mengerti Perlu Perhatian; subjudul Dashboard dihapus. Beres-beres: 0 dilengkapi → "Tidak ada yang dilengkapi". Database, skema (13), appsscript.json dan script penerima tidak berubah.

**v5.11.1** (patch, 15 Des; Mockup rev 1 https://claude.ai/artifact/CSJv5C5cKiuZk1fDRgTTR1, salinan `mockup/bukasheet-rev1.html`; jawaban Q1 tanpa detail kontrak, Q2 setuju, Q3 "Buka sheet ↗") · **tombol Buka sheet**. `daftarTargetKlien_` mengirim `SpreadsheetID` (sudah tersimpan sejak wizard/tes koneksi; bukan rahasia). sync.js `urlFileSheet(t)` → `https://docs.google.com/spreadsheets/d/<ID>/edit` (file saja, tanpa gid/sel), `tombolSheet(t)` (hanya `sinkron.jalankan`; tanpa ID → abu "tes koneksi dulu"; HP "Buka ↗"), `targetById`. Tempat: kolom Aksi daftar Google Sheet, kepala detail (samping Tes koneksi), setiap alarm hasil Cek & Alarm terakhir, notif ber-TargetID kecuali MODE_CEK (`aksiNotifHtml` membungkus `aksiNotifHtml0`, `data-nlink`). Perbaikan: lipatan "Tidak perlu" v5.11.0 memakai `S.gsBuka` (string baris terbuka) → kini `S.gsLipat`. Script penerima & database tidak berubah.

**v5.11.0** (15 Des; Mockup rev 1 https://claude.ai/artifact/37xVhJ8r3rAiB3BYi8rdgf, salinan `mockup/kelompok-rev1.html`; jawaban Q1 ya, Q2 Error dan Peringatan tab sendiri-sendiri, Q3 ya, Q4 ya) · **hasil pemeriksaan per kelompok**, hanya tampilan. Upload (upload.js) & Import (import.js): tab Error · Peringatan/Catatan · Siap · Sudah ada · Semua (`tabKelompok`, tulisan "Lihat ›"), dibuka di kelompok pertama yang berisi (`tabAwalUpload`, impLanjut); tabel berjudul kelompok (`judulKelompok`), urut Error → Peringatan → Siap → Sudah ada; Sudah ada dilipat di tab Semua (`U.bukaAda`/`I.bukaAda`); mode Perbarui: baris Sudah ada yang berubah masuk Siap. Error disaring per alasan (`alasanErr`, `chipAlasan`); pesan dobel diringkas (`ringkasPesan`; laporan error xlsx tetap pesan lengkap). Layar hasil: baris gagal per alasan (`gagalPerAlasan`). Bilah simpan: "N kontrak akan dibuat · a lengkap + b dengan peringatan". Import: batas 300 per kelompok. Sinkron (sync.js): tab Nomor baru · Alarm · Sel (akan) ditulis · Tidak perlu · Baris dibaca, dibuka di `fAwalGs` (baru → alarm → tulis) setelah Cek/Update; alarm dikelompokkan per jenis; Tidak perlu dilipat (`S.gsBuka`); batas 300 per kelompok. Wizard sheet tetap dibuka di sel ditulis. Tes `test/f511.ui.test.js`.

**v5.10.3** (patch, 14 Des; laporan 14 user ganti password bersamaan → "Server sedang sibuk") · **antre simpan**. `Repo.kunci` menunggu 45 dtk (dulu 20); gagal → galat SIBUK dengan `antre: true` + `siapa` (dikirim `api` ke browser; kunci belum didapat = belum ada yang ditulis, aman dikirim ulang). Browser `call()` (app.js) mengirim ulang sendiri aksi ber-`antre` sampai 15× (jeda 1–8 dtk) dengan tanda `#antrePill` "Menunggu giliran menyimpan…" (+ peringatan saat tab ditutup); galat lain tetap langsung. Log: `flushLog` dijalankan SESUDAH kunci dilepas; ≤40 baris → `appendRow` tanpa kunci ke tab Log bulan yang sudah ada (baris berformat teks disiapkan dulu), selain itu / tab bulan baru → jalur berkunci. `tambahKeFile` membaca baris terakhir langsung (tanpa cache n:). Ganti password tetap lewat giliran (tab Users di-cache utuh; menulis tanpa kunci berisiko menimpa perubahan user lain di cache) tetapi kini antre, tidak ditolak.

**v5.10.2** (patch, 14 Des; koreksi pengguna) · **No. MI tidak diubah**: format resmi MI memang "MI.9801/xxx/xxx/xxx/2026", jadi `KD.angkaOrder` hanya membuang awalan **SO**; MI disimpan persis seperti diketik (aturan F4b.1). Pencocokan tetap tanpa awalan (`KD.tanpaAwalan`, SO & MI) di `kunciOrder`, banding sheet `NO_ORDER`, saring dobel import. Migrasi `migrasiSOAngka_` hanya menyentuh baris JenisOrder SO.

**v5.10.1** (patch, 14 Des; permintaan pengguna; MI dikoreksi di v5.10.2) · **No. SO/MI disimpan angkanya saja**: `KD.angkaOrder` membuang awalan `SO`/`MI` (besar/kecil) beserta pemisah spasi . : - _ # / atau tanpa pemisah, bila diikuti angka ("so-010272" → "010272", "SO 10271" → "10271", "SO.10222" → "10222", "SO11323" → "11323", "MI-9800" → MI "9800"; "SO-A" tetap). Dipakai di `barisOrder` (semua jalur tambah/ubah order), daftar teks SO/MI (`order.daftar`; jenis dari awalan, tanpa awalan = SO), kolom No. SO/No. MI upload, tab SO upload, import, banding sheet `NO_ORDER`. Nol di depan dipertahankan. Menggantikan aturan F4b.1 "disimpan persis seperti diketik". Migrasi data sekali (`migrasiSOAngka_`, _Meta `SO_ANGKA`, jalan saat setup()/migrasi): NoOrder + NoOrderNorm di OrderInternal aktif ditulis ulang, tiap perubahan Log UBAH_ORDER "migrasi v5.10.1: angka saja"; file arsip tahunan tidak disentuh. Skema tetap 13. Script penerima tidak berubah.

**v5.10.0** (minor, 13 Des; Mockup v5.10 rev 4 disetujui https://claude.ai/artifact/WKZqrPdXB2TosAw4rRLirf, skema 13) · **kontrak saling terkait**. Kontrak: kolom baru `IndukID`, `Ikut` (BAKD | EKSEPSI | PRECEDING), `Grup` (BAKD | EKSEPSI, di induk), `KodeGrup` (BAKD-0007 / EKS-0003, nomor urut `Repo.nomorBaru`). Kontrak terkait (pengikut) tidak menghitung tahap/status/UPDATE SI sendiri: server menyalin dari induk (`ikutInduk_` setiap induk berubah: tahap, status, sisa lokasi, tanggal status/close, UIC; BAKD/Eksepsi juga UPDATE SI, KendalaDetil, nilai total, PIC; Log IKUT_INDUK). KD menolak op BAST/kendala di pengikut (`IKUT_INDUK`) serta ubah Nilai/PIC anggota BAKD/Eksepsi. (1) **Adendum**: Ubah kontrak › "No. kontrak adendum (baru)" (op `kontrak.ubah` + `data.adendum`; hanya ADMIN atau PIC kontrak; nomor dipakai kontrak lain → DOBEL; tidak bersamaan dengan koreksi nomor). Nomor lama → alias Sumber ADENDUM ("adendum ke-N → no"), Log ADENDUM, chip "Adendum ke-N", Riwayat "mencatat adendum ke-N". Sheet yang masih memakai nomor lama: UPDATE SI `BAST diproses berdasarkan nomor kontrak addendum [no] tahap X; detil` (atau `kendala Y; detil`). (2) **BAKD / BAST Eksepsi** (`grup.atur`: buat {jenis, nilai*, perikatan?, kids, baru?} / gabung {induk, kids, baru?} / keluar {kids}): induk dibuat dengan nomor = No. BAKD Perikatan atau kode (kode jadi alias KODE bila perikatan ada), judul "BAKD BAKD-0001 · judul pertama", tahap awal = tahap paling awal anggota; induk memegang BAST. Dari form Tambah kontrak ("BAKD / BAST Eksepsi (opsional)": kontrak biasa / + Buat baru… / kelompok yang ada; Nilai & PIC abu-abu, tanpa BAST sendiri) atau centang di daftar → "BAKD / Eksepsi ▾". Detail induk: tab **Kontrak** (anggota + Keluarkan); detail anggota: kartu "Kontrak terkait" (BAST induk hanya lihat, Buka / Keluarkan), PIC terkunci. BAKD tanpa nomor perikatan (NoKontrak = KodeGrup): BAST terkunci (`BAKD_PERIKATAN`, tooltip "Isi No. BAKD Perikatan dulu, baru BAST bisa diproses."), tombol Isi No. BAKD Perikatan, Perlu Perhatian "BAKD belum ada nomor perikatan"; Eksepsi tidak pernah terkunci. UPDATE SI BAKD (induk & anggota): `BAST diproses dengan BAKD [no] tahap …; detil` (nomor menyusul: "(nomor perikatan menyusul)"); Eksepsi: teks biasa. (3) **Preceding**: kendala baru `BAST_PRECEDING` "BAST Preceding" (UIC manual) → modal 4 kotak (No. preceding*, Judul*, Tahun, Nilai; `preceding.atur`). Nomor sudah di SKM → ditautkan; selain itu kontrak baru (SumberAwal PRECEDING) menyalin Customer, End customer, Segment, Jumlah lokasi, PIC, tahap dari perpanjangan. Perpanjangan Ikut PRECEDING: stepper hanya lihat, ikut CLOSE dengan tanggal sama; UPDATE SI `BAST Preceding [no] tahap X; detil`. Chip "Kontrak baru · preceding" 7 hari. Lepas preceding menutup kendalanya. (4) **Hitungan** (`KD.peranHitung`, dipakai LAP & Export): BAKD = 1 kontrak (induk), anggota tidak dihitung; Eksepsi: induk tidak dihitung, tiap anggota dihitung memakai BAST induk, nilai total hanya di anggota pertama (KontrakID terkecil); perpanjangan ber-preceding tidak dihitung. Export kolom baru: BAKD / Eksepsi, Dihitung, Nilai dihitung, Nomor sebelum adendum, Preceding (SUM Nilai dihitung = Laporan). (5) **Sel berisi beberapa nomor** (pisah `,` `;` baris baru atau ` / `; tiap potong ≥5 karakter & ada angka): Upload Excel / import data lama → baris wajib pilih BAKD / BAST Eksepsi (tanpa bawaan), nilai baris = nilai total wajib; semua nomor baru → N kontrak + 1 kelompok (BAST-1 baris dipegang induk); semua sudah ada → Sudah ada; campur → error. Sinkron: semua nomor satu kelompok → baris ditulis biasa (kontrak pertama); selain itu baris tidak ditulis (MULTI) + notif NOMOR_SHEET (admin + PIC) dengan tombol Jadikan BAKD / Eksepsi… (semua nomor ada & bebas), Adendum dari … (1 dikenal + 1 belum), Abaikan. **Sinkron tidak membuat kelompok sendiri** (jenis & nilai total harus dipilih orang). (6) Filter cepat (Lainnya): BAKD / BAST Eksepsi, Preceding, Adendum, BAKD belum ada nomor perikatan. Perlu Perhatian: kontrak terkait diwakili induknya. Nilai tidak pernah ditulis ke sheet. Migrasi skema 13 (`migrasiF510_`): kolom baru + baris Ref_Kendala BAST_PRECEDING. Script penerima tidak berubah.

**v5.9.0** (minor, 12 Des; Mockup v5.9 rev 2 disetujui, skema 12): (1) **Label form** seragam: label di atas kotak tanpa latar; jarak 6px label→kotak, 20px antar isian, 16px antar kolom, 28px sebelum grup; kotak 44px. (2) **Jenis Dok dihapus** dari Pengaturan › Referensi, form kontrak, Field wajib, Beres-beres, template upload, Export (kolom JenisDok di DB tetap, tidak dihapus; upload tetap menebak dari nomor). (3) **Nama customer baku**: tab `Customer` (CustID, Nama, NamaNorm, …); Kontrak `CustID`, `EndCustID`, `CustMirip`. Satu daftar untuk Customer & End customer; DIRECT = satu nama baku. Nama pertama jadi baku; kunci `normBaku` (buang PT/TBK/PERSERO/PERUM/CV, tanda baca, spasi) sama → cocok otomatis; kemiripan Levenshtein ≥85% → Perlu Perhatian "Nama customer mirip" (ADMIN atau PIC kontrak: Pakai / Customer beda; op `kontrak.baku`, Log BAKU_CUSTOMER). ✎ ubah nama baku (`customer.ubahNama`; ADMIN semua, MASTER dari kontrak yang ia pegang walau dipakai PIC lain) → semua kontrak ikut; Log UBAH_NAMA_BAKU per kontrak (Riwayat). Dipakai di Laporan (top-10, filter Customer), Export (kolom Customer baku, End customer baku), Cari. Nilai sheet unit tidak berubah. (4) **Kunci Sertim AR**: tahap penutup terkunci (gembok, tooltip "Isi BAST Done dulu (tanggal BAST), baru bisa pindah ke Sertim AR.") sampai `TglBastDone` terisi, semua role & jalur (server `BAST_DONE_DULU`); Sertim < BAST Done ditolak. Upload/import dengan Sertim tanpa tanggal BAST → BAST berhenti di BAST Done, data Sertim disimpan (`SertimTunda`), Perlu Perhatian "Sertim ada, tanggal BAST kosong" + tombol Isi tanggal BAST (langsung CLOSE dengan tanggal Sertim tersimpan). Beres-beres: BAST CLOSE tanpa tanggal BAST Done/Sertim. (5) **Takeout · Sertim AR bulan ini** (Beranda batang & KPI) = bulan TglSertimAR terakhir, cadangan TglClose. (6) **Rata-rata (4D)**: mulai = masuk tahap pertama di SKM, akhir = tanggal Sertim; kontrak input susulan (riwayat pertama bukan tahap pertama) tidak ikut rata-rata tetapi tetap Selesai; per tahap: BAST Done = TglBastDone → TglSertimAR, tahap sebelum BAST Done berakhir di TglBastDone. Laporan: "Rata-rata dari N kontrak; M kontrak input susulan tidak ikut." Config RATA_MULAI dihapus. (7) **Template upload 14 kolom** (SKM-UPLOAD-2): No. Kontrak *, Judul Kontrak *, Tahun Project, Customer, End Customer, Nilai Kontrak, Segment, Jumlah Lokasi, No. SO, No. MI, PIC BAST, Tanggal BAST, Tanggal Sertim BAST, Penerima Sertim. Tahap dari tanggal; Sertim tanpa Penerima → error; tanggal masa depan → error; file template lama diterima, kolom lebihnya diabaikan dan disebut. Migrasi skema 12 (`migrasiF59_`): hapus RATA_MULAI, beri nama baku semua kontrak urut CreatedAt. Script penerima tidak berubah.

**v5.8.1** (patch, 12 Des; hasil uji v5.8.0 "macet di Upload Excel"): database tanpa kontrak → langkah Tahap BAST & Kendala menunggu baris tabel yang tidak ada (5 dtk + 5 dtk per langkah, kartu tersembunyi, tampak macet ±20 dtk). Sekarang dua langkah itu dilewati bila belum ada kontrak (`adaKontrak`), batas tunggu detail 1,5 dtk, batas tunggu sasaran umum 3 dtk. Server tidak berubah selain VERSI.

**v5.8.0** (minor, 12 Des; Mockup Tur rev 1 + koreksi pengguna): (1) **Tur kenalan SKM** (`src/ui/tur.js`, mesin dari demo BAA.flow): lapisan penuh `#tur` (klik/ketikan tidak tembus → data tidak berubah), lubang sorot + kartu "N dari M", tombol Lewati / Kembali / Lanjut→Selesai, Esc = berhenti, ← →, Tab terkurung. Langkah per role lewat izin (`can`): Admin 19, MASTER 16, Viewer 14; sasaran yang tidak tampak (izin/HP) dilewati sendiri. Tur membuka Kontrak & detail kontrak pertama sendiri, lalu memulihkan halaman, drawer, dan gulir asal. Teks Kendala & catatan memuat "Update ini penting, karena ini yang akan dipush ke gsheet-gsheet unit lain." (2) Otomatis **sekali per akun** di Dashboard (tanda `x.tur=1` di `UIPREF_<username>` lewat `uxSet`; tidak jalan saat ada simpanan antre). Putar ulang: tombol **Tur** di menu kiri (`#turBtn`, di atas Kunci) dan **Lainnya → Tur kenalan SKM** di HP. Tidak ada PDF di dalam SKM (PDF panduan tetap hanya dokumen di `docs/panduan/`). (3) Garis stepper BAST: `.otrack .rail` tidak lagi mewarisi gaya menu kiri `.rail` (padding/bayangan/inset → pita 24px turun) — sekarang 4px tepat di tengah lingkaran. Server tidak berubah selain VERSI.

**v5.7.4** (patch, 12 Des; masukan uji v5.7.3): (1) Bayangan `.top.lekat` dibuang — tampak sebagai garis antara kepala dan tab/isi; kepala + tab jadi satu blok polos berlatar alas, isi di bawah tab yang menggulir. (2) Kartu HP baris ber-Urutan (Tahap, Kendala, Referensi): `kartuTabel` memberi `tr.urut` bila sel pertama berjudul Urutan; CSS HP: kode (`td.ttl`) kolom 1, panah (`td.lead`) kolom 2 tepat di kanannya, ▾ di pojok kanan kartu. Server tidak berubah selain VERSI.

**v5.7.3** (patch, 12 Des; masukan uji): (1) Kotak akun kanan atas: `ROLE · <Alias PIC>` (alias kosong → Nama); HP tetap hanya lingkaran huruf (≥900 px ke bawah nama sudah disembunyikan). (2) Laptop (≥761 px): kepala halaman `.top` `position:sticky` di atas, latar = alas; tinggi kepala → `--toph` (ResizeObserver, `kepalaLekat()`), tab halaman pertama (`.content>.dtabs:first-child`, mis. Tahap & aturan, Sistem) menempel di bawahnya; judul kolom tabel Kontrak menempel di `--toph`; bayangan tipis (`.lekat`) setelah digulir. (3) Sistem bertab `SIS_TAB`: Ringkasan (Database + Pemeriksaan kesehatan), Backup, Arsip & log (Arsip tahunan + Log audit), Tab & migrasi, Config; semua kartu tetap dirender, tab hanya `hidden`; tab terakhir diingat di `S.sysTab` selama aplikasi terbuka. Server tidak berubah selain VERSI.

**v5.7.2** (patch, 12 Des; masukan uji): (1) Judul Beranda: `salam() + ', ' + sapaan(user)`; `sapaan` = ADMIN → "Admin <Alias PIC>", STAFF → "MASTER <Alias PIC>", VIEWER → "Senior" (Alias kosong → Nama). (2) Layar memuat setelah masuk (dan saat buka ulang dengan sesi tersimpan) menampilkan judul `.halo` "Halo, <Nama lengkap>!" di atas teks memuat (`layarLogo().halo(nama)`). Server tidak berubah selain VERSI.

**v5.7.1** (patch, 12 Des; masukan uji): (1) Logo di rel tertutup tepat di tengah (padding `.brand` tadinya kiri 8 / kanan 14 px). (2) Beranda bawah: dua kolom `.dcols` > `.dcol` yang masing-masing menumpuk (kiri Tim per PIC + Update SI, kanan Perlu tindakan + Status sinkron), kartu terakhir tiap kolom memanjang sehingga ujung bawah rata; tadinya dua baris grid sehingga kartu pendek meninggalkan celah besar. ≤1100 px: satu kolom dengan urutan lama (Tim, Perlu tindakan, Update SI, Sinkron). Server tidak berubah selain VERSI.

**v5.7.0** (12 Des; mockup UI5 warna rev 4 + login baru dari pengguna, SKM-LOGIN-HANDOFF): (1) **Palet warna baru**. Terang: fog grey (latar #E4E8EB, kartu putih), ocean teal `--c2` #155E63 untuk semua keadaan terpilih/aktif (menu, segmen, chip, halaman, centang), coral `--acc` #C94127 hanya untuk tombol utama `.btn.pri` dan titik/angka notifikasi, `--hl` #FF6A4D untuk isi logo & sorotan grafik. Gelap: ink navy (#141B2D/#1D2640), mint `--c2` #8EE3C8, hot pink `--acc` #FF3D8B. Status ok/warn/crit/info dan aging disesuaikan agar tidak bentrok dan tetap terbaca. Rel kiri `--rail` mengikuti latar tapi sedikit beda (terang #F6F8F9, gelap #232D4B), logo: garis 30%, isi 10%. Layar loading mengikuti tema pengguna. (2) **Login baru** (`src/ui/login.js` objek `Lumos`, `src/ui/login.css` semua di bawah `#login`/`html.lm-on`): mode **tongkat** (bawaan; WebGL, ayun/Enter menyalakan → form muncul, Nox menyembunyikan, suara sintetis) dan mode **kucing** (memakai mesin kucing SKM: `mulaiKucing`, `kucingSedih`, lompat senang saat berhasil) + suara kucing asli CC0 yang ditanam (`src/ui/rekaman-kucing.html`, 7 rekaman WebM/Opus base64, hash dicek tes). Pilihan mode & suara diingat (`skm-login-mode`, `lumos-suara`). Login selalu gelap. Huruf mantra `SKM Mantra` (IM Fell English Italic, subset, OFL) ditanam; tidak ada panggilan ke luar (cadangan Freesound dibuang). Pesan salah/terkunci/sesi berakhir di `.lm-note` (warn/crit/info). Saat berhasil: kilat `#lmflash` → loader → aplikasi; mesin login berhenti (`Lumos.tutup`, WebGL dilepas). (3) **Dibuang**: kucing kerumunan mengintip di HP + penyesuaian keyboard HP (`intipK`, `KR_*`, `kbSet`, CSS `.kb`). Server tidak berubah selain VERSI. Script penerima & database tidak berubah.

**v5.6.1** (patch, 12 Des; masukan uji pengguna): (1) Menu kiri desktop: hover tidak lagi membuka; **klik logo** (`#railLogo`, tombol) membuka/menutup; menutup juga saat memilih menu, klik di luar rel, Esc, atau fokus keluar. Kunci menu tetap. (2) Rel tertutup (82 px): ikon + label pendek `MENU_PENDEK` (Dash, Kontrak, Perhatian, Antrian, Laporan, GSheet, Aturan, Users, Role, Sistem; Kunci, Keluar); kursor di ikon → tooltip nama lengkap (`#railTip`, posisi fixed). (3) Ikon Tahap & aturan: `tune` (tuas), bukan `gear` (mirip ikon matahari). (4) Google Sheet di HP: baris target mulai terlipat (bila belum pernah dipilih), sel `.hp-x` tetap tersembunyi di tampilan kartu, sel aksi `.gakt` satu baris tanpa label. Server tidak berubah selain VERSI.
**v5.6.0** (12 Des; permintaan pengguna: mulai dari nol dengan data asli, semua file SKM di satu folder): (1) Folder **si_SKM** di My Drive (id di Script Property `FOLDER_SKM`, dibuat lagi bila hilang/di Sampah). `Repo.buatDatabase` dan `Repo.bukaFile` (LOG/ARSIP) langsung memindah file baru ke situ; `folderBackup_` membuat folder **Backup** / **Laporan** di dalam si_SKM (Tahunan tetap di dalam Backup); pulihkan backup menyalin DB langsung ke si_SKM. `setup()` menjalankan `rapikanFolder_()` setelah migrasi: DB, semua `FILE_*`, folder `BACKUP_FOLDER` & `LAPORAN_FOLDER` dipindah ke si_SKM (nama folder lama tidak diganti). File sementara xlsx tetap langsung ke Sampah. Proyek Apps Script tidak dipindah. (2) Reset: `resetSKM()` = coba (log daftar saja). `resetSKMSekarang()` (di bawah kunci): buat si_SKM baru + `uji_lama_<yyyy-MM-dd HHmm>` di dalamnya; pindahkan folder si_SKM lama (diganti nama `si_SKM_lama`, isinya ikut), DB, file FILE_*, folder backup/laporan yang belum di dalam si_SKM lama, dan spreadsheet milik akun bernama `SKM_…` yang langsung di My Drive; **tidak ada yang dihapus**. Lalu `deleteAllProperties()` (FOLDER_SKM baru disimpan lagi), semua pemicu proyek dihapus, cache dikenal dibuang (tab/hdr/idx/n, n:<file>:<tab>, feed:, snap, dash7, infoTabs, bulanLog). Berikutnya `setup()` → database baru, admin awal, 3 pemicu. (3) Sesi terikat database: sesi menyimpan `d` = DB_ID; `userSesi_` menolak sesi dari DB lain → setelah reset/pulihkan semua harus login ulang. Sesi buatan versi lama (tanpa `d`) juga berakhir sekali saat v5.6.0 dipasang. (4) Kunci cache laporan menyertakan DB_ID. Skema tetap 11; script penerima tetap v4.

**v5.5.1** (patch, 11 Des; laporan pengguna: login di HP & desktop "Server sedang sibuk" terus, padahal hanya 1 pengguna): (1) Login: password dicek dulu tanpa kunci; password benar → kunci ditunggu ≤ 5 dtk untuk mencatat LoginTerakhir/log, bila kunci dipegang proses lain login tetap berhasil (catatan login dilewati sekali, ditulis ke console). Password salah / akun nonaktif / terkunci tetap lewat kunci 20 dtk (hitungan salah password wajib tercatat). (2) `Repo.kunci` mencatat pemegang kunci di cache (`kunciOleh`: label + jam mulai; label dari aksi API, sinkron otomatis, scan pagi, tugas harian, pindah arsip, setup(), migrasi). Pesan SIBUK kini menyebut pemegangnya, mis. "Server sedang sibuk (sedang dipakai: sinkron otomatis, sudah 1 menit 35 detik)". (3) Layar login mencoba ulang sendiri 2× (±2,5 dtk) saat SIBUK, tombol "Menunggu server…". Penyebab kunci tertahan belum diketahui: v5.5.1 dibuat supaya login tidak terhalang dan penyebabnya terlihat. Skema tetap 11, script penerima tetap v4, hanya Code.gs.

**v5.5.0** (minor, 11 Des; Mockup UI4 rev 1 bagian 1–12 di-build, jawaban Q1–Q6: Q1 75%, Q3 label dibiarkan + saran, Q4 autosave, Q5 lonceng tetap di kepala HP): (1) Aging satu skala: `kelasAging(h, batas)` → fresh/stale/cold; stale mulai `ceil(batas × AGING_MENDEKATI_PERSEN/100)` (Config baru, bawaan 75, batas 50–95); `agingInfo(b)` memilih BAST dengan rasio h/batas tertinggi → tabel, kartu HP, donut (3 potong Aman/Mendekati batas/Lewat batas), Tim per PIC, chip cepat (lewat/dekat/aman) memakai satu hitungan. `AGING_BATAS` tidak dipakai lagi. (2) Config tanpa migrasi: `config.simpan` menambah baris bila belum ada; `daftarConfig_()` mengisi bawaan dari CONFIG_AWAL; aksi baru `config.list` (izin pengaturan.kelola). (3) Tanggal seragam `tglId()` ("11 Des 2026") & `wkt()` ("Hari ini 17:50", "Kemarin", "7 Des, 09:21", + tahun bila beda) di semua UI (tampilan saja). (4) Beranda: grafik tahap tanpa sorotan bawaan, angka di atas batang, "Takeout · CLOSE bulan ini", versi HP batang mendatar; Update SI berwarna (tahap/kendala/belum) + legenda; Perlu Perhatian dengan tombol aksi (Atur PIC ▾ via menuAksi, Periksa, Lengkapi, Isi nama, Tinjau); grup sinkron "Sheet unit: perlu dicek" berkalimat (`kalAlarm`). (5) Tahap & aturan: autosave (Menyimpan… / Tersimpan ✓ HH:MM / Gagal · Coba lagi), saran huruf besar (Ubah/Biarkan, diingat per akun), kolom BAST berjalan + total, Referensi sub-tab, Config per kelompok dengan isian bertipe. (6) Kontrak: catatan tab, Reset filter, bar pilih hanya bila ada centang, chip kendala oranye, kartu HP nomor dipotong tengah; detail: chip kelengkapan bisa diklik, stepper ringkas HP, catatan DIRECT/INDIRECT ke ⓘ, riwayat 1 entri ringkas, kalimat PUTUS_NOTIF + "selengkapnya". (7) Google Sheet: "Dicek … · tak berubah" / "Terakhir menulis …", tombol "N alarm ›", detail target rapat, `riwayatSinkron()` menggabung putaran tanpa perubahan; Antrian chip status + menu ⋯. (8) Laporan: KPI 3+3 (Kontrak terdaftar + rincian `ringkas.terdaftar` {open, close, cancel, arsip} yang menjumlah = totalKontrak; Masuk; BAST Done; Selesai (CLOSE); Nilai selesai; Keluar dari FF), rata-rata jadi kalimat, "Belum ada kontrak selesai di <periode>.", kolom kosong disembunyikan tanpa catatan, sumbu Y kelipatan 1/2/2,5/3/5/10, `seri.impor` → tanda "impor awal" (masuk sebelum RATA_MULAI ≥ separuh), kendala penutup ditulis angka + chip "berakhir di arsip" (juga di xlsx). (9) Users chip 0 redup; Sistem: email pemilik sekali, `TAB_LABEL`, kartu tidak memanjang; Beres-beres: Lingkup hanya bila ada Alias PIC, "tanpa dobel", SO/MI terpilih gelap + ✓. (10) HP: kepala 1 baris (salam pendek, Cari, lonceng, akun; tema di Lainnya), menu bawah berlabel + angka Perlu Perhatian, 4 kartu ringkasan 2 kolom (Close bulan ini di bawah grafik), tombol Kontrak berlabel, tab digeser dengan pudar, kendala Laporan 1 baris per jenis. Skema tetap 11, script penerima tetap v4, hanya Code.gs.

**v5.4.1** (patch, 11 Des; review UX putaran 2 dicek ke kode, paket A disetujui "gas"): (1) Menu kiri tetap mendorong isi, tapi isi tidak bergeser saat kursor membidik: terbuka bila kursor berhenti ±220 ms di menu, menutup bila kursor di luar menu dan diam ±650 ms (setiap gerak/klik mengulang jam), atau kursor keluar jendela. (2) `.ktools` z-index 25 → panel Filter di atas bar "Centang kontrak…" (z 20). (3) Drawer desktop: `.dbody` overscroll-behavior contain + roda mouse di kepala/latar drawer tidak menggulir halaman. (4) Server `luarFFKontrak_(kid, nama)`: baris kontrak di sheet yang kolom penandanya bukan FF (notif PINDAH_UIC terakhir per sheet, kecuali Selesai OTOMATIS dan kecuali sheet itu masih punya baris FF di DataUnit) → `sheet.kontrak.luarFF` & `target.posisi.luarFF`; tab Sheet unit & kartu "Tampil di sheet unit" menulis "ada di tab … baris N, tapi <kolom> = \"X\" (bukan FF) → SKM tidak menulis baris ini". (5) "(direct customer)" di detail dihapus. (6) `isiKosongSheet_(f, v)`: "-", "–", "—", "N/A", "#N/A", "null", "kosong", "TBD", dan NILAI Rp 0/bukan angka tidak dipakai di `sheet.ringkas` (Bisa dilengkapi). Bisa dilengkapi: tidak ada yang tercentang dulu, tombol "Salin ke SKM (N dicentang)" mati bila 0, baris "kosong → nilai (dari sheet)" (NILAI dalam Rp). (7) Beres-beres: keluar di tengah → "Dihentikan · X dilengkapi · Y dilewati · sisa N kontrak" (ikon netral), judul layar akhir di tengah. (8) Warna aging kartu HP & kartu Beres-beres memakai batas tahap (sama dengan tabel). (9) Subjudul Tahap & aturan tanpa "Nilai Push". (10) HP: Pencarian punya tombol × (Esc di laptop), petunjuk ↑↓/Enter/Ctrl+Enter disembunyikan (`.dsk-k`), chip tahap di hasil Pencarian pindah ke bawah nama; grafik Laporan tergulir ke bulan terbaru; `rpShort` < 1 jt → "Rp 0"/angka penuh; ID kontrak di kepala detail tidak patah. Skema tetap 11, script penerima tetap v4, hanya Code.gs.

**v5.4.0** (Mockup UI3 rev 2, 11 Des; jawaban Q9–Q12, Q1–Q8 ikut usul): rapikan tampilan. (1) Teks bantu panjang → ikon ⓘ (`tip()`, hover/sentuh); banner penjelasan Perlu Perhatian & Antrian ditutup dengan **Mengerti** (diingat per akun di `UIPREF_<username>.x`, lalu ⓘ di judul); data kosong seragam "Belum diisi" / "Belum ada PIC" / "Kosong"; menu "Pengaturan" → **Tahap & aturan**; Users "Akun tim SI". (2) Perlu Perhatian: grup tetap (merah → kuning → biru), 5 baris + "Lihat N lagi", grup bisa dilipat (diingat per akun), angka merah di menu = jumlah **kontrak** unik. (3) Beranda: kartu **Perlu tindakan** (ganti Kualitas data). Lonceng hanya kabar: hal Perlu Perhatian/Perlu dilengkapi dicatat diam (`Dibaca = RINGKAS`), tiap orang dapat **1 notif "Ringkasan pagi"** per hari (jumlah kontrak baru masuk Perlu Perhatian / tanpa PIC / perlu dilengkapi); klik → Perlu Perhatian (Milik saya bila punya alias PIC). (4) Detail kontrak: menu ⋯ (Salin nomor, Pindah unit, Arsipkan); Update detil **tersimpan otomatis** (3 dtk setelah berhenti mengetik, keluar kotak, atau Ctrl+Enter; status "Tersimpan ✓ jj:mm"); ganti PIC → toast **Batalkan** 8 dtk (Log mencatat 2 baris); Riwayat berupa kalimat. (5) Laporan dibuat langsung saat dibuka dan 0,5 dtk setelah periode/filter berubah (hanya hasil permintaan terakhir dipakai), pilihan terakhir diingat per akun, filter dilipat, kartu kosong disembunyikan, grafik selebar konten. (6) Tabel Kontrak: urut per kolom (bawaan Aging terlama), chip cepat utama + Lainnya, kolom Status hanya di tab Semua/Arsip. (7) **Beres-beres data** (wizard satu kontrak per layar, hanya kolom kosong; Enter simpan & lanjut) dan **PIC sekaligus** (Satu PIC / Bagi rata: beban OPEN paling sedikit dulu; Batalkan). (8) HP ≤760 px: laci detail kepala kecil + tab menempel; tab Sheet unit berupa kartu; semua tabel `table.t` jadi kartu (label sel dari judul kolom, dipasang `kartuTabel()` lewat MutationObserver; Tahap & Kendala pola ringkas + ▾ lewat `data-rk`; Matriks izin tetap tabel dengan kolom Izin menempel); kartu `data-fold` (Sinkron otomatis, Riwayat sinkron, Matriks izin, kartu Sistem kecuali Backup) mulai terlipat dengan ringkasan satu baris, diingat per perangkat (`localStorage skm-fold`); kepala halaman satu baris, tab halaman turun baris. Server: `ui.pref` menerima `x` (pilihan tampilan kecil, ≤120 kunci); `scanHarian_` mengirim Ringkasan pagi. Tidak ada perubahan skema (tetap 11). Script penerima tidak berubah (tetap v4). Hanya Code.gs.

**v5.3.0** (Mockup UI2 rev 10, 11 Des): kucing login baru. Empat kucing (navy #1b3152, teal #1fb0a2, oranye #f2731f, kuning #f0bf2c) model badan bulat-tinggi, telinga kecil, mata putih besar + pupil, hidung, kumis. Bulu digambar sekali per halaman di canvas → PNG (`<image id="fur-…">` di `<svg id="kdefs">` di body, satu kucing per potongan `setTimeout`), tiap kucing memakai `<use>` + wajah vektor; gagal menggambar → bentuk polos. Svg kucing muncul pelan setelah bulu siap (`html.bulu`). Gerak: pegas berlapis (mata → kepala → badan), satu ticker `requestAnimationFrame` yang berhenti sendiri bila panggung hilang; napas, kedip acak, lirikan saat kursor diam; mode (`data-mood`): idle / malu (password, tutup mata) / intip (ikon mata: navy & teal buka) / sedih (cemberut + geleng) / senang (ancang-ancang + loncat). `prefers-reduced-motion`: tanpa gerak. HP (≤760 px) keyboard naik: kucing berjajar mengintip dari balik garis atas form (slot navy 56, oranye 150, teal 250, kuning 314 dalam viewBox 360×205; naik/miring/menunduk/melihat bergantian; kucing tepi hanya miring ke dalam), menggantikan kerumunan berebut v5.2.0. Kepadatan bulu: HP skala ≤ 2, rapat .7; laptop skala ≤ 2,6. Waktu gambar bulu (Chromium, diukur): laptop 1366 px DPR 1 ±0,25 dtk, 1440 px DPR 2 ±0,48 dtk; HP 390 px DPR 3 dengan CPU diperlambat 4× ±1,0 dtk, DPR 2 CPU 6× ±1,3 dtk (belum diukur di HP sungguhan). Hanya Code.gs.

**v5.2.1** (patch dari review tampilan oleh Claude lain, 11 Des): CSS `.sec` v5 (label bagian menu) dibatasi ke `.nav`/`.msheet` — dulu ikut mengubah bagian di tab Sheet unit (judul bertumpuk, kotak peringatan kosong, geser samping). Esc menutup panel notifikasi. Palet Cari langsung fokus (huruf pertama tidak hilang). Angka Perlu Perhatian: halaman = menu (grup yang tampil + masalah sinkron + data sheet berubah). Donut Umur di tahap: "kontrak ber-BAST" + baris "Tanpa BAST berjalan". Aging lewat batas tahap = merah (detail BAST & tabel Kontrak). Tab OPEN/CLOSE/Semua: keterangan (title) untuk kontrak parsial yang dihitung di OPEN dan CLOSE. Status sinkron: daftar target membawa `DilihatOtomatis`/`HasilOtomatis` dari putaran otomatis terakhir (Script Property `AUTO_TERAKHIR`); Dashboard menulis "Dilihat jj:mm · tak berubah" bila sheet dilewati karena tidak berubah. Hanya Code.gs.

**v5.2.0** (Mockup UI2 rev 9, 11 Des): login di HP (≤760 px). Keyboard belum naik: kucing berdiri seperti v5.0.5; tanpa fokus otomatis di HP. Kotak isian disentuh = keyboard dianggap naik (`.lgn.kb`; keluar dari kotak / tinggi layar terlihat kembali penuh = turun): panggung mengecil, kucing turun ke balik garis atas form lalu berebut mengintip — tiap kucing tegak, diputar pada titik di bawah garis, gerak pegas, tindakan acak sendiri (lihat / intip pinggir / nongol dikit / ngumpet / dorong), urutan depan-belakang berganti, kedip, mata ke tulisan (`kerumunan()` di `src/ui/app.js`); logo kecil + nama di atas kotak Username; judul "Selamat datang" disembunyikan selama keyboard naik. Password: semua kucing ke tempat tetap (susunan seperti berdiri tapi lebih rendah), diam total, mata tertutup; ikon mata: navy & teal naik sedikit, membuka mata. Salah: kucing berdiri, diam, cemberut (alis, tanpa goyang). Berhasil: keyboard turun, kucing loncat-loncat ±1,15 dtk, lalu layar logo; pesan salah lama dihapus saat berhasil. "Kurangi gerakan": kucing diam di posisi acak, tanpa loncat. Laptop tidak berubah. Hanya Code.gs.

**v5.1.0 dibatalkan** (10 Des): login HP kucing gantung dicoba lalu ditolak pengguna ("jelek"); aplikasi kembali persis ke v5.0.5.

**v5.0.5** (masukan pengguna, 10 Des): login — kucing mengikuti kursor walau kotak username aktif (fokus otomatis). Melihat ke tulisan username hanya ±1,5 dtk setelah mengetik, lalu kembali ke kursor. Password: tetap menutup mata / mengintip. Hanya Code.gs.

**v5.0.4** (masukan pengguna, 10 Des): keterangan lingkup di bawah salam Beranda dihapus (hanya tanggal). Angka 5 kartu Beranda **naik dari 0** (±0,9 dtk, format asli dipertahankan) saat Beranda dibuka lewat menu dan saat layar logo selesai; tidak saat data diperbarui diam-diam; mati bila prefers-reduced-motion. Kartu Google Sheet › **Sinkron otomatis** ditata ulang: kepala (judul, saklar, tombol "Jalankan sekarang"), 3 kotak status (Berikutnya, Terakhir, Hasil terakhir), 3 kolom sama lebar (Jam aktif, Kapan diproses, Dijalankan oleh) dengan teks lebih pendek; satu kolom di ≤1100 px. Hanya Code.gs.

**v5.0.3** (10 Des): label lingkup Beranda "Tim FF" → **"Tim SI"** (dan keterangan "ringkasan tim SI"). Teks lain (mis. Users "Akun tim FF", petunjuk script penerima) tidak diubah. Hanya Code.gs.

**v5.0.2** (masukan pengguna, 10 Des): grafik tahap — kotak angka (`.tt`) hanya saat kursor/fokus di batang (dulu batang bawaan selalu menampilkannya dan menutupi judul), ruang di atas grafik ditambah, badge lewat batas di atas batangnya. Menu kiri tanpa kunci: status hover disimpan (`railHov`) sehingga tetap terbuka saat shell digambar ulang karena pindah menu; tutup saat kursor keluar (klik di mana pun tidak lagi menutup menu). Semua `.spinner` (Memuat…) jadi logo kecil bergelombang (CSS mask, tanpa JS). Menu kiri terbuka 272 px (dulu 252) agar nama aplikasi tidak mepet. Hanya Code.gs.

**v5.0.1** (masukan pengguna, 10 Des): layar logo tetap di tengah saat memuat data; setelah selesai tulisan & garis kemajuan hilang, **logo terbang ke kiri atas** (FLIP ke `#side .brand svg.logo`, ±0,7 dtk), lalu halaman terbuka melingkar (clip-path) dari titik logo itu. Di HP (menu kiri tersembunyi) logo terbang ke pojok kiri atas lalu hilang. Gerak dikurangi (prefers-reduced-motion) → langsung tampil. Hanya Code.gs.

**v5.0.0 · UI5 — tampilan baru** (mockup UI rev 1 + koreksi & R7, 10 Des): seluruh tampilan dirombak, **fungsi & data tidak berubah**. Nama aplikasi **Status-Kontrak Manager** (`APP.NAMA`; Config `APP_NAMA` bernilai nama lama dibaca/diganti ke nama baru saat `setup()`), subjudul **Fulfillment-Service Integration**. Warna dari logo (navy #0F2A4A, teal #22C3B5); tema **terang (bawaan) / gelap** lewat `data-theme`, tidak mengikuti setelan OS. **Menu kiri pil**: tertutup 76 px (ikon; angka jadi titik merah), hover → terbuka 252 px dan **konten ikut bergeser** (tidak menimpa), tombol **Kunci** → tetap terbuka. **Pilihan tema & kunci disimpan per akun** (R7) di Script Properties `UIPREF_<username>` = `{tema, kunci}` lewat aksi `ui.pref` (tidak dicatat di Log; dikirim di `boot`/`login` sebagai `pref`); localStorage hanya salinan cepat. **Login**: panggung kucing (mata mengikuti kursor, tutup mata saat password, sedih bila gagal, lompat bila berhasil). **Layar logo** (logo terisi + garis kemajuan) hanya **setelah login** saat memuat data (bukan sebelum halaman login). Beranda: 5 kartu angka, batang per tahap (klik → Kontrak tahap itu; tahap penutup = CLOSE), donut umur kontrak OPEN (batas `AGING_BATAS`), tabel tim per PIC, kualitas data, UPDATE SI. Kontrak: tab status + jumlah, panel **Filter** (PIC, Kendala, Kelompok UPDATE SI, UIC, Customer, Segment, Tahap), chip filter aktif + Reset, **40 kontrak per halaman** + nomor halaman + kotak "Ke"; centang semua = halaman yang tampil. **HP (≤760 px)**: menu bawah mengambang (Beranda, Kontrak, Perhatian, Laporan, Lainnya → lembar menu), daftar kontrak sebagai kartu. Huruf **tertanam base64** (Poppins 400–700 + "SKM Simbol" & "SKM Mono" = subset DejaVu untuk panah/✓/≤ dan kode), tanpa Google Fonts; ikon SVG garis (`IS` di `src/ui/icons.js`). Lapisan gaya baru `src/ui/ui5.css` (di atas `styles.css`). Skema tetap 11; script penerima tetap v4. Code.gs ±1,1 MB.

**v4.9.1 · F5.2** (mockup F5.2 rev 1 + jawaban P1–P12, 10 Des): **kontrak tanpa PIC disembunyikan** dari user tanpa izin `pic.atur` (MASTER biasa & VIEWER); ADMIN dan MASTER ber-Atur PIC tetap melihatnya. Disaring **di server** (data tidak dikirim ke browser): `data.muat`/boot (`saringSnap_`), `data.perubahan` (`saringFeed_`: bundle kontrak yang tersembunyi diganti `hapus:[kid]` → browser menghapusnya; bila sedang dibuka, panel detail ditutup + pesan "tidak lagi ber-PIC"), `export.kontrak`, `arsip.cari`; akses langsung (`kontrak.op`, `kontrak.riwayat`, `arsip.buka`, `arsip.reopen`, `antrian.alias`, `target.posisi`, `sheet.kontrak`) → `TIDAK_ADA` "Kontrak tidak ditemukan atau belum ber-PIC." UI: chip/filter "Tanpa PIC", kartu Beranda & kelompok Perlu Perhatian "Kontrak tanpa PIC" hanya untuk `pic.atur`; kontrol PIC tetap terkunci tanpa `pic.atur` (P12). Beranda MASTER biasa menghitung semua kontrak ber-PIC, bukan hanya miliknya (P11). PIC ditunjuk → kontrak muncul pada tarikan berikutnya; PIC dikosongkan → hilang (P5, P7). MASTER yang mendaftarkan kontrak = PIC-nya (P6, sudah sejak sebelumnya: `kontrak.buat` tanpa `pic.atur` → PIC = alias). **Laporan tetap menghitung semua kontrak** (P2); baris tanpa PIC tampil tetapi tidak bisa dibuka (P10). Tidak disaring: Laporan, Log audit (ADMIN), saran "mirip" di Antrian. **Rata-rata hari Laporan** (pengurusan BAST = masuk SKM → Sertim AR, per tahap, kendala; P8, P9) hanya untuk kontrak dengan `CreatedAt` ≥ Config **`RATA_MULAI`** (awal `2027-01-01`; kosong = semua; divalidasi yyyy-mm-dd), karena data 2026 diimpor via Excel. KPI menulis "dihitung mulai dd/mm/yyyy" bila belum ada kontrak. **Skema 11**: migrasi hanya menambah baris Config `RATA_MULAI`. Script penerima tetap v4.

**v4.9.0 · F5.1** (mockup F5.1 rev 1 + jawaban T1–T4, 10 Des): **PIC pindah ke yang mengupdate kontrak.** Operasi dari **detail kontrak** (`data.ambil = true`; `kontrak.ubah` termasuk Update detil/UIC/data, `order.*`, `kendala.pilih/buka/tutup`, `bast.tambah/ubah/tahap`, `alias.tambah`, `kontrak.unarsip`; Salin ke SKM di tab Sheet unit; `arsip.reopen`) yang benar-benar mengubah sesuatu → `KD.picAmbil(k, ctx)`: PIC = Alias PIC pengubah bila pengubah bukan role ADMIN, punya Alias PIC, bukan PIC sekarang; kontrak **tanpa PIC** hanya diambil pemilik izin `pic.atur`. Dicatat log `PIC_OTOMATIS` (PIC lama → baru, "otomatis: <nama> mengubah kontrak"); log op itu tidak diberi catatan "bantu"; tanpa notif ke PIC lama (pengubah = PIC baru, jadi juga tanpa notif PIC_DITUGASKAN). Tidak memindah: `kontrak.pic` (atur PIC), form dengan PIC diubah manual (`out.picManual`), arsip, buat, verifikasi, dan jalur tanpa tanda detail: tombol lonceng notif (Salin, Ikuti sheet/pindah unit, Buka kembali → modal dengan `luar`), Perlu Perhatian (salin dari sheet, penerima AR, Lengkapi), Antrian, Gabungkan, centang banyak, sinkron, upload/import. Tanpa banner "milik siapa" (T1) dan tanpa tombol Kembalikan (T2); pesan bawah ditambah "PIC kontrak ini sekarang Anda". T3: MASTER tanpa `pic.atur` yang mengubah kontrak tanpa PIC → PIC tetap kosong (penugasan PIC awal oleh ADMIN / MASTER ber-Atur PIC). `IZIN_TAMBAHAN` + `pic.atur` (Users › izin tambahan "Atur PIC"). T4: filter **Diarsipkan** untuk semua user; `kontrak.unarsip` cukup `kontrak.update` (semua MASTER boleh mengembalikan arsip Selesai/Dobel/Batal); Arsipkan tetap `kontrak.arsip`. ctx KD membawa `role`. Database tidak berubah (skema 10). Script penerima tetap v4.

**v4.8.1** (hasil uji F5, 8 Des): kartu Laporan jadi 7, urut: Kontrak terdaftar (= masuk) · Kontrak OPEN (akhir periode) · BAST Done · Kontrak CLOSE (= selesai, Sertim AR) · Kontrak CANCEL (`ringkas.batal`/`nilaiBatal`: keluar karena kendala CANCEL atau arsip lama berjenis Batal) · Rata-rata pengurusan BAST (= masuk → Sertim AR, sama dengan rataLama) · Nilai kontrak CLOSE. Kartu kendala & keluar lainnya dihapus (data tetap di tabel/daftar/xlsx). Tabel Kendala per jenis (layar + xlsx) urut sesuai Pengaturan › Kendala (Urutan), jenis tak dikenal di akhir. xlsx Ringkasan menambah baris Kontrak cancel + nilainya.

**v4.8.0 · F5** (mockup F5 rev 1 disetujui + jawaban T1–T7, 9 Des): menu **Laporan** (izin `export`, semua role bisa melihat semua PIC): periode Tahunan / Triwulan Q1–Q4 / Bulanan / Pilih bulan (≤ 36 bulan, lintas tahun), filter PIC / Segment / Populasi / Customer; dihitung di server dari data aktif + file arsip tahun ≥ awal periode (`src/shared/lap.js`, aksi `laporan.buat`, simpan cache 6 jam; Log LAPORAN). Definisi: **masuk** = tanggal paling awal dari CreatedAt / BAST.TglTahapMulai / RiwayatTahap.Masuk; **selesai = Sertim AR** (T1): kontrak CLOSE dengan tanggal TglSertimAR (BAST hidup, terakhir) di periode; **CLOSE tanpa tanggal Sertim AR tidak dihitung selesai** (T2), ditampilkan sebagai catatan; **keluar** = diarsipkan bukan karena selesai (CANCEL/kendala arsip, pindah unit, dobel); OPEN akhir periode, lama pengurusan (rata & median), BAST Done, kendala dibuka/selesai, rata-rata hari per tahap (RiwayatTahap), per PIC/segment/populasi/jenis customer/10 customer, daftar selesai/masuk/OPEN/keluar (klik → detail, termasuk arsip). Grafik masuk vs selesai per bulan (per minggu bila periode ≤ 95 hari). **Unduh xlsx** (13 tab, `laporan.unduh`) dan Cetak/PDF (CSS print). Tanpa format laporan tahunan khusus (T3). **Export xlsx** di Kontrak (`export.kontrak`: hasil filter / semua aktif / termasuk arsip; tab Kontrak 29 kolom + opsional BAST, SO-MI, Kendala, Riwayat tahap; Log EXPORT) dan Log audit (`log.export`, ≤ 60.000 entri sesuai filter). **Backup** (Sistem, izin user.kelola): salinan file SKM_DB ke folder Drive SKM_Backup, otomatis tiap BACKUP_HARI (MINGGU) jam BACKUP_JAM (2) lewat pemicu harian `tugasHarian`, manual (Backup sekarang), simpan BACKUP_SIMPAN (8, 3–30; manual ikut dihitung, kelebihan → Sampah Drive) (T6); gagal → notif BACKUP_GAGAL ke admin + coba lagi 1 jam (`backupUlang`); **Pulihkan** (admin, ketik PULIHKAN; T5): DB sekarang diganti nama `…_sebelum_pulih` dan dipindah ke folder backup, salinan disalin jadi SKM_DB baru, meta FILE_/BACKUP_/LAPORAN_ dipertahankan, semua sesi berakhir. File SKM_LOG tahun lalu & SKM_ARSIP (setelah arsip tahun itu lengkap) dibackup sekali ke SKM_Backup/Tahunan. **Laporan tahunan otomatis** tiap Januari untuk tahun lalu (T7): Google Sheet SKM_Laporan_<th>_Tahunan di folder SKM_Laporan + notif LAPORAN_SIAP (tombol Buka file di Drive); manual dari editor: `buatLaporanTahunan`. Skema 10: Config BACKUP_HARI, BACKUP_JAM, BACKUP_SIMPAN; pemicu harian dipasang oleh migrasi/setup. Ctrl+K: Laporan, Export kontrak, Backup sekarang. **Belum dibangun:** usulan T4 "PIC pindah ke user yang update terakhir" (perubahan perilaku; menunggu konfirmasi + mockup).

**v4.7.2** (hasil uji v4.7.1, 7 Des): kendala yang mengarsipkan (mis. CANCEL) bila UIC otomatis tidak bisa ditentukan (Segment kosong / pilih manual) → jendela konfirmasi wajib pilih UIC (`kendala.pilih` data.UIC; COMM-X ikut mengisi Segment X bila kosong & X ada di Ref_Segment); tanpa UIC ditolak ("Pilih UIC untuk kendala …"). Kontrak diarsipkan: PIC tampil sebagai teks, Kendala/UIC sebagai label (terkunci); bilah centang untuk kontrak diarsipkan hanya **Kembalikan ke aktif (N)** (op `kontrak.unarsip` per kontrak + keterangan); PIC/UIC massal hanya ke kontrak aktif.

**v4.7.1** (masukan 7 Des): Pengaturan › Kendala kolom "Aktif di kontrak" (angka) diganti **Dipakai kontrak** = tanda *Masih dipakai · N ›* / *Tidak dipakai*; klik → menu Kontrak dengan filter baru **Kendala aktif** (status Semua juga memuat kontrak yang diarsipkan karena kendala). Mematikan Aktif kendala yang masih dipakai → peringatan + daftar kontrak (Batal / Lihat di menu Kontrak / Tetap nonaktifkan); kendala di kontrak itu tidak ditutup.

**v4.7.0** (keputusan pengguna 7 Des atas usulan F4b.3; tanpa mockup baru atas permintaan "kerjakan, lalu saya uji semua"): **daftar kendala bawaan** = REV_KONTRAK, REV_DOKUMEN, RETURN_CUST, KENDALA_CUST, KONTRAK_PERPANJANGAN (SO-SLAM, "Butuh BAPL/BAPLA", arsipkan), AO_SID ("AO_SID NOK", COMM-[segment]), CANCEL (COMM-[segment], arsipkan); "Kendala Lainnya" dihapus dari bawaan (teks kendala tak dikenal saat import data lama → Kendala Sisi Customer). Migrasi sekali `F4B3_DATA`: kode LAINNYA berlabel *Perpanjangan* → KONTRAK_PERPANJANGAN (catatan kendala ikut), detil/arsip Perpanjangan & arsip CANCEL diisi bila kosong, AO_SID/CANCEL ditambah bila belum ada. **Kontrak batal = kendala CANCEL**: keterangan wajib di jendela konfirmasi (jadi Update detil), UIC COMM-[segment], arsip jenis KENDALA (ditulis sekali, tetap tersimpan, bisa dibuka lagi). **Arsip manual hanya untuk kontrak CLOSE (Selesai)**; kontrak **dobel → Gabungkan ke kontrak lain** (nomor + nomor lamanya jadi alias kontrak tujuan, sumber GABUNG; kontrak dobel diarsipkan Dobel "Digabung ke …"; pencocokan sheet: nomor yang dipakai kontrak Dobel → kontrak tujuan). **Ikuti sheet = pindah unit**: op `kontrak.pindahUnit` (UIC ≠ SO-FF, keterangan wajib) → arsip jenis PINDAH ("Pindah unit ke X — ket"); sinkron menulis sekali hanya **UIC (nilai benar)** dan **UPDATE SI kosong**, juga pada baris di luar filter FF (kolom lain & TGL_UPDATE tidak disentuh; jejak sel mencegah tulis ulang); **Buka lagi** oleh PIC → UIC SO-FF. **Pencarian** (Kontrak & Ctrl+K) juga menampilkan nomor Antrian berstatus DIABAIKAN / BUKAN_FF (`arsip.cari` → `antrian`), dengan **Kembalikan ke Antrian** (`antrian.buka`, izin kontrak.daftar, Log BUKA_ANTRIAN; juga di kotak Sudah diproses). **Perkiraan durasi** Cek/Update/Update semua: dari durasi sebelumnya per sheet (localStorage browser itu, rata-rata bergerak), selain itu rata-rata sheet lain, selain itu bawaan 15/25 dtk; tampil "±N dtk lagi · selesai ±jam" + kotak progres kanan bawah di halaman lain (proses berjalan selama tab SKM terbuka). Skema tetap 9; script penerima tidak berubah.

**v4.6.1** (perbaikan dari uji F4b, 7 Des): tombol & jendela yang memanggil server menampilkan "Memproses…" dan menolak klik berulang; detail kontrak urutan **1 Kendala (kiri) · 2 UIC (kanan) · 3 Update detil**, kendala boleh dipilih walau Update detil kosong (keterangan kendala = Update detil saat itu); ikon salin di setiap nomor kontrak; tombol Arsipkan massal hanya untuk yang belum diarsipkan; **Nilai kontrak dari sheet = jumlah nilai semua baris milik FF dengan nomor yang sama** (Antrian, potret DataUnit, Data kontrak berubah); Antrian menyimpan & menampilkan **UIC di sheet** (kolom UIC + kolom penanda FF di baris itu, tanda "bukan FF?"); Riwayat kontrak dimuat ulang setelah perubahan tersimpan.

**Perubahan v1.22** (build F4b.2 v4.6.0, `mockup/f4b2.html` rev 1)
- **UIC otomatis per jenis kendala** (`Ref_Kendala.UicOtomatis`: kode UIC, `COMM-SEG` = COMM- + segment kontrak, `MANUAL`): diterapkan saat kendala dipilih (dropdown Kendala); kendala ditutup → SO-FF. Segment kosong pada COMM-SEG → UIC dipilih manual; memilih UIC COMM-X saat Segment kosong ikut mengisi Segment X. `Ref_Kendala.DetilOtomatis` mengisi Update detil; `Ref_Kendala.Arsipkan` mengarsipkan kontrak (`Kontrak.JenisArsip = KENDALA`). Bawaan: Revisi Kontrak, Kendala Sisi Customer, AO_SID → COMM-SEG; Revisi Dokumen, Return Customer → SO-FF; Kendala Lainnya → MANUAL; **Kontrak Perpanjangan** (baru) → SO-SLAM, "Butuh BAPL/BAPLA", arsipkan. UPDATE SI: `Kontrak Perpanjangan; Butuh BAPL/BAPLA`.
- **Arsip**: (1) otomatis CLOSE > 90 hari ke file arsip tahunan (tetap); (2) manual dengan alasan Selesai / Dobel / Batal (`JenisArsip`, catatan wajib untuk Dobel/Batal; data lama: CLOSE = Selesai, lainnya = Batal), juga dari tabel untuk beberapa kontrak; (3) karena kendala. Arsip Selesai & karena kendala: nilai akhir ditulis **sekali** ke sheet (status `ARSIP_DITULIS` sesudahnya, lewat jejak sel); Dobel/Batal dilewati. Arsip karena kendala dibuka lagi oleh pemegang `kontrak.update` (**Buka lagi**): kendala selesai, UIC SO-FF, Update detil kosong. Diarsipkan → notif terbuka kontrak itu hilang; notif "ditandai FF lagi" juga untuk kontrak diarsipkan.
- **Nomor mirip**: nomor baru dari sheet yang sama dengan nomor terdaftar bila semua karakter selain huruf/angka diabaikan → Antrian status `MIRIP` (KontrakID = kontrak yang mirip) + notif; **Samakan** (antrian.alias) / **Beda** (antrian.beda → BARU, tidak ditanyakan lagi).
- Tabel Kontrak: tombol salin nomor, **Arsipkan…** untuk yang dicentang. Detail: UIC & Kendala di atas Update detil. Pindah tahap maju tanpa keterangan (mundur tetap wajib). Nilai kontrak bertitik ribuan di form & tab Sheet unit. Daftar dari Antrian dengan PIC → notif PIC.
- Skema 9 (hanya menambah): Ref_Kendala `UicOtomatis, DetilOtomatis, Arsipkan`; Kontrak `JenisArsip`. Migrasi data sekali `F4B2_DATA`. Script penerima tidak berubah (v4).

**v4.5.1** (perbaikan): nomor/kontrak yang punya baris milik FF dan baris unit lain di sheet yang sama tetap dianggap milik FF (tidak ditutup BUKAN_FF, tidak PINDAH_UIC); dialog "Ikuti sheet" menawarkan semua UIC termasuk yang nonaktif dan nilai dari sheet.

**Perubahan v1.21** (build F4b.1 v4.5.0, `mockup/f4b1.html` rev 1)
- **Tanggal BAST Done** (`BAST.TglBastDone`) diisi saat BAST pindah ke tahap `BAST_DONE`; **serah terima AR** (`BAST.TglSertimAR`, `BAST.PenerimaAR`) saat pindah ke tahap penutup. Browser mewajibkan isian; bila operasi datang tanpa tanggal (impor/API) dipakai hari ini. Bisa diubah lewat Ubah BAST (tercatat di Riwayat).
- **UPDATE SI**: tahap BAST Done → `BAST DONE tanggal dd/mm/yyyy` (ada kendala: `Kendala; BAST DONE tanggal dd/mm/yyyy`); kontrak CLOSE → `BAST serah terima AR tanggal dd/mm/yyyy oleh Nama` (tanpa nama: tanpa "oleh …"). Update detil (bila diisi) tetap di belakang `; …`. Tahap lain tetap `Tahap; Update detil` / `Kendala; Update detil`. Beberapa BAST: tanggal dari BAST terbaru di tahap itu.
- **Update detil dikosongkan setiap pindah tahap** (bast.tahap dan reopen), isi lama dicatat `UPDATE_DETIL` "dikosongkan: pindah tahap". Tidak dikosongkan saat kendala dipilih/ditutup.
- **SO/MI disimpan persis seperti diketik** (`NoOrder` = teks asli, mis. `123456`, `MI.9800`); jenis dari awalan (tanpa awalan = SO); pencocokan daftar teks memakai jenis + nomor tanpa awalan, jadi data lama ("MI" + "9800") ditulis ulang, tidak dobel. Tampilan memakai `KD.teksOrder`.
- Tabel Kontrak: kolom UPDATE SI dihapus (kendala aktif tampil sebagai label di bawah tahap). Perlu Perhatian: **Nama penerima AR belum diisi** (kontrak CLOSE di data aktif).
- Skema 8 (hanya menambah): kolom BAST `TglBastDone, TglSertimAR, PenerimaAR` (juga judul kolom tab arsip ditambah saat pertama ditulis). Migrasi data sekali `F4B1_DATA`: tanggal kosong diisi dari tanggal masuk tahap (RiwayatTahap / TglTahapMulai), lalu UPDATE SI dihitung ulang; kontrak CLOSE yang sudah tertulis di sheet ditulis ulang sekali dengan rumus baru. Script penerima tidak berubah (v4).

**Perubahan v1.20** (build F4b v4.4.0, `mockup/f4b.html` rev 4)
- **Sinkron otomatis** (§8.1): pemicu waktu `sinkronOtomatis` tiap 15 menit (dipasang `setup()`), jam aktif `SINKRON_JAM` (bawaan 07:00–20:00) dan `SINKRON_HARI` (SETIAP/KERJA). Per target `Target.Otomatis`: **UPDATE** (menulis seperti tombol Update), **CEK** (hanya membaca), **MATI**. Sheet diproses hanya bila data kontrak di SKM berubah (`DATA_SEQ` vs `Target.SeqCek`), pencatat edit di sheet punya catatan baru (aksi penerima `edit`, sejak `Target.EditSejak`), status error/ditahan/tab baru, atau ≥ 6 jam sejak Cek terakhir. Satu putaran berhenti ±4,5 menit; sisanya di putaran berikutnya. Update manual/otomatis pada sheet yang sama tidak berjalan bersamaan (`SIBUK_<id>`). Riwayat mencatat Oleh `otomatis`.
- **Sheet baru** (dan target lama saat migrasi) mulai **Cek saja** selama `CEK_SAJA_HARI` (2) hari; setelah itu admin diingatkan (notif MODE_CEK), mode tidak berubah sendiri. Update manual selalu bisa, juga **Kirim ke sheet sekarang** per kontrak (`target.update` dengan `kid`).
- **Notifikasi lonceng** (§10.9, tab `Notifikasi`, satu baris per penerima, `Kunci` = identitas kejadian, tidak dobel): DIUBAH_LUAR (PIC + admin, dengan pelaku & waktu dari pencatat edit, atau rentang waktu), PINDAH_UIC (kolom UIC yang diisi SKM atau kolom filter FF berganti unit; aksi **Ikuti sheet** dengan keterangan wajib / **Tetap FF**), KEMBALI_FF (kontrak CLOSE atau arsip ditandai FF lagi; PIC + admin; aksi **Buka kembali** dengan keterangan wajib / **Tetap CLOSE**; tanpa reopen otomatis; pengecualian dari "CLOSE tanpa notif"), DATA_BERUBAH (PIC; **Salin ke SKM** / **Tidak perlu**), PERLU_PERHATIAN & PERLU_LENGKAP (PIC; kontrak tanpa PIC → pemegang `pic.atur`; dicek sekali sehari pada putaran pertama ≥ 07:00; sekali per kontrak per alasan; pemasangan pertama hanya satu RINGKASAN per penerima), PIC_DITUGASKAN (digabung bila diatur sekaligus), ANTRIAN_BARU (pemegang `kontrak.daftar`), SINKRON_ERROR, TAB_BERGANTI, MODE_CEK (admin = pemegang `target.kelola`). Notif hilang sendiri bila kondisinya beres; keputusan (`PUTUS:*`) membuat kejadian yang sama tidak muncul lagi. Kontrak CLOSE: notif terbukanya `AUTO_CLOSE`.
- **Data kontrak dari sheet** (§8.7, tab `DataUnit`, potret per Cek): data SKM dianggap tetap; isi kolom BACA (Customer, End customer, Judul, Nilai, Tahun, Segment, SO/MI) **dibanding Cek sebelumnya**; berubah → notif PIC. Cek pertama = titik awal; beda sejak awal hanya tampil di tab Sheet unit. Nilai sama bila selisih < Rp 1; SO/MI dibanding sebagai himpunan nomor.
- Detail kontrak: tab **Sheet unit** (posisi di semua sheet, isi kolom sekarang vs SKM + status + pelaku, data dari sheet, info tambahan, riwayat tulis). Perlu Perhatian: **Data kontrak berubah di sheet**, **Bisa dilengkapi dari sheet** (salin sekaligus).
- Halaman Google Sheet: kartu **Sinkron otomatis**, kolom **Kolom filter FF** (dropdown dari judul Cek terakhir `Target.DaftarJudul`, pratinjau sebelum simpan) dan **Otomatis** per sheet.
- Alarm PINDAH_UIC tidak lagi dibuat untuk kontrak CLOSE (UIC AR memang bukan FF).
- Tampilan: role STAFF ditampilkan **MASTER** (kode tetap STAFF); label kanan atas "ROLE · Nama".
- Skema 7 (hanya menambah): tab `Notifikasi`, `DataUnit`; kolom Target `Otomatis, CekSampai, DaftarJudul, EditSejak, SeqCek, TerakhirOtomatis`; Config `SINKRON_OTOMATIS, SINKRON_JAM, SINKRON_HARI, CEK_SAJA_HARI`; migrasi data sekali `F4B_DATA`. Script penerima **tidak berubah** (v4).

**Perubahan v1.19** (build F4a.3 v4.3.0, `mockup/f4a3.html`)
- Halaman Google Sheet = **daftar ringkas**: satu baris per sheet unit (nama, tab, update terakhir, hasil terakhir, status, Cek/Update/⋮); klik baris → detail & hasil terbuka di bawahnya, satu per satu (diingat per browser).
- **Cek semua / Update semua**: sheet aktif dikerjakan satu per satu dengan progres, status & durasi per sheet dan total; tab baru yang belum dikonfirmasi dilewati; yang gagal/ditahan tidak menghentikan yang lain; bisa dihentikan setelah sheet yang sedang berjalan.
- **Detail sel yang ditulis**: hasil Update membawa daftar sel (baris, kontrak, kolom, sebelum → ditulis) dengan tombol Salin.
- **Riwayat tulis per sheet** (log Push bulan ini & bulan lalu, terbaru dulu, maks 1000): ringkasan "hari ini N kali · M sel", saringan kontrak & tanggal, Salin.
- Tanpa perubahan skema dan tanpa perubahan script penerima.

**Perubahan v1.18** (build F4a.2 v4.2.0, `mockup/f4a2.html`)
- **UPDATE SI** menggantikan Kendala Umum/Kendala Detil dan aturan Nilai Push: ke sheet unit hanya ditulis **UIC** dan **UPDATE SI**. Isi UPDATE SI = `Kendala; Update detil` bila ada kendala aktif, selain itu `Tahap BAST; Update detil` (tanpa `; …` bila Update detil kosong; beberapa BAST → tahap paling belakang; parsial menunggu sisa lokasi → "Menunggu BAST lanjutan"; tanpa BAST → "Belum ada BAST"). Tab Nilai Push disembunyikan, datanya tetap.
- **Update detil** per kontrak (kolom `Kontrak.UpdateDetil`, maks 500 karakter, tiap perubahan dicatat `UPDATE_DETIL`).
- **Kendala**: satu kendala aktif per kontrak (kendala prioritas). Dibuka/diganti/ditutup lewat dropdown Kendala di samping UIC (jenis dari Pengaturan › Kendala; keterangan = Update detil). Kendala aktif tampil di bawah tahap sebagai penjelasan kenapa tahap tidak jalan; aging kendala tetap di Perlu Perhatian.
- **CLOSE → UIC AR**, dibuka lagi (reopen) → **SO-FF** (otomatis, tercatat ATUR_UIC).
- **Verifikasi dihapus**: import, upload, dan Antrian langsung dipakai dan ikut dikirim ke sheet. Daftarkan dari Antrian langsung membuat 1 BAST di tahap pertama; Update detil = keterangan update terakhir di sheet. Nomor yang pernah diabaikan di Antrian tidak dihitung lagi sebagai nomor baru.
- **Detail kontrak**: tab Detail (Proses di atas, Data kontrak di bawah) + Riwayat. Disembunyikan: Jenis dok, Populasi, Sumber, Jumlah lokasi (tampil hanya bila parsial), tabel SO/MI. SO/MI diisi sebagai daftar teks pisah koma; boleh ditandai **belum ditemukan** (`Kontrak.SOBelum`), dihitung terisi di Kelengkapan. FIELD_WAJIB bawaan: Customer, End customer, Tahun, Nilai, Segment, SO/MI.
- **Daftar kontrak**: kolom UPDATE SI & UIC, bar **atur PIC / UIC sekaligus** di atas tabel.
- **Wizard target**: field yang ditawarkan tinggal kunci, UIC, UPDATE SI, dan field BACA. Saat setup() pemetaan lama Kendala Umum (atau Kendala Detil) diubah menjadi UPDATE SI; field lama lain dibuang.
- **Script penerima v4**: aksi `ambil` membaca semua kolom dalam satu blok dan mengirim rincian waktu (buka, judul, data, rumus) yang tampil di hasil Cek/Update.
- Skema 6 (kolom Kontrak.UpdateDetil, Kontrak.SOBelum); migrasi data sekali (`F4A2_DATA`).
- v4.2.1: UPDATE SI kontrak tanpa BAST = "Sedang dikonfirmasi ke stakeholder terkait". Update detil disimpan 3 detik setelah berhenti mengetik, tombol Simpan, Ctrl+Enter, atau saat kotak ditinggalkan; panel yang digambar ulang mengembalikan kursor. Rincian waktu "di SKM" (baca database, rencana, simpan).

**Perubahan v1.17** (build F4a.1 v4.1.0, `mockup/f4a1.html`)
- **UIC** per kontrak (daftar di `Ref_UIC`: SO-FF, SO-SLAM, BILLCO, COMM-ENS, COMM-LBCS, COMM-GOS, AR, REVAS, …), boleh diubah semua staff, dikirim ke kolom UIC sheet. Kolom PIC sheet bukan PIC SKM.
- **Filter baris** per target (`FilterJudul` + `FilterTeks`, mis. UIC mengandung "FF"): hanya baris milik FF yang diproses. Kontrak SKM di baris non-FF tidak ditulis dan ditandai **pindah UIC**.
- **Terjemahan nilai** per kolom per sheet (`TargetNilai`), mis. kolom UPDATE SI Mansol punya daftar nilai sendiri.
- **Cek saja 1 panggilan** dengan script penerima v2 (aksi `ambil`, filter di sheet). Script v1 tetap jalan (3 panggilan).
- **Antrian**: nomor kontrak baru dari baris FF masuk antrian; didaftarkan (tanpa tahap awal, wajib verifikasi, keterangan update terakhir sheet ikut disimpan), dialiaskan, atau diabaikan dengan alasan.
- Kontrak yang masih perlu verifikasi tidak dikirim ke sheet. Kolom UIC berjudul tanggal (mingguan) dipetakan ulang manual.
- v4.1.1: daftar UIC aktif = SO-FF, SO-SLAM, COMM-ENS, COMM-LBCS, COMM-GOS, COMM-OLOS, AR (BILLCO, REVAS dinonaktifkan sekali lewat migrasi). Saran terjemahan diambil dari **daftar dropdown** kolom sheet (script penerima v3), nilai yang sama terisi otomatis, nilai SKM yang tidak ada di daftar ditandai **tidak tersedia di sheet** (sel dibiarkan, status info, bukan alarm). Nilai UIC baru bisa ditambah langsung dari wizard.
- v4.1.2: Cek saja di wizard (target yang sudah ada) memakai pengaturan wizard yang belum disimpan (filter, tab, terjemahan) sebagai **pratinjau** dan tidak mengisi Antrian. Setiap Cek tersimpan menutup otomatis nomor Antrian yang ternyata ada di baris unit lain (status BUKAN_FF).
- v4.1.3: panggilan ke sheet unit dicoba ulang sekali bila jawabannya bukan JSON atau HTTP 5xx; pesan galat memuat cuplikan jawaban. Hasil Tes koneksi, Cek saja, dan Update menampilkan rincian waktu (total, tiap panggilan ke sheet, sisa di SKM). Script penerima v3: info hanya mengirim nama tab (lebih cepat).

**Perubahan v1.16** (build F4a, `mockup/f4a.html`)
- Script penerima v1 langsung lengkap, termasuk pencatat edit manual (`pasang()`), supaya pemilik sheet cukup memasang sekali; catatan editnya dipakai SKM mulai F4b (§8.0).
- Sejak F4a, sel kolom FF yang diubah di luar SKM **tidak ditimpa** (dibandingkan dengan `JejakSel`) dan kontrak CLOSE yang nilai penutupnya sudah tertulis tidak ditulis lagi; temuan tampil di halaman Google Sheet dan Perlu Perhatian. Notifikasi lonceng ke PIC menyusul di F4b (§8.5).
- `TGL_UPDATE` hanya diisi tanggal hari ini bila ada kolom TULIS lain di baris itu yang ikut berubah; tidak dijejak. Format tanggal per target (`dd/MM/yyyy` bawaan).
- Izin `sinkron.jalankan` bisa diberikan per user (izin tambahan); `target.kelola` tetap lewat role.
- `JejakSel` menyimpan semua baris tempat kontrak muncul di tab itu (kolom `Baris`, dipisah koma) dan `KontrakID`; jejak tab lama dibuang saat tab bulan baru dipakai. `RiwayatPush` (tab `Push-yyyy-mm`) dan `SyncLog` (tab `Sinkron-yyyy-mm`) di file `SKM_LOG_<tahun>`. `Target` menambah `TabBaru`, `BarisHeader`, `NamaFile`, `AlarmTerakhir`. `DataUnit` dibuat di F4b.
- Config baru `KONFIRMASI_TAB_BARU` (TRUE).

**Perubahan v1.15** (review mockup F3, `mockup/f3.html`)
- Izin baru **`kontrak.import`**: Upload Excel (§11.0) dan Import data lama (§11.1). Bawaan hanya ADMIN. Admin bisa memberikannya ke user tertentu lewat **izin tambahan per user** (`Users.IzinTambahan`, centang di panel user) tanpa membuat role baru (§6, D19).
- Import data lama: aging BAST hasil import dihitung **mulai tanggal import**; baris berstatus BAST TAKEOUT / SERTIM AR **langsung CLOSE** saat diimport (TglClose = tanggal import) (§11.1).
- Dashboard dan Perlu Perhatian punya pilihan **Tim FF / Milik saya**. User yang punya Alias PIC tetapi tidak punya `pic.atur` (STAFF) dibuka dengan "Milik saya"; ADMIN dengan Tim FF (§5.6, §10).
- "Update 7 hari" di tabel tim diringkas server dari Log **sekali per jam** (boleh telat ≤ 1 jam) (§10).
- Log audit hanya untuk admin, dibuka dari Pengaturan → Sistem (sudah berlaku sejak F2 v2.0.1).

**Perubahan v1.14** (build F2)
- Kolom yang ditambahkan saat build: `Kontrak.TglClose`, `Kontrak.AlasanArsip`; `OrderInternal.Dihapus` & `BAST.Dihapus` (hapus = ditandai, baris tidak bergeser); `Kendala.CatatanSelesai`, `Kendala.Version`; `RiwayatTahap.KontrakID`. `RiwayatTahap` hanya ditambah: waktu keluar tahap = waktu masuk baris berikutnya (kolom `Keluar` tidak disimpan).
- ID turunan: BAST `K-000001-B1`, SO/MI `K-000001-O1`, kendala `K-000001-B1-K1` (ditentukan dari kontraknya, sama di browser dan server).
- Satu BAST dengan cakupan lokasi kosong dianggap mencakup semua lokasi kontrak; bila ada lebih dari satu BAST, cakupan kosong dihitung 0 (§5.4).
- Membuka aplikasi: data aktif ikut dalam panggilan `boot` (satu panggilan). Server menolak operasi bila versi kontrak di browser sudah lama (KONFLIK); browser mengembalikan tampilan dan memberi pesan.

**Perubahan v1.13** (hasil uji beban di akun FF, `docs/HASIL-UJI.md`)
- **Penyimpanan berlapis** (§4.3, D15): `SKM_DB` hanya berisi kontrak aktif (OPEN + CLOSE < 90 hari) dan indeks semua kontrak; kontrak CLOSE > 90 hari dipindah otomatis tiap bulan ke `SKM_ARSIP_<tahun close>`. Semua kontrak tetap bisa dicari lewat indeks dan **bisa dibuka kembali (reopen) walau sudah di arsip**.
- **Data aktif dimuat sekali ke browser** saat aplikasi dibuka; daftar, filter, cari, dan detail dikerjakan di browser. **Simpan optimis**: tampilan langsung berubah, simpan berjalan di latar; perubahan orang lain ditarik tiap ±30 dtk (§4.4, D16).
- **Log, RiwayatPush, SyncLog disimpan per bulan** di `SKM_LOG_<tahun>` (satu tab per bulan) (§4.3, D17).
- Bagian simpan yang dikunci dipersingkat (target ±1 dtk di server) (§12).
- **Tanpa pustaka dari CDN** untuk Excel: file dibaca di browser dengan pembaca zip/XML bawaan; template & laporan dibuat di server (§11.0, D18).

**Perubahan v1.12** (review mockup F2)
- **Upload Excel** masuk F2 (§11.0, D13): template SKM (tab Kontrak + SO_MI, dropdown dari Referensi) → pratinjau & periksa per baris → simpan. Import sheet FF format lama tetap F3.
- Kontrak tidak bisa dihapus, hanya diarsipkan dengan alasan; PIC sementara kontrak dari STAFF = staff itu; BAST-1 dibuat otomatis; koreksi nomor → nomor lama menjadi alias.
- Nomor lama (alias) tidak tampil sebagai kolom, tetapi ikut dicari. Hasil yang cocok lewat nomor lama diberi keterangan "Ditemukan lewat nomor lama …" beserta asal (koreksi/antrian/upload), waktu, pelaku, dan alasan; panel detail menampilkan penjelasan yang sama di atas (D14).

**Perubahan v1.11**
- Login tetap **username + password SKM** (tanpa login Google). Akuntabilitas dijamin lewat aturan di §6.2 (D11).

**Perubahan v1.10** (build F1)
- Tab `Log` menambah kolom `Hasil` (BERHASIL/GAGAL/DITOLAK); tab `Users` menambah `SesiVersi` (reset password, nonaktif, atau ganti role mengakhiri sesi aktif) dan `Version`; tab `_Meta` menyimpan versi skema dan riwayat migrasi.
- Izin Google (OAuth scope) dideteksi otomatis dari kode; manifest tidak mendaftarkan scope manual.
- Fungsi darurat `pulihkanAdmin()` dijalankan dari editor bila tidak ada admin yang bisa login.

**Perubahan v1.9**
- Aturan akun (§6.1): username bebas (NIK, nama, dll.), password diketik admin atau dibuat acak lalu wajib diganti, hapus user hanya bila belum ada aktivitas.

**Perubahan v1.8**
- Fase menjadi 7: F0, F1, F2, F3 (import dimajukan), F4a, F4b, F5 (§14).
- Cara kerja per fase: **mockup fase → disetujui → build hanya setelah pemilik bilang "build"** (§0).

**Perubahan v1.7**
- Jenis customer **BELUM TERDEFINISI** selama customer atau end customer masih kosong; kontrak masuk "data belum lengkap" (§5.7).
- Kolom NAMA PELANGGAN di sheet FF lama = **End customer** (§11).

**Perubahan v1.6**
- **Info selengkap mungkin:** SKM membaca kolom-kolom info dari setiap sheet unit (standar + kolom bebas) dan menampilkannya per kontrak di tab "Sheet unit". Beda data dan data kontrak yang belum lengkap masuk Perlu Perhatian (§8.7, §5.6).
- **Pengaman kolom:** setiap penulisan membawa judul header yang diharapkan; script penerima menolak bila judul kolom tujuan berubah (§8.4, §8.6).

**Perubahan v1.5**
- Jenis customer dihitung dari **Customer vs End customer** (bukan dari Populasi). Dokumen tagih usulan: BAA untuk DIRECT, BAST untuk INDIRECT, bisa diganti per BAST (§5.7).

**Perubahan v1.4** (hasil review mockup bersama FF)
- Koneksi ke sheet unit memakai **script penerima** yang dipasang pemilik sheet (§4.1, §8.0). Mode "langsung" pindah ke daftar Nanti.
- **BAA** bisa menjadi dokumen tagih, setara BAST (§2, §5.1). Teks Nilai Push tetap sama, misalnya tetap "BAST DONE".
- **Jenis customer** DIRECT/INDIRECT (§5.7).
- Kontrak tanpa BAST tidak pernah CLOSE (§5.4). Batas kendala menjadi Config, dan aging tidak pernah berhenti (§5.6).
- Tema terang + gelap, detail kontrak sebagai panel geser, pencarian Ctrl+K (§10).
- Instalasi cukup menyalin `Code.gs` + `appsscript.json` dari halaman instalasi bertombol Salin (§12).

**Prinsip utama: sederhana dulu, tapi bisa dipakai selamanya.** v1 hanya berisi inti. Tambahan dibuat belakangan, mengikuti kondisi lapangan (daftar "Nanti" di §15). Supaya tidak perlu bongkar kode, semua isi yang mungkin berubah (tahap, kendala, nilai push, role, target) **diatur dari aplikasi, bukan ditulis di kode**.

---

## 0. Prompt pembuka untuk Claude Code

> Baca `SPEC.md` sampai habis. Bangun **hanya cakupan v1** (§14), satu fase per sesi. Jangan membangun item di daftar "Nanti" (§15), tapi jangan juga menutup jalannya. Di akhir setiap fase, jalankan unit test dan tunjukkan checklist kriteria uji fase itu. Patuhi §3. Kalau ada hal yang bertentangan dengan spec, berhenti dan tanyakan.
>
> **Urutan kerja setiap fase:** (1) buat mockup fase itu, (2) tunggu persetujuan pemilik, (3) bangun kode **hanya setelah pemilik menulis "build"**, (4) jalankan unit test + checklist, (5) terbitkan halaman instalasi bertombol Salin.

---

## 1. Masalah dan tujuan

**Masalah**
- FF bertanggung jawab memproses dan meng-update status BAST, tetapi daftar kontraknya ada di 4–5 GSheet milik unit lain, dan ada juga sheet permintaan dari customer.
- Status yang sama harus di-update manual ke banyak sheet, dengan istilah yang tidak seragam. Human error terus terjadi.

**Tujuan v1**
1. **Status Kontrak Manager (SKM) menjadi master.** Status BAST di-update **hanya di aplikasi**.
2. Aplikasi meng-update otomatis kolom milik FF di sheet unit lain, dengan **istilah baku yang sama di semua sheet**.
3. Kontrak baru yang muncul di sheet unit terdeteksi otomatis dan masuk antrian untuk didaftarkan.
4. Tim FF login, setiap kontrak punya PIC, dan admin bisa memantau progres serta aging.

**Bukan cakupan:** BAPL, invoice, dan proses setelah BAST diserahterimakan ke AR.

---

## 2. Istilah

| Istilah | Arti |
|---|---|
| Kontrak | KL, WO, SPK, PO, Nota Pesanan, Surat Pesanan, dll. Satu kontrak = satu periode kontrak. |
| Order Internal | SO atau MI. Satu kontrak punya 1..N (dibagi per jenis layanan/pekerjaan). Dipakai untuk menentukan eviden dasar BAST. |
| BAST | Dokumen tagih, berupa **BAST atau BAA**. Dibuat sekali di depan untuk OTC + MTC. Normalnya 1 per kontrak. |
| Dokumen tagih | BAST atau BAA (`Ref_DokTagih`). Kontrak DIRECT umumnya selesai di BAA. Keduanya memakai tahapan dan teks Nilai Push yang sama. |
| Customer / End customer | Customer (direct customer) = pihak yang berkontrak. End customer = pengguna akhir layanan. |
| Jenis customer | DIRECT bila customer = end customer, INDIRECT bila berbeda, BELUM TERDEFINISI bila salah satunya kosong (§5.7). |
| Script penerima | Apps Script kecil buatan SKM yang dipasang pemilik di tiap sheet target. SKM membaca dan menulis sheet lewat script ini (§8.0). |
| BAST parsial | Kontrak dengan beberapa BAST, karena penagihan dilakukan berangsur ketika sebagian node belum online. Ini **mekanisme biasa**, bukan status khusus. |
| Periode tagih | Untuk BAPL unit lain, **tidak memengaruhi BAST**. Karena periode ini, satu kontrak bisa muncul berulang di sheet unit. |
| Kendala Umum / Kendala Detil | Nilai baku dan keterangan yang di-push ke sheet unit (§5.5). |
| Sheet target | GSheet unit lain yang kolom BAST-nya di-update SKM. |
| Alarm | Temuan saat sinkron yang perlu dilihat manusia, tapi tidak menghentikan proses. |

---

## 3. Prinsip (future-proof)

1. **Tidak ada nilai bisnis di kode.** Tahap, kendala, nilai push, role/hak akses, referensi, dan target semuanya berupa data yang dikelola admin.
2. **ID internal adalah kunci.** ID tidak pernah berubah. Nomor kontrak, label, dan nama boleh dikoreksi. Data yang lain mereferensi kode/ID, bukan label.
3. **Skema hanya bertambah.** Migrasi otomatis hanya menambah kolom/tab dan tidak pernah menghapus data. Fitur baru default-nya mati.
4. **Lapisan penyimpanan terisolasi.** Semua akses data lewat `Repo`, supaya mesin penyimpanan bisa diganti tanpa mengubah logika (§4.2).
5. **Logika bisnis berupa fungsi murni + unit test**, terpisah dari UI dan dari Google API.
6. **"Cek saja" sebelum "Update".** Setiap penulisan ke sheet luar punya pratinjau tanpa menulis.
7. **Log semua perubahan.** Siapa mengubah apa dan kapan, baik di aplikasi maupun di sheet unit.

---

## 4. Arsitektur

### 4.1 Gambaran
```
 Browser (PC kantor) ──► Status Kontrak Manager (Apps Script Web App, akun Gmail khusus FF)
                           │  logika, login, dashboard, sinkron terjadwal
                           ├──► DB aplikasi (file internal, tidak dibuka/diedit manusia)
                           └──► (UrlFetch + kode rahasia) ──► Script penerima di sheet unit A..E
                                                             └─ baca/tulis kolom milik FF, catat edit manual
```
- Aplikasi berjalan di server Google. Tidak ada instalasi di Windows kantor dan tidak ada PC yang harus selalu menyala.
- Deploy: **Execute as Me (akun FF)** · **Access: Anyone with Google account**, ditambah **login username + password milik aplikasi**. Staff tidak butuh akses ke file apa pun.
- Setiap pemilik sheet target memasang **script penerima** sekali (disalin dari wizard SKM, deploy sebagai Web app: Execute as Me · Who has access: Anyone). Akun FF **tidak** perlu akses ke sheet itu. Setiap permintaan dilindungi kode rahasia per target.
- **Nol CDN dan nol request ke luar Google**, karena jaringan kantor memblokir CDN. Font dari Google Fonts (domain Google) boleh dipakai dengan cadangan font sistem bila diblokir; dicek di F0.

### 4.2 Penyimpanan: aplikasi adalah master (keputusan D1, §16)
Aplikasi tetap membutuhkan tempat menyimpan data. Yang jadi master adalah **aplikasinya**. File penyimpanan hanyalah "mesin" di belakangnya, sama seperti `app.db` di BAA.flow, dan tidak dibuka atau diedit manusia.

| | **A. Apps Script + file DB (default spec ini)** | **B. Server ala BAA.flow (FastAPI + SQLite)** |
|---|---|---|
| Infrastruktur | Tidak ada, berjalan di Google | PC/server harus selalu hidup |
| Akses | Dari mana saja via URL Google | Sejauh jaringan server bisa dijangkau |
| Mesin DB | File Google Sheet tersembunyi milik akun FF | File SQLite |
| Kecepatan (terukur, §4.4) | Panggilan server ±1 dtk + kerja; dengan data aktif di browser: daftar/detail instan, simpan di latar ±3–4 dtk | Cepat |
| Kapasitas nyaman | ±3.000–5.000 kontrak aktif per file; total tak terbatas karena arsip per tahun (§4.3) | Praktis tak terbatas |
| Menulis ke GSheet unit | Lewat script penerima (UrlFetch) | Lewat script penerima yang sama |
| Biaya | Gratis | Gratis (listrik/PC) |

Spec ini ditulis untuk **A**. Kalau nanti dipilih B, aturan bisnis (§5), model data (§7), dan sinkron (§8) tetap berlaku. Yang berubah hanya §12–§13.

### 4.3 File database berlapis dan arsip (D15, D17)
Hasil uji beban: membaca 3.000 kontrak ±1,2 dtk, 18.000 kontrak ±5,1 dtk; menambah 1 baris ke Log 300.000 baris ±1,5 dtk. Karena itu data dipisah:

| File | Isi | Ukuran wajar |
|---|---|---|
| `SKM_DB` | Kontrak **aktif** (OPEN + CLOSE < `ARSIP_SETELAH_HARI`, default 90) beserta BAST, OrderInternal, RiwayatTahap, Kendala; **Indeks semua kontrak**; KontrakAlias semua kontrak; Users, Ref_*, Config, Target*, Antrian, Notifikasi, JejakSel, DataUnit | ±2–5 ribu kontrak, tetap kecil walau bertahun-tahun |
| `SKM_ARSIP_<tahun>` | Kontrak CLOSE yang dipindah, dikelompokkan menurut **tahun close**, dengan tab yang sama (Kontrak, BAST, OrderInternal, RiwayatTahap, Kendala) | ±6 ribu kontrak per tahun |
| `SKM_LOG_<tahun>` | `Log-<yyyy-mm>`, `Push-<yyyy-mm>`, `Sync-<yyyy-mm>`: satu tab per bulan | ±25 ribu baris per tab |

- **Indeks** (`Indeks` di `SKM_DB`): satu baris per kontrak dari semua tahun, tidak pernah dipindah: NoKontrakNorm, KontrakID, NoKontrak, Customer, EndCustomer, JudulKontrak, StatusKontrak, TahapKontrak, PIC, Lokasi (`AKTIF`/`ARSIP_<tahun>`), TglClose. Dipakai untuk: pencarian semua kontrak (termasuk lewat nomor lama di `KontrakAlias`), cek nomor dobel, pencocokan sinkron (kontrak arsip tidak dianggap baru dan tidak masuk Antrian).
- **Pindah ke arsip**: pemicu bulanan (malam hari) memindah kontrak yang CLOSE lebih dari `ARSIP_SETELAH_HARI` hari: salin baris ke file arsip tahunnya, hapus dari `SKM_DB`, ubah `Lokasi` di Indeks. Berjalan bertahap per 300 kontrak (terukur ±29 dtk), di dalam kunci, aman diulang. ID tidak berubah.
- **Membuka kontrak arsip**: cari di Indeks → buka satu file arsip yang tepat → ambil baris kontrak itu (TextFinder). Terukur ±4 dtk dari browser. Tampilan hanya-baca.
- **Reopen dari arsip**: membuka kendala pemicu reopen pada kontrak arsip memindahkannya kembali ke `SKM_DB` (beserta BAST, order, riwayat, kendala), lalu aturan reopen §5.3 berlaku. Terukur ±5 dtk.
- File arsip & log dibuat otomatis saat pertama dibutuhkan; ID file disimpan di `_Meta`. Semuanya milik akun FF dan tidak dibagikan (§12).
- Export dan dashboard tahunan yang butuh data lama membaca file arsip di server (lebih lambat, diberi progres).

### 4.4 Cara aplikasi memuat dan menyimpan data (D16)
Hasil uji beban dari browser: setiap panggilan server minimal ±0,9 dtk; daftar ±2,3 dtk, detail ±3 dtk, simpan ±3,8 dtk bila setiap klik ke server. Karena itu:
- **Saat aplikasi dibuka**, data aktif (kontrak, BAST, order, kendala, riwayat, referensi) dimuat sekali ke memori browser, dengan layar progres. Server menyimpan **snapshot** data aktif di cache (dipotong ≤ 90 KB per item; terukur 1,6 MB utuh) agar pemuatan tidak selalu membaca sheet. Perkiraan buka aplikasi ±5–8 dtk.
- **Daftar, filter, pencarian, detail kontrak aktif, dashboard** dihitung di browser: instan.
- **Simpan optimis**: perubahan langsung tampil, lalu dikirim ke server lewat antrean di latar (satu per satu, urut). Bilah atas menampilkan *Menyimpan n perubahan… → Tersimpan hh:mm*. Bila ditolak (KONFLIK versi, izin, validasi), tampilan dikembalikan ke data server dan muncul pesan. Menutup tab saat antrean belum kosong memunculkan peringatan browser.
- **Perubahan orang lain**: setiap simpan menambah entri ke *feed perubahan* bernomor urut di cache (berisi baris yang berubah). Browser menarik feed tiap `SINKRON_KLIEN_DETIK` (default 30) dan menerapkannya; baris yang berubah diberi sorotan singkat. Bila feed terputus (cache hilang), browser memuat ulang data aktif.
- **Kontrak arsip, Log, export** tetap diambil dari server saat diminta.
- Izin tetap dicek di server pada setiap simpan; data yang dikirim ke browser mengikuti izin user (mis. tanpa `log.semua` hanya Log miliknya).

---

## 5. Aturan bisnis

### 5.1 Tahapan BAST (fleksibel, dikelola admin)
Tahapan disimpan sebagai data di `Ref_Tahap`:

| Kolom | Arti |
|---|---|
| Kode | ID tetap (huruf kapital, tidak bisa diubah setelah dibuat) |
| Urutan | Posisi dalam alur. Boleh diatur ulang kapan saja |
| Label | Teks tampilan. Boleh diubah |
| Penutup | TRUE = masuk tahap ini berarti BAST **close**. Harus ada tepat satu tahap penutup yang aktif |
| BatasAgingHari | Default 14 |
| Aktif | Tahap yang dinonaktifkan tidak bisa dipilih lagi. Histori tetap aman |

Isi awal:

| Urutan | Kode | Label | Penutup |
|---|---|---|---|
| 1 | KOMPULIR | Kompulir Eviden | |
| 2 | DRAFTING | Drafting Dokumen | |
| 3 | REVIEW_CUST | Draft Review Customer | |
| 4 | SIRKULIR | Sirkulir Dokumen | |
| 5 | BAST_DONE | BAST Done | |
| 6 | TAKEOUT | BAST Takeout / BAST Sertim AR | ✓ |

Aturan:
- Tahap boleh **ditambah**, **diurutkan ulang**, dan **dinonaktifkan**. Penonaktifan ditolak selama masih ada BAST OPEN di tahap itu, dan aplikasi menawarkan untuk memindahkan BAST-BAST tersebut ke tahap lain terlebih dulu.
- Maju dan mundur ditentukan oleh `Urutan`. Mundur wajib disertai keterangan.
- Setiap perpindahan tahap dicatat di `RiwayatTahap` (masuk, keluar, oleh siapa). Tanggal per tahap, misalnya kapan BAST Done atau kapan Takeout, diambil dari riwayat ini, sehingga tidak ada kolom tanggal yang di-hardcode.
- Setiap tahap baru langsung ditawarkan untuk dibuatkan aturan Nilai Push-nya (§5.5).
- Tahapan berlaku sama untuk BAST maupun BAA. Label tahap (mis. "BAST Done") tidak berubah walaupun dokumennya BAA.

### 5.2 Kendala (fleksibel, tidak mengubah tahap)
`Ref_Kendala`: Kode, Label, WajibKeterangan, MemicuReopen, Aktif, Urutan.

| Kode | Label | WajibKet | MemicuReopen |
|---|---|---|---|
| REV_KONTRAK | Revisi Kontrak | ✓ | ✓ |
| REV_DOKUMEN | Revisi Dokumen | ✓ | ✓ |
| RETURN_CUST | Return Customer | ✓ | ✓ |
| KENDALA_CUST | Kendala Sisi Customer | ✓ | |
| LAINNYA | Kendala Lainnya | ✓ | |

- Satu BAST bisa punya beberapa kendala aktif sekaligus. Siklus hidup kendala: AKTIF → SELESAI.
- Admin bisa menambah jenis kendala baru. Jenis lama hanya dinonaktifkan, tidak dihapus.

### 5.3 Close dan reopen
- **Close berarti tugas FF selesai.** Begitu kontrak mencapai tahap penutup (BAST Takeout / Sertim AR) dan memenuhi syarat close di §5.4, kontrak dianggap selesai bagi FF. Setelah nilai penutupnya berhasil ditulis ke sheet unit, SKM berhenti menulis untuk kontrak itu (§8.5).
- Kontrak CLOSE lebih dari 90 hari tersimpan di arsip tahunan (§4.3) tetapi **tetap bisa dicari dan di-reopen**; reopen memindahkannya kembali ke data aktif lebih dulu.
- **Reopen** terjadi kalau ada return karena revisi, yaitu kendala dengan `MemicuReopen` dibuka pada BAST yang sudah close. Akibatnya: `Siklus + 1`, BAST kembali OPEN di tahap yang dipilih user (default diambil dari `Config.TAHAP_REOPEN` = DRAFTING), kontrak kembali OPEN, dan push ke sheet unit berjalan lagi.

### 5.4 BAST parsial dan status kontrak
- Satu kontrak bisa punya beberapa BAST. Setiap BAST mencatat cakupan: SO/MI mana dan berapa lokasi.
- `JumlahLokasi` di kontrak bersifat opsional.
- **Status kontrak**:
  - `CLOSE` bila kontrak punya **minimal 1 BAST**, semua BAST sudah close, **dan** (JumlahLokasi kosong **atau** Σ cakupan ≥ JumlahLokasi). Kontrak tanpa BAST selalu OPEN.
  - Bila semua BAST close tapi masih ada sisa lokasi, kontrak tetap **OPEN** dengan penanda **"Menunggu BAST lanjutan"**.
  - Selain itu, `OPEN`.
- **Tahap kontrak** = tahap dengan `Urutan` terendah di antara BAST yang OPEN (yang menjadi bottleneck).

### 5.5 Nilai Push: Kendala Umum yang seragam di semua sheet
Satu daftar aturan global (`Ref_NilaiPush`) yang **dibaca dari atas, aturan pertama yang cocok dipakai**, seperti "Values written" di BAA.flow.

| Kondisi | Cocok bila |
|---|---|
| `CLOSE` | Status kontrak CLOSE |
| `SISA_LOKASI` | Menunggu BAST lanjutan |
| `KENDALA:<kode>` / `KENDALA:*` | Ada kendala aktif jenis itu / jenis apa pun |
| `TAHAP:<kode>` | Tahap kontrak = kode itu |
| `BELUM_ADA_BAST` | Kontrak belum punya BAST |

Isi awal (**sudah disetujui FF**). Teks, urutan, dan jumlah aturan tetap bisa diubah admin kapan saja tanpa ubah kode:

| # | Kondisi | Kendala Umum |
|---|---|---|
| 1 | CLOSE | BAST TAKEOUT/SERTIM AR |
| 2 | KENDALA:REV_KONTRAK | REVISI KONTRAK |
| 3 | KENDALA:REV_DOKUMEN | REVISI DOKUMEN |
| 4 | KENDALA:RETURN_CUST | RETURN CUSTOMER |
| 5 | KENDALA:KENDALA_CUST | KENDALA CUSTOMER |
| 6 | KENDALA:* | KENDALA LAINNYA |
| 7 | SISA_LOKASI | BAST PARSIAL - MENUNGGU SISA LOKASI |
| 8 | TAHAP:BAST_DONE | BAST DONE |
| 9 | TAHAP:SIRKULIR | SIRKULIR DOKUMEN |
| 10 | TAHAP:REVIEW_CUST | DRAFT REVIEW CUSTOMER |
| 11 | TAHAP:DRAFTING | DRAFTING DOKUMEN |
| 12 | TAHAP:KOMPULIR | KOMPULIR EVIDEN |
| 13 | BELUM_ADA_BAST | BELUM DIPROSES |

- **Kendala Detil** diisi dari keterangan kendala yang membuat aturan cocok. Kalau aturan yang cocok adalah aturan tahap/close, diisi keterangan BAST terbaru. Kalau ada kendala lain yang juga aktif, ditambah ` (+n)`.
- Kalau tidak ada aturan yang cocok, sel tidak diubah dan muncul alarm `TANPA_ATURAN`. Halaman pengaturan juga memperingatkan bila ada tahap atau kendala aktif yang tidak tercakup aturan mana pun.
- Mengubah aturan otomatis menghitung ulang semua kontrak. Sinkron berikutnya kemudian menyeragamkan semua sheet.
- Teks yang sama dipakai untuk BAST maupun BAA (tetap "BAST DONE" dst.), karena kontrak DIRECT umumnya selesai di BAA.

### 5.6 Aging dan "Perlu Perhatian"
- Bucket aging: Fresh ≤ 7 hari · Warm 8–14 · Stale 15–30 · Cold > 30. Batasnya diatur di Config.
- **Aging tidak pernah berhenti.** Hari terus bertambah selama BAST belum pindah tahap atau kendala belum selesai. Batas hanya menentukan kapan item masuk Perlu Perhatian.
- Daftar Perlu Perhatian:
  - BAST melewati batas aging tahapnya.
  - Kendala aktif lebih lama dari `Config.KENDALA_BATAS_HARI` (default 14).
  - Kontrak tanpa PIC.
  - Data hasil import yang belum diverifikasi.
  - Data kontrak belum lengkap: field di `Config.FIELD_WAJIB` masih kosong (kontrak OPEN).
  - Beda data dengan sheet unit (§8.7).
  - Target dengan error, atau sel yang diubah di luar aplikasi (§8.5).

### 5.7 Jenis customer dan dokumen tagih
- Kontrak menyimpan dua nama: **Customer** (direct customer, pihak yang berkontrak) dan **End customer** (pengguna akhir layanan).
- **Jenis customer** dihitung otomatis, tidak diisi manual:
  - `DIRECT` bila customer = end customer. Perbandingan mengabaikan huruf besar/kecil, spasi, tanda baca, serta kata "PT", "Tbk", "Persero", "CV".
  - `INDIRECT` bila keduanya berbeda.
  - `BELUM TERDEFINISI` bila customer atau end customer masih kosong. Kontrak ini masuk Perlu Perhatian sebagai data belum lengkap.
- Alasannya: pada pelanggan DIRECT, BAA sering sudah berfungsi sebagai BAST, sehingga proses berhenti di BAA. Tidak selalu, jadi aplikasi tidak memaksakan.
- **Dokumen tagih usulan** untuk BAST baru mengikuti jenis customer: `Config.DOKTAGIH_DEFAULT_DIRECT` = BAA, `Config.DOKTAGIH_DEFAULT_INDIRECT` = BAST, `Config.DOKTAGIH_DEFAULT_BELUM` = BAST (selama jenis customer belum terdefinisi).
- Usulan ini bisa diganti per BAST kapan saja. BAA maupun BAST sama-sama bisa menutup kontrak (tahapan dan tahap penutup sama). Penggantian dicatat di Log.
- Populasi tetap kolom referensi tersendiri dan tidak dipakai untuk menghitung jenis customer.
- Jenis customer dipakai untuk filter dan dashboard. Tidak memengaruhi tahapan maupun Nilai Push.

---

## 6. User dan hak akses (draft, didiskusikan lagi, D2)

- **Semua staff boleh meng-update kontrak mana pun**, karena tim saling membantu. Tidak ada mekanisme request edit.
- **PIC** berfungsi sebagai penanggung jawab untuk delegasi dan pemantauan, bukan pembatas edit. **v4.9.0:** MASTER (bukan ADMIN) yang mengubah kontrak milik PIC lain dari detail kontrak otomatis menjadi PIC-nya (log `PIC_OTOMATIS`); kontrak tanpa PIC hanya diambil pemilik `pic.atur`. Log mencatat siapa yang benar-benar meng-update. Dashboard menampilkan berapa update yang dilakukan seseorang pada kontrak di luar PIC-nya, dengan label "bantu".
- Hak akses berupa **data**: tab `Ref_Role` memetakan role ke daftar izin, dan admin bisa mengubahnya tanpa ubah kode.

Daftar izin: `dashboard.lihat`, `kontrak.lihat`, `kontrak.update`, `kontrak.daftar` (buat kontrak satu per satu, proses antrian), `kontrak.import` (Upload Excel dan Import data lama), `kontrak.arsip`, `pic.atur`, `sinkron.jalankan`, `target.kelola`, `pengaturan.kelola` (tahap, kendala, nilai push, referensi, config), `user.kelola`, `log.semua`, `export`.

| Izin | ADMIN | STAFF | VIEWER |
|---|:-:|:-:|:-:|
| dashboard.lihat, kontrak.lihat, export | ✓ | ✓ | ✓ |
| kontrak.update, kontrak.daftar | ✓ | ✓ | |
| kontrak.import, kontrak.arsip, pic.atur, sinkron.jalankan, target.kelola, pengaturan.kelola, user.kelola, log.semua | ✓ | | |

- Sistem menolak perubahan yang membuat tidak ada lagi admin dengan `user.kelola`.
- **Izin tambahan per user** (D19): izin efektif user = izin role-nya + `Users.IzinTambahan`. Di panel user ada bagian "Izin tambahan (di luar role)" berisi centang; yang bisa diberikan per user: `kontrak.import`, `sinkron.jalankan`, `pic.atur` (v4.9.0). Izin yang sudah ada di role tampil tercentang dan terkunci. Perubahan dicatat di Log (`UBAH_USER`, field IzinTambahan) dan berlaku saat user itu memuat ulang atau pada sinkron berikutnya.

### 6.1 Akun (pola mirip BAA.flow)
- Akun milik aplikasi, bukan akun Google. **Username bebas**: NIK, nama, atau apa pun; 3–32 karakter (huruf, angka, titik, garis bawah, strip), disimpan huruf kecil, dan menjadi ID tetap yang tidak bisa diganti.
- `setup()` membuat admin awal `admin` dengan password sementara yang tampil sekali di Execution log. Admin awal boleh dinonaktifkan setelah ada admin lain.
- **Password baru atau reset**: admin memilih **buat acak** (ditampilkan sekali setelah disimpan) atau **ketik sendiri**. Keduanya membuat user **wajib mengganti password** saat login berikutnya. Syarat: minimal `Config.PASSWORD_MIN` (8) karakter, berisi huruf dan angka, berbeda dari password lama. Reset mengakhiri sesi aktif user itu.
- Lupa password diselesaikan dengan reset oleh admin; tidak ada reset lewat email.
- Salah password `Config.LOGIN_GAGAL_MAKS` (5) kali → akun terkunci `Config.KUNCI_MENIT` (15) menit. Admin bisa membuka kunci lebih cepat.
- **Hapus user hanya bila user itu belum pernah beraktivitas** (belum pernah login dan tidak punya entri Log sebagai pelaku). User yang sudah punya riwayat hanya bisa **dinonaktifkan**, supaya Log tetap utuh.
- User tanpa `log.semua` hanya melihat "Log saya".
- Tampilan: daftar user dengan filter status/role dan menu ⋮ per baris; form tambah/ubah berupa panel geser dengan kartu role yang menampilkan izin yang didapat.

### 6.2 Akuntabilitas (keputusan D11)
- Login memakai username + password SKM. Login dengan akun Google tidak dipakai: untuk Gmail biasa, Google menyembunyikan email pengunjung web app yang berjalan sebagai akun FF.
- **Satu orang satu akun**; akun tidak boleh dipinjamkan. Password sementara dari admin wajib diganti, jadi admin tidak mengetahui password akhir user. Reset password tercatat (`RESET_PASSWORD`) dan mengakhiri sesi user tersebut.
- Setiap aksi yang mengubah data mencatat username, waktu (Asia/Jakarta), nilai lama → baru, dan keterangan di `Log` yang hanya bisa ditambah. Tidak ada fitur ubah/hapus Log, termasuk untuk admin. User yang punya riwayat tidak bisa dihapus.
- Perpindahan tahap tercatat di `RiwayatTahap` (oleh siapa, kapan, keterangan; mundur wajib keterangan) dan tampil di tab Riwayat detail kontrak, termasuk penanda "bantu" bila dilakukan non-PIC (§6).
- Risiko sisa: pemilik akun FF bisa mengedit `SKM_DB` langsung. Mitigasi: file tidak dibagikan (dicek di halaman Sistem), password akun FF dipegang maks. 2 orang, riwayat versi Google Drive, dan backup mingguan (F5).
- Semua pengecekan izin dilakukan di server.

---

## 7. Model data (tab di DB aplikasi)

Lokasi tab: `Kontrak`, `OrderInternal`, `BAST`, `RiwayatTahap`, `Kendala` ada di `SKM_DB` untuk kontrak aktif dan di `SKM_ARSIP_<tahun>` untuk kontrak arsip; `Log`, `RiwayatPush`, `SyncLog` ada di `SKM_LOG_<tahun>` dengan satu tab per bulan; sisanya di `SKM_DB` (§4.3).

Aturan umum: baris 1 berisi header. ID dibuat server dan tidak pernah berubah. Timestamp memakai zona `Asia/Jakarta`. `Version` dipakai untuk mencegah dua orang saling timpa.

| Tab | Kolom |
|---|---|
| `Kontrak` | KontrakID, NoKontrak, NoKontrakNorm, JenisDok, TahunProject, Populasi, NamaPelanggan (customer), EndCustomer, JudulKontrak, Segment, NilaiKontrak, JumlahLokasi, PIC, **turunan:** JenisCustomer, TahapKontrak, StatusKontrak, SisaLokasi, KendalaUmum, KendalaDetil, TglStatusBerubah · PerluVerifikasi, Arsip, SumberAwal, Created/UpdatedAt/By, Version |
| `KontrakAlias` | AliasNorm, NoAsli, KontrakID, Sumber (`KOREKSI`/`ANTRIAN`/`UPLOAD`), Catatan, CreatedAt/By *(semua kontrak, tidak ikut diarsipkan)* |
| `Indeks` | NoKontrakNorm, KontrakID, NoKontrak, Customer, EndCustomer, JudulKontrak, StatusKontrak, TahapKontrak, PIC, Lokasi (`AKTIF`/`ARSIP_<tahun>`), TglClose *(semua kontrak; §4.3)* |
| `OrderInternal` | OrderID, KontrakID, JenisOrder (SO/MI), NoOrder, NoOrderNorm, JenisLayanan, JenisPekerjaan, JumlahLokasi, Keterangan, Created/UpdatedAt/By, Version |
| `BAST` | BASTID (`K-000001-B1`), KontrakID, Urutan, DokTagih (BAST/BAA), KodeTahap, Siklus, CakupanOrder, CakupanLokasi, DaftarLokasi, NoDokBAST, TglTahapMulai, Keterangan, Status (OPEN/CLOSE), Created/UpdatedAt/By, Version |
| `RiwayatTahap` | BASTID, KontrakID, Siklus, KodeTahap, Masuk, Oleh, Keterangan *(hanya ditambah; keluar = masuk baris berikutnya)* |
| `Kendala` | KendalaID, BASTID, KontrakID, Jenis, Keterangan, Status, Mulai, DibuatOleh, Selesai, DiselesaikanOleh |
| `Log` | Timestamp, Username, Aksi, Entitas, EntitasID, Field, NilaiLama, NilaiBaru, Catatan, Hasil (`BERHASIL`/`GAGAL`/`DITOLAK`) *(hanya ditambah)* |
| `_Meta` | Key, Nilai *(SKEMA_VERSI, DB_DIBUAT, RIWAYAT_MIGRASI)* |
| `Users` | Username, Nama, AliasPIC, Role, IzinTambahan *(daftar izin dipisah koma)*, PasswordHash, Salt, Aktif, WajibGantiPassword, GagalLogin, TerkunciSampai, LoginTerakhir, PunyaAktivitas, SesiVersi, CreatedAt/By, UpdatedAt/By, Version *(PasswordHash = `sha256$<iterasi>$<hex>`)* |
| `Ref_Role` | Role, Izin (dipisah koma) |
| `Ref_Tahap`, `Ref_Kendala`, `Ref_NilaiPush` | §5 |
| `Ref_JenisDok`, `Ref_Populasi`, `Ref_Segment`, `Ref_DokTagih` | Kode, Label, Aktif |
| `Target` | TargetID, Nama, ModeKoneksi (`RECEIVER`; `LANGSUNG` disiapkan untuk nanti), WebAppUrl, VersiScript, SpreadsheetID (diisi dari info script), ModeTab (`FIXED`/`TERBARU`), TabNama atau pola, CaraTerbaru (`TANGGAL_DI_NAMA`/`POSISI_TERAKHIR`), TabTerakhirDipakai, AliasHeaderKunci, FormatTanggal, Aktif, TerakhirCek, TerakhirUpdate, StatusTerakhir, PesanTerakhir *(kode rahasia disimpan di Script Properties, tidak di DB)* |
| `TargetKolom` | TargetID, Field (standar atau `INFO:<label>`), Arah (`KUNCI`/`TULIS`/`BACA`), JudulHeader, AliasHeader, KolomTerakhir (huruf, catatan saja) |
| `DataUnit` | TargetID, Tab, Baris, KontrakID, Field (field BACA standar atau `INFO:<label>`), Nilai, DiambilPada *(snapshot hasil cek terakhir; ditimpa setiap cek, bukan riwayat)* |
| `JejakSel` | TargetID, Tab, NoKontrakNorm, Field, NilaiDitulis, WaktuTulis *(nilai terakhir yang ditulis SKM, §8.5)* |
| `RiwayatPush` | Waktu, Oleh (user/`trigger`), Jenis (`TULIS`/`DIUBAH_LUAR`), TargetID, Tab, Baris, NoKontrak, Field, NilaiLama, NilaiBaru, Pelaku, WaktuKejadian *(hanya ditambah; Pelaku dan WaktuKejadian dari pencatat edit script penerima)* |
| `SyncLog` | Waktu, Oleh, Jenis (`CEK`/`UPDATE`), TargetID, Tab, BarisCocok, SelDitulis, Gagal, Alarm, Detail |
| `Notifikasi` | NotifID, Untuk (username), Jenis (`DIUBAH_LUAR`/`SINKRON_ERROR`/`TAB_BERGANTI`/`ANTRIAN_BARU`/`PIC_DITUGASKAN`), Pesan, KontrakID, TargetID, Dibaca, Waktu |
| `Antrian` | AntrianID, TargetID, Tab, Baris, NoKontrakAsli, NoKontrakNorm, Prefill, Status (`BARU`/`DIDAFTARKAN`/`DIALIASKAN`/`DIABAIKAN`), DiprosesOleh, DiprosesPada |
| `Config` | key–value: APP_NAMA = "Status Kontrak Manager", SESI_JAM = 6, LOGIN_GAGAL_MAKS = 5, KUNCI_MENIT = 15, PASSWORD_MIN = 8, SYNC_INTERVAL_MENIT = 15, TAHAP_REOPEN = DRAFTING, AGING_BATAS = 7,14,30, KENDALA_BATAS_HARI = 14, FIELD_WAJIB = Customer,EndCustomer,NilaiKontrak,Segment,Populasi,OrderInternal, ARSIP_SETELAH_HARI = 90, SINKRON_KLIEN_DETIK = 30, DOKTAGIH_DEFAULT_DIRECT = BAA, DOKTAGIH_DEFAULT_INDIRECT = BAST, DOKTAGIH_DEFAULT_BELUM = BAST, KONFIRMASI_TAB_BARU = TRUE, BACKUP_SIMPAN = 8, SKEMA_VERSI |

---

## 8. Sinkron ke sheet unit

### 8.0 Script penerima (keputusan D6)
- SKM tidak membuka sheet unit secara langsung. Setiap sheet target memasang **script penerima** (satu file `.gs` yang disalin dari wizard), lalu di-deploy sebagai Web app: *Execute as: Me (pemilik sheet) · Who has access: Anyone*.
- SKM memanggilnya lewat `UrlFetchApp` (POST JSON) dengan **kode rahasia** per target. Permintaan tanpa kode yang benar ditolak.
- Aksi yang tersedia:

  | Aksi | Isi |
  |---|---|
  | `info` | versi script, nama file, daftar tab, waktu ubah terakhir, status pencatat edit |
  | `baca` | 15 baris teratas (untuk deteksi header) + kolom yang diminta saja |
  | `tulis` | daftar sel `{baris, kolom, nilai}` + **judul header yang diharapkan untuk setiap kolom** + nilai kolom kunci yang diharapkan per baris. Script mengunci (`LockService`), membaca ulang baris header dan kolom kunci, menolak seluruh tab bila ada judul yang berubah/hilang atau urutan baris bergeser, lalu menulis dalam satu batch. Sel berformula tidak ditimpa |
  | `edit` | edit manual yang tercatat di kolom milik FF sejak waktu tertentu |
- **Pencatat edit manual:** pemilik menjalankan fungsi `pasang()` sekali untuk memasang trigger `onEdit` (installable). Trigger mencatat setiap edit pada kolom yang dipetakan sebagai TULIS: tab, baris, kolom, nilai lama, nilai baru, waktu, dan email pelaku. Catatan disimpan di Script Properties milik script penerima (dibatasi N catatan terakhir) dan diambil SKM setiap cek. Email pelaku bisa kosong untuk sebagian akun Gmail biasa; dalam hal itu yang tampil hanya waktunya.
- Script penerima punya `VERSI`. Bila versi di sheet lebih lama dari versi yang disediakan SKM, target ditandai "Script perlu diperbarui" dan tetap berjalan selama masih kompatibel.
- File besar (Billcom ±12 MB) bukan masalah, karena pembacaan dilakukan di dalam sheet itu sendiri dan hanya kolom yang dibutuhkan yang dikirim.

### 8.1 Cara kerja
- Trigger tiap 15 menit menjalankan sinkron, tapi **hanya untuk target yang datanya berubah** sejak update terakhir, atau minimal sekali tiap 6 jam untuk mendeteksi kontrak baru.
- Admin bisa menjalankan secara manual per target: **Cek saja** (pratinjau perubahan + alarm, tidak menulis) atau **Update ke GSheet**.
- Yang ditulis hanya kolom milik FF. Script tidak pernah menambah/menghapus baris atau kolom, tidak mengubah format, dan tidak menimpa sel berformula (sel itu menjadi alarm).
- Semua baris yang memuat kontrak yang sama (karena periode tagih) menerima nilai yang sama.
- Kontrak CLOSE yang nilai penutupnya sudah berhasil ditulis **tidak ditulis lagi** (§8.5).

### 8.2 Pencocokan nomor kontrak
```js
normKey(s) = String(s ?? '').normalize('NFKC').toUpperCase()
             .replace(/[‐-―−]/g, '-').replace(/\s+/g, '').replace(/\.+$/, '')
```
- Hasil `normKey` dicari di `Kontrak.NoKontrakNorm`, lalu di `KontrakAlias`.
- Nomor yang tidak dikenal masuk Antrian (§9).
- Sel yang berisi lebih dari satu nomor tidak ditulis, dan menjadi alarm.

### 8.3 Header dan tab
- Kolom dicari berdasarkan **judul header** (perbandingan tanpa peduli huruf besar/kecil, spasi, dan tanda baca), di 15 baris teratas, dengan daftar alias per field. Ini menyelesaikan masalah `IMPORTRANGE` yang meleset ketika ada kolom disisipkan.
- Kalau header kunci atau header tujuan tidak ditemukan, atau ditemukan lebih dari satu, **tab dilewati** dan dicatat sebagai error. Script tidak pernah menebak kolom.
- **ModeTab `TERBARU`** dipakai untuk sheet yang datanya pindah tab tiap bulan (Billcom):
  - Pola nama tab diatur lewat wizard, dengan pratinjau daftar tab yang cocok.
  - Hanya tab bulan terbaru yang di-update. Tab bulan lalu tidak, karena datanya sudah terbawa ke tab baru.
  - Saat tab baru terdeteksi, muncul alarm `TAB_BERGANTI`. Bila `KONFIRMASI_TAB_BARU`, target itu hanya berjalan dalam mode Cek saja sampai admin menekan "Pakai tab baru".

### 8.4 Pemetaan kolom per target
Setiap target punya pemetaannya sendiri (`TargetKolom`), dibuat di wizard dari dropdown header yang terdeteksi. Wizard menampilkan huruf kolom dan contoh isinya supaya admin yakin memilih kolom yang benar.

| Jenis | Field | Dipakai untuk |
|---|---|---|
| KUNCI | nomor kontrak | Mencocokkan baris dengan kontrak (§8.2). Wajib |
| TULIS | `KENDALA_UMUM`, `KENDALA_DETIL`, `TAHAP`, `TGL_UPDATE`, `TGL_TAHAP:<kode>` (mis. tanggal BAST Done), `PIC`, `NO_BAST`, `DOK_TAGIH` (BAST/BAA), `PARSIAL` (contoh: "2/3 BAST · 40/60 lokasi") | Kolom milik FF yang diisi SKM. Nilainya sama untuk semua target |
| BACA standar | `PELANGGAN`, `END_CUSTOMER`, `JUDUL`, `NILAI`, `TAHUN`, `POPULASI`, `SEGMENT`, `NO_ORDER` (SO/MI), `JUMLAH_LOKASI` | Prefill Antrian, melengkapi data kontrak, dan cek beda data (§8.7) |
| BACA bebas | `INFO:<label>` untuk kolom apa pun (mis. Periode tagih, AM, Status penagihan) | Ditampilkan di detail kontrak sebagai info tambahan |

Aturan validasi (wizard menolak simpan bila dilanggar):
- Satu header hanya boleh dipakai oleh satu field KUNCI/TULIS.
- Kolom TULIS tidak boleh sama dengan kolom KUNCI atau kolom BACA mana pun.
- Minimal ada kolom KUNCI dan satu kolom TULIS.
- Pemetaan disimpan sebagai **judul header** (plus alias), dengan huruf kolom terakhir sebagai catatan. Saat sheet berubah, SKM mengikuti judulnya, bukan hurufnya.
- SKM **tidak pernah menulis** kolom BACA atau kolom yang tidak dipetakan.

### 8.5 Jejak perubahan sel (jawaban pertanyaan no. 5)
**Fakta teknis:** Google Sheets **tidak menyediakan** tanggal atau pelaku terakhir per sel lewat API. Riwayat edit per sel ("Show edit history") hanya ada di tampilan web. Yang tersedia lewat API hanya level file: waktu ubah terakhir file dan siapa yang mengubahnya.

Dengan script penerima (§8.0), edit manual di kolom milik FF **bisa** dicatat per sel lewat trigger `onEdit`, termasuk waktu dan (bila tersedia) pelaku. Mekanisme di bawah tetap dipakai sebagai lapisan kedua, misalnya untuk perubahan lewat rumus, tempel massal, atau saat pencatat belum dipasang.

**Solusi di SKM**, supaya log perubahan per sel tetap ada:
1. Setiap sel yang ditulis SKM dicatat di `RiwayatPush`: waktu, oleh siapa, sheet, tab, baris, kontrak, field, nilai lama → nilai baru. Riwayat ini tampil di detail kontrak sebagai "Riwayat di sheet unit".
2. Nilai terakhir yang ditulis disimpan di `JejakSel`. Setiap kali cek, nilai sel sekarang dibandingkan dengan `JejakSel`. Kalau berbeda, berarti **ada yang mengubah di luar aplikasi**. Hasilnya:
   - temuan `DIUBAH_LUAR` (nilai SKM vs nilai sekarang),
   - rentang waktu kejadian (antara cek terakhir dan sekarang),
   - pelaku dan waktu persis dari pencatat edit bila ada; bila tidak, petunjuk level file (waktu ubah terakhir file),
   - catatan di `RiwayatPush` dengan jenis `DIUBAH_LUAR`.
3. **Perubahan dari luar hanya dilaporkan sebagai notifikasi, tidak dilawan.** Kalau sel diubah orang lain, itu adalah mekanisme manual unit tersebut di luar SKM. Aturannya:
   - Kontrak **OPEN**:
     - SKM **tidak menimpa** sel itu saat sinkron rutin, dan mengirim notifikasi ke PIC kontrak serta admin: *"Kolom KENDALA UMUM kontrak X di sheet Billcom (tab NOV 2026, baris 120) diubah di luar SKM: 'DRAFTING DOKUMEN' → 'BAST DONE'"*.
     - Begitu status kontrak itu di-update lagi di SKM sehingga nilai push-nya berubah, SKM menulis nilai baru seperti biasa, karena update dari FF selalu menang.
   - Kontrak **CLOSE**: perubahan dari luar hanya dicatat di `RiwayatPush`, **tanpa notifikasi**, karena tugas FF untuk kontrak itu sudah selesai.
   - Kontrak yang **reopen**: SKM langsung menulis nilai terbaru pada sinkron berikutnya.
4. Ketika tab pertama kali dipakai, termasuk tab bulan baru Billcom, nilai yang ada dianggap titik awal, sehingga tidak muncul notifikasi.

### 8.6 Keamanan penulisan
- Setiap permintaan tulis membawa judul header yang diharapkan untuk tiap kolom tujuan. Script penerima membaca ulang baris header; bila ada judul yang berubah, hilang, atau ganda, seluruh tab dibatalkan dengan alarm `KOLOM_BERUBAH` dan notifikasi `SINKRON_ERROR` ke admin.
- Sebelum menulis, script penerima membaca ulang kolom kunci di dalam `LockService`. Kalau urutan baris berubah sejak dibaca (karena pemilik sheet menyisipkan atau mengurutkan), tab itu dibatalkan dan dicoba lagi di siklus berikutnya.
- Semua perubahan pada satu tab ditulis dalam satu panggilan batch.
- Hanya kolom yang dibutuhkan yang dibaca dan dikirim balik ke SKM.

### 8.7 Data dari sheet unit (info selengkap mungkin)
- Setiap cek, nilai kolom BACA (standar dan bebas) untuk setiap baris yang cocok disimpan ke `DataUnit` sebagai snapshot terbaru.
- Detail kontrak punya tab **Sheet unit**: per target ditampilkan tab dan nomor baris (bisa lebih dari satu karena periode tagih), nilai kolom BACA dibandingkan dengan data di SKM, info tambahan, serta isi kolom milik FF saat ini vs nilai yang akan ditulis SKM.
- Perbandingan dengan data SKM:
  - SKM kosong, sheet terisi → **saran melengkapi** (tombol "Pakai nilai sheet").
  - Keduanya terisi tapi berbeda → **beda data**, masuk Perlu Perhatian. Tidak ada yang ditimpa otomatis; user memilih nilai mana yang dipakai, dan pilihan itu dicatat di Log.
  - Bila dua sheet unit memberi nilai berbeda untuk field yang sama, keduanya ditampilkan.
- Perubahan Customer/End customer dari sini otomatis menghitung ulang jenis customer (§5.7).
- Kontrak yang tidak ditemukan di sheet unit mana pun diberi keterangan "belum ditemukan di sheet unit" (biasanya penulisan nomor berbeda → alias).

---

## 9. Antrian kontrak baru
- Nomor kontrak di sheet unit yang belum terdaftar masuk ke Antrian (sekali per nomor), dengan data prefill dari field BACA.
- Tindakan yang tersedia:
  - **Daftarkan** (pilih PIC),
  - **Aliaskan** ke kontrak yang sudah ada (karena penulisannya berbeda),
  - **Abaikan** (dengan alasan).

---

## 10. Halaman v1

Tampilan mengikuti mockup `mockup/mockup.html` (desain "Orbit"): **tema terang dan gelap** (ikut sistem atau dipilih user, disimpan per browser), aksen teal, sidebar kaca, kartu, dan animasi transisi yang menghormati *reduced motion*. Tanpa CDN: ikon inline SVG, chart SVG buatan sendiri, font Plus Jakarta Sans + JetBrains Mono dengan cadangan font sistem. Bahasa UI: Indonesia.

1. **Login.** Username + password. Password wajib diganti saat login pertama.
2. **Dashboard**
   - Pilihan **Tim FF / Milik saya** (STAFF dibuka dengan Milik saya). Semua angka dihitung di browser dari data aktif.
   - KPI: kontrak OPEN, BAST OPEN, nilai kontrak OPEN, kendala aktif, close bulan ini.
   - Jumlah kontrak per tahap dan per Kendala Umum (klik membuka daftar terfilter).
   - **Tabel tim** per PIC: open, kendala, lewat batas aging, bar aging Fresh/Warm/Stale/Cold, jumlah update 7 hari. Jumlah update diringkas server dari Log sekali per jam.
   - **Kualitas data**: tanpa PIC, data belum lengkap, perlu verifikasi, BAST lewat batas, ada kendala (klik membuka daftar terfilter).
   - Status sinkron per target (mulai F4a).
3. **Kontrak**
   - Tabel dengan filter (tahap, Kendala Umum, PIC, populasi, segment, pelanggan, status) dan pencarian, dikerjakan di browser (§4.4).
   - Pencarian juga mencari **kontrak lama** di arsip lewat Indeks (bagian "Kontrak lama" di bawah tabel, ±1–3 dtk); kontrak lama dibuka hanya-baca dengan tombol **Buka kembali (reopen)**.
   - **Detail** dibuka sebagai panel geser dari kanan (daftar tetap terlihat; pindah kontrak dengan panah atau J/K; Esc menutup) dengan tab Proses · Data kontrak · Sheet unit · Riwayat. Isinya: data kontrak beserta kelengkapannya, SO/MI, daftar BAST (tambah BAST parsial, ubah tahap, cakupan), kendala (buka/tutup), pratinjau nilai yang akan muncul di sheet unit, data dari setiap sheet unit (§8.7), riwayat perubahan, dan riwayat di sheet unit.
   - Aksi massal: atur PIC.
   - Pencarian cepat **Ctrl+K** dari halaman mana pun: kontrak aktif, kontrak lama (arsip, diberi label tahunnya), dan perintah (tambah kontrak, Upload Excel, Import data lama, pindah halaman) sesuai izin.
4. **Perlu Perhatian** (§5.6): kartu per kelompok dengan aksi cepat (atur PIC, verifikasi, lengkapi); pilihan Semua / Milik saya (STAFF dibuka dengan Milik saya).
5. **Antrian** (§9).
6. **Google Sheet**
   - Daftar target, tombol **Tes koneksi**, **Cek saja**, dan **Update ke GSheet**, alarm, dan tabel Update log.
   - **Wizard target**: salin script penerima + kode rahasia untuk pemilik sheet → tempel Web App URL dari pemilik → Tes koneksi → pilih tab atau pola → pilih header untuk setiap field dari dropdown → Cek saja → aktifkan.
7. **Pengaturan**: Tahap, Kendala, Nilai Push (urutkan, tambah, aktif/nonaktif, pratinjau "berapa kontrak terkena"), Referensi, Role & izin, Users, Config, Import, Backup.
8. **Log**, dengan filter dan export xlsx. Default **30 hari terakhir**; pilih bulan untuk melihat bulan lain (Log disimpan per bulan, §4.3).
9. **Notifikasi**: ikon lonceng dengan jumlah belum dibaca di topbar. Klik notifikasi membuka kontrak atau target terkait, dan ada tombol "tandai sudah dibaca".
   - **Kontrak CLOSE tidak memunculkan notifikasi apa pun.**
     - Saat kontrak close, semua notifikasi miliknya yang belum dibaca otomatis ditutup dan hilang dari lonceng (kolom `Dibaca` diisi `AUTO_CLOSE`).
     - Selama kontrak berstatus CLOSE, tidak ada notifikasi baru untuk kontrak itu, dari jenis apa pun.
   - Saat kontrak reopen, notifikasi berjalan lagi, tapi hanya untuk kejadian baru. Notifikasi lama tidak dimunculkan kembali.
   - Notifikasi yang tidak terkait kontrak tertentu (error sinkron, tab berganti) tetap berjalan normal.
10. **Export**: daftar kontrak terfilter sebagai xlsx dengan kolom standar, dikerjakan di server.

---

## 11. Import data awal

### 11.0 Upload Excel dengan template SKM (F2, D13)
- **Unduh template**: dibuat SKM saat diklik, berisi tab Petunjuk, `Kontrak` (satu baris = satu kontrak), `SO_MI` (satu baris = satu order, dihubungkan lewat No. Kontrak), dan `Referensi` (daftar dropdown sesuai Pengaturan saat itu). Kolom wajib: No. Kontrak, Judul Kontrak. Kolom opsional: Jenis Dok, Tahun, Populasi, Customer, End Customer, Segment, Nilai, Jumlah Lokasi, PIC, Dok Tagih BAST-1, Tahap Awal BAST-1, Tgl Masuk Tahap, Kendala, Keterangan Kendala, Catatan. Contoh: `mockup/Template_Upload_Kontrak_SKM.xlsx`.
- **Baca**: kolom dikenali dari judul header; file dibaca di browser **tanpa pustaka dari CDN** (pembaca zip + XML bawaan, `DecompressionStream`), lalu **server memeriksa ulang semuanya** sebelum menyimpan. Template dan laporan error dibuat di server sebagai Google Sheet sementara lalu diekspor ke .xlsx (D18). *(Mockup memakai pustaka luar hanya untuk peragaan.)*
- **Pratinjau** per baris: Baru, Baru dengan peringatan (tetap disimpan, mis. Customer kosong → BELUM TERDEFINISI, PIC tidak dikenal → tanpa PIC, referensi tidak dikenal → dikosongkan), Sudah ada (cocok lewat nomor atau nomor lama), Error (tidak disimpan: nomor/judul kosong, nomor dobel di file, nilai/lokasi/tanggal tidak terbaca, tanggal masa depan, tahap/kendala/dok tagih tidak dikenal, kendala tanpa keterangan). Baris SO_MI diperiksa juga (kontrak harus ada, jenis SO/MI, nomor order tidak dobel/terpakai).
- **Nomor sudah ada**: pilihan *Lewati* (default) atau *Perbarui kolom yang diisi* (sel kosong tidak menghapus; tahap & kendala kontrak lama tidak diubah).
- **Simpan**: bertahap (10–150 baris per kiriman, v5.18.0) di dalam kunci; upload ulang file yang sama aman (yang sudah tersimpan terbaca Sudah ada). Setiap kontrak baru mendapat BAST-1 (tahap & tanggal dari file, dok tagih dari file atau usulan otomatis), `SumberAwal = UPLOAD`, tidak diberi PerluVerifikasi. Log: `BUAT_KONTRAK`/`UBAH_KONTRAK` per baris + satu `UPLOAD_EXCEL` ringkasan. Laporan baris error bisa diunduh (.xlsx).
- Izin `kontrak.import` (bawaan hanya ADMIN; bisa diberikan per user, §6). User tanpa `pic.atur`: kolom PIC diabaikan, PIC = dirinya. Maksimal 1.000 baris per file.

### 11.1 Import sheet FF format lama (F3)
Alurnya: unggah sheet FF lama (xlsx) → pemetaan kolom → **pratinjau + validasi per baris** → simpan. Semua hasil import diberi `PerluVerifikasi = TRUE`.

| Kolom lama | Ke SKM |
|---|---|
| NO WO/SPK/KL | NoKontrak. JenisDok ditebak dari teksnya |
| TAHUN PROJECT, POPULASI, NAMA PELANGGAN, JUDUL KONTRAK, SEGMENT TSAT | kolom sejenis. Nilai referensi baru otomatis ditambahkan. NAMA PELANGGAN = **End customer** (pemetaan default). Customer dilengkapi saat verifikasi atau dari tab Sheet unit; sampai terisi, jenis customer BELUM TERDEFINISI |
| NILAI KONTRAK | `"Rp 95,352,000.00"` → 95352000 |
| PIC | dicocokkan dengan `Users.AliasPIC` |
| STATUS AWAL + KENDALA UMUM + KENDALA DETIL | tabel pemetaan di bawah (bisa diedit di layar import) |

| Nilai lama | Hasil |
|---|---|
| KOMPULIR EVIDENCE / KOMPULIR EVIDEN | BAST-1 tahap KOMPULIR |
| BAST ON REVIEW | tahap REVIEW_CUST ✔ (sudah dikonfirmasi) |
| BAST DONE | tahap BAST_DONE |
| BAST TAKEOUT / SERTIM AR | tahap TAKEOUT |
| BAST REVISI | kendala REV_DOKUMEN, keterangan = KENDALA DETIL |
| BAST PARSIAL | kontrak ditandai parsial, detail BAST dilengkapi PIC saat verifikasi |
| nilai lain | tahap KOMPULIR + kendala LAINNYA (keterangan = nilai asli) |

- Kalau STATUS AWAL dan KENDALA UMUM menunjuk tahap yang berbeda, pakai tahap yang paling maju.
- Nomor yang sudah ada dilewati dan dilaporkan (dicocokkan lewat nomor, nomor lama, dan Indeks arsip). Baris tanpa nomor = error, tidak disimpan.
- Sheet lama tidak punya tanggal masuk tahap: **aging BAST hasil import dimulai dari tanggal import** (hari 0).
- Tahap hasil pemetaan = tahap penutup (BAST TAKEOUT / SERTIM AR) → kontrak **langsung CLOSE** saat diimport, `TglClose` = tanggal import. Kontrak tetap ditandai PerluVerifikasi.
- Layar import: pilih file → pemetaan kolom (dikenali dari judul, bisa diubah) → pemetaan nilai STATUS AWAL/KENDALA UMUM (usulan dari tabel di atas; nilai di luar tabel diberi tanda "tebakan" atau "tidak dikenal", bisa diubah), pemetaan PIC ke Alias PIC, dan centang referensi baru (populasi/segment yang tidak dicentang dikosongkan) → pratinjau per baris → simpan → ringkasan. Masuk dari halaman Upload Excel atau Ctrl+K.
- Izin `kontrak.import`. Log: `BUAT_KONTRAK` per baris + satu `IMPORT_DATA_LAMA` ringkasan.

---

## 12. Ketentuan teknis (opsi A)

**Struktur proyek (clasp)**
```
status-kontrak-manager/
├─ SPEC.md
├─ appsscript.json   # Asia/Jakarta, V8, webapp executeAs USER_DEPLOYING + access ANYONE, Drive API v3, scope script.external_request
├─ src/
│  ├─ Code.gs        # doGet, api(token, action, payload) — satu pintu
│  ├─ Auth.gs        # login, sesi, hash password, cek izin
│  ├─ Repo.gs        # satu-satunya yang menyentuh DB; migrasi skema; cache
│  ├─ Domain.gs      # aturan §5 (fungsi murni)
│  ├─ Sheet.gs       # normKey, deteksi header/tab (fungsi murni)
│  ├─ Sync.gs        # cek, update, jejak sel, antrian, trigger
│  ├─ Import.gs · Export.gs · Backup.gs · Setup.gs
│  ├─ Index.html · Styles.html · Icons.html · App.js.html
├─ receiver/Receiver.gs  # script penerima untuk pemilik sheet (ditandai VERSI)
├─ tools/               # build: gabungkan src/ menjadi dist/Code.gs + halaman instalasi
├─ dist/                # hasil build: Code.gs, appsscript.json, install.html
└─ test/             # node --test: domain, sheet, import
```
- **Distribusi**: user cukup menyalin 2 file (`Code.gs` + `appsscript.json`) dari halaman instalasi bertombol Salin. HTML UI disematkan di dalam `Code.gs`. Update versi = salin ulang `Code.gs`, lalu *Deploy › Manage deployments › Edit › New version*. Migrasi skema berjalan otomatis saat versi baru pertama kali dibuka.
- **Konkurensi**: `LockService` untuk setiap penulisan, plus `Version` per baris. Bagian yang dikunci dibuat sependek mungkin (tanpa membaca ulang; nomor baris dari cache; Log ke tab bulanan), target ±1 dtk di server. Uji 15 simpan di detik yang sama sebelum perbaikan: antre maks ±26 dtk; batas tunggu kunci 45 dtk lalu dicoba ulang otomatis oleh antrean browser. Kalau ada konflik versi, perubahan user dibatalkan di layar dengan pesan.
- **Performa**: lihat §4.3–§4.4. Tabel kecil (Users, Ref_*, Config) di-cache 5 menit dan diperbarui setelah menulis. Penulisan hanya pada baris yang berubah. Upload/import dicicil per ±500–1.000 baris (tulis massal terukur ±19.000 sel/dtk).
- **Kuota akun gratis** (kantor tidak memakai Workspace): runtime trigger 90 menit per hari, dipakai sinkron terjadwal (F4b) dan pindah ke arsip bulanan (±1–2 menit per bulan). Sinkron hanya jalan saat ada perubahan; interval dinaikkan bila mendekati batas.
- **Keamanan**:
  - Password di-hash (SHA-256 berulang + salt), akun dikunci 15 menit setelah 5 kali gagal login.
  - Sesi berupa token di CacheService dengan masa berlaku 6 jam yang diperpanjang setiap request.
  - Semua output di-escape.
  - File DB tidak dibagikan ke siapa pun selain akun FF dan maksimal 1 admin cadangan.
- **Backup**: salinan `SKM_DB` mingguan ke folder Drive, menyimpan 8 salinan terakhir, plus tombol backup manual. File arsip & log tahun yang sudah lewat dibackup sekali saat tahunnya ditutup.

---

## 13. Setup
1. Buat **Gmail khusus unit FF**.
2. (Per target, saat F4) Kirim script penerima + kode rahasia ke pemilik sheet. Pemilik memasang, menjalankan `pasang()`, men-deploy, lalu mengirim balik Web App URL.
3. Buka halaman instalasi, salin `Code.gs` dan `appsscript.json` ke project baru di script.google.com.
4. Aktifkan Drive API (Services › Drive API).
5. Jalankan `setup()` sekali. Fungsi ini membuat file DB, isi awal referensi, admin awal, dan trigger.
6. Deploy sebagai Web app: Execute as Me, Anyone with Google account.
7. Admin login, lalu:
   1. buat user (isi AliasPIC: Edo, Unggul, Baim, Alif, …),
   2. finalkan Nilai Push,
   3. import data FF lama,
   4. tambah target lewat wizard (script penerima) → Tes koneksi → Cek saja → Update → aktifkan.

---

## 14. Cakupan v1 dan fase

Setiap fase: mockup → disetujui → **build** (atas perintah pemilik) → unit test + checklist → halaman instalasi. Update ke versi baru = salin ulang `Code.gs` + *New version*; data tetap aman karena migrasi hanya menambah.

| Fase | Isi | Setelah fase ini | Selesai bila |
|---|---|---|---|
| F0 | Web app uji dari jaringan kantor | – | Halaman terbuka, server menjawab, font Google & UrlFetch dicek. **Wajib lulus dulu** |
| F1 | Setup, Repo + migrasi skema, login + ganti password, Users, Role & izin, Log, kerangka UI (sidebar, tema terang/gelap) | Admin login dan membuat akun tim | Izin ditolak di server, semua aksi tercatat |
| F2 | Kontrak, Customer/End customer, SO/MI, BAST/BAA, tahap fleksibel, kendala, reopen, parsial, Nilai Push, panel detail, **Upload Excel template SKM (§11.0)**, pencarian nomor lama, arsip manual, **file berlapis + Indeks + arsip tahunan + reopen dari arsip (§4.3)**, **data aktif di browser + simpan di latar + feed perubahan (§4.4)**, Log per bulan (migrasi Log F1), Pengaturan (tahap, kendala, nilai push, referensi, config) | Tim input dan update status di SKM (belum sinkron) | Semua aturan §5 lulus unit test, termasuk tambah/urut ulang/nonaktifkan tahap |
| F3 | **Import data lama** (§11), Dashboard, Perlu Perhatian, atur PIC massal, Ctrl+K | Data riil masuk; admin memantau | 4 baris Lampiran A ter-import sesuai §11 · angka dashboard cocok dengan hitungan manual |
| F4a | Script penerima, wizard target (koneksi, tab TERBARU, pemetaan + validasi), Cek saja, Update, pengaman kolom | Status terkirim ke sheet unit dengan istilah seragam | Uji di **salinan** sheet lulus: kolom disisipkan, judul header diganti/hilang → ditolak, header dipakai ganda → wizard menolak, sel berformula, kontrak berulang, tab bulan baru, baris diurutkan ulang |
| F4b | Pencatat edit manual, jejak sel, notifikasi lengkap + tutup otomatis, Antrian, tab Sheet unit (§8.7), beda data & kelengkapan, sinkron terjadwal | Sistem berjalan sendiri tiap 15 menit | Sel kontrak OPEN diubah manual → notifikasi (dengan pelaku bila ada) + tidak ditimpa, lalu ditulis lagi setelah status di SKM berubah · kontrak CLOSE tidak ditulis lagi dan perubahan luar tanpa notifikasi · saat kontrak close, notifikasinya yang belum dibaca hilang dari lonceng · reopen → ditulis lagi · nomor baru masuk Antrian sekali |
| F5 | Export xlsx (kontrak, laporan, Log), **Laporan pengurusan kontrak** (tahunan/triwulan/bulanan/pilih bulan; selesai = Sertim AR), Backup mingguan + manual + pulihkan, laporan tahunan otomatis | v1 lengkap | Export sesuai filter; angka laporan cocok dengan hitungan manual; backup tersimpan dan maksimal 8 salinan; pulihkan bisa dibalik |

## 15. Nanti (sesuai kondisi lapangan, sengaja tidak dibangun di v1)
- Export ke **template customer** (unggah template → petakan kolom → isi) beserta preset per customer.
- Mode koneksi **LANGSUNG** (akun FF diberi akses Editor, tanpa script di sheet pemilik), sebagai alternatif script penerima.
- Mode tab `SEMUA` (update banyak tab sekaligus).
- Email ringkasan harian (notifikasi di aplikasi sudah masuk v1).
- Target & pace, serta indikator online/idle di dashboard.
- Saran alias otomatis untuk nomor yang mirip.
- Export/import pengaturan (JSON), panduan dan intro di aplikasi, tema terang.
- Pindah ke opsi B (server sendiri) bila volume atau kebutuhan bertambah.

---

## 16. Keputusan terbuka

| # | Hal | Status |
|---|---|---|
| D1 | Penyimpanan: A (Apps Script + file DB) atau B (server ala BAA.flow) | ✔ A (Apps Script + file DB) |
| D2 | Hak akses final | Draft §6, didiskusikan lagi. Karena berupa data, perubahannya tidak perlu ubah kode |
| D3 | Teks final Nilai Push | ✔ Disetujui (§5.5), tetap bisa diubah dari aplikasi |
| D4 | Pola nama tab bulanan Billcom | Diatur lewat wizard saat konfigurasi |
| D5 | Nama kolom milik FF di tiap sheet target | Dipetakan lewat wizard. Kalau kolomnya belum ada, pemilik sheet yang menambahkan |
| D6 | Cara koneksi ke sheet unit | ✔ Script penerima (§8.0) |
| D7 | BAA sebagai dokumen tagih | ✔ Setara BAST, teks Nilai Push tetap sama |
| D8 | Jenis customer & dokumen tagih | ✔ Customer vs End customer (salah satu kosong = BELUM TERDEFINISI); usulan BAA untuk DIRECT, BAST untuk INDIRECT/belum terdefinisi, bisa diganti per BAST (§5.7) |
| D9 | Tampilan | ✔ Desain "Orbit" (mockup), tema terang + gelap, detail = panel geser |
| D10 | Cara pasang | ✔ Salin 2 file dari halaman instalasi |
| D11 | Cara login | ✔ Username + password SKM; akuntabilitas lewat Log & riwayat (§6.2) |
| D12 | Akun pemilik | ✔ Gmail khusus FF menjadi pemilik project & `SKM_DB` (pasang baru); akses web app "Anyone with Google account" + login SKM |
| D13 | Input banyak kontrak | ✔ Upload Excel dengan template SKM di F2; import format FF lama di F3 |
| D14 | Nomor lama (alias) | ✔ Tidak tampil di tabel, ikut dicari; hasil diberi keterangan asal, waktu, pelaku, alasan |
| D15 | Penyimpanan berlapis | ✔ `SKM_DB` aktif kecil + Indeks semua kontrak + `SKM_ARSIP_<tahun>`; CLOSE > 90 hari dipindah bulanan; semua kontrak tetap bisa dicari & di-reopen (uji beban 22 Nov 2026) |
| D16 | Cara memuat & menyimpan | ✔ Data aktif dimuat sekali ke browser; simpan optimis di latar; feed perubahan tiap ±30 dtk |
| D17 | Log | ✔ `SKM_LOG_<tahun>`, satu tab per bulan (Log, RiwayatPush, SyncLog) |
| D18 | Excel tanpa CDN | ✔ Baca .xlsx di browser dengan kode sendiri; template & laporan dibuat di server lalu diekspor |
| D19 | Siapa boleh Upload Excel & Import data lama | ✔ Izin `kontrak.import`, bawaan hanya ADMIN; bisa diberikan per user lewat izin tambahan di panel user |

Sudah dikonfirmasi:
- BAST ON REVIEW → tahap Draft Review Customer.
- Billcom hanya meng-update tab bulan terbaru.
- Kontrak tanpa BAST tidak pernah CLOSE.
- Aging tidak berhenti; batas hanya untuk Perlu Perhatian.
- NAMA PELANGGAN di sheet FF lama adalah end customer.

---

## Lampiran A — Contoh data FF (fixture uji)

| NO WO/SPK/KL | TAHUN | POP | PELANGGAN | SEG | STATUS AWAL | NILAI | KENDALA UMUM | KENDALA DETIL | PIC |
|---|---|---|---|---|---|---|---|---|---|
| TEL.0317-0016/P8/LG.270/DES-A2027000/2017 | 2017 | TREG | BANK PERMATA | LBCS | BAST PARSIAL | Rp 95,352,000.00 | BAST REVISI | BAST Revisi, hanya dua lokasi diproses, 4 lokasi belum | Edo |
| TEL.0719-0488/HK.810/DES-A1000000/2020 | 2020 | SDA | BANK DANAMON INDONESIA Tbk | GOS | KOMPULIR EVIDENCE | Rp 29,730,240,000.00 | BAST ON REVIEW | REVIEW ADMIN PRM | Unggul |
| TEL.0219-0003/P8/LG.270/DES-A2020000/2019 | 2019 | PRM | PT HEXINDO ADI PERKASA | ENS | KOMPULIR EVIDENCE | Rp 206,952,000.00 | KOMPULIR EVIDEN | KOMPULIR EVIDENCE | Baim |
| TEL.0418-0152/P8/LG.270/DES-A2020000/2018 | 2018 | DIRECT | PT Wananugraha Bima Lestari | OLOS | KOMPULIR EVIDENCE | Rp 152,294,500.00 | BAST DONE | Belum takeout menunggu AO SID | Alif |

Hasil yang diharapkan:

| Kontrak | Tahap | Kendala Umum (push) | Kendala Detil |
|---|---|---|---|
| Permata | KOMPULIR, parsial, kendala REV_DOKUMEN | REVISI DOKUMEN | BAST Revisi, hanya dua lokasi … |
| Danamon | REVIEW_CUST | DRAFT REVIEW CUSTOMER | REVIEW ADMIN PRM |
| Hexindo | KOMPULIR | KOMPULIR EVIDEN | KOMPULIR EVIDENCE |
| Wananugraha | BAST_DONE | BAST DONE | Belum takeout menunggu AO SID |

Keempatnya: NAMA PELANGGAN masuk ke End customer, Customer kosong → jenis customer BELUM TERDEFINISI dan muncul di "data belum lengkap".

## Lampiran B — Sheet target yang sudah diketahui

| Nama | Spreadsheet ID | Tab | Catatan |
|---|---|---|---|
| Billcom Telkomsat 2026 | `1YtV-hUyijt-dDQCHUtDNrbswtIq_2caWx2bRsnfYaO8` | TERBARU (pindah tab tiap bulan) | ±12 MB · pasang script penerima |
| Populasi Outstanding Mansol TELKOMSAT-NEW | `1pLbTdFZE6rSh_HAyXXRmF_L3nb6JSK6rMmnZ_fOFx6Q` | FIXED: `DATA TELKOMSAT` | ±8 MB · pasang script penerima |
