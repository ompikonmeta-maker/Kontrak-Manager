// Contoh kasus untuk PPT. Tiap langkah: t = teks; k = selektor yang diklik; f = aksi; z = kotak sorot sesudahnya; b = diam (tanpa gambar baru).
const buka = no => p => p.evaluate(n => { go('kontrak'); const k = semuaKontrak().find(b => b.k.NoKontrak.includes(n)).k.KontrakID; openDrawer(k, [k]); }, no);
const hal = h => p => p.evaluate(h => go(h), h);
const isi = (...a) => async p => { for (let i = 0; i < a.length; i += 2) await p.fill(a[i], a[i + 1]); };
const pilih = (s, v) => p => p.selectOption(s, v);
const klik = s => async p => { await p.locator(s).first().click(); };
const M = '#overlay-root .modal, .modal';
module.exports = { buka, hal, isi, pilih, klik, KASUS: [
{ id: 'pagi', judul: 'Pagi hari Edo: apa yang harus dikerjakan?', user: 'edo', login: true, cerita: 'Senin 08.20. Edo pegang 7 kontrak OPEN. Dari mana mulai?', hasil: 'Dalam 1 menit Edo tahu kontrak mana yang didahulukan.', langkah: [
  { t: 'Isi username dan password, lalu klik Masuk.', k: '#lbtn', tunggu: 5200 },
  { t: 'Beranda terbuka di Milik saya: 7 kontrak OPEN, 1 kendala aktif.', b: 1, z: '.kpis' },
  { t: 'Klik lonceng. Baca Ringkasan pagi.', k: '#bellBtn', z: '#notifPanel .notif-i' },
  { t: 'Buka Perlu Perhatian: 2 kontrak lewat 14 hari.', k: '[data-h=perhatian], [data-nav=perhatian], a:has-text("Perhatian"), nav button:has-text("Perhatian")', pra: p => p.evaluate(() => { if (S.notifBuka) bukaTutupNotif(); }), z: '.attn' },
  { t: 'Klik barisnya. Detail kontrak langsung terbuka.', k: '.attn', z: '#sheet-root .dtabs' }] },
{ id: 'tambah', judul: 'Mendaftarkan kontrak baru', user: 'edo', cerita: 'Edo menerima kontrak baru dari Bank Nusa Raya, belum ada di SKM.', hasil: 'Kontrak punya PIC, tahap, dan umur sejak hari pertama.', awal: hal('kontrak'), langkah: [
  { t: 'Di menu Kontrak, klik Tambah kontrak.', k: '#addK', z: '#fNo' },
  { t: 'Isi No. kontrak dan Judul. Dua ini wajib.', k: '#fNo', f: isi('#fNo', 'KL.0125/TSAT/XII/2026', '#fJudul', 'Internet kantor kas 5 titik'), z: '#fJudul' },
  { t: 'Isi customer, segment, nilai, dan jumlah lokasi.', k: '#fPel', f: async p => { await p.fill('#fPel', 'Bank Nusa Raya'); await p.fill('#fEnd', 'Bank Nusa Raya'); await p.keyboard.press('Tab'); await p.locator('#fSeg').selectOption('ENS'); await p.fill('#fNilai', '540.000.000'); await p.fill('#fLok', '5'); }, tetap: 1, z: '#fNilai' },
  { t: 'Tempel nomor SO/MI. Boleh banyak, pisahkan koma.', k: '[data-f="NoOrder"]', pra: async () => {}, f: async p => { await p.fill('[data-f="NoOrder"]', '4100010125, 4100010126'); }, z: '[data-f="NoOrder"]' },
  { t: 'Klik Simpan kontrak. BAST 1 dibuat otomatis di Kompulir Eviden.', k: '#kfSave', tunggu: 1800, z: '.stepper, #sheet-root .steps, [data-t=KOMPULIR]' }] },
{ id: 'tahap', judul: 'Memindahkan tahap dan menulis update', user: 'edo', cerita: 'Eviden kapal penumpang sudah lengkap. Edo mulai menyusun dokumen.', hasil: 'Sekali isi di SKM, sheet unit ikut sendiri.', awal: buka('0113'), langkah: [
  { t: 'Klik lingkaran tahap 2, Drafting Dokumen.', k: '[data-t=DRAFTING]', z: '.modal' },
  { t: 'Tahap pindah. Umur di tahap mulai lagi dari 0 hari.', auto: '.modal [data-a="1"]', tetap: 1, z: '[data-t=DRAFTING]' },
  { t: 'Tulis perkembangan di Update detil. Singkat dan jelas.', k: '#dupd', pra: async () => {}, f: async p => { await p.fill('#dupd', 'Draft BAST 50%, target kirim customer 5 Jan'); await p.keyboard.press('Control+Enter'); }, tetap: 1, z: '#dupd' },
  { t: 'Lihat Tampil di sheet unit: kalimat ini yang akan ditulis.', b: 1, z: '.push', gulung: 1 },
  { t: 'Buka tab Riwayat. Siapa, kapan, dan apa yang berubah tercatat.', k: '[data-dtab=riwayat]', z: '#sheet-root .card' }] },
{ id: 'kendala', judul: 'Ada kendala, lalu selesai', user: 'edo', cerita: 'Dinkes belum bisa tanda tangan. Pejabatnya sedang cuti.', hasil: 'Semua tahu kontrak ini tertahan di siapa dan kenapa.', awal: buka('0101'), langkah: [
  { t: 'Di Update detil, buka pilihan Kendala.', k: '#dkend', diam: 1, f: async () => {}, z: '#dkend' },
  { t: 'Pilih Kendala Sisi Customer. UIC berganti otomatis.', k: '#dkend', f: pilih('#dkend', 'KENDALA_CUST'), z: '#duic' },
  { t: 'Tulis penyebabnya di Update detil.', k: '#dupd', f: async p => { await p.fill('#dupd', 'Pejabat penanda tangan cuti sampai 4 Jan'); await p.keyboard.press('Control+Enter'); }, z: '#dupd' },
  { t: 'Sudah beres? Ubah Kendala ke Tidak ada kendala.', k: '#dkend', f: pilih('#dkend', '') },
  { t: 'Kendala tercatat selesai. UIC kembali SO-FF.', b: 1, z: '#duic' }] },
{ id: 'close', judul: 'BAST Done, serah terima AR, lalu CLOSE', user: 'dewi', cerita: 'Dokumen Migas Hulu Jaya sudah ditandatangani semua pihak.', hasil: 'Kontrak CLOSE dan pindah ke tab CLOSE dengan sendirinya.', awal: buka('0104'), langkah: [
  { t: 'Takeout masih terkunci. BAST Done dulu.', b: 1, z: '[data-t=TAKEOUT]' },
  { t: 'Klik BAST Done. Isi tanggal BAST ditandatangani.', k: '[data-t=BAST_DONE]', z: '.modal' },
  { t: 'Klik Pindah. Gembok Takeout terbuka.', k: '.modal [data-a="1"]', z: '[data-t=TAKEOUT]' },
  { t: 'Klik Takeout. Isi tanggal dan nama penerima di AR.', k: '[data-t=TAKEOUT]', f: async p => { await p.click('[data-t=TAKEOUT]'); await p.waitForTimeout(500); await p.fill('#mPen', 'Tim AR'); }, z: '#mPen' },
  { t: 'Klik Pindah. Kontrak menjadi CLOSE, UIC menjadi AR.', k: '.modal [data-a="1"]', tunggu: 3600, z: '#sheet-root .pill' }] },
{ id: 'parsial', judul: 'BAST parsial: selesai bertahap', user: 'edo', cerita: 'ATM remote 20 titik. Baru 12 titik yang bisa ditagih.', hasil: 'Kontrak baru CLOSE setelah semua lokasi tercakup.', awal: buka('0110'), langkah: [
  { t: 'Klik Ubah di BAST 1.', k: '[data-editb]', z: '.modal' },
  { t: 'Isi Cakupan lokasi 12, lalu Simpan.', k: '#bCak', f: async p => { await p.fill('#bCak', '12'); await p.click('.modal [data-a="1"]'); }, z: '#sheet-root :text("cakupan 12/20")' },
  { t: 'Serahkan BAST 1 ke AR lewat Takeout.', k: '[data-t=TAKEOUT]', f: async p => { await p.click('[data-t=TAKEOUT]'); await p.waitForTimeout(500); await p.fill('#mPen', 'Tim AR'); await p.click('.modal [data-a="1"]'); }, tunggu: 3600, z: '#sheet-root .pill' },
  { t: 'Kontrak belum CLOSE: masih ada 8 lokasi. Klik Tambah BAST/BAA parsial.', k: '#addBast', z: '.modal' },
  { t: 'Sisa 8 lokasi terisi. Klik Tambah, BAST 2 mulai dari awal.', k: '.modal [data-a="1"]', z: '[data-b$="B2"][data-t=KOMPULIR]' }] },
{ id: 'antrian', judul: 'Nomor baru dari sheet unit', user: 'edo', cerita: 'Unit lain menambah baris di sheet. SKM menemukan 3 nomor baru.', hasil: 'Tidak ada kontrak yang lolos atau tercatat dua kali.', awal: hal('antrian'), langkah: [
  { t: 'Nomor mirip: sama, hanya beda tanda baca.', b: 1, z: '#content .card' },
  { t: 'Kontrak yang sama? Klik Samakan. Jadi nomor lama, bukan kontrak baru.', k: '[data-ansama]', z: '#toast, .toast' },
  { t: 'Nomor yang benar-benar baru: klik Daftarkan.', k: '[data-andaf]', z: '.modal' },
  { t: 'Periksa, lalu klik Daftarkan. Data sheet ikut terisi.', k: '.modal [data-a="1"]', tunggu: 1500, z: '#toast, .toast' },
  { t: 'Bukan milik FF atau sudah ada? Pakai menu titik tiga.', k: '[data-anl]', z: '.menu' }] },
{ id: 'adendum', judul: 'Nomor kontrak berubah karena adendum', user: 'edo', cerita: 'Kontrak Bank Nusa Raya diadendum: nomor baru, nilai naik.', hasil: 'Satu kontrak, dua nomor, riwayat tidak putus.', awal: buka('0103'), langkah: [
  { t: 'Klik Ubah di Data kontrak.', k: '#editK', z: '#fAdd' },
  { t: 'Isi No. kontrak adendum dan nilai baru.', k: '#fAdd', f: isi('#fAdd', 'AMD.0103/TSAT/XII/2026', '#fNilai', '925.000.000'), z: '#fAdd' },
  { t: 'Klik Simpan perubahan. Nomor baru jadi No. kontrak.', k: '#kfSave', tunggu: 1500, z: '#sheet-root h2, #dcopy' },
  { t: 'Cari dengan nomor lama. Kontraknya tetap ketemu.', k: '#kq', pra: p => p.evaluate(() => closeDrawer(true)), f: async p => { await p.fill('#kq', 'KL.0103'); }, tunggu: 900, z: '#content tbody tr' }] },
{ id: 'bakd', judul: 'Beberapa kontrak, satu dokumen: BAKD', user: 'edo', cerita: 'Dua radio link pelabuhan diselesaikan dengan satu BAKD.', hasil: 'Tahap cukup digerakkan sekali untuk dua kontrak.', awal: async p => { await p.evaluate(() => { S.kq = ''; go('kontrak'); }); await p.waitForTimeout(400); await p.fill('#kq', 'Pelayaran'); }, langkah: [
  { t: 'Centang kedua kontrak di daftar.', k: 'tr:has-text("0117") .chk', f: async p => { await p.click('tr:has-text("0117") .chk'); await p.waitForTimeout(300); await p.click('tr:has-text("0118") .chk'); }, z: '#bulkGrup' },
  { t: 'Klik BAKD / Eksepsi, lalu Buat baru.', k: '#bulkGrup', f: async p => { await p.click('#bulkGrup'); await p.waitForTimeout(300); await p.click('.menu button'); }, z: '.modal' },
  { t: 'Isi jenis, nomor, dan nilai total.', k: '.modal [data-g="nilai"]', f: async p => { const s = p.locator('.modal select').first(); if (await s.count()) await s.selectOption('BAKD').catch(() => {}); for (const [k, v] of [['nilai', '800.000.000'], ['perikatan', 'BAKD.0012/TSAT/XII/2026']]) { const l = p.locator(`.modal [data-g="${k}"]`); if (await l.count()) await l.fill(v); } }, z: '.modal' },
  { t: 'Klik Buat. Dua kontrak ikut satu tahap.', k: '.modal [data-a="1"]', tunggu: 1500, z: '.push' }] },
{ id: 'preceding', judul: 'Kontrak perpanjangan: BAST Preceding', user: 'bayu', cerita: 'BAST kontrak ini menunggu kontrak lama yang belum selesai.', hasil: 'Kontrak lama selesai, kontrak ini ikut selesai.', awal: buka('0114'), langkah: [
  { t: 'Di Kendala, pilih BAST Preceding.', k: '#dkend', f: pilih('#dkend', 'BAST_PRECEDING'), z: '.modal' },
  { t: 'Isi nomor kontrak lama, tahun, dan nilainya.', k: '#pNo', f: isi('#pNo', 'KL.0450/TSAT/XII/2025', '#pTahun', '2025', '#pNilai', '270.000.000'), z: '#pNo' },
  { t: 'Klik Simpan. Keduanya tersambung.', k: '.modal [data-a="1"]', tunggu: 1500, z: '#sheet-root .card' }] },
{ id: 'cari', judul: 'Mencari kontrak dengan cepat', user: 'edo', cerita: 'Customer menelepon. Edo hanya ingat nama customernya.', hasil: 'Kontrak lama, CLOSE, dan arsip pun ikut ketemu.', awal: hal('beranda'), langkah: [
  { t: 'Tekan Ctrl + K, atau klik kotak cari di atas.', k: '#cmdk, #gq, .topsearch, header button:has-text("Cari kontrak")', f: p => p.keyboard.press('Control+k'), z: 'input[placeholder^="Nomor kontrak, nomor lama"]' },
  { t: 'Ketik nama customer, nomor, SO, atau MI.', k: '#overlay-root input, .cmdk input', f: p => p.keyboard.type('mitra desa'), z: '#overlay-root input, .cmdk input' },
  { t: 'Tekan Enter atau klik hasilnya. Detail terbuka.', k: '#overlay-root [data-i="0"], .cmdk [data-i="0"], .cmdk .it', f: p => p.keyboard.press('Enter'), z: '#sheet-root .dtabs' },
  { t: 'Butuh daftar khusus? Di menu Kontrak pakai Filter.', k: '#kfBtn', pra: async p => { await p.evaluate(() => { closeDrawer(true); go('kontrak'); }); }, z: '#kfPanel' }] },
{ id: 'sheetluar', judul: 'Sheet unit diubah orang lain', user: 'edo', cerita: 'Seseorang mengganti isi UPDATE SI di sheet Mansol menjadi BAST DONE.', hasil: 'Ketahuan siapa dan kapan. Data SKM tetap aman.', awal: hal('beranda'), langkah: [
  { t: 'Lonceng memberi tahu. Klik lonceng.', k: '#bellBtn', z: '#notifPanel .notif-i:nth-child(2)' },
  { t: 'Klik notifnya. Baris sheet terbuka di detail kontrak.', k: '#notifPanel .notif-i:nth-child(2)', tunggu: 1600, z: 'tr:has-text("diubah di luar"), #sheet-root table' },
  { t: 'Bandingkan isi SKM dan isi sheet. SKM tidak menimpa diam-diam.', b: 1, z: '#sheet-root .note' },
  { t: 'Kalau SKM yang benar: lanjutkan kerja. Saat tahap pindah, SKM menulis lagi.', k: '[data-dtab=detail]', z: '[data-t=SIRKULIR]' }] },
{ id: 'reopen', judul: 'Sudah CLOSE, ternyata harus direvisi', user: 'edo', cerita: 'AR mengembalikan dokumen RSUD Harapan. Ada lampiran salah.', hasil: 'Riwayat lama tetap ada. Tidak perlu kontrak baru.', awal: buka('0096'), langkah: [
  { t: 'Buka kontraknya, klik Buka kembali (reopen).', k: '#addKend', z: '.modal' },
  { t: 'Pilih Revisi Dokumen dan tulis alasannya.', k: '#kJ', f: async p => { await p.selectOption('#kJ', 'REV_DOKUMEN'); await p.fill('#kKet', 'Lampiran daftar lokasi salah'); }, z: '.modal' },
  { t: 'Klik Buka kendala. Kontrak OPEN lagi dari tahap Drafting Dokumen.', k: '.modal .btn.pri', tunggu: 1500, z: '#dkend' }] },
{ id: 'pindahunit', judul: 'Kontrak ternyata milik unit lain', user: 'bayu', cerita: 'Kontrak Sawit Makmur diurus COMM-ENS, bukan FF lagi.', hasil: 'Keluar dari daftar kerja, tapi tetap bisa dicari.', awal: buka('0108'), langkah: [
  { t: 'Klik titik tiga di kanan atas detail.', k: '#dmore', z: '.menu' },
  { t: 'Pilih Pindah unit.', k: '#mPindah', z: '.modal' },
  { t: 'Pilih UIC tujuan dan tulis keterangan.', k: '#mPu', f: async p => { await p.selectOption('#mPu', 'COMM-ENS'); await p.fill('#mPuKet', 'Dikonfirmasi PIC Mansol 28/12'); }, z: '#mPuKet' },
  { t: 'Klik Pindah unit. Kontrak masuk tab Diarsipkan.', k: '.modal [data-a="1"]', tunggu: 1500, z: '#sheet-root .note' }] },
{ id: 'upload', judul: 'Memasukkan banyak kontrak sekaligus', user: 'admin', admin: 1, cerita: 'Sari punya 5 kontrak baru di Excel. Mengetik satu per satu terlalu lama.', hasil: 'Baris yang salah tidak ikut tersimpan.', awal: hal('upload'), langkah: [
  { t: 'Unduh template, isi 14 kolomnya. Satu baris = satu kontrak.', b: 1, z: '#upTpl' },
  { t: 'Tarik file ke kotak ini, atau klik untuk memilih.', k: '#upDrop', f: async p => { await p.setInputFiles('#upFile', process.env.XL); }, tunggu: 2500, z: '#upList, #content .card' },
  { t: 'Periksa: 1 error (judul kosong), 1 sudah ada, 3 siap. Belum ada yang disimpan.', b: 1, z: '#content .card button:has-text("Error")' },
  { t: 'Sudah benar? Klik Simpan 3 kontrak.', k: '#upSave', z: '.modal' },
  { t: 'Selesai: 3 kontrak masuk. Baris error diperbaiki lalu diunggah lagi.', k: '.modal [data-a="1"]', tunggu: 2500, z: '#content .card' }] },
{ id: 'cekupdate', judul: 'Cek saja, lalu Update sheet unit', user: 'admin', admin: 1, siap: x => { const t = x.g.api(null, 'login', { username: 'edo', password: 'Rahasia2026' }).data.token; x.kop(t, 'KL.0113/TSAT/XII/2026', 'bast.tahap', { id: x.g.tab('BAST').find(q => q.KontrakID === x.K('KL.0113/TSAT/XII/2026').KontrakID).BASTID, ke: 'DRAFTING' }); x.kop(t, 'KL.0110/TSAT/XII/2026', 'kontrak.ubah', { f: { UpdateDetil: 'Berkas dikirim ke AR 28 Des' } }); }, cerita: 'Edo baru mengubah 2 kontrak. Sari ingin melihat dampaknya di sheet.', hasil: 'SKM hanya menulis kolom milik FF. Baris tidak ditambah atau dihapus.', awal: hal('gsheet'), langkah: [
  { t: 'Klik Cek. SKM membandingkan saja, tidak menulis.', k: '[data-gcek=T02]', tunggu: 2200, tetap: 1 },
  { t: 'Baca hasilnya: 2 sel akan ditulis, lama dicoret, baru tebal.', b: 1, gulung: 1, tengah: 1, z: '#content tr:has-text("Berkas dikirim") >> nth=-1' },
  { t: 'Setuju? Klik Update.', k: '[data-gupd=T02]', pra: async () => {}, z: '.modal' },
  { t: 'Konfirmasi. Tidak diklik pun, sinkron otomatis memeriksa tiap 15 menit.', k: '.modal [data-a="1"]', tunggu: 2600, z: '#toast, .toast' }] },
{ id: 'laporan', judul: 'Membuat laporan untuk rapat', user: 'edo', cerita: 'Atasan minta rekap triwulan 4 untuk rapat sore ini.', hasil: 'Angka diambil langsung dari data yang kita isi tiap hari.', awal: hal('laporan'), langkah: [
  { t: 'Pilih periode: Triwulan.', k: '[data-lpj=TRIWULAN]', tunggu: 1500, tetap: 1, z: '[data-lpj=TRIWULAN]' },
  { t: 'Baca angka utamanya.', b: 1, z: '#lpHasil .card:has-text("Nilai selesai"), #lpHasil .kpi:has-text("Nilai selesai")' },
  { t: 'Gulir ke bawah: grafik masuk dan selesai per minggu.', b: 1, gulung: 1, tengah: 1, z: '#content .card:has-text("Masuk vs selesai")' },
  { t: 'Klik Cetak / PDF, atau Unduh xlsx untuk diolah lagi.', k: '#lpUnduh', pra: p => p.evaluate(() => document.querySelector('#lpUnduh').scrollIntoView({ block: 'center' })), f: async () => {}, z: '#lpUnduh' }] },
{ id: 'akun', judul: 'Akun baru dan lupa password', user: 'admin', admin: 1, cerita: 'Tim mendapat anggota baru, Fajar. Bayu juga lupa password.', hasil: 'Password sementara wajib diganti saat masuk pertama.', awal: hal('users'), langkah: [
  { t: 'Admin klik Tambah user.', k: '#addUser', z: '#fu' },
  { t: 'Isi username, nama, dan alias PIC. Pilih peran.', k: '#fu', f: isi('#fu', 'fajar', '#fn', 'Fajar Nugroho', '#fa', 'Fajar'), z: '#fa' },
  { t: 'Klik Buat user. Kirim password sementara ke orangnya.', k: '#ssave', tunggu: 1500, z: '.modal' },
  { t: 'Lupa password? Titik tiga di baris user, Reset password.', k: '[data-kebab=bayu]', pra: p => p.evaluate(() => { document.querySelectorAll('#overlay-root .scrim, #sheet-root .scrim').forEach(e => e.remove()); }), z: '.menu' }] },
] };
