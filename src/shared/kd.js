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
             jenisDok: daftar(raw.jenisDok), populasi: daftar(raw.populasi), segment: daftar(raw.segment), dokTagih: daftar(raw.dokTagih), uic: daftar(raw.uic),
             customer: siapkanCustomer(raw.customer) };
  }
  // ------------------------------------------------------------------ v5.9.0 · nama customer baku (satu daftar bersama Customer & End customer)
  /** Kata-kata nama tanpa PT, PT., CV, Tbk, (Persero), Persero, Perum, tanda baca; angka romawi (bukan kata pertama) jadi angka: REGIONAL IV = REGIONAL 4 (v5.19.0). */
  var ROMAWI = { I: 1, V: 5, X: 10 };
  function kataBaku(x) {
    return s(x).normalize('NFKC').toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ').replace(/\b(PT|TBK|PERSERO|PERUM|CV)\b/g, ' ').split(/\s+/).filter(function (w) { return w; }).map(function (w, i) {
      if (!i || !/^X{0,3}(IX|IV|V?I{0,3})$/.test(w)) return w;
      var n = 0; for (var j = 0; j < w.length; j++) { var a = ROMAWI[w.charAt(j)], b = ROMAWI[w.charAt(j + 1)] || 0; n += a < b ? -a : a; }
      return String(n);
    });
  }
  /** Kunci pencocokan nama (kata digabung tanpa spasi). */
  function normBaku(x) { return kataBaku(x).join(''); }
  /** v5.19.0: dua nama sama-sama punya angka dan angkanya beda (TELKOM REGIONAL 1 / 4) → pasti customer berbeda. */
  function angkaBeda(a, b) {
    var f = function (x) { return (kataBaku(x).join(' ').match(/\d+/g) || []).map(Number).join(','); }, p = f(a), q = f(b);
    return !!p && !!q && p !== q;
  }
  /** Daftar customer. v5.19.0: baris ber-Ke = tulisan lain yang sudah diputuskan sama dengan nama baku Ke (id & nm langsung menunjuk nama bakunya). */
  function siapkanCustomer(raw) {
    var semua = (raw || []).map(function (r) { return { CustID: s(r.CustID), Nama: s(r.Nama), NamaNorm: s(r.NamaNorm) || normBaku(r.Nama), Ke: s(r.Ke) }; }).filter(function (r) { return r.CustID && r.Nama; });
    var by = {}, id = {}, nm = {}, list = [], tulisan = [];
    semua.forEach(function (r) { by[r.CustID] = r; });
    var induk = function (r) { for (var i = 0; i < 20 && r.Ke && by[r.Ke]; i++) r = by[r.Ke]; return r; };
    semua.forEach(function (r) { var b = induk(r); id[r.CustID] = b; if (b === r) { list.push(r); if (!nm[r.NamaNorm]) nm[r.NamaNorm] = r; } else tulisan.push(r); });
    tulisan.forEach(function (r) { if (!nm[r.NamaNorm]) nm[r.NamaNorm] = id[r.CustID]; });
    return { list: list, id: id, nm: nm, tulisan: tulisan };
  }
  /** Kemiripan 0–1 (Levenshtein) dua kunci nama. */
  function skorMirip(a, b) {
    if (a === b) return 1;
    var la = a.length, lb = b.length, mx = Math.max(la, lb);
    if (!la || !lb || Math.abs(la - lb) / mx > 0.15) return 0;
    var prev = [], cur, i, j;
    for (j = 0; j <= lb; j++) prev[j] = j;
    for (i = 1; i <= la; i++) {
      cur = [i];
      for (j = 1; j <= lb; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      prev = cur;
    }
    return 1 - prev[lb] / mx;
  }
  var BATAS_MIRIP = 0.85;
  /** Nama baku termirip (≥85%), atau null. Yang angkanya beda tidak dihitung mirip (v5.19.0). */
  function bakuMirip(cu, nama) {
    var n = normBaku(nama);
    var best = null, sk = 0;
    if (n.length < 4) return null;
    cu.list.forEach(function (r) { var x = skorMirip(n, r.NamaNorm); if (x >= BATAS_MIRIP && x > sk && !angkaBeda(nama, r.Nama)) { sk = x; best = r; } });
    return best;
  }
  /** Cocokkan satu nama: {id} (sama persis setelah dibersihkan / baku baru) atau {id:'', mirip: CustID} (menunggu keputusan). */
  function cocokBaku(nama, ctx, out) {
    nama = t(nama); if (!nama) return { id: '' };
    var cu = ctx.ref.customer || (ctx.ref.customer = siapkanCustomer([])), n = normBaku(nama);
    if (!n) return { id: '' };
    if (cu.nm[n]) return { id: cu.nm[n].CustID };
    var m = bakuMirip(cu, nama);
    if (m) return { id: '', mirip: m.CustID };
    return { id: bakuBaru(nama, ctx, out) };
  }
  /** Daftarkan nama baku baru (server: ID dari ctx.idCustomer; browser tanpa ID → tetap pakai ejaan sendiri). */
  function bakuBaru(nama, ctx, out) {
    var cu = ctx.ref.customer, n = normBaku(nama);
    if (cu.nm[n]) return cu.nm[n].CustID;
    if (!ctx.idCustomer) return '';
    var r = { CustID: ctx.idCustomer(), Nama: t(nama), NamaNorm: n, CreatedAt: ctx.now, CreatedBy: ctx.user, UpdatedAt: ctx.now, UpdatedBy: ctx.user };
    cu.list.push(r); cu.id[r.CustID] = r; cu.nm[n] = r;
    if (ctx.custBaru) ctx.custBaru.push(r);
    if (out) out.customer.push(r);
    return r.CustID;
  }
  /** Atur CustID / EndCustID / CustMirip kontrak dari nama yang ditulis. DIRECT → End customer ikut nama baku Customer. */
  function aturBaku(k, ctx, out) {
    var direct = jenisCustomer(k.NamaPelanggan, k.EndCustomer) === 'DIRECT', a = cocokBaku(k.NamaPelanggan, ctx, out), mir = [];
    k.CustID = a.id; if (a.mirip) mir.push('pel:' + a.mirip);
    if (direct) k.EndCustID = a.id;
    else { var e = cocokBaku(k.EndCustomer, ctx, out); k.EndCustID = e.id; if (e.mirip) mir.push('end:' + e.mirip); }
    k.CustMirip = mir.join(';');
  }
  /** v5.19.0: nama yang ditulis di kontrak + nama bakunya: [{kol, tulis, id, mirip, dua}]. DIRECT = satu nama untuk Customer & End customer (dua). */
  function kolBaku(k) {
    var mr = bacaMirip(k), direct = jenisCustomer(k.NamaPelanggan, k.EndCustomer) === 'DIRECT', out = [];
    if (t(k.NamaPelanggan)) out.push({ kol: 'pel', tulis: t(k.NamaPelanggan), id: s(k.CustID), mirip: mr.pel || '', dua: direct });
    if (!direct && t(k.EndCustomer)) out.push({ kol: 'end', tulis: t(k.EndCustomer), id: s(k.EndCustID), mirip: mr.end || '', dua: false });
    return out;
  }
  /** Pasang nama baku id ke satu kolom kontrak; keputusan yang menunggu di kolom itu selesai. */
  function pasangBaku(k, x, id) {
    if (x.kol === 'pel') k.CustID = id; if (x.kol === 'end' || x.dua) k.EndCustID = id;
    var mr = bacaMirip(k); delete mr[x.kol]; k.CustMirip = Object.keys(mr).map(function (c) { return c + ':' + mr[c]; }).join(';');
  }
  /** Nama yang masih menunggu dicocokkan ulang (keputusan orang lain, aturan angka). true bila ada yang berubah. */
  function segarMirip(k, ctx, out) {
    var ubah = false;
    kolBaku(k).forEach(function (x) { if (!x.mirip) return; var r = cocokBaku(x.tulis, ctx, out); if (r.id) { pasangBaku(k, x, r.id); ubah = true; } });
    return ubah;
  }
  /** {pel: CustID, end: CustID} dari CustMirip. */
  function bacaMirip(k) { var o = {}; s(k && k.CustMirip).split(';').forEach(function (x) { var p = x.split(':'); if (p.length === 2 && p[1]) o[p[0]] = p[1]; }); return o; }
  /** Nama baku untuk tampilan/laporan: 'pel' atau 'end'. Belum ada baku → nama yang ditulis. */
  function namaBaku(k, kol, ref) {
    if (!k) return '';
    var cu = ref && ref.customer, id = kol === 'end' ? k.EndCustID : k.CustID, r = cu && cu.id[s(id)];
    return r ? r.Nama : t(kol === 'end' ? k.EndCustomer : k.NamaPelanggan);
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
    // v5.21.3: kontrak yang ikut kelompok / preceding memakai status induknya (tersimpan di Kontrak), bukan BAST miliknya sendiri yang berhenti
    if (t(bundle.k.IndukID)) return { status: s(bundle.k.StatusKontrak) === 'CLOSE' ? 'CLOSE' : 'OPEN', menunggu: false, sisa: s(bundle.k.SisaLokasi) };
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
  /** v5.16.0: kontrak dari Upload / Import tanpa UIC → SO-FF, sama seperti form Tambah kontrak. Ada kendala yang punya UIC otomatis → UIC kendala itu. */
  function uicSumber(data, f, ref) {
    if (t(data.sumber) !== 'UPLOAD' && t(data.sumber) !== 'IMPORT') return '';
    var kd = data.kendala ? [].concat(data.kendala)[0] : null, jp = kd && ref && ref.KD ? ref.KD[s(kd.Jenis)] : null;
    return (jp && uicKendala(jp, { Segment: f.Segment })) || 'SO-FF';
  }
  /** v5.15.3: kontrak OPEN di BAST Done yang UIC-nya masih kosong → diisi SO-FF. */
  function uicBastDone(k, adaKendala) { return !t(k.UIC) && s(k.TahapKontrak) === KODE_BAST_DONE && s(k.StatusKontrak) !== 'CLOSE' && !bool(k.Arsip) && !t(k.IndukID) && !adaKendala; }
  function bastDoneAktif(ref) { var x = ref && ref.T && ref.T[KODE_BAST_DONE]; return !!(x && x.Aktif && !x.Penutup); }
  /** v5.9.0: BAST yang Sertim AR-nya menunggu tanggal BAST (dari import/upload/Antrian). */
  function sertimTunda(x, ref) { return !!x && !bool(x.Dihapus) && x.KodeTahap === KODE_BAST_DONE && !t(x.TglBastDone) && (bool(x.SertimTunda) || !!t(x.TglSertimAR)) && !bastClose(x, ref); }
  var PESAN_BAST_DULU = 'Isi BAST Done dulu (tanggal BAST), baru bisa pindah ke Sertim AR.';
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
  // ------------------------------------------------------------------ v5.10.0 · kontrak saling terkait (adendum, BAKD / BAST Eksepsi, preceding)
  var LABEL_GRUP = { BAKD: 'BAKD', EKSEPSI: 'BAST Eksepsi' };
  var LABEL_IKUT = { BAKD: 'BAKD', EKSEPSI: 'BAST Eksepsi', PRECEDING: 'preceding' };
  var KENDALA_PRECEDING = 'BAST_PRECEDING';
  /** Pakai kata "kendala" (ada kendala aktif dan belum CLOSE) atau "tahap" setelah awalan. */
  function kataSI(p) { return /^KENDALA:/.test(s(p && p.kondisi)) ? 'kendala ' : 'tahap '; }
  /** No. BAKD Perikatan sudah diisi? (selama belum, No. kontrak induk = kode BAKD-xxxx). */
  function adaPerikatan(k) { return !!k && s(k.Grup) === 'BAKD' && !!t(k.NoKontrak) && normKey(k.NoKontrak) !== normKey(k.KodeGrup); }
  function noPerikatan(k) { return adaPerikatan(k) ? t(k.NoKontrak) : '(nomor perikatan menyusul)'; }
  var PESAN_PERIKATAN = 'Isi No. BAKD Perikatan dulu, baru BAST bisa diproses.';
  /** UPDATE SI dengan awalan. jenis: BAKD | PRECEDING | ADENDUM. p: hasil evalPush ({nilai, kondisi}). */
  function awalanSI(jenis, no, p) {
    var a = jenis === 'BAKD' ? 'BAST diproses dengan BAKD ' : jenis === 'PRECEDING' ? 'BAST Preceding ' : jenis === 'ADENDUM' ? 'Kontrak adendum ' : '';
    return a ? a + t(no) + ' ' + kataSI(p) + s(p.nilai) : s(p.nilai);
  }
  /** Kolom kontrak pengikut yang disalin dari induk (server). indukB = bundle induk lengkap. */
  function turunanIkut(k, indukB, ref) {
    var ik = indukB.k, jenis = s(k.Ikut), o = {};
    ['TahapKontrak', 'StatusKontrak', 'SisaLokasi', 'TglStatusBerubah', 'TglClose', 'UIC'].forEach(function (c) { o[c] = s(ik[c]); });
    o.JenisCustomer = jenisCustomer(k.NamaPelanggan, k.EndCustomer);
    if (jenis === 'PRECEDING') {
      var st = statusKontrak(indukB, ref), p = evalPush(indukB, ref, st);
      o.KendalaUmum = awalanSI('PRECEDING', ik.NoKontrak, p); o.KendalaDetil = p.detil;
    } else {
      o.KendalaUmum = s(ik.KendalaUmum); o.KendalaDetil = s(ik.KendalaDetil);   // BAKD: induk sudah berawalan; Eksepsi: biasa
      o.NilaiKontrak = s(ik.NilaiKontrak); o.PIC = s(ik.PIC) || s(k.PIC); o.PicPindah = s((t(ik.PIC) ? ik : k).PicPindah); o.KodeGrup = s(ik.KodeGrup);
    }
    return o;
  }
  /** Adendum ke-berapa (jumlah nomor lama berasal dari adendum). */
  function adendumKe(b) { return (b && b.alias || []).filter(function (a) { return a.Sumber === 'ADENDUM'; }).length; }
  /**
   * Kontrak mana yang dihitung di Laporan / export dan nilainya (sekali per kelompok).
   * BAKD: dihitung 1 kontrak = nomor BAKD (induk); kontrak terkait tidak dihitung. BAST Eksepsi: tiap kontrak dihitung, nilai total hanya di kontrak pertama.
   * Perpanjangan ber-preceding: tidak dihitung (selesai lewat preceding). list: baris Kontrak. Hasil {KontrakID: {dihitung, nilai, pertama}}.
   */
  function peranHitung(list) {
    var m = {}, induk = {}, anggota = {};
    (list || []).forEach(function (k) { induk[s(k.KontrakID)] = k; if (s(k.Ikut) === 'EKSEPSI' && t(k.IndukID)) (anggota[s(k.IndukID)] = anggota[s(k.IndukID)] || []).push(k); });
    var pertama = {};
    Object.keys(anggota).forEach(function (id) { var l = anggota[id].filter(function (k) { return !bool(k.Arsip) || jenisArsip(k) === 'SELESAI'; }); if (!l.length) l = anggota[id];
      l.sort(function (a, b) { return s(a.KontrakID) < s(b.KontrakID) ? -1 : 1; }); pertama[id] = s(l[0].KontrakID); });
    (list || []).forEach(function (k) {
      var kid = s(k.KontrakID), ikut = s(k.Ikut), g = s(k.Grup), n = num(k.NilaiKontrak, 0);
      if (g === 'EKSEPSI') m[kid] = { dihitung: false, nilai: 0 };
      else if (ikut === 'BAKD' || ikut === 'PRECEDING') m[kid] = { dihitung: false, nilai: 0 };
      else if (ikut === 'EKSEPSI') { var ik = induk[s(k.IndukID)], pt = pertama[s(k.IndukID)] === kid; m[kid] = { dihitung: true, nilai: pt ? (ik ? num(ik.NilaiKontrak, 0) : n) : 0, pertama: pt }; }
      else m[kid] = { dihitung: true, nilai: n };
    });
    return m;
  }
  /** Sel sheet berisi banyak nomor → daftar nomor (pisah baris baru, titik koma, koma, " / "). */
  function pecahSel(raw) { return s(raw).split(/\n|;|,|\s+\/\s+/).map(t).filter(function (x) { return x.length >= 5 && /\d/.test(x); }); }
  /** Aturan Nilai Push tidak dipakai lagi sejak F4a.2: tidak ada celah. */
  function celahAturan() { return []; }

  // ------------------------------------------------------------------ turunan kontrak
  var KOL_TURUNAN = ['JenisCustomer', 'TahapKontrak', 'StatusKontrak', 'SisaLokasi', 'KendalaUmum', 'KendalaDetil', 'TglStatusBerubah', 'TglClose'];
  function turunan(bundle, ref, now) {
    var k = bundle.k;
    // v5.10.0: kontrak pengikut (BAKD / BAST Eksepsi / perpanjangan ber-preceding): tahap, status & UPDATE SI disalin server dari kontrak induk
    if (t(k.IndukID)) { var oi = { JenisCustomer: jenisCustomer(k.NamaPelanggan, k.EndCustomer) }; KOL_TURUNAN.forEach(function (c) { if (c !== 'JenisCustomer') oi[c] = s(k[c]); }); return oi; }
    var st = statusKontrak(bundle, ref), tahap = tahapKontrak(bundle, ref), p = evalPush(bundle, ref, st, tahap);
    if (s(k.Grup) === 'BAKD') p = { nilai: awalanSI('BAKD', noPerikatan(k), p), detil: p.detil };   // nomor BAKD sendiri di sheet unit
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
                JumlahLokasi: k.JumlahLokasi, PIC: k.PIC, TahunProject: k.TahunProject,
                OrderInternal: hidup(bundle.order).length || bool(k.SOBelum) || t(k.Grup) ? 'ada' : '' };   // v5.10.0: nomor BAKD / Eksepsi tidak punya SO/MI sendiri   // SO/MI boleh ditandai "belum ditemukan"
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
  var LABEL_ARSIP = { SELESAI: 'Selesai', DOBEL: 'Dobel', BATAL: 'Batal', KENDALA: 'Kendala', PINDAH: 'Pindah unit' };
  /** Jenis arsip manual/otomatis; data lama tanpa jenis: CLOSE = Selesai, lainnya = Batal. */
  function jenisArsip(k) { return s(k.JenisArsip) || (s(k.StatusKontrak) === 'CLOSE' ? 'SELESAI' : 'BATAL'); }
  /** Kontrak diarsipkan yang nilai akhirnya tetap ditulis sekali ke sheet unit (Selesai, karena kendala; pindah unit: hanya UIC + UPDATE SI kosong). */
  function arsipTulis(k) { var j = jenisArsip(k); return bool(k.Arsip) && (j === 'SELESAI' || j === 'KENDALA' || j === 'PINDAH'); }
  /** Arsip yang boleh dibuka lagi oleh PIC (bukan admin): karena kendala, pindah unit. */
  function arsipBukaPic(k) { var j = s(k.JenisArsip); return j === 'KENDALA' || j === 'PINDAH'; }
  /** UIC otomatis jenis kendala: kode UIC, COMM-SEG (COMM-<segment kontrak>), atau ''/MANUAL (tidak diubah). */
  function uicKendala(jp, k) { var v = s(jp.UicOtomatis); if (!v || v === 'MANUAL') return ''; if (v === 'COMM-SEG') return t(k.Segment) ? 'COMM-' + t(k.Segment).toUpperCase() : ''; return v; }
  function kosongkanDetil(k, ctx, lg) { if (t(k.UpdateDetil)) { lg('UPDATE_DETIL', 'Kontrak', k.KontrakID, LABEL.UpdateDetil, k.UpdateDetil, '', 'dikosongkan: pindah tahap'); k.UpdateDetil = ''; } }
  /** Teks SO/MI untuk tampilan: apa adanya; data lama (MI tanpa awalan) diberi "MI ". */
  function teksOrder(o) { var no = s(o.NoOrder); return /^(SO|MI)\b/i.test(no) || s(o.JenisOrder).toUpperCase() !== 'MI' ? no : 'MI ' + no; }
  /** Kunci pencocokan SO/MI di daftar teks: jenis + nomor tanpa awalan ("MI.9800" = "MI 9800" = MI "9800"). */
  function kunciOrder(j, no) { return s(j).toUpperCase() + '|' + normKey(tanpaAwalan(no)); }
  /** v5.10.1: nomor SO disimpan angkanya saja ("so-010272", "SO 10271", "SO.10222", "SO11323" → tanpa "SO").
   *  v5.10.2: nomor MI TIDAK diubah (format resminya memang "MI.9801/xxx/xxx/xxx/2026"). */
  var RE_AWALAN_SO = /^SO(?=[\s.:\-_#\/]*[0-9])[\s.:\-_#\/]*/i, RE_AWALAN_SOMI = /^(SO|MI)(?=[\s.:\-_#\/]*[0-9])[\s.:\-_#\/]*/i;
  function angkaOrder(no) { return t(s(no).replace(RE_AWALAN_SO, '')); }
  /** Hanya untuk mencocokkan (tidak disimpan): "MI.9800" = "MI 9800" = "9800", "SO 10271" = "10271". */
  function tanpaAwalan(no) { return t(s(no).replace(RE_AWALAN_SOMI, '')); }
  function jenisDariTeks(no) { var m = t(no).match(/^(SO|MI)(?=\b|[\s.:\-_#\/]*[0-9])/i); return m ? m[1].toUpperCase() : ''; }
  function barisOrder(kid, n, o, ctx) {
    var j = t(o.JenisOrder).toUpperCase(), no = angkaOrder(o.NoOrder);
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
              Keterangan: t(data.Keterangan), Status: x.Penutup ? 'CLOSE' : 'OPEN', Dihapus: 'FALSE', CreatedAt: ctx.now, CreatedBy: ctx.user, UpdatedAt: ctx.now, UpdatedBy: ctx.user, Version: '1',
              TglBastDone: tglIsi(data.TglBastDone, 'Tanggal BAST'), TglSertimAR: tglIsi(data.TglSertimAR, 'Tanggal Sertim BAST'), PenerimaAR: t(data.PenerimaAR), SertimTunda: bool(data.SertimTunda) ? 'TRUE' : '' };
    if (b.CakupanLokasi !== '') wajib(/^\d+$/.test(b.CakupanLokasi), 'Cakupan lokasi harus angka.');
    // v5.9.0: Sertim AR hanya setelah BAST Done bertanggal (semua jalur)
    if (x.Penutup && bastDoneAktif(ctx.ref)) wajib(b.TglBastDone, PESAN_BAST_DULU, 'BAST_DONE_DULU');
    return b;
  }
  function cariBaris(list, kunci, nilai, nama) { var r = (list || []).filter(function (x) { return x[kunci] === nilai; })[0]; wajib(r, nama + ' tidak ditemukan. Muat ulang data.', 'TIDAK_ADA'); return r; }
  /** v4.9.0 (F5.1): operasi dari detail kontrak yang memindahkan PIC ke pengubah. Bukan: atur PIC, arsip, buat, verifikasi. */
  var OP_AMBIL = { 'kontrak.ubah': 1, 'kontrak.unarsip': 1, 'alias.tambah': 1, 'order.simpan': 1, 'order.daftar': 1, 'order.hapus': 1, 'kendala.pilih': 1,
                   'kendala.buka': 1, 'kendala.tutup': 1, 'bast.tambah': 1, 'bast.ubah': 1, 'bast.tahap': 1 };
  /** PIC tujuan bila pengubah mengambil alih kontrak ini, atau '' (tetap). ADMIN tidak; tanpa Alias PIC tidak; kontrak tanpa PIC hanya oleh pemilik izin pic.atur. */
  var OP_BAST = { 'bast.tambah': 1, 'bast.ubah': 1, 'bast.tahap': 1, 'kendala.buka': 1, 'kendala.tutup': 1, 'kendala.pilih': 1 };
  function picAmbil(k, ctx) {
    if (k && (s(k.Ikut) === 'BAKD' || s(k.Ikut) === 'EKSEPSI')) return '';   // v5.10.0: PIC kontrak terkait ikut kelompoknya
    var al = t(ctx.alias), pic = t(k && k.PIC);
    if (!al || s(ctx.role).toUpperCase() === 'ADMIN' || pic === al) return '';
    if (!pic && !punya(ctx, 'pic.atur')) return '';
    return al;
  }
  /** v5.21.1: perpindahan PIC otomatis terakhir { lama, baru }, hanya bila PIC sekarang masih hasil perpindahan itu; selain itu null. */
  function picPindah(k) {
    var x = s(k && k.PicPindah).split(' → '), pic = t(k && k.PIC);
    return x.length === 2 && x[0] && pic && x[1] === pic ? { lama: x[0], baru: x[1] } : null;
  }
  /**
   * v5.21.2 · Kontrak.UbahAkhir = "akun~waktu~apa": perubahan terakhir yang BUKAN pembagian PIC (kolom Terakhir diubah). Kosong = belum pernah diubah sejak dibuat.
   * apaUbah: daftar Log satu operasi → "Nilai, Judul"; '' = tidak dihitung (atur PIC, verifikasi, isian otomatis yang ikut).
   */
  function apaUbah(logs) {
    var ada = [];
    (logs || []).forEach(function (l) {
      var a = s(l.aksi), x = '';
      if (/^(otomatis|migrasi|dikosongkan)/.test(s(l.catatan))) return;
      if (a === 'UBAH_KONTRAK') x = s(l.field) === LABEL.SOBelum ? 'SO/MI' : s(l.field) || 'Data kontrak';
      else if (a === 'UPDATE_DETIL') x = LABEL.UpdateDetil;
      else if (a === 'ATUR_UIC') x = 'UIC';
      else if (a === 'UBAH_TAHAP' || a === 'REOPEN') x = 'Tahap';
      else if (/_(BAST|DOKTAGIH)$/.test(a)) x = 'BAST';
      else if (/_KENDALA$/.test(a)) x = 'Kendala';
      else if (/_ORDER$/.test(a)) x = 'SO/MI';
      else if (a === 'ADENDUM' || a === 'TAMBAH_ALIAS' || a === 'LEPAS_GANTI') x = LABEL.NoKontrak;
      else if (a === 'ARSIP_KONTRAK') x = 'Arsip';
      if (x && ada.indexOf(x) < 0) ada.push(x);
    });
    return ada.slice(0, 3).join(', ') + (ada.length > 3 ? ', …' : '');
  }
  function tulisUbahAkhir(user, waktu, apa) { return [user, waktu, apa].map(function (x) { return s(x).replace(/~/g, ' '); }).join('~'); }
  /** { user, waktu, apa, buat }: perubahan terakhir selain pembagian PIC; belum pernah → saat kontrak dibuat (buat: true). indukK: kontrak yang memegang BAST-nya (kontrak terkait) ikut dihitung. */
  function ubahAkhir(k, indukK) {
    var baca = function (x) { var p = s(x && x.UbahAkhir).split('~'); return p[0] && p[1] ? { user: p[0], waktu: p[1], apa: s(p[2]), buat: false } : null; }, a = baca(k), b = baca(indukK);
    if (b && (!a || b.waktu > a.waktu)) a = b;
    return a || { user: s(k && k.CreatedBy), waktu: s(k && k.CreatedAt), apa: '', buat: true };
  }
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
    var out = { bundle: b, log: [], riwayat: [], alias: [], customer: [] }, k = b.k;
    var akanAmbil = !!(data.ambil && OP_AMBIL[op] && k && picAmbil(k, ctx));   // v4.9.0: PIC akan pindah → tidak dicatat "bantu"
    var lg = function (aksi, entitas, id, field, lama, baru, cat) {
      out.log.push({ aksi: aksi, entitas: entitas, id: id, field: field || '', lama: s(lama), baru: s(baru), catatan: [cat || '', akanAmbil ? '' : catatBantu(b, ctx)].filter(Boolean).join(' · ') });
    };
    if (op !== 'kontrak.buat') { wajib(k, 'Kontrak tidak ditemukan.', 'TIDAK_ADA'); wajib(!bool(k.Arsip) || op === 'kontrak.unarsip', 'Kontrak ini diarsipkan. Kembalikan dari arsip dulu untuk mengubahnya.', 'DIARSIPKAN'); }
    // v5.10.0: BAST, tahap & kendala kontrak pengikut diurus di kontrak induknya
    if (k && t(k.IndukID) && OP_BAST[op]) throw galat('IKUT_INDUK', 'BAST kontrak ini mengikuti ' + (s(k.Ikut) === 'PRECEDING' ? 'kontrak preceding' : LABEL_IKUT[s(k.Ikut)] + ' ' + (t(k.KodeGrup) || '')) + '. Ubah tahap & kendala lewat kontrak itu.');
    if (k && (op === 'bast.tahap' || op === 'bast.tambah') && s(k.Grup) === 'BAKD' && !adaPerikatan(k)) throw galat('BAKD_PERIKATAN', PESAN_PERIKATAN);

    if (op === 'kontrak.buat') {
      cekIzin(ctx, 'kontrak.daftar');
      var f = rapikanKontrak(data.f || {});
      wajib('NoKontrak' in f, 'No. kontrak wajib diisi.'); wajib('JudulKontrak' in f, 'Judul kontrak wajib diisi.');
      if (!punya(ctx, 'pic.atur')) f.PIC = t(ctx.alias);
      if (!f.JenisDok) f.JenisDok = tebakJenisDok(f.NoKontrak);
      var kid = data.KontrakID || ctx.idKontrak();
      k = b.k = { KontrakID: kid, NoKontrak: f.NoKontrak, NoKontrakNorm: normKey(f.NoKontrak), JenisDok: s(f.JenisDok), TahunProject: s(f.TahunProject), Populasi: s(f.Populasi),
        NamaPelanggan: s(f.NamaPelanggan), EndCustomer: s(f.EndCustomer), JudulKontrak: f.JudulKontrak, Segment: s(f.Segment), NilaiKontrak: s(f.NilaiKontrak), JumlahLokasi: s(f.JumlahLokasi),
        PIC: s(f.PIC), UIC: s(f.UIC) || uicSumber(data, f, ctx.ref), UpdateDetil: s(f.UpdateDetil), SOBelum: s(f.SOBelum), InfoSumber: t(data.infoSumber), JenisCustomer: '', TahapKontrak: '', StatusKontrak: '', SisaLokasi: '', KendalaUmum: '', KendalaDetil: '', TglStatusBerubah: ctx.now,
        PerluVerifikasi: 'FALSE',   // F4a.2: tanpa verifikasi (import & Antrian dianggap sudah benar)
        Arsip: 'FALSE', AlasanArsip: '', SumberAwal: t(data.sumber) || 'MANUAL', TglClose: '', CustID: '', EndCustID: '', CustMirip: '',
        CreatedAt: ctx.now, CreatedBy: ctx.user, UpdatedAt: ctx.now, UpdatedBy: ctx.user, Version: '0' };
      aturBaku(k, ctx, out);
      var seen = {};
      (data.orders || []).filter(function (o) { return t(o.NoOrder); }).forEach(function (o, i) {
        var r = barisOrder(kid, i + 1, o, ctx); wajib(!seen[r.NoOrderNorm], 'Ada nomor SO/MI yang dobel: ' + r.NoOrder + '.'); seen[r.NoOrderNorm] = 1; b.order.push(r);
      });
      lg('BUAT_KONTRAK', 'Kontrak', kid, '', '', f.NoKontrak, (data.catatan || 'input manual') + (f.PIC ? '; PIC ' + f.PIC : ''));
      if (data.buatBast !== false) {
        // v5.9.0: tahap awal Sertim AR tanpa tanggal BAST → BAST berhenti di BAST Done tanpa tanggal + Perlu Perhatian (import, upload, Antrian). Input manual ditolak.
        var tAw = t(data.tahapAwal), tAwR = ctx.ref.T[tAw];
        if (tAwR && tAwR.Penutup && !tglIsi(data.tglBastDone, 'Tanggal BAST') && bastDoneAktif(ctx.ref)) {
          wajib(t(data.sumber) && t(data.sumber) !== 'MANUAL', PESAN_BAST_DULU, 'BAST_DONE_DULU');
          tAw = KODE_BAST_DONE; data.sertimTunda = true;
        }
        var nb = bastBaru(b, ctx, { DokTagih: data.dokTagih, KodeTahap: tAw, TglTahapMulai: data.tglTahap, Keterangan: data.ketBast,
          CakupanOrder: b.order.map(function (o) { return o.NoOrder; }).join(', '), TglBastDone: data.tglBastDone, TglSertimAR: data.tglSertim, PenerimaAR: data.penerimaAR, SertimTunda: data.sertimTunda });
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
      var p = rapikanKontrak(data.f || {}), grupAng = s(k.Ikut) === 'BAKD' || s(k.Ikut) === 'EKSEPSI';
      if (grupAng) { ['NilaiKontrak', 'PIC'].forEach(function (c) { if (c in p && s(p[c]) !== s(k[c])) throw galat('IKUT_INDUK', (c === 'PIC' ? 'PIC' : 'Nilai') + ' kontrak ini ikut ' + LABEL_IKUT[s(k.Ikut)] + ' ' + s(k.KodeGrup) + '. Ubah di sana.'); }); }
      if ('PIC' in p && p.PIC !== s(k.PIC)) { cekIzin(ctx, 'pic.atur'); out.picManual = true; k.PicPindah = ''; }
      // v5.10.0: adendum = nomor baru jadi No. kontrak, nomor lama disimpan sebagai alias (ADMIN & PIC kontrak)
      var noAdd = t(data.adendum);
      if (noAdd) {
        wajib(s(ctx.role).toUpperCase() === 'ADMIN' || (t(ctx.alias) && t(ctx.alias) === t(k.PIC)), 'Hanya ADMIN atau PIC kontrak ini yang bisa mencatat adendum.', 'IZIN_DITOLAK');
        wajib(noAdd.length <= 120, 'No. kontrak adendum terlalu panjang.');
        wajib(normKey(noAdd) !== s(k.NoKontrakNorm), 'Nomor adendum sama dengan nomor kontrak sekarang.');
        var nLama = t(k.NoKontrak), ke = adendumKe(b) + 1, alA = { AliasNorm: normKey(nLama), NoAsli: nLama, KontrakID: k.KontrakID, Sumber: 'ADENDUM', Catatan: 'adendum ke-' + ke + ' → ' + noAdd, CreatedAt: ctx.now, CreatedBy: ctx.user };
        b.alias = (b.alias || []).filter(function (a) { return a.AliasNorm !== alA.AliasNorm; }); b.alias.push(alA); out.alias.push(alA);
        lg('ADENDUM', 'Kontrak', k.KontrakID, LABEL.NoKontrak, nLama, noAdd, 'adendum ke-' + ke);
        k.NoKontrak = noAdd; k.NoKontrakNorm = normKey(noAdd); delete p.NoKontrak; out.adendum = ke;
      }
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
      if (ubah.indexOf('NamaPelanggan') >= 0 || ubah.indexOf('EndCustomer') >= 0) aturBaku(k, ctx, out);   // v5.9.0
      if (!ubah.length && !noAdd) out.kosong = true;
    } else if (op === 'kontrak.pic') {
      cekIzin(ctx, 'pic.atur');
      if (s(k.Ikut) === 'BAKD' || s(k.Ikut) === 'EKSEPSI') throw galat('IKUT_INDUK', 'PIC ' + k.NoKontrak + ' ikut ' + LABEL_IKUT[s(k.Ikut)] + ' ' + s(k.KodeGrup) + '. Atur PIC di sana.');
      var pic = t(data.PIC);
      if (pic === s(k.PIC)) out.kosong = true; else { lg('ATUR_PIC', 'Kontrak', k.KontrakID, 'PIC', k.PIC, pic, data.massal ? 'atur PIC massal' : ''); k.PIC = pic; k.PicPindah = ''; }
    } else if (op === 'kontrak.arsip') {
      cekIzin(ctx, 'kontrak.arsip');
      // F4b.2: alasan Selesai / Dobel / Batal (+ catatan; wajib untuk Dobel/Batal). Pemanggil lama: hanya teks alasan.
      var ja = t(data.jenis).toUpperCase(), cat = t(data.catatan);
      if (!ja) { wajib(t(data.alasan), 'Alasan wajib diisi.'); ja = s(k.StatusKontrak) === 'CLOSE' ? 'SELESAI' : 'BATAL'; cat = t(data.alasan); }
      wajib(LABEL_ARSIP[ja] && ja !== 'KENDALA' && ja !== 'PINDAH', 'Alasan arsip harus Selesai, Dobel, atau Batal.');
      if (ja !== 'SELESAI') wajib(cat, 'Catatan wajib diisi untuk alasan ' + LABEL_ARSIP[ja] + '.');
      wajib(!bool(k.Arsip), 'Kontrak ini sudah diarsipkan.');
      k.Arsip = 'TRUE'; k.JenisArsip = ja; k.AlasanArsip = LABEL_ARSIP[ja] + (cat ? ' — ' + cat : ''); lg('ARSIP_KONTRAK', 'Kontrak', k.KontrakID, 'Arsip', 'tidak', 'ya', k.AlasanArsip);
    } else if (op === 'kontrak.pindahUnit') {
      // v4.7.0: kontrak dipindah ke unit lain (Ikuti sheet): UIC diganti, kontrak diarsipkan "Pindah unit" (tetap tersimpan & bisa dicari / dibuka lagi).
      // Ke sheet unit ditulis sekali: UIC yang benar + UPDATE SI dikosongkan.
      cekIzin(ctx, 'kontrak.update');
      var uP = t(data.UIC), catP = t(data.catatan);
      wajib(uP, 'Pilih UIC unit tujuan.'); wajib(catP, 'Keterangan wajib diisi.');
      wajib(uP !== 'SO-FF', 'Pindah unit harus ke UIC selain SO-FF.');
      wajib(!bool(k.Arsip), 'Kontrak ini sudah diarsipkan.');
      if (uP !== t(k.UIC)) { lg('ATUR_UIC', 'Kontrak', k.KontrakID, 'UIC', k.UIC, uP, 'pindah unit: ' + catP); k.UIC = uP; }
      k.Arsip = 'TRUE'; k.JenisArsip = 'PINDAH'; k.AlasanArsip = 'Pindah unit ke ' + uP + ' — ' + catP; lg('ARSIP_KONTRAK', 'Kontrak', k.KontrakID, 'Arsip', 'tidak', 'ya', k.AlasanArsip);
    } else if (op === 'kontrak.unarsip') {
      // diarsipkan karena kendala (mis. Kontrak Perpanjangan) / pindah unit: PIC boleh membuka lagi → kendala selesai, UIC SO-FF, Update detil kosong
      var olehKendala = arsipBukaPic(k);
      cekIzin(ctx, 'kontrak.update');   // v4.9.0: semua MASTER boleh mengembalikan arsip (sebelumnya arsip Selesai/Dobel/Batal hanya ADMIN)
      if (olehKendala) {
        kendalaAktif(b).forEach(function (x) { var jx = ctx.ref.KD[x.Jenis]; if (!jx || !jx.Arsipkan) return; x.Status = 'SELESAI'; x.Selesai = ctx.now; x.DiselesaikanOleh = ctx.user; x.CatatanSelesai = 'kontrak dibuka lagi'; x.Version = s(num(x.Version) + 1);
          lg('TUTUP_KENDALA', 'Kendala', x.KendalaID, 'Status', 'AKTIF', 'SELESAI', 'kontrak dibuka lagi'); });
        if (s(k.StatusKontrak) !== 'CLOSE' && t(k.UIC) !== 'SO-FF') { lg('ATUR_UIC', 'Kontrak', k.KontrakID, 'UIC', k.UIC, 'SO-FF', 'otomatis: kontrak dibuka lagi'); k.UIC = 'SO-FF'; }
        kosongkanDetil(k, ctx, lg);
      }
      // v5.22.0: kontrak awal dibuka lagi → kaitan ke kontrak pengganti dilepas (kontrak penggantinya tetap ada)
      if (t(k.PenggantiID)) { lg('LEPAS_GANTI', 'Kontrak', k.KontrakID, 'Kontrak pengganti', k.PenggantiID, '', 'dibuka lagi'); k.PenggantiID = ''; }
      var jLama = s(k.JenisArsip);
      k.Arsip = 'FALSE'; k.AlasanArsip = ''; k.JenisArsip = ''; lg('ARSIP_KONTRAK', 'Kontrak', k.KontrakID, 'Arsip', 'ya', 'tidak', olehKendala ? 'dibuka lagi (arsip ' + (jLama === 'PINDAH' ? 'pindah unit' : 'karena kendala') + ')' + (t(data.catatan) ? ': ' + t(data.catatan) : '') : 'dikembalikan dari arsip');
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
        // v5.10.1: disimpan angkanya saja ("SO 10271" → "10271", "MI.9800" → MI "9800"); tanpa awalan = SO
        var j = jenisDariTeks(x) || 'SO', no = angkaOrder(x), nn = kunciOrder(j, no);
        wajib(no, 'Nomor SO/MI kosong.'); if (lihat[nn]) return; lihat[nn] = 1; mau.push({ JenisOrder: j, NoOrder: no, nn: nn });
      });
      var hid = hidup(b.order), adaUbahO = false;
      hid.forEach(function (x) { if (!lihat[kunciOrder(x.JenisOrder, x.NoOrder)]) { x.Dihapus = 'TRUE'; x.UpdatedAt = ctx.now; x.UpdatedBy = ctx.user; x.Version = s(num(x.Version) + 1); lg('HAPUS_ORDER', 'OrderInternal', x.OrderID, 'NoOrder', x.NoOrder, '', ''); adaUbahO = true; } });
      mau.forEach(function (o2) {
        var lama2 = hid.filter(function (x) { return kunciOrder(x.JenisOrder, x.NoOrder) === o2.nn; })[0];
        if (lama2) {
          var ub = false;
          if (lama2.JenisOrder !== o2.JenisOrder) { lg('UBAH_ORDER', 'OrderInternal', lama2.OrderID, 'JenisOrder', lama2.JenisOrder, o2.JenisOrder); lama2.JenisOrder = o2.JenisOrder; ub = true; }
          if (s(lama2.NoOrder) !== o2.NoOrder) { lg('UBAH_ORDER', 'OrderInternal', lama2.OrderID, 'NoOrder', lama2.NoOrder, o2.NoOrder, 'angka saja'); lama2.NoOrder = o2.NoOrder; lama2.NoOrderNorm = normKey(o2.NoOrder); ub = true; }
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
        // v4.7.0: kendala yang mengarsipkan (mis. CANCEL) membawa keterangan dari modal konfirmasi → jadi Update detil; wajib bila jenisnya wajib keterangan
        var ketArsip = jp && jp.Arsipkan && !t(jp.DetilOtomatis) ? t(data.UpdateDetil).replace(/\s*\n\s*/g, ' ').slice(0, 500) : '';
        if (jp && jp.Arsipkan && !t(jp.DetilOtomatis) && jp.WajibKeterangan) wajib(ketArsip, 'Keterangan wajib diisi untuk kendala ' + jp.Label + ' (mis. alasan batal).');
        if (ketArsip && ketArsip !== t(k.UpdateDetil)) { lg('UPDATE_DETIL', 'Kontrak', k.KontrakID, LABEL.UpdateDetil, k.UpdateDetil, ketArsip, 'kendala ' + jp.Label); k.UpdateDetil = ketArsip; }
        if (jp && t(jp.DetilOtomatis) && t(jp.DetilOtomatis) !== t(k.UpdateDetil)) { lg('UPDATE_DETIL', 'Kontrak', k.KontrakID, LABEL.UpdateDetil, k.UpdateDetil, jp.DetilOtomatis, 'otomatis: kendala ' + jp.Label); k.UpdateDetil = t(jp.DetilOtomatis); }
        var ketP = t(data.Keterangan) || t(k.UpdateDetil);
        // v4.6.1: kendala dipilih dulu, Update detil diisi sesudahnya (keterangan kendala = Update detil saat itu, boleh kosong)
        aktifK.forEach(function (x) { x.Status = 'SELESAI'; x.Selesai = ctx.now; x.DiselesaikanOleh = ctx.user; x.CatatanSelesai = jp ? 'diganti kendala ' + jp.Label : 'tidak ada kendala'; x.Version = s(num(x.Version) + 1);
          lg('TUTUP_KENDALA', 'Kendala', x.KendalaID, 'Status', 'AKTIF', 'SELESAI', x.CatatanSelesai); });
        if (jp) {
          var bo = bastOpen(b, ctx.ref).sort(function (x, y) { return num((ctx.ref.T[x.KodeTahap] || {}).Urutan, 999) - num((ctx.ref.T[y.KodeTahap] || {}).Urutan, 999); });
          var bp = bo[0] || hidup(b.bast).slice(-1)[0];
          wajib(bp, 'Kontrak ini belum punya BAST. Tambahkan BAST dulu.');
          wajib(!bastClose(bp, ctx.ref), 'Kontrak sudah Closed. Untuk membuka lagi, pakai kendala pemicu reopen di kartu BAST.', 'SUDAH_CLOSE');
          var nk2 = b.kend.filter(function (x) { return x.BASTID === bp.BASTID; }).length + 1;
          var kp = { KendalaID: bp.BASTID + '-K' + nk2, BASTID: bp.BASTID, KontrakID: k.KontrakID, Jenis: jp.Kode, Keterangan: ketP, Status: 'AKTIF', Mulai: ctx.now,
                     DibuatOleh: ctx.user, Selesai: '', DiselesaikanOleh: '', CatatanSelesai: '', Version: '1' };
          b.kend.push(kp); lg('BUKA_KENDALA', 'Kendala', kp.KendalaID, 'Jenis', '', jp.Kode, ketP);
        }
        // F4b.2: UIC otomatis dari jenis kendala; tanpa kendala = FF; kendala ber-"arsipkan" → kontrak diarsipkan (bisa dibuka lagi)
        var uicK = jp ? uicKendala(jp, k) : 'SO-FF';
        if (!jp && !aktifK.length) uicK = '';
        // v4.7.2: UIC tidak bisa ditentukan otomatis (segment kosong / pilih manual) → UIC dari jendela konfirmasi; wajib untuk kendala yang mengarsipkan (sesudahnya UIC tidak bisa diubah)
        if (jp && !uicK && t(data.UIC)) {
          uicK = t(data.UIC);
          var segU = (/^COMM-(.+)$/.exec(uicK) || [])[1];
          if (segU && !t(k.Segment) && (ctx.ref.segment || []).some(function (x) { return x.Kode === segU && x.Aktif; })) { lg('UBAH_KONTRAK', 'Kontrak', k.KontrakID, LABEL.Segment, '', segU, 'ikut UIC ' + uicK); k.Segment = segU; }
        }
        if (jp && jp.Arsipkan && !bool(k.Arsip)) wajib(uicK, 'Pilih UIC untuk kendala ' + jp.Label + ' (segment kontrak belum diisi).');
        if (uicK && uicK !== t(k.UIC)) { lg('ATUR_UIC', 'Kontrak', k.KontrakID, 'UIC', k.UIC, uicK, jp ? 'otomatis: kendala ' + jp.Label : 'otomatis: tidak ada kendala'); k.UIC = uicK; }
        if (jp && jp.UicOtomatis === 'COMM-SEG' && !t(k.Segment) && !t(data.UIC)) out.uicManual = true;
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
      wajib(!bastClose(bt, ctx.ref), 'BAST ini sudah Closed. Untuk membukanya lagi, buka kendala pemicu reopen (mis. Revisi Dokumen).', 'SUDAH_CLOSE');
      if (bt.KodeTahap === ke.Kode) { out.kosong = true; }
      else {
        var mundur = dari && ke.Urutan < dari.Urutan;
        if (mundur) wajib(t(data.ket), 'Mundur tahap wajib disertai keterangan.');
        lg('UBAH_TAHAP', 'BAST', bt.BASTID, 'KodeTahap', bt.KodeTahap, ke.Kode, t(data.ket) + (mundur ? (t(data.ket) ? ' ' : '') + '(mundur)' : ''));
        // F4b.1: tanggal BAST Done; serah terima AR (tanggal + nama penerima). Browser mewajibkan isian; bila kosong (impor/API) = hari ini.
        if (ke.Kode === KODE_BAST_DONE) { var tgd = tglIsi(data.TglBastDone, 'Tanggal BAST Done') || s(ctx.now).slice(0, 10); if (tgd !== s(bt.TglBastDone)) lg('UBAH_BAST', 'BAST', bt.BASTID, LABEL.TglBastDone, bt.TglBastDone, tgd); bt.TglBastDone = tgd; }
        if (ke.Penutup) {
          // v5.9.0: Sertim AR terkunci sampai BAST Done bertanggal
          var tbd = tglIsi(data.TglBastDone, 'Tanggal BAST Done') || s(bt.TglBastDone);
          wajib(tbd || !bastDoneAktif(ctx.ref), PESAN_BAST_DULU, 'BAST_DONE_DULU');
          if (tbd !== s(bt.TglBastDone)) { lg('UBAH_BAST', 'BAST', bt.BASTID, LABEL.TglBastDone, bt.TglBastDone, tbd); bt.TglBastDone = tbd; }
          var tgs = tglIsi(data.TglSertimAR, 'Tanggal serah terima AR') || s(bt.TglSertimAR) || s(ctx.now).slice(0, 10), pen = t(data.PenerimaAR) || t(bt.PenerimaAR);
          wajib(!tbd || tgs >= tbd, 'Tanggal Sertim AR tidak boleh sebelum tanggal BAST Done.');
          wajib(pen.length <= 80, 'Nama penerima AR maksimal 80 karakter.');
          lg('UBAH_BAST', 'BAST', bt.BASTID, LABEL.TglSertimAR, bt.TglSertimAR, tgs); bt.TglSertimAR = tgs;
          if (pen !== s(bt.PenerimaAR)) lg('UBAH_BAST', 'BAST', bt.BASTID, LABEL.PenerimaAR, bt.PenerimaAR, pen); bt.PenerimaAR = pen;
        }
        bt.KodeTahap = ke.Kode; bt.TglTahapMulai = ctx.now; bt.Status = ke.Penutup ? 'CLOSE' : 'OPEN'; bt.SertimTunda = '';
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
        wajib(jk.MemicuReopen, 'BAST ini sudah Closed. Hanya kendala pemicu reopen (mis. Revisi Dokumen, Return Customer) yang bisa dibuka.', 'SUDAH_CLOSE');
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

    // v4.9.0 (F5.1): perubahan dari detail kontrak (data.ambil) oleh MASTER lain → PIC pindah ke dia (tanpa notif ke PIC lama)
    if (data.ambil && OP_AMBIL[op] && !out.kosong && !out.picManual) {
      var picB = picAmbil(b.k, ctx);
      if (picB) { out.log.push({ aksi: 'PIC_OTOMATIS', entitas: 'Kontrak', id: b.k.KontrakID, field: 'PIC', lama: s(b.k.PIC), baru: picB, catatan: 'otomatis: ' + (t(ctx.nama) || ctx.user) + ' mengubah kontrak' });
                  out.picLama = s(b.k.PIC); out.picBaru = picB; b.k.PicPindah = t(b.k.PIC) ? t(b.k.PIC) + ' → ' + picB : ''; b.k.PIC = picB; }
    }
    var stLama = op === 'kontrak.buat' ? '' : s(bundleLama && bundleLama.k && bundleLama.k.StatusKontrak);
    terapkanTurunan(b, ctx.ref, ctx.now);
    // F4a.2: kontrak CLOSE → UIC AR; dibuka lagi (reopen) → kembali SO-FF
    var stBaru = s(b.k.StatusKontrak);
    if (stBaru === 'CLOSE' && stLama !== 'CLOSE' && t(b.k.UIC) !== 'AR') { lg('ATUR_UIC', 'Kontrak', b.k.KontrakID, 'UIC', b.k.UIC, 'AR', 'otomatis: kontrak Closed'); b.k.UIC = 'AR'; out.kosong = false; }
    else if (stLama === 'CLOSE' && stBaru === 'OPEN' && t(b.k.UIC) === 'AR') { lg('ATUR_UIC', 'Kontrak', b.k.KontrakID, 'UIC', 'AR', 'SO-FF', 'otomatis: kontrak dibuka lagi'); b.k.UIC = 'SO-FF'; out.kosong = false; }
    // v5.15.3: BAST Done tanpa UIC (mis. dari Upload/Import) → SO-FF. Kendala aktif & kontrak pengikut tidak disentuh.
    if (uicBastDone(b.k, b.kend.some(function (x) { return x.Status === 'AKTIF'; }))) { if (op !== 'kontrak.buat') { lg('ATUR_UIC', 'Kontrak', b.k.KontrakID, 'UIC', '', 'SO-FF', 'otomatis: BAST Done'); out.kosong = false; } b.k.UIC = 'SO-FF'; }
    var apa = out.kosong || op === 'kontrak.buat' ? '' : apaUbah(out.log);   // v5.21.2: atur PIC tidak menggeser "Terakhir diubah"
    if (apa) b.k.UbahAkhir = tulisUbahAkhir(ctx.user, ctx.now, apa);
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
  // v5.9.0: template 14 kolom. Tahap BAST-1 ditentukan dari tanggal (Tanggal BAST → BAST Done; + Tanggal Sertim & Penerima → Sertim AR).
  var KOL_UPLOAD = { no: ['no kontrak', 'nomor kontrak', 'no wo/spk/kl'], judul: ['judul kontrak', 'judul'], tahun: ['tahun project', 'tahun'],
    pel: ['customer', 'direct customer'], end: ['end customer', 'nama pelanggan', 'pelanggan'], nilai: ['nilai kontrak', 'nilai'], seg: ['segment', 'seg'],
    lok: ['jumlah lokasi'], so: ['no so', 'so'], mi: ['no mi', 'mi'], pic: ['pic bast', 'pic'], tglBast: ['tanggal bast', 'tgl bast'],
    tglSertim: ['tanggal sertim bast', 'tanggal sertim', 'tgl sertim bast', 'tgl sertim'], penerima: ['penerima sertim', 'penerima sertim ar', 'penerima'] };
  /** Kolom template lama yang tidak dipakai lagi (diabaikan, disebut di pratinjau). */
  var KOL_UPLOAD_LAMA = ['Jenis Dok', 'Populasi', 'Dok Tagih BAST-1', 'Tahap Awal BAST-1', 'Tgl Masuk Tahap', 'Kendala', 'Keterangan Kendala', 'Catatan'];
  function kolomDiabaikan(header) {
    var hs = (header || []).map(hNorm);
    return KOL_UPLOAD_LAMA.filter(function (c) { return hs.indexOf(hNorm(c)) >= 0; });
  }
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
      var nk = normKey(o.no), nos = pecahSel(o.no), ada;
      if (nos.length > 1) {
        // v5.10.0: satu sel beberapa nomor → kontrak satu per nomor + satu BAKD / BAST Eksepsi (jenis dipilih di layar pemeriksaan; tidak ada bawaan)
        o.multi = nos; o.grupJenis = s(r.grupJenis).toUpperCase();
        var adaL = nos.filter(function (no) { var n1 = normKey(no); if (seen[n1]) o.err.push('Nomor ' + no + ' sama dengan baris ' + seen[n1] + ' di file ini'); else seen[n1] = r.baris; return ctx.cariNomor(n1); });
        if (adaL.length === nos.length) { o.info.push('Semua ' + nos.length + ' nomor sudah ada di SKM; tidak diubah lewat upload'); o.st = 'ada'; o.ada = null; return o; }
        if (adaL.length) o.err.push('Nomor ' + adaL.join(', ') + ' sudah ada di SKM. Gabungkan lewat menu BAKD / Eksepsi di daftar Kontrak.');
        if (o.grupJenis !== 'BAKD' && o.grupJenis !== 'EKSEPSI') o.err.push('Sel No. kontrak berisi ' + nos.length + ' nomor: pilih BAKD atau BAST Eksepsi');
        if (bacaRupiah(r.nilai).v === '') o.err.push('Nilai total wajib diisi untuk ' + (LABEL_GRUP[o.grupJenis] || 'BAKD / BAST Eksepsi'));
        ada = null;
      } else {
        if (seen[nk]) o.err.push('Nomor sama dengan baris ' + seen[nk] + ' di file ini'); else seen[nk] = r.baris;
        ada = ctx.cariNomor(nk);
      }
      o.ada = ada || null;
      if (ada && ada.lokasi && ada.lokasi !== 'AKTIF') o.info.push('Kontrak ini sudah Closed dan tersimpan di arsip ' + ada.lokasi.replace('ARSIP_', '') + '; tidak diubah lewat upload');
      if (!ada && !o.judul) o.err.push('Judul kontrak wajib diisi');
      if (!ada) { o.jenis = tebakJenisDok(o.no); o.pop = ''; }   // v5.9.0: Jenis Dok & Populasi tidak ada di template
      o.tahun = v('tahun'); if (/^\d{4}\.0+$/.test(o.tahun)) o.tahun = o.tahun.slice(0, 4);
      if (o.tahun && !/^(19|20)\d\d$/.test(o.tahun)) { o.warn.push('Tahun "' + o.tahun + '" tidak valid, dikosongkan'); o.tahun = ''; }
      var sv = v('seg'); o.seg = '';
      if (sv) { var rs = cariRef(ctx.ref.segment, sv); if (!rs) o.warn.push('Segment "' + sv + '" belum ada di Referensi, dikosongkan'); else o.seg = rs.Kode; }
      o.pel = v('pel'); o.end = v('end');
      var n = bacaRupiah(r.nilai); if (n.e) o.err.push('Nilai kontrak "' + v('nilai') + '" bukan angka'); else o.nilai = n.v;
      o.lok = v('lok'); if (/^\d+\.0+$/.test(o.lok)) o.lok = o.lok.split('.')[0];
      if (o.lok !== '' && !(/^\d+$/.test(o.lok) && +o.lok >= 1)) o.err.push('Jumlah lokasi "' + o.lok + '" harus bilangan bulat ≥ 1');
      o.pic = v('pic');
      if (!ctx.bolehPic) { if (o.pic && o.pic !== ctx.alias) o.warn.push('Kolom PIC BAST diabaikan (butuh izin pic.atur); PIC sementara = Anda'); o.pic = ada ? '' : t(ctx.alias); }
      else if (o.pic) { var pc = (ctx.pic || []).filter(function (x) { return x.toLowerCase() === o.pic.toLowerCase(); })[0]; if (!pc) { o.warn.push('PIC "' + o.pic + '" tidak ada di Users → kontrak tanpa PIC'); o.pic = ''; } else o.pic = pc; }
      // tanggal BAST & Sertim → tahap BAST-1
      var tgl = function (f, lbl) {
        var x = bacaTanggal(r[f]);
        if (x.e) { o.err.push(lbl + ' "' + v(f) + '" tidak terbaca'); return ''; }
        if (x.v && ctx.hariIni && x.v > ctx.hariIni) { o.err.push(lbl + ' tidak boleh di masa depan'); return ''; }
        return x.v;
      };
      o.tglBast = tgl('tglBast', 'Tanggal BAST'); o.tglSertim = tgl('tglSertim', 'Tanggal Sertim BAST'); o.penerima = v('penerima');
      if (o.penerima.length > 80) o.err.push('Penerima Sertim maksimal 80 karakter');
      if (o.tglSertim && !o.penerima) o.err.push('Penerima Sertim wajib diisi bila Tanggal Sertim BAST diisi');
      if (o.penerima && !o.tglSertim && !o.err.length) o.warn.push('Penerima Sertim diabaikan karena Tanggal Sertim BAST kosong');
      if (o.tglBast && o.tglSertim && o.tglSertim < o.tglBast) o.err.push('Tanggal Sertim BAST tidak boleh sebelum Tanggal BAST');
      var tp1 = tahapPertama(ctx.ref), tpu = (penutup(ctx.ref) || {}).Kode, bd = bastDoneAktif(ctx.ref);
      o.tahap = tp1; o.tgl = ''; o.sertimTunda = false;
      if (o.tglSertim && o.penerima && o.tglBast) { o.tahap = tpu || tp1; o.tgl = o.tglSertim; }
      else if (o.tglSertim && o.penerima) { if (bd) { o.tahap = KODE_BAST_DONE; o.sertimTunda = true; if (!ada) o.warn.push('Tanggal BAST kosong → BAST-1 berhenti di BAST Done tanpa tanggal; tanggal Sertim disimpan. Lengkapi di Perlu Perhatian.'); } else { o.tahap = tpu || tp1; o.tgl = o.tglSertim; } }
      else if (o.tglBast) { o.tahap = bd ? KODE_BAST_DONE : tp1; o.tgl = o.tglBast; }
      if (!o.tglSertim) o.penerima = '';
      // SO/MI ditulis di tab Kontrak, banyak nomor dipisah koma (C18)
      o.orders = [];
      [['so', 'SO'], ['mi', 'MI']].forEach(function (x) {
        var dalam = {};
        pecahNomor(r[x[0]]).forEach(function (no) {
          no = angkaOrder(no); if (!no) return;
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
        o.docFinal = dokDefault(o.jc, ctx.cfg);
      }
      o.st = o.err.length ? 'error' : ada ? 'ada' : o.warn.length ? 'peringatan' : 'baru';
      return o;
    });
  }
  var LABEL_UP = { judul: 'JudulKontrak', tahun: 'TahunProject', pel: 'NamaPelanggan', end: 'EndCustomer', seg: 'Segment', nilai: 'NilaiKontrak', lok: 'JumlahLokasi', pic: 'PIC' };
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
      var x = { baris: r.baris, no: t(r.no), j: t(r.j).toUpperCase(), ono: angkaOrder(r.ono), lay: t(r.lay), pek: t(r.pek), lok: t(r.lok).replace(/\.0+$/, ''), ket: t(r.ket), err: [] }, nk = normKey(x.no);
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
      var nk = normKey(x.no), nos = pecahSel(x.no), ada = null;
      if (nos.length > 1) {
        // v5.10.0: satu sel beberapa nomor → kontrak satu per nomor + satu BAKD / BAST Eksepsi (jenis wajib dipilih)
        x.multi = nos; x.grupJenis = s(row.grupJenis).toUpperCase();
        var adaL = nos.filter(function (no) { var n1 = normKey(no); if (seen[n1]) x.err.push('Nomor ' + no + ' sama dengan baris ' + seen[n1] + ' di file ini'); else seen[n1] = row.baris; return o.cariNomor && o.cariNomor(n1); });
        if (adaL.length === nos.length) { x.st = 'ada'; x.info.push('Semua ' + nos.length + ' nomor sudah terdaftar · dilewati'); return x; }
        if (adaL.length) x.err.push('Nomor ' + adaL.join(', ') + ' sudah ada di SKM. Gabungkan lewat menu BAKD / Eksepsi di daftar Kontrak.');
        if (x.grupJenis !== 'BAKD' && x.grupJenis !== 'EKSEPSI') x.err.push('Sel No. kontrak berisi ' + nos.length + ' nomor: pilih BAKD atau BAST Eksepsi');
        if (bacaRupiah(map.nilai >= 0 ? r[map.nilai] : '').v === '') x.err.push('Nilai total wajib diisi untuk ' + (LABEL_GRUP[x.grupJenis] || 'BAKD / BAST Eksepsi'));
        if (x.err.length) { x.st = 'error'; return x; }
      } else {
        if (seen[nk]) { x.err.push('Nomor sama dengan baris ' + seen[nk] + ' di file ini'); x.st = 'error'; return x; }
        seen[nk] = row.baris;
        ada = o.cariNomor ? o.cariNomor(nk) : null;
      }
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
        else { var kl = ref.KD.LAINNYA && ref.KD.LAINNYA.Aktif ? 'LAINNYA' : ref.KD.KENDALA_CUST && ref.KD.KENDALA_CUST.Aktif ? 'KENDALA_CUST' : (ref.kendala.filter(function (k) { return k.Aktif && !k.Arsipkan; })[0] || {}).Kode; /* v4.7.0: tanpa Kendala Lainnya → Kendala Sisi Customer */ if (kl) { x.kend.push({ Jenis: kl, Keterangan: val }); x.asal.push(val + ' → kendala ' + ref.KD[kl].Label); } }
      });
      x.tahap = tahap || tahapPertama(ref);
      var dk = {}; x.kend = x.kend.filter(function (k) { if (dk[k.Jenis]) return false; dk[k.Jenis] = 1; return true; });
      if (ref.T[x.tahap] && ref.T[x.tahap].Penutup) {
        if (bastDoneAktif(ref)) x.info.push('Status Sertim AR tanpa tanggal BAST → BAST-1 berhenti di BAST Done; lengkapi tanggal BAST & Sertim di Perlu Perhatian');
        else x.info.push('Langsung Closed saat diimport · tanggal close = tanggal import');
        if (x.kend.length) { x.warn.push('Kendala tidak dibuka karena kontrak sudah di tahap Sertim AR: ' + x.kend.map(function (k) { return ref.KD[k.Jenis].Label; }).join(', ')); x.kend = []; }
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
    evalPush: evalPush, updateSI: updateSI, jenisArsip: jenisArsip, arsipTulis: arsipTulis, arsipBukaPic: arsipBukaPic, uicBastDone: uicBastDone, picAmbil: picAmbil, picPindah: picPindah, apaUbah: apaUbah, tulisUbahAkhir: tulisUbahAkhir, ubahAkhir: ubahAkhir, uicKendala: uicKendala, LABEL_ARSIP: LABEL_ARSIP, tglTampil: tglTampil, tglIsi: tglIsi, teksOrder: teksOrder, angkaOrder: angkaOrder, tanpaAwalan: tanpaAwalan, KODE_BAST_DONE: KODE_BAST_DONE, LABEL_TANPA_BAST: LABEL_TANPA_BAST, kendalaUtama: kendalaUtama, FIELD_WAJIB_AWAL: FIELD_WAJIB_AWAL, celahAturan: celahAturan, turunan: turunan, terapkanTurunan: terapkanTurunan, KOL_TURUNAN: KOL_TURUNAN, fieldKurang: fieldKurang,
    bacaRupiah: bacaRupiah, bacaTanggal: bacaTanggal, tebakJenisDok: tebakJenisDok, FIELD_KONTRAK: FIELD_KONTRAK, LABEL: LABEL,
    jalankan: jalankan, normBaku: normBaku, skorMirip: skorMirip, bakuMirip: bakuMirip, siapkanCustomer: siapkanCustomer, bacaMirip: bacaMirip, kataBaku: kataBaku, angkaBeda: angkaBeda, kolBaku: kolBaku, pasangBaku: pasangBaku, segarMirip: segarMirip, namaBaku: namaBaku, aturBaku: aturBaku, BATAS_MIRIP: BATAS_MIRIP,
    LABEL_GRUP: LABEL_GRUP, LABEL_IKUT: LABEL_IKUT, KENDALA_PRECEDING: KENDALA_PRECEDING, awalanSI: awalanSI, turunanIkut: turunanIkut, adendumKe: adendumKe, peranHitung: peranHitung,
    adaPerikatan: adaPerikatan, noPerikatan: noPerikatan, PESAN_PERIKATAN: PESAN_PERIKATAN, pecahSel: pecahSel, kataSI: kataSI,
    bastDoneAktif: bastDoneAktif, sertimTunda: sertimTunda, PESAN_BAST_DULU: PESAN_BAST_DULU, beda: beda, KUNCI_TAB: KUNCI_TAB, TAB_BUNDLE: TAB_BUNDLE,
    KOL_UPLOAD: KOL_UPLOAD, KOL_UPLOAD_LAMA: KOL_UPLOAD_LAMA, kolomDiabaikan: kolomDiabaikan, KOL_SO: KOL_SO, pecahNomor: pecahNomor, petaKolom: petaKolom, barisDariAoa: barisDariAoa, periksaUpload: periksaUpload, perubahanUpload: perubahanUpload, periksaSO: periksaSO
  };
})();
if (typeof module !== 'undefined') module.exports = KD;
