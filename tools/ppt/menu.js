// Layar menu untuk PPT: u = akun, f = cara membuka, n = nomor penunjuk [selektor, judul, penjelasan].
const { hal, buka } = require('./kasus'), tab = s => async p => { await p.click(s); };
const lalu = (...f) => async p => { for (const x of f) { await x(p); await p.waitForTimeout(700); } };
const gulir = s => p => p.evaluate(s => { const e = [...document.querySelectorAll('#content .card, #sheet-root .card')].find(e => e.textContent.includes(s)); if (e) e.scrollIntoView({ block: 'start' }); }, s);
module.exports = [
{ id: 'login', u: 'edo', masuk: 'kucing', n: [] }, { id: 'login2', u: 'edo', masuk: 'tongkat', n: [] },
{ id: 'kerangka', u: 'edo', f: hal('beranda'), n: [['#side, nav.side, .side, nav', 'Menu utama', 'Titik merah = ada yang perlu dilihat.'], ['text=Cari kontrak, perintah', 'Cari cepat', 'Klik, atau tekan Ctrl + K dari halaman mana pun.'], ['text=/Data terbaru/', 'Data terbaru', 'Tanda data di layar sudah segar.'], ['#bellBtn', 'Lonceng', 'Notifikasi untuk Anda.'], ['header button[aria-label*="gelap" i], button[aria-label*="tema" i], #temaBtn, #themeBtn', 'Mode gelap', 'Pilihan tersimpan per akun.'], ['text=/MASTER · Edo/', 'Akun', 'Ganti password dan keluar.']] },
{ id: 'beranda', u: 'edo', f: hal('beranda'), n: [['text=Milik saya', 'Tim SI atau Milik saya', 'Lihat kontrak semua orang, atau hanya milik Anda.'], ['.kpis', 'Angka utama', 'Klik kartunya untuk membuka daftar kontraknya.'], ['text=Kontrak OPEN per tahap', 'Per tahap', 'Kontrak menumpuk di tahap mana.'], ['text=/^Umur di tahap/', 'Umur di tahap', 'Hijau aman, kuning mendekati batas, merah lewat batas.']] },
{ id: 'beranda2', u: 'admin', f: lalu(hal('beranda'), p => p.evaluate(() => { const s = [...document.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 200 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)); (s || document.scrollingElement).scrollTop = 9e4; })), n: [] },
{ id: 'kontrak', u: 'edo', f: hal('kontrak'), n: [['[data-kst=OPEN]', 'OPEN, CLOSE, Semua, Diarsipkan', 'Pilih kelompok kontrak.'], ['#kq', 'Cari', 'Nomor, SO/MI, atau nama pelanggan.'], ['#kfBtn', 'Filter', 'Tahap, kendala, PIC, UIC, segment.'], ['#addK', 'Tambah kontrak', 'Daftarkan satu kontrak.'], ['[data-kq=lewat]', 'Saringan cepat', 'Lewat batas umur, ada kendala, dan lainnya.'], ['[data-ksort=hari]', 'Urutkan', 'Klik judul kolom. Yang paling lama ada di atas.']] },
{ id: 'detail', u: 'edo', f: buka('0106'), n: [['#dpic', 'PIC', 'Penanggung jawab kontrak.'], ['[data-dtab=detail]', 'Tiga tab', 'Detail, Sheet unit, dan Riwayat.'], ['[data-t=DRAFTING]', 'Tahap', 'Klik lingkaran untuk memindahkan tahap.'], ['#addBast', 'BAST parsial', 'Tambah dokumen bila selesai bertahap.'], ['.push', 'Tampil di sheet unit', 'Kalimat yang akan ditulis SKM ke sheet.'], ['[data-tutup]', 'Kendala aktif', 'Klik Selesai kalau sudah beres.']] },
{ id: 'detail2', u: 'edo', f: lalu(buka('0101'), gulir('Update detil')), n: [['#dkend', 'Kendala', 'Pilih jenisnya. Tidak ada? Biarkan.'], ['#duic', 'UIC', 'Unit yang sedang memegang pekerjaan.'], ['#dupd', 'Update detil', 'Perkembangan terakhir. Tersimpan otomatis.'], ['text=Kelengkapan data', 'Kelengkapan data', 'Berapa isian wajib yang sudah terisi.']] },
{ id: 'dsheet', u: 'edo', f: lalu(buka('0103'), tab('[data-dtab=sheet]')), n: [] },
{ id: 'driwayat', u: 'edo', f: lalu(buka('0110'), tab('[data-dtab=riwayat]')), n: [] },
{ id: 'perhatian', u: 'edo', f: hal('perhatian'), n: [['[data-pmine=true]', 'Semua atau Milik saya', 'MASTER mulai dari Milik saya.'], ['[data-tog=aging]', 'Kelompok masalah', 'Lewat batas umur, kendala lama, data kurang.'], ['.attn', 'Satu baris, satu kontrak', 'Klik untuk membuka dan membereskan.'], ['text=Beres:', 'Beres', 'Yang sudah aman. Baris hilang sendiri saat beres.']] },
{ id: 'antrian', u: 'edo', f: hal('antrian'), n: [['[data-ansama]', 'Nomor mirip', 'Samakan bila kontraknya sama, Beda bila lain.'], ['text=Menunggu diproses', 'Menunggu diproses', 'Nomor FF di sheet unit yang belum ada di SKM.'], ['[data-andaf]', 'Daftarkan', 'Jadikan kontrak baru di SKM.'], ['[data-anl]', 'Pilihan lain', 'Kontrak lama ganti nomor, atau Abaikan.']] },
{ id: 'laporan', u: 'edo', f: hal('laporan'), n: [['[data-lpj=TAHUN]', 'Periode', 'Tahunan, triwulan, bulanan, atau pilih bulan.'], ['#lpF', 'Filter', 'Saring laporan.'], ['#lpCetak', 'Cetak / PDF', 'Untuk rapat dan arsip.'], ['#lpUnduh', 'Unduh xlsx', 'Untuk diolah lagi di Excel.'], ['text=Kontrak terdaftar', 'Angka utama', 'Masuk, BAST Done, CLOSE, nilai, keluar dari FF.']] },
{ id: 'export', u: 'edo', f: lalu(hal('kontrak'), tab('#kExport')), n: [] },
{ id: 'akun', u: 'edo', f: lalu(hal('beranda'), p => p.click('text=/MASTER · Edo/')), n: [] },
{ id: 'password', u: 'edo', f: hal('ganti'), n: [] },
{ id: 'tur', u: 'edo', f: p => p.click('#turBtn'), n: [] },
{ id: 'gelap', u: 'edo', f: lalu(hal('beranda'), p => p.click('header button[aria-label*="gelap" i], button[aria-label*="tema" i], #temaBtn, #themeBtn')), n: [] },
{ id: 'upload', u: 'admin', f: hal('upload'), n: [['#upTpl', 'Unduh template', '14 kolom. Satu baris, satu kontrak.'], ['#upDrop', 'Unggah file', 'Paling banyak 1.000 kontrak sekali unggah.'], ['[data-go2=import]', 'Import sheet FF lama', 'Hanya untuk memindahkan data format lama.']] },
{ id: 'import', u: 'admin', f: hal('import'), n: [] },
{ id: 'gsheet', u: 'admin', f: hal('gsheet'), n: [['text=Sinkron otomatis', 'Sinkron otomatis', 'Memeriksa tiap 15 menit pada jam aktif.'], ['#otoJam', 'Jam aktif', 'Bawaan 07.00 sampai 20.00.'], ['#otoJalan', 'Jalankan sekarang', 'Tidak menunggu putaran berikutnya.'], ['#gsAdd', 'Tambah target', 'Sambungkan sheet unit baru.']] },
{ id: 'gsheet2', u: 'admin', f: lalu(hal('gsheet'), p => p.evaluate(() => document.querySelector('#gsCekSemua').scrollIntoView({ block: 'start' }))), n: [['[data-gfilter=T01]', 'Kolom filter FF', 'Hanya baris berisi FF yang diproses.'], ['[data-gmode=T01]', 'Otomatis', 'Update, Cek saja, atau Mati per sheet.'], ['[data-galarm=T01]', 'Alarm', 'Ada isi sheet yang diubah di luar SKM.'], ['[data-gcek=T01]', 'Cek', 'Membandingkan saja, tidak menulis.'], ['[data-gupd=T01]', 'Update', 'Menulis kolom milik FF ke sheet.']] },
{ id: 'wizard', u: 'admin', f: lalu(hal('gsheet'), tab('#gsAdd')), n: [] },
{ id: 'aturan1', u: 'admin', f: hal('pengaturan'), n: [] }, { id: 'aturan2', u: 'admin', f: lalu(hal('pengaturan'), tab('[data-stab=kendala]')), n: [] },
{ id: 'aturan3', u: 'admin', f: lalu(hal('pengaturan'), tab('[data-stab=ref]')), n: [] }, { id: 'aturan4', u: 'admin', f: lalu(hal('pengaturan'), tab('[data-stab=config]')), n: [] },
{ id: 'pengguna', u: 'admin', f: hal('users'), n: [['#addUser', 'Tambah user', 'Password sementara dibuat otomatis.'], ['[data-uf=STAFF]', 'Saringan', 'Per peran, terkunci, atau nonaktif.'], ['text="Alias PIC"', 'Alias PIC', 'Nama yang muncul sebagai PIC kontrak.'], ['[data-kebab=bayu]', 'Titik tiga', 'Ubah peran, reset password, nonaktifkan.']] },
{ id: 'peran', u: 'admin', f: hal('role'), n: [] },
{ id: 'sistem1', u: 'admin', f: lalu(hal('sistem'), tab('#health')), n: [] }, { id: 'sistem2', u: 'admin', f: lalu(hal('sistem'), tab('[data-systab=backup]')), n: [] },
{ id: 'sistem3', u: 'admin', f: lalu(hal('sistem'), tab('[data-systab=arsip]')), n: [] }, { id: 'sistem4', u: 'admin', f: lalu(hal('sistem'), tab('[data-systab=db]')), n: [] },
{ id: 'log', u: 'admin', f: hal('log'), n: [] },
{ id: 'hp1', u: 'edo', hp: 1, f: hal('beranda'), n: [] }, { id: 'hp2', u: 'edo', hp: 1, f: hal('kontrak'), n: [] }, { id: 'hp3', u: 'edo', hp: 1, f: buka('0113'), n: [] }, { id: 'hp4', u: 'edo', hp: 1, f: hal('perhatian'), n: [] },
];
if (require.main === module) (async () => {
  const hanya = (process.argv[3] || '').split(',').filter(Boolean); if (hanya.length) module.exports = module.exports.filter(m => hanya.includes(m.id));
  const R = require('./rekam'), OUT = process.argv[2]; R.fs.mkdirSync(OUT, { recursive: true });
  const br = await R.chromium.launch(), grup = {}; module.exports.forEach(m => (grup[m.u + (m.hp || '') + (m.masuk || '')] = grup[m.u + (m.hp || '') + (m.masuk || '')] || []).push(m));
  // tiap 5 layar satu halaman baru, dikerjakan berdampingan
  const paket = [].concat(...Object.values(grup).map(a => { const o = []; for (let i = 0; i < a.length; i += 5) o.push(a.slice(i, i + 5)); return o; }));
  const kerja = async () => { for (let a; (a = paket.shift());) { const x = R.seed(), m0 = a[0], vp = m0.hp ? { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : undefined;
    const p = m0.masuk ? await R.halaman(br, x.g, m0.masuk) : await R.masuk(br, x.g, m0.u, 'kucing', vp); p.setDefaultTimeout(5000);
    for (const m of a) { try { if (m.masuk) { await p.waitForTimeout(3000); if (m.masuk === 'tongkat') { await p.click('#wand', { force: true }).catch(() => {}); await p.waitForTimeout(3500); } }
      else { await p.keyboard.press('Escape'); await p.evaluate(() => { document.querySelectorAll('.scrim, .menu').forEach(e => e.remove()); try { closeDrawer(true); } catch (e) {} }); await p.waitForTimeout(350); await m.f(p); await p.waitForTimeout(1300); }
      await R.potret(p, `${OUT}/${m.id}.jpg`); const n = [];
      for (const [s, j, k] of m.n) { const b = await p.locator(s).first().boundingBox({ timeout: 1200 }).catch(() => null); if (!b) console.log('?', m.id, s); n.push({ j, k, b }); }
      R.fs.writeFileSync(`${OUT}/${m.id}.json`, JSON.stringify(n)); } catch (e) { console.log('!!', m.id, e.message.slice(0, 160)); } }
    await p.context().close(); } };
  await Promise.all([1, 2, 3, 4].map(kerja)); await br.close();
})();
