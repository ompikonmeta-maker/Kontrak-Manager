# Hasil uji di lingkungan asli

Catatan hasil uji yang dijalankan pemilik di akun Google dan jaringan kantor (bukan simulasi).

## F0 · uji koneksi — LULUS (19 Nov 2026)

| Pemeriksaan | Hasil |
|---|---|
| Halaman terbuka dari jaringan kantor | OK |
| Server menjawab (google.script.run) | OK · 954 ms |
| Font Google (Plus Jakarta Sans) | OK · termuat |
| Server memanggil Web App lain (UrlFetch) | OK · status 302 |
| Browser | OK · Chrome 157, transisi tema didukung |

Catatan: percobaan pertama UrlFetch gagal karena izin `script.external_request` tidak tercentang di
layar izin Google (granular consent). Setelah izin diberikan ulang, lulus. Sejak itu ditambahkan fungsi
`mintaIzin()` (F0 v1.2, F1 v1.0.1) dan langkah "Select all" di halaman pasang.

## F0 · ulang di akun FF (serviceintegrasi@gmail.com) — LULUS (20 Nov 2026)

F0 v1.2: halaman OK · server 677 ms · font termuat · UrlFetch status 302 · Chrome 157. Izin lengkap sejak awal.

## F1 · fondasi

**Akun pribadi (19 Nov 2026, kini tidak dipakai):** `setup()` berhasil, kesehatan 6/6. Temuan "Akses file: 2 akun"
→ diperbaiki di v1.0.2 (daftar akses unik + email ditampilkan).

**Akun FF (20 Nov 2026), v1.0.2 — terpasang:**
- `SKM_DB` dibuat 10:46:08 oleh `setup()`, pemilik serviceintegrasi@gmail.com, migrasi v0 → v1, 5 tab.
- Pemeriksaan kesehatan 6/6 hijau; akses file **1 akun** (perbaikan v1.0.2 terkonfirmasi).
- Checklist Bagian B (akun, izin, kunci akun, reset, Log): **lulus**, lihat di bawah.

**Laporan pengguna (20 Nov 2026), v1.0.2:** langkah B12 (Simpan izin) terasa lama; refresh halaman
sempat menggantung (juga di Incognito).
→ diperbaiki di **v1.0.3** (diukur dengan Apps Script tiruan, `test/f1.perf.test.js`):

| Alur | v1.0.2 | v1.0.3 |
|---|---|---|
| Simpan izin (B12) | 3 panggilan server, 23 operasi Sheet | 1 panggilan, 6 operasi |
| Ubah user | 3 panggilan, 13 operasi | 1 panggilan, 4 operasi |
| Buka / refresh halaman | 3 panggilan berurutan | 1 panggilan (`boot`), 0 operasi Sheet |

Caranya: judul kolom diingat (memo + cache), format teks diatur sekali saat baris sheet ditambah,
Log ditulis sekaligus di akhir permintaan, cache diperbarui setelah menulis (bukan dibuang), dan jawaban
server membawa data terbaru. Sekalian diperbaiki: tab (termasuk Log) gagal ditulis setelah 1.000 baris.
Jeda "cold start" Apps Script 1–3 detik pada panggilan pertama setelah lama tidak dipakai tetap ada.

**Checklist lengkap (20 Nov 2026), akun FF — LULUS 26/26:**
- F0: A1 pasang, A2 buka dari PC kantor, A3 salin hasil — OK.
- F1: B1–B23 semua OK (setup & ulang setup, login salah/benar, wajib ganti password, buat akun ADMIN pribadi
  & staff uji, login staff di Incognito, izin berlaku tanpa login ulang, izin ditolak di server, kunci & buka
  kunci akun, reset password mengakhiri sesi, pengaman admin terakhir, hapus hanya tanpa aktivitas, Log lengkap,
  pemeriksaan sistem, login akun pribadi, admin awal dinonaktifkan, tema & ponsel).
- Catatan: judul laporan masih tertulis "F0 v1.0 + F1 v1.0.0" karena teks tetap di halaman uji (sudah
  dibetulkan). Uji dijalankan di v1.0.2; v1.0.3 hanya mengubah kecepatan, perilaku sama (55 tes otomatis lulus).

**Kesimpulan: F0 & F1 selesai. F2 boleh dibangun setelah mockup F2 disetujui dan pengguna menulis "build".**

## Uji beban (22 Nov 2026, akun FF, uji/Code.gs v1.0, browser dari rumah)

Data tiruan ±3 tahun: DB aktif 3.000 kontrak, indeks 18.000, arsip 2024/2025/2026, pembanding tanpa arsip 18.000, Log 300.000 baris.
Tulis massal: 19.283 sel/dtk.

| Ukuran (server) | Waktu |
|---|---|
| Baca kontrak aktif 3.000 × 36 | 1,16 dtk |
| Baca 18.000 × 36 (tanpa arsip) | 5,1 dtk |
| Cari nomor di indeks (TextFinder) | 0,44 dtk |
| Detail kontrak aktif (TextFinder 4 tab) | 1,76 dtk |
| Cari + detail kontrak arsip | 3,2 dtk |
| Simpan 1 perubahan (kunci + kontrak + riwayat + 3 log) | 2,8 dtk |
| Tambah 1 baris ke Log 300.000 | 1,5 dtk |
| Baca 300 log terakhir | 0,12 dtk |
| Filter Log setahun per user | 18,4 dtk |
| Cache 1,6 MB (19 potong) simpan + ambil | 1,45 dtk, utuh |
| Pindah 300 kontrak ke arsip / kembali | 28,8 / 26,7 dtk |
| Reopen 1 kontrak dari arsip | 5,0 dtk |

| Dari browser | Median |
|---|---|
| Panggilan kosong | 0,91 dtk |
| Halaman daftar | 2,3 dtk |
| Detail aktif | 3,0 dtk |
| Cari & buka arsip | 4,1 dtk |
| Simpan | 3,8 dtk |
| 15 buka daftar di detik yang sama | median 4,2 · maks 7,2 dtk |
| 15 simpan di detik yang sama | median 15,0 · maks 29,8 dtk (antre maks 26 dtk) |

Kesimpulan: arsip per tahun terbukti perlu (baca 4× lebih cepat). Platform lebih lambat dari perkiraan awal bila setiap
klik memanggil server, sehingga diusulkan: data aktif dimuat sekali ke browser, simpan optimis di latar, Log per bulan,
bagian simpan yang dikunci dipersingkat.

## F2 v2.0.0–2.0.2 — dibangun 22 Nov 2026, diuji di akun FF (C1–C27 OK, termasuk C24 log audit)

- Tes otomatis: aturan bersama (`f2.kd`), server dari ujung ke ujung (`f2.server`: kontrak, konflik versi, feed, izin,
  indeks pulih sendiri, upload, arsip/reopen, pengaturan, template Excel, migrasi Log F1), UI browser (`f2.ui`).
- Pindah tahap ≤ 14 operasi Sheet; membuka/memuat ulang halaman = 1 panggilan server (`boot` membawa data aktif).
- Panduan uji: install/uji-f2.html (27 langkah). Halaman pasang: install/install-f2.html.

## F3 v3.0.0 — dibangun 25 Nov 2026, diuji di akun FF 27 Nov 2026 (D1–D21 OK kecuali D16)

- Fitur: Dashboard (angka utama, alur per tahap, tim per PIC + update 7 hari, Kendala Umum, kualitas data), Perlu Perhatian
  (5 kelompok + aksi cepat), Tim FF / Milik saya (STAFF dibuka Milik saya), Ctrl+K (kontrak aktif, kontrak lama di arsip, perintah),
  Import data lama (§11.1), izin `kontrak.import` + izin tambahan per user (D19), migrasi skema v2 → v3.
- Tes otomatis: `f3.server` (izin & izin tambahan, migrasi v2→v3, pemetaan Lampiran A, import langsung CLOSE + aging dari tanggal import,
  impor ulang aman, PIC untuk STAFF, ringkasan dashboard + cache), `f3.ui` (alur lengkap admin & STAFF, ponsel). Semua 91 tes lulus.
- Membuka halaman tetap 1 panggilan yang ditunggu (`boot`); ringkasan "update 7 hari" ikut di `boot` bila ada di cache 1 jam,
  bila belum diminta di latar.
- Contoh file: mockup/Contoh_Data_FF_Lama.xlsx (tools/mockup/make_ff_lama.py).
- Panduan uji: install/uji-f3.html (21 langkah). Halaman pasang: install/install-f3.html.

### F3 v3.0.1 (27 Nov 2026) — perbaikan dari uji · diuji ulang di akun FF: D16, menu samping, versi OK → F3 LULUS
- D16: kontrak yang **diarsipkan manual** (Arsip = ya, tetap di data aktif) tidak muncul di Ctrl+K. Sekarang ikut dicari di Ctrl+K
  (label "diarsipkan") dan di pencarian halaman Kontrak (kartu "Kontrak diarsipkan" dengan alasannya). Kontrak lama di arsip tahunan
  (CLOSE > 90 hari) tetap dicari lewat Indeks seperti sebelumnya.
- Menu samping bisa diringkas jadi ikon saja (tombol ☰ di kiri atas), diingat per browser; bawaan ringkas bila layar < 1200 px.

## F4a v4.0.0 — dibangun 27 Nov 2026 (menunggu uji di salinan sheet unit)

- Script penerima `src/receiver/Penerima.gs` (info, baca, tulis, edit; `pasang()` pencatat edit) dijalankan APA ADANYA di sheet tiruan
  (`test/helpers/fakeunit.js`), SKM memanggilnya lewat UrlFetch tiruan.
- Tes: `f4a.receiver` (kode rahasia, baca kolom yang diminta saja, tulis hanya sel diminta, judul/urutan berubah → batal, rumus tidak ditimpa,
  pencatat edit; aturan SKD: judul, pemetaan, validasi wizard, pola tab bulanan, rencana tulis), `f4a.server` (wizard, Cek saja tidak menulis,
  Update + titik awal + jejak + riwayat push, edit manual tidak ditimpa, update FF menang, CLOSE berhenti ditulis, reopen ditulis lagi,
  kolom disisipkan, judul diganti, urutan berubah saat menulis, web app tanpa akses, tab bulan baru, izin), `f4a.ui` (wizard → simpan + Update,
  status di Dashboard/Perlu Perhatian/detail, STAFF). Semua 105 tes lulus.
- Panduan uji: install/uji-f4a.html (22 langkah, di salinan sheet). Halaman pasang: install/install-f4a.html.

### F4a v4.0.1 (30 Nov 2026) — sebelum uji
- Sheet salinan Mansol ternyata sudah punya script lain (dashboard dengan `doGet` dan `const SHEET_ID`). Script penerima diubah supaya aman
  berdampingan: tidak punya `doGet`, semua nama berawalan `skm`/`SKM_` (`SKM_SECRET`, `skmPasang`, `skmCatatEdit`), dan bisa dipasang di
  **project terpisah** dengan mengisi `SKM_SHEET_ID`. Tes baru: berdampingan dengan script dashboard, dan mode project terpisah.

### F4a v4.0.2 (30 Nov 2026)
- E5 gagal 401 karena akses web app penerima "Siapa saja yang memiliki Akun Google". Solusi: akses **Siapa saja**. v4.0.2 menambah token
  Bearer; pengguna memilih tetap di v4.0.1.

## F4a.1 v4.1.0 — dibangun 1 Des 2026 (menunggu uji)
- UIC per kontrak, filter baris FF, terjemahan nilai per sheet, Cek saja 1 panggilan (penerima v2, fallback v1), Antrian kontrak baru.
- Tes baru `f4a1.server` (filter FF + pindah UIC, terjemahan, v2 satu panggilan & fallback v1, antrian daftar/alias/abaikan, verifikasi tidak dikirim).
  Semua 112 tes lulus. Panduan uji: install/uji-f4a.html langkah E22–E27.

### F4a.1 v4.1.1 (1 Des 2026) — dari uji pengguna
- Saran terjemahan UIC menampilkan isi kolom lain (TELKOM/TELKOMSAT), bukan dropdown kolom AX: saran dulu disimpan per field dan tidak
  dimuat ulang saat pemetaan diganti. Sekarang dimuat ulang per kolom, dan script penerima v3 membaca daftar dropdown (validasi data).
- Daftar UIC diganti, tambah nilai UIC dari wizard, status "Nilai tidak tersedia di sheet" (TIDAK_ADA). Tes baru: migrasi UIC sekali,
  daftar dropdown v3 (v2 → null), TIDAK_ADA tidak menulis dan bukan alarm. Semua 115 tes lulus.

### F4a.1 v4.1.2 (1 Des 2026) — dari uji pengguna
- Antrian berisi kontrak milik unit lain (contoh TEL.1101/LG.270/DR3-1110000/2017, UIC COMM-LBCS). Sebab: Cek saja di langkah 4 wizard
  untuk target yang sudah ada memakai pengaturan TERSIMPAN (belum ada filter), dan hasilnya langsung mengisi Antrian. Perbaikan: pratinjau
  wizard memakai filter/tab/terjemahan wizard dan tidak mengisi Antrian; Cek tersimpan menutup otomatis nomor yang ada di baris non-FF
  (status BUKAN_FF). Tes baru di f4a1.server.

### Laporan uji pengguna F4a v4.1.2 (1 Des 2026)
- E1–E15, E17 OK. E5, E9, E10 lambat. **E16 GAGAL**: Update setelah baris diurutkan → "KONEKSI · Jawaban bukan dari script penerima SKM".
  Isi jawaban tidak tercatat, penyebab belum pasti. E18–E28 belum diuji.
- v4.1.3: coba ulang sekali untuk jawaban bukan JSON / HTTP 5xx, pesan galat memuat cuplikan jawaban Google, rincian waktu di hasil
  (untuk melihat lambatnya di sheet atau di SKM), info script penerima hanya nama tab. Tes baru di f4a1.server. Semua 117 tes lulus.

### Laporan uji pengguna F4a v4.1.3 (1 Des 2026)
- E1–E28 OK (E16 baris diurutkan kini OK). Catatan: Antrian menulis "sudah ada di Antrian" padahal kosong (nomor berstatus diabaikan).
  Waktu Update: total 33 dtk (ambil 24,9 · tulis 3 · SKM 5,1).
- Masukan 9 poin → mockup F4a.2 (`mockup/f4a2.html`), keputusan: Update detil per kontrak; UPDATE SI = Kendala/Tahap; Update detil;
  satu kendala prioritas; CLOSE → AR, reopen → SO-FF; verifikasi dihapus (146 kontrak ditandai terverifikasi); Antrian → BAST Kompulir;
  SO/MI boleh "belum ditemukan"; script penerima v4.

## F4a.2 v4.2.0 — dibangun 1 Des 2026 (menunggu uji)
- Tes baru: `f4a2.server` (UPDATE SI ke sheet, CLOSE → AR, Antrian diabaikan & BUKAN_FF dibuka lagi, migrasi data sekali, waktu penerima v4),
  `f4a2.ui` (detail ringkas, Update detil + Kendala, SO/MI teks + belum ditemukan, PIC/UIC sekaligus, CLOSE → AR, ponsel).
  Tes lama disesuaikan dengan aturan baru (nilai sheet kini label tahap/kendala). Semua 122 tes lulus.
- Ditemukan & diperbaiki saat tes: menyimpan Update detil di tengah event blur membuat panel digambar ulang → galat DOM; simpan ditunda.
- Panduan uji: install/uji-f4a.html langkah E28–E38.

### Laporan uji pengguna F4a v4.2.0 (2 Des 2026)
- E1–E39 OK. Waktu Update: total 14,9 dtk (ambil 5,9 · tulis 3 · SKM 6; di dalam penerima: buka 1,1 · judul 0,3 · data 2,3 · rumus 0,8),
  sebelumnya 33 dtk.
- Masukan: Update detil tersimpan terlalu cepat dan kursor lepas saat mengetik; label kontrak tanpa BAST; tampilan banyak sheet unit.

### F4a.2 v4.2.1 (2 Des 2026)
- Panel digambar ulang (data tersegarkan) membuat kotak Update detil kehilangan kursor. Sekarang kursor & posisi ketik dikembalikan, isian
  disimpan sebagai draf; simpan otomatis 3 detik setelah berhenti, tombol Simpan, Ctrl+Enter, atau keluar kotak.
- Label "Sedang dikonfirmasi ke stakeholder terkait" (hitung ulang sekali saat setup). Rincian waktu di SKM. Semua 122 tes lulus.

## F4a.3 v4.3.0 — dibangun 2 Des 2026 (menunggu uji)
- Daftar ringkas sheet unit, Cek/Update semua (progres & durasi), daftar sel yang ditulis, riwayat tulis per sheet.
- Tes baru `f4a3.ui` (server: daftar sel & riwayat tulis; UI: buka/tutup baris, Update semua 2 sheet, detail sel, riwayat + saringan, ponsel).
  Semua 124 tes lulus. Panduan uji: install/uji-f4a.html langkah E42–E45.

### Laporan uji pengguna F4a v4.3.0 (2 Des 2026) — LULUS
- E1–E46 semua OK (F4a, F4a.1, F4a.2, v4.2.1, F4a.3). Catatan E38: kecepatan sudah diterima; perbaikan lanjutan boleh selama tidak
  mengganggu operasional. Angka rincian "di SKM" belum dikirim.
- Catatan halaman uji: label langkah E28 dan E39–E41 ikut tertulis "v4.3.0" (seharusnya v4.2.0 / v4.2.1) karena penggantian teks versi
  di generator; isi langkahnya benar.
- Fase F4a (termasuk F4a.1–F4a.3) selesai. Berikutnya F4b.

## F4b v4.4.0 — dibangun 2 Des 2026 (menunggu uji)
- Mockup F4b rev 4 disetujui ("build"). Sinkron otomatis tiap 15 menit (07:00–20:00), lonceng notifikasi, tab Sheet unit, Perlu Perhatian dari sheet,
  kolom filter FF & mode Otomatis per sheet, MASTER.
- Tes baru: `f4b.server` (10: edit di luar + pelaku, pindah unit Tetap FF/Ikuti, CLOSE ditandai FF lagi + Tetap CLOSE, reopen menutup notif, data berubah
  + Tidak perlu/Salin, Kirim per kontrak, kolom filter, sinkron otomatis: jam aktif/Cek saja/Update/dilewati/pengingat, pemeriksaan pagi + ringkasan,
  PIC digabung), `f4b.ui` (2: lonceng & aksi, tab Sheet unit, Perlu Perhatian, halaman Google Sheet, MASTER, layar HP). Total 136 tes.
- Semua tes lulus bila dijalankan per file. Saat seluruh suite berjalan bersamaan, 1–2 tes UI lama (F1/F2/F4a.3, berganti-ganti) kadang gagal karena
  timing; diulang sendiri lulus. Ras di "Update semua" (tampilan akhir digambar setelah memuat ulang daftar) dibetulkan.
- Belum diukur di akun FF: lama satu putaran otomatis dengan sheet asli. Script penerima tidak berubah (v4).
- Panduan uji: install/uji-f4b.html langkah F1–F29.

### Laporan uji pengguna F4a v4.3.0 — ulang lengkap (2 Des 2026, setelah pindah akun Claude)
- E1–E40, E42–E46 OK. E34 OK dengan catatan: isi Nomor SO/MI diubah SKM saat disimpan ("123456" → "SO 123456", "MI.9800" → "MI 9800");
  pengguna ingin teks disimpan persis seperti diketik → F4b.1.
- E41 (rincian waktu "di SKM") belum: pengguna tidak tahu angka mana yang dikirim → dijelaskan di chat (salin baris "Waktu …" hasil Update).
- Riwayat sinkron di akun FF sudah memuat CEK Oleh "otomatis" (13:21, 16:21) → F4b v4.4.0 sudah terpasang dan sinkron otomatis berjalan (mode Cek saja).
- Masukan baru (→ mockup F4b.1): tanggal BAST Done; tanggal serah terima AR + nama penerima AR; UPDATE SI tahap BAST Done/Takeout memakai tanggal &
  nama itu; kolom UPDATE SI di tabel Kontrak disembunyikan; Update detil dikosongkan saat pindah tahap.
- E41 (dikirim 2 Des): Waktu 29,5 dtk · ke sheet unit: ambil 12,9, tulis 3,8 (di penerima: buka 6,1, judul 0,5, data 3,3, rumus 1,3) · di SKM 12,8
  (baca database 4,2, rencana 0,1, simpan jejak, log & hasil 7,6). Dibanding 14,9 dtk (v4.2.0): "buka" di penerima 1,1 → 6,1 (sisi Google, berubah-ubah);
  "simpan" di SKM naik — sejak F4b ikut menulis potret DataUnit + notifikasi. Kandidat optimasi berikutnya (belum dikerjakan).
- Keputusan F4b.1: Update detil tetap ikut ditulis di BAST Done (bila diisi) — karena dikosongkan saat pindah tahap, biasanya kosong; kontrak lama tanpa
  tanggal pakai tanggal masuk tahap; nama penerima AR ketik bebas; tahap lain tetap "Tahap; Update detil".

## F4b.1 v4.5.0 — dibangun 2 Des 2026 (menunggu uji)
- Mockup F4b.1 rev 1 disetujui ("build"). Tanggal BAST Done; serah terima AR + nama penerima; UPDATE SI baru; Update detil dikosongkan saat pindah tahap;
  SO/MI apa adanya; kolom UPDATE SI di tabel Kontrak dihapus; Perlu Perhatian nama penerima AR.
- Tes baru: `f4b1` (4: rumus UPDATE SI, reopen mengosongkan, SO/MI apa adanya + data lama + SO-A≠MI-A, migrasi + tulis ulang sekali) dan `f4b1.ui` (1). Tes lama
  disesuaikan (rumus CLOSE, SO/MI teks asli, kolom tabel). Total 141 tes; semua lulus per file (suite penuh: 1 tes UI lama F4a.3 sesekali gagal timing, diulang lulus).
- Panduan uji: install/uji-f4b.html langkah F30–F38. Script penerima tidak berubah.

## v4.5.1 — perbaikan dari uji F4b (3 Des 2026)
- Laporan pengguna: "Ikuti sheet" tidak bisa memilih BILLCO (UIC nonaktif tidak ada di dropdown) → dropdown kini memuat semua UIC (nonaktif ditandai) + nilai dari sheet.
- Laporan pengguna: hasil Cek terus menulis "2 nomor ditutup otomatis (BUKAN_FF)" dan "2 baru masuk Antrian" walau Antrian kosong → nomor yang muncul di baris FF
  dan di baris unit lain bolak-balik (didaftarkan lalu ditutup tiap Cek). Kini nomor yang punya baris FF tetap milik FF. Aturan yang sama untuk kontrak: kontrak yang
  masih punya baris FF di sheet itu tidak dianggap pindah unit (alarm & notif PINDAH_UIC hanya bila tidak ada baris FF lagi).
- Tes baru di `f4b.server`; total 142 tes, semua lulus (suite penuh lulus). Script penerima tidak berubah. Panduan uji F39–F40.

### Masukan pengguna 4 Des 2026 (→ mockup F4b.2)
- Arsipkan dari tabel Kontrak; tombol salin nomor kontrak di tabel; UIC (kiri) & Kendala (kanan) dipindah ke atas kotak Update detil.
- Tiga jenis arsip: (1) otomatis CLOSE > 90 hari (sudah ada), (2) manual untuk kontrak CLOSE, (3) otomatis saat kendala "Kontrak Perpanjangan": UIC → SO-SLAM,
  Update detil "Butuh BAPL/BAPLA", UPDATE SI "Kontrak Perpanjangan: Butuh BAPL/BAPLA", bisa dibuka lagi. Temuan: K-000020 (CLOSE) diarsipkan manual sebelum
  nilai penutup tertulis → di sheet tetap SO-FF, baris berstatus "Diarsipkan · dilewati".
- UIC otomatis per jenis kendala (Pengaturan › Kendala): Revisi Kontrak → COMM-[segment], Revisi Dokumen → SO-FF, Return Customer → SO-FF,
  Kendala Sisi Customer → COMM-[segment], AO_SID NOK → COMM-[segment], lainnya diatur/dipilih manual; tanpa kendala = FF.
- Pertanyaan normalisasi nomor kontrak (spasi, titik/garis miring berlebih) di SKM & banyak sheet.
- Nilai kontrak dengan pemisah ribuan di semua menu (tab Sheet unit menampilkan 1860000).
- Hasil Cek 04/12 10:47 masih menulis "2 ditutup otomatis (BUKAN_FF)" + "2 baru masuk Antrian" → perlu dipastikan versi terpasang (perbaikan di v4.5.1).
- Keputusan 4 Des: UPDATE SI Kontrak Perpanjangan pakai titik koma; segment kosong → UIC dipilih manual dan segment ikut terisi; arsip manual untuk semua
  kontrak (Selesai/Dobel/Batal); Kontrak Perpanjangan dibuka lagi → UIC SO-FF + Update detil kosong; nomor mirip dikumpulkan untuk dikonfirmasi (tidak otomatis).
  Mockup F4b.2 rev 1 dibuat. Pengguna belum memasang v4.5.1 saat Cek 04/12 10:47.

### Laporan uji pengguna F4b v4.5.1 (4 Des 2026)
- F1–F15, F17–F19, F21–F27, F29–F37 OK. F38–F40 belum (diuji setelah v4.6.0). F20 belum (tidak paham maksudnya → dijelaskan di chat).
- F16 GAGAL: kontrak arsip (K-000020, diarsipkan manual saat CLOSE sebelum AR tertulis) tidak memunculkan notif "ditandai FF lagi" walau sheet SO-FF. Penyebab: sel itu
  memang tidak pernah berisi AR (SKM tidak pernah menulisnya), jadi tidak ada perubahan "dari bukan FF ke FF". Diperbaiki di v4.6.0: arsip Selesai ditulis sekali
  (AR + UPDATE SI); sesudah itu perubahan ke SO-FF memunculkan notif.
- F19 OK, catatan: Kirim ke sheet sekarang untuk 1 sel terasa lama (tetap membaca seluruh sheet dulu, ±10–30 dtk). Belum dioptimasi.
- F22 OK, catatan: nomor baru di Antrian → notif ke admin & yang mengurus Antrian; setelah didaftarkan dengan PIC → notif ke PIC (v4.6.0).
- F28 belum: pengguna bertanya apakah Claude bisa mengambil angka sendiri → tidak (aplikasi di akun Google FF, butuh login).
- Masukan: kolom keterangan di jendela pindah tahap (maju) dihapus (v4.6.0).

## F4b.2 v4.6.0 — dibangun 4 Des 2026 (menunggu uji)
- Mockup F4b.2 rev 1 disetujui ("build"). Tes baru `f4b2` (4) + `f4b2.ui` (1); tes lama disesuaikan (jumlah jenis kendala, klik baris tabel). Total 147 tes;
  semua lulus per file (suite penuh: 1 tes UI lama F1 sesekali gagal timing, diulang lulus). Panduan uji F41–F50. Script penerima tidak berubah.

### Laporan uji pengguna F4b v4.6.0 (7 Des 2026)
- OK: F1–F19, F21–F27, F29–F38, F41, F42, F45, F47–F50. F16 kini OK (setelah arsip Selesai ditulis sekali).
- Dengan catatan: F20 (tidak paham) · F40 (Ikuti sheet ke BILLCO: kontrak tetap OPEN/Kompulir, BAST tidak close, Riwayat tidak menampilkan perubahan) ·
  F43 (mekanisme arsip manual perlu dipertimbangkan: Batal seharusnya ditulis ke sheet & UIC ke COMM sebagai kendala; Dobel seharusnya dialiaskan sejak awal) ·
  F44 (salah minta: urutan Kendala → UIC → Update detil; kendala harus bisa dipilih sebelum Update detil) · F46 (Buka lagi = tombol di detail).
- Belum: F28 (putaran terakhir 07/12 09:05: 0 sheet dicek, 3,7 dtk; minta perkiraan 5–10 sheet) · F39 (tidak paham).
- Masukan lain: tanda sedang proses di tombol (klik berulang); kolom UIC di sheet di Antrian (TEL.339 & TEL.447 ternyata bukan FF, terlewat dipindah pemilik sheet);
  ikon salin di semua nomor kontrak; Arsipkan masih muncul untuk yang sudah diarsipkan; nilai kontrak = jumlah baris FF nomor yang sama (Bank Jateng 8 × 3.348.000 = 26.784.000).
- v4.6.1 (7 Des) memperbaiki: tanda proses, urutan Kendala/UIC/Update detil + kendala tanpa wajib Update detil, salin nomor, Arsipkan, nilai = jumlah baris FF,
  UIC di sheet di Antrian, Riwayat dimuat ulang. Tes baru di `f4b2`; total 148 tes, semua lulus (suite penuh). Panduan uji F51–F57.
- Menunggu keputusan (mockup F4b.3): Batal/Dobel/Pindah unit sebagai alur (kendala), bukan arsip manual; Ikuti sheet → kontrak keluar dari FF.

## F4b.3 v4.7.0 — dibangun 7 Des 2026 (menunggu uji)
- Permintaan 7 Des: nomor yang diabaikan di Antrian harus keluar saat mencari (UIC bisa kembali FF); perkiraan durasi Cek/Update saat berjalan supaya PIC bisa
  mengerjakan hal lain; baris kendala LAINNYA (label Kontrak Perpanjangan) kodenya tidak bisa diedit → jadikan Perpanjangan; daftar kendala di screenshot jadi bawaan.
- Keputusan: (1) Batal = kendala CANCEL (COMM-[segment], arsip otomatis, ditulis sekali) — ya; (2) pindah unit ditulis ke sheet sekali, UIC yang benar, UPDATE SI
  tanpa isi; (3) kontrak Batal tetap muncul (riwayat; status cancel hanya dari sisi FF). Usulan Claude ikut dibangun: arsip manual hanya CLOSE; dobel → Gabungkan.
- Dibangun tanpa mockup atas permintaan pengguna ("seluruh tes yang belum dilakukan setelah kamu kerjakan chat ini"). Tes baru `f4b3` (6) + `f4b3.ui` (1); tes lama
  disesuaikan (versi, jumlah jenis kendala, import kendala tak dikenal → Kendala Sisi Customer, arsip massal hanya CLOSE + Gabungkan). Total 157 tes, semua lulus
  per file (suite penuh: 1 tes UI F1 gagal timing, diulang sendiri lulus). Panduan uji F58–F66; F43 & F45 teksnya diperbarui. Script penerima tidak berubah.
- Belum diverifikasi di akun FF: kecepatan nyata Cek/Update (perkiraan durasi baru akurat setelah satu kali jalan per sheet di browser itu).
- v4.7.1 (7 Des): pengguna tidak paham kolom "Aktif di kontrak" (angka = jumlah kontrak dengan kendala itu yang belum selesai). Diganti tanda Masih dipakai /
  Tidak dipakai (klik → Kontrak tersaring kendala), peringatan + daftar kontrak saat menonaktifkan, filter Kendala aktif di menu Kontrak. Panduan uji F67.

### Laporan uji pengguna F4b v4.7.1 (7 Des 2026)
- OK: F1–F38, F40–F45, F47–F58, F60–F67 (termasuk F20, F28 yang sebelumnya belum). F39 OK tapi tidak paham maksudnya (dijelaskan di chat).
  F46 OK, pertanyaan: Buka lagi hanya lewat tombol? → tombol "Buka lagi" di atas detail (kini juga lewat centang › Kembalikan ke aktif).
- F59 GAGAL: CANCEL di kontrak tanpa Segment (K-000002, TEL.1098.4432) → UIC tidak terisi dan tidak bisa dipilih karena kontrak langsung diarsipkan.
- Masukan: kontrak diarsipkan jangan menampilkan pilihan PIC/UIC (bilah centang), cukup tombol kembalikan ke aktif.
- v4.7.2 (7 Des) memperbaiki: UIC wajib dipilih di jendela konfirmasi bila tidak bisa otomatis; PIC/Kendala/UIC terkunci (teks) untuk kontrak diarsipkan;
  bilah centang kontrak diarsipkan → Kembalikan ke aktif (N). Tes baru di `f4b3` + `f4b3.ui`. Panduan uji F68–F70.

### Laporan uji pengguna F4b v4.7.2 (7 Des 2026)
- **Semua OK: F1–F70** (termasuk F59 ulang, F68 CANCEL tanpa Segment, F69 arsip terkunci, F70 centang → Kembalikan ke aktif).
- **Fase F4b selesai.** Berikutnya F5 (mockup dulu, pengguna menulis "gas").

## F5 v4.8.0 — dibangun 9 Des 2026 (menunggu uji)
- Mockup F5 rev 1 disetujui ("build") dengan jawaban: T1 selesai = Sertim AR; T2 tidak ada yang selesai sebelum ada keterangan Sertim AR (CLOSE tanpa tanggal
  Sertim AR tidak dihitung, ditampilkan sebagai catatan); T3 tidak ada format laporan tahunan khusus; T4 semua boleh lihat laporan semua PIC; T5 tombol Pulihkan
  (admin, ketik PULIHKAN); T6 backup Minggu 02.00 simpan 8; T7 laporan tahunan otomatis 1 Januari + notifikasi.
- T4 juga berisi permintaan baru: "saat diupdate olehnya PIC pindah ke yang update terakhir". **Belum dibangun** (mengubah aturan PIC; perlu konfirmasi aksi
  mana yang dihitung + mockup).
- Tes baru `f5` (8) + `f5.ui` (1); tes lama disesuaikan (versi 4.8.0, skema 10, Config 22 baris). Total 165 tes, semua lulus (suite penuh).
- Panduan uji G1–G35 (link di HANDOFF §2). Script penerima tidak berubah.
- Belum diverifikasi di akun FF: lama laporan/export/backup nyata, ukuran salinan (DriveApp bisa memberi 0 untuk Google Sheet → tampil "—"),
  pemicu harian benar-benar jalan Minggu 02.00, pulihkan di Drive asli.

### Laporan uji pengguna F5 v4.8.0 (8 Des 2026)
- **Semua OK: G1–G35** (termasuk G28 backup otomatis Senin, G29–G30 pulihkan & pulihkan balik, G31 laporan tahunan manual; G35 ditandai OK sebelum 1 Jan).
- Bentuk laporan & isi xlsx: "sementara oke", belum ada komentar karena data asli & kebutuhan belum diketahui.
- Masukan → **v4.8.1** (8 Des, patch tanpa mockup): kartu jadi 7 (terdaftar, OPEN, BAST Done, CLOSE, CANCEL, rata-rata pengurusan BAST, nilai CLOSE);
  Kendala per jenis urut sesuai Pengaturan. Tes `f5` + `f5.ui` diperbarui; 165 tes lulus. Panduan uji G36–G37.
- Asumsi yang perlu dikonfirmasi: "rata-rata pengurusan BAST" = hari dari kontrak masuk sampai Sertim AR (per kontrak), bukan per BAST.
- Jawaban T4 (PIC pindah ke yang update terakhir): semua perubahan oleh PIC lain (bukan admin) memindahkan PIC kontrak ke dia; admin tidak (pakai Atur PIC);
  centang banyak tidak memindahkan PIC; tidak perlu notif ke PIC lama. **Belum dibangun** — menunggu jawaban jalur lain (notif, Perlu Perhatian, Antrian, dst.) + "gas" untuk mockup.

### Laporan uji pengguna v4.8.1 (8 Des 2026)
- **G36 OK** (7 kartu laporan), **G37 OK** (urutan kendala ikut Pengaturan). **F5 selesai.**
- Jawaban lanjutan T4: (1) tombol lonceng notif tidak memindahkan PIC; (2)(3)(4) Perlu Perhatian, Antrian, Gabungkan tidak; (5) Update detil saja sudah dihitung;
  (6) ADMIN tidak pindah; izin Atur PIC bisa dimiliki MASTER, dan MASTER itu tetap ikut aturan pindah; (7) VIEWER tidak bisa mengubah; (8) kontrak tanpa PIC hanya
  bisa diambil MASTER ber-Atur PIC. → **Mockup F5.1 rev 1** (v4.9.0 rencana), menunggu jawaban T1–T4 mockup + "build".

## F5.1 v4.9.0 — dibangun 10 Des 2026 (menunggu uji G38–G47)
- Jawaban mockup F5.1 rev 1 + "build": **T1** tidak perlu tulisan "milik siapa" (tanpa banner 3A); alur kerja: kontrak hasil import/sheet unit di-update cepat
  oleh semua MASTER, PIC khusus ditunjuk saat pengerjaan tahap BAST, PIC itu penanggung jawab. **T2** tombol "Kembalikan ke …" tidak perlu.
  **T3** "setelah PIC didefinisikan baru MASTER tanpa Atur PIC bisa …" → dibaca: MASTER tanpa Atur PIC yang mengubah kontrak tanpa PIC tidak mengambilnya
  (PIC tetap kosong sampai ditunjuk ADMIN / MASTER ber-Atur PIC). Kontrak tanpa PIC **tetap terlihat** semua MASTER (tidak disembunyikan) — perlu dikonfirmasi.
  **T4** semua orang bisa melihat arsip dan reopen arsip → filter Diarsipkan untuk semua; Kembalikan dari arsip untuk semua MASTER; reopen dari detail memindah PIC.
- Tes baru `f51` (6) + `f51.ui` (1); `f3.server` (daftar izin tambahan) & `f1.perf` (versi) disesuaikan. Total 172 tes, semua lulus (suite penuh).
- Panduan uji G38–G47 ditambahkan ke panduan uji F5 (URL sama). Script penerima tidak berubah. Database tidak berubah (skema 10).
- Belum diverifikasi di akun FF: alur dua akun MASTER sungguhan (Incognito), tampilan pesan "PIC kontrak ini sekarang Anda".

### Laporan uji pengguna F5 v4.9.0 (10 Des 2026)
- **OK: G1–G44, G46, G47** (G38–G44 & G46–G47 = v4.9.0 PIC pindah, izin Atur PIC, arsip untuk semua, VIEWER).
- **G45 belum**: pengguna menegaskan T3 — kontrak **tanpa PIC jangan muncul** untuk MASTER yang tidak punya izin Atur PIC. Perubahan perilaku (menyembunyikan
  kontrak) → perlu jawaban cakupan (daftar, cari, Beranda, Perlu Perhatian, Laporan, Export, VIEWER, server) + mockup ("gas") sebelum build (rencana v4.9.1/v4.10.0).
- Jawaban cakupan G45 (10 Des): P1 disembunyikan di semua tempat (daftar, cari/Ctrl+K, Diarsipkan, Beranda, Perlu Perhatian); P2 Laporan tetap hitung semua,
  Export hanya kontrak yang terlihat; P3 VIEWER juga tidak melihat (tanpa PIC = belum diupdate); P4 ditanyakan artinya; P5 kontrak import/sheet terlihat setelah
  PIC ditunjuk; P6 MASTER yang mendaftarkan sendiri = PIC-nya; P7 PIC dikosongkan → hilang dari MASTER biasa.
- Rata-rata pengurusan BAST = dari pertama masuk SKM sampai Sertim AR (per kontrak). Data 2026 akan diimpor via Excel (banyak sudah Sertim) → rata-rata
  dihitung mulai 2027 saja. Rincian (tanggal mulai, berlaku juga untuk rata-rata per tahap?) masuk mockup berikutnya.
- P4 = B (disaring di server, data tidak dikirim ke browser); P8 = rata-rata per tahap juga mulai 2027. "gas" → **Mockup F5.2 rev 1** (rencana v4.9.1, skema 11:
  Config RATA_MULAI), pertanyaan lanjutan P9–P12.

## F5.2 v4.9.1 — dibangun 10 Des 2026 (menunggu uji G48–G57)
- Jawaban mockup F5.2 rev 1 + "build": **P9** rata-rata lama kendala juga mulai 2027; **P10** baris laporan tanpa PIC tampil tapi tidak bisa dibuka;
  **P11** Beranda MASTER biasa = semua kontrak yang sudah ber-PIC (bukan hanya miliknya); **P12** semua yang berhubungan dengan PIC dikunci untuk MASTER biasa
  (dropdown PIC sudah terkunci; chip/filter/kartu "Tanpa PIC" disembunyikan; panel detail ditutup bila kontrak yang dibuka kehilangan PIC).
- Server menyaring kontrak tanpa PIC untuk user tanpa `pic.atur` (muat, perubahan, export, arsip, akses langsung → TIDAK_ADA). Laporan tetap hitung semua.
- Config baru `RATA_MULAI` = 2027-01-01 (skema 11). Script penerima tidak berubah (v4).
- Tes baru `f52` (5) + `f52.ui` (1); `f4a1.server` (MASTER biasa mengubah kontrak tanpa PIC → PIC ditunjuk dulu), `f5`, `f51`, `f1.*`, `f2/f3.server` (versi/skema) disesuaikan.
  Suite penuh 178 tes: 177 lulus + 1 (f4a1, perilaku baru) diperbaiki lalu lulus sendiri.
- Panduan uji G48–G57 ditambahkan ke panduan uji F5 (URL sama).
- Catatan: MASTER **tanpa Alias PIC** yang mendaftarkan kontrak → kontrak tanpa PIC → langsung tersembunyi darinya (admin perlu menunjuk PIC).
- Belum diverifikasi di akun FF: kecepatan tarikan dengan penyaringan, tampilan di akun VIEWER sungguhan.

### Laporan uji pengguna F5 v4.9.1 (10 Des 2026)
- **OK semua: G1–G57.** Termasuk G45 (kontrak tanpa PIC, kini disembunyikan) dan G48–G57 (v4.9.1: penyaringan kontrak tanpa PIC di server,
  PIC ditunjuk → muncul, PIC dikosongkan → hilang + panel ditutup, Atur PIC/ADMIN tetap melihat, kontrak baru → PIC pendaftar, Laporan hitung semua,
  rata-rata mulai RATA_MULAI 2027-01-01).
- **F5 (v4.8.0–v4.9.1) lulus uji.** Tidak ada temuan terbuka.

## Rombak UI — mockup UI rev 1 (10 Des 2026)
- Pengguna: UI lama "jelek dan bentuknya AI banget" → rombak total. Referensi: handoff UI + demo milik pengguna (`docs/UI-REFERENSI-HANDOFF.md`), logo & loader "isi".
- Jawaban: **R1** warna disesuaikan (navy/teal logo); **R2** login kucing, loading logo; **R3** loader logo dicoba dulu; **R4** tabel padat + halaman;
  **R5** menu bisa diperkecil (ikon), kunci agar ikon+nama tetap tampil, bisa dilepas; tanpa kunci membesar saat hover, kembali ikon saat kursor pergi;
  **R6** default terang, tombol ganti, ingat pilihan terakhir. Syarat tambahan: tidak boleh ganti-ganti font / tidak kompatibel di perangkat lain
  → Poppins ditanam di file (base64), satu font, tanpa fitur CSS baru yang rawan (light-dark, container query).
- "gas" → Mockup UI rev 1: https://claude.ai/artifact/HvscyqCWX3BdDFWsUthFVW

## Rombak UI v5.0.0 — dibangun 10 Des 2026 (menunggu uji H1–H20)
- Koreksi mockup UI rev 1 + "build": menu kiri saat terbuka **mendorong konten** (tidak menimpa); nama **Status-Kontrak Manager**; subjudul
  **Fulfillment-Service Integration**; layar logo dipakai **setelah login** (memuat data), bukan sebelum halaman login; **R7** tema & kunci menu **per akun**.
- Server: `ui.pref` (Script Properties `UIPREF_<username>`), `pref` di boot/login, nama baru (Config `APP_NAMA` lama → baru saat migrasi). Skema tetap 11, script penerima v4.
- Tes baru `f6.ui5` (5). Disesuaikan: `f1.server` (judul), `f1.perf`/`f52` (versi), `f3.ui` (menu burger → menu pil hover/kunci + pref per akun),
  `f2.ui` (Beranda `.ql`; HP: daftar kartu), `f4a.ui` (selektor Beranda). Perbaikan saat uji: tombol periode Laporan melebar di HP (`.seg` bisa digeser).
  Suite penuh **183 tes lulus**.
- Panduan uji baru `install/uji-ui5.html` (H1–H20), URL panduan uji sama. Halaman pasang `install/install-ui5.html`, URL halaman pasang sama.
- Belum diverifikasi: tampilan di perangkat/browser lain sungguhan (H17), kecepatan buka di akun FF dengan Code.gs ±1,1 MB (H20), batas ukuran file Apps Script.

### v5.0.1 — patch 10 Des 2026
- Masukan: "saat loading di tengah, dan saat selesai logo ke kiri atas dan baru membuka pagenya" → layar logo di tengah; selesai → logo terbang ke logo menu
  kiri (HP: pojok kiri atas lalu hilang), lalu halaman terbuka melingkar dari titik itu. Hanya Code.gs; skema 11, script penerima v4.
- Suite penuh 183 tes: 182 lulus + 1 (`f4b2.ui`, timing saat suite penuh) lulus 3× saat dijalankan sendiri. Panduan uji H4 diperbarui.

### v5.0.2 — patch 10 Des 2026
- Masukan (4 screenshot): kotak angka di atas batang tidak hilang & menutupi judul → hanya saat kursor; menu kiri (tidak dikunci) langsung mengecil
  saat pindah menu → tetap terbuka selama kursor di menu; "Memuat…" pakai logo; tulisan samping logo menu terlalu mepet → menu terbuka 272 px.
- Hanya Code.gs; skema 11, script penerima v4. Suite penuh 183 tes lulus. Panduan uji H6, H10, H15 diperbarui.

### Laporan uji pengguna v5.0.2 (10 Des 2026)
- **OK semua: H1–H20** (pasang, login kucing, layar logo + logo terbang, menu pil hover/kunci, tema, pilihan per akun, Beranda, Kontrak filter &
  40 per halaman, detail, halaman lain, HP, perangkat lain, VIEWER/MASTER, cetak, kecepatan).
- **Rombak UI v5 (v5.0.0–v5.0.2) lulus uji.** Tidak ada temuan terbuka.
- Perbaikan kecil panduan uji: teks laporan menulis `&amp;` untuk judul langkah ber-"&" → diperbaiki (generator `tools/make-uji-ui5.py`).

### v5.0.3 — patch 10 Des 2026
- Permintaan: tombol Beranda "Tim FF" → "Tim SI" (+ keterangan "ringkasan tim SI"). Hanya Code.gs; skema 11, script penerima v4. 183 tes lulus.

### v5.0.4 — patch 10 Des 2026
- Masukan (4 screenshot): hapus "ringkasan tim FF" di bawah salam; angka Beranda bergerak menghitung saat pindah ke Beranda; kartu Sinkron otomatis
  tidak konsisten/tidak rapi saat menu kiri terbuka vs tertutup, teks boleh dipersingkat → ditata ulang.
- Hanya Code.gs; skema 11, script penerima v4. Tes `f3.ui` disesuaikan (cek tombol "Milik saya" aktif, bukan teks keterangan).
  Suite penuh: 181 lulus + 2 (`f3.ui` diperbaiki; `f4a3.ui` timing) lulus saat dijalankan sendiri.

### v5.0.5 — patch 10 Des 2026
- Masukan: "kucingnya ga ngikutin arah kursor?" → penyebab: kotak username fokus otomatis, kucing selalu menatap tulisan username. Sekarang ikut kursor;
  menatap tulisan hanya ±1,5 dtk setelah mengetik. Hanya Code.gs; skema 11, script penerima v4.
- Suite penuh: 182 lulus + 1 (`f2.ui`, waitForFunction timeout — flake lama) lulus saat diulang (5 dari 6 kali lulus; versi sebelum perubahan 3/3).

## Login HP — mockup UI2 rev 1 (10 Des 2026)
- Masukan: di HP kucing tidak terlihat saat keyboard naik. Usul pertama (kucing di bawah, mengintip dari balik keyboard) diganti pengguna:
  **kucing berdesakan di atas layar, kepala terbalik**, melihat / tutup mata / sedih. R1 "oke" (kepala saja vs sampai bahu — belum jelas, mockup
  menampilkan 1A dan 1B), **R2: judul "Selamat datang" dibuang**.
- Mockup UI2 rev 1: https://claude.ai/artifact/NTqU3TcPJCXLKdQBUCP53k
- Koreksi rev 1: "saat belum ada keyboard, si kucing tetap posisi normal, tapi pas keyboard naik, kepala kucing2 ini bergerak mengikuti sampai
  kepalanya jadi kebalik" → **Mockup UI2 rev 2** (URL sama): 1 berdiri, 2 berputar, 3–5 terbalik (ketik/password/intip), 6 salah & 7 berhasil berdiri.
- Pengguna: "coba dulu aja, klo jelek kita rollback aja. build" → v5.1.0.

### v5.1.0 — login HP (10 Des 2026)
- Sesuai Mockup UI2 rev 2. HP (≤760 px): kucing berdiri; kotak Username/Password disentuh (= keyboard dianggap naik) → kucing berayun ±0,5 dtk
  sampai terbalik, menggantung dari atas layar (svg `#lcats2`); pindah kotak / ikon mata tetap menggantung; keluar dari kotak (atau
  visualViewport kembali penuh setelah menyusut) → kembali berdiri. HP tanpa fokus otomatis; judul "Selamat datang", lead & logo besar
  di form disembunyikan; logo kecil + nama di atas kotak saat menggantung. Laptop tidak berubah.
- Hanya Code.gs; skema 11, script penerima v4. Tes baru di `f6.ui5` (HP: berdiri → 180° → berdiri; laptop tidak berubah).
  Suite penuh: 182 lulus + 1 (`f4a3.ui` timing, flake lama) lulus 2× saat dijalankan sendiri. Tes baru lulus terpisah.
- Belum diverifikasi: deteksi keyboard di HP sungguhan di dalam iframe Apps Script (dianggap naik = kotak fokus). Rollback = tempel Code.gs v5.0.5.

### Rollback v5.1.0 → v5.0.5 (10 Des 2026)
- Pengguna: "jelek. balikin kesemula aja". Kode, tes, halaman pasang & uji dikembalikan **persis** ke v5.0.5 (isi = commit b147f8e).
  Login HP kembali seperti v5.0.5 (kucing berdiri di atas, judul "Selamat datang" ada, kucing tidak terlihat saat keyboard naik).
- Versi tetap tertulis v5.0.5. Tidak ada perubahan data/skema; script penerima v4. Ide kucing gantung disimpan hanya di Mockup UI2 rev 2 & riwayat git (commit f0275c7).
- Suite penuh: 182 lulus + 1 (`f4b2.ui` timing, flake lama) lulus 2× saat dijalankan sendiri.

### Mockup UI2 rev 3 (10 Des 2026)
- Masukan: "saat mereka terbalik muka mereka berdesakan sampai tidak ada gap antar kucing … yg bisa membedakan kucing 1 dengan yg lain hanya
  perbedaan warnanya. kayak kucing yang penasaran pengen liat kita ngapain" → rev 3 (URL sama): saat keyboard naik hanya **kepala** besar,
  terbalik (telinga di bawah), saling tumpang memenuhi seluruh lebar atas layar; masuk dengan berayun turun; bergoyang saling dorong. Menunggu koreksi / "build".
- Koreksi rev 3: "lebih berdesakan, muka mereka sampai saling tindih … proporsional sesuai dengan besar badan mereka di awal … yg ada kumis
  ya tetep konsisten kumisnya ada … animasi natural dan konsisten dengan karakter" → **rev 4** (URL sama): bentuk asli tiap kucing, satu skala
  (sebanding), dibalik atas-bawah (kumis kuning tetap di kanan); navy satu mata tertutup oranye, kuning menekan pipi oranye, teal mengintip dari bawah.
- Koreksi rev 4: "penuhin aja sampai batas garis yg ditunjuk garis merah [batas form]. dan kucing kuning kenapa jadi overlap aneh" → **rev 5**:
  kucing turun sampai batas form (tanpa abu-abu di bawah), skala 1; kuning tegak di tepi kanan, kumis keluar ke tepi layar (tidak menimpa teal);
  teal mengintip di celah bawah antara navy & oranye (satu mata tertutup oranye).
- Koreksi rev 5: "masih terlalu rapi dan tidak natural … posisi mereka random, ada yg liat dari pinggir ada yg muncul dari bulu kucing yg lain,
  ada keliatan dikit ilang … kita cuma tau mereka ada dan teridentifikasi melalui warna aja. gerakan mereka natural" → **rev 6**: mockup hidup.
  "Mesin kerumunan" (`kerumunan()` di `mockup/ui2.html`, akan dipindah ke app.js saat build): tiap kucing digantung seperti bandul
  (translate(ax PIV) rotate(r) translate(0 L)), gerak pegas, tindakan acak sendiri (lihat / intip pinggir / nongol dikit / ngumpet / dorong),
  urutan depan-belakang berganti saat sembunyi, kedip acak, mata ke tulisan, tiap huruf memancing yang sembunyi; minimal 2 kucing kelihatan
  (kecuali saat password); bulu belakang 6 potong warna sama menutup sisa ruang. Demo A bisa dicoba (otomatis / tombol).
  Dicek: 90 tangkapan 12 dtk, tidak ada celah abu-abu yang terlihat.
- Koreksi rev 6: "backgroundnya kenapa oranye sebelah kanan, dan biru tua sebelah kiri? seperti saat bergerak warna kucingnya tertinggal di background"
  → penyebab: "bulu belakang" berwarna yang diam. **rev 7**: bulu belakang dihapus; tiap kucing punya badan atas (bahu melebar) yang ikut bergerak;
  kucing saling dorong bila terlalu dekat dan bergeser mengisi celah; oranye & navy hanya ngumpet ke bawah. Diukur (90 tangkapan, 12 dtk):
  latar terlihat rata-rata ±10 % luas area kucing, sesekali sampai ±30 % sesaat (dulu rev 6: 0 % tapi warna "tertinggal").
- Permintaan: "buat 1 lagi yg muncul nya dari bawah garis ini [tepi atas form], jadi mereka ga kebalik … pas keyboard muncul mereka yg kayak
  turun kebawah untuk melihat2" → **rev 8**: dua varian berdampingan. **A** terbalik dari atas (rev 7). **B** baru: tegak, titik putar di bawah
  garis form (P = VH+180), dari posisi berdiri turun lalu mengintip dari balik garis; ngumpet = turun penuh, nongol dikit = telinga saja;
  tanpa pengisi ruang. Demo hidup menggerakkan A & B bersamaan; bingkai 2A–5A, 2B–5B, lalu 1, 6, 7 (sama).
- Koreksi rev 8: "lebih suka dengan posisi normal daripada kebalik. saat isi password mereka diam dan tutup mata. saat bisa login mereka
  loncat2. saat salah pasword mereka diam tapi muka cemberut" → **rev 9** (URL sama): hanya varian B (tegak dari bawah garis form), varian A
  dibuang dari halaman. Password: semua kucing naik pelan ke tempat tetap (`TENANG`, susunan seperti berdiri tapi lebih rendah: oranye depan,
  navy di belakang lebih tinggi), diam total tanpa goyang, mata tertutup; ketikan tidak memancing gerak. Ikon mata: navy & teal naik ±30 dan
  membuka mata, tetap diam. Masuk salah: keyboard turun, berdiri, diam, cemberut + pesan merah. Masuk berhasil: berdiri, loncat-loncat
  bergantian (CSS `loncat` .56 dtk, mati bila "kurangi gerakan"). Bingkai 1–7 + demo D (otomatis: … → Masuk salah → password lagi → Masuk berhasil).
  Dicek Playwright: tanpa error; bingkai 4 posisi sama persis dalam 1,4 dtk (diam); keempat kucing terlihat saat password.
- Pengguna: "build" → **v5.2.0** (11 Des): rev 9 dipindah ke aplikasi (login HP saja; laptop tidak berubah). Tes otomatis baru (Playwright, layar 390×844 sentuh):
  keyboard naik → kerumunan 4 kucing bergerak; password → posisi tetap (diam) & semua mata tertutup; ikon mata → navy & teal buka mata, fokus tetap
  di password; salah (Enter) → berdiri, cemberut, tanpa goyang, tanpa fokus otomatis; berhasil (tombol Masuk) → loncat (`loncat`, berulang)
  lalu layar logo; laptop: tanpa kerumunan, fokus otomatis tetap, alis tidak tampil. 185 tes lulus. **Belum diuji di HP sungguhan** → H17 di panduan uji v5.

### Review tampilan oleh Claude lain (11 Des 2026, v5.2.0)
- Pengguna menempel review UX (ADMIN, Chrome desktop 1920 px, hanya membaca; HP, tema gelap, alur simpan tidak dites). Dicek ke kode:
  - Bug nyata → **v5.2.1**: donut "21 kontrak OPEN" (yang dihitung hanya kontrak ber-BAST); badge Perlu Perhatian 210 vs halaman 205 (badge
    menjumlah juga masalah sinkron & data sheet berubah); Esc tidak menutup notif; huruf pertama hilang di kotak Cari (fokus ditunda 30 ms);
    tab Sheet unit berantakan (direproduksi: CSS `.sec` label menu v5 ikut terpakai); aging 18 hr batas 14 masih kuning (warna dari batas umum
    7/14/30, bukan batas tahap); status sinkron terlihat basi (putaran otomatis yang tidak menemukan perubahan tidak tercatat di target).
  - Bukan bug: OPEN 107 + CLOSE 5 ≠ Semua 111 → 1 kontrak parsial sengaja tampil di OPEN & CLOSE (diberi keterangan di tab); grafik per tahap
    sudah punya chip "Belum ada BAST"; Perlu Perhatian dibatasi 50 kartu per grup + tombol "Lihat semua".
  - Sisa saran (teks bantu, Perlu Perhatian, drawer, Laporan, tabel, beres-beres data + PIC massal) = fitur/perubahan perilaku → mockup dulu.
- Pengguna: "bagian hape agak sulit, kita skip dulu aja. gas" → uji HP (H17) dilewati; v5.2.1 dibangun. Tes otomatis baru: Esc notif, huruf
  pertama Cari, angka Perlu Perhatian sama, donut ber-BAST, tab Sheet unit (display block, tanpa geser samping), label menu kiri tetap,
  aging lewat batas = merah, kartu sinkron "Dilihat … · tak berubah", `DilihatOtomatis` dari `AUTO_TERAKHIR`. 187 tes lulus
  (F4a.3 UI sekali gagal di suite penuh karena timing, lulus 2× sendiri, lalu lulus di suite penuh berikutnya). Belum diuji pengguna → H22.

### Mockup UI2 rev 10 — kucing berbulu (11 Des 2026)
- Pengguna (3 gambar: kucing mengintip dari balik garis air melihat ikan; kucing oranye berbulu halus memegang gelas; kucing hitam
  bulu kasar bermata putih besar, hidung oranye): "Untuk login page lagi * capture pertama itu dibuat seperti ini gayanya saat ada orang
  mau login via hape. kayak ngintip dari batas garis. * model kucingnya dibuat kayak capture kedua dan ketiga. tapi finishingnya dibuat
  kayak kucing kedua. buat 4 warna yang berbeda * untuk via desktop dibuat sama seperti sekarang, tapi dibuat lebih smooth dan natural lagi."
- **rev 10** (URL mockup sama), belum dibangun:
  - Model baru untuk keempat kucing (warna tetap navy/teal/oranye/kuning): badan bulat-tinggi, telinga kecil segitiga, mata putih besar
    + pupil, hidung, kumis (navy: hidung oranye & kumis putih seperti gambar 3). Bulu digambar sekali di canvas (helai pendek mengikuti arah
    tumbuh, tepi berbulu lembut seperti gambar 2), wajah vektor di atasnya. Diukur di Chromium laptop: ±250–380 ms untuk 4 kucing.
  - Laptop: perilaku sama; gerak pegas berlapis (mata → kepala → badan), napas, kedip acak, lirikan saat kursor diam, kelopak/alis halus,
    geleng saat salah, loncat dengan ancang-ancang saat berhasil.
  - HP: keyboard naik → kucing berjajar mengintip dari balik garis atas form (navy, oranye, teal, kuning), mata ke bawah ke tulisan; sesekali
    naik/miring/turun; menggantikan gaya berebut rev 9. Password diam tutup mata; ikon mata navy & teal buka mata; salah cemberut; berhasil
    loncat-loncat.
  - Dicek Playwright (1280 & 400 px, terang & gelap): tanpa error, tanpa geser samping.

### v5.3.0 — kucing berbulu (11 Des 2026)
- Pengguna: "build" (untuk Mockup UI2 rev 10).
- Dibangun dari rev 10 ke `src/ui/app.js` (menggantikan `KUCING` lama, `aimKucing`, `kerumunan`) + `src/ui/ui5.css`. Penyesuaian saat build:
  kucing tepi di HP digeser ke dalam (navy x 56, kuning x 314) dan hanya miring ke dalam, supaya tidak terpotong tepi layar; kepadatan bulu
  di HP diturunkan (skala ≤ 2, rapat .7) supaya cepat. Mockup ikut disesuaikan.
- Tes: 2 tes login lama (v5.2) diganti "UI v5.3: login HP" dan "UI v5.3: login laptop" (bulu PNG ×4, mata ikut kursor, malu ×4 tutup,
  intip navy/teal buka, salah cemberut + geleng, berhasil loncat → layar logo). `npm test`: 187 tes, 186 lulus; 1 gagal = UI F1 (timing
  saat suite penuh), diulang sendirian 3× → lulus.
- Waktu gambar bulu (Chromium, diukur di app hasil build): laptop 1366 px DPR 1 = 244 ms; 1440 px DPR 2 = 475 ms; HP 390 px DPR 3 + CPU
  diperlambat 4× = 1020 ms; DPR 2 + CPU 6× = 1276 ms. Gerak di HP (CPU 4×) ±60 fps. **Belum diukur di HP sungguhan.** Selama bulu
  digambar, form login sudah bisa dipakai; kucing muncul pelan setelah siap.
- Panduan uji v5: H2, H3, H4, H17 diperbarui; langkah baru **H23 Kucing berbulu (v5.3.0)**.

### Uji pengguna v5.3.0 (11 Des 2026) — LULUS SEMUA
- Laporan pengguna (akun Gmail FF): H1 Pasang v5.3.0 OK · H2 Halaman login OK · H3 Login salah OK · H4 Layar logo setelah login OK ·
  H5 Menu kiri tertutup OK · H6 Menu kiri hover OK · H7 Kunci menu OK · H8 Tema gelap OK · H9 Pilihan per akun OK · H10 Beranda OK ·
  H11 Beranda tim & kualitas OK · H12 Kontrak tab & filter OK · H13 Kontrak 40 per halaman OK · H14 Detail kontrak OK ·
  H15 Halaman lain OK · H16 HP OK · **H17 Login di HP (kucing mengintip) OK** · H18 Perangkat lain OK · H19 VIEWER / MASTER OK ·
  H20 Cetak OK · H21 Kecepatan OK · H22 Perbaikan review (v5.2.1) OK · **H23 Kucing berbulu (v5.3.0) OK**.
- Hasil: 23/23 OK. Tampilan v5 (v5.0.0–v5.3.0) termasuk login HP dan perbaikan review v5.2.1 dinyatakan lulus.
- Catatan: pengguna tidak melaporkan lama munculnya bulu di HP atau merek HP; tidak ada keluhan patah-patah/lambat (H17, H21 OK).

### Mockup UI3 rev 1 — rapikan tampilan, 7 saran review (11 Des 2026)
- Pengguna: "semua aja gas" (7 saran review yang perlu mockup: teks bantu → ⓘ, Perlu Perhatian ringkas, satu daftar masalah,
  detail kontrak, Laporan, tabel Kontrak, beres-beres data + PIC sekaligus).
- `mockup/ui3.html` → https://claude.ai/artifact/PUeyYq55ph8SR2DFwN5RDk (rev 1). Dasar: gambar aplikasi v5.3.0 dengan data contoh
  36 kontrak (sama dengan data mockup). Label: 1A–1E, 2A–2D, 3A–3C, 4A–4E, 5A–5D, 6A–6B, 7A–7C, Q1–Q8.
- Isi singkat: 1 aturan teks bantu + daftar 21 teks (1E) + banner "Mengerti" + data kosong "Belum diisi"; 2 satu kolom, grup dilipat,
  5 baris dulu, grup kosong jadi baris "Beres", angka menu = jumlah kontrak; 3 lonceng = kabar (ringkasan pagi 1 per orang per hari),
  Perlu Perhatian = daftar kerja, Beranda kartu "Perlu tindakan" + garis kelengkapan; 4 Arsipkan ke menu ⋯, tanpa tombol Simpan,
  Batalkan 8 detik setelah ganti PIC, riwayat kalimat biasa; 5 laporan langsung dari simpanan / dibuat otomatis, filter dilipat, yang
  kosong disembunyikan; 6 chip 3 + Lainnya, judul kolom menempel, panah urut, "hari", tanpa kolom Status di tab OPEN/CLOSE;
  7 layar beres-beres (hanya kolom kosong, Enter = simpan & lanjut) + atur PIC sekaligus (satu PIC / bagi rata menurut beban).
- Tidak termasuk: "+4 sejak tadi" (§2.10), tombol berisiko di Sistem (§4.6).
- Dicek Playwright 1280 & 400 px, terang & gelap: tanpa error, tanpa geser samping; interaksi (lipat grup, lihat lagi, atur PIC +
  Batalkan, simpan otomatis, menu ⋯, beres-beres, bagi rata, urut tabel) dicoba.
- Menunggu jawaban Q1–Q8 / koreksi / "build".

### Mockup UI3 rev 2 — tambah bagian 8 Tampilan HP (11 Des 2026)
- Pengguna (5 foto HP + contoh "Baris jadi kartu"), sebelum build: (1) detail kontrak di HP: kepala terkunci, hanya isi bawah yang
  bergerak, tabel terpotong → kepala dikecilkan/disesuaikan; (2) tab Sheet unit berantakan, seperti tulisan acak; (3) tabel jadi
  kartu di HP, atau buka detail bila infonya banyak; (4) Sinkron otomatis bisa dilipat, kartu/tab sejenis juga di HP;
  (5) "Akun tim FF" → "tim SI".
- Dicek ulang di emulator HP 390×844 (v5.3.0 + data contoh): kepala laci ±370 px dikunci, isi hanya ±470 px; menu bawah menutupi
  laci; tabel lebih lebar dari kotaknya (scrollWidth/clientWidth): Tim per PIC 543/318, Google Sheet 593/318 & 530/318,
  Pengaturan 895/318, Users 531/318, Sistem 340/318 & 692/318, Log 1089/318. Tab Sheet unit di v5.3.0 tersusun tapi tabelnya
  harus digeser ke samping.
- Foto tab Sheet unit pengguna (tulisan bertumpuk + garis coret, baris 30 px) sama dengan bug v5.2.0 yang diperbaiki di v5.2.1
  (`.sec`). Dugaan: tab Chrome di HP masih memuat versi lama. Pengguna diminta muat ulang & cek versi di menu ••• (· v5.3.0).
  Belum dipastikan.
- Rev 2 = rev 1 + bagian 8: 8A laci HP (bar kecil 48 px menempel: ✕, nomor singkat, 13/36 ‹ ›, ⋯; kepala besar ikut tergulir;
  tab menempel; "Dari sheet unit" jadi satu baris kuning; menu bawah disembunyikan; layar penuh), 8B tab Sheet unit sebagai kartu
  (per sheet: Di sheet vs Dari SKM per kolom, kuning bila diubah di luar SKM; data dari sheet hanya yang beda/SKM kosong, yang sama
  jadi satu baris hijau; riwayat tulis 3 + "Lihat N lagi"), 8C pola K (kartu) & pola B (ringkas + ▾) + daftar 20 tabel dan polanya
  (8C-2), 8D kartu bisa dilipat dengan ringkasan satu baris, diingat per HP (Sinkron otomatis, Riwayat sinkron, Arti angka, Izin per
  role, kartu Sistem kecuali Backup), 8E crumb Users "Akun tim SI" (teks "tim FF" di petunjuk script penerima tidak diubah),
  8F kepala halaman HP satu baris + tab halaman tampil semua + ruang bawah untuk menu. Pertanyaan baru Q9–Q12.
- Dicek Playwright 1280 & 400 px, terang & gelap: tanpa error, tanpa geser samping halaman maupun di dalam bingkai HP; interaksi
  (gulir → nomor muncul di bar, ganti tab, baris kuning → tab Sheet unit, Salin ke SKM + Batalkan, baris hijau, Lihat N lagi,
  ganti PIC + Batalkan, ▾ & ▲▼ tahap, lipat kartu + sakelar Aktif, ingatan lipat setelah muat ulang, menu ⋯) dicoba.
- Perkiraan build: hanya Code.gs. Script penerima & database tidak berubah. Menunggu jawaban Q1–Q12 / koreksi / "build".

## v5.4.0 — dibangun 11 Des 2026 dari Mockup UI3 rev 2 (menunggu uji H1–H32)
- Pengguna: "Q9: ga papa jalankan dulu aja. warna bisa diganti kemudian / Q10: masih aman, klo ada yg tidak nyaman, kita sesuaikan /
  Q11: sementara jangan ada dibuang, lanjut dulu / Q12: setuju / build". Q1–Q8 tidak dijawab → ikut usul mockup (Q7 → Bagi rata
  menurut beban OPEN).
- Dibangun bagian 1–8 (lihat SPEC catatan v5.4.0). Server: `ui.pref` + `x` (pilihan tampilan kecil per akun), Ringkasan pagi
  (1 notif per orang per hari; hal Perlu Perhatian dicatat diam). Skema tetap 11. Script penerima tetap v4. Hanya Code.gs.
- Di luar mockup tapi ikut dirapikan: teks bantu Sistem (Log audit, Arsip tahunan, Tab di database, Riwayat migrasi), Users, Tahapan
  BAST/BAA, dan paragraf pembuka Google Sheet → ⓘ; "(nama belum diisi)" → "Belum diisi"; "(kosong)" di tab Sheet unit/Google Sheet
  → "Kosong". Laporan: hanya hasil permintaan terakhir yang dipakai (ganti periode cepat tidak menimpa dengan hasil lama).
- Tes: 187 (tes lama diperbarui untuk UI baru: tombol Simpan Update detil → Ctrl+Enter, Arsipkan lewat menu ⋯, Laporan langsung
  dibuat, kartu Perlu tindakan, teks "kontrak perlu ditindaklanjuti"). Dicek Playwright: laptop 1400 px & HP 390 px (Beranda, Kontrak,
  detail + tab Sheet unit, Perlu Perhatian, Laporan, Google Sheet, Tahap & aturan, Users, Role, Sistem, Log): tanpa error, tanpa geser
  samping (grafik Laporan di HP digeser di dalam kotaknya sendiri).
- Belum diukur/diuji: Ringkasan pagi di akun FF (baru jalan besok pagi setelah 07:00), tampilan di HP sungguhan.
- Panduan uji: H1–H23 lama + H24–H32 baru.

## Review UX putaran 2 (v5.4.0) — dicek 11 Des 2026
- Pengguna mengunggah `SKM-REVIEW-UX.md` (review v5.2.0, sudah jadi dasar UI3/v5.4.0) dan `SKM-REVIEW-UX-2.md` (review v5.4.0, ADMIN, desktop + HP 375 px).
- Dicek ke kode + Playwright: **bug nyata** #1.1 (panel Filter tertutup bar pilih, terbukti elementFromPoint), #1.2 (drawer desktop tanpa overscroll),
  #1.5 (pesan "Belum ditemukan" padahal baris ada tapi UIC bukan FF), #1.6 ("(direct customer)"), #1.9 (isi sheet "-" dianggap nilai), #1.10 (Keluar → "Selesai"),
  H6 (kartu HP tanpa batas tahap), P2 #7 ("Nilai Push"), kecil (petunjuk keyboard di HP, "Rp 0 jt"). **Sesuai keputusan**: #1.3 sidebar mendorong (v5.0.0),
  #1.8 107+5≠111 (sudah ada keterangan di tab, hanya tampil saat hover), banner Google (tidak bisa dari kode). **Perlu mockup**: #1.4, #1.7, P2, HP H1–H5, Config.
- Pengguna: "1. Paket A gas / 2. Sidebar tetap mendorong konten, tp ya klik jangan ampe meleset dong. Jangan ada overlap, jangan ada yg tertindih.
  Harus smooth dan adaptive. / 3. Setuju / 4. C gas semuanya".

## v5.5.1 — patch login sibuk, 11 Des 2026
- Laporan pengguna (v5.5.0): HP "Server sedang sibuk. Coba lagi beberapa detik lagi." saat login, desktop berputar > 20 dtk; dicoba lagi tetap gagal. Hanya 1 pengguna, sheet unit dummy.
- Analisis kode: pesan hanya muncul bila kunci tulis tidak didapat dalam 20 dtk → ada eksekusi lain yang memegang kunci. Perubahan server v5.5.0 kecil (Config) dan tidak bisa menahan kunci. Penyebab pasti belum diketahui (perlu halaman Eksekusi Apps Script).
- v5.5.1: login password benar tidak lagi butuh kunci; pesan sibuk menyebut pemegang kunci. Menunggu uji: login + bila masih ada pesan sibuk, kirim teks "sedang dipakai: …".

## v5.5.0 — Mockup UI4 di-build, 11 Des 2026 (menunggu uji H38–H45)
- Semua bagian 1–12 Mockup UI4 (lihat SPEC catatan v5.5.0). Hanya Code.gs; script penerima & database tidak berubah (baris Config AGING_MENDEKATI_PERSEN ditambah otomatis saat pertama disimpan).
- Belum diukur: gulir cepat Perlu Perhatian di HP asli (11M); sematan di Google Sites (bagian 12, opsional, belum dicoba).

## v5.4.1 — patch 11 Des 2026 (menunggu uji H33–H36)
- Paket A + sidebar anti-meleset + "Bisa dilengkapi" tidak tercentang (lihat SPEC catatan v5.4.1). Hanya Code.gs; script penerima & database tidak berubah.
- Tes baru `test/f541.test.js` (server: luarFF, isi kosong "-"; UI: menu lewat sekilas tidak membuka, berhenti membuka, membidik tidak menggeser isi,
  diam menutup; panel Filter tidak tertindih; overscroll drawer; pesan Sheet unit; wizard Dihentikan). `test/f4b.ui.test.js` diperbarui (centang default mati), `test/f3.ui.test.js` (menu menutup setelah kursor diam, tunggu 1,2 dtk).
- `npm test`: **192 lulus, 0 gagal** (putaran pertama f4b2 gagal sekali karena timing saat semua tes berjalan; lulus sendiri dan di putaran ulang).

## v5.6.0 — folder si_SKM + reset, 12 Des 2026

- Permintaan: mulai dari nol dengan data asli; file uji lama dipindah ke folder uji (tidak dihapus); semua file SKM di satu folder bernama `si_SKM`.
- Tes otomatis: `test/f56.test.js` (5 tes: versi, folder saat setup, rapikan pemasangan lama, resetSKM tidak mengubah apa pun, resetSKMSekarang + setup baru + sesi lama habis).
- Belum diuji di akun FF. Langkah uji: H37 (folder si_SKM) & H38 (reset). Catatan: pencarian file `SKM_…` lepas memakai `DriveApp.searchFiles` — di tes ditiru kasar, perilaku Drive asli belum diverifikasi.
- Masih menunggu dari v5.5.1: hasil login (teks "sedang dipakai: …" bila masih sibuk).

## v5.6.1 — patch menu kiri & Google Sheet HP, 12 Des 2026

- Masukan pengguna (screenshot menu kiri): (1) menu baru membesar saat logo diklik; (2) label kecil di bawah ikon, nama lengkap saat kursor di ikon; (3) ikon Tahap & aturan sama dengan ikon mode terang → ganti; (4) tabel Google Sheet di HP gagal terlipat.
- Temuan (4) di browser uji 390 px: kolom yang seharusnya tersembunyi di HP (Tab, Terakhir menulis, Hasil terakhir) ikut tampil karena gaya kartu menimpanya; detail sheet pertama langsung terbuka panjang; tombol ⋮ turun ke baris sendiri. Ketuk untuk melipat sebenarnya jalan.
- Tes: `test/f561.ui.test.js` (baru), f3.ui & f541 disesuaikan ke klik logo.
- Belum diuji di akun FF. Langkah uji: H5–H6 (menu kiri, menggantikan langkah hover lama), H9 (Google Sheet HP, menggantikan "menu tidak meleset"), lalu H37–H38 (v5.6.0). Nomor langkah lain tidak bergeser.

## v5.7.0 — warna baru + login tongkat & kucing, 12 Des 2026

- Permintaan: palet mockup UI5 warna rev 4 (terang fog grey/ocean teal/coral, gelap ink navy/mint/hot pink) + halaman login baru dari dua file pengguna (SKM-LOGIN-HANDOFF.md, lumos-login.html), di-build bersama.
- Tes otomatis: `test/f57.ui.test.js` (baru, 5 tes: versi; isi UI_HTML — hash 7 rekaman, tanpa Freesound/Google Fonts, CSS login terkurung; alur tongkat salah/benar/keluar tanpa request luar; mode & suara diingat + sesi berakhir + HP 360 px; warna terhitung terang & gelap). Tes UI lain memakai mode kucing (BRIDGE set `skm-login-mode`). f6.ui5 & f1.ui disesuaikan (`.lm-note`, kerumunan dibuang).
- Dicek di Chromium uji (bukan Apps Script): tongkat & kucing di laptop dan HP, login salah lalu benar, tangkapan layar warna terang/gelap.
- **Belum diverifikasi**: suara & WebGL di dalam iframe Apps Script, iPhone/Safari, kinerja HP asli.
- Belum diuji di akun FF. Langkah uji yang berubah: H1, H2–H4 (login tongkat), H8 (warna baru), H17 (login HP), H24 (mode kucing + suara). Langkah lain tetap. Masih menunggu juga: v5.5.1 (H39), v5.6.0 (H37–H38), v5.6.1 (H5–H6, H9).

## v5.7.1 — patch logo rel & celah Beranda, 12 Des 2026

- Masukan pengguna (screenshot v5.7.0): (1) logo di menu kiri tidak sejajar tengah dengan ikon lain; (2) Beranda: kartu bawah tidak menempel, ada celah besar.
- Penyebab: (1) padding tombol logo tidak simetris (8/14 px); (2) kartu bawah disusun dua baris grid, tinggi baris ikut kartu tertinggi → kartu pendek (Tim per PIC, Status sinkron) meninggalkan ruang kosong. Tidak disengaja.
- Catatan: 'Kunci/Keluar' yang tampak berulang di screenshot berasal dari alat tangkap layar satu halaman penuh (menu kiri menempel saat digulir sehingga tertangkap berkali-kali), bukan dari aplikasi.
- Dicek di Chromium uji: tengah logo = tengah rel = tengah ikon (selisih 0 px); 1600 px dua kolom menempel, 1000 px satu kolom urutan lama.
- Belum diuji di akun FF. Langkah uji: H1 (pasang v5.7.1), H8 (bagian v5.7.1).

## v5.7.2 — patch sapaan Beranda & Halo di layar memuat, 12 Des 2026

- Masukan pengguna (screenshot judul "Selamat siang, Admin awal"): setelah koma → Admin [Alias], MASTER [Alias], Viewer → Senior; layar memuat setelah login ditambah "Halo, [Nama Lengkap]!".
- Tafsiran: Viewer cukup "Senior" (tanpa alias); akun tanpa Alias PIC memakai Nama (mis. "Admin Admin awal"). Dikonfirmasi ke pengguna di laporan.
- Tes: f57.ui (sapaan 4 kasus, Halo saat login & saat buka ulang).
- Belum diuji di akun FF. Langkah uji: H1 (pasang v5.7.2), H4 (sapaan + Halo).

## Hasil uji pengguna v5.7.2 — 12 Des 2026

- **H1–H47 semua OK** (akun FF, laporan pengguna). Termasuk yang menunggu dari v5.5.1 (H39), v5.6.0 (H37–H38), v5.6.1 (H5–H6, H33) serta login tongkat & kucing + suara (H2–H4, H17, H23) dan warna baru (H8).
- Masukan baru → v5.7.3: kotak akun `ROLE · Alias`, HP huruf saja; kepala halaman terkunci saat menggulir; halaman Sistem berantakan → dibuat bertab seperti Tahap & aturan.

## v5.7.3 — patch kepala terkunci, kotak akun, Sistem bertab, 12 Des 2026

- Tes: f1.ui & f5.ui disesuaikan (klik tab Sistem dulu). Dicek di Chromium uji: Sistem 5 tab, Config digulir → kepala + tab tetap di atas, Kontrak digulir → judul kolom menempel tepat di bawah kepala, kotak akun 'ADMIN · omPik'.
- Catatan: menu kiri yang tampak berulang (Kunci/Keluar) di screenshot halaman penuh tetap berasal dari alat tangkap layar.
- Belum diuji di akun FF. Langkah uji: H1 (pasang v5.7.3), H48 (baru).

## v5.7.4 — patch garis kepala & kartu Tahap HP, 12 Des 2026

- Masukan pengguna (screenshot v5.7.3): (1) ada garis antara kepala/tab dan isi saat menggulir (Sistem → Config, juga tabel lain); yang dikunci harus tab ke atas, isi di bawah tab yang menggulir; (2) HP Tahap & aturan: kode (KONTRAK, KOMPULIR…) pindah ke kiri, panah naik-turun di kanannya; juga tab lain.
- Penyebab (1): bayangan tipis `.lekat` di bawah kepala (v5.7.3). Dibuang.
- Dicek di Chromium uji 390 px: Tahap, Kendala, Referensi — kode kiri, panah di kanannya, ▾ pojok kanan.
- Belum diuji di akun FF. Langkah uji: H1 (pasang v5.7.4), H48 (bagian v5.7.4).

## v5.8.0 — Tur kenalan SKM & garis tahap BAST, 12 Des 2026
- Masukan mockup Tur rev 1: garis abu stepper tidak di tengah → diperbaiki (4px, tengah); tambah kalimat "Update ini penting…" di langkah Kendala; tanpa PDF di SKM; tombol tur di menu kiri (HP: menu Lainnya).
- Otomatis: `npm test` 214/214 lulus (baru: `test/f58.ui.test.js` — tur Admin/Viewer/HP, Esc, Lewati, tanda tersimpan, tidak otomatis lagi, data tidak berubah, garis 4px).
- Uji pengguna: H1 (pasang v5.8.0), H49–H53 — belum.

## v5.8.1 — patch tur macet di database kosong, 12 Des 2026
- Laporan pengguna (Admin): tur "macet" di langkah Upload Excel (layar redup tanpa kartu). Sebab: belum ada kontrak → langkah detail kontrak menunggu baris tabel ±20 dtk. Diperbaiki: langkah detail dilewati bila belum ada kontrak.
- Otomatis: `npm test` 215/215 lulus (tes baru: database kosong, langkah sesudah Upload Excel muncul < 4 dtk).
- Uji pengguna: H1 (pasang v5.8.1), H49 — belum.

## Hasil uji pengguna v5.8.1 — 12 Des 2026
- H1–H53 semua **OK** (termasuk tur H49–H52 dan garis tahap BAST H53).
- Pertanyaan: tur Admin kurang dari 19 langkah. Jawab: database masih kosong → 2 langkah detail kontrak (Tahap BAST, Kendala & catatan) dilewati sesuai v5.8.1, jadi 17. Setelah ada kontrak kembali 19.

## v5.9.0 — label form, Jenis Dok dihapus, template 14 kolom, kunci Sertim AR, nama customer baku, rata-rata ikut tanggal, 12 Des 2026
- Mockup v5.9 rev 2 disetujui ("build"). Skema 11 → 12 (tab Customer; Kontrak CustID/EndCustID/CustMirip; BAST SertimTunda; Config RATA_MULAI dihapus).
- Otomatis: `npm test` 223/223 lulus (baru: `test/f59.test.js` 8 tes — kunci nama baku, upload 14 kolom + template lama, kunci Sertim AR, cocok/mirip/Pakai/Customer beda, ubah nama baku + Log per kontrak + izin MASTER, migrasi skema 12, template & export, rata-rata susulan; tes UI: gembok Sertim AR di detail, Perlu Perhatian "Sertim ada, tanggal BAST kosong" setelah import sheet lama).
- Belum diukur: kecepatan upload besar dengan banyak nama customer baru (cek kemiripan).
- Uji pengguna: H1 (pasang v5.9.0), H54–H67 — belum.

## Hasil uji pengguna v5.9.0 — 13 Des 2026
- H1–H67 semua **OK** (termasuk v5.9.0 H54–H67: label form, Jenis Dok hilang, template 14 kolom, tahap dari tanggal, template lama, kunci Sertim AR, Perlu Perhatian Sertim tanpa tanggal BAST, nama customer baku otomatis/mirip/✎, nama baku di Laporan/Export/Cari, Takeout per tanggal Sertim, rata-rata Laporan, Beres-beres BAST tanpa tanggal).
- v5.9.0 **LULUS**. Tidak ada bug terbuka.

## v5.14.0 — login baru + animasi kecil + UX 5B–5L, 25 Des 2026
- Dasar: Mockup rev 4, pengguna menulis "Build" tanpa koreksi baru; 1K, 2H, 2J, 5B, 6C dibangun seperti gambar terakhir.
- Ditemukan dan diperbaiki saat memeriksa gambar: kertas warna cap CLOSE tidak keluar bila detail digambar ulang; panah urutan Kendala di HP tertutup ⓘ; kalimat Log mengulang kata atau memuat kode.
- Tes baru `test/f514.ui.test.js` (6). Hasil: 253/253 tes lulus.
- Belum dicek: perangkat asli (kelancaran di HP dan laptop kantor), suara dengan telinga, server Google asli.
- Uji pengguna H1 (pasang v5.14.0), H98–H108 — belum.

## v5.13.2 — tabel keluar kotak di laptop (patch), 25 Des 2026
- Ditemukan saat memeriksa ulang gambar halaman Sheet unit: di laptop 1366 px dengan menu kiri terkunci, tombol Cek dan Update tidak terlihat (tabel 150 px lebih lebar dari kotaknya). Sapuan pertama melewatkannya karena hanya tabel Kontrak dan Antrian yang diukur.
- Setelah itu semua kotak yang bisa bergeser ke samping diukur di 13 halaman pada 1024, 1093, 1152, 1280, 1366, 1440 px, menu terbuka dan terkunci, ditambah hasil Upload, pratinjau Import, dan hasil Cek saja. Yang tersisa hanya Antrian (kolom tombolnya lengket di kanan) dan tabel hasil Cek (bergeser di kotaknya sendiri).
- Tes: 247/247 lulus (1 tes baru `test/f5132.ui.test.js`, 6 halaman di 1366 dan 1280 px, hasil Upload di HP, kursor awal form).
- Bug lain yang terbuka oleh tes lama yang sesekali gagal: form kontrak memindahkan kursor ke No. kontrak 80 md setelah dibuka, walau orang sudah mengetik di kotak lain. Diperbaiki (`fokusAwal`).
- Tes lama kedua yang sesekali gagal (`f4a3.ui`): kotak cari di jendela Riwayat tulis baru bekerja 50 md setelah jendela muncul, jadi ketikan cepat hilang. Kini langsung bekerja; sama untuk pilihan BAST di jendela Buka kendala dan tombol Salin password sementara.
- Uji pengguna H1 (pasang v5.13.2), H97 — belum.

## v5.13.1 — perbaikan hasil sapu bersih (patch), 25 Des 2026
- Permintaan pengguna: "lalu coba cek kembali dan sweeping kembali seluruh SKM, apakah masih ada bug, masih ada yg terlalu robotik, apakah UXnya sudah memudahkan experience pengguna, jika ada animasi2 yg mau ditambah infokan ke saya".
- Cara menyapu: Chromium + server tiruan, 67 kontrak contoh, 13 halaman × ADMIN/MASTER/VIEWER × laptop 1366 & HP 390 px × terang/gelap; lalu alur (tambah, ubah, tutup, upload, import, antrian, BAKD, sinkron), menu kiri terkunci, lebar 800–1920 px, tinggi 620–1080 px. Tidak ada galat JavaScript atau server.
- Bug terbesar yang ditemukan: di laptop 1366 px dengan menu kiri terkunci, kolom **Nilai** di daftar Kontrak hilang total (di 1280 px juga Umur di tahap); di HP isian terakhir Filter tertutup menu bawah, dan Filter yang dibuka <1,4 dtk setelah halaman muncul jatuh ke luar layar.
- Usul UX yang mengubah perilaku tidak dibuild; masuk mockup login baru rev 1, bagian 5 (https://claude.ai/artifact/WMUZuFb558WYe2ejGPeqDD).
- Tes: 246/246 lulus (3 tes baru di `test/f5131.ui.test.js`). Belum dicek: layar HP sungguhan, Chrome di Windows dengan skala 125–150 %. Uji pengguna H1 (pasang v5.13.1), H93–H96 — belum.

## Mockup Login baru SKM: masukan rev 1 → rev 2 (25 Des 2026)
- Tongkat jangan ada tulisan SKM → pita huruf diganti pahatan jalinan dan bintang.
- Lumos/Nox terlalu bawah, posisi awal sudah bagus → salah hitung jarak bingkai mockup; rumus posisi = versi v5.13. Tulisan "Ayunkan tongkatnya" dihapus.
- Cahaya berhasil tidak dari ujung tongkat → jarak bingkai terhitung dua kali di mockup; sekarang pusat cahaya = ujung tongkat (dicek di laptop, layar penuh, ukuran HP, HP).
- Kucing jadi menyeramkan → wajah kembali ke gaya kucing lama: mata putih, pupil hitam besar, mulut kecil tanpa gigi, tanpa belang di muka, bulu pendek; sedih, senang, mengintip, menggaruk dibuat ulang.
- Hapus semua animasi kucing di dalam SKM → 4E, 4F, 4H dihapus; 4B, 4C, 4J tanpa kucing.

## Mockup Login baru SKM: jawaban rev 2 → rev 3 (25 Des 2026)
- Kucing 3D: "agak mengkhawatirkan bentuknya, tidak sesuai harapan", pengguna melampirkan video kucing hitam sebagai rujukan → kucing 3D dibuang, digambar ulang gaya tinta datar seperti video. Dua pilihan: berempat atau satu kucing hitam. Videonya tidak disimpan di repo, kecuali satu potongan kecil untuk pembanding di mockup (`gambar/rujukan.webp`).
- Jawaban: 1 tetap yang lama (untuk versi 3D); 2 Pakai; 2H Mau; 2I Tidak; 2J Mau; 3 Baru; 4A, 4B, 4C, 4G, 4I, 4J Mau; 4D Tidak; 5C–5L Setuju; 6A Mau; 6B 1,5 detik.
- 5B (dikutip): "BAST Eksepsi pasti 1 PICnya walau kontraknya beda. jadi lgsg pilih satu saja." → form pembuatan meminta satu PIC untuk nomor Eksepsi/BAKD dan semua kontraknya.
- Belum dibuild. Masih ditanya: 1, 2H, 2J, 5B (gambarnya), 6C (kucing di Ganti password).

## Mockup Login baru SKM: jawaban rev 3 → rev 4 (25 Des 2026)
- 1: kucing berempat dipilih. Garis pembatas di desktop dihilangkan; di HP tetap ada.
- 2F: "berhasil nyala, tapi dibuat lebih kecil tulisannya", jangan italic, coba Calibri → tegak, kira-kira setengah ukuran, Calibri (cadangan Carlito).
- 5B: "kolom dengan banyak kontrak hanya terjadi untuk import dari excel saja, jadi pasti pic nya 1. dan tidak perlu ada proses pemilihan pic" → pilihan PIC dihapus; PIC otomatis.
- 2H, 2J, 6C tidak dipilih. 2J diisi Pakai (rev 2: Mau). Belum dibuild.

## v5.13.0 — animasi tunggu saat tombol Masuk ditekan, 24 Des 2026
- Laporan pengguna: tidak ada animasi saat menunggu setelah tombol Masuk ditekan (benar: tombol hanya redup + "Masuk…"). Mockup rev 1 berisi 3 ide (https://claude.ai/artifact/FtvSn4Um7Cjfmb1eERhjVF).
- Jawaban (dikutip apa adanya): "saya suka versi 1 tapi dengan animasi kucing di 2A saya setuju juga. Untuk 2B tidak ya. jadi build 1A ditambhan 2A untuk anismasi bola untuk tema kucing. tema tongkat tetep sama saja mekanismenya, tapi loading air pada tombol aja yg dipake".
- Tes baru `test/f513.ui.test.js`; total 243/243 lulus. `f4a3.ui.test.js` kini menunggu hasil cari (dulu jeda tetap 0,1 dtk, kadang gagal saat komputer sibuk). Panduan uji H1 selalu ikut nomor versi (dulu tertinggal di v5.11.1). Lama login asli di server Google belum diukur. Uji pengguna H1 (pasang v5.13.0), H86–H92 — belum.

## v5.12.1 — sisa Review UX 4 (patch), 19 Des 2026
- Review UX 4 (reviewer, 18 Des, pada v5.12.0): bagian "sudah beres" dikonfirmasi. Dinilai di chat: P1 & 2.4 Cek saja/Update/dibantu, 3.2 jam sudah diputuskan; usulan "script penerima → kirim tautan" keliru (pemilik sheet memang memasang script); temuan Beres-beres lama sudah beres sejak v5.4.1/v5.12.0. Sisanya dibuild. 3.1 Tim per PIC melebar = bug dari v5.12.0.
- Jawaban: Q1 Takeout sudah biasa dipakai, tetap; Q2 batas BAST Done diatur sendiri di Aturan, aman.
- Tes ditambah di `test/f512.ui.test.js` (sisa teks, BAST 1, tautan Sheet unit). Uji pengguna H1 (pasang v5.12.1), H86–H91 — belum.

## v5.12.0 — rapikan hasil Review UX 3, 18 Des 2026
- Pengguna mengirim Review UX 3 (reviewer lain, 17 Des) dan minta dinilai. Mockup penilaian rev 1 (https://claude.ai/artifact/KiX2S55utLomQqiisMjRx1): 23 temuan → 6 bug, 8 layak dirapikan, 7 keputusan pemilik, 2 sudah beres. Klaim [cek] dipastikan di kode: 1.1 benar (UPDATE SI "BAST DONE tanggal …" dipakai mentah), 1.2 benar (Detail dari tanggal dokumen, Riwayat dari waktu dicatat), 2.1 penyebab: sel Log/DB yang diubah Google Sheet jadi tipe tanggal dibaca `String(date)`. Usulan reviewer 14E keliru (susulan = tidak mulai dari tahap pertama).
- Jawaban: Q1 setuju (batas BAST Done diatur sendiri di Tahap & aturan), Q2 kontrak impor tetap ikut alarm (bisa memang belum Sertim AR), Q3 jam pakai ":", Q4 setuju, Q5 setuju, Q6 arti UIC/FF/SO/MI/AR/Sertim diberikan, Q7 ditanya bedanya Kontrak OPEN vs BAST OPEN (dijawab; kartu tetap, subjudul + ⓘ), Q8 semua dibuild.
- Tes ditambah di `test/f512.ui.test.js`; f5.ui, f541, f561.ui, f4a.ui disesuaikan (label menu, kalimat rata-rata, Ctrl+K "Sheet unit (Google Sheet)"). Uji pengguna H1 (pasang v5.12.0), H86–H90 — belum.

## v5.11.1 — tombol Buka sheet (patch), 15 Des 2026
- Permintaan pengguna: bisa klik GSheet yang disematkan di SKM? Mockup rev 1 (https://claude.ai/artifact/CSJv5C5cKiuZk1fDRgTTR1). Jawaban: Q1 detail kontrak tidak usah; Q2 setuju (role dengan izin sinkron); Q3 "Buka sheet ↗" oke. Hanya ke file, tidak ke sel.
- Ikut diperbaiki: kelompok "Tidak perlu" di hasil Cek v5.11.0 tidak bisa dibuka.
- Tes ditambah di `test/f511.ui.test.js`. Uji pengguna H1 (pasang v5.11.1), H83–H85 — belum.

## v5.11.0 — hasil pemeriksaan per kelompok, 15 Des 2026
- Permintaan pengguna: daftar hasil Upload/Import/Sinkron terlalu panjang, yang dilewati tidak perlu dilihat. Mockup rev 1 (https://claude.ai/artifact/37xVhJ8r3rAiB3BYi8rdgf). Jawaban: Q1 setuju dibuka di yang perlu diperiksa; Q2 Error dan Peringatan dibuat kelompok/tab sendiri; Q3 setuju ringkas pesan dobel; Q4 layar hasil juga per alasan. Koreksi 1E: angka di bilah simpan sudah termasuk peringatan, tulisan sekarang menyebut rinciannya.
- Tes baru `test/f511.ui.test.js`. Uji pengguna H1 (pasang v5.11.0), H83, H84 — belum.

## v5.10.3 — antre simpan (patch), 14 Des 2026

- Laporan pengguna: 14 user ganti password bersamaan → Rizal Hardi dapat "Server sedang sibuk (sedang dipakai: aksi users.simpan, sudah 1 menit 43 detik)". Penyebab pasti belum diverifikasi (screenshot Eksekusi belum ada); dugaan: banyak permintaan bersamaan membuat Google Sheet lambat, giliran lama, yang menunggu >20 dtk ditolak.
- Perbaikan: semua aksi simpan antre di browser (kirim ulang sendiri), tunggu server 45 dtk, Log ditulis sesudah kunci dilepas.
- Tes baru `test/f5103.test.js` (server SIBUK+antre, Log tanpa kunci, UI tanda antre). Uji pengguna H1 (pasang v5.10.3), H82 — belum. Lama giliran di akun FF belum diukur.

## v5.10.2 — No. MI tidak diubah (patch), 14 Des 2026

- Koreksi pengguna: "klo MI udah bener ya. jangan diutak atik lagi. karena format nomor MI itu memang MI.9801/xxx/xxx/xxx/2026." → hanya SO yang dibuang awalannya.
- `npm test` lulus (lihat catatan rilis). Uji pengguna: H1 (pasang v5.10.2), H81 — belum.

## v5.10.1 — No. SO/MI angka saja (patch), 14 Des 2026

- Permintaan pengguna (gambar kolom No. SO: so-010272, SO 10271, SO.10222, SO 11323): simpan angkanya saja.
- `npm test` semua lulus (tes baru di `test/f510.test.js`; 5 tes lama yang menguji aturan F4b.1 "persis seperti diketik" disesuaikan).
- Uji pengguna: H1 (pasang v5.10.1), H81 — belum. H68–H80 (v5.10.0) — belum.

## v5.10.0 — kontrak saling terkait (adendum, BAKD / BAST Eksepsi, preceding), 13 Des 2026
- Mockup v5.10 rev 4 disetujui ("build"). Skema 12 → 13 (Kontrak IndukID/Ikut/Grup/KodeGrup; Ref_Kendala BAST_PRECEDING).
- Otomatis: `npm test` semua lulus (baru: `test/f510.test.js` 8 tes — awalan UPDATE SI/pecah sel/peran hitung, adendum + izin + DOBEL + indeks sinkron, BAKD buat/kunci perikatan/ikut tahap/gabung/keluar/kontrak baru, Eksepsi + export SUM, Laporan BAKD 1 kontrak, preceding baru/ikut CLOSE/tautkan/lepas, sel multi sinkron, upload sel multi; `test/f510.ui.test.js` — BAKD dari daftar, gembok perikatan, tab Kontrak, detail kontrak terkait, adendum di form, kendala BAST Preceding).
- Belum diukur: kecepatan `ikutInduk_` untuk kelompok besar (puluhan anggota) dan sinkron dengan banyak sel multi.
- Uji pengguna: H1 (pasang v5.10.0), H68–H80 — belum.

## Mockup Login piknik: jawaban rev 3 → rev 4 (28 Des 2026)
- Pengguna: interaksi rev 3 "tidak nyata, malah kayak pegang kain"; rev 2 lebih nyata karena rumput bergerak satu-satu. Buku sudah OK. Kaca login minta semi transparan, tulisan tetap jelas.
- Rev 4 (URL sama, `mockup/login-piknik-rev4.html`): gambar tidak lagi digeser. Rumput = 6.766–10.447 helai, daun = ratusan–ribuan gerombol kecil, masing-masing punya pegas sendiri (`piknik.js`); kepala bunga ikut tangkainya. Dahan diam. Buku & suara tidak diubah.
- Kaca: buram 2,6 px, pemandangan hidup terlihat; tulisan putih, kotak isian diberi latar. Kontras titik terburuk (1%) ≥ 6,1.
- Lokasi cuaca: Telkomsat, Telkom Landmark Tower lt. 21, Jl. Gatot Subroto Kav. 52, Kel. Kuningan Barat, Kec. Mampang Prapatan (sumber: telkomsat.co.id/hubungi-kami). Kode BMKG adm4 = `31.74.03.1005` (kode Kemendagri dari paket `kode-wilayah-id`). Belum dicoba memanggil BMKG.
- Menunggu: pilihan kartun/realistis, koreksi, atau "build".

## Mockup Login piknik: jawaban rev 4 → rev 5, dan v5.14.1 (28 Des 2026)
- Garis di batas tikar/sungai saat rumput digerakkan → helai digambar terpisah sampai tepi, warna tidak tercampur tikar/air, kekuatan dibaca halus (bukan per kotak).
- Pohon masih "bergelombang seperti kain" → pergeseran gambar dibuang; ribuan daun digambar satu-satu, menyibak dari tangan, pegas sendiri (sama seperti rumput).
- Efek rumput hanya di bagian bawah gambar (kotak kuning, y ≥ 583 dari 756), semua mode.
- Lembar buku kartun tembus pandang (senja, hujan) → kertas pejal. Buku kartun cerah dan realistis tidak diubah.
- Kunang-kunang juga di kanan atas sungai (9 dari 24). Awan kabur (dua salinan gambar bertumpuk) → langit diam dan tajam.
- Angin saat berhasil: sepoi, dari kiri ke kanan, 2,5 detik sebelum layar terang (dulu 0,5).
- "lebih cocok di kartun" → realistis dikeluarkan dari mockup.
- "hilangkan menu pilih warna tongkat" → langsung dikerjakan di SKM: v5.14.1.
- Dicek di Chromium tanpa GPU: tidak ada garis di tepi tikar & sungai, kontras tulisan ≥ 7,6, HP 400 px tidak melebar, berhasil → Beranda ±4,3 detik, diam lagi ±7 detik setelah disentuh, suara menyala/mati. Belum dicek di laptop/HP sungguhan; BMKG belum dicoba.
- Tes `laporan.buat` gagal hanya bila dijalankan akhir Desember (skenario maju 5 hari lewat ke tahun depan). Aplikasi benar; jam tes dikunci mulai 15 Juni.

## Mockup Login piknik: jawaban rev 5 → rev 6 (28 Des 2026)
- "bunga panah merah kenapa ga ikut goyang?" → kepala bunganya di atas batas daerah rumput, jadi tidak terdaftar. Sekarang bunga didaftar satu-satu (cerah 41, hujan 20, senja 3) dan melengkung bersama tangkainya; bunga juga bisa disentuh langsung.
- "bingung ngebedain pohon depan atau pohon belakang" → peta daun cerah digambar ulang, hanya pohon depan. Pohon belakang tidak bisa disentuh dan tidak bergerak. Daun tidak lagi menutupi burung.
- Ikut dirapikan: kunang-kunang yang tercetak diam di gambar senja (4 titik) dihapus, tinggal yang terbang.

## Mockup Login piknik: jawaban rev 6 → rev 7 (28 Des 2026)
- "1C … rumput besar dan daun hijau dibawahnya menghilang" → helai baru menutupi gambarnya. Sekarang rumput besar, daun, dan semanggi punya lapisan sendiri di atas helai dan ikut melengkung (`mockup/login-piknik3/tanaman.py`; berlaku di cerah, senja, hujan).
- "lembar buku terlihat lebih panjang" → tinggi kertas saat berdiri salah ukur, lengkungnya ikut meregang. Sekarang panjang kertas tetap sepanjang halaman aslinya.
- "ada garis yang jalan dari kanan ke kiri" → angin latar memunculkan helai dan daun mengikuti pita yang bergeser. Pitanya dihapus; tiap helai dan daun bergoyang dengan waktunya sendiri. Angin saat login berhasil juga datang merata.

## v5.15.0 · login piknik (28 Des 2026) — menunggu uji pengguna
- Dibangun dari mockup rev 7 setelah pengguna menulis "Build".
- 259 tes lulus (6 baru di `test/f515.ui.test.js`: file piknik ada/belum/terpotong, cuaca & simpanannya, pilihan gambar, sentuhan, suara, gagal/berhasil, tiga ukuran layar kecil, tanpa WebGL, gambar gagal diambil).
- BMKG dicoba sungguhan 28 Des dari lingkungan kerja: alamat lama dialihkan (301), alamat baru menjawab ±1,2 dtk, lokasinya Kuningan Barat, Mampang Prapatan. Belum dicoba dari server Google.
- Belum diperiksa: laptop/HP sungguhan, file 1,8 MB di editor Apps Script akun FF, lama mengambil gambar lewat jaringan kantor.
- Uji pengguna H109–H113 — belum.

## v5.15.1 · ikon tema login; pertanyaan password antar tema (28 Des 2026)
- Permintaan: ikon tongkat, kucing, bunga; garis tipis sebelum speaker → dikerjakan.
- "password yang disimpan di mode tongkat tidak kepanggil di mode kucing … setelah login masih menawarkan simpan" → **bukan karena tema**. Diuji di Chromium 158 sungguhan (jendela biasa, aplikasi asli di dalam iframe beralamat lain seperti Google):
  - Simpan di tongkat, alamat bingkai sama → daftar akun muncul di tongkat, kucing, dan piknik setelah kotak Username diklik; terisi; masuk; tidak ditawari simpan lagi.
  - Di dalam iframe Chrome tidak mengisi sendiri saat halaman dibuka (di halaman tanpa iframe langsung terisi). Pengguna harus klik lalu memilih.
  - Chrome menyimpan password per alamat bingkai (`n-….googleusercontent.com`), bukan per alamat script.google.com. Alamat lain → di pembukaan halaman tidak terisi dan tersimpan sebagai baris kedua.
- Dugaan yang belum diverifikasi: alamat bingkai Google pengguna berganti (mis. versi baru dipasang, atau akun Google/profil Chrome lain). Dicek pengguna di H114.
- Uji pengguna H113–H114 — belum.

## v5.22.1 · Kotak bawaan Chrome diganti jendela SKM (31 Des 2026)
- Laporan pengguna (gambar: form Ubah kontrak v5.22.0 sudah terpasang, ✕ ditekan): "ini kenapa ada bahasa robot seperti ini di atas?" Penyebab: `confirm()` di dalam bingkai Apps Script. Ditemukan 8 tempat, semua diganti.
- Ditemukan saat menguji: jendela apa pun muncul di belakang form kontrak (z-index 60 di bawah 61). Diperbaiki.
- Gambar yang sama menunjukkan dua centang di form tampil di akun Google asli. Hasil simpannya belum dilaporkan.
- Tes otomatis: 382 lulus (76 berkas). Satu tes klik (f5201 A7) gagal saat semua berkas berjalan bersamaan, lalu lulus 3 kali saat dijalankan sendiri.
- Uji pengguna H162 — belum.

## v5.22.0 · Ganti kontrak (31 Des 2026)
- Masukan pengguna: "ada kondisi kontrak awalnya cancel dan ganti menggunakan kontrak lain … kita akan menulis kontrak benarnya menggunakan kontrak apa tanpa menghapus kontrak yg cancel itu", dua centang di bawah nomor; sheet unit hanya kenal nomor awal, jadi barisnya harus berisi "kontrak pengganti [no]" / "kontrak adendum [no]". EX tidak perlu dikhususkan, tidak ada menu tambahan. Mockup rev 4: "Build sesuai usul", "semua Q saya jawab ya".
- Tes otomatis: 378 lulus, 0 gagal (75 berkas). Tiga tes lama disesuaikan karena kolom baru dan centang baru di form. Sheet unit dan script penerima dijalankan sebagai tiruan.
- Belum dicoba di akun Google asli, sheet unit asli, atau data asli.
- Uji pengguna H157–H161 — belum.

## v5.21.3 · Kontrak ikut preceding masih tertulis Open (31 Des 2026)
- Laporan pengguna (gambar): TEL.1224-0077 (preceding) Closed, EX TEL.1224-0077 tertulis Takeout, UIC AR, 0 hari, tetapi Open.
- Diulang di tiruan: baris yang sama persis muncul bila kontrak EX ditautkan ke preceding yang sudah Closed. Di database statusnya sudah CLOSE; hanya label dan umurnya yang salah. Diperbaiki.
- Data asli tidak dilihat, jadi kaitan kedua kontrak itu disimpulkan dari gambar (tahap Takeout dan UIC AR tersalin dari preceding). Menunggu uji H156.

## v5.21.2 · Terakhir diubah tidak tertutup pembagian PIC (31 Des 2026)
- Laporan pengguna (gambar, saring PIC Unggul + DATA 368M): "semuanya update yg dilakukan oleh admin RD! kenapa PIC unggul ini tidak keliatan updatenya??" Penyebab di kode: pembagian PIC oleh admin dihitung sebagai perubahan terakhir. Diulang di tiruan. Data aslinya tidak terlihat dari sini, jadi belum pasti semua baris di gambar karena ini.
- Mockup rev 1 (rekap, filter): "terlalu ribet". Rev 2 (kolom Update PIC): "tetap di last update aja ini, tidak perlu ada kolom baru update PIC". Perubahan nilai oleh admin tetap terlihat, PIC tidak jadi admin.
- Uji pengguna H155 — belum.

## v5.21.1 · Terakhir diubah di tabel Kontrak (31 Des 2026)
- Masukan pengguna (gambar halaman Kontrak, data asli 544 kontrak): "tambahkan informasi last update di table kontrak ini juga". Susulan: "posisi last update dibuat di kolom paling kanan aja, dan untuk PIC yang ada di bawah tanggal dan jam update juga ditulis perubahan pic nya klo pic awal nya berubah diupdate oleh PIC yg baru". Dibuat langsung sebagai patch.
- Diukur di tiruan: 8 lebar layar × menu biasa/terkunci, tabel tidak pernah keluar kotaknya. 359 tes lulus. Belum dicoba di akun Google asli.
- Uji pengguna H154: belum.

## v5.21.0 · Bagian B: backup harian, warna tombol, kata (30 Des 2026)
- Jawaban pengguna atas mockup rev 1: "semua setuju kecuali Q5. build".
- Ditemukan saat menguji: nama tombol yang lebih panjang membuat tabel Sheet unit tergeser di 1280 px dan mepet di HP (diperbaiki sebelum rilis). Kalimat ⓘ PIC yang disetujui tidak benar untuk ADMIN, jadi disesuaikan per akun.
- Belum diukur: lama backup di data asli. Data asli tidak pernah dibuka.
- Tes otomatis: 348 lulus, 0 gagal.
- Uji pengguna H148–H153 — belum.

## v5.20.2 · kotak cari menimpa judul Kontrak (30 Des 2026)
- Laporan pengguna (gambar: Kontrak dengan saringan Sheet unit, digulir sedikit). Terbukti di tiruan; 9 halaman lain dan HP diperiksa, bersih.
- Tes otomatis: 337 lulus, 0 gagal.
- Uji pengguna H147 — belum.

## v5.20.1 · perbaikan Bagian A (30 Des 2026)
- Masukan pengguna: `SKM-analisa-UI-UX.md` Bagian A (A1–A7), lalu jawaban Bagian B dan "gas dengan build A".
- Data asli tidak pernah dilihat. Penyebab selisih 2 kontrak di Close bulan ini (anggota BAST Eksepsi) adalah dugaan kuat dari kode; catatan baru di Kontrak › CLOSE menunjukkan alasan sebenarnya.
- Ukuran tablet dan HP diuji di simulasi browser, belum di perangkat sungguhan.
- Tes otomatis: 336 lulus, 0 gagal.
- Uji pengguna H140–H146 — belum.

## v5.20.0 · Ubah target satu halaman (30 Des 2026)
- Pertanyaan pengguna: Ubah target mulai dari awal dan kode rahasia tampak hilang, bug atau kesepakatan? Bukan dua-duanya: kode tetap tersimpan, tapi alurnya merepotkan. Mockup rev 1 → "setuju q1 q2 build" (Q1 isi lain di kolom baru: Biarkan; Q2 pilihan mengosongkan kolom lama, awalnya tidak dicentang).
- Ditemukan saat menguji: sakelar filter FF tidak menyala bila kolom UIC belum dipasangkan (bug lama, diperbaiki); sheet nonaktif aktif lagi setelah diubah (diperbaiki).
- Tes otomatis: 325 lulus, 0 gagal.
- Uji pengguna H136–H139 — belum.

## v5.19.1 · kolom tujuan diganti diikuti (30 Des 2026)
- Laporan pengguna (gambar hasil Update 19 nomor · 49 baris "Diubah di luar SKM", dan sheet dengan teks di BE DETAIL FULLFILLMENT, bukan BF UPDATE SI). Pengguna memastikan: kolomnya memang diganti di Ubah target. Bug SKM, terbukti di tiruan sheet. Ditemukan juga: baris baru untuk kontrak lama tidak pernah diisi.
- Tes otomatis: 311 lulus, 0 gagal.
- Uji pengguna H135 — belum.

## v5.19.0 · nama customer mirip (30 Des 2026)
- Pertanyaan pengguna (gambar grup Nama customer mirip 55): apakah SKM ingat yang dianggap mirip dan yang beda? Dulu: "beda" diingat, "Pakai" tidak, dan tiap kontrak diputuskan sendiri-sendiri. Mockup rev 1 → "Build sesuai usul" (Q1 ADMIN atau PIC salah satu kontraknya; Q2 "Pakai" dengan angka beda ditandai, tidak dipisah otomatis).
- Tes otomatis: 307 lulus, 0 gagal.
- Uji pengguna H132–H134 — belum.

## v5.18.1 · Bagi rata ke siapa saja (30 Des 2026)
- Masukan pengguna (gambar bar 321 kontrak dipilih): tidak terlihat bahwa orangnya bisa dipilih. Fiturnya sudah ada, tampilannya diperjelas.
- Tes otomatis: 301 lulus, 0 gagal.
- Uji pengguna H131 — belum.

## v5.18.0 · progres Upload & Import (30 Des 2026)
- Pengguna: "boleh / build" (jawaban atas tawaran memasang progres di Upload dan Import).
- Tes otomatis: 300 lulus, 0 gagal.
- Uji pengguna H130 — belum.

## v5.17.3 · filter Sheet unit di Kontrak (30 Des 2026)
- Permintaan pengguna (gambar panel Filter Kontrak): tambah filter "Source Gsheet". Dibuat dengan arti "kontrak ada di sheet itu", menurut Cek terakhir.
- Tes otomatis: 298 lulus, 0 gagal.
- Uji pengguna H129 — belum.

## v5.17.2 · progres mendaftarkan (30 Des 2026)
- Masukan pengguna (gambar: "0 dari 313 sudah diproses" diam, akun FF): progres tidak terlihat. Penyebab: 100 nomor per kiriman, angkanya baru berubah sesudah 100 pertama selesai.
- Ditemukan sekalian: klik di luar jendela saat proses berjalan menutup jendelanya (prosesnya tetap jalan tanpa terlihat). Diperbaiki.
- Lama satu kiriman di Google belum diukur. Kiriman lebih kecil bisa membuat total waktunya sedikit lebih lama.
- Tes otomatis: 296 lulus, 0 gagal.
- Uji pengguna H128 — belum.

## v5.17.1 · pilih semua di kepala tabel Antrian (30 Des 2026)
- Masukan pengguna (gambar: 8 dari 710 nomor, filter UIC COMM-ENS + COMM-LBCS, akun FF): butuh "pilih semua" saat filter aktif. Tombolnya sudah ada di kanan atas tapi tidak terlihat sebagai tombol dan jauh dari centang. Ditambah kotak centang di kepala tabel.
- Tes otomatis: 294 lulus, 0 gagal.
- Dari gambar itu: filter UIC dan angkanya jalan di akun asli. H125–H127 belum dilaporkan lengkap.

## v5.17.0 · cari & saring Antrian, UIC ditanya (30 Des 2026)
- Permintaan pengguna (gambar Antrian 710 nomor): "butuh filter disini … cari kontrak tertentu yg memang diprogres, atau UIC yg mungkin skrg pindah ke yg lain tapi BASTnya memang belum jadi". Jawaban mockup: Q1 ditanya dulu, Q2 cukup dulu, "BUILD".
- UIC bukan FF yang tertimpa SO-FF (ditemukan di v5.16.1) selesai: di tiruan, nomor SO-SLAM yang didaftarkan dengan "Ikut UIC di sheet" tetap SO-SLAM sesudah Update, tanpa notif palsu.
- Diuji di tiruan saja (sampai 6.000 nomor di Antrian), belum di akun Google asli. Lama jawaban server saat Antrian lebih dari 2.000 nomor belum diukur di Google.
- Tes otomatis: 294 lulus, 0 gagal.
- Uji pengguna H125–H127 — belum.

## v5.16.1 · Cek sheet besar & sambungan putus (30 Des 2026)
- Laporan pengguna (gambar): "Tidak bisa menghubungi server: NetworkError: … HTTP -1" berulang saat Cek, "begini terus nih pas proses cek". Lalu: data bisa puluhan ribu baris, jangan dibatasi 3.000.
- Terukur di tiruan (3.130 baris, 386 nomor baru): satu Cek = 3.081 kali tulis ke tab Antrian, semuanya sambil memegang kunci global; sekarang 1–2 kali. Jawaban ke browser 30.000 baris: 2,6 MB → 48 KB; 50.000 baris: ±110 KB.
- Belum pasti: hubungan langsung antara tulis berulang itu dan "HTTP -1" di akun FF (dugaan kuat: Cek terlalu lama lalu sambungan diputus). Lama sebenarnya di Google belum diukur → H122.
- Ditemukan sekalian: Daftarkan >200 nomor sekaligus ditolak server (sekarang 100 per kiriman); daftar nomor/baris yang panjang bisa melewati batas 50.000 huruf per sel.
- ID Antrian dipotong 4 angka → nomor ke-10.001 kembar dengan A-0001; diperbaiki.
- Nomor ber-UIC bukan FF yang didaftarkan dari Antrian jadi SO-FF lalu Update menimpa UIC di sheet (diulang di tiruan: SO-SLAM → SO-FF). Diperbaiki di v5.17.0.
- Tes F5 gagal setiap 30–31 Desember karena jam tiruannya melompat tahun; tesnya dibetulkan.
- Uji pengguna H122–H124 — belum.

## v5.16.0 · draft sheet unit & hasil Cek per nomor (29 Des 2026)
- Laporan pengguna: isian Tambah target hilang saat tidak sengaja klik menu lain di langkah 4; nomor kontrak yang sama tampil berulang di hasil Cek dan 3.079 ternyata jumlah baris. Keduanya dibangun setelah mockup rev 2 disetujui.
- Ditemukan saat mengerjakan: Ubah target selalu ditolak "baru saja diubah orang lain" bila Tes koneksi atau sinkron otomatis berjalan sejak form dibuka (diulang di tiruan: versi 1 → 2 hanya karena Tes koneksi). Diperbaiki.
- Diuji di tiruan saja, belum di akun Google asli. Menunggu uji H117–H121 di akun FF.

## v5.15.3 · UIC BAST Done (29 Des 2026)

- Laporan pengguna (gambar hasil Cek sheet unit): baris BAST DONE mendapat UIC "Kosong", dan K-000202, K-000186 "SO-FF → Kosong". Penyebab ditemukan di kode dan diulang di tiruan: UIC kosong dari Upload/Import ikut ditulis ke sheet. Diperbaiki di v5.15.3. Menunggu uji H116 di akun FF.

## v5.15.2 · suara login (29 Des 2026)
- Laporan: "suara kucing, tongkat, dan kicau burung tidak otomatis bunyi saat sampai ke login page. harus dimute unmute dulu".
- Diukur di Chromium 158 (jendela biasa, app di iframe seperti Google; keras suara yang menuju speaker). v5.15.1: tiba = diam di semua tema; speaker klik ke-1 = malah mati, klik ke-2 = bunyi (persis laporan); kucing: klik Username = tetap diam. v5.15.2: klik/ketik pertama = bunyi, speaker klik ke-1 = bunyi, ke-2 = mati; sesudah Keluar = langsung bunyi.
- Diam saat baru tiba = aturan browser, tidak bisa dilewati kode. Izin Sound Chrome untuk alamat halaman luar → bunyi tanpa klik (terbukti di tiruan iframe; belum dicoba di script.google.com asli).
- Uji pengguna H115 — belum.
