/* ================= F2 · Kontrak: daftar, kontrak lama (arsip), panel detail, form ================= */
Object.assign(S, { sel: new Set(), kf: { q: '', st: 'OPEN', quick: '', sheet: '', tahap: '', ku: '', pic: '', pop: '', seg: '', cust: '', uic: '', kend: '', bln: '' }, batas: 200, kpg: 1, kfOpen: false, drawer: null, dtab: 'detail', dlist: [],
                   lama: null, arsQ: '', arsHasil: null, arsMemuat: false, riw: {}, prog: {}, updDraft: {}, updT: null, abaikanBlur: false });

/* ---------- penyaji kecil ---------- */
// rp() dari icons.js
const T = kode => (D.ref && D.ref.T[kode]) || null;
const labelTahap = kode => (T(kode) || {}).Label || kode || '—';
const labelKendala = kode => ((D.ref && D.ref.KD[kode]) || {}).Label || kode;
/** v5.12.0 (1.1): kelompok UPDATE SI untuk grafik & saringan: tanpa awalan BAKD/preceding/addendum, tanpa "; …" dan " tanggal …". "BAST DONE" → label tahap BAST Done. */
/** v5.12.0 (3.3c): arti singkatan dari pemilik, dipakai sebagai ⓘ di tempat pertama muncul. */
const ISTILAH = {
  UIC: 'Unit yang bertanggung jawab menyelesaikan tahap atau kendala yang terjadi pada proses BAST.',
  FF: 'Unit Fulfillment; di dalamnya ada SI (Service Integration) yang bertanggung jawab memproses BAST hingga serah terima ke tim AR.',
  SO: 'Sales Order: order internal sebagai dasar pelaksanaan pekerjaan permintaan pelanggan.',
  MI: 'Memo Internal: order internal sebagai dasar pelaksanaan pekerjaan permintaan pelanggan.',
  AR: 'Unit yang menerima dan mengecek kevalidan dokumen closing project untuk diteruskan menjadi invoice.',
  Sertim: 'Mekanisme serah terima dokumen delivery ke tim yang terkait.'
};
const artiIstilah = (...k) => k.map(x => `<b>${x}</b>: ${esc(ISTILAH[x])}`).join('<br>');
/** v5.12.0 (2.3): "K-000010-B1" → "BAST 1" untuk tampilan (ID lengkap tetap di title). */
const namaBast = id => { const m = /-B(\d+)$/.exec(String(id || '')); return m ? 'BAST ' + m[1] : String(id || ''); };
function kelompokSI(v) {
  let x = String(v || '').trim(); if (!x) return '';
  x = x.replace(/^Kontrak (?:pengganti|adendum) \S.*? (?:kendala|tahap) /, '');
  x = x.replace(/^BAST (?:diproses dengan BAKD|Preceding|diproses berdasarkan nomor kontrak addendum) .+? (?:kendala|tahap) /, '');
  x = x.split(';')[0].replace(/\s+tanggal\b.*$/i, '').trim();
  if (/^BAST DONE$/i.test(x)) return labelTahap('BAST_DONE') === 'BAST_DONE' ? 'BAST Done' : labelTahap('BAST_DONE');
  return x;
}
/** v5.9.0: nama tampil = nama baku (End customer, lalu Customer); belum ada baku → tulisan kontrak. */
const custName = k => KD.namaBaku(k, 'end', D.ref) || KD.namaBaku(k, 'pel', D.ref) || 'Belum diisi';
const teksCari = k => [k.NoKontrak, k.NamaPelanggan, k.EndCustomer, KD.namaBaku(k, 'pel', D.ref), KD.namaBaku(k, 'end', D.ref), k.JudulKontrak, k.KontrakID].join(' ');
const jc = k => KD.jenisCustomer(k.NamaPelanggan, k.EndCustomer);
function tahapPill(kode) { if (!kode) return '<span class="pill p-dim">Belum ada BAST</span>'; const t = T(kode); return `<span class="pill ${t && t.Penutup ? 'p-ok' : 'p-acc'}"><span class="dot"></span>${esc(labelTahap(kode))}</span>`; }
function kuChip(b) {
  const p = KD.evalPush(b, D.ref), k = p.kondisi;
  const c = k === 'CLOSE' ? 'p-ok' : k.indexOf('KENDALA') === 0 ? 'p-crit' : k === 'BELUM_ADA_BAST' ? 'p-dim' : 'p-info';
  return `<span class="ku ${c}" title="${esc(KD.updateSI(b, D.ref))}">${esc(p.nilai)}${p.detil ? ' <span class="kud">; ' + esc(p.detil.length > 40 ? p.detil.slice(0, 40) + '…' : p.detil) + '</span>' : ''}</span>`;
}
function statusPill(b) {
  const s = KD.statusKontrak(b, D.ref);
  if (KD.bool(b.k.Arsip)) return '<span class="pill p-dim">Diarsipkan</span>';
  if (s.status === 'CLOSE') return '<span class="pill p-ok"><span class="dot"></span>Closed</span>';
  if (s.menunggu) return '<span class="pill p-warn"><span class="dot"></span>Menunggu BAST lanjutan</span>';
  const h = hitungBast(b);
  if (h.close > 0) return `<span class="pill p-info" title="${h.close} dari ${h.n} BAST sudah Closed"><span class="dot"></span>Parsial ${h.close}/${h.n} Closed</span>`;
  return '<span class="pill p-dim">Open</span>';
}
function custPill(k) { const j = jc(k); return `<span class="pill ${j === 'DIRECT' ? 'p-dim' : j === 'INDIRECT' ? 'p-vio' : 'p-warn'}">${KD.LABEL_JC[j]}</span>`; }
function avatarPic(n, sm) { return n ? `<span class="av ${sm ? 'sm' : ''}">${esc(String(n)[0].toUpperCase())}</span>` : `<span class="av none ${sm ? 'sm' : ''}">?</span>`; }
function bottleneck(b, l) {
  const o = l || KD.bastOpen(b, D.ref);
  o.sort((x, y) => (T(x.KodeTahap) || { Urutan: 999 }).Urutan - (T(y.KodeTahap) || { Urutan: 999 }).Urutan);
  return o[0] || null;
}
/** v5.21.3: BAST yang dihitung umurnya. Kontrak yang ikut kelompok / preceding memakai BAST induknya. */
const bastUmur = b => { const i = KD.t(b.k.IndukID) ? kontrak(b.k.IndukID) : b; return i ? KD.bastOpen(i, D.ref) : []; };
function agingKontrak(b) { const x = bottleneck(b, bastUmur(b)); return x ? KD.hariSejak(x.TglTahapMulai, D.hariIni || hariIniStr()) : null; }
function ageChip(h, batas) { if (h === null || h === undefined) return '<span class="dim">—</span>'; const bk = kelasAging(h, batas);   // v5.5.0: satu skala dari batas tahap
  return `<span class="age a-${bk}" title="${LABEL_AGING[bk]}: ${h} hari di tahap sekarang (batas ${Number(batas) || 14} hari). Umur terus bertambah.">${h} hari</span>`; }
/** v5.5.0 · aging kontrak = BAST OPEN yang paling dekat/lewat batas tahapnya (dipakai tabel, kartu HP, donut, Tim per PIC). */
function agingInfo(b) {
  let best = null;
  bastUmur(b).forEach(x => { const h = KD.hariSejak(x.TglTahapMulai, D.hariIni || hariIniStr()); if (h === null) return; const bt = Number((T(x.KodeTahap) || {}).BatasAgingHari) || 14, r = h / bt; if (!best || r > best.r) best = { h, batas: bt, r, x }; });
  if (best) best.kelas = kelasAging(best.h, best.batas);
  return best;
}
const kelasKontrak = b => { const a = agingInfo(b); return a ? a.kelas : ''; };
const ageChipK = b => { const a = agingInfo(b); return a ? ageChip(a.h, a.batas) : '<span class="dim">—</span>'; };
const picList = () => D.users.filter(u => u.aktif && u.alias).map(u => u.alias).sort((a, b) => a.localeCompare(b));
/** "15968600" → "15.968.600" (teks lain dibiarkan). */
function ribuan(x) { const s = String(x == null ? '' : x).trim(); return /^\d+$/.test(s) ? Number(s).toLocaleString('id-ID') : s; }
function opsi(list, val, kosong) { return (kosong !== undefined ? `<option value="">${esc(kosong)}</option>` : '') + list.map(o => { const v = typeof o === 'string' ? o : o[0], l = typeof o === 'string' ? o : o[1]; return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`; }).join(''); }
const aktifRef = list => (list || []).filter(x => x.Aktif);
const tandai = (t, q) => { const i = String(t).toLowerCase().indexOf(q.toLowerCase()); return i < 0 || !q ? esc(t) : esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length)); };
const SUMBER_ALIAS = { KOREKSI: 'koreksi nomor', ANTRIAN: 'disamakan dari Antrean', UPLOAD: 'dari upload Excel', GABUNG: 'digabung dari kontrak dobel', ADENDUM: 'nomor sebelum adendum', KODE: 'kode BAKD / BAST Eksepsi' };

/* ---------- filter & pencarian (di browser, §4.4) ---------- */
function aliasCocok(b, q) {
  if (!q || !(b.alias || []).length) return null;
  const ql = q.toLowerCase(), qn = KD.normKey(q), k = b.k;
  if (teksCari(k).toLowerCase().indexOf(ql) >= 0) return null;
  return b.alias.find(a => String(a.NoAsli).toLowerCase().indexOf(ql) >= 0 || (qn.length >= 4 && String(a.AliasNorm).indexOf(qn) >= 0)) || null;
}
function cocokCari(b, q) {
  const k = b.k, ql = q.toLowerCase(), qn = KD.normKey(q);
  if ((teksCari(k) + ' ' + k.PIC).toLowerCase().indexOf(ql) >= 0) return true;
  if (qn.length >= 4 && String(k.NoKontrakNorm).indexOf(qn) >= 0) return true;
  if (KD.hidup(b.order).some(o => String(o.NoOrder).toLowerCase().indexOf(ql) >= 0)) return true;
  return !!aliasCocok(b, q) || !!asalCocok(b, q);
}
/** v5.22.0: nomor kontrak awal yang dicari → kontrak penggantinya ikut ditemukan. */
function asalCocok(b, q) {
  const ql = q.toLowerCase(), qn = KD.normKey(q);
  return asalGanti(b.k.KontrakID).find(x => String(x.k.NoKontrak).toLowerCase().indexOf(ql) >= 0 || (qn.length >= 4 && String(x.k.NoKontrakNorm).indexOf(qn) >= 0) || !!aliasCocok(x, q)) || null;
}
/* v5.5.0 · isi mentah "(blank)" dari impor ditampilkan "Kosong" (5A); nomor sangat panjang dipotong di tengah (11J); kendala = chip oranye (3D) */
const kosongBlank = v => /^\s*\(?blank\)?\s*$/i.test(String(v == null ? '' : v)) && String(v).trim() ? 'Kosong' : v;
const potongTengah = (v, n) => { const x = String(v || ''); return x.length <= n ? x : x.slice(0, Math.ceil(n * .55)) + '…' + x.slice(-Math.floor(n * .45) + 1); };
function kendChip(b, blok) {
  const ku = b.k.StatusKontrak !== 'CLOSE' && KD.kendalaUtama(b); if (!ku) return '';
  const h = KD.hariSejak(ku.Mulai, D.hariIni || hariIniStr()), c = `<span class="pill p-warn kchip" title="Kendala aktif${h !== null ? ' sejak ' + h + ' hari' : ''}">${ic('warn', 's')}${esc(labelKendala(ku.Jenis))}${h !== null ? ' · ' + h + ' hari' : ''}</span>`;
  return blok ? `<div style="margin-top:4px">${c}</div>` : c;
}
const QUICK_UTAMA = ['lewat', 'kend', 'nopic'];   // v5.4.0 (6A): 3 chip cepat; sisanya di "Lainnya"
const QUICK = [
  ['kend', 'Ada kendala', b => KD.kendalaAktif(b).length > 0],
  ['lewat', 'Lewat batas umur', b => kelasKontrak(b) === 'cold'],
  ['dekat', 'Mendekati batas umur', b => kelasKontrak(b) === 'stale'],
  ['aman', 'Umur aman', b => kelasKontrak(b) === 'fresh'],
  ['nopic', 'Tanpa PIC', b => !b.k.PIC],
  ['kurang', 'Data belum lengkap', b => KD.fieldKurang(b, D.cfg).length > 0],
  ['parsial', 'Parsial', b => KD.hidup(b.bast).length > 1 || KD.statusKontrak(b, D.ref).menunggu],
  ['bastjalan', 'BAST berjalan', b => bastJalan(b).length > 0],   // v5.20.1: dari kartu BAST OPEN di Beranda
  ['noupd', 'Belum ada update detil', b => !KD.t(b.k.UpdateDetil)],
  // v5.10.0: kontrak saling terkait
  ['grup', 'BAKD / BAST Eksepsi', b => !!(KD.t(b.k.Grup) || ikutGrup(b.k))],
  ['preceding', 'Preceding', b => b.k.Ikut === 'PRECEDING' || b.k.SumberAwal === 'PRECEDING'],
  ['adendum', 'Adendum', b => KD.adendumKe(b) > 0],
  ['perikatan', 'BAKD belum ada nomor perikatan', b => bakdTanpaNomor(b.k)],
  // v5.20.1: kenapa angka CLOSE beda dengan Laporan
  ['dobel', 'Tidak dihitung di Laporan', b => !dihitungLap(b)],
  ['tanpasertim', 'Closed tanpa tanggal Sertim AR', b => b.k.StatusKontrak === 'CLOSE' && dihitungLap(b) && !sertimAkhir(b)]
];
/** Jumlah BAST close & total (BAST yang dihapus tidak dihitung). */
function hitungBast(b) { const l = KD.t(b.k.IndukID) ? [] : KD.hidup(b.bast); return { n: l.length, close: l.filter(x => KD.bastClose(x, D.ref)).length }; }
/** Parsial berjalan: kontrak masih OPEN tetapi sudah ada BAST yang close (C10). */
const parsialJalan = b => { const h = hitungBast(b); return b.k.StatusKontrak === 'OPEN' && h.close > 0; };
function lolosStatus(b, st) {
  if (st === 'ARSIP') return KD.bool(b.k.Arsip);
  if (KD.bool(b.k.Arsip)) return false;
  if (st === 'CLOSE') return b.k.StatusKontrak === 'CLOSE' || parsialJalan(b);   // parsial tampil di OPEN dan CLOSE
  return !st || b.k.StatusKontrak === st;
}
/** v5.20.1: kartu Beranda menghitung BAST / kendala / rupiah, daftar ini menghitung kontrak → jumlah yang sama ditulis di kaki daftar. */
function jumlahIsi(rows) {
  const f = S.kf, jm = fn => rows.reduce((a, b) => a + fn(b), 0).toLocaleString('id-ID');
  const x = !rows.length ? '' : f.quick === 'bastjalan' ? jm(b => bastJalan(b).length) + ' BAST Open' : f.quick === 'kend' ? jm(b => KD.kendalaAktif(b).length) + ' kendala aktif' : S.ksort && S.ksort.k === 'nilai' ? 'total ' + rp(rows.reduce((a, b) => a + nilaiSekali(b), 0)) : '';
  return x ? ` · <b>${x}</b>` : '';
}
/** v5.20.1: Kontrak › CLOSE bisa lebih besar dari Laporan. Bedanya ditulis, dan kontraknya bisa dibuka. */
function catatanLaporan() {
  const c = kontrakAktif().filter(b => b.k.StatusKontrak === 'CLOSE'), dobel = c.filter(b => !dihitungLap(b)).length, tanpa = c.filter(b => dihitungLap(b) && !sertimAkhir(b)).length;
  if (!dobel && !tanpa) return '';
  const nf = n => n.toLocaleString('id-ID'), sebab = [dobel ? `<button type="button" class="lnkb" data-klap="dobel">${nf(dobel)} nomor kelompok atau preceding</button> supaya tidak dobel` : '', tanpa ? `<button type="button" class="lnkb" data-klap="tanpasertim">${nf(tanpa)} kontrak</button> belum punya tanggal Sertim AR` : ''].filter(Boolean);
  return `<div class="muted ktnote">Laporan menghitung ${nf(c.length - dobel - tanpa)} dari ${nf(c.length)} kontrak Closed. Tidak dihitung: ${sebab.join(', dan ')}.</div>`;
}
/** Kolom Tahap: satu kontrak banyak BAST → status setiap BAST terlihat tanpa diklik (C10). */
function tahapSel(b) {
  const l = KD.hidup(b.bast).slice().sort((x, y) => Number(x.Urutan) - Number(y.Urutan));
  if (l.length <= 1) return tahapPill(b.k.TahapKontrak);
  return `<div class="bchips">${l.map(x => { const c = KD.bastClose(x, D.ref); return `<span class="bchip ${c ? 'cl' : ''}" title="${esc(x.BASTID)} · ${esc(x.DokTagih)} · ${esc(labelTahap(x.KodeTahap))}${x.CakupanLokasi !== '' ? ' · ' + esc(x.CakupanLokasi) + ' lokasi' : ''}"><b>B${esc(x.Urutan)}</b>${c ? '✓ Closed' : esc(labelTahap(x.KodeTahap))}</span>`; }).join('')}</div>`;
}
function terfilter() {
  const f = S.kf, q = f.q.trim();
  return semuaKontrak().filter(b => {
    const k = b.k;
    // v4.7.1: saring kendala aktif; status "Semua" juga memuat kontrak yang diarsipkan karena kendala (mis. CANCEL, Kontrak Perpanjangan)
    if (f.kend && !KD.kendalaAktif(b).some(x => x.Jenis === f.kend)) return false;
    if (!(f.kend && !f.st) && !lolosStatus(b, f.st)) return false;
    if (f.tahap && k.TahapKontrak !== f.tahap) return false;
    if (f.ku && (f.ku === 'Lainnya' && S.kuLain ? !S.kuLain.includes(kelompokSI(k.KendalaUmum)) : kelompokSI(k.KendalaUmum) !== f.ku)) return false;
    if (f.pic === '__none' && k.PIC) return false;
    if (f.pic && f.pic !== '__none' && k.PIC !== f.pic) return false;
    if (f.uic === '__none' && k.UIC) return false;
    if (f.uic && f.uic !== '__none' && k.UIC !== f.uic) return false;
    if (f.pop && k.Populasi !== f.pop) return false;
    if (f.seg && k.Segment !== f.seg) return false;
    if (f.sheet && !cocokSheet(k.KontrakID, f.sheet)) return false;
    if (f.cust && jc(k) !== f.cust) return false;
    if (f.bln && bulanTakeout(b) !== f.bln) return false;
    if (f.quick) { const x = QUICK.find(z => z[0] === f.quick); if (x && !x[2](b)) return false; }
    if (q && !cocokCari(b, q)) return false;
    return true;
  }).sort(urutKontrak);
}
/* v5.4.0 (6B): urutan terlihat & bisa diganti lewat judul kolom. Bawaan: Aging, terlama dulu. */
const SORT_K = { no: ['Kontrak', 1, b => String(b.k.NoKontrak).toLowerCase()], tahap: ['Tahap', 1, b => (T(b.k.TahapKontrak) || {}).Urutan === undefined ? 999 : Number(T(b.k.TahapKontrak).Urutan)],
  pic: ['PIC', 1, b => b.k.PIC ? String(b.k.PIC).toLowerCase() : '\uffff'], hari: ['Umur di tahap', -1, b => { const h = agingKontrak(b); return h === null || h === undefined ? -1 : h; }], nilai: ['Nilai', -1, b => Number(b.k.NilaiKontrak) || 0],
  ubah: ['Terakhir diubah', -1, b => ubahK(b.k).waktu] };   // v5.21.1 · v5.21.2: selain pembagian PIC
function urutKontrak(a, b) {
  const s = S.ksort && SORT_K[S.ksort.k] ? S.ksort : { k: 'hari', d: -1 }, fn = SORT_K[s.k][2], x = fn(a), y = fn(b);
  if (x < y) return -s.d; if (x > y) return s.d;
  return a.k.UpdatedAt < b.k.UpdatedAt ? 1 : a.k.UpdatedAt > b.k.UpdatedAt ? -1 : 0;
}
function sortTeks() { const s = S.ksort && SORT_K[S.ksort.k] ? S.ksort : { k: 'hari', d: -1 }, n = SORT_K[s.k][0]; return n + ', ' + (s.k === 'ubah' ? (s.d < 0 ? 'terbaru dulu' : 'terlama dulu') : s.k === 'hari' ? (s.d < 0 ? 'terlama dulu' : 'terbaru dulu') : s.k === 'nilai' ? (s.d < 0 ? 'terbesar dulu' : 'terkecil dulu') : s.d > 0 ? 'A → Z' : 'Z → A'); }
function thSort(k, cls) {
  const s = S.ksort && SORT_K[S.ksort.k] ? S.ksort : { k: 'hari', d: -1 }, on = s.k === k;
  return `<th${cls ? ` class="${cls}"` : ''} aria-sort="${on ? (s.d > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" class="ths ${on ? 'on' : ''}" data-ksort="${k}">${SORT_K[k][0]} <span class="ar">${on ? (s.d > 0 ? '↑' : '↓') : '↕'}</span></button>${k === 'hari' ? tip(TIP_AGING) : k === 'ubah' ? tip(TIP_UBAH) : ''}</th>`;
}
/* v5.21.1: kapan & oleh siapa kontrak terakhir diubah. v5.21.2: pembagian PIC tidak dihitung, supaya update PIC tidak tertutup (Kontrak.UbahAkhir; KD.ubahAkhir).
   Kontrak terkait: perubahan di kontrak induknya (BAST, tahap) ikut dihitung. */
const TIP_UBAH = 'Perubahan terakhir di SKM pada kontrak ini, termasuk BAST, SO/MI, dan kendala. Pembagian PIC tidak dihitung, tetapi tetap ada di Riwayat. Tanda panah: PIC lama → PIC baru, bila PIC berpindah karena PIC baru mengubah kontrak ini. Perubahan di sheet unit tidak dihitung.';
function ubahK(k) { const i = k.IndukID ? kontrak(k.IndukID) : null; return KD.ubahAkhir(k, i && i.k); }
/** Baris di bawah waktu: nama pengubah; PIC berpindah → "Akhmad → Nadya" (bila pengubah terakhir orang lain, namanya tetap ditulis). */
function olehUbah(k) {
  const u = ubahK(k), n = !u.user ? '' : (u.buat ? 'dibuat ' : '') + namaUser(u.user), p = KD.picPindah(k), pp = p ? p.lama + ' → ' + p.baru : '';
  return !p ? [n] : n === p.baru || !n ? [pp] : [n, 'PIC ' + pp];
}
const selUbah = k => { const u = ubahK(k); return `<td class="ktb" title="${esc(u.waktu + (u.apa ? ' · ' + u.apa : ''))}"><span class="tnum">${esc(wkt(u.waktu))}</span>${olehUbah(k).filter(Boolean).map(x => `<span class="sub" title="${esc(x + (u.apa ? ' · ' + u.apa : ''))}">${esc(x)}</span>`).join('')}</td>`; };
function aliasHit(b) {
  const q = S.kf.q.trim(), a = aliasCocok(b, q);
  if (!a) { const x = q && String(b.k.NoKontrak).toLowerCase().indexOf(q.toLowerCase()) < 0 && asalCocok(b, q); return x ? `<span class="ahit">${ic('link', 's')}<span>Menggantikan <span class="mono">${tandai(x.k.NoKontrak, q)}</span> (cancel)</span></span>` : ''; }
  return `<span class="ahit">${ic('sync', 's')}<span>Ditemukan lewat <b>nomor lama</b> <span class="mono">${tandai(a.NoAsli, S.kf.q.trim())}</span> · ${SUMBER_ALIAS[a.Sumber] || a.Sumber} ${esc(wkt(a.CreatedAt))} oleh ${esc(namaUser(a.CreatedBy))}</span></span>`;
}

/* ---------- halaman Kontrak (v5: tab status, panel Filter, 40 baris per halaman, kartu di HP) ---------- */
const PER_HAL = 40;
const KF_LABEL = { tahap: 'Tahap', kend: 'Kendala aktif', ku: 'UPDATE SI', pic: 'PIC', uic: 'UIC', cust: 'Jenis customer', seg: 'Segment', sheet: 'Sheet unit', pop: 'Populasi', bln: 'Sertim AR' };   // bln (v5.20.1): dari batang Takeout / kartu Close bulan ini di Beranda
/* v5.17.3 · filter Sheet unit. S.ada = { TargetID: Set(angka ID kontrak) } dari sheet.ringkas (Cek terakhir tiap sheet); null = belum dimuat. */
const nomorKid = kid => Number(String(kid).replace(/^K-0*/, ''));
const nomorSheet = kid => [kid].concat(asalGanti(kid).map(b => b.k.KontrakID)).map(nomorKid);   // v5.22.0: kontrak pengganti = baris nomor awalnya
const sheetDari = kid => { const l = nomorSheet(kid); return (D.targets || []).filter(t => S.ada && S.ada[t.TargetID] && l.some(n => S.ada[t.TargetID].has(n))).length; };
function cocokSheet(kid, v) { if (!S.ada) return true; if (v === '__none') return !sheetDari(kid); if (v === '__banyak') return sheetDari(kid) > 1; const s = S.ada[v]; return !!s && nomorSheet(kid).some(n => s.has(n)); }
function opsiSheet() {
  if (!S.ada) return `<option value="">${S.adaGagal ? 'Gagal dimuat. Buka Filter lagi' : 'Memuat…'}</option>`;
  const ts = D.targets || []; return opsi(ts.map(t => [t.TargetID, t.Nama + (t.Aktif ? '' : ' (nonaktif)')]).concat(ts.length > 1 ? [['__banyak', '(Ada di lebih dari satu sheet)']] : [], [['__none', '(Tidak ada di sheet mana pun)']]), S.kf.sheet, 'Semua');
}
/** Data sheet datang belakangan: hanya pilihannya yang diganti, panel dan isian lain tidak digambar ulang. */
function segarFilterSheet() { const e = document.getElementById('kfsheet'); if (!e || (S.ada && !e.disabled && document.activeElement === e)) return; e.innerHTML = opsiSheet(); e.disabled = !S.ada; }
function kfNilaiLabel(k, v) {
  if (k === 'sheet') return v === '__none' ? 'tidak ada di sheet mana pun' : v === '__banyak' ? 'lebih dari satu' : ((D.targets || []).find(t => t.TargetID === v) || { Nama: v }).Nama;
  if (k === 'tahap') return labelTahap(v);
  if (k === 'kend') return labelKendala(v);
  if (k === 'pic') return v === '__none' ? '(Tanpa PIC)' : v;
  if (k === 'uic') return v === '__none' ? '(UIC kosong)' : v;
  if (k === 'bln') return new Date(v + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  if (k === 'cust') return v === 'BELUM' ? 'BELUM TERDEFINISI' : v;
  return v;
}
function halamanKontrak(rows) {
  const np = Math.max(1, Math.ceil(rows.length / PER_HAL));
  S.kpg = Math.min(Math.max(1, S.kpg || 1), np);
  return { np, dari: (S.kpg - 1) * PER_HAL, tampil: rows.slice((S.kpg - 1) * PER_HAL, S.kpg * PER_HAL) };
}
function pagerHtml(np) {
  if (np <= 1) return '';
  const p = S.kpg, set = new Set([1, np, p - 1, p, p + 1].filter(x => x >= 1 && x <= np)), arr = [...set].sort((a, b) => a - b);
  let out = `<button class="pg" data-kpg="${p - 1}" ${p === 1 ? 'disabled' : ''} aria-label="Halaman sebelumnya">${ic('chevL', 's')}</button>`, prev = 0;
  arr.forEach(x => { if (x - prev > 1) out += '<span class="pg gap">…</span>'; out += `<button class="pg ${x === p ? 'on' : ''}" data-kpg="${x}" ${x === p ? 'aria-current="page"' : ''}>${x}</button>`; prev = x; });
  out += `<button class="pg" data-kpg="${p + 1}" ${p === np ? 'disabled' : ''} aria-label="Halaman berikutnya">${ic('chevR', 's')}</button>`;
  return out + `<label class="jump"><span>Ke</span><input id="kjump" type="number" min="1" max="${np}" value="${p}" aria-label="Lompat ke halaman"></label>`;
}
/** v5.14.0 (4J): daftar kosong menyebut apa yang dicari dan memberi jalan keluar. */
function kosongHtml(aktifF) {
  if (!semuaKontrak().length) return `<div class="muted" style="text-align:center;padding:32px">Belum ada kontrak. ${can('kontrak.import') ? 'Klik <b>Tambah kontrak</b>, <b>Upload Excel</b>, atau Import data lama dari halaman Upload.' : can('kontrak.daftar') ? 'Klik <b>Tambah kontrak</b>.' : ''}</div>`;
  const f = S.kf, q = f.q.trim(), qk = QUICK.find(x => x[0] === f.quick), fl = aktifF.map(k => `${KF_LABEL[k]}: ${kfNilaiLabel(k, f[k])}`).concat(qk ? [qk[1]] : []);
  const st = { OPEN: ' Open', CLOSE: ' Closed', ARSIP: ' yang diarsipkan' }[f.st] || '', arsip = q && f.st !== 'ARSIP' && semuaKontrak().some(b => KD.bool(b.k.Arsip) && cocokCari(b, q));
  const lain = f.st === 'OPEN' || f.st === 'CLOSE' ? (() => { const s = f.st; f.st = ''; const n = terfilter().length; f.st = s; return n; })() : 0;
  const judul = q ? (/\d/.test(q) && !/\s/.test(q) ? `Tidak ada kontrak${st} bernomor ${esc(q)}` : `Tidak ada kontrak${st} yang cocok dengan “${esc(q)}”`) : `Tidak ada kontrak${st}${fl.length ? ' dengan pilihan ini' : ''}`;
  const ket = lain ? `Ada ${lain.toLocaleString('id-ID')} yang cocok di status lain.` : q ? (fl.length ? 'Mungkin tertahan pilihan filter, salah ketik, atau sudah masuk arsip.' : 'Mungkin salah ketik, atau sudah masuk arsip.') : fl.length ? '' : 'Belum ada isinya.';
  return `<div class="kksg"><i class="gbd">${ic(q ? 'search' : 'filter')}</i><b>${judul}</b>${fl.length ? `<span>${esc(fl.join(' · '))}</span>` : ''}${ket ? `<span>${ket}</span>` : ''}
   <div class="row">${lain ? '<button type="button" class="btn sm ton" data-kosong="semua">Lihat di Semua</button>' : ''}${q ? `<button type="button" class="btn sm ${lain ? '' : 'ton'}" data-kosong="q">Hapus pencarian</button>` : ''}${fl.length ? `<button type="button" class="btn sm ${lain || q ? '' : 'ton'}" data-kosong="filter">Hapus filter</button>` : ''}${q && f.st !== 'ARSIP' && (arsip || q.length >= 3) ? '<button type="button" class="btn sm" data-kosong="arsip">Cari di arsip</button>' : ''}</div></div>`;
}
function viewKontrak() {
  if (!D.siap) return '<div class="loading"><div class="spinner"></div>Memuat data aktif…</div>';
  const f = S.kf, rows = terfilter(), base = semuaKontrak().filter(b => lolosStatus(b, f.st)), H = halamanKontrak(rows), tampil = H.tampil;
  const uniq = key => [...new Set(semuaKontrak().map(b => b.k[key]).filter(Boolean))].sort();
  const sel = (id, lbl, list, v) => `<label class="fd"><span>${lbl}</span><select class="inp" id="${id}" aria-label="${lbl}">${opsi(list, v, 'Semua')}</select></label>`;
  const bolehPilih = can('pic.atur') || can('kontrak.update'), kolSt = f.st === '' || f.st === 'ARSIP';   // v5.4.0 (6B): kolom Status hanya di Semua & Diarsipkan
  const nTab = st => semuaKontrak().filter(b => lolosStatus(b, st)).length;
  const nPar = semuaKontrak().filter(b => !KD.bool(b.k.Arsip) && parsialJalan(b)).length, ketTab = v => nPar && (v === 'OPEN' || v === 'CLOSE' || v === '') ? ` title="${nPar} kontrak sebagian BAST-nya sudah selesai: dihitung di Open dan di Closed, sekali di Semua. Diarsipkan tidak masuk Semua."` : '';
  const aktifF = Object.keys(KF_LABEL).filter(k => f[k]), adaFilter = Object.keys(S.kf).some(x => x !== 'st' && S.kf[x]);
  const kosong = kosongHtml(aktifF);
  return `<div class="card" style="display:flex;flex-direction:column;gap:12px;padding-top:10px">
   <div class="ktabs" role="group" aria-label="Status">${[['OPEN', 'Open'], ['CLOSE', 'Closed'], ['', 'Semua'], ['ARSIP', 'Diarsipkan']].map(([v, l]) => `<button data-kst="${v}" class="${f.st === v ? 'on' : ''}" aria-pressed="${f.st === v}"${ketTab(v)}>${l}<small>${nTab(v).toLocaleString('id-ID')}</small></button>`).join('')}</div>
   ${nPar && f.st !== 'ARSIP' ? (() => { const o = nTab('OPEN'), c = nTab('CLOSE'), a = nTab(''); return `<div class="muted ktnote">${nPar.toLocaleString('id-ID')} kontrak sebagian BAST-nya selesai: dihitung di Open dan Closed, sekali di Semua${o + c - nPar === a ? ` (${o.toLocaleString('id-ID')} + ${c.toLocaleString('id-ID')} − ${nPar.toLocaleString('id-ID')} = ${a.toLocaleString('id-ID')})` : ''}. Diarsipkan tidak masuk Semua.</div>`; })() : ''}
   ${f.st === 'CLOSE' ? catatanLaporan() : ''}
   <div class="ktools">
    <div class="search">${ic('search', 's')}<input id="kq" placeholder="Cari nomor, SO/MI, pelanggan" value="${esc(f.q)}" autocomplete="off"></div>
    <button class="btn fbtn" id="kfBtn" aria-expanded="${S.kfOpen}">${ic('filter', 's')}<span>Filter</span>${aktifF.length ? `<span class="bdg">${aktifF.length}</span>` : ''}</button>
    ${can('kontrak.daftar') ? `<button class="btn pri" id="addK">${ic('add', 's')}<span class="t2">Tambah<span class="hpx"> kontrak</span></span></button>` : ''}${can('kontrak.import') ? `<button class="btn ico hpx" data-go2="upload" title="Upload Excel">${ic('up2', 's')}<span class="t2">Upload<span class="hpx"> Excel</span></span></button>` : ''}${can('export') ? `<button class="btn ico hpx" id="kExport" title="Unduh kontrak ke Excel (hasil filter, semua aktif, atau termasuk arsip)">${ic('dl', 's')}<span class="t2">Export</span></button>` : ''}${can('kontrak.import') || can('export') ? `<button class="btn ico only-hp" id="kLain" aria-label="Aksi lain" aria-haspopup="menu">${ic('more')}</button>` : ''}
    <div class="fpanel" id="kfPanel" ${S.kfOpen ? '' : 'hidden'} role="dialog" aria-label="Filter kontrak"><span class="grab"></span>
     <div class="row" style="margin-bottom:12px"><b>Filter</b><span class="sp"></span><button class="btn sm ghost" id="kfClr" ${aktifF.length || f.quick ? '' : 'disabled'}>Reset</button><button class="btn sm" id="kfTutup">Selesai</button></div>
     <div class="fg">
      ${sel('kft', 'Tahap', D.ref.tahap.map(t => [t.Kode, t.Label]), f.tahap)}
      ${sel('kfkend', 'Kendala aktif', D.ref.kendala.map(x => [x.Kode, x.Label + (x.Aktif ? '' : ' (nonaktif)')]), f.kend)}
      ${sel('kfku', 'UPDATE SI', [...new Set(D.ref.tahap.filter(t => t.Aktif).map(t => t.Label).concat(aktifRef(D.ref.kendala).map(x => x.Label), [KD.LABEL_TANPA_BAST]))], f.ku)}
      <label class="fd"><span>PIC</span><select class="inp" id="kfp" aria-label="PIC">${opsi(picList().concat(can('pic.atur') ? [['__none', '(Tanpa PIC)']] : []), f.pic, 'Semua')}</select></label>
      <label class="fd"><span>UIC</span><select class="inp" id="kfuic" aria-label="UIC">${opsi(aktifRef(D.ref.uic).map(x => [x.Kode, x.Label]).concat([['__none', '(UIC kosong)']]), f.uic, 'Semua')}</select></label>
      ${sel('kfc', 'Jenis customer', [['DIRECT', 'DIRECT'], ['INDIRECT', 'INDIRECT'], ['BELUM', 'BELUM TERDEFINISI']], f.cust)}
      ${sel('kfseg', 'Segment', uniq('Segment').map(v => [v, kosongBlank(v)]), f.seg)}
      ${(D.targets || []).length ? `<label class="fd"><span>Sheet unit</span><select class="inp" id="kfsheet" aria-label="Sheet unit" title="Menurut Cek terakhir tiap sheet" ${S.ada ? '' : 'disabled'}>${opsiSheet()}</select></label>` : ''}
     </div></div>
   </div>
   <div class="qk">${QUICK.filter(x => (QUICK_UTAMA.indexOf(x[0]) >= 0 || f.quick === x[0]) && (x[0] !== 'nopic' || can('pic.atur'))).sort((a, c) => (QUICK_UTAMA.indexOf(a[0]) + 1 || 9) - (QUICK_UTAMA.indexOf(c[0]) + 1 || 9)).map(([k, l, fn]) => `<button class="chipf ${f.quick === k ? 'on' : ''}" data-kq="${k}" aria-pressed="${f.quick === k}">${l} <b>${base.filter(fn).length}</b></button>`).join('')}<button class="chipf" id="kqMore" aria-haspopup="menu">Lainnya ${ic('chevD', 's')}</button></div>
   ${adaFilter ? `<div class="af">${aktifF.map(k => `<button class="afc" data-krm="${k}" title="Hapus filter ini">${KF_LABEL[k]}: ${esc(kfNilaiLabel(k, f[k]))} ${ic('x', 's')}</button>`).join('')}<button class="btn sm ghost" id="kreset">Reset filter</button></div>` : ''}
   ${(f.quick === 'nopic' || f.pic === '__none') && can('pic.atur') ? `<div class="note info npic" style="font-size:12.5px">${ic('info', 's')}<span class="tx"><b>${base.filter(b => !b.k.PIC).length.toLocaleString('id-ID')} kontrak belum ber-PIC.</b> Tidak terlihat oleh MASTER tanpa izin Atur PIC dan VIEWER. Centang, lalu <b>Terapkan PIC</b> supaya muncul di PIC-nya.</span>${rows.some(b => !b.k.PIC && !KD.bool(b.k.Arsip)) ? `<button class="btn sm pri" id="kPilihNopic" style="flex:none">Pilih semua tanpa PIC (${rows.filter(b => !b.k.PIC && !KD.bool(b.k.Arsip)).length})</button>` : ''}</div>` : ''}
   <div class="ktk"><div class="tbl-wrap kt-wrap"><table class="t"><thead><tr>${bolehPilih ? `<th style="width:30px"><span class="row" style="gap:2px;flex-wrap:nowrap"><input type="checkbox" class="chk" id="kselAll" aria-label="Pilih semua di halaman ini">${tip('Centang kontrak untuk atur PIC / UIC sekaligus. Bar aksi muncul setelah ada yang dicentang.')}</span></th>` : ''}${thSort('no')}${thSort('tahap')}${thSort('pic')}<th class="ktu">UIC</th>${thSort('hari')}${thSort('nilai', 'num')}${kolSt ? '<th>Status</th>' : ''}${thSort('ubah', 'ktb')}</tr></thead><tbody>
   ${tampil.map(b => { const k = b.k, j = jc(k), pending = D.antre.some(a => a.kid === k.KontrakID);
     return `<tr class="click ${S.drawer === k.KontrakID ? 'sel' : ''} ${D.flash[k.KontrakID] && Date.now() - D.flash[k.KontrakID] < 4000 ? 'flash' : ''}" data-k="${esc(k.KontrakID)}">
     ${bolehPilih ? `<td><input type="checkbox" class="chk rowchk" data-id="${esc(k.KontrakID)}" ${S.sel.has(k.KontrakID) ? 'checked' : ''} aria-label="Pilih ${esc(k.KontrakID)}"></td>` : ''}
     <td class="kt1"><span class="no">${esc(k.NoKontrak)} <button class="iconbtn kcopy" data-kcopy="${esc(k.NoKontrak)}" aria-label="Salin nomor ${esc(k.NoKontrak)}" title="Salin nomor" style="width:24px;height:24px;display:inline-grid;vertical-align:middle">${ic('copy', 's')}</button>${pending ? ' <span class="bspin" title="Sedang disimpan" style="width:10px;height:10px"></span>' : ''}</span><span class="sub" title="${esc(custName(k) + ' · ' + (k.JudulKontrak || ''))}"><b style="color:var(--fg);font-weight:600">${esc(custName(k))}</b>${j === 'INDIRECT' ? ' <span class="pill p-vio" style="font-size:12.5px;padding:0 7px">INDIRECT</span>' : ''} · ${esc(kosongBlank(k.JudulKontrak))}</span>${aliasHit(b)}</td>
     <td>${tahapSel(b)}${kendChip(b, 1)}</td>
     <td><div class="row" style="flex-wrap:nowrap;gap:6px">${avatarPic(k.PIC, 1)}<span>${k.PIC ? esc(k.PIC) : '<span class="bd">Belum ada</span>'}</span></div></td><td class="ktu" style="font-size:12px">${esc(k.UIC) || '<span class="dim">—</span>'}</td>
     <td>${ageChipK(b)}</td><td class="num"${k.NilaiKontrak === '' || k.NilaiKontrak == null ? ' title="Belum diisi"' : ''}>${rp(k.NilaiKontrak)}</td>
     ${kolSt ? `<td><div class="row" style="flex-wrap:nowrap;gap:4px">${statusPill(b)}</div></td>` : ''}${selUbah(k)}</tr>`; }).join('') ||
     `<tr><td colspan="${(bolehPilih ? 8 : 7) + (kolSt ? 1 : 0)}">${kosong}</td></tr>`}
   </tbody></table></div>
   <div class="kcards">${tampil.map(b => { const k = b.k, stp = statusPill(b), tulisSt = !(f.st === 'OPEN' && k.StatusKontrak === 'OPEN' && !KD.bool(k.Arsip)); return `<div class="kc ${S.drawer === k.KontrakID ? 'sel' : ''}" data-kc="${esc(k.KontrakID)}" role="button" tabindex="0"><span class="no" title="${esc(k.NoKontrak)}">${esc(potongTengah(k.NoKontrak, 30))}</span>${ageChipK(b)}<span class="sb"><b style="color:var(--fg);font-weight:500">${esc(custName(k))}</b> · ${esc(kosongBlank(k.JudulKontrak))}</span><div class="ft2">${tahapPill(k.TahapKontrak)}${kendChip(b)}${tulisSt ? stp : ''}<span class="pill p-dim">${k.PIC ? esc(k.PIC) : 'Tanpa PIC'}</span><span class="sp"></span><b class="tnum" style="font-size:12px">${rpShort(Number(k.NilaiKontrak) || 0)}</b></div>${ubahK(k).waktu ? `<div class="kcu">${ubahK(k).buat ? 'Dibuat' : 'Diubah'} ${esc(wkt(ubahK(k).waktu).replace(/^[HK](?=ari ini|emarin)/, c => c.toLowerCase()))}${olehUbah(k).filter(Boolean).map(x => ' · ' + esc(x.replace(/^dibuat /, ''))).join('')}</div>` : ''}</div>`; }).join('') || kosong}</div></div>
   <div class="pf"><span class="tnum" id="kcount">${rows.length ? `${(H.dari + 1).toLocaleString('id-ID')}–${(H.dari + tampil.length).toLocaleString('id-ID')} dari ${rows.length.toLocaleString('id-ID')} kontrak` : '0 kontrak'}${jumlahIsi(rows)}<span class="muted ksorttx"> · urut: ${esc(sortTeks())}</span></span><div class="pager">${pagerHtml(H.np)}</div></div>
   ${bolehPilih && S.sel.size ? `<div class="bulk kbk"><b class="tnum">${S.sel.size + ' kontrak dipilih'}</b><span class="sp"></span>
    ${S.sel.size ? `${selArsip().length ? `<button class="btn pri sm" id="bulkRestore">${ic('sync', 's')}Kembalikan ke aktif (${selArsip().length})</button>` : ''}${!selAktif().length ? '' : `${can('pic.atur') ? bulkPicHtml() : ''}
    ${can('kontrak.update') ? `<select class="inp" id="bulkUic" aria-label="UIC untuk kontrak terpilih">${opsi(aktifRef(D.ref.uic).map(x => x.Kode), '', 'Pilih UIC…')}</select><button class="btn pri sm" id="bulkUicGo">Terapkan UIC</button><button class="btn sm" id="bulkGrup" aria-haspopup="menu">BAKD / Eksepsi ▾</button>` : ''}`}${can('kontrak.arsip') && [...S.sel].some(id => kontrak(id) && !KD.bool(kontrak(id).k.Arsip)) ? '<button class="btn sm danger" id="bulkArsip">Arsipkan…</button>' : ''}<button class="btn sm" id="bulkClr">Batal</button>` : ''}</div>` : ''}
  </div>
  ${diarsipCocok(S.kf.q.trim())}
  <div id="arsipSlot">${arsipSection()}</div>`;
}
function rerenderKontrak() {
  const c = document.getElementById('content'); if (!c || S.page !== 'kontrak') return;
  const a = document.activeElement, isQ = a && a.id === 'kq', pos = isQ ? a.selectionStart : null, sc = window.scrollY;
  c.classList.remove('enter');   // v5.20.1: gambar ulang tidak mengulang animasi masuk halaman (dulu baris bergeser 12 px sesaat)
  c.innerHTML = viewKontrak(); bindKontrak();
  if (isQ) { const n = document.getElementById('kq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }
  window.scrollTo(0, sc);
}
function segarkanTampilan() {
  if (S.page === 'kontrak') rerenderKontrak();
  else if ((S.page === 'beranda' || S.page === 'perhatian') && D.siap) {
    const c = document.getElementById('content'), sc = window.scrollY;
    const sibuk = document.activeElement && /SELECT|INPUT/.test(document.activeElement.tagName) && c && c.contains(document.activeElement);
    if (c && !sibuk) { if (S.page === 'beranda') { const dulu = angkaDash(); c.innerHTML = viewDash(); bindDash(); gulirDash(dulu); const cr = document.querySelector('.top .crumb'); if (cr) cr.textContent = PAGES.beranda.crumb(); } else { const dulu = barisPerhatian(); c.innerHTML = viewPerhatian(); bindPerhatian(); perhatianBeres(dulu); } window.scrollTo(0, sc); }
  }
  if (S.page === 'pengaturan' && S.set.tab === 'customer') segarCustomer();   // v5.19.0
  perbaruiBadge();
  if (S.drawer) renderDrawer(false);
}
let cariT = null;
function bindKontrak() {
  const $c = s => document.querySelector('#content ' + s), $$c = s => document.querySelectorAll('#content ' + s);
  if (!D.siap) { muatData(false).then(rerenderKontrak).catch(gagal); return; }
  const ulang = () => { S.kpg = 1; rerenderKontrak(); };
  if (S.kPilihNopic) { S.kPilihNopic = 0; terfilter().filter(b => !b.k.PIC && !KD.bool(b.k.Arsip)).forEach(b => S.sel.add(b.k.KontrakID)); if (S.sel.size) { rerenderKontrak(); return; } }
  if ($c('#kExport')) $c('#kExport').onclick = bukaExportModal;
  if ($c('#kLain')) $c('#kLain').onclick = e => { e.stopPropagation(); menuAksi($c('#kLain'), [can('kontrak.import') && { i: 'up2', l: 'Upload Excel', fn: () => go('upload') }, can('export') && { i: 'dl', l: 'Export ke Excel', fn: bukaExportModal }].filter(Boolean)); };   // v5.14.0 (5L)
  const q = $c('#kq');
  q.oninput = () => { S.kf.q = q.value; S.kpg = 1; clearTimeout(cariT); cariT = setTimeout(() => { rerenderKontrak(); cariArsip(); }, 160); };
  $$c('[data-kosong]').forEach(b => b.onclick = () => { const a = b.dataset.kosong, f = S.kf;
    if (a === 'arsip') { const el = $c('.arsres'); if (el && el.textContent.trim()) { el.scrollIntoView({ block: 'center', behavior: REDUCED ? 'auto' : 'smooth' }); Gerak.g(el, [{ boxShadow: '0 0 0 3px var(--c2)' }, { boxShadow: '0 0 0 3px transparent' }], { duration: 1200, fill: 'none' }); return; } f.st = 'ARSIP'; }
    else if (a === 'semua') f.st = ''; else if (a === 'q') { f.q = ''; S.arsQ = ''; S.arsHasil = null; } else Object.keys(f).forEach(k => { if (k !== 'q' && k !== 'st') f[k] = ''; });
    ulang(); });
  { const ks = [...$$c('.kksg')], kunci = ks.length ? JSON.stringify(S.kf) : ''; if (ks.length && S.kosongK !== kunci) ks.forEach(e => Gerak.masuk(e)); S.kosongK = kunci; }
  $$c('[data-kst]').forEach(b => b.onclick = () => { S.kf.st = b.dataset.kst; ulang(); });
  $$c('[data-klap]').forEach(b => b.onclick = () => { S.kf.quick = b.dataset.klap; ulang(); });
  $$c('[data-kq]').forEach(b => b.onclick = () => { S.kf.quick = S.kf.quick === b.dataset.kq ? '' : b.dataset.kq; ulang(); });
  if ($c('#kqMore')) $c('#kqMore').onclick = e => { e.stopPropagation(); const base = semuaKontrak().filter(b => lolosStatus(b, S.kf.st));
    menuAksi($c('#kqMore'), QUICK.filter(x => QUICK_UTAMA.indexOf(x[0]) < 0).map(([k, l, fn]) => ({ i: S.kf.quick === k ? 'check' : 'filter', l, s: base.filter(fn).length.toLocaleString('id-ID') + ' kontrak', fn: () => { S.kf.quick = S.kf.quick === k ? '' : k; ulang(); } }))); };
  $$c('[data-ksort]').forEach(b => b.onclick = () => { const k = b.dataset.ksort, cur = S.ksort || { k: 'hari', d: -1 }; S.ksort = cur.k === k ? { k, d: -cur.d } : { k, d: SORT_K[k][1] }; S.kpg = 1; rerenderKontrak(); });
  if ($c('#kPilihNopic')) $c('#kPilihNopic').onclick = () => { terfilter().filter(b => !b.k.PIC && !KD.bool(b.k.Arsip)).forEach(b => S.sel.add(b.k.KontrakID)); rerenderKontrak(); };
  [['kft', 'tahap'], ['kfkend', 'kend'], ['kfku', 'ku'], ['kfp', 'pic'], ['kfuic', 'uic'], ['kfc', 'cust'], ['kfpop', 'pop'], ['kfseg', 'seg'], ['kfsheet', 'sheet']].forEach(([id, key]) => { const el = $c('#' + id); if (el) el.onchange = () => { S.kf[key] = el.value; ulang(); }; });
  $c('#kfBtn').onclick = e => { e.stopPropagation(); document.getElementById('content').classList.remove('enter');   // v5.13.1: animasi masuk halaman menggeser panel yang menempel ke layar (HP)
    S.kfOpen = !S.kfOpen; const p = $c('#kfPanel'); p.hidden = !S.kfOpen; $c('#kfBtn').setAttribute('aria-expanded', S.kfOpen); if (S.kfOpen && (D.targets || []).length) { if (S.adaGagal) { S.adaGagal = false; segarFilterSheet(); } muatSheetRingkas(false, 10000); } };
  $c('#kfTutup').onclick = () => { S.kfOpen = false; $c('#kfPanel').hidden = true; };
  $c('#kfPanel').onclick = e => e.stopPropagation();
  if ($c('#kfClr')) $c('#kfClr').onclick = () => { Object.assign(S.kf, { quick: '', sheet: '', tahap: '', ku: '', pic: '', pop: '', seg: '', cust: '', uic: '', kend: '', bln: '' }); ulang(); };
  $$c('[data-krm]').forEach(b => b.onclick = () => { S.kf[b.dataset.krm] = ''; ulang(); });
  if ($c('#addK')) $c('#addK').onclick = () => openKontrakForm(null);
  if ($c('#kreset')) $c('#kreset').onclick = () => { Object.assign(S.kf, { q: '', quick: '', sheet: '', tahap: '', ku: '', pic: '', pop: '', seg: '', cust: '', uic: '', kend: '', bln: '' }); S.arsQ = ''; ulang(); };
  $$c('[data-kpg]').forEach(b => b.onclick = () => { S.kpg = Number(b.dataset.kpg); rerenderKontrak(); const c = document.getElementById('content'); if (c) c.scrollIntoView({ block: 'start', behavior: REDUCED ? 'auto' : 'smooth' }); });
  if ($c('#kjump')) $c('#kjump').onchange = e => { S.kpg = Math.round(Number(e.target.value)) || 1; rerenderKontrak(); };
  const daftarId = () => terfilter().map(b => b.k.KontrakID);
  $$c('tr[data-k]').forEach(tr => tr.onclick = e => { if (e.target.closest('input')) return; openDrawer(tr.dataset.k, daftarId()); });
  $$c('[data-kc]').forEach(el => { el.onclick = () => openDrawer(el.dataset.kc, daftarId()); el.onkeydown = e => { if (e.key === 'Enter') el.click(); }; });
  $$c('.rowchk').forEach(c => c.onchange = () => { c.checked ? S.sel.add(c.dataset.id) : S.sel.delete(c.dataset.id); rerenderKontrak(); });
  if ($c('#kselAll')) $c('#kselAll').onchange = e => { halamanKontrak(terfilter()).tampil.forEach(b => e.target.checked ? S.sel.add(b.k.KontrakID) : S.sel.delete(b.k.KontrakID)); rerenderKontrak(); };
  if ($c('#bulkClr')) $c('#bulkClr').onclick = () => { S.sel.clear(); rerenderKontrak(); };
  $$c('[data-bmode]').forEach(b => b.onclick = () => { S.bulkMode = b.dataset.bmode; rerenderKontrak(); });
  $$c('[data-brata]').forEach(b => b.onclick = () => { const x = S.bulkTanpa || (S.bulkTanpa = new Set()), p = b.dataset.brata; x.has(p) ? x.delete(p) : x.add(p); rerenderKontrak(); const e = [...document.querySelectorAll('#content [data-brata]')].find(y => y.dataset.brata === p); if (e) e.focus({ preventScroll: true }); });
  $$c('[data-bsemua]').forEach(b => b.onclick = () => { S.bulkTanpa = new Set(b.dataset.bsemua === '1' ? [] : picList()); rerenderKontrak(); });
  if ($c('#bulkGo')) $c('#bulkGo').onclick = () => {
    let peta;
    if (S.bulkMode === 'rata') { peta = bagiRata(selAktif()); if (!peta) { toast('Pilih minimal satu PIC.', true); return; } }
    else { const v = $c('#bulkPic').value; if (!v) { toast('Pilih PIC dulu.', true); return; } const pic = v === '__none' ? '' : v; peta = {}; selAktif().forEach(id => { peta[id] = pic; }); }
    terapkanPicMassal(peta);
  };
  if ($c('#bulkUicGo')) $c('#bulkUicGo').onclick = () => {
    const uic = $c('#bulkUic').value; if (!uic) { toast('Pilih UIC dulu.', true); return; }
    const ids = selAktif().filter(id => kontrak(id).k.UIC !== uic);
    const ok = ids.filter(id => jalankanOp('kontrak.ubah', id, { f: { UIC: uic } })).length;
    S.sel.clear(); rerenderKontrak(); toast(`${ok} kontrak diatur ke UIC ${uic}${ids.length - ok ? ` · ${ids.length - ok} gagal` : ''}.`);
  };
  if ($c('#bulkGrup')) $c('#bulkGrup').onclick = e => { e.stopPropagation(); grupMenu($c('#bulkGrup'), selAktif(), () => { S.sel.clear(); rerenderKontrak(); }); };   // v5.10.0
  if ($c('#bulkRestore')) $c('#bulkRestore').onclick = () => restoreModal(selArsip(), () => { S.sel.clear(); rerenderKontrak(); });
  if ($c('#bulkArsip')) $c('#bulkArsip').onclick = () => arsipModal([...S.sel].filter(id => kontrak(id) && !KD.bool(kontrak(id).k.Arsip)), () => { S.sel.clear(); rerenderKontrak(); });
  document.querySelectorAll('#content [data-kcopy]').forEach(b => b.onclick = e => { e.stopPropagation(); copyText(b.dataset.kcopy, 'Nomor disalin: ' + b.dataset.kcopy); });
  bindArsip();
}

/* ---------- v5.4.0 (7C): atur PIC sekaligus · Satu PIC / Bagi rata menurut beban OPEN sekarang ---------- */
function bebanPic() { const m = {}; picList().forEach(p => { m[p] = 0; }); semuaKontrak().forEach(b => { const k = b.k; if (k.PIC && m[k.PIC] !== undefined && !KD.bool(k.Arsip) && k.StatusKontrak !== 'CLOSE') m[k.PIC]++; }); return m; }
/** PIC dengan kontrak OPEN paling sedikit dapat lebih dulu (rakus, satu per satu). null bila tidak ada PIC dipilih. */
function bagiRata(ids) {
  const tanpa = S.bulkTanpa || new Set(), ps = picList().filter(p => !tanpa.has(p)); if (!ps.length) return null;
  const beban = bebanPic(), peta = {};
  ids.forEach(id => { const b = kontrak(id); if (b && b.k.PIC && beban[b.k.PIC] !== undefined && b.k.StatusKontrak !== 'CLOSE') beban[b.k.PIC]--; });   // kontrak terpilih dihitung ulang
  ids.forEach(id => { const p = ps.slice().sort((a, c) => beban[a] - beban[c] || ps.indexOf(a) - ps.indexOf(c))[0]; peta[id] = p; beban[p]++; });
  return peta;
}
function bulkPicHtml() {
  const rata = S.bulkMode === 'rata', tanpa = S.bulkTanpa || new Set(), beban = bebanPic();
  let isi;
  if (rata) {
    // v5.18.1: yang ikut dibagi terlihat sebagai kotak centang; angka = kontrak OPEN sekarang → sesudah dibagi (dulu hanya chip tanpa petunjuk + kalimat "Hasil: …")
    const ids = selAktif(), peta = bagiRata(ids) || {}, nanti = { ...beban }, ps = picList(), ikut = ps.filter(p => !tanpa.has(p)).length;
    ids.forEach(id => { const k = kontrak(id).k, p = peta[id]; if (!p || k.StatusKontrak === 'CLOSE') return; if (nanti[k.PIC] !== undefined) nanti[k.PIC]--; nanti[p]++; });
    isi = `<div class="bbagi" role="group" aria-label="Dibagi rata ke siapa saja"><div class="bbk"><b>Dibagi ke ${ikut === ps.length ? 'semua PIC (' + ikut + ')' : ikut + ' dari ' + ps.length + ' PIC'}</b><span>Klik nama untuk ikut atau tidak ikut.</span><button type="button" class="bbl" data-bsemua="1" ${ikut === ps.length ? 'disabled' : ''}>Pilih semua</button><button type="button" class="bbl" data-bsemua="0" ${ikut ? '' : 'disabled'}>Kosongkan</button></div>
     <div class="brata">${ps.map(p => { const on = !tanpa.has(p), ubah = ikut && nanti[p] !== beban[p]; return `<button type="button" class="bpic ${on ? 'on' : ''}" data-brata="${esc(p)}" role="checkbox" aria-checked="${on}" aria-label="${esc(p)}, sekarang ${beban[p]} kontrak Open${ubah ? ', sesudah dibagi ' + nanti[p] : ''}"><i>${on ? ic('check', 's') : ''}</i>${esc(p)} <span class="tnum">${beban[p]}${ubah ? ` → <b>${nanti[p]}</b>` : ''}</span></button>`; }).join('')}</div>
     <div class="bbn">${ikut ? 'Angka = kontrak Open sekarang → sesudah dibagi. Yang paling sedikit dapat lebih dulu.' : 'Belum ada yang dipilih. Klik minimal satu nama.'}</div></div>`;
  } else isi = `<select class="inp" id="bulkPic" aria-label="PIC untuk kontrak terpilih">${opsi(picList().concat([['__none', '(Tanpa PIC)']]), '', 'Pilih PIC…')}</select>`;
  return `<span class="seg bmode" role="group" aria-label="Cara atur PIC"><button type="button" data-bmode="satu" class="${rata ? '' : 'on'}">Satu PIC</button><button type="button" data-bmode="rata" class="${rata ? 'on' : ''}" title="PIC dengan kontrak Open paling sedikit dapat lebih dulu">Bagi rata</button></span>${isi}<button class="btn pri sm" id="bulkGo">Terapkan PIC</button>`;
}
/** peta { KontrakID: PIC baru }. Satu toast + Batalkan (8 detik) mengembalikan PIC lama semua kontrak. */
function terapkanPicMassal(peta) {
  const lama = {}, ids = Object.keys(peta).filter(id => kontrak(id) && (kontrak(id).k.PIC || '') !== peta[id]);
  ids.forEach(id => { lama[id] = kontrak(id).k.PIC || ''; });
  const ok = ids.filter(id => jalankanOp('kontrak.pic', id, { PIC: peta[id], massal: true }));
  S.sel.clear(); if (S.page === 'kontrak') rerenderKontrak(); if (typeof perbaruiBadge === 'function') perbaruiBadge();
  const pics = [...new Set(ok.map(id => peta[id]))], gagalN = ids.length - ok.length;
  const pesan = !ids.length ? 'Tidak ada perubahan.' : `${ok.length} kontrak diatur ke ${pics.length === 1 ? (pics[0] ? 'PIC ' + pics[0] : 'tanpa PIC') : pics.length + ' PIC (bagi rata)'}${gagalN ? ` · ${gagalN} gagal` : ''}.`;
  if (!ok.length) { toast(pesan, !!ids.length); return; }
  toastUndo(pesan, () => { const n = ok.filter(id => jalankanOp('kontrak.pic', id, { PIC: lama[id], massal: true })).length; if (S.page === 'kontrak') rerenderKontrak(); if (typeof perbaruiBadge === 'function') perbaruiBadge(); toast(`Dibatalkan. PIC ${n} kontrak dikembalikan.`); });
}

/* ---------- kontrak lama di arsip (cari lewat Indeks di server) ---------- */
function diarsipCocok(q) {
  if (q.length < 3 || S.kf.st === 'ARSIP') return '';
  const xs = semuaKontrak().filter(b => KD.bool(b.k.Arsip) && cocokCari(b, q));
  if (!xs.length) return '';
  return `<div class="card arsres"><h2>${ic('log', 's')} Kontrak diarsipkan <small>${xs.length} cocok · diarsipkan manual (mis. dobel/batal/diganti), tidak ikut daftar${can('kontrak.update') ? ' · bisa dikembalikan dari panel detail' : ''}</small></h2>
   <div class="tbl-wrap"><table class="t"><thead><tr><th>Kontrak</th><th>Status</th><th>Alasan arsip</th><th>PIC</th></tr></thead><tbody>
   ${xs.slice(0, 30).map(b => `<tr class="click" data-k="${esc(b.k.KontrakID)}"><td><span class="no">${esc(b.k.NoKontrak)}</span><span class="sub"><b style="color:var(--fg);font-weight:600">${esc(custName(b.k))}</b> · ${esc(b.k.JudulKontrak)}</span>${aliasHit(b)}</td><td>${statusPill(b)}</td><td class="muted">${esc(b.k.AlasanArsip || '—')}</td><td>${esc(b.k.PIC || '—')}</td></tr>`).join('')}</tbody></table></div></div>`;
}
function arsipSection() {
  const q = S.kf.q.trim();
  if (q.length < 3 || S.kf.st === 'ARSIP') return '';
  if (S.arsMemuat || S.arsQ !== q) return `<div class="card arsres"><div class="row"><span class="bspin" style="color:var(--accent)"></span><b>Mencari juga di kontrak lama…</b><span class="muted" style="font-size:12.5px">indeks semua kontrak · ±1–3 dtk</span></div></div>`;
  const h = S.arsHasil || [];
  return `<div class="card arsres"><h2>${ic('log', 's')} Kontrak lama <small>${h.length} cocok · Closed lebih dari ${esc(D.cfg.ARSIP_SETELAH_HARI || '90')} hari, disimpan di arsip per tahun · tetap bisa dibuka &amp; dibuka kembali</small></h2>
   ${h.length ? `<div class="tbl-wrap"><table class="t"><thead><tr><th>Kontrak</th><th>Status</th><th>Arsip</th><th>Close</th><th>PIC</th></tr></thead><tbody>
   ${h.map(r => `<tr class="click" data-lama="${esc(r.KontrakID)}"><td><span class="no">${esc(r.NoKontrak)}</span><span class="sub"><b style="color:var(--fg);font-weight:600">${esc(r.EndCustomer || r.NamaPelanggan || '')}</b> · ${esc(r.JudulKontrak)}</span>
     ${r.aliasCocok ? `<span class="ahit">${ic('sync', 's')}<span>Ditemukan lewat <b>nomor lama</b> <span class="mono">${tandai(r.aliasCocok.NoAsli, q)}</span> · ${SUMBER_ALIAS[r.aliasCocok.Sumber] || r.aliasCocok.Sumber} ${esc(wkt(r.aliasCocok.CreatedAt))} oleh ${esc(namaUser(r.aliasCocok.CreatedBy))}</span></span>` : ''}</td>
     <td><span class="pill p-dim">${esc(r.StatusKontrak || 'CLOSE')}</span></td><td class="tnum">${esc(String(r.Lokasi).replace('ARSIP_', ''))}</td><td class="tnum muted">${esc(tglId(r.TglClose))}</td><td>${esc(r.PIC)}</td></tr>`).join('')}</tbody></table></div>`
   : '<div class="muted">Tidak ada kontrak lama yang cocok.</div>'}</div>${antrianCariHtml(q)}`;
}
let arsT = null;
function cariArsip() {
  const q = S.kf.q.trim();
  clearTimeout(arsT);
  if (q.length < 3) { S.arsQ = ''; S.arsHasil = null; return; }
  if (q === S.arsQ) return;
  S.arsMemuat = true; const slot = document.getElementById('arsipSlot'); if (slot) slot.innerHTML = arsipSection();
  arsT = setTimeout(async () => {
    try { const r = await call('arsip.cari', { q }); if (S.kf.q.trim() === q) { S.arsQ = q; S.arsHasil = r.hasil; S.arsAntrian = r.antrian || []; } }
    catch (e) { S.arsQ = q; S.arsHasil = []; S.arsAntrian = []; }
    S.arsMemuat = false;
    const s2 = document.getElementById('arsipSlot'); if (s2) { s2.innerHTML = arsipSection(); bindArsip(); }
  }, 500);
}
function bindArsip() {
  document.querySelectorAll('#content [data-lama]').forEach(tr => tr.onclick = () => bukaLama(tr.dataset.lama));
  document.querySelectorAll('#content [data-arsantr]').forEach(b => b.onclick = e => { e.stopPropagation(); const a = (S.arsAntrian || []).find(x => x.AntrianID === b.dataset.arsantr); if (a) bukaAntrianModal(a, () => { S.arsAntrian = S.arsAntrian.filter(x => x !== a); const s2 = document.getElementById('arsipSlot'); if (s2) { s2.innerHTML = arsipSection(); bindArsip(); } }); });
}
/** v4.7.0: nomor di Antrian yang diabaikan / bukan FF ikut tampil saat mencari. */
function antrianCariHtml(q) {
  const xs = S.arsAntrian || []; if (!xs.length) return '';
  return `<div class="card arsres"><h2>${ic('inbox', 's')} Di Antrean · diabaikan / bukan FF <small>${xs.length} cocok · belum jadi kontrak SKM · bisa dikembalikan ke Antrean bila UIC di sheet kembali ke FF</small></h2>
   <div class="tbl-wrap"><table class="t"><thead><tr><th>Nomor di sheet</th><th>Status</th><th>Alasan</th><th>Sumber</th><th></th></tr></thead><tbody>
   ${xs.map(a => `<tr><td><span class="no">${tandai(a.NoKontrak, q)}</span>${copyNo(a.NoKontrak)}${a.Cust ? `<span class="sub">${esc(a.Cust)}</span>` : ''}</td><td><span class="pill p-dim">${a.Status === 'BUKAN_FF' ? 'BUKAN FF' : 'DIABAIKAN'}</span></td>
     <td class="muted" style="font-size:12.5px">${esc(a.Catatan || '—')}<br><span style="font-size:12.5px">${esc(namaUser(a.DiprosesOleh))} · ${esc(wkt(a.DiprosesPada))}</span></td><td class="muted" style="font-size:12.5px">${esc(a.NamaTarget)} · tab ${esc(a.Tab)} baris ${esc(a.Baris)}${a.Uic ? ' · UIC ' + esc(a.Uic) : ''}</td>
     <td>${can('kontrak.daftar') ? `<button class="btn sm" data-arsantr="${esc(a.AntrianID)}">Kembalikan ke Antrean</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>`;
}
async function bukaLama(kid) {
  S.drawer = kid; S.dlist = [kid]; S.dtab = 'proses'; S.lama = { kid, memuat: true };
  renderDrawer(true);
  try {
    const r = await call('arsip.buka', { kid });
    if (r.lokasi === 'AKTIF') { S.lama = null; await tarik(true); if (kontrak(kid)) renderDrawer(false); else closeDrawer(true); return; }
    S.lama = { kid, lokasi: r.lokasi, bundle: r.bundle, riwayat: r.riwayat };
    S.riw[kid] = { riwayat: r.riwayat, log: null };
  } catch (e) { S.lama = null; closeDrawer(true); gagal(e); return; }
  if (S.drawer === kid) renderDrawer(false);
}

/* ---------- v5.14.0 · gerak & tanda di detail kontrak ----------
   Panel sering digambar ulang (mis. saat server selesai menyimpan). Karena itu keadaan disimpan di GD dan gerakan disambung, bukan diulang. */
const GD = { tahap: null, cap: null, simpan: {} };
/** 4G: server sudah menjawab untuk operasi opId → tandanya jadi "Tersimpan", atau hilang bila ditolak. */
function tandaTersimpan(opId, ok) { Object.keys(GD.simpan).forEach(x => { const s = GD.simpan[x]; if (s.op !== opId) return; if (ok) GD.simpan[x] = { jam: Gerak.jam(new Date()), t0: performance.now() }; else delete GD.simpan[x]; }); }
const tandaIsi = s => s.jam ? `<span class="gsv ok">${Gerak.CEN}Tersimpan ${s.jam}</span>` : '<span class="gsv">Menyimpan <span class="gtt" aria-hidden="true"><i></i><i></i><i></i></span></span>';
/** Tanda di dekat kotaknya (PIC, UIC, Kendala). Kosong selama belum pernah diubah. */
const tandaSv = (kid, f) => { const s = GD.simpan[kid + '|' + f]; return `<small class="gsvw" data-gsv="${f}" aria-live="polite">${s ? tandaIsi(s) : ''}</small>`; };
/** 4B: kontrak baru saja CLOSE. Banyak kontrak sekaligus = cukup sekali. */
function rayakanClose(b, bid) {
  if (GD.cap && performance.now() - GD.cap.t0 < 3000) return;
  const h = KD.hariSejak(String(b.k.CreatedAt || '').slice(0, 10), D.hariIni || hariIniStr());
  GD.cap = { kid: b.k.KontrakID, bid: bid || '', hari: h > 0 ? h : 0, t0: performance.now(), kertas: false };
  if (S.drawer !== b.k.KontrakID) setTimeout(() => {       // detailnya tidak terbuka → cap melayang sebentar di tengah layar
    const e = document.createElement('div'); e.className = 'gcapw'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = `<span class="gcap">Closed</span><b>${esc(b.k.NoKontrak)}</b>${teksSelesai(GD.cap)}`; document.body.appendChild(e);
    capJatuh(e.firstElementChild, GD.cap); setTimeout(() => { Gerak.g(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'both' }).finished.then(() => e.remove(), () => e.remove()); }, 2300);
  }, 60);
}
const teksSelesai = c => c.hari ? `<span class="ghs">Selesai dalam ${c.hari.toLocaleString('id-ID')} hari sejak dicatat di SKM</span>` : '';
function capJatuh(cap, c) {
  Gerak.g(cap, [{ opacity: 0, transform: 'rotate(-9deg) scale(1.55)' }, { opacity: 1, transform: 'rotate(-9deg) scale(.95)', offset: .6 }, { opacity: 1, transform: 'rotate(-9deg) scale(1)' }], { duration: 220, delay: 120, sejak: c.t0 });
  if (!c.kertas) { c.kertas = true; setTimeout(() => { const x = cap.isConnected ? cap : document.querySelector('.gcap'); if (!x) return; const r = x.getBoundingClientRect(); if (r.width) Gerak.kertas(r.left + r.width / 2, r.top + 6); }, 240); }
}
/** Dipanggil setiap panel detail selesai digambar. */
function gerakDetail(root, kid) {
  const now = performance.now(), T4 = GD.tahap, C = GD.cap;
  if (T4 && T4.kid === kid && now - T4.t0 < 1400) {         // 4A: centang tergambar → garis terisi → lingkaran berikutnya membesar → hari kembali ke 0
    const bt = t => [...root.querySelectorAll(`.ost[data-b="${T4.bid}"]`)].find(x => x.dataset.t === t), a = bt(T4.dari), b = bt(T4.ke), kartu = (b || a) && (b || a).closest('.bast'), W = { sejak: T4.t0 };
    if (a && a.classList.contains('done')) {
      const d = a.querySelector('.d'); d.innerHTML = Gerak.CEN;
      Gerak.g(d, [{ transform: 'scale(.78)' }, { transform: 'scale(1.18)', offset: .5 }, { transform: 'scale(1)' }], Object.assign({ duration: 380 }, W)); Gerak.centang(d, Object.assign({ duration: 260, delay: 90 }, W));
    }
    if (b) Gerak.g(b.querySelector('.d'), [{ transform: 'scale(.9)' }, { transform: 'scale(1.2)', offset: .5 }, { transform: 'scale(1)' }], Object.assign({ duration: 340, delay: 460, fill: 'none' }, W));
    if (kartu) {
      const ob = kartu.querySelector('.ostbar i'); if (ob && T4.lebar) Gerak.g(ob, [{ width: T4.lebar }, { width: ob.style.width }], Object.assign({ duration: 500, delay: 120 }, W));
      kartu.querySelectorAll('.age').forEach(e => { const m = /^(\d+) hari$/.exec(e.textContent.trim()); if (!m || T4.hari === null || T4.hari === undefined) return; e.innerHTML = `<span>${m[1]}</span> hari`; Gerak.gulir(e.firstElementChild, T4.hari, m[1], { tunda: 420, lama: 360, sejak: T4.t0 }); });
    }
  }
  if (C && C.kid === kid && now - C.t0 < 6000) {             // 4B
    const ks = [...root.querySelectorAll('.bast')], kt = ks.find(x => C.bid && x.querySelector(`[data-b="${C.bid}"]`)) || ks[ks.length - 1];
    if (kt) {
      kt.insertAdjacentHTML('beforeend', `<div class="gcapb" aria-hidden="true">${teksSelesai(C)}<span class="gcap">Closed</span></div>`); const w = kt.lastElementChild;
      Gerak.g(kt, [{ transform: 'none' }, { transform: 'translateY(4px) rotate(.25deg)' }, { transform: 'translateY(-1px)' }, { transform: 'none' }], { duration: 210, delay: 240, easing: 'ease-out', sejak: C.t0 });
      capJatuh(w.querySelector('.gcap'), C); Gerak.g(w.querySelector('.ghs'), [{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 380, sejak: C.t0 });
      setTimeout(() => { if (w.isConnected) Gerak.g(w, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'both' }).finished.then(() => w.remove(), () => w.remove()); }, 6000 - (now - C.t0));
    }
  }
  [['PIC', '#dpic'], ['Kendala', '#dkend'], ['UIC', '#duic'], ['UpdateDetil', '#dupd']].forEach(([f, sel]) => {      // 4G
    const s = GD.simpan[kid + '|' + f]; if (!s || !s.t0 || now - s.t0 > 900) return;
    const el = root.querySelector(sel), td = f === 'UpdateDetil' ? root.querySelector('#dupdSt') : root.querySelector(`[data-gsv="${f}"]`);
    Gerak.centang(td, { duration: 280, sejak: s.t0 });
    Gerak.g(el, [{ borderColor: 'var(--ok)', boxShadow: '0 0 0 0 color-mix(in srgb,var(--ok) 55%,transparent)' }, { borderColor: 'var(--ok)', boxShadow: '0 0 0 7px transparent' }], { duration: 700, fill: 'none', sejak: s.t0 });
  });
}

/* ---------- panel detail ---------- */
function bundleDrawer() { if (S.lama && S.lama.kid === S.drawer) return S.lama.bundle || null; return kontrak(S.drawer); }
function openDrawer(kid, list) { kid = idAsli(kid); S.lama = null; S.drawer = kid; S.dlist = list && list.indexOf(kid) >= 0 ? list : [kid]; S.dtab = 'detail'; renderDrawer(true); markSel(); }
function closeDrawer(instant) {
  const root = document.getElementById('sheet-root'); if (!S.drawer) return;
  S.drawer = null; S.lama = null; markSel();
  if (instant || REDUCED || !root.firstElementChild) { root.innerHTML = ''; return; }
  root.firstElementChild.classList.add('closing'); setTimeout(() => { if (!S.drawer) root.innerHTML = ''; }, 300);
}
function markSel() { document.querySelectorAll('tr[data-k]').forEach(tr => tr.classList.toggle('sel', tr.dataset.k === S.drawer)); document.querySelectorAll('[data-kc]').forEach(el => el.classList.toggle('sel', el.dataset.kc === S.drawer)); }
function stepDrawer(d) { const i = S.dlist.indexOf(S.drawer), j = i + d; if (i < 0 || j < 0 || j >= S.dlist.length) return; S.drawer = S.dlist[j]; S.lama = null; renderDrawer(false, true); markSel(); }
function renderDrawer(opening, swap) {
  const root = document.getElementById('sheet-root');
  if (!S.drawer) return;
  // sedang mengetik Update detil: setelah digambar ulang, kursor & posisi ketik dikembalikan (isian disimpan di S.updDraft)
  const ae = document.activeElement, ketik = !opening && !swap && ae && ae.id === 'dupd' && root.contains(ae) ? { a: ae.selectionStart, z: ae.selectionEnd, top: ae.scrollTop } : null;
  if (ketik) S.abaikanBlur = true;
  const lamaMemuat = S.lama && S.lama.memuat, b = bundleDrawer();
  if (!b && !lamaMemuat) { closeDrawer(true); return; }
  const scEl = r => r.querySelector(layarHP() ? '.drawer' : '.dbody'), prevScroll = scEl(root) ? scEl(root).scrollTop : 0, idx = S.dlist.indexOf(S.drawer);
  if (lamaMemuat) {
    root.innerHTML = `<div class="dwrap"><div class="dscrim" id="dscrim"></div><aside class="drawer" role="dialog" aria-modal="true" aria-label="Detail kontrak"><div class="dhead"><div class="dtop"><button class="iconbtn" id="dclose" aria-label="Tutup">${ic('x')}</button></div></div>
     <div class="dbody"><div class="lamaload"><span class="bspin"></span><div><b>Mengambil dari arsip…</b><div class="muted">Cari di indeks · buka file arsip tahunnya · ±3–4 dtk</div></div></div></div></aside></div>`;
    root.querySelector('#dclose').onclick = root.querySelector('#dscrim').onclick = () => closeDrawer(true);
    return;
  }
  const k = b.k, lama = !!(S.lama && S.lama.bundle), ro = lama || !can('kontrak.update') || KD.bool(k.Arsip), pending = D.antre.some(a => a.kid === k.KontrakID);
  root.innerHTML = `<div class="dwrap"><div class="dscrim" id="dscrim" style="${opening ? '' : 'animation:none'}"></div>
   <aside class="drawer" role="dialog" aria-modal="true" aria-label="Detail kontrak" style="${opening ? '' : 'animation:none'}">
    <div class="dhead">
     <div class="dtop"><button class="iconbtn" id="dclose" aria-label="Tutup">${ic('x')}</button><span class="dmini" aria-hidden="true">${esc(k.NoKontrak || k.KontrakID)}</span>${S.dlist.length > 1 ? `<span class="muted tnum dnum" style="font-size:12.5px">${idx + 1} / ${S.dlist.length}</span>
      <button class="iconbtn" id="dprev" ${idx <= 0 ? 'disabled' : ''} aria-label="Sebelumnya" title="Sebelumnya (K)">${ic('chevL')}</button><button class="iconbtn" id="dnext" ${idx >= S.dlist.length - 1 ? 'disabled' : ''} aria-label="Berikutnya" title="Berikutnya (J)">${ic('chevL')}</button>
      <span class="dim dkeys" style="font-size:12.5px"><kbd>J</kbd> <kbd>K</kbd> pindah · <kbd>Esc</kbd> tutup</span>` : ''}<span class="sp dsp"></span>
      ${pending ? '<span class="pill p-dim"><span class="bspin" style="width:10px;height:10px"></span>Menyimpan…</span>' : ''}
      ${!lama && KD.bool(k.Arsip) && can('kontrak.update') ? `<button class="btn sm ${KD.arsipBukaPic(k) ? 'pri' : ''}" id="dunarsip">${KD.arsipBukaPic(k) ? 'Buka lagi' : 'Kembalikan dari arsip'}</button>` : ''}
      <button class="iconbtn dmore" id="dmore" aria-label="Aksi lain" title="Aksi lain" aria-haspopup="menu">${ic('more')}</button></div>
     <div class="dhero">
     <div class="dtitle"><div style="flex:1 1 360px;min-width:0">
       <div class="no">${esc(k.NoKontrak)} <button class="iconbtn" style="width:28px;height:28px" id="dcopy" aria-label="Salin nomor">${ic('copy', 's')}</button> <span class="dim" style="font-size:11.5px;font-weight:400" title="ID internal SKM (tetap walau nomor kontrak berubah)">ID ${esc(k.KontrakID)}</span></div>
       <h2>${esc(custName(k))}</h2><div class="muted">${esc(k.JudulKontrak)}${jc(k) === 'INDIRECT' ? ` · customer: ${esc(k.NamaPelanggan)}` : ''}</div>
       <div class="row" style="margin-top:10px">${statusPill(b)} ${tahapPill(k.TahapKontrak)} ${custPill(k)} ${chipTerkait(b)}${k.UIC ? `<span class="pill p-dim">UIC ${esc(k.UIC)}</span>` : ''}</div></div>
${KD.bool(k.Arsip) ? `<div class="of" style="min-width:210px;margin-top:8px"><span>PIC ${tip('Kontrak diarsipkan: kembalikan ke aktif dulu untuk mengubah.', 1)}</span><div style="font-weight:600;padding:12px 12px 4px">${esc(k.PIC || 'Belum ada PIC')}</div></div>` : `<label class="of" style="min-width:210px;margin-top:8px"><span>PIC ${tip(infoPic(k), 1)}</span><select class="inp" id="dpic" ${!lama && can('pic.atur') && !KD.bool(k.Arsip) && !ikutGrup(k) ? '' : 'disabled'} ${ikutGrup(k) ? `title="PIC ikut ${esc(namaGrup(k))}"` : ''}>${opsi(picList().concat(k.PIC && picList().indexOf(k.PIC) < 0 ? [k.PIC] : []), k.PIC, '— Tanpa PIC —')}</select>${tandaSv(k.KontrakID, 'PIC')}</label>`}
      </div>
      ${k.InfoSumber ? `<button type="button" class="dsrc" id="dsrc" title="${esc(k.InfoSumber)}">${ic('sync', 's')}<span><b>Dari sheet unit:</b> ${esc(k.InfoSumber)}</span>${ic('chevR', 's')}</button>` : ''}
     ${aliasBanner(b)}${lamaBanner(b)}${gantiBanner(b)}${KD.bool(k.Arsip) && !KD.t(k.PenggantiID) ? `<div class="note warn" style="margin-top:12px">${ic('warn', 's')}<span class="tx"><b>Diarsipkan · ${esc(KD.LABEL_ARSIP[KD.jenisArsip(k)] === 'Kendala' ? 'karena kendala' : KD.LABEL_ARSIP[KD.jenisArsip(k)])}</b>: ${esc(k.AlasanArsip)}. ${KD.jenisArsip(k) === 'PINDAH' ? 'Ke sheet unit hanya ditulis sekali: UIC ' + esc(k.UIC) + ' dan UPDATE SI dikosongkan. Bila kontrak kembali ke FF, klik <b>Buka lagi</b>.' : (KD.arsipTulis(k) ? 'Nilai akhirnya ditulis sekali ke sheet unit, lalu dilewati.' : 'Tidak dikirim ke sheet unit.') + ' ' + (KD.jenisArsip(k) === 'KENDALA' ? 'Bila ternyata tetap butuh BAST, klik <b>Buka lagi</b>.' : 'Tidak tampil di daftar dan tidak bisa diubah sampai dikembalikan.')}</span></div>` : ''}
     </div>
     <div class="dtabs" role="tablist">${[['detail', 'Detail']].concat(KD.t(k.Grup) ? [['anggota', 'Kontrak <span class="pill p-dim" style="font-size:12.5px;padding:0 7px">' + anggotaDari(k.KontrakID).length + '</span>']] : [], [['sheet', 'Sheet unit'], ['riwayat', 'Riwayat']]).map(([v, l]) => { const nn = v === 'sheet' && S.notif ? S.notif.list.filter(n => n.KontrakID === k.KontrakID && ['DIUBAH_LUAR', 'PINDAH_UIC', 'KEMBALI_FF', 'DATA_BERUBAH'].indexOf(n.Jenis) >= 0).length : 0;
       return `<button role="tab" data-dtab="${v}" class="${S.dtab === v ? 'on' : ''}">${l}${nn ? ` <span class="pill p-warn" style="font-size:12.5px;padding:0 7px">${nn}</span>` : ''}</button>`; }).join('')}</div>
    </div>
    <div class="dbody ${swap ? 'swap' : ''}" id="dbody">${S.dtab === 'riwayat' ? dRiwayat(b) : S.dtab === 'sheet' ? dSheet(b) : S.dtab === 'anggota' && KD.t(k.Grup) ? dAnggota(b, ro) : dDetail(b, ro)}</div>
   </aside></div>`;
  { const sc = scEl(root), tabs = root.querySelector('.dtabs'); if (sc) sc.scrollTop = !swap ? prevScroll : layarHP() && tabs && S.dtabPindah ? Math.min(prevScroll, tabs.offsetTop - 48) : 0; S.dtabPindah = false; }
  requestAnimationFrame(() => requestAnimationFrame(() => root.querySelectorAll('.prog').forEach(el => { el.style.width = el.dataset.w; S.prog[el.dataset.key] = el.dataset.w; })));
  bindDrawer(b, ro, lama); if (!lama) gerakDetail(root, k.KontrakID);
  if (ketik) { const n = root.querySelector('#dupd'); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(ketik.a, ketik.z); } catch (e) { /* abaikan */ } n.scrollTop = ketik.top; } setTimeout(() => { S.abaikanBlur = false; }, 0); }
  if (S.dtab === 'riwayat') muatRiwayat(k.KontrakID, lama ? S.lama.lokasi : 'AKTIF');
  if (S.dtab === 'sheet') { bindSheetTab(b); muatSheetKontrak(k.KontrakID); }
}
function aliasBanner(b) {
  const a = aliasCocok(b, S.kf.q.trim()); if (!a) return '';
  return `<div class="note info" style="margin-top:12px">${ic('sync', 's')}<span class="tx">Anda mencari <span class="mono"><b>${esc(a.NoAsli)}</b></span>. Itu <b>nomor lama</b> kontrak ini, sudah ${a.Sumber === 'KOREKSI' ? 'dikoreksi' : 'dicatat'} menjadi <span class="mono"><b>${esc(b.k.NoKontrak)}</b></span>
   (${SUMBER_ALIAS[a.Sumber] || a.Sumber}, ${esc(wkt(a.CreatedAt))} oleh ${esc(namaUser(a.CreatedBy))})${a.Catatan ? '. Alasan: ' + esc(a.Catatan) : ''}. Sheet unit yang masih memakai nomor lama tetap dikenali sebagai kontrak ini.</span></div>`;
}
function lamaBanner(b) {
  if (!(S.lama && S.lama.bundle)) return '';
  return `<div class="note warn" style="margin-top:12px">${ic('log', 's')}<span class="tx"><b>Kontrak lama</b> · tersimpan di arsip ${esc(String(S.lama.lokasi).replace('ARSIP_', ''))} (Closed ${esc(tglId(b.k.TglClose))}). Hanya bisa dilihat. Bila ada return/revisi, buka kembali: kontrak dipindah ke data aktif dengan ID yang sama, riwayatnya ikut (±5 dtk).</span>
   ${can('kontrak.update') ? `<button class="btn sm pri" id="reopenLama" style="flex:none">Buka kembali (reopen)</button>` : ''}</div>`;
}
/* F4a.2 · tab Detail = Proses (atas) + Data kontrak (bawah). Ke sheet unit hanya UIC + UPDATE SI. */
const parsialK = b => KD.hidup(b.bast).length > 1 || KD.t(b.k.JumlahLokasi) !== '';
function dDetail(b, ro) { return (KD.t(b.k.IndukID) ? dIkut(b, ro) : dProses(b, ro)) + dData(b, ro); }   // v5.10.0: kontrak terkait = BAST induk, hanya dilihat
/* v5.4.0 (4B): satu cara simpan = otomatis. Status di bawah kotak. */
function statusUpd(k) {
  const kid = k.KontrakID, dr = S.updDraft[kid], sv = GD.simpan[kid + '|UpdateDetil'];
  if (dr !== undefined && String(dr).trim().replace(/\s*\n\s*/g, ' ') !== KD.t(k.UpdateDetil)) return '<span class="gsv">Mengetik…</span>';
  if (sv) return tandaIsi(sv);
  return 'Tersimpan otomatis<span class="dsk-k"> · <kbd>Ctrl</kbd>+<kbd>Enter</kbd> langsung simpan</span>';
}
function kendalaDiBast(b, x, ro) {
  const kd = KD.kendalaUtama(b); if (!kd || kd.BASTID !== x.BASTID) return '';
  const r = D.ref.KD[kd.Jenis] || {}, h = KD.hariSejak(kd.Mulai, D.hariIni), batasK = Number(D.cfg.KENDALA_BATAS_HARI) || 14;
  return `<div class="kend" style="margin-top:4px"><div style="flex:1;min-width:0"><div class="row"><span class="eyebrow">Kendala</span>${tip('Kenapa tahap tidak jalan. Ganti atau hapus lewat pilihan Kendala di kotak Update detil.')}<b>${esc(r.Label || kd.Jenis)}</b>${ageChip(h, kendBatas())}${h > batasK ? `<span class="pill p-crit">&gt; ${batasK} hari</span>` : ''}<span class="muted" style="font-size:12px">dibuka ${esc(namaUser(kd.DibuatOleh))} ${esc(tglId(kd.Mulai))}</span></div>
   </div>${ro ? '' : `<button class="btn sm" data-tutup="${esc(kd.KendalaID)}">${ic('check', 's')}Selesai</button>`}</div>`;
}
/** v5.5.0 (5B): label stepper pendek; tahap penutup = "Takeout". Nama lengkap di title. */
const labelStep = t => t.Penutup ? 'Takeout' : String(t.Label);
function dProses(b, ro) {
  const k = b.k, s = KD.statusKontrak(b, D.ref), tl = D.ref.tahap.filter(t => t.Aktif), n = tl.length, basts = KD.hidup(b.bast), cak = KD.cakupan(b), lok = k.JumlahLokasi, par = parsialK(b);
  const kunciP = bakdTanpaNomor(k);   // v5.10.0: BAKD tanpa No. BAKD Perikatan → BAST terkunci
  const bastHtml = basts.length ? basts.map(x => {
    const ci = tl.findIndex(t => t.Kode === x.KodeTahap), cur = T(x.KodeTahap) || {}, key = x.BASTID, close = KD.bastClose(x, D.ref);
    const w = `calc((100% - 100% / ${n}) * ${(Math.max(ci, 0) / Math.max(n - 1, 1)).toFixed(4)})`, from = S.prog[key] || '0px', h = KD.hariSejak(x.TglTahapMulai, D.hariIni);
    const dk = (D.ref.dokTagih.find(d => d.Kode === x.DokTagih) || {}).Label || '';
    return `<div class="bast${S.ostBuka === x.BASTID ? ' full' : ''}">
     <div class="bast-h"><b title="${esc(x.BASTID)}">${esc(namaBast(x.BASTID))}</b><span class="pill ${x.DokTagih === 'BAA' ? 'p-vio' : 'p-dim'}" title="${esc(dk)}">${esc(x.DokTagih)}</span>${close ? '<span class="pill p-ok"><span class="dot"></span>Closed</span>' : '<span class="pill p-dim">Open</span>'}${Number(x.Siklus) > 1 ? `<span class="pill p-warn">Siklus ${esc(x.Siklus)} · reopen</span>` : ''}${par ? `<span class="pill p-info">${x.CakupanLokasi !== '' ? esc(x.CakupanLokasi) + ' lokasi' : basts.length === 1 ? 'semua lokasi' : 'lokasi belum diisi'}</span>` : ''}<span class="sp"></span>${close ? '' : ageChip(h, cur.BatasAgingHari)}<span class="muted" style="font-size:12px">${close ? 'Closed ' + esc(tglId(x.TglTahapMulai)) : 'di tahap ini · batas ' + (cur.BatasAgingHari || 14) + ' hari'}</span>${ro ? '' : `<button class="btn sm" data-editb="${esc(x.BASTID)}">${ic('edit', 's')}Ubah</button>`}</div>
     <div class="otrack" style="--half:calc(100% / ${n} / 2)"><div class="rail"></div><div class="prog" data-key="${esc(key)}" data-w="${w}" style="width:${from}"></div>
      ${tl.map((t, i) => { const kunci = !close && ((kunciP && i !== ci) || sertimTerkunci(x, t));   // v5.9.0: Sertim AR terkunci sampai BAST Done bertanggal
        return `<button class="ost ${t.Penutup ? 'closer' : ''} ${kunci ? 'kunci' : ''} ${i < ci ? 'done' : ''} ${i === ci ? 'cur' : ''}" data-b="${esc(x.BASTID)}" data-t="${esc(t.Kode)}" ${ro || close || kunci ? 'disabled' : ''} title="${kunci ? esc(kunciP ? KD.PESAN_PERIKATAN : KD.PESAN_BAST_DULU) : esc(t.Label) + ' · ' + (i === ci ? 'tahap sekarang' : close ? 'BAST sudah Closed' : 'klik untuk pindah ke tahap ini')}"><span class="d">${kunci ? ic('lock', 's') : i < ci ? '✓' : i + 1}</span><span class="l">${esc(labelStep(t))}</span></button>`; }).join('')}</div>
     ${!close && kunciP ? `<div class="kunciNote">${ic('lock', 's')}<span>${esc(KD.PESAN_PERIKATAN)}</span>${ro ? '' : '<button class="btn sm pri" id="dPerikatan">Isi No. BAKD Perikatan</button>'}</div>` : ''}
     ${!ro && !close && !kunciP && tl.some(t => sertimTerkunci(x, t)) ? `<div class="kunciNote">${ic('lock', 's')}<span>${esc(KD.PESAN_BAST_DULU)}</span>${KD.sertimTunda(x, D.ref) ? `<button class="btn sm pri" data-isibast="${esc(x.BASTID)}">Isi tanggal BAST</button>` : ''}</div>` : ''}
     <div class="ostm only-hp"><div class="row" style="gap:6px"><span class="muted" style="font-size:12.5px">Tahap ${ci + 1} dari ${n}</span><span class="sp"></span><span class="muted" style="font-size:12.5px">batas ${cur.BatasAgingHari || 14} hari</span></div>
      <div class="ostbar"><i style="width:${(n > 1 ? ci / (n - 1) * 100 : 100).toFixed(1)}%"></i></div>
      <div class="row" style="gap:8px"><b>${esc(cur.Label || x.KodeTahap)}</b>${close ? '' : ageChip(h, cur.BatasAgingHari)}<span class="sp"></span><button type="button" class="btn sm ghost" data-ostall="${esc(x.BASTID)}" aria-expanded="${S.ostBuka === x.BASTID}">${S.ostBuka === x.BASTID ? 'Tutup daftar tahap' : `Lihat ${n} tahap`}</button></div></div>
     ${tglBastHtml(x, ro)}${kendalaDiBast(b, x, ro)}
    </div>`;
  }).join('') : `<div class="note info">${ic('doc', 's')}<span class="tx">Kontrak ini belum punya BAST. Tambahkan BAST/BAA untuk mulai memproses.</span></div>`;
  const ku = KD.kendalaUtama(b), semuaClose = s.status === 'CLOSE', jenisK = aktifRef(D.ref.kendala).concat(ku && !aktifRef(D.ref.kendala).some(j => j.Kode === ku.Jenis) ? [{ Kode: ku.Jenis, Label: labelKendala(ku.Jenis) }] : []);
  const uicList = aktifRef(D.ref.uic).map(x => x.Kode).concat(k.UIC && !aktifRef(D.ref.uic).some(x => x.Kode === k.UIC) ? [k.UIC] : []);
  return `<div class="grid g64">
   <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
    <div class="row"><div><div class="eyebrow">Dokumen tagih</div><div style="font-weight:700;font-size:15px">${basts.length} BAST/BAA${par && lok !== '' ? ` · cakupan ${cak}/${esc(lok)} lokasi` : ''}</div></div><span class="sp"></span>${ro || kunciP ? '' : `<button class="btn sm ton" id="addBast">${ic('add', 's')}Tambah BAST/BAA${basts.length ? ' parsial' : ''}</button>`}</div>
    ${s.menunggu ? `<div class="note warn">${ic('warn', 's')}<span class="tx">Semua dokumen sudah Closed, tapi masih ada <b>${esc(s.sisa)} lokasi</b> tersisa. Kontrak tetap Open sampai BAST lanjutan dibuat.</span></div>` : ''}
    ${bastHtml}
    <div class="card upd" style="border-color:var(--accent)"><h2>Update detil ${tip('Ikut ditulis di kolom UPDATE SI sheet unit. Tersimpan otomatis 3 detik setelah berhenti mengetik, saat kotak ditinggalkan, atau Ctrl+Enter. Setiap perubahan masuk Riwayat.')}</h2>
     ${KD.bool(k.Arsip) ? `<div class="row" style="gap:8px"><span class="pill p-dim">Kendala: ${esc(ku ? labelKendala(ku.Jenis) : '—')}</span><span class="pill p-dim">UIC: ${esc(k.UIC || '—')}</span><span class="muted" style="font-size:12px">Diarsipkan: kendala, UIC dan Update detil terkunci. Kembalikan ke aktif dulu untuk mengubah.</span></div>` : `<div class="grid g2" style="gap:12px">
      <label class="of"><span>1 · Kendala ${tip(semuaClose ? 'Kontrak Closed. Untuk membuka lagi pakai tombol Buka kembali.' : !basts.length ? 'Tambahkan BAST dulu.' : 'Pilih satu kendala yang paling menghambat. Setelah selesai, baru pilih yang berikutnya.')}</span><select class="inp" id="dkend" ${ro || semuaClose || !basts.length ? 'disabled' : ''}>${opsi(jenisK.map(j => [j.Kode, j.Label]), ku ? ku.Jenis : '', 'Tidak ada kendala')}</select>${tandaSv(k.KontrakID, 'Kendala')}</label>
      <label class="of"><span>2 · UIC ${tip(artiIstilah('UIC') + '<br>Terisi otomatis dari kendala (Tahap & aturan › Kendala); AR saat Closed. Bisa diganti.', 1)}</span><select class="inp" id="duic" ${ro ? 'disabled' : ''}>${opsi(uicList, k.UIC, 'Belum diisi')}</select>${tandaSv(k.KontrakID, 'UIC')}</label>
     </div>`}
     <label class="of"><textarea class="inp" id="dupd" aria-label="3 · Update detil" rows="3" maxlength="500" placeholder="Update terkini kontrak ini, mis. eviden 18/24 lokasi, sisa menunggu foto instalasi" ${ro ? 'disabled' : ''}>${esc(S.updDraft[k.KontrakID] !== undefined ? S.updDraft[k.KontrakID] : k.UpdateDetil || '')}</textarea></label>
     ${ro ? '' : `<div class="svst" id="dupdSt" aria-live="polite">${statusUpd(k)}</div>`}
     ${semuaClose && !ro ? `<div class="row"><button class="btn sm" id="addKend">${ic('flag', 's')}Buka kembali (reopen)</button><span class="muted" style="font-size:12px">pakai kendala pemicu reopen, mis. Revisi Dokumen</span></div>` : ''}
    </div>
   </div>
   <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
    <div class="card"><h2>Tampil di sheet unit ${tip('Beginilah tulisan yang akan muncul di sheet unit. Kalau ada kendala, kendalanya ditulis lebih dulu.', 1)}</h2>
     <div class="muted" style="font-size:12.5px;margin-top:-6px">Akan ditulis ke sheet seperti ini (tanggal mengikuti format sheet):</div>
     <div class="push">
      <div class="pushrow"><span class="k">UIC</span><span class="v">${esc(akhirGanti(b).k.UIC) || '—'}</span></div>
      <div class="pushrow main"><span class="k">UPDATE SI</span><span class="v" id="dpushSI">${esc(siTampil(b))}</span></div>
     </div>
     ${posisiSheetHtml(k.KontrakID)}</div>
   </div></div>`;
}
/** v5.21.0 (B6): kalimat ⓘ PIC sesuai akun yang melihat (aturan KD.picAmbil: ADMIN & akun tanpa alias tidak otomatis jadi PIC). */
function infoPic(k) {
  const ambil = can('kontrak.update') && KD.picAmbil(k, ctxKlien()), l = [];
  if (ambil) l.push('Kalau Anda mengubah kontrak ini, Anda otomatis menjadi PIC-nya.');
  if (can('pic.atur')) l.push('Ganti PIC di sini bisa dibatalkan dalam 8 detik.');
  return l.join(' ') || (k.PIC && k.PIC === S.me.alias ? 'Anda PIC kontrak ini.' : 'PIC diatur admin.');
}
const NAMA_WAJIB = { Customer: 'Customer', EndCustomer: 'End customer', NilaiKontrak: 'Nilai kontrak', Segment: 'Segment', Populasi: 'Populasi', OrderInternal: 'SO/MI', JumlahLokasi: 'Jumlah lokasi', PIC: 'PIC', TahunProject: 'Tahun project' };
function dData(b, ro) {
  const k = b.k, kurang = KD.fieldKurang(b, D.cfg), wajib = String(D.cfg.FIELD_WAJIB || KD.FIELD_WAJIB_AWAL).split(',').filter(Boolean), ok = wajib.length - kurang.length;
  const orders = KD.hidup(b.order), soTeks = orders.map(o => KD.teksOrder(o)).join(', ');
  return `<div class="grid g2" style="margin-top:16px">
   <div class="card" style="grid-column:1/-1"><h2>Kelengkapan data <small>${ok}/${wajib.length} field wajib terisi</small><span class="sp"></span>${kurang.length ? `<span class="pill p-warn">${kurang.length} belum lengkap</span>` : '<span class="pill p-ok">lengkap</span>'}</h2>
    <div class="agebar" style="height:8px;margin-bottom:12px"><i style="flex:${ok};background:var(--ok)"></i>${kurang.length ? `<i style="flex:${kurang.length};background:transparent"></i>` : ''}</div>
    ${kurang.length ? `<div class="row">${kurang.map(m => `<button type="button" class="pill p-warn lkc" data-lk="${esc(m)}" title="Lihat kotaknya">${esc(NAMA_WAJIB[m] || m)} ↓</button>`).join('')}</div>` : `<div class="muted" style="font-size:13px">Semua field wajib sudah terisi${KD.bool(k.SOBelum) && !orders.length ? ' (SO/MI ditandai belum ditemukan)' : ''}.</div>`}</div>
   <div class="card"><h2>Data kontrak <span class="sp"></span>${ro ? '' : `<button class="btn sm" id="editK">${ic('edit', 's')}Ubah</button>`}</h2>
    <dl class="kv"><dt>ID</dt><dd class="mono">${esc(k.KontrakID)}</dd><dt>No. kontrak</dt><dd class="mono" style="font-size:12px">${esc(k.NoKontrak)}</dd><dt>Tahun project</dt><dd data-fld="TahunProject">${esc(k.TahunProject) || '—'}</dd><dt>Segment</dt><dd data-fld="Segment">${esc(kosongBlank(k.Segment)) || '—'}</dd><dt>Nilai</dt><dd class="tnum" data-fld="NilaiKontrak">${rp(k.NilaiKontrak)}${ikutGrup(k) ? ` <span class="muted" style="font-size:12.5px">· nilai total ${esc(namaGrup(k))}</span>` : ''}</dd>
     <dt>SO / MI ${tip(artiIstilah('SO', 'MI'))}</dt><dd class="mono" style="font-size:12px" data-fld="OrderInternal">${soTeks ? esc(soTeks) : KD.bool(k.SOBelum) ? '<span class="pill p-dim">belum ditemukan</span>' : '<span class="muted">—</span>'}</dd>
     ${parsialK(b) ? `<dt>Jumlah lokasi</dt><dd data-fld="JumlahLokasi">${esc(k.JumlahLokasi) || '<span class="muted">tidak diisi</span>'} <span class="muted">· parsial</span></dd>` : ''}
     <dt>Nomor lama</dt><dd>${(b.alias || []).length ? b.alias.map(a => `<div style="margin-bottom:6px"><span class="mono" style="font-size:12px">${esc(a.NoAsli)}</span><div class="muted" style="font-size:12.5px">${SUMBER_ALIAS[a.Sumber] || a.Sumber} · ${esc(wkt(a.CreatedAt))} · ${esc(namaUser(a.CreatedBy))}${a.Catatan ? ' · ' + esc(a.Catatan) : ''}</div></div>`).join('') : '<span class="muted">—</span>'}</dd></dl></div>
   <div class="card"><h2>Customer</h2>
    <dl class="kv"><dt>Customer</dt><dd data-fld="Customer">${k.NamaPelanggan ? esc(k.NamaPelanggan) : '<span style="color:var(--warn)">belum diisi</span>'}</dd><dt>End customer</dt><dd data-fld="EndCustomer">${k.EndCustomer ? esc(k.EndCustomer) : '<span style="color:var(--warn)">belum diisi</span>'}</dd>
     ${bakuHtml(k, ro)}<dt>Jenis customer ${tip('<b>DIRECT</b>: kontrak langsung dengan pelanggan (customer = end customer). <b>INDIRECT</b>: lewat pihak lain (mis. TREG), end customer = pengguna akhir. Huruf besar/kecil, spasi, tanda baca, "PT", "Tbk", "Persero" diabaikan. Selama salah satunya kosong: <b>BELUM TERDEFINISI</b>.')}</dt><dd>${custPill(k)}</dd><dt>Dokumen tagih usulan</dt><dd>${KD.dokDefault(jc(k), D.cfg)} <span class="muted">· bisa diganti per BAST</span></dd></dl></div></div>`;
}
function dRiwayat(b) {
  const r = S.riw[b.k.KontrakID];
  if (!r || !r.log) return '<div class="loading"><div class="spinner"></div>Memuat riwayat…</div>';
  const riw = r.riwayat.slice().sort((x, y) => (x.Masuk < y.Masuk ? 1 : -1));
  // v5.12.0 (1.2): tahap yang masih berjalan memakai tanggal dokumen (TglTahapMulai BAST), sama dengan Detail/Dashboard; waktu dicatat jadi baris kecil
  const sdh = new Set(), dok = new Map();
  riw.forEach(e => { if (sdh.has(e.BASTID)) return; sdh.add(e.BASTID); const x = (b.bast || []).find(z => z.BASTID === e.BASTID && !KD.bool(z.Dihapus)); if (x && x.KodeTahap === e.KodeTahap && x.TglTahapMulai) dok.set(e, String(x.TglTahapMulai).slice(0, 10)); });
  const hk = d => KD.hariSejak(d, D.hariIni || hariIniStr());
  const satu = riw.length === 1 && riw[0];
  if (satu) {
    const tg = dok.get(satu), hr = hk(tg || String(satu.Masuk).slice(0, 10));
    return `<div class="card rw1"><b>Riwayat tahap</b><span>${tg ? `<b>${esc(labelTahap(satu.KodeTahap))}</b> sejak ${esc(tglId(tg))}${hr !== null ? ' · ' + hr + ' hari' : ''}<br><span class="muted" style="font-size:12.5px">Dicatat di SKM ${esc(wkt(satu.Masuk))} oleh ${esc(namaUser(satu.Oleh))}</span>`
      : `Masuk <b>${esc(labelTahap(satu.KodeTahap))}</b> ${esc(wkt(satu.Masuk))}${hr !== null ? ' · ' + hr + ' hari' : ''} · ${esc(namaUser(satu.Oleh))}`}</span></div>` + logKartu(r, b);
  }
  return `<div class="grid g2"><div class="card"><h2>Riwayat tahap <small>${riw.length} perpindahan</small></h2><div class="tl">${riw.map(e => `<div class="e"><span class="b"></span><span class="w">${esc(wkt(e.Masuk))}</span><span><b>${esc(namaBast(e.BASTID))}</b> masuk <b>${esc(labelTahap(e.KodeTahap))}</b>${Number(e.Siklus) > 1 ? ` · siklus ${esc(e.Siklus)}` : ''}${dok.get(e) ? ` sejak ${esc(tglId(dok.get(e)))} · ${hk(dok.get(e))} hari<br><span class="muted" style="font-size:12px">Dicatat di SKM oleh ${esc(namaUser(e.Oleh))}</span>` : ' · ' + esc(namaUser(e.Oleh))}${e.Keterangan ? `<br><span class="muted" style="font-size:12px">${esc(e.Keterangan)}</span>` : ''}</span></div>`).join('') || '<div class="muted">Belum ada.</div>'}</div></div>
   ${logKartu(r, b)}</div>`;
}
function logKartu(r, b) {
  return `<div class="card"><h2>Log perubahan <small>${r.bulan ? '3 bulan terakhir' : ''}</small></h2><div class="tl">${r.log.map(l => `<div class="e" title="${esc(l.aksi)}"><span class="b"></span><span class="w">${esc(wkt(l.waktu))}</span><span><b>${esc(namaUser(l.user))}</b> ${kalimatLog(l, b.k.KontrakID)}${l.catatan && l.aksi !== 'PUTUS_NOTIF' && catatanLog(l) ? `<br><span class="muted" style="font-size:12.5px"${/dibantu/.test(catatanLog(l)) ? ' title="Diubah oleh orang lain, bukan PIC kontrak ini"' : ''}>${esc(catatanLog(l))}</span>` : ''}</span></div>`).join('') || '<div class="muted">Belum ada log dalam 3 bulan terakhir.</div>'}</div></div>`;
}
/* v5.4.0 (4D): log perubahan dengan kalimat biasa; kode aksi tetap ada di title (dan di Sistem › Log) */
/** v5.12.0 (3.4): catatan log jadi baris kecil yang mudah dibaca. Isi Log di database tidak berubah. */
function catatanLog(l) {
  let c = String(l.catatan || '').replace(/bantu \(PIC ([^)]+)\)/g, 'dibantu, PIC $1').replace(/^(?:upload Excel|import data lama) (.+?) baris (\d+)/, '$1, baris $2');
  const m = /dibantu, PIC ([^·;]+?)\s*(?:[·;]|$)/.exec(c);
  if (m) c = c.split(/\s*[;·]\s*/).filter(p => p !== 'PIC ' + m[1].trim()).join(' · ');
  if (l.aksi === 'BAKU_CUSTOMER') c = '';
  return c.trim();
}
/** v5.12.0 (3.1): nilai lama/baru berupa tanggal ditulis "1 Jan 2026" / "14 Des, 19:06", bukan yyyy-mm-dd atau tanggal mentah. */
function nilaiTgl(x) { const s = String(x).trim(); return /^(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})(?:[ T]\d{2}:\d{2}(?::\d{2})?)?$|^[A-Z][a-z]{2} [A-Z][a-z]{2} \d{1,2} \d{4}/.test(s) ? wkt(s) : s; }
function kalimatLog(l, kid) {
  const ada = x => KD.t(x) !== '', v = x => ada(x) ? esc(nilaiTgl(x)) : 'kosong', pd = x => esc(/-B\d+$/.test(String(x || '')) ? namaBast(x) : String(x || '').replace(kid + '-', '')), ub = `${v(l.lama)} → ${v(l.baru)}`, f = esc(l.field || '');
  switch (l.aksi) {
    case 'BUAT_KONTRAK': return 'membuat kontrak' + (/^upload Excel /.test(l.catatan || '') ? ' dari file Excel' : /^import data lama /.test(l.catatan || '') ? ' dari data lama' : '');
    case 'BUAT_BAST': return `membuat ${/-B\d+$/.test(String(l.id || '')) ? '' : 'BAST '}${pd(l.id)}${ada(l.baru) ? ' (' + esc(l.baru) + ')' : ''}`;
    case 'UBAH_TAHAP': return `memindah ${pd(l.id)} ke <b>${esc(labelTahap(l.baru))}</b>${ada(l.lama) ? ' dari ' + esc(labelTahap(l.lama)) : ''}`;
    case 'UBAH_BAST': return `mengubah ${f} ${pd(l.id)}: ${ub}`;
    case 'REOPEN': return `membuka kembali ${pd(l.id)} (siklus ${esc(l.baru)})`;
    case 'ATUR_PIC': return `${ada(l.lama) ? 'mengganti' : 'mengatur'} PIC: ${ada(l.lama) ? esc(l.lama) : 'Belum ada PIC'} → ${ada(l.baru) ? esc(l.baru) : 'Belum ada PIC'}`;
    case 'ATUR_UIC': return `mengubah UIC: ${ub}`;
    case 'UPDATE_DETIL': return ada(l.baru) ? `menulis Update detil: “${esc(l.baru)}”` : 'mengosongkan Update detil';
    case 'UBAH_KONTRAK': return `mengubah ${f}: ${ub}`;
    case 'BUKA_KENDALA': return `membuka kendala <b>${esc(labelKendala(l.baru))}</b>`;
    case 'TUTUP_KENDALA': return 'menandai kendala selesai';
    case 'TAMBAH_ORDER': return `menambah SO/MI ${esc(l.baru)}`;
    case 'UBAH_ORDER': return `mengubah SO/MI (${f}): ${ub}`;
    case 'HAPUS_ORDER': return `menghapus SO/MI ${esc(l.lama)}`;
    case 'ARSIP_KONTRAK': return l.baru === 'ya' ? 'mengarsipkan kontrak' : 'mengembalikan kontrak dari arsip';
    case 'TAMBAH_ALIAS': return `mencatat nomor lain ${esc(l.baru)}`;
    case 'VERIFIKASI': return 'menandai kontrak sudah diverifikasi';
    case 'REOPEN_DARI_ARSIP': return 'membuka kembali kontrak lama dari arsip';
    case 'PUTUS_NOTIF': return kalimatPutus(l.catatan);
    // v5.12.0 (1.5): keputusan nama mirip sebagai kalimat (bukan "Customer baku: A → A")
    case 'BAKU_CUSTOMER': { const sp = /^end/i.test(l.field || '') ? 'end customer' : 'customer', c = String(l.catatan || ''), bnyk = (/berlaku untuk \d+ kontrak/.exec(c) || [''])[0], ek = bnyk ? ` (${bnyk})` : '';
      if (/dibatalkan/.test(c)) return 'membatalkan keputusan nama customer';
      if (/^dipisahkan/.test(c)) return `memisahkan nama ${sp}: ${v(l.lama)} → <b>${v(l.baru)}</b>${ek}`;
      if (/^digabungkan/.test(c)) return `menggabungkan nama ${sp}: ${v(l.lama)} → <b>${v(l.baru)}</b>${ek}`;
      return (/baku baru/.test(c) ? `mencatat <b>${v(l.baru)}</b> sebagai nama baku ${sp} baru` : `menyamakan nama ${sp} ke nama baku <b>${v(l.baru)}</b>`) + ek; }
    // v5.10.0: kontrak saling terkait
    case 'ADENDUM': return `mencatat <b>${esc(l.catatan || 'adendum')}</b>: nomor ${v(l.lama)} → <b>${v(l.baru)}</b>`;
    case 'GANTI_KONTRAK': return l.field === 'Menggantikan' ? `mencatat kontrak ini sebagai pengganti <b>${esc(l.lama)}</b>` : `mengganti kontrak ini dengan <b>${esc(l.baru)}</b>. Kontrak ini cancel, tidak dihapus`;
    case 'LEPAS_GANTI': return 'melepas kaitan ke kontrak pengganti';
    case 'GABUNG_GRUP': return `memasukkan kontrak ke <b>${esc(l.field)} ${esc(l.baru)}</b>`;
    case 'TAUT_PRECEDING': return `menautkan ke kontrak preceding <b>${esc(l.baru)}</b>`;
    case 'KELUAR_GRUP': return `mengeluarkan kontrak dari ${esc(l.lama)}`;
    case 'IKUT_INDUK': return `${f} ikut ${esc(String(l.catatan || '').replace(/^ikut /, ''))}: ${l.field === 'Tahap' ? esc(labelTahap(l.lama)) + ' → <b>' + esc(labelTahap(l.baru)) + '</b>' : ub}`;
    default: return esc(String(l.aksi || '').toLowerCase().replace(/_/g, ' ')) + (l.field ? ` ${f}: ${ub}` : '');
  }
}
/* v5.5.0 (5E): keputusan dari notif sheet unit sebagai kalimat; catatan panjang dilipat "selengkapnya" */
const PUTUS_KAL = { 'PINDAH_UIC|IKUTI': 'memilih <b>ikuti sheet</b>: kontrak dipindah ke unit lain', 'PINDAH_UIC|TETAP_FF': 'memilih <b>tetap FF</b> (UIC di sheet ditulis ulang)',
  'DATA_BERUBAH|SALIN': 'menyalin data dari sheet ke SKM', 'DATA_BERUBAH|TIDAK': 'memutuskan data dari sheet <b>tidak perlu</b> disalin', 'KEMBALI_FF|TETAP_CLOSE': 'memilih kontrak <b>tetap Closed</b>', 'KEMBALI_FF|BUKA': 'membuka lagi kontrak' };
function kalimatPutus(c) {
  const m = /^([A-Z_]+) → ([A-Z_]+)(?: · ([\s\S]*))?$/.exec(String(c || ''));
  if (!m) return 'memutuskan notifikasi sheet unit' + (c ? ': ' + esc(c) : '');
  const sisa = KD.t(m[3] || ''), kal = PUTUS_KAL[m[1] + '|' + m[2]] || esc((m[1] + ' → ' + m[2]).toLowerCase().replace(/_/g, ' '));
  if (!sisa) return kal;
  return sisa.length <= 90 ? `${kal}. <span class="muted">${esc(sisa)}</span>` : `${kal}. <span class="muted">${esc(sisa.slice(0, 80))}…</span> <details class="more"><summary>selengkapnya</summary><span class="muted">${esc(sisa)}</span></details>`;
}
async function muatRiwayat(kid, lokasi) {
  const ada = S.riw[kid];
  if (ada && ada.log && Date.now() - (ada.t || 0) < 60000) return;
  try { const r = await call('kontrak.riwayat', { kid, lokasi }); S.riw[kid] = { riwayat: r.riwayat, log: r.log, bulan: r.bulan, t: Date.now() }; }
  catch (e) { S.riw[kid] = { riwayat: [], log: [], t: Date.now() }; gagal(e); }
  if (S.drawer === kid && S.dtab === 'riwayat') { const body = document.getElementById('dbody'); const b = bundleDrawer(); if (body && b) body.innerHTML = dRiwayat(b); }
}
function bindDrawer(b, ro, lama) {
  const root = document.getElementById('sheet-root'), $d = s => root.querySelector(s), $$d = s => root.querySelectorAll(s), k = b.k, kid = k.KontrakID;
  $d('#dclose').onclick = $d('#dscrim').onclick = () => closeDrawer();
  if (!lama) muatPosisi(kid);
  // v5.5.0 (11D): HP · ringkasan stepper → buka daftar semua tahap
  $$d('[data-ostall]').forEach(x => x.onclick = () => { const bx = x.closest('.bast'), on = !bx.classList.contains('full'); bx.classList.toggle('full', on); S.ostBuka = on ? x.dataset.ostall : ''; x.setAttribute('aria-expanded', on); x.textContent = on ? 'Tutup daftar tahap' : 'Lihat ' + bx.querySelectorAll('.ost').length + ' tahap'; });
  // v5.5.0 (5C): chip kelengkapan → gulir ke kotaknya + garis oranye
  $$d('[data-lk]').forEach(x => x.onclick = () => { const f = x.dataset.lk, el = f === 'PIC' ? $d('#dpic') : $d(`[data-fld="${f}"]`);
    if (!el) { if (!ro) openKontrakForm(b, true); return; }
    el.scrollIntoView({ block: 'center', behavior: REDUCED ? 'auto' : 'smooth' }); el.classList.remove('lkhl'); void el.offsetWidth; el.classList.add('lkhl'); setTimeout(() => el.classList.remove('lkhl'), 2600); });
  if ($d('#dprev')) $d('#dprev').onclick = () => stepDrawer(-1);
  if ($d('#dnext')) { $d('#dnext').onclick = () => stepDrawer(1); $d('#dnext').style.transform = 'scaleX(-1)'; }
  $d('#dcopy').onclick = () => copyText(k.NoKontrak, 'Nomor kontrak disalin.');
  $$d('[data-dtab]').forEach(t => t.onclick = () => { S.dtab = t.dataset.dtab; S.dtabPindah = true; renderDrawer(false, true); });
  const us = $d('#duic'); if (us && !us.disabled) us.onchange = () => {
    // F4b.2: segment kosong + UIC COMM-<segment> → segment ikut terisi
    const f = { UIC: us.value }, seg = (/^COMM-(.+)$/.exec(us.value) || [])[1];
    if (seg && !KD.t(k.Segment) && aktifRef(D.ref.segment || []).some(x => x.Kode === seg)) f.Segment = seg;
    if (jalankanOp('kontrak.ubah', kid, dariDetail({ f }), { tanda: ['UIC'] }) && f.Segment) toast(`Segment ikut diisi ${seg}.`); };   // v5.14.0 (4G): tandanya di kotak UIC
  // simpan setelah event selesai: menggambar ulang panel di tengah blur/change memicu galat DOM
  const up = $d('#dupd');
  const simpanUpd = () => {
    clearTimeout(S.updT); const el = document.querySelector('#sheet-root #dupd'), raw = el ? el.value : S.updDraft[kid];
    if (raw === undefined) return false;
    const v = String(raw).trim().replace(/\s*\n\s*/g, ' '), cur = kontrak(kid);
    if (!cur || v === KD.t(cur.k.UpdateDetil)) { delete S.updDraft[kid]; return false; }
    const ok = jalankanOp('kontrak.ubah', kid, dariDetail({ f: { UpdateDetil: v } }), { tanda: ['UpdateDetil'] });
    if (ok) { delete S.updDraft[kid]; const ps = document.getElementById('dpushSI'), nb = kontrak(kid), st = document.getElementById('dupdSt'); if (ps && nb) ps.textContent = siTampil(nb); if (st && nb) st.innerHTML = statusUpd(nb.k); }
    return ok;
  };
  if (up && !up.disabled) {
    up.oninput = () => { S.updDraft[kid] = up.value; const s2 = document.getElementById('dupdSt'); if (s2) s2.innerHTML = '<span class="gsv">Mengetik…</span>'; clearTimeout(S.updT); S.updT = setTimeout(() => { if (S.drawer === kid) simpanUpd(); }, 3000); };
    up.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); simpanUpd(); } };
    up.onblur = () => { if (S.abaikanBlur) return; setTimeout(simpanUpd, 0); };
  }
  const kn = $d('#dkend'); if (kn && !kn.disabled) kn.onchange = () => { const v = kn.value; setTimeout(() => {
    if (up && !up.disabled) simpanUpd();   // keterangan kendala diambil dari Update detil
    const jp = v ? D.ref.KD[v] : null, balik = () => { const s2 = document.querySelector('#sheet-root #dkend'); if (s2) s2.value = (KD.kendalaUtama(kontrak(kid) || b) || {}).Jenis || ''; };
    if (v === KD.KENDALA_PRECEDING) { precedingModal(kontrak(kid) || b, balik); return; }   // v5.10.0: isi 4 kotak kontrak preceding
    const jalan = (ket, uic) => {
      const uLama = (kontrak(kid) || b).k.UIC, data = { Jenis: v };
      if (ket !== undefined) data.UpdateDetil = ket; if (uic) data.UIC = uic;
      if (!jalankanOp('kendala.pilih', kid, dariDetail(data), { tanda: ['Kendala'] })) { balik(); return false; }
      const nb = kontrak(kid) || b, uBaru = nb.k.UIC;
      if (jp && jp.UicOtomatis === 'COMM-SEG' && !KD.t(nb.k.Segment)) toast('Kendala: ' + jp.Label + '. Segment kontrak belum diisi: pilih UIC COMM-… di dropdown UIC (segment ikut terisi).', true);
      else if (uBaru !== uLama || (jp && jp.Arsipkan)) toast((v ? 'Kendala: ' + labelKendala(v) : 'Kendala ditutup') + (uBaru !== uLama ? ` · UIC → ${uBaru} (otomatis)` : '') + (jp && jp.Arsipkan ? ' · kontrak diarsipkan' : v ? ' · isi Update detil di bawah' : '') + '.');
      if (v && !(jp && jp.Arsipkan)) fokusAwal('#sheet-root #dupd:not([disabled])', 50);
    };
    if (jp && jp.Arsipkan) modal(esc(jp.Label) + '?', `<div>${esc(kid)} akan:</div><ul style="margin:0;padding-left:18px">${KD.uicKendala(jp, b.k) ? `<li>UIC → <b>${esc(KD.uicKendala(jp, b.k))}</b></li>` : ''}${jp.DetilOtomatis ? `<li>Update detil → <b>${esc(jp.DetilOtomatis)}</b></li>` : ''}<li><b>Diarsipkan</b> (hilang dari daftar aktif &amp; Perlu Perhatian, tetap bisa dicari di filter Diarsipkan). Bisa dibuka lagi.</li></ul>
      ${KD.uicKendala(jp, b.k) ? '' : `<label class="of"><span>UIC (wajib)${jp.UicOtomatis === 'COMM-SEG' ? ' · segment kontrak belum diisi' : ''}</span><select class="inp" id="kaUic">${opsi(aktifRef(D.ref.uic).map(x => x.Kode).sort((p, q) => (/^COMM-/.test(q) - /^COMM-/.test(p)) || p.localeCompare(q)), '', '— pilih UIC —')}</select><small>Ditulis ke kolom UIC sheet unit. Memilih COMM-… ikut mengisi Segment bila kosong.</small></label>`}
      ${jp.DetilOtomatis ? '' : `<label class="of"><span>Keterangan${jp.WajibKeterangan ? ' (wajib)' : ''} · jadi Update detil</span><input class="inp" id="kaKet" maxlength="500" value="${esc((kontrak(kid) || b).k.UpdateDetil || '')}" placeholder="mis. customer membatalkan, surat batal 05/12"></label>`}
      <div class="muted" style="font-size:12.5px">Sebelum dilewati, sheet unit menerima nilai akhirnya sekali.</div>`, [{ l: 'Batal', fn: () => { balik(); } }, { l: 'Ya, arsipkan', pri: true, bhy: 1, fn: d => {
        const ki = d.querySelector('#kaKet'), ket = ki ? ki.value.trim() : undefined, ui = d.querySelector('#kaUic');
        if (ui && !ui.value) { toast('Pilih UIC dulu.', true); return false; }
        if (ki && jp.WajibKeterangan && !ket) { toast('Keterangan wajib diisi.', true); return false; }
        if (jalan(ket, ui ? ui.value : '') === false) return false; if (kontrak(kid) && KD.bool(kontrak(kid).k.Arsip)) renderDrawer(false); } }]);
    else jalan();
  }, 0); };
  const ps = $d('#dpic'); if (ps && !ps.disabled) ps.onchange = () => { if (!aturPicUndo(kid, ps.value)) ps.value = (kontrak(kid) || b).k.PIC || ''; };   // v5.4.0 (4C): + Batalkan 8 detik
  if ($d('#dmore')) $d('#dmore').onclick = e => { e.stopPropagation(); menuAksi($d('#dmore'), menuDrawer(b, lama)); };   // v5.4.0 (4A)
  if ($d('#dsrc')) $d('#dsrc').onclick = () => { S.dtab = 'sheet'; renderDrawer(false, true); };
  bindTerkait(root, b, ro);
  const dw = $d('.drawer'), hero = $d('.dhero');   // v5.4.0 (8A): di HP nomor singkat muncul di bar kecil setelah kepala tergulir
  if (dw && hero) { dw.onscroll = () => dw.classList.toggle('scrolled', dw.scrollTop > hero.offsetTop + 40); dw.onscroll(); }
  if ($d('#dunarsip')) $d('#dunarsip').onclick = () => bukaArsipModal(b);
  if ($d('#reopenLama')) $d('#reopenLama').onclick = () => reopenModal(b, true);
  if (ro) return;
  $$d('.ost').forEach(btn => btn.onclick = () => pindahTahap(b, btn.dataset.b, btn.dataset.t));
  $$d('[data-isibast]').forEach(x => x.onclick = () => isiTanggalBastModal(b, x.dataset.isibast));
  $$d('[data-baku]').forEach(x => x.onclick = () => ubahBakuModal(b, x.dataset.baku));
  $$d('[data-bakuputus]').forEach(x => x.onclick = () => { const [kol, pakai] = x.dataset.bakuputus.split('|'); const y = KD.kolBaku(b.k).find(z => z.kol === kol); if (y && y.mirip) putusNama(y.tulis, y.mirip, pakai === '1'); });
  if ($d('#addBast')) $d('#addBast').onclick = () => bastModal(b, null);
  $$d('[data-editb]').forEach(x => x.onclick = () => bastModal(b, x.dataset.editb));
  if ($d('#addKend')) $d('#addKend').onclick = () => kendalaModal(b);
  $$d('[data-tutup]').forEach(x => x.onclick = () => modal('Kendala selesai?', `<label class="of"><span>Catatan (opsional)</span><input class="inp" id="mCat" maxlength="200" placeholder="mis. dokumen revisi sudah diterima"></label>`,
    [{ l: 'Batal' }, { l: 'Tandai selesai', pri: true, fn: d => { if (jalankanOp('kendala.tutup', kid, dariDetail({ id: x.dataset.tutup, catatan: d.querySelector('#mCat').value }))) toast('Kendala ditandai selesai.'); } }]));
  if ($d('#editK')) $d('#editK').onclick = () => openKontrakForm(b);

}
document.addEventListener('keydown', e => {
  if (!S.drawer || e.target.closest('input,select,textarea') || document.querySelector('#overlay-root .scrim')) return;
  if (e.key === 'j' || e.key === 'J') stepDrawer(1); else if (e.key === 'k' || e.key === 'K') stepDrawer(-1);
});

/* ---------- aksi detail ---------- */
function pindahTahap(b, bastId, ke) {
  const x = b.bast.find(z => z.BASTID === bastId), dari = T(x.KodeTahap), t = T(ke);
  if (!x || x.KodeTahap === ke) return;
  if (sertimTerkunci(x, t)) { toast(KD.PESAN_BAST_DULU, true); return; }
  const mundur = dari && t.Urutan < dari.Urutan;
  const hari = hariIniStr(), done = t.Kode === KD.KODE_BAST_DONE, adaDetil = !!String(b.k.UpdateDetil || '').trim();
  modal(`${mundur ? 'Mundur' : 'Pindah'} ke ${esc(t.Label)}?`, `<div class="muted">${esc(namaBast(x.BASTID))}: ${esc(dari ? dari.Label : x.KodeTahap)} → <b>${esc(t.Label)}</b>${t.Penutup ? '. Ini tahap penutup: BAST menjadi <b>Closed</b>, UIC otomatis <b>AR</b>.' : ''}</div>
    ${done ? `<label class="of"><span>Tanggal BAST Done (wajib)</span><input class="inp" type="date" id="mTglD" value="${esc(x.TglBastDone || hari)}" max="${hari}"><small>Tanggal yang tertulis di dokumen BAST. Ditulis ke UPDATE SI: BAST DONE tanggal dd/mm/yyyy.</small></label>` : ''}
    ${t.Penutup ? `<label class="of"><span>Tanggal serah terima ke AR (wajib)</span><input class="inp" type="date" id="mTglS" value="${esc(x.TglSertimAR || hari)}" max="${hari}"></label>
      <label class="of"><span>Nama penerima di AR (wajib)</span><input class="inp" id="mPen" maxlength="80" list="mPenList" value="${esc(x.PenerimaAR || '')}" placeholder="ketik nama"><datalist id="mPenList">${namaPenerimaAR().map(n => `<option value="${esc(n)}">`).join('')}</datalist><small>Ketik bebas; nama yang pernah dipakai muncul sebagai saran.</small></label>` : ''}
    ${adaDetil ? `<div class="note info" style="font-size:12.5px">${ic('edit', 's')}<span class="tx">Update detil dikosongkan setelah pindah tahap (isi lama tetap ada di Riwayat), supaya sheet unit tidak menerima update lama.</span></div>` : ''}
    ${mundur ? '<label class="of"><span>Keterangan (wajib saat mundur)</span><input class="inp" id="mKet" maxlength="200" placeholder="mis. eviden kurang, kembali dikompulir"></label>' : ''}`,
    [{ l: 'Batal' }, { l: mundur ? 'Mundur' : 'Pindah', pri: true, fn: d => {
      const ket = d.querySelector('#mKet') ? d.querySelector('#mKet').value.trim() : '';
      if (mundur && !ket) { toast('Mundur tahap wajib disertai keterangan.', true); return false; }
      const data = { id: bastId, ke, ket };
      if (done) { data.TglBastDone = d.querySelector('#mTglD').value; if (!data.TglBastDone) { toast('Tanggal BAST Done wajib diisi.', true); return false; } }
      if (t.Penutup) { data.TglSertimAR = d.querySelector('#mTglS').value; data.PenerimaAR = d.querySelector('#mPen').value.trim();
        if (!data.TglSertimAR) { toast('Tanggal serah terima AR wajib diisi.', true); return false; } if (!data.PenerimaAR) { toast('Nama penerima di AR wajib diisi.', true); return false; } }
      delete S.updDraft[b.k.KontrakID];
      const bantu = b.k.PIC && b.k.PIC !== S.me.alias && !KD.picAmbil(b.k, ctxKlien());   // v4.9.0: ADMIN / tanpa alias tetap "bantu"; MASTER lain → PIC pindah
      const ob = document.querySelector('#sheet-root .ostbar i');
      GD.tahap = { kid: b.k.KontrakID, bid: bastId, dari: x.KodeTahap, ke, hari: KD.hariSejak(x.TglTahapMulai, D.hariIni || hariIniStr()), lebar: ob ? ob.style.width : '', t0: performance.now() };   // v5.14.0 (4A)
      if (jalankanOp('bast.tahap', b.k.KontrakID, dariDetail(data))) toast(`${namaBast(x.BASTID)} → ${t.Label}${bantu ? ' (dicatat: membantu PIC ' + b.k.PIC + ')' : ''}${adaDetil ? '. Update detil dikosongkan; isi lama ada di Riwayat' : ''}.`);
    } }]);
}
/** v5.9.0: tahap Sertim AR (penutup) terkunci selama BAST belum punya tanggal BAST Done. */
const sertimTerkunci = (x, t) => !!(t && t.Penutup && !String(x.TglBastDone || '').trim() && KD.bastDoneAktif(D.ref));
/** v5.9.0: Sertim dari file tanpa tanggal BAST → isi tanggal BAST; BAST langsung Sertim AR dengan tanggal Sertim tersimpan. */
function isiTanggalBastModal(b, bid) {
  const x = b.bast.find(z => z.BASTID === bid), tp = KD.penutup(D.ref), hari = hariIniStr();
  if (!x || !tp) return;
  modal('Isi tanggal BAST', `<div class="muted">${esc(namaBast(x.BASTID))} · ${esc(b.k.NoKontrak)}. Setelah disimpan, BAST langsung pindah ke <b>${esc(tp.Label)}</b> (Closed) dengan tanggal Sertim di bawah.</div>
    <label class="of"><span>Tanggal BAST Done (wajib)</span><input class="inp" type="date" id="mTglD" value="" max="${hari}"><small>Tanggal yang tertulis di dokumen BAST.</small></label>
    <div class="grid g2"><label class="of"><span>Tanggal Sertim AR (wajib) ${tip(artiIstilah('Sertim', 'AR'))}</span><input class="inp" type="date" id="mTglS" value="${esc(x.TglSertimAR || '')}" max="${hari}"></label>
    <label class="of"><span>Penerima di AR (wajib)</span><input class="inp" id="mPen" maxlength="80" list="mPenList" value="${esc(x.PenerimaAR || '')}"><datalist id="mPenList">${namaPenerimaAR().map(n => `<option value="${esc(n)}">`).join('')}</datalist></label></div>`,
    [{ l: 'Batal' }, { l: 'Simpan', pri: true, fn: d => {
      const data = { id: bid, ke: tp.Kode, TglBastDone: d.querySelector('#mTglD').value, TglSertimAR: d.querySelector('#mTglS').value, PenerimaAR: d.querySelector('#mPen').value.trim() };
      if (!data.TglBastDone) { toast('Tanggal BAST Done wajib diisi.', true); return false; }
      if (!data.TglSertimAR) { toast('Tanggal Sertim AR wajib diisi.', true); return false; }
      if (data.TglSertimAR < data.TglBastDone) { toast('Tanggal Sertim AR tidak boleh sebelum tanggal BAST Done.', true); return false; }
      if (!data.PenerimaAR) { toast('Nama penerima di AR wajib diisi.', true); return false; }
      if (jalankanOp('bast.tahap', b.k.KontrakID, dariDetail(data))) toast(`${namaBast(bid)} → ${tp.Label} (Sertim ${tglId(data.TglSertimAR)}).`);
    } }]);
}
/* ---------- v5.9.0 · nama customer baku ---------- */
const bisaBaku = k => can('kontrak.update') && (String(S.me.role || '').toUpperCase() === 'ADMIN' || (!!S.me.alias && k.PIC === S.me.alias));
function bakuHtml(k, ro) {
  const direct = jc(k) === 'DIRECT', mr = KD.bacaMirip(k), cu = (D.ref.customer || {}).id || {};
  const baris = (kol, lbl) => {
    const id = kol === 'end' ? k.EndCustID : k.CustID, r = cu[id], m = mr[kol] && cu[mr[kol]], tulis = kol === 'end' ? k.EndCustomer : k.NamaPelanggan;
    if (!String(tulis || '').trim()) return '';
    const edit = r && !ro && bisaBaku(k) ? `<button type="button" class="btn sm ghost ikon" data-baku="${kol}" title="Ubah nama baku (semua kontrak ikut berubah)" aria-label="Ubah nama baku">✎</button>` : '';
    // v5.19.0 (4A): satu keputusan untuk semua kontrak dengan nama ini
    const n = m ? KD.normBaku(tulis) : '', nk = m ? (kelompokMirip(false, true).find(g => g.n === n) || { kids: [1] }).kids.length : 0, sibuk = S.bakuSibuk.has(n);
    const putus = m ? `<div class="bakuMirip"><div>Mirip <b>${bedaNama(m.Nama, tulis)}</b>. ${!ro && bisaBaku(k) ? `Keputusan berlaku untuk <b>${nk} kontrak</b> dengan nama ini.` : 'Menunggu keputusan ADMIN atau PIC.'}</div>${!ro && bisaBaku(k) ? `<div class="row"><button type="button" class="btn sm" data-bakuputus="${kol}|1" ${sibuk ? 'disabled' : ''}>Sama, pakai nama itu</button><button type="button" class="btn sm" data-bakuputus="${kol}|0" ${sibuk ? 'disabled' : ''}>Customer beda</button>${sibuk ? '<span class="bspin"></span>' : ''}</div>` : ''}</div>` : '';
    return `<dt>${lbl}${tip('Nama baku dipakai SKM untuk Laporan, Export, dan cari cepat. Nama yang ditulis (dan di sheet unit) tidak diubah.')}</dt><dd data-baku-kol="${kol}"><b>${esc(r ? r.Nama : tulis)}</b>${r ? '' : ' <span class="muted" style="font-size:12px">(sementara: tulisan sendiri)</span>'}${edit}${putus}</dd>`;
  };
  return direct ? baris('pel', 'Nama baku') : baris('pel', 'Customer baku') + baris('end', 'End customer baku');
}
function ubahBakuModal(b, kol) {
  const k = b.k, id = kol === 'end' ? k.EndCustID : k.CustID, r = ((D.ref.customer || {}).id || {})[id];
  if (!r) return;
  const n = semuaKontrak().filter(x => x.k.CustID === id || x.k.EndCustID === id).length;
  modal('Ubah nama baku', `<label class="of"><span>Nama baku</span><input class="inp" id="mBaku" maxlength="120" value="${esc(r.Nama)}"></label>
    <div class="note info" style="font-size:12.5px">${ic('info', 's')}<span class="tx">Ikut berubah: <b>${n}</b> kontrak aktif yang memakai nama baku ini (termasuk milik PIC lain). Tercatat di Log dan Riwayat setiap kontrak. Tulisan di sheet unit tidak diubah.</span></div>`,
    [{ l: 'Batal' }, { l: 'Simpan', pri: true, fn: async d => {
      const nama = d.querySelector('#mBaku').value.trim();
      if (!nama) { toast('Nama baku wajib diisi.', true); return false; }
      try { const res = await call('customer.ubahNama', { CustID: id, nama, kid: k.KontrakID }); if (res.ref) { D.refRaw = res.ref; D.ref = KD.siapkanRef(res.ref); } segarkanTampilan(); if (S.drawer) renderDrawer(false); toast(res.kosong ? 'Nama baku tidak berubah.' : `Nama baku diubah · ${res.n} kontrak ikut berubah.`); }
      catch (e) { modalGagal(e); }
    } }]);
}
/** F4b.1: tanggal BAST Done & serah terima AR di kartu BAST. */
function tglBastHtml(x, ro) {
  if (!x.TglBastDone && !x.TglSertimAR) return '';
  const close = KD.bastClose(x, D.ref);
  return `<div class="row" style="gap:6px 14px;font-size:12.5px;margin:6px 0 2px">${x.TglBastDone ? `<span><b>BAST Done</b> tanggal ${esc(tglId(x.TglBastDone))}</span>` : ''}
    ${x.TglSertimAR || close ? `<span><b>Serah terima AR</b> tanggal ${esc(tglId(x.TglSertimAR)) || '—'} · penerima ${x.PenerimaAR ? `<b>${esc(x.PenerimaAR)}</b>` : '<span style="color:var(--warn);font-weight:700">belum diisi</span>'}</span>` : ''}
    ${ro ? '' : `<button class="btn sm ghost" data-editb="${esc(x.BASTID)}" style="padding:2px 10px">${ic('edit', 's')}Ubah</button>`}</div>`;
}
/** Nama penerima AR yang pernah dipakai (saran isian). */
function namaPenerimaAR() { const o = {}; semuaKontrak().forEach(b => KD.hidup(b.bast).forEach(x => { const n = String(x.PenerimaAR || '').trim(); if (n) o[n] = (o[n] || 0) + 1; })); return Object.keys(o).sort((a, c) => o[c] - o[a]).slice(0, 30); }
/** F4b.2: arsip manual (detail atau beberapa kontrak dari tabel) dengan alasan Selesai / Dobel / Batal. */
/** v4.7.0: arsip manual hanya untuk kontrak CLOSE (Selesai). Kontrak batal → kendala CANCEL; kontrak dobel → Gabungkan ke kontrak lain. */
/* v5.4.0 (4A): aksi jarang dipakai pindah ke menu ⋯ */
function menuDrawer(b, lama) {
  const k = b.k, kid = k.KontrakID, aktif = !lama && !KD.bool(k.Arsip), it = [{ i: 'copy', l: 'Salin nomor kontrak', id: 'mSalin', fn: () => copyText(k.NoKontrak, 'Nomor kontrak disalin.') }];
  if (aktif && can('kontrak.update')) it.push({ i: 'sync', l: 'Pindah unit…', s: 'Kontrak diurus unit lain', id: 'mPindah', fn: () => pindahUnitModal(b) });
  // v5.10.0: kontrak saling terkait
  if (aktif && can('kontrak.update') && bebasGrup(b)) it.push({ i: 'link', l: 'Jadikan BAKD / BAST Eksepsi…', s: 'bersama kontrak lain: centang di daftar Kontrak', id: 'mGrup', fn: () => grupBuatModal([kid]) });
  if (aktif && can('kontrak.update') && bebasGrup(b) && daftarGrup().length) it.push({ i: 'link', l: 'Masukkan ke BAKD / BAST Eksepsi…', id: 'mGabung', fn: () => grupGabungModal([kid]) });
  if (aktif && can('kontrak.update') && KD.t(k.IndukID)) it.push({ i: 'x', l: k.Ikut === 'PRECEDING' ? 'Lepas preceding…' : 'Keluarkan dari ' + KD.LABEL_GRUP[k.Ikut] + '…', id: 'mKeluar', fn: () => keluarModal([kid]) });
  if (aktif && can('kontrak.arsip')) it.push('-', { i: 'log', l: 'Arsipkan kontrak…', id: 'darsip', danger: 1, fn: () => arsipModal([kid], () => closeDrawer()) });
  return it;
}
function pindahUnitModal(b) {
  const kid = b.k.KontrakID, uic = (D.ref.uic || []).filter(u => u.Kode !== 'SO-FF').sort((a, c) => (KD.bool(c.Aktif) - KD.bool(a.Aktif)) || (Number(a.Urutan) - Number(c.Urutan)));
  modal('Pindah unit: ' + esc(kid) + '?', `<div class="muted" style="font-size:13px">Kontrak diurus unit lain. Kontrak diarsipkan sebagai <b>Pindah unit</b>: tetap tersimpan, tetap bisa dicari dan dibuka lagi. Ke sheet unit ditulis sekali: UIC tujuan + UPDATE SI dikosongkan.</div>
    <label class="of"><span>UIC tujuan</span><select class="inp" id="mPu">${opsi(uic.map(u => [u.Kode, (u.Label || u.Kode) + (KD.bool(u.Aktif) ? '' : ' (nonaktif)')]), '', '— pilih UIC —')}</select></label>
    <label class="of"><span>Keterangan (wajib)</span><input class="inp" id="mPuKet" maxlength="300" placeholder="mis. dikonfirmasi PIC Mansol 02/12: pindah ke COMM-ENS"></label>`,
    [{ l: 'Batal' }, { l: 'Pindah unit', pri: true, fn: d => {
      const u = d.querySelector('#mPu').value, ket = d.querySelector('#mPuKet').value.trim();
      if (!u) { toast('Pilih UIC tujuan.', true); return false; } if (!ket) { toast('Keterangan wajib diisi.', true); return false; }
      if (!jalankanOp('kontrak.pindahUnit', kid, { UIC: u, catatan: ket })) return false;
      toast(`${kid} pindah unit → ${u} (diarsipkan, bisa dibuka lagi).`);
    } }]);
}
function arsipModal(ids, selesai) {
  if (!ids.length) { toast('Tidak ada kontrak yang bisa diarsipkan (mungkin sudah diarsipkan).', true); return; }
  const close = ids.filter(id => kontrak(id) && kontrak(id).k.StatusKontrak === 'CLOSE'), lain = ids.length - close.length, satu = ids.length === 1 ? kontrak(ids[0]) : null;
  const saranBatal = '<div class="note info" style="font-size:12.5px">' + ic('info', 's') + '<span class="tx"><b>Kontrak batal?</b> Pilih kendala <b>CANCEL</b> di detail kontrak (1 · Kendala): UIC jadi COMM-[segment], nilainya ditulis sekali ke sheet unit, lalu kontrak diarsipkan otomatis dan tetap bisa dicari.</span></div>';
  if (satu && !close.length) {
    // kontrak belum CLOSE: dobel → gabungkan; batal → kendala CANCEL
    modal('Arsipkan ' + esc(ids[0]) + '?', `<div class="muted" style="font-size:13px">Arsip manual hanya untuk kontrak <b>Closed</b> (Selesai). Kontrak ini belum Closed.</div>
      ${saranBatal}
      <div class="of"><span><b>Kontrak dobel?</b> Gabungkan ke kontrak lain</span><input class="inp mono" id="mGb" list="mGbList" placeholder="ketik nomor kontrak atau ID tujuan (mis. K-000044)" maxlength="120">
        <datalist id="mGbList">${semuaKontrak().filter(b => b.k.KontrakID !== ids[0] && !KD.bool(b.k.Arsip)).slice(0, 400).map(b => `<option value="${esc(b.k.KontrakID)}">${esc(b.k.NoKontrak)} · ${esc(custName(b.k))}</option>`).join('')}</datalist>
        <small>Nomor ${esc(satu.k.NoKontrak)} dicatat sebagai nomor lain (alias) kontrak tujuan, lalu kontrak ini diarsipkan "Dobel". Sheet unit yang memakai nomor ini ikut dikenali sebagai kontrak tujuan.</small><div id="mGbKet" class="muted" style="font-size:12.5px" aria-live="polite"></div></div>
      <label class="of"><span>Catatan (boleh kosong)</span><input class="inp" id="mAr" maxlength="200" placeholder="mis. input ganda saat upload"></label>`,
      [{ l: 'Tutup' }, { l: 'Gabungkan', pri: true, bhy: 1, fn: d => gabungKontrak(ids[0], d.querySelector('#mGb').value, d.querySelector('#mAr').value.trim(), selesai) }]);
    // v5.20.1: tombol Gabungkan baru aktif setelah tujuannya ketemu
    const d = document.querySelector('#overlay-root .scrim:last-child'), q = d.querySelector('#mGb'), go = d.querySelector('[data-a="1"]'), ket = d.querySelector('#mGbKet');
    const cek = () => { const tj = tujuanGabung(ids[0], q.value); go.disabled = !tj; ket.innerHTML = tj ? `Tujuan: <b>${esc(tj.k.NoKontrak)}</b> · ${esc(custName(tj.k))}` : q.value.trim() ? 'Belum ada kontrak aktif dengan nomor itu.' : 'Isi kontrak tujuan dulu, baru tombol Gabungkan aktif.'; };
    q.addEventListener('input', cek); q.addEventListener('change', cek); cek();
    return;
  }
  modal(close.length === 1 ? 'Arsipkan ' + esc(close[0]) + '?' : 'Arsipkan ' + close.length + ' kontrak?', `<div class="muted" style="font-size:13px">Alasan: <b>Selesai</b>. Kontrak Closed yang diarsipkan tidak tampil di daftar aktif dan Perlu Perhatian; nilai akhirnya tetap ditulis sekali ke sheet unit. Data tetap tersimpan dan bisa dikembalikan dari filter <b>Diarsipkan</b>.</div>
    ${lain ? `<div class="note warn" style="font-size:12.5px">${ic('warn', 's')}<span class="tx">${lain} kontrak belum Closed dilewati (arsip manual hanya untuk Closed). Dobel: buka kontraknya › Arsipkan › Gabungkan.</span></div>${saranBatal}` : ''}
    <label class="of"><span>Catatan (boleh kosong)</span><input class="inp" id="mAr" placeholder="mis. BAST takeout lengkap" maxlength="200"></label>`,
    [{ l: 'Batal' }, ...(close.length ? [{ l: 'Arsipkan', pri: true, bhy: 1, fn: d => {
      const cat = d.querySelector('#mAr').value.trim();
      const ok = close.filter(id => jalankanOp('kontrak.arsip', id, { jenis: 'SELESAI', catatan: cat })).length;
      toast(ok + ' kontrak diarsipkan' + (close.length - ok ? ' · ' + (close.length - ok) + ' gagal' : '') + (lain ? ' · ' + lain + ' belum Closed dilewati' : '') + '.'); if (selesai) selesai();
    } }] : [])]);
}
/** v4.7.2: kontrak terpilih yang aktif / yang diarsipkan (yang diarsipkan tidak diberi PIC/UIC, hanya bisa dikembalikan). */
const selAktif = () => [...S.sel].filter(id => kontrak(id) && !KD.bool(kontrak(id).k.Arsip));
const selArsip = () => [...S.sel].filter(id => kontrak(id) && KD.bool(kontrak(id).k.Arsip) && can('kontrak.update'));   // v4.9.0: semua MASTER boleh mengembalikan arsip
function restoreModal(ids, selesai) {
  if (!ids.length) return;
  const ada = j => ids.filter(id => KD.jenisArsip(kontrak(id).k) === j).length;
  modal('Kembalikan ' + (ids.length === 1 ? esc(ids[0]) : ids.length + ' kontrak') + ' ke aktif?', `<div class="muted" style="font-size:13px">Kontrak kembali tampil di daftar aktif dan bisa diubah lagi.</div>
    ${ada('KENDALA') + ada('PINDAH') ? `<div class="note info" style="font-size:12.5px">${ic('info', 's')}<span class="tx">${ada('KENDALA') + ada('PINDAH')} kontrak diarsipkan karena kendala / pindah unit: kendalanya diselesaikan, UIC kembali <b>SO-FF</b>, Update detil dikosongkan.</span></div>` : ''}
    <label class="of"><span>Keterangan (boleh kosong)</span><input class="inp" id="mRs" maxlength="200" placeholder="mis. salah arsip / customer jadi lanjut"></label>`,
    [{ l: 'Batal' }, { l: 'Kembalikan', pri: true, fn: d => { const cat = d.querySelector('#mRs').value.trim(); ids.forEach(id => { delete S.updDraft[id]; });
      const ok = ids.filter(id => jalankanOp('kontrak.unarsip', id, { catatan: cat })).length;
      toast(ok + ' kontrak dikembalikan ke aktif' + (ids.length - ok ? ' · ' + (ids.length - ok) + ' gagal' : '') + '.'); if (selesai) selesai(); } }]);
}
/** v4.7.0: kontrak dobel digabung ke kontrak tujuan: nomor (dan nomor lain) jadi alias tujuan, kontrak ini diarsipkan "Dobel". */
function tujuanGabung(kid, q) {
  const qq = String(q || '').trim(), nk = KD.normKey(qq); if (!qq) return null;
  return semuaKontrak().find(b => b.k.KontrakID !== kid && !KD.bool(b.k.Arsip) && (b.k.KontrakID.toUpperCase() === qq.toUpperCase() || (nk && (b.k.NoKontrakNorm === nk || (b.alias || []).some(a => a.AliasNorm === nk))))) || null;
}
function gabungKontrak(kid, q, cat, selesai) {
  const src = kontrak(kid);
  if (!String(q || '').trim()) { toast('Isi nomor kontrak atau ID tujuan.', true); return false; }
  const tj = tujuanGabung(kid, q);
  if (!tj) { toast('Kontrak tujuan tidak ditemukan di kontrak aktif.', true); return false; }
  const nomor = [src.k.NoKontrak].concat((src.alias || []).map(a => a.NoAsli)).filter(no => { const n = KD.normKey(no); return n && n !== tj.k.NoKontrakNorm && !(tj.alias || []).some(a => a.AliasNorm === n); });
  const unik = [...new Map(nomor.map(no => [KD.normKey(no), no])).values()];
  for (const no of unik) if (!jalankanOp('alias.tambah', tj.k.KontrakID, { NoAsli: no, sumber: 'GABUNG', catatan: 'digabung dari ' + kid })) return false;
  if (!jalankanOp('kontrak.arsip', kid, { jenis: 'DOBEL', catatan: 'Digabung ke ' + tj.k.NoKontrak + ' (' + tj.k.KontrakID + ')' + (cat ? ' — ' + cat : '') })) return false;
  toast(kid + ' digabung ke ' + tj.k.KontrakID + (unik.length ? ' · ' + unik.length + ' nomor jadi alias' : '') + '.'); if (selesai) selesai();
}
/** Kembalikan dari arsip; arsip karena kendala (mis. Kontrak Perpanjangan, CANCEL) / pindah unit = Buka lagi (PIC boleh). */
function bukaArsipModal(b, luar) {   // luar = dari tombol notif (PIC tidak pindah)
  const kid = b.k.KontrakID, kend = KD.arsipBukaPic(b.k), pindah = KD.jenisArsip(b.k) === 'PINDAH';
  modal(kend ? 'Buka lagi ' + esc(kid) + '?' : 'Kembalikan ' + esc(kid) + ' dari arsip?', (pindah ? `<div class="muted" style="font-size:13px">Kontrak kembali ke FF: UIC <b>SO-FF</b>, Update detil dikosongkan, kontrak aktif lagi. Status FF ditulis lagi ke sheet unit pada penulisan berikutnya.</div>`
      : kend ? `<div class="muted" style="font-size:13px">Kendala ${esc(b.k.AlasanArsip)} diselesaikan, UIC kembali <b>SO-FF</b>, Update detil dikosongkan, kontrak aktif lagi.</div>` : '<div class="muted" style="font-size:13px">Kontrak kembali tampil di daftar aktif.</div>') +
      (KD.t(b.k.PenggantiID) ? `<div class="note info" style="font-size:12.5px">${ic('info', 's')}<span class="tx">Kaitan ke kontrak pengganti <span class="mono">${esc((kontrak(b.k.PenggantiID) || { k: { NoKontrak: b.k.PenggantiID } }).k.NoKontrak)}</span> dilepas. Kontrak penggantinya tetap ada.</span></div>` : '') +
      `<label class="of"><span>Keterangan (boleh kosong)</span><input class="inp" id="mUa" maxlength="200" placeholder="mis. dikonfirmasi PIC Mansol: kembali ke FF"></label>`,
    [{ l: 'Batal' }, { l: kend ? 'Buka lagi' : 'Kembalikan', pri: true, fn: d => { delete S.updDraft[kid]; const da = { catatan: d.querySelector('#mUa').value.trim() }; if (jalankanOp('kontrak.unarsip', kid, luar ? da : dariDetail(da))) { toast(kend ? kid + ' dibuka lagi.' : kid + ' dikembalikan dari arsip.'); renderDrawer(false); } } }]);
}
function bastModal(b, id, luar) {   // luar = dari Perlu Perhatian (PIC tidak pindah)
  const k = b.k, x = id ? b.bast.find(z => z.BASTID === id) : null, orders = KD.hidup(b.order), usul = KD.dokDefault(jc(k), D.cfg);
  const dipilih = x ? String(x.CakupanOrder).split(',').map(s => s.trim()).filter(Boolean) : orders.map(o => o.NoOrder);
  const sisa = k.JumlahLokasi !== '' ? Math.max(0, Number(k.JumlahLokasi) - KD.hidup(b.bast).filter(z => !x || z.BASTID !== x.BASTID).reduce((a, z) => a + (Number(z.CakupanLokasi) || 0), 0)) : '';
  modal(x ? 'Ubah ' + esc(namaBast(x.BASTID)) : 'Tambah BAST/BAA', `<div class="grid g2" style="gap:12px">
    <label class="of"><span>Dokumen tagih</span><select class="inp" id="bDok">${opsi(aktifRef(D.ref.dokTagih).map(d => [d.Kode, d.Kode + ' · ' + d.Label]), x ? x.DokTagih : usul)}</select><small>Usulan untuk customer ${KD.LABEL_JC[jc(k)]}: ${usul}</small></label>
    <label class="of"><span>Cakupan lokasi</span><input class="inp tnum" id="bCak" type="number" min="0" value="${esc(x ? x.CakupanLokasi : (b.bast.length ? sisa : ''))}" placeholder="${k.JumlahLokasi !== '' ? 'sisa ' + sisa + ' dari ' + esc(k.JumlahLokasi) : 'opsional'}"><small>${k.JumlahLokasi !== '' ? 'Total semua BAST tidak boleh melebihi ' + esc(k.JumlahLokasi) + ' lokasi.' : 'Jumlah lokasi kontrak belum diisi.'}</small></label></div>
    ${orders.length ? `<div class="of"><span>Cakupan order</span><div class="row" style="gap:6px">${orders.map(o => `<label class="chipf ${dipilih.indexOf(o.NoOrder) >= 0 ? 'on' : ''}" style="cursor:pointer"><input type="checkbox" class="bOrd" value="${esc(o.NoOrder)}" ${dipilih.indexOf(o.NoOrder) >= 0 ? 'checked' : ''} style="display:none">${esc(o.JenisOrder)} ${esc(o.NoOrder)}</label>`).join('')}</div></div>` : '<div class="muted" style="font-size:12.5px">Belum ada SO/MI di kontrak ini.</div>'}
    ${x ? `<label class="of"><span>No. dokumen BAST/BAA</span><input class="inp mono" id="bNo" value="${esc(x.NoDokBAST)}" maxlength="80"></label>` : ''}
    ${x && (x.TglBastDone || x.KodeTahap === KD.KODE_BAST_DONE || KD.bastClose(x, D.ref)) ? `<label class="of"><span>Tanggal BAST Done</span><input class="inp" type="date" id="bTglD" value="${esc(x.TglBastDone || '')}"></label>` : ''}
    ${x && (x.TglSertimAR || KD.bastClose(x, D.ref)) ? `<label class="of"><span>Tanggal serah terima AR</span><input class="inp" type="date" id="bTglS" value="${esc(x.TglSertimAR || '')}"></label>
      <label class="of"><span>Nama penerima di AR</span><input class="inp" id="bPen" maxlength="80" list="bPenList" value="${esc(x.PenerimaAR || '')}"><datalist id="bPenList">${namaPenerimaAR().map(n => `<option value="${esc(n)}">`).join('')}</datalist></label>` : ''}
    <label class="of"><span>Keterangan</span><input class="inp" id="bKet" value="${esc(x ? x.Keterangan : '')}" maxlength="200" placeholder="mis. lokasi tahap 1"></label>`,
    [{ l: 'Batal' }, { l: x ? 'Simpan' : 'Tambah', pri: true, fn: d => {
      const data = { DokTagih: d.querySelector('#bDok').value, CakupanLokasi: d.querySelector('#bCak').value.trim(), Keterangan: d.querySelector('#bKet').value,
                     CakupanOrder: [...d.querySelectorAll('.bOrd:checked')].map(c => c.value).join(', ') };
      if (x) { data.id = x.BASTID; data.NoDokBAST = d.querySelector('#bNo').value;
        if (d.querySelector('#bTglD')) data.TglBastDone = d.querySelector('#bTglD').value;
        if (d.querySelector('#bTglS')) { data.TglSertimAR = d.querySelector('#bTglS').value; data.PenerimaAR = d.querySelector('#bPen').value.trim(); } }
      if (!jalankanOp(x ? 'bast.ubah' : 'bast.tambah', k.KontrakID, luar ? data : dariDetail(data))) return false;
      toast(x ? 'BAST diperbarui.' : 'BAST ditambahkan.');
    } }]);
  setTimeout(() => document.querySelectorAll('.bOrd').forEach(c => c.parentElement.onclick = ev => { ev.preventDefault(); c.checked = !c.checked; c.parentElement.classList.toggle('on', c.checked); }), 50);
}
function kendalaModal(b, luar) {   // luar = dari tombol notif (PIC tidak pindah)
  const basts = KD.hidup(b.bast), def = (bottleneck(b) || basts[basts.length - 1]).BASTID;
  const isi = bid => {
    const x = basts.find(z => z.BASTID === bid), close = KD.bastClose(x, D.ref), jenis = aktifRef(D.ref.kendala).filter(j => (!close || j.MemicuReopen) && j.Kode !== KD.KENDALA_PRECEDING);
    return `<label class="of"><span>Jenis kendala</span><select class="inp" id="kJ">${opsi(jenis.map(j => [j.Kode, j.Label + (j.MemicuReopen ? ' · memicu reopen' : '')]))}</select></label>
     ${close ? `<div class="note warn">${ic('warn', 's')}<span class="tx">${esc(namaBast(bid))} sudah <b>Closed</b>. Kendala ini akan <b>membuka kembali (reopen)</b> BAST: siklus bertambah dan kontrak kembali Open.</span></div>
       <label class="of"><span>Kembali ke tahap</span><select class="inp" id="kT">${opsi(D.ref.tahap.filter(t => t.Aktif && !t.Penutup).map(t => [t.Kode, t.Label]), D.cfg.TAHAP_REOPEN || 'DRAFTING')}</select></label>` : ''}
     <label class="of"><span>Keterangan</span><input class="inp" id="kKet" maxlength="300" placeholder="mis. PIC customer cuti s.d. 25 Nov"><small>Masuk ke kolom KENDALA DETIL di sheet unit.</small></label>`;
  };
  modal('Buka kendala', `<label class="of"><span>BAST</span><select class="inp" id="kB">${opsi(basts.map(x => [x.BASTID, namaBast(x.BASTID) + ' · ' + labelTahap(x.KodeTahap) + (KD.bastClose(x, D.ref) ? ' (Closed)' : '')]), def)}</select></label><div id="kIsi">${isi(def)}</div>`,
    [{ l: 'Batal' }, { l: 'Buka kendala', pri: true, fn: d => {
      const data = { bastId: d.querySelector('#kB').value, Jenis: d.querySelector('#kJ').value, Keterangan: d.querySelector('#kKet').value.trim() };
      const kt = d.querySelector('#kT'); if (kt) data.tahapReopen = kt.value;
      if (!jalankanOp('kendala.buka', b.k.KontrakID, luar ? data : dariDetail(data))) return false;
      if (kt) delete S.updDraft[b.k.KontrakID];
      toast(kt ? 'Kendala dibuka dan BAST di-reopen' + (String(b.k.UpdateDetil || '').trim() ? '. Update detil dikosongkan; isi lama ada di Riwayat.' : '.') : 'Kendala dibuka.');
    } }]);
  { const s = document.getElementById('kB'); if (s) s.onchange = () => { document.getElementById('kIsi').innerHTML = isi(s.value); }; }
}
function reopenModal(b) {
  const jenis = aktifRef(D.ref.kendala).filter(j => j.MemicuReopen), basts = KD.hidup(b.bast);
  modal('Buka kembali ' + esc(b.k.KontrakID), `<div class="muted">Reopen terjadi karena return atau revisi. Kontrak dipindah dari arsip ke data aktif dengan ID yang sama; BAST masuk siklus baru dan kendalanya dicatat.</div>
   ${basts.length > 1 ? `<label class="of"><span>BAST</span><select class="inp" id="roB">${opsi(basts.map(x => [x.BASTID, namaBast(x.BASTID) + ' · ' + x.DokTagih]), basts[basts.length - 1].BASTID)}</select></label>` : ''}
   <label class="of"><span>Alasan (kendala pemicu reopen)</span><select class="inp" id="roK">${opsi(jenis.map(j => [j.Kode, j.Label]))}</select></label>
   <label class="of"><span>Keterangan (wajib)</span><input class="inp" id="roKet" maxlength="300" placeholder="mis. customer minta revisi nilai di BAST"></label>
   <label class="of"><span>Kembali ke tahap</span><select class="inp" id="roT">${opsi(D.ref.tahap.filter(t => t.Aktif && !t.Penutup).map(t => [t.Kode, t.Label]), D.cfg.TAHAP_REOPEN || 'DRAFTING')}</select></label>`,
   [{ l: 'Batal' }, { l: 'Buka kembali', pri: true, fn: d => {
     const ket = d.querySelector('#roKet').value.trim();
     if (!ket) { toast('Keterangan wajib diisi.', true); return false; }
     prosesReopenArsip(b.k.KontrakID, { bastId: d.querySelector('#roB') ? d.querySelector('#roB').value : '', Jenis: d.querySelector('#roK').value, Keterangan: ket, tahapReopen: d.querySelector('#roT').value });
   } }]);
}
async function prosesReopenArsip(kid, data) {
  const lp = layarProgres('Membuka kembali ' + kid, ['Memindah kontrak, BAST, SO/MI & riwayat dari arsip', 'Membuka kendala & siklus baru BAST', 'Memperbarui indeks']);
  lp.langkah(0);
  const t = setTimeout(() => lp.langkah(1), 1500);
  try {
    const r = await call('arsip.reopen', Object.assign({ kid }, data));
    clearTimeout(t); lp.langkah(2);
    D.base[kid] = r.bundle; hitungView(kid); S.lama = null; S.arsQ = ''; delete S.riw[kid];
    lp.selesai();
    S.dlist = [kid]; renderDrawer(false); segarkanTampilan(); toast(`${kid} dibuka kembali dan kembali ke data aktif.`);
  } catch (e) { clearTimeout(t); lp.selesai(); modalGagal(e); }
}
function orderModal(b, id) {
  const o = id ? b.order.find(z => z.OrderID === id) : { JenisOrder: 'SO', NoOrder: '', JenisLayanan: '', JenisPekerjaan: '', JumlahLokasi: '', Keterangan: '' };
  const acts = [{ l: 'Batal' }];
  if (id) acts.push({ l: 'Hapus', fn: () => { modal('Hapus ' + esc(o.NoOrder) + '?', '<div class="muted">SO/MI ditandai terhapus (tetap tercatat di Log).</div>', [{ l: 'Batal' }, { l: 'Hapus', pri: true, bhy: 1, fn: () => { if (jalankanOp('order.hapus', b.k.KontrakID, dariDetail({ id }))) toast('SO/MI dihapus.'); } }]); } });
  acts.push({ l: id ? 'Simpan' : 'Tambah', pri: true, fn: d => {
    const v = s => d.querySelector(s).value.trim();
    const data = { o: { OrderID: id || '', JenisOrder: v('#oJ'), NoOrder: v('#oNo'), JenisLayanan: v('#oLay'), JenisPekerjaan: v('#oPek'), JumlahLokasi: v('#oLok'), Keterangan: v('#oKet') } };
    if (!jalankanOp('order.simpan', b.k.KontrakID, dariDetail(data))) return false;
    toast(id ? 'SO/MI diperbarui.' : 'SO/MI ditambahkan.');
  } });
  modal(id ? 'Ubah ' + esc(KD.teksOrder(o)) : 'Tambah SO/MI', `<div class="grid g2" style="gap:12px"><label class="of"><span>Jenis</span><select class="inp" id="oJ">${opsi(['SO', 'MI'], o.JenisOrder)}</select></label><label class="of"><span>No. order *</span><input class="inp mono" id="oNo" value="${esc(o.NoOrder)}" maxlength="60"></label>
   <label class="of"><span>Jenis layanan</span><input class="inp" id="oLay" value="${esc(o.JenisLayanan)}" maxlength="60"></label><label class="of"><span>Jenis pekerjaan</span><input class="inp" id="oPek" value="${esc(o.JenisPekerjaan)}" maxlength="60"></label>
   <label class="of"><span>Jumlah lokasi</span><input class="inp tnum" id="oLok" type="number" min="0" value="${esc(o.JumlahLokasi)}"></label><label class="of"><span>Keterangan</span><input class="inp" id="oKet" value="${esc(o.Keterangan)}" maxlength="200"></label></div>`, acts);
}

/* ---------- form tambah / ubah kontrak (panel geser) ---------- */
function openKontrakForm(b, luar) {   // luar = dari Perlu Perhatian (PIC tidak pindah)
  const k = b ? b.k : null; S.kfmLuar = !!luar;
  S.kfm = k ? { NoKontrak: k.NoKontrak, JenisDok: k.JenisDok, NamaPelanggan: k.NamaPelanggan, EndCustomer: k.EndCustomer, JudulKontrak: k.JudulKontrak, TahunProject: k.TahunProject,
               Populasi: k.Populasi, Segment: k.Segment, NilaiKontrak: k.NilaiKontrak, JumlahLokasi: k.JumlahLokasi, PIC: k.PIC, UIC: k.UIC || '', SOBelum: KD.bool(k.SOBelum) ? 'TRUE' : '', alasan: '',
               soTeks: KD.hidup(b.order).map(o => KD.teksOrder(o)).join(', ') }
            : { NoKontrak: '', JenisDok: '', NamaPelanggan: '', EndCustomer: '', JudulKontrak: '', TahunProject: String(new Date().getFullYear()), Populasi: '', Segment: '', NilaiKontrak: '', JumlahLokasi: '',
                PIC: can('pic.atur') ? '' : (S.me.alias || ''), UIC: aktifRef(D.ref.uic).some(x => x.Kode === 'SO-FF') ? 'SO-FF' : '', SOBelum: '', orders: [{ JenisOrder: 'SO', NoOrder: '', JenisLayanan: '', JenisPekerjaan: '', JumlahLokasi: '' }], buatBast: true, dokTagih: '' };
  S.kfmAwal = isiKForm(S.kfm);
  if (!b && S.kfmDraft) { S.kfm = S.kfmDraft; S.kfmDraft = null; setTimeout(() => toast('Melanjutkan isian kontrak baru yang belum disimpan.'), 200); }
  S.kfmOrig = b || null;
  const keep = S.drawer; S.drawerSimpan = keep;
  renderKForm(true);
  fokusAwal('#overlay-root #fNo', 80);
}
function closeKForm() { const r = document.getElementById('kform-root'); if (r) r.remove(); }
function goyang(el) { if (!el) return; el.classList.remove('goyang'); void el.offsetWidth; el.classList.add('goyang'); toast('Klik Batal atau ✕ untuk menutup. Isian tidak hilang bila diklik di luar.'); }
const isiKForm = F => JSON.stringify(F);
/** Tutup form kontrak: konfirmasi bila isian berubah; isian kontrak BARU yang belum disimpan diingat untuk dibuka lagi (C12). */
async function tutupKFormTanya() {
  const F = S.kfm; if (!F) { closeKForm(); return; }
  const berubah = isiKForm(F) !== S.kfmAwal;
  if (berubah && !S.kfmOrig) { S.kfmDraft = KD.salin(F); closeKForm(); toast('Isian kontrak baru disimpan sementara. Klik Tambah kontrak untuk melanjutkan.'); return; }
  if (berubah && !(await tanya('Buang perubahan?', 'Perubahan data kontrak ini belum disimpan.', 'Buang perubahan', 'Lanjut mengisi'))) return;
  closeKForm();
}
function dupeLokal(no) {
  const nk = KD.normKey(no); if (!nk) return null;
  const own = S.kfmOrig ? S.kfmOrig.k.KontrakID : null;
  return semuaKontrak().find(b => b.k.KontrakID !== own && (b.k.NoKontrakNorm === nk || (b.alias || []).some(a => a.AliasNorm === nk))) || null;
}
/** v5.13.1: di HP yang bergulir panelnya (.drawer), di laptop isinya (.dbody). Dulu selalu .dbody → di HP form meloncat ke atas setiap digambar ulang. */
const gulungForm = root => root && root.querySelector(layarHP() ? '.drawer' : '.dbody');
/** Pesan salah → kotaknya (urutan penting: yang lebih khusus dulu). */
const KF_KOTAK = [[/adendum|nomor baru|ganti kontrak/i, '#fAdd'], [/perikatan/i, '#fgPer'], [/nilai total/i, '#fgNilai'], [/pilih jenis/i, '#fgJenis'], [/no\. order|jenis order|lokasi order/i, '#fSoTeks,[data-o][data-f="NoOrder"]'],
  [/^(no\. kontrak|nomor)/i, '#fNo'], [/judul/i, '#fJudul'], [/tahun/i, '#fTahun'], [/nilai kontrak/i, '#fNilai'], [/jumlah lokasi/i, '#fLok']];
/** v5.13.1: salah isi → kotaknya merah, pesan tepat di bawahnya, form bergulir ke sana (dulu pesan ada di dasar form, tidak terlihat di HP). */
function tunjukErrForm(m) {
  const root = document.getElementById('kform-root'), sc = gulungForm(root); if (!sc) return;
  const kot = (KF_KOTAK.find(x => x[0].test(m)) || [])[1], el = kot && root.querySelector(kot), bawah = root.querySelector('#fErr');
  if (!el) { bawah.innerHTML = `<div class="note crit" role="alert">${ic('warn', 's')}<span class="tx">${esc(m)}</span></div>`; sc.scrollTop = 1e5; return; }
  const s = document.createElement('small'); s.className = 'ferr'; s.id = 'fErrDekat'; s.setAttribute('role', 'alert'); s.textContent = m;
  const baris = el.closest('.orow'); (baris || el).insertAdjacentElement('afterend', s);
  el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'fErrDekat');
  const hapus = () => { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); s.remove(); }; el.addEventListener('input', hapus, { once: true }); el.addEventListener('change', hapus, { once: true });
  const r = el.getBoundingClientRect(), a = sc.getBoundingClientRect();
  sc.scrollTop += r.top - a.top - Math.min(160, a.height * .3);
  el.focus({ preventScroll: true });
}
function renderKForm(opening) {
  const F = S.kfm, O = S.kfmOrig, baru = !O;
  let root = document.getElementById('kform-root');
  if (!root) { root = document.createElement('div'); root.id = 'kform-root'; document.getElementById('overlay-root').appendChild(root); }
  const scEl = gulungForm(root), sc = scEl ? scEl.scrollTop : 0, d = dupeLokal(F.NoKontrak), jcF = KD.jenisCustomer(F.NamaPelanggan, F.EndCustomer), usul = KD.dokDefault(jcF, D.cfg);
  const nomorBerubah = O && KD.normKey(F.NoKontrak) !== O.k.NoKontrakNorm && F.NoKontrak.trim();
  const nilai = KD.bacaRupiah(F.NilaiKontrak), ikutK = baru ? !!F.grup : ikutGrup(O.k);   // v5.10.0: nilai & PIC ikut BAKD / BAST Eksepsi
  root.innerHTML = `<div><div class="dscrim" id="kfScrim" style="z-index:60;${opening ? '' : 'animation:none'}"></div>
  <aside class="drawer" role="dialog" aria-modal="true" aria-label="${baru ? 'Tambah kontrak' : 'Ubah kontrak'}" style="width:min(680px,100vw);z-index:61;${opening ? '' : 'animation:none'}">
   <div class="dhead" style="padding-bottom:14px"><div class="dtop"><button class="iconbtn" id="kfClose" aria-label="Tutup">${ic('x')}</button><div><div class="eyebrow">${baru ? 'Kontrak baru' : 'Ubah kontrak · ' + esc(custName(O.k))}</div><div class="kfno ${baru ? '' : 'no'}">${baru ? 'Tambah kontrak' : esc(O.k.NoKontrak)}</div></div></div></div>
   <div class="dbody">
    <div class="sect"><div class="eyebrow">Identitas</div>
     <label class="of"><span>No. kontrak *</span><input class="inp mono" id="fNo" value="${esc(F.NoKontrak)}" maxlength="120" autocomplete="off" spellcheck="false"></label>
     <div id="fDupe">${d ? `<div class="dupe">${ic('warn', 's')} Nomor ini sudah terdaftar sebagai <b>${esc(d.k.KontrakID)}</b> (${esc(custName(d.k))}). <button type="button" class="btn sm ghost" data-buka="${esc(d.k.KontrakID)}">Buka</button></div>` : F.NoKontrak ? `<div class="muted" style="font-size:12.5px;margin-top:4px">Huruf besar-kecil dan spasi tidak berpengaruh waktu SKM mencocokkan nomor.</div>` : ''}</div>
     ${nomorBerubah ? `<label class="of"><span>Alasan koreksi nomor</span><input class="inp" id="fAlasan" value="${esc(F.alasan)}" maxlength="200" placeholder="mis. salah ketik, sesuai dokumen kontrak"><small>Nomor lama <span class="mono">${esc(O.k.NoKontrak)}</span> disimpan sebagai <b>nomor lama</b>, supaya baris di sheet unit tetap dikenali. ID ${esc(O.k.KontrakID)} tidak berubah.</small></label>` : ''}
     <label class="of"><span>Judul kontrak *</span><input class="inp" id="fJudul" value="${esc(F.JudulKontrak)}" maxlength="200"></label>
     <div class="grid g2" style="gap:12px">
      <label class="of"><span>Tahun project</span><input class="inp tnum" id="fTahun" value="${esc(F.TahunProject)}" maxlength="4" inputmode="numeric"></label></div></div>
    ${kformTerkaitHtml(F, O)}
    <div class="sect"><div class="eyebrow">Customer</div>
     <div class="grid g2" style="gap:12px"><label class="of"><span>Customer (direct)</span><input class="inp" id="fPel" value="${esc(F.NamaPelanggan)}" maxlength="120"></label><label class="of"><span>End customer</span><input class="inp" id="fEnd" value="${esc(F.EndCustomer)}" maxlength="120"></label></div>
     <div id="fJc">${custPill({ NamaPelanggan: F.NamaPelanggan, EndCustomer: F.EndCustomer })} <span class="muted" style="font-size:12px">· usulan dokumen tagih <b>${usul}</b></span></div></div>
    <div class="sect"><div class="eyebrow">Nilai & referensi</div>
     <div class="grid g2" style="gap:12px"><label class="of"><span>Nilai kontrak</span><input class="inp tnum" id="fNilai" inputmode="numeric" value="${esc(ribuan(F.NilaiKontrak))}" placeholder="mis. 1.250.000.000" ${ikutK ? 'disabled title="Nilai ikut BAKD / BAST Eksepsi"' : ''}><small id="fRp">${F.NilaiKontrak !== '' ? (nilai.e ? '<span style="color:var(--crit)">bukan angka</span>' : rp(nilai.v)) : ''}</small></label>
      <label class="of"><span>Jumlah lokasi</span><input class="inp tnum" id="fLok" type="number" min="1" value="${esc(F.JumlahLokasi)}" placeholder="isi bila BAST parsial"><small>Hanya untuk BAST parsial.</small></label>
      <label class="of"><span>Segment</span><select class="inp" id="fSeg">${opsi(aktifRef(D.ref.segment).map(x => [x.Kode, x.Label]), F.Segment, '—')}</select></label>
      <label class="of"><span>PIC</span><select class="inp" id="fPic" ${can('pic.atur') && !ikutK ? '' : 'disabled'}>${opsi(picList().concat(F.PIC && picList().indexOf(F.PIC) < 0 ? [F.PIC] : []), F.PIC, '— Tanpa PIC —')}</select><small>${can('pic.atur') ? '' : 'PIC sementara = Anda; admin bisa menggantinya.'}</small></label>
      <label class="of"><span>UIC</span><select class="inp" id="fUic">${opsi(aktifRef(D.ref.uic).map(x => x.Kode).concat(F.UIC && !aktifRef(D.ref.uic).some(x => x.Kode === F.UIC) ? [F.UIC] : []), F.UIC, '—')}</select><small>Unit penanggung jawab.</small></label></div></div>
    ${!baru ? `<div class="sect"><div class="eyebrow">SO / MI</div>
     <label class="of"><span>Nomor SO/MI, pisah koma</span><input class="inp mono" id="fSoTeks" value="${esc(F.soTeks)}" placeholder="mis. SO 4100012345, MI 22-0451" ${F.SOBelum ? 'disabled' : ''}><small>Tanpa awalan dianggap SO. Nomor yang dihapus dari daftar ikut dihapus dari kontrak.</small></label>
     <label class="row" style="gap:8px;font-size:13px"><input type="checkbox" class="chk" id="fSoBelum" ${F.SOBelum ? 'checked' : ''} ${F.soTeks.trim() ? 'disabled' : ''}> <span><b>SO/MI belum ditemukan</b> <span class="muted">· dihitung terisi di Kelengkapan data sampai nomornya diisi</span></span></label></div>` : ''}
    ${baru ? `<div class="sect"><div class="eyebrow">SO / MI</div>
     ${F.orders.map((o, i) => `<div class="orow"><select class="inp" data-o="${i}" data-f="JenisOrder" aria-label="Jenis order">${opsi(['SO', 'MI'], o.JenisOrder)}</select><input class="inp mono" data-o="${i}" data-f="NoOrder" value="${esc(o.NoOrder)}" placeholder="No. SO/MI" aria-label="No. order"><input class="inp" data-o="${i}" data-f="JenisLayanan" value="${esc(o.JenisLayanan)}" placeholder="Layanan" aria-label="Layanan"><input class="inp" data-o="${i}" data-f="JenisPekerjaan" value="${esc(o.JenisPekerjaan)}" placeholder="Pekerjaan" aria-label="Pekerjaan"><input class="inp tnum" data-o="${i}" data-f="JumlahLokasi" value="${esc(o.JumlahLokasi)}" placeholder="Lok." aria-label="Lokasi"><button type="button" class="iconbtn" data-odel="${i}" aria-label="Hapus baris">${ic('x', 's')}</button></div>`).join('')}
     <button type="button" class="btn sm ghost" id="fAddO" style="align-self:flex-start">${ic('add', 's')}Tambah SO/MI</button>
     <label class="row" style="gap:8px;font-size:13px"><input type="checkbox" class="chk" id="fSoBelum" ${F.SOBelum ? 'checked' : ''}> <span><b>SO/MI belum ditemukan</b> <span class="muted">· boleh dikosongkan dulu</span></span></label></div>
    ${F.grup ? '' : `<div class="sect"><div class="eyebrow">BAST pertama</div>
     <div class="swrow"><div style="flex:1"><b>Buat BAST-1 sekarang</b><small>Masuk tahap ${esc(labelTahap(KD.tahapPertama(D.ref)))} dengan cakupan semua SO/MI di atas.</small></div><button type="button" class="toggle ${F.buatBast ? 'on' : ''}" id="fBast" aria-pressed="${F.buatBast}" aria-label="Buat BAST-1"></button></div>
     ${F.buatBast ? `<label class="of"><span>Dokumen tagih</span><select class="inp" id="fDok">${opsi(aktifRef(D.ref.dokTagih).map(x => [x.Kode, x.Kode + ' · ' + x.Label]), F.dokTagih || usul)}</select><small>Usulan mengikuti jenis customer; bisa diganti per BAST kapan saja.</small></label>` : ''}</div>`}` : ''}
    <div id="fErr"></div>
   </div>
   <div class="sfoot"><button class="btn" id="kfCancel">Batal</button><button class="btn pri" id="kfSave">${ic('check', 's')}${baru ? 'Simpan kontrak' : 'Simpan perubahan'}</button></div>
  </aside></div>`;
  gulungForm(root).scrollTop = sc;
  bindKForm();
}
function bindKForm() {
  const root = document.getElementById('kform-root'), q = s => root.querySelector(s), F = S.kfm;
  q('#kfClose').onclick = q('#kfCancel').onclick = tutupKFormTanya;
  q('#kfScrim').onclick = () => goyang(root.querySelector('.drawer'));
  const upd = (sel, key, render) => { const el = q(sel); if (!el) return; el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { F[key] = el.value; if (render) render(); }); };
  const segarJc = () => { const j = KD.jenisCustomer(F.NamaPelanggan, F.EndCustomer); q('#fJc').innerHTML = `${custPill({ NamaPelanggan: F.NamaPelanggan, EndCustomer: F.EndCustomer })} <span class="muted" style="font-size:12px">· usulan dokumen tagih <b>${KD.dokDefault(j, D.cfg)}</b></span>`; };
  const segarNo = () => { const pos = q('#fNo').selectionStart; const berubah = S.kfmOrig && (KD.normKey(F.NoKontrak) !== S.kfmOrig.k.NoKontrakNorm) !== !!q('#fAlasan'); if (berubah) { renderKForm(false); const n = q('#fNo'); n.focus(); n.setSelectionRange(pos, pos); return; } const d = dupeLokal(F.NoKontrak); q('#fDupe').innerHTML = d ? `<div class="dupe">${ic('warn', 's')} Nomor ini sudah terdaftar sebagai <b>${esc(d.k.KontrakID)}</b> (${esc(custName(d.k))}). <button type="button" class="btn sm ghost" data-buka="${esc(d.k.KontrakID)}">Buka</button></div>` : F.NoKontrak ? `<div class="muted" style="font-size:12.5px;margin-top:4px">Huruf besar-kecil dan spasi tidak berpengaruh waktu SKM mencocokkan nomor.</div>` : ''; bindBuka(); };
  const bindBuka = () => root.querySelectorAll('[data-buka]').forEach(b => b.onclick = () => { closeKForm(); openDrawer(b.dataset.buka); });
  upd('#fNo', 'NoKontrak', segarNo); upd('#fJudul', 'JudulKontrak'); upd('#fTahun', 'TahunProject'); upd('#fPel', 'NamaPelanggan', segarJc); upd('#fEnd', 'EndCustomer', segarJc);
  // F4b.2: titik ribuan muncul sendiri saat mengetik (tersimpan tetap angka)
  if (q('#fNilai')) q('#fNilai').addEventListener('input', () => { const el = q('#fNilai'); if (!/^[\d.]*$/.test(el.value)) return; const akhir = el.value.length - el.selectionStart, v = ribuan(el.value.replace(/\./g, '')); if (v !== el.value) { el.value = v; const p = Math.max(0, v.length - akhir); try { el.setSelectionRange(p, p); } catch (e) { /* abaikan */ } } });
  upd('#fNilai', 'NilaiKontrak', () => { const n = KD.bacaRupiah(F.NilaiKontrak); q('#fRp').innerHTML = F.NilaiKontrak !== '' ? (n.e ? '<span style="color:var(--crit)">bukan angka</span>' : rp(n.v)) : ''; });
  upd('#fLok', 'JumlahLokasi');
  if (q('#fSoTeks')) q('#fSoTeks').addEventListener('input', () => { const kos = !F.soTeks.trim(); F.soTeks = q('#fSoTeks').value; if (kos !== !F.soTeks.trim()) { const c = q('#fSoBelum'); if (c) c.disabled = !!F.soTeks.trim(); } });
  if (q('#fSoBelum')) q('#fSoBelum').onchange = () => { F.SOBelum = q('#fSoBelum').checked ? 'TRUE' : ''; const t = q('#fSoTeks'); if (t) t.disabled = !!F.SOBelum; }; upd('#fSeg', 'Segment'); upd('#fPic', 'PIC'); upd('#fUic', 'UIC'); upd('#fAlasan', 'alasan'); upd('#fDok', 'dokTagih');
  bindBuka();
  root.querySelectorAll('[data-o]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { F.orders[+el.dataset.o][el.dataset.f] = el.value; }));
  root.querySelectorAll('[data-odel]').forEach(b => b.onclick = () => { F.orders.splice(+b.dataset.odel, 1); renderKForm(false); });
  if (q('#fAddO')) q('#fAddO').onclick = () => { F.orders.push({ JenisOrder: 'SO', NoOrder: '', JenisLayanan: '', JenisPekerjaan: '', JumlahLokasi: '' }); renderKForm(false); };
  if (q('#fBast')) q('#fBast').onclick = () => { F.buatBast = !F.buatBast; renderKForm(false); };
  bindKFormTerkait(root, F);
  q('#kfSave').onclick = simpanKontrak;
}
/** v5.22.0: simpan Ganti kontrak (lewat server). Perubahan lain di form disimpan sendiri dulu, supaya jelas masuk ke kontrak yang mana. */
async function simpanGanti(F, O, f, no, err) {
  const kid = O.k.KontrakID, lain = KD.FIELD_KONTRAK.some(c => String(f[c] ?? '') !== String(O.k[c] ?? '')) || F.soTeks.trim() !== KD.hidup(O.order).map(o => KD.teksOrder(o)).join(', ');
  if (lain) return err('Ada isian lain yang juga berubah. Kosongkan nomor baru, Simpan dulu, lalu buka form ini lagi untuk Ganti kontrak.');
  if (D.antre.some(a => a.kid === kid)) return err('Perubahan sebelumnya masih disimpan. Tunggu sebentar, lalu Ganti kontrak lagi.');
  const btn = document.querySelector('#kform-root #kfSave'); if (btn) busy(btn, true, 'Menyimpan…');
  try {
    const r = await kirimGanti(kid, no); closeKForm();
    if (S.page === 'kontrak') rerenderKontrak(); if (typeof perbaruiBadge === 'function') perbaruiBadge();
    setTimeout(() => openDrawer(r.baru.k.KontrakID), 320);
  } catch (e) { if (btn) busy(btn, false); err(e.pesan || e.message || String(e)); }
}
function simpanKontrak() {
  const F = S.kfm, O = S.kfmOrig, err = m => { renderKForm(false); tunjukErrForm(m); };
  const d = dupeLokal(F.NoKontrak);
  if (d) return err(`No. kontrak sudah terdaftar sebagai ${d.k.KontrakID}. Buka kontrak itu, atau bila penulisannya berbeda, koreksi nomornya di sana.`);
  const f = {}; KD.FIELD_KONTRAK.forEach(c => { if (c in F) f[c] = F[c]; });
  if (!O && F.grup) { delete f.NilaiKontrak; delete f.PIC; return simpanKontrakGrup(F, f, err); }   // v5.10.0
  const add = O ? KD.t(F.adendum) : '';
  if (add) {
    if (KD.normKey(add) === O.k.NoKontrakNorm) return err('Nomor baru sama dengan nomor sekarang.');
    if (F.jenisNomor !== 'GANTI' && F.jenisNomor !== 'ADENDUM') return err('Pilih dulu: Ganti kontrak atau Adendum kontrak.');
    if (KD.normKey(F.NoKontrak) !== O.k.NoKontrakNorm) return err('Koreksi nomor dan nomor baru tidak bisa sekaligus. Simpan salah satu dulu.');
    if (F.jenisNomor === 'GANTI') return simpanGanti(F, O, f, add, err);
    const da = dupeLokal(add); if (da) return err(`No. kontrak adendum sudah terdaftar sebagai ${da.k.KontrakID}.`);
  }
  try {
    if (!O) {
      const kid = jalankanOp('kontrak.buat', null, { f, orders: F.orders, buatBast: F.buatBast, dokTagih: F.buatBast ? (F.dokTagih || '') : '' }, { lempar: true });
      closeKForm(); S.kfmDraft = null; S.kf.st = 'OPEN'; S.kf.q = ''; if (S.page !== 'kontrak') go('kontrak'); else rerenderKontrak();
      setTimeout(() => openDrawer(kid), 320); toast('Kontrak didaftarkan. Nomor kontrak lama di arsip dicek server; bila dobel, Anda diberi tahu.');
    } else {
      const ch = KD.FIELD_KONTRAK.filter(c => String(f[c] ?? '') !== String(O.k[c] ?? '')), soLama = KD.hidup(O.order).map(o => KD.teksOrder(o)).join(', '), soUbah = F.soTeks.trim() !== soLama;
      if (!ch.length && !soUbah && !add) { closeKForm(); toast('Tidak ada perubahan.'); return; }
      const patch = {}; ch.forEach(c => { patch[c] = f[c]; });
      const am = d => S.kfmLuar || 'PIC' in patch ? d : dariDetail(d);   // v4.9.0: PIC diatur manual di form → tidak diambil alih
      if (ch.length || add) jalankanOp('kontrak.ubah', O.k.KontrakID, am(add ? { f: patch, alasan: F.alasan, adendum: add } : { f: patch, alasan: F.alasan }), { lempar: true });
      if (add) { closeKForm(); toast('Adendum dicatat. Nomor sekarang ' + add + '; nomor lama tetap dikenali.'); if (soUbah) jalankanOp('order.daftar', O.k.KontrakID, am({ teks: F.soTeks }), { lempar: true }); return; }
      if (soUbah) jalankanOp('order.daftar', O.k.KontrakID, am({ teks: F.soTeks }), { lempar: true });
      closeKForm(); toast(ch.indexOf('NoKontrak') >= 0 ? 'Disimpan. Nomor lama disimpan sebagai alias.' : 'Data kontrak disimpan.');
    }
  } catch (e) { err(e.message || String(e)); }
}
// v5.0.0 · panel Filter tertutup saat klik di luar / Esc
document.addEventListener('click', () => { if (!S.kfOpen) return; const p = document.getElementById('kfPanel'); if (p && !p.hidden) { S.kfOpen = false; p.hidden = true; } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.kfOpen) { const p = document.getElementById('kfPanel'); S.kfOpen = false; if (p) p.hidden = true; } });
