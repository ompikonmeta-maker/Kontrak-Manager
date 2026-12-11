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
const kendBatas = () => Number(D.cfg.KENDALA_BATAS_HARI) || 14;
const bastLewat = b => KD.bastOpen(b, D.ref).filter(x => { const h = hariTahap(x); return h !== null && h > batasTahap(x.KodeTahap); });
const PARSIAL_IMPORT = 'BAST parsial (dari data lama)';
const parsialImport = b => KD.hidup(b.bast).some(x => String(x.Keterangan).indexOf(PARSIAL_IMPORT) === 0);
function goKontrak(patch) { Object.assign(S.kf, { q: '', st: 'OPEN', quick: '', tahap: '', ku: '', pic: '', pop: '', seg: '', cust: '', uic: '', kend: '' }, patch); S.kpg = 1; go('kontrak'); }

/* ---------------- Dashboard (§10) ---------------- */
/** v5.0.0 · batang per tahap (menggantikan lintasan orbit). Kelas .pnode + data-tahap tetap dipakai (klik → daftar kontrak tahap itu). */
function tahapBars(list) {
  const st = D.ref.tahap.filter(t => t.Aktif), open = list.filter(b => b.k.StatusKontrak === 'OPEN'), bulan = (D.hariIni || hariIniStr()).slice(0, 7);
  if (!st.length) return '<div class="muted">Belum ada tahap aktif.</div>';
  const data = st.map(t => ({ t, cnt: t.Penutup ? list.filter(b => b.k.StatusKontrak === 'CLOSE' && String(b.k.TglClose).slice(0, 7) === bulan).length : open.filter(b => b.k.TahapKontrak === t.Kode).length,
    od: t.Penutup ? 0 : open.reduce((a, b) => a + bastLewat(b).filter(x => x.KodeTahap === t.Kode).length, 0) }));
  const mxRaw = Math.max(1, ...data.map(x => x.cnt)), step = mxRaw <= 4 ? 1 : mxRaw <= 8 ? 2 : Math.ceil(mxRaw / 4 / 5) * 5, mx = step * 4;
  let top = 0; data.forEach((x, i) => { if (!x.t.Penutup && x.cnt > data[top].cnt) top = i; });
  return `<div class="vchart">${[0, 1, 2, 3, 4].map(g => `<div class="gl" style="bottom:${g * 25}%"><span>${(step * g).toLocaleString('id-ID')}</span></div>`).join('')}
   <div class="vbars" id="vbars">${data.map((x, i) => { const h = (x.cnt / mx * 100).toFixed(1) + '%', parts = String(x.t.Label).split(' / ');
     return `<button class="vbar pnode ${x.t.Penutup ? 'closer' : ''} ${i === top ? 'on' : ''}" data-def="${i === top ? 1 : 0}" data-tahap="${esc(x.t.Kode)}" style="--d:${i};--h:${h}" aria-label="${esc(x.t.Label)}: ${x.cnt} kontrak">
      <span class="tt">${x.cnt.toLocaleString('id-ID')} kontrak<small>${x.t.Penutup ? 'close bulan ini' : (x.od ? x.od + ' BAST lewat batas · ' : '') + esc(x.t.Label)}</small></span>${x.od ? `<span class="od" title="${x.od} BAST lewat batas aging">${x.od}</span>` : ''}<i style="height:${h}"></i><em>${esc(parts[0])}${parts[1] ? '<br>/ ' + esc(parts[1]) : ''}</em></button>`; }).join('')}</div></div>`;
}
/** Donut umur di tahap (kontrak OPEN), memakai batas AGING_BATAS. */
function agingDonut(open) {
  const bt = agingBatas(), K = ['fresh', 'warm', 'stale', 'cold'], c = { fresh: 0, warm: 0, stale: 0, cold: 0 };
  open.forEach(b => { const h = agingKontrak(b); if (h !== null) c[KD.bucket(h, bt)]++; });
  const tot = K.reduce((a, k) => a + c[k], 0), tanpa = open.length - tot, C = 2 * Math.PI * 44, gap = tot > 1 ? 3 : 0; let acc = 0;
  const lbl = { fresh: `0–${bt[0]} hari`, warm: `${bt[0] + 1}–${bt[1]} hari`, stale: `${bt[1] + 1}–${bt[2]} hari`, cold: `Lebih ${bt[2]} hari` };
  const arcs = tot ? K.map(k => { const f = c[k] / tot, len = Math.max(0, f * C - (c[k] ? gap : 0)), o = -acc * C; acc += f; return c[k] ? `<circle cx="60" cy="60" r="44" stroke="var(--${k})" stroke-dasharray="${len.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${REDUCED ? o.toFixed(2) : C.toFixed(2)}" data-o="${o.toFixed(2)}"/>` : ''; }).join('') : '';
  return `<div class="dn"><div class="dw"><svg viewBox="0 0 120 120" id="donut"><circle cx="60" cy="60" r="44" stroke="var(--barc)"/>${arcs}</svg><div class="dc"><b>${tot.toLocaleString('id-ID')}</b><small>kontrak ber-BAST</small></div></div>
   <div class="lgd2">${K.map(k => `<div style="display:flex;align-items:center;gap:8px;white-space:nowrap"><i style="background:var(--${k})"></i>${lbl[k]}<b>${c[k].toLocaleString('id-ID')}</b></div>`).join('')}${tanpa > 0 ? `<div class="muted" style="display:flex;align-items:center;gap:8px;white-space:nowrap"><i style="background:var(--barc)"></i>Tanpa BAST berjalan<b>${tanpa.toLocaleString('id-ID')}</b></div>` : ''}</div></div>`;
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
    const mine = open.filter(b => b.k.PIC === p), ag = { fresh: 0, warm: 0, stale: 0, cold: 0 };
    mine.forEach(b => { const h = agingKontrak(b); if (h !== null) ag[KD.bucket(h, agingBatas())]++; });
    return { p, open: mine.length, kend: mine.reduce((a, b) => a + KD.kendalaAktif(b).length, 0), lewat: mine.filter(b => bastLewat(b).length).length, ag, u: per[p] };
  });
  const noPic = S.dMine ? 0 : open.filter(b => !b.k.PIC).length;
  const upd = t => !r7 ? '<span class="bspin" style="width:12px;height:12px;color:var(--accent)"></span>' : !t.u ? '<span class="dim">0</span>'
    : `<div class="row" style="flex-wrap:nowrap;gap:10px"><span class="spark" title="Perubahan per hari, 7 hari terakhir">${t.u.n.map(v => `<i style="height:${4 + Math.min(18, v * 2)}px"></i>`).join('')}</span><b class="tnum">${t.u.n.reduce((a, b) => a + b, 0)}</b>${t.u.bantu ? `<span class="muted" style="font-size:12px;white-space:nowrap">· ${t.u.bantu} bantu</span>` : ''}</div>`;
  return `<div id="timTbl"><div class="tbl-wrap"><table class="t"><thead><tr><th>PIC</th><th class="num">OPEN</th><th class="num">Kendala</th><th class="num">Lewat batas</th><th>Aging</th><th>Update 7 hari</th></tr></thead><tbody>
    ${team.map(t => `<tr class="click" data-dpic="${esc(t.p)}"><td><div class="row" style="flex-wrap:nowrap">${avatarPic(t.p, 1)}<b>${esc(t.p)}</b></div></td><td class="num"><b>${t.open}</b></td>
      <td class="num">${t.kend ? `<span class="pill p-crit">${t.kend}</span>` : '<span class="dim">0</span>'}</td><td class="num">${t.lewat ? `<span class="pill p-warn">${t.lewat}</span>` : '<span class="dim">0</span>'}</td>
      <td><div class="agebar" title="0–${agingBatas()[0]} hari: ${t.ag.fresh} · sampai ${agingBatas()[1]}: ${t.ag.warm} · sampai ${agingBatas()[2]}: ${t.ag.stale} · lebih: ${t.ag.cold}">${['fresh', 'warm', 'stale', 'cold'].map(k => t.ag[k] ? `<i style="flex:${t.ag[k]};background:var(--${k})"></i>` : '').join('')}</div></td>
      <td>${upd(t)}</td></tr>`).join('') || `<tr><td colspan="6" class="muted" style="text-align:center;padding:20px">${S.dMine ? 'Akun Anda tidak punya Alias PIC, jadi tidak ada kontrak milik Anda.' : 'Belum ada user dengan Alias PIC.'}</td></tr>`}
    ${noPic ? `<tr class="click" data-dpic="__none"><td><div class="row" style="flex-wrap:nowrap">${avatarPic('', 1)}<b style="color:var(--warn)">Tanpa PIC</b></div></td><td class="num"><b>${noPic}</b></td><td></td><td></td><td></td><td class="muted" style="font-size:12px">Perlu ditugaskan</td></tr>` : ''}
   </tbody></table></div>
   <div class="row muted" style="font-size:11.5px;margin-top:8px">"Update 7 hari" diringkas server dari Log sekali per jam${r7 && r7.dibuat ? ' · terakhir ' + esc(String(r7.dibuat).slice(11, 16)) : ''}.<span class="sp"></span>${r7 ? '<button class="btn sm ghost" id="d7seg">Segarkan</button>' : ''}</div></div>`;
}
function viewDash() {
  if (!can('kontrak.lihat')) return `<div class="card"><h2>Belum ada menu untuk role Anda</h2><p class="muted">Hubungi admin bila Anda perlu melihat kontrak.</p></div>`;
  if (!D.siap) return '<div class="loading"><div class="spinner"></div>Memuat data aktif…</div>';
  siapkanLingkup();
  const mine = b => !S.dMine || b.k.PIC === S.me.alias;
  const AK = kontrakAktif().filter(mine), open = AK.filter(b => b.k.StatusKontrak === 'OPEN'), bulan = (D.hariIni || hariIniStr()).slice(0, 7);
  const bastOpen = open.reduce((a, b) => a + KD.bastOpen(b, D.ref).length, 0) + AK.filter(b => b.k.StatusKontrak !== 'OPEN').reduce((a, b) => a + KD.bastOpen(b, D.ref).length, 0);
  const nilai = open.reduce((a, b) => a + (Number(b.k.NilaiKontrak) || 0), 0);
  const kend = AK.reduce((a, b) => a + KD.kendalaAktif(b).length, 0), kendLama = AK.reduce((a, b) => a + KD.kendalaAktif(b).filter(x => (KD.hariSejak(x.Mulai, D.hariIni) || 0) > kendBatas()).length, 0);
  const closeN = AK.filter(b => b.k.StatusKontrak === 'CLOSE' && String(b.k.TglClose).slice(0, 7) === bulan).length;
  const ku = {}; open.forEach(b => { if (b.k.KendalaUmum) ku[b.k.KendalaUmum] = (ku[b.k.KendalaUmum] || 0) + 1; });
  const kuArr = Object.keys(ku).sort((a, b) => ku[b] - ku[a]), maxK = Math.max(1, ...kuArr.map(x => ku[x]));
  const warnaKu = v => D.ref.kendala.some(x => x.Label === v) ? 'var(--crit)' : D.ref.tahap.some(x => x.Penutup && x.Label === v) ? 'var(--ok)' : v === KD.LABEL_TANPA_BAST ? 'var(--dim)' : 'var(--navy)';
  const belum = open.filter(b => !KD.hidup(b.bast).length).length, sisa = open.filter(b => KD.statusKontrak(b, D.ref).menunggu).length;
  const kpi = (l, v, s, g, col) => `<div class="kpi"><div class="t"><span class="ic">${ic(g, 's')}</span>${l}</div><div class="v tnum" ${col ? `style="color:${col}"` : ''}>${v}</div><div class="s">${s}</div></div>`;
  const q = id => QUICK.find(x => x[0] === id)[2];
  const kual = [['nopic', 'person', 'Tanpa PIC', 'Perlu ditugaskan oleh pemegang Atur PIC', open.filter(q('nopic')).length, 'crit'], ['kurang', 'doc', 'Data belum lengkap', 'Field wajib belum terisi', open.filter(q('kurang')).length, 'warn'],
    ['noupd', 'edit', 'Belum ada update detil', 'Kolom UPDATE SI / update detil masih kosong', open.filter(q('noupd')).length, 'info'], ['lewat', 'hourglass', 'BAST lewat batas aging', 'Lebih dari batas hari tahapnya', open.filter(b => bastLewat(b).length).length, 'crit'],
    ['kend', 'alert', 'Ada kendala aktif', 'Kendala belum ditutup', open.filter(q('kend')).length, 'warn']].filter(x => x[0] !== 'nopic' || can('pic.atur'));   // v4.9.1: tanpa PIC hanya untuk Atur PIC
  if (!S.dash7 && !S.dash7Memuat) setTimeout(() => muatDash7(false), 0);
  return `<div class="row1"><div class="row" style="gap:8px"><div class="seg" role="group" aria-label="Lingkup">${[[false, 'Tim SI'], [true, 'Milik saya']].map(([v, l]) => `<button data-dmine="${v}" class="${S.dMine === v ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${S.dMine && !S.me.alias ? '<span class="pill p-warn">Akun ini tidak punya Alias PIC</span>' : ''}</div><small>Dihitung dari data aktif · ikut berubah saat ada simpan/sinkron</small></div>
  <div class="kpis">
   ${kpi('Kontrak OPEN', open.length.toLocaleString('id-ID'), `dari ${AK.length.toLocaleString('id-ID')} kontrak aktif`, 'doc')}
   ${kpi('BAST OPEN', bastOpen.toLocaleString('id-ID'), 'termasuk BAST/BAA parsial', 'flag')}
   ${kpi('Nilai kontrak OPEN', rpShort(nilai), `<span class="tnum">${rp(nilai)}</span>`, 'chart')}
   ${kpi('Kendala aktif', kend.toLocaleString('id-ID'), `${kendLama} lebih dari ${kendBatas()} hari`, 'alert', kend ? 'var(--crit)' : '')}
   ${kpi('Close bulan ini', closeN.toLocaleString('id-ID'), new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }), 'check', closeN ? 'var(--ok)' : '')}
  </div>
  <div class="g2v">
   <div class="card"><div class="ch"><div><h3>Kontrak OPEN per tahap</h3><p>Klik batang untuk membuka daftar kontrak tahap itu · tahap kontrak = tahap BAST OPEN paling awal</p></div>
     <div class="chips2"><button class="chipf" data-dku="${esc(KD.LABEL_TANPA_BAST)}">Belum ada BAST <b>${belum}</b></button><button class="chipf" data-dq="parsial">Menunggu BAST lanjutan <b>${sisa}</b></button></div></div>
    ${tahapBars(AK)}</div>
   <div class="card"><div class="ch"><div><h3>Umur di tahap</h3><p>Kontrak OPEN yang punya BAST berjalan, menurut lama di tahap sekarang</p></div><button class="lnk" data-dq="lewat">Lewat batas</button></div>${agingDonut(open)}</div>
  </div>
  <div class="g2w">
   <div class="card"><div class="ch" style="margin-bottom:6px"><div><h3>Tim per PIC</h3><p>Kontrak OPEN yang dipegang tiap PIC · klik baris untuk melihat kontraknya</p></div></div>${timTabel()}</div>
   <div class="card"><div class="ch"><div><h3>Kualitas data</h3><p>Klik untuk membuka daftar terfilter</p></div><button class="lnk" data-go2="perhatian">Perlu Perhatian</button></div>
    <ul class="ql">${kual.map(([qk, icn, l, sub, n, c]) => `<li data-dq="${qk}" role="button" tabindex="0"><span class="qi" style="background:var(--${n ? c : 'ok'}bg);color:var(--${n ? c : 'ok'})">${ic(n ? icn : 'check')}</span><div><b>${l}</b><small>${sub}</small></div><span class="qn tnum">${n.toLocaleString('id-ID')}</span></li>`).join('')}</ul></div>
  </div>
  <div class="g2w">
   <div class="card"><div class="ch" style="margin-bottom:12px"><div><h3>UPDATE SI</h3><p>Kendala atau tahap yang tampil di sheet unit · kontrak OPEN</p></div></div>
    <div class="hbars">${kuArr.map(v => `<div class="hb" data-dku="${esc(v)}" title="Lihat kontrak dengan nilai ini" role="button" tabindex="0"><span class="lbl" style="font-size:12px;font-weight:500">${esc(v)}</span><div class="track"><div class="fill" style="width:${ku[v] / maxK * 100}%;background:${warnaKu(v)}"></div></div><span class="n">${ku[v]}</span></div>`).join('') || '<div class="muted">Belum ada kontrak OPEN.</div>'}</div></div>
   ${syncKartu()}
  </div>`;
}
/** v5.0.4: angka kartu Beranda naik dari 0 saat halaman dibuka (bukan saat data diperbarui diam-diam). Format asli dipertahankan (mis. "Rp 40,8 M"). */
function hitungNaik() {
  if (REDUCED) return;
  document.querySelectorAll('#content .kpi .v').forEach(el => {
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
function bindDash() {
  const $$c = s => document.querySelectorAll('#content ' + s);
  const pic = () => (S.dMine ? S.me.alias || '' : '');
  $$c('[data-dmine]').forEach(b => b.onclick = () => { S.dMine = b.dataset.dmine === 'true'; segarkanTampilan(); });
  $$c('[data-dq]').forEach(b => b.onclick = () => goKontrak({ quick: b.dataset.dq, pic: pic(), st: b.dataset.dq === 'verif' ? '' : 'OPEN' }));
  $$c('[data-dku]').forEach(b => { const fn = () => goKontrak({ ku: b.dataset.dku, pic: pic() }); b.onclick = fn; b.onkeydown = e => { if (e.key === 'Enter') fn(); }; });
  $$c('[data-dpic]').forEach(tr => tr.onclick = () => goKontrak({ pic: tr.dataset.dpic }));
  $$c('.pnode').forEach(g => { const fn = () => { const t = T(g.dataset.tahap); goKontrak(t && t.Penutup ? { st: 'CLOSE', pic: pic() } : { tahap: g.dataset.tahap, pic: pic() }); }; g.onclick = fn; });
  $$c('.ql li').forEach(li => li.onkeydown = e => { if (e.key === 'Enter') li.click(); });
  const vb = document.getElementById('vbars');
  if (vb) {
    const pilih = b => { if (b) vb.querySelectorAll('.vbar').forEach(x => x.classList.toggle('on', x === b)); };
    vb.onpointerover = e => pilih(e.target.closest('.vbar')); vb.onfocusin = e => pilih(e.target.closest('.vbar'));
    vb.onpointerleave = () => pilih(vb.querySelector('[data-def="1"]'));
  }
  if (!REDUCED) requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('#donut circle[data-o]').forEach(c => { c.style.strokeDashoffset = c.dataset.o; })));
  const sg = document.getElementById('d7seg'); if (sg) sg.onclick = () => { const el = document.getElementById('timTbl'); S.dash7 = null; if (el) { el.outerHTML = timTabel(); } muatDash7(true); };
}

/* ---------------- Perlu Perhatian (§5.6) ---------------- */
function perhatianItems(milikSaya) {
  const it = [], mine = b => !milikSaya || b.k.PIC === S.me.alias;
  kontrakAktif().filter(mine).forEach(b => {
    const k = b.k, open = k.StatusKontrak === 'OPEN';
    bastLewat(b).forEach(x => it.push({ g: 'aging', b, txt: `${esc(x.BASTID)} di <b>${esc(labelTahap(x.KodeTahap))}</b> sudah <b>${hariTahap(x)} hari</b> (batas ${batasTahap(x.KodeTahap)})` }));
    KD.kendalaAktif(b).forEach(x => { const h = KD.hariSejak(x.Mulai, D.hariIni) || 0; if (h > kendBatas()) it.push({ g: 'kend', b, txt: `${esc(labelKendala(x.Jenis))} aktif <b>${h} hari</b>: ${esc(x.Keterangan)}` }); });
    if (!k.PIC && open) it.push({ g: 'pic', b, txt: 'Kontrak OPEN tanpa PIC', aksi: 'pic' });
    // F4b.1: kontrak CLOSE (data aktif) yang nama penerima AR-nya belum diisi
    if (!open) KD.hidup(b.bast).filter(x => KD.bastClose(x, D.ref) && !String(x.PenerimaAR || '').trim()).forEach(x => it.push({ g: 'ar', b, txt: `${esc(x.BASTID)} serah terima AR ${esc(KD.tglTampil(x.TglSertimAR)) || '(tanggal kosong)'} · nama penerima belum diisi`, aksi: 'ar', bid: x.BASTID }));
    const m = KD.fieldKurang(b, D.cfg); if (m.length && open) it.push({ g: 'lengkap', b, txt: 'Belum diisi: ' + m.map(f => ({ Customer: 'Customer', EndCustomer: 'End customer', NilaiKontrak: 'Nilai kontrak', OrderInternal: 'SO/MI', TahunProject: 'Tahun' })[f] || f).join(', '), aksi: 'lengkapi' });
  });
  return it;
}
// v5.2.1: angka di menu = angka di halaman (grup yang tampil + masalah sinkron + data sheet berubah)
const perhatianTampil = milikSaya => perhatianItems(milikSaya).filter(x => x.g !== 'pic' || can('pic.atur'));
function jumlahPerhatian() { if (!D.siap || !S.me) return 0; siapkanLingkup(); return perhatianTampil(S.pMine).length + (S.pMine ? 0 : syncPerhatianItems().length) + berubahItems(S.pMine).length; }
function viewPerhatian() {
  if (!D.siap) return '<div class="loading"><div class="spinner"></div>Memuat data aktif…</div>';
  siapkanLingkup();
  const it = perhatianItems(S.pMine), G = [['aging', 'BAST melewati batas aging tahap', 'var(--stale)'], ['kend', `Kendala aktif lebih dari ${kendBatas()} hari`, 'var(--crit)'], ['pic', 'Kontrak tanpa PIC', 'var(--warn)'],
    ['verif', 'Data import belum diverifikasi', 'var(--info)'], ['lengkap', 'Data kontrak belum lengkap', 'var(--warn)'], ['ar', 'Nama penerima AR belum diisi', 'var(--info)']].filter(x => x[0] !== 'pic' || can('pic.atur'));
  const tombol = x => x.aksi === 'pic' && can('pic.atur') ? `<select class="inp" data-ppic="${esc(x.b.k.KontrakID)}" aria-label="Atur PIC" style="padding:4px 8px;font-size:12.5px;width:auto">${opsi(picList(), '', 'Atur PIC…')}</select>`
    : x.aksi === 'verif' && can('kontrak.update') ? `<button class="btn sm ton" data-pverif="${esc(x.b.k.KontrakID)}">${ic('check', 's')}Periksa</button>`
    : x.aksi === 'lengkapi' && can('kontrak.update') ? `<button class="btn sm" data-plengkap="${esc(x.b.k.KontrakID)}">${ic('edit', 's')}Lengkapi</button>`
    : x.aksi === 'ar' && can('kontrak.update') ? `<button class="btn sm" data-par="${esc(x.b.k.KontrakID)}|${esc(x.bid)}">${ic('edit', 's')}Isi nama</button>` : '';
  const MAKS = 50;
  return `<div class="row"><div class="seg" role="group" aria-label="Lingkup">${[[false, 'Semua'], [true, 'Milik saya']].map(([v, l]) => `<button data-pmine="${v}" class="${S.pMine === v ? 'on' : ''}">${l}</button>`).join('')}</div>
    <span class="muted" style="font-size:12.5px">${jumlahPerhatian().toLocaleString('id-ID')} hal perlu ditindaklanjuti${S.pMine ? ' untuk PIC ' + esc(S.me.alias || '(Anda bukan PIC)') : ''}</span></div>
  <div class="note info">${ic('warn', 's')}<span class="tx">Aging tidak pernah berhenti: hari terus bertambah selama BAST belum pindah tahap. Batas (per tahap, dan ${kendBatas()} hari untuk kendala) hanya menentukan kapan kontrak muncul di halaman ini.</span></div>
  <div class="grid g2">${G.map(([g, l, c]) => { const xs = it.filter(x => x.g === g); return `<div class="card"><h2><span style="width:10px;height:10px;border-radius:50%;background:${c};box-shadow:0 0 10px ${c};flex:none"></span>${l}<span class="sp"></span><span class="pill p-dim tnum">${xs.length}</span></h2>
   <div style="display:flex;flex-direction:column;gap:8px">${xs.slice(0, MAKS).map(x => `<div class="attn" data-pk="${esc(x.b.k.KontrakID)}" tabindex="0" role="button"><span class="bar" style="background:${c}"></span><div style="min-width:0;flex:1"><span class="mono" style="font-size:11.5px;overflow-wrap:anywhere">${esc(x.b.k.NoKontrak)}</span>${copyNo(x.b.k.NoKontrak)}<div style="font-weight:600">${esc(custName(x.b.k))} <span class="muted" style="font-weight:400">· PIC ${esc(x.b.k.PIC || '—')}</span></div><div class="muted" style="font-size:12.5px">${x.txt}</div></div>${tombol(x)}</div>`).join('') || '<div class="muted" style="font-size:13px">Tidak ada.</div>'}
   ${xs.length > MAKS ? `<button class="btn sm ghost" data-pall="${g}">Lihat semua ${xs.length} di daftar kontrak</button>` : ''}</div></div>`; }).join('')}
   ${sheetPerhatian()}
   ${syncPerhatian()}</div>`;
}
function bindPerhatian() {
  const $$c = s => document.querySelectorAll('#content ' + s), ids = () => [...new Set([...$$c('[data-pk]')].map(e => e.dataset.pk))];
  $$c('[data-pmine]').forEach(b => b.onclick = () => { S.pMine = b.dataset.pmine === 'true'; segarkanTampilan(); perbaruiBadge(); });
  $$c('[data-pk]').forEach(el => { const fn = e => { if (e && e.target.closest('select,button')) return; openDrawer(el.dataset.pk, ids()); }; el.onclick = fn; el.onkeydown = e => { if (e.key === 'Enter') fn(e); }; });
  $$c('[data-ppic]').forEach(s => { s.onclick = e => e.stopPropagation(); s.onchange = () => { if (!s.value) return; jalankanOp('kontrak.pic', s.dataset.ppic, { PIC: s.value }); toast(`${s.dataset.ppic} → PIC ${s.value}.`); segarkanTampilan(); perbaruiBadge(); }; });
  $$c('[data-pverif]').forEach(b => b.onclick = e => { e.stopPropagation(); openDrawer(b.dataset.pverif, ids()); S.dtab = 'data'; renderDrawer(false); toast('Periksa datanya, lengkapi bila perlu, lalu klik "Tandai terverifikasi".'); });
  $$c('[data-plengkap]').forEach(b => b.onclick = e => { e.stopPropagation(); const k = kontrak(b.dataset.plengkap); if (k) openKontrakForm(k, true); });
  $$c('[data-par]').forEach(b => b.onclick = e => { e.stopPropagation(); const [kid, bid] = b.dataset.par.split('|'), k = kontrak(kid); if (k) { openDrawer(kid, ids()); bastModal(k, bid, true); } });
  $$c('[data-gs]').forEach(el => el.onclick = () => go(can('sinkron.jalankan') ? 'gsheet' : 'beranda'));
  bindSheetPerhatian(); muatSheetRingkas();
  $$c('[data-pall]').forEach(b => b.onclick = () => goKontrak({ quick: { aging: 'lewat', kend: 'kend', pic: 'nopic', verif: 'verif', lengkap: 'kurang' }[b.dataset.pall], st: b.dataset.pall === 'verif' ? '' : 'OPEN', pic: S.pMine ? S.me.alias || '' : '' }));
}
function perbaruiBadge() {
  const c = document.querySelector('[data-cnt="perhatian"]'); if (c) { const n = jumlahPerhatian(); c.hidden = !n; c.textContent = n > 999 ? '999+' : n; }
  const a = document.querySelector('[data-cnt="antrian"]'); if (a) { const n = D.antrianBaru || 0; a.hidden = !n; a.textContent = n > 999 ? '999+' : n; }
}

/* ---------------- Ctrl+K: kontrak aktif, kontrak lama (arsip), perintah ---------------- */
let palT = null;
function openPalette() {
  if (!S.me || S.page === 'login' || S.page === 'ganti' || document.querySelector('.pal')) return;
  const d = document.createElement('div'); d.className = 'scrim pal'; let idx = 0, items = [], lama = { q: '', hasil: [], memuat: false };
  d.innerHTML = `<div class="modal" role="dialog" aria-label="Cari"><div class="ps">${ic('search')}<input id="palq" placeholder="Nomor kontrak, nomor lama, SO/MI, pelanggan, atau perintah…" autocomplete="off" aria-label="Cari"><kbd>Esc</kbd></div><div class="pr" id="palr"></div><div class="pf"><span><kbd>↑</kbd><kbd>↓</kbd> pilih</span><span><kbd>Enter</kbd> buka</span><span>kontrak diarsipkan, kontrak lama &amp; nomor diabaikan di Antrian ikut dicari</span></div></div>`;
  document.getElementById('overlay-root').appendChild(d);
  const q = d.querySelector('#palq'), r = d.querySelector('#palr');
  const close = () => { clearTimeout(palT); d.classList.add('closing'); setTimeout(() => d.remove(), 200); }; d._close = close;
  const CMD = [['tambah', 'Tambah kontrak', 'add', () => { go('kontrak'); openKontrakForm(null); }, 'kontrak.daftar'], ['upload', 'Upload Excel (template SKM)', 'up2', null, 'kontrak.import'],
    ['import', 'Import data lama (sheet FF)', 'dl', null, 'kontrak.import'], ['beranda', 'Dashboard', 'dash'], ['kontrak', 'Kontrak', 'doc', null, 'kontrak.lihat'], ['perhatian', 'Perlu Perhatian', 'warn', null, 'kontrak.lihat'],
    ['gsheet', 'Google Sheet (sinkron)', 'sync', null, 'sinkron.jalankan'], ['pengaturan', 'Tahap & aturan', 'gear', null, 'pengaturan.kelola'], ['users', 'Users', 'users', null, 'user.kelola'], ['sistem', 'Sistem', 'db', null, 'user.kelola'],
    ['laporan', 'Laporan pengurusan kontrak', 'chart', null, 'export'], ['__export', 'Export kontrak ke Excel', 'dl', () => { if (S.page !== 'kontrak') go('kontrak'); bukaExportModal(); }, 'export'],
    ['__backup', 'Backup database sekarang', 'db', () => backupSekarang(null), 'user.kelola']].filter(c => !c[4] || can(c[4]));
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
    r.innerHTML = items.map((it, i) => it.type === 'k' ? `<div class="pi ${i === idx ? 'on' : ''}" data-i="${i}">${avatarPic(it.b.k.PIC, 1)}<div style="min-width:0;flex:1"><div style="font-weight:700">${esc(custName(it.b.k))}${it.diarsip ? ` <span class="pill p-warn" style="font-size:10.5px" title="${esc(it.b.k.AlasanArsip || '')}">diarsipkan</span>` : ''}</div><div class="mono" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.b.k.NoKontrak)}${s && aliasCocok(it.b, s) ? ' · nomor lama ' + esc(aliasCocok(it.b, s).NoAsli) : ''}</div></div>${tahapPill(it.b.k.TahapKontrak)}</div>`
      : it.type === 'antr' ? `<div class="pi ${i === idx ? 'on' : ''}" data-i="${i}">${ic('inbox')}<div style="min-width:0;flex:1"><div style="font-weight:700">${esc(it.a.Cust || it.a.NoKontrak)} <span class="pill p-dim" style="font-size:10.5px">Antrian · ${it.a.Status === 'BUKAN_FF' ? 'bukan FF' : 'diabaikan'}</span></div><div class="mono" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.a.NoKontrak)} · ${esc(it.a.NamaTarget)}</div></div><span class="muted" style="font-size:11.5px">kembalikan…</span></div>`
      : it.type === 'lama' ? `<div class="pi ${i === idx ? 'on' : ''}" data-i="${i}">${avatarPic(it.h.PIC, 1)}<div style="min-width:0;flex:1"><div style="font-weight:700">${esc(it.h.EndCustomer || it.h.NamaPelanggan || '')} <span class="pill p-dim" style="font-size:10.5px">arsip ${esc(String(it.h.Lokasi).replace('ARSIP_', ''))}</span></div><div class="mono" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.h.NoKontrak)}${it.h.aliasCocok ? ' · nomor lama ' + esc(it.h.aliasCocok.NoAsli) : ''}</div></div><span class="pill p-dim">${esc(it.h.StatusKontrak || 'CLOSE')}</span></div>`
      : `<div class="pi ${i === idx ? 'on' : ''}" data-i="${i}">${ic(it.ic)}<div style="flex:1;font-weight:600">${esc(it.t)}</div><span class="muted" style="font-size:11.5px">${it.fn || ['upload', 'import'].indexOf(it.id) >= 0 ? 'perintah' : 'halaman'}</span></div>`).join('')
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
  if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key).toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
});
