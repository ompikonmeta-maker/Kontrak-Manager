# Serah terima SKM — status per 10 Des 2026 (v4.9.1)

## 1. Posisi sekarang
- **v4.9.1 · F5.2 (10 Des, dibangun)**: kontrak tanpa PIC disembunyikan di server dari MASTER tanpa `pic.atur` & VIEWER (`lihatTanpaPic_`, `saringSnap_`, `saringFeed_` → `hapus`, `cekTerlihat_` → TIDAK_ADA; di `src/server/41_Kontrak.js`). Laporan tetap hitung semua; baris tanpa PIC tak bisa dibuka. Rata-rata hari Laporan mulai Config `RATA_MULAI` (2027-01-01; `src/shared/lap.js`). Skema 11, script penerima v4. **Uji G1–G57 semua OK (10 Des) → F5 selesai.** Tidak ada temuan terbuka; fase berikutnya belum ditentukan pengguna.
- **Uji v4.9.0: G1–G44, G46, G47 OK; G45 → mockup F5.2 rev 1** (kontrak tanpa PIC tidak terlihat oleh MASTER tanpa `pic.atur` & VIEWER, disaring di server; Laporan tetap hitung semua; rata-rata hari Laporan mulai Config `RATA_MULAI` 2027-01-01). Menunggu P9–P12 + "build".
- **v4.9.0 · F5.1 (10 Des)**: PIC pindah ke MASTER yang mengubah kontrak dari detail kontrak (`KD.picAmbil`, `data.ambil`, log `PIC_OTOMATIS`); ADMIN tidak; jalur notif/Perlu Perhatian/Antrian/Gabungkan/centang/sinkron/upload tidak; kontrak tanpa PIC hanya diambil pemilik `pic.atur` (kini izin tambahan per user). Filter Diarsipkan untuk semua; Kembalikan dari arsip untuk semua MASTER. Tanpa banner & tombol Kembalikan (T1, T2). Menunggu uji **G38–G47** (panduan uji F5, URL sama). Skema 10, script penerima v4 (tidak berubah). **Perlu konfirmasi:** arti T3 (kontrak tanpa PIC disembunyikan dari MASTER tanpa Atur PIC? saat ini tidak) dan definisi "rata-rata pengurusan BAST".
- **v4.8.1 (8 Des)**: uji F5 v4.8.0 semua OK (G1–G35). Patch: 7 kartu laporan + urutan kendala ikut Pengaturan. Menunggu uji G36–G37.
- **T4 terbuka (perubahan perilaku, perlu mockup "gas")**: update oleh PIC lain (bukan ADMIN) memindahkan PIC kontrak ke user itu; aksi massal (centang) tidak; tanpa notif ke PIC lama. Ditanyakan ke pengguna: jalur lain (tombol di notif, Perlu Perhatian, Antrian aliaskan, Gabungkan, Update detil saja?), arti "admin" (role ADMIN vs izin pic.atur), user tanpa Alias PIC, kontrak tanpa PIC.
- **Versi aplikasi 4.8.0 · fase F5 · skema database 10 · script penerima v4 (tidak berubah).** F5 dibangun 9 Des (menunggu uji G1–G35): menu Laporan (`src/shared/lap.js`, `src/ui/laporan.js`), Export xlsx kontrak/laporan/Log, Backup mingguan/manual/pulihkan + backup tahunan arsip & log, laporan tahunan otomatis (`src/server/64_F5.js`, pemicu harian `tugasHarian`). Jawaban T1–T7 di HASIL-UJI. **Terbuka:** permintaan T4 "PIC pindah ke yang update terakhir" belum dibangun (butuh konfirmasi + mockup).
- Sebelumnya: **Versi aplikasi 4.7.2 (F4b.3 + tanda kendala dipakai + UIC wajib untuk CANCEL tanpa segment, arsip terkunci/Kembalikan ke aktif; kendala bawaan baru, CANCEL, Gabungkan dobel, pindah unit, cari Antrian diabaikan, perkiraan durasi) · fase F4b · skema database 9 · script penerima v4 (tidak berubah).**
- **v4.7.0 dibangun 7 Des** tanpa mockup (pengguna: "kerjakan, lalu semua yang belum dites akan saya uji"). Panduan uji F58–F66 + semua langkah lama yang belum/catatan. Tes: 157 (baru `f4b3` 6 + `f4b3.ui` 1).
- Keputusan 7 Des: (1) Batal = kendala CANCEL, UIC COMM-[segment], arsip otomatis, ditulis sekali; (2) pindah unit ditulis ke sheet sekali dengan UIC yang benar, UPDATE SI tanpa isi; (3) kontrak Batal/pindah tetap tampil (riwayat), status cancel hanya dari sisi FF. Arsip manual hanya untuk CLOSE; dobel → Gabungkan.
- F0–F4a (+F4a.1–F4a.3) LULUS uji pengguna. **F4b dibangun 2 Des 2026, menunggu uji pengguna** (panduan uji F1–F29, link §2).
- Tes: 136 (F4b menambah `f4b.server` 10 + `f4b.ui` 2). Semua lulus per file; saat suite penuh, 1–2 tes UI lama (F1/F2/F4a.3, berganti-ganti) kadang gagal karena timing → ulangi file itu sendiri.
- F4b berisi: sinkron otomatis 15 menit (07:00–20:00; per sheet Update/Cek saja/Mati; sheet baru Cek saja 2 hari lalu admin diingatkan), lonceng notifikasi (edit di luar + pelaku, pindah unit Ikuti/Tetap FF, CLOSE/arsip jadi FF lagi → Buka kembali/Tetap CLOSE, data kontrak berubah → Salin/Tidak perlu, Perlu Perhatian & perlu dilengkapi ke PIC tiap pagi, PIC ditugaskan, Antrian, galat, tab baru, pengingat Cek saja), tab Sheet unit, Perlu Perhatian dari sheet, dropdown kolom filter FF & mode Otomatis di tabel sheet, "Kirim ke sheet sekarang" per kontrak, STAFF tampil MASTER (label "ROLE · Nama").
- **F4b.2 v4.6.0 dibangun 4 Des** (UIC otomatis per kendala, Kontrak Perpanjangan + arsip, arsip Selesai/Dobel/Batal + tulis sekali, nomor mirip, salin nomor & arsip massal di tabel, nilai ribuan). Laporan uji v4.5.1: F16 gagal (diperbaiki), F20/F28/F38–F40 belum. Panduan F1–F50.
- **F4b.1 v4.5.0 dibangun 2 Des** (tanggal BAST Done, serah terima AR + penerima, UPDATE SI baru, Update detil dikosongkan saat pindah tahap, SO/MI apa adanya, kolom UPDATE SI di tabel dihapus). Menunggu uji: panduan F1–F38 (F30–F38 = v4.5.0). Pengguna sudah memasang v4.4.0 (sinkron otomatis Cek saja berjalan).
- **F4b selesai 7 Des: laporan uji v4.7.2 semua OK (F1–F70).**
- **F5 mockup rev 1 dibuat 7 Des** (link di §2). Langkah berikutnya: koreksi/jawaban T1–T7 → "build" (v4.8.0, skema 10). Rencana fase (disepakati 2 Des): **F5** = export xlsx + backup mingguan/manual + **laporan pengurusan kontrak (annual report)** tahunan / bulanan / triwulan / pilih bulan (semua kontrak tetap disimpan di SKM, tidak pernah dihapus). **F6** = desain ulang seluruh tampilan (pengguna menilai desain sekarang kurang oke; kumpulkan masukan desain di sini sampai F6 dimulai). Tiap fase mockup dulu (pengguna menulis "gas").
- **Masukan desain untuk F6:** (belum ada — catat di sini)
- **Belum diukur:** lama satu putaran otomatis di akun FF (langkah uji F28). Permintaan kecepatan E38 masih terbuka (angka rincian "di SKM" belum dikirim).
- Panduan uji: langkah yang **gagal, punya catatan, atau belum diuji dikumpulkan di paling bawah** (halaman & teks laporan; permintaan 4 Des). Generator fase berikutnya meniru `tools/make-uji-f5.py` (dibangun dari uji-f4b.html).
- Perintah pengguna: **"gas"** = buat mockup, **"build"** = mulai build. Mockup: setiap layar/bagian diberi label nomor terlihat (1, 2, 6A…).

## 2. Link halaman (artifact claude.ai, perbarui ke URL yang SAMA)
Di sesi baru, artifact dari sesi lama harus di-`read` dulu (Artifact action "read" dengan `url`), lalu publish dengan `url` + `file_path`.
**2 Des 2026: pindah ke akun Claude baru.** Halaman pasang & panduan uji F4a di-publish ulang (link baru di bawah). Link lain di tabel masih milik akun Claude lama (hanya bisa dibuka akun itu / bila di-share).
| Halaman | File sumber | URL |
|---|---|---|
| Halaman pasang F4a (dipakai untuk semua update F4a.x) | `install/install-f4a.html` (dari `npm run build`) | https://claude.ai/artifact/TdinGB3MjMb5knXuhXz8Dv (akun baru; lama: 3YSq8XodkSaXEY5g86M1Dr) |
| Panduan uji F4a (E1–E46) | `install/uji-f4a.html` (dari `python3 tools/make-uji-f4a.py`) | https://claude.ai/artifact/Fv3DptUofDmdusTMpEBggQ (akun baru; lama: SLhQSCXyKbYA5osK38V1Mp) |
| Mockup F5.2 rev 1 (kontrak tanpa PIC disembunyikan + rata-rata mulai 2027; disetujui + P9–P12, dibangun v4.9.1 skema 11) | `mockup/f52.html` (dari `python3 tools/mockup/make_f52.py` + `tools/mockup/f52_body.html`) | https://claude.ai/artifact/DqmBLhDRXAcr3gGzaASqkP |
| Mockup F5.1 rev 1 (disetujui 10 Des + jawaban T1–T4, dibangun v4.9.0) | `mockup/f51.html` (dari `python3 tools/mockup/make_f51.py` + `tools/mockup/f51_body.html`) | https://claude.ai/artifact/2bEeMoYpZzfX4kUgPYupE3 |
| **Halaman pasang F5** (dipakai untuk semua update F5.x) | `install/install-f5.html` (dari `npm run build`) | https://claude.ai/artifact/G4HZJn9f57z4YFPTBop5Ph |
| **Panduan uji F5 (G1–G57; G38–G47 = v4.9.0; G48–G57 = v4.9.1)** | `install/uji-f5.html` (dari `python3 tools/make-uji-f5.py`, dibuat dari uji-f4b.html) | https://claude.ai/artifact/9dzenehCofmsjYPcBAPr1Q |
| Mockup F5 rev 1 (disetujui 9 Des, dibangun v4.8.0) | `mockup/f5.html` (dari `python3 tools/mockup/make_f5.py` + `tools/mockup/f5_body.html`) | https://claude.ai/artifact/Pcf6KDsqHivshViYE4yL2v |
| Mockup F4b.2 rev 1 (disetujui, dibangun v4.6.0) | `mockup/f4b2.html` (dari `python3 tools/mockup/make_f4b2.py` + `tools/mockup/f4b2_body.html`) | https://claude.ai/artifact/1ZPfKozqxS7Hhj8Cs5uxoP |
| Mockup F4b.1 rev 1 (disetujui, dibangun v4.5.0) | `mockup/f4b1.html` (dari `python3 tools/mockup/make_f4b1.py` + `tools/mockup/f4b1_body.html`) | https://claude.ai/artifact/GwKYF9FvLuDd62LFAHrfLQ |
| Halaman pasang F4b (selesai) | `install/install-f4b.html` (dari `npm run build`) | https://claude.ai/artifact/3SkCoG5pArFxRKX4vTzxRM |
| Panduan uji F4b (F1–F70, semua OK) | `install/uji-f4b.html` (dari `python3 tools/make-uji-f4b.py`, dibuat dari uji-f4a.html) | https://claude.ai/artifact/MYg2n3ohzxKdezhFBLi3kj |
| Mockup F4b rev 4 (disetujui) | `mockup/f4b.html` (dari `python3 tools/mockup/make_f4b.py` + `tools/mockup/f4b_body.html`) | https://claude.ai/artifact/LTJywkMrU7fWsNFBzYH4Wy |
| Mockup F4a.3 (daftar ringkas sheet) | `mockup/f4a3.html` | https://claude.ai/artifact/2TcjUu1wBmJndpMqPobVdW |
| Mockup F4a.2 (detail kontrak, UPDATE SI) | `mockup/f4a2.html` | https://claude.ai/artifact/3Atr4C81xci3XRr6y3Dmfe |
| Mockup F4a.1 | `mockup/f4a1.html` | https://claude.ai/artifact/662LFpNuJnKLXgA51JmoTs |
| Mockup F4a | `mockup/f4a.html` | https://claude.ai/artifact/S78caHr3CxHrdGYtdsFCWq |
| Halaman pasang F3 / uji F3 / mockup F3 | `install/install-f3.html`, `install/uji-f3.html`, `mockup/f3.html` | https://claude.ai/artifact/KV4Jym4MJjuFpKSCb5ZszB · https://claude.ai/artifact/RoEyStYM3eKELBu7neCQhi · https://claude.ai/artifact/FEw7zDeptPgLgBLUcLskeT |

Akun Claude ini juga pernah membuat salinan panduan uji F4a di https://claude.ai/artifact/3pTEsx2276JXwBFkqiHDhP (tidak dipakai; yang dipakai Fv3D…).

## 3. Arsitektur
- **Apps Script web app**, satu gerbang `api(token, aksi, payload)`. Build `tools/build.js` menggabungkan `src/server/*`, `src/shared/kd.js` (aturan kontrak, dipakai server & browser), `src/shared/sync.js` (SKD: aturan sinkron), dan UI (`src/ui/*`) ke `dist/Code.gs`. `RECEIVER_CODE`/`RECEIVER_VERSI` disematkan dari `src/receiver/Penerima.gs` (regex `var SKM_VERSI = (\d+);`).
- **Penyimpanan**: file Google Sheets `SKM_DB` (tab kecil di-cache; tab besar Kontrak/BAST/OrderInternal/Kendala/Indeks/RiwayatTahap/KontrakAlias berindeks), `SKM_ARSIP_<tahun>`, `SKM_LOG_<tahun>` (tab bulanan `Log-`, `Push-` = setiap sel yang ditulis ke sheet unit, `Sinkron-` = riwayat Cek/Update). Migrasi hanya menambah (`Repo.migrasi`, `src/server/20_Repo.js`); migrasi data sekali memakai kunci `_Meta` (mis. `F4A2_DATA`, `UIC_F4A11`, `LABEL_TANPA_BAST`). Hook data F4a.2: `migrasiF4a2_` di `src/server/60_Sync.js`.
- **Browser**: data aktif dimuat sekali (boot), operasi optimis lewat `KD.jalankan` lalu diulang server; feed perubahan (`data.perubahan`).
- **Script penerima** (`src/receiver/Penerima.gs`, dipasang pemilik sheet unit; Deploy Web app: Execute as Me, akses **Siapa saja/Anyone**): aksi `info`, `baca` (+`validasi` = isi dropdown), `ambil` (v2+: satu panggilan, filter baris di sheet; v4: baca satu blok + rincian waktu `ms`), `tulis` (cek ulang judul & kunci, lewati rumus, LockService), `edit` (catatan edit manual dari `skmCatatEdit`). Semua nama berawalan `skm`/`SKM_`, tanpa `doGet`, bisa di project terpisah (`SKM_SHEET_ID`).
- **F4b**: `src/server/61_SheetUnit.js` (potret `DataUnit` per Cek, `notifSinkron_` dari hasil Cek/Update, aksi `sheet.kontrak`, `sheet.ringkas`, `target.otomatis`, `target.filter`, migrasi `migrasiF4b_`), `62_Notif.js` (modul `Notif`: kirim/selesai/tutupKontrak/simpan; aksi `notif.list/baca/putus`; `notifSaya_` di-cache per user sampai `NOTIF_SEQ` berubah), `63_Otomatis.js` (pemicu `sinkronOtomatis` → `putaranOtomatis_`, `scanHarian_`, aksi `otomatis.atur/jalankan`, `scan.jalankan`). `cekTarget_`/`updateTarget_` di `60_Sync.js` dipakai manual & otomatis. Hook notif kontrak (CLOSE, reopen, PIC) di `notifSetelahOp_` (`41_Kontrak.js`, dipanggil `terapkanHasil_`). UI: `src/ui/notif.js` (lonceng, tab Sheet unit, Perlu Perhatian dari sheet, kartu Sinkron otomatis, dropdown filter). `Repo.dataSeq()` naik hanya bila data kontrak berubah (dipakai deteksi perubahan).
- **Sinkron (SKD `rencana`)**: status baris TULIS, SAMA, SELESAI (CLOSE), LUAR (diubah di luar SKM, tidak ditimpa — dibanding `JejakSel`), FORMULA, TANPA_TERJEMAH, TIDAK_ADA (nilai tidak tersedia di sheet), BARU (→ Antrian), ABAI (pernah diabaikan di Antrian), MULTI, BUKAN, ARSIP; alarm PINDAH_UIC, KOLOM_BERUBAH, TAB_BERGANTI.

## 4. Aturan bisnis yang sudah disepakati (jangan diubah tanpa izin)
- **Ke sheet unit hanya ditulis UIC dan UPDATE SI.** UPDATE SI = `Kendala; Update detil` bila ada kendala aktif, selain itu `Tahap BAST; Update detil` (tanpa `; …` bila Update detil kosong; beberapa BAST → tahap paling belakang; parsial menunggu sisa lokasi → "Menunggu BAST lanjutan"; tanpa BAST → "Sedang dikonfirmasi ke stakeholder terkait"). Aturan Nilai Push tidak dipakai (tab disembunyikan, data tetap).
- **Update detil** per kontrak (`Kontrak.UpdateDetil`, maks 500), simpan otomatis 3 dtk setelah berhenti mengetik / tombol Simpan / Ctrl+Enter / keluar kotak; panel yang digambar ulang mengembalikan kursor.
- **Satu kendala aktif per kontrak** (kendala prioritas). Dropdown Kendala di samping UIC (jenis dari Pengaturan › Kendala, keterangan = Update detil). Kendala tampil di bawah tahap; aging kendala tetap di Perlu Perhatian.
- **UIC** per kontrak (Ref_UIC aktif: SO-FF, SO-SLAM, COMM-ENS, COMM-LBCS, COMM-GOS, COMM-OLOS, AR; BILLCO & REVAS nonaktif). Semua staff boleh ubah. **CLOSE → AR otomatis, reopen → SO-FF.**
- **Filter baris FF** per target (mis. kolom "UIC TSAT 21/11" berisi "FF"): baris unit lain tidak pernah ditulis; kontrak SKM di baris non-FF → alarm PINDAH_UIC; nomor Antrian yang ternyata non-FF ditutup otomatis (BUKAN_FF), dibuka lagi bila kemudian di baris FF.
- **Tanpa verifikasi**: import, upload, dan Antrian langsung dipakai. Daftarkan dari Antrian → 1 BAST di tahap pertama (Kompulir Eviden), UIC SO-FF, Update detil = keterangan update terakhir di sheet.
- **Terjemahan nilai** per kolom per sheet (`TargetNilai`), saran dari dropdown sheet; nilai SKM yang tidak ada di dropdown → "tidak tersedia di sheet" (sel dibiarkan, bukan alarm). Saat ini dipakai untuk UIC.
- Pemetaan kolom bertanggal (mis. "UIC TSAT 30/11") diganti **manual** tiap minggu (pengguna tidak mau otomatis).
- Cek saja di wizard = pratinjau (pakai pengaturan wizard, tidak mengisi Antrian).
- Upload/Import: izin `kontrak.import` (admin, bisa diberi per user). `sinkron.jalankan` bisa diberi per user (IzinTambahan).
- Detail kontrak: tab Detail (Proses atas, Data kontrak bawah) + Riwayat; Jenis dok, Populasi, Sumber disembunyikan; Jumlah lokasi hanya bila parsial; SO/MI sebagai daftar teks, boleh "belum ditemukan". FIELD_WAJIB: Customer, End customer, Tahun, Nilai, Segment, SO/MI.
- Halaman Google Sheet: daftar ringkas, Cek/Update semua (progres + durasi), detail sel ditulis, riwayat tulis per sheet. Pengguna suka progres & durasi.

## 5. Lingkungan pengguna
- Pengguna menguji di akun Gmail khusus FF; sheet uji: salinan "Komitmen Payment Plan Mansol Telkomsat" (tab "Data Mansol", ±1.940 baris, kolom sampai BK; UIC TSAT 30/11 = AX, UPDATE SI = BK, filter UIC TSAT 21/11 = AU). Script penerima dipasang di project terpisah dari script dashboard milik sheet itu.
- Cara update yang diajarkan ke pengguna: tempel `dist/appsscript.json` & `dist/Code.gs` (file terpisah) → jalankan `setup()` → Deploy › Manage deployments › Edit › New version. Script penerima: salin dari wizard, isi `SKM_SECRET` (+`SKM_SHEET_ID`), New version, lalu Tes koneksi.

## 6. Peta file penting
- `src/shared/kd.js` — operasi kontrak (`kontrak.buat/ubah/pic`, `bast.*`, `kendala.buka/tutup/pilih`, `order.daftar`, `alias.tambah`), `evalPush`/`updateSI`, turunan, upload & import.
- `src/shared/sync.js` — SKD: `FIELD` (field lama ditandai `1` = tidak ditawarkan), `nilaiField`, `rencana`, pola tab.
- `src/server/60_Sync.js` — target, Cek/Update, Antrian, riwayat tulis, waktu (`WAKTU_`), migrasi data F4a.2.
- `src/server/41_Kontrak.js` — API kontrak, upload, import, pengaturan, dashboard.
- `src/ui/kontrak.js` (daftar, detail, form), `src/ui/sync.js` (Google Sheet, wizard, Antrian), `src/ui/dashboard.js`, `src/ui/pengaturan.js`, `src/ui/import.js`.
- Tes per fase: `test/f*.test.js`; contoh sheet unit tiruan di `test/f4a*.test.js`.
- `src/server/64_F5.js` — export xlsx, laporan (`laporan.buat/unduh`), backup (`backup.*`), `tugasHarian`, laporan tahunan; `src/shared/lap.js` — hitung laporan (dipakai server); `src/ui/laporan.js` — halaman Laporan, jendela Export, kartu Backup, Export Log.
- Generator: `tools/build-install.js` (halaman pasang per fase; `npm run build` → install-f5.html), `tools/make-uji-f5.py` (panduan uji F5), `tools/mockup/*` (mockup).

## 7. Bila pindah ke akun Claude lain
- Kode, dokumen, mockup, halaman pasang & uji semuanya ada di repo GitHub `ompikonmeta-maker/Kontrak-Manager` branch `claude/peaceful-keller-42cnp7` — itu satu-satunya sumber yang perlu dibawa.
- Akun Claude baru: hubungkan akun GitHub yang punya akses ke repo (https://claude.ai/connect-github) dan pastikan Claude GitHub App terpasang di repo itu. Bila akun GitHub-nya berbeda, pemilik repo menambahkannya sebagai collaborator (Write).
- Artifact (link halaman di §2) milik akun Claude lama. Akun baru tidak bisa memperbaruinya, kecuali pemiliknya memberi akses edit lewat menu Share di halaman itu. Cara paling aman: akun baru mem-publish ulang dari file di repo (`install/install-f4a.html`, `install/uji-f4a.html`, `mockup/*.html`) sebagai artifact baru, lalu ganti link di §2.
- Repo baru akun GitHub lain: `eruude/Status-Kontrak-Manager` (kosong per 2 Des 2026; isi disalin dari repo lama bila akses sudah beres). Generator `tools/make-uji-f*.py` & `tools/mockup/make_f4a*.py` kini memakai path relatif (tidak lagi `/home/user/Kontrak-Manager/`).
- Aplikasi SKM (Apps Script, SKM_DB, script penerima di sheet unit) ada di akun Google FF, tidak terpengaruh pergantian akun Claude.
