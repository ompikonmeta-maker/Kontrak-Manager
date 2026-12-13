/**
 * LAP — laporan pengurusan kontrak (F5). Fungsi murni: tanpa Google API, tanpa DOM. Dipakai server (laporan.buat) dan tes.
 * Definisi (mockup F5 §3J, jawaban T1/T2 7 Des):
 *   Masuk    = tanggal kontrak didaftarkan (CreatedAt; data upload/import: tanggal masuk tahap BAST dari file bila lebih awal).
 *   Selesai  = kontrak CLOSE dengan tanggal serah terima AR (Sertim AR) terisi; tanggal = Sertim AR terakhir.
 *              CLOSE tanpa tanggal Sertim AR TIDAK dihitung selesai (ditampilkan sebagai catatan data).
 *   Keluar   = diarsipkan bukan karena selesai: karena kendala (mis. CANCEL, Kontrak Perpanjangan), pindah unit, dobel, batal.
 *   OPEN akhir periode = sudah masuk, belum selesai / keluar / CLOSE pada hari terakhir periode.
 */
var LAP = (function () {
  var s = KD.s, t = KD.t, num = KD.num, bool = KD.bool;
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var BLN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  function tgl(x) { var m = s(x).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[0] : ''; }
  function hari(a) { var m = a.split('-'); return Date.UTC(+m[0], +m[1] - 1, +m[2]) / 864e5; }
  function selisih(a, b) { return Math.round(hari(b) - hari(a)); }
  function tambahHari(a, n) { var d = new Date((hari(a) + n) * 864e5); return d.toISOString().slice(0, 10); }
  function akhirBulan(y, m) { return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); }   // m: 1–12
  function dua(n) { return ('0' + n).slice(-2); }
  function min(a, b) { return !a ? b : !b ? a : a < b ? a : b; }
  function rata(l) { return l.length ? Math.round(l.reduce(function (a, x) { return a + x; }, 0) / l.length) : null; }
  function median(l) { if (!l.length) return null; var x = l.slice().sort(function (a, b) { return a - b; }), h = Math.floor(x.length / 2); return x.length % 2 ? x[h] : Math.round((x[h - 1] + x[h]) / 2); }

  /** Tanggal masuk kontrak: CreatedAt, atau tanggal tahap/riwayat paling awal bila lebih dulu (data upload/import lama). */
  function tglMasuk(k, bast, riw) {
    var m = tgl(k.CreatedAt);
    (bast || []).forEach(function (b) { var d = tgl(b.TglTahapMulai); if (d) m = min(m, d); });
    (riw || []).forEach(function (r) { var d = tgl(r.Masuk); if (d) m = min(m, d); });
    return m;
  }

  /**
   * Periode laporan. p: { jenis: TAHUN|TRIWULAN|BULAN|RENTANG, tahun, q (1–4), bulan ('yyyy-mm'), dari ('yyyy-mm'), sampai ('yyyy-mm') }.
   * Hasil: { jenis, dari, sampai ('yyyy-mm-dd'), akhir (min(sampai, hariIni)), berjalan, judul, kode (untuk nama file) }.
   */
  function periode(p, hariIni) {
    p = p || {}; var j = s(p.jenis).toUpperCase() || 'TAHUN', y = num(p.tahun, num(s(hariIni).slice(0, 4), 2026)), o = {};
    var ym = function (x, nama) { var m = s(x).match(/^(\d{4})-(\d{2})$/); if (!m || +m[2] < 1 || +m[2] > 12) throw KD.galat('VALIDASI', 'Pilih ' + nama + ' (format yyyy-mm).'); return [+m[1], +m[2]]; };
    if (j === 'TAHUN') { o = { dari: y + '-01-01', sampai: y + '-12-31', judul: 'Laporan Tahunan ' + y, kode: y + '_Tahunan' }; }
    else if (j === 'TRIWULAN') {
      var q = num(p.q, 0); if (q < 1 || q > 4) throw KD.galat('VALIDASI', 'Pilih triwulan Q1–Q4.');
      o = { dari: y + '-' + dua(q * 3 - 2) + '-01', sampai: akhirBulan(y, q * 3), judul: 'Laporan Triwulan Q' + q + ' ' + y + ' (' + BLN[q * 3 - 3] + '–' + BLN[q * 3 - 1] + ')', kode: y + '_Q' + q };
    } else if (j === 'BULAN') {
      var b = ym(p.bulan, 'bulan'); o = { dari: b[0] + '-' + dua(b[1]) + '-01', sampai: akhirBulan(b[0], b[1]), judul: 'Laporan Bulan ' + BLN_PANJANG[b[1] - 1] + ' ' + b[0], kode: b[0] + '-' + dua(b[1]) };
    } else if (j === 'RENTANG') {
      var a = ym(p.dari, 'bulan awal'), z = ym(p.sampai, 'bulan akhir');
      if (a[0] * 12 + a[1] > z[0] * 12 + z[1]) throw KD.galat('VALIDASI', 'Bulan awal harus sebelum bulan akhir.');
      if (z[0] * 12 + z[1] - (a[0] * 12 + a[1]) > 35) throw KD.galat('VALIDASI', 'Rentang maksimal 36 bulan.');
      o = { dari: a[0] + '-' + dua(a[1]) + '-01', sampai: akhirBulan(z[0], z[1]), judul: 'Laporan ' + BLN[a[1] - 1] + ' ' + a[0] + ' – ' + BLN[z[1] - 1] + ' ' + z[0], kode: a[0] + '-' + dua(a[1]) + '_sd_' + z[0] + '-' + dua(z[1]) };
    } else throw KD.galat('VALIDASI', 'Jenis periode tidak dikenal.');
    o.jenis = j; o.akhir = hariIni && hariIni < o.sampai ? hariIni : o.sampai; o.berjalan = o.akhir < o.sampai;
    if (hariIni && o.dari > hariIni) throw KD.galat('VALIDASI', 'Periode belum dimulai.');
    return o;
  }

  /** Kelompok grafik: per minggu bila periode ≤ 3 bulan, selain itu per bulan. */
  function kelompok(per) {
    var out = [], bulanan = selisih(per.dari, per.sampai) > 95, lintas = per.dari.slice(0, 4) !== per.sampai.slice(0, 4);
    if (bulanan) {
      var y = +per.dari.slice(0, 4), m = +per.dari.slice(5, 7);
      while (y + '-' + dua(m) <= per.sampai.slice(0, 7)) {
        out.push({ dari: y + '-' + dua(m) + '-01', sampai: akhirBulan(y, m), label: BLN[m - 1] + (lintas ? ' ' + String(y).slice(2) : '') });
        m++; if (m > 12) { m = 1; y++; }
      }
    } else {
      for (var d = per.dari; d <= per.sampai; d = tambahHari(d, 7)) {
        var z = min(tambahHari(d, 6), per.sampai);
        out.push({ dari: d, sampai: z, label: d.slice(8, 10) + '/' + d.slice(5, 7) });
      }
    }
    return { per: bulanan ? 'bulan' : 'minggu', kel: out };
  }

  /**
   * Hitung laporan. data: { Kontrak, BAST, RiwayatTahap, Kendala } (baris mentah, aktif + arsip), lokasi: {KontrakID: 'AKTIF'|'ARSIP_<th>'}.
   * ref: KD.siapkanRef(...). opsi: { per: periode(), filter: { pic, segment, populasi, customer }, dibuat, hariIni }.
   */
  function hitung(data, ref, opsi) {
    var per = opsi.per, dari = per.dari, akhir = per.akhir, f = opsi.filter || {}, lok = data.lokasi || {};
    // v5.9.0 (4D): rata-rata ikut tanggal dokumen. Mulai = tanggal kontrak masuk tahap PALING AWAL di SKM (riwayat tahap);
    // kontrak yang masuk langsung di tahap lanjut (input susulan) tidak ikut rata-rata total, tetap dihitung Selesai di bulan Sertim-nya.
    var tahapAwal = KD.tahapPertama(ref);
    var ikutRata = function (o) { return !!o.mulaiAwal; };
    var dalam = function (d) { return !!d && d >= dari && d <= akhir; };
    var perK = {}, semuaK = (data.Kontrak || []).filter(function (k) { return t(k.KontrakID); });
    semuaK.forEach(function (k) { perK[k.KontrakID] = { k: k, bast: [], riw: [], kend: [] }; });
    (data.BAST || []).forEach(function (b) { var x = perK[b.KontrakID]; if (x && !bool(b.Dihapus)) x.bast.push(b); });
    (data.RiwayatTahap || []).forEach(function (r) { var x = perK[r.KontrakID]; if (x) x.riw.push(r); });
    (data.Kendala || []).forEach(function (r) { var x = perK[r.KontrakID]; if (x) x.kend.push(r); });

    // pilihan filter dari semua kontrak (sebelum disaring)
    var uniq = function (fn) { var m = {}; semuaK.forEach(function (k) { var v = t(fn(k)); if (v) m[v] = 1; }); return Object.keys(m).sort(); };
    var pilihan = { pic: uniq(function (k) { return k.PIC; }), segment: uniq(function (k) { return k.Segment; }), populasi: uniq(function (k) { return k.Populasi; }),
                    customer: uniq(function (k) { return KD.namaBaku(k, 'pel', ref); }) };   // v5.9.0: nama baku
    var cocok = function (k) {
      return (!f.pic || (f.pic === '(tanpa PIC)' ? !t(k.PIC) : t(k.PIC) === f.pic)) && (!f.segment || t(k.Segment) === f.segment) &&
             (!f.populasi || t(k.Populasi) === f.populasi) && (!f.customer || t(KD.namaBaku(k, 'pel', ref)) === f.customer);
    };

    // v5.10.0: BAKD dihitung 1 kontrak (nomor BAKD); kontrak terkait BAKD & perpanjangan ber-preceding tidak dihitung; BAST Eksepsi per kontrak, nilai total sekali.
    // Kontrak BAST Eksepsi memakai BAST & riwayat induknya; kendala induk hanya ikut di kontrak pertama.
    var peran = KD.peranHitung(semuaK);
    semuaK.forEach(function (k) {
      var pr = peran[k.KontrakID], ik = s(k.Ikut) === 'EKSEPSI' ? perK[s(k.IndukID)] : null;
      if (ik) perK[k.KontrakID] = { k: k, bast: ik.bast, riw: ik.riw, kend: pr && pr.pertama ? ik.kend : [] };
    });
    // fakta per kontrak
    var fakta = semuaK.filter(function (k) { return peran[k.KontrakID].dihitung; }).filter(cocok).map(function (k) {
      var x = perK[k.KontrakID], o = { k: k, x: x, lokasi: lok[k.KontrakID] || 'AKTIF', nilai: peran[k.KontrakID].nilai };
      o.masuk = tglMasuk(k, x.bast, x.riw);
      var r0 = x.riw.slice().sort(function (a, b) { return s(a.Masuk) < s(b.Masuk) ? -1 : s(a.Masuk) > s(b.Masuk) ? 1 : 0; })[0];
      o.r0 = r0;
      o.mulaiAwal = r0 && r0.KodeTahap === tahapAwal ? tgl(r0.Masuk) : '';
      var jA = bool(k.Arsip) ? KD.jenisArsip(k) : '';
      if (s(k.StatusKontrak) === 'CLOSE') {
        var sert = ''; x.bast.forEach(function (b) { var d = tgl(b.TglSertimAR); if (d && d > sert) sert = d; });
        if (sert) { o.selesai = sert; o.lama = ikutRata(o) ? Math.max(0, selisih(o.mulaiAwal, sert)) : null; }
        else o.closeTanpa = tgl(k.TglClose) || tgl(k.UpdatedAt);
        var pen = x.bast.filter(function (b) { return t(b.PenerimaAR); }).sort(function (a, b) { return s(a.TglSertimAR) < s(b.TglSertimAR) ? 1 : -1; })[0];
        o.penerima = pen ? t(pen.PenerimaAR) : '';
      } else if (jA && jA !== 'SELESAI') {
        o.keluarJenis = jA; o.keluar = tgl(k.UpdatedAt);
        if (jA === 'KENDALA') {
          var ka = x.kend.filter(function (r) { var j = ref.KD[r.Jenis]; return j && j.Arsipkan; }).sort(function (a, b) { return s(a.Mulai) < s(b.Mulai) ? 1 : -1; })[0];
          if (ka) { o.keluar = tgl(ka.Mulai) || o.keluar; o.keluarKendala = ka.Jenis; }
        }
      }
      var tutup = min(min(o.selesai, o.keluar), o.closeTanpa);
      o.openAkhir = !!o.masuk && o.masuk <= akhir && !(tutup && tutup <= akhir);
      return o;
    });

    var masuk = fakta.filter(function (o) { return dalam(o.masuk); }), selesai = fakta.filter(function (o) { return dalam(o.selesai); });
    var keluar = fakta.filter(function (o) { return dalam(o.keluar); }), open = fakta.filter(function (o) { return o.openAkhir; });
    // v4.8.1: kontrak cancel = keluar karena kendala CANCEL (atau arsip lama berjenis Batal)
    var batal = keluar.filter(function (o) { return o.keluarJenis === 'BATAL' || (o.keluarJenis === 'KENDALA' && o.keluarKendala === 'CANCEL'); });
    var lama = selesai.map(function (o) { return o.lama; }).filter(function (x) { return x !== null; });
    var sum = function (l) { return l.reduce(function (a, o) { return a + o.nilai; }, 0); };
    var kidSet = {}; fakta.forEach(function (o) { kidSet[o.k.KontrakID] = o; });

    // kendala
    var kendRows = [];
    fakta.forEach(function (o) { o.x.kend.forEach(function (r) { kendRows.push({ r: r, o: o }); }); });
    var kPer = {};
    ref.kendala.forEach(function (j, i) { kPer[j.Kode] = { kode: j.Kode, label: j.Label, arsip: j.Arsipkan, urut: i, buka: 0, selesai: 0, lama: [], aktif: 0 }; });
    var kBuka = 0, kSelesai = 0, kLama = [];
    kendRows.forEach(function (e) {
      var r = e.r, j = kPer[r.Jenis] || (kPer[r.Jenis] = { kode: s(r.Jenis), label: s(r.Jenis), arsip: false, urut: 9999, buka: 0, selesai: 0, lama: [], aktif: 0 });
      var m = tgl(r.Mulai), z = s(r.Status) === 'SELESAI' ? tgl(r.Selesai) : '';
      if (dalam(m)) { j.buka++; kBuka++; e.o.kendalaBuka = (e.o.kendalaBuka || 0) + 1; }
      if (dalam(z)) { j.selesai++; kSelesai++; if (m) { var d = Math.max(0, selisih(m, z)); j.lama.push(d); kLama.push(d); } }
      if (!j.arsip && m && m <= akhir && (!z || z > akhir) && e.o.openAkhir) j.aktif++;
    });
    var kendala = Object.keys(kPer).map(function (c) { var j = kPer[c]; return { kode: j.kode, label: j.label, arsip: j.arsip, buka: j.buka, selesai: j.selesai, rata: rata(j.lama), aktif: j.arsip ? null : j.aktif }; })
      .filter(function (j) { return j.buka || j.selesai || j.aktif; }).sort(function (a, b) { return kPer[a.kode].urut - kPer[b.kode].urut || (a.kode < b.kode ? -1 : 1); });   // v4.8.1: urutan = Pengaturan › Kendala

    // tahap: lama di tiap tahap dari Riwayat tahap (tahap yang DIMASUKI dalam periode dan sudah ditinggalkan)
    var tPer = {};
    ref.tahap.forEach(function (x) { if (!x.Penutup) tPer[x.Kode] = { kode: x.Kode, label: x.Label, urutan: x.Urutan, batas: x.BatasAgingHari, lama: [], lewat: 0 }; });
    // v5.9.0 (4D): masuk BAST Done = tanggal BAST Done (dokumen); keluar BAST Done = tanggal Sertim AR. Tahap pertama yang dimasuki kontrak susulan tidak dihitung.
    var tutupKode = (KD.penutup(ref) || {}).Kode;
    fakta.forEach(function (o) {
      var g = {}, bastM = {};
      o.x.bast.forEach(function (b) { bastM[s(b.BASTID)] = b; });
      o.x.riw.forEach(function (r) { var key = s(r.BASTID) + '|' + s(r.Siklus); (g[key] = g[key] || []).push(r); });
      Object.keys(g).forEach(function (key) {
        var l = g[key].slice().sort(function (a, b) { return s(a.Masuk) < s(b.Masuk) ? -1 : s(a.Masuk) > s(b.Masuk) ? 1 : 0; }), bb = bastM[key.split('|')[0]] || {};
        for (var i = 0; i < l.length - 1; i++) {
          var m = tgl(l[i].Masuk), n = tgl(l[i + 1].Masuk), x = tPer[l[i].KodeTahap];
          if (l[i + 1].KodeTahap === KD.KODE_BAST_DONE && tgl(bb.TglBastDone)) n = tgl(bb.TglBastDone);
          if (l[i].KodeTahap === KD.KODE_BAST_DONE) { if (tgl(bb.TglBastDone)) m = tgl(bb.TglBastDone); if (l[i + 1].KodeTahap === tutupKode && tgl(bb.TglSertimAR)) n = tgl(bb.TglSertimAR); }
          else if (!o.mulaiAwal && l[i] === o.r0) continue;   // tahap pertama kontrak susulan: tanggal masuk = tanggal input, bukan tanggal dokumen
          if (!x || !dalam(m) || !n) continue;
          var d = Math.max(0, selisih(m, n)); x.lama.push(d); if (d > x.batas) x.lewat++;
        }
      });
    });
    var tahap = Object.keys(tPer).map(function (c) { var x = tPer[c]; return { kode: x.kode, label: x.label, urutan: x.urutan, n: x.lama.length, rata: rata(x.lama), lewat: x.lewat, batas: x.batas }; })
      .sort(function (a, b) { return a.urutan - b.urutan; });
    var penutup = KD.penutup(ref), bd = tPer[KD.KODE_BAST_DONE];
    if (bd && penutup) tahap.forEach(function (x) { if (x.kode === KD.KODE_BAST_DONE) x.label = x.label + ' → ' + (penutup.Label.split('/').pop().trim() || penutup.Label); });

    // grafik
    var kg = kelompok(per), seri = { per: kg.per, label: [], masuk: [], selesai: [], impor: [] };
    kg.kel.forEach(function (g) {
      var di = function (d) { return !!d && d >= g.dari && d <= g.sampai && d <= akhir; };
      seri.label.push(g.label); seri.masuk.push(masuk.filter(function (o) { return di(o.masuk); }).length); seri.selesai.push(selesai.filter(function (o) { return di(o.selesai); }).length);
      // v5.9.0: jumlah kontrak masuk di kelompok ini yang input susulan (tidak mulai dari tahap paling awal)
      seri.impor.push(masuk.filter(function (o) { return di(o.masuk) && !o.mulaiAwal; }).length);
    });

    // per kelompok (PIC, segment, …)
    function per2(fn, kosong) {
      var m = {};
      var ambil = function (o) { var key = t(fn(o.k)) || kosong; return m[key] || (m[key] = { nama: key, masuk: 0, selesai: 0, nilai: 0, lama: [], kendala: 0, open: 0 }); };
      masuk.forEach(function (o) { ambil(o).masuk++; });
      selesai.forEach(function (o) { var x = ambil(o); x.selesai++; x.nilai += o.nilai; if (o.lama !== null) x.lama.push(o.lama); });
      open.forEach(function (o) { ambil(o).open++; });
      fakta.forEach(function (o) { if (o.kendalaBuka) ambil(o).kendala += o.kendalaBuka; });
      return Object.keys(m).map(function (key) { var x = m[key]; return { nama: x.nama, masuk: x.masuk, selesai: x.selesai, nilai: x.nilai, rata: rata(x.lama), kendala: x.kendala, open: x.open }; })
        .sort(function (a, b) { return a.nama === kosong ? 1 : b.nama === kosong ? -1 : (b.selesai + b.masuk) - (a.selesai + a.masuk) || (a.nama < b.nama ? -1 : 1); });
    }
    var jcLabel = function (k) { return KD.LABEL_JC[KD.jenisCustomer(k.NamaPelanggan, k.EndCustomer)]; };
    var customer = per2(function (k) { return KD.namaBaku(k, 'pel', ref); }, '(kosong)').filter(function (x) { return x.nama !== '(kosong)'; })
      .sort(function (a, b) { return b.nilai - a.nilai || b.selesai - a.selesai || b.masuk - a.masuk; }).slice(0, 10);

    // daftar kontrak
    var baris = function (o, ext) {
      var k = o.k, r = { kid: k.KontrakID, no: s(k.NoKontrak), cust: s(k.NamaPelanggan), end: s(k.EndCustomer), judul: s(k.JudulKontrak), pic: s(k.PIC), seg: s(k.Segment),
        pop: s(k.Populasi), nilai: o.nilai, tahap: s(k.TahapKontrak), masuk: o.masuk, lokasi: o.lokasi };
      for (var e in ext) r[e] = ext[e];
      return r;
    };
    var urut = function (kol, turun) { return function (a, b) { return (a[kol] < b[kol] ? -1 : a[kol] > b[kol] ? 1 : 0) * (turun ? -1 : 1); }; };
    var labelKel = function (o) { return o.keluarJenis === 'KENDALA' ? ((ref.KD[o.keluarKendala] || {}).Label || o.keluarKendala || 'Kendala') : KD.LABEL_ARSIP[o.keluarJenis] || o.keluarJenis; };
    var daftar = {
      selesai: selesai.map(function (o) { return baris(o, { tgl: o.selesai, lama: o.lama, penerima: o.penerima || '' }); }).sort(urut('tgl', true)),
      masuk: masuk.map(function (o) { return baris(o, { status: s(o.k.StatusKontrak) }); }).sort(urut('masuk', true)),
      open: open.map(function (o) { return baris(o, { umur: Math.max(0, selisih(o.masuk, akhir)) }); }).sort(urut('umur', true)),
      keluar: keluar.map(function (o) { return baris(o, { tgl: o.keluar, jenis: labelKel(o), alasan: s(o.k.AlasanArsip) }); }).sort(urut('tgl', true))
    };
    var kelPer = {}; keluar.forEach(function (o) { var l = labelKel(o), x = kelPer[l] || (kelPer[l] = { jenis: l, n: 0, nilai: 0 }); x.n++; x.nilai += o.nilai; });

    return {
      judul: per.judul, jenis: per.jenis, kode: per.kode, dari: per.dari, sampai: per.sampai, akhir: per.akhir, berjalan: per.berjalan, dibuat: opsi.dibuat || '',
      filter: { pic: f.pic || '', segment: f.segment || '', populasi: f.populasi || '', customer: f.customer || '' }, pilihan: pilihan,
      ringkas: {
        masuk: masuk.length, selesai: selesai.length, nilaiSelesai: sum(selesai), persenSelesai: masuk.length ? Math.round(selesai.length / masuk.length * 100) : null,
        bastDone: fakta.reduce(function (a, o) { return a + o.x.bast.filter(function (b) { return dalam(tgl(b.TglBastDone)); }).length; }, 0),
        open: open.length, openBawaan: open.filter(function (o) { return o.masuk < dari; }).length, nilaiOpen: sum(open),
        rataLama: rata(lama), medianLama: median(lama), kendalaBuka: kBuka, kendalaSelesai: kSelesai, kendalaRata: rata(kLama),
        keluar: keluar.length, nilaiKeluar: sum(keluar), keluarPer: Object.keys(kelPer).map(function (x) { return kelPer[x]; }).sort(function (a, b) { return b.n - a.n; }),
        batal: batal.length, nilaiBatal: sum(batal), nRata: lama.length, nSusulan: selesai.length - lama.length,
        closeTanpaSertim: fakta.filter(function (o) { return o.closeTanpa && o.closeTanpa <= akhir; }).length, totalKontrak: fakta.length,
        // v5.5.0 (2D): rincian kontrak terdaftar menurut status sekarang — jumlahnya selalu = totalKontrak
        terdaftar: fakta.reduce(function (a, o) {
          var st = s(o.k.StatusKontrak), bt = o.keluarJenis === 'BATAL' || (o.keluarJenis === 'KENDALA' && o.keluarKendala === 'CANCEL');
          a[st === 'CANCEL' || bt ? 'cancel' : st === 'CLOSE' ? 'close' : bool(o.k.Arsip) ? 'arsip' : 'open']++; return a;
        }, { open: 0, close: 0, cancel: 0, arsip: 0 })
      },
      seri: seri, tahap: tahap, kendala: kendala,
      pic: per2(function (k) { return k.PIC; }, '(tanpa PIC)'), segment: per2(function (k) { return k.Segment; }, '(kosong)'),
      populasi: per2(function (k) { return k.Populasi; }, '(kosong)'), jenisCustomer: per2(jcLabel, '(kosong)'), customer: customer,
      daftar: daftar
    };
  }

  /** Tabel (array of array) untuk file xlsx laporan: [{nama, aoa, lebar}] — dipakai server. */
  function tabXlsx(L) {
    var rp = function (n) { return Math.round(n || 0); }, tg = function (d) { return d ? KD.tglTampil(d) : ''; }, v = function (x) { return x === null || x === undefined ? '' : x; };
    var R = L.ringkas, flt = [L.filter.pic && 'PIC ' + L.filter.pic, L.filter.segment && 'Segment ' + L.filter.segment, L.filter.populasi && 'Populasi ' + L.filter.populasi, L.filter.customer && 'Customer ' + L.filter.customer].filter(Boolean).join(' · ') || 'Semua kontrak';
    var ring = [[L.judul], ['Periode', tg(L.dari) + ' – ' + tg(L.sampai) + (L.berjalan ? ' (data s.d. ' + tg(L.akhir) + ')' : '')], ['Filter', flt], ['Dibuat', L.dibuat], [],
      ['Ukuran', 'Nilai', 'Keterangan'],
      ['Kontrak masuk', R.masuk, 'didaftarkan di periode ini'], ['Selesai (Sertim AR)', R.selesai, R.persenSelesai === null ? '' : R.persenSelesai + '% dari masuk'], ['Nilai kontrak selesai (Rp)', rp(R.nilaiSelesai), ''],
      ['BAST Done', R.bastDone, 'BAST yang mencapai BAST Done'], ['Masih OPEN di akhir periode', R.open, R.openBawaan + ' bawaan dari sebelum periode'], ['Nilai kontrak OPEN (Rp)', rp(R.nilaiOpen), ''],
      ['Rata-rata lama pengurusan (hari)', v(R.rataLama), 'masuk → Sertim AR; median ' + v(R.medianLama)], ['Kendala dibuka', R.kendalaBuka, ''], ['Kendala selesai', R.kendalaSelesai, 'rata-rata ' + v(R.kendalaRata) + ' hari'],
      ['Kontrak cancel', R.batal, 'kendala CANCEL; tidak dihitung selesai'], ['Nilai kontrak cancel (Rp)', rp(R.nilaiBatal), ''],
      ['Keluar dari FF (arsip bukan selesai)', R.keluar, R.keluarPer.map(function (x) { return x.jenis + ' ' + x.n; }).join(', ')], ['CLOSE tanpa tanggal Sertim AR', R.closeTanpaSertim, 'tidak dihitung selesai; lengkapi tanggalnya']];
    var tabs = [{ nama: 'Ringkasan', aoa: ring, lebar: [34, 18, 50] }];
    tabs.push({ nama: L.seri.per === 'bulan' ? 'Per bulan' : 'Per minggu', aoa: [[L.seri.per === 'bulan' ? 'Bulan' : 'Minggu mulai', 'Masuk', 'Selesai']].concat(L.seri.label.map(function (l, i) { return [l, L.seri.masuk[i], L.seri.selesai[i]]; })), lebar: [16, 10, 10] });
    tabs.push({ nama: 'Per tahap', aoa: [['Tahap', 'Jumlah dilewati', 'Rata-rata hari', 'Lewat batas', 'Batas (hari)']].concat(L.tahap.map(function (x) { return [x.label, x.n, v(x.rata), x.lewat, x.batas]; })), lebar: [36, 16, 14, 12, 12] });
    tabs.push({ nama: 'Kendala', aoa: [['Kendala', 'Dibuka', 'Selesai', 'Rata-rata hari', 'Masih aktif']].concat(L.kendala.map(function (x) { return [x.label + (x.arsip ? ' (berakhir di arsip)' : ''), x.buka, x.selesai || 0, v(x.rata), x.aktif || 0]; })), lebar: [30, 10, 10, 14, 12] });
    var kel = function (nama, l, kol) { return { nama: nama, aoa: [[kol, 'Masuk', 'Selesai', 'Nilai selesai (Rp)', 'Rata lama (hari)', 'Kendala dibuka', 'OPEN akhir periode']].concat(l.map(function (x) { return [x.nama, x.masuk, x.selesai, rp(x.nilai), v(x.rata), x.kendala, x.open]; })), lebar: [30, 10, 10, 18, 14, 14, 16] }; };
    tabs.push(kel('Per PIC', L.pic, 'PIC'), kel('Per segment', L.segment, 'Segment'), kel('Per populasi', L.populasi, 'Populasi'), kel('Per jenis customer', L.jenisCustomer, 'Jenis customer'), kel('10 customer teratas', L.customer, 'Customer'));
    var kk = ['ID', 'No. Kontrak', 'Customer', 'End Customer', 'Judul', 'PIC', 'Segment', 'Populasi', 'Nilai (Rp)', 'Tgl masuk'], dk = function (r) { return [r.kid, r.no, r.cust, r.end, r.judul, r.pic, r.seg, r.pop, rp(r.nilai), tg(r.masuk)]; };
    var lk = [10, 34, 26, 26, 34, 10, 10, 10, 16, 12];
    tabs.push({ nama: 'Kontrak selesai', aoa: [kk.concat(['Tgl Sertim AR', 'Lama (hari)', 'Penerima AR'])].concat(L.daftar.selesai.map(function (r) { return dk(r).concat([tg(r.tgl), v(r.lama), r.penerima]); })), lebar: lk.concat([14, 12, 20]) });
    tabs.push({ nama: 'Kontrak masuk', aoa: [kk.concat(['Status sekarang'])].concat(L.daftar.masuk.map(function (r) { return dk(r).concat([r.status]); })), lebar: lk.concat([14]) });
    tabs.push({ nama: 'OPEN akhir periode', aoa: [kk.concat(['Tahap sekarang', 'Umur (hari)'])].concat(L.daftar.open.map(function (r) { return dk(r).concat([r.tahap, r.umur]); })), lebar: lk.concat([24, 12]) });
    tabs.push({ nama: 'Keluar dari FF', aoa: [kk.concat(['Tgl', 'Jenis', 'Alasan'])].concat(L.daftar.keluar.map(function (r) { return dk(r).concat([tg(r.tgl), r.jenis, r.alasan]); })), lebar: lk.concat([12, 20, 40]) });
    return tabs;
  }

  return { tglMasuk: tglMasuk, tgl: tgl, periode: periode, hitung: hitung, tabXlsx: tabXlsx, kelompok: kelompok, BLN: BLN, BLN_PANJANG: BLN_PANJANG };
})();
if (typeof module !== 'undefined') module.exports = LAP;
