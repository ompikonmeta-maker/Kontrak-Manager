# Handoff UI — Portal SKM (Survei Kepuasan Masyarakat)

Dokumen ini untuk melanjutkan desain UI ke project SKM yang asli.
Sumber kebenaran visual: **`D:\Claude\UI SKM\demo-ui-skm.html`** (satu file HTML, tanpa build).
Preview online (private milik pemilik akun): https://claude.ai/artifact/GLdFdDdg9J6eswKQSDsysJ

> **Untuk Claude di project SKM:** baca file demo di atas dulu (seluruhnya), lalu port ke stack project.
> Jangan salin data contoh dan password demo ke produksi. Lihat bagian **9. Yang masih demo**.

---

## 1. Referensi video (asal ide)

| Bagian | Video | Yang diambil |
|---|---|---|
| Login | tiktok.com/@kadz.yt/video/7585177968159313173 | Panel abu + tokoh geometris yang bereaksi. **Diganti jadi kucing.** |
| Loading + dashboard | tiktok.com/@settigation/video/7715401962673523974 | Spark bercahaya, reveal lingkaran, dashboard abu/putih premium, sidebar pil, transisi menu |
| Pagination | tiktok.com/@kodebin/video/7708581026959789332 | 3 gaya: lompat (ketik nomor), preview (hover), slider angka besar |
| Tabel responsif | tiktok.com/@kodebin/video/7714315074654981396 | Baris → kartu di HP, search sticky, filter bottom sheet, target sentuh 44px |
| Tombol & scroll | tiktok.com/@saraevuploads/video/7713916314045254914 | Tombol magnetic, kartu tilt 5–6° |
| Border radius | tiktok.com/@1garis.id/video/7713888249063673089 | Radius konsentris: dalam = luar − padding |
| Warna | tiktok.com/@ale.uiux/video/7709110445138824470, .../7708367678485843222 | Aturan 60-30-10 |

---

## 2. Design tokens

Font: **Poppins** 400/500/600/700 (Google Fonts). Base 14px, judul 24–30px, angka besar 26–30px.

Tema terang/gelap memakai `light-dark()`; root bisa dipaksa via `data-theme="light|dark"`.

| Token | Terang | Gelap | Pakai untuk |
|---|---|---|---|
| `--out` | `#e6e6e3` | `#0b0d0c` | Latar luar bingkai |
| `--bg` | `#f1f1ee` | `#141716` | Bingkai aplikasi (60%) |
| `--card` | `#ffffff` | `#1c201f` | Kartu |
| `--soft` | `#f1f1ee` | `#252a28` | Isi lembut, chip |
| `--line` | `#e7e7e3` | `#2e3431` | Garis |
| `--ink` | `#161817` | `#eef1ef` | Teks |
| `--mute` | `#8a8e8b` | `#949c98` | Teks sekunder |
| `--green` | `#2f4a3c` | `#93c2a8` | Warna utama (30%): batang aktif, progress |
| `--green2` | `#3f5f4e` | `#7aa98f` | Garis arsir batang aktif |
| `--barc` | `#e6e8e4` | `#2b312e` | Batang tidak aktif, track |
| `--btn` / `--btnink` | `#161817` / `#fff` | kebalikan | Tombol pil hitam, menu aktif |
| `--up` / `--upink` | `#e3f1dc` / `#3b7a33` | `#24402a` / `#a9dc9b` | Label naik |
| `--dn` / `--dnink` | `#fbe1dc` / `#b23a2b` | `#4a2520` / `#f2a99e` | Label turun |
| Aksen (10%) | `#c9ef6a` lime | sama | Spark loading, menu aktif di HP, titik logo |
| Pastel kategori | `#8fb59c` `#b7aee0` `#e8d9b0` `#bcd5e5` `#f2b8a8` `#c9dba3` | sama | Donut, layanan, avatar |
| `--bad` | `#e0483a` | sama | Error, notif, unsur terendah |

Chip mutu: A `#cfe6d4`, B `#dcd7f3`, C `#f1e6c8`, D `#f6cfc8`, teks `#161817`.

**Radius konsentris:** bingkai `--R: 30px`, padding `--P: 14px` → kartu `--r = R − P = 16px`. Elemen di dalam kartu pakai radius kartu − padding kartu. Tombol/chip/search = pil (`99px`).

---

## 3. Layar

### 3.1 Loading
- Overlay penuh, latar `radial-gradient(circle, #1f3a30, #0c1512 70%)`.
- Spark 4 sudut (path di demo) warna `#eaffc0`, berputar 2,4 s, glow `drop-shadow` lime.
- Teks kecil + bar progres 140×3px lime.
- Selesai → layar tujuan muncul dengan **reveal lingkaran**: `clip-path: circle(0% → 150% at 50% 50%)`, 0,9 s, `cubic-bezier(.75,0,.25,1)`.
- Dipakai: buka aplikasi (1,5 s), sesudah login sukses (1,3 s), logout (0,7 s).

### 3.2 Login
Dua kolom (≥861px): kiri panel `#ececea` berisi kucing, kanan form putih. Di HP: kucing di atas (maks 250px), form di bawah.

Form (rata tengah, maks 360px): logo spark, "Selamat datang!", subjudul, input **garis bawah** (Email, Password + tombol mata), "Ingat saya 30 hari", "Lupa password?", tombol pil hitam **Masuk** (magnetic), tombol pil outline **Masuk dengan SSO instansi**, pesan error, "Belum punya akun? Hubungi admin".

**Kucing geometris** (SVG `viewBox="0 0 440 340"`, `preserveAspectRatio="xMidYMax meet"`, urutan gambar = urutan tabel):

| Kucing | Warna | Bentuk (path) | Mata | Lain |
|---|---|---|---|---|
| Ungu menara | `#6b3cf2` | `M128 340V62l24 26h62l24-26v278z` | titik (163,124) (197,124) | mulut (180,146), skew maks 13° |
| Hitam balok | `#1b1b1e` | `M216 340V168l15 18h40l15-18v172z` | putih r9 + pupil r4.5 di (238,216) (264,216) | mulut putih (251,238), skew 8° |
| Oranye kubah | `#ff7a2e` | `M30 340a130 125 0 0 1 260 0z` + telinga `M78 252l10-56 42 32zM190 228l42-32 10 56z` | titik (136,282) (184,282) | mulut (160,303), skew 4° |
| Kuning kapsul | `#f6cf22` | `M300 340V232a39 39 0 0 1 78 0v108z` + telinga `M304 222l6-44 26 20zM342 198l26-20 6 44z` | satu titik (356,240) | kumis 2 garis dari (368,257), skew 7° |

Perilaku (state `mood`):

| Kondisi | Mata | Mulut | Arah |
|---|---|---|---|
| idle | terbuka, ikut kursor | datar | badan `skewX` ke kursor (origin bawah), wajah geser ±9/±7 px, pupil ±4 |
| fokus email | terbuka | datar | lihat ke ujung teks email |
| fokus password (tersembunyi) | semua tutup (garis) | kecil | buang muka ke kiri atas |
| password ditampilkan + ada isi | ungu & hitam **ngintip** (buka, condong ke form, skew ×1,4); oranye & kuning tutup | — | ke kolom password |
| login gagal | terbuka, lihat bawah | cemberut | wajah geleng 0,45 s; label & garis input merah |
| login sukses | `^ ^` senang | senyum | semua lompat (stagger 60 ms), lalu loading |

Transisi badan `.45s cubic-bezier(.3,1.4,.5,1)` (sedikit memantul).

### 3.3 Shell aplikasi
- Latar `--out`, bingkai `--bg` radius 30px padding 18px.
- Kolom kiri 64px: logo bunga (14 elips berputar + titik lime), lalu **rail pil putih**: Ringkasan, Responden, Layanan, Pengaduan (titik merah), spasi, Pengaturan, Keluar, avatar.
- Menu aktif = lingkaran hitam. Tooltip nama menu saat hover.
- Header: judul besar + subjudul, kanan: search pil putih + tombol bulat hitam, tombol Unduh, tombol Notif (titik merah).
- **HP (≤760px):** rail jadi **menu bawah** pil hitam melayang (aktif = lingkaran lime), search header disembunyikan.
- **Ganti menu:** isi lama fade-out 0,18 s → judul berganti → anak-anak isi masuk `rise` (opacity + translateY 14px) stagger 80 ms.

### 3.4 Ringkasan
1. **3 kartu angka** (`grid` 3 kolom; 2 di ≤1100px; 1 di HP): ikon bulat, judul, tombol "…", angka besar (count-up 1,1 s), label naik/turun, "Bulan lalu: …".
   Isi: Nilai IKM, Respon masuk, Pengaduan terbuka.
2. **Grafik batang** (kolom lebar 1,75fr):
   - Dropdown kalender: *Harian* (rata-rata respon per hari Sen–Min) / *Bulanan* (IKM Jul–Des).
   - Garis grid putus-putus + label sumbu bulat.
   - Batang radius 10px, warna `--barc`. Batang aktif diarsir `repeating-linear-gradient(135deg, green 0 5px, green2 5px 8px)`.
   - Tooltip pil hitam 2 baris di atas batang aktif. Hover/fokus pindah aktif, keluar → kembali ke default.
   - Batang tumbuh `scaleY` stagger 70 ms.
3. **Donut sebaran mutu** (1fr): stroke 22, celah 4 unit antar bagian, animasi `stroke-dashoffset` 1,2 s. Tengah: IKM + mutu. Legenda di kanan (di HP: 2 kolom di bawah). Tombol "Lihat detail" → Layanan.
4. **Respon terbaru** (5 baris: avatar inisial, nama, layanan, ID, nilai, chip mutu) + **Pengaduan masuk** (4 item: ikon warna layanan, judul, layanan + waktu, status Baru/Diproses/Selesai). Masing-masing "Lihat semua".

### 3.5 Layanan (gaya "Properties")
1. Kartu "Posisi semua respon": total besar di kanan, **bar bertumpuk** per mutu (flex-grow = jumlah, celah 4px, tumbuh dari kiri), legenda + angka.
2. Grid kartu per layanan (`auto-fill minmax(13.5em,1fr)`): titik warna + nama, IKM besar, track progres hijau tua, jumlah respon, chip mutu. Tilt saat hover.
3. **9 unsur pelayanan** (U1–U9): nama, track, nilai. Unsur terendah merah dan jadi judul kartu.

### 3.6 Responden (gaya "Listings")
- **Tab garis bawah**: Semua / Mutu A–D + badge jumlah (scroll horizontal di HP, `flex:none`).
- Toolbar sticky: search, select layanan, tombol pil hitam **+ Input respon** (di HP jadi tombol bulat "+"), tombol **Filter** (hanya di HP → bottom sheet pilih layanan).
- Desktop: tabel (Responden+avatar, ID, Tanggal, Layanan, Nilai rata kanan, Mutu). HP: **kartu** (avatar, nama, layanan + tanggal, nilai besar + chip).
- Teks "Menampilkan 1–8 dari 1.248 respon". Kosong → pesan + "Reset filter".
- **Pagination**, pilih gaya lewat segmented (disimpan di `localStorage` `skm-pmode`):
  - *Lompat*: ← 1 … p−1 p p+1 … n → + input "Hal. [ ] dari n" (Enter/blur).
  - *Preview*: hover/fokus nomor → popover 3 nama pertama halaman itu.
  - *Slider*: angka besar p−2…p+2 (aktif 42px hijau) + range input.
- 8 baris per halaman.

### 3.7 Pengaduan
Daftar semua pengaduan (format sama dengan kartu di Ringkasan).

---

## 4. Interaksi umum
- **Magnetic** (tombol Masuk): ikut kursor maks ±12px X, ±7px Y, kembali saat keluar. Hanya `(hover:hover)`.
- **Tilt** (kartu angka, kartu layanan): `perspective(900px) rotateX/Y` maks ±3°.
- **Toast** pil hitam di bawah tengah, 2,2 s, untuk aksi yang belum ada.
- **Bottom sheet**: overlay `#0006`, panel radius 26px atas, slide-up 0,3 s, tutup lewat latar, tombol Terapkan, atau Esc.
- `prefers-reduced-motion: reduce` → semua animasi/transisi ~0, kucing tidak skew, loading 200 ms.
- Fokus terlihat: outline 2,5px `--green`. Semua target sentuh ≥ 44px. Input 16px (anti-zoom iOS).

## 5. Breakpoint
| Lebar | Perubahan |
|---|---|
| ≤1100px | Kartu angka 2 kolom |
| ≤1000px | Grafik/donut dan baris bawah jadi 1 kolom |
| ≤860px | Login 1 kolom (kucing di atas) |
| ≤760px | Menu bawah, tabel → kartu, filter → bottom sheet, unsur jadi 2 baris |

---

## 6. Rumus SKM (Permenpan RB No. 14/2017)
- Responden menilai **9 unsur** (U1 Persyaratan, U2 Prosedur, U3 Waktu pelayanan, U4 Biaya/tarif, U5 Produk layanan, U6 Kompetensi petugas, U7 Perilaku petugas, U8 Penanganan pengaduan, U9 Sarana prasarana), skala 1–4.
- NRR per unsur = total nilai unsur ÷ jumlah responden.
- NRR tertimbang = NRR × 0,111 (bobot sama, 1/9).
- **IKM = Σ NRR tertimbang × 25** (rentang 25–100).
- Mutu: **A** 88,31–100 Sangat baik · **B** 76,61–88,30 Baik · **C** 65,00–76,60 Kurang baik · **D** 25,00–64,99 Tidak baik.

> Di demo, nilai per responden langsung dibuat 50–100 (contoh). Di produksi, hitung dari jawaban U1–U9 dengan rumus di atas.

## 7. Bentuk data yang dibutuhkan UI
```ts
type Respon = {
  id: string;            // "SKM-5248"
  tanggal: string;       // ISO date
  nama: string;          // atau anonim
  layanan: string;       // id/nama layanan
  unsur: number[];       // 9 nilai, 1–4
  nilai: number;         // IKM per responden (turunan)
  saran?: string;
};
type Pengaduan = { id: string; judul: string; layanan: string; dibuat: string; status: "baru"|"proses"|"selesai" };
type Ringkasan = {
  ikm: number; ikmBulanLalu: number;
  respon: number; responBulanLalu: number;
  pengaduanTerbuka: number; pengaduanBulanLalu: number;
  perHari: { hari: string; rata: number }[];     // Sen..Min
  perBulan: { bulan: string; ikm: number }[];    // 6 bulan
  sebaranMutu: Record<"A"|"B"|"C"|"D", number>;
  unsur: { kode: string; nama: string; nilai: number }[];
  perLayanan: { nama: string; ikm: number; respon: number }[];
};
```
Saran endpoint: `GET /ringkasan?periode=`, `GET /respon?page=&per=8&q=&mutu=&layanan=` (paginasi di server, kembalikan `total`), `GET /pengaduan`, `GET /layanan`.

## 8. Peta kode di demo (untuk dipecah jadi komponen)
| Di demo | Jadi komponen |
|---|---|
| `load()` + `.loader` + `.reveal` | `LoadingScreen`, `CircleReveal` |
| `CATS`, `aim()`, `MOUTH` | `LoginCats` (props: mood, target) |
| `#lf` | `LoginForm` |
| `.lside/.rail/.nb` | `SideRail` / `BottomNav` |
| `.hd` | `PageHeader` |
| `.st` | `StatCard` |
| `chartHTML()`, `bindBars()` | `BarChart` |
| `#donut` | `DonutChart` |
| `.strip` | `StackedBar` |
| `.sv`, `.ur` | `ServiceCard`, `UnsurRow` |
| `vResp()`, `render()` | `RespondenTable` + `RespondenCard` |
| `pager()` | `Pagination` (mode: lompat/preview/slider) |
| `.sheet` | `BottomSheet` |
| `toast()` | `Toast` |

## 9. Yang masih demo (wajib diganti)
- **Password hardcode `skm2026`** di JS → hapus, ganti auth asli.
- SSO, Lupa password, Input respon, Unduh laporan, Pengaturan, menu "…" → cuma toast.
- Data 1.248 respon, nama, pengaduan, IKM Jul–Nov, "+12,4%", "Bulan lalu: 1.110" → semua contoh.
- Unsur U1–U9 di demo = IKM ± offset tetap, bukan hitungan.
- Teks catatan "data contoh" di bawah halaman → hapus di produksi.

## 10. Pertanyaan yang belum dijawab
- Stack project SKM (React/Vue/Laravel Blade/dll.)? Pakai Tailwind atau CSS biasa?
- Login: email+password, SSO instansi, atau keduanya?
- Nama instansi & logo resmi (sekarang logo spark/bunga generik).
- Responden anonim atau bernama? (mempengaruhi kolom tabel)
- Perlu mode gelap di produksi?
