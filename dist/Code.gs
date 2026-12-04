// ===== 00_Config.js =====
/**
 * STATUS KONTRAK MANAGER — server Apps Script.
 * File Code.gs ini HASIL BUILD dari src/server/*.js dan src/ui/*. Jangan diedit langsung;
 * ubah sumbernya lalu jalankan `node tools/build.js`.
 */

// Konstanta kode (bukan nilai bisnis). Nilai bisnis disimpan di database (§3).
var APP = {
  NAMA: 'Status Kontrak Manager',
  VERSI: '4.6.0',
  FASE: 'F4b',
  SKEMA: 9,                 // versi skema database yang dibutuhkan kode ini
  TZ: 'Asia/Jakarta',
  NAMA_DB: 'SKM_DB'
};

// Katalog izin: kemampuan yang dicek oleh kode. Pemetaan role → izin ada di tab Ref_Role (data).
var IZIN = [
  ['dashboard.lihat', 'Lihat dashboard'],
  ['kontrak.lihat', 'Lihat kontrak'],
  ['export', 'Export data'],
  ['kontrak.update', 'Update kontrak, BAST, kendala'],
  ['kontrak.daftar', 'Daftarkan kontrak satu per satu, proses antrian'],
  ['kontrak.import', 'Upload Excel & import data lama'],
  ['kontrak.arsip', 'Arsipkan kontrak'],
  ['pic.atur', 'Atur PIC'],
  ['sinkron.jalankan', 'Jalankan Cek saja / Update ke GSheet'],
  ['target.kelola', 'Kelola target Google Sheet'],
  ['pengaturan.kelola', 'Kelola tahap, kendala, nilai push, referensi, config'],
  ['user.kelola', 'Kelola user, role, dan izin'],
  ['log.semua', 'Lihat log semua user']
];

// Izin yang boleh diberikan per user di luar role-nya (Users.IzinTambahan, §6).
var IZIN_TAMBAHAN = ['kontrak.import', 'sinkron.jalankan'];

// Isi awal (hanya dipakai saat tab masih kosong; setelah itu diatur dari aplikasi).
var ROLE_AWAL = {
  ADMIN: IZIN.map(function (x) { return x[0]; }),
  STAFF: ['dashboard.lihat', 'kontrak.lihat', 'export', 'kontrak.update', 'kontrak.daftar'],
  VIEWER: ['dashboard.lihat', 'kontrak.lihat', 'export']
};

var CONFIG_AWAL = [
  ['APP_NAMA', 'Status Kontrak Manager', 'Nama aplikasi'],
  ['SESI_JAM', '6', 'Sesi berakhir bila tidak ada aktivitas selama ini (jam, maks 6)'],
  ['LOGIN_GAGAL_MAKS', '5', 'Batas salah password sebelum akun dikunci'],
  ['KUNCI_MENIT', '15', 'Lama akun terkunci (menit)'],
  ['PASSWORD_MIN', '8', 'Panjang minimal password'],
  ['TAHAP_REOPEN', 'DRAFTING', 'Tahap tujuan bawaan saat BAST di-reopen'],
  ['AGING_BATAS', '7,14,30', 'Batas aging Fresh/Warm/Stale (hari); di atasnya Cold'],
  ['KENDALA_BATAS_HARI', '14', 'Kendala aktif lebih lama dari ini masuk Perlu Perhatian'],
  ['FIELD_WAJIB', 'Customer,EndCustomer,TahunProject,NilaiKontrak,Segment,OrderInternal', 'Field yang harus terisi pada kontrak OPEN'],
  ['DOKTAGIH_DEFAULT_DIRECT', 'BAA', 'Dokumen tagih usulan untuk customer DIRECT'],
  ['DOKTAGIH_DEFAULT_INDIRECT', 'BAST', 'Dokumen tagih usulan untuk customer INDIRECT'],
  ['DOKTAGIH_DEFAULT_BELUM', 'BAST', 'Dokumen tagih usulan bila jenis customer belum terdefinisi'],
  ['ARSIP_SETELAH_HARI', '90', 'Kontrak CLOSE lebih lama dari ini dipindah ke arsip tahunan'],
  ['SINKRON_KLIEN_DETIK', '30', 'Browser menarik perubahan dari anggota tim lain setiap … detik'],
  ['KONFIRMASI_TAB_BARU', 'TRUE', 'Tab bulan baru pada sheet unit (mode TERBARU) harus dikonfirmasi admin sebelum di-update'],
  ['SINKRON_OTOMATIS', 'TRUE', 'Sinkron otomatis ke sheet unit tiap 15 menit (F4b)'],
  ['SINKRON_JAM', '07:00-20:00', 'Jam aktif sinkron otomatis (WIB); di luar jam ini tidak ada yang dijalankan'],
  ['SINKRON_HARI', 'SETIAP', 'Hari sinkron otomatis: SETIAP (setiap hari) atau KERJA (Senin–Jumat)'],
  ['CEK_SAJA_HARI', '2', 'Sheet unit baru mulai dengan mode Cek saja selama … hari, lalu admin diingatkan untuk ganti ke Update']
];

// F4b.2: UIC otomatis / Update detil otomatis / arsipkan otomatis per jenis kendala (bawaan; diatur di Pengaturan › Kendala)
var KENDALA_OTOMATIS_ = { REV_KONTRAK: { uic: 'COMM-SEG' }, REV_DOKUMEN: { uic: 'SO-FF' }, RETURN_CUST: { uic: 'SO-FF' }, KENDALA_CUST: { uic: 'COMM-SEG' },
  LAINNYA: { uic: 'MANUAL' }, KONTRAK_PERPANJANGAN: { uic: 'SO-SLAM', detil: 'Butuh BAPL/BAPLA', arsip: true } };

// Isi awal referensi F2 (§5.1, §5.2, §5.5). Setelah terisi, diatur dari halaman Pengaturan.
var REF_AWAL = {
  Ref_Tahap: [['KOMPULIR', 'Kompulir Eviden'], ['DRAFTING', 'Drafting Dokumen'], ['REVIEW_CUST', 'Draft Review Customer'], ['SIRKULIR', 'Sirkulir Dokumen'],
              ['BAST_DONE', 'BAST Done'], ['TAKEOUT', 'BAST Takeout / BAST Sertim AR']].map(function (x, i) {
    return { Kode: x[0], Urutan: String(i + 1), Label: x[1], Penutup: x[0] === 'TAKEOUT' ? 'TRUE' : 'FALSE', BatasAgingHari: '14', Aktif: 'TRUE' }; }),
  Ref_Kendala: [['REV_KONTRAK', 'Revisi Kontrak', true], ['REV_DOKUMEN', 'Revisi Dokumen', true], ['RETURN_CUST', 'Return Customer', true],
                ['KENDALA_CUST', 'Kendala Sisi Customer', false], ['LAINNYA', 'Kendala Lainnya', false], ['KONTRAK_PERPANJANGAN', 'Kontrak Perpanjangan', false]].map(function (x, i) {
    var o = KENDALA_OTOMATIS_[x[0]] || {};
    return { Kode: x[0], Label: x[1], WajibKeterangan: x[0] === 'KONTRAK_PERPANJANGAN' ? 'FALSE' : 'TRUE', MemicuReopen: x[2] ? 'TRUE' : 'FALSE', Aktif: 'TRUE', Urutan: String(i + 1),
             UicOtomatis: o.uic || '', DetilOtomatis: o.detil || '', Arsipkan: o.arsip ? 'TRUE' : 'FALSE' }; }),
  Ref_NilaiPush: [['CLOSE', 'BAST TAKEOUT/SERTIM AR'], ['KENDALA:REV_KONTRAK', 'REVISI KONTRAK'], ['KENDALA:REV_DOKUMEN', 'REVISI DOKUMEN'],
    ['KENDALA:RETURN_CUST', 'RETURN CUSTOMER'], ['KENDALA:KENDALA_CUST', 'KENDALA CUSTOMER'], ['KENDALA:*', 'KENDALA LAINNYA'],
    ['SISA_LOKASI', 'BAST PARSIAL - MENUNGGU SISA LOKASI'], ['TAHAP:BAST_DONE', 'BAST DONE'], ['TAHAP:SIRKULIR', 'SIRKULIR DOKUMEN'],
    ['TAHAP:REVIEW_CUST', 'DRAFT REVIEW CUSTOMER'], ['TAHAP:DRAFTING', 'DRAFTING DOKUMEN'], ['TAHAP:KOMPULIR', 'KOMPULIR EVIDEN'], ['BELUM_ADA_BAST', 'BELUM DIPROSES']
  ].map(function (x, i) { return { Urutan: String(i + 1), Kondisi: x[0], Nilai: x[1], Aktif: 'TRUE' }; }),
  Ref_JenisDok: ['KL', 'WO', 'SPK', 'PO', 'Nota Pesanan', 'Surat Pesanan'].map(function (x, i) { return { Kode: x, Label: x, Aktif: 'TRUE', Urutan: String(i + 1) }; }),
  Ref_Populasi: ['TREG', 'SDA', 'PRM', 'DIRECT'].map(function (x, i) { return { Kode: x, Label: x, Aktif: 'TRUE', Urutan: String(i + 1) }; }),
  Ref_Segment: ['LBCS', 'GOS', 'ENS', 'OLOS'].map(function (x, i) { return { Kode: x, Label: x, Aktif: 'TRUE', Urutan: String(i + 1) }; }),
  Ref_UIC: ['SO-FF', 'SO-SLAM', 'COMM-ENS', 'COMM-LBCS', 'COMM-GOS', 'COMM-OLOS', 'AR'].map(function (x, i) { return { Kode: x, Label: x, Aktif: 'TRUE', Urutan: String(i + 1) }; }),
  Ref_DokTagih: [['BAST', 'Berita Acara Serah Terima'], ['BAA', 'Berita Acara Aktivasi (dipakai sebagai dokumen tagih)']].map(function (x, i) {
    return { Kode: x[0], Label: x[1], Aktif: 'TRUE', Urutan: String(i + 1) }; })
};

// ===== src/shared (dipakai server dan browser) =====
/**
 * KD — aturan kontrak yang dipakai BERSAMA oleh server (Apps Script) dan browser.
 * Browser menjalankan operasi yang sama untuk tampilan instan (simpan optimis, §4.4);
 * server menjalankannya ulang sebagai keputusan akhir. Fungsi murni: tanpa Google API, tanpa DOM.
 */
var KD = (function () {

  // ------------------------------------------------------------------ dasar
  function s(v) { return v === undefined || v === null ? '' : String(v); }
  function t(v) { return s(v).trim(); }
  function bool(v) { return v === true || s(v).toUpperCase() === 'TRUE'; }
  function num(v, d) { var n = Number(v); return s(v) !== '' && isFinite(n) ? n : (d === undefined ? 0 : d); }
  function salin(o) { return JSON.parse(JSON.stringify(o)); }
  function galat(kode, pesan) { var e = new Error(pesan); e.kode = kode; return e; }
  function wajib(c, pesan, kode) { if (!c) throw galat(kode || 'VALIDASI', pesan); }

  /** Kunci pencocokan nomor (§8.2). */
  function normKey(x) {
    return s(x).normalize('NFKC').toUpperCase().replace(/[‐-―−]/g, '-').replace(/\s+/g, '').replace(/\.+$/, '');
  }
  /** Nama customer untuk perbandingan DIRECT/INDIRECT (§5.7). */
  function normCust(x) {
    return s(x).toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ').replace(/\b(PT|TBK|PERSERO|CV)\b/g, ' ').replace(/\s+/g, '');
  }
  function jenisCustomer(cust, end) {
    if (!t(cust) || !t(end)) return 'BELUM';
    return normCust(cust) === normCust(end) ? 'DIRECT' : 'INDIRECT';
  }
  var LABEL_JC = { DIRECT: 'DIRECT', INDIRECT: 'INDIRECT', BELUM: 'BELUM TERDEFINISI' };
  function dokDefault(jc, cfg) {
    cfg = cfg || {};
    return t(cfg['DOKTAGIH_DEFAULT_' + (jc === 'BELUM' ? 'BELUM' : jc)]) || (jc === 'DIRECT' ? 'BAA' : 'BAST');
  }

  // ------------------------------------------------------------------ referensi
  /** ref mentah (baris tab) → bentuk siap pakai. */
  function siapkanRef(raw) {
    var tahap = (raw.tahap || []).map(function (r) {
      return { Kode: s(r.Kode), Urutan: num(r.Urutan), Label: s(r.Label) || s(r.Kode), Penutup: bool(r.Penutup), BatasAgingHari: num(r.BatasAgingHari, 14), Aktif: bool(r.Aktif) };
    }).sort(function (a, b) { return a.Urutan - b.Urutan; });
    var kendala = (raw.kendala || []).map(function (r) {
      return { Kode: s(r.Kode), Label: s(r.Label) || s(r.Kode), WajibKeterangan: bool(r.WajibKeterangan), MemicuReopen: bool(r.MemicuReopen), Aktif: bool(r.Aktif), Urutan: num(r.Urutan),
               UicOtomatis: s(r.UicOtomatis), DetilOtomatis: s(r.DetilOtomatis), Arsipkan: bool(r.Arsipkan) };   // F4b.2
    }).sort(function (a, b) { return a.Urutan - b.Urutan; });
    var push = (raw.push || []).map(function (r) {
      return { Urutan: num(r.Urutan), Kondisi: s(r.Kondisi), Nilai: s(r.Nilai), Aktif: bool(r.Aktif) };
    }).sort(function (a, b) { return a.Urutan - b.Urutan; });
    var peta = function (l) { var m = {}; l.forEach(function (x) { m[x.Kode] = x; }); return m; };
    var daftar = function (l) { return (l || []).map(function (r) { return { Kode: s(r.Kode), Label: s(r.Label) || s(r.Kode), Aktif: bool(r.Aktif), Urutan: num(r.Urutan) }; }).sort(function (a, b) { return a.Urutan - b.Urutan; }); };
    return { tahap: tahap, kendala: kendala, push: push, T: peta(tahap), KD: peta(kendala),
             jenisDok: daftar(raw.jenisDok), populasi: daftar(raw.populasi), segment: daftar(raw.segment), dokTagih: daftar(raw.dokTagih), uic: daftar(raw.uic) };
  }
  function tahapPertama(ref) { var a = ref.tahap.filter(function (x) { return x.Aktif && !x.Penutup; }); return a.length ? a[0].Kode : (ref.tahap[0] || {}).Kode; }
  function penutup(ref) { return ref.tahap.filter(function (x) { return x.Aktif && x.Penutup; })[0] || ref.tahap.filter(function (x) { return x.Penutup; })[0] || null; }
  function bastClose(b, ref) { var x = ref.T[b.KodeTahap]; return !!(x && x.Penutup); }
  function hidup(rows) { return (rows || []).filter(function (r) { return !bool(r.Dihapus); }); }

  // ------------------------------------------------------------------ status, tahap, aging (§5.4, §5.6)
  function cakupan(bundle) {
    var b = hidup(bundle.bast);
    if (b.length === 1 && t(b[0].CakupanLokasi) === '') return num(bundle.k.JumlahLokasi, 0);   // satu BAST tanpa isian = seluruh lokasi
    return b.reduce(function (a, x) { return a + num(x.CakupanLokasi, 0); }, 0);
  }
  function statusKontrak(bundle, ref) {
    var b = hidup(bundle.bast), lok = t(bundle.k.JumlahLokasi), tot = cakupan(bundle);
    var semuaClose = b.length > 0 && b.every(function (x) { return bastClose(x, ref); });
    var sisa = lok === '' ? '' : Math.max(0, num(lok) - tot);
    if (semuaClose && (lok === '' || tot >= num(lok))) return { status: 'CLOSE', menunggu: false, sisa: sisa === '' ? '' : 0 };
    return { status: 'OPEN', menunggu: semuaClose && lok !== '' && tot < num(lok), sisa: sisa };
  }
  function bastOpen(bundle, ref) { return hidup(bundle.bast).filter(function (x) { return !bastClose(x, ref); }); }
  /** Tahap kontrak = tahap BAST OPEN dengan urutan terendah (bottleneck). */
  function tahapKontrak(bundle, ref) {
    var o = bastOpen(bundle, ref);
    if (o.length) {
      o.sort(function (a, b) { return num((ref.T[a.KodeTahap] || {}).Urutan, 999) - num((ref.T[b.KodeTahap] || {}).Urutan, 999); });
      return o[0].KodeTahap;
    }
    var b = hidup(bundle.bast);
    return b.length ? (penutup(ref) || {}).Kode || b[0].KodeTahap : '';
  }
  function tanggal(x) { var m = s(x).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null; }
  /** Hari sejak tanggal (yyyy-MM-dd…) sampai hari ini (yyyy-MM-dd). Tidak pernah berhenti (§5.6). */
  function hariSejak(dari, hariIni) { var a = tanggal(dari), b = tanggal(hariIni); return a === null || b === null ? null : Math.max(0, Math.round((b - a) / 864e5)); }
  function bucket(h, batas) { batas = batas || [7, 14, 30]; return h === null ? '' : h <= batas[0] ? 'fresh' : h <= batas[1] ? 'warm' : h <= batas[2] ? 'stale' : 'cold'; }
  function kendalaAktif(bundle) { return (bundle.kend || []).filter(function (x) { return x.Status === 'AKTIF'; }); }

  // ------------------------------------------------------------------ UPDATE SI (F4a.2, menggantikan Nilai Push §5.5)
  /** Kendala prioritas: satu kendala aktif (bila data lama punya lebih dari satu, yang paling awal dibuka). */
  function kendalaUtama(bundle) { return kendalaAktif(bundle).slice().sort(function (a, b) { return s(a.Mulai) < s(b.Mulai) ? -1 : 1; })[0] || null; }
  /**
   * Isi kolom UPDATE SI di sheet unit: "Kendala; Update detil" bila ada kendala aktif, selain itu "Tahap BAST; Update detil".
   * Hasil {nilai: bagian depan (label kendala/tahap), detil: Update detil, kondisi: KENDALA:x | TAHAP:x | CLOSE | BELUM_ADA_BAST, cocok: true}.
   */
  function evalPush(bundle, ref, st, tahap) {
    st = st || statusKontrak(bundle, ref); tahap = tahap === undefined ? tahapKontrak(bundle, ref) : tahap;
    var detil = t(bundle.k && bundle.k.UpdateDetil), ku = kendalaUtama(bundle), b = hidup(bundle.bast);
    // F4b.1: BAST Done → "BAST DONE tanggal dd/mm/yyyy" (didahului kendala bila ada); CLOSE → "BAST serah terima AR tanggal … oleh …"
    var done = st.status !== 'CLOSE' && !st.menunggu && tahap === KODE_BAST_DONE ? teksBastDone(b, ref) : '';
    if (ku && st.status !== 'CLOSE') { var kj = ref.KD[ku.Jenis], lk = kj ? kj.Label : s(ku.Jenis); return { nilai: done ? lk + '; ' + done : lk, detil: detil, kondisi: 'KENDALA:' + s(ku.Jenis), cocok: true }; }
    if (!b.length) return { nilai: LABEL_TANPA_BAST, detil: detil, kondisi: 'BELUM_ADA_BAST', cocok: true };
    if (st.menunggu) return { nilai: 'Menunggu BAST lanjutan', detil: detil, kondisi: 'SISA_LOKASI', cocok: true };
    if (done) return { nilai: done, detil: detil, kondisi: 'TAHAP:' + s(tahap), cocok: true };
    var tt = ref.T[tahap];
    if (st.status === 'CLOSE') { var ar = teksSertimAR(b); return { nilai: ar || (tt ? tt.Label : s(tahap)), detil: detil, kondisi: 'CLOSE', cocok: true }; }
    return { nilai: tt ? tt.Label : s(tahap), detil: detil, kondisi: 'TAHAP:' + s(tahap), cocok: true };
  }
  var KODE_BAST_DONE = 'BAST_DONE';
  /** yyyy-mm-dd → dd/mm/yyyy (teks lain dibiarkan). */
  function tglTampil(x) { var m = s(x).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : s(x); }
  /** Tanggal isian (dd/mm/yyyy, yyyy-mm-dd) → yyyy-mm-dd; '' bila kosong; galat bila tidak bisa dibaca. */
  function tglIsi(x, label) {
    var v = t(x); if (!v) return '';
    var m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/) || null, d, mo, y;
    if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; } else { m = v.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/); wajib(m, label + ' harus berbentuk dd/mm/yyyy.'); d = +m[1]; mo = +m[2]; y = +m[3]; }
    wajib(mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && y >= 2000 && y <= 2100, label + ' tidak valid.');
    return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
  }
  function terbaru(list, kol) { return list.slice().sort(function (a, c) { return s(a[kol]) < s(c[kol]) ? 1 : s(a[kol]) > s(c[kol]) ? -1 : 0; })[0] || null; }
  function teksBastDone(b, ref) {
    var x = terbaru(b.filter(function (z) { return z.KodeTahap === KODE_BAST_DONE && !bastClose(z, ref); }), 'TglBastDone');
    return 'BAST DONE' + (x && s(x.TglBastDone) ? ' tanggal ' + tglTampil(x.TglBastDone) : '');
  }
  function teksSertimAR(b) {
    var x = terbaru(b.filter(function (z) { return s(z.TglSertimAR); }), 'TglSertimAR');
    return x ? 'BAST serah terima AR tanggal ' + tglTampil(x.TglSertimAR) + (t(x.PenerimaAR) ? ' oleh ' + t(x.PenerimaAR) : '') : '';
  }
  var LABEL_TANPA_BAST = 'Sedang dikonfirmasi ke stakeholder terkait';   // kontrak yang tahapnya belum ditentukan (belum ada BAST)
  function updateSI(bundle, ref) { var p = evalPush(bundle, ref); return p.nilai + (p.detil ? '; ' + p.detil : ''); }
  /** Aturan Nilai Push tidak dipakai lagi sejak F4a.2: tidak ada celah. */
  function celahAturan() { return []; }

  // ------------------------------------------------------------------ turunan kontrak
  var KOL_TURUNAN = ['JenisCustomer', 'TahapKontrak', 'StatusKontrak', 'SisaLokasi', 'KendalaUmum', 'KendalaDetil', 'TglStatusBerubah', 'TglClose'];
  function turunan(bundle, ref, now) {
    var k = bundle.k, st = statusKontrak(bundle, ref), tahap = tahapKontrak(bundle, ref), p = evalPush(bundle, ref, st, tahap);
    var o = { JenisCustomer: jenisCustomer(k.NamaPelanggan, k.EndCustomer), TahapKontrak: tahap, StatusKontrak: st.status,
              SisaLokasi: s(st.sisa), KendalaUmum: p.nilai, KendalaDetil: p.detil, TglStatusBerubah: s(k.TglStatusBerubah), TglClose: s(k.TglClose) };
    if (o.StatusKontrak !== s(k.StatusKontrak)) { o.TglStatusBerubah = now; o.TglClose = o.StatusKontrak === 'CLOSE' ? now : ''; }
    return o;
  }
  function terapkanTurunan(bundle, ref, now) { var o = turunan(bundle, ref, now); for (var c in o) bundle.k[c] = o[c]; return bundle; }
  /** Field wajib yang masih kosong (§5.6, Config.FIELD_WAJIB). */
  var FIELD_WAJIB_AWAL = 'Customer,EndCustomer,TahunProject,NilaiKontrak,Segment,OrderInternal';
  function fieldKurang(bundle, cfg) {
    var k = bundle.k, daftar = s((cfg || {}).FIELD_WAJIB || FIELD_WAJIB_AWAL).split(',').map(t).filter(Boolean);
    var isi = { Customer: k.NamaPelanggan, EndCustomer: k.EndCustomer, NilaiKontrak: k.NilaiKontrak, Segment: k.Segment, Populasi: k.Populasi,
                JumlahLokasi: k.JumlahLokasi, PIC: k.PIC, TahunProject: k.TahunProject, JenisDok: k.JenisDok,
                OrderInternal: hidup(bundle.order).length || bool(k.SOBelum) ? 'ada' : '' };   // SO/MI boleh ditandai "belum ditemukan"
    return daftar.filter(function (f) { return f in isi && !t(isi[f]); });
  }

  // ------------------------------------------------------------------ nilai & tanggal
  function bacaRupiah(v) {
    if (v === '' || v === null || v === undefined) return { v: '' };
    if (typeof v === 'number') return isFinite(v) && v >= 0 ? { v: String(Math.round(v)) } : { e: 1 };
    var x = String(v).replace(/rp/i, '').replace(/\s/g, '');
    if (x === '') return { v: '' };
    if (!/^[\d.,]+$/.test(x)) return { e: 1 };
    if (/,\d{1,2}$/.test(x) && x.indexOf('.') >= 0) x = x.replace(/\./g, '').replace(',', '.');
    else if (/\.\d{1,2}$/.test(x) && x.indexOf(',') >= 0) x = x.replace(/,/g, '');
    else if (/^\d+,\d{1,2}$/.test(x)) x = x.replace(',', '.');
    else if (/^\d+\.\d{1,2}$/.test(x)) { /* desimal biasa */ }
    else x = x.replace(/[.,]/g, '');
    var n = Number(x);
    return isFinite(n) ? { v: String(Math.round(n)) } : { e: 1 };
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  /** Tanggal dari Excel (nomor seri), teks dd/mm/yyyy, atau yyyy-mm-dd → 'yyyy-MM-dd'. */
  function bacaTanggal(v) {
    if (v === '' || v === null || v === undefined) return { v: '' };
    var y, m, d;
    if (typeof v === 'number' || /^\d{5}(\.\d+)?$/.test(s(v))) {
      var dt = new Date(Math.round((Number(v) - 25569) * 864e5));
      y = dt.getUTCFullYear(); m = dt.getUTCMonth() + 1; d = dt.getUTCDate();
    } else {
      var a = s(v).trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/), b = s(v).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (a) { d = +a[1]; m = +a[2]; y = +a[3]; } else if (b) { y = +b[1]; m = +b[2]; d = +b[3]; } else return { e: 1 };
    }
    var c = new Date(Date.UTC(y, m - 1, d));
    if (c.getUTCMonth() !== m - 1 || y < 2000 || y > 2100) return { e: 1 };
    return { v: y + '-' + pad(m) + '-' + pad(d) };
  }
  function tebakJenisDok(no) {
    var u = s(no).toUpperCase().trim();
    return /^TEL\./.test(u) || /^KL[.\-\/ ]/.test(u) ? 'KL' : /^WO[.\-\/ ]/.test(u) ? 'WO' : /^SPK/.test(u) ? 'SPK' : /^PO[.\-\/ ]/.test(u) ? 'PO' : '';
  }

  // ------------------------------------------------------------------ operasi kontrak
  var FIELD_KONTRAK = ['NoKontrak', 'JenisDok', 'TahunProject', 'Populasi', 'NamaPelanggan', 'EndCustomer', 'JudulKontrak', 'Segment', 'NilaiKontrak', 'JumlahLokasi', 'PIC', 'UIC', 'UpdateDetil', 'SOBelum'];
  var LABEL = { NoKontrak: 'No. kontrak', JenisDok: 'Jenis dok', TahunProject: 'Tahun', Populasi: 'Populasi', NamaPelanggan: 'Customer', EndCustomer: 'End customer',
                JudulKontrak: 'Judul', Segment: 'Segment', NilaiKontrak: 'Nilai', JumlahLokasi: 'Jumlah lokasi', PIC: 'PIC', UIC: 'UIC', UpdateDetil: 'Update detil', SOBelum: 'SO/MI belum ditemukan',
                DokTagih: 'Dok tagih', CakupanOrder: 'Cakupan order', CakupanLokasi: 'Cakupan lokasi', NoDokBAST: 'No. dokumen', Keterangan: 'Keterangan', TglBastDone: 'Tanggal BAST Done', TglSertimAR: 'Tanggal serah terima AR', PenerimaAR: 'Penerima di AR' };
  function punya(ctx, izin) { return (ctx.izin || []).indexOf(izin) >= 0; }
  function cekIzin(ctx, izin) { if (!punya(ctx, izin)) throw galat('IZIN_DITOLAK', 'Anda tidak punya izin untuk aksi ini (' + izin + ').'); }

  function rapikanKontrak(f) {
    var o = {};
    FIELD_KONTRAK.forEach(function (c) { if (c in f) o[c] = t(f[c]); });
    if ('NilaiKontrak' in o) { var r = bacaRupiah(o.NilaiKontrak); wajib(!r.e, 'Nilai kontrak harus angka.'); o.NilaiKontrak = r.v; }
    if ('JumlahLokasi' in o && o.JumlahLokasi !== '') wajib(/^\d+$/.test(o.JumlahLokasi) && +o.JumlahLokasi >= 1, 'Jumlah lokasi harus bilangan bulat ≥ 1, atau kosong.');
    if ('TahunProject' in o && o.TahunProject !== '') wajib(/^(19|20)\d\d$/.test(o.TahunProject), 'Tahun project harus 4 digit, mis. 2026.');
    if ('NoKontrak' in o) { wajib(o.NoKontrak, 'No. kontrak wajib diisi.'); wajib(o.NoKontrak.length <= 120, 'No. kontrak terlalu panjang.'); }
    if ('JudulKontrak' in o) wajib(o.JudulKontrak, 'Judul kontrak wajib diisi.');
    if ('UpdateDetil' in o) { o.UpdateDetil = o.UpdateDetil.replace(/\s*\n\s*/g, ' '); wajib(o.UpdateDetil.length <= 500, 'Update detil maksimal 500 karakter.'); }
    if ('SOBelum' in o) o.SOBelum = bool(f.SOBelum) ? 'TRUE' : '';
    return o;
  }
  /** F4b.1: pindah tahap → Update detil dikosongkan (isi lama tercatat di Riwayat), supaya sheet unit tidak menerima update lama. */
  var LABEL_ARSIP = { SELESAI: 'Selesai', DOBEL: 'Dobel', BATAL: 'Batal', KENDALA: 'Kendala' };
  /** Jenis arsip manual/otomatis; data lama tanpa jenis: CLOSE = Selesai, lainnya = Batal. */
  function jenisArsip(k) { return s(k.JenisArsip) || (s(k.StatusKontrak) === 'CLOSE' ? 'SELESAI' : 'BATAL'); }
  /** Kontrak diarsipkan yang nilai akhirnya tetap ditulis sekali ke sheet unit (Selesai, karena kendala). */
  function arsipTulis(k) { var j = jenisArsip(k); return bool(k.Arsip) && (j === 'SELESAI' || j === 'KENDALA'); }
  /** UIC otomatis jenis kendala: kode UIC, COMM-SEG (COMM-<segment kontrak>), atau ''/MANUAL (tidak diubah). */
  function uicKendala(jp, k) { var v = s(jp.UicOtomatis); if (!v || v === 'MANUAL') return ''; if (v === 'COMM-SEG') return t(k.Segment) ? 'COMM-' + t(k.Segment).toUpperCase() : ''; return v; }
  function kosongkanDetil(k, ctx, lg) { if (t(k.UpdateDetil)) { lg('UPDATE_DETIL', 'Kontrak', k.KontrakID, LABEL.UpdateDetil, k.UpdateDetil, '', 'dikosongkan: pindah tahap'); k.UpdateDetil = ''; } }
  /** Teks SO/MI untuk tampilan: apa adanya; data lama (MI tanpa awalan) diberi "MI ". */
  function teksOrder(o) { var no = s(o.NoOrder); return /^(SO|MI)\b/i.test(no) || s(o.JenisOrder).toUpperCase() !== 'MI' ? no : 'MI ' + no; }
  /** Kunci pencocokan SO/MI di daftar teks: jenis + nomor tanpa awalan ("MI.9800" = "MI 9800" = MI "9800"). */
  function kunciOrder(j, no) { var m = s(no).match(/^(SO|MI)\b[\s:.\-]*(.+)$/i); return s(j).toUpperCase() + '|' + normKey(m ? m[2] : no); }
  function barisOrder(kid, n, o, ctx) {
    var j = t(o.JenisOrder).toUpperCase(), no = t(o.NoOrder);
    wajib(j === 'SO' || j === 'MI', 'Jenis order harus SO atau MI.');
    wajib(no, 'No. order wajib diisi.');
    if (t(o.JumlahLokasi) !== '') wajib(/^\d+$/.test(t(o.JumlahLokasi)), 'Jumlah lokasi order harus angka.');
    return { OrderID: kid + '-O' + n, KontrakID: kid, JenisOrder: j, NoOrder: no, NoOrderNorm: normKey(no), JenisLayanan: t(o.JenisLayanan), JenisPekerjaan: t(o.JenisPekerjaan),
             JumlahLokasi: t(o.JumlahLokasi), Keterangan: t(o.Keterangan), Dihapus: 'FALSE', CreatedAt: ctx.now, CreatedBy: ctx.user, UpdatedAt: ctx.now, UpdatedBy: ctx.user, Version: '1' };
  }
  function riwayat(b, kode, ctx, ket) {
    return { BASTID: b.BASTID, KontrakID: b.KontrakID, Siklus: s(b.Siklus || '1'), KodeTahap: kode, Masuk: ctx.now, Oleh: ctx.user, Keterangan: s(ket) };
  }
  function bastBaru(bundle, ctx, data) {
    var k = bundle.k, urut = 1;
    (bundle.bast || []).forEach(function (b) { urut = Math.max(urut, num(b.Urutan) + 1); });
    var jc = jenisCustomer(k.NamaPelanggan, k.EndCustomer), doc = t(data.DokTagih) || dokDefault(jc, ctx.cfg);
    wajib(doc === 'BAST' || doc === 'BAA' || (ctx.ref.dokTagih || []).some(function (d) { return d.Kode === doc; }), 'Dokumen tagih tidak dikenal.');
    var tahap = t(data.KodeTahap) || tahapPertama(ctx.ref), x = ctx.ref.T[tahap];
    wajib(x && x.Aktif, 'Tahap awal tidak dikenal atau nonaktif.');
    var b = { BASTID: k.KontrakID + '-B' + urut, KontrakID: k.KontrakID, Urutan: String(urut), DokTagih: doc, KodeTahap: tahap, Siklus: '1',
              CakupanOrder: s(data.CakupanOrder), CakupanLokasi: t(data.CakupanLokasi), DaftarLokasi: '', NoDokBAST: '', TglTahapMulai: data.TglTahapMulai || ctx.now,
              Keterangan: t(data.Keterangan), Status: x.Penutup ? 'CLOSE' : 'OPEN', Dihapus: 'FALSE', CreatedAt: ctx.now, CreatedBy: ctx.user, UpdatedAt: ctx.now, UpdatedBy: ctx.user, Version: '1' };
    if (b.CakupanLokasi !== '') wajib(/^\d+$/.test(b.CakupanLokasi), 'Cakupan lokasi harus angka.');
    return b;
  }
  function cariBaris(list, kunci, nilai, nama) { var r = (list || []).filter(function (x) { return x[kunci] === nilai; })[0]; wajib(r, nama + ' tidak ditemukan. Muat ulang data.', 'TIDAK_ADA'); return r; }
  function catatBantu(bundle, ctx) { var pic = t(bundle.k.PIC); return pic && ctx.alias !== pic ? 'bantu (PIC ' + pic + ')' : ''; }

  /**
   * Jalankan operasi pada bundle kontrak {k, bast[], order[], kend[], alias[]}.
   * ctx: {user, nama, alias, now ('yyyy-MM-dd HH:mm:ss'), ref (siapkanRef), cfg, izin[], idKontrak()}
   * Hasil: {bundle, log[], riwayat[], alias[]} — bundle baru (salinan), daftar log, baris riwayat & alias baru.
   */
  function jalankan(op, bundleLama, data, ctx) {
    data = data || {};
    var b = bundleLama ? salin(bundleLama) : { k: null, bast: [], order: [], kend: [], alias: [] };
    ['bast', 'order', 'kend', 'alias'].forEach(function (x) { b[x] = b[x] || []; });
    var out = { bundle: b, log: [], riwayat: [], alias: [] }, k = b.k;
    var lg = function (aksi, entitas, id, field, lama, baru, cat) {
      out.log.push({ aksi: aksi, entitas: entitas, id: id, field: field || '', lama: s(lama), baru: s(baru), catatan: [cat || '', catatBantu(b, ctx)].filter(Boolean).join(' · ') });
    };
    if (op !== 'kontrak.buat') { wajib(k, 'Kontrak tidak ditemukan.', 'TIDAK_ADA'); wajib(!bool(k.Arsip) || op === 'kontrak.unarsip', 'Kontrak ini diarsipkan. Kembalikan dari arsip dulu untuk mengubahnya.', 'DIARSIPKAN'); }

    if (op === 'kontrak.buat') {
      cekIzin(ctx, 'kontrak.daftar');
      var f = rapikanKontrak(data.f || {});
      wajib('NoKontrak' in f, 'No. kontrak wajib diisi.'); wajib('JudulKontrak' in f, 'Judul kontrak wajib diisi.');
      if (!punya(ctx, 'pic.atur')) f.PIC = t(ctx.alias);
      if (!f.JenisDok) f.JenisDok = tebakJenisDok(f.NoKontrak);
      var kid = data.KontrakID || ctx.idKontrak();
      k = b.k = { KontrakID: kid, NoKontrak: f.NoKontrak, NoKontrakNorm: normKey(f.NoKontrak), JenisDok: s(f.JenisDok), TahunProject: s(f.TahunProject), Populasi: s(f.Populasi),
        NamaPelanggan: s(f.NamaPelanggan), EndCustomer: s(f.EndCustomer), JudulKontrak: f.JudulKontrak, Segment: s(f.Segment), NilaiKontrak: s(f.NilaiKontrak), JumlahLokasi: s(f.JumlahLokasi),
        PIC: s(f.PIC), UIC: s(f.UIC), UpdateDetil: s(f.UpdateDetil), SOBelum: s(f.SOBelum), InfoSumber: t(data.infoSumber), JenisCustomer: '', TahapKontrak: '', StatusKontrak: '', SisaLokasi: '', KendalaUmum: '', KendalaDetil: '', TglStatusBerubah: ctx.now,
        PerluVerifikasi: 'FALSE',   // F4a.2: tanpa verifikasi (import & Antrian dianggap sudah benar)
        Arsip: 'FALSE', AlasanArsip: '', SumberAwal: t(data.sumber) || 'MANUAL', TglClose: '',
        CreatedAt: ctx.now, CreatedBy: ctx.user, UpdatedAt: ctx.now, UpdatedBy: ctx.user, Version: '0' };
      var seen = {};
      (data.orders || []).filter(function (o) { return t(o.NoOrder); }).forEach(function (o, i) {
        var r = barisOrder(kid, i + 1, o, ctx); wajib(!seen[r.NoOrderNorm], 'Ada nomor SO/MI yang dobel: ' + r.NoOrder + '.'); seen[r.NoOrderNorm] = 1; b.order.push(r);
      });
      lg('BUAT_KONTRAK', 'Kontrak', kid, '', '', f.NoKontrak, (data.catatan || 'input manual') + (f.PIC ? '; PIC ' + f.PIC : ''));
      if (data.buatBast !== false) {
        var nb = bastBaru(b, ctx, { DokTagih: data.dokTagih, KodeTahap: data.tahapAwal, TglTahapMulai: data.tglTahap, Keterangan: data.ketBast,
          CakupanOrder: b.order.map(function (o) { return o.NoOrder; }).join(', ') });
        b.bast.push(nb); out.riwayat.push(riwayat(nb, nb.KodeTahap, ctx, 'BAST dibuat'));
        lg('BUAT_BAST', 'BAST', nb.BASTID, 'DokTagih', '', nb.DokTagih, 'dibuat bersama kontrak');
        (data.kendala ? [].concat(data.kendala).slice(0, 1) : []).forEach(function (kd0, i) {
          var kj = ctx.ref.KD[kd0.Jenis], kid2 = nb.BASTID + '-K' + (i + 1);
          wajib(kj && kj.Aktif, 'Jenis kendala tidak dikenal.');
          if (kj.WajibKeterangan) wajib(t(kd0.Keterangan), 'Keterangan kendala wajib diisi.');
          b.kend.push({ KendalaID: kid2, BASTID: nb.BASTID, KontrakID: kid, Jenis: kj.Kode, Keterangan: t(kd0.Keterangan), Status: 'AKTIF',
                        Mulai: data.tglTahap || ctx.now, DibuatOleh: ctx.user, Selesai: '', DiselesaikanOleh: '', CatatanSelesai: '', Version: '1' });
          lg('BUKA_KENDALA', 'Kendala', kid2, 'Jenis', '', kj.Kode, t(kd0.Keterangan));
        });
      }
    } else if (op === 'kontrak.ubah') {
      cekIzin(ctx, 'kontrak.update');
      var p = rapikanKontrak(data.f || {});
      if ('PIC' in p && p.PIC !== s(k.PIC)) cekIzin(ctx, 'pic.atur');
      var ubah = Object.keys(p).filter(function (c) { return s(p[c]) !== s(k[c]); });
      if ('NoKontrak' in p && normKey(p.NoKontrak) !== s(k.NoKontrakNorm) && ubah.indexOf('NoKontrak') >= 0) {
        var lama = k.NoKontrak;
        if (!(b.alias || []).some(function (a) { return a.AliasNorm === normKey(lama); })) {
          var al = { AliasNorm: normKey(lama), NoAsli: lama, KontrakID: k.KontrakID, Sumber: 'KOREKSI', Catatan: t(data.alasan), CreatedAt: ctx.now, CreatedBy: ctx.user };
          b.alias.push(al); out.alias.push(al);
        }
        k.NoKontrakNorm = normKey(p.NoKontrak);
      }
      ubah.forEach(function (c) { lg(c === 'PIC' ? 'ATUR_PIC' : c === 'UIC' ? 'ATUR_UIC' : c === 'UpdateDetil' ? 'UPDATE_DETIL' : 'UBAH_KONTRAK', 'Kontrak', k.KontrakID, LABEL[c] || c, k[c], p[c], c === 'NoKontrak' ? 'nomor lama disimpan sebagai alias' : ''); k[c] = p[c]; });
      if (!ubah.length) out.kosong = true;
    } else if (op === 'kontrak.pic') {
      cekIzin(ctx, 'pic.atur');
      var pic = t(data.PIC);
      if (pic === s(k.PIC)) out.kosong = true; else { lg('ATUR_PIC', 'Kontrak', k.KontrakID, 'PIC', k.PIC, pic, data.massal ? 'atur PIC massal' : ''); k.PIC = pic; }
    } else if (op === 'kontrak.arsip') {
      cekIzin(ctx, 'kontrak.arsip');
      // F4b.2: alasan Selesai / Dobel / Batal (+ catatan; wajib untuk Dobel/Batal). Pemanggil lama: hanya teks alasan.
      var ja = t(data.jenis).toUpperCase(), cat = t(data.catatan);
      if (!ja) { wajib(t(data.alasan), 'Alasan wajib diisi.'); ja = s(k.StatusKontrak) === 'CLOSE' ? 'SELESAI' : 'BATAL'; cat = t(data.alasan); }
      wajib(LABEL_ARSIP[ja] && ja !== 'KENDALA', 'Alasan arsip harus Selesai, Dobel, atau Batal.');
      if (ja !== 'SELESAI') wajib(cat, 'Catatan wajib diisi untuk alasan ' + LABEL_ARSIP[ja] + '.');
      wajib(!bool(k.Arsip), 'Kontrak ini sudah diarsipkan.');
      k.Arsip = 'TRUE'; k.JenisArsip = ja; k.AlasanArsip = LABEL_ARSIP[ja] + (cat ? ' — ' + cat : ''); lg('ARSIP_KONTRAK', 'Kontrak', k.KontrakID, 'Arsip', 'tidak', 'ya', k.AlasanArsip);
    } else if (op === 'kontrak.unarsip') {
      // diarsipkan karena kendala (mis. Kontrak Perpanjangan): PIC boleh membuka lagi → kendala selesai, UIC SO-FF, Update detil kosong
      var olehKendala = s(k.JenisArsip) === 'KENDALA';
      cekIzin(ctx, olehKendala ? 'kontrak.update' : 'kontrak.arsip');
      if (olehKendala) {
        kendalaAktif(b).forEach(function (x) { var jx = ctx.ref.KD[x.Jenis]; if (!jx || !jx.Arsipkan) return; x.Status = 'SELESAI'; x.Selesai = ctx.now; x.DiselesaikanOleh = ctx.user; x.CatatanSelesai = 'kontrak dibuka lagi'; x.Version = s(num(x.Version) + 1);
          lg('TUTUP_KENDALA', 'Kendala', x.KendalaID, 'Status', 'AKTIF', 'SELESAI', 'kontrak dibuka lagi'); });
        if (s(k.StatusKontrak) !== 'CLOSE' && t(k.UIC) !== 'SO-FF') { lg('ATUR_UIC', 'Kontrak', k.KontrakID, 'UIC', k.UIC, 'SO-FF', 'otomatis: kontrak dibuka lagi'); k.UIC = 'SO-FF'; }
        kosongkanDetil(k, ctx, lg);
      }
      k.Arsip = 'FALSE'; k.AlasanArsip = ''; k.JenisArsip = ''; lg('ARSIP_KONTRAK', 'Kontrak', k.KontrakID, 'Arsip', 'ya', 'tidak', olehKendala ? 'dibuka lagi (arsip karena kendala)' : 'dikembalikan dari arsip');
    } else if (op === 'alias.tambah') {
      // nomor dari sheet unit yang beda penulisan → dikenali sebagai kontrak ini (Antrian, §9)
      cekIzin(ctx, 'kontrak.update');
      var na = t(data.NoAsli), an = normKey(na);
      wajib(na, 'Nomor lama wajib diisi.');
      wajib(an !== s(k.NoKontrakNorm) && !(b.alias || []).some(function (a) { return a.AliasNorm === an; }), 'Nomor itu sudah dikenal sebagai kontrak ini.');
      var al2 = { AliasNorm: an, NoAsli: na, KontrakID: k.KontrakID, Sumber: t(data.sumber) || 'ANTRIAN', Catatan: t(data.catatan), CreatedAt: ctx.now, CreatedBy: ctx.user };
      b.alias.push(al2); out.alias.push(al2);
      lg('TAMBAH_ALIAS', 'Kontrak', k.KontrakID, 'NoKontrak', '', na, t(data.catatan));
    } else if (op === 'kontrak.verif') {
      cekIzin(ctx, 'kontrak.update');
      k.PerluVerifikasi = 'FALSE'; lg('VERIFIKASI', 'Kontrak', k.KontrakID, 'PerluVerifikasi', 'ya', 'tidak', '');
    } else if (op === 'order.simpan') {
      cekIzin(ctx, 'kontrak.update');
      var o = data.o || {}, ada = o.OrderID ? cariBaris(b.order, 'OrderID', o.OrderID, 'SO/MI') : null;
      var n = ada ? null : b.order.length + 1, r = barisOrder(k.KontrakID, n || 0, o, ctx);
      var dobel = hidup(b.order).some(function (x) { return x.NoOrderNorm === r.NoOrderNorm && (!ada || x.OrderID !== ada.OrderID); });
      wajib(!dobel, 'No. order ' + r.NoOrder + ' sudah ada di kontrak ini.');
      if (ada) {
        ['JenisOrder', 'NoOrder', 'NoOrderNorm', 'JenisLayanan', 'JenisPekerjaan', 'JumlahLokasi', 'Keterangan'].forEach(function (c) {
          if (s(ada[c]) !== s(r[c])) { if (c !== 'NoOrderNorm') lg('UBAH_ORDER', 'OrderInternal', ada.OrderID, c, ada[c], r[c]); ada[c] = r[c]; } });
        ada.UpdatedAt = ctx.now; ada.UpdatedBy = ctx.user; ada.Version = s(num(ada.Version) + 1);
      } else { b.order.push(r); lg('TAMBAH_ORDER', 'OrderInternal', r.OrderID, 'NoOrder', '', r.NoOrder, r.JenisOrder); }
    } else if (op === 'order.daftar') {
      // SO/MI sebagai satu daftar teks "SO 4100012345, MI 22-0451" (F4a.2): yang hilang dihapus, yang baru ditambah
      cekIzin(ctx, 'kontrak.update');
      var mau = [], lihat = {};
      pecahNomor(data.teks).forEach(function (x) {
        // F4b.1: disimpan persis seperti diketik ("123456", "MI.9800"); pencocokan memakai nomornya saja
        var m = x.match(/^(SO|MI)\b[\s:.\-]*(.+)$/i), j = m ? m[1].toUpperCase() : 'SO', no = t(x), nn = kunciOrder(j, no);
        wajib(t(m ? m[2] : x), 'Nomor SO/MI kosong.'); if (lihat[nn]) return; lihat[nn] = 1; mau.push({ JenisOrder: j, NoOrder: no, nn: nn });
      });
      var hid = hidup(b.order), adaUbahO = false;
      hid.forEach(function (x) { if (!lihat[kunciOrder(x.JenisOrder, x.NoOrder)]) { x.Dihapus = 'TRUE'; x.UpdatedAt = ctx.now; x.UpdatedBy = ctx.user; x.Version = s(num(x.Version) + 1); lg('HAPUS_ORDER', 'OrderInternal', x.OrderID, 'NoOrder', x.NoOrder, '', ''); adaUbahO = true; } });
      mau.forEach(function (o2) {
        var lama2 = hid.filter(function (x) { return kunciOrder(x.JenisOrder, x.NoOrder) === o2.nn; })[0];
        if (lama2) {
          var ub = false;
          if (lama2.JenisOrder !== o2.JenisOrder) { lg('UBAH_ORDER', 'OrderInternal', lama2.OrderID, 'JenisOrder', lama2.JenisOrder, o2.JenisOrder); lama2.JenisOrder = o2.JenisOrder; ub = true; }
          if (s(lama2.NoOrder) !== o2.NoOrder) { lg('UBAH_ORDER', 'OrderInternal', lama2.OrderID, 'NoOrder', lama2.NoOrder, o2.NoOrder, 'ditulis seperti diketik'); lama2.NoOrder = o2.NoOrder; lama2.NoOrderNorm = normKey(o2.NoOrder); ub = true; }
          if (ub) { lama2.UpdatedAt = ctx.now; lama2.Version = s(num(lama2.Version) + 1); adaUbahO = true; }
          return;
        }
        var r2 = barisOrder(k.KontrakID, b.order.length + 1, o2, ctx); b.order.push(r2); lg('TAMBAH_ORDER', 'OrderInternal', r2.OrderID, 'NoOrder', '', r2.NoOrder, r2.JenisOrder); adaUbahO = true;
      });
      if (mau.length && bool(k.SOBelum)) { k.SOBelum = ''; lg('UBAH_KONTRAK', 'Kontrak', k.KontrakID, LABEL.SOBelum, 'ya', 'tidak', 'SO/MI sudah diisi'); adaUbahO = true; }
      if (!adaUbahO) out.kosong = true;
    } else if (op === 'kendala.pilih') {
      // dropdown Kendala di detail (F4a.2): satu kendala aktif per kontrak. Jenis kosong = tidak ada kendala (yang aktif ditutup).
      cekIzin(ctx, 'kontrak.update');
      var jenis = t(data.Jenis), aktifK = kendalaAktif(b), jp = jenis ? ctx.ref.KD[jenis] : null;
      if (jenis) wajib(jp && jp.Aktif, 'Jenis kendala tidak dikenal atau nonaktif.');
      if (aktifK.length === 1 && aktifK[0].Jenis === jenis) { out.kosong = true; }
      else {
        // F4b.2: Update detil otomatis dari jenis kendala (mis. Kontrak Perpanjangan → "Butuh BAPL/BAPLA")
        if (jp && t(jp.DetilOtomatis) && t(jp.DetilOtomatis) !== t(k.UpdateDetil)) { lg('UPDATE_DETIL', 'Kontrak', k.KontrakID, LABEL.UpdateDetil, k.UpdateDetil, jp.DetilOtomatis, 'otomatis: kendala ' + jp.Label); k.UpdateDetil = t(jp.DetilOtomatis); }
        var ketP = t(data.Keterangan) || t(k.UpdateDetil);
        if (jp && jp.WajibKeterangan) wajib(ketP, 'Kendala ' + jp.Label + ' wajib disertai keterangan. Isi Update detil dulu.');
        aktifK.forEach(function (x) { x.Status = 'SELESAI'; x.Selesai = ctx.now; x.DiselesaikanOleh = ctx.user; x.CatatanSelesai = jp ? 'diganti kendala ' + jp.Label : 'tidak ada kendala'; x.Version = s(num(x.Version) + 1);
          lg('TUTUP_KENDALA', 'Kendala', x.KendalaID, 'Status', 'AKTIF', 'SELESAI', x.CatatanSelesai); });
        if (jp) {
          var bo = bastOpen(b, ctx.ref).sort(function (x, y) { return num((ctx.ref.T[x.KodeTahap] || {}).Urutan, 999) - num((ctx.ref.T[y.KodeTahap] || {}).Urutan, 999); });
          var bp = bo[0] || hidup(b.bast).slice(-1)[0];
          wajib(bp, 'Kontrak ini belum punya BAST. Tambahkan BAST dulu.');
          wajib(!bastClose(bp, ctx.ref), 'Kontrak sudah CLOSE. Untuk membuka lagi, pakai kendala pemicu reopen di kartu BAST.', 'SUDAH_CLOSE');
          var nk2 = b.kend.filter(function (x) { return x.BASTID === bp.BASTID; }).length + 1;
          var kp = { KendalaID: bp.BASTID + '-K' + nk2, BASTID: bp.BASTID, KontrakID: k.KontrakID, Jenis: jp.Kode, Keterangan: ketP, Status: 'AKTIF', Mulai: ctx.now,
                     DibuatOleh: ctx.user, Selesai: '', DiselesaikanOleh: '', CatatanSelesai: '', Version: '1' };
          b.kend.push(kp); lg('BUKA_KENDALA', 'Kendala', kp.KendalaID, 'Jenis', '', jp.Kode, ketP);
        }
        // F4b.2: UIC otomatis dari jenis kendala; tanpa kendala = FF; kendala ber-"arsipkan" → kontrak diarsipkan (bisa dibuka lagi)
        var uicK = jp ? uicKendala(jp, k) : 'SO-FF';
        if (!jp && !aktifK.length) uicK = '';
        if (uicK && uicK !== t(k.UIC)) { lg('ATUR_UIC', 'Kontrak', k.KontrakID, 'UIC', k.UIC, uicK, jp ? 'otomatis: kendala ' + jp.Label : 'otomatis: tidak ada kendala'); k.UIC = uicK; }
        if (jp && jp.UicOtomatis === 'COMM-SEG' && !t(k.Segment)) out.uicManual = true;
        if (jp && jp.Arsipkan && !bool(k.Arsip)) { k.Arsip = 'TRUE'; k.JenisArsip = 'KENDALA'; k.AlasanArsip = jp.Label + (t(k.UpdateDetil) ? ' — ' + t(k.UpdateDetil) : ''); lg('ARSIP_KONTRAK', 'Kontrak', k.KontrakID, 'Arsip', 'tidak', 'ya', 'otomatis: kendala ' + jp.Label); }
      }
    } else if (op === 'order.hapus') {
      cekIzin(ctx, 'kontrak.update');
      var oh = cariBaris(b.order, 'OrderID', data.id, 'SO/MI');
      oh.Dihapus = 'TRUE'; oh.UpdatedAt = ctx.now; oh.UpdatedBy = ctx.user; oh.Version = s(num(oh.Version) + 1);
      lg('HAPUS_ORDER', 'OrderInternal', oh.OrderID, 'NoOrder', oh.NoOrder, '', '');
    } else if (op === 'bast.tambah') {
      cekIzin(ctx, 'kontrak.update');
      var bb = bastBaru(b, ctx, data);
      cekCakupan(b, bb, ctx);
      b.bast.push(bb); out.riwayat.push(riwayat(bb, bb.KodeTahap, ctx, 'BAST dibuat'));
      lg('BUAT_BAST', 'BAST', bb.BASTID, 'DokTagih', '', bb.DokTagih, bb.CakupanLokasi ? bb.CakupanLokasi + ' lokasi' : '');
    } else if (op === 'bast.ubah') {
      cekIzin(ctx, 'kontrak.update');
      var bu = cariBaris(b.bast, 'BASTID', data.id, 'BAST'), baru = {};
      ['DokTagih', 'CakupanOrder', 'CakupanLokasi', 'NoDokBAST', 'Keterangan', 'PenerimaAR'].forEach(function (c) { if (c in data) baru[c] = t(data[c]); });
      if ('TglBastDone' in data) baru.TglBastDone = tglIsi(data.TglBastDone, 'Tanggal BAST Done');
      if ('TglSertimAR' in data) baru.TglSertimAR = tglIsi(data.TglSertimAR, 'Tanggal serah terima AR');
      if ('PenerimaAR' in baru) wajib(baru.PenerimaAR.length <= 80, 'Nama penerima AR maksimal 80 karakter.');
      if ('DokTagih' in baru) wajib(baru.DokTagih === 'BAST' || baru.DokTagih === 'BAA' || (ctx.ref.dokTagih || []).some(function (d) { return d.Kode === baru.DokTagih; }), 'Dokumen tagih tidak dikenal.');
      if ('CakupanLokasi' in baru && baru.CakupanLokasi !== '') wajib(/^\d+$/.test(baru.CakupanLokasi), 'Cakupan lokasi harus angka.');
      var uji = salin(bu); for (var c2 in baru) uji[c2] = baru[c2];
      cekCakupan(b, uji, ctx, bu.BASTID);
      var adaUbah = false;
      Object.keys(baru).forEach(function (c) { if (s(bu[c]) !== baru[c]) { adaUbah = true; lg(c === 'DokTagih' ? 'UBAH_DOKTAGIH' : 'UBAH_BAST', 'BAST', bu.BASTID, LABEL[c] || c, bu[c], baru[c]); bu[c] = baru[c]; } });
      if (adaUbah) { bu.UpdatedAt = ctx.now; bu.UpdatedBy = ctx.user; bu.Version = s(num(bu.Version) + 1); } else out.kosong = true;
    } else if (op === 'bast.tahap') {
      cekIzin(ctx, 'kontrak.update');
      var bt = cariBaris(b.bast, 'BASTID', data.id, 'BAST'), ke = ctx.ref.T[data.ke], dari = ctx.ref.T[bt.KodeTahap];
      wajib(ke && ke.Aktif, 'Tahap tujuan tidak dikenal atau nonaktif.');
      wajib(!bastClose(bt, ctx.ref), 'BAST ini sudah close. Untuk membukanya lagi, buka kendala pemicu reopen (mis. Revisi Dokumen).', 'SUDAH_CLOSE');
      if (bt.KodeTahap === ke.Kode) { out.kosong = true; }
      else {
        var mundur = dari && ke.Urutan < dari.Urutan;
        if (mundur) wajib(t(data.ket), 'Mundur tahap wajib disertai keterangan.');
        lg('UBAH_TAHAP', 'BAST', bt.BASTID, 'KodeTahap', bt.KodeTahap, ke.Kode, t(data.ket) + (mundur ? (t(data.ket) ? ' ' : '') + '(mundur)' : ''));
        // F4b.1: tanggal BAST Done; serah terima AR (tanggal + nama penerima). Browser mewajibkan isian; bila kosong (impor/API) = hari ini.
        if (ke.Kode === KODE_BAST_DONE) { var tgd = tglIsi(data.TglBastDone, 'Tanggal BAST Done') || s(ctx.now).slice(0, 10); if (tgd !== s(bt.TglBastDone)) lg('UBAH_BAST', 'BAST', bt.BASTID, LABEL.TglBastDone, bt.TglBastDone, tgd); bt.TglBastDone = tgd; }
        if (ke.Penutup) {
          var tgs = tglIsi(data.TglSertimAR, 'Tanggal serah terima AR') || s(ctx.now).slice(0, 10), pen = t(data.PenerimaAR);
          wajib(pen.length <= 80, 'Nama penerima AR maksimal 80 karakter.');
          lg('UBAH_BAST', 'BAST', bt.BASTID, LABEL.TglSertimAR, bt.TglSertimAR, tgs); bt.TglSertimAR = tgs;
          if (pen !== s(bt.PenerimaAR)) lg('UBAH_BAST', 'BAST', bt.BASTID, LABEL.PenerimaAR, bt.PenerimaAR, pen); bt.PenerimaAR = pen;
        }
        bt.KodeTahap = ke.Kode; bt.TglTahapMulai = ctx.now; bt.Status = ke.Penutup ? 'CLOSE' : 'OPEN';
        bt.UpdatedAt = ctx.now; bt.UpdatedBy = ctx.user; bt.Version = s(num(bt.Version) + 1);
        out.riwayat.push(riwayat(bt, ke.Kode, ctx, data.ket));
        kosongkanDetil(k, ctx, lg);
      }
    } else if (op === 'kendala.buka') {
      cekIzin(ctx, 'kontrak.update');
      var bk = cariBaris(b.bast, 'BASTID', data.bastId, 'BAST'), jk = ctx.ref.KD[data.Jenis], ket = t(data.Keterangan);
      wajib(jk && jk.Aktif, 'Jenis kendala tidak dikenal atau nonaktif.');
      var sudah = kendalaUtama(b);   // F4a.2: satu kendala aktif per kontrak (kendala prioritas)
      wajib(!sudah, 'Masih ada kendala aktif (' + ((ctx.ref.KD[sudah && sudah.Jenis] || {}).Label || (sudah && sudah.Jenis)) + '). Selesaikan dulu, baru buka kendala berikutnya.', 'KENDALA_AKTIF');
      if (jk.WajibKeterangan) wajib(ket, 'Keterangan kendala wajib diisi.');
      if (bastClose(bk, ctx.ref)) {
        wajib(jk.MemicuReopen, 'BAST ini sudah close. Hanya kendala pemicu reopen (mis. Revisi Dokumen, Return Customer) yang bisa dibuka.', 'SUDAH_CLOSE');
        var tr = ctx.ref.T[t(data.tahapReopen) || s(ctx.cfg.TAHAP_REOPEN) || 'DRAFTING'];
        wajib(tr && tr.Aktif && !tr.Penutup, 'Tahap reopen tidak dikenal, nonaktif, atau tahap penutup.');
        bk.Siklus = s(num(bk.Siklus, 1) + 1); bk.KodeTahap = tr.Kode; bk.TglTahapMulai = ctx.now; bk.Status = 'OPEN';
        bk.UpdatedAt = ctx.now; bk.UpdatedBy = ctx.user; bk.Version = s(num(bk.Version) + 1);
        out.riwayat.push(riwayat(bk, tr.Kode, ctx, 'Reopen: ' + jk.Label + (ket ? ' — ' + ket : '')));
        kosongkanDetil(k, ctx, lg);
        lg('REOPEN', 'BAST', bk.BASTID, 'Siklus', num(bk.Siklus) - 1, bk.Siklus, jk.Label + ' → ' + tr.Label + (data.dariArsip ? '; dari arsip ' + data.dariArsip : ''));
      }
      var nk = b.kend.filter(function (x) { return x.BASTID === bk.BASTID; }).length + 1;
      var kr = { KendalaID: bk.BASTID + '-K' + nk, BASTID: bk.BASTID, KontrakID: k.KontrakID, Jenis: jk.Kode, Keterangan: ket, Status: 'AKTIF', Mulai: ctx.now,
                 DibuatOleh: ctx.user, Selesai: '', DiselesaikanOleh: '', CatatanSelesai: '', Version: '1' };
      b.kend.push(kr); lg('BUKA_KENDALA', 'Kendala', kr.KendalaID, 'Jenis', '', jk.Kode, ket);
    } else if (op === 'kendala.tutup') {
      cekIzin(ctx, 'kontrak.update');
      var kt = cariBaris(b.kend, 'KendalaID', data.id, 'Kendala');
      wajib(kt.Status === 'AKTIF', 'Kendala ini sudah selesai.');
      kt.Status = 'SELESAI'; kt.Selesai = ctx.now; kt.DiselesaikanOleh = ctx.user; kt.CatatanSelesai = t(data.catatan); kt.Version = s(num(kt.Version) + 1);
      lg('TUTUP_KENDALA', 'Kendala', kt.KendalaID, 'Status', 'AKTIF', 'SELESAI', t(data.catatan));
    } else {
      throw galat('AKSI_TIDAK_DIKENAL', 'Operasi "' + op + '" tidak dikenal.');
    }

    var stLama = op === 'kontrak.buat' ? '' : s(bundleLama && bundleLama.k && bundleLama.k.StatusKontrak);
    terapkanTurunan(b, ctx.ref, ctx.now);
    // F4a.2: kontrak CLOSE → UIC AR; dibuka lagi (reopen) → kembali SO-FF
    var stBaru = s(b.k.StatusKontrak);
    if (stBaru === 'CLOSE' && stLama !== 'CLOSE' && t(b.k.UIC) !== 'AR') { lg('ATUR_UIC', 'Kontrak', b.k.KontrakID, 'UIC', b.k.UIC, 'AR', 'otomatis: kontrak CLOSE'); b.k.UIC = 'AR'; out.kosong = false; }
    else if (stLama === 'CLOSE' && stBaru === 'OPEN' && t(b.k.UIC) === 'AR') { lg('ATUR_UIC', 'Kontrak', b.k.KontrakID, 'UIC', 'AR', 'SO-FF', 'otomatis: kontrak dibuka lagi'); b.k.UIC = 'SO-FF'; out.kosong = false; }
    if (!out.kosong) { b.k.UpdatedAt = ctx.now; b.k.UpdatedBy = ctx.user; b.k.Version = s(num(b.k.Version) + 1); }
    return out;
  }
  function cekCakupan(bundle, bastUji, ctx, gantiId) {
    var lok = t(bundle.k.JumlahLokasi);
    if (lok === '') return;
    var lain = hidup(bundle.bast).filter(function (x) { return x.BASTID !== (gantiId || bastUji.BASTID); });
    var jumlah = lain.reduce(function (a, x) { return a + num(x.CakupanLokasi, 0); }, 0) + num(bastUji.CakupanLokasi, 0);
    wajib(jumlah <= num(lok), 'Total cakupan semua BAST (' + jumlah + ') melebihi jumlah lokasi kontrak (' + lok + ').');
  }

  /** Bandingkan dua bundle → baris yang ditambah/diubah per tab (dipakai server untuk menulis seminimal mungkin). */
  var KUNCI_TAB = { Kontrak: 'KontrakID', BAST: 'BASTID', OrderInternal: 'OrderID', Kendala: 'KendalaID' };
  var TAB_BUNDLE = { Kontrak: 'k', BAST: 'bast', OrderInternal: 'order', Kendala: 'kend' };
  function beda(lama, baru) {
    var out = { tambah: {}, ubah: {} };
    Object.keys(TAB_BUNDLE).forEach(function (tab) {
      var key = KUNCI_TAB[tab], a = lama ? lama[TAB_BUNDLE[tab]] : null, z = baru[TAB_BUNDLE[tab]];
      if (tab === 'Kontrak') { a = a ? [a] : []; z = z ? [z] : []; }
      var peta = {}; (a || []).forEach(function (r) { peta[r[key]] = JSON.stringify(r); });
      (z || []).forEach(function (r) {
        if (!(r[key] in peta)) (out.tambah[tab] = out.tambah[tab] || []).push(r);
        else if (peta[r[key]] !== JSON.stringify(r)) (out.ubah[tab] = out.ubah[tab] || []).push(r);
      });
    });
    return out;
  }

  // ------------------------------------------------------------------ upload Excel (§11.0)
  var KOL_UPLOAD = { no: ['no kontrak', 'nomor kontrak', 'no wo/spk/kl'], judul: ['judul kontrak', 'judul'], jenis: ['jenis dok'], tahun: ['tahun project', 'tahun'],
    pop: ['populasi', 'pop'], pel: ['customer', 'direct customer'], end: ['end customer', 'nama pelanggan', 'pelanggan'], seg: ['segment', 'seg'], nilai: ['nilai kontrak', 'nilai'],
    lok: ['jumlah lokasi'], pic: ['pic'], doc: ['dok tagih bast-1', 'dok tagih'], tahap: ['tahap awal bast-1', 'tahap awal', 'tahap'], tgl: ['tgl masuk tahap', 'tanggal masuk tahap'],
    kend: ['kendala'], ket: ['keterangan kendala'], cat: ['catatan'], so: ['no so', 'so'], mi: ['no mi', 'mi'] };
  var KOL_SO = { no: ['no kontrak', 'nomor kontrak'], j: ['jenis'], ono: ['no order'], lay: ['jenis layanan'], pek: ['jenis pekerjaan'], lok: ['jumlah lokasi'], ket: ['keterangan'] };
  function hNorm(h) { return s(h).toLowerCase().replace(/\*/g, '').replace(/\./g, '').replace(/[^a-z0-9\/-]+/g, ' ').trim(); }
  function petaKolom(header, def) {
    var m = {}, hs = header.map(hNorm);
    Object.keys(def).forEach(function (f) { var i = hs.findIndex(function (h) { return def[f].map(hNorm).indexOf(h) >= 0; }); if (i >= 0) m[f] = i; });
    return m;
  }
  /** aoa (baris pertama = header) → objek per baris dengan nomor baris Excel. */
  function barisDariAoa(aoa, def) {
    var m = petaKolom(aoa[0] || [], def);
    if (m.no === undefined) return null;
    var out = [];
    for (var i = 1; i < aoa.length; i++) {
      var row = aoa[i] || [], o = { baris: i + 1 }, isi = false;
      Object.keys(m).forEach(function (f) { var v = row[m[f]]; o[f] = v === undefined || v === null ? '' : v; if (s(v).trim() !== '') isi = true; });
      if (isi) out.push(o);
    }
    return out;
  }
  function cariRef(list, v) { v = t(v).toLowerCase(); return (list || []).filter(function (x) { return x.Aktif && (x.Kode.toLowerCase() === v || x.Label.toLowerCase() === v); })[0] || null; }

  /**
   * Periksa baris upload. ctx: {ref, cfg, cariNomor(normKey) → {KontrakID, NoKontrak, viaAlias, lokasi} | null, pic[] (alias PIC aktif),
   *   bolehPic, alias (PIC user), hariIni ('yyyy-MM-dd')}
   */
  /** "SO-1, SO-2; SO-3" → ['SO-1','SO-2','SO-3'] (koma, titik koma, atau baris baru). */
  function pecahNomor(v) { return s(v).split(/[,;\n]+/).map(t).filter(Boolean); }
  function periksaUpload(rows, ctx) {
    var seen = {}, seenOrder = {};
    return rows.map(function (r) {
      var o = { baris: r.baris, err: [], warn: [], info: [], st: 'baru' }, v = function (f) { return t(r[f]); };
      o.no = v('no'); o.judul = v('judul');
      if (!o.no) { o.err.push('No. kontrak kosong'); o.st = 'error'; return o; }
      var nk = normKey(o.no);
      if (seen[nk]) o.err.push('Nomor sama dengan baris ' + seen[nk] + ' di file ini'); else seen[nk] = r.baris;
      var ada = ctx.cariNomor(nk);
      o.ada = ada || null;
      if (ada && ada.lokasi && ada.lokasi !== 'AKTIF') o.info.push('Kontrak ini sudah CLOSE dan tersimpan di arsip ' + ada.lokasi.replace('ARSIP_', '') + '; tidak diubah lewat upload');
      if (!ada && !o.judul) o.err.push('Judul kontrak wajib diisi');
      o.jenis = v('jenis');
      if (o.jenis) { var jd = cariRef(ctx.ref.jenisDok, o.jenis); if (!jd) { o.warn.push('Jenis dok "' + o.jenis + '" tidak dikenal, ditebak dari nomor'); o.jenis = ''; } else o.jenis = jd.Kode; }
      if (!o.jenis && !ada) { o.jenis = tebakJenisDok(o.no); if (o.jenis) o.info.push('Jenis dok ditebak: ' + o.jenis); else o.warn.push('Jenis dok tidak bisa ditebak, dikosongkan'); }
      o.tahun = v('tahun'); if (/^\d{4}\.0+$/.test(o.tahun)) o.tahun = o.tahun.slice(0, 4);
      if (o.tahun && !/^(19|20)\d\d$/.test(o.tahun)) { o.warn.push('Tahun "' + o.tahun + '" tidak valid, dikosongkan'); o.tahun = ''; }
      ['pop:populasi:Populasi', 'seg:segment:Segment'].forEach(function (x) {
        var p = x.split(':'), val = v(p[0]);
        if (!val) { o[p[0]] = ''; return; }
        var rf = cariRef(ctx.ref[p[1]], val);
        if (!rf) { o.warn.push(p[2] + ' "' + val + '" belum ada di Referensi, dikosongkan'); o[p[0]] = ''; } else o[p[0]] = rf.Kode;
      });
      o.pel = v('pel'); o.end = v('end');
      var n = bacaRupiah(r.nilai); if (n.e) o.err.push('Nilai kontrak "' + v('nilai') + '" bukan angka'); else o.nilai = n.v;
      o.lok = v('lok'); if (/^\d+\.0+$/.test(o.lok)) o.lok = o.lok.split('.')[0];
      if (o.lok !== '' && !(/^\d+$/.test(o.lok) && +o.lok >= 1)) o.err.push('Jumlah lokasi "' + o.lok + '" harus bilangan bulat ≥ 1');
      o.pic = v('pic');
      if (!ctx.bolehPic) { if (o.pic && o.pic !== ctx.alias) o.warn.push('Kolom PIC diabaikan (butuh izin pic.atur); PIC sementara = Anda'); o.pic = ada ? '' : t(ctx.alias); }
      else if (o.pic) { var pc = (ctx.pic || []).filter(function (x) { return x.toLowerCase() === o.pic.toLowerCase(); })[0]; if (!pc) { o.warn.push('PIC "' + o.pic + '" tidak ada di Users → kontrak tanpa PIC'); o.pic = ''; } else o.pic = pc; }
      o.doc = v('doc').toUpperCase();
      if (o.doc && !cariRef(ctx.ref.dokTagih, o.doc) && o.doc !== 'BAST' && o.doc !== 'BAA') o.err.push('Dok tagih "' + v('doc') + '" tidak dikenal (BAST atau BAA)');
      var tv = v('tahap'), tp = tv ? ctx.ref.tahap.filter(function (x) { return x.Aktif && (x.Label.toLowerCase() === tv.toLowerCase() || x.Kode.toLowerCase() === tv.toLowerCase()); })[0] : ctx.ref.T[tahapPertama(ctx.ref)];
      if (!tp) o.err.push('Tahap "' + tv + '" tidak ada. Pilihan: ' + ctx.ref.tahap.filter(function (x) { return x.Aktif; }).map(function (x) { return x.Label; }).join(', ')); else o.tahap = tp.Kode;
      var tg = bacaTanggal(r.tgl);
      if (tg.e) o.err.push('Tgl masuk tahap "' + v('tgl') + '" tidak terbaca');
      else if (tg.v && ctx.hariIni && tg.v > ctx.hariIni) o.err.push('Tgl masuk tahap tidak boleh di masa depan');
      else o.tgl = tg.v;
      var kv = v('kend'); o.ket = v('ket');
      if (kv) {
        var kj = ctx.ref.kendala.filter(function (x) { return x.Aktif && (x.Label.toLowerCase() === kv.toLowerCase() || x.Kode.toLowerCase() === kv.toLowerCase()); })[0];
        if (!kj) o.err.push('Kendala "' + kv + '" tidak ada. Pilihan: ' + ctx.ref.kendala.filter(function (x) { return x.Aktif; }).map(function (x) { return x.Label; }).join(', '));
        else { o.kend = kj.Kode; if (kj.WajibKeterangan && !o.ket) o.err.push('Keterangan kendala wajib diisi bila Kendala diisi'); }
      }
      o.cat = v('cat');
      // SO/MI ditulis di tab Kontrak, banyak nomor dipisah koma (C18)
      o.orders = [];
      [['so', 'SO'], ['mi', 'MI']].forEach(function (x) {
        var dalam = {};
        pecahNomor(r[x[0]]).forEach(function (no) {
          var on = normKey(no);
          if (dalam[on]) return; dalam[on] = 1;
          if (seenOrder[on] && seenOrder[on] !== r.baris) o.err.push('No. ' + x[1] + ' ' + no + ' juga ada di baris ' + seenOrder[on]); else seenOrder[on] = r.baris;
          o.orders.push({ JenisOrder: x[1], NoOrder: no });
        });
      });
      if (!ada) {
        o.jc = jenisCustomer(o.pel, o.end);
        if (!o.pel) o.warn.push('Customer kosong → jenis customer BELUM TERDEFINISI (masuk "Data belum lengkap")');
        if (!o.end) o.warn.push('End customer kosong → jenis customer BELUM TERDEFINISI');
        o.docFinal = o.doc || dokDefault(o.jc, ctx.cfg);
      }
      o.st = o.err.length ? 'error' : ada ? 'ada' : o.warn.length ? 'peringatan' : 'baru';
      return o;
    });
  }
  var LABEL_UP = { judul: 'JudulKontrak', jenis: 'JenisDok', tahun: 'TahunProject', pop: 'Populasi', pel: 'NamaPelanggan', end: 'EndCustomer', seg: 'Segment', nilai: 'NilaiKontrak', lok: 'JumlahLokasi', pic: 'PIC' };
  /** Mode "Perbarui": kolom yang diisi dan berbeda saja. */
  function perubahanUpload(o, k) {
    if (!k) return [];
    var ch = [];
    Object.keys(LABEL_UP).forEach(function (f) { var v = o[f]; if (v === '' || v === undefined || v === null) return; var c = LABEL_UP[f]; if (s(v) !== s(k[c])) ch.push([c, s(k[c]), s(v)]); });
    return ch;
  }
  function periksaSO(so, rows, cariNomor) {
    var ok = {}, err = {}, seenO = {};
    rows.forEach(function (o) { var nk = normKey(o.no); if (o.st !== 'error') ok[nk] = o; });
    rows.forEach(function (o) { var nk = normKey(o.no); if (o.st === 'error' && o.no && !ok[nk] && !err[nk]) err[nk] = o.baris; });
    return so.map(function (r) {
      var x = { baris: r.baris, no: t(r.no), j: t(r.j).toUpperCase(), ono: t(r.ono), lay: t(r.lay), pek: t(r.pek), lok: t(r.lok).replace(/\.0+$/, ''), ket: t(r.ket), err: [] }, nk = normKey(x.no);
      if (!x.no) x.err.push('No. kontrak kosong');
      else if (err[nk]) x.err.push('Kontraknya error di baris ' + err[nk] + ' tab Kontrak, ikut tidak disimpan');
      else if (!ok[nk] && !cariNomor(nk)) x.err.push('No. kontrak tidak ada di tab Kontrak maupun di SKM');
      if (x.j !== 'SO' && x.j !== 'MI') x.err.push('Jenis "' + t(r.j) + '" harus SO atau MI');
      if (!x.ono) x.err.push('No. order kosong');
      else { var on = normKey(x.ono); if (seenO[on]) x.err.push('No. order sama dengan baris ' + seenO[on]); else seenO[on] = x.baris; }
      if (x.lok !== '' && !/^\d+$/.test(x.lok)) x.err.push('Jumlah lokasi harus angka');
      x.st = x.err.length ? 'error' : 'ok'; x.kontrak = ok[nk] || null;
      return x;
    });
  }

  // ------------------------------------------------------------------ import sheet FF format lama (§11.1, F3)
  var KOL_IMPORT = [['no', 'No. kontrak', ['no wo/spk/kl', 'no kontrak', 'nomor kontrak', 'no wo spk kl']], ['judul', 'Judul kontrak', ['judul kontrak', 'judul']],
    ['tahun', 'Tahun project', ['tahun project', 'tahun']], ['pop', 'Populasi', ['populasi', 'pop']], ['end', 'End customer', ['nama pelanggan', 'end customer', 'pelanggan']],
    ['pel', 'Customer (direct)', ['customer', 'nama customer', 'direct customer']], ['seg', 'Segment', ['segment tsat', 'segment', 'seg']], ['nilai', 'Nilai kontrak', ['nilai kontrak', 'nilai']],
    ['pic', 'PIC', ['pic']], ['status', 'Status awal', ['status awal', 'status']], ['ku', 'Kendala umum (lama)', ['kendala umum']], ['detil', 'Kendala detil', ['kendala detil', 'kendala detail']]];
  /** Header file → { field: indeks kolom } (dikenali dari judul; -1 = tidak ada). */
  function petaImport(header) {
    var hs = (header || []).map(hNorm), m = {};
    KOL_IMPORT.forEach(function (x) { var al = x[2].map(hNorm); m[x[0]] = hs.findIndex(function (h) { return al.indexOf(h) >= 0; }); });
    return m;
  }
  /** Usulan arti nilai STATUS AWAL / KENDALA UMUM lama (tabel §11.1). tebak = di luar tabel, perlu dicek. */
  function tebakNilaiLama(v, ref) {
    var u = t(v).toUpperCase().replace(/\s+/g, ' '), ada = function (k) { return ref && ref.T && ref.T[k] && ref.T[k].Aktif; };
    var th = function (k, tebak) { return ada(k) ? { jenis: 'tahap', kode: k, tebak: !!tebak } : { jenis: 'lain' }; };
    if (!u) return { jenis: 'abaikan' };
    if (/PARSIAL/.test(u)) return { jenis: 'parsial' };
    if (/REVISI/.test(u)) return ref && ref.KD && ref.KD.REV_DOKUMEN ? { jenis: 'kendala', kode: 'REV_DOKUMEN' } : { jenis: 'lain' };
    if (/TAKEOUT|SERTIM/.test(u)) { var pt = penutup(ref || { tahap: [] }); return pt ? { jenis: 'tahap', kode: pt.Kode } : { jenis: 'lain' }; }
    if (/BAST DONE/.test(u)) return th('BAST_DONE');
    if (/ON REVIEW/.test(u)) return th('REVIEW_CUST');
    if (/KOMPULIR/.test(u)) return th('KOMPULIR');
    if (/SIRKULIR/.test(u)) return th('SIRKULIR', true);
    if (/REVIEW/.test(u)) return th('REVIEW_CUST', true);
    if (/DRAFT/.test(u)) return th('DRAFTING', true);
    return { jenis: 'lain' };
  }
  /** Nilai unik STATUS AWAL & KENDALA UMUM + PIC + referensi baru, untuk layar pemetaan. */
  function ringkasImport(rows, map, ref) {
    var nilai = {}, pic = {}, refBaru = {};
    var v = function (r, f) { return map[f] >= 0 ? t(r[map[f]]) : ''; };
    rows.forEach(function (r) {
      [v(r, 'status'), v(r, 'ku')].forEach(function (x) { if (!x) return; var k = x.toUpperCase().replace(/\s+/g, ' '); nilai[k] = (nilai[k] || 0) + 1; });
      var p = v(r, 'pic'); if (p) pic[p] = (pic[p] || 0) + 1;
      [['pop', 'populasi', 'Populasi'], ['seg', 'segment', 'Segment']].forEach(function (x) { var val = v(r, x[0]); if (val && !cariRef(ref[x[1]], val)) refBaru[x[2] + ':' + val] = (refBaru[x[2] + ':' + val] || 0) + 1; });
    });
    return { nilai: nilai, pic: pic, refBaru: refBaru };
  }
  /**
   * Periksa baris import. rows: [{baris, r:[sel...]}]. o: {map, nilai{NILAI: {jenis,kode}}, pic{nama: alias}, refBaru{'Populasi:X': true}, ref, cfg,
   *   cariNomor(normKey)}. Hasil per baris: st baru | peringatan | ada | error.
   */
  function periksaImport(rows, o) {
    var seen = {}, ref = o.ref, map = o.map || {};
    return rows.map(function (row) {
      var r = row.r || [], v = function (f) { return map[f] >= 0 ? t(r[map[f]]) : ''; };
      var x = { baris: row.baris, err: [], warn: [], info: [], asal: [], kend: [], parsial: false, st: 'baru' };
      x.no = v('no').replace(/\.+$/, ''); x.judul = v('judul'); x.end = v('end'); x.pel = v('pel'); x.detil = v('detil');
      if (!x.no) { x.err.push('No. kontrak kosong'); x.st = 'error'; return x; }
      var nk = normKey(x.no);
      if (seen[nk]) { x.err.push('Nomor sama dengan baris ' + seen[nk] + ' di file ini'); x.st = 'error'; return x; }
      seen[nk] = row.baris;
      var ada = o.cariNomor ? o.cariNomor(nk) : null;
      if (ada) {
        x.ada = ada; x.st = 'ada';
        x.info.push('Sudah terdaftar sebagai ' + ada.KontrakID + (ada.viaAlias ? ' (lewat nomor lama)' : '') + (ada.lokasi && ada.lokasi !== 'AKTIF' ? ' di arsip ' + ada.lokasi.replace('ARSIP_', '') : '') + ' · dilewati');
        return x;
      }
      if (!x.judul) { x.judul = x.end ? 'Kontrak ' + x.end : x.no; x.warn.push('Judul kosong → diisi "' + x.judul + '", lengkapi saat verifikasi'); }
      x.jenis = tebakJenisDok(x.no);
      x.tahun = v('tahun').replace(/\.0+$/, '');
      if (x.tahun && !/^(19|20)\d\d$/.test(x.tahun)) { x.warn.push('Tahun "' + x.tahun + '" tidak valid, dikosongkan'); x.tahun = ''; }
      var n = bacaRupiah(map.nilai >= 0 ? r[map.nilai] : '');
      if (n.e) { x.warn.push('Nilai "' + v('nilai') + '" tidak terbaca, dikosongkan'); x.nilai = ''; } else x.nilai = n.v;
      [['pop', 'populasi', 'Populasi'], ['seg', 'segment', 'Segment']].forEach(function (q) {
        var val = v(q[0]); x[q[0]] = '';
        if (!val) return;
        var rf = cariRef(ref[q[1]], val);
        if (rf) x[q[0]] = rf.Kode;
        else if ((o.refBaru || {})[q[2] + ':' + val]) { x[q[0]] = val; x.info.push(q[2] + ' baru "' + val + '" ditambahkan ke Referensi'); }
        else x.warn.push(q[2] + ' "' + val + '" belum ada di Referensi, dikosongkan');
      });
      var p = v('pic'); x.pic = p ? t((o.pic || {})[p]) : '';
      if (o.bolehPic === false) { if (p && x.pic !== t(o.alias)) x.warn.push('Kolom PIC diabaikan (butuh izin pic.atur); PIC = Anda'); x.pic = t(o.alias); }
      else if (p && !x.pic) x.warn.push('PIC "' + p + '" tidak dipetakan → tanpa PIC');
      var tahap = null;
      [v('status'), v('ku')].forEach(function (val) {
        if (!val) return;
        var key = val.toUpperCase().replace(/\s+/g, ' '), m = (o.nilai || {})[key] || tebakNilaiLama(key, ref);
        if (m.jenis === 'tahap' && ref.T[m.kode]) { if (!tahap || ref.T[m.kode].Urutan > ref.T[tahap].Urutan) tahap = m.kode; x.asal.push(val + ' → tahap ' + ref.T[m.kode].Label); }
        else if (m.jenis === 'kendala' && ref.KD[m.kode]) { x.kend.push({ Jenis: m.kode, Keterangan: x.detil || val }); x.asal.push(val + ' → kendala ' + ref.KD[m.kode].Label); }
        else if (m.jenis === 'parsial') { x.parsial = true; x.asal.push(val + ' → ditandai BAST parsial'); }
        else if (m.jenis === 'abaikan') x.asal.push(val + ' → diabaikan');
        else { var kl = ref.KD.LAINNYA ? 'LAINNYA' : (ref.kendala.filter(function (k) { return k.Aktif; })[0] || {}).Kode; if (kl) { x.kend.push({ Jenis: kl, Keterangan: val }); x.asal.push(val + ' → kendala ' + ref.KD[kl].Label); } }
      });
      x.tahap = tahap || tahapPertama(ref);
      var dk = {}; x.kend = x.kend.filter(function (k) { if (dk[k.Jenis]) return false; dk[k.Jenis] = 1; return true; });
      if (ref.T[x.tahap] && ref.T[x.tahap].Penutup) {
        x.info.push('Langsung CLOSE saat diimport · tanggal close = tanggal import');
        if (x.kend.length) { x.warn.push('Kendala tidak dibuka karena kontrak langsung CLOSE: ' + x.kend.map(function (k) { return ref.KD[k.Jenis].Label; }).join(', ')); x.kend = []; }
      }
      x.ketBast = x.parsial ? 'BAST parsial (dari data lama): lengkapi cakupan lokasi & BAST berikutnya saat verifikasi' + (x.kend.length || !x.detil ? '' : ' · ' + x.detil) : (x.kend.length ? '' : x.detil);
      x.jc = jenisCustomer(x.pel, x.end);
      if (!x.pel) x.info.push('Customer kosong → jenis customer BELUM TERDEFINISI');
      x.doc = dokDefault(x.jc, o.cfg);
      x.st = x.err.length ? 'error' : x.warn.length ? 'peringatan' : 'baru';
      return x;
    });
  }
  /** Data operasi kontrak.buat untuk satu baris hasil periksaImport. */
  function dataImport(x, file) {
    return { f: { NoKontrak: x.no, JudulKontrak: x.judul, JenisDok: x.jenis, TahunProject: x.tahun, Populasi: x.pop, NamaPelanggan: x.pel, EndCustomer: x.end,
                  Segment: x.seg, NilaiKontrak: x.nilai, PIC: x.pic },
             orders: [], dokTagih: x.doc, tahapAwal: x.tahap, ketBast: x.ketBast, kendala: x.kend, verifikasi: true, sumber: 'IMPORT',
             catatan: 'import data lama ' + file + ' baris ' + x.baris + (x.asal.length ? ' (' + x.asal.join('; ') + ')' : '') };
  }

  return {
    KOL_IMPORT: KOL_IMPORT, petaImport: petaImport, tebakNilaiLama: tebakNilaiLama, ringkasImport: ringkasImport, periksaImport: periksaImport, dataImport: dataImport,
    s: s, t: t, bool: bool, num: num, salin: salin, galat: galat, normKey: normKey, normCust: normCust, jenisCustomer: jenisCustomer, LABEL_JC: LABEL_JC,
    dokDefault: dokDefault, siapkanRef: siapkanRef, tahapPertama: tahapPertama, penutup: penutup, bastClose: bastClose, hidup: hidup, cakupan: cakupan,
    statusKontrak: statusKontrak, tahapKontrak: tahapKontrak, bastOpen: bastOpen, hariSejak: hariSejak, bucket: bucket, kendalaAktif: kendalaAktif,
    evalPush: evalPush, updateSI: updateSI, jenisArsip: jenisArsip, arsipTulis: arsipTulis, uicKendala: uicKendala, LABEL_ARSIP: LABEL_ARSIP, tglTampil: tglTampil, tglIsi: tglIsi, teksOrder: teksOrder, KODE_BAST_DONE: KODE_BAST_DONE, LABEL_TANPA_BAST: LABEL_TANPA_BAST, kendalaUtama: kendalaUtama, FIELD_WAJIB_AWAL: FIELD_WAJIB_AWAL, celahAturan: celahAturan, turunan: turunan, terapkanTurunan: terapkanTurunan, KOL_TURUNAN: KOL_TURUNAN, fieldKurang: fieldKurang,
    bacaRupiah: bacaRupiah, bacaTanggal: bacaTanggal, tebakJenisDok: tebakJenisDok, FIELD_KONTRAK: FIELD_KONTRAK, LABEL: LABEL,
    jalankan: jalankan, beda: beda, KUNCI_TAB: KUNCI_TAB, TAB_BUNDLE: TAB_BUNDLE,
    KOL_UPLOAD: KOL_UPLOAD, KOL_SO: KOL_SO, pecahNomor: pecahNomor, petaKolom: petaKolom, barisDariAoa: barisDariAoa, periksaUpload: periksaUpload, perubahanUpload: perubahanUpload, periksaSO: periksaSO
  };
})();
if (typeof module !== 'undefined') module.exports = KD;
/**
 * SKD: aturan sinkron ke sheet unit (§8), fungsi murni — dipakai server (Cek saja / Update) dan browser (wizard).
 */
var SKD = (function () {
  function s(v) { return v === undefined || v === null ? '' : String(v); }
  function t(v) { return s(v).trim(); }
  /** Judul header dibandingkan tanpa peduli huruf besar/kecil, spasi, dan tanda baca (§8.3). */
  var TIDAK_ADA = '__TIDAK_ADA__';   // terjemahan khusus: nilai SKM ini tidak tersedia di daftar sheet → tidak ditulis (F4a.1)
  function normHeader(v) { return s(v).normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]+/g, ''); }
  function normKey(x) { return s(x).normalize('NFKC').toUpperCase().replace(/[‐-―−]/g, '-').replace(/\s+/g, '').replace(/\.+$/, ''); }
  function huruf(c) { var r = ''; while (c > 0) { var m = (c - 1) % 26; r = String.fromCharCode(65 + m) + r; c = Math.floor((c - 1) / 26); } return r; }

  // field, arah, label, alias header bawaan
  var FIELD = [
    ['KUNCI', 'KUNCI', 'No. kontrak (kunci)', ['NO KONTRAK', 'NOMOR KONTRAK', 'NO KL', 'NO WO/SPK/KL', 'NOMOR KL', 'NO WO SPK KL', 'NO. KONTRAK']],
    ['UIC', 'TULIS', 'UIC (unit penanggung jawab)', ['UIC', 'UIC FF']],
    ['UPDATE_SI', 'TULIS', 'UPDATE SI (kendala atau tahap; update detil)', ['UPDATE SI', 'UPDATE SI FF', 'KENDALA UMUM', 'STATUS BAST FF', 'STATUS BAST']],
    // field lama (sebelum F4a.2): tidak ditawarkan lagi di wizard; pemetaan lama diubah/dibuang saat setup()
    ['KENDALA_UMUM', 'TULIS', 'Kendala Umum', [], 1],
    ['KENDALA_DETIL', 'TULIS', 'Kendala Detil', [], 1],
    ['TAHAP', 'TULIS', 'Tahap', [], 1],
    ['TGL_UPDATE', 'TULIS', 'Tanggal update', [], 1],
    ['PIC', 'TULIS', 'PIC', [], 1],
    ['NO_BAST', 'TULIS', 'No. dokumen BAST/BAA', [], 1],
    ['DOK_TAGIH', 'TULIS', 'Dokumen tagih (BAST/BAA)', [], 1],
    ['PARSIAL', 'TULIS', 'Info parsial', [], 1],
    ['PELANGGAN', 'BACA', 'Customer', ['NAMA CUSTOMER', 'CUSTOMER', 'NAMA PELANGGAN', 'PELANGGAN']],
    ['END_CUSTOMER', 'BACA', 'End customer', ['END CUSTOMER', 'END USER']],
    ['JUDUL', 'BACA', 'Judul', ['JUDUL', 'JUDUL KONTRAK', 'NAMA LAYANAN']],
    ['NILAI', 'BACA', 'Nilai kontrak', ['NILAI KONTRAK', 'NILAI']],
    ['TAHUN', 'BACA', 'Tahun', ['TAHUN', 'TAHUN PROJECT']],
    ['POPULASI', 'BACA', 'Populasi', [], 1],
    ['SEGMENT', 'BACA', 'Segment', [], 1],
    ['NO_ORDER', 'BACA', 'No. SO/MI', ['NO SO', 'NO ORDER', 'SO', 'NO MI']],
    ['JUMLAH_LOKASI', 'BACA', 'Jumlah lokasi', [], 1],
    ['KET_UPDATE', 'BACA', 'Keterangan update terakhir', []]
  ];
  function infoField(f) {
    if (f.indexOf('TGL_TAHAP:') === 0) return ['TULIS', 'Tanggal masuk tahap ' + f.slice(10), [], 1];
    if (f.indexOf('INFO:') === 0) return ['BACA', 'Info · ' + f.slice(5), []];
    var x = FIELD.filter(function (r) { return r[0] === f; })[0];
    return x ? [x[1], x[2], x[3], x[4] || 0] : ['BACA', f, []];
  }
  /** Field yang sudah tidak dipakai sejak F4a.2 (dibuang dari pemetaan saat setup()). */
  function fieldLama(f) { return !!infoField(f)[3]; }
  function arahField(f) { return infoField(f)[0]; }

  /** Usulan pemetaan dari satu baris header: { field: indeks kolom (1-based) }. */
  function sarankan(header) {
    var hs = (header || []).map(normHeader), out = {};
    FIELD.forEach(function (f) {
      if (f[4]) return;
      var al = f[3].map(normHeader);
      for (var i = 0; i < hs.length; i++) if (hs[i] && al.indexOf(hs[i]) >= 0) { out[f[0]] = i + 1; break; }
    });
    return out;
  }
  /** Baris header (1-based) di antara baris teratas: baris pertama yang memuat judul kunci tepat sekali. */
  function cariBarisHeader(rows, judulKunci, aliasKunci) {
    var cari = [normHeader(judulKunci)].concat((aliasKunci || []).map(normHeader)).filter(Boolean);
    for (var r = 0; r < (rows || []).length; r++) {
      var n = (rows[r] || []).filter(function (v) { return cari.indexOf(normHeader(v)) >= 0; }).length;
      if (n === 1) return r + 1;
    }
    return 0;
  }
  /**
   * Posisi setiap kolom terpetakan di baris header, berdasarkan JUDUL (bukan huruf).
   * kolom: [{Field, Arah, JudulHeader, AliasHeader}]. Hasil: {pos: {field: c}, err: [], warn: []}
   * KUNCI/TULIS yang hilang atau ganda → err (tab dilewati, tidak menebak). BACA yang hilang → warn.
   */
  function petakan(header, kolom) {
    var hs = (header || []).map(normHeader), out = { pos: {}, err: [], warn: [] };
    (kolom || []).forEach(function (k) {
      var cari = [normHeader(k.JudulHeader)].concat(s(k.AliasHeader).split(',').map(normHeader)).filter(Boolean), cs = [];
      hs.forEach(function (h, i) { if (h && cari.indexOf(h) >= 0) cs.push(i + 1); });
      if (cs.length === 1) { out.pos[k.Field] = cs[0]; return; }
      var pesan = cs.length ? 'Header "' + k.JudulHeader + '" ditemukan lebih dari sekali (kolom ' + cs.map(huruf).join(', ') + ')' : 'Header "' + k.JudulHeader + '" tidak ditemukan';
      (k.Arah === 'BACA' ? out.warn : out.err).push(pesan + ' · ' + infoField(k.Field)[1]);
    });
    return out;
  }
  /** Aturan wizard §8.4: kunci wajib, minimal satu TULIS, satu header untuk satu field KUNCI/TULIS, TULIS ≠ kunci/BACA. */
  function validasi(kolom) {
    var e = [], k = kolom || [], by = {};
    if (!k.some(function (x) { return x.Arah === 'KUNCI' && t(x.JudulHeader); })) e.push('Kolom kunci (no. kontrak) wajib dipilih.');
    if (!k.some(function (x) { return x.Arah === 'TULIS' && t(x.JudulHeader); })) e.push('Pilih minimal satu kolom TULIS.');
    k.forEach(function (x) { if (!t(x.JudulHeader)) return; var h = normHeader(x.JudulHeader); (by[h] = by[h] || []).push(x); });
    Object.keys(by).forEach(function (h) {
      var xs = by[h], tk = xs.filter(function (x) { return x.Arah !== 'BACA'; });
      if (tk.length > 1) e.push('Header "' + xs[0].JudulHeader + '" dipakai oleh lebih dari satu field (' + tk.map(function (x) { return infoField(x.Field)[1]; }).join(', ') + '). Satu kolom hanya boleh untuk satu field.');
      if (xs.some(function (x) { return x.Arah === 'TULIS'; }) && xs.some(function (x) { return x.Arah === 'BACA' || x.Arah === 'KUNCI'; }))
        e.push('Header "' + xs[0].JudulHeader + '" dipakai untuk TULIS sekaligus kunci/BACA. Pilih kolom lain.');
    });
    var f = {}; k.forEach(function (x) { if (f[x.Field]) e.push('Field ' + infoField(x.Field)[1] + ' dipetakan dua kali.'); f[x.Field] = 1; });
    return e;
  }

  // ---------------- tab bulanan (ModeTab TERBARU, §8.3)
  var BULAN = { JAN: 1, JANUARI: 1, JANUARY: 1, FEB: 2, FEBRUARI: 2, FEBRUARY: 2, MAR: 3, MARET: 3, MARCH: 3, APR: 4, APRIL: 4, MEI: 5, MAY: 5, JUN: 6, JUNI: 6, JUNE: 6,
    JUL: 7, JULI: 7, JULY: 7, AGU: 8, AGS: 8, AGT: 8, AGUSTUS: 8, AUG: 8, AUGUST: 8, SEP: 9, SEPT: 9, SEPTEMBER: 9, OKT: 10, OKTOBER: 10, OCT: 10, OCTOBER: 10,
    NOV: 11, NOVEMBER: 11, DES: 12, DESEMBER: 12, DEC: 12, DECEMBER: 12 };
  /** Pola nama tab: MMM/MMMM (nama bulan), MM (angka), YYYY, YY. Contoh "MMM YYYY" → NOV 2026. */
  function polaRegex(pola) {
    var p = s(pola).trim(), re = '', urut = [], i = 0;
    while (i < p.length) {
      if (/^MMMM?/i.test(p.slice(i)) && p.slice(i, i + 3).toUpperCase() === 'MMM') { var len = p.slice(i, i + 4).toUpperCase() === 'MMMM' ? 4 : 3; re += '([A-Za-z]{3,9})'; urut.push('bln'); i += len; }
      else if (p.slice(i, i + 2).toUpperCase() === 'MM') { re += '(\\d{1,2})'; urut.push('bln#'); i += 2; }
      else if (p.slice(i, i + 4).toUpperCase() === 'YYYY') { re += '(\\d{4})'; urut.push('thn'); i += 4; }
      else if (p.slice(i, i + 2).toUpperCase() === 'YY') { re += '(\\d{2})'; urut.push('thn2'); i += 2; }
      else if (/\s/.test(p[i])) { re += '\\s*'; i++; }
      else { re += p[i].replace(/[.*+?^${}()|[\]\\\/-]/g, '\\$&'); i++; }
    }
    return { re: new RegExp('^\\s*' + re + '\\s*$', 'i'), urut: urut };
  }
  /** Tab yang cocok dengan pola, beserta tahun & bulannya. */
  function tabCocok(tabs, pola) {
    var p = polaRegex(pola), out = [];
    (tabs || []).forEach(function (nama, idx) {
      var m = s(nama).match(p.re); if (!m) return;
      var y = 0, b = 0, ok = true;
      p.urut.forEach(function (u, i) {
        var v = m[i + 1];
        if (u === 'bln') { b = BULAN[v.toUpperCase()] || 0; if (!b) ok = false; }
        else if (u === 'bln#') { b = +v; if (b < 1 || b > 12) ok = false; }
        else if (u === 'thn') y = +v; else if (u === 'thn2') y = 2000 + (+v);
      });
      if (ok) out.push({ nama: nama, y: y, m: b, idx: idx });
    });
    return out;
  }
  /** Tab yang dipakai: FIXED → nama tab; TERBARU → bulan terbaru dari nama (atau tab cocok paling kanan). */
  function pilihTab(tabs, target) {
    if (target.ModeTab !== 'TERBARU') return (tabs || []).indexOf(target.TabNama) >= 0 ? target.TabNama : '';
    var c = tabCocok(tabs, target.TabNama);
    if (!c.length) return '';
    if (target.CaraTerbaru === 'POSISI_TERAKHIR') return c[c.length - 1].nama;
    c.sort(function (a, b) { return (a.y * 13 + a.m) - (b.y * 13 + b.m) || a.idx - b.idx; });
    return c[c.length - 1].nama;
  }

  // ---------------- nilai yang ditulis
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  /** 'yyyy-MM-dd…' → teks sesuai format (dd/MM/yyyy, dd-MMM-yyyy, yyyy-MM-dd). */
  function fmtTanggal(tgl, fmt) {
    var m = s(tgl).match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return '';
    var f = s(fmt) || 'dd/MM/yyyy';
    return f.replace('yyyy', m[1]).replace('MMM', BLN[+m[2] - 1]).replace('MM', m[2]).replace('dd', m[3]);
  }
  function hidup(r) { return (r || []).filter(function (x) { return s(x.Dihapus).toUpperCase() !== 'TRUE'; }); }
  /** Nilai satu field TULIS untuk satu kontrak (sama untuk semua target, §8.4). null = jangan tulis (alarm). */
  function nilaiField(b, field, ref, o) {
    o = o || {};
    var k = b.k, bast = hidup(b.bast).slice().sort(function (x, y) { return Number(x.Urutan) - Number(y.Urutan); });
    if (field === 'UPDATE_SI') return k.KendalaUmum ? s(k.KendalaUmum) + (t(k.KendalaDetil) ? '; ' + t(k.KendalaDetil) : '') : null;   // F4a.2: "Kendala/Tahap; Update detil"
    if (field === 'KENDALA_UMUM') return k.KendalaUmum ? s(k.KendalaUmum) : null;
    if (field === 'KENDALA_DETIL') return s(k.KendalaDetil);
    if (field === 'TAHAP') { var tt = ref && ref.T && ref.T[k.TahapKontrak]; return tt ? tt.Label : s(k.TahapKontrak); }
    if (field === 'PIC') return s(k.PIC);
    if (field === 'UIC') return s(k.UIC);
    if (field === 'DOK_TAGIH') return bast.length ? s(bast[bast.length - 1].DokTagih) : '';
    if (field === 'NO_BAST') return bast.map(function (x) { return t(x.NoDokBAST); }).filter(Boolean).join(', ');
    if (field === 'PARSIAL') {
      var lok = Number(k.JumlahLokasi) || 0;
      if (bast.length < 2 && !lok) return '';
      var cl = bast.filter(function (x) { return ref && ref.T && ref.T[x.KodeTahap] && ref.T[x.KodeTahap].Penutup; });
      var cak = cl.reduce(function (a, x) { return a + (Number(x.CakupanLokasi) || (bast.length === 1 ? lok : 0)); }, 0);
      return cl.length + '/' + bast.length + ' BAST' + (lok ? ' · ' + cak + '/' + lok + ' lokasi' : '');
    }
    if (field.indexOf('TGL_TAHAP:') === 0) {
      var kode = field.slice(10), rw = (o.riwayat || []).filter(function (r) { return r.KontrakID === k.KontrakID && r.KodeTahap === kode; }).map(function (r) { return s(r.Masuk); }).sort();
      return rw.length ? fmtTanggal(rw[rw.length - 1], o.fmtTgl) : '';
    }
    return '';
  }
  /** Sel kunci berisi lebih dari satu nomor kontrak? (pisah baris baru, koma, titik koma, atau " / "). */
  function multiNomor(raw) {
    var p = s(raw).split(/\n|;|,|\s+\/\s+/).map(t).filter(function (x) { return x.length >= 5 && /\d/.test(x); });
    return p.length > 1;
  }

  /**
   * Rencana Cek saja / Update untuk satu tab (§8.1, §8.5).
   * o: {baris: [{r, kunci, sel: {field: {v, formula}}}], tulis: [field...], cari(normKey) → {status: AKTIF|ARSIP|DIARSIPKAN, bundle?} | null,
   *     jejak: {'normKey|field': nilai}, ref, riwayat, fmtTgl, hariIni ('yyyy-MM-dd'),
   *     terjemah: {field: {nilaiSKM: nilaiSheet}} (F4a.1), luar: [{r, kunci, fv}] baris di luar filter}
   * Hasil: {rows: [{r, raw, kid, st, sel: [{field, now, next, act, why}]}], tulis: [{r, field, v, kid, nk, now}], alarm: [...], n: {...}}
   */
  function rencana(o) {
    var out = { rows: [], tulis: [], alarm: [], n: { baris: 0, cocok: 0, tulis: 0, sama: 0, selesai: 0, luar: 0, formula: 0, baru: 0, multi: 0, arsip: 0, verif: 0, terjemah: 0, tidakAda: 0, barisTidakAda: 0, diluarFilter: (o.luar || []).length } };
    // kontrak yang masih punya baris milik FF di sheet ini (mis. periode tagih lain) tidak dianggap pindah unit
    var diFF = {}; (o.baris || []).forEach(function (b) { var h0 = o.cari(normKey(b.kunci)); if (h0 && h0.bundle) diFF[h0.bundle.k.KontrakID] = 1; });
    (o.luar || []).forEach(function (x) { var h = o.cari(normKey(x.kunci)); if (h && h.status === 'AKTIF' && s(h.bundle.k.StatusKontrak) !== 'CLOSE' && !h.arsip && !diFF[h.bundle.k.KontrakID]) out.alarm.push({ j: 'PINDAH_UIC', r: x.r, kid: h.bundle.k.KontrakID, txt: h.bundle.k.NoKontrak + ': di sheet ini tertulis "' + t(x.fv) + '" (bukan milik FF). Tidak diupdate SKM.' }); });
    var fields = (o.tulis || []).filter(function (f) { return f !== 'TGL_UPDATE'; }), adaTgl = (o.tulis || []).indexOf('TGL_UPDATE') >= 0;
    (o.baris || []).forEach(function (b) {
      var raw = t(b.kunci); if (!raw) return;
      out.n.baris++;
      var row = { r: b.r, raw: raw, sel: [], st: '' };
      if (multiNomor(raw)) { row.st = 'MULTI'; out.n.multi++; out.alarm.push({ j: 'MULTI_NOMOR', r: b.r, txt: 'Sel kunci berisi lebih dari satu nomor: "' + raw + '". Baris ini tidak ditulis.' }); out.rows.push(row); return; }
      if (!/\d/.test(raw)) { row.st = 'BUKAN'; out.rows.push(row); return; }
      var nk = normKey(raw), hit = o.cari(nk);
      if (!hit) { row.st = 'BARU'; out.n.baru++; out.rows.push(row); return; }
      row.kid = hit.kid || (hit.bundle && hit.bundle.k.KontrakID);
      if (hit.status !== 'AKTIF') { row.st = hit.status; out.n.arsip++; out.rows.push(row); return; }
      out.n.cocok++;
      var k = hit.bundle.k, close = s(k.StatusKontrak) === 'CLOSE', arsip = !!hit.arsip, nkK = s(k.NoKontrakNorm) || nk;
      if (s(k.PerluVerifikasi).toUpperCase() === 'TRUE') { row.st = 'VERIF'; out.n.verif++; out.rows.push(row); return; }   // data belum diverifikasi PIC: belum dikirim ke sheet unit
      fields.forEach(function (f) {
        var cur = (b.sel || {})[f] || {}, now = t(cur.v), asli = nilaiField(hit.bundle, f, o.ref, o), tj = (o.terjemah || {})[f], next = asli;
        var tidakAda = !!(asli !== null && tj && tj[asli] === TIDAK_ADA);
        if (asli !== null && tj && !tidakAda) next = Object.prototype.hasOwnProperty.call(tj, asli) && t(tj[asli]) ? t(tj[asli]) : undefined;
        var jj = (o.jejak || {})[nkK + '|' + f], c = { field: f, now: now, next: next === undefined ? asli : next };
        if (tj && asli !== null && asli !== next) c.asli = asli;
        if (tidakAda) { c.act = 'TIDAK_ADA'; c.next = now; c.asli = asli; out.n.tidakAda++; }   // nilai SKM memang tidak ada di daftar sheet: sel dibiarkan, bukan alarm
        else if (next === undefined) { c.act = 'TANPA_TERJEMAH'; out.n.terjemah++; out.alarm.push({ j: 'TANPA_TERJEMAH', r: b.r, kid: row.kid, txt: 'Nilai SKM "' + asli + '" belum punya terjemahan untuk ' + infoField(f)[1] + ' di sheet ini. Tidak ditulis; tambahkan di Pemetaan › Terjemahan nilai.' }); }
        else if (next === null) { c.act = 'TANPA_ATURAN'; out.alarm.push({ j: 'TANPA_ATURAN', r: b.r, kid: row.kid, txt: k.NoKontrak + ': tidak ada aturan Nilai Push yang cocok; ' + infoField(f)[1] + ' tidak ditulis.' }); }
        else if (cur.formula) { c.act = 'FORMULA'; out.n.formula++; out.alarm.push({ j: 'FORMULA', r: b.r, kid: row.kid, txt: 'Sel ' + infoField(f)[1] + ' baris ' + b.r + ' berisi rumus. Tidak ditimpa.' }); }
        else if ((close || arsip) && jj !== undefined && jj === now && jj === next) c.act = arsip ? 'ARSIP_DITULIS' : 'SELESAI';
        else if (jj !== undefined && now !== jj && next === jj) { c.act = 'LUAR'; out.n.luar++; out.alarm.push({ j: 'DIUBAH_LUAR', r: b.r, kid: row.kid, txt: infoField(f)[1] + ' ' + k.NoKontrak + ' diubah di luar SKM: "' + jj + '" → "' + now + '". Tidak ditimpa sampai status di SKM berubah.' }); }
        else if (now === next) c.act = 'SAMA';
        else { c.act = 'TULIS'; if (jj !== undefined && now !== jj) c.why = 'status di SKM berubah · update FF menang'; }
        row.sel.push(c);
      });
      var adaTulis = row.sel.some(function (c) { return c.act === 'TULIS'; });
      if (adaTgl) { var cur2 = (b.sel || {}).TGL_UPDATE || {}, nowT = t(cur2.v); row.sel.push({ field: 'TGL_UPDATE', now: nowT, next: adaTulis && !cur2.formula ? fmtTanggal(o.hariIni, o.fmtTgl) : nowT, act: adaTulis && !cur2.formula ? 'TULIS' : 'SAMA' }); }
      row.sel.forEach(function (c) { if (c.act === 'TULIS') out.tulis.push({ r: b.r, field: c.field, v: c.next, now: c.now, kid: row.kid, nk: nkK, no: k.NoKontrak }); });
      var acts = row.sel.map(function (c) { return c.act; });
      row.st = acts.indexOf('TULIS') >= 0 ? 'TULIS' : acts.indexOf('TANPA_TERJEMAH') >= 0 ? 'TANPA_TERJEMAH' : acts.indexOf('LUAR') >= 0 ? 'LUAR' : acts.indexOf('FORMULA') >= 0 ? 'FORMULA' : acts.indexOf('TANPA_ATURAN') >= 0 ? 'TANPA_ATURAN' : acts.indexOf('TIDAK_ADA') >= 0 ? 'TIDAK_ADA' : acts.indexOf('SELESAI') >= 0 ? 'SELESAI' : acts.indexOf('ARSIP_DITULIS') >= 0 ? 'ARSIP_DITULIS' : 'SAMA';
      if (row.st === 'SAMA') out.n.sama++; if (row.st === 'TIDAK_ADA') out.n.barisTidakAda++; if (row.st === 'SELESAI' || row.st === 'ARSIP_DITULIS') out.n.selesai++;
      out.rows.push(row);
    });
    out.n.tulis = out.tulis.length;
    return out;
  }

  return { TIDAK_ADA: TIDAK_ADA, fieldLama: fieldLama, normHeader: normHeader, normKey: normKey, huruf: huruf, FIELD: FIELD, infoField: infoField, arahField: arahField, sarankan: sarankan,
           cariBarisHeader: cariBarisHeader, petakan: petakan, validasi: validasi, polaRegex: polaRegex, tabCocok: tabCocok, pilihTab: pilihTab,
           fmtTanggal: fmtTanggal, nilaiField: nilaiField, multiNomor: multiNomor, rencana: rencana };
})();
if (typeof module !== 'undefined') module.exports = SKD;

// ===== 10_Domain.js =====
/**
 * Domain: aturan bisnis berupa fungsi murni (tanpa Google API) supaya bisa diuji dengan node --test.
 */
var Domain = (function () {

  function bool(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
  function num(v, d) { var n = Number(v); return isFinite(n) && String(v) !== '' ? n : (d === undefined ? 0 : d); }

  // ---------- username & password ----------
  function normUsername(u) { return String(u == null ? '' : u).trim().toLowerCase(); }

  function cekUsername(u) {
    u = normUsername(u);
    if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(u)) {
      return 'Username 3–32 karakter: huruf, angka, titik, garis bawah, atau strip, dan diawali huruf/angka.';
    }
    return '';
  }

  /** Mengembalikan daftar pelanggaran (kosong = valid). */
  function cekPassword(pw, opt) {
    opt = opt || {};
    var min = num(opt.min, 8), e = [];
    pw = String(pw == null ? '' : pw);
    if (pw.length < min) e.push('Minimal ' + min + ' karakter');
    if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) e.push('Harus berisi huruf dan angka');
    if (opt.samaDenganLama) e.push('Harus berbeda dari password lama');
    return e;
  }

  var CHARSET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  /** Password acak "xxx-xxx-xxx" dari deret bilangan acak 0..255 (sumber acak disediakan pemanggil). */
  function passwordAcak(bytes) {
    var s = '';
    for (var i = 0; i < 9; i++) {
      if (i && i % 3 === 0) s += '-';
      s += CHARSET[bytes[i] % CHARSET.length];
    }
    if (!/\d/.test(s)) s = s.slice(0, 10) + '7';          // jamin ada angka
    if (!/[A-Za-z]/.test(s)) s = 'k' + s.slice(1);         // jamin ada huruf
    return s;
  }

  // ---------- role & izin ----------
  function parseIzin(str) {
    return String(str || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  }
  /** rows Ref_Role → { ROLE: [izin] } */
  function petaRole(rows) {
    var m = {};
    (rows || []).forEach(function (r) { if (r.Role) m[r.Role] = parseIzin(r.Izin); });
    return m;
  }
  /** Izin efektif = izin role + izin tambahan milik user (Users.IzinTambahan). */
  function izinUser(user, peta) {
    var a = (peta && user && peta[user.Role]) ? peta[user.Role].slice() : [];
    parseIzin(user && user.IzinTambahan).forEach(function (i) { if (a.indexOf(i) < 0) a.push(i); });
    return a;
  }

  function jumlahAdminAktif(users, peta) {
    return (users || []).filter(function (u) {
      return bool(u.Aktif) && (peta[u.Role] || []).indexOf('user.kelola') >= 0;
    }).length;
  }

  /**
   * Apakah perubahan ini membuat tidak ada lagi admin aktif dengan user.kelola?
   * perubahan: { username, role?, aktif?, hapus? } dan/atau { petaBaru }.
   */
  function hilangkanAdminTerakhir(users, peta, perubahan) {
    perubahan = perubahan || {};
    var p2 = perubahan.petaBaru || peta;
    var u2 = (users || []).map(function (u) {
      if (u.Username !== perubahan.username) return u;
      if (perubahan.hapus) return null;
      var c = {}; for (var k in u) c[k] = u[k];
      if (perubahan.role !== undefined) c.Role = perubahan.role;
      if (perubahan.aktif !== undefined) c.Aktif = perubahan.aktif;
      return c;
    }).filter(Boolean);
    return jumlahAdminAktif(users, peta) > 0 && jumlahAdminAktif(u2, p2) === 0;
  }

  /** Validasi peta role baru terhadap katalog izin. */
  function cekPetaRole(peta, katalog) {
    var e = [], valid = katalog.map(function (x) { return x[0]; });
    Object.keys(peta).forEach(function (r) {
      if (!/^[A-Z][A-Z0-9_]{1,31}$/.test(r)) e.push('Nama role "' + r + '" tidak valid (huruf kapital, angka, garis bawah).');
      (peta[r] || []).forEach(function (i) { if (valid.indexOf(i) < 0) e.push('Izin "' + i + '" tidak dikenal.'); });
    });
    return e;
  }

  // ---------- login & kunci akun ----------
  function terkunci(user, nowMs) {
    var t = num(user.TerkunciSampai, 0);
    return t > nowMs ? t : 0;
  }
  /** Setelah password salah. Mengembalikan nilai baru untuk kolom GagalLogin & TerkunciSampai. */
  function catatGagal(user, nowMs, maks, kunciMenit) {
    var g = num(user.GagalLogin, 0) + 1;
    if (g >= maks) return { GagalLogin: 0, TerkunciSampai: String(nowMs + kunciMenit * 60000), terkunci: true, sisa: 0 };
    return { GagalLogin: String(g), TerkunciSampai: '', terkunci: false, sisa: maks - g };
  }

  /** Status tampilan user. */
  function statusUser(user, nowMs) {
    if (!bool(user.Aktif)) return 'NONAKTIF';
    if (terkunci(user, nowMs)) return 'TERKUNCI';
    if (bool(user.WajibGantiPassword)) return 'WAJIB_GANTI';
    return 'AKTIF';
  }

  /** Hapus hanya untuk user yang belum pernah login dan belum pernah beraktivitas (§6.1). */
  function bolehHapus(user) { return !bool(user.PunyaAktivitas) && !String(user.LoginTerakhir || ''); }

  // ---------- migrasi skema (hanya menambah) ----------
  /**
   * skema: { Tab: [kolom...] }, kondisi: { Tab: [header yang sudah ada] } (tab tidak ada = undefined).
   * Mengembalikan langkah: buatTab / tambahKolom. Tidak pernah menghapus atau mengganti urutan.
   */
  function rencanaMigrasi(skema, kondisi) {
    var langkah = [];
    Object.keys(skema).forEach(function (tab) {
      var ada = kondisi[tab];
      if (!ada) { langkah.push({ op: 'buatTab', tab: tab, kolom: skema[tab].slice() }); return; }
      var kurang = skema[tab].filter(function (c) { return ada.indexOf(c) < 0; });
      if (kurang.length) langkah.push({ op: 'tambahKolom', tab: tab, kolom: kurang });
    });
    return langkah;
  }

  return {
    bool: bool, num: num, normUsername: normUsername, cekUsername: cekUsername, cekPassword: cekPassword,
    passwordAcak: passwordAcak, parseIzin: parseIzin, petaRole: petaRole, izinUser: izinUser,
    jumlahAdminAktif: jumlahAdminAktif, hilangkanAdminTerakhir: hilangkanAdminTerakhir, cekPetaRole: cekPetaRole,
    terkunci: terkunci, catatGagal: catatGagal, statusUser: statusUser, bolehHapus: bolehHapus,
    rencanaMigrasi: rencanaMigrasi
  };
})();

// ===== 20_Repo.js =====
/**
 * Repo: SATU-SATUNYA modul yang menyentuh database (§3.4, §4.3). Semua nilai disimpan sebagai teks (format sel "@").
 *
 * File:
 *   SKM_DB              tab kecil (Users, Ref_*, Config, _Meta) + tab besar data aktif (Kontrak, BAST, …) + Indeks semua kontrak
 *   SKM_ARSIP_<tahun>   kontrak CLOSE yang dipindah (tab sama dengan tab besar data kontrak)
 *   SKM_LOG_<tahun>     satu tab per bulan: Log-<yyyy-mm>
 *
 * Tab kecil: dibaca utuh lalu di-cache (diperbarui setelah menulis).
 * Tab besar: TIDAK dibaca utuh per permintaan. Nomor baris dicari lewat indeks (kunci → baris) di cache; satu baris dibaca/ditulis.
 */
var Repo = (function () {

  var KOL_LOG = ['Timestamp', 'Username', 'Aksi', 'Entitas', 'EntitasID', 'Field', 'NilaiLama', 'NilaiBaru', 'Catatan', 'Hasil'];
  var KOL_DATA = {
    Kontrak: ['KontrakID', 'NoKontrak', 'NoKontrakNorm', 'JenisDok', 'TahunProject', 'Populasi', 'NamaPelanggan', 'EndCustomer', 'JudulKontrak', 'Segment',
      'NilaiKontrak', 'JumlahLokasi', 'PIC', 'JenisCustomer', 'TahapKontrak', 'StatusKontrak', 'SisaLokasi', 'KendalaUmum', 'KendalaDetil', 'TglStatusBerubah',
      'TglClose', 'PerluVerifikasi', 'Arsip', 'AlasanArsip', 'SumberAwal', 'CreatedAt', 'CreatedBy', 'UpdatedAt', 'UpdatedBy', 'Version', 'UIC', 'InfoSumber', 'UpdateDetil', 'SOBelum', 'JenisArsip'],
    OrderInternal: ['OrderID', 'KontrakID', 'JenisOrder', 'NoOrder', 'NoOrderNorm', 'JenisLayanan', 'JenisPekerjaan', 'JumlahLokasi', 'Keterangan', 'Dihapus',
      'CreatedAt', 'CreatedBy', 'UpdatedAt', 'UpdatedBy', 'Version'],
    BAST: ['BASTID', 'KontrakID', 'Urutan', 'DokTagih', 'KodeTahap', 'Siklus', 'CakupanOrder', 'CakupanLokasi', 'DaftarLokasi', 'NoDokBAST', 'TglTahapMulai',
      'Keterangan', 'Status', 'Dihapus', 'CreatedAt', 'CreatedBy', 'UpdatedAt', 'UpdatedBy', 'Version', 'TglBastDone', 'TglSertimAR', 'PenerimaAR'],   // F4b.1
    RiwayatTahap: ['BASTID', 'KontrakID', 'Siklus', 'KodeTahap', 'Masuk', 'Oleh', 'Keterangan'],
    Kendala: ['KendalaID', 'BASTID', 'KontrakID', 'Jenis', 'Keterangan', 'Status', 'Mulai', 'DibuatOleh', 'Selesai', 'DiselesaikanOleh', 'CatatanSelesai', 'Version']
  };
  var REF = ['Kode', 'Label', 'Aktif', 'Urutan', 'UpdatedAt', 'UpdatedBy'];
  // Skema SKM_DB versi terbaru. Migrasi hanya MENAMBAH tab/kolom (§3.3).
  var SKEMA_TAB = {
    _Meta: ['Key', 'Nilai'],
    Users: ['Username', 'Nama', 'AliasPIC', 'Role', 'PasswordHash', 'Salt', 'Aktif', 'WajibGantiPassword', 'GagalLogin',
            'TerkunciSampai', 'LoginTerakhir', 'PunyaAktivitas', 'SesiVersi', 'CreatedAt', 'CreatedBy', 'UpdatedAt', 'UpdatedBy', 'Version', 'IzinTambahan'],
    Ref_Role: ['Role', 'Izin', 'UpdatedAt', 'UpdatedBy'],
    Config: ['Key', 'Nilai', 'Keterangan', 'UpdatedAt', 'UpdatedBy'],
    Kontrak: KOL_DATA.Kontrak, OrderInternal: KOL_DATA.OrderInternal, BAST: KOL_DATA.BAST, RiwayatTahap: KOL_DATA.RiwayatTahap, Kendala: KOL_DATA.Kendala,
    KontrakAlias: ['AliasNorm', 'NoAsli', 'KontrakID', 'Sumber', 'Catatan', 'CreatedAt', 'CreatedBy'],
    Indeks: ['NoKontrakNorm', 'KontrakID', 'NoKontrak', 'NamaPelanggan', 'EndCustomer', 'JudulKontrak', 'StatusKontrak', 'TahapKontrak', 'PIC', 'Lokasi', 'TglClose', 'Arsip'],
    Ref_Tahap: ['Kode', 'Urutan', 'Label', 'Penutup', 'BatasAgingHari', 'Aktif', 'UpdatedAt', 'UpdatedBy'],
    Ref_Kendala: ['Kode', 'Label', 'WajibKeterangan', 'MemicuReopen', 'Aktif', 'Urutan', 'UpdatedAt', 'UpdatedBy', 'UicOtomatis', 'DetilOtomatis', 'Arsipkan'],
    Ref_NilaiPush: ['Urutan', 'Kondisi', 'Nilai', 'Aktif', 'UpdatedAt', 'UpdatedBy'],
    Ref_JenisDok: REF, Ref_Populasi: REF, Ref_Segment: REF, Ref_DokTagih: REF, Ref_UIC: REF,
    // F4a · sinkron ke sheet unit (§7, §8). Kode rahasia per target di Script Properties, bukan di sini.
    Target: ['TargetID', 'Nama', 'ModeKoneksi', 'WebAppUrl', 'VersiScript', 'SpreadsheetID', 'NamaFile', 'ModeTab', 'TabNama', 'CaraTerbaru', 'TabTerakhirDipakai', 'TabBaru',
             'BarisHeader', 'AliasHeaderKunci', 'FormatTanggal', 'Aktif', 'TerakhirCek', 'TerakhirUpdate', 'StatusTerakhir', 'PesanTerakhir', 'AlarmTerakhir',
             'CreatedAt', 'CreatedBy', 'UpdatedAt', 'UpdatedBy', 'Version', 'FilterJudul', 'FilterTeks',
             // F4b · sinkron otomatis: mode (UPDATE/CEK/MATI), batas Cek saja, judul kolom terakhir (dropdown filter), catatan edit & seq terakhir yang sudah diproses
             'Otomatis', 'CekSampai', 'DaftarJudul', 'EditSejak', 'SeqCek', 'TerakhirOtomatis'],
    TargetKolom: ['TargetID', 'Field', 'Arah', 'JudulHeader', 'AliasHeader', 'KolomTerakhir', 'Terjemah'],
    // F4a.1 · terjemahan nilai SKM → nilai versi sheet (per target & field), dan Antrian kontrak baru dari sheet unit (§9)
    TargetNilai: ['TargetID', 'Field', 'NilaiSKM', 'NilaiSheet'],
    Antrian: ['AntrianID', 'TargetID', 'Tab', 'Baris', 'NoKontrak', 'NoKontrakNorm', 'Data', 'Status', 'KontrakID', 'Catatan', 'PertamaDilihat', 'TerakhirDilihat', 'DiprosesOleh', 'DiprosesPada'],
    JejakSel: ['TargetID', 'Tab', 'NoKontrakNorm', 'Field', 'NilaiDitulis', 'WaktuTulis', 'Baris', 'KontrakID'],
    // F4b · notifikasi lonceng (§10.9) dan potret data kontrak di sheet unit per Cek (§8.7)
    Notifikasi: ['NotifID', 'Untuk', 'Jenis', 'Kunci', 'Judul', 'Pesan', 'KontrakID', 'TargetID', 'Data', 'Dibaca', 'Waktu', 'Selesai', 'SelesaiOleh'],
    DataUnit: ['TargetID', 'Tab', 'KontrakID', 'NoKontrakNorm', 'Baris', 'Data', 'Waktu']
  };
  var LANGSUNG = { JejakSel: 1, Notifikasi: 1, DataUnit: 1 };   // tab kecil yang bisa besar: dibaca langsung, tidak di-cache
  var KUNCI = { _Meta: 'Key', Users: 'Username', Ref_Role: 'Role', Config: 'Key', Ref_Tahap: 'Kode', Ref_Kendala: 'Kode', Ref_NilaiPush: 'Kondisi',
                Ref_JenisDok: 'Kode', Ref_Populasi: 'Kode', Ref_Segment: 'Kode', Ref_DokTagih: 'Kode', Ref_UIC: 'Kode', Target: 'TargetID', Antrian: 'AntrianID', Notifikasi: 'NotifID' };
  // tab besar: kunci (null = hanya ditambah) dan kolom KontrakID (untuk arsip)
  var BESAR = { Kontrak: { key: 'KontrakID', kid: 'KontrakID' }, BAST: { key: 'BASTID', kid: 'KontrakID' }, OrderInternal: { key: 'OrderID', kid: 'KontrakID' },
                Kendala: { key: 'KendalaID', kid: 'KontrakID' }, Indeks: { key: 'KontrakID', kid: 'KontrakID' }, RiwayatTahap: { key: null, kid: 'KontrakID' },
                KontrakAlias: { key: null, kid: 'KontrakID' } };
  var TAB_ARSIP = ['Kontrak', 'OrderInternal', 'BAST', 'RiwayatTahap', 'Kendala'];
  var CACHE_DETIK = 300, CACHE_LAMA = 21600, POTONG = 90000;

  var _ss = null, _memo = {}, _hdr = {}, _max = {}, _logBuf = [], _file = {}, _idx = {};

  function galat(kode, pesan) { var e = new Error(pesan); e.kode = kode; return e; }
  function sekarang() { return Utilities.formatDate(new Date(), APP.TZ, 'yyyy-MM-dd HH:mm:ss'); }
  function props() { return PropertiesService.getScriptProperties(); }
  function dbId() { return props().getProperty('DB_ID'); }
  function siap() { return !!dbId(); }
  function cache() { return CacheService.getScriptCache(); }

  function ss() {
    if (_ss) return _ss;
    var id = dbId();
    if (!id) throw galat('BELUM_SETUP', 'Database belum dibuat. Jalankan fungsi setup() di editor Apps Script.');
    _ss = SpreadsheetApp.openById(id);
    return _ss;
  }
  function sheet(tab) {
    var sh = ss().getSheetByName(tab);
    if (!sh) throw galat('SKEMA', 'Tab "' + tab + '" tidak ada di database. Buka ulang aplikasi supaya migrasi berjalan.');
    return sh;
  }

  // ---------- cache besar: JSON dipotong ≤ 90 KB per item ----------
  function cachePut(key, obj, detik) {
    var json = JSON.stringify(obj), n = Math.ceil(json.length / POTONG) || 1, o = {};
    for (var i = 0; i < n; i++) o[key + '#' + i] = json.substr(i * POTONG, POTONG);
    o[key] = String(n);
    try { cache().putAll(o, detik || CACHE_LAMA); } catch (e) { cache().remove(key); }
  }
  function cacheGet(key) {
    var n = Number(cache().get(key));
    if (!n) return null;
    var keys = []; for (var i = 0; i < n; i++) keys.push(key + '#' + i);
    var got = cache().getAll(keys), s = '';
    for (var j = 0; j < n; j++) { if (got[keys[j]] === undefined || got[keys[j]] === null) return null; s += got[keys[j]]; }
    try { return JSON.parse(s); } catch (e) { return null; }
  }

  // ---------- tab kecil ----------
  function simpanCache(tab) {
    if (BESAR[tab] || !_memo[tab]) return;
    try { cache().put('tab:' + tab, JSON.stringify(_memo[tab]), CACHE_DETIK); } catch (e) { cache().remove('tab:' + tab); }
  }
  function lupakan(tab) {
    delete _memo[tab]; delete _hdr[tab]; delete _max[tab]; delete _idx[tab];
    cache().removeAll(['hdr:' + tab, 'tab:' + tab, 'idx:' + tab, 'n:' + tab]);
  }
  function headerSheet(sh) { var lc = sh.getLastColumn(); return lc ? sh.getRange(1, 1, 1, lc).getValues()[0].map(String) : []; }
  /** Judul kolom tab SKM_DB: memo → cache (6 jam; dibuang saat migrasi) → sheet. */
  function header(tab) {
    if (_hdr[tab]) return _hdr[tab];
    var c = cache().get('hdr:' + tab);
    if (c) { _hdr[tab] = JSON.parse(c); return _hdr[tab]; }
    _hdr[tab] = headerSheet(sheet(tab));
    if (_hdr[tab].length) cache().put('hdr:' + tab, JSON.stringify(_hdr[tab]), CACHE_LAMA);
    return _hdr[tab];
  }
  function keObjek(h, v, row) { var o = row ? { _row: row } : {}; for (var j = 0; j < h.length; j++) o[h[j]] = v[j] === null || v[j] === undefined ? '' : String(v[j]); return o; }
  function bacaSemua(sh) {
    var v = sh.getDataRange().getValues(), h = (v[0] || []).map(String), rows = [];
    for (var i = 1; i < v.length; i++) { if (v[i].join('') === '') continue; rows.push(keObjek(h, v[i], i + 1)); }
    return { h: h, rows: rows };
  }
  function semua(tab) {
    if (BESAR[tab]) return bacaSemua(sheet(tab)).rows;      // tab besar: tidak di-cache (dipakai snapshot & pekerjaan latar)
    if (LANGSUNG[tab]) { if (!_memo[tab]) { var xl = bacaSemua(sheet(tab)); _hdr[tab] = xl.h; _memo[tab] = xl.rows; } return _memo[tab]; }
    if (_memo[tab]) return _memo[tab];
    var c = cache().get('tab:' + tab);
    if (c) { _memo[tab] = JSON.parse(c); return _memo[tab]; }
    var x = bacaSemua(sheet(tab));
    _hdr[tab] = x.h; _memo[tab] = x.rows; simpanCache(tab);
    return x.rows;
  }
  function cari(tab, kunci) {
    if (BESAR[tab]) return besarBaca(tab, kunci);
    var k = KUNCI[tab], rows = semua(tab);
    for (var i = 0; i < rows.length; i++) if (rows[i][k] === String(kunci)) return rows[i];
    return null;
  }
  function barisNilai(h, obj) { return h.map(function (c) { var v = obj[c]; return v === undefined || v === null ? '' : String(v); }); }

  /** Sheet bawaan hanya 1.000 baris: tambah baris berformat teks bila penulisan melewati batas. */
  function pastikanBaris(kunci, sh, sampai, ncol) {
    if (_max[kunci] === undefined) _max[kunci] = sh.getMaxRows();
    if (sampai <= _max[kunci]) return;
    var n = Math.max(1000, sampai - _max[kunci]);
    sh.insertRowsAfter(_max[kunci], n);
    sh.getRange(_max[kunci] + 1, 1, n, Math.max(sh.getMaxColumns(), ncol)).setNumberFormat('@');
    _max[kunci] += n;
  }
  function isiOtomatis(h, obj) {
    var now = sekarang(), o = {};
    for (var k in obj) o[k] = obj[k];
    if (h.indexOf('Version') >= 0 && !o.Version) o.Version = '1';
    if (h.indexOf('CreatedAt') >= 0 && !o.CreatedAt) o.CreatedAt = now;
    if (h.indexOf('UpdatedAt') >= 0 && !o.UpdatedAt) o.UpdatedAt = now;
    return o;
  }
  function tambah(tab, obj) {
    if (BESAR[tab]) { besarTambah(tab, [obj]); return obj; }
    var rows = semua(tab), h = header(tab), o = isiOtomatis(h, obj), r = 2;
    rows.forEach(function (x) { if (x._row >= r) r = x._row + 1; });
    var sh = sheet(tab);
    pastikanBaris(tab, sh, r, h.length);
    var nilai = barisNilai(h, o);
    sh.getRange(r, 1, 1, h.length).setValues([nilai]);
    rows.push(keObjek(h, nilai, r));
    simpanCache(tab);
    return o;
  }
  /** Tambah banyak baris ke tab kecil sekaligus (satu setValues). */
  function tambahBanyak(tab, list) {
    if (!list.length) return;
    var rows = semua(tab), h = header(tab), r = 2;
    rows.forEach(function (x) { if (x._row >= r) r = x._row + 1; });
    var sh = sheet(tab), vals = list.map(function (o) { return barisNilai(h, isiOtomatis(h, o)); });
    pastikanBaris(tab, sh, r + vals.length - 1, h.length);
    sh.getRange(r, 1, vals.length, h.length).setValues(vals);
    vals.forEach(function (v, i) { rows.push(keObjek(h, v, r + i)); });
    simpanCache(tab);
  }
  /** Ubah baris berdasarkan kunci. versi (opsional) mencegah saling timpa (§7). */
  function ubah(tab, kunci, patch, oleh, versi) {
    var lama = cari(tab, kunci);
    if (!lama) throw galat('TIDAK_ADA', tab + ' "' + kunci + '" tidak ditemukan.');
    var h = header(tab);
    if (versi !== undefined && versi !== null && h.indexOf('Version') >= 0 && String(versi) !== String(lama.Version)) {
      throw galat('KONFLIK', 'Data ini baru saja diubah orang lain. Muat ulang lalu coba lagi.');
    }
    var baru = {};
    for (var k in lama) baru[k] = lama[k];
    for (var p in patch) baru[p] = patch[p] === undefined || patch[p] === null ? '' : String(patch[p]);
    if (h.indexOf('UpdatedAt') >= 0) baru.UpdatedAt = sekarang();
    if (h.indexOf('UpdatedBy') >= 0 && oleh) baru.UpdatedBy = oleh;
    if (h.indexOf('Version') >= 0) baru.Version = String(Domain.num(lama.Version, 0) + 1);
    if (BESAR[tab]) { besarTulis(tab, baru); return baru; }
    sheet(tab).getRange(lama._row, 1, 1, h.length).setValues([barisNilai(h, baru)]);
    var rows = semua(tab), i = rows.indexOf(lama);
    if (i >= 0) rows[i] = baru;
    simpanCache(tab);
    return baru;
  }
  function hapus(tab, kunci) {
    if (BESAR[tab]) throw galat('SKEMA', 'Baris tab besar tidak dihapus langsung.');
    var lama = cari(tab, kunci);
    if (!lama) throw galat('TIDAK_ADA', tab + ' "' + kunci + '" tidak ditemukan.');
    sheet(tab).deleteRow(lama._row);
    if (_max[tab] !== undefined) _max[tab]--;
    var rows = semua(tab), i = rows.indexOf(lama);
    if (i >= 0) { rows.splice(i, 1); for (var j = i; j < rows.length; j++) rows[j]._row--; }
    simpanCache(tab);
  }
  /** Ganti seluruh isi tab kecil (dipakai halaman pengaturan: urutan aturan, dll). */
  function gantiSemua(tab, list) {
    var sh = sheet(tab), h = header(tab), lr = sh.getLastRow(), now = sekarang();
    if (lr > 1) sh.getRange(2, 1, lr - 1, h.length).clearContent();
    var rows = list.map(function (o) { var x = {}; for (var k in o) x[k] = o[k]; if (h.indexOf('UpdatedAt') >= 0 && !x.UpdatedAt) x.UpdatedAt = now; return barisNilai(h, x); });
    if (rows.length) { pastikanBaris(tab, sh, rows.length + 1, h.length); sh.getRange(2, 1, rows.length, h.length).setValues(rows); }
    delete _memo[tab]; cache().remove('tab:' + tab);
  }

  // ---------- tab besar: indeks kunci → baris ----------
  function indeks(tab) {
    if (_idx[tab]) return _idx[tab];
    var c = cacheGet('idx:' + tab);
    if (c) { _idx[tab] = c; return c; }
    return bangunIndeks(tab);
  }
  function bangunIndeks(tab) {
    var sh = sheet(tab), lr = sh.getLastRow(), m = {}, b = BESAR[tab];
    if (b.key && lr > 1) {
      var col = header(tab).indexOf(b.key) + 1, v = sh.getRange(2, col, lr - 1, 1).getValues();
      for (var i = 0; i < v.length; i++) if (v[i][0] !== '') m[String(v[i][0])] = i + 2;
    }
    _idx[tab] = { m: m, n: Math.max(lr, 1) };
    cachePut('idx:' + tab, _idx[tab]);
    return _idx[tab];
  }
  function simpanIndeks(tab) { if (_idx[tab]) cachePut('idx:' + tab, _idx[tab]); }
  /** Satu baris tab besar menurut kunci. Isi sheet dicek; indeks dibangun ulang sekali bila tidak cocok/tidak ada. */
  function besarBaca(tab, kunci) {
    var h = header(tab), kc = h.indexOf(BESAR[tab].key);
    for (var coba = 0; coba < 2; coba++) {
      var r = (coba ? bangunIndeks(tab) : indeks(tab)).m[String(kunci)];
      if (!r) continue;
      var v = sheet(tab).getRange(r, 1, 1, h.length).getValues()[0];
      if (String(v[kc]) === String(kunci)) return keObjek(h, v, r);
    }
    return null;
  }
  /** Tulis baris tab besar (kunci harus sudah ada). Kunci di sheet dicek dulu supaya tidak menimpa baris lain. */
  function besarTulis(tab, obj) {
    var h = header(tab), kc = h.indexOf(BESAR[tab].key) + 1, kunci = String(obj[BESAR[tab].key]), sh = sheet(tab);
    for (var coba = 0; coba < 2; coba++) {
      var r = (coba ? bangunIndeks(tab) : indeks(tab)).m[kunci];
      if (r && String(sh.getRange(r, kc).getValue()) === kunci) { sh.getRange(r, 1, 1, h.length).setValues([barisNilai(h, obj)]); return r; }
    }
    throw galat('TIDAK_ADA', tab + ' "' + kunci + '" tidak ditemukan di database.');
  }
  function besarSheet(tab) { return sheet(tab); }
  function besarBarisKe(tab, r) { var h = header(tab); return keObjek(h, sheet(tab).getRange(r, 1, 1, h.length).getValues()[0], r); }
  /** Semua baris tab besar yang kolomnya = nilai (TextFinder; dipakai riwayat satu kontrak). */
  function besarCari(tab, kolom, nilai) {
    var sh = sheet(tab), lr = sh.getLastRow(), h = header(tab), c = h.indexOf(kolom) + 1, out = [];
    if (lr < 2 || !c) return out;
    sh.getRange(2, c, lr - 1, 1).createTextFinder(String(nilai)).matchEntireCell(true).findAll().forEach(function (cell) {
      var o = besarBarisKe(tab, cell.getRow()); if (o[kolom] === String(nilai)) out.push(o);
    });
    return out;
  }
  function nomorAkhir(tab) {
    if (BESAR[tab].key) return indeks(tab).n;
    if (_idx[tab]) return _idx[tab].n;
    var c = Number(cache().get('n:' + tab));
    _idx[tab] = { m: {}, n: c || Math.max(sheet(tab).getLastRow(), 1) };
    return _idx[tab].n;
  }
  /** Tambah banyak baris sekaligus (satu kali tulis). */
  function besarTambah(tab, list) {
    if (!list.length) return;
    var h = header(tab), sh = sheet(tab), r = nomorAkhir(tab) + 1, b = BESAR[tab];
    var vals = list.map(function (o) { return barisNilai(h, isiOtomatis(h, o)); });
    pastikanBaris(tab, sh, r + vals.length - 1, h.length);
    sh.getRange(r, 1, vals.length, h.length).setValues(vals);
    var x = _idx[tab];
    if (b.key) { var kc = h.indexOf(b.key); vals.forEach(function (v, i) { x.m[v[kc]] = r + i; }); }
    x.n = r + vals.length - 1;
    if (b.key) simpanIndeks(tab); else cache().put('n:' + tab, String(x.n), CACHE_LAMA);
  }
  /** Ganti seluruh isi tab besar (dipakai pindah arsip & hitung ulang massal). */
  function besarGantiSemua(tab, list) {
    var sh = sheet(tab), h = header(tab), lr = sh.getLastRow();
    if (lr > 1) sh.getRange(2, 1, lr - 1, h.length).clearContent();
    if (list.length) { pastikanBaris(tab, sh, list.length + 1, h.length); sh.getRange(2, 1, list.length, h.length).setValues(list.map(function (o) { return barisNilai(h, o); })); }
    lupakan(tab);
  }
  /** Tulis satu blok kolom (berurutan) untuk semua baris — hemat untuk hitung ulang turunan massal. */
  function besarTulisKolom(tab, kolomPertama, nilai2d) {
    if (!nilai2d.length) return;
    var c = header(tab).indexOf(kolomPertama) + 1;
    sheet(tab).getRange(2, c, nilai2d.length, nilai2d[0].length).setValues(nilai2d);
  }

  // ---------- file lain: arsip & log ----------
  function idFile(kunci) { return meta('FILE_' + kunci); }
  function bukaFile(kunci, buat) {
    if (_file[kunci]) return _file[kunci];
    var id = idFile(kunci);
    if (id) { _file[kunci] = SpreadsheetApp.openById(id); return _file[kunci]; }
    if (!buat) return null;
    var f = SpreadsheetApp.create('SKM_' + kunci);
    setMeta('FILE_' + kunci, f.getId());
    _file[kunci] = f;
    return f;
  }
  function tabFile(f, tab, kolom, buat) {
    var sh = f.getSheetByName(tab);
    if (sh && buat && sh.getLastColumn() < kolom.length) {   // kolom baru (mis. BAST F4b.1) di tab arsip lama: judul ditambah di kanan
      if (sh.getMaxColumns() < kolom.length) sh.insertColumnsAfter(sh.getMaxColumns(), kolom.length - sh.getMaxColumns());
      sh.getRange(1, 1, 1, kolom.length).setValues([kolom]);
    }
    if (sh || !buat) return sh;
    var kosong = f.getSheets().filter(function (x) { return x.getLastRow() === 0 && /^(Sheet|Lembar)\d*$/.test(x.getName()); })[0];
    sh = kosong || f.insertSheet(tab);
    if (kosong) sh.setName(tab);
    if (sh.getMaxColumns() < kolom.length) sh.insertColumnsAfter(sh.getMaxColumns(), kolom.length - sh.getMaxColumns());
    sh.getRange(1, 1, sh.getMaxRows(), kolom.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, kolom.length).setValues([kolom]);
    sh.setFrozenRows(1);
    return sh;
  }
  function tambahKeFile(f, kunciFile, tab, kolom, vals) {
    if (!vals.length) return;
    var sh = tabFile(f, tab, kolom, true), ck = 'n:' + kunciFile + ':' + tab, r = (Number(cache().get(ck)) || sh.getLastRow() || 1) + 1;
    pastikanBaris(kunciFile + ':' + tab, sh, r + vals.length - 1, kolom.length);
    sh.getRange(r, 1, vals.length, kolom.length).setValues(vals);
    cache().put(ck, String(r + vals.length - 1), CACHE_LAMA);
  }

  // ---------- Log per bulan (§4.3) ----------
  /** Log ditampung dulu, lalu ditulis sekaligus oleh flushLog() di akhir permintaan. */
  function tulisLog(e) {
    _logBuf.push({ Timestamp: sekarang(), Username: e.user || 'sistem', Aksi: e.aksi, Entitas: e.entitas || '', EntitasID: e.id || '',
                   Field: e.field || '', NilaiLama: e.lama || '', NilaiBaru: e.baru || '', Catatan: e.catatan || '', Hasil: e.hasil || 'BERHASIL' });
  }
  function flushLog() {
    if (!_logBuf.length) return;
    var buf = _logBuf, lock = LockService.getScriptLock(), punya = lock.hasLock();
    _logBuf = [];
    if (!punya && !lock.tryLock(30000)) { console.error('Log tidak tertulis (kunci tidak didapat): ' + JSON.stringify(buf)); return; }
    try {
      var per = {};
      buf.forEach(function (o) { var ym = o.Timestamp.slice(0, 7); (per[ym] = per[ym] || []).push(barisNilai(KOL_LOG, o)); });
      Object.keys(per).forEach(function (ym) { var k = 'LOG_' + ym.slice(0, 4); tambahKeFile(bukaFile(k, true), k, 'Log-' + ym, KOL_LOG, per[ym]); });
    } finally { if (!punya) lock.releaseLock(); }
  }
  function logBulan(ym) {
    var f = bukaFile('LOG_' + ym.slice(0, 4), false), sh = f && f.getSheetByName('Log-' + ym);
    return sh ? bacaSemua(sh).rows : [];
  }
  /** Log yang EntitasID-nya diawali prefix (mis. "K-000123") di beberapa bulan, lewat TextFinder. */
  function logEntitas(prefix, bulan) {
    var out = [];
    bulan.forEach(function (ym) {
      var f = bukaFile('LOG_' + ym.slice(0, 4), false), sh = f && f.getSheetByName('Log-' + ym);
      if (!sh || sh.getLastRow() < 2) return;
      sh.getRange(2, 5, sh.getLastRow() - 1, 1).createTextFinder(prefix).matchEntireCell(false).findAll().forEach(function (c) {
        out.push(keObjek(KOL_LOG, sh.getRange(c.getRow(), 1, 1, KOL_LOG.length).getValues()[0]));
      });
    });
    return out;
  }
  function daftarBulanLog() {
    var c = cache().get('bulanLog'); if (c) return JSON.parse(c);
    var out = [];
    semua('_Meta').forEach(function (m) {
      if (!/^FILE_LOG_\d{4}$/.test(m.Key)) return;
      try { SpreadsheetApp.openById(m.Nilai).getSheets().forEach(function (sh) { var n = sh.getName(); if (/^Log-\d{4}-\d{2}$/.test(n)) out.push(n.slice(4)); }); } catch (e) { /* file hilang */ }
    });
    out = out.sort().reverse();
    cache().put('bulanLog', JSON.stringify(out), 3600);
    return out;
  }

  // ---------- arsip tahunan (§4.3) ----------
  function kolomKid(h, tab) { return h.indexOf(BESAR[tab].kid); }
  /**
   * Pindahkan kontrak ke arsip. pindah: { KontrakID: tahunClose }. Semua tab ditulis ulang sekali per tab.
   * Mengembalikan jumlah baris yang dipindah.
   */
  function arsipPindah(pindah) {
    var ids = Object.keys(pindah); if (!ids.length) return 0;
    var n = 0;
    TAB_ARSIP.forEach(function (tab) {
      var x = bacaSemua(sheet(tab)), kc = BESAR[tab].kid, per = {}, sisa = [];
      x.rows.forEach(function (o) { var th = pindah[o[kc]]; if (th) (per[th] = per[th] || []).push(o); else sisa.push(o); });
      Object.keys(per).forEach(function (th) {
        var list = per[th].sort(function (a, b) { return a[kc] < b[kc] ? -1 : a[kc] > b[kc] ? 1 : 0; });   // baris satu kontrak berurutan
        tambahKeFile(bukaFile('ARSIP_' + th, true), 'ARSIP_' + th, tab, KOL_DATA[tab], list.map(function (o) { return barisNilai(KOL_DATA[tab], o); }));
        n += list.length;
      });
      if (Object.keys(per).length) besarGantiSemua(tab, sisa);
    });
    aturLokasi(pindah, function (th) { return 'ARSIP_' + th; });
    return n;
  }
  /** Ubah kolom Lokasi Indeks untuk kontrak di peta {KontrakID: x}; satu kali tulis kolom. */
  function aturLokasi(peta, nilai) {
    var ix = bacaSemua(sheet('Indeks')), maks = 1;
    ix.rows.forEach(function (o) { maks = Math.max(maks, o._row); });
    var col = []; for (var i = 2; i <= maks; i++) col.push(['']);
    ix.rows.forEach(function (o) { col[o._row - 2][0] = peta[o.KontrakID] !== undefined ? nilai(peta[o.KontrakID]) : o.Lokasi; });
    if (col.length) besarTulisKolom('Indeks', 'Lokasi', col);
  }
  function arsipBaris(f, tab, kid) {
    var sh = f.getSheetByName(tab);
    if (!sh || sh.getLastRow() < 2) return { sh: sh, rows: [], nomor: [] };
    var c = KOL_DATA[tab].indexOf(BESAR[tab].kid) + 1, hit = sh.getRange(2, c, sh.getLastRow() - 1, 1).createTextFinder(kid).matchEntireCell(true).findAll();
    if (!hit.length) return { sh: sh, rows: [], nomor: [] };
    var r1 = hit[0].getRow(), r2 = hit[hit.length - 1].getRow(), v = sh.getRange(r1, 1, r2 - r1 + 1, KOL_DATA[tab].length).getValues(), rows = [], nomor = [];
    v.forEach(function (row, i) { if (String(row[c - 1]) === kid) { rows.push(keObjek(KOL_DATA[tab], row)); nomor.push(r1 + i); } });
    return { sh: sh, rows: rows, nomor: nomor };
  }
  /** Ambil satu kontrak dari file arsipnya (hanya baca). */
  function arsipAmbil(kid, lokasi) {
    var f = bukaFile(lokasi, false);
    if (!f) throw galat('TIDAK_ADA', 'File arsip ' + lokasi + ' tidak ditemukan.');
    var out = {};
    TAB_ARSIP.forEach(function (tab) { out[tab] = arsipBaris(f, tab, kid).rows; });
    return out;
  }
  /** Keluarkan kontrak dari arsip ke SKM_DB (reopen). Baris di arsip dihapus, Indeks → AKTIF. */
  function arsipKeluarkan(kid, lokasi) {
    var f = bukaFile(lokasi, false);
    if (!f) throw galat('TIDAK_ADA', 'File arsip ' + lokasi + ' tidak ditemukan.');
    var out = {};
    TAB_ARSIP.forEach(function (tab) {
      var x = arsipBaris(f, tab, kid);
      out[tab] = x.rows;
      if (!x.rows.length) return;
      besarTambah(tab, x.rows);
      x.nomor.slice().reverse().forEach(function (r) { x.sh.deleteRow(r); });
      cache().remove('n:' + lokasi + ':' + tab);
    });
    if (!out.Kontrak.length) throw galat('TIDAK_ADA', 'Kontrak ' + kid + ' tidak ditemukan di ' + lokasi + '.');
    return out;
  }

  // ---------- feed perubahan & snapshot (§4.4) ----------
  function seq() { return Number(props().getProperty('FEED_SEQ') || 0); }
  function dataSeq() { return Number(props().getProperty('DATA_SEQ') || 0); }
  /** Catat perubahan untuk browser lain. entri: {bundle} atau {muatUlang: true}. Panggil di dalam kunci. */
  function feedTambah(entri) {
    var n = seq() + 1;
    props().setProperty('FEED_SEQ', String(n));
    if (entri.bundle || entri.bundles || entri.muatUlang) props().setProperty('DATA_SEQ', String(dataSeq() + 1));   // F4b: data kontrak berubah → sinkron otomatis perlu jalan
    entri.seq = n;
    cachePut('feed:' + n, entri, CACHE_LAMA);
    if (entri.muatUlang) cache().remove('snap');
    return n;
  }
  function feedAmbil(sejak) {
    var kini = seq();
    sejak = Number(sejak) || 0;
    if (sejak >= kini) return { seq: kini, entri: [] };
    if (kini - sejak > 200) return { seq: kini, muatUlang: true };
    var out = [];
    for (var i = sejak + 1; i <= kini; i++) { var e = cacheGet('feed:' + i); if (!e) return { seq: kini, muatUlang: true }; out.push(e); }
    return { seq: kini, entri: out };
  }
  function kompak(rows, kolom) { return { c: kolom, r: rows.map(function (o) { return barisNilai(kolom, o); }) }; }
  /** Data aktif untuk browser: dari cache bila masih segar, selain itu dibaca dari sheet. */
  function snapshot() {
    var kini = seq(), c = cacheGet('snap');
    if (c && c.skema === APP.SKEMA && kini - c.seq <= 150) return c;
    var t0 = kini, data = {};
    ['Kontrak', 'BAST', 'OrderInternal', 'Kendala'].forEach(function (tab) { data[tab] = kompak(semua(tab), KOL_DATA[tab]); });
    var aktif = {}; data.Kontrak.r.forEach(function (r) { aktif[r[0]] = 1; });
    data.KontrakAlias = kompak(semua('KontrakAlias').filter(function (a) { return aktif[a.KontrakID]; }), SKEMA_TAB.KontrakAlias);
    var snap = { seq: t0, skema: APP.SKEMA, dibuat: sekarang(), tabs: data };
    cachePut('snap', snap, 3600);
    return snap;
  }

  // ---------- kunci ----------
  function kunci(fn, tunggu) {
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(tunggu || 20000)) throw galat('SIBUK', 'Server sedang sibuk. Coba lagi beberapa detik lagi.');
    _memo = {}; _idx = {}; if (typeof Notif !== 'undefined') Notif.lupakan();   // baca ulang dari cache yang sudah diperbarui permintaan lain sebelum kita mendapat kunci
    try { return fn(); }
    finally { try { flushLog(); } finally { lock.releaseLock(); } }   // log ikut ditulis selagi kunci masih dipegang
  }
  function nomorBaru(jenis) {
    var k = 'SEQ_' + jenis, n = Number(props().getProperty(k) || 0) + 1;
    props().setProperty(k, String(n));
    return n;
  }

  // ---------- config & meta ----------
  function config(key, bawaan) {
    if (!siap()) return bawaan;
    var r = cari('Config', key);
    return r && r.Nilai !== '' ? r.Nilai : bawaan;
  }
  function semuaConfig() { var o = {}; if (siap()) semua('Config').forEach(function (r) { o[r.Key] = r.Nilai; }); return o; }
  function meta(key) { var r = cari('_Meta', key); return r ? r.Nilai : ''; }
  function setMeta(key, nilai) { if (cari('_Meta', key)) ubah('_Meta', key, { Nilai: nilai }); else tambah('_Meta', { Key: key, Nilai: nilai }); }

  // ---------- migrasi ----------
  function kondisiSaatIni() { var k = {}; ss().getSheets().forEach(function (sh) { k[sh.getName()] = headerSheet(sh); }); return k; }

  /** Menjalankan migrasi sampai APP.SKEMA. Mengembalikan daftar teks langkah (untuk log/console). */
  function migrasi(oleh) {
    var catatan = [];
    var langkah = Domain.rencanaMigrasi(SKEMA_TAB, kondisiSaatIni());
    var bawaanAwal = ss().getSheets().filter(function (sh) { return !SKEMA_TAB[sh.getName()] && sh.getLastRow() === 0; });
    langkah.forEach(function (l) {
      if (l.op === 'buatTab') {
        var sh = ss().insertSheet(l.tab);
        if (sh.getMaxColumns() < l.kolom.length) sh.insertColumnsAfter(sh.getMaxColumns(), l.kolom.length - sh.getMaxColumns());
        sh.getRange(1, 1, sh.getMaxRows(), l.kolom.length).setNumberFormat('@');
        sh.getRange(1, 1, 1, l.kolom.length).setValues([l.kolom]);
        sh.setFrozenRows(1);
        catatan.push('Tab ' + l.tab + ' dibuat (' + l.kolom.length + ' kolom)');
      } else {
        var s2 = sheet(l.tab), lc = s2.getLastColumn();
        if (lc + l.kolom.length > s2.getMaxColumns()) s2.insertColumnsAfter(s2.getMaxColumns(), lc + l.kolom.length - s2.getMaxColumns());
        s2.getRange(1, lc + 1, s2.getMaxRows(), l.kolom.length).setNumberFormat('@');
        s2.getRange(1, lc + 1, 1, l.kolom.length).setValues([l.kolom]);
        catatan.push('Tab ' + l.tab + ': kolom ditambah ' + l.kolom.join(', '));
      }
      _memo = {}; _hdr = {}; _max = {}; _idx = {};
    });
    bawaanAwal.forEach(function (sh) { if (ss().getSheets().length > 1) ss().deleteSheet(sh); });
    Object.keys(SKEMA_TAB).forEach(function (t) { lupakan(t); });

    // isi awal hanya bila kosong
    if (!semua('Ref_Role').length) {
      Object.keys(ROLE_AWAL).forEach(function (r) { tambah('Ref_Role', { Role: r, Izin: ROLE_AWAL[r].join(','), UpdatedBy: oleh }); });
      catatan.push('Isi awal Ref_Role: ' + Object.keys(ROLE_AWAL).map(function (r) { return r + ' (' + ROLE_AWAL[r].length + ' izin)'; }).join(', '));
    } else if (!meta('IZIN_IMPORT_F3')) {
      // F3: Upload Excel & import pindah ke izin kontrak.import, diberikan ke role admin (yang punya user.kelola) saja.
      semua('Ref_Role').forEach(function (r) {
        var iz = Domain.parseIzin(r.Izin);
        if (iz.indexOf('user.kelola') >= 0 && iz.indexOf('kontrak.import') < 0) { iz.push('kontrak.import'); ubah('Ref_Role', r.Role, { Izin: iz.join(',') }, oleh); catatan.push('Role ' + r.Role + ': izin kontrak.import ditambahkan'); }
      });
    }
    if (!meta('IZIN_IMPORT_F3')) setMeta('IZIN_IMPORT_F3', sekarang());
    if (!meta('UIC_F4A11')) {
      // F4a.1 v4.1.1: daftar UIC disederhanakan. Nilai lama yang tidak dipakai lagi dinonaktifkan (tidak dihapus), COMM-OLOS ditambah.
      var uicLama = semua('Ref_UIC');
      if (uicLama.length) {
        var baru = REF_AWAL.Ref_UIC.map(function (x) { return x.Kode; }), adaU = {};
        uicLama.forEach(function (u) { adaU[u.Kode] = u; });
        var hasil = baru.map(function (k, i) { var u = adaU[k] || { Kode: k, Label: k }; return { Kode: k, Label: u.Label || k, Aktif: 'TRUE', Urutan: String(i + 1), UpdatedBy: oleh }; })
          .concat(uicLama.filter(function (u) { return baru.indexOf(u.Kode) < 0; }).map(function (u, i) { return { Kode: u.Kode, Label: u.Label || u.Kode, Aktif: ['BILLCO', 'REVAS'].indexOf(u.Kode) >= 0 ? 'FALSE' : u.Aktif, Urutan: String(baru.length + i + 1), UpdatedBy: oleh }; }));
        gantiSemua('Ref_UIC', hasil);
        catatan.push('Ref_UIC disesuaikan: ' + baru.join(', ') + ' (BILLCO, REVAS dinonaktifkan bila ada)');
      }
      setMeta('UIC_F4A11', sekarang());
    }
    Object.keys(REF_AWAL).forEach(function (tab) {
      if (semua(tab).length) return;
      gantiSemua(tab, REF_AWAL[tab].map(function (o) { var x = {}; for (var k in o) x[k] = o[k]; x.UpdatedBy = oleh; return x; }));
      catatan.push('Isi awal ' + tab + ' (' + REF_AWAL[tab].length + ')');
    });
    var adaConfig = semua('Config').map(function (r) { return r.Key; }), cfgBaru = [];
    CONFIG_AWAL.forEach(function (c) {
      if (adaConfig.indexOf(c[0]) < 0) { tambah('Config', { Key: c[0], Nilai: c[1], Keterangan: c[2], UpdatedBy: oleh }); cfgBaru.push(c[0] + '=' + c[1]); }
    });
    if (cfgBaru.length) catatan.push('Isi awal Config: ' + cfgBaru.join(', '));

    // F1 menyimpan Log di SKM_DB; sejak F2 Log per bulan di SKM_LOG_<tahun>. Salin sekali; tab lama dibiarkan sebagai cadangan.
    var lama = ss().getSheetByName('Log');
    if (lama && !meta('LOG_F1_DISALIN')) {
      var rows = bacaSemua(lama).rows, per = {};
      rows.forEach(function (o) { var ym = String(o.Timestamp).slice(0, 7); if (/^\d{4}-\d{2}$/.test(ym)) (per[ym] = per[ym] || []).push(barisNilai(KOL_LOG, o)); });
      Object.keys(per).sort().forEach(function (ym) { var k = 'LOG_' + ym.slice(0, 4); tambahKeFile(bukaFile(k, true), k, 'Log-' + ym, KOL_LOG, per[ym]); });
      setMeta('LOG_F1_DISALIN', sekarang() + ' (' + rows.length + ' baris)');
      catatan.push('Log F1 disalin ke file Log per bulan (' + rows.length + ' baris); tab Log lama di SKM_DB dibiarkan sebagai cadangan');
    }

    // F4a.2 · data: tanpa verifikasi, CLOSE → AR, pemetaan UPDATE SI, turunan dihitung ulang (fungsi di 60_Sync.js)
    if (!meta('F4A2_DATA')) { if (typeof migrasiF4a2_ === 'function') migrasiF4a2_(catatan, oleh); setMeta('F4A2_DATA', sekarang()); }
    // v4.2.1 · label UPDATE SI kontrak tanpa BAST diganti → hitung ulang sekali
    // F4b · target lama mulai dengan sinkron otomatis "Cek saja" (fungsi di 61_SheetUnit.js)
    if (!meta('F4B_DATA')) { if (typeof migrasiF4b_ === 'function') migrasiF4b_(catatan); setMeta('F4B_DATA', sekarang()); }
    if (!meta('F4B2_DATA')) { if (typeof migrasiF4b2_ === 'function') migrasiF4b2_(catatan, oleh); setMeta('F4B2_DATA', sekarang()); }
    if (!meta('F4B1_DATA')) { if (typeof migrasiF4b1_ === 'function') migrasiF4b1_(catatan); setMeta('F4B1_DATA', sekarang()); }
    if (!meta('LABEL_TANPA_BAST')) { if (typeof hitungUlang_ === 'function' && semua('Kontrak').length) { var nL = hitungUlang_(); if (nL) catatan.push(nL + ' kontrak: UPDATE SI dihitung ulang (label "' + KD.LABEL_TANPA_BAST + '")'); } setMeta('LABEL_TANPA_BAST', sekarang()); }
    var dari = Domain.num(meta('SKEMA_VERSI'), 0);
    if (dari < APP.SKEMA || langkah.length) {
      if (!meta('DB_DIBUAT')) setMeta('DB_DIBUAT', sekarang());
      setMeta('SKEMA_VERSI', String(APP.SKEMA));
      var riwayat = []; try { riwayat = JSON.parse(meta('RIWAYAT_MIGRASI') || '[]'); } catch (e) { riwayat = []; }
      riwayat.push({ waktu: sekarang(), dari: dari, ke: APP.SKEMA, oleh: oleh, langkah: catatan.length ? catatan : ['tidak ada perubahan struktur'] });
      setMeta('RIWAYAT_MIGRASI', JSON.stringify(riwayat));
      tulisLog({ user: 'sistem', aksi: 'MIGRASI_SKEMA', entitas: '_Meta', id: 'v' + dari + ' → v' + APP.SKEMA, catatan: catatan.join('; ') || 'tanpa perubahan struktur' });
    }
    props().setProperty('SKEMA_TERPASANG', String(APP.SKEMA));
    cache().remove('snap');
    return catatan;
  }

  /** Dipanggil setiap aplikasi dibuka: migrasi hanya berjalan bila versi skema kode lebih baru. Murah: cek properti saja. */
  function pastikanMigrasi() {
    if (!siap()) return false;
    if (Domain.num(props().getProperty('SKEMA_TERPASANG'), 0) >= APP.SKEMA) return false;
    kunci(function () { if (Domain.num(props().getProperty('SKEMA_TERPASANG'), 0) < APP.SKEMA) migrasi('otomatis'); }, 60000);
    return true;
  }

  function buatDatabase() {
    var f = SpreadsheetApp.create(APP.NAMA_DB);
    props().setProperty('DB_ID', f.getId());
    _ss = f; _memo = {}; _hdr = {}; _max = {}; _idx = {}; _file = {};
    return f;
  }

  function aksesFile(f) {
    var editors = [], viewers = [];
    try { editors = f.getEditors().map(function (u) { return u.getEmail(); }); viewers = f.getViewers().map(function (u) { return u.getEmail(); }); } catch (e) { /* tanpa izin: abaikan */ }
    var akses = [];   // gabungan unik: pemilik bisa muncul di daftar editor dan viewer sekaligus
    editors.concat(viewers).forEach(function (e) { e = String(e || '').toLowerCase(); if (e && akses.indexOf(e) < 0) akses.push(e); });
    return { editors: editors, viewers: viewers, akses: akses };
  }
  /** Info file database. ringan=true (halaman Sistem): jumlah baris di-cache 10 menit, akses file arsip/log tidak dibuka. */
  function infoDatabase(ringan) {
    var f = ss(), tabs = ringan ? JSON.parse(cache().get('infoTabs') || 'null') : null;
    if (!tabs) { tabs = f.getSheets().map(function (sh) { return { tab: sh.getName(), baris: Math.max(sh.getLastRow() - 1, 0) }; }); cache().put('infoTabs', JSON.stringify(tabs), 600); }
    var a = aksesFile(f), files = [];
    semua('_Meta').forEach(function (m) {
      if (!/^FILE_/.test(m.Key)) return;
      var info = { kunci: m.Key.slice(5), nama: 'SKM_' + m.Key.slice(5), akses: [] };
      if (!ringan) { try { var g = SpreadsheetApp.openById(m.Nilai); info.nama = g.getName(); info.akses = aksesFile(g).akses; } catch (e) { info.hilang = true; } }
      files.push(info);
    });
    return { nama: f.getName(), tabs: tabs, editors: a.editors, viewers: a.viewers, akses: a.akses, files: files };
  }

  return {
    SKEMA_TAB: SKEMA_TAB, KOL_DATA: KOL_DATA, KOL_LOG: KOL_LOG, BESAR: BESAR, galat: galat, sekarang: sekarang, siap: siap,
    semua: semua, cari: cari, tambah: tambah, tambahBanyak: tambahBanyak, ubah: ubah, hapus: hapus, gantiSemua: gantiSemua, header: header,
    besarBaca: besarBaca, besarSheet: besarSheet, besarBarisKe: besarBarisKe, besarCari: besarCari, besarTulis: besarTulis, besarTambah: besarTambah, besarGantiSemua: besarGantiSemua, besarTulisKolom: besarTulisKolom, lupakan: lupakan,
    bukaFile: bukaFile, tambahKeFile: tambahKeFile,
    tulisLog: tulisLog, flushLog: flushLog, logBulan: logBulan, logEntitas: logEntitas, daftarBulanLog: daftarBulanLog,
    arsipPindah: arsipPindah, aturLokasi: aturLokasi, arsipAmbil: arsipAmbil, arsipKeluarkan: arsipKeluarkan, idFile: idFile,
    seq: seq, dataSeq: dataSeq, feedTambah: feedTambah, feedAmbil: feedAmbil, snapshot: snapshot, cacheGet: cacheGet, cachePut: cachePut,
    kunci: kunci, nomorBaru: nomorBaru, config: config, semuaConfig: semuaConfig, meta: meta, setMeta: setMeta,
    migrasi: migrasi, pastikanMigrasi: pastikanMigrasi, buatDatabase: buatDatabase, infoDatabase: infoDatabase,
    _reset: function () { _ss = null; _memo = {}; _hdr = {}; _max = {}; _logBuf = []; _file = {}; _idx = {}; }
  };
})();

// ===== 30_Auth.js =====
/**
 * Auth: hash password, sesi, dan profil izin. Pengecekan izin dilakukan di gerbang api() (40_Api.js).
 */
var Auth = (function () {
  var ITERASI = 500;   // SHA-256 berulang + salt (§12). Jumlah iterasi ikut disimpan supaya bisa dinaikkan nanti.

  function hex(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) { var b = bytes[i] < 0 ? bytes[i] + 256 : bytes[i]; s += (b < 16 ? '0' : '') + b.toString(16); }
    return s;
  }
  function sha(s) { return hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }

  function hash(pw, salt, iterasi) {
    iterasi = iterasi || ITERASI;
    var h = salt + ':' + pw;
    for (var i = 0; i < iterasi; i++) h = sha(h + ':' + salt);
    return 'sha256$' + iterasi + '$' + h;
  }
  function cocok(pw, salt, tersimpan) {
    var p = String(tersimpan || '').split('$');
    if (p.length !== 3 || p[0] !== 'sha256') return false;
    var h = hash(pw, salt, Number(p[1]));
    var beda = h.length ^ tersimpan.length;                 // bandingkan tanpa berhenti di karakter pertama yang beda
    for (var i = 0; i < h.length && i < tersimpan.length; i++) beda |= h.charCodeAt(i) ^ tersimpan.charCodeAt(i);
    return beda === 0;
  }
  function saltBaru() { return Utilities.getUuid().replace(/-/g, ''); }
  function bytesAcak(n) {
    var hx = '', out = [];
    while (hx.length < n * 2) hx += Utilities.getUuid().replace(/-/g, '');
    for (var i = 0; i < n; i++) out.push(parseInt(hx.substr(i * 2, 2), 16));
    return out;
  }
  function passwordAcak() { return Domain.passwordAcak(bytesAcak(9)); }

  // ---------- sesi (token di CacheService, diperpanjang tiap permintaan) ----------
  function detikSesi() { return Math.min(21600, Math.max(600, Domain.num(Repo.config('SESI_JAM', '6'), 6) * 3600)); }
  function buatSesi(user) {
    var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    CacheService.getScriptCache().put('sesi:' + token, JSON.stringify({ u: user.Username, v: Domain.num(user.SesiVersi, 0) }), detikSesi());
    return token;
  }
  function ambilSesi(token) {
    if (!token) throw Repo.galat('SESI_HABIS', 'Silakan masuk dulu.');
    var c = CacheService.getScriptCache(), s = c.get('sesi:' + token);
    if (!s) throw Repo.galat('SESI_HABIS', 'Sesi Anda berakhir. Silakan masuk lagi.');
    c.put('sesi:' + token, s, detikSesi());                // perpanjang
    return JSON.parse(s);
  }
  function hapusSesi(token) { if (token) CacheService.getScriptCache().remove('sesi:' + token); }

  /** Data user yang aman dikirim ke browser (tanpa hash & salt). */
  function profil(u, peta) {
    var now = Date.now(), kunci = Domain.terkunci(u, now);
    return {
      username: u.Username, nama: u.Nama, alias: u.AliasPIC, role: u.Role, izinTambahan: Domain.parseIzin(u.IzinTambahan),
      aktif: Domain.bool(u.Aktif), wajibGanti: Domain.bool(u.WajibGantiPassword),
      status: Domain.statusUser(u, now),
      terkunciSampai: kunci ? Utilities.formatDate(new Date(kunci), APP.TZ, 'HH:mm') : '',
      loginTerakhir: u.LoginTerakhir || '', bisaDihapus: Domain.bolehHapus(u),
      dibuatOleh: u.CreatedBy || '', version: u.Version || '',
      izin: peta ? Domain.izinUser(u, peta) : undefined
    };
  }

  return { hash: hash, cocok: cocok, saltBaru: saltBaru, passwordAcak: passwordAcak,
           buatSesi: buatSesi, ambilSesi: ambilSesi, hapusSesi: hapusSesi, profil: profil };
})();

// ===== 40_Api.js =====
/**
 * Pintu masuk web app: doGet() menyajikan UI, api() satu-satunya gerbang untuk semua aksi.
 * Setiap aksi dicek sesi + izinnya DI SERVER (§6). Penolakan dicatat sebagai IZIN_DITOLAK.
 */

function doGet() {
  try { Repo.pastikanMigrasi(); } catch (e) { console.error('Migrasi gagal: ' + e.message); }
  try { Repo.flushLog(); } catch (e) { console.error('Log gagal: ' + e.message); }
  return HtmlService.createHtmlOutput(UI_HTML)
    .setTitle(APP.NAMA)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function api(token, aksi, payload) {
  try {
    var A = AKSI[aksi];
    if (!A) throw Repo.galat('AKSI_TIDAK_DIKENAL', 'Aksi "' + aksi + '" tidak dikenal.');
    var ctx = { payload: payload || {}, token: token };
    if (A.publik) return { ok: true, data: A.fn(ctx) };

    if (!Repo.siap()) throw Repo.galat('BELUM_SETUP', 'Database belum dibuat. Jalankan setup() di editor Apps Script.');
    var u = userSesi_(token);
    ctx.user = u;
    ctx.peta = Domain.petaRole(Repo.semua('Ref_Role'));
    ctx.izin = Domain.izinUser(u, ctx.peta);

    if (Domain.bool(u.WajibGantiPassword) && !A.saatWajibGanti) {
      throw Repo.galat('WAJIB_GANTI', 'Ganti password Anda dulu sebelum melanjutkan.');
    }
    if (A.izin && ctx.izin.indexOf(A.izin) < 0) {
      Repo.tulisLog({ user: u.Username, aksi: 'IZIN_DITOLAK', entitas: 'api', id: aksi, catatan: A.izin + ' dibutuhkan', hasil: 'DITOLAK' });
      throw Repo.galat('IZIN_DITOLAK', 'Anda tidak punya izin untuk aksi ini (' + A.izin + '). Hubungi admin bila memerlukan akses.');
    }
    var data = A.ubah ? Repo.kunci(function () {
      var d = A.fn(ctx);
      var saya = Repo.cari('Users', u.Username);
      if (saya && !Domain.bool(saya.PunyaAktivitas)) Repo.ubah('Users', u.Username, { PunyaAktivitas: 'TRUE' });
      return d;
    }) : A.fn(ctx);
    return { ok: true, data: data };
  } catch (e) {
    if (!e.kode && /required permissions|do not have permission|tidak memiliki izin/i.test(String(e.message))) {
      e = Repo.galat('IZIN_GOOGLE', 'Izin Google untuk aplikasi belum lengkap. Admin: di editor Apps Script jalankan fungsi mintaIzin, centang semua izin (Select all), lalu muat ulang halaman.');
    }
    if (!e.kode) console.error(aksi + ': ' + (e.stack || e.message));
    return { ok: false, kode: e.kode || 'ERROR', pesan: e.kode ? e.message : 'Terjadi kesalahan di server: ' + e.message };
  } finally {
    try { Repo.flushLog(); } catch (e2) { console.error('Log gagal ditulis: ' + e2.message); }
  }
}

/** User pemilik token yang masih sah; selain itu SESI_HABIS. */
function userSesi_(token) {
  var sesi = Auth.ambilSesi(token);
  var u = Repo.cari('Users', sesi.u);
  if (!u || !Domain.bool(u.Aktif) || Domain.num(u.SesiVersi, 0) !== sesi.v) {
    Auth.hapusSesi(token);
    throw Repo.galat('SESI_HABIS', 'Sesi Anda berakhir. Silakan masuk lagi.');
  }
  return u;
}

// ---------------------------------------------------------------- helper
function catat_(ctx, aksi, entitas, id, catatan, hasil, field, lama, baru) {
  Repo.tulisLog({ user: ctx.user ? ctx.user.Username : 'sistem', aksi: aksi, entitas: entitas, id: id, catatan: catatan,
                  hasil: hasil, field: field, lama: lama, baru: baru });
}
function cfgNum_(key, bawaan) { return Domain.num(Repo.config(key, String(bawaan)), bawaan); }
function infoApp_() {
  return { nama: Repo.config('APP_NAMA', APP.NAMA), versi: APP.VERSI, fase: APP.FASE, skema: APP.SKEMA,
           passwordMin: cfgNum_('PASSWORD_MIN', 8), sesiJam: cfgNum_('SESI_JAM', 6) };
}
function wajib_(kondisi, pesan, kode) { if (!kondisi) throw Repo.galat(kode || 'VALIDASI', pesan); }
/** Data terbaru setelah perubahan, supaya layar tidak perlu memanggil server lagi. */
function petaKini_() { return Domain.petaRole(Repo.semua('Ref_Role')); }
function daftarRole_(peta) {
  var users = Repo.semua('Users');
  return Object.keys(peta).map(function (r) {
    return { role: r, izin: peta[r], jumlahUser: users.filter(function (u) { return u.Role === r && Domain.bool(u.Aktif); }).length };
  });
}
function daftarUser_(peta) {
  return { users: Repo.semua('Users').map(function (u) { return Auth.profil(u); }), roles: daftarRole_(peta), katalog: IZIN, izinTambahan: IZIN_TAMBAHAN };
}
function profilKini_(ctx, peta) { var u = Repo.cari('Users', ctx.user.Username); return u ? Auth.profil(u, peta) : null; }
function setelahUbahUser_(ctx, hasil) {
  var peta = petaKini_();
  hasil.daftar = daftarUser_(peta); hasil.me = profilKini_(ctx, peta);
  return hasil;
}
function jam_(ms) { return Utilities.formatDate(new Date(Number(ms)), APP.TZ, 'HH:mm'); }

// ---------------------------------------------------------------- aksi
var AKSI = {

  status: { publik: true, fn: function () { return { siap: Repo.siap(), app: infoApp_() }; } },

  /** Satu panggilan saat halaman dibuka: status aplikasi + profil (bila token masih sah) + katalog izin. */
  boot: { publik: true, fn: function (ctx) {
    var hasil = { siap: Repo.siap(), app: infoApp_(), user: null, katalog: IZIN };
    if (!hasil.siap || !ctx.token) return hasil;
    try { hasil.user = Auth.profil(userSesi_(ctx.token), petaKini_()); } catch (e) { if (e.kode !== 'SESI_HABIS') throw e; }
    if (hasil.user && !hasil.user.wajibGanti) hasil.notif = notifSaya_(hasil.user.username);   // F4b: lonceng ikut di panggilan pertama
    // sekalian data aktif (F2), supaya membuka halaman cukup satu panggilan
    if (hasil.user && ctx.payload && ctx.payload.data && !hasil.user.wajibGanti && hasil.user.izin.indexOf('kontrak.lihat') >= 0) {
      hasil.data = muatDataKlien_();
      // ringkasan "update 7 hari" (F3) hanya bila sudah ada di cache; bila belum, browser memintanya di latar
      var d7 = hasil.user.izin.indexOf('dashboard.lihat') >= 0 && CacheService.getScriptCache().get('dash7');
      if (d7) hasil.dash7 = JSON.parse(d7);
    }
    return hasil;
  } },

  login: { publik: true, fn: function (ctx) {
    wajib_(Repo.siap(), 'Database belum dibuat. Jalankan setup() di editor Apps Script.', 'BELUM_SETUP');
    var uname = Domain.normUsername(ctx.payload.username), pw = String(ctx.payload.password || '');
    return Repo.kunci(function () {
      var u = Repo.cari('Users', uname), now = Date.now();
      var log = function (catatan, hasil) { Repo.tulisLog({ user: uname || '?', aksi: 'LOGIN', entitas: 'Users', id: uname || '?', catatan: catatan, hasil: hasil }); };
      if (!u || !uname) { log('username tidak dikenal', 'GAGAL'); throw Repo.galat('LOGIN_GAGAL', 'Username atau password salah.'); }
      if (!Domain.bool(u.Aktif)) { log('akun nonaktif', 'DITOLAK'); throw Repo.galat('AKUN_NONAKTIF', 'Akun ini dinonaktifkan. Hubungi admin FF.'); }
      var k = Domain.terkunci(u, now);
      if (k) { log('akun terkunci', 'DITOLAK'); throw Repo.galat('TERKUNCI', 'Akun terkunci sampai ' + jam_(k) + ' karena terlalu banyak salah password. Tunggu, atau minta admin membuka kunci.'); }
      if (!Auth.cocok(pw, u.Salt, u.PasswordHash)) {
        var maks = cfgNum_('LOGIN_GAGAL_MAKS', 5), menit = cfgNum_('KUNCI_MENIT', 15), g = Domain.catatGagal(u, now, maks, menit);
        Repo.ubah('Users', u.Username, { GagalLogin: String(g.GagalLogin), TerkunciSampai: g.TerkunciSampai });
        log('password salah', 'GAGAL');
        if (g.terkunci) {
          Repo.tulisLog({ user: uname, aksi: 'AKUN_TERKUNCI', entitas: 'Users', id: uname, catatan: maks + '× salah, terkunci ' + menit + ' menit' });
          throw Repo.galat('TERKUNCI', 'Akun terkunci sampai ' + jam_(g.TerkunciSampai) + ' karena ' + maks + ' kali salah password.');
        }
        throw Repo.galat('LOGIN_GAGAL', 'Username atau password salah. Sisa ' + g.sisa + ' percobaan sebelum akun dikunci ' + menit + ' menit.');
      }
      var u2 = Repo.ubah('Users', u.Username, { GagalLogin: '0', TerkunciSampai: '', LoginTerakhir: Repo.sekarang(), PunyaAktivitas: 'TRUE' });
      log('', 'BERHASIL');
      var peta = Domain.petaRole(Repo.semua('Ref_Role'));
      return { token: Auth.buatSesi(u2), user: Auth.profil(u2, peta), app: infoApp_(), katalog: IZIN };
    });
  } },

  me: { saatWajibGanti: true, fn: function (ctx) { return { user: Auth.profil(ctx.user, ctx.peta), app: infoApp_(), katalog: IZIN }; } },

  logout: { saatWajibGanti: true, fn: function (ctx) {
    Auth.hapusSesi(ctx.token); catat_(ctx, 'LOGOUT', 'Users', ctx.user.Username, ''); return {};
  } },

  gantiPassword: { saatWajibGanti: true, ubah: true, fn: function (ctx) {
    var u = Repo.cari('Users', ctx.user.Username), wajib = Domain.bool(u.WajibGantiPassword), p = ctx.payload;
    if (!wajib) wajib_(Auth.cocok(String(p.lama || ''), u.Salt, u.PasswordHash), 'Password lama salah.', 'PASSWORD_LAMA');
    var baru = String(p.baru || '');
    var e = Domain.cekPassword(baru, { min: cfgNum_('PASSWORD_MIN', 8), samaDenganLama: Auth.cocok(baru, u.Salt, u.PasswordHash) });
    wajib_(!e.length, e.join('. ') + '.', 'PASSWORD_LEMAH');
    var salt = Auth.saltBaru();
    var u2 = Repo.ubah('Users', u.Username, { PasswordHash: Auth.hash(baru, salt), Salt: salt, WajibGantiPassword: 'FALSE' }, u.Username);
    catat_(ctx, 'GANTI_PASSWORD', 'Users', u.Username, wajib ? 'password sementara diganti' : '');
    return { user: Auth.profil(u2, ctx.peta) };
  } },

  // ---------------- users ----------------
  'users.list': { izin: 'user.kelola', fn: function (ctx) {
    return daftarUser_(ctx.peta);
  } },

  'users.simpan': { izin: 'user.kelola', ubah: true, fn: function (ctx) {
    var p = ctx.payload, oleh = ctx.user.Username, peta = ctx.peta;
    wajib_(peta[p.role], 'Role "' + p.role + '" tidak dikenal.');
    var nama = String(p.nama || '').trim(), alias = String(p.alias || '').trim();
    var ekstra = p.izinTambahan === undefined ? null : [].concat(p.izinTambahan || []).map(String);
    if (ekstra) {
      ekstra.forEach(function (i) { wajib_(IZIN_TAMBAHAN.indexOf(i) >= 0, 'Izin "' + i + '" tidak bisa diberikan per user.'); });
      ekstra = ekstra.filter(function (i, n) { return ekstra.indexOf(i) === n && (peta[p.role] || []).indexOf(i) < 0; });   // yang sudah ada di role tidak disimpan
    }
    wajib_(nama, 'Nama lengkap wajib diisi.');
    wajib_(nama.length <= 80 && alias.length <= 40, 'Nama maksimal 80 karakter dan alias maksimal 40 karakter.');

    var pw = '', mode = '';
    if (p.baru || p.password) {
      mode = p.password && p.password.mode === 'ketik' ? 'ketik' : 'acak';
      if (mode === 'ketik') {
        pw = String(p.password.nilai || '');
        var e = Domain.cekPassword(pw, { min: cfgNum_('PASSWORD_MIN', 8) });
        wajib_(!e.length, 'Password: ' + e.join(', ') + '.', 'PASSWORD_LEMAH');
      } else pw = Auth.passwordAcak();
    }
    var catatPw = mode === 'acak' ? 'password acak' : mode === 'ketik' ? 'password diketik admin' : '';
    var salt;

    if (p.baru) {
      var uname = Domain.normUsername(p.username), eu = Domain.cekUsername(uname);
      wajib_(!eu, eu);
      wajib_(!Repo.cari('Users', uname), 'Username "' + uname + '" sudah dipakai.');
      salt = Auth.saltBaru();
      Repo.tambah('Users', { Username: uname, Nama: nama, AliasPIC: alias, Role: p.role, PasswordHash: Auth.hash(pw, salt), Salt: salt,
        Aktif: 'TRUE', WajibGantiPassword: 'TRUE', GagalLogin: '0', TerkunciSampai: '', LoginTerakhir: '', PunyaAktivitas: 'FALSE',
        SesiVersi: '0', IzinTambahan: (ekstra || []).join(','), CreatedBy: oleh, UpdatedBy: oleh });
      catat_(ctx, 'BUAT_USER', 'Users', uname, 'role ' + p.role + (alias ? ', alias ' + alias : '') + ((ekstra || []).length ? ', izin tambahan ' + ekstra.join(',') : '') + ' · ' + catatPw);
      return setelahUbahUser_(ctx, { username: uname, passwordAcak: mode === 'acak' ? pw : '' });
    }

    var u = Repo.cari('Users', Domain.normUsername(p.username));
    wajib_(u, 'User tidak ditemukan.', 'TIDAK_ADA');
    var aktif = p.aktif === undefined ? Domain.bool(u.Aktif) : !!p.aktif;
    if (Domain.hilangkanAdminTerakhir(Repo.semua('Users'), peta, { username: u.Username, role: p.role, aktif: aktif ? 'TRUE' : 'FALSE' })) {
      catat_(ctx, 'UBAH_USER', 'Users', u.Username, 'akan menghapus admin aktif terakhir', 'DITOLAK');
      throw Repo.galat('ADMIN_TERAKHIR', 'Ditolak: harus ada minimal satu admin aktif dengan izin user.kelola.');
    }
    var ubah = [], patch = { Nama: nama, AliasPIC: alias, Role: p.role, Aktif: aktif ? 'TRUE' : 'FALSE' };
    if (p.role !== u.Role) ubah.push('role ' + u.Role + ' → ' + p.role);
    if (aktif !== Domain.bool(u.Aktif)) ubah.push(aktif ? 'diaktifkan' : 'dinonaktifkan');
    if (nama !== u.Nama) ubah.push('nama ' + u.Nama + ' → ' + nama);
    if (alias !== u.AliasPIC) ubah.push('alias ' + (u.AliasPIC || '—') + ' → ' + (alias || '—'));
    if (ekstra) {
      var ekLama = Domain.parseIzin(u.IzinTambahan).join(','), ekBaru = ekstra.join(',');
      if (ekLama !== ekBaru) { patch.IzinTambahan = ekBaru; ubah.push('izin tambahan ' + (ekLama || '—') + ' → ' + (ekBaru || '—')); }
    }
    if (pw) { salt = Auth.saltBaru(); patch.PasswordHash = Auth.hash(pw, salt); patch.Salt = salt; patch.WajibGantiPassword = 'TRUE'; patch.GagalLogin = '0'; patch.TerkunciSampai = ''; }
    if (pw || !aktif || p.role !== u.Role) patch.SesiVersi = String(Domain.num(u.SesiVersi, 0) + 1);   // akhiri sesi aktif
    Repo.ubah('Users', u.Username, patch, oleh, p.version);
    if (ubah.length) catat_(ctx, 'UBAH_USER', 'Users', u.Username, ubah.join(', '));
    if (pw) catat_(ctx, 'RESET_PASSWORD', 'Users', u.Username, catatPw + ' · sesi diakhiri');
    return setelahUbahUser_(ctx, { username: u.Username, passwordAcak: mode === 'acak' ? pw : '' });
  } },

  'users.aktif': { izin: 'user.kelola', ubah: true, fn: function (ctx) {
    var u = Repo.cari('Users', Domain.normUsername(ctx.payload.username)), aktif = !!ctx.payload.aktif;
    wajib_(u, 'User tidak ditemukan.', 'TIDAK_ADA');
    if (!aktif && Domain.hilangkanAdminTerakhir(Repo.semua('Users'), ctx.peta, { username: u.Username, aktif: 'FALSE' })) {
      catat_(ctx, 'NONAKTIFKAN_USER', 'Users', u.Username, 'akan menghapus admin aktif terakhir', 'DITOLAK');
      throw Repo.galat('ADMIN_TERAKHIR', 'Ditolak: harus ada minimal satu admin aktif dengan izin user.kelola.');
    }
    var patch = { Aktif: aktif ? 'TRUE' : 'FALSE' };
    if (!aktif) patch.SesiVersi = String(Domain.num(u.SesiVersi, 0) + 1);
    Repo.ubah('Users', u.Username, patch, ctx.user.Username);
    catat_(ctx, aktif ? 'AKTIFKAN_USER' : 'NONAKTIFKAN_USER', 'Users', u.Username, aktif ? '' : 'sesi aktif diakhiri');
    return setelahUbahUser_(ctx, {});
  } },

  'users.bukaKunci': { izin: 'user.kelola', ubah: true, fn: function (ctx) {
    var u = Repo.cari('Users', Domain.normUsername(ctx.payload.username));
    wajib_(u, 'User tidak ditemukan.', 'TIDAK_ADA');
    Repo.ubah('Users', u.Username, { GagalLogin: '0', TerkunciSampai: '' }, ctx.user.Username);
    catat_(ctx, 'BUKA_KUNCI', 'Users', u.Username, '');
    return setelahUbahUser_(ctx, {});
  } },

  'users.hapus': { izin: 'user.kelola', ubah: true, fn: function (ctx) {
    var u = Repo.cari('Users', Domain.normUsername(ctx.payload.username));
    wajib_(u, 'User tidak ditemukan.', 'TIDAK_ADA');
    if (!Domain.bolehHapus(u) || u.Username === ctx.user.Username) {
      catat_(ctx, 'HAPUS_USER', 'Users', u.Username, 'user sudah punya riwayat', 'DITOLAK');
      throw Repo.galat('PUNYA_RIWAYAT', 'Ditolak: user ini sudah punya riwayat. Nonaktifkan saja supaya Log tetap utuh.');
    }
    if (Domain.hilangkanAdminTerakhir(Repo.semua('Users'), ctx.peta, { username: u.Username, hapus: true })) {
      throw Repo.galat('ADMIN_TERAKHIR', 'Ditolak: harus ada minimal satu admin aktif dengan izin user.kelola.');
    }
    Repo.hapus('Users', u.Username);
    catat_(ctx, 'HAPUS_USER', 'Users', u.Username, 'tanpa aktivitas');
    return setelahUbahUser_(ctx, {});
  } },

  // ---------------- role & izin ----------------
  'roles.list': { izin: 'user.kelola', fn: function (ctx) {
    return { katalog: IZIN, roles: daftarRole_(ctx.peta) };
  } },

  'roles.simpan': { izin: 'user.kelola', ubah: true, fn: function (ctx) {
    var baru = ctx.payload.peta || {}, lama = ctx.peta;
    var e = Domain.cekPetaRole(baru, IZIN);
    wajib_(!e.length, e.join(' '));
    wajib_(Object.keys(baru).sort().join() === Object.keys(lama).sort().join(), 'Daftar role berubah di tempat lain. Muat ulang halaman.', 'KONFLIK');
    if (Domain.hilangkanAdminTerakhir(Repo.semua('Users'), lama, { petaBaru: baru })) {
      catat_(ctx, 'UBAH_IZIN', 'Ref_Role', '—', 'akan menghapus user.kelola dari semua admin aktif', 'DITOLAK');
      throw Repo.galat('ADMIN_TERAKHIR', 'Ditolak: perubahan ini membuat tidak ada lagi user aktif dengan izin user.kelola.');
    }
    var n = 0;
    Object.keys(baru).forEach(function (r) {
      var tambah = baru[r].filter(function (i) { return lama[r].indexOf(i) < 0; }), kurang = lama[r].filter(function (i) { return baru[r].indexOf(i) < 0; });
      if (!tambah.length && !kurang.length) return;
      var urut = IZIN.map(function (x) { return x[0]; }).filter(function (i) { return baru[r].indexOf(i) >= 0; });
      Repo.ubah('Ref_Role', r, { Izin: urut.join(',') }, ctx.user.Username);
      tambah.forEach(function (i) { catat_(ctx, 'UBAH_IZIN', 'Ref_Role', r, '', '', i, 'tidak', 'ya'); });
      kurang.forEach(function (i) { catat_(ctx, 'UBAH_IZIN', 'Ref_Role', r, '', '', i, 'ya', 'tidak'); });
      n += tambah.length + kurang.length;
    });
    var peta = petaKini_();
    return { diubah: n, daftar: { katalog: IZIN, roles: daftarRole_(peta) }, me: profilKini_(ctx, peta) };
  } },

  'roles.buat': { izin: 'user.kelola', ubah: true, fn: function (ctx) {
    var nama = String(ctx.payload.nama || '').trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_'), dari = ctx.payload.salinDari;
    wajib_(/^[A-Z][A-Z0-9_]{1,31}$/.test(nama), 'Nama role 2–32 karakter: huruf kapital, angka, garis bawah; diawali huruf.');
    wajib_(!ctx.peta[nama], 'Role ' + nama + ' sudah ada.');
    var izin = dari && ctx.peta[dari] ? ctx.peta[dari] : [];
    Repo.tambah('Ref_Role', { Role: nama, Izin: izin.join(','), UpdatedBy: ctx.user.Username });
    catat_(ctx, 'BUAT_ROLE', 'Ref_Role', nama, dari ? 'disalin dari ' + dari : 'tanpa izin');
    return { role: nama, daftar: { katalog: IZIN, roles: daftarRole_(petaKini_()) } };
  } },

  // ---------------- log ----------------
  'log.list': { fn: function (ctx) {
    var semuaLog = ctx.izin.indexOf('log.semua') >= 0, f = ctx.payload || {}, me = ctx.user.Username;
    var bulanIni = Repo.sekarang().slice(0, 7), daftar = Repo.daftarBulanLog();
    if (daftar.indexOf(bulanIni) < 0) daftar.unshift(bulanIni);
    var bulan = /^\d{4}-\d{2}$/.test(f.bulan || '') ? f.bulan : '', rows;
    if (bulan) rows = Repo.logBulan(bulan);
    else {   // 30 hari terakhir: bulan ini + bulan lalu
      var d = new Date(), lalu = Utilities.formatDate(new Date(d.getFullYear(), d.getMonth() - 1, 1), APP.TZ, 'yyyy-MM');
      var batas = Utilities.formatDate(new Date(d.getTime() - 30 * 864e5), APP.TZ, 'yyyy-MM-dd');
      rows = Repo.logBulan(lalu).concat(Repo.logBulan(bulanIni)).filter(function (l) { return String(l.Timestamp) >= batas; });
    }
    rows = rows.slice().reverse().filter(function (l) { return semuaLog || l.Username === me; });
    var uniq = function (k) { var s = {}; rows.forEach(function (l) { s[l[k]] = 1; }); return Object.keys(s).sort(); };
    var users = uniq('Username'), aksi = uniq('Aksi'), q = String(f.q || '').toLowerCase();
    rows = rows.filter(function (l) {
      return (!f.user || l.Username === f.user) && (!f.aksi || l.Aksi === f.aksi) && (!f.hasil || l.Hasil === f.hasil) &&
             (!q || [l.EntitasID, l.Catatan, l.NilaiLama, l.NilaiBaru, l.Field].join(' ').toLowerCase().indexOf(q) >= 0);
    });
    var total = rows.length;
    return { semua: semuaLog, total: total, users: users, aksi: aksi, bulan: bulan, daftarBulan: daftar,
      entri: rows.slice(0, Math.min(Domain.num(f.limit, 300), 1000)).map(function (l) {
        return { waktu: l.Timestamp, user: l.Username, aksi: l.Aksi, entitas: l.Entitas, id: l.EntitasID, field: l.Field,
                 lama: l.NilaiLama, baru: l.NilaiBaru, catatan: l.Catatan, hasil: l.Hasil || 'BERHASIL' };
      }) };
  } },

  // ---------------- sistem ----------------
  'sistem.info': { izin: 'user.kelola', fn: function () {
    var riwayat = []; try { riwayat = JSON.parse(Repo.meta('RIWAYAT_MIGRASI') || '[]'); } catch (e) { riwayat = []; }
    var akun = ''; try { akun = Session.getEffectiveUser().getEmail(); } catch (e) { akun = ''; }
    var pemicu = false; try { pemicu = pemicuArsip_().length > 0; } catch (e) { pemicu = null; }
    return { app: infoApp_(), skemaDb: Repo.meta('SKEMA_VERSI'), dibuat: Repo.meta('DB_DIBUAT'), riwayat: riwayat, db: Repo.infoDatabase(true),
             akunFF: akun, config: Repo.semua('Config').map(function (c) { return { key: c.Key, nilai: c.Nilai, ket: c.Keterangan }; }),
             arsip: { pemicu: pemicu, terakhir: Repo.meta('ARSIP_TERAKHIR'), setelahHari: Repo.config('ARSIP_SETELAH_HARI', '90') }, seq: Repo.seq() };
  } },

  'sistem.cek': { izin: 'user.kelola', fn: function (ctx) {
    var hasil = [], users = Repo.semua('Users');
    var cek = function (nama, ok, catatan) { hasil.push({ nama: nama, ok: !!ok, catatan: catatan || '' }); };
    cek('Database bisa dibuka', true);
    cek('Skema sesuai versi aplikasi (v' + APP.SKEMA + ')', Domain.num(Repo.meta('SKEMA_VERSI'), 0) === APP.SKEMA, 'Skema database v' + Repo.meta('SKEMA_VERSI'));
    var nAdmin = Domain.jumlahAdminAktif(users, ctx.peta);
    cek('Ada admin aktif dengan user.kelola', nAdmin > 0, nAdmin + ' admin aktif');
    var tanpaRole = users.filter(function (u) { return !ctx.peta[u.Role]; }).map(function (u) { return u.Username; });
    cek('Semua user memakai role yang ada', !tanpaRole.length, tanpaRole.length ? 'Role hilang: ' + tanpaRole.join(', ') : '');
    var keys = Repo.semua('Config').map(function (c) { return c.Key; });
    var kurang = CONFIG_AWAL.filter(function (c) { return keys.indexOf(c[0]) < 0; }).map(function (c) { return c[0]; });
    cek('Config lengkap', !kurang.length, kurang.length ? 'Kurang: ' + kurang.join(', ') : '');
    var info = Repo.infoDatabase(), orang = info.akses.length;
    cek('File database tidak dibagikan (maks. akun FF + 1 admin cadangan)', orang <= 2, orang + ' akun punya akses: ' + info.akses.join(', '));
    var bocor = info.files.filter(function (f) { return f.akses.length > 2; }), hilang = info.files.filter(function (f) { return f.hilang; });
    if (info.files.length) cek('File arsip & log tidak dibagikan dan bisa dibuka', !bocor.length && !hilang.length,
      bocor.map(function (f) { return f.nama + ': ' + f.akses.length + ' akun'; }).concat(hilang.map(function (f) { return f.nama + ' tidak bisa dibuka'; })).join('; ') || info.files.length + ' file');
    var ref = KD.siapkanRef(refRaw_()), penutup = ref.tahap.filter(function (t) { return t.Aktif && t.Penutup; }).length;
    cek('Tepat satu tahap penutup aktif', penutup === 1, penutup + ' tahap penutup aktif');
    var pemicu = null; try { pemicu = pemicuArsip_().length > 0; } catch (e) { pemicu = null; }
    cek('Pemicu pindah arsip bulanan terpasang', pemicu === true, pemicu === null ? 'Izin Google untuk pemicu belum diberikan: jalankan mintaIzin di editor' : pemicu ? 'tanggal 1 tiap bulan ±01.00' : 'Belum terpasang: klik "Pasang pemicu arsip" di halaman Sistem');
    catat_(ctx, 'CEK_SISTEM', '_Meta', '—', hasil.filter(function (h) { return h.ok; }).length + '/' + hasil.length + ' OK');
    return { hasil: hasil };
  } },

  'config.simpan': { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
    var key = String(ctx.payload.key || ''), nilai = String(ctx.payload.nilai == null ? '' : ctx.payload.nilai).trim();
    var BATAS = { SESI_JAM: [1, 6], LOGIN_GAGAL_MAKS: [3, 20], KUNCI_MENIT: [1, 1440], PASSWORD_MIN: [6, 64], KENDALA_BATAS_HARI: [1, 365],
                  ARSIP_SETELAH_HARI: [30, 3650], SINKRON_KLIEN_DETIK: [15, 300] };
    wajib_(CONFIG_AWAL.some(function (c) { return c[0] === key; }), 'Key config tidak dikenal.');
    var ref = KD.siapkanRef(refRaw_());
    if (key === 'TAHAP_REOPEN') {
      var t = ref.T[nilai]; wajib_(t && t.Aktif && !t.Penutup, 'TAHAP_REOPEN harus kode tahap aktif yang bukan penutup (mis. DRAFTING).');
    } else if (key === 'AGING_BATAS') {
      var a = nilai.split(',').map(function (x) { return x.trim(); });
      wajib_(a.length === 3 && a.every(function (x) { return /^\d+$/.test(x); }) && +a[0] < +a[1] && +a[1] < +a[2], 'AGING_BATAS berisi 3 angka naik, mis. 7,14,30.');
      nilai = a.join(',');
    } else if (key === 'FIELD_WAJIB') {
      var boleh = ['Customer', 'EndCustomer', 'NilaiKontrak', 'Segment', 'Populasi', 'OrderInternal', 'JumlahLokasi', 'PIC', 'TahunProject', 'JenisDok'];
      var f = nilai.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      f.forEach(function (x) { wajib_(boleh.indexOf(x) >= 0, 'Field "' + x + '" tidak dikenal. Pilihan: ' + boleh.join(', ')); });
      nilai = f.join(',');
    } else if (/^DOKTAGIH_DEFAULT_/.test(key)) {
      wajib_(ref.dokTagih.some(function (d) { return d.Aktif && d.Kode === nilai; }), key + ' harus salah satu dokumen tagih aktif (BAST/BAA).');
    } else if (BATAS[key]) {
      var n = Number(nilai);
      wajib_(/^\d+$/.test(nilai) && n >= BATAS[key][0] && n <= BATAS[key][1], key + ' harus angka ' + BATAS[key][0] + '–' + BATAS[key][1] + '.');
    } else if (key === 'KONFIRMASI_TAB_BARU') {
      nilai = nilai.toUpperCase(); wajib_(nilai === 'TRUE' || nilai === 'FALSE', 'KONFIRMASI_TAB_BARU harus TRUE atau FALSE.');
    } else wajib_(nilai && nilai.length <= 60, key + ' wajib diisi (maks. 60 karakter).');
    var lama = Repo.cari('Config', key);
    if (lama.Nilai === nilai) return { berubah: false, app: infoApp_() };
    Repo.ubah('Config', key, { Nilai: nilai }, ctx.user.Username);
    catat_(ctx, 'UBAH_CONFIG', 'Config', key, '', '', 'Nilai', lama.Nilai, nilai);
    if (['SESI_JAM', 'LOGIN_GAGAL_MAKS', 'KUNCI_MENIT', 'PASSWORD_MIN', 'APP_NAMA'].indexOf(key) < 0) Repo.feedTambah({ muatRef: true });
    return { berubah: true, app: infoApp_() };
  } }
};

// ===== 41_Kontrak.js =====
/**
 * F2: kontrak, BAST, kendala, arsip tahunan, upload Excel, pengaturan referensi.
 * Operasi kontrak dijalankan dengan aturan bersama KD (src/shared/kd.js) — sama persis dengan yang dijalankan browser
 * untuk tampilan instan; server adalah keputusan akhir (§4.4).
 */

// ---------------------------------------------------------------- helper
var TAB_REF_ = { tahap: 'Ref_Tahap', kendala: 'Ref_Kendala', push: 'Ref_NilaiPush', jenisDok: 'Ref_JenisDok', populasi: 'Ref_Populasi', segment: 'Ref_Segment', dokTagih: 'Ref_DokTagih', uic: 'Ref_UIC' };
function refRaw_() {
  var o = {};
  Object.keys(TAB_REF_).forEach(function (k) { o[k] = Repo.semua(TAB_REF_[k]).map(function (r) { var x = {}; for (var c in r) if (c !== '_row') x[c] = r[c]; return x; }); });
  return o;
}
function ctxKD_(ctx) {
  return { user: ctx.user.Username, nama: ctx.user.Nama, alias: ctx.user.AliasPIC || '', now: Repo.sekarang(), ref: KD.siapkanRef(refRaw_()),
           cfg: Repo.semuaConfig(), izin: ctx.izin,
           idKontrak: function () { var n = String(Repo.nomorBaru('KONTRAK')); while (n.length < 6) n = '0' + n; return 'K-' + n; } };
}
function bersih_(o) { var x = {}; for (var c in o) if (c !== '_row') x[c] = o[c]; return x; }
function hariIni_() { return Utilities.formatDate(new Date(), APP.TZ, 'yyyy-MM-dd'); }
function daftarUserPic_() {
  return Repo.semua('Users').map(function (u) { return { username: u.Username, nama: u.Nama, alias: u.AliasPIC, aktif: Domain.bool(u.Aktif), role: u.Role }; });
}
function cfgKlien_() {
  var c = Repo.semuaConfig(), o = {};
  ['TAHAP_REOPEN', 'AGING_BATAS', 'KENDALA_BATAS_HARI', 'FIELD_WAJIB', 'DOKTAGIH_DEFAULT_DIRECT', 'DOKTAGIH_DEFAULT_INDIRECT', 'DOKTAGIH_DEFAULT_BELUM',
   'ARSIP_SETELAH_HARI', 'SINKRON_KLIEN_DETIK'].forEach(function (k) { o[k] = c[k]; });
  return o;
}
function barisIndeks_(k, lokasi) {
  return { NoKontrakNorm: k.NoKontrakNorm, KontrakID: k.KontrakID, NoKontrak: k.NoKontrak, NamaPelanggan: k.NamaPelanggan, EndCustomer: k.EndCustomer,
           JudulKontrak: k.JudulKontrak, StatusKontrak: k.StatusKontrak, TahapKontrak: k.TahapKontrak, PIC: k.PIC, Lokasi: lokasi || 'AKTIF', TglClose: k.TglClose, Arsip: k.Arsip };
}
var KOL_INDEKS_ = ['NoKontrakNorm', 'NoKontrak', 'NamaPelanggan', 'EndCustomer', 'JudulKontrak', 'StatusKontrak', 'TahapKontrak', 'PIC', 'TglClose', 'Arsip'];

/** Cari nomor (normKey) di Indeks semua kontrak lalu di nomor lama. Dipakai cek dobel. */
function cariNomor_(nk, kecuali) {
  var cariKolom = function (tab, col) {
    var sh = Repo.besarSheet(tab), lr = sh.getLastRow();
    if (lr < 2) return null;
    var c = sh.getRange(2, col, lr - 1, 1).createTextFinder(nk).matchEntireCell(true).findNext();
    return c ? Repo.besarBarisKe(tab, c.getRow()) : null;
  };
  var ix = cariKolom('Indeks', 1);
  if (ix && ix.KontrakID !== kecuali) return { KontrakID: ix.KontrakID, NoKontrak: ix.NoKontrak, lokasi: ix.Lokasi, viaAlias: false };
  var al = cariKolom('KontrakAlias', 1);
  if (al && al.KontrakID !== kecuali) { var i2 = Repo.besarBaca('Indeks', al.KontrakID); return { KontrakID: al.KontrakID, NoKontrak: i2 ? i2.NoKontrak : '', lokasi: i2 ? i2.Lokasi : 'AKTIF', viaAlias: true, noLama: al.NoAsli }; }
  return null;
}
/** Peta normKey → kontrak dari Indeks + alias (satu kali baca; dipakai upload). */
function petaNomor_() {
  var m = {}, ix = Repo.semua('Indeks'), lok = {};
  ix.forEach(function (r) { m[r.NoKontrakNorm] = { KontrakID: r.KontrakID, NoKontrak: r.NoKontrak, lokasi: r.Lokasi, viaAlias: false }; lok[r.KontrakID] = r; });
  Repo.semua('KontrakAlias').forEach(function (a) { if (!m[a.AliasNorm]) { var r = lok[a.KontrakID] || {}; m[a.AliasNorm] = { KontrakID: a.KontrakID, NoKontrak: r.NoKontrak || '', lokasi: r.Lokasi || 'AKTIF', viaAlias: true }; } });
  return m;
}
function pesanDobel_(d) {
  return 'No. kontrak sudah terdaftar sebagai ' + d.KontrakID + (d.viaAlias ? ' (sebagai nomor lama)' : '') + (d.lokasi && d.lokasi !== 'AKTIF' ? ', tersimpan di arsip ' + d.lokasi.replace('ARSIP_', '') : '') + '.';
}

/** Tulis hasil operasi KD ke database: baris berubah, baris baru, riwayat, alias, Indeks, Log, feed. Panggil di dalam kunci. */
function terapkanHasil_(lama, hasil, ctx, opt) {
  opt = opt || {};
  var d = KD.beda(lama, hasil.bundle);
  ['Kontrak', 'OrderInternal', 'BAST', 'Kendala'].forEach(function (tab) {
    (d.ubah[tab] || []).forEach(function (r) { Repo.besarTulis(tab, r); });
    if ((d.tambah[tab] || []).length) Repo.besarTambah(tab, d.tambah[tab]);
  });
  if (hasil.riwayat.length) Repo.besarTambah('RiwayatTahap', hasil.riwayat);
  if (hasil.alias.length) Repo.besarTambah('KontrakAlias', hasil.alias);
  var k = hasil.bundle.k;
  if (!lama) Repo.besarTambah('Indeks', [barisIndeks_(k)]);
  else if (opt.indeksPenuh || KOL_INDEKS_.some(function (c) { return String(lama.k[c]) !== String(k[c]); })) Repo.besarTulis('Indeks', barisIndeks_(k, 'AKTIF'));
  hasil.log.forEach(function (l) {
    Repo.tulisLog({ user: ctx.user.Username, aksi: l.aksi, entitas: l.entitas, id: l.id, field: l.field, lama: l.lama, baru: l.baru, catatan: l.catatan });
  });
  notifSetelahOp_(lama, k, ctx);
  if (!opt.tanpaFeed) return Repo.feedTambah({ kid: k.KontrakID, bundle: hasil.bundle });
  return Repo.seq();
}
/** F4b: notif saat kontrak CLOSE (notif lama hilang), reopen (Kembali ke FF beres), dan PIC baru ditugaskan. */
function notifSetelahOp_(lama, k, ctx) {
  try {
    var dulu = lama ? lama.k : {}, kid = k.KontrakID;
    if (k.StatusKontrak === 'CLOSE' && dulu.StatusKontrak !== 'CLOSE') Notif.tutupKontrak(kid);
    if (KD.bool(k.Arsip) && !KD.bool(dulu.Arsip)) Notif.tutupKontrak(kid);   // F4b.2: diarsipkan → notif terbuka hilang
    if (lama && KD.bool(dulu.Arsip) && !KD.bool(k.Arsip)) Notif.selesai(function (r) { return r.KontrakID === kid && r.Jenis === 'KEMBALI_FF'; }, 'PUTUS:BUKA', ctx.user.Username);
    if (lama && dulu.StatusKontrak === 'CLOSE' && k.StatusKontrak !== 'CLOSE') Notif.selesai(function (r) { return r.KontrakID === kid && r.Jenis === 'KEMBALI_FF'; }, 'PUTUS:BUKA', ctx.user.Username);
    if (k.PIC && String(k.PIC) !== String(dulu.PIC || '') && k.StatusKontrak !== 'CLOSE') {
      var untuk = Notif.pic(k.PIC).filter(function (u) { return u !== ctx.user.Username; });
      if (untuk.length) {
        // atur PIC sekaligus: digabung jadi satu notif per penerima (5 menit, oleh orang yang sama)
        var batas = Utilities.formatDate(new Date(Date.now() - 5 * 60000), APP.TZ, 'yyyy-MM-dd HH:mm:ss'), sisa = [];
        untuk.forEach(function (u) {
          var g = Notif.semua().filter(function (r) { return r.Jenis === 'PIC_DITUGASKAN' && r.Untuk === u && !r.Dibaca && !r.Selesai && r.Waktu >= batas && r.Kunci.indexOf('PIC|' + ctx.user.Username + '|') === 0; })[0];
          if (!g) { sisa.push(u); return; }
          var d = {}; try { d = JSON.parse(g.Data || '{}'); } catch (e) { d = {}; }
          d.kids = (d.kids || []); if (d.kids.indexOf(kid) < 0) d.kids.push(kid);
          Notif.kirim({ jenis: 'PIC_DITUGASKAN', kunci: g.Kunci, untuk: [u], perbarui: true, judul: g.Judul, pesan: 'Anda jadi PIC ' + d.kids.length + ' kontrak · diatur oleh ' + (ctx.user.Nama || ctx.user.Username), data: d });
        });
        if (sisa.length) Notif.kirim({ jenis: 'PIC_DITUGASKAN', kunci: 'PIC|' + ctx.user.Username + '|' + kid + '|' + Repo.sekarang(), untuk: sisa, kid: kid, judul: 'Anda jadi PIC kontrak',
          pesan: k.NoKontrak + ' · ' + (k.EndCustomer || k.NamaPelanggan || k.JudulKontrak || '') + ' · diatur oleh ' + (ctx.user.Nama || ctx.user.Username), data: { kids: [kid] } });
      }
    }
    Notif.simpan();
  } catch (e) { console.error('Notif gagal: ' + e.message); Notif.lupakan(); }
}
function bundleDariBaris_(rows) {
  var b = { k: null, bast: [], order: [], kend: [], alias: [] };
  (rows.Kontrak || []).forEach(function (r) { b.k = bersih_(r); });
  (rows.BAST || []).forEach(function (r) { b.bast.push(bersih_(r)); });
  (rows.OrderInternal || []).forEach(function (r) { b.order.push(bersih_(r)); });
  (rows.Kendala || []).forEach(function (r) { b.kend.push(bersih_(r)); });
  (rows.KontrakAlias || []).forEach(function (r) { b.alias.push(bersih_(r)); });
  return b;
}
/** Bundle lengkap beberapa kontrak dari SKM_DB (baca utuh 4 tab; dipakai pekerjaan massal). */
function bundleSemua_() {
  var m = {};
  Repo.semua('Kontrak').forEach(function (r) { m[r.KontrakID] = { k: bersih_(r), bast: [], order: [], kend: [], alias: [], _row: r._row }; });
  [['BAST', 'bast'], ['OrderInternal', 'order'], ['Kendala', 'kend']].forEach(function (p) {
    Repo.semua(p[0]).forEach(function (r) { if (m[r.KontrakID]) m[r.KontrakID][p[1]].push(bersih_(r)); });
  });
  return m;
}
/** Hitung ulang kolom turunan semua kontrak aktif (setelah tahap/aturan push diubah). */
function hitungUlang_() {
  var ref = KD.siapkanRef(refRaw_()), now = Repo.sekarang(), m = bundleSemua_(), rows = Repo.semua('Kontrak'), maks = 1, peta = {};
  rows.forEach(function (r) { maks = Math.max(maks, r._row); peta[r._row] = r; });
  var blok = [], ubah = 0, statusBaru = {};
  for (var i = 2; i <= maks; i++) {
    var r = peta[i];
    if (!r) { blok.push(KD.KOL_TURUNAN.map(function () { return ''; })); continue; }
    var t = KD.turunan(m[r.KontrakID], ref, now);
    if (KD.KOL_TURUNAN.some(function (c) { return String(t[c]) !== String(r[c]); })) ubah++;
    statusBaru[r.KontrakID] = t;
    blok.push(KD.KOL_TURUNAN.map(function (c) { return t[c]; }));
  }
  if (blok.length && ubah) {
    Repo.besarTulisKolom('Kontrak', KD.KOL_TURUNAN[0], blok);
    var ix = Repo.semua('Indeks'), mx = 1, pi = {};
    ix.forEach(function (x) { mx = Math.max(mx, x._row); pi[x._row] = x; });
    var b2 = [];
    for (var j = 2; j <= mx; j++) { var x = pi[j], t2 = x && statusBaru[x.KontrakID]; b2.push(x ? [t2 ? t2.StatusKontrak : x.StatusKontrak, t2 ? t2.TahapKontrak : x.TahapKontrak] : ['', '']); }
    if (b2.length) Repo.besarTulisKolom('Indeks', 'StatusKontrak', b2);
  }
  return ubah;
}

// ---------------------------------------------------------------- arsip tahunan (§4.3)
/** Pindahkan kontrak CLOSE lama ke arsip per tahun close. Paling banyak `maks` kontrak per jalan. */
function pindahArsip_(oleh, maks) {
  maks = maks || 300;
  var hari = Domain.num(Repo.config('ARSIP_SETELAH_HARI', '90'), 90), hi = hariIni_(), calon = [];
  Repo.semua('Kontrak').forEach(function (k) {
    if (k.StatusKontrak !== 'CLOSE' || !k.TglClose) return;
    var h = KD.hariSejak(k.TglClose, hi);
    if (h !== null && h > hari) calon.push(k);
  });
  var pilih = calon.slice(0, maks), peta = {};
  pilih.forEach(function (k) { peta[k.KontrakID] = k.TglClose.slice(0, 4); });
  var baris = pilih.length ? Repo.arsipPindah(peta) : 0;
  if (pilih.length) {
    Repo.tulisLog({ user: oleh, aksi: 'PINDAH_ARSIP', entitas: 'Kontrak', id: pilih.length + ' kontrak', catatan: baris + ' baris dipindah; ' + Object.keys(peta).map(function (k) { return k + '→' + peta[k]; }).slice(0, 20).join(', ') + (pilih.length > 20 ? ', …' : '') });
    Repo.feedTambah({ muatUlang: true, alasan: 'pindah arsip' });
  }
  Repo.setMeta('ARSIP_TERAKHIR', Repo.sekarang() + ' · ' + pilih.length + ' kontrak');
  return { dipindah: pilih.length, sisa: calon.length - pilih.length };
}
/** Dijalankan pemicu bulanan (dan lanjutan bila masih ada sisa). */
function pindahArsipTerjadwal() {
  var r = Repo.kunci(function () { return pindahArsip_('pemicu', 300); }, 60000);
  if (r.sisa > 0) ScriptApp.newTrigger('pindahArsipTerjadwal').timeBased().after(60 * 1000).create();
  console.log('Pindah arsip: ' + r.dipindah + ' kontrak, sisa ' + r.sisa);
  return r;
}
function pemicuArsip_() {
  return ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'pindahArsipTerjadwal'; });
}
/** Pasang pemicu bulanan (tanggal 1, ±01.00). Aman diulang. */
function pasangPemicuArsip_() {
  if (pemicuArsip_().length) return false;
  ScriptApp.newTrigger('pindahArsipTerjadwal').timeBased().onMonthDay(1).atHour(1).create();
  return true;
}

// ---------------------------------------------------------------- Excel (template & laporan) lewat Google Sheet sementara
function xlsxDari_(nama, isi) {
  var f = SpreadsheetApp.create('SKM_sementara_' + nama);
  try {
    isi(f);
    SpreadsheetApp.flush();
    var r = UrlFetchApp.fetch('https://docs.google.com/spreadsheets/d/' + f.getId() + '/export?format=xlsx',
      { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw Repo.galat('EXPORT', 'Gagal membuat file Excel (HTTP ' + r.getResponseCode() + '). Coba lagi sebentar.');
    return Utilities.base64Encode(r.getBlob().getBytes());
  } finally {
    try { DriveApp.getFileById(f.getId()).setTrashed(true); } catch (e) { console.error('File sementara tidak terhapus: ' + e.message); }
  }
}
var KOLOM_TEMPLATE_ = [
  ['No. Kontrak', 1, 40, 'Nomor KL/WO/SPK persis seperti di dokumen. Menjadi kunci pencocokan; tidak boleh dobel.'],
  ['Judul Kontrak', 1, 40, 'Judul/nama pekerjaan.'],
  ['Jenis Dok', 0, 12, 'Kosongkan bila ingin ditebak dari nomor.', 'jenisDok'],
  ['Tahun Project', 0, 12, 'Angka 4 digit, mis. 2026.'],
  ['Populasi', 0, 12, 'Pilih dari daftar.', 'populasi'],
  ['Customer', 0, 32, 'Direct customer. Sama dengan End customer → DIRECT; beda → INDIRECT; kosong → BELUM TERDEFINISI.'],
  ['End Customer', 0, 32, 'Pengguna akhir / nama pelanggan.'],
  ['Segment', 0, 11, 'Pilih dari daftar.', 'segment'],
  ['Nilai Kontrak', 0, 18, 'Angka rupiah. Teks seperti "Rp 95,352,000.00" juga dibaca.'],
  ['Jumlah Lokasi', 0, 12, 'Total lokasi di kontrak.'],
  ['No. SO', 0, 26, 'Nomor SO. Lebih dari satu: pisahkan dengan koma, mis. SO-2026-001, SO-2026-002.'],
  ['No. MI', 0, 22, 'Nomor MI. Lebih dari satu: pisahkan dengan koma.'],
  ['PIC', 0, 12, 'Alias PIC sesuai menu Users. Kosong = tanpa PIC.', 'pic'],
  ['Dok Tagih BAST-1', 0, 14, 'BAST atau BAA. Kosong = otomatis (DIRECT → BAA, lainnya → BAST).', 'dokTagih'],
  ['Tahap Awal BAST-1', 0, 24, 'Kosong = tahap pertama.', 'tahap'],
  ['Tgl Masuk Tahap', 0, 15, 'Tanggal mulai tahap (aging dihitung dari sini). Kosong = tanggal upload.', 'tanggal'],
  ['Kendala', 0, 22, 'Bila ada kendala aktif saat ini. Kosong = tidak ada.', 'kendala'],
  ['Keterangan Kendala', 0, 36, 'Wajib diisi bila kolom Kendala diisi.'],
  ['Catatan', 0, 32, 'Keterangan bebas untuk BAST-1.']
];
var KOLOM_SO_ = [['No. Kontrak', 1, 40, 'Sama dengan No. Kontrak di tab Kontrak, atau kontrak yang sudah ada di SKM.'], ['Jenis', 1, 8, 'SO atau MI.', 'order'],
  ['No. Order', 1, 22, 'Nomor SO / MI.'], ['Jenis Layanan', 0, 20, ''], ['Jenis Pekerjaan', 0, 20, ''], ['Jumlah Lokasi', 0, 12, ''], ['Keterangan', 0, 32, '']];
function isiTemplate_(f) {
  var ref = KD.siapkanRef(refRaw_()), aktif = function (l) { return l.filter(function (x) { return x.Aktif; }); };
  var daftar = {
    jenisDok: aktif(ref.jenisDok).map(function (x) { return x.Kode; }), populasi: aktif(ref.populasi).map(function (x) { return x.Kode; }),
    segment: aktif(ref.segment).map(function (x) { return x.Kode; }), dokTagih: aktif(ref.dokTagih).map(function (x) { return x.Kode; }),
    tahap: aktif(ref.tahap).map(function (x) { return x.Label; }), kendala: aktif(ref.kendala).map(function (x) { return x.Label; }),
    pic: daftarUserPic_().filter(function (u) { return u.aktif && u.alias; }).map(function (u) { return u.alias; }), order: ['SO', 'MI']
  };
  var pet = f.getSheets()[0]; pet.setName('Petunjuk');
  var kon = f.insertSheet('Kontrak'), rf = f.insertSheet('Referensi');
  var rng = {}, kolRef = Object.keys(daftar);
  rf.getRange(1, 1).setValue('Daftar pilihan dropdown, dibuat dari Pengaturan SKM saat template diunduh. Jangan diubah.');
  kolRef.forEach(function (k, i) {
    var v = daftar[k].length ? daftar[k] : ['-'];
    rf.getRange(3, i + 1).setValue(k);
    rf.getRange(4, i + 1, v.length, 1).setValues(v.map(function (x) { return [x]; }));
    rng[k] = rf.getRange(4, i + 1, v.length, 1);
  });
  var tabel = function (sh, kolom) {
    var n = sh.getMaxRows() - 1;   // sheet baru: 1.000 baris (1 judul + 999 isi)
    sh.getRange(1, 1, 1, kolom.length).setValues([kolom.map(function (c) { return c[0] + (c[1] ? ' *' : ''); })]).setFontWeight('bold').setFontColor('#ffffff');
    kolom.forEach(function (c, i) {
      sh.getRange(1, i + 1).setBackground(c[1] ? '#b4232f' : '#1e2a4a');
      if (c[3]) sh.getRange(1, i + 1).setNote(c[3]);
      sh.setColumnWidth(i + 1, c[2] * 7);
      var isi = sh.getRange(2, i + 1, n, 1);
      if (c[4] === 'tanggal') isi.setNumberFormat('dd/mm/yyyy').setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build());
      else if (c[0] === 'Nilai Kontrak') isi.setNumberFormat('#,##0');
      else isi.setNumberFormat('@');
      if (c[4] && rng[c[4]]) isi.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(rng[c[4]], true).setAllowInvalid(false).build());
    });
    sh.setFrozenRows(1);
  };
  tabel(kon, KOLOM_TEMPLATE_);
  var langkah = [['Template upload kontrak — Status Kontrak Manager', ''], ['Versi', 'SKM-UPLOAD-1 · diunduh ' + Repo.sekarang().slice(0, 10) + ' · jangan ubah judul kolom (baris 1)'], ['', ''],
    ['1. Isi tab Kontrak', 'Satu baris = satu kontrak. Kolom merah (*) wajib: No. Kontrak dan Judul Kontrak.'],
    ['3. Upload di SKM', 'Menu Kontrak → Upload Excel. SKM memeriksa setiap baris SEBELUM ada data yang disimpan.'],
    ['SO / MI', 'Tulis di kolom No. SO dan No. MI pada baris kontraknya. Satu kontrak banyak SO/MI: pisahkan dengan koma. Detail layanan per SO/MI bisa dilengkapi di SKM.'],
    ['4. Periksa pratinjau', 'Baris Error tidak disimpan. Baris Peringatan tetap disimpan (mis. Customer kosong → BELUM TERDEFINISI).'],
    ['5. Simpan', 'Kontrak dibuat dengan BAST-1 otomatis dan tercatat di Log atas nama Anda.'], ['', ''],
    ['Nomor sudah ada', 'Default dilewati. Pilihan "Perbarui": hanya kolom yang DIISI yang menimpa data SKM.'],
    ['Nomor lama', 'Nomor lama yang sudah dikoreksi dikenali sebagai kontrak yang sudah ada.'],
    ['Penulisan nomor', 'Beda spasi, huruf besar/kecil, jenis tanda strip, atau titik di akhir dianggap nomor yang sama.'],
    ['Batas', 'Maksimal 1.000 kontrak per file.'],
    ['Template lama', 'Dropdown template mengikuti Pengaturan SKM saat diunduh. Bila sejak itu ada tahap/kendala/referensi yang diganti atau dinonaktifkan, baris yang memakai nilai lama ditandai di pratinjau (tidak membuat error sistem). Unduh template baru bila ragu.']];
  pet.getRange(1, 1, langkah.length, 2).setValues(langkah);
  pet.getRange(1, 1).setFontWeight('bold').setFontSize(14);
  pet.setColumnWidth(1, 200); pet.setColumnWidth(2, 640);
}

// ---------------------------------------------------------------- aksi
/** Data aktif untuk browser + perubahan sejak snapshot (supaya browser tidak perlu panggilan kedua). */
function muatDataKlien_() {
  var snap = Repo.snapshot();
  return { snap: snap, feed: Repo.feedAmbil(snap.seq), ref: refRaw_(), cfg: cfgKlien_(), users: daftarUserPic_(), targets: daftarTargetKlien_(false), antrianBaru: jumlahAntrian_(), hariIni: hariIni_(), sekarang: Repo.sekarang() };
}
AKSI['data.muat'] = { izin: 'kontrak.lihat', fn: function () { return muatDataKlien_(); } };
AKSI['data.ref'] = { izin: 'kontrak.lihat', fn: function () { return { ref: refRaw_(), cfg: cfgKlien_(), users: daftarUserPic_(), targets: daftarTargetKlien_(false), antrianBaru: jumlahAntrian_() }; } };
AKSI['data.perubahan'] = { izin: 'kontrak.lihat', fn: function (ctx) { var r = Repo.feedAmbil(ctx.payload.sejak); r.hariIni = hariIni_(); r.notifSeq = Notif.seq(); return r; } };

AKSI['kontrak.op'] = { izin: 'kontrak.lihat', ubah: true, fn: function (ctx) {
  var p = ctx.payload, op = String(p.op || ''), c = ctxKD_(ctx), lama = null, hasil;
  if (p.data) delete p.data.KontrakID;   // ID kontrak baru selalu dibuat server
  if (op === 'kontrak.buat') {
    var no = KD.t((p.data && p.data.f || {}).NoKontrak);
    if (no) { var d = cariNomor_(KD.normKey(no)); if (d) throw Repo.galat('DOBEL', pesanDobel_(d)); }
    hasil = KD.jalankan(op, null, p.data, c);
  } else {
    var row = Repo.besarBaca('Kontrak', p.kid);
    if (!row) {
      var ix = Repo.besarBaca('Indeks', p.kid);
      throw Repo.galat(ix ? 'DI_ARSIP' : 'TIDAK_ADA', ix ? 'Kontrak ini sudah dipindah ke arsip ' + ix.Lokasi.replace('ARSIP_', '') + '. Cari di bagian Kontrak lama untuk membukanya.' : 'Kontrak tidak ditemukan.');
    }
    if (String(row.Version) !== String(p.versi)) throw Repo.galat('KONFLIK', 'Kontrak ' + p.kid + ' baru saja diubah orang lain. Tampilan dimuat ulang; ulangi perubahan Anda bila masih perlu.');
    var b = p.bundle || {};
    lama = { k: bersih_(row), bast: b.bast || [], order: b.order || [], kend: b.kend || [], alias: b.alias || [] };
    if (op === 'kontrak.ubah' && p.data && p.data.f && KD.t(p.data.f.NoKontrak) && KD.normKey(p.data.f.NoKontrak) !== row.NoKontrakNorm) {
      var d2 = cariNomor_(KD.normKey(p.data.f.NoKontrak), p.kid);
      if (d2) throw Repo.galat('DOBEL', pesanDobel_(d2));
    }
    hasil = KD.jalankan(op, lama, p.data, c);
    if (hasil.kosong) return { bundle: lama, seq: Repo.seq(), tempKid: p.tempKid || '' };
  }
  var seq = terapkanHasil_(lama, hasil, ctx);
  return { bundle: hasil.bundle, seq: seq, tempKid: p.tempKid || '' };
} };

AKSI['kontrak.riwayat'] = { izin: 'kontrak.lihat', fn: function (ctx) {
  var kid = String(ctx.payload.kid || ''), lokasi = String(ctx.payload.lokasi || 'AKTIF'), riw;
  if (lokasi === 'AKTIF') riw = Repo.besarCari('RiwayatTahap', 'KontrakID', kid);
  else riw = Repo.arsipAmbil(kid, lokasi).RiwayatTahap;
  var bulan = [], d = new Date();
  for (var i = 0; i < 3; i++) { bulan.push(Utilities.formatDate(new Date(d.getFullYear(), d.getMonth() - i, 1), APP.TZ, 'yyyy-MM')); }
  var log = Repo.logEntitas(kid, bulan).map(function (l) {
    return { waktu: l.Timestamp, user: l.Username, aksi: l.Aksi, id: l.EntitasID, field: l.Field, lama: l.NilaiLama, baru: l.NilaiBaru, catatan: l.Catatan };
  });
  return { riwayat: riw.map(bersih_), log: log.sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; }), bulan: bulan };
} };

AKSI['arsip.cari'] = { izin: 'kontrak.lihat', fn: function (ctx) {
  var q = KD.t(ctx.payload.q), ql = q.toLowerCase(), qn = KD.normKey(q);
  if (q.length < 3) return { hasil: [] };
  var ix = Repo.semua('Indeks').filter(function (r) { return r.Lokasi && r.Lokasi !== 'AKTIF'; }), ids = {};
  ix.forEach(function (r) { ids[r.KontrakID] = r; });
  var alias = {};
  Repo.semua('KontrakAlias').forEach(function (a) {
    if (!ids[a.KontrakID]) return;
    if (String(a.NoAsli).toLowerCase().indexOf(ql) >= 0 || (qn.length >= 4 && String(a.AliasNorm).indexOf(qn) >= 0)) alias[a.KontrakID] = bersih_(a);
  });
  var hasil = ix.filter(function (r) {
    var teks = (r.NoKontrak + ' ' + r.NamaPelanggan + ' ' + r.EndCustomer + ' ' + r.JudulKontrak + ' ' + r.KontrakID).toLowerCase();
    return teks.indexOf(ql) >= 0 || (qn.length >= 4 && String(r.NoKontrakNorm).indexOf(qn) >= 0) || alias[r.KontrakID];
  }).slice(0, 50).map(function (r) { var o = bersih_(r); o.aliasCocok = alias[r.KontrakID] || null; return o; });
  return { hasil: hasil };
} };

AKSI['arsip.buka'] = { izin: 'kontrak.lihat', fn: function (ctx) {
  var kid = String(ctx.payload.kid || ''), ix = Repo.besarBaca('Indeks', kid);
  if (!ix) throw Repo.galat('TIDAK_ADA', 'Kontrak tidak ditemukan di indeks.');
  if (ix.Lokasi === 'AKTIF') return { lokasi: 'AKTIF' };
  var rows = Repo.arsipAmbil(kid, ix.Lokasi);
  rows.KontrakAlias = Repo.besarCari('KontrakAlias', 'KontrakID', kid);
  return { lokasi: ix.Lokasi, bundle: bundleDariBaris_(rows), riwayat: rows.RiwayatTahap.map(bersih_) };
} };

AKSI['arsip.reopen'] = { izin: 'kontrak.update', ubah: true, fn: function (ctx) {
  var p = ctx.payload, kid = String(p.kid || ''), ix = Repo.besarBaca('Indeks', kid);
  if (!ix) throw Repo.galat('TIDAK_ADA', 'Kontrak tidak ditemukan di indeks.');
  if (ix.Lokasi === 'AKTIF') throw Repo.galat('KONFLIK', 'Kontrak ini sudah berada di data aktif. Muat ulang tampilan.');
  var c = ctxKD_(ctx), rows = Repo.arsipAmbil(kid, ix.Lokasi);
  rows.KontrakAlias = Repo.besarCari('KontrakAlias', 'KontrakID', kid);
  var b = bundleDariBaris_(rows), bast = p.bastId || (b.bast.filter(function (x) { return !KD.bool(x.Dihapus); }).slice(-1)[0] || {}).BASTID;
  var data = { bastId: bast, Jenis: p.Jenis, Keterangan: p.Keterangan, tahapReopen: p.tahapReopen, dariArsip: ix.Lokasi.replace('ARSIP_', '') };
  var hasil = KD.jalankan('kendala.buka', b, data, c);      // validasi dulu sebelum memindah apa pun
  Repo.arsipKeluarkan(kid, ix.Lokasi);
  var seq = terapkanHasil_(b, hasil, ctx, { indeksPenuh: true });
  Repo.tulisLog({ user: ctx.user.Username, aksi: 'REOPEN_DARI_ARSIP', entitas: 'Kontrak', id: kid, field: 'Lokasi', lama: ix.Lokasi, baru: 'AKTIF', catatan: KD.t(p.Keterangan) });
  return { bundle: hasil.bundle, seq: seq };
} };

AKSI['arsip.jalankan'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) { return pindahArsip_(ctx.user.Username, 300); } };
AKSI['arsip.pemicu'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
  var baru = pasangPemicuArsip_();
  if (baru) catat_(ctx, 'PASANG_PEMICU', 'Sistem', 'pindahArsipTerjadwal', 'bulanan, tanggal 1 ±01.00');
  return { dipasang: baru, aktif: pemicuArsip_().length > 0 };
} };

AKSI['upload.template'] = { izin: 'kontrak.import', fn: function () {
  return { nama: 'Template_Upload_Kontrak_SKM.xlsx', base64: xlsxDari_('template', isiTemplate_) };
} };
AKSI['upload.laporan'] = { izin: 'kontrak.import', fn: function (ctx) {
  var tabs = ctx.payload.tabs || [];
  return { nama: 'Laporan_error_upload.xlsx', base64: xlsxDari_('laporan', function (f) {
    tabs.forEach(function (t, i) {
      var sh = i === 0 ? f.getSheets()[0] : f.insertSheet(String(t.nama));
      if (i === 0) sh.setName(String(t.nama));
      var aoa = (t.aoa || []).map(function (r) { return r.map(String); }), w = aoa.reduce(function (a, r) { return Math.max(a, r.length); }, 1);
      if (aoa.length) sh.getRange(1, 1, aoa.length, w).setNumberFormat('@').setValues(aoa.map(function (r) { while (r.length < w) r.push(''); return r; }));
    });
  }) };
} };
AKSI['upload.cekNomor'] = { izin: 'kontrak.import', fn: function (ctx) {
  var m = petaNomor_(), out = {};
  (ctx.payload.nomor || []).forEach(function (nk) { if (m[nk]) out[nk] = m[nk]; });
  return { ada: out };
} };

/** Upload & import: izin kontrak.import sudah mencakup membuat kontrak. */
function ctxImport_(ctx) { var c = ctxKD_(ctx); if (c.izin.indexOf('kontrak.daftar') < 0) c.izin = c.izin.concat(['kontrak.daftar']); return c; }

AKSI['upload.simpan'] = { izin: 'kontrak.import', ubah: true, fn: function (ctx) {
  var p = ctx.payload, mode = p.mode === 'perbarui' ? 'perbarui' : 'lewati', file = String(p.file || 'file'), c = ctxImport_(ctx);
  if ((p.rows || []).length > 300) throw Repo.galat('VALIDASI', 'Maksimal 300 baris per bagian.');
  var peta = petaNomor_(), picAktif = daftarUserPic_().filter(function (u) { return u.aktif && u.alias; }).map(function (u) { return u.alias; });
  var hasil = KD.periksaUpload(p.rows || [], { ref: c.ref, cfg: c.cfg, pic: picAktif, bolehPic: ctx.izin.indexOf('pic.atur') >= 0, alias: c.alias, hariIni: hariIni_(),
    cariNomor: function (nk) { return peta[nk] || null; } });
  var so = KD.periksaSO(p.so || [], hasil, function (nk) { return peta[nk] || null; });
  var out = { dibuat: [], diperbarui: [], dilewati: 0, gagal: [], so: 0 }, tambah = { Kontrak: [], BAST: [], OrderInternal: [], Kendala: [], RiwayatTahap: [], Indeks: [] }, bundles = [];
  var semuaB = null;
  hasil.forEach(function (o) {
    if (o.st === 'error') { out.gagal.push({ baris: o.baris, no: o.no, err: o.err }); return; }
    var orders = (o.orders || []).concat(so.filter(function (x) { return x.st === 'ok' && x.kontrak && KD.normKey(x.kontrak.no) === KD.normKey(o.no); })
      .map(function (x) { return { JenisOrder: x.j, NoOrder: x.ono, JenisLayanan: x.lay, JenisPekerjaan: x.pek, JumlahLokasi: x.lok, Keterangan: x.ket }; }));
    var dlm = {}; orders = orders.filter(function (x) { var k = KD.normKey(x.NoOrder); if (dlm[k]) return false; dlm[k] = 1; return true; });
    if (o.st === 'ada') {
      if (mode !== 'perbarui' || !o.ada || o.ada.lokasi !== 'AKTIF') { out.dilewati++; return; }
      semuaB = semuaB || bundleSemua_();
      var bl = semuaB[o.ada.KontrakID];
      if (!bl) { out.dilewati++; return; }
      var ch = KD.perubahanUpload(o, bl.k), f = {};
      ch.forEach(function (x) { f[x[0]] = x[2]; });
      if (!c.izin || ctx.izin.indexOf('pic.atur') < 0) delete f.PIC;
      var lamaB = { k: bl.k, bast: bl.bast, order: bl.order, kend: bl.kend, alias: [] }, cur = lamaB, logs = [], riw = [];
      try {
        if (Object.keys(f).length) { var r1 = KD.jalankan('kontrak.ubah', cur, { f: f }, c); cur = r1.bundle; logs = logs.concat(r1.log); }
        orders.forEach(function (od) {
          if (KD.hidup(cur.order).some(function (x) { return x.NoOrderNorm === KD.normKey(od.NoOrder); })) return;
          var r2 = KD.jalankan('order.simpan', cur, { o: od }, c); cur = r2.bundle; logs = logs.concat(r2.log); out.so++;
        });
      } catch (e) { out.gagal.push({ baris: o.baris, no: o.no, err: [e.message] }); return; }
      if (cur === lamaB) { out.dilewati++; return; }
      logs.forEach(function (l) { l.catatan = [l.catatan, 'upload Excel ' + file + ' baris ' + o.baris].filter(Boolean).join(' · '); });
      terapkanHasil_(lamaB, { bundle: cur, log: logs, riwayat: riw, alias: [] }, ctx, { tanpaFeed: true });
      bundles.push(cur); out.diperbarui.push({ baris: o.baris, KontrakID: cur.k.KontrakID, no: cur.k.NoKontrak });
      return;
    }
    try {
      var tgl = o.tgl ? o.tgl + ' 08:00:00' : '';
      var r = KD.jalankan('kontrak.buat', null, {
        f: { NoKontrak: o.no, JudulKontrak: o.judul, JenisDok: o.jenis, TahunProject: o.tahun, Populasi: o.pop, NamaPelanggan: o.pel, EndCustomer: o.end,
             Segment: o.seg, NilaiKontrak: o.nilai, JumlahLokasi: o.lok, PIC: o.pic },
        orders: orders, dokTagih: o.docFinal, tahapAwal: o.tahap, tglTahap: tgl, ketBast: o.cat,
        kendala: o.kend ? { Jenis: o.kend, Keterangan: o.ket } : null, sumber: 'UPLOAD', catatan: 'upload Excel ' + file + ' baris ' + o.baris
      }, c);
      var b = r.bundle;
      tambah.Kontrak.push(b.k); tambah.BAST = tambah.BAST.concat(b.bast); tambah.OrderInternal = tambah.OrderInternal.concat(b.order);
      tambah.Kendala = tambah.Kendala.concat(b.kend); tambah.RiwayatTahap = tambah.RiwayatTahap.concat(r.riwayat); tambah.Indeks.push(barisIndeks_(b.k));
      peta[b.k.NoKontrakNorm] = { KontrakID: b.k.KontrakID, NoKontrak: b.k.NoKontrak, lokasi: 'AKTIF' };
      r.log.forEach(function (l) { Repo.tulisLog({ user: ctx.user.Username, aksi: l.aksi, entitas: l.entitas, id: l.id, field: l.field, lama: l.lama, baru: l.baru, catatan: l.catatan }); });
      out.so += b.order.length;
      bundles.push(b); out.dibuat.push({ baris: o.baris, KontrakID: b.k.KontrakID, no: b.k.NoKontrak });
    } catch (e) { out.gagal.push({ baris: o.baris, no: o.no, err: [e.message] }); }
  });
  Object.keys(tambah).forEach(function (tab) { if (tambah[tab].length) Repo.besarTambah(tab, tambah[tab]); });
  catat_(ctx, 'UPLOAD_EXCEL', 'Kontrak', file, out.dibuat.length + ' dibuat, ' + out.diperbarui.length + ' diperbarui, ' + out.dilewati + ' dilewati, ' + out.gagal.length + ' error' + (p.bagian ? ' (bagian ' + p.bagian + ')' : ''));
  out.seq = bundles.length ? Repo.feedTambah({ bundles: bundles }) : Repo.seq();
  out.bundles = bundles;
  return out;
} };

// ---------------- import sheet FF format lama (§11.1, F3)
AKSI['import.simpan'] = { izin: 'kontrak.import', ubah: true, fn: function (ctx) {
  var p = ctx.payload, file = String(p.file || 'file'), rows = p.rows || [];
  if (rows.length > 300) throw Repo.galat('VALIDASI', 'Maksimal 300 baris per bagian.');
  wajib_(p.map && p.map.no >= 0, 'Kolom No. kontrak belum dipetakan.');
  // referensi baru yang dicentang: tambahkan sekali (bagian berikutnya melihatnya sudah ada)
  var refBaru = p.refBaru || {}, ditambah = [], TAB = { Populasi: 'Ref_Populasi', Segment: 'Ref_Segment' };
  Object.keys(refBaru).forEach(function (k) {
    if (!refBaru[k]) return;
    var tab = TAB[k.split(':')[0]], val = String(k.slice(k.indexOf(':') + 1)).trim();
    if (!tab || !val || val.length > 40) return;
    var ada = Repo.semua(tab), sama = ada.some(function (r) { return String(r.Kode).toLowerCase() === val.toLowerCase() || String(r.Label).toLowerCase() === val.toLowerCase(); });
    if (sama) return;
    var urut = ada.reduce(function (m, r) { return Math.max(m, Domain.num(r.Urutan, 0)); }, 0) + 1;
    Repo.tambah(tab, { Kode: val, Label: val, Aktif: 'TRUE', Urutan: String(urut), UpdatedBy: ctx.user.Username });
    ditambah.push(k);
  });
  if (ditambah.length) catat_(ctx, 'UBAH_PENGATURAN', 'Referensi', '—', 'tambah dari import data lama: ' + ditambah.join(', '));
  var c = ctxImport_(ctx), peta = petaNomor_();
  var aliasAktif = {}; daftarUserPic_().forEach(function (u) { if (u.aktif && u.alias) aliasAktif[u.alias] = 1; });
  var petaPic = {}; Object.keys(p.pic || {}).forEach(function (k) { if (aliasAktif[p.pic[k]]) petaPic[k] = p.pic[k]; });
  var hasil = KD.periksaImport(rows, { map: p.map, nilai: p.nilai || {}, pic: petaPic, refBaru: refBaru, ref: c.ref, cfg: c.cfg,
    bolehPic: ctx.izin.indexOf('pic.atur') >= 0, alias: ctx.user.AliasPIC || '', cariNomor: function (nk) { return peta[nk] || null; } });
  var out = { dibuat: [], dilewati: 0, gagal: [], refBaru: ditambah }, tambah = { Kontrak: [], BAST: [], OrderInternal: [], Kendala: [], RiwayatTahap: [], Indeks: [] }, bundles = [];
  hasil.forEach(function (x) {
    if (x.st === 'error') { out.gagal.push({ baris: x.baris, no: x.no, err: x.err }); return; }
    if (x.st === 'ada') { out.dilewati++; return; }
    try {
      var r = KD.jalankan('kontrak.buat', null, KD.dataImport(x, file), c), b = r.bundle;
      tambah.Kontrak.push(b.k); tambah.BAST = tambah.BAST.concat(b.bast); tambah.Kendala = tambah.Kendala.concat(b.kend);
      tambah.RiwayatTahap = tambah.RiwayatTahap.concat(r.riwayat); tambah.Indeks.push(barisIndeks_(b.k));
      peta[b.k.NoKontrakNorm] = { KontrakID: b.k.KontrakID, NoKontrak: b.k.NoKontrak, lokasi: 'AKTIF' };
      r.log.forEach(function (l) { Repo.tulisLog({ user: ctx.user.Username, aksi: l.aksi, entitas: l.entitas, id: l.id, field: l.field, lama: l.lama, baru: l.baru, catatan: l.catatan }); });
      bundles.push(b); out.dibuat.push({ baris: x.baris, KontrakID: b.k.KontrakID, no: b.k.NoKontrak, status: b.k.StatusKontrak });
    } catch (e) { out.gagal.push({ baris: x.baris, no: x.no, err: [e.message] }); }
  });
  Object.keys(tambah).forEach(function (tab) { if (tambah[tab].length) Repo.besarTambah(tab, tambah[tab]); });
  catat_(ctx, 'IMPORT_DATA_LAMA', 'Kontrak', file, out.dibuat.length + ' diimport, ' + out.dilewati + ' dilewati, ' + out.gagal.length + ' error' + (p.bagian ? ' (bagian ' + p.bagian + ')' : ''));
  if (ditambah.length) Repo.feedTambah({ muatRef: true });
  out.seq = bundles.length ? Repo.feedTambah({ bundles: bundles }) : Repo.seq();
  out.bundles = bundles;
  if (ditambah.length) out.ref = refRaw_();
  return out;
} };

// ---------------- dashboard: jumlah update 7 hari per user dari Log, diringkas sekali per jam (§10)
var AKSI_UPDATE_ = { Kontrak: 1, BAST: 1, Kendala: 1, OrderInternal: 1 };
function ringkasUpdate_() {
  var hari = [], now = new Date();
  for (var i = 6; i >= 0; i--) hari.push(Utilities.formatDate(new Date(now.getTime() - i * 864e5), APP.TZ, 'yyyy-MM-dd'));
  var bulan = {}; hari.forEach(function (h) { bulan[h.slice(0, 7)] = 1; });
  var alias = {}; Repo.semua('Users').forEach(function (u) { alias[u.Username] = u.AliasPIC || ''; });
  var per = {};
  Object.keys(bulan).forEach(function (ym) {
    Repo.logBulan(ym).forEach(function (l) {
      if (!AKSI_UPDATE_[l.Entitas] || l.Hasil === 'GAGAL' || l.Hasil === 'DITOLAK') return;
      var h = String(l.Timestamp).slice(0, 10), i = hari.indexOf(h);
      if (i < 0) return;
      var u = per[l.Username] = per[l.Username] || { username: l.Username, alias: alias[l.Username] || '', n: [0, 0, 0, 0, 0, 0, 0], bantu: 0, terakhir: null };
      u.n[i]++;
      if (/bantu \(PIC/.test(l.Catatan || '') && !/^BUAT_(KONTRAK|BAST)$/.test(l.Aksi)) u.bantu++;   // mendaftarkan kontrak untuk PIC lain bukan "bantu"
      if (!u.terakhir || String(l.Timestamp) > u.terakhir.waktu) u.terakhir = { waktu: String(l.Timestamp), aksi: l.Aksi, id: l.EntitasID };
    });
  });
  return { dibuat: Repo.sekarang(), hari: hari, user: Object.keys(per).map(function (k) { return per[k]; }) };
}
AKSI['dashboard.ringkas'] = { izin: 'dashboard.lihat', fn: function (ctx) {
  var c = CacheService.getScriptCache(), x = !ctx.payload.segarkan && c.get('dash7');
  if (x) return JSON.parse(x);
  var r = ringkasUpdate_();
  c.put('dash7', JSON.stringify(r), 3600);
  return r;
} };

// ---------------- pengaturan referensi (§5.1, §5.2, §5.5)
function cekKode_(kode) { return /^[A-Z][A-Z0-9_]{1,31}$/.test(kode); }
function simpanDaftar_(ctx, tab, list, kunci, label) {
  var lama = Repo.semua(tab), kodeLama = lama.map(function (r) { return r[kunci]; }), kodeBaru = list.map(function (r) { return r[kunci]; });
  kodeLama.forEach(function (k) { wajib_(kodeBaru.indexOf(k) >= 0, label + ' "' + k + '" tidak boleh dihapus. Nonaktifkan saja supaya riwayat tetap utuh.'); });
  wajib_(new Set(kodeBaru).size === kodeBaru.length, 'Ada kode yang dobel.');
  var by = {}; lama.forEach(function (r) { by[r[kunci]] = r; });
  var catatan = [];
  list.forEach(function (r) {
    var l = by[r[kunci]];
    if (!l) catatan.push('tambah ' + r[kunci]);
    else Object.keys(r).forEach(function (c) { if (c !== 'UpdatedAt' && c !== 'UpdatedBy' && String(l[c]) !== String(r[c])) catatan.push(r[kunci] + '.' + c + ': ' + l[c] + ' → ' + r[c]); });
    r.UpdatedBy = ctx.user.Username;
  });
  if (!catatan.length) return false;
  Repo.gantiSemua(tab, list);
  catat_(ctx, 'UBAH_PENGATURAN', tab, '—', catatan.slice(0, 30).join('; ') + (catatan.length > 30 ? '; …' : ''));
  return true;
}
function bastOpenPerTahap_() {
  var ref = KD.siapkanRef(refRaw_()), n = {};
  Repo.semua('BAST').forEach(function (b) { if (!KD.bool(b.Dihapus) && !KD.bastClose(b, ref)) n[b.KodeTahap] = (n[b.KodeTahap] || 0) + 1; });
  return n;
}

AKSI['pengaturan.tahap'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
  var list = (ctx.payload.list || []).map(function (r, i) {
    var o = { Kode: KD.t(r.Kode).toUpperCase(), Urutan: String(i + 1), Label: KD.t(r.Label), Penutup: KD.bool(r.Penutup) ? 'TRUE' : 'FALSE',
              BatasAgingHari: KD.t(r.BatasAgingHari) || '14', Aktif: KD.bool(r.Aktif) ? 'TRUE' : 'FALSE' };
    wajib_(cekKode_(o.Kode), 'Kode tahap "' + o.Kode + '" harus 2–32 huruf kapital/angka/garis bawah, diawali huruf.');
    wajib_(o.Label, 'Label tahap ' + o.Kode + ' wajib diisi.');
    wajib_(/^\d+$/.test(o.BatasAgingHari) && +o.BatasAgingHari >= 1 && +o.BatasAgingHari <= 365, 'Batas aging ' + o.Kode + ' harus 1–365 hari.');
    return o;
  });
  wajib_(list.filter(function (r) { return r.Aktif === 'TRUE' && r.Penutup === 'TRUE'; }).length === 1, 'Harus ada tepat satu tahap penutup yang aktif.');
  wajib_(list.some(function (r) { return r.Aktif === 'TRUE' && r.Penutup !== 'TRUE'; }), 'Harus ada minimal satu tahap aktif yang bukan penutup.');
  var open = bastOpenPerTahap_();
  list.forEach(function (r) { if (r.Aktif !== 'TRUE' && open[r.Kode]) throw Repo.galat('MASIH_DIPAKAI', 'Tahap ' + r.Label + ' masih dipakai ' + open[r.Kode] + ' BAST OPEN. Pindahkan dulu ke tahap lain.'); });
  var lamaPenutup = Repo.semua('Ref_Tahap').filter(function (r) { return KD.bool(r.Penutup); }).map(function (r) { return r.Kode; }).join();
  list.forEach(function (r) { if (r.Penutup === 'TRUE' && lamaPenutup.split(',').indexOf(r.Kode) < 0 && open[r.Kode]) throw Repo.galat('VALIDASI', 'Tahap ' + r.Label + ' masih berisi BAST OPEN; tidak bisa dijadikan penutup.'); });
  var berubah = simpanDaftar_(ctx, 'Ref_Tahap', list, 'Kode', 'Tahap');
  var n = berubah ? hitungUlang_() : 0;
  if (berubah) Repo.feedTambah({ muatUlang: true, alasan: 'tahap diubah' });
  return { berubah: berubah, dihitungUlang: n, ref: refRaw_() };
} };

AKSI['pengaturan.pindahTahap'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
  var dari = String(ctx.payload.dari || ''), ke = String(ctx.payload.ke || ''), ket = KD.t(ctx.payload.ket), c = ctxKD_(ctx), tk = c.ref.T[ke];
  wajib_(tk && tk.Aktif && !tk.Penutup, 'Tahap tujuan harus aktif dan bukan tahap penutup.');
  wajib_(dari !== ke, 'Tahap asal dan tujuan sama.');
  var m = bundleSemua_(), n = 0;
  Object.keys(m).forEach(function (kid) {
    var b = m[kid], lama = { k: b.k, bast: b.bast, order: b.order, kend: b.kend, alias: [] }, cur = lama, logs = [], riw = [];
    b.bast.filter(function (x) { return x.KodeTahap === dari && !KD.bool(x.Dihapus) && !KD.bastClose(x, c.ref); }).forEach(function (x) {
      var r = KD.jalankan('bast.tahap', cur, { id: x.BASTID, ke: ke, ket: ket || 'dipindah massal dari tahap ' + dari }, c);
      cur = r.bundle; logs = logs.concat(r.log); riw = riw.concat(r.riwayat); n++;
    });
    if (cur !== lama) terapkanHasil_(lama, { bundle: cur, log: logs, riwayat: riw, alias: [] }, ctx, { tanpaFeed: true });
  });
  catat_(ctx, 'PINDAH_TAHAP_MASSAL', 'Ref_Tahap', dari + '→' + ke, n + ' BAST');
  if (n) Repo.feedTambah({ muatUlang: true, alasan: 'pindah tahap massal' });
  return { dipindah: n };
} };

AKSI['pengaturan.kendala'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
  var list = (ctx.payload.list || []).map(function (r, i) {
    var o = { Kode: KD.t(r.Kode).toUpperCase(), Label: KD.t(r.Label), WajibKeterangan: KD.bool(r.WajibKeterangan) ? 'TRUE' : 'FALSE',
              MemicuReopen: KD.bool(r.MemicuReopen) ? 'TRUE' : 'FALSE', Aktif: KD.bool(r.Aktif) ? 'TRUE' : 'FALSE', Urutan: String(i + 1),
              UicOtomatis: KD.t(r.UicOtomatis) || 'MANUAL', DetilOtomatis: KD.t(r.DetilOtomatis).slice(0, 200), Arsipkan: KD.bool(r.Arsipkan) ? 'TRUE' : 'FALSE' };
    wajib_(cekKode_(o.Kode), 'Kode kendala "' + o.Kode + '" harus 2–32 huruf kapital/angka/garis bawah, diawali huruf.');
    wajib_(o.Label, 'Label kendala ' + o.Kode + ' wajib diisi.');
    return o;
  });
  var berubah = simpanDaftar_(ctx, 'Ref_Kendala', list, 'Kode', 'Jenis kendala');
  if (berubah) Repo.feedTambah({ muatRef: true });
  return { berubah: berubah, ref: refRaw_() };
} };

AKSI['pengaturan.push'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
  var ref = KD.siapkanRef(refRaw_()), kondisi = {};
  var list = (ctx.payload.list || []).map(function (r, i) {
    var o = { Urutan: String(i + 1), Kondisi: KD.t(r.Kondisi).toUpperCase(), Nilai: KD.t(r.Nilai), Aktif: KD.bool(r.Aktif) ? 'TRUE' : 'FALSE' };
    var k = o.Kondisi, sah = ['CLOSE', 'SISA_LOKASI', 'BELUM_ADA_BAST', 'KENDALA:*'].indexOf(k) >= 0 ||
      (k.indexOf('KENDALA:') === 0 && ref.KD[k.slice(8)]) || (k.indexOf('TAHAP:') === 0 && ref.T[k.slice(6)]);
    wajib_(sah, 'Kondisi "' + k + '" tidak dikenal.');
    wajib_(o.Nilai, 'Teks Kendala Umum untuk ' + k + ' wajib diisi.');
    wajib_(o.Nilai.length <= 80, 'Teks Kendala Umum maksimal 80 karakter.');
    wajib_(!kondisi[k], 'Kondisi ' + k + ' muncul dua kali.');
    kondisi[k] = 1;
    return o;
  });
  wajib_(list.length, 'Minimal satu aturan.');
  var lama = Repo.semua('Ref_NilaiPush').map(function (r) { return [r.Kondisi, r.Nilai, r.Aktif].join('|'); }).join('\n');
  var baru = list.map(function (r) { return [r.Kondisi, r.Nilai, r.Aktif].join('|'); }).join('\n');
  if (lama === baru) return { berubah: false, ref: refRaw_() };
  list.forEach(function (r) { r.UpdatedBy = ctx.user.Username; });
  Repo.gantiSemua('Ref_NilaiPush', list);
  catat_(ctx, 'UBAH_NILAI_PUSH', 'Ref_NilaiPush', '—', list.length + ' aturan');
  var n = hitungUlang_();
  Repo.feedTambah({ muatUlang: true, alasan: 'aturan Nilai Push diubah' });
  return { berubah: true, dihitungUlang: n, ref: refRaw_() };
} };

AKSI['pengaturan.ref'] = { izin: 'pengaturan.kelola', ubah: true, fn: function (ctx) {
  var tab = { jenisDok: 'Ref_JenisDok', populasi: 'Ref_Populasi', segment: 'Ref_Segment', dokTagih: 'Ref_DokTagih', uic: 'Ref_UIC' }[ctx.payload.jenis];
  wajib_(tab, 'Jenis referensi tidak dikenal.');
  var list = (ctx.payload.list || []).map(function (r, i) {
    var o = { Kode: KD.t(r.Kode), Label: KD.t(r.Label) || KD.t(r.Kode), Aktif: KD.bool(r.Aktif) ? 'TRUE' : 'FALSE', Urutan: String(i + 1) };
    wajib_(o.Kode && o.Kode.length <= 40, 'Kode referensi wajib diisi (maks. 40 karakter).');
    return o;
  });
  if (tab === 'Ref_DokTagih') wajib_(list.some(function (r) { return r.Kode === 'BAST' && r.Aktif === 'TRUE'; }) && list.some(function (r) { return r.Kode === 'BAA' && r.Aktif === 'TRUE'; }), 'BAST dan BAA harus tetap aktif.');
  var berubah = simpanDaftar_(ctx, tab, list, 'Kode', 'Referensi');
  if (berubah) Repo.feedTambah({ muatRef: true });
  return { berubah: berubah, ref: refRaw_() };
} };

// ===== 50_Setup.js =====
/**
 * Dijalankan dari editor Apps Script (pilih fungsi → Run). Hasilnya tampil di Execution log.
 */

/** Sekali saat pemasangan: membuat database, migrasi skema, isi awal, dan admin awal. Aman dijalankan ulang. */
function setup() {
  pastikanIzin_();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Ada proses lain yang sedang berjalan. Coba lagi sebentar.');
  try {
    var props = PropertiesService.getScriptProperties(), id = props.getProperty('DB_ID');
    if (id) {
      try { SpreadsheetApp.openById(id); }
      catch (e) { throw new Error('Database tersimpan (DB_ID) tidak bisa dibuka: ' + e.message + '. Bila memang ingin membuat database baru, hapus properti DB_ID di Project Settings › Script properties.'); }
      console.log('Database sudah ada. Memeriksa migrasi skema …');
    } else {
      Repo.buatDatabase();
      console.log('Membuat file database "' + APP.NAMA_DB + '" di My Drive akun ini …  OK');
    }
    var langkah = Repo.migrasi('setup()');
    langkah.forEach(function (l) { console.log('  ' + l); });
    if (!langkah.length) console.log('  Skema sudah versi terbaru (v' + APP.SKEMA + ').');

    if (!Repo.semua('Users').length) {
      var pw = buatAdmin_('admin', 'Admin awal', 'setup()');
      Repo.tulisLog({ user: 'sistem', aksi: 'SETUP', entitas: '_Meta', id: APP.NAMA_DB, catatan: 'database & admin awal dibuat' });
      console.log('Admin awal dibuat →  username: admin   password sementara: ' + pw);
      console.log('  Simpan password ini sekarang. Tidak ditampilkan lagi; wajib diganti saat login pertama.');
    } else {
      console.log('User sudah ada; admin awal tidak dibuat ulang. Lupa password admin? Jalankan pulihkanAdmin().');
    }
    try { console.log(pasangPemicuArsip_() ? 'Pemicu pindah arsip bulanan dipasang (tanggal 1, ±01.00).' : 'Pemicu pindah arsip bulanan sudah ada.'); }
    catch (e) { console.log('Pemicu arsip belum bisa dipasang: ' + e.message + ' — jalankan mintaIzin lalu setup() lagi.'); }
    try { console.log(pasangPemicuSinkron_() ? 'Pemicu sinkron otomatis dipasang (tiap 15 menit; jam aktif ' + aturJam_().dari + '–' + aturJam_().sampai + ').' : 'Pemicu sinkron otomatis sudah ada.'); }
    catch (e) { console.log('Pemicu sinkron otomatis belum bisa dipasang: ' + e.message + ' — jalankan mintaIzin lalu setup() lagi.'); }
    console.log('Selesai (aplikasi v' + APP.VERSI + ', skema v' + APP.SKEMA + '). Buka Web app URL untuk login.');
  } finally { try { Repo.flushLog(); } finally { lock.releaseLock(); } }
}

/**
 * Darurat: bila tidak ada admin yang bisa login. Mengaktifkan/membuat user "admin" dengan role ADMIN
 * dan password sementara baru. Hanya bisa dijalankan pemilik script dari editor.
 */
function pulihkanAdmin() {
  pastikanIzin_();
  return Repo.kunci(function () {
    var peta = Domain.petaRole(Repo.semua('Ref_Role'));
    if (!peta.ADMIN || peta.ADMIN.indexOf('user.kelola') < 0) {
      if (peta.ADMIN) Repo.ubah('Ref_Role', 'ADMIN', { Izin: ROLE_AWAL.ADMIN.join(',') }, 'pulihkanAdmin()');
      else Repo.tambah('Ref_Role', { Role: 'ADMIN', Izin: ROLE_AWAL.ADMIN.join(','), UpdatedBy: 'pulihkanAdmin()' });
      console.log('Role ADMIN dikembalikan ke izin penuh.');
    }
    var pw;
    if (Repo.cari('Users', 'admin')) {
      pw = Auth.passwordAcak();
      var salt = Auth.saltBaru(), u = Repo.cari('Users', 'admin');
      Repo.ubah('Users', 'admin', { Role: 'ADMIN', Aktif: 'TRUE', PasswordHash: Auth.hash(pw, salt), Salt: salt, WajibGantiPassword: 'TRUE',
        GagalLogin: '0', TerkunciSampai: '', SesiVersi: String(Domain.num(u.SesiVersi, 0) + 1) }, 'pulihkanAdmin()');
    } else pw = buatAdmin_('admin', 'Admin awal', 'pulihkanAdmin()');
    Repo.tulisLog({ user: 'sistem', aksi: 'PULIHKAN_ADMIN', entitas: 'Users', id: 'admin', catatan: 'dijalankan dari editor' });
    console.log('User "admin" aktif dengan password sementara: ' + pw + '  (wajib diganti saat login)');
  });
}

/** Jalankan dari editor bila aplikasi melapor izin Google belum lengkap. */
function mintaIzin() {
  pastikanIzin_();
  console.log('Semua izin sudah diberikan. Muat ulang halaman web app.');
}

/** Memunculkan layar izin Google bila ada izin yang belum dicentang (layar ber-kotak-centang tidak muncul otomatis lagi). */
function pastikanIzin_() {
  if (typeof ScriptApp !== 'undefined' && ScriptApp.requireAllScopes) ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
}

function buatAdmin_(username, nama, oleh) {
  var pw = Auth.passwordAcak(), salt = Auth.saltBaru();
  Repo.tambah('Users', { Username: username, Nama: nama, AliasPIC: '', Role: 'ADMIN', PasswordHash: Auth.hash(pw, salt), Salt: salt,
    Aktif: 'TRUE', WajibGantiPassword: 'TRUE', GagalLogin: '0', TerkunciSampai: '', LoginTerakhir: '', PunyaAktivitas: 'TRUE',
    SesiVersi: '0', CreatedBy: oleh, UpdatedBy: oleh });
  return pw;
}

// ===== 60_Sync.js =====
/**
 * F4a · Sinkron ke sheet unit lewat script penerima (§8): target, wizard, Cek saja, Update ke GSheet, jejak sel, riwayat push.
 * Pemanggilan ke sheet unit dilakukan DI LUAR kunci global supaya simpan kontrak tim tidak tertahan; kunci hanya saat mencatat hasil.
 */
var KOL_PUSH_ = ['Waktu', 'Oleh', 'Jenis', 'TargetID', 'Tab', 'Baris', 'KontrakID', 'NoKontrak', 'Field', 'NilaiLama', 'NilaiBaru', 'Pelaku', 'WaktuKejadian'];
var KOL_SINKRON_ = ['Waktu', 'Oleh', 'Jenis', 'TargetID', 'Tab', 'BarisCocok', 'SelDitulis', 'Gagal', 'Alarm', 'Detail'];

function rahasia_(id) { return PropertiesService.getScriptProperties().getProperty('RAHASIA_' + id) || ''; }
function cekUrl_(url) {
  url = String(url || '').trim();
  wajib_(/^https:\/\/script\.google\.com\/(a\/[^\/]+\/)?macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url), 'Web App URL harus berbentuk https://script.google.com/macros/s/…/exec (salin dari Deploy › Manage deployments di sheet unit).');
  return url;
}
/** Panggil script penerima. Galat yang dimengerti pengguna bila URL/akses/kode salah. */
var WAKTU_ = { t0: 0, sheet: [] };   // catatan waktu satu aksi (Cek/Update/Tes): total & tiap panggilan ke sheet unit
function mulaiWaktu_() { WAKTU_ = { t0: Date.now(), sheet: [], skm: [] }; }
/** Catat lama satu langkah di SKM sejak t0 (rincian "di SKM" pada hasil Cek/Update). */
function tandaWaktu_(nama, t0) { if (WAKTU_.skm) WAKTU_.skm.push({ nama: nama, ms: Date.now() - t0 }); return Date.now(); }
function ringkasWaktu_() { var tot = WAKTU_.t0 ? Date.now() - WAKTU_.t0 : 0, sh = WAKTU_.sheet.reduce(function (a, x) { return a + x.ms; }, 0); return { total: tot, sheet: WAKTU_.sheet.slice(), skm: Math.max(0, tot - sh), skmLangkah: (WAKTU_.skm || []).slice(), penerima: WAKTU_.penerima || null }; }
/** Isi jawaban yang bukan JSON (halaman galat Google), dipendekkan untuk pesan. */
function cuplik_(teks) {
  var t = String(teks || ''), m = t.match(/<title>([^<]*)<\/title>/i), isi = t.replace(/<head[\s\S]*?<\/head>|<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  return ((m && m[1].trim() ? m[1].trim() + ' — ' : '') + isi).slice(0, 220);
}
function panggilPenerima_(url, secret, aksi, data) {
  var body = { secret: secret, aksi: aksi }; for (var k in (data || {})) body[k] = data[k];
  var opsi = { method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true, followRedirects: true,
    // token akun SKM: perlu bila web app sheet unit diset "Siapa saja yang memiliki Akun Google"; tidak berpengaruh bila "Siapa saja"
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } };
  var res, code, teks, j = null, coba = 0, t0;
  // jawaban bukan JSON / HTTP 5xx biasanya gangguan sesaat di Google: coba sekali lagi (aman juga untuk "tulis": nilai sama & kunci dicek ulang)
  while (true) {
    coba++; t0 = Date.now();
    try { res = UrlFetchApp.fetch(url, opsi); }
    catch (e) { WAKTU_.sheet.push({ aksi: aksi, ms: Date.now() - t0, gagal: 1 }); throw Repo.galat('KONEKSI', 'Tidak bisa menghubungi script penerima: ' + e.message); }
    WAKTU_.sheet.push({ aksi: aksi, ms: Date.now() - t0 });
    code = res.getResponseCode(); teks = res.getContentText ? res.getContentText() : ''; j = null;
    if (code === 401 || code === 403) throw Repo.galat('KONEKSI', 'Web app sheet unit menolak akses (HTTP ' + code + '). Di sheet unit buka Deploy › Manage deployments › Edit, lalu pilih Who has access: "Anyone" / "Siapa saja" (bukan "Siapa saja yang memiliki Akun Google"), Version: New version › Deploy.');
    if (code === 200) { try { j = JSON.parse(teks); } catch (e) { j = null; } }
    if (j || coba >= 2 || (code !== 200 && code < 500)) break;
    Utilities.sleep(1500);
  }
  if (code !== 200) throw Repo.galat('KONEKSI', 'Script penerima menjawab HTTP ' + code + (coba > 1 ? ' (sudah dicoba 2×)' : '') + '. Cek URL dan deployment-nya. Isi jawaban: ' + cuplik_(teks));
  if (!j) throw Repo.galat('KONEKSI', 'Jawaban bukan dari script penerima SKM (sudah dicoba 2×). Isi jawaban: "' + cuplik_(teks) + '". Bila isinya pesan galat Google, buka project script penerima › Eksekusi untuk melihat penyebabnya. Pastikan juga URL berakhiran /exec dan akses web app "Siapa saja".');
  if (!j.ok) throw Repo.galat(j.kode === 'KODE_SALAH' || j.kode === 'BELUM_DIISI' ? 'KODE_RAHASIA' : (j.kode || 'PENERIMA'), j.pesan || 'Script penerima menolak permintaan.');
  return j;
}
function targetLengkap_(id) {
  var t = Repo.cari('Target', id); wajib_(t, 'Target tidak ditemukan.', 'TIDAK_ADA');
  return { t: bersih_(t), kolom: Repo.semua('TargetKolom').filter(function (k) { return k.TargetID === id; }).map(bersih_), secret: rahasia_(id) };
}
/** Konfigurasi dari payload wizard (belum disimpan) atau dari DB. */
function konfig_(p) {
  if (p.id) {
    var c = targetLengkap_(p.id), kf = p.konfig;
    if (kf) {   // pratinjau dari wizard (belum disimpan): pakai pengaturan wizard, bukan yang tersimpan; tidak mengisi Antrian
      if (kf.kolom) c.kolom = kf.kolom;
      if (kf.nilai) c.nilai = kf.nilai;
      if (kf.target) { c.t = Object.assign({}, c.t); ['FilterJudul', 'FilterTeks', 'ModeTab', 'TabNama', 'CaraTerbaru', 'FormatTanggal', 'AliasHeaderKunci', 'BarisHeader', 'VersiScript'].forEach(function (k) { if (kf.target[k] !== undefined) c.t[k] = kf.target[k]; }); }
      c.pratinjau = true;
    }
    return c;
  }
  var k = p.konfig || {};
  wajib_(k.target, 'Konfigurasi target kosong.');
  return { t: k.target, kolom: k.kolom || [], nilai: k.nilai || [], secret: String(k.rahasia || (k.target.TargetID ? rahasia_(k.target.TargetID) : '')), baru: true };
}
function logBulan_(prefix, kolom, rows) {
  if (!rows.length) return;
  var ym = Repo.sekarang().slice(0, 7), kunci = 'LOG_' + ym.slice(0, 4);
  Repo.tambahKeFile(Repo.bukaFile(kunci, true), kunci, prefix + '-' + ym, kolom, rows.map(function (o) { return kolom.map(function (c) { return o[c] === undefined || o[c] === null ? '' : String(o[c]); }); }));
}
function bacaLogBulan_(prefix, kolom, ym) {
  var f = Repo.bukaFile('LOG_' + ym.slice(0, 4), false), sh = f && f.getSheetByName(prefix + '-' + ym);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, kolom.length).getValues().map(function (r) { var o = {}; kolom.forEach(function (c, i) { o[c] = String(r[i]); }); return o; });
}
function syncLogTerbaru_(n) {
  var ym = Repo.sekarang().slice(0, 7), rows = bacaLogBulan_('Sinkron', KOL_SINKRON_, ym);
  if (rows.length < n) { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); rows = bacaLogBulan_('Sinkron', KOL_SINKRON_, Utilities.formatDate(d, APP.TZ, 'yyyy-MM')).concat(rows); }
  return rows.slice(-n).reverse();
}
/** Indeks kontrak untuk pencocokan nomor: aktif (bundle), nomor lama, arsip tahunan, diarsipkan manual. */
function indeksSync_() {
  var semuaB = bundleSemua_(), byNorm = {}, out = {};
  Object.keys(semuaB).forEach(function (kid) { var b = semuaB[kid]; byNorm[b.k.NoKontrakNorm] = b; });
  Repo.semua('Indeks').forEach(function (r) { if (r.Lokasi && r.Lokasi !== 'AKTIF') out[r.NoKontrakNorm] = { status: 'ARSIP', kid: r.KontrakID }; });
  // F4b.2: diarsipkan "Selesai" / karena kendala → nilai akhirnya tetap ditulis sekali (lalu dilewati lewat jejak sel); Dobel/Batal → dilewati
  var stArsip = function (b) { return !KD.bool(b.k.Arsip) ? { status: 'AKTIF', bundle: b } : KD.arsipTulis(b.k) ? { status: 'AKTIF', bundle: b, arsip: true } : { status: 'DIARSIPKAN', kid: b.k.KontrakID }; };
  Object.keys(byNorm).forEach(function (nk) { out[nk] = stArsip(byNorm[nk]); });
  Repo.semua('KontrakAlias').forEach(function (a) {
    if (out[a.AliasNorm]) return;
    var b = semuaB[a.KontrakID];
    if (b) out[a.AliasNorm] = stArsip(b);
  });
  return out;
}
function jejakTarget_(id, tab) {
  var m = {};
  Repo.semua('JejakSel').forEach(function (j) { if (j.TargetID === id && j.Tab === tab) m[j.NoKontrakNorm + '|' + j.Field] = j.NilaiDitulis; });
  return m;
}

/** Filter baris (F4a.1): hanya baris yang kolom FilterJudul berisi salah satu teks (mis. "FF"). */
function filterTarget_(t) {
  var j = String(t.FilterJudul || '').trim();
  return j ? { judul: j, teks: String(t.FilterTeks || 'FF').split(',').map(function (x) { return x.trim(); }).filter(Boolean) } : null;
}
/** Terjemahan nilai per field (F4a.1): { field: { nilaiSKM: nilaiSheet } } untuk kolom yang Terjemah = TRUE. */
function terjemahTarget_(c) {
  var on = {}; c.kolom.forEach(function (k) { if (k.Arah === 'TULIS' && Domain.bool(k.Terjemah)) on[k.Field] = {}; });
  var src = c.nilai || Repo.semua('TargetNilai').filter(function (x) { return x.TargetID === c.t.TargetID; });
  src.forEach(function (x) { if (on[x.Field] && String(x.NilaiSheet || '').trim()) on[x.Field][x.NilaiSKM] = String(x.NilaiSheet).trim(); });
  return on;
}
/** Script penerima v1: info → baca judul → baca kolom (3 panggilan); filter dikerjakan di SKM. */
function bacaV1_(c, tab, filter) {
  var t = c.t, h = panggilPenerima_(t.WebAppUrl, c.secret, 'baca', { tab: tab, header: 15 }), out = { err: [], warn: [], pos: {}, rows: [], luar: [] };
  var kunci = c.kolom.filter(function (k) { return k.Arah === 'KUNCI'; })[0];
  out.hdrRow = SKD.cariBarisHeader(h.header, kunci.JudulHeader, String(kunci.AliasHeader || t.AliasHeaderKunci || '').split(','));
  if (!out.hdrRow) { out.err.push('Header "' + kunci.JudulHeader + '" tidak ditemukan (atau lebih dari sekali) di 15 baris teratas'); return out; }
  var kol = c.kolom.concat(filter ? [{ Field: '__FILTER', Arah: 'KUNCI', JudulHeader: filter.judul }] : []), pm = SKD.petakan(h.header[out.hdrRow - 1], kol);
  out.pos = pm.pos; out.err = pm.err; out.warn = pm.warn; out.header = h.header[out.hdrRow - 1];
  if (out.err.length) return out;
  var tulis = c.kolom.filter(function (k) { return k.Arah === 'TULIS'; }).map(function (k) { return k.Field; }), baca = c.kolom.filter(function (k) { return k.Arah === 'BACA' && pm.pos[k.Field]; }).map(function (k) { return k.Field; });
  var cols = [pm.pos.KUNCI].concat(tulis.concat(baca).map(function (f) { return pm.pos[f]; }), filter ? [pm.pos.__FILTER] : []);
  var d = panggilPenerima_(t.WebAppUrl, c.secret, 'baca', { tab: tab, dari: out.hdrRow + 1, kolom: cols, formula: tulis.map(function (f) { return pm.pos[f]; }) });
  var fset = {}; tulis.forEach(function (f) { (d.formula[pm.pos[f]] || []).forEach(function (r) { fset[r + ',' + f] = 1; }); });
  var teks = filter ? filter.teks.map(function (x) { return x.toUpperCase(); }) : [];
  (d.kolom[pm.pos.KUNCI] || []).forEach(function (v, i) {
    if (!String(v).trim()) return;
    var r = out.hdrRow + 1 + i, fv = filter ? String((d.kolom[pm.pos.__FILTER] || [])[i] || '') : '';
    if (filter && !teks.some(function (x) { return fv.toUpperCase().indexOf(x) >= 0; })) { out.luar.push({ r: r, kunci: v, fv: fv }); return; }
    var row = { r: r, kunci: v, v: {}, fm: [], fv: fv };
    tulis.concat(baca).forEach(function (f) { row.v[f] = (d.kolom[pm.pos[f]] || [])[i]; if (fset[r + ',' + f]) row.fm.push(f); });
    out.rows.push(row);
  });
  return out;
}
/** Script penerima v2: satu panggilan "ambil" (penerima mencari kolom lewat judul dan menyaring baris). */
function bacaV2_(c, tab, filter) {
  var kol = c.kolom.map(function (k) { return { f: k.Field, arah: k.Arah, judul: k.JudulHeader, alias: k.Field === 'KUNCI' ? String(k.AliasHeader || c.t.AliasHeaderKunci || '') : String(k.AliasHeader || '') }; });
  var a = panggilPenerima_(c.t.WebAppUrl, c.secret, 'ambil', { tab: tab, hdrRow: Number(c.t.BarisHeader) || 0, kolom: kol, filter: filter });
  if (a && a.ms) WAKTU_.penerima = a.ms;   // v4: rincian waktu di dalam script penerima
  return a;
}
/**
 * Inti Cek saja: pilih tab → cari kolom lewat judul → (saring baris milik FF) → rencana. Tidak menulis apa pun ke sheet unit.
 * Script penerima v2: 1 panggilan; v1: 3 panggilan.
 */
function jalankanCek_(c) {
  mulaiWaktu_();
  var t = c.t, v2 = Number(t.VersiScript || 0) >= 2, filter = filterTarget_(t), a = null, tabs, info;
  var kunci = c.kolom.filter(function (k) { return k.Arah === 'KUNCI'; })[0];
  wajib_(kunci, 'Target belum punya kolom kunci.');
  if (v2) {
    try { a = bacaV2_(c, t.ModeTab === 'FIXED' ? t.TabNama : (t.TabTerakhirDipakai || ''), filter); }
    catch (e) { if (e.kode !== 'AKSI') throw e; v2 = false; a = null; }   // script di sheet ternyata masih v1
  }
  if (v2) {
    tabs = a.tabs; info = { versi: Number(t.VersiScript), tabs: tabs, panggilan: 1 };
  } else {
    var i0 = panggilPenerima_(t.WebAppUrl, c.secret, 'info', {});
    tabs = i0.tabs.map(function (x) { return x.nama; }); info = { nama: i0.nama, versi: i0.versi, pencatat: i0.pencatat, tabs: tabs, panggilan: 3 };
  }
  var out = { target: t.TargetID || '', nama: t.Nama, info: info, alarm: [], tabBaru: '', filter: filter };
  var pilih = SKD.pilihTab(tabs, t), tab = pilih;
  if (!pilih) throw Repo.galat('TAB_TIDAK_ADA', t.ModeTab === 'TERBARU' ? 'Tidak ada tab yang cocok dengan pola "' + t.TabNama + '".' : 'Tab "' + t.TabNama + '" tidak ada di sheet unit.');
  if (t.ModeTab === 'TERBARU' && t.TabTerakhirDipakai && pilih !== t.TabTerakhirDipakai) {
    out.tabBaru = pilih;
    if (Domain.bool(Repo.config('KONFIRMASI_TAB_BARU', 'TRUE')) && tabs.indexOf(t.TabTerakhirDipakai) >= 0) {
      tab = t.TabTerakhirDipakai;
      out.alarm.push({ j: 'TAB_BERGANTI', txt: 'Tab baru "' + pilih + '" terdeteksi. Sampai dikonfirmasi (Pakai tab baru), target ini hanya Cek saja pada tab ' + tab + '.' });
    }
  }
  out.tab = tab; out.titikAwal = !t.TabTerakhirDipakai || tab !== t.TabTerakhirDipakai;
  if (v2) { if (a.tabTidakAda || a.tab !== tab) { a = bacaV2_(c, tab, filter); info.panggilan = 2; } }
  else a = bacaV1_(c, tab, filter);
  out.hdrRow = a.hdrRow; out.warn = a.warn || []; out.pos = {}; Object.keys(a.pos || {}).forEach(function (f) { if (f !== '__FILTER') out.pos[f] = a.pos[f]; });
  if (a.pos && a.pos.__FILTER) out.posFilter = a.pos.__FILTER;
  if ((a.err || []).length) { out.batal = true; out.alarm.push({ j: 'KOLOM_BERUBAH', txt: a.err.join('; ') + ' di tab ' + tab + '. Seluruh tab dilewati; SKM tidak menebak kolom. Perbaiki judul di sheet atau ubah pemetaan.' }); return out; }
  var tulis = c.kolom.filter(function (k) { return k.Arah === 'TULIS'; }).map(function (k) { return k.Field; });
  var bacaF = c.kolom.filter(function (k) { return k.Arah === 'BACA'; }).map(function (k) { return k.Field; });
  var baris = (a.rows || []).map(function (row) {
    var sel = {}, baca = {};
    tulis.forEach(function (f) { sel[f] = { v: (row.v || {})[f], formula: (row.fm || []).indexOf(f) >= 0 }; });
    bacaF.forEach(function (f) { if (row.v && row.v[f] !== undefined) baca[f] = String(row.v[f]); });
    return { r: row.r, kunci: row.kunci, sel: sel, baca: baca };
  });
  var tW = Date.now();
  var idx = indeksSync_(), jejak = out.titikAwal ? {} : jejakTarget_(t.TargetID, tab);
  if (out.titikAwal) baris.forEach(function (b) { var hit = idx[SKD.normKey(b.kunci)]; if (hit && hit.status === 'AKTIF') tulis.forEach(function (f) { if (f !== 'TGL_UPDATE' && !b.sel[f].formula) jejak[hit.bundle.k.NoKontrakNorm + '|' + f] = String(b.sel[f].v || '').trim(); }); });
  out.jejakAwal = out.titikAwal ? jejak : null;
  var riwayat = tulis.some(function (f) { return f.indexOf('TGL_TAHAP:') === 0; }) ? Repo.semua('RiwayatTahap') : [];
  var ref = KD.siapkanRef(refRaw_());
  tW = tandaWaktu_('baca database', tW);
  out.rencana = SKD.rencana({ baris: baris, tulis: tulis, cari: function (nk) { return idx[nk] || null; }, jejak: jejak, ref: ref, riwayat: riwayat,
    fmtTgl: t.FormatTanggal || 'dd/MM/yyyy', hariIni: Repo.sekarang().slice(0, 10), terjemah: terjemahTarget_(c), luar: a.luar || [] });
  out.alarm = out.alarm.concat(out.rencana.alarm);
  tandaWaktu_('rencana', tW);
  out.tulis = tulis;
  // kontrak baru dari sheet (baris milik FF yang nomornya belum ada di SKM) → Antrian
  var perBaris = {}; baris.forEach(function (b) { perBaris[b.r] = b; });
  // nomor yang dulu sudah diabaikan di Antrian tidak dihitung lagi sebagai nomor baru (F4a.2)
  var statusAntrian = {}; Repo.semua('Antrian').forEach(function (a) { statusAntrian[a.NoKontrakNorm] = a.Status; });
  out.rencana.n.abai = 0;
  out.rencana.rows.forEach(function (x) { if (x.st === 'BARU' && statusAntrian[SKD.normKey(x.raw)] === 'DIABAIKAN') { x.st = 'ABAI'; out.rencana.n.baru--; out.rencana.n.abai++; } });
  out.baru = out.rencana.rows.filter(function (x) { return x.st === 'BARU'; }).map(function (x) { return { r: x.r, raw: x.raw, baca: perBaris[x.r].baca }; });
  // F4b.2: nomor baru yang "mirip" nomor kontrak yang sudah ada (sama bila titik, garis miring, strip, spasi diabaikan) → dikonfirmasi dulu, tidak disamakan otomatis
  if (out.baru.length) {
    var longgar = {}; Object.keys(idx).forEach(function (nk) { var h = idx[nk], lk = kunciLonggar_(nk); if (lk && !longgar[lk]) longgar[lk] = { nk: nk, kid: h.bundle ? h.bundle.k.KontrakID : h.kid, no: h.bundle ? h.bundle.k.NoKontrak : '' }; });
    out.baru.forEach(function (x) { var m = longgar[kunciLonggar_(SKD.normKey(x.raw))]; if (m) x.mirip = m; });
  }
  out.luar = a.luar || []; out.pratinjau = !!c.pratinjau;
  out.barisData = baris; out.idx = idx; out.jejakMap = jejak; out.header = a.header || [];
  return out;
}
/** Simpan nomor baru ke Antrian sekali per nomor (§9); yang masih BARU diperbarui datanya. Dipanggil di dalam kunci. */
function kunciLonggar_(nk) { return String(nk || '').replace(/[^A-Z0-9]/g, ''); }
function simpanAntrian_(id, tab, baru, hasil) {
  hasil = hasil || {}; hasil.mirip = 0;
  if (!baru || !baru.length) return 0;
  var now = Repo.sekarang(), ada = {}, n = 0;
  Repo.semua('Antrian').forEach(function (a) { ada[a.NoKontrakNorm] = a; });
  baru.forEach(function (x) {
    var nk = SKD.normKey(x.raw), a = ada[nk], data = JSON.stringify(x.baca || {});
    if (a) {
      if (a.Status === 'BARU') Repo.ubah('Antrian', a.AntrianID, { TargetID: id, Tab: tab, Baris: String(x.r), Data: data, TerakhirDilihat: now });
      else if (a.Status === 'BUKAN_FF') { Repo.ubah('Antrian', a.AntrianID, { Status: 'BARU', TargetID: id, Tab: tab, Baris: String(x.r), Data: data, TerakhirDilihat: now, Catatan: 'dibuka lagi: kini di baris milik FF', DiprosesOleh: '', DiprosesPada: '' }); a.Status = 'BARU'; n++; }   // kini baris milik FF
      return;
    }
    var aid = 'A-' + ('0000' + Repo.nomorBaru('ANTRIAN')).slice(-4), m = x.mirip;
    Repo.tambah('Antrian', { AntrianID: aid, TargetID: id, Tab: tab, Baris: String(x.r), NoKontrak: String(x.raw).trim(), NoKontrakNorm: nk, Data: data, Status: m ? 'MIRIP' : 'BARU',
      KontrakID: m ? m.kid : '', Catatan: m ? 'mirip dengan ' + (m.no || m.nk) : '', PertamaDilihat: now, TerakhirDilihat: now });
    ada[nk] = { Status: m ? 'MIRIP' : 'BARU', AntrianID: aid }; if (m) hasil.mirip++; else n++;
  });
  return n;
}
/** Nomor di Antrian yang ternyata ada di baris milik unit lain (di luar filter FF) → ditutup otomatis, bukan tugas FF. */
function bersihkanAntrian_(luar, baru) {
  if (!luar || !luar.length) return 0;
  var peta = {}, now = Repo.sekarang(), n = 0, ff = {};
  (baru || []).forEach(function (x) { ff[SKD.normKey(x.raw)] = 1; });   // nomor yang juga ada di baris milik FF tetap milik FF (tidak bolak-balik)
  luar.forEach(function (x) { var nk = SKD.normKey(x.kunci); if (!ff[nk]) peta[nk] = x; });
  Repo.semua('Antrian').forEach(function (a) {
    var x = a.Status === 'BARU' && peta[a.NoKontrakNorm]; if (!x) return;
    Repo.ubah('Antrian', a.AntrianID, { Status: 'BUKAN_FF', Catatan: 'Otomatis: di sheet baris ' + x.r + ' milik UIC "' + String(x.fv || '').trim() + '" (bukan FF)', DiprosesOleh: 'SISTEM', DiprosesPada: now }); n++;
  });
  return n;
}
/** Ringkasan untuk browser (tanpa data internal). */
function ringkasCek_(r) {
  var rows = r.rencana ? r.rencana.rows.map(function (x) { return { r: x.r, raw: x.raw, kid: x.kid || '', st: x.st, sel: x.sel }; }) : [];
  return { target: r.target, nama: r.nama, tab: r.tab, tabBaru: r.tabBaru, titikAwal: r.titikAwal, hdrRow: r.hdrRow, info: r.info, batal: !!r.batal, warn: r.warn || [],
           pos: r.pos || {}, huruf: Object.keys(r.pos || {}).reduce(function (o, f) { o[f] = SKD.huruf(r.pos[f]); return o; }, {}),
           alarm: r.alarm, n: r.rencana ? r.rencana.n : null, rows: rows, tulis: r.tulis || [], filter: r.filter || null, hurufFilter: r.posFilter ? SKD.huruf(r.posFilter) : '',
           baru: (r.baru || []).length, antrianBaru: r.antrianBaru || 0, antrianBersih: r.antrianBersih || 0, pratinjau: !!r.pratinjau, waktu: ringkasWaktu_() };
}
function catatHasil_(id, patch, logRow, cek, galat) {
  Repo.kunci(function () {
    if (id && cek && !cek.pratinjau && cek.header && cek.header.length) patch.DaftarJudul = JSON.stringify(cek.header.map(function (h) { return String(h).trim(); }).slice(0, 200));
    if (id) { patch.SeqCek = String(Repo.dataSeq()); if (logRow.Oleh === 'otomatis') patch.TerakhirOtomatis = Repo.sekarang(); Repo.ubah('Target', id, patch, logRow.Oleh); }
    if (id && cek && !cek.pratinjau) { var hs = {}; cek.antrianBaru = simpanAntrian_(id, cek.tab, cek.baru, hs); cek.miripBaru = hs.mirip; cek.antrianBersih = bersihkanAntrian_(cek.luar, cek.baru); }
    logBulan_('Sinkron', KOL_SINKRON_, [logRow]);
    if (id) { try { notifSinkron_(id, cek, galat); } catch (e) { console.error('Notif sinkron gagal: ' + (e.stack || e.message)); Notif.lupakan(); } }
  });
  Repo.feedTambah({ muatRef: true });
}
function alarmSingkat_(a) { return JSON.stringify((a || []).slice(0, 20).map(function (x) { return { j: x.j, r: x.r || '', kid: x.kid || '', txt: String(x.txt).slice(0, 300) }; })); }
function daftarTargetKlien_(lengkap) {
  return Repo.semua('Target').map(function (t) {
    var o = { TargetID: t.TargetID, Nama: t.Nama, ModeTab: t.ModeTab, TabNama: t.TabNama, Tab: t.TabTerakhirDipakai, TabBaru: t.TabBaru, Aktif: Domain.bool(t.Aktif),
              TerakhirCek: t.TerakhirCek, TerakhirUpdate: t.TerakhirUpdate, StatusTerakhir: t.StatusTerakhir, PesanTerakhir: t.PesanTerakhir, Otomatis: t.Otomatis || 'CEK', TerakhirOtomatis: t.TerakhirOtomatis, alarm: [] };
    try { o.alarm = JSON.parse(t.AlarmTerakhir || '[]'); } catch (e) { o.alarm = []; }
    if (lengkap) {
      Object.keys(t).forEach(function (k) { if (k !== '_row' && !(k in o)) o[k] = t[k]; });
      o.adaRahasia = !!rahasia_(t.TargetID);
      o.kolom = Repo.semua('TargetKolom').filter(function (k) { return k.TargetID === t.TargetID; }).map(bersih_);
      o.nilai = Repo.semua('TargetNilai').filter(function (k) { return k.TargetID === t.TargetID; }).map(bersih_);
    }
    return o;
  });
}

AKSI['target.list'] = { izin: 'sinkron.jalankan', fn: function () {
  // F4a.3: ringkasan tulis hari ini per target (dari log Push bulan ini)
  var hariIni = Repo.sekarang().slice(0, 10), tulis = {};
  bacaLogBulan_('Push', KOL_PUSH_, hariIni.slice(0, 7)).forEach(function (x) {
    if (String(x.Waktu).slice(0, 10) !== hariIni) return;
    var o = tulis[x.TargetID] = tulis[x.TargetID] || { kali: {}, sel: 0 }; o.kali[x.Waktu] = 1; o.sel++;
  });
  Object.keys(tulis).forEach(function (id) { tulis[id] = { kali: Object.keys(tulis[id].kali).length, sel: tulis[id].sel }; });
  return { targets: daftarTargetKlien_(true), log: syncLogTerbaru_(30), versiScript: RECEIVER_VERSI, tulisHariIni: tulis, otomatis: statusOtomatis_() };
} };
/** F4a.3: riwayat sel yang ditulis SKM ke satu sheet unit (bulan ini + bulan lalu), terbaru dulu. */
AKSI['target.riwayatTulis'] = { izin: 'sinkron.jalankan', fn: function (ctx) {
  var id = String(ctx.payload.id || ''); wajib_(Repo.cari('Target', id), 'Target tidak ditemukan.', 'TIDAK_ADA');
  var ym = Repo.sekarang().slice(0, 7), y = +ym.slice(0, 4), m = +ym.slice(5, 7), lalu = (m === 1 ? (y - 1) + '-12' : y + '-' + ('0' + (m - 1)).slice(-2)), rows = [];
  [lalu, ym].forEach(function (b) { rows = rows.concat(bacaLogBulan_('Push', KOL_PUSH_, b).filter(function (x) { return x.TargetID === id; })); });
  rows.sort(function (a, b) { return a.Waktu < b.Waktu ? 1 : a.Waktu > b.Waktu ? -1 : 0; });
  return { rows: rows.slice(0, 1000).map(function (x) { return { Waktu: x.Waktu, Oleh: x.Oleh, Tab: x.Tab, Baris: x.Baris, KontrakID: x.KontrakID, NoKontrak: x.NoKontrak, Field: x.Field, NilaiLama: x.NilaiLama, NilaiBaru: x.NilaiBaru }; }),
           total: rows.length, dari: lalu };
} };
AKSI['target.script'] = { izin: 'target.kelola', fn: function () { return { kode: RECEIVER_CODE, versi: RECEIVER_VERSI }; } };
AKSI['target.rahasiaBaru'] = { izin: 'target.kelola', fn: function () { return { rahasia: Utilities.getUuid().replace(/-/g, '').slice(0, 24) }; } };
AKSI['target.rahasia'] = { izin: 'target.kelola', fn: function (ctx) {
  var id = String(ctx.payload.id || ''); wajib_(Repo.cari('Target', id), 'Target tidak ditemukan.', 'TIDAK_ADA');
  catat_(ctx, 'LIHAT_RAHASIA', 'Target', id, 'kode rahasia ditampilkan');
  return { rahasia: rahasia_(id) };
} };
/** Tes koneksi: info dari script penerima (tab, versi, pencatat). */
AKSI['target.tes'] = { izin: 'sinkron.jalankan', fn: function (ctx) {
  var p = ctx.payload, c = p.id && !p.url ? targetLengkap_(p.id) : { t: { WebAppUrl: cekUrl_(p.url) }, secret: String(p.rahasia || (p.id ? rahasia_(p.id) : '')) };
  wajib_(c.secret, 'Kode rahasia belum diisi.');
  mulaiWaktu_();
  var i = panggilPenerima_(c.t.WebAppUrl, c.secret, 'info', {});
  if (p.id && !p.url) Repo.kunci(function () { Repo.ubah('Target', p.id, { VersiScript: String(i.versi), SpreadsheetID: i.id, NamaFile: i.nama }, ctx.user.Username); });
  return { nama: i.nama, id: i.id, versi: i.versi, versiTerbaru: RECEIVER_VERSI, pencatat: i.pencatat, tabs: i.tabs, zona: i.zona, waktu: ringkasWaktu_() };
} };
/** 15 baris teratas sebuah tab (wizard langkah pemetaan). */
AKSI['target.header'] = { izin: 'target.kelola', fn: function (ctx) {
  var p = ctx.payload, c = p.id && !p.url ? targetLengkap_(p.id) : { t: { WebAppUrl: cekUrl_(p.url) }, secret: String(p.rahasia || (p.id ? rahasia_(p.id) : '')) };
  var h = panggilPenerima_(c.t.WebAppUrl, c.secret, 'baca', { tab: String(p.tab || ''), header: 15 });
  return { header: h.header, lastRow: h.lastRow, lastCol: h.lastCol };
} };
AKSI['target.simpan'] = { izin: 'target.kelola', ubah: true, fn: function (ctx) {
  var p = ctx.payload, t = p.target || {}, kolom = (p.kolom || []).filter(function (k) { return String(k.JudulHeader || '').trim(); }), oleh = ctx.user.Username;
  var nama = String(t.Nama || '').trim(); wajib_(nama && nama.length <= 80, 'Nama target wajib diisi (maks 80 karakter).');
  var url = cekUrl_(t.WebAppUrl);
  wajib_(t.ModeTab === 'FIXED' || t.ModeTab === 'TERBARU', 'Mode tab harus FIXED atau TERBARU.');
  wajib_(String(t.TabNama || '').trim(), t.ModeTab === 'TERBARU' ? 'Pola nama tab wajib diisi.' : 'Tab wajib dipilih.');
  if (t.ModeTab === 'TERBARU') wajib_(SKD.polaRegex(t.TabNama).urut.length >= 1, 'Pola nama tab harus memuat MMM/MM dan YYYY/YY.');
  var e = SKD.validasi(kolom); wajib_(!e.length, e.join(' '));
  kolom.forEach(function (k) { wajib_(['KUNCI', 'TULIS', 'BACA'].indexOf(k.Arah) >= 0 && SKD.arahField(k.Field) === k.Arah || (k.Field === 'KUNCI' && k.Arah === 'KUNCI'), 'Arah kolom ' + k.Field + ' tidak sesuai.'); });
  var id = String(t.TargetID || ''), lama = id ? Repo.cari('Target', id) : null, rahasia = String(p.rahasia || '').trim();
  if (id) wajib_(lama, 'Target tidak ditemukan.', 'TIDAK_ADA');
  wajib_(rahasia || (lama && rahasia_(id)), 'Kode rahasia wajib diisi.');
  if (!id) id = 'T' + ('0' + Repo.nomorBaru('TARGET')).slice(-2);
  var data = { Nama: nama, ModeKoneksi: 'RECEIVER', WebAppUrl: url, ModeTab: t.ModeTab, TabNama: String(t.TabNama).trim(), CaraTerbaru: t.CaraTerbaru === 'POSISI_TERAKHIR' ? 'POSISI_TERAKHIR' : 'TANGGAL_DI_NAMA',
               BarisHeader: String(t.BarisHeader || ''), AliasHeaderKunci: String(t.AliasHeaderKunci || ''), FilterJudul: String(t.FilterJudul || '').trim(), FilterTeks: String(t.FilterTeks || '').trim(), FormatTanggal: String(t.FormatTanggal || 'dd/MM/yyyy'), Aktif: t.Aktif === false ? 'FALSE' : 'TRUE',
               VersiScript: String(t.VersiScript || (lama && lama.VersiScript) || ''), SpreadsheetID: String(t.SpreadsheetID || (lama && lama.SpreadsheetID) || ''), NamaFile: String(t.NamaFile || (lama && lama.NamaFile) || '') };
  if (lama) {
    if (lama.ModeTab !== data.ModeTab || lama.TabNama !== data.TabNama) { data.TabTerakhirDipakai = ''; data.TabBaru = ''; }
    Repo.ubah('Target', id, data, oleh, p.version);
  } else { data.TargetID = id; data.CreatedBy = oleh; data.UpdatedBy = oleh; data.StatusTerakhir = 'BARU'; data.PesanTerakhir = 'Belum pernah dicek';
    data.Otomatis = 'CEK'; data.CekSampai = tanggalPlusHari_(Domain.num(Repo.config('CEK_SAJA_HARI', '2'), 2));   // F4b: sheet baru mulai "Cek saja" dulu
    Repo.tambah('Target', data); }
  if (rahasia) PropertiesService.getScriptProperties().setProperty('RAHASIA_' + id, rahasia);
  var lain = Repo.semua('TargetKolom').filter(function (k) { return k.TargetID !== id; }).map(bersih_);
  Repo.gantiSemua('TargetKolom', lain.concat(kolom.map(function (k) { return { TargetID: id, Field: k.Field, Arah: k.Arah, JudulHeader: String(k.JudulHeader).trim(), AliasHeader: String(k.AliasHeader || ''), KolomTerakhir: String(k.KolomTerakhir || ''), Terjemah: k.Arah === 'TULIS' && Domain.bool(k.Terjemah) ? 'TRUE' : '' }; })));
  if (p.nilai) {
    var nl = Repo.semua('TargetNilai').filter(function (x) { return x.TargetID !== id; }).map(bersih_);
    Repo.gantiSemua('TargetNilai', nl.concat((p.nilai || []).filter(function (x) { return String(x.NilaiSKM || '').trim(); }).map(function (x) { return { TargetID: id, Field: String(x.Field), NilaiSKM: String(x.NilaiSKM).trim(), NilaiSheet: String(x.NilaiSheet || '').trim() }; })));
  }
  if (data.FilterJudul) wajib_(data.FilterTeks, 'Isi teks filter (mis. FF).');
  catat_(ctx, lama ? 'UBAH_TARGET' : 'BUAT_TARGET', 'Target', id, nama + ' · ' + data.ModeTab + ' ' + data.TabNama + ' · ' + kolom.length + ' kolom (' + kolom.filter(function (k) { return k.Arah === 'TULIS'; }).map(function (k) { return k.Field; }).join(', ') + ')' + (rahasia ? ' · kode rahasia ' + (lama ? 'diganti' : 'disimpan') : ''));
  Repo.feedTambah({ muatRef: true });
  return { id: id, targets: daftarTargetKlien_(true) };
} };
AKSI['target.aktif'] = { izin: 'target.kelola', ubah: true, fn: function (ctx) {
  var id = String(ctx.payload.id || ''), aktif = !!ctx.payload.aktif;
  Repo.ubah('Target', id, { Aktif: aktif ? 'TRUE' : 'FALSE' }, ctx.user.Username);
  catat_(ctx, 'UBAH_TARGET', 'Target', id, aktif ? 'diaktifkan' : 'dinonaktifkan');
  Repo.feedTambah({ muatRef: true });
  return { targets: daftarTargetKlien_(true) };
} };
/** Cek saja: tidak menulis apa pun ke sheet unit. Untuk target tersimpan, hasilnya dicatat di riwayat sinkron. */
AKSI['target.cek'] = { izin: 'sinkron.jalankan', fn: function (ctx) { return cekTarget_(konfig_(ctx.payload), ctx.user.Username); } };
/** Cek saja satu target (manual atau otomatis). Untuk target tersimpan: hasil, Antrian, potret data & notifikasi dicatat. */
function cekTarget_(c, oleh) {
  var r;
  wajib_(c.secret, 'Kode rahasia belum diisi.');
  try { r = jalankanCek_(c); }
  catch (e) {
    if (!c.baru && !c.pratinjau && e.kode) catatHasil_(c.t.TargetID, { TerakhirCek: Repo.sekarang(), StatusTerakhir: 'ERROR', PesanTerakhir: e.message, AlarmTerakhir: alarmSingkat_([{ j: e.kode, txt: e.message }]) },
      { Waktu: Repo.sekarang(), Oleh: oleh, Jenis: 'CEK', TargetID: c.t.TargetID, Tab: '', BarisCocok: 0, SelDitulis: 0, Gagal: 1, Alarm: 1, Detail: e.kode + ': ' + e.message }, null, e);
    throw e;
  }
  if (!c.baru && !c.pratinjau) { if (c.editAwal) r.edit = c.editAwal; ambilEdit_(c, r); }
  if (!c.baru) {
    var tC = Date.now(), n = r.rencana ? r.rencana.n : { cocok: 0, tulis: 0 };
    catatHasil_(c.t.TargetID, { TerakhirCek: Repo.sekarang(), StatusTerakhir: r.batal || r.tabBaru ? 'ALARM' : r.alarm.length ? 'PERINGATAN' : 'OK', TabBaru: r.tabBaru && r.tab !== r.tabBaru ? r.tabBaru : '',
      PesanTerakhir: r.batal ? r.alarm[0].j + ': tab dilewati' : (n.cocok + ' baris cocok · ' + n.tulis + ' sel akan ditulis' + (r.alarm.length ? ' · ' + r.alarm.length + ' alarm' : '') + ((r.baru || []).length ? ' · ' + r.baru.length + ' nomor baru' : '')), AlarmTerakhir: alarmSingkat_(r.alarm) },
      { Waktu: Repo.sekarang(), Oleh: oleh, Jenis: 'CEK', TargetID: c.t.TargetID, Tab: r.tab, BarisCocok: n.cocok || 0, SelDitulis: 0, Gagal: 0, Alarm: r.alarm.length, Detail: r.batal ? r.alarm[0].txt : (r.filter ? (n.diluarFilter || 0) + ' baris bukan milik FF dilewati' : '') }, r);
    tandaWaktu_('simpan hasil & Antrian', tC);
  }
  return ringkasCek_(r);
}
/** Update ke GSheet: Cek ulang, lalu satu permintaan tulis (penerima mengunci, membaca ulang judul & kunci, menulis). */
AKSI['target.update'] = { izin: 'sinkron.jalankan', fn: function (ctx) {
  var p = ctx.payload, out = updateTarget_(String(p.id || ''), ctx.user.Username, { kid: p.kid ? String(p.kid) : '' });
  catat_(ctx, 'SINKRON_UPDATE', 'Target', String(p.id || ''), out.nama + ' · tab ' + out.tab + ' · ' + (out.ditulis || 0) + ' sel ditulis' + (p.kid ? ' (hanya kontrak ' + p.kid + ')' : ''));
  return out;
} };
/** Update ke GSheet satu target. opt.kid: hanya sel kontrak itu (tombol "Kirim ke sheet sekarang"). */
function updateTarget_(id, oleh, opt) {
  opt = opt || {};
  var c = targetLengkap_(id), now = Repo.sekarang(), r;
  wajib_(Domain.bool(c.t.Aktif), 'Target nonaktif. Aktifkan dulu.');
  var props = PropertiesService.getScriptProperties(), kunciSibuk = 'SIBUK_' + id, sibuk = Number(props.getProperty(kunciSibuk) || 0);
  if (sibuk && Date.now() - sibuk < 5 * 60000) throw Repo.galat('SIBUK', 'Update ke sheet ' + c.t.Nama + ' sedang berjalan (otomatis atau oleh anggota tim lain). Coba lagi sebentar.');
  props.setProperty(kunciSibuk, String(Date.now()));
  try { return updateTarget2_(c, id, oleh, opt, now); }
  catch (e) {
    if (e.kode && e.kode !== 'SIBUK' && e.kode !== 'VALIDASI') catatHasil_(id, { TerakhirCek: now, StatusTerakhir: 'ERROR', PesanTerakhir: e.message, AlarmTerakhir: alarmSingkat_([{ j: e.kode, txt: e.message }]) },
      { Waktu: now, Oleh: oleh, Jenis: 'UPDATE', TargetID: id, Tab: '', BarisCocok: 0, SelDitulis: 0, Gagal: 1, Alarm: 1, Detail: e.kode + ': ' + e.message }, null, e);
    throw e;
  } finally { props.deleteProperty(kunciSibuk); }
}
function updateTarget2_(c, id, oleh, opt, now) {
  var r = jalankanCek_(c), log = { Waktu: now, Oleh: oleh, Jenis: 'UPDATE', TargetID: id, Tab: r.tab, BarisCocok: r.rencana ? r.rencana.n.cocok : 0, SelDitulis: 0, Gagal: 0, Alarm: r.alarm.length, Detail: '' };
  if (r.batal || (r.tabBaru && r.tab !== r.tabBaru)) {
    log.Jenis = 'BATAL'; log.Gagal = 1; log.Detail = r.alarm[0] ? r.alarm[0].j + ': ' + r.alarm[0].txt : 'dibatalkan';
    catatHasil_(id, { TerakhirCek: now, StatusTerakhir: 'ALARM', TabBaru: r.tabBaru && r.tab !== r.tabBaru ? r.tabBaru : '', PesanTerakhir: 'Update ditahan: ' + (r.alarm[0] ? r.alarm[0].j : ''), AlarmTerakhir: alarmSingkat_(r.alarm) }, log, r);
    var hb = ringkasCek_(r); hb.ditahan = true; return hb;
  }
  if (opt.edit) r.edit = opt.edit;
  ambilEdit_(c, r);
  var plan = r.rencana, kunciBaris = {}, sel = [];
  if (opt.kid) plan.tulis = plan.tulis.filter(function (x) { return x.kid === opt.kid; });
  plan.tulis.forEach(function (x) { kunciBaris[x.r] = SKD.normKey(plan.rows.filter(function (y) { return y.r === x.r; })[0].raw); sel.push({ r: x.r, c: r.pos[x.field], v: x.v }); });
  var harap = c.kolom.filter(function (k) { return k.Arah !== 'BACA'; }).map(function (k) { return { c: r.pos[k.Field], judul: k.JudulHeader }; });
  var hasil = { ok: true, ditulis: 0, dilewati: [] };
  if (sel.length || (r.titikAwal && !opt.kid)) {
    try {
      hasil = panggilPenerima_(c.t.WebAppUrl, c.secret, 'tulis', { tab: r.tab, hdrRow: r.hdrRow, harap: harap, kunci: { c: r.pos.KUNCI, baris: kunciBaris }, sel: sel,
        pantau: { judul: c.kolom.filter(function (k) { return k.Arah === 'TULIS'; }).map(function (k) { return k.JudulHeader; }), hdr: (function () { var o = {}; o[r.tab] = r.hdrRow; return o; })(), hdrDefault: r.hdrRow } });
    } catch (e) {
      log.Jenis = 'BATAL'; log.Gagal = 1; log.Detail = (e.kode || 'ERROR') + ': ' + e.message;
      catatHasil_(id, { TerakhirCek: now, StatusTerakhir: 'ALARM', PesanTerakhir: 'Update dibatalkan: ' + e.message, AlarmTerakhir: alarmSingkat_([{ j: e.kode || 'ERROR', txt: e.message }].concat(r.alarm)) }, log, null, e);
      var hg = ringkasCek_(r); hg.batalTulis = { kode: e.kode || 'ERROR', pesan: e.message }; return hg;
    }
  }
  var lewat = {}; (hasil.dilewati || []).forEach(function (x) { lewat[x.r + ',' + x.c] = 1; });
  var ditulis = plan.tulis.filter(function (x) { return !lewat[x.r + ',' + r.pos[x.field]]; });
  var tS = Date.now();
  Repo.kunci(function () {
    // jejak sel: titik awal tab baru + nilai yang baru ditulis (TGL_UPDATE tidak dijejak)
    var jejakAda = Repo.semua('JejakSel').map(bersih_), keep = jejakAda.filter(function (j) { return j.TargetID !== id; }), mine = {};
    jejakAda.forEach(function (j) { if (j.TargetID === id && j.Tab === r.tab) mine[j.NoKontrakNorm + '|' + j.Field] = j; });   // tab lama dibuang
    if (r.jejakAwal && !opt.kid) Object.keys(r.jejakAwal).forEach(function (k) { if (!mine[k]) { var p = k.split('|'); mine[k] = { TargetID: id, Tab: r.tab, NoKontrakNorm: p[0], Field: p[1], NilaiDitulis: r.jejakAwal[k], WaktuTulis: now, Baris: '', KontrakID: '' }; } });
    ditulis.forEach(function (x) { if (x.field === 'TGL_UPDATE') return; mine[x.nk + '|' + x.field] = { TargetID: id, Tab: r.tab, NoKontrakNorm: x.nk, Field: x.field, NilaiDitulis: x.v, WaktuTulis: now, Baris: String(x.r), KontrakID: x.kid }; });
    // semua baris tempat kontrak itu muncul (bisa lebih dari satu karena periode tagih)
    var barisK = {}; plan.rows.forEach(function (row) { if (row.kid) (barisK[row.kid] = barisK[row.kid] || []).push(row.r); });
    Object.keys(mine).forEach(function (k) { var m = mine[k]; if (m.TargetID !== id) return;
      if (!m.KontrakID) { var hit = plan.rows.filter(function (row) { return row.kid && SKD.normKey(row.raw) === m.NoKontrakNorm; })[0]; if (hit) m.KontrakID = hit.kid; }
      if (m.KontrakID && barisK[m.KontrakID]) m.Baris = barisK[m.KontrakID].join(','); });
    Repo.gantiSemua('JejakSel', keep.concat(Object.keys(mine).map(function (k) { return mine[k]; })));
    logBulan_('Push', KOL_PUSH_, ditulis.map(function (x) { return { Waktu: now, Oleh: oleh, Jenis: 'TULIS', TargetID: id, Tab: r.tab, Baris: x.r, KontrakID: x.kid, NoKontrak: x.no, Field: x.field, NilaiLama: x.now, NilaiBaru: x.v }; }));
  });
  log.SelDitulis = ditulis.length; log.Detail = (hasil.dilewati || []).length ? (hasil.dilewati.length + ' sel berformula dilewati saat menulis') : (r.titikAwal ? 'tab ' + r.tab + ' pertama kali dipakai: nilai yang ada dijadikan titik awal' : '');
  catatHasil_(id, { TerakhirCek: now, TerakhirUpdate: now, TabTerakhirDipakai: r.tab, TabBaru: '', StatusTerakhir: r.alarm.length ? 'PERINGATAN' : 'OK',
    PesanTerakhir: plan.n.cocok + ' baris cocok · ' + ditulis.length + ' sel ditulis' + (r.alarm.length ? ' · ' + r.alarm.length + ' alarm' : ''), AlarmTerakhir: alarmSingkat_(r.alarm), VersiScript: String(r.info.versi) }, log, r);
  tandaWaktu_('simpan jejak, log & hasil', tS);
  var out = ringkasCek_(r); out.ditulisSel = ditulis.slice(0, 500).map(function (x) { return { r: x.r, field: x.field, huruf: SKD.huruf(r.pos[x.field]), now: x.now, v: x.v, kid: x.kid, no: x.no }; });
  out.ditulis = ditulis.length; out.dilewatiTulis = (hasil.dilewati || []).length; return out;
}
/** Konfirmasi tab bulan baru (§8.3): tab baru dipakai; nilai yang ada menjadi titik awal pada Update berikutnya. */
AKSI['target.tabBaru'] = { izin: 'target.kelola', ubah: true, fn: function (ctx) {
  var id = String(ctx.payload.id || ''), t = Repo.cari('Target', id);
  wajib_(t && t.TabBaru, 'Tidak ada tab baru yang menunggu konfirmasi.');
  Repo.ubah('Target', id, { TabTerakhirDipakai: '', TabBaru: '', StatusTerakhir: 'OK', PesanTerakhir: 'Tab ' + t.TabBaru + ' dipakai; jalankan Cek saja / Update', AlarmTerakhir: '[]' }, ctx.user.Username);
  catat_(ctx, 'TAB_BARU', 'Target', id, (t.TabTerakhirDipakai || '—') + ' → ' + t.TabBaru, '', 'Tab', t.TabTerakhirDipakai, t.TabBaru);
  Notif.selesai(function (r) { return r.Jenis === 'TAB_BERGANTI' && r.TargetID === id; }, 'OTOMATIS', ctx.user.Username); Notif.simpan();
  Repo.feedTambah({ muatRef: true });
  return { targets: daftarTargetKlien_(true) };
} };
/** Posisi kontrak di sheet unit (dari jejak sel) dan riwayat push bulan ini — untuk panel detail. */
AKSI['target.posisi'] = { izin: 'kontrak.lihat', fn: function (ctx) {
  var kid = String(ctx.payload.kid || ''), nama = {};
  Repo.semua('Target').forEach(function (t) { nama[t.TargetID] = t.Nama; });
  var pos = {};
  Repo.semua('JejakSel').forEach(function (j) {
    if (j.KontrakID !== kid) return;
    var k = j.TargetID + '|' + j.Tab, p = pos[k] = pos[k] || { TargetID: j.TargetID, Nama: nama[j.TargetID] || j.TargetID, Tab: j.Tab, Baris: {}, Nilai: {}, Waktu: '' };
    String(j.Baris || '').split(',').forEach(function (x) { if (x) p.Baris[x] = 1; }); p.Nilai[j.Field] = j.NilaiDitulis; if (j.WaktuTulis > p.Waktu) p.Waktu = j.WaktuTulis;
  });
  var ym = Repo.sekarang().slice(0, 7), push = bacaLogBulan_('Push', KOL_PUSH_, ym).filter(function (x) { return x.KontrakID === kid; }).slice(-30).reverse();
  return { posisi: Object.keys(pos).map(function (k) { var p = pos[k]; p.Baris = Object.keys(p.Baris).sort(function (a, b) { return a - b; }); return p; }), push: push, nama: nama };
} };

/** Isi berbeda di satu kolom sheet unit (wizard: pilihan terjemahan nilai). */
AKSI['target.nilaiKolom'] = { izin: 'target.kelola', fn: function (ctx) {
  var p = ctx.payload, c = p.id && !p.url ? targetLengkap_(p.id) : { t: { WebAppUrl: cekUrl_(p.url) }, secret: String(p.rahasia || (p.id ? rahasia_(p.id) : '')) };
  var d = panggilPenerima_(c.t.WebAppUrl, c.secret, 'baca', { tab: String(p.tab || ''), dari: (Number(p.hdrRow) || 1) + 1, kolom: [Number(p.c)], validasi: [Number(p.c)] }), hit = {};
  (d.kolom[Number(p.c)] || []).forEach(function (v) { v = String(v).trim(); if (v && v.length <= 120) hit[v] = (hit[v] || 0) + 1; });
  // daftar = isi dropdown kolom itu (script penerima v3); null = script lama, belum bisa membaca dropdown
  return { nilai: Object.keys(hit).sort(function (a, b) { return hit[b] - hit[a]; }).slice(0, 80).map(function (v) { return { v: v, n: hit[v] }; }),
           daftar: d.validasi ? (d.validasi[Number(p.c)] || []) : null };
} };

// ---------------- Antrian: nomor kontrak dari sheet unit (baris milik FF) yang belum ada di SKM (§9)
function daftarAntrian_() {
  var nama = {}; Repo.semua('Target').forEach(function (t) { nama[t.TargetID] = t.Nama; });
  var rows = Repo.semua('Antrian').map(function (a) { var o = bersih_(a); try { o.data = JSON.parse(a.Data || '{}'); } catch (e) { o.data = {}; } o.NamaTarget = nama[a.TargetID] || a.TargetID; delete o.Data; return o; });
  var noK = {}; rows.forEach(function (a) { if (a.Status === 'MIRIP' && a.KontrakID && !noK[a.KontrakID]) { var ix = Repo.besarBaca('Indeks', a.KontrakID); noK[a.KontrakID] = ix ? { no: ix.NoKontrak, cust: ix.EndCustomer || ix.NamaPelanggan } : { no: '', cust: '' }; } });
  rows.forEach(function (a) { if (a.Status === 'MIRIP') a.Mirip = noK[a.KontrakID] || {}; });
  return { baru: rows.filter(function (a) { return a.Status === 'BARU'; }), mirip: rows.filter(function (a) { return a.Status === 'MIRIP'; }), selesai: rows.filter(function (a) { return a.Status !== 'BARU' && a.Status !== 'MIRIP'; }).sort(function (a, b) { return a.DiprosesPada < b.DiprosesPada ? 1 : -1; }).slice(0, 40) };
}
AKSI['antrian.list'] = { izin: 'kontrak.lihat', fn: function () { return daftarAntrian_(); } };
/** Daftarkan dari Antrian (F4a.2): langsung 1 BAST di tahap pertama, tanpa verifikasi; Update detil diisi keterangan update terakhir di sheet. */
AKSI['antrian.daftar'] = { izin: 'kontrak.daftar', ubah: true, fn: function (ctx) {
  var items = ctx.payload.items || [], c = ctxKD_(ctx), peta = petaNomor_(), now = Repo.sekarang(), out = { dibuat: [], gagal: [] };
  var tambah = { Kontrak: [], BAST: [], OrderInternal: [], Kendala: [], RiwayatTahap: [], Indeks: [] }, bundles = [], nama = {};
  wajib_(items.length <= 200, 'Maksimal 200 nomor sekali daftar.');
  Repo.semua('Target').forEach(function (t) { nama[t.TargetID] = t.Nama; });
  items.forEach(function (it) {
    var a = Repo.cari('Antrian', String(it.id || ''));
    if (!a || a.Status !== 'BARU') { out.gagal.push({ id: it.id, pesan: 'Sudah diproses' }); return; }
    var data = {}; try { data = JSON.parse(a.Data || '{}'); } catch (e) { data = {}; }
    var f = it.f || {}, no = String(f.NoKontrak || a.NoKontrak).trim(), nk = KD.normKey(no);
    if (peta[nk]) { out.gagal.push({ id: a.AntrianID, pesan: 'Nomor sudah ada: ' + peta[nk].KontrakID }); return; }
    var info = (nama[a.TargetID] || a.TargetID) + ' · tab ' + a.Tab + ' baris ' + a.Baris + (data.KET_UPDATE ? ' · update terakhir: "' + data.KET_UPDATE + '"' : '') + ' (dibaca ' + String(a.TerakhirDilihat).slice(0, 10) + ')';
    try {
      var r = KD.jalankan('kontrak.buat', null, { f: { NoKontrak: no, JudulKontrak: String(f.JudulKontrak || data.JUDUL || ('Kontrak ' + (data.END_CUSTOMER || data.PELANGGAN || no))).trim(), NamaPelanggan: f.NamaPelanggan !== undefined ? f.NamaPelanggan : (data.PELANGGAN || ''),
        EndCustomer: f.EndCustomer !== undefined ? f.EndCustomer : (data.END_CUSTOMER || ''), NilaiKontrak: KD.bacaRupiah(f.NilaiKontrak !== undefined ? f.NilaiKontrak : (data.NILAI || '')).v || '', TahunProject: /^(19|20)\d\d$/.test(String(f.TahunProject || data.TAHUN || '').trim()) ? String(f.TahunProject || data.TAHUN).trim() : '',
        PIC: f.PIC || '', UIC: f.UIC !== undefined ? f.UIC : (Repo.semua('Ref_UIC').some(function (u) { return u.Kode === 'SO-FF'; }) ? 'SO-FF' : ''),
        UpdateDetil: f.UpdateDetil !== undefined ? f.UpdateDetil : String(data.KET_UPDATE || '').slice(0, 500) },
        buatBast: true, tahapAwal: f.KodeTahap || '', sumber: 'SHEET', infoSumber: info, catatan: 'dari Antrian ' + a.AntrianID + ' · ' + info }, c);   // F4a.2: langsung 1 BAST di tahap pertama, tanpa verifikasi
      var b = r.bundle;
      tambah.Kontrak.push(b.k); tambah.Indeks.push(barisIndeks_(b.k));
      b.bast.forEach(function (x) { tambah.BAST.push(x); }); r.riwayat.forEach(function (x) { tambah.RiwayatTahap.push(x); }); b.kend.forEach(function (x) { tambah.Kendala.push(x); });
      peta[nk] = { KontrakID: b.k.KontrakID, NoKontrak: b.k.NoKontrak, lokasi: 'AKTIF' };
      r.log.forEach(function (l) { Repo.tulisLog({ user: ctx.user.Username, aksi: l.aksi, entitas: l.entitas, id: l.id, field: l.field, lama: l.lama, baru: l.baru, catatan: l.catatan }); });
      Repo.ubah('Antrian', a.AntrianID, { Status: 'DIDAFTARKAN', KontrakID: b.k.KontrakID, DiprosesOleh: ctx.user.Username, DiprosesPada: now });
      bundles.push(b); out.dibuat.push({ id: a.AntrianID, KontrakID: b.k.KontrakID, no: b.k.NoKontrak });
    } catch (e) { out.gagal.push({ id: a.AntrianID, pesan: e.message }); }
  });
  Object.keys(tambah).forEach(function (tab) { if (tambah[tab].length) Repo.besarTambah(tab, tambah[tab]); });
  if (out.dibuat.length) catat_(ctx, 'DAFTAR_ANTRIAN', 'Antrian', '—', out.dibuat.length + ' kontrak didaftarkan dari Antrian');
  // F4b.2: kontrak dari Antrian yang langsung diberi PIC → notif ke PIC itu; Antrian yang sudah habis → notif Antrian selesai
  try { bundles.forEach(function (b) { notifSetelahOp_(null, b.k, ctx); }); tutupAntrian_(); Notif.simpan(); } catch (e) { Notif.lupakan(); }
  out.seq = bundles.length ? Repo.feedTambah({ bundles: bundles }) : Repo.seq();
  out.bundles = bundles; out.antrian = daftarAntrian_();
  return out;
} };
/** Nomor di sheet = kontrak yang sudah ada dengan penulisan berbeda → simpan sebagai nomor lama (alias). */
AKSI['antrian.alias'] = { izin: 'kontrak.update', ubah: true, fn: function (ctx) {
  var a = Repo.cari('Antrian', String(ctx.payload.id || '')), kid = String(ctx.payload.kid || '');
  wajib_(a && (a.Status === 'BARU' || a.Status === 'MIRIP'), 'Nomor ini sudah diproses.');
  var row = Repo.besarBaca('Kontrak', kid); wajib_(row, 'Kontrak tidak ditemukan.', 'TIDAK_ADA');
  var semuaB = bundleSemua_(), lama = semuaB[kid];
  lama.alias = Repo.semua('KontrakAlias').filter(function (x) { return x.KontrakID === kid; }).map(bersih_);
  var hasil = KD.jalankan('alias.tambah', lama, { NoAsli: a.NoKontrak, sumber: 'ANTRIAN', catatan: 'dari Antrian ' + a.AntrianID }, ctxKD_(ctx));
  var seq = terapkanHasil_(lama, hasil, ctx);
  Repo.ubah('Antrian', a.AntrianID, { Status: 'DIALIASKAN', KontrakID: kid, DiprosesOleh: ctx.user.Username, DiprosesPada: Repo.sekarang() });
  return { bundle: hasil.bundle, seq: seq, antrian: daftarAntrian_() };
} };
AKSI['antrian.abaikan'] = { izin: 'kontrak.daftar', ubah: true, fn: function (ctx) {
  var ids = [].concat(ctx.payload.ids || ctx.payload.id || []), alasan = String(ctx.payload.alasan || '').trim();
  wajib_(alasan, 'Alasan wajib diisi (mis. baris total, bukan kontrak).');
  ids.forEach(function (id) { var a = Repo.cari('Antrian', String(id)); if (a && a.Status === 'BARU') Repo.ubah('Antrian', a.AntrianID, { Status: 'DIABAIKAN', Catatan: alasan, DiprosesOleh: ctx.user.Username, DiprosesPada: Repo.sekarang() }); });
  catat_(ctx, 'ABAIKAN_ANTRIAN', 'Antrian', ids.join(','), alasan);
  return { antrian: daftarAntrian_() };
} };

function jumlahAntrian_() { return Repo.semua('Antrian').filter(function (a) { return a.Status === 'BARU' || a.Status === 'MIRIP'; }).length; }
/** F4b.2: nomor mirip → Samakan (dicatat sebagai nomor lama kontrak itu, lewat antrian.alias) atau Beda (masuk Antrian biasa). */
AKSI['antrian.beda'] = { izin: 'kontrak.daftar', ubah: true, fn: function (ctx) {
  var a = Repo.cari('Antrian', String(ctx.payload.id || '')); wajib_(a && a.Status === 'MIRIP', 'Nomor ini sudah diproses.');
  Repo.ubah('Antrian', a.AntrianID, { Status: 'BARU', KontrakID: '', Catatan: 'dikonfirmasi beda dari ' + (a.Catatan || '').replace(/^mirip dengan /, '') });
  catat_(ctx, 'ANTRIAN_BEDA', 'Antrian', a.AntrianID, a.NoKontrak + ' · ' + a.Catatan);
  tutupAntrian_(); Notif.simpan();
  return { antrian: daftarAntrian_() };
} };

// ---------------- migrasi data F4a.2 (sekali, dipanggil dari Repo.migrasi)
/**
 * - Semua kontrak yang masih "perlu verifikasi" ditandai terverifikasi (verifikasi dihapus).
 * - Kontrak CLOSE → UIC AR.
 * - Pemetaan target: Kendala Umum (atau Kendala Detil) → UPDATE SI; field lama lain dibuang. Terjemahan field lama dibuang.
 * - Config FIELD_WAJIB bawaan lama → bawaan baru (tanpa Populasi, dengan Tahun).
 * - Kolom turunan dihitung ulang (Kendala Umum/Detil kini = label kendala/tahap dan Update detil).
 */
function migrasiF4a2_(catatan, oleh) {
  var rows = Repo.semua('Kontrak'), maks = 1, peta = {}, nVerif = 0, nAR = 0;
  rows.forEach(function (r) { maks = Math.max(maks, r._row); peta[r._row] = r; });
  if (rows.length) {
    var blokV = [], blokU = [];
    for (var i = 2; i <= maks; i++) {
      var r = peta[i];
      if (!r) { blokV.push(['']); blokU.push(['']); continue; }
      var v = String(r.PerluVerifikasi).toUpperCase() === 'TRUE'; if (v) nVerif++;
      var ar = r.StatusKontrak === 'CLOSE' && String(r.UIC || '').trim() !== 'AR'; if (ar) nAR++;
      blokV.push([v ? 'FALSE' : r.PerluVerifikasi]); blokU.push([ar ? 'AR' : r.UIC]);
    }
    if (nVerif) Repo.besarTulisKolom('Kontrak', 'PerluVerifikasi', blokV);
    if (nAR) Repo.besarTulisKolom('Kontrak', 'UIC', blokU);
    if (nVerif || nAR) Repo.lupakan('Kontrak');
  }
  if (nVerif) catatan.push(nVerif + ' kontrak "perlu verifikasi" ditandai terverifikasi');
  if (nAR) catatan.push(nAR + ' kontrak CLOSE: UIC diganti AR');
  // pemetaan target
  var kol = Repo.semua('TargetKolom').map(bersih_), baru = [], ubahT = [];
  var perT = {}; kol.forEach(function (k) { (perT[k.TargetID] = perT[k.TargetID] || []).push(k); });
  Object.keys(perT).forEach(function (id) {
    var xs = perT[id], adaSI = xs.some(function (k) { return k.Field === 'UPDATE_SI'; });
    var sumber = adaSI ? null : (xs.filter(function (k) { return k.Field === 'KENDALA_UMUM'; })[0] || xs.filter(function (k) { return k.Field === 'KENDALA_DETIL'; })[0]);
    xs.forEach(function (k) {
      if (k === sumber) { baru.push(Object.assign({}, k, { Field: 'UPDATE_SI', Arah: 'TULIS', Terjemah: '' })); ubahT.push(id + ': ' + SKD.infoField(k.Field)[1] + ' → UPDATE SI (' + k.JudulHeader + ')'); return; }
      if (SKD.fieldLama(k.Field)) { ubahT.push(id + ': ' + SKD.infoField(k.Field)[1] + ' dibuang'); return; }
      baru.push(k);
    });
  });
  if (ubahT.length) { Repo.gantiSemua('TargetKolom', baru); catatan.push('Pemetaan target: ' + ubahT.join('; ')); }
  var nl = Repo.semua('TargetNilai').map(bersih_), nl2 = nl.filter(function (x) { return !SKD.fieldLama(x.Field); });
  if (nl2.length !== nl.length) Repo.gantiSemua('TargetNilai', nl2);
  var fw = Repo.cari('Config', 'FIELD_WAJIB');
  if (fw && String(fw.Nilai).replace(/\s/g, '') === 'Customer,EndCustomer,NilaiKontrak,Segment,Populasi,OrderInternal') { Repo.ubah('Config', 'FIELD_WAJIB', { Nilai: KD.FIELD_WAJIB_AWAL }, oleh); catatan.push('FIELD_WAJIB → ' + KD.FIELD_WAJIB_AWAL); }
  var n = rows.length ? hitungUlang_() : 0;
  if (n) catatan.push(n + ' kontrak: Kendala Umum/Detil dihitung ulang (UPDATE SI = kendala atau tahap; update detil)');
}

// ===== 61_SheetUnit.js =====
/**
 * F4b · Data kontrak di sheet unit (§8.7) dan notifikasi dari hasil sinkron (§8.5, §10.9).
 * Setiap Cek/Update tersimpan: potret per kontrak (DataUnit) = isi kolom BACA + kolom yang diisi SKM (sekarang vs dari SKM).
 * Dari potret dan rencana sinkron dibuat notif: diubah di luar SKM (dengan pelaku dari pencatat edit), dipindah ke unit lain,
 * kontrak CLOSE/arsip ditandai FF lagi, data kontrak berubah di sheet, Antrian, galat, tab baru.
 */
var BANDING_ = { PELANGGAN: 'NamaPelanggan', END_CUSTOMER: 'EndCustomer', JUDUL: 'JudulKontrak', NILAI: 'NilaiKontrak', TAHUN: 'TahunProject', SEGMENT: 'Segment', NO_ORDER: 'OrderInternal' };
var JENIS_SHEET_ = ['DIUBAH_LUAR', 'PINDAH_UIC', 'KEMBALI_FF', 'DATA_BERUBAH'];

function normTeks_(v) { return String(v == null ? '' : v).normalize('NFKC').replace(/\s+/g, ' ').trim().toUpperCase(); }
/** Nilai field kontrak di SKM (teks) untuk dibandingkan dengan kolom BACA sheet. */
function nilaiSkm_(b, f) {
  if (f === 'NO_ORDER') return KD.hidup(b.order || []).map(function (o) { return o.NoOrder; }).join(', ');
  return String(b.k[BANDING_[f]] || '');
}
function setNomor_(v) { var o = {}; KD.pecahNomor(v).forEach(function (x) { var m = x.match(/^(SO|MI)\b[\s:.\-]*(.+)$/i); o[KD.normKey(m ? m[2] : x)] = 1; }); return Object.keys(o).sort().join(','); }
/** Sama secara arti: nilai rupiah selisih < 1, daftar SO/MI sama isinya, teks lain tanpa beda huruf besar/spasi. */
function samaNilai_(f, a, b) {
  if (f === 'NILAI') { var x = KD.bacaRupiah(a).v, y = KD.bacaRupiah(b).v; if (x !== null && x !== undefined && x !== '' && y !== null && y !== undefined && y !== '') return Math.abs(Number(x) - Number(y)) < 1; }
  if (f === 'NO_ORDER') return setNomor_(a) === setNomor_(b);
  return normTeks_(a) === normTeks_(b);
}
/** Nilai sheet → kode UIC di SKM (terjemahan dibalik, atau sama dengan kode Ref_UIC). '' bila tidak dikenal. */
function uicDariSheet_(v, tj) {
  var n = normTeks_(v); if (!n) return '';
  var m = tj && tj.UIC ? Object.keys(tj.UIC).filter(function (k) { return normTeks_(tj.UIC[k]) === n; })[0] : '';
  if (m) return m;
  var u = Repo.semua('Ref_UIC').filter(function (x) { return normTeks_(x.Kode) === n; })[0];
  return u ? u.Kode : '';
}
function waktuEdit_(w) { try { return Utilities.formatDate(new Date(w), APP.TZ, 'dd/MM HH:mm'); } catch (e) { return String(w); } }
function jamPendek_(s) { s = String(s || ''); return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + ' ' + s.slice(11, 16) : '—'; }

/** Catatan pencatat edit manual (script penerima) sejak yang terakhir diproses; hanya bila ada sel yang diubah di luar SKM. */
function ambilEdit_(c, r) {
  if (!r || !r.rencana || r.edit) return;
  var perlu = r.rencana.rows.some(function (x) { return (x.sel || []).some(function (s) { return s.act === 'LUAR'; }); }) || r.rencana.rows.some(function (x) { return x.st === 'ARSIP'; });
  if (!perlu) return;
  try { var e = panggilPenerima_(c.t.WebAppUrl, c.secret, 'edit', { sejak: c.t.EditSejak || '' }); r.edit = e.edit || []; }
  catch (x) { r.edit = []; }
}

/** Dipanggil di dalam kunci setelah Cek/Update tersimpan (atau gagal). */
function notifSinkron_(id, r, galat) {
  var t = Repo.cari('Target', id); if (!t) return;
  var admin = Notif.admin();
  if (galat || (r && r.batal)) {
    Notif.kirim({ jenis: 'SINKRON_ERROR', kunci: 'ERR|' + id, untuk: admin, tid: id, perbarui: true, judul: (galat ? 'Sinkron gagal: ' : 'Update ditahan: ') + t.Nama,
      pesan: galat ? (galat.kode ? galat.kode + ': ' : '') + galat.message : r.alarm[0].txt });
    Notif.simpan(); return;
  }
  if (!r || r.pratinjau || !r.rencana) { Notif.simpan(); return; }
  Notif.selesai(function (n) { return n.Jenis === 'SINKRON_ERROR' && n.TargetID === id; });
  if (r.tabBaru && r.tab !== r.tabBaru) Notif.kirim({ jenis: 'TAB_BERGANTI', kunci: 'TAB|' + id + '|' + r.tabBaru, untuk: admin, tid: id, judul: 'Tab baru di ' + t.Nama,
    pesan: 'Tab "' + r.tabBaru + '" terdeteksi. Klik "Pakai tab baru" di halaman Google Sheet supaya SKM menulis ke tab itu.' });
  if (r.antrianBaru) Notif.kirim({ jenis: 'ANTRIAN_BARU', kunci: 'ANTRIAN|' + id + '|' + Repo.sekarang(), untuk: Notif.izin('kontrak.daftar'), tid: id, judul: r.antrianBaru + ' nomor baru masuk Antrian',
    pesan: 'dari ' + t.Nama + ' · tab ' + r.tab + '. Daftarkan, aliaskan, atau abaikan di menu Antrian.', data: { nk: (r.baru || []).map(function (x) { return SKD.normKey(x.raw); }) } });
  if (r.miripBaru) Notif.kirim({ jenis: 'ANTRIAN_BARU', kunci: 'MIRIP|' + id + '|' + Repo.sekarang(), untuk: Notif.izin('kontrak.daftar'), tid: id, judul: r.miripBaru + ' nomor mirip perlu dikonfirmasi',
    pesan: 'dari ' + t.Nama + ' · tab ' + r.tab + '. Nomor ini mirip nomor kontrak yang sudah ada (beda titik/garis miring/strip/spasi). Samakan atau Beda di menu Antrian.', data: { nk: (r.baru || []).filter(function (x) { return x.mirip; }).map(function (x) { return SKD.normKey(x.raw); }) } });
  tutupAntrian_();

  var c = targetLengkap_(id), tj = terjemahTarget_(c), filter = r.filter, teks = (filter ? filter.teks : ['FF']).map(function (x) { return String(x).toUpperCase(); });
  var soff = tj.UIC && tj.UIC['SO-FF'] ? normTeks_(tj.UIC['SO-FF']) : '';
  var ffIsh = function (v) { var n = normTeks_(v); return !!n && (n === soff || teks.some(function (x) { return n.indexOf(x) >= 0; })); };
  var huruf = {}; Object.keys(r.pos || {}).forEach(function (f) { huruf[f] = SKD.huruf(r.pos[f]); });
  var judulKol = {}; c.kolom.forEach(function (k) { judulKol[k.Field] = k.JudulHeader; });
  var edit = {}; (r.edit || []).forEach(function (e) { edit[e.tab + '|' + e.r + '|' + e.c] = e; });
  var editMaks = (r.edit || []).reduce(function (m, e) { return e.w > m ? e.w : m; }, t.EditSejak || '');
  var pelaku = function (row, f) {
    var e = edit[r.tab + '|' + row + '|' + r.pos[f]];
    if (e) return e.oleh ? 'oleh ' + e.oleh + ' · ' + waktuEdit_(e.w) : 'pelaku tidak tercatat · ' + waktuEdit_(e.w);
    return 'pelaku tidak tercatat · antara ' + jamPendek_(t.TerakhirCek) + '–' + jamPendek_(Repo.sekarang()).slice(6);
  };
  var perBaris = {}; (r.barisData || []).forEach(function (b) { perBaris[b.r] = b; });
  var prev = {}; Repo.semua('DataUnit').forEach(function (d) { if (d.TargetID === id) { try { prev[d.KontrakID] = JSON.parse(d.Data || '{}'); } catch (e) { /* abaikan */ } } });
  var grup = {}, urut = [];
  r.rencana.rows.forEach(function (x) {
    if (!x.kid || ['AKTIF', 'TULIS', 'SAMA', 'LUAR', 'FORMULA', 'SELESAI', 'TIDAK_ADA', 'TANPA_TERJEMAH', 'TANPA_ATURAN', 'ARSIP', 'DIARSIPKAN', 'ARSIP_DITULIS'].indexOf(x.st) < 0) return;
    if (!grup[x.kid]) { grup[x.kid] = { rows: [], first: x }; urut.push(x.kid); }
    grup[x.kid].rows.push(x);
  });
  var cur = {}, du = [], now = Repo.sekarang();
  var kirim = function (o) { cur[o.kunci] = 1; if (o.buat !== false) Notif.kirim(o); };
  urut.forEach(function (kid) {
    var g = grup[kid], x0 = g.first, b0 = perBaris[x0.r] || { baca: {}, sel: {} }, hit = r.idx[SKD.normKey(x0.raw)] || {};
    var aktif = hit.status === 'AKTIF' && hit.bundle, k = aktif ? hit.bundle.k : null;
    var tulis = {};
    if (aktif) (x0.sel || []).forEach(function (s) { tulis[s.field] = [s.now, s.next === undefined || s.next === null ? '' : s.next, s.act]; });
    else Object.keys(b0.sel || {}).forEach(function (f) { tulis[f] = [String(b0.sel[f].v || ''), '', x0.st]; });
    du.push({ TargetID: id, Tab: r.tab, KontrakID: kid, NoKontrakNorm: SKD.normKey(x0.raw), Baris: g.rows.map(function (y) { return y.r; }).join(','),
              Data: JSON.stringify({ b: b0.baca || {}, t: tulis, s: x0.st, h: huruf, no: x0.raw }), Waktu: now });
    if (aktif) {
      var open = k.StatusKontrak !== 'CLOSE' && !KD.bool(k.Arsip), pic = Notif.pic(k.PIC), lihat = {};
      g.rows.forEach(function (row) {
        (row.sel || []).forEach(function (s) {
          if (s.act !== 'LUAR' || lihat[s.field + '|' + s.now]) return; lihat[s.field + '|' + s.now] = 1;
          var lok = k.NoKontrak + ' · ' + t.Nama + ' · tab ' + r.tab + ' baris ' + row.r + ' · ' + (judulKol[s.field] || labelFieldSrv_(s.field)) + ' (' + (huruf[s.field] || '') + ')';
          if (open && s.field === 'UIC' && !ffIsh(s.now))
            kirim({ jenis: 'PINDAH_UIC', kunci: 'PINDAH|' + id + '|' + kid + '|UIC|' + s.now, untuk: Notif.gabung(pic, admin), kid: kid, tid: id, judul: 'Kontrak dipindah ke unit lain di sheet',
              pesan: lok + ': "' + s.next + '" → "' + s.now + '" · ' + pelaku(row.r, s.field) + '. Konfirmasi ke PIC unit terkait. Sel tidak ditimpa SKM.',
              data: { tab: r.tab, r: row.r, field: 'UIC', now: s.now, saran: uicDariSheet_(s.now, tj) } });
          else if (open)
            kirim({ jenis: 'DIUBAH_LUAR', kunci: 'LUAR|' + id + '|' + kid + '|' + s.field + '|' + s.now, untuk: Notif.gabung(pic, admin), kid: kid, tid: id, judul: labelFieldSrv_(s.field) + ' diubah di luar SKM',
              pesan: lok + ': "' + s.next + '" → "' + s.now + '" · ' + pelaku(row.r, s.field) + '. Sel tidak ditimpa sampai status kontrak di SKM berubah.', data: { tab: r.tab, r: row.r, field: s.field, now: s.now } });
          else if (s.field === 'UIC' && ffIsh(s.now))
            kirim({ jenis: 'KEMBALI_FF', kunci: 'KFF|' + id + '|' + kid + '|' + s.now, untuk: Notif.gabung(pic, admin), kid: kid, tid: id, judul: KD.bool(k.Arsip) && k.StatusKontrak !== 'CLOSE' ? 'Kontrak diarsipkan ditandai FF lagi di sheet' : 'Kontrak CLOSE ditandai FF lagi di sheet',
              pesan: lok + ': "' + s.next + '" → "' + s.now + '" · ' + pelaku(row.r, s.field) + '. Konfirmasi ke PIC unit terkait kenapa kontrak ini dibuka lagi.', data: { tab: r.tab, r: row.r, now: s.now, lokasi: 'AKTIF' } });
        });
      });
      // data kontrak berubah di sheet (dibanding Cek sebelumnya); data SKM dianggap tetap
      var p0 = prev[kid];
      if (open) Object.keys(BANDING_).forEach(function (f) {
        var v = (b0.baca || {})[f]; if (v === undefined || !String(v).trim()) return;
        var skm = nilaiSkm_(hit.bundle, f); if (!String(skm).trim() || samaNilai_(f, v, skm)) return;
        var pv = p0 && p0.b ? p0.b[f] : undefined, berubah = pv !== undefined && String(pv).trim() && !samaNilai_(f, pv, v);
        kirim({ buat: !!berubah, jenis: 'DATA_BERUBAH', kunci: 'DATA|' + id + '|' + kid + '|' + f + '|' + normTeks_(v), untuk: pic, kid: kid, tid: id, judul: 'Data kontrak di sheet berubah',
          pesan: k.NoKontrak + ' · ' + t.Nama + ' baris ' + x0.r + ' · ' + labelFieldSrv_(f) + ': "' + pv + '" → "' + v + '" (di SKM: "' + (f === 'NILAI' && /^\d+$/.test(skm) ? skm.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : skm) + '"). Pilih Salin ke SKM atau Tidak perlu.',
          data: { field: f, v: v, dulu: pv, skm: skm } });
      });
    } else if (hit.status === 'ARSIP' || hit.status === 'DIARSIPKAN') {
      var vU = ((b0.sel || {}).UIC || {}).v;
      if (ffIsh(vU)) {
        var pj = (r.jejakMap || {})[SKD.normKey(x0.raw) + '|UIC'], pd = prev[kid] && prev[kid].t && prev[kid].t.UIC ? prev[kid].t.UIC[0] : undefined, dulu = pj !== undefined ? pj : pd;
        var ix = Repo.besarBaca('Indeks', kid) || {};
        kirim({ buat: dulu !== undefined && !ffIsh(dulu), jenis: 'KEMBALI_FF', kunci: 'KFF|' + id + '|' + kid + '|' + vU, untuk: Notif.gabung(Notif.pic(ix.PIC), admin), kid: kid, tid: id,
          judul: 'Kontrak CLOSE (arsip) ditandai FF lagi di sheet',
          pesan: (ix.NoKontrak || x0.raw) + ' · ' + t.Nama + ' · tab ' + r.tab + ' baris ' + x0.r + ' · UIC "' + (dulu || '') + '" → "' + vU + '" · ' + pelaku(x0.r, 'UIC') + '. Kontrak ini CLOSE di arsip ' + String(ix.Lokasi || '').replace('ARSIP_', '') + '. Konfirmasi ke PIC unit terkait kenapa kontrak ini dibuka lagi.',
          data: { tab: r.tab, r: x0.r, now: vU, lokasi: ix.Lokasi || '' } });
      }
    }
  });
  // baris kontrak OPEN yang kini di luar filter FF (kolom penanda diganti unit lain)
  (r.luar || []).forEach(function (x) {
    var h = r.idx[SKD.normKey(x.kunci)]; if (!h || h.status !== 'AKTIF' || h.bundle.k.StatusKontrak === 'CLOSE' || h.arsip || grup[h.bundle.k.KontrakID]) return;   // masih ada baris FF → bukan pindah
    var k = h.bundle.k;
    kirim({ jenis: 'PINDAH_UIC', kunci: 'PINDAH|' + id + '|' + k.KontrakID + '|FILTER|' + String(x.fv || '').trim(), untuk: Notif.gabung(Notif.pic(k.PIC), admin), kid: k.KontrakID, tid: id,
      judul: 'Kontrak dipindah ke unit lain di sheet',
      pesan: k.NoKontrak + ' · ' + t.Nama + ' · tab ' + r.tab + ' baris ' + x.r + ' · kolom ' + (filter ? filter.judul : '') + ': "' + String(x.fv || '').trim() + '" (bukan FF). SKM berhenti menulis baris ini. Konfirmasi ke PIC unit terkait.',
      data: { tab: r.tab, r: x.r, filter: true, now: String(x.fv || '').trim(), judulFilter: filter ? filter.judul : '', saran: uicDariSheet_(x.fv, tj) } });
  });
  Notif.selesai(function (n) { return n.TargetID === id && JENIS_SHEET_.indexOf(n.Jenis) >= 0 && !cur[n.Kunci]; });
  // potret data per kontrak untuk tab Sheet unit & Perlu Perhatian
  var lain = Repo.semua('DataUnit').filter(function (d) { return d.TargetID !== id; }).map(bersih_);
  Repo.gantiSemua('DataUnit', lain.concat(du));
  if (editMaks && editMaks !== t.EditSejak) Repo.ubah('Target', id, { EditSejak: editMaks });
  Notif.simpan();
}
function labelFieldSrv_(f) { return f === 'NO_ORDER' ? 'SO/MI' : f === 'UPDATE_SI' ? 'UPDATE SI' : SKD.infoField(f)[1]; }

/** Notif "nomor baru masuk Antrian" selesai bila semua nomornya sudah diproses. */
function tutupAntrian_() {
  var baru = {}; Repo.semua('Antrian').forEach(function (a) { if (a.Status === 'BARU' || a.Status === 'MIRIP') baru[a.NoKontrakNorm] = 1; });
  Notif.selesai(function (n) {
    if (n.Jenis !== 'ANTRIAN_BARU') return false;
    var d = {}; try { d = JSON.parse(n.Data || '{}'); } catch (e) { d = {}; }
    return !(d.nk || []).some(function (nk) { return baru[nk]; });
  });
}

// ---------------- data untuk browser
/** Tab "Sheet unit" di detail kontrak: posisi & isi kolom di setiap sheet, data dari sheet, notif terbuka, riwayat tulis. */
AKSI['sheet.kontrak'] = { izin: 'kontrak.lihat', fn: function (ctx) {
  var kid = String(ctx.payload.kid || ''), nama = {}, waktuCek = {};
  Repo.semua('Target').forEach(function (t) { nama[t.TargetID] = t.Nama; waktuCek[t.TargetID] = t.TerakhirCek; });
  var posisi = Repo.semua('DataUnit').filter(function (d) { return d.KontrakID === kid; }).map(function (d) {
    var o = {}; try { o = JSON.parse(d.Data || '{}'); } catch (e) { o = {}; }
    return { TargetID: d.TargetID, Nama: nama[d.TargetID] || d.TargetID, Tab: d.Tab, Baris: String(d.Baris || '').split(',').filter(Boolean), Waktu: d.Waktu, d: o };
  });
  var notif = Repo.semua('Notifikasi').filter(function (n) { return n.KontrakID === kid && n.Untuk === ctx.user.Username && !n.Selesai && JENIS_SHEET_.indexOf(n.Jenis) >= 0; })
    .map(function (n) { var o = bersih_(n); try { o.Data = JSON.parse(n.Data || '{}'); } catch (e) { o.Data = {}; } return o; });
  // keputusan "Tidak perlu" per field (supaya tidak ditawarkan lagi untuk nilai yang sama)
  var putus = {}; Repo.semua('Notifikasi').forEach(function (n) { if (n.KontrakID === kid && n.Jenis === 'DATA_BERUBAH' && /^PUTUS/.test(n.Selesai)) putus[n.Kunci] = n.Selesai.slice(6); });
  var ym = Repo.sekarang().slice(0, 7), y = +ym.slice(0, 4), m = +ym.slice(5, 7), lalu = (m === 1 ? (y - 1) + '-12' : y + '-' + ('0' + (m - 1)).slice(-2)), push = [];
  [lalu, ym].forEach(function (b) { push = push.concat(bacaLogBulan_('Push', KOL_PUSH_, b).filter(function (x) { return x.KontrakID === kid; })); });
  push.sort(function (a, b) { return a.Waktu < b.Waktu ? 1 : -1; });
  return { posisi: posisi, notif: notif, putus: putus, push: push.slice(0, 50), nama: nama, targets: Repo.semua('Target').filter(function (t) { return Domain.bool(t.Aktif); }).map(function (t) { return { TargetID: t.TargetID, Nama: t.Nama, TerakhirCek: t.TerakhirCek }; }) };
} };
/** Perlu Perhatian: isi kolom BACA sheet per kontrak (untuk "bisa dilengkapi") + notif data berubah yang masih terbuka. */
AKSI['sheet.ringkas'] = { izin: 'kontrak.lihat', fn: function (ctx) {
  var nama = {}; Repo.semua('Target').forEach(function (t) { nama[t.TargetID] = t.Nama; });
  var per = {};
  Repo.semua('DataUnit').forEach(function (d) {
    var o = {}; try { o = JSON.parse(d.Data || '{}'); } catch (e) { return; }
    var b = o.b || {}, x = per[d.KontrakID] = per[d.KontrakID] || {};
    Object.keys(BANDING_).forEach(function (f) { var v = String(b[f] || '').trim(); if (!v) return; (x[f] = x[f] || []).push([v, nama[d.TargetID] || d.TargetID, String(d.Baris).split(',')[0]]); });
  });
  var berubah = Repo.semua('Notifikasi').filter(function (n) { return n.Jenis === 'DATA_BERUBAH' && !n.Selesai && n.Untuk === ctx.user.Username; })
    .map(function (n) { var o = bersih_(n); try { o.Data = JSON.parse(n.Data || '{}'); } catch (e) { o.Data = {}; } return o; });
  var luar = Repo.semua('Notifikasi').filter(function (n) { return (n.Jenis === 'DIUBAH_LUAR' || n.Jenis === 'PINDAH_UIC' || n.Jenis === 'KEMBALI_FF') && !n.Selesai && n.Untuk === ctx.user.Username; })
    .map(function (n) { return { NotifID: n.NotifID, Jenis: n.Jenis, KontrakID: n.KontrakID, Judul: n.Judul, Pesan: n.Pesan }; });
  return { per: per, berubah: berubah, luar: luar };
} };

// ---------------- pengaturan target dari tabel
/** Mode sinkron otomatis per target: UPDATE (menulis), CEK (hanya membaca), MATI. */
AKSI['target.otomatis'] = { izin: 'target.kelola', ubah: true, fn: function (ctx) {
  var id = String(ctx.payload.id || ''), mode = String(ctx.payload.mode || ''), t = Repo.cari('Target', id);
  wajib_(t, 'Target tidak ditemukan.', 'TIDAK_ADA'); wajib_(['UPDATE', 'CEK', 'MATI'].indexOf(mode) >= 0, 'Mode harus UPDATE, CEK, atau MATI.');
  Repo.ubah('Target', id, { Otomatis: mode, CekSampai: mode === 'CEK' ? (t.Otomatis === 'CEK' && t.CekSampai ? t.CekSampai : tanggalPlusHari_(Domain.num(Repo.config('CEK_SAJA_HARI', '2'), 2))) : '' }, ctx.user.Username);
  if (mode !== 'CEK') Notif.selesai(function (n) { return n.Jenis === 'MODE_CEK' && n.TargetID === id; }, 'OTOMATIS', ctx.user.Username);
  Notif.simpan();
  catat_(ctx, 'UBAH_TARGET', 'Target', id, 'sinkron otomatis: ' + (t.Otomatis || 'CEK') + ' → ' + mode, '', 'Otomatis', t.Otomatis, mode);
  Repo.feedTambah({ muatRef: true });
  return { targets: daftarTargetKlien_(true) };
} };
/** Kolom filter FF dipilih langsung dari tabel sheet (judul kolom dari Cek terakhir). '' = tanpa filter. */
AKSI['target.filter'] = { izin: 'target.kelola', ubah: true, fn: function (ctx) {
  var id = String(ctx.payload.id || ''), judul = String(ctx.payload.judul || '').trim(), t = Repo.cari('Target', id);
  wajib_(t, 'Target tidak ditemukan.', 'TIDAK_ADA');
  var patch = { FilterJudul: judul };
  if (judul && !String(t.FilterTeks || '').trim()) patch.FilterTeks = 'FF';
  Repo.ubah('Target', id, patch, ctx.user.Username);
  catat_(ctx, 'UBAH_TARGET', 'Target', id, 'kolom filter FF: "' + (t.FilterJudul || '—') + '" → "' + (judul || '—') + '"', '', 'FilterJudul', t.FilterJudul, judul);
  Repo.feedTambah({ muatRef: true });
  return { targets: daftarTargetKlien_(true) };
} };

/** Migrasi data F4b (sekali): target lama mulai dengan sinkron otomatis "Cek saja" selama CEK_SAJA_HARI. */
function migrasiF4b_(catatan) {
  var n = 0, sampai = tanggalPlusHari_(Domain.num(Repo.config('CEK_SAJA_HARI', '2'), 2));
  Repo.semua('Target').forEach(function (t) { if (!t.Otomatis) { Repo.ubah('Target', t.TargetID, { Otomatis: 'CEK', CekSampai: sampai }); n++; } });
  if (n) catatan.push(n + ' target: sinkron otomatis mulai "Cek saja" sampai ' + sampai + ' (ganti ke Update di halaman Google Sheet)');
}
function tanggalPlusHari_(h) { return Utilities.formatDate(new Date(Date.now() + h * 864e5), APP.TZ, 'yyyy-MM-dd HH:mm:ss'); }

/**
 * Migrasi data F4b.1 (sekali): BAST yang sudah BAST Done / serah terima AR sebelum F4b.1 diberi tanggal dari tanggal masuk tahap yang tercatat
 * (RiwayatTahap, cadangan TglTahapMulai). Nama penerima AR dibiarkan kosong (masuk Perlu Perhatian). Lalu UPDATE SI dihitung ulang.
 */
function migrasiF4b1_(catatan) {
  var rows = Repo.semua('BAST'); if (!rows.length) return;
  var ref = KD.siapkanRef(refRaw_()), masuk = {}, maks = 1, peta = {}, nD = 0, nS = 0;
  Repo.semua('RiwayatTahap').forEach(function (r) { var k = r.BASTID + '|' + r.KodeTahap; if (!masuk[k] || r.Masuk > masuk[k]) masuk[k] = r.Masuk; });
  rows.forEach(function (r) { maks = Math.max(maks, r._row); peta[r._row] = r; });
  var blok = [];
  for (var i = 2; i <= maks; i++) {
    var r = peta[i]; if (!r) { blok.push(['', '', '']); continue; }
    var t = ref.T[r.KodeTahap] || {}, tutup = !!t.Penutup, done = String(r.TglBastDone || ''), sertim = String(r.TglSertimAR || '');
    if (!done && (r.KodeTahap === KD.KODE_BAST_DONE || tutup)) { done = String(masuk[r.BASTID + '|' + KD.KODE_BAST_DONE] || (r.KodeTahap === KD.KODE_BAST_DONE ? r.TglTahapMulai : '')).slice(0, 10); if (done) nD++; }
    if (!sertim && tutup) { sertim = String(masuk[r.BASTID + '|' + r.KodeTahap] || r.TglTahapMulai || '').slice(0, 10); if (sertim) nS++; }
    blok.push([done, sertim, r.PenerimaAR || '']);
  }
  if (nD || nS) { Repo.besarTulisKolom('BAST', 'TglBastDone', blok); Repo.lupakan('BAST'); catatan.push(nD + ' BAST: tanggal BAST Done diisi dari tanggal masuk tahap; ' + nS + ' BAST: tanggal serah terima AR diisi (nama penerima AR masih kosong)'); }
  var n = typeof hitungUlang_ === 'function' ? hitungUlang_() : 0;
  if (n) catatan.push(n + ' kontrak: UPDATE SI dihitung ulang (BAST DONE tanggal …, BAST serah terima AR tanggal … oleh …)');
}

/** Migrasi data F4b.2 (sekali): UIC otomatis bawaan untuk jenis kendala yang sudah ada (AO_SID → COMM-[segment]); jenis "Kontrak Perpanjangan" ditambah. */
function migrasiF4b2_(catatan, oleh) {
  var rows = Repo.semua('Ref_Kendala').map(bersih_); if (!rows.length) return;
  var n = 0;
  rows.forEach(function (r) {
    if (r.UicOtomatis) return;
    var o = KENDALA_OTOMATIS_[r.Kode] || (/AO.?SID/i.test(r.Label + ' ' + r.Kode) ? { uic: 'COMM-SEG' } : { uic: 'MANUAL' });
    r.UicOtomatis = o.uic || 'MANUAL'; if (o.detil && !r.DetilOtomatis) r.DetilOtomatis = o.detil; if (o.arsip) r.Arsipkan = 'TRUE'; if (!r.Arsipkan) r.Arsipkan = 'FALSE'; n++;
  });
  if (!rows.some(function (r) { return r.Kode === 'KONTRAK_PERPANJANGAN' || /PERPANJANGAN/i.test(r.Label); })) {
    rows.push({ Kode: 'KONTRAK_PERPANJANGAN', Label: 'Kontrak Perpanjangan', WajibKeterangan: 'FALSE', MemicuReopen: 'FALSE', Aktif: 'TRUE', Urutan: String(rows.length + 1),
                UicOtomatis: 'SO-SLAM', DetilOtomatis: 'Butuh BAPL/BAPLA', Arsipkan: 'TRUE', UpdatedBy: oleh });
    catatan.push('Jenis kendala "Kontrak Perpanjangan" ditambah (UIC SO-SLAM, Update detil "Butuh BAPL/BAPLA", arsipkan otomatis)');
  }
  Repo.gantiSemua('Ref_Kendala', rows);
  if (n) catatan.push(n + ' jenis kendala: UIC otomatis bawaan diisi (Revisi Kontrak, Kendala Sisi Customer, AO_SID → COMM-[segment]; Revisi Dokumen, Return Customer → SO-FF; lainnya pilih manual)');
}

// ===== 62_Notif.js =====
/**
 * F4b · Notifikasi lonceng (§10.9).
 * Satu baris per penerima. Kunci = identitas kejadian (mis. "LUAR|T01|K-000001|UPDATE_SI|BAST DONE"): selama ada notif terbuka
 * dengan kunci & penerima yang sama, tidak dibuat lagi (tidak banjir). Selesai:
 *   ''            masih tampil di lonceng
 *   OTOMATIS      kondisinya sudah beres (mis. SKM sudah menulis nilai baru) → hilang; kejadian yang sama boleh muncul lagi nanti
 *   AUTO_CLOSE    kontrak CLOSE → hilang
 *   PUTUS:<x>     sudah diputuskan (Salin ke SKM, Tidak perlu, Tetap CLOSE, Ikuti sheet, Tetap FF) → kunci yang sama tidak muncul lagi
 * Dibaca: '' (belum), waktu baca, atau RINGKAS (dicatat diam-diam saat pemasangan pertama; hanya untuk mencegah notif ganda).
 */
var Notif = (function () {
  var buf = null;
  var HARI_SIMPAN = 120;

  function muat() {
    if (!buf) buf = { rows: Repo.semua('Notifikasi').map(bersih_), baru: [], ubah: {} };
    return buf;
  }
  function terbuka(r) { return !r.Selesai; }
  function terblokir(r) { return !r.Selesai || /^PUTUS/.test(r.Selesai); }

  /** Penerima aktif yang alias PIC-nya = pic. */
  function pic(p) {
    p = String(p || '').trim().toUpperCase(); if (!p) return [];
    return Repo.semua('Users').filter(function (u) { return Domain.bool(u.Aktif) && String(u.AliasPIC || '').trim().toUpperCase() === p; }).map(function (u) { return u.Username; });
  }
  /** Penerima aktif yang punya izin tertentu (role atau izin tambahan). */
  function izin(iz) {
    var peta = Domain.petaRole(Repo.semua('Ref_Role'));
    return Repo.semua('Users').filter(function (u) { return Domain.bool(u.Aktif) && Domain.izinUser(u, peta).indexOf(iz) >= 0; }).map(function (u) { return u.Username; });
  }
  function admin() { return izin('target.kelola'); }
  function gabung() { var o = []; [].slice.call(arguments).forEach(function (l) { (l || []).forEach(function (u) { if (u && o.indexOf(u) < 0) o.push(u); }); }); return o; }

  /**
   * o: { jenis, kunci, untuk: [username], judul, pesan, kid, tid, data, diam (Dibaca=RINGKAS), perbarui (kejadian sama: perbarui pesan) }
   * Mengembalikan jumlah baris baru.
   */
  function kirim(o) {
    var b = muat(), now = Repo.sekarang(), n = 0;
    (o.untuk || []).forEach(function (u) {
      var ada = b.rows.filter(function (r) { return r.Kunci === o.kunci && r.Untuk === u && terblokir(r); })[0];
      if (ada) {
        if (o.perbarui && terbuka(ada) && (ada.Pesan !== o.pesan)) { ada.Pesan = o.pesan; ada.Data = JSON.stringify(o.data || {}); ada.Waktu = now; if (ada.Dibaca !== 'RINGKAS') ada.Dibaca = ''; b.ubah[ada.NotifID] = ada; }
        return;
      }
      var r = { NotifID: 'N' + Repo.nomorBaru('NOTIF'), Untuk: u, Jenis: o.jenis, Kunci: o.kunci, Judul: String(o.judul || '').slice(0, 200), Pesan: String(o.pesan || '').slice(0, 1000),
                KontrakID: o.kid || '', TargetID: o.tid || '', Data: JSON.stringify(o.data || {}), Dibaca: o.diam ? 'RINGKAS' : '', Waktu: now, Selesai: '', SelesaiOleh: '' };
      b.rows.push(r); b.baru.push(r); n++;
    });
    return n;
  }
  /** Tandai selesai semua notif terbuka yang cocok. */
  function selesai(cocok, alasan, oleh) {
    var b = muat(), n = 0;
    b.rows.forEach(function (r) { if (terbuka(r) && cocok(r)) { r.Selesai = alasan || 'OTOMATIS'; r.SelesaiOleh = oleh || 'sistem'; if (!r._baru) b.ubah[r.NotifID] = r; n++; } });
    return n;
  }
  /** Kontrak CLOSE: semua notif terbukanya hilang dari lonceng, kecuali "Kembali ke FF" (kontrak justru sedang CLOSE). */
  function tutupKontrak(kid) { return selesai(function (r) { return r.KontrakID === kid && r.Jenis !== 'KEMBALI_FF'; }, 'AUTO_CLOSE'); }
  function semua() { return muat().rows; }

  /** Tulis perubahan ke database. Panggil di dalam Repo.kunci. */
  function simpan() {
    if (!buf) return;
    var b = buf, ids = Object.keys(b.ubah).filter(function (id) { return b.baru.indexOf(b.ubah[id]) < 0; });
    if (!b.baru.length && !ids.length) { buf = null; return; }
    var batas = new Date(Date.now() - HARI_SIMPAN * 864e5), batasStr = Utilities.formatDate(batas, APP.TZ, 'yyyy-MM-dd HH:mm:ss');
    var lama = b.rows.filter(function (r) { return r.Selesai && r.Waktu < batasStr; }).length;
    if (ids.length > 30 || lama > 200) {
      Repo.gantiSemua('Notifikasi', b.rows.filter(function (r) { return !(r.Selesai && r.Waktu < batasStr); }));
    } else {
      ids.forEach(function (id) { var r = b.ubah[id]; Repo.ubah('Notifikasi', id, { Pesan: r.Pesan, Data: r.Data, Waktu: r.Waktu, Dibaca: r.Dibaca, Selesai: r.Selesai, SelesaiOleh: r.SelesaiOleh }); });
      Repo.tambahBanyak('Notifikasi', b.baru);
    }
    PropertiesService.getScriptProperties().setProperty('NOTIF_ADA', '1');
    PropertiesService.getScriptProperties().setProperty('NOTIF_SEQ', String(Number(PropertiesService.getScriptProperties().getProperty('NOTIF_SEQ') || 0) + 1));
    buf = null;
  }
  function seq() { return Number(PropertiesService.getScriptProperties().getProperty('NOTIF_SEQ') || 0); }
  function lupakan() { buf = null; }

  return { kirim: kirim, selesai: selesai, tutupKontrak: tutupKontrak, simpan: simpan, semua: semua, seq: seq, lupakan: lupakan, pic: pic, izin: izin, admin: admin, gabung: gabung };
})();

/** Notif untuk browser: milik user, belum selesai, 30 hari terakhir, terbaru dulu. */
function notifSaya_(u) {
  // murah: belum pernah ada notif → tanpa baca sheet; selain itu hasil per user di-cache sampai ada notif baru/berubah (NOTIF_SEQ)
  var sq = Notif.seq(), ck = 'notif:' + u;
  if (!PropertiesService.getScriptProperties().getProperty('NOTIF_ADA')) return { list: [], baru: 0, seq: sq };
  var c = Repo.cacheGet(ck); if (c && c.seq === sq) return c;
  var hasil = notifSaya2_(u); hasil.seq = sq; Repo.cachePut(ck, hasil, 21600); return hasil;
}
function notifSaya2_(u) {
  var batas = Utilities.formatDate(new Date(Date.now() - 30 * 864e5), APP.TZ, 'yyyy-MM-dd HH:mm:ss');
  var rows = Repo.semua('Notifikasi').filter(function (r) { return r.Untuk === u && !r.Selesai && r.Dibaca !== 'RINGKAS' && r.Waktu >= batas; })
    .sort(function (a, b) { return a.Waktu < b.Waktu ? 1 : a.Waktu > b.Waktu ? -1 : 0; }).slice(0, 100)
    .map(function (r) { var o = bersih_(r); try { o.Data = JSON.parse(r.Data || '{}'); } catch (e) { o.Data = {}; } return o; });
  return { list: rows, baru: rows.filter(function (r) { return !r.Dibaca; }).length, seq: Notif.seq() };
}
AKSI['notif.list'] = { fn: function (ctx) { return notifSaya_(ctx.user.Username); } };
AKSI['notif.baca'] = { ubah: true, fn: function (ctx) {
  var p = ctx.payload, ids = p.semua ? null : [].concat(p.ids || p.id || []), me = ctx.user.Username, now = Repo.sekarang(), kena = [];
  Repo.semua('Notifikasi').forEach(function (r) { if (r.Untuk === me && !r.Dibaca && !r.Selesai && (!ids || ids.indexOf(r.NotifID) >= 0)) kena.push(r); });
  if (kena.length > 20) { var all = Repo.semua('Notifikasi').map(bersih_), set = {}; kena.forEach(function (r) { set[r.NotifID] = 1; }); all.forEach(function (r) { if (set[r.NotifID]) r.Dibaca = now; }); Repo.gantiSemua('Notifikasi', all); }
  else kena.forEach(function (r) { Repo.ubah('Notifikasi', r.NotifID, { Dibaca: now }); });
  if (kena.length) PropertiesService.getScriptProperties().setProperty('NOTIF_SEQ', String(Notif.seq() + 1));
  return notifSaya_(me);
} };
/**
 * Keputusan dari notif / tab Sheet unit. pilih:
 *   SALIN | TIDAK (data kontrak berubah di sheet; SALIN dicatat setelah browser menyimpan nilai ke SKM),
 *   TETAP_CLOSE (kontrak CLOSE ditandai FF lagi), IKUTI | TETAP_FF (kontrak dipindah ke unit lain di sheet).
 * Semua penerima notif yang sama ikut selesai. Keterangan wajib untuk TETAP_CLOSE? tidak; IKUTI: wajib (dicatat di Log).
 */
AKSI['notif.putus'] = { izin: 'kontrak.update', ubah: true, fn: function (ctx) {
  var p = ctx.payload, pilih = String(p.pilih || ''), catatan = String(p.catatan || '').trim();
  var n0 = Repo.cari('Notifikasi', String(p.id || '')); wajib_(n0, 'Notifikasi tidak ditemukan.', 'TIDAK_ADA');
  var boleh = { DATA_BERUBAH: ['SALIN', 'TIDAK'], KEMBALI_FF: ['TETAP_CLOSE', 'BUKA'], PINDAH_UIC: ['IKUTI', 'TETAP_FF'] }[n0.Jenis] || [];
  wajib_(boleh.indexOf(pilih) >= 0, 'Pilihan tidak sesuai untuk notifikasi ini.');
  if (pilih === 'IKUTI') wajib_(catatan, 'Keterangan wajib diisi.');
  var data = {}; try { data = JSON.parse(n0.Data || '{}'); } catch (e) { data = {}; }
  if (pilih === 'TETAP_FF' && data.field && data.tab) {
    // sel kolom yang diisi SKM: jejak dihapus → Update berikutnya menulis lagi nilai SKM (SO-FF)
    var js = Repo.semua('JejakSel').map(bersih_), sisa = js.filter(function (j) { return !(j.TargetID === n0.TargetID && j.Tab === data.tab && j.KontrakID === n0.KontrakID && j.Field === data.field); });
    if (sisa.length !== js.length) Repo.gantiSemua('JejakSel', sisa);
  }
  Notif.selesai(function (r) { return r.Kunci === n0.Kunci; }, 'PUTUS:' + pilih, ctx.user.Username);
  Notif.simpan();
  catat_(ctx, 'PUTUS_NOTIF', 'Kontrak', n0.KontrakID || n0.TargetID, n0.Jenis + ' → ' + pilih + (catatan ? ' · ' + catatan : '') + ' · ' + n0.Pesan.slice(0, 200));
  return notifSaya_(ctx.user.Username);
} };

// ===== 63_Otomatis.js =====
/**
 * F4b · Sinkron otomatis tiap 15 menit (§8.1) dan pemeriksaan pagi Perlu Perhatian (§5.6 → notif ke PIC).
 * Pemicu waktu "sinkronOtomatis" dipasang oleh setup() (atau dari halaman Google Sheet). Berjalan sebagai pemilik project (akun FF).
 * Per target: mode UPDATE (menulis seperti tombol Update), CEK (hanya membaca: Antrian, alarm, notif, data sheet), MATI.
 * Sheet hanya diproses bila ada yang berubah: data kontrak di SKM, edit baru di sheet (pencatat edit), status error/ditahan,
 * atau sudah ≥ 6 jam sejak Cek terakhir (menemukan nomor baru & perubahan kolom data).
 */
var BATAS_PUTARAN_MS_ = 270000;   // berhenti sebelum batas 6 menit Apps Script; sisanya di putaran berikutnya

function jamWib_() { var d = new Date(Date.now() + 7 * 3600000); return { hm: ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2), hari: d.getUTCDay() }; }
function aturJam_() {
  var m = String(Repo.config('SINKRON_JAM', '07:00-20:00')).match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/), p = function (h, mm) { return ('0' + h).slice(-2) + ':' + mm; };
  return { dari: m ? p(m[1], m[2]) : '07:00', sampai: m ? p(m[3], m[4]) : '20:00', hari: String(Repo.config('SINKRON_HARI', 'SETIAP')).toUpperCase() === 'KERJA' ? 'KERJA' : 'SETIAP' };
}
function dalamJam_() {
  var a = aturJam_(), j = jamWib_();
  if (a.hari === 'KERJA' && (j.hari === 0 || j.hari === 6)) return false;
  return j.hm >= a.dari && j.hm < a.sampai;
}
function pemicuSinkron_() { return ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'sinkronOtomatis'; }); }
function pasangPemicuSinkron_() {
  if (pemicuSinkron_().length) return false;
  ScriptApp.newTrigger('sinkronOtomatis').timeBased().everyMinutes(15).create();
  return true;
}
function statusOtomatis_() {
  var a = aturJam_(), t = null; try { t = JSON.parse(PropertiesService.getScriptProperties().getProperty('AUTO_TERAKHIR') || 'null'); } catch (e) { t = null; }
  var pem = false; try { pem = pemicuSinkron_().length > 0; } catch (e) { pem = false; }
  return { aktif: Domain.bool(Repo.config('SINKRON_OTOMATIS', 'TRUE')), jam: a.dari + '-' + a.sampai, hari: a.hari, pemicu: pem, terakhir: t, dalamJam: dalamJam_(), cekSajaHari: Domain.num(Repo.config('CEK_SAJA_HARI', '2'), 2) };
}

/** Handler pemicu waktu (tiap 15 menit). Juga bisa dijalankan dari editor untuk mencoba. */
function sinkronOtomatis() { return putaranOtomatis_(false); }
function putaranOtomatis_(paksa) {
  if (!Repo.siap()) return null;
  try { Repo.pastikanMigrasi(); } catch (e) { console.error('Migrasi: ' + e.message); }
  var props = PropertiesService.getScriptProperties(), mulai = Date.now(), jalan = Number(props.getProperty('AUTO_JALAN') || 0);
  if (jalan && mulai - jalan < 10 * 60000) return { lewat: 'putaran lain masih berjalan' };
  props.setProperty('AUTO_JALAN', String(mulai));
  var hasil = { waktu: Repo.sekarang(), sheet: [], dicek: 0, diupdate: 0, sel: 0, ms: 0 };
  try {
    if (!paksa && !Domain.bool(Repo.config('SINKRON_OTOMATIS', 'TRUE'))) { hasil.catatan = 'sinkron otomatis dimatikan'; return hasil; }
    if (!paksa && !dalamJam_()) { hasil.catatan = 'di luar jam aktif'; return hasil; }
    try { var sc = scanHarian_(false); if (sc) hasil.scan = sc; } catch (e) { console.error('Scan harian: ' + (e.stack || e.message)); Notif.lupakan(); }
    Repo.semua('Target').map(bersih_).forEach(function (t) {
      var mode = t.Otomatis || 'CEK', baris = { id: t.TargetID, nama: t.Nama, mode: mode };
      if (!Domain.bool(t.Aktif) || mode === 'MATI') return;
      if (Date.now() - mulai > BATAS_PUTARAN_MS_) { baris.st = 'NANTI'; hasil.sheet.push(baris); return; }
      if (mode === 'CEK' && t.CekSampai && Repo.sekarang() >= t.CekSampai) Repo.kunci(function () {
        Notif.kirim({ jenis: 'MODE_CEK', kunci: 'MODE|' + t.TargetID, untuk: Notif.admin(), tid: t.TargetID, judul: t.Nama + ': ganti sinkron otomatis ke Update?',
          pesan: t.Nama + ' sudah ' + Repo.config('CEK_SAJA_HARI', '2') + ' hari dicek otomatis (Cek saja, tidak menulis). Bila hasilnya sudah benar, ganti mode Otomatis ke Update di halaman Google Sheet.' });
        Notif.simpan();
      });
      var c = targetLengkap_(t.TargetID); if (!c.secret) return;
      var sejakCek = t.TerakhirCek ? (Date.now() - new Date(t.TerakhirCek.replace(' ', 'T') + '+07:00').getTime()) / 3600000 : 99;
      var perlu = Number(t.SeqCek === '' ? -1 : t.SeqCek) < Repo.dataSeq() || sejakCek >= 6 || ['ERROR', 'ALARM', 'BARU'].indexOf(t.StatusTerakhir) >= 0 || !!t.TabBaru, edit = null;
      if (!perlu) {
        try { var e = panggilPenerima_(c.t.WebAppUrl, c.secret, 'edit', { sejak: c.t.EditSejak || '' }); if ((e.edit || []).length) { perlu = true; edit = e.edit; } }
        catch (x) { perlu = true; }
      }
      if (!perlu) { baris.st = 'LEWAT'; hasil.sheet.push(baris); return; }
      var t0 = Date.now();
      try {
        if (mode === 'UPDATE') { var u = updateTarget_(t.TargetID, 'otomatis', { edit: edit }); baris.st = u.ditahan || u.batalTulis ? 'DITAHAN' : 'UPDATE'; baris.sel = u.ditulis || 0; hasil.diupdate++; hasil.sel += baris.sel; }
        else { c.editAwal = edit; cekTarget_(c, 'otomatis'); baris.st = 'CEK'; hasil.dicek++; }
      } catch (e2) { baris.st = 'GAGAL'; baris.pesan = String(e2.message).slice(0, 200); }
      baris.ms = Date.now() - t0; hasil.sheet.push(baris);
    });
    return hasil;
  } finally {
    hasil.ms = Date.now() - mulai;
    props.setProperty('AUTO_TERAKHIR', JSON.stringify(hasil).slice(0, 8000));
    props.deleteProperty('AUTO_JALAN');
    try { Repo.flushLog(); } catch (e) { /* abaikan */ }
  }
}

var LABEL_WAJIB_ = { Customer: 'Customer', EndCustomer: 'End customer', TahunProject: 'Tahun', NilaiKontrak: 'Nilai kontrak', Segment: 'Segment', OrderInternal: 'SO/MI', Populasi: 'Populasi', JudulKontrak: 'Judul' };
var WAJIB_KE_SHEET_ = { Customer: 'PELANGGAN', EndCustomer: 'END_CUSTOMER', TahunProject: 'TAHUN', NilaiKontrak: 'NILAI', Segment: 'SEGMENT', OrderInternal: 'NO_ORDER', JudulKontrak: 'JUDUL' };
/**
 * Sekali sehari (putaran pertama ≥ 07:00): kontrak yang masuk Perlu Perhatian / perlu dilengkapi → notif ke PIC (sekali per kontrak per alasan,
 * tidak diulang tiap hari; hilang sendiri bila sudah beres). Pemasangan pertama: tiap PIC hanya dapat satu ringkasan.
 */
function scanHarian_(paksa) {
  var props = PropertiesService.getScriptProperties(), now = Repo.sekarang(), hari = now.slice(0, 10);
  if (!paksa && (props.getProperty('SCAN_HARIAN') === hari || jamWib_().hm < '07:00')) return null;
  return Repo.kunci(function () {
    var m = bundleSemua_(), ref = KD.siapkanRef(refRaw_()), cfg = Repo.semuaConfig(), kendBatas = Domain.num(cfg.KENDALA_BATAS_HARI, 14), awal = !Repo.meta('F4B_SCAN_AWAL');
    var nama = {}; Repo.semua('Target').forEach(function (t) { nama[t.TargetID] = t.Nama; });
    var hint = {}; Repo.semua('DataUnit').forEach(function (d) { var o = {}; try { o = JSON.parse(d.Data || '{}'); } catch (e) { return; } var x = hint[d.KontrakID] = hint[d.KontrakID] || {}; Object.keys(o.b || {}).forEach(function (f) { if (String(o.b[f]).trim() && !x[f]) x[f] = [String(o.b[f]).trim(), nama[d.TargetID] || d.TargetID]; }); });
    var cur = {}, per = {}, n = 0, pengatur = Notif.izin('pic.atur');
    var tambah = function (o) {
      cur[o.kunci] = 1;
      if (awal) { o.diam = true; o.untuk.forEach(function (u) { var p = per[u] = per[u] || { pp: 0, lk: 0 }; p[o.jenis === 'PERLU_LENGKAP' ? 'lk' : 'pp']++; }); }
      n += Notif.kirim(o);
    };
    Object.keys(m).forEach(function (kid) {
      var b = m[kid], k = b.k; if (KD.bool(k.Arsip) || k.StatusKontrak === 'CLOSE') return;
      var pic = Notif.pic(k.PIC), cust = k.EndCustomer || k.NamaPelanggan || k.JudulKontrak || '';
      KD.bastOpen(b, ref).forEach(function (x) {
        var h = KD.hariSejak(x.TglTahapMulai, hari), t = ref.T[x.KodeTahap], bt = t ? t.BatasAgingHari : 14;
        if (h !== null && h > bt && pic.length) tambah({ jenis: 'PERLU_PERHATIAN', kunci: 'PP|' + kid + '|AGING|' + x.BASTID + '|' + x.KodeTahap, untuk: pic, kid: kid, judul: 'Kontrak Anda masuk Perlu Perhatian',
          pesan: k.NoKontrak + ' · ' + cust + ' · ' + x.BASTID + ' di ' + (t ? t.Label : x.KodeTahap) + ' ' + h + ' hari (batas ' + bt + ').' });
      });
      KD.kendalaAktif(b).forEach(function (x) {
        var h = KD.hariSejak(x.Mulai, hari) || 0, kj = ref.KD[x.Jenis];
        if (h > kendBatas && pic.length) tambah({ jenis: 'PERLU_PERHATIAN', kunci: 'PP|' + kid + '|KEND|' + x.KendalaID, untuk: pic, kid: kid, judul: 'Kontrak Anda masuk Perlu Perhatian',
          pesan: k.NoKontrak + ' · ' + cust + ' · kendala ' + (kj ? kj.Label : x.Jenis) + ' aktif ' + h + ' hari (batas ' + kendBatas + ').' });
      });
      if (!k.PIC && pengatur.length) tambah({ jenis: 'PERLU_PERHATIAN', kunci: 'PP|' + kid + '|PIC', untuk: pengatur, kid: kid, judul: 'Kontrak OPEN tanpa PIC', pesan: k.NoKontrak + ' · ' + cust + '. Atur PIC di Perlu Perhatian.' });
      var kurang = KD.fieldKurang(b, cfg);
      if (kurang.length && pic.length) {
        var dari = kurang.map(function (f) { var h = (hint[kid] || {})[WAJIB_KE_SHEET_[f]]; return h ? (LABEL_WAJIB_[f] || f) + ' "' + h[0] + '" (' + h[1] + ')' : ''; }).filter(Boolean);
        tambah({ jenis: 'PERLU_LENGKAP', kunci: 'LK|' + kid + '|' + kurang.join(','), untuk: pic, kid: kid, judul: 'Data kontrak perlu dilengkapi',
          pesan: k.NoKontrak + ' · ' + cust + ' · kosong: ' + kurang.map(function (f) { return LABEL_WAJIB_[f] || f; }).join(', ') + '.' + (dari.length ? ' Sheet unit punya isinya: ' + dari.join(', ') + ' → Salin ke SKM di tab Sheet unit.' : ''),
          data: { kurang: kurang } });
      }
    });
    Notif.selesai(function (x) { return (x.Jenis === 'PERLU_PERHATIAN' || x.Jenis === 'PERLU_LENGKAP') && !cur[x.Kunci]; });
    if (awal) {
      Object.keys(per).forEach(function (u) {
        Notif.kirim({ jenis: 'RINGKASAN', kunci: 'RINGKAS|' + u + '|' + hari, untuk: [u], judul: 'Ringkasan kontrak Anda',
          pesan: per[u].pp + ' hal perlu perhatian · ' + per[u].lk + ' kontrak perlu dilengkapi. Buka Perlu Perhatian (Milik saya). Mulai besok notif dikirim per kontrak saat pertama kali masuk.' });
      });
      Repo.setMeta('F4B_SCAN_AWAL', now);
    }
    Notif.simpan();
    props.setProperty('SCAN_HARIAN', hari);
    return { notif: n, ringkasan: awal ? Object.keys(per).length : 0 };
  }, 60000);
}

AKSI['otomatis.atur'] = { izin: 'target.kelola', ubah: true, fn: function (ctx) {
  var p = ctx.payload, ubah = [];
  var set = function (key, nilai) { var r = Repo.cari('Config', key); if (r && r.Nilai === nilai) return; if (r) Repo.ubah('Config', key, { Nilai: nilai }, ctx.user.Username); else Repo.tambah('Config', { Key: key, Nilai: nilai, UpdatedBy: ctx.user.Username }); ubah.push(key + '=' + nilai); };
  if (p.aktif !== undefined) set('SINKRON_OTOMATIS', p.aktif ? 'TRUE' : 'FALSE');
  if (p.jam !== undefined) { wajib_(/^\d{2}:\d{2}-\d{2}:\d{2}$/.test(String(p.jam)), 'Jam aktif harus berbentuk 07:00-20:00.'); set('SINKRON_JAM', String(p.jam)); }
  if (p.hari !== undefined) set('SINKRON_HARI', p.hari === 'KERJA' ? 'KERJA' : 'SETIAP');
  var baru = false; try { baru = pasangPemicuSinkron_(); } catch (e) { throw Repo.galat('IZIN_GOOGLE', 'Pemicu sinkron otomatis belum bisa dipasang: ' + e.message + '. Jalankan setup() dari editor Apps Script.'); }
  if (ubah.length || baru) catat_(ctx, 'ATUR_OTOMATIS', 'Config', 'SINKRON_OTOMATIS', ubah.join(', ') + (baru ? ' · pemicu 15 menit dipasang' : ''));
  return { otomatis: statusOtomatis_() };
} };
/** Jalankan satu putaran sekarang (abaikan jam aktif) — untuk mencoba dan untuk uji. */
AKSI['otomatis.jalankan'] = { izin: 'target.kelola', fn: function (ctx) {
  var h = putaranOtomatis_(true);
  catat_(ctx, 'JALANKAN_OTOMATIS', 'Target', '—', h && h.sheet ? h.sheet.map(function (x) { return x.nama + ': ' + x.st; }).join(', ') : JSON.stringify(h));
  return { hasil: h, otomatis: statusOtomatis_(), targets: daftarTargetKlien_(true) };
} };
AKSI['scan.jalankan'] = { izin: 'target.kelola', fn: function (ctx) { var h = scanHarian_(true); catat_(ctx, 'SCAN_PERHATIAN', 'Notifikasi', '—', JSON.stringify(h)); return h; } };

// ===== src/receiver/Penerima.gs (teks untuk disalin pemilik sheet unit) =====
var RECEIVER_CODE = "/**\n * SKM · Script Penerima — dipasang SEKALI oleh pemilik sheet unit.\n * Semua nama di file ini berawalan skm/SKM_ supaya aman berdampingan dengan script lain di project yang sama.\n * File ini TIDAK punya doGet, jadi web app/dashboard lain di project yang sama tidak terganggu.\n *\n * Pilih SATU cara pasang:\n *  A. Project terpisah (disarankan bila sheet sudah punya script lain):\n *     script.google.com → New project (login sebagai pemilik/editor sheet) → tempel script ini di Code.gs\n *     → isi SKM_SHEET_ID dengan ID sheet (bagian URL di antara /d/ dan /edit).\n *  B. Di sheet itu sendiri: Extensions › Apps Script → klik \"+\" › Script → beri nama SKM_Penerima → tempel di file BARU itu.\n *     Jangan menghapus atau mengubah file lain. SKM_SHEET_ID boleh dibiarkan kosong.\n *\n * Lalu:\n *  1. Ganti ISI-KODE-RAHASIA dengan kode rahasia dari tim FF. Simpan (Ctrl+S).\n *  2. Pilih fungsi `skmPasang` → Run → izinkan akses (memasang pencatat edit manual di kolom milik FF).\n *  3. Deploy › New deployment › Web app · Execute as: Me · Who has access: Anyone → Deploy\n *     → kirim Web app URL (berakhiran /exec) ke tim FF. Deployment lama (bila ada) tidak perlu diubah.\n *\n * Yang dilakukan script ini:\n *  - Hanya menjawab permintaan yang membawa kode rahasia yang benar.\n *  - Membaca judul kolom dan kolom yang diminta saja (tidak mengirim seluruh sheet).\n *  - Menulis HANYA sel kolom milik FF yang diminta. Tidak pernah menambah/menghapus baris atau kolom,\n *    tidak mengubah format, dan tidak menimpa sel berisi rumus.\n *  - Sebelum menulis, membaca ulang judul kolom dan kolom nomor kontrak; bila ada yang berubah,\n *    seluruh penulisan dibatalkan.\n *  - Mencatat edit manual di kolom milik FF (siapa & kapan) supaya tidak ditimpa SKM.\n */\nvar SKM_SECRET = 'ISI-KODE-RAHASIA';\nvar SKM_SHEET_ID = '';      // isi bila script dipasang di project terpisah (cara A)\nvar SKM_VERSI = 4;\nvar SKM_MAKS_CATATAN = 300; // catatan edit manual yang disimpan\n\nfunction doPost(e) {\n  var req;\n  try { req = JSON.parse(e.postData.contents); } catch (x) { return skmKeluar_({ ok: false, kode: 'FORMAT', pesan: 'Permintaan bukan JSON.' }); }\n  if (!SKM_SECRET || SKM_SECRET === 'ISI-KODE-RAHASIA') return skmKeluar_({ ok: false, kode: 'BELUM_DIISI', pesan: 'Kode rahasia (SKM_SECRET) di script penerima belum diisi.' });\n  if (req.secret !== SKM_SECRET) return skmKeluar_({ ok: false, kode: 'KODE_SALAH', pesan: 'Kode rahasia tidak cocok.' });\n  try {\n    if (req.aksi === 'info') return skmKeluar_(skmInfo_());\n    if (req.aksi === 'baca') return skmKeluar_(skmBaca_(req));\n    if (req.aksi === 'ambil') return skmKeluar_(skmAmbil_(req));\n    if (req.aksi === 'tulis') return skmKeluar_(skmTulis_(req));\n    if (req.aksi === 'edit') return skmKeluar_(skmAmbilEdit_(req));\n    return skmKeluar_({ ok: false, kode: 'AKSI', pesan: 'Aksi tidak dikenal: ' + req.aksi });\n  } catch (err) {\n    return skmKeluar_({ ok: false, kode: 'ERROR', pesan: String(err && err.message || err) });\n  }\n}\n\n/** Jalankan SEKALI (tombol Run): memasang pencatat edit manual. Aman dijalankan ulang. */\nfunction skmPasang() {\n  var ss = skmSs_();\n  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'skmCatatEdit') ScriptApp.deleteTrigger(t); });\n  ScriptApp.newTrigger('skmCatatEdit').forSpreadsheet(ss).onEdit().create();\n  Logger.log('Pencatat edit manual terpasang untuk \"' + ss.getName() + '\". Lanjutkan: Deploy › New deployment › Web app.');\n}\n\n// ------------------------------------------------------------------ aksi\nfunction skmInfo_() {\n  var ss = skmSs_();\n  return { ok: true, versi: SKM_VERSI, nama: ss.getName(), id: ss.getId(), zona: ss.getSpreadsheetTimeZone(),\n           tabs: ss.getSheets().map(function (sh) { return { nama: sh.getName() }; }),   // nama saja: menghitung baris tiap tab memperlambat Tes koneksi\n           pencatat: ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'skmCatatEdit'; }),\n           catatan: skmDaftarEdit_().length };\n}\n/** {tab, header: jumlah baris teratas, dari: baris data pertama, kolom: [c…], formula: [c…], validasi: [c…] (v3: daftar pilihan dropdown)} */\nfunction skmBaca_(req) {\n  var sh = skmTab_(req.tab), last = sh.getLastRow(), lastCol = Math.max(sh.getLastColumn(), 1), out = { ok: true, tab: sh.getName(), lastRow: last, lastCol: lastCol, kolom: {}, formula: {} };\n  if (req.header) out.header = last ? sh.getRange(1, 1, Math.min(req.header, last), lastCol).getDisplayValues() : [];\n  var dari = Number(req.dari) || 2, n = last - dari + 1;\n  (req.kolom || []).forEach(function (c) { out.kolom[c] = n > 0 ? sh.getRange(dari, c, n, 1).getDisplayValues().map(function (r) { return r[0]; }) : []; });\n  (req.formula || []).forEach(function (c) {\n    var f = n > 0 ? sh.getRange(dari, c, n, 1).getFormulas() : [], idx = [];\n    f.forEach(function (r, i) { if (r[0]) idx.push(dari + i); });\n    out.formula[c] = idx;\n  });\n  if (req.validasi) out.validasi = {};\n  (req.validasi || []).forEach(function (c) { out.validasi[c] = skmDaftarPilihan_(sh, dari, c, n); });\n  return out;\n}\n/** v3 · isi daftar pilihan (dropdown / validasi data) di satu kolom: gabungan semua daftar yang dipakai sel kolom itu. */\nfunction skmDaftarPilihan_(sh, dari, c, n) {\n  var jml = Math.max(1, Math.min(n > 0 ? n : 1, 3000)), dv = sh.getRange(dari, c, jml, 1).getDataValidations(), kr = SpreadsheetApp.DataValidationCriteria;\n  var out = [], ada = {}, sudah = {};\n  dv.forEach(function (r) {\n    var v = r[0]; if (!v) return;\n    var tipe = v.getCriteriaType(), arg = v.getCriteriaValues() || [], isi = [];\n    if (tipe === kr.VALUE_IN_LIST) isi = arg[0] || [];\n    else if (tipe === kr.VALUE_IN_RANGE && arg[0]) {\n      var kunci = arg[0].getSheet().getName() + '!' + arg[0].getA1Notation(); if (sudah[kunci]) return; sudah[kunci] = 1;\n      isi = arg[0].getDisplayValues().reduce(function (a, x) { return a.concat(x); }, []);\n    } else return;\n    isi.forEach(function (x) { x = String(x).trim(); if (x && !ada[x]) { ada[x] = 1; out.push(x); } });\n  });\n  return out.slice(0, 200);\n}\n/**\n * v2 · satu panggilan untuk Cek saja: cari baris judul & kolom lewat JUDUL, saring baris (mis. UIC berisi \"FF\"),\n * kirim hanya kolom yang diminta untuk baris yang lolos. {tab, hdrRow, kolom: [{f, arah, judul, alias}], filter: {judul, teks: []}}\n */\nfunction skmAmbil_(req) {\n  var t0 = Date.now(), ms = {};\n  var ss = skmSs_(), tabs = ss.getSheets().map(function (x) { return x.getName(); }), sh = req.tab ? ss.getSheetByName(req.tab) : null;\n  if (!sh) return { ok: true, tabs: tabs, tabTidakAda: true };\n  var last = sh.getLastRow(), lastCol = Math.max(sh.getLastColumn(), 1), out = { ok: true, tabs: tabs, tab: sh.getName(), lastRow: last, err: [], warn: [], pos: {}, rows: [], luar: [] };\n  ms.buka = Date.now() - t0;\n  var top = last ? sh.getRange(1, 1, Math.min(15, last), lastCol).getDisplayValues() : [], kol = req.kolom || [];\n  ms.judul = Date.now() - t0 - ms.buka;\n  out.ms = ms;\n  var cari = function (k) { return [skmNormHeader_(k.judul)].concat(String(k.alias || '').split(',').map(skmNormHeader_)).filter(function (x) { return x; }); };\n  var kunci = kol.filter(function (k) { return k.arah === 'KUNCI'; })[0];\n  if (!kunci) return { ok: false, kode: 'FORMAT', pesan: 'Kolom kunci tidak dikirim.' };\n  var ck = cari(kunci), hdr = Number(req.hdrRow) || 0;\n  var adaKunci = function (row) { return (row || []).filter(function (v) { return ck.indexOf(skmNormHeader_(v)) >= 0; }).length === 1; };\n  if (!hdr || !adaKunci(top[hdr - 1])) { hdr = 0; for (var i = 0; i < top.length; i++) if (adaKunci(top[i])) { hdr = i + 1; break; } }\n  out.hdrRow = hdr;\n  if (!hdr) { out.err.push('Header \"' + kunci.judul + '\" tidak ditemukan (atau lebih dari sekali) di 15 baris teratas'); return out; }\n  var hs = top[hdr - 1].map(skmNormHeader_), semua = kol.slice();\n  if (req.filter && req.filter.judul) semua.push({ f: '__FILTER', arah: 'KUNCI', judul: req.filter.judul });\n  semua.forEach(function (k) {\n    var c = cari(k), cs = []; hs.forEach(function (h, j) { if (h && c.indexOf(h) >= 0) cs.push(j + 1); });\n    if (cs.length === 1) { out.pos[k.f] = cs[0]; return; }\n    var pesan = cs.length ? 'Header \"' + k.judul + '\" ditemukan lebih dari sekali (kolom ' + cs.map(skmHuruf_).join(', ') + ')' : 'Header \"' + k.judul + '\" tidak ditemukan';\n    (k.arah === 'BACA' ? out.warn : out.err).push(pesan);\n  });\n  out.header = top[hdr - 1];\n  if (out.err.length) return out;\n  var dari = hdr + 1, n = last - hdr;\n  if (n <= 0) return out;\n  // v4 · baca semua kolom yang dipakai dalam SATU blok (lebih cepat dari satu panggilan per kolom); bila terlalu lebar, per kolom\n  var cs = Object.keys(out.pos).map(function (f) { return out.pos[f]; }), c0 = Math.min.apply(null, cs), c1 = Math.max.apply(null, cs), blok = null, t1 = Date.now();\n  if (c1 - c0 + 1 <= 80) blok = sh.getRange(dari, c0, n, c1 - c0 + 1).getDisplayValues();\n  var bacaKol = function (c) { return blok ? blok.map(function (x) { return x[c - c0]; }) : sh.getRange(dari, c, n, 1).getDisplayValues().map(function (x) { return x[0]; }); };\n  var kv = bacaKol(out.pos[kunci.f]), fv = out.pos.__FILTER ? bacaKol(out.pos.__FILTER) : null, teks = ((req.filter || {}).teks || []).map(function (x) { return String(x).toUpperCase(); });\n  var lolos = [];\n  kv.forEach(function (v, i) {\n    if (!String(v).trim()) return;\n    if (fv && !teks.some(function (x) { return String(fv[i]).toUpperCase().indexOf(x) >= 0; })) { out.luar.push({ r: dari + i, kunci: v, fv: fv[i] }); return; }\n    lolos.push(i);\n  });\n  var nilai = {}, rumus = {};\n  kol.forEach(function (k) { if (k.arah === 'KUNCI' || !out.pos[k.f]) return; nilai[k.f] = bacaKol(out.pos[k.f]); });\n  ms.data = Date.now() - t1; t1 = Date.now();\n  // rumus hanya untuk kolom TULIS, juga satu blok\n  var ct = kol.filter(function (k) { return k.arah === 'TULIS' && out.pos[k.f]; }).map(function (k) { return out.pos[k.f]; });\n  if (ct.length) {\n    var r0 = Math.min.apply(null, ct), r1 = Math.max.apply(null, ct), fb = r1 - r0 + 1 <= 80 ? sh.getRange(dari, r0, n, r1 - r0 + 1).getFormulas() : null;\n    kol.forEach(function (k) { if (k.arah !== 'TULIS' || !out.pos[k.f]) return; var c = out.pos[k.f];\n      rumus[k.f] = fb ? fb.map(function (x) { return !!x[c - r0]; }) : sh.getRange(dari, c, n, 1).getFormulas().map(function (x) { return !!x[0]; }); });\n  }\n  ms.rumus = Date.now() - t1;\n  lolos.forEach(function (i) {\n    var row = { r: dari + i, kunci: kv[i], v: {}, fm: [] };\n    Object.keys(nilai).forEach(function (f) { row.v[f] = nilai[f][i]; if (rumus[f] && rumus[f][i]) row.fm.push(f); });\n    if (fv) row.fv = fv[i];\n    out.rows.push(row);\n  });\n  ms.total = Date.now() - t0;\n  return out;\n}\n\n/**\n * {tab, hdrRow, harap: [{c, judul}], kunci: {c, baris: {r: normKey}}, sel: [{r, c, v}]}\n * Dikunci; judul & kunci dibaca ulang; bila berubah → seluruh tab dibatalkan. Sel berformula dilewati.\n */\nfunction skmTulis_(req) {\n  var lock = LockService.getDocumentLock() || LockService.getScriptLock();\n  lock.waitLock(30000);\n  try {\n    var sh = skmTab_(req.tab), lastCol = Math.max(sh.getLastColumn(), 1), hdr = sh.getRange(req.hdrRow, 1, 1, lastCol).getDisplayValues()[0];\n    var normH = hdr.map(skmNormHeader_), salah = [];\n    (req.harap || []).forEach(function (h) {\n      var n = skmNormHeader_(h.judul), di = normH[h.c - 1], jml = normH.filter(function (x) { return x === n; }).length;\n      if (di !== n) salah.push('kolom ' + skmHuruf_(h.c) + ' seharusnya \"' + h.judul + '\", sekarang \"' + (hdr[h.c - 1] || '') + '\"');\n      else if (jml > 1) salah.push('judul \"' + h.judul + '\" ada lebih dari satu');\n    });\n    if (salah.length) return { ok: false, kode: 'KOLOM_BERUBAH', pesan: 'Judul kolom berubah: ' + salah.join('; ') + '. Tidak ada yang ditulis.' };\n    var rows = Object.keys((req.kunci || {}).baris || {}).map(Number);\n    if (rows.length) {\n      var r0 = Math.min.apply(null, rows), r1 = Math.max.apply(null, rows), kv = sh.getRange(r0, req.kunci.c, r1 - r0 + 1, 1).getDisplayValues(), geser = [];\n      rows.forEach(function (r) { if (skmNormKey_(kv[r - r0][0]) !== req.kunci.baris[r]) geser.push(r); });\n      if (geser.length) return { ok: false, kode: 'URUTAN_BERUBAH', pesan: 'Urutan baris berubah (baris ' + geser.slice(0, 5).join(', ') + (geser.length > 5 ? ', …' : '') + '). Tidak ada yang ditulis; coba lagi.' };\n    }\n    // lewati sel berformula; kelompokkan per nilai supaya satu panggilan per nilai\n    var perKolom = {}, dilewati = [], grup = {}, n = 0;\n    (req.sel || []).forEach(function (x) { (perKolom[x.c] = perKolom[x.c] || []).push(x); });\n    Object.keys(perKolom).forEach(function (c) {\n      var xs = perKolom[c], a = Math.min.apply(null, xs.map(function (x) { return x.r; })), b = Math.max.apply(null, xs.map(function (x) { return x.r; }));\n      var f = sh.getRange(a, Number(c), b - a + 1, 1).getFormulas();\n      xs.forEach(function (x) {\n        if (f[x.r - a][0]) { dilewati.push({ r: x.r, c: x.c, alasan: 'FORMULA' }); return; }\n        var key = String(x.v); (grup[key] = grup[key] || []).push(skmHuruf_(x.c) + x.r);\n      });\n    });\n    Object.keys(grup).forEach(function (v) {\n      for (var i = 0; i < grup[v].length; i += 500) { sh.getRangeList(grup[v].slice(i, i + 500)).setValue(v); }\n      n += grup[v].length;\n    });\n    if (req.pantau) PropertiesService.getScriptProperties().setProperty('PANTAU', JSON.stringify(req.pantau));\n    return { ok: true, ditulis: n, dilewati: dilewati };\n  } finally { lock.releaseLock(); }\n}\n/** Edit manual sejak waktu tertentu (ISO). */\nfunction skmAmbilEdit_(req) {\n  var sejak = String(req.sejak || '');\n  return { ok: true, edit: skmDaftarEdit_().filter(function (e) { return e.w > sejak; }) };\n}\n\n// ------------------------------------------------------------------ pencatat edit manual (trigger onEdit terpasang)\nfunction skmCatatEdit(e) {\n  try {\n    var p = JSON.parse(PropertiesService.getScriptProperties().getProperty('PANTAU') || 'null');\n    if (!p || !e || !e.range) return;\n    var sh = e.range.getSheet(), hdrRow = (p.hdr || {})[sh.getName()] || p.hdrDefault;\n    if (!hdrRow || e.range.getRow() <= hdrRow) return;\n    var judul = (p.judul || []).map(skmNormHeader_), c0 = e.range.getColumn(), nc = e.range.getNumColumns();\n    var hdr = sh.getRange(hdrRow, c0, 1, nc).getDisplayValues()[0], oleh = '';\n    try { oleh = e.user && e.user.getEmail ? e.user.getEmail() : ''; } catch (x) { oleh = ''; }\n    var props = PropertiesService.getScriptProperties(), seq = Number(props.getProperty('E_SEQ') || 0), banyak = e.range.getNumRows() > 1 || nc > 1;\n    for (var i = 0; i < nc; i++) {\n      if (judul.indexOf(skmNormHeader_(hdr[i])) < 0) continue;\n      seq++;\n      props.setProperty('E_' + seq, JSON.stringify({ w: new Date().toISOString(), tab: sh.getName(), r: e.range.getRow(), n: e.range.getNumRows(), c: c0 + i, judul: hdr[i],\n        lama: banyak ? '' : String(e.oldValue == null ? '' : e.oldValue), baru: banyak ? '(banyak sel)' : String(e.value == null ? '' : e.value), oleh: oleh }));\n      props.deleteProperty('E_' + (seq - SKM_MAKS_CATATAN));\n    }\n    props.setProperty('E_SEQ', String(seq));\n  } catch (err) { /* pencatat tidak boleh mengganggu pengguna sheet */ }\n}\nfunction skmDaftarEdit_() {\n  var all = PropertiesService.getScriptProperties().getProperties(), out = [];\n  Object.keys(all).forEach(function (k) { if (/^E_\\d+$/.test(k)) { try { out.push(JSON.parse(all[k])); } catch (x) { /* abaikan */ } } });\n  return out.sort(function (a, b) { return a.w < b.w ? -1 : 1; });\n}\n\n// ------------------------------------------------------------------ bantuan\nfunction skmSs_() { return SKM_SHEET_ID ? SpreadsheetApp.openById(SKM_SHEET_ID) : SpreadsheetApp.getActive(); }\nfunction skmTab_(nama) { var sh = skmSs_().getSheetByName(nama); if (!sh) throw new Error('Tab \"' + nama + '\" tidak ada.'); return sh; }\nfunction skmNormHeader_(v) { return String(v == null ? '' : v).normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]+/g, ''); }\nfunction skmNormKey_(x) { return String(x == null ? '' : x).normalize('NFKC').toUpperCase().replace(/[‐-―−]/g, '-').replace(/\\s+/g, '').replace(/\\.+$/, ''); }\nfunction skmHuruf_(c) { var r = ''; while (c > 0) { var m = (c - 1) % 26; r = String.fromCharCode(65 + m) + r; c = Math.floor((c - 1) / 26); } return r; }\nfunction skmKeluar_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }\n";
var RECEIVER_VERSI = 4;

// ===== UI (src/ui, disematkan saat build) =====
var UI_HTML = "<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>\n<link rel=\"stylesheet\" href=\"https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap\">\n<style>\n/* Gaya bersama (sumber: mockup \"Orbit\"). */\n/* Layout: \"Orbit\" — rail kaca di kiri, langit berbintang tipis di belakang, kartu melayang. Alur BAST digambar sebagai lintasan orbit\n   (subjek: layanan satelit/VSAT). Detail kontrak = panel geser dari kanan, jadi daftar tetap terlihat. Tema terang + gelap. */\n:root{\n  --bg:#edf2f5; --surface:#ffffff; --surface2:#f3f7f9; --surface3:#e5edf1; --glass:rgba(255,255,255,.74);\n  --line:#d9e3e9; --line2:#c3d1d9; --fg:#0c1a24; --muted:#4d606d; --dim:#7b8d99;\n  --accent:#07857b; --accent-hi:#05a394; --on-accent:#ffffff; --accent-bg:rgba(7,133,123,.10); --glow:rgba(7,133,123,.28);\n  --violet:#5559e8; --violet-bg:rgba(85,89,232,.10);\n  --ok:#14905a; --ok-bg:rgba(20,144,90,.11); --warn:#9c6205; --warn-bg:rgba(214,150,30,.15);\n  --crit:#cc3b3b; --crit-bg:rgba(204,59,59,.10); --info:#3a58d6; --info-bg:rgba(58,88,214,.10);\n  --fresh:#0ea494; --warm:#c59c00; --stale:#df6f1f; --cold:#d23f3f;\n  --halo1:rgba(5,163,148,.16); --halo2:rgba(85,89,232,.11); --star:rgba(12,26,36,.08);\n  --shadow:0 1px 2px rgba(12,26,36,.05),0 10px 30px rgba(12,26,36,.06); --shadow-lg:0 30px 80px rgba(12,26,36,.22);\n  --scrim:rgba(10,22,32,.32);\n  --font:\"Plus Jakarta Sans\",\"Segoe UI\",system-ui,-apple-system,Roboto,Arial,sans-serif;\n  --mono:\"JetBrains Mono\",Consolas,\"Cascadia Mono\",Menlo,monospace;\n  --r:18px; --r-sm:11px; --ease:cubic-bezier(.2,.8,.2,1); --spring:cubic-bezier(.34,1.45,.64,1);\n}\n@media (prefers-color-scheme:dark){:root:not([data-theme=\"light\"]){\n  --bg:#060b14; --surface:#0d1522; --surface2:#121d2e; --surface3:#1a283e; --glass:rgba(12,20,33,.72);\n  --line:#1b293d; --line2:#2a3c57; --fg:#e4edf6; --muted:#93a6bb; --dim:#617490;\n  --accent:#37e2cb; --accent-hi:#86f2e2; --on-accent:#022320; --accent-bg:rgba(55,226,203,.12); --glow:rgba(55,226,203,.42);\n  --violet:#9ca2ff; --violet-bg:rgba(156,162,255,.13);\n  --ok:#4fd897; --ok-bg:rgba(79,216,151,.12); --warn:#f4c552; --warn-bg:rgba(244,197,82,.12);\n  --crit:#ff7c78; --crit-bg:rgba(255,124,120,.12); --info:#92a8ff; --info-bg:rgba(146,168,255,.12);\n  --fresh:#37e2cb; --warm:#f4d250; --stale:#ff9e4e; --cold:#ff7c78;\n  --halo1:rgba(55,226,203,.10); --halo2:rgba(120,110,255,.12); --star:rgba(220,235,255,.13);\n  --shadow:0 1px 0 rgba(255,255,255,.03) inset,0 12px 34px rgba(0,0,0,.38); --shadow-lg:0 30px 90px rgba(0,0,0,.65);\n  --scrim:rgba(2,6,12,.58); color-scheme:dark;\n}}\n:root[data-theme=\"dark\"]{\n  --bg:#060b14; --surface:#0d1522; --surface2:#121d2e; --surface3:#1a283e; --glass:rgba(12,20,33,.72);\n  --line:#1b293d; --line2:#2a3c57; --fg:#e4edf6; --muted:#93a6bb; --dim:#617490;\n  --accent:#37e2cb; --accent-hi:#86f2e2; --on-accent:#022320; --accent-bg:rgba(55,226,203,.12); --glow:rgba(55,226,203,.42);\n  --violet:#9ca2ff; --violet-bg:rgba(156,162,255,.13);\n  --ok:#4fd897; --ok-bg:rgba(79,216,151,.12); --warn:#f4c552; --warn-bg:rgba(244,197,82,.12);\n  --crit:#ff7c78; --crit-bg:rgba(255,124,120,.12); --info:#92a8ff; --info-bg:rgba(146,168,255,.12);\n  --fresh:#37e2cb; --warm:#f4d250; --stale:#ff9e4e; --cold:#ff7c78;\n  --halo1:rgba(55,226,203,.10); --halo2:rgba(120,110,255,.12); --star:rgba(220,235,255,.13);\n  --shadow:0 1px 0 rgba(255,255,255,.03) inset,0 12px 34px rgba(0,0,0,.38); --shadow-lg:0 30px 90px rgba(0,0,0,.65);\n  --scrim:rgba(2,6,12,.58); color-scheme:dark;\n}\n*{box-sizing:border-box}\nhtml,body{height:100%}\nbody{background:var(--bg);color:var(--fg);font-family:var(--font);font-size:14px;line-height:1.5;-webkit-font-smoothing:antialiased}\nbutton,input,select,textarea{font:inherit;color:inherit}\na{color:var(--accent)}\n:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:6px}\n::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}\n.tnum{font-variant-numeric:tabular-nums}\n.mono{font-family:var(--mono);font-size:12.5px;font-variant-ligatures:none}\n.code,.ku,kbd,.t .no{font-variant-ligatures:none}\n.muted{color:var(--muted)} .dim{color:var(--dim)}\nsvg.i{width:20px;height:20px;fill:currentColor;flex:none}\nsvg.i.s{width:16px;height:16px}\n.sky{position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(1100px 620px at 88% -12%,var(--halo1),transparent 62%),radial-gradient(900px 600px at -8% 112%,var(--halo2),transparent 62%)}\n.sky::after{content:\"\";position:absolute;inset:0;background-image:radial-gradient(var(--star) 1px,transparent 1.4px);background-size:30px 30px;-webkit-mask-image:linear-gradient(to bottom,#000 0,transparent 75%);mask-image:linear-gradient(to bottom,#000 0,transparent 75%)}\nbody::before{content:\"\";position:fixed;inset:0 0 auto;height:env(safe-area-inset-top,0px);z-index:30;background:var(--bg)}\n\n/* ---------- shell ---------- */\n.app{display:grid;grid-template-columns:248px minmax(0,1fr);min-height:100%}\n.side{background:var(--glass);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-right:1px solid var(--line);display:flex;flex-direction:column;position:sticky;top:0;height:100vh;padding-block:18px 14px;padding-left:max(12px,env(safe-area-inset-left,0px));padding-right:12px;z-index:25}\n.brand{display:flex;gap:11px;align-items:center;padding:2px 8px 22px}\n.brand svg{width:40px;height:40px;flex:none}\n.brand b{display:block;font-size:14.5px;line-height:1.15;font-weight:800;letter-spacing:-.01em}\n.brand span{font-size:11.5px;color:var(--muted)}\n.orbit-sat{transform-origin:20px 20px;animation:spin 7s linear infinite}\n@keyframes spin{to{transform:rotate(360deg)}}\n.nav{display:flex;flex-direction:column;gap:3px;position:relative}\n.nav-ind{position:absolute;left:0;right:0;top:0;height:42px;border-radius:13px;background:var(--accent-bg);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--accent) 22%,transparent);transition:transform .5s var(--spring);z-index:0}\n.nav a{position:relative;z-index:1;display:flex;align-items:center;gap:12px;height:42px;padding:0 12px;border-radius:13px;color:var(--muted);text-decoration:none;font-weight:600;font-size:13.5px;transition:color .2s}\n.nav a:hover{color:var(--fg)}\n.nav a.on{color:var(--accent)}\n.nav .cnt{margin-left:auto;font-size:11px;font-weight:700;min-width:22px;text-align:center;background:var(--surface3);color:var(--fg);border-radius:999px;padding:1px 7px}\n.nav a.on .cnt{background:var(--accent);color:var(--on-accent)}\n.side-foot{margin-top:auto;padding:12px;border-radius:14px;background:var(--surface2);border:1px solid var(--line);font-size:12px;color:var(--muted);display:flex;flex-direction:column;gap:4px}\n.live{display:inline-flex;align-items:center;gap:8px;color:var(--fg);font-weight:600}\n.pulse{width:8px;height:8px;border-radius:50%;background:var(--ok);position:relative;flex:none}\n.pulse::after{content:\"\";position:absolute;inset:-4px;border-radius:50%;border:2px solid var(--ok);opacity:0;animation:ping 2.2s var(--ease) infinite}\n.pulse.warn{background:var(--warn)} .pulse.warn::after{border-color:var(--warn)}\n@keyframes ping{0%{transform:scale(.4);opacity:.9}100%{transform:scale(1.6);opacity:0}}\n\n.main{min-width:0;display:flex;flex-direction:column}\n.top{position:sticky;top:env(safe-area-inset-top,0px);z-index:20;background:color-mix(in srgb,var(--bg) 78%,transparent);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid var(--line);display:flex;align-items:center;gap:10px;padding-block:12px;padding-left:max(24px,env(safe-area-inset-left,0px));padding-right:max(24px,env(safe-area-inset-right,0px))}\n.top h1{font-size:20px;margin:0;font-weight:800;letter-spacing:-.02em;text-wrap:balance;line-height:1.2}\n.top .crumb{color:var(--muted);font-size:12.5px}\n.top .sp{flex:1}\n.cmdk{display:flex;align-items:center;gap:8px;background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:7px 8px 7px 14px;color:var(--muted);cursor:pointer;min-width:250px;box-shadow:var(--shadow);transition:border-color .2s}\n.cmdk:hover{border-color:var(--accent)}\n.cmdk span{flex:1;text-align:left}\nkbd{font-family:var(--mono);font-size:11px;border:1px solid var(--line2);border-bottom-width:2px;border-radius:6px;padding:0 6px;color:var(--muted);background:var(--surface2)}\n.mock{font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;border:1px dashed var(--warn);color:var(--warn);padding:3px 8px;border-radius:7px;white-space:nowrap;font-weight:700}\n.iconbtn{background:none;border:0;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:var(--muted);cursor:pointer;position:relative;transition:background .2s,color .2s}\n.iconbtn:hover{background:var(--surface3);color:var(--fg)}\n.iconbtn[disabled]{opacity:.35;cursor:default}\n.badge{position:absolute;top:4px;right:4px;min-width:17px;height:17px;border-radius:9px;background:var(--crit);color:#fff;font-size:10.5px;font-weight:800;display:grid;place-items:center;padding:0 4px;box-shadow:0 0 0 2px var(--bg)}\n.me{display:flex;align-items:center;gap:8px;padding:4px 12px 4px 4px;border-radius:999px;background:var(--surface);border:1px solid var(--line);cursor:pointer;font-weight:600;font-size:13px}\n.av{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800;color:var(--on-accent);background:linear-gradient(135deg,var(--accent),var(--violet));flex:none}\n.av.sm{width:26px;height:26px;font-size:11px}\n.av.none{background:var(--warn-bg);color:var(--warn)}\n.burger{display:grid}\n/* menu samping ringkas (F3): hanya ikon, ruang konten lebih lebar */\n.app{transition:grid-template-columns .35s var(--ease)}\n@media (min-width:901px){\n  .app.mini{grid-template-columns:76px minmax(0,1fr)}\n  .app.mini .side{padding-left:10px;padding-right:10px}\n  .app.mini .brand{justify-content:center;padding:2px 0 22px}\n  .app.mini .brand>div,.app.mini .nav a>span:not(.cnt),.app.mini .nav .eyebrow,.app.mini .side-foot,.app.mini .nav a.soon{display:none}\n  .app.mini .nav a{justify-content:center;padding:0}\n  .app.mini .nav .cnt{position:absolute;top:3px;right:2px;min-width:0;font-size:9.5px;padding:0 5px;line-height:15px}\n}\n.content{padding-block:24px 64px;padding-left:max(24px,env(safe-area-inset-left,0px));padding-right:max(24px,env(safe-area-inset-right,0px));display:flex;flex-direction:column;gap:20px;min-width:0;max-width:1480px;width:100%}\n.content.enter>*{animation:rise .55s var(--ease) both;animation-delay:calc(var(--i,0)*55ms)}\n@keyframes rise{from{opacity:0;transform:translateY(12px)}}\n\n/* ---------- building blocks ---------- */\n.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:18px;min-width:0;box-shadow:var(--shadow)}\n.card h2{font-size:15px;margin:0 0 14px;font-weight:700;display:flex;align-items:center;gap:8px;flex-wrap:wrap;letter-spacing:-.01em}\n.card h2 small{font-weight:500;color:var(--muted);font-size:12.5px}\n.eyebrow{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:700}\n.grid{display:grid;gap:20px}\n.g2{grid-template-columns:repeat(2,minmax(0,1fr))}\n.g3{grid-template-columns:repeat(3,minmax(0,1fr))}\n.g64{grid-template-columns:minmax(0,1.45fr) minmax(0,1fr)}\n.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}\n.sp{flex:1}\n.kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px}\n.kpi{position:relative;overflow:hidden;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:16px 18px;box-shadow:var(--shadow)}\n.kpi .l{font-size:12px;color:var(--muted);font-weight:600}\n.kpi .v{font-size:30px;font-weight:800;margin-top:6px;letter-spacing:-.03em;line-height:1.05}\n.kpi .s{font-size:12px;color:var(--dim);margin-top:4px}\n.kpi .glyph{position:absolute;right:-8px;top:-8px;width:64px;height:64px;opacity:.07;fill:var(--fg)}\n.btn{display:inline-flex;align-items:center;gap:7px;border-radius:999px;padding:8px 16px;border:1px solid var(--line2);background:var(--surface);color:var(--fg);cursor:pointer;font-weight:600;font-size:13px;white-space:nowrap;text-decoration:none;transition:transform .15s,background .2s,border-color .2s,box-shadow .2s}\n.btn:hover{border-color:var(--accent)}\n.btn:active{transform:scale(.97)}\n.btn.pri{background:var(--accent);border-color:var(--accent);color:var(--on-accent);box-shadow:0 6px 18px -6px var(--glow)}\n.btn.pri:hover{background:var(--accent-hi);border-color:var(--accent-hi)}\n.btn.ton{background:var(--accent-bg);border-color:transparent;color:var(--accent)}\n.btn.ghost{background:transparent;border-color:transparent;color:var(--accent)}\n.btn.ghost:hover{background:var(--accent-bg)}\n.btn.sm{padding:5px 12px;font-size:12.5px}\n.btn[disabled]{opacity:.45;cursor:not-allowed;box-shadow:none}\n.inp,select.inp,textarea.inp{background:var(--surface);border:1px solid var(--line2);border-radius:var(--r-sm);padding:8px 11px;min-width:0;transition:border-color .2s,box-shadow .2s}\ntextarea.inp{width:100%;min-height:76px;resize:vertical}\n.inp:focus{border-color:var(--accent);outline:none;box-shadow:0 0 0 3px var(--accent-bg)}\n.of{position:relative;display:flex;flex-direction:column;min-width:0}\n.of>span{position:absolute;top:-8px;left:10px;padding:0 5px;font-size:11px;font-weight:600;color:var(--accent);background:var(--surface);line-height:16px;z-index:1}\n.of>.inp{padding:12px 12px 10px;width:100%}\n.of>small{font-size:11.5px;color:var(--dim);margin-top:4px;padding-left:4px}\n.search{display:flex;align-items:center;gap:8px;background:var(--surface);border:1px solid var(--line2);border-radius:999px;padding:7px 14px;flex:1 1 260px;min-width:0;transition:border-color .2s,box-shadow .2s}\n.search:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-bg)}\n.search input{background:none;border:0;outline:0;flex:1;min-width:0}\n.seg{display:inline-flex;background:var(--surface2);border:1px solid var(--line);border-radius:999px;padding:3px}\n.seg button{border:0;background:none;padding:5px 14px;border-radius:999px;cursor:pointer;color:var(--muted);font-weight:600;font-size:12.5px;transition:background .25s,color .25s}\n.seg button.on{background:var(--surface);color:var(--fg);box-shadow:var(--shadow)}\n.chipf{border:1px dashed var(--line2);background:transparent;border-radius:999px;padding:5px 12px;font-size:12.5px;cursor:pointer;color:var(--muted);font-weight:600;display:inline-flex;gap:6px;align-items:center;transition:all .2s}\n.chipf.on{border-style:solid;border-color:var(--accent);color:var(--accent);background:var(--accent-bg)}\n.chipf b{font-variant-numeric:tabular-nums}\n\n.pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:600;white-space:nowrap;background:var(--surface3);color:var(--fg)}\n.pill .dot{width:7px;height:7px;border-radius:50%;background:currentColor}\n.p-ok{background:var(--ok-bg);color:var(--ok)} .p-warn{background:var(--warn-bg);color:var(--warn)}\n.p-crit{background:var(--crit-bg);color:var(--crit)} .p-info{background:var(--info-bg);color:var(--info)}\n.p-acc{background:var(--accent-bg);color:var(--accent)} .p-dim{background:var(--surface2);color:var(--muted);box-shadow:inset 0 0 0 1px var(--line)}\n.p-vio{background:var(--violet-bg);color:var(--violet)}\n.ku{font-family:var(--mono);font-size:11px;font-weight:600;letter-spacing:.02em;border-radius:7px;padding:3px 8px;white-space:nowrap;display:inline-block}\n\n.tbl-wrap{overflow-x:auto;border-radius:var(--r-sm)}\ntable.t{width:100%;border-collapse:separate;border-spacing:0;font-size:13px}\n.t th{text-align:left;font-weight:600;color:var(--dim);font-size:11.5px;letter-spacing:.04em;text-transform:uppercase;padding:9px 12px;border-bottom:1px solid var(--line);white-space:nowrap}\n.t td{padding:11px 12px;border-bottom:1px solid var(--line);vertical-align:middle}\n.t tr:last-child td{border-bottom:0}\n.t tbody tr.click{cursor:pointer;transition:background .15s}\n.t tbody tr.click:hover td{background:var(--surface2)}\n.t tbody tr.sel td{background:var(--accent-bg)}\n.t td.num,.t th.num{text-align:right;font-variant-numeric:tabular-nums}\n.t .no{font-family:var(--mono);font-size:12px;font-weight:500}\n.t .sub{display:block;font-size:12px;color:var(--muted);max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n\n.agebar{display:flex;height:10px;border-radius:6px;overflow:hidden;background:var(--surface3);min-width:120px;gap:2px}\n.agebar i{display:block;height:100%;border-radius:3px}\n.age{font-size:11.5px;border-radius:7px;padding:2px 8px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}\n.a-fresh{background:color-mix(in srgb,var(--fresh) 15%,transparent);color:var(--fresh)} .a-warm{background:color-mix(in srgb,var(--warm) 16%,transparent);color:var(--warm)}\n.a-stale{background:color-mix(in srgb,var(--stale) 15%,transparent);color:var(--stale)} .a-cold{background:color-mix(in srgb,var(--cold) 15%,transparent);color:var(--cold)}\n.legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--muted);font-weight:500}\n.legend span{display:inline-flex;align-items:center;gap:6px}\n.legend i{width:10px;height:10px;border-radius:3px;display:inline-block}\n.spark{display:inline-flex;align-items:flex-end;gap:2px;height:22px}\n.spark i{width:5px;border-radius:2px;background:var(--accent);opacity:.75}\n.spark i:last-child{opacity:1;box-shadow:0 0 8px var(--glow)}\n\n.hbars{display:flex;flex-direction:column;gap:10px}\n.hb{display:grid;grid-template-columns:minmax(0,210px) minmax(0,1fr) 30px;gap:12px;align-items:center;font-size:13px;cursor:pointer;border-radius:8px}\n.hb:hover .lbl{color:var(--accent)}\n.hb .lbl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;transition:color .2s}\n.hb .track{height:12px;background:var(--surface2);border-radius:6px;overflow:hidden}\n.hb .fill{height:100%;border-radius:6px;transform-origin:left}\n.enter .hb .fill{animation:grow 1s var(--ease) both;animation-delay:.25s}\n@keyframes grow{from{transform:scaleX(0)}}\n.hb .n{text-align:right;font-variant-numeric:tabular-nums;color:var(--muted);font-weight:700}\n\n.hero{position:relative;overflow:hidden;padding:20px 22px 14px}\n.hero::before{content:\"\";position:absolute;inset:0;background:radial-gradient(600px 220px at 50% 120%,var(--halo1),transparent 70%);pointer-events:none}\n.pipe-wrap{overflow-x:auto;margin:0 -8px}\n.pipe{display:block;width:100%;min-width:760px;height:auto}\n.pipe .track{fill:none;stroke:var(--line2);stroke-width:2;stroke-dasharray:2 7;stroke-linecap:round}\n.pipe .trail{fill:none;stroke:url(#gTrail);stroke-width:3;stroke-linecap:round}\n.pipe .pt{fill:var(--accent);filter:drop-shadow(0 0 4px var(--glow))}\n.pnode{cursor:pointer;outline:none}\n.pnode .body{fill:var(--surface);stroke:var(--accent);stroke-width:2;transition:stroke-width .2s}\n.pnode:hover .body,.pnode:focus-visible .body{stroke-width:4}\n.pnode .halo{fill:var(--accent);opacity:.10}\n.pnode.closer .body{stroke:var(--ok)} .pnode.closer .halo{fill:var(--ok)}\n.pnode .ring{fill:none;stroke:var(--warn);stroke-width:2;stroke-dasharray:4 5;transform-box:fill-box;transform-origin:center;animation:spin 12s linear infinite}\n.pnode .cnt{fill:var(--fg);font-weight:800;font-size:22px;font-family:var(--font)}\n.pnode .lbl{fill:var(--fg);font-size:12.5px;font-weight:600;font-family:var(--font)}\n.pnode .sub{fill:var(--muted);font-size:11.5px;font-family:var(--font)}\n.pnode .sub.w{fill:var(--warn);font-weight:700}\n.enter .pnode{animation:popin .6s var(--spring) both;animation-delay:calc(.15s + var(--d)*70ms);transform-box:fill-box;transform-origin:center}\n@keyframes popin{from{opacity:0;transform:scale(.6)}}\n\n.syncs{display:grid;gap:10px}\n.sync{display:flex;gap:12px;align-items:center;padding:12px 14px;border-radius:14px;background:var(--surface2);border:1px solid var(--line)}\n\n/* drawer */\n.dscrim{position:fixed;inset:0;background:var(--scrim);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);z-index:40;animation:fade .35s var(--ease) both}\n.drawer{position:fixed;top:0;right:0;bottom:0;width:min(1080px,100vw);background:var(--bg);border-left:1px solid var(--line);z-index:41;display:flex;flex-direction:column;box-shadow:var(--shadow-lg);animation:slidein .5s var(--ease) both;padding-top:env(safe-area-inset-top,0px)}\n.drawer::before{content:\"\";position:absolute;inset:0;z-index:-1;background:radial-gradient(700px 300px at 100% 0,var(--halo1),transparent 70%)}\n.closing .drawer{animation:slideout .3s ease-in both}\n.closing .dscrim{animation:fadeout .3s ease-in both}\n@keyframes slidein{from{transform:translateX(70px);opacity:0}}\n@keyframes slideout{to{transform:translateX(70px);opacity:0}}\n@keyframes fade{from{opacity:0}} @keyframes fadeout{to{opacity:0}}\n.dhead{padding-block:14px 0;padding-left:24px;padding-right:max(24px,env(safe-area-inset-right,0px));border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:12px}\n.dtop{display:flex;align-items:center;gap:6px;flex-wrap:wrap}\n.dtitle{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}\n.dtitle .no{font-family:var(--mono);font-size:13px;color:var(--muted);display:flex;align-items:center;gap:6px;overflow-wrap:anywhere}\n.dtitle h2{margin:4px 0 2px;font-size:24px;font-weight:800;letter-spacing:-.02em;line-height:1.2}\n.dtabs{display:flex;gap:4px;position:relative;overflow-x:auto}\n.dtabs button{background:none;border:0;padding:10px 16px;cursor:pointer;font-weight:700;color:var(--muted);font-size:13.5px;position:relative;white-space:nowrap}\n.dtabs button.on{color:var(--fg)}\n.dtabs button.on::after{content:\"\";position:absolute;left:12px;right:12px;bottom:0;height:3px;border-radius:3px 3px 0 0;background:var(--accent);box-shadow:0 0 12px var(--glow)}\n.dbody{flex:1;overflow:auto;padding-block:20px 48px;padding-left:24px;padding-right:max(24px,env(safe-area-inset-right,0px))}\n.dbody.swap>*{animation:rise .4s var(--ease) both}\n\n.bast{border:1px solid var(--line);border-radius:var(--r);padding:16px 18px 18px;display:flex;flex-direction:column;gap:16px;background:var(--surface);box-shadow:var(--shadow)}\n.bast-h{display:flex;gap:8px;align-items:center;flex-wrap:wrap}\n.bast-h b{font-family:var(--mono);font-size:13px}\n.otrack{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(78px,1fr);overflow-x:auto;padding:6px 0 2px}\n.otrack .rail,.otrack .prog{position:absolute;top:19px;height:3px;border-radius:3px}\n.otrack .rail{left:var(--half);right:var(--half);background:var(--surface3)}\n.otrack .prog{left:var(--half);background:linear-gradient(90deg,var(--accent),var(--violet));box-shadow:0 0 12px var(--glow);transition:width .8s var(--ease)}\n.ost{position:relative;z-index:1;background:none;border:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:8px;padding:0 4px;color:var(--muted);font-size:11.5px;font-weight:600;line-height:1.25;text-align:center}\n.ost .d{width:28px;height:28px;border-radius:50%;background:var(--surface);border:2px solid var(--line2);display:grid;place-items:center;font-size:11px;font-weight:800;transition:all .3s var(--spring)}\n.ost:hover .d{border-color:var(--accent);transform:scale(1.12)}\n.ost:hover{color:var(--fg)}\n.ost.done .d{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}\n.ost.done{color:var(--fg)}\n.ost.cur .d{width:34px;height:34px;margin-top:-3px;margin-bottom:-3px;background:var(--surface);border:3px solid var(--accent);color:var(--accent);box-shadow:0 0 0 6px var(--accent-bg),0 0 22px var(--glow)}\n.ost.cur{color:var(--accent);font-weight:800}\n.ost.closer.done .d,.ost.closer.cur .d{background:var(--ok);border-color:var(--ok);color:var(--on-accent);box-shadow:0 0 0 6px var(--ok-bg)}\n.ost.closer.cur{color:var(--ok)}\ndl.kv{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:8px 18px;margin:0;font-size:13px}\ndl.kv dt{color:var(--muted)} dl.kv dd{margin:0;min-width:0;overflow-wrap:anywhere}\n.push{display:flex;flex-direction:column;gap:2px;border-radius:14px;overflow:hidden;border:1px solid var(--line)}\n.pushrow{display:grid;grid-template-columns:118px minmax(0,1fr);gap:10px;align-items:baseline;font-size:13px;padding:10px 12px;background:var(--surface2)}\n.pushrow .k{font-family:var(--mono);font-size:10.5px;color:var(--dim);font-weight:600}\n.pushrow .v{font-family:var(--mono);font-size:12.5px;font-weight:600;overflow-wrap:anywhere}\n.pushrow.main .v{color:var(--accent);font-size:13.5px}\n.sheetprev{border-radius:14px;overflow:hidden;border:1px solid var(--line);font-size:12px;background:var(--surface)}\n.sheetprev .sh{display:flex;gap:6px;align-items:center;padding:8px 10px;background:var(--surface3);font-weight:600;color:var(--muted)}\n.sheetprev .sh i{width:10px;height:10px;border-radius:50%;background:var(--ok);display:inline-block}\n.tl{display:flex;flex-direction:column;font-size:13px;position:relative}\n.tl .e{display:grid;grid-template-columns:18px 96px minmax(0,1fr);gap:10px;padding:9px 0;align-items:start}\n.tl .e .b{width:10px;height:10px;border-radius:50%;background:var(--accent);margin-top:5px;box-shadow:0 0 0 4px var(--accent-bg)}\n.tl .w{color:var(--dim);font-size:12px}\n.kend{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border-radius:14px;background:var(--crit-bg);border:1px solid color-mix(in srgb,var(--crit) 25%,transparent)}\n.kend.done{background:var(--surface2);border-color:var(--line);opacity:.75}\n.note{padding:11px 14px;border-radius:14px;font-size:13px;display:flex;gap:10px;align-items:flex-start;border:1px solid transparent}\n.note.warn{background:var(--warn-bg);color:var(--warn)} .note.info{background:var(--info-bg);color:var(--info)}\n.note.ok{background:var(--ok-bg);color:var(--ok)} .note.crit{background:var(--crit-bg);color:var(--crit)}\n.note .tx{color:var(--fg)} .note b{color:inherit}\n\n.tabs{display:flex;gap:2px;border-bottom:1px solid var(--line);overflow-x:auto}\n.tabs a{padding:10px 16px;color:var(--muted);text-decoration:none;white-space:nowrap;font-weight:700;position:relative;transition:color .2s}\n.tabs a:hover{color:var(--fg)}\n.tabs a.on{color:var(--fg)}\n.tabs a.on::after{content:\"\";position:absolute;left:12px;right:12px;bottom:0;height:3px;border-radius:3px 3px 0 0;background:var(--accent);box-shadow:0 0 12px var(--glow)}\n.bulk{position:sticky;bottom:16px;background:var(--surface);border:1px solid var(--accent);border-radius:999px;padding:8px 10px 8px 20px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;box-shadow:var(--shadow-lg),0 0 0 4px var(--accent-bg);animation:rise .35s var(--spring) both}\n.wiz-steps{display:flex;gap:6px;flex-wrap:wrap}\n.wiz-steps span{display:flex;align-items:center;gap:8px;padding:6px 14px 6px 6px;border-radius:999px;background:var(--surface2);color:var(--muted);font-size:12.5px;font-weight:600;border:1px solid var(--line)}\n.wiz-steps span i{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:var(--surface3);font-style:normal;font-size:11.5px;font-weight:800}\n.wiz-steps span.on{color:var(--accent);background:var(--accent-bg);border-color:transparent}\n.wiz-steps span.on i{background:var(--accent);color:var(--on-accent)}\n.wiz-steps span.done i{background:var(--ok);color:var(--on-accent)}\n.choice{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}\n.choice label{display:flex;gap:12px;align-items:flex-start;padding:14px;border-radius:14px;border:1.5px solid var(--line2);cursor:pointer;transition:all .2s;background:var(--surface)}\n.choice label.on{border-color:var(--accent);background:var(--accent-bg);box-shadow:0 0 0 4px var(--accent-bg)}\n.choice input{accent-color:var(--accent);margin-top:3px}\n.choice b{display:block;margin-bottom:2px}\n.chk{width:16px;height:16px;accent-color:var(--accent)}\n.toggle{width:38px;height:22px;border-radius:11px;background:var(--surface3);border:1px solid var(--line2);position:relative;cursor:pointer;flex:none;transition:background .25s}\n.toggle::after{content:\"\";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--dim);transition:left .3s var(--spring),background .25s}\n.toggle.on{background:var(--accent);border-color:var(--accent)}\n.toggle.on::after{left:18px;background:var(--on-accent)}\n.matrix td,.matrix th{text-align:center} .matrix td:first-child,.matrix th:first-child{text-align:left}\n.attn{display:flex;gap:12px;padding:12px 14px;border-radius:14px;background:var(--surface2);border:1px solid var(--line);cursor:pointer;transition:transform .2s var(--ease),border-color .2s;align-items:center}\n.attn:hover{transform:translateX(3px);border-color:var(--accent)}\n.attn .bar{width:4px;border-radius:4px;flex:none;align-self:stretch}\n.qcard{display:flex;flex-direction:column;gap:12px}\n.diff-old{text-decoration:line-through;color:var(--dim)}\n.diff-new{color:var(--accent);font-weight:700}\n.code{font-family:var(--mono);font-size:11.5px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px;white-space:pre;overflow-x:auto;max-height:180px;color:var(--muted)}\n\n/* overlays */\n.scrim{position:fixed;inset:0;background:var(--scrim);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);z-index:60;display:grid;place-items:center;padding:16px;animation:fade .25s var(--ease) both}\n.modal{background:var(--surface);border:1px solid var(--line);border-radius:22px;width:min(540px,100%);max-height:calc(100vh - 32px);overflow:auto;padding:22px;display:flex;flex-direction:column;gap:16px;box-shadow:var(--shadow-lg);animation:pop .45s var(--spring) both}\n.scrim.closing{animation:fadeout .2s ease-in both} .scrim.closing .modal{animation:popout .2s ease-in both}\n@keyframes pop{from{opacity:0;transform:translateY(10px) scale(.95)}}\n@keyframes popout{to{opacity:0;transform:translateY(6px) scale(.97)}}\n.modal h3{margin:0;font-size:18px;font-weight:800;letter-spacing:-.01em}\n.modal .acts{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}\n.pal{place-items:start center;padding-top:12vh}\n.pal .modal{padding:0;gap:0;width:min(640px,100%)}\n.pal .ps{display:flex;align-items:center;gap:10px;padding:16px 18px;border-bottom:1px solid var(--line)}\n.pal .ps input{flex:1;background:none;border:0;outline:0;font-size:16px;min-width:0}\n.pal .pr{max-height:50vh;overflow:auto;padding:8px}\n.pal .pi{display:flex;gap:12px;align-items:center;padding:10px 12px;border-radius:12px;cursor:pointer}\n.pal .pi.on{background:var(--accent-bg)}\n.pal .pi .mono{font-size:11.5px;color:var(--muted)}\n.pal .pf{display:flex;gap:14px;padding:10px 18px;border-top:1px solid var(--line);font-size:11.5px;color:var(--dim)}\n.notif{position:absolute;right:max(16px,env(safe-area-inset-right,0px));top:62px;width:min(420px,calc(100vw - 32px));background:var(--surface);border:1px solid var(--line);border-radius:18px;box-shadow:var(--shadow-lg);overflow:hidden;transform-origin:top right;transition:opacity .25s var(--ease),transform .35s var(--spring),visibility .35s;opacity:0;transform:scale(.94) translateY(-6px);pointer-events:none;visibility:hidden}\n.notif.open{opacity:1;transform:none;pointer-events:auto;visibility:visible}\n.notif-h{display:flex;align-items:center;padding:14px 16px;border-bottom:1px solid var(--line)}\n.notif-i{display:flex;gap:12px;padding:12px 16px;border-bottom:1px solid var(--line);cursor:pointer;font-size:13px;transition:background .15s}\n.notif-i:hover{background:var(--surface2)}\n.notif-i.read{opacity:.5}\n.notif-i .w{font-size:11.5px;color:var(--dim);margin-top:3px}\n/* F4b · lonceng, tab Sheet unit, saklar */\n#notifPanel{top:66px;right:max(16px,env(safe-area-inset-right,0px))}\n.bellbtn .bcnt[hidden]{display:none}\n.cmdk span,.me .nm{white-space:nowrap}\n.otob{display:flex;flex-direction:column;gap:6px;min-width:0}\n.otob>b{font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}\n.otob>small{font-size:12.5px;color:var(--fg);line-height:1.5}\n.bellbtn .bcnt{position:absolute;top:2px;right:0;min-width:18px;height:18px;border-radius:99px;background:var(--crit);color:#fff;font-size:10.5px;font-weight:800;display:grid;place-items:center;padding:0 5px;line-height:1}\n.notif-i .nic{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:14px;font-weight:800;flex:none;background:var(--surface2);color:var(--muted)}\n.nic.warn{background:var(--warn-bg);color:var(--warn)} .nic.crit{background:var(--crit-bg);color:var(--crit)} .nic.info{background:var(--info-bg);color:var(--info)} .nic.acc{background:var(--accent-bg);color:var(--accent)}\n.sw{display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:13px;user-select:none}\n.sw i{width:36px;height:20px;border-radius:99px;background:var(--accent);position:relative;flex:none;transition:background .2s}\n.sw i::after{content:\"\";position:absolute;top:2px;left:18px;width:16px;height:16px;border-radius:50%;background:var(--on-accent);transition:left .2s var(--ease)}\n.sw.off i{background:var(--line2)} .sw.off i::after{left:2px;background:var(--surface)}\ntable.sdata tr.beda td{background:var(--warn-bg)} table.sdata tr.saran td{background:var(--info-bg)}\n.toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));background:var(--fg);color:var(--bg);padding:11px 18px;border-radius:14px;z-index:70;font-size:13px;font-weight:600;box-shadow:var(--shadow-lg);max-width:calc(100vw - 32px);display:flex;gap:10px;align-items:center;animation:toastin .45s var(--spring) both;transform:translateX(-50%)}\n@keyframes toastin{from{opacity:0;transform:translate(-50%,16px) scale(.96)}}\n\n/* login */\n.login{min-height:100%;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}\n.login-art{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;gap:24px;padding:40px;padding-left:max(40px,env(safe-area-inset-left,0px));border-right:1px solid var(--line);background:radial-gradient(700px 500px at 40% 45%,var(--halo1),transparent 70%),radial-gradient(500px 400px at 80% 90%,var(--halo2),transparent 70%)}\n.login-art svg.orb{position:absolute;left:50%;top:50%;width:min(620px,95%);transform:translate(-50%,-50%);overflow:visible}\n.orb .ring{fill:none;stroke:var(--line2);stroke-width:1.2}\n.orb .ring.d{stroke-dasharray:3 8}\n.orb .nd{fill:var(--surface);stroke:var(--accent);stroke-width:2}\n.orb .nd.ok{stroke:var(--ok)}\n.orb text{fill:var(--muted);font-size:12px;font-weight:600;font-family:var(--font)}\n.orb .sat{fill:var(--accent);filter:drop-shadow(0 0 6px var(--glow))}\n.login-art h2{position:relative;font-size:clamp(26px,3.2vw,40px);line-height:1.1;letter-spacing:-.03em;margin:0;font-weight:800;max-width:15ch;text-wrap:balance}\n.login-art h2 em{font-style:normal;background:linear-gradient(90deg,var(--accent),var(--violet));-webkit-background-clip:text;background-clip:text;color:transparent}\n.login-form{display:grid;place-items:center;padding-block:32px;padding-left:24px;padding-right:max(24px,env(safe-area-inset-right,0px))}\n.login-form .box{width:min(380px,100%);display:flex;flex-direction:column;gap:18px}\n.login-form h3{font-size:24px;margin:0;font-weight:800;letter-spacing:-.02em}\n\n@media (max-width:1180px){.kpis{grid-template-columns:repeat(3,minmax(0,1fr))}.g64,.g3{grid-template-columns:minmax(0,1fr)}}\n@media (max-width:900px){\n  .app{grid-template-columns:minmax(0,1fr)}\n  .side{position:fixed;left:0;top:0;bottom:0;width:264px;transform:translateX(-105%);transition:transform .35s var(--ease);background:var(--surface)}\n  .side.open{transform:none;box-shadow:var(--shadow-lg)}\n  .burger{display:grid}\n  .g2,.choice{grid-template-columns:minmax(0,1fr)}\n  .kpis{grid-template-columns:repeat(2,minmax(0,1fr))}\n  .top{padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));gap:4px}\n  .content{padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}\n  .top .crumb,.me .nm,.mock,.cmdk span,.cmdk kbd{display:none}\n  .top h1{font-size:17px}\n  .cmdk{min-width:0;padding:9px;border-radius:50%}\n  .hb{grid-template-columns:minmax(0,120px) minmax(0,1fr) 26px}\n  .login{grid-template-columns:minmax(0,1fr)}\n  .login-art{min-height:320px;border-right:0;border-bottom:1px solid var(--line);padding:24px}\n  .dtitle h2{font-size:20px}\n  .dhead,.dbody{padding-left:16px;padding-right:max(16px,env(safe-area-inset-right,0px))}\n  .dkeys{display:none}\n}\n@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}.pipe .pt,.orb .sat{display:none}}\n\n/* ---- tambahan F1 ---- */\n/* Tambahan khusus mockup F1 */\n.mpanel{position:fixed;left:max(16px,env(safe-area-inset-left,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:55;background:var(--surface);border:1px dashed var(--warn);border-radius:16px;box-shadow:var(--shadow-lg);width:min(300px,calc(100vw - 32px));font-size:12.5px;overflow:hidden}\n.mpanel summary{list-style:none;cursor:pointer;padding:10px 14px;font-weight:800;color:var(--warn);display:flex;align-items:center;gap:8px;letter-spacing:.04em;text-transform:uppercase;font-size:11px}\n.mpanel summary::-webkit-details-marker{display:none}\n.mpanel .mb{padding:0 14px 14px;display:flex;flex-direction:column;gap:10px}\n.mpanel .mb .lbl{font-weight:700;color:var(--muted);font-size:11px;letter-spacing:.06em;text-transform:uppercase}\n.mpanel .chips{display:flex;flex-wrap:wrap;gap:6px}\n.mpanel .chips button{font:inherit;font-size:12px;font-weight:600;border:1px solid var(--line2);background:var(--surface);color:var(--fg);border-radius:999px;padding:4px 10px;cursor:pointer}\n.mpanel .chips button.on{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}\n.term{font-family:var(--mono);font-variant-ligatures:none;font-size:12.5px;line-height:1.75;background:#0b1220;color:#cfe3f0;border-radius:14px;padding:16px 18px;overflow-x:auto;white-space:pre}\n.term .t{color:#6f8aa3} .term .ok{color:#5fe0a0} .term .k{color:#ffd479;font-weight:700} .term .c{color:#8fb3ff}\n.nav a.soon{opacity:.45;cursor:not-allowed}\n.nav a.soon .cnt{background:transparent;border:1px solid var(--line2);color:var(--muted);font-weight:600}\n.rules{display:flex;flex-direction:column;gap:6px;font-size:12.5px}\n.rules span{display:flex;gap:8px;align-items:center;color:var(--muted)}\n.rules span.ok{color:var(--ok)}\n.rules i{width:16px;height:16px;border-radius:50%;border:1.5px solid currentColor;display:grid;place-items:center;font-style:normal;font-size:10px;font-weight:800}\n.secret{display:flex;align-items:center;gap:10px;padding:14px 16px;border-radius:14px;background:var(--surface2);border:1px dashed var(--accent);font-family:var(--mono);font-size:20px;font-weight:600;letter-spacing:.08em;font-variant-ligatures:none}\n.secret .btn{font-family:var(--font);letter-spacing:0;font-size:12.5px}\n.denied{display:grid;place-items:center;text-align:center;padding:60px 20px;gap:10px}\n.denied .big{width:64px;height:64px;border-radius:20px;background:var(--crit-bg);color:var(--crit);display:grid;place-items:center}\n.denied .big svg{width:32px;height:32px}\n.res-ok{color:var(--ok);font-weight:700} .res-no{color:var(--crit);font-weight:700}\n.check{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-bottom:1px solid var(--line);font-size:13px}\n.check:last-child{border-bottom:0}\n.check .d{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:800;flex:none}\n.check .d.y{background:var(--ok);color:var(--on-accent)} .check .d.n{background:var(--surface3);color:var(--muted)}\n/* Users: avatar status, menu ⋮, panel user */\n.ava{--s:34px;width:var(--s);height:var(--s);border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:calc(var(--s)*.36);color:var(--on-accent);background:linear-gradient(135deg,var(--accent),var(--violet));box-shadow:0 0 0 2px var(--surface),0 0 0 4px var(--ring,transparent);flex:none;letter-spacing:.02em}\n.ava.on{--ring:var(--ok)} .ava.pw{--ring:var(--warn)} .ava.lock{--ring:var(--crit)} .ava.off{--ring:var(--line2);filter:grayscale(1);opacity:.55}\n.rbadge{display:inline-flex;gap:6px;align-items:center;font-size:12px;font-weight:700;padding:3px 10px 3px 7px;border-radius:999px;background:var(--surface2);box-shadow:inset 0 0 0 1px var(--line)}\n.rbadge svg{width:15px;height:15px;fill:currentColor}\n.rbadge.ADMIN{background:var(--accent-bg);color:var(--accent);box-shadow:none} .rbadge.VIEWER{color:var(--muted)}\n.menu{position:fixed;z-index:65;background:var(--surface);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow-lg);padding:6px;width:250px;animation:pop .25s var(--spring) both}\n.menu button{display:flex;gap:10px;align-items:flex-start;width:100%;border:0;background:none;padding:9px 12px;border-radius:10px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;color:var(--fg);text-align:left}\n.menu button:hover:not([disabled]){background:var(--surface2)} .menu button.danger{color:var(--crit)} .menu button[disabled]{opacity:.5;cursor:not-allowed}\n.menu button svg{width:18px;height:18px;fill:currentColor;flex:none;margin-top:1px}\n.menu small{display:block;color:var(--muted);font-size:11.5px;font-weight:500}\n.menu hr{border:0;border-top:1px solid var(--line);margin:4px 6px}\n.idcard{position:relative;overflow:hidden;border-radius:20px;padding:20px;background:linear-gradient(135deg,color-mix(in srgb,var(--accent) 15%,var(--surface)),color-mix(in srgb,var(--violet) 13%,var(--surface)));border:1px solid var(--line);display:flex;gap:16px;align-items:center;min-height:118px}\n.idcard::before,.idcard::after{content:\"\";position:absolute;border-radius:50%;border:1.5px dashed color-mix(in srgb,var(--accent) 35%,transparent);pointer-events:none}\n.idcard::before{width:240px;height:240px;right:-90px;top:-110px} .idcard::after{width:150px;height:150px;right:-30px;top:-55px;border-style:solid;border-color:color-mix(in srgb,var(--violet) 25%,transparent)}\n.idcard .who{min-width:0;position:relative;z-index:1}\n.idcard .who b{display:block;font-size:19px;font-weight:800;letter-spacing:-.02em;overflow-wrap:anywhere}\n.idcard .who .mono{color:var(--muted)}\n.rcards{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px}\n.rcard{border:1.5px solid var(--line2);border-radius:14px;padding:12px;background:var(--surface);cursor:pointer;text-align:left;font:inherit;color:var(--fg);display:flex;flex-direction:column;gap:3px;transition:border-color .2s,background .2s,box-shadow .2s,transform .15s}\n.rcard:hover{transform:translateY(-1px)}\n.rcard.on{border-color:var(--accent);background:var(--accent-bg);box-shadow:0 0 0 4px var(--accent-bg)}\n.rcard svg{width:22px;height:22px;fill:var(--accent);margin-bottom:4px}\n.rcard b{font-size:14px} .rcard small{color:var(--muted);font-size:11.5px;line-height:1.35}\n.perms{display:flex;flex-wrap:wrap;gap:6px}\n.perms span{font-size:11.5px;padding:3px 9px;border-radius:999px;background:var(--surface2);border:1px solid var(--line)}\n.perms.anim span:not(.no){animation:rise .3s var(--ease) both;animation-delay:calc(var(--i)*22ms)}\n.perms span.no{opacity:.4;text-decoration:line-through;animation:none}\n.strength{height:6px;border-radius:3px;background:var(--surface3);overflow:hidden;margin-top:8px}\n.strength i{display:block;height:100%;border-radius:3px;transition:width .3s,background .3s}\n.sect{display:flex;flex-direction:column;gap:12px}\n.sect>.eyebrow{margin-bottom:-2px}\n.swrow{display:flex;gap:12px;align-items:center;padding:12px 14px;border-radius:14px;background:var(--surface2);border:1px solid var(--line)}\n.swrow b{display:block;font-size:13.5px} .swrow small{color:var(--muted);font-size:12px}\n.danger-zone{border:1px solid color-mix(in srgb,var(--crit) 35%,transparent);border-radius:14px;padding:14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap}\n.btn.danger{border-color:var(--crit);color:var(--crit);background:transparent}\n.sfoot{display:flex;gap:8px;justify-content:flex-end;padding-block:14px;padding-left:24px;padding-right:max(24px,env(safe-area-inset-right,0px));border-top:1px solid var(--line);background:var(--surface)}\n.ussheet .dbody{display:flex;flex-direction:column;gap:22px}\n\n/* tombol sibuk */\n.btn.busy { cursor: progress; opacity: .85; }\n.bspin { width: 13px; height: 13px; border-radius: 50%; border: 2px solid currentColor; border-right-color: transparent; display: inline-block; animation: bspin .7s linear infinite; flex: none; }\n@keyframes bspin { to { transform: rotate(360deg); } }\n@media (prefers-reduced-motion: reduce) { .bspin { animation-duration: 2s; } }\n\n/* ---- F2: kontrak, upload, sinkron latar ---- */\n.orow{display:grid;grid-template-columns:80px minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr) 70px 36px;gap:8px;align-items:center}\n@media (max-width:700px){.orow{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}\n.dupe{font-size:12.5px;color:var(--crit);margin-top:4px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}\n.ahit{display:flex;gap:6px;align-items:flex-start;margin-top:6px;font-size:12px;color:var(--muted);background:var(--accent-bg);border-radius:8px;padding:4px 8px;width:fit-content;max-width:100%}\n.ahit .i{flex:none;margin-top:1px;color:var(--accent)}.ahit .mono{font-size:11.5px;word-break:break-all}\nmark{background:color-mix(in oklab,var(--warn) 35%,transparent);color:inherit;border-radius:3px;padding:0 1px}\n.ustep{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ustep>div{display:flex;align-items:center;gap:8px;color:var(--muted);font-weight:600;font-size:13px}\n.ustep i{font-style:normal;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;border:1.5px solid var(--line2);font-size:12px}\n.ustep .on{color:var(--fg)}.ustep .on i{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#fff)}.ustep .done i{background:var(--ok);border-color:var(--ok);color:#fff}.ustep b{flex:0 1 40px;height:1.5px;background:var(--line2)}\n.ucard,.drop{display:flex;gap:16px;padding:20px;border-radius:16px;border:1px solid var(--line);background:var(--surface)}.ucard h3,.drop h3{margin:0 0 6px;font-size:15.5px}\n.drop{flex-direction:column;align-items:center;justify-content:center;text-align:center;border:2px dashed var(--line2);cursor:pointer;transition:border-color .2s,background .2s,transform .2s;min-height:200px}\n.drop:hover,.drop:focus-visible,.drop.over{border-color:var(--accent);background:var(--accent-bg);outline:none}.drop.over{transform:scale(1.01)}\n.uic{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:var(--accent-bg);color:var(--accent);flex:none}.uic.big{width:56px;height:56px;border-radius:16px}.uic.ok{background:color-mix(in oklab,var(--ok) 15%,transparent);color:var(--ok)}\n.utiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}\n.utile{display:flex;flex-direction:column;gap:2px;text-align:left;padding:12px 14px;border-radius:12px;border:1px solid var(--line);background:var(--surface);color:var(--fg);font:inherit;cursor:pointer}\n.utile b{font-size:24px;line-height:1.1}.utile span{font-size:12.5px;color:var(--muted)}div.utile{cursor:default}\n.utile.ok b{color:var(--ok)}.utile.warn b{color:var(--warn)}.utile.crit b{color:var(--crit)}.utile.on{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-bg)}\n.umsg{margin:0;padding:0;list-style:none;font-size:12.5px;display:flex;flex-direction:column;gap:3px;min-width:220px}.umsg li{padding-left:16px;position:relative}\n.umsg li:before{content:'';position:absolute;left:3px;top:7px;width:6px;height:6px;border-radius:50%;background:var(--muted)}\n.umsg li.e{color:var(--crit)}.umsg li.e:before{background:var(--crit)}.umsg li.w{color:var(--warn)}.umsg li.w:before{background:var(--warn)}.umsg li.ok:before{background:var(--ok)}\n.utbl tr.u-error td{background:color-mix(in oklab,var(--crit) 5%,transparent)}.utbl tr.u-ada td{opacity:.85}.udone{display:flex;gap:16px;align-items:center}.udone h3{margin:0;font-size:18px}\n.upbar{flex:1 1 160px;height:6px;border-radius:6px;background:var(--line);overflow:hidden}.upbar i{display:block;height:100%;background:var(--accent);transition:width .4s}\n@media (max-width:700px){.ucard{flex-direction:column}.ustep span{display:none}}\n.syncchip{display:inline-flex;align-items:center;gap:7px;font:inherit;font-size:12.5px;font-weight:600;color:var(--muted);background:transparent;border:1px solid var(--line);border-radius:999px;padding:5px 12px;cursor:pointer;white-space:nowrap}\n.syncchip.busy{color:var(--accent);border-color:var(--accent)}.syncchip.ok{color:var(--ok);border-color:color-mix(in oklab,var(--ok) 50%,transparent)}.syncchip.warn{color:var(--warn);border-color:var(--warn)}\n.syncchip .pulse{width:7px;height:7px}.syncchip[hidden]{display:none}@media (max-width:900px){.syncchip{display:none}}\n.loadov{position:fixed;inset:0;z-index:90;display:grid;place-items:center;background:color-mix(in oklab,var(--bg) 70%,transparent);backdrop-filter:blur(8px);animation:fadeIn .25s}.loadov.out{opacity:0;transition:opacity .4s}\n.loadbox{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:26px 28px;min-width:min(420px,90vw);box-shadow:var(--shadow-lg);display:flex;flex-direction:column;gap:12px}.loadbox h3{margin:0;font-size:17px}\n.lsteps{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px;font-size:13.5px}.lsteps li{display:flex;gap:10px;align-items:center;color:var(--muted)}\n.lsteps li:before{content:\"\";width:16px;height:16px;border-radius:50%;border:2px solid var(--line2);flex:none;box-sizing:border-box}\n.lsteps li.on{color:var(--fg);font-weight:600}.lsteps li.on:before{border-color:var(--accent);border-right-color:transparent;animation:bspin .7s linear infinite}.lsteps li.done{color:var(--fg)}.lsteps li.done:before{background:var(--ok);border-color:var(--ok)}\n@keyframes fadeIn{from{opacity:0}}\ntr.flash td{animation:flashrow 2.6s ease}@keyframes flashrow{0%,40%{background:color-mix(in oklab,var(--accent) 18%,transparent)}}\n.arsres h2 small{font-weight:500}.lamaload{display:flex;gap:14px;align-items:center;padding:40px 8px}.lamaload .bspin{width:22px;height:22px;color:var(--accent)}\n.otrack .ost .l{font-size:11.5px}\n.tl .e>span{min-width:0;overflow-wrap:anywhere}.kv dd{min-width:0;overflow-wrap:anywhere}\n.bulk[hidden]{display:none}\n.goyang{animation:goyang .38s ease}\n@keyframes goyang{20%{transform:translateX(-7px)}45%{transform:translateX(6px)}70%{transform:translateX(-3px)}}\n@media (prefers-reduced-motion: reduce){.goyang{animation:none}}\n.bchips{display:flex;flex-direction:column;gap:3px;align-items:flex-start}\n.bchip{display:inline-flex;gap:6px;align-items:center;font-size:11.5px;font-weight:600;border-radius:7px;padding:1px 8px;background:var(--accent-bg);color:var(--accent);white-space:nowrap}\n.bchip b{font-family:var(--mono);font-size:10.5px;color:var(--muted)}.bchip.cl{background:color-mix(in oklab,var(--ok) 14%,transparent);color:var(--ok)}\n.filters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}\n@media (min-width:1500px){.filters{grid-template-columns:repeat(6,minmax(0,1fr))}}\n.filters select.inp{width:100%;min-width:0;text-overflow:ellipsis}\n@media (max-width:520px){.filters{grid-template-columns:repeat(2,minmax(0,1fr))}}\n\n/* F4a · wizard pemetaan kolom: di ponsel baris jadi kartu */\n@media (max-width:700px){.wzmap thead{display:none}.wzmap tr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 10px;padding:10px 0;border-bottom:1px solid var(--line)}.wzmap td{border:0!important;padding:0!important}.wzmap td:nth-child(3),.wzmap td:nth-child(4){grid-column:1/-1}}\n/* F4a.2 · bar atur PIC/UIC sekaligus di atas tabel; UPDATE SI di daftar */\n.bulk.top{position:static;box-shadow:none;border-radius:var(--r-sm);animation:none;padding:8px 10px 8px 14px}\n.bulk.top.idle{border-style:dashed;border-color:var(--line2);color:var(--muted);font-size:12.5px}\n.bulk.top .inp{width:auto;min-width:150px}\n.ku .kud{font-weight:500;opacity:.75;letter-spacing:0}\n.card.upd textarea{min-height:76px;resize:vertical}\n.card.upd{display:flex;flex-direction:column;gap:14px}\n.card.upd .grid{margin-top:6px}\n/* F4a.3 · daftar ringkas sheet unit */\n.tg tr.grow{cursor:pointer}\n.tg tr.grow:hover td{background:var(--surface2)}\n.tg tr.grow.open td{background:var(--accent-bg)}\n.tg tr.gdet > td{background:var(--surface);border-bottom:2px solid var(--accent-bg)}\n.tg td{vertical-align:middle}\n@media (max-width:720px){.tg .hp-x{display:none}}\n\n/* ---- aplikasi ---- */\n.boot{min-height:100vh;display:grid;place-items:center;gap:14px;text-align:center;padding:24px}\n.spinner{width:34px;height:34px;border-radius:50%;border:3px solid var(--line2);border-top-color:var(--accent);animation:spin 1s linear infinite}\n.loading{display:flex;gap:12px;align-items:center;justify-content:center;padding:48px;color:var(--muted)}\n.toast.err{background:var(--crit);color:#fff}\n.btn.busy{opacity:.6;pointer-events:none}\n</style>\n<div class=\"sky\" aria-hidden=\"true\"></div>\n<div id=\"root\"><div class=\"boot\"><div><div class=\"spinner\" style=\"margin:0 auto 12px\"></div><div style=\"color:#7b8d99;font:14px system-ui\">Memuat Status Kontrak Manager…</div></div></div></div>\n<div id=\"sheet-root\"></div>\n<div id=\"overlay-root\"></div>\n<script>\n/* Ikon inline SVG (tanpa CDN). */\nconst IC={\ndash:\"M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z\",\ndoc:\"M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z\",\nwarn:\"M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z\",\ninbox:\"M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 12h-4c0 1.66-1.34 3-3 3s-3-1.34-3-3H5V5h14v10z\",\nsync:\"M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z\",\ngear:\"M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z\",\nlog:\"M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z\",\nbell:\"M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z\",\nsearch:\"M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z\",\ndl:\"M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z\",\nadd:\"M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z\",\nmenu:\"M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z\",\nx:\"M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z\",\ncheck:\"M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z\",\nup:\"M7 14l5-5 5 5z\", down:\"M7 10l5 5 5-5z\",\nchevL:\"M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z\", chevR:\"M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z\",\neye:\"M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z\",\nup2:\"M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z\",\nflag:\"M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6z\",\nperson:\"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z\",\nsun:\"M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0 .39-.39.39-1.03 0-1.41l-1.06-1.06zm1.06-10.96c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z\",\nmoon:\"M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.39 5.39 0 0 1-4.4 2.26 5.4 5.4 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z\",\nauto:\"M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12s4.48 10 10 10zm1-17.93c3.94.49 7 3.85 7 7.93s-3.05 7.44-7 7.93V4.07z\",\ncopy:\"M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z\",\nlink:\"M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z\"\n};\nconst ic=(n,c='')=>`<svg class=\"i ${c}\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"${IC[n]}\"/></svg>`;\nconst esc=s=>String(s??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c]));\nconst rp=n=>(n===''||n==null||!isFinite(Number(n)))?'—':'Rp '+Number(n).toLocaleString('id-ID');\nconst rpShort=n=>n>=1e12?'Rp '+(n/1e12).toLocaleString('id-ID',{maximumFractionDigits:1})+' T':n>=1e9?'Rp '+(n/1e9).toLocaleString('id-ID',{maximumFractionDigits:1})+' M':'Rp '+Math.round(n/1e6).toLocaleString('id-ID')+' jt';\nconst REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;\nconst LOGO=`<svg viewBox=\"0 0 40 40\" aria-hidden=\"true\"><defs><linearGradient id=\"lg\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"var(--accent)\"/><stop offset=\"1\" stop-color=\"var(--violet)\"/></linearGradient></defs><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"url(#lg)\"/><circle cx=\"20\" cy=\"20\" r=\"11\" fill=\"none\" stroke=\"var(--on-accent)\" stroke-opacity=\".45\" stroke-width=\"1.5\"/><circle cx=\"20\" cy=\"20\" r=\"4.5\" fill=\"var(--on-accent)\"/><g class=\"orbit-sat\"><circle cx=\"31\" cy=\"20\" r=\"2.6\" fill=\"var(--on-accent)\"/></g></svg>`;\nIC.lock=\"M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z\";\nIC.users=\"M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z\";\nIC.shield=\"M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z\";\nIC.db=\"M12 3C7.58 3 4 4.79 4 7v10c0 2.21 3.59 4 8 4s8-1.79 8-4V7c0-2.21-3.58-4-8-4zm0 2c3.87 0 6 1.5 6 2s-2.13 2-6 2-6-1.5-6-2 2.13-2 6-2zm6 12c0 .5-2.13 2-6 2s-6-1.5-6-2v-2.23c1.61.78 3.72 1.23 6 1.23s4.39-.45 6-1.23V17zm0-4c0 .5-2.13 2-6 2s-6-1.5-6-2v-2.23c1.61.78 3.72 1.23 6 1.23s4.39-.45 6-1.23V13z\";\nIC.more=\"M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z\";\nIC.trash=\"M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z\";\nIC.edit=\"M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z\";\nIC.block=\"M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9C4.63 15.55 4 13.85 4 12zm8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1C19.37 8.45 20 10.15 20 12c0 4.42-3.58 8-8 8z\";\nIC.home=\"M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z\";\nIC.key=\"M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z\";\n\n/**\n * KD — aturan kontrak yang dipakai BERSAMA oleh server (Apps Script) dan browser.\n * Browser menjalankan operasi yang sama untuk tampilan instan (simpan optimis, §4.4);\n * server menjalankannya ulang sebagai keputusan akhir. Fungsi murni: tanpa Google API, tanpa DOM.\n */\nvar KD = (function () {\n\n  // ------------------------------------------------------------------ dasar\n  function s(v) { return v === undefined || v === null ? '' : String(v); }\n  function t(v) { return s(v).trim(); }\n  function bool(v) { return v === true || s(v).toUpperCase() === 'TRUE'; }\n  function num(v, d) { var n = Number(v); return s(v) !== '' && isFinite(n) ? n : (d === undefined ? 0 : d); }\n  function salin(o) { return JSON.parse(JSON.stringify(o)); }\n  function galat(kode, pesan) { var e = new Error(pesan); e.kode = kode; return e; }\n  function wajib(c, pesan, kode) { if (!c) throw galat(kode || 'VALIDASI', pesan); }\n\n  /** Kunci pencocokan nomor (§8.2). */\n  function normKey(x) {\n    return s(x).normalize('NFKC').toUpperCase().replace(/[‐-―−]/g, '-').replace(/\\s+/g, '').replace(/\\.+$/, '');\n  }\n  /** Nama customer untuk perbandingan DIRECT/INDIRECT (§5.7). */\n  function normCust(x) {\n    return s(x).toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ').replace(/\\b(PT|TBK|PERSERO|CV)\\b/g, ' ').replace(/\\s+/g, '');\n  }\n  function jenisCustomer(cust, end) {\n    if (!t(cust) || !t(end)) return 'BELUM';\n    return normCust(cust) === normCust(end) ? 'DIRECT' : 'INDIRECT';\n  }\n  var LABEL_JC = { DIRECT: 'DIRECT', INDIRECT: 'INDIRECT', BELUM: 'BELUM TERDEFINISI' };\n  function dokDefault(jc, cfg) {\n    cfg = cfg || {};\n    return t(cfg['DOKTAGIH_DEFAULT_' + (jc === 'BELUM' ? 'BELUM' : jc)]) || (jc === 'DIRECT' ? 'BAA' : 'BAST');\n  }\n\n  // ------------------------------------------------------------------ referensi\n  /** ref mentah (baris tab) → bentuk siap pakai. */\n  function siapkanRef(raw) {\n    var tahap = (raw.tahap || []).map(function (r) {\n      return { Kode: s(r.Kode), Urutan: num(r.Urutan), Label: s(r.Label) || s(r.Kode), Penutup: bool(r.Penutup), BatasAgingHari: num(r.BatasAgingHari, 14), Aktif: bool(r.Aktif) };\n    }).sort(function (a, b) { return a.Urutan - b.Urutan; });\n    var kendala = (raw.kendala || []).map(function (r) {\n      return { Kode: s(r.Kode), Label: s(r.Label) || s(r.Kode), WajibKeterangan: bool(r.WajibKeterangan), MemicuReopen: bool(r.MemicuReopen), Aktif: bool(r.Aktif), Urutan: num(r.Urutan),\n               UicOtomatis: s(r.UicOtomatis), DetilOtomatis: s(r.DetilOtomatis), Arsipkan: bool(r.Arsipkan) };   // F4b.2\n    }).sort(function (a, b) { return a.Urutan - b.Urutan; });\n    var push = (raw.push || []).map(function (r) {\n      return { Urutan: num(r.Urutan), Kondisi: s(r.Kondisi), Nilai: s(r.Nilai), Aktif: bool(r.Aktif) };\n    }).sort(function (a, b) { return a.Urutan - b.Urutan; });\n    var peta = function (l) { var m = {}; l.forEach(function (x) { m[x.Kode] = x; }); return m; };\n    var daftar = function (l) { return (l || []).map(function (r) { return { Kode: s(r.Kode), Label: s(r.Label) || s(r.Kode), Aktif: bool(r.Aktif), Urutan: num(r.Urutan) }; }).sort(function (a, b) { return a.Urutan - b.Urutan; }); };\n    return { tahap: tahap, kendala: kendala, push: push, T: peta(tahap), KD: peta(kendala),\n             jenisDok: daftar(raw.jenisDok), populasi: daftar(raw.populasi), segment: daftar(raw.segment), dokTagih: daftar(raw.dokTagih), uic: daftar(raw.uic) };\n  }\n  function tahapPertama(ref) { var a = ref.tahap.filter(function (x) { return x.Aktif && !x.Penutup; }); return a.length ? a[0].Kode : (ref.tahap[0] || {}).Kode; }\n  function penutup(ref) { return ref.tahap.filter(function (x) { return x.Aktif && x.Penutup; })[0] || ref.tahap.filter(function (x) { return x.Penutup; })[0] || null; }\n  function bastClose(b, ref) { var x = ref.T[b.KodeTahap]; return !!(x && x.Penutup); }\n  function hidup(rows) { return (rows || []).filter(function (r) { return !bool(r.Dihapus); }); }\n\n  // ------------------------------------------------------------------ status, tahap, aging (§5.4, §5.6)\n  function cakupan(bundle) {\n    var b = hidup(bundle.bast);\n    if (b.length === 1 && t(b[0].CakupanLokasi) === '') return num(bundle.k.JumlahLokasi, 0);   // satu BAST tanpa isian = seluruh lokasi\n    return b.reduce(function (a, x) { return a + num(x.CakupanLokasi, 0); }, 0);\n  }\n  function statusKontrak(bundle, ref) {\n    var b = hidup(bundle.bast), lok = t(bundle.k.JumlahLokasi), tot = cakupan(bundle);\n    var semuaClose = b.length > 0 && b.every(function (x) { return bastClose(x, ref); });\n    var sisa = lok === '' ? '' : Math.max(0, num(lok) - tot);\n    if (semuaClose && (lok === '' || tot >= num(lok))) return { status: 'CLOSE', menunggu: false, sisa: sisa === '' ? '' : 0 };\n    return { status: 'OPEN', menunggu: semuaClose && lok !== '' && tot < num(lok), sisa: sisa };\n  }\n  function bastOpen(bundle, ref) { return hidup(bundle.bast).filter(function (x) { return !bastClose(x, ref); }); }\n  /** Tahap kontrak = tahap BAST OPEN dengan urutan terendah (bottleneck). */\n  function tahapKontrak(bundle, ref) {\n    var o = bastOpen(bundle, ref);\n    if (o.length) {\n      o.sort(function (a, b) { return num((ref.T[a.KodeTahap] || {}).Urutan, 999) - num((ref.T[b.KodeTahap] || {}).Urutan, 999); });\n      return o[0].KodeTahap;\n    }\n    var b = hidup(bundle.bast);\n    return b.length ? (penutup(ref) || {}).Kode || b[0].KodeTahap : '';\n  }\n  function tanggal(x) { var m = s(x).match(/^(\\d{4})-(\\d{2})-(\\d{2})/); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null; }\n  /** Hari sejak tanggal (yyyy-MM-dd…) sampai hari ini (yyyy-MM-dd). Tidak pernah berhenti (§5.6). */\n  function hariSejak(dari, hariIni) { var a = tanggal(dari), b = tanggal(hariIni); return a === null || b === null ? null : Math.max(0, Math.round((b - a) / 864e5)); }\n  function bucket(h, batas) { batas = batas || [7, 14, 30]; return h === null ? '' : h <= batas[0] ? 'fresh' : h <= batas[1] ? 'warm' : h <= batas[2] ? 'stale' : 'cold'; }\n  function kendalaAktif(bundle) { return (bundle.kend || []).filter(function (x) { return x.Status === 'AKTIF'; }); }\n\n  // ------------------------------------------------------------------ UPDATE SI (F4a.2, menggantikan Nilai Push §5.5)\n  /** Kendala prioritas: satu kendala aktif (bila data lama punya lebih dari satu, yang paling awal dibuka). */\n  function kendalaUtama(bundle) { return kendalaAktif(bundle).slice().sort(function (a, b) { return s(a.Mulai) < s(b.Mulai) ? -1 : 1; })[0] || null; }\n  /**\n   * Isi kolom UPDATE SI di sheet unit: \"Kendala; Update detil\" bila ada kendala aktif, selain itu \"Tahap BAST; Update detil\".\n   * Hasil {nilai: bagian depan (label kendala/tahap), detil: Update detil, kondisi: KENDALA:x | TAHAP:x | CLOSE | BELUM_ADA_BAST, cocok: true}.\n   */\n  function evalPush(bundle, ref, st, tahap) {\n    st = st || statusKontrak(bundle, ref); tahap = tahap === undefined ? tahapKontrak(bundle, ref) : tahap;\n    var detil = t(bundle.k && bundle.k.UpdateDetil), ku = kendalaUtama(bundle), b = hidup(bundle.bast);\n    // F4b.1: BAST Done → \"BAST DONE tanggal dd/mm/yyyy\" (didahului kendala bila ada); CLOSE → \"BAST serah terima AR tanggal … oleh …\"\n    var done = st.status !== 'CLOSE' && !st.menunggu && tahap === KODE_BAST_DONE ? teksBastDone(b, ref) : '';\n    if (ku && st.status !== 'CLOSE') { var kj = ref.KD[ku.Jenis], lk = kj ? kj.Label : s(ku.Jenis); return { nilai: done ? lk + '; ' + done : lk, detil: detil, kondisi: 'KENDALA:' + s(ku.Jenis), cocok: true }; }\n    if (!b.length) return { nilai: LABEL_TANPA_BAST, detil: detil, kondisi: 'BELUM_ADA_BAST', cocok: true };\n    if (st.menunggu) return { nilai: 'Menunggu BAST lanjutan', detil: detil, kondisi: 'SISA_LOKASI', cocok: true };\n    if (done) return { nilai: done, detil: detil, kondisi: 'TAHAP:' + s(tahap), cocok: true };\n    var tt = ref.T[tahap];\n    if (st.status === 'CLOSE') { var ar = teksSertimAR(b); return { nilai: ar || (tt ? tt.Label : s(tahap)), detil: detil, kondisi: 'CLOSE', cocok: true }; }\n    return { nilai: tt ? tt.Label : s(tahap), detil: detil, kondisi: 'TAHAP:' + s(tahap), cocok: true };\n  }\n  var KODE_BAST_DONE = 'BAST_DONE';\n  /** yyyy-mm-dd → dd/mm/yyyy (teks lain dibiarkan). */\n  function tglTampil(x) { var m = s(x).match(/^(\\d{4})-(\\d{2})-(\\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : s(x); }\n  /** Tanggal isian (dd/mm/yyyy, yyyy-mm-dd) → yyyy-mm-dd; '' bila kosong; galat bila tidak bisa dibaca. */\n  function tglIsi(x, label) {\n    var v = t(x); if (!v) return '';\n    var m = v.match(/^(\\d{4})-(\\d{1,2})-(\\d{1,2})/) || null, d, mo, y;\n    if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; } else { m = v.match(/^(\\d{1,2})[\\/.\\-](\\d{1,2})[\\/.\\-](\\d{4})$/); wajib(m, label + ' harus berbentuk dd/mm/yyyy.'); d = +m[1]; mo = +m[2]; y = +m[3]; }\n    wajib(mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && y >= 2000 && y <= 2100, label + ' tidak valid.');\n    return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);\n  }\n  function terbaru(list, kol) { return list.slice().sort(function (a, c) { return s(a[kol]) < s(c[kol]) ? 1 : s(a[kol]) > s(c[kol]) ? -1 : 0; })[0] || null; }\n  function teksBastDone(b, ref) {\n    var x = terbaru(b.filter(function (z) { return z.KodeTahap === KODE_BAST_DONE && !bastClose(z, ref); }), 'TglBastDone');\n    return 'BAST DONE' + (x && s(x.TglBastDone) ? ' tanggal ' + tglTampil(x.TglBastDone) : '');\n  }\n  function teksSertimAR(b) {\n    var x = terbaru(b.filter(function (z) { return s(z.TglSertimAR); }), 'TglSertimAR');\n    return x ? 'BAST serah terima AR tanggal ' + tglTampil(x.TglSertimAR) + (t(x.PenerimaAR) ? ' oleh ' + t(x.PenerimaAR) : '') : '';\n  }\n  var LABEL_TANPA_BAST = 'Sedang dikonfirmasi ke stakeholder terkait';   // kontrak yang tahapnya belum ditentukan (belum ada BAST)\n  function updateSI(bundle, ref) { var p = evalPush(bundle, ref); return p.nilai + (p.detil ? '; ' + p.detil : ''); }\n  /** Aturan Nilai Push tidak dipakai lagi sejak F4a.2: tidak ada celah. */\n  function celahAturan() { return []; }\n\n  // ------------------------------------------------------------------ turunan kontrak\n  var KOL_TURUNAN = ['JenisCustomer', 'TahapKontrak', 'StatusKontrak', 'SisaLokasi', 'KendalaUmum', 'KendalaDetil', 'TglStatusBerubah', 'TglClose'];\n  function turunan(bundle, ref, now) {\n    var k = bundle.k, st = statusKontrak(bundle, ref), tahap = tahapKontrak(bundle, ref), p = evalPush(bundle, ref, st, tahap);\n    var o = { JenisCustomer: jenisCustomer(k.NamaPelanggan, k.EndCustomer), TahapKontrak: tahap, StatusKontrak: st.status,\n              SisaLokasi: s(st.sisa), KendalaUmum: p.nilai, KendalaDetil: p.detil, TglStatusBerubah: s(k.TglStatusBerubah), TglClose: s(k.TglClose) };\n    if (o.StatusKontrak !== s(k.StatusKontrak)) { o.TglStatusBerubah = now; o.TglClose = o.StatusKontrak === 'CLOSE' ? now : ''; }\n    return o;\n  }\n  function terapkanTurunan(bundle, ref, now) { var o = turunan(bundle, ref, now); for (var c in o) bundle.k[c] = o[c]; return bundle; }\n  /** Field wajib yang masih kosong (§5.6, Config.FIELD_WAJIB). */\n  var FIELD_WAJIB_AWAL = 'Customer,EndCustomer,TahunProject,NilaiKontrak,Segment,OrderInternal';\n  function fieldKurang(bundle, cfg) {\n    var k = bundle.k, daftar = s((cfg || {}).FIELD_WAJIB || FIELD_WAJIB_AWAL).split(',').map(t).filter(Boolean);\n    var isi = { Customer: k.NamaPelanggan, EndCustomer: k.EndCustomer, NilaiKontrak: k.NilaiKontrak, Segment: k.Segment, Populasi: k.Populasi,\n                JumlahLokasi: k.JumlahLokasi, PIC: k.PIC, TahunProject: k.TahunProject, JenisDok: k.JenisDok,\n                OrderInternal: hidup(bundle.order).length || bool(k.SOBelum) ? 'ada' : '' };   // SO/MI boleh ditandai \"belum ditemukan\"\n    return daftar.filter(function (f) { return f in isi && !t(isi[f]); });\n  }\n\n  // ------------------------------------------------------------------ nilai & tanggal\n  function bacaRupiah(v) {\n    if (v === '' || v === null || v === undefined) return { v: '' };\n    if (typeof v === 'number') return isFinite(v) && v >= 0 ? { v: String(Math.round(v)) } : { e: 1 };\n    var x = String(v).replace(/rp/i, '').replace(/\\s/g, '');\n    if (x === '') return { v: '' };\n    if (!/^[\\d.,]+$/.test(x)) return { e: 1 };\n    if (/,\\d{1,2}$/.test(x) && x.indexOf('.') >= 0) x = x.replace(/\\./g, '').replace(',', '.');\n    else if (/\\.\\d{1,2}$/.test(x) && x.indexOf(',') >= 0) x = x.replace(/,/g, '');\n    else if (/^\\d+,\\d{1,2}$/.test(x)) x = x.replace(',', '.');\n    else if (/^\\d+\\.\\d{1,2}$/.test(x)) { /* desimal biasa */ }\n    else x = x.replace(/[.,]/g, '');\n    var n = Number(x);\n    return isFinite(n) ? { v: String(Math.round(n)) } : { e: 1 };\n  }\n  function pad(n) { return (n < 10 ? '0' : '') + n; }\n  /** Tanggal dari Excel (nomor seri), teks dd/mm/yyyy, atau yyyy-mm-dd → 'yyyy-MM-dd'. */\n  function bacaTanggal(v) {\n    if (v === '' || v === null || v === undefined) return { v: '' };\n    var y, m, d;\n    if (typeof v === 'number' || /^\\d{5}(\\.\\d+)?$/.test(s(v))) {\n      var dt = new Date(Math.round((Number(v) - 25569) * 864e5));\n      y = dt.getUTCFullYear(); m = dt.getUTCMonth() + 1; d = dt.getUTCDate();\n    } else {\n      var a = s(v).trim().match(/^(\\d{1,2})[\\/\\-.](\\d{1,2})[\\/\\-.](\\d{4})$/), b = s(v).trim().match(/^(\\d{4})-(\\d{1,2})-(\\d{1,2})/);\n      if (a) { d = +a[1]; m = +a[2]; y = +a[3]; } else if (b) { y = +b[1]; m = +b[2]; d = +b[3]; } else return { e: 1 };\n    }\n    var c = new Date(Date.UTC(y, m - 1, d));\n    if (c.getUTCMonth() !== m - 1 || y < 2000 || y > 2100) return { e: 1 };\n    return { v: y + '-' + pad(m) + '-' + pad(d) };\n  }\n  function tebakJenisDok(no) {\n    var u = s(no).toUpperCase().trim();\n    return /^TEL\\./.test(u) || /^KL[.\\-\\/ ]/.test(u) ? 'KL' : /^WO[.\\-\\/ ]/.test(u) ? 'WO' : /^SPK/.test(u) ? 'SPK' : /^PO[.\\-\\/ ]/.test(u) ? 'PO' : '';\n  }\n\n  // ------------------------------------------------------------------ operasi kontrak\n  var FIELD_KONTRAK = ['NoKontrak', 'JenisDok', 'TahunProject', 'Populasi', 'NamaPelanggan', 'EndCustomer', 'JudulKontrak', 'Segment', 'NilaiKontrak', 'JumlahLokasi', 'PIC', 'UIC', 'UpdateDetil', 'SOBelum'];\n  var LABEL = { NoKontrak: 'No. kontrak', JenisDok: 'Jenis dok', TahunProject: 'Tahun', Populasi: 'Populasi', NamaPelanggan: 'Customer', EndCustomer: 'End customer',\n                JudulKontrak: 'Judul', Segment: 'Segment', NilaiKontrak: 'Nilai', JumlahLokasi: 'Jumlah lokasi', PIC: 'PIC', UIC: 'UIC', UpdateDetil: 'Update detil', SOBelum: 'SO/MI belum ditemukan',\n                DokTagih: 'Dok tagih', CakupanOrder: 'Cakupan order', CakupanLokasi: 'Cakupan lokasi', NoDokBAST: 'No. dokumen', Keterangan: 'Keterangan', TglBastDone: 'Tanggal BAST Done', TglSertimAR: 'Tanggal serah terima AR', PenerimaAR: 'Penerima di AR' };\n  function punya(ctx, izin) { return (ctx.izin || []).indexOf(izin) >= 0; }\n  function cekIzin(ctx, izin) { if (!punya(ctx, izin)) throw galat('IZIN_DITOLAK', 'Anda tidak punya izin untuk aksi ini (' + izin + ').'); }\n\n  function rapikanKontrak(f) {\n    var o = {};\n    FIELD_KONTRAK.forEach(function (c) { if (c in f) o[c] = t(f[c]); });\n    if ('NilaiKontrak' in o) { var r = bacaRupiah(o.NilaiKontrak); wajib(!r.e, 'Nilai kontrak harus angka.'); o.NilaiKontrak = r.v; }\n    if ('JumlahLokasi' in o && o.JumlahLokasi !== '') wajib(/^\\d+$/.test(o.JumlahLokasi) && +o.JumlahLokasi >= 1, 'Jumlah lokasi harus bilangan bulat ≥ 1, atau kosong.');\n    if ('TahunProject' in o && o.TahunProject !== '') wajib(/^(19|20)\\d\\d$/.test(o.TahunProject), 'Tahun project harus 4 digit, mis. 2026.');\n    if ('NoKontrak' in o) { wajib(o.NoKontrak, 'No. kontrak wajib diisi.'); wajib(o.NoKontrak.length <= 120, 'No. kontrak terlalu panjang.'); }\n    if ('JudulKontrak' in o) wajib(o.JudulKontrak, 'Judul kontrak wajib diisi.');\n    if ('UpdateDetil' in o) { o.UpdateDetil = o.UpdateDetil.replace(/\\s*\\n\\s*/g, ' '); wajib(o.UpdateDetil.length <= 500, 'Update detil maksimal 500 karakter.'); }\n    if ('SOBelum' in o) o.SOBelum = bool(f.SOBelum) ? 'TRUE' : '';\n    return o;\n  }\n  /** F4b.1: pindah tahap → Update detil dikosongkan (isi lama tercatat di Riwayat), supaya sheet unit tidak menerima update lama. */\n  var LABEL_ARSIP = { SELESAI: 'Selesai', DOBEL: 'Dobel', BATAL: 'Batal', KENDALA: 'Kendala' };\n  /** Jenis arsip manual/otomatis; data lama tanpa jenis: CLOSE = Selesai, lainnya = Batal. */\n  function jenisArsip(k) { return s(k.JenisArsip) || (s(k.StatusKontrak) === 'CLOSE' ? 'SELESAI' : 'BATAL'); }\n  /** Kontrak diarsipkan yang nilai akhirnya tetap ditulis sekali ke sheet unit (Selesai, karena kendala). */\n  function arsipTulis(k) { var j = jenisArsip(k); return bool(k.Arsip) && (j === 'SELESAI' || j === 'KENDALA'); }\n  /** UIC otomatis jenis kendala: kode UIC, COMM-SEG (COMM-<segment kontrak>), atau ''/MANUAL (tidak diubah). */\n  function uicKendala(jp, k) { var v = s(jp.UicOtomatis); if (!v || v === 'MANUAL') return ''; if (v === 'COMM-SEG') return t(k.Segment) ? 'COMM-' + t(k.Segment).toUpperCase() : ''; return v; }\n  function kosongkanDetil(k, ctx, lg) { if (t(k.UpdateDetil)) { lg('UPDATE_DETIL', 'Kontrak', k.KontrakID, LABEL.UpdateDetil, k.UpdateDetil, '', 'dikosongkan: pindah tahap'); k.UpdateDetil = ''; } }\n  /** Teks SO/MI untuk tampilan: apa adanya; data lama (MI tanpa awalan) diberi \"MI \". */\n  function teksOrder(o) { var no = s(o.NoOrder); return /^(SO|MI)\\b/i.test(no) || s(o.JenisOrder).toUpperCase() !== 'MI' ? no : 'MI ' + no; }\n  /** Kunci pencocokan SO/MI di daftar teks: jenis + nomor tanpa awalan (\"MI.9800\" = \"MI 9800\" = MI \"9800\"). */\n  function kunciOrder(j, no) { var m = s(no).match(/^(SO|MI)\\b[\\s:.\\-]*(.+)$/i); return s(j).toUpperCase() + '|' + normKey(m ? m[2] : no); }\n  function barisOrder(kid, n, o, ctx) {\n    var j = t(o.JenisOrder).toUpperCase(), no = t(o.NoOrder);\n    wajib(j === 'SO' || j === 'MI', 'Jenis order harus SO atau MI.');\n    wajib(no, 'No. order wajib diisi.');\n    if (t(o.JumlahLokasi) !== '') wajib(/^\\d+$/.test(t(o.JumlahLokasi)), 'Jumlah lokasi order harus angka.');\n    return { OrderID: kid + '-O' + n, KontrakID: kid, JenisOrder: j, NoOrder: no, NoOrderNorm: normKey(no), JenisLayanan: t(o.JenisLayanan), JenisPekerjaan: t(o.JenisPekerjaan),\n             JumlahLokasi: t(o.JumlahLokasi), Keterangan: t(o.Keterangan), Dihapus: 'FALSE', CreatedAt: ctx.now, CreatedBy: ctx.user, UpdatedAt: ctx.now, UpdatedBy: ctx.user, Version: '1' };\n  }\n  function riwayat(b, kode, ctx, ket) {\n    return { BASTID: b.BASTID, KontrakID: b.KontrakID, Siklus: s(b.Siklus || '1'), KodeTahap: kode, Masuk: ctx.now, Oleh: ctx.user, Keterangan: s(ket) };\n  }\n  function bastBaru(bundle, ctx, data) {\n    var k = bundle.k, urut = 1;\n    (bundle.bast || []).forEach(function (b) { urut = Math.max(urut, num(b.Urutan) + 1); });\n    var jc = jenisCustomer(k.NamaPelanggan, k.EndCustomer), doc = t(data.DokTagih) || dokDefault(jc, ctx.cfg);\n    wajib(doc === 'BAST' || doc === 'BAA' || (ctx.ref.dokTagih || []).some(function (d) { return d.Kode === doc; }), 'Dokumen tagih tidak dikenal.');\n    var tahap = t(data.KodeTahap) || tahapPertama(ctx.ref), x = ctx.ref.T[tahap];\n    wajib(x && x.Aktif, 'Tahap awal tidak dikenal atau nonaktif.');\n    var b = { BASTID: k.KontrakID + '-B' + urut, KontrakID: k.KontrakID, Urutan: String(urut), DokTagih: doc, KodeTahap: tahap, Siklus: '1',\n              CakupanOrder: s(data.CakupanOrder), CakupanLokasi: t(data.CakupanLokasi), DaftarLokasi: '', NoDokBAST: '', TglTahapMulai: data.TglTahapMulai || ctx.now,\n              Keterangan: t(data.Keterangan), Status: x.Penutup ? 'CLOSE' : 'OPEN', Dihapus: 'FALSE', CreatedAt: ctx.now, CreatedBy: ctx.user, UpdatedAt: ctx.now, UpdatedBy: ctx.user, Version: '1' };\n    if (b.CakupanLokasi !== '') wajib(/^\\d+$/.test(b.CakupanLokasi), 'Cakupan lokasi harus angka.');\n    return b;\n  }\n  function cariBaris(list, kunci, nilai, nama) { var r = (list || []).filter(function (x) { return x[kunci] === nilai; })[0]; wajib(r, nama + ' tidak ditemukan. Muat ulang data.', 'TIDAK_ADA'); return r; }\n  function catatBantu(bundle, ctx) { var pic = t(bundle.k.PIC); return pic && ctx.alias !== pic ? 'bantu (PIC ' + pic + ')' : ''; }\n\n  /**\n   * Jalankan operasi pada bundle kontrak {k, bast[], order[], kend[], alias[]}.\n   * ctx: {user, nama, alias, now ('yyyy-MM-dd HH:mm:ss'), ref (siapkanRef), cfg, izin[], idKontrak()}\n   * Hasil: {bundle, log[], riwayat[], alias[]} — bundle baru (salinan), daftar log, baris riwayat & alias baru.\n   */\n  function jalankan(op, bundleLama, data, ctx) {\n    data = data || {};\n    var b = bundleLama ? salin(bundleLama) : { k: null, bast: [], order: [], kend: [], alias: [] };\n    ['bast', 'order', 'kend', 'alias'].forEach(function (x) { b[x] = b[x] || []; });\n    var out = { bundle: b, log: [], riwayat: [], alias: [] }, k = b.k;\n    var lg = function (aksi, entitas, id, field, lama, baru, cat) {\n      out.log.push({ aksi: aksi, entitas: entitas, id: id, field: field || '', lama: s(lama), baru: s(baru), catatan: [cat || '', catatBantu(b, ctx)].filter(Boolean).join(' · ') });\n    };\n    if (op !== 'kontrak.buat') { wajib(k, 'Kontrak tidak ditemukan.', 'TIDAK_ADA'); wajib(!bool(k.Arsip) || op === 'kontrak.unarsip', 'Kontrak ini diarsipkan. Kembalikan dari arsip dulu untuk mengubahnya.', 'DIARSIPKAN'); }\n\n    if (op === 'kontrak.buat') {\n      cekIzin(ctx, 'kontrak.daftar');\n      var f = rapikanKontrak(data.f || {});\n      wajib('NoKontrak' in f, 'No. kontrak wajib diisi.'); wajib('JudulKontrak' in f, 'Judul kontrak wajib diisi.');\n      if (!punya(ctx, 'pic.atur')) f.PIC = t(ctx.alias);\n      if (!f.JenisDok) f.JenisDok = tebakJenisDok(f.NoKontrak);\n      var kid = data.KontrakID || ctx.idKontrak();\n      k = b.k = { KontrakID: kid, NoKontrak: f.NoKontrak, NoKontrakNorm: normKey(f.NoKontrak), JenisDok: s(f.JenisDok), TahunProject: s(f.TahunProject), Populasi: s(f.Populasi),\n        NamaPelanggan: s(f.NamaPelanggan), EndCustomer: s(f.EndCustomer), JudulKontrak: f.JudulKontrak, Segment: s(f.Segment), NilaiKontrak: s(f.NilaiKontrak), JumlahLokasi: s(f.JumlahLokasi),\n        PIC: s(f.PIC), UIC: s(f.UIC), UpdateDetil: s(f.UpdateDetil), SOBelum: s(f.SOBelum), InfoSumber: t(data.infoSumber), JenisCustomer: '', TahapKontrak: '', StatusKontrak: '', SisaLokasi: '', KendalaUmum: '', KendalaDetil: '', TglStatusBerubah: ctx.now,\n        PerluVerifikasi: 'FALSE',   // F4a.2: tanpa verifikasi (import & Antrian dianggap sudah benar)\n        Arsip: 'FALSE', AlasanArsip: '', SumberAwal: t(data.sumber) || 'MANUAL', TglClose: '',\n        CreatedAt: ctx.now, CreatedBy: ctx.user, UpdatedAt: ctx.now, UpdatedBy: ctx.user, Version: '0' };\n      var seen = {};\n      (data.orders || []).filter(function (o) { return t(o.NoOrder); }).forEach(function (o, i) {\n        var r = barisOrder(kid, i + 1, o, ctx); wajib(!seen[r.NoOrderNorm], 'Ada nomor SO/MI yang dobel: ' + r.NoOrder + '.'); seen[r.NoOrderNorm] = 1; b.order.push(r);\n      });\n      lg('BUAT_KONTRAK', 'Kontrak', kid, '', '', f.NoKontrak, (data.catatan || 'input manual') + (f.PIC ? '; PIC ' + f.PIC : ''));\n      if (data.buatBast !== false) {\n        var nb = bastBaru(b, ctx, { DokTagih: data.dokTagih, KodeTahap: data.tahapAwal, TglTahapMulai: data.tglTahap, Keterangan: data.ketBast,\n          CakupanOrder: b.order.map(function (o) { return o.NoOrder; }).join(', ') });\n        b.bast.push(nb); out.riwayat.push(riwayat(nb, nb.KodeTahap, ctx, 'BAST dibuat'));\n        lg('BUAT_BAST', 'BAST', nb.BASTID, 'DokTagih', '', nb.DokTagih, 'dibuat bersama kontrak');\n        (data.kendala ? [].concat(data.kendala).slice(0, 1) : []).forEach(function (kd0, i) {\n          var kj = ctx.ref.KD[kd0.Jenis], kid2 = nb.BASTID + '-K' + (i + 1);\n          wajib(kj && kj.Aktif, 'Jenis kendala tidak dikenal.');\n          if (kj.WajibKeterangan) wajib(t(kd0.Keterangan), 'Keterangan kendala wajib diisi.');\n          b.kend.push({ KendalaID: kid2, BASTID: nb.BASTID, KontrakID: kid, Jenis: kj.Kode, Keterangan: t(kd0.Keterangan), Status: 'AKTIF',\n                        Mulai: data.tglTahap || ctx.now, DibuatOleh: ctx.user, Selesai: '', DiselesaikanOleh: '', CatatanSelesai: '', Version: '1' });\n          lg('BUKA_KENDALA', 'Kendala', kid2, 'Jenis', '', kj.Kode, t(kd0.Keterangan));\n        });\n      }\n    } else if (op === 'kontrak.ubah') {\n      cekIzin(ctx, 'kontrak.update');\n      var p = rapikanKontrak(data.f || {});\n      if ('PIC' in p && p.PIC !== s(k.PIC)) cekIzin(ctx, 'pic.atur');\n      var ubah = Object.keys(p).filter(function (c) { return s(p[c]) !== s(k[c]); });\n      if ('NoKontrak' in p && normKey(p.NoKontrak) !== s(k.NoKontrakNorm) && ubah.indexOf('NoKontrak') >= 0) {\n        var lama = k.NoKontrak;\n        if (!(b.alias || []).some(function (a) { return a.AliasNorm === normKey(lama); })) {\n          var al = { AliasNorm: normKey(lama), NoAsli: lama, KontrakID: k.KontrakID, Sumber: 'KOREKSI', Catatan: t(data.alasan), CreatedAt: ctx.now, CreatedBy: ctx.user };\n          b.alias.push(al); out.alias.push(al);\n        }\n        k.NoKontrakNorm = normKey(p.NoKontrak);\n      }\n      ubah.forEach(function (c) { lg(c === 'PIC' ? 'ATUR_PIC' : c === 'UIC' ? 'ATUR_UIC' : c === 'UpdateDetil' ? 'UPDATE_DETIL' : 'UBAH_KONTRAK', 'Kontrak', k.KontrakID, LABEL[c] || c, k[c], p[c], c === 'NoKontrak' ? 'nomor lama disimpan sebagai alias' : ''); k[c] = p[c]; });\n      if (!ubah.length) out.kosong = true;\n    } else if (op === 'kontrak.pic') {\n      cekIzin(ctx, 'pic.atur');\n      var pic = t(data.PIC);\n      if (pic === s(k.PIC)) out.kosong = true; else { lg('ATUR_PIC', 'Kontrak', k.KontrakID, 'PIC', k.PIC, pic, data.massal ? 'atur PIC massal' : ''); k.PIC = pic; }\n    } else if (op === 'kontrak.arsip') {\n      cekIzin(ctx, 'kontrak.arsip');\n      // F4b.2: alasan Selesai / Dobel / Batal (+ catatan; wajib untuk Dobel/Batal). Pemanggil lama: hanya teks alasan.\n      var ja = t(data.jenis).toUpperCase(), cat = t(data.catatan);\n      if (!ja) { wajib(t(data.alasan), 'Alasan wajib diisi.'); ja = s(k.StatusKontrak) === 'CLOSE' ? 'SELESAI' : 'BATAL'; cat = t(data.alasan); }\n      wajib(LABEL_ARSIP[ja] && ja !== 'KENDALA', 'Alasan arsip harus Selesai, Dobel, atau Batal.');\n      if (ja !== 'SELESAI') wajib(cat, 'Catatan wajib diisi untuk alasan ' + LABEL_ARSIP[ja] + '.');\n      wajib(!bool(k.Arsip), 'Kontrak ini sudah diarsipkan.');\n      k.Arsip = 'TRUE'; k.JenisArsip = ja; k.AlasanArsip = LABEL_ARSIP[ja] + (cat ? ' — ' + cat : ''); lg('ARSIP_KONTRAK', 'Kontrak', k.KontrakID, 'Arsip', 'tidak', 'ya', k.AlasanArsip);\n    } else if (op === 'kontrak.unarsip') {\n      // diarsipkan karena kendala (mis. Kontrak Perpanjangan): PIC boleh membuka lagi → kendala selesai, UIC SO-FF, Update detil kosong\n      var olehKendala = s(k.JenisArsip) === 'KENDALA';\n      cekIzin(ctx, olehKendala ? 'kontrak.update' : 'kontrak.arsip');\n      if (olehKendala) {\n        kendalaAktif(b).forEach(function (x) { var jx = ctx.ref.KD[x.Jenis]; if (!jx || !jx.Arsipkan) return; x.Status = 'SELESAI'; x.Selesai = ctx.now; x.DiselesaikanOleh = ctx.user; x.CatatanSelesai = 'kontrak dibuka lagi'; x.Version = s(num(x.Version) + 1);\n          lg('TUTUP_KENDALA', 'Kendala', x.KendalaID, 'Status', 'AKTIF', 'SELESAI', 'kontrak dibuka lagi'); });\n        if (s(k.StatusKontrak) !== 'CLOSE' && t(k.UIC) !== 'SO-FF') { lg('ATUR_UIC', 'Kontrak', k.KontrakID, 'UIC', k.UIC, 'SO-FF', 'otomatis: kontrak dibuka lagi'); k.UIC = 'SO-FF'; }\n        kosongkanDetil(k, ctx, lg);\n      }\n      k.Arsip = 'FALSE'; k.AlasanArsip = ''; k.JenisArsip = ''; lg('ARSIP_KONTRAK', 'Kontrak', k.KontrakID, 'Arsip', 'ya', 'tidak', olehKendala ? 'dibuka lagi (arsip karena kendala)' : 'dikembalikan dari arsip');\n    } else if (op === 'alias.tambah') {\n      // nomor dari sheet unit yang beda penulisan → dikenali sebagai kontrak ini (Antrian, §9)\n      cekIzin(ctx, 'kontrak.update');\n      var na = t(data.NoAsli), an = normKey(na);\n      wajib(na, 'Nomor lama wajib diisi.');\n      wajib(an !== s(k.NoKontrakNorm) && !(b.alias || []).some(function (a) { return a.AliasNorm === an; }), 'Nomor itu sudah dikenal sebagai kontrak ini.');\n      var al2 = { AliasNorm: an, NoAsli: na, KontrakID: k.KontrakID, Sumber: t(data.sumber) || 'ANTRIAN', Catatan: t(data.catatan), CreatedAt: ctx.now, CreatedBy: ctx.user };\n      b.alias.push(al2); out.alias.push(al2);\n      lg('TAMBAH_ALIAS', 'Kontrak', k.KontrakID, 'NoKontrak', '', na, t(data.catatan));\n    } else if (op === 'kontrak.verif') {\n      cekIzin(ctx, 'kontrak.update');\n      k.PerluVerifikasi = 'FALSE'; lg('VERIFIKASI', 'Kontrak', k.KontrakID, 'PerluVerifikasi', 'ya', 'tidak', '');\n    } else if (op === 'order.simpan') {\n      cekIzin(ctx, 'kontrak.update');\n      var o = data.o || {}, ada = o.OrderID ? cariBaris(b.order, 'OrderID', o.OrderID, 'SO/MI') : null;\n      var n = ada ? null : b.order.length + 1, r = barisOrder(k.KontrakID, n || 0, o, ctx);\n      var dobel = hidup(b.order).some(function (x) { return x.NoOrderNorm === r.NoOrderNorm && (!ada || x.OrderID !== ada.OrderID); });\n      wajib(!dobel, 'No. order ' + r.NoOrder + ' sudah ada di kontrak ini.');\n      if (ada) {\n        ['JenisOrder', 'NoOrder', 'NoOrderNorm', 'JenisLayanan', 'JenisPekerjaan', 'JumlahLokasi', 'Keterangan'].forEach(function (c) {\n          if (s(ada[c]) !== s(r[c])) { if (c !== 'NoOrderNorm') lg('UBAH_ORDER', 'OrderInternal', ada.OrderID, c, ada[c], r[c]); ada[c] = r[c]; } });\n        ada.UpdatedAt = ctx.now; ada.UpdatedBy = ctx.user; ada.Version = s(num(ada.Version) + 1);\n      } else { b.order.push(r); lg('TAMBAH_ORDER', 'OrderInternal', r.OrderID, 'NoOrder', '', r.NoOrder, r.JenisOrder); }\n    } else if (op === 'order.daftar') {\n      // SO/MI sebagai satu daftar teks \"SO 4100012345, MI 22-0451\" (F4a.2): yang hilang dihapus, yang baru ditambah\n      cekIzin(ctx, 'kontrak.update');\n      var mau = [], lihat = {};\n      pecahNomor(data.teks).forEach(function (x) {\n        // F4b.1: disimpan persis seperti diketik (\"123456\", \"MI.9800\"); pencocokan memakai nomornya saja\n        var m = x.match(/^(SO|MI)\\b[\\s:.\\-]*(.+)$/i), j = m ? m[1].toUpperCase() : 'SO', no = t(x), nn = kunciOrder(j, no);\n        wajib(t(m ? m[2] : x), 'Nomor SO/MI kosong.'); if (lihat[nn]) return; lihat[nn] = 1; mau.push({ JenisOrder: j, NoOrder: no, nn: nn });\n      });\n      var hid = hidup(b.order), adaUbahO = false;\n      hid.forEach(function (x) { if (!lihat[kunciOrder(x.JenisOrder, x.NoOrder)]) { x.Dihapus = 'TRUE'; x.UpdatedAt = ctx.now; x.UpdatedBy = ctx.user; x.Version = s(num(x.Version) + 1); lg('HAPUS_ORDER', 'OrderInternal', x.OrderID, 'NoOrder', x.NoOrder, '', ''); adaUbahO = true; } });\n      mau.forEach(function (o2) {\n        var lama2 = hid.filter(function (x) { return kunciOrder(x.JenisOrder, x.NoOrder) === o2.nn; })[0];\n        if (lama2) {\n          var ub = false;\n          if (lama2.JenisOrder !== o2.JenisOrder) { lg('UBAH_ORDER', 'OrderInternal', lama2.OrderID, 'JenisOrder', lama2.JenisOrder, o2.JenisOrder); lama2.JenisOrder = o2.JenisOrder; ub = true; }\n          if (s(lama2.NoOrder) !== o2.NoOrder) { lg('UBAH_ORDER', 'OrderInternal', lama2.OrderID, 'NoOrder', lama2.NoOrder, o2.NoOrder, 'ditulis seperti diketik'); lama2.NoOrder = o2.NoOrder; lama2.NoOrderNorm = normKey(o2.NoOrder); ub = true; }\n          if (ub) { lama2.UpdatedAt = ctx.now; lama2.Version = s(num(lama2.Version) + 1); adaUbahO = true; }\n          return;\n        }\n        var r2 = barisOrder(k.KontrakID, b.order.length + 1, o2, ctx); b.order.push(r2); lg('TAMBAH_ORDER', 'OrderInternal', r2.OrderID, 'NoOrder', '', r2.NoOrder, r2.JenisOrder); adaUbahO = true;\n      });\n      if (mau.length && bool(k.SOBelum)) { k.SOBelum = ''; lg('UBAH_KONTRAK', 'Kontrak', k.KontrakID, LABEL.SOBelum, 'ya', 'tidak', 'SO/MI sudah diisi'); adaUbahO = true; }\n      if (!adaUbahO) out.kosong = true;\n    } else if (op === 'kendala.pilih') {\n      // dropdown Kendala di detail (F4a.2): satu kendala aktif per kontrak. Jenis kosong = tidak ada kendala (yang aktif ditutup).\n      cekIzin(ctx, 'kontrak.update');\n      var jenis = t(data.Jenis), aktifK = kendalaAktif(b), jp = jenis ? ctx.ref.KD[jenis] : null;\n      if (jenis) wajib(jp && jp.Aktif, 'Jenis kendala tidak dikenal atau nonaktif.');\n      if (aktifK.length === 1 && aktifK[0].Jenis === jenis) { out.kosong = true; }\n      else {\n        // F4b.2: Update detil otomatis dari jenis kendala (mis. Kontrak Perpanjangan → \"Butuh BAPL/BAPLA\")\n        if (jp && t(jp.DetilOtomatis) && t(jp.DetilOtomatis) !== t(k.UpdateDetil)) { lg('UPDATE_DETIL', 'Kontrak', k.KontrakID, LABEL.UpdateDetil, k.UpdateDetil, jp.DetilOtomatis, 'otomatis: kendala ' + jp.Label); k.UpdateDetil = t(jp.DetilOtomatis); }\n        var ketP = t(data.Keterangan) || t(k.UpdateDetil);\n        if (jp && jp.WajibKeterangan) wajib(ketP, 'Kendala ' + jp.Label + ' wajib disertai keterangan. Isi Update detil dulu.');\n        aktifK.forEach(function (x) { x.Status = 'SELESAI'; x.Selesai = ctx.now; x.DiselesaikanOleh = ctx.user; x.CatatanSelesai = jp ? 'diganti kendala ' + jp.Label : 'tidak ada kendala'; x.Version = s(num(x.Version) + 1);\n          lg('TUTUP_KENDALA', 'Kendala', x.KendalaID, 'Status', 'AKTIF', 'SELESAI', x.CatatanSelesai); });\n        if (jp) {\n          var bo = bastOpen(b, ctx.ref).sort(function (x, y) { return num((ctx.ref.T[x.KodeTahap] || {}).Urutan, 999) - num((ctx.ref.T[y.KodeTahap] || {}).Urutan, 999); });\n          var bp = bo[0] || hidup(b.bast).slice(-1)[0];\n          wajib(bp, 'Kontrak ini belum punya BAST. Tambahkan BAST dulu.');\n          wajib(!bastClose(bp, ctx.ref), 'Kontrak sudah CLOSE. Untuk membuka lagi, pakai kendala pemicu reopen di kartu BAST.', 'SUDAH_CLOSE');\n          var nk2 = b.kend.filter(function (x) { return x.BASTID === bp.BASTID; }).length + 1;\n          var kp = { KendalaID: bp.BASTID + '-K' + nk2, BASTID: bp.BASTID, KontrakID: k.KontrakID, Jenis: jp.Kode, Keterangan: ketP, Status: 'AKTIF', Mulai: ctx.now,\n                     DibuatOleh: ctx.user, Selesai: '', DiselesaikanOleh: '', CatatanSelesai: '', Version: '1' };\n          b.kend.push(kp); lg('BUKA_KENDALA', 'Kendala', kp.KendalaID, 'Jenis', '', jp.Kode, ketP);\n        }\n        // F4b.2: UIC otomatis dari jenis kendala; tanpa kendala = FF; kendala ber-\"arsipkan\" → kontrak diarsipkan (bisa dibuka lagi)\n        var uicK = jp ? uicKendala(jp, k) : 'SO-FF';\n        if (!jp && !aktifK.length) uicK = '';\n        if (uicK && uicK !== t(k.UIC)) { lg('ATUR_UIC', 'Kontrak', k.KontrakID, 'UIC', k.UIC, uicK, jp ? 'otomatis: kendala ' + jp.Label : 'otomatis: tidak ada kendala'); k.UIC = uicK; }\n        if (jp && jp.UicOtomatis === 'COMM-SEG' && !t(k.Segment)) out.uicManual = true;\n        if (jp && jp.Arsipkan && !bool(k.Arsip)) { k.Arsip = 'TRUE'; k.JenisArsip = 'KENDALA'; k.AlasanArsip = jp.Label + (t(k.UpdateDetil) ? ' — ' + t(k.UpdateDetil) : ''); lg('ARSIP_KONTRAK', 'Kontrak', k.KontrakID, 'Arsip', 'tidak', 'ya', 'otomatis: kendala ' + jp.Label); }\n      }\n    } else if (op === 'order.hapus') {\n      cekIzin(ctx, 'kontrak.update');\n      var oh = cariBaris(b.order, 'OrderID', data.id, 'SO/MI');\n      oh.Dihapus = 'TRUE'; oh.UpdatedAt = ctx.now; oh.UpdatedBy = ctx.user; oh.Version = s(num(oh.Version) + 1);\n      lg('HAPUS_ORDER', 'OrderInternal', oh.OrderID, 'NoOrder', oh.NoOrder, '', '');\n    } else if (op === 'bast.tambah') {\n      cekIzin(ctx, 'kontrak.update');\n      var bb = bastBaru(b, ctx, data);\n      cekCakupan(b, bb, ctx);\n      b.bast.push(bb); out.riwayat.push(riwayat(bb, bb.KodeTahap, ctx, 'BAST dibuat'));\n      lg('BUAT_BAST', 'BAST', bb.BASTID, 'DokTagih', '', bb.DokTagih, bb.CakupanLokasi ? bb.CakupanLokasi + ' lokasi' : '');\n    } else if (op === 'bast.ubah') {\n      cekIzin(ctx, 'kontrak.update');\n      var bu = cariBaris(b.bast, 'BASTID', data.id, 'BAST'), baru = {};\n      ['DokTagih', 'CakupanOrder', 'CakupanLokasi', 'NoDokBAST', 'Keterangan', 'PenerimaAR'].forEach(function (c) { if (c in data) baru[c] = t(data[c]); });\n      if ('TglBastDone' in data) baru.TglBastDone = tglIsi(data.TglBastDone, 'Tanggal BAST Done');\n      if ('TglSertimAR' in data) baru.TglSertimAR = tglIsi(data.TglSertimAR, 'Tanggal serah terima AR');\n      if ('PenerimaAR' in baru) wajib(baru.PenerimaAR.length <= 80, 'Nama penerima AR maksimal 80 karakter.');\n      if ('DokTagih' in baru) wajib(baru.DokTagih === 'BAST' || baru.DokTagih === 'BAA' || (ctx.ref.dokTagih || []).some(function (d) { return d.Kode === baru.DokTagih; }), 'Dokumen tagih tidak dikenal.');\n      if ('CakupanLokasi' in baru && baru.CakupanLokasi !== '') wajib(/^\\d+$/.test(baru.CakupanLokasi), 'Cakupan lokasi harus angka.');\n      var uji = salin(bu); for (var c2 in baru) uji[c2] = baru[c2];\n      cekCakupan(b, uji, ctx, bu.BASTID);\n      var adaUbah = false;\n      Object.keys(baru).forEach(function (c) { if (s(bu[c]) !== baru[c]) { adaUbah = true; lg(c === 'DokTagih' ? 'UBAH_DOKTAGIH' : 'UBAH_BAST', 'BAST', bu.BASTID, LABEL[c] || c, bu[c], baru[c]); bu[c] = baru[c]; } });\n      if (adaUbah) { bu.UpdatedAt = ctx.now; bu.UpdatedBy = ctx.user; bu.Version = s(num(bu.Version) + 1); } else out.kosong = true;\n    } else if (op === 'bast.tahap') {\n      cekIzin(ctx, 'kontrak.update');\n      var bt = cariBaris(b.bast, 'BASTID', data.id, 'BAST'), ke = ctx.ref.T[data.ke], dari = ctx.ref.T[bt.KodeTahap];\n      wajib(ke && ke.Aktif, 'Tahap tujuan tidak dikenal atau nonaktif.');\n      wajib(!bastClose(bt, ctx.ref), 'BAST ini sudah close. Untuk membukanya lagi, buka kendala pemicu reopen (mis. Revisi Dokumen).', 'SUDAH_CLOSE');\n      if (bt.KodeTahap === ke.Kode) { out.kosong = true; }\n      else {\n        var mundur = dari && ke.Urutan < dari.Urutan;\n        if (mundur) wajib(t(data.ket), 'Mundur tahap wajib disertai keterangan.');\n        lg('UBAH_TAHAP', 'BAST', bt.BASTID, 'KodeTahap', bt.KodeTahap, ke.Kode, t(data.ket) + (mundur ? (t(data.ket) ? ' ' : '') + '(mundur)' : ''));\n        // F4b.1: tanggal BAST Done; serah terima AR (tanggal + nama penerima). Browser mewajibkan isian; bila kosong (impor/API) = hari ini.\n        if (ke.Kode === KODE_BAST_DONE) { var tgd = tglIsi(data.TglBastDone, 'Tanggal BAST Done') || s(ctx.now).slice(0, 10); if (tgd !== s(bt.TglBastDone)) lg('UBAH_BAST', 'BAST', bt.BASTID, LABEL.TglBastDone, bt.TglBastDone, tgd); bt.TglBastDone = tgd; }\n        if (ke.Penutup) {\n          var tgs = tglIsi(data.TglSertimAR, 'Tanggal serah terima AR') || s(ctx.now).slice(0, 10), pen = t(data.PenerimaAR);\n          wajib(pen.length <= 80, 'Nama penerima AR maksimal 80 karakter.');\n          lg('UBAH_BAST', 'BAST', bt.BASTID, LABEL.TglSertimAR, bt.TglSertimAR, tgs); bt.TglSertimAR = tgs;\n          if (pen !== s(bt.PenerimaAR)) lg('UBAH_BAST', 'BAST', bt.BASTID, LABEL.PenerimaAR, bt.PenerimaAR, pen); bt.PenerimaAR = pen;\n        }\n        bt.KodeTahap = ke.Kode; bt.TglTahapMulai = ctx.now; bt.Status = ke.Penutup ? 'CLOSE' : 'OPEN';\n        bt.UpdatedAt = ctx.now; bt.UpdatedBy = ctx.user; bt.Version = s(num(bt.Version) + 1);\n        out.riwayat.push(riwayat(bt, ke.Kode, ctx, data.ket));\n        kosongkanDetil(k, ctx, lg);\n      }\n    } else if (op === 'kendala.buka') {\n      cekIzin(ctx, 'kontrak.update');\n      var bk = cariBaris(b.bast, 'BASTID', data.bastId, 'BAST'), jk = ctx.ref.KD[data.Jenis], ket = t(data.Keterangan);\n      wajib(jk && jk.Aktif, 'Jenis kendala tidak dikenal atau nonaktif.');\n      var sudah = kendalaUtama(b);   // F4a.2: satu kendala aktif per kontrak (kendala prioritas)\n      wajib(!sudah, 'Masih ada kendala aktif (' + ((ctx.ref.KD[sudah && sudah.Jenis] || {}).Label || (sudah && sudah.Jenis)) + '). Selesaikan dulu, baru buka kendala berikutnya.', 'KENDALA_AKTIF');\n      if (jk.WajibKeterangan) wajib(ket, 'Keterangan kendala wajib diisi.');\n      if (bastClose(bk, ctx.ref)) {\n        wajib(jk.MemicuReopen, 'BAST ini sudah close. Hanya kendala pemicu reopen (mis. Revisi Dokumen, Return Customer) yang bisa dibuka.', 'SUDAH_CLOSE');\n        var tr = ctx.ref.T[t(data.tahapReopen) || s(ctx.cfg.TAHAP_REOPEN) || 'DRAFTING'];\n        wajib(tr && tr.Aktif && !tr.Penutup, 'Tahap reopen tidak dikenal, nonaktif, atau tahap penutup.');\n        bk.Siklus = s(num(bk.Siklus, 1) + 1); bk.KodeTahap = tr.Kode; bk.TglTahapMulai = ctx.now; bk.Status = 'OPEN';\n        bk.UpdatedAt = ctx.now; bk.UpdatedBy = ctx.user; bk.Version = s(num(bk.Version) + 1);\n        out.riwayat.push(riwayat(bk, tr.Kode, ctx, 'Reopen: ' + jk.Label + (ket ? ' — ' + ket : '')));\n        kosongkanDetil(k, ctx, lg);\n        lg('REOPEN', 'BAST', bk.BASTID, 'Siklus', num(bk.Siklus) - 1, bk.Siklus, jk.Label + ' → ' + tr.Label + (data.dariArsip ? '; dari arsip ' + data.dariArsip : ''));\n      }\n      var nk = b.kend.filter(function (x) { return x.BASTID === bk.BASTID; }).length + 1;\n      var kr = { KendalaID: bk.BASTID + '-K' + nk, BASTID: bk.BASTID, KontrakID: k.KontrakID, Jenis: jk.Kode, Keterangan: ket, Status: 'AKTIF', Mulai: ctx.now,\n                 DibuatOleh: ctx.user, Selesai: '', DiselesaikanOleh: '', CatatanSelesai: '', Version: '1' };\n      b.kend.push(kr); lg('BUKA_KENDALA', 'Kendala', kr.KendalaID, 'Jenis', '', jk.Kode, ket);\n    } else if (op === 'kendala.tutup') {\n      cekIzin(ctx, 'kontrak.update');\n      var kt = cariBaris(b.kend, 'KendalaID', data.id, 'Kendala');\n      wajib(kt.Status === 'AKTIF', 'Kendala ini sudah selesai.');\n      kt.Status = 'SELESAI'; kt.Selesai = ctx.now; kt.DiselesaikanOleh = ctx.user; kt.CatatanSelesai = t(data.catatan); kt.Version = s(num(kt.Version) + 1);\n      lg('TUTUP_KENDALA', 'Kendala', kt.KendalaID, 'Status', 'AKTIF', 'SELESAI', t(data.catatan));\n    } else {\n      throw galat('AKSI_TIDAK_DIKENAL', 'Operasi \"' + op + '\" tidak dikenal.');\n    }\n\n    var stLama = op === 'kontrak.buat' ? '' : s(bundleLama && bundleLama.k && bundleLama.k.StatusKontrak);\n    terapkanTurunan(b, ctx.ref, ctx.now);\n    // F4a.2: kontrak CLOSE → UIC AR; dibuka lagi (reopen) → kembali SO-FF\n    var stBaru = s(b.k.StatusKontrak);\n    if (stBaru === 'CLOSE' && stLama !== 'CLOSE' && t(b.k.UIC) !== 'AR') { lg('ATUR_UIC', 'Kontrak', b.k.KontrakID, 'UIC', b.k.UIC, 'AR', 'otomatis: kontrak CLOSE'); b.k.UIC = 'AR'; out.kosong = false; }\n    else if (stLama === 'CLOSE' && stBaru === 'OPEN' && t(b.k.UIC) === 'AR') { lg('ATUR_UIC', 'Kontrak', b.k.KontrakID, 'UIC', 'AR', 'SO-FF', 'otomatis: kontrak dibuka lagi'); b.k.UIC = 'SO-FF'; out.kosong = false; }\n    if (!out.kosong) { b.k.UpdatedAt = ctx.now; b.k.UpdatedBy = ctx.user; b.k.Version = s(num(b.k.Version) + 1); }\n    return out;\n  }\n  function cekCakupan(bundle, bastUji, ctx, gantiId) {\n    var lok = t(bundle.k.JumlahLokasi);\n    if (lok === '') return;\n    var lain = hidup(bundle.bast).filter(function (x) { return x.BASTID !== (gantiId || bastUji.BASTID); });\n    var jumlah = lain.reduce(function (a, x) { return a + num(x.CakupanLokasi, 0); }, 0) + num(bastUji.CakupanLokasi, 0);\n    wajib(jumlah <= num(lok), 'Total cakupan semua BAST (' + jumlah + ') melebihi jumlah lokasi kontrak (' + lok + ').');\n  }\n\n  /** Bandingkan dua bundle → baris yang ditambah/diubah per tab (dipakai server untuk menulis seminimal mungkin). */\n  var KUNCI_TAB = { Kontrak: 'KontrakID', BAST: 'BASTID', OrderInternal: 'OrderID', Kendala: 'KendalaID' };\n  var TAB_BUNDLE = { Kontrak: 'k', BAST: 'bast', OrderInternal: 'order', Kendala: 'kend' };\n  function beda(lama, baru) {\n    var out = { tambah: {}, ubah: {} };\n    Object.keys(TAB_BUNDLE).forEach(function (tab) {\n      var key = KUNCI_TAB[tab], a = lama ? lama[TAB_BUNDLE[tab]] : null, z = baru[TAB_BUNDLE[tab]];\n      if (tab === 'Kontrak') { a = a ? [a] : []; z = z ? [z] : []; }\n      var peta = {}; (a || []).forEach(function (r) { peta[r[key]] = JSON.stringify(r); });\n      (z || []).forEach(function (r) {\n        if (!(r[key] in peta)) (out.tambah[tab] = out.tambah[tab] || []).push(r);\n        else if (peta[r[key]] !== JSON.stringify(r)) (out.ubah[tab] = out.ubah[tab] || []).push(r);\n      });\n    });\n    return out;\n  }\n\n  // ------------------------------------------------------------------ upload Excel (§11.0)\n  var KOL_UPLOAD = { no: ['no kontrak', 'nomor kontrak', 'no wo/spk/kl'], judul: ['judul kontrak', 'judul'], jenis: ['jenis dok'], tahun: ['tahun project', 'tahun'],\n    pop: ['populasi', 'pop'], pel: ['customer', 'direct customer'], end: ['end customer', 'nama pelanggan', 'pelanggan'], seg: ['segment', 'seg'], nilai: ['nilai kontrak', 'nilai'],\n    lok: ['jumlah lokasi'], pic: ['pic'], doc: ['dok tagih bast-1', 'dok tagih'], tahap: ['tahap awal bast-1', 'tahap awal', 'tahap'], tgl: ['tgl masuk tahap', 'tanggal masuk tahap'],\n    kend: ['kendala'], ket: ['keterangan kendala'], cat: ['catatan'], so: ['no so', 'so'], mi: ['no mi', 'mi'] };\n  var KOL_SO = { no: ['no kontrak', 'nomor kontrak'], j: ['jenis'], ono: ['no order'], lay: ['jenis layanan'], pek: ['jenis pekerjaan'], lok: ['jumlah lokasi'], ket: ['keterangan'] };\n  function hNorm(h) { return s(h).toLowerCase().replace(/\\*/g, '').replace(/\\./g, '').replace(/[^a-z0-9\\/-]+/g, ' ').trim(); }\n  function petaKolom(header, def) {\n    var m = {}, hs = header.map(hNorm);\n    Object.keys(def).forEach(function (f) { var i = hs.findIndex(function (h) { return def[f].map(hNorm).indexOf(h) >= 0; }); if (i >= 0) m[f] = i; });\n    return m;\n  }\n  /** aoa (baris pertama = header) → objek per baris dengan nomor baris Excel. */\n  function barisDariAoa(aoa, def) {\n    var m = petaKolom(aoa[0] || [], def);\n    if (m.no === undefined) return null;\n    var out = [];\n    for (var i = 1; i < aoa.length; i++) {\n      var row = aoa[i] || [], o = { baris: i + 1 }, isi = false;\n      Object.keys(m).forEach(function (f) { var v = row[m[f]]; o[f] = v === undefined || v === null ? '' : v; if (s(v).trim() !== '') isi = true; });\n      if (isi) out.push(o);\n    }\n    return out;\n  }\n  function cariRef(list, v) { v = t(v).toLowerCase(); return (list || []).filter(function (x) { return x.Aktif && (x.Kode.toLowerCase() === v || x.Label.toLowerCase() === v); })[0] || null; }\n\n  /**\n   * Periksa baris upload. ctx: {ref, cfg, cariNomor(normKey) → {KontrakID, NoKontrak, viaAlias, lokasi} | null, pic[] (alias PIC aktif),\n   *   bolehPic, alias (PIC user), hariIni ('yyyy-MM-dd')}\n   */\n  /** \"SO-1, SO-2; SO-3\" → ['SO-1','SO-2','SO-3'] (koma, titik koma, atau baris baru). */\n  function pecahNomor(v) { return s(v).split(/[,;\\n]+/).map(t).filter(Boolean); }\n  function periksaUpload(rows, ctx) {\n    var seen = {}, seenOrder = {};\n    return rows.map(function (r) {\n      var o = { baris: r.baris, err: [], warn: [], info: [], st: 'baru' }, v = function (f) { return t(r[f]); };\n      o.no = v('no'); o.judul = v('judul');\n      if (!o.no) { o.err.push('No. kontrak kosong'); o.st = 'error'; return o; }\n      var nk = normKey(o.no);\n      if (seen[nk]) o.err.push('Nomor sama dengan baris ' + seen[nk] + ' di file ini'); else seen[nk] = r.baris;\n      var ada = ctx.cariNomor(nk);\n      o.ada = ada || null;\n      if (ada && ada.lokasi && ada.lokasi !== 'AKTIF') o.info.push('Kontrak ini sudah CLOSE dan tersimpan di arsip ' + ada.lokasi.replace('ARSIP_', '') + '; tidak diubah lewat upload');\n      if (!ada && !o.judul) o.err.push('Judul kontrak wajib diisi');\n      o.jenis = v('jenis');\n      if (o.jenis) { var jd = cariRef(ctx.ref.jenisDok, o.jenis); if (!jd) { o.warn.push('Jenis dok \"' + o.jenis + '\" tidak dikenal, ditebak dari nomor'); o.jenis = ''; } else o.jenis = jd.Kode; }\n      if (!o.jenis && !ada) { o.jenis = tebakJenisDok(o.no); if (o.jenis) o.info.push('Jenis dok ditebak: ' + o.jenis); else o.warn.push('Jenis dok tidak bisa ditebak, dikosongkan'); }\n      o.tahun = v('tahun'); if (/^\\d{4}\\.0+$/.test(o.tahun)) o.tahun = o.tahun.slice(0, 4);\n      if (o.tahun && !/^(19|20)\\d\\d$/.test(o.tahun)) { o.warn.push('Tahun \"' + o.tahun + '\" tidak valid, dikosongkan'); o.tahun = ''; }\n      ['pop:populasi:Populasi', 'seg:segment:Segment'].forEach(function (x) {\n        var p = x.split(':'), val = v(p[0]);\n        if (!val) { o[p[0]] = ''; return; }\n        var rf = cariRef(ctx.ref[p[1]], val);\n        if (!rf) { o.warn.push(p[2] + ' \"' + val + '\" belum ada di Referensi, dikosongkan'); o[p[0]] = ''; } else o[p[0]] = rf.Kode;\n      });\n      o.pel = v('pel'); o.end = v('end');\n      var n = bacaRupiah(r.nilai); if (n.e) o.err.push('Nilai kontrak \"' + v('nilai') + '\" bukan angka'); else o.nilai = n.v;\n      o.lok = v('lok'); if (/^\\d+\\.0+$/.test(o.lok)) o.lok = o.lok.split('.')[0];\n      if (o.lok !== '' && !(/^\\d+$/.test(o.lok) && +o.lok >= 1)) o.err.push('Jumlah lokasi \"' + o.lok + '\" harus bilangan bulat ≥ 1');\n      o.pic = v('pic');\n      if (!ctx.bolehPic) { if (o.pic && o.pic !== ctx.alias) o.warn.push('Kolom PIC diabaikan (butuh izin pic.atur); PIC sementara = Anda'); o.pic = ada ? '' : t(ctx.alias); }\n      else if (o.pic) { var pc = (ctx.pic || []).filter(function (x) { return x.toLowerCase() === o.pic.toLowerCase(); })[0]; if (!pc) { o.warn.push('PIC \"' + o.pic + '\" tidak ada di Users → kontrak tanpa PIC'); o.pic = ''; } else o.pic = pc; }\n      o.doc = v('doc').toUpperCase();\n      if (o.doc && !cariRef(ctx.ref.dokTagih, o.doc) && o.doc !== 'BAST' && o.doc !== 'BAA') o.err.push('Dok tagih \"' + v('doc') + '\" tidak dikenal (BAST atau BAA)');\n      var tv = v('tahap'), tp = tv ? ctx.ref.tahap.filter(function (x) { return x.Aktif && (x.Label.toLowerCase() === tv.toLowerCase() || x.Kode.toLowerCase() === tv.toLowerCase()); })[0] : ctx.ref.T[tahapPertama(ctx.ref)];\n      if (!tp) o.err.push('Tahap \"' + tv + '\" tidak ada. Pilihan: ' + ctx.ref.tahap.filter(function (x) { return x.Aktif; }).map(function (x) { return x.Label; }).join(', ')); else o.tahap = tp.Kode;\n      var tg = bacaTanggal(r.tgl);\n      if (tg.e) o.err.push('Tgl masuk tahap \"' + v('tgl') + '\" tidak terbaca');\n      else if (tg.v && ctx.hariIni && tg.v > ctx.hariIni) o.err.push('Tgl masuk tahap tidak boleh di masa depan');\n      else o.tgl = tg.v;\n      var kv = v('kend'); o.ket = v('ket');\n      if (kv) {\n        var kj = ctx.ref.kendala.filter(function (x) { return x.Aktif && (x.Label.toLowerCase() === kv.toLowerCase() || x.Kode.toLowerCase() === kv.toLowerCase()); })[0];\n        if (!kj) o.err.push('Kendala \"' + kv + '\" tidak ada. Pilihan: ' + ctx.ref.kendala.filter(function (x) { return x.Aktif; }).map(function (x) { return x.Label; }).join(', '));\n        else { o.kend = kj.Kode; if (kj.WajibKeterangan && !o.ket) o.err.push('Keterangan kendala wajib diisi bila Kendala diisi'); }\n      }\n      o.cat = v('cat');\n      // SO/MI ditulis di tab Kontrak, banyak nomor dipisah koma (C18)\n      o.orders = [];\n      [['so', 'SO'], ['mi', 'MI']].forEach(function (x) {\n        var dalam = {};\n        pecahNomor(r[x[0]]).forEach(function (no) {\n          var on = normKey(no);\n          if (dalam[on]) return; dalam[on] = 1;\n          if (seenOrder[on] && seenOrder[on] !== r.baris) o.err.push('No. ' + x[1] + ' ' + no + ' juga ada di baris ' + seenOrder[on]); else seenOrder[on] = r.baris;\n          o.orders.push({ JenisOrder: x[1], NoOrder: no });\n        });\n      });\n      if (!ada) {\n        o.jc = jenisCustomer(o.pel, o.end);\n        if (!o.pel) o.warn.push('Customer kosong → jenis customer BELUM TERDEFINISI (masuk \"Data belum lengkap\")');\n        if (!o.end) o.warn.push('End customer kosong → jenis customer BELUM TERDEFINISI');\n        o.docFinal = o.doc || dokDefault(o.jc, ctx.cfg);\n      }\n      o.st = o.err.length ? 'error' : ada ? 'ada' : o.warn.length ? 'peringatan' : 'baru';\n      return o;\n    });\n  }\n  var LABEL_UP = { judul: 'JudulKontrak', jenis: 'JenisDok', tahun: 'TahunProject', pop: 'Populasi', pel: 'NamaPelanggan', end: 'EndCustomer', seg: 'Segment', nilai: 'NilaiKontrak', lok: 'JumlahLokasi', pic: 'PIC' };\n  /** Mode \"Perbarui\": kolom yang diisi dan berbeda saja. */\n  function perubahanUpload(o, k) {\n    if (!k) return [];\n    var ch = [];\n    Object.keys(LABEL_UP).forEach(function (f) { var v = o[f]; if (v === '' || v === undefined || v === null) return; var c = LABEL_UP[f]; if (s(v) !== s(k[c])) ch.push([c, s(k[c]), s(v)]); });\n    return ch;\n  }\n  function periksaSO(so, rows, cariNomor) {\n    var ok = {}, err = {}, seenO = {};\n    rows.forEach(function (o) { var nk = normKey(o.no); if (o.st !== 'error') ok[nk] = o; });\n    rows.forEach(function (o) { var nk = normKey(o.no); if (o.st === 'error' && o.no && !ok[nk] && !err[nk]) err[nk] = o.baris; });\n    return so.map(function (r) {\n      var x = { baris: r.baris, no: t(r.no), j: t(r.j).toUpperCase(), ono: t(r.ono), lay: t(r.lay), pek: t(r.pek), lok: t(r.lok).replace(/\\.0+$/, ''), ket: t(r.ket), err: [] }, nk = normKey(x.no);\n      if (!x.no) x.err.push('No. kontrak kosong');\n      else if (err[nk]) x.err.push('Kontraknya error di baris ' + err[nk] + ' tab Kontrak, ikut tidak disimpan');\n      else if (!ok[nk] && !cariNomor(nk)) x.err.push('No. kontrak tidak ada di tab Kontrak maupun di SKM');\n      if (x.j !== 'SO' && x.j !== 'MI') x.err.push('Jenis \"' + t(r.j) + '\" harus SO atau MI');\n      if (!x.ono) x.err.push('No. order kosong');\n      else { var on = normKey(x.ono); if (seenO[on]) x.err.push('No. order sama dengan baris ' + seenO[on]); else seenO[on] = x.baris; }\n      if (x.lok !== '' && !/^\\d+$/.test(x.lok)) x.err.push('Jumlah lokasi harus angka');\n      x.st = x.err.length ? 'error' : 'ok'; x.kontrak = ok[nk] || null;\n      return x;\n    });\n  }\n\n  // ------------------------------------------------------------------ import sheet FF format lama (§11.1, F3)\n  var KOL_IMPORT = [['no', 'No. kontrak', ['no wo/spk/kl', 'no kontrak', 'nomor kontrak', 'no wo spk kl']], ['judul', 'Judul kontrak', ['judul kontrak', 'judul']],\n    ['tahun', 'Tahun project', ['tahun project', 'tahun']], ['pop', 'Populasi', ['populasi', 'pop']], ['end', 'End customer', ['nama pelanggan', 'end customer', 'pelanggan']],\n    ['pel', 'Customer (direct)', ['customer', 'nama customer', 'direct customer']], ['seg', 'Segment', ['segment tsat', 'segment', 'seg']], ['nilai', 'Nilai kontrak', ['nilai kontrak', 'nilai']],\n    ['pic', 'PIC', ['pic']], ['status', 'Status awal', ['status awal', 'status']], ['ku', 'Kendala umum (lama)', ['kendala umum']], ['detil', 'Kendala detil', ['kendala detil', 'kendala detail']]];\n  /** Header file → { field: indeks kolom } (dikenali dari judul; -1 = tidak ada). */\n  function petaImport(header) {\n    var hs = (header || []).map(hNorm), m = {};\n    KOL_IMPORT.forEach(function (x) { var al = x[2].map(hNorm); m[x[0]] = hs.findIndex(function (h) { return al.indexOf(h) >= 0; }); });\n    return m;\n  }\n  /** Usulan arti nilai STATUS AWAL / KENDALA UMUM lama (tabel §11.1). tebak = di luar tabel, perlu dicek. */\n  function tebakNilaiLama(v, ref) {\n    var u = t(v).toUpperCase().replace(/\\s+/g, ' '), ada = function (k) { return ref && ref.T && ref.T[k] && ref.T[k].Aktif; };\n    var th = function (k, tebak) { return ada(k) ? { jenis: 'tahap', kode: k, tebak: !!tebak } : { jenis: 'lain' }; };\n    if (!u) return { jenis: 'abaikan' };\n    if (/PARSIAL/.test(u)) return { jenis: 'parsial' };\n    if (/REVISI/.test(u)) return ref && ref.KD && ref.KD.REV_DOKUMEN ? { jenis: 'kendala', kode: 'REV_DOKUMEN' } : { jenis: 'lain' };\n    if (/TAKEOUT|SERTIM/.test(u)) { var pt = penutup(ref || { tahap: [] }); return pt ? { jenis: 'tahap', kode: pt.Kode } : { jenis: 'lain' }; }\n    if (/BAST DONE/.test(u)) return th('BAST_DONE');\n    if (/ON REVIEW/.test(u)) return th('REVIEW_CUST');\n    if (/KOMPULIR/.test(u)) return th('KOMPULIR');\n    if (/SIRKULIR/.test(u)) return th('SIRKULIR', true);\n    if (/REVIEW/.test(u)) return th('REVIEW_CUST', true);\n    if (/DRAFT/.test(u)) return th('DRAFTING', true);\n    return { jenis: 'lain' };\n  }\n  /** Nilai unik STATUS AWAL & KENDALA UMUM + PIC + referensi baru, untuk layar pemetaan. */\n  function ringkasImport(rows, map, ref) {\n    var nilai = {}, pic = {}, refBaru = {};\n    var v = function (r, f) { return map[f] >= 0 ? t(r[map[f]]) : ''; };\n    rows.forEach(function (r) {\n      [v(r, 'status'), v(r, 'ku')].forEach(function (x) { if (!x) return; var k = x.toUpperCase().replace(/\\s+/g, ' '); nilai[k] = (nilai[k] || 0) + 1; });\n      var p = v(r, 'pic'); if (p) pic[p] = (pic[p] || 0) + 1;\n      [['pop', 'populasi', 'Populasi'], ['seg', 'segment', 'Segment']].forEach(function (x) { var val = v(r, x[0]); if (val && !cariRef(ref[x[1]], val)) refBaru[x[2] + ':' + val] = (refBaru[x[2] + ':' + val] || 0) + 1; });\n    });\n    return { nilai: nilai, pic: pic, refBaru: refBaru };\n  }\n  /**\n   * Periksa baris import. rows: [{baris, r:[sel...]}]. o: {map, nilai{NILAI: {jenis,kode}}, pic{nama: alias}, refBaru{'Populasi:X': true}, ref, cfg,\n   *   cariNomor(normKey)}. Hasil per baris: st baru | peringatan | ada | error.\n   */\n  function periksaImport(rows, o) {\n    var seen = {}, ref = o.ref, map = o.map || {};\n    return rows.map(function (row) {\n      var r = row.r || [], v = function (f) { return map[f] >= 0 ? t(r[map[f]]) : ''; };\n      var x = { baris: row.baris, err: [], warn: [], info: [], asal: [], kend: [], parsial: false, st: 'baru' };\n      x.no = v('no').replace(/\\.+$/, ''); x.judul = v('judul'); x.end = v('end'); x.pel = v('pel'); x.detil = v('detil');\n      if (!x.no) { x.err.push('No. kontrak kosong'); x.st = 'error'; return x; }\n      var nk = normKey(x.no);\n      if (seen[nk]) { x.err.push('Nomor sama dengan baris ' + seen[nk] + ' di file ini'); x.st = 'error'; return x; }\n      seen[nk] = row.baris;\n      var ada = o.cariNomor ? o.cariNomor(nk) : null;\n      if (ada) {\n        x.ada = ada; x.st = 'ada';\n        x.info.push('Sudah terdaftar sebagai ' + ada.KontrakID + (ada.viaAlias ? ' (lewat nomor lama)' : '') + (ada.lokasi && ada.lokasi !== 'AKTIF' ? ' di arsip ' + ada.lokasi.replace('ARSIP_', '') : '') + ' · dilewati');\n        return x;\n      }\n      if (!x.judul) { x.judul = x.end ? 'Kontrak ' + x.end : x.no; x.warn.push('Judul kosong → diisi \"' + x.judul + '\", lengkapi saat verifikasi'); }\n      x.jenis = tebakJenisDok(x.no);\n      x.tahun = v('tahun').replace(/\\.0+$/, '');\n      if (x.tahun && !/^(19|20)\\d\\d$/.test(x.tahun)) { x.warn.push('Tahun \"' + x.tahun + '\" tidak valid, dikosongkan'); x.tahun = ''; }\n      var n = bacaRupiah(map.nilai >= 0 ? r[map.nilai] : '');\n      if (n.e) { x.warn.push('Nilai \"' + v('nilai') + '\" tidak terbaca, dikosongkan'); x.nilai = ''; } else x.nilai = n.v;\n      [['pop', 'populasi', 'Populasi'], ['seg', 'segment', 'Segment']].forEach(function (q) {\n        var val = v(q[0]); x[q[0]] = '';\n        if (!val) return;\n        var rf = cariRef(ref[q[1]], val);\n        if (rf) x[q[0]] = rf.Kode;\n        else if ((o.refBaru || {})[q[2] + ':' + val]) { x[q[0]] = val; x.info.push(q[2] + ' baru \"' + val + '\" ditambahkan ke Referensi'); }\n        else x.warn.push(q[2] + ' \"' + val + '\" belum ada di Referensi, dikosongkan');\n      });\n      var p = v('pic'); x.pic = p ? t((o.pic || {})[p]) : '';\n      if (o.bolehPic === false) { if (p && x.pic !== t(o.alias)) x.warn.push('Kolom PIC diabaikan (butuh izin pic.atur); PIC = Anda'); x.pic = t(o.alias); }\n      else if (p && !x.pic) x.warn.push('PIC \"' + p + '\" tidak dipetakan → tanpa PIC');\n      var tahap = null;\n      [v('status'), v('ku')].forEach(function (val) {\n        if (!val) return;\n        var key = val.toUpperCase().replace(/\\s+/g, ' '), m = (o.nilai || {})[key] || tebakNilaiLama(key, ref);\n        if (m.jenis === 'tahap' && ref.T[m.kode]) { if (!tahap || ref.T[m.kode].Urutan > ref.T[tahap].Urutan) tahap = m.kode; x.asal.push(val + ' → tahap ' + ref.T[m.kode].Label); }\n        else if (m.jenis === 'kendala' && ref.KD[m.kode]) { x.kend.push({ Jenis: m.kode, Keterangan: x.detil || val }); x.asal.push(val + ' → kendala ' + ref.KD[m.kode].Label); }\n        else if (m.jenis === 'parsial') { x.parsial = true; x.asal.push(val + ' → ditandai BAST parsial'); }\n        else if (m.jenis === 'abaikan') x.asal.push(val + ' → diabaikan');\n        else { var kl = ref.KD.LAINNYA ? 'LAINNYA' : (ref.kendala.filter(function (k) { return k.Aktif; })[0] || {}).Kode; if (kl) { x.kend.push({ Jenis: kl, Keterangan: val }); x.asal.push(val + ' → kendala ' + ref.KD[kl].Label); } }\n      });\n      x.tahap = tahap || tahapPertama(ref);\n      var dk = {}; x.kend = x.kend.filter(function (k) { if (dk[k.Jenis]) return false; dk[k.Jenis] = 1; return true; });\n      if (ref.T[x.tahap] && ref.T[x.tahap].Penutup) {\n        x.info.push('Langsung CLOSE saat diimport · tanggal close = tanggal import');\n        if (x.kend.length) { x.warn.push('Kendala tidak dibuka karena kontrak langsung CLOSE: ' + x.kend.map(function (k) { return ref.KD[k.Jenis].Label; }).join(', ')); x.kend = []; }\n      }\n      x.ketBast = x.parsial ? 'BAST parsial (dari data lama): lengkapi cakupan lokasi & BAST berikutnya saat verifikasi' + (x.kend.length || !x.detil ? '' : ' · ' + x.detil) : (x.kend.length ? '' : x.detil);\n      x.jc = jenisCustomer(x.pel, x.end);\n      if (!x.pel) x.info.push('Customer kosong → jenis customer BELUM TERDEFINISI');\n      x.doc = dokDefault(x.jc, o.cfg);\n      x.st = x.err.length ? 'error' : x.warn.length ? 'peringatan' : 'baru';\n      return x;\n    });\n  }\n  /** Data operasi kontrak.buat untuk satu baris hasil periksaImport. */\n  function dataImport(x, file) {\n    return { f: { NoKontrak: x.no, JudulKontrak: x.judul, JenisDok: x.jenis, TahunProject: x.tahun, Populasi: x.pop, NamaPelanggan: x.pel, EndCustomer: x.end,\n                  Segment: x.seg, NilaiKontrak: x.nilai, PIC: x.pic },\n             orders: [], dokTagih: x.doc, tahapAwal: x.tahap, ketBast: x.ketBast, kendala: x.kend, verifikasi: true, sumber: 'IMPORT',\n             catatan: 'import data lama ' + file + ' baris ' + x.baris + (x.asal.length ? ' (' + x.asal.join('; ') + ')' : '') };\n  }\n\n  return {\n    KOL_IMPORT: KOL_IMPORT, petaImport: petaImport, tebakNilaiLama: tebakNilaiLama, ringkasImport: ringkasImport, periksaImport: periksaImport, dataImport: dataImport,\n    s: s, t: t, bool: bool, num: num, salin: salin, galat: galat, normKey: normKey, normCust: normCust, jenisCustomer: jenisCustomer, LABEL_JC: LABEL_JC,\n    dokDefault: dokDefault, siapkanRef: siapkanRef, tahapPertama: tahapPertama, penutup: penutup, bastClose: bastClose, hidup: hidup, cakupan: cakupan,\n    statusKontrak: statusKontrak, tahapKontrak: tahapKontrak, bastOpen: bastOpen, hariSejak: hariSejak, bucket: bucket, kendalaAktif: kendalaAktif,\n    evalPush: evalPush, updateSI: updateSI, jenisArsip: jenisArsip, arsipTulis: arsipTulis, uicKendala: uicKendala, LABEL_ARSIP: LABEL_ARSIP, tglTampil: tglTampil, tglIsi: tglIsi, teksOrder: teksOrder, KODE_BAST_DONE: KODE_BAST_DONE, LABEL_TANPA_BAST: LABEL_TANPA_BAST, kendalaUtama: kendalaUtama, FIELD_WAJIB_AWAL: FIELD_WAJIB_AWAL, celahAturan: celahAturan, turunan: turunan, terapkanTurunan: terapkanTurunan, KOL_TURUNAN: KOL_TURUNAN, fieldKurang: fieldKurang,\n    bacaRupiah: bacaRupiah, bacaTanggal: bacaTanggal, tebakJenisDok: tebakJenisDok, FIELD_KONTRAK: FIELD_KONTRAK, LABEL: LABEL,\n    jalankan: jalankan, beda: beda, KUNCI_TAB: KUNCI_TAB, TAB_BUNDLE: TAB_BUNDLE,\n    KOL_UPLOAD: KOL_UPLOAD, KOL_SO: KOL_SO, pecahNomor: pecahNomor, petaKolom: petaKolom, barisDariAoa: barisDariAoa, periksaUpload: periksaUpload, perubahanUpload: perubahanUpload, periksaSO: periksaSO\n  };\n})();\nif (typeof module !== 'undefined') module.exports = KD;\n/**\n * SKD: aturan sinkron ke sheet unit (§8), fungsi murni — dipakai server (Cek saja / Update) dan browser (wizard).\n */\nvar SKD = (function () {\n  function s(v) { return v === undefined || v === null ? '' : String(v); }\n  function t(v) { return s(v).trim(); }\n  /** Judul header dibandingkan tanpa peduli huruf besar/kecil, spasi, dan tanda baca (§8.3). */\n  var TIDAK_ADA = '__TIDAK_ADA__';   // terjemahan khusus: nilai SKM ini tidak tersedia di daftar sheet → tidak ditulis (F4a.1)\n  function normHeader(v) { return s(v).normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]+/g, ''); }\n  function normKey(x) { return s(x).normalize('NFKC').toUpperCase().replace(/[‐-―−]/g, '-').replace(/\\s+/g, '').replace(/\\.+$/, ''); }\n  function huruf(c) { var r = ''; while (c > 0) { var m = (c - 1) % 26; r = String.fromCharCode(65 + m) + r; c = Math.floor((c - 1) / 26); } return r; }\n\n  // field, arah, label, alias header bawaan\n  var FIELD = [\n    ['KUNCI', 'KUNCI', 'No. kontrak (kunci)', ['NO KONTRAK', 'NOMOR KONTRAK', 'NO KL', 'NO WO/SPK/KL', 'NOMOR KL', 'NO WO SPK KL', 'NO. KONTRAK']],\n    ['UIC', 'TULIS', 'UIC (unit penanggung jawab)', ['UIC', 'UIC FF']],\n    ['UPDATE_SI', 'TULIS', 'UPDATE SI (kendala atau tahap; update detil)', ['UPDATE SI', 'UPDATE SI FF', 'KENDALA UMUM', 'STATUS BAST FF', 'STATUS BAST']],\n    // field lama (sebelum F4a.2): tidak ditawarkan lagi di wizard; pemetaan lama diubah/dibuang saat setup()\n    ['KENDALA_UMUM', 'TULIS', 'Kendala Umum', [], 1],\n    ['KENDALA_DETIL', 'TULIS', 'Kendala Detil', [], 1],\n    ['TAHAP', 'TULIS', 'Tahap', [], 1],\n    ['TGL_UPDATE', 'TULIS', 'Tanggal update', [], 1],\n    ['PIC', 'TULIS', 'PIC', [], 1],\n    ['NO_BAST', 'TULIS', 'No. dokumen BAST/BAA', [], 1],\n    ['DOK_TAGIH', 'TULIS', 'Dokumen tagih (BAST/BAA)', [], 1],\n    ['PARSIAL', 'TULIS', 'Info parsial', [], 1],\n    ['PELANGGAN', 'BACA', 'Customer', ['NAMA CUSTOMER', 'CUSTOMER', 'NAMA PELANGGAN', 'PELANGGAN']],\n    ['END_CUSTOMER', 'BACA', 'End customer', ['END CUSTOMER', 'END USER']],\n    ['JUDUL', 'BACA', 'Judul', ['JUDUL', 'JUDUL KONTRAK', 'NAMA LAYANAN']],\n    ['NILAI', 'BACA', 'Nilai kontrak', ['NILAI KONTRAK', 'NILAI']],\n    ['TAHUN', 'BACA', 'Tahun', ['TAHUN', 'TAHUN PROJECT']],\n    ['POPULASI', 'BACA', 'Populasi', [], 1],\n    ['SEGMENT', 'BACA', 'Segment', [], 1],\n    ['NO_ORDER', 'BACA', 'No. SO/MI', ['NO SO', 'NO ORDER', 'SO', 'NO MI']],\n    ['JUMLAH_LOKASI', 'BACA', 'Jumlah lokasi', [], 1],\n    ['KET_UPDATE', 'BACA', 'Keterangan update terakhir', []]\n  ];\n  function infoField(f) {\n    if (f.indexOf('TGL_TAHAP:') === 0) return ['TULIS', 'Tanggal masuk tahap ' + f.slice(10), [], 1];\n    if (f.indexOf('INFO:') === 0) return ['BACA', 'Info · ' + f.slice(5), []];\n    var x = FIELD.filter(function (r) { return r[0] === f; })[0];\n    return x ? [x[1], x[2], x[3], x[4] || 0] : ['BACA', f, []];\n  }\n  /** Field yang sudah tidak dipakai sejak F4a.2 (dibuang dari pemetaan saat setup()). */\n  function fieldLama(f) { return !!infoField(f)[3]; }\n  function arahField(f) { return infoField(f)[0]; }\n\n  /** Usulan pemetaan dari satu baris header: { field: indeks kolom (1-based) }. */\n  function sarankan(header) {\n    var hs = (header || []).map(normHeader), out = {};\n    FIELD.forEach(function (f) {\n      if (f[4]) return;\n      var al = f[3].map(normHeader);\n      for (var i = 0; i < hs.length; i++) if (hs[i] && al.indexOf(hs[i]) >= 0) { out[f[0]] = i + 1; break; }\n    });\n    return out;\n  }\n  /** Baris header (1-based) di antara baris teratas: baris pertama yang memuat judul kunci tepat sekali. */\n  function cariBarisHeader(rows, judulKunci, aliasKunci) {\n    var cari = [normHeader(judulKunci)].concat((aliasKunci || []).map(normHeader)).filter(Boolean);\n    for (var r = 0; r < (rows || []).length; r++) {\n      var n = (rows[r] || []).filter(function (v) { return cari.indexOf(normHeader(v)) >= 0; }).length;\n      if (n === 1) return r + 1;\n    }\n    return 0;\n  }\n  /**\n   * Posisi setiap kolom terpetakan di baris header, berdasarkan JUDUL (bukan huruf).\n   * kolom: [{Field, Arah, JudulHeader, AliasHeader}]. Hasil: {pos: {field: c}, err: [], warn: []}\n   * KUNCI/TULIS yang hilang atau ganda → err (tab dilewati, tidak menebak). BACA yang hilang → warn.\n   */\n  function petakan(header, kolom) {\n    var hs = (header || []).map(normHeader), out = { pos: {}, err: [], warn: [] };\n    (kolom || []).forEach(function (k) {\n      var cari = [normHeader(k.JudulHeader)].concat(s(k.AliasHeader).split(',').map(normHeader)).filter(Boolean), cs = [];\n      hs.forEach(function (h, i) { if (h && cari.indexOf(h) >= 0) cs.push(i + 1); });\n      if (cs.length === 1) { out.pos[k.Field] = cs[0]; return; }\n      var pesan = cs.length ? 'Header \"' + k.JudulHeader + '\" ditemukan lebih dari sekali (kolom ' + cs.map(huruf).join(', ') + ')' : 'Header \"' + k.JudulHeader + '\" tidak ditemukan';\n      (k.Arah === 'BACA' ? out.warn : out.err).push(pesan + ' · ' + infoField(k.Field)[1]);\n    });\n    return out;\n  }\n  /** Aturan wizard §8.4: kunci wajib, minimal satu TULIS, satu header untuk satu field KUNCI/TULIS, TULIS ≠ kunci/BACA. */\n  function validasi(kolom) {\n    var e = [], k = kolom || [], by = {};\n    if (!k.some(function (x) { return x.Arah === 'KUNCI' && t(x.JudulHeader); })) e.push('Kolom kunci (no. kontrak) wajib dipilih.');\n    if (!k.some(function (x) { return x.Arah === 'TULIS' && t(x.JudulHeader); })) e.push('Pilih minimal satu kolom TULIS.');\n    k.forEach(function (x) { if (!t(x.JudulHeader)) return; var h = normHeader(x.JudulHeader); (by[h] = by[h] || []).push(x); });\n    Object.keys(by).forEach(function (h) {\n      var xs = by[h], tk = xs.filter(function (x) { return x.Arah !== 'BACA'; });\n      if (tk.length > 1) e.push('Header \"' + xs[0].JudulHeader + '\" dipakai oleh lebih dari satu field (' + tk.map(function (x) { return infoField(x.Field)[1]; }).join(', ') + '). Satu kolom hanya boleh untuk satu field.');\n      if (xs.some(function (x) { return x.Arah === 'TULIS'; }) && xs.some(function (x) { return x.Arah === 'BACA' || x.Arah === 'KUNCI'; }))\n        e.push('Header \"' + xs[0].JudulHeader + '\" dipakai untuk TULIS sekaligus kunci/BACA. Pilih kolom lain.');\n    });\n    var f = {}; k.forEach(function (x) { if (f[x.Field]) e.push('Field ' + infoField(x.Field)[1] + ' dipetakan dua kali.'); f[x.Field] = 1; });\n    return e;\n  }\n\n  // ---------------- tab bulanan (ModeTab TERBARU, §8.3)\n  var BULAN = { JAN: 1, JANUARI: 1, JANUARY: 1, FEB: 2, FEBRUARI: 2, FEBRUARY: 2, MAR: 3, MARET: 3, MARCH: 3, APR: 4, APRIL: 4, MEI: 5, MAY: 5, JUN: 6, JUNI: 6, JUNE: 6,\n    JUL: 7, JULI: 7, JULY: 7, AGU: 8, AGS: 8, AGT: 8, AGUSTUS: 8, AUG: 8, AUGUST: 8, SEP: 9, SEPT: 9, SEPTEMBER: 9, OKT: 10, OKTOBER: 10, OCT: 10, OCTOBER: 10,\n    NOV: 11, NOVEMBER: 11, DES: 12, DESEMBER: 12, DEC: 12, DECEMBER: 12 };\n  /** Pola nama tab: MMM/MMMM (nama bulan), MM (angka), YYYY, YY. Contoh \"MMM YYYY\" → NOV 2026. */\n  function polaRegex(pola) {\n    var p = s(pola).trim(), re = '', urut = [], i = 0;\n    while (i < p.length) {\n      if (/^MMMM?/i.test(p.slice(i)) && p.slice(i, i + 3).toUpperCase() === 'MMM') { var len = p.slice(i, i + 4).toUpperCase() === 'MMMM' ? 4 : 3; re += '([A-Za-z]{3,9})'; urut.push('bln'); i += len; }\n      else if (p.slice(i, i + 2).toUpperCase() === 'MM') { re += '(\\\\d{1,2})'; urut.push('bln#'); i += 2; }\n      else if (p.slice(i, i + 4).toUpperCase() === 'YYYY') { re += '(\\\\d{4})'; urut.push('thn'); i += 4; }\n      else if (p.slice(i, i + 2).toUpperCase() === 'YY') { re += '(\\\\d{2})'; urut.push('thn2'); i += 2; }\n      else if (/\\s/.test(p[i])) { re += '\\\\s*'; i++; }\n      else { re += p[i].replace(/[.*+?^${}()|[\\]\\\\\\/-]/g, '\\\\$&'); i++; }\n    }\n    return { re: new RegExp('^\\\\s*' + re + '\\\\s*$', 'i'), urut: urut };\n  }\n  /** Tab yang cocok dengan pola, beserta tahun & bulannya. */\n  function tabCocok(tabs, pola) {\n    var p = polaRegex(pola), out = [];\n    (tabs || []).forEach(function (nama, idx) {\n      var m = s(nama).match(p.re); if (!m) return;\n      var y = 0, b = 0, ok = true;\n      p.urut.forEach(function (u, i) {\n        var v = m[i + 1];\n        if (u === 'bln') { b = BULAN[v.toUpperCase()] || 0; if (!b) ok = false; }\n        else if (u === 'bln#') { b = +v; if (b < 1 || b > 12) ok = false; }\n        else if (u === 'thn') y = +v; else if (u === 'thn2') y = 2000 + (+v);\n      });\n      if (ok) out.push({ nama: nama, y: y, m: b, idx: idx });\n    });\n    return out;\n  }\n  /** Tab yang dipakai: FIXED → nama tab; TERBARU → bulan terbaru dari nama (atau tab cocok paling kanan). */\n  function pilihTab(tabs, target) {\n    if (target.ModeTab !== 'TERBARU') return (tabs || []).indexOf(target.TabNama) >= 0 ? target.TabNama : '';\n    var c = tabCocok(tabs, target.TabNama);\n    if (!c.length) return '';\n    if (target.CaraTerbaru === 'POSISI_TERAKHIR') return c[c.length - 1].nama;\n    c.sort(function (a, b) { return (a.y * 13 + a.m) - (b.y * 13 + b.m) || a.idx - b.idx; });\n    return c[c.length - 1].nama;\n  }\n\n  // ---------------- nilai yang ditulis\n  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];\n  /** 'yyyy-MM-dd…' → teks sesuai format (dd/MM/yyyy, dd-MMM-yyyy, yyyy-MM-dd). */\n  function fmtTanggal(tgl, fmt) {\n    var m = s(tgl).match(/^(\\d{4})-(\\d{2})-(\\d{2})/); if (!m) return '';\n    var f = s(fmt) || 'dd/MM/yyyy';\n    return f.replace('yyyy', m[1]).replace('MMM', BLN[+m[2] - 1]).replace('MM', m[2]).replace('dd', m[3]);\n  }\n  function hidup(r) { return (r || []).filter(function (x) { return s(x.Dihapus).toUpperCase() !== 'TRUE'; }); }\n  /** Nilai satu field TULIS untuk satu kontrak (sama untuk semua target, §8.4). null = jangan tulis (alarm). */\n  function nilaiField(b, field, ref, o) {\n    o = o || {};\n    var k = b.k, bast = hidup(b.bast).slice().sort(function (x, y) { return Number(x.Urutan) - Number(y.Urutan); });\n    if (field === 'UPDATE_SI') return k.KendalaUmum ? s(k.KendalaUmum) + (t(k.KendalaDetil) ? '; ' + t(k.KendalaDetil) : '') : null;   // F4a.2: \"Kendala/Tahap; Update detil\"\n    if (field === 'KENDALA_UMUM') return k.KendalaUmum ? s(k.KendalaUmum) : null;\n    if (field === 'KENDALA_DETIL') return s(k.KendalaDetil);\n    if (field === 'TAHAP') { var tt = ref && ref.T && ref.T[k.TahapKontrak]; return tt ? tt.Label : s(k.TahapKontrak); }\n    if (field === 'PIC') return s(k.PIC);\n    if (field === 'UIC') return s(k.UIC);\n    if (field === 'DOK_TAGIH') return bast.length ? s(bast[bast.length - 1].DokTagih) : '';\n    if (field === 'NO_BAST') return bast.map(function (x) { return t(x.NoDokBAST); }).filter(Boolean).join(', ');\n    if (field === 'PARSIAL') {\n      var lok = Number(k.JumlahLokasi) || 0;\n      if (bast.length < 2 && !lok) return '';\n      var cl = bast.filter(function (x) { return ref && ref.T && ref.T[x.KodeTahap] && ref.T[x.KodeTahap].Penutup; });\n      var cak = cl.reduce(function (a, x) { return a + (Number(x.CakupanLokasi) || (bast.length === 1 ? lok : 0)); }, 0);\n      return cl.length + '/' + bast.length + ' BAST' + (lok ? ' · ' + cak + '/' + lok + ' lokasi' : '');\n    }\n    if (field.indexOf('TGL_TAHAP:') === 0) {\n      var kode = field.slice(10), rw = (o.riwayat || []).filter(function (r) { return r.KontrakID === k.KontrakID && r.KodeTahap === kode; }).map(function (r) { return s(r.Masuk); }).sort();\n      return rw.length ? fmtTanggal(rw[rw.length - 1], o.fmtTgl) : '';\n    }\n    return '';\n  }\n  /** Sel kunci berisi lebih dari satu nomor kontrak? (pisah baris baru, koma, titik koma, atau \" / \"). */\n  function multiNomor(raw) {\n    var p = s(raw).split(/\\n|;|,|\\s+\\/\\s+/).map(t).filter(function (x) { return x.length >= 5 && /\\d/.test(x); });\n    return p.length > 1;\n  }\n\n  /**\n   * Rencana Cek saja / Update untuk satu tab (§8.1, §8.5).\n   * o: {baris: [{r, kunci, sel: {field: {v, formula}}}], tulis: [field...], cari(normKey) → {status: AKTIF|ARSIP|DIARSIPKAN, bundle?} | null,\n   *     jejak: {'normKey|field': nilai}, ref, riwayat, fmtTgl, hariIni ('yyyy-MM-dd'),\n   *     terjemah: {field: {nilaiSKM: nilaiSheet}} (F4a.1), luar: [{r, kunci, fv}] baris di luar filter}\n   * Hasil: {rows: [{r, raw, kid, st, sel: [{field, now, next, act, why}]}], tulis: [{r, field, v, kid, nk, now}], alarm: [...], n: {...}}\n   */\n  function rencana(o) {\n    var out = { rows: [], tulis: [], alarm: [], n: { baris: 0, cocok: 0, tulis: 0, sama: 0, selesai: 0, luar: 0, formula: 0, baru: 0, multi: 0, arsip: 0, verif: 0, terjemah: 0, tidakAda: 0, barisTidakAda: 0, diluarFilter: (o.luar || []).length } };\n    // kontrak yang masih punya baris milik FF di sheet ini (mis. periode tagih lain) tidak dianggap pindah unit\n    var diFF = {}; (o.baris || []).forEach(function (b) { var h0 = o.cari(normKey(b.kunci)); if (h0 && h0.bundle) diFF[h0.bundle.k.KontrakID] = 1; });\n    (o.luar || []).forEach(function (x) { var h = o.cari(normKey(x.kunci)); if (h && h.status === 'AKTIF' && s(h.bundle.k.StatusKontrak) !== 'CLOSE' && !h.arsip && !diFF[h.bundle.k.KontrakID]) out.alarm.push({ j: 'PINDAH_UIC', r: x.r, kid: h.bundle.k.KontrakID, txt: h.bundle.k.NoKontrak + ': di sheet ini tertulis \"' + t(x.fv) + '\" (bukan milik FF). Tidak diupdate SKM.' }); });\n    var fields = (o.tulis || []).filter(function (f) { return f !== 'TGL_UPDATE'; }), adaTgl = (o.tulis || []).indexOf('TGL_UPDATE') >= 0;\n    (o.baris || []).forEach(function (b) {\n      var raw = t(b.kunci); if (!raw) return;\n      out.n.baris++;\n      var row = { r: b.r, raw: raw, sel: [], st: '' };\n      if (multiNomor(raw)) { row.st = 'MULTI'; out.n.multi++; out.alarm.push({ j: 'MULTI_NOMOR', r: b.r, txt: 'Sel kunci berisi lebih dari satu nomor: \"' + raw + '\". Baris ini tidak ditulis.' }); out.rows.push(row); return; }\n      if (!/\\d/.test(raw)) { row.st = 'BUKAN'; out.rows.push(row); return; }\n      var nk = normKey(raw), hit = o.cari(nk);\n      if (!hit) { row.st = 'BARU'; out.n.baru++; out.rows.push(row); return; }\n      row.kid = hit.kid || (hit.bundle && hit.bundle.k.KontrakID);\n      if (hit.status !== 'AKTIF') { row.st = hit.status; out.n.arsip++; out.rows.push(row); return; }\n      out.n.cocok++;\n      var k = hit.bundle.k, close = s(k.StatusKontrak) === 'CLOSE', arsip = !!hit.arsip, nkK = s(k.NoKontrakNorm) || nk;\n      if (s(k.PerluVerifikasi).toUpperCase() === 'TRUE') { row.st = 'VERIF'; out.n.verif++; out.rows.push(row); return; }   // data belum diverifikasi PIC: belum dikirim ke sheet unit\n      fields.forEach(function (f) {\n        var cur = (b.sel || {})[f] || {}, now = t(cur.v), asli = nilaiField(hit.bundle, f, o.ref, o), tj = (o.terjemah || {})[f], next = asli;\n        var tidakAda = !!(asli !== null && tj && tj[asli] === TIDAK_ADA);\n        if (asli !== null && tj && !tidakAda) next = Object.prototype.hasOwnProperty.call(tj, asli) && t(tj[asli]) ? t(tj[asli]) : undefined;\n        var jj = (o.jejak || {})[nkK + '|' + f], c = { field: f, now: now, next: next === undefined ? asli : next };\n        if (tj && asli !== null && asli !== next) c.asli = asli;\n        if (tidakAda) { c.act = 'TIDAK_ADA'; c.next = now; c.asli = asli; out.n.tidakAda++; }   // nilai SKM memang tidak ada di daftar sheet: sel dibiarkan, bukan alarm\n        else if (next === undefined) { c.act = 'TANPA_TERJEMAH'; out.n.terjemah++; out.alarm.push({ j: 'TANPA_TERJEMAH', r: b.r, kid: row.kid, txt: 'Nilai SKM \"' + asli + '\" belum punya terjemahan untuk ' + infoField(f)[1] + ' di sheet ini. Tidak ditulis; tambahkan di Pemetaan › Terjemahan nilai.' }); }\n        else if (next === null) { c.act = 'TANPA_ATURAN'; out.alarm.push({ j: 'TANPA_ATURAN', r: b.r, kid: row.kid, txt: k.NoKontrak + ': tidak ada aturan Nilai Push yang cocok; ' + infoField(f)[1] + ' tidak ditulis.' }); }\n        else if (cur.formula) { c.act = 'FORMULA'; out.n.formula++; out.alarm.push({ j: 'FORMULA', r: b.r, kid: row.kid, txt: 'Sel ' + infoField(f)[1] + ' baris ' + b.r + ' berisi rumus. Tidak ditimpa.' }); }\n        else if ((close || arsip) && jj !== undefined && jj === now && jj === next) c.act = arsip ? 'ARSIP_DITULIS' : 'SELESAI';\n        else if (jj !== undefined && now !== jj && next === jj) { c.act = 'LUAR'; out.n.luar++; out.alarm.push({ j: 'DIUBAH_LUAR', r: b.r, kid: row.kid, txt: infoField(f)[1] + ' ' + k.NoKontrak + ' diubah di luar SKM: \"' + jj + '\" → \"' + now + '\". Tidak ditimpa sampai status di SKM berubah.' }); }\n        else if (now === next) c.act = 'SAMA';\n        else { c.act = 'TULIS'; if (jj !== undefined && now !== jj) c.why = 'status di SKM berubah · update FF menang'; }\n        row.sel.push(c);\n      });\n      var adaTulis = row.sel.some(function (c) { return c.act === 'TULIS'; });\n      if (adaTgl) { var cur2 = (b.sel || {}).TGL_UPDATE || {}, nowT = t(cur2.v); row.sel.push({ field: 'TGL_UPDATE', now: nowT, next: adaTulis && !cur2.formula ? fmtTanggal(o.hariIni, o.fmtTgl) : nowT, act: adaTulis && !cur2.formula ? 'TULIS' : 'SAMA' }); }\n      row.sel.forEach(function (c) { if (c.act === 'TULIS') out.tulis.push({ r: b.r, field: c.field, v: c.next, now: c.now, kid: row.kid, nk: nkK, no: k.NoKontrak }); });\n      var acts = row.sel.map(function (c) { return c.act; });\n      row.st = acts.indexOf('TULIS') >= 0 ? 'TULIS' : acts.indexOf('TANPA_TERJEMAH') >= 0 ? 'TANPA_TERJEMAH' : acts.indexOf('LUAR') >= 0 ? 'LUAR' : acts.indexOf('FORMULA') >= 0 ? 'FORMULA' : acts.indexOf('TANPA_ATURAN') >= 0 ? 'TANPA_ATURAN' : acts.indexOf('TIDAK_ADA') >= 0 ? 'TIDAK_ADA' : acts.indexOf('SELESAI') >= 0 ? 'SELESAI' : acts.indexOf('ARSIP_DITULIS') >= 0 ? 'ARSIP_DITULIS' : 'SAMA';\n      if (row.st === 'SAMA') out.n.sama++; if (row.st === 'TIDAK_ADA') out.n.barisTidakAda++; if (row.st === 'SELESAI' || row.st === 'ARSIP_DITULIS') out.n.selesai++;\n      out.rows.push(row);\n    });\n    out.n.tulis = out.tulis.length;\n    return out;\n  }\n\n  return { TIDAK_ADA: TIDAK_ADA, fieldLama: fieldLama, normHeader: normHeader, normKey: normKey, huruf: huruf, FIELD: FIELD, infoField: infoField, arahField: arahField, sarankan: sarankan,\n           cariBarisHeader: cariBarisHeader, petakan: petakan, validasi: validasi, polaRegex: polaRegex, tabCocok: tabCocok, pilihTab: pilihTab,\n           fmtTanggal: fmtTanggal, nilaiField: nilaiField, multiNomor: multiNomor, rencana: rencana };\n})();\nif (typeof module !== 'undefined') module.exports = SKD;\n/* ================= Status Kontrak Manager · UI (F1 fondasi + F2 kontrak + F3 dashboard & import) ================= */\n'use strict';\n\nconst S = {\n  token: null, me: null, app: null, katalog: [], theme: 'system', page: 'beranda',\n  users: null, roles: null, uf: '', uq: '', logF: { user: '', aksi: '', hasil: '', bulan: '', q: '' }, roleDraft: null,\n  form: null, formOrig: null, formErr: '', permAnim: false, loginErr: null, gantiErr: '', pw1: '', pw2: '', pwLama: ''\n};\nconst store = {\n  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },\n  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* abaikan */ } }\n};\nS.token = store.get('skm-token');\nS.theme = store.get('skm-theme') || 'system';\n// menu samping ringkas (hanya ikon): disimpan per browser; bawaan ringkas bila layar < 1200px\nS.mini = store.get('skm-side-mini') === null ? window.innerWidth < 1200 : store.get('skm-side-mini') === '1';\nfunction applyTheme() { const r = document.documentElement; S.theme === 'system' ? r.removeAttribute('data-theme') : r.setAttribute('data-theme', S.theme); }\napplyTheme();\n\nconst can = p => !!(S.me && S.me.izin && S.me.izin.indexOf(p) >= 0);\nconst $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);\n\n/* ---------------- panggilan server ---------------- */\nfunction call(aksi, payload) {\n  return new Promise((resolve, reject) => {\n    if (!window.google || !google.script || !google.script.run) {\n      reject({ kode: 'TANPA_SERVER', pesan: 'Halaman ini harus dibuka lewat URL web app.' }); return;\n    }\n    google.script.run\n      .withSuccessHandler(r => {\n        if (r && r.ok) { resolve(r.data); return; }\n        r = r || { kode: 'ERROR', pesan: 'Tidak ada jawaban dari server.' };\n        if (r.kode === 'SESI_HABIS' && S.me) sesiHabis(r.pesan);\n        else if (r.kode === 'WAJIB_GANTI' && S.me) { S.me.wajibGanti = true; go('ganti'); }\n        reject(r);\n      })\n      .withFailureHandler(e => reject({ kode: 'JARINGAN', pesan: 'Tidak bisa menghubungi server: ' + (e && e.message || e) }))\n      .api(S.token, aksi, payload || {});\n  });\n}\n/** Tombol sibuk: label diganti \"Menyimpan…\" + putaran kecil, supaya jelas permintaan sedang diproses. */\nfunction busy(btn, on, teks) {\n  if (!btn) return;\n  if (on && !btn.classList.contains('busy')) { btn.dataset.lbl = btn.innerHTML; btn.innerHTML = `<span class=\"bspin\" aria-hidden=\"true\"></span>${teks || 'Menyimpan…'}`; }\n  if (!on && btn.classList.contains('busy') && btn.dataset.lbl !== undefined) btn.innerHTML = btn.dataset.lbl;\n  btn.classList.toggle('busy', on); btn.disabled = on;\n}\nfunction gagal(e) { if (e && e.kode !== 'SESI_HABIS' && e.kode !== 'WAJIB_GANTI') toast(e.pesan || String(e), true); }\nfunction sesiHabis(pesan) {\n  resetData();\n  S.me = null; S.token = null; store.set('skm-token', null); closeSheet(true); closeMenu();\n  document.getElementById('overlay-root').innerHTML = '';\n  S.loginErr = { msg: esc(pesan || 'Sesi Anda berakhir. Silakan masuk lagi.'), kind: 'info' };\n  go('login');\n}\n\nfunction keluar() {\n  if (D.antre.length && !confirm(D.antre.length + ' perubahan belum tersimpan akan hilang. Tetap keluar?')) return;\n  call('logout').catch(() => {}); resetData(); S.notif = null; S.notifSeq = -1; S.notifBuka = false; renderNotif(); S.su = {}; S.sr = null; S.me = null; S.token = null; store.set('skm-token', null); S.loginErr = null; go('login');\n}\nfunction resetData() {\n  clearTimeout(tarikT); closeDrawer(true); closeKForm();\n  Object.assign(D, { siap: false, memuat: null, seq: 0, base: {}, view: {}, antre: [], kirim: false, flash: {} });\n  S.sel = new Set(); S.riw = {}; S.lama = null; S.arsQ = ''; S.arsHasil = null; S.dash7 = null; S.scopeUser = null;\n}\n/** Setelah masuk: muat data aktif sekali dengan layar progres (bila boleh melihat kontrak). */\nfunction mulaiData() { if (S.me && !S.me.wajibGanti && can('kontrak.lihat') && !D.siap && !D.memuat) muatData(true).then(() => segarkanTampilan()).catch(e => { if (e.kode !== 'SESI_HABIS') toast(e.pesan || String(e), true); }); }\n\n/* ---------------- boot & navigasi ---------------- */\nasync function boot() {\n  try {\n    const b = await call('boot', { data: true });   // satu panggilan: status + profil (bila token masih sah) + katalog + data aktif\n    S.app = b.app; S.katalog = b.katalog;\n    if (!b.siap) { renderBelumSetup(); return; }\n    S.me = b.user || null;\n    if (!S.me && S.token) { S.token = null; store.set('skm-token', null); }\n    if (b.data) muatData(false, b.data);\n    if (b.notif) { S.notif = b.notif; S.notifSeq = b.notif.seq; }\n    if (b.dash7) S.dash7 = b.dash7;\n    go(S.me ? (S.me.wajibGanti ? 'ganti' : 'beranda') : 'login');\n    mulaiData();\n  } catch (e) { renderFatal(e.pesan || String(e)); }\n}\nfunction go(page) { S.page = page; closeMenu(); closeDrawer(true); render(); window.scrollTo(0, 0); }\n/** Profil terbaru dari jawaban server. Bila izin user.kelola hilang, pindah ke beranda. */\nfunction pakaiMe(me) {\n  if (!me) return;\n  S.me = me;\n  const P = PAGES[S.page];\n  if (P && P.izin && !can(P.izin)) { go('beranda'); return; }\n  // perbarui menu samping & nama di header saja; isi halaman tidak dimuat ulang\n  const side = $('#side'), meBtn = $('#meBtn');\n  if (!side || !meBtn) return;\n  const t = document.createElement('div'); t.innerHTML = shell('', '');\n  side.replaceWith(t.querySelector('#side')); meBtn.replaceWith(t.querySelector('#meBtn'));\n  bindShell();\n}\n\nconst PAGES = {\n  beranda: { title: () => salam() + ', ' + S.me.nama, crumb: () => new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + (S.dMine ? 'kontrak milik Anda' : 'ringkasan tim FF') },\n  perhatian: { title: () => 'Perlu Perhatian', crumb: 'Hal yang perlu ditindaklanjuti · dihitung dari data aktif', izin: 'kontrak.lihat' },\n  kontrak: { title: () => 'Kontrak', crumb: () => D.siap ? semuaKontrak().filter(b => !KD.bool(b.k.Arsip)).length.toLocaleString('id-ID') + ' kontrak aktif · kontrak lama di arsip ikut dicari' : 'Memuat data aktif…', izin: 'kontrak.lihat' },\n  upload: { title: () => 'Upload Excel', crumb: 'Kontrak · tambah banyak kontrak sekaligus', izin: 'kontrak.import', nav: 'kontrak' },\n  import: { title: () => 'Import data lama', crumb: 'Kontrak · sheet FF format lama → SKM', izin: 'kontrak.import', nav: 'kontrak' },\n  pengaturan: { title: () => 'Pengaturan', crumb: 'Tahap, kendala, Nilai Push, referensi, config', izin: 'pengaturan.kelola' },\n  users: { title: () => 'Users', crumb: 'Akun tim FF', izin: 'user.kelola' },\n  role: { title: () => 'Role & izin', crumb: 'Hak akses berupa data, bisa diubah tanpa ubah kode', izin: 'user.kelola' },\n  sistem: { title: () => 'Sistem', crumb: 'Database, skema, dan kesehatan aplikasi', izin: 'user.kelola' },\n  antrian: { title: () => 'Antrian', crumb: 'Kontrak baru dari sheet unit · daftarkan atau aliaskan', izin: 'kontrak.lihat' },\n  gsheet: { title: () => 'Google Sheet', crumb: 'Sinkron ke sheet unit · Cek saja & Update', izin: 'sinkron.jalankan' },\n  wizard: { title: () => S.wz && S.wz.edit ? 'Ubah target' : 'Tambah target', crumb: 'Google Sheet · wizard', izin: 'target.kelola', nav: 'gsheet' },\n  log: { title: () => 'Log audit', crumb: 'Catatan teknis semua aksi (hanya ditambah). Riwayat per kontrak ada di tab Riwayat kontrak.', izin: 'log.semua', nav: 'sistem' }\n};\nconst SOON = [];\nfunction salam() { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 19 ? 'Selamat sore' : 'Selamat malam'; }\n\nfunction render() {\n  const root = document.getElementById('root');\n  if (S.page === 'login' || !S.me) { root.innerHTML = viewLogin(); bindLogin(); return; }\n  if (S.page === 'ganti' || S.me.wajibGanti) { S.page = 'ganti'; root.innerHTML = viewGanti(); bindGanti(); return; }\n  const P = PAGES[S.page] || PAGES.beranda;\n  if (S.page === 'beranda' || S.page === 'perhatian') siapkanLingkup();\n  root.innerHTML = shell(P.title(), typeof P.crumb === 'function' ? P.crumb() : P.crumb);\n  bindShell();\n  loadPage(S.page);\n}\nasync function loadPage(page) {\n  const c = document.getElementById('content');\n  const show = html => {\n    if (S.page !== page || !c.isConnected) return;\n    c.innerHTML = html; [...c.children].forEach((el, i) => el.style.setProperty('--i', i));\n    if (!REDUCED) { c.classList.add('enter'); setTimeout(() => c.classList.remove('enter'), 1400); }\n  };\n  try {\n    // halaman yang dibangun dari data di browser: cek izin di sini (aksi simpannya tetap dicek server)\n    const P = PAGES[page] || {};\n    if (P.izin && !can(P.izin) && ['kontrak', 'perhatian', 'upload', 'import', 'pengaturan', 'wizard'].indexOf(page) >= 0) { show(viewDenied('Halaman ini butuh izin ' + P.izin + '.').replace(' Kejadian ini tercatat di Log.', '')); return; }\n    if (page === 'beranda') { show(viewDash()); bindDash(); return; }\n    if (page === 'perhatian') { show(viewPerhatian()); bindPerhatian(); return; }\n    if (page === 'antrian') { if (S.antr) { show(viewAntrian()); bindAntrian(); } else c.innerHTML = '<div class=\"loading\"><div class=\"spinner\"></div>Memuat Antrian…</div>'; await muatAntrian(); if (S.page === 'antrian') { show(viewAntrian()); bindAntrian(); } return; }\n    if (page === 'wizard') { if (!S.wz) { go('gsheet'); return; } show(viewWizard()); bindWizard(); return; }\n    if (page === 'gsheet') { if (S.gs) { show(viewGsheet()); bindGsheet(); } else c.innerHTML = '<div class=\"loading\"><div class=\"spinner\"></div>Memuat target…</div>'; await muatGs(); if (S.page === 'gsheet') { show(viewGsheet()); bindGsheet(); } return; }\n    if (page === 'import') { if (S.imp.step === 4) resetImport(); show(viewImport()); bindImport(); return; }\n    if (page === 'kontrak') { show(viewKontrak()); bindKontrak(); if (S.kf.q) cariArsip(); return; }\n    if (page === 'upload') { show(viewUpload()); bindUpload(); return; }\n    if (page === 'pengaturan') { show(viewPengaturan()); bindPengaturan(); return; }\n    // halaman admin tampil langsung dari data terakhir, lalu diperbarui di latar (C26)\n    const latar = async (key, aksi, payload, view, bind, sebelum) => {\n      const ada = S[key];\n      if (ada) { if (sebelum) sebelum(); show(view()); bind(); } else c.innerHTML = '<div class=\"loading\"><div class=\"spinner\"></div>Memuat…</div>';\n      const r = await call(aksi, payload);\n      if (S.page !== page) return;\n      const beda = JSON.stringify(r) !== JSON.stringify(ada);\n      S[key] = r;\n      if (!ada) { if (sebelum) sebelum(); show(view()); bind(); return; }\n      const sibuk = document.querySelector('#sheet-root .drawer, #overlay-root .scrim, .menu') || (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName));\n      if (beda && !sibuk) { c.innerHTML = view(); [...c.children].forEach((el, i) => el.style.setProperty('--i', i)); bind(); }\n    };\n    if (page === 'users') await latar('users', 'users.list', {}, viewUsers, bindUsers);\n    else if (page === 'role') await latar('roles', 'roles.list', {}, viewRole, bindRole, () => { S.roleDraft = null; });\n    else if (page === 'sistem') await latar('sistem', 'sistem.info', {}, viewSistem, bindSistem);\n    else if (page === 'log') { c.innerHTML = '<div class=\"loading\"><div class=\"spinner\"></div>Memuat…</div>'; S.log = await call('log.list', S.logF); show(viewLog()); bindLog(); }\n  } catch (e) {\n    if (e.kode === 'IZIN_DITOLAK') show(viewDenied(e.pesan));\n    else if (e.kode !== 'SESI_HABIS' && e.kode !== 'WAJIB_GANTI') show(`<div class=\"note crit\">${ic('warn', 's')}<span class=\"tx\">${esc(e.pesan || String(e))}</span></div>`);\n  }\n}\n\n/* ---------------- layar khusus ---------------- */\nfunction renderBelumSetup() {\n  document.getElementById('root').innerHTML = `<div class=\"boot\"><div class=\"card\" style=\"max-width:520px;text-align:left;display:flex;flex-direction:column;gap:12px\">\n    <div class=\"brand\" style=\"padding:0\">${LOGO}<div><b>${esc(S.app ? S.app.nama : 'Status Kontrak Manager')}</b><span>Belum siap dipakai</span></div></div>\n    <div class=\"note warn\">${ic('db', 's')}<span class=\"tx\">Database belum dibuat. Buka editor Apps Script, pilih fungsi <span class=\"mono\">setup</span>, lalu klik <b>Run</b>. Setelah selesai, muat ulang halaman ini.</span></div></div></div>`;\n}\nfunction renderFatal(msg) {\n  document.getElementById('root').innerHTML = `<div class=\"boot\"><div class=\"card\" style=\"max-width:520px;text-align:left\"><h2>Aplikasi tidak bisa dimuat</h2><div class=\"note crit\">${ic('warn', 's')}<span class=\"tx\">${esc(msg)}</span></div><button class=\"btn\" onclick=\"location.reload()\" style=\"margin-top:12px\">Coba lagi</button></div></div>`;\n}\n\n/* ---------------- shell ---------------- */\nconst avatarOf = u => `<span class=\"av\">${esc(String(u.nama || u.username || '?')[0].toUpperCase())}</span>`;\nfunction shell(title, crumb) {\n  const navOn = (PAGES[S.page] || {}).nav || S.page;\n  const a = (h, l, i, cnt) => `<a href=\"#\" data-go=\"${h}\" title=\"${l}\" class=\"${navOn === h ? 'on' : ''}\">${ic(i)}<span>${l}</span>${cnt ? `<span class=\"cnt\" data-cnt=\"${h}\" hidden></span>` : ''}</a>`;\n  const soon = ([h, l, i, f]) => `<a class=\"soon\" aria-disabled=\"true\" title=\"Dibangun di ${f}\">${ic(i)}<span>${l}</span><span class=\"cnt\">${f}</span></a>`;\n  return `<div class=\"app ${S.mini ? 'mini' : ''}\">\n   <aside class=\"side\" id=\"side\">\n    <div class=\"brand\">${LOGO}<div><b>Status Kontrak<br>Manager</b><span>Unit Fulfillment</span></div></div>\n    <nav class=\"nav\">${a('beranda', 'Dashboard', 'dash')}${can('kontrak.lihat') ? a('kontrak', 'Kontrak', 'doc') + a('perhatian', 'Perlu Perhatian', 'warn', 1) : ''}${can('kontrak.lihat') ? a('antrian', 'Antrian', 'inbox', 1) : ''}${can('sinkron.jalankan') ? a('gsheet', 'Google Sheet', 'sync') : ''}\n     ${can('user.kelola') || can('pengaturan.kelola') ? `<div class=\"eyebrow\" style=\"padding:16px 12px 6px;font-size:10.5px\">Pengaturan</div>${can('pengaturan.kelola') ? a('pengaturan', 'Tahap & aturan', 'gear') : ''}${can('user.kelola') ? a('users', 'Users', 'users') + a('role', 'Role & izin', 'shield') + a('sistem', 'Sistem', 'db') : ''}` : ''}\n     ${SOON.length ? `<div class=\"eyebrow\" style=\"padding:16px 12px 6px;font-size:10.5px\">Fase berikutnya</div>${SOON.map(soon).join('')}` : ''}</nav>\n    <div class=\"side-foot\"><span class=\"live\"><span class=\"pulse\"></span>Versi ${esc(S.app.versi)} · ${esc(S.app.fase)}</span><span>Skema database v${S.app.skema}</span><span class=\"dim\">Menu redup dibangun di fase berikutnya</span></div>\n   </aside>\n   <div class=\"main\">\n    <header class=\"top\">\n     <button class=\"iconbtn burger\" id=\"burger\" aria-label=\"Buka/ringkas menu samping\" title=\"Buka/ringkas menu samping\">${ic('menu')}</button>\n     <div style=\"min-width:0\"><h1>${esc(title)}</h1><div class=\"crumb\">${esc(crumb)}</div></div>\n     <div class=\"sp\"></div>\n     ${can('kontrak.lihat') ? `<button class=\"cmdk\" id=\"palBtn\" aria-label=\"Cari (Ctrl+K)\">${ic('search', 's')}<span>Cari kontrak, perintah…</span><kbd>Ctrl K</kbd></button>` : ''}\n     <button class=\"syncchip\" id=\"syncChip\" hidden aria-live=\"polite\" title=\"Cara data tersimpan\"></button>\n     <button class=\"iconbtn bellbtn\" id=\"bellBtn\" aria-label=\"Notifikasi\" title=\"Notifikasi\">${ic('bell')}<span class=\"bcnt\" hidden></span></button>\n     <button class=\"iconbtn\" id=\"themeBtn\" aria-label=\"Ganti tema\" title=\"Ganti tema\">${ic({ system: 'auto', light: 'sun', dark: 'moon' }[S.theme])}</button>\n     <button class=\"me\" id=\"meBtn\">${avatarOf(S.me)}<span class=\"nm\">${esc(roleLabel(S.me.role))} · ${esc(S.me.nama)}</span></button>\n    </header>\n    <main class=\"content\" id=\"content\"></main>\n   </div></div>`;\n}\nfunction bindShell() {\n  $('#burger').onclick = e => {\n    e.stopPropagation();\n    if (window.innerWidth <= 900) { $('#side').classList.toggle('open'); return; }\n    S.mini = !S.mini; store.set('skm-side-mini', S.mini ? '1' : '0');\n    const app = document.querySelector('.app'); if (app) app.classList.toggle('mini', S.mini);\n  };\n  $('#themeBtn').onclick = e => cycleTheme(e);\n  $('#bellBtn').onclick = bukaTutupNotif; if (!S.notif) muatNotif(); else perbaruiBell();\n  $('#syncChip').onclick = infoSync; syncChip();\n  if ($('#palBtn')) $('#palBtn').onclick = e => { e.stopPropagation(); openPalette(); };\n  perbaruiBadge();\n  $$('[data-go]').forEach(a => a.onclick = e => { e.preventDefault(); go(a.dataset.go); });\n  $('#meBtn').onclick = () => modal(esc(roleLabel(S.me.role)) + ' · ' + esc(S.me.nama),\n    `<dl class=\"kv\"><dt>Username</dt><dd class=\"mono\">${esc(S.me.username)}</dd><dt>Alias PIC</dt><dd>${esc(S.me.alias) || '—'}</dd><dt>Sesi</dt><dd>berakhir setelah ${S.app.sesiJam} jam tanpa aktivitas</dd></dl>`,\n    [{ l: 'Ganti password', fn: () => { S.pw1 = S.pw2 = S.pwLama = ''; S.gantiErr = ''; go('ganti'); } },\n     { l: 'Keluar', pri: true, fn: () => keluar() }]);\n}\nfunction cycleTheme(e) {\n  const order = ['system', 'light', 'dark'], next = order[(order.indexOf(S.theme) + 1) % 3];\n  const apply = () => { S.theme = next; applyTheme(); store.set('skm-theme', next); const b = $('#themeBtn'); if (b) b.innerHTML = ic({ system: 'auto', light: 'sun', dark: 'moon' }[next]); };\n  if (!document.startViewTransition || REDUCED) { apply(); return; }\n  const x = e.clientX, y = e.clientY, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));\n  document.startViewTransition(apply).ready.then(() => document.documentElement.animate(\n    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },\n    { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});\n}\n\n/* ---------------- login & ganti password ---------------- */\nfunction orbit() {\n  const ts = ['Kompulir', 'Drafting', 'Review', 'Sirkulir', 'BAST Done', 'Takeout'], cx = 310, cy = 300, rx = 250, ry = 96;\n  const ep = `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${2 * rx},0 a${rx},${ry} 0 1,0 ${-2 * rx},0`;\n  return `<svg class=\"orb\" viewBox=\"0 0 620 600\" aria-hidden=\"true\"><defs><radialGradient id=\"pl\" cx=\".35\" cy=\".3\"><stop offset=\"0\" stop-color=\"var(--accent-hi)\"/><stop offset=\".6\" stop-color=\"var(--accent)\"/><stop offset=\"1\" stop-color=\"var(--violet)\"/></radialGradient></defs><g transform=\"rotate(-12 ${cx} ${cy})\"><ellipse class=\"ring\" cx=\"${cx}\" cy=\"${cy}\" rx=\"${rx}\" ry=\"${ry}\"/><ellipse class=\"ring d\" cx=\"${cx}\" cy=\"${cy}\" rx=\"${rx * .66}\" ry=\"${ry * .62}\"/><circle cx=\"${cx}\" cy=\"${cy}\" r=\"52\" fill=\"url(#pl)\" style=\"filter:drop-shadow(0 0 40px var(--glow))\"/>${ts.map((t, i) => { const a = Math.PI * (1 + i * 1.9 / 5), x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a); return `<circle class=\"nd ${i === 5 ? 'ok' : ''}\" cx=\"${x.toFixed(1)}\" cy=\"${y.toFixed(1)}\" r=\"7\"/><text x=\"${x.toFixed(1)}\" y=\"${(y + (Math.sin(a) > 0.05 ? 26 : -16)).toFixed(1)}\" text-anchor=\"middle\">${t}</text>`; }).join('')}${REDUCED ? '' : `<circle class=\"sat\" r=\"4.5\"><animateMotion dur=\"16s\" repeatCount=\"indefinite\" path=\"${ep}\"/></circle>`}</g></svg>`;\n}\nconst art = () => `<div class=\"login-art\"><div class=\"brand\" style=\"padding:0;position:relative\">${LOGO}<div><b>${esc(S.app.nama)}</b><span>Unit Fulfillment</span></div></div>${orbit()}<h2>Status BAST di satu tempat. <em>Semua sheet unit ikut seragam.</em></h2></div>`;\n\nfunction viewLogin() {\n  const e = S.loginErr;\n  return `<div class=\"login\">${art()}<div class=\"login-form\"><form class=\"box\" id=\"lform\" novalidate>\n   <div><div class=\"eyebrow\">Masuk</div><h3>Selamat datang</h3></div>\n   ${e ? `<div class=\"note ${e.kind}\">${ic(e.kind === 'crit' ? 'lock' : e.kind === 'info' ? 'person' : 'warn', 's')}<span class=\"tx\">${e.msg}</span></div>` : ''}\n   <label class=\"of\"><span>Username</span><input class=\"inp\" id=\"lu\" value=\"${esc(e && e.u || '')}\" autocomplete=\"username\" autocapitalize=\"none\" spellcheck=\"false\"></label>\n   <label class=\"of\"><span>Password</span><input class=\"inp\" id=\"lp\" type=\"password\" autocomplete=\"current-password\"><small>Lupa password? Minta admin FF untuk mereset.</small></label>\n   <button class=\"btn pri\" type=\"submit\" id=\"lbtn\" style=\"justify-content:center;padding:12px\">Masuk</button>\n   <div class=\"row\" style=\"justify-content:space-between\"><span class=\"dim\" style=\"font-size:12px\">v${esc(S.app.versi)}</span><button type=\"button\" class=\"iconbtn\" id=\"lgTheme\" aria-label=\"Ganti tema\">${ic({ system: 'auto', light: 'sun', dark: 'moon' }[S.theme])}</button></div>\n  </form></div></div>`;\n}\nfunction bindLogin() {\n  setTimeout(() => { const u = $('#lu'), el = u && (u.value ? $('#lp') : u); if (el) el.focus(); }, 50);\n  $('#lgTheme').onclick = e => { cycleTheme(e); setTimeout(() => { const b = $('#lgTheme'); if (b) b.innerHTML = ic({ system: 'auto', light: 'sun', dark: 'moon' }[S.theme]); }, 30); };\n  $('#lform').onsubmit = async ev => {\n    ev.preventDefault();\n    const u = $('#lu').value.trim(), p = $('#lp').value, btn = $('#lbtn');\n    if (!u || !p) { S.loginErr = { msg: 'Isi username dan password.', kind: 'warn', u }; render(); return; }\n    busy(btn, true, 'Masuk…');\n    try {\n      const r = await call('login', { username: u, password: p });\n      S.token = r.token; store.set('skm-token', r.token); S.me = r.user; S.app = r.app; S.katalog = r.katalog; S.loginErr = null;\n      S.pw1 = S.pw2 = S.pwLama = ''; S.gantiErr = '';\n      go(r.user.wajibGanti ? 'ganti' : 'beranda');\n      mulaiData();\n    } catch (e) {\n      S.loginErr = { msg: esc(e.pesan || String(e)), kind: e.kode === 'TERKUNCI' || e.kode === 'AKUN_NONAKTIF' ? 'crit' : 'warn', u };\n      render();\n    }\n  };\n}\n\nfunction pwRules() {\n  const a = S.pw1, b = S.pw2, min = S.app.passwordMin || 8;\n  const r = [[a.length >= min, 'Minimal ' + min + ' karakter'], [/[A-Za-z]/.test(a) && /\\d/.test(a), 'Berisi huruf dan angka'], [!!a && a === b, 'Kedua isian sama']];\n  if (!S.me.wajibGanti) r.splice(2, 0, [!!a && a !== S.pwLama, 'Berbeda dari password lama']);\n  return r;\n}\nfunction rulesHtml() { return pwRules().map(([y, t]) => `<span class=\"${y ? 'ok' : ''}\"><i>${y ? '✓' : ''}</i>${t}</span>`).join(''); }\nfunction viewGanti() {\n  const wajib = S.me.wajibGanti, ok = pwRules().every(x => x[0]);\n  return `<div class=\"login\">${art()}<div class=\"login-form\"><form class=\"box\" id=\"gform\" novalidate>\n   <div><div class=\"eyebrow\">${wajib ? 'Login pertama' : 'Ganti password'}</div><h3>Buat password baru</h3></div>\n   ${wajib ? `<div class=\"note info\">${ic('key', 's')}<span class=\"tx\">Halo <b>${esc(S.me.nama)}</b>, password sementara harus diganti sebelum masuk ke aplikasi.</span></div>` : ''}\n   ${S.gantiErr ? `<div class=\"note crit\">${ic('warn', 's')}<span class=\"tx\">${esc(S.gantiErr)}</span></div>` : ''}\n   ${wajib ? '' : `<label class=\"of\"><span>Password lama</span><input class=\"inp\" type=\"password\" id=\"pw0\" value=\"${esc(S.pwLama)}\" autocomplete=\"current-password\"></label>`}\n   <label class=\"of\"><span>Password baru</span><input class=\"inp\" type=\"password\" id=\"pw1\" value=\"${esc(S.pw1)}\" autocomplete=\"new-password\"></label>\n   <label class=\"of\"><span>Ulangi password baru</span><input class=\"inp\" type=\"password\" id=\"pw2\" value=\"${esc(S.pw2)}\" autocomplete=\"new-password\"></label>\n   <div class=\"rules\" id=\"rules\">${rulesHtml()}</div>\n   <button class=\"btn pri\" type=\"submit\" id=\"gsave\" style=\"justify-content:center;padding:12px\" ${ok ? '' : 'disabled'}>${wajib ? 'Simpan &amp; masuk' : 'Simpan password'}</button>\n   ${wajib ? `<button type=\"button\" class=\"btn ghost sm\" id=\"gout\" style=\"align-self:flex-start\">Keluar</button>` : `<button type=\"button\" class=\"btn ghost sm\" id=\"gback\" style=\"align-self:flex-start\">Batal</button>`}\n  </form></div></div>`;\n}\nfunction bindGanti() {\n  const upd = () => {\n    S.pw1 = $('#pw1').value; S.pw2 = $('#pw2').value; if ($('#pw0')) S.pwLama = $('#pw0').value;\n    $('#rules').innerHTML = rulesHtml(); $('#gsave').disabled = !pwRules().every(x => x[0]);\n  };\n  ['pw0', 'pw1', 'pw2'].forEach(id => { const el = document.getElementById(id); if (el) el.oninput = upd; });\n  setTimeout(() => { const el = $('#pw0') || $('#pw1'); if (el) el.focus(); }, 50);\n  if ($('#gback')) $('#gback').onclick = () => go('beranda');\n  if ($('#gout')) $('#gout').onclick = () => keluar();\n  $('#gform').onsubmit = async ev => {\n    ev.preventDefault();\n    if (!pwRules().every(x => x[0])) return;\n    const btn = $('#gsave'); busy(btn, true);\n    try {\n      const r = await call('gantiPassword', { lama: S.pwLama, baru: S.pw1 });\n      S.me = Object.assign(S.me, r.user); S.pw1 = S.pw2 = S.pwLama = ''; S.gantiErr = '';\n      go('beranda'); toast('Password diganti. Password lama tidak berlaku lagi.'); mulaiData();\n    } catch (e) { S.gantiErr = e.pesan || String(e); render(); }\n  };\n}\n\ndocument.addEventListener('click', e => { const b = e.target.closest('[data-go2]'); if (b) go(b.dataset.go2); });\n\n/* ---------------- users ---------------- */\nconst ROLE_META = { ADMIN: ['shield', 'Akses penuh'], STAFF: ['person', 'Isi & kelola (tampil: MASTER)'], VIEWER: ['eye', 'Hanya melihat'] };\nconst roleMeta = r => ROLE_META[r] || ['users', 'Role khusus'];\nconst initials = n => String(n || '').trim().split(/\\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';\nconst RING = { AKTIF: 'on', WAJIB_GANTI: 'pw', TERKUNCI: 'lock', NONAKTIF: 'off' };\nconst stLabel = u => ({ AKTIF: 'Aktif', WAJIB_GANTI: 'Wajib ganti password', TERKUNCI: 'Terkunci s/d ' + u.terkunciSampai, NONAKTIF: 'Nonaktif' })[u.status];\nconst ava = (u, size) => `<span class=\"ava ${RING[u.status] || 'on'}\" ${size ? `style=\"--s:${size}px\"` : ''} title=\"${esc(stLabel(u))}\">${esc(initials(u.nama || u.username))}</span>`;\nconst rbadge = r => `<span class=\"rbadge ${esc(r)}\">${ic(roleMeta(r)[0])}${esc(roleLabel(r))}</span>`;\nfunction stPill(u) { const k = RING[u.status]; return `<span class=\"pill ${{ on: 'p-ok', pw: 'p-warn', lock: 'p-crit', off: 'p-dim' }[k]}\">${k === 'lock' ? ic('lock', 's') : '<span class=\"dot\"></span>'}${esc(stLabel(u))}</span>`; }\nconst UF = [['', 'Semua', u => true], ['ADMIN', 'Admin', u => u.role === 'ADMIN' && u.aktif], ['STAFF', 'Master', u => u.role === 'STAFF' && u.aktif], ['VIEWER', 'Viewer', u => u.role === 'VIEWER' && u.aktif],\n  ['pw', 'Wajib ganti password', u => u.status === 'WAJIB_GANTI'], ['lock', 'Terkunci', u => u.status === 'TERKUNCI'], ['off', 'Nonaktif', u => !u.aktif]];\nfunction viewUsers() {\n  const list = S.users.users, f = UF.find(x => x[0] === S.uf) || UF[0], q = S.uq.toLowerCase();\n  const rows = list.filter(f[2]).filter(u => !q || (u.username + ' ' + u.nama + ' ' + u.alias).toLowerCase().includes(q));\n  return `<div class=\"card\" style=\"display:flex;flex-direction:column;gap:14px\">\n   <div class=\"row\"><div class=\"search\">${ic('search', 's')}<input id=\"uq\" placeholder=\"Cari username, nama, alias PIC…\" aria-label=\"Cari user\" value=\"${esc(S.uq)}\"></div><span class=\"sp\"></span><button class=\"btn pri\" id=\"addUser\">${ic('add', 's')}Tambah user</button></div>\n   <div class=\"row\">${UF.map(([k, l, t]) => `<button class=\"chipf ${S.uf === k ? 'on' : ''}\" data-uf=\"${k}\">${l} <b>${list.filter(t).length}</b></button>`).join('')}</div>\n   <div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th>User</th><th>Alias PIC</th><th>Role</th><th>Status</th><th>Login terakhir</th><th style=\"width:48px\"></th></tr></thead><tbody>\n   ${rows.map(u => `<tr class=\"click\" data-row=\"${esc(u.username)}\"><td><div class=\"row\" style=\"flex-wrap:nowrap;gap:12px\">${ava(u)}<div style=\"min-width:0\"><b>${esc(u.nama)}</b>${u.username === S.me.username ? ' <span class=\"pill p-acc\" style=\"font-size:10.5px;padding:0 7px\">Anda</span>' : ''}<div class=\"mono dim\" style=\"font-size:11.5px\">${esc(u.username)}</div></div></div></td>\n    <td>${u.alias ? `<span class=\"pill p-dim\">${esc(u.alias)}</span>` : '<span class=\"dim\">—</span>'}</td><td>${rbadge(u.role)}${(u.izinTambahan || []).length ? `<div style=\"margin-top:4px\">${u.izinTambahan.map(i => `<span class=\"pill p-info\" style=\"font-size:10.5px;padding:0 7px\" title=\"Izin tambahan di luar role\">+ ${esc(labelIzin(i))}</span>`).join(' ')}</div>` : ''}</td><td>${stPill(u)}</td>\n    <td class=\"tnum muted\">${esc(u.loginTerakhir ? u.loginTerakhir.slice(0, 16) : '—')}</td><td><button class=\"iconbtn\" data-kebab=\"${esc(u.username)}\" aria-label=\"Aksi untuk ${esc(u.nama)}\">${ic('more')}</button></td></tr>`).join('') || '<tr><td colspan=\"6\" class=\"muted\" style=\"text-align:center;padding:28px\">Tidak ada user yang cocok.</td></tr>'}\n   </tbody></table></div>\n   <div class=\"muted\" style=\"font-size:12px\">Username bebas (NIK, nama, atau apa pun) dan menjadi ID tetap. Cincin avatar: hijau aktif, kuning wajib ganti password, merah terkunci, abu-abu nonaktif.</div></div>`;\n}\nfunction rerenderUsers() { const c = document.getElementById('content'); if (!c || S.page !== 'users') return; c.innerHTML = viewUsers(); bindUsers(); }\nasync function reloadUsers() { try { S.users = await call('users.list'); rerenderUsers(); } catch (e) { gagal(e); } }\n/** Pakai daftar user + profil yang dibawa jawaban server (tanpa panggilan tambahan). */\nfunction pakaiDaftarUser(r) { if (r && r.daftar) { S.users = r.daftar; rerenderUsers(); } if (r && r.me) pakaiMe(r.me); }\nfunction bindUsers() {\n  const q = $('#uq');\n  q.oninput = () => { S.uq = q.value; const pos = q.selectionStart; rerenderUsers(); const n = $('#uq'); n.focus(); n.setSelectionRange(pos, pos); };\n  $$('[data-uf]').forEach(b => b.onclick = () => { S.uf = b.dataset.uf; rerenderUsers(); });\n  $('#addUser').onclick = () => openUserSheet(null);\n  const find = un => S.users.users.find(u => u.username === un);\n  $$('[data-kebab]').forEach(b => b.onclick = e => { e.stopPropagation(); openMenu(b, find(b.dataset.kebab)); });\n  $$('tr[data-row]').forEach(tr => tr.onclick = e => { if (e.target.closest('[data-kebab]')) return; openUserSheet(find(tr.dataset.row)); });\n}\nfunction showTempPw(u, pw, judul) {\n  modal(judul, `<div>Berikan password sementara ini ke <b>${esc(u.nama)}</b> (<span class=\"mono\">${esc(u.username)}</span>). Password <b>tidak ditampilkan lagi</b> setelah jendela ini ditutup, dan wajib diganti saat login.</div>\n   <div class=\"secret\"><span id=\"tpw\" style=\"flex:1\">${esc(pw)}</span><button class=\"btn sm ton\" id=\"cpw\">${ic('copy', 's')}Salin</button></div>\n   <div class=\"muted\" style=\"font-size:12px\">Yang disimpan di database hanya hash + salt, bukan passwordnya.</div>`, [{ l: 'Selesai', pri: true }]);\n  setTimeout(() => { const b = document.getElementById('cpw'); if (b) b.onclick = () => copyText(pw, 'Password sementara disalin.', document.getElementById('tpw')); }, 60);\n}\nfunction copyText(t, msg, el) {\n  const pilih = () => { if (!el) { toast('Salin manual: ' + t); return; } const r = document.createRange(); r.selectNodeContents(el); getSelection().removeAllRanges(); getSelection().addRange(r); toast('Teks sudah dipilih, tekan Ctrl+C.'); };\n  try { navigator.clipboard.writeText(t).then(() => toast(msg), pilih); } catch (e) { pilih(); }\n}\n\n/* menu ⋮ */\nfunction closeMenu() { const m = document.querySelector('.menu'); if (m) m.remove(); }\nfunction openMenu(btn, u) {\n  closeMenu();\n  const r = btn.getBoundingClientRect(), m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu');\n  const items = [['edit', 'Ubah data & role', '', () => openUserSheet(u)], ['key', 'Reset password', 'Password sementara baru, wajib diganti', () => openUserSheet(u, { reset: true })]];\n  if (u.status === 'TERKUNCI') items.push(['lock', 'Buka kunci', 'Terkunci sampai ' + u.terkunciSampai, () => simple('users.bukaKunci', { username: u.username }, `Kunci akun ${u.username} dibuka.`)]);\n  items.push(['block', u.aktif ? 'Nonaktifkan' : 'Aktifkan lagi', u.aktif ? 'Tidak bisa login; riwayat tetap ada' : '', () => simple('users.aktif', { username: u.username, aktif: !u.aktif }, u.aktif ? `${u.nama} dinonaktifkan. Riwayatnya tetap tersimpan.` : `${u.nama} bisa login lagi.`)]);\n  m.innerHTML = items.map((it, i) => `<button data-mi=\"${i}\" role=\"menuitem\">${ic(it[0])}<span>${it[1]}${it[2] ? `<small>${esc(it[2])}</small>` : ''}</span></button>`).join('') +\n    `<hr><button class=\"danger\" data-mi=\"del\" role=\"menuitem\" ${u.bisaDihapus ? '' : 'disabled'}>${ic('trash')}<span>Hapus user<small>${u.bisaDihapus ? 'Belum pernah beraktivitas' : 'Sudah punya riwayat. Nonaktifkan saja.'}</small></span></button>`;\n  document.getElementById('overlay-root').appendChild(m);\n  m.style.top = Math.max(12, Math.min(r.bottom + 6, innerHeight - m.offsetHeight - 12)) + 'px';\n  m.style.left = Math.max(12, r.right - m.offsetWidth) + 'px';\n  m.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-mi]'); if (!b || b.disabled) return; closeMenu(); b.dataset.mi === 'del' ? confirmDelete(u) : items[+b.dataset.mi][3](); });\n  const first = m.querySelector('button'); if (first) first.focus();\n}\nasync function simple(aksi, payload, okMsg) {\n  try { const r = await call(aksi, payload); toast(okMsg); pakaiDaftarUser(r); } catch (e) { modalGagal(e); }\n}\nfunction modalGagal(e) {\n  if (e.kode === 'SESI_HABIS' || e.kode === 'WAJIB_GANTI') return;\n  modal(e.kode === 'ADMIN_TERAKHIR' || e.kode === 'IZIN_DITOLAK' || e.kode === 'PUNYA_RIWAYAT' ? 'Ditolak server' : 'Gagal', `<div class=\"note crit\">${ic('shield', 's')}<span class=\"tx\">${esc(e.pesan || String(e))}</span></div>`, [{ l: 'Mengerti', pri: true }]);\n}\nfunction confirmDelete(u) {\n  modal('Hapus user?', `<div class=\"row\" style=\"flex-wrap:nowrap;gap:14px\">${ava(u, 44)}<div><b>${esc(u.nama)}</b><div class=\"mono dim\">${esc(u.username)}</div></div></div><div class=\"muted\">User ini belum pernah login atau melakukan aksi apa pun, jadi aman dihapus. Pembuatan dan penghapusannya tetap tercatat di Log.</div>`,\n    [{ l: 'Batal' }, { l: 'Hapus', pri: true, fn: () => { closeSheet(true); simple('users.hapus', { username: u.username }, `User ${u.username} dihapus.`); } }]);\n}\n\n/* panel tambah/ubah user */\nfunction openUserSheet(u, opt) {\n  opt = opt || {};\n  S.form = u ? { username: u.username, nama: u.nama, alias: u.alias, role: u.role, aktif: u.aktif, pwOn: !!opt.reset, pwMode: 'acak', pwTyped: '', pwShow: false, version: u.version, ekstra: (u.izinTambahan || []).slice() }\n             : { username: '', nama: '', alias: '', role: 'STAFF', aktif: true, pwOn: true, pwMode: 'acak', pwTyped: '', pwShow: false, ekstra: [] };\n  S.formOrig = u || null; S.formErr = ''; renderSheet(true);\n  setTimeout(() => { const el = document.querySelector(opt.reset ? '#sheet-root [data-pwmode=\"acak\"]' : u ? '#fn' : '#fu'); if (el) el.focus(); }, 80);\n}\nfunction closeSheet(instant) {\n  const r = document.getElementById('sheet-root'); if (!r.firstChild) return;\n  if (instant || REDUCED) { r.innerHTML = ''; return; }\n  r.firstElementChild.classList.add('closing'); setTimeout(() => { r.innerHTML = ''; }, 300);\n}\nfunction idcardHtml() {\n  const F = S.form, fake = { nama: F.nama || 'Nama user', username: F.username, status: !F.aktif ? 'NONAKTIF' : (F.pwOn || (S.formOrig && S.formOrig.status === 'WAJIB_GANTI')) ? 'WAJIB_GANTI' : (S.formOrig ? S.formOrig.status : 'AKTIF'), terkunciSampai: S.formOrig ? S.formOrig.terkunciSampai : '' };\n  return `${ava(fake, 64)}<div class=\"who\"><b>${esc(F.nama || 'Nama user')}</b><div class=\"mono\" style=\"font-size:12.5px\">${esc(F.username || 'username')}</div>\n   <div class=\"row\" style=\"margin-top:8px;gap:6px\">${rbadge(F.role)}${F.alias ? `<span class=\"pill p-dim\">PIC: ${esc(F.alias)}</span>` : ''}${stPill(fake)}</div></div>`;\n}\nfunction rolePeta() { const m = {}; (S.users.roles || []).forEach(r => { m[r.role] = r.izin; }); return m; }\nfunction permsHtml() { const R = (rolePeta()[S.form.role] || []).concat(S.form.ekstra || []); return (S.users.katalog || []).map(([p, d], i) => `<span class=\"${R.indexOf(p) >= 0 ? '' : 'no'}\" style=\"--i:${i}\" title=\"${p}\">${esc(d)}</span>`).join(''); }\nconst labelIzin = p => ((S.users && S.users.katalog) || S.katalog || []).reduce((a, x) => x[0] === p ? x[1] : a, p);\n/** Izin tambahan per user (di luar role), saat ini kontrak.import (§6, D19). */\nfunction ekstraHtml() {\n  const R = rolePeta()[S.form.role] || [], daftar = (S.users && S.users.izinTambahan) || [];\n  if (!daftar.length) return '';\n  return `<div><div class=\"muted\" style=\"font-size:12px;margin:4px 0 8px\">Izin tambahan <b>di luar role</b>:</div><div style=\"display:flex;flex-direction:column;gap:8px\">${daftar.map(p => { const dariRole = R.indexOf(p) >= 0, on = dariRole || (S.form.ekstra || []).indexOf(p) >= 0;\n    return `<label class=\"swrow\" style=\"cursor:${dariRole ? 'default' : 'pointer'}\"><input type=\"checkbox\" class=\"chk\" data-ekstra=\"${esc(p)}\" ${on ? 'checked' : ''} ${dariRole ? 'disabled' : ''}><div style=\"flex:1\"><b>${esc(labelIzin(p))}</b> <span class=\"mono dim\" style=\"font-size:11px\">${esc(p)}</span><small>${dariRole ? 'Sudah termasuk role ' + esc(S.form.role) + '.' : p === 'kontrak.import' ? 'Menambah banyak kontrak sekaligus dari file (Upload Excel & Import data lama). Bawaan hanya ADMIN.' : 'Diberikan khusus ke user ini.'}</small></div></label>`; }).join('')}</div></div>`;\n}\nconst pwScore = p => { let s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++; return Math.min(4, s); };\nconst SCOL = ['var(--crit)', 'var(--crit)', 'var(--warn)', 'var(--ok)', 'var(--ok)'], SLBL = ['lemah', 'lemah', 'cukup', 'kuat', 'sangat kuat'];\nfunction renderSheet(opening) {\n  const F = S.form, O = S.formOrig, isNew = !O, root = document.getElementById('sheet-root');\n  const sc = root.querySelector('.dbody') ? root.querySelector('.dbody').scrollTop : 0, peta = rolePeta(), sco = pwScore(F.pwTyped);\n  root.innerHTML = `<div><div class=\"dscrim\" id=\"sscrim\" style=\"${opening ? '' : 'animation:none'}\"></div>\n  <aside class=\"drawer ussheet\" role=\"dialog\" aria-modal=\"true\" aria-label=\"${isNew ? 'Tambah user' : 'Ubah user'}\" style=\"width:min(580px,100vw);${opening ? '' : 'animation:none'}\">\n   <div class=\"dhead\" style=\"padding-bottom:14px\"><div class=\"dtop\"><button class=\"iconbtn\" id=\"sclose\" aria-label=\"Tutup\">${ic('x')}</button><div><div class=\"eyebrow\">${isNew ? 'User baru' : 'Ubah user'}</div><div style=\"font-weight:800;font-size:18px\">${isNew ? 'Tambah anggota tim' : esc(O.nama)}</div></div></div></div>\n   <div class=\"dbody\">\n    <div class=\"idcard\" id=\"idcard\">${idcardHtml()}</div>\n    <div class=\"sect\"><div class=\"eyebrow\">Identitas</div>\n     <label class=\"of\"><span>Username</span><input class=\"inp mono\" id=\"fu\" value=\"${esc(F.username)}\" ${isNew ? '' : 'disabled'} autocomplete=\"off\" autocapitalize=\"none\" spellcheck=\"false\" placeholder=\"mis. 95210101 atau dina.lestari\"><small>${isNew ? 'NIK, nama, atau apa pun · 3–32 karakter: huruf, angka, titik, garis bawah, strip. Menjadi ID tetap.' : 'ID tetap, tidak bisa diganti.'}</small></label>\n     <div class=\"grid g2\" style=\"gap:14px\"><label class=\"of\"><span>Nama lengkap</span><input class=\"inp\" id=\"fn\" value=\"${esc(F.nama)}\" autocomplete=\"off\" maxlength=\"80\"></label>\n      <label class=\"of\"><span>Alias PIC</span><input class=\"inp\" id=\"fa\" value=\"${esc(F.alias)}\" autocomplete=\"off\" maxlength=\"40\" placeholder=\"mis. Dina\"><small>Nama di kolom PIC sheet lama. Kosongkan bila bukan PIC.</small></label></div></div>\n    <div class=\"sect\"><div class=\"eyebrow\">Role & akses</div>\n     <div class=\"rcards\" role=\"radiogroup\" aria-label=\"Role\">${Object.keys(peta).map(r => { const m = roleMeta(r); return `<button type=\"button\" class=\"rcard ${F.role === r ? 'on' : ''}\" data-role=\"${esc(r)}\" role=\"radio\" aria-checked=\"${F.role === r}\">${ic(m[0])}<b>${esc(roleLabel(r))}</b><small>${m[1]} · ${peta[r].length} izin</small></button>`; }).join('')}</div>\n     <div><div class=\"muted\" style=\"font-size:12px;margin-bottom:8px\">User ini bisa:</div><div class=\"perms ${S.permAnim ? 'anim' : ''}\" id=\"perms\">${permsHtml()}</div></div>${ekstraHtml()}</div>\n    <div class=\"sect\"><div class=\"eyebrow\">Password</div>\n     ${isNew ? '' : `<div class=\"swrow\"><div style=\"flex:1\"><b>Reset password</b><small>Biarkan mati bila password tidak diganti</small></div><button type=\"button\" class=\"toggle ${F.pwOn ? 'on' : ''}\" id=\"pwOn\" aria-label=\"Reset password\" aria-pressed=\"${F.pwOn}\"></button></div>`}\n     ${F.pwOn ? `<div class=\"seg\" role=\"group\" aria-label=\"Cara membuat password\"><button type=\"button\" data-pwmode=\"acak\" class=\"${F.pwMode === 'acak' ? 'on' : ''}\">Buat acak</button><button type=\"button\" data-pwmode=\"ketik\" class=\"${F.pwMode === 'ketik' ? 'on' : ''}\">Ketik sendiri</button></div>\n      ${F.pwMode === 'acak' ? `<div class=\"note ok\">${ic('key', 's')}<span class=\"tx\">Password acak dibuat server saat disimpan, lalu <b>ditampilkan sekali</b> untuk Anda sampaikan ke user.</span></div>`\n      : `<div><label class=\"of\"><span>Password</span><div style=\"position:relative\"><input class=\"inp mono\" id=\"fpw\" type=\"${F.pwShow ? 'text' : 'password'}\" value=\"${esc(F.pwTyped)}\" autocomplete=\"new-password\" style=\"width:100%;padding:12px 44px 10px 12px\"><button type=\"button\" class=\"iconbtn\" id=\"pwEye\" aria-label=\"${F.pwShow ? 'Sembunyikan' : 'Tampilkan'} password\" style=\"position:absolute;right:2px;top:2px\">${ic('eye', 's')}</button></div></label>\n        <div class=\"strength\"><i id=\"pwBar\" style=\"width:${sco * 25}%;background:${SCOL[sco]}\"></i></div>\n        <div class=\"muted\" style=\"font-size:12px;margin-top:6px\" id=\"pwHint\">Minimal ${S.app.passwordMin} karakter, berisi huruf dan angka.</div></div>`}\n      <div class=\"note info\">${ic('key', 's')}<span class=\"tx\">User <b>wajib mengganti</b> password ini saat login berikutnya${isNew ? '' : ', dan sesi aktifnya diakhiri'}.</span></div>` : ''}\n    </div>\n    ${isNew ? '' : `<div class=\"sect\"><div class=\"eyebrow\">Status</div><div class=\"swrow\"><div style=\"flex:1\"><b>Akun aktif</b><small>User bisa login selama akun aktif</small></div><button type=\"button\" class=\"toggle ${F.aktif ? 'on' : ''}\" id=\"stOn\" aria-label=\"Akun aktif\" aria-pressed=\"${F.aktif}\"></button></div>\n      <div class=\"danger-zone\"><div style=\"flex:1;min-width:200px\"><b style=\"color:var(--crit)\">Hapus user</b><div class=\"muted\" style=\"font-size:12px\">${O.bisaDihapus ? 'Tersedia karena user ini belum pernah login atau melakukan aksi.' : 'Tidak tersedia: user ini sudah punya riwayat. Nonaktifkan saja supaya Log tetap utuh.'}</div></div><button type=\"button\" class=\"btn sm danger\" id=\"delUser\" ${O.bisaDihapus ? '' : 'disabled'}>${ic('trash', 's')}Hapus</button></div></div>`}\n    <div id=\"ferr\">${S.formErr ? `<div class=\"note crit\">${ic('warn', 's')}<span class=\"tx\">${esc(S.formErr)}</span></div>` : ''}</div>\n   </div>\n   <div class=\"sfoot\"><button class=\"btn\" id=\"scancel\">Batal</button><button class=\"btn pri\" id=\"ssave\">${ic('check', 's')}${isNew ? 'Buat user' : 'Simpan'}</button></div>\n  </aside></div>`;\n  root.querySelector('.dbody').scrollTop = sc;\n  bindSheet();\n}\nfunction bindSheet() {\n  const q = s => document.querySelector('#sheet-root ' + s), F = S.form, refresh = () => { q('#idcard').innerHTML = idcardHtml(); };\n  q('#sclose').onclick = q('#scancel').onclick = () => closeSheet();\n  q('#sscrim').onclick = () => goyang(document.querySelector('#sheet-root .drawer'));\n  q('#fu').oninput = e => { F.username = e.target.value.trim().toLowerCase(); refresh(); };\n  q('#fn').oninput = e => { F.nama = e.target.value; refresh(); };\n  q('#fa').oninput = e => { F.alias = e.target.value.trim(); refresh(); };\n  document.querySelectorAll('#sheet-root [data-role]').forEach(b => b.onclick = () => { F.role = b.dataset.role; S.permAnim = true; renderSheet(false); S.permAnim = false; });\n  document.querySelectorAll('#sheet-root [data-ekstra]').forEach(c => c.onchange = () => { const p = c.dataset.ekstra; F.ekstra = (F.ekstra || []).filter(x => x !== p); if (c.checked) F.ekstra.push(p); q('#perms').innerHTML = permsHtml(); });\n  if (q('#pwOn')) q('#pwOn').onclick = () => { F.pwOn = !F.pwOn; renderSheet(false); };\n  if (q('#stOn')) q('#stOn').onclick = () => { F.aktif = !F.aktif; renderSheet(false); };\n  document.querySelectorAll('#sheet-root [data-pwmode]').forEach(b => b.onclick = () => { F.pwMode = b.dataset.pwmode; renderSheet(false); if (F.pwMode === 'ketik') setTimeout(() => q('#fpw') && q('#fpw').focus(), 30); });\n  if (q('#pwEye')) q('#pwEye').onclick = () => { F.pwShow = !F.pwShow; renderSheet(false); setTimeout(() => { const i = q('#fpw'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 20); };\n  if (q('#fpw')) q('#fpw').oninput = e => {\n    F.pwTyped = e.target.value; const s = pwScore(F.pwTyped), ok = F.pwTyped.length >= S.app.passwordMin && /[A-Za-z]/.test(F.pwTyped) && /\\d/.test(F.pwTyped);\n    q('#pwBar').style.width = s * 25 + '%'; q('#pwBar').style.background = SCOL[s];\n    q('#pwHint').textContent = ok ? 'Memenuhi syarat · kekuatan: ' + SLBL[s] : `Minimal ${S.app.passwordMin} karakter, berisi huruf dan angka.`; q('#pwHint').style.color = ok ? 'var(--ok)' : '';\n  };\n  if (q('#delUser')) q('#delUser').onclick = () => confirmDelete(S.formOrig);\n  q('#ssave').onclick = saveUser;\n}\nasync function saveUser() {\n  const F = S.form, O = S.formOrig, btn = document.querySelector('#sheet-root #ssave');\n  const err = m => { S.formErr = m; renderSheet(false); const b = document.querySelector('#sheet-root .dbody'); b.scrollTop = 1e5; };\n  if (!F.nama.trim()) return err('Nama lengkap wajib diisi.');\n  const R = rolePeta()[F.role] || [];\n  const payload = { baru: !O, username: F.username, nama: F.nama.trim(), alias: F.alias, role: F.role, aktif: F.aktif, version: F.version, izinTambahan: (F.ekstra || []).filter(p => R.indexOf(p) < 0),\n                    password: F.pwOn ? { mode: F.pwMode, nilai: F.pwMode === 'ketik' ? F.pwTyped : '' } : null };\n  busy(btn, true);\n  try {\n    const r = await call('users.simpan', payload);\n    closeSheet(); pakaiDaftarUser(r);\n    const target = { username: r.username, nama: F.nama.trim() };\n    if (r.passwordAcak) setTimeout(() => showTempPw(target, r.passwordAcak, O ? 'Password direset' : 'User dibuat'), 320);\n    else toast(!O ? `User ${r.username} dibuat. Wajib ganti password saat login pertama.` : F.pwOn ? 'Disimpan. Password baru wajib diganti saat login.' : 'Perubahan disimpan dan dicatat di Log.');\n  } catch (e) {\n    if (e.kode === 'SESI_HABIS' || e.kode === 'WAJIB_GANTI') return;\n    if (e.kode === 'KONFLIK') { await reloadUsers(); }\n    busy(btn, false); err(e.pesan || String(e));\n  }\n}\n\n/* ---------------- role & izin ---------------- */\nfunction viewRole() {\n  const base = {}; S.roles.roles.forEach(r => { base[r.role] = r.izin; });\n  const R = S.roleDraft || base, roles = Object.keys(base), dirty = !!S.roleDraft;\n  return `<div class=\"card\"><h2>Matriks izin<small>${roles.length} role · ${S.roles.katalog.length} izin</small><span class=\"sp\"></span><button class=\"btn sm\" id=\"addRole\">${ic('add', 's')}Role baru</button></h2>\n   <div class=\"tbl-wrap\"><table class=\"t matrix\"><thead><tr><th>Izin</th>${S.roles.roles.map(r => `<th>${esc(roleLabel(r.role))}<div class=\"dim\" style=\"font-size:10.5px;text-transform:none;letter-spacing:0\">${r.jumlahUser} user aktif</div></th>`).join('')}</tr></thead><tbody>\n   ${S.roles.katalog.map(([p, d]) => `<tr><td><span class=\"mono\" style=\"font-size:12px\">${p}</span><div class=\"muted\" style=\"font-size:12px\">${esc(d)}</div></td>${roles.map(r => { const on = R[r].indexOf(p) >= 0, orig = base[r].indexOf(p) >= 0; return `<td style=\"${dirty && on !== orig ? 'background:var(--accent-bg)' : ''}\"><input type=\"checkbox\" class=\"chk\" data-perm=\"${esc(r)}|${p}\" aria-label=\"${esc(r)} ${p}\" ${on ? 'checked' : ''}></td>`; }).join('')}</tr>`).join('')}\n   </tbody></table></div>\n   ${dirty ? `<div class=\"bulk\" style=\"margin-top:14px\"><b>Ada perubahan belum disimpan</b><span class=\"sp\"></span><button class=\"btn sm\" id=\"roleCancel\">Batal</button><button class=\"btn sm pri\" id=\"roleSave\">Simpan izin</button></div>` : ''}\n  </div>\n  <div class=\"note info\">${ic('shield', 's')}<span class=\"tx\">Setiap permintaan dicek izinnya di server, bukan hanya disembunyikan di layar. Permintaan tanpa izin ditolak dan tercatat sebagai <b>IZIN_DITOLAK</b> di Log. Perubahan izin berlaku pada permintaan berikutnya setiap user, tanpa login ulang.</span></div>`;\n}\nfunction rerenderRole() { const c = document.getElementById('content'); c.innerHTML = viewRole(); bindRole(); }\nfunction bindRole() {\n  $$('[data-perm]').forEach(c => c.onchange = () => {\n    const [role, p] = c.dataset.perm.split('|');\n    if (!S.roleDraft) { S.roleDraft = {}; S.roles.roles.forEach(r => { S.roleDraft[r.role] = r.izin.slice(); }); }\n    const l = S.roleDraft[role]; if (c.checked) l.push(p); else l.splice(l.indexOf(p), 1);\n    rerenderRole();\n  });\n  if ($('#roleCancel')) $('#roleCancel').onclick = () => { S.roleDraft = null; rerenderRole(); };\n  if ($('#roleSave')) $('#roleSave').onclick = async () => {\n    const btn = $('#roleSave'); busy(btn, true);\n    try {\n      const r = await call('roles.simpan', { peta: S.roleDraft });\n      toast(`${r.diubah} izin diubah. Berlaku di permintaan berikutnya.`);\n      S.roles = r.daftar; S.roleDraft = null;\n      if (r.me && JSON.stringify(r.me.izin) !== JSON.stringify(S.me.izin)) pakaiMe(r.me); else { S.me = r.me || S.me; rerenderRole(); }\n    }\n    catch (e) { busy(btn, false); modalGagal(e); }\n  };\n  $('#addRole').onclick = () => modal('Role baru', `<label class=\"of\"><span>Nama role</span><input class=\"inp mono\" id=\"rn\" placeholder=\"mis. KOORDINATOR\"></label><label class=\"of\"><span>Salin izin dari</span><select class=\"inp\" id=\"rc\"><option value=\"\">— tanpa izin —</option>${S.roles.roles.map(r => `<option>${esc(r.role)}</option>`).join('')}</select></label>`,\n    [{ l: 'Batal' }, { l: 'Buat', pri: true, fn: d => {\n      const nama = d.querySelector('#rn').value, dari = d.querySelector('#rc').value;\n      call('roles.buat', { nama, salinDari: dari }).then(r => { toast(`Role ${r.role} dibuat. Atur izinnya di tabel.`); S.roles = r.daftar; S.roleDraft = null; rerenderRole(); }).catch(modalGagal);\n    } }]);\n}\n\n/* ---------------- log ---------------- */\nfunction viewLog() {\n  const L = S.log, f = S.logF;\n  const sel = (id, lbl, opts, v) => `<select class=\"inp\" id=\"${id}\" aria-label=\"${lbl}\"><option value=\"\">${lbl}: semua</option>${opts.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;\n  const bln = b => new Date(b + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });\n  return `<div class=\"card\" style=\"display:flex;flex-direction:column;gap:14px\"><div class=\"row\">\n   <select class=\"inp\" id=\"lfb\" aria-label=\"Periode\"><option value=\"\">30 hari terakhir</option>${(L.daftarBulan || []).map(b => `<option value=\"${esc(b)}\" ${b === f.bulan ? 'selected' : ''}>${esc(bln(b))}</option>`).join('')}</select>\n   <div class=\"search\" style=\"max-width:260px\">${ic('search', 's')}<input id=\"lfq\" placeholder=\"Cari ID, nilai, catatan…\" value=\"${esc(f.q || '')}\"></div>\n   ${L.semua ? sel('lfu', 'User', L.users, f.user) : ''}${sel('lfa', 'Aksi', L.aksi, f.aksi)}${sel('lfr', 'Hasil', ['BERHASIL', 'GAGAL', 'DITOLAK'], f.hasil)}\n   <span class=\"sp\"></span><span class=\"muted tnum\">${L.entri.length < L.total ? `${L.entri.length} terbaru dari ${L.total}` : L.total + ' entri'}</span><button class=\"btn sm\" data-go2=\"sistem\">Kembali ke Sistem</button></div>\n   <div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th>Waktu</th><th>User</th><th>Aksi</th><th>Entitas</th><th>Detail</th><th>Hasil</th></tr></thead><tbody>\n   ${L.entri.map(l => `<tr><td class=\"tnum\" style=\"white-space:nowrap\">${esc(l.waktu)}</td><td class=\"mono\">${esc(l.user)}</td><td><span class=\"pill p-dim\">${esc(l.aksi)}</span></td><td>${esc(l.entitas)} <span class=\"mono\" style=\"font-size:12px\">${esc(l.id)}</span></td>\n     <td class=\"muted\">${l.field ? `<span class=\"mono\">${esc(l.field)}</span>: ${esc(l.lama)} → ${esc(l.baru)} ` : ''}${esc(l.catatan)}</td><td class=\"${l.hasil === 'BERHASIL' ? 'res-ok' : 'res-no'}\">${esc(l.hasil)}</td></tr>`).join('') || '<tr><td colspan=\"6\" class=\"muted\" style=\"text-align:center;padding:24px\">Tidak ada entri.</td></tr>'}\n   </tbody></table></div>\n   <div class=\"muted\" style=\"font-size:12px\">Log disimpan per bulan (file per tahun, tab per bulan) supaya tetap cepat. Log hanya bisa ditambah; tidak ada yang bisa mengubah atau menghapus entri, termasuk admin. Password tidak pernah dicatat.</div></div>`;\n}\nfunction bindLog() {\n  const q = document.getElementById('lfq'); let lt = null;\n  if (q) q.oninput = () => { clearTimeout(lt); lt = setTimeout(() => { S.logF.q = q.value; loadPage('log'); }, 500); };\n  [['lfb', 'bulan'], ['lfu', 'user'], ['lfa', 'aksi'], ['lfr', 'hasil']].forEach(([id, k]) => { const el = document.getElementById(id); if (el) el.onchange = () => { S.logF[k] = el.value; loadPage('log'); }; });\n}\n\n/* ---------------- sistem ---------------- */\nfunction viewSistem() {\n  const I = S.sistem, daftar = I.db.akses || [], akses = daftar.length;\n  return `<div class=\"grid g2\">\n   <div class=\"card\"><h2>${ic('db', 's')} Database</h2><dl class=\"kv\"><dt>File</dt><dd class=\"mono\">${esc(I.db.nama)}</dd><dt>Pemilik</dt><dd>${esc(I.akunFF) || 'akun FF'}</dd><dt>Akses file</dt><dd>${akses <= 2 ? '<span class=\"pill p-ok\">aman</span>' : '<span class=\"pill p-crit\">terlalu banyak</span>'} <span class=\"muted\" style=\"font-size:12px\">${akses} akun</span><div class=\"mono dim\" style=\"font-size:11.5px;margin-top:4px\">${daftar.map(esc).join('<br>')}</div></dd><dt>Versi aplikasi</dt><dd>${esc(I.app.versi)} (${esc(I.app.fase)})</dd><dt>Versi skema</dt><dd>v${esc(I.skemaDb)}</dd><dt>Dibuat</dt><dd>${esc(I.dibuat)}</dd></dl></div>\n   <div class=\"card\"><h2>${ic('check', 's')} Pemeriksaan kesehatan<span class=\"sp\"></span><button class=\"btn sm\" id=\"health\">Jalankan</button></h2><div id=\"hres\"><div class=\"muted\" style=\"font-size:13px\">Klik <b>Jalankan</b> untuk memeriksa database, skema, admin, role, config, dan akses file.</div></div></div>\n   <div class=\"card\"><h2>${ic('log', 's')} Arsip tahunan</h2><dl class=\"kv\"><dt>Pemicu bulanan</dt><dd>${I.arsip.pemicu ? '<span class=\"pill p-ok\">terpasang</span> <span class=\"muted\" style=\"font-size:12px\">tanggal 1 tiap bulan ±01.00</span>' : I.arsip.pemicu === null ? '<span class=\"pill p-crit\">izin belum lengkap</span> <span class=\"muted\" style=\"font-size:12px\">jalankan mintaIzin di editor</span>' : '<span class=\"pill p-warn\">belum terpasang</span>'}</dd>\n     <dt>Pindah setelah</dt><dd>${esc(I.arsip.setelahHari)} hari sejak CLOSE</dd><dt>Terakhir jalan</dt><dd>${esc(I.arsip.terakhir) || '<span class=\"muted\">belum pernah</span>'}</dd>\n     <dt>File arsip & log</dt><dd>${(I.db.files || []).map(f => `<div class=\"mono\" style=\"font-size:11.5px\">${esc(f.nama)} ${f.hilang ? '<span class=\"pill p-crit\">tidak bisa dibuka</span>' : f.akses.length > 2 ? '<span class=\"pill p-crit\">' + f.akses.length + ' akun</span>' : ''}</div>`).join('') || '<span class=\"muted\">belum ada</span>'}</dd></dl>\n    ${can('pengaturan.kelola') ? `<div class=\"row\" style=\"margin-top:12px\">${I.arsip.pemicu ? '' : '<button class=\"btn sm pri\" id=\"arsPemicu\">Pasang pemicu arsip</button>'}<button class=\"btn sm\" id=\"arsJalan\">Jalankan pindah arsip sekarang</button></div>` : ''}</div>\n   ${can('log.semua') ? `<div class=\"card\"><h2>${ic('log', 's')} Log audit</h2><p class=\"muted\" style=\"margin:0 0 12px\">Semua aksi tetap dicatat (login, perubahan, penolakan izin) di file <span class=\"mono\">SKM_LOG_&lt;tahun&gt;</span> sebagai bukti bila diperlukan. Untuk kerja harian, riwayat siapa mengubah apa ada di tab <b>Riwayat</b> setiap kontrak.</p><button class=\"btn sm\" data-go2=\"log\">Buka log audit</button></div>` : ''}\n   <div class=\"card\"><h2>Tab di database</h2><div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th>Tab</th><th class=\"num\">Baris data</th></tr></thead><tbody>${I.db.tabs.map(t => `<tr><td class=\"mono\">${esc(t.tab)}</td><td class=\"num\">${t.baris}</td></tr>`).join('')}</tbody></table></div>\n    <div class=\"muted\" style=\"font-size:12px;margin-top:8px\">Tab baru ditambahkan otomatis oleh migrasi. Log ada di file SKM_LOG_&lt;tahun&gt;; kontrak lama di SKM_ARSIP_&lt;tahun&gt;.</div></div>\n   <div class=\"card\"><h2>Riwayat migrasi</h2><div class=\"tl\">${I.riwayat.slice().reverse().map(e => `<div class=\"e\"><span class=\"b\"></span><span class=\"w\">${esc(e.waktu)}</span><span><b>v${e.dari} → v${e.ke}</b> · ${esc(e.oleh)}<br><span class=\"muted\" style=\"font-size:12px\">${esc(e.langkah.join(' · '))}</span></span></div>`).join('')}</div>\n    <div class=\"muted\" style=\"font-size:12px;margin-top:8px\">Migrasi hanya menambah tab/kolom, tidak pernah menghapus data.</div></div>\n   <div class=\"card\" style=\"grid-column:1/-1\"><h2>Config</h2><div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th>Key</th><th>Nilai</th><th>Arti</th><th></th></tr></thead><tbody>${I.config.map(c => `<tr><td class=\"mono\" style=\"font-size:12px\">${esc(c.key)}</td><td><input class=\"inp\" data-cfg=\"${esc(c.key)}\" value=\"${esc(c.nilai)}\" aria-label=\"${esc(c.key)}\" style=\"max-width:240px\" ${can('pengaturan.kelola') ? '' : 'disabled'}></td><td class=\"muted\" style=\"font-size:12.5px\">${esc(c.ket)}</td><td>${can('pengaturan.kelola') ? `<button class=\"btn sm\" data-cfgsave=\"${esc(c.key)}\">Simpan</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>\n  </div>`;\n}\nfunction bindSistem() {\n  $('#health').onclick = async () => {\n    const btn = $('#health'); busy(btn, true, 'Memeriksa…');\n    try { const r = await call('sistem.cek'); $('#hres').innerHTML = r.hasil.map(h => `<div class=\"check\"><span class=\"d ${h.ok ? 'y' : ''}\" style=\"${h.ok ? '' : 'background:var(--crit);color:#fff'}\">${h.ok ? '✓' : '!'}</span><span>${esc(h.nama)}${h.catatan ? `<br><span class=\"muted\" style=\"font-size:12px\">${esc(h.catatan)}</span>` : ''}</span></div>`).join(''); toast(`Pemeriksaan selesai: ${r.hasil.filter(h => h.ok).length} dari ${r.hasil.length} OK.`); }\n    catch (e) { gagal(e); } finally { busy(btn, false); }\n  };\n  if ($('#arsPemicu')) $('#arsPemicu').onclick = async () => { const b = $('#arsPemicu'); busy(b, true); try { const r = await call('arsip.pemicu'); toast(r.aktif ? 'Pemicu arsip bulanan terpasang.' : 'Pemicu belum terpasang.'); loadPage('sistem'); } catch (e) { busy(b, false); modalGagal(e); } };\n  if ($('#arsJalan')) $('#arsJalan').onclick = async () => { const b = $('#arsJalan'); busy(b, true, 'Memindahkan…'); try { const r = await call('arsip.jalankan'); toast(r.dipindah ? `${r.dipindah} kontrak dipindah ke arsip${r.sisa ? ', ' + r.sisa + ' sisa (jalankan lagi)' : ''}.` : 'Tidak ada kontrak yang perlu dipindah.'); if (r.dipindah) muatUlangDiam(); loadPage('sistem'); } catch (e) { busy(b, false); modalGagal(e); } };\n  $$('[data-cfgsave]').forEach(b => b.onclick = async () => {\n    const key = b.dataset.cfgsave, nilai = document.querySelector(`[data-cfg=\"${key}\"]`).value; busy(b, true);\n    try { const r = await call('config.simpan', { key, nilai }); toast(r.berubah ? `${key} disimpan.` : 'Tidak ada perubahan.'); S.app = Object.assign(S.app, r.app); }\n    catch (e) { modalGagal(e); } finally { busy(b, false); }\n  });\n}\nfunction viewDenied(pesan) {\n  return `<div class=\"card denied\"><div class=\"big\">${ic('shield')}</div><h2 style=\"margin:0;font-size:20px\">Anda tidak punya izin untuk halaman ini</h2>\n  <p class=\"muted\" style=\"margin:0;max-width:52ch\">${esc(pesan)} Kejadian ini tercatat di Log.</p><button class=\"btn\" data-go2=\"beranda\">Kembali ke beranda</button></div>`;\n}\n\n/* ---------------- modal & toast ---------------- */\nfunction modal(title, body, acts) {\n  const d = document.createElement('div'); d.className = 'scrim';\n  d.innerHTML = `<div class=\"modal\" role=\"dialog\" aria-modal=\"true\"><h3>${title}</h3>${body}<div class=\"acts\">${acts.map((a, i) => `<button class=\"btn ${a.pri ? 'pri' : ''}\" data-a=\"${i}\">${a.l}</button>`).join('')}</div></div>`;\n  document.getElementById('overlay-root').appendChild(d);\n  const close = () => { d.classList.add('closing'); setTimeout(() => d.remove(), 200); };\n  // jendela berisi isian: klik di luar tidak menutup; Esc/Batal minta konfirmasi bila isian sudah diubah (C12)\n  const isian = () => [...d.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([data-bebas]),select:not([data-bebas]),textarea')].map(x => x.value).join('\\u0001');\n  const awal = isian(), adaIsian = !!d.querySelector('input:not([data-bebas]),select:not([data-bebas]),textarea'), berubah = () => adaIsian && isian() !== awal;\n  d._close = () => { if (berubah() && !confirm('Isian di jendela ini belum disimpan. Tutup dan buang isian?')) return; close(); };\n  d.addEventListener('click', e => {\n    if (e.target === d) { if (adaIsian) { const m = d.querySelector('.modal'); m.classList.remove('goyang'); void m.offsetWidth; m.classList.add('goyang'); } else close(); return; }\n    const b = e.target.closest('[data-a]'); if (!b) return;\n    const a = acts[+b.dataset.a];\n    if (!a.fn && !a.pri && berubah() && !confirm('Isian di jendela ini belum disimpan. Tutup dan buang isian?')) return;\n    if (!a.fn || a.fn(d) !== false) close();\n  });\n  setTimeout(() => { const f = d.querySelector('input:not([disabled]),select,.btn.pri'); if (f) f.focus(); }, 60);\n}\nlet toastT;\nfunction toast(m, isErr) {\n  const old = document.querySelector('.toast'); if (old) old.remove();\n  const t = document.createElement('div'); t.className = 'toast' + (isErr ? ' err' : ''); t.setAttribute('role', 'status');\n  t.innerHTML = ic(isErr ? 'warn' : 'check', 's') + '<span>' + esc(m) + '</span>'; document.body.appendChild(t);\n  clearTimeout(toastT); toastT = setTimeout(() => t.remove(), isErr ? 6000 : 3400);\n}\ndocument.addEventListener('keydown', e => {\n  if (e.key !== 'Escape') return;\n  if (document.querySelector('.menu')) { closeMenu(); return; }\n  const m = [...document.querySelectorAll('#overlay-root .scrim:not(.closing)')].pop(); if (m) { m._close(); return; }\n  if (document.getElementById('kform-root')) { tutupKFormTanya(); return; }\n  if (S.drawer) { closeDrawer(); return; }\n  closeSheet();\n});\ndocument.addEventListener('click', () => { closeMenu(); const s = $('#side'); if (s) s.classList.remove('open'); });\nwindow.addEventListener('resize', closeMenu);\n\n\n/* ================= F2 · data aktif di browser, antrean simpan, tarik perubahan (§4.4) ================= */\nconst D = { siap: false, memuat: null, seq: 0, base: {}, view: {}, antre: [], kirim: false, refRaw: null, ref: null, cfg: {}, users: [], hariIni: '',\n            tersimpan: 0, terakhirTarik: 0, gagalKirim: 0, flash: {}, tempN: 0, dibuka: {}, petaTemp: {} };\n\nconst pad2 = n => (n < 10 ? '0' : '') + n;\nfunction sekarangStr() { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); }\nfunction hariIniStr() { return sekarangStr().slice(0, 10); }\nfunction agingBatas() { const a = String(D.cfg.AGING_BATAS || '7,14,30').split(',').map(Number); return a.length === 3 && a.every(isFinite) ? a : [7, 14, 30]; }\n\nfunction terimaRef(refRaw, cfg, users, targets) {\n  if (refRaw) { D.refRaw = refRaw; D.ref = KD.siapkanRef(refRaw); }\n  if (cfg) D.cfg = cfg;\n  if (users) D.users = users;\n  if (targets) D.targets = targets;\n  if (arguments[4] !== undefined) D.antrianBaru = arguments[4];\n}\nfunction dariKompak(t) { return (t.r || []).map(r => { const o = {}; t.c.forEach((c, i) => { o[c] = r[i]; }); return o; }); }\nfunction bundleDariSnapshot(tabs) {\n  const m = {};\n  dariKompak(tabs.Kontrak).forEach(k => { m[k.KontrakID] = { k, bast: [], order: [], kend: [], alias: [] }; });\n  [['BAST', 'bast'], ['OrderInternal', 'order'], ['Kendala', 'kend'], ['KontrakAlias', 'alias']].forEach(([tab, key]) => {\n    if (tabs[tab]) dariKompak(tabs[tab]).forEach(r => { if (m[r.KontrakID]) m[r.KontrakID][key].push(r); });\n  });\n  return m;\n}\nfunction ctxKlien(a) {\n  return { user: S.me.username, nama: S.me.nama, alias: S.me.alias || '', now: (a && a.now) || sekarangStr(), ref: D.ref, cfg: D.cfg, izin: S.me.izin || [],\n           idKontrak: () => (a && a.kid) || ('K-BARU-' + (++D.tempN)) };\n}\nfunction hitungView(kid) {\n  let b = D.base[kid] ? D.base[kid] : null, ada = false;\n  D.antre.forEach(a => {\n    if (a.kid !== kid) return;\n    try { b = KD.jalankan(a.op, b, a.data, ctxKlien(a)).bundle; a.err = null; ada = true; } catch (e) { a.err = e; }\n  });\n  if (b) D.view[kid] = ada ? b : D.base[kid]; else delete D.view[kid];\n}\nfunction hitungSemuaView() { D.view = {}; Object.keys(D.base).forEach(k => { D.view[k] = D.base[k]; }); new Set(D.antre.map(a => a.kid)).forEach(hitungView); }\nconst semuaKontrak = () => Object.values(D.view);\nconst idAsli = kid => D.petaTemp[kid] || kid;\nconst kontrak = kid => D.view[kid] || D.view[D.petaTemp[kid]] || null;\n\n/** Terapkan entri feed perubahan ke data dasar. Mengembalikan {orangLain[], muatUlang, muatRef}. */\nfunction terapkanFeed(entri) {\n  const out = { orangLain: [], muatUlang: false, muatRef: false };\n  (entri || []).forEach(e => {\n    if (e.muatUlang) out.muatUlang = true;\n    if (e.muatRef) out.muatRef = true;\n    (e.bundle ? [e.bundle] : (e.bundles || [])).forEach(b => {\n      const kid = b.k.KontrakID, lama = D.base[kid];\n      if (lama && Number(lama.k.Version) > Number(b.k.Version)) return;\n      D.base[kid] = b;\n      if (b.k.UpdatedBy && S.me && b.k.UpdatedBy !== S.me.username && (!lama || lama.k.Version !== b.k.Version)) { out.orangLain.push(b); D.flash[kid] = Date.now(); }\n    });\n  });\n  return out;\n}\n/** Pasang hasil data.muat (atau data yang ikut di boot). */\nfunction pasangData(r) {\n  terimaRef(r.ref, r.cfg, r.users, r.targets, r.antrianBaru);\n  D.base = bundleDariSnapshot(r.snap.tabs); D.seq = r.snap.seq; D.hariIni = r.hariIni || hariIniStr();\n  if (r.feed && !r.feed.muatUlang) { terapkanFeed(r.feed.entri); D.seq = r.feed.seq; }\n  hitungSemuaView(); D.siap = true; D.terakhirTarik = Date.now();\n  return !!(r.feed && r.feed.muatUlang);\n}\n/** Muat data aktif. tampil=true memunculkan layar progres (saat aplikasi dibuka). pre = data yang sudah ikut di boot. */\nfunction muatData(tampil, pre) {\n  if (D.memuat) return D.memuat;\n  if (pre) { const ulang = pasangData(pre); jadwalTarik(); syncChip(); return ulang ? muatUlangDiam() : Promise.resolve(); }\n  const ov = tampil ? layarProgres('Memuat data aktif', ['Menghubungi server', 'Kontrak aktif', 'BAST, SO/MI, kendala', 'Siap: daftar, filter, cari & detail kini instan']) : null;\n  if (ov) ov.langkah(0);\n  D.memuat = call('data.muat').then(r => {\n    if (ov) ov.langkah(1, 'Kontrak aktif · ' + r.snap.tabs.Kontrak.r.length.toLocaleString('id-ID') + ' kontrak');\n    const ulang = pasangData(r);\n    if (ov) { ov.langkah(3); ov.selesai(); }\n    jadwalTarik(); syncChip();\n    if (ulang) return muatUlangDiam();\n  }).catch(e => { if (ov) ov.selesai(); throw e; }).finally(() => { D.memuat = null; });\n  return D.memuat;\n}\n\n/* ---------- tarik perubahan dari anggota tim lain ---------- */\nlet tarikT = null;\nfunction jadwalTarik() {\n  clearTimeout(tarikT);\n  const det = Math.max(15, Number(D.cfg.SINKRON_KLIEN_DETIK) || 30);\n  tarikT = setTimeout(() => { if (!S.me) return; if (document.hidden) { jadwalTarik(); return; } tarik().finally(jadwalTarik); }, det * 1000);\n}\ndocument.addEventListener('visibilitychange', () => { if (!document.hidden && D.siap && S.me && Date.now() - D.terakhirTarik > 20000) tarik().finally(jadwalTarik); });\nasync function tarik(diam) {\n  if (!D.siap || !S.me) return;\n  let r;\n  try { r = await call('data.perubahan', { sejak: D.seq }); } catch (e) { return; }\n  D.terakhirTarik = Date.now();\n  if (r.hariIni) D.hariIni = r.hariIni;\n  if (r.notifSeq !== undefined && r.notifSeq !== S.notifSeq) { S.notifSeq = r.notifSeq; muatNotif(); }\n  if (r.muatUlang) { await muatUlangDiam(); return; }\n  const hasil = terapkanFeed(r.entri), diubahOrangLain = hasil.orangLain, perluRef = hasil.muatRef, perluMuat = hasil.muatUlang;\n  D.seq = r.seq;\n  if (perluMuat) { await muatUlangDiam(); return; }\n  if (perluRef) { try { const x = await call('data.ref'); terimaRef(x.ref, x.cfg, x.users, x.targets, x.antrianBaru); if (S.page === 'beranda' || S.page === 'perhatian') segarkanTampilan(); } catch (e) { /* coba lagi nanti */ } }\n  if ((r.entri || []).length) {\n    hitungSemuaView();\n    segarkanTampilan();\n    if (!diam && diubahOrangLain.length) {\n      const b = diubahOrangLain[0], nama = namaUser(b.k.UpdatedBy);\n      toast(diubahOrangLain.length === 1 ? `${nama} mengubah ${b.k.KontrakID}. Tampilan diperbarui otomatis.` : `${diubahOrangLain.length} kontrak diubah anggota tim lain. Tampilan diperbarui otomatis.`);\n    }\n  }\n  syncChip();\n}\nasync function muatUlangDiam() {\n  try {\n    const r = await call('data.muat');\n    pasangData(r);\n    segarkanTampilan();\n  } catch (e) { /* coba lagi pada tarikan berikutnya */ }\n}\nfunction namaUser(u) { const x = D.users.find(z => z.username === u); return x ? (x.alias || x.nama || u) : u; }\n\n/* ---------- antrean simpan (optimis) ---------- */\n/** Jalankan operasi: tampilan langsung berubah, server menyusul di latar. Mengembalikan false bila ditolak aturan. */\nfunction jalankanOp(op, kid, data, opt) {\n  opt = opt || {};\n  const a = { id: Math.random().toString(36).slice(2), op, kid, data: KD.salin(data || {}), now: sekarangStr() };\n  if (op === 'kontrak.buat') { a.kid = 'K-BARU-' + (++D.tempN); a.data.KontrakID = a.kid; a.tempKid = a.kid; }\n  try { KD.jalankan(op, op === 'kontrak.buat' ? null : kontrak(a.kid), a.data, ctxKlien(a)); }\n  catch (e) { if (opt.lempar) throw e; modalGagal({ kode: e.kode, pesan: e.message }); return false; }\n  D.antre.push(a);\n  hitungView(a.kid);\n  syncChip(); segarkanTampilan();\n  prosesAntre();\n  return a.kid;\n}\nfunction gantiTemp(temp, real) {\n  D.petaTemp[temp] = real;\n  D.antre.forEach(a => { if (a.kid === temp) { a.kid = real; a.data = JSON.parse(JSON.stringify(a.data).split(temp).join(real)); } });\n  delete D.view[temp];\n  if (S.drawer === temp) S.drawer = real;\n  if (S.sel && S.sel.has(temp)) { S.sel.delete(temp); S.sel.add(real); }\n}\nasync function prosesAntre() {\n  if (D.kirim || !D.antre.length || !S.me) return;\n  D.kirim = true; syncChip();\n  const a = D.antre[0], b0 = D.base[a.kid];\n  try {\n    const kirimData = KD.salin(a.data); delete kirimData.KontrakID;\n    const r = await call('kontrak.op', { op: a.op, kid: a.op === 'kontrak.buat' ? '' : a.kid, versi: b0 ? b0.k.Version : '', tempKid: a.tempKid || '',\n      bundle: b0 ? { bast: b0.bast, order: b0.order, kend: b0.kend, alias: b0.alias } : null, data: kirimData });\n    D.antre.shift(); D.gagalKirim = 0;\n    const real = r.bundle.k.KontrakID;\n    if (a.op === 'kontrak.buat') { gantiTemp(a.kid, real); }\n    D.base[real] = r.bundle;\n    hitungView(real);\n    D.tersimpan = Date.now();\n  } catch (e) {\n    if ((e.kode === 'JARINGAN' || e.kode === 'SIBUK') && D.gagalKirim < 6) {\n      D.gagalKirim++; D.kirim = false; syncChip();\n      setTimeout(prosesAntre, Math.min(30000, 2000 * Math.pow(2, D.gagalKirim)));\n      return;\n    }\n    D.antre.shift(); D.gagalKirim = 0;\n    hitungView(a.kid);\n    if (e.kode !== 'SESI_HABIS') {\n      modal('Perubahan tidak tersimpan', `<div class=\"note crit\">${ic('warn', 's')}<span class=\"tx\">${esc(e.pesan || String(e))}</span></div><div class=\"muted\" style=\"font-size:12.5px\">Tampilan dikembalikan ke data terakhir di server.</div>`, [{ l: 'Mengerti', pri: true }]);\n      if (e.kode === 'KONFLIK' || e.kode === 'DI_ARSIP') tarik(true);\n    }\n  }\n  D.kirim = false;\n  syncChip(); segarkanTampilan();\n  if (D.antre.length) prosesAntre();\n}\nwindow.addEventListener('beforeunload', e => { if (D.antre.length) { e.preventDefault(); e.returnValue = ''; } });\n\n/* ---------- tanda simpan/sinkron di bilah atas ---------- */\nfunction syncChip() {\n  const el = document.getElementById('syncChip'); if (!el) return;\n  if (!D.siap) { el.hidden = true; return; }\n  el.hidden = false;\n  const n = D.antre.length, now = Date.now();\n  if (n) { el.className = 'syncchip busy'; el.innerHTML = `<span class=\"bspin\"></span>Menyimpan ${n} perubahan…`; return; }\n  if (D.gagalKirim) { el.className = 'syncchip warn'; el.innerHTML = `${ic('warn', 's')}Mencoba lagi…`; return; }\n  if (now - D.tersimpan < 8000) { el.className = 'syncchip ok'; el.innerHTML = `${ic('check', 's')}Tersimpan ${new Date(D.tersimpan).toTimeString().slice(0, 5)}`; return; }\n  const d = Math.round((now - D.terakhirTarik) / 1000);\n  el.className = 'syncchip'; el.innerHTML = `<span class=\"pulse\"></span>Data terbaru · ${d < 10 ? 'baru saja' : d < 120 ? d + ' dtk lalu' : Math.round(d / 60) + ' mnt lalu'}`;\n}\nsetInterval(syncChip, 5000);\nfunction infoSync() {\n  modal('Cara data tersimpan', `<div style=\"display:grid;gap:10px\">\n   <div class=\"note info\">${ic('sync', 's')}<span class=\"tx\"><b>Data kontrak aktif ada di browser</b> sejak aplikasi dibuka, jadi daftar, filter, cari, dan detail langsung tampil tanpa menunggu server.</span></div>\n   <div class=\"note info\">${ic('check', 's')}<span class=\"tx\"><b>Setiap perubahan langsung tampil</b>, lalu disimpan ke server di latar (±3–4 dtk). Tanda di bilah atas: <i>Menyimpan…</i> → <i>Tersimpan</i>. Bila ditolak (mis. bentrok dengan perubahan orang lain), tampilan dikembalikan dan muncul pesan.</span></div>\n   <div class=\"note info\">${ic('person', 's')}<span class=\"tx\"><b>Perubahan anggota tim lain</b> masuk otomatis tiap ±${Number(D.cfg.SINKRON_KLIEN_DETIK) || 30} detik.</span></div>\n   <div class=\"muted\" style=\"font-size:12px\">Jangan tutup tab saat tanda <i>Menyimpan…</i> masih tampil; browser akan mengingatkan.</div></div>`,\n   [{ l: 'Tarik sekarang', fn: () => { tarik(); } }, { l: 'Mengerti', pri: true }]);\n}\n\n/* ---------- layar progres ---------- */\nfunction layarProgres(judul, langkah) {\n  const ov = document.createElement('div'); ov.className = 'loadov';\n  ov.innerHTML = `<div class=\"loadbox\" role=\"status\" aria-live=\"polite\"><div class=\"uic big\">${ic('sync')}</div><h3>${esc(judul)}</h3><ol class=\"lsteps\">${langkah.map(l => `<li>${esc(l)}</li>`).join('')}</ol></div>`;\n  document.body.appendChild(ov);\n  const li = [...ov.querySelectorAll('li')];\n  return {\n    el: ov,\n    langkah(i, teks) { li.forEach((x, j) => { x.className = j < i ? 'done' : j === i ? 'on' : ''; }); if (teks && li[i]) li[i].textContent = teks; },\n    selesai() { li.forEach(x => { x.className = 'done'; }); ov.classList.add('out'); setTimeout(() => ov.remove(), REDUCED ? 0 : 450); }\n  };\n}\n\n/* ---------- unduh file dari base64 ---------- */\nfunction unduhBase64(nama, b64, mime) {\n  const bin = atob(b64), u = new Uint8Array(bin.length);\n  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);\n  const url = URL.createObjectURL(new Blob([u], { type: mime || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));\n  const a = document.createElement('a'); a.href = url; a.download = nama; document.body.appendChild(a); a.click();\n  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);\n}\n\n/* ================= Pembaca .xlsx tanpa pustaka luar (jaringan kantor memblokir CDN, §4.1) =================\n * File .xlsx = zip berisi XML. Zip dibaca manual, isi dideflate dengan DecompressionStream bawaan browser,\n * lalu XML dibaca dengan DOMParser. Hasil: [{nama, aoa}] (baris pertama = header). Angka tetap angka (tanggal = nomor seri Excel).\n */\nconst XLSXR = (function () {\n  const td = new TextDecoder();\n  async function inflate(u8) {\n    if (typeof DecompressionStream === 'undefined') throw new Error('Browser ini belum bisa membaca file Excel. Pakai Chrome atau Edge versi terbaru.');\n    const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));\n    return new Uint8Array(await new Response(s).arrayBuffer());\n  }\n  function daftarZip(buf) {\n    const dv = new DataView(buf), n = buf.byteLength;\n    let eocd = -1;\n    for (let i = n - 22; i >= Math.max(0, n - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }\n    if (eocd < 0) throw new Error('File ini bukan .xlsx. Simpan ulang dari Excel sebagai \"Excel Workbook (.xlsx)\".');\n    const jumlah = dv.getUint16(eocd + 10, true), out = {};\n    let p = dv.getUint32(eocd + 16, true);\n    for (let k = 0; k < jumlah; k++) {\n      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('Isi file .xlsx rusak.');\n      const metode = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);\n      out[td.decode(new Uint8Array(buf, p + 46, nlen))] = { metode, csize, off };\n      p += 46 + nlen + xlen + clen;\n    }\n    return out;\n  }\n  async function bacaEntri(buf, e) {\n    if (!e) return null;\n    const dv = new DataView(buf), nlen = dv.getUint16(e.off + 26, true), xlen = dv.getUint16(e.off + 28, true);\n    const data = new Uint8Array(buf, e.off + 30 + nlen + xlen, e.csize);\n    if (e.metode === 0) return td.decode(data);\n    if (e.metode === 8) return td.decode(await inflate(data));\n    throw new Error('Kompresi file .xlsx tidak didukung.');\n  }\n  const xml = s => new DOMParser().parseFromString(s, 'application/xml');\n  const tag = (el, n) => [...el.getElementsByTagNameNS('*', n)];\n  function kolom(ref) { const m = /^([A-Z]+)/.exec(ref || ''); if (!m) return -1; let n = 0; for (const ch of m[1]) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; }\n  function teks(si) { return tag(si, 't').map(t => t.textContent).join(''); }\n\n  async function baca(arrayBuffer) {\n    const z = daftarZip(arrayBuffer);\n    const wb = xml(await bacaEntri(arrayBuffer, z['xl/workbook.xml']) || '<x/>');\n    const rels = xml(await bacaEntri(arrayBuffer, z['xl/_rels/workbook.xml.rels']) || '<x/>'), target = {};\n    tag(rels, 'Relationship').forEach(r => { let t = r.getAttribute('Target') || ''; t = t.replace(/^\\//, ''); target[r.getAttribute('Id')] = t.indexOf('xl/') === 0 ? t : 'xl/' + t; });\n    const ssTxt = await bacaEntri(arrayBuffer, z['xl/sharedStrings.xml']), shared = ssTxt ? tag(xml(ssTxt), 'si').map(teks) : [];\n    const out = [];\n    for (const sh of tag(wb, 'sheet')) {\n      const rid = sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');\n      const path = target[rid]; if (!path || !z[path]) continue;\n      const doc = xml(await bacaEntri(arrayBuffer, z[path])), aoa = [];\n      tag(doc, 'row').forEach(row => {\n        const ri = Number(row.getAttribute('r')) - 1, arr = [];\n        tag(row, 'c').forEach((c, idx) => {\n          const ci = c.getAttribute('r') ? kolom(c.getAttribute('r')) : idx, t = c.getAttribute('t') || 'n', v = tag(c, 'v')[0];\n          let val = '';\n          if (t === 's') val = v ? (shared[Number(v.textContent)] || '') : '';\n          else if (t === 'inlineStr') val = tag(c, 'is').map(teks).join('');\n          else if (t === 'str' || t === 'e') val = v ? v.textContent : '';\n          else if (t === 'b') val = v ? v.textContent === '1' : '';\n          else val = v && v.textContent !== '' ? Number(v.textContent) : '';\n          arr[ci] = val;\n        });\n        for (let i = 0; i < arr.length; i++) if (arr[i] === undefined) arr[i] = '';\n        aoa[isFinite(ri) && ri >= 0 ? ri : aoa.length] = arr;\n      });\n      for (let i = 0; i < aoa.length; i++) if (!aoa[i]) aoa[i] = [];\n      out.push({ nama: sh.getAttribute('name'), aoa });\n    }\n    return out;\n  }\n  return { baca };\n})();\n\n/* ================= F2 · Kontrak: daftar, kontrak lama (arsip), panel detail, form ================= */\nObject.assign(S, { sel: new Set(), kf: { q: '', st: 'OPEN', quick: '', tahap: '', ku: '', pic: '', pop: '', seg: '', cust: '', uic: '' }, batas: 200, drawer: null, dtab: 'detail', dlist: [],\n                   lama: null, arsQ: '', arsHasil: null, arsMemuat: false, riw: {}, prog: {}, updDraft: {}, updT: null, abaikanBlur: false });\n\n/* ---------- penyaji kecil ---------- */\n// rp() dari icons.js\nconst T = kode => (D.ref && D.ref.T[kode]) || null;\nconst labelTahap = kode => (T(kode) || {}).Label || kode || '—';\nconst labelKendala = kode => ((D.ref && D.ref.KD[kode]) || {}).Label || kode;\nconst custName = k => k.EndCustomer || k.NamaPelanggan || '(nama belum diisi)';\nconst jc = k => KD.jenisCustomer(k.NamaPelanggan, k.EndCustomer);\nfunction tahapPill(kode) { if (!kode) return '<span class=\"pill p-dim\">Belum ada BAST</span>'; const t = T(kode); return `<span class=\"pill ${t && t.Penutup ? 'p-ok' : 'p-acc'}\"><span class=\"dot\"></span>${esc(labelTahap(kode))}</span>`; }\nfunction kuChip(b) {\n  const p = KD.evalPush(b, D.ref), k = p.kondisi;\n  const c = k === 'CLOSE' ? 'p-ok' : k.indexOf('KENDALA') === 0 ? 'p-crit' : k === 'BELUM_ADA_BAST' ? 'p-dim' : 'p-info';\n  return `<span class=\"ku ${c}\" title=\"${esc(KD.updateSI(b, D.ref))}\">${esc(p.nilai)}${p.detil ? ' <span class=\"kud\">; ' + esc(p.detil.length > 40 ? p.detil.slice(0, 40) + '…' : p.detil) + '</span>' : ''}</span>`;\n}\nfunction statusPill(b) {\n  const s = KD.statusKontrak(b, D.ref);\n  if (KD.bool(b.k.Arsip)) return '<span class=\"pill p-dim\">Diarsipkan</span>';\n  if (s.status === 'CLOSE') return '<span class=\"pill p-ok\"><span class=\"dot\"></span>CLOSE</span>';\n  if (s.menunggu) return '<span class=\"pill p-warn\"><span class=\"dot\"></span>Menunggu BAST lanjutan</span>';\n  const h = hitungBast(b);\n  if (h.close > 0) return `<span class=\"pill p-info\" title=\"${h.close} dari ${h.n} BAST sudah close\"><span class=\"dot\"></span>Parsial ${h.close}/${h.n} close</span>`;\n  return '<span class=\"pill p-dim\">OPEN</span>';\n}\nfunction custPill(k) { const j = jc(k); return `<span class=\"pill ${j === 'DIRECT' ? 'p-dim' : j === 'INDIRECT' ? 'p-vio' : 'p-warn'}\">${KD.LABEL_JC[j]}</span>`; }\nfunction avatarPic(n, sm) { return n ? `<span class=\"av ${sm ? 'sm' : ''}\">${esc(String(n)[0].toUpperCase())}</span>` : `<span class=\"av none ${sm ? 'sm' : ''}\">?</span>`; }\nfunction bottleneck(b) {\n  const o = KD.bastOpen(b, D.ref);\n  o.sort((x, y) => (T(x.KodeTahap) || { Urutan: 999 }).Urutan - (T(y.KodeTahap) || { Urutan: 999 }).Urutan);\n  return o[0] || null;\n}\nfunction agingKontrak(b) { const x = bottleneck(b); return x ? KD.hariSejak(x.TglTahapMulai, D.hariIni || hariIniStr()) : null; }\nfunction ageChip(h, batas) { if (h === null || h === undefined) return '<span class=\"dim\">—</span>'; const bk = KD.bucket(h, agingBatas()); return `<span class=\"age a-${bk}\" title=\"Hari di tahap sekarang. Aging terus bertambah${batas ? '; batas tahap ' + batas + ' hari' : ''}.\">${h} hr</span>`; }\nconst picList = () => D.users.filter(u => u.aktif && u.alias).map(u => u.alias).sort((a, b) => a.localeCompare(b));\n/** \"15968600\" → \"15.968.600\" (teks lain dibiarkan). */\nfunction ribuan(x) { const s = String(x == null ? '' : x).trim(); return /^\\d+$/.test(s) ? Number(s).toLocaleString('id-ID') : s; }\nfunction opsi(list, val, kosong) { return (kosong !== undefined ? `<option value=\"\">${esc(kosong)}</option>` : '') + list.map(o => { const v = typeof o === 'string' ? o : o[0], l = typeof o === 'string' ? o : o[1]; return `<option value=\"${esc(v)}\" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`; }).join(''); }\nconst aktifRef = list => (list || []).filter(x => x.Aktif);\nconst tandai = (t, q) => { const i = String(t).toLowerCase().indexOf(q.toLowerCase()); return i < 0 || !q ? esc(t) : esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length)); };\nconst SUMBER_ALIAS = { KOREKSI: 'koreksi nomor', ANTRIAN: 'dialiaskan dari Antrian', UPLOAD: 'dari upload Excel' };\n\n/* ---------- filter & pencarian (di browser, §4.4) ---------- */\nfunction aliasCocok(b, q) {\n  if (!q || !(b.alias || []).length) return null;\n  const ql = q.toLowerCase(), qn = KD.normKey(q), k = b.k;\n  if ((k.NoKontrak + ' ' + k.NamaPelanggan + ' ' + k.EndCustomer + ' ' + k.JudulKontrak + ' ' + k.KontrakID).toLowerCase().indexOf(ql) >= 0) return null;\n  return b.alias.find(a => String(a.NoAsli).toLowerCase().indexOf(ql) >= 0 || (qn.length >= 4 && String(a.AliasNorm).indexOf(qn) >= 0)) || null;\n}\nfunction cocokCari(b, q) {\n  const k = b.k, ql = q.toLowerCase(), qn = KD.normKey(q);\n  if ((k.NoKontrak + ' ' + k.NamaPelanggan + ' ' + k.EndCustomer + ' ' + k.JudulKontrak + ' ' + k.KontrakID + ' ' + k.PIC).toLowerCase().indexOf(ql) >= 0) return true;\n  if (qn.length >= 4 && String(k.NoKontrakNorm).indexOf(qn) >= 0) return true;\n  if (KD.hidup(b.order).some(o => String(o.NoOrder).toLowerCase().indexOf(ql) >= 0)) return true;\n  return !!aliasCocok(b, q);\n}\nconst QUICK = [\n  ['kend', 'Ada kendala', b => KD.kendalaAktif(b).length > 0],\n  ['lewat', 'Lewat batas aging', b => KD.bastOpen(b, D.ref).some(x => { const h = KD.hariSejak(x.TglTahapMulai, D.hariIni); return h !== null && h > ((T(x.KodeTahap) || {}).BatasAgingHari || 14); })],\n  ['nopic', 'Tanpa PIC', b => !b.k.PIC],\n  ['kurang', 'Data belum lengkap', b => KD.fieldKurang(b, D.cfg).length > 0],\n  ['parsial', 'Parsial', b => KD.hidup(b.bast).length > 1 || KD.statusKontrak(b, D.ref).menunggu],\n  ['noupd', 'Belum ada update detil', b => !KD.t(b.k.UpdateDetil)]\n];\n/** Jumlah BAST close & total (BAST yang dihapus tidak dihitung). */\nfunction hitungBast(b) { const l = KD.hidup(b.bast); return { n: l.length, close: l.filter(x => KD.bastClose(x, D.ref)).length }; }\n/** Parsial berjalan: kontrak masih OPEN tetapi sudah ada BAST yang close (C10). */\nconst parsialJalan = b => { const h = hitungBast(b); return b.k.StatusKontrak === 'OPEN' && h.close > 0; };\nfunction lolosStatus(b, st) {\n  if (st === 'ARSIP') return KD.bool(b.k.Arsip);\n  if (KD.bool(b.k.Arsip)) return false;\n  if (st === 'CLOSE') return b.k.StatusKontrak === 'CLOSE' || parsialJalan(b);   // parsial tampil di OPEN dan CLOSE\n  return !st || b.k.StatusKontrak === st;\n}\n/** Kolom Tahap: satu kontrak banyak BAST → status setiap BAST terlihat tanpa diklik (C10). */\nfunction tahapSel(b) {\n  const l = KD.hidup(b.bast).slice().sort((x, y) => Number(x.Urutan) - Number(y.Urutan));\n  if (l.length <= 1) return tahapPill(b.k.TahapKontrak);\n  return `<div class=\"bchips\">${l.map(x => { const c = KD.bastClose(x, D.ref); return `<span class=\"bchip ${c ? 'cl' : ''}\" title=\"${esc(x.BASTID)} · ${esc(x.DokTagih)} · ${esc(labelTahap(x.KodeTahap))}${x.CakupanLokasi !== '' ? ' · ' + esc(x.CakupanLokasi) + ' lokasi' : ''}\"><b>B${esc(x.Urutan)}</b>${c ? '✓ close' : esc(labelTahap(x.KodeTahap))}</span>`; }).join('')}</div>`;\n}\nfunction terfilter() {\n  const f = S.kf, q = f.q.trim();\n  return semuaKontrak().filter(b => {\n    const k = b.k;\n    if (!lolosStatus(b, f.st)) return false;\n    if (f.tahap && k.TahapKontrak !== f.tahap) return false;\n    if (f.ku && k.KendalaUmum !== f.ku) return false;\n    if (f.pic === '__none' && k.PIC) return false;\n    if (f.pic && f.pic !== '__none' && k.PIC !== f.pic) return false;\n    if (f.uic === '__none' && k.UIC) return false;\n    if (f.uic && f.uic !== '__none' && k.UIC !== f.uic) return false;\n    if (f.pop && k.Populasi !== f.pop) return false;\n    if (f.seg && k.Segment !== f.seg) return false;\n    if (f.cust && jc(k) !== f.cust) return false;\n    if (f.quick) { const x = QUICK.find(z => z[0] === f.quick); if (x && !x[2](b)) return false; }\n    if (q && !cocokCari(b, q)) return false;\n    return true;\n  }).sort((a, b) => (a.k.UpdatedAt < b.k.UpdatedAt ? 1 : a.k.UpdatedAt > b.k.UpdatedAt ? -1 : 0));\n}\nfunction aliasHit(b) {\n  const a = aliasCocok(b, S.kf.q.trim()); if (!a) return '';\n  return `<span class=\"ahit\">${ic('sync', 's')}<span>Ditemukan lewat <b>nomor lama</b> <span class=\"mono\">${tandai(a.NoAsli, S.kf.q.trim())}</span> · ${SUMBER_ALIAS[a.Sumber] || a.Sumber} ${esc(String(a.CreatedAt).slice(0, 16))} oleh ${esc(namaUser(a.CreatedBy))}</span></span>`;\n}\n\n/* ---------- halaman Kontrak ---------- */\nfunction viewKontrak() {\n  if (!D.siap) return '<div class=\"loading\"><div class=\"spinner\"></div>Memuat data aktif…</div>';\n  const f = S.kf, rows = terfilter(), base = semuaKontrak().filter(b => lolosStatus(b, f.st)), tampil = rows.slice(0, S.batas);\n  const uniq = key => [...new Set(semuaKontrak().map(b => b.k[key]).filter(Boolean))].sort();\n  const sel = (id, lbl, list, v) => `<select class=\"inp\" id=\"${id}\" aria-label=\"${lbl}\">${opsi(list, v, lbl + ': semua')}</select>`;\n  const bolehPilih = can('pic.atur') || can('kontrak.update');\n  return `<div class=\"card\" style=\"display:flex;flex-direction:column;gap:14px\">\n   <div class=\"row\">\n    <div class=\"search\">${ic('search', 's')}<input id=\"kq\" placeholder=\"Cari nomor kontrak, SO/MI, pelanggan, judul…\" value=\"${esc(f.q)}\" autocomplete=\"off\"></div>\n    <div class=\"seg\" role=\"group\" aria-label=\"Status\">${[['OPEN', 'OPEN'], ['CLOSE', 'CLOSE'], ['', 'Semua']].concat(can('kontrak.arsip') ? [['ARSIP', 'Diarsipkan']] : []).map(([v, l]) => `<button data-kst=\"${v}\" class=\"${f.st === v ? 'on' : ''}\">${l}</button>`).join('')}</div>\n    <span class=\"sp\"></span>\n    ${can('kontrak.daftar') ? `<button class=\"btn pri\" id=\"addK\">${ic('add', 's')}Tambah kontrak</button>` : ''}${can('kontrak.import') ? `<button class=\"btn ton\" data-go2=\"upload\">${ic('up2', 's')}Upload Excel</button>` : ''}\n   </div>\n   <div class=\"row\">${QUICK.map(([k, l, fn]) => `<button class=\"chipf ${f.quick === k ? 'on' : ''}\" data-kq=\"${k}\">${l} <b>${base.filter(fn).length}</b></button>`).join('')}</div>\n   <div class=\"filters\">\n    ${sel('kft', 'Tahap', D.ref.tahap.map(t => [t.Kode, t.Label]), f.tahap)}\n    ${sel('kfku', 'UPDATE SI', [...new Set(D.ref.tahap.filter(t => t.Aktif).map(t => t.Label).concat(aktifRef(D.ref.kendala).map(x => x.Label), [KD.LABEL_TANPA_BAST]))], f.ku)}\n    <select class=\"inp\" id=\"kfp\" aria-label=\"PIC\">${opsi(picList().concat([['__none', '(Tanpa PIC)']]), f.pic, 'PIC: semua')}</select>\n    <select class=\"inp\" id=\"kfuic\" aria-label=\"UIC\">${opsi(aktifRef(D.ref.uic).map(x => [x.Kode, x.Label]).concat([['__none', '(UIC kosong)']]), f.uic, 'UIC: semua')}</select>\n    ${sel('kfc', 'Jenis customer', [['DIRECT', 'DIRECT'], ['INDIRECT', 'INDIRECT'], ['BELUM', 'BELUM TERDEFINISI']], f.cust)}\n    ${sel('kfseg', 'Segment', uniq('Segment'), f.seg)}\n   </div>\n   <div class=\"row\" style=\"margin-top:-4px\">${Object.keys(S.kf).some(x => x !== 'st' && S.kf[x]) ? '<button class=\"btn sm ghost\" id=\"kreset\">Hapus semua filter</button>' : ''}<span class=\"sp\"></span><span class=\"muted tnum\" style=\"font-weight:600\" id=\"kcount\">${rows.length.toLocaleString('id-ID')} kontrak</span></div>\n   ${bolehPilih ? `<div class=\"bulk top ${S.sel.size ? '' : 'idle'}\"><b class=\"tnum\">${S.sel.size ? S.sel.size + ' kontrak dipilih' : 'Centang kontrak untuk atur PIC / UIC sekaligus'}</b><span class=\"sp\"></span>\n    ${S.sel.size ? `${can('pic.atur') ? `<select class=\"inp\" id=\"bulkPic\" aria-label=\"PIC untuk kontrak terpilih\">${opsi(picList().concat([['__none', '— Tanpa PIC —']]), '', 'Pilih PIC…')}</select><button class=\"btn pri sm\" id=\"bulkGo\">Terapkan PIC</button>` : ''}\n    ${can('kontrak.update') ? `<select class=\"inp\" id=\"bulkUic\" aria-label=\"UIC untuk kontrak terpilih\">${opsi(aktifRef(D.ref.uic).map(x => x.Kode), '', 'Pilih UIC…')}</select><button class=\"btn pri sm\" id=\"bulkUicGo\">Terapkan UIC</button>` : ''}${can('kontrak.arsip') ? '<button class=\"btn sm\" id=\"bulkArsip\">Arsipkan…</button>' : ''}<button class=\"btn sm\" id=\"bulkClr\">Batal</button>` : ''}</div>` : ''}\n   <div class=\"tbl-wrap\"><table class=\"t\"><thead><tr>${bolehPilih ? '<th style=\"width:30px\"><input type=\"checkbox\" class=\"chk\" id=\"kselAll\" aria-label=\"Pilih semua yang tampil\"></th>' : ''}<th>Kontrak</th><th>Tahap</th><th>PIC</th><th>UIC</th><th>Aging</th><th class=\"num\">Nilai</th><th>Status</th></tr></thead><tbody>\n   ${tampil.map(b => { const k = b.k, nb = KD.hidup(b.bast).length, j = jc(k), pending = D.antre.some(a => a.kid === k.KontrakID);\n     return `<tr class=\"click ${S.drawer === k.KontrakID ? 'sel' : ''} ${D.flash[k.KontrakID] && Date.now() - D.flash[k.KontrakID] < 4000 ? 'flash' : ''}\" data-k=\"${esc(k.KontrakID)}\">\n     ${bolehPilih ? `<td><input type=\"checkbox\" class=\"chk rowchk\" data-id=\"${esc(k.KontrakID)}\" ${S.sel.has(k.KontrakID) ? 'checked' : ''} aria-label=\"Pilih ${esc(k.KontrakID)}\"></td>` : ''}\n     <td><span class=\"no\">${esc(k.NoKontrak)} <button class=\"iconbtn kcopy\" data-kcopy=\"${esc(k.NoKontrak)}\" aria-label=\"Salin nomor ${esc(k.NoKontrak)}\" title=\"Salin nomor\" style=\"width:24px;height:24px;display:inline-grid;vertical-align:middle\">${ic('copy', 's')}</button>${pending ? ' <span class=\"bspin\" title=\"Sedang disimpan\" style=\"width:10px;height:10px\"></span>' : ''}</span><span class=\"sub\"><b style=\"color:var(--fg);font-weight:600\">${esc(custName(k))}</b>${j === 'INDIRECT' ? ' <span class=\"pill p-vio\" style=\"font-size:10.5px;padding:0 7px\">INDIRECT</span>' : j === 'BELUM' ? ' <span class=\"pill p-warn\" style=\"font-size:10.5px;padding:0 7px\">jenis belum terdefinisi</span>' : ''} · ${esc(k.JudulKontrak)}</span>${aliasHit(b)}</td>\n     <td>${tahapSel(b)}${(ku => ku ? `<div style=\"margin-top:4px\"><span class=\"pill p-warn\" style=\"font-size:10.5px;padding:0 7px\">${esc(labelKendala(ku.Jenis))}</span></div>` : '')(b.k.StatusKontrak !== 'CLOSE' && KD.kendalaUtama(b))}</td>\n     <td><div class=\"row\" style=\"flex-wrap:nowrap;gap:6px\">${avatarPic(k.PIC, 1)}<span>${k.PIC ? esc(k.PIC) : '<span style=\"color:var(--warn)\">—</span>'}</span></div></td><td class=\"mono\" style=\"font-size:12px\">${esc(k.UIC) || '<span class=\"dim\">—</span>'}</td>\n     <td>${ageChip(agingKontrak(b))}</td><td class=\"num\">${rp(k.NilaiKontrak)}</td>\n     <td><div class=\"row\" style=\"flex-wrap:nowrap;gap:4px\">${statusPill(b)}</div></td></tr>`; }).join('') ||\n     `<tr><td colspan=\"${bolehPilih ? 8 : 7}\" class=\"muted\" style=\"text-align:center;padding:32px\">${semuaKontrak().length ? 'Tidak ada kontrak yang cocok. Coba hapus filter.' : 'Belum ada kontrak. ' + (can('kontrak.import') ? 'Klik <b>Tambah kontrak</b>, <b>Upload Excel</b>, atau Import data lama dari halaman Upload.' : can('kontrak.daftar') ? 'Klik <b>Tambah kontrak</b>.' : '')}</td></tr>`}\n   </tbody></table></div>\n   ${rows.length > tampil.length ? `<div class=\"row\" style=\"justify-content:center\"><button class=\"btn\" id=\"kmore\">Tampilkan ${Math.min(200, rows.length - tampil.length)} lagi <span class=\"muted\">(${tampil.length} dari ${rows.length.toLocaleString('id-ID')})</span></button></div>` : ''}\n  </div>\n  ${diarsipCocok(S.kf.q.trim())}\n  <div id=\"arsipSlot\">${arsipSection()}</div>`;\n}\nfunction rerenderKontrak() {\n  const c = document.getElementById('content'); if (!c || S.page !== 'kontrak') return;\n  const a = document.activeElement, isQ = a && a.id === 'kq', pos = isQ ? a.selectionStart : null, sc = window.scrollY;\n  c.innerHTML = viewKontrak(); bindKontrak();\n  if (isQ) { const n = document.getElementById('kq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }\n  window.scrollTo(0, sc);\n}\nfunction segarkanTampilan() {\n  if (S.page === 'kontrak') rerenderKontrak();\n  else if ((S.page === 'beranda' || S.page === 'perhatian') && D.siap) {\n    const c = document.getElementById('content'), sc = window.scrollY;\n    const sibuk = document.activeElement && /SELECT|INPUT/.test(document.activeElement.tagName) && c && c.contains(document.activeElement);\n    if (c && !sibuk) { if (S.page === 'beranda') { c.innerHTML = viewDash(); bindDash(); const cr = document.querySelector('.top .crumb'); if (cr) cr.textContent = PAGES.beranda.crumb(); } else { c.innerHTML = viewPerhatian(); bindPerhatian(); } window.scrollTo(0, sc); }\n  }\n  perbaruiBadge();\n  if (S.drawer) renderDrawer(false);\n}\nlet cariT = null;\nfunction bindKontrak() {\n  const $c = s => document.querySelector('#content ' + s), $$c = s => document.querySelectorAll('#content ' + s);\n  if (!D.siap) { muatData(false).then(rerenderKontrak).catch(gagal); return; }\n  const q = $c('#kq');\n  q.oninput = () => { S.kf.q = q.value; S.batas = 200; clearTimeout(cariT); cariT = setTimeout(() => { rerenderKontrak(); cariArsip(); }, 160); };\n  $$c('[data-kst]').forEach(b => b.onclick = () => { S.kf.st = b.dataset.kst; S.batas = 200; rerenderKontrak(); });\n  $$c('[data-kq]').forEach(b => b.onclick = () => { S.kf.quick = S.kf.quick === b.dataset.kq ? '' : b.dataset.kq; rerenderKontrak(); });\n  [['kft', 'tahap'], ['kfku', 'ku'], ['kfp', 'pic'], ['kfuic', 'uic'], ['kfc', 'cust'], ['kfpop', 'pop'], ['kfseg', 'seg']].forEach(([id, key]) => { const el = $c('#' + id); if (el) el.onchange = () => { S.kf[key] = el.value; rerenderKontrak(); }; });\n  if ($c('#addK')) $c('#addK').onclick = () => openKontrakForm(null);\n  if ($c('#kreset')) $c('#kreset').onclick = () => { Object.assign(S.kf, { q: '', quick: '', tahap: '', ku: '', pic: '', pop: '', seg: '', cust: '', uic: '' }); S.arsQ = ''; rerenderKontrak(); };\n  if ($c('#kmore')) $c('#kmore').onclick = () => { S.batas += 200; rerenderKontrak(); };\n  $$c('tr[data-k]').forEach(tr => tr.onclick = e => { if (e.target.closest('input')) return; openDrawer(tr.dataset.k, terfilter().map(b => b.k.KontrakID)); });\n  $$c('.rowchk').forEach(c => c.onchange = () => { c.checked ? S.sel.add(c.dataset.id) : S.sel.delete(c.dataset.id); rerenderKontrak(); });\n  if ($c('#kselAll')) $c('#kselAll').onchange = e => { terfilter().slice(0, S.batas).forEach(b => e.target.checked ? S.sel.add(b.k.KontrakID) : S.sel.delete(b.k.KontrakID)); rerenderKontrak(); };\n  if ($c('#bulkClr')) $c('#bulkClr').onclick = () => { S.sel.clear(); rerenderKontrak(); };\n  if ($c('#bulkGo')) $c('#bulkGo').onclick = () => {\n    const v = $c('#bulkPic').value; if (!v) { toast('Pilih PIC dulu.'); return; }\n    const pic = v === '__none' ? '' : v, ids = [...S.sel].filter(id => kontrak(id) && kontrak(id).k.PIC !== pic);\n    const ok = ids.filter(id => jalankanOp('kontrak.pic', id, { PIC: pic, massal: true })).length;\n    S.sel.clear(); rerenderKontrak(); toast(`${ok} kontrak diatur ke ${pic ? 'PIC ' + pic : 'tanpa PIC'}${ids.length - ok ? ` · ${ids.length - ok} gagal` : ''}.`);\n  };\n  if ($c('#bulkUicGo')) $c('#bulkUicGo').onclick = () => {\n    const uic = $c('#bulkUic').value; if (!uic) { toast('Pilih UIC dulu.'); return; }\n    const ids = [...S.sel].filter(id => kontrak(id) && kontrak(id).k.UIC !== uic);\n    const ok = ids.filter(id => jalankanOp('kontrak.ubah', id, { f: { UIC: uic } })).length;\n    S.sel.clear(); rerenderKontrak(); toast(`${ok} kontrak diatur ke UIC ${uic}${ids.length - ok ? ` · ${ids.length - ok} gagal` : ''}.`);\n  };\n  if ($c('#bulkArsip')) $c('#bulkArsip').onclick = () => arsipModal([...S.sel].filter(id => kontrak(id) && !KD.bool(kontrak(id).k.Arsip)), () => { S.sel.clear(); rerenderKontrak(); });\n  document.querySelectorAll('#content [data-kcopy]').forEach(b => b.onclick = e => { e.stopPropagation(); copyText(b.dataset.kcopy, 'Nomor disalin: ' + b.dataset.kcopy); });\n  bindArsip();\n}\n\n/* ---------- kontrak lama di arsip (cari lewat Indeks di server) ---------- */\nfunction diarsipCocok(q) {\n  if (q.length < 3 || S.kf.st === 'ARSIP') return '';\n  const xs = semuaKontrak().filter(b => KD.bool(b.k.Arsip) && cocokCari(b, q));\n  if (!xs.length) return '';\n  return `<div class=\"card arsres\"><h2>${ic('log', 's')} Kontrak diarsipkan <small>${xs.length} cocok · diarsipkan manual (mis. dobel/batal), tidak ikut daftar &amp; sinkron${can('kontrak.arsip') ? ' · bisa dikembalikan dari panel detail' : ''}</small></h2>\n   <div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th>Kontrak</th><th>Status</th><th>Alasan arsip</th><th>PIC</th></tr></thead><tbody>\n   ${xs.slice(0, 30).map(b => `<tr class=\"click\" data-k=\"${esc(b.k.KontrakID)}\"><td><span class=\"no\">${esc(b.k.NoKontrak)}</span><span class=\"sub\"><b style=\"color:var(--fg);font-weight:600\">${esc(custName(b.k))}</b> · ${esc(b.k.JudulKontrak)}</span>${aliasHit(b)}</td><td>${statusPill(b)}</td><td class=\"muted\">${esc(b.k.AlasanArsip || '—')}</td><td>${esc(b.k.PIC || '—')}</td></tr>`).join('')}</tbody></table></div></div>`;\n}\nfunction arsipSection() {\n  const q = S.kf.q.trim();\n  if (q.length < 3 || S.kf.st === 'ARSIP') return '';\n  if (S.arsMemuat || S.arsQ !== q) return `<div class=\"card arsres\"><div class=\"row\"><span class=\"bspin\" style=\"color:var(--accent)\"></span><b>Mencari juga di kontrak lama…</b><span class=\"muted\" style=\"font-size:12.5px\">indeks semua kontrak · ±1–3 dtk</span></div></div>`;\n  const h = S.arsHasil || [];\n  return `<div class=\"card arsres\"><h2>${ic('log', 's')} Kontrak lama <small>${h.length} cocok · CLOSE lebih dari ${esc(D.cfg.ARSIP_SETELAH_HARI || '90')} hari, disimpan di arsip per tahun · tetap bisa dibuka &amp; dibuka kembali</small></h2>\n   ${h.length ? `<div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th>Kontrak</th><th>Status</th><th>Arsip</th><th>Close</th><th>PIC</th></tr></thead><tbody>\n   ${h.map(r => `<tr class=\"click\" data-lama=\"${esc(r.KontrakID)}\"><td><span class=\"no\">${esc(r.NoKontrak)}</span><span class=\"sub\"><b style=\"color:var(--fg);font-weight:600\">${esc(r.EndCustomer || r.NamaPelanggan || '')}</b> · ${esc(r.JudulKontrak)}</span>\n     ${r.aliasCocok ? `<span class=\"ahit\">${ic('sync', 's')}<span>Ditemukan lewat <b>nomor lama</b> <span class=\"mono\">${tandai(r.aliasCocok.NoAsli, q)}</span> · ${SUMBER_ALIAS[r.aliasCocok.Sumber] || r.aliasCocok.Sumber} ${esc(String(r.aliasCocok.CreatedAt).slice(0, 16))} oleh ${esc(namaUser(r.aliasCocok.CreatedBy))}</span></span>` : ''}</td>\n     <td><span class=\"pill p-dim\">${esc(r.StatusKontrak || 'CLOSE')}</span></td><td class=\"tnum\">${esc(String(r.Lokasi).replace('ARSIP_', ''))}</td><td class=\"tnum muted\">${esc(String(r.TglClose).slice(0, 10))}</td><td>${esc(r.PIC)}</td></tr>`).join('')}</tbody></table></div>`\n   : '<div class=\"muted\">Tidak ada kontrak lama yang cocok.</div>'}</div>`;\n}\nlet arsT = null;\nfunction cariArsip() {\n  const q = S.kf.q.trim();\n  clearTimeout(arsT);\n  if (q.length < 3) { S.arsQ = ''; S.arsHasil = null; return; }\n  if (q === S.arsQ) return;\n  S.arsMemuat = true; const slot = document.getElementById('arsipSlot'); if (slot) slot.innerHTML = arsipSection();\n  arsT = setTimeout(async () => {\n    try { const r = await call('arsip.cari', { q }); if (S.kf.q.trim() === q) { S.arsQ = q; S.arsHasil = r.hasil; } }\n    catch (e) { S.arsQ = q; S.arsHasil = []; }\n    S.arsMemuat = false;\n    const s2 = document.getElementById('arsipSlot'); if (s2) { s2.innerHTML = arsipSection(); bindArsip(); }\n  }, 500);\n}\nfunction bindArsip() { document.querySelectorAll('#content [data-lama]').forEach(tr => tr.onclick = () => bukaLama(tr.dataset.lama)); }\nasync function bukaLama(kid) {\n  S.drawer = kid; S.dlist = [kid]; S.dtab = 'proses'; S.lama = { kid, memuat: true };\n  renderDrawer(true);\n  try {\n    const r = await call('arsip.buka', { kid });\n    if (r.lokasi === 'AKTIF') { S.lama = null; await tarik(true); if (kontrak(kid)) renderDrawer(false); else closeDrawer(true); return; }\n    S.lama = { kid, lokasi: r.lokasi, bundle: r.bundle, riwayat: r.riwayat };\n    S.riw[kid] = { riwayat: r.riwayat, log: null };\n  } catch (e) { S.lama = null; closeDrawer(true); gagal(e); return; }\n  if (S.drawer === kid) renderDrawer(false);\n}\n\n/* ---------- panel detail ---------- */\nfunction bundleDrawer() { if (S.lama && S.lama.kid === S.drawer) return S.lama.bundle || null; return kontrak(S.drawer); }\nfunction openDrawer(kid, list) { kid = idAsli(kid); S.lama = null; S.drawer = kid; S.dlist = list && list.indexOf(kid) >= 0 ? list : [kid]; S.dtab = 'detail'; renderDrawer(true); markSel(); }\nfunction closeDrawer(instant) {\n  const root = document.getElementById('sheet-root'); if (!S.drawer) return;\n  S.drawer = null; S.lama = null; markSel();\n  if (instant || REDUCED || !root.firstElementChild) { root.innerHTML = ''; return; }\n  root.firstElementChild.classList.add('closing'); setTimeout(() => { if (!S.drawer) root.innerHTML = ''; }, 300);\n}\nfunction markSel() { document.querySelectorAll('tr[data-k]').forEach(tr => tr.classList.toggle('sel', tr.dataset.k === S.drawer)); }\nfunction stepDrawer(d) { const i = S.dlist.indexOf(S.drawer), j = i + d; if (i < 0 || j < 0 || j >= S.dlist.length) return; S.drawer = S.dlist[j]; S.lama = null; renderDrawer(false, true); markSel(); }\nfunction renderDrawer(opening, swap) {\n  const root = document.getElementById('sheet-root');\n  if (!S.drawer) return;\n  // sedang mengetik Update detil: setelah digambar ulang, kursor & posisi ketik dikembalikan (isian disimpan di S.updDraft)\n  const ae = document.activeElement, ketik = !opening && !swap && ae && ae.id === 'dupd' && root.contains(ae) ? { a: ae.selectionStart, z: ae.selectionEnd, top: ae.scrollTop } : null;\n  if (ketik) S.abaikanBlur = true;\n  const lamaMemuat = S.lama && S.lama.memuat, b = bundleDrawer();\n  if (!b && !lamaMemuat) { closeDrawer(true); return; }\n  const prevScroll = root.querySelector('.dbody') ? root.querySelector('.dbody').scrollTop : 0, idx = S.dlist.indexOf(S.drawer);\n  if (lamaMemuat) {\n    root.innerHTML = `<div class=\"dwrap\"><div class=\"dscrim\" id=\"dscrim\"></div><aside class=\"drawer\" role=\"dialog\" aria-modal=\"true\" aria-label=\"Detail kontrak\"><div class=\"dhead\"><div class=\"dtop\"><button class=\"iconbtn\" id=\"dclose\" aria-label=\"Tutup\">${ic('x')}</button></div></div>\n     <div class=\"dbody\"><div class=\"lamaload\"><span class=\"bspin\"></span><div><b>Mengambil dari arsip…</b><div class=\"muted\">Cari di indeks · buka file arsip tahunnya · ±3–4 dtk</div></div></div></div></aside></div>`;\n    root.querySelector('#dclose').onclick = root.querySelector('#dscrim').onclick = () => closeDrawer(true);\n    return;\n  }\n  const k = b.k, lama = !!(S.lama && S.lama.bundle), ro = lama || !can('kontrak.update') || KD.bool(k.Arsip), pending = D.antre.some(a => a.kid === k.KontrakID);\n  root.innerHTML = `<div class=\"dwrap\"><div class=\"dscrim\" id=\"dscrim\" style=\"${opening ? '' : 'animation:none'}\"></div>\n   <aside class=\"drawer\" role=\"dialog\" aria-modal=\"true\" aria-label=\"Detail kontrak\" style=\"${opening ? '' : 'animation:none'}\">\n    <div class=\"dhead\">\n     <div class=\"dtop\"><button class=\"iconbtn\" id=\"dclose\" aria-label=\"Tutup\">${ic('x')}</button>${S.dlist.length > 1 ? `<span class=\"muted tnum\" style=\"font-size:12px\">${idx + 1} / ${S.dlist.length}</span>\n      <button class=\"iconbtn\" id=\"dprev\" ${idx <= 0 ? 'disabled' : ''} aria-label=\"Sebelumnya\" title=\"Sebelumnya (K)\">${ic('chevL')}</button><button class=\"iconbtn\" id=\"dnext\" ${idx >= S.dlist.length - 1 ? 'disabled' : ''} aria-label=\"Berikutnya\" title=\"Berikutnya (J)\">${ic('chevL')}</button>\n      <span class=\"dim dkeys\" style=\"font-size:11.5px\"><kbd>J</kbd> <kbd>K</kbd> pindah · <kbd>Esc</kbd> tutup</span>` : ''}<span class=\"sp\"></span>\n      ${pending ? '<span class=\"pill p-dim\"><span class=\"bspin\" style=\"width:10px;height:10px\"></span>Menyimpan…</span>' : ''}\n      ${!lama && KD.bool(k.Arsip) && (can('kontrak.arsip') || (KD.jenisArsip(k) === 'KENDALA' && can('kontrak.update'))) ? `<button class=\"btn sm ${KD.jenisArsip(k) === 'KENDALA' ? 'pri' : ''}\" id=\"dunarsip\">${KD.jenisArsip(k) === 'KENDALA' ? 'Buka lagi' : 'Kembalikan dari arsip'}</button>` : !lama && can('kontrak.arsip') && !KD.bool(k.Arsip) ? '<button class=\"btn sm\" id=\"darsip\">Arsipkan</button>' : ''}</div>\n     <div class=\"dtitle\"><div style=\"flex:1 1 360px;min-width:0\">\n       <div class=\"no\">${esc(k.NoKontrak)} <button class=\"iconbtn\" style=\"width:28px;height:28px\" id=\"dcopy\" aria-label=\"Salin nomor\">${ic('copy', 's')}</button> <span class=\"mono dim\" style=\"font-size:11.5px\">${esc(k.KontrakID)}</span></div>\n       <h2>${esc(custName(k))}</h2><div class=\"muted\">${esc(k.JudulKontrak)}${jc(k) === 'INDIRECT' ? ` · customer: ${esc(k.NamaPelanggan)}` : ''}</div>\n       <div class=\"row\" style=\"margin-top:10px\">${statusPill(b)} ${tahapPill(k.TahapKontrak)} ${custPill(k)}${k.UIC ? `<span class=\"pill p-dim\">UIC ${esc(k.UIC)}</span>` : ''}</div></div>\n      <label class=\"of\" style=\"min-width:210px;margin-top:8px\"><span>PIC</span><select class=\"inp\" id=\"dpic\" ${!lama && can('pic.atur') && !KD.bool(k.Arsip) ? '' : 'disabled'}>${opsi(picList().concat(k.PIC && picList().indexOf(k.PIC) < 0 ? [k.PIC] : []), k.PIC, '— Tanpa PIC —')}</select><small>${can('pic.atur') ? 'Siapa pun boleh update; non-PIC dicatat \"bantu\".' : 'PIC diatur admin.'}</small></label>\n      </div>\n      ${k.InfoSumber ? `<div class=\"note info\" style=\"margin-top:10px;font-size:12.5px\">${ic('sync', 's')}<span class=\"tx\"><b>Dari sheet unit:</b> ${esc(k.InfoSumber)}.</span></div>` : ''}\n     ${aliasBanner(b)}${lamaBanner(b)}${KD.bool(k.Arsip) ? `<div class=\"note warn\" style=\"margin-top:12px\">${ic('warn', 's')}<span class=\"tx\"><b>Diarsipkan · ${esc(KD.LABEL_ARSIP[KD.jenisArsip(k)] === 'Kendala' ? 'karena kendala' : KD.LABEL_ARSIP[KD.jenisArsip(k)])}</b>: ${esc(k.AlasanArsip)}. ${KD.arsipTulis(k) ? 'Nilai akhirnya ditulis sekali ke sheet unit, lalu dilewati.' : 'Tidak dikirim ke sheet unit.'} ${KD.jenisArsip(k) === 'KENDALA' ? 'Bila ternyata tetap butuh BAST, klik <b>Buka lagi</b>.' : 'Tidak tampil di daftar dan tidak bisa diubah sampai dikembalikan.'}</span></div>` : ''}\n     <div class=\"dtabs\" role=\"tablist\">${[['detail', 'Detail'], ['sheet', 'Sheet unit'], ['riwayat', 'Riwayat']].map(([v, l]) => { const nn = v === 'sheet' && S.notif ? S.notif.list.filter(n => n.KontrakID === k.KontrakID && ['DIUBAH_LUAR', 'PINDAH_UIC', 'KEMBALI_FF', 'DATA_BERUBAH'].indexOf(n.Jenis) >= 0).length : 0;\n       return `<button role=\"tab\" data-dtab=\"${v}\" class=\"${S.dtab === v ? 'on' : ''}\">${l}${nn ? ` <span class=\"pill p-warn\" style=\"font-size:10.5px;padding:0 7px\">${nn}</span>` : ''}</button>`; }).join('')}</div>\n    </div>\n    <div class=\"dbody ${swap ? 'swap' : ''}\" id=\"dbody\">${S.dtab === 'riwayat' ? dRiwayat(b) : S.dtab === 'sheet' ? dSheet(b) : dDetail(b, ro)}</div>\n   </aside></div>`;\n  root.querySelector('.dbody').scrollTop = swap ? 0 : prevScroll;\n  requestAnimationFrame(() => requestAnimationFrame(() => root.querySelectorAll('.prog').forEach(el => { el.style.width = el.dataset.w; S.prog[el.dataset.key] = el.dataset.w; })));\n  bindDrawer(b, ro, lama);\n  if (ketik) { const n = root.querySelector('#dupd'); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(ketik.a, ketik.z); } catch (e) { /* abaikan */ } n.scrollTop = ketik.top; } setTimeout(() => { S.abaikanBlur = false; }, 0); }\n  if (S.dtab === 'riwayat') muatRiwayat(k.KontrakID, lama ? S.lama.lokasi : 'AKTIF');\n  if (S.dtab === 'sheet') { bindSheetTab(b); muatSheetKontrak(k.KontrakID); }\n}\nfunction aliasBanner(b) {\n  const a = aliasCocok(b, S.kf.q.trim()); if (!a) return '';\n  return `<div class=\"note info\" style=\"margin-top:12px\">${ic('sync', 's')}<span class=\"tx\">Anda mencari <span class=\"mono\"><b>${esc(a.NoAsli)}</b></span>. Itu <b>nomor lama</b> kontrak ini, sudah ${a.Sumber === 'KOREKSI' ? 'dikoreksi' : 'dicatat'} menjadi <span class=\"mono\"><b>${esc(b.k.NoKontrak)}</b></span>\n   (${SUMBER_ALIAS[a.Sumber] || a.Sumber}, ${esc(String(a.CreatedAt).slice(0, 16))} oleh ${esc(namaUser(a.CreatedBy))})${a.Catatan ? '. Alasan: ' + esc(a.Catatan) : ''}. Sheet unit yang masih memakai nomor lama tetap dikenali sebagai kontrak ini.</span></div>`;\n}\nfunction lamaBanner(b) {\n  if (!(S.lama && S.lama.bundle)) return '';\n  return `<div class=\"note warn\" style=\"margin-top:12px\">${ic('log', 's')}<span class=\"tx\"><b>Kontrak lama</b> · tersimpan di arsip ${esc(String(S.lama.lokasi).replace('ARSIP_', ''))} (close ${esc(String(b.k.TglClose).slice(0, 10))}). Hanya bisa dilihat. Bila ada return/revisi, buka kembali: kontrak dipindah ke data aktif dengan ID yang sama, riwayatnya ikut (±5 dtk).</span>\n   ${can('kontrak.update') ? `<button class=\"btn sm pri\" id=\"reopenLama\" style=\"flex:none\">Buka kembali (reopen)</button>` : ''}</div>`;\n}\n/* F4a.2 · tab Detail = Proses (atas) + Data kontrak (bawah). Ke sheet unit hanya UIC + UPDATE SI. */\nconst parsialK = b => KD.hidup(b.bast).length > 1 || KD.t(b.k.JumlahLokasi) !== '';\nfunction dDetail(b, ro) { return dProses(b, ro) + dData(b, ro); }\nfunction kendalaDiBast(b, x, ro) {\n  const kd = KD.kendalaUtama(b); if (!kd || kd.BASTID !== x.BASTID) return '';\n  const r = D.ref.KD[kd.Jenis] || {}, h = KD.hariSejak(kd.Mulai, D.hariIni), batasK = Number(D.cfg.KENDALA_BATAS_HARI) || 14;\n  return `<div class=\"kend\" style=\"margin-top:4px\"><div style=\"flex:1;min-width:0\"><div class=\"row\"><span class=\"eyebrow\">Kendala</span><b>${esc(r.Label || kd.Jenis)}</b>${ageChip(h)}${h > batasK ? `<span class=\"pill p-crit\">&gt; ${batasK} hari</span>` : ''}<span class=\"muted\" style=\"font-size:12px\">dibuka ${esc(namaUser(kd.DibuatOleh))} ${esc(String(kd.Mulai).slice(0, 10))}</span></div>\n   <div class=\"muted\" style=\"font-size:12.5px;margin-top:2px\">Kenapa tahap tidak jalan. Ganti atau hapus lewat pilihan <b>Kendala</b> di kotak Update detil.</div></div>${ro ? '' : `<button class=\"btn sm\" data-tutup=\"${esc(kd.KendalaID)}\">${ic('check', 's')}Selesai</button>`}</div>`;\n}\nfunction dProses(b, ro) {\n  const k = b.k, s = KD.statusKontrak(b, D.ref), tl = D.ref.tahap.filter(t => t.Aktif), n = tl.length, basts = KD.hidup(b.bast), cak = KD.cakupan(b), lok = k.JumlahLokasi, par = parsialK(b);\n  const bastHtml = basts.length ? basts.map(x => {\n    const ci = tl.findIndex(t => t.Kode === x.KodeTahap), cur = T(x.KodeTahap) || {}, key = x.BASTID, close = KD.bastClose(x, D.ref);\n    const w = `calc((100% - 100% / ${n}) * ${(Math.max(ci, 0) / Math.max(n - 1, 1)).toFixed(4)})`, from = S.prog[key] || '0px', h = KD.hariSejak(x.TglTahapMulai, D.hariIni);\n    const dk = (D.ref.dokTagih.find(d => d.Kode === x.DokTagih) || {}).Label || '';\n    return `<div class=\"bast\">\n     <div class=\"bast-h\"><b class=\"mono\">${esc(x.BASTID)}</b><span class=\"pill ${x.DokTagih === 'BAA' ? 'p-vio' : 'p-dim'}\" title=\"${esc(dk)}\">${esc(x.DokTagih)}</span>${close ? '<span class=\"pill p-ok\"><span class=\"dot\"></span>CLOSE</span>' : '<span class=\"pill p-dim\">OPEN</span>'}${Number(x.Siklus) > 1 ? `<span class=\"pill p-warn\">Siklus ${esc(x.Siklus)} · reopen</span>` : ''}${par ? `<span class=\"pill p-info\">${x.CakupanLokasi !== '' ? esc(x.CakupanLokasi) + ' lokasi' : 'lokasi belum diisi'}</span>` : ''}<span class=\"sp\"></span>${close ? '' : ageChip(h, cur.BatasAgingHari)}<span class=\"muted\" style=\"font-size:12px\">${close ? 'close ' + esc(String(x.TglTahapMulai).slice(0, 10)) : 'di tahap ini · batas ' + (cur.BatasAgingHari || 14) + ' hari'}</span>${ro ? '' : `<button class=\"btn sm\" data-editb=\"${esc(x.BASTID)}\">${ic('edit', 's')}Ubah</button>`}</div>\n     <div class=\"otrack\" style=\"--half:calc(100% / ${n} / 2)\"><div class=\"rail\"></div><div class=\"prog\" data-key=\"${esc(key)}\" data-w=\"${w}\" style=\"width:${from}\"></div>\n      ${tl.map((t, i) => `<button class=\"ost ${t.Penutup ? 'closer' : ''} ${i < ci ? 'done' : ''} ${i === ci ? 'cur' : ''}\" data-b=\"${esc(x.BASTID)}\" data-t=\"${esc(t.Kode)}\" ${ro || close ? 'disabled' : ''} title=\"${i === ci ? 'Tahap sekarang' : close ? 'BAST sudah close' : 'Pindah ke ' + esc(t.Label)}\"><span class=\"d\">${i < ci ? '✓' : i + 1}</span><span class=\"l\">${esc(t.Label)}</span></button>`).join('')}</div>\n     ${tglBastHtml(x, ro)}${kendalaDiBast(b, x, ro)}\n    </div>`;\n  }).join('') : `<div class=\"note info\">${ic('doc', 's')}<span class=\"tx\">Kontrak ini belum punya BAST. Tambahkan BAST/BAA untuk mulai memproses.</span></div>`;\n  const ku = KD.kendalaUtama(b), semuaClose = s.status === 'CLOSE', jenisK = aktifRef(D.ref.kendala).concat(ku && !aktifRef(D.ref.kendala).some(j => j.Kode === ku.Jenis) ? [{ Kode: ku.Jenis, Label: labelKendala(ku.Jenis) }] : []);\n  const uicList = aktifRef(D.ref.uic).map(x => x.Kode).concat(k.UIC && !aktifRef(D.ref.uic).some(x => x.Kode === k.UIC) ? [k.UIC] : []);\n  return `<div class=\"grid g64\">\n   <div style=\"display:flex;flex-direction:column;gap:16px;min-width:0\">\n    <div class=\"row\"><div><div class=\"eyebrow\">Dokumen tagih</div><div style=\"font-weight:700;font-size:15px\">${basts.length} BAST/BAA${par && lok !== '' ? ` · cakupan ${cak}/${esc(lok)} lokasi` : ''}</div></div><span class=\"sp\"></span>${ro ? '' : `<button class=\"btn sm ton\" id=\"addBast\">${ic('add', 's')}Tambah BAST/BAA${basts.length ? ' parsial' : ''}</button>`}</div>\n    ${s.menunggu ? `<div class=\"note warn\">${ic('warn', 's')}<span class=\"tx\">Semua dokumen sudah close, tapi masih ada <b>${esc(s.sisa)} lokasi</b> tersisa. Kontrak tetap OPEN sampai BAST lanjutan dibuat.</span></div>` : ''}\n    ${bastHtml}\n    <div class=\"card upd\" style=\"border-color:var(--accent)\"><h2>Update detil <small>ikut ditulis di kolom UPDATE SI sheet unit</small></h2>\n     <div class=\"grid g2\" style=\"gap:12px\">\n      <label class=\"of\"><span>UIC</span><select class=\"inp\" id=\"duic\" ${ro ? 'disabled' : ''}>${opsi(uicList, k.UIC, '— belum diisi —')}</select><small>Otomatis dari kendala; AR saat CLOSE. Bisa diganti.</small></label>\n      <label class=\"of\"><span>Kendala</span><select class=\"inp\" id=\"dkend\" ${ro || semuaClose || !basts.length ? 'disabled' : ''}>${opsi(jenisK.map(j => [j.Kode, j.Label]), ku ? ku.Jenis : '', '— Tidak ada kendala —')}</select><small>${semuaClose ? 'Kontrak CLOSE. Untuk membuka lagi pakai tombol Buka kembali.' : !basts.length ? 'Tambahkan BAST dulu.' : 'Satu kendala prioritas. Selesai → pilih kendala berikutnya bila masih ada.'}</small></label>\n     </div>\n     <label class=\"of\"><textarea class=\"inp\" id=\"dupd\" aria-label=\"Update detil\" rows=\"3\" maxlength=\"500\" placeholder=\"Update terkini kontrak ini, mis. eviden 18/24 lokasi, sisa menunggu foto instalasi\" ${ro ? 'disabled' : ''}>${esc(S.updDraft[k.KontrakID] !== undefined ? S.updDraft[k.KontrakID] : k.UpdateDetil || '')}</textarea></label>\n     ${ro ? '' : `<div class=\"row\" style=\"gap:8px;margin-top:-6px\"><button type=\"button\" class=\"btn sm pri\" id=\"dupdSave\">${ic('check', 's')}Simpan</button><span class=\"muted\" id=\"dupdSt\" style=\"font-size:12px\">${S.updDraft[k.KontrakID] !== undefined && S.updDraft[k.KontrakID] !== KD.t(k.UpdateDetil) ? 'Belum disimpan' : 'Tersimpan otomatis 3 detik setelah berhenti mengetik, saat kotak ditinggalkan, atau Ctrl+Enter. Setiap perubahan masuk Riwayat.'}</span></div>`}\n     ${semuaClose && !ro ? `<div class=\"row\"><button class=\"btn sm\" id=\"addKend\">${ic('flag', 's')}Buka kembali (reopen)</button><span class=\"muted\" style=\"font-size:12px\">pakai kendala pemicu reopen, mis. Revisi Dokumen</span></div>` : ''}\n    </div>\n   </div>\n   <div style=\"display:flex;flex-direction:column;gap:16px;min-width:0\">\n    <div class=\"card\"><h2>Tampil di sheet unit <small>pratinjau</small></h2>\n     <div class=\"push\">\n      <div class=\"pushrow\"><span class=\"k\">UIC</span><span class=\"v\">${esc(k.UIC) || '—'}</span></div>\n      <div class=\"pushrow main\"><span class=\"k\">UPDATE SI</span><span class=\"v\" id=\"dpushSI\">${esc(KD.updateSI(b, D.ref))}</span></div>\n     </div>\n     ${posisiSheetHtml(k.KontrakID)}\n     <div class=\"muted\" style=\"font-size:12px;margin-top:10px\">UPDATE SI = <span class=\"mono\">Kendala; Update detil</span> bila ada kendala, selain itu <span class=\"mono\">Tahap BAST; Update detil</span>. BAST Done: <span class=\"mono\">BAST DONE tanggal dd/mm/yyyy</span> (didahului kendala bila ada). Serah terima AR: <span class=\"mono\">BAST serah terima AR tanggal dd/mm/yyyy oleh nama</span>. Update detil dikosongkan setiap pindah tahap.</div></div>\n   </div></div>`;\n}\nconst NAMA_WAJIB = { Customer: 'Customer', EndCustomer: 'End customer', NilaiKontrak: 'Nilai kontrak', Segment: 'Segment', Populasi: 'Populasi', OrderInternal: 'SO/MI', JumlahLokasi: 'Jumlah lokasi', PIC: 'PIC', TahunProject: 'Tahun project', JenisDok: 'Jenis dok' };\nfunction dData(b, ro) {\n  const k = b.k, kurang = KD.fieldKurang(b, D.cfg), wajib = String(D.cfg.FIELD_WAJIB || KD.FIELD_WAJIB_AWAL).split(',').filter(Boolean), ok = wajib.length - kurang.length;\n  const orders = KD.hidup(b.order), soTeks = orders.map(o => KD.teksOrder(o)).join(', ');\n  return `<div class=\"grid g2\" style=\"margin-top:16px\">\n   <div class=\"card\" style=\"grid-column:1/-1\"><h2>Kelengkapan data <small>${ok}/${wajib.length} field wajib terisi</small><span class=\"sp\"></span>${kurang.length ? `<span class=\"pill p-warn\">${kurang.length} belum lengkap</span>` : '<span class=\"pill p-ok\">lengkap</span>'}</h2>\n    <div class=\"agebar\" style=\"height:8px;margin-bottom:12px\"><i style=\"flex:${ok};background:var(--ok)\"></i>${kurang.length ? `<i style=\"flex:${kurang.length};background:transparent\"></i>` : ''}</div>\n    ${kurang.length ? `<div class=\"row\">${kurang.map(m => `<span class=\"pill p-warn\">${esc(NAMA_WAJIB[m] || m)}</span>`).join('')}</div>` : `<div class=\"muted\" style=\"font-size:13px\">Semua field wajib sudah terisi${KD.bool(k.SOBelum) && !orders.length ? ' (SO/MI ditandai belum ditemukan)' : ''}.</div>`}</div>\n   <div class=\"card\"><h2>Data kontrak <span class=\"sp\"></span>${ro ? '' : `<button class=\"btn sm\" id=\"editK\">${ic('edit', 's')}Ubah</button>`}</h2>\n    <dl class=\"kv\"><dt>ID</dt><dd class=\"mono\">${esc(k.KontrakID)}</dd><dt>No. kontrak</dt><dd class=\"mono\" style=\"font-size:12px\">${esc(k.NoKontrak)}</dd><dt>Tahun project</dt><dd>${esc(k.TahunProject) || '—'}</dd><dt>Segment</dt><dd>${esc(k.Segment) || '—'}</dd><dt>Nilai</dt><dd class=\"tnum\">${rp(k.NilaiKontrak)}</dd>\n     <dt>SO / MI</dt><dd class=\"mono\" style=\"font-size:12px\">${soTeks ? esc(soTeks) : KD.bool(k.SOBelum) ? '<span class=\"pill p-dim\">belum ditemukan</span>' : '<span class=\"muted\">—</span>'}</dd>\n     ${parsialK(b) ? `<dt>Jumlah lokasi</dt><dd>${esc(k.JumlahLokasi) || '<span class=\"muted\">tidak diisi</span>'} <span class=\"muted\">· parsial</span></dd>` : ''}\n     <dt>Nomor lama</dt><dd>${(b.alias || []).length ? b.alias.map(a => `<div style=\"margin-bottom:6px\"><span class=\"mono\" style=\"font-size:12px\">${esc(a.NoAsli)}</span><div class=\"muted\" style=\"font-size:11.5px\">${SUMBER_ALIAS[a.Sumber] || a.Sumber} · ${esc(String(a.CreatedAt).slice(0, 16))} · ${esc(namaUser(a.CreatedBy))}${a.Catatan ? ' · ' + esc(a.Catatan) : ''}</div></div>`).join('') : '<span class=\"muted\">—</span>'}</dd></dl></div>\n   <div class=\"card\"><h2>Customer</h2>\n    <dl class=\"kv\"><dt>Customer</dt><dd>${k.NamaPelanggan ? esc(k.NamaPelanggan) + ' <span class=\"muted\">(direct customer)</span>' : '<span style=\"color:var(--warn)\">belum diisi</span>'}</dd><dt>End customer</dt><dd>${k.EndCustomer ? esc(k.EndCustomer) : '<span style=\"color:var(--warn)\">belum diisi</span>'}</dd><dt>Jenis customer</dt><dd>${custPill(k)}</dd><dt>Dokumen tagih usulan</dt><dd>${KD.dokDefault(jc(k), D.cfg)} <span class=\"muted\">· bisa diganti per BAST</span></dd></dl>\n    <div class=\"note info\" style=\"margin-top:12px\">${ic('person', 's')}<span class=\"tx\"><b>DIRECT</b> bila customer = end customer, <b>INDIRECT</b> bila berbeda (huruf besar/kecil, spasi, tanda baca, \"PT\", \"Tbk\", \"Persero\" diabaikan). Selama salah satunya kosong: <b>BELUM TERDEFINISI</b>.</span></div></div></div>`;\n}\nfunction dRiwayat(b) {\n  const r = S.riw[b.k.KontrakID];\n  if (!r || !r.log) return '<div class=\"loading\"><div class=\"spinner\"></div>Memuat riwayat…</div>';\n  const riw = r.riwayat.slice().sort((x, y) => (x.Masuk < y.Masuk ? 1 : -1));\n  return `<div class=\"grid g2\"><div class=\"card\"><h2>Riwayat tahap <small>${riw.length} perpindahan</small></h2><div class=\"tl\">${riw.map(e => `<div class=\"e\"><span class=\"b\"></span><span class=\"w\">${esc(String(e.Masuk).slice(0, 16))}</span><span><b>${esc(String(e.BASTID).replace(b.k.KontrakID + '-', ''))}</b> masuk <b>${esc(labelTahap(e.KodeTahap))}</b>${Number(e.Siklus) > 1 ? ` · siklus ${esc(e.Siklus)}` : ''} · ${esc(namaUser(e.Oleh))}${e.Keterangan ? `<br><span class=\"muted\" style=\"font-size:12px\">${esc(e.Keterangan)}</span>` : ''}</span></div>`).join('') || '<div class=\"muted\">Belum ada.</div>'}</div></div>\n   <div class=\"card\"><h2>Log perubahan <small>${r.bulan ? '3 bulan terakhir' : ''}</small></h2><div class=\"tl\">${r.log.map(l => `<div class=\"e\"><span class=\"b\"></span><span class=\"w\">${esc(String(l.waktu).slice(0, 16))}</span><span><b>${esc(namaUser(l.user))}</b> · <span class=\"pill p-dim\" style=\"font-size:10.5px\">${esc(l.aksi)}</span> ${l.field ? `<span class=\"mono\" style=\"font-size:11.5px\">${esc(l.field)}</span>: ${esc(l.lama) || '—'} → ${esc(l.baru) || '—'}` : ''}${l.catatan ? `<br><span class=\"muted\" style=\"font-size:12px\">${esc(l.catatan)}</span>` : ''}</span></div>`).join('') || '<div class=\"muted\">Belum ada log dalam 3 bulan terakhir.</div>'}</div></div></div>`;\n}\nasync function muatRiwayat(kid, lokasi) {\n  const ada = S.riw[kid];\n  if (ada && ada.log && Date.now() - (ada.t || 0) < 60000) return;\n  try { const r = await call('kontrak.riwayat', { kid, lokasi }); S.riw[kid] = { riwayat: r.riwayat, log: r.log, bulan: r.bulan, t: Date.now() }; }\n  catch (e) { S.riw[kid] = { riwayat: [], log: [], t: Date.now() }; gagal(e); }\n  if (S.drawer === kid && S.dtab === 'riwayat') { const body = document.getElementById('dbody'); const b = bundleDrawer(); if (body && b) body.innerHTML = dRiwayat(b); }\n}\nfunction bindDrawer(b, ro, lama) {\n  const root = document.getElementById('sheet-root'), $d = s => root.querySelector(s), $$d = s => root.querySelectorAll(s), k = b.k, kid = k.KontrakID;\n  $d('#dclose').onclick = $d('#dscrim').onclick = () => closeDrawer();\n  if (!lama) muatPosisi(kid);\n  if ($d('#dprev')) $d('#dprev').onclick = () => stepDrawer(-1);\n  if ($d('#dnext')) { $d('#dnext').onclick = () => stepDrawer(1); $d('#dnext').style.transform = 'scaleX(-1)'; }\n  $d('#dcopy').onclick = () => copyText(k.NoKontrak, 'Nomor kontrak disalin.');\n  $$d('[data-dtab]').forEach(t => t.onclick = () => { S.dtab = t.dataset.dtab; renderDrawer(false, true); });\n  const us = $d('#duic'); if (us && !us.disabled) us.onchange = () => {\n    // F4b.2: segment kosong + UIC COMM-<segment> → segment ikut terisi\n    const f = { UIC: us.value }, seg = (/^COMM-(.+)$/.exec(us.value) || [])[1];\n    if (seg && !KD.t(k.Segment) && aktifRef(D.ref.segment || []).some(x => x.Kode === seg)) f.Segment = seg;\n    if (jalankanOp('kontrak.ubah', kid, { f })) toast(`UIC ${kid}: ${us.value || '(kosong)'}${f.Segment ? ' · Segment ikut diisi ' + seg : ''}. Terkirim ke sheet unit saat Update.`); };\n  // simpan setelah event selesai: menggambar ulang panel di tengah blur/change memicu galat DOM\n  const up = $d('#dupd');\n  const simpanUpd = () => {\n    clearTimeout(S.updT); const el = document.querySelector('#sheet-root #dupd'), raw = el ? el.value : S.updDraft[kid];\n    if (raw === undefined) return false;\n    const v = String(raw).trim().replace(/\\s*\\n\\s*/g, ' '), cur = kontrak(kid);\n    if (!cur || v === KD.t(cur.k.UpdateDetil)) { delete S.updDraft[kid]; return false; }\n    const ok = jalankanOp('kontrak.ubah', kid, { f: { UpdateDetil: v } });\n    if (ok) { delete S.updDraft[kid]; const ps = document.getElementById('dpushSI'), nb = kontrak(kid), st = document.getElementById('dupdSt'); if (ps && nb) ps.textContent = KD.updateSI(nb, D.ref); if (st) st.textContent = 'Tersimpan ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + '.'; }\n    return ok;\n  };\n  if (up && !up.disabled) {\n    up.oninput = () => { S.updDraft[kid] = up.value; const s2 = document.getElementById('dupdSt'); if (s2) s2.textContent = 'Belum disimpan…'; clearTimeout(S.updT); S.updT = setTimeout(() => { if (S.drawer === kid) simpanUpd(); }, 3000); };\n    up.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); simpanUpd(); } };\n    up.onblur = () => { if (S.abaikanBlur) return; setTimeout(simpanUpd, 0); };\n  }\n  if ($d('#dupdSave')) $d('#dupdSave').onmousedown = e => e.preventDefault();   // tetap fokus di kotak; simpan tanpa menggambar ulang\n  if ($d('#dupdSave')) $d('#dupdSave').onclick = () => { if (simpanUpd()) toast('Update detil disimpan.'); else toast('Tidak ada perubahan.'); };\n  const kn = $d('#dkend'); if (kn && !kn.disabled) kn.onchange = () => { const v = kn.value; setTimeout(() => {\n    if (up && !up.disabled) simpanUpd();   // keterangan kendala diambil dari Update detil\n    const jp = v ? D.ref.KD[v] : null, balik = () => { const s2 = document.querySelector('#sheet-root #dkend'); if (s2) s2.value = (KD.kendalaUtama(kontrak(kid) || b) || {}).Jenis || ''; };\n    const jalan = () => {\n      const uLama = (kontrak(kid) || b).k.UIC;\n      if (!jalankanOp('kendala.pilih', kid, { Jenis: v })) { balik(); return; }\n      const nb = kontrak(kid) || b, uBaru = nb.k.UIC;\n      if (jp && jp.UicOtomatis === 'COMM-SEG' && !KD.t(nb.k.Segment)) toast('Kendala: ' + jp.Label + '. Segment kontrak belum diisi: pilih UIC COMM-… di dropdown UIC (segment ikut terisi).', true);\n      else toast((v ? 'Kendala: ' + labelKendala(v) : 'Kendala ditutup') + (uBaru !== uLama ? ` · UIC → ${uBaru} (otomatis)` : '') + (jp && jp.Arsipkan ? ' · kontrak diarsipkan' : '') + '.');\n    };\n    if (jp && jp.Arsipkan) modal(esc(jp.Label) + '?', `<div>${esc(kid)} akan:</div><ul style=\"margin:0;padding-left:18px\">${KD.uicKendala(jp, b.k) ? `<li>UIC → <b>${esc(KD.uicKendala(jp, b.k))}</b></li>` : ''}${jp.DetilOtomatis ? `<li>Update detil → <b>${esc(jp.DetilOtomatis)}</b></li>` : ''}<li><b>Diarsipkan</b> (hilang dari daftar aktif &amp; Perlu Perhatian). Bisa dibuka lagi.</li></ul>\n      <div class=\"muted\" style=\"font-size:12.5px\">Sebelum dilewati, sheet unit menerima nilai akhirnya sekali.</div>`, [{ l: 'Batal', fn: () => { balik(); } }, { l: 'Ya, arsipkan', pri: true, fn: () => { jalan(); if (kontrak(kid) && KD.bool(kontrak(kid).k.Arsip)) renderDrawer(false); } }]);\n    else jalan();\n  }, 0); };\n  const ps = $d('#dpic'); if (ps && !ps.disabled) ps.onchange = () => { if (jalankanOp('kontrak.pic', kid, { PIC: ps.value })) toast(ps.value ? `PIC diatur ke ${ps.value}.` : 'PIC dikosongkan.'); };\n  if ($d('#darsip')) $d('#darsip').onclick = () => arsipModal([kid], () => closeDrawer());\n  if ($d('#dunarsip')) $d('#dunarsip').onclick = () => bukaArsipModal(b);\n  if ($d('#reopenLama')) $d('#reopenLama').onclick = () => reopenModal(b, true);\n  if (ro) return;\n  $$d('.ost').forEach(btn => btn.onclick = () => pindahTahap(b, btn.dataset.b, btn.dataset.t));\n  if ($d('#addBast')) $d('#addBast').onclick = () => bastModal(b, null);\n  $$d('[data-editb]').forEach(x => x.onclick = () => bastModal(b, x.dataset.editb));\n  if ($d('#addKend')) $d('#addKend').onclick = () => kendalaModal(b);\n  $$d('[data-tutup]').forEach(x => x.onclick = () => modal('Kendala selesai?', `<label class=\"of\"><span>Catatan (opsional)</span><input class=\"inp\" id=\"mCat\" maxlength=\"200\" placeholder=\"mis. dokumen revisi sudah diterima\"></label>`,\n    [{ l: 'Batal' }, { l: 'Tandai selesai', pri: true, fn: d => { if (jalankanOp('kendala.tutup', kid, { id: x.dataset.tutup, catatan: d.querySelector('#mCat').value })) toast('Kendala ditandai selesai.'); } }]));\n  if ($d('#editK')) $d('#editK').onclick = () => openKontrakForm(b);\n\n}\ndocument.addEventListener('keydown', e => {\n  if (!S.drawer || e.target.closest('input,select,textarea') || document.querySelector('#overlay-root .scrim')) return;\n  if (e.key === 'j' || e.key === 'J') stepDrawer(1); else if (e.key === 'k' || e.key === 'K') stepDrawer(-1);\n});\n\n/* ---------- aksi detail ---------- */\nfunction pindahTahap(b, bastId, ke) {\n  const x = b.bast.find(z => z.BASTID === bastId), dari = T(x.KodeTahap), t = T(ke);\n  if (!x || x.KodeTahap === ke) return;\n  const mundur = dari && t.Urutan < dari.Urutan;\n  const hari = hariIniStr(), done = t.Kode === KD.KODE_BAST_DONE, adaDetil = !!String(b.k.UpdateDetil || '').trim();\n  modal(`${mundur ? 'Mundur' : 'Pindah'} ke ${esc(t.Label)}?`, `<div class=\"muted\">${esc(x.BASTID)}: ${esc(dari ? dari.Label : x.KodeTahap)} → <b>${esc(t.Label)}</b>${t.Penutup ? '. Ini tahap penutup: BAST menjadi <b>CLOSE</b>, UIC otomatis <b>AR</b>.' : ''}</div>\n    ${done ? `<label class=\"of\"><span>Tanggal BAST Done (wajib)</span><input class=\"inp\" type=\"date\" id=\"mTglD\" value=\"${esc(x.TglBastDone || hari)}\" max=\"${hari}\"><small>Tanggal yang tertulis di dokumen BAST. Ditulis ke UPDATE SI: BAST DONE tanggal dd/mm/yyyy.</small></label>` : ''}\n    ${t.Penutup ? `<label class=\"of\"><span>Tanggal serah terima ke AR (wajib)</span><input class=\"inp\" type=\"date\" id=\"mTglS\" value=\"${esc(x.TglSertimAR || hari)}\" max=\"${hari}\"></label>\n      <label class=\"of\"><span>Nama penerima di AR (wajib)</span><input class=\"inp\" id=\"mPen\" maxlength=\"80\" list=\"mPenList\" value=\"${esc(x.PenerimaAR || '')}\" placeholder=\"ketik nama\"><datalist id=\"mPenList\">${namaPenerimaAR().map(n => `<option value=\"${esc(n)}\">`).join('')}</datalist><small>Ketik bebas; nama yang pernah dipakai muncul sebagai saran.</small></label>` : ''}\n    ${adaDetil ? `<div class=\"note info\" style=\"font-size:12.5px\">${ic('edit', 's')}<span class=\"tx\">Update detil dikosongkan setelah pindah tahap (isi lama tetap ada di Riwayat), supaya sheet unit tidak menerima update lama.</span></div>` : ''}\n    ${mundur ? '<label class=\"of\"><span>Keterangan (wajib saat mundur)</span><input class=\"inp\" id=\"mKet\" maxlength=\"200\" placeholder=\"mis. eviden kurang, kembali dikompulir\"></label>' : ''}`,\n    [{ l: 'Batal' }, { l: mundur ? 'Mundur' : 'Pindah', pri: true, fn: d => {\n      const ket = d.querySelector('#mKet') ? d.querySelector('#mKet').value.trim() : '';\n      if (mundur && !ket) { toast('Mundur tahap wajib disertai keterangan.'); return false; }\n      const data = { id: bastId, ke, ket };\n      if (done) { data.TglBastDone = d.querySelector('#mTglD').value; if (!data.TglBastDone) { toast('Tanggal BAST Done wajib diisi.'); return false; } }\n      if (t.Penutup) { data.TglSertimAR = d.querySelector('#mTglS').value; data.PenerimaAR = d.querySelector('#mPen').value.trim();\n        if (!data.TglSertimAR) { toast('Tanggal serah terima AR wajib diisi.'); return false; } if (!data.PenerimaAR) { toast('Nama penerima di AR wajib diisi.'); return false; } }\n      delete S.updDraft[b.k.KontrakID];\n      if (jalankanOp('bast.tahap', b.k.KontrakID, data)) toast(`${x.BASTID} → ${t.Label}${b.k.PIC && b.k.PIC !== S.me.alias ? ' (dicatat \"bantu\")' : ''}${adaDetil ? '. Update detil dikosongkan; isi lama ada di Riwayat' : ''}.`);\n    } }]);\n}\n/** F4b.1: tanggal BAST Done & serah terima AR di kartu BAST. */\nfunction tglBastHtml(x, ro) {\n  if (!x.TglBastDone && !x.TglSertimAR) return '';\n  const close = KD.bastClose(x, D.ref);\n  return `<div class=\"row\" style=\"gap:6px 14px;font-size:12.5px;margin:6px 0 2px\">${x.TglBastDone ? `<span><b>BAST Done</b> tanggal ${esc(KD.tglTampil(x.TglBastDone))}</span>` : ''}\n    ${x.TglSertimAR || close ? `<span><b>Serah terima AR</b> tanggal ${esc(KD.tglTampil(x.TglSertimAR)) || '—'} · penerima ${x.PenerimaAR ? `<b>${esc(x.PenerimaAR)}</b>` : '<span style=\"color:var(--warn);font-weight:700\">belum diisi</span>'}</span>` : ''}\n    ${ro ? '' : `<button class=\"btn sm ghost\" data-editb=\"${esc(x.BASTID)}\" style=\"padding:2px 10px\">${ic('edit', 's')}Ubah</button>`}</div>`;\n}\n/** Nama penerima AR yang pernah dipakai (saran isian). */\nfunction namaPenerimaAR() { const o = {}; semuaKontrak().forEach(b => KD.hidup(b.bast).forEach(x => { const n = String(x.PenerimaAR || '').trim(); if (n) o[n] = (o[n] || 0) + 1; })); return Object.keys(o).sort((a, c) => o[c] - o[a]).slice(0, 30); }\n/** F4b.2: arsip manual (detail atau beberapa kontrak dari tabel) dengan alasan Selesai / Dobel / Batal. */\nfunction arsipModal(ids, selesai) {\n  if (!ids.length) { toast('Tidak ada kontrak yang bisa diarsipkan (mungkin sudah diarsipkan).'); return; }\n  const semuaClose = ids.every(id => kontrak(id) && kontrak(id).k.StatusKontrak === 'CLOSE');\n  modal(ids.length === 1 ? 'Arsipkan ' + esc(ids[0]) + '?' : 'Arsipkan ' + ids.length + ' kontrak?', `<div class=\"muted\" style=\"font-size:13px\">Kontrak yang diarsipkan tidak tampil di daftar aktif dan Perlu Perhatian. Data tetap tersimpan dan bisa dikembalikan dari filter <b>Diarsipkan</b>.</div>\n    <label class=\"of\"><span>Alasan</span><select class=\"inp\" id=\"mArJ\">${opsi([['SELESAI', 'Selesai (nilai akhir tetap ditulis sekali ke sheet unit)'], ['DOBEL', 'Dobel (tidak dikirim ke sheet)'], ['BATAL', 'Batal (tidak dikirim ke sheet)']], semuaClose ? 'SELESAI' : 'BATAL')}</select></label>\n    <label class=\"of\"><span>Catatan (wajib untuk Dobel / Batal)</span><input class=\"inp\" id=\"mAr\" placeholder=\"mis. dobel dengan K-000044\" maxlength=\"200\"></label>`,\n    [{ l: 'Batal' }, { l: 'Arsipkan', pri: true, fn: d => {\n      const jenis = d.querySelector('#mArJ').value, cat = d.querySelector('#mAr').value.trim();\n      if (jenis !== 'SELESAI' && !cat) { toast('Catatan wajib diisi untuk Dobel / Batal.'); return false; }\n      const ok = ids.filter(id => jalankanOp('kontrak.arsip', id, { jenis, catatan: cat })).length;\n      toast(ok + ' kontrak diarsipkan' + (ids.length - ok ? ' · ' + (ids.length - ok) + ' gagal' : '') + '.'); if (selesai) selesai();\n    } }]);\n}\n/** Kembalikan dari arsip; arsip karena kendala (mis. Kontrak Perpanjangan) = Buka lagi. */\nfunction bukaArsipModal(b) {\n  const kid = b.k.KontrakID, kend = KD.jenisArsip(b.k) === 'KENDALA';\n  modal(kend ? 'Buka lagi ' + esc(kid) + '?' : 'Kembalikan ' + esc(kid) + ' dari arsip?', kend ? `<div class=\"muted\" style=\"font-size:13px\">Kendala ${esc(b.k.AlasanArsip)} diselesaikan, UIC kembali <b>SO-FF</b>, Update detil dikosongkan, kontrak aktif lagi.</div>` : '<div class=\"muted\" style=\"font-size:13px\">Kontrak kembali tampil di daftar aktif.</div>',\n    [{ l: 'Batal' }, { l: kend ? 'Buka lagi' : 'Kembalikan', pri: true, fn: () => { delete S.updDraft[kid]; if (jalankanOp('kontrak.unarsip', kid, {})) { toast(kend ? kid + ' dibuka lagi.' : kid + ' dikembalikan dari arsip.'); renderDrawer(false); } } }]);\n}\nfunction bastModal(b, id) {\n  const k = b.k, x = id ? b.bast.find(z => z.BASTID === id) : null, orders = KD.hidup(b.order), usul = KD.dokDefault(jc(k), D.cfg);\n  const dipilih = x ? String(x.CakupanOrder).split(',').map(s => s.trim()).filter(Boolean) : orders.map(o => o.NoOrder);\n  const sisa = k.JumlahLokasi !== '' ? Math.max(0, Number(k.JumlahLokasi) - KD.hidup(b.bast).filter(z => !x || z.BASTID !== x.BASTID).reduce((a, z) => a + (Number(z.CakupanLokasi) || 0), 0)) : '';\n  modal(x ? 'Ubah ' + esc(x.BASTID) : 'Tambah BAST/BAA', `<div class=\"grid g2\" style=\"gap:12px\">\n    <label class=\"of\"><span>Dokumen tagih</span><select class=\"inp\" id=\"bDok\">${opsi(aktifRef(D.ref.dokTagih).map(d => [d.Kode, d.Kode + ' · ' + d.Label]), x ? x.DokTagih : usul)}</select><small>Usulan untuk customer ${KD.LABEL_JC[jc(k)]}: ${usul}</small></label>\n    <label class=\"of\"><span>Cakupan lokasi</span><input class=\"inp tnum\" id=\"bCak\" type=\"number\" min=\"0\" value=\"${esc(x ? x.CakupanLokasi : (b.bast.length ? sisa : ''))}\" placeholder=\"${k.JumlahLokasi !== '' ? 'sisa ' + sisa + ' dari ' + esc(k.JumlahLokasi) : 'opsional'}\"><small>${k.JumlahLokasi !== '' ? 'Total semua BAST tidak boleh melebihi ' + esc(k.JumlahLokasi) + ' lokasi.' : 'Jumlah lokasi kontrak belum diisi.'}</small></label></div>\n    ${orders.length ? `<div class=\"of\"><span>Cakupan order</span><div class=\"row\" style=\"gap:6px\">${orders.map(o => `<label class=\"chipf ${dipilih.indexOf(o.NoOrder) >= 0 ? 'on' : ''}\" style=\"cursor:pointer\"><input type=\"checkbox\" class=\"bOrd\" value=\"${esc(o.NoOrder)}\" ${dipilih.indexOf(o.NoOrder) >= 0 ? 'checked' : ''} style=\"display:none\">${esc(o.JenisOrder)} ${esc(o.NoOrder)}</label>`).join('')}</div></div>` : '<div class=\"muted\" style=\"font-size:12.5px\">Belum ada SO/MI di kontrak ini.</div>'}\n    ${x ? `<label class=\"of\"><span>No. dokumen BAST/BAA</span><input class=\"inp mono\" id=\"bNo\" value=\"${esc(x.NoDokBAST)}\" maxlength=\"80\"></label>` : ''}\n    ${x && (x.TglBastDone || x.KodeTahap === KD.KODE_BAST_DONE || KD.bastClose(x, D.ref)) ? `<label class=\"of\"><span>Tanggal BAST Done</span><input class=\"inp\" type=\"date\" id=\"bTglD\" value=\"${esc(x.TglBastDone || '')}\"></label>` : ''}\n    ${x && (x.TglSertimAR || KD.bastClose(x, D.ref)) ? `<label class=\"of\"><span>Tanggal serah terima AR</span><input class=\"inp\" type=\"date\" id=\"bTglS\" value=\"${esc(x.TglSertimAR || '')}\"></label>\n      <label class=\"of\"><span>Nama penerima di AR</span><input class=\"inp\" id=\"bPen\" maxlength=\"80\" list=\"bPenList\" value=\"${esc(x.PenerimaAR || '')}\"><datalist id=\"bPenList\">${namaPenerimaAR().map(n => `<option value=\"${esc(n)}\">`).join('')}</datalist></label>` : ''}\n    <label class=\"of\"><span>Keterangan</span><input class=\"inp\" id=\"bKet\" value=\"${esc(x ? x.Keterangan : '')}\" maxlength=\"200\" placeholder=\"mis. lokasi tahap 1\"></label>`,\n    [{ l: 'Batal' }, { l: x ? 'Simpan' : 'Tambah', pri: true, fn: d => {\n      const data = { DokTagih: d.querySelector('#bDok').value, CakupanLokasi: d.querySelector('#bCak').value.trim(), Keterangan: d.querySelector('#bKet').value,\n                     CakupanOrder: [...d.querySelectorAll('.bOrd:checked')].map(c => c.value).join(', ') };\n      if (x) { data.id = x.BASTID; data.NoDokBAST = d.querySelector('#bNo').value;\n        if (d.querySelector('#bTglD')) data.TglBastDone = d.querySelector('#bTglD').value;\n        if (d.querySelector('#bTglS')) { data.TglSertimAR = d.querySelector('#bTglS').value; data.PenerimaAR = d.querySelector('#bPen').value.trim(); } }\n      if (!jalankanOp(x ? 'bast.ubah' : 'bast.tambah', k.KontrakID, data)) return false;\n      toast(x ? 'BAST diperbarui.' : 'BAST ditambahkan.');\n    } }]);\n  setTimeout(() => document.querySelectorAll('.bOrd').forEach(c => c.parentElement.onclick = ev => { ev.preventDefault(); c.checked = !c.checked; c.parentElement.classList.toggle('on', c.checked); }), 50);\n}\nfunction kendalaModal(b) {\n  const basts = KD.hidup(b.bast), def = (bottleneck(b) || basts[basts.length - 1]).BASTID;\n  const isi = bid => {\n    const x = basts.find(z => z.BASTID === bid), close = KD.bastClose(x, D.ref), jenis = aktifRef(D.ref.kendala).filter(j => !close || j.MemicuReopen);\n    return `<label class=\"of\"><span>Jenis kendala</span><select class=\"inp\" id=\"kJ\">${opsi(jenis.map(j => [j.Kode, j.Label + (j.MemicuReopen ? ' · memicu reopen' : '')]))}</select></label>\n     ${close ? `<div class=\"note warn\">${ic('warn', 's')}<span class=\"tx\">${esc(bid)} sudah <b>CLOSE</b>. Kendala ini akan <b>membuka kembali (reopen)</b> BAST: siklus bertambah dan kontrak kembali OPEN.</span></div>\n       <label class=\"of\"><span>Kembali ke tahap</span><select class=\"inp\" id=\"kT\">${opsi(D.ref.tahap.filter(t => t.Aktif && !t.Penutup).map(t => [t.Kode, t.Label]), D.cfg.TAHAP_REOPEN || 'DRAFTING')}</select></label>` : ''}\n     <label class=\"of\"><span>Keterangan</span><input class=\"inp\" id=\"kKet\" maxlength=\"300\" placeholder=\"mis. PIC customer cuti s.d. 25 Nov\"><small>Masuk ke kolom KENDALA DETIL di sheet unit.</small></label>`;\n  };\n  modal('Buka kendala', `<label class=\"of\"><span>BAST</span><select class=\"inp\" id=\"kB\">${opsi(basts.map(x => [x.BASTID, x.BASTID + ' · ' + labelTahap(x.KodeTahap) + (KD.bastClose(x, D.ref) ? ' (CLOSE)' : '')]), def)}</select></label><div id=\"kIsi\">${isi(def)}</div>`,\n    [{ l: 'Batal' }, { l: 'Buka kendala', pri: true, fn: d => {\n      const data = { bastId: d.querySelector('#kB').value, Jenis: d.querySelector('#kJ').value, Keterangan: d.querySelector('#kKet').value.trim() };\n      const kt = d.querySelector('#kT'); if (kt) data.tahapReopen = kt.value;\n      if (!jalankanOp('kendala.buka', b.k.KontrakID, data)) return false;\n      if (kt) delete S.updDraft[b.k.KontrakID];\n      toast(kt ? 'Kendala dibuka dan BAST di-reopen' + (String(b.k.UpdateDetil || '').trim() ? '. Update detil dikosongkan; isi lama ada di Riwayat.' : '.') : 'Kendala dibuka.');\n    } }]);\n  setTimeout(() => { const s = document.getElementById('kB'); if (s) s.onchange = () => { document.getElementById('kIsi').innerHTML = isi(s.value); }; }, 50);\n}\nfunction reopenModal(b) {\n  const jenis = aktifRef(D.ref.kendala).filter(j => j.MemicuReopen), basts = KD.hidup(b.bast);\n  modal('Buka kembali ' + esc(b.k.KontrakID), `<div class=\"muted\">Reopen terjadi karena return atau revisi. Kontrak dipindah dari arsip ke data aktif dengan ID yang sama; BAST masuk siklus baru dan kendalanya dicatat.</div>\n   ${basts.length > 1 ? `<label class=\"of\"><span>BAST</span><select class=\"inp\" id=\"roB\">${opsi(basts.map(x => [x.BASTID, x.BASTID + ' · ' + x.DokTagih]), basts[basts.length - 1].BASTID)}</select></label>` : ''}\n   <label class=\"of\"><span>Alasan (kendala pemicu reopen)</span><select class=\"inp\" id=\"roK\">${opsi(jenis.map(j => [j.Kode, j.Label]))}</select></label>\n   <label class=\"of\"><span>Keterangan (wajib)</span><input class=\"inp\" id=\"roKet\" maxlength=\"300\" placeholder=\"mis. customer minta revisi nilai di BAST\"></label>\n   <label class=\"of\"><span>Kembali ke tahap</span><select class=\"inp\" id=\"roT\">${opsi(D.ref.tahap.filter(t => t.Aktif && !t.Penutup).map(t => [t.Kode, t.Label]), D.cfg.TAHAP_REOPEN || 'DRAFTING')}</select></label>`,\n   [{ l: 'Batal' }, { l: 'Buka kembali', pri: true, fn: d => {\n     const ket = d.querySelector('#roKet').value.trim();\n     if (!ket) { toast('Keterangan wajib diisi.'); return false; }\n     prosesReopenArsip(b.k.KontrakID, { bastId: d.querySelector('#roB') ? d.querySelector('#roB').value : '', Jenis: d.querySelector('#roK').value, Keterangan: ket, tahapReopen: d.querySelector('#roT').value });\n   } }]);\n}\nasync function prosesReopenArsip(kid, data) {\n  const lp = layarProgres('Membuka kembali ' + kid, ['Memindah kontrak, BAST, SO/MI & riwayat dari arsip', 'Membuka kendala & siklus baru BAST', 'Memperbarui indeks']);\n  lp.langkah(0);\n  const t = setTimeout(() => lp.langkah(1), 1500);\n  try {\n    const r = await call('arsip.reopen', Object.assign({ kid }, data));\n    clearTimeout(t); lp.langkah(2);\n    D.base[kid] = r.bundle; hitungView(kid); S.lama = null; S.arsQ = ''; delete S.riw[kid];\n    lp.selesai();\n    S.dlist = [kid]; renderDrawer(false); segarkanTampilan(); toast(`${kid} dibuka kembali dan kembali ke data aktif.`);\n  } catch (e) { clearTimeout(t); lp.selesai(); modalGagal(e); }\n}\nfunction orderModal(b, id) {\n  const o = id ? b.order.find(z => z.OrderID === id) : { JenisOrder: 'SO', NoOrder: '', JenisLayanan: '', JenisPekerjaan: '', JumlahLokasi: '', Keterangan: '' };\n  const acts = [{ l: 'Batal' }];\n  if (id) acts.push({ l: 'Hapus', fn: () => { modal('Hapus ' + esc(o.NoOrder) + '?', '<div class=\"muted\">SO/MI ditandai terhapus (tetap tercatat di Log).</div>', [{ l: 'Batal' }, { l: 'Hapus', pri: true, fn: () => { if (jalankanOp('order.hapus', b.k.KontrakID, { id })) toast('SO/MI dihapus.'); } }]); } });\n  acts.push({ l: id ? 'Simpan' : 'Tambah', pri: true, fn: d => {\n    const v = s => d.querySelector(s).value.trim();\n    const data = { o: { OrderID: id || '', JenisOrder: v('#oJ'), NoOrder: v('#oNo'), JenisLayanan: v('#oLay'), JenisPekerjaan: v('#oPek'), JumlahLokasi: v('#oLok'), Keterangan: v('#oKet') } };\n    if (!jalankanOp('order.simpan', b.k.KontrakID, data)) return false;\n    toast(id ? 'SO/MI diperbarui.' : 'SO/MI ditambahkan.');\n  } });\n  modal(id ? 'Ubah ' + esc(KD.teksOrder(o)) : 'Tambah SO/MI', `<div class=\"grid g2\" style=\"gap:12px\"><label class=\"of\"><span>Jenis</span><select class=\"inp\" id=\"oJ\">${opsi(['SO', 'MI'], o.JenisOrder)}</select></label><label class=\"of\"><span>No. order *</span><input class=\"inp mono\" id=\"oNo\" value=\"${esc(o.NoOrder)}\" maxlength=\"60\"></label>\n   <label class=\"of\"><span>Jenis layanan</span><input class=\"inp\" id=\"oLay\" value=\"${esc(o.JenisLayanan)}\" maxlength=\"60\"></label><label class=\"of\"><span>Jenis pekerjaan</span><input class=\"inp\" id=\"oPek\" value=\"${esc(o.JenisPekerjaan)}\" maxlength=\"60\"></label>\n   <label class=\"of\"><span>Jumlah lokasi</span><input class=\"inp tnum\" id=\"oLok\" type=\"number\" min=\"0\" value=\"${esc(o.JumlahLokasi)}\"></label><label class=\"of\"><span>Keterangan</span><input class=\"inp\" id=\"oKet\" value=\"${esc(o.Keterangan)}\" maxlength=\"200\"></label></div>`, acts);\n}\n\n/* ---------- form tambah / ubah kontrak (panel geser) ---------- */\nfunction openKontrakForm(b) {\n  const k = b ? b.k : null;\n  S.kfm = k ? { NoKontrak: k.NoKontrak, JenisDok: k.JenisDok, NamaPelanggan: k.NamaPelanggan, EndCustomer: k.EndCustomer, JudulKontrak: k.JudulKontrak, TahunProject: k.TahunProject,\n               Populasi: k.Populasi, Segment: k.Segment, NilaiKontrak: k.NilaiKontrak, JumlahLokasi: k.JumlahLokasi, PIC: k.PIC, UIC: k.UIC || '', SOBelum: KD.bool(k.SOBelum) ? 'TRUE' : '', alasan: '',\n               soTeks: KD.hidup(b.order).map(o => KD.teksOrder(o)).join(', ') }\n            : { NoKontrak: '', JenisDok: '', NamaPelanggan: '', EndCustomer: '', JudulKontrak: '', TahunProject: String(new Date().getFullYear()), Populasi: '', Segment: '', NilaiKontrak: '', JumlahLokasi: '',\n                PIC: can('pic.atur') ? '' : (S.me.alias || ''), UIC: aktifRef(D.ref.uic).some(x => x.Kode === 'SO-FF') ? 'SO-FF' : '', SOBelum: '', orders: [{ JenisOrder: 'SO', NoOrder: '', JenisLayanan: '', JenisPekerjaan: '', JumlahLokasi: '' }], buatBast: true, dokTagih: '' };\n  S.kfmAwal = isiKForm(S.kfm);\n  if (!b && S.kfmDraft) { S.kfm = S.kfmDraft; S.kfmDraft = null; setTimeout(() => toast('Melanjutkan isian kontrak baru yang belum disimpan.'), 200); }\n  S.kfmOrig = b || null; S.kfmErr = '';\n  const keep = S.drawer; S.drawerSimpan = keep;\n  renderKForm(true);\n  setTimeout(() => { const el = document.querySelector('#overlay-root #fNo'); if (el) el.focus(); }, 80);\n}\nfunction closeKForm() { const r = document.getElementById('kform-root'); if (r) r.remove(); }\nfunction goyang(el) { if (!el) return; el.classList.remove('goyang'); void el.offsetWidth; el.classList.add('goyang'); toast('Klik Batal atau ✕ untuk menutup. Isian tidak hilang bila diklik di luar.'); }\nconst isiKForm = F => JSON.stringify(F);\n/** Tutup form kontrak: konfirmasi bila isian berubah; isian kontrak BARU yang belum disimpan diingat untuk dibuka lagi (C12). */\nfunction tutupKFormTanya() {\n  const F = S.kfm; if (!F) { closeKForm(); return; }\n  const berubah = isiKForm(F) !== S.kfmAwal;\n  if (berubah && !S.kfmOrig) { S.kfmDraft = KD.salin(F); closeKForm(); toast('Isian kontrak baru disimpan sementara. Klik Tambah kontrak untuk melanjutkan.'); return; }\n  if (berubah && !confirm('Perubahan data kontrak belum disimpan. Tutup dan buang perubahan?')) return;\n  closeKForm();\n}\nfunction dupeLokal(no) {\n  const nk = KD.normKey(no); if (!nk) return null;\n  const own = S.kfmOrig ? S.kfmOrig.k.KontrakID : null;\n  return semuaKontrak().find(b => b.k.KontrakID !== own && (b.k.NoKontrakNorm === nk || (b.alias || []).some(a => a.AliasNorm === nk))) || null;\n}\nfunction renderKForm(opening) {\n  const F = S.kfm, O = S.kfmOrig, baru = !O;\n  let root = document.getElementById('kform-root');\n  if (!root) { root = document.createElement('div'); root.id = 'kform-root'; document.getElementById('overlay-root').appendChild(root); }\n  const sc = root.querySelector('.dbody') ? root.querySelector('.dbody').scrollTop : 0, d = dupeLokal(F.NoKontrak), jcF = KD.jenisCustomer(F.NamaPelanggan, F.EndCustomer), usul = KD.dokDefault(jcF, D.cfg);\n  const nomorBerubah = O && KD.normKey(F.NoKontrak) !== O.k.NoKontrakNorm && F.NoKontrak.trim();\n  const nilai = KD.bacaRupiah(F.NilaiKontrak);\n  root.innerHTML = `<div><div class=\"dscrim\" id=\"kfScrim\" style=\"z-index:60;${opening ? '' : 'animation:none'}\"></div>\n  <aside class=\"drawer\" role=\"dialog\" aria-modal=\"true\" aria-label=\"${baru ? 'Tambah kontrak' : 'Ubah kontrak'}\" style=\"width:min(680px,100vw);z-index:61;${opening ? '' : 'animation:none'}\">\n   <div class=\"dhead\" style=\"padding-bottom:14px\"><div class=\"dtop\"><button class=\"iconbtn\" id=\"kfClose\" aria-label=\"Tutup\">${ic('x')}</button><div><div class=\"eyebrow\">${baru ? 'Kontrak baru' : 'Ubah data kontrak'}</div><div style=\"font-weight:800;font-size:18px\">${baru ? 'Tambah kontrak' : esc(O.k.KontrakID)}</div></div></div></div>\n   <div class=\"dbody\">\n    <div class=\"sect\"><div class=\"eyebrow\">Identitas</div>\n     <label class=\"of\"><span>No. kontrak *</span><input class=\"inp mono\" id=\"fNo\" value=\"${esc(F.NoKontrak)}\" maxlength=\"120\" autocomplete=\"off\" spellcheck=\"false\"></label>\n     <div id=\"fDupe\">${d ? `<div class=\"dupe\">${ic('warn', 's')} Nomor ini sudah terdaftar sebagai <b>${esc(d.k.KontrakID)}</b> (${esc(custName(d.k))}). <button type=\"button\" class=\"btn sm ghost\" data-buka=\"${esc(d.k.KontrakID)}\">Buka</button></div>` : F.NoKontrak ? `<div class=\"muted\" style=\"font-size:11.5px;margin-top:4px\">Kunci pencocokan: <span class=\"mono\">${esc(KD.normKey(F.NoKontrak))}</span>. Kontrak lama di arsip dicek saat menyimpan.</div>` : ''}</div>\n     ${nomorBerubah ? `<label class=\"of\"><span>Alasan koreksi nomor</span><input class=\"inp\" id=\"fAlasan\" value=\"${esc(F.alasan)}\" maxlength=\"200\" placeholder=\"mis. salah ketik, sesuai dokumen kontrak\"><small>Nomor lama <span class=\"mono\">${esc(O.k.NoKontrak)}</span> disimpan sebagai <b>nomor lama</b>, supaya baris di sheet unit tetap dikenali. ID ${esc(O.k.KontrakID)} tidak berubah.</small></label>` : ''}\n     <label class=\"of\"><span>Judul kontrak *</span><input class=\"inp\" id=\"fJudul\" value=\"${esc(F.JudulKontrak)}\" maxlength=\"200\"></label>\n     <div class=\"grid g2\" style=\"gap:12px\">\n      <label class=\"of\"><span>Tahun project</span><input class=\"inp tnum\" id=\"fTahun\" value=\"${esc(F.TahunProject)}\" maxlength=\"4\" inputmode=\"numeric\"></label></div></div>\n    <div class=\"sect\"><div class=\"eyebrow\">Customer</div>\n     <div class=\"grid g2\" style=\"gap:12px\"><label class=\"of\"><span>Customer (direct)</span><input class=\"inp\" id=\"fPel\" value=\"${esc(F.NamaPelanggan)}\" maxlength=\"120\"></label><label class=\"of\"><span>End customer</span><input class=\"inp\" id=\"fEnd\" value=\"${esc(F.EndCustomer)}\" maxlength=\"120\"></label></div>\n     <div id=\"fJc\">${custPill({ NamaPelanggan: F.NamaPelanggan, EndCustomer: F.EndCustomer })} <span class=\"muted\" style=\"font-size:12px\">· usulan dokumen tagih <b>${usul}</b></span></div></div>\n    <div class=\"sect\"><div class=\"eyebrow\">Nilai & referensi</div>\n     <div class=\"grid g2\" style=\"gap:12px\"><label class=\"of\"><span>Nilai kontrak</span><input class=\"inp tnum\" id=\"fNilai\" inputmode=\"numeric\" value=\"${esc(ribuan(F.NilaiKontrak))}\" placeholder=\"mis. 1.250.000.000\"><small id=\"fRp\">${F.NilaiKontrak !== '' ? (nilai.e ? '<span style=\"color:var(--crit)\">bukan angka</span>' : rp(nilai.v)) : ''}</small></label>\n      <label class=\"of\"><span>Jumlah lokasi</span><input class=\"inp tnum\" id=\"fLok\" type=\"number\" min=\"1\" value=\"${esc(F.JumlahLokasi)}\" placeholder=\"isi bila BAST parsial\"><small>Hanya untuk BAST parsial.</small></label>\n      <label class=\"of\"><span>Segment</span><select class=\"inp\" id=\"fSeg\">${opsi(aktifRef(D.ref.segment).map(x => [x.Kode, x.Label]), F.Segment, '—')}</select></label>\n      <label class=\"of\"><span>PIC</span><select class=\"inp\" id=\"fPic\" ${can('pic.atur') ? '' : 'disabled'}>${opsi(picList().concat(F.PIC && picList().indexOf(F.PIC) < 0 ? [F.PIC] : []), F.PIC, '— Tanpa PIC —')}</select><small>${can('pic.atur') ? '' : 'PIC sementara = Anda; admin bisa menggantinya.'}</small></label>\n      <label class=\"of\"><span>UIC</span><select class=\"inp\" id=\"fUic\">${opsi(aktifRef(D.ref.uic).map(x => x.Kode).concat(F.UIC && !aktifRef(D.ref.uic).some(x => x.Kode === F.UIC) ? [F.UIC] : []), F.UIC, '—')}</select><small>Unit penanggung jawab.</small></label></div></div>\n    ${!baru ? `<div class=\"sect\"><div class=\"eyebrow\">SO / MI</div>\n     <label class=\"of\"><span>Nomor SO/MI, pisah koma</span><input class=\"inp mono\" id=\"fSoTeks\" value=\"${esc(F.soTeks)}\" placeholder=\"mis. SO 4100012345, MI 22-0451\" ${F.SOBelum ? 'disabled' : ''}><small>Tanpa awalan dianggap SO. Nomor yang dihapus dari daftar ikut dihapus dari kontrak.</small></label>\n     <label class=\"row\" style=\"gap:8px;font-size:13px\"><input type=\"checkbox\" class=\"chk\" id=\"fSoBelum\" ${F.SOBelum ? 'checked' : ''} ${F.soTeks.trim() ? 'disabled' : ''}> <span><b>SO/MI belum ditemukan</b> <span class=\"muted\">· dihitung terisi di Kelengkapan data sampai nomornya diisi</span></span></label></div>` : ''}\n    ${baru ? `<div class=\"sect\"><div class=\"eyebrow\">SO / MI</div>\n     ${F.orders.map((o, i) => `<div class=\"orow\"><select class=\"inp\" data-o=\"${i}\" data-f=\"JenisOrder\" aria-label=\"Jenis order\">${opsi(['SO', 'MI'], o.JenisOrder)}</select><input class=\"inp mono\" data-o=\"${i}\" data-f=\"NoOrder\" value=\"${esc(o.NoOrder)}\" placeholder=\"No. SO/MI\" aria-label=\"No. order\"><input class=\"inp\" data-o=\"${i}\" data-f=\"JenisLayanan\" value=\"${esc(o.JenisLayanan)}\" placeholder=\"Layanan\" aria-label=\"Layanan\"><input class=\"inp\" data-o=\"${i}\" data-f=\"JenisPekerjaan\" value=\"${esc(o.JenisPekerjaan)}\" placeholder=\"Pekerjaan\" aria-label=\"Pekerjaan\"><input class=\"inp tnum\" data-o=\"${i}\" data-f=\"JumlahLokasi\" value=\"${esc(o.JumlahLokasi)}\" placeholder=\"Lok.\" aria-label=\"Lokasi\"><button type=\"button\" class=\"iconbtn\" data-odel=\"${i}\" aria-label=\"Hapus baris\">${ic('x', 's')}</button></div>`).join('')}\n     <button type=\"button\" class=\"btn sm ghost\" id=\"fAddO\" style=\"align-self:flex-start\">${ic('add', 's')}Tambah SO/MI</button>\n     <label class=\"row\" style=\"gap:8px;font-size:13px\"><input type=\"checkbox\" class=\"chk\" id=\"fSoBelum\" ${F.SOBelum ? 'checked' : ''}> <span><b>SO/MI belum ditemukan</b> <span class=\"muted\">· boleh dikosongkan dulu</span></span></label></div>\n    <div class=\"sect\"><div class=\"eyebrow\">BAST pertama</div>\n     <div class=\"swrow\"><div style=\"flex:1\"><b>Buat BAST-1 sekarang</b><small>Masuk tahap ${esc(labelTahap(KD.tahapPertama(D.ref)))} dengan cakupan semua SO/MI di atas.</small></div><button type=\"button\" class=\"toggle ${F.buatBast ? 'on' : ''}\" id=\"fBast\" aria-pressed=\"${F.buatBast}\" aria-label=\"Buat BAST-1\"></button></div>\n     ${F.buatBast ? `<label class=\"of\"><span>Dokumen tagih</span><select class=\"inp\" id=\"fDok\">${opsi(aktifRef(D.ref.dokTagih).map(x => [x.Kode, x.Kode + ' · ' + x.Label]), F.dokTagih || usul)}</select><small>Usulan mengikuti jenis customer; bisa diganti per BAST kapan saja.</small></label>` : ''}</div>` : ''}\n    <div id=\"fErr\">${S.kfmErr ? `<div class=\"note crit\">${ic('warn', 's')}<span class=\"tx\">${esc(S.kfmErr)}</span></div>` : ''}</div>\n   </div>\n   <div class=\"sfoot\"><button class=\"btn\" id=\"kfCancel\">Batal</button><button class=\"btn pri\" id=\"kfSave\">${ic('check', 's')}${baru ? 'Simpan kontrak' : 'Simpan perubahan'}</button></div>\n  </aside></div>`;\n  root.querySelector('.dbody').scrollTop = sc;\n  bindKForm();\n}\nfunction bindKForm() {\n  const root = document.getElementById('kform-root'), q = s => root.querySelector(s), F = S.kfm;\n  q('#kfClose').onclick = q('#kfCancel').onclick = tutupKFormTanya;\n  q('#kfScrim').onclick = () => goyang(root.querySelector('.drawer'));\n  const upd = (sel, key, render) => { const el = q(sel); if (!el) return; el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { F[key] = el.value; if (render) render(); }); };\n  const segarJc = () => { const j = KD.jenisCustomer(F.NamaPelanggan, F.EndCustomer); q('#fJc').innerHTML = `${custPill({ NamaPelanggan: F.NamaPelanggan, EndCustomer: F.EndCustomer })} <span class=\"muted\" style=\"font-size:12px\">· usulan dokumen tagih <b>${KD.dokDefault(j, D.cfg)}</b></span>`; };\n  const segarNo = () => { const pos = q('#fNo').selectionStart; const berubah = S.kfmOrig && (KD.normKey(F.NoKontrak) !== S.kfmOrig.k.NoKontrakNorm) !== !!q('#fAlasan'); if (berubah) { renderKForm(false); const n = q('#fNo'); n.focus(); n.setSelectionRange(pos, pos); return; } const d = dupeLokal(F.NoKontrak); q('#fDupe').innerHTML = d ? `<div class=\"dupe\">${ic('warn', 's')} Nomor ini sudah terdaftar sebagai <b>${esc(d.k.KontrakID)}</b> (${esc(custName(d.k))}). <button type=\"button\" class=\"btn sm ghost\" data-buka=\"${esc(d.k.KontrakID)}\">Buka</button></div>` : F.NoKontrak ? `<div class=\"muted\" style=\"font-size:11.5px;margin-top:4px\">Kunci pencocokan: <span class=\"mono\">${esc(KD.normKey(F.NoKontrak))}</span>. Kontrak lama di arsip dicek saat menyimpan.</div>` : ''; bindBuka(); };\n  const bindBuka = () => root.querySelectorAll('[data-buka]').forEach(b => b.onclick = () => { closeKForm(); openDrawer(b.dataset.buka); });\n  upd('#fNo', 'NoKontrak', segarNo); upd('#fJudul', 'JudulKontrak'); upd('#fJenis', 'JenisDok'); upd('#fTahun', 'TahunProject'); upd('#fPel', 'NamaPelanggan', segarJc); upd('#fEnd', 'EndCustomer', segarJc);\n  // F4b.2: titik ribuan muncul sendiri saat mengetik (tersimpan tetap angka)\n  if (q('#fNilai')) q('#fNilai').addEventListener('input', () => { const el = q('#fNilai'); if (!/^[\\d.]*$/.test(el.value)) return; const akhir = el.value.length - el.selectionStart, v = ribuan(el.value.replace(/\\./g, '')); if (v !== el.value) { el.value = v; const p = Math.max(0, v.length - akhir); try { el.setSelectionRange(p, p); } catch (e) { /* abaikan */ } } });\n  upd('#fNilai', 'NilaiKontrak', () => { const n = KD.bacaRupiah(F.NilaiKontrak); q('#fRp').innerHTML = F.NilaiKontrak !== '' ? (n.e ? '<span style=\"color:var(--crit)\">bukan angka</span>' : rp(n.v)) : ''; });\n  upd('#fLok', 'JumlahLokasi');\n  if (q('#fSoTeks')) q('#fSoTeks').addEventListener('input', () => { const kos = !F.soTeks.trim(); F.soTeks = q('#fSoTeks').value; if (kos !== !F.soTeks.trim()) { const c = q('#fSoBelum'); if (c) c.disabled = !!F.soTeks.trim(); } });\n  if (q('#fSoBelum')) q('#fSoBelum').onchange = () => { F.SOBelum = q('#fSoBelum').checked ? 'TRUE' : ''; const t = q('#fSoTeks'); if (t) t.disabled = !!F.SOBelum; }; upd('#fSeg', 'Segment'); upd('#fPic', 'PIC'); upd('#fUic', 'UIC'); upd('#fAlasan', 'alasan'); upd('#fDok', 'dokTagih');\n  bindBuka();\n  root.querySelectorAll('[data-o]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { F.orders[+el.dataset.o][el.dataset.f] = el.value; }));\n  root.querySelectorAll('[data-odel]').forEach(b => b.onclick = () => { F.orders.splice(+b.dataset.odel, 1); renderKForm(false); });\n  if (q('#fAddO')) q('#fAddO').onclick = () => { F.orders.push({ JenisOrder: 'SO', NoOrder: '', JenisLayanan: '', JenisPekerjaan: '', JumlahLokasi: '' }); renderKForm(false); };\n  if (q('#fBast')) q('#fBast').onclick = () => { F.buatBast = !F.buatBast; renderKForm(false); };\n  q('#kfSave').onclick = simpanKontrak;\n}\nfunction simpanKontrak() {\n  const F = S.kfm, O = S.kfmOrig, err = m => { S.kfmErr = m; renderKForm(false); const b = document.querySelector('#kform-root .dbody'); if (b) b.scrollTop = 1e5; };\n  const d = dupeLokal(F.NoKontrak);\n  if (d) return err(`No. kontrak sudah terdaftar sebagai ${d.k.KontrakID}. Buka kontrak itu, atau bila penulisannya berbeda, koreksi nomornya di sana.`);\n  const f = {}; KD.FIELD_KONTRAK.forEach(c => { if (c in F) f[c] = F[c]; });\n  try {\n    if (!O) {\n      const kid = jalankanOp('kontrak.buat', null, { f, orders: F.orders, buatBast: F.buatBast, dokTagih: F.buatBast ? (F.dokTagih || '') : '' }, { lempar: true });\n      closeKForm(); S.kfmDraft = null; S.kf.st = 'OPEN'; S.kf.q = ''; if (S.page !== 'kontrak') go('kontrak'); else rerenderKontrak();\n      setTimeout(() => openDrawer(kid), 320); toast('Kontrak didaftarkan. Nomor kontrak lama di arsip dicek server; bila dobel, Anda diberi tahu.');\n    } else {\n      const ch = KD.FIELD_KONTRAK.filter(c => String(f[c] ?? '') !== String(O.k[c] ?? '')), soLama = KD.hidup(O.order).map(o => KD.teksOrder(o)).join(', '), soUbah = F.soTeks.trim() !== soLama;\n      if (!ch.length && !soUbah) { closeKForm(); toast('Tidak ada perubahan.'); return; }\n      const patch = {}; ch.forEach(c => { patch[c] = f[c]; });\n      if (ch.length) jalankanOp('kontrak.ubah', O.k.KontrakID, { f: patch, alasan: F.alasan }, { lempar: true });\n      if (soUbah) jalankanOp('order.daftar', O.k.KontrakID, { teks: F.soTeks }, { lempar: true });\n      closeKForm(); toast(ch.indexOf('NoKontrak') >= 0 ? 'Disimpan. Nomor lama disimpan sebagai alias.' : 'Data kontrak disimpan.');\n    }\n  } catch (e) { err(e.message || String(e)); }\n}\n\n/* ================= F2 · Upload Excel dengan template SKM (§11.0) ================= */\nS.up = { step: 1, file: '', rowsRaw: [], soRaw: [], rows: [], so: [], mode: 'lewati', f: 'all', tab: 'kontrak', hasil: null, ada: {}, progres: null };\nconst BAGIAN = 150;\nconst ST_UP = { baru: ['p-ok', 'Baru'], peringatan: ['p-warn', 'Baru · peringatan'], ada: ['p-dim', 'Sudah ada'], error: ['p-crit', 'Error'] };\nconst LBL_KOL = { JudulKontrak: 'Judul', JenisDok: 'Jenis dok', TahunProject: 'Tahun', Populasi: 'Populasi', NamaPelanggan: 'Customer', EndCustomer: 'End customer', Segment: 'Segment', NilaiKontrak: 'Nilai', JumlahLokasi: 'Jumlah lokasi', PIC: 'PIC' };\n\nfunction resetUpload() { S.up = { step: 1, file: '', rowsRaw: [], soRaw: [], rows: [], so: [], mode: 'lewati', f: 'all', tab: 'kontrak', hasil: null, ada: {}, progres: null }; }\nfunction cariNomorUpload(nk) {\n  const lokal = semuaKontrak().find(b => b.k.NoKontrakNorm === nk || (b.alias || []).some(a => a.AliasNorm === nk));\n  if (lokal) return { KontrakID: lokal.k.KontrakID, NoKontrak: lokal.k.NoKontrak, lokasi: 'AKTIF', viaAlias: lokal.k.NoKontrakNorm !== nk };\n  return S.up.ada[nk] || null;\n}\nfunction periksaUlang() {\n  const U = S.up;\n  U.rows = KD.periksaUpload(U.rowsRaw, { ref: D.ref, cfg: D.cfg, pic: picList(), bolehPic: can('pic.atur'), alias: S.me.alias || '', hariIni: D.hariIni || hariIniStr(), cariNomor: cariNomorUpload });\n  U.so = KD.periksaSO(U.soRaw, U.rows, cariNomorUpload);\n}\nfunction ringkasUpload() {\n  const U = S.up, r = U.rows, c = st => r.filter(o => o.st === st).length, ada = r.filter(o => o.st === 'ada');\n  const bisaUbah = o => o.ada && o.ada.lokasi === 'AKTIF' && KD.perubahanUpload(o, (kontrak(o.ada.KontrakID) || {}).k).length > 0;\n  const upd = U.mode === 'perbarui' ? ada.filter(bisaUbah).length : 0;\n  return { total: r.length, baru: c('baru'), warn: c('peringatan'), ada: ada.length, upd, lewat: ada.length - upd, err: c('error'),\n           soOk: U.so.filter(s => s.st === 'ok').length + r.filter(o => o.st !== 'error').reduce((a, o) => a + (o.orders || []).length, 0), soErr: U.so.filter(s => s.st === 'error').length };\n}\nasync function bacaFileUpload(file) {\n  const U = S.up;\n  if (!/\\.xlsx$/i.test(file.name)) { modal('Bukan file .xlsx', `<div class=\"note warn\">${ic('warn', 's')}<span class=\"tx\">Pilih file Excel berakhiran <b>.xlsx</b>. File .xls lama: buka di Excel lalu <i>Save As → Excel Workbook (.xlsx)</i>.</span></div>`, [{ l: 'Mengerti', pri: true }]); return; }\n  const lp = layarProgres('Membaca ' + file.name, ['Membuka file Excel', 'Mengenali kolom', 'Mencocokkan nomor dengan semua kontrak (termasuk arsip)', 'Memeriksa setiap baris']);\n  try {\n    lp.langkah(0);\n    const sheets = await XLSXR.baca(await file.arrayBuffer());\n    lp.langkah(1);\n    const cari = (nama, def) => { const s = sheets.find(x => x.nama.toLowerCase() === nama) || sheets.find(x => KD.barisDariAoa(x.aoa, def)); return s ? KD.barisDariAoa(s.aoa, def) : null; };\n    const rows = cari('kontrak', KD.KOL_UPLOAD);\n    if (!rows) { lp.selesai(); modal('Bukan template SKM', `<div class=\"note warn\">${ic('warn', 's')}<span class=\"tx\">Tidak ada tab <b>Kontrak</b> dengan kolom <b>No. Kontrak</b> di file <span class=\"mono\">${esc(file.name)}</span>. Unduh template dari halaman ini, isi, lalu upload lagi.</span></div><div class=\"muted\" style=\"font-size:12px\">Sheet FF format lama (kolom NO WO/SPK/KL, STATUS AWAL, …) dibaca lewat <b>Import data lama</b>.</div>`, [{ l: 'Tutup' }, { l: 'Buka Import data lama', pri: true, fn: () => go('import') }]); return; }\n    if (!rows.length) { lp.selesai(); toast('Tab Kontrak masih kosong.', true); return; }\n    if (rows.length > 1000) { lp.selesai(); toast(`File berisi ${rows.length} baris. Maksimal 1.000 per upload; pecah jadi beberapa file.`, true); return; }\n    const soSheet = sheets.find(x => /^so[_ ]?mi$/i.test(x.nama)), so = soSheet ? (KD.barisDariAoa(soSheet.aoa, KD.KOL_SO) || []) : [];\n    lp.langkah(2);\n    const nomor = [...new Set(rows.map(r => KD.normKey(r.no)).concat(so.map(r => KD.normKey(r.no))).filter(Boolean))];\n    const ada = {};\n    for (let i = 0; i < nomor.length; i += 500) Object.assign(ada, (await call('upload.cekNomor', { nomor: nomor.slice(i, i + 500) })).ada);\n    lp.langkah(3);\n    Object.assign(U, { file: file.name, rowsRaw: rows, soRaw: so, ada, step: 3, f: 'all', tab: 'kontrak' });\n    periksaUlang();\n    lp.selesai();\n    renderUpload();\n  } catch (e) { lp.selesai(); modalGagal({ kode: e.kode, pesan: e.pesan || e.message || String(e) }); }\n}\nfunction stepperUpload(cur) {\n  return `<div class=\"ustep\">${['Unduh template', 'Pilih file', 'Periksa', 'Selesai'].map((s, i) => `<div class=\"${i + 1 < cur ? 'done' : (i + 1 === cur || (cur === 1 && i === 1)) ? 'on' : ''}\"><i>${i + 1 < cur ? '✓' : i + 1}</i><span>${s}</span></div>`).join('<b></b>')}</div>`;\n}\nfunction viewUpload() {\n  if (!D.siap) return '<div class=\"loading\"><div class=\"spinner\"></div>Memuat data aktif…</div>';\n  const U = S.up;\n  if (U.step === 1) return `<div class=\"card\" style=\"display:flex;flex-direction:column;gap:16px\">${stepperUpload(1)}\n   <div class=\"grid g2\">\n    <div class=\"ucard\"><div class=\"uic\">${ic('doc')}</div><div><h3>1. Unduh template</h3><div class=\"muted\">Satu baris = satu kontrak, termasuk kolom <b>No. SO</b> dan <b>No. MI</b> (banyak nomor dipisah koma). Dropdown Populasi, Segment, PIC, Tahap, Kendala mengikuti Pengaturan saat diunduh. Kolom merah wajib.</div>\n      <div class=\"row\" style=\"margin-top:12px\"><button class=\"btn pri\" id=\"upTpl\">${ic('dl', 's')}Unduh template</button></div></div></div>\n    <label class=\"drop\" id=\"upDrop\" tabindex=\"0\"><input type=\"file\" id=\"upFile\" accept=\".xlsx\" hidden>\n      <div class=\"uic big\">${ic('up2')}</div><h3>2. Upload file yang sudah diisi</h3><div class=\"muted\">Tarik file .xlsx ke sini, atau <b style=\"color:var(--accent)\">klik untuk memilih</b>.</div>\n      <div class=\"dim\" style=\"font-size:12px\">Belum ada yang disimpan sampai Anda menekan <b>Simpan</b> di langkah berikutnya.</div></label>\n   </div>\n   <div class=\"ucard\" style=\"align-items:center\"><div class=\"uic\">${ic('dl')}</div><div style=\"flex:1\"><h3>Punya sheet FF format lama?</h3><div class=\"muted\">Untuk memindahkan data lama sekali jalan (kolom STATUS AWAL, KENDALA UMUM, dst.) tidak perlu menyalin ke template. Pakai <b>Import data lama</b>.</div></div><button class=\"btn ton\" data-go2=\"import\">Import sheet FF lama ${ic('chevR', 's')}</button></div>\n   <div class=\"note info\">${ic('shield', 's')}<span class=\"tx\">Aturan: nomor yang sudah ada di SKM (termasuk <b>nomor lama</b> dan kontrak di arsip) dilewati atau diperbarui sesuai pilihan Anda; baris error tidak disimpan; setiap kontrak dapat BAST-1 otomatis; semua tercatat di Log atas nama <b>${esc(S.me.nama)}</b>. Maksimal 1.000 kontrak per file.</span></div>\n  </div>`;\n  if (U.step === 3) {\n    const R = ringkasUpload(), flt = U.rows.filter(o => U.f === 'all' || o.st === U.f), simpanN = R.baru + R.warn + R.upd, sib = !!U.progres;\n    const tile = (f, n, l, cls) => `<button class=\"utile ${cls} ${U.f === f ? 'on' : ''}\" data-uf=\"${f}\" ${sib ? 'disabled' : ''}><b class=\"tnum\">${n}</b><span>${l}</span></button>`;\n    return `<div class=\"card\" style=\"display:flex;flex-direction:column;gap:14px\">${stepperUpload(3)}\n     <div class=\"row\"><span class=\"pill p-dim\">${ic('doc', 's')} ${esc(U.file)}</span><span class=\"muted\">${R.total} baris kontrak · ${U.rows.reduce((a, o) => a + (o.orders || []).length, 0) + U.so.length} SO/MI</span><span class=\"sp\"></span><button class=\"btn sm\" id=\"upGanti\" ${sib ? 'disabled' : ''}>Ganti file</button></div>\n     <div class=\"utiles\">${tile('all', R.total, 'Semua baris', '')}${tile('baru', R.baru, 'Siap dibuat', 'ok')}${tile('peringatan', R.warn, 'Dibuat dengan peringatan', 'warn')}${tile('ada', R.ada, U.mode === 'perbarui' ? `Sudah ada · ${R.upd} diperbarui` : 'Sudah ada · dilewati', 'dim')}${tile('error', R.err, 'Error · tidak disimpan', 'crit')}</div>\n     <div class=\"row\"><span style=\"font-weight:600\">Bila nomor sudah ada di SKM:</span>\n      <div class=\"seg\" role=\"group\">${[['lewati', 'Lewati'], ['perbarui', 'Perbarui kolom yang diisi']].map(([v, l]) => `<button data-umode=\"${v}\" class=\"${U.mode === v ? 'on' : ''}\" ${sib ? 'disabled' : ''}>${l}</button>`).join('')}</div>\n      <span class=\"muted\" style=\"font-size:12px\">${U.mode === 'perbarui' ? 'Sel kosong di Excel tidak menghapus data. Tahap &amp; kendala kontrak lama tidak diubah. Kontrak di arsip tidak diubah.' : 'Data kontrak lama tidak disentuh.'}</span></div>\n     ${U.soRaw.length ? `<div class=\"dtabs\" style=\"margin:0\"><button data-utab=\"kontrak\" class=\"${U.tab === 'kontrak' ? 'on' : ''}\">Tab Kontrak <span class=\"pill p-dim\">${R.total}</span></button><button data-utab=\"so\" class=\"${U.tab === 'so' ? 'on' : ''}\">Tab SO_MI (template lama) <span class=\"pill ${R.soErr ? 'p-crit' : 'p-dim'}\">${U.so.length}${R.soErr ? ' · ' + R.soErr + ' error' : ''}</span></button></div>` : ''}\n     ${U.tab === 'kontrak' ? `<div class=\"tbl-wrap\"><table class=\"t utbl\"><thead><tr><th>Baris</th><th>Hasil</th><th style=\"min-width:260px\">Kontrak</th><th style=\"min-width:280px\">Catatan pemeriksaan</th><th class=\"num\">Nilai</th><th>BAST-1 &amp; PIC</th></tr></thead><tbody>\n      ${flt.map(o => { const kAda = o.ada && kontrak(o.ada.KontrakID), ch = U.mode === 'perbarui' && o.ada && o.ada.lokasi === 'AKTIF' ? KD.perubahanUpload(o, kAda ? kAda.k : null) : [];\n        return `<tr class=\"u-${o.st}\"><td class=\"tnum muted\">${o.baris}</td><td><span class=\"pill ${ST_UP[o.st][0]}\">${o.st === 'ada' && ch.length ? 'Diperbarui' : o.st === 'ada' ? 'Dilewati' : ST_UP[o.st][1]}</span></td>\n        <td><span class=\"no\">${esc(o.no) || '<span class=\"muted\">(kosong)</span>'}</span><span class=\"sub\">${esc(o.judul) || (kAda ? esc(kAda.k.JudulKontrak) : '')}</span><span class=\"sub\">${o.ada ? esc(kAda ? custName(kAda.k) : (o.ada.NoKontrak || '')) : `${esc(o.end || o.pel || '—')} ${custPill({ NamaPelanggan: o.pel, EndCustomer: o.end })}`}</span>${(o.orders || []).length ? `<span class=\"sub mono\" style=\"font-size:11.5px\">${o.orders.map(x => esc(x.JenisOrder + ' ' + x.NoOrder)).join(', ')}</span>` : ''}\n         ${o.ada ? `<span class=\"ahit\">${ic('link', 's')}<span>${o.ada.viaAlias ? `Nomor lama dari <b>${esc(o.ada.KontrakID)}</b>; nomor sekarang <span class=\"mono\">${esc(o.ada.NoKontrak)}</span>` : `Sudah terdaftar sebagai <b>${esc(o.ada.KontrakID)}</b>`}${o.ada.lokasi && o.ada.lokasi !== 'AKTIF' ? ' · di arsip ' + esc(o.ada.lokasi.replace('ARSIP_', '')) : ''}</span></span>` : ''}</td>\n        <td><ul class=\"umsg\">${o.err.map(e => `<li class=\"e\">${esc(e)}</li>`).join('')}${o.warn.map(e => `<li class=\"w\">${esc(e)}</li>`).join('')}${o.info.map(e => `<li>${esc(e)}</li>`).join('')}\n          ${ch.map(([c, a, b]) => `<li>${LBL_KOL[c] || c}: <s class=\"muted\">${esc(a === '' ? '(kosong)' : c === 'NilaiKontrak' ? rp(a) : a)}</s> → <b>${esc(c === 'NilaiKontrak' ? rp(b) : b)}</b></li>`).join('')}\n          ${o.st === 'ada' && U.mode === 'perbarui' && !ch.length && (!o.ada || o.ada.lokasi === 'AKTIF') ? '<li>Tidak ada perbedaan</li>' : ''}${!o.err.length && !o.warn.length && !o.info.length && o.st === 'baru' ? '<li class=\"ok\">Lengkap</li>' : ''}</ul></td>\n        <td class=\"num\">${o.nilai ? rp(o.nilai) : '<span class=\"muted\">—</span>'}</td>\n        <td>${o.ada ? '<span class=\"muted\">tidak diubah</span>' : o.st === 'error' ? '<span class=\"muted\">—</span>' : `${tahapPill(o.tahap)}<div class=\"muted\" style=\"font-size:11.5px;margin-top:3px\">${esc(o.docFinal || '')}${o.tgl ? ' · sejak ' + esc(o.tgl) + ' (' + KD.hariSejak(o.tgl, D.hariIni || hariIniStr()) + ' hr)' : ''}${o.kend ? ` · <span style=\"color:var(--crit)\">${esc(labelKendala(o.kend))}</span>` : ''}</div>`}<div style=\"font-size:12px;margin-top:3px\">PIC: ${o.pic ? esc(o.pic) : '<span class=\"muted\">—</span>'}</div></td></tr>`; }).join('') || '<tr><td colspan=\"6\" class=\"muted\" style=\"text-align:center;padding:28px\">Tidak ada baris di kategori ini.</td></tr>'}\n      </tbody></table></div>`\n     : `<div class=\"tbl-wrap\"><table class=\"t utbl\"><thead><tr><th>Baris</th><th>Hasil</th><th>No. kontrak</th><th>Jenis</th><th>No. order</th><th>Layanan</th><th class=\"num\">Lokasi</th><th>Catatan pemeriksaan</th></tr></thead><tbody>\n      ${U.so.map(s => `<tr class=\"u-${s.st}\"><td class=\"tnum muted\">${s.baris}</td><td><span class=\"pill ${s.st === 'ok' ? 'p-ok' : 'p-crit'}\">${s.st === 'ok' ? 'OK' : 'Error'}</span></td><td class=\"mono\" style=\"font-size:12px\">${esc(s.no)}</td><td>${esc(s.j)}</td><td class=\"mono\" style=\"font-size:12px\">${esc(s.ono)}</td><td>${esc(s.lay)}</td><td class=\"num\">${esc(s.lok)}</td><td><ul class=\"umsg\">${s.err.map(e => `<li class=\"e\">${esc(e)}</li>`).join('') || '<li class=\"ok\">Ikut disimpan bersama kontraknya</li>'}</ul></td></tr>`).join('') || '<tr><td colspan=\"8\" class=\"muted\" style=\"text-align:center;padding:28px\">Tab SO_MI kosong (boleh).</td></tr>'}\n      </tbody></table></div>`}\n     ${U.progres ? `<div class=\"bulk\" style=\"position:sticky;bottom:12px\"><span class=\"bspin\"></span><b>Menyimpan bagian ${U.progres.ke} dari ${U.progres.dari}…</b><div class=\"upbar\"><i style=\"width:${Math.round((U.progres.ke - 1) / U.progres.dari * 100)}%\"></i></div><span class=\"muted\" style=\"font-size:12.5px\">Jangan tutup halaman ini.</span></div>`\n     : `<div class=\"bulk\" style=\"position:sticky;bottom:12px\"><b>${simpanN} kontrak akan ${R.upd ? 'dibuat/diperbarui' : 'dibuat'}</b><span class=\"muted\" style=\"font-size:12.5px\">${R.err ? R.err + ' error dilewati · ' : ''}${R.lewat ? R.lewat + ' sudah ada dilewati · ' : ''}${R.soOk} SO/MI ikut</span><span class=\"sp\"></span>\n      ${R.err + R.soErr ? `<button class=\"btn sm\" id=\"upLap\">${ic('dl', 's')}Unduh laporan error</button>` : ''}<button class=\"btn sm pri\" id=\"upSave\" ${simpanN ? '' : 'disabled'}>Simpan ${simpanN} kontrak</button></div>`}\n     ${R.err ? `<div class=\"note warn\">${ic('warn', 's')}<span class=\"tx\">Baris error tidak disimpan. Perbaiki di Excel lalu upload file yang sama lagi: baris yang sudah tersimpan akan terbaca <b>Sudah ada</b> sehingga tidak dobel.</span></div>` : ''}\n    </div>`;\n  }\n  const H = U.hasil;\n  return `<div class=\"card\" style=\"display:flex;flex-direction:column;gap:16px\">${stepperUpload(4)}\n   <div class=\"udone\"><div class=\"uic big ok\">${ic('check')}</div><div><h3>Upload selesai</h3><div class=\"muted\">${esc(U.file)} · disimpan atas nama ${esc(S.me.nama)} · tercatat di Log</div></div></div>\n   <div class=\"utiles\">${[['ok', H.dibuat.length, 'Kontrak dibuat'], ['dim', H.diperbarui.length, 'Diperbarui'], ['dim', H.dilewati, 'Sudah ada, dilewati'], ['crit', H.gagal.length, 'Error, tidak disimpan'], ['', H.so, 'SO/MI ditambahkan']].map(([c, n, l]) => `<div class=\"utile ${c}\"><b class=\"tnum\">${n}</b><span>${l}</span></div>`).join('')}</div>\n   ${H.dibuat.length ? `<div><div class=\"eyebrow\" style=\"margin-bottom:6px\">Kontrak baru</div><div class=\"row\">${H.dibuat.slice(0, 60).map(x => `<button class=\"chipf\" data-openk=\"${esc(x.KontrakID)}\"><b class=\"mono\" style=\"font-size:11.5px\">${esc(x.KontrakID)}</b> ${esc(x.no)}</button>`).join('')}${H.dibuat.length > 60 ? `<span class=\"muted\">… dan ${H.dibuat.length - 60} lainnya</span>` : ''}</div></div>` : ''}\n   ${H.gagal.length ? `<div class=\"note warn\">${ic('warn', 's')}<span class=\"tx\">${H.gagal.length} baris tidak disimpan: ${H.gagal.slice(0, 5).map(g => 'baris ' + g.baris + ' (' + esc(g.err[0]) + ')').join('; ')}${H.gagal.length > 5 ? '; …' : ''}</span></div>` : ''}\n   <div class=\"row\"><button class=\"btn pri\" id=\"upList\">Lihat daftar kontrak</button><button class=\"btn\" id=\"upLagi\">Upload file lain</button>${H.gagal.length ? `<button class=\"btn ghost\" id=\"upLap\">${ic('dl', 's')}Unduh laporan error</button>` : ''}</div>\n  </div>`;\n}\nfunction renderUpload() { const c = document.getElementById('content'); if (!c || S.page !== 'upload') return; c.innerHTML = viewUpload(); bindUpload(); }\nfunction bindUpload() {\n  const U = S.up, $u = s => document.querySelector('#content ' + s), $$u = s => document.querySelectorAll('#content ' + s);\n  if (!D.siap) { muatData(false).then(renderUpload).catch(gagal); return; }\n  const f = $u('#upFile'), drop = $u('#upDrop');\n  if (f) f.onchange = () => { if (f.files[0]) bacaFileUpload(f.files[0]); };\n  if (drop) {\n    ['dragenter', 'dragover'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.add('over'); }));\n    ['dragleave', 'drop'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.remove('over'); }));\n    drop.addEventListener('drop', ev => { const x = ev.dataTransfer.files[0]; if (x) bacaFileUpload(x); });\n    drop.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.click(); } };\n  }\n  if ($u('#upTpl')) $u('#upTpl').onclick = async () => {\n    const b = $u('#upTpl'); busy(b, true, 'Membuat template…');\n    try { const r = await call('upload.template'); unduhBase64(r.nama, r.base64); toast('Template diunduh. Cek folder Downloads.'); }\n    catch (e) { modalGagal(e); } finally { busy(b, false); }\n  };\n  $$u('[data-uf]').forEach(b => b.onclick = () => { U.f = b.dataset.uf; U.tab = 'kontrak'; renderUpload(); });\n  $$u('[data-umode]').forEach(b => b.onclick = () => { U.mode = b.dataset.umode; renderUpload(); });\n  $$u('[data-utab]').forEach(b => b.onclick = () => { U.tab = b.dataset.utab; renderUpload(); });\n  $$u('[data-openk]').forEach(b => b.onclick = () => openDrawer(b.dataset.openk));\n  if ($u('#upGanti')) $u('#upGanti').onclick = () => { resetUpload(); renderUpload(); };\n  if ($u('#upLagi')) $u('#upLagi').onclick = () => { resetUpload(); renderUpload(); };\n  if ($u('#upList')) $u('#upList').onclick = () => { S.kf.st = 'OPEN'; S.kf.q = ''; resetUpload(); go('kontrak'); };\n  if ($u('#upLap')) $u('#upLap').onclick = unduhLaporanUpload;\n  if ($u('#upSave')) $u('#upSave').onclick = () => {\n    const R = ringkasUpload(), n = R.baru + R.warn + R.upd;\n    modal('Simpan hasil upload?', `<div>${R.baru + R.warn} kontrak baru${R.upd ? `, ${R.upd} kontrak diperbarui` : ''}, ${R.soOk} SO/MI.${R.err ? ` <b>${R.err}</b> baris error tidak disimpan.` : ''}</div><div class=\"muted\" style=\"font-size:12px\">Disimpan bertahap per ${BAGIAN} baris. Bila koneksi terputus di tengah, upload file yang sama lagi: yang sudah tersimpan terbaca \"Sudah ada\".</div>`,\n      [{ l: 'Batal' }, { l: `Simpan ${n} kontrak`, pri: true, fn: () => { simpanUpload(); } }]);\n  };\n}\nasync function simpanUpload() {\n  const U = S.up, kirim = U.rows.filter(o => o.st !== 'error').map(o => U.rowsRaw.find(r => r.baris === o.baris)), bagian = [];\n  for (let i = 0; i < kirim.length; i += BAGIAN) bagian.push(kirim.slice(i, i + BAGIAN));\n  const H = { dibuat: [], diperbarui: [], dilewati: 0, gagal: U.rows.filter(o => o.st === 'error').map(o => ({ baris: o.baris, no: o.no, err: o.err })), so: 0 };\n  for (let i = 0; i < bagian.length; i++) {\n    U.progres = { ke: i + 1, dari: bagian.length }; renderUpload();\n    const nos = new Set(bagian[i].map(r => KD.normKey(r.no))), so = U.soRaw.filter(s => nos.has(KD.normKey(s.no)));\n    try {\n      const r = await call('upload.simpan', { mode: U.mode, file: U.file, rows: bagian[i], so, bagian: (i + 1) + '/' + bagian.length });\n      H.dibuat = H.dibuat.concat(r.dibuat); H.diperbarui = H.diperbarui.concat(r.diperbarui); H.dilewati += r.dilewati; H.gagal = H.gagal.concat(r.gagal); H.so += r.so;\n      (r.bundles || []).forEach(b => { D.base[b.k.KontrakID] = b; });\n      hitungSemuaView();\n    } catch (e) {\n      bagian.slice(i).forEach(bg => bg.forEach(x => H.gagal.push({ baris: x.baris, no: x.no, err: ['Tidak tersimpan: ' + (e.pesan || e)] })));\n      if (e.kode !== 'SESI_HABIS') modal('Upload terhenti', `<div class=\"note crit\">${ic('warn', 's')}<span class=\"tx\">${esc(e.pesan || String(e))}</span></div><div class=\"muted\" style=\"font-size:12.5px\">${H.dibuat.length + H.diperbarui.length} kontrak sudah tersimpan. Upload file yang sama lagi untuk melanjutkan; yang sudah tersimpan terbaca \"Sudah ada\".</div>`, [{ l: 'Mengerti', pri: true }]);\n      break;\n    }\n  }\n  H.gagal.sort((a, b) => a.baris - b.baris);\n  U.progres = null; U.hasil = H; U.step = 4; renderUpload();\n  toast(`${H.dibuat.length} kontrak dibuat${H.diperbarui.length ? ', ' + H.diperbarui.length + ' diperbarui' : ''}.`);\n}\nasync function unduhLaporanUpload() {\n  const U = S.up, gagal = U.hasil ? U.hasil.gagal : U.rows.filter(o => o.st === 'error').map(o => ({ baris: o.baris, no: o.no, err: o.err }));\n  const tabs = [{ nama: 'Kontrak error', aoa: [['Baris', 'No. Kontrak', 'Masalah']].concat(gagal.map(g => [g.baris, g.no, g.err.join('; ')])) },\n                { nama: 'SO_MI error', aoa: [['Baris', 'No. Kontrak', 'No. Order', 'Masalah']].concat(U.so.filter(s => s.st === 'error').map(s => [s.baris, s.no, s.ono, s.err.join('; ')])) }];\n  const b = document.querySelector('#upLap'); busy(b, true, 'Membuat…');\n  try { const r = await call('upload.laporan', { tabs }); unduhBase64(r.nama, r.base64); } catch (e) { modalGagal(e); } finally { busy(b, false); }\n}\n\n/* ================= F2 · Pengaturan: tahap, kendala, Nilai Push, referensi, config (§5.1, §5.2, §5.5) ================= */\nS.set = { tab: 'tahap', draft: null, refJenis: 'populasi', cfg: null };\n// F4a.2: tab Nilai Push disembunyikan (UPDATE SI = kendala atau tahap; update detil). Data aturan lama tetap tersimpan.\nconst TAB_SET = [['tahap', 'Tahap'], ['kendala', 'Kendala'], ['ref', 'Referensi'], ['config', 'Config']];\nconst NAMA_REF = { uic: 'UIC', jenisDok: 'Jenis dok', populasi: 'Populasi', segment: 'Segment', dokTagih: 'Dokumen tagih' };\nconst salinList = l => (l || []).map(x => Object.assign({}, x));\nfunction draftAwal() {\n  const r = D.refRaw, t = S.set.tab;\n  if (t === 'tahap') return salinList(r.tahap).sort((a, b) => Number(a.Urutan) - Number(b.Urutan));\n  if (t === 'kendala') return salinList(r.kendala).sort((a, b) => Number(a.Urutan) - Number(b.Urutan));\n  if (t === 'push') return salinList(r.push).sort((a, b) => Number(a.Urutan) - Number(b.Urutan));\n  if (t === 'ref') return salinList(r[S.set.refJenis]).sort((a, b) => Number(a.Urutan) - Number(b.Urutan));\n  return null;\n}\nconst bersihDraft = l => JSON.stringify((l || []).map(x => { const o = Object.assign({}, x); delete o.UpdatedAt; delete o.UpdatedBy; delete o.Urutan; delete o._baru; return o; }));\nfunction dirtySet() { return S.set.draft && bersihDraft(S.set.draft) !== bersihDraft(draftAwal()); }\nconst tog = (attr, i, on, label) => `<button type=\"button\" class=\"toggle ${KD.bool(on) ? 'on' : ''}\" data-${attr}=\"${i}\" aria-pressed=\"${KD.bool(on)}\" aria-label=\"${esc(label)}\"></button>`;\nconst geser = (i, n) => `<span class=\"row\" style=\"gap:2px;flex-wrap:nowrap\"><button type=\"button\" class=\"iconbtn\" data-naik=\"${i}\" ${i === 0 ? 'disabled' : ''} aria-label=\"Naik\">${ic('up', 's')}</button><button type=\"button\" class=\"iconbtn\" data-turun=\"${i}\" ${i === n - 1 ? 'disabled' : ''} aria-label=\"Turun\" style=\"transform:scaleY(-1)\">${ic('up', 's')}</button></span>`;\n\nfunction viewPengaturan() {\n  if (!D.siap) return '<div class=\"loading\"><div class=\"spinner\"></div>Memuat…</div>';\n  if (!S.set.draft && S.set.tab !== 'config') S.set.draft = draftAwal();\n  const t = S.set.tab, dirty = t !== 'config' && dirtySet();\n  return `<div class=\"dtabs\" role=\"tablist\" style=\"margin-bottom:4px\">${TAB_SET.map(([v, l]) => `<button role=\"tab\" data-stab=\"${v}\" class=\"${t === v ? 'on' : ''}\">${l}</button>`).join('')}</div>\n   ${t === 'tahap' ? setTahap() : t === 'kendala' ? setKendala() : t === 'push' ? setPush() : t === 'ref' ? setRef() : setConfig()}\n   ${t !== 'config' ? `<div class=\"bulk\" id=\"setBar\" style=\"position:sticky;bottom:12px\" ${dirty ? '' : 'hidden'}><b>Ada perubahan belum disimpan</b><span class=\"sp\"></span><button class=\"btn sm\" id=\"setBatal\">Batal</button><button class=\"btn sm pri\" id=\"setSimpan\">Simpan</button></div>` : ''}`;\n}\nfunction jumlahOpenPerTahap() { const n = {}; semuaKontrak().forEach(b => KD.bastOpen(b, D.ref).forEach(x => { n[x.KodeTahap] = (n[x.KodeTahap] || 0) + 1; })); return n; }\nfunction setTahap() {\n  const L = S.set.draft, open = jumlahOpenPerTahap(), celah = KD.celahAturan(KD.siapkanRef(Object.assign({}, D.refRaw, { tahap: L.map((x, i) => Object.assign({}, x, { Urutan: String(i + 1) })) })));\n  return `<div class=\"card\"><h2>Tahapan BAST/BAA <small>urutan menentukan maju/mundur · ${L.length} tahap</small><span class=\"sp\"></span><button class=\"btn sm\" id=\"tAdd\">${ic('add', 's')}Tahap baru</button></h2>\n   <div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th>Urutan</th><th>Kode</th><th>Label</th><th>Batas aging (hari)</th><th>Penutup</th><th>Aktif</th><th class=\"num\">BAST OPEN</th></tr></thead><tbody>\n   ${L.map((x, i) => `<tr><td>${geser(i, L.length)}</td><td>${x._baru ? `<input class=\"inp mono\" data-tf=\"Kode\" data-i=\"${i}\" value=\"${esc(x.Kode)}\" style=\"max-width:150px\" placeholder=\"KODE_BARU\">` : `<span class=\"mono\" style=\"font-size:12px\">${esc(x.Kode)}</span>`}</td>\n     <td><input class=\"inp\" data-tf=\"Label\" data-i=\"${i}\" value=\"${esc(x.Label)}\" maxlength=\"60\"></td><td><input class=\"inp tnum\" data-tf=\"BatasAgingHari\" data-i=\"${i}\" value=\"${esc(x.BatasAgingHari)}\" style=\"max-width:90px\" inputmode=\"numeric\"></td>\n     <td><input type=\"radio\" name=\"penutup\" data-pen=\"${i}\" ${KD.bool(x.Penutup) ? 'checked' : ''} aria-label=\"Penutup\"></td><td>${tog('aktif', i, x.Aktif, 'Aktif')}</td>\n     <td class=\"num\">${open[x.Kode] ? `<button class=\"btn sm ghost\" data-pindah=\"${esc(x.Kode)}\" title=\"Pindahkan BAST OPEN ke tahap lain\">${open[x.Kode]} · pindahkan</button>` : '<span class=\"muted\">0</span>'}</td></tr>`).join('')}\n   </tbody></table></div>\n   <div class=\"muted\" style=\"font-size:12px;margin-top:10px\">Kode tidak bisa diubah setelah dibuat. Tahap tidak dihapus, hanya dinonaktifkan (ditolak selama masih ada BAST OPEN di tahap itu). Harus ada tepat satu tahap penutup aktif. Mengubah urutan atau penutup menghitung ulang semua kontrak.</div>\n   ${celah.length ? `<div class=\"note warn\" style=\"margin-top:12px\">${ic('warn', 's')}<span class=\"tx\">Belum ada aturan Nilai Push untuk: <b>${esc(celah.join(', '))}</b>. Kontrak di tahap itu tidak akan mengubah sel Kendala Umum. Tambahkan aturannya di tab <b>Nilai Push</b>.</span></div>` : ''}</div>`;\n}\nfunction setKendala() {\n  const L = S.set.draft, aktif = {}; semuaKontrak().forEach(b => KD.kendalaAktif(b).forEach(k => { aktif[k.Jenis] = (aktif[k.Jenis] || 0) + 1; }));\n  return `<div class=\"card\"><h2>Jenis kendala <small>kendala tidak mengubah tahap; pemicu reopen membuka lagi BAST yang sudah close</small><span class=\"sp\"></span><button class=\"btn sm\" id=\"kAdd\">${ic('add', 's')}Jenis baru</button></h2>\n   <div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th>Urutan</th><th>Kode</th><th>Label</th><th>Wajib keterangan</th><th>Memicu reopen</th><th>UIC otomatis</th><th>Update detil otomatis</th><th>Arsipkan otomatis</th><th>Aktif</th><th class=\"num\">Aktif di kontrak</th></tr></thead><tbody>\n   ${L.map((x, i) => `<tr><td>${geser(i, L.length)}</td><td>${x._baru ? `<input class=\"inp mono\" data-tf=\"Kode\" data-i=\"${i}\" value=\"${esc(x.Kode)}\" style=\"max-width:150px\" placeholder=\"KODE_BARU\">` : `<span class=\"mono\" style=\"font-size:12px\">${esc(x.Kode)}</span>`}</td>\n     <td><input class=\"inp\" data-tf=\"Label\" data-i=\"${i}\" value=\"${esc(x.Label)}\" maxlength=\"60\"></td><td>${tog('wajib', i, x.WajibKeterangan, 'Wajib keterangan')}</td><td>${tog('reopen', i, x.MemicuReopen, 'Memicu reopen')}</td>\n     <td><select class=\"inp\" data-tf=\"UicOtomatis\" data-i=\"${i}\" aria-label=\"UIC otomatis\" style=\"padding:5px 8px;width:auto\">${opsi([['MANUAL', 'Pilih manual'], ['COMM-SEG', 'COMM-[segment]']].concat((D.ref.uic || []).map(u => [u.Kode, u.Kode + (KD.bool(u.Aktif) ? '' : ' (nonaktif)')])), x.UicOtomatis || 'MANUAL')}</select></td>\n     <td><input class=\"inp\" data-tf=\"DetilOtomatis\" data-i=\"${i}\" value=\"${esc(x.DetilOtomatis || '')}\" maxlength=\"200\" placeholder=\"—\" style=\"min-width:140px\"></td>\n     <td>${tog('arsipk', i, x.Arsipkan, 'Arsipkan otomatis')}</td><td>${tog('aktif', i, x.Aktif, 'Aktif')}</td><td class=\"num\">${aktif[x.Kode] || 0}</td></tr>`).join('')}\n   </tbody></table></div><div class=\"muted\" style=\"font-size:12px;margin-top:10px\"><b>UIC otomatis</b>: saat kendala dipilih, UIC kontrak diganti (COMM-[segment] = COMM- + segment kontrak; Pilih manual = tidak diubah); tanpa kendala = SO-FF. <b>Update detil otomatis</b>: isi Update detil saat kendala dipilih. <b>Arsipkan otomatis</b>: kontrak langsung diarsipkan (bisa dibuka lagi), nilai akhirnya tetap ditulis sekali ke sheet unit. Jenis lama tidak dihapus, hanya dinonaktifkan, supaya riwayat tetap terbaca. Jenis baru otomatis tercakup aturan <span class=\"mono\">KENDALA:*</span> bila aturan itu ada.</div></div>`;\n}\nfunction opsiKondisi() {\n  const o = [['CLOSE', 'CLOSE · kontrak close'], ['SISA_LOKASI', 'SISA_LOKASI · menunggu BAST lanjutan'], ['BELUM_ADA_BAST', 'BELUM_ADA_BAST · belum punya BAST'], ['KENDALA:*', 'KENDALA:* · kendala apa pun']];\n  D.ref.kendala.forEach(k => o.push(['KENDALA:' + k.Kode, 'KENDALA:' + k.Kode + ' · ' + k.Label]));\n  D.ref.tahap.forEach(t => o.push(['TAHAP:' + t.Kode, 'TAHAP:' + t.Kode + ' · ' + t.Label]));\n  return o;\n}\nfunction hitungPush(L) {\n  const refUji = KD.siapkanRef(Object.assign({}, D.refRaw, { push: L.map((x, i) => Object.assign({}, x, { Urutan: String(i + 1) })) })), hit = {}, tanpa = [];\n  semuaKontrak().filter(b => !KD.bool(b.k.Arsip)).forEach(b => { const p = KD.evalPush(b, refUji); if (p.cocok) hit[p.kondisi] = (hit[p.kondisi] || 0) + 1; else tanpa.push(b); });\n  return { hit, tanpa, celah: KD.celahAturan(refUji) };\n}\nfunction catatanCelahPush(c) {\n  return c.celah.length ? `<div class=\"note warn\" style=\"margin-top:12px\">${ic('warn', 's')}<span class=\"tx\">Tidak tercakup aturan mana pun: <b>${esc(c.celah.join(', '))}</b>. Sel Kendala Umum kontrak seperti itu tidak diubah dan muncul alarm <span class=\"mono\">TANPA_ATURAN</span>.</span></div>` : `<div class=\"note ok\" style=\"margin-top:12px\">${ic('check', 's')}<span class=\"tx\">Semua tahap dan kendala aktif tercakup.${c.tanpa.length ? ' ' + c.tanpa.length + ' kontrak tetap tanpa aturan.' : ''}</span></div>`;\n}\n/** Perbarui angka \"Kontrak terkena\" & catatan celah tanpa menggambar ulang (supaya kursor tidak hilang). */\nfunction segarHitungPush() {\n  const L = S.set.draft, c = hitungPush(L);\n  document.querySelectorAll('#content [data-hit]').forEach(td => { const x = L[+td.dataset.hit]; td.innerHTML = x && KD.bool(x.Aktif) ? String(c.hit[x.Kondisi] || 0) : '<span class=\"muted\">—</span>'; });\n  const n = document.getElementById('pushCelah'); if (n) n.innerHTML = catatanCelahPush(c);\n}\nfunction setPush() {\n  const L = S.set.draft, refUji = KD.siapkanRef(Object.assign({}, D.refRaw, { push: L.map((x, i) => Object.assign({}, x, { Urutan: String(i + 1) })) })), celah = KD.celahAturan(refUji), hit = {}, tanpa = [];\n  semuaKontrak().filter(b => !KD.bool(b.k.Arsip)).forEach(b => { const p = KD.evalPush(b, refUji); if (p.cocok) hit[p.kondisi] = (hit[p.kondisi] || 0) + 1; else tanpa.push(b); });\n  const ops = opsiKondisi();\n  return `<div class=\"card\"><h2>Nilai Push · Kendala Umum <small>dibaca dari atas; aturan pertama yang cocok dipakai</small><span class=\"sp\"></span><button class=\"btn sm\" id=\"pAdd\">${ic('add', 's')}Aturan</button></h2>\n   <div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th>#</th><th>Kondisi</th><th>Teks di sheet unit (Kendala Umum)</th><th>Aktif</th><th class=\"num\">Kontrak terkena</th><th></th></tr></thead><tbody>\n   ${L.map((x, i) => `<tr><td class=\"row\" style=\"gap:6px;flex-wrap:nowrap\"><b class=\"tnum\" style=\"width:20px\">${i + 1}</b>${geser(i, L.length)}</td><td><select class=\"inp\" data-tf=\"Kondisi\" data-i=\"${i}\" style=\"max-width:330px\">${opsi(ops, x.Kondisi)}</select></td>\n     <td><input class=\"inp mono\" data-tf=\"Nilai\" data-i=\"${i}\" value=\"${esc(x.Nilai)}\" maxlength=\"80\" style=\"font-size:12.5px\"></td><td>${tog('aktif', i, x.Aktif, 'Aktif')}</td><td class=\"num tnum\" data-hit=\"${i}\">${KD.bool(x.Aktif) ? (hit[x.Kondisi] || 0) : '<span class=\"muted\">—</span>'}</td>\n     <td><button class=\"iconbtn\" data-phapus=\"${i}\" aria-label=\"Hapus aturan\">${ic('x', 's')}</button></td></tr>`).join('')}\n   </tbody></table></div>\n   <div id=\"pushCelah\">${catatanCelahPush({ celah, tanpa })}</div>\n   <div class=\"muted\" style=\"font-size:12px;margin-top:10px\">Kolom \"Kontrak terkena\" dihitung langsung dari draft di layar. Menyimpan aturan menghitung ulang Kendala Umum semua kontrak aktif; sinkron berikutnya (F4a) menyeragamkan semua sheet unit.</div></div>`;\n}\nfunction setRef() {\n  const L = S.set.draft, j = S.set.refJenis;\n  return `<div class=\"card\"><h2>Referensi <span class=\"sp\"></span><div class=\"seg\" role=\"group\">${Object.keys(NAMA_REF).map(k => `<button data-rj=\"${k}\" class=\"${j === k ? 'on' : ''}\">${NAMA_REF[k]}</button>`).join('')}</div></h2>\n   <div class=\"tbl-wrap\" style=\"margin-top:12px\"><table class=\"t\"><thead><tr><th>Urutan</th><th>Kode</th><th>Label</th><th>Aktif</th></tr></thead><tbody>\n   ${L.map((x, i) => `<tr><td>${geser(i, L.length)}</td><td>${x._baru ? `<input class=\"inp mono\" data-tf=\"Kode\" data-i=\"${i}\" value=\"${esc(x.Kode)}\" style=\"max-width:180px\">` : `<span class=\"mono\" style=\"font-size:12px\">${esc(x.Kode)}</span>`}</td>\n     <td><input class=\"inp\" data-tf=\"Label\" data-i=\"${i}\" value=\"${esc(x.Label)}\" maxlength=\"80\"></td><td>${tog('aktif', i, x.Aktif, 'Aktif')}</td></tr>`).join('')}</tbody></table></div>\n   <div class=\"row\" style=\"margin-top:10px\"><button class=\"btn sm\" id=\"rAdd\">${ic('add', 's')}Tambah ${NAMA_REF[j]}</button><span class=\"sp\"></span><span class=\"muted\" style=\"font-size:12px\">Kode tidak dihapus, hanya dinonaktifkan. Daftar ini dipakai dropdown form dan template upload.</span></div></div>`;\n}\nfunction setConfig() {\n  if (!S.set.cfg) { call('sistem.info').then(r => { S.set.cfg = r.config; rerenderSet(); }).catch(gagal); return '<div class=\"loading\"><div class=\"spinner\"></div>Memuat config…</div>'; }\n  return `<div class=\"card\"><h2>Config</h2><div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th>Key</th><th>Nilai</th><th>Arti</th><th></th></tr></thead><tbody>${S.set.cfg.map(c => `<tr><td class=\"mono\" style=\"font-size:12px\">${esc(c.key)}</td><td><input class=\"inp\" data-cfg=\"${esc(c.key)}\" value=\"${esc(c.nilai)}\" aria-label=\"${esc(c.key)}\" style=\"max-width:280px\"></td><td class=\"muted\" style=\"font-size:12.5px\">${esc(c.ket)}</td><td><button class=\"btn sm\" data-cfgsave=\"${esc(c.key)}\">Simpan</button></td></tr>`).join('')}</tbody></table></div></div>`;\n}\nfunction rerenderSet() {\n  const c = document.getElementById('content'); if (!c || S.page !== 'pengaturan') return;\n  const sc = window.scrollY, a = document.activeElement, fokus = a && a.dataset && a.dataset.tf ? [a.dataset.tf, a.dataset.i, a.selectionStart] : null;\n  c.innerHTML = viewPengaturan(); bindPengaturan(); window.scrollTo(0, sc);\n  if (fokus) { const el = c.querySelector(`[data-tf=\"${fokus[0]}\"][data-i=\"${fokus[1]}\"]`); if (el) { el.focus({ preventScroll: true }); if (el.setSelectionRange && fokus[2] != null) try { el.setSelectionRange(fokus[2], fokus[2]); } catch (e) { /* select */ } } }\n}\nfunction perbaruiBarSet() { const bar = document.getElementById('setBar'); if (bar) bar.hidden = !dirtySet(); }\nfunction bindPengaturan() {\n  const $p = s => document.querySelector('#content ' + s), $$p = s => document.querySelectorAll('#content ' + s), L = S.set.draft;\n  if (!D.siap) { muatData(false).then(rerenderSet).catch(gagal); return; }\n  $$p('[data-stab]').forEach(b => b.onclick = () => {\n    if (dirtySet() && !confirm('Perubahan belum disimpan akan dibuang. Lanjut?')) return;\n    S.set.tab = b.dataset.stab; S.set.draft = null; rerenderSet();\n  });\n  $$p('[data-rj]').forEach(b => b.onclick = () => { if (dirtySet() && !confirm('Perubahan belum disimpan akan dibuang. Lanjut?')) return; S.set.refJenis = b.dataset.rj; S.set.draft = null; rerenderSet(); });\n  // mengetik TIDAK menggambar ulang halaman (C23): data draft diubah, bilah Simpan & angka diperbarui di tempat\n  $$p('[data-tf]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {\n    if (el.dataset.tf === 'Kode') { const pos = el.selectionStart, v = el.value.toUpperCase().replace(/\\s+/g, '_'); if (v !== el.value) { el.value = v; try { el.setSelectionRange(pos, pos); } catch (e) { /* abaikan */ } } }\n    L[+el.dataset.i][el.dataset.tf] = el.value;\n    perbaruiBarSet();\n    if (S.set.tab === 'push') segarHitungPush();\n  }));\n  const flip = (attr, key) => $$p(`[data-${attr}]`).forEach(b => b.onclick = () => { const x = L[+b.dataset[attr]]; x[key] = KD.bool(x[key]) ? 'FALSE' : 'TRUE'; rerenderSet(); });\n  flip('aktif', 'Aktif'); flip('wajib', 'WajibKeterangan'); flip('reopen', 'MemicuReopen'); flip('arsipk', 'Arsipkan');\n  $$p('[data-pen]').forEach(r => r.onchange = () => { L.forEach((x, i) => { x.Penutup = i === +r.dataset.pen ? 'TRUE' : 'FALSE'; }); rerenderSet(); });\n  $$p('[data-naik]').forEach(b => b.onclick = () => { const i = +b.dataset.naik; [L[i - 1], L[i]] = [L[i], L[i - 1]]; rerenderSet(); });\n  $$p('[data-turun]').forEach(b => b.onclick = () => { const i = +b.dataset.turun; [L[i + 1], L[i]] = [L[i], L[i + 1]]; rerenderSet(); });\n  $$p('[data-phapus]').forEach(b => b.onclick = () => { L.splice(+b.dataset.phapus, 1); rerenderSet(); });\n  if ($p('#tAdd')) $p('#tAdd').onclick = () => { const i = L.findIndex(x => KD.bool(x.Penutup)); L.splice(i < 0 ? L.length : i, 0, { Kode: '', Label: '', Penutup: 'FALSE', BatasAgingHari: '14', Aktif: 'TRUE', _baru: true }); rerenderSet(); };\n  if ($p('#kAdd')) $p('#kAdd').onclick = () => { L.push({ Kode: '', Label: '', WajibKeterangan: 'TRUE', MemicuReopen: 'FALSE', Aktif: 'TRUE', UicOtomatis: 'MANUAL', DetilOtomatis: '', Arsipkan: 'FALSE', _baru: true }); rerenderSet(); };\n  if ($p('#pAdd')) $p('#pAdd').onclick = () => { L.push({ Kondisi: 'KENDALA:*', Nilai: '', Aktif: 'TRUE' }); rerenderSet(); };\n  if ($p('#rAdd')) $p('#rAdd').onclick = () => { L.push({ Kode: '', Label: '', Aktif: 'TRUE', _baru: true }); rerenderSet(); };\n  if ($p('#setBatal')) $p('#setBatal').onclick = () => { S.set.draft = null; rerenderSet(); };\n  if ($p('#setSimpan')) $p('#setSimpan').onclick = simpanPengaturan;\n  $$p('[data-pindah]').forEach(b => b.onclick = () => pindahTahapMassal(b.dataset.pindah));\n  $$p('[data-cfgsave]').forEach(b => b.onclick = async () => {\n    const key = b.dataset.cfgsave, nilai = document.querySelector(`[data-cfg=\"${key}\"]`).value; busy(b, true);\n    try { const r = await call('config.simpan', { key, nilai }); toast(r.berubah ? `${key} disimpan.` : 'Tidak ada perubahan.'); S.app = Object.assign(S.app, r.app); S.set.cfg = null; const x = await call('data.ref'); terimaRef(x.ref, x.cfg, x.users); rerenderSet(); }\n    catch (e) { modalGagal(e); } finally { busy(b, false); }\n  });\n}\nasync function simpanPengaturan() {\n  const t = S.set.tab, list = S.set.draft.map(x => { const o = Object.assign({}, x); delete o._baru; delete o.UpdatedAt; delete o.UpdatedBy; return o; });\n  const aksi = { tahap: 'pengaturan.tahap', kendala: 'pengaturan.kendala', push: 'pengaturan.push', ref: 'pengaturan.ref' }[t];\n  const b = document.getElementById('setSimpan'); busy(b, true);\n  try {\n    const r = await call(aksi, t === 'ref' ? { jenis: S.set.refJenis, list } : { list });\n    terimaRef(r.ref); S.set.draft = null;\n    if (r.dihitungUlang !== undefined) await muatUlangDiam();\n    rerenderSet();\n    toast(r.berubah ? 'Pengaturan disimpan' + (r.dihitungUlang ? ` · ${r.dihitungUlang} kontrak dihitung ulang` : '') + '.' : 'Tidak ada perubahan.');\n  } catch (e) {\n    busy(b, false);\n    if (e.kode === 'MASIH_DIPAKAI') { const m = /Tahap (.+?) masih/.exec(e.pesan || ''); const x = m && D.ref.tahap.find(z => z.Label === m[1]); modal('Tahap masih dipakai', `<div class=\"note warn\">${ic('warn', 's')}<span class=\"tx\">${esc(e.pesan)}</span></div>`, [{ l: 'Tutup' }].concat(x ? [{ l: 'Pindahkan BAST', pri: true, fn: () => { pindahTahapMassal(x.Kode); } }] : [])); }\n    else modalGagal(e);\n  }\n}\nfunction pindahTahapMassal(dari) {\n  const n = jumlahOpenPerTahap()[dari] || 0, tujuan = D.ref.tahap.filter(t => t.Aktif && !t.Penutup && t.Kode !== dari);\n  modal('Pindahkan BAST dari ' + esc(labelTahap(dari)), `<div class=\"muted\">${n} BAST OPEN di tahap ini dipindahkan sekaligus. Setiap perpindahan tercatat di riwayat & Log.</div>\n   <label class=\"of\"><span>Ke tahap</span><select class=\"inp\" id=\"ptKe\">${opsi(tujuan.map(t => [t.Kode, t.Label]))}</select></label>\n   <label class=\"of\"><span>Keterangan</span><input class=\"inp\" id=\"ptKet\" maxlength=\"200\" placeholder=\"mis. tahap digabung\"></label>`,\n   [{ l: 'Batal' }, { l: 'Pindahkan', pri: true, fn: d => {\n     const ke = d.querySelector('#ptKe').value, ket = d.querySelector('#ptKet').value;\n     const lp = layarProgres('Memindahkan BAST', ['Memindahkan ' + n + ' BAST', 'Menghitung ulang kontrak']); lp.langkah(0);\n     call('pengaturan.pindahTahap', { dari, ke, ket }).then(async r => { lp.langkah(1); await muatUlangDiam(); lp.selesai(); S.set.draft = null; rerenderSet(); toast(`${r.dipindah} BAST dipindahkan.`); })\n       .catch(e => { lp.selesai(); modalGagal(e); });\n   } }]);\n}\n\n/* ================= F3: Dashboard, Perlu Perhatian, Ctrl+K ================= */\nObject.assign(S, { dMine: false, pMine: false, scopeUser: null, dash7: null, dash7Memuat: false });\n\n/** STAFF (punya Alias PIC, tidak mengatur PIC orang lain) dibuka dengan \"Milik saya\"; ADMIN dengan Tim FF. */\nfunction siapkanLingkup() {\n  if (!S.me || S.scopeUser === S.me.username) return;\n  S.scopeUser = S.me.username; S.dMine = S.pMine = !!S.me.alias && !can('pic.atur');\n}\nconst kontrakAktif = () => semuaKontrak().filter(b => !KD.bool(b.k.Arsip));\nconst hariTahap = x => KD.hariSejak(x.TglTahapMulai, D.hariIni || hariIniStr());\nconst batasTahap = kode => Number((T(kode) || {}).BatasAgingHari) || 14;\nconst kendBatas = () => Number(D.cfg.KENDALA_BATAS_HARI) || 14;\nconst bastLewat = b => KD.bastOpen(b, D.ref).filter(x => { const h = hariTahap(x); return h !== null && h > batasTahap(x.KodeTahap); });\nconst PARSIAL_IMPORT = 'BAST parsial (dari data lama)';\nconst parsialImport = b => KD.hidup(b.bast).some(x => String(x.Keterangan).indexOf(PARSIAL_IMPORT) === 0);\nfunction goKontrak(patch) { Object.assign(S.kf, { q: '', st: 'OPEN', quick: '', tahap: '', ku: '', pic: '', pop: '', seg: '', cust: '' }, patch); S.batas = 200; go('kontrak'); }\n\n/* ---------------- Dashboard (§10) ---------------- */\nfunction smoothPath(p) {\n  let d = `M${p[0].x},${p[0].y}`;\n  for (let i = 0; i < p.length - 1; i++) {\n    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;\n    d += ` C${(p1.x + (p2.x - p0.x) / 6).toFixed(1)},${(p1.y + (p2.y - p0.y) / 6).toFixed(1)} ${(p2.x - (p3.x - p1.x) / 6).toFixed(1)},${(p2.y - (p3.y - p1.y) / 6).toFixed(1)} ${p2.x},${p2.y}`;\n  }\n  return d;\n}\nfunction pipelineSvg(list) {\n  const st = D.ref.tahap.filter(t => t.Aktif), open = list.filter(b => b.k.StatusKontrak === 'OPEN'), bulan = (D.hariIni || hariIniStr()).slice(0, 7);\n  if (!st.length) return '';\n  const n = st.length, x0 = 95, x1 = 905;\n  const pts = st.map((t, i) => ({ t, x: n === 1 ? 500 : Math.round(x0 + (x1 - x0) * i / (n - 1)), y: i % 2 ? 92 : 132 }));\n  const path = smoothPath([{ x: 10, y: 124 }].concat(pts, [{ x: 990, y: 106 }]));\n  const nodes = pts.map((p, i) => {\n    const t = p.t;\n    const cnt = t.Penutup ? list.filter(b => b.k.StatusKontrak === 'CLOSE' && String(b.k.TglClose).slice(0, 7) === bulan).length : open.filter(b => b.k.TahapKontrak === t.Kode).length;\n    const od = open.reduce((a, b) => a + bastLewat(b).filter(x => x.KodeTahap === t.Kode).length, 0);\n    const r = 24 + Math.min(14, cnt * 2), ly = p.y + r + 22, parts = String(t.Label).split(' / ');\n    return `<g class=\"pnode ${t.Penutup ? 'closer' : ''}\" data-tahap=\"${esc(t.Kode)}\" style=\"--d:${i}\" tabindex=\"0\" role=\"button\" aria-label=\"${esc(t.Label)}: ${cnt} kontrak\">\n      <circle class=\"halo\" cx=\"${p.x}\" cy=\"${p.y}\" r=\"${r + 10}\"/>${od ? `<circle class=\"ring\" cx=\"${p.x}\" cy=\"${p.y}\" r=\"${r + 6}\"/>` : ''}\n      <circle class=\"body\" cx=\"${p.x}\" cy=\"${p.y}\" r=\"${r}\"/><text class=\"cnt\" x=\"${p.x}\" y=\"${p.y + 8}\" text-anchor=\"middle\">${cnt}</text>\n      <text class=\"lbl\" x=\"${p.x}\" y=\"${ly}\" text-anchor=\"middle\">${esc(parts[0])}</text>${parts[1] ? `<text class=\"lbl\" x=\"${p.x}\" y=\"${ly + 16}\" text-anchor=\"middle\">/ ${esc(parts[1])}</text>` : ''}\n      <text class=\"sub ${od ? 'w' : ''}\" x=\"${p.x}\" y=\"${ly + (parts[1] ? 33 : 17)}\" text-anchor=\"middle\">${t.Penutup ? 'close bulan ini' : od ? od + ' lewat batas' : 'kontrak'}</text></g>`;\n  }).join('');\n  const bo = open.reduce((a, b) => a + KD.bastOpen(b, D.ref).length, 0), np = Math.max(6, Math.min(16, bo * 2)), dur = 18;\n  const dots = REDUCED ? '' : Array.from({ length: np }, (_, i) => `<circle class=\"pt\" r=\"${i % 3 ? 2.2 : 3.2}\" opacity=\"${i % 3 ? .55 : .95}\"><animateMotion dur=\"${dur}s\" begin=\"-${(i * dur / np).toFixed(2)}s\" repeatCount=\"indefinite\" path=\"${path}\"/></circle>`).join('');\n  return `<svg class=\"pipe\" viewBox=\"0 0 1000 250\" role=\"img\" aria-label=\"Alur BAST per tahap\"><defs><linearGradient id=\"gTrail\" x1=\"0\" x2=\"1\"><stop offset=\"0\" stop-color=\"var(--accent)\" stop-opacity=\"0\"/><stop offset=\".25\" stop-color=\"var(--accent)\" stop-opacity=\".55\"/><stop offset=\".85\" stop-color=\"var(--violet)\" stop-opacity=\".55\"/><stop offset=\"1\" stop-color=\"var(--ok)\" stop-opacity=\".2\"/></linearGradient></defs>\n   <path class=\"track\" d=\"${path}\"/><path class=\"trail\" d=\"${path}\"/>${dots}${nodes}</svg>`;\n}\nfunction muatDash7(segarkan) {\n  if (S.dash7Memuat || !can('dashboard.lihat')) return;\n  S.dash7Memuat = true;\n  call('dashboard.ringkas', segarkan ? { segarkan: true } : {}).then(r => { S.dash7 = r; }).catch(() => { S.dash7 = S.dash7 || { hari: [], user: [], gagal: true }; })\n    .then(() => { S.dash7Memuat = false; const el = document.getElementById('timTbl'); if (el && S.page === 'beranda') { el.outerHTML = timTabel(); bindDash(); } });\n}\nfunction timTabel() {\n  siapkanLingkup();\n  const list = kontrakAktif(), open = list.filter(b => b.k.StatusKontrak === 'OPEN');\n  const pics = picList().filter(p => !S.dMine || p === S.me.alias);\n  const r7 = S.dash7, per = {}; ((r7 && r7.user) || []).forEach(u => { if (u.alias) per[u.alias] = u; });\n  const team = pics.map(p => {\n    const mine = open.filter(b => b.k.PIC === p), ag = { fresh: 0, warm: 0, stale: 0, cold: 0 };\n    mine.forEach(b => { const h = agingKontrak(b); if (h !== null) ag[KD.bucket(h, agingBatas())]++; });\n    return { p, open: mine.length, kend: mine.reduce((a, b) => a + KD.kendalaAktif(b).length, 0), lewat: mine.filter(b => bastLewat(b).length).length, ag, u: per[p] };\n  });\n  const noPic = S.dMine ? 0 : open.filter(b => !b.k.PIC).length;\n  const upd = t => !r7 ? '<span class=\"bspin\" style=\"width:12px;height:12px;color:var(--accent)\"></span>' : !t.u ? '<span class=\"dim\">0</span>'\n    : `<div class=\"row\" style=\"flex-wrap:nowrap;gap:10px\"><span class=\"spark\" title=\"Perubahan per hari, 7 hari terakhir\">${t.u.n.map(v => `<i style=\"height:${4 + Math.min(18, v * 2)}px\"></i>`).join('')}</span><b class=\"tnum\">${t.u.n.reduce((a, b) => a + b, 0)}</b>${t.u.bantu ? `<span class=\"muted\" style=\"font-size:12px;white-space:nowrap\">· ${t.u.bantu} bantu</span>` : ''}</div>`;\n  return `<div id=\"timTbl\"><div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th>PIC</th><th class=\"num\">Open</th><th class=\"num\">Kendala</th><th class=\"num\">Lewat batas</th><th>Aging</th><th>Update 7 hari</th></tr></thead><tbody>\n    ${team.map(t => `<tr class=\"click\" data-dpic=\"${esc(t.p)}\"><td><div class=\"row\" style=\"flex-wrap:nowrap\">${avatarPic(t.p, 1)}<b>${esc(t.p)}</b></div></td><td class=\"num\"><b>${t.open}</b></td>\n      <td class=\"num\">${t.kend ? `<span class=\"pill p-crit\">${t.kend}</span>` : '<span class=\"dim\">0</span>'}</td><td class=\"num\">${t.lewat ? `<span class=\"pill p-warn\">${t.lewat}</span>` : '<span class=\"dim\">0</span>'}</td>\n      <td><div class=\"agebar\" title=\"≤${agingBatas()[0]}: ${t.ag.fresh} · ≤${agingBatas()[1]}: ${t.ag.warm} · ≤${agingBatas()[2]}: ${t.ag.stale} · lebih: ${t.ag.cold}\">${['fresh', 'warm', 'stale', 'cold'].map(k => t.ag[k] ? `<i style=\"flex:${t.ag[k]};background:var(--${k})\"></i>` : '').join('')}</div></td>\n      <td>${upd(t)}</td></tr>`).join('') || `<tr><td colspan=\"6\" class=\"muted\" style=\"text-align:center;padding:20px\">${S.dMine ? 'Akun Anda tidak punya Alias PIC, jadi tidak ada kontrak milik Anda.' : 'Belum ada user dengan Alias PIC.'}</td></tr>`}\n    ${noPic ? `<tr class=\"click\" data-dpic=\"__none\"><td><div class=\"row\" style=\"flex-wrap:nowrap\">${avatarPic('', 1)}<b style=\"color:var(--warn)\">Tanpa PIC</b></div></td><td class=\"num\"><b>${noPic}</b></td><td></td><td></td><td></td><td class=\"muted\" style=\"font-size:12px\">Perlu ditugaskan</td></tr>` : ''}\n   </tbody></table></div>\n   <div class=\"row muted\" style=\"font-size:11.5px;margin-top:8px\">\"Update 7 hari\" diringkas server dari Log sekali per jam${r7 && r7.dibuat ? ' · terakhir ' + esc(String(r7.dibuat).slice(11, 16)) : ''}.<span class=\"sp\"></span>${r7 ? '<button class=\"btn sm ghost\" id=\"d7seg\">Segarkan</button>' : ''}</div></div>`;\n}\nfunction viewDash() {\n  if (!can('kontrak.lihat')) return `<div class=\"card\"><h2>Belum ada menu untuk role Anda</h2><p class=\"muted\">Hubungi admin bila Anda perlu melihat kontrak.</p></div>`;\n  if (!D.siap) return '<div class=\"loading\"><div class=\"spinner\"></div>Memuat data aktif…</div>';\n  siapkanLingkup();\n  const mine = b => !S.dMine || b.k.PIC === S.me.alias;\n  const AK = kontrakAktif().filter(mine), open = AK.filter(b => b.k.StatusKontrak === 'OPEN'), bulan = (D.hariIni || hariIniStr()).slice(0, 7);\n  const bastOpen = open.reduce((a, b) => a + KD.bastOpen(b, D.ref).length, 0) + AK.filter(b => b.k.StatusKontrak !== 'OPEN').reduce((a, b) => a + KD.bastOpen(b, D.ref).length, 0);\n  const nilai = open.reduce((a, b) => a + (Number(b.k.NilaiKontrak) || 0), 0);\n  const kend = AK.reduce((a, b) => a + KD.kendalaAktif(b).length, 0), kendLama = AK.reduce((a, b) => a + KD.kendalaAktif(b).filter(x => (KD.hariSejak(x.Mulai, D.hariIni) || 0) > kendBatas()).length, 0);\n  const closeN = AK.filter(b => b.k.StatusKontrak === 'CLOSE' && String(b.k.TglClose).slice(0, 7) === bulan).length;\n  const ku = {}; open.forEach(b => { if (b.k.KendalaUmum) ku[b.k.KendalaUmum] = (ku[b.k.KendalaUmum] || 0) + 1; });\n  const kuArr = Object.keys(ku).sort((a, b) => ku[b] - ku[a]), maxK = Math.max(1, ...kuArr.map(x => ku[x]));\n  const warnaKu = v => D.ref.kendala.some(x => x.Label === v) ? 'var(--crit)' : D.ref.tahap.some(x => x.Penutup && x.Label === v) ? 'var(--ok)' : v === KD.LABEL_TANPA_BAST ? 'var(--dim)' : 'var(--info)';\n  const belum = open.filter(b => !KD.hidup(b.bast).length).length, sisa = open.filter(b => KD.statusKontrak(b, D.ref).menunggu).length;\n  const kpi = (l, v, s, g, col) => `<div class=\"kpi\"><svg class=\"glyph\" viewBox=\"0 0 24 24\"><path d=\"${IC[g] || IC.doc}\"/></svg><div class=\"l\">${l}</div><div class=\"v tnum\" ${col ? `style=\"color:${col}\"` : ''}>${v}</div><div class=\"s\">${s}</div></div>`;\n  const q = id => QUICK.find(x => x[0] === id)[2];\n  const kual = [['nopic', 'Tanpa PIC', open.filter(q('nopic')).length, 'var(--warn)'], ['kurang', 'Data belum lengkap', open.filter(q('kurang')).length, 'var(--warn)'],\n    ['noupd', 'Belum ada update detil', open.filter(q('noupd')).length, 'var(--info)'], ['lewat', 'BAST lewat batas aging', open.filter(b => bastLewat(b).length).length, 'var(--stale)'],\n    ['kend', 'Ada kendala aktif', open.filter(q('kend')).length, 'var(--crit)']];\n  if (!S.dash7 && !S.dash7Memuat) setTimeout(() => muatDash7(false), 0);\n  return `<div class=\"row\"><div class=\"seg\" role=\"group\" aria-label=\"Lingkup\">${[[false, 'Tim FF'], [true, 'Milik saya']].map(([v, l]) => `<button data-dmine=\"${v}\" class=\"${S.dMine === v ? 'on' : ''}\">${l}</button>`).join('')}</div>\n    ${S.dMine && !S.me.alias ? '<span class=\"pill p-warn\">Akun ini tidak punya Alias PIC</span>' : ''}<span class=\"sp\"></span><span class=\"muted\" style=\"font-size:12px\">Dihitung di browser dari data aktif · ikut berubah saat ada simpan/sinkron</span></div>\n  <div class=\"kpis\">\n   ${kpi('Kontrak OPEN', open.length.toLocaleString('id-ID'), `dari ${AK.length.toLocaleString('id-ID')} kontrak aktif`, 'doc')}\n   ${kpi('BAST OPEN', bastOpen.toLocaleString('id-ID'), 'termasuk BAST/BAA parsial', 'flag')}\n   ${kpi('Nilai kontrak OPEN', rpShort(nilai), `<span class=\"tnum\">${rp(nilai)}</span>`, 'dash')}\n   ${kpi('Kendala aktif', kend.toLocaleString('id-ID'), `${kendLama} lebih dari ${kendBatas()} hari`, 'warn', kend ? 'var(--crit)' : '')}\n   ${kpi('Close bulan ini', closeN.toLocaleString('id-ID'), new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }), 'check', 'var(--ok)')}\n  </div>\n  <div class=\"card hero\"><div class=\"row\" style=\"position:relative\"><div><div class=\"eyebrow\">Alur BAST</div><h2 style=\"margin:4px 0 0\">Kontrak OPEN per tahap</h2></div><span class=\"sp\"></span>\n   <span class=\"legend\"><span><i style=\"background:var(--accent)\"></i>klik tahap untuk melihat kontraknya</span><span><i style=\"background:transparent;border:2px dashed var(--warn);width:12px;height:12px;border-radius:50%\"></i>ada BAST lewat batas</span></span></div>\n   <div class=\"pipe-wrap\">${pipelineSvg(AK)}</div>\n   <div class=\"row\" style=\"position:relative\"><button class=\"chipf\" data-dku=\"${esc(KD.LABEL_TANPA_BAST)}\">Belum ada BAST <b>${belum}</b></button><button class=\"chipf\" data-dq=\"parsial\">Menunggu BAST lanjutan <b>${sisa}</b></button><span class=\"sp\"></span><span class=\"muted\" style=\"font-size:12px\">Tahap kontrak = tahap BAST OPEN paling awal</span></div>\n  </div>\n  <div class=\"grid g64\">\n   <div class=\"card\"><h2>Tim <small>kontrak OPEN per PIC</small><span class=\"sp\"></span><span class=\"legend\"><span><i style=\"background:var(--fresh)\"></i>≤${agingBatas()[0]}</span><span><i style=\"background:var(--warm)\"></i>≤${agingBatas()[1]}</span><span><i style=\"background:var(--stale)\"></i>≤${agingBatas()[2]}</span><span><i style=\"background:var(--cold)\"></i>&gt;${agingBatas()[2]} hari</span></span></h2>${timTabel()}</div>\n   <div class=\"card\"><h2>UPDATE SI <small>kendala atau tahap yang tampil di sheet unit · kontrak OPEN</small></h2>\n    <div class=\"hbars\">${kuArr.map(v => `<div class=\"hb\" data-dku=\"${esc(v)}\" title=\"Lihat kontrak dengan nilai ini\" role=\"button\" tabindex=\"0\"><span class=\"lbl mono\" style=\"font-size:11px;font-weight:600\">${esc(v)}</span><div class=\"track\"><div class=\"fill\" style=\"width:${ku[v] / maxK * 100}%;background:${warnaKu(v)}\"></div></div><span class=\"n\">${ku[v]}</span></div>`).join('') || '<div class=\"muted\">Belum ada kontrak OPEN.</div>'}</div></div>\n  </div>\n  <div class=\"grid g2\">\n   <div class=\"card\"><h2>Kualitas data <small>klik untuk membuka daftar terfilter</small><span class=\"sp\"></span><button class=\"btn sm\" data-go2=\"perhatian\">Perlu Perhatian ${ic('chevR', 's')}</button></h2>\n    <div class=\"utiles\">${kual.map(([qk, l, n, c]) => `<button class=\"utile\" data-dq=\"${qk}\"><b class=\"tnum\" style=\"color:${n ? c : 'var(--ok)'}\">${n.toLocaleString('id-ID')}</b><span>${l}</span></button>`).join('')}</div></div>\n   ${syncKartu()}\n  </div>`;\n}\nfunction bindDash() {\n  const $$c = s => document.querySelectorAll('#content ' + s);\n  const pic = () => (S.dMine ? S.me.alias || '' : '');\n  $$c('[data-dmine]').forEach(b => b.onclick = () => { S.dMine = b.dataset.dmine === 'true'; segarkanTampilan(); });\n  $$c('[data-dq]').forEach(b => b.onclick = () => goKontrak({ quick: b.dataset.dq, pic: pic(), st: b.dataset.dq === 'verif' ? '' : 'OPEN' }));\n  $$c('[data-dku]').forEach(b => { const fn = () => goKontrak({ ku: b.dataset.dku, pic: pic() }); b.onclick = fn; b.onkeydown = e => { if (e.key === 'Enter') fn(); }; });\n  $$c('[data-dpic]').forEach(tr => tr.onclick = () => goKontrak({ pic: tr.dataset.dpic }));\n  $$c('.pnode').forEach(g => { const fn = () => { const t = T(g.dataset.tahap); goKontrak(t && t.Penutup ? { st: 'CLOSE', pic: pic() } : { tahap: g.dataset.tahap, pic: pic() }); }; g.onclick = fn; g.onkeydown = e => { if (e.key === 'Enter') fn(); }; });\n  const sg = document.getElementById('d7seg'); if (sg) sg.onclick = () => { const el = document.getElementById('timTbl'); S.dash7 = null; if (el) { el.outerHTML = timTabel(); } muatDash7(true); };\n}\n\n/* ---------------- Perlu Perhatian (§5.6) ---------------- */\nfunction perhatianItems(milikSaya) {\n  const it = [], mine = b => !milikSaya || b.k.PIC === S.me.alias;\n  kontrakAktif().filter(mine).forEach(b => {\n    const k = b.k, open = k.StatusKontrak === 'OPEN';\n    bastLewat(b).forEach(x => it.push({ g: 'aging', b, txt: `${esc(x.BASTID)} di <b>${esc(labelTahap(x.KodeTahap))}</b> sudah <b>${hariTahap(x)} hari</b> (batas ${batasTahap(x.KodeTahap)})` }));\n    KD.kendalaAktif(b).forEach(x => { const h = KD.hariSejak(x.Mulai, D.hariIni) || 0; if (h > kendBatas()) it.push({ g: 'kend', b, txt: `${esc(labelKendala(x.Jenis))} aktif <b>${h} hari</b>: ${esc(x.Keterangan)}` }); });\n    if (!k.PIC && open) it.push({ g: 'pic', b, txt: 'Kontrak OPEN tanpa PIC', aksi: 'pic' });\n    // F4b.1: kontrak CLOSE (data aktif) yang nama penerima AR-nya belum diisi\n    if (!open) KD.hidup(b.bast).filter(x => KD.bastClose(x, D.ref) && !String(x.PenerimaAR || '').trim()).forEach(x => it.push({ g: 'ar', b, txt: `${esc(x.BASTID)} serah terima AR ${esc(KD.tglTampil(x.TglSertimAR)) || '(tanggal kosong)'} · nama penerima belum diisi`, aksi: 'ar', bid: x.BASTID }));\n    const m = KD.fieldKurang(b, D.cfg); if (m.length && open) it.push({ g: 'lengkap', b, txt: 'Belum diisi: ' + m.map(f => ({ Customer: 'Customer', EndCustomer: 'End customer', NilaiKontrak: 'Nilai kontrak', OrderInternal: 'SO/MI', TahunProject: 'Tahun' })[f] || f).join(', '), aksi: 'lengkapi' });\n  });\n  return it;\n}\nfunction jumlahPerhatian() { if (!D.siap || !S.me) return 0; siapkanLingkup(); return perhatianItems(S.pMine).length + (S.pMine ? 0 : syncPerhatianItems().length) + berubahItems(S.pMine).length; }\nfunction viewPerhatian() {\n  if (!D.siap) return '<div class=\"loading\"><div class=\"spinner\"></div>Memuat data aktif…</div>';\n  siapkanLingkup();\n  const it = perhatianItems(S.pMine), G = [['aging', 'BAST melewati batas aging tahap', 'var(--stale)'], ['kend', `Kendala aktif lebih dari ${kendBatas()} hari`, 'var(--crit)'], ['pic', 'Kontrak tanpa PIC', 'var(--warn)'],\n    ['verif', 'Data import belum diverifikasi', 'var(--info)'], ['lengkap', 'Data kontrak belum lengkap', 'var(--warn)'], ['ar', 'Nama penerima AR belum diisi', 'var(--info)']];\n  const tombol = x => x.aksi === 'pic' && can('pic.atur') ? `<select class=\"inp\" data-ppic=\"${esc(x.b.k.KontrakID)}\" aria-label=\"Atur PIC\" style=\"padding:4px 8px;font-size:12.5px;width:auto\">${opsi(picList(), '', 'Atur PIC…')}</select>`\n    : x.aksi === 'verif' && can('kontrak.update') ? `<button class=\"btn sm ton\" data-pverif=\"${esc(x.b.k.KontrakID)}\">${ic('check', 's')}Periksa</button>`\n    : x.aksi === 'lengkapi' && can('kontrak.update') ? `<button class=\"btn sm\" data-plengkap=\"${esc(x.b.k.KontrakID)}\">${ic('edit', 's')}Lengkapi</button>`\n    : x.aksi === 'ar' && can('kontrak.update') ? `<button class=\"btn sm\" data-par=\"${esc(x.b.k.KontrakID)}|${esc(x.bid)}\">${ic('edit', 's')}Isi nama</button>` : '';\n  const MAKS = 50;\n  return `<div class=\"row\"><div class=\"seg\" role=\"group\" aria-label=\"Lingkup\">${[[false, 'Semua'], [true, 'Milik saya']].map(([v, l]) => `<button data-pmine=\"${v}\" class=\"${S.pMine === v ? 'on' : ''}\">${l}</button>`).join('')}</div>\n    <span class=\"muted\" style=\"font-size:12.5px\">${it.length.toLocaleString('id-ID')} hal perlu ditindaklanjuti${S.pMine ? ' untuk PIC ' + esc(S.me.alias || '(Anda bukan PIC)') : ''}</span></div>\n  <div class=\"note info\">${ic('warn', 's')}<span class=\"tx\">Aging tidak pernah berhenti: hari terus bertambah selama BAST belum pindah tahap. Batas (per tahap, dan ${kendBatas()} hari untuk kendala) hanya menentukan kapan kontrak muncul di halaman ini.</span></div>\n  <div class=\"grid g2\">${G.map(([g, l, c]) => { const xs = it.filter(x => x.g === g); return `<div class=\"card\"><h2><span style=\"width:10px;height:10px;border-radius:50%;background:${c};box-shadow:0 0 10px ${c};flex:none\"></span>${l}<span class=\"sp\"></span><span class=\"pill p-dim tnum\">${xs.length}</span></h2>\n   <div style=\"display:flex;flex-direction:column;gap:8px\">${xs.slice(0, MAKS).map(x => `<div class=\"attn\" data-pk=\"${esc(x.b.k.KontrakID)}\" tabindex=\"0\" role=\"button\"><span class=\"bar\" style=\"background:${c}\"></span><div style=\"min-width:0;flex:1\"><span class=\"mono\" style=\"font-size:11.5px;overflow-wrap:anywhere\">${esc(x.b.k.NoKontrak)}</span><div style=\"font-weight:600\">${esc(custName(x.b.k))} <span class=\"muted\" style=\"font-weight:400\">· PIC ${esc(x.b.k.PIC || '—')}</span></div><div class=\"muted\" style=\"font-size:12.5px\">${x.txt}</div></div>${tombol(x)}</div>`).join('') || '<div class=\"muted\" style=\"font-size:13px\">Tidak ada.</div>'}\n   ${xs.length > MAKS ? `<button class=\"btn sm ghost\" data-pall=\"${g}\">Lihat semua ${xs.length} di daftar kontrak</button>` : ''}</div></div>`; }).join('')}\n   ${sheetPerhatian()}\n   ${syncPerhatian()}</div>`;\n}\nfunction bindPerhatian() {\n  const $$c = s => document.querySelectorAll('#content ' + s), ids = () => [...new Set([...$$c('[data-pk]')].map(e => e.dataset.pk))];\n  $$c('[data-pmine]').forEach(b => b.onclick = () => { S.pMine = b.dataset.pmine === 'true'; segarkanTampilan(); perbaruiBadge(); });\n  $$c('[data-pk]').forEach(el => { const fn = e => { if (e && e.target.closest('select,button')) return; openDrawer(el.dataset.pk, ids()); }; el.onclick = fn; el.onkeydown = e => { if (e.key === 'Enter') fn(e); }; });\n  $$c('[data-ppic]').forEach(s => { s.onclick = e => e.stopPropagation(); s.onchange = () => { if (!s.value) return; jalankanOp('kontrak.pic', s.dataset.ppic, { PIC: s.value }); toast(`${s.dataset.ppic} → PIC ${s.value}.`); segarkanTampilan(); perbaruiBadge(); }; });\n  $$c('[data-pverif]').forEach(b => b.onclick = e => { e.stopPropagation(); openDrawer(b.dataset.pverif, ids()); S.dtab = 'data'; renderDrawer(false); toast('Periksa datanya, lengkapi bila perlu, lalu klik \"Tandai terverifikasi\".'); });\n  $$c('[data-plengkap]').forEach(b => b.onclick = e => { e.stopPropagation(); const k = kontrak(b.dataset.plengkap); if (k) openKontrakForm(k); });\n  $$c('[data-par]').forEach(b => b.onclick = e => { e.stopPropagation(); const [kid, bid] = b.dataset.par.split('|'), k = kontrak(kid); if (k) { openDrawer(kid, ids()); bastModal(k, bid); } });\n  $$c('[data-gs]').forEach(el => el.onclick = () => go(can('sinkron.jalankan') ? 'gsheet' : 'beranda'));\n  bindSheetPerhatian(); muatSheetRingkas();\n  $$c('[data-pall]').forEach(b => b.onclick = () => goKontrak({ quick: { aging: 'lewat', kend: 'kend', pic: 'nopic', verif: 'verif', lengkap: 'kurang' }[b.dataset.pall], st: b.dataset.pall === 'verif' ? '' : 'OPEN', pic: S.pMine ? S.me.alias || '' : '' }));\n}\nfunction perbaruiBadge() {\n  const c = document.querySelector('[data-cnt=\"perhatian\"]'); if (c) { const n = jumlahPerhatian(); c.hidden = !n; c.textContent = n > 999 ? '999+' : n; }\n  const a = document.querySelector('[data-cnt=\"antrian\"]'); if (a) { const n = D.antrianBaru || 0; a.hidden = !n; a.textContent = n > 999 ? '999+' : n; }\n}\n\n/* ---------------- Ctrl+K: kontrak aktif, kontrak lama (arsip), perintah ---------------- */\nlet palT = null;\nfunction openPalette() {\n  if (!S.me || S.page === 'login' || S.page === 'ganti' || document.querySelector('.pal')) return;\n  const d = document.createElement('div'); d.className = 'scrim pal'; let idx = 0, items = [], lama = { q: '', hasil: [], memuat: false };\n  d.innerHTML = `<div class=\"modal\" role=\"dialog\" aria-label=\"Cari\"><div class=\"ps\">${ic('search')}<input id=\"palq\" placeholder=\"Nomor kontrak, nomor lama, SO/MI, pelanggan, atau perintah…\" autocomplete=\"off\" aria-label=\"Cari\"><kbd>Esc</kbd></div><div class=\"pr\" id=\"palr\"></div><div class=\"pf\"><span><kbd>↑</kbd><kbd>↓</kbd> pilih</span><span><kbd>Enter</kbd> buka</span><span>kontrak diarsipkan &amp; kontrak lama ikut dicari</span></div></div>`;\n  document.getElementById('overlay-root').appendChild(d);\n  const q = d.querySelector('#palq'), r = d.querySelector('#palr');\n  const close = () => { clearTimeout(palT); d.classList.add('closing'); setTimeout(() => d.remove(), 200); }; d._close = close;\n  const CMD = [['tambah', 'Tambah kontrak', 'add', () => { go('kontrak'); openKontrakForm(null); }, 'kontrak.daftar'], ['upload', 'Upload Excel (template SKM)', 'up2', null, 'kontrak.import'],\n    ['import', 'Import data lama (sheet FF)', 'dl', null, 'kontrak.import'], ['beranda', 'Dashboard', 'dash'], ['kontrak', 'Kontrak', 'doc', null, 'kontrak.lihat'], ['perhatian', 'Perlu Perhatian', 'warn', null, 'kontrak.lihat'],\n    ['gsheet', 'Google Sheet (sinkron)', 'sync', null, 'sinkron.jalankan'], ['pengaturan', 'Tahap & aturan', 'gear', null, 'pengaturan.kelola'], ['users', 'Users', 'users', null, 'user.kelola'], ['sistem', 'Sistem', 'db', null, 'user.kelola']].filter(c => !c[4] || can(c[4]));\n  const pick = () => { const it = items[idx]; if (!it) return; close(); if (it.type === 'k') { if (S.page !== 'kontrak' && S.page !== 'perhatian' && S.page !== 'beranda') go('kontrak'); openDrawer(it.id); } else if (it.type === 'lama') bukaLama(it.id); else if (it.fn) it.fn(); else go(it.id); };\n  const cariLama = s => {\n    clearTimeout(palT);\n    if (s.length < 3 || !can('kontrak.lihat')) { lama = { q: '', hasil: [], memuat: false }; return; }\n    if (lama.q === s) return;\n    lama = { q: s, hasil: [], memuat: true };\n    palT = setTimeout(async () => {\n      try { const res = await call('arsip.cari', { q: s }); if (lama.q === s) lama = { q: s, hasil: res.hasil || [], memuat: false }; } catch (e) { lama = { q: s, hasil: [], memuat: false }; }\n      if (d.isConnected) draw(true);\n    }, 400);\n  };\n  const draw = keep => {\n    const s = q.value.trim(), sl = s.toLowerCase();\n    if (!keep) cariLama(s);\n    const ks = D.siap && can('kontrak.lihat') ? (s ? kontrakAktif().filter(b => cocokCari(b, s)) : kontrakAktif().slice().sort((a, b) => (a.k.UpdatedAt < b.k.UpdatedAt ? 1 : -1))).slice(0, 6).map(b => ({ type: 'k', id: b.k.KontrakID, b })) : [];\n    // kontrak yang diarsipkan manual (Arsip = ya) tetap di data aktif: ikut dicari, diberi label (D16)\n    const ds = D.siap && can('kontrak.lihat') && s.length >= 2 ? semuaKontrak().filter(b => KD.bool(b.k.Arsip) && cocokCari(b, s)).slice(0, 3).map(b => ({ type: 'k', id: b.k.KontrakID, b, diarsip: true })) : [];\n    const aktifId = {}; semuaKontrak().forEach(b => { aktifId[b.k.KontrakID] = 1; });\n    const ls = (lama.hasil || []).filter(h => !aktifId[h.KontrakID]).slice(0, 4).map(h => ({ type: 'lama', id: h.KontrakID, h }));\n    const cs = CMD.filter(c => !s || c[1].toLowerCase().indexOf(sl) >= 0).slice(0, 4).map(c => ({ type: 'cmd', id: c[0], t: c[1], ic: c[2], fn: c[3] }));\n    items = ks.concat(ds, ls, cs); idx = Math.max(0, Math.min(idx, items.length - 1));\n    r.innerHTML = items.map((it, i) => it.type === 'k' ? `<div class=\"pi ${i === idx ? 'on' : ''}\" data-i=\"${i}\">${avatarPic(it.b.k.PIC, 1)}<div style=\"min-width:0;flex:1\"><div style=\"font-weight:700\">${esc(custName(it.b.k))}${it.diarsip ? ` <span class=\"pill p-warn\" style=\"font-size:10.5px\" title=\"${esc(it.b.k.AlasanArsip || '')}\">diarsipkan</span>` : ''}</div><div class=\"mono\" style=\"overflow:hidden;text-overflow:ellipsis;white-space:nowrap\">${esc(it.b.k.NoKontrak)}${s && aliasCocok(it.b, s) ? ' · nomor lama ' + esc(aliasCocok(it.b, s).NoAsli) : ''}</div></div>${tahapPill(it.b.k.TahapKontrak)}</div>`\n      : it.type === 'lama' ? `<div class=\"pi ${i === idx ? 'on' : ''}\" data-i=\"${i}\">${avatarPic(it.h.PIC, 1)}<div style=\"min-width:0;flex:1\"><div style=\"font-weight:700\">${esc(it.h.EndCustomer || it.h.NamaPelanggan || '')} <span class=\"pill p-dim\" style=\"font-size:10.5px\">arsip ${esc(String(it.h.Lokasi).replace('ARSIP_', ''))}</span></div><div class=\"mono\" style=\"overflow:hidden;text-overflow:ellipsis;white-space:nowrap\">${esc(it.h.NoKontrak)}${it.h.aliasCocok ? ' · nomor lama ' + esc(it.h.aliasCocok.NoAsli) : ''}</div></div><span class=\"pill p-dim\">${esc(it.h.StatusKontrak || 'CLOSE')}</span></div>`\n      : `<div class=\"pi ${i === idx ? 'on' : ''}\" data-i=\"${i}\">${ic(it.ic)}<div style=\"flex:1;font-weight:600\">${esc(it.t)}</div><span class=\"muted\" style=\"font-size:11.5px\">${it.fn || ['upload', 'import'].indexOf(it.id) >= 0 ? 'perintah' : 'halaman'}</span></div>`).join('')\n      + (lama.memuat ? '<div class=\"pi muted\" style=\"cursor:default\"><span class=\"bspin\" style=\"color:var(--accent)\"></span>Mencari juga di kontrak lama…</div>' : '')\n      || '<div class=\"muted\" style=\"padding:14px\">Tidak ada yang cocok.</div>';\n    r.querySelectorAll('[data-i]').forEach(el => { el.onmouseenter = () => { idx = +el.dataset.i; r.querySelectorAll('.pi').forEach((x, j) => x.classList.toggle('on', j === idx)); }; el.onclick = pick; });\n  };\n  q.oninput = () => { idx = 0; draw(); };\n  q.onkeydown = e => { if (e.key === 'ArrowDown') { idx = Math.min(items.length - 1, idx + 1); draw(true); e.preventDefault(); } else if (e.key === 'ArrowUp') { idx = Math.max(0, idx - 1); draw(true); e.preventDefault(); } else if (e.key === 'Enter') { e.preventDefault(); pick(); } };\n  d.addEventListener('click', e => { if (e.target === d) close(); });\n  draw(); setTimeout(() => q.focus(), 30);\n}\ndocument.addEventListener('keydown', e => {\n  if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key).toLowerCase() === 'k') { e.preventDefault(); openPalette(); }\n});\n\n/* ================= F3 · Import sheet FF format lama (§11.1) ================= */\nconst IMP_MAKS = 3000, IMP_BAGIAN = 150;\nfunction resetImport() { S.imp = { step: 1, file: '', h: [], rows: [], map: {}, nilai: {}, pic: {}, refBaru: {}, ada: {}, f: 'all', batas: 300, hasil: null, progres: null, ringkas: null }; }\nresetImport();\nconst ST_IMP = { baru: ['p-ok', 'Baru'], peringatan: ['p-warn', 'Baru · catatan'], ada: ['p-dim', 'Dilewati'], error: ['p-crit', 'Error'] };\n\nfunction cariNomorImport(nk) {\n  const lokal = semuaKontrak().find(b => b.k.NoKontrakNorm === nk || (b.alias || []).some(a => a.AliasNorm === nk));\n  if (lokal) return { KontrakID: lokal.k.KontrakID, NoKontrak: lokal.k.NoKontrak, lokasi: 'AKTIF', viaAlias: lokal.k.NoKontrakNorm !== nk };\n  return S.imp.ada[nk] || null;\n}\nfunction hitungRingkasImport() {\n  const I = S.imp;\n  I.ringkas = KD.ringkasImport(I.rows.map(x => x.r), I.map, D.ref);\n  Object.keys(I.ringkas.nilai).forEach(k => { if (!I.nilai[k]) I.nilai[k] = KD.tebakNilaiLama(k, D.ref); });\n  Object.keys(I.ringkas.pic).forEach(p => { if (!(p in I.pic)) I.pic[p] = picList().find(x => x.toLowerCase() === p.toLowerCase()) || ''; });\n  Object.keys(I.ringkas.refBaru).forEach(k => { if (!(k in I.refBaru)) I.refBaru[k] = true; });\n}\nfunction hasilImportKlien() {\n  const I = S.imp;\n  return KD.periksaImport(I.rows, { map: I.map, nilai: I.nilai, pic: I.pic, refBaru: I.refBaru, ref: D.ref, cfg: D.cfg, bolehPic: can('pic.atur'), alias: S.me.alias || '', cariNomor: cariNomorImport });\n}\nasync function bacaFileImport(file) {\n  if (!/\\.xlsx$/i.test(file.name)) { modal('Bukan file .xlsx', `<div class=\"note warn\">${ic('warn', 's')}<span class=\"tx\">Pilih file Excel berakhiran <b>.xlsx</b>. File .xls lama: buka di Excel lalu <i>Save As → Excel Workbook (.xlsx)</i>. Google Sheet: <i>File → Download → Microsoft Excel</i>.</span></div>`, [{ l: 'Mengerti', pri: true }]); return; }\n  const lp = layarProgres('Membaca ' + file.name, ['Membuka file Excel', 'Mencari baris judul kolom', 'Mencocokkan nomor dengan semua kontrak (termasuk arsip)', 'Menyiapkan pemetaan']);\n  try {\n    lp.langkah(0);\n    const sheets = await XLSXR.baca(await file.arrayBuffer());\n    lp.langkah(1);\n    let pilih = null;\n    sheets.some(sh => { for (let i = 0; i < Math.min(15, sh.aoa.length); i++) { const m = KD.petaImport(sh.aoa[i] || []); if (m.no >= 0) { pilih = { sh, i, m }; return true; } } return false; });\n    if (!pilih) { lp.selesai(); modal('Kolom nomor kontrak tidak ditemukan', `<div class=\"note warn\">${ic('warn', 's')}<span class=\"tx\">Tidak ada baris judul dengan kolom <b>NO WO/SPK/KL</b> (atau No. Kontrak) di 15 baris pertama setiap tab file <span class=\"mono\">${esc(file.name)}</span>.</span></div><div class=\"muted\" style=\"font-size:12px\">File template SKM (tab Kontrak) diunggah lewat <b>Upload Excel</b>.</div>`, [{ l: 'Mengerti', pri: true }]); return; }\n    const h = (pilih.sh.aoa[pilih.i] || []).map(x => String(x == null ? '' : x).trim());\n    const rows = [];\n    for (let j = pilih.i + 1; j < pilih.sh.aoa.length; j++) { const r = pilih.sh.aoa[j] || []; if (r.some(v => String(v == null ? '' : v).trim() !== '')) rows.push({ baris: j + 1, r: h.map((_, c) => r[c] == null ? '' : r[c]) }); }\n    if (!rows.length) { lp.selesai(); toast('Tidak ada baris data di bawah judul kolom.', true); return; }\n    if (rows.length > IMP_MAKS) { lp.selesai(); toast(`File berisi ${rows.length} baris. Maksimal ${IMP_MAKS} per import; pecah jadi beberapa file.`, true); return; }\n    lp.langkah(2);\n    const nomor = [...new Set(rows.map(x => KD.normKey(String(x.r[pilih.m.no] || '').replace(/\\.+$/, ''))).filter(Boolean))], ada = {};\n    for (let i = 0; i < nomor.length; i += 500) Object.assign(ada, (await call('upload.cekNomor', { nomor: nomor.slice(i, i + 500) })).ada);\n    lp.langkah(3);\n    resetImport();\n    Object.assign(S.imp, { step: 2, file: file.name, tab: pilih.sh.nama, barisJudul: pilih.i + 1, h, rows, map: pilih.m, ada });\n    hitungRingkasImport();\n    lp.selesai(); renderImport();\n  } catch (e) { lp.selesai(); modalGagal({ kode: e.kode, pesan: e.pesan || e.message || String(e) }); }\n}\nfunction stepperImport(cur) {\n  return `<div class=\"ustep\">${['Pilih file', 'Pemetaan', 'Pratinjau', 'Selesai'].map((s, i) => `<div class=\"${i + 1 < cur ? 'done' : i + 1 === cur ? 'on' : ''}\"><i>${i + 1 < cur ? '✓' : i + 1}</i><span>${s}</span></div>`).join('<b></b>')}</div>`;\n}\nconst nilaiKey = m => m.jenis === 'tahap' || m.jenis === 'kendala' ? m.jenis + ':' + m.kode : m.jenis;\nfunction viewImport() {\n  if (!D.siap) return '<div class=\"loading\"><div class=\"spinner\"></div>Memuat data aktif…</div>';\n  const I = S.imp;\n  if (I.step === 1) return `<div class=\"card\" style=\"display:flex;flex-direction:column;gap:16px\">${stepperImport(1)}\n    <label class=\"drop\" id=\"impDrop\" tabindex=\"0\"><input type=\"file\" id=\"impFile\" accept=\".xlsx\" hidden><div class=\"uic big\">${ic('dl')}</div><h3>Upload sheet FF lama (.xlsx)</h3>\n     <div class=\"muted\">Sheet dengan kolom seperti <span class=\"mono\">NO WO/SPK/KL</span>, <span class=\"mono\">STATUS AWAL</span>, <span class=\"mono\">KENDALA UMUM</span>, <span class=\"mono\">KENDALA DETIL</span>, <span class=\"mono\">PIC</span>. Tarik file ke sini atau <b style=\"color:var(--accent)\">klik untuk memilih</b>.</div>\n     <div class=\"dim\" style=\"font-size:12px\">Kolom dikenali dari judulnya lalu bisa dicocokkan manual. Belum ada yang disimpan sampai Anda menekan <b>Import</b>.</div></label>\n    <div class=\"note info\">${ic('shield', 's')}<span class=\"tx\">Beda dengan <b>Upload Excel</b> (template SKM): import membaca format sheet FF lama apa adanya. Hasil import langsung dipakai (tanpa verifikasi) dan ikut dikirim ke sheet unit pada Update berikutnya. Nomor yang sudah ada (termasuk nomor lama dan kontrak di arsip) dilewati. Aging BAST hasil import dihitung mulai tanggal import. Maksimal ${IMP_MAKS.toLocaleString('id-ID')} baris per file.</span></div>\n    <div class=\"row\"><span class=\"sp\"></span><button class=\"btn ghost sm\" data-go2=\"upload\">Kembali ke Upload Excel</button></div></div>`;\n  if (I.step === 2) {\n    const R = I.ringkas, opsiNilai = D.ref.tahap.filter(t => t.Aktif).map(t => ['tahap:' + t.Kode, 'Tahap · ' + t.Label]).concat(D.ref.kendala.filter(k => k.Aktif).map(k => ['kendala:' + k.Kode, 'Kendala · ' + k.Label]),\n      [['parsial', 'Tandai BAST parsial'], ['lain', 'Kendala Lainnya (keterangan = nilai asli)'], ['abaikan', 'Abaikan']]);\n    const F = KD.KOL_IMPORT;\n    return `<div class=\"card\" style=\"display:flex;flex-direction:column;gap:16px\">${stepperImport(2)}\n     <div class=\"row\"><span class=\"pill p-dim\">${ic('doc', 's')} ${esc(I.file)}</span><span class=\"muted\">tab ${esc(I.tab)} · judul kolom di baris ${I.barisJudul} · ${I.rows.length.toLocaleString('id-ID')} baris data</span><span class=\"sp\"></span><button class=\"btn sm\" id=\"impGanti\">Ganti file</button></div>\n     <div class=\"grid g2\">\n      <div class=\"card\"><h2>1. Kolom <small>dikenali dari judul; ubah bila salah</small></h2><div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th>Di SKM</th><th>Kolom di file</th></tr></thead><tbody>\n       ${F.map(([f, l]) => `<tr><td><b>${esc(l)}</b>${f === 'no' ? ' <span class=\"pill p-crit\" style=\"font-size:10px\">wajib</span>' : ''}${f === 'end' ? '<div class=\"muted\" style=\"font-size:11.5px\">NAMA PELANGGAN = End customer</div>' : f === 'judul' ? '<div class=\"muted\" style=\"font-size:11.5px\">kosong → \"Kontrak &lt;end customer&gt;\"</div>' : ''}</td>\n        <td><select class=\"inp\" data-imap=\"${f}\" style=\"width:100%;min-width:150px\"><option value=\"-1\">— tidak ada —</option>${I.h.map((x, i) => `<option value=\"${i}\" ${I.map[f] === i ? 'selected' : ''}>${esc(x || '(kolom ' + (i + 1) + ')')}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div></div>\n      <div style=\"display:flex;flex-direction:column;gap:16px\">\n       <div class=\"card\"><h2>2. Nilai status lama <small>STATUS AWAL &amp; KENDALA UMUM</small></h2>${Object.keys(R.nilai).length ? `<div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th>Nilai di file</th><th class=\"num\">Baris</th><th>Jadi di SKM</th></tr></thead><tbody>\n        ${Object.keys(R.nilai).sort((a, b) => R.nilai[b] - R.nilai[a]).map(k => { const m = I.nilai[k]; return `<tr><td class=\"mono\" style=\"font-size:12px;overflow-wrap:anywhere\">${esc(k)}${m.tebak ? ' <span class=\"pill p-warn\" style=\"font-size:10px\">tebakan, cek</span>' : m.jenis === 'lain' ? ' <span class=\"pill p-dim\" style=\"font-size:10px\">tidak dikenal</span>' : ''}</td><td class=\"num\">${R.nilai[k]}</td>\n         <td><select class=\"inp\" data-inil=\"${esc(k)}\" style=\"width:100%;min-width:190px\">${opsiNilai.map(([v, l]) => `<option value=\"${esc(v)}\" ${nilaiKey(m) === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></td></tr>`; }).join('')}</tbody></table></div>` : '<div class=\"muted\">Kolom status belum dipetakan atau kosong.</div>'}\n        <div class=\"muted\" style=\"font-size:12px;margin-top:8px\">Bila status awal dan kendala umum menunjuk tahap berbeda, dipakai tahap yang paling maju. Keterangan kendala diambil dari KENDALA DETIL. Tahap penutup (Takeout / Sertim AR) → kontrak langsung CLOSE.</div></div>\n       <div class=\"card\"><h2>3. PIC <small>dicocokkan dengan Alias PIC di Users</small></h2>${!can('pic.atur') ? `<div class=\"note info\" style=\"margin-bottom:8px\">${ic('person', 's')}<span class=\"tx\">Anda tidak punya izin atur PIC, jadi semua kontrak hasil import ber-PIC <b>${esc(S.me.alias || '(kosong)')}</b>.</span></div>` : ''}\n        ${Object.keys(R.pic).map(p => `<div class=\"row\" style=\"margin-bottom:8px\"><span class=\"mono\" style=\"min-width:90px;overflow-wrap:anywhere\">${esc(p)}</span><span class=\"muted\" style=\"white-space:nowrap\">${R.pic[p]} baris →</span><select class=\"inp\" data-ipic=\"${esc(p)}\" ${can('pic.atur') ? '' : 'disabled'} style=\"width:auto;min-width:150px\">${opsi(picList(), I.pic[p], '— tanpa PIC —')}</select>${I.pic[p] ? '<span class=\"pill p-ok\">cocok</span>' : '<span class=\"pill p-warn\">tidak dikenal</span>'}</div>`).join('') || '<div class=\"muted\">Kolom PIC belum dipetakan atau kosong.</div>'}</div>\n       ${Object.keys(R.refBaru).length ? `<div class=\"card\"><h2>4. Referensi baru <small>nilai belum ada di Pengaturan</small></h2>${Object.keys(R.refBaru).map(k => `<label class=\"row\" style=\"margin-bottom:6px;cursor:pointer;flex-wrap:nowrap\"><input type=\"checkbox\" class=\"chk\" data-iref=\"${esc(k)}\" ${I.refBaru[k] ? 'checked' : ''}><span>Tambahkan <b>${esc(k.slice(k.indexOf(':') + 1))}</b> ke ${esc(k.split(':')[0])} <span class=\"muted\">(${R.refBaru[k]} baris)</span></span></label>`).join('')}<div class=\"muted\" style=\"font-size:12px\">Tidak dicentang → kolom itu dikosongkan pada kontrak terkait.</div></div>` : ''}\n      </div></div>\n     <div class=\"row\"><span class=\"sp\"></span><button class=\"btn pri\" id=\"impLanjut\" ${I.map.no >= 0 ? '' : 'disabled'}>Lihat pratinjau ${ic('chevR', 's')}</button></div></div>`;\n  }\n  if (I.step === 3) {\n    const H = hasilImportKlien(), c = s => H.filter(o => o.st === s).length, flt = H.filter(o => I.f === 'all' || o.st === I.f), simpanN = c('baru') + c('peringatan'), sib = !!I.progres;\n    const closeN = H.filter(o => (o.st === 'baru' || o.st === 'peringatan') && T(o.tahap) && T(o.tahap).Penutup).length;\n    const tanpaCust = H.filter(o => (o.st === 'baru' || o.st === 'peringatan') && !o.pel).length, infoBaris = o => o.info.filter(x => x.indexOf('Customer kosong') !== 0);\n    const tile = (f, n, l, cls) => `<button class=\"utile ${cls} ${I.f === f ? 'on' : ''}\" data-if=\"${f}\" ${sib ? 'disabled' : ''}><b class=\"tnum\">${n.toLocaleString('id-ID')}</b><span>${l}</span></button>`;\n    return `<div class=\"card\" style=\"display:flex;flex-direction:column;gap:14px\">${stepperImport(3)}\n     <div class=\"utiles\">${tile('all', H.length, 'Semua baris', '')}${tile('baru', c('baru'), 'Siap diimport', 'ok')}${tile('peringatan', c('peringatan'), 'Diimport dengan catatan', 'warn')}${tile('ada', c('ada'), 'Sudah ada · dilewati', 'dim')}${tile('error', c('error'), 'Error · tidak disimpan', 'crit')}</div>\n     <div class=\"note info\">${ic('log', 's')}<span class=\"tx\">Sheet lama tidak punya tanggal masuk tahap, jadi <b>aging BAST hasil import dimulai hari ini</b>. ${closeN ? `<b>${closeN}</b> kontrak langsung CLOSE (status Takeout / Sertim AR). ` : ''}${tanpaCust ? `${tanpaCust} kontrak tanpa Customer (direct): jenis customer BELUM TERDEFINISI sampai dilengkapi saat verifikasi.` : ''}</span></div>\n     <div class=\"tbl-wrap\"><table class=\"t utbl\"><thead><tr><th>Baris</th><th>Hasil</th><th style=\"min-width:200px;max-width:300px\">Kontrak</th><th style=\"min-width:170px\">Dari status lama</th><th style=\"min-width:170px\">Jadi di SKM</th><th style=\"min-width:220px\">Catatan</th></tr></thead><tbody>\n      ${flt.slice(0, I.batas).map(o => `<tr class=\"u-${o.st}\"><td class=\"tnum muted\">${o.baris}</td><td><span class=\"pill ${ST_IMP[o.st][0]}\">${ST_IMP[o.st][1]}</span></td>\n        <td style=\"max-width:300px\"><span class=\"no\" style=\"overflow-wrap:anywhere\">${esc(o.no) || '<span class=\"muted\">(kosong)</span>'}</span><span class=\"sub\">${esc(o.end || '')}${o.judul ? ' · ' + esc(o.judul) : ''}</span>${o.pic ? `<span class=\"sub\">PIC ${esc(o.pic)}</span>` : ''}</td>\n        <td class=\"muted\" style=\"font-size:12px\">${(o.asal || []).map(esc).join('<br>')}</td>\n        <td>${o.st === 'error' || o.st === 'ada' ? '<span class=\"muted\">—</span>' : `${tahapPill(o.tahap)}${o.parsial ? ' <span class=\"pill p-warn\">parsial</span>' : ''}${o.kend.length ? `<div style=\"font-size:11.5px;margin-top:3px;color:var(--crit)\">${o.kend.map(k => esc(labelKendala(k.Jenis)) + ': ' + esc(k.Keterangan)).join('<br>')}</div>` : ''}`}</td>\n        <td><ul class=\"umsg\">${o.err.map(e => `<li class=\"e\">${esc(e)}</li>`).join('')}${o.warn.map(e => `<li class=\"w\">${esc(e)}</li>`).join('')}${infoBaris(o).map(e => `<li>${esc(e)}</li>`).join('')}${!o.err.length && !o.warn.length && !infoBaris(o).length && o.st === 'baru' ? '<li class=\"ok\">Lengkap</li>' : ''}</ul></td></tr>`).join('') || '<tr><td colspan=\"6\" class=\"muted\" style=\"text-align:center;padding:28px\">Tidak ada baris di kategori ini.</td></tr>'}\n     </tbody></table></div>\n     ${flt.length > I.batas ? `<div class=\"row\" style=\"justify-content:center\"><button class=\"btn\" id=\"impMore\">Tampilkan 300 lagi <span class=\"muted\">(${I.batas} dari ${flt.length.toLocaleString('id-ID')})</span></button></div>` : ''}\n     ${I.progres ? `<div class=\"bulk\" style=\"position:sticky;bottom:12px\"><span class=\"bspin\"></span><b>Mengimport bagian ${I.progres.ke} dari ${I.progres.dari}…</b><div class=\"upbar\"><i style=\"width:${Math.round((I.progres.ke - 1) / I.progres.dari * 100)}%\"></i></div><span class=\"muted\" style=\"font-size:12.5px\">Jangan tutup halaman ini.</span></div>`\n     : `<div class=\"bulk\" style=\"position:sticky;bottom:12px\"><b>${simpanN.toLocaleString('id-ID')} kontrak akan diimport</b><span class=\"muted\" style=\"font-size:12.5px\">langsung dipakai · ${c('ada')} dilewati · ${c('error')} error</span><span class=\"sp\"></span><button class=\"btn sm\" id=\"impKembali\">Kembali ke pemetaan</button><button class=\"btn sm pri\" id=\"impSimpan\" ${simpanN ? '' : 'disabled'}>Import ${simpanN.toLocaleString('id-ID')} kontrak</button></div>`}\n    </div>`;\n  }\n  const R = I.hasil, closeN = R.dibuat.filter(x => x.status === 'CLOSE').length;\n  return `<div class=\"card\" style=\"display:flex;flex-direction:column;gap:16px\">${stepperImport(4)}\n   <div class=\"udone\"><div class=\"uic big ok\">${ic('check')}</div><div><h3>Import selesai</h3><div class=\"muted\">${esc(I.file)} · atas nama ${esc(S.me.nama)} · tercatat di Log</div></div></div>\n   <div class=\"utiles\">${[['ok', R.dibuat.length, 'Kontrak masuk'], ['', closeN, 'Di antaranya langsung CLOSE'], ['dim', R.dilewati, 'Sudah ada, dilewati'], ['crit', R.gagal.length, 'Error, tidak disimpan'], ['', R.refBaru.length, 'Referensi baru ditambahkan']].map(([cl, n, l]) => `<div class=\"utile ${cl}\"><b class=\"tnum\">${n.toLocaleString('id-ID')}</b><span>${l}</span></div>`).join('')}</div>\n   ${R.dibuat.length ? `<div class=\"row\">${R.dibuat.slice(0, 60).map(x => `<button class=\"chipf\" data-openk=\"${esc(x.KontrakID)}\"><b class=\"mono\" style=\"font-size:11.5px\">${esc(x.KontrakID)}</b> ${esc(x.no)}</button>`).join('')}${R.dibuat.length > 60 ? `<span class=\"muted\">… dan ${R.dibuat.length - 60} lainnya</span>` : ''}</div>` : ''}\n   ${R.gagal.length ? `<div class=\"note warn\">${ic('warn', 's')}<span class=\"tx\">${R.gagal.length} baris tidak disimpan: ${R.gagal.slice(0, 5).map(g => 'baris ' + g.baris + ' (' + esc(g.err[0]) + ')').join('; ')}${R.gagal.length > 5 ? '; …' : ''}</span></div>` : ''}\n   <div class=\"row\"><button class=\"btn pri\" data-go2=\"perhatian\">Buka Perlu Perhatian</button><button class=\"btn\" id=\"impLagi\">Import file lain</button></div></div>`;\n}\nfunction renderImport() { const c = document.getElementById('content'); if (!c || S.page !== 'import') return; const sc = window.scrollY; c.innerHTML = viewImport(); bindImport(); window.scrollTo(0, sc); }\nfunction bindImport() {\n  const I = S.imp, $i = s => document.querySelector('#content ' + s), $$i = s => document.querySelectorAll('#content ' + s);\n  if (!D.siap) { muatData(false).then(renderImport).catch(gagal); return; }\n  const f = $i('#impFile'), drop = $i('#impDrop');\n  if (f) f.onchange = () => { if (f.files[0]) bacaFileImport(f.files[0]); };\n  if (drop) {\n    ['dragenter', 'dragover'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.add('over'); }));\n    ['dragleave', 'drop'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.remove('over'); }));\n    drop.addEventListener('drop', ev => { const x = ev.dataTransfer.files[0]; if (x) bacaFileImport(x); });\n    drop.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.click(); } };\n  }\n  if ($i('#impGanti')) $i('#impGanti').onclick = () => { resetImport(); renderImport(); };\n  if ($i('#impLagi')) $i('#impLagi').onclick = () => { resetImport(); renderImport(); };\n  $$i('[data-imap]').forEach(s => s.onchange = () => { I.map[s.dataset.imap] = +s.value; hitungRingkasImport(); renderImport(); });\n  $$i('[data-inil]').forEach(s => s.onchange = () => { const v = s.value, i = v.indexOf(':'); I.nilai[s.dataset.inil] = i > 0 ? { jenis: v.slice(0, i), kode: v.slice(i + 1) } : { jenis: v }; renderImport(); });\n  $$i('[data-ipic]').forEach(s => s.onchange = () => { I.pic[s.dataset.ipic] = s.value; renderImport(); });\n  $$i('[data-iref]').forEach(c => c.onchange = () => { I.refBaru[c.dataset.iref] = c.checked; });\n  if ($i('#impLanjut')) $i('#impLanjut').onclick = () => { I.step = 3; I.f = 'all'; I.batas = 300; renderImport(); window.scrollTo(0, 0); };\n  if ($i('#impKembali')) $i('#impKembali').onclick = () => { I.step = 2; renderImport(); };\n  if ($i('#impMore')) $i('#impMore').onclick = () => { I.batas += 300; renderImport(); };\n  $$i('[data-if]').forEach(b => b.onclick = () => { I.f = b.dataset.if; I.batas = 300; renderImport(); });\n  $$i('[data-openk]').forEach(b => b.onclick = () => openDrawer(b.dataset.openk));\n  if ($i('#impSimpan')) $i('#impSimpan').onclick = () => {\n    const H = hasilImportKlien(), n = H.filter(o => o.st === 'baru' || o.st === 'peringatan').length, closeN = H.filter(o => (o.st === 'baru' || o.st === 'peringatan') && T(o.tahap) && T(o.tahap).Penutup).length;\n    const ref = Object.keys(I.refBaru).filter(k => I.refBaru[k]);\n    modal('Import data lama?', `<div><b>${n}</b> kontrak baru, langsung dipakai tanpa verifikasi${closeN ? `; ${closeN} langsung CLOSE` : ''}.</div>${ref.length ? `<div class=\"muted\" style=\"font-size:12.5px\">Referensi baru ditambahkan: ${ref.map(esc).join(', ')}.</div>` : ''}<div class=\"muted\" style=\"font-size:12px\">Disimpan bertahap per ${IMP_BAGIAN} baris. Bila koneksi terputus, import file yang sama lagi: yang sudah tersimpan terbaca \"Sudah ada\".</div>`,\n      [{ l: 'Batal' }, { l: `Import ${n} kontrak`, pri: true, fn: () => { simpanImport(); } }]);\n  };\n}\nasync function simpanImport() {\n  const I = S.imp, H0 = hasilImportKlien(), kirimBaris = {}; H0.forEach(o => { if (o.st === 'baru' || o.st === 'peringatan') kirimBaris[o.baris] = 1; });\n  const kirim = I.rows.filter(x => kirimBaris[x.baris]), bagian = [];\n  for (let i = 0; i < kirim.length; i += IMP_BAGIAN) bagian.push(kirim.slice(i, i + IMP_BAGIAN));\n  const R = { dibuat: [], dilewati: H0.filter(o => o.st === 'ada').length, gagal: H0.filter(o => o.st === 'error').map(o => ({ baris: o.baris, no: o.no, err: o.err })), refBaru: [] };\n  for (let i = 0; i < bagian.length; i++) {\n    I.progres = { ke: i + 1, dari: bagian.length }; renderImport();\n    try {\n      const r = await call('import.simpan', { file: I.file, map: I.map, nilai: I.nilai, pic: I.pic, refBaru: I.refBaru, rows: bagian[i], bagian: (i + 1) + '/' + bagian.length });\n      R.dibuat = R.dibuat.concat(r.dibuat); R.dilewati += r.dilewati; R.gagal = R.gagal.concat(r.gagal); R.refBaru = R.refBaru.concat(r.refBaru || []);\n      if (r.ref) terimaRef(r.ref, D.cfg, D.users);\n      (r.bundles || []).forEach(b => { D.base[b.k.KontrakID] = b; });\n      hitungSemuaView();\n    } catch (e) {\n      bagian.slice(i).forEach(bg => bg.forEach(x => R.gagal.push({ baris: x.baris, no: String(x.r[I.map.no] || ''), err: ['Tidak tersimpan: ' + (e.pesan || e)] })));\n      if (e.kode !== 'SESI_HABIS') modal('Import terhenti', `<div class=\"note crit\">${ic('warn', 's')}<span class=\"tx\">${esc(e.pesan || String(e))}</span></div><div class=\"muted\" style=\"font-size:12.5px\">${R.dibuat.length} kontrak sudah tersimpan. Import file yang sama lagi untuk melanjutkan; yang sudah tersimpan terbaca \"Sudah ada\".</div>`, [{ l: 'Mengerti', pri: true }]);\n      break;\n    }\n  }\n  R.gagal.sort((a, b) => a.baris - b.baris);\n  I.progres = null; I.hasil = R; I.step = 4; renderImport(); perbaruiBadge();\n  toast(`${R.dibuat.length} kontrak diimport.`);\n}\n\n/* ================= F4a · Google Sheet: target, wizard, Cek saja, Update (§8) ================= */\nObject.assign(S, { gs: null, gsCek: {}, gsF: {}, gsSibuk: {}, wz: null, posisi: {}, gsBuka: store.get('skm-gs-buka') || '', gsMassal: null, gsRiw: {} });\nconst dtk = ms => (ms / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' dtk';\n/** Rincian waktu: total, tiap panggilan ke sheet unit, dan sisanya di SKM (baca/tulis database). */\nconst waktuHtml = w => `Waktu ${dtk(w.total)} · ke sheet unit: ${w.sheet.map(x => x.aksi + ' ' + dtk(x.ms) + (x.gagal ? ' (gagal)' : '')).join(', ') || '—'}${w.penerima ? ` (di dalam script penerima: buka ${dtk(w.penerima.buka || 0)}, judul ${dtk(w.penerima.judul || 0)}, data ${dtk(w.penerima.data || 0)}, rumus ${dtk(w.penerima.rumus || 0)})` : ''} · di SKM ${dtk(w.skm)}${(w.skmLangkah || []).length ? ' (' + w.skmLangkah.map(x => x.nama + ' ' + dtk(x.ms)).join(', ') + ')' : ''}`;\nconst ACT_GS = { ABAI: ['p-dim', 'Sudah diabaikan di Antrian'], TIDAK_ADA: ['p-dim', 'Nilai tidak tersedia di sheet · tidak ditulis'], VERIF: ['p-info', 'Perlu verifikasi · belum dikirim'], TANPA_TERJEMAH: ['p-crit', 'Belum ada terjemahan nilai'], TULIS: ['p-acc', 'Tulis'], SAMA: ['p-dim', 'Sudah sama'], SELESAI: ['p-ok', 'CLOSE · tidak ditulis lagi'], ARSIP_DITULIS: ['p-dim', 'Diarsipkan · tidak ditulis lagi'], LUAR: ['p-warn', 'Diubah di luar SKM · tidak ditimpa'],\n  FORMULA: ['p-crit', 'Berisi rumus · tidak ditimpa'], TANPA_ATURAN: ['p-crit', 'Tanpa aturan Nilai Push'], MULTI: ['p-crit', 'Lebih dari satu nomor'], BARU: ['p-info', 'Belum terdaftar di SKM'],\n  BUKAN: ['p-dim', 'Bukan nomor kontrak'], ARSIP: ['p-dim', 'Kontrak lama (arsip) · dilewati'], DIARSIPKAN: ['p-dim', 'Diarsipkan · dilewati'] };\nconst labelField = f => SKD.infoField(f)[1];\nconst statusPillGs = t => { const m = { OK: ['p-ok', 'OK'], PERINGATAN: ['p-warn', 'Ada alarm'], ALARM: ['p-crit', 'Perlu dicek'], ERROR: ['p-crit', 'Error'], BARU: ['p-dim', 'Belum dicek'] }[t.StatusTerakhir] || ['p-dim', t.StatusTerakhir || '—']; return `<span class=\"pill ${m[0]}\">${m[1]}</span>`; };\nconst waktuPendek = w => w ? String(w).slice(5, 16).replace(/^(\\d\\d)-(\\d\\d)/, (_, m, d) => d + '/' + m) : '—';\n\n/* ---------------- ringkasan untuk Dashboard, Perlu Perhatian, panel detail ---------------- */\nfunction syncKartu() {\n  const ts = (D.targets || []).filter(t => t.Aktif);\n  return `<div class=\"card\"><h2>Status sinkron ke sheet unit<span class=\"sp\"></span>${can('sinkron.jalankan') ? `<button class=\"btn sm\" data-go2=\"gsheet\">Google Sheet ${ic('chevR', 's')}</button>` : ''}</h2>\n   ${ts.length ? `<div class=\"syncs\">${ts.map(t => `<div class=\"sync\"><span class=\"pulse ${t.StatusTerakhir === 'OK' ? '' : 'warn'}\"></span><div style=\"min-width:0;flex:1\"><b>${esc(t.Nama)}</b> <span class=\"pill p-dim\" style=\"margin-left:4px\">${t.ModeTab === 'TERBARU' ? 'tab terbaru' : 'tab'} · ${esc(t.Tab || t.TabNama)}</span><div class=\"muted\" style=\"font-size:12.5px;margin-top:2px\">${esc(t.PesanTerakhir || '')}</div></div><div class=\"muted tnum\" style=\"font-size:12px;text-align:right;white-space:nowrap\">Cek ${waktuPendek(t.TerakhirCek)}<br>Update ${waktuPendek(t.TerakhirUpdate)}</div></div>`).join('')}</div>\n   <div class=\"muted\" style=\"font-size:12px;margin-top:8px\">Sinkron otomatis tiap 15 menit (07:00–20:00, bawaan); Cek/Update manual tetap bisa dari menu Google Sheet.</div>`\n   : `<div class=\"muted\" style=\"font-size:13px\">Belum ada sheet unit yang terhubung.${can('target.kelola') ? ' Tambahkan dari menu <b>Google Sheet</b>.' : ''}</div>`}</div>`;\n}\nfunction syncPerhatianItems() {\n  const it = [];\n  (D.targets || []).filter(t => t.Aktif).forEach(t => (t.alarm || []).forEach(a => it.push({ t, a })));\n  return it;\n}\nfunction syncPerhatian() {\n  const it = syncPerhatianItems();\n  return `<div class=\"card\"><h2><span style=\"width:10px;height:10px;border-radius:50%;background:var(--violet);box-shadow:0 0 10px var(--violet);flex:none\"></span>Target error / sel diubah di luar SKM<span class=\"sp\"></span><span class=\"pill p-dim tnum\">${it.length}</span></h2>\n   <div style=\"display:flex;flex-direction:column;gap:8px\">${it.slice(0, 50).map(x => `<div class=\"attn\" ${x.a.kid ? `data-pk=\"${esc(x.a.kid)}\"` : 'data-gs=\"1\"'} tabindex=\"0\" role=\"button\"><span class=\"bar\" style=\"background:var(--violet)\"></span><div style=\"min-width:0;flex:1\"><b>${esc(x.t.Nama)}</b> <span class=\"pill ${x.a.j === 'DIUBAH_LUAR' ? 'p-warn' : 'p-crit'}\" style=\"font-size:10.5px\">${esc(x.a.j)}</span><div class=\"muted\" style=\"font-size:12.5px\">${x.a.r ? 'baris ' + esc(x.a.r) + ' · ' : ''}${esc(x.a.txt)}</div></div>${ic('chevR', 's')}</div>`).join('') || '<div class=\"muted\" style=\"font-size:13px\">Tidak ada.</div>'}</div>\n   <div class=\"muted\" style=\"font-size:12px;margin-top:8px\">Diperbarui setiap Cek saja / Update.</div></div>`;\n}\nfunction posisiSheetHtml(kid) {\n  if (!(D.targets || []).length) return `<div class=\"note info\" style=\"margin-top:10px;font-size:12px\">${ic('sync', 's')}<span class=\"tx\">Belum ada sheet unit yang terhubung. Nilai di atas akan dikirim setelah target ditambahkan di menu Google Sheet.</span></div>`;\n  const p = S.posisi[kid];\n  if (!p) return `<div id=\"posSheet\" class=\"muted\" style=\"font-size:12px;margin-top:10px\"><span class=\"bspin\" style=\"width:10px;height:10px\"></span> Memuat posisi di sheet unit…</div>`;\n  return `<div id=\"posSheet\" style=\"margin-top:10px;display:flex;flex-direction:column;gap:8px\">${p.posisi.length ? p.posisi.map(x => `<div class=\"note info\" style=\"font-size:12px\">${ic('sync', 's')}<span class=\"tx\"><b>${esc(x.Nama)}</b> · tab ${esc(x.Tab)} · baris ${x.Baris.map(esc).join(', ') || '—'} · terakhir ditulis ${esc(waktuPendek(x.Waktu))}${x.Nilai.KENDALA_UMUM ? ` · <span class=\"mono\">${esc(x.Nilai.KENDALA_UMUM)}</span>` : ''}</span></div>`).join('')\n    : `<div class=\"note warn\" style=\"font-size:12px\">${ic('warn', 's')}<span class=\"tx\">Belum ditemukan di sheet unit yang sudah di-update (biasanya penulisan nomor berbeda → aliaskan, atau belum ada Update).</span></div>`}\n   ${p.push.length ? `<details><summary class=\"muted\" style=\"cursor:pointer;font-size:12px;font-weight:600\">Riwayat di sheet unit bulan ini (${p.push.length})</summary><div class=\"tbl-wrap\" style=\"margin-top:6px\"><table class=\"t\" style=\"font-size:12px\"><thead><tr><th>Waktu</th><th>Sheet · baris</th><th>Kolom</th><th>Lama → baru</th></tr></thead><tbody>\n     ${p.push.map(r => `<tr><td class=\"tnum\">${esc(waktuPendek(r.Waktu))}</td><td>${esc((p.nama[r.TargetID] || r.TargetID).split(' ')[0])} · ${esc(r.Baris)}</td><td>${esc(labelField(r.Field))}</td><td class=\"mono\" style=\"font-size:11px\"><span class=\"diff-old\">${esc(r.NilaiLama) || '(kosong)'}</span> → <span class=\"diff-new\">${esc(r.NilaiBaru) || '(kosong)'}</span></td></tr>`).join('')}</tbody></table></div></details>` : ''}</div>`;\n}\nasync function muatPosisi(kid) {\n  if (!(D.targets || []).length || (S.posisi[kid] && Date.now() - S.posisi[kid].t < 60000)) return;\n  try { const r = await call('target.posisi', { kid }); S.posisi[kid] = Object.assign(r, { t: Date.now() }); }\n  catch (e) { S.posisi[kid] = { posisi: [], push: [], nama: {}, t: Date.now() }; }\n  const el = document.getElementById('posSheet'); if (el && S.drawer === kid) el.outerHTML = posisiSheetHtml(kid);\n}\n\n/* ---------------- halaman Google Sheet ---------------- */\nasync function muatGs() { S.gs = await call('target.list'); }\nfunction viewGsheet() {\n  if (!S.gs) return '<div class=\"loading\"><div class=\"spinner\"></div>Memuat target…</div>';\n  const G = S.gs, bolehUbah = can('target.kelola');\n  return `<div class=\"row\"><span class=\"muted\" style=\"max-width:72ch\">Setiap sheet unit memasang <b>script penerima SKM</b> sekali, oleh pemilik sheetnya. SKM hanya menulis kolom milik FF yang dipetakan, mengikuti <b>judul kolom</b> (bukan hurufnya), dan membatalkan seluruh tab bila judul atau urutan baris berubah.</span><span class=\"sp\"></span>${bolehUbah ? `<button class=\"btn pri\" id=\"gsAdd\">${ic('add', 's')}Tambah target</button>` : ''}</div>\n  ${otomatisKartu(G)}\n  ${G.targets.length ? daftarTarget(G) : `<div class=\"card\" style=\"text-align:center;padding:36px\"><div class=\"uic big\" style=\"margin:0 auto 12px\">${ic('sync')}</div><h3 style=\"margin:0 0 6px\">Belum ada sheet unit</h3><div class=\"muted\">Mulai dengan <b>Tambah target</b>: kirim script penerima ke pemilik sheet, lalu petakan kolomnya.</div></div>`}\n  <div class=\"card\"><h2>Riwayat sinkron <small>Cek saja &amp; Update · disimpan per bulan di file Log</small></h2>${G.log.length ? `<div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th>Waktu</th><th>Oleh</th><th>Jenis</th><th>Target · tab</th><th class=\"num\">Cocok</th><th class=\"num\">Ditulis</th><th class=\"num\">Alarm</th><th>Catatan</th></tr></thead><tbody>\n   ${G.log.map(x => { const t = G.targets.find(y => y.TargetID === x.TargetID); return `<tr><td class=\"tnum\">${esc(waktuPendek(x.Waktu))}</td><td>${esc(namaUser(x.Oleh))}</td><td><span class=\"pill ${x.Jenis === 'UPDATE' ? 'p-acc' : x.Jenis === 'BATAL' ? 'p-crit' : 'p-dim'}\">${esc(x.Jenis)}</span></td><td>${esc(t ? t.Nama : x.TargetID)} · ${esc(x.Tab)}</td><td class=\"num\">${esc(x.BarisCocok)}</td><td class=\"num\">${esc(x.SelDitulis)}</td><td class=\"num\">${esc(x.Alarm)}</td><td class=\"muted\" style=\"font-size:12px;max-width:340px\">${esc(x.Detail)}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class=\"muted\">Belum ada.</div>'}</div>`;\n}\n/* F4a.3 · daftar ringkas: satu baris per sheet unit; klik baris → detail & hasil di bawahnya (satu per satu) */\nfunction daftarTarget(G) {\n  const ts = G.targets, buka = S.gsBuka === '__tutup' ? '' : ts.some(t => t.TargetID === S.gsBuka) ? S.gsBuka : ts[0].TargetID, M = S.gsMassal, bolehJalan = can('sinkron.jalankan');\n  const alarmN = ts.filter(t => t.Aktif && t.StatusTerakhir && t.StatusTerakhir !== 'OK').length, upd = ts.map(t => t.TerakhirUpdate || '').sort().pop();\n  const sib = M && M.jalan;\n  return `<div class=\"card\" style=\"display:flex;flex-direction:column;gap:12px\">\n   <div class=\"row\"><b>${ts.length} sheet unit</b><span class=\"muted\" style=\"font-size:12.5px\">${alarmN ? `· ${alarmN} ada alarm ` : ''}· update terakhir ${esc(waktuPendek(upd))}</span><span class=\"sp\"></span>\n    ${bolehJalan && ts.length > 1 ? `<button class=\"btn sm\" id=\"gsCekSemua\" ${sib ? 'disabled' : ''}>${ic('eye', 's')}Cek semua</button><button class=\"btn sm pri\" id=\"gsUpdSemua\" ${sib ? 'disabled' : ''}>${ic('up2', 's')}Update semua</button>` : ''}</div>\n   ${M ? massalHtml(G, M) : ''}\n   <div class=\"tbl-wrap\"><table class=\"t tg\"><thead><tr><th style=\"width:22px\"></th><th>Sheet unit</th><th class=\"hp-x\">Tab</th><th>Kolom filter FF</th><th>Otomatis</th><th class=\"hp-x\">Update terakhir</th><th class=\"hp-x\">Hasil terakhir</th><th>Status</th><th style=\"text-align:right\">Aksi</th></tr></thead><tbody>\n   ${ts.map(t => { const o = t.TargetID === buka, sb = S.gsSibuk[t.TargetID], lama = t.VersiScript && Number(t.VersiScript) < S.gs.versiScript;\n     return `<tr class=\"grow ${o ? 'open' : ''}\" data-grow=\"${t.TargetID}\" style=\"${t.Aktif ? '' : 'opacity:.6'}\" aria-expanded=\"${o}\"><td>${o ? '▾' : '▸'}</td>\n      <td><b>${esc(t.Nama)}</b><div class=\"muted\" style=\"font-size:12px\">script penerima v${esc(t.VersiScript || '?')}${lama ? ' · <span style=\"color:var(--warn)\">perlu diperbarui</span>' : ''}${t.FilterJudul ? ' · filter ' + esc(t.FilterTeks) : ''}${t.Aktif ? '' : ' · nonaktif'}</div></td>\n      <td class=\"mono hp-x\" style=\"font-size:12px\">${esc(t.Tab || (t.ModeTab === 'FIXED' ? t.TabNama : '—'))}</td>\n      <td>${can('target.kelola') && t.DaftarJudul ? `<select class=\"inp\" data-gfilter=\"${t.TargetID}\" aria-label=\"Kolom filter FF ${esc(t.Nama)}\" style=\"padding:4px 8px;font-size:12.5px;width:auto;max-width:200px\">${opsiFilter(t)}</select>` : `<span style=\"font-size:12.5px\">${esc(t.FilterJudul || '— tanpa filter —')}</span>${can('target.kelola') && !t.DaftarJudul ? '<div class=\"muted\" style=\"font-size:11.5px\">Cek dulu untuk memilih</div>' : ''}`}${t.FilterJudul ? `<div class=\"muted\" style=\"font-size:11.5px\">isi \"${esc(t.FilterTeks || 'FF')}\"</div>` : ''}</td>\n      <td>${can('target.kelola') ? `<select class=\"inp\" data-gmode=\"${t.TargetID}\" aria-label=\"Sinkron otomatis ${esc(t.Nama)}\" style=\"padding:4px 8px;font-size:12.5px;width:auto\">${opsi(MODE_OTO, t.Otomatis || 'CEK')}</select>` : `<span class=\"pill p-dim\">${esc((MODE_OTO.find(m => m[0] === (t.Otomatis || 'CEK')) || [])[1])}</span>`}${(t.Otomatis || 'CEK') === 'CEK' && t.CekSampai ? `<div class=\"muted\" style=\"font-size:11.5px\">s.d. ${esc(waktuPendek(t.CekSampai))}, lalu diingatkan</div>` : ''}</td>\n      <td class=\"tnum hp-x\">${esc(waktuPendek(t.TerakhirUpdate))}${t.TerakhirOtomatis && t.TerakhirOtomatis >= (t.TerakhirCek || '') ? ' <span class=\"pill p-dim\">otomatis</span>' : ''}</td>\n      <td class=\"hp-x\" style=\"font-size:12.5px;max-width:280px\">${esc(t.PesanTerakhir || '—')}</td><td>${statusPillGs(t)}</td>\n      <td style=\"text-align:right;white-space:nowrap\"><button class=\"btn sm\" data-gcek=\"${t.TargetID}\" ${sb || sib ? 'disabled' : ''}>${sb === 'cek' ? '<span class=\"bspin\"></span>' : ic('eye', 's')}<span class=\"hp-x\">Cek</span></button>\n       <button class=\"btn sm pri\" data-gupd=\"${t.TargetID}\" ${sb || sib || !t.Aktif || t.TabBaru ? 'disabled' : ''} ${t.TabBaru ? 'title=\"Konfirmasi tab baru dulu\"' : ''}>${sb === 'update' ? '<span class=\"bspin\"></span>' : ic('up2', 's')}<span class=\"hp-x\">Update</span></button>\n       ${can('target.kelola') ? `<button class=\"iconbtn\" data-gmenu=\"${t.TargetID}\" aria-label=\"Aksi lain untuk ${esc(t.Nama)}\">${ic('more')}</button>` : ''}</td></tr>\n      ${o ? `<tr class=\"gdet\"><td></td><td colspan=\"8\">${kartuTarget(t)}</td></tr>` : ''}`; }).join('')}\n   </tbody></table></div></div>`;\n}\nfunction massalHtml(G, M) {\n  const ids = M.ids, sel = ids.filter(id => M.st[id] && M.st[id].st !== 'antre' && M.st[id].st !== 'jalan').length, nama = id => (G.targets.find(t => t.TargetID === id) || {}).Nama || id;\n  const P = { antre: ['p-dim', 'antre'], jalan: ['p-acc', 'berjalan…'], ok: ['p-ok', 'selesai'], gagal: ['p-crit', 'gagal'], ditahan: ['p-warn', 'ditahan'], lewat: ['p-dim', 'dilewati'], henti: ['p-dim', 'dihentikan'] };\n  return `<div class=\"sub\" style=\"gap:10px\"><div class=\"row\"><b>${M.jenis === 'update' ? 'Update semua' : 'Cek semua'} · ${sel} dari ${ids.length}</b>${M.jalan ? '' : `<span class=\"muted\" style=\"font-size:12.5px\">· selesai dalam ${dtk(M.selesai - M.mulai)}</span>`}<span class=\"sp\"></span>\n    ${M.jalan ? `<button class=\"btn sm\" id=\"gsHenti\" ${M.stop ? 'disabled' : ''}>${M.stop ? 'Berhenti setelah yang ini…' : 'Hentikan setelah yang ini'}</button>` : '<button class=\"btn sm ghost\" id=\"gsMassalTutup\">Tutup</button>'}</div>\n   <div class=\"agebar\" style=\"height:8px\"><i style=\"flex:${sel};background:var(--accent)\"></i><i style=\"flex:${ids.length - sel};background:transparent\"></i></div>\n   <div class=\"tbl-wrap\"><table class=\"t\" style=\"font-size:13px\"><tbody>${ids.map(id => { const x = M.st[id] || { st: 'antre' }, p = P[x.st] || P.antre, buka = M.lihat === id && x.sel && x.sel.length;\n     return `<tr ${x.sel && x.sel.length ? `class=\"click\" data-gmlihat=\"${id}\"` : ''}><td style=\"width:110px\"><span class=\"pill ${p[0]}\">${p[1]}</span></td><td>${esc(nama(id))}${x.sel && x.sel.length ? ` <span class=\"muted\">${buka ? '▾' : '▸'}</span>` : ''}</td>\n      <td class=\"muted\" style=\"font-size:12.5px\">${esc(x.ket || '')}${x.ms !== undefined ? ' · ' + dtk(x.ms) : ''}${x.sel && x.sel.length && !buka ? ' · <span style=\"color:var(--accent)\">klik untuk detail</span>' : ''}</td></tr>\n      ${buka ? `<tr><td></td><td colspan=\"2\">${daftarSelHtml(x.sel, 'gmsalin-' + id)}</td></tr>` : ''}`; }).join('')}</tbody></table></div>\n   <div class=\"muted\" style=\"font-size:12px\">Dikerjakan satu per satu. Sheet yang gagal atau ditahan tidak menghentikan sheet lain.</div></div>`;\n}\n/** Daftar sel yang ditulis: baris, kontrak, kolom, sebelum → ditulis; tombol Salin (teks untuk dikirim ke pemilik sheet). */\nfunction daftarSelHtml(sel, idSalin) {\n  return `<div class=\"tbl-wrap\"><table class=\"t\" style=\"font-size:12.5px\"><thead><tr><th class=\"num\">Baris</th><th>Kontrak</th><th>Kolom</th><th>Sebelum</th><th>Ditulis</th></tr></thead><tbody>\n   ${sel.map(x => `<tr><td class=\"num\">${esc(x.r)}</td><td><a href=\"#\" class=\"mono\" style=\"font-size:12px\" data-gk=\"${esc(x.kid)}\">${esc(x.no)}</a></td><td>${esc(labelField(x.field))}${x.huruf ? ` <span class=\"mono dim\">· ${esc(x.huruf)}</span>` : ''}</td><td class=\"mono diff-old\" style=\"font-size:11.5px\">${esc(x.now) || '(kosong)'}</td><td class=\"mono diff-new\" style=\"font-size:11.5px\">${esc(x.v) || '(kosong)'}</td></tr>`).join('')}</tbody></table></div>\n   <div class=\"row\" style=\"gap:8px\"><button class=\"btn sm\" data-gsalin=\"${esc(idSalin)}\">${ic('copy', 's')}Salin daftar</button><span class=\"muted\" style=\"font-size:12px\">Klik nomor kontrak untuk membuka detailnya.</span></div>`;\n}\nconst teksSel = sel => sel.map(x => `Baris ${x.r} · ${x.no} · ${labelField(x.field)}${x.huruf ? ' (' + x.huruf + ')' : ''}: \"${x.now || ''}\" → \"${x.v || ''}\"`).join('\\n');\nfunction riwayatTulisRingkas(t) {\n  const h = (S.gs.tulisHariIni || {})[t.TargetID];\n  return `<div class=\"row\" style=\"gap:8px;font-size:12.5px\"><span class=\"muted\">Riwayat tulis ke sheet ini:</span><b>${h ? `hari ini ${h.kali} kali · ${h.sel} sel` : 'hari ini belum ada'}</b><button class=\"btn sm\" data-griw=\"${t.TargetID}\">${ic('log', 's')}Lihat riwayat tulis</button></div>`;\n}\nfunction kartuTarget(t) {\n  const res = S.gsCek[t.TargetID], f = S.gsF[t.TargetID] || 'semua', bolehUbah = can('target.kelola');\n  return `<div style=\"display:flex;flex-direction:column;gap:14px;padding:4px 0 8px\">\n   <div class=\"row\" style=\"gap:10px\"><button class=\"btn sm ghost\" data-gtes=\"${t.TargetID}\" ${S.gsSibuk[t.TargetID] ? 'disabled' : ''}>${ic('link', 's')}Tes koneksi</button><span class=\"sp\"></span>${riwayatTulisRingkas(t)}</div>\n   <div class=\"grid g3\" style=\"gap:12px 24px\">\n    <dl class=\"kv\"><dt>Mode tab</dt><dd>${t.ModeTab === 'TERBARU' ? `Tab terbaru · pola <span class=\"mono\">${esc(t.TabNama)}</span>` : 'Tab tetap'}</dd><dt>Tab dipakai</dt><dd class=\"mono\">${esc(t.Tab || (t.ModeTab === 'FIXED' ? t.TabNama : '(ditentukan saat cek)'))}</dd><dt>File</dt><dd>${esc(t.NamaFile || '—')}</dd></dl>\n    <dl class=\"kv\"><dt>Cek terakhir</dt><dd class=\"tnum\">${esc(waktuPendek(t.TerakhirCek))}</dd><dt>Update terakhir</dt><dd class=\"tnum\">${esc(waktuPendek(t.TerakhirUpdate))}</dd><dt>Hasil terakhir</dt><dd>${esc(t.PesanTerakhir || '—')}</dd></dl>\n    <div><div class=\"muted\" style=\"font-size:12px;margin-bottom:6px\">Kolom</div><div style=\"display:flex;flex-direction:column;gap:5px;font-size:12.5px\">\n     ${t.FilterJudul ? `<div><span class=\"pill p-info\" style=\"font-size:10.5px\">FILTER</span> hanya baris yang <b>${esc(t.FilterJudul)}</b> berisi \"<b>${esc(t.FilterTeks)}</b>\"${res && res.hurufFilter ? ` <span class=\"mono dim\">· ${res.hurufFilter}</span>` : ''}</div>` : ''}\n     ${t.kolom.filter(k => KD.bool(k.Terjemah)).map(k => `<div><span class=\"pill p-vio\" style=\"font-size:10.5px\">TERJEMAH</span> ${esc(labelField(k.Field))}: ${(t.nilai || []).filter(x => x.Field === k.Field && x.NilaiSheet).length} nilai</div>`).join('')}\n     ${t.kolom.map(k => `<div${k.Arah === 'BACA' ? ' class=\"muted\"' : ''}><span class=\"pill ${k.Arah === 'TULIS' ? 'p-acc' : k.Arah === 'KUNCI' ? 'p-warn' : 'p-dim'}\" style=\"font-size:10.5px\">${k.Arah}</span> ${esc(labelField(k.Field))} ${k.Arah === 'BACA' ? '←' : k.Arah === 'TULIS' ? '→' : '·'} <b>${esc(k.JudulHeader)}</b>${res && res.huruf && res.huruf[k.Field] ? ` <span class=\"mono dim\">· ${res.huruf[k.Field]}</span>` : k.KolomTerakhir ? ` <span class=\"mono dim\">· ${esc(k.KolomTerakhir)}</span>` : ''}</div>`).join('')}</div></div></div>\n   ${t.TabBaru ? `<div class=\"note warn\">${ic('warn', 's')}<span class=\"tx\" style=\"flex:1\"><b>TAB_BERGANTI</b> · Tab baru <b class=\"mono\">${esc(t.TabBaru)}</b> terdeteksi (sekarang <span class=\"mono\">${esc(t.Tab)}</span>). Update ditahan sampai dikonfirmasi. Saat dipakai, nilai yang sudah ada di tab baru dianggap titik awal.</span>${bolehUbah ? `<button class=\"btn sm pri\" data-gtab=\"${t.TargetID}\">Pakai tab baru</button>` : ''}</div>` : ''}\n   ${res ? hasilCekHtml(t, res, f) : ''}\n  </div>`;\n}\nfunction hasilCekHtml(t, res, f) {\n  const tulis = res.tulis || [], n = res.n || {};\n  const rowsF = res.rows.filter(r => f === 'semua' || (f === 'tulis' ? r.st === 'TULIS' : f === 'alarm' ? ['LUAR', 'FORMULA', 'MULTI', 'TANPA_ATURAN', 'TANPA_TERJEMAH'].includes(r.st) : f === 'baru' ? r.st === 'BARU' : f === 'abai' ? r.st === 'ABAI' : ['SAMA', 'SELESAI', 'TIDAK_ADA', 'ARSIP', 'DIARSIPKAN', 'BUKAN'].includes(r.st)));\n  const besar = ['KOLOM_BERUBAH', 'TAB_BERGANTI'];\n  return `<div style=\"display:flex;flex-direction:column;gap:10px;animation:rise .45s var(--ease) both\">\n   <div class=\"row\"><b>${res.ditulis !== undefined ? 'Hasil Update' : 'Hasil Cek saja'}</b><span class=\"muted\">· tab ${esc(res.tab || '—')}${res.hdrRow ? ' · judul di baris ' + res.hdrRow : ''}${res.ditulis !== undefined ? ' · <b>' + res.ditulis + ' sel ditulis</b>' : ' · tidak ada yang ditulis'}${res.titikAwal && res.ditulis === undefined ? ' · tab pertama kali dipakai: nilai yang ada jadi titik awal' : ''}${res.filter && n.diluarFilter ? ` · <b>${n.diluarFilter} baris bukan milik FF dilewati</b>` : ''}${res.info && res.info.panggilan ? ` · ${res.info.panggilan} panggilan ke sheet` : ''}</span><span class=\"sp\"></span><button class=\"btn sm ghost\" data-gtutup=\"${t.TargetID}\">Tutup</button></div>\n   ${res.waktu ? `<div class=\"muted\" style=\"font-size:12px\">${waktuHtml(res.waktu)}</div>` : ''}\n   ${res.antrianBersih ? `<div class=\"note\">${ic('check', 's')}<span class=\"tx\">${res.antrianBersih} nomor di Antrian ternyata milik unit lain (bukan FF) dan ditutup otomatis (status BUKAN_FF).</span></div>` : ''}\n   ${res.baru ? `<div class=\"note info\">${ic('inbox', 's')}<span class=\"tx\" style=\"flex:1\"><b>${res.baru} nomor kontrak baru</b> (baris milik FF yang belum ada di SKM)${res.pratinjau || t.TargetID === 'WZ' ? ' · pratinjau, masuk Antrian setelah target disimpan' : res.antrianBaru ? ` · ${res.antrianBaru} baru masuk Antrian` : ' · sudah ada di Antrian'}.</span>${t.TargetID !== 'WZ' ? '<button class=\"btn sm ton\" data-go2=\"antrian\">Buka Antrian</button>' : ''}</div>` : ''}\n   ${res.batalTulis ? `<div class=\"note crit\">${ic('warn', 's')}<span class=\"tx\"><b>${esc(res.batalTulis.kode)}</b> · ${esc(res.batalTulis.pesan)}</span></div>` : ''}\n   ${res.batal ? '' : `<div class=\"utiles\">${[['semua', n.baris || 0, 'Baris dibaca', ''], ['tulis', res.ditulis !== undefined ? res.ditulis : n.tulis || 0, res.ditulis !== undefined ? 'Sel ditulis' : 'Sel akan ditulis', 'ok'], ['sama', (n.sama || 0) + (n.selesai || 0) + (n.arsip || 0) + (n.barisTidakAda || 0), 'Sudah sama / selesai / tidak tersedia', 'dim'], ['alarm', (n.luar || 0) + (n.formula || 0) + (n.multi || 0) + (n.terjemah || 0), 'Tidak ditulis (alarm)', 'warn'], ['abai', n.abai || 0, 'Sudah diabaikan di Antrian', 'dim'], ['baru', n.baru || 0, 'Nomor baru → Antrian', 'crit']].map(([k, v, l, c]) => `<button class=\"utile ${c} ${f === k ? 'on' : ''}\" data-gf=\"${t.TargetID}|${k}\"><b class=\"tnum\">${v}</b><span>${l}</span></button>`).join('')}</div>`}\n   ${res.alarm.filter(a => besar.includes(a.j)).map(a => `<div class=\"note crit\">${ic('warn', 's')}<span class=\"tx\"><b>${esc(a.j)}</b> · ${esc(a.txt)}</span></div>`).join('')}\n   ${(res.warn || []).length ? `<div class=\"note warn\">${ic('warn', 's')}<span class=\"tx\">Kolom BACA tidak ditemukan: ${res.warn.map(esc).join('; ')}. Tidak mengganggu penulisan.</span></div>` : ''}\n   ${!res.batal && f === 'tulis' && res.ditulisSel ? (res.ditulisSel.length ? daftarSelHtml(res.ditulisSel, 'gsalin-' + t.TargetID) : '<div class=\"muted\" style=\"font-size:13px\">Tidak ada sel yang ditulis.</div>') : res.batal ? '' : `<div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th class=\"num\">Baris</th><th style=\"min-width:220px\">Kontrak</th>${tulis.map(fl => `<th style=\"min-width:160px\">${esc(labelField(fl))}${res.huruf[fl] ? ` <span class=\"mono dim\" style=\"font-weight:500\">· ${res.huruf[fl]}</span>` : ''}</th>`).join('')}<th style=\"min-width:150px\">Hasil</th></tr></thead><tbody>\n    ${rowsF.slice(0, 300).map(r => { const k = r.kid && kontrak(r.kid); return `<tr><td class=\"num\">${r.r}</td><td><span class=\"no\" style=\"overflow-wrap:anywhere\">${esc(r.raw)}</span>${r.kid ? `<span class=\"sub\"><a href=\"#\" data-gk=\"${esc(r.kid)}\">${esc(r.kid)}</a>${k ? ' · ' + esc(custName(k.k)) : ''}</span>` : ''}</td>\n     ${r.sel.length ? r.sel.map(c => `<td class=\"mono\" style=\"font-size:11.5px\">${c.act === 'TULIS' ? `<span class=\"diff-old\">${esc(c.now) || '(kosong)'}</span><br>→ <span class=\"diff-new\">${esc(c.next) || '(kosong)'}</span>${c.asli ? `<div class=\"muted\" style=\"font-family:var(--font);font-size:11px\">dari SKM: ${esc(c.asli)}</div>` : ''}${c.why ? `<div class=\"muted\" style=\"font-family:var(--font);font-size:11px\">${esc(c.why)}</div>` : ''}`\n       : c.act === 'LUAR' ? `<span style=\"color:var(--warn)\">${esc(c.now)}</span><div class=\"muted\" style=\"font-family:var(--font);font-size:11px\">SKM: ${esc(c.next)}</div>` : c.act === 'FORMULA' ? `<span style=\"color:var(--crit)\">${esc(c.now) || '(rumus)'}</span><div class=\"muted\" style=\"font-family:var(--font);font-size:11px\">rumus · tidak ditimpa</div>` : esc(c.now) || '<span class=\"dim\">(kosong)</span>'}</td>`).join('')\n       : `<td colspan=\"${tulis.length}\" class=\"muted\" style=\"font-size:12px\">${r.st === 'BARU' ? 'Masuk Antrian: daftarkan di SKM, atau aliaskan bila beda penulisan.' : r.st === 'ABAI' ? 'Nomor ini pernah diabaikan di Antrian (lihat Antrian › Sudah diproses). Tidak dihitung sebagai nomor baru.' : r.st === 'VERIF' ? 'Kontrak masih perlu verifikasi PIC; dikirim setelah diverifikasi.' : r.st === 'MULTI' ? 'Sel kunci berisi dua nomor; tidak ditulis.' : r.st === 'BUKAN' ? 'Bukan nomor kontrak; dilewati.' : 'Tidak ditulis.'}</td>`}\n     <td><span class=\"pill ${(ACT_GS[r.st] || ['p-dim'])[0]}\" style=\"white-space:normal\">${(ACT_GS[r.st] || [0, r.st])[1]}</span></td></tr>`; }).join('') || `<tr><td colspan=\"${tulis.length + 3}\" class=\"muted\" style=\"text-align:center;padding:20px\">Tidak ada baris di kategori ini.</td></tr>`}\n    </tbody></table></div>${rowsF.length > 300 ? `<div class=\"muted\" style=\"font-size:12px\">Menampilkan 300 dari ${rowsF.length} baris.</div>` : ''}`}\n   ${res.alarm.filter(a => !besar.includes(a.j)).slice(0, 30).map(a => `<div class=\"note ${a.j === 'DIUBAH_LUAR' || a.j === 'PINDAH_UIC' ? 'warn' : 'crit'}\">${ic('warn', 's')}<span class=\"tx\"><b>${esc(a.j)}</b>${a.r ? ' · baris ' + a.r : ''} · ${esc(a.txt)}</span></div>`).join('')}\n  </div>`;\n}\nfunction renderGs() { const c = document.getElementById('content'); if (!c || S.page !== 'gsheet') return; const sc = window.scrollY; c.innerHTML = viewGsheet(); bindGsheet(); window.scrollTo(0, sc); }\nfunction bindGsheet() {\n  const $$g = s => document.querySelectorAll('#content ' + s), cariT = id => S.gs.targets.find(t => t.TargetID === id);\n  const jalan = async (id, jenis, fn) => { S.gsSibuk[id] = jenis; renderGs(); try { await fn(); } catch (e) { modalGagal(e); } finally { delete S.gsSibuk[id]; try { await muatGs(); } catch (e) { /* biarkan */ } renderGs(); muatUlangRefDiam(); } };\n  if (document.getElementById('gsAdd')) document.getElementById('gsAdd').onclick = () => bukaWizard(null);\n  bindOtomatis();\n  $$g('[data-gtes]').forEach(b => b.onclick = () => jalan(b.dataset.gtes, 'tes', async () => { const i = await call('target.tes', { id: b.dataset.gtes });\n    modal('Tes koneksi berhasil', `<dl class=\"kv\"><dt>File</dt><dd>${esc(i.nama)}</dd><dt>Script penerima</dt><dd>v${i.versi}${i.versi < i.versiTerbaru ? ` <span class=\"pill p-warn\">versi terbaru v${i.versiTerbaru}</span>` : ' · terbaru'}</dd><dt>Pencatat edit</dt><dd>${i.pencatat ? 'terpasang' : '<span style=\"color:var(--warn)\">belum dipasang (minta pemilik menjalankan fungsi skmPasang)</span>'}</dd><dt>Tab</dt><dd>${i.tabs.map(x => esc(x.nama)).join(', ')}</dd></dl>`, [{ l: 'Tutup', pri: true }]); }));\n  const bukaBaris = id => { S.gsBuka = id; store.set('skm-gs-buka', id); };\n  $$g('[data-gcek]').forEach(b => b.onclick = () => { bukaBaris(b.dataset.gcek); jalan(b.dataset.gcek, 'cek', async () => { S.gsCek[b.dataset.gcek] = await call('target.cek', { id: b.dataset.gcek }); S.gsF[b.dataset.gcek] = 'semua'; toast('Cek saja selesai. Tidak ada yang ditulis.'); }); });\n  $$g('[data-gupd]').forEach(b => b.onclick = () => { const t = cariT(b.dataset.gupd), res = S.gsCek[t.TargetID];\n    modal('Update ke GSheet?', `<div>SKM memeriksa ulang <b>${esc(t.Nama)}</b>, lalu menulis kolom milik FF dalam satu kali kirim${res && res.n && res.ditulis === undefined ? ` (Cek saja terakhir: <b>${res.n.tulis} sel</b>)` : ''}.</div><div class=\"muted\" style=\"font-size:12.5px\">Script penerima mengunci sheet, membaca ulang judul kolom dan kolom nomor kontrak, lalu menulis. Bila judul berubah atau urutan baris bergeser, seluruh tab dibatalkan dan tidak ada yang ditulis. Sel berisi rumus, sel yang diubah di luar SKM, dan kontrak CLOSE yang sudah tertulis dilewati.</div>`,\n      [{ l: 'Batal' }, { l: 'Update ke GSheet', pri: true, fn: () => { bukaBaris(t.TargetID); jalan(t.TargetID, 'update', async () => { const r = await call('target.update', { id: t.TargetID }); S.gsCek[t.TargetID] = r; S.gsF[t.TargetID] = 'tulis';\n        toast(r.ditahan ? 'Update ditahan: ' + (r.alarm[0] ? r.alarm[0].j : 'alarm') + '. Tidak ada yang ditulis.' : r.batalTulis ? 'Update dibatalkan: ' + r.batalTulis.kode + '. Tidak ada yang ditulis.' : r.ditulis + ' sel ditulis ke ' + t.Nama + '.', !!(r.ditahan || r.batalTulis)); }); } }]); });\n  $$g('[data-gtab]').forEach(b => b.onclick = () => { const t = cariT(b.dataset.gtab); modal('Pakai tab baru?', `<div>Mulai sekarang <b>${esc(t.Nama)}</b> memakai tab <b class=\"mono\">${esc(t.TabBaru)}</b>. Nilai yang sudah ada di tab itu dianggap titik awal (tidak dianggap \"diubah di luar SKM\").</div>`,\n    [{ l: 'Batal' }, { l: 'Pakai tab baru', pri: true, fn: () => { jalan(t.TargetID, 'tab', async () => { await call('target.tabBaru', { id: t.TargetID }); delete S.gsCek[t.TargetID]; toast('Tab ' + t.TabBaru + ' dipakai. Jalankan Cek saja lalu Update.'); }); } }]); });\n  $$g('[data-gf]').forEach(b => b.onclick = () => { const [id, k] = b.dataset.gf.split('|'); S.gsF[id] = k; renderGs(); });\n  // F4a.3 · buka/tutup baris (satu per satu), Cek/Update semua, detail sel, riwayat tulis\n  $$g('tr[data-grow]').forEach(tr => tr.onclick = e => { if (e.target.closest('button,a,input,select,label')) return; const id = tr.dataset.grow; S.gsBuka = document.querySelector('#content tr.grow.open[data-grow=\"' + id + '\"]') ? '__tutup' : id; store.set('skm-gs-buka', S.gsBuka); renderGs(); });\n  if (document.getElementById('gsCekSemua')) document.getElementById('gsCekSemua').onclick = () => jalankanSemua('cek');\n  if (document.getElementById('gsUpdSemua')) document.getElementById('gsUpdSemua').onclick = () => modal('Update semua sheet unit?', `<div>SKM menjalankan <b>Update ke GSheet</b> untuk ${S.gs.targets.filter(t => t.Aktif).length} sheet aktif, satu per satu. Sheet dengan tab baru yang belum dikonfirmasi dilewati; sheet yang judul kolomnya berubah ditahan tanpa menulis.</div>`,\n    [{ l: 'Batal' }, { l: 'Update semua', pri: true, fn: () => { jalankanSemua('update'); } }]);\n  if (document.getElementById('gsHenti')) document.getElementById('gsHenti').onclick = () => { if (S.gsMassal) { S.gsMassal.stop = true; renderGs(); } };\n  if (document.getElementById('gsMassalTutup')) document.getElementById('gsMassalTutup').onclick = () => { S.gsMassal = null; renderGs(); };\n  $$g('[data-gmlihat]').forEach(tr => tr.onclick = e => { if (e.target.closest('a,button')) return; S.gsMassal.lihat = S.gsMassal.lihat === tr.dataset.gmlihat ? '' : tr.dataset.gmlihat; renderGs(); });\n  $$g('[data-gsalin]').forEach(b => b.onclick = () => { const k = b.dataset.gsalin, id = k.replace(/^gm?salin-/, ''), sel = k.indexOf('gmsalin-') === 0 ? S.gsMassal.st[id].sel : (S.gsCek[id] || {}).ditulisSel || []; copyText(teksSel(sel), sel.length + ' baris disalin.'); });\n  $$g('[data-griw]').forEach(b => b.onclick = () => bukaRiwayatTulis(cariT(b.dataset.griw)));\n  $$g('[data-gtutup]').forEach(b => b.onclick = () => { delete S.gsCek[b.dataset.gtutup]; renderGs(); });\n  $$g('[data-gk]').forEach(a => a.onclick = e => { e.preventDefault(); if (kontrak(a.dataset.gk)) openDrawer(a.dataset.gk); else bukaLama(a.dataset.gk); });\n  $$g('[data-gmenu]').forEach(b => b.onclick = e => { e.stopPropagation(); closeMenu(); const t = cariT(b.dataset.gmenu), r = b.getBoundingClientRect(), m = document.createElement('div'); m.className = 'menu';\n    m.style.cssText = `position:fixed;top:${r.bottom + 6}px;right:${Math.max(8, innerWidth - r.right)}px;z-index:60`;\n    m.innerHTML = `<button data-m=\"ubah\">${ic('edit', 's')}Ubah pemetaan & koneksi</button><button data-m=\"kode\">${ic('key', 's')}Tampilkan kode rahasia</button><button data-m=\"aktif\">${ic(t.Aktif ? 'x' : 'check', 's')}${t.Aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>`;\n    document.body.appendChild(m);\n    m.onclick = async ev => { const x = ev.target.closest('[data-m]'); if (!x) return; closeMenu();\n      if (x.dataset.m === 'ubah') bukaWizard(t);\n      if (x.dataset.m === 'kode') { try { const k = await call('target.rahasia', { id: t.TargetID }); modal('Kode rahasia · ' + esc(t.Nama), `<div class=\"code\" id=\"kodeR\" style=\"white-space:normal;max-height:none;font-size:14px\">${esc(k.rahasia)}</div><div class=\"muted\" style=\"font-size:12px\">Hanya untuk pemilik sheet (diisi di baris SECRET script penerima). Melihat kode ini tercatat di Log.</div>`, [{ l: 'Salin', fn: () => { copyText(k.rahasia, 'Kode rahasia disalin.', document.getElementById('kodeR')); return false; } }, { l: 'Tutup', pri: true }]); } catch (e2) { modalGagal(e2); } }\n      if (x.dataset.m === 'aktif') jalan(t.TargetID, 'aktif', async () => { await call('target.aktif', { id: t.TargetID, aktif: !t.Aktif }); toast(t.Aktif ? 'Target dinonaktifkan.' : 'Target diaktifkan.'); });\n    }; });\n}\n/** Cek semua / Update semua: satu sheet per panggilan (aman untuk batas waktu Google), progres & durasi per sheet. */\nasync function jalankanSemua(jenis) {\n  const ts = S.gs.targets.filter(t => t.Aktif), M = S.gsMassal = { jenis, ids: ts.map(t => t.TargetID), st: {}, jalan: true, stop: false, mulai: Date.now(), lihat: '' };\n  ts.forEach(t => { M.st[t.TargetID] = { st: 'antre' }; });\n  renderGs();\n  for (const t of ts) {\n    if (S.gsMassal !== M) return;\n    const x = M.st[t.TargetID];\n    if (M.stop) { x.st = 'henti'; continue; }\n    if (jenis === 'update' && t.TabBaru) { x.st = 'lewat'; x.ket = 'tab baru belum dikonfirmasi'; continue; }\n    x.st = 'jalan'; S.gsSibuk[t.TargetID] = jenis; renderGs();\n    const t0 = Date.now();\n    try {\n      const r = await call(jenis === 'update' ? 'target.update' : 'target.cek', { id: t.TargetID });\n      S.gsCek[t.TargetID] = r; S.gsF[t.TargetID] = jenis === 'update' ? 'tulis' : 'semua';\n      if (r.ditahan || r.batal) { x.st = 'ditahan'; x.ket = 'ditahan: ' + ((r.alarm[0] || {}).j || 'alarm') + ' · tidak ada yang ditulis'; }\n      else if (r.batalTulis) { x.st = 'gagal'; x.ket = r.batalTulis.kode + ' · tidak ada yang ditulis'; }\n      else { x.st = 'ok'; x.ket = jenis === 'update' ? r.ditulis + ' sel ditulis' : (r.n ? r.n.tulis + ' sel akan ditulis · ' + r.alarm.length + ' alarm' : ''); x.sel = r.ditulisSel || null; }\n    } catch (e) { x.st = 'gagal'; x.ket = e.pesan || e.message || String(e); }\n    x.ms = Date.now() - t0; delete S.gsSibuk[t.TargetID]; renderGs();\n  }\n  M.jalan = false; M.selesai = Date.now(); renderGs();\n  try { await muatGs(); } catch (e) { /* biarkan */ }\n  renderGs(); muatUlangRefDiam();\n  const ok = M.ids.filter(id => M.st[id].st === 'ok').length;\n  toast((jenis === 'update' ? 'Update semua' : 'Cek semua') + ' selesai: ' + ok + ' dari ' + M.ids.length + ' sheet · ' + dtk(M.selesai - M.mulai) + '.', ok < M.ids.length);\n}\n/** Riwayat tulis satu sheet unit (bulan ini + bulan lalu) dengan saringan tanggal & kontrak. */\nasync function bukaRiwayatTulis(t) {\n  let R; try { R = await call('target.riwayatTulis', { id: t.TargetID }); } catch (e) { modalGagal(e); return; }\n  const tgl = [...new Set(R.rows.map(x => String(x.Waktu).slice(0, 10)))];\n  const isi = (q, d) => { const xs = R.rows.filter(x => (!d || String(x.Waktu).slice(0, 10) === d) && (!q || (x.NoKontrak + ' ' + x.KontrakID).toLowerCase().indexOf(q.toLowerCase()) >= 0));\n    return `<div class=\"muted\" style=\"font-size:12px\">${xs.length} sel${R.total > R.rows.length ? ` · ditampilkan ${R.rows.length} terbaru dari ${R.total}` : ''}</div><div class=\"tbl-wrap\" style=\"max-height:52vh\"><table class=\"t\" style=\"font-size:12px\"><thead><tr><th>Waktu</th><th>Oleh</th><th class=\"num\">Baris</th><th>Kontrak</th><th>Kolom</th><th>Sebelum → ditulis</th></tr></thead><tbody>\n     ${xs.slice(0, 400).map(x => `<tr><td class=\"tnum\">${esc(waktuPendek(x.Waktu))}</td><td>${esc(namaUser(x.Oleh))}</td><td class=\"num\">${esc(x.Baris)}</td><td class=\"mono\" style=\"font-size:11.5px\">${esc(x.NoKontrak)}</td><td>${esc(labelField(x.Field))}</td><td class=\"mono\" style=\"font-size:11.5px\"><span class=\"diff-old\">${esc(x.NilaiLama) || '(kosong)'}</span> → <span class=\"diff-new\">${esc(x.NilaiBaru) || '(kosong)'}</span></td></tr>`).join('') || '<tr><td colspan=\"6\" class=\"muted\">Belum ada sel yang ditulis.</td></tr>'}</tbody></table></div>`; };\n  modal('Riwayat tulis · ' + esc(t.Nama), `<div class=\"row\" style=\"gap:8px\"><input class=\"inp\" id=\"rwQ\" data-bebas placeholder=\"Cari nomor kontrak\" style=\"flex:1 1 200px\"><select class=\"inp\" id=\"rwD\" data-bebas style=\"width:auto\">${opsi(tgl.map(d => [d, d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4)]), '', 'Semua tanggal')}</select></div><div id=\"rwIsi\">${isi('', '')}</div>\n    <div class=\"muted\" style=\"font-size:12px\">Sumber: log Push (bulan ini dan bulan lalu). Setiap sel yang ditulis SKM tercatat di sini.</div>`, [{ l: 'Salin', fn: d => { const q = d.querySelector('#rwQ').value, dd = d.querySelector('#rwD').value;\n      const xs = R.rows.filter(x => (!dd || String(x.Waktu).slice(0, 10) === dd) && (!q || (x.NoKontrak + ' ' + x.KontrakID).toLowerCase().indexOf(q.toLowerCase()) >= 0));\n      copyText(xs.map(x => `${x.Waktu} · baris ${x.Baris} · ${x.NoKontrak} · ${labelField(x.Field)}: \"${x.NilaiLama}\" → \"${x.NilaiBaru}\"`).join('\\n'), xs.length + ' baris disalin.'); return false; } }, { l: 'Tutup', pri: true }]);\n  setTimeout(() => { const q = document.getElementById('rwQ'), dd = document.getElementById('rwD'), seg = () => { document.getElementById('rwIsi').innerHTML = isi(q.value, dd.value); }; if (q) { q.oninput = seg; dd.onchange = seg; } }, 50);\n}\nfunction muatUlangRefDiam() { call('data.ref').then(x => { terimaRef(x.ref, x.cfg, x.users, x.targets, x.antrianBaru); perbaruiBadge(); }).catch(() => {}); }\n\n/* ---------------- wizard tambah / ubah target ---------------- */\nconst FMT_TGL = ['dd/MM/yyyy', 'dd-MMM-yyyy', 'yyyy-MM-dd'];\nfunction bukaWizard(t) {\n  S.wz = { step: 1, edit: t ? t.TargetID : '', version: t ? t.Version : '', rahasia: '', script: null, tes: null, header: null, hdrRow: Number(t && t.BarisHeader) || 0, cek: null, sibuk: '', jalankanUpdate: !t,\n    t: t ? { Nama: t.Nama, WebAppUrl: t.WebAppUrl, ModeTab: t.ModeTab, TabNama: t.TabNama, CaraTerbaru: t.CaraTerbaru || 'TANGGAL_DI_NAMA', FormatTanggal: t.FormatTanggal || 'dd/MM/yyyy', AliasHeaderKunci: t.AliasHeaderKunci || '' }\n      : { Nama: '', WebAppUrl: '', ModeTab: 'FIXED', TabNama: '', CaraTerbaru: 'TANGGAL_DI_NAMA', FormatTanggal: 'dd/MM/yyyy', AliasHeaderKunci: '' },\n    map: {}, info: [], terjemah: {}, nilai: {}, pilihan: {} };\n  S.wz.t.FilterJudul = t ? t.FilterJudul || '' : ''; S.wz.t.FilterTeks = t ? t.FilterTeks || 'FF' : 'FF';\n  if (t) t.kolom.forEach(k => { if (k.Field.indexOf('INFO:') === 0) S.wz.info.push([k.Field.slice(5), k.JudulHeader]); else S.wz.map[k.Field] = k.JudulHeader; if (KD.bool(k.Terjemah)) S.wz.terjemah[k.Field] = true; });\n  if (t) (t.nilai || []).forEach(x => { (S.wz.nilai[x.Field] = S.wz.nilai[x.Field] || {})[x.NilaiSKM] = x.NilaiSheet; });\n  go('wizard');\n}\nconst wzKoneksi = () => S.wz.edit && !S.wz.rahasia && !S.wz.t.WebAppUrlBaru ? { id: S.wz.edit } : { url: S.wz.t.WebAppUrl, rahasia: S.wz.rahasia, id: S.wz.edit || undefined };\nfunction wzTab() { const W = S.wz; if (!W.tes) return ''; const tabs = W.tes.tabs.map(x => x.nama); return W.t.ModeTab === 'FIXED' ? (tabs.indexOf(W.t.TabNama) >= 0 ? W.t.TabNama : '') : SKD.pilihTab(tabs, W.t); }\n/** F4a.2: field lama (tahap, tanggal, PIC, dok tagih, parsial, populasi, segment, jumlah lokasi, kendala umum/detil) tidak ditawarkan lagi. */\nfunction wzFields() { return SKD.FIELD.filter(f => !f[4]).map(f => [f[0], f[1], f[2]]); }\nfunction wzKolom() {\n  const W = S.wz, hdr = W.header && W.hdrRow ? W.header[W.hdrRow - 1] || [] : [], letter = j => { const i = hdr.findIndex(h => SKD.normHeader(h) === SKD.normHeader(j)); return i >= 0 ? SKD.huruf(i + 1) : ''; };\n  const k = wzFields().filter(f => W.map[f[0]]).map(f => ({ Field: f[0], Arah: f[1], JudulHeader: W.map[f[0]], AliasHeader: f[0] === 'KUNCI' ? W.t.AliasHeaderKunci : '', KolomTerakhir: letter(W.map[f[0]]), Terjemah: f[1] === 'TULIS' && W.terjemah[f[0]] ? 'TRUE' : '' }));\n  return k.concat(W.info.filter(x => x[0] && x[1]).map(x => ({ Field: 'INFO:' + x[0], Arah: 'BACA', JudulHeader: x[1], AliasHeader: '', KolomTerakhir: letter(x[1]) })));\n}\nfunction viewWizard() {\n  const W = S.wz; if (!W) return '<div class=\"muted\">Tidak ada wizard yang terbuka.</div>';\n  const L = ['Sheet & koneksi', 'Tab', 'Petakan kolom', 'Cek saja', 'Simpan'], st = W.step, sib = !!W.sibuk;\n  let body = '', bisaLanjut = true;\n  if (st === 1) {\n    bisaLanjut = !!W.tes;\n    body = `<label class=\"of\"><span>Nama target</span><input class=\"inp\" id=\"wNama\" value=\"${esc(W.t.Nama)}\" placeholder=\"mis. Billcom Telkomsat 2026\" maxlength=\"80\"></label>\n    <div class=\"card\" style=\"background:var(--surface2);box-shadow:none;display:flex;flex-direction:column;gap:16px\">\n     <div><b>Kirim ke pemilik sheet (sekali saja)</b><ol class=\"muted\" style=\"font-size:12.5px;margin:6px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:3px\">\n      <li>Tempel script dari tombol <b>Salin script penerima</b> di salah satu tempat: <b>project baru</b> di script.google.com (isi <span class=\"mono\">SKM_SHEET_ID</span> dengan ID sheet), atau di sheet itu lewat <b>Extensions › Apps Script › + › Script</b> sebagai <b>file baru</b>. Bila sudah ada script lain, <b>jangan dihapus</b>: script penerima tidak punya doGet dan semua namanya berawalan skm, jadi tidak bentrok.</li>\n      <li>Ganti <span class=\"mono\">ISI-KODE-RAHASIA</span> dengan kode rahasia di bawah. Simpan.</li>\n      <li>Pilih fungsi <span class=\"mono\">skmPasang</span> → <b>Run</b> → izinkan akses (memasang pencatat edit manual).</li>\n      <li><b>Deploy › New deployment › Web app</b> · Execute as: <b>Me</b> · Who has access: <b>Anyone / Siapa saja</b> (bukan \"…yang memiliki Akun Google\") → kirim URL berakhiran <span class=\"mono\">/exec</span> ke FF. Deployment lama (bila ada) tidak perlu diubah.</li></ol></div>\n     <div class=\"row\"><button class=\"btn ton sm\" id=\"wScript\" ${sib ? 'disabled' : ''}>${ic('copy', 's')}Salin script penerima</button><span class=\"muted\" style=\"font-size:12px\">${W.script ? 'Script versi ' + W.script.versi + ' · ' + W.script.kode.split('\\n').length + ' baris' : ''}</span></div>\n     <div class=\"row\" style=\"align-items:flex-end\"><label class=\"of\" style=\"flex:1 1 260px\"><span>Kode rahasia</span><input class=\"inp mono\" id=\"wRahasia\" value=\"${esc(W.rahasia)}\" placeholder=\"${W.edit ? '(tidak diubah — kosongkan untuk tetap memakai kode lama)' : 'klik Buat kode acak'}\" autocomplete=\"off\"></label>\n      <button class=\"btn sm\" id=\"wGen\" ${sib ? 'disabled' : ''}>Buat kode acak</button>${W.rahasia ? `<button class=\"btn sm ghost\" id=\"wCopyKode\">${ic('copy', 's')}Salin kode</button>` : ''}</div>\n     <label class=\"of\"><span>Web App URL dari pemilik sheet</span><input class=\"inp mono\" id=\"wUrl\" value=\"${esc(W.t.WebAppUrl)}\" placeholder=\"https://script.google.com/macros/s/…/exec\" style=\"font-size:12.5px\"></label>\n     <div class=\"row\"><button class=\"btn pri sm\" id=\"wTes\" ${sib ? 'disabled' : ''}>${W.sibuk === 'tes' ? '<span class=\"bspin\"></span>Menghubungi…' : ic('link', 's') + 'Tes koneksi'}</button>${W.tes ? '' : '<span class=\"muted\" style=\"font-size:12px\">Wajib berhasil sebelum lanjut.</span>'}</div>\n     ${W.tes ? `<div class=\"note ok\">${ic('check', 's')}<span class=\"tx\">Terhubung ke <b>${esc(W.tes.nama)}</b> · ${W.tes.tabs.length} tab · script v${W.tes.versi}${W.tes.versi < W.tes.versiTerbaru ? ' (versi terbaru v' + W.tes.versiTerbaru + ')' : ''} · pencatat edit ${W.tes.pencatat ? '<b>terpasang</b>' : '<b style=\"color:var(--warn)\">belum dipasang</b>'}.${W.tes.waktu ? ' <span class=\"muted\">' + waktuHtml(W.tes.waktu) + '</span>' : ''}</span></div>` : ''}\n    </div>`;\n  }\n  if (st === 2) {\n    const tabs = W.tes.tabs.map(x => x.nama), cocok = W.t.ModeTab === 'TERBARU' && W.t.TabNama ? SKD.tabCocok(tabs, W.t.TabNama) : [], dipakai = wzTab();\n    bisaLanjut = !!dipakai;\n    body = `<div class=\"choice\"><label class=\"${W.t.ModeTab === 'FIXED' ? 'on' : ''}\"><input type=\"radio\" name=\"wm\" value=\"FIXED\" ${W.t.ModeTab === 'FIXED' ? 'checked' : ''}><span><b>Tab tetap</b><span class=\"muted\" style=\"font-size:12.5px\">Data selalu di tab yang sama.</span></span></label>\n     <label class=\"${W.t.ModeTab === 'TERBARU' ? 'on' : ''}\"><input type=\"radio\" name=\"wm\" value=\"TERBARU\" ${W.t.ModeTab === 'TERBARU' ? 'checked' : ''}><span><b>Tab berganti tiap bulan</b><span class=\"muted\" style=\"font-size:12.5px\">Hanya tab bulan terbaru yang di-update.</span></span></label></div>\n    ${W.t.ModeTab === 'TERBARU' ? `<div class=\"grid g2\"><label class=\"of\"><span>Pola nama tab</span><input class=\"inp mono\" id=\"wPola\" value=\"${esc(W.t.TabNama)}\" placeholder=\"MMM YYYY\"><small>MMM = nama bulan (NOV/Nov), MM = angka bulan, YYYY/YY = tahun. Contoh: <span class=\"mono\">MMM YYYY</span> → NOV 2026.</small></label>\n      <label class=\"of\"><span>Cara menentukan terbaru</span><select class=\"inp\" id=\"wCara\"><option value=\"TANGGAL_DI_NAMA\" ${W.t.CaraTerbaru !== 'POSISI_TERAKHIR' ? 'selected' : ''}>Baca bulan &amp; tahun dari nama tab</option><option value=\"POSISI_TERAKHIR\" ${W.t.CaraTerbaru === 'POSISI_TERAKHIR' ? 'selected' : ''}>Tab cocok paling kanan</option></select></label></div>\n     <div><div class=\"muted\" style=\"font-size:12px;margin-bottom:8px\">Tab yang cocok: ${cocok.length} dari ${tabs.length}</div><div class=\"row\">${cocok.map(x => `<span class=\"pill ${x.nama === dipakai ? 'p-acc' : 'p-dim'} mono\">${esc(x.nama)}${x.nama === dipakai ? ' · terbaru' : ''}</span>`).join('') || '<span class=\"muted\">Belum ada tab yang cocok dengan pola.</span>'}</div>\n      <div class=\"muted\" style=\"font-size:12px;margin-top:8px\">Tidak cocok: ${tabs.filter(n => !cocok.some(x => x.nama === n)).map(n => `<span class=\"mono\">${esc(n)}</span>`).join(', ') || '—'}</div></div>`\n    : `<label class=\"of\"><span>Pilih tab</span><select class=\"inp\" id=\"wTab\">${opsi(tabs, W.t.TabNama, '— pilih tab —')}</select></label>`}`;\n  }\n  if (st === 3) {\n    const H = W.header || [], hdr = W.hdrRow ? H[W.hdrRow - 1] || [] : [], cols = hdr.map((h, i) => [i, String(h || '').trim()]).filter(x => x[1]);\n    const sample = j => { const i = hdr.findIndex(h => SKD.normHeader(h) === SKD.normHeader(j)); if (i < 0) return ''; return H.slice(W.hdrRow).map(r => r[i]).filter(Boolean).slice(0, 2).map(esc).join(' · '); };\n    const sel = (attr, val) => `<select class=\"inp\" ${attr} style=\"min-width:190px;width:100%\"><option value=\"\">— tidak dipakai —</option>${cols.map(([i, h]) => `<option value=\"${esc(h)}\" ${SKD.normHeader(h) === SKD.normHeader(val) && val ? 'selected' : ''}>${SKD.huruf(i + 1)} · ${esc(h)}</option>`).join('')}</select>`;\n    const kol = wzKolom(), err = SKD.validasi(kol);\n    bisaLanjut = !err.length;\n    body = `<div class=\"row\"><span class=\"muted\" style=\"font-size:13px;flex:1 1 300px\">Judul kolom dibaca dari 15 baris teratas tab <span class=\"mono\">${esc(wzTab())}</span>. Kolom dikenali dari <b>judul</b>, bukan dari hurufnya, jadi tetap benar walau pemilik sheet menyisipkan kolom.</span>\n     <label class=\"of\" style=\"width:170px\"><span>Baris judul kolom</span><select class=\"inp\" id=\"wHdr\">${H.map((r, i) => `<option value=\"${i + 1}\" ${W.hdrRow === i + 1 ? 'selected' : ''}>Baris ${i + 1}${(r || []).filter(Boolean).length ? '' : ' (kosong)'}</option>`).join('')}</select></label></div>\n    <div class=\"tbl-wrap\"><table class=\"t wzmap\"><thead><tr><th>Field SKM</th><th>Arah</th><th style=\"min-width:200px\">Kolom di sheet</th><th>Contoh isi</th></tr></thead><tbody>\n     ${wzFields().map(([f, a, l]) => `<tr><td><b style=\"font-size:13px\">${esc(l)}</b><div class=\"mono dim\" style=\"font-size:11px\">${esc(f)}</div></td><td><span class=\"pill ${a === 'TULIS' ? 'p-acc' : a === 'KUNCI' ? 'p-warn' : 'p-dim'}\">${a}</span></td><td>${sel(`data-wmap=\"${esc(f)}\" aria-label=\"Kolom untuk ${esc(l)}\"`, W.map[f] || '')}</td><td class=\"muted\" style=\"font-size:12px;max-width:260px\">${W.map[f] ? sample(W.map[f]) : ''}</td></tr>`).join('')}\n    </tbody></table></div>\n    <div><div class=\"row\"><div><div class=\"eyebrow\">Info tambahan (BACA bebas)</div><div class=\"muted\" style=\"font-size:12.5px\">Kolom apa pun dari sheet ini yang ingin ikut tampil di detail kontrak (mis. Periode tagih, AM). Tidak pernah ditulis SKM; dipakai mulai F4b.</div></div><span class=\"sp\"></span><button class=\"btn sm ton\" id=\"wInfoAdd\">${ic('add', 's')}Tambah kolom info</button></div>\n     <div style=\"display:flex;flex-direction:column;gap:10px;margin-top:12px\">${W.info.map(([l, h], i) => `<div class=\"row\" style=\"flex-wrap:nowrap\"><label class=\"of\" style=\"flex:1\"><span>Label di SKM</span><input class=\"inp\" data-winfol=\"${i}\" value=\"${esc(l)}\"></label><div style=\"flex:1\">${sel(`data-winfoh=\"${i}\" aria-label=\"Kolom info ${i + 1}\"`, h)}</div><button class=\"iconbtn\" data-winfox=\"${i}\" aria-label=\"Hapus\">${ic('x', 's')}</button></div>`).join('')}</div></div>\n    ${wzFilterHtml(cols)}${wzTerjemahHtml()}\n    ${err.length ? err.map(e => `<div class=\"note crit\">${ic('warn', 's')}<span class=\"tx\">${esc(e)}</span></div>`).join('') : `<div class=\"note ok\">${ic('check', 's')}<span class=\"tx\">Pemetaan valid: ${kol.filter(k => k.Arah === 'TULIS').length} kolom TULIS, masing-masing ke judul kolom yang berbeda.</span></div>`}\n    <div class=\"note info\">${ic('link', 's')}<span class=\"tx\"><b>Pengaman saat menulis:</b> setiap permintaan tulis membawa judul kolom yang diharapkan. Script penerima membaca ulang judul dan kolom nomor kontrak; kalau judul berubah, hilang, atau baris bergeser, seluruh penulisan tab dibatalkan (alarm <b>KOLOM_BERUBAH</b>).</span></div>\n    <div class=\"grid g2\"><label class=\"of\"><span>Judul lain untuk kolom kunci (pisah koma, opsional)</span><input class=\"inp\" id=\"wAlias\" value=\"${esc(W.t.AliasHeaderKunci)}\" placeholder=\"NO KL, NOMOR KONTRAK\"></label>\n     <label class=\"of\"><span>Format tanggal yang ditulis</span><select class=\"inp\" id=\"wFmt\">${FMT_TGL.map(x => `<option ${W.t.FormatTanggal === x ? 'selected' : ''}>${x}</option>`).join('')}</select><small>Contoh hari ini: ${esc(SKD.fmtTanggal(D.hariIni || hariIniStr(), W.t.FormatTanggal))}</small></label></div>`;\n  }\n  if (st === 4) {\n    const r = W.cek;\n    body = !r ? `<div class=\"loading\"><div class=\"spinner\"></div>Menjalankan Cek saja…</div>` : `<div class=\"note info\">${ic('eye', 's')}<span class=\"tx\">Cek saja membaca sheet dan menunjukkan apa yang akan ditulis, <b>tanpa menulis apa pun</b>.</span></div>\n     ${r.batal ? '' : `<div class=\"row\"><span class=\"pill p-dim\">${r.n.baris} baris dibaca</span><span class=\"pill p-ok\">${r.n.cocok} cocok</span><span class=\"pill p-acc\">${r.n.tulis} sel akan ditulis</span><span class=\"pill p-warn\">${r.alarm.length} alarm</span><span class=\"pill p-info\">${r.n.baru} nomor belum terdaftar</span></div>`}\n     ${r.alarm.slice(0, 12).map(a => `<div class=\"note ${a.j === 'DIUBAH_LUAR' ? 'warn' : 'crit'}\">${ic('warn', 's')}<span class=\"tx\"><b>${esc(a.j)}</b>${a.r ? ' · baris ' + a.r : ''} · ${esc(a.txt)}</span></div>`).join('')}\n     ${r.titikAwal && !r.batal ? `<div class=\"note ok\">${ic('check', 's')}<span class=\"tx\">Tab pertama kali dipakai: nilai yang ada dijadikan titik awal, tidak dianggap \"diubah di luar SKM\".</span></div>` : ''}\n     ${r.batal ? `<div class=\"muted\">Perbaiki pemetaan (Kembali) atau judul di sheet, lalu ulangi.</div>` : hasilCekHtml({ TargetID: 'WZ', kolom: wzKolom() }, r, S.gsF.WZ || 'tulis')}`;\n    bisaLanjut = !!r && !r.batal;\n  }\n  if (st === 5) body = `<div class=\"note ok\">${ic('check', 's')}<span class=\"tx\">Konfigurasi siap: <b>${esc(W.t.Nama)}</b> · ${W.t.ModeTab === 'TERBARU' ? 'tab terbaru pola ' + esc(W.t.TabNama) : 'tab ' + esc(W.t.TabNama)} · ${wzKolom().filter(k => k.Arah === 'TULIS').length} kolom TULIS.</span></div>\n    <label class=\"row\" style=\"gap:8px;cursor:pointer\"><input type=\"checkbox\" class=\"chk\" id=\"wUpd\" ${W.jalankanUpdate ? 'checked' : ''}> Jalankan <b>Update ke GSheet</b> sekarang juga</label>\n    <div class=\"muted\" style=\"font-size:12.5px\">Di F4a sinkron berikutnya dijalankan manual dari halaman Google Sheet. Mulai F4b target ikut sinkron otomatis tiap 15 menit.</div>`;\n  return `<div class=\"card\" style=\"display:flex;flex-direction:column;gap:18px;max-width:980px\">\n   <div class=\"wiz-steps\">${L.map((l, i) => `<span class=\"${i + 1 === st ? 'on' : i + 1 < st ? 'done' : ''}\"><i>${i + 1 < st ? '✓' : i + 1}</i>${l}</span>`).join('')}</div>\n   <div style=\"display:flex;flex-direction:column;gap:18px\">${body}</div>\n   <div class=\"row\"><button class=\"btn\" id=\"wBatal\">Batal</button><span class=\"sp\"></span>${st > 1 ? `<button class=\"btn\" id=\"wPrev\" ${sib ? 'disabled' : ''}>Kembali</button>` : ''}<button class=\"btn pri\" id=\"wNext\" ${!bisaLanjut || sib ? 'disabled' : ''}>${W.sibuk && W.sibuk !== 'tes' ? '<span class=\"bspin\"></span>Memproses…' : st === 5 ? (W.edit ? 'Simpan perubahan' : 'Simpan & aktifkan') : 'Lanjut'}</button></div></div>`;\n}\nfunction renderWz() { const c = document.getElementById('content'); if (!c || S.page !== 'wizard') return; const sc = window.scrollY, a = document.activeElement, id = a && a.id, pos = a && a.selectionStart; c.innerHTML = viewWizard(); bindWizard(); window.scrollTo(0, sc); if (id) { const n = document.getElementById(id); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* select */ } } } }\nfunction bindWizard() {\n  const W = S.wz; if (!W) return;\n  const $w = s => document.querySelector('#content ' + s), $$w = s => document.querySelectorAll('#content ' + s);\n  const sibuk = async (jenis, fn) => { W.sibuk = jenis; renderWz(); try { await fn(); } catch (e) { modalGagal(e); } finally { W.sibuk = ''; renderWz(); } };\n  $w('#wBatal').onclick = () => { S.wz = null; go('gsheet'); };\n  if ($w('#wPrev')) $w('#wPrev').onclick = () => { W.step--; renderWz(); };\n  if ($w('#wNama')) $w('#wNama').oninput = e => { W.t.Nama = e.target.value; };\n  if ($w('#wUrl')) $w('#wUrl').oninput = e => { W.t.WebAppUrl = e.target.value.trim(); W.t.WebAppUrlBaru = true; W.tes = null; const n = $w('#wNext'); if (n) n.disabled = true; };\n  if ($w('#wRahasia')) $w('#wRahasia').oninput = e => { W.rahasia = e.target.value.trim(); W.tes = null; const n = $w('#wNext'); if (n) n.disabled = true; };\n  if ($w('#wScript')) $w('#wScript').onclick = () => sibuk('script', async () => { W.script = W.script || await call('target.script'); copyText(W.script.kode, 'Script penerima disalin. Tempel di Apps Script sheet unit.', null); });\n  if ($w('#wGen')) $w('#wGen').onclick = () => sibuk('gen', async () => { W.rahasia = (await call('target.rahasiaBaru')).rahasia; W.tes = null; toast('Kode rahasia dibuat. Kirim ke pemilik sheet bersama script.'); });\n  if ($w('#wCopyKode')) $w('#wCopyKode').onclick = () => copyText(W.rahasia, 'Kode rahasia disalin.', $w('#wRahasia'));\n  if ($w('#wTes')) $w('#wTes').onclick = () => sibuk('tes', async () => { if (!W.t.Nama.trim()) throw { pesan: 'Isi nama target dulu.' }; W.tes = await call('target.tes', wzKoneksi()); toast('Koneksi berhasil.'); });\n  $$w('input[name=wm]').forEach(x => x.onchange = () => { W.t.ModeTab = x.value; W.t.TabNama = x.value === 'TERBARU' ? (W.t.TabNama && /M/.test(W.t.TabNama) ? W.t.TabNama : 'MMM YYYY') : ''; W.header = null; renderWz(); });\n  if ($w('#wPola')) $w('#wPola').oninput = e => { W.t.TabNama = e.target.value; W.header = null; clearTimeout(W.tm); W.tm = setTimeout(renderWz, 300); };\n  if ($w('#wCara')) $w('#wCara').onchange = e => { W.t.CaraTerbaru = e.target.value; W.header = null; renderWz(); };\n  if ($w('#wTab')) $w('#wTab').onchange = e => { W.t.TabNama = e.target.value; W.header = null; renderWz(); };\n  if ($w('#wHdr')) $w('#wHdr').onchange = e => { W.hdrRow = +e.target.value; renderWz(); };\n  $$w('[data-wmap]').forEach(s => s.onchange = () => { W.map[s.dataset.wmap] = s.value; renderWz(); });\n  $$w('[data-winfoh]').forEach(s => s.onchange = () => { W.info[+s.dataset.winfoh][1] = s.value; renderWz(); });\n  $$w('[data-winfol]').forEach(s => s.oninput = () => { W.info[+s.dataset.winfol][0] = s.value.trim(); });\n  $$w('[data-winfox]').forEach(b => b.onclick = () => { W.info.splice(+b.dataset.winfox, 1); renderWz(); });\n  if ($w('#wInfoAdd')) $w('#wInfoAdd').onclick = () => { W.info.push(['', '']); renderWz(); };\n  if ($w('#wAlias')) $w('#wAlias').oninput = e => { W.t.AliasHeaderKunci = e.target.value; };\n  if ($w('#wFmt')) $w('#wFmt').onchange = e => { W.t.FormatTanggal = e.target.value; renderWz(); };\n  if ($w('#wzFOn')) $w('#wzFOn').onclick = () => { W.t.FilterJudul = W.t.FilterJudul ? '' : (W.map.UIC || ''); W.filterOn = !W.filterOn; renderWz(); };\n  if ($w('#wzFKol')) $w('#wzFKol').onchange = e => { W.t.FilterJudul = e.target.value; renderWz(); };\n  if ($w('#wzFTeks')) $w('#wzFTeks').oninput = e => { W.t.FilterTeks = e.target.value; };\n  $$w('[data-wztj-on]').forEach(b => b.onclick = () => { const f = b.dataset.wztjOn; W.terjemah[f] = !W.terjemah[f]; renderWz(); });\n  $$w('[data-wztj]').forEach(x => x.onchange = () => { const [f, v] = JSON.parse(x.dataset.wztj); (W.nilai[f] = W.nilai[f] || {})[v] = x.value.trim(); renderWz(); });\n  $$w('[data-wztj-na]').forEach(x => x.onclick = () => { const [f, v] = JSON.parse(x.dataset.wztjNa), m = W.nilai[f] = W.nilai[f] || {}; m[v] = m[v] === SKD.TIDAK_ADA ? '' : SKD.TIDAK_ADA; renderWz(); });\n  $$w('[data-wztj-ulang]').forEach(x => x.onclick = () => { delete W.pilihan[x.dataset.wztjUlang]; renderWz(); });\n  $$w('[data-wztj-tambah]').forEach(x => x.onclick = () => tambahNilaiSkm(x.dataset.wztjTambah));\n  // saran terjemahan dimuat ulang bila kolom pemetaannya berganti\n  wzKolom().forEach(k => { if (W.terjemah[k.Field] && k.Arah === 'TULIS' && (!W.pilihan[k.Field] || W.pilihan[k.Field].kol !== k.JudulHeader)) muatPilihan(k.Field); });\n  if ($w('#wUpd')) $w('#wUpd').onchange = e => { W.jalankanUpdate = e.target.checked; };\n  $$w('[data-gf]').forEach(b => b.onclick = () => { S.gsF.WZ = b.dataset.gf.split('|')[1]; renderWz(); });\n  $$w('[data-gk]').forEach(a => a.onclick = e => { e.preventDefault(); if (kontrak(a.dataset.gk)) openDrawer(a.dataset.gk); });\n  $w('#wNext').onclick = () => {\n    if (W.step === 1) { W.step = 2; renderWz(); return; }\n    if (W.step === 2) return sibuk('header', async () => {\n      const r = await call('target.header', Object.assign(wzKoneksi(), { tab: wzTab() }));\n      W.header = r.header;\n      // baris judul: pakai yang tersimpan, atau baris dengan judul kunci yang dikenali\n      if (!W.hdrRow || !r.header[W.hdrRow - 1]) { let best = 0, skor = -1; r.header.forEach((row, i) => { const s = Object.keys(SKD.sarankan(row)).length + (SKD.sarankan(row).KUNCI ? 5 : 0); if (s > skor) { skor = s; best = i + 1; } }); W.hdrRow = best || 1; }\n      if (!Object.keys(W.map).length) { const sg = SKD.sarankan(r.header[W.hdrRow - 1]); Object.keys(sg).forEach(f => { W.map[f] = String(r.header[W.hdrRow - 1][sg[f] - 1]).trim(); }); }\n      W.step = 3;\n    });\n    if (W.step === 3) { W.step = 4; W.cek = null; S.gsF.WZ = 'tulis'; renderWz(); return sibuk('cek', async () => {\n      const konfig = { target: Object.assign({}, W.t, { TargetID: W.edit, BarisHeader: String(W.hdrRow), TabTerakhirDipakai: '', VersiScript: W.tes && String(W.tes.versi) }), kolom: wzKolom(), nilai: wzNilai(), rahasia: W.rahasia };\n      W.cek = await call('target.cek', W.edit ? { konfig: Object.assign(konfig, { rahasia: W.rahasia || undefined }) } : { konfig }); }); }\n    if (W.step === 4) { W.step = 5; renderWz(); return; }\n    if (W.step === 5) return sibuk('simpan', async () => {\n      const r = await call('target.simpan', { target: Object.assign({}, W.t, { TargetID: W.edit, BarisHeader: String(W.hdrRow), VersiScript: W.tes && String(W.tes.versi), SpreadsheetID: W.tes && W.tes.id, NamaFile: W.tes && W.tes.nama }), kolom: wzKolom(), nilai: wzNilai(), rahasia: W.rahasia || undefined, version: W.version });\n      const jalan = W.jalankanUpdate; S.wz = null; S.gs = null; muatUlangRefDiam();\n      toast(W.edit ? 'Perubahan target disimpan.' : 'Target disimpan.');\n      go('gsheet');\n      if (jalan) { S.gsSibuk[r.id] = 'update'; try { await muatGs(); renderGs(); S.gsCek[r.id] = await call('target.update', { id: r.id }); S.gsF[r.id] = 'tulis'; toast(S.gsCek[r.id].ditulis !== undefined ? S.gsCek[r.id].ditulis + ' sel ditulis ke sheet unit.' : 'Update ditahan, lihat alarm.'); } catch (e) { modalGagal(e); } finally { delete S.gsSibuk[r.id]; try { await muatGs(); } catch (e2) { /* biarkan */ } renderGs(); muatUlangRefDiam(); } }\n    });\n  };\n}\n\n/* ---------------- F4a.1 · wizard: filter baris milik FF & terjemahan nilai ---------------- */\nfunction wzFilterHtml(cols) {\n  const W = S.wz, on = !!W.t.FilterJudul;\n  return `<div class=\"card\" style=\"background:var(--surface2);box-shadow:none;display:flex;flex-direction:column;gap:12px\">\n   <div class=\"row\"><div style=\"flex:1\"><div class=\"eyebrow\">Filter baris milik FF (opsional)</div><div class=\"muted\" style=\"font-size:12.5px\">Hanya baris yang kolom tertentu berisi teks tertentu (mis. UIC berisi \"FF\") yang dibaca, ditulis, dan masuk Antrian. Baris unit lain tidak disentuh; kontrak SKM yang di sheet ini milik unit lain ditandai PINDAH_UIC.</div></div><button type=\"button\" class=\"toggle ${on ? 'on' : ''}\" id=\"wzFOn\" aria-label=\"Pakai filter baris\"></button></div>\n   ${on ? `<div class=\"grid g2\"><label class=\"of\"><span>Kolom yang dicek</span><select class=\"inp\" id=\"wzFKol\">${cols.map(([i, h]) => `<option value=\"${esc(h)}\" ${SKD.normHeader(h) === SKD.normHeader(W.t.FilterJudul) ? 'selected' : ''}>${SKD.huruf(i + 1)} · ${esc(h)}</option>`).join('')}</select><small>Mis. kolom UIC minggu lalu.</small></label>\n    <label class=\"of\"><span>Berisi teks (pisah koma)</span><input class=\"inp\" id=\"wzFTeks\" value=\"${esc(W.t.FilterTeks)}\" placeholder=\"FF\"><small>Huruf besar/kecil tidak dibedakan. \"FF\" cocok dengan SO-FF.</small></label></div>` : ''}</div>`;\n}\nconst PILIHAN_SKM = f => f === 'KENDALA_UMUM' || f === 'UPDATE_SI' ? [] : f === 'TAHAP' ? D.ref.tahap.filter(x => x.Aktif).map(x => x.Label)\n  : f === 'UIC' ? aktifRef(D.ref.uic).map(x => x.Kode) : f === 'DOK_TAGIH' ? ['BAST', 'BAA'] : f === 'PIC' ? picList() : [];\nfunction wzTerjemahHtml() {\n  const W = S.wz, fs = wzKolom().filter(k => k.Arah === 'TULIS' && PILIHAN_SKM(k.Field).length);\n  if (!fs.length) return '';\n  const NA = SKD.TIDAK_ADA;\n  return fs.map(k => { const f = k.Field, on = !!W.terjemah[f], pl = W.pilihan[f], siap = pl && pl.kol === k.JudulHeader && !pl.muat, map = W.nilai[f] || {}, src = PILIHAN_SKM(f), kurang = src.filter(v => !map[v]), na = src.filter(v => map[v] === NA);\n    const daftar = siap && pl.daftar ? pl.daftar : null, saran = siap ? (daftar ? daftar.map(v => ({ v, ket: 'daftar pilihan sheet' })) : []).concat(pl.nilai.filter(x => !daftar || daftar.indexOf(x.v) < 0).map(x => ({ v: x.v, ket: x.n + ' baris' }))) : [];\n    const diLuar = v => daftar && map[v] && map[v] !== NA && daftar.indexOf(map[v]) < 0;\n    return `<div class=\"card\" style=\"background:var(--surface2);box-shadow:none;display:flex;flex-direction:column;gap:12px\">\n     <div class=\"row\"><div style=\"flex:1\"><div class=\"eyebrow\">Terjemahan nilai · ${esc(labelField(f))} → ${esc(k.JudulHeader)}</div><div class=\"muted\" style=\"font-size:12.5px\">Nyalakan bila kolom ini sudah punya daftar nilai sendiri (mis. dropdown dashboard unit). SKM menulis nilai versi sheet.</div></div><button type=\"button\" class=\"toggle ${on ? 'on' : ''}\" data-wztj-on=\"${esc(f)}\" aria-label=\"Terjemahan ${esc(labelField(f))}\"></button></div>\n     ${on ? `<datalist id=\"dl-${esc(f)}\">${saran.map(x => `<option value=\"${esc(x.v)}\">${esc(x.ket)}</option>`).join('')}</datalist>\n      <div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th>Nilai di SKM</th><th style=\"min-width:240px\">Ditulis di sheet sebagai</th><th></th></tr></thead><tbody>\n      ${src.map(v => { const tdk = map[v] === NA; return `<tr><td class=\"mono\" style=\"font-size:12px\">${esc(v)}</td><td>${tdk ? `<span class=\"pill p-dim\">Tidak tersedia di sheet · tidak ditulis</span>` : `<input class=\"inp\" list=\"dl-${esc(f)}\" data-wztj='${esc(JSON.stringify([f, v]))}' value=\"${esc(map[v] || '')}\" placeholder=\"kosong = jangan tulis (alarm)\" style=\"width:100%\">${diLuar(v) ? `<small style=\"color:var(--warn)\">Tidak ada di daftar pilihan sheet</small>` : ''}`}</td>\n        <td><button type=\"button\" class=\"btn sm ${tdk ? 'pri' : 'ghost'}\" data-wztj-na='${esc(JSON.stringify([f, v]))}' title=\"Nilai ini memang tidak ada di daftar sheet: sel dibiarkan, bukan alarm\">${tdk ? 'Isi terjemahan' : 'Tidak ada di sheet'}</button></td></tr>`; }).join('')}</tbody></table></div>\n      ${f === 'UIC' ? `<div class=\"row\" style=\"gap:8px;flex-wrap:wrap\"><input class=\"inp\" id=\"wzUicBaru\" placeholder=\"Nilai UIC baru di SKM, mis. COMM-XYZ\" maxlength=\"40\" style=\"flex:1 1 220px\"><button type=\"button\" class=\"btn sm\" data-wztj-tambah=\"UIC\">${ic('add', 's')} Tambah nilai</button></div>` : ''}\n      <div class=\"muted\" style=\"font-size:12px\">${!siap ? '<span class=\"bspin\" style=\"width:10px;height:10px\"></span> Mengambil daftar pilihan kolom ' + esc(k.JudulHeader) + '…'\n        : daftar ? `Saran dari <b>daftar pilihan (dropdown)</b> kolom ${esc(k.JudulHeader)}: ${daftar.length} nilai${pl.nilai.length ? ', plus isi sel yang ada' : ''}. Nilai SKM yang tidak ada di daftar otomatis ditandai <b>Tidak ada di sheet</b>.`\n        : pl.daftar === null ? `Saran dari isi sel kolom ${esc(k.JudulHeader)} (${pl.nilai.length} nilai berbeda). Untuk membaca daftar dropdown, perbarui script penerima ke v3.`\n        : `Kolom ${esc(k.JudulHeader)} tidak punya dropdown. Saran dari isi sel (${pl.nilai.length} nilai berbeda).`} Boleh diketik bebas. <a href=\"#\" data-wztj-ulang=\"${esc(f)}\">Muat ulang</a></div>\n      ${kurang.length ? `<div class=\"note warn\">${ic('warn', 's')}<span class=\"tx\">${kurang.length} nilai SKM belum diterjemahkan. Kontrak dengan nilai itu tidak ditulis dan muncul sebagai alarm TANPA_TERJEMAH.</span></div>` : ''}\n      ${na.length ? `<div class=\"note info\">${ic('flag', 's')}<span class=\"tx\">${na.length} nilai ditandai tidak tersedia di sheet (${na.map(esc).join(', ')}). Kontrak dengan nilai itu: sel dibiarkan apa adanya, status \"Nilai tidak tersedia di sheet\", bukan alarm.</span></div>` : ''}` : ''}</div>`; }).join('');\n}\nasync function muatPilihan(f) {\n  const W = S.wz, kol = W.map[f], hdr = W.header && W.header[W.hdrRow - 1] || [], c = hdr.findIndex(h => SKD.normHeader(h) === SKD.normHeader(kol)) + 1;\n  if (W.pilihan[f] && W.pilihan[f].kol === kol) return;          // sudah/sedang dimuat untuk kolom ini\n  W.pilihan[f] = { kol, muat: true, nilai: [], daftar: null };\n  let hasil = { nilai: [], daftar: null };\n  if (c) { try { hasil = await call('target.nilaiKolom', Object.assign(wzKoneksi(), { tab: wzTab(), hdrRow: W.hdrRow, c })); } catch (e) { /* saran kosong */ } }\n  if (S.wz !== W || W.map[f] !== kol) return;\n  W.pilihan[f] = { kol, nilai: hasil.nilai || [], daftar: hasil.daftar === undefined ? null : hasil.daftar };\n  const d = W.pilihan[f].daftar;\n  if (d && d.length) {   // isi otomatis: yang sama persis (huruf besar/kecil diabaikan) → nilai itu; yang tidak ada di daftar → Tidak ada di sheet\n    const m = W.nilai[f] = W.nilai[f] || {}, up = {}; d.forEach(v => { up[v.toUpperCase()] = v; });\n    PILIHAN_SKM(f).forEach(v => { if (!m[v]) m[v] = up[String(v).toUpperCase()] || SKD.TIDAK_ADA; });\n  }\n  renderWz();\n}\nasync function tambahNilaiSkm(f) {\n  const inp = document.getElementById('wzUicBaru'), kode = (inp && inp.value || '').trim().toUpperCase();\n  if (!kode) return;\n  if (D.ref.uic.some(x => x.Kode.toUpperCase() === kode)) { const x = D.ref.uic.find(y => y.Kode.toUpperCase() === kode); if (x.Aktif) { toast('Nilai ' + kode + ' sudah ada.'); return; } }\n  const list = D.ref.uic.map(x => ({ Kode: x.Kode, Label: x.Label, Aktif: x.Kode.toUpperCase() === kode ? true : x.Aktif }));\n  if (!list.some(x => x.Kode.toUpperCase() === kode)) list.push({ Kode: kode, Label: kode, Aktif: true });\n  try { const r = await call('pengaturan.ref', { jenis: 'uic', list }); terimaRef(r.ref, D.cfg, D.users, D.targets, D.antrianBaru); toast('Nilai UIC ' + kode + ' ditambahkan.'); } catch (e) { modalGagal(e); return; }\n  if (S.wz) { const d = S.wz.pilihan[f] && S.wz.pilihan[f].daftar, m = S.wz.nilai[f] = S.wz.nilai[f] || {}; if (d && d.length && !m[kode]) m[kode] = d.find(v => v.toUpperCase() === kode) || SKD.TIDAK_ADA; renderWz(); }\n}\nfunction wzNilai() {\n  const W = S.wz, out = [];\n  Object.keys(W.terjemah).forEach(f => { if (!W.terjemah[f]) return; Object.keys(W.nilai[f] || {}).forEach(v => { if (W.nilai[f][v]) out.push({ Field: f, NilaiSKM: v, NilaiSheet: W.nilai[f][v] }); }); });\n  return out;\n}\n\n/* ---------------- F4a.1 · Antrian: kontrak baru dari sheet unit (baris milik FF) ---------------- */\nObject.assign(S, { antr: null, antrSel: new Set() });\nasync function muatAntrian() { S.antr = await call('antrian.list'); D.antrianBaru = S.antr.baru.length + (S.antr.mirip || []).length; perbaruiBadge(); }\n/** F4b.2: nomor mirip nomor kontrak yang sudah ada → Samakan (nomor lama) atau Beda. */\nfunction miripHtml(A) {\n  const M = A.mirip || [], bisa = can('kontrak.daftar');\n  if (!M.length) return '';\n  return `<div class=\"card\" style=\"display:flex;flex-direction:column;gap:12px;border-color:var(--warn)\"><h2>Nomor mirip · perlu dikonfirmasi <small>${M.length} nomor</small></h2>\n   <div class=\"muted\" style=\"font-size:12.5px\">Sama dengan nomor kontrak yang sudah ada bila titik, garis miring, strip, dan spasi diabaikan. Tidak disamakan otomatis. <b>Samakan</b> = dicatat sebagai nomor lama kontrak itu (dikenali di semua sheet). <b>Beda</b> = kontrak lain, masuk Menunggu diproses.</div>\n   <div class=\"tbl-wrap\"><table class=\"t\"><thead><tr><th style=\"min-width:220px\">Nomor di sheet</th><th style=\"min-width:220px\">Mirip dengan</th><th></th></tr></thead><tbody>\n   ${M.map(a => `<tr><td><span class=\"no\" style=\"overflow-wrap:anywhere\">${esc(a.NoKontrak)}</span><span class=\"sub\" style=\"font-size:12px\">${esc(a.NamaTarget)} · tab ${esc(a.Tab)} · baris ${esc(a.Baris)}</span></td>\n     <td><span class=\"no\" style=\"overflow-wrap:anywhere\">${esc((a.Mirip || {}).no || a.Catatan)}</span><span class=\"sub\" style=\"font-size:12px\"><a href=\"#\" data-ank=\"${esc(a.KontrakID)}\">${esc(a.KontrakID)}</a> · ${esc((a.Mirip || {}).cust || '')}</span></td>\n     <td style=\"white-space:nowrap\">${bisa ? `<button class=\"btn sm pri\" data-ansama=\"${esc(a.AntrianID)}\">Samakan</button> <button class=\"btn sm\" data-anbeda=\"${esc(a.AntrianID)}\">Beda</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>`;\n}\nfunction viewAntrian() {\n  if (!S.antr) return '<div class=\"loading\"><div class=\"spinner\"></div>Memuat Antrian…</div>';\n  const A = S.antr, bisa = can('kontrak.daftar'), dt = a => a.data || {};\n  return `<div class=\"note info\">${ic('inbox', 's')}<span class=\"tx\">Nomor kontrak di sheet unit (hanya baris milik FF bila target memakai filter) yang belum ada di SKM masuk ke sini sekali per nomor, setiap Cek saja / Update. <b>Daftarkan</b> langsung membuat kontrak dengan <b>1 BAST di tahap ${esc(labelTahap(KD.tahapPertama(D.ref)))}</b> dan UIC <b>SO-FF</b>; Update detil diisi keterangan update terakhir di sheet. Kontrak langsung ikut dikirim ke sheet unit pada Update berikutnya.</span></div>\n  ${miripHtml(A)}\n  <div class=\"card\" style=\"display:flex;flex-direction:column;gap:12px\"><h2>Menunggu diproses <small>${A.baru.length} nomor</small><span class=\"sp\"></span>${bisa && A.baru.length ? `<button class=\"btn sm ghost\" id=\"anAll\">${S.antrSel.size === A.baru.length ? 'Batal pilih' : 'Pilih semua'}</button>` : ''}</h2>\n   ${A.baru.length ? `<div class=\"tbl-wrap\"><table class=\"t\"><thead><tr>${bisa ? '<th style=\"width:30px\"></th>' : ''}<th style=\"min-width:220px\">No. kontrak di sheet</th><th>Sumber</th><th style=\"min-width:200px\">Data dari sheet</th><th style=\"min-width:200px\">Keterangan update terakhir</th><th></th></tr></thead><tbody>\n    ${A.baru.map(a => `<tr>${bisa ? `<td><input type=\"checkbox\" class=\"chk\" data-ansel=\"${esc(a.AntrianID)}\" ${S.antrSel.has(a.AntrianID) ? 'checked' : ''} aria-label=\"Pilih ${esc(a.NoKontrak)}\"></td>` : ''}\n     <td><span class=\"no\" style=\"overflow-wrap:anywhere\">${esc(a.NoKontrak)}</span><span class=\"sub mono\" style=\"font-size:11px\">${esc(a.AntrianID)} · pertama ${esc(waktuPendek(a.PertamaDilihat))}</span></td>\n     <td style=\"font-size:12.5px\">${esc(a.NamaTarget)}<div class=\"muted\">tab ${esc(a.Tab)} · baris ${esc(a.Baris)}</div></td>\n     <td style=\"font-size:12.5px\">${[['Customer', dt(a).PELANGGAN], ['End customer', dt(a).END_CUSTOMER], ['Judul', dt(a).JUDUL], ['Nilai', dt(a).NILAI], ['Tahun', dt(a).TAHUN]].filter(x => x[1]).map(x => `<div><span class=\"muted\">${x[0]}:</span> ${esc(x[1])}</div>`).join('') || '<span class=\"muted\">—</span>'}</td>\n     <td style=\"font-size:12.5px\">${dt(a).KET_UPDATE ? esc(dt(a).KET_UPDATE) : '<span class=\"muted\">— (petakan kolom \"Keterangan update terakhir\" di target)</span>'}</td>\n     <td style=\"white-space:nowrap\">${bisa ? `<button class=\"btn sm\" data-anal=\"${esc(a.AntrianID)}\">${ic('link', 's')}Aliaskan</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class=\"muted\">Antrian kosong.</div>'}\n   ${bisa && S.antrSel.size ? `<div class=\"bulk\"><b class=\"tnum\">${S.antrSel.size} nomor dipilih</b><span class=\"sp\"></span><button class=\"btn sm\" id=\"anAbai\">Abaikan…</button><button class=\"btn sm pri\" id=\"anDaftar\">Daftarkan ${S.antrSel.size} kontrak</button></div>` : ''}</div>\n  ${A.selesai.length ? `<div class=\"card\"><h2>Sudah diproses</h2><div class=\"tbl-wrap\"><table class=\"t\"><tbody>${A.selesai.map(a => `<tr><td class=\"no\">${esc(a.NoKontrak)}</td><td><span class=\"pill ${a.Status === 'DIDAFTARKAN' ? 'p-ok' : a.Status === 'DIALIASKAN' ? 'p-info' : 'p-dim'}\">${esc(a.Status === 'BUKAN_FF' ? 'BUKAN FF' : a.Status)}</span></td><td>${a.KontrakID ? `<a href=\"#\" data-ank=\"${esc(a.KontrakID)}\">${esc(a.KontrakID)}</a>` : esc(a.Catatan || '')}</td><td class=\"muted\" style=\"font-size:12px\">${esc(namaUser(a.DiprosesOleh))} · ${esc(waktuPendek(a.DiprosesPada))}</td></tr>`).join('')}</tbody></table></div></div>` : ''}`;\n}\nfunction renderAntrian() { const c = document.getElementById('content'); if (!c || S.page !== 'antrian') return; const sc = window.scrollY; c.innerHTML = viewAntrian(); bindAntrian(); window.scrollTo(0, sc); }\nfunction bindAntrian() {\n  const $$a = s => document.querySelectorAll('#content ' + s), $a = s => document.querySelector('#content ' + s);\n  $$a('[data-ansel]').forEach(c => c.onchange = () => { c.checked ? S.antrSel.add(c.dataset.ansel) : S.antrSel.delete(c.dataset.ansel); renderAntrian(); });\n  if ($a('#anAll')) $a('#anAll').onclick = () => { if (S.antrSel.size === S.antr.baru.length) S.antrSel.clear(); else S.antr.baru.forEach(a => S.antrSel.add(a.AntrianID)); renderAntrian(); };\n  $$a('[data-ank]').forEach(x => x.onclick = e => { e.preventDefault(); if (kontrak(x.dataset.ank)) openDrawer(x.dataset.ank); });\n  const pakaiAntr = r => { S.antr = r.antrian; D.antrianBaru = r.antrian.baru.length + (r.antrian.mirip || []).length; renderAntrian(); perbaruiBadge(); };\n  $$a('[data-ansama]').forEach(b => b.onclick = async () => { const a = S.antr.mirip.find(x => x.AntrianID === b.dataset.ansama); busy(b, true);\n    try { const r = await call('antrian.alias', { id: a.AntrianID, kid: a.KontrakID }); D.base[r.bundle.k.KontrakID] = r.bundle; hitungSemuaView(); pakaiAntr(r); toast(a.NoKontrak + ' disamakan dengan ' + a.KontrakID + ' (nomor lama).'); muatNotif(); } catch (e) { busy(b, false); modalGagal(e); } });\n  $$a('[data-anbeda]').forEach(b => b.onclick = async () => { busy(b, true);\n    try { const r = await call('antrian.beda', { id: b.dataset.anbeda }); pakaiAntr(r); toast('Dicatat beda. Nomor masuk Menunggu diproses.'); } catch (e) { busy(b, false); modalGagal(e); } });\n  if ($a('#anDaftar')) $a('#anDaftar').onclick = () => {\n    const ids = [...S.antrSel];\n    modal('Daftarkan ' + ids.length + ' kontrak?', `<div>Kontrak dibuat dari data sheet dengan <b>1 BAST di tahap ${esc(labelTahap(KD.tahapPertama(D.ref)))}</b>, UIC <b>SO-FF</b>, dan Update detil dari keterangan update terakhir di sheet. PIC bisa menggeser tahap kapan saja.</div>`,\n      [{ l: 'Batal' }, { l: 'Daftarkan', pri: true, fn: async () => { try { const r = await call('antrian.daftar', { items: ids.map(id => ({ id })) }); (r.bundles || []).forEach(b => { D.base[b.k.KontrakID] = b; }); hitungSemuaView(); S.antr = r.antrian; D.antrianBaru = r.antrian.baru.length; S.antrSel.clear(); renderAntrian(); perbaruiBadge();\n        toast(r.dibuat.length + ' kontrak didaftarkan' + (r.gagal.length ? ', ' + r.gagal.length + ' gagal (' + r.gagal[0].pesan + ')' : '') + '.', !!r.gagal.length); } catch (e) { modalGagal(e); } } }]);\n  };\n  if ($a('#anAbai')) $a('#anAbai').onclick = () => {\n    const ids = [...S.antrSel];\n    modal('Abaikan ' + ids.length + ' nomor?', `<label class=\"of\"><span>Alasan</span><input class=\"inp\" id=\"anAlasan\" placeholder=\"mis. baris total, bukan kontrak\"></label><div class=\"muted\" style=\"font-size:12px\">Nomor yang diabaikan tidak masuk Antrian lagi.</div>`,\n      [{ l: 'Batal' }, { l: 'Abaikan', pri: true, fn: async d => { const alasan = d.querySelector('#anAlasan').value.trim(); if (!alasan) { toast('Isi alasannya.', true); return false; } try { const r = await call('antrian.abaikan', { ids, alasan }); S.antr = r.antrian; D.antrianBaru = r.antrian.baru.length; S.antrSel.clear(); renderAntrian(); perbaruiBadge(); } catch (e) { modalGagal(e); } } }]);\n  };\n  $$a('[data-anal]').forEach(b => b.onclick = () => {\n    const a = S.antr.baru.find(x => x.AntrianID === b.dataset.anal), opsiK = kontrakAktif().slice(0, 3000).map(x => `<option value=\"${esc(x.k.KontrakID)}\">${esc(x.k.NoKontrak)} · ${esc(custName(x.k))}</option>`).join('');\n    modal('Aliaskan ke kontrak yang ada', `<div class=\"muted\">Nomor <span class=\"mono\">${esc(a.NoKontrak)}</span> dari sheet akan dikenali sebagai kontrak di bawah (disimpan sebagai nomor lama).</div><label class=\"of\"><span>Kontrak (ketik nomor atau nama)</span><input class=\"inp\" id=\"anK\" list=\"anKl\" placeholder=\"K-000123\"><datalist id=\"anKl\">${opsiK}</datalist></label>`,\n      [{ l: 'Batal' }, { l: 'Aliaskan', pri: true, fn: async d => { const kid = d.querySelector('#anK').value.trim(); if (!kontrak(kid)) { toast('Pilih kontrak dari daftar (ID K-…).', true); return false; } try { const r = await call('antrian.alias', { id: a.AntrianID, kid }); D.base[r.bundle.k.KontrakID] = r.bundle; hitungSemuaView(); S.antr = r.antrian; D.antrianBaru = r.antrian.baru.length; renderAntrian(); perbaruiBadge(); toast('Nomor disimpan sebagai nomor lama ' + kid + '.'); } catch (e) { modalGagal(e); } } }]);\n  });\n}\n\n/* ================= F4b · lonceng notifikasi, tab Sheet unit, Perlu Perhatian dari sheet, sinkron otomatis ================= */\nObject.assign(S, { notif: null, notifSeq: -1, notifBuka: false, notifF: 'semua', su: {}, sr: null, srT: 0 });\nconst roleLabel = r => r === 'STAFF' ? 'MASTER' : r;\nconst NOTIF_IC = { DIUBAH_LUAR: ['warn', '✎'], PINDAH_UIC: ['warn', '⇢'], KEMBALI_FF: ['warn', '↺'], DATA_BERUBAH: ['info', '⇄'], PERLU_PERHATIAN: ['warn', '⏱'], PERLU_LENGKAP: ['info', '✚'],\n  PIC_DITUGASKAN: ['acc', '👤'], ANTRIAN_BARU: ['info', '＋'], SINKRON_ERROR: ['crit', '!'], TAB_BERGANTI: ['warn', '▦'], MODE_CEK: ['info', '◐'], RINGKASAN: ['acc', '☰'] };\nconst FIELD_SKM = { PELANGGAN: 'NamaPelanggan', END_CUSTOMER: 'EndCustomer', JUDUL: 'JudulKontrak', NILAI: 'NilaiKontrak', TAHUN: 'TahunProject', SEGMENT: 'Segment', NO_ORDER: 'OrderInternal' };\nconst LABEL_SHEET = { PELANGGAN: 'Customer', END_CUSTOMER: 'End customer', JUDUL: 'Judul', NILAI: 'Nilai kontrak', TAHUN: 'Tahun', SEGMENT: 'Segment', NO_ORDER: 'SO/MI', KET_UPDATE: 'Keterangan update terakhir', UIC: 'UIC', UPDATE_SI: 'UPDATE SI' };\nconst WAJIB_KE_SHEET = { Customer: 'PELANGGAN', EndCustomer: 'END_CUSTOMER', TahunProject: 'TAHUN', NilaiKontrak: 'NILAI', Segment: 'SEGMENT', OrderInternal: 'NO_ORDER', JudulKontrak: 'JUDUL' };\nconst labelSheet = f => LABEL_SHEET[f] || (String(f).indexOf('INFO:') === 0 ? 'Info · ' + f.slice(5) : labelField(f));\n\n/* ---------------- lonceng ---------------- */\nasync function muatNotif() {\n  if (!S.me || S.me.wajibGanti) return;\n  try { const r = await call('notif.list'); pakaiNotif(r); } catch (e) { /* coba lagi pada tarikan berikutnya */ }\n}\nfunction pakaiNotif(r) { S.notif = r; S.notifSeq = r.seq; perbaruiBell(); if (S.notifBuka) renderNotif(); }\nfunction perbaruiBell() {\n  const b = document.getElementById('bellBtn'); if (!b) return;\n  const n = S.notif ? S.notif.baru : 0, c = b.querySelector('.bcnt');\n  c.hidden = !n; c.textContent = n > 99 ? '99+' : n; b.setAttribute('aria-label', 'Notifikasi' + (n ? ', ' + n + ' belum dibaca' : ''));\n}\nfunction bukaTutupNotif(e) { if (e) e.stopPropagation(); S.notifBuka = !S.notifBuka; renderNotif(); if (S.notifBuka) muatNotif(); }\nfunction renderNotif() {\n  let p = document.getElementById('notifPanel');\n  if (!S.notifBuka) { if (p) { p.classList.remove('open'); setTimeout(() => { if (!S.notifBuka && p.isConnected) p.remove(); }, 300); } return; }\n  if (!p) { p = document.createElement('div'); p.id = 'notifPanel'; p.className = 'notif'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Notifikasi'); p.style.position = 'fixed'; p.style.zIndex = 55; document.body.appendChild(p); p.onclick = e => e.stopPropagation(); requestAnimationFrame(() => p.classList.add('open')); }\n  const L = S.notif ? S.notif.list : null, list = (L || []).filter(n => S.notifF === 'semua' || !n.Dibaca);\n  p.innerHTML = `<div class=\"notif-h\"><b>Notifikasi</b>${S.notif && S.notif.baru ? `<span class=\"pill p-crit\" style=\"margin-left:8px\">${S.notif.baru} baru</span>` : ''}<span class=\"sp\"></span>\n    <div class=\"seg\" role=\"group\" aria-label=\"Saring\">${[['semua', 'Semua'], ['baru', 'Belum dibaca']].map(([v, l]) => `<button data-nf=\"${v}\" class=\"${S.notifF === v ? 'on' : ''}\">${l}</button>`).join('')}</div></div>\n   <div style=\"max-height:min(560px,calc(100vh - 160px));overflow:auto\">${L === null ? '<div class=\"loading\" style=\"padding:24px\"><div class=\"spinner\"></div>Memuat…</div>'\n     : list.length ? list.map(notifItem).join('') : `<div class=\"muted\" style=\"padding:24px;text-align:center;font-size:13px\">${S.notifF === 'baru' ? 'Semua sudah dibaca.' : 'Belum ada notifikasi.'}</div>`}</div>\n   <div class=\"notif-h\" style=\"border-top:1px solid var(--line);border-bottom:0;gap:8px\"><button class=\"btn sm\" id=\"nBacaSemua\" ${S.notif && S.notif.baru ? '' : 'disabled'}>Tandai semua sudah dibaca</button><span class=\"sp\"></span><span class=\"muted\" style=\"font-size:12px\">30 hari terakhir</span></div>`;\n  p.querySelectorAll('[data-nf]').forEach(b => b.onclick = () => { S.notifF = b.dataset.nf; renderNotif(); });\n  p.querySelector('#nBacaSemua').onclick = async () => { try { pakaiNotif(await call('notif.baca', { semua: true })); } catch (e) { gagal(e); } };\n  p.querySelectorAll('[data-nid]').forEach(el => el.onclick = e => { if (e.target.closest('button')) return; bukaNotif(cariNotif(el.dataset.nid)); });\n  p.querySelectorAll('[data-nact]').forEach(b => b.onclick = e => { e.stopPropagation(); const [id, a] = b.dataset.nact.split('|'); aksiNotif(cariNotif(id), a); });\n}\nconst cariNotif = id => (S.notif && S.notif.list || []).find(n => n.NotifID === id);\nfunction notifItem(n) {\n  const m = NOTIF_IC[n.Jenis] || ['dim', '•'], d = n.Data || {};\n  const tombol = aksiNotifHtml(n);\n  return `<div class=\"notif-i ${n.Dibaca ? 'read' : 'new'}\" data-nid=\"${esc(n.NotifID)}\" tabindex=\"0\" role=\"button\" style=\"${n.Dibaca ? '' : 'background:var(--accent-bg)'}\">\n    <span class=\"nic ${m[0]}\">${m[1]}</span><div style=\"min-width:0;flex:1\"><b>${esc(n.Judul)}</b><div style=\"overflow-wrap:anywhere\">${esc(n.Pesan)}</div>\n    <div class=\"w\">${esc(waktuPendek(n.Waktu))}${d.kids && d.kids.length > 1 ? ' · ' + d.kids.length + ' kontrak' : ''}</div>${tombol ? `<div class=\"row\" style=\"margin-top:8px;gap:6px\">${tombol}</div>` : ''}</div></div>`;\n}\nfunction aksiNotifHtml(n) {\n  const d = n.Data || {}, id = n.NotifID, boleh = can('kontrak.update'), b = (a, l, pri) => `<button class=\"btn sm ${pri ? 'pri' : ''}\" data-nact=\"${id}|${a}\">${l}</button>`;\n  if (n.Jenis === 'DATA_BERUBAH' && boleh) return b('SALIN', 'Salin ke SKM', 1) + b('TIDAK', 'Tidak perlu');\n  if (n.Jenis === 'KEMBALI_FF' && boleh) return b('BUKA', 'Buka kembali…', 1) + b('TETAP_CLOSE', 'Tetap CLOSE…');\n  if (n.Jenis === 'PINDAH_UIC' && boleh) return b('IKUTI', 'Ikuti sheet' + (d.saran ? ' (UIC ' + esc(d.saran) + ')' : '') + '…', 1) + b('TETAP_FF', 'Tetap FF');\n  if (n.Jenis === 'MODE_CEK' && can('target.kelola')) return b('MODE_UPDATE', 'Ganti ke Update', 1);\n  return '';\n}\nasync function tandaiBaca(n) { if (!n || n.Dibaca) return; n.Dibaca = 'x'; if (S.notif) S.notif.baru = Math.max(0, S.notif.baru - 1); perbaruiBell(); try { pakaiNotif(await call('notif.baca', { ids: [n.NotifID] })); } catch (e) { /* abaikan */ } }\n/** Klik notif: buka kontrak (tab Sheet unit untuk notif dari sheet), halaman Google Sheet, Perlu Perhatian, atau Antrian. */\nfunction bukaNotif(n) {\n  if (!n) return;\n  tandaiBaca(n); S.notifBuka = false; renderNotif();\n  const d = n.Data || {}, sheet = ['DIUBAH_LUAR', 'PINDAH_UIC', 'KEMBALI_FF', 'DATA_BERUBAH'].indexOf(n.Jenis) >= 0;\n  if (n.Jenis === 'ANTRIAN_BARU') { go('antrian'); return; }\n  if (n.Jenis === 'RINGKASAN') { S.pMine = true; go('perhatian'); return; }\n  if (['SINKRON_ERROR', 'TAB_BERGANTI', 'MODE_CEK'].indexOf(n.Jenis) >= 0) { if (n.TargetID) { S.gsBuka = n.TargetID; store.set('skm-gs-buka', n.TargetID); } go(can('sinkron.jalankan') ? 'gsheet' : 'beranda'); return; }\n  const kid = n.KontrakID || (d.kids || [])[0];\n  if (!kid) return;\n  if (kontrak(kid)) { openDrawer(kid, d.kids && d.kids.length > 1 ? d.kids : null); if (sheet) { S.dtab = 'sheet'; renderDrawer(false, true); } }\n  else bukaLama(kid);\n}\nasync function putusNotif(n, pilih, catatan) {\n  try { pakaiNotif(await call('notif.putus', { id: n.NotifID, pilih, catatan: catatan || '' })); delete S.su[n.KontrakID]; S.sr = null; segarkanSheet(n.KontrakID); return true; }\n  catch (e) { modalGagal(e); return false; }\n}\n/** Nilai dari sheet → kontrak di SKM (lewat operasi biasa: tampil langsung, tersimpan di latar, tercatat di Riwayat). */\nfunction salinKeSkm(kid, f, v) {\n  if (!kontrak(kid)) { toast('Kontrak tidak ada di data aktif.', true); return false; }\n  if (f === 'NO_ORDER') return !!jalankanOp('order.daftar', kid, { teks: v });\n  let x = String(v).trim();\n  if (f === 'NILAI') { const r = KD.bacaRupiah(x); if (r.v === null || r.v === undefined || r.v === '') { toast('Nilai \"' + v + '\" tidak bisa dibaca sebagai rupiah.', true); return false; } x = String(r.v); }\n  if (f === 'TAHUN') { const m = x.match(/(19|20)\\d\\d/); if (!m) { toast('Tahun \"' + v + '\" tidak dikenali.', true); return false; } x = m[0]; }\n  return !!jalankanOp('kontrak.ubah', kid, { f: { [FIELD_SKM[f]]: x } });\n}\nfunction aksiNotif(n, a) {\n  if (!n) return;\n  const d = n.Data || {}, kid = n.KontrakID;\n  if (a === 'SALIN') { if (salinKeSkm(kid, d.field, d.v)) { putusNotif(n, 'SALIN'); toast(labelSheet(d.field) + ' ' + kid + ' disalin dari sheet.'); } return; }\n  if (a === 'TIDAK') { putusNotif(n, 'TIDAK').then(okk => okk && toast('Nilai SKM tetap. Muncul lagi hanya bila sheet berubah lagi.')); return; }\n  if (a === 'TETAP_FF') { putusNotif(n, 'TETAP_FF').then(okk => okk && toast(d.filter ? 'Kontrak tetap FF. Kolom penanda (' + (d.judulFilter || 'filter') + ') tidak diisi SKM: hubungi pemilik sheet.' : 'Kontrak tetap FF. SO-FF ditulis lagi pada Update berikutnya.')); return; }\n  if (a === 'MODE_UPDATE') { call('target.otomatis', { id: n.TargetID, mode: 'UPDATE' }).then(r => { if (S.gs) S.gs.targets = r.targets; toast('Sinkron otomatis kini Update (menulis).'); muatNotif(); }).catch(modalGagal); return; }\n  if (a === 'TETAP_CLOSE') {\n    modal('Kontrak tetap CLOSE?', `<div class=\"muted\">${esc(n.Pesan)}</div><label class=\"of\"><span>Keterangan (boleh kosong)</span><input class=\"inp\" id=\"ntKet\" maxlength=\"300\" placeholder=\"mis. dikonfirmasi PIC Mansol: salah ketik di sheet\"></label>\n      <div class=\"muted\" style=\"font-size:12.5px\">Notif ditutup. Muncul lagi hanya bila sel itu berubah lagi.</div>`,\n      [{ l: 'Batal' }, { l: 'Tetap CLOSE', pri: true, fn: dd => { putusNotif(n, 'TETAP_CLOSE', dd.querySelector('#ntKet').value.trim()); } }]);\n    return;\n  }\n  if (a === 'IKUTI') {\n    // semua UIC (juga yang nonaktif, mis. BILLCO) supaya nilai dari sheet bisa dipilih; saran dari sheet di paling atas\n    const semuaU = (D.ref.uic || []).slice().sort((a, b2) => (KD.bool(b2.Aktif) - KD.bool(a.Aktif)) || (Number(a.Urutan) - Number(b2.Urutan)));\n    const uic = semuaU.map(u => ({ Kode: u.Kode, Label: (u.Label || u.Kode) + (KD.bool(u.Aktif) ? '' : ' (nonaktif)') }));\n    if (d.saran && !uic.some(u => u.Kode === d.saran)) uic.unshift({ Kode: d.saran, Label: d.saran + ' (dari sheet)' });\n    if (!d.saran && d.now && !uic.some(u => u.Kode === d.now)) uic.unshift({ Kode: d.now, Label: d.now + ' (dari sheet, belum ada di daftar UIC)' });\n    modal('Ikuti sheet: kontrak pindah unit?', `<div class=\"muted\">${esc(n.Pesan)}</div>\n      <label class=\"of\"><span>UIC kontrak di SKM</span><select class=\"inp\" id=\"niU\">${opsi(uic.map(u => [u.Kode, u.Label || u.Kode]), d.saran || '', '— pilih UIC —')}</select><small>Kontrak tetap OPEN dan tetap tersimpan di SKM, tapi keluar dari Perlu Perhatian FF.</small></label>\n      <label class=\"of\"><span>Keterangan (wajib)</span><input class=\"inp\" id=\"niKet\" maxlength=\"300\" placeholder=\"mis. dikonfirmasi PIC Mansol 02/12: pindah ke COMM-ENS\"></label>`,\n      [{ l: 'Batal' }, { l: 'Ikuti sheet', pri: true, fn: dd => {\n        const u = dd.querySelector('#niU').value, ket = dd.querySelector('#niKet').value.trim();\n        if (!u) { toast('Pilih UIC.'); return false; } if (!ket) { toast('Keterangan wajib diisi.'); return false; }\n        if (kontrak(kid) && !jalankanOp('kontrak.ubah', kid, { f: { UIC: u } })) return false;\n        putusNotif(n, 'IKUTI', ket + ' · UIC → ' + u); toast(`UIC ${kid} → ${u}.`);\n      } }]);\n    return;\n  }\n  if (a === 'BUKA') {\n    S.notifBuka = false; renderNotif(); tandaiBaca(n);\n    const b = kontrak(kid);\n    if (b && KD.bool(b.k.Arsip)) { openDrawer(kid); bukaArsipModal(b); return; }\n    if (b) { openDrawer(kid); kendalaModal(b); toast('Pilih kendala pemicu reopen dan isi keterangan hasil konfirmasi.'); }\n    else { bukaLama(kid); toast('Kontrak dari arsip: klik \"Buka kembali (reopen)\" lalu isi keterangan hasil konfirmasi.'); }\n  }\n}\ndocument.addEventListener('click', () => { if (S.notifBuka) { S.notifBuka = false; renderNotif(); } });\n\n/* ---------------- tab Sheet unit (detail kontrak) ---------------- */\nasync function muatSheetKontrak(kid, paksa) {\n  if (!paksa && S.su[kid] && Date.now() - S.su[kid].t < 60000) return;\n  try { const r = await call('sheet.kontrak', { kid }); S.su[kid] = Object.assign(r, { t: Date.now() }); }\n  catch (e) { S.su[kid] = { posisi: [], notif: [], push: [], targets: [], putus: {}, gagal: e.pesan || String(e), t: Date.now() }; }\n  segarkanSheet(kid);\n}\nfunction segarkanSheet(kid) { if (S.drawer === kid && S.dtab === 'sheet') { const body = document.getElementById('dbody'), b = bundleDrawer(); if (body && b) { body.innerHTML = dSheet(b); bindSheetTab(b); } } }\nconst ST_SHEET = { TULIS: ['p-acc', 'akan ditulis'], SAMA: ['p-ok', 'sama'], LUAR: ['p-warn', 'diubah di luar'], SELESAI: ['p-ok', 'CLOSE · tidak ditulis lagi'], ARSIP_DITULIS: ['p-dim', 'diarsipkan · tidak ditulis lagi'], FORMULA: ['p-crit', 'berisi rumus'], TIDAK_ADA: ['p-dim', 'tidak tersedia di sheet'], TANPA_TERJEMAH: ['p-crit', 'belum ada terjemahan'], ARSIP: ['p-dim', 'kontrak lama (arsip)'] };\nfunction dSheet(b) {\n  const k = b.k, kid = k.KontrakID, x = S.su[kid];\n  if (!x) return '<div class=\"loading\"><div class=\"spinner\"></div>Memuat data sheet unit…</div>';\n  if (x.gagal) return `<div class=\"note crit\">${ic('warn', 's')}<span class=\"tx\">${esc(x.gagal)}</span></div>`;\n  const lama = !!(S.lama && S.lama.bundle), boleh = can('kontrak.update') && !lama && !KD.bool(k.Arsip), notifF = f => x.notif.find(n => n.Jenis === 'DATA_BERUBAH' && (n.Data || {}).field === f);\n  const kirim = can('sinkron.jalankan') && !lama && x.posisi.some(p => (S.gs ? S.gs.targets : D.targets || []).some(t => t.TargetID === p.TargetID));\n  const tidakAda = (x.targets || []).filter(t => !x.posisi.some(p => p.TargetID === t.TargetID));\n  const lain = x.notif.filter(n => n.Jenis === 'KEMBALI_FF' || n.Jenis === 'PINDAH_UIC');\n  // posisi & kolom yang diisi SKM\n  const pos = x.posisi.length ? `<div class=\"tbl-wrap\"><table class=\"t\" style=\"font-size:12.5px\"><thead><tr><th>Sheet · tab</th><th>Baris</th><th>Kolom</th><th>Di sheet sekarang</th><th>Dari SKM</th><th>Status</th></tr></thead><tbody>\n    ${x.posisi.map(p => { const fs = Object.keys(p.d.t || {}); if (!fs.length) fs.push('');\n      return fs.map((f, i) => { const v = (p.d.t || {})[f] || ['', '', p.d.s], st = ST_SHEET[v[2]] || ['p-dim', String(v[2] || '—').toLowerCase()], nl = x.notif.find(n => n.TargetID === p.TargetID && (n.Data || {}).field === f && (n.Jenis === 'DIUBAH_LUAR' || n.Jenis === 'PINDAH_UIC'));\n        const pel = nl ? (String(nl.Pesan).match(/(oleh [^·]+· [\\d\\/ :]+|pelaku tidak tercatat[^.]*)/) || [])[1] : '';\n        return `<tr>${i === 0 ? `<td rowspan=\"${fs.length}\"><b>${esc(p.Nama)}</b><div class=\"muted\" style=\"font-size:12px\">${esc(p.Tab)} · cek ${esc(waktuPendek(p.Waktu))}</div></td><td rowspan=\"${fs.length}\" class=\"tnum\">${p.Baris.map(esc).join(', ')}</td>` : ''}\n          <td>${f ? esc(labelSheet(f)) + (p.d.h && p.d.h[f] ? ` <span class=\"mono dim\">· ${esc(p.d.h[f])}</span>` : '') : '—'}</td><td class=\"mono\" style=\"font-size:11.5px\">${esc(v[0]) || '<span class=\"dim\">(kosong)</span>'}</td><td class=\"mono\" style=\"font-size:11.5px\">${v[2] === 'ARSIP' ? '—' : esc(v[1]) || '<span class=\"dim\">(kosong)</span>'}</td>\n          <td><span class=\"pill ${st[0]}\">${st[1]}</span>${pel ? `<div class=\"muted\" style=\"font-size:11.5px;margin-top:2px\">${esc(pel)}</div>` : ''}</td></tr>`; }).join(''); }).join('')}\n    ${tidakAda.map(t => `<tr><td><b>${esc(t.Nama)}</b></td><td colspan=\"5\" class=\"muted\">belum ditemukan di sheet ini${t.TerakhirCek ? '' : ' (belum pernah dicek)'}</td></tr>`).join('')}</tbody></table></div>`\n    : `<div class=\"note warn\" style=\"font-size:12.5px\">${ic('warn', 's')}<span class=\"tx\">Belum ditemukan di sheet unit mana pun (dari Cek terakhir). Biasanya penulisan nomor berbeda → aliaskan dari Antrian, atau sheet belum dicek.</span></div>`;\n  const adaLuar = x.posisi.some(p => Object.keys(p.d.t || {}).some(f => p.d.t[f][2] === 'LUAR'));\n  // data kontrak dari sheet\n  const fields = Object.keys(FIELD_SKM).filter(f => x.posisi.some(p => p.d.b && p.d.b[f] !== undefined));\n  const skmNilai = f => f === 'NO_ORDER' ? KD.hidup(b.order).map(o => o.NoOrder).join(', ') || (KD.bool(k.SOBelum) ? '' : '') : String(k[FIELD_SKM[f]] || '');\n  const sama = (f, a, c) => { if (f === 'NILAI') { const p = KD.bacaRupiah(a).v, q = KD.bacaRupiah(c).v; if (p !== null && p !== '' && q !== null && q !== '' && p !== undefined && q !== undefined) return Math.abs(p - q) < 1; }\n    if (f === 'NO_ORDER') { const st2 = v => KD.pecahNomor(v).map(z => KD.normKey(z.replace(/^(SO|MI)\\b[\\s:.\\-]*/i, ''))).sort().join(','); return st2(a) === st2(c); }\n    return String(a).replace(/\\s+/g, ' ').trim().toUpperCase() === String(c).replace(/\\s+/g, ' ').trim().toUpperCase(); };\n  const rowsData = fields.map(f => {\n    const skm = skmNilai(f), nil = x.posisi.map(p => (p.d.b || {})[f]), nn = notifF(f), isi = nil.filter(v => v !== undefined && String(v).trim());\n    const v0 = nn ? nn.Data.v : isi[0], semuaSama = isi.every(v => sama(f, v, skm));\n    let cls = '', ket = '', akt = '';\n    if (nn) { cls = 'beda'; ket = `sebelumnya \"${esc(nn.Data.dulu)}\"`; akt = boleh ? `<button class=\"btn sm pri\" data-ssalin=\"${f}|${nn.NotifID}\">Salin ke SKM</button> <button class=\"btn sm\" data-stidak=\"${nn.NotifID}\">Tidak perlu</button>` : ''; }\n    else if (!String(skm).trim() && isi.length) { cls = 'saran'; ket = 'SKM kosong, sheet terisi'; akt = boleh ? `<button class=\"btn sm ton\" data-ssalin=\"${f}|\">Salin ke SKM</button>` : ''; }\n    else if (!isi.length || semuaSama) { ket = ''; akt = '<span class=\"pill p-ok\">sama</span>'; }\n    else { ket = 'beda sejak awal (tanpa notif)'; akt = boleh ? `<button class=\"btn sm\" data-ssalin=\"${f}|\">Salin ke SKM</button>` : ''; }\n    return `<tr class=\"${cls}\" data-sv=\"${f}\" data-svv=\"${esc(v0 || '')}\"><td><b>${esc(LABEL_SHEET[f])}</b></td><td>${f === 'NILAI' && skm ? rp(skm) : esc(skm) || '<span class=\"dim\">' + (f === 'NO_ORDER' && KD.bool(k.SOBelum) ? 'belum ditemukan' : '(kosong)') + '</span>'}</td>\n      ${x.posisi.map((p, i) => `<td>${nil[i] === undefined ? '<span class=\"dim\">–</span>' : esc(nil[i]) || '<span class=\"dim\">(kosong)</span>'}</td>`).join('')}<td class=\"muted\" style=\"font-size:12px\">${ket}</td><td style=\"white-space:nowrap;text-align:right\">${akt}</td></tr>`;\n  }).join('');\n  const info = {}; x.posisi.forEach(p => Object.keys(p.d.b || {}).forEach(f => { if (FIELD_SKM[f] || !String(p.d.b[f]).trim()) return; (info[f] = info[f] || []).push(p.Nama + ': ' + p.d.b[f]); }));\n  return `${lain.map(n => `<div class=\"note warn\" style=\"margin-bottom:10px\">${ic('warn', 's')}<span class=\"tx\"><b>${esc(n.Judul)}.</b> ${esc(n.Pesan)}${boleh ? `<span class=\"row\" style=\"margin-top:8px;gap:6px\">${aksiNotifHtml(n).replace(/data-nact/g, 'data-snact')}</span>` : ''}</span></div>`).join('')}\n   <div class=\"sec\"><div class=\"row\"><h3 style=\"margin:0\">Posisi di sheet unit</h3><span class=\"sp\"></span>${kirim ? `<button class=\"btn sm pri\" id=\"sKirim\">${ic('up2', 's')}Kirim ke sheet sekarang</button>` : ''}<button class=\"iconbtn\" id=\"sMuat\" aria-label=\"Muat ulang\" title=\"Muat ulang\">${ic('sync', 's')}</button></div>\n    ${kirim ? '<div class=\"muted\" style=\"font-size:12px;margin:4px 0 8px\">Kirim ke sheet sekarang = Update hanya untuk kontrak ini, di semua sheet tempat ia muncul. Sel yang diubah di luar SKM tetap tidak ditimpa.</div>' : ''}\n    ${pos}${adaLuar ? `<div class=\"note warn\" style=\"font-size:12.5px;margin-top:8px\">${ic('warn', 's')}<span class=\"tx\">Sel yang diubah di luar SKM dibiarkan. Begitu tahap/kendala/Update detil kontrak ini berubah di SKM, nilai baru ditulis lagi (update FF menang).</span></div>` : ''}</div>\n   ${fields.length ? `<div class=\"sec\" style=\"margin-top:16px\"><h3 style=\"margin:0 0 6px\">Data kontrak dari sheet</h3><div class=\"muted\" style=\"font-size:12px;margin-bottom:8px\">Data SKM dianggap tetap. Bila isi sheet berubah dibanding Cek sebelumnya, PIC dapat notifikasi. Tidak ada yang ditimpa otomatis.</div>\n    <div class=\"tbl-wrap\"><table class=\"t sdata\" style=\"font-size:12.5px\"><thead><tr><th>Field</th><th>SKM</th>${x.posisi.map(p => `<th>${esc(p.Nama)}</th>`).join('')}<th></th><th></th></tr></thead><tbody>${rowsData}</tbody></table></div></div>` : ''}\n   ${Object.keys(info).length ? `<div class=\"sec\" style=\"margin-top:16px\"><h3 style=\"margin:0 0 6px\">Info tambahan dari sheet</h3><dl class=\"kv\" style=\"font-size:12.5px\">${Object.keys(info).map(f => `<dt>${esc(labelSheet(f))}</dt><dd>${info[f].map(esc).join('<br>')}</dd>`).join('')}</dl></div>` : ''}\n   <div class=\"sec\" style=\"margin-top:16px\"><h3 style=\"margin:0 0 6px\">Riwayat tulis SKM di sheet unit <small class=\"muted\">bulan ini &amp; lalu</small></h3>${x.push.length ? `<div class=\"tbl-wrap\"><table class=\"t\" style=\"font-size:12px\"><thead><tr><th>Waktu</th><th>Sheet · baris</th><th>Kolom</th><th>Oleh</th><th>Lama → baru</th></tr></thead><tbody>\n     ${x.push.map(r => `<tr><td class=\"tnum\">${esc(waktuPendek(r.Waktu))}</td><td>${esc(x.nama[r.TargetID] || r.TargetID)} · ${esc(r.Baris)}</td><td>${esc(labelSheet(r.Field))}</td><td>${r.Oleh === 'otomatis' ? '<span class=\"pill p-dim\">otomatis</span>' : esc(namaUser(r.Oleh))}</td><td class=\"mono\" style=\"font-size:11px\"><span class=\"diff-old\">${esc(r.NilaiLama) || '(kosong)'}</span> → <span class=\"diff-new\">${esc(r.NilaiBaru) || '(kosong)'}</span></td></tr>`).join('')}</tbody></table></div>` : '<div class=\"muted\" style=\"font-size:12.5px\">Belum ada.</div>'}</div>`;\n}\nfunction bindSheetTab(b) {\n  const root = document.getElementById('sheet-root'), kid = b.k.KontrakID, x = S.su[kid] || { notif: [] }, q = s => root.querySelectorAll(s);\n  const m = root.querySelector('#sMuat'); if (m) m.onclick = () => { delete S.su[kid]; segarkanSheet(kid); muatSheetKontrak(kid, true); };\n  q('[data-ssalin]').forEach(bt => bt.onclick = () => { const [f, nid] = bt.dataset.ssalin.split('|'), tr = bt.closest('tr'), v = tr.dataset.svv;\n    if (!salinKeSkm(kid, f, v)) return; toast(LABEL_SHEET[f] + ' disalin dari sheet: ' + v);\n    const n = nid && x.notif.find(z => z.NotifID === nid); if (n) putusNotif(n, 'SALIN'); else segarkanSheet(kid); });\n  q('[data-stidak]').forEach(bt => bt.onclick = () => { const n = x.notif.find(z => z.NotifID === bt.dataset.stidak); if (n) putusNotif(n, 'TIDAK').then(okk => okk && toast('Nilai SKM tetap.')); });\n  q('[data-snact]').forEach(bt => bt.onclick = () => { const [id, a] = bt.dataset.snact.split('|'); aksiNotif(x.notif.find(z => z.NotifID === id) || cariNotif(id), a); });\n  const kr = root.querySelector('#sKirim'); if (kr) kr.onclick = async () => {\n    if (D.antre.some(a => a.kid === kid)) { toast('Tunggu perubahan kontrak ini tersimpan dulu.'); return; }\n    busy(kr, true, 'Mengirim…'); const hasil = [];\n    for (const p of x.posisi) { try { const r = await call('target.update', { id: p.TargetID, kid }); hasil.push(p.Nama + ': ' + (r.ditahan ? 'ditahan (' + (r.alarm[0] || {}).j + ')' : r.batalTulis ? 'dibatalkan' : r.ditulis + ' sel')); } catch (e) { hasil.push(p.Nama + ': ' + (e.pesan || e)); } }\n    busy(kr, false); toast('Kirim ke sheet: ' + hasil.join(' · ')); muatSheetKontrak(kid, true); };\n}\n\n/* ---------------- Perlu Perhatian: dari sheet unit ---------------- */\nasync function muatSheetRingkas(paksa) {\n  if (!paksa && S.sr && Date.now() - S.srT < 60000) return;\n  try { S.sr = await call('sheet.ringkas'); S.srT = Date.now(); if (S.page === 'perhatian') segarkanTampilan(); perbaruiBadge(); } catch (e) { /* abaikan */ }\n}\nfunction dilengkapiItems(milikSaya) {\n  if (!S.sr) return [];\n  const it = [];\n  kontrakAktif().filter(b => b.k.StatusKontrak === 'OPEN' && (!milikSaya || b.k.PIC === S.me.alias)).forEach(b => {\n    const per = S.sr.per[b.k.KontrakID]; if (!per) return;\n    KD.fieldKurang(b, D.cfg).forEach(w => { const f = WAJIB_KE_SHEET[w], xs = f && per[f]; if (!xs || !xs.length) return;\n      const beda = new Set(xs.map(z => String(z[0]).trim().toUpperCase())).size > 1;\n      it.push({ b, f, v: xs[0][0], dari: xs.map(z => z[1] + ' baris ' + z[2]).join(' · '), beda }); });\n  });\n  return it;\n}\nfunction berubahItems(milikSaya) { return S.sr ? S.sr.berubah.filter(n => { const b = kontrak(n.KontrakID); return b && (!milikSaya || b.k.PIC === S.me.alias); }) : []; }\nfunction sheetPerhatian() {\n  if (!S.sr) return `<div class=\"card\" style=\"opacity:.7\"><h2>Data dari sheet unit<span class=\"sp\"></span><span class=\"bspin\"></span></h2><div class=\"muted\" style=\"font-size:13px\">Memuat…</div></div>`;\n  const br = berubahItems(S.pMine), dl = dilengkapiItems(S.pMine), MAKS = 50;\n  return `<div class=\"card\"><h2><span style=\"width:10px;height:10px;border-radius:50%;background:var(--warn);box-shadow:0 0 10px var(--warn);flex:none\"></span>Data kontrak berubah di sheet<span class=\"sp\"></span><span class=\"pill p-dim tnum\">${br.length}</span></h2>\n    <div style=\"display:flex;flex-direction:column;gap:8px\">${br.slice(0, MAKS).map(n => `<div class=\"attn\" data-pk=\"${esc(n.KontrakID)}\" tabindex=\"0\" role=\"button\"><span class=\"bar\" style=\"background:var(--warn)\"></span><div style=\"min-width:0;flex:1\"><span class=\"mono\" style=\"font-size:11.5px\">${esc((kontrak(n.KontrakID) || { k: {} }).k.NoKontrak || n.KontrakID)}</span><div class=\"muted\" style=\"font-size:12.5px\">${esc(n.Pesan)}</div></div>\n      ${can('kontrak.update') ? `<div class=\"row\" style=\"gap:6px;flex:none\"><button class=\"btn sm pri\" data-pnact=\"${n.NotifID}|SALIN\">Salin ke SKM</button><button class=\"btn sm\" data-pnact=\"${n.NotifID}|TIDAK\">Tidak perlu</button></div>` : ''}</div>`).join('') || '<div class=\"muted\" style=\"font-size:13px\">Tidak ada.</div>'}</div></div>\n   <div class=\"card\"><h2><span style=\"width:10px;height:10px;border-radius:50%;background:var(--info);box-shadow:0 0 10px var(--info);flex:none\"></span>Bisa dilengkapi dari sheet<span class=\"sp\"></span><span class=\"pill p-dim tnum\">${dl.length}</span></h2>\n    ${dl.length && can('kontrak.update') ? `<div class=\"row\"><label class=\"row\" style=\"gap:6px;font-size:12.5px\"><input type=\"checkbox\" class=\"chk\" id=\"pdlAll\" checked>Pilih semua</label><span class=\"sp\"></span><button class=\"btn sm pri\" id=\"pdlSalin\">Salin ke SKM untuk yang dicentang</button></div>` : ''}\n    <div style=\"display:flex;flex-direction:column;gap:8px\">${dl.slice(0, MAKS).map((x, i) => `<div class=\"attn\" data-pk=\"${esc(x.b.k.KontrakID)}\" tabindex=\"0\" role=\"button\"><span class=\"bar\" style=\"background:var(--info)\"></span>${can('kontrak.update') ? `<input type=\"checkbox\" class=\"chk\" data-pdl=\"${i}\" ${x.beda ? '' : 'checked'} aria-label=\"Pilih\" style=\"flex:none;margin-top:3px\">` : ''}\n      <div style=\"min-width:0;flex:1\"><span class=\"mono\" style=\"font-size:11.5px\">${esc(x.b.k.NoKontrak)}</span><div><b>${esc(LABEL_SHEET[x.f])}</b>: <span class=\"mono\">${esc(x.v)}</span>${x.beda ? ' <span class=\"pill p-warn\">beda antar-sheet</span>' : ''}</div><div class=\"muted\" style=\"font-size:12px\">${esc(x.dari)}</div></div></div>`).join('') || '<div class=\"muted\" style=\"font-size:13px\">Tidak ada.</div>'}\n    ${dl.length ? '<div class=\"muted\" style=\"font-size:12px\">Nilai yang berbeda antar-sheet tidak dicentang otomatis; buka kontraknya untuk memilih.</div>' : ''}</div></div>`;\n}\nfunction bindSheetPerhatian() {\n  const $$c = s => document.querySelectorAll('#content ' + s);\n  $$c('[data-pnact]').forEach(b => b.onclick = e => { e.stopPropagation(); const [id, a] = b.dataset.pnact.split('|'), n = (S.sr.berubah || []).find(z => z.NotifID === id); if (n) aksiNotif(n, a); });\n  $$c('[data-pdl]').forEach(c => c.onclick = e => e.stopPropagation());\n  const all = document.getElementById('pdlAll'); if (all) all.onchange = () => $$c('[data-pdl]').forEach(c => { c.checked = all.checked; });\n  const s = document.getElementById('pdlSalin'); if (s) s.onclick = () => {\n    const dl = dilengkapiItems(S.pMine), pilih = [...$$c('[data-pdl]')].filter(c => c.checked).map(c => dl[+c.dataset.pdl]).filter(Boolean);\n    if (!pilih.length) { toast('Belum ada yang dicentang.'); return; }\n    let n = 0; pilih.forEach(x => { if (salinKeSkm(x.b.k.KontrakID, x.f, x.v)) n++; });\n    toast(n + ' nilai disalin dari sheet ke SKM.'); segarkanTampilan(); perbaruiBadge();\n  };\n}\n\n/* ---------------- halaman Google Sheet: sinkron otomatis ---------------- */\nconst MODE_OTO = [['UPDATE', 'Update'], ['CEK', 'Cek saja'], ['MATI', 'Mati']];\nfunction otomatisKartu(G) {\n  const o = G.otomatis || {}, t = o.terakhir, kelola = can('target.kelola');\n  const berikut = (() => { if (!o.aktif) return 'mati'; if (!t || !t.waktu) return '±15 menit lagi'; const d = new Date(t.waktu.replace(' ', 'T')); d.setMinutes(d.getMinutes() + 15); return '±' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); })();\n  const ringkas = t ? (t.catatan ? t.catatan : `${t.dicek || 0} sheet dicek, ${t.diupdate || 0} di-update, ${t.sel || 0} sel${t.ms ? ', ' + dtk(t.ms) : ''}`) : 'belum pernah jalan';\n  return `<div class=\"card\"><div class=\"row\" style=\"align-items:center\"><h2 style=\"margin:0\">Sinkron otomatis</h2>\n    <label class=\"sw ${o.aktif ? '' : 'off'}\" style=\"cursor:${kelola ? 'pointer' : 'default'}\"><input type=\"checkbox\" id=\"otoAktif\" ${o.aktif ? 'checked' : ''} ${kelola ? '' : 'disabled'} hidden><i></i>${o.aktif ? 'Aktif' : 'Mati'}</label><span class=\"sp\"></span>\n    <span class=\"muted\" style=\"font-size:12.5px\">berikutnya <b>${esc(o.aktif && o.dalamJam ? berikut : o.aktif ? 'saat jam aktif' : '—')}</b> · jam aktif ${esc(String(o.jam || '').replace('-', '–'))}${o.hari === 'KERJA' ? ' Senin–Jumat' : ''} · terakhir ${esc(t ? waktuPendek(t.waktu) : '—')} (${esc(ringkas)})</span></div>\n   ${o.pemicu === false ? `<div class=\"note warn\">${ic('warn', 's')}<span class=\"tx\">Pemicu 15 menit belum terpasang. Jalankan <span class=\"mono\">setup()</span> sekali di editor Apps Script${kelola ? ', atau klik <b>Pasang pemicu</b>' : ''}.</span>${kelola ? '<button class=\"btn sm\" id=\"otoPasang\">Pasang pemicu</button>' : ''}</div>` : ''}\n   <div class=\"grid g3\" style=\"gap:16px;margin-top:4px\">\n    <div class=\"otob\"><b>Jam aktif</b><select class=\"inp\" id=\"otoJam\" aria-label=\"Jam aktif\" ${kelola ? '' : 'disabled'}>${opsi([['07:00-20:00', '07:00–20:00'], ['06:00-21:00', '06:00–21:00'], ['00:00-23:59', '24 jam']].concat([[o.jam, String(o.jam).replace('-', '–')]]).filter((x, i, a) => a.findIndex(y => y[0] === x[0]) === i), o.jam)}</select>\n     <select class=\"inp\" id=\"otoHari\" aria-label=\"Hari aktif\" ${kelola ? '' : 'disabled'}>${opsi([['SETIAP', 'setiap hari'], ['KERJA', 'Senin–Jumat']], o.hari)}</select><small class=\"muted\" style=\"color:var(--dim)\">Di luar jam ini tidak ada yang dijalankan.</small></div>\n    <div class=\"otob\"><b>Kapan sheet diproses</b><small>Tiap 15 menit, <b>hanya bila ada yang berubah</b>: data kontrak di SKM, edit baru di sheet (pencatat edit), atau status error. Tetap dicek minimal <b>tiap 6 jam</b> untuk menemukan nomor baru & perubahan data.</small></div>\n    <div class=\"otob\"><b>Yang menjalankan</b><small>Pemicu waktu di akun FF; di riwayat tercatat <span class=\"pill p-dim\">otomatis</span>. Cek/Update manual tetap bisa kapan saja, apa pun modenya.</small>\n     ${kelola ? `<button class=\"btn sm\" id=\"otoJalan\" style=\"align-self:flex-start;margin-top:6px\">${ic('sync', 's')}Jalankan putaran sekarang</button>` : ''}</div></div>\n   ${t && t.sheet && t.sheet.length ? `<div class=\"muted\" style=\"font-size:12px\">Putaran terakhir: ${t.sheet.map(x => `${esc(x.nama)} <b>${esc({ CEK: 'dicek', UPDATE: 'di-update' + (x.sel ? ' (' + x.sel + ' sel)' : ''), LEWAT: 'tidak ada perubahan', NANTI: 'putaran berikutnya', GAGAL: 'gagal', DITAHAN: 'ditahan' }[x.st] || x.st)}</b>`).join(' · ')}</div>` : ''}</div>`;\n}\n/** Dropdown kolom filter FF: judul dari Cek terakhir, yang mirip pilihan sekarang di atas (tanggal terbaru dulu). */\nfunction opsiFilter(t) {\n  let js = []; try { js = JSON.parse(t.DaftarJudul || '[]'); } catch (e) { js = []; }\n  js = js.filter((x, i) => x && js.indexOf(x) === i);\n  const akar = s => String(s || '').replace(/[\\d\\/\\-.\\s]+$/, '').trim().toUpperCase(), tgl = s => { const m = String(s).match(/(\\d{1,2})[\\/\\-.](\\d{1,2})(?:[\\/\\-.](\\d{2,4}))?\\s*$/); return m ? (m[3] ? +String(m[3]).slice(-2) : 0) * 10000 + +m[2] * 100 + +m[1] : -1; };\n  const a = akar(t.FilterJudul), mirip = js.filter(x => a && akar(x) === a).sort((p, q) => tgl(q) - tgl(p)), lain = js.filter(x => mirip.indexOf(x) < 0);\n  if (t.FilterJudul && js.indexOf(t.FilterJudul) < 0) mirip.unshift(t.FilterJudul);\n  return `<option value=\"\">— tanpa filter —</option>${mirip.length ? `<optgroup label=\"Mirip\">${mirip.map(x => `<option ${x === t.FilterJudul ? 'selected' : ''}>${esc(x)}</option>`).join('')}</optgroup>` : ''}${lain.length ? `<optgroup label=\"Kolom lain\">${lain.map(x => `<option ${x === t.FilterJudul ? 'selected' : ''}>${esc(x)}</option>`).join('')}</optgroup>` : ''}`;\n}\nfunction bindOtomatis() {\n  const q = s => document.querySelector('#content ' + s), kirim = async p => { try { const r = await call('otomatis.atur', p); S.gs.otomatis = r.otomatis; renderGs(); toast('Pengaturan sinkron otomatis disimpan.'); } catch (e) { modalGagal(e); renderGs(); } };\n  const a = q('#otoAktif'); if (a && !a.disabled) a.closest('label').onclick = e => { e.preventDefault(); kirim({ aktif: !S.gs.otomatis.aktif }); };\n  const j = q('#otoJam'); if (j) j.onchange = () => kirim({ jam: j.value });\n  const h = q('#otoHari'); if (h) h.onchange = () => kirim({ hari: h.value });\n  const p = q('#otoPasang'); if (p) p.onclick = () => kirim({});\n  const jl = q('#otoJalan'); if (jl) jl.onclick = async () => { busy(jl, true, 'Berjalan…'); try { const r = await call('otomatis.jalankan'); S.gs.otomatis = r.otomatis; S.gs.targets = r.targets; await muatGs(); toast('Putaran selesai: ' + ((r.hasil && r.hasil.sheet) || []).map(x => x.nama + ' ' + x.st.toLowerCase()).join(', ')); muatNotif(); } catch (e) { modalGagal(e); } finally { renderGs(); } };\n  document.querySelectorAll('#content [data-gmode]').forEach(s => { s.onclick = e => e.stopPropagation(); s.onchange = async () => { try { const r = await call('target.otomatis', { id: s.dataset.gmode, mode: s.value }); S.gs.targets = r.targets; renderGs(); toast(s.value === 'UPDATE' ? 'Otomatis: Update (menulis ke sheet).' : s.value === 'CEK' ? 'Otomatis: Cek saja (tidak menulis).' : 'Otomatis mati untuk sheet ini; manual tetap bisa.'); muatNotif(); } catch (e) { modalGagal(e); renderGs(); } }; });\n  document.querySelectorAll('#content [data-gfilter]').forEach(s => { s.onclick = e => e.stopPropagation(); s.onchange = () => pratinjauFilter(s.dataset.gfilter, s.value); });\n}\nasync function pratinjauFilter(id, judul) {\n  const t = S.gs.targets.find(x => x.TargetID === id), lp = layarProgres('Pratinjau filter ' + t.Nama, ['Cek saja dengan kolom filter \"' + (judul || 'tanpa filter') + '\" (tidak menulis)']);\n  lp.langkah(0); let r;\n  try { r = await call('target.cek', { id, konfig: { target: { FilterJudul: judul, FilterTeks: t.FilterTeks || 'FF' } } }); } catch (e) { lp.selesai(); modalGagal(e); renderGs(); return; }\n  lp.selesai();\n  const n = r.n || {};\n  modal('Simpan kolom filter FF?', `<div>Dengan kolom <b>${esc(judul || '— tanpa filter —')}</b>${judul ? ` berisi \"${esc(t.FilterTeks || 'FF')}\"` : ''}: <b>${(n.cocok || 0) + (n.baru || 0)}</b> baris milik FF${judul ? `, <b>${n.diluarFilter || 0}</b> baris unit lain dilewati` : ''}, ${n.baru || 0} nomor belum terdaftar.</div>\n    <div class=\"muted\" style=\"font-size:12.5px\">Ini pratinjau (Cek saja): tidak ada yang ditulis dan Antrian tidak diisi. Teks yang dicari diatur di wizard.</div>`,\n    [{ l: 'Batal', fn: () => { renderGs(); } }, { l: 'Simpan filter', pri: true, fn: () => { call('target.filter', { id, judul }).then(x => { S.gs.targets = x.targets; renderGs(); toast('Kolom filter FF: ' + (judul || 'tanpa filter') + '.'); }).catch(e => { modalGagal(e); renderGs(); }); } }]);\n}\n\nboot();\n</script>\n";
