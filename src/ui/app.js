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
  S.ux = p.x && typeof p.x === 'object' ? p.x : {}; store.set('skm-ux', JSON.stringify(S.ux));   // milik akun ini saja
}
/* v5.4.0 · pilihan tampilan kecil per akun (disimpan bersama tema): banner "Mengerti" (m:<id>), grup dilipat (l:<id>), laporan terakhir. */
S.ux = (() => { try { return JSON.parse(store.get('skm-ux') || '{}') || {}; } catch (e) { return {}; } })();
let uxT = null, uxKirim = {};
function uxSet(k, v) {
  if (v === null || v === undefined) delete S.ux[k]; else S.ux[k] = v;
  store.set('skm-ux', JSON.stringify(S.ux));
  if (!S.me) return;
  uxKirim[k] = v === undefined ? null : v; clearTimeout(uxT);
  uxT = setTimeout(() => { const x = uxKirim; uxKirim = {}; call('ui.pref', { x }).catch(() => {}); }, 600);
}
/* v5.4.0 · ikon ⓘ: penjelasan cara kerja yang dulu tampil terus sebagai teks abu. Isi = HTML dari kode (bagian dinamis di-esc pemanggil).
   Laptop: arahkan kursor; HP: sentuh. Kotak penjelasan satu untuk semua (fixed), jadi tidak terpotong tabel/kartu. */
const tip = (isi, kanan) => `<span class="tip${kanan ? ' r' : ''}" tabindex="0" role="button" aria-label="Info">i<span class="pop">${isi}</span></span>`;
const TIP = { el: null, cur: null };
const bisaHover = () => matchMedia('(hover:hover) and (pointer:fine)').matches;
function tipTampil(t) {
  if (!TIP.el) { TIP.el = document.createElement('div'); TIP.el.className = 'tippop'; TIP.el.setAttribute('role', 'tooltip'); document.body.appendChild(TIP.el); }
  const p = t.querySelector('.pop'); if (!p) return;
  TIP.cur = t; TIP.el.innerHTML = p.innerHTML; TIP.el.hidden = false; t.classList.add('open');
  const r = t.getBoundingClientRect(), w = Math.min(300, innerWidth - 24); TIP.el.style.width = w + 'px';
  let x = t.classList.contains('r') ? r.right - w + 10 : r.left - 10; x = Math.max(12, Math.min(innerWidth - w - 12, x));
  const h = TIP.el.offsetHeight; let y = r.bottom + 8; if (y + h > innerHeight - 12) y = Math.max(12, r.top - h - 8);
  TIP.el.style.left = x + 'px'; TIP.el.style.top = y + 'px';
}
function tipTutup() { if (TIP.el) TIP.el.hidden = true; if (TIP.cur) TIP.cur.classList.remove('open'); TIP.cur = null; }
document.addEventListener('mouseover', e => { if (!bisaHover()) return; const t = e.target.closest && e.target.closest('.tip'); if (t) { if (TIP.cur !== t) tipTampil(t); } else if (TIP.cur && !(TIP.el && TIP.el.contains(e.target))) tipTutup(); });
document.addEventListener('focusin', e => { const t = e.target.closest && e.target.closest('.tip'); if (t) tipTampil(t); else if (TIP.cur) tipTutup(); });
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('.tip');
  if (t) { e.preventDefault(); e.stopPropagation(); if (TIP.cur === t && !bisaHover()) tipTutup(); else tipTampil(t); return; }
  if (TIP.cur && !(TIP.el && TIP.el.contains(e.target))) tipTutup();
}, true);
addEventListener('scroll', () => { if (TIP.cur) tipTutup(); }, true);
/** v5.4.0 · banner penjelasan yang bisa ditutup dengan "Mengerti" (diingat per akun). Setelah ditutup: ikon ⓘ di sebelah judul halaman. */
const MENGERTI = {
  perhatian: 'Aging tidak pernah berhenti: hari terus bertambah selama BAST belum pindah tahap. Batas (per tahap, dan 14 hari untuk kendala) hanya menentukan kapan kontrak muncul di halaman ini.',
  antrian: () => `Nomor kontrak di sheet unit (hanya baris milik FF bila target memakai filter) yang belum ada di SKM masuk ke sini sekali per nomor, setiap Cek saja / Update. <b>Daftarkan</b> langsung membuat kontrak dengan <b>1 BAST di tahap ${esc(labelTahap(KD.tahapPertama(D.ref)))}</b> dan UIC <b>SO-FF</b>; Update detil diisi keterangan update terakhir di sheet. Kontrak langsung ikut dikirim ke sheet unit pada Update berikutnya.`
};
// v5.5.0 (6B/11K): banner cukup 1 kalimat; penjelasan lengkap di ⓘ
const MENGERTI_PENDEK = { perhatian: 'Aging terus bertambah; batas hanya menentukan kapan kontrak muncul di sini.', antrian: 'Nomor kontrak FF di sheet unit yang belum ada di SKM.' };
const mengertiTeks = id => typeof MENGERTI[id] === 'function' ? MENGERTI[id]() : MENGERTI[id] || '';
function bannerMengerti(id, isi) {
  if (S.ux['m:' + id]) return '';
  return `<div class="note info mengerti" data-bn="${id}">${ic('info', 's')}<span class="tx">${isi || (MENGERTI_PENDEK[id] ? esc(MENGERTI_PENDEK[id]) + ' ' + tip(mengertiTeks(id)) : mengertiTeks(id))}</span><button class="btn sm" data-mengerti="${id}">Mengerti</button></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-mengerti]'); if (!b) return;
  const id = b.dataset.mengerti; uxSet('m:' + id, 1);
  const n = b.closest('.mengerti'); if (n) n.remove();
  const h = document.querySelector('.top .ttl h1'); if (h && !h.querySelector('.tip') && MENGERTI[id] && S.page === id) h.insertAdjacentHTML('beforeend', ' ' + tip(mengertiTeks(id)));
  toast('Penjelasan disembunyikan. Baca lagi lewat ikon i di sebelah judul.');
});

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
  mulaiKartuHp();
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
  perhatian: { title: () => 'Perlu Perhatian', crumb: 'Daftar kerja · hilang sendiri saat beres', izin: 'kontrak.lihat', info: 'perhatian' },
  kontrak: { title: () => 'Kontrak', crumb: () => D.siap ? semuaKontrak().filter(b => !KD.bool(b.k.Arsip)).length.toLocaleString('id-ID') + ' kontrak aktif · kontrak lama di arsip ikut dicari' : 'Memuat data aktif…', izin: 'kontrak.lihat' },
  upload: { title: () => 'Upload Excel', crumb: 'Kontrak · tambah banyak kontrak sekaligus', izin: 'kontrak.import', nav: 'kontrak' },
  import: { title: () => 'Import data lama', crumb: 'Kontrak · sheet FF format lama → SKM', izin: 'kontrak.import', nav: 'kontrak' },
  pengaturan: { title: () => 'Tahap & aturan', crumb: 'Tahap, kendala, referensi, config', izin: 'pengaturan.kelola' },
  users: { title: () => 'Users', crumb: 'Akun tim SI', izin: 'user.kelola' },
  role: { title: () => 'Role & izin', crumb: 'Hak akses berupa data, bisa diubah tanpa ubah kode', izin: 'user.kelola' },
  sistem: { title: () => 'Sistem', crumb: 'Database, skema, dan kesehatan aplikasi', izin: 'user.kelola' },
  laporan: { title: () => 'Laporan', crumb: 'Pengurusan kontrak per periode', izin: 'export' },
  antrian: { title: () => 'Antrian', crumb: 'Kontrak baru dari sheet unit · daftarkan atau aliaskan', izin: 'kontrak.lihat', info: 'antrian' },
  gsheet: { title: () => 'Google Sheet', crumb: 'Sinkron ke sheet unit · Cek saja & Update', izin: 'sinkron.jalankan', ket: 'Setiap sheet unit memasang script penerima SKM sekali, oleh pemilik sheetnya. SKM hanya menulis kolom milik FF yang dipetakan, mengikuti judul kolom (bukan hurufnya), dan membatalkan seluruh tab bila judul atau urutan baris berubah.' },
  wizard: { title: () => S.wz && S.wz.edit ? 'Ubah target' : 'Tambah target', crumb: 'Google Sheet · wizard', izin: 'target.kelola', nav: 'gsheet' },
  log: { title: () => 'Log audit', crumb: 'Catatan teknis semua aksi (hanya ditambah)', izin: 'log.semua', nav: 'sistem' }
};
const SOON = [];
/** v5.5.0 (11E/11F): label pendek bottom nav HP; salam pendek di HP (nama disembunyikan). */
// v5.6.1: label pendek di bawah ikon menu kiri saat tertutup (nama lengkap muncul saat kursor di ikon)
const MENU_PENDEK = { beranda: 'Dash', kontrak: 'Kontrak', perhatian: 'Perhatian', antrian: 'Antrian', laporan: 'Laporan', gsheet: 'GSheet', pengaturan: 'Aturan', users: 'Users', role: 'Role', sistem: 'Sistem' };
const BNAV_PENDEK = { beranda: 'Beranda', kontrak: 'Kontrak', perhatian: 'Perhatian', laporan: 'Laporan' };
function judulHp(title) { const sl = salam() + ', '; return String(title).indexOf(sl) === 0 ? esc(salam()) + `<span class="hpx">, ${esc(String(title).slice(sl.length))}</span>` : esc(title); }
function salam() { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 19 ? 'Selamat sore' : 'Selamat malam'; }

function render() {
  const root = document.getElementById('root');
  if (S.page === 'login' || !S.me) { root.innerHTML = viewLogin(); bindLogin(); return; }
  if (S.page === 'ganti' || S.me.wajibGanti) { S.page = 'ganti'; root.innerHTML = viewGanti(); bindGanti(); return; }
  const P = PAGES[S.page] || PAGES.beranda;
  if (S.page === 'beranda' || S.page === 'perhatian') siapkanLingkup();
  root.innerHTML = shell(P.title(), typeof P.crumb === 'function' ? P.crumb() : P.crumb, P.info && S.ux['m:' + P.info] ? mengertiTeks(P.info) : P.ket || '');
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
    if (can('pengaturan.kelola')) L.push(['pengaturan', 'Tahap & aturan', 'tune']);
    if (can('user.kelola')) L.push(['users', 'Users', 'users'], ['role', 'Role & izin', 'shield'], ['sistem', 'Sistem', 'db']);
  }
  return L;
}
// v5.5.0 (3E): ikon = mode TUJUAN
const temaIc = () => ic(S.theme === 'dark' ? 'sun' : 'moon');
const temaJudul = () => S.theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap';
function shell(title, crumb, info) {
  const navOn = (PAGES[S.page] || {}).nav || S.page;
  const a = ([h, l, i, cnt]) => `<a href="#" data-go="${h}" data-full="${l}" aria-label="${l}" class="${navOn === h ? 'on' : ''}">${ic(i)}<span class="lbl">${l}</span><small class="sl" aria-hidden="true">${MENU_PENDEK[h] || l}</small>${cnt ? `<span class="cnt" data-cnt="${h}" hidden></span>` : ''}</a>`;
  const bn = [['beranda', 'Dashboard', 'dash']].concat(can('kontrak.lihat') ? [['kontrak', 'Kontrak', 'doc'], ['perhatian', 'Perlu Perhatian', 'warn']] : [], can('export') ? [['laporan', 'Laporan', 'chart']] : []);
  return `<div class="app"><div class="shell">
   <aside class="side ${S.lock ? 'locked open' : railHov ? 'open' : ''}" id="side"><div class="rail" id="rail">
    <button type="button" class="brand" id="railLogo" aria-controls="side" aria-expanded="false" title="Buka menu">${logo('var(--card)')}<div><b>${esc(S.app.nama)}</b><small>${SUBJUDUL}</small></div></button>
    <nav class="nav">${menuList().map(m => typeof m === 'string' ? `<div class="sec"><span>${m}</span></div>` : a(m)).join('')}</nav>
    <div class="rfoot">
     <button class="nb lock ${S.lock ? 'on' : ''}" id="lockBtn" data-full="Kunci menu terbuka" title="${S.lock ? 'Lepas kunci: menu jadi ikon' : 'Kunci menu terbuka'}">${ic(S.lock ? 'pinf' : 'pin')}<span class="lbl">${S.lock ? 'Lepas kunci menu' : 'Kunci menu terbuka'}</span><small class="sl" aria-hidden="true">Kunci</small></button>
     <button class="nb" id="outBtn" data-full="Keluar" aria-label="Keluar">${ic('out')}<span class="lbl">Keluar</span><small class="sl" aria-hidden="true">Keluar</small></button>
     <div class="ver">v${esc(S.app.versi)} · skema ${S.app.skema}</div>
    </div>
   </div></aside>
   <div class="main">
    <header class="top">
     <div class="ttl"><h1>${judulHp(title)}${info ? ' ' + tip(info) : ''}</h1><div class="crumb">${esc(crumb)}</div></div>
     <div class="tr">
      ${can('kontrak.lihat') ? `<button class="cmdk" id="palBtn" aria-label="Cari (Ctrl+K)"><span>Cari kontrak, perintah…</span><kbd>Ctrl K</kbd><i class="sgo">${ic('search')}</i></button>` : ''}
      <button class="syncchip" id="syncChip" hidden aria-live="polite" title="Cara data tersimpan"></button>
      <button class="iconbtn bellbtn" id="bellBtn" aria-label="Notifikasi" title="Notifikasi">${ic('bell')}<span class="bcnt" hidden></span></button>
      <button class="iconbtn" id="themeBtn" aria-label="${temaJudul()}" title="${temaJudul()}">${temaIc()}</button>
      <button class="me" id="meBtn">${avatarOf(S.me)}<span class="nm">${esc(roleLabel(S.me.role))} · ${esc(S.me.nama)}</span></button>
     </div>
    </header>
    <main class="content" id="content"></main>
   </div></div>
   <nav class="bnav" id="bnav" aria-label="Menu">${bn.map(([h, l, i]) => `<button data-bgo="${h}" aria-label="${l}" title="${l}" class="${navOn === h ? 'on' : ''}">${ic(i)}${h === 'perhatian' ? '<span class="bbadge" data-cnt="perhatian" hidden></span>' : ''}<small>${BNAV_PENDEK[h] || l}</small></button>`).join('')}<button data-bgo="lain" aria-label="Menu lain" title="Menu lain" class="${bn.some(x => x[0] === navOn) ? '' : 'on'}">${ic('grid')}<small>Lainnya</small></button></nav>
  </div>`;
}
let railHov = false;   // v5.6.1: menu terbuka karena logo diklik (bukan hover). Disimpan di luar elemen: tetap terbuka saat shell digambar ulang.
function sideState() {
  const side = $('#side'); if (!side) return;
  side.classList.toggle('locked', S.lock); side.classList.toggle('open', S.lock || railHov);
  const b = $('#railLogo'); if (b) { const o = S.lock || railHov; b.setAttribute('aria-expanded', o); b.title = S.lock ? 'Menu dikunci terbuka' : o ? 'Tutup menu' : 'Buka menu'; }
  railTipSembunyi();
}
function railBukaTutup(buka) { railHov = buka === undefined ? !railHov : !!buka; sideState(); }
function diRail(t) { const r = $('#rail'); return !!(r && t && r.contains(t)); }
// klik di luar menu: menu yang dibuka lewat logo menutup lagi
document.addEventListener('pointerdown', e => { if (railHov && !S.lock && !diRail(e.target)) railBukaTutup(false); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && railHov && !S.lock) railBukaTutup(false); });
// v5.6.1: menu tertutup, kursor di ikon: nama lengkap muncul di sampingnya
function railTipSembunyi() { const t = document.getElementById('railTip'); if (t) t.hidden = true; }
function railTip(el) {
  const side = $('#side'); if (!side || side.classList.contains('open') || !bisaHover()) return;
  let t = document.getElementById('railTip'); if (!t) { t = document.createElement('div'); t.id = 'railTip'; t.className = 'railtip'; t.setAttribute('role', 'tooltip'); document.body.appendChild(t); }
  const r = el.getBoundingClientRect(); t.textContent = el.dataset.full || ''; t.hidden = false;
  t.style.left = Math.round(r.right + 10) + 'px'; t.style.top = Math.round(r.top + r.height / 2 - t.offsetHeight / 2) + 'px';
}
// v5.4.1: drawer terbuka (desktop) → roda mouse di luar isi drawer (kepala, latar gelap) tidak menggulir halaman di belakang
document.addEventListener('wheel', e => {
  if (innerWidth <= 760 || !e.target.closest) return;
  const w = e.target.closest('.dwrap'); if (w && !e.target.closest('.dbody')) e.preventDefault();
}, { passive: false });
function bindShell() {
  const rail = $('#rail');
  $('#railLogo').onclick = () => { if (!S.lock) railBukaTutup(); };
  rail.querySelectorAll('[data-full]').forEach(el => { el.addEventListener('mouseenter', () => railTip(el)); el.addEventListener('mouseleave', railTipSembunyi); });
  rail.addEventListener('focusout', e => { if (rail.isConnected && e.relatedTarget && !rail.contains(e.relatedTarget) && railHov) railBukaTutup(false); });
  sideState();
  $('#lockBtn').onclick = () => {
    S.lock = !S.lock; simpanPref();
    const b = $('#lockBtn'); b.classList.toggle('on', S.lock); b.title = S.lock ? 'Lepas kunci: menu jadi ikon' : 'Kunci menu terbuka';
    b.innerHTML = `${ic(S.lock ? 'pinf' : 'pin')}<span class="lbl">${S.lock ? 'Lepas kunci menu' : 'Kunci menu terbuka'}</span><small class="sl" aria-hidden="true">Kunci</small>`;
    railHov = false; sideState(); toast(S.lock ? 'Menu dikunci terbuka: ikon + nama selalu tampil.' : 'Kunci dilepas: menu jadi ikon. Klik logo untuk membuka.');
  };
  $('#outBtn').onclick = () => keluar();
  $('#themeBtn').onclick = e => gantiTema(e);
  $('#bellBtn').onclick = bukaTutupNotif; if (!S.notif) muatNotif(); else perbaruiBell();
  $('#syncChip').onclick = infoSync; syncChip();
  if ($('#palBtn')) $('#palBtn').onclick = e => { e.stopPropagation(); openPalette(); };
  perbaruiBadge();
  $$('[data-go]').forEach(a => a.onclick = e => { e.preventDefault(); railHov = false; go(a.dataset.go); });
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
    ['#themeBtn', '#lgTheme'].forEach(id => { const b = $(id); if (b) { b.innerHTML = temaIc(); b.title = temaJudul(); b.setAttribute('aria-label', temaJudul()); } });
  };
  if (!document.startViewTransition || REDUCED) { apply(); return; }
  const x = e && e.clientX || innerWidth - 60, y = e && e.clientY || 60, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => document.documentElement.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
    { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
}
const cycleTheme = gantiTema;

/* ---------------- login (v5: empat kucing mengikuti kursor) & ganti password ---------------- */
/* v5.3.0 · kucing berbulu (Mockup UI2 rev 10). Tiap kucing = gambar bulu (canvas, digambar SEKALI per halaman, dipakai lewat <use>)
   + wajah vektor di atasnya. Satuan: titik asal di tengah bawah badan, y negatif = ke atas. Urutan: navy, teal, oranye, kuning.
   Laptop (dan HP sebelum keyboard naik): berdiri, pegas berlapis (mata → kepala → badan), napas, kedip, lirikan, geleng, loncat.
   HP keyboard naik: berjajar mengintip dari balik garis atas form, mata ke bawah ke tulisan. */
const KUCING = [
  { id: 'navy', base: '#1b3152', w: 112, h: 258, ear: 30, earW: 34, x: 188, eyeY: -194, ex: 22, er: 16, nose: '#f0894a', ink: '#eef3fa', kumis: 'rgba(238,243,250,.85)', inner: '#2c4a74', sk: 9, seed: 11, flare: .05, pk: 1 },
  { id: 'teal', base: '#1fb0a2', w: 76, h: 160, ear: 21, earW: 24, x: 292, eyeY: -118, ex: 14, er: 11.5, nose: '#0e5f57', ink: '#0b3936', kumis: 'rgba(8,48,44,.5)', inner: '#64d2c6', sk: 7, seed: 23, flare: .06, pk: 1 },
  { id: 'oranye', base: '#f2731f', w: 228, h: 150, ear: 33, earW: 40, x: 150, eyeY: -100, ex: 33, er: 18.5, nose: '#a63d1b', ink: '#3a1906', kumis: 'rgba(58,25,6,.45)', inner: '#f6ad84', sk: 4, seed: 37, flare: .12, eA: .74 },
  { id: 'kuning', base: '#f0bf2c', w: 84, h: 156, ear: 23, earW: 26, x: 368, eyeY: -110, ex: 15, er: 12.5, nose: '#b7602a', ink: '#3a2806', kumis: 'rgba(58,40,6,.45)', inner: '#f8d987', sk: 6, seed: 53, flare: .06 }];
KUCING.forEach(c => { c.noseY = c.eyeY + c.er * 1.45; c.my = c.noseY + c.er * .62 * .62; c.mw = c.er * .34; });
const D2R = Math.PI / 180;
const acakBenih = seed => { let x = seed % 2147483647 || 7; return () => (x = x * 16807 % 2147483647) / 2147483647; };
const camWarna = (h, f) => { const n = parseInt(h.slice(1), 16), t = f < 0 ? 0 : 255, a = Math.abs(f); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (t - v) * a)).join(',')})`; };
// garis luar badan: sisi agak melebar ke bawah, kepala superelips, telinga = tonjolan segitiga di pojok kepala
function garisKucing(c) {
  const hw = c.w / 2, A = Math.min(c.h * .45, hw * 1.1), cy = -c.h + A, n = 2.6, bot = 8, P = [];
  const sx = y => { const s = Math.min(1, Math.max(0, (y - cy) / -cy)); return hw * (1 + .05 * Math.sin(Math.PI * s) + c.flare * s * s); };
  const eA = c.eA || .62, dl = c.earW / 2 / ((hw + A) / 2), hb = sx(bot), rb = Math.min(16, hw * .3);
  for (let y = bot - rb; y > cy; y -= 2) P.push([-sx(y), y, 0]);
  for (let k = 0; k <= 180; k++) {
    const t = Math.PI * (1 - k / 180), ct = Math.cos(t), st = Math.sin(t);
    let x = hw * Math.sign(ct) * Math.abs(ct) ** (2 / n), y = cy - A * Math.abs(st) ** (2 / n), e = 0;
    for (const sg of [-1, 1]) { const u = Math.abs(t - (Math.PI / 2 - sg * eA)) / dl; if (u < 1) { const b = c.ear * (1 - u ** 1.25) ** 1.25, dx = sg * .4, L = Math.hypot(dx, 1); x += dx / L * b; y -= b / L; e = Math.max(e, (1 - u) ** 1.5); } }
    P.push([x, y, e]);
  }
  for (let y = cy + 2; y < bot - rb; y += 2) P.push([sx(y), y, 0]);
  for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI / 2; P.push([hb - rb + rb * Math.cos(a), bot - rb + rb * Math.sin(a), 0]); }
  for (let x = hb - rb - 3; x > -(hb - rb); x -= 3) P.push([x, bot, 0]);
  for (let k = 0; k <= 8; k++) { const a = Math.PI / 2 + k / 8 * Math.PI / 2; P.push([-(hb - rb) + rb * Math.cos(a), bot - rb + rb * Math.sin(a), 0]); }
  return P;
}
// bulu: helai pendek mengikuti arah tumbuh (dari wajah ke luar, di badan ke bawah), tepi berbulu lembut. S = piksel per satuan, rapat = kerapatan helai
function gambarBulu(c, S, rapat) {
  const P = garisKucing(c), pad = 10; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
  const W = x1 - x0, H = y1 - y0, cv = document.createElement('canvas'); cv.width = Math.ceil(W * S); cv.height = Math.ceil(H * S);
  const g = cv.getContext('2d'); g.setTransform(S, 0, 0, S, -x0 * S, -y0 * S); g.lineCap = 'round';
  const path = new Path2D(); P.forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y)); path.closePath();
  const R = acakBenih(c.seed), fz = Math.min(1.1, Math.max(.75, Math.sqrt(c.w * c.h) / 170));
  const Lx = -c.w * .22, Ly = -c.h * .86, DL = Math.hypot(c.w, c.h), lit = (x, y) => 1 - Math.min(1, Math.hypot(x - Lx, y - Ly) / (DL * .85));
  const garisan = (arr, col, al, lw) => { if (!arr.length) return; g.strokeStyle = col; g.globalAlpha = al; g.lineWidth = lw; g.beginPath(); for (let q = 0; q < arr.length; q += 6) { g.moveTo(arr[q], arr[q + 1]); g.quadraticCurveTo(arr[q + 2], arr[q + 3], arr[q + 4], arr[q + 5]); } g.stroke(); };
  g.save(); g.clip(path);
  g.fillStyle = c.base; g.fillRect(x0, y0, W, H);
  let gr = g.createRadialGradient(Lx, Ly, 0, Lx, Ly, DL * .95);
  gr.addColorStop(0, 'rgba(255,255,255,.3)'); gr.addColorStop(.42, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.34)');
  g.fillStyle = gr; g.fillRect(x0, y0, W, H);
  const mY = c.noseY + c.er * .5; gr = g.createRadialGradient(0, mY, 0, 0, mY, c.er * 2.3);
  gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x0, y0, W, H);
  for (const sg of [-1, 1]) {   // telinga bagian dalam
    const e = P.filter(p => p[2] > .28 && Math.sign(p[0]) === sg); if (e.length < 3) continue;
    const mx = e.reduce((a, p) => a + p[0], 0) / e.length, my = e.reduce((a, p) => a + p[1], 0) / e.length;
    g.beginPath(); e.forEach((p, i) => { const x = mx + (p[0] - mx) * .58, y = my + (p[1] - my) * .58 + c.ear * .1; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.closePath(); g.globalAlpha = .8; g.fillStyle = c.inner; g.fill(); g.globalAlpha = 1;
  }
  const Fy = c.eyeY + c.er * .7, B = Array.from({ length: 8 }, () => []), N = Math.round(W * H / 2.4 * rapat);
  for (let k = 0; k < N; k++) {
    const x = x0 + R() * W, y = y0 + R() * H; let vx = x, vy = y - Fy; const d = Math.hypot(vx, vy) || 1; vx /= d; vy /= d;
    const wd = Math.min(1, Math.max(0, (y - Fy) / (c.h * .5))) * .8;
    vx = vx * (1 - wd) + Math.sign(x) * .22 * wd; vy = vy * (1 - wd) + wd;
    const a = Math.atan2(vy, vx) + (R() - .5) * .5 + .42 * Math.sin(x * .12 + y * .07) + .28 * Math.sin(y * .05 - x * .045);
    const len = (2.2 + R() * 3.6) * fz * (d < c.er * 2.4 ? .6 : 1), ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len, bd = (R() - .5) * len * .6;
    const L = lit(x, y), r = R(), b = r < .34 - L * .16 ? 0 : r < .6 ? 1 : r < .9 - (1 - L) * .22 ? 2 : 3;
    B[b * 2 + (R() < .55 ? 0 : 1)].push(x, y, (x + ex) / 2 - Math.sin(a) * bd, (y + ey) / 2 + Math.cos(a) * bd, ex, ey);
  }
  const wB = [[camWarna(c.base, -.3), .4], [camWarna(c.base, -.12), .42], [camWarna(c.base, .18), .42], [camWarna(c.base, .4), .42]];
  B.forEach((arr, j) => garisan(arr, wB[j >> 1][0], wB[j >> 1][1], (j & 1 ? .45 : .75) * fz));
  g.globalAlpha = 1;
  g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 6 * S; const ring = new Path2D(); ring.rect(x0 - 80, y0 - 80, W + 160, H + 160); ring.addPath(path); g.fillStyle = '#000'; g.fill(ring, 'evenodd'); g.restore();
  g.restore();
  const n = P.length, nrm = P.map((p, i) => { const a = P[(i - 1 + n) % n], b = P[(i + 1) % n], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [ty / l, -tx / l]; });
  const T = Array.from({ length: 6 }, () => []);
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .8)), [nx, ny] = nrm[i], e = a[2];
    for (let s = 0; s < m; s++) {
      const x = a[0] + (b[0] - a[0]) * s / m, y = a[1] + (b[1] - a[1]) * s / m, bawah = y > 2;
      for (let rep = 0; rep < 2; rep++) {
        let dx = nx, dy = ny + (ny > -.5 ? .55 : .1); const l0 = Math.hypot(dx, dy) || 1; dx /= l0; dy /= l0;
        const an = Math.atan2(dy, dx) + (R() - .5) * .55, len = (bawah ? 1.4 : 1.8 + R() * 2.4) * fz * (1 + e * .45) * (rep ? 1.2 : .8);
        const st = 1 + R() * 2.2, sx0 = x - nx * st, sy0 = y - ny * st, ex = x + Math.cos(an) * len, ey = y + Math.sin(an) * len, bd = (R() - .5) * len * .5;
        const L = lit(x, y), sh = L > .55 ? 0 : L > .3 ? 1 : 2;
        T[sh * 2 + rep].push(sx0, sy0, (sx0 + ex) / 2 - Math.sin(an) * bd, (sy0 + ey) / 2 + Math.cos(an) * bd, ex, ey);
      }
    }
  }
  const wT = [camWarna(c.base, .04), camWarna(c.base, -.14), camWarna(c.base, -.3)];
  T.forEach((arr, j) => garisan(arr, wT[j >> 1], j & 1 ? .55 : .95, (j & 1 ? .45 : .8) * fz));
  return { url: cv.toDataURL('image/png'), x: x0, y: y0, w: W, h: H };
}
// definisi bersama (gradasi mata, klip kelopak, gambar bulu) di luar #root supaya tidak hilang saat render ulang
const BULU = { janji: null, ms: 0 };
function siapBulu() {
  if (BULU.janji) return BULU.janji;
  document.body.insertAdjacentHTML('beforeend', `<svg id="kdefs" width="0" height="0" style="position:absolute;left:-9px;top:0" aria-hidden="true"><defs><radialGradient id="eyeW" cx=".42" cy=".36" r=".72"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#f4f3ef"/><stop offset="1" stop-color="#d6d8de"/></radialGradient>${KUCING.map(c => [-1, 1].map(sg => `<clipPath id="cl-${c.id}${sg}"><ellipse cx="${sg * c.ex}" cy="${c.eyeY}" rx="${c.er}" ry="${c.er * 1.04}"/></clipPath>`).join('')).join('')}</defs></svg>`);
  BULU.janji = (async () => {
    const t0 = performance.now(), hp = layarHP(), dpr = window.devicePixelRatio || 1, defs = document.querySelector('#kdefs defs');
    const S = hp ? Math.min(2, Math.max(1.3, dpr * .8)) : Math.min(2.6, Math.max(1.3, dpr * 1.3));   // HP: lebih ringan (diukur: ±0,75 dtk di CPU 4× lebih lambat)
    for (const c of KUCING) {
      await new Promise(r => setTimeout(r, 0));   // satu kucing per giliran supaya halaman tidak macet
      let isi;
      try { const b = gambarBulu(c, S, hp ? .7 : 1); isi = `<image id="fur-${c.id}" href="${b.url}" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" preserveAspectRatio="none"/>`; }
      catch (e) { isi = `<path id="fur-${c.id}" d="M${garisKucing(c).map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}Z" fill="${c.base}"/>`; }   // tanpa canvas: bentuk polos
      defs.insertAdjacentHTML('beforeend', isi);
    }
    BULU.ms = Math.round(performance.now() - t0);
    document.documentElement.classList.add('bulu');
  })();
  return BULU.janji;
}
// ===== wajah (vektor di atas bulu) =====
function mulutKucing(c, md) {
  const w = c.mw, y = c.my;
  if (md === 'happy') return [`M${-w * 1.25} ${y + w * .15}Q0 ${y + w * 2.6} ${w * 1.25} ${y + w * .15}Z`, '#5b1f22'];
  if (md === 'sad') return [`M${-w * 1.05} ${y + w * 1.2}Q0 ${y - w * .1} ${w * 1.05} ${y + w * 1.2}`, 'none'];
  if (md === 'peek') return [`M${-w * .42} ${y + w * .75}a${w * .42} ${w * .42} 0 1 0 ${w * .84} 0a${w * .42} ${w * .42} 0 1 0 ${-w * .84} 0`, '#5b1f22'];
  const k = md === 'shy' ? .7 : 1;
  return [`M0 ${y}v${w * .45 * k}M${-w * k} ${y + w * .3 * k}q${w * k * .5} ${w * k * .8} ${w * k} 0q${w * k * .5} ${w * k * .8} ${w * k} 0`, 'none'];
}
function kucingG(c) {
  const er = c.er, ry = er * 1.04, pr = er * .38, ny = c.noseY, nw = er * .62, nh = nw * .62, ink = c.ink, sw = Math.max(1.4, er * .16);
  const mata = [-1, 1].map(sg => { const x = sg * c.ex, y = c.eyeY, lo = y - er * .45, li = y - er * .05, xa = x - er - 3, xb = x + er + 3, [ya, yb] = sg < 0 ? [lo, li] : [li, lo];
    return `<g class="eo"><ellipse cx="${x}" cy="${y + 1.4}" rx="${er + 2.4}" ry="${ry + 2.4}" fill="rgba(0,0,0,.2)"/><ellipse cx="${x}" cy="${y}" rx="${er}" ry="${ry}" fill="url(#eyeW)" stroke="rgba(0,0,0,.3)" stroke-width="1"/>`
      + `<g class="pp"><circle cx="${x}" cy="${y}" r="${pr}" fill="#16171c"/><circle cx="${x - pr * .38}" cy="${y - pr * .4}" r="${pr * .32}" fill="#fff"/></g>`
      + `<g clip-path="url(#cl-${c.id}${sg})"><path class="lid" transform="translate(0 ${-er * 1.35})" d="M${xa} ${y - er - 6}H${xb}V${yb}L${xa} ${ya}Z" fill="${camWarna(c.base, -.1)}" stroke="rgba(0,0,0,.4)" stroke-width="1.2"/></g></g>`
      + `<path class="tt" d="M${x - er * .78} ${y - 1}q${er * .78} ${er * .62} ${er * 1.56} 0" stroke="${ink}" stroke-width="${sw}" stroke-linecap="round" fill="none" opacity="0"/>`
      + `<path class="sn" d="M${x - er * .78} ${y + er * .32}q${er * .78} ${-er} ${er * 1.56} 0" stroke="${ink}" stroke-width="${sw}" stroke-linecap="round" fill="none" opacity="0"/>`
      + `<path class="al" d="M${x + sg * er * .75} ${y - er - 8}L${x - sg * er * .4} ${y - er - 3}" stroke="${ink}" stroke-width="${sw}" stroke-linecap="round" opacity="0"/>`; }).join('');
  const hidung = `<path d="M${-nw / 2} ${ny}Q0 ${ny - nh * .4} ${nw / 2} ${ny}Q${nw * .14} ${ny + nh} 0 ${ny + nh}Q${-nw * .14} ${ny + nh} ${-nw / 2} ${ny}Z" fill="${c.nose}"/><ellipse cx="${-nw * .14}" cy="${ny + nh * .22}" rx="${nw * .14}" ry="${nh * .14}" fill="rgba(255,255,255,.5)"/>`;
  const K = Math.min(58, Math.max(30, c.w * .44)), kx = nw * .95, ky = c.my + 1;
  const kumis = [-1, 1].map(sg => `<path d="M${sg * kx} ${ky - 2}q${sg * K * .5} -4 ${sg * K} -6M${sg * kx} ${ky + 1}l${sg * K} 1M${sg * kx} ${ky + 4}q${sg * K * .5} 4 ${sg * K * .92} 9" stroke="${c.kumis}" stroke-width="1.1" stroke-linecap="round" fill="none"/>`).join('');
  return `<g class="kt" data-k="${c.id}"><g class="ln"><use href="#fur-${c.id}"/><g class="mk">${mata}${hidung}<path class="m" d="${mulutKucing(c, 'idle')[0]}" stroke="${ink}" stroke-width="${Math.max(1.3, er * .11)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>${kumis}</g></g></g>`;
}
const atK = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; e.setAttribute(k, v); } };
// pegas: K kekakuan, Z redaman (1 = tanpa memantul). "Kurangi gerakan": langsung ke tujuan
function pegasK(o, k, T, K, Z, dt) { if (REDUCED) { o[k] = T; o['v' + k] = 0; return; } const v = o['v' + k] || 0, nv = v + (K * (T - o[k]) - 2 * Z * Math.sqrt(K) * v) * dt; o['v' + k] = nv; o[k] += nv * dt; }
function siapkanK(o) {
  const g = o.g, all = s => [...g.querySelectorAll(s)], now = performance.now();
  Object.assign(o, { ln: g.querySelector('.ln'), mk: g.querySelector('.mk'), m: g.querySelector('.m'), eo: all('.eo'), pp: all('.pp'), lid: all('.lid'), tt: all('.tt'), sn: all('.sn'), al: all('.al'),
    open: 1, sad: 0, lx: 0, ly: .3, fx: 0, fy: .3, lean: 0, sq: 0, sqT: 0, hy: 0, vy: 0, sh: 0, ph: Math.random() * 6.3, kedip: now + 800 + Math.random() * 3000, tutupS: 0, glAt: now + 2000 + Math.random() * 4000, gl: null, mm: null });
  return o;
}
function mukaK(o, mood, dt, now) {
  const c = o.c, md = mood === 'peek' ? (c.pk ? 'peek' : 'shy') : mood;
  if (md !== o.mm) { o.mm = md; const [d, f] = mulutKucing(c, md); o.m.setAttribute('d', d); o.m.setAttribute('fill', f); }
  if (!REDUCED && now > o.kedip) { o.tutupS = now + 110; o.kedip = now + (Math.random() < .2 ? 300 : 2300 + Math.random() * 4300); }
  const pejam = md === 'shy' || md === 'happy';
  pegasK(o, 'open', pejam || now < o.tutupS ? 0 : 1, 900, .9, dt);
  const op = Math.max(.03, Math.min(1.04, o.open));
  o.eo.forEach(e => atK(e, 'transform', `translate(0 ${(c.eyeY * (1 - op)).toFixed(2)}) scale(1 ${op.toFixed(3)})`));
  const tt = md === 'happy' ? 0 : Math.max(0, Math.min(1, (.42 - o.open) / .3)), sn = md === 'happy' ? Math.max(0, Math.min(1, (.6 - o.open) / .4)) : 0;
  o.tt.forEach(e => atK(e, 'opacity', tt.toFixed(2))); o.sn.forEach(e => atK(e, 'opacity', sn.toFixed(2)));
  pegasK(o, 'sad', md === 'sad' ? 1 : 0, 110, 1, dt);
  const sd = Math.max(0, Math.min(1, o.sad));
  o.lid.forEach(e => atK(e, 'transform', `translate(0 ${(-(1 - sd) * c.er * 1.35).toFixed(2)})`)); o.al.forEach(e => atK(e, 'opacity', sd.toFixed(2)));
  const pl = Math.hypot(o.lx, o.ly), pk = pl > 1.05 ? 1.05 / pl : 1;
  o.pp.forEach(p => atK(p, 'transform', `translate(${(o.lx * pk * c.er * .42).toFixed(2)} ${(o.ly * pk * c.er * .42).toFixed(2)})`));
  atK(o.g, 'data-mata', md === 'happy' ? 'senang' : pejam ? 'tutup' : 'buka');
}
// satu jam (requestAnimationFrame) untuk semua panggung; berhenti sendiri bila panggung sudah hilang dari halaman
const JAM = { set: new Set(), raf: 0, t: 0 };
function jalanJam(E) { JAM.set.add(E); if (!JAM.raf) { JAM.t = 0; JAM.raf = requestAnimationFrame(detakJam); } }
function detakJam(now) {
  const dt = Math.min(.033, Math.max(.001, (now - (JAM.t || now)) / 1000)); JAM.t = now;
  JAM.set.forEach(E => { if (E.mati || !E.svg.isConnected) { E.mati = true; JAM.set.delete(E); return; } if (E.svg.clientWidth) E.step(dt, now); });
  JAM.raf = JAM.set.size ? requestAnimationFrame(detakJam) : 0;
}
// ===== berdiri =====
function berdiriK(svg, opt) {
  svg.innerHTML = KUCING.map(kucingG).join('');
  const gs = svg.querySelectorAll(':scope > .kt');
  const cats = KUCING.map((c, i) => { const o = siapkanK({ c, X: c.x, Y: 340, g: gs[i], i }); o.g.setAttribute('transform', `translate(${o.X} ${o.Y})`); return o; });
  const E = { svg, mood: 'idle', terus: false,
    step(dt, now) {
      if (opt.moodFn) E.mood = opt.moodFn();
      const m = svg.getScreenCTM(); if (!m) return;
      const t = now / 1000, md = E.mood, sepi = opt.sepi ? opt.sepi(now) : true;
      atK(svg, 'data-mood', md);
      cats.forEach((o, i) => {
        const c = o.c, ey = o.Y + c.eyeY, sx = m.a * o.X + m.c * ey + m.e, sy = m.b * o.X + m.d * ey + m.f;
        const T = (opt.look && opt.look(o, i, md)) || [sx + 140, sy + 160];
        const dx = T[0] - sx, dy = T[1] - sy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 320);
        let ux = dx / d * k, uy = dy / d * k, sk = c.sk;
        if (md === 'idle' && sepi && !REDUCED) {   // kursor diam: sesekali melirik ke tempat lain
          if (o.gl && now > o.gl.until) { o.gl = null; o.glAt = now + 2500 + Math.random() * 5000; }
          if (!o.gl && now > o.glAt) { const a = Math.random() * 6.28; o.gl = { until: now + 700 + Math.random() * 1100, ux: Math.cos(a) * .9, uy: Math.sin(a) * .6 }; }
          if (o.gl) { ux = o.gl.ux; uy = o.gl.uy; }
        } else o.gl = null;
        if (md === 'shy' || (md === 'peek' && !c.pk)) { ux = md === 'shy' ? -1 : -.8; uy = md === 'shy' ? -.35 : -.2; }
        if (md === 'sad') { ux *= .3; uy = .7; }
        if (md === 'peek' && c.pk) sk *= 1.4;
        if (md === 'happy') { ux *= .3; uy = -.2; }
        pegasK(o, 'lx', ux, 300, .85, dt); pegasK(o, 'ly', uy, 300, .85, dt);
        pegasK(o, 'fx', ux, 70, .72, dt); pegasK(o, 'fy', uy, 70, .72, dt);
        pegasK(o, 'lean', -ux * sk, 32, .5, dt);
        pegasK(o, 'sh', 0, 420, .14, dt);
        const h = o.hop;   // loncat: ancang-ancang (mendekam) → melar saat naik → mendarat empuk
        if (h && !REDUCED) {
          if (h.f === 0 && now >= h.t0) { h.f = 1; o.sqT = -.1; h.t1 = now + 120; }
          else if (h.f === 1 && now >= h.t1) { h.f = 2; o.vy = 310; o.sqT = .07; }
          else if (h.f === 2) { o.vy -= 1550 * dt; o.hy += o.vy * dt; if (o.vy < 0) o.sqT = .02;
            if (o.hy <= 0) { o.hy = 0; o.vy = 0; o.vsq = (o.vsq || 0) - 2.4; o.sqT = 0; if (E.terus) { h.f = 0; h.t0 = now + 140 + Math.random() * 220; } else o.hop = null; } }
        } else { o.hop = null; o.hy = 0; o.sqT = md === 'sad' ? -.03 : 0; }
        pegasK(o, 'sq', o.sqT, 380, .45, dt);
        const br = REDUCED ? 0 : .011 * Math.sin(t * 1.9 + o.ph);
        atK(o.ln, 'transform', `translate(0 ${(-o.hy).toFixed(2)}) skewX(${o.lean.toFixed(2)}) scale(${(1 - o.sq * .55 - br * .4).toFixed(4)} ${(1 + o.sq + br).toFixed(4)})`);
        atK(o.mk, 'transform', `translate(${(o.fx * Math.min(9, c.er * .6) + o.sh).toFixed(2)} ${(o.fy * Math.min(7, c.er * .45)).toFixed(2)})`);
        mukaK(o, md, dt, now);
      });
    },
    loncat(terus) { E.terus = !!terus; const now = performance.now(); cats.forEach((o, i) => { if (!o.hop) o.hop = { f: 0, t0: now + i * 75 }; }); },
    geleng() { if (REDUCED) return; cats.forEach((o, i) => { o.vsh = (o.vsh || 0) + (i % 2 ? -1 : 1) * (120 + Math.random() * 40); }); }
  };
  jalanJam(E); return E;
}
// ===== mengintip dari garis (HP, keyboard naik): garis = tepi bawah panggung = tepi atas form; titik putar di bawah garis =====
const KR_VW = 360, KR_VH = 205, KR_PIV = KR_VH + 40;
const SLOT = [{ i: 0, x: 56, s: .7 }, { i: 2, x: 150, s: .56 }, { i: 1, x: 250, s: .8 }, { i: 3, x: 314, s: .78 }];
const pilihAcak = w => { let s = Math.random() * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) { s -= w[k]; if (s <= 0) return k; } return 'lihat'; };
/** st = { mood: 'idle'|'shy'|'peek'|'sad' }; opt.caret() = titik tulisan di layar; opt.moodFn() = suasana sekarang. */
function intipK(svg, st, opt) {
  svg.innerHTML = SLOT.map(p => kucingG(KUCING[p.i])).join('');
  const gs = svg.querySelectorAll(':scope > .kt'), now0 = performance.now(), urut = SLOT.map((p, j) => j).sort(() => Math.random() - .5);
  const cats = SLOT.map((p, j) => { const c = KUCING[p.i], o = siapkanK({ c, g: gs[j], X: p.x, S: p.s });
    o.yr = KR_VH - p.s * (c.er * 1.04 + 5); o.yh = KR_VH + 8 + p.s * (c.h + c.ear + c.eyeY);
    Object.assign(o, { y: o.yh, tilt: 0, dx: 0, t: { y: o.yh, tilt: 0, dx: 0 }, k: 70, z: .5, act: 'masuk', until: now0 + urut.indexOf(j) * 120 + Math.random() * 120, ly: 1, fy: .8 });
    o.g.setAttribute('transform', `translate(${p.x} ${o.yh}) scale(${p.s}) translate(0 ${-c.eyeY})`);
    return o; });
  function mulai(o, now, paksa) {
    const md = st.mood, R = Math.random;
    if (md !== 'idle') { const buka = md === 'peek' && o.c.pk; o.t = { y: o.yr - (buka ? 12 : 0), tilt: 0, dx: 0 }; o.k = 48; o.z = .95; o.act = 'diam'; o.until = Infinity; return; }
    const a = paksa || pilihAcak({ lihat: .46, naik: .16, miring: .2, dip: cats.some(q => q !== o && q.act === 'dip') ? 0 : .11, bob: .07 });
    o.k = 62 + R() * 22; o.z = .5; o.act = a;
    if (a === 'lihat') { o.t = { y: o.yr + (R() - .5) * 6, tilt: (R() - .5) * 7, dx: (R() - .5) * 10 }; o.until = now + 1400 + R() * 1800; }
    else if (a === 'naik') { o.t = { y: o.yr - 13 - R() * 14, tilt: (R() - .5) * 10, dx: (R() - .5) * 8 }; o.until = now + 900 + R() * 1000; }
    else if (a === 'miring') { const sg = o.X < 100 ? 1 : o.X > 300 ? -1 : R() < .5 ? -1 : 1;   // yang di pinggir hanya miring ke dalam
      o.t = { y: o.yr - R() * 6, tilt: sg * (9 + R() * 8), dx: sg * 4 }; o.until = now + 1000 + R() * 1100; }
    else if (a === 'dip') { o.t = { y: o.yr + o.S * o.c.er * 1.3, tilt: (R() - .5) * 4, dx: o.t.dx }; o.until = now + 600 + R() * 800; }
    else { o.t = { y: o.yr - 9, tilt: o.t.tilt * .5, dx: o.t.dx }; o.k = 140; o.until = now + 260; o.next = 'lihat'; }
  }
  const E = { svg, st,
    step(dt, now) {
      if (opt.moodFn && E.aktif) { const md = opt.moodFn(); if (md !== st.mood) { st.mood = md; E.ubah(); } }
      const m = svg.getScreenCTM(); if (!m) return;
      const t = now / 1000, md = st.mood, hidup = md === 'idle' && !REDUCED, C = opt.caret && opt.caret();
      let cx = KR_VW / 2, cy = KR_VH + 95; if (C) { const v = m.inverse(); cx = v.a * C[0] + v.c * C[1] + v.e; cy = v.b * C[0] + v.d * C[1] + v.f; }
      atK(svg, 'data-mood', md);
      cats.forEach(o => {
        if (now >= o.until) { const p = o.next; o.next = null; mulai(o, now, p); }
        for (const k of ['y', 'tilt', 'dx']) pegasK(o, k, o.t[k], o.k, o.z, dt);
        const gerak = hidup && o.act !== 'masuk' && o.act !== 'keluar';
        const y = o.y + (gerak ? 1.1 * Math.sin(t * 1.8 + o.ph) : 0), tilt = o.tilt + (gerak ? .9 * Math.sin(t * 1.25 + o.ph * 1.7) : 0), X = o.X + o.dx;
        atK(o.g, 'transform', `translate(${X.toFixed(2)} ${KR_PIV}) rotate(${tilt.toFixed(2)}) translate(0 ${(y - KR_PIV).toFixed(2)}) scale(${o.S}) translate(0 ${-o.c.eyeY})`);
        const dx = cx - X, dy = cy - y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 120), r = -tilt * D2R;
        let ux = dx / d * k, uy = dy / d * k; [ux, uy] = [ux * Math.cos(r) - uy * Math.sin(r), ux * Math.sin(r) + uy * Math.cos(r)];
        pegasK(o, 'lx', ux, 300, .85, dt); pegasK(o, 'ly', uy, 300, .85, dt);
        pegasK(o, 'fx', ux * .7, 70, .72, dt); pegasK(o, 'fy', uy * .7, 70, .72, dt);
        atK(o.mk, 'transform', `translate(${(o.fx * Math.min(7, o.c.er * .45)).toFixed(2)} ${(o.fy * Math.min(5, o.c.er * .32)).toFixed(2)})`);
        mukaK(o, md, dt, now);
      });
    },
    aktif: true,
    ketuk() { const now = performance.now(); if (st.mood !== 'idle' || Math.random() > .55) return; const c = cats.filter(o => o.act !== 'naik' && o.act !== 'masuk' && o.act !== 'keluar'); if (c.length) { const o = c[Math.floor(Math.random() * c.length)]; o.until = now; o.next = 'naik'; } },
    ubah() { const now = performance.now(); cats.forEach(o => { if (o.act !== 'masuk' && o.act !== 'keluar') o.until = now + Math.random() * 180; }); },
    // keyboard turun: semua tenggelam ke balik garis, lalu berhenti
    keluar(cb) { E.aktif = false; cats.forEach(o => { o.t = { y: o.yh + 10, tilt: 0, dx: o.dx }; o.k = 120; o.z = .9; o.until = Infinity; o.act = 'keluar'; }); setTimeout(() => { E.mati = true; if (cb) cb(); }, REDUCED ? 0 : 400); },
    stop() { E.mati = true; }
  };
  jalanJam(E); return E;
}
// ===== kaitan dengan halaman login / ganti password =====
const layarHP = () => matchMedia('(max-width:760px)').matches;
const KC = { mx: innerWidth * .8, my: innerHeight * .45, gerak: 0, mood: 'idle', ketik: 0, E: null };
const KB = { cr: null, st: { mood: 'idle' } };
addEventListener('pointermove', e => { KC.mx = e.clientX; KC.my = e.clientY; KC.gerak = performance.now(); }, { passive: true });
addEventListener('input', e => { if (e.target && e.target.id === 'lu') KC.ketik = performance.now(); });
addEventListener('resize', () => { if (KB.cr && !layarHP()) kbSet(false); });
const ukurKanvas = document.createElement('canvas').getContext('2d');
const lebarTeks = (el, s) => { try { ukurKanvas.font = getComputedStyle(el).font; return ukurKanvas.measureText(s).width; } catch (e) { return s.length * 8.6; } };
function moodLogin() {
  if (KC.mood === 'sad' || KC.mood === 'happy') return KC.mood;
  const f = document.activeElement, p = $('#lp');
  if (f && f.tagName === 'INPUT' && f.type === 'password') return 'shy';   // login & ganti password: tutup mata
  return p && p.type === 'text' && p.value ? 'peek' : 'idle';
}
function lihatLogin(o, i, md) {
  const u = $('#lu'), p = $('#lp');
  if (md === 'peek' && p) { const r = p.getBoundingClientRect(); return [r.left + r.width * .4, r.top + r.height / 2]; }
  if (u && document.activeElement === u && performance.now() - KC.ketik < 1500) { const r = u.getBoundingClientRect(); return [r.left + Math.min(r.width - 8, lebarTeks(u, u.value)), r.top + r.height / 2]; }
  if (!KC.gerak) { const f = u || $('.lgn-form .u'); if (f) { const r = f.getBoundingClientRect(); return [r.left + r.width * .3, r.top + r.height / 2]; } }
  return [KC.mx, KC.my];
}
function mulaiKucing() {
  const svg = document.getElementById('lcats'); if (!svg) return;
  siapBulu();
  KC.E = berdiriK(svg, { moodFn: moodLogin, look: lihatLogin, sepi: now => now - KC.gerak > 3500 && now - KC.ketik > 1500 });
}
function kucingSedih() { KC.mood = 'sad'; if (KC.E) KC.E.geleng(); }
// keyboard di HP: kotak isian disentuh = keyboard dianggap naik (.kb); keluar dari kotak isian = turun
const moodKerumunan = () => { const p = $('#lp'); return p && document.activeElement === p ? (p.type === 'password' ? 'shy' : 'peek') : 'idle'; };
function caretLayar() {
  const f = document.activeElement; if (!f || (f.id !== 'lu' && f.id !== 'lp')) return null;
  const r = f.getBoundingClientRect(); if (!r.width) return null;
  return [r.left + Math.min(r.width - 8, lebarTeks(f, f.type === 'password' ? '•'.repeat(f.value.length) : f.value)), r.top + r.height / 2];
}
function kbSet(on, cb) {
  const lg = document.querySelector('.lgn'), svg = document.getElementById('lcrowd'), selesai = () => { if (cb) cb(); };
  if (!lg || !svg) { selesai(); return; }
  if (on && layarHP()) {
    if (!KB.cr) { lg.classList.add('kb'); if (KC.mood === 'sad') KC.mood = 'idle'; scrollTo(0, 0); KB.st.mood = moodKerumunan(); siapBulu(); KB.cr = intipK(svg, KB.st, { caret: caretLayar, moodFn: moodKerumunan }); }
    selesai(); return;
  }
  const c = KB.cr; if (!c) { selesai(); return; }
  KB.cr = null; c.keluar(() => { if (!KB.cr) lg.classList.remove('kb'); selesai(); });
}
if (window.visualViewport) {   // keyboard ditutup tanpa keluar dari kotak isian (mis. tombol kembali di Android) → kucing berdiri lagi
  const vv = window.visualViewport; let tinggi = vv.height, susut = false;
  vv.addEventListener('resize', () => {
    tinggi = Math.max(tinggi, vv.height); if (!KB.cr) { susut = false; return; }
    if (vv.height < tinggi * .75) susut = true;
    else if (susut && vv.height > tinggi * .9) { susut = false; const a = document.activeElement; if (a && a.blur) a.blur(); kbSet(false); }
  });
}

const panggung = kr => `<div class="lgn-stage"><div class="lgn-brand">${logo('var(--panel)')}<div>${esc(S.app.nama)}<small>${SUBJUDUL}</small></div></div><svg class="cats" id="lcats" viewBox="0 0 440 340" preserveAspectRatio="xMidYMax meet" aria-hidden="true"></svg>${kr ? `<svg class="crowd" id="lcrowd" viewBox="0 0 ${KR_VW} ${KR_VH}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"></svg>` : ''}</div>`;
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
  mulaiKucing();
  // HP: tanpa fokus otomatis (keyboard tidak naik sendiri; kucing tetap berdiri, wajah cemberut tetap terlihat setelah salah)
  setTimeout(() => { const u = $('#lu'), el = u && (u.value ? $('#lp') : u); if (el && !layarHP()) el.focus(); }, 50);
  ['#lu', '#lp'].forEach(id => {
    $(id).addEventListener('focus', () => kbSet(true));
    $(id).addEventListener('blur', () => setTimeout(() => { const a = document.activeElement; if (!a || ['lu', 'lp', 'leye'].indexOf(a.id) < 0) kbSet(false); }, 120));
  });
  $('#leye').addEventListener('pointerdown', e => { if (KB.cr) e.preventDefault(); });   // keyboard tetap terbuka saat ikon mata ditekan
  $('#lgTheme').onclick = e => gantiTema(e);
  const pass = $('#lp');
  $('#leye').onclick = () => { const t = pass.type === 'password'; pass.type = t ? 'text' : 'password'; $('#leye').setAttribute('aria-label', t ? 'Sembunyikan password' : 'Tampilkan password'); };
  ['#lu', '#lp'].forEach(id => $(id).addEventListener('input', () => { if (KC.mood === 'sad') KC.mood = 'idle'; if (KB.cr) KB.cr.ketuk(); }));
  magnet($('#lbtn'));
  $('#lform').onsubmit = async ev => {
    ev.preventDefault();
    const u = $('#lu').value.trim(), p = $('#lp').value, btn = $('#lbtn');
    if (!u || !p) { S.loginErr = { msg: 'Isi username dan password.', kind: 'warn', u, field: !u ? 'u' : 'p' }; render(); return; }
    busy(btn, true, 'Masuk…');
    try {
      // v5.5.1: server sibuk → coba ulang sendiri 2× (tanpa pesan merah dulu)
      let r = null;
      for (let i = 0; ; i++) {
        try { r = await call('login', { username: u, password: p }); break; }
        catch (e) { if (e.kode !== 'SIBUK' || i >= 2) throw e; busy(btn, true, 'Menunggu server…'); await new Promise(res => setTimeout(res, 2500)); }
      }
      S.token = r.token; store.set('skm-token', r.token); S.me = r.user; S.app = r.app; S.katalog = r.katalog; S.loginErr = null;
      S.pw1 = S.pw2 = S.pwLama = ''; S.gantiErr = '';
      pakaiPref(r.pref);
      const svg = document.getElementById('lcats');
      if (svg && !REDUCED) {
        // HP: keyboard turun dulu (kucing berdiri), lalu loncat-loncat sampai layar logo muncul
        const hp = layarHP(); if (hp) { const a = document.activeElement; if (a && a.blur) a.blur(); await new Promise(res => kbSet(false, res)); }
        const nt = $('.lgn-form .note'); if (nt) nt.remove();   // pesan salah dari percobaan sebelumnya tidak ikut tampil saat berhasil
        KC.mood = 'happy'; if (KC.E) KC.E.loncat(hp); await new Promise(res => setTimeout(res, hp ? 1150 : 750));   // laptop: sekali loncat; HP: loncat-loncat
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
  KC.mood = 'idle'; mulaiKucing();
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
   <div class="row">${UF.map(([k, l, t]) => { const n = list.filter(t).length; return `<button class="chipf ${S.uf === k ? 'on' : ''} ${n || S.uf === k ? '' : 'c0'}" data-uf="${k}">${l} <b>${n}</b></button>`; }).join('')}</div>
   <div class="tbl-wrap"><table class="t"><thead><tr><th>User ${tip('Username bebas (NIK, nama, atau apa pun) dan menjadi ID tetap. Cincin avatar: hijau aktif, kuning wajib ganti password, merah terkunci, abu-abu nonaktif.')}</th><th>Alias PIC</th><th>Role</th><th>Status</th><th>Login terakhir</th><th style="width:48px"></th></tr></thead><tbody>
   ${rows.map(u => `<tr class="click" data-row="${esc(u.username)}"><td><div class="row" style="flex-wrap:nowrap;gap:12px">${ava(u)}<div style="min-width:0"><b>${esc(u.nama)}</b>${u.username === S.me.username ? ' <span class="pill p-acc" style="font-size:12.5px;padding:0 7px">Anda</span>' : ''}<div class="mono dim" style="font-size:12.5px">${esc(u.username)}</div></div></div></td>
    <td>${u.alias ? `<span class="pill p-dim">${esc(u.alias)}</span>` : '<span class="dim">—</span>'}</td><td>${rbadge(u.role)}${(u.izinTambahan || []).length ? `<div style="margin-top:4px">${u.izinTambahan.map(i => `<span class="pill p-info" style="font-size:12.5px;padding:0 7px" title="Izin tambahan di luar role">+ ${esc(labelIzin(i))}</span>`).join(' ')}</div>` : ''}</td><td>${stPill(u)}</td>
    <td class="tnum muted">${esc(u.loginTerakhir ? wkt(u.loginTerakhir) : '—')}</td><td><button class="iconbtn" data-kebab="${esc(u.username)}" aria-label="Aksi untuk ${esc(u.nama)}">${ic('more')}</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:28px">Tidak ada user yang cocok.</td></tr>'}
   </tbody></table></div></div>`;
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
/* v5.4.0: menu ⋯ umum. items: { i: ikon, l: label, s: keterangan, fn, danger, off, id } atau '-' (garis) */
function menuAksi(btn, items) {
  closeMenu();
  const r = btn.getBoundingClientRect(), m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu');
  m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : `<button type="button" data-mi="${i}" role="menuitem"${it.id ? ` id="${esc(it.id)}"` : ''} class="${it.danger ? 'danger' : ''}" ${it.off ? 'disabled' : ''}>${ic(it.i)}<span>${esc(it.l)}${it.s ? `<small>${esc(it.s)}</small>` : ''}</span></button>`).join('');
  document.getElementById('overlay-root').appendChild(m);
  m.style.top = Math.max(12, Math.min(r.bottom + 6, innerHeight - m.offsetHeight - 12)) + 'px';
  m.style.left = Math.max(12, Math.min(r.right - m.offsetWidth, innerWidth - m.offsetWidth - 12)) + 'px';
  m.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-mi]'); if (!b || b.disabled) return; closeMenu(); items[+b.dataset.mi].fn(); });
  const first = m.querySelector('button:not([disabled])'); if (first) first.focus();
}
/* v5.4.0 · 8C: tabel jadi kartu di HP. Setiap sel diberi label dari judul kolom (data-l); tampilan kartu hanya di CSS layar ≤760 px.
   Tabel bisa memilih pola "ringkas + buka" dengan data-rk="indeks kolom yang tetap tampil" + data-hpk="kunci". Tabel lepas: .matrix .wzmap .utbl .nostack. */
const RXB = new Set();
function kartuTabel() {
  const baris = document.querySelectorAll('table.t > tbody > tr:not([data-stk])'); if (!baris.length) return;
  const judul = new Map();
  baris.forEach(tr => {
    tr.dataset.stk = 1;
    const tb = tr.closest('table');
    if (tb.matches('.matrix,.wzmap,.utbl,.nostack') || tb.closest('.kt-wrap,.dsk')) return;
    tb.classList.add('stk');
    if (!judul.has(tb)) judul.set(tb, tb.tHead && tb.tHead.rows[0] ? [...tb.tHead.rows[0].cells].reduce((a, th) => { const l = [...th.childNodes].filter(n => !(n.classList && n.classList.contains('tip'))).map(n => n.textContent).join('').replace(/\s+/g, ' ').trim(); for (let i = 0; i < th.colSpan; i++) a.push(l); return a; }, []) : []);
    const ths = judul.get(tb), sel = [...tr.cells];
    if (sel.some(c => c.colSpan > 1) || sel.length === 1) { tr.classList.add('stk-full'); return; }
    let kol = 0; sel.forEach(td => { if (!td.hasAttribute('data-l')) td.setAttribute('data-l', ths[kol] || ''); kol += td.colSpan;
      if (td.dataset.l.length > 15) td.classList.add('l2');
      if (!td.textContent.trim() && !td.querySelector('input,select,textarea,button,svg,img,i,.agebar')) td.classList.add('kosong'); });
    let t = sel.findIndex(td => { const l = td.dataset.l; return l && l !== '#' && l !== 'Urutan'; }); if (t < 0) t = 0;
    sel.forEach((td, i) => { if (i < t) td.classList.add('lead'); });
    sel[t].classList.add('ttl');
    sel.forEach((td, i) => { if (i > t && !td.dataset.l && !td.textContent.trim() && td.querySelectorAll('button,a').length === 1 && td.querySelector('.iconbtn')) td.classList.add('pojok'); });
    if (tb.dataset.rk) {
      const tetap = tb.dataset.rk.split(',').map(Number), k = (tb.dataset.hpk || '') + '|' + tr.sectionRowIndex;
      tr.classList.add('rkb'); sel.forEach((td, i) => { if (i > t && tetap.indexOf(i) < 0 && !td.classList.contains('pojok')) td.classList.add('rkx'); });
      if (RXB.has(k)) tr.classList.add('rx');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'iconbtn rxb'; b.setAttribute('aria-label', 'Buka/tutup isian lain'); b.setAttribute('aria-expanded', RXB.has(k)); b.innerHTML = ic('chevD', 's');
      b.onclick = e => { e.stopPropagation(); const buka = tr.classList.toggle('rx'); b.setAttribute('aria-expanded', buka); buka ? RXB.add(k) : RXB.delete(k); };
      sel[t].appendChild(b);
    }
  });
}
/* v5.4.0 · 8D: kartu bisa dilipat di HP. Kartu diberi data-fold="kunci" (+ data-fsum="ringkasan satu baris"); anak pertama kartu jadi kepala.
   Di HP mulai terlipat; buka/tutup diingat per perangkat. Di laptop semua tetap terbuka (CSS). */
let LIPAT = null;
function pasangLipat() {
  const xs = document.querySelectorAll('[data-fold]:not([data-fd])'); if (!xs.length) return;
  if (!LIPAT) { try { LIPAT = JSON.parse(store.get('skm-fold') || '{}') || {}; } catch (e) { LIPAT = {}; } }
  xs.forEach(el => {
    el.dataset.fd = 1; const k = el.dataset.fold, h = el.firstElementChild; if (!h) return;
    h.classList.add('fh');
    const tutup = LIPAT[k] !== true, b = document.createElement('button'); b.type = 'button'; b.className = 'fchev'; b.innerHTML = ic('chevD', 's');
    b.setAttribute('aria-label', 'Buka/tutup ' + (h.textContent || '').trim().slice(0, 40)); b.setAttribute('aria-expanded', !tutup);
    h.insertBefore(b, h.firstChild);
    if (el.dataset.fsum) { const s = document.createElement('div'); s.className = 'fsum'; s.textContent = el.dataset.fsum; h.after(s); }
    el.classList.toggle('fshut', tutup);
    h.addEventListener('click', e => {
      if (!layarHP() || (e.target.closest('button,a,input,select,label,textarea') && !e.target.closest('.fchev'))) return;
      const buka = el.classList.toggle('fshut') === false; b.setAttribute('aria-expanded', buka); LIPAT[k] = buka; store.set('skm-fold', JSON.stringify(LIPAT));
    });
  });
}
function mulaiKartuHp() {
  if (mulaiKartuHp.ok) return; mulaiKartuHp.ok = 1;
  let jadwal = 0;
  new MutationObserver(() => { if (!jadwal) jadwal = requestAnimationFrame(() => { jadwal = 0; kartuTabel(); pasangLipat(); }); }).observe(document.body, { childList: true, subtree: true });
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
    return `<label class="swrow" style="cursor:${dariRole ? 'default' : 'pointer'}"><input type="checkbox" class="chk" data-ekstra="${esc(p)}" ${on ? 'checked' : ''} ${dariRole ? 'disabled' : ''}><div style="flex:1"><b>${esc(labelIzin(p))}</b> <span class="mono dim" style="font-size:12.5px">${esc(p)}</span><small>${dariRole ? 'Sudah termasuk role ' + esc(S.form.role) + '.' : p === 'kontrak.import' ? 'Menambah banyak kontrak sekaligus dari file (Upload Excel & Import data lama). Bawaan hanya ADMIN.' : p === 'pic.atur' ? 'Memilih PIC kontrak (detail & centang), dan mengambil kontrak tanpa PIC dengan mengubahnya. Bawaan hanya ADMIN.' : 'Diberikan khusus ke user ini.'}</small></div></label>`; }).join('')}</div></div>`;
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
  return `<div class="card" data-fold="izin" data-fsum="${roles.length} role · ${S.roles.katalog.length} izin · matriks centang"><h2>Matriks izin<small>${roles.length} role · ${S.roles.katalog.length} izin</small><span class="sp"></span><button class="btn sm" id="addRole">${ic('add', 's')}Role baru</button></h2>
   <div class="tbl-wrap"><table class="t matrix"><thead><tr><th>Izin</th>${S.roles.roles.map(r => `<th>${esc(roleLabel(r.role))}<div class="dim" style="font-size:12.5px;text-transform:none;letter-spacing:0">${r.jumlahUser} user aktif</div></th>`).join('')}</tr></thead><tbody>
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
   ${L.entri.map(l => `<tr><td class="tnum" style="white-space:nowrap" title="${esc(l.waktu)}">${esc(wkt(l.waktu))}</td><td class="mono">${esc(l.user)}</td><td><span class="pill p-dim">${esc(l.aksi)}</span></td><td>${esc(l.entitas)} <span class="mono" style="font-size:12px">${esc(l.id)}</span></td>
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
/** v5.5.0 (10B): label manusia untuk nama tab database. */
const TAB_LABEL = { _Meta: 'Info versi', Users: 'Akun pengguna', Ref_Role: 'Role & izin', Config: 'Pengaturan', Kontrak: 'Kontrak', KontrakAlias: 'Nomor lama kontrak', Indeks: 'Indeks semua kontrak',
  BAST: 'BAST', RiwayatTahap: 'Riwayat tahap', Kendala: 'Kendala', Ref_Tahap: 'Daftar tahap', Ref_Kendala: 'Daftar kendala', Ref_NilaiPush: 'Nilai Push', Ref_JenisDok: 'Jenis dokumen',
  Ref_UIC: 'Daftar UIC', Ref_Segment: 'Daftar segment', Ref_Populasi: 'Daftar populasi', Ref_DokTagih: 'Dokumen tagih', OrderInternal: 'SO/MI', Target: 'Sheet unit (target)', TargetKolom: 'Kolom sheet unit',
  TargetNilai: 'Terjemahan nilai', Antrian: 'Antrian', JejakSel: 'Jejak sel', Notifikasi: 'Notifikasi', DataUnit: 'Data unit' };
function viewSistem() {
  const I = S.sistem, daftar = I.db.akses || [], akses = daftar.length;
  return `<div class="grid g2 sysg">
   <div class="card" data-fold="s-db" data-fsum="${esc(I.db.nama)} · ${akses} akun · skema v${esc(I.skemaDb)}"><h2>${ic('db', 's')} Database</h2><dl class="kv"><dt>File</dt><dd class="mono">${esc(I.db.nama)}</dd><dt>Pemilik</dt><dd>${esc(I.akunFF) || 'akun FF'}</dd><dt>Akses file</dt><dd>${akses <= 2 ? '<span class="pill p-ok">aman</span>' : '<span class="pill p-crit">terlalu banyak</span>'} <span class="muted" style="font-size:12px">${akses} akun</span>${daftar.filter(x => x !== I.akunFF).length ? `<div class="mono dim" style="font-size:12.5px;margin-top:4px">${daftar.filter(x => x !== I.akunFF).map(esc).join('<br>')}</div>` : ''}</dd><dt>Versi aplikasi</dt><dd>${esc(I.app.versi)} (${esc(I.app.fase)})</dd><dt>Versi skema</dt><dd>v${esc(I.skemaDb)}</dd><dt>Dibuat</dt><dd>${esc(wkt(I.dibuat) || I.dibuat)}</dd></dl></div>
   <div class="card" data-fold="s-sehat" data-fsum="Periksa database, skema, admin, role, config, akses file"><h2>${ic('check', 's')} Pemeriksaan kesehatan<span class="sp"></span><button class="btn sm" id="health">Jalankan</button></h2><div id="hres"><div class="muted" style="font-size:13px">Klik <b>Jalankan</b> untuk memeriksa database, skema, admin, role, config, dan akses file.</div></div></div>
   <div class="card" data-fold="s-arsip" data-fsum="Pemicu ${I.arsip.pemicu ? 'terpasang' : 'belum terpasang'} · terakhir ${esc(I.arsip.terakhir ? wkt(I.arsip.terakhir) : 'belum pernah')}"><h2>${ic('log', 's')} Arsip tahunan ${tip('Kontrak CLOSE lebih dari ' + esc(I.arsip.setelahHari) + ' hari dipindah ke file SKM_ARSIP_&lt;tahun&gt; tiap bulan. Tetap bisa dicari dan dibuka kembali dari menu Kontrak.')}</h2><dl class="kv"><dt>Pemicu bulanan</dt><dd>${I.arsip.pemicu ? '<span class="pill p-ok">terpasang</span> <span class="muted" style="font-size:12px">tanggal 1 tiap bulan ±01.00</span>' : I.arsip.pemicu === null ? '<span class="pill p-crit">izin belum lengkap</span> <span class="muted" style="font-size:12px">jalankan mintaIzin di editor</span>' : '<span class="pill p-warn">belum terpasang</span>'}</dd>
     <dt>Pindah setelah</dt><dd>${esc(I.arsip.setelahHari)} hari sejak CLOSE</dd><dt>Terakhir jalan</dt><dd>${esc(I.arsip.terakhir) || '<span class="muted">belum pernah</span>'}</dd>
     <dt>File arsip & log</dt><dd>${(I.db.files || []).map(f => `<div class="mono" style="font-size:12.5px">${esc(f.nama)} ${f.hilang ? '<span class="pill p-crit">tidak bisa dibuka</span>' : f.akses.length > 2 ? '<span class="pill p-crit">' + f.akses.length + ' akun</span>' : ''}</div>`).join('') || '<span class="muted">belum ada</span>'}</dd></dl>
    ${can('pengaturan.kelola') ? `<div class="row" style="margin-top:12px">${I.arsip.pemicu ? '' : '<button class="btn sm pri" id="arsPemicu">Pasang pemicu arsip</button>'}<button class="btn sm" id="arsJalan">Jalankan pindah arsip sekarang</button></div>` : ''}</div>
   <div id="bkSlot" style="grid-column:1/-1">${viewBackup()}</div>
   ${can('log.semua') ? `<div class="card" data-fold="s-log" data-fsum="Catatan teknis semua aksi, per tahun"><h2>${ic('log', 's')} Log audit ${tip('Semua aksi tetap dicatat (login, perubahan, penolakan izin) di file SKM_LOG_&lt;tahun&gt; sebagai bukti bila diperlukan. Untuk kerja harian, riwayat siapa mengubah apa ada di tab Riwayat setiap kontrak.')}<span class="sp"></span><button class="btn sm" data-go2="log">Buka log audit</button></h2></div>` : ''}
   <div class="card" data-fold="s-tab" data-fsum="${I.db.tabs.length} tab · ${I.db.tabs.reduce((a, t) => a + (Number(t.baris) || 0), 0).toLocaleString('id-ID')} baris data"><h2>Tab di database ${tip('Tab baru ditambahkan otomatis oleh migrasi. Log ada di file SKM_LOG_&lt;tahun&gt;; kontrak lama di SKM_ARSIP_&lt;tahun&gt;.')}</h2><div class="tbl-wrap"><table class="t"><thead><tr><th>Tab</th><th class="num">Baris data</th></tr></thead><tbody>${I.db.tabs.map(t => `<tr><td>${TAB_LABEL[t.tab] ? esc(TAB_LABEL[t.tab]) + ' ' : ''}<span class="mono dim" style="font-size:12px">${esc(t.tab)}</span></td><td class="num">${t.baris}</td></tr>`).join('')}</tbody></table></div></div>
   <div class="card" data-fold="s-mig" data-fsum="${I.riwayat.length ? 'Terakhir v' + esc(I.riwayat[I.riwayat.length - 1].dari) + ' → v' + esc(I.riwayat[I.riwayat.length - 1].ke) + ' · ' + esc(wkt(I.riwayat[I.riwayat.length - 1].waktu)) : 'Belum ada'}"><h2>Riwayat migrasi ${tip('Migrasi hanya menambah tab/kolom, tidak pernah menghapus data.')}</h2><div class="tl">${I.riwayat.slice().reverse().map(e => `<div class="e"><span class="b"></span><span class="w">${esc(e.waktu)}</span><span><b>v${e.dari} → v${e.ke}</b> · ${esc(e.oleh)}<br><span class="muted" style="font-size:12px">${esc(e.langkah.join(' · '))}</span></span></div>`).join('')}</div></div>
   <div class="card" style="grid-column:1/-1" data-fold="s-cfg" data-fsum="${I.config.length} pengaturan"><h2>Config</h2><div class="tbl-wrap"><table class="t"><thead><tr><th>Key</th><th>Nilai</th><th>Arti</th><th></th></tr></thead><tbody>${I.config.map(c => `<tr><td class="mono" style="font-size:12px">${esc(c.key)}</td><td><input class="inp" data-cfg="${esc(c.key)}" value="${esc(c.nilai)}" aria-label="${esc(c.key)}" style="max-width:240px" ${can('pengaturan.kelola') ? '' : 'disabled'}></td><td class="muted" style="font-size:12.5px">${esc(c.ket)}</td><td>${can('pengaturan.kelola') ? `<button class="btn sm" data-cfgsave="${esc(c.key)}">Simpan</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>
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
/** v5.4.0 · toast dengan tombol Batalkan (8 detik). undo() dipanggil sekali bila diklik. */
function toastUndo(m, undo) {
  toast(m);
  const t = document.querySelector('.toast'); if (!t) return;
  const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'tundo'; bt.textContent = 'Batalkan';
  bt.onclick = () => { t.remove(); clearTimeout(toastT); undo(); };
  t.appendChild(bt); t.classList.add('undo');
  clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 8000);
}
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

