/**
 * F4b · Data kontrak di sheet unit (§8.7) dan notifikasi dari hasil sinkron (§8.5, §10.9).
 * Setiap Cek/Update tersimpan: potret per kontrak (DataUnit) = isi kolom BACA + kolom yang diisi SKM (sekarang vs dari SKM).
 * Dari potret dan rencana sinkron dibuat notif: diubah di luar SKM (dengan pelaku dari pencatat edit), dipindah ke unit lain,
 * kontrak CLOSE/arsip ditandai FF lagi, data kontrak berubah di sheet, Antrian, galat, tab baru.
 */
var BANDING_ = { PELANGGAN: 'NamaPelanggan', END_CUSTOMER: 'EndCustomer', JUDUL: 'JudulKontrak', NILAI: 'NilaiKontrak', TAHUN: 'TahunProject', SEGMENT: 'Segment', NO_ORDER: 'OrderInternal' };
var JENIS_SHEET_ = ['DIUBAH_LUAR', 'PINDAH_UIC', 'KEMBALI_FF', 'DATA_BERUBAH', 'NOMOR_SHEET'];   // v5.10.0: NOMOR_SHEET = satu sel banyak nomor belum jelas

function normTeks_(v) { return String(v == null ? '' : v).normalize('NFKC').replace(/\s+/g, ' ').trim().toUpperCase(); }
/** Nilai field kontrak di SKM (teks) untuk dibandingkan dengan kolom BACA sheet. */
function nilaiSkm_(b, f) {
  if (f === 'NO_ORDER') return KD.hidup(b.order || []).map(function (o) { return o.NoOrder; }).join(', ');
  return String(b.k[BANDING_[f]] || '');
}
function setNomor_(v) { var o = {}; KD.pecahNomor(v).forEach(function (x) { o[KD.normKey(KD.tanpaAwalan(x))] = 1; }); return Object.keys(o).sort().join(','); }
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
    Notif.kirim({ jenis: 'SINKRON_ERROR', kunci: 'ERR|' + id, untuk: admin, tid: id, perbarui: true, judul: (galat ? 'Sinkron gagal: ' : 'Belum ditulis: ') + t.Nama,
      pesan: galat ? (galat.kode ? galat.kode + ': ' : '') + galat.message : r.alarm[0].txt });
    Notif.simpan(); return;
  }
  if (!r || r.pratinjau || !r.rencana) { Notif.simpan(); return; }
  Notif.selesai(function (n) { return n.Jenis === 'SINKRON_ERROR' && n.TargetID === id; });
  if (r.tabBaru && r.tab !== r.tabBaru) Notif.kirim({ jenis: 'TAB_BERGANTI', kunci: 'TAB|' + id + '|' + r.tabBaru, untuk: admin, tid: id, judul: 'Tab baru di ' + t.Nama,
    pesan: 'Tab "' + r.tabBaru + '" terdeteksi. Klik "Pakai tab baru" di menu Sheet unit supaya SKM menulis ke tab itu.' });
  if (r.antrianBaru) Notif.kirim({ jenis: 'ANTRIAN_BARU', kunci: 'ANTRIAN|' + id + '|' + Repo.sekarang(), untuk: Notif.izin('kontrak.daftar'), tid: id, judul: r.antrianBaru + ' nomor baru masuk Antrean',
    pesan: 'dari ' + t.Nama + ' · tab ' + r.tab + '. Daftarkan, samakan dengan kontrak lama, atau abaikan di menu Antrean.', data: nkNotif_(r.baru, id) });
  if (r.miripBaru) Notif.kirim({ jenis: 'ANTRIAN_BARU', kunci: 'MIRIP|' + id + '|' + Repo.sekarang(), untuk: Notif.izin('kontrak.daftar'), tid: id, judul: r.miripBaru + ' nomor mirip perlu dikonfirmasi',
    pesan: 'dari ' + t.Nama + ' · tab ' + r.tab + '. Nomor ini mirip nomor kontrak yang sudah ada (beda titik/garis miring/strip/spasi). Samakan atau Beda di menu Antrean.', data: nkNotif_((r.baru || []).filter(function (x) { return x.mirip; }), id) });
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
    var aktif = hit.status === 'AKTIF' && hit.bundle, k = aktif ? hit.bundle.k : null, kidN = hit.ganti || kid, ketG = hit.ganti ? ' (diganti ' + hit.gantiNo + ')' : '';   // v5.22.0: notif baris nomor awal → kontrak penggantinya
    var tulis = {};
    if (aktif) (x0.sel || []).forEach(function (s) { tulis[s.field] = [s.now, s.next === undefined || s.next === null ? '' : s.next, s.act]; });
    else Object.keys(b0.sel || {}).forEach(function (f) { tulis[f] = [String(b0.sel[f].v || ''), '', x0.st]; });
    du.push({ TargetID: id, Tab: r.tab, KontrakID: kid, NoKontrakNorm: SKD.normKey(x0.raw), Baris: teksNoBaris_(g.rows.map(function (y) { return y.r; })),
              Data: JSON.stringify({ b: b0.baca || {}, t: tulis, s: x0.st, h: huruf, no: x0.raw }), Waktu: now });
    if (aktif) {
      var open = k.StatusKontrak !== 'CLOSE' && !KD.bool(k.Arsip), pic = Notif.pic(k.PIC), lihat = {};
      g.rows.forEach(function (row) {
        (row.sel || []).forEach(function (s) {
          if (s.act !== 'LUAR' || lihat[s.field + '|' + s.now]) return; lihat[s.field + '|' + s.now] = 1;
          var lok = k.NoKontrak + ketG + ' · ' + t.Nama + ' · tab ' + r.tab + ' baris ' + row.r + ' · ' + (judulKol[s.field] || labelFieldSrv_(s.field)) + ' (' + (huruf[s.field] || '') + ')';
          if (open && s.field === 'UIC' && !ffIsh(s.now))
            kirim({ jenis: 'PINDAH_UIC', kunci: 'PINDAH|' + id + '|' + kidN + '|UIC|' + s.now, untuk: Notif.gabung(pic, admin), kid: kidN, tid: id, judul: 'Kontrak dipindah ke unit lain di sheet',
              pesan: lok + ': "' + s.next + '" → "' + s.now + '" · ' + pelaku(row.r, s.field) + '. Konfirmasi ke PIC unit terkait. Sel tidak ditimpa SKM.',
              data: { tab: r.tab, r: row.r, field: 'UIC', now: s.now, asal: kid, saran: uicDariSheet_(s.now, tj) } });
          else if (open)
            kirim({ jenis: 'DIUBAH_LUAR', kunci: 'LUAR|' + id + '|' + kidN + '|' + s.field + '|' + s.now, untuk: Notif.gabung(pic, admin), kid: kidN, tid: id, judul: labelFieldSrv_(s.field) + ' diubah di luar SKM',
              pesan: 'Ada yang mengubah kolom ' + (judulKol[s.field] || labelFieldSrv_(s.field)) + ' langsung di sheet. SKM tidak menimpanya. Cek dan pilih mana yang benar. ' + lok + ': "' + s.next + '" → "' + s.now + '" · ' + pelaku(row.r, s.field) + '.', data: { tab: r.tab, r: row.r, field: s.field, now: s.now } });
          else if (s.field === 'UIC' && ffIsh(s.now))
            kirim({ jenis: 'KEMBALI_FF', kunci: 'KFF|' + id + '|' + kidN + '|' + s.now, untuk: Notif.gabung(pic, admin), kid: kidN, tid: id, judul: KD.bool(k.Arsip) && k.StatusKontrak !== 'CLOSE' ? 'Kontrak diarsipkan ditandai FF lagi di sheet' : 'Kontrak Closed ditandai FF lagi di sheet',
              pesan: lok + ': "' + s.next + '" → "' + s.now + '" · ' + pelaku(row.r, s.field) + '. Konfirmasi ke PIC unit terkait kenapa kontrak ini dibuka lagi.', data: { tab: r.tab, r: row.r, now: s.now, lokasi: 'AKTIF' } });
        });
      });
      // data kontrak berubah di sheet (dibanding Cek sebelumnya); data SKM dianggap tetap
      var p0 = prev[kid];
      if (open && !hit.ganti) Object.keys(BANDING_).forEach(function (f) {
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
          judul: 'Kontrak Closed (arsip) ditandai FF lagi di sheet',
          pesan: (ix.NoKontrak || x0.raw) + ' · ' + t.Nama + ' · tab ' + r.tab + ' baris ' + x0.r + ' · UIC "' + (dulu || '') + '" → "' + vU + '" · ' + pelaku(x0.r, 'UIC') + '. Kontrak ini Closed di arsip ' + String(ix.Lokasi || '').replace('ARSIP_', '') + '. Konfirmasi ke PIC unit terkait kenapa kontrak ini dibuka lagi.',
          data: { tab: r.tab, r: x0.r, now: vU, lokasi: ix.Lokasi || '' } });
      }
    }
  });
  // v5.10.0: satu sel banyak nomor yang belum jelas (belum dikelompokkan / ada nomor belum dikenal / dari kelompok berbeda) → Perlu Perhatian
  r.rencana.rows.forEach(function (x) {
    if (x.st !== 'MULTI' || !x.multi) return;
    var m = x.multi, ada = m.nomor.filter(function (n) { return n.kid; }), pics = [];
    ada.forEach(function (n) { var h = r.idx[SKD.normKey(n.no)]; if (h && h.bundle) pics = Notif.gabung(pics, Notif.pic(h.bundle.k.PIC)); });
    var belum = m.nomor.filter(function (n) { return !n.kid; }).map(function (n) { return n.no; });
    kirim({ jenis: 'NOMOR_SHEET', kunci: 'MULTI|' + id + '|' + m.nomor.map(function (n) { return SKD.normKey(n.no); }).sort().join(','), untuk: Notif.gabung(admin, pics), kid: ada.length ? ada[0].kid : '', tid: id,
      judul: m.bebas ? 'Satu sel berisi ' + m.nomor.length + ' nomor: jadikan BAKD / BAST Eksepsi?' : 'Nomor di sheet belum jelas',
      pesan: t.Nama + ' · tab ' + r.tab + ' baris ' + x.r + ': "' + String(x.raw).replace(/\s*\n\s*/g, ', ') + '". ' + (m.bebas ? 'Semua nomor sudah ada di SKM tapi belum dikelompokkan. Pilih jenis & nilai total.'
        : belum.length ? belum.length + ' nomor belum dikenal SKM: ' + belum.join(', ') + '. Daftarkan dulu, catat sebagai adendum, atau abaikan.' : 'Nomor-nomornya dari kelompok berbeda. Periksa sel ini.') + ' Baris ini tidak ditulis SKM sampai jelas.',
      data: { tab: r.tab, r: x.r, raw: x.raw, nomor: m.nomor, bebas: m.bebas, belum: belum } });
  });
  // baris kontrak OPEN yang kini di luar filter FF (kolom penanda diganti unit lain)
  (r.luar || []).forEach(function (x) {
    var h = r.idx[SKD.normKey(x.kunci)]; if (!h || h.status !== 'AKTIF' || h.bundle.k.StatusKontrak === 'CLOSE' || h.arsip || grup[h.bundle.k.KontrakID]) return;   // masih ada baris FF → bukan pindah
    var k = h.bundle.k, kn = h.ganti || k.KontrakID;
    kirim({ jenis: 'PINDAH_UIC', kunci: 'PINDAH|' + id + '|' + kn + '|FILTER|' + String(x.fv || '').trim(), untuk: Notif.gabung(Notif.pic(k.PIC), admin), kid: kn, tid: id,
      judul: 'Kontrak dipindah ke unit lain di sheet',
      pesan: k.NoKontrak + (h.ganti ? ' (diganti ' + h.gantiNo + ')' : '') + ' · ' + t.Nama + ' · tab ' + r.tab + ' baris ' + x.r + ' · kolom ' + (filter ? filter.judul : '') + ': "' + String(x.fv || '').trim() + '" (bukan FF). SKM berhenti menulis baris ini. Konfirmasi ke PIC unit terkait.',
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

/** Nomor untuk notif Antrian, sekali per nomor. Lebih dari 500 (satu sel maks 50.000 huruf): cukup dicatat targetnya. */
function nkNotif_(list, id) { var u = {}; (list || []).forEach(function (x) { u[SKD.normKey(x.raw)] = 1; }); var k = Object.keys(u); return k.length > 500 ? { semua: id } : { nk: k }; }
/** Notif "nomor baru masuk Antrian" selesai bila semua nomornya sudah diproses. */
function tutupAntrian_() {
  var baru = {}, perT = {}; Repo.semua('Antrian').forEach(function (a) { if (a.Status === 'BARU' || a.Status === 'MIRIP') { baru[a.NoKontrakNorm] = 1; perT[a.TargetID] = 1; } });
  Notif.selesai(function (n) {
    if (n.Jenis !== 'ANTRIAN_BARU') return false;
    var d = {}; try { d = JSON.parse(n.Data || '{}'); } catch (e) { d = {}; }
    if (d.semua) return !perT[d.semua];
    return !(d.nk || []).some(function (nk) { return baru[nk]; });
  });
}

/** v5.4.1: baris kontrak yang ada di sheet tapi kolom penandanya bukan FF (notif PINDAH_UIC terakhir per sheet, terbuka atau sudah diputus). */
function luarFFKontrak_(kid, nama) {
  var per = {}, adaFF = {};
  Repo.semua('DataUnit').forEach(function (d) { if (d.KontrakID === kid) adaFF[d.TargetID] = 1; });   // sheet yang masih punya baris FF untuk kontrak ini
  Repo.semua('Notifikasi').forEach(function (n) {
    if (n.KontrakID !== kid || n.Jenis !== 'PINDAH_UIC' || n.Selesai === 'OTOMATIS' || adaFF[n.TargetID]) return;   // OTOMATIS = keadaannya sudah hilang (baris kembali FF / tidak ada lagi)
    var o = {}; try { o = JSON.parse(n.Data || '{}'); } catch (e) { return; }
    if (!o.r) return;
    var a = per[n.TargetID]; if (a && a.Waktu >= String(n.Waktu || '')) return;
    per[n.TargetID] = { TargetID: n.TargetID, Nama: nama[n.TargetID] || n.TargetID, Tab: o.tab || '', Baris: String(o.r), Nilai: String(o.now || ''), Kolom: o.judulFilter || 'UIC', Waktu: String(n.Waktu || '') };
  });
  return Object.keys(per).map(function (t) { return per[t]; });
}
/** v5.17.3: kontrak mana ada di sheet mana → { TargetID: 'nomor K-…,…' } (angka ID saja). Untuk filter "Sheet unit" di daftar Kontrak.
 * Sumber: Cek terakhir tiap sheet (DataUnit) + baris yang ada di sheet tapi ditandai bukan FF (notif PINDAH_UIC yang masih berlaku)
 * + nomor yang baru didaftarkan / disamakan dari Antrian sheet itu sesudah Cek terakhirnya. */
function kontrakPerSheet_(notif) {
  var per = {}, cek = {}, taruh = function (tid, kid) { var n = Number(String(kid || '').replace(/^K-0*/, '')); if (tid && n) (per[tid] = per[tid] || {})[n] = 1; };
  Repo.semua('DataUnit').forEach(function (d) { taruh(d.TargetID, d.KontrakID); if (String(d.Waktu) > (cek[d.TargetID] || '')) cek[d.TargetID] = String(d.Waktu); });
  notif.forEach(function (n) { if (n.Jenis === 'PINDAH_UIC' && n.Selesai !== 'OTOMATIS') taruh(n.TargetID, n.KontrakID); });
  Repo.semua('Antrian').forEach(function (a) { if ((a.Status === 'DIDAFTARKAN' || a.Status === 'DIALIASKAN') && String(a.DiprosesPada) >= (cek[a.TargetID] || '')) taruh(a.TargetID, a.KontrakID); });
  Object.keys(per).forEach(function (t) { per[t] = Object.keys(per[t]).join(','); });
  return per;
}
// ---------------- data untuk browser
/** Tab "Sheet unit" di detail kontrak: posisi & isi kolom di setiap sheet, data dari sheet, notif terbuka, riwayat tulis. */
AKSI['sheet.kontrak'] = { izin: 'kontrak.lihat', fn: function (ctx) {
  var kid = String(ctx.payload.kid || ''), nama = {}, waktuCek = {};
  cekTerlihat_(ctx, Repo.besarBaca('Indeks', kid));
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
  return { posisi: posisi, luarFF: luarFFKontrak_(kid, nama), notif: notif, putus: putus, push: push.slice(0, 50), nama: nama, targets: Repo.semua('Target').filter(function (t) { return Domain.bool(t.Aktif); }).map(function (t) { return { TargetID: t.TargetID, Nama: t.Nama, TerakhirCek: t.TerakhirCek }; }) };
} };
/** v5.4.1: isi sel yang sebenarnya kosong ("-", "N/A", "#N/A", nilai Rp 0 / bukan angka) tidak ditawarkan untuk melengkapi SKM. */
function isiKosongSheet_(f, v) {
  v = String(v == null ? '' : v).trim();
  if (!v || /^[-\u2013\u2014_.\s]+$/.test(v) || /^(#?n\/?a|null|tidak ada|belum ada|kosong|tbd)$/i.test(v)) return true;
  if (f === 'NILAI') { var r = KD.bacaRupiah(v); return !!r.e || !(Number(r.v) > 0); }
  return false;
}
/** Perlu Perhatian: isi kolom BACA sheet per kontrak (untuk "bisa dilengkapi") + notif data berubah yang masih terbuka. */
AKSI['sheet.ringkas'] = { izin: 'kontrak.lihat', fn: function (ctx) {
  var nama = {}; Repo.semua('Target').forEach(function (t) { nama[t.TargetID] = t.Nama; });
  var per = {};
  Repo.semua('DataUnit').forEach(function (d) {
    var o = {}; try { o = JSON.parse(d.Data || '{}'); } catch (e) { return; }
    var b = o.b || {}, x = per[d.KontrakID] = per[d.KontrakID] || {};
    Object.keys(BANDING_).forEach(function (f) { var v = String(b[f] || '').trim(); if (isiKosongSheet_(f, v)) return; (x[f] = x[f] || []).push([v, nama[d.TargetID] || d.TargetID, String(d.Baris).split(',')[0]]); });
  });
  var semuaN = Repo.semua('Notifikasi'), berubah = semuaN.filter(function (n) { return n.Jenis === 'DATA_BERUBAH' && !n.Selesai && n.Untuk === ctx.user.Username; })
    .map(function (n) { var o = bersih_(n); try { o.Data = JSON.parse(n.Data || '{}'); } catch (e) { o.Data = {}; } return o; });
  var luar = semuaN.filter(function (n) { return (n.Jenis === 'DIUBAH_LUAR' || n.Jenis === 'PINDAH_UIC' || n.Jenis === 'KEMBALI_FF') && !n.Selesai && n.Untuk === ctx.user.Username; })
    .map(function (n) { return { NotifID: n.NotifID, Jenis: n.Jenis, KontrakID: n.KontrakID, Judul: n.Judul, Pesan: n.Pesan }; });
  return { per: per, berubah: berubah, luar: luar, ada: kontrakPerSheet_(semuaN) };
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
  if (n) catatan.push(n + ' target: sinkron otomatis mulai "Cek saja" sampai ' + sampai + ' (ganti ke Tulis ke sheet di menu Sheet unit)');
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

/**
 * Migrasi data v4.7.0 (sekali): jenis kendala mengikuti daftar pengguna (7 Des).
 * - Kode LAINNYA yang labelnya "Kontrak Perpanjangan" diganti KONTRAK_PERPANJANGAN (juga di catatan kendala yang memakainya).
 * - Kontrak Perpanjangan: Update detil otomatis "Butuh BAPL/BAPLA" + arsipkan otomatis bila belum diatur. CANCEL: UIC COMM-[segment] + arsipkan otomatis.
 * - Jenis bawaan yang belum ada ditambah (AO_SID NOK, CANCEL, Kontrak Perpanjangan).
 */
function migrasiF4b3_(catatan, oleh) {
  var rows = Repo.semua('Ref_Kendala').map(bersih_); if (!rows.length) return;
  var ada = function (kode) { return rows.filter(function (r) { return r.Kode === kode; })[0]; }, ubah = [];
  var lain = ada('LAINNYA');
  if (lain && /perpanjangan/i.test(lain.Label) && !ada('KONTRAK_PERPANJANGAN')) {
    lain.Kode = 'KONTRAK_PERPANJANGAN';
    var kd = Repo.semua('Kendala'), maks = 1, peta = {}, n = 0;
    kd.forEach(function (r) { maks = Math.max(maks, r._row); peta[r._row] = r; });
    var blok = []; for (var i = 2; i <= maks; i++) { var r = peta[i]; var j = r ? (r.Jenis === 'LAINNYA' ? 'KONTRAK_PERPANJANGAN' : r.Jenis) : ''; if (r && r.Jenis === 'LAINNYA') n++; blok.push([j]); }
    if (n) { Repo.besarTulisKolom('Kendala', 'Jenis', blok); Repo.lupakan('Kendala'); Repo.feedTambah({ muatUlang: true }); }
    ubah.push('kode LAINNYA ("' + lain.Label + '") → KONTRAK_PERPANJANGAN' + (n ? ' (' + n + ' catatan kendala ikut diganti)' : ''));
  }
  var pp = ada('KONTRAK_PERPANJANGAN') || rows.filter(function (r) { return /perpanjangan/i.test(r.Label); })[0];
  if (pp) {
    if (!pp.DetilOtomatis) { pp.DetilOtomatis = 'Butuh BAPL/BAPLA'; ubah.push(pp.Label + ': Update detil otomatis "Butuh BAPL/BAPLA"'); }
    if (!Domain.bool(pp.Arsipkan)) { pp.Arsipkan = 'TRUE'; ubah.push(pp.Label + ': arsipkan otomatis'); }
    if (!pp.UicOtomatis || pp.UicOtomatis === 'MANUAL') pp.UicOtomatis = 'SO-SLAM';
  }
  var cancel = ada('CANCEL') || rows.filter(function (r) { return /^(cancel|kontrak batal|batal)$/i.test(String(r.Label).trim()); })[0];
  if (cancel) { if (!Domain.bool(cancel.Arsipkan)) { cancel.Arsipkan = 'TRUE'; ubah.push(cancel.Label + ': arsipkan otomatis (kontrak batal)'); } if (!cancel.UicOtomatis || cancel.UicOtomatis === 'MANUAL') cancel.UicOtomatis = 'COMM-SEG'; }
  [['KONTRAK_PERPANJANGAN', 'Kontrak Perpanjangan', /perpanjangan/i], ['AO_SID', 'AO_SID NOK', /AO.?SID/i], ['CANCEL', 'CANCEL', /^(cancel|kontrak batal|batal)$/i]].forEach(function (x) {
    if (rows.some(function (r) { return r.Kode === x[0] || x[2].test(String(r.Label).trim()) || x[2].test(r.Kode); })) return;
    var o = KENDALA_OTOMATIS_[x[0]] || {};
    rows.push({ Kode: x[0], Label: x[1], WajibKeterangan: 'TRUE', MemicuReopen: 'FALSE', Aktif: 'TRUE', Urutan: String(rows.length + 1), UicOtomatis: o.uic || 'MANUAL', DetilOtomatis: o.detil || '', Arsipkan: o.arsip ? 'TRUE' : 'FALSE', UpdatedBy: oleh });
    ubah.push('jenis kendala ' + x[1] + ' ditambah');
  });
  if (ubah.length) { Repo.gantiSemua('Ref_Kendala', rows); catatan.push('Jenis kendala (v4.7.0): ' + ubah.join('; ')); }
}
