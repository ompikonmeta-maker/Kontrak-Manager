/* ================= v5.16.0 · draft wizard Tambah / Ubah target =================
   Isian tersimpan sendiri di server (Script Properties, milik akun ini saja). Pindah menu, muat ulang, atau tutup tab: dilanjutkan dari kartu di halaman Sheet unit. */
Object.assign(S, { draf: [], drafUrut: 0 });
const DRAF_LOKAL = {};   // draft yang belum sampai di server (koneksi putus): tetap bisa dilanjutkan dari tab ini
const LANGKAH_WZ = ['Sheet & koneksi', 'Tab', 'Petakan kolom', 'Cek dulu', 'Simpan'];
const kunciW = W => W.edit || 'BARU', namaDraf = n => n || 'Target tanpa nama';
const pilahIsi = (o, ok) => Object.keys(o).filter(k => ok(o[k])).sort().reduce((x, k) => { x[k] = o[k]; return x; }, {});
/** Yang disimpan: isian saja. Hasil Tes koneksi, judul kolom, dan hasil Cek dibaca ulang saat dilanjutkan. */
function isiDraf(W) {
  return { step: W.tuju || W.step, ubah: W.edit && W.awal ? ubahan(W).map(x => x.d) : undefined, sidik: W.sidik || '', rahasia: W.rahasia, hdrRow: W.hdrRow, jalankanUpdate: !!W.jalankanUpdate, filterOn: !!W.filterOn, t: pilahIsi(W.t, v => v !== undefined),
    map: pilahIsi(W.map, Boolean), info: W.info, terjemah: pilahIsi(W.terjemah, Boolean), nilai: pilahIsi(Object.keys(W.nilai).reduce((o, f) => { o[f] = pilahIsi(W.nilai[f] || {}, Boolean); return o; }, {}), v => Object.keys(v).length) };
}
const intiDraf = W => { const d = isiDraf(W); delete d.step; delete d.sidik; delete d.ubah; return JSON.stringify(d); };
const drafBerisi = W => W.edit && W.awal ? ubahan(W).length > 0 : intiDraf(W) !== W.isiAwal;
/** Semua draft akun ini: dari server + yang belum terkirim di tab ini. */
function daftarDraf() {
  const lokal = Object.keys(DRAF_LOKAL).map(k => { const W = DRAF_LOKAL[k]; return { id: W.edit, nama: W.t.Nama, step: W.tuju || W.step, ubah: W.edit && W.awal ? ubahan(W).map(x => x.d) : [], waktu: '', sisa: 30, lokal: true }; });
  return lokal.concat(S.draf.filter(x => !DRAF_LOKAL[x.id || 'BARU'])).sort((a, b) => (a.id ? 1 : 0) - (b.id ? 1 : 0));
}
const cariDraf = id => daftarDraf().find(x => x.id === (id || ''));
function aturDraf(list) { S.draf = list || []; S.drafUrut++; perbaruiBadge(); }
function segarkanKartuDraf() { perbaruiBadge(); if (S.page === 'gsheet' && S.gs) { const el = document.getElementById('kartuDraf'); if (el) { el.innerHTML = kartuDrafHtml(); bindKartuDraf(); } } }

/* ---------------- simpan sendiri ---------------- */
function tandaDraf(W) {
  if (!W || !W.sim) return '';
  return W.sim === 'gagal' ? `<span class="simdr gagal">${ic('warn', 's')}${W.drafBesar ? 'Isian terlalu panjang untuk draft' : 'Belum tersimpan, dicoba lagi'}</span>`
    : W.sim === 'jalan' ? '<span class="simdr jalan"><i></i>Menyimpan draft</span>' : `<span class="simdr"><i></i>Draft tersimpan ${esc(String(W.waktu || '').slice(11, 16))}</span>`;
}
function gambarTanda(W) { const el = document.getElementById('wDraf'); if (el && S.wz === W) el.innerHTML = tandaDraf(W); }
/** Dipanggil setiap wizard digambar ulang / isian berubah. ms = jeda sebelum dikirim. */
function drafCek(ms) {
  const W = S.wz; if (!W || W.henti || W.baca || W.beda) return;
  if (!drafBerisi(W)) {   // kembali seperti semula: tidak perlu draft
    clearTimeout(W.tmDraf); if (W.drafAda && !W.tuju) { W.drafAda = false; W.tersimpan = ''; delete DRAF_LOKAL[kunciW(W)]; hapusDrafServer(W); } W.sim = ''; gambarTanda(W); return;
  }
  if (JSON.stringify(isiDraf(W)) === W.tersimpan) { clearTimeout(W.tmDraf); W.sim = 'ok'; gambarTanda(W); return; }
  if (W.sim !== 'gagal') W.sim = 'jalan'; gambarTanda(W);
  clearTimeout(W.tmDraf); W.tmDraf = setTimeout(() => drafKirim(W), ms);
}
const hapusDrafServer = async W => { try { if (W.kirimP) await W.kirimP; const r = await call('draf.buang', { id: W.edit }); aturDraf(r.draf); segarkanKartuDraf(); } catch (e) { /* kedaluwarsa sendiri */ } };
/** Kirim isian terbaru. Satu kiriman pada satu waktu; gagal → dicoba lagi sendiri. Hasil: true bila semuanya sudah tersimpan. */
async function drafKirim(W) {
  clearTimeout(W.tmDraf);
  if (W.kirimP) { await W.kirimP; }
  if (W.henti || !S.me || W.milik !== S.me.username) return false;
  const teks = JSON.stringify(isiDraf(W)), k = kunciW(W); if (teks === W.tersimpan) { delete DRAF_LOKAL[k]; return true; }
  DRAF_LOKAL[k] = W; let lepas; W.kirimP = new Promise(r => { lepas = r; });
  try {
    const r = await call('draf.simpan', { id: W.edit, d: JSON.parse(teks) });
    W.tersimpan = teks; W.waktu = r.draf.waktu; W.drafAda = true; W.gagalKe = 0; W.drafBesar = false; W.sim = 'ok';
    if (DRAF_LOKAL[k] === W && JSON.stringify(isiDraf(W)) === teks) delete DRAF_LOKAL[k];
    if (S.me && W.milik === S.me.username && !W.henti) aturDraf(S.draf.filter(x => x.id !== r.draf.id).concat([r.draf]));
  } catch (e) {
    if (W.henti || (e && (e.kode === 'SESI_HABIS' || e.kode === 'WAJIB_GANTI'))) return false;
    if (e && (e.kode === 'IZIN_DITOLAK' || e.kode === 'TIDAK_ADA')) { drafLepas(W); W.sim = ''; gambarTanda(W); return false; }   // tidak akan pernah berhasil: jangan diulang
    W.sim = 'gagal'; W.drafBesar = e && e.kode === 'DRAF_BESAR'; W.gagalKe = (W.gagalKe || 0) + 1;
    if (!W.drafBesar) W.tmDraf = setTimeout(() => drafKirim(W), Math.min(30000, 3000 * W.gagalKe) * (window.__jedaAntre ?? 1));
  } finally { W.kirimP = null; lepas(); }
  gambarTanda(W); segarkanKartuDraf();
  if (W.sim === 'ok' && JSON.stringify(isiDraf(W)) !== teks) return S.wz === W ? (drafCek(500), false) : drafKirim(W);
  return W.sim === 'ok';
}
document.addEventListener('input', e => { if (S.page === 'wizard' && S.wz && e.target.closest && e.target.closest('#content')) drafCek(2000); });
document.addEventListener('change', e => { if (S.page === 'wizard' && S.wz && e.target.closest && e.target.closest('#content')) drafCek(400); });
const drafBelum = () => Object.keys(DRAF_LOKAL).length || (S.wz && !S.wz.henti && drafBerisi(S.wz) && JSON.stringify(isiDraf(S.wz)) !== S.wz.tersimpan);
document.addEventListener('visibilitychange', () => { if (document.hidden && S.wz && drafBelum()) drafKirim(S.wz); });
window.addEventListener('beforeunload', e => { if (S.me && drafBelum()) { if (S.wz) drafKirim(S.wz); e.preventDefault(); e.returnValue = ''; } });

/** Meninggalkan wizard (menu lain diklik, Batal → Simpan draft): isian terakhir dikirim, tanpa pertanyaan. */
function drafTinggal() {
  const W = S.wz; S.wz = null; if (!W || W.henti || ((W.baca || W.beda) && JSON.stringify(isiDraf(W)) === W.tersimpan)) return;
  if (!drafBerisi(W)) { drafLepas(W); return; }
  const apa = W.edit ? 'Draft Ubah target' : 'Draft Tambah target';
  if (JSON.stringify(isiDraf(W)) === W.tersimpan) { setTimeout(() => toast(apa + ' tersimpan. Lanjutkan di Sheet unit.')); return; }
  drafKirim(W).then(ok => { if (ok) toast(apa + ' tersimpan. Lanjutkan di Sheet unit.'); else if (!W.henti && S.me && DRAF_LOKAL[kunciW(W)] === W) toast(W.drafBesar ? apa + ' terlalu panjang untuk disimpan. Lanjutkan dari tab ini.' : apa + ' belum tersimpan. SKM mencoba lagi sendiri, jangan tutup tab ini.', true); });
}
function drafLepas(W) { clearTimeout(W.tmDraf); W.henti = true; if (DRAF_LOKAL[kunciW(W)] === W) delete DRAF_LOKAL[kunciW(W)]; }
/** Keluar akun / sesi habis: isian (ada kode rahasianya) tidak boleh tertinggal untuk akun berikutnya. */
function drafLupakan() { if (S.wz) { clearTimeout(S.wz.tmDraf); S.wz.henti = true; } Object.keys(DRAF_LOKAL).forEach(k => drafLepas(DRAF_LOKAL[k])); S.wz = null; S.draf = []; S.drafUrut++; S.roleDraft = null; S.roleDasar = null; }
async function drafBuang(id) {
  const k = id || 'BARU', W = S.wz && kunciW(S.wz) === k ? S.wz : null, L = DRAF_LOKAL[k];
  [W, L].forEach(x => { if (x) { x.henti = true; clearTimeout(x.tmDraf); } });
  try { for (const x of [W, L]) if (x && x.kirimP) await x.kirimP; const r = await call('draf.buang', { id: id || '' }); delete DRAF_LOKAL[k]; aturDraf(r.draf); }
  catch (e) { [W, L].forEach(x => { if (x) x.henti = false; }); throw e; }
}

/* ---------------- kartu & jendela tanya ---------------- */
function kartuDrafHtml() {
  if (!can('target.kelola')) return '';
  return daftarDraf().map(d => `<div class="draf"><div class="nm"><b>${esc(namaDraf(d.nama))}</b> <span class="pill p-acc">Draft ${d.id ? 'Ubah' : 'Tambah'} target</span></div>
    <div class="bt"><button class="btn ghost" data-dbuang="${esc(d.id)}">Buang</button><button class="btn pri" data-dlanjut="${esc(d.id)}">Lanjutkan</button></div>
    <div class="ket">${d.id ? ketUbah(d) : `Berhenti di langkah ${d.step} dari 5: <b>${esc(LANGKAH_WZ[d.step - 1])}</b><br>`}${d.lokal ? '<b class="wrn">Belum tersimpan di server, dicoba lagi. Jangan tutup tab ini.</b>' : 'Disimpan ' + esc(wkt(d.waktu).replace(/^[HK]/, c => c.toLowerCase()))}${!d.lokal && d.sisa <= 3 ? `<br><b class="wrn">Terhapus sendiri ${d.sisa} hari lagi. Klik Lanjutkan untuk memperpanjang.</b>` : ''}
     ${d.id ? '' : `<div class="maju" aria-hidden="true">${LANGKAH_WZ.map((x, i) => `<i class="${i < d.step ? 'p' : ''}"></i>`).join('')}</div>`}</div></div>`).join('');
}
function bindKartuDraf() {
  document.querySelectorAll('#kartuDraf [data-dlanjut]').forEach(b => b.onclick = () => lanjutDraf(b.dataset.dlanjut));
  document.querySelectorAll('#kartuDraf [data-dbuang]').forEach(b => b.onclick = () => { const d = cariDraf(b.dataset.dbuang); if (d) tanyaBuangDraf(d.id, d.nama); });
}
function tanyaBuangDraf(id, nama) {
  modal('Buang draft ini?', `<div>Isian <b>${esc(namaDraf(nama))}</b> dan kode rahasianya dihapus. Tidak bisa dikembalikan. Sheet unit aslinya tidak tersentuh.</div>`,
    [{ l: 'Batal' }, { l: 'Buang draft', cls: 'danger', fn: async () => { try { await drafBuang(id); segarkanKartuDraf(); toast('Draft dibuang.'); } catch (e) { modalGagal(e); return false; } } }]);
}
/** Masih ada draft untuk hal yang sama: lanjutkan, atau buang lalu mulai baru. */
function tanyaAdaDraf(t, d) {
  modal('Masih ada draft yang belum selesai', `<div><b>${esc(namaDraf(d.nama))}</b> ${d.id ? 'punya perubahan yang belum disimpan' + ((d.ubah || []).length ? ': ' + esc(d.ubah.join(', ')) : '') : `berhenti di langkah ${d.step}: ${esc(LANGKAH_WZ[d.step - 1])}`}. Kalau mulai baru, draft itu dibuang.</div>`,
    [{ l: 'Mulai baru', cls: 'danger', fn: async () => { try { await drafBuang(d.id); bukaWizard(t, true); } catch (e) { modalGagal(e); return false; } } }, { l: 'Lanjutkan draft', pri: true, fn: () => { lanjutDraf(d.id); } }]);
}
function batalWizard() {
  const W = S.wz; if (!W) { go('gsheet'); return; }
  if (W.baca || W.beda || !drafBerisi(W)) { go('gsheet'); return; }
  modal(W.edit ? 'Keluar dari Ubah target?' : 'Keluar dari Tambah target?', '<div>Isian bisa disimpan sebagai draft dan dilanjutkan nanti.</div>',
    [{ l: 'Kembali mengisi', cls: 'ghost' }, { l: 'Buang', cls: 'danger', fn: async () => { try { await drafBuang(W.edit); } catch (e) { modalGagal(e); return false; } if (S.wz === W) { S.wz = null; go('gsheet'); } toast('Draft dibuang.'); } },
     { l: 'Simpan draft', pri: true, fn: () => { if (S.wz === W) go('gsheet'); } }]);
}

/* ---------------- lanjutkan ---------------- */
function terapkanDraf(W, d) {
  Object.assign(W.t, d.t || {}); W.rahasia = d.rahasia || ''; W.hdrRow = Number(d.hdrRow) || W.hdrRow || 0; if (!W.edit) W.jalankanUpdate = !!d.jalankanUpdate; W.filterOn = !!d.filterOn;
  W.map = Object.assign({}, d.map); W.info = (d.info || []).map(x => x.slice()); W.terjemah = Object.assign({}, d.terjemah); W.nilai = JSON.parse(JSON.stringify(d.nilai || {}));
}
async function lanjutDraf(id) {
  id = id || ''; const k = id || 'BARU', kartu = cariDraf(id), L = DRAF_LOKAL[k];
  const tunggu = buatWz(null); tunggu.edit = id; tunggu.step = kartu ? kartu.step : 1; tunggu.baca = 'Membuka draft'; S.wz = tunggu; go('wizard');
  let d, t = null, info = null;
  try {
    if (L) { d = isiDraf(L); } else { const r = await call('draf.buka', { id }); d = r.d; info = r.draf; }
    if (id) { await muatGs(); t = S.gs.targets.find(x => x.TargetID === id); if (!t) throw { pesan: 'Sheet unit ini sudah tidak ada di SKM.' }; }
  } catch (e) { if (S.wz === tunggu) { S.wz = null; go('gsheet'); } if (e && e.kode !== 'SESI_HABIS') modalGagal(e); return; }
  if (S.wz !== tunggu) return;
  if (L) drafLepas(L);
  const W = buatWz(t); terapkanDraf(W, d); W.tuju = Number(d.step) || 1; W.step = W.tuju; W.sidik = d.sidik || W.sidik; W.drafAda = !L || !!L.drafAda; W.tersimpan = L ? '' : JSON.stringify(isiDraf(W)); W.sim = L ? 'gagal' : 'ok'; W.waktu = info ? info.waktu : '';
  S.wz = W;
  if (id && d.sidik && d.sidik !== t.Sidik) { drafBeda(W); return; }
  pulihkanDraf(W);
}
/** Pengaturan target sudah diubah orang lain sejak draft dibuat: pilih yang mana. */
function drafBeda(W) {
  W.beda = { oleh: '', waktu: '' }; renderWz();
  call('target.pengubah', { id: W.edit }).then(r => { if (S.wz === W && W.beda) { W.beda = r; renderWz(); } }).catch(() => {});
}
function bedaHtml(W) {
  const t = (S.gs && S.gs.targets.find(x => x.TargetID === W.edit)) || {}, b = W.beda;
  return `<div class="note warn">${ic('warn', 's')}<span class="tx"><b>${esc(t.Nama || W.t.Nama)}</b> diubah ${b.oleh ? esc(b.oleh === S.me.username ? 'dari akun Anda' : namaUser(b.oleh)) + ' ' + esc(wkt(b.waktu).replace(/^[HK]/, c => c.toLowerCase())) : 'orang lain'}, sesudah draft ini dibuat.</span></div>
   <div class="muted" style="font-size:13px"><b>Pakai yang terbaru</b> membuang draft ini. <b>Tetap pakai draft saya</b> menimpa perubahan itu, tapi baru saat Anda klik Simpan perubahan.</div>
   <div class="row"><span class="sp"></span><button class="btn" id="wBaru">Pakai yang terbaru</button><button class="btn pri" id="wTetap">Tetap pakai draft saya</button></div>`;
}
function bindBeda(W) {
  const a = document.getElementById('wBaru'), b = document.getElementById('wTetap'), t = S.gs.targets.find(x => x.TargetID === W.edit);
  if (a) a.onclick = async () => { busy(a, true, 'Membuang draft…'); try { await drafBuang(W.edit); bukaWizard(t, true); } catch (e) { busy(a, false); modalGagal(e); } };
  if (b) b.onclick = () => { W.beda = null; W.sidik = t.Sidik; W.version = t.Version; awalUbah(W, t); pulihkanDraf(W); };
}
/** Baca ulang koneksi & judul kolom (bisa berubah selama ditinggal), lalu berhenti di langkah terakhir. tesSudah: Tes koneksi baru saja berhasil. */
async function pulihkanDraf(W, tesSudah) {
  if (W.edit) { W.baca = ''; W.tuju = 0; W.step = 1; W.hal = 'isi'; W.pulih = null; muatUbah(W); return; }   // v5.20.0: Ubah target satu halaman
  const tuju = W.tuju || W.step, masih = () => S.wz === W;
  W.pulih = null; W.baca = 'Membaca ulang sheet unit'; if (!masih()) return; W.step = tuju; renderWz();
  try {
    if (tuju > 1 && !tesSudah) {
      try { W.tes = await call('target.tes', wzKoneksi(W)); }
      catch (e) { if (!masih() || (e && e.kode === 'SESI_HABIS')) return; W.baca = ''; W.step = 1; W.tes = null; W.pulih = ['crit', esc((e && e.pesan) || 'Script penerima tidak menjawab.') + ' <b>Isian draft tetap aman.</b> Klik Tes koneksi untuk mencoba lagi; setelah berhasil, kembali ke langkah ' + tuju + '.']; renderWz(); return; }
      if (!masih()) return;
    }
    let step = Math.min(tuju, 4), pesan = tuju > 2 ? 'Draft dilanjutkan. Koneksi dan judul kolom masih sama.' : tuju > 1 ? 'Draft dilanjutkan. Koneksi masih sama.' : 'Draft dilanjutkan.', jenis = 'ok';
    if (tuju > 2) {
      const tab = wzTab();
      if (!tab) { step = 2; jenis = 'warn'; pesan = W.t.ModeTab === 'TERBARU' ? 'Tidak ada tab yang cocok dengan pola <b>' + esc(W.t.TabNama) + '</b> lagi. Periksa polanya.' : 'Tab <b>' + esc(W.t.TabNama) + '</b> tidak ada lagi di sheet. Pilih tab lain.'; W.header = null; }
      else {
        const r = await call('target.header', Object.assign(wzKoneksi(W), { tab })); if (!masih()) return;
        W.header = r.header; const hilang = kolomHilang(W);
        if (hilang.length) { step = 3; jenis = 'warn'; pesan = hilang.map(x => `Kolom <b>${esc(x[1])}</b> tidak ada lagi di tab ${esc(tab)}. ${x[2] ? 'Pilih ulang kolom untuk' : 'Lepas atau pilih ulang'} <b>${esc(x[0])}</b>.`).join('<br>'); }
      }
    }
    W.step = step; W.pulih = [jenis, pesan]; W.tuju = 0; W.baca = '';
    if (step === 4) await wzCek(W); else if (masih()) renderWz();
  } catch (e) { W.baca = ''; if (!masih()) return; W.step = Math.min(tuju, 2); W.tuju = tuju > 2 ? 0 : W.tuju; W.pulih = ['crit', esc((e && e.pesan) || String(e)) + ' <b>Isian draft tetap aman.</b>']; renderWz(); }
}
/** Kolom terpetakan yang judulnya tidak ada lagi di baris judul: pasangannya dikosongkan supaya dipilih ulang; pasangan lain tetap. */
function kolomHilang(W) {
  const ada = (r, j) => (W.header[r - 1] || []).some(h => SKD.normHeader(h) === SKD.normHeader(j)), out = [];
  if (W.map.KUNCI && !ada(W.hdrRow, W.map.KUNCI)) { const r = SKD.cariBarisHeader(W.header, W.map.KUNCI, String(W.t.AliasHeaderKunci || '').split(',')); if (r) W.hdrRow = r; }
  if (!W.header[W.hdrRow - 1]) W.hdrRow = 1;
  Object.keys(W.map).forEach(f => { const j = W.map[f]; if (j && !ada(W.hdrRow, j)) { out.push([labelField(f), j, 1]); W.map[f] = ''; } });
  W.info.forEach(x => { if (x[1] && !ada(W.hdrRow, x[1])) { out.push(['info ' + (x[0] || 'tambahan'), x[1], 0]); x[1] = ''; } });
  if (W.t.FilterJudul && !ada(W.hdrRow, W.t.FilterJudul)) out.push(['Filter baris milik FF', W.t.FilterJudul, 1]);   // sengaja tidak dilepas: tanpa filter, baris unit lain ikut terbaca
  return out;
}

/* ---------------- 7 · hasil Cek: nomor kontrak yang sama cukup satu baris ---------------- */
/** 640,641,…,672,701 → "640 sampai 672, dan 701" */
function teksBaris(rs) {
  const x = rs.rp ? [] : [...rs].map(Number).sort((a, b) => a - b), g = rs.rp || [];
  x.forEach(n => { const z = g[g.length - 1]; if (z && n === z[1] + 1) z[1] = n; else g.push([n, n]); });
  const s = []; g.forEach(([a, b]) => { if (b - a >= 2) s.push(a + ' sampai ' + b); else { s.push(String(a)); if (b > a) s.push(String(b)); } });
  if (rs.lebih) return s.join(', ') + ', dan seterusnya (' + angka(rs.nb) + ' baris)';
  return s.length > 1 ? s.slice(0, -1).join(', ') + (s.length > 2 ? ',' : '') + ' dan ' + s[s.length - 1] : s[0] || '';
}
/** Baris dengan isi & hasil persis sama jadi satu (rs = semua nomor barisnya). Yang beda tetap terpisah. */
/** v5.16.1: sheet besar sudah digabung server; rs-nya { nb: jumlah, rp: [[dari, sampai], …] }. */
const jmlRs = rs => rs.rp ? rs.nb : rs.length;
function gabungBaris(rows, kunci) { if (rows.some(r => r.rs && r.rs.rp)) return rows.map(r => r.rs ? r : Object.assign({}, r, { rs: [r.r] })); const m = new Map(); rows.forEach(r => { const k = kunci(r), x = m.get(k); if (x) x.rs.push(r.r); else m.set(k, Object.assign({}, r, { rs: [r.r] })); }); return [...m.values()]; }
const kunciBaris = r => JSON.stringify([r.st, String(r.raw).trim(), r.kid, r.sel.map(c => [c.act, c.now, c.next, c.asli, c.why])]);
const nomorBeda = rows => new Set(rows.map(r => SKD.normKey(r.raw))).size;
const angka = n => Number(n).toLocaleString('id-ID');
const selBaris = rs => jmlRs(rs) < 2 ? esc(rs.rp ? rs.rp[0][0] : rs[0]) : `<button type="button" class="brsb" data-brs aria-expanded="false">${angka(jmlRs(rs))} baris <span aria-hidden="true">▾</span></button>`;
const anakBaris = (rs, cols, ket) => jmlRs(rs) < 2 ? '' : `<tr class="anak" hidden><td colspan="${cols}">Baris ${esc(teksBaris(rs))}${ket ? '. ' + ket : ''}</td></tr>`;
const gabungAlarm = list => gabungBaris(list, a => JSON.stringify([a.j, a.kid || '', a.txt]));
const barisAlarm = a => a.r ? ' · baris ' + teksBaris(a.rs) : '';
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-brs]'); if (!b) return;
  const n = b.closest('tr').nextElementSibling; if (!n || !n.classList.contains('anak')) return;
  n.hidden = !n.hidden; b.setAttribute('aria-expanded', String(!n.hidden)); b.lastElementChild.textContent = n.hidden ? '▾' : '▴';
});
