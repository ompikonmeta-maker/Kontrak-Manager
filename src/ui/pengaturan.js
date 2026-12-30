/* ================= F2 · Pengaturan: tahap, kendala, referensi, config (§5.1, §5.2, §5.5) ================= */
S.set = { tab: 'tahap', draft: null, refJenis: 'uic', cfg: null, st: '', stJam: '', stPesan: '', cfgSt: {}, cfgErr: {} };
// F4a.2: tab Nilai Push disembunyikan (UPDATE SI = kendala atau tahap; update detil). Data aturan lama tetap tersimpan.
const TAB_SET = [['tahap', 'Tahap'], ['kendala', 'Kendala'], ['ref', 'Referensi'], ['customer', 'Nama customer'], ['config', 'Pengaturan']];
const NAMA_REF = { uic: 'UIC', segment: 'Segment', populasi: 'Populasi', dokTagih: 'Dokumen tagih' };   // v5.9.0: Jenis dokumen dihapus   // v5.5.0 (3G): selalu mulai dari UIC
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
  if (!S.set.draft && S.set.tab !== 'config' && S.set.tab !== 'customer') S.set.draft = draftAwal();
  const t = S.set.tab;
  return `<div class="dtabs" role="tablist" style="margin-bottom:4px">${TAB_SET.map(([v, l]) => `<button role="tab" data-stab="${v}" class="${t === v ? 'on' : ''}">${l}</button>`).join('')}</div>
   ${t === 'tahap' ? setTahap() : t === 'kendala' ? setKendala() : t === 'push' ? setPush() : t === 'ref' ? setRef() : t === 'customer' ? setCustomer() : setConfig()}`;
}
/* v5.5.0 (Mockup UI4 3B): tersimpan otomatis saat keluar dari kotak / memilih. Tanda status selalu di judul kartu. */
function tandaSimpan(st, jam, pesan, attr) {
  const a = attr || 'id="setSt"';
  if (st === 'simpan') return `<span class="svst" ${a}><span class="bspin" style="width:11px;height:11px"></span>Menyimpan…</span>`;
  if (st === 'ok') return `<span class="svst ok" ${a}>${ic('check', 's')}Tersimpan ${esc(jam)}</span>`;
  if (st === 'gagal') return `<span class="svst bad" ${a} title="${esc(pesan || '')}">${ic('warn', 's')}Gagal menyimpan · <button type="button" class="lnkb" data-ulang="1">Coba lagi</button></span>`;
  if (st === 'tunggu') return `<span class="svst wait" ${a}>${ic('info', 's')}${esc(pesan || 'Lengkapi baris baru untuk menyimpan')}</span>`;
  return `<span class="svst muted" ${a}>Tersimpan otomatis</span>`;
}
function setStatus(st, pesan) {
  S.set.st = st; S.set.stPesan = pesan || ''; if (st === 'ok') S.set.stJam = jamPendek(Date.now());
  const el = document.getElementById('setSt'); if (el) { el.outerHTML = tandaSimpan(st, S.set.stJam, S.set.stPesan); const b = document.querySelector('#setSt [data-ulang]'); if (b) b.onclick = () => simpanOtomatis(0); }
}
/** Baris baru belum lengkap → belum disimpan (bukan galat). */
function draftBelumLengkap() { const L = S.set.draft || []; return L.some(x => x._baru && (!KD.t(x.Kode) || !KD.t(x.Label))) ? 'Isi kode & label baris baru untuk menyimpan' : ''; }
let setT = null, setJalan = false;
function simpanOtomatis(tunda) {
  clearTimeout(setT);
  if (!dirtySet()) return;
  const kurang = draftBelumLengkap(); if (kurang) { setStatus('tunggu', kurang); return; }
  setT = setTimeout(simpanPengaturan, tunda === undefined ? 350 : tunda);
}
/* v5.5.0 (3C): label huruf besar semua → saran kecil, bisa diabaikan (data tidak diubah diam-diam). */
/** v5.13.1: singkatan tetap huruf besar ("SID NOK", "Menunggu TTD"): daftar istilah SKM, kata tanpa huruf hidup, dan kata ≤ 3 huruf yang bukan kata biasa. */
const SINGKATAN = new Set('BAST BAKD BAPP BAUT VSAT TREG TSAT SPPH'.split(' '));
const KATA_PENDEK = new Set('DAN DI KE YA INI ITU ADA TIM PER VIA NON ISI UJI CEK DUA SUB HAL'.split(' '));
const singkatan = w => { const x = w.replace(/[^A-Z0-9]/gi, '').toUpperCase(); return !!x && (SINGKATAN.has(x) || (!KATA_PENDEK.has(x) && (x.length <= 3 || !/[AIUEO]/.test(x)))); };
const kalimat = v => { const x = String(v || '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim().split(' ').map(w => singkatan(w) ? w.toUpperCase() : w.toLowerCase()).join(' '); return x.charAt(0).toUpperCase() + x.slice(1); };
const bisaKecil = v => hurufBesar(v) && kalimat(v) !== String(v).replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
const hurufBesar = v => { const x = String(v || ''); return x.length >= 3 && /[A-Z]{2}/.test(x) && !/[a-z]/.test(x); };
function saranHuruf(L) {
  const t = S.set.tab, xs = L.filter(x => bisaKecil(x.Label)), kunci = 'l:caps-' + t, sudah = String(S.ux[kunci] || '');
  if (!xs.length || xs.map(x => x.Label).join('|') === sudah) return '';
  return `<div class="saran">${ic('info', 's')}<span>${xs.length} label huruf besar semua. Ubah jadi ${xs.slice(0, 3).map(x => `"${esc(kalimat(x.Label))}"`).join(', ')}${xs.length > 3 ? ', …' : ''}?</span><button type="button" class="btn sm" id="capsUbah">Ubah</button><button type="button" class="btn sm ghost" id="capsBiar">Biarkan</button></div>`;
}
/** v5.20.1: BAST berjalan per tahap, sama dengan Beranda. yg 'arsip' / 'ikut' = sisanya: milik kontrak yang diarsipkan / yang ikut kelompok. */
function jumlahOpenPerTahap(yg) {
  const n = {};
  semuaKontrak().forEach(b => { if ((KD.bool(b.k.Arsip) ? 'arsip' : KD.t(b.k.IndukID) ? 'ikut' : '') !== (yg || '')) return; KD.bastOpen(b, D.ref).forEach(x => { n[x.KodeTahap] = (n[x.KodeTahap] || 0) + 1; }); });
  return n;
}
function setTahap() {
  const L = S.set.draft, open = jumlahOpenPerTahap(), arsip = jumlahOpenPerTahap('arsip'), ikut = jumlahOpenPerTahap('ikut'), nK = kontrakAktif().filter(b => bastJalan(b).length).length, tot = o => Object.keys(o).reduce((a, k) => a + o[k], 0), totB = tot(open);
  const plusA = (a, i) => (a ? `<div class="muted arsn" title="BAST berjalan di kontrak yang diarsipkan. Tidak dihitung di Beranda dan menu Kontrak.">+${a.toLocaleString('id-ID')} diarsipkan</div>` : '') + (i ? `<div class="muted arsn" title="Sisa BAST milik kontrak yang ikut BAKD, BAST Eksepsi, atau preceding. Prosesnya sudah diwakili BAST kelompoknya.">+${i.toLocaleString('id-ID')} ikut kelompok</div>` : '');
  return `<div class="card"><h2>Tahapan BAST/BAA ${tip('Urutan menentukan maju/mundur. Kode tidak bisa diubah setelah dibuat. Tahap tidak dihapus, hanya dinonaktifkan (ditolak selama masih ada BAST OPEN di tahap itu). Harus ada tepat satu tahap penutup aktif. Mengubah urutan atau penutup menghitung ulang semua kontrak.')} <small>${L.length} tahap</small><span class="sp"></span>${tandaSimpan(S.set.st, S.set.stJam, S.set.stPesan)}<button class="btn sm" id="tAdd">${ic('add', 's')}Tahap baru</button></h2>
   ${saranHuruf(L)}
   <div class="tbl-wrap"><table class="t" data-hpk="tahap" data-rk="2,6"><thead><tr><th>Urutan</th><th class="dim" style="font-size:11.5px">Kode sistem</th><th style="width:40%">Label</th><th>Batas umur (hari)</th><th>Penutup</th><th>Aktif</th><th class="num">BAST berjalan ${tip('Satu kontrak bisa punya beberapa BAST. Grafik Beranda dihitung per kontrak, jadi angkanya bisa lebih kecil.', 1)}</th></tr></thead><tbody>
   ${L.map((x, i) => `<tr><td>${geser(i, L.length)}</td><td>${x._baru ? `<input class="inp mono" data-tf="Kode" data-i="${i}" aria-label="Kode baris ${i + 1}" value="${esc(x.Kode)}" style="max-width:150px" placeholder="KODE_BARU">` : `<span class="mono dim kdm" style="font-size:11.5px">${esc(x.Kode)}</span>`}</td>
     <td><input class="inp setlbl" data-tf="Label" data-i="${i}" aria-label="Label baris ${i + 1}" value="${esc(x.Label)}" maxlength="60">${x._baru ? '' : `<span class="kdi">${tip('Kode sistem: <span class="mono">' + esc(x.Kode) + '</span>')}</span>`}</td><td><input class="inp tnum" data-tf="BatasAgingHari" data-i="${i}" aria-label="Batas umur (hari) baris ${i + 1}" value="${esc(x.BatasAgingHari)}" style="max-width:90px" inputmode="numeric"></td>
     <td><input type="radio" name="penutup" data-pen="${i}" ${KD.bool(x.Penutup) ? 'checked' : ''} aria-label="Penutup"></td><td>${tog('aktif', i, x.Aktif, 'Aktif')}</td>
     <td class="num">${KD.bool(x.Penutup) ? '<span class="pill p-dim">penutup</span> <span class="muted">—</span>' : open[x.Kode] || arsip[x.Kode] || ikut[x.Kode] ? `<button class="btn sm ghost" data-pindah="${esc(x.Kode)}" title="Pindahkan BAST OPEN ke tahap lain">${open[x.Kode] || 0} · pindahkan</button>${plusA(arsip[x.Kode], ikut[x.Kode])}` : '<span class="muted">0</span>'}</td></tr>`).join('')}
   <tr class="ttot"><td colspan="6"><b>Total</b></td><td class="num"><b class="tnum">${totB.toLocaleString('id-ID')} BAST · ${nK.toLocaleString('id-ID')} kontrak</b>${plusA(tot(arsip), tot(ikut))}</td></tr>
   </tbody></table></div></div>`;
}
function setKendala() {
  const L = S.set.draft, aktif = {}; semuaKontrak().forEach(b => KD.kendalaAktif(b).forEach(k => { aktif[k.Jenis] = (aktif[k.Jenis] || 0) + 1; }));
  return `<div class="card"><h2>Jenis kendala ${tip('Kendala tidak mengubah tahap; pemicu reopen membuka lagi BAST yang sudah close. <b>Dipakai kontrak</b>: masih ada kontrak yang kendala ini belum selesai (klik → menu Kontrak disaring kendala itu). <b>UIC otomatis</b>: saat kendala dipilih, UIC kontrak diganti (COMM-[segment] = COMM- + segment kontrak; Pilih manual = tidak diubah); tanpa kendala = SO-FF. <b>Update detil otomatis</b>: isi Update detil saat kendala dipilih. <b>Arsipkan otomatis</b>: kontrak langsung diarsipkan (bisa dibuka lagi), nilai akhirnya tetap ditulis sekali ke sheet unit. Jenis lama tidak dihapus, hanya dinonaktifkan, supaya riwayat tetap terbaca.')}<span class="sp"></span>${tandaSimpan(S.set.st, S.set.stJam, S.set.stPesan)}<button class="btn sm" id="kAdd">${ic('add', 's')}Jenis baru</button></h2>
   ${saranHuruf(L)}
   <div class="tbl-wrap"><table class="t" data-hpk="kendala" data-rk="2,9"><thead><tr><th>Urutan</th><th class="dim" style="font-size:11.5px">Kode sistem</th><th>Label</th><th>Wajib keterangan</th><th>Memicu reopen</th><th>UIC otomatis</th><th>Update detil otomatis</th><th>Arsipkan otomatis</th><th>Aktif</th><th>Dipakai kontrak</th></tr></thead><tbody>
   ${L.map((x, i) => `<tr><td>${geser(i, L.length)}</td><td>${x._baru ? `<input class="inp mono" data-tf="Kode" data-i="${i}" aria-label="Kode baris ${i + 1}" value="${esc(x.Kode)}" style="max-width:150px" placeholder="KODE_BARU">` : `<span class="mono dim kdm" style="font-size:11.5px">${esc(x.Kode)}</span>`}</td>
     <td><input class="inp setlbl" data-tf="Label" data-i="${i}" aria-label="Label baris ${i + 1}" value="${esc(x.Label)}" maxlength="60">${x._baru ? '' : `<span class="kdi">${tip('Kode sistem: <span class="mono">' + esc(x.Kode) + '</span>')}</span>`}</td><td>${tog('wajib', i, x.WajibKeterangan, 'Wajib keterangan')}</td><td>${tog('reopen', i, x.MemicuReopen, 'Memicu reopen')}</td>
     <td><select class="inp" data-tf="UicOtomatis" data-i="${i}" aria-label="UIC otomatis" style="padding:5px 8px;width:auto">${opsi([['MANUAL', 'Pilih manual'], ['COMM-SEG', 'COMM-[segment]']].concat((D.ref.uic || []).map(u => [u.Kode, u.Kode + (KD.bool(u.Aktif) ? '' : ' (nonaktif)')])), x.UicOtomatis || 'MANUAL')}</select></td>
     <td><input class="inp" data-tf="DetilOtomatis" data-i="${i}" aria-label="Keterangan otomatis baris ${i + 1}" value="${esc(x.DetilOtomatis || '')}" maxlength="200" placeholder="—" style="min-width:140px"></td>
     <td>${tog('arsipk', i, x.Arsipkan, 'Arsipkan otomatis')}</td><td>${tog('aktif', i, x.Aktif, 'Aktif')}</td><td>${aktif[x.Kode] ? `<button class="pill p-warn" style="cursor:pointer;border:0" data-kpakai="${esc(x.Kode)}" title="Buka menu Kontrak, disaring kendala ini">● Masih dipakai · ${aktif[x.Kode]} ›</button>` : '<span class="pill p-dim">Tidak dipakai</span>'}</td></tr>`).join('')}
   </tbody></table></div></div>`;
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
  return c.celah.length ? `<div class="note warn" style="margin-top:12px">${ic('warn', 's')}<span class="tx">Tidak tercakup aturan mana pun: <b>${esc(c.celah.join(', '))}</b>. Sel Kendala Umum kontrak seperti itu tidak diubah dan muncul alarm <b>${esc(kalAlarm('TANPA_ATURAN'))}</b>.</span></div>` : `<div class="note ok" style="margin-top:12px">${ic('check', 's')}<span class="tx">Semua tahap dan kendala aktif tercakup.${c.tanpa.length ? ' ' + c.tanpa.length + ' kontrak tetap tanpa aturan.' : ''}</span></div>`;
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
   ${L.map((x, i) => `<tr><td class="row" style="gap:6px;flex-wrap:nowrap"><b class="tnum" style="width:20px">${i + 1}</b>${geser(i, L.length)}</td><td><select class="inp" data-tf="Kondisi" data-i="${i}" aria-label="Kondisi baris ${i + 1}" style="max-width:330px">${opsi(ops, x.Kondisi)}</select></td>
     <td><input class="inp mono" data-tf="Nilai" data-i="${i}" aria-label="Teks di sheet unit baris ${i + 1}" value="${esc(x.Nilai)}" maxlength="80" style="font-size:12.5px"></td><td>${tog('aktif', i, x.Aktif, 'Aktif')}</td><td class="num tnum" data-hit="${i}">${KD.bool(x.Aktif) ? (hit[x.Kondisi] || 0) : '<span class="muted">—</span>'}</td>
     <td><button class="iconbtn" data-phapus="${i}" aria-label="Hapus aturan">${ic('x', 's')}</button></td></tr>`).join('')}
   </tbody></table></div>
   <div id="pushCelah">${catatanCelahPush({ celah, tanpa })}</div>
   <div class="muted" style="font-size:12px;margin-top:10px">Kolom "Kontrak terkena" dihitung langsung dari draft di layar. Menyimpan aturan menghitung ulang Kendala Umum semua kontrak aktif; sinkron berikutnya (F4a) menyeragamkan semua sheet unit.</div></div>`;
}
function setRef() {
  const L = S.set.draft, j = S.set.refJenis;
  return `<div class="card"><h2>Referensi ${tip('Kode tidak dihapus, hanya dinonaktifkan. Daftar ini dipakai dropdown form dan template upload.')}<span class="sp"></span>${tandaSimpan(S.set.st, S.set.stJam, S.set.stPesan)}</h2>
   <div class="dtabs sm" role="tablist">${Object.keys(NAMA_REF).map(k => `<button role="tab" data-rj="${k}" class="${j === k ? 'on' : ''}">${NAMA_REF[k]}</button>`).join('')}</div>
   <div class="tbl-wrap" style="margin-top:12px"><table class="t"><thead><tr><th>Urutan</th><th class="dim" style="font-size:11.5px">Kode sistem</th><th>Label</th><th>Aktif</th></tr></thead><tbody>
   ${L.map((x, i) => `<tr><td>${geser(i, L.length)}</td><td>${x._baru ? `<input class="inp mono" data-tf="Kode" data-i="${i}" aria-label="Kode baris ${i + 1}" value="${esc(x.Kode)}" style="max-width:180px">` : `<span class="mono dim" style="font-size:11.5px">${esc(x.Kode)}</span>`}</td>
     <td><input class="inp setlbl" data-tf="Label" data-i="${i}" aria-label="Label baris ${i + 1}" value="${esc(x.Label)}" maxlength="80"></td><td>${tog('aktif', i, x.Aktif, 'Aktif')}</td></tr>`).join('')}</tbody></table></div>
   <div class="row" style="margin-top:10px"><button class="btn sm" id="rAdd">${ic('add', 's')}Tambah ${NAMA_REF[j]}</button></div></div>`;
}
/* v5.5.0 (Mockup UI4 9B/9D): Config dikelompokkan, isian sesuai jenis, tersimpan otomatis, nilai salah ditolak sebelum dikirim. */
const FIELD_WAJIB_OPS = [['Customer', 'Customer'], ['EndCustomer', 'End customer'], ['NilaiKontrak', 'Nilai'], ['OrderInternal', 'SO/MI'], ['TahunProject', 'Tahun'], ['Segment', 'Segment'], ['Populasi', 'Populasi'], ['JumlahLokasi', 'Jumlah lokasi'], ['PIC', 'PIC']];
const HARI_OPS = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'].map(h => [h, h.charAt(0) + h.slice(1).toLowerCase()]);
const CFG_GRUP = [
  ['aging', 'Umur di tahap', [['AGING_MENDEKATI_PERSEN', 'Mendekati batas mulai', 'persen dari batas tahap / kendala (warna kuning)', 'num', 50, 95, '%'],
    ['KENDALA_BATAS_HARI', 'Batas kendala', 'hari sebelum kendala aktif masuk Perlu Perhatian', 'num', 1, 365, 'hari'],
    ['TAHAP_REOPEN', 'Tahap tujuan saat reopen', 'tahap bawaan saat BAST dibuka lagi', 'tahap'],
    ['AGING_BATAS', 'Batas Fresh/Warm/Stale', 'dulu untuk warna donut', 'lama']]],
  ['dok', 'Dokumen tagih', [['FIELD_WAJIB', 'Kolom wajib "data lengkap"', 'harus terisi pada kontrak OPEN', 'multi', FIELD_WAJIB_OPS],
    ['DOKTAGIH_DEFAULT_DIRECT', 'Usulan untuk DIRECT', '', 'dok'], ['DOKTAGIH_DEFAULT_INDIRECT', 'Usulan untuk INDIRECT', '', 'dok'], ['DOKTAGIH_DEFAULT_BELUM', 'Usulan bila jenis customer belum jelas', '', 'dok']]],
  ['sinkron', 'Sinkron', [['SINKRON_OTOMATIS', 'Sinkron otomatis', 'tiap 15 menit ke sheet unit', 'bool'], ['SINKRON_JAM', 'Jam aktif', 'WIB, mis. 07:00-20:00', 'text'],
    ['SINKRON_HARI', 'Hari sinkron', '', 'sel', [['SETIAP', 'Setiap hari'], ['KERJA', 'Senin–Jumat']]], ['KONFIRMASI_TAB_BARU', 'Tab bulan baru dikonfirmasi admin', 'sebelum ditulis ke sheet', 'bool'],
    ['CEK_SAJA_HARI', 'Sheet baru mulai "Cek saja"', 'lalu admin diingatkan ganti ke Update', 'num', 0, 60, 'hari'], ['SINKRON_KLIEN_DETIK', 'Tarik perubahan tim', 'browser mengambil perubahan anggota lain', 'num', 15, 300, 'detik']]],
  ['arsip', 'Arsip & backup', [['ARSIP_SETELAH_HARI', 'Pindah ke arsip setelah', 'kontrak CLOSE', 'num', 30, 3650, 'hari'], ['BACKUP_HARI', 'Hari backup mingguan', '', 'sel', HARI_OPS],
    ['BACKUP_JAM', 'Jam backup & tugas harian', 'WIB', 'num', 0, 23, 'jam'], ['BACKUP_SIMPAN', 'Salinan backup disimpan', 'yang lebih lama ke Sampah Drive', 'num', 3, 30, 'salinan']]],
  ['aman', 'Keamanan', [['SESI_JAM', 'Sesi berakhir setelah', 'tanpa aktivitas', 'num', 1, 6, 'jam'], ['LOGIN_GAGAL_MAKS', 'Batas salah password', 'sebelum akun dikunci', 'num', 3, 20, 'kali'],
    ['KUNCI_MENIT', 'Lama akun terkunci', '', 'num', 1, 1440, 'menit'], ['PASSWORD_MIN', 'Panjang minimal password', '', 'num', 6, 64, 'huruf']]],
  ['tampil', 'Tampilan', [['APP_NAMA', 'Nama aplikasi', '', 'text']]]
];
function cekConfig(m, v) {
  if (m[3] === 'num') { if (!/^\d+$/.test(v) || +v < m[4] || +v > m[5]) return `Isi angka ${m[4]}–${m[5]}.`; }
  else if (m[3] === 'date') { if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'Pilih tanggal, atau kosongkan.'; }
  else if (m[3] === 'multi') { if (!v) return 'Pilih minimal satu kolom.'; }
  else if (m[3] === 'text') { if (!v.trim() || v.length > 60) return 'Wajib diisi (maks. 60 karakter).'; }
  return '';
}
function isianConfig(m, v) {
  const k = m[0], e = `data-cfg="${k}" aria-label="${esc(m[1])}"`;
  if (m[3] === 'num') return `<span class="cfgn"><input class="inp tnum" type="text" inputmode="numeric" ${e} value="${esc(v)}">${m[6] ? `<span class="muted">${m[6]}</span>` : ''}</span>`;
  if (m[3] === 'bool') return `<button type="button" class="toggle ${KD.bool(v) ? 'on' : ''}" ${e} data-cfgbool="1" aria-pressed="${KD.bool(v)}"></button>`;
  if (m[3] === 'tahap') return `<select class="inp" ${e}>${opsi(D.ref.tahap.filter(t => t.Aktif && !t.Penutup).map(t => [t.Kode, t.Label]), v)}</select>`;
  if (m[3] === 'dok') return `<select class="inp" ${e}>${opsi((D.ref.dokTagih || []).filter(d => d.Aktif).map(d => [d.Kode, d.Kode]), v)}</select>`;
  if (m[3] === 'sel') return `<select class="inp" ${e}>${opsi(m[4], v)}</select>`;
  if (m[3] === 'date') return `<input class="inp" type="date" ${e} value="${esc(v)}">`;
  if (m[3] === 'multi') { const on = String(v || '').split(',').map(x => x.trim()); return `<div class="cfgm" ${e}>${m[4].map(([f, l]) => `<label class="cfgc ${on.indexOf(f) >= 0 ? 'on' : ''}"><input type="checkbox" value="${f}" ${on.indexOf(f) >= 0 ? 'checked' : ''}>${esc(l)}</label>`).join('')}</div>`; }
  if (m[3] === 'lama') return `<span class="muted tnum">${esc(v)}</span>`;
  return `<input class="inp" ${e} value="${esc(v)}" maxlength="60">`;
}
function setConfig() {
  if (!S.set.cfg) {
    call('config.list').then(r => { S.set.cfg = r.config; rerenderSet(); }).catch(gagal);
    return `<div class="cfgsk">${[0, 1, 2].map(() => `<div class="card"><div class="sk" style="width:120px;height:16px"></div>${[0, 1, 2].map(() => '<div class="skr"><div class="sk"></div><div class="sk" style="width:90px"></div></div>').join('')}</div>`).join('')}</div>`;
  }
  const nilai = {}; S.set.cfg.forEach(c => { nilai[c.key] = c.nilai; });
  const dikenal = new Set(); CFG_GRUP.forEach(g => g[2].forEach(m => dikenal.add(m[0])));
  const lain = S.set.cfg.filter(c => !dikenal.has(c.key)).map(c => [c.key, c.key, c.ket || '', 'text']);
  const grup = CFG_GRUP.concat(lain.length ? [['lain', 'Lainnya', lain]] : []);
  return `<div class="cfgg">${grup.map(([gid, gl, ms]) => { const st = S.set.cfgSt[gid] || {}; return `<div class="card" data-cfgg="${gid}"><h2>${esc(gl)}<span class="sp"></span>${tandaSimpan(st.st, st.jam, st.pesan, `data-cfgst="${gid}"`)}</h2>
    ${ms.filter(m => m[3] !== 'lama').map(m => `<div class="cfgr ${m[3] === 'lama' ? 'old' : ''} ${m[3] === 'multi' ? 'wide' : ''}"><div class="cfgl"><b>${esc(m[1])}</b>${m[3] === 'lama' ? ' <span class="pill p-dim">tidak dipakai lagi</span>' : ''}<small>${esc(m[2])}</small></div>
      <div class="cfgv">${isianConfig(m, nilai[m[0]] !== undefined ? nilai[m[0]] : '')}${S.set.cfgErr[m[0]] ? `<div class="cfge">${esc(S.set.cfgErr[m[0]])}</div>` : ''}</div></div>`).join('')}</div>`; }).join('')}</div>`;
}
async function simpanConfig(key, v, el) {
  const m = CFG_GRUP.reduce((a, g) => a || g[2].find(x => x[0] === key), null) || [key, key, '', 'text'], gid = (CFG_GRUP.find(g => g[2].some(x => x[0] === key)) || ['lain'])[0];
  const lama = (S.set.cfg.find(c => c.key === key) || {}).nilai;
  const salah = cekConfig(m, v);
  S.set.cfgErr[key] = salah;
  const er = el && el.closest('.cfgv'); if (er) { let x = er.querySelector('.cfge'); if (salah) { if (!x) { x = document.createElement('div'); x.className = 'cfge'; er.appendChild(x); } x.textContent = salah; } else if (x) x.remove(); }
  if (salah || String(v) === String(lama)) return;
  const tanda = (st, pesan) => { S.set.cfgSt[gid] = { st, jam: jamPendek(Date.now()), pesan }; const t = document.querySelector(`[data-cfgst="${gid}"]`); if (t) { t.outerHTML = tandaSimpan(st, S.set.cfgSt[gid].jam, pesan, `data-cfgst="${gid}"`); const u = document.querySelector(`[data-cfgst="${gid}"] [data-ulang]`); if (u) u.onclick = () => simpanConfig(key, v, el); } };
  tanda('simpan');
  try {
    const r = await call('config.simpan', { key, nilai: v }); S.app = Object.assign(S.app, r.app);
    const c = S.set.cfg.find(x => x.key === key); if (c) c.nilai = v;
    tanda('ok'); const x = await call('data.ref'); terimaRef(x.ref, x.cfg, x.users);
  } catch (e) { S.set.cfgErr[key] = e.pesan || String(e); tanda('gagal', e.pesan); if (er) { let x = er.querySelector('.cfge'); if (!x) { x = document.createElement('div'); x.className = 'cfge'; er.appendChild(x); } x.textContent = e.pesan || String(e); } }
}
/** v4.7.1: kontrak (juga yang diarsipkan) dengan kendala aktif jenis tertentu → [[bundle, kendala]]. */
function kontrakDenganKendala(kode) { const out = []; semuaKontrak().forEach(b => KD.kendalaAktif(b).forEach(kd => { if (kd.Jenis === kode) out.push([b, kd]); })); return out; }
function lihatKendalaDiKontrak(kode) {
  const pergi = () => goKontrak({ kend: kode, st: '' });
  if (dirtySet() && draftBelumLengkap() && !confirm('Baris baru yang belum lengkap akan dibuang. Lanjut ke menu Kontrak?')) return false;
  S.set.draft = null; pergi();
}
function rerenderSet() {
  const c = document.getElementById('content'); if (!c || S.page !== 'pengaturan') return;
  const sc = window.scrollY, a = document.activeElement, fokus = a && a.dataset && a.dataset.tf ? [a.dataset.tf, a.dataset.i, a.selectionStart] : null;
  c.innerHTML = viewPengaturan(); bindPengaturan(); window.scrollTo(0, sc);
  if (fokus) { const el = c.querySelector(`[data-tf="${fokus[0]}"][data-i="${fokus[1]}"]`); if (el) { el.focus({ preventScroll: true }); if (el.setSelectionRange && fokus[2] != null) try { el.setSelectionRange(fokus[2], fokus[2]); } catch (e) { /* select */ } } }
}
function perbaruiBarSet() { if (S.set.st === 'ok' && dirtySet()) setStatus(''); }
function bindPengaturan() {
  const $p = s => document.querySelector('#content ' + s), $$p = s => document.querySelectorAll('#content ' + s), L = S.set.draft;
  if (!D.siap) { muatData(false).then(rerenderSet).catch(gagal); return; }
  // v5.5.0: pindah tab → perubahan yang lengkap disimpan dulu; baris baru yang belum lengkap ditanyakan
  const pindah = async fn => {
    if (dirtySet()) { if (draftBelumLengkap()) { if (!confirm('Baris baru yang belum lengkap akan dibuang. Lanjut?')) return; } else { clearTimeout(setT); if (!(await simpanPengaturan())) return; } }
    S.set.st = ''; fn(); S.set.draft = null; rerenderSet();
  };
  $$p('[data-stab]').forEach(b => b.onclick = () => pindah(() => { S.set.tab = b.dataset.stab; }));
  if (S.set.tab === 'customer') bindCustomer();
  $$p('[data-rj]').forEach(b => b.onclick = () => pindah(() => { S.set.refJenis = b.dataset.rj; }));
  if ($p('#capsUbah')) $p('#capsUbah').onclick = () => { L.forEach(x => { if (bisaKecil(x.Label)) x.Label = kalimat(x.Label); }); rerenderSet(); simpanOtomatis(0); };
  if ($p('#capsBiar')) $p('#capsBiar').onclick = () => { uxSet('l:caps-' + S.set.tab, L.filter(x => hurufBesar(x.Label)).map(x => x.Label).join('|')); rerenderSet(); };
  const u = $p('#setSt [data-ulang]'); if (u) u.onclick = () => simpanOtomatis(0);
  // Config: simpan saat keluar dari kotak / memilih
  $$p('[data-cfg]').forEach(el => {
    const k = el.dataset.cfg;
    if (el.dataset.cfgbool) el.onclick = () => { const on = !el.classList.contains('on'); el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); simpanConfig(k, on ? 'TRUE' : 'FALSE', el); };
    else if (el.classList.contains('cfgm')) el.onchange = e => { const c = e.target.closest('.cfgc'); if (c) c.classList.toggle('on', e.target.checked); simpanConfig(k, [...el.querySelectorAll('input:checked')].map(x => x.value).join(','), el); };
    else el.onchange = () => simpanConfig(k, el.value.trim(), el);
  });
  // mengetik TIDAK menggambar ulang halaman (C23): data draft diubah, bilah Simpan & angka diperbarui di tempat
  $$p('[data-tf]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    if (el.dataset.tf === 'Kode') { const pos = el.selectionStart, v = el.value.toUpperCase().replace(/\s+/g, '_'); if (v !== el.value) { el.value = v; try { el.setSelectionRange(pos, pos); } catch (e) { /* abaikan */ } } }
    L[+el.dataset.i][el.dataset.tf] = el.value;
    perbaruiBarSet();
    if (S.set.tab === 'push') segarHitungPush();
  }));
  $$p('[data-tf]').forEach(el => { if (el.tagName !== 'SELECT') el.addEventListener('change', () => simpanOtomatis()); else el.addEventListener('change', () => simpanOtomatis()); });
  const flip = (attr, key) => $$p(`[data-${attr}]`).forEach(b => b.onclick = () => { const x = L[+b.dataset[attr]]; x[key] = KD.bool(x[key]) ? 'FALSE' : 'TRUE'; rerenderSet(); simpanOtomatis(); });
  if (S.set.tab === 'kendala') {
    // v4.7.1: menonaktifkan kendala yang masih dipakai → peringatan + daftar kontraknya
    $$p('[data-aktif]').forEach(b => b.onclick = () => { const x = L[+b.dataset.aktif];
      if (!KD.bool(x.Aktif) || x._baru) { x.Aktif = KD.bool(x.Aktif) ? 'FALSE' : 'TRUE'; rerenderSet(); simpanOtomatis(); return; }
      const pakai = kontrakDenganKendala(x.Kode);
      if (!pakai.length) { x.Aktif = 'FALSE'; rerenderSet(); simpanOtomatis(); return; }
      modal('Nonaktifkan ' + esc(x.Label) + '?', `<div class="note warn">${ic('warn', 's')}<span class="tx">Kendala ini masih dipakai <b>${pakai.length} kontrak</b>. Kendala di kontrak itu <b>tidak</b> ikut ditutup; jenis ini hanya tidak bisa dipilih lagi untuk kontrak lain.</span></div>
        <div class="tbl-wrap" style="max-height:260px;overflow:auto"><table class="t" style="font-size:12.5px"><thead><tr><th>Kontrak</th><th>PIC</th><th>Sejak</th></tr></thead><tbody>${pakai.slice(0, 50).map(([b, kd]) => `<tr><td><span class="mono" style="font-size:12px">${esc(b.k.NoKontrak)}</span>${KD.bool(b.k.Arsip) ? ' <span class="pill p-dim" style="font-size:12.5px">diarsipkan</span>' : ''}<div class="muted">${esc(custName(b.k))}</div></td><td>${esc(b.k.PIC || '—')}</td><td class="tnum">${esc(tglId(kd.Mulai))}</td></tr>`).join('')}</tbody></table></div>
        ${pakai.length > 50 ? `<div class="muted" style="font-size:12px">Menampilkan 50 dari ${pakai.length}.</div>` : ''}`,
        [{ l: 'Batal' }, { l: 'Lihat di menu Kontrak', fn: () => lihatKendalaDiKontrak(x.Kode) }, { l: 'Tetap nonaktifkan', pri: true, fn: () => { x.Aktif = 'FALSE'; rerenderSet(); simpanOtomatis(); } }]); });
    $$p('[data-kpakai]').forEach(b => b.onclick = () => lihatKendalaDiKontrak(b.dataset.kpakai));
  } else flip('aktif', 'Aktif');
  flip('wajib', 'WajibKeterangan'); flip('reopen', 'MemicuReopen'); flip('arsipk', 'Arsipkan');
  $$p('[data-pen]').forEach(r => r.onchange = () => { L.forEach((x, i) => { x.Penutup = i === +r.dataset.pen ? 'TRUE' : 'FALSE'; }); rerenderSet(); simpanOtomatis(); });
  $$p('[data-naik]').forEach(b => b.onclick = () => { const i = +b.dataset.naik; [L[i - 1], L[i]] = [L[i], L[i - 1]]; rerenderSet(); simpanOtomatis(700); });
  $$p('[data-turun]').forEach(b => b.onclick = () => { const i = +b.dataset.turun; [L[i + 1], L[i]] = [L[i], L[i + 1]]; rerenderSet(); simpanOtomatis(700); });
  $$p('[data-phapus]').forEach(b => b.onclick = () => { L.splice(+b.dataset.phapus, 1); rerenderSet(); simpanOtomatis(); });
  if ($p('#tAdd')) $p('#tAdd').onclick = () => { const i = L.findIndex(x => KD.bool(x.Penutup)); L.splice(i < 0 ? L.length : i, 0, { Kode: '', Label: '', Penutup: 'FALSE', BatasAgingHari: '14', Aktif: 'TRUE', _baru: true }); rerenderSet(); };
  if ($p('#kAdd')) $p('#kAdd').onclick = () => { L.push({ Kode: '', Label: '', WajibKeterangan: 'TRUE', MemicuReopen: 'FALSE', Aktif: 'TRUE', UicOtomatis: 'MANUAL', DetilOtomatis: '', Arsipkan: 'FALSE', _baru: true }); rerenderSet(); };
  if ($p('#pAdd')) $p('#pAdd').onclick = () => { L.push({ Kondisi: 'KENDALA:*', Nilai: '', Aktif: 'TRUE' }); rerenderSet(); };
  if ($p('#rAdd')) $p('#rAdd').onclick = () => { L.push({ Kode: '', Label: '', Aktif: 'TRUE', _baru: true }); rerenderSet(); };
  $$p('[data-pindah]').forEach(b => b.onclick = () => pindahTahapMassal(b.dataset.pindah));
}
/** v5.5.0: dipanggil otomatis (simpanOtomatis). Mengembalikan true bila tersimpan / tidak ada perubahan. */
async function simpanPengaturan() {
  if (setJalan) { setT = setTimeout(simpanPengaturan, 400); return false; }
  if (!S.set.draft || !dirtySet()) return true;
  const kurang = draftBelumLengkap(); if (kurang) { setStatus('tunggu', kurang); return false; }
  const t = S.set.tab, jenis = S.set.refJenis, kirim = S.set.draft.map(x => { const o = Object.assign({}, x); delete o._baru; delete o.UpdatedAt; delete o.UpdatedBy; return o; }), dikirim = bersihDraft(S.set.draft);
  const aksi = { tahap: 'pengaturan.tahap', kendala: 'pengaturan.kendala', push: 'pengaturan.push', ref: 'pengaturan.ref' }[t];
  setJalan = true; setStatus('simpan');
  try {
    const r = await call(aksi, t === 'ref' ? { jenis, list: kirim } : { list: kirim });
    terimaRef(r.ref);
    if (r.dihitungUlang !== undefined) await muatUlangDiam();
    setJalan = false;
    if (S.set.tab !== t || (t === 'ref' && S.set.refJenis !== jenis)) return true;
    // perubahan yang diketik selama menyimpan tetap ada di draft → disimpan lagi
    if (bersihDraft(S.set.draft) === dikirim) { const baru = S.set.draft.some(x => x._baru); S.set.draft = null; S.set.st = 'ok'; S.set.stJam = jamPendek(Date.now()); if (baru || r.dihitungUlang) rerenderSet(); else setStatus('ok'); }
    else { S.set.draft.forEach(x => { delete x._baru; }); setStatus(''); simpanOtomatis(); }
    if (r.dihitungUlang) toast(r.dihitungUlang + ' kontrak dihitung ulang.');
    return true;
  } catch (e) {
    setJalan = false; setStatus('gagal', e.pesan || String(e));
    if (e.kode === 'MASIH_DIPAKAI') { const m = /Tahap (.+?) masih/.exec(e.pesan || ''); const x = m && D.ref.tahap.find(z => z.Label === m[1]); modal('Tahap masih dipakai', `<div class="note warn">${ic('warn', 's')}<span class="tx">${esc(e.pesan)}</span></div>`, [{ l: 'Kembalikan', fn: () => { S.set.draft = null; S.set.st = ''; rerenderSet(); } }].concat(x ? [{ l: 'Pindahkan BAST', pri: true, fn: () => { pindahTahapMassal(x.Kode); } }] : [])); }
    else modalGagal(e);
    return false;
  }
}
function pindahTahapMassal(dari) {
  const nA = (jumlahOpenPerTahap('arsip')[dari] || 0) + (jumlahOpenPerTahap('ikut')[dari] || 0), n = (jumlahOpenPerTahap()[dari] || 0) + nA, tujuan = D.ref.tahap.filter(t => t.Aktif && !t.Penutup && t.Kode !== dari);
  modal('Pindahkan BAST dari ' + esc(labelTahap(dari)), `<div class="muted">${n} BAST OPEN di tahap ini${nA ? ` (termasuk ${nA} di kontrak yang diarsipkan atau ikut kelompok)` : ''} dipindahkan sekaligus. Setiap perpindahan tercatat di riwayat & Log.</div>
   <label class="of"><span>Ke tahap</span><select class="inp" id="ptKe">${opsi(tujuan.map(t => [t.Kode, t.Label]))}</select></label>
   <label class="of"><span>Keterangan</span><input class="inp" id="ptKet" maxlength="200" placeholder="mis. tahap digabung"></label>`,
   [{ l: 'Batal' }, { l: 'Pindahkan', pri: true, fn: d => {
     const ke = d.querySelector('#ptKe').value, ket = d.querySelector('#ptKet').value;
     const lp = layarProgres('Memindahkan BAST', ['Memindahkan ' + n + ' BAST', 'Menghitung ulang kontrak']); lp.langkah(0);
     call('pengaturan.pindahTahap', { dari, ke, ket }).then(async r => { lp.langkah(1); await muatUlangDiam(); lp.selesai(); S.set.draft = null; rerenderSet(); toast(`${r.dipindah} BAST dipindahkan.`); })
       .catch(e => { lp.selesai(); modalGagal(e); });
   } }]);
}
