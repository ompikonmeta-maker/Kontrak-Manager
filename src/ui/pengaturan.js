/* ================= F2 · Pengaturan: tahap, kendala, Nilai Push, referensi, config (§5.1, §5.2, §5.5) ================= */
S.set = { tab: 'tahap', draft: null, refJenis: 'populasi', cfg: null };
// F4a.2: tab Nilai Push disembunyikan (UPDATE SI = kendala atau tahap; update detil). Data aturan lama tetap tersimpan.
const TAB_SET = [['tahap', 'Tahap'], ['kendala', 'Kendala'], ['ref', 'Referensi'], ['config', 'Config']];
const NAMA_REF = { uic: 'UIC', jenisDok: 'Jenis dok', populasi: 'Populasi', segment: 'Segment', dokTagih: 'Dokumen tagih' };
const salinList = l => (l || []).map(x => Object.assign({}, x));
function draftAwal() {
  const r = D.refRaw, t = S.set.tab;
  if (t === 'tahap') return salinList(r.tahap).sort((a, b) => Number(a.Urutan) - Number(b.Urutan));
  if (t === 'kendala') return salinList(r.kendala).sort((a, b) => Number(a.Urutan) - Number(b.Urutan));
  if (t === 'push') return salinList(r.push).sort((a, b) => Number(a.Urutan) - Number(b.Urutan));
  if (t === 'ref') return salinList(r[S.set.refJenis]).sort((a, b) => Number(a.Urutan) - Number(b.Urutan));
  return null;
}
const bersihDraft = l => JSON.stringify((l || []).map(x => { const o = Object.assign({}, x); delete o.UpdatedAt; delete o.UpdatedBy; delete o.Urutan; delete o._baru; return o; }));
function dirtySet() { return S.set.draft && bersihDraft(S.set.draft) !== bersihDraft(draftAwal()); }
const tog = (attr, i, on, label) => `<button type="button" class="toggle ${KD.bool(on) ? 'on' : ''}" data-${attr}="${i}" aria-pressed="${KD.bool(on)}" aria-label="${esc(label)}"></button>`;
const geser = (i, n) => `<span class="row" style="gap:2px;flex-wrap:nowrap"><button type="button" class="iconbtn" data-naik="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Naik">${ic('up', 's')}</button><button type="button" class="iconbtn" data-turun="${i}" ${i === n - 1 ? 'disabled' : ''} aria-label="Turun" style="transform:scaleY(-1)">${ic('up', 's')}</button></span>`;

function viewPengaturan() {
  if (!D.siap) return '<div class="loading"><div class="spinner"></div>Memuat…</div>';
  if (!S.set.draft && S.set.tab !== 'config') S.set.draft = draftAwal();
  const t = S.set.tab, dirty = t !== 'config' && dirtySet();
  return `<div class="dtabs" role="tablist" style="margin-bottom:4px">${TAB_SET.map(([v, l]) => `<button role="tab" data-stab="${v}" class="${t === v ? 'on' : ''}">${l}</button>`).join('')}</div>
   ${t === 'tahap' ? setTahap() : t === 'kendala' ? setKendala() : t === 'push' ? setPush() : t === 'ref' ? setRef() : setConfig()}
   ${t !== 'config' ? `<div class="bulk" id="setBar" style="position:sticky;bottom:12px" ${dirty ? '' : 'hidden'}><b>Ada perubahan belum disimpan</b><span class="sp"></span><button class="btn sm" id="setBatal">Batal</button><button class="btn sm pri" id="setSimpan">Simpan</button></div>` : ''}`;
}
function jumlahOpenPerTahap() { const n = {}; semuaKontrak().forEach(b => KD.bastOpen(b, D.ref).forEach(x => { n[x.KodeTahap] = (n[x.KodeTahap] || 0) + 1; })); return n; }
function setTahap() {
  const L = S.set.draft, open = jumlahOpenPerTahap(), celah = KD.celahAturan(KD.siapkanRef(Object.assign({}, D.refRaw, { tahap: L.map((x, i) => Object.assign({}, x, { Urutan: String(i + 1) })) })));
  return `<div class="card"><h2>Tahapan BAST/BAA ${tip('Urutan menentukan maju/mundur. Kode tidak bisa diubah setelah dibuat. Tahap tidak dihapus, hanya dinonaktifkan (ditolak selama masih ada BAST OPEN di tahap itu). Harus ada tepat satu tahap penutup aktif. Mengubah urutan atau penutup menghitung ulang semua kontrak.')} <small>${L.length} tahap</small><span class="sp"></span><button class="btn sm" id="tAdd">${ic('add', 's')}Tahap baru</button></h2>
   <div class="tbl-wrap"><table class="t" data-hpk="tahap" data-rk="2,6"><thead><tr><th>Urutan</th><th>Kode</th><th>Label</th><th>Batas aging (hari)</th><th>Penutup</th><th>Aktif</th><th class="num">BAST OPEN</th></tr></thead><tbody>
   ${L.map((x, i) => `<tr><td>${geser(i, L.length)}</td><td>${x._baru ? `<input class="inp mono" data-tf="Kode" data-i="${i}" value="${esc(x.Kode)}" style="max-width:150px" placeholder="KODE_BARU">` : `<span class="mono" style="font-size:12px">${esc(x.Kode)}</span>`}</td>
     <td><input class="inp" data-tf="Label" data-i="${i}" value="${esc(x.Label)}" maxlength="60"></td><td><input class="inp tnum" data-tf="BatasAgingHari" data-i="${i}" value="${esc(x.BatasAgingHari)}" style="max-width:90px" inputmode="numeric"></td>
     <td><input type="radio" name="penutup" data-pen="${i}" ${KD.bool(x.Penutup) ? 'checked' : ''} aria-label="Penutup"></td><td>${tog('aktif', i, x.Aktif, 'Aktif')}</td>
     <td class="num">${open[x.Kode] ? `<button class="btn sm ghost" data-pindah="${esc(x.Kode)}" title="Pindahkan BAST OPEN ke tahap lain">${open[x.Kode]} · pindahkan</button>` : '<span class="muted">0</span>'}</td></tr>`).join('')}
   </tbody></table></div>
   ${celah.length ? `<div class="note warn" style="margin-top:12px">${ic('warn', 's')}<span class="tx">Belum ada aturan Nilai Push untuk: <b>${esc(celah.join(', '))}</b>. Kontrak di tahap itu tidak akan mengubah sel Kendala Umum. Tambahkan aturannya di tab <b>Nilai Push</b>.</span></div>` : ''}</div>`;
}
function setKendala() {
  const L = S.set.draft, aktif = {}; semuaKontrak().forEach(b => KD.kendalaAktif(b).forEach(k => { aktif[k.Jenis] = (aktif[k.Jenis] || 0) + 1; }));
  return `<div class="card"><h2>Jenis kendala <small>kendala tidak mengubah tahap; pemicu reopen membuka lagi BAST yang sudah close</small><span class="sp"></span><button class="btn sm" id="kAdd">${ic('add', 's')}Jenis baru</button></h2>
   <div class="tbl-wrap"><table class="t" data-hpk="kendala" data-rk="2,9"><thead><tr><th>Urutan</th><th>Kode</th><th>Label</th><th>Wajib keterangan</th><th>Memicu reopen</th><th>UIC otomatis</th><th>Update detil otomatis</th><th>Arsipkan otomatis</th><th>Aktif</th><th>Dipakai kontrak</th></tr></thead><tbody>
   ${L.map((x, i) => `<tr><td>${geser(i, L.length)}</td><td>${x._baru ? `<input class="inp mono" data-tf="Kode" data-i="${i}" value="${esc(x.Kode)}" style="max-width:150px" placeholder="KODE_BARU">` : `<span class="mono" style="font-size:12px">${esc(x.Kode)}</span>`}</td>
     <td><input class="inp" data-tf="Label" data-i="${i}" value="${esc(x.Label)}" maxlength="60"></td><td>${tog('wajib', i, x.WajibKeterangan, 'Wajib keterangan')}</td><td>${tog('reopen', i, x.MemicuReopen, 'Memicu reopen')}</td>
     <td><select class="inp" data-tf="UicOtomatis" data-i="${i}" aria-label="UIC otomatis" style="padding:5px 8px;width:auto">${opsi([['MANUAL', 'Pilih manual'], ['COMM-SEG', 'COMM-[segment]']].concat((D.ref.uic || []).map(u => [u.Kode, u.Kode + (KD.bool(u.Aktif) ? '' : ' (nonaktif)')])), x.UicOtomatis || 'MANUAL')}</select></td>
     <td><input class="inp" data-tf="DetilOtomatis" data-i="${i}" value="${esc(x.DetilOtomatis || '')}" maxlength="200" placeholder="—" style="min-width:140px"></td>
     <td>${tog('arsipk', i, x.Arsipkan, 'Arsipkan otomatis')}</td><td>${tog('aktif', i, x.Aktif, 'Aktif')}</td><td>${aktif[x.Kode] ? `<button class="pill p-warn" style="cursor:pointer;border:0" data-kpakai="${esc(x.Kode)}" title="Buka menu Kontrak, disaring kendala ini">● Masih dipakai · ${aktif[x.Kode]} ›</button>` : '<span class="pill p-dim">Tidak dipakai</span>'}</td></tr>`).join('')}
   </tbody></table></div><div class="muted" style="font-size:12px;margin-top:10px"><b>Dipakai kontrak</b>: masih ada kontrak yang kendala ini belum selesai (klik → menu Kontrak disaring kendala itu). <b>UIC otomatis</b>: saat kendala dipilih, UIC kontrak diganti (COMM-[segment] = COMM- + segment kontrak; Pilih manual = tidak diubah); tanpa kendala = SO-FF. <b>Update detil otomatis</b>: isi Update detil saat kendala dipilih. <b>Arsipkan otomatis</b>: kontrak langsung diarsipkan (bisa dibuka lagi), nilai akhirnya tetap ditulis sekali ke sheet unit. Jenis lama tidak dihapus, hanya dinonaktifkan, supaya riwayat tetap terbaca. Jenis baru otomatis tercakup aturan <span class="mono">KENDALA:*</span> bila aturan itu ada.</div></div>`;
}
function opsiKondisi() {
  const o = [['CLOSE', 'CLOSE · kontrak close'], ['SISA_LOKASI', 'SISA_LOKASI · menunggu BAST lanjutan'], ['BELUM_ADA_BAST', 'BELUM_ADA_BAST · belum punya BAST'], ['KENDALA:*', 'KENDALA:* · kendala apa pun']];
  D.ref.kendala.forEach(k => o.push(['KENDALA:' + k.Kode, 'KENDALA:' + k.Kode + ' · ' + k.Label]));
  D.ref.tahap.forEach(t => o.push(['TAHAP:' + t.Kode, 'TAHAP:' + t.Kode + ' · ' + t.Label]));
  return o;
}
function hitungPush(L) {
  const refUji = KD.siapkanRef(Object.assign({}, D.refRaw, { push: L.map((x, i) => Object.assign({}, x, { Urutan: String(i + 1) })) })), hit = {}, tanpa = [];
  semuaKontrak().filter(b => !KD.bool(b.k.Arsip)).forEach(b => { const p = KD.evalPush(b, refUji); if (p.cocok) hit[p.kondisi] = (hit[p.kondisi] || 0) + 1; else tanpa.push(b); });
  return { hit, tanpa, celah: KD.celahAturan(refUji) };
}
function catatanCelahPush(c) {
  return c.celah.length ? `<div class="note warn" style="margin-top:12px">${ic('warn', 's')}<span class="tx">Tidak tercakup aturan mana pun: <b>${esc(c.celah.join(', '))}</b>. Sel Kendala Umum kontrak seperti itu tidak diubah dan muncul alarm <span class="mono">TANPA_ATURAN</span>.</span></div>` : `<div class="note ok" style="margin-top:12px">${ic('check', 's')}<span class="tx">Semua tahap dan kendala aktif tercakup.${c.tanpa.length ? ' ' + c.tanpa.length + ' kontrak tetap tanpa aturan.' : ''}</span></div>`;
}
/** Perbarui angka "Kontrak terkena" & catatan celah tanpa menggambar ulang (supaya kursor tidak hilang). */
function segarHitungPush() {
  const L = S.set.draft, c = hitungPush(L);
  document.querySelectorAll('#content [data-hit]').forEach(td => { const x = L[+td.dataset.hit]; td.innerHTML = x && KD.bool(x.Aktif) ? String(c.hit[x.Kondisi] || 0) : '<span class="muted">—</span>'; });
  const n = document.getElementById('pushCelah'); if (n) n.innerHTML = catatanCelahPush(c);
}
function setPush() {
  const L = S.set.draft, refUji = KD.siapkanRef(Object.assign({}, D.refRaw, { push: L.map((x, i) => Object.assign({}, x, { Urutan: String(i + 1) })) })), celah = KD.celahAturan(refUji), hit = {}, tanpa = [];
  semuaKontrak().filter(b => !KD.bool(b.k.Arsip)).forEach(b => { const p = KD.evalPush(b, refUji); if (p.cocok) hit[p.kondisi] = (hit[p.kondisi] || 0) + 1; else tanpa.push(b); });
  const ops = opsiKondisi();
  return `<div class="card"><h2>Nilai Push · Kendala Umum <small>dibaca dari atas; aturan pertama yang cocok dipakai</small><span class="sp"></span><button class="btn sm" id="pAdd">${ic('add', 's')}Aturan</button></h2>
   <div class="tbl-wrap"><table class="t"><thead><tr><th>#</th><th>Kondisi</th><th>Teks di sheet unit (Kendala Umum)</th><th>Aktif</th><th class="num">Kontrak terkena</th><th></th></tr></thead><tbody>
   ${L.map((x, i) => `<tr><td class="row" style="gap:6px;flex-wrap:nowrap"><b class="tnum" style="width:20px">${i + 1}</b>${geser(i, L.length)}</td><td><select class="inp" data-tf="Kondisi" data-i="${i}" style="max-width:330px">${opsi(ops, x.Kondisi)}</select></td>
     <td><input class="inp mono" data-tf="Nilai" data-i="${i}" value="${esc(x.Nilai)}" maxlength="80" style="font-size:12.5px"></td><td>${tog('aktif', i, x.Aktif, 'Aktif')}</td><td class="num tnum" data-hit="${i}">${KD.bool(x.Aktif) ? (hit[x.Kondisi] || 0) : '<span class="muted">—</span>'}</td>
     <td><button class="iconbtn" data-phapus="${i}" aria-label="Hapus aturan">${ic('x', 's')}</button></td></tr>`).join('')}
   </tbody></table></div>
   <div id="pushCelah">${catatanCelahPush({ celah, tanpa })}</div>
   <div class="muted" style="font-size:12px;margin-top:10px">Kolom "Kontrak terkena" dihitung langsung dari draft di layar. Menyimpan aturan menghitung ulang Kendala Umum semua kontrak aktif; sinkron berikutnya (F4a) menyeragamkan semua sheet unit.</div></div>`;
}
function setRef() {
  const L = S.set.draft, j = S.set.refJenis;
  return `<div class="card"><h2>Referensi <span class="sp"></span><div class="seg" role="group">${Object.keys(NAMA_REF).map(k => `<button data-rj="${k}" class="${j === k ? 'on' : ''}">${NAMA_REF[k]}</button>`).join('')}</div></h2>
   <div class="tbl-wrap" style="margin-top:12px"><table class="t"><thead><tr><th>Urutan</th><th>Kode</th><th>Label</th><th>Aktif</th></tr></thead><tbody>
   ${L.map((x, i) => `<tr><td>${geser(i, L.length)}</td><td>${x._baru ? `<input class="inp mono" data-tf="Kode" data-i="${i}" value="${esc(x.Kode)}" style="max-width:180px">` : `<span class="mono" style="font-size:12px">${esc(x.Kode)}</span>`}</td>
     <td><input class="inp" data-tf="Label" data-i="${i}" value="${esc(x.Label)}" maxlength="80"></td><td>${tog('aktif', i, x.Aktif, 'Aktif')}</td></tr>`).join('')}</tbody></table></div>
   <div class="row" style="margin-top:10px"><button class="btn sm" id="rAdd">${ic('add', 's')}Tambah ${NAMA_REF[j]}</button><span class="sp"></span><span class="muted" style="font-size:12px">Kode tidak dihapus, hanya dinonaktifkan. Daftar ini dipakai dropdown form dan template upload.</span></div></div>`;
}
function setConfig() {
  if (!S.set.cfg) { call('sistem.info').then(r => { S.set.cfg = r.config; rerenderSet(); }).catch(gagal); return '<div class="loading"><div class="spinner"></div>Memuat config…</div>'; }
  return `<div class="card"><h2>Config</h2><div class="tbl-wrap"><table class="t"><thead><tr><th>Key</th><th>Nilai</th><th>Arti</th><th></th></tr></thead><tbody>${S.set.cfg.map(c => `<tr><td class="mono" style="font-size:12px">${esc(c.key)}</td><td><input class="inp" data-cfg="${esc(c.key)}" value="${esc(c.nilai)}" aria-label="${esc(c.key)}" style="max-width:280px"></td><td class="muted" style="font-size:12.5px">${esc(c.ket)}</td><td><button class="btn sm" data-cfgsave="${esc(c.key)}">Simpan</button></td></tr>`).join('')}</tbody></table></div></div>`;
}
/** v4.7.1: kontrak (juga yang diarsipkan) dengan kendala aktif jenis tertentu → [[bundle, kendala]]. */
function kontrakDenganKendala(kode) { const out = []; semuaKontrak().forEach(b => KD.kendalaAktif(b).forEach(kd => { if (kd.Jenis === kode) out.push([b, kd]); })); return out; }
function lihatKendalaDiKontrak(kode) {
  const pergi = () => goKontrak({ kend: kode, st: '' });
  if (dirtySet()) { if (!confirm('Perubahan Pengaturan belum disimpan akan dibuang. Lanjut ke menu Kontrak?')) return false; S.set.draft = null; }
  pergi();
}
function rerenderSet() {
  const c = document.getElementById('content'); if (!c || S.page !== 'pengaturan') return;
  const sc = window.scrollY, a = document.activeElement, fokus = a && a.dataset && a.dataset.tf ? [a.dataset.tf, a.dataset.i, a.selectionStart] : null;
  c.innerHTML = viewPengaturan(); bindPengaturan(); window.scrollTo(0, sc);
  if (fokus) { const el = c.querySelector(`[data-tf="${fokus[0]}"][data-i="${fokus[1]}"]`); if (el) { el.focus({ preventScroll: true }); if (el.setSelectionRange && fokus[2] != null) try { el.setSelectionRange(fokus[2], fokus[2]); } catch (e) { /* select */ } } }
}
function perbaruiBarSet() { const bar = document.getElementById('setBar'); if (bar) bar.hidden = !dirtySet(); }
function bindPengaturan() {
  const $p = s => document.querySelector('#content ' + s), $$p = s => document.querySelectorAll('#content ' + s), L = S.set.draft;
  if (!D.siap) { muatData(false).then(rerenderSet).catch(gagal); return; }
  $$p('[data-stab]').forEach(b => b.onclick = () => {
    if (dirtySet() && !confirm('Perubahan belum disimpan akan dibuang. Lanjut?')) return;
    S.set.tab = b.dataset.stab; S.set.draft = null; rerenderSet();
  });
  $$p('[data-rj]').forEach(b => b.onclick = () => { if (dirtySet() && !confirm('Perubahan belum disimpan akan dibuang. Lanjut?')) return; S.set.refJenis = b.dataset.rj; S.set.draft = null; rerenderSet(); });
  // mengetik TIDAK menggambar ulang halaman (C23): data draft diubah, bilah Simpan & angka diperbarui di tempat
  $$p('[data-tf]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    if (el.dataset.tf === 'Kode') { const pos = el.selectionStart, v = el.value.toUpperCase().replace(/\s+/g, '_'); if (v !== el.value) { el.value = v; try { el.setSelectionRange(pos, pos); } catch (e) { /* abaikan */ } } }
    L[+el.dataset.i][el.dataset.tf] = el.value;
    perbaruiBarSet();
    if (S.set.tab === 'push') segarHitungPush();
  }));
  const flip = (attr, key) => $$p(`[data-${attr}]`).forEach(b => b.onclick = () => { const x = L[+b.dataset[attr]]; x[key] = KD.bool(x[key]) ? 'FALSE' : 'TRUE'; rerenderSet(); });
  if (S.set.tab === 'kendala') {
    // v4.7.1: menonaktifkan kendala yang masih dipakai → peringatan + daftar kontraknya
    $$p('[data-aktif]').forEach(b => b.onclick = () => { const x = L[+b.dataset.aktif];
      if (!KD.bool(x.Aktif) || x._baru) { x.Aktif = KD.bool(x.Aktif) ? 'FALSE' : 'TRUE'; rerenderSet(); return; }
      const pakai = kontrakDenganKendala(x.Kode);
      if (!pakai.length) { x.Aktif = 'FALSE'; rerenderSet(); return; }
      modal('Nonaktifkan ' + esc(x.Label) + '?', `<div class="note warn">${ic('warn', 's')}<span class="tx">Kendala ini masih dipakai <b>${pakai.length} kontrak</b>. Kendala di kontrak itu <b>tidak</b> ikut ditutup; jenis ini hanya tidak bisa dipilih lagi untuk kontrak lain.</span></div>
        <div class="tbl-wrap" style="max-height:260px;overflow:auto"><table class="t" style="font-size:12.5px"><thead><tr><th>Kontrak</th><th>PIC</th><th>Sejak</th></tr></thead><tbody>${pakai.slice(0, 50).map(([b, kd]) => `<tr><td><span class="mono" style="font-size:12px">${esc(b.k.NoKontrak)}</span>${KD.bool(b.k.Arsip) ? ' <span class="pill p-dim" style="font-size:12.5px">diarsipkan</span>' : ''}<div class="muted">${esc(custName(b.k))}</div></td><td>${esc(b.k.PIC || '—')}</td><td class="tnum">${esc(String(kd.Mulai).slice(0, 10))}</td></tr>`).join('')}</tbody></table></div>
        ${pakai.length > 50 ? `<div class="muted" style="font-size:12px">Menampilkan 50 dari ${pakai.length}.</div>` : ''}`,
        [{ l: 'Batal' }, { l: 'Lihat di menu Kontrak', fn: () => lihatKendalaDiKontrak(x.Kode) }, { l: 'Tetap nonaktifkan', pri: true, fn: () => { x.Aktif = 'FALSE'; rerenderSet(); } }]); });
    $$p('[data-kpakai]').forEach(b => b.onclick = () => lihatKendalaDiKontrak(b.dataset.kpakai));
  } else flip('aktif', 'Aktif');
  flip('wajib', 'WajibKeterangan'); flip('reopen', 'MemicuReopen'); flip('arsipk', 'Arsipkan');
  $$p('[data-pen]').forEach(r => r.onchange = () => { L.forEach((x, i) => { x.Penutup = i === +r.dataset.pen ? 'TRUE' : 'FALSE'; }); rerenderSet(); });
  $$p('[data-naik]').forEach(b => b.onclick = () => { const i = +b.dataset.naik; [L[i - 1], L[i]] = [L[i], L[i - 1]]; rerenderSet(); });
  $$p('[data-turun]').forEach(b => b.onclick = () => { const i = +b.dataset.turun; [L[i + 1], L[i]] = [L[i], L[i + 1]]; rerenderSet(); });
  $$p('[data-phapus]').forEach(b => b.onclick = () => { L.splice(+b.dataset.phapus, 1); rerenderSet(); });
  if ($p('#tAdd')) $p('#tAdd').onclick = () => { const i = L.findIndex(x => KD.bool(x.Penutup)); L.splice(i < 0 ? L.length : i, 0, { Kode: '', Label: '', Penutup: 'FALSE', BatasAgingHari: '14', Aktif: 'TRUE', _baru: true }); rerenderSet(); };
  if ($p('#kAdd')) $p('#kAdd').onclick = () => { L.push({ Kode: '', Label: '', WajibKeterangan: 'TRUE', MemicuReopen: 'FALSE', Aktif: 'TRUE', UicOtomatis: 'MANUAL', DetilOtomatis: '', Arsipkan: 'FALSE', _baru: true }); rerenderSet(); };
  if ($p('#pAdd')) $p('#pAdd').onclick = () => { L.push({ Kondisi: 'KENDALA:*', Nilai: '', Aktif: 'TRUE' }); rerenderSet(); };
  if ($p('#rAdd')) $p('#rAdd').onclick = () => { L.push({ Kode: '', Label: '', Aktif: 'TRUE', _baru: true }); rerenderSet(); };
  if ($p('#setBatal')) $p('#setBatal').onclick = () => { S.set.draft = null; rerenderSet(); };
  if ($p('#setSimpan')) $p('#setSimpan').onclick = simpanPengaturan;
  $$p('[data-pindah]').forEach(b => b.onclick = () => pindahTahapMassal(b.dataset.pindah));
  $$p('[data-cfgsave]').forEach(b => b.onclick = async () => {
    const key = b.dataset.cfgsave, nilai = document.querySelector(`[data-cfg="${key}"]`).value; busy(b, true);
    try { const r = await call('config.simpan', { key, nilai }); toast(r.berubah ? `${key} disimpan.` : 'Tidak ada perubahan.'); S.app = Object.assign(S.app, r.app); S.set.cfg = null; const x = await call('data.ref'); terimaRef(x.ref, x.cfg, x.users); rerenderSet(); }
    catch (e) { modalGagal(e); } finally { busy(b, false); }
  });
}
async function simpanPengaturan() {
  const t = S.set.tab, list = S.set.draft.map(x => { const o = Object.assign({}, x); delete o._baru; delete o.UpdatedAt; delete o.UpdatedBy; return o; });
  const aksi = { tahap: 'pengaturan.tahap', kendala: 'pengaturan.kendala', push: 'pengaturan.push', ref: 'pengaturan.ref' }[t];
  const b = document.getElementById('setSimpan'); busy(b, true);
  try {
    const r = await call(aksi, t === 'ref' ? { jenis: S.set.refJenis, list } : { list });
    terimaRef(r.ref); S.set.draft = null;
    if (r.dihitungUlang !== undefined) await muatUlangDiam();
    rerenderSet();
    toast(r.berubah ? 'Pengaturan disimpan' + (r.dihitungUlang ? ` · ${r.dihitungUlang} kontrak dihitung ulang` : '') + '.' : 'Tidak ada perubahan.');
  } catch (e) {
    busy(b, false);
    if (e.kode === 'MASIH_DIPAKAI') { const m = /Tahap (.+?) masih/.exec(e.pesan || ''); const x = m && D.ref.tahap.find(z => z.Label === m[1]); modal('Tahap masih dipakai', `<div class="note warn">${ic('warn', 's')}<span class="tx">${esc(e.pesan)}</span></div>`, [{ l: 'Tutup' }].concat(x ? [{ l: 'Pindahkan BAST', pri: true, fn: () => { pindahTahapMassal(x.Kode); } }] : [])); }
    else modalGagal(e);
  }
}
function pindahTahapMassal(dari) {
  const n = jumlahOpenPerTahap()[dari] || 0, tujuan = D.ref.tahap.filter(t => t.Aktif && !t.Penutup && t.Kode !== dari);
  modal('Pindahkan BAST dari ' + esc(labelTahap(dari)), `<div class="muted">${n} BAST OPEN di tahap ini dipindahkan sekaligus. Setiap perpindahan tercatat di riwayat & Log.</div>
   <label class="of"><span>Ke tahap</span><select class="inp" id="ptKe">${opsi(tujuan.map(t => [t.Kode, t.Label]))}</select></label>
   <label class="of"><span>Keterangan</span><input class="inp" id="ptKet" maxlength="200" placeholder="mis. tahap digabung"></label>`,
   [{ l: 'Batal' }, { l: 'Pindahkan', pri: true, fn: d => {
     const ke = d.querySelector('#ptKe').value, ket = d.querySelector('#ptKet').value;
     const lp = layarProgres('Memindahkan BAST', ['Memindahkan ' + n + ' BAST', 'Menghitung ulang kontrak']); lp.langkah(0);
     call('pengaturan.pindahTahap', { dari, ke, ket }).then(async r => { lp.langkah(1); await muatUlangDiam(); lp.selesai(); S.set.draft = null; rerenderSet(); toast(`${r.dipindah} BAST dipindahkan.`); })
       .catch(e => { lp.selesai(); modalGagal(e); });
   } }]);
}
