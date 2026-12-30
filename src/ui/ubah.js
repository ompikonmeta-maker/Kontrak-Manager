/* ================= v5.20.0 · Ubah target: satu halaman =================
   Dulu lima langkah seperti Tambah target. Sekarang: koneksi dites sendiri saat dibuka, semua pengaturan terlihat, buka satu bagian, ubah,
   Cek & simpan. Daftar perubahan (ubahan) dipakai untuk hitungan, draft, tanda "Diubah", dan halaman Cek sebelum simpan. */
const salinJson = x => JSON.parse(JSON.stringify(x)), sama = (a, b) => SKD.normHeader(a || '') === SKD.normHeader(b || ''), labelPendek = f => labelField(f).replace(/ \(.*/, '');
/** Pengaturan yang tersimpan sekarang = pembanding. */
function awalUbah(W, t) {
  const B = buatWzDasar(t), huruf = {}; t.kolom.forEach(k => { huruf[SKD.normHeader(k.JudulHeader)] = k.KolomTerakhir || ''; });
  W.awal = { t: B.t, map: B.map, info: B.info, terjemah: B.terjemah, nilai: B.nilai, hdrRow: B.hdrRow, huruf, aktif: t.Aktif };
}
const ketTab = t => t.ModeTab === 'TERBARU' ? 'Tab terbaru, pola ' + (t.TabNama || '…') + (t.CaraTerbaru === 'POSISI_TERAKHIR' ? ' (paling kanan)' : '') : t.TabNama || 'Belum dipilih';
const ketFilter = t => t.FilterJudul ? t.FilterJudul + ' berisi ' + (t.FilterTeks || '…') : 'Semua baris';
const isiNilai = (o, f) => o.terjemah[f] ? pilahIsi(o.nilai[f] || {}, Boolean) : null;
const infoTerisi = l => l.filter(x => x[0] && x[1]);
/** [{bag, k, d: untuk kartu draft, l: label, a: lama, b: baru}] */
function ubahan(W) {
  const A = W.awal, out = [], T = W.t, t = A.t, add = (bag, k, d, l, a, b) => out.push({ bag, k, d, l, a, b });
  if (T.Nama.trim() !== t.Nama) add('kon', 'nama', 'nama', 'Nama target', t.Nama, T.Nama.trim());
  if (T.WebAppUrl !== t.WebAppUrl) add('kon', 'url', 'Web App URL', 'Web App URL', t.WebAppUrl, T.WebAppUrl);
  if (W.rahasia) add('kon', 'kode', 'kode rahasia', 'Kode rahasia', 'Kode lama', 'Kode baru');
  if (T.ModeTab !== t.ModeTab || T.TabNama.trim() !== t.TabNama || (T.ModeTab === 'TERBARU' && T.CaraTerbaru !== t.CaraTerbaru)) add('tab', 'tab', 'tab', 'Tab', ketTab(t), ketTab(T));
  wzFields().forEach(([f]) => { if (!sama(W.map[f], A.map[f])) add('kol', 'map:' + f, 'kolom ' + labelPendek(f), 'Kolom ' + labelPendek(f), A.map[f] || 'Tidak dipakai', W.map[f] || 'Tidak dipakai'); });
  { const a = infoTerisi(A.info), b = infoTerisi(W.info), s = l => l.map(x => x[0] + ' (' + x[1] + ')').join(', ') || 'Tidak ada'; if (a.length !== b.length || a.some((x, i) => x[0] !== b[i][0] || !sama(x[1], b[i][1]))) add('kol', 'info', 'kolom info', 'Kolom info', s(a), s(b)); }
  if (W.hdrRow !== A.hdrRow && W.hdrRow !== W.hdrOto) add('kol', 'hdr', 'baris judul', 'Baris judul kolom', A.hdrRow ? 'Baris ' + A.hdrRow : 'Otomatis', 'Baris ' + W.hdrRow);
  if (T.AliasHeaderKunci.trim() !== t.AliasHeaderKunci.trim()) add('kol', 'alias', 'judul lain kolom kunci', 'Judul lain kolom kunci', t.AliasHeaderKunci || 'Tidak ada', T.AliasHeaderKunci.trim() || 'Tidak ada');
  if (T.FormatTanggal !== t.FormatTanggal) add('kol', 'fmt', 'format tanggal', 'Format tanggal', t.FormatTanggal, T.FormatTanggal);
  if (!sama(T.FilterJudul, t.FilterJudul) || (T.FilterJudul && T.FilterTeks.trim() !== t.FilterTeks)) add('bar', 'filter', 'baris FF', 'Baris FF', ketFilter(t), ketFilter(T));
  wzFields().forEach(([f, arah]) => {
    if (arah !== 'TULIS' || !W.map[f]) return; const a = isiNilai(A, f), b = isiNilai(W, f); if (JSON.stringify(a) === JSON.stringify(b)) return;
    const n = a && b ? new Set(Object.keys(a).concat(Object.keys(b)).filter(v => a[v] !== b[v])).size : 0, ket = x => x ? Object.keys(x).length + ' nilai' : 'Mati';
    add('bar', 'nilai:' + f, 'terjemahan ' + labelPendek(f), 'Terjemahan ' + labelPendek(f), ket(a), ket(b) + (n ? ' (' + n + ' diubah)' : ''));
  });
  return out;
}
/** Kembalikan satu perubahan ke pengaturan tersimpan. */
function balikUbah(W, k) {
  const A = W.awal, [j, f] = k.split(/:(.*)/);
  if (j === 'map') { if (A.map[f]) W.map[f] = A.map[f]; else delete W.map[f]; }
  if (j === 'tab') { ['ModeTab', 'TabNama', 'CaraTerbaru'].forEach(x => { W.t[x] = A.t[x]; }); W.header = null; W.hdrGagal = ''; }
}
function buangUbah(W) {
  const B = salinJson(W.awal), kon = W.t.WebAppUrl !== B.t.WebAppUrl || !!W.rahasia, tab = ketTab(W.t) !== ketTab(B.t);
  Object.assign(W, { t: B.t, map: B.map, info: B.info, terjemah: B.terjemah, nilai: B.nilai, hdrRow: B.hdrRow, rahasia: '', gantiKode: false, isi: '', bersih: null, filterOn: false, cek: null, hal: 'isi' });
  if (tab || (kon && !W.tesAwal)) { W.header = null; W.hdrGagal = ''; }
  if (kon) koneksiUbah(W); else renderWz();
}
const konBeda = W => W.t.WebAppUrl !== W.awal.t.WebAppUrl || !!W.rahasia;
/** URL / kode diketik: hasil tes yang lama tidak berlaku; kembali seperti semula → tes awal dipakai lagi. */
function koneksiUbah(W) { W.tesGagal = ''; W.uTes = (W.uTes || 0) + 1; W.muat = ''; W.tes = konBeda(W) ? null : W.tesAwal || null; renderWz(); if (!W.tes && !konBeda(W)) muatUbah(W); }

/* ---------------- koneksi & judul kolom ---------------- */
async function muatUbah(W) {
  const u = W.uTes = (W.uTes || 0) + 1, masih = () => S.wz === W && W.uTes === u && !W.henti, kon = konBeda(W), F = W.t.ModeTab === 'FIXED' && W.t.TabNama && !W.header ? W.t.TabNama : '';
  W.muat = 'tes'; W.tesGagal = ''; W.tes = null; renderWz();
  // tab tetap: judul kolom dibaca bersamaan, tidak menunggu tes selesai
  const h = F ? call('target.header', Object.assign(wzKoneksi(W), { tab: F })).then(r => ({ r }), e => ({ e })) : null;
  let tes; try { tes = await call('target.tes', wzKoneksi(W)); }
  catch (e) { if (!masih() || (e && e.kode === 'SESI_HABIS')) return false; W.muat = ''; W.tesGagal = (e && e.pesan) || 'Script penerima tidak menjawab.'; renderWz(); return false; }
  if (!masih()) return false;
  W.tes = tes; if (!kon) W.tesAwal = tes; W.muat = ''; const tab = wzTab();
  if (h && F === tab) { W.muat = 'kolom'; renderWz(); const x = await h; if (!masih()) return false; W.muat = ''; pasangHeader(W, tab, x.r, x.e); }
  if (!tab && !W.buka) W.buka = 'tab';
  renderWz(); return true;
}
async function muatKolomUbah(W) {
  const tab = wzTab(), u = W.uTes, masih = () => S.wz === W && W.uTes === u && wzTab() === tab; if (!tab || W.muat || W.header || W.hdrGagal === tab) return;
  W.muat = 'kolom'; renderWz(); let r, e; try { r = await call('target.header', Object.assign(wzKoneksi(W), { tab })); } catch (x) { e = x; }
  if (S.wz !== W || W.uTes !== u) return; W.muat = '';
  if (masih()) pasangHeader(W, tab, r, e); renderWz();   // tab diganti lagi selagi membaca → dibaca ulang oleh bindUbah
}
function pasangHeader(W, tab, r, e) {
  if (e) { W.hdrGagal = tab; W.hdrPesan = (e && e.pesan) || String(e); return; }
  W.header = r.header; W.hdrGagal = '';
  // judul bergeser baris (pemilik sheet menyisipkan baris): diikuti sendiri, bukan perubahan dari pengguna
  const al = String(W.t.AliasHeaderKunci || '').split(','), ada = n => (W.header[n - 1] || []).some(h => [W.map.KUNCI].concat(al).some(j => j && sama(h, j)));
  const n = SKD.cariBarisHeader(W.header, W.map.KUNCI, al); W.hdrOto = ketTab(W.t) !== ketTab(W.awal.t) || !ada(W.awal.hdrRow) ? n : 0;
  if (!ada(W.hdrRow)) W.hdrRow = n || W.hdrRow || 1;
  if (!W.header[W.hdrRow - 1]) W.hdrRow = 1;
  if (!W.buka && hilangUbah(W).some(x => x.blok)) W.buka = hilangUbah(W).find(x => x.blok).bag;
}
/** Judul yang dipakai tapi tidak ada di baris judul. blok = tidak bisa disimpan sebelum dipilih ulang. */
function hilangUbah(W) {
  if (!W.header) return []; const hdr = W.header[W.hdrRow - 1] || [], ada = j => hdr.some(h => sama(h, j)), out = [], al = String(W.t.AliasHeaderKunci || '').split(',').filter(x => x.trim());
  wzFields().forEach(([f, arah]) => { const j = W.map[f]; if (j && !ada(j) && !(f === 'KUNCI' && al.some(ada))) out.push({ bag: 'kol', f, l: labelPendek(f), j, blok: arah !== 'BACA' }); });
  W.info.forEach(x => { if (x[1] && !ada(x[1])) out.push({ bag: 'kol', f: 'INFO', l: 'info ' + (x[0] || 'tambahan'), j: x[1], blok: false }); });
  if (W.t.FilterJudul && !ada(W.t.FilterJudul)) out.push({ bag: 'bar', f: 'FILTER', l: 'baris FF', j: W.t.FilterJudul, blok: true });
  return out;
}
/** Kenapa belum bisa disimpan ('' = bisa). */
function tahanUbah(W, U) {
  if (!W.t.Nama.trim()) return 'Nama target masih kosong.';
  if (U.length === 1 && U[0].k === 'nama') return '';
  if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(W.t.WebAppUrl)) return 'Web App URL belum benar.';
  if (W.t.ModeTab === 'TERBARU' ? !W.t.TabNama.trim() : !W.t.TabNama) return 'Tab belum dipilih.';
  if (W.tes && !wzTab()) return W.t.ModeTab === 'TERBARU' ? 'Tidak ada tab yang cocok dengan pola.' : 'Tab ini tidak ada di sheet.';
  const kol = wzKolom(), h = {}; if (!W.map.KUNCI) return 'Kolom nomor kontrak belum dipilih.';
  if (!kol.some(k => k.Arah === 'TULIS')) return 'Pilih kolom untuk UPDATE SI atau UIC.';
  kol.forEach(k => { const n = SKD.normHeader(k.JudulHeader); (h[n] = h[n] || []).push(k); });
  if (Object.values(h).some(x => x.length > 1 && x.some(k => k.Arah !== 'BACA')) || SKD.validasi(kol).length) return 'Satu kolom dipakai dua kali.';
  const x = hilangUbah(W).find(y => y.blok); if (x) return x.f === 'FILTER' ? 'Pilih ulang kolom untuk baris FF.' : 'Pilih ulang kolom ' + x.l + '.';
  if (W.filterOn && !W.t.FilterJudul) return 'Pilih kolom untuk baris FF.';
  if (W.t.FilterJudul && !W.t.FilterTeks.trim()) return 'Teks untuk baris FF masih kosong.';
  return '';
}

/* ---------------- tampilan ---------------- */
const statusUbah = W => W.muat ? `<span class="simdr jalan" role="status"><i></i>${W.muat === 'tes' ? 'Menghubungi sheet…' : 'Membaca judul kolom…'}</span>`
  : W.tes ? `<span class="simdr"><i></i>Terhubung · script v${W.tes.versi}</span>` : W.tesGagal ? '<span class="simdr gagal">Belum terhubung</span>' : konBeda(W) ? '<span class="simdr">Koneksi baru belum dites</span>' : '';
function kepalaUbah(W, bag, U) {
  const T = W.t, n = U.filter(x => x.bag === bag).length, H = hilangUbah(W).filter(x => x.bag === bag), hb = H.filter(x => x.blok), buka = W.buka === bag, B = { kon: 'Koneksi', tab: 'Tab', kol: 'Kolom', bar: 'Baris &amp; nilai' }[bag], b = x => `<b>${esc(x)}</b>`;
  let ket;
  if (hb.length) ket = hb[0].f === 'FILTER' ? `Kolom ${b(hb[0].j)} tidak ada lagi di tab ini.` : hb.map(x => `Kolom ${b(x.j)} untuk ${esc(x.l)} tidak ada lagi di tab ini.`).join('<br>');
  else if (bag === 'kon') ket = `${b(T.Nama || 'Tanpa nama')} · ${W.rahasia ? 'kode rahasia baru' : 'kode rahasia tersimpan'}`;
  else if (bag === 'tab') ket = W.tes && !wzTab() ? (T.ModeTab === 'TERBARU' ? `Tidak ada tab yang cocok dengan pola ${b(T.TabNama)}.` : T.TabNama ? `Tab ${b(T.TabNama)} tidak ada di sheet.` : 'Belum dipilih.') : T.ModeTab === 'TERBARU' ? `Tab berganti tiap bulan, pola ${b(T.TabNama)}${W.tes ? ' · sekarang ' + b(wzTab()) : ''}` : `Tab tetap: ${b(T.TabNama)}`;
  else if (bag === 'kol') ket = [['UPDATE_SI', 'UPDATE SI ditulis ke '], ['UIC', 'UIC ditulis ke ']].filter(x => W.map[x[0]]).map(x => x[1] + b(W.map[x[0]])).join(' · ') || 'Belum ada kolom yang ditulis.';
  else ket = [T.FilterJudul ? `Hanya baris yang ${b(T.FilterJudul)} berisi ${b(T.FilterTeks)}` : 'Semua baris dibaca'].concat(wzFields().filter(([f, a]) => a === 'TULIS' && W.map[f] && W.terjemah[f]).map(([f]) => Object.values(W.nilai[f] || {}).filter(Boolean).length + ' nilai ' + esc(labelPendek(f)) + ' diterjemahkan')).join(' · ');
  return `<b class="uj">${B}${hb.length ? ' <span class="pill p-warn">Pilih ulang</span>' : n ? ' <span class="pill p-acc">Diubah</span>' : ''}</b><span class="uv">${ket}</span><button type="button" class="btn" id="uBuka-${bag}" data-ubuka="${bag}" aria-expanded="${buka}" aria-label="${buka ? 'Tutup' : 'Ubah'} ${B.replace('&amp;', 'dan')}">${buka ? 'Tutup' : 'Ubah'}</button>`;
}
function kakiUbahHtml(W, U) {
  const cuma = U.length === 1 && U[0].k === 'nama', err = tahanUbah(W, U), siap = !W.muat && !W.sibuk && (cuma || W.tes && (W.header || W.hdrGagal !== wzTab()) || konBeda(W));
  return `<span class="uk">${err ? `<b class="usal">${esc(err)}</b>` : U.length ? `<b>${U.length} perubahan</b> belum disimpan` : 'Belum ada perubahan'}<span id="wDraf" class="wdraf">${tandaDraf(W)}</span></span><span class="sp"></span>
    ${U.length ? `<button type="button" class="btn" id="uBuang" ${W.sibuk ? 'disabled' : ''}>Buang perubahan</button>` : ''}<button type="button" class="btn pri" id="uCek" ${U.length && !err && siap ? '' : 'disabled'}>${W.sibuk === 'simpan' ? '<span class="bspin"></span>Menyimpan…' : cuma ? 'Simpan' : 'Cek &amp; simpan'}</button>`;
}
/** Selagi mengetik: hanya hitungan & ringkasan yang digambar ulang. */
function segarUbah() {
  const W = S.wz, k = document.getElementById('uKaki'); if (!W || !W.edit || !W.awal || !k || (W.hal && W.hal !== 'isi')) return; const U = ubahan(W);
  k.innerHTML = kakiUbahHtml(W, U); bindKaki(W);
  document.querySelectorAll('#content [data-ukep]').forEach(h => { h.innerHTML = kepalaUbah(W, h.dataset.ukep, U); }); bindBuka(W);
}
document.addEventListener('input', e => { if (S.page === 'wizard' && S.wz && S.wz.edit && e.target.closest && e.target.closest('.ubt')) segarUbah(); });
function kolUbah(W, f, l, U) {
  const hdr = W.header ? W.header[W.hdrRow - 1] || [] : [], cols = hdr.map((h, i) => [i, String(h || '').trim()]).filter(x => x[1]), v = W.map[f] || '', ada = !v || cols.some(x => sama(x[1], v)), u = U.find(x => x.k === 'map:' + f), wajib = f === 'KUNCI', i = hdr.findIndex(h => sama(h, v)), c = v && i >= 0 ? W.header.slice(W.hdrRow).map(r => r[i]).filter(Boolean).slice(0, 2).join(' · ') : '';
  const huruf = A => { const n = hdr.findIndex(h => sama(h, A)); return n >= 0 ? SKD.huruf(n + 1) + ' · ' : ''; };
  return `<div class="ukol"><label for="uk-${f}"><b>${esc(l)}</b></label><select class="inp" id="uk-${f}" data-wmap="${f}">${!ada ? `<option value="${esc(v)}" selected>${esc(v)} (tidak ada lagi)</option>` : ''}${wajib && v ? '' : `<option value="">Tidak dipakai</option>`}${cols.map(([n, h]) => `<option value="${esc(h)}" ${v && sama(h, v) ? 'selected' : ''}>${SKD.huruf(n + 1)} · ${esc(h)}</option>`).join('')}</select>
    ${u ? `<small>Tadinya <b>${esc(W.awal.map[f] ? huruf(W.awal.map[f]) + W.awal.map[f] : 'tidak dipakai')}</b><button type="button" class="btn sm" data-ubalik="map:${f}">Kembalikan</button></small>` : c ? `<small>Contoh isi: ${esc(c.slice(0, 90))}</small>` : ''}</div>`;
}
function isiKoneksi(W) {
  const T = W.t, sib = !!W.sibuk, tes = W.tes;
  return `<div class="grid g2"><label class="of"><span>Nama target</span><input class="inp" id="wNama" value="${esc(T.Nama)}" maxlength="80"></label>
    <label class="of"><span>Web App URL</span><input class="inp mono" id="wUrl" value="${esc(T.WebAppUrl)}" placeholder="https://script.google.com/macros/s/…/exec" style="font-size:12.5px"></label></div>
   ${W.gantiKode || W.rahasia ? `<div class="ukode"><label class="of" style="flex:1 1 260px"><span>Kode rahasia baru</span><input class="inp mono" id="wRahasia" value="${esc(W.rahasia)}" autocomplete="off" placeholder="Ketik, atau klik Buat kode acak"></label><button type="button" class="btn" id="wGen" ${sib ? 'disabled' : ''}>Buat kode acak</button>${W.rahasia ? `<button type="button" class="btn" id="wCopyKode">${ic('copy', 's')}Salin</button>` : ''}<button type="button" class="btn ghost" id="uKodeBatal">Batal, pakai kode lama</button></div>
     <div class="muted" style="font-size:13px"><b>Kode di script sheet harus ikut diganti.</b> Koneksi dites dulu. Kalau gagal, kode lama tetap dipakai.</div>`
    : `<div class="ukode"><b>Kode rahasia</b>${W.lihat ? `<code id="uKode">${esc(W.lihat)}</code><button type="button" class="btn" id="uKodeSalin">${ic('copy', 's')}Salin</button>` : '<span class="pill p-ok">Tersimpan</span>'}<button type="button" class="btn" id="uKodeLihat">${W.lihat ? 'Tutup kode' : 'Lihat kode'}</button><button type="button" class="btn" id="uKodeGanti">Ganti kode</button></div>`}
   <div class="row"><button type="button" class="btn ${konBeda(W) && !tes ? 'ton' : ''}" id="uTes" ${W.muat || sib ? 'disabled' : ''}>${W.muat === 'tes' ? '<span class="bspin"></span>Menghubungi…' : ic('link', 's') + 'Tes koneksi'}</button><button type="button" class="btn" id="wScript" ${sib ? 'disabled' : ''}>${ic('copy', 's')}Salin script penerima</button></div>
   ${tes ? `<div class="muted" style="font-size:13px">Terhubung ke <b>${esc(tes.nama)}</b> · ${tes.tabs.length} tab · script v${tes.versi}${tes.versi < tes.versiTerbaru ? ' (versi terbaru v' + tes.versiTerbaru + ')' : ''} · pencatat edit ${tes.pencatat ? 'terpasang' : '<b style="color:var(--warn)">belum dipasang</b>'}.</div>` : ''}`;
}
function isiTab(W) {
  if (!W.tes) return tungguKon(W);
  const T = W.t, tabs = W.tes.tabs.map(x => x.nama), cocok = T.ModeTab === 'TERBARU' && T.TabNama ? SKD.tabCocok(tabs, T.TabNama) : [], pakai = wzTab(), u = ketTab(T) !== ketTab(W.awal.t);
  return `<div class="choice"><label class="${T.ModeTab === 'FIXED' ? 'on' : ''}"><input type="radio" name="wm" value="FIXED" ${T.ModeTab === 'FIXED' ? 'checked' : ''}><span><b>Tab tetap</b><span class="muted" style="font-size:13px">Data selalu di tab yang sama.</span></span></label>
    <label class="${T.ModeTab === 'TERBARU' ? 'on' : ''}"><input type="radio" name="wm" value="TERBARU" ${T.ModeTab === 'TERBARU' ? 'checked' : ''}><span><b>Tab berganti tiap bulan</b><span class="muted" style="font-size:13px">Hanya tab bulan terbaru yang ditulis.</span></span></label></div>
   ${T.ModeTab === 'TERBARU' ? `<div class="grid g2"><label class="of"><span>Pola nama tab</span><input class="inp mono" id="wPola" value="${esc(T.TabNama)}" placeholder="MMM YYYY"><small>MMM = nama bulan, MM = angka bulan, YYYY/YY = tahun.</small></label>
     <label class="of"><span>Cara menentukan terbaru</span><select class="inp" id="wCara"><option value="TANGGAL_DI_NAMA" ${T.CaraTerbaru !== 'POSISI_TERAKHIR' ? 'selected' : ''}>Baca bulan &amp; tahun dari nama tab</option><option value="POSISI_TERAKHIR" ${T.CaraTerbaru === 'POSISI_TERAKHIR' ? 'selected' : ''}>Tab cocok paling kanan</option></select></label></div>
     <div class="row">${cocok.map(x => `<span class="pill ${x.nama === pakai ? 'p-acc' : 'p-dim'} mono">${esc(x.nama)}${x.nama === pakai ? ' · dipakai' : ''}</span>`).join('') || '<span class="muted">Belum ada tab yang cocok dengan pola.</span>'}</div>`
    : `<label class="of"><span>Tab yang dipakai</span><select class="inp" id="wTab">${opsi(tabs, T.TabNama, '— pilih tab —')}</select></label>`}
   ${u ? `<div class="ukol satu"><small>Tadinya <b>${esc(ketTab(W.awal.t))}</b><button type="button" class="btn sm" data-ubalik="tab">Kembalikan</button></small></div>` : ''}`;
}
const tungguKon = W => W.muat ? `<div class="row" role="status" style="min-height:52px"><span class="bspin"></span><span>${W.muat === 'tes' ? 'Menghubungi sheet…' : 'Membaca judul kolom…'}</span></div>` : `<div class="muted">Bagian ini bisa diubah sesudah koneksi berhasil.</div>`;
const siapKolom = W => W.header ? '' : W.hdrGagal && W.hdrGagal === wzTab() ? `<div class="note crit">${ic('warn', 's')}<span class="tx" style="flex:1">${esc(W.hdrPesan)}</span><button type="button" class="btn sm" id="uUlangKol">Coba lagi</button></div>` : W.tes && !wzTab() ? '<div class="muted">Pilih tab dulu di bagian Tab.</div>' : tungguKon(W);
function isiKolom(W, U) {
  const t0 = siapKolom(W); if (t0) return t0; const H = W.header, F = wzFields(), ada = f => f !== 'KUNCI' && f !== 'UPDATE_SI' && f !== 'UIC', baca = F.filter(([f]) => ada(f)), n = baca.filter(([f]) => W.map[f]).length + W.info.length, hl = hilangUbah(W).filter(x => x.bag === 'kol' && !x.blok), hdr = H[W.hdrRow - 1] || [], cols = hdr.map((h, i) => [i, String(h || '').trim()]).filter(x => x[1]);
  return `${kolUbah(W, 'KUNCI', 'Nomor kontrak', U)}${kolUbah(W, 'UPDATE_SI', 'UPDATE SI (ditulis SKM)', U)}${kolUbah(W, 'UIC', 'UIC (ditulis SKM)', U)}
   ${hl.length ? `<div class="note warn">${ic('warn', 's')}<span class="tx">Kolom yang hanya dibaca tidak ada lagi: ${hl.map(x => esc(x.j) + ' (' + esc(x.l) + ')').join(', ')}. Tidak mengganggu penulisan.</span></div>` : ''}
   <button type="button" class="btn ulain" id="uLain" aria-expanded="${!!W.lain}">Kolom lain dan format <span class="muted">· ${n} kolom dibaca · judul di baris ${W.hdrRow}</span> <span aria-hidden="true">${W.lain ? '▴' : '▾'}</span></button>
   ${W.lain ? `<div class="usub">${baca.map(([f, , l]) => kolUbah(W, f, l + ' (dibaca)', U)).join('')}
     <div class="row"><div><b>Kolom info tambahan</b><div class="muted" style="font-size:13px">Ikut tampil di detail kontrak. Tidak pernah ditulis SKM.</div></div><span class="sp"></span><button type="button" class="btn sm" id="wInfoAdd">${ic('add', 's')}Tambah</button></div>
     ${W.info.map(([l, h], i) => `<div class="row" style="flex-wrap:nowrap"><label class="of" style="flex:1"><span>Label di SKM</span><input class="inp" id="uil${i}" data-winfol="${i}" value="${esc(l)}"></label><select class="inp" style="flex:1" id="uih${i}" data-winfoh="${i}" aria-label="Kolom info ${i + 1}"><option value="">Pilih kolom</option>${h && !cols.some(x => sama(x[1], h)) ? `<option value="${esc(h)}" selected>${esc(h)} (tidak ada lagi)</option>` : ''}${cols.map(([c, x]) => `<option value="${esc(x)}" ${h && sama(x, h) ? 'selected' : ''}>${SKD.huruf(c + 1)} · ${esc(x)}</option>`).join('')}</select><button type="button" class="iconbtn" data-winfox="${i}" aria-label="Hapus">${ic('x', 's')}</button></div>`).join('')}
     <div class="grid g2"><label class="of"><span>Baris judul kolom</span><select class="inp" id="wHdr">${H.map((r, i) => `<option value="${i + 1}" ${W.hdrRow === i + 1 ? 'selected' : ''}>Baris ${i + 1}${(r || []).filter(Boolean).length ? '' : ' (kosong)'}</option>`).join('')}</select></label>
     <label class="of"><span>Format tanggal yang ditulis</span><select class="inp" id="wFmt">${FMT_TGL.map(x => `<option ${W.t.FormatTanggal === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
     <label class="of"><span>Judul lain untuk kolom nomor kontrak (pisah koma, boleh kosong)</span><input class="inp" id="wAlias" value="${esc(W.t.AliasHeaderKunci)}" placeholder="NO KL, NOMOR KONTRAK"></label></div>` : ''}`;
}
function isiBaris(W) { const t0 = siapKolom(W); if (t0) return t0; const cols = (W.header[W.hdrRow - 1] || []).map((h, i) => [i, String(h || '').trim()]).filter(x => x[1]); return wzFilterHtml(cols) + wzTerjemahHtml(); }

function viewUbah(W) {
  if (W.beda || W.baca || !W.awal) return `<div class="ubt"><div class="ukep"><h2>Ubah target</h2></div><div class="card" style="display:flex;flex-direction:column;gap:16px">${W.beda ? bedaHtml(W) : `<div class="row" role="status" style="min-height:90px;justify-content:center"><span class="bspin"></span><span>${esc(W.baca || 'Membuka')}…</span></div>`}</div><div class="row"><button type="button" class="btn" id="wBatal">Batal</button></div></div>`;
  if (W.hal === 'baca') return `<div class="ubt"><div class="ukep"><h2>Cek sebelum simpan</h2></div><div class="card ubaca" role="status"><span class="bspin"></span><div><b>Membaca sheet dengan pengaturan baru…</b><div class="muted" style="font-size:13px"><span data-uest>${estUbah(W)}</span> Tidak ada yang ditulis.</div></div></div></div>`;
  if (W.hal === 'cek') return viewCekUbah(W);
  const U = ubahan(W), bg = (k, isi) => `<section class="ubg ${W.buka === k ? 'on' : ''}"><div class="uh" data-ukep="${k}">${kepalaUbah(W, k, U)}</div>${W.buka === k ? `<div class="uis">${isi()}</div>` : ''}</section>`;
  return `<div class="ubt"><div class="ukep"><button type="button" class="btn ghost" id="wBatal" aria-label="Kembali ke Sheet unit">← Sheet unit</button><h2>Ubah ${esc(W.awal.t.Nama)}</h2><span class="sp"></span>${statusUbah(W)}</div>
   ${W.pulih ? `<div class="note ${W.pulih[0]}">${ic(W.pulih[0] === 'ok' ? 'check' : 'warn', 's')}<span class="tx">${W.pulih[1]}</span></div>` : ''}
   ${W.tesGagal ? `<div class="note crit">${ic('warn', 's')}<span class="tx" style="flex:1"><b>${esc(W.tesGagal)}</b> Pengaturan lama tetap aman.${W.header ? '' : ' Kolom dan tab belum bisa diubah.'}</span></div><div class="row"><button type="button" class="btn" id="uUlang">Coba lagi</button>${W.buka === 'kon' ? '' : '<button type="button" class="btn" id="uUbahKon">Ubah koneksi</button>'}</div>` : ''}
   <div class="muted" style="font-size:13.5px">Klik Ubah di bagian yang mau diganti.</div>
   ${bg('kon', () => isiKoneksi(W))}${bg('tab', () => isiTab(W))}${bg('kol', () => isiKolom(W, U))}${bg('bar', () => isiBaris(W))}
   <div class="ukaki" id="uKaki">${kakiUbahHtml(W, U)}</div></div>`;
}
const pendekUrl = s => { s = String(s); return s.length > 60 ? s.slice(0, 34) + '…' + s.slice(-16) : s; };
function viewCekUbah(W) {
  const r = W.cek, n = r.n || {}, X = r.ubah || {}, U = ubahan(W), timpa = W.isi === 'TIMPA', nB = (X.bersih || []).reduce((s, x) => s + x.n, 0), alarm = Math.max(0, (r.nAlarm ?? r.alarm.length) - (n.biar || 0)), perbarui = (n.tulis || 0) - (n.tulisKosong || 0), aktif = W.awal.aktif, ada = n.tulis || n.biar || nB;
  const til = [[n.tulisKosong, 'sel kosong akan diisi', ''], [perbarui, 'tulisan lama akan diperbarui', ''], [n.biar, 'sel sudah berisi teks lain', 'w'], [r.baru, 'nomor baru masuk Antrean', ''], [n.diluarFilter, 'baris unit lain tidak disentuh', '']].filter(x => x[0] > 0), c = (X.contoh || [])[0];
  return `<div class="ubt"><div class="ukep"><h2>Cek sebelum simpan</h2><span class="sp"></span><span class="pill p-dim">Belum ada yang ditulis</span></div>
   <section class="ubg"><b class="uj">Yang berubah</b>${U.map(x => `<div class="ubr"><span>${esc(x.l)}</span><s>${esc(pendekUrl(x.a))}</s><span aria-hidden="true">→</span><b>${esc(pendekUrl(x.b))}</b></div>`).join('')}</section>
   ${r.batal ? gabungAlarm(r.alarm).slice(0, 6).map(a => `<div class="note crit">${ic('warn', 's')}<span class="tx"><b>${esc(kalAlarm(a.j))}</b> · ${esc(a.txt)}</span></div>`).join('') + '<div class="muted">Belum bisa disimpan. Klik Kembali, lalu perbaiki.</div>' : `
   <section class="ubg"><b class="uj">Yang terjadi di sheet</b>
    ${til.length ? `<div class="utl">${til.map(x => `<div class="${x[2]}"><b>${angka(x[0])}</b><span>${x[1]}</span></div>`).join('')}</div>` : ''}${ada ? '' : `<div class="note ok">${ic('check', 's')}<span class="tx">Sheet terbaca dengan pengaturan baru. Tidak ada sel yang perlu ditulis.</span></div>`}
    ${n.biar ? `<fieldset class="ufs"><legend>${angka(n.biar)} sel yang sudah berisi teks lain</legend>
      <label class="urad ${timpa ? '' : 'on'}"><input type="radio" name="uisi" value="BIAR" ${timpa ? '' : 'checked'}><span><b>Biarkan</b><span>Tidak ditulis, muncul sebagai alarm</span></span></label>
      <label class="urad ${timpa ? 'on' : ''}"><input type="radio" name="uisi" value="TIMPA" ${timpa ? 'checked' : ''}><span><b>Timpa dengan tulisan SKM</b>${c ? `<span>Contoh baris ${c.r}: "${esc(c.now)}" → "${esc(c.v)}"</span>` : ''}</span></label></fieldset>` : ''}
    ${nB ? `<label class="ucb"><input type="checkbox" class="chk" id="uBersih" ${W.bersih ? 'checked' : ''}><span>Kosongkan juga tulisan SKM di kolom lama ${X.bersih.map(x => `<b>${esc(x.huruf)} · ${esc(x.judul)}</b> (${angka(x.n)} sel)`).join(' dan ')}<span class="muted">Hanya sel yang isinya masih sama persis dengan tulisan SKM.</span></span></label>` : ''}
    ${alarm ? `<div class="note warn">${ic('warn', 's')}<span class="tx">${angka(alarm)} alarm lain. Lihat hasil lengkap di bawah.</span></div>` : ''}
    <button type="button" class="btn ulain" id="uRinci" aria-expanded="${!!W.rinci}">Hasil lengkap per nomor <span aria-hidden="true">${W.rinci ? '▴' : '▾'}</span></button>
    ${W.rinci ? `${timpa && n.biar ? '<div class="muted" style="font-size:13px">Tabel ini dihitung dengan pilihan Biarkan.</div>' : ''}${hasilCekHtml({ TargetID: 'WZ', kolom: wzKolom() }, r, S.gsF.WZ || 'tulis')}` : ''}</section>
   ${!aktif ? `<div class="note warn">${ic('warn', 's')}<span class="tx">Sheet ini sedang nonaktif. Pengaturan disimpan, tapi tidak ada yang ditulis sampai diaktifkan.</span></div>` : ''}`}
   <div class="ukaki" id="uKaki">${aktif && ada && !r.batal ? `<label class="ucb uk"><input type="checkbox" class="chk" id="wUpd" ${W.jalankanUpdate ? 'checked' : ''}><span>Langsung <b>tulis ke sheet</b> sesudah disimpan<span class="muted">Kalau tidak dicentang, ditulis pada penulisan berikutnya.</span></span></label>` : ''}<span class="sp"></span><button type="button" class="btn" id="uKembali" ${W.sibuk ? 'disabled' : ''}>Kembali</button><button type="button" class="btn pri" id="uSimpan" ${r.batal || W.sibuk ? 'disabled' : ''}>${W.sibuk === 'simpan' ? '<span class="bspin"></span>Menyimpan…' : 'Simpan perubahan'}</button></div></div>`;
}
/** Perkiraan lama Cek, dari Cek sebelumnya di sheet ini. */
function estUbah(W) { const e = durEst(W.edit, 'cek').ms, j = Date.now() - (W.mulaiCek || Date.now()), s = e - j; return s > 1500 ? `±${durTeks(s)} lagi.` : `Berjalan ${durTeks(j)}, sedikit lebih lama dari biasanya.`; }
setInterval(() => { const el = document.querySelector('[data-uest]'); if (el && S.wz) el.textContent = estUbah(S.wz); }, 1000);

/* ---------------- tombol ---------------- */
function bindBuka(W) { document.querySelectorAll('#content [data-ubuka]').forEach(b => b.onclick = () => { W.buka = W.buka === b.dataset.ubuka ? '' : b.dataset.ubuka; W.pulih = null; renderWz(); }); }
function bindKaki(W) {
  const a = document.getElementById('uBuang'), b = document.getElementById('uCek');
  if (a) a.onclick = () => { const n = ubahan(W).length; if (n < 2 && !W.rahasia) { buangUbah(W); return; } modal('Buang ' + n + ' perubahan?', '<div>Semua isian kembali seperti yang tersimpan.</div>', [{ l: 'Tidak' }, { l: 'Buang perubahan', cls: 'danger', fn: () => { if (S.wz === W) buangUbah(W); } }]); };
  if (b) b.onclick = () => { const U = ubahan(W); if (tahanUbah(W, U)) return; W.pulih = null; if (U.length === 1 && U[0].k === 'nama') return sibukWz(W, 'simpan', () => simpanWz(W, null, true)); cekUbah(W); };
}
async function cekUbah(W) {
  if (W.sibuk || W.muat) return;
  if (!W.tes && !await muatUbah(W)) return;                       // koneksi baru: dites dulu
  if (S.wz !== W) return;
  if (!W.header && W.hdrGagal !== wzTab()) await muatKolomUbah(W);
  if (S.wz !== W || !W.tes) return; const U = ubahan(W); if (!U.length || !W.header || tahanUbah(W, U)) { if (!W.header && !W.buka) W.buka = 'kol'; renderWz(); return; }
  W.sibuk = 'cek'; W.hal = 'baca'; W.cek = null; W.mulaiCek = Date.now(); S.gsF.WZ = 'tulis'; W.rinci = false; renderWz(); window.scrollTo(0, 0);
  const konfig = { target: Object.assign({}, W.t, { TargetID: W.edit, BarisHeader: String(W.hdrRow), VersiScript: String(W.tes.versi) }), kolom: wzKolom(), nilai: wzNilai(), rahasia: W.rahasia || undefined };
  try { const r = await callTahan('target.cek', { id: W.edit, konfig }); durSimpan(W.edit, 'cek', Date.now() - W.mulaiCek); W.cek = r; W.hal = 'cek'; if (r.ubah) { if (!W.isi) W.isi = r.ubah.isi; if (W.bersih === null || W.bersih === undefined) W.bersih = r.ubah.kosongkan; } }
  catch (e) { W.hal = 'isi'; if (S.wz === W) modalGagal(e); } finally { W.sibuk = ''; renderWz(); }
}
function bindUbah(W) {
  const $w = s => document.querySelector('#content ' + s), $$w = s => document.querySelectorAll('#content ' + s), klik = (s, fn) => { const x = $w(s); if (x) x.onclick = fn; }, sibuk = (j, fn) => sibukWz(W, j, fn);
  klik('#wBatal', batalWizard);
  if (W.beda) { bindBeda(W); return; }
  if (W.baca || !W.awal) return;
  if (W.hal === 'baca') return;
  if (W.hal === 'cek') {
    $$w('input[name=uisi]').forEach(x => x.onchange = () => { W.isi = x.value; renderWz(); });
    { const x = $w('#uBersih'), y = $w('#wUpd'); if (x) x.onchange = () => { W.bersih = x.checked; }; if (y) y.onchange = () => { W.jalankanUpdate = y.checked; }; }
    klik('#uRinci', () => { W.rinci = !W.rinci; renderWz(); }); klik('#uKembali', () => { W.hal = 'isi'; renderWz(); });
    $$w('[data-gtutup]').forEach(b => b.onclick = () => { W.rinci = false; renderWz(); });
    $$w('[data-gf]').forEach(b => b.onclick = () => { S.gsF.WZ = b.dataset.gf.split('|')[1]; renderWz(); });
    $$w('[data-gbuka]').forEach(b => b.onclick = () => { S.gsLipat.WZ = !S.gsLipat.WZ; renderWz(); });
    $$w('[data-gk]').forEach(a => a.onclick = e => { e.preventDefault(); if (kontrak(a.dataset.gk)) openDrawer(a.dataset.gk); });
    klik('#uSimpan', () => { const n = W.cek.n || {}, X = W.cek.ubah || {}, nB = (X.bersih || []).reduce((s, x) => s + x.n, 0), ada = n.tulis || n.biar || nB; sibuk('simpan', () => simpanWz(W, { isi: W.isi || 'BIAR', bersih: !!(W.bersih && nB) }, !ada || !W.awal.aktif)); });
    return;
  }
  drafCek(500); bindBuka(W); bindKaki(W); bindIsianWz(W, $w, $$w, sibuk);
  if (!W.tes && !W.muat && !W.tesGagal && !konBeda(W) && !W.sibuk) { muatUbah(W); return; }
  if (W.tes && !W.header && !W.muat) muatKolomUbah(W);
  $$w('[data-ubalik]').forEach(b => b.onclick = () => { balikUbah(W, b.dataset.ubalik); renderWz(); });
  ['#uTes', '#uUlang'].forEach(s => klik(s, () => muatUbah(W)));
  klik('#uUbahKon', () => { W.buka = 'kon'; renderWz(); }); klik('#uUlangKol', () => { W.hdrGagal = ''; renderWz(); }); klik('#uLain', () => { W.lain = !W.lain; renderWz(); });
  klik('#uKodeLihat', async () => { if (W.lihat) { W.lihat = ''; renderWz(); return; } try { W.lihat = (await call('target.rahasia', { id: W.edit })).rahasia; renderWz(); } catch (e) { modalGagal(e); } });
  klik('#uKodeSalin', () => copyText(W.lihat, 'Kode rahasia disalin.', $w('#uKode')));
  klik('#uKodeGanti', () => { W.gantiKode = true; W.lihat = ''; renderWz(); const x = document.getElementById('wRahasia'); if (x) x.focus(); });
  klik('#uKodeBatal', () => { W.gantiKode = false; W.rahasia = ''; koneksiUbah(W); });
}
function ketUbah(d) { const u = d.ubah || []; return u.length ? `${u.length} perubahan: <b>${esc(u.join(', '))}</b>.<br>` : ''; }
