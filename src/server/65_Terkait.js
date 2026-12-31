/**
 * v5.10.0 · kontrak saling terkait (Mockup v5.10 rev 4).
 *   Adendum      : op kontrak.ubah + data.adendum (kd.js) — nomor lama jadi alias "ADENDUM".
 *   BAKD / BAST Eksepsi : satu kontrak "induk" (Kontrak.Grup = BAKD|EKSEPSI, KodeGrup = BAKD-0007 / EKS-0003) memegang BAST;
 *                  kontrak terkait (Ikut = BAKD|EKSEPSI, IndukID) menyalin tahap, status, UPDATE SI, nilai total & PIC dari induk.
 *   Preceding    : kendala "BAST Preceding" di kontrak perpanjangan → kontrak preceding (induk); perpanjangan Ikut = PRECEDING.
 *   Ganti kontrak (v5.22.0) : kontrak awal cancel & diarsipkan, PenggantiID = kontrak benarnya; baris sheet nomor awal mengikuti pengganti (indeksSync_).
 * Pengikut tidak punya proses BAST sendiri (KD menolak op BAST/kendala); server menyalin dari induk setiap induk berubah (ikutInduk_).
 */
var KOL_IKUT_ = ['TahapKontrak', 'StatusKontrak', 'SisaLokasi', 'KendalaUmum', 'KendalaDetil', 'TglStatusBerubah', 'TglClose', 'UIC', 'NilaiKontrak', 'PIC', 'NoKontrak', 'KodeGrup'];

/** Bundle lengkap satu kontrak aktif dari database (Kontrak + BAST + SO/MI + kendala + alias). */
function bundleKid_(kid) {
  var row = Repo.besarBaca('Kontrak', kid);
  if (!row) return null;
  var rows = { Kontrak: [row] };
  ['BAST', 'OrderInternal', 'Kendala', 'KontrakAlias'].forEach(function (t) { rows[t] = Repo.besarCari(t, 'KontrakID', kid); });
  return bundleDariBaris_(rows);
}
/** Kontrak pengikut induk ini (baris Kontrak, tanpa _row). */
function pengikut_(kid) {
  if (!kid) return [];
  return Repo.besarCari('Kontrak', 'IndukID', kid).map(bersih_).filter(function (k) { return KD.t(k.IndukID) === kid; });
}
/** Tulis satu baris Kontrak hasil ubah langsung (bukan lewat KD.jalankan) + Indeks bila perlu. */
function tulisKontrak_(lama, k, ctx, apa) {
  if (apa) k.UbahAkhir = KD.tulisUbahAkhir(ctx.user.Username, Repo.sekarang(), apa);
  k.UpdatedAt = Repo.sekarang(); k.UpdatedBy = ctx.user.Username; k.Version = String(Domain.num(k.Version, 0) + 1);
  Repo.besarTulis('Kontrak', k);
  if (!lama || KOL_INDEKS_.some(function (c) { return String(lama[c] || '') !== String(k[c] || ''); })) Repo.besarTulis('Indeks', barisIndeks_(k, 'AKTIF'));
  return k;
}
/** v5.14.0: PIC induk = PIC pertama yang terisi di antara anggotanya (dulu selalu kontrak pertama, walau kosong). */
function picGrup_(anggota) { return anggota.reduce(function (p, b) { return p || KD.t(b.k.PIC); }, ''); }
/** Salin tahap / status / UPDATE SI induk ke semua pengikutnya. lepasPic = PIC induk sengaja dikosongkan (Tanpa PIC). Hasil: baris Kontrak pengikut yang berubah. */
function ikutInduk_(indukB, ctx, ref, lepasPic) {
  var ik = indukB && indukB.k; if (!ik || !KD.t(ik.KontrakID)) return [];
  ref = ref || KD.siapkanRef(refRaw_());
  var out = [];
  pengikut_(ik.KontrakID).forEach(function (k) {
    var o = KD.turunanIkut(k, indukB, ref), lama = bersih_(k); if (lepasPic && 'PIC' in o) o.PIC = '';
    var ubah = Object.keys(o).filter(function (c) { return String(k[c] || '') !== String(o[c] || ''); });
    if (!ubah.length) return;
    ubah.forEach(function (c) { k[c] = o[c]; });
    tulisKontrak_(lama, k, ctx);
    ['TahapKontrak', 'StatusKontrak'].forEach(function (c) {
      if (ubah.indexOf(c) >= 0) Repo.tulisLog({ user: ctx.user.Username, aksi: 'IKUT_INDUK', entitas: 'Kontrak', id: k.KontrakID, field: c === 'TahapKontrak' ? 'Tahap' : 'Status', lama: lama[c], baru: k[c],
        catatan: 'ikut ' + (k.Ikut === 'PRECEDING' ? 'preceding ' : KD.LABEL_IKUT[k.Ikut] + ' ') + ik.NoKontrak });
    });
    out.push(k);
  });
  return out;
}
/** Dipanggil terapkanHasil_: induk berubah di kolom yang disalin → pengikut ikut. */
function perluIkut_(lama, k) {
  if (!lama || !lama.k) return false;
  return KOL_IKUT_.some(function (c) { return String(lama.k[c] || '') !== String(k[c] || ''); });
}

function wajibAktif_(b, kid) {
  wajib_(b, 'Kontrak ' + kid + ' tidak ada di data aktif.', 'TIDAK_ADA');
  wajib_(!KD.bool(b.k.Arsip), 'Kontrak ' + b.k.NoKontrak + ' diarsipkan. Kembalikan dari arsip dulu.', 'DIARSIPKAN');
}
function wajibBebas_(b) {
  wajib_(!KD.t(b.k.IndukID), b.k.NoKontrak + ' sudah ikut ' + (b.k.Ikut === 'PRECEDING' ? 'kontrak preceding' : KD.LABEL_IKUT[b.k.Ikut] + ' ' + b.k.KodeGrup) + '.', 'SUDAH_IKUT');
  wajib_(!KD.t(b.k.Grup), b.k.NoKontrak + ' adalah nomor ' + KD.LABEL_GRUP[b.k.Grup] + ' sendiri.', 'SUDAH_IKUT');
  wajib_(b.k.StatusKontrak !== 'CLOSE', b.k.NoKontrak + ' sudah Closed; tidak bisa digabung.', 'SUDAH_CLOSE');
}
/** Tahap awal induk = tahap paling awal di antara anggota (yang belum punya BAST: tahap pertama). */
function tahapAwalGrup_(list, ref) {
  var tp = KD.tahapPertama(ref), best = null;
  list.forEach(function (b) { var x = ref.T[b.k.TahapKontrak], kode = x && x.Aktif && !x.Penutup ? x.Kode : tp; if (!best || ref.T[kode].Urutan < ref.T[best].Urutan) best = kode; });
  return best || tp;
}
function jadikanPengikut_(b, indukB, jenis, ctx, ref, catatan) {
  var lama = bersih_(b.k), k = b.k;
  k.IndukID = indukB.k.KontrakID; k.Ikut = jenis; if (jenis !== 'PRECEDING') k.KodeGrup = indukB.k.KodeGrup;
  var o = KD.turunanIkut(k, indukB, ref); for (var c in o) k[c] = o[c];
  tulisKontrak_(lama, k, ctx, 'Kelompok kontrak');
  Repo.tulisLog({ user: ctx.user.Username, aksi: jenis === 'PRECEDING' ? 'TAUT_PRECEDING' : 'GABUNG_GRUP', entitas: 'Kontrak', id: k.KontrakID, field: jenis === 'PRECEDING' ? 'Preceding' : KD.LABEL_GRUP[jenis],
    lama: '', baru: jenis === 'PRECEDING' ? indukB.k.NoKontrak : indukB.k.KodeGrup, catatan: catatan || '' });
  return k;
}
/** Kontrak baru (dari form Tambah kontrak) langsung masuk kelompok: dibuat tanpa BAST sendiri. */
function buatKontrakBaru_(data, ctx, c) {
  data = data || {}; delete data.KontrakID;
  var no = KD.t((data.f || {}).NoKontrak);
  if (no) { var d = cariNomor_(KD.normKey(no)); if (d) throw Repo.galat('DOBEL', pesanDobel_(d)); }
  data.buatBast = false;
  var h = KD.jalankan('kontrak.buat', null, data, c);
  terapkanHasil_(null, h, ctx, { tanpaFeed: true });
  return h.bundle;
}

/**
 * Buat kontrak induk BAKD / BAST Eksepsi (kode BAKD-0007 / EKS-0003). o: {jenis, nilai, perikatan?, anggota: [bundle], bast?: data BAST-1 dari upload}.
 * Nomor induk = No. BAKD Perikatan bila sudah ada, kalau belum = kodenya (kode tetap disimpan sebagai alias "KODE" supaya bisa dicari).
 */
function buatInduk_(ctx, c, o) {
  var ref = c.ref, jenis = o.jenis, anggota = o.anggota;
  wajib_(jenis === 'BAKD' || jenis === 'EKSEPSI', 'Pilih jenis: BAKD atau BAST Eksepsi.');
  var nilai = KD.bacaRupiah(o.nilai); wajib_(!nilai.e && nilai.v !== '', 'Nilai total wajib diisi (angka).');
  var per = jenis === 'BAKD' ? KD.t(o.perikatan) : '';
  if (per) { var dp = cariNomor_(KD.normKey(per)); if (dp) throw Repo.galat('DOBEL', 'No. BAKD Perikatan: ' + pesanDobel_(dp)); }
  var kode = (jenis === 'BAKD' ? 'BAKD-' : 'EKS-') + ('000' + Repo.nomorBaru(jenis === 'BAKD' ? 'BAKD' : 'EKS')).slice(-4), k0 = anggota[0].k;
  var data = { f: { NoKontrak: per || kode, JudulKontrak: ((jenis === 'BAKD' ? '' : KD.LABEL_GRUP[jenis] + ' ') + kode + ' · ' + k0.JudulKontrak).slice(0, 300), TahunProject: k0.TahunProject,
    NamaPelanggan: k0.NamaPelanggan, EndCustomer: k0.EndCustomer, Segment: k0.Segment, NilaiKontrak: nilai.v, PIC: picGrup_(anggota), UIC: KD.t(k0.UIC) || 'SO-FF', SOBelum: '' },
    tahapAwal: tahapAwalGrup_(anggota, ref), sumber: 'GRUP', catatan: KD.LABEL_GRUP[jenis] + ' untuk ' + anggota.length + ' kontrak' + (o.catatan ? ' · ' + o.catatan : '') };
  if (o.bast) for (var x in o.bast) data[x] = o.bast[x];
  var hI = KD.jalankan('kontrak.buat', null, data, c);
  var ik = hI.bundle.k; ik.Grup = jenis; ik.KodeGrup = kode;
  if (per) { var al = { AliasNorm: KD.normKey(kode), NoAsli: kode, KontrakID: ik.KontrakID, Sumber: 'KODE', Catatan: 'kode ' + KD.LABEL_GRUP[jenis], CreatedAt: c.now, CreatedBy: c.user }; hI.bundle.alias.push(al); hI.alias.push(al); }
  KD.terapkanTurunan(hI.bundle, ref, c.now);
  terapkanHasil_(null, hI, ctx, { tanpaFeed: true });
  return hI.bundle;
}
/** Upload / import: satu sel berisi beberapa nomor baru → kontrak satu per nomor (tanpa BAST sendiri) + satu induk yang memegang BAST-1 baris itu. */
function buatGrupDariSel_(ctx, c, o) {
  var anggota = o.nomor.map(function (no, i) {
    var f = {}; for (var x in o.f) f[x] = o.f[x]; f.NoKontrak = no; f.NilaiKontrak = '';
    var d = { f: f, orders: i === 0 ? o.orders || [] : [], sumber: o.sumber, catatan: o.catatan }; for (var y in (o.ekstra || {})) d[y] = o.ekstra[y];
    return buatKontrakBaru_(d, ctx, c);
  });
  var indukB = buatInduk_(ctx, c, { jenis: o.jenis, nilai: o.nilai, anggota: anggota, bast: o.bast, catatan: o.catatan });
  var kontrak = anggota.map(function (b) { var k = jadikanPengikut_(b, indukB, o.jenis, ctx, c.ref, o.catatan); b.k = k; return b; });
  return { induk: indukB, anggota: kontrak };
}

/**
 * BAKD / BAST Eksepsi. payload.aksi:
 *   buat   {jenis, nilai, perikatan?, kids[], baru?}  — kelompok baru dari kontrak yang dicentang (dan/atau kontrak baru dari form)
 *   gabung {induk, kids[], baru?}                     — masukkan ke kelompok yang sudah ada
 *   keluar {kids[]}                                    — keluarkan dari kelompok / lepas preceding
 */
AKSI['grup.atur'] = { izin: 'kontrak.update', ubah: true, fn: function (ctx) {
  var p = ctx.payload, aksi = String(p.aksi || ''), c = ctxKD_(ctx), ref = c.ref, kids = (p.kids || []).map(String).filter(Boolean), bundles = [], kontrakUbah = [];
  wajib_(kids.length <= 200, 'Maksimal 200 kontrak sekaligus.');
  var muat = function (kid) { var b = bundleKid_(kid); wajibAktif_(b, kid); cekTerlihat_(ctx, b.k); return b; };
  if (aksi === 'keluar') {
    wajib_(kids.length, 'Pilih kontrak yang dikeluarkan.');
    var induk = {};
    kids.forEach(function (kid) {
      var b = muat(kid), k = b.k, lama = bersih_(k);
      wajib_(KD.t(k.IndukID), k.NoKontrak + ' tidak sedang ikut BAKD / BAST Eksepsi / preceding.', 'KOSONG');
      var dari = k.Ikut === 'PRECEDING' ? 'preceding' : KD.LABEL_IKUT[k.Ikut] + ' ' + k.KodeGrup;
      induk[k.IndukID] = 1;
      // perpanjangan: kendala BAST Preceding ditutup
      if (k.Ikut === 'PRECEDING') {
        KD.kendalaAktif(b).forEach(function (x) { if (x.Jenis !== KD.KENDALA_PRECEDING) return; x.Status = 'SELESAI'; x.Selesai = c.now; x.DiselesaikanOleh = c.user; x.CatatanSelesai = 'preceding dilepas'; x.Version = String(Domain.num(x.Version, 0) + 1);
          Repo.besarTulis('Kendala', x); Repo.tulisLog({ user: c.user, aksi: 'TUTUP_KENDALA', entitas: 'Kendala', id: x.KendalaID, field: 'Status', lama: 'AKTIF', baru: 'SELESAI', catatan: 'preceding dilepas' }); });
      }
      k.IndukID = ''; k.Ikut = ''; k.KodeGrup = '';
      KD.terapkanTurunan(b, ref, c.now);
      tulisKontrak_(lama, k, ctx, 'Kelompok kontrak');
      Repo.tulisLog({ user: c.user, aksi: 'KELUAR_GRUP', entitas: 'Kontrak', id: k.KontrakID, field: 'Ikut', lama: dari, baru: '', catatan: KD.t(p.catatan) });
      bundles.push(b);
    });
    var seqK = Repo.feedTambah({ bundles: bundles });
    return { bundles: bundles, kontrak: [], seq: seqK };
  }
  var baru = p.baru ? buatKontrakBaru_(p.baru, ctx, c) : null, anggota = kids.map(muat);
  if (baru) { baru = bundleKid_(baru.k.KontrakID) || baru; anggota.unshift(baru); }
  wajib_(anggota.length, 'Pilih kontrak yang dimasukkan.');
  anggota.forEach(wajibBebas_);
  var indukB, jenis;
  if (aksi === 'buat') {
    jenis = String(p.jenis || '').toUpperCase();
    indukB = buatInduk_(ctx, c, { jenis: jenis, nilai: p.nilai, perikatan: p.perikatan, anggota: anggota });
  } else if (aksi === 'gabung') {
    indukB = bundleKid_(String(p.induk || ''));
    wajibAktif_(indukB, p.induk);
    wajib_(indukB.k.Grup === 'BAKD' || indukB.k.Grup === 'EKSEPSI', 'Kontrak tujuan bukan BAKD / BAST Eksepsi.', 'VALIDASI');
    jenis = indukB.k.Grup;
    var picB = KD.t(indukB.k.PIC) ? '' : picGrup_(anggota);
    if (picB) {   // v5.14.0 (5B): kelompok belum punya PIC → ikut PIC kontrak yang masuk, anggota lama ikut
      var lamaI = bersih_(indukB.k); indukB.k.PIC = picB; tulisKontrak_(lamaI, indukB.k, ctx);
      Repo.tulisLog({ user: c.user, aksi: 'ATUR_PIC', entitas: 'Kontrak', id: indukB.k.KontrakID, field: 'PIC', lama: '', baru: picB, catatan: 'ikut kontrak yang dimasukkan' });
      kontrakUbah = kontrakUbah.concat(ikutInduk_(indukB, ctx, ref));
    }
  } else throw Repo.galat('AKSI_TIDAK_DIKENAL', 'Aksi kelompok tidak dikenal.');
  anggota.forEach(function (b) { kontrakUbah.push(jadikanPengikut_(b, indukB, jenis, ctx, ref, baru && b === anggota[0] ? 'kontrak baru' : '')); });
  var semua = [indukB].concat(baru ? [Object.assign({}, baru, { k: anggota[0].k })] : []);
  var seq = Repo.feedTambah({ bundles: semua, kontrak: kontrakUbah });
  return { induk: indukB, bundles: semua, kontrak: kontrakUbah, seq: seq };
} };

/**
 * Kendala "BAST Preceding" di kontrak perpanjangan: isi 4 kotak (No. preceding*, Judul*, Tahun, Nilai). Customer, End customer, Segment,
 * Jumlah lokasi, PIC, tahap disalin dari perpanjangan. Nomor sudah ada di SKM → langsung ditautkan.
 */
AKSI['preceding.atur'] = { izin: 'kontrak.update', ubah: true, fn: function (ctx) {
  var p = ctx.payload, c = ctxKD_(ctx), ref = c.ref, kid = String(p.kid || ''), no = KD.t(p.no);
  wajib_(ref.KD[KD.KENDALA_PRECEDING] && ref.KD[KD.KENDALA_PRECEDING].Aktif, 'Kendala BAST Preceding belum aktif di Pengaturan › Kendala.');
  var pb = bundleKid_(kid); wajibAktif_(pb, kid); cekTerlihat_(ctx, pb.k); wajibBebas_(pb);
  wajib_(no, 'No. kontrak preceding wajib diisi.');
  wajib_(KD.normKey(no) !== pb.k.NoKontrakNorm, 'Nomor preceding sama dengan nomor kontrak ini.');
  var ada = cariNomor_(KD.normKey(no)), indukB, dibuat = false;
  if (ada) {
    wajib_(ada.lokasi === 'AKTIF', 'Kontrak ' + no + ' tersimpan di arsip ' + String(ada.lokasi).replace('ARSIP_', '') + '. Buka kembali dulu dari arsip.', 'DI_ARSIP');
    wajib_(ada.KontrakID !== kid, 'Nomor itu adalah nomor kontrak ini sendiri.');
    indukB = bundleKid_(ada.KontrakID); wajibAktif_(indukB, ada.KontrakID);
    wajib_(!KD.t(indukB.k.IndukID), 'Kontrak ' + no + ' sendiri sedang ikut kontrak lain.', 'SUDAH_IKUT');
  } else {
    wajib_(KD.t(p.judul), 'Judul kontrak preceding wajib diisi.');
    var k0 = pb.k, tp = ref.T[k0.TahapKontrak];
    var h = KD.jalankan('kontrak.buat', null, { f: { NoKontrak: no, JudulKontrak: KD.t(p.judul), TahunProject: KD.t(p.tahun), NilaiKontrak: KD.t(p.nilai),
      NamaPelanggan: k0.NamaPelanggan, EndCustomer: k0.EndCustomer, Segment: k0.Segment, JumlahLokasi: k0.JumlahLokasi, PIC: k0.PIC, UIC: 'SO-FF' },
      tahapAwal: tp && tp.Aktif && !tp.Penutup ? tp.Kode : KD.tahapPertama(ref), sumber: 'PRECEDING', catatan: 'preceding dari ' + k0.NoKontrak }, c);
    terapkanHasil_(null, h, ctx, { tanpaFeed: true });
    indukB = h.bundle; dibuat = true;
  }
  // kendala BAST Preceding dibuka di perpanjangan (kendala lain diganti), lalu perpanjangan ikut preceding
  if (KD.hidup(pb.bast).length) {
    var hk = KD.jalankan('kendala.pilih', pb, { Jenis: KD.KENDALA_PRECEDING, Keterangan: 'preceding ' + indukB.k.NoKontrak }, c);
    if (!hk.kosong) { terapkanHasil_(pb, hk, ctx, { tanpaFeed: true }); pb = hk.bundle; }
  }
  var k = jadikanPengikut_(pb, indukB, 'PRECEDING', ctx, ref, dibuat ? 'kontrak preceding baru' : 'kontrak preceding sudah ada di SKM');
  pb.k = k;
  var seq = Repo.feedTambah({ bundles: [indukB, pb] });
  return { induk: indukB, bundles: [indukB, pb], dibuat: dibuat, seq: seq };
} };

/**
 * v5.22.0 · Ganti kontrak: kontrak `kid` cancel dan diganti kontrak bernomor `no`. Kontrak awal diarsipkan (riwayat, BAST, SO/MI tetap), PenggantiID = kontrak pengganti.
 * Nomor sudah ada di SKM → hanya dikaitkan. Belum ada → dibuat, data & SO/MI disalin, BAST mulai dari tahap awal. Semua syarat dicek sebelum ada yang ditulis.
 */
function gantiKontrak_(ctx, kid, no) {
  var c = ctxKD_(ctx), ref = c.ref, pb = bundleKid_(kid), k0; no = KD.t(no);
  wajibAktif_(pb, kid); cekTerlihat_(ctx, pb.k); k0 = pb.k;
  wajib_(String(c.role).toUpperCase() === 'ADMIN' || (KD.t(c.alias) && KD.t(c.alias) === KD.t(k0.PIC)), 'Hanya ADMIN atau PIC kontrak ini yang bisa mencatat ganti kontrak.', 'IZIN_DITOLAK');
  wajib_(no, 'Isi nomor kontrak barunya dulu.'); wajib_(no.length <= 120, 'No. kontrak baru terlalu panjang.');
  wajib_(KD.normKey(no) !== k0.NoKontrakNorm, 'Nomor baru sama dengan nomor sekarang.');
  wajib_(!KD.t(k0.IndukID), k0.NoKontrak + ' sedang ikut ' + (k0.Ikut === 'PRECEDING' ? 'kontrak preceding' : KD.LABEL_IKUT[k0.Ikut] + ' ' + k0.KodeGrup) + '. Keluarkan dulu, baru diganti.', 'SUDAH_IKUT');
  wajib_(!KD.t(k0.Grup), k0.NoKontrak + ' adalah nomor ' + KD.LABEL_GRUP[k0.Grup] + ', tidak bisa diganti dari sini.', 'SUDAH_IKUT');
  wajib_(k0.StatusKontrak !== 'CLOSE', k0.NoKontrak + ' sudah Closed, jadi tidak bisa diganti.', 'SUDAH_CLOSE');
  var ikutP = pengikut_(kid), ada = cariNomor_(KD.normKey(no)), baruB = null, hB = null, dibuat = !ada;
  if (ada) {
    wajib_(ada.KontrakID !== kid, 'Nomor itu sudah tercatat sebagai nomor lain dari kontrak ini sendiri.');
    wajib_(ada.lokasi === 'AKTIF', 'Kontrak ' + no + ' tersimpan di arsip ' + String(ada.lokasi).replace('ARSIP_', '') + '. Buka kembali dulu dari arsip.', 'DI_ARSIP');
    baruB = bundleKid_(ada.KontrakID); wajibAktif_(baruB, ada.KontrakID); cekTerlihat_(ctx, baruB.k);
    wajib_(!KD.t(baruB.k.Grup), 'Kontrak ' + no + ' adalah nomor ' + KD.LABEL_GRUP[baruB.k.Grup] + ', bukan kontrak.', 'SUDAH_IKUT');
    wajib_(baruB.k.IndukID !== kid, 'Kontrak ' + no + ' masih ikut kontrak ini sebagai preceding. Lepas preceding dulu, baru diganti.', 'SUDAH_IKUT');
    wajib_(!ikutP.length || !KD.t(baruB.k.IndukID), ikutP.length + ' kontrak lain ikut ' + k0.NoKontrak + ' sebagai preceding, sedangkan ' + no + ' sendiri ikut kontrak lain. Lepas preceding dulu.', 'SUDAH_IKUT');
    no = baruB.k.NoKontrak;
  } else {
    var f = {}; ['JudulKontrak', 'TahunProject', 'Populasi', 'NamaPelanggan', 'EndCustomer', 'Segment', 'NilaiKontrak', 'JumlahLokasi', 'PIC', 'SOBelum'].forEach(function (x) { f[x] = k0[x]; });
    f.NoKontrak = no; f.UIC = 'SO-FF'; f.JudulKontrak = KD.t(k0.JudulKontrak) || no;
    hB = KD.jalankan('kontrak.buat', null, { f: f, orders: KD.hidup(pb.order), sumber: 'GANTI', catatan: 'menggantikan ' + k0.NoKontrak }, c);
    baruB = hB.bundle;
  }
  // kontrak awal: kendala CANCEL (mengarsipkan). Tanpa BAST / kendala CANCEL nonaktif → diarsipkan sebagai Batal.
  var kc = ref.KD.CANCEL, h = kc && kc.Aktif && KD.hidup(pb.bast).length ? KD.jalankan('kendala.pilih', pb, { Jenis: 'CANCEL', UpdateDetil: 'diganti dengan kontrak ' + no, UIC: KD.t(k0.UIC) || 'SO-FF' }, c)
    : { bundle: KD.salin(pb), log: [], riwayat: [], alias: [] }, k = h.bundle.k, ket = 'diganti dengan kontrak ' + no;
  if (!KD.bool(k.Arsip)) { k.Arsip = 'TRUE'; k.JenisArsip = 'BATAL'; h.log.push({ aksi: 'ARSIP_KONTRAK', entitas: 'Kontrak', id: kid, field: 'Arsip', lama: 'tidak', baru: 'ya', catatan: ket }); }
  k.AlasanArsip = (k.JenisArsip === 'KENDALA' ? kc.Label : 'Batal') + ' — ' + ket;
  k.PenggantiID = baruB.k.KontrakID; k.UbahAkhir = KD.tulisUbahAkhir(c.user, c.now, 'Ganti kontrak');
  k.UpdatedAt = c.now; k.UpdatedBy = c.user; k.Version = String(Domain.num(k0.Version, 0) + 1);
  h.log.unshift({ aksi: 'GANTI_KONTRAK', entitas: 'Kontrak', id: kid, field: 'Diganti', lama: k0.NoKontrak, baru: no, catatan: dibuat ? 'kontrak pengganti baru' : 'kontrak pengganti sudah ada di SKM' });

  if (hB) terapkanHasil_(null, hB, ctx, { tanpaFeed: true });
  Repo.tulisLog({ user: c.user, aksi: 'GANTI_KONTRAK', entitas: 'Kontrak', id: baruB.k.KontrakID, field: 'Menggantikan', lama: k0.NoKontrak, baru: no, catatan: k0.KontrakID });
  // kontrak yang ikut kontrak awal sebagai preceding → ikut kontrak pengganti
  var kontrak = ikutP.map(function (x) { return jadikanPengikut_(bundleKid_(x.KontrakID), baruB, 'PRECEDING', ctx, ref, 'preceding ' + k0.NoKontrak + ' diganti'); });
  terapkanHasil_(pb, h, ctx, { tanpaFeed: true });
  var n = antrianKeluar_(KD.normKey(no), baruB.k.KontrakID, dibuat ? 'DIDAFTARKAN' : 'DIALIASKAN', ctx), bundles = [baruB, h.bundle];
  return { baru: baruB, bundles: bundles, kontrak: kontrak, dibuat: dibuat, seq: Repo.feedTambah({ bundles: bundles, kontrak: kontrak, muatRef: n > 0 }) };
}
AKSI['ganti.atur'] = { izin: 'kontrak.update', ubah: true, fn: function (ctx) { return gantiKontrak_(ctx, String(ctx.payload.kid || ''), ctx.payload.no); } };

/** v5.10.0 · migrasi data: kendala bawaan "BAST Preceding". */
function migrasiF510_(catatan, oleh) {
  var rows = Repo.semua('Ref_Kendala');
  if (!rows.length || rows.some(function (r) { return r.Kode === KD.KENDALA_PRECEDING; })) return;
  var urut = rows.reduce(function (a, r) { return Math.max(a, Domain.num(r.Urutan, 0)); }, 0) + 1;
  Repo.tambah('Ref_Kendala', { Kode: KD.KENDALA_PRECEDING, Label: 'BAST Preceding', WajibKeterangan: 'FALSE', MemicuReopen: 'FALSE', Aktif: 'TRUE', Urutan: String(urut),
    UicOtomatis: 'MANUAL', DetilOtomatis: '', Arsipkan: 'FALSE', UpdatedBy: oleh });
  catatan.push('Kendala baru "BAST Preceding" (kontrak perpanjangan yang BAST-nya lewat kontrak preceding)');
}

/** v5.10.1 (sekali): nomor SO yang tersimpan dengan awalan ("SO 10271", "so-010272") → angkanya saja. MI tidak disentuh (v5.10.2). Tiap perubahan tercatat di Log. */
function migrasiSOAngka_(catatan, oleh) {
  var rows = Repo.semua('OrderInternal'); if (!rows.length) return;
  var maks = 1, peta = {}, n = 0, blok = [], log = [];
  rows.forEach(function (r) { maks = Math.max(maks, r._row); peta[r._row] = r; });
  for (var i = 2; i <= maks; i++) {
    var r = peta[i]; if (!r) { blok.push(['', '']); continue; }
    var lama = String(r.NoOrder || ''), baru = String(r.JenisOrder || '').toUpperCase() === 'MI' ? lama : KD.angkaOrder(lama);
    if (baru && baru !== KD.t(lama)) { n++; log.push({ user: oleh || 'sistem', aksi: 'UBAH_ORDER', entitas: 'OrderInternal', id: r.OrderID, field: 'NoOrder', lama: lama, baru: baru, catatan: 'migrasi v5.10.1: angka saja' }); }
    else baru = lama;
    blok.push([baru, KD.normKey(baru)]);
  }
  if (!n) return;
  Repo.besarTulisKolom('OrderInternal', 'NoOrder', blok); Repo.lupakan('OrderInternal');
  log.forEach(function (x) { try { Repo.tulisLog(x); } catch (e) {} });
  catatan.push(n + ' nomor SO ditulis angkanya saja (awalan "SO" dibuang; MI tidak diubah)');
}

/** v5.15.3 (sekali): kontrak BAST Done yang UIC-nya kosong → SO-FF (pengikut mengikuti induknya). Tiap perubahan tercatat di Log. */
function migrasiUicBastDone_(catatan, oleh) {
  var rows = Repo.semua('Kontrak'); if (!rows.length) return;
  var kend = {}, per = {}, maks = 1, blok = [], log = [];
  Repo.semua('Kendala').forEach(function (x) { if (x.Status === 'AKTIF') kend[x.KontrakID] = 1; });
  rows.forEach(function (r) { maks = Math.max(maks, r._row); per[r._row] = r; });
  var kena = {}; rows.forEach(function (r) { if (KD.uicBastDone(r, kend[r.KontrakID])) kena[r.KontrakID] = 1; });
  for (var i = 2; i <= maks; i++) {
    var r = per[i]; if (!r) { blok.push(['']); continue; }
    var ganti = kena[r.KontrakID] || (KD.t(r.IndukID) && kena[r.IndukID] && !KD.t(r.UIC));
    if (ganti) log.push({ user: oleh || 'sistem', aksi: 'ATUR_UIC', entitas: 'Kontrak', id: r.KontrakID, field: 'UIC', lama: '', baru: 'SO-FF', catatan: 'otomatis: BAST Done (v5.15.3)' });
    blok.push([ganti ? 'SO-FF' : r.UIC]);
  }
  if (!log.length) return;
  Repo.besarTulisKolom('Kontrak', 'UIC', blok); Repo.lupakan('Kontrak');
  log.forEach(function (x) { try { Repo.tulisLog(x); } catch (e) {} });
  catatan.push(log.length + ' kontrak BAST Done: UIC kosong diisi SO-FF');
}

/**
 * v5.21.1 · migrasi sekali (skema 16): isi PicPindah dari Log (PIC_OTOMATIS) tiga bulan terakhir, hanya bila PIC sekarang masih hasil perpindahan itu.
 * Hanya kolom PicPindah yang ditulis: UpdatedAt, UpdatedBy, dan Version tidak berubah. Log tidak terbaca → kolomnya kosong, terisi mulai perpindahan berikutnya.
 */
function migrasiF5211_(catatan) {
  var rows = Repo.semua('Kontrak'); if (!rows.length) return;
  var akhir = {}, per = {}, kid = {}, maks = 1, blok = [], n = 0;
  try {
    Repo.daftarBulanLog().slice(0, 3).reverse().forEach(function (ym) { Repo.logBulan(ym).forEach(function (l) { if (l.Aksi === 'PIC_OTOMATIS' && KD.t(l.NilaiLama)) akhir[l.EntitasID] = KD.t(l.NilaiLama) + ' → ' + KD.t(l.NilaiBaru); }); });
  } catch (e) { catatan.push('Riwayat perpindahan PIC tidak terbaca dari Log: ' + e.message); return; }
  rows.forEach(function (r) { maks = Math.max(maks, r._row); per[r._row] = r; kid[r.KontrakID] = r; });
  for (var i = 2; i <= maks; i++) {
    var r = per[i], x = r ? KD.t(r.PicPindah) : '';
    if (r && !x) { x = akhir[r.KontrakID] || (KD.t(r.IndukID) && kid[r.IndukID] && akhir[r.IndukID]) || ''; if (!KD.picPindah({ PIC: r.PIC, PicPindah: x })) x = ''; if (x) n++; }
    blok.push([x]);
  }
  if (!n) return;
  Repo.besarTulisKolom('Kontrak', 'PicPindah', blok); Repo.lupakan('Kontrak');
  catatan.push(n + ' kontrak: perpindahan PIC terakhir diisi dari Log');
}

/**
 * v5.21.2 · migrasi sekali (skema 17): isi UbahAkhir. Hanya kontrak yang UpdatedAt-nya berasal dari pembagian PIC (ATUR_PIC di Log) yang diganti
 * dengan perubahan terakhir sebelumnya dari Log; tidak ada → kosong (= tampil saat dibuat). Selain itu isinya sama dengan UpdatedAt/UpdatedBy.
 * Log dibaca dari bulan terbaru, paling lama 12 bulan / BATAS_BACA_LOG_ detik. Hanya kolom UbahAkhir yang ditulis.
 */
var BATAS_BACA_LOG_ = 150;
function migrasiF5212_(catatan) {
  var rows = Repo.semua('Kontrak'); if (!rows.length) return;
  var mulai = Date.now(), per = {}, kid = {}, isi = {}, pic = {}, maks = 1, blok = [], n = 0, sisa = [];
  var detik = function (x) { return new Date(String(x).replace(' ', 'T') + 'Z').getTime() / 1000; };
  rows.forEach(function (r) { maks = Math.max(maks, r._row); per[r._row] = r; kid[r.KontrakID] = r; });
  Repo.daftarBulanLog().slice(0, 12).forEach(function (ym) {
    if ((Date.now() - mulai) / 1000 > BATAS_BACA_LOG_) { sisa.push(ym); return; }
    var logs, baru = {};
    try { logs = Repo.logBulan(ym); } catch (e) { sisa.push(ym); return; }
    logs.forEach(function (l) {
      var id = (/^K-\d+/.exec(String(l.EntitasID || '')) || [])[0], u = l.Username, a = l.Aksi, w = String(l.Timestamp);
      if (!id || !kid[id] || (l.Hasil && l.Hasil !== 'BERHASIL')) return;
      if (a === 'ATUR_PIC') { if (!pic[id] || w > pic[id]) pic[id] = w; return; }
      // BAST & kendala yang terbentuk bersama kontrak baru (import, upload) bukan perubahan
      if (a === 'BUAT_KONTRAK') { baru[id] = u; return; }
      if (baru[id] === u) { if (a === 'BUAT_BAST' && /^dibuat bersama kontrak/.test(l.Catatan)) return; delete baru[id]; if (a === 'BUKA_KENDALA') return; }
      var apa = KD.apaUbah([{ aksi: a, field: l.Field, catatan: l.Catatan }]);
      if (apa && u && u !== 'sistem' && (!isi[id] || w > isi[id][1])) isi[id] = [u, w, apa];
    });
  });
  for (var i = 2; i <= maks; i++) {
    var r = per[i], x = r ? KD.t(r.UbahAkhir) : '';
    if (r && !x) {
      var id = r.KontrakID, g = isi[id], olehPic = [pic[id], r.IndukID && pic[r.IndukID]].some(function (w) { if (!w) return false; var j = detik(w) - detik(r.UpdatedAt); return j >= -5 && j <= 300; });   // Log massal ditulis beberapa saat sesudah UpdatedAt; pengikut ikut PIC induknya
      if (olehPic) { x = g ? KD.tulisUbahAkhir(g[0], g[1], g[2]) : ''; n++; }
      else if (r.UpdatedAt && (r.UpdatedAt !== r.CreatedAt || r.UpdatedBy !== r.CreatedBy || g)) x = KD.tulisUbahAkhir(r.UpdatedBy, r.UpdatedAt, g && g[0] === r.UpdatedBy && Math.abs(detik(g[1]) - detik(r.UpdatedAt)) <= 300 ? g[2] : '');
    }
    blok.push([x]);
  }
  Repo.besarTulisKolom('Kontrak', 'UbahAkhir', blok); Repo.lupakan('Kontrak');
  catatan.push(n + ' kontrak: Terakhir diubah tidak lagi memakai waktu pembagian PIC' + (sisa.length ? ' (Log belum terbaca: ' + sisa.join(', ') + ')' : ''));
}
