/* ================= F2 · data aktif di browser, antrean simpan, tarik perubahan (§4.4) ================= */
const D = { siap: false, memuat: null, seq: 0, base: {}, view: {}, antre: [], kirim: false, refRaw: null, ref: null, cfg: {}, users: [], hariIni: '',
            awal: null, tersimpan: 0, terakhirTarik: 0, gagalKirim: 0, flash: {}, tempN: 0, dibuka: {}, petaTemp: {} };

const pad2 = n => (n < 10 ? '0' : '') + n;
function sekarangStr() { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); }
function hariIniStr() { return sekarangStr().slice(0, 10); }
/** v5.5.0 · satu skala aging (Mockup UI4 1A): hijau aman · kuning mulai AGING_MENDEKATI_PERSEN % batas · merah lewat batas. */
function agingPersen() { const n = Number(D.cfg.AGING_MENDEKATI_PERSEN); return n >= 50 && n <= 95 ? n : 75; }
const mulaiDekat = batas => Math.ceil((batas || 14) * agingPersen() / 100);
function kelasAging(h, batas) { if (h === null || h === undefined) return ''; batas = Number(batas) || 14; return h > batas ? 'cold' : h >= mulaiDekat(batas) ? 'stale' : 'fresh'; }
const LABEL_AGING = { fresh: 'Aman', stale: 'Mendekati batas', cold: 'Lewat batas' };
const TIP_AGING = 'Hijau aman · kuning mendekati batas · merah lewat batas tahap (Tahap &amp; aturan).';
function agingBatas() { const a = String(D.cfg.AGING_BATAS || '7,14,30').split(',').map(Number); return a.length === 3 && a.every(isFinite) ? a : [7, 14, 30]; }

function terimaRef(refRaw, cfg, users, targets) {
  if (refRaw) { D.refRaw = refRaw; D.ref = KD.siapkanRef(refRaw); }
  if (cfg) D.cfg = cfg;
  if (users) D.users = users;
  if (targets) D.targets = targets;
  if (arguments[4] !== undefined) D.antrianBaru = arguments[4];
}
function dariKompak(t) { return (t.r || []).map(r => { const o = {}; t.c.forEach((c, i) => { o[c] = r[i]; }); return o; }); }
function bundleDariSnapshot(tabs) {
  const m = {};
  dariKompak(tabs.Kontrak).forEach(k => { m[k.KontrakID] = { k, bast: [], order: [], kend: [], alias: [] }; });
  [['BAST', 'bast'], ['OrderInternal', 'order'], ['Kendala', 'kend'], ['KontrakAlias', 'alias']].forEach(([tab, key]) => {
    if (tabs[tab]) dariKompak(tabs[tab]).forEach(r => { if (m[r.KontrakID]) m[r.KontrakID][key].push(r); });
  });
  return m;
}
function ctxKlien(a) {
  return { user: S.me.username, nama: S.me.nama, alias: S.me.alias || '', role: S.me.role || '', now: (a && a.now) || sekarangStr(), ref: D.ref, cfg: D.cfg, izin: S.me.izin || [],
           idKontrak: () => (a && a.kid) || ('K-BARU-' + (++D.tempN)) };
}
function hitungView(kid) {
  let b = D.base[kid] ? D.base[kid] : null, ada = false;
  D.antre.forEach(a => {
    if (a.kid !== kid) return;
    try { b = KD.jalankan(a.op, b, a.data, ctxKlien(a)).bundle; a.err = null; ada = true; } catch (e) { a.err = e; }
  });
  if (b) D.view[kid] = ada ? b : D.base[kid]; else delete D.view[kid];
}
function hitungSemuaView() { D.ganti = null; D.view = {}; Object.keys(D.base).forEach(k => { D.view[k] = D.base[k]; }); new Set(D.antre.map(a => a.kid)).forEach(hitungView); }
const semuaKontrak = () => Object.values(D.view);
const idAsli = kid => D.petaTemp[kid] || kid;
const kontrak = kid => D.view[kid] || D.view[D.petaTemp[kid]] || null;

/** Terapkan entri feed perubahan ke data dasar. Mengembalikan {orangLain[], muatUlang, muatRef}. */
function terapkanFeed(entri) {
  const out = { orangLain: [], muatUlang: false, muatRef: false, hilang: [] };
  (entri || []).forEach(e => {
    if (e.muatUlang) out.muatUlang = true;
    if (e.muatRef) out.muatRef = true;
    // v4.9.1: kontrak jadi tanpa PIC → tidak lagi terlihat user tanpa Atur PIC
    (e.hapus || []).forEach(kid => { if (D.base[kid]) { delete D.base[kid]; out.hilang.push(kid); } if (S.sel) S.sel.delete(kid); });
    (e.bundle ? [e.bundle] : (e.bundles || [])).forEach(b => {
      const kid = b.k.KontrakID, lama = D.base[kid];
      if (lama && Number(lama.k.Version) > Number(b.k.Version)) return;
      D.base[kid] = b;
      if (b.k.UpdatedBy && S.me && b.k.UpdatedBy !== S.me.username && (!lama || lama.k.Version !== b.k.Version)) { out.orangLain.push(b); D.flash[kid] = Date.now(); }
    });
    terimaBaku(e.baku);   // v5.19.0
    terimaKontrak(e.kontrak);   // v5.10.0: kontrak pengikut yang ikut induknya (baris Kontrak saja)
  });
  return out;
}
/** v5.10.0: baris Kontrak pengikut (tahap/status/UPDATE SI disalin dari induk) → ganti k di bundle yang sudah ada. */
function terimaKontrak(list) {
  (list || []).forEach(k => { const lama = D.base[k.KontrakID]; if (!lama || Number(lama.k.Version) > Number(k.Version)) return; D.base[k.KontrakID] = Object.assign({}, lama, { k }); });
}
/** v5.19.0: keputusan nama customer: [[KontrakID, CustID, EndCustID, CustMirip]] → hanya tiga kolom itu yang diganti. */
function terimaBaku(list) {
  (list || []).forEach(([kid, CustID, EndCustID, CustMirip]) => { const b = D.base[kid]; if (b) D.base[kid] = Object.assign({}, b, { k: Object.assign({}, b.k, { CustID, EndCustID, CustMirip }) }); });
}
/** v5.10.0: hasil aksi kelompok/preceding (bundles + kontrak) → data dasar. */
function terimaHasilGrup(r) { (r.bundles || []).forEach(b => { D.base[b.k.KontrakID] = b; }); terimaKontrak(r.kontrak); hitungSemuaView(); }
/** Pasang hasil data.muat (atau data yang ikut di boot). */
function pasangData(r) {
  terimaRef(r.ref, r.cfg, r.users, r.targets, r.antrianBaru);
  D.base = bundleDariSnapshot(r.snap.tabs); D.seq = r.snap.seq; D.hariIni = r.hariIni || hariIniStr();
  if (r.feed && !r.feed.muatUlang) { terapkanFeed(r.feed.entri); D.seq = r.feed.seq; }
  hitungSemuaView(); D.siap = true; D.terakhirTarik = Date.now();
  return !!(r.feed && r.feed.muatUlang);
}
/** Muat data aktif. tampil=true memunculkan layar progres (saat aplikasi dibuka). pre = data yang sudah ikut di boot. */
function muatData(tampil, pre) {
  if (D.memuat) return D.memuat;
  if (pre) { const ulang = pasangData(pre); jadwalTarik(); susulSheet(); syncChip(); return ulang ? muatUlangDiam() : Promise.resolve(); }
  const ov = tampil ? layarLogo('Memuat data kontrak') : null;   // v5.0.0: layar logo "isi" setelah masuk
  if (ov) ov.langkah(0);
  const awal = D.awal; D.awal = null;   // v5.14.0: sudah diminta sejak password diterima
  D.memuat = (awal || call('data.muat')).then(r => {
    if (ov) ov.langkah(1, 'Kontrak aktif · ' + r.snap.tabs.Kontrak.r.length.toLocaleString('id-ID') + ' kontrak');
    const ulang = pasangData(r);
    if (ov) { ov.langkah(3); ov.selesai(); }
    jadwalTarik(); susulSheet(); syncChip();
    if (ulang) return muatUlangDiam();
  }).catch(e => { if (ov) ov.selesai(); throw e; }).finally(() => { D.memuat = null; });
  return D.memuat;
}

/** v5.13.1: isi sheet unit menyusul di latar, supaya angka Perlu Perhatian di menu lengkap sejak awal (dulu baru bertambah setelah halamannya dibuka). */
let susulT = null;
function susulSheet() { clearTimeout(susulT); susulT = setTimeout(() => { if (S.me && !S.me.wajibGanti && D.siap && !S.sr && can('kontrak.lihat')) muatSheetRingkas(); }, 4000); }

/* ---------- tarik perubahan dari anggota tim lain ---------- */
let tarikT = null;
function jadwalTarik() {
  clearTimeout(tarikT);
  const det = Math.max(15, Number(D.cfg.SINKRON_KLIEN_DETIK) || 30);
  tarikT = setTimeout(() => { if (!S.me) return; if (document.hidden) { jadwalTarik(); return; } tarik().finally(jadwalTarik); }, det * 1000);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && D.siap && S.me && Date.now() - D.terakhirTarik > 20000) tarik().finally(jadwalTarik); });
async function tarik(diam) {
  if (!D.siap || !S.me) return;
  let r;
  try { r = await call('data.perubahan', { sejak: D.seq }); } catch (e) { return; }
  D.terakhirTarik = Date.now();
  if (r.hariIni) D.hariIni = r.hariIni;
  if (r.notifSeq !== undefined && r.notifSeq !== S.notifSeq) { S.notifSeq = r.notifSeq; muatNotif(); }
  if (r.muatUlang) { await muatUlangDiam(); return; }
  const hasil = terapkanFeed(r.entri), diubahOrangLain = hasil.orangLain, perluRef = hasil.muatRef, perluMuat = hasil.muatUlang;
  const hilangBuka = S.drawer && hasil.hilang.indexOf(S.drawer) >= 0 ? S.drawer : '';
  if (hilangBuka) { closeDrawer(); toast('Kontrak ' + hilangBuka + ' tidak lagi ber-PIC, jadi tidak ditampilkan lagi.', true); }
  D.seq = r.seq;
  if (perluMuat) { await muatUlangDiam(); return; }
  if (perluRef) { try { const x = await call('data.ref'); terimaRef(x.ref, x.cfg, x.users, x.targets, x.antrianBaru); if (S.page === 'beranda' || S.page === 'perhatian') segarkanTampilan(); } catch (e) { /* coba lagi nanti */ } }
  if ((r.entri || []).length) {
    hitungSemuaView();
    segarkanTampilan();
    if (!diam && diubahOrangLain.length) {
      const b = diubahOrangLain[0], nama = namaUser(b.k.UpdatedBy);
      toast(diubahOrangLain.length === 1 ? `${nama} mengubah ${b.k.KontrakID}. Tampilan diperbarui otomatis.` : `${diubahOrangLain.length} kontrak diubah anggota tim lain. Tampilan diperbarui otomatis.`);
    }
  }
  syncChip();
}
async function muatUlangDiam() {
  try {
    const r = await call('data.muat');
    pasangData(r);
    segarkanTampilan();
  } catch (e) { /* coba lagi pada tarikan berikutnya */ }
}
function namaUser(u) { const x = D.users.find(z => z.username === u); return x ? (x.alias || x.nama || u) : u; }

/* ---------- antrean simpan (optimis) ---------- */
/** v4.9.0 (F5.1): tandai operasi dari detail kontrak → bila diubah MASTER lain, PIC pindah ke dia (aturan KD.picAmbil). */
function dariDetail(d) { return Object.assign(d || {}, { ambil: true }); }
/** Jalankan operasi: tampilan langsung berubah, server menyusul di latar. Mengembalikan false bila ditolak aturan. */
function jalankanOp(op, kid, data, opt) {
  opt = opt || {};
  const a = { id: Math.random().toString(36).slice(2), op, kid, data: KD.salin(data || {}), now: sekarangStr() };
  if (op === 'kontrak.buat') { a.kid = 'K-BARU-' + (++D.tempN); a.data.KontrakID = a.kid; a.tempKid = a.kid; }
  let h;
  try { h = KD.jalankan(op, op === 'kontrak.buat' ? null : kontrak(a.kid), a.data, ctxKlien(a)); }
  catch (e) { if (opt.lempar) throw e; modalGagal({ kode: e.kode, pesan: e.message }); return false; }
  // v4.9.0: PIC pindah ke pengubah → ditambahkan ke pesan berikutnya (atau tampil sendiri)
  if (h && h.picBaru) { D.picPesan = 'PIC kontrak ini sekarang Anda'; setTimeout(() => { if (D.picPesan) toast(D.picPesan + '.'); }, 0); }
  const dulu = (kontrak(a.kid) || { k: {} }).k.StatusKontrak;
  D.antre.push(a);
  hitungView(a.kid);
  (opt.tanda || []).forEach(f => { GD.simpan[a.kid + '|' + f] = { op: a.id }; });   // v5.14.0 (4G)
  const kini = kontrak(a.kid);
  if (dulu === 'OPEN' && kini && kini.k.StatusKontrak === 'CLOSE' && !KD.bool(kini.k.Arsip)) rayakanClose(kini, a.data.id);   // v5.14.0 (4B)
  syncChip(); segarkanTampilan();
  prosesAntre();
  return a.kid;
}
function gantiTemp(temp, real) {
  D.petaTemp[temp] = real;
  D.antre.forEach(a => { if (a.kid === temp) { a.kid = real; a.data = JSON.parse(JSON.stringify(a.data).split(temp).join(real)); } });
  delete D.view[temp];
  if (S.drawer === temp) S.drawer = real;
  if (S.sel && S.sel.has(temp)) { S.sel.delete(temp); S.sel.add(real); }
}
async function prosesAntre() {
  if (D.kirim || !D.antre.length || !S.me) return;
  D.kirim = true; syncChip();
  const a = D.antre[0], b0 = D.base[a.kid];
  try {
    const kirimData = KD.salin(a.data); delete kirimData.KontrakID;
    const r = await call('kontrak.op', { op: a.op, kid: a.op === 'kontrak.buat' ? '' : a.kid, versi: b0 ? b0.k.Version : '', tempKid: a.tempKid || '',
      bundle: b0 ? { bast: b0.bast, order: b0.order, kend: b0.kend, alias: b0.alias } : null, data: kirimData });
    D.antre.shift(); D.gagalKirim = 0; tandaTersimpan(a.id, true);
    const real = r.bundle.k.KontrakID;
    if (a.op === 'kontrak.buat') { gantiTemp(a.kid, real); }
    D.base[real] = r.bundle;
    if ((r.ikut || []).length) { terimaKontrak(r.ikut); r.ikut.forEach(k => hitungView(k.KontrakID)); }
    hitungView(real);
    D.tersimpan = Date.now();
    // v4.6.1: Riwayat kontrak dimuat ulang setelah perubahan tersimpan (sebelumnya bisa tampil versi lama sampai 60 dtk)
    if (S.riw) { delete S.riw[real]; if (S.drawer === real && S.dtab === 'riwayat' && typeof muatRiwayat === 'function') muatRiwayat(real, 'AKTIF'); }
  } catch (e) {
    if ((e.kode === 'JARINGAN' || e.kode === 'SIBUK') && D.gagalKirim < 6) {
      D.gagalKirim++; D.kirim = false; syncChip();
      setTimeout(prosesAntre, Math.min(30000, 2000 * Math.pow(2, D.gagalKirim)));
      return;
    }
    D.antre.shift(); D.gagalKirim = 0; tandaTersimpan(a.id, false);
    hitungView(a.kid);
    if (e.kode !== 'SESI_HABIS') {
      modal('Perubahan tidak tersimpan', `<div class="note crit">${ic('warn', 's')}<span class="tx">${esc(e.pesan || String(e))}</span></div><div class="muted" style="font-size:12.5px">Tampilan dikembalikan ke data terakhir di server.</div>`, [{ l: 'Mengerti', pri: true }]);
      if (e.kode === 'KONFLIK' || e.kode === 'DI_ARSIP') tarik(true);
    }
  }
  D.kirim = false;
  syncChip(); segarkanTampilan();
  if (D.antre.length) prosesAntre();
}
window.addEventListener('beforeunload', e => { if (D.antre.length) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- tanda simpan/sinkron di bilah atas ---------- */
function syncChip() {
  const el = document.getElementById('syncChip'); if (!el) return;
  if (!D.siap) { el.hidden = true; return; }
  el.hidden = false;
  const n = D.antre.length, now = Date.now();
  if (n) { el.className = 'syncchip busy'; el.innerHTML = `<span class="bspin"></span>Menyimpan ${n} perubahan…`; return; }
  if (D.gagalKirim) { el.className = 'syncchip warn'; el.innerHTML = `${ic('warn', 's')}Mencoba lagi…`; return; }
  if (now - D.tersimpan < 8000) { el.className = 'syncchip ok'; el.innerHTML = `${ic('check', 's')}Tersimpan ${new Date(D.tersimpan).toTimeString().slice(0, 5)}`; return; }
  const d = Math.round((now - D.terakhirTarik) / 1000);
  el.className = 'syncchip'; el.innerHTML = `<span class="pulse"></span>Data terbaru · ${d < 10 ? 'baru saja' : d < 120 ? d + ' dtk lalu' : Math.round(d / 60) + ' mnt lalu'}`;
}
setInterval(syncChip, 5000);
function infoSync() {
  modal('Cara data tersimpan', `<div style="display:grid;gap:10px">
   <div class="note info">${ic('sync', 's')}<span class="tx"><b>Data kontrak aktif ada di browser</b> sejak aplikasi dibuka, jadi daftar, filter, cari, dan detail langsung tampil tanpa menunggu server.</span></div>
   <div class="note info">${ic('check', 's')}<span class="tx"><b>Setiap perubahan langsung tampil</b>, lalu disimpan ke server di latar (±3–4 dtk). Tanda di bilah atas: <i>Menyimpan…</i> → <i>Tersimpan</i>. Bila ditolak (mis. bentrok dengan perubahan orang lain), tampilan dikembalikan dan muncul pesan.</span></div>
   <div class="note info">${ic('person', 's')}<span class="tx"><b>Perubahan anggota tim lain</b> masuk otomatis tiap ±${Number(D.cfg.SINKRON_KLIEN_DETIK) || 30} detik.</span></div>
   <div class="muted" style="font-size:12px">Jangan tutup tab saat tanda <i>Menyimpan…</i> masih tampil; browser akan mengingatkan.</div></div>`,
   [{ l: 'Tarik sekarang', fn: () => { tarik(); } }, { l: 'Mengerti', pri: true }]);
}

/* ---------- layar progres ---------- */
function layarProgres(judul, langkah) {
  const ov = document.createElement('div'); ov.className = 'loadov';
  ov.innerHTML = `<div class="loadbox" role="status" aria-live="polite"><div class="uic big">${ic('sync')}</div><h3>${esc(judul)}</h3><ol class="lsteps">${langkah.map(l => `<li>${esc(l)}</li>`).join('')}</ol></div>`;
  document.body.appendChild(ov);
  const li = [...ov.querySelectorAll('li')];
  return {
    el: ov,
    langkah(i, teks) { li.forEach((x, j) => { x.className = j < i ? 'done' : j === i ? 'on' : ''; }); if (teks && li[i]) li[i].textContent = teks; },
    selesai() { li.forEach(x => { x.className = 'done'; }); ov.classList.add('out'); setTimeout(() => ov.remove(), REDUCED ? 0 : 450); }
  };
}

/** v5.0.0 · layar memuat setelah masuk: logo "isi" terisi air + bilah tipis. Tampil minimal ±1,4 dtk supaya tidak berkedip. */
function layarLogo(teks) {
  const ov = document.createElement('div'); ov.className = 'loadov lgo'; ov.setAttribute('role', 'status'); ov.setAttribute('aria-live', 'polite');
  ov.innerHTML = `<div class="lgv isi">${logo('var(--bg)', true)}</div><h2 class="halo" hidden></h2><p>${esc(teks)}</p><div class="lbar"><i></i></div>`;
  document.body.appendChild(ov);
  const t0 = Date.now(), bar = ov.querySelector('.lbar i'), p = ov.querySelector('p'), hh = ov.querySelector('.halo');
  const halo = n => { if (n) { hh.textContent = 'Halo, ' + n + '!'; hh.hidden = false; } };   // v5.7.2
  if (S.me) halo(S.me.nama);
  let n = 0, habis = false;
  const maju = v => { n = Math.max(n, v); bar.style.width = n + '%'; };
  requestAnimationFrame(() => maju(18));
  return {
    el: ov, halo,
    langkah(i, t) { maju([18, 55, 80, 95][i] || 60); if (t) p.textContent = t; },
    selesai() {
      if (habis) return; habis = true; maju(100);
      setTimeout(() => {
        const a = document.querySelector('.app');
        const buka = (x, y) => {   // halaman terbuka dari titik logo
          ov.classList.add('out'); setTimeout(() => ov.remove(), REDUCED ? 0 : 420);
          if (S.page === 'beranda' && typeof hitungNaik === 'function') hitungNaik();   // v5.0.4: angka naik saat halaman terbuka
          if (a && !REDUCED) { a.style.setProperty('--rx', x); a.style.setProperty('--ry', y); a.classList.remove('reveal'); void a.offsetWidth; a.classList.add('reveal'); setTimeout(() => a.classList.remove('reveal'), 950); }
        };
        // v5.0.1: logo terbang dari tengah ke kiri atas (logo menu kiri; di HP pojok kiri atas), lalu halaman dibuka
        const lg = ov.querySelector('.lgv'), tgt = document.querySelector('#side .brand svg.logo');
        const r1 = lg.getBoundingClientRect(), r2 = tgt && tgt.offsetParent ? tgt.getBoundingClientRect() : null;
        if (REDUCED || !r1.width) { buka('50%', '50%'); return; }
        const tx = r2 && r2.width ? r2.left + r2.width / 2 : 36, ty = r2 && r2.width ? r2.top + r2.height / 2 : 36, sk = (r2 && r2.width ? r2.width : 32) / r1.width;
        ov.classList.add('fly');
        if (r2) tgt.style.visibility = 'hidden';
        lg.style.transform = `translate(${(tx - (r1.left + r1.width / 2)).toFixed(1)}px,${(ty - (r1.top + r1.height / 2)).toFixed(1)}px) scale(${sk.toFixed(3)})`;
        setTimeout(() => {
          if (r2) tgt.style.visibility = ''; else lg.style.opacity = '0';
          buka(tx.toFixed(0) + 'px', ty.toFixed(0) + 'px');
        }, 720);
      }, Math.max(0, (REDUCED ? 0 : 1400) - (Date.now() - t0)) + (REDUCED ? 0 : 200));
    },
    batal() { habis = true; ov.remove(); }
  };
}

/* ---------- unduh file dari base64 ---------- */
function unduhBase64(nama, b64, mime) {
  const bin = atob(b64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([u], { type: mime || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a'); a.href = url; a.download = nama; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
}
