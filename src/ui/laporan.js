/* ================= F5 · Laporan pengurusan kontrak, Export xlsx, Backup ================= */

/* ---------- halaman Laporan ---------- */
const LP_JENIS = [['TAHUN', 'Tahunan'], ['TRIWULAN', 'Triwulan'], ['BULAN', 'Bulanan'], ['RENTANG', 'Pilih bulan']];
const RATA_MIN = 5;   // v5.12.0 (1.4): rata-rata dari kurang dari 5 kontrak tidak ditampilkan
const nf = n => Number(n || 0).toLocaleString('id-ID');
const hr = v => v === null || v === undefined || v === '' ? '—' : nf(v) + ' hari';
const lpNama = n => n === '(tanpa PIC)' ? 'Belum ada PIC' : n === '(kosong)' ? 'Belum diisi' : n;   // v5.4.0 (1D): kosong ditulis seragam
function lpAwal() {
  const d = new Date(), y = d.getFullYear(), m = d.getMonth() + 1, ym = (yy, mm) => yy + '-' + String(mm).padStart(2, '0');
  const lalu = m === 1 ? ym(y - 1, 12) : ym(y, m - 1);
  const p = { jenis: 'TAHUN', tahun: y, q: Math.ceil(m / 3), bulan: lalu, dari: ym(y, 1), sampai: ym(y, m), f: { pic: '', segment: '', populasi: '', customer: '' }, L: null, memuat: false, err: '', daftar: 'selesai', kel: 'segment', semua: false, fOpen: false };
  // v5.4.0 (5C): pilihan terakhir akun ini (periode + filter) dipakai lagi
  const a = String((S.ux || {}).lp || '').split('|');
  if (LP_JENIS.some(j => j[0] === a[0])) { p.jenis = a[0]; if (+a[1]) p.tahun = +a[1]; if (+a[2] >= 1 && +a[2] <= 4) p.q = +a[2]; if (/^\d{4}-\d\d$/.test(a[3])) p.bulan = a[3]; if (/^\d{4}-\d\d$/.test(a[4])) p.dari = a[4]; if (/^\d{4}-\d\d$/.test(a[5])) p.sampai = a[5]; }
  const fx = String((S.ux || {}).lpf || '').split('|'); ['pic', 'segment', 'populasi', 'customer'].forEach((k, i) => { if (fx[i]) p.f[k] = fx[i]; });
  return p;
}
function lpIngat() { const p = S.lp; uxSet('lp', [p.jenis, p.tahun, p.q, p.bulan, p.dari, p.sampai].join('|')); const f = [p.f.pic, p.f.segment, p.f.populasi, p.f.customer]; uxSet('lpf', f.some(Boolean) ? f.join('|').slice(0, 120) : null); }
function lpBulanList() {
  const d = new Date(), out = [];
  for (let i = 0; i < 48; i++) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1), v = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'); out.push([v, LAP.BLN_PANJANG[x.getMonth()] + ' ' + x.getFullYear()]); }
  return out;
}
function lpPeriode() { const p = S.lp; return { jenis: p.jenis, tahun: p.tahun, q: p.q, bulan: p.bulan, dari: p.dari, sampai: p.sampai }; }
function lpPilihan() {
  const L = S.lp.L, uniq = key => D.siap ? [...new Set(semuaKontrak().map(b => String(b.k[key] || '').trim()).filter(Boolean))].sort() : [];
  if (L && L.pilihan) return L.pilihan;
  return { pic: uniq('PIC'), segment: uniq('Segment'), populasi: uniq('Populasi'), customer: uniq('NamaPelanggan') };
}
function viewLaporan() {
  if (!S.lp) S.lp = lpAwal();
  const p = S.lp, th = new Date().getFullYear(), tahunList = Array.from({ length: 7 }, (_, i) => th - i), pil = lpPilihan(), bl = lpBulanList();
  const selTh = `<select class="inp" id="lpTh" aria-label="Tahun" style="width:auto">${opsi(tahunList.map(String), String(p.tahun))}</select>`;
  const kendali = p.jenis === 'TAHUN' ? selTh
    : p.jenis === 'TRIWULAN' ? `${selTh}<div class="seg" role="group" aria-label="Triwulan">${[1, 2, 3, 4].map(q => `<button type="button" data-lpq="${q}" class="${p.q === q ? 'on' : ''}" title="${['Jan–Mar', 'Apr–Jun', 'Jul–Sep', 'Okt–Des'][q - 1]}">Q${q}</button>`).join('')}</div>`
    : p.jenis === 'BULAN' ? `<select class="inp" id="lpBl" aria-label="Bulan" style="width:auto">${opsi(bl, p.bulan)}</select>`
    : `<select class="inp" id="lpDari" aria-label="Bulan awal" style="width:auto">${opsi(bl.slice().reverse(), p.dari)}</select><span class="muted">s.d.</span><select class="inp" id="lpSampai" aria-label="Bulan akhir" style="width:auto">${opsi(bl, p.sampai)}</select>`;
  const sel = (k, lbl, list) => `<select class="inp" data-lpf="${k}" aria-label="${lbl}">${opsi(list, p.f[k], lbl + ': semua')}</select>`;
  const nF = Object.keys(p.f).filter(k => p.f[k]).length, L = p.L;
  return `<div class="card lp-atur" style="display:flex;flex-direction:column;gap:12px">
    <div class="row lp-bar"><div class="seg" role="group" aria-label="Jenis periode">${LP_JENIS.map(([v, l]) => `<button type="button" data-lpj="${v}" class="${p.jenis === v ? 'on' : ''}">${l}</button>`).join('')}</div>${kendali}
     ${p.jenis === 'TRIWULAN' || p.jenis === 'RENTANG' ? tip(p.jenis === 'TRIWULAN' ? 'Q1 Jan–Mar · Q2 Apr–Jun · Q3 Jul–Sep · Q4 Okt–Des' : 'Rentang bebas, boleh lintas tahun (maks. 36 bulan).') : ''}
     <button type="button" class="btn sm fbtn" id="lpF" aria-expanded="${p.fOpen}">${ic('filter', 's')}Filter${nF ? ` <span class="bdg">${nF}</span>` : ''}</button>
     <span class="sp"></span>
     <span class="muted lp-stamp" id="lpStamp">${L && !p.memuat ? 'Dibuat ' + esc(String(L.dibuat).slice(11, 16)) : ''}${tip('Dihitung di server dari semua kontrak, termasuk yang sudah di arsip tahunan. Membuat ulang ±5–30 detik. Hasil disimpan 6 jam dan dihitung ulang sendiri bila data berubah.', 1)}</span>
     <button type="button" class="btn sm" id="lpBuat" ${p.memuat ? 'disabled' : ''}>${ic('sync', 's')}Buat ulang</button></div>
    <div class="lp-fpanel" id="lpFp" ${p.fOpen ? '' : 'hidden'}>
     <div class="filters">${sel('pic', 'PIC', pil.pic.concat([['(tanpa PIC)', 'Belum ada PIC']]))}${sel('segment', 'Segment', pil.segment)}${sel('populasi', 'Populasi', pil.populasi)}${sel('customer', 'Customer', pil.customer)}</div>
     <div class="row" style="margin-top:10px"><span class="sp"></span>${nF ? '<button type="button" class="btn sm ghost" id="lpFClr">Hapus filter</button>' : ''}<button type="button" class="btn sm pri" id="lpFGo">Terapkan</button></div></div>
  </div>
  <div id="lpHasil">${lpHasil()}</div>`;
}
function lpHasil() {
  const p = S.lp, L = p.L;
  if (p.memuat) return `<div class="card lp-load"><div class="spinner"></div><div><b>Membuat ${esc(lpJudulKira())}…</b><div class="muted" style="font-size:12.5px"><span id="lpDetik">±5–30 detik.</span> Halaman lain tetap bisa dibuka.</div></div></div>`;
  if (p.err) return `<div class="note crit">${ic('warn', 's')}<span class="tx">${esc(p.err)}</span><button class="btn sm" id="lpLagi" style="flex:none">Coba lagi</button></div>`;
  if (!L) return `<div class="card lp-load"><div class="spinner"></div><div><b>Menyiapkan laporan…</b></div></div>`;
  const R = L.ringkas, aktifF = [['pic', 'PIC'], ['segment', 'Segment'], ['populasi', 'Populasi'], ['customer', 'Customer']].filter(([k]) => L.filter[k]);
  const kpi = (l, v, s) => `<div class="kpi"><div class="l">${l}</div><div class="v tnum">${v}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
  const lpSusulan = R => R.nSusulan ? `<br>${nf(R.nSusulan)} kontrak tidak dihitung karena masuk SKM sudah di tahap lanjut, jadi tanggal mulainya tidak diketahui.` : '';
  const adaRata = R.rataLama !== null && R.rataLama !== undefined && R.rataLama !== '', di = lpDi(L);
  return `<div class="lp-doc" style="display:flex;flex-direction:column;gap:16px">
   <div class="row lp-head"><div style="min-width:0;flex:1 1 320px"><h2 style="margin:0;font-size:20px;letter-spacing:-.02em">${esc(L.judul)}</h2>
     <div class="muted" style="font-size:12.5px">${esc(tglId(L.dari))} – ${esc(tglId(L.akhir))}${L.berjalan ? ' (periode berjalan)' : ''}${aktifF.length ? '' : ' · semua PIC'}${L.arsipDibaca && L.arsipDibaca.length ? ' · termasuk arsip ' + esc(L.arsipDibaca.join(', ')) : ''}</div>
     ${aktifF.length ? `<div class="row lp-pills" style="gap:6px;margin-top:6px">${aktifF.map(([k, l]) => `<button type="button" class="afc noprint" data-lprm="${k}" title="Hapus filter ini">${l}: ${esc(lpNama(L.filter[k]))} ${ic('x', 's')}</button><span class="pill p-dim printonly">${l}: ${esc(lpNama(L.filter[k]))}</span>`).join('')}</div>` : ''}</div>
     <button class="btn sm noprint" id="lpCetak">${ic('doc', 's')}Cetak / PDF</button><button class="btn sm ton noprint" id="lpUnduh">${ic('dl', 's')}Unduh xlsx</button></div>
   <div class="kpis lp-kpis">
    ${kpi('Kontrak terdaftar', nf(R.totalKontrak || 0), lpTerdaftar(R.terdaftar))}
    ${kpi('Masuk', nf(R.masuk), di)}
    ${kpi('BAST Done', nf(R.bastDone), 'BAST selesai ' + di + ', termasuk yang sudah CLOSE')}
    ${kpi('Selesai (CLOSE)', nf(R.selesai), 'kontrak' + (R.persenSelesai !== null ? ' · ' + R.persenSelesai + '% dari masuk' : ''))}
    ${kpi('Nilai selesai', R.selesai ? rpShort(R.nilaiSelesai) : 'Rp 0', 'kontrak CLOSE ' + di)}
    ${kpi('Keluar dari FF ' + tip(artiIstilah('FF')), nf(R.keluar), 'CANCEL / pindah unit' + (R.batal ? ' · ' + nf(R.batal) + ' CANCEL' : ''))}
   </div>
   ${adaRata && (Number(R.nRata) || 0) < RATA_MIN ? `<p class="muted lp-cat lp-rata">Rata-rata pengurusan BAST: <b>belum cukup data</b> (baru ${nf(R.nRata)} kontrak, minimal ${RATA_MIN}).${lpSusulan(R)}</p>`
     : adaRata ? `<p class="muted lp-cat lp-rata">Rata-rata pengurusan BAST <b>${hr(R.rataLama)}</b> (median ${hr(R.medianLama)}), dari ${nf(R.nRata)} kontrak.${lpSusulan(R)}</p>`
     : `<p class="muted lp-cat"><b>${R.selesai ? 'Kontrak selesai ' + esc(di) + ' semuanya input susulan (tidak mulai dari tahap pertama).' : 'Belum ada kontrak selesai ' + esc(di) + '.'}</b> Rata-rata lama muncul setelah ada.</p>`}
   ${R.closeTanpaSertim ? `<div class="note warn">${ic('warn', 's')}<span class="tx"><b>${nf(R.closeTanpaSertim)} kontrak CLOSE belum punya tanggal Sertim AR</b>, jadi <b>tidak</b> dihitung selesai. Lengkapi tanggal serah terima AR di BAST-nya (Kontrak › detail).</span></div>` : ''}
   ${lpKartu(L, p)}
   ${lpDaftar(L)}
   <div class="card"><details class="arti"><summary>Arti angka</summary><dl class="kv" style="font-size:13px;margin-top:10px">
    <dt>Kontrak terdaftar</dt><dd>Kontrak masuk / didaftarkan di SKM pada periode itu (tanggal paling awal dari: dibuat, mulai tahap BAST, atau riwayat tahap; untuk data import lama dipakai tanggal dari file bila ada).</dd>
    <dt>Kontrak CLOSE</dt><dd>Kontrak CLOSE <b>dan</b> punya tanggal Sertim AR (serah terima AR) di periode itu (= selesai). Tanggal = tanggal Sertim AR terakhir. CLOSE tanpa tanggal Sertim AR tidak dihitung. Nomor kelompok BAST Eksepsi, serta kontrak yang ikut BAKD atau preceding, juga tidak dihitung supaya tidak dobel. Karena itu angkanya bisa lebih kecil dari Kontrak › CLOSE.</dd>
    <dt>Kontrak CANCEL</dt><dd>Kontrak yang diarsipkan karena kendala CANCEL di periode itu. Tidak dihitung CLOSE.</dd>
    <dt>BAST Done</dt><dd>Jumlah BAST dengan tanggal BAST Done di periode itu.</dd>
    <dt>Kontrak OPEN</dt><dd>Kontrak yang sudah masuk dan belum selesai/keluar di hari terakhir periode (atau hari ini bila periode berjalan).</dd>
    <dt>Rata-rata pengurusan BAST</dt><dd>Hari dari tanggal kontrak masuk <b>tahap pertama</b> di SKM sampai <b>tanggal Sertim AR</b> (tanggal dokumen, bukan tanggal klik), hanya kontrak yang selesai di periode itu. Kontrak input susulan (masuk SKM langsung di tahap lanjut, mis. BAST Done / Sertim AR) tidak ikut rata-rata, tetap dihitung CLOSE di bulan Sertim-nya. Rata-rata per tahap dari perubahan tahap yang tercatat: Sirkulir berakhir di tanggal BAST Done, BAST Done berakhir di tanggal Sertim AR.</dd>
    <dt>Keluar dari FF</dt><dd>Diarsipkan bukan karena selesai: CANCEL, pindah unit, dobel (digabung), kontrak perpanjangan. Tidak dihitung selesai.</dd></dl></details></div>
  </div>`;
}
function lpJudulKira() { const p = S.lp; return p.jenis === 'TAHUN' ? 'Laporan Tahunan ' + p.tahun : p.jenis === 'TRIWULAN' ? 'Laporan Q' + p.q + ' ' + p.tahun : p.jenis === 'BULAN' ? 'Laporan Bulanan' : 'Laporan'; }
/** v5.4.0 (5B): kartu yang kosong tidak ditampilkan; grafik mulai bulan pertama yang ada datanya. */
function lpKartu(L, p) {
  const s = L.seri, i0 = Math.max(0, s.label.findIndex((l, i) => s.masuk[i] || s.selesai[i])), adaSeri = s.masuk.some(Boolean) || s.selesai.some(Boolean);
  const S2 = { per: s.per, label: s.label.slice(i0), masuk: s.masuk.slice(i0), selesai: s.selesai.slice(i0) }, R = L.ringkas; p.seri = S2;
  const k = [];
  if (adaSeri) k.push(`<div class="card lp-wide"><h2>Masuk vs selesai per ${s.per === 'minggu' ? 'minggu' : 'bulan'}${i0 ? `<small>mulai ${esc(s.label[i0])} (${s.per === 'minggu' ? 'minggu' : 'bulan'} pertama ada data)</small>` : ''}<span class="sp"></span><span class="lgd"><span><i style="background:var(--s1)"></i>Masuk</span><span><i style="background:var(--s2)"></i>Selesai${R.selesai ? '' : ' (0)'}</span></span></h2>
    <div class="chart" id="lpCh">${lpGrafik({ seri: S2 })}<div class="ctip" id="lpTip"></div></div>
    <details style="margin-top:10px"><summary>Lihat sebagai tabel</summary><div class="tbl-wrap"><table class="t"><thead><tr><th>${s.per === 'minggu' ? 'Minggu mulai' : 'Bulan'}</th><th class="num">Masuk</th><th class="num">Selesai</th></tr></thead><tbody>
     ${S2.label.map((l, i) => `<tr><td>${esc(l)}</td><td class="num">${S2.masuk[i]}</td><td class="num">${S2.selesai[i]}</td></tr>`).join('')}<tr style="font-weight:700"><td>Total</td><td class="num">${nf(R.masuk)}</td><td class="num">${nf(R.selesai)}</td></tr></tbody></table></div></details></div>`);
  if (L.tahap.some(x => x.n)) k.push(`<div class="card"><h2>Rata-rata hari di tiap tahap ${tip('Dari Riwayat tahap (tanggal masuk tahap → tahap berikutnya), untuk tahap yang dimulai di periode ini. Tahap terlama = hambatan utama.')}</h2>${lpTahap(L)}</div>`);
  if (L.kendala.length) { const kRata = L.kendala.some(x => x.rata !== null && x.rata !== undefined && x.rata !== '');   // v5.5.0 (7A/7E)
    k.push(`<div class="card"><h2>Kendala per jenis</h2><div class="tbl-wrap only-dsk"><table class="t lp-kend"><thead><tr><th>Kendala</th><th class="num">Dibuka</th><th class="num">Selesai</th>${kRata ? '<th class="num">Rata hari</th>' : ''}<th class="num">Masih aktif</th></tr></thead><tbody>
     ${L.kendala.map(x => `<tr><td><span class="lpkn">${esc(x.label)}</span>${x.arsip ? ` <span class="pill p-dim lpar" title="Kontrak dengan kendala ini dipindah ke arsip">berakhir di arsip</span>` : ''}</td><td class="num">${nf(x.buka)}</td><td class="num">${nf(x.selesai || 0)}</td>${kRata ? `<td class="num">${hr(x.rata)}</td>` : ''}<td class="num">${nf(x.aktif || 0)}</td></tr>`).join('')}</tbody></table></div>
     <div class="only-hp lpkl">${L.kendala.map(x => `<div><b>${esc(x.label)}</b> · ${nf(x.buka)} dibuka · ${nf(x.selesai || 0)} selesai${x.arsip ? ' · berakhir di arsip' : ' · ' + nf(x.aktif || 0) + ' aktif'}</div>`).join('')}</div></div>`); }
  if (L.pic.length) k.push(`<div class="card"><h2>Per PIC ${tip('PIC = PIC kontrak saat ini (untuk kontrak selesai: PIC terakhir).')}</h2>${lpTabelKel(L.pic, 'PIC', true)}</div>`);
  const kel = [['segment', 'Segment'], ['populasi', 'Populasi'], ['jenisCustomer', 'Jenis customer'], ['customer', '10 customer teratas']].filter(([x]) => (L[x] || []).length);
  if (kel.length) { const kk = kel.some(([x]) => x === p.kel) ? p.kel : kel[0][0];
    k.push(`<div class="card lpkel"><h2>Per kelompok<span class="sp"></span><span class="seg noprint" role="group" aria-label="Kelompok">${kel.map(([x, l]) => `<button type="button" data-lpk="${x}" class="${kk === x ? 'on' : ''}">${l}</button>`).join('')}</span></h2>
    ${lpTabelKel(L[kk] || [], { segment: 'Segment', populasi: 'Populasi', jenisCustomer: 'Jenis customer', customer: 'Customer' }[kk], kk !== 'customer')}</div>`); }
  const nb = k.length - (adaSeri ? 1 : 0); if (nb % 2 === 1) k[k.length - 1] = k[k.length - 1].replace('<div class="card">', '<div class="card lp-wide">');   // kartu ganjil terakhir: selebar penuh
  return `<div class="grid g2 lp-g2">${k.join('')}</div>`;
}
/** v5.5.0 (7C): "di 2026" / "di Q1 2026" / "di Desember 2026" / "di periode ini". */
function lpDi(L) {
  const j = String(L.judul || '');
  if (L.jenis === 'TAHUN') return 'di ' + String(L.dari).slice(0, 4);
  if (L.jenis === 'TRIWULAN') { const m = j.match(/Q\d \d{4}/); return m ? 'di ' + m[0] : 'di periode ini'; }
  if (L.jenis === 'BULAN') return 'di ' + j.replace(/^Laporan Bulan /, '');
  return 'di periode ini';
}
/** v5.5.0 (2D): rincian kontrak terdaftar yang jumlahnya pas. */
function lpTerdaftar(t) {
  if (!t) return '';
  return [[t.open, 'OPEN'], [t.close, 'CLOSE'], [t.cancel, 'CANCEL'], [t.arsip, 'diarsipkan lain']].filter(([n]) => n).map(([n, l]) => nf(n) + ' ' + l).join(' · ') || 'belum ada';
}
function lpTabelKel(list, judul, denganKendala) {
  const tot = list.reduce((a, x) => ({ masuk: a.masuk + x.masuk, selesai: a.selesai + x.selesai, nilai: a.nilai + x.nilai, kendala: a.kendala + x.kendala, open: a.open + x.open }), { masuk: 0, selesai: 0, nilai: 0, kendala: 0, open: 0 });
  // v5.4.0 (5B) / v5.5.0 (7A): kolom yang semuanya kosong disembunyikan, tanpa catatan
  const kN = list.some(x => x.nilai), kR = list.some(x => x.rata !== null && x.rata !== undefined && x.rata !== ''), kK = denganKendala && list.some(x => x.kendala);
  return `<div class="tbl-wrap lpw"><table class="t"><thead><tr><th>${esc(judul)}</th><th class="num">Masuk</th><th class="num">Selesai</th>${kN ? '<th class="num">Nilai selesai</th>' : ''}${kR ? '<th class="num">Rata lama</th>' : ''}${kK ? '<th class="num">Kendala</th>' : ''}<th class="num">OPEN akhir</th></tr></thead><tbody>
   ${list.map(x => `<tr><td>${/^\(/.test(x.nama) ? `<span class="bd">${esc(lpNama(x.nama))}</span>` : esc(x.nama)}</td><td class="num">${nf(x.masuk)}</td><td class="num">${nf(x.selesai)}</td>${kN ? `<td class="num">${x.nilai ? rpShort(x.nilai) : '—'}</td>` : ''}${kR ? `<td class="num">${hr(x.rata)}</td>` : ''}${kK ? `<td class="num">${nf(x.kendala)}</td>` : ''}<td class="num">${nf(x.open)}</td></tr>`).join('') || `<tr><td colspan="7" class="muted" style="text-align:center;padding:18px">Tidak ada data.</td></tr>`}
   ${list.length > 1 && judul !== 'Customer' ? `<tr style="font-weight:700"><td>Total</td><td class="num">${nf(tot.masuk)}</td><td class="num">${nf(tot.selesai)}</td>${kN ? `<td class="num">${tot.nilai ? rpShort(tot.nilai) : '—'}</td>` : ''}${kR ? '<td class="num"></td>' : ''}${kK ? `<td class="num">${nf(tot.kendala)}</td>` : ''}<td class="num">${nf(tot.open)}</td></tr>` : ''}</tbody></table></div>
`;
}
function lpTahap(L) {
  const ada = L.tahap.filter(x => x.n), max = Math.max(1, ...ada.map(x => x.rata || 0));
  if (!ada.length) return '<div class="muted" style="font-size:13px">' + (L.ringkas.mulaiRata && L.dari < L.ringkas.mulaiRata ? 'Rata-rata hari dihitung untuk kontrak yang masuk SKM mulai ' + esc(tglId(L.ringkas.mulaiRata)) + '.' : 'Belum ada perpindahan tahap di periode ini.') + '</div>';
  return `<div class="hb">${ada.map(x => `<span title="${esc(x.label)}" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.label)}</span><div><div class="bar" style="width:${Math.max(2, (x.rata || 0) / max * 100)}%"></div></div><span class="val">${hr(x.rata)}${x.lewat ? ` <span class="muted" style="font-weight:500;font-size:12.5px" title="lewat batas ${x.batas} hari">· ${x.lewat} lewat</span>` : ''}</span>`).join('')}</div>`;
}
const LP_DAFTAR = [['selesai', 'Selesai'], ['masuk', 'Masuk'], ['open', 'OPEN akhir periode'], ['keluar', 'Keluar dari FF']];
function lpDaftar(L) {
  const p = S.lp, list = L.daftar[p.daftar] || [], tampil = p.semua ? list : list.slice(0, 50), klik = can('kontrak.lihat');
  const kol = { selesai: ['Sertim AR', r => esc(tglId(r.tgl)), 'Lama', r => hr(r.lama)], masuk: ['Masuk', r => esc(tglId(r.masuk)), 'Status', r => esc(r.status)],
    open: ['Tahap', r => esc(labelTahap(r.tahap)), 'Umur', r => hr(r.umur)], keluar: ['Tanggal', r => esc(tglId(r.tgl)), 'Jenis', r => esc(r.jenis)] }[p.daftar];
  return `<div class="card"><h2>Daftar kontrak ${tip((klik ? 'Klik baris untuk membuka detail kontrak (kontrak di arsip juga bisa). ' : '') + 'Daftar lengkap ada di file xlsx.')}<span class="sp"></span><span class="seg noprint" role="group" aria-label="Daftar">${LP_DAFTAR.map(([k, l]) => `<button type="button" data-lpd="${k}" class="${p.daftar === k ? 'on' : ''}">${l} <b class="tnum">${nf((L.daftar[k] || []).length)}</b></button>`).join('')}</span></h2>
   <div class="tbl-wrap"><table class="t"><thead><tr><th>Kontrak</th><th>PIC</th><th class="num">Nilai</th><th>${kol[0]}</th><th class="num">${kol[2]}</th></tr></thead><tbody>
   ${tampil.map(r => { const bisa = klik && (r.pic || can('pic.atur'));   // v4.9.1: kontrak tanpa PIC tidak bisa dibuka user tanpa Atur PIC
     return `<tr class="${bisa ? 'click' : ''}" ${bisa ? `data-lpk-id="${esc(r.kid)}"` : `title="${klik ? 'Belum ber-PIC: tidak bisa dibuka' : ''}"`}><td><span class="no mono" style="font-size:12.5px">${esc(r.no)}</span>${r.lokasi && r.lokasi !== 'AKTIF' ? ` <span class="pill p-dim" style="font-size:12.5px">arsip ${esc(String(r.lokasi).replace('ARSIP_', ''))}</span>` : ''}<span class="sub">${esc(r.end || r.cust)} · ${esc(r.judul)}</span>${p.daftar === 'keluar' && r.alasan ? `<span class="sub">${esc(r.alasan)}</span>` : ''}</td><td>${esc(r.pic) || '<span class="bd">Belum ada</span>'}</td><td class="num">${r.nilai ? rp(r.nilai) : '<span class="muted" title="Belum diisi">—</span>'}</td><td class="tnum">${kol[1](r)}</td><td class="num">${kol[3](r)}</td></tr>`; }).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:18px">Tidak ada kontrak.</td></tr>'}
   </tbody></table></div>
   ${list.length > tampil.length ? `<div class="row noprint" style="justify-content:center;margin-top:10px"><button class="btn sm" id="lpSemua">Tampilkan semua (${nf(list.length)})</button></div>` : ''}</div>`;
}
/** Batas atas sumbu = 4 × langkah bulat (1, 2, 5 × 10^k) supaya angka sumbu selalu bilangan bulat. */
function lpSkala(v) { const raw = Math.max(1, v) / 4, p = Math.pow(10, Math.floor(Math.log10(raw))); for (const m of [1, 2, 2.5, 3, 5, 10]) if (m * p >= raw && Number.isInteger(m * p)) return m * p * 4; return Math.ceil(raw) * 4; }
function lpGrafik(L) {
  const lebar = ((document.getElementById('content') || {}).clientWidth || 1000) - 60;   // v5.4.0: digambar seukuran kartu (teks tidak membesar)
  const s = L.seri, n = s.label.length, W = Math.max(560, lebar, n * 34), H = 252, Lf = 38, Rt = 8, T = 34, B = 28, max = lpSkala(Math.max(1, ...s.masuk, ...s.selesai));
  const pw = W - Lf - Rt, ph = H - T - B, slot = pw / n, bw = Math.max(3, Math.min(16, slot / 2 - 4)), y = v => T + ph - v / max * ph;
  const bar = (x, v, c) => { if (!v) return ''; const top = y(v), hh = T + ph - top, r = Math.min(4, hh, bw / 2); return `<path fill="${c}" d="M${x},${T + ph}V${top + r}Q${x},${top} ${x + r},${top}H${x + bw - r}Q${x + bw},${top} ${x + bw},${top + r}V${T + ph}Z"/>`; };
  let h = '';
  for (let i = 0; i <= 4; i++) { const v = max / 4 * i; h += `<line class="gl" x1="${Lf}" x2="${W - Rt}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${Lf - 6}" y="${y(v) + 4}" text-anchor="end">${nf(v)}</text>`; }
  const tiap = Math.ceil(n / Math.floor(W / 46));
  s.label.forEach((l, i) => {
    const cx = Lf + slot * i + slot / 2;
    h += `<rect class="hit" data-i="${i}" x="${Lf + slot * i + 1}" y="${T}" width="${Math.max(1, slot - 2)}" height="${ph}" rx="6"/>` + bar(cx - bw - 1, s.masuk[i], 'var(--s1)') + bar(cx + 1, s.selesai[i], 'var(--s2)');
    if (n <= 24) { if (s.masuk[i]) h += `<text class="bv" x="${cx - bw / 2 - 1}" y="${y(s.masuk[i]) - 5}" text-anchor="middle">${s.masuk[i]}</text>`; if (s.selesai[i]) h += `<text class="bv" x="${cx + bw / 2 + 1}" y="${y(s.selesai[i]) - 5}" text-anchor="middle">${s.selesai[i]}</text>`; }   // v5.4.0: angka di atas batang
    if (s.impor && s.impor[i] && s.impor[i] * 2 >= s.masuk[i]) h += `<text class="ax imp" x="${cx}" y="${T - 8}" text-anchor="middle"><title>${s.impor[i]} kontrak input susulan (tidak mulai dari tahap pertama) — bukan lonjakan</title>input susulan</text>`;   // v5.5.0 (7D)
    if (i % tiap === 0) h += `<text class="ax" x="${cx}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik jumlah kontrak masuk dan selesai per ${s.per}">${h}</svg>`;
}
let lpDetikT = null;
let lpSeq = 0, lpUbahT = null;
async function buatLaporan() {
  clearTimeout(lpUbahT); const no = ++lpSeq;   // v5.4.0: hanya hasil permintaan terakhir yang dipakai
  const p = S.lp; p.memuat = true; p.err = ''; p.semua = false; lpRender();
  const mulai = Date.now(); clearInterval(lpDetikT);
  lpDetikT = setInterval(() => { const el = document.getElementById('lpDetik'); if (el) el.textContent = 'Menghitung laporan… ' + Math.round((Date.now() - mulai) / 1000) + ' dtk'; else clearInterval(lpDetikT); }, 1000);
  lpIngat();
  let L = null, err = '';
  try { L = await call('laporan.buat', { periode: lpPeriode(), filter: p.f }); } catch (e) { err = e.pesan || String(e); }
  if (no !== lpSeq) return;
  clearInterval(lpDetikT); p.memuat = false; p.L = L; p.err = err;
  if (S.page === 'laporan') lpRender(true);
}
/** v5.4.0: periode/filter berubah → laporan dibuat ulang sendiri (tanpa tombol Buat laporan). */
function lpUbah(segera) { clearTimeout(lpUbahT); lpRender(true); lpUbahT = setTimeout(() => { if (S.page === 'laporan') buatLaporan(); }, segera ? 0 : 500); }
function lpRender(semua) {
  const c = document.getElementById('content'); if (!c || S.page !== 'laporan') return;
  if (semua) { const sc = window.scrollY; c.innerHTML = viewLaporan(); bindLaporan(); window.scrollTo(0, sc); return; }
  const h = document.getElementById('lpHasil'); if (h) { h.innerHTML = lpHasil(); bindLpHasil(); }
}
function bindLaporan() {
  const p = S.lp, $c = s => document.querySelector('#content ' + s), $$c = s => document.querySelectorAll('#content ' + s);
  $$c('[data-lpj]').forEach(b => b.onclick = () => { if (p.jenis === b.dataset.lpj) return; p.jenis = b.dataset.lpj; lpUbah(); });
  $$c('[data-lpq]').forEach(b => b.onclick = () => { p.q = +b.dataset.lpq; lpUbah(); });
  const on = (id, fn) => { const el = $c('#' + id); if (el) el.onchange = () => { fn(el.value); lpUbah(); }; };
  on('lpTh', v => { p.tahun = +v; }); on('lpBl', v => { p.bulan = v; }); on('lpDari', v => { p.dari = v; }); on('lpSampai', v => { p.sampai = v; });
  $c('#lpF').onclick = () => { p.fOpen = !p.fOpen; $c('#lpFp').hidden = !p.fOpen; $c('#lpF').setAttribute('aria-expanded', p.fOpen); };
  $c('#lpFGo').onclick = () => { $$c('[data-lpf]').forEach(el => { p.f[el.dataset.lpf] = el.value; }); p.fOpen = false; lpUbah(true); };
  if ($c('#lpFClr')) $c('#lpFClr').onclick = () => { Object.keys(p.f).forEach(k => { p.f[k] = ''; }); p.fOpen = false; lpUbah(true); };
  $c('#lpBuat').onclick = buatLaporan;
  if (!p.L && !p.memuat && !p.err) setTimeout(() => { if (S.page === 'laporan' && !p.L && !p.memuat) buatLaporan(); }, 0);   // v5.4.0 (5A/5C): langsung tampil
  bindLpHasil();
}
function bindLpHasil() {
  const p = S.lp, L = p.L, $c = s => document.querySelector('#content ' + s), $$c = s => document.querySelectorAll('#content ' + s);
  if ($c('#lpLagi')) $c('#lpLagi').onclick = buatLaporan;
  if (!L || p.memuat || p.err || !$c('#lpUnduh')) return;
  $$c('[data-lprm]').forEach(b => b.onclick = () => { p.f[b.dataset.lprm] = ''; lpUbah(true); });
  $$c('[data-lpk]').forEach(b => b.onclick = () => { p.kel = b.dataset.lpk; lpRender(); });
  $$c('[data-lpd]').forEach(b => b.onclick = () => { p.daftar = b.dataset.lpd; p.semua = false; lpRender(); });
  if ($c('#lpSemua')) $c('#lpSemua').onclick = () => { p.semua = true; lpRender(); };
  $$c('[data-lpk-id]').forEach(tr => tr.onclick = () => { const kid = tr.dataset.lpkId; if (kontrak(kid)) openDrawer(kid); else bukaLama(kid); });
  $c('#lpCetak').onclick = () => window.print();
  $c('#lpUnduh').onclick = async () => {
    const b = $c('#lpUnduh'); busy(b, true, 'Menyiapkan file…');
    try { const r = await call('laporan.unduh', { periode: lpPeriode(), filter: L.filter }); unduhBase64(r.nama, r.base64); toast(r.nama + ' diunduh.'); }
    catch (e) { modalGagal(e); } finally { busy(b, false); }
  };
  // tooltip grafik
  const box = $c('#lpCh'), tip = $c('#lpTip');
  if (box && box.scrollWidth > box.clientWidth) box.scrollLeft = box.scrollWidth;   // v5.4.1: layar sempit → bulan terbaru langsung terlihat (kanan)
  if (box) box.querySelectorAll('rect.hit').forEach(r => {
    r.onmousemove = e => {
      const i = +r.dataset.i, bb = box.getBoundingClientRect();
      const sr = p.seri || L.seri; tip.innerHTML = `<b>${esc(sr.label[i])}${sr.per === 'minggu' ? ' (minggu)' : ''}</b><br><span style="color:var(--s1)">■</span> Masuk ${sr.masuk[i]}<br><span style="color:var(--s2)">■</span> Selesai ${sr.selesai[i]}`;
      tip.style.display = 'block'; let x = e.clientX - bb.left + 12; if (x + 150 > bb.width) x = e.clientX - bb.left - 150;
      tip.style.left = x + 'px'; tip.style.top = (e.clientY - bb.top - 10) + 'px';
    };
    r.onmouseleave = () => { tip.style.display = 'none'; };
  });
}
/** Dari notif "Laporan tahunan siap": buka halaman Laporan dengan tahun itu. */
function bukaLaporanTahun(th) { S.lp = Object.assign(S.lp || lpAwal(), { jenis: 'TAHUN', tahun: +th || new Date().getFullYear() - 1, L: null, err: '' }); go('laporan'); buatLaporan(); }

/* ---------- Kontrak › Export xlsx ---------- */
function bukaExportModal() {
  const ids = D.siap ? terfilter().map(b => b.k.KontrakID) : [], semuaAktif = D.siap ? semuaKontrak().length : 0, f = S.kf;
  const ket = [f.st ? (f.st === 'ARSIP' ? 'Diarsipkan' : f.st) : 'status semua', f.tahap && labelTahap(f.tahap), f.pic && ('PIC ' + (f.pic === '__none' ? '(tanpa)' : f.pic)), f.uic && ('UIC ' + f.uic), f.seg && ('Segment ' + f.seg), f.sheet && ('Sheet ' + kfNilaiLabel('sheet', f.sheet)), f.cust, f.bln && ('Sertim AR ' + kfNilaiLabel('bln', f.bln)), f.kend && 'kendala', (QUICK.find(x => x[0] === f.quick) || [])[1], f.q && ('"' + f.q + '"')].filter(Boolean).join(' · ');
  const opt = (v, on, isi) => `<label class="opt ${on ? 'on' : ''}"><input type="radio" name="excak" value="${v}" ${on ? 'checked' : ''} ${v === 'filter' && !ids.length ? 'disabled' : ''}><span>${isi}</span></label>`;
  modal('Export kontrak ke Excel', `<div style="display:flex;flex-direction:column;gap:10px">
    <div class="eyebrow">Kontrak yang diambil</div>
    ${opt('filter', ids.length > 0, `<b>Hasil filter sekarang</b> · ${nf(ids.length)} kontrak<br><span class="muted" style="font-size:12px">${esc(ket)}</span>`)}
    ${opt('aktif', !ids.length, `<b>Semua kontrak di database aktif</b> · ${nf(semuaAktif)} kontrak<br><span class="muted" style="font-size:12px">termasuk yang diarsipkan manual tapi belum pindah ke arsip tahunan</span>`)}
    ${opt('semua', false, `<b>Semua, termasuk arsip tahunan</b><br><span class="muted" style="font-size:12px">membaca file SKM_ARSIP_&lt;tahun&gt;, bisa ±30–60 detik</span>`)}
    <div class="eyebrow" style="margin-top:6px">Isi file (tab di Excel)</div>
    <div class="row" style="gap:16px;font-size:13px"><label><input type="checkbox" class="chk" checked disabled> Kontrak</label>${[['BAST', 'BAST', 1], ['SO', 'SO/MI', 1], ['Kendala', 'Kendala', 0], ['Riwayat', 'Riwayat tahap', 0]].map(([k, l, c]) => `<label><input type="checkbox" class="chk" data-extab="${k}" ${c ? 'checked' : ''}> ${l}</label>`).join('')}</div>
    <div class="muted" style="font-size:12px">File dibuat di server; baris judul dibekukan, kolom diberi filter, nilai pakai pemisah ribuan. Tercatat di Log.</div></div>`,
    [{ l: 'Batal' }, { l: ic('dl', 's') + 'Unduh', pri: true, fn: d => {
      const cak = (d.querySelector('[name=excak]:checked') || {}).value || 'aktif', tabs = {};
      d.querySelectorAll('[data-extab]').forEach(c => { tabs[c.dataset.extab] = c.checked; });
      return call('export.kontrak', { cakupan: cak, ids: cak === 'filter' ? ids : [], tabs }).then(r => { unduhBase64(r.nama, r.base64); toast(`${r.nama} · ${nf(r.n)} kontrak diunduh.`); }, e => { modalGagal(e); throw e; });
    } }]);
  const sc = document.querySelector('#overlay-root .scrim:last-child');
  if (sc) sc.querySelectorAll('[name=excak]').forEach(r => r.onchange = () => sc.querySelectorAll('.opt').forEach(o => o.classList.toggle('on', o.querySelector('input').checked)));
}

/* ---------- Sistem › Backup ---------- */
const JENIS_BACKUP = { OTOMATIS: ['p-dim', 'Otomatis'], MANUAL: ['p-acc', 'Manual'], SEBELUM_PULIH: ['p-warn', 'Sebelum pulih'] };
const ukuranFile = b => b > 0 ? (b >= 1048576 ? (b / 1048576).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB') : '—';
const urlSheet = id => 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(id);
function viewBackup() {
  const B = S.backup;
  if (!B) return `<div class="card" style="grid-column:1/-1"><h2>${ic('db', 's')} Backup</h2><div class="muted" style="font-size:13px"><span class="bspin" style="color:var(--accent)"></span> Memuat info backup…</div></div>`;
  const t = B.terakhir, a = B.atur, st = !t ? ['p-warn', 'belum pernah'] : t.ok ? ['p-ok', '● OK'] : ['p-crit', '● GAGAL'];
  return `<div class="card" style="grid-column:1/-1;${t && !t.ok ? 'border-color:var(--crit)' : ''}" id="bkCard"><h2>${ic('db', 's')} Backup database <span class="pill ${st[0]}">${st[1]}</span></h2>
   <div class="grid g2">
    <div style="display:flex;flex-direction:column;gap:12px"><dl class="kv" style="font-size:13px">
      <dt>Terakhir</dt><dd>${t ? `${esc(wkt(t.waktu))} · ${t.jenis === 'MANUAL' ? 'manual' : 'otomatis'}${t.oleh ? ' · ' + esc(t.oleh) : ''}${t.ok ? ' · <span class="mono" style="font-size:12.5px">' + esc(t.nama) + '</span>' : `<div style="color:var(--crit);font-size:12.5px">${esc(t.pesan || '')}</div>`}` : '<span class="muted">belum pernah</span>'}</dd>
      <dt>Berikutnya</dt><dd>${esc(B.berikutnya)}</dd>
      <dt>Pemicu harian</dt><dd>${B.pemicu ? '<span class="pill p-ok">terpasang</span> <span class="muted" style="font-size:12px">tiap hari ±' + String(a.jam).padStart(2, '0') + '.00: backup (hari ' + esc(B.labelHari) + '), backup tahunan, laporan tahunan</span>' : B.pemicu === null ? '<span class="pill p-crit">izin belum lengkap</span> <span class="muted" style="font-size:12px">jalankan setup di editor</span>' : '<span class="pill p-warn">belum terpasang</span>'}</dd>
      <dt>Folder Drive</dt><dd><span class="mono">si_SKM › Backup</span> · milik akun FF · tidak dibagikan</dd>
      <dt>Disimpan</dt><dd>${a.simpan} salinan terakhir (manual ikut dihitung)</dd>
      ${B.pulih ? `<dt>Pulih terakhir</dt><dd>${esc(wkt(B.pulih.waktu))} dari <span class="mono" style="font-size:12.5px">${esc(B.pulih.dari)}</span> oleh ${esc(B.pulih.oleh)}</dd>` : ''}</dl>
     <div class="row"><button class="btn pri sm" id="bkJalan">${ic('db', 's')}Backup sekarang</button>${B.folderUrl ? `<a class="btn sm" href="${esc(B.folderUrl)}" target="_blank" rel="noopener">${ic('link', 's')}Buka folder</a>` : ''}${B.pemicu ? '' : '<button class="btn sm" id="bkPemicu">Pasang pemicu</button>'}</div>
     ${t && !t.ok ? `<div class="note crit">${ic('warn', 's')}<span class="tx">Backup terakhir gagal. Admin mendapat notifikasi; backup otomatis dicoba lagi 1 jam kemudian. Bisa juga klik <b>Backup sekarang</b>.</span></div>` : ''}</div>
    <div style="display:flex;flex-direction:column;gap:14px"><div class="eyebrow">Jadwal</div>
     <div class="grid g2" style="gap:14px"><label class="of"><span>Hari</span><select class="inp" id="bkHari">${opsi(B.pilihanHari.map(h => [h.kode, h.label]), a.hari)}</select></label>
      <label class="of"><span>Jam</span><select class="inp" id="bkJam">${opsi(Array.from({ length: 24 }, (_, i) => [String(i), String(i).padStart(2, '0') + '.00–' + String(i + 1).padStart(2, '0') + '.00']), String(a.jam))}</select></label></div>
     <label class="of"><span>Simpan berapa salinan</span><input class="inp tnum" id="bkSimpan" type="number" min="3" max="30" value="${a.simpan}"><small>3–30. Lebih dari ini → salinan paling lama ke Sampah Drive (bisa dipulihkan 30 hari).</small></label>
     <div class="row"><span class="sp"></span><button class="btn sm" id="bkJadwal">Simpan jadwal</button></div>
     <div class="muted" style="font-size:12px">File arsip &amp; log tahun lalu dibackup <b>sekali</b> ke <span class="mono">si_SKM › Backup › Tahunan</span> (log: awal Januari; arsip: setelah arsip tahun itu lengkap). Tidak ikut dihapus.</div></div>
   </div>
   <div class="eyebrow" style="margin:18px 0 8px">Daftar salinan <span class="muted" style="text-transform:none;letter-spacing:0;font-weight:500">· ${B.daftar.length} dari maks. ${a.simpan}</span></div>
   <div class="tbl-wrap"><table class="t"><thead><tr><th>Waktu</th><th>Jenis</th><th>Oleh</th><th>File</th><th class="num">Kontrak</th><th class="num">Ukuran</th><th></th></tr></thead><tbody>
    ${B.daftar.map(b => { const j = JENIS_BACKUP[b.jenis] || ['p-dim', b.jenis]; return `<tr><td class="tnum" style="white-space:nowrap">${esc(wkt(b.waktu))}</td><td><span class="pill ${j[0]}">${j[1]}</span></td><td>${esc(b.oleh === 'otomatis' || b.oleh === 'sistem' ? 'pemicu' : b.oleh)}</td><td class="mono" style="font-size:12.5px">${esc(b.nama)}</td><td class="num">${b.kontrak !== undefined ? nf(b.kontrak) : '—'}</td><td class="num">${ukuranFile(b.ukuran)}</td>
      <td style="white-space:nowrap"><a class="btn sm" href="${urlSheet(b.id)}" target="_blank" rel="noopener">Buka</a> <button class="btn sm" data-bkpulih="${esc(b.id)}">Pulihkan…</button></td></tr>`; }).join('') || '<tr><td colspan="7" class="muted" style="text-align:center;padding:18px">Belum ada salinan. Klik <b>Backup sekarang</b>.</td></tr>'}
   </tbody></table></div>
   ${B.tahunan.length ? `<div class="eyebrow" style="margin:18px 0 8px">Backup tahunan (arsip &amp; log)</div><div class="row" style="gap:6px">${B.tahunan.map(x => `<a class="pill p-dim" href="${urlSheet(x.id)}" target="_blank" rel="noopener">${esc(x.nama)} · ${esc(tglId(x.waktu))}</a>`).join('')}</div>` : ''}
   ${B.laporanTahunan && B.laporanTahunan.length ? `<div class="eyebrow" style="margin:18px 0 8px">Laporan tahunan otomatis (folder si_SKM › Laporan)</div><div class="row" style="gap:6px">${B.laporanTahunan.map(x => `<a class="pill p-acc" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.nama || 'Laporan ' + x.tahun)}</a>`).join('')}</div>` : ''}
   <p class="muted" style="font-size:12px;margin:12px 0 0">Backup = salinan file <span class="mono">SKM_DB</span> (kontrak aktif, indeks, akun pengguna, pengaturan, sheet unit, antrian, notifikasi). File arsip tahunan &amp; Log tidak termasuk (dibackup tahunan). Kode rahasia target tidak ikut (tetap di Script Properties). Tercatat di Log.</p></div>`;
}
async function muatBackup() {
  try { S.backup = await call('backup.info'); } catch (e) { if (e.kode !== 'SESI_HABIS') S.backup = null; return; }
  const slot = document.getElementById('bkSlot'); if (slot && S.page === 'sistem') { slot.innerHTML = viewBackup(); bindBackup(); }
}
function bindBackup() {
  const $c = s => document.querySelector('#bkSlot ' + s);
  const ganti = info => { S.backup = info; const slot = document.getElementById('bkSlot'); if (slot) { slot.innerHTML = viewBackup(); bindBackup(); } };
  if (!S.backup) return;
  $c('#bkJalan').onclick = () => backupSekarang($c('#bkJalan'));
  if ($c('#bkPemicu')) $c('#bkPemicu').onclick = async () => { const b = $c('#bkPemicu'); busy(b, true); try { const r = await call('backup.pemicu'); toast(r.dipasang ? 'Pemicu harian terpasang.' : 'Pemicu sudah ada.'); ganti(r.info); } catch (e) { busy(b, false); modalGagal(e); } };
  $c('#bkJadwal').onclick = async () => {
    const b = $c('#bkJadwal'); busy(b, true);
    try { const r = await call('backup.jadwal', { hari: $c('#bkHari').value, jam: $c('#bkJam').value, simpan: $c('#bkSimpan').value }); toast(r.berubah ? 'Jadwal backup disimpan.' : 'Tidak ada perubahan.'); ganti(r.info); }
    catch (e) { busy(b, false); modalGagal(e); }
  };
  document.querySelectorAll('#bkSlot [data-bkpulih]').forEach(b => b.onclick = () => pulihkanModal(S.backup.daftar.find(x => x.id === b.dataset.bkpulih)));
}
async function backupSekarang(btn) {
  if (btn) busy(btn, true, 'Menyalin database…'); else toast('Backup berjalan…');
  try {
    const r = await call('backup.jalankan'); S.backup = r.info; toast('Backup selesai: ' + r.backup.nama);
    const slot = document.getElementById('bkSlot'); if (slot && S.page === 'sistem') { slot.innerHTML = viewBackup(); bindBackup(); }
  } catch (e) { if (btn && btn.isConnected) busy(btn, false); modalGagal(e); muatBackup(); }
}
function pulihkanModal(b) {
  if (!b) return;
  modal('Pulihkan database dari salinan', `<div style="display:flex;flex-direction:column;gap:12px;font-size:13.5px">
    <div class="note warn">${ic('warn', 's')}<span class="tx">Database aktif diganti dengan salinan <b class="mono">${esc(b.nama)}</b> (${esc(wkt(b.waktu))}).</span></div>
    <ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px">
     <li>Database sekarang <b>tidak dihapus</b>: dipindah ke folder backup sebagai <span class="mono">…_sebelum_pulih</span> (bisa dipulihkan balik).</li>
     <li>Salinan yang dipilih disalin menjadi <span class="mono">SKM_DB</span> baru; salinannya sendiri tetap utuh.</li>
     <li>Perubahan sesudah ${esc(wkt(b.waktu))} tidak ada lagi di SKM (Log audit tetap ada). File arsip tahunan &amp; Log tidak berubah.</li>
     <li><b>Semua pengguna dikeluarkan</b>, termasuk Anda, lalu login ulang.</li>
     <li>Sesudahnya, di menu <b>Sheet unit</b> jalankan <b>Cek saja</b> dulu sebelum Update, karena isi sheet unit bisa lebih baru dari salinan.</li></ol>
    <label class="of" style="margin-top:6px"><span>Ketik PULIHKAN untuk konfirmasi</span><input class="inp mono" id="pkKonf" autocomplete="off" placeholder="PULIHKAN"></label>
    <div id="pkErr" style="color:var(--crit);font-size:12.5px"></div></div>`,
    [{ l: 'Batal' }, { l: 'Pulihkan', pri: true, fn: d => {
      const v = d.querySelector('#pkKonf').value.trim().toUpperCase();
      if (v !== 'PULIHKAN') { d.querySelector('#pkErr').textContent = 'Ketik PULIHKAN (huruf besar) untuk melanjutkan.'; d.querySelector('#pkKonf').focus(); return false; }
      return call('backup.pulihkan', { id: b.id, konfirmasi: v }).then(r => { setTimeout(() => sesiHabis('Database dipulihkan dari ' + r.dari + '. Database sebelumnya disimpan sebagai ' + r.lama + '. Silakan masuk lagi.'), 250); },
        e => { d.querySelector('#pkErr').textContent = e.pesan || String(e); throw e; });
    } }]);
}

/* ---------- Log audit › Export xlsx ---------- */
async function exportLog(btn) {
  busy(btn, true, 'Menyiapkan file…');
  try { const r = await call('log.export', S.logF); unduhBase64(r.nama, r.base64); toast(`${r.nama} · ${nf(r.n)} entri diunduh.`); }
  catch (e) { modalGagal(e); } finally { busy(btn, false); }
}
