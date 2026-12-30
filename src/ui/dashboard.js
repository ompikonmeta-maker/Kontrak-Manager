/* ================= F3: Dashboard, Perlu Perhatian, Ctrl+K ================= */
Object.assign(S, { dMine: false, pMine: false, scopeUser: null, dash7: null, dash7Memuat: false });

/** STAFF (punya Alias PIC, tidak mengatur PIC orang lain) dibuka dengan "Milik saya"; ADMIN dengan Tim SI. */
function siapkanLingkup() {
  if (!S.me || S.scopeUser === S.me.username) return;
  S.scopeUser = S.me.username; S.dMine = S.pMine = !!S.me.alias && !can('pic.atur');
}
const kontrakAktif = () => semuaKontrak().filter(b => !KD.bool(b.k.Arsip));
const hariTahap = x => KD.hariSejak(x.TglTahapMulai, D.hariIni || hariIniStr());
const batasTahap = kode => Number((T(kode) || {}).BatasAgingHari) || 14;
/** v5.20.1: BAST berjalan yang dihitung di Beranda, Kontrak, dan Aturan. Kontrak yang ikut kelompok diwakili BAST kelompoknya, jadi sisa BAST miliknya sendiri tidak dihitung. */
const bastJalan = b => KD.t(b.k.IndukID) ? [] : KD.bastOpen(b, D.ref);
const kendBatas = () => Number(D.cfg.KENDALA_BATAS_HARI) || 14;
const bastLewat = b => KD.bastOpen(b, D.ref).filter(x => { const h = hariTahap(x); return h !== null && h > batasTahap(x.KodeTahap); });
const PARSIAL_IMPORT = 'BAST parsial (dari data lama)';
const parsialImport = b => KD.hidup(b.bast).some(x => String(x.Keterangan).indexOf(PARSIAL_IMPORT) === 0);
function goKontrak(patch) { patch = Object.assign({}, patch); if (patch.pilihSemua) S.kPilihNopic = 1; delete patch.pilihSemua; Object.assign(S.kf, { q: '', st: 'OPEN', quick: '', sheet: '', tahap: '', ku: '', pic: '', pop: '', seg: '', cust: '', uic: '', kend: '', bln: '' }, patch); S.kpg = 1; go('kontrak'); }

/* ---------------- Dashboard (§10) ---------------- */
/** v5.20.1: aturan sama dengan Laporan (lap.js). Kontrak BAST Eksepsi memakai BAST kelompoknya; nomor kelompok Eksepsi & kontrak yang ikut BAKD/preceding tidak dihitung dua kali. */
const dihitungLap = b => KD.peranHitung([b.k])[b.k.KontrakID].dihitung;
/** Nilai kontrak untuk dijumlahkan: anggota kelompok menyalin nilai kelompoknya, jadi yang dihitung hanya nomor kelompoknya. */
const nilaiSekali = b => KD.t(b.k.IndukID) && kontrak(b.k.IndukID) ? 0 : Number(b.k.NilaiKontrak) || 0;
const sertimAkhir = b => { const i = b.k.Ikut === 'EKSEPSI' ? kontrak(b.k.IndukID) : null; return KD.hidup((i || b).bast).map(x => String(x.TglSertimAR || '').slice(0, 10)).filter(Boolean).sort().pop() || ''; };
const blnIni = () => (D.hariIni || hariIniStr()).slice(0, 7);
/** Bulan Takeout kontrak CLOSE = bulan tanggal Sertim AR terakhir. '' bila belum CLOSE, tidak dihitung Laporan, atau tanggal Sertim kosong / belum tiba. */
function bulanTakeout(b) {
  if (b.k.StatusKontrak !== 'CLOSE' || !dihitungLap(b)) return '';
  const s = sertimAkhir(b); return s && s <= (D.hariIni || hariIniStr()) ? s.slice(0, 7) : '';
}
/** v5.0.0 · batang per tahap (menggantikan lintasan orbit). Kelas .pnode + data-tahap tetap dipakai (klik → daftar kontrak tahap itu). */
function tahapBars(list) {
  const st = D.ref.tahap.filter(t => t.Aktif), open = list.filter(b => b.k.StatusKontrak === 'OPEN'), bulan = (D.hariIni || hariIniStr()).slice(0, 7);
  if (!st.length) return '<div class="muted">Belum ada tahap aktif.</div>';
  const data = st.map(t => ({ t, cnt: t.Penutup ? list.filter(b => bulanTakeout(b) === bulan).length : open.filter(b => b.k.TahapKontrak === t.Kode).length,
    od: t.Penutup ? 0 : open.reduce((a, b) => a + bastLewat(b).filter(x => x.KodeTahap === t.Kode).length, 0) }));
  const mxRaw = Math.max(1, ...data.map(x => x.cnt)), step = mxRaw <= 4 ? 1 : mxRaw <= 8 ? 2 : Math.ceil(mxRaw / 4 / 5) * 5, mx = step * 4;
  // v5.5.0 (Mockup UI4 2A/4A/11A): angka selalu tertulis, tanpa batang tersorot di awal; Takeout dipisah garis = "Sertim AR bulan ini" (v5.9.0: bulan tanggal Sertim).
  //  Di HP (≤760 px) grafik yang sama tampil mendatar (label kiri utuh).
  const lbl = x => x.t.Penutup ? 'Takeout · Sertim AR bulan ini' : x.t.Label, mxH = Math.max(1, ...data.map(x => x.cnt));
  return `<div class="vchart only-dsk">${[0, 1, 2, 3, 4].map(g => `<div class="gl" style="bottom:${g * 25}%"><span>${(step * g).toLocaleString('id-ID')}</span></div>`).join('')}
   <div class="vbars" id="vbars">${data.map((x, i) => { const h = (x.cnt / mx * 100).toFixed(1) + '%', parts = String(x.t.Label).split(' / ');
     return `<button class="vbar pnode ${x.t.Penutup ? 'closer' : ''}" data-tahap="${esc(x.t.Kode)}" style="--d:${i};--h:${h}" aria-label="${esc(lbl(x))}: ${x.cnt} kontrak">
      <span class="tt">${x.cnt.toLocaleString('id-ID')} kontrak<small>${x.t.Penutup ? 'Sertim AR bulan ini' : (x.od ? x.od + ' BAST lewat batas · ' : '') + esc(x.t.Label)}</small></span><span class="vn tnum">${x.cnt.toLocaleString('id-ID')}${x.od ? `<small class="od" title="${x.od} BAST lewat batas umur di tahap">${x.od} lewat</small>` : ''}</span><i style="height:${h}"></i><em>${x.t.Penutup ? 'Takeout ·<br>Sertim AR bulan ini' : esc(parts[0]) + (parts[1] ? '<br>/ ' + esc(parts[1]) : '')}</em></button>`; }).join('')}</div></div>
   <div class="hbars hbt only-hp">${data.map(x => `<div class="hb pnode ${x.t.Penutup ? 'closer' : ''}" data-tahap="${esc(x.t.Kode)}" role="button" tabindex="0"><span class="lbl">${esc(lbl(x))}${x.od ? ` <span class="pill p-crit" style="font-size:11px;padding:1px 6px">${x.od} lewat</span>` : ''}</span><div class="track"><div class="fill" style="width:${(x.cnt / mxH * 100).toFixed(1)}%"></div></div><span class="n">${x.cnt.toLocaleString('id-ID')}</span></div>`).join('')}</div>`;
}
/** v5.5.0 · Donut umur di tahap: 3 potong dari batas tahap (Aman / Mendekati / Lewat batas) = warna tabel & kartu. Klik potong/legenda → daftar kontrak. */
const AG3 = [['fresh', 'aman', 'ok'], ['stale', 'dekat', 'warn'], ['cold', 'lewat', 'crit']];
function agingDonut(open) {
  const c = { fresh: 0, stale: 0, cold: 0 };
  open.forEach(b => { const k = kelasKontrak(b); if (k) c[k]++; });
  const tot = c.fresh + c.stale + c.cold, tanpa = open.length - tot, C = 2 * Math.PI * 44, gap = tot > 1 ? 3 : 0; let acc = 0;
  const arcs = tot ? AG3.map(([k, q, w]) => { const f = c[k] / tot, len = Math.max(0, f * C - (c[k] ? gap : 0)), o = -acc * C; acc += f; return c[k] ? `<circle class="dnp" data-dq="${q}" cx="60" cy="60" r="44" stroke="var(--${w})" stroke-dasharray="${len.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${REDUCED ? o.toFixed(2) : C.toFixed(2)}" data-o="${o.toFixed(2)}"><title>${LABEL_AGING[k]}: ${c[k]} kontrak</title></circle>` : ''; }).join('') : '';
  return `<div class="dn"><div class="dw"><svg viewBox="0 0 120 120" id="donut"><circle cx="60" cy="60" r="44" stroke="var(--barc)"/>${arcs}</svg><div class="dc"><b>${tot.toLocaleString('id-ID')}</b><small>kontrak</small></div></div>
   <div class="lgd2">${AG3.map(([k, q, w]) => `<button type="button" class="lgi" data-dq="${q}"><i style="background:var(--${w})"></i>${LABEL_AGING[k]}<b>${c[k].toLocaleString('id-ID')}</b></button>`).join('')}</div></div>
   ${tanpa > 0 ? `<div class="muted dnote">${tanpa.toLocaleString('id-ID')} kontrak belum ada BAST (tidak masuk donut).</div>` : ''}`;
}
function muatDash7(segarkan) {
  if (S.dash7Memuat || !can('dashboard.lihat')) return;
  S.dash7Memuat = true;
  call('dashboard.ringkas', segarkan ? { segarkan: true } : {}).then(r => { S.dash7 = r; }).catch(() => { S.dash7 = S.dash7 || { hari: [], user: [], gagal: true }; })
    .then(() => { S.dash7Memuat = false; const el = document.getElementById('timTbl'); if (el && S.page === 'beranda') { el.outerHTML = timTabel(); bindDash(); } });
}
function timTabel() {
  siapkanLingkup();
  const list = kontrakAktif(), open = list.filter(b => b.k.StatusKontrak === 'OPEN');
  const pics = picList().filter(p => !S.dMine || p === S.me.alias);
  const r7 = S.dash7, per = {}; ((r7 && r7.user) || []).forEach(u => { if (u.alias) per[u.alias] = u; });
  const team = pics.map(p => {
    const mine = open.filter(b => b.k.PIC === p), ag = { fresh: 0, stale: 0, cold: 0 };
    mine.forEach(b => { const k = kelasKontrak(b); if (k) ag[k]++; });
    return { p, open: mine.length, kend: mine.reduce((a, b) => a + KD.kendalaAktif(b).length, 0), lewat: mine.filter(b => bastLewat(b).length).length, ag, u: per[p] };
  });
  const noPic = S.dMine ? 0 : open.filter(b => !b.k.PIC).length;
  const upd = t => !r7 ? '<span class="bspin" style="width:12px;height:12px;color:var(--accent)"></span>' : !t.u ? '<span class="dim">0</span>'
    : `<div class="row" style="flex-wrap:nowrap;gap:10px"><span class="spark" title="Perubahan per hari, 7 hari terakhir">${t.u.n.map(v => `<i style="height:${4 + Math.min(18, v * 2)}px"></i>`).join('')}</span><b class="tnum">${t.u.n.reduce((a, b) => a + b, 0)}</b></div>${t.u.bantu ? `<div class="muted" style="font-size:11.5px;white-space:nowrap" title="Perubahan di kontrak milik PIC lain">membantu ${t.u.bantu}</div>` : ''}`;   // v5.12.1 (R4 3.1): baris kedua, tabel tidak melebar
  return `<div id="timTbl"><div class="tbl-wrap timw"><table class="t"><thead><tr><th>PIC</th><th class="num">Open</th><th class="num">Kendala</th><th class="num">Lewat batas</th><th>Umur di tahap</th><th>Update 7 hari</th></tr></thead><tbody>
    ${team.map(t => `<tr class="click" data-dpic="${esc(t.p)}"><td><div class="row" style="flex-wrap:nowrap">${avatarPic(t.p, 1)}<b>${esc(t.p)}</b></div></td><td class="num"><b>${t.open}</b></td>
      <td class="num">${t.kend ? `<span class="pill p-crit">${t.kend}</span>` : '<span class="dim">0</span>'}</td><td class="num">${t.lewat ? `<span class="pill p-warn">${t.lewat}</span>` : '<span class="dim">0</span>'}</td>
      <td><div class="agebar" title="Aman ${t.ag.fresh} · mendekati batas ${t.ag.stale} · lewat batas ${t.ag.cold}">${AG3.map(([k, q, w]) => t.ag[k] ? `<i style="flex:${t.ag[k]};background:var(--${w})"></i>` : '').join('')}</div></td>
      <td>${upd(t)}</td></tr>`).join('') || `<tr><td colspan="6" class="muted" style="text-align:center;padding:20px">${S.dMine ? 'Akun Anda tidak punya Alias PIC, jadi tidak ada kontrak milik Anda.' : 'Belum ada user dengan Alias PIC.'}</td></tr>`}
    ${noPic ? `<tr class="click" data-dpic="__none"><td><div class="row" style="flex-wrap:nowrap">${avatarPic('', 1)}<b style="color:var(--warn)">Tanpa PIC</b></div></td><td class="num"><b>${noPic}</b></td><td></td><td></td><td></td><td class="muted" style="font-size:12px">Perlu ditugaskan</td></tr>` : ''}
   </tbody></table></div>
   ${r7 ? `<div class="row muted" style="font-size:12.5px;margin-top:6px"><span class="sp"></span>${r7.dibuat ? 'Update 7 hari: ' + esc(String(r7.dibuat).slice(11, 16)) : ''}<button class="btn sm ghost" id="d7seg">Segarkan</button></div>` : ''}</div>`;
}
const jamPendek = t => { if (!t) return '—'; const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
/** v5.4.0 · Beranda: kartu "Perlu tindakan" (ganti Kualitas data). Angka per grup = jumlah hal di Perlu Perhatian; grup 0 tidak tampil. */
function kartuTindakan(open) {
  const G = perhatianGrup(S.dMine).filter(g => (g.rows || []).length), L = open.filter(b => b.k.PIC && !KD.fieldKurang(b, D.cfg).length).length, pct = open.length ? Math.round(L / open.length * 100) : 100;
  return `<div class="card tindak"><div class="ch"><div><h3>Perlu tindakan</h3></div><button class="lnk" data-go2="perhatian">Buka Perlu Perhatian ${ic('chevR', 's')}</button></div>
   ${!open.length ? `<div class="lgkp muted">${S.dMine ? (S.me.alias ? 'Belum ada kontrak Open dengan PIC ' + esc(S.me.alias) + '.' : 'Akun ini bukan PIC, jadi tidak punya kontrak sendiri.') : 'Belum ada kontrak Open.'}</div>` : `<div class="lgkp"><div class="row" style="gap:6px"><span>Kontrak Open dengan data lengkap${tip('Lengkap = semua kolom wajib terisi (Customer, End customer, Nilai, SO/MI, Tahun, dll. sesuai Pengaturan) dan sudah ada PIC.')}</span><span class="sp"></span><b class="tnum">${L.toLocaleString('id-ID')}</b><span class="muted">dari ${open.length.toLocaleString('id-ID')}</span></div>
    <div class="lbar"><i style="width:${pct}%"></i></div>${can('kontrak.update') && L < open.length ? `<button class="btn sm ton" data-beres="1">${ic('edit', 's')}Beres-beres data</button>` : ''}</div>`}
   ${G.length ? `<ul class="ql">${G.map(g => `<li data-pgrp="${g.id}" role="button" tabindex="0"><span class="gdot ${g.c}"></span><div><b>${esc(g.l)}</b></div><span class="qn tnum">${nGrup(g)}</span></li>`).join('')}</ul>`
    : `<div class="okline" style="padding:10px 0">${ic('check', 's')}Semua beres. Tidak ada yang perlu ditindaklanjuti.</div>`}</div>`;
}
/** Buka Perlu Perhatian di grup tertentu (grup dibuka bila tadinya dilipat). */
function bukaPerhatianGrup(id) {
  if (S.ux['l:pp-' + id]) uxSet('l:pp-' + id, null);
  S.pMine = S.dMine; go('perhatian');
  setTimeout(() => { const el = document.querySelector(`[data-grp="${id}"]`); if (el) el.scrollIntoView({ block: 'start', behavior: REDUCED ? 'auto' : 'smooth' }); }, 120);
}
const SI_LAIN = 'Lainnya';
function viewDash() {
  if (!can('kontrak.lihat')) return `<div class="card"><h2>Belum ada menu untuk role Anda</h2><p class="muted">Hubungi admin bila Anda perlu melihat kontrak.</p></div>`;
  if (!D.siap) return '<div class="loading"><div class="spinner"></div>Memuat data aktif…</div>';
  siapkanLingkup();
  const mine = b => !S.dMine || b.k.PIC === S.me.alias;
  const AK = kontrakAktif().filter(mine), open = AK.filter(b => b.k.StatusKontrak === 'OPEN'), bulan = (D.hariIni || hariIniStr()).slice(0, 7);
  const bastOpen = AK.reduce((a, b) => a + bastJalan(b).length, 0);
  const nLebih = AK.filter(b => bastJalan(b).length > 1).length;   // v5.12.0 (1.4)
  const nilai = open.reduce((a, b) => a + nilaiSekali(b), 0);
  const kend = AK.reduce((a, b) => a + KD.kendalaAktif(b).length, 0), kendLama = AK.reduce((a, b) => a + KD.kendalaAktif(b).filter(x => (KD.hariSejak(x.Mulai, D.hariIni) || 0) > kendBatas()).length, 0);
  const closeN = AK.filter(b => bulanTakeout(b) === bulan).length;   // v5.9.0: bulan tanggal Sertim AR, bukan tanggal input
  const tanpaSertim = AK.filter(b => b.k.StatusKontrak === 'CLOSE' && dihitungLap(b) && !sertimAkhir(b)).length;
  const tipClose = tanpaSertim ? tip(`${tanpaSertim.toLocaleString('id-ID')} kontrak Closed belum punya tanggal Sertim AR, jadi tidak dihitung di bulan mana pun. Di Laporan juga begitu.`) : '';
  // v5.12.0 (1.1): dikelompokkan (tanpa tanggal/awalan), paling banyak 6 kelompok + "Lainnya"
  const ku = {}; open.forEach(b => { const g = kelompokSI(b.k.KendalaUmum); if (g) ku[g] = (ku[g] || 0) + 1; });
  const kuUrut = Object.keys(ku).sort((a, b) => ku[b] - ku[a]), kuLain = kuUrut.slice(6);
  const kuArr = kuUrut.slice(0, 6); if (kuLain.length) { ku[SI_LAIN] = kuLain.reduce((a, x) => a + ku[x], 0); kuArr.push(SI_LAIN); S.kuLain = kuLain; }
  const maxK = Math.max(1, ...kuArr.map(x => ku[x]));
  // v5.5.0 (4C): teal = tahap, oranye = kendala, abu = belum diproses (belum ada BAST / nilai lain)
  const jenisKu = v => v === SI_LAIN ? 'belum' : D.ref.kendala.some(x => x.Label === v) ? 'kend' : D.ref.tahap.some(x => x.Label === v) ? 'tahap' : 'belum';
  const warnaKu = v => ({ kend: 'var(--warn)', tahap: 'var(--teal)', belum: 'var(--dim)' })[jenisKu(v)];
  const belum = open.filter(b => !KD.hidup(b.bast).length).length, sisa = open.filter(b => KD.statusKontrak(b, D.ref).menunggu).length;
  // v5.14.0 (5K): Laporan tidak menghitung kontrak yang ikut kelompok / preceding dua kali
  const PH = KD.peranHitung(semuaKontrak().map(b => b.k)), ganda = open.filter(b => PH[b.k.KontrakID] && !PH[b.k.KontrakID].dihitung).length;
  const tipOpen = ganda && !S.dMine ? tip(`Di Laporan ${(open.length - ganda).toLocaleString('id-ID')}. ${ganda.toLocaleString('id-ID')} kontrak ikut BAKD, BAST Eksepsi, atau preceding, jadi di sana tidak dihitung dua kali.`) : '';
  // v5.20.1: seluruh kartu bisa diklik (tombol transparan di atas kartu, ⓘ tetap di atasnya)
  const kpi = (l, v, s, g, col, n, naikBaik, buka, ket) => `<div class="kpi"><button type="button" class="kgo" data-dkpi="${buka}" aria-label="${esc(ket)}: ${esc(v)}. Buka daftarnya"></button><span class="kch" aria-hidden="true">${ic('chevR', 's')}</span><div class="t"><span class="ic">${ic(g, 's')}</span>${l}</div><div class="v tnum" ${col ? `style="color:${col}"` : ''} data-n="${n}" data-baik="${naikBaik ? 1 : -1}"><span class="vn">${v}</span></div><div class="s">${s}</div></div>`;
  if (!S.dash7 && !S.dash7Memuat) setTimeout(() => muatDash7(false), 0);
  return `<div class="row1"><div class="row" style="gap:8px"><div class="seg" role="group" aria-label="Lingkup">${[[false, 'Tim SI'], [true, 'Milik saya']].map(([v, l]) => `<button data-dmine="${v}" class="${S.dMine === v ? 'on' : ''}">${l}</button>`).join('')}</div>${tip(artiIstilah('FF', 'UIC'))}
    ${S.dMine && !S.me.alias ? '<span class="pill p-warn">Akun ini tidak punya Alias PIC</span>' : ''}</div></div>
  <div class="kpis bkpis" data-ling="${S.dMine ? 1 : 0}">
   ${kpi('Kontrak Open' + tipOpen, open.length.toLocaleString('id-ID'), `dari ${AK.length.toLocaleString('id-ID')} kontrak aktif`, 'doc', '', open.length, 0, 'open', 'Kontrak Open')}
   ${kpi('BAST Open' + tip('Jumlah dokumen BAST/BAA yang belum selesai. Satu kontrak bisa punya lebih dari satu BAST (parsial, mis. per lokasi), jadi angka ini bisa lebih besar dari Kontrak Open.'), bastOpen.toLocaleString('id-ID'), nLebih ? nLebih.toLocaleString('id-ID') + ' kontrak punya lebih dari 1 BAST' : 'tiap kontrak punya 1 BAST', 'flag', '', bastOpen, 0, 'bast', 'BAST Open')}
   ${kpi('Nilai kontrak Open', rpShort(nilai), `<span class="tnum">${rp(nilai)}</span>`, 'chart', '', nilai, 0, 'nilai', 'Nilai kontrak Open')}
   ${kpi('Kendala aktif', kend.toLocaleString('id-ID'), `${kendLama} lebih dari ${kendBatas()} hari`, 'alert', kend ? 'var(--crit)' : '', kend, 0, 'kend', 'Kendala aktif')}
   ${kpi('Closed bulan ini' + tipClose, closeN.toLocaleString('id-ID'), new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }) + ' · menurut tanggal Sertim AR', 'check', closeN ? 'var(--ok)' : '', closeN, 1, 'close', 'Close bulan ini')}
  </div>
  <div class="g2v">
   <div class="card"><div class="ch"><div><h3>Kontrak Open per tahap${tip('Dihitung per kontrak: satu kontrak = satu, di tahap BAST Open paling awal (di Tahap &amp; aturan dihitung per BAST, jadi angkanya bisa lebih besar). Klik batang untuk daftar kontraknya. "lewat" = BAST yang lewat batas umur di tahap itu. Takeout = kontrak yang tanggal Sertim AR-nya di bulan ini (bukan tanggal input).')}</h3></div>
     <div class="chips2"><button class="chipf" data-dku="${esc(KD.LABEL_TANPA_BAST)}">Belum ada BAST <b>${belum}</b></button><button class="chipf" data-dq="parsial">Menunggu BAST lanjutan <b>${sisa}</b></button></div></div>
    ${tahapBars(AK)}<div class="only-hp bclose" data-dkpi="close" role="button" tabindex="0"><span>Close ${esc(new Date().toLocaleDateString('id-ID', { month: 'long' }))}</span><b class="tnum" ${closeN ? 'style="color:var(--ok)"' : ''}>${closeN.toLocaleString('id-ID')} kontrak</b></div></div>
   <div class="card"><div class="ch"><div><h3>Umur di tahap${tip('Kontrak Open yang punya BAST berjalan. ' + TIP_AGING + ' Kuning mulai ' + agingPersen() + '% dari batas tahap. Klik potong atau legenda untuk melihat kontraknya.')}</h3></div></div>${agingDonut(open)}</div>
  </div>
   <div class="g2w dcols">
    <div class="dcol">
   <div class="card"><div class="ch" style="margin-bottom:6px"><div><h3>Tim per PIC${tip('Kontrak Open yang dipegang tiap PIC. Klik baris untuk melihat kontraknya. "Update 7 hari" = jumlah perubahan per hari, diringkas server dari Log sekali per jam. "membantu" = perubahan di kontrak milik PIC lain (di Riwayat tertulis "dibantu").')}</h3></div></div>${timTabel()}</div>
   <div class="card"><div class="ch" style="margin-bottom:12px"><div><h3>Update SI <small class="muted" style="font-weight:400">· kontrak Open</small>${tip('Isi kolom UPDATE SI yang tampil di sheet unit: kendala, atau tahap BAST bila tidak ada kendala. Hanya kontrak Open. Klik baris untuk melihat kontraknya.')}</h3></div></div>
    <div class="hbars hbsi">${kuArr.map(v => `<div class="hb" data-dku="${esc(v)}" title="${esc(v)} · lihat kontraknya" role="button" tabindex="0"><span class="lbl">${esc(v)}</span><div class="track"><div class="fill" style="width:${ku[v] / maxK * 100}%;background:${warnaKu(v)}"></div></div><span class="n">${ku[v]}</span></div>`).join('') || '<div class="muted">Belum ada kontrak Open.</div>'}</div>
    ${kuArr.length ? `<div class="sileg">${[['tahap', 'Tahap'], ['kend', 'Kendala'], ['belum', 'Belum diproses']].filter(([j]) => kuArr.some(v => jenisKu(v) === j)).map(([j, l]) => `<span><i style="background:${({ kend: 'var(--warn)', tahap: 'var(--teal)', belum: 'var(--dim)' })[j]}"></i>${l}</span>`).join('')}</div>` : ''}</div>
    </div>
    <div class="dcol">
   ${kartuTindakan(open)}
   ${syncKartu()}
    </div>
  </div>`;
}
/** v5.0.4: angka kartu Beranda naik dari 0 saat halaman dibuka (bukan saat data diperbarui diam-diam). Format asli dipertahankan (mis. "Rp 40,8 M"). */
function hitungNaik() {
  if (REDUCED) return;
  document.querySelectorAll('#content .kpi .vn').forEach(el => {
    const asli = el.textContent, m = asli.match(/\d[\d.]*(,\d+)?/); if (!m) return;
    const str = m[0], des = m[1] ? m[1].length - 1 : 0, nil = Number(str.replace(/\./g, '').replace(',', '.'));
    if (!nil) return;
    const t0 = performance.now(), dur = 900;
    const f = now => {
      if (!el.isConnected) return;
      const p = Math.min(1, (now - t0) / dur), v = nil * (1 - Math.pow(1 - p, 3));
      el.textContent = p < 1 ? asli.replace(str, v.toLocaleString('id-ID', { minimumFractionDigits: des, maximumFractionDigits: des })) : asli;
      if (p < 1) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
}
/* v5.14.0 (4I): data baru masuk → hanya angka yang berubah yang bergulir, dengan selisihnya ±4 detik. Hijau = kabar baik, merah = perlu dilihat. */
let selisihDash = null;
function angkaDash() { const w = document.querySelector('#content .bkpis'); return w ? { ling: w.dataset.ling, v: [...w.querySelectorAll('.v')].map(e => ({ n: Number(e.dataset.n), t: e.querySelector('.vn') ? e.querySelector('.vn').textContent : '' })) } : null; }
function gulirDash(dulu) {
  const w = document.querySelector('#content .bkpis'), now = performance.now(); if (!w) return;
  const vs = [...w.querySelectorAll('.v')];
  if (dulu && dulu.ling === w.dataset.ling && dulu.v.length === vs.length) {
    const d = vs.map((e, i) => ({ i, s: Number(e.dataset.n) - dulu.v[i].n, t: dulu.v[i].t })).filter(x => x.s);
    if (d.length) selisihDash = { ling: w.dataset.ling, t0: now, d };
  }
  const X = selisihDash; if (!X || X.ling !== w.dataset.ling || now - X.t0 > 4700) return;
  X.d.forEach((x, j) => {
    const e = vs[x.i], vn = e.querySelector('.vn'), teks = vn.textContent, a = Math.abs(x.s);
    Gerak.gulir(vn, x.t, teks, { arah: x.s > 0 ? 1 : -1, tunda: j * 90, sejak: X.t0 });
    const m = document.createElement('em'); m.className = 'gdlt ' + ((x.s > 0) === (e.dataset.baik === '1') ? 'n' : 'b'); m.textContent = (x.s > 0 ? '+' : '−') + (a >= 1e5 ? rpShort(a) : a.toLocaleString('id-ID')); e.appendChild(m);
    Gerak.g(m, [{ opacity: 0, transform: 'translateY(7px) scale(.7)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 330 + j * 90, easing: Gerak.PEGAS, sejak: X.t0 });
    setTimeout(() => { if (m.isConnected) Gerak.g(m, [{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'both' }).finished.then(() => m.remove(), () => m.remove()); }, Math.max(0, 4200 - (now - X.t0)));
  });
}
function bindDash() {
  const $$c = s => document.querySelectorAll('#content ' + s);
  const pic = () => (S.dMine ? S.me.alias || '(akun ini)' : '');   // v5.20.1: akun tanpa alias → 0 kontrak, sama dengan angkanya
  $$c('[data-dmine]').forEach(b => b.onclick = () => { S.dMine = b.dataset.dmine === 'true'; segarkanTampilan(); });
  const KARTU = { open: () => ({}), bast: () => ({ st: '', quick: 'bastjalan' }), nilai: () => { S.ksort = { k: 'nilai', d: -1 }; return {}; }, kend: () => ({ st: '', quick: 'kend' }), close: () => ({ st: 'CLOSE', bln: blnIni() }) };
  $$c('[data-dkpi]').forEach(b => { b.onclick = () => goKontrak(Object.assign({ pic: pic() }, KARTU[b.dataset.dkpi]())); if (b.tagName !== 'BUTTON') b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); } }; });
  $$c('[data-dq]').forEach(b => b.onclick = () => goKontrak({ quick: b.dataset.dq, pic: pic(), st: b.dataset.dq === 'verif' ? '' : 'OPEN' }));
  $$c('[data-dku]').forEach(b => { const fn = () => goKontrak({ ku: b.dataset.dku, pic: pic() }); b.onclick = fn; b.onkeydown = e => { if (e.key === 'Enter') fn(); }; });
  $$c('[data-dpic]').forEach(tr => tr.onclick = () => goKontrak({ pic: tr.dataset.dpic }));
  $$c('.pnode').forEach(g => { const fn = () => { const t = T(g.dataset.tahap); goKontrak(t && t.Penutup ? { st: 'CLOSE', bln: blnIni(), pic: pic() } : { tahap: g.dataset.tahap, pic: pic() }); }; g.onclick = fn; g.onkeydown = e => { if (e.key === 'Enter') fn(); }; });
  $$c('.ql li').forEach(li => li.onkeydown = e => { if (e.key === 'Enter') li.click(); });
  $$c('[data-pgrp]').forEach(li => li.onclick = () => bukaPerhatianGrup(li.dataset.pgrp));
  $$c('[data-beres]').forEach(b => b.onclick = () => bukaBeres());
  const vb = document.getElementById('vbars');
  if (vb) {
    const pilih = b => vb.querySelectorAll('.vbar').forEach(x => x.classList.toggle('on', x === b));
    vb.onpointerover = e => pilih(e.target.closest('.vbar')); vb.onfocusin = e => pilih(e.target.closest('.vbar'));
    vb.onpointerleave = () => pilih(null); vb.onfocusout = () => pilih(null);
  }
  if (!REDUCED) requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('#donut circle[data-o]').forEach(c => { c.style.strokeDashoffset = c.dataset.o; })));
  const sg = document.getElementById('d7seg'); if (sg) sg.onclick = () => { const el = document.getElementById('timTbl'); S.dash7 = null; if (el) { el.outerHTML = timTabel(); } muatDash7(true); };
}

/* ---------------- Perlu Perhatian (§5.6) ---------------- */
function perhatianItems(milikSaya) {
  const it = [], mine = b => !milikSaya || b.k.PIC === S.me.alias;
  kontrakAktif().filter(mine).filter(b => !KD.t(b.k.IndukID)).forEach(b => {   // v5.10.0: kontrak terkait diwakili induknya (satu baris)
    const k = b.k, open = k.StatusKontrak === 'OPEN';
    if (bakdTanpaNomor(k)) it.push({ g: 'perikatan', b, txt: `${esc(k.KodeGrup)} · ${anggotaDari(k.KontrakID).length} kontrak · BAST terkunci sampai nomor perikatan diisi` });
    // v5.12.1 (R4 2.3): "BAST 1 di …" (bukan K-000010-B1); satu BAST saja → "Di …"
    const satuB = KD.hidup(b.bast).length <= 1;
    bastLewat(b).forEach(x => it.push({ g: 'aging', b, bid: x.BASTID, txt: `${satuB ? 'Di' : esc(namaBast(x.BASTID)) + ' di'} <b>${esc(labelTahap(x.KodeTahap))}</b> sudah <b>${hariTahap(x)} hari</b> (batas ${batasTahap(x.KodeTahap)} hari)` }));
    KD.kendalaAktif(b).forEach(x => { const h = KD.hariSejak(x.Mulai, D.hariIni) || 0; if (h > kendBatas()) it.push({ g: 'kend', b, kk: x.KendalaID, txt: `${esc(labelKendala(x.Jenis))} aktif <b>${h} hari</b>: ${esc(x.Keterangan)}` }); });
    if (!k.PIC && open) it.push({ g: 'pic', b, txt: 'Kontrak Open tanpa PIC', aksi: 'pic' });
    // F4b.1: kontrak CLOSE (data aktif) yang nama penerima AR-nya belum diisi
    if (!open) KD.hidup(b.bast).filter(x => KD.bastClose(x, D.ref) && !String(x.PenerimaAR || '').trim()).forEach(x => it.push({ g: 'ar', b, txt: `${esc(namaBast(x.BASTID))} serah terima AR ${esc(tglId(x.TglSertimAR)) || '(tanggal kosong)'} · nama penerima belum diisi`, aksi: 'ar', bid: x.BASTID }));
    // v5.9.0: Sertim dari file tanpa tanggal BAST
    KD.hidup(b.bast).filter(x => KD.sertimTunda(x, D.ref)).forEach(x => it.push({ g: 'sertim', b, bid: x.BASTID, txt: `${esc(namaBast(x.BASTID))} ${x.TglSertimAR ? 'Sertim <b>' + esc(tglId(x.TglSertimAR)) + '</b>' : 'status Sertim AR (tanggal belum ada)'} · ${esc(({ IMPORT: 'import data lama', UPLOAD: 'Upload Excel', SHEET: 'dari sheet unit' })[k.SumberAwal] || 'input')}` }));
    const m = KD.fieldKurang(b, D.cfg); if (m.length && open) it.push({ g: 'lengkap', b, txt: 'Belum diisi: ' + m.map(f => ({ Customer: 'Customer', EndCustomer: 'End customer', NilaiKontrak: 'Nilai kontrak', OrderInternal: 'SO/MI', TahunProject: 'Tahun' })[f] || f).join(', '), aksi: 'lengkapi' });
  });
  return it;
}
/* v5.4.0 · Perlu Perhatian ringkas (Mockup UI3 bagian 2): satu kolom, urutan grup tetap (merah → kuning → biru), 5 baris dulu,
   grup bisa dilipat (diingat per akun), grup kosong cukup disebut di baris "Beres". Angka di menu = jumlah KONTRAK (bukan jumlah hal). */
const PP_LIMA = 5;
S.ppLebih = S.ppLebih || {};
const PP_SEMUA = { aging: 'lewat', kend: 'kend', pic: 'nopic', verif: 'verif', lengkap: 'kurang', perikatan: 'perikatan' };
function perhatianGrup(milikSaya) {
  const it = perhatianItems(milikSaya), pp = g => it.filter(x => x.g === g);
  const baris = x => ({ kid: x.b.k.KontrakID, no: x.b.k.NoKontrak, cust: custName(x.b.k), pic: x.b.k.PIC, txt: x.txt, x });
  const G = [
    { id: 'aging', l: 'BAST lewat batas umur di tahap', c: 'crit', rows: pp('aging').map(baris) },
    { id: 'kend', l: `Kendala aktif lebih dari ${kendBatas()} hari`, c: 'crit', rows: pp('kend').map(baris) },
    // v5.5.0 (3F): judul baris = kontrak (nomor + pelanggan); kode alarm jadi kalimat
    { id: 'sync', l: 'Sheet unit: perlu dicek', c: 'crit', n: milikSaya ? 0 : (D.targets || []).filter(t => t.Aktif).reduce((a, t) => a + nAlarm(t.TargetID), 0), rows: milikSaya ? [] : syncPerhatianItems().map(y => { const ti = y.t.TargetID + '|' + (y.i ?? ''); if (y.sisa) return { kid: '', gs: 1, ti, sisa: 1, no: y.t.Nama, cust: '', pic: '', txt: esc(y.a.txt), a: y.a }; const b = y.a.kid && kontrak(y.a.kid), rinci = rinciAlarm(y.a), lok = esc(y.t.Nama) + (y.a.r ? ' baris ' + esc(y.a.r) : '') + (rinci ? ': ' + esc(rinci) : '');
      return b ? { kid: y.a.kid, ti, no: b.k.NoKontrak, cust: custName(b.k), pic: b.k.PIC, txt: `${esc(kalAlarm(y.a.j))} (${lok})`, a: y.a } : { kid: '', gs: 1, ti, no: y.t.Nama, cust: kalAlarm(y.a.j), pic: '', txt: esc(y.a.txt), a: y.a }; }) },
    { id: 'pic', l: 'Kontrak tanpa PIC', c: 'warn', rows: can('pic.atur') ? pp('pic').map(x => Object.assign(baris(x), { txt: esc(x.b.k.JudulKontrak || '') || '<span class="bd">Judul belum diisi</span>' })) : null },
    { id: 'sertim', l: 'Sertim ada, tanggal BAST kosong', c: 'warn', rows: pp('sertim').map(baris) },
    { id: 'perikatan', l: 'BAKD belum ada nomor perikatan', c: 'warn', rows: pp('perikatan').map(baris) },
    { id: 'lengkap', l: 'Data kontrak belum lengkap', c: 'warn', rows: pp('lengkap').map(baris) },
    { id: 'mirip', l: 'Nama customer mirip', c: 'info', rows: kelompokMirip(milikSaya).map(m => ({ kid: '', no: m.n, m, kids: m.kids })) },
    { id: 'berubah', l: 'Data berubah di sheet', c: 'info', rows: S.sr ? berubahItems(milikSaya).map(n => { const b = kontrak(n.KontrakID); return { kid: n.KontrakID, no: b ? b.k.NoKontrak : n.KontrakID, cust: b ? custName(b.k) : '', pic: b ? b.k.PIC : '', txt: esc(n.Pesan), n }; }) : null },
    { id: 'dilengkapi', l: 'Bisa dilengkapi dari sheet', c: 'info', rows: S.sr ? dilengkapiItems(milikSaya).map((x, i) => Object.assign(baris({ b: x.b }), { txt: `<b>${esc(LABEL_SHEET[x.f])}</b>: <span class="dim">kosong</span> → <span class="mono">${esc(nilaiSheetTampil(x.f, x.v))}</span> <span class="muted">(dari sheet)</span>${x.beda ? ' <span class="pill p-warn">beda antar-sheet</span>' : ''}<div class="muted">${esc(x.dari)}</div>`, dl: x, i })) : null },
    { id: 'verif', l: 'Data import belum diverifikasi', c: 'info', rows: pp('verif').map(baris) },
    { id: 'ar', l: 'Nama penerima AR belum diisi', c: 'info', rows: pp('ar').map(baris) }
  ];
  return G.filter(g => g.rows !== null || g.id === 'berubah' || g.id === 'dilengkapi').filter(g => g.id !== 'pic' || can('pic.atur'));
}
const nGrup = g => (g.n ?? g.rows.length).toLocaleString('id-ID');   // v5.20.1: grup alarm memakai jumlah dari server
/** Jumlah kontrak (unik) yang perlu ditindaklanjuti; target error tanpa kontrak dihitung per target. */
function hitungPerhatian(G) { const set = new Set(); G.forEach(g => (g.rows || []).forEach(r => { if (r.kids) r.kids.forEach(x => set.add(x)); else set.add(r.kid || 'T:' + r.no); })); return set.size; }
function jumlahPerhatian() { if (!D.siap || !S.me) return 0; siapkanLingkup(); return hitungPerhatian(perhatianGrup(S.pMine)); }
function aksiPerhatian(g, r) {
  const x = r.x || {}, kid = esc(r.kid);
  // v5.5.0 (6A): satu tombol kecil bergaris di ujung kanan, semua grup sama
  if (g === 'pic' && can('pic.atur')) return `<button type="button" class="btn sm pab" data-ppic="${kid}" aria-haspopup="menu">Atur PIC ${ic('chevD', 's')}</button>`;
  if (g === 'verif' && can('kontrak.update')) return `<button type="button" class="btn sm pab" data-pverif="${kid}">Periksa</button>`;
  if (g === 'lengkap' && can('kontrak.update')) return `<button type="button" class="btn sm pab" data-plengkap="${kid}">Lengkapi</button>`;
  if (g === 'sertim' && can('kontrak.update')) return `<button type="button" class="btn sm pab" data-psertim="${kid}|${esc(x.bid)}">Isi tanggal BAST</button>`;
  if (g === 'perikatan' && can('kontrak.update')) return `<button type="button" class="btn sm pab" data-pperikatan="${kid}">Isi nomor</button>`;
  if (g === 'ar' && can('kontrak.update')) return `<button type="button" class="btn sm pab" data-par="${kid}|${esc(x.bid)}">Isi nama</button>`;
  if (g === 'berubah' && can('kontrak.update')) return `<span class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm pri" data-pnact="${r.n.NotifID}|SALIN">Salin ke SKM</button><button class="btn sm" data-pnact="${r.n.NotifID}|TIDAK">Tidak perlu</button></span>`;
  if (g === 'sync') return can('sinkron.jalankan') ? `<button type="button" class="btn sm pab" data-ptinjau="${esc(r.ti)}">${r.a && r.a.j === 'TANPA_TERJEMAH' ? 'Terjemahkan' : 'Tinjau'}</button>` : '';
  return '';
}
/* v5.14.0 (4C): baris yang sudah beres keluar satu-satu, angkanya ikut turun. Baris yang hanya tersembunyi (batas 5 baris) tidak dianggap beres. */
const kunciPP = (g, r) => { const x = r.x || {}; return [g.id, r.kid || r.no, x.bid || x.kol || x.kk || (r.n && r.n.NotifID) || (r.dl && r.dl.f) || (r.a && r.a.j + r.a.r) || ''].join('|'); };
function barisPerhatian() {
  const w = document.querySelector('#content .pplist'); if (!w) return null;
  return { ling: w.dataset.ling, grup: [...w.querySelectorAll('.grp')].map(s => ({ id: s.dataset.grp, el: s, n: s.querySelector('.gh .pill').textContent, shut: s.classList.contains('shut'), rows: [...s.querySelectorAll('.attn[data-key]')] })) };
}
function perhatianBeres(dulu) {
  const w = document.querySelector('#content .pplist'); if (!dulu || !w || dulu.ling !== w.dataset.ling || Gerak.TENANG || !S.ppKunci) return;
  let urut = 0;
  dulu.grup.forEach((G, gi) => {
    const beres = G.shut ? [] : G.rows.filter(r => !S.ppKunci.has(r.dataset.key)).slice(0, 5); if (!beres.length) return;
    let sec = w.querySelector(`[data-grp="${G.id}"]`), sementara = false;
    if (!sec) {                                   // grupnya habis: tampil sebentar sampai baris terakhirnya keluar
      sec = G.el.cloneNode(true); sementara = true; sec.inert = true; sec.querySelectorAll('.attn').forEach(e => { if (S.ppKunci.has(e.dataset.key)) e.remove(); });
      const sesudah = dulu.grup.slice(gi + 1).map(x => w.querySelector(`[data-grp="${x.id}"]`)).find(Boolean) || [...w.children].find(e => !e.classList.contains('grp')) || null; w.insertBefore(sec, sesudah);
    }
    const pil = sec.querySelector('.gh .pill'); Gerak.gulir(pil, G.n, sementara ? '0' : pil.textContent, { tunda: 160 + urut * 160 });
    const janji = beres.map(r => {
      let e = sementara ? sec.querySelector(`[data-key="${CSS.escape(r.dataset.key)}"]`) : null;
      if (!e) { e = r.cloneNode(true); const i = G.rows.indexOf(r), nx = G.rows.slice(i + 1).map(x => sec.querySelector(`.attn[data-key="${CSS.escape(x.dataset.key)}"]:not(.gone)`)).find(Boolean); const gb = sec.querySelector('.gb'); gb.insertBefore(e, nx || gb.querySelector('.pmore')); }
      e.classList.add('gone'); e.inert = true; e.setAttribute('aria-hidden', 'true'); const pa = e.querySelector('.pa'), dl = urut++ * 160, h = e.offsetHeight; if (pa) pa.innerHTML = Gerak.CEN;
      Gerak.centang(e, { duration: 240, delay: dl }); Gerak.g(e, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(34px)', opacity: 0 }], { duration: 240, delay: dl + 330, fill: 'both' });
      const buang = () => e.remove();
      return Gerak.g(e, [{ height: h + 'px', minHeight: 0, paddingTop: getComputedStyle(e).paddingTop, paddingBottom: getComputedStyle(e).paddingBottom }, { height: 0, minHeight: 0, paddingTop: 0, paddingBottom: 0 }], { duration: 260, delay: dl + 480, fill: 'both' }).finished.then(buang, buang);
    });
    if (sementara) Promise.all(janji).then(() => { const h = sec.offsetHeight; sec.style.overflow = 'hidden'; Gerak.g(sec, [{ height: h + 'px', opacity: 1 }, { height: 0, opacity: 0 }], { duration: 220, fill: 'both' }).finished.then(() => sec.remove(), () => sec.remove()); });
  });
  const hb = w.querySelector('.phbs'); if (hb && urut) { Gerak.g(hb, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 500 + urut * 160, easing: Gerak.PEGAS }); Gerak.centang(hb, { duration: 380, delay: 700 + urut * 160 }); }
}
function viewPerhatian() {
  if (!D.siap) return '<div class="loading"><div class="spinner"></div>Memuat data aktif…</div>';
  siapkanLingkup();
  const G = perhatianGrup(S.pMine), isi = G.filter(g => (g.rows || []).length), kosong = G.filter(g => g.rows && !g.rows.length), n = hitungPerhatian(G);
  S.ppKunci = new Set(); G.forEach(g => (g.rows || []).forEach(r => S.ppKunci.add(kunciPP(g, r))));
  const grup = g => {
    const shut = S.ux['l:pp-' + g.id] === 1, semua = S.ppLebih[g.id], rows = semua ? g.rows : g.rows.slice(0, PP_LIMA), cek = g.id === 'dilengkapi' && can('kontrak.update');
    const lnk = PP_SEMUA[g.id] ? `<button class="btn sm ghost" data-pall="${g.id}">Lihat di Kontrak</button>` : '';
    const atas = g.id === 'lengkap' && can('kontrak.update') ? `<button class="btn sm ton" data-beres="1">${ic('edit', 's')}Beres-beres data</button>` : g.id === 'pic' && can('pic.atur') && g.rows.length > 1 ? `<button class="btn sm ton" data-psekaligus="1">${ic('users', 's')}Atur PIC sekaligus</button>` : '';
    return `<section class="grp ${shut ? 'shut' : ''}" data-grp="${g.id}"><div class="gh"><button class="gt" data-tog="${g.id}" aria-expanded="${!shut}"><span class="chev">${ic('chevD', 's')}</span><span class="gdot ${g.c}"></span><h3>${esc(g.l)}</h3><span class="pill p-dim tnum">${nGrup(g)}</span>${g.id === 'mirip' ? `<span class="muted mrn">nama · ${new Set(g.rows.flatMap(r => r.kids)).size} kontrak</span>` : ''}</button><span class="sp"></span>${atas}${lnk}</div>
     <div class="gb">${cek ? `<div class="row" style="padding:4px 4px 8px"><label class="row" style="gap:6px;font-size:12.5px"><input type="checkbox" class="chk" id="pdlAll">Pilih semua</label><span class="sp"></span><button class="btn sm pri" id="pdlSalin" disabled>Salin ke SKM (0 dicentang)</button></div>` : ''}
      ${rows.map(r => g.id === 'mirip' ? barisMirip(r.m, kunciPP(g, r)) : `<div class="attn pr" data-key="${esc(kunciPP(g, r))}" ${r.kid ? `data-pk="${esc(r.kid)}"` : `data-gs="${esc(r.ti || '')}"`} tabindex="0" role="button"><span class="bar ${g.c}"></span>${cek ? `<input type="checkbox" class="chk" data-pdl="${r.i}" aria-label="Pilih">` : ''}
        <div class="pm"><span class="nol"><span class="mono">${esc(r.no)}</span></span><b title="${esc(r.cust)}">${esc(r.cust)}</b></div><div class="pt">${r.txt}</div>
        <div class="pp">${r.kid && g.id !== 'sync' ? (r.pic ? `${avatarPic(r.pic, 1)}${esc(r.pic)}` : '<span class="bd">Belum ada PIC</span>') : ''}</div><div class="pa">${aksiPerhatian(g.id, r)}</div></div>`).join('')}
      ${g.rows.length > PP_LIMA ? `<button class="btn sm ghost pmore" data-more="${g.id}">${semua ? 'Tampilkan ' + PP_LIMA + ' saja' : 'Lihat ' + (g.rows.length - PP_LIMA) + ' lagi'}</button>` : ''}</div></section>`;
  };
  return `<div class="row"><div class="seg" role="group" aria-label="Lingkup">${[[false, 'Semua'], [true, 'Milik saya']].map(([v, l]) => `<button data-pmine="${v}" class="${S.pMine === v ? 'on' : ''}">${l}</button>`).join('')}</div>
    <span class="muted pphit" style="font-size:12.5px"><b class="tnum">${n.toLocaleString('id-ID')}</b> kontrak perlu ditindaklanjuti${S.pMine ? ' untuk PIC ' + esc(S.me.alias || '(Anda bukan PIC)') : ''}</span></div>
  ${bannerMengerti('perhatian')}
  <div class="pplist" data-ling="${S.pMine ? 1 : 0}">${isi.map(grup).join('')}
   ${!S.sr ? '<div class="muted ppload"><span class="bspin" style="width:12px;height:12px"></span> Memuat data dari sheet unit…</div>' : ''}
   ${kosong.length ? `<div class="okline"><b>Beres:</b>${kosong.map(g => `<span>${ic('check', 's')}${esc(g.l)}</span>`).join('')}</div>` : ''}
   ${!isi.length && S.sr ? `<div class="card empty phbs"><i class="gbd ok">${Gerak.CEN}</i><b>Semua beres.</b><div class="muted">Tidak ada yang perlu ditindaklanjuti${S.pMine ? ' untuk Anda' : ''}.</div></div>` : ''}</div>`;
}
function bindPerhatian() {
  const $$c = s => document.querySelectorAll('#content ' + s), ids = () => [...new Set([...$$c('[data-pk]')].map(e => e.dataset.pk))];
  $$c('[data-pmine]').forEach(b => b.onclick = () => { S.pMine = b.dataset.pmine === 'true'; segarkanTampilan(); perbaruiBadge(); });
  $$c('[data-tog]').forEach(b => b.onclick = () => { const id = b.dataset.tog, sec = b.closest('.grp'), tutup = !sec.classList.contains('shut'); sec.classList.toggle('shut', tutup); b.setAttribute('aria-expanded', !tutup); uxSet('l:pp-' + id, tutup ? 1 : null); });
  $$c('[data-more]').forEach(b => b.onclick = () => { S.ppLebih[b.dataset.more] = !S.ppLebih[b.dataset.more]; segarkanTampilan(); });
  $$c('[data-pk]').forEach(el => { const fn = e => { if (e && e.target.closest('select,button,input,a')) return; openDrawer(el.dataset.pk, ids()); }; el.onclick = fn; el.onkeydown = e => { if (e.key === 'Enter') fn(e); }; });
  $$c('[data-ppic]').forEach(b => b.onclick = e => { e.stopPropagation(); const kid = b.dataset.ppic; menuAksi(b, picList().map(p => ({ i: 'person', l: p, fn: () => aturPicUndo(kid, p) }))); });
  $$c('[data-ptinjau]').forEach(b => b.onclick = e => { e.stopPropagation(); bukaAlarmGs(...b.dataset.ptinjau.split('|')); });
  $$c('[data-pverif]').forEach(b => b.onclick = e => { e.stopPropagation(); openDrawer(b.dataset.pverif, ids()); S.dtab = 'data'; renderDrawer(false); toast('Periksa datanya, lengkapi bila perlu, lalu klik "Tandai terverifikasi".'); });
  $$c('[data-plengkap]').forEach(b => b.onclick = e => { e.stopPropagation(); const k = kontrak(b.dataset.plengkap); if (k) openKontrakForm(k, true); });
  $$c('[data-par]').forEach(b => b.onclick = e => { e.stopPropagation(); const [kid, bid] = b.dataset.par.split('|'), k = kontrak(kid); if (k) { openDrawer(kid, ids()); bastModal(k, bid, true); } });
  $$c('[data-gs]').forEach(el => el.onclick = () => bukaAlarmGs(...el.dataset.gs.split('|')));
  $$c('[data-psertim]').forEach(b => b.onclick = e => { e.stopPropagation(); const [kid, bid] = b.dataset.psertim.split('|'), k = kontrak(kid); if (k) isiTanggalBastModal(k, bid); });
  bindMirip($$c, ids);
  $$c('[data-beres]').forEach(b => b.onclick = () => bukaBeres());
  $$c('[data-pperikatan]').forEach(b => b.onclick = e => { e.stopPropagation(); const k = kontrak(b.dataset.pperikatan); if (k) perikatanModal(k); });
  $$c('[data-psekaligus]').forEach(b => b.onclick = () => goKontrak({ quick: 'nopic', pilihSemua: 1 }));
  bindSheetPerhatian(); muatSheetRingkas();
  $$c('[data-pall]').forEach(b => b.onclick = () => goKontrak({ quick: PP_SEMUA[b.dataset.pall], st: b.dataset.pall === 'verif' ? '' : 'OPEN', pic: S.pMine ? S.me.alias || '' : '' }));
}
/** v5.4.0 · ganti PIC lalu tombol Batalkan 8 detik (PIC dikembalikan; di Log tercatat 2 baris). */
function aturPicUndo(kid, baru) {
  const b = kontrak(kid); if (!b) return false;
  const lama = b.k.PIC || '', no = b.k.NoKontrak || kid;
  if (lama === baru) return false;
  if (!jalankanOp('kontrak.pic', kid, { PIC: baru }, { tanda: ['PIC'] })) return false;
  perbaruiBadge();
  toastUndo(baru ? `${no} → PIC ${baru}.` : `${no}: PIC dikosongkan.`, () => {
    if (jalankanOp('kontrak.pic', kid, { PIC: lama }, { tanda: ['PIC'] })) { toast(lama ? `Dibatalkan. PIC kembali ke ${lama}.` : 'Dibatalkan. PIC dikosongkan lagi.'); perbaruiBadge(); if (S.drawer === kid) renderDrawer(false, true); }
  });
  return true;
}
function perbaruiBadge() {
  const cs = document.querySelectorAll('[data-cnt="perhatian"]'); if (cs.length) { const n = jumlahPerhatian(); cs.forEach(c => { c.hidden = !n; c.textContent = n > 999 ? '999+' : n > 99 && c.classList.contains('bbadge') ? '99+' : n; }); }
  const a = document.querySelector('[data-cnt="antrian"]'); if (a) { const n = D.antrianBaru || 0; a.hidden = !n; a.textContent = n > 999 ? '999+' : n; }
  document.querySelectorAll('[data-cnt="draf"]').forEach(x => { x.hidden = !can('target.kelola') || !daftarDraf().length; });   // v5.16.0
}

/** v5.14.0 (5D): cocok di mana? null bila sudah terlihat di nama pelanggan / nomor. */
function sebabCocok(tampak, kolom, s) {
  const sl = s.toLowerCase(), ada = t => String(t || '').toLowerCase().indexOf(sl) >= 0;
  if (!s || tampak.some(ada)) return '';
  const x = kolom.find(z => ada(z[1])); if (!x) return '';
  let t = String(x[1]); const i = t.toLowerCase().indexOf(sl); if (i > 34) t = '…' + t.slice(i - 22);
  return `<div class="psb"><span class="pill p-info">${x[0]}</span><span>${tandai(t, s)}</span></div>`;
}
const sebabK = (b, s) => { const k = b.k; return sebabCocok([custName(k), k.NoKontrak], [['Judul', k.JudulKontrak], ['Customer', k.NamaPelanggan], ['End customer', k.EndCustomer], ['Nama baku', KD.namaBaku(k, 'pel', D.ref)], ['Nama baku', KD.namaBaku(k, 'end', D.ref)], ['PIC', k.PIC], ['ID SKM', k.KontrakID]].concat(KD.hidup(b.order).map(o => ['SO/MI', o.NoOrder])), s); };
const sebabH = (h, s) => sebabCocok([h.EndCustomer || h.NamaPelanggan, h.NoKontrak], [['Judul', h.JudulKontrak], ['Customer', h.NamaPelanggan], ['PIC', h.PIC]], s);

/* ---------------- Ctrl+K: kontrak aktif, kontrak lama (arsip), perintah ---------------- */
let palT = null;
function openPalette() {
  if (!S.me || S.page === 'login' || S.page === 'ganti' || document.querySelector('.pal')) return;
  const d = document.createElement('div'); d.className = 'scrim pal'; let idx = 0, items = [], lama = { q: '', hasil: [], memuat: false };
  d.innerHTML = `<div class="modal" role="dialog" aria-label="Cari"><div class="ps">${ic('search')}<input id="palq" placeholder="Nomor kontrak, nomor lama, SO/MI, pelanggan, atau perintah…" autocomplete="off" aria-label="Cari"><button type="button" class="palx" id="palX" aria-label="Tutup pencarian"><kbd>Esc</kbd><span class="palxi">${ic('x')}</span></button></div><div class="pr" id="palr"></div><div class="pf"><span class="dsk-k"><kbd>↑</kbd><kbd>↓</kbd> pilih</span><span class="dsk-k"><kbd>Enter</kbd> buka</span><span>kontrak diarsipkan, kontrak lama &amp; nomor diabaikan di Antrean ikut dicari</span></div></div>`;
  document.getElementById('overlay-root').appendChild(d);
  const q = d.querySelector('#palq'), r = d.querySelector('#palr');
  const close = () => { clearTimeout(palT); d.classList.add('closing'); setTimeout(() => d.remove(), 200); }; d._close = close;
  d.querySelector('#palX').onclick = close;   // v5.4.1: tombol tutup (di HP tampil sebagai ×)
  const CMD = [['tambah', 'Tambah kontrak', 'add', () => { go('kontrak'); openKontrakForm(null); }, 'kontrak.daftar'], ['upload', 'Upload Excel (template SKM)', 'up2', null, 'kontrak.import'],
    ['import', 'Import data lama (sheet FF)', 'dl', null, 'kontrak.import'], ['beranda', 'Beranda (dashboard)', 'dash'], ['kontrak', 'Kontrak', 'doc', null, 'kontrak.lihat'], ['perhatian', 'Perlu Perhatian', 'warn', null, 'kontrak.lihat'],
    ['gsheet', 'Sheet unit (Google Sheet)', 'sync', null, 'sinkron.jalankan'], ['pengaturan', 'Tahap & aturan', 'tune', null, 'pengaturan.kelola'], ['users', 'Pengguna', 'users', null, 'user.kelola'], ['sistem', 'Sistem', 'db', null, 'user.kelola'],
    ['laporan', 'Laporan pengurusan kontrak', 'chart', null, 'export'], ['__export', 'Export kontrak ke Excel', 'dl', () => { if (S.page !== 'kontrak') go('kontrak'); bukaExportModal(); }, 'export'],
    ['__backup', 'Backup database sekarang', 'db', () => backupSekarang(null), 'user.kelola'], ['__beres', 'Beres-beres data (lengkapi kontrak satu per satu)', 'edit', () => bukaBeres(), 'kontrak.update']].filter(c => !c[4] || can(c[4]));
  const pick = () => { const it = items[idx]; if (!it) return; close(); if (it.type === 'k') { if (S.page !== 'kontrak' && S.page !== 'perhatian' && S.page !== 'beranda') go('kontrak'); openDrawer(it.id); } else if (it.type === 'lama') bukaLama(it.id); else if (it.type === 'antr') bukaAntrianModal(it.a); else if (it.fn) it.fn(); else go(it.id); };
  const cariLama = s => {
    clearTimeout(palT);
    if (s.length < 3 || !can('kontrak.lihat')) { lama = { q: '', hasil: [], memuat: false }; return; }
    if (lama.q === s) return;
    lama = { q: s, hasil: [], memuat: true };
    palT = setTimeout(async () => {
      try { const res = await call('arsip.cari', { q: s }); if (lama.q === s) lama = { q: s, hasil: res.hasil || [], antrian: res.antrian || [], memuat: false }; } catch (e) { lama = { q: s, hasil: [], memuat: false }; }
      if (d.isConnected) draw(true);
    }, 400);
  };
  const draw = keep => {
    const s = q.value.trim(), sl = s.toLowerCase();
    if (!keep) cariLama(s);
    const ks = D.siap && can('kontrak.lihat') ? (s ? kontrakAktif().filter(b => cocokCari(b, s)) : kontrakAktif().slice().sort((a, b) => (a.k.UpdatedAt < b.k.UpdatedAt ? 1 : -1))).slice(0, 6).map(b => ({ type: 'k', id: b.k.KontrakID, b })) : [];
    // kontrak yang diarsipkan manual (Arsip = ya) tetap di data aktif: ikut dicari, diberi label (D16)
    const ds = D.siap && can('kontrak.lihat') && s.length >= 2 ? semuaKontrak().filter(b => KD.bool(b.k.Arsip) && cocokCari(b, s)).slice(0, 3).map(b => ({ type: 'k', id: b.k.KontrakID, b, diarsip: true })) : [];
    const aktifId = {}; semuaKontrak().forEach(b => { aktifId[b.k.KontrakID] = 1; });
    const ls = (lama.hasil || []).filter(h => !aktifId[h.KontrakID]).slice(0, 4).map(h => ({ type: 'lama', id: h.KontrakID, h }));
    const as = (lama.antrian || []).slice(0, 3).map(a => ({ type: 'antr', id: a.AntrianID, a }));   // v4.7.0: nomor diabaikan / bukan FF di Antrian
    const cs = CMD.filter(c => !s || c[1].toLowerCase().indexOf(sl) >= 0).slice(0, 4).map(c => ({ type: 'cmd', id: c[0], t: c[1], ic: c[2], fn: c[3] }));
    items = ks.concat(ds, ls, as, cs); idx = Math.max(0, Math.min(idx, items.length - 1));
    r.innerHTML = items.map((it, i) => it.type === 'k' ? `<div class="pi ${i === idx ? 'on' : ''}" data-i="${i}">${avatarPic(it.b.k.PIC, 1)}<div style="min-width:0;flex:1"><div style="font-weight:700">${tandai(custName(it.b.k), s)}${it.diarsip ? ` <span class="pill p-warn" style="font-size:12.5px" title="${esc(it.b.k.AlasanArsip || '')}">diarsipkan</span>` : ''}</div><div class="mono" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${tandai(it.b.k.NoKontrak, s)}${s && aliasCocok(it.b, s) ? ' · nomor lama ' + tandai(aliasCocok(it.b, s).NoAsli, s) : ''}</div>${sebabK(it.b, s)}</div>${tahapPill(it.b.k.TahapKontrak)}</div>`
      : it.type === 'antr' ? `<div class="pi ${i === idx ? 'on' : ''}" data-i="${i}">${ic('inbox')}<div style="min-width:0;flex:1"><div style="font-weight:700">${esc(it.a.Cust || it.a.NoKontrak)} <span class="pill p-dim" style="font-size:12.5px">Antrean · ${it.a.Status === 'BUKAN_FF' ? 'bukan FF' : 'diabaikan'}</span></div><div class="mono" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.a.NoKontrak)} · ${esc(it.a.NamaTarget)}</div></div><span class="muted" style="font-size:12.5px">kembalikan…</span></div>`
      : it.type === 'lama' ? `<div class="pi ${i === idx ? 'on' : ''}" data-i="${i}">${avatarPic(it.h.PIC, 1)}<div style="min-width:0;flex:1"><div style="font-weight:700">${tandai(it.h.EndCustomer || it.h.NamaPelanggan || '', s)} <span class="pill p-dim" style="font-size:12.5px">arsip ${esc(String(it.h.Lokasi).replace('ARSIP_', ''))}</span></div><div class="mono" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${tandai(it.h.NoKontrak, s)}${it.h.aliasCocok ? ' · nomor lama ' + tandai(it.h.aliasCocok.NoAsli, s) : ''}</div>${it.h.aliasCocok ? '' : sebabH(it.h, s)}</div><span class="pill p-dim">${esc(it.h.StatusKontrak || 'CLOSE')}</span></div>`
      : `<div class="pi ${i === idx ? 'on' : ''}" data-i="${i}">${ic(it.ic)}<div style="flex:1;font-weight:600">${esc(it.t)}</div><span class="muted" style="font-size:12.5px">${it.fn || ['upload', 'import'].indexOf(it.id) >= 0 ? 'perintah' : 'halaman'}</span></div>`).join('')
      + (lama.memuat ? '<div class="pi muted" style="cursor:default"><span class="bspin" style="color:var(--accent)"></span>Mencari juga di kontrak lama…</div>' : '')
      || '<div class="muted" style="padding:14px">Tidak ada yang cocok.</div>';
    r.querySelectorAll('[data-i]').forEach(el => { el.onmouseenter = () => { idx = +el.dataset.i; r.querySelectorAll('.pi').forEach((x, j) => x.classList.toggle('on', j === idx)); }; el.onclick = pick; });
  };
  q.oninput = () => { idx = 0; draw(); };
  q.onkeydown = e => { if (e.key === 'ArrowDown') { idx = Math.min(items.length - 1, idx + 1); draw(true); e.preventDefault(); } else if (e.key === 'ArrowUp') { idx = Math.max(0, idx - 1); draw(true); e.preventDefault(); } else if (e.key === 'Enter') { e.preventDefault(); pick(); } };
  d.addEventListener('click', e => { if (e.target === d) close(); });
  draw(); q.focus(); setTimeout(() => q.focus(), 30);   // v5.2.1: fokus langsung, ketikan pertama tidak hilang
}
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key).toLowerCase() === 'k') { e.preventDefault(); if (!document.querySelector('.scrim.jalan')) openPalette(); }
});

/* ---------- v5.4.0 (7A–7B): Beres-beres data · satu kontrak per layar, hanya kolom yang masih kosong ---------- */
const BB_NAMA = { PIC: 'PIC', Customer: 'Customer', EndCustomer: 'End customer', NilaiKontrak: 'Nilai kontrak', Segment: 'Segment', Populasi: 'Populasi', OrderInternal: 'SO/MI', JumlahLokasi: 'Jumlah lokasi', TahunProject: 'Tahun project', TglBastDone: 'Tanggal BAST Done' };
/** v5.9.0: BAST yang sudah Sertim AR (data lama) tapi tanggal BAST Done kosong. */
const bastTanpaDone = b => KD.hidup(b.bast).filter(x => KD.bastClose(x, D.ref) && (!String(x.TglBastDone || '').trim() || !String(x.TglSertimAR || '').trim()));
/** Kolom yang masih kosong untuk kontrak ini (PIC hanya untuk pemegang Atur PIC). */
function kolomBeres(b, o) {
  if (b.k.StatusKontrak === 'CLOSE') return o.bast && can('kontrak.update') && bastTanpaDone(b).length ? ['TglBastDone'] : [];
  const kur = can('kontrak.update') && o.lengkap ? KD.fieldKurang(b, D.cfg).filter(f => f !== 'PIC' && BB_NAMA[f]) : [];
  if (o.bast && can('kontrak.update') && bastTanpaDone(b).length) kur.push('TglBastDone');
  if (o.pic && can('pic.atur') && !b.k.PIC) kur.unshift('PIC');
  return kur;
}
function antreBeres(o) {
  const ag = b => { const h = agingKontrak(b); return h === null || h === undefined ? -1 : h; };
  return semuaKontrak().filter(b => !KD.bool(b.k.Arsip) && (!o.mine || (S.me.alias && b.k.PIC === S.me.alias)) && kolomBeres(b, o).length)
    .sort(o.urut === 'lama' ? (a, b) => ag(b) - ag(a) : (a, b) => (Number(b.k.NilaiKontrak) || 0) - (Number(a.k.NilaiKontrak) || 0));
}
function bukaBeres() {
  if (!can('kontrak.update') && !can('pic.atur')) { toast('Akun ini tidak punya izin mengubah kontrak.', true); return; }
  if (!D.siap) { toast('Data masih dimuat. Coba lagi sebentar.'); return; }
  const o = S.bbOpsi || (S.bbOpsi = { pic: can('pic.atur'), lengkap: can('kontrak.update'), mine: false, urut: 'nilai' });
  if (!can('pic.atur')) o.pic = false; if (!can('kontrak.update')) o.lengkap = false;
  const d = document.createElement('div'); d.className = 'scrim bbs';
  d.innerHTML = '<div class="modal bbm" role="dialog" aria-modal="true" aria-label="Beres-beres data"></div>';
  document.getElementById('overlay-root').appendChild(d);
  const m = d.querySelector('.bbm'), st = { d, m, o, q: null, i: 0, isi: 0, lewat: 0 };
  d._close = () => { if (st.q && st.i < st.q.length && st.isi) {   // v5.21.0: belum mengisi apa pun → langsung tutup
    st.henti = true; st.i = st.q.length; bbRender(st); return; } d.classList.add('closing'); setTimeout(() => d.remove(), 200); };
  d.addEventListener('click', e => { if (e.target === d) d._close(); });
  bbRender(st);
}
function bbRender(st) {
  const { m, o } = st;
  if (!st.q) {   // 7A · pilihan awal
    const n = antreBeres(o).length, nPic = semuaKontrak().filter(b => !KD.bool(b.k.Arsip) && b.k.StatusKontrak !== 'CLOSE' && !b.k.PIC).length;
    const nLk = semuaKontrak().filter(b => !KD.bool(b.k.Arsip) && b.k.StatusKontrak !== 'CLOSE' && KD.fieldKurang(b, D.cfg).some(f => f !== 'PIC')).length;
    const nBd = semuaKontrak().filter(b => !KD.bool(b.k.Arsip) && bastTanpaDone(b).length).length;
    m.innerHTML = `<h3>Beres-beres data ${tip('Satu kontrak per layar, hanya kolom yang masih kosong. Tiap simpan = perubahan biasa: masuk Log dan dikirim ke sheet unit pada penulisan berikutnya. Kolom yang dibiarkan kosong tidak disentuh.')}</h3>
     <div class="bbf"><div class="lbl">Kerjakan</div>
      ${can('pic.atur') ? `<label class="row bbck"><input type="checkbox" class="chk" id="bbPic" ${o.pic ? 'checked' : ''}> Kontrak tanpa PIC <span class="pill p-dim">${nPic}</span></label>` : ''}
      ${can('kontrak.update') ? `<label class="row bbck"><input type="checkbox" class="chk" id="bbLk" ${o.lengkap ? 'checked' : ''}> Data kontrak belum lengkap <span class="pill p-dim">${nLk}</span></label>` : ''}
      ${can('kontrak.update') && nBd ? `<label class="row bbck"><input type="checkbox" class="chk" id="bbBd" ${o.bast ? 'checked' : ''}> Sertim AR tanpa tanggal BAST Done / Sertim (data lama) <span class="pill p-dim">${nBd}</span></label>` : ''}</div>
     ${S.me.alias ? `<div class="bbf"><div class="lbl">Lingkup</div><div class="seg"><button type="button" data-bbmine="0" class="${o.mine ? '' : 'on'}">Semua</button><button type="button" data-bbmine="1" class="${o.mine ? 'on' : ''}">Milik saya</button></div></div>` : ''}
     <div class="bbf"><div class="lbl">Urutan</div><div class="seg"><button type="button" data-bburut="nilai" class="${o.urut === 'nilai' ? 'on' : ''}">Nilai terbesar dulu</button><button type="button" data-bburut="lama" class="${o.urut === 'lama' ? 'on' : ''}">Paling lama dulu</button></div></div>
     <div class="acts"><span class="muted" style="font-size:12.5px;margin-right:auto">${n} kontrak (tanpa dobel)</span><button type="button" class="btn" id="bbBatal">Batal</button><button type="button" class="btn pri" id="bbMulai" ${n ? '' : 'disabled'}>Mulai ${ic('chevR', 's')}</button></div>`;
    const ul = () => bbRender(st);
    const cp = m.querySelector('#bbPic'), cl = m.querySelector('#bbLk');
    if (cp) cp.onchange = () => { o.pic = cp.checked; ul(); }; if (cl) cl.onchange = () => { o.lengkap = cl.checked; ul(); };
    const cb = m.querySelector('#bbBd'); if (cb) cb.onchange = () => { o.bast = cb.checked; ul(); };
    m.querySelectorAll('[data-bbmine]').forEach(b => b.onclick = () => { o.mine = b.dataset.bbmine === '1'; ul(); });
    m.querySelectorAll('[data-bburut]').forEach(b => b.onclick = () => { o.urut = b.dataset.bburut; ul(); });
    m.querySelector('#bbBatal').onclick = () => st.d._close();
    m.querySelector('#bbMulai').onclick = () => { st.q = antreBeres(o).map(b => b.k.KontrakID); st.i = 0; bbRender(st); };
    fokusAwal(() => m.querySelector('#bbMulai:not([disabled])'), 30);
    return;
  }
  // lewati kontrak yang sudah lengkap sejak daftar dihitung (mis. diisi orang lain / sinkron)
  while (st.i < st.q.length && !(kontrak(st.q[st.i]) && kolomBeres(kontrak(st.q[st.i]), o).length)) st.i++;
  if (st.i >= st.q.length) {
    const sisa = antreBeres(o).length;   // v5.4.1: keluar di tengah jalan = "Dihentikan", bukan "Selesai"
    m.innerHTML = (st.henti
      ? `<div class="bbdone henti"><div class="ok">${ic('info')}</div><h3>${st.isi} kontrak sudah lengkap.</h3><p class="muted">${sisa ? 'Sisanya bisa dilanjutkan nanti.' : 'Semua sudah beres.'}</p>`
      : `<div class="bbdone"><div class="ok">${ic('check')}</div><h3>${st.isi ? 'Selesai' : 'Tidak ada yang dilengkapi'}</h3><p class="muted">${st.isi ? st.isi + ' kontrak dilengkapi' + (st.lewat ? ', ' + st.lewat + ' dilewati' : '') + '.' : st.lewat + ' dilewati.'}${st.lewat ? ' Yang dilewati tetap ada di Perlu Perhatian.' : ''}</p>`) + `
     <div class="acts"><button type="button" class="btn pri polos" id="bbTutup">Tutup</button></div></div>`;
    st.d._close = () => { st.d.classList.add('closing'); setTimeout(() => st.d.remove(), 200); };
    m.querySelector('#bbTutup').onclick = st.d._close; setTimeout(() => m.querySelector('#bbTutup').focus(), 30);
    if (typeof perbaruiBadge === 'function') perbaruiBadge();
    return;
  }
  const b = kontrak(st.q[st.i]), k = b.k, kol = kolomBeres(b, o), pct = Math.round(st.i / st.q.length * 100), h = agingKontrak(b);
  const fld = f => {
    const L = `<div class="lbl">${esc(BB_NAMA[f])}</div>`;
    if (f === 'PIC') return `<div class="bbf">${L}<div class="opts" data-opt="PIC">${picList().map(p => `<button type="button" class="chipf" data-v="${esc(p)}">${esc(p)}</button>`).join('')}</div></div>`;
    if (f === 'Segment') return `<div class="bbf">${L}<div class="opts" data-opt="Segment">${aktifRef(D.ref.segment).map(x => `<button type="button" class="chipf" data-v="${esc(x.Kode)}" title="${esc(x.Label || x.Kode)}">${esc(x.Kode)}</button>`).join('')}</div></div>`;
    if (f === 'NilaiKontrak') return `<div class="bbf">${L}<div class="row" style="flex-wrap:nowrap;gap:8px"><span class="muted">Rp</span><input class="inp tnum" data-in="NilaiKontrak" inputmode="numeric" placeholder="mis. 250.000.000" style="max-width:240px"></div></div>`;
    if (f === 'OrderInternal') return `<div class="bbf">${L}<div class="row" style="gap:8px"><div class="seg bbjo" data-jo><button type="button" class="on" data-v="SO">SO</button><button type="button" data-v="MI">MI</button></div><input class="inp mono" data-in="SO" placeholder="Nomor SO/MI" style="max-width:220px"><label class="row bbck" style="font-size:12.5px"><input type="checkbox" class="chk" data-in="SOBelum"> belum terbit</label></div></div>`;
    if (f === 'EndCustomer') return `<div class="bbf">${L}<input class="inp" data-in="EndCustomer" maxlength="120" placeholder="Nama end customer" style="max-width:340px">${k.NamaPelanggan ? `<div style="margin-top:6px"><button type="button" class="chipf" data-sama="EndCustomer" data-v="${esc(k.NamaPelanggan)}">Sama dengan pelanggan: ${esc(k.NamaPelanggan)}</button></div>` : ''}</div>`;
    if (f === 'Customer') return `<div class="bbf">${L}<input class="inp" data-in="NamaPelanggan" maxlength="120" placeholder="Nama customer (direct)" style="max-width:340px">${k.EndCustomer ? `<div style="margin-top:6px"><button type="button" class="chipf" data-sama="NamaPelanggan" data-v="${esc(k.EndCustomer)}">Sama dengan end customer: ${esc(k.EndCustomer)}</button></div>` : ''}</div>`;
    if (f === 'TahunProject') { const th = String(new Date().getFullYear()); return `<div class="bbf">${L}<div class="row" style="gap:8px"><input class="inp tnum" data-in="TahunProject" maxlength="4" inputmode="numeric" placeholder="${th}" style="max-width:120px"><button type="button" class="chipf" data-sama="TahunProject" data-v="${th}">${th}</button><button type="button" class="chipf" data-sama="TahunProject" data-v="${Number(th) - 1}">${Number(th) - 1}</button></div></div>`; }
    if (f === 'TglBastDone') return `<div class="bbf">${L}${bastTanpaDone(b).map(x => `<div class="row" style="gap:8px;margin-bottom:6px"><span style="font-size:12.5px;font-weight:600;min-width:64px" title="${esc(x.BASTID)}">${esc(namaBast(x.BASTID))}</span>
      ${x.TglBastDone ? `<span class="muted" style="font-size:12px">BAST Done ${esc(tglId(x.TglBastDone))}</span>` : `<label class="row" style="gap:6px;font-size:12.5px">BAST Done <input class="inp" type="date" data-bd="${esc(x.BASTID)}" max="${hariIniStr()}" style="max-width:170px"></label>`}
      ${x.TglSertimAR ? `<span class="muted" style="font-size:12px">Sertim ${esc(tglId(x.TglSertimAR))}</span>` : `<label class="row" style="gap:6px;font-size:12.5px">Sertim AR <input class="inp" type="date" data-bs="${esc(x.BASTID)}" max="${hariIniStr()}" style="max-width:170px"></label>`}</div>`).join('')}</div>`;
    if (f === 'JumlahLokasi') return `<div class="bbf">${L}<input class="inp tnum" data-in="JumlahLokasi" type="number" min="1" style="max-width:140px"></div>`;
    const uniq = [...new Set(semuaKontrak().map(x => x.k[f]).filter(Boolean))].sort().slice(0, 12);
    return `<div class="bbf">${L}<input class="inp" data-in="${f}" maxlength="120" style="max-width:240px">${uniq.length ? `<div class="opts" style="margin-top:6px">${uniq.map(v => `<button type="button" class="chipf" data-sama="${f}" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div>` : ''}</div>`;
  };
  const sdh = [['Pelanggan', k.NamaPelanggan], ['End customer', k.EndCustomer], ['UIC', k.UIC], ['PIC', k.PIC], ['Segment', k.Segment], ['Nilai', k.NilaiKontrak ? rp(k.NilaiKontrak) : ''], ['Tahun', k.TahunProject],
    ['SO/MI', KD.hidup(b.order).map(x => KD.teksOrder(x)).join(', ') || (KD.bool(k.SOBelum) ? 'belum terbit' : '')]].filter(x => KD.t(x[1]));
  m.innerHTML = `<div class="row bbtop"><b>${st.i + 1} dari ${st.q.length}</b><span class="muted">kontrak</span><span class="sp"></span><span class="muted">${st.isi} dilengkapi · ${st.lewat} dilewati</span><button type="button" class="btn sm ghost" id="bbKeluar">Keluar (Esc)</button></div>
   <div class="lbar" style="margin:6px 0 14px"><i style="width:${Math.max(3, pct)}%"></i></div>
   <form class="bbw" id="bbForm" autocomplete="off"><div class="bbisi">
     <div class="mono muted" style="font-size:12.5px;overflow-wrap:anywhere">${esc(k.NoKontrak)} · ${esc(k.KontrakID)}</div><div class="bbn">${esc(custName(k))}</div><div class="muted" style="font-size:13px">${esc(k.JudulKontrak)}</div>
     <div class="row" style="gap:6px;margin:8px 0 4px">${KD.hidup(b.bast).length ? tahapPill(k.TahapKontrak) + ageChipK(b) : '<span class="pill p-dim">Belum ada BAST</span>'}</div>
     <div class="lbl" style="color:var(--warn);margin-top:10px">Masih kosong</div>${kol.map(fld).join('')}
     <div class="bberr" id="bbErr" hidden></div>
     <div class="row" style="margin-top:14px"><button type="button" class="btn" id="bbLewati">Lewati</button><span class="sp"></span><button type="submit" class="btn pri" id="bbSimpan">Simpan &amp; lanjut ↵</button></div></div>
    <div class="bbr"><div class="lbl" style="color:var(--mute)">Sudah terisi</div><dl class="kv">${sdh.map(([a, v]) => `<dt>${a}</dt><dd>${esc(v)}</dd>`).join('') || '<dd class="muted">—</dd>'}</dl>
     <button type="button" class="btn sm ghost" id="bbDetail" style="margin-top:8px">Buka detail kontrak</button></div></form>`;
  const $m = s => m.querySelector(s);
  m.querySelectorAll('.opts[data-opt]').forEach(op => op.onclick = e => { const x = e.target.closest('[data-v]'); if (!x) return; const on = !x.classList.contains('on'); op.querySelectorAll('.chipf').forEach(c => c.classList.remove('on')); x.classList.toggle('on', on); });
  m.querySelectorAll('[data-sama]').forEach(x => x.onclick = () => { const i = m.querySelector(`[data-in="${x.dataset.sama}"]`); if (i) { i.value = x.dataset.v; i.focus(); } });
  const jo = $m('[data-jo]'); if (jo) jo.onclick = e => { const x = e.target.closest('button'); if (!x) return; jo.querySelectorAll('button').forEach(c => c.classList.toggle('on', c === x)); };
  const nil = $m('[data-in="NilaiKontrak"]'); if (nil) nil.oninput = () => { const dgt = nil.value.replace(/\D/g, ''); nil.value = dgt ? Number(dgt).toLocaleString('id-ID') : ''; };
  const sb = $m('[data-in="SOBelum"]'); if (sb) sb.onchange = () => { $m('[data-in="SO"]').disabled = sb.checked; };
  const lanjut = () => { st.i++; bbRender(st); };
  $m('#bbKeluar').onclick = () => st.d._close();
  $m('#bbLewati').onclick = () => { st.lewat++; lanjut(); };
  $m('#bbDetail').onclick = () => { const kid = k.KontrakID; st.d.classList.add('closing'); setTimeout(() => st.d.remove(), 200); openDrawer(kid); };
  $m('#bbForm').onsubmit = e => {
    e.preventDefault();
    const f = {}, val = n => { const i = m.querySelector(`[data-in="${n}"]`); return i && !i.disabled ? i.value.trim() : ''; };
    let pic = null, so = '';
    m.querySelectorAll('.opts[data-opt]').forEach(op => { const x = op.querySelector('.chipf.on'); if (!x) return; if (op.dataset.opt === 'PIC') pic = x.dataset.v; else f[op.dataset.opt] = x.dataset.v; });
    ['NamaPelanggan', 'EndCustomer', 'TahunProject', 'JumlahLokasi', 'Populasi'].forEach(n => { const v = val(n); if (v) f[n] = v; });
    const bdm = {};
    m.querySelectorAll('[data-bd]').forEach(i => { if (i.value) (bdm[i.dataset.bd] = bdm[i.dataset.bd] || { id: i.dataset.bd }).TglBastDone = i.value; });
    m.querySelectorAll('[data-bs]').forEach(i => { if (i.value) (bdm[i.dataset.bs] = bdm[i.dataset.bs] || { id: i.dataset.bs }).TglSertimAR = i.value; });
    const bd = Object.keys(bdm).map(x => bdm[x]);
    const nv = val('NilaiKontrak').replace(/\D/g, ''); if (nv) f.NilaiKontrak = nv;
    if (sb && sb.checked) f.SOBelum = 'TRUE'; else if (val('SO')) { const j = (jo && jo.querySelector('.on') || {}).dataset; so = (j && j.v === 'MI' && !/^MI\b/i.test(val('SO')) ? 'MI ' : '') + val('SO'); }
    if (pic === null && !Object.keys(f).length && !so && !bd.length) { st.lewat++; toast('Tidak ada yang diisi, dianggap dilewati.'); lanjut(); return; }
    const err = $m('#bbErr'), isi = [];
    try {
      if (Object.keys(f).length) { jalankanOp('kontrak.ubah', k.KontrakID, { f }, { lempar: true }); Object.keys(f).forEach(x => isi.push(x === 'SOBelum' ? 'SO/MI belum terbit' : (KD.LABEL[x] || x))); }
      if (so) { jalankanOp('order.daftar', k.KontrakID, { teks: so }, { lempar: true }); isi.push('SO/MI'); }
      bd.forEach(x => { jalankanOp('bast.ubah', k.KontrakID, x, { lempar: true }); isi.push('Tanggal ' + x.id); });
      if (pic !== null) { jalankanOp('kontrak.pic', k.KontrakID, { PIC: pic }, { lempar: true }); isi.push('PIC ' + pic); }
    } catch (x) { err.hidden = false; err.textContent = x.message || String(x); return; }
    st.isi++; toast('Tersimpan: ' + isi.join(', ') + '.'); lanjut();
  };
  fokusAwal(() => m.querySelector('input:not([type=checkbox]), .opts .chipf'), 30);
}
