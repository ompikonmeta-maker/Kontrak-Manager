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
    if (f.indexOf('LAMA:') === 0) return ['BACA', infoField(f.slice(5))[1].replace(/ \(.*/, '') + ' · kolom lama', []];   // v5.20.0: kolom tujuan sebelum diganti (hanya untuk dikosongkan)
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
  /** v5.22.0: UPDATE SI di baris sheet yang masih memakai nomor awal. jenis GANTI | ADENDUM; b = kontrak yang benar (pengganti / sesudah adendum). */
  function siNomor(jenis, b) {
    var k = b.k, awal = (jenis === 'GANTI' ? 'Kontrak pengganti ' : 'Kontrak adendum ') + t(k.NoKontrak), dep = s(k.KendalaUmum);
    if (!dep) return awal;
    if (t(k.IndukID) || t(k.Grup)) return awal + ', ' + dep;   // sudah berawalan BAKD / preceding
    return awal + (s(k.StatusKontrak) !== 'CLOSE' && (b.kend || []).some(function (x) { return x.Status === 'AKTIF'; }) ? ' kendala ' : ' tahap ') + dep;
  }
  function hidup(r) { return (r || []).filter(function (x) { return s(x.Dihapus).toUpperCase() !== 'TRUE'; }); }
  /** Nilai satu field TULIS untuk satu kontrak (sama untuk semua target, §8.4). null = jangan tulis (alarm). */
  function nilaiField(b, field, ref, o, hit) {
    o = o || {};
    var k = b.k, bast = hidup(b.bast).slice().sort(function (x, y) { return Number(x.Urutan) - Number(y.Urutan); });
    if (field === 'UPDATE_SI') {
      if (!k.KendalaUmum) return null;
      var dep = s(k.KendalaUmum);
      if (hit && hit.adendum) dep = siNomor('ADENDUM', b);   // baris sheet masih memakai nomor sebelum adendum → "Kontrak adendum [no] tahap/kendala …"
      return dep + (t(k.KendalaDetil) ? '; ' + t(k.KendalaDetil) : '');   // F4a.2: "Kendala/Tahap; Update detil"
    }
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
      var kode = field.slice(10), rw = (o.riwayat || []).filter(function (r) { return r.KontrakID === (b.riwayatKid || k.KontrakID) && r.KodeTahap === kode; }).map(function (r) { return s(r.Masuk); }).sort();
      return rw.length ? fmtTanggal(rw[rw.length - 1], o.fmtTgl) : '';
    }
    return '';
  }
  /** Sel kunci berisi lebih dari satu nomor kontrak? (pisah baris baru, koma, titik koma, atau " / "). */
  function pecahSel(raw) { return s(raw).split(/\n|;|,|\s+\/\s+/).map(t).filter(function (x) { return x.length >= 5 && /\d/.test(x); }); }
  function multiNomor(raw) { return pecahSel(raw).length > 1; }
  /**
   * v5.10.0: satu sel banyak nomor. Semua nomor dikenal dan satu kelompok (BAKD / BAST Eksepsi; nomor induk boleh ikut) → {hit} kontrak pertama, baris ditulis biasa.
   * Selain itu {st: 'MULTI', nomor: [{no, kid, induk}], semuaAda, bebas} → Perlu Perhatian.
   */
  function cekMulti(raw, cari) {
    var nomor = pecahSel(raw).map(function (no) {
      var h = cari(normKey(no)), k = h && h.bundle ? h.bundle.k : null;
      return { no: no, kid: h ? (h.kid || (k && k.KontrakID)) : '', status: h ? h.status : '', induk: k ? (t(k.Grup) ? k.KontrakID : s(k.IndukID)) : '', ikut: k ? s(k.Ikut) : '', h: h };
    });
    var semuaAda = nomor.every(function (x) { return x.h && x.status === 'AKTIF'; }), induk = nomor[0] && nomor[0].induk;
    if (semuaAda && induk && nomor.every(function (x) { return x.induk === induk && x.ikut !== 'PRECEDING'; })) return { hit: nomor[0].h, n: nomor.length };
    var bebas = semuaAda && nomor.every(function (x) { return !x.induk; });
    return { st: 'MULTI', semuaAda: semuaAda, bebas: bebas, nomor: nomor.map(function (x) { return { no: x.no, kid: x.kid, induk: x.induk, ikut: x.ikut }; }) };
  }

  /**
   * Rencana Cek saja / Update untuk satu tab (§8.1, §8.5).
   * o: {baris: [{r, kunci, sel: {field: {v, formula}}}], tulis: [field...], cari(normKey) → {status: AKTIF|ARSIP|DIARSIPKAN, bundle?} | null,
   *     jejak: {'normKey|field': nilai}, ref, riwayat, fmtTgl, hariIni ('yyyy-MM-dd'),
   *     terjemah: {field: {nilaiSKM: nilaiSheet}} (F4a.1), luar: [{r, kunci, fv}] baris di luar filter,
   *     biar: {field: 1} (v5.20.0) = kolom tujuan baru, isi orang lain dibiarkan; jejakLama = tulisan SKM di kolom/tab lama (bukan isi orang lain)}
   * Hasil: {rows: [{r, raw, kid, st, sel: [{field, now, next, act, why}]}], tulis: [{r, field, v, kid, nk, now}], alarm: [...], n: {...}}
   */
  function rencana(o) {
    var out = { rows: [], tulis: [], alarm: [], biar: [], pindahNk: {}, n: { baris: 0, cocok: 0, tulis: 0, tulisKosong: 0, biar: 0, sama: 0, selesai: 0, luar: 0, formula: 0, baru: 0, multi: 0, arsip: 0, verif: 0, terjemah: 0, tidakAda: 0, barisTidakAda: 0, diluarFilter: (o.luar || []).length } };
    // kontrak yang masih punya baris milik FF di sheet ini (mis. periode tagih lain) tidak dianggap pindah unit
    // v5.19.1: jumlah baris & sel kosong per kontrak sekarang → baris baru untuk kontrak lama (sel kosongnya belum pernah ditulis, bukan dikosongkan orang)
    var diFF = {}, kosong = {};
    (o.baris || []).forEach(function (b) {
      var h0 = o.cari(normKey(b.kunci)); if (!h0 || !h0.bundle) return;
      var id = h0.bundle.k.KontrakID; diFF[id] = (diFF[id] || 0) + 1;
      (o.tulis || []).forEach(function (f) { var c = (b.sel || {})[f] || {}; if (!t(c.v) && !c.formula) kosong[id + '|' + f] = (kosong[id + '|' + f] || 0) + 1; });
    });
    (o.luar || []).forEach(function (x) { var h = o.cari(normKey(x.kunci)); if (h && h.status === 'AKTIF' && s(h.bundle.k.StatusKontrak) !== 'CLOSE' && !h.arsip && !diFF[h.bundle.k.KontrakID]) out.alarm.push({ j: 'PINDAH_UIC', r: x.r, kid: h.bundle.k.KontrakID, txt: h.bundle.k.NoKontrak + ': di sheet ini tertulis "' + t(x.fv) + '" (bukan milik FF). Tidak diupdate SKM.' }); });
    var fields = (o.tulis || []).filter(function (f) { return f !== 'TGL_UPDATE'; }), adaTgl = (o.tulis || []).indexOf('TGL_UPDATE') >= 0;
    // v4.7.0: kontrak pindah unit (diarsipkan "Pindah unit"): ditulis sekali — UIC yang benar + UPDATE SI dikosongkan — juga di baris yang kini di luar filter FF
    (o.luar || []).forEach(function (x) {
      var h = o.cari(normKey(x.kunci)); if (!h || h.status !== 'AKTIF' || !h.pindah || diFF[h.bundle.k.KontrakID]) return;
      var k = h.bundle.k, nkK = s(k.NoKontrakNorm) || normKey(x.kunci); out.pindahNk[nkK] = 1;
      ['UIC', 'UPDATE_SI'].forEach(function (f) {
        if (fields.indexOf(f) < 0) return;
        var next = f === 'UPDATE_SI' ? '' : nilaiField(h.bundle, f, o.ref, o), tj = f === 'UIC' ? (o.terjemah || {}).UIC : null;
        if (next === null || next === undefined) return;
        if (tj && Object.prototype.hasOwnProperty.call(tj, next) && t(tj[next]) && tj[next] !== TIDAK_ADA) next = t(tj[next]);
        var jj = (o.jejakAsli || o.jejak || {})[nkK + '|' + f];
        if (jj === next) return;   // sudah ditulis sekali (kolom penanda/filter bisa beda dari kolom UIC yang ditulis SKM)
        out.tulis.push({ r: x.r, field: f, v: next, now: '', kid: k.KontrakID, nk: nkK, no: k.NoKontrak, raw: x.kunci, pindah: true });
        out.n.pindah = (out.n.pindah || 0) + 1;
      });
    });
    (o.baris || []).forEach(function (b) {
      var raw = t(b.kunci); if (!raw) return;
      out.n.baris++;
      var row = { r: b.r, raw: raw, sel: [], st: '' };
      var mu = multiNomor(raw) ? cekMulti(raw, o.cari) : null;
      if (mu && mu.st) {
        row.st = 'MULTI'; row.multi = mu; out.n.multi++;
        out.alarm.push({ j: 'MULTI_NOMOR', r: b.r, txt: 'Sel kunci berisi ' + mu.nomor.length + ' nomor: "' + raw + '". ' + (mu.bebas ? 'Semua sudah ada di SKM tapi belum dikelompokkan (BAKD / BAST Eksepsi).' : 'Ada nomor yang belum dikenal SKM atau dari kelompok berbeda.') + ' Baris ini tidak ditulis; lihat Perlu Perhatian.' });
        out.rows.push(row); return;
      }
      if (!/\d/.test(raw)) { row.st = 'BUKAN'; out.rows.push(row); return; }
      var nk = normKey(mu ? mu.hit.bundle.k.NoKontrakNorm || pecahSel(raw)[0] : raw), hit = mu ? mu.hit : o.cari(nk);
      if (mu) row.grup = mu.n;
      if (!hit) { row.st = 'BARU'; out.n.baru++; out.rows.push(row); return; }
      row.kid = hit.kid || (hit.bundle && hit.bundle.k.KontrakID);
      if (hit.status !== 'AKTIF') { row.st = hit.status; out.n.arsip++; out.rows.push(row); return; }
      out.n.cocok++;
      var k = hit.bundle.k, close = s(k.StatusKontrak) === 'CLOSE', arsip = !!hit.arsip, pindah = !!hit.pindah, nkK = s(k.NoKontrakNorm) || nk;
      if (s(k.PerluVerifikasi).toUpperCase() === 'TRUE') { row.st = 'VERIF'; out.n.verif++; out.rows.push(row); return; }   // data belum diverifikasi PIC: belum dikirim ke sheet unit
      if (pindah) out.pindahNk[nkK] = 1;
      fields.forEach(function (f) {
        var cur = (b.sel || {})[f] || {}, now = t(cur.v);
        // v4.7.0: pindah unit → hanya UIC (nilai benar) dan UPDATE SI (kosong) yang ditulis, sekali; kolom lain dibiarkan
        if (pindah && f !== 'UIC' && f !== 'UPDATE_SI') { row.sel.push({ field: f, now: now, next: now, act: 'ARSIP_DITULIS' }); return; }
        var kosongSI = pindah && f === 'UPDATE_SI', asli = kosongSI ? '' : nilaiField(hit.bundle, f, o.ref, o, hit), tj = kosongSI ? null : (o.terjemah || {})[f], next = asli;
        var tidakAda = !!(asli !== null && tj && tj[asli] === TIDAK_ADA);
        if (asli !== null && tj && !tidakAda) next = Object.prototype.hasOwnProperty.call(tj, asli) && t(tj[asli]) ? t(tj[asli]) : undefined;
        var jj = ((pindah && o.jejakAsli) || o.jejak || {})[nkK + '|' + f], nLama = (o.jmlBaris || {})[nkK + '|' + f], nKini = diFF[k.KontrakID] || 0;
        var baru = !now && !pindah && ((o.kolomRagu || {})[f] || (nLama && nKini > nLama && kosong[k.KontrakID + '|' + f] <= nKini - nLama)), c = { field: f, now: now, next: next === undefined ? asli : next };
        // v5.15.3: UIC di SKM belum diisi → isi sheet dibiarkan, tidak pernah dikosongkan (kecuali unit lain mengisinya sesudah ditulis SKM: tetap alarm LUAR)
        var uicKosong = f === 'UIC' && !pindah && asli === '' && !(jj === '' && now && !/^(SO-)?FF$/i.test(now));
        if (tj && asli !== null && asli !== next && !uicKosong) c.asli = asli;
        if (uicKosong) { c.act = 'SAMA'; c.next = now; }
        else if (tidakAda) { c.act = 'TIDAK_ADA'; c.next = now; c.asli = asli; out.n.tidakAda++; }   // nilai SKM memang tidak ada di daftar sheet: sel dibiarkan, bukan alarm
        else if (next === undefined && f === 'UIC' && asli === now) c.act = 'SAMA';   // v5.17.0: UIC ikut sheet; isinya sudah sama → bukan alarm
        else if (next === undefined) { c.act = 'TANPA_TERJEMAH'; out.n.terjemah++; out.alarm.push({ j: 'TANPA_TERJEMAH', r: b.r, kid: row.kid, txt: 'Nilai SKM "' + asli + '" belum punya terjemahan untuk ' + infoField(f)[1] + ' di sheet ini. Tidak ditulis; tambahkan di Pemetaan › Terjemahan nilai.' }); }
        else if (next === null) { c.act = 'TANPA_ATURAN'; out.alarm.push({ j: 'TANPA_ATURAN', r: b.r, kid: row.kid, txt: k.NoKontrak + ': tidak ada aturan Nilai Push yang cocok; ' + infoField(f)[1] + ' tidak ditulis.' }); }
        else if (cur.formula) { c.act = 'FORMULA'; out.n.formula++; out.alarm.push({ j: 'FORMULA', r: b.r, kid: row.kid, txt: 'Sel ' + infoField(f)[1] + ' baris ' + b.r + ' berisi rumus. Tidak ditimpa.' }); }
        else if ((o.biar || {})[f] && !pindah && now && now !== next && now !== (o.jejakLama || {})[nkK + '|' + f]) {   // v5.20.0: pilihan "Biarkan" saat kolom/tab tujuan diganti
          c.act = 'LUAR'; c.biar = 1; out.n.luar++; out.n.biar++; out.biar.push({ r: b.r, nk: nkK, field: f, v: next, now: now, kid: row.kid, no: k.NoKontrak });
          out.alarm.push({ j: 'DIUBAH_LUAR', r: b.r, kid: row.kid, txt: infoField(f)[1] + ' ' + k.NoKontrak + ': kolom tujuan baru sudah berisi "' + now + '" (SKM: "' + next + '"). Dibiarkan sampai status di SKM berubah.' });
        }
        else if ((close || arsip) && jj !== undefined && jj === now && jj === next) c.act = arsip ? 'ARSIP_DITULIS' : 'SELESAI';
        else if (jj !== undefined && now !== jj && next === jj && !baru) { c.act = 'LUAR'; out.n.luar++; out.alarm.push({ j: 'DIUBAH_LUAR', r: b.r, kid: row.kid, txt: infoField(f)[1] + ' ' + k.NoKontrak + ' diubah di luar SKM: "' + jj + '" → "' + now + '". Tidak ditimpa sampai status di SKM berubah.' }); }
        else if (now === next) c.act = 'SAMA';
        else { c.act = 'TULIS'; if (jj !== undefined && now !== jj) c.why = next === jj ? 'belum pernah ditulis di sel ini' : 'status di SKM berubah · update FF menang'; }
        row.sel.push(c);
      });
      var adaTulis = row.sel.some(function (c) { return c.act === 'TULIS'; });
      if (adaTgl && !pindah) { var cur2 = (b.sel || {}).TGL_UPDATE || {}, nowT = t(cur2.v); row.sel.push({ field: 'TGL_UPDATE', now: nowT, next: adaTulis && !cur2.formula ? fmtTanggal(o.hariIni, o.fmtTgl) : nowT, act: adaTulis && !cur2.formula ? 'TULIS' : 'SAMA' }); }
      row.sel.forEach(function (c) { if (c.act === 'TULIS' && !c.now) out.n.tulisKosong++; if (c.act === 'TULIS') out.tulis.push({ r: b.r, field: c.field, v: c.next, now: c.now, kid: row.kid, nk: nkK, no: k.NoKontrak, raw: raw }); });
      var acts = row.sel.map(function (c) { return c.act; });
      row.st = acts.indexOf('TULIS') >= 0 ? 'TULIS' : acts.indexOf('TANPA_TERJEMAH') >= 0 ? 'TANPA_TERJEMAH' : acts.indexOf('LUAR') >= 0 ? 'LUAR' : acts.indexOf('FORMULA') >= 0 ? 'FORMULA' : acts.indexOf('TANPA_ATURAN') >= 0 ? 'TANPA_ATURAN' : acts.indexOf('TIDAK_ADA') >= 0 ? 'TIDAK_ADA' : acts.indexOf('SELESAI') >= 0 ? 'SELESAI' : acts.indexOf('ARSIP_DITULIS') >= 0 ? 'ARSIP_DITULIS' : 'SAMA';
      if (row.st === 'SAMA') out.n.sama++; if (row.st === 'TIDAK_ADA') out.n.barisTidakAda++; if (row.st === 'SELESAI' || row.st === 'ARSIP_DITULIS') out.n.selesai++;
      out.rows.push(row);
    });
    out.n.tulis = out.tulis.length;
    return out;
  }

  // ------------------------------------------------------------------ v5.17.0 · saringan Antrian
  // Satu aturan untuk browser (Antrian sampai 2.000 nomor) dan server (lebih dari itu), supaya hasil & angkanya selalu sama.
  var SARING = ['uic', 'fv', 'sh', 'th', 'ket'];
  /** Isi kolom UIC di sheet yang jelas bukan FF (kosong tidak dihitung). */
  function bukanFF(v) { v = t(v); return !!v && !/FF/i.test(v); }
  function longgar(v) { return normKey(v).replace(/[^A-Z0-9]/g, ''); }
  function tahunNomor(no) { var m = null, re = /(?:^|\D)((?:19|20)\d\d)(?!\d)/g, x; while ((x = re.exec(s(no)))) { m = x[1]; re.lastIndex = x.index + x[0].length; } return m || ''; }
  /** Yang dicari: satu teks, atau banyak nomor (satu per baris, mis. ditempel dari Excel). */
  function daftarCari(q) {
    var ada = Object.create(null), out = [];
    s(q).split(/[\r\n\t;]+/).forEach(function (x) { x = t(x); var k = longgar(x) || x; if (!x || ada[k]) return; ada[k] = 1; out.push(x); });
    return out.length > 1 ? out.filter(function (x) { return longgar(x); }).slice(0, 5000) : out;
  }
  function nilaiSaring(a, k) {
    var d = a.data || {}, v;
    if (k === 'uic') v = d._uic; else if (k === 'fv') v = d._fv;
    else if (k === 'sh') return { v: s(a.TargetID) + '|' + s(a.Tab), l: s(a.NamaTarget) };
    else if (k === 'th') v = (/(?:19|20)\d\d/.exec(t(d.TAHUN)) || [])[0] || tahunNomor(a.NoKontrak);
    else return t(d.KET_UPDATE) ? { v: 'ADA', l: 'Ada isinya' } : { v: 'KOSONG', l: 'Kosong' };
    v = t(v).replace(/\s+/g, ' ');
    return { v: v.toUpperCase(), l: v || '(kosong)' };
  }
  /**
   * rows: nomor Antrian; f: { q, uic[], fv[], sh[], th[], ket[] } (isi daftar = nilai `v`).
   * → rows (yang cocok), n, opsi { k: [{ v, l, n }] } (n = jumlah bila filter lain tetap dipakai), lepas { k: jumlah bila filter k dilepas },
   *   tidak (nomor yang dicari tapi tidak ada di Antrian), judulFv.
   */
  function saringAntrian(rows, f) {
    f = f || {};
    var cari = daftarCari(f.q), banyak = cari.length > 1, q1 = cari.length === 1 ? cari[0].toLowerCase() : '', qn = longgar(q1), pilih = {}, opsi = {}, tab = Object.create(null), nTab = Object.create(null);
    var mau = Object.create(null), ketemu = Object.create(null), adaQ = false, out = { rows: [], opsi: {}, lepas: {}, tidak: [], judulFv: '' }, jf = Object.create(null);
    if (banyak) cari.forEach(function (x) { mau[longgar(x)] = 1; });
    SARING.forEach(function (k) { var o = null; [].concat(f[k] || []).forEach(function (v) { o = o || Object.create(null); o[s(v)] = 1; }); pilih[k] = o; opsi[k] = Object.create(null); });
    rows.forEach(function (a) {
      var d = a.data || {}, val = {}, gagal = 0, di = '', ok = true;
      if (banyak) { var l = longgar(a.NoKontrak); ok = !!mau[l]; if (ok) ketemu[l] = 1; }
      else if (q1) {
        ok = [a.NoKontrak, d.PELANGGAN, d.END_CUSTOMER, d.JUDUL, d.KET_UPDATE, a.AntrianID].join('\n').toLowerCase().indexOf(q1) >= 0 || (qn.length >= 4 && /\d/.test(qn) && longgar(a.NoKontrak).indexOf(qn) >= 0);
        if (ok) adaQ = true;
      }
      if (!ok) { gagal++; di = 'q'; }
      SARING.forEach(function (k) {
        var x = val[k] = nilaiSaring(a, k); if (!opsi[k][x.v]) opsi[k][x.v] = { v: x.v, l: x.l, n: 0 };
        if (pilih[k] && !pilih[k][x.v]) { gagal++; di = k; }
      });
      if (d._fj) jf[t(d._fj)] = 1;
      var tk = s(a.TargetID); if (!tab[val.sh.v]) { tab[val.sh.v] = s(a.Tab); nTab[tk] = (nTab[tk] || 0) + 1; }
      if (gagal > 1) return;
      if (!gagal) { out.rows.push(a); SARING.forEach(function (k) { opsi[k][val[k].v].n++; }); return; }
      out.lepas[di] = (out.lepas[di] || 0) + 1; if (di !== 'q') opsi[di][val[di].v].n++;
    });
    SARING.forEach(function (k) {
      if (pilih[k]) Object.keys(pilih[k]).forEach(function (v) { if (!opsi[k][v]) opsi[k][v] = { v: v, l: k === 'sh' ? v.split('|')[1] : v || '(kosong)', n: 0 }; });
      out.opsi[k] = Object.keys(opsi[k]).map(function (v) { var o = opsi[k][v]; if (k === 'sh' && nTab[v.split('|')[0]] > 1) o.l += ' · ' + tab[v]; return o; })
        .sort(function (a, b) { return (a.v === '') - (b.v === '') || (k === 'th' ? -1 : 1) * a.l.localeCompare(b.l, 'id', { numeric: true }); });
    });
    var j = Object.keys(jf); out.judulFv = j.length === 1 ? j[0] : j.length ? 'Kolom penanda FF' : '';
    out.n = out.rows.length;
    if (banyak) out.tidak = cari.filter(function (x) { return !ketemu[longgar(x)]; }); else if (q1 && !adaQ) out.tidak = cari;
    return out;
  }

  return { TIDAK_ADA: TIDAK_ADA, fieldLama: fieldLama, normHeader: normHeader, normKey: normKey, huruf: huruf, FIELD: FIELD, infoField: infoField, arahField: arahField, sarankan: sarankan,
           cariBarisHeader: cariBarisHeader, petakan: petakan, validasi: validasi, polaRegex: polaRegex, tabCocok: tabCocok, pilihTab: pilihTab,
           fmtTanggal: fmtTanggal, nilaiField: nilaiField, siNomor: siNomor, multiNomor: multiNomor, pecahSel: pecahSel, cekMulti: cekMulti, rencana: rencana,
           SARING: SARING, bukanFF: bukanFF, longgar: longgar, daftarCari: daftarCari, saringAntrian: saringAntrian };
})();
if (typeof module !== 'undefined') module.exports = SKD;
