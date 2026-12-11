"""Panduan uji v5.0.0 tampilan baru (install/uji-ui5.html), dibuat dari panduan uji F5.
Jalankan: python3 tools/make-uji-ui5.py"""
import os, subprocess
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
subprocess.run(['python3', R + 'tools/make-uji-f5.py'], check=True, capture_output=True)
s = open(R + 'install/uji-f5.html', encoding='utf-8').read()
VERSI = '5.3.0'
INSTALL = 'https://claude.ai/artifact/G4HZJn9f57z4YFPTBop5Ph'
MOCK = 'https://claude.ai/artifact/HvscyqCWX3BdDFWsUthFVW'


def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a))
    s = s.replace(a, b)


rep('<title>Panduan Uji F5</title>', '<title>Panduan Uji v5</title>')
i = s.index('<div class="eyebrow">Status Kontrak Manager'); j = s.index('</h1>', i) + 5
s = s[:i] + f'<div class="eyebrow">Status-Kontrak Manager · tampilan baru v{VERSI}</div><h1>Panduan uji v5 (tampilan baru)</h1>' + s[j:]
i = s.index(' <div class="card"><h2>Persiapan</h2>')
j = s.index(' <section class="sec" id="secF5"></section>')
s = s[:i] + f''' <div class="card"><h2>Persiapan</h2>
  <div class="prep">
   <div><b>Akun Gmail khusus FF</b>Project yang sudah v4.9.1 (lulus F5) dengan data sungguhan. v5 hanya mengganti tampilan; data tidak diubah.</div>
   <div><b>2 akun + 2 perangkat</b>Admin dan satu MASTER (Incognito). Satu laptop/PC dan satu HP. Bila ada, satu perangkat lain (laptop teman / PC kantor lain) untuk H18.</div>
   <div><b>±45 menit</b>Pasang ±5 menit, uji ±40 menit. Centang tersimpan di browser ini.</div>
  </div>
  <div class="links">
   <a class="lk main" href="{INSTALL}" target="_blank" rel="noopener"><b>① Halaman pasang v5 →</b><span>Update project + tombol Salin Code.gs</span></a>
   <a class="lk" href="{MOCK}" target="_blank" rel="noopener"><b>Mockup UI rev 1 →</b><span>Pembanding tampilan</span></a>
   <a class="lk" href="https://claude.ai/artifact/NTqU3TcPJCXLKdQBUCP53k" target="_blank" rel="noopener"><b>Mockup UI2 rev 10 →</b><span>Kucing berbulu (HP &amp; laptop)</span></a>
  </div>
  <p class="muted" style="font-size:12.5px;margin-top:12px"><b>Script penerima tidak perlu diganti</b> (tetap v4). Database tidak berubah skema (tetap 11). Bila ada yang tampil aneh, kirim screenshot + nomor langkah (mis. "H5 GAGAL").</p>
 </div>

''' + s[j:]
rep(' <section class="sec" id="secF5"></section>', ' <section class="sec" id="secUI5"></section>')
i = s.index('var F4=[')
j = s.index("var KEY='skm-uji-f5';")
langkah = r"""var F4=[
 ['Pasang v5.3.0','Buka halaman pasang <b>①</b>, pilih <b>Update project yang sudah ada</b>, ikuti 5 langkahnya.','Log setup: <span class="mono">Config APP_NAMA diganti jadi Status-Kontrak Manager</span> (bila masih nama lama), <span class="mono">Selesai (aplikasi v5.3.0, skema v11)</span>. Tidak ada error merah.'],
 ['Halaman login','Buka Web app URL (belum login). Gerakkan kursor di sekitar halaman. Klik kotak password.','Tidak ada layar logo sebelum login (langsung halaman login). Kiri: logo, nama <b>Status-Kontrak Manager</b>, subjudul <b>Fulfillment-Service Integration</b>, <b>4 kucing berbulu</b> (navy, teal, oranye, kuning) yang muncul pelan lalu <b>bernapas, berkedip</b>, mata &amp; badan <b>mengikuti kursor dengan halus</b> (v5.3.0); saat mengetik username kucing melihat ke tulisan, ±1,5 dtk kemudian kembali ke kursor. Kotak password: keempat kucing tutup mata. Ikon mata untuk melihat password.'],
 ['Login salah','Masukkan password salah → Masuk.','Pesan merah di bawah kotak; kucing <b>cemberut</b> (alis turun) dan <b>geleng</b> sebentar. Batas login gagal tetap berlaku seperti dulu.'],
 ['Layar logo setelah login','Login dengan password benar.','Kucing senang: ancang-ancang lalu <b>loncat</b>, lalu <b>layar logo di tengah</b> (logo terisi seperti air + tulisan "Memuat data kontrak" + garis kemajuan). Setelah selesai: tulisan &amp; garis hilang, <b>logo terbang ke kiri atas</b> (tepat ke logo menu kiri), lalu halaman terbuka melingkar dari logo itu (v5.0.1). Di HP logo terbang ke pojok kiri atas lalu hilang. Catat lamanya (detik).'],
 ['Menu kiri: tertutup','Lihat menu kiri di laptop (lebar layar biasa).','Menu kiri berbentuk pil sempit berisi ikon saja. Angka (mis. Perlu Perhatian) jadi titik merah kecil. Di bawah: tombol kunci, Keluar, versi <b>v5.3.0 · skema 11</b>.'],
 ['Menu kiri: hover','Arahkan kursor ke menu kiri. Selagi kursor di menu, klik Kontrak, lalu Laporan. Lalu keluarkan kursor.','Menu terbuka (ikon + nama menu + angka), <b>konten di kanan ikut bergeser</b> (tidak tertimpa). Tulisan nama aplikasi tidak mepet ke tepi kanan menu. Pindah menu selagi kursor di menu → menu <b>tetap terbuka</b> (v5.0.2). Kursor keluar → menu menutup, konten kembali.'],
 ['Kunci menu','Klik tombol <b>kunci</b> (paling bawah menu). Pindah ke Kontrak, lalu muat ulang halaman.','Menu tetap terbuka walau kursor pergi; pesan bawah "Menu dikunci". Setelah muat ulang tetap terkunci. Klik lagi → lepas kunci.'],
 ['Tema gelap','Klik ikon bulan/matahari di kanan atas. Muat ulang.','Seluruh aplikasi berganti gelap (dan kembali terang bila diklik lagi). Setelah muat ulang pilihan tetap. Bawaan akun baru: terang.'],
 ['Pilihan per akun','Di akun admin: tema gelap + menu dikunci. Buka jendela Incognito, login MASTER. Lalu di Incognito login lagi sebagai admin.','MASTER memakai pilihannya sendiri (bawaan: terang, tidak dikunci). Admin di Incognito (browser lain) langsung gelap + terkunci setelah login: pilihan ikut akun, bukan browser.'],
 ['Beranda','Pindah ke Kontrak lalu kembali ke Beranda (angka kartu atas). Lihat tulisan di bawah salam. Arahkan kursor ke batang tahap; klik satu batang.','5 kartu angka atas; saat Beranda dibuka angkanya <b>naik dari 0</b> (±1 detik; v5.0.4). Di bawah salam hanya tanggal (tanpa "ringkasan tim …"). Batang per tahap (tahap penutup warna lain; angka kuning kecil di atas batang = BAST lewat batas). Kotak angka <b>hanya muncul saat kursor di atas batang</b> dan tidak menutupi judul kartu (v5.0.2). Klik batang → daftar Kontrak tahap itu. Donut umur kontrak OPEN (0–7, 8–14, 15–30, lebih 30 hari; hanya tampilan, tidak bisa diklik); jumlahnya = kontrak OPEN.'],
 ['Beranda: tim &amp; kualitas','Lihat tabel Tim per PIC, kartu Kualitas data, kartu Update SI. Klik satu baris kualitas data.','Angka sama dengan Beranda versi lama (bandingkan dengan ingatan / laporan). Klik → Kontrak/Perlu Perhatian tersaring.'],
 ['Kontrak: tab &amp; filter','Kontrak → klik tab status (OPEN, CLOSE …). Klik <b>Filter</b>, pilih satu PIC + satu UIC. Hapus satu chip filter; lalu <b>Reset filter</b>.','Angka di tab benar. Panel Filter terbuka di bawah tombol; tombol Filter menampilkan jumlah filter aktif. Chip filter aktif muncul di atas tabel dengan ✕. Esc / klik di luar menutup panel.'],
 ['Kontrak: 40 per halaman','Kosongkan filter. Lihat bawah tabel. Klik halaman 2, lalu ketik nomor halaman di kotak <b>ke</b>.','Tulisan "1–40 dari N kontrak". Tombol halaman berfungsi; tabel naik ke atas. Pencarian / ganti filter kembali ke halaman 1. Centang semua hanya mencentang halaman yang tampil.'],
 ['Detail kontrak','Klik satu kontrak. Ubah tahap, simpan Update detil, tutup.','Panel detail kanan (sudut membulat). Semua fungsi lama tetap jalan (tahap, kendala, BAST, SO/MI, riwayat). Tidak ada perubahan perilaku.'],
 ['Halaman lain','Buka satu per satu: Perlu Perhatian, Antrian, Laporan (buat laporan tahunan), Google Sheet, Pengaturan, Users, Sistem, lonceng notif, Ctrl+K.','Semua tampil dengan gaya baru, tanda memuat berupa <b>logo kecil bergelombang</b> (bukan lingkaran berputar; v5.0.2), kartu <b>Sinkron otomatis</b> di Google Sheet rapi: judul + saklar + tombol Jalankan sekarang, 3 kotak status, 3 kolom sama lebar, sama saat menu kiri terbuka/tertutup (v5.0.4), tidak ada kotak/teks yang terpotong atau bertumpuk. Ikon notif berupa gambar garis (bukan kotak kosong). Fungsi sama seperti v4.9.1.'],
 ['HP','Buka di HP: login, Beranda, Kontrak, buka satu kontrak, Laporan. Tekan <b>Lainnya</b> di menu bawah.','Menu bawah mengambang (Beranda, Kontrak, Perhatian, Laporan, Lainnya). Kontrak tampil sebagai <b>kartu</b>, bisa diklik. Tidak ada geser ke samping di halaman. Lainnya → lembar menu (menu lain, tema, keluar).'],
 ['Login di HP (kucing mengintip)','Di HP, buka Web app URL (belum login). Lihat dulu tanpa menyentuh apa pun. Sentuh kotak <b>Username</b>, ketik pelan. Sentuh kotak <b>Password</b>, ketik. Tekan ikon mata, lalu tekan lagi. Tutup keyboard (tombol kembali / sentuh area kosong), sentuh kotak lagi. Coba password salah (tekan Masuk). Lalu password benar.','Belum disentuh: 4 kucing berbulu <b>berdiri biasa</b>, keyboard tidak naik sendiri. Keyboard naik: kucing <b>turun ke balik garis atas form</b> lalu bergantian mengintip: naik, miring dari pinggir, menunduk, melihat-lihat; kucing di tepi <b>tidak terpotong</b> layar; logo kecil + nama aplikasi di atas kotak Username; kotak isian tetap terlihat. Ketik username: kucing melihat ke tulisan. Password: kucing <b>diam, mata tertutup</b> (keempatnya terlihat). Ikon mata: navy &amp; teal membuka mata, keyboard tetap terbuka. Keyboard ditutup: kucing berdiri lagi. Password salah: pesan merah, kucing berdiri, <b>cemberut + geleng</b>. Berhasil: kucing <b>loncat</b>, lalu layar logo (v5.3.0). <b>Catat: bulu muncul berapa lama setelah halaman tampil (perkiraan), dan bila gerakan terasa patah-patah, tulis apa adanya + merek/tipe HP.</b>'],
 ['Perangkat lain','Buka di perangkat/browser lain (mis. PC kantor, Edge/Firefox, HP lain).','Huruf sama (Poppins), panah ← → ↑ ↓, centang ✓ dan ≤ tampil (bukan kotak kosong). Tampilan sama dengan laptop utama.'],
 ['VIEWER / MASTER','Login MASTER (dan VIEWER bila ada).','Menu sesuai izin seperti dulu (tanpa Sistem/Users untuk MASTER). Tombol tema &amp; kunci ada untuk semua.'],
 ['Cetak','Laporan → Cetak / PDF.','Tanpa menu kiri/atas/bawah, latar putih (juga bila tema gelap aktif).'],
 ['Kecepatan','Bandingkan rasa kecepatan buka aplikasi &amp; pindah halaman dengan v4.9.1.','Tidak terasa lebih lambat. Tulis catatan bila terasa lambat (Code.gs kini ±1,1 MB karena huruf tertanam; belum diukur di akun FF).'],
 ['Perbaikan review (v5.2.1)','Laptop. (1) Dashboard: lihat kartu <b>Umur di tahap</b>. (2) Klik kotak <b>Cari</b> lalu langsung ketik nomor kontrak. (3) Buka lonceng notifikasi, tekan <b>Esc</b>. (4) Bandingkan angka <b>Perlu Perhatian</b> di menu kiri dengan tulisan "… hal perlu ditindaklanjuti" di halamannya. (5) Buka satu kontrak → tab <b>Sheet unit</b>. (6) Cari BAST yang lewat batas tahap (mis. 18 hari, batas 14). (7) Kontrak: arahkan kursor ke tab <b>OPEN</b>. (8) Dashboard: kartu <b>Status sinkron</b>.','(1) Tengah donut bertulis <b>kontrak ber-BAST</b>; ada baris abu "Tanpa BAST berjalan N". (2) Huruf pertama ikut masuk. (3) Panel notifikasi tertutup. (4) Angkanya sama. (5) Judul "Posisi di sheet unit" &amp; "Riwayat tulis…" rapi, kotak kuning berisi tulisan, tidak ada geser ke samping. (6) Angka hari berwarna <b>merah</b> (dulu kuning), di detail dan di tabel Kontrak. (7) Bila ada kontrak yang sebagian BAST-nya sudah selesai, muncul keterangan: dihitung di OPEN dan CLOSE, sekali di Semua. (8) Di bawah Cek/Update bisa muncul "Dilihat jj:mm · tak berubah" (sinkron otomatis jalan tapi sheet tidak berubah).'],
 ['Kucing berbulu (v5.3.0)','Laptop, halaman login. (1) Muat ulang halaman, lihat sebelah kiri. (2) Diamkan kursor ±5 detik. (3) Gerakkan kursor pelan ke kiri lalu ke kanan. (4) Klik kotak password, ketik. (5) Tekan ikon mata, lalu tekan lagi. (6) Setelah login, ganti ke mode gelap, lalu Keluar: halaman login ikut gelap. (7) Password salah, lalu password benar.','(1) Kucing muncul pelan (bukan kotak kosong/kedip), bulunya halus, telinga kecil membulat. (2) Kucing tetap hidup: bernapas, berkedip, sesekali melirik sendiri. (3) Mata &amp; badan mengikuti kursor dengan halus, tidak patah-patah. (4) Keempatnya tutup mata. (5) Navy &amp; teal buka mata (mengintip), oranye &amp; kuning tetap tutup; tekan lagi: semua tutup lagi. (6) Kucing navy tetap terlihat jelas di latar gelap. (7) Salah: cemberut + geleng. Benar: ancang-ancang, loncat, lalu layar logo.'],
];
"""
s = s[:i] + langkah + s[j:]
rep("var KEY='skm-uji-f5';", "var KEY='skm-uji-ui5';")
i = s.index("sec('secF5'"); j = s.index('\n', i)
s = s[:i] + "sec('secUI5','H','Uji v5: tampilan baru (login kucing, layar logo, menu pil + kunci, tema per akun, Beranda, Kontrak 40 per halaman, HP, login HP v5.2.0, perbaikan review v5.2.1, kucing berbulu v5.3.0)','Pakai data sungguhan. Tidak ada langkah yang mengubah data kecuali H14 (ubah tahap biasa).',F4);" + s[j:]
rep("document.getElementById('secF5')", "document.getElementById('secUI5')")
rep("[['G',F4]].forEach(", "[['H',F4]].forEach(")
rep("[['G','F5',F4]].forEach(", "[['H','UI5',F4]].forEach(", 2)
rep("Laporan uji SKM F5 v4.9.1", "Laporan uji SKM v" + VERSI, 2)
rep("x[0]+(i+1)+' '+s[0]+': '", "x[0]+(i+1)+' '+s[0].replace(/&amp;/g,'&')+': '", 2)  # judul langkah tanpa &amp; di teks laporan
open(R + 'install/uji-ui5.html', 'w', encoding='utf-8').write(s)
print('ok')
