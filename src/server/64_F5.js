/**
 * F5 · Export xlsx (kontrak, laporan, Log), Laporan pengurusan kontrak, Backup harian/manual/sebelum upload + pulihkan.
 * Excel dibuat lewat Google Sheet sementara lalu diekspor (xlsxDari_, D18). Backup = salinan file SKM_DB di folder Drive si_SKM › Backup.
 * Pemicu harian "tugasHarian" (±02.00 WIB): backup harian, backup file log/arsip tahun lalu, laporan tahunan otomatis (Januari).
 */
var SIMPAN_UPLOAD_ = 5;   // v5.21.0: salinan "Sebelum upload" dihitung terpisah dari BACKUP_SIMPAN

// ---------------------------------------------------------------- xlsx: tulis tab
/** Tulis tab {nama, aoa, lebar, angka:[indeks kolom ber-format ribuan]} ke file sementara. */
function tulisTabXlsx_(f, tabs) {
  tabs.forEach(function (tb, i) {
    var sh = i === 0 ? f.getSheets()[0] : f.insertSheet(String(tb.nama).slice(0, 90));
    if (i === 0) sh.setName(String(tb.nama).slice(0, 90));
    var aoa = tb.aoa || [], w = aoa.reduce(function (a, r) { return Math.max(a, r.length); }, 1);
    if (!aoa.length) return;
    var vals = aoa.map(function (r) { var x = r.map(function (v) { return v === null || v === undefined ? '' : typeof v === 'number' ? v : String(v); }); while (x.length < w) x.push(''); return x; });
    sh.getRange(1, 1, vals.length, w).setNumberFormat('@');
    (tb.angka || []).forEach(function (c) { if (vals.length > 1) sh.getRange(2, c + 1, vals.length - 1, 1).setNumberFormat('#,##0'); });
    sh.getRange(1, 1, vals.length, w).setValues(vals);
    var hr = tb.judulBaris || 1;
    sh.getRange(hr, 1, 1, w).setFontWeight('bold');
    try { sh.setFrozenRows(hr); } catch (e) { /* sheet kecil */ }
    if (tb.filter !== false && vals.length > hr) { try { sh.getRange(hr, 1, vals.length - hr + 1, w).createFilter(); } catch (e) { /* abaikan */ } }
    (tb.lebar || []).forEach(function (px, c) { try { sh.setColumnWidth(c + 1, Math.round(px * 7.5)); } catch (e) { /* abaikan */ } });
  });
}
function stamp_() { return Utilities.formatDate(new Date(), APP.TZ, 'yyyy-MM-dd_HHmm'); }

// ---------------------------------------------------------------- data semua kontrak (aktif + arsip tahunan)
/** Baris Kontrak/BAST/RiwayatTahap/Kendala/OrderInternal aktif + file arsip tahun ≥ tahunMin (null = tanpa arsip). */
function dataSemua_(tahunMin, tabs) {
  tabs = tabs || ['Kontrak', 'BAST', 'RiwayatTahap', 'Kendala'];
  var out = { lokasi: {}, arsipDibaca: [] };
  tabs.forEach(function (tab) { out[tab] = Repo.semua(tab).map(bersih_); });
  out.Kontrak.forEach(function (k) { out.lokasi[k.KontrakID] = 'AKTIF'; });
  if (tahunMin !== null && tahunMin !== undefined) {
    Repo.tahunFile('ARSIP').filter(function (th) { return Number(th) >= Number(tahunMin); }).forEach(function (th) {
      out.arsipDibaca.push(th);
      tabs.forEach(function (tab) {
        if (tab === 'KontrakAlias') return;   // alias selalu di SKM_DB
        Repo.arsipSemua(th, tab).forEach(function (r) {
          if (tab === 'Kontrak') { if (out.lokasi[r.KontrakID]) return; out.lokasi[r.KontrakID] = 'ARSIP_' + th; }
          out[tab].push(r);
        });
      });
    });
  }
  return out;
}

// ---------------------------------------------------------------- export kontrak
var KOL_EXPORT_ = ['ID', 'No. Kontrak', 'Customer', 'End Customer', 'Customer baku', 'End customer baku', 'Jenis Customer',   // v5.9.0: Jenis Dok dihapus, nama baku ditambah
  'Judul', 'Segment', 'Populasi', 'Tahun Project',
  'Nilai Kontrak', 'Jumlah Lokasi', 'Sisa Lokasi', 'Tahap', 'Status', 'PIC', 'UIC', 'Kendala', 'Update detil', 'UPDATE SI',
  'Tgl masuk', 'Tgl BAST Done', 'Tgl Sertim AR', 'Penerima AR', 'Diarsipkan', 'Jenis arsip', 'Alasan arsip', 'Lokasi data', 'SO/MI',
  // v5.10.0: kontrak terkait. SUM kolom "Nilai dihitung" = nilai di Laporan (BAKD sekali di nomor BAKD; BAST Eksepsi di kontrak pertama).
  'BAKD / Eksepsi', 'Dihitung', 'Nilai dihitung', 'Nomor sebelum adendum', 'Preceding'];

function aoaExport_(d, ids, pilih, ref) {
  var per = {}, set = ids ? {} : null;
  if (ids) ids.forEach(function (id) { set[id] = 1; });
  var kon = d.Kontrak.filter(function (k) { return !set || set[k.KontrakID]; }).sort(function (a, b) { return a.KontrakID < b.KontrakID ? -1 : 1; });
  kon.forEach(function (k) { per[k.KontrakID] = { bast: [], riw: [], kend: [], order: [] }; });
  var tab = function (nama, key) { (d[nama] || []).forEach(function (r) { var x = per[r.KontrakID]; if (x && !KD.bool(r.Dihapus)) x[key].push(r); }); };
  tab('BAST', 'bast'); tab('RiwayatTahap', 'riw'); tab('Kendala', 'kend'); tab('OrderInternal', 'order');
  var labelT = function (kode) { return (ref.T[kode] || {}).Label || kode; }, labelK = function (kode) { return (ref.KD[kode] || {}).Label || kode; };
  var tg = function (x) { return x ? KD.tglTampil(LAP.tgl(x)) : ''; }, akhir = function (l, f) { return l.map(function (b) { return LAP.tgl(b[f]); }).filter(Boolean).sort().pop() || ''; };
  var rows = [KOL_EXPORT_];
  // v5.10.0: peran dihitung dari SEMUA kontrak (bukan hanya yang diexport) supaya kontrak pertama Eksepsi tetap sama
  var peran = KD.peranHitung(d.Kontrak), noK = {}, bastAll = {}, adAll = {};
  d.Kontrak.forEach(function (k) { noK[k.KontrakID] = k; });
  (d.BAST || []).forEach(function (r) { if (!KD.bool(r.Dihapus)) (bastAll[r.KontrakID] = bastAll[r.KontrakID] || []).push(r); });
  (d.KontrakAlias || []).forEach(function (a) { if (a.Sumber === 'ADENDUM') (adAll[a.KontrakID] = adAll[a.KontrakID] || []).push(a.NoAsli); });
  kon.forEach(function (k) {
    var x = per[k.KontrakID], ka = x.kend.filter(function (r) { return r.Status === 'AKTIF'; }).sort(function (a, b) { return a.Mulai < b.Mulai ? -1 : 1; })[0];
    var xb = KD.t(k.IndukID) ? bastAll[k.IndukID] || [] : x.bast, ik = noK[k.IndukID] || {}, pr = peran[k.KontrakID] || { dihitung: true, nilai: KD.num(k.NilaiKontrak, 0) };   // pengikut: tanggal BAST dari induk
    var pen = xb.filter(function (b) { return KD.t(b.PenerimaAR); }).sort(function (a, b) { return a.TglSertimAR < b.TglSertimAR ? 1 : -1; })[0];
    var lok = d.lokasi[k.KontrakID] || 'AKTIF';
    rows.push([k.KontrakID, k.NoKontrak, k.NamaPelanggan, k.EndCustomer, KD.namaBaku(k, 'pel', ref), KD.namaBaku(k, 'end', ref), KD.LABEL_JC[k.JenisCustomer] || k.JenisCustomer, k.JudulKontrak, k.Segment, k.Populasi, k.TahunProject,
      KD.num(k.NilaiKontrak, 0), k.JumlahLokasi === '' ? '' : KD.num(k.JumlahLokasi, 0), k.SisaLokasi, labelT(k.TahapKontrak), k.StatusKontrak, k.PIC, k.UIC,
      ka ? labelK(ka.Jenis) : '', k.UpdateDetil, KD.t(k.KendalaUmum) + (KD.t(k.KendalaDetil) ? '; ' + KD.t(k.KendalaDetil) : ''),
      KD.tglTampil(LAP.tglMasuk(k, x.bast, x.riw)), KD.tglTampil(akhir(xb, 'TglBastDone')), KD.tglTampil(akhir(xb, 'TglSertimAR')), pen ? pen.PenerimaAR : '',
      KD.bool(k.Arsip) ? 'Ya' : '', KD.bool(k.Arsip) ? KD.LABEL_ARSIP[KD.jenisArsip(k)] || KD.jenisArsip(k) : '', KD.bool(k.Arsip) ? k.AlasanArsip : '',
      lok === 'AKTIF' ? 'Aktif' : 'Arsip ' + lok.replace('ARSIP_', ''), x.order.map(KD.teksOrder).join(', '),
      KD.t(k.Grup) ? KD.LABEL_GRUP[k.Grup] + ' ' + k.KodeGrup + ' (nomor ' + (k.Grup === 'BAKD' ? 'BAKD' : 'kelompok') + ')' : k.Ikut === 'BAKD' || k.Ikut === 'EKSEPSI' ? KD.LABEL_GRUP[k.Ikut] + ' ' + k.KodeGrup : '',
      pr.dihitung ? 'Ya' : 'Tidak', pr.nilai, (adAll[k.KontrakID] || []).join(', '),
      k.Ikut === 'PRECEDING' ? 'ikut preceding ' + (ik.NoKontrak || k.IndukID) : k.SumberAwal === 'PRECEDING' ? 'kontrak preceding' : '']);
  });
  var tabs = [{ nama: 'Kontrak', aoa: rows, angka: [11, 32], lebar: [10, 34, 26, 26, 26, 26, 12, 34, 9, 9, 8, 16, 8, 8, 22, 8, 10, 11, 20, 30, 36, 11, 11, 11, 16, 8, 12, 30, 11, 26, 22, 9, 16, 30, 30] }];
  var nomor = {}; kon.forEach(function (k) { nomor[k.KontrakID] = k.NoKontrak; });
  if (pilih.BAST) {
    var b = [['BAST ID', 'ID', 'No. Kontrak', 'Urutan', 'Dok tagih', 'Tahap', 'Status', 'Siklus', 'Cakupan order', 'Cakupan lokasi', 'No. dokumen', 'Tgl masuk tahap', 'Tgl BAST Done', 'Tgl Sertim AR', 'Penerima AR', 'Keterangan']];
    kon.forEach(function (k) { per[k.KontrakID].bast.forEach(function (x) { b.push([x.BASTID, k.KontrakID, k.NoKontrak, x.Urutan, x.DokTagih, labelT(x.KodeTahap), x.Status, x.Siklus, x.CakupanOrder, x.CakupanLokasi, x.NoDokBAST, tg(x.TglTahapMulai), tg(x.TglBastDone), tg(x.TglSertimAR), x.PenerimaAR, x.Keterangan]); }); });
    tabs.push({ nama: 'BAST', aoa: b, lebar: [14, 10, 34, 7, 9, 24, 8, 7, 20, 10, 18, 12, 12, 12, 16, 30] });
  }
  if (pilih.SO) {
    var o = [['ID', 'No. Kontrak', 'Jenis', 'No. order', 'Jenis layanan', 'Jenis pekerjaan', 'Jumlah lokasi', 'Keterangan']];
    kon.forEach(function (k) { per[k.KontrakID].order.forEach(function (x) { o.push([k.KontrakID, k.NoKontrak, x.JenisOrder, x.NoOrder, x.JenisLayanan, x.JenisPekerjaan, x.JumlahLokasi, x.Keterangan]); }); });
    tabs.push({ nama: 'SO-MI', aoa: o, lebar: [10, 34, 6, 24, 18, 18, 10, 30] });
  }
  if (pilih.Kendala) {
    var n = [['Kendala ID', 'ID', 'No. Kontrak', 'Kendala', 'Keterangan', 'Status', 'Mulai', 'Oleh', 'Selesai', 'Diselesaikan oleh', 'Lama (hari)', 'Catatan selesai']];
    kon.forEach(function (k) { per[k.KontrakID].kend.forEach(function (x) {
      var m = LAP.tgl(x.Mulai), z = LAP.tgl(x.Selesai), lama = m && z ? Math.round((Date.parse(z) - Date.parse(m)) / 864e5) : '';
      n.push([x.KendalaID, k.KontrakID, k.NoKontrak, labelK(x.Jenis), x.Keterangan, x.Status, tg(x.Mulai), x.DibuatOleh, tg(x.Selesai), x.DiselesaikanOleh, lama, x.CatatanSelesai]); }); });
    tabs.push({ nama: 'Kendala', aoa: n, lebar: [12, 10, 34, 22, 36, 9, 11, 12, 11, 14, 10, 30] });
  }
  if (pilih.Riwayat) {
    var r = [['ID', 'No. Kontrak', 'BAST ID', 'Siklus', 'Tahap', 'Masuk', 'Oleh', 'Keterangan']];
    kon.forEach(function (k) { per[k.KontrakID].riw.slice().sort(function (a, c) { return a.Masuk < c.Masuk ? -1 : 1; }).forEach(function (x) { r.push([k.KontrakID, k.NoKontrak, x.BASTID, x.Siklus, labelT(x.KodeTahap), x.Masuk, x.Oleh, x.Keterangan]); }); });
    tabs.push({ nama: 'Riwayat tahap', aoa: r, lebar: [10, 34, 14, 7, 24, 18, 12, 36] });
  }
  return { tabs: tabs, n: kon.length };
}

AKSI['export.kontrak'] = { izin: 'export', fn: function (ctx) {
  var p = ctx.payload || {}, cak = ['filter', 'aktif', 'semua'].indexOf(p.cakupan) >= 0 ? p.cakupan : 'filter';
  var ids = cak === 'filter' ? (p.ids || []).map(String) : null;
  wajib_(cak !== 'filter' || ids.length, 'Tidak ada kontrak di hasil filter.');
  wajib_(!ids || ids.length <= 20000, 'Terlalu banyak kontrak.');
  var pilih = { BAST: !!(p.tabs || {}).BAST, SO: !!(p.tabs || {}).SO, Kendala: !!(p.tabs || {}).Kendala, Riwayat: !!(p.tabs || {}).Riwayat };
  var perlu = ['Kontrak', 'BAST', 'RiwayatTahap', 'Kendala', 'OrderInternal', 'KontrakAlias'];
  var butuhArsip = cak === 'semua' || (ids && ids.some(function (id) { var ix = Repo.besarBaca('Indeks', id); return ix && ix.Lokasi && ix.Lokasi !== 'AKTIF'; }));
  var d = dataSemua_(butuhArsip ? 0 : null, perlu), ref = KD.siapkanRef(refRaw_());
  if (cak === 'aktif') d.Kontrak = d.Kontrak.filter(function (k) { return d.lokasi[k.KontrakID] === 'AKTIF'; });
  d.Kontrak = d.Kontrak.filter(function (k) { return !tersembunyi_(ctx, k); });   // v4.9.1: hanya kontrak yang terlihat
  var x = aoaExport_(d, ids, pilih, ref), nama = 'SKM_Kontrak_' + stamp_() + '.xlsx';
  var b64 = xlsxDari_('export', function (f) { tulisTabXlsx_(f, x.tabs); });
  catat_(ctx, 'EXPORT', 'Kontrak', nama, x.n + ' kontrak · ' + ({ filter: 'hasil filter', aktif: 'semua aktif', semua: 'termasuk arsip' })[cak] + ' · tab ' + x.tabs.map(function (t) { return t.nama; }).join(', '));
  return { nama: nama, base64: b64, n: x.n };
} };

// ---------------------------------------------------------------- laporan
function laporanHitung_(p, hariIni) {
  var per = LAP.periode(p.periode || {}, hariIni), f = p.filter || {};
  var filter = { pic: KD.t(f.pic), segment: KD.t(f.segment), populasi: KD.t(f.populasi), customer: KD.t(f.customer) };
  var key = 'lap:' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify([Repo.idDb(), per, filter, Repo.dataSeq(), Repo.seq(), hariIni, 'v510']))).slice(0, 40);
  var c = Repo.cacheGet(key); if (c) { c.dariCache = true; return c; }
  var mulai = Date.now(), d = dataSemua_(Number(per.dari.slice(0, 4))), ref = KD.siapkanRef(refRaw_());
  var L = LAP.hitung(d, ref, { per: per, filter: filter, dibuat: Repo.sekarang() });
  L.arsipDibaca = d.arsipDibaca; L.ms = Date.now() - mulai;
  try { Repo.cachePut(key, L, 21600); } catch (e) { /* hasil besar: tidak di-cache */ }
  return L;
}
AKSI['laporan.buat'] = { izin: 'export', fn: function (ctx) {
  var L = laporanHitung_(ctx.payload || {}, hariIni_());
  if (!L.dariCache) catat_(ctx, 'LAPORAN', 'Laporan', L.kode, L.judul + ' · ' + L.ringkas.totalKontrak + ' kontrak · ' + Math.round(L.ms / 100) / 10 + ' dtk');
  return L;
} };
AKSI['laporan.unduh'] = { izin: 'export', fn: function (ctx) {
  var L = laporanHitung_(ctx.payload || {}, hariIni_()), nama = 'SKM_Laporan_' + L.kode + '.xlsx';
  var b64 = xlsxDari_('laporan', function (f) { tulisTabXlsx_(f, tabLaporan_(L)); });
  catat_(ctx, 'EXPORT', 'Laporan', nama, L.judul);
  return { nama: nama, base64: b64 };
} };
/** Tab xlsx laporan + format angka (kolom rupiah). */
function tabLaporan_(L) {
  return LAP.tabXlsx(L).map(function (t) {
    var h = (t.aoa[0] || []), angka = [];
    h.forEach(function (x, i) { if (/\(Rp\)/.test(String(x))) angka.push(i); });
    if (t.nama === 'Ringkasan') { t.judulBaris = 6; t.filter = false; angka = [1]; }
    t.angka = angka; return t;
  });
}

// ---------------------------------------------------------------- export Log
AKSI['log.export'] = { izin: 'log.semua', fn: function (ctx) {
  var x = logSaring_(ctx), bulan = x.bulan || '30-hari', nama = 'SKM_Log_' + bulan + '.xlsx';
  wajib_(x.rows.length <= 60000, 'Terlalu banyak entri (' + x.rows.length + '). Saring per bulan / user / aksi dulu.');
  var aoa = [['Waktu', 'User', 'Aksi', 'Entitas', 'ID', 'Field', 'Nilai lama', 'Nilai baru', 'Catatan', 'Hasil']].concat(x.rows.map(function (l) {
    return [l.Timestamp, l.Username, l.Aksi, l.Entitas, l.EntitasID, l.Field, l.NilaiLama, l.NilaiBaru, l.Catatan, l.Hasil || 'BERHASIL']; }));
  var b64 = xlsxDari_('log', function (f) { tulisTabXlsx_(f, [{ nama: 'Log ' + bulan, aoa: aoa, lebar: [18, 12, 18, 12, 16, 16, 24, 24, 40, 10] }]); });
  catat_(ctx, 'EXPORT', 'Log', nama, x.rows.length + ' entri');
  return { nama: nama, base64: b64, n: x.rows.length };
} };

// ---------------------------------------------------------------- backup
function folderBackup_(kunci, nama, induk) {
  var id = Repo.meta(kunci);
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed || !f.isTrashed()) return f; } catch (e) { /* folder hilang: buat lagi */ } }
  var baru = (induk || Repo.folderSkm()).createFolder(nama);   // v5.6.0: di dalam folder si_SKM
  Repo.setMeta(kunci, baru.getId());
  return baru;
}
function daftarBackup_() { try { return JSON.parse(Repo.meta('BACKUP_DAFTAR') || '[]'); } catch (e) { return []; } }
function aturBackup_() {
  var j = Domain.num(Repo.config('BACKUP_JAM', '2'), 2);   // v5.21.0: setiap hari (dulu mingguan, BACKUP_HARI)
  return { jam: Math.max(0, Math.min(23, j)), simpan: Math.max(3, Math.min(30, Domain.num(Repo.config('BACKUP_SIMPAN', '14'), 14))), simpanUpload: SIMPAN_UPLOAD_ };
}
/** Pisahkan daftar (terbaru dulu) menjadi yang disimpan dan yang dibuang: "Sebelum upload" punya jatah sendiri. */
function batasiBackup_(daftar, simpan) {
  var n = 0, u = 0, x = { tetap: [], buang: [] };
  daftar.forEach(function (b) { (((b.jenis === 'SEBELUM_UPLOAD') ? ++u <= SIMPAN_UPLOAD_ : ++n <= simpan) ? x.tetap : x.buang).push(b); });
  return x;
}
var NAMA_BACKUP_ = { MANUAL: 'manual', OTOMATIS: 'otomatis', SEBELUM_UPLOAD: 'sebelum upload' };
/** v5.21.0 (skema 15) · backup mingguan → harian; jumlah salinan yang masih di bawah 14 dinaikkan. */
function migrasiF521_(catatan, oleh) {
  if (Repo.cari('Config', 'BACKUP_HARI')) { Repo.hapus('Config', 'BACKUP_HARI'); catatan.push('Backup otomatis: mingguan → setiap hari'); }
  var c = Repo.cari('Config', 'BACKUP_SIMPAN');
  if (c && Domain.num(c.Nilai, 0) < 14) { Repo.ubah('Config', 'BACKUP_SIMPAN', { Nilai: '14' }, oleh); catatan.push('Salinan backup disimpan: ' + c.Nilai + ' → 14'); }
}
/**
 * Salin SKM_DB ke folder si_SKM › Backup. jenis: OTOMATIS | MANUAL | SEBELUM_UPLOAD. Salinan melebihi batas → yang paling lama ke Sampah Drive.
 * Dipanggil di dalam Repo.kunci (tidak ada yang menulis saat disalin).
 */
function backupJalankan_(jenis, oleh) {
  var folder = folderBackup_('BACKUP_FOLDER', 'Backup'), w = Repo.sekarang();
  var nama = 'SKM_DB_' + stamp_() + ({ MANUAL: '_manual', SEBELUM_UPLOAD: '_sebelum_upload' }[jenis] || '');
  var file = DriveApp.getFileById(Repo.idDb()).makeCopy(nama, folder);
  var daftar = daftarBackup_();
  daftar.unshift({ id: file.getId(), nama: nama, waktu: w, jenis: jenis, oleh: oleh, kontrak: Repo.semua('Indeks').length });
  var bagi = batasiBackup_(daftar, aturBackup_().simpan), buang = bagi.buang;
  buang.forEach(function (b) { try { DriveApp.getFileById(b.id).setTrashed(true); } catch (e) { /* sudah hilang */ } });
  daftar = bagi.tetap;
  Repo.setMeta('BACKUP_DAFTAR', JSON.stringify(daftar));
  Repo.setMeta('BACKUP_TERAKHIR', JSON.stringify({ waktu: w, jenis: jenis, ok: true, nama: nama, oleh: oleh }));
  Repo.tulisLog({ user: oleh, aksi: 'BACKUP', entitas: 'Backup', id: nama, catatan: NAMA_BACKUP_[jenis] + (buang.length ? ' · ' + buang.length + ' salinan lama ke Sampah' : '') });
  Notif.selesai(function (r) { return r.Jenis === 'BACKUP_GAGAL'; }, 'OTOMATIS'); Notif.simpan();
  return daftar[0];
}
function backupGagal_(jenis, oleh, e) {
  var pesan = String(e && e.message || e);
  try {
    Repo.setMeta('BACKUP_TERAKHIR', JSON.stringify({ waktu: Repo.sekarang(), jenis: jenis, ok: false, pesan: pesan, oleh: oleh }));
    Repo.tulisLog({ user: oleh, aksi: 'BACKUP', entitas: 'Backup', id: '—', catatan: pesan, hasil: 'GAGAL' });
    Notif.kirim({ jenis: 'BACKUP_GAGAL', kunci: 'BACKUP_GAGAL', untuk: Notif.izin('user.kelola'), perbarui: true, judul: 'Backup database gagal',
      pesan: 'Backup ' + NAMA_BACKUP_[jenis] + ' gagal: ' + pesan + '. ' + (jenis === 'MANUAL' ? 'Coba lagi dari halaman Sistem.' : jenis === 'SEBELUM_UPLOAD' ? 'Upload dibatalkan, data tidak berubah.' : 'Dicoba lagi otomatis 1 jam lagi; bisa juga Backup sekarang di halaman Sistem.') });
    Notif.simpan();
  } catch (x) { console.error('Catat gagal backup: ' + x.message); }
  return pesan;
}
function pemicuHarian_() { return ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'tugasHarian'; }); }
/** Pasang/ganti pemicu harian pada jam BACKUP_JAM. ganti=true: hapus yang lama dulu (jam berubah). */
function pasangPemicuHarian_(ganti) {
  var ada = pemicuHarian_();
  if (ada.length && !ganti) return false;
  ada.forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('tugasHarian').timeBased().atHour(aturBackup_().jam).everyDays(1).create();
  return true;
}
/** Sudah ada backup otomatis yang berhasil hari ini? Dilihat dari daftar, karena backup terakhir bisa berjenis lain. */
function backupHariIni_() {
  var h = Utilities.formatDate(new Date(), APP.TZ, 'yyyy-MM-dd');
  return daftarBackup_().some(function (b) { return b.jenis === 'OTOMATIS' && String(b.waktu).slice(0, 10) === h; });
}
function infoBackup_() {
  var a = aturBackup_(), t = null; try { t = JSON.parse(Repo.meta('BACKUP_TERAKHIR') || 'null'); } catch (e) { t = null; }
  var pem = null; try { pem = pemicuHarian_().length > 0; } catch (e) { pem = null; }
  var folderUrl = ''; try { var id = Repo.meta('BACKUP_FOLDER'); if (id) folderUrl = 'https://drive.google.com/drive/folders/' + id; } catch (e) { folderUrl = ''; }
  var tahunan = []; try { tahunan = JSON.parse(Repo.meta('BACKUP_TAHUNAN') || '[]'); } catch (e) { tahunan = []; }
  // perkiraan berikutnya (WIB): hari ini bila jamnya belum lewat, selain itu besok
  var berikut = (new Date(Date.now() + 7 * 3600000).getUTCHours() > a.jam || backupHariIni_() ? 'Besok' : 'Hari ini') + ', sekitar pukul ' + ('0' + a.jam).slice(-2) + '.00';
  var pulih = null; try { pulih = JSON.parse(Repo.meta('BACKUP_PULIH') || 'null'); } catch (e) { pulih = null; }
  var laporan = Repo.semua('_Meta').filter(function (m) { return /^LAPORAN_TAHUNAN_\d{4}$/.test(m.Key); }).map(function (m) {
    var x = {}; try { x = JSON.parse(m.Nilai || '{}'); } catch (e) { x = {}; }
    return { tahun: m.Key.slice(-4), waktu: x.waktu || '', nama: x.nama || '', url: x.id ? 'https://docs.google.com/spreadsheets/d/' + x.id : '' };
  }).sort(function (x, y) { return x.tahun < y.tahun ? 1 : -1; });
  return { atur: a, terakhir: t, daftar: daftarBackup_(), pemicu: pem, folderUrl: folderUrl, tahunan: tahunan, berikutnya: berikut, pulih: pulih, laporanTahunan: laporan };
}

AKSI['backup.info'] = { izin: 'user.kelola', fn: function () { return infoBackup_(); } };
AKSI['backup.jalankan'] = { izin: 'user.kelola', ubah: true, fn: function (ctx) {
  try { var b = backupJalankan_('MANUAL', ctx.user.Username); return { backup: b, info: infoBackup_() }; }
  catch (e) { if (e.kode) throw e; var p = backupGagal_('MANUAL', ctx.user.Username, e); throw Repo.galat('BACKUP', 'Backup gagal: ' + p); }
} };
/** v5.21.0 · dipanggil browser sekali sebelum kiriman pertama Upload Excel / Import data lama. Gagal → upload tidak dimulai. */
AKSI['backup.sebelumUpload'] = { izin: 'kontrak.import', ubah: true, fn: function (ctx) {
  try { return { waktu: backupJalankan_('SEBELUM_UPLOAD', ctx.user.Username).waktu }; }
  catch (e) { throw Repo.galat('BACKUP', backupGagal_('SEBELUM_UPLOAD', ctx.user.Username, e)); }
} };
AKSI['backup.jadwal'] = { izin: 'user.kelola', ubah: true, fn: function (ctx) {
  var p = ctx.payload || {}, jam = String(p.jam), simpan = String(p.simpan), lama = aturBackup_(), ubah = [];
  wajib_(/^\d{1,2}$/.test(jam) && +jam >= 0 && +jam <= 23, 'Jam backup 0–23.');
  wajib_(/^\d{1,2}$/.test(simpan) && +simpan >= 3 && +simpan <= 30, 'Jumlah salinan 3–30.');
  [['BACKUP_JAM', String(+jam), String(lama.jam)], ['BACKUP_SIMPAN', String(+simpan), String(lama.simpan)]].forEach(function (x) {
    if (x[1] === x[2]) return;
    Repo.ubah('Config', x[0], { Nilai: x[1] }, ctx.user.Username); catat_(ctx, 'UBAH_CONFIG', 'Config', x[0], 'jadwal backup', '', 'Nilai', x[2], x[1]); ubah.push(x[0]);
  });
  if (ubah.indexOf('BACKUP_JAM') >= 0 || !pemicuHarian_().length) { try { pasangPemicuHarian_(true); } catch (e) { throw Repo.galat('IZIN_GOOGLE', 'Pemicu backup belum bisa dipasang: ' + e.message + '. Jalankan setup() dari editor Apps Script.'); } }
  return { berubah: ubah.length > 0, info: infoBackup_() };
} };
AKSI['backup.pemicu'] = { izin: 'user.kelola', ubah: true, fn: function (ctx) {
  var baru; try { baru = pasangPemicuHarian_(false); } catch (e) { throw Repo.galat('IZIN_GOOGLE', 'Pemicu belum bisa dipasang: ' + e.message + '. Jalankan setup() dari editor Apps Script.'); }
  if (baru) catat_(ctx, 'PASANG_PEMICU', 'Sistem', 'tugasHarian', 'harian ±' + aturBackup_().jam + '.00 (backup, laporan tahunan)');
  return { dipasang: baru, info: infoBackup_() };
} };

/**
 * Pulihkan dari salinan: database sekarang dipindah ke folder backup sebagai "…_sebelum_pulih" (tidak dihapus),
 * salinan yang dipilih DISALIN lagi menjadi SKM_DB baru (salinannya tetap utuh). Semua user dikeluarkan.
 * File arsip & Log tidak ikut berubah (bukan bagian SKM_DB).
 */
AKSI['backup.pulihkan'] = { izin: 'user.kelola', ubah: true, fn: function (ctx) {
  var p = ctx.payload || {}, id = String(p.id || ''), daftar = daftarBackup_(), b = daftar.filter(function (x) { return x.id === id; })[0];
  wajib_(String(p.konfirmasi || '').trim().toUpperCase() === 'PULIHKAN', 'Ketik PULIHKAN untuk konfirmasi.');
  wajib_(b, 'Salinan tidak ada di daftar backup.');
  var folder = folderBackup_('BACKUP_FOLDER', 'Backup'), w = Repo.sekarang(), lamaId = Repo.idDb(), oleh = ctx.user.Username;
  // _Meta yang harus tetap milik keadaan sekarang: file arsip/log, folder & daftar backup, penomoran
  var simpanMeta = Repo.semua('_Meta').filter(function (m) { return /^(FILE_|BACKUP_|LAPORAN_)/.test(m.Key); }).map(function (m) { return [m.Key, m.Nilai]; });
  var baru = DriveApp.getFileById(id).makeCopy(APP.NAMA_DB, Repo.folderSkm());   // v5.6.0: DB hasil pulih langsung di si_SKM
  var namaLama = 'SKM_DB_' + stamp_() + '_sebelum_pulih';
  try { var fl = DriveApp.getFileById(lamaId); fl.setName(namaLama); fl.moveTo(folder); } catch (e) { console.error('DB lama tidak dipindah: ' + e.message); }
  daftar.unshift({ id: lamaId, nama: namaLama, waktu: w, jenis: 'SEBELUM_PULIH', oleh: oleh });
  Repo.gantiDatabase(baru.getId());
  simpanMeta.forEach(function (m) { if (m[0] !== 'BACKUP_DAFTAR') Repo.setMeta(m[0], m[1]); });
  Repo.setMeta('BACKUP_DAFTAR', JSON.stringify(batasiBackup_(daftar, aturBackup_().simpan + 1).tetap));
  Repo.setMeta('BACKUP_PULIH', JSON.stringify({ waktu: w, dari: b.nama, oleh: oleh, lama: namaLama }));
  var props = PropertiesService.getScriptProperties();
  props.setProperty('SKEMA_TERPASANG', String(Domain.num(Repo.meta('SKEMA_VERSI'), 0)));   // salinan lama → migrasi berjalan lagi saat dibuka
  props.setProperty('DATA_SEQ', String(Repo.dataSeq() + 1));
  Repo.semua('Users').slice().forEach(function (u) { Repo.ubah('Users', u.Username, { SesiVersi: String(Domain.num(u.SesiVersi, 0) + 1) }); });   // semua sesi berakhir
  Repo.feedTambah({ muatUlang: true });
  catat_(ctx, 'PULIHKAN_BACKUP', 'Backup', b.nama, 'database diganti salinan ' + b.waktu + '; database sebelumnya disimpan sebagai ' + namaLama);
  return { ok: true, dari: b.nama, lama: namaLama };
} };

// ---------------------------------------------------------------- laporan tahunan otomatis & backup tahunan
function folderLaporan_() { return folderBackup_('LAPORAN_FOLDER', 'Laporan'); }
/** Simpan laporan tahunan sebagai Google Sheet di folder si_SKM › Laporan + notif admin. Sekali per tahun (_Meta LAPORAN_TAHUNAN_<th>). */
function laporanTahunanOtomatis_(th, paksa) {
  var kunci = 'LAPORAN_TAHUNAN_' + th;
  if (Repo.meta(kunci) && !paksa) return null;
  var L = laporanHitung_({ periode: { jenis: 'TAHUN', tahun: th } }, Utilities.formatDate(new Date(), APP.TZ, 'yyyy-MM-dd'));
  var f = SpreadsheetApp.create('SKM_Laporan_' + th + '_Tahunan');
  tulisTabXlsx_(f, tabLaporan_(L));
  try { DriveApp.getFileById(f.getId()).moveTo(folderLaporan_()); } catch (e) { console.error('Laporan tidak dipindah ke folder: ' + e.message); }
  Repo.setMeta(kunci, JSON.stringify({ waktu: Repo.sekarang(), id: f.getId(), nama: f.getName() }));
  Repo.tulisLog({ user: 'sistem', aksi: 'LAPORAN', entitas: 'Laporan', id: th + '_Tahunan', catatan: 'laporan tahunan otomatis disimpan ke Drive (si_SKM › Laporan)' });
  Notif.kirim({ jenis: 'LAPORAN_SIAP', kunci: 'LAPORAN|' + th, untuk: Notif.izin('user.kelola'), judul: 'Laporan tahunan ' + th + ' siap',
    pesan: L.ringkas.masuk + ' kontrak masuk, ' + L.ringkas.selesai + ' selesai (Sertim AR), ' + L.ringkas.open + ' masih OPEN. File tersimpan di Drive akun FF: folder si_SKM › Laporan › ' + f.getName() + '. Bisa juga dibuka & diunduh di menu Laporan.',
    data: { tahun: th, url: 'https://docs.google.com/spreadsheets/d/' + f.getId() } });
  Notif.simpan();
  return f.getName();
}
/** File Log tahun lalu & file arsip yang sudah lengkap disalin sekali ke si_SKM › Backup › Tahunan. */
function backupTahunan_() {
  var th = Number(Utilities.formatDate(new Date(), APP.TZ, 'yyyy')), hari = Utilities.formatDate(new Date(), APP.TZ, 'yyyy-MM-dd'), daftar = [], hasil = [];
  try { daftar = JSON.parse(Repo.meta('BACKUP_TAHUNAN') || '[]'); } catch (e) { daftar = []; }
  var sudah = {}; daftar.forEach(function (d) { sudah[d.kunci] = 1; });
  var tunggu = Domain.num(Repo.config('ARSIP_SETELAH_HARI', '90'), 90) + 35;   // arsip tahun Y baru lengkap ±(90+31) hari setelah 31 Des
  var calon = Repo.tahunFile('LOG').filter(function (y) { return Number(y) < th; }).map(function (y) { return 'LOG_' + y; })
    .concat(Repo.tahunFile('ARSIP').filter(function (y) { var batas = new Date(Date.UTC(Number(y) + 1, 0, 1) + tunggu * 864e5).toISOString().slice(0, 10); return hari >= batas; }).map(function (y) { return 'ARSIP_' + y; }));
  calon.filter(function (k) { return !sudah[k]; }).forEach(function (k) {
    var induk = folderBackup_('BACKUP_FOLDER', 'Backup'), fd = folderBackup_('BACKUP_FOLDER_TAHUNAN', 'Tahunan', induk);
    var c = DriveApp.getFileById(Repo.idFile(k)).makeCopy('SKM_' + k + '_backup_' + hari, fd);
    daftar.push({ kunci: k, nama: 'SKM_' + k, id: c.getId(), waktu: Repo.sekarang() }); hasil.push(k);
    Repo.tulisLog({ user: 'sistem', aksi: 'BACKUP', entitas: 'Backup', id: 'SKM_' + k, catatan: 'backup tahunan (sekali)' });
  });
  if (hasil.length) Repo.setMeta('BACKUP_TAHUNAN', JSON.stringify(daftar));
  return hasil;
}

/** Handler pemicu harian (±BACKUP_JAM WIB). Aman diulang: tiap tugas mengecek _Meta dulu. */
function tugasHarian() {
  Repo.label('tugas harian (backup / laporan tahunan)');
  if (!Repo.siap()) return null;
  try { Repo.pastikanMigrasi(); } catch (e) { console.error('Migrasi: ' + e.message); }
  var out = { waktu: Repo.sekarang() }, now = new Date(Date.now() + 7 * 3600000);
  try {
    if (!backupHariIni_()) {   // v5.21.0: setiap hari
      try { out.backup = Repo.kunci(function () { return backupJalankan_('OTOMATIS', 'pemicu').nama; }, 60000); }
      catch (e) {
        out.backupGagal = Repo.kunci(function () { return backupGagal_('OTOMATIS', 'pemicu', e); });
        try { if (!ScriptApp.getProjectTriggers().some(function (x) { return x.getHandlerFunction() === 'backupUlang'; })) ScriptApp.newTrigger('backupUlang').timeBased().after(3600 * 1000).create(); } catch (x) { console.error(x.message); }
      }
    }
    try { out.tahunan = Repo.kunci(backupTahunan_, 60000); } catch (e) { console.error('Backup tahunan: ' + e.message); }
    if (now.getUTCMonth() === 0) {   // Januari: laporan tahun lalu (sekali)
      var th = now.getUTCFullYear() - 1;
      try { out.laporan = Repo.kunci(function () { return laporanTahunanOtomatis_(th); }, 60000); } catch (e) { console.error('Laporan tahunan: ' + (e.stack || e.message)); }
    }
  } finally { try { Repo.flushLog(); } catch (e) { console.error('Log: ' + e.message); } }
  console.log('Tugas harian: ' + JSON.stringify(out));
  return out;
}
/** Percobaan ulang backup otomatis 1 jam setelah gagal (pemicu sekali jalan). */
function backupUlang() {
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'backupUlang'; }).forEach(function (t) { try { ScriptApp.deleteTrigger(t); } catch (e) { /* abaikan */ } });
  if (!Repo.siap()) return null;
  try { return Repo.kunci(function () { return backupJalankan_('OTOMATIS', 'pemicu').nama; }, 60000); }
  catch (e) { Repo.kunci(function () { backupGagal_('OTOMATIS', 'pemicu', e); }); return null; }
  finally { try { Repo.flushLog(); } catch (e) { console.error(e.message); } }
}
/** Dijalankan dari editor bila ingin membuat laporan tahunan sekarang (mis. uji). */
function buatLaporanTahunan(th) { th = th || Number(Utilities.formatDate(new Date(), APP.TZ, 'yyyy')) - 1; var r = Repo.kunci(function () { return laporanTahunanOtomatis_(th, true); }, 60000); Repo.flushLog(); return r; }
