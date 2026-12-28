# Status Kontrak Manager (SKM) — aturan kerja untuk Claude

Baca dulu: `docs/HANDOFF.md` (status terakhir, arsitektur, keputusan, link halaman), lalu `SPEC.md` (sumber kebenaran fitur) dan `docs/HASIL-UJI.md` (riwayat uji pengguna).

## Cara berkomunikasi dengan pengguna (omPik, Unit Fulfillment)
- Bahasa Indonesia. **Caveman mode** aktif sampai pengguna bilang berhenti: kalimat pendek, kata sederhana, langsung — **tapi lengkap**.
- **Setiap rilis wajib ada "DAFTAR LENGKAP PERUBAHAN"**: tabel "yang harus diganti" (Code.gs/appsscript.json, script penerima, database), lalu semua perubahan per bagian, termasuk yang tidak berubah. Jangan pernah lupa menyebut perubahan script penerima (pengguna pernah menegur soal ini).
- Jujur: bila sesuatu belum diukur/diverifikasi, katakan begitu.

## Alur kerja per fase (wajib)
1. **Mockup** dulu (HTML artifact; pengguna memberi perintah dengan menulis **"gas"**). Setiap layar dan bagian di dalamnya diberi **label nomor yang terlihat** (mis. 1, 2, 6A, 6B) + nomor revisi mockup, supaya pengguna mudah menyebutnya → pengguna menyetujui/memberi koreksi.
2. **Build hanya setelah pengguna menulis "build"**. Perbaikan bug/masukan kecil dari hasil uji boleh langsung (naik versi patch), tetapi fitur/perubahan perilaku baru → mockup dulu.
3. Setelah build: `npm test` (semua harus lulus) → `npm run build` → buat ulang halaman uji (`python3 tools/make-uji-ui5.py`; generator fase berikutnya dibuat meniru itu) → update `SPEC.md` (catatan versi) & `docs/HASIL-UJI.md` → commit + push → publish ulang halaman pasang & panduan uji ke URL artifact yang SAMA → laporkan ke pengguna.
4. Pengguna menguji di akun Gmail FF dan mengirim laporan "E1 … OK/GAGAL"; catat di `docs/HASIL-UJI.md`.

## Git
- Branch kerja: `claude/peaceful-keller-42cnp7` (sudah berisi semua pekerjaan). Push hanya ke branch ini kecuali diizinkan lain.
- Akhiri commit dengan baris atribusi yang diminta sistem. Jangan tulis ID model di commit/kode.
- Jangan buat PR kecuali diminta.

## Teknis singkat
- `npm test` = build + semua tes (node --test; Apps Script ditiru di `test/helpers/fakegas.js`, sheet unit + script penerima asli dijalankan di `test/helpers/fakeunit.js`; tes UI pakai Playwright/Chromium terpasang).
- `npm run build` = `dist/Code.gs` + `dist/piknik.html` (gambar/suara login piknik, dari `src/piknik/`) + `install/install-ui5.html`. `dist/` jangan diedit langsung.
- Tes UI F2 kadang gagal hanya saat seluruh suite berjalan bersamaan (timing); ulangi sendiri untuk memastikan.
- Kode rahasia target hanya di Script Properties (`RAHASIA_<id>`), tidak pernah di DB/Log. Data pengguna (email, nama) jangan dikirim ke layanan luar.
