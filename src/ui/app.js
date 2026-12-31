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
  perhatian: 'Umur di tahap tidak pernah berhenti: hari terus bertambah selama BAST belum pindah tahap. Batas (per tahap, dan 14 hari untuk kendala) hanya menentukan kapan kontrak muncul di halaman ini.',
  antrian: () => `Nomor kontrak di sheet unit (hanya baris milik FF bila target memakai filter) yang belum ada di SKM masuk ke sini sekali per nomor, setiap SKM mengecek atau menulis ke sheet. <b>Daftarkan</b> langsung membuat kontrak dengan <b>1 BAST di tahap ${esc(labelTahap(KD.tahapPertama(D.ref)))}</b> dan UIC <b>SO-FF</b>; bila UIC di sheet bukan FF, SKM bertanya dulu. Update detil diisi keterangan update terakhir di sheet. Kontrak langsung ikut dikirim ke sheet unit pada penulisan berikutnya.`
};
// v5.5.0 (6B/11K): banner cukup 1 kalimat; penjelasan lengkap di ⓘ
const MENGERTI_PENDEK = { perhatian: 'Kontrak muncul di sini bila terlambat, datanya kurang, atau berbeda dengan sheet unit.', antrian: 'Nomor kontrak milik FF (Unit Fulfillment) di sheet unit yang belum ada di SKM.' };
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
/* v5.10.3 · ANTRE: server sedang dipakai orang lain (kunci belum didapat, belum ada yang ditulis) → kirim ulang sendiri,
   tidak ditolak. Selama menunggu tampil "Menunggu giliran menyimpan…". Berlaku untuk SEMUA aksi yang menyimpan. */
const ANTRE_MAKS = 15;   // ±15 percobaan × (tunggu server s.d. 45 dtk + jeda 1–8 dtk) ≈ 10+ menit
const ANTRE = new Map();
function tandaAntre(id, n, siapa) {
  if (n) ANTRE.set(id, { n, siapa: siapa || '' }); else ANTRE.delete(id);
  let el = document.getElementById('antrePill');
  if (!ANTRE.size) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'antrePill'; el.className = 'antre-pill'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
  const x = [...ANTRE.values()].sort((a, b) => b.n - a.n)[0], jml = ANTRE.size;
  el.innerHTML = `<span class="antre-dot" aria-hidden="true"></span><span><b>Menunggu giliran menyimpan…</b> ${jml > 1 ? jml + ' perubahan antre. ' : ''}Tidak hilang, tidak perlu klik ulang. Biarkan halaman ini terbuka.${x.siapa ? `<small>Sedang dipakai: ${esc(x.siapa)} · percobaan ke-${x.n + 1}</small>` : `<small>Percobaan ke-${x.n + 1}</small>`}</span>`;
}
window.addEventListener('beforeunload', e => { if (ANTRE.size) { e.preventDefault(); e.returnValue = ''; } });
let antreId = 0;
async function call(aksi, payload) {
  const id = ++antreId;
  for (let i = 1; ; i++) {
    try { const d = await callSekali(aksi, payload); tandaAntre(id, 0); return d; }
    catch (e) {
      if (!(e && e.kode === 'SIBUK' && e.antre) || i >= ANTRE_MAKS) { tandaAntre(id, 0); throw e; }
      tandaAntre(id, i, e.siapa);
      await new Promise(r => setTimeout(r, Math.min(8000, 1000 * i) * (window.__jedaAntre ?? 1)));
    }
  }
}
/**
 * v5.16.1: untuk Cek & Update (bisa lama). Sambungan putus ≠ gagal: server biasanya tetap menyelesaikannya, jadi hasilnya diambil lagi.
 * Cek yang tidak pernah sampai ke server diulang sekali. Update TIDAK pernah diulang sendiri.
 */
const PUTUS = {};   // TargetID yang sedang menunggu hasil sesudah sambungan putus (tulisan di halaman Sheet unit)
async function callTahan(aksi, payload) {
  const cek = aksi === 'target.cek', nama = cek ? 'cek' : 'menulis ke sheet', id = payload.id || '';
  const putus = teks => ({ kode: 'PUTUS', pesan: teks });
  const saran = cek ? ' Tidak ada yang ditulis. Klik Cek dulu sekali lagi.' : ' Klik Cek dulu untuk melihat sel yang belum tertulis, baru Tulis ke sheet lagi.';
  let ulang = 0;
  for (let i = 1; ; i++) {
    const _req = (Date.now().toString(36) + Math.random().toString(36).slice(2) + '00000000').slice(0, 20);
    try { return await call(aksi, Object.assign({}, payload, { _req })); }
    catch (e) {
      if (!e || e.kode !== 'JARINGAN') throw e;
      let h; if (id) PUTUS[id] = 1;
      try { h = await tungguHasil(_req); } finally { delete PUTUS[id]; }
      if (h.st === 'SELESAI') { if (h.jwb.ok) return h.jwb.data; if (h.jwb.antre && i < ANTRE_MAKS) continue; throw h.jwb; }
      if (h.st === 'TIDAK_ADA') { if (cek && !ulang++) continue; throw putus('Sambungan ke server putus sebelum ' + nama + ' dimulai' + (cek ? ' (sudah dicoba 2 kali)' : '') + '. Periksa internet atau VPN.' + saran); }
      if (h.st === 'BERHENTI') throw putus(nama + ' tidak selesai di server: lewat batas waktu Google (6 menit).' + (cek ? '' : ' Sebagian sel mungkin sudah tertulis.') + saran);
      throw putus('Internet terputus, hasil ' + nama + ' belum bisa diambil. Sambungkan lagi internetnya.' + (cek ? saran : ' Penulisan mungkin sudah selesai di server.' + saran));
    }
  }
}
async function tungguHasil(req) {
  const t0 = Date.now(); let kosong = 0;
  for (;;) {
    await new Promise(r => setTimeout(r, 4000 * (window.__jedaAntre ?? 1)));
    let h = null; try { h = await callSekali('target.hasil', { req }); } catch (e) { if (!e || e.kode !== 'JARINGAN') throw e; }
    if (h) {
      if (h.st === 'SELESAI') return h;
      if (h.st === 'JALAN') { kosong = 0; if (h.umur > 390000) return { st: 'BERHENTI' }; }
      else if (++kosong >= 3) return h;
    } else if (Date.now() - t0 > 420000 * (window.__jedaAntre ?? 1)) return { st: 'PUTUS' };
  }
}
function callSekali(aksi, payload) {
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
  S.loginErr = { msg: pesan || 'Sesi Anda berakhir. Silakan masuk lagi.', kind: 'info' };   // v5.7.0: teks biasa (ditulis lewat textContent)
  go('login');
}

async function keluar() {
  const yakin = teks => tanya('Tetap keluar?', teks, 'Tetap keluar', 'Batal');
  if (D.antre.length && !(await yakin(D.antre.length + ' perubahan belum tersimpan dan akan hilang.'))) return;
  if (S.roleDraft && !(await yakin('Centang di Peran & izin belum disimpan dan akan hilang.'))) return;
  if (drafBelum()) {   // v5.16.0: draft dikirim dulu selagi masih masuk
    const W = S.wz || Object.values(DRAF_LOKAL)[0], me = S.me;
    const ok = await Promise.race([drafKirim(W), new Promise(r => setTimeout(r, 10000))]);
    if (S.me !== me) return;
    if (!ok && drafBelum() && !(await yakin('Draft sheet unit belum tersimpan dan akan hilang.'))) return;
  }
  call('logout').catch(() => {}); resetData(); S.notif = null; S.notifSeq = -1; S.notifBuka = false; renderNotif(); S.su = {}; S.sr = null; S.ada = null; S.adaTeks = ''; S.me = null; S.token = null; store.set('skm-token', null); S.loginErr = null; go('login');
}
function resetData() {
  drafLupakan();
  clearTimeout(tarikT); closeDrawer(true); closeKForm();
  Object.assign(D, { siap: false, memuat: null, awal: null, seq: 0, base: {}, view: {}, antre: [], kirim: false, flash: {} });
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
    S.app = b.app; S.katalog = b.katalog; LoginPiknik.atur(b.piknik);
    if (!b.siap) { if (ld) ld.batal(); renderBelumSetup(); return; }
    S.me = b.user || null;
    if (!S.me && S.token) { S.token = null; store.set('skm-token', null); }
    if (S.me) { pakaiPref(b.pref); S.draf = b.draf || []; }
    if (ld && S.me) ld.halo(S.me.nama);
    if (ld) ld.langkah(2);
    if (b.data) muatData(false, b.data);
    if (b.notif) { S.notif = b.notif; S.notifSeq = b.notif.seq; }
    if (b.dash7) S.dash7 = b.dash7;
    go(S.me ? (S.me.wajibGanti ? 'ganti' : 'beranda') : 'login');
    if (ld) { if (S.me && !D.siap && !S.me.wajibGanti && can('kontrak.lihat')) ld.batal(); else if (S.me) ld.selesai(); else ld.batal(); }
    mulaiData();
  } catch (e) { if (ld) ld.batal(); renderFatal(e.pesan || String(e)); }
}
function go(page) { if (S.page === 'wizard' && page !== 'wizard' && S.wz) drafTinggal(); S.page = page; closeMenu(); closeDrawer(true); render(); window.scrollTo(0, 0); }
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
  beranda: { title: () => salam() + ', ' + sapaan(S.me), crumb: () => new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) },
  perhatian: { title: () => 'Perlu Perhatian', crumb: 'Daftar kerja · hilang sendiri saat beres', izin: 'kontrak.lihat', info: 'perhatian' },
  kontrak: { title: () => 'Kontrak', crumb: () => D.siap ? semuaKontrak().filter(b => !KD.bool(b.k.Arsip)).length.toLocaleString('id-ID') + ' kontrak aktif · kontrak lama di arsip ikut dicari' : 'Memuat data aktif…', izin: 'kontrak.lihat' },
  upload: { title: () => 'Upload Excel', crumb: 'Kontrak · tambah banyak kontrak sekaligus', izin: 'kontrak.import', nav: 'kontrak' },
  import: { title: () => 'Import data lama', crumb: 'Kontrak · sheet FF format lama → SKM', izin: 'kontrak.import', nav: 'kontrak' },
  pengaturan: { title: () => 'Tahap & aturan', crumb: 'Tahap, kendala, referensi, nama customer, pengaturan', izin: 'pengaturan.kelola' },
  users: { title: () => 'Pengguna', crumb: 'Akun tim SI', izin: 'user.kelola' },
  role: { title: () => 'Peran & izin', crumb: 'Siapa boleh melakukan apa', izin: 'user.kelola' },
  sistem: { title: () => 'Sistem', crumb: 'Database, skema, dan kesehatan aplikasi', izin: 'user.kelola' },
  laporan: { title: () => 'Laporan', crumb: 'Pengurusan kontrak per periode', izin: 'export' },
  antrian: { title: () => 'Antrean', crumb: 'Kontrak baru dari sheet unit', izin: 'kontrak.lihat', info: 'antrian' },
  gsheet: { title: () => 'Sheet unit', crumb: 'Google Sheet milik unit · cek dulu, lalu tulis', izin: 'sinkron.jalankan', ket: 'Setiap sheet unit memasang script penerima SKM sekali, oleh pemilik sheetnya. SKM hanya menulis kolom milik FF yang dipetakan, mengikuti judul kolom (bukan hurufnya), dan membatalkan seluruh tab bila judul atau urutan baris berubah.' },
  wizard: { title: () => S.wz && S.wz.edit ? 'Ubah target' : 'Tambah target', crumb: 'Sheet unit', izin: 'target.kelola', nav: 'gsheet' },
  log: { title: () => 'Log audit', crumb: 'Siapa melakukan apa, dan kapan', izin: 'log.semua', nav: 'sistem' }
};
const SOON = [];
/** v5.5.0 (11E/11F): label pendek bottom nav HP; salam pendek di HP (nama disembunyikan). */
// v5.6.1: label pendek di bawah ikon menu kiri saat tertutup (nama lengkap muncul saat kursor di ikon)
const MENU_PENDEK = { beranda: 'Beranda', kontrak: 'Kontrak', perhatian: 'Perhatian', antrian: 'Antrean', laporan: 'Laporan', gsheet: 'Sheet unit', pengaturan: 'Aturan', users: 'Pengguna', role: 'Peran', sistem: 'Sistem' };   // v5.12.0 (3.3)
const BNAV_PENDEK = { beranda: 'Beranda', kontrak: 'Kontrak', perhatian: 'Perhatian', laporan: 'Laporan' };
function judulHp(title) { const sl = salam() + ', '; return String(title).indexOf(sl) === 0 ? esc(salam()) + `<span class="hpx">, ${esc(String(title).slice(sl.length))}</span>` : esc(title); }
/** v5.7.2: sapaan Beranda: Admin/MASTER + Alias PIC (tanpa alias → nama); Viewer → Senior */
function sapaan(u) { const n = (u.alias || '').trim() || u.nama; return u.role === 'ADMIN' ? 'Admin ' + n : u.role === 'STAFF' ? 'MASTER ' + n : u.role === 'VIEWER' ? 'Senior' : n; }
function salam() { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 19 ? 'Selamat sore' : 'Selamat malam'; }

function render() {
  const root = document.getElementById('root');
  if (S.page === 'login' || !S.me) { bukaLogin(root); return; }
  tutupKucingGanti(); Lumos.tutup();   // v5.7.0: halaman login ditutup → gerak, WebGL & dengkur berhenti
  if (S.page === 'ganti' || S.me.wajibGanti) { S.page = 'ganti'; root.innerHTML = viewGanti(); bindGanti(); return; }
  const P = PAGES[S.page] || PAGES.beranda;
  if (S.page === 'beranda' || S.page === 'perhatian') siapkanLingkup();
  root.innerHTML = shell(P.title(), typeof P.crumb === 'function' ? P.crumb() : P.crumb, P.info && S.ux['m:' + P.info] ? mengertiTeks(P.info) : P.ket || '');
  bindShell(); kepalaLekat();
  loadPage(S.page);
  turOtomatis();
}
/** v5.7.3: kepala halaman terkunci: tinggi kepala → --toph (tab halaman menempel di bawahnya); bayangan tipis saat isi sudah digulir */
let kepalaRO = null;
function kepalaLekat() {
  const t = document.querySelector('.main>.top'); if (!t) return;
  const ukur = () => { document.documentElement.style.setProperty('--toph', t.offsetHeight + 'px'); t.classList.toggle('lekat', window.scrollY > 4); };
  if (kepalaRO) kepalaRO.disconnect();
  if (window.ResizeObserver) { kepalaRO = new ResizeObserver(ukur); kepalaRO.observe(t); }
  ukur();
}
window.addEventListener('scroll', () => { const t = document.querySelector('.main>.top'); if (t) t.classList.toggle('lekat', window.scrollY > 4); }, { passive: true });
async function loadPage(page) { try { await muatHalaman(page); } finally { if (typeof kartuKenal === 'function') kartuKenal(page); } }
async function muatHalaman(page) {
  const c = document.getElementById('content');
  const show = html => {
    if (S.page !== page || !c.isConnected) return;
    c.innerHTML = html; [...c.children].forEach((el, i) => el.style.setProperty('--i', i));
    if (!REDUCED) { c.classList.add('enter'); setTimeout(() => c.classList.remove('enter'), 1400); }
  };
  try {
    // halaman yang dibangun dari data di browser: cek izin di sini (aksi simpannya tetap dicek server)
    const P = PAGES[page] || {};
    if (P.izin && !can(P.izin) && ['kontrak', 'perhatian', 'upload', 'import', 'pengaturan', 'wizard', 'laporan'].indexOf(page) >= 0) { show(viewDenied('Halaman ini butuh izin: ' + labelIzin(P.izin) + '.').replace(' Kejadian ini tercatat di Log.', '')); return; }
    if (page === 'beranda') { show(viewDash()); bindDash(); hitungNaik(); return; }
    if (page === 'perhatian') { show(viewPerhatian()); bindPerhatian(); return; }
    if (page === 'antrian') { if (S.antr) { show(viewAntrian()); bindAntrian(); } else c.innerHTML = '<div class="loading"><div class="spinner"></div>Memuat Antrean…</div>'; await muatAntrian(); if (S.page === 'antrian') { show(viewAntrian()); bindAntrian(); } return; }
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
    else if (page === 'role') await latar('roles', 'roles.list', {}, viewRole, bindRole, () => {});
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
  const L = [['beranda', 'Beranda', 'dash']];
  if (can('kontrak.lihat')) L.push(['kontrak', 'Kontrak', 'doc'], ['perhatian', 'Perlu Perhatian', 'warn', 1], ['antrian', 'Antrean', 'inbox', 1]);
  if (can('export')) L.push(['laporan', 'Laporan', 'chart']);
  if (can('sinkron.jalankan')) L.push(['gsheet', 'Sheet unit', 'sync']);
  if (can('user.kelola') || can('pengaturan.kelola')) {
    L.push('Pengaturan');
    if (can('pengaturan.kelola')) L.push(['pengaturan', 'Tahap & aturan', 'tune']);
    if (can('user.kelola')) L.push(['users', 'Pengguna', 'users'], ['role', 'Peran & izin', 'shield'], ['sistem', 'Sistem', 'db']);
  }
  return L;
}
// v5.5.0 (3E): ikon = mode TUJUAN
const temaIc = () => ic(S.theme === 'dark' ? 'sun' : 'moon');
const temaJudul = () => S.theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap';
function shell(title, crumb, info) {
  const navOn = (PAGES[S.page] || {}).nav || S.page;
  const a = ([h, l, i, cnt]) => `<a href="#" data-go="${h}" aria-label="${l}" class="${navOn === h ? 'on' : ''}">${ic(i)}<span class="lbl">${l}</span><small class="sl" aria-hidden="true">${MENU_PENDEK[h] || l}</small>${cnt ? `<span class="cnt" data-cnt="${h}" hidden></span>` : h === 'gsheet' ? '<span class="drdot" data-cnt="draf" role="img" aria-label="ada draft" title="Ada draft yang belum selesai" hidden></span>' : ''}</a>`;
  const bn = [['beranda', 'Beranda', 'dash']].concat(can('kontrak.lihat') ? [['kontrak', 'Kontrak', 'doc'], ['perhatian', 'Perlu Perhatian', 'warn']] : [], can('export') ? [['laporan', 'Laporan', 'chart']] : []);
  return `<div class="app"><div class="shell">
   <aside class="side ${S.lock ? 'locked open' : railHov ? 'open' : ''}" id="side"><div class="rail" id="rail">
    <button type="button" class="brand" id="railLogo" aria-controls="side" aria-expanded="false" title="Buka menu">${logo('var(--rail)')}<div><b>${esc(S.app.nama)}</b><small>${SUBJUDUL}</small></div></button>
    <nav class="nav">${menuList().map(m => typeof m === 'string' ? `<div class="sec"><span>${m}</span></div>` : a(m)).join('')}</nav>
    <div class="rfoot">
     <button class="nb" id="turBtn" aria-label="Tur kenalan SKM">${ic('help')}<span class="lbl">Tur kenalan SKM</span><small class="sl" aria-hidden="true">Tur</small></button>
     <button class="nb lock ${S.lock ? 'on' : ''}" id="lockBtn" title="${S.lock ? 'Lepas kunci: menu jadi ikon' : 'Kunci menu terbuka'}">${ic(S.lock ? 'pinf' : 'pin')}<span class="lbl">${S.lock ? 'Lepas kunci menu' : 'Kunci menu terbuka'}</span><small class="sl" aria-hidden="true">Kunci</small></button>
     <button class="nb" id="outBtn" aria-label="Keluar">${ic('out')}<span class="lbl">Keluar</span><small class="sl" aria-hidden="true">Keluar</small></button>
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
      <button class="me" id="meBtn">${avatarOf(S.me)}<span class="nm">${esc(roleLabel(S.me.role))} · ${esc((S.me.alias || '').trim() || S.me.nama)}</span></button>
     </div>
    </header>
    <main class="content" id="content"></main>
   </div></div>
   <nav class="bnav" id="bnav" aria-label="Menu">${bn.map(([h, l, i]) => `<button data-bgo="${h}" aria-label="${l}" title="${l}" class="${navOn === h ? 'on' : ''}">${ic(i)}${h === 'perhatian' ? '<span class="bbadge" data-cnt="perhatian" hidden></span>' : ''}<small>${BNAV_PENDEK[h] || l}</small></button>`).join('')}<button data-bgo="lain" aria-label="Menu lain" title="Menu lain" class="${bn.some(x => x[0] === navOn) ? '' : 'on'}">${ic('grid')}<small>Lainnya</small></button></nav>
  </div>`;
}
/** v5.13.1: laptop pendek (768 px atau kurang): menu bawah dulu terpotong tanpa tanda. Posisi gulir diingat, menu aktif digulir ke layar, ujungnya memudar bila masih ada menu lain. */
let navGulir = 0;
function navLekat() {
  const n = document.querySelector('#rail .nav'); if (!n) return;
  const tanda = () => { navGulir = n.scrollTop; n.classList.toggle('adaatas', n.scrollTop > 3); n.classList.toggle('adabawah', n.scrollHeight - n.clientHeight - n.scrollTop > 3); };
  n.scrollTop = navGulir;
  const on = n.querySelector('a.on');
  if (on) { const a = on.offsetTop - 26, b = on.offsetTop + on.offsetHeight + 26; if (a < n.scrollTop) n.scrollTop = a; else if (b > n.scrollTop + n.clientHeight) n.scrollTop = b - n.clientHeight; }
  n.addEventListener('scroll', tanda, { passive: true }); tanda();
}
window.addEventListener('resize', () => { const n = document.querySelector('#rail .nav'); if (n) n.dispatchEvent(new Event('scroll')); });
let railHov = false;   // v5.6.1: menu terbuka karena logo diklik (bukan hover). Disimpan di luar elemen: tetap terbuka saat shell digambar ulang.
function sideState() {
  const side = $('#side'); if (!side) return;
  side.classList.toggle('locked', S.lock); side.classList.toggle('open', S.lock || railHov);
  const b = $('#railLogo'); if (b) { const o = S.lock || railHov; b.setAttribute('aria-expanded', o); b.title = S.lock ? 'Menu dikunci terbuka' : o ? 'Tutup menu' : 'Buka menu'; }
  const n = side.querySelector('.nav'); if (n) n.dispatchEvent(new Event('scroll'));   // tinggi menu buka/tutup beda → tanda "masih ada menu" dihitung ulang
}
function railBukaTutup(buka) { railHov = buka === undefined ? !railHov : !!buka; sideState(); }
function diRail(t) { const r = $('#rail'); return !!(r && t && r.contains(t)); }
// klik di luar menu: menu yang dibuka lewat logo menutup lagi
document.addEventListener('pointerdown', e => { if (railHov && !S.lock && !diRail(e.target)) railBukaTutup(false); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && railHov && !S.lock) railBukaTutup(false); });
// v5.4.1: drawer terbuka (desktop) → roda mouse di luar isi drawer (kepala, latar gelap) tidak menggulir halaman di belakang
document.addEventListener('wheel', e => {
  if (innerWidth <= 760 || !e.target.closest) return;
  const w = e.target.closest('.dwrap'); if (w && !e.target.closest('.dbody')) e.preventDefault();
}, { passive: false });
function bindShell() {
  const rail = $('#rail');
  $('#railLogo').onclick = () => { if (!S.lock) railBukaTutup(); };
  rail.addEventListener('focusout', e => { if (rail.isConnected && e.relatedTarget && !rail.contains(e.relatedTarget) && railHov) railBukaTutup(false); });
  sideState(); navLekat();
  $('#lockBtn').onclick = () => {
    S.lock = !S.lock; simpanPref();
    const b = $('#lockBtn'); b.classList.toggle('on', S.lock); b.title = S.lock ? 'Lepas kunci: menu jadi ikon' : 'Kunci menu terbuka';
    b.innerHTML = `${ic(S.lock ? 'pinf' : 'pin')}<span class="lbl">${S.lock ? 'Lepas kunci menu' : 'Kunci menu terbuka'}</span><small class="sl" aria-hidden="true">Kunci</small>`;
    railHov = false; sideState(); toast(S.lock ? 'Menu dikunci terbuka: ikon + nama selalu tampil.' : 'Kunci dilepas: menu jadi ikon. Klik logo untuk membuka.');
  };
  $('#outBtn').onclick = () => keluar();
  $('#turBtn').onclick = () => { railHov = false; if (!S.lock) sideState(); turMulai(true); };
  $('#themeBtn').onclick = e => gantiTema(e);
  $('#bellBtn').onclick = bukaTutupNotif; if (!S.notif) muatNotif(); else perbaruiBell();
  $('#syncChip').onclick = infoSync; syncChip();
  if ($('#palBtn')) $('#palBtn').onclick = e => { e.stopPropagation(); openPalette(); };
  perbaruiBadge();
  $$('[data-go]').forEach(a => a.onclick = e => { e.preventDefault(); railHov = false; go(a.dataset.go); });
  $$('[data-bgo]').forEach(b => b.onclick = () => b.dataset.bgo === 'lain' ? menuLain() : go(b.dataset.bgo));
  $('#meBtn').onclick = () => modal(esc(roleLabel(S.me.role)) + ' · ' + esc(S.me.nama),
    `<dl class="kv"><dt>Username</dt><dd class="mono">${esc(S.me.username)}</dd><dt>Alias PIC</dt><dd>${esc(S.me.alias) || '—'}</dd><dt>Sesi</dt><dd>berakhir setelah ${S.app.sesiJam} jam tanpa aktivitas</dd><dt>Tampilan</dt><dd>${S.theme === 'dark' ? 'Gelap' : 'Terang'} · menu ${S.lock ? 'dikunci' : 'ikon'} (tersimpan di akun ini)</dd></dl>`,
    [{ l: 'Keluar', fn: () => keluar() }, { l: 'Ganti password', fn: () => { S.pw1 = S.pw2 = S.pwLama = ''; S.gantiErr = ''; go('ganti'); } },
     { l: 'Tutup', pri: true }]);   // v5.14.0 (5H): Enter hanya menutup jendela
}
/** HP: semua menu + tema + keluar dalam lembar bawah. */
function menuLain() {
  const d = document.createElement('div'); d.className = 'msheet';
  const navOn = (PAGES[S.page] || {}).nav || S.page;
  d.innerHTML = `<div class="bk"></div><div class="bd" role="dialog" aria-label="Menu"><span class="grab"></span>
   <div class="brand" style="display:flex;gap:12px;align-items:center;padding:4px 8px 10px">${logo('var(--card)')}<div><b>${esc(S.app.nama)}</b><small>${SUBJUDUL} · v${esc(S.app.versi)}</small></div></div>
   ${menuList().map(m => typeof m === 'string' ? `<div class="sec" style="padding:0 17px"><span style="opacity:1">${m}</span></div>` : `<button class="nb ${navOn === m[0] ? 'on' : ''}" data-mgo="${m[0]}" style="${navOn === m[0] ? 'background:var(--c2);color:var(--c2ink)' : ''}">${ic(m[2])}<span class="lbl" style="opacity:1">${m[1]}</span>${m[0] === 'gsheet' && daftarDraf().length ? '<span class="drdot" role="img" aria-label="ada draft"></span>' : ''}</button>`).join('')}
   <div class="rfoot"><button class="nb" data-mtur>${ic('help')}<span class="lbl" style="opacity:1">Tur kenalan SKM</span></button><button class="nb" data-mtema>${temaIc()}<span class="lbl" style="opacity:1">${S.theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}</span></button><button class="nb" data-mout>${ic('out')}<span class="lbl" style="opacity:1">Keluar</span></button></div></div>`;
  document.getElementById('overlay-root').appendChild(d);
  const tutup = () => d.remove();
  d.querySelector('.bk').onclick = tutup;
  d.querySelectorAll('[data-mgo]').forEach(b => b.onclick = () => { tutup(); go(b.dataset.mgo); });
  d.querySelector('[data-mtur]').onclick = () => { tutup(); turMulai(true); };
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

/* ---------------- login & ganti password ---------------- */
const layarHP = () => matchMedia('(max-width:760px)').matches;
/* v5.14.0 · halaman Ganti password memakai kucing yang sama dengan login (pentas-tinta.js). Menutup mata saat password diketik. */
let kucingG = null;
const panggung = () => `<div class="lgn-stage" id="gpentas"><div class="lgn-brand">${logo('#101B29')}<div>${esc(S.app.nama)}<small>${SUBJUDUL}</small></div></div></div>`;
function mulaiKucingGanti() {
  const w = document.getElementById('gpentas'), f = document.getElementById('gform');
  const P = kucingG = PentasKucing.buka(w, { hp: layarHP, tenang: REDUCED });
  const mood = () => { if (kucingG === P) P.mood(f.contains(document.activeElement) && document.activeElement.matches('input') ? 'malu' : 'diam'); };
  f.addEventListener('focusin', mood); f.addEventListener('focusout', () => setTimeout(mood, 60));
  w.addEventListener('pointermove', e => { w.style.cursor = P.elus(e.clientX, e.clientY, false) ? 'grab' : ''; });
  w.addEventListener('pointerdown', e => P.elus(e.clientX, e.clientY, true));
  if (S.gantiErr) { P.mood('sedih'); setTimeout(mood, REDUCED ? 0 : 2600); } else mood();
}
function tutupKucingGanti() { if (kucingG) { kucingG.tutup(); kucingG = null; } }
addEventListener('pointermove', e => { if (kucingG) kucingG.lihat(e.clientX, e.clientY); }, { passive: true });
addEventListener('resize', () => { if (kucingG) kucingG.ukur(); });
/* v5.7.0 · login dua mode (tongkat & kucing), mesin di src/ui/login.js. Selalu gelap; setelah masuk ikut tema akun. */
async function masukServer(u, p, tunggu) {
  for (let i = 0; ; i++) {   // v5.5.1: server sibuk → coba ulang sendiri 2× (tanpa pesan merah dulu)
    try { return Object.assign({ ok: true }, await call('login', { username: u, password: p })); }
    catch (e) {
      if (e.kode !== 'SIBUK' || i >= 2) return { ok: false, pesan: e.pesan || String(e), kind: e.kode === 'TERKUNCI' || e.kode === 'AKUN_NONAKTIF' ? 'crit' : 'warn' };
      tunggu('Menunggu server…'); await new Promise(res => setTimeout(res, 2500));
    }
  }
}
/** v5.14.0: server sudah bilang berhasil → data diambil selama cahaya menulis sapaan / kucing loncat, jadi tidak menambah waktu tunggu. */
function siapkanData(r) {
  if (r.user.wajibGanti || (r.user.izin || []).indexOf('kontrak.lihat') < 0) return;
  S.token = r.token; D.awal = call('data.muat'); D.awal.catch(() => {});
}
function selesaiMasuk(r) {
  S.token = r.token; store.set('skm-token', r.token); S.me = r.user; S.app = r.app; S.katalog = r.katalog; S.loginErr = null;
  S.pw1 = S.pw2 = S.pwLama = ''; S.gantiErr = '';
  S.draf = r.draf || []; pakaiPref(r.pref);   // tema akun DULU, baru layar memuat & halaman
  go(r.user.wajibGanti ? 'ganti' : 'beranda');
  mulaiData();
}
function bukaLogin(root) {
  tutupKucingGanti();
  const e = S.loginErr; S.loginErr = null;
  root.innerHTML = Lumos.html({ nama: S.app.nama, sub: SUBJUDUL, versi: S.app.versi, info: !!(e && e.kind === 'info') });
  Lumos.buka(root.firstElementChild, { login: masukServer, siap: siapkanData, selesai: selesaiMasuk, pesan: e });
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
  mulaiKucingGanti();
  const upd = () => {
    S.pw1 = $('#pw1').value; S.pw2 = $('#pw2').value; if ($('#pw0')) S.pwLama = $('#pw0').value;
    $('#rules').innerHTML = rulesHtml(); $('#gsave').disabled = !pwRules().every(x => x[0]);
  };
  ['pw0', 'pw1', 'pw2'].forEach(id => { const el = document.getElementById(id); if (el) el.oninput = upd; });
  fokusAwal(() => $('#pw0') || $('#pw1'), 50);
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
const ROLE_META = { ADMIN: ['shield', 'Akses penuh'], STAFF: ['person', 'Isi & kelola'], VIEWER: ['eye', 'Hanya melihat'] };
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
  { const b = document.getElementById('cpw'); if (b) b.onclick = () => copyText(pw, 'Password sementara disalin.', document.getElementById('tpw')); }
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
    let t = sel.findIndex(td => { const l = td.dataset.l; return l && l !== '#' && l !== 'Urutan' && !td.querySelector('.kdm'); }); if (t < 0) t = 0;
    sel.forEach((td, i) => { if (i < t) td.classList.add('lead'); });
    if (t > 0 && sel[0].dataset.l === 'Urutan') tr.classList.add('urut');   // v5.7.4: kode di kiri, panah di kanannya (CSS HP)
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
  modal(e.kode === 'ADMIN_TERAKHIR' || e.kode === 'IZIN_DITOLAK' || e.kode === 'PUNYA_RIWAYAT' ? 'Ditolak server' : e.kode === 'PUTUS' || e.kode === 'JARINGAN' ? 'Sambungan putus' : 'Gagal', `<div class="note crit">${ic('shield', 's')}<span class="tx">${esc(e.pesan || String(e))}</span></div>`, [{ l: 'Mengerti', pri: true }]);
}
function confirmDelete(u) {
  modal('Hapus user?', `<div class="row" style="flex-wrap:nowrap;gap:14px">${ava(u, 44)}<div><b>${esc(u.nama)}</b><div class="mono dim">${esc(u.username)}</div></div></div><div class="muted">User ini belum pernah login atau melakukan aksi apa pun, jadi aman dihapus. Pembuatan dan penghapusannya tetap tercatat di Log.</div>`,
    [{ l: 'Batal' }, { l: 'Hapus', pri: true, bhy: 1, fn: () => { closeSheet(true); simple('users.hapus', { username: u.username }, `User ${u.username} dihapus.`); } }]);
}

/* panel tambah/ubah user */
function openUserSheet(u, opt) {
  opt = opt || {};
  S.form = u ? { username: u.username, nama: u.nama, alias: u.alias, role: u.role, aktif: u.aktif, pwOn: !!opt.reset, pwMode: 'acak', pwTyped: '', pwShow: false, version: u.version, ekstra: (u.izinTambahan || []).slice() }
             : { username: '', nama: '', alias: '', role: 'STAFF', aktif: true, pwOn: true, pwMode: 'acak', pwTyped: '', pwShow: false, ekstra: [] };
  S.formOrig = u || null; S.formErr = ''; renderSheet(true);
  fokusAwal(opt.reset ? '#sheet-root [data-pwmode="acak"]' : u ? '#fn' : '#fu', 80);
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
    return `<label class="swrow" style="cursor:${dariRole ? 'default' : 'pointer'}"><input type="checkbox" class="chk" data-ekstra="${esc(p)}" ${on ? 'checked' : ''} ${dariRole ? 'disabled' : ''}><div style="flex:1"><b>${esc(labelIzin(p))}</b> ${tip('Kode izin: <span class="mono">' + esc(p) + '</span>')}<small>${dariRole ? 'Sudah termasuk role ' + esc(S.form.role) + '.' : p === 'kontrak.import' ? 'Menambah banyak kontrak sekaligus dari file (Upload Excel & Import data lama). Bawaan hanya ADMIN.' : p === 'pic.atur' ? 'Memilih PIC kontrak (detail & centang), dan mengambil kontrak tanpa PIC dengan mengubahnya. Bawaan hanya ADMIN.' : 'Diberikan khusus ke user ini.'}</small></div></label>`; }).join('')}</div></div>`;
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
/** v5.16.0 (5A): centang yang belum disimpan tetap ada saat pindah menu. Izin di server berubah selama ditinggal → hanya perubahan milik sendiri yang dibawa. Hasil: jumlah perubahan. */
function rapikanRole() {
  if (!S.roleDraft) return 0;
  const kini = S.roles.roles, dasar = S.roleDasar || {}, baru = {}; let n = 0;
  kini.forEach(r => {
    const l = dasar[r.role] || r.izin, m = S.roleDraft[r.role] || l, izin = new Set(r.izin);
    m.forEach(p => { if (l.indexOf(p) < 0) izin.add(p); }); l.forEach(p => { if (m.indexOf(p) < 0) izin.delete(p); });
    baru[r.role] = [...izin]; n += baru[r.role].filter(p => r.izin.indexOf(p) < 0).length + r.izin.filter(p => !izin.has(p)).length;
  });
  S.roleDraft = n ? baru : null; S.roleDasar = n ? kini.reduce((o, r) => { o[r.role] = r.izin.slice(); return o; }, {}) : null;
  return n;
}
function viewRole() {
  const nUbah = rapikanRole(), base = {}; S.roles.roles.forEach(r => { base[r.role] = r.izin; });
  const R = S.roleDraft || base, roles = Object.keys(base), dirty = !!S.roleDraft;
  return `<div class="card" data-fold="izin" data-fsum="${roles.length} role · ${S.roles.katalog.length} izin · centang = boleh"><h2>Siapa boleh melakukan apa<small>${roles.length} role · ${S.roles.katalog.length} izin</small><span class="sp"></span><button class="btn sm" id="addRole">${ic('add', 's')}Role baru</button></h2>
   <div class="tbl-wrap"><table class="t matrix"><thead><tr><th>Izin</th>${S.roles.roles.map(r => `<th>${esc(roleLabel(r.role))}<div class="dim" style="font-size:12.5px;text-transform:none;letter-spacing:0">${r.jumlahUser} user aktif</div></th>`).join('')}</tr></thead><tbody>
   ${S.roles.katalog.map(([p, d]) => `<tr><td><b class="izn">${esc(d)}</b> ${tip('Kode izin: <span class="mono">' + esc(p) + '</span>')}</td>${roles.map(r => { const on = R[r].indexOf(p) >= 0, orig = base[r].indexOf(p) >= 0; return `<td style="${dirty && on !== orig ? 'background:var(--accent-bg)' : ''}"><input type="checkbox" class="chk" data-perm="${esc(r)}|${p}" aria-label="${esc(roleLabel(r))}: ${esc(d)}" ${on ? 'checked' : ''}></td>`; }).join('')}</tr>`).join('')}
   </tbody></table></div>
   ${dirty ? `<div class="bulk" style="margin-top:14px"><b>${nUbah} perubahan belum disimpan</b><span class="sp"></span><button class="btn sm" id="roleCancel">Batal</button><button class="btn sm pri" id="roleSave">Simpan izin</button></div>` : ''}
  </div>
  <div class="note info">${ic('shield', 's')}<span class="tx">Setiap permintaan dicek izinnya di server, bukan hanya disembunyikan di layar. Permintaan tanpa izin ditolak dan tercatat di Log. Perubahan izin berlaku pada permintaan berikutnya setiap user, tanpa login ulang.</span></div>`;
}
function rerenderRole() { const c = document.getElementById('content'); c.innerHTML = viewRole(); bindRole(); }
function bindRole() {
  $$('[data-perm]').forEach(c => c.onchange = () => {
    const [role, p] = c.dataset.perm.split('|');
    if (!S.roleDraft) { S.roleDraft = {}; S.roleDasar = {}; S.roles.roles.forEach(r => { S.roleDraft[r.role] = r.izin.slice(); S.roleDasar[r.role] = r.izin.slice(); }); }
    S.roleDraft[role] = S.roleDraft[role].filter(x => x !== p).concat(c.checked ? [p] : []);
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
      call('roles.buat', { nama, salinDari: dari }).then(r => { toast(`Role ${r.role} dibuat. Atur izinnya di tabel.`); S.roles = r.daftar; rerenderRole(); }).catch(modalGagal);
    } }]);
}

/* ---------------- log ---------------- */
/* v5.14.0 (5G): log dibaca sebagai kalimat, sama dengan tab Riwayat di detail kontrak. Kode aslinya tampil saat kursor di kalimat, dan tetap dipakai di file export. */
const HASIL_LOG = { BERHASIL: ['p-ok', 'Berhasil'], GAGAL: ['p-crit', 'Gagal'], DITOLAK: ['p-warn', 'Ditolak'] };
const LABEL_AKSI = { BUAT_KONTRAK: 'Membuat kontrak', BUAT_BAST: 'Membuat BAST', UBAH_TAHAP: 'Memindah tahap', UBAH_BAST: 'Mengubah BAST', REOPEN: 'Membuka kembali BAST', ATUR_PIC: 'Mengatur PIC', ATUR_UIC: 'Mengubah UIC', UPDATE_DETIL: 'Menulis Update detil', UBAH_KONTRAK: 'Mengubah kontrak',
  BUKA_KENDALA: 'Membuka kendala', TUTUP_KENDALA: 'Menutup kendala', TAMBAH_ORDER: 'Menambah SO/MI', UBAH_ORDER: 'Mengubah SO/MI', HAPUS_ORDER: 'Menghapus SO/MI', ARSIP_KONTRAK: 'Arsip kontrak', TAMBAH_ALIAS: 'Mencatat nomor lain', VERIFIKASI: 'Verifikasi kontrak', REOPEN_DARI_ARSIP: 'Membuka kontrak dari arsip', PUTUS_NOTIF: 'Memutuskan notifikasi',
  BAKU_CUSTOMER: 'Nama baku customer', UBAH_NAMA_BAKU: 'Mengubah nama baku', ADENDUM: 'Mencatat adendum', GANTI_KONTRAK: 'Mengganti kontrak', LEPAS_GANTI: 'Melepas kontrak pengganti', GABUNG_GRUP: 'Masuk kelompok BAKD / Eksepsi', TAUT_PRECEDING: 'Menautkan preceding', KELUAR_GRUP: 'Keluar dari kelompok', IKUT_INDUK: 'Ikut kontrak induk', LOGIN: 'Masuk ke SKM', LOGOUT: 'Keluar dari SKM', AKUN_TERKUNCI: 'Akun terkunci', IZIN_DITOLAK: 'Izin ditolak',
  GANTI_PASSWORD: 'Mengganti password', RESET_PASSWORD: 'Mereset password', BUKA_KUNCI: 'Membuka kunci akun', BUAT_USER: 'Membuat akun', UBAH_USER: 'Mengubah akun', HAPUS_USER: 'Menghapus akun', AKTIFKAN_USER: 'Mengaktifkan akun', NONAKTIFKAN_USER: 'Menonaktifkan akun', BUAT_ROLE: 'Membuat peran', UBAH_IZIN: 'Mengubah izin',
  DAFTAR_ANTRIAN: 'Mendaftarkan dari Antrean', ABAIKAN_ANTRIAN: 'Mengabaikan nomor Antrean', ANTRIAN_BEDA: 'Menandai nomor beda', BUKA_ANTRIAN: 'Mengembalikan ke Antrean', UPLOAD_EXCEL: 'Upload Excel', IMPORT_DATA_LAMA: 'Import data lama', EXPORT: 'Mengunduh data', LAPORAN: 'Membuat laporan', BACKUP: 'Backup database', PULIHKAN_BACKUP: 'Memulihkan backup',
  SINKRON_UPDATE: 'Memperbarui sheet unit', JALANKAN_OTOMATIS: 'Menjalankan sinkron otomatis', ATUR_OTOMATIS: 'Mengatur sinkron otomatis', BUAT_TARGET: 'Menambah sheet unit', UBAH_TARGET: 'Mengubah sheet unit', TAB_BARU: 'Memakai tab baru', LIHAT_RAHASIA: 'Melihat kode rahasia', UBAH_PENGATURAN: 'Mengubah aturan', UBAH_CONFIG: 'Mengubah pengaturan', UBAH_NILAI_PUSH: 'Mengubah nilai push',
  PINDAH_TAHAP_MASSAL: 'Memindah tahap sekaligus', PINDAH_ARSIP: 'Memindah kontrak lama ke arsip', SCAN_PERHATIAN: 'Memeriksa Perlu Perhatian', CEK_SISTEM: 'Cek sistem', PASANG_PEMICU: 'Memasang tugas terjadwal', MIGRASI_SKEMA: 'Memperbarui struktur database', SETUP: 'Menyiapkan database', PULIHKAN_ADMIN: 'Memulihkan akun admin' };
const labelAksi = a => LABEL_AKSI[a] || String(a || '').toLowerCase().replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
/** Satu catatan log → satu kalimat: "omPik membuat BAST 1 untuk K.TEL.1207 (dibantu, PIC Bagas)". */
function kalimatAudit(l) {
  const u = l.user === 'sistem' ? 'SKM' : l.user === '?' ? 'Seseorang' : namaUser(l.user), id = String(l.id || ''), siapa = `<b>${esc(u)}</b> `, tbl = x => `<b>${esc(x)}</b>`;
  const m = /^(K-\d+)/.exec(id), kid = m ? m[1] : '', b = kid && kontrak(kid);
  let isi, cat = catatanLog(l).replace(/^—$/, '');
  if (kid && l.aksi === 'BUAT_BAST') { l = Object.assign({}, l, { baru: '' }); }
  cat = cat.replace(/^(BAST )?dibuat bersama kontrak( · |$)/i, '').replace(/\bFIXED /g, 'tab ').replace(/\bTERBARU /g, 'tab terbaru ').replace(/\b[A-Z]+(?:_[A-Z]+)+\b/g, x => x.replace(/_/g, ' '));
  if (kid) {   // nomor kontrak diletakkan di dekat kata kerjanya: "membuat kontrak X dari file Excel", "mengubah UIC untuk X: kosong → AR"
    const no = `<b class="lno">${esc(b ? b.k.NoKontrak : kid)}</b>`, x = kalimatLog(l, kid), d = x.indexOf(': ');
    isi = /^membuat kontrak/.test(x) ? x.replace('membuat kontrak', 'membuat kontrak ' + no) : / kontrak$/.test(x) ? x + ' ' + no : d > 0 ? x.slice(0, d) + ' untuk ' + no + x.slice(d) : x + ' untuk ' + no;
  }
  else {
    const tujuan = (S.gs && S.gs.targets || D.targets || []).find(t => t.TargetID === id), nmT = tujuan ? tujuan.Nama : '';
    switch (l.aksi) {
      case 'LOGIN': isi = l.hasil === 'BERHASIL' ? 'masuk ke SKM' : 'gagal masuk ke SKM'; if (l.hasil === 'BERHASIL' && /^(ok|berhasil)?$/i.test(cat)) cat = ''; break;
      case 'LOGOUT': isi = 'keluar dari SKM'; break;
      case 'IZIN_DITOLAK': isi = 'mencoba hal yang tidak diizinkan'; { const p = /^(\S+) dibutuhkan$/.exec(cat); if (p) cat = 'butuh izin: ' + labelIzin(p[1]); } break;
      case 'BUAT_USER': case 'UBAH_USER': case 'HAPUS_USER': case 'AKTIFKAN_USER': case 'NONAKTIFKAN_USER': case 'RESET_PASSWORD': case 'BUKA_KUNCI':
        isi = labelAksi(l.aksi).toLowerCase() + ' ' + tbl(id); break;
      case 'GANTI_PASSWORD': isi = 'mengganti passwordnya'; break;
      case 'AKUN_TERKUNCI': isi = 'terkunci'; break;
      case 'BUAT_ROLE': isi = 'membuat peran ' + tbl(roleLabel(id)); break;
      case 'UBAH_IZIN': isi = l.field ? `${l.baru === 'ya' ? 'memberi' : 'mencabut'} izin ${tbl(labelIzin(l.field))} ${l.baru === 'ya' ? 'ke' : 'dari'} peran ${tbl(roleLabel(id))}` : 'mengubah izin'; break;
      case 'UBAH_CONFIG': isi = `mengubah pengaturan ${tbl(id)}: ${KD.t(l.lama) ? esc(l.lama) : 'kosong'} → ${KD.t(l.baru) ? esc(l.baru) : 'kosong'}`; break;
      case 'UBAH_NAMA_BAKU': isi = `mengubah nama baku ${tbl(l.lama)} → ${tbl(l.baru)}`; break;
      case 'DAFTAR_ANTRIAN': { const d = /^(\d+) kontrak/.exec(cat); isi = `mendaftarkan ${d ? d[1] + ' ' : ''}kontrak dari Antrean`; if (d) cat = ''; } break;
      case 'EXPORT': isi = 'mengunduh ' + tbl(id); break;
      case 'UPLOAD_EXCEL': isi = 'mengupload Excel ' + tbl(id); break;
      case 'IMPORT_DATA_LAMA': isi = 'mengimport data lama ' + tbl(id); break;
      case 'BACKUP': isi = 'membuat backup' + (id && id !== '—' ? ' ' + tbl(id) : ''); break;
      case 'PULIHKAN_BACKUP': isi = 'memulihkan database dari ' + tbl(id); break;
      case 'PINDAH_ARSIP': isi = `memindah ${tbl(id)} ke arsip`; break;
      case 'PINDAH_TAHAP_MASSAL': isi = 'memindah BAST sekaligus: ' + id.split('→').map(x => tbl(labelTahap(x))).join(' → '); break;
      case 'SCAN_PERHATIAN': isi = 'memeriksa Perlu Perhatian'; cat = ''; break;
      case 'PUTUS_NOTIF': isi = kalimatPutus(l.catatan); cat = ''; break;
      default: isi = labelAksi(l.aksi).replace(/^./, c => c.toLowerCase()) + (nmT ? ' ' + tbl(nmT) : '') + (l.field ? ` · ${esc(l.field)}: ${KD.t(l.lama) ? esc(l.lama) : 'kosong'} → ${KD.t(l.baru) ? esc(l.baru) : 'kosong'}` : '');
        if (nmT) cat = cat.replace(new RegExp('^' + nmT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*·\\s*'), '');
    }
  }
  return siapa + isi + (cat ? ` <span class="muted">(${esc(cat)})</span>` : '');
}
function viewLog() {
  const L = S.log, f = S.logF;
  const sel = (id, lbl, opts, v, lb) => `<select class="inp" id="${id}" aria-label="${lbl}"><option value="">${lbl}: semua</option>${opts.map(o => `<option value="${esc(o)}" ${o === v ? 'selected' : ''}>${esc(lb ? lb(o) : o)}</option>`).join('')}</select>`;
  const bln = b => new Date(b + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  return `<div class="card" style="display:flex;flex-direction:column;gap:14px"><div class="row">
   <select class="inp" id="lfb" aria-label="Periode"><option value="">30 hari terakhir</option>${(L.daftarBulan || []).map(b => `<option value="${esc(b)}" ${b === f.bulan ? 'selected' : ''}>${esc(bln(b))}</option>`).join('')}</select>
   <div class="search" style="max-width:260px">${ic('search', 's')}<input id="lfq" placeholder="Cari ID, nilai, catatan…" value="${esc(f.q || '')}"></div>
   ${L.semua ? sel('lfu', 'Pengguna', L.users, f.user, u => u === 'sistem' ? 'SKM (otomatis)' : namaUser(u)) : ''}${sel('lfa', 'Kejadian', L.aksi, f.aksi, labelAksi)}${sel('lfr', 'Hasil', ['BERHASIL', 'GAGAL', 'DITOLAK'], f.hasil, h => HASIL_LOG[h][1])}
   <span class="sp"></span><span class="muted tnum">${L.entri.length < L.total ? `${L.entri.length} terbaru dari ${L.total}` : L.total + ' entri'}</span><button class="btn sm ton" id="logExp" title="Semua catatan sesuai filter, bukan hanya yang tampil. File memakai kode aksi untuk penelusuran.">${ic('dl', 's')}Export xlsx</button><button class="btn sm" data-go2="sistem">Kembali ke Sistem</button></div>
   <div class="tbl-wrap"><table class="t logt"><thead><tr><th>Waktu</th><th>Kejadian</th><th>Hasil</th></tr></thead><tbody>
   ${L.entri.map(l => `<tr><td class="tnum" style="white-space:nowrap" title="${esc(l.waktu)}">${esc(wkt(l.waktu))}</td><td class="ldet" title="${esc([l.aksi, l.entitas, l.id].filter(Boolean).join(' · '))}">${kalimatAudit(l)}</td><td><span class="pill ${HASIL_LOG[l.hasil] ? HASIL_LOG[l.hasil][0] : 'p-dim'}">${esc(HASIL_LOG[l.hasil] ? HASIL_LOG[l.hasil][1] : l.hasil)}</span></td></tr>`).join('') || '<tr><td colspan="3" class="muted" style="text-align:center;padding:24px">Tidak ada catatan.</td></tr>'}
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
/** v5.12.0 (2.2): satu kalimat per migrasi; daftar kolom ada di Detail teknis. */
function ringkasMigrasi(l) {
  l = l || []; const baru = l.filter(x => / dibuat /.test(x)).length, kol = l.filter(x => /kolom ditambah/.test(x)).length;
  return [baru ? baru + ' tab baru' : '', kol ? 'kolom baru di ' + kol + ' tab' : ''].filter(Boolean).join(', ') || 'tidak ada perubahan tab';
}
const TAB_LABEL = { _Meta: 'Info versi', Users: 'Akun pengguna', Ref_Role: 'Role & izin', Config: 'Pengaturan', Kontrak: 'Kontrak', KontrakAlias: 'Nomor lama kontrak', Indeks: 'Indeks semua kontrak',
  BAST: 'BAST', RiwayatTahap: 'Riwayat tahap', Kendala: 'Kendala', Ref_Tahap: 'Daftar tahap', Ref_Kendala: 'Daftar kendala', Ref_NilaiPush: 'Nilai Push', Ref_JenisDok: 'Jenis dokumen',
  Ref_UIC: 'Daftar UIC', Ref_Segment: 'Daftar segment', Ref_Populasi: 'Daftar populasi', Ref_DokTagih: 'Dokumen tagih', OrderInternal: 'SO/MI', Target: 'Sheet unit (target)', TargetKolom: 'Kolom sheet unit',
  TargetNilai: 'Terjemahan nilai', Antrian: 'Antrean', JejakSel: 'Jejak sel', Notifikasi: 'Notifikasi', DataUnit: 'Data unit' };
const SIS_TAB = [['ringkas', 'Ringkasan'], ['backup', 'Backup'], ['arsip', 'Arsip & log'], ['db', 'Tab & migrasi'], ['config', 'Pengaturan']];
function viewSistem() {
  const I = S.sistem, daftar = I.db.akses || [], akses = daftar.length;
  // v5.7.3: satu kartu/kelompok per tab (seperti Tahap & aturan); semua kartu tetap dirender, tab hanya menyembunyikan
  const t = SIS_TAB.some(([v]) => v === S.sysTab) ? S.sysTab : 'ringkas', h = v => v === t ? '' : 'hidden';
  return `<div class="dtabs" role="tablist" style="margin-bottom:4px">${SIS_TAB.map(([v, l]) => `<button role="tab" data-systab="${v}" class="${t === v ? 'on' : ''}" aria-selected="${t === v}">${l}</button>`).join('')}</div>
  <section class="grid g2 sysg" data-sys="ringkas" ${h('ringkas')}>
   <div class="card" data-fold="s-db" data-fsum="${esc(I.db.nama)} · ${akses} akun · skema v${esc(I.skemaDb)}"><h2>${ic('db', 's')} Database</h2><dl class="kv"><dt>File</dt><dd class="mono">${esc(I.db.nama)}</dd><dt>Pemilik</dt><dd>${esc(I.akunFF) || 'akun FF'}</dd><dt>Akses file</dt><dd>${akses <= 2 ? '<span class="pill p-ok">aman</span>' : '<span class="pill p-crit">terlalu banyak</span>'} <span class="muted" style="font-size:12px">${akses} akun</span>${daftar.filter(x => x !== I.akunFF).length ? `<div class="mono dim" style="font-size:12.5px;margin-top:4px">${daftar.filter(x => x !== I.akunFF).map(esc).join('<br>')}</div>` : ''}</dd><dt>Versi aplikasi</dt><dd>${esc(I.app.versi)} (${esc(I.app.fase)})</dd><dt>Versi skema</dt><dd>v${esc(I.skemaDb)}</dd><dt>Dibuat</dt><dd>${esc(wkt(I.dibuat) || I.dibuat)}</dd></dl></div>
   <div class="card" data-fold="s-sehat" data-fsum="Periksa database, skema, admin, role, config, akses file"><h2>${ic('check', 's')} Pemeriksaan kesehatan<span class="sp"></span><button class="btn sm" id="health">Jalankan</button></h2><div id="hres"><div class="muted" style="font-size:13px">Klik <b>Jalankan</b> untuk memeriksa database, skema, admin, role, config, dan akses file.</div></div></div>
  </section>
  <section data-sys="backup" ${h('backup')}>
   <div id="bkSlot">${viewBackup()}</div>
  </section>
  <section class="grid ${can('log.semua') ? 'g2' : ''} sysg" data-sys="arsip" ${h('arsip')}>
   <div class="card" data-fold="s-arsip" data-fsum="Pemicu ${I.arsip.pemicu ? 'terpasang' : 'belum terpasang'} · terakhir ${esc(I.arsip.terakhir ? wkt(I.arsip.terakhir) : 'belum pernah')}"><h2>${ic('log', 's')} Arsip tahunan ${tip('Kontrak Closed lebih dari ' + esc(I.arsip.setelahHari) + ' hari dipindah ke file SKM_ARSIP_&lt;tahun&gt; tiap bulan. Tetap bisa dicari dan dibuka kembali dari menu Kontrak.')}</h2><dl class="kv"><dt>Pemicu bulanan</dt><dd>${I.arsip.pemicu ? '<span class="pill p-ok">terpasang</span> <span class="muted" style="font-size:12px">tanggal 1 tiap bulan ±01.00</span>' : I.arsip.pemicu === null ? '<span class="pill p-crit">izin belum lengkap</span> <span class="muted" style="font-size:12px">jalankan mintaIzin di editor</span>' : '<span class="pill p-warn">belum terpasang</span>'}</dd>
     <dt>Pindah setelah</dt><dd>${esc(I.arsip.setelahHari)} hari sejak Closed</dd><dt>Terakhir jalan</dt><dd>${esc(I.arsip.terakhir) || '<span class="muted">belum pernah</span>'}</dd>
     <dt>File arsip & log</dt><dd>${(I.db.files || []).map(f => `<div class="mono" style="font-size:12.5px">${esc(f.nama)} ${f.hilang ? '<span class="pill p-crit">tidak bisa dibuka</span>' : f.akses.length > 2 ? '<span class="pill p-crit">' + f.akses.length + ' akun</span>' : ''}</div>`).join('') || '<span class="muted">belum ada</span>'}</dd></dl>
    ${can('pengaturan.kelola') ? `<div class="row" style="margin-top:12px">${I.arsip.pemicu ? '' : '<button class="btn sm pri" id="arsPemicu">Pasang pemicu arsip</button>'}<button class="btn sm danger" id="arsJalan">Jalankan pindah arsip sekarang</button></div>` : ''}</div>
   ${can('log.semua') ? `<div class="card" data-fold="s-log" data-fsum="Catatan teknis semua aksi, per tahun"><h2>${ic('log', 's')} Log audit ${tip('Semua aksi tetap dicatat (login, perubahan, penolakan izin) di file SKM_LOG_&lt;tahun&gt; sebagai bukti bila diperlukan. Untuk kerja harian, riwayat siapa mengubah apa ada di tab Riwayat setiap kontrak.')}<span class="sp"></span><button class="btn sm" data-go2="log">Buka log audit</button></h2></div>` : ''}
  </section>
  <section class="grid g2 sysg" data-sys="db" ${h('db')}>
   <div class="card" data-fold="s-tab" data-fsum="${I.db.tabs.length} tab · ${I.db.tabs.reduce((a, t) => a + (Number(t.baris) || 0), 0).toLocaleString('id-ID')} baris data"><h2>Tab di database ${tip('Tab baru ditambahkan otomatis oleh migrasi. Log ada di file SKM_LOG_&lt;tahun&gt;; kontrak lama di SKM_ARSIP_&lt;tahun&gt;.')}</h2><div class="tbl-wrap"><table class="t"><thead><tr><th>Tab</th><th class="num">Baris data</th></tr></thead><tbody>${I.db.tabs.map(t => `<tr><td>${esc(TAB_LABEL[t.tab] || t.tab)}</td><td class="num">${t.baris}</td></tr>`).join('')}</tbody></table></div>
    <details class="dtek"><summary>Detail teknis · nama tab di file database</summary><div class="muted" style="font-size:12.5px">${I.db.tabs.map(t => `${esc(TAB_LABEL[t.tab] || t.tab)} = <span class="mono">${esc(t.tab)}</span>`).join(' · ')}</div></details></div>
   <div class="card" data-fold="s-mig" data-fsum="${I.riwayat.length ? 'Terakhir versi ' + esc(I.riwayat[I.riwayat.length - 1].ke) + ' · ' + esc(wkt(I.riwayat[I.riwayat.length - 1].waktu)) : 'Belum ada'}"><h2>Riwayat migrasi ${tip('Migrasi hanya menambah tab/kolom, tidak pernah menghapus data.')}</h2><div class="tl">${I.riwayat.slice().reverse().map(e => `<div class="e"><span class="b"></span><span class="w">${esc(wkt(e.waktu))}</span><span><b>Versi ${esc(e.ke)}</b> · ${esc(ringkasMigrasi(e.langkah))}</span></div>`).join('')}</div>
    <details class="dtek"><summary>Detail teknis · isi tiap migrasi</summary><div class="tl">${I.riwayat.slice().reverse().map(e => `<div class="e"><span class="b"></span><span class="w">v${esc(e.dari)} → v${esc(e.ke)}</span><span>${esc(e.oleh)}<br><span class="muted" style="font-size:12px">${esc((e.langkah || []).join(' · '))}</span></span></div>`).join('')}</div></details></div>
  </section>
  <section data-sys="config" ${h('config')}>
   <div class="card" data-fold="s-cfg" data-fsum="${I.config.length} pengaturan"><h2>Pengaturan</h2><div class="tbl-wrap"><table class="t"><thead><tr><th>Key</th><th>Nilai</th><th>Arti</th><th></th></tr></thead><tbody>${I.config.map(c => `<tr><td class="mono" style="font-size:12px">${esc(c.key)}</td><td><input class="inp" data-cfg="${esc(c.key)}" value="${esc(c.nilai)}" aria-label="${esc(c.key)}" style="max-width:240px" ${can('pengaturan.kelola') ? '' : 'disabled'}></td><td class="muted" style="font-size:12.5px">${esc(c.ket)}</td><td>${can('pengaturan.kelola') ? `<button class="btn sm" data-cfgsave="${esc(c.key)}">Simpan</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>
  </section>`;
}
function bindSistem() {
  $$('[data-systab]').forEach(x => x.onclick = () => { S.sysTab = x.dataset.systab; $$('[data-systab]').forEach(y => { const on = y === x; y.classList.toggle('on', on); y.setAttribute('aria-selected', on); }); $$('[data-sys]').forEach(sc => { sc.hidden = sc.dataset.sys !== S.sysTab; }); });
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
/** v5.22.1 · pertanyaan ya/tidak dengan jendela SKM (pengganti confirm() bawaan Chrome, yang selalu menulis alamat Google di atasnya).
 * Hasil Promise: true hanya bila tombol `ya` diklik; Esc, klik di luar, atau tombol `tidak` = false dan kursor kembali ke tempat semula. */
function tanya(judul, teks, ya, tidak) {
  return new Promise(jawab => {
    const asal = document.activeElement; let hasil = false;
    modal(esc(judul), `<div class="muted">${esc(teks)}</div>`, [{ l: esc(tidak || 'Batal'), cls: 'jtidak' }, { l: esc(ya), cls: 'danger', fn: () => { hasil = true; } }],
      () => { jawab(hasil); if (!hasil && asal && asal.isConnected && asal !== document.body) asal.focus({ preventScroll: true }); });
    setTimeout(() => { const b = document.querySelector('#overlay-root .scrim:last-child .jtidak'); if (b) b.focus(); }, 30);
  });
}
const buangIsian = () => tanya('Buang isian?', 'Isian di jendela ini belum disimpan.', 'Buang isian', 'Lanjut mengisi');
function modal(title, body, acts, tutup) {
  const d = document.createElement('div'); d.className = 'scrim';
  // v5.21.0 (B4): bhy = tindakan berisiko (merah penuh); tombol yang hanya menutup = putih, tetap jadi fokus awal
  d.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><h3>${title}</h3>${body}<div class="acts">${acts.map((a, i) => `<button class="btn ${a.pri ? 'pri' + (a.bhy ? ' bhy' : !a.fn && /^(Tutup|Mengerti|Selesai)$/.test(a.l) ? ' polos' : '') : a.cls === 'danger' ? 'danger bhy' : a.cls || ''}" data-a="${i}">${a.l}</button>`).join('')}</div></div>`;
  document.getElementById('overlay-root').appendChild(d);
  const close = () => { d.classList.add('closing'); setTimeout(() => d.remove(), 200); if (tutup) { const f = tutup; tutup = null; f(); } };
  // jendela berisi isian: klik di luar tidak menutup; Esc/Batal minta konfirmasi bila isian sudah diubah (C12)
  const isian = () => [...d.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([data-bebas]),select:not([data-bebas]),textarea')].map(x => x.value).join('\u0001');
  const awal = isian(), adaIsian = !!d.querySelector('input:not([data-bebas]),select:not([data-bebas]),textarea'), berubah = () => adaIsian && isian() !== awal;
  d._close = async () => { if (d.classList.contains('jalan')) return; if (berubah() && !(await buangIsian())) return; close(); };
  d.addEventListener('click', e => {
    if (e.target === d) { if (adaIsian || d.classList.contains('jalan')) { const m = d.querySelector('.modal'); m.classList.remove('goyang'); void m.offsetWidth; m.classList.add('goyang'); } else close(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = acts[+b.dataset.a];
    if (!a.fn && !a.pri && berubah()) { d._close(); return; }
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
  fokusAwal(() => d.querySelector('input:not([disabled]),select,.btn.pri'), 60);
}
/** v5.13.2 · fokus awal jendela/form yang baru dibuka. Di laptop lambat pengguna bisa sudah mengetik di kotak lain: kursornya tidak direbut (dulu angka Nilai bisa masuk ke No. kontrak). */
function fokusAwal(cari, ms) {
  setTimeout(() => { const el = typeof cari === 'function' ? cari() : document.querySelector(cari), a = document.activeElement; if (!el) return;
    const w = el.closest('[role=dialog],.modal,.drawer,.card') || document.body; if (a && a !== el && w.contains(a) && a.matches('input,select,textarea')) return; el.focus(); }, ms);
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

