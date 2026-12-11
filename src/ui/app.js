/* ================= Status-Kontrak Manager · UI (F1 fondasi + F2 kontrak + F3 dashboard & import) ================= */
'use strict';

const S = {
  token: null, me: null, app: null, katalog: [], theme: 'system', page: 'beranda',
  users: null, roles: null, uf: '', uq: '', logF: { user: '', aksi: '', hasil: '', bulan: '', q: '' }, roleDraft: null,
  form: null, formOrig: null, formErr: '', permAnim: false, loginErr: null, gantiErr: '', pw1: '', pw2: '', pwLama: ''
};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* abaikan */ } }
};
S.token = store.get('skm-token');
// v5.0.0: tema terang/gelap & menu dikunci disimpan per akun di server (ui.pref); browser hanya menyimpan salinan untuk tampilan awal.
S.theme = store.get('skm-theme') === 'dark' ? 'dark' : 'light';
S.lock = store.get('skm-side-lock') === '1';
function applyTheme() { document.documentElement.setAttribute('data-theme', S.theme); }
applyTheme();
let prefT = null;
function simpanPref() {
  store.set('skm-theme', S.theme); store.set('skm-side-lock', S.lock ? '1' : '0');
  if (!S.me) return;
  clearTimeout(prefT); prefT = setTimeout(() => call('ui.pref', { tema: S.theme, kunci: S.lock }).catch(() => {}), 500);
}
/** Pilihan tampilan milik akun (dari boot/login). Akun yang belum pernah memilih: terang, menu tidak dikunci. */
function pakaiPref(p) {
  if (!p) return;
  S.theme = p.tema === 'dark' ? 'dark' : 'light'; S.lock = !!p.kunci;
  store.set('skm-theme', S.theme); store.set('skm-side-lock', S.lock ? '1' : '0'); applyTheme();
}

const can = p => !!(S.me && S.me.izin && S.me.izin.indexOf(p) >= 0);
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);

/* ---------------- panggilan server ---------------- */
function call(aksi, payload) {
  return new Promise((resolve, reject) => {
    if (!window.google || !google.script || !google.script.run) {
      reject({ kode: 'TANPA_SERVER', pesan: 'Halaman ini harus dibuka lewat URL web app.' }); return;
    }
    google.script.run
      .withSuccessHandler(r => {
        if (r && r.ok) { resolve(r.data); return; }
        r = r || { kode: 'ERROR', pesan: 'Tidak ada jawaban dari server.' };
        if (r.kode === 'SESI_HABIS' && S.me) sesiHabis(r.pesan);
        else if (r.kode === 'WAJIB_GANTI' && S.me) { S.me.wajibGanti = true; go('ganti'); }
        reject(r);
      })
      .withFailureHandler(e => reject({ kode: 'JARINGAN', pesan: 'Tidak bisa menghubungi server: ' + (e && e.message || e) }))
      .api(S.token, aksi, payload || {});
  });
}
/** Tombol sibuk: label diganti "Menyimpan…" + putaran kecil, supaya jelas permintaan sedang diproses. */
function busy(btn, on, teks) {
  if (!btn) return;
  if (on && !btn.classList.contains('busy')) { btn.dataset.lbl = btn.innerHTML; btn.innerHTML = `<span class="bspin" aria-hidden="true"></span>${teks || 'Menyimpan…'}`; }
  if (!on && btn.classList.contains('busy') && btn.dataset.lbl !== undefined) btn.innerHTML = btn.dataset.lbl;
  btn.classList.toggle('busy', on); btn.disabled = on;
}
function gagal(e) { if (e && e.kode !== 'SESI_HABIS' && e.kode !== 'WAJIB_GANTI') toast(e.pesan || String(e), true); }
function sesiHabis(pesan) {
  resetData();
  S.me = null; S.token = null; store.set('skm-token', null); closeSheet(true); closeMenu();
  document.getElementById('overlay-root').innerHTML = '';
  S.loginErr = { msg: esc(pesan || 'Sesi Anda berakhir. Silakan masuk lagi.'), kind: 'info' };
  go('login');
}

function keluar() {
  if (D.antre.length && !confirm(D.antre.length + ' perubahan belum tersimpan akan hilang. Tetap keluar?')) return;
  call('logout').catch(() => {}); resetData(); S.notif = null; S.notifSeq = -1; S.notifBuka = false; renderNotif(); S.su = {}; S.sr = null; S.me = null; S.token = null; store.set('skm-token', null); S.loginErr = null; go('login');
}
function resetData() {
  clearTimeout(tarikT); closeDrawer(true); closeKForm();
  Object.assign(D, { siap: false, memuat: null, seq: 0, base: {}, view: {}, antre: [], kirim: false, flash: {} });
  S.sel = new Set(); S.riw = {}; S.lama = null; S.arsQ = ''; S.arsHasil = null; S.dash7 = null; S.scopeUser = null;
}
/** Setelah masuk: muat data aktif sekali dengan layar progres (bila boleh melihat kontrak). */
function mulaiData() { if (S.me && !S.me.wajibGanti && can('kontrak.lihat') && !D.siap && !D.memuat) muatData(true).then(() => segarkanTampilan()).catch(e => { if (e.kode !== 'SESI_HABIS') toast(e.pesan || String(e), true); }); }

/* ---------------- boot & navigasi ---------------- */
async function boot() {
  // v5.0.0: layar logo hanya saat memuat data setelah masuk (token tersimpan); tanpa token langsung ke halaman login
  const ld = S.token ? layarLogo('Memuat data kontrak') : null;
  try {
    const b = await call('boot', { data: true });   // satu panggilan: status + profil (bila token masih sah) + katalog + data aktif
    S.app = b.app; S.katalog = b.katalog;
    if (!b.siap) { if (ld) ld.batal(); renderBelumSetup(); return; }
    S.me = b.user || null;
    if (!S.me && S.token) { S.token = null; store.set('skm-token', null); }
    if (S.me) pakaiPref(b.pref);
    if (ld) ld.langkah(2);
    if (b.data) muatData(false, b.data);
    if (b.notif) { S.notif = b.notif; S.notifSeq = b.notif.seq; }
    if (b.dash7) S.dash7 = b.dash7;
    go(S.me ? (S.me.wajibGanti ? 'ganti' : 'beranda') : 'login');
    if (ld) { if (S.me && !D.siap && !S.me.wajibGanti && can('kontrak.lihat')) ld.batal(); else if (S.me) ld.selesai(); else ld.batal(); }
    mulaiData();
  } catch (e) { if (ld) ld.batal(); renderFatal(e.pesan || String(e)); }
}
function go(page) { S.page = page; closeMenu(); closeDrawer(true); render(); window.scrollTo(0, 0); }
/** Profil terbaru dari jawaban server. Bila izin user.kelola hilang, pindah ke beranda. */
function pakaiMe(me) {
  if (!me) return;
  S.me = me;
  const P = PAGES[S.page];
  if (P && P.izin && !can(P.izin)) { go('beranda'); return; }
  // perbarui menu samping & nama di header saja; isi halaman tidak dimuat ulang
  const side = $('#side'), meBtn = $('#meBtn');
  if (!side || !meBtn) return;
  const t = document.createElement('div'); t.innerHTML = shell('', '');
  side.replaceWith(t.querySelector('#side')); meBtn.replaceWith(t.querySelector('#meBtn'));
  const bn = $('#bnav'); if (bn) bn.replaceWith(t.querySelector('#bnav'));
  bindShell(); sideState();
}

const PAGES = {
  beranda: { title: () => salam() + ', ' + S.me.nama, crumb: () => new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) },
  perhatian: { title: () => 'Perlu Perhatian', crumb: 'Hal yang perlu ditindaklanjuti · dihitung dari data aktif', izin: 'kontrak.lihat' },
  kontrak: { title: () => 'Kontrak', crumb: () => D.siap ? semuaKontrak().filter(b => !KD.bool(b.k.Arsip)).length.toLocaleString('id-ID') + ' kontrak aktif · kontrak lama di arsip ikut dicari' : 'Memuat data aktif…', izin: 'kontrak.lihat' },
  upload: { title: () => 'Upload Excel', crumb: 'Kontrak · tambah banyak kontrak sekaligus', izin: 'kontrak.import', nav: 'kontrak' },
  import: { title: () => 'Import data lama', crumb: 'Kontrak · sheet FF format lama → SKM', izin: 'kontrak.import', nav: 'kontrak' },
  pengaturan: { title: () => 'Pengaturan', crumb: 'Tahap, kendala, Nilai Push, referensi, config', izin: 'pengaturan.kelola' },
  users: { title: () => 'Users', crumb: 'Akun tim FF', izin: 'user.kelola' },
  role: { title: () => 'Role & izin', crumb: 'Hak akses berupa data, bisa diubah tanpa ubah kode', izin: 'user.kelola' },
  sistem: { title: () => 'Sistem', crumb: 'Database, skema, dan kesehatan aplikasi', izin: 'user.kelola' },
  laporan: { title: () => 'Laporan', crumb: 'Pengurusan kontrak per periode · dihitung dari semua kontrak, termasuk arsip tahunan', izin: 'export' },
  antrian: { title: () => 'Antrian', crumb: 'Kontrak baru dari sheet unit · daftarkan atau aliaskan', izin: 'kontrak.lihat' },
  gsheet: { title: () => 'Google Sheet', crumb: 'Sinkron ke sheet unit · Cek saja & Update', izin: 'sinkron.jalankan' },
  wizard: { title: () => S.wz && S.wz.edit ? 'Ubah target' : 'Tambah target', crumb: 'Google Sheet · wizard', izin: 'target.kelola', nav: 'gsheet' },
  log: { title: () => 'Log audit', crumb: 'Catatan teknis semua aksi (hanya ditambah). Riwayat per kontrak ada di tab Riwayat kontrak.', izin: 'log.semua', nav: 'sistem' }
};
const SOON = [];
function salam() { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 19 ? 'Selamat sore' : 'Selamat malam'; }

function render() {
  const root = document.getElementById('root');
  if (S.page === 'login' || !S.me) { root.innerHTML = viewLogin(); bindLogin(); return; }
  if (S.page === 'ganti' || S.me.wajibGanti) { S.page = 'ganti'; root.innerHTML = viewGanti(); bindGanti(); return; }
  const P = PAGES[S.page] || PAGES.beranda;
  if (S.page === 'beranda' || S.page === 'perhatian') siapkanLingkup();
  root.innerHTML = shell(P.title(), typeof P.crumb === 'function' ? P.crumb() : P.crumb);
  bindShell();
  loadPage(S.page);
}
async function loadPage(page) {
  const c = document.getElementById('content');
  const show = html => {
    if (S.page !== page || !c.isConnected) return;
    c.innerHTML = html; [...c.children].forEach((el, i) => el.style.setProperty('--i', i));
    if (!REDUCED) { c.classList.add('enter'); setTimeout(() => c.classList.remove('enter'), 1400); }
  };
  try {
    // halaman yang dibangun dari data di browser: cek izin di sini (aksi simpannya tetap dicek server)
    const P = PAGES[page] || {};
    if (P.izin && !can(P.izin) && ['kontrak', 'perhatian', 'upload', 'import', 'pengaturan', 'wizard', 'laporan'].indexOf(page) >= 0) { show(viewDenied('Halaman ini butuh izin ' + P.izin + '.').replace(' Kejadian ini tercatat di Log.', '')); return; }
    if (page === 'beranda') { show(viewDash()); bindDash(); hitungNaik(); return; }
    if (page === 'perhatian') { show(viewPerhatian()); bindPerhatian(); return; }
    if (page === 'antrian') { if (S.antr) { show(viewAntrian()); bindAntrian(); } else c.innerHTML = '<div class="loading"><div class="spinner"></div>Memuat Antrian…</div>'; await muatAntrian(); if (S.page === 'antrian') { show(viewAntrian()); bindAntrian(); } return; }
    if (page === 'wizard') { if (!S.wz) { go('gsheet'); return; } show(viewWizard()); bindWizard(); return; }
    if (page === 'gsheet') { if (S.gs) { show(viewGsheet()); bindGsheet(); } else c.innerHTML = '<div class="loading"><div class="spinner"></div>Memuat target…</div>'; await muatGs(); if (S.page === 'gsheet') { show(viewGsheet()); bindGsheet(); } return; }
    if (page === 'import') { if (S.imp.step === 4) resetImport(); show(viewImport()); bindImport(); return; }
    if (page === 'kontrak') { show(viewKontrak()); bindKontrak(); if (S.kf.q) cariArsip(); return; }
    if (page === 'upload') { show(viewUpload()); bindUpload(); return; }
    if (page === 'laporan') { show(viewLaporan()); bindLaporan(); return; }
    if (page === 'pengaturan') { show(viewPengaturan()); bindPengaturan(); return; }
    // halaman admin tampil langsung dari data terakhir, lalu diperbarui di latar (C26)
    const latar = async (key, aksi, payload, view, bind, sebelum) => {
      const ada = S[key];
      if (ada) { if (sebelum) sebelum(); show(view()); bind(); } else c.innerHTML = '<div class="loading"><div class="spinner"></div>Memuat…</div>';
      const r = await call(aksi, payload);
      if (S.page !== page) return;
      const beda = JSON.stringify(r) !== JSON.stringify(ada);
      S[key] = r;
      if (!ada) { if (sebelum) sebelum(); show(view()); bind(); return; }
      const sibuk = document.querySelector('#sheet-root .drawer, #overlay-root .scrim, .menu') || (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName));
      if (beda && !sibuk) { c.innerHTML = view(); [...c.children].forEach((el, i) => el.style.setProperty('--i', i)); bind(); }
    };
    if (page === 'users') await latar('users', 'users.list', {}, viewUsers, bindUsers);
    else if (page === 'role') await latar('roles', 'roles.list', {}, viewRole, bindRole, () => { S.roleDraft = null; });
    else if (page === 'sistem') await latar('sistem', 'sistem.info', {}, viewSistem, bindSistem);
    else if (page === 'log') { c.innerHTML = '<div class="loading"><div class="spinner"></div>Memuat…</div>'; S.log = await call('log.list', S.logF); show(viewLog()); bindLog(); }
  } catch (e) {
    if (e.kode === 'IZIN_DITOLAK') show(viewDenied(e.pesan));
    else if (e.kode !== 'SESI_HABIS' && e.kode !== 'WAJIB_GANTI') show(`<div class="note crit">${ic('warn', 's')}<span class="tx">${esc(e.pesan || String(e))}</span></div>`);
  }
}

/* ---------------- layar khusus ---------------- */
function renderBelumSetup() {
  document.getElementById('root').innerHTML = `<div class="boot"><div class="card" style="max-width:520px;text-align:left;display:flex;flex-direction:column;gap:12px">
    <div class="brand" style="padding:0">${logo('var(--card)')}<div><b>${esc(S.app ? S.app.nama : 'Status-Kontrak Manager')}</b><span>Belum siap dipakai</span></div></div>
    <div class="note warn">${ic('db', 's')}<span class="tx">Database belum dibuat. Buka editor Apps Script, pilih fungsi <span class="mono">setup</span>, lalu klik <b>Run</b>. Setelah selesai, muat ulang halaman ini.</span></div></div></div>`;
}
function renderFatal(msg) {
  document.getElementById('root').innerHTML = `<div class="boot"><div class="card" style="max-width:520px;text-align:left"><h2>Aplikasi tidak bisa dimuat</h2><div class="note crit">${ic('warn', 's')}<span class="tx">${esc(msg)}</span></div><button class="btn" onclick="location.reload()" style="margin-top:12px">Coba lagi</button></div></div>`;
}

/* ---------------- shell (v5: menu pil kiri, ikon ↔ panjang, bisa dikunci; HP: menu bawah) ---------------- */
const SUBJUDUL = 'Fulfillment-Service Integration';
const avatarOf = u => `<span class="av">${esc(String(u.nama || u.username || '?')[0].toUpperCase())}</span>`;
function menuList() {
  const L = [['beranda', 'Dashboard', 'dash']];
  if (can('kontrak.lihat')) L.push(['kontrak', 'Kontrak', 'doc'], ['perhatian', 'Perlu Perhatian', 'warn', 1], ['antrian', 'Antrian', 'inbox', 1]);
  if (can('export')) L.push(['laporan', 'Laporan', 'chart']);
  if (can('sinkron.jalankan')) L.push(['gsheet', 'Google Sheet', 'sync']);
  if (can('user.kelola') || can('pengaturan.kelola')) {
    L.push('Pengaturan');
    if (can('pengaturan.kelola')) L.push(['pengaturan', 'Tahap & aturan', 'gear']);
    if (can('user.kelola')) L.push(['users', 'Users', 'users'], ['role', 'Role & izin', 'shield'], ['sistem', 'Sistem', 'db']);
  }
  return L;
}
const temaIc = () => ic(S.theme === 'dark' ? 'moon' : 'sun');
const temaJudul = () => S.theme === 'dark' ? 'Mode gelap (klik untuk terang)' : 'Mode terang (klik untuk gelap)';
function shell(title, crumb) {
  const navOn = (PAGES[S.page] || {}).nav || S.page;
  const a = ([h, l, i, cnt]) => `<a href="#" data-go="${h}" title="${l}" class="${navOn === h ? 'on' : ''}">${ic(i)}<span class="lbl">${l}</span>${cnt ? `<span class="cnt" data-cnt="${h}" hidden></span>` : ''}</a>`;
  const bn = [['beranda', 'Dashboard', 'dash']].concat(can('kontrak.lihat') ? [['kontrak', 'Kontrak', 'doc'], ['perhatian', 'Perlu Perhatian', 'warn']] : [], can('export') ? [['laporan', 'Laporan', 'chart']] : []);
  return `<div class="app"><div class="shell">
   <aside class="side ${S.lock ? 'locked open' : railHov ? 'open' : ''}" id="side"><div class="rail" id="rail">
    <div class="brand">${logo('var(--card)')}<div><b>${esc(S.app.nama)}</b><small>${SUBJUDUL}</small></div></div>
    <nav class="nav">${menuList().map(m => typeof m === 'string' ? `<div class="sec"><span>${m}</span></div>` : a(m)).join('')}</nav>
    <div class="rfoot">
     <button class="nb lock ${S.lock ? 'on' : ''}" id="lockBtn" title="${S.lock ? 'Lepas kunci: menu jadi ikon' : 'Kunci menu terbuka'}">${ic(S.lock ? 'pinf' : 'pin')}<span class="lbl">${S.lock ? 'Lepas kunci menu' : 'Kunci menu terbuka'}</span></button>
     <button class="nb" id="outBtn" title="Keluar">${ic('out')}<span class="lbl">Keluar</span></button>
     <div class="ver">v${esc(S.app.versi)} · skema ${S.app.skema}</div>
    </div>
   </div></aside>
   <div class="main">
    <header class="top">
     <div class="ttl"><h1>${esc(title)}</h1><div class="crumb">${esc(crumb)}</div></div>
     <div class="tr">
      ${can('kontrak.lihat') ? `<button class="cmdk" id="palBtn" aria-label="Cari (Ctrl+K)"><span>Cari kontrak, perintah…</span><kbd>Ctrl K</kbd><i class="sgo">${ic('search')}</i></button>` : ''}
      <button class="syncchip" id="syncChip" hidden aria-live="polite" title="Cara data tersimpan"></button>
      <button class="iconbtn bellbtn" id="bellBtn" aria-label="Notifikasi" title="Notifikasi">${ic('bell')}<span class="bcnt" hidden></span></button>
      <button class="iconbtn" id="themeBtn" aria-label="Ganti tema" title="${temaJudul()}">${temaIc()}</button>
      <button class="me" id="meBtn">${avatarOf(S.me)}<span class="nm">${esc(roleLabel(S.me.role))} · ${esc(S.me.nama)}</span></button>
     </div>
    </header>
    <main class="content" id="content"></main>
   </div></div>
   <nav class="bnav" id="bnav" aria-label="Menu">${bn.map(([h, l, i]) => `<button data-bgo="${h}" aria-label="${l}" title="${l}" class="${navOn === h ? 'on' : ''}">${ic(i)}${h === 'perhatian' ? '<span class="dot" data-dot="perhatian" hidden></span>' : ''}</button>`).join('')}<button data-bgo="lain" aria-label="Menu lain" title="Menu lain" class="${bn.some(x => x[0] === navOn) ? '' : 'on'}">${ic('grid')}</button></nav>
  </div>`;
}
let railT = null, railHov = false;   // v5.0.2: status hover disimpan di luar elemen, jadi tetap terbuka saat pindah menu (shell digambar ulang)
function sideState() {
  const side = $('#side'); if (!side) return;
  side.classList.toggle('locked', S.lock); side.classList.toggle('open', S.lock || railHov);
}
document.addEventListener('pointermove', e => {   // kursor sudah di luar menu (mis. setelah halaman digambar ulang) → tutup
  if (!railHov || e.pointerType === 'touch') return; const r = $('#rail');
  if (!r || !r.contains(e.target)) { railHov = false; sideState(); }
});
function bindShell() {
  const rail = $('#rail');
  rail.onmouseenter = () => { clearTimeout(railT); if (railHov) return; railT = setTimeout(() => { railHov = true; sideState(); }, 110); };
  rail.onmouseleave = () => { clearTimeout(railT); railHov = false; sideState(); };
  rail.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { railHov = true; sideState(); } });
  rail.addEventListener('focusout', e => { if (rail.isConnected && !rail.contains(e.relatedTarget) && !rail.matches(':hover')) { railHov = false; sideState(); } });
  $('#lockBtn').onclick = () => {
    S.lock = !S.lock; simpanPref();
    const b = $('#lockBtn'); b.classList.toggle('on', S.lock); b.title = S.lock ? 'Lepas kunci: menu jadi ikon' : 'Kunci menu terbuka';
    b.innerHTML = `${ic(S.lock ? 'pinf' : 'pin')}<span class="lbl">${S.lock ? 'Lepas kunci menu' : 'Kunci menu terbuka'}</span>`;
    sideState(); toast(S.lock ? 'Menu dikunci terbuka: ikon + nama selalu tampil.' : 'Kunci dilepas: menu jadi ikon, membesar saat disentuh kursor.');
  };
  $('#outBtn').onclick = () => keluar();
  $('#themeBtn').onclick = e => gantiTema(e);
  $('#bellBtn').onclick = bukaTutupNotif; if (!S.notif) muatNotif(); else perbaruiBell();
  $('#syncChip').onclick = infoSync; syncChip();
  if ($('#palBtn')) $('#palBtn').onclick = e => { e.stopPropagation(); openPalette(); };
  perbaruiBadge();
  $$('[data-go]').forEach(a => a.onclick = e => { e.preventDefault(); go(a.dataset.go); });
  $$('[data-bgo]').forEach(b => b.onclick = () => b.dataset.bgo === 'lain' ? menuLain() : go(b.dataset.bgo));
  $('#meBtn').onclick = () => modal(esc(roleLabel(S.me.role)) + ' · ' + esc(S.me.nama),
    `<dl class="kv"><dt>Username</dt><dd class="mono">${esc(S.me.username)}</dd><dt>Alias PIC</dt><dd>${esc(S.me.alias) || '—'}</dd><dt>Sesi</dt><dd>berakhir setelah ${S.app.sesiJam} jam tanpa aktivitas</dd><dt>Tampilan</dt><dd>${S.theme === 'dark' ? 'Gelap' : 'Terang'} · menu ${S.lock ? 'dikunci' : 'ikon'} (tersimpan di akun ini)</dd></dl>`,
    [{ l: 'Ganti password', fn: () => { S.pw1 = S.pw2 = S.pwLama = ''; S.gantiErr = ''; go('ganti'); } },
     { l: 'Keluar', pri: true, fn: () => keluar() }]);
}
/** HP: semua menu + tema + keluar dalam lembar bawah. */
function menuLain() {
  const d = document.createElement('div'); d.className = 'msheet';
  const navOn = (PAGES[S.page] || {}).nav || S.page;
  d.innerHTML = `<div class="bk"></div><div class="bd" role="dialog" aria-label="Menu"><span class="grab"></span>
   <div class="brand" style="display:flex;gap:12px;align-items:center;padding:4px 8px 10px">${logo('var(--card)')}<div><b>${esc(S.app.nama)}</b><small>${SUBJUDUL} · v${esc(S.app.versi)}</small></div></div>
   ${menuList().map(m => typeof m === 'string' ? `<div class="sec" style="padding:0 17px"><span style="opacity:1">${m}</span></div>` : `<button class="nb ${navOn === m[0] ? 'on' : ''}" data-mgo="${m[0]}" style="${navOn === m[0] ? 'background:var(--btn);color:var(--btnink)' : ''}">${ic(m[2])}<span class="lbl" style="opacity:1">${m[1]}</span></button>`).join('')}
   <div class="rfoot"><button class="nb" data-mtema>${temaIc()}<span class="lbl" style="opacity:1">${S.theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}</span></button><button class="nb" data-mout>${ic('out')}<span class="lbl" style="opacity:1">Keluar</span></button></div></div>`;
  document.getElementById('overlay-root').appendChild(d);
  const tutup = () => d.remove();
  d.querySelector('.bk').onclick = tutup;
  d.querySelectorAll('[data-mgo]').forEach(b => b.onclick = () => { tutup(); go(b.dataset.mgo); });
  d.querySelector('[data-mtema]').onclick = e => { tutup(); gantiTema(e); };
  d.querySelector('[data-mout]').onclick = () => { tutup(); keluar(); };
}
function gantiTema(e) {
  const apply = () => {
    S.theme = S.theme === 'dark' ? 'light' : 'dark'; applyTheme(); simpanPref();
    ['#themeBtn', '#lgTheme'].forEach(id => { const b = $(id); if (b) { b.innerHTML = temaIc(); b.title = temaJudul(); } });
  };
  if (!document.startViewTransition || REDUCED) { apply(); return; }
  const x = e && e.clientX || innerWidth - 60, y = e && e.clientY || 60, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => document.documentElement.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
    { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
}
const cycleTheme = gantiTema;

/* ---------------- login (v5: empat kucing mengikuti kursor) & ganti password ---------------- */
const KUCING = [
  { fill: '#0F2A4A', d: 'M128 340V62l24 26h62l24-26v278z', eyes: [[163, 124], [197, 124]], ink: '#ffffff', mouth: [180, 146], sk: 13 },
  { fill: '#22C3B5', d: 'M216 340V168l15 18h40l15-18v172z', eyes: [[238, 216], [264, 216]], white: 1, ink: '#0F2A4A', mouth: [251, 238], sk: 8 },
  { fill: '#ff8a4c', d: 'M30 340a130 125 0 0 1 260 0z', ears: 'M78 252l10-56 42 32zM190 228l42-32 10 56z', eyes: [[136, 282], [184, 282]], ink: '#13243a', mouth: [160, 303], sk: 4 },
  { fill: '#f6cf22', d: 'M300 340V232a39 39 0 0 1 78 0v108z', ears: 'M304 222l6-44 26 20zM342 198l26-20 6 44z', eyes: [[356, 240]], ink: '#13243a', whisk: [368, 257], sk: 7 }];
const MULUT = { idle: (x, y) => `M${x - 5} ${y}h10`, sad: (x, y) => `M${x - 7} ${y + 3}q7-7 14 0`, happy: (x, y) => `M${x - 7} ${y - 2}q7 8 14 0`, shy: (x, y) => `M${x - 3} ${y}h6`, peek: (x, y) => `M${x - 4} ${y}a4 4 0 1 0 8 0a4 4 0 1 0-8 0` };
function kucingSvg() {
  return KUCING.map(c => {
    const eyes = c.eyes.map(([x, y]) => `<g class="op">${c.white ? `<circle cx="${x}" cy="${y}" r="9" fill="#fff"/><circle class="pp" cx="${x}" cy="${y}" r="4.5" fill="#13243a"/>` : `<circle cx="${x}" cy="${y}" r="5.2" fill="${c.ink}"/>`}</g><path class="ce" d="M${x - 6} ${y}h12" stroke="${c.ink}" stroke-width="3" stroke-linecap="round" fill="none" style="display:none"/><path class="hp" d="M${x - 6} ${y + 2}q6-9 12 0" stroke="${c.ink}" stroke-width="3" stroke-linecap="round" fill="none" style="display:none"/><path class="al" d="M${x - 7} ${y - 11}l12 ${x < (c.mouth || c.whisk)[0] ? 4 : -4}" stroke="${c.ink}" stroke-width="2.4" stroke-linecap="round"/>`).join('');
    const m = c.mouth ? `<path class="m" data-x="${c.mouth[0]}" data-y="${c.mouth[1]}" d="${MULUT.idle(c.mouth[0], c.mouth[1])}" stroke="${c.ink}" stroke-width="2.6" stroke-linecap="round" fill="none"/>` : '';
    const w = c.whisk ? `<path d="M${c.whisk[0]} ${c.whisk[1]}h44M${c.whisk[0]} ${c.whisk[1] + 8}l38 5" stroke="#13243a" stroke-width="2.6" stroke-linecap="round"/>` : '';
    return `<g class="cat"><path d="${c.d}" fill="${c.fill}"/>${c.ears ? `<path d="${c.ears}" fill="${c.fill}"/>` : ''}<g class="ft"><g class="fx">${eyes}${m}${w}</g></g></g>`;
  }).join('');
}
/* v5.2.0 · login HP (Mockup UI2 rev 9): keyboard naik → kucing turun ke balik garis tepi atas form lalu berebut mengintip.
   Tiap kucing tegak, diputar pada titik di bawah garis (P = KR_VH + 180): translate(ax P) rotate(r) translate(0 -L); ax, L, r digerakkan pegas.
   Tiap kucing memilih tindakan acak sendiri (lihat / intip pinggir / nongol dikit / ngumpet / dorong teman). Password: semua diam, mata tertutup. */
const KR_VW = 360, KR_VH = 205, D2R = Math.PI / 180;
// per kucing (urutan KUCING): pangkal badan, x saat berdiri (titik awal), tempat diam saat password [x muka, y muka]
const KR = [{ base: [128, 238], x0: 156, tenang: [168, 88] }, { base: [216, 286], x0: 199, tenang: [236, 150] },
  { base: [30, 290], x0: 141, tenang: [92, 182] }, { base: [300, 378], x0: 255, tenang: [301, 156] }];
function kucingKerumunan() {
  return KUCING.map((c, i) => {
    const ex = c.eyes.reduce((a, e) => a + e[0], 0) / c.eyes.length, ey = c.eyes[0][1], b = KR[i].base;
    const mata = c.eyes.map(([x, y]) => `<g class="mo">${c.white ? `<circle cx="${x}" cy="${y}" r="9" fill="#fff"/><circle class="pp" cx="${x}" cy="${y}" r="4.5" fill="#13243a"/>` : `<circle cx="${x}" cy="${y}" r="5.2" fill="${c.ink}"/>`}</g><path class="mt" d="M${x - 6} ${y}h12" stroke="${c.ink}" stroke-width="3" stroke-linecap="round" style="display:none"/>`).join('');
    const m = c.mouth ? `<path class="m" d="${MULUT.idle(c.mouth[0], c.mouth[1])}" stroke="${c.ink}" stroke-width="2.6" stroke-linecap="round" fill="none"/>` : '';
    const w = c.whisk ? `<path d="M${c.whisk[0]} ${c.whisk[1]}h44M${c.whisk[0]} ${c.whisk[1] + 8}l38 5" stroke="#13243a" stroke-width="2.6" stroke-linecap="round"/>` : '';
    return `<g class="hc" data-i="${i}"><g transform="translate(${-ex} ${-ey})"><rect x="${b[0]}" y="330" width="${b[1] - b[0]}" height="420" fill="${c.fill}"/><path d="${c.d}" fill="${c.fill}"/>${c.ears ? `<path d="${c.ears}" fill="${c.fill}"/>` : ''}<g class="mk">${mata}${m}${w}</g></g></g>`;
  }).join('');
}
/** Jalankan kerumunan di svg (viewBox 0 0 KR_VW KR_VH). st = { mood: 'idle'|'shy'|'peek', caret: [x,y] dalam satuan svg, typedAt }. */
function kerumunan(svg, st) {
  const VW = KR_VW, VH = KR_VH, P = VH + 180, R = Math.random, now0 = performance.now();
  svg.innerHTML = kucingKerumunan();
  const diam = () => st.mood === 'shy' || st.mood === 'peek';
  const cats = KUCING.map((c, i) => {
    const x0 = { ax: KR[i].x0, L: P - 60 - R() * 25, r: 0 }, el = svg.querySelector(`.hc[data-i="${i}"]`);
    return { i, c, hw: (KR[i].base[1] - KR[i].base[0]) / 2, el, mk: el.querySelector('.mk'), pp: [...el.querySelectorAll('.pp')], mo: [...el.querySelectorAll('.mo')], mt: [...el.querySelectorAll('.mt')], m: el.querySelector('.m'),
      x: x0, v: { ax: 0, L: 0, r: 0 }, t: { ...x0 }, z: i, k: 20 + R() * 16, zt: .5 + R() * .22, kf: 1, ph: R() * 6.3, act: 'masuk',
      until: now0 + 120 + i * 110 + R() * 260, kedip: now0 + 900 + R() * 2500, tutup: null };
  });
  const muka = o => [o.x.ax + o.x.L * Math.sin(o.x.r * D2R), P - o.x.L * Math.cos(o.x.r * D2R)];
  const sembunyi = o => { const [fx, fy] = muka(o); return fy > VH + 8 || fx < -o.hw * .55 || fx > VW + o.hw * .55; };
  const susun = () => cats.slice().sort((a, b) => a.z - b.z).forEach(o => svg.appendChild(o.el));
  const acak = w => { let x = R() * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) { x -= w[k]; if (x <= 0) return k; } return 'lihat'; };
  // arahkan kucing supaya mukanya di (fx, Y) dengan kemiringan r
  const set = (o, fx, Y, r) => { r = Math.max(-55, Math.min(55, r)); const L = (P - Y) / Math.cos(r * D2R); o.t = { ax: fx - L * Math.sin(r * D2R), L, r }; };
  const yLihat = () => 98 + R() * 72, yIntip = () => 108 + R() * 62, yUmpet = () => VH + 85 + R() * 40;
  function mulai(o, now) {
    // password: semua diam di tempatnya (susunan seperti berdiri, lebih rendah), mata tertutup; ikon mata: navy & teal naik sedikit, mata terbuka
    if (diam()) { const [tx, ty] = KR[o.i].tenang, buka = st.mood === 'peek' && o.i < 2; o.z = o.i; susun();
      set(o, tx + (R() - .5) * 8, ty - (buka ? 30 : 0) + (R() - .5) * 6, (R() - .5) * 4); o.kf = 1; o.act = 'diam'; o.until = Infinity; return; }
    const ketik = now - (st.typedAt || 0) < 1600, lain = cats.filter(q => q !== o && !sembunyi(q));
    const tampak = cats.filter(q => q !== o && ['lihat', 'dorong', 'intip', 'masuk'].includes(q.act)).length;
    let a = acak(ketik ? { lihat: .5, intip: .14, dikit: .1, ngumpet: .07, dorong: .19 } : { lihat: .3, intip: .22, dikit: .17, ngumpet: .19, dorong: .12 });
    if ((a === 'ngumpet' || a === 'dikit') && tampak < 2) a = 'lihat';   // minimal 2 kucing selalu kelihatan
    if (a === 'dorong' && !lain.length) a = 'lihat';
    if (sembunyi(o)) { const zs = cats.map(q => q.z), lo = Math.min(...zs), hi = Math.max(...zs); o.z = R() < .55 ? hi + 1 : lo - 1 + R() * (hi - lo + 2); susun(); }   // muncul lagi di depan atau di belakang
    const cepat = ketik ? .65 : 1; o.kf = 1; o.act = a;
    if (a === 'lihat') { const tx = st.caret ? st.caret[0] : VW / 2; set(o, R() < .5 ? tx + (R() - .5) * 160 : 15 + R() * (VW - 30), yLihat(), (R() - .5) * 18); o.until = now + (900 + R() * 1600) * cepat; }
    else if (a === 'intip') { const sd = R() < .5 ? -1 : 1; set(o, sd < 0 ? o.hw * (R() * .5 - .25) : VW - o.hw * (R() * .5 - .25), yIntip(), -sd * (18 + R() * 22)); o.until = now + 1000 + R() * 1500; }
    else if (a === 'dikit') { set(o, 15 + R() * (VW - 30), VH - 4 + R() * 12, (R() - .5) * 14); o.until = now + 800 + R() * 1100; }
    else if (a === 'ngumpet') {
      if (o.i === 0 || o.i === 2 || R() < .7) set(o, o.t.ax + o.t.L * Math.sin(o.t.r * D2R), yUmpet(), (R() - .5) * 20);   // navy & oranye hanya turun
      else { const sd = R() < .5 ? -1 : 1; set(o, sd < 0 ? -o.hw - 40 : VW + o.hw + 40, yIntip(), -sd * (30 + R() * 12)); }
      o.until = now + 500 + R() * 1200;
    } else {   // dorong teman terdekat sampai temannya bergeser
      const j = lain.sort((p, q) => Math.abs(muka(p)[0] - muka(o)[0]) - Math.abs(muka(q)[0] - muka(o)[0]))[0], [jx, jy] = muka(j), sg = jx >= muka(o)[0] ? 1 : -1;
      set(o, jx + (R() - .5) * 30, Math.min(VH - 15, jy + (R() - .5) * 24), sg * (6 + R() * 10)); o.kf = 1.9;
      j.v.ax += sg * (100 + R() * 90); j.t.ax += sg * (35 + R() * 45); j.v.r += sg * (20 + R() * 25); j.until = Math.max(j.until, now + 300);
      o.until = now + 550 + R() * 450;
    }
  }
  let last = now0, raf = 0, hidup = true;
  function gambar(o, t, now) {
    const ns = diam() ? 0 : 1, ax = o.x.ax + ns * (3 * Math.sin(t * .8 + o.ph) + 2 * Math.sin(t * 1.9 + o.ph * 2)), r = o.x.r + ns * 1.4 * Math.sin(t * 1.1 + o.ph), L = o.x.L + ns * 2.5 * Math.sin(t * 1.6 + o.ph);
    o.el.setAttribute('transform', `translate(${ax.toFixed(1)} ${P}) rotate(${r.toFixed(2)}) translate(0 ${(-L).toFixed(1)})`);
    if (now > o.kedip + 140) o.kedip = now + 1800 + R() * 3500;
    const pejam = st.mood === 'shy' || (st.mood === 'peek' && o.i >= 2), tutup = pejam || now > o.kedip;
    if (tutup !== o.tutup) { o.tutup = tutup; o.mo.forEach(e => e.style.display = tutup ? 'none' : ''); o.mt.forEach(e => e.style.display = tutup ? '' : 'none'); if (o.m) o.m.setAttribute('d', MULUT[pejam ? 'shy' : 'idle'](o.c.mouth[0], o.c.mouth[1])); }
    // mata ke tulisan yang diketik (arah layar diputar ke arah gambar kucing)
    const T = st.caret || [VW / 2, VH + 95], ex = ax + L * Math.sin(r * D2R), ey = P - L * Math.cos(r * D2R);
    let dx = T[0] - ex, dy = T[1] - ey; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const cr = Math.cos(r * D2R), sr = Math.sin(r * D2R), lx = dx * cr + dy * sr, ly = -dx * sr + dy * cr;
    o.mk.setAttribute('transform', `translate(${(lx * 3.5).toFixed(2)} ${(ly * 3).toFixed(2)})`);
    o.pp.forEach(e => e.setAttribute('transform', `translate(${(lx * 3).toFixed(2)} ${(ly * 3).toFixed(2)})`));
  }
  function langkah(now) {
    if (!hidup || !svg.isConnected) { hidup = false; return; }
    const dt = Math.min(.033, (now - last) / 1000), t = now / 1000; last = now;
    // yang terlalu dekat saling dorong (diukur dekat garis form); saat password tidak
    if (!diam()) for (let a = 0; a < cats.length; a++) for (let b = a + 1; b < cats.length; b++) {
      const p = cats[a], q = cats[b], yd = VH - 40, d = (q.x.ax - (yd - P) * Math.tan(q.x.r * D2R)) - (p.x.ax - (yd - P) * Math.tan(p.x.r * D2R)), m = (p.hw + q.hw) * .62;
      if (Math.abs(d) < m) { const g = 26 * (m - Math.abs(d)) * (d >= 0 ? 1 : -1) * dt; p.v.ax -= g; q.v.ax += g; }
    }
    const tenang = diam();
    cats.forEach(o => {
      if (now >= o.until) mulai(o, now);
      // pegas; saat password diredam penuh lalu dikunci di tempat (benar-benar diam)
      for (const key of ['ax', 'L', 'r']) { const k = o.k * o.kf, a = k * (o.t[key] - o.x[key]) - 2 * (tenang ? 1 : o.zt) * Math.sqrt(k) * o.v[key]; o.v[key] += a * dt; o.x[key] += o.v[key] * dt;
        if (tenang && Math.abs(o.t[key] - o.x[key]) < .6 && Math.abs(o.v[key]) < 2) { o.x[key] = o.t[key]; o.v[key] = 0; } }
      gambar(o, t, now);
    });
    raf = requestAnimationFrame(langkah);
  }
  const statis = now => cats.forEach(o => { mulai(o, now); o.x = { ...o.t }; o.until = Infinity; o.tutup = null; gambar(o, 0, now); });   // "kurangi gerakan": diam di posisi acak
  susun();
  if (REDUCED) statis(now0); else raf = requestAnimationFrame(langkah);
  return {
    ketuk() { const now = performance.now(); st.typedAt = now; if (diam()) return; const s = cats.filter(o => sembunyi(o) || o.act === 'dikit'); if (s.length && R() < .6) s[Math.floor(R() * s.length)].until = now + R() * 220; },
    ubah() { const now = performance.now(); if (REDUCED) { statis(now); return; } cats.forEach(o => { o.until = Math.min(o.until, now + 80 + R() * 450); o.tutup = null; }); },
    // keyboard turun: kucing naik ke posisi berdiri, lalu kerumunan berhenti
    keluar(cb) { cats.forEach(o => { o.t = { ax: KR[o.i].x0, L: P - 60, r: 0 }; o.kf = 2.4; o.until = Infinity; }); setTimeout(() => { hidup = false; cancelAnimationFrame(raf); if (cb) cb(); }, REDUCED ? 0 : 430); },
    stop() { hidup = false; cancelAnimationFrame(raf); }
  };
}
// keyboard di HP: kotak isian disentuh = keyboard dianggap naik (.kb); keluar dari kotak isian = turun
const KB = { cr: null, st: { mood: 'idle', caret: null, typedAt: 0 } };
const layarHP = () => matchMedia('(max-width:760px)').matches;
const moodKerumunan = () => { const p = $('#lp'); return p && document.activeElement === p ? (p.type === 'password' ? 'shy' : 'peek') : 'idle'; };
function caretKerumunan() {
  const svg = document.getElementById('lcrowd'), f = document.activeElement; if (!svg || !f || (f.id !== 'lu' && f.id !== 'lp')) return;
  const m = svg.getScreenCTM(), r = f.getBoundingClientRect(); if (!m || !r.width) return;
  const q = new DOMPoint(r.left + Math.min(r.width - 8, f.value.length * 8.6), r.top + r.height / 2).matrixTransform(m.inverse());
  KB.st.caret = [q.x, q.y];
}
function kbSet(on, cb) {
  const lg = document.querySelector('.lgn'), svg = document.getElementById('lcrowd'), selesai = () => { if (cb) cb(); };
  if (!lg || !svg) { selesai(); return; }
  if (on && layarHP()) {
    if (!KB.cr) { lg.classList.add('kb'); if (KC.mood === 'sad') KC.mood = 'idle'; scrollTo(0, 0); KB.st.mood = moodKerumunan(); caretKerumunan(); KB.cr = kerumunan(svg, KB.st); }
    selesai(); return;
  }
  const c = KB.cr; if (!c) { selesai(); return; }
  KB.cr = null; c.keluar(() => { if (!KB.cr) lg.classList.remove('kb'); antreKucing(); selesai(); });
}
function ikutKerumunan() {   // dipanggil tiap kali fokus / isian / ikon mata / ukuran layar berubah
  if (!KB.cr) return;
  if (!layarHP()) { kbSet(false); return; }
  const md = moodKerumunan(); if (md !== KB.st.mood) { KB.st.mood = md; KB.cr.ubah(); }
  caretKerumunan();
}
if (window.visualViewport) {   // keyboard ditutup tanpa keluar dari kotak isian (mis. tombol kembali di Android) → kucing berdiri lagi
  const vv = window.visualViewport; let tinggi = vv.height, susut = false;
  vv.addEventListener('resize', () => {
    tinggi = Math.max(tinggi, vv.height); if (!KB.cr) { susut = false; return; }
    if (vv.height < tinggi * .75) susut = true;
    else if (susut && vv.height > tinggi * .9) { susut = false; const a = document.activeElement; if (a && a.blur) a.blur(); kbSet(false); }
  });
}
const KC = { mx: innerWidth * .8, my: innerHeight * .45, mood: 'idle', raf: 0, ketik: 0, kt: 0 };
function aimKucing() {
  KC.raf = 0;
  ikutKerumunan();
  const svg = document.getElementById('lcats'), pass = $('#lp'), user = $('#lu'); if (!svg || !pass) return;
  const f = document.activeElement;
  if (KC.mood !== 'sad' && KC.mood !== 'happy') KC.mood = (f === pass && pass.type === 'password') ? 'shy' : (pass.type === 'text' && pass.value) ? 'peek' : 'idle';
  svg.classList.toggle('sad', KC.mood === 'sad');
  // v5.0.5: lihat ke tulisan username hanya saat mengetik (1,5 dtk); selain itu ikuti kursor
  let tx = KC.mx, ty = KC.my;
  if (f === user && Date.now() - KC.ketik < 1500) { const r = user.getBoundingClientRect(); tx = r.left + Math.min(r.width - 8, user.value.length * 8.6); ty = r.top + r.height / 2; }
  if (KC.mood === 'peek') { const r = pass.getBoundingClientRect(); tx = r.left + r.width * .4; ty = r.top + r.height / 2; }
  svg.querySelectorAll('.cat').forEach((g, i) => {
    const c = KUCING[i], r = g.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * .25;
    const dx = tx - cx, dy = ty - cy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 320), pk = i < 2;
    let ux = dx / d * k, uy = dy / d * k, sk = c.sk;
    if (KC.mood === 'shy') { ux = -1; uy = -.35; } if (KC.mood === 'sad') { ux *= .3; uy = .7; }
    if (KC.mood === 'peek' && pk) { ux = 1; uy = .15; sk *= 1.4; } if (KC.mood === 'peek' && !pk) { ux = -.8; uy = -.2; }
    const shut = KC.mood === 'shy' || (KC.mood === 'peek' && !pk), joy = KC.mood === 'happy';
    g.querySelectorAll('.op').forEach(e => e.style.display = shut || joy ? 'none' : '');
    g.querySelectorAll('.ce').forEach(e => e.style.display = shut ? '' : 'none');
    g.querySelectorAll('.hp').forEach(e => e.style.display = joy ? '' : 'none');
    g.querySelectorAll('.pp').forEach(p => p.setAttribute('transform', `translate(${ux * 4} ${uy * 4})`));
    const m = g.querySelector('.m'); if (m) m.setAttribute('d', MULUT[KC.mood === 'peek' && !pk ? 'shy' : KC.mood](+m.dataset.x, +m.dataset.y));
    g.querySelector('.ft').style.transform = `translate(${ux * 9}px,${uy * 7}px)`;
    if (!REDUCED) g.style.transform = `skewX(${-ux * sk}deg)`;
  });
}
const antreKucing = () => { if (!KC.raf) KC.raf = requestAnimationFrame(aimKucing); };
addEventListener('pointermove', e => { KC.mx = e.clientX; KC.my = e.clientY; if (document.getElementById('lcats')) antreKucing(); });
addEventListener('input', e => { if (!e.target || e.target.id !== 'lu') return; KC.ketik = Date.now(); antreKucing(); clearTimeout(KC.kt); KC.kt = setTimeout(antreKucing, 1550); });
['focusin', 'focusout'].forEach(ev => document.addEventListener(ev, () => { if (document.getElementById('lcats')) antreKucing(); }));
addEventListener('resize', () => { if (document.getElementById('lcats')) antreKucing(); });
function kucingSedih() { const svg = document.getElementById('lcats'); if (!svg) return; KC.mood = 'sad'; svg.classList.remove('sad'); void svg.getBBox(); antreKucing(); }

const panggung = kr => `<div class="lgn-stage"><div class="lgn-brand">${logo('var(--panel)')}<div>${esc(S.app.nama)}<small>${SUBJUDUL}</small></div></div><svg class="cats" id="lcats" viewBox="0 0 440 340" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${kucingSvg()}</svg>${kr ? `<svg class="crowd" id="lcrowd" viewBox="0 0 ${KR_VW} ${KR_VH}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"></svg>` : ''}</div>`;
function viewLogin() {
  const e = S.loginErr, salah = e && e.kind !== 'info' ? (e.field || 'p') : '';
  return `<div class="lgn">${panggung(true)}<div class="lgn-side"><form class="lgn-form" id="lform" novalidate>
   <div class="lgn-mb">${logo('var(--card)')}<div>${esc(S.app.nama)}<small>${SUBJUDUL}</small></div></div>
   <div class="lglogo">${logo('var(--card)')}</div><h1>Selamat datang</h1><p class="lead">Masuk untuk mengelola status kontrak.</p>
   ${e ? `<div class="note ${e.kind}">${ic(e.kind === 'crit' ? 'lock' : e.kind === 'info' ? 'person' : 'warn', 's')}<span class="tx">${e.msg}</span></div>` : ''}
   <label class="lf ${salah === 'u' ? 'bad' : ''}"><span>Username</span><input class="u" id="lu" value="${esc(e && e.u || '')}" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
   <div class="lf ${salah === 'p' ? 'bad' : ''}"><label for="lp">Password</label><div class="lpw"><input class="u" id="lp" type="password" autocomplete="current-password"><button type="button" class="leye" id="leye" aria-label="Tampilkan password">${ic('eye')}</button></div><small>Lupa password? Minta admin FF untuk mereset.</small></div>
   <span class="magw"><button class="btn pri lbtn" type="submit" id="lbtn">Masuk</button></span>
   <div class="lfoot"><span>v${esc(S.app.versi)}</span><button type="button" class="iconbtn" id="lgTheme" aria-label="Ganti tema" title="${temaJudul()}">${temaIc()}</button></div>
  </form></div></div>`;
}
function magnet(btn) {
  if (REDUCED || !matchMedia('(hover: hover)').matches || !btn) return;
  const w = btn.parentElement;
  w.addEventListener('pointermove', e => { const r = btn.getBoundingClientRect(); btn.style.transform = `translate(${Math.max(-12, Math.min(12, (e.clientX - r.left - r.width / 2) * .08))}px,${Math.max(-7, Math.min(7, (e.clientY - r.top - r.height / 2) * .35))}px)`; });
  w.addEventListener('pointerleave', () => { btn.style.transform = ''; });
}
function bindLogin() {
  KC.mood = S.loginErr && S.loginErr.kind !== 'info' ? 'sad' : 'idle';
  if (KB.cr) { KB.cr.stop(); KB.cr = null; }
  // HP: tanpa fokus otomatis (keyboard tidak naik sendiri; kucing tetap berdiri, wajah cemberut tetap terlihat setelah salah)
  setTimeout(() => { const u = $('#lu'), el = u && (u.value ? $('#lp') : u); if (el && !layarHP()) el.focus(); antreKucing(); }, 50);
  ['#lu', '#lp'].forEach(id => {
    $(id).addEventListener('focus', () => kbSet(true));
    $(id).addEventListener('blur', () => setTimeout(() => { const a = document.activeElement; if (!a || ['lu', 'lp', 'leye'].indexOf(a.id) < 0) kbSet(false); }, 120));
  });
  $('#leye').addEventListener('pointerdown', e => { if (KB.cr) e.preventDefault(); });   // keyboard tetap terbuka saat ikon mata ditekan
  $('#lgTheme').onclick = e => gantiTema(e);
  const pass = $('#lp');
  $('#leye').onclick = () => { const t = pass.type === 'password'; pass.type = t ? 'text' : 'password'; $('#leye').setAttribute('aria-label', t ? 'Sembunyikan password' : 'Tampilkan password'); antreKucing(); };
  ['#lu', '#lp'].forEach(id => $(id).addEventListener('input', () => { if (KC.mood === 'sad') KC.mood = 'idle'; if (KB.cr) KB.cr.ketuk(); antreKucing(); }));
  magnet($('#lbtn'));
  $('#lform').onsubmit = async ev => {
    ev.preventDefault();
    const u = $('#lu').value.trim(), p = $('#lp').value, btn = $('#lbtn');
    if (!u || !p) { S.loginErr = { msg: 'Isi username dan password.', kind: 'warn', u, field: !u ? 'u' : 'p' }; render(); return; }
    busy(btn, true, 'Masuk…');
    try {
      const r = await call('login', { username: u, password: p });
      S.token = r.token; store.set('skm-token', r.token); S.me = r.user; S.app = r.app; S.katalog = r.katalog; S.loginErr = null;
      S.pw1 = S.pw2 = S.pwLama = ''; S.gantiErr = '';
      pakaiPref(r.pref);
      const svg = document.getElementById('lcats');
      if (svg && !REDUCED) {
        // HP: keyboard turun dulu (kucing berdiri), lalu loncat-loncat sampai layar logo muncul
        const hp = layarHP(); if (hp) { const a = document.activeElement; if (a && a.blur) a.blur(); await new Promise(res => kbSet(false, res)); }
        const nt = $('.lgn-form .note'); if (nt) nt.remove();   // pesan salah dari percobaan sebelumnya tidak ikut tampil saat berhasil
        KC.mood = 'happy'; svg.classList.add('happy'); antreKucing(); await new Promise(res => setTimeout(res, hp ? 1150 : 550));
      }
      KC.mood = 'idle';
      go(r.user.wajibGanti ? 'ganti' : 'beranda');
      mulaiData();
    } catch (e) {
      S.loginErr = { msg: esc(e.pesan || String(e)), kind: e.kode === 'TERKUNCI' || e.kode === 'AKUN_NONAKTIF' ? 'crit' : 'warn', u, field: 'p' };
      render(); kucingSedih();
    }
  };
}

function pwRules() {
  const a = S.pw1, b = S.pw2, min = S.app.passwordMin || 8;
  const r = [[a.length >= min, 'Minimal ' + min + ' karakter'], [/[A-Za-z]/.test(a) && /\d/.test(a), 'Berisi huruf dan angka'], [!!a && a === b, 'Kedua isian sama']];
  if (!S.me.wajibGanti) r.splice(2, 0, [!!a && a !== S.pwLama, 'Berbeda dari password lama']);
  return r;
}
function rulesHtml() { return pwRules().map(([y, t]) => `<span class="${y ? 'ok' : ''}"><i>${y ? ic('check') : ''}</i>${t}</span>`).join(''); }
function viewGanti() {
  const wajib = S.me.wajibGanti, ok = pwRules().every(x => x[0]);
  return `<div class="lgn">${panggung()}<div class="lgn-side"><form class="lgn-form" id="gform" novalidate>
   <div class="lglogo">${logo('var(--card)')}</div><h1>Buat password baru</h1><p class="lead">${wajib ? 'Login pertama: ganti password sementara.' : 'Ganti password akun Anda.'}</p>
   ${wajib ? `<div class="note info">${ic('key', 's')}<span class="tx">Halo <b>${esc(S.me.nama)}</b>, password sementara harus diganti sebelum masuk ke aplikasi.</span></div>` : ''}
   ${S.gantiErr ? `<div class="note crit">${ic('warn', 's')}<span class="tx">${esc(S.gantiErr)}</span></div>` : ''}
   ${wajib ? '' : `<label class="lf"><span>Password lama</span><input class="u" type="password" id="pw0" value="${esc(S.pwLama)}" autocomplete="current-password"></label>`}
   <label class="lf"><span>Password baru</span><input class="u" type="password" id="pw1" value="${esc(S.pw1)}" autocomplete="new-password"></label>
   <label class="lf"><span>Ulangi password baru</span><input class="u" type="password" id="pw2" value="${esc(S.pw2)}" autocomplete="new-password"></label>
   <div class="rules" id="rules">${rulesHtml()}</div>
   <button class="btn pri lbtn" type="submit" id="gsave" ${ok ? '' : 'disabled'}>${wajib ? 'Simpan &amp; masuk' : 'Simpan password'}</button>
   <div class="lfoot">${wajib ? `<button type="button" class="btn ghost sm" id="gout">Keluar</button>` : `<button type="button" class="btn ghost sm" id="gback">Batal</button>`}<span>v${esc(S.app.versi)}</span></div>
  </form></div></div>`;
}
function bindGanti() {
  const upd = () => {
    S.pw1 = $('#pw1').value; S.pw2 = $('#pw2').value; if ($('#pw0')) S.pwLama = $('#pw0').value;
    $('#rules').innerHTML = rulesHtml(); $('#gsave').disabled = !pwRules().every(x => x[0]);
  };
  ['pw0', 'pw1', 'pw2'].forEach(id => { const el = document.getElementById(id); if (el) el.oninput = upd; });
  setTimeout(() => { const el = $('#pw0') || $('#pw1'); if (el) el.focus(); }, 50);
  if ($('#gback')) $('#gback').onclick = () => go('beranda');
  if ($('#gout')) $('#gout').onclick = () => keluar();
  $('#gform').onsubmit = async ev => {
    ev.preventDefault();
    if (!pwRules().every(x => x[0])) return;
    const btn = $('#gsave'); busy(btn, true);
    try {
      const r = await call('gantiPassword', { lama: S.pwLama, baru: S.pw1 });
      S.me = Object.assign(S.me, r.user); S.pw1 = S.pw2 = S.pwLama = ''; S.gantiErr = '';
      go('beranda'); toast('Password diganti. Password lama tidak berlaku lagi.'); mulaiData();
    } catch (e) { S.gantiErr = e.pesan || String(e); render(); }
  };
}

document.addEventListener('click', e => { const b = e.target.closest('[data-go2]'); if (b) go(b.dataset.go2); });

/* ---------------- users ---------------- */
const ROLE_META = { ADMIN: ['shield', 'Akses penuh'], STAFF: ['person', 'Isi & kelola (tampil: MASTER)'], VIEWER: ['eye', 'Hanya melihat'] };
const roleMeta = r => ROLE_META[r] || ['users', 'Role khusus'];
const initials = n => String(n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
const RING = { AKTIF: 'on', WAJIB_GANTI: 'pw', TERKUNCI: 'lock', NONAKTIF: 'off' };
const stLabel = u => ({ AKTIF: 'Aktif', WAJIB_GANTI: 'Wajib ganti password', TERKUNCI: 'Terkunci s/d ' + u.terkunciSampai, NONAKTIF: 'Nonaktif' })[u.status];
const ava = (u, size) => `<span class="ava ${RING[u.status] || 'on'}" ${size ? `style="--s:${size}px"` : ''} title="${esc(stLabel(u))}">${esc(initials(u.nama || u.username))}</span>`;
const rbadge = r => `<span class="rbadge ${esc(r)}">${ic(roleMeta(r)[0])}${esc(roleLabel(r))}</span>`;
function stPill(u) { const k = RING[u.status]; return `<span class="pill ${{ on: 'p-ok', pw: 'p-warn', lock: 'p-crit', off: 'p-dim' }[k]}">${k === 'lock' ? ic('lock', 's') : '<span class="dot"></span>'}${esc(stLabel(u))}</span>`; }
const UF = [['', 'Semua', u => true], ['ADMIN', 'Admin', u => u.role === 'ADMIN' && u.aktif], ['STAFF', 'Master', u => u.role === 'STAFF' && u.aktif], ['VIEWER', 'Viewer', u => u.role === 'VIEWER' && u.aktif],
  ['pw', 'Wajib ganti password', u => u.status === 'WAJIB_GANTI'], ['lock', 'Terkunci', u => u.status === 'TERKUNCI'], ['off', 'Nonaktif', u => !u.aktif]];
function viewUsers() {
  const list = S.users.users, f = UF.find(x => x[0] === S.uf) || UF[0], q = S.uq.toLowerCase();
  const rows = list.filter(f[2]).filter(u => !q || (u.username + ' ' + u.nama + ' ' + u.alias).toLowerCase().includes(q));
  return `<div class="card" style="display:flex;flex-direction:column;gap:14px">
   <div class="row"><div class="search">${ic('search', 's')}<input id="uq" placeholder="Cari username, nama, alias PIC…" aria-label="Cari user" value="${esc(S.uq)}"></div><span class="sp"></span><button class="btn pri" id="addUser">${ic('add', 's')}Tambah user</button></div>
   <div class="row">${UF.map(([k, l, t]) => `<button class="chipf ${S.uf === k ? 'on' : ''}" data-uf="${k}">${l} <b>${list.filter(t).length}</b></button>`).join('')}</div>
   <div class="tbl-wrap"><table class="t"><thead><tr><th>User</th><th>Alias PIC</th><th>Role</th><th>Status</th><th>Login terakhir</th><th style="width:48px"></th></tr></thead><tbody>
   ${rows.map(u => `<tr class="click" data-row="${esc(u.username)}"><td><div class="row" style="flex-wrap:nowrap;gap:12px">${ava(u)}<div style="min-width:0"><b>${esc(u.nama)}</b>${u.username === S.me.username ? ' <span class="pill p-acc" style="font-size:10.5px;padding:0 7px">Anda</span>' : ''}<div class="mono dim" style="font-size:11.5px">${esc(u.username)}</div></div></div></td>
    <td>${u.alias ? `<span class="pill p-dim">${esc(u.alias)}</span>` : '<span class="dim">—</span>'}</td><td>${rbadge(u.role)}${(u.izinTambahan || []).length ? `<div style="margin-top:4px">${u.izinTambahan.map(i => `<span class="pill p-info" style="font-size:10.5px;padding:0 7px" title="Izin tambahan di luar role">+ ${esc(labelIzin(i))}</span>`).join(' ')}</div>` : ''}</td><td>${stPill(u)}</td>
    <td class="tnum muted">${esc(u.loginTerakhir ? u.loginTerakhir.slice(0, 16) : '—')}</td><td><button class="iconbtn" data-kebab="${esc(u.username)}" aria-label="Aksi untuk ${esc(u.nama)}">${ic('more')}</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:28px">Tidak ada user yang cocok.</td></tr>'}
   </tbody></table></div>
   <div class="muted" style="font-size:12px">Username bebas (NIK, nama, atau apa pun) dan menjadi ID tetap. Cincin avatar: hijau aktif, kuning wajib ganti password, merah terkunci, abu-abu nonaktif.</div></div>`;
}
function rerenderUsers() { const c = document.getElementById('content'); if (!c || S.page !== 'users') return; c.innerHTML = viewUsers(); bindUsers(); }
async function reloadUsers() { try { S.users = await call('users.list'); rerenderUsers(); } catch (e) { gagal(e); } }
/** Pakai daftar user + profil yang dibawa jawaban server (tanpa panggilan tambahan). */
function pakaiDaftarUser(r) { if (r && r.daftar) { S.users = r.daftar; rerenderUsers(); } if (r && r.me) pakaiMe(r.me); }
function bindUsers() {
  const q = $('#uq');
  q.oninput = () => { S.uq = q.value; const pos = q.selectionStart; rerenderUsers(); const n = $('#uq'); n.focus(); n.setSelectionRange(pos, pos); };
  $$('[data-uf]').forEach(b => b.onclick = () => { S.uf = b.dataset.uf; rerenderUsers(); });
  $('#addUser').onclick = () => openUserSheet(null);
  const find = un => S.users.users.find(u => u.username === un);
  $$('[data-kebab]').forEach(b => b.onclick = e => { e.stopPropagation(); openMenu(b, find(b.dataset.kebab)); });
  $$('tr[data-row]').forEach(tr => tr.onclick = e => { if (e.target.closest('[data-kebab]')) return; openUserSheet(find(tr.dataset.row)); });
}
function showTempPw(u, pw, judul) {
  modal(judul, `<div>Berikan password sementara ini ke <b>${esc(u.nama)}</b> (<span class="mono">${esc(u.username)}</span>). Password <b>tidak ditampilkan lagi</b> setelah jendela ini ditutup, dan wajib diganti saat login.</div>
   <div class="secret"><span id="tpw" style="flex:1">${esc(pw)}</span><button class="btn sm ton" id="cpw">${ic('copy', 's')}Salin</button></div>
   <div class="muted" style="font-size:12px">Yang disimpan di database hanya hash + salt, bukan passwordnya.</div>`, [{ l: 'Selesai', pri: true }]);
  setTimeout(() => { const b = document.getElementById('cpw'); if (b) b.onclick = () => copyText(pw, 'Password sementara disalin.', document.getElementById('tpw')); }, 60);
}
function copyText(t, msg, el) {
  const pilih = () => { if (!el) { toast('Salin manual: ' + t); return; } const r = document.createRange(); r.selectNodeContents(el); getSelection().removeAllRanges(); getSelection().addRange(r); toast('Teks sudah dipilih, tekan Ctrl+C.'); };
  try { navigator.clipboard.writeText(t).then(() => toast(msg), pilih); } catch (e) { pilih(); }
}

/* menu ⋮ */
function closeMenu() { const m = document.querySelector('.menu'); if (m) m.remove(); }
function openMenu(btn, u) {
  closeMenu();
  const r = btn.getBoundingClientRect(), m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu');
  const items = [['edit', 'Ubah data & role', '', () => openUserSheet(u)], ['key', 'Reset password', 'Password sementara baru, wajib diganti', () => openUserSheet(u, { reset: true })]];
  if (u.status === 'TERKUNCI') items.push(['lock', 'Buka kunci', 'Terkunci sampai ' + u.terkunciSampai, () => simple('users.bukaKunci', { username: u.username }, `Kunci akun ${u.username} dibuka.`)]);
  items.push(['block', u.aktif ? 'Nonaktifkan' : 'Aktifkan lagi', u.aktif ? 'Tidak bisa login; riwayat tetap ada' : '', () => simple('users.aktif', { username: u.username, aktif: !u.aktif }, u.aktif ? `${u.nama} dinonaktifkan. Riwayatnya tetap tersimpan.` : `${u.nama} bisa login lagi.`)]);
  m.innerHTML = items.map((it, i) => `<button data-mi="${i}" role="menuitem">${ic(it[0])}<span>${it[1]}${it[2] ? `<small>${esc(it[2])}</small>` : ''}</span></button>`).join('') +
    `<hr><button class="danger" data-mi="del" role="menuitem" ${u.bisaDihapus ? '' : 'disabled'}>${ic('trash')}<span>Hapus user<small>${u.bisaDihapus ? 'Belum pernah beraktivitas' : 'Sudah punya riwayat. Nonaktifkan saja.'}</small></span></button>`;
  document.getElementById('overlay-root').appendChild(m);
  m.style.top = Math.max(12, Math.min(r.bottom + 6, innerHeight - m.offsetHeight - 12)) + 'px';
  m.style.left = Math.max(12, r.right - m.offsetWidth) + 'px';
  m.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-mi]'); if (!b || b.disabled) return; closeMenu(); b.dataset.mi === 'del' ? confirmDelete(u) : items[+b.dataset.mi][3](); });
  const first = m.querySelector('button'); if (first) first.focus();
}
async function simple(aksi, payload, okMsg) {
  try { const r = await call(aksi, payload); toast(okMsg); pakaiDaftarUser(r); } catch (e) { modalGagal(e); }
}
function modalGagal(e) {
  if (e.kode === 'SESI_HABIS' || e.kode === 'WAJIB_GANTI') return;
  modal(e.kode === 'ADMIN_TERAKHIR' || e.kode === 'IZIN_DITOLAK' || e.kode === 'PUNYA_RIWAYAT' ? 'Ditolak server' : 'Gagal', `<div class="note crit">${ic('shield', 's')}<span class="tx">${esc(e.pesan || String(e))}</span></div>`, [{ l: 'Mengerti', pri: true }]);
}
function confirmDelete(u) {
  modal('Hapus user?', `<div class="row" style="flex-wrap:nowrap;gap:14px">${ava(u, 44)}<div><b>${esc(u.nama)}</b><div class="mono dim">${esc(u.username)}</div></div></div><div class="muted">User ini belum pernah login atau melakukan aksi apa pun, jadi aman dihapus. Pembuatan dan penghapusannya tetap tercatat di Log.</div>`,
    [{ l: 'Batal' }, { l: 'Hapus', pri: true, fn: () => { closeSheet(true); simple('users.hapus', { username: u.username }, `User ${u.username} dihapus.`); } }]);
}

/* panel tambah/ubah user */
function openUserSheet(u, opt) {
  opt = opt || {};
  S.form = u ? { username: u.username, nama: u.nama, alias: u.alias, role: u.role, aktif: u.aktif, pwOn: !!opt.reset, pwMode: 'acak', pwTyped: '', pwShow: false, version: u.version, ekstra: (u.izinTambahan || []).slice() }
             : { username: '', nama: '', alias: '', role: 'STAFF', aktif: true, pwOn: true, pwMode: 'acak', pwTyped: '', pwShow: false, ekstra: [] };
  S.formOrig = u || null; S.formErr = ''; renderSheet(true);
  setTimeout(() => { const el = document.querySelector(opt.reset ? '#sheet-root [data-pwmode="acak"]' : u ? '#fn' : '#fu'); if (el) el.focus(); }, 80);
}
function closeSheet(instant) {
  const r = document.getElementById('sheet-root'); if (!r.firstChild) return;
  if (instant || REDUCED) { r.innerHTML = ''; return; }
  r.firstElementChild.classList.add('closing'); setTimeout(() => { r.innerHTML = ''; }, 300);
}
function idcardHtml() {
  const F = S.form, fake = { nama: F.nama || 'Nama user', username: F.username, status: !F.aktif ? 'NONAKTIF' : (F.pwOn || (S.formOrig && S.formOrig.status === 'WAJIB_GANTI')) ? 'WAJIB_GANTI' : (S.formOrig ? S.formOrig.status : 'AKTIF'), terkunciSampai: S.formOrig ? S.formOrig.terkunciSampai : '' };
  return `${ava(fake, 64)}<div class="who"><b>${esc(F.nama || 'Nama user')}</b><div class="mono" style="font-size:12.5px">${esc(F.username || 'username')}</div>
   <div class="row" style="margin-top:8px;gap:6px">${rbadge(F.role)}${F.alias ? `<span class="pill p-dim">PIC: ${esc(F.alias)}</span>` : ''}${stPill(fake)}</div></div>`;
}
function rolePeta() { const m = {}; (S.users.roles || []).forEach(r => { m[r.role] = r.izin; }); return m; }
function permsHtml() { const R = (rolePeta()[S.form.role] || []).concat(S.form.ekstra || []); return (S.users.katalog || []).map(([p, d], i) => `<span class="${R.indexOf(p) >= 0 ? '' : 'no'}" style="--i:${i}" title="${p}">${esc(d)}</span>`).join(''); }
const labelIzin = p => ((S.users && S.users.katalog) || S.katalog || []).reduce((a, x) => x[0] === p ? x[1] : a, p);
/** Izin tambahan per user (di luar role), saat ini kontrak.import (§6, D19). */
function ekstraHtml() {
  const R = rolePeta()[S.form.role] || [], daftar = (S.users && S.users.izinTambahan) || [];
  if (!daftar.length) return '';
  return `<div><div class="muted" style="font-size:12px;margin:4px 0 8px">Izin tambahan <b>di luar role</b>:</div><div style="display:flex;flex-direction:column;gap:8px">${daftar.map(p => { const dariRole = R.indexOf(p) >= 0, on = dariRole || (S.form.ekstra || []).indexOf(p) >= 0;
    return `<label class="swrow" style="cursor:${dariRole ? 'default' : 'pointer'}"><input type="checkbox" class="chk" data-ekstra="${esc(p)}" ${on ? 'checked' : ''} ${dariRole ? 'disabled' : ''}><div style="flex:1"><b>${esc(labelIzin(p))}</b> <span class="mono dim" style="font-size:11px">${esc(p)}</span><small>${dariRole ? 'Sudah termasuk role ' + esc(S.form.role) + '.' : p === 'kontrak.import' ? 'Menambah banyak kontrak sekaligus dari file (Upload Excel & Import data lama). Bawaan hanya ADMIN.' : p === 'pic.atur' ? 'Memilih PIC kontrak (detail & centang), dan mengambil kontrak tanpa PIC dengan mengubahnya. Bawaan hanya ADMIN.' : 'Diberikan khusus ke user ini.'}</small></div></label>`; }).join('')}</div></div>`;
}
const pwScore = p => { let s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++; return Math.min(4, s); };
const SCOL = ['var(--crit)', 'var(--crit)', 'var(--warn)', 'var(--ok)', 'var(--ok)'], SLBL = ['lemah', 'lemah', 'cukup', 'kuat', 'sangat kuat'];
function renderSheet(opening) {
  const F = S.form, O = S.formOrig, isNew = !O, root = document.getElementById('sheet-root');
  const sc = root.querySelector('.dbody') ? root.querySelector('.dbody').scrollTop : 0, peta = rolePeta(), sco = pwScore(F.pwTyped);
  root.innerHTML = `<div><div class="dscrim" id="sscrim" style="${opening ? '' : 'animation:none'}"></div>
  <aside class="drawer ussheet" role="dialog" aria-modal="true" aria-label="${isNew ? 'Tambah user' : 'Ubah user'}" style="width:min(580px,100vw);${opening ? '' : 'animation:none'}">
   <div class="dhead" style="padding-bottom:14px"><div class="dtop"><button class="iconbtn" id="sclose" aria-label="Tutup">${ic('x')}</button><div><div class="eyebrow">${isNew ? 'User baru' : 'Ubah user'}</div><div style="font-weight:800;font-size:18px">${isNew ? 'Tambah anggota tim' : esc(O.nama)}</div></div></div></div>
   <div class="dbody">
    <div class="idcard" id="idcard">${idcardHtml()}</div>
    <div class="sect"><div class="eyebrow">Identitas</div>
     <label class="of"><span>Username</span><input class="inp mono" id="fu" value="${esc(F.username)}" ${isNew ? '' : 'disabled'} autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="mis. 95210101 atau dina.lestari"><small>${isNew ? 'NIK, nama, atau apa pun · 3–32 karakter: huruf, angka, titik, garis bawah, strip. Menjadi ID tetap.' : 'ID tetap, tidak bisa diganti.'}</small></label>
     <div class="grid g2" style="gap:14px"><label class="of"><span>Nama lengkap</span><input class="inp" id="fn" value="${esc(F.nama)}" autocomplete="off" maxlength="80"></label>
      <label class="of"><span>Alias PIC</span><input class="inp" id="fa" value="${esc(F.alias)}" autocomplete="off" maxlength="40" placeholder="mis. Dina"><small>Nama di kolom PIC sheet lama. Kosongkan bila bukan PIC.</small></label></div></div>
    <div class="sect"><div class="eyebrow">Role & akses</div>
     <div class="rcards" role="radiogroup" aria-label="Role">${Object.keys(peta).map(r => { const m = roleMeta(r); return `<button type="button" class="rcard ${F.role === r ? 'on' : ''}" data-role="${esc(r)}" role="radio" aria-checked="${F.role === r}">${ic(m[0])}<b>${esc(roleLabel(r))}</b><small>${m[1]} · ${peta[r].length} izin</small></button>`; }).join('')}</div>
     <div><div class="muted" style="font-size:12px;margin-bottom:8px">User ini bisa:</div><div class="perms ${S.permAnim ? 'anim' : ''}" id="perms">${permsHtml()}</div></div>${ekstraHtml()}</div>
    <div class="sect"><div class="eyebrow">Password</div>
     ${isNew ? '' : `<div class="swrow"><div style="flex:1"><b>Reset password</b><small>Biarkan mati bila password tidak diganti</small></div><button type="button" class="toggle ${F.pwOn ? 'on' : ''}" id="pwOn" aria-label="Reset password" aria-pressed="${F.pwOn}"></button></div>`}
     ${F.pwOn ? `<div class="seg" role="group" aria-label="Cara membuat password"><button type="button" data-pwmode="acak" class="${F.pwMode === 'acak' ? 'on' : ''}">Buat acak</button><button type="button" data-pwmode="ketik" class="${F.pwMode === 'ketik' ? 'on' : ''}">Ketik sendiri</button></div>
      ${F.pwMode === 'acak' ? `<div class="note ok">${ic('key', 's')}<span class="tx">Password acak dibuat server saat disimpan, lalu <b>ditampilkan sekali</b> untuk Anda sampaikan ke user.</span></div>`
      : `<div><label class="of"><span>Password</span><div style="position:relative"><input class="inp mono" id="fpw" type="${F.pwShow ? 'text' : 'password'}" value="${esc(F.pwTyped)}" autocomplete="new-password" style="width:100%;padding:12px 44px 10px 12px"><button type="button" class="iconbtn" id="pwEye" aria-label="${F.pwShow ? 'Sembunyikan' : 'Tampilkan'} password" style="position:absolute;right:2px;top:2px">${ic('eye', 's')}</button></div></label>
        <div class="strength"><i id="pwBar" style="width:${sco * 25}%;background:${SCOL[sco]}"></i></div>
        <div class="muted" style="font-size:12px;margin-top:6px" id="pwHint">Minimal ${S.app.passwordMin} karakter, berisi huruf dan angka.</div></div>`}
      <div class="note info">${ic('key', 's')}<span class="tx">User <b>wajib mengganti</b> password ini saat login berikutnya${isNew ? '' : ', dan sesi aktifnya diakhiri'}.</span></div>` : ''}
    </div>
    ${isNew ? '' : `<div class="sect"><div class="eyebrow">Status</div><div class="swrow"><div style="flex:1"><b>Akun aktif</b><small>User bisa login selama akun aktif</small></div><button type="button" class="toggle ${F.aktif ? 'on' : ''}" id="stOn" aria-label="Akun aktif" aria-pressed="${F.aktif}"></button></div>
      <div class="danger-zone"><div style="flex:1;min-width:200px"><b style="color:var(--crit)">Hapus user</b><div class="muted" style="font-size:12px">${O.bisaDihapus ? 'Tersedia karena user ini belum pernah login atau melakukan aksi.' : 'Tidak tersedia: user ini sudah punya riwayat. Nonaktifkan saja supaya Log tetap utuh.'}</div></div><button type="button" class="btn sm danger" id="delUser" ${O.bisaDihapus ? '' : 'disabled'}>${ic('trash', 's')}Hapus</button></div></div>`}
    <div id="ferr">${S.formErr ? `<div class="note crit">${ic('warn', 's')}<span class="tx">${esc(S.formErr)}</span></div>` : ''}</div>
   </div>
   <div class="sfoot"><button class="btn" id="scancel">Batal</button><button class="btn pri" id="ssave">${ic('check', 's')}${isNew ? 'Buat user' : 'Simpan'}</button></div>
  </aside></div>`;
  root.querySelector('.dbody').scrollTop = sc;
  bindSheet();
}
function bindSheet() {
  const q = s => document.querySelector('#sheet-root ' + s), F = S.form, refresh = () => { q('#idcard').innerHTML = idcardHtml(); };
  q('#sclose').onclick = q('#scancel').onclick = () => closeSheet();
  q('#sscrim').onclick = () => goyang(document.querySelector('#sheet-root .drawer'));
  q('#fu').oninput = e => { F.username = e.target.value.trim().toLowerCase(); refresh(); };
  q('#fn').oninput = e => { F.nama = e.target.value; refresh(); };
  q('#fa').oninput = e => { F.alias = e.target.value.trim(); refresh(); };
  document.querySelectorAll('#sheet-root [data-role]').forEach(b => b.onclick = () => { F.role = b.dataset.role; S.permAnim = true; renderSheet(false); S.permAnim = false; });
  document.querySelectorAll('#sheet-root [data-ekstra]').forEach(c => c.onchange = () => { const p = c.dataset.ekstra; F.ekstra = (F.ekstra || []).filter(x => x !== p); if (c.checked) F.ekstra.push(p); q('#perms').innerHTML = permsHtml(); });
  if (q('#pwOn')) q('#pwOn').onclick = () => { F.pwOn = !F.pwOn; renderSheet(false); };
  if (q('#stOn')) q('#stOn').onclick = () => { F.aktif = !F.aktif; renderSheet(false); };
  document.querySelectorAll('#sheet-root [data-pwmode]').forEach(b => b.onclick = () => { F.pwMode = b.dataset.pwmode; renderSheet(false); if (F.pwMode === 'ketik') setTimeout(() => q('#fpw') && q('#fpw').focus(), 30); });
  if (q('#pwEye')) q('#pwEye').onclick = () => { F.pwShow = !F.pwShow; renderSheet(false); setTimeout(() => { const i = q('#fpw'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 20); };
  if (q('#fpw')) q('#fpw').oninput = e => {
    F.pwTyped = e.target.value; const s = pwScore(F.pwTyped), ok = F.pwTyped.length >= S.app.passwordMin && /[A-Za-z]/.test(F.pwTyped) && /\d/.test(F.pwTyped);
    q('#pwBar').style.width = s * 25 + '%'; q('#pwBar').style.background = SCOL[s];
    q('#pwHint').textContent = ok ? 'Memenuhi syarat · kekuatan: ' + SLBL[s] : `Minimal ${S.app.passwordMin} karakter, berisi huruf dan angka.`; q('#pwHint').style.color = ok ? 'var(--ok)' : '';
  };
  if (q('#delUser')) q('#delUser').onclick = () => confirmDelete(S.formOrig);
  q('#ssave').onclick = saveUser;
}
async function saveUser() {
  const F = S.form, O = S.formOrig, btn = document.querySelector('#sheet-root #ssave');
  const err = m => { S.formErr = m; renderSheet(false); const b = document.querySelector('#sheet-root .dbody'); b.scrollTop = 1e5; };
  if (!F.nama.trim()) return err('Nama lengkap wajib diisi.');
  const R = rolePeta()[F.role] || [];
  const payload = { baru: !O, username: F.username, nama: F.nama.trim(), alias: F.alias, role: F.role, aktif: F.aktif, version: F.version, izinTambahan: (F.ekstra || []).filter(p => R.indexOf(p) < 0),
                    password: F.pwOn ? { mode: F.pwMode, nilai: F.pwMode === 'ketik' ? F.pwTyped : '' } : null };
  busy(btn, true);
  try {
    const r = await call('users.simpan', payload);
    closeSheet(); pakaiDaftarUser(r);
    const target = { username: r.username, nama: F.nama.trim() };
    if (r.passwordAcak) setTimeout(() => showTempPw(target, r.passwordAcak, O ? 'Password direset' : 'User dibuat'), 320);
    else toast(!O ? `User ${r.username} dibuat. Wajib ganti password saat login pertama.` : F.pwOn ? 'Disimpan. Password baru wajib diganti saat login.' : 'Perubahan disimpan dan dicatat di Log.');
  } catch (e) {
    if (e.kode === 'SESI_HABIS' || e.kode === 'WAJIB_GANTI') return;
    if (e.kode === 'KONFLIK') { await reloadUsers(); }
    busy(btn, false); err(e.pesan || String(e));
  }
}

/* ---------------- role & izin ---------------- */
function viewRole() {
  const base = {}; S.roles.roles.forEach(r => { base[r.role] = r.izin; });
  const R = S.roleDraft || base, roles = Object.keys(base), dirty = !!S.roleDraft;
  return `<div class="card"><h2>Matriks izin<small>${roles.length} role · ${S.roles.katalog.length} izin</small><span class="sp"></span><button class="btn sm" id="addRole">${ic('add', 's')}Role baru</button></h2>
   <div class="tbl-wrap"><table class="t matrix"><thead><tr><th>Izin</th>${S.roles.roles.map(r => `<th>${esc(roleLabel(r.role))}<div class="dim" style="font-size:10.5px;text-transform:none;letter-spacing:0">${r.jumlahUser} user aktif</div></th>`).join('')}</tr></thead><tbody>
   ${S.roles.katalog.map(([p, d]) => `<tr><td><span class="mono" style="font-size:12px">${p}</span><div class="muted" style="font-size:12px">${esc(d)}</div></td>${roles.map(r => { const on = R[r].indexOf(p) >= 0, orig = base[r].indexOf(p) >= 0; return `<td style="${dirty && on !== orig ? 'background:var(--accent-bg)' : ''}"><input type="checkbox" class="chk" data-perm="${esc(r)}|${p}" aria-label="${esc(r)} ${p}" ${on ? 'checked' : ''}></td>`; }).join('')}</tr>`).join('')}
   </tbody></table></div>
   ${dirty ? `<div class="bulk" style="margin-top:14px"><b>Ada perubahan belum disimpan</b><span class="sp"></span><button class="btn sm" id="roleCancel">Batal</button><button class="btn sm pri" id="roleSave">Simpan izin</button></div>` : ''}
  </div>
  <div class="note info">${ic('shield', 's')}<span class="tx">Setiap permintaan dicek izinnya di server, bukan hanya disembunyikan di layar. Permintaan tanpa izin ditolak dan tercatat sebagai <b>IZIN_DITOLAK</b> di Log. Perubahan izin berlaku pada permintaan berikutnya setiap user, tanpa login ulang.</span></div>`;
}
function rerenderRole() { const c = document.getElementById('content'); c.innerHTML = viewRole(); bindRole(); }
function bindRole() {
  $$('[data-perm]').forEach(c => c.onchange = () => {
    const [role, p] = c.dataset.perm.split('|');
    if (!S.roleDraft) { S.roleDraft = {}; S.roles.roles.forEach(r => { S.roleDraft[r.role] = r.izin.slice(); }); }
    const l = S.roleDraft[role]; if (c.checked) l.push(p); else l.splice(l.indexOf(p), 1);
    rerenderRole();
  });
  if ($('#roleCancel')) $('#roleCancel').onclick = () => { S.roleDraft = null; rerenderRole(); };
  if ($('#roleSave')) $('#roleSave').onclick = async () => {
    const btn = $('#roleSave'); busy(btn, true);
    try {
      const r = await call('roles.simpan', { peta: S.roleDraft });
      toast(`${r.diubah} izin diubah. Berlaku di permintaan berikutnya.`);
      S.roles = r.daftar; S.roleDraft = null;
      if (r.me && JSON.stringify(r.me.izin) !== JSON.stringify(S.me.izin)) pakaiMe(r.me); else { S.me = r.me || S.me; rerenderRole(); }
    }
    catch (e) { busy(btn, false); modalGagal(e); }
  };
  $('#addRole').onclick = () => modal('Role baru', `<label class="of"><span>Nama role</span><input class="inp mono" id="rn" placeholder="mis. KOORDINATOR"></label><label class="of"><span>Salin izin dari</span><select class="inp" id="rc"><option value="">— tanpa izin —</option>${S.roles.roles.map(r => `<option>${esc(r.role)}</option>`).join('')}</select></label>`,
    [{ l: 'Batal' }, { l: 'Buat', pri: true, fn: d => {
      const nama = d.querySelector('#rn').value, dari = d.querySelector('#rc').value;
      call('roles.buat', { nama, salinDari: dari }).then(r => { toast(`Role ${r.role} dibuat. Atur izinnya di tabel.`); S.roles = r.daftar; S.roleDraft = null; rerenderRole(); }).catch(modalGagal);
    } }]);
}

/* ---------------- log ---------------- */
function viewLog() {
  const L = S.log, f = S.logF;
  const sel = (id, lbl, opts, v) => `<select class="inp" id="${id}" aria-label="${lbl}"><option value="">${lbl}: semua</option>${opts.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  const bln = b => new Date(b + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  return `<div class="card" style="display:flex;flex-direction:column;gap:14px"><div class="row">
   <select class="inp" id="lfb" aria-label="Periode"><option value="">30 hari terakhir</option>${(L.daftarBulan || []).map(b => `<option value="${esc(b)}" ${b === f.bulan ? 'selected' : ''}>${esc(bln(b))}</option>`).join('')}</select>
   <div class="search" style="max-width:260px">${ic('search', 's')}<input id="lfq" placeholder="Cari ID, nilai, catatan…" value="${esc(f.q || '')}"></div>
   ${L.semua ? sel('lfu', 'User', L.users, f.user) : ''}${sel('lfa', 'Aksi', L.aksi, f.aksi)}${sel('lfr', 'Hasil', ['BERHASIL', 'GAGAL', 'DITOLAK'], f.hasil)}
   <span class="sp"></span><span class="muted tnum">${L.entri.length < L.total ? `${L.entri.length} terbaru dari ${L.total}` : L.total + ' entri'}</span><button class="btn sm ton" id="logExp" title="Semua entri sesuai filter (bukan hanya yang tampil)">${ic('dl', 's')}Export xlsx</button><button class="btn sm" data-go2="sistem">Kembali ke Sistem</button></div>
   <div class="tbl-wrap"><table class="t"><thead><tr><th>Waktu</th><th>User</th><th>Aksi</th><th>Entitas</th><th>Detail</th><th>Hasil</th></tr></thead><tbody>
   ${L.entri.map(l => `<tr><td class="tnum" style="white-space:nowrap">${esc(l.waktu)}</td><td class="mono">${esc(l.user)}</td><td><span class="pill p-dim">${esc(l.aksi)}</span></td><td>${esc(l.entitas)} <span class="mono" style="font-size:12px">${esc(l.id)}</span></td>
     <td class="muted">${l.field ? `<span class="mono">${esc(l.field)}</span>: ${esc(l.lama)} → ${esc(l.baru)} ` : ''}${esc(l.catatan)}</td><td class="${l.hasil === 'BERHASIL' ? 'res-ok' : 'res-no'}">${esc(l.hasil)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:24px">Tidak ada entri.</td></tr>'}
   </tbody></table></div>
   <div class="muted" style="font-size:12px">Log disimpan per bulan (file per tahun, tab per bulan) supaya tetap cepat. Log hanya bisa ditambah; tidak ada yang bisa mengubah atau menghapus entri, termasuk admin. Password tidak pernah dicatat.</div></div>`;
}
function bindLog() {
  const q = document.getElementById('lfq'); let lt = null;
  const ex = document.getElementById('logExp'); if (ex) ex.onclick = () => exportLog(ex);
  if (q) q.oninput = () => { clearTimeout(lt); lt = setTimeout(() => { S.logF.q = q.value; loadPage('log'); }, 500); };
  [['lfb', 'bulan'], ['lfu', 'user'], ['lfa', 'aksi'], ['lfr', 'hasil']].forEach(([id, k]) => { const el = document.getElementById(id); if (el) el.onchange = () => { S.logF[k] = el.value; loadPage('log'); }; });
}

/* ---------------- sistem ---------------- */
function viewSistem() {
  const I = S.sistem, daftar = I.db.akses || [], akses = daftar.length;
  return `<div class="grid g2">
   <div class="card"><h2>${ic('db', 's')} Database</h2><dl class="kv"><dt>File</dt><dd class="mono">${esc(I.db.nama)}</dd><dt>Pemilik</dt><dd>${esc(I.akunFF) || 'akun FF'}</dd><dt>Akses file</dt><dd>${akses <= 2 ? '<span class="pill p-ok">aman</span>' : '<span class="pill p-crit">terlalu banyak</span>'} <span class="muted" style="font-size:12px">${akses} akun</span><div class="mono dim" style="font-size:11.5px;margin-top:4px">${daftar.map(esc).join('<br>')}</div></dd><dt>Versi aplikasi</dt><dd>${esc(I.app.versi)} (${esc(I.app.fase)})</dd><dt>Versi skema</dt><dd>v${esc(I.skemaDb)}</dd><dt>Dibuat</dt><dd>${esc(I.dibuat)}</dd></dl></div>
   <div class="card"><h2>${ic('check', 's')} Pemeriksaan kesehatan<span class="sp"></span><button class="btn sm" id="health">Jalankan</button></h2><div id="hres"><div class="muted" style="font-size:13px">Klik <b>Jalankan</b> untuk memeriksa database, skema, admin, role, config, dan akses file.</div></div></div>
   <div class="card"><h2>${ic('log', 's')} Arsip tahunan</h2><dl class="kv"><dt>Pemicu bulanan</dt><dd>${I.arsip.pemicu ? '<span class="pill p-ok">terpasang</span> <span class="muted" style="font-size:12px">tanggal 1 tiap bulan ±01.00</span>' : I.arsip.pemicu === null ? '<span class="pill p-crit">izin belum lengkap</span> <span class="muted" style="font-size:12px">jalankan mintaIzin di editor</span>' : '<span class="pill p-warn">belum terpasang</span>'}</dd>
     <dt>Pindah setelah</dt><dd>${esc(I.arsip.setelahHari)} hari sejak CLOSE</dd><dt>Terakhir jalan</dt><dd>${esc(I.arsip.terakhir) || '<span class="muted">belum pernah</span>'}</dd>
     <dt>File arsip & log</dt><dd>${(I.db.files || []).map(f => `<div class="mono" style="font-size:11.5px">${esc(f.nama)} ${f.hilang ? '<span class="pill p-crit">tidak bisa dibuka</span>' : f.akses.length > 2 ? '<span class="pill p-crit">' + f.akses.length + ' akun</span>' : ''}</div>`).join('') || '<span class="muted">belum ada</span>'}</dd></dl>
    ${can('pengaturan.kelola') ? `<div class="row" style="margin-top:12px">${I.arsip.pemicu ? '' : '<button class="btn sm pri" id="arsPemicu">Pasang pemicu arsip</button>'}<button class="btn sm" id="arsJalan">Jalankan pindah arsip sekarang</button></div>` : ''}</div>
   <div id="bkSlot" style="grid-column:1/-1">${viewBackup()}</div>
   ${can('log.semua') ? `<div class="card"><h2>${ic('log', 's')} Log audit</h2><p class="muted" style="margin:0 0 12px">Semua aksi tetap dicatat (login, perubahan, penolakan izin) di file <span class="mono">SKM_LOG_&lt;tahun&gt;</span> sebagai bukti bila diperlukan. Untuk kerja harian, riwayat siapa mengubah apa ada di tab <b>Riwayat</b> setiap kontrak.</p><button class="btn sm" data-go2="log">Buka log audit</button></div>` : ''}
   <div class="card"><h2>Tab di database</h2><div class="tbl-wrap"><table class="t"><thead><tr><th>Tab</th><th class="num">Baris data</th></tr></thead><tbody>${I.db.tabs.map(t => `<tr><td class="mono">${esc(t.tab)}</td><td class="num">${t.baris}</td></tr>`).join('')}</tbody></table></div>
    <div class="muted" style="font-size:12px;margin-top:8px">Tab baru ditambahkan otomatis oleh migrasi. Log ada di file SKM_LOG_&lt;tahun&gt;; kontrak lama di SKM_ARSIP_&lt;tahun&gt;.</div></div>
   <div class="card"><h2>Riwayat migrasi</h2><div class="tl">${I.riwayat.slice().reverse().map(e => `<div class="e"><span class="b"></span><span class="w">${esc(e.waktu)}</span><span><b>v${e.dari} → v${e.ke}</b> · ${esc(e.oleh)}<br><span class="muted" style="font-size:12px">${esc(e.langkah.join(' · '))}</span></span></div>`).join('')}</div>
    <div class="muted" style="font-size:12px;margin-top:8px">Migrasi hanya menambah tab/kolom, tidak pernah menghapus data.</div></div>
   <div class="card" style="grid-column:1/-1"><h2>Config</h2><div class="tbl-wrap"><table class="t"><thead><tr><th>Key</th><th>Nilai</th><th>Arti</th><th></th></tr></thead><tbody>${I.config.map(c => `<tr><td class="mono" style="font-size:12px">${esc(c.key)}</td><td><input class="inp" data-cfg="${esc(c.key)}" value="${esc(c.nilai)}" aria-label="${esc(c.key)}" style="max-width:240px" ${can('pengaturan.kelola') ? '' : 'disabled'}></td><td class="muted" style="font-size:12.5px">${esc(c.ket)}</td><td>${can('pengaturan.kelola') ? `<button class="btn sm" data-cfgsave="${esc(c.key)}">Simpan</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>
  </div>`;
}
function bindSistem() {
  bindBackup(); if (!S.bkMuat) { S.bkMuat = true; muatBackup().finally(() => { S.bkMuat = false; }); }
  $('#health').onclick = async () => {
    const btn = $('#health'); busy(btn, true, 'Memeriksa…');
    try { const r = await call('sistem.cek'); $('#hres').innerHTML = r.hasil.map(h => `<div class="check"><span class="d ${h.ok ? 'y' : ''}" style="${h.ok ? '' : 'background:var(--crit);color:#fff'}">${h.ok ? '✓' : '!'}</span><span>${esc(h.nama)}${h.catatan ? `<br><span class="muted" style="font-size:12px">${esc(h.catatan)}</span>` : ''}</span></div>`).join(''); toast(`Pemeriksaan selesai: ${r.hasil.filter(h => h.ok).length} dari ${r.hasil.length} OK.`); }
    catch (e) { gagal(e); } finally { busy(btn, false); }
  };
  if ($('#arsPemicu')) $('#arsPemicu').onclick = async () => { const b = $('#arsPemicu'); busy(b, true); try { const r = await call('arsip.pemicu'); toast(r.aktif ? 'Pemicu arsip bulanan terpasang.' : 'Pemicu belum terpasang.'); loadPage('sistem'); } catch (e) { busy(b, false); modalGagal(e); } };
  if ($('#arsJalan')) $('#arsJalan').onclick = async () => { const b = $('#arsJalan'); busy(b, true, 'Memindahkan…'); try { const r = await call('arsip.jalankan'); toast(r.dipindah ? `${r.dipindah} kontrak dipindah ke arsip${r.sisa ? ', ' + r.sisa + ' sisa (jalankan lagi)' : ''}.` : 'Tidak ada kontrak yang perlu dipindah.'); if (r.dipindah) muatUlangDiam(); loadPage('sistem'); } catch (e) { busy(b, false); modalGagal(e); } };
  $$('[data-cfgsave]').forEach(b => b.onclick = async () => {
    const key = b.dataset.cfgsave, nilai = document.querySelector(`[data-cfg="${key}"]`).value; busy(b, true);
    try { const r = await call('config.simpan', { key, nilai }); toast(r.berubah ? `${key} disimpan.` : 'Tidak ada perubahan.'); S.app = Object.assign(S.app, r.app); }
    catch (e) { modalGagal(e); } finally { busy(b, false); }
  });
}
function viewDenied(pesan) {
  return `<div class="card denied"><div class="big">${ic('shield')}</div><h2 style="margin:0;font-size:20px">Anda tidak punya izin untuk halaman ini</h2>
  <p class="muted" style="margin:0;max-width:52ch">${esc(pesan)} Kejadian ini tercatat di Log.</p><button class="btn" data-go2="beranda">Kembali ke beranda</button></div>`;
}

/* ---------------- modal & toast ---------------- */
function modal(title, body, acts) {
  const d = document.createElement('div'); d.className = 'scrim';
  d.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><h3>${title}</h3>${body}<div class="acts">${acts.map((a, i) => `<button class="btn ${a.pri ? 'pri' : ''}" data-a="${i}">${a.l}</button>`).join('')}</div></div>`;
  document.getElementById('overlay-root').appendChild(d);
  const close = () => { d.classList.add('closing'); setTimeout(() => d.remove(), 200); };
  // jendela berisi isian: klik di luar tidak menutup; Esc/Batal minta konfirmasi bila isian sudah diubah (C12)
  const isian = () => [...d.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([data-bebas]),select:not([data-bebas]),textarea')].map(x => x.value).join('\u0001');
  const awal = isian(), adaIsian = !!d.querySelector('input:not([data-bebas]),select:not([data-bebas]),textarea'), berubah = () => adaIsian && isian() !== awal;
  d._close = () => { if (berubah() && !confirm('Isian di jendela ini belum disimpan. Tutup dan buang isian?')) return; close(); };
  d.addEventListener('click', e => {
    if (e.target === d) { if (adaIsian) { const m = d.querySelector('.modal'); m.classList.remove('goyang'); void m.offsetWidth; m.classList.add('goyang'); } else close(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = acts[+b.dataset.a];
    if (!a.fn && !a.pri && berubah() && !confirm('Isian di jendela ini belum disimpan. Tutup dan buang isian?')) return;
    if (d.classList.contains('sibuk')) return;   // sedang memproses: klik berulang diabaikan
    const r = a.fn ? a.fn(d) : undefined;
    // fn yang mengembalikan Promise: tombol berputar ("Memproses…") dan jendela menunggu sampai selesai (F4b.2 v4.6.1)
    if (r && typeof r.then === 'function') {
      d.classList.add('sibuk'); busy(b, true, 'Memproses…'); d.querySelectorAll('.acts .btn').forEach(x => { if (x !== b) x.disabled = true; });
      const beres = v => { d.classList.remove('sibuk'); busy(b, false); d.querySelectorAll('.acts .btn').forEach(x => { x.disabled = false; }); if (v !== false) close(); };
      r.then(beres, () => beres(false));
      return;
    }
    if (r !== false) close();
  });
  setTimeout(() => { const f = d.querySelector('input:not([disabled]),select,.btn.pri'); if (f) f.focus(); }, 60);
}
let toastT;
function toast(m, isErr) {
  const old = document.querySelector('.toast'); if (old) old.remove();
  if (typeof D !== 'undefined' && D.picPesan) { if (!isErr && m.indexOf(D.picPesan) < 0) m = String(m).replace(/\.?$/, '') + ' · ' + D.picPesan + '.'; D.picPesan = ''; }
  const t = document.createElement('div'); t.className = 'toast' + (isErr ? ' err' : ''); t.setAttribute('role', 'status');
  t.innerHTML = ic(isErr ? 'warn' : 'check', 's') + '<span>' + esc(m) + '</span>'; document.body.appendChild(t);
  clearTimeout(toastT); toastT = setTimeout(() => t.remove(), isErr ? 6000 : 3400);
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (document.querySelector('.menu')) { closeMenu(); return; }
  const m = [...document.querySelectorAll('#overlay-root .scrim:not(.closing)')].pop(); if (m) { m._close(); return; }
  if (document.getElementById('kform-root')) { tutupKFormTanya(); return; }
  if (S.notifBuka) { S.notifBuka = false; renderNotif(); return; }   // v5.2.1: Esc juga menutup panel notifikasi
  if (S.drawer) { closeDrawer(); return; }
  closeSheet();
});
document.addEventListener('click', () => closeMenu());   // v5.0.2: menu kiri tidak ditutup oleh klik; hanya oleh kursor keluar
window.addEventListener('resize', closeMenu);

