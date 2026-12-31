/* ================= F4a · Google Sheet: target, wizard, Cek saja, Update (§8) ================= */
Object.assign(S, { gs: null, gsCek: {}, gsF: {}, gsSibuk: {}, wz: null, posisi: {}, gsBuka: store.get('skm-gs-buka') || '', gsMassal: null, gsRiw: {} });
const dtk = ms => (ms / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' dtk';
/* v4.7.0 · perkiraan durasi Cek / Update: dari durasi sebelumnya per sheet (disimpan di browser ini), selain itu rata-rata sheet lain, selain itu bawaan */
S.gsMulai = {};
const DUR_BAWAAN = { cek: 15000, update: 25000 };
function durData() { try { return JSON.parse(store.get('skm-dur') || '{}') || {}; } catch (e) { return {}; } }
function durEst(id, jenis) {
  const d = durData(); if (d[id] && d[id][jenis]) return { ms: d[id][jenis], dari: 'sheet ini' };
  const lain = Object.keys(d).map(k => d[k][jenis]).filter(Boolean);
  return lain.length ? { ms: Math.round(lain.reduce((a, b) => a + b, 0) / lain.length), dari: 'rata-rata sheet lain' } : { ms: DUR_BAWAAN[jenis] || 20000, dari: 'perkiraan awal' };
}
function durSimpan(id, jenis, ms) { if (!DUR_BAWAAN[jenis] || !(ms > 0)) return; const d = durData(); d[id] = d[id] || {}; d[id][jenis] = d[id][jenis] ? Math.round(d[id][jenis] * 0.4 + ms * 0.6) : ms; store.set('skm-dur', JSON.stringify(d)); }
const durTeks = ms => ms < 60000 ? Math.max(1, Math.round(ms / 1000)) + ' dtk' : (ms / 60000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' mnt';
const jamTeks = ms => new Date(Date.now() + ms).toTimeString().slice(0, 5);
/** Sisa waktu satu sheet yang sedang dicek/diupdate. */
function sisaSatu(id) {
  const jenis = S.gsSibuk[id], t0 = S.gsMulai[id]; if (!DUR_BAWAAN[jenis] || !t0) return null;
  const e = durEst(id, jenis), jalan = Date.now() - t0; return { sisa: Math.max(0, e.ms - jalan), jalan, est: e.ms, dari: e.dari, jenis };
}
function estSatuHtml(id) {
  const x = sisaSatu(id); if (!x) return '';
  if (PUTUS[id]) return 'sambungan sempat putus · mengambil hasilnya dari server…';
  return x.sisa > 1500 ? `±${durTeks(x.sisa)} lagi · selesai ±${jamTeks(x.sisa)}` : `berjalan ${durTeks(x.jalan)} · lebih lama dari biasanya, tunggu…`;
}
/** Sisa waktu Cek semua / Update semua: sheet yang sedang jalan + yang masih antre. */
function sisaMassal(M) {
  if (!M || !M.jalan) return null; let sisa = 0;
  M.ids.forEach(id => { const x = M.st[id] || {}; if (x.st === 'antre') sisa += durEst(id, M.jenis).ms; else if (x.st === 'jalan') { const s1 = sisaSatu(id); sisa += s1 ? s1.sisa : 0; } });
  return sisa;
}
function tickEstimasi() {
  document.querySelectorAll('[data-gest]').forEach(el => { el.textContent = estSatuHtml(el.dataset.gest); });
  const M = S.gsMassal, sm = sisaMassal(M), em = document.querySelector('[data-gest-m]');
  if (em) em.textContent = sm === null ? '' : sm > 1500 ? '· perkiraan ±' + durTeks(sm) + ' lagi (selesai ±' + jamTeks(sm) + ')' : '· hampir selesai…';
  // indikator di halaman lain: proses tetap jalan selama tab browser ini terbuka
  let chip = document.getElementById('bgJob');
  const aktif = Object.keys(S.gsSibuk).filter(id => DUR_BAWAAN[S.gsSibuk[id]]);
  if ((!aktif.length && !(M && M.jalan)) || S.page === 'gsheet') { if (chip) chip.remove(); return; }
  if (!chip) { chip = document.createElement('button'); chip.id = 'bgJob'; chip.className = 'bgjob'; chip.onclick = () => go('gsheet'); document.body.appendChild(chip); }
  const nama = id => ((S.gs && S.gs.targets.find(t => t.TargetID === id)) || {}).Nama || id;
  let teks;
  if (M && M.jalan) { const sel = M.ids.filter(id => ['antre', 'jalan'].indexOf((M.st[id] || {}).st) < 0).length; teks = (M.jenis === 'update' ? 'Menulis ke semua sheet' : 'Mengecek semua sheet') + ' · ' + sel + '/' + M.ids.length + (sm > 1500 ? ' · ±' + durTeks(sm) + ' lagi' : ' · hampir selesai'); }
  else { const id = aktif[0], x = sisaSatu(id); teks = (S.gsSibuk[id] === 'update' ? 'Menulis ke' : 'Mengecek') + ' ' + nama(id) + (x && x.sisa > 1500 ? ' · ±' + durTeks(x.sisa) + ' lagi' : ' · hampir selesai') + (aktif.length > 1 ? ' · +' + (aktif.length - 1) + ' lain' : ''); }
  chip.innerHTML = '<span class="bspin"></span>' + esc(teks) + ' <span style="opacity:.7">· lihat</span>';
}
setInterval(tickEstimasi, 1000);
/** Rincian waktu: total, tiap panggilan ke sheet unit, dan sisanya di SKM (baca/tulis database). */
/** v5.14.0 (5I): hasilnya satu kalimat; rincian waktu dilipat. */
const selesaiHtml = w => `<details class="wrinci"><summary>Selesai dalam ${w.total < 950 ? 'kurang dari 1' : Math.round(w.total / 1000).toLocaleString('id-ID')} detik.<span> Rincian waktu</span></summary><div>${waktuHtml(w)}</div></details>`;
const ARAH_KAL = { TULIS: 'SKM menulis', KUNCI: 'Dicocokkan lewat', BACA: 'SKM membaca' };
const waktuHtml = w => `Total ${dtk(w.total)} · ke sheet unit: ${w.sheet.map(x => x.aksi + ' ' + dtk(x.ms) + (x.gagal ? ' (gagal)' : '')).join(', ') || '—'}${w.penerima ? ` (di dalam script penerima: buka ${dtk(w.penerima.buka || 0)}, judul ${dtk(w.penerima.judul || 0)}, data ${dtk(w.penerima.data || 0)}, rumus ${dtk(w.penerima.rumus || 0)})` : ''} · di SKM ${dtk(w.skm)}${(w.skmLangkah || []).length ? ' (' + w.skmLangkah.map(x => x.nama + ' ' + dtk(x.ms)).join(', ') + ')' : ''}`;
const ACT_GS = { ABAI: ['p-dim', 'Sudah diabaikan di Antrean'], TIDAK_ADA: ['p-dim', 'Nilai tidak tersedia di sheet · tidak ditulis'], VERIF: ['p-info', 'Perlu verifikasi · belum dikirim'], TANPA_TERJEMAH: ['p-crit', 'Belum ada terjemahan nilai'], TULIS: ['p-acc', 'Tulis'], SAMA: ['p-dim', 'Sudah sama'], SELESAI: ['p-ok', 'Closed · tidak ditulis lagi'], ARSIP_DITULIS: ['p-dim', 'Diarsipkan · tidak ditulis lagi'], LUAR: ['p-warn', 'Diubah di luar SKM · tidak ditimpa'],
  FORMULA: ['p-crit', 'Berisi rumus · tidak ditimpa'], TANPA_ATURAN: ['p-crit', 'Tanpa aturan Nilai Push'], MULTI: ['p-crit', 'Lebih dari satu nomor'], BARU: ['p-info', 'Belum terdaftar di SKM'],
  BUKAN: ['p-dim', 'Bukan nomor kontrak'], ARSIP: ['p-dim', 'Kontrak lama (arsip) · dilewati'], DIARSIPKAN: ['p-dim', 'Diarsipkan · dilewati'] };
const labelField = f => SKD.infoField(f)[1];
/* v5.5.0 (3F): kode alarm mesin → kalimat */
const ALARM_KAL = { PINDAH_UIC: 'UIC di sheet bukan FF', TANPA_TERJEMAH: 'Nilai UIC di sheet belum diterjemahkan', DIUBAH_LUAR: 'Sel diubah di luar SKM', FORMULA: 'Sel berisi rumus, tidak ditimpa',
  MULTI_NOMOR: 'Lebih dari satu nomor dalam satu sel', TAB_BERGANTI: 'Tab bulan baru terdeteksi', KOLOM_BERUBAH: 'Judul kolom di sheet berubah', TANPA_ATURAN: 'Tidak ada aturan nilai' };
const kalAlarm = j => ALARM_KAL[j] || String(j || '').replace(/_/g, ' ').toLowerCase().replace(/^./, c => c.toUpperCase());
/** v5.13.1: ringkasan sinkron dari server masih memuat kode ("Update ditahan: KOLOM_BERUBAH") → kalimat. */
/** Jenis di riwayat sinkron (Log: CEK / UPDATE / BATAL) → kata yang sama dengan tombolnya. */
const jenisSinkron = j => ({ CEK: 'Cek', UPDATE: 'Tulis', BATAL: 'Batal' })[j] || String(j || '');
const pesanGs0 = s => String(s || '').replace(/(^|: )([A-Z]+(?:_[A-Z]+)+)\b/g, (m, a, j) => a + (a ? kalAlarm(j).replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase()) : kalAlarm(j)));
/** v5.21.0 (B6): ringkasan server "957 baris cocok · 3 sel akan ditulis · 51 alarm · 2 nomor baru" → kalimat. Berlaku juga untuk ringkasan lama yang sudah tersimpan. */
const pesanGs = s => {
  const m = /^(\d+) baris cocok · (\d+) sel (akan ditulis|ditulis)(?: · (\d+) alarm)?(?: · (\d+) nomor baru)?$/.exec(String(s || ''));
  if (!m) return pesanGs0(String(s || '').replace(/^Update (ditahan|dibatalkan): /, (x, k) => k === 'ditahan' ? 'Belum ditulis: ' : 'Batal ditulis: ').replace('jalankan Cek saja / Update', 'klik Cek dulu, lalu Tulis ke sheet'));
  const tulis = Number(m[2]), alarm = Number(m[4] || 0), baru = Number(m[5] || 0);
  return angka(m[1]) + ' baris cocok dengan SKM.' + (tulis ? ' ' + angka(tulis) + ' sel ' + m[3] + '.' : '') + (alarm ? ' ' + angka(alarm) + ' perlu dicek.' : '') + (baru ? ' ' + angka(baru) + ' nomor baru.' : '') + (!tulis && !alarm ? ' Tidak ada yang perlu ditulis.' : '');
};
/** Rincian pendek alarm: nilai yang tertulis di sheet / nilai SKM (diambil dari teks server). */
const rinciAlarm = a => { const m = /tertulis "([^"]*)"/.exec(a.txt || '') || /Nilai SKM "([^"]*)"/.exec(a.txt || '') || /→ "([^"]*)"/.exec(a.txt || ''); return m ? m[1] : ''; };
const jmlAlarm = id => ((D.targets || []).find(x => x.TargetID === id) || {}).alarm || [];
/** v5.20.1: jumlah alarm satu sheet dari server = angka di Hasil terakhir, Status, Perlu Perhatian, dan Beranda. */
const nAlarm = id => { const t = (D.targets || []).find(x => x.TargetID === id) || {}; return t.nAlarm ?? (t.alarm || []).length; };
const statusPillGs = t => { const n = nAlarm(t.TargetID);
  if ((t.StatusTerakhir === 'PERINGATAN' || t.StatusTerakhir === 'ALARM') && n) return `<button type="button" class="pill ${t.StatusTerakhir === 'ALARM' ? 'p-crit' : 'p-warn'} galm" data-galarm="${esc(t.TargetID)}" title="Lihat daftar alarm sheet ini">${ic('warn', 's')}${n} alarm ›</button>`; const m = { OK: ['p-ok', 'OK'], PERINGATAN: ['p-warn', 'Ada alarm'], ALARM: ['p-crit', 'Perlu dicek'], ERROR: ['p-crit', 'Error'], BARU: ['p-dim', 'Belum dicek'] }[t.StatusTerakhir] || ['p-dim', t.StatusTerakhir || '—']; return `<span class="pill ${m[0]}">${m[1]}</span>`; };
const waktuPendek = w => w ? wkt(w) : '—';   // v5.5.0: satu format waktu (3A)

/* ---------------- ringkasan untuk Dashboard, Perlu Perhatian, panel detail ---------------- */
function syncKartu() {
  const ts = (D.targets || []).filter(t => t.Aktif);
  return `<div class="card"><h2>Status sinkron ke sheet unit<span class="sp"></span>${can('sinkron.jalankan') ? `<button class="btn sm" data-go2="gsheet">Sheet unit ${ic('chevR', 's')}</button>` : ''}</h2>
   ${ts.length ? `<div class="syncs">${ts.map(t => { const dicek = [t.TerakhirCek || '', t.DilihatOtomatis || ''].sort().pop(), takUbah = t.HasilOtomatis === 'LEWAT' && t.DilihatOtomatis > (t.TerakhirCek || '');
     return `<div class="sync"><span class="pulse ${t.StatusTerakhir === 'OK' ? '' : 'warn'}"></span><div style="min-width:0;flex:1"><b>${esc(t.Nama)}</b> <span class="pill p-dim" style="margin-left:4px">${t.ModeTab === 'TERBARU' ? 'tab terbaru' : 'tab'} · ${esc(t.Tab || t.TabNama)}</span>
      <div class="muted tnum swkt">Dicek ${esc(waktuPendek(dicek))}${takUbah ? ' · tak berubah' : ''}<span class="sep"> · </span><br class="only-hpi">Terakhir menulis ${esc(waktuPendek(t.TerakhirUpdate))}</div>${t.PesanTerakhir ? `<div class="muted" style="font-size:12.5px;margin-top:2px">${esc(pesanGs(t.PesanTerakhir))}</div>` : ''}</div></div>`; }).join('')}</div>
   `
   : `<div class="muted" style="font-size:13px">Belum ada sheet unit yang terhubung.${can('target.kelola') ? ' Tambahkan dari menu ' + linkMenuSheet() + '.' : ''}</div>`}</div>`;
}
function syncPerhatianItems() {
  const it = [];
  (D.targets || []).filter(t => t.Aktif).forEach(t => { const l = t.alarm || [], sisa = nAlarm(t.TargetID) - l.length; l.forEach((a, i) => it.push({ t, a, i }));
    if (sisa > 0) it.push({ t, sisa, a: { j: 'SISA', txt: `Masih ada ${sisa.toLocaleString('id-ID')} alarm lain. Klik Cek di Sheet unit untuk melihat semuanya.` } }); });
  return it;
}
/** v5.13.1: nomor BAKD / Eksepsi (induk) wajar tidak ada di sheet unit; yang ditulis kontrak di dalamnya. Dulu disuruh "aliaskan". */
const indukSaja = kid => { const b = kontrak(kid); return !!(b && KD.t(b.k.Grup)); };
const catatanInduk = kid => `<div class="note info" style="font-size:12.5px">${ic('info', 's')}<span class="tx">Nomor kelompok <b>${esc(kontrak(kid).k.KodeGrup)}</b> tidak ada di sheet unit. Itu wajar: yang ditulis ke sheet adalah ${anggotaDari(kid).length} kontrak di dalamnya (lihat tab <b>Kontrak</b>).</span></div>`;
function posisiSheetHtml(kid) {
  if (!(D.targets || []).length) return `<div class="note info" style="margin-top:10px;font-size:12px">${ic('sync', 's')}<span class="tx">Belum ada sheet unit yang terhubung. Nilai di atas akan dikirim setelah sheet unit ditambahkan di menu ${linkMenuSheet()}.</span></div>`;
  const p = S.posisi[kid];
  if (!p) return `<div id="posSheet" class="muted" style="font-size:12px;margin-top:10px"><span class="bspin" style="width:10px;height:10px"></span> Memuat posisi di sheet unit…</div>`;
  return `<div id="posSheet" style="margin-top:10px;display:flex;flex-direction:column;gap:8px">${p.posisi.length ? p.posisi.map(x => `<div class="note info" style="font-size:12px">${ic('sync', 's')}<span class="tx"><b>${esc(x.Nama)}</b> · tab ${esc(x.Tab)} · baris ${x.Baris.map(esc).join(', ') || '—'} · terakhir ditulis ${esc(waktuPendek(x.Waktu))}${x.Nilai.KENDALA_UMUM ? ` · <span class="mono">${esc(x.Nilai.KENDALA_UMUM)}</span>` : ''}</span></div>`).join('')
    : (p.luarFF || []).length ? p.luarFF.map(z => `<div class="note warn" style="font-size:12px">${ic('warn', 's')}<span class="tx"><b>${esc(z.Nama)}</b>: ${ketLuarFF(z)}.</span></div>`).join('')
    : indukSaja(kid) ? catatanInduk(kid) : asalGanti(kid).length ? catatanGanti(kid)
    : `<div class="note warn" style="font-size:12px">${ic('warn', 's')}<span class="tx">Belum ditemukan di sheet unit yang sudah ditulis (biasanya penulisan nomornya berbeda, atau SKM belum menulis ke sheet itu).</span></div>`}
   ${p.push.length ? `<details><summary class="muted" style="cursor:pointer;font-size:12px;font-weight:600">Riwayat di sheet unit bulan ini (${p.push.length})</summary><div class="tbl-wrap" style="margin-top:6px"><table class="t" style="font-size:12px"><thead><tr><th>Waktu</th><th>Sheet · baris</th><th>Kolom</th><th>Lama → baru</th></tr></thead><tbody>
     ${p.push.map(r => `<tr><td class="tnum">${esc(waktuPendek(r.Waktu))}</td><td>${esc((p.nama[r.TargetID] || r.TargetID).split(' ')[0])} · ${esc(r.Baris)}</td><td>${esc(labelField(r.Field))}</td><td class="mono" style="font-size:12.5px"><span class="diff-old">${esc(r.NilaiLama) || 'Kosong'}</span> → <span class="diff-new">${esc(r.NilaiBaru) || 'Kosong'}</span></td></tr>`).join('')}</tbody></table></div></details>` : ''}</div>`;
}
async function muatPosisi(kid) {
  if (!(D.targets || []).length || (S.posisi[kid] && Date.now() - S.posisi[kid].t < 60000)) return;
  try { const r = await call('target.posisi', { kid }); S.posisi[kid] = Object.assign(r, { t: Date.now() }); }
  catch (e) { S.posisi[kid] = { posisi: [], push: [], nama: {}, t: Date.now() }; }
  const el = document.getElementById('posSheet'); if (el && S.drawer === kid) el.outerHTML = posisiSheetHtml(kid);
}

/* ---------------- halaman Google Sheet ---------------- */
/** v5.12.1 (R4 2.2): sebut menu "Sheet unit" sebagai tautan (bila menunya terlihat untuk akun ini). */
function linkMenuSheet() { return can('sinkron.jalankan') ? '<button type="button" class="golink" data-go2="gsheet">Sheet unit</button>' : '<b>Sheet unit</b>'; }
async function muatGs() { const u = S.drafUrut, r = await call('target.list'); S.gs = r; if (u === S.drafUrut) aturDraf(r.draf); }   // draft yang disimpan sewaktu menunggu tidak tertimpa jawaban lama
function viewGsheet() {
  if (!S.gs) return '<div class="loading"><div class="spinner"></div>Memuat target…</div>';
  const G = S.gs, bolehUbah = can('target.kelola');
  return `${bolehUbah ? `<div class="row"><span class="sp"></span><button class="btn pri" id="gsAdd">${ic('add', 's')}Tambah target</button></div>` : ''}
  <div id="kartuDraf">${kartuDrafHtml()}</div>
  ${otomatisKartu(G)}
  ${G.targets.length ? daftarTarget(G) : `<div class="card" style="text-align:center;padding:36px"><div class="uic big" style="margin:0 auto 12px">${ic('sync')}</div><h3 style="margin:0 0 6px">Belum ada sheet unit</h3><div class="muted">Mulai dengan <b>Tambah target</b>: kirim script penerima ke pemilik sheet, lalu petakan kolomnya. ${tip('Script penerima = kode kecil yang dipasang pemilik sheet unit sekali di sheet-nya, supaya SKM boleh menulis ke kolom milik FF. Kodenya disalin dari wizard Tambah target.')}</div></div>`}
  ${riwayatSinkron(G)}`;
}
/** v5.5.0 (8A): putaran berurutan tanpa perubahan (0 ditulis, alarm sama) digabung jadi satu baris; kolom Target disembunyikan bila hanya 1 sheet. */
function riwayatSinkron(G) {
  const satu = G.targets.length <= 1, grup = [];
  G.log.forEach(x => { const sepi = !Number(x.SelDitulis), g = grup[grup.length - 1];
    if (g && sepi && g.sepi && g.x.TargetID === x.TargetID && g.x.Jenis === x.Jenis && g.x.Oleh === x.Oleh && String(g.x.Alarm) === String(x.Alarm) && String(g.x.BarisCocok) === String(x.BarisCocok)) { g.n++; g.awal = x.Waktu; }
    else grup.push({ x, sepi, n: 1, awal: x.Waktu }); });
  const jam = w => String(w || '').slice(11, 16), rentang = g => g.n > 1 ? (String(g.awal).slice(0, 10) === String(g.x.Waktu).slice(0, 10) ? waktuPendek(g.awal) + '–' + jam(g.x.Waktu) : waktuPendek(g.awal) + ' – ' + waktuPendek(g.x.Waktu)) : waktuPendek(g.x.Waktu);
  const jenisL = x => { const o = /OTOMATIS/i.test(x.Oleh || '') || /otomatis/i.test(x.Detail || ''); return jenisSinkron(x.Jenis) + (o ? ' otomatis' : ''); };
  return `<div class="card" data-fold="g-riw" data-fsum="${G.log.length ? `${grup.length} baris · terakhir ${esc(waktuPendek(G.log[0].Waktu))} ${esc(jenisSinkron(G.log[0].Jenis))} oleh ${esc(namaUser(G.log[0].Oleh))}` : 'Belum ada'}"><h2>Riwayat sinkron ${tip('Setiap kali SKM mengecek atau menulis ke sheet. Disimpan per bulan di file Log. Putaran berurutan tanpa perubahan digabung jadi satu baris.')}</h2>${G.log.length ? `<div class="tbl-wrap"><table class="t"><thead><tr><th>Waktu</th><th>Oleh</th><th>Jenis</th>${satu ? '<th>Tab</th>' : '<th>Target · tab</th>'}<th class="num">Cocok</th><th class="num">Ditulis</th><th class="num">Alarm</th><th>Catatan</th></tr></thead><tbody>
   ${grup.map(g => { const x = g.x, t = G.targets.find(y => y.TargetID === x.TargetID); return `<tr><td class="tnum" style="white-space:nowrap">${esc(rentang(g))}</td><td>${esc(namaUser(x.Oleh))}</td><td><span class="pill ${x.Jenis === 'UPDATE' ? 'p-acc' : x.Jenis === 'BATAL' ? 'p-crit' : 'p-dim'}">${esc(jenisL(x))}</span></td><td>${satu ? '' : esc(t ? t.Nama : x.TargetID) + ' · '}${esc(x.Tab)}</td><td class="num">${esc(x.BarisCocok)}</td><td class="num">${esc(x.SelDitulis)}</td><td class="num">${esc(x.Alarm)}</td><td class="muted" style="font-size:12px;max-width:340px">${g.n > 1 ? `<b>${g.n} putaran tanpa perubahan</b>` : esc(x.Detail)}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="muted">Belum ada.</div>'}</div>`;
}
/* F4a.3 · daftar ringkas: satu baris per sheet unit; klik baris → detail & hasil di bawahnya (satu per satu) */
function daftarTarget(G) {
  const ts = G.targets, buka = S.gsBuka === '__tutup' ? '' : ts.some(t => t.TargetID === S.gsBuka) ? S.gsBuka : layarHP() ? '' : ts[0].TargetID, M = S.gsMassal, bolehJalan = can('sinkron.jalankan');   // v5.6.1: di HP mulai terlipat
  const alarmN = ts.filter(t => t.Aktif && t.StatusTerakhir && t.StatusTerakhir !== 'OK').length, upd = ts.map(t => t.TerakhirUpdate || '').sort().pop();
  const sib = M && M.jalan;
  return `<div class="card" style="display:flex;flex-direction:column;gap:12px">
   <div class="row"><b>${ts.length} sheet unit</b><span class="muted" style="font-size:12.5px">${alarmN ? `· ${alarmN} sheet perlu dicek ` : ''}· terakhir menulis ${esc(waktuPendek(upd))}</span><span class="sp"></span>
    ${bolehJalan && ts.length > 1 ? `<button class="btn sm" id="gsCekSemua" ${sib ? 'disabled' : ''}>${ic('eye', 's')}Cek semua dulu</button><button class="btn sm danger" id="gsUpdSemua" ${sib ? 'disabled' : ''}>${ic('up2', 's')}Tulis ke semua sheet</button>` : ''}</div>
   ${M ? massalHtml(G, M) : ''}
   <div class="tbl-wrap tgw"><table class="t tg"><thead><tr><th style="width:22px"></th><th>Sheet unit</th><th class="hp-x ktab">Tab</th><th>Kolom filter FF</th><th>Otomatis</th><th class="hp-x ktul">Terakhir menulis</th><th class="hp-x">Hasil terakhir</th><th>Status</th><th style="text-align:right">Aksi</th></tr></thead><tbody>
   ${ts.map(t => { const o = t.TargetID === buka, sb = S.gsSibuk[t.TargetID], lama = t.VersiScript && Number(t.VersiScript) < S.gs.versiScript;
     return `<tr class="grow ${o ? 'open' : ''}" data-grow="${t.TargetID}" style="${t.Aktif ? '' : 'opacity:.6'}" aria-expanded="${o}"><td>${o ? '▾' : '▸'}</td>
      <td><b>${esc(t.Nama)}</b><div class="muted" style="font-size:12px">script penerima v${esc(t.VersiScript || '?')}${lama ? ' · <span style="color:var(--warn)">perlu diperbarui</span>' : ''}${t.FilterJudul ? ' · filter ' + esc(t.FilterTeks) : ''}${t.Aktif ? '' : ' · nonaktif'}</div></td>
      <td class="mono hp-x ktab" data-l="Tab" style="font-size:12px">${esc(t.Tab || (t.ModeTab === 'FIXED' ? t.TabNama : '—'))}</td>
      <td class="kfil" data-l="Kolom filter FF">${can('target.kelola') && t.DaftarJudul ? `<select class="inp" data-gfilter="${t.TargetID}" aria-label="Kolom filter FF ${esc(t.Nama)}" style="padding:4px 8px;font-size:12.5px;width:auto;max-width:200px">${opsiFilter(t)}</select>` : `<span style="font-size:12.5px">${esc(t.FilterJudul || '— tanpa filter —')}</span>${can('target.kelola') && !t.DaftarJudul ? '<div class="muted" style="font-size:12.5px">Cek dulu untuk memilih</div>' : ''}`}${t.FilterJudul ? `<div class="muted" style="font-size:12.5px">isi "${esc(t.FilterTeks || 'FF')}"</div>` : ''}</td>
      <td class="koto" data-l="Otomatis">${can('target.kelola') ? `<select class="inp" data-gmode="${t.TargetID}" aria-label="Sinkron otomatis ${esc(t.Nama)}" style="padding:4px 8px;font-size:12.5px;width:auto">${opsi(MODE_OTO, t.Otomatis || 'CEK')}</select>` : `<span class="pill p-dim">${esc((MODE_OTO.find(m => m[0] === (t.Otomatis || 'CEK')) || [])[1])}</span>`}${(t.Otomatis || 'CEK') === 'CEK' && t.CekSampai ? `<div class="muted" style="font-size:12.5px">s.d. ${esc(waktuPendek(t.CekSampai))}, lalu diingatkan</div>` : ''}</td>
      <td class="tnum hp-x ktul" data-l="Terakhir menulis">${esc(waktuPendek(t.TerakhirUpdate))}${t.TerakhirOtomatis && t.TerakhirOtomatis >= (t.TerakhirCek || '') ? ' <span class="pill p-dim">otomatis</span>' : ''}</td>
      <td class="hp-x khas" data-l="Hasil terakhir" style="font-size:12.5px;max-width:280px">${esc(pesanGs(t.PesanTerakhir) || '—')}</td><td class="kst" data-l="Status">${statusPillGs(t)}</td>
      <td class="gakt" style="text-align:right;white-space:nowrap">${tombolSheet(t)} <button class="btn sm" data-gcek="${t.TargetID}" ${sb || sib ? 'disabled' : ''}>${sb === 'cek' ? '<span class="bspin"></span>' : ic('eye', 's')}<span>Cek dulu</span></button>
       <button class="btn sm danger" data-gupd="${t.TargetID}" ${sb || sib || !t.Aktif || t.TabBaru ? 'disabled' : ''} ${t.TabBaru ? 'title="Konfirmasi tab baru dulu"' : ''}>${sb === 'update' ? '<span class="bspin"></span>' : ic('up2', 's')}<span>Tulis ke sheet</span></button>
       ${can('target.kelola') ? `<button class="iconbtn" data-gmenu="${t.TargetID}" aria-label="Aksi lain untuk ${esc(t.Nama)}">${ic('more')}</button>` : ''}${DUR_BAWAAN[sb] ? `<div class="muted" style="font-size:12.5px;margin-top:4px" data-gest="${t.TargetID}">${estSatuHtml(t.TargetID)}</div>` : ''}</td></tr>
      ${o ? `<tr class="gdet"><td></td><td colspan="8">${kartuTarget(t)}</td></tr>` : ''}`; }).join('')}
   </tbody></table></div></div>`;
}
function massalHtml(G, M) {
  const ids = M.ids, sel = ids.filter(id => M.st[id] && M.st[id].st !== 'antre' && M.st[id].st !== 'jalan').length, nama = id => (G.targets.find(t => t.TargetID === id) || {}).Nama || id;
  const P = { antre: ['p-dim', 'antre'], jalan: ['p-acc', 'berjalan…'], ok: ['p-ok', 'selesai'], gagal: ['p-crit', 'gagal'], ditahan: ['p-warn', 'ditahan'], lewat: ['p-dim', 'dilewati'], henti: ['p-dim', 'dihentikan'] };
  return `<div class="sub" style="gap:10px"><div class="row"><b>${M.jenis === 'update' ? 'Menulis ke semua sheet' : 'Mengecek semua sheet'} · ${sel} dari ${ids.length}</b>${M.jalan ? `<span class="muted" style="font-size:12.5px" data-gest-m></span>` : `<span class="muted" style="font-size:12.5px">· selesai dalam ${dtk(M.selesai - M.mulai)}</span>`}<span class="sp"></span>
    ${M.jalan ? `<button class="btn sm" id="gsHenti" ${M.stop ? 'disabled' : ''}>${M.stop ? 'Berhenti setelah yang ini…' : 'Hentikan setelah yang ini'}</button>` : '<button class="btn sm ghost" id="gsMassalTutup">Tutup</button>'}</div>
   <div class="agebar" style="height:8px"><i style="flex:${sel};background:var(--accent)"></i><i style="flex:${ids.length - sel};background:transparent"></i></div>
   <div class="tbl-wrap"><table class="t" style="font-size:13px"><tbody>${ids.map(id => { const x = M.st[id] || { st: 'antre' }, p = P[x.st] || P.antre, buka = M.lihat === id && x.sel && x.sel.length;
     return `<tr ${x.sel && x.sel.length ? `class="click" data-gmlihat="${id}"` : ''}><td style="width:110px"><span class="pill ${p[0]}">${p[1]}</span></td><td>${esc(nama(id))}${x.sel && x.sel.length ? ` <span class="muted">${buka ? '▾' : '▸'}</span>` : ''}</td>
      <td class="muted" style="font-size:12.5px">${x.st === 'jalan' ? `<span data-gest="${id}">${estSatuHtml(id)}</span>` : x.st === 'antre' && M.jalan ? '±' + durTeks(durEst(id, M.jenis).ms) : ''}${esc(x.ket || '')}${x.ms !== undefined ? ' · ' + dtk(x.ms) : ''}${x.sel && x.sel.length && !buka ? ' · <span style="color:var(--accent)">klik untuk detail</span>' : ''}</td></tr>
      ${buka ? `<tr><td></td><td colspan="2">${daftarSelHtml(x.sel, 'gmsalin-' + id)}</td></tr>` : ''}`; }).join('')}</tbody></table></div>
   <div class="muted" style="font-size:12px">Dikerjakan satu per satu. Sheet yang gagal atau ditahan tidak menghentikan sheet lain.${M.jalan ? ' <b>Boleh pindah ke halaman lain</b> untuk mengerjakan yang lain: proses tetap jalan selama tab browser SKM ini tidak ditutup/dimuat ulang; progres tampil di pojok kanan bawah.' : ''}</div></div>`;
}
/** Daftar sel yang ditulis: baris, kontrak, kolom, sebelum → ditulis; tombol Salin (teks untuk dikirim ke pemilik sheet). */
function daftarSelHtml(sel, idSalin) {
  return `<div class="tbl-wrap"><table class="t" style="font-size:12.5px"><thead><tr><th>Kontrak</th><th>Baris sheet</th><th>Kolom</th><th>Sebelum</th><th>Ditulis</th></tr></thead><tbody>
   ${gabungBaris(sel, x => JSON.stringify([x.no, x.field, x.now, x.v])).map(x => `<tr><td><a href="#" class="mono" style="font-size:12px" data-gk="${esc(x.kid)}">${esc(x.no)}</a>${copyNo(x.no)}</td><td class="bs">${selBaris(x.rs)}</td><td>${esc(labelField(x.field))}${x.huruf ? ` <span class="mono dim">· ${esc(x.huruf)}</span>` : ''}</td><td class="mono diff-old" style="font-size:12.5px">${esc(x.now) || 'Kosong'}</td><td class="mono diff-new" style="font-size:12.5px">${esc(x.v) || 'Kosong'}</td></tr>` + anakBaris(x.rs, 5, 'Semuanya ditulis dengan isi yang sama')).join('')}</tbody></table></div>
   <div class="row" style="gap:8px"><button class="btn sm" data-gsalin="${esc(idSalin)}">${ic('copy', 's')}Salin daftar</button><span class="muted" style="font-size:12px">Klik nomor kontrak untuk membuka detailnya.</span></div>`;
}
const teksSel = sel => sel.map(x => `Baris ${x.r} · ${x.no} · ${labelField(x.field)}${x.huruf ? ' (' + x.huruf + ')' : ''}: "${x.now || ''}" → "${x.v || ''}"`).join('\n');
function riwayatTulisRingkas(t) {
  const h = (S.gs.tulisHariIni || {})[t.TargetID];
  return `<div class="row" style="gap:8px;font-size:12.5px"><span class="muted">Riwayat tulis ke sheet ini:</span><b>${h ? `hari ini ${h.kali} kali · ${h.sel} sel` : 'hari ini belum ada'}</b><button class="btn sm" data-griw="${t.TargetID}">${ic('log', 's')}Lihat riwayat tulis</button></div>`;
}
function kartuTarget(t) {
  const res = S.gsCek[t.TargetID], f = S.gsF[t.TargetID] || 'semua', bolehUbah = can('target.kelola');
  return `<div style="display:flex;flex-direction:column;gap:14px;padding:4px 0 8px">
   <div class="row" style="gap:10px"><button class="btn sm ghost" data-gtes="${t.TargetID}" ${S.gsSibuk[t.TargetID] ? 'disabled' : ''}>${ic('link', 's')}Tes koneksi</button>${tombolSheet(t)}<span class="sp"></span>${riwayatTulisRingkas(t)}</div>
   <div class="tgdet">
    <dl class="kv kvr"><dt>Mode tab</dt><dd>${t.ModeTab === 'TERBARU' ? `Tab terbaru · pola <span class="mono">${esc(t.TabNama)}</span>` : 'Tab tetap'}</dd><dt>Tab dipakai</dt><dd class="mono">${esc(t.Tab || (t.ModeTab === 'FIXED' ? t.TabNama : '(ditentukan saat cek)'))}</dd><dt>File</dt><dd>${esc(t.NamaFile || '—')}</dd><dt>Terakhir menulis</dt><dd>${esc(waktuPendek(t.TerakhirUpdate))}</dd></dl>
    <div><div class="muted" style="font-size:12px;margin-bottom:6px">Kolom</div><div style="display:flex;flex-direction:column;gap:5px;font-size:12.5px">
     ${t.FilterJudul ? `<div><span class="pill p-info" style="font-size:12.5px">Baris yang diambil</span> hanya yang <b>${esc(t.FilterJudul)}</b> berisi "<b>${esc(t.FilterTeks)}</b>"${res && res.hurufFilter ? ` <span class="mono dim">· ${res.hurufFilter}</span>` : ''}</div>` : ''}
     ${t.kolom.filter(k => KD.bool(k.Terjemah)).map(k => `<div><span class="pill p-vio" style="font-size:12.5px">Diterjemahkan</span> ${esc(labelField(k.Field))}: ${(t.nilai || []).filter(x => x.Field === k.Field && x.NilaiSheet).length} nilai</div>`).join('')}
     ${t.kolom.map(k => `<div${k.Arah === 'BACA' ? ' class="muted"' : ''}><span class="pill ${k.Arah === 'TULIS' ? 'p-acc' : k.Arah === 'KUNCI' ? 'p-warn' : 'p-dim'}" style="font-size:12.5px">${ARAH_KAL[k.Arah] || esc(k.Arah)}</span> ${esc(labelField(k.Field))} ${k.Arah === 'BACA' ? '←' : k.Arah === 'TULIS' ? '→' : '·'} <b>${esc(k.JudulHeader)}</b>${res && res.huruf && res.huruf[k.Field] ? ` <span class="mono dim">· ${res.huruf[k.Field]}</span>` : k.KolomTerakhir ? ` <span class="mono dim">· ${esc(k.KolomTerakhir)}</span>` : ''}</div>`).join('')}</div></div></div>
   ${t.TabBaru ? `<div class="note warn">${ic('warn', 's')}<span class="tx" style="flex:1"><b>${esc(kalAlarm('TAB_BERGANTI'))}</b> · Tab baru <b class="mono">${esc(t.TabBaru)}</b> terdeteksi (sekarang <span class="mono">${esc(t.Tab)}</span>). SKM belum menulis ke sheet ini sampai dikonfirmasi. Saat dipakai, nilai yang sudah ada di tab baru dianggap titik awal.</span>${bolehUbah ? `<button class="btn sm pri" data-gtab="${t.TargetID}">Pakai tab baru</button>` : ''}</div>` : ''}
   ${res ? hasilCekHtml(t, res, f) : jmlAlarm(t.TargetID).length ? `<div id="galm-${esc(t.TargetID)}" style="display:flex;flex-direction:column;gap:6px"><b>Alarm terakhir · ${nAlarm(t.TargetID).toLocaleString('id-ID')}</b>${jmlAlarm(t.TargetID).slice(0, S.gsAlm[t.TargetID] || 30).map((a, i) => { const b = a.kid && kontrak(a.kid); return `<div data-ali="${i}" class="note ${a.j === 'DIUBAH_LUAR' || a.j === 'PINDAH_UIC' ? 'warn' : 'crit'}">${ic('warn', 's')}<span class="tx" style="flex:1"><b>${esc(kalAlarm(a.j))}</b>${b ? ' · ' + esc(b.k.NoKontrak) : ''}${a.r ? ' · baris ' + esc(a.r) : ''} · ${esc(a.txt)}</span>${urlFileSheet(t) ? tombolSheet(t) : ''}</div>`; }).join('')}
    ${(() => { const ada = jmlAlarm(t.TargetID).length, tampil = Math.min(ada, S.gsAlm[t.TargetID] || 30), sisa = nAlarm(t.TargetID) - ada; return (ada > tampil ? `<button type="button" class="btn sm ghost" data-galmlagi="${esc(t.TargetID)}">Lihat ${(ada - tampil).toLocaleString('id-ID')} lagi</button>` : '') + (sisa > 0 && ada <= tampil ? `<div class="muted" style="font-size:12.5px">Masih ada ${sisa.toLocaleString('id-ID')} alarm lain. Klik <b>Cek</b> untuk melihat semuanya.</div>` : ''); })()}</div>` : ''}
  </div>`;
}
/** v5.20.1: Perlu Perhatian › Tinjau → sheet-nya terbuka, layar turun ke alarm yang dipilih, alarm itu menyala sebentar. */
function bukaAlarmGs(id, i) {
  if (!can('sinkron.jalankan')) { go('beranda'); return; }
  const sama = x => [x.j, x.r, x.kid, x.txt].join('|'), a = i === undefined || i === '' ? null : jmlAlarm(id)[+i];
  if (!id) { go('gsheet'); return; }
  S.gsBuka = id; store.set('skm-gs-buka', id);
  if (+i >= (S.gsAlm[id] || 30)) S.gsAlm[id] = 1e6;
  if (S.gsCek[id]) S.gsF[id] = 'alarm';
  go('gsheet');
  const cari = () => {
    const baris = document.querySelector(`#content tr.grow[data-grow="${CSS.escape(id)}"]`), det = baris && baris.nextElementSibling; if (!baris) return null;
    if (S.gsCek[id]) { const x = a && det && ((a.r && det.querySelector(`tr[data-gr~="${CSS.escape(String(a.r).split(/\D/)[0])}"]`)) || (a.kid && (det.querySelector(`[data-gk="${CSS.escape(a.kid)}"]`) || baris).closest('tr'))); return x || baris; }
    return (a && document.querySelector(`#galm-${CSS.escape(id)} [data-ali="${jmlAlarm(id).findIndex(x => sama(x) === sama(a))}"]`)) || document.getElementById('galm-' + id) || baris;
  };
  let el = null, mulai = performance.now(), dapat = 0;
  const jalan = () => {                       // halaman bisa digambar ulang saat datanya datang: sorotan dipasang lagi
    if (S.page !== 'gsheet') return;
    const e = cari(), t = performance.now();
    if (e && e !== el) { el = e; e.classList.add('sorot'); e.scrollIntoView({ block: 'center', behavior: REDUCED || dapat ? 'auto' : 'smooth' }); dapat = dapat || t; }
    if (t - (dapat || mulai) < (dapat ? 3000 : 8000)) setTimeout(jalan, 120); else if (el) el.classList.remove('sorot');
  };
  setTimeout(jalan, 60);
}
S.gsAlm = {};   // v5.20.1: berapa alarm yang ditampilkan per sheet (bawaan 30)
/* v5.11.0: kelompok hasil Cek / Update: nomor baru → alarm → ditulis → tidak perlu */
const GS_ALARM = ['LUAR', 'FORMULA', 'MULTI', 'TANPA_ATURAN', 'TANPA_TERJEMAH'];
const kelGs = st => st === 'BARU' ? 'baru' : GS_ALARM.includes(st) ? 'alarm' : st === 'TULIS' ? 'tulis' : 'sama';
function fAwalGs(res) { const r = (res && res.rows) || []; return r.some(x => x.st === 'BARU') ? 'baru' : r.some(x => GS_ALARM.includes(x.st)) ? 'alarm' : 'tulis'; }
S.gsLipat = {};   // v5.11.1: kelompok "Tidak perlu" yang dibuka, per target (dulu salah memakai S.gsBuka)
/** v5.11.1: link ke file Google Sheet unit (hanya file, bukan tab/sel). */
function urlFileSheet(t) { const id = t && String(t.SpreadsheetID || '').trim(); return id ? 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(id) + '/edit' : ''; }
function tombolSheet(t, attr) {
  if (!t || !can('sinkron.jalankan')) return '';
  const u = urlFileSheet(t);
  return u ? `<a class="btn sm bsheet" href="${esc(u)}" target="_blank" rel="noopener" ${attr || ''} aria-label="Buka file Google Sheet ${esc(t.Nama || '')} di tab baru">${ic('link', 's')}<span class="bsl">Buka sheet</span><span class="bss">Buka</span> ↗</a>`
    : `<span class="btn sm ghost bsheet off" title="ID file belum tersimpan: jalankan Tes koneksi sekali" aria-disabled="true">Buka sheet · tes koneksi dulu</span>`;
}
const targetById = id => ((S.gs && S.gs.targets) || D.targets || []).find(t => t.TargetID === id);
function hasilCekHtml(t, res, f) {
  const tulis = res.tulis || [], n = res.n || {};
  const kel = { baru: [], alarm: [], tulis: [], sama: [] }; res.rows.forEach(r => kel[kelGs(r.st)].push(r));
  const P = res.padat, jml = k => P ? P.kel[k] : { nomor: nomorBeda(kel[k]), baris: kel[k].length };   // v5.16.1: sheet besar → jumlahnya dihitung server
  kel.alarm.sort((a, b) => GS_ALARM.indexOf(a.st) - GS_ALARM.indexOf(b.st) || a.r - b.r);
  const besar = ['KOLOM_BERUBAH', 'TAB_BERGANTI'];
  const sempit = f === 'baru', cols = (sempit ? 0 : tulis.length) + 3;   // v5.16.0: kelompok Nomor baru tidak butuh kolom nilai
  const barisGs = r => { const k = r.kid && kontrak(r.kid); return `<tr data-gr="${(r.rs.rp ? r.rs.rp.map(x => x[0]) : r.rs).slice(0, 60).join(' ')}"><td><span class="no" style="overflow-wrap:anywhere">${esc(r.raw)}${copyNo(r.raw)}</span>${r.kid ? `<span class="sub"><a href="#" data-gk="${esc(r.kid)}">${esc(r.kid)}</a>${k ? ' · ' + esc(custName(k.k)) : ''}</span>` : ''}</td><td class="bs${jmlRs(r.rs) > 1 ? ' byk' : ''}">${selBaris(r.rs)}</td>
     ${sempit ? '' : r.sel.length ? r.sel.map((c, i) => `<td class="mono" data-l="${esc(labelField(c.field || tulis[i]).replace(/ \(.*/, ''))}" style="font-size:12.5px">${c.act === 'TULIS' ? `<span class="diff-old">${esc(c.now) || 'Kosong'}</span><br>→ <span class="diff-new">${esc(c.next) || 'Kosong'}</span>${c.asli ? `<div class="muted" style="font-family:var(--font);font-size:12.5px">dari SKM: ${esc(c.asli)}</div>` : ''}${c.why ? `<div class="muted" style="font-family:var(--font);font-size:12.5px">${esc(c.why)}</div>` : ''}`
       : c.act === 'LUAR' ? `<span style="color:var(--warn)">${esc(c.now)}</span><div class="muted" style="font-family:var(--font);font-size:12.5px">SKM: ${esc(c.next)}</div>` : c.act === 'FORMULA' ? `<span style="color:var(--crit)">${esc(c.now) || '(rumus)'}</span><div class="muted" style="font-family:var(--font);font-size:12.5px">rumus · tidak ditimpa</div>` : esc(c.now) || '<span class="dim">Kosong</span>'}</td>`).join('')
       : `<td colspan="${tulis.length}" class="muted" style="font-size:12px">${r.st === 'BARU' ? 'Masuk Antrean.' : r.st === 'ABAI' ? 'Nomor ini pernah diabaikan di Antrean (lihat Antrean › Sudah diproses). Tidak dihitung sebagai nomor baru.' : r.st === 'VERIF' ? 'Kontrak masih perlu verifikasi PIC; dikirim setelah diverifikasi.' : r.st === 'MULTI' ? (r.multi && r.multi.bebas ? 'Sel berisi beberapa nomor yang belum dikelompokkan: jadikan BAKD / BAST Eksepsi lewat notifikasi atau daftar Kontrak. Tidak ditulis.' : 'Sel berisi beberapa nomor yang belum jelas (ada yang belum dikenal SKM atau beda kelompok). Lihat notifikasi. Tidak ditulis.') : r.st === 'BUKAN' ? 'Bukan nomor kontrak; dilewati.' : 'Tidak ditulis.'}</td>`}
     <td><span class="pill ${(ACT_GS[r.st] || ['p-dim'])[0]}" style="white-space:normal">${(ACT_GS[r.st] || [0, r.st])[1]}</span></td></tr>` + anakBaris(r.rs, cols, r.st === 'TULIS' ? 'Semuanya ditulis dengan isi yang sama' : ''); };
  const tbodyGs = [['baru', 'Nomor baru → Antrean'], ['alarm', 'Tidak ditulis (alarm)'], ['tulis', 'Akan ditulis'], ['sama', 'Tidak perlu · sudah sama / Closed / arsip / diabaikan']].filter(([k]) => f === 'semua' || f === k).map(([k, l]) => {
    const rs = kel[k]; if (!rs.length) return '';
    const lipat = k === 'sama' && f === 'semua' ? !S.gsLipat[t.TargetID] : null;
    const J = jml(k), nm = J.nomor, gb = gabungBaris(rs, kunciBaris), nGb = P ? P.kel[k].gab : gb.length;
    const h = judulKelompok(cols, k, l, nm, lipat, 'data-gbuka', nm === J.baris ? 'baris' : 'nomor · ' + angka(J.baris) + ' baris sheet').replace('data-gbuka="sama"', `data-gbuka="${esc(t.TargetID)}"`);
    if (lipat) return h;
    let prev = '';
    const ket = k === 'baru' ? `<tr class="ugh2"><td colspan="${cols}" class="muted">Daftarkan di Antrean, atau samakan dengan kontrak lama bila hanya beda penulisan.</td></tr>` : '';
    return h + ket + gb.slice(0, 300).map(r => { let sub = '';
      if (k === 'alarm' && r.st !== prev) { prev = r.st; sub = `<tr class="ugh2"><td colspan="${cols}"><b style="color:var(--warn)">${esc((ACT_GS[r.st] || [0, r.st])[1])}</b> <span class="muted">${angka(P ? P.st[r.st] : nomorBeda(rs.filter(x => x.st === r.st)))} nomor</span></td></tr>`; }
      return sub + barisGs(r); }).join('') + (nGb > 300 ? `<tr><td colspan="${cols}" class="muted" style="font-size:12px">Menampilkan 300 dari ${angka(nGb)} di kelompok ini.</td></tr>` : '');
  }).join('');
  const kBaris = k => { const j = jml(k); return j.nomor === j.baris ? '' : angka(j.baris) + ' baris sheet'; }, nTulis = P ? P.kel.tulis.kontrak : new Set(res.ditulisSel ? res.ditulisSel.map(x => x.no) : kel.tulis.map(r => r.kid || r.raw)).size;
  return `<div style="display:flex;flex-direction:column;gap:10px;animation:rise .45s var(--ease) both">
   <div class="row"><b>${res.ditulis !== undefined ? 'Hasil menulis ke sheet' : 'Hasil cek'}</b><span class="muted">· tab ${esc(res.tab || '—')}${res.hdrRow ? ' · judul di baris ' + res.hdrRow : ''}${res.ditulis !== undefined ? ' · <b>' + res.ditulis + ' sel ditulis</b>' + (res.dikosongkan ? ' · <b>' + res.dikosongkan + ' sel di kolom lama dikosongkan</b>' : '') : ' · tidak ada yang ditulis'}${res.titikAwal && res.ditulis === undefined ? ' · tab pertama kali dipakai: nilai yang ada jadi titik awal' : ''}${res.filter && n.diluarFilter ? ` · <b>${n.diluarFilter} baris bukan milik FF dilewati</b>` : ''}${res.info && res.info.panggilan ? ` · ${res.info.panggilan} panggilan ke sheet` : ''}</span><span class="sp"></span><button class="btn sm ghost" data-gtutup="${t.TargetID}">Tutup</button></div>
   ${res.waktu ? selesaiHtml(res.waktu) : ''}
   ${res.antrianBersih ? `<div class="note">${ic('check', 's')}<span class="tx">${res.antrianBersih} nomor di Antrean ternyata milik unit lain (bukan FF) dan ditutup otomatis.</span></div>` : ''}
   ${res.baru ? `<div class="note info">${ic('inbox', 's')}<span class="tx" style="flex:1"><b>${res.baru} nomor kontrak baru</b> (baris milik FF yang belum ada di SKM)${res.pratinjau || t.TargetID === 'WZ' ? ' · pratinjau, masuk Antrean setelah target disimpan' : res.antrianBaru ? ` · ${res.antrianBaru} baru masuk Antrean` : ' · sudah ada di Antrean'}.</span>${t.TargetID !== 'WZ' ? '<button class="btn sm ton" data-go2="antrian">Buka Antrean</button>' : ''}</div>` : ''}
   ${res.batalTulis ? `<div class="note crit">${ic('warn', 's')}<span class="tx"><b>${esc(kalAlarm(res.batalTulis.kode))}</b> · ${esc(res.batalTulis.pesan)}</span></div>` : ''}
   ${res.batal ? '' : tabKelompok([['baru', jml('baru').nomor, 'Nomor baru → Antrean', 'crit', kBaris('baru')], ['alarm', jml('alarm').nomor, 'Tidak ditulis (alarm)', 'warn', kBaris('alarm')], ['tulis', res.ditulis !== undefined ? res.ditulis : n.tulis || 0, res.ditulis !== undefined ? 'Sel ditulis' : 'Sel akan ditulis', 'ok', nTulis ? angka(nTulis) + ' kontrak' : ''], ['sama', jml('sama').nomor, 'Tidak perlu · sudah sama / Closed / arsip / diabaikan', 'dim', kBaris('sama')], ['semua', n.baris || res.rows.length, 'Baris dibaca', '']], f, k => `data-gf="${t.TargetID}|${k}"`, false)}
   ${res.alarm.filter(a => besar.includes(a.j)).map(a => `<div class="note crit">${ic('warn', 's')}<span class="tx" style="flex:1"><b>${esc(kalAlarm(a.j))}</b> · ${esc(a.txt)}</span>${urlFileSheet(t) ? tombolSheet(t) : ''}</div>`).join('')}
   ${(res.warn || []).length ? `<div class="note warn">${ic('warn', 's')}<span class="tx">Kolom yang dibaca SKM tidak ditemukan: ${res.warn.map(esc).join('; ')}. Tidak mengganggu penulisan.</span></div>` : ''}
   ${!res.batal && f === 'tulis' && res.ditulisSel ? (res.ditulisSel.length ? daftarSelHtml(res.ditulisSel, 'gsalin-' + t.TargetID) : '<div class="muted" style="font-size:13px">Tidak ada sel yang ditulis.</div>') : res.batal ? '' : `<div class="tbl-wrap ghw"><table class="t ghas"><thead><tr><th class="hc-k">Kontrak</th><th class="hc-b">Baris sheet</th>${(sempit ? [] : tulis).map(fl => `<th class="hc-v">${esc(labelField(fl))}${res.huruf[fl] ? ` <span class="mono dim" style="font-weight:500">· ${res.huruf[fl]}</span>` : ''}</th>`).join('')}<th class="hc-h">Hasil</th></tr></thead><tbody>
    ${tbodyGs || `<tr><td colspan="${cols}" class="muted" style="text-align:center;padding:20px">Tidak ada baris di kategori ini.</td></tr>`}
    </tbody></table></div>`}
   ${gabungAlarm(res.alarm.filter(a => !besar.includes(a.j))).slice(0, 30).map(a => `<div class="note ${a.j === 'DIUBAH_LUAR' || a.j === 'PINDAH_UIC' ? 'warn' : 'crit'}">${ic('warn', 's')}<span class="tx" style="flex:1"><b>${esc(kalAlarm(a.j))}</b>${barisAlarm(a)} · ${esc(a.txt)}</span>${urlFileSheet(t) ? tombolSheet(t) : ''}</div>`).join('')}
  </div>`;
}
function renderGs() { const c = document.getElementById('content'); if (!c || S.page !== 'gsheet') return; const sc = window.scrollY; c.innerHTML = viewGsheet(); bindGsheet(); window.scrollTo(0, sc); }
function bindGsheet() {
  const $$g = s => document.querySelectorAll('#content ' + s), cariT = id => S.gs.targets.find(t => t.TargetID === id);
  const jalan = async (id, jenis, fn) => { S.gsSibuk[id] = jenis; S.gsMulai[id] = Date.now(); renderGs(); try { await fn(); durSimpan(id, jenis, Date.now() - S.gsMulai[id]); } catch (e) { modalGagal(e); } finally { delete S.gsSibuk[id]; try { await muatGs(); } catch (e) { /* biarkan */ } renderGs(); muatUlangRefDiam(); } };
  if (document.getElementById('gsAdd')) document.getElementById('gsAdd').onclick = () => bukaWizard(null);
  bindOtomatis(); bindKartuDraf();
  $$g('[data-gtes]').forEach(b => b.onclick = () => jalan(b.dataset.gtes, 'tes', async () => { const i = await call('target.tes', { id: b.dataset.gtes });
    modal('Tes koneksi berhasil', `<dl class="kv"><dt>File</dt><dd>${esc(i.nama)}</dd><dt>Script penerima</dt><dd>v${i.versi}${i.versi < i.versiTerbaru ? ` <span class="pill p-warn">versi terbaru v${i.versiTerbaru}</span>` : ' · terbaru'}</dd><dt>Pencatat edit</dt><dd>${i.pencatat ? 'terpasang' : '<span style="color:var(--warn)">belum dipasang (minta pemilik menjalankan fungsi skmPasang)</span>'}</dd><dt>Tab</dt><dd>${i.tabs.map(x => esc(x.nama)).join(', ')}</dd></dl>`, [{ l: 'Tutup', pri: true }]); }));
  const bukaBaris = id => { S.gsBuka = id; store.set('skm-gs-buka', id); };
  $$g('[data-galmlagi]').forEach(b => b.onclick = () => { S.gsAlm[b.dataset.galmlagi] = 1e6; renderGs(); });
  $$g('[data-galarm]').forEach(b => b.onclick = e => { e.stopPropagation(); const id = b.dataset.galarm; bukaBaris(id); if (S.gsCek[id]) S.gsF[id] = 'alarm'; renderGs();
    setTimeout(() => { const el = document.getElementById('galm-' + id) || document.querySelector(`#content tr.grow[data-grow="${id}"]`); if (el) el.scrollIntoView({ block: 'start', behavior: REDUCED ? 'auto' : 'smooth' }); }, 60); });
  $$g('[data-gcek]').forEach(b => b.onclick = () => { bukaBaris(b.dataset.gcek); jalan(b.dataset.gcek, 'cek', async () => { S.gsCek[b.dataset.gcek] = await callTahan('target.cek', { id: b.dataset.gcek }); S.gsF[b.dataset.gcek] = fAwalGs(S.gsCek[b.dataset.gcek]); toast('Cek selesai. Tidak ada yang ditulis.'); }); });
  $$g('[data-gupd]').forEach(b => b.onclick = () => { const t = cariT(b.dataset.gupd), res = S.gsCek[t.TargetID];
    modal('Tulis ke sheet ' + esc(t.Nama) + '?', `<div>SKM memeriksa ulang <b>${esc(t.Nama)}</b>, lalu menulis kolom milik FF dalam satu kali kirim${res && res.n && res.ditulis === undefined ? ` (cek terakhir: <b>${res.n.tulis} sel</b>)` : ''}.</div><div class="muted" style="font-size:12.5px">Script penerima mengunci sheet, membaca ulang judul kolom dan kolom nomor kontrak, lalu menulis. Bila judul berubah atau urutan baris bergeser, seluruh tab dibatalkan dan tidak ada yang ditulis. Sel berisi rumus, sel yang diubah di luar SKM, dan kontrak Closed yang sudah tertulis dilewati.</div>`,
      [{ l: 'Batal' }, { l: 'Tulis ke sheet', pri: true, bhy: 1, fn: () => { bukaBaris(t.TargetID); jalan(t.TargetID, 'update', async () => { const r = await callTahan('target.update', { id: t.TargetID }); S.gsCek[t.TargetID] = r; S.gsF[t.TargetID] = fAwalGs(r);
        toast(r.ditahan ? pesanGs('Update ditahan: ' + (r.alarm[0] ? r.alarm[0].j : 'ada alarm')) + '. Tidak ada yang ditulis.' : r.batalTulis ? pesanGs('Update dibatalkan: ' + r.batalTulis.kode) + '. Tidak ada yang ditulis.' : r.ditulis + ' sel ditulis ke ' + t.Nama + '.', !!(r.ditahan || r.batalTulis)); }); } }]); });
  $$g('[data-gtab]').forEach(b => b.onclick = () => { const t = cariT(b.dataset.gtab); modal('Pakai tab baru?', `<div>Mulai sekarang <b>${esc(t.Nama)}</b> memakai tab <b class="mono">${esc(t.TabBaru)}</b>. Nilai yang sudah ada di tab itu dianggap titik awal (tidak dianggap "diubah di luar SKM").</div>`,
    [{ l: 'Batal' }, { l: 'Pakai tab baru', pri: true, fn: () => { jalan(t.TargetID, 'tab', async () => { await call('target.tabBaru', { id: t.TargetID }); delete S.gsCek[t.TargetID]; toast('Tab ' + t.TabBaru + ' dipakai. Klik Cek dulu, lalu Tulis ke sheet.'); }); } }]); });
  $$g('[data-gf]').forEach(b => b.onclick = () => { const [id, k] = b.dataset.gf.split('|'); S.gsF[id] = k; renderGs(); });
  $$g('[data-gbuka]').forEach(b => { b.onclick = () => { S.gsLipat[b.dataset.gbuka] = !S.gsLipat[b.dataset.gbuka]; renderGs(); }; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); } }; });   // v5.11.0
  // F4a.3 · buka/tutup baris (satu per satu), Cek/Update semua, detail sel, riwayat tulis
  $$g('tr[data-grow]').forEach(tr => tr.onclick = e => { if (e.target.closest('button,a,input,select,label')) return; const id = tr.dataset.grow; S.gsBuka = document.querySelector('#content tr.grow.open[data-grow="' + id + '"]') ? '__tutup' : id; store.set('skm-gs-buka', S.gsBuka); renderGs(); });
  if (document.getElementById('gsCekSemua')) document.getElementById('gsCekSemua').onclick = () => jalankanSemua('cek');
  if (document.getElementById('gsUpdSemua')) document.getElementById('gsUpdSemua').onclick = () => modal('Tulis ke semua sheet unit?', `<div>SKM menulis ke <b>${S.gs.targets.filter(t => t.Aktif).length} sheet aktif</b>, satu per satu. Sheet dengan tab baru yang belum dikonfirmasi dilewati; sheet yang judul kolomnya berubah ditahan tanpa menulis.</div>`,
    [{ l: 'Batal' }, { l: 'Tulis ke semua sheet', pri: true, bhy: 1, fn: () => { jalankanSemua('update'); } }]);
  if (document.getElementById('gsHenti')) document.getElementById('gsHenti').onclick = () => { if (S.gsMassal) { S.gsMassal.stop = true; renderGs(); } };
  if (document.getElementById('gsMassalTutup')) document.getElementById('gsMassalTutup').onclick = () => { S.gsMassal = null; renderGs(); };
  $$g('[data-gmlihat]').forEach(tr => tr.onclick = e => { if (e.target.closest('a,button')) return; S.gsMassal.lihat = S.gsMassal.lihat === tr.dataset.gmlihat ? '' : tr.dataset.gmlihat; renderGs(); });
  $$g('[data-gsalin]').forEach(b => b.onclick = () => { const k = b.dataset.gsalin, id = k.replace(/^gm?salin-/, ''), sel = k.indexOf('gmsalin-') === 0 ? S.gsMassal.st[id].sel : (S.gsCek[id] || {}).ditulisSel || []; copyText(teksSel(sel), sel.length + ' baris disalin.'); });
  $$g('[data-griw]').forEach(b => b.onclick = () => bukaRiwayatTulis(cariT(b.dataset.griw)));
  $$g('[data-gtutup]').forEach(b => b.onclick = () => { delete S.gsCek[b.dataset.gtutup]; renderGs(); });
  $$g('[data-gk]').forEach(a => a.onclick = e => { e.preventDefault(); if (kontrak(a.dataset.gk)) openDrawer(a.dataset.gk); else bukaLama(a.dataset.gk); });
  $$g('[data-gmenu]').forEach(b => b.onclick = e => { e.stopPropagation(); closeMenu(); const t = cariT(b.dataset.gmenu), r = b.getBoundingClientRect(), m = document.createElement('div'); m.className = 'menu';
    m.style.cssText = `position:fixed;top:${r.bottom + 6}px;right:${Math.max(8, innerWidth - r.right)}px;z-index:60`;
    m.innerHTML = `<button data-m="ubah">${ic('edit', 's')}Ubah pemetaan & koneksi</button><button data-m="kode">${ic('key', 's')}Tampilkan kode rahasia</button><button data-m="aktif">${ic(t.Aktif ? 'x' : 'check', 's')}${t.Aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>`;
    document.body.appendChild(m);
    m.onclick = async ev => { const x = ev.target.closest('[data-m]'); if (!x) return; closeMenu();
      if (x.dataset.m === 'ubah') bukaWizard(t);
      if (x.dataset.m === 'kode') { try { const k = await call('target.rahasia', { id: t.TargetID }); modal('Kode rahasia · ' + esc(t.Nama), `<div class="code" id="kodeR" style="white-space:normal;max-height:none;font-size:14px">${esc(k.rahasia)}</div><div class="muted" style="font-size:12px">Hanya untuk pemilik sheet (diisi di baris SECRET script penerima). Melihat kode ini tercatat di Log.</div>`, [{ l: 'Salin', fn: () => { copyText(k.rahasia, 'Kode rahasia disalin.', document.getElementById('kodeR')); return false; } }, { l: 'Tutup', pri: true }]); } catch (e2) { modalGagal(e2); } }
      if (x.dataset.m === 'aktif') jalan(t.TargetID, 'aktif', async () => { await call('target.aktif', { id: t.TargetID, aktif: !t.Aktif }); toast(t.Aktif ? 'Target dinonaktifkan.' : 'Target diaktifkan.'); });
    }; });
}
/** Cek semua / Update semua: satu sheet per panggilan (aman untuk batas waktu Google), progres & durasi per sheet. */
async function jalankanSemua(jenis) {
  const ts = S.gs.targets.filter(t => t.Aktif), M = S.gsMassal = { jenis, ids: ts.map(t => t.TargetID), st: {}, jalan: true, stop: false, mulai: Date.now(), lihat: '' };
  ts.forEach(t => { M.st[t.TargetID] = { st: 'antre' }; });
  renderGs();
  for (const t of ts) {
    if (S.gsMassal !== M) return;
    const x = M.st[t.TargetID];
    if (M.stop) { x.st = 'henti'; continue; }
    if (jenis === 'update' && t.TabBaru) { x.st = 'lewat'; x.ket = 'tab baru belum dikonfirmasi'; continue; }
    x.st = 'jalan'; S.gsSibuk[t.TargetID] = jenis; S.gsMulai[t.TargetID] = Date.now(); renderGs();
    const t0 = Date.now();
    try {
      const r = await callTahan(jenis === 'update' ? 'target.update' : 'target.cek', { id: t.TargetID });
      S.gsCek[t.TargetID] = r; S.gsF[t.TargetID] = fAwalGs(r);   // v5.11.0: buka di yang perlu diperiksa
      if (r.ditahan || r.batal) { x.st = 'ditahan'; x.ket = 'ditahan: ' + ((r.alarm[0] || {}).j || 'alarm') + ' · tidak ada yang ditulis'; }
      else if (r.batalTulis) { x.st = 'gagal'; x.ket = r.batalTulis.kode + ' · tidak ada yang ditulis'; }
      else { durSimpan(t.TargetID, jenis, Date.now() - t0); x.st = 'ok'; x.ket = jenis === 'update' ? r.ditulis + ' sel ditulis' : (r.n ? r.n.tulis + ' sel akan ditulis · ' + (r.nAlarm ?? r.alarm.length) + ' alarm' : ''); x.sel = r.ditulisSel || null; }
    } catch (e) { x.st = 'gagal'; x.ket = e.pesan || e.message || String(e); }
    x.ms = Date.now() - t0; delete S.gsSibuk[t.TargetID]; renderGs();
  }
  M.jalan = false; M.selesai = Date.now(); renderGs();
  try { await muatGs(); } catch (e) { /* biarkan */ }
  renderGs(); muatUlangRefDiam();
  const ok = M.ids.filter(id => M.st[id].st === 'ok').length;
  toast((jenis === 'update' ? 'Menulis ke semua sheet' : 'Cek semua sheet') + ' selesai: ' + ok + ' dari ' + M.ids.length + ' sheet · ' + dtk(M.selesai - M.mulai) + '.', ok < M.ids.length);
}
/** Riwayat tulis satu sheet unit (bulan ini + bulan lalu) dengan saringan tanggal & kontrak. */
async function bukaRiwayatTulis(t) {
  let R; try { R = await call('target.riwayatTulis', { id: t.TargetID }); } catch (e) { modalGagal(e); return; }
  const tgl = [...new Set(R.rows.map(x => String(x.Waktu).slice(0, 10)))];
  const isi = (q, d) => { const xs = R.rows.filter(x => (!d || String(x.Waktu).slice(0, 10) === d) && (!q || (x.NoKontrak + ' ' + x.KontrakID).toLowerCase().indexOf(q.toLowerCase()) >= 0));
    return `<div class="muted" style="font-size:12px">${xs.length} sel${R.total > R.rows.length ? ` · ditampilkan ${R.rows.length} terbaru dari ${R.total}` : ''}</div><div class="tbl-wrap" style="max-height:52vh"><table class="t" style="font-size:12px"><thead><tr><th>Waktu</th><th>Oleh</th><th class="num">Baris</th><th>Kontrak</th><th>Kolom</th><th>Sebelum → ditulis</th></tr></thead><tbody>
     ${xs.slice(0, 400).map(x => `<tr><td class="tnum">${esc(waktuPendek(x.Waktu))}</td><td>${esc(namaUser(x.Oleh))}</td><td class="num">${esc(x.Baris)}</td><td class="mono" style="font-size:12.5px">${esc(x.NoKontrak)}</td><td>${esc(labelField(x.Field))}</td><td class="mono" style="font-size:12.5px"><span class="diff-old">${esc(x.NilaiLama) || 'Kosong'}</span> → <span class="diff-new">${esc(x.NilaiBaru) || 'Kosong'}</span></td></tr>`).join('') || '<tr><td colspan="6" class="muted">Belum ada sel yang ditulis.</td></tr>'}</tbody></table></div>`; };
  modal('Riwayat tulis · ' + esc(t.Nama), `<div class="row" style="gap:8px"><input class="inp" id="rwQ" data-bebas placeholder="Cari nomor kontrak" style="flex:1 1 200px"><select class="inp" id="rwD" data-bebas style="width:auto">${opsi(tgl.map(d => [d, d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4)]), '', 'Semua tanggal')}</select></div><div id="rwIsi">${isi('', '')}</div>
    <div class="muted" style="font-size:12px">Sumber: log Push (bulan ini dan bulan lalu). Setiap sel yang ditulis SKM tercatat di sini.</div>`, [{ l: 'Salin', fn: d => { const q = d.querySelector('#rwQ').value, dd = d.querySelector('#rwD').value;
      const xs = R.rows.filter(x => (!dd || String(x.Waktu).slice(0, 10) === dd) && (!q || (x.NoKontrak + ' ' + x.KontrakID).toLowerCase().indexOf(q.toLowerCase()) >= 0));
      copyText(xs.map(x => `${x.Waktu} · baris ${x.Baris} · ${x.NoKontrak} · ${labelField(x.Field)}: "${x.NilaiLama}" → "${x.NilaiBaru}"`).join('\n'), xs.length + ' baris disalin.'); return false; } }, { l: 'Tutup', pri: true }]);
  { const q = document.getElementById('rwQ'), dd = document.getElementById('rwD'), seg = () => { document.getElementById('rwIsi').innerHTML = isi(q.value, dd.value); }; if (q) { q.oninput = seg; dd.onchange = seg; } }   // v5.13.2: langsung, ketikan pertama tidak hilang
}
function muatUlangRefDiam() { call('data.ref').then(x => { terimaRef(x.ref, x.cfg, x.users, x.targets, x.antrianBaru); perbaruiBadge(); }).catch(() => {}); }

/* ---------------- wizard tambah / ubah target ---------------- */
const FMT_TGL = ['dd/MM/yyyy', 'dd-MMM-yyyy', 'yyyy-MM-dd'];
/** Isian dasar dari target tersimpan (t) atau kosong. */
function buatWzDasar(t) {
  const W = { step: 1, edit: t ? t.TargetID : '', version: t ? t.Version : '', rahasia: '', script: null, tes: null, header: null, hdrRow: Number(t && t.BarisHeader) || 0, cek: null, sibuk: '', jalankanUpdate: true,
    t: t ? { Nama: t.Nama, WebAppUrl: t.WebAppUrl, ModeTab: t.ModeTab, TabNama: t.TabNama, CaraTerbaru: t.CaraTerbaru || 'TANGGAL_DI_NAMA', FormatTanggal: t.FormatTanggal || 'dd/MM/yyyy', AliasHeaderKunci: t.AliasHeaderKunci || '' }
      : { Nama: '', WebAppUrl: '', ModeTab: 'FIXED', TabNama: '', CaraTerbaru: 'TANGGAL_DI_NAMA', FormatTanggal: 'dd/MM/yyyy', AliasHeaderKunci: '' },
    map: {}, info: [], terjemah: {}, nilai: {}, pilihan: {} };
  W.t.FilterJudul = t ? t.FilterJudul || '' : ''; W.t.FilterTeks = t ? t.FilterTeks || 'FF' : 'FF';
  if (t) t.kolom.forEach(k => { if (k.Field.indexOf('INFO:') === 0) W.info.push([k.Field.slice(5), k.JudulHeader]); else W.map[k.Field] = k.JudulHeader; if (KD.bool(k.Terjemah)) W.terjemah[k.Field] = true; });
  if (t) (t.nilai || []).forEach(x => { (W.nilai[x.Field] = W.nilai[x.Field] || {})[x.NilaiSKM] = x.NilaiSheet; });
  return W;
}
function buatWz(t) {
  const W = buatWzDasar(t); W.sidik = t ? t.Sidik || '' : ''; W.milik = S.me.username; W.isiAwal = intiDraf(W); if (t) awalUbah(W, t);
  return W;
}
/** v5.16.0: bila masih ada draft untuk target ini, ditanya dulu (dulu langsung tertimpa form kosong). */
function bukaWizard(t, langsung) {
  const d = !langsung && cariDraf(t ? t.TargetID : ''); if (d) { tanyaAdaDraf(t, d); return; }
  S.wz = buatWz(t); go('wizard');
}
const wzKoneksi = (W = S.wz) => W.edit && !W.rahasia && !W.t.WebAppUrlBaru ? { id: W.edit } : { url: W.t.WebAppUrl, rahasia: W.rahasia, id: W.edit || undefined };
function wzTab() { const W = S.wz; if (!W.tes) return ''; const tabs = W.tes.tabs.map(x => x.nama); return W.t.ModeTab === 'FIXED' ? (tabs.indexOf(W.t.TabNama) >= 0 ? W.t.TabNama : '') : SKD.pilihTab(tabs, W.t); }
/** F4a.2: field lama (tahap, tanggal, PIC, dok tagih, parsial, populasi, segment, jumlah lokasi, kendala umum/detil) tidak ditawarkan lagi. */
function wzFields() { return SKD.FIELD.filter(f => !f[4]).map(f => [f[0], f[1], f[2]]); }
function wzKolom() {
  const W = S.wz, hdr = W.header && W.hdrRow ? W.header[W.hdrRow - 1] || [] : [], letter = j => { const i = hdr.findIndex(h => SKD.normHeader(h) === SKD.normHeader(j)); return i >= 0 ? SKD.huruf(i + 1) : ''; }, huruf = j => letter(j) || (W.edit && !W.header && W.awal && W.awal.huruf[SKD.normHeader(j)]) || '';
  const k = wzFields().filter(f => W.map[f[0]]).map(f => ({ Field: f[0], Arah: f[1], JudulHeader: W.map[f[0]], AliasHeader: f[0] === 'KUNCI' ? W.t.AliasHeaderKunci : '', KolomTerakhir: huruf(W.map[f[0]]), Terjemah: f[1] === 'TULIS' && W.terjemah[f[0]] ? 'TRUE' : '' }));
  return k.concat(W.info.filter(x => x[0] && x[1]).map(x => ({ Field: 'INFO:' + x[0], Arah: 'BACA', JudulHeader: x[1], AliasHeader: '', KolomTerakhir: huruf(x[1]) })));
}
function viewWizard() {
  const W = S.wz; if (!W) return '<div class="muted">Tidak ada wizard yang terbuka.</div>';
  if (W.edit) return viewUbah(W);   // v5.20.0
  const L = LANGKAH_WZ, st = W.step, sib = !!W.sibuk, tahan = !!(W.baca || W.beda);
  let body = '', bisaLanjut = true;
  if (W.beda) body = bedaHtml(W);
  else if (W.baca) body = `<div class="row" role="status" style="min-height:90px;justify-content:center"><span class="bspin"></span><span>${esc(W.baca)}…</span></div>`;
  if (!tahan && st === 1) {
    bisaLanjut = !!W.tes;
    body = `<label class="of"><span>Nama target</span><input class="inp" id="wNama" value="${esc(W.t.Nama)}" placeholder="mis. Billcom Telkomsat 2026" maxlength="80"></label>
    <div class="card" style="background:var(--surface2);box-shadow:none;display:flex;flex-direction:column;gap:16px">
     <div><b>Kirim ke pemilik sheet (sekali saja)</b><ol class="muted" style="font-size:12.5px;margin:6px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:3px">
      <li>Tempel script dari tombol <b>Salin script penerima</b> di salah satu tempat: <b>project baru</b> di script.google.com (isi <span class="mono">SKM_SHEET_ID</span> dengan ID sheet), atau di sheet itu lewat <b>Extensions › Apps Script › + › Script</b> sebagai <b>file baru</b>. Bila sudah ada script lain, <b>jangan dihapus</b>: script penerima tidak punya doGet dan semua namanya berawalan skm, jadi tidak bentrok.</li>
      <li>Ganti <span class="mono">ISI-KODE-RAHASIA</span> dengan kode rahasia di bawah. Simpan.</li>
      <li>Pilih fungsi <span class="mono">skmPasang</span> → <b>Run</b> → izinkan akses (memasang pencatat edit manual).</li>
      <li><b>Deploy › New deployment › Web app</b> · Execute as: <b>Me</b> · Who has access: <b>Anyone / Siapa saja</b> (bukan "…yang memiliki Akun Google") → kirim URL berakhiran <span class="mono">/exec</span> ke FF. Deployment lama (bila ada) tidak perlu diubah.</li></ol></div>
     <div class="row"><button class="btn ton sm" id="wScript" ${sib ? 'disabled' : ''}>${ic('copy', 's')}Salin script penerima</button><span class="muted" style="font-size:12px">${W.script ? 'Script versi ' + W.script.versi + ' · ' + W.script.kode.split('\n').length + ' baris' : ''}</span></div>
     <div class="row" style="align-items:flex-end"><label class="of" style="flex:1 1 260px"><span>Kode rahasia</span><input class="inp mono" id="wRahasia" value="${esc(W.rahasia)}" placeholder="klik Buat kode acak" autocomplete="off"></label>
      <button class="btn sm" id="wGen" ${sib ? 'disabled' : ''}>Buat kode acak</button>${W.rahasia ? `<button class="btn sm ghost" id="wCopyKode">${ic('copy', 's')}Salin kode</button>` : ''}</div>
     <label class="of"><span>Web App URL dari pemilik sheet</span><input class="inp mono" id="wUrl" value="${esc(W.t.WebAppUrl)}" placeholder="https://script.google.com/macros/s/…/exec" style="font-size:12.5px"></label>
     <div class="row"><button class="btn pri sm" id="wTes" ${sib ? 'disabled' : ''}>${W.sibuk === 'tes' ? '<span class="bspin"></span>Menghubungi…' : ic('link', 's') + 'Tes koneksi'}</button>${W.tes ? '' : '<span class="muted" style="font-size:12px">Wajib berhasil sebelum lanjut.</span>'}</div>
     ${W.tes ? `<div class="note ok">${ic('check', 's')}<span class="tx">Terhubung ke <b>${esc(W.tes.nama)}</b> · ${W.tes.tabs.length} tab · script v${W.tes.versi}${W.tes.versi < W.tes.versiTerbaru ? ' (versi terbaru v' + W.tes.versiTerbaru + ')' : ''} · pencatat edit ${W.tes.pencatat ? '<b>terpasang</b>' : '<b style="color:var(--warn)">belum dipasang</b>'}.${W.tes.waktu ? selesaiHtml(W.tes.waktu) : ''}</span></div>` : ''}
    </div>`;
  }
  if (!tahan && st === 2) {
    const tabs = W.tes.tabs.map(x => x.nama), cocok = W.t.ModeTab === 'TERBARU' && W.t.TabNama ? SKD.tabCocok(tabs, W.t.TabNama) : [], dipakai = wzTab();
    bisaLanjut = !!dipakai;
    body = `<div class="choice"><label class="${W.t.ModeTab === 'FIXED' ? 'on' : ''}"><input type="radio" name="wm" value="FIXED" ${W.t.ModeTab === 'FIXED' ? 'checked' : ''}><span><b>Tab tetap</b><span class="muted" style="font-size:12.5px">Data selalu di tab yang sama.</span></span></label>
     <label class="${W.t.ModeTab === 'TERBARU' ? 'on' : ''}"><input type="radio" name="wm" value="TERBARU" ${W.t.ModeTab === 'TERBARU' ? 'checked' : ''}><span><b>Tab berganti tiap bulan</b><span class="muted" style="font-size:12.5px">Hanya tab bulan terbaru yang ditulis.</span></span></label></div>
    ${W.t.ModeTab === 'TERBARU' ? `<div class="grid g2"><label class="of"><span>Pola nama tab</span><input class="inp mono" id="wPola" value="${esc(W.t.TabNama)}" placeholder="MMM YYYY"><small>MMM = nama bulan (NOV/Nov), MM = angka bulan, YYYY/YY = tahun. Contoh: <span class="mono">MMM YYYY</span> → NOV 2026.</small></label>
      <label class="of"><span>Cara menentukan terbaru</span><select class="inp" id="wCara"><option value="TANGGAL_DI_NAMA" ${W.t.CaraTerbaru !== 'POSISI_TERAKHIR' ? 'selected' : ''}>Baca bulan &amp; tahun dari nama tab</option><option value="POSISI_TERAKHIR" ${W.t.CaraTerbaru === 'POSISI_TERAKHIR' ? 'selected' : ''}>Tab cocok paling kanan</option></select></label></div>
     <div><div class="muted" style="font-size:12px;margin-bottom:8px">Tab yang cocok: ${cocok.length} dari ${tabs.length}</div><div class="row">${cocok.map(x => `<span class="pill ${x.nama === dipakai ? 'p-acc' : 'p-dim'} mono">${esc(x.nama)}${x.nama === dipakai ? ' · terbaru' : ''}</span>`).join('') || '<span class="muted">Belum ada tab yang cocok dengan pola.</span>'}</div>
      <div class="muted" style="font-size:12px;margin-top:8px">Tidak cocok: ${tabs.filter(n => !cocok.some(x => x.nama === n)).map(n => `<span class="mono">${esc(n)}</span>`).join(', ') || '—'}</div></div>`
    : `<label class="of"><span>Pilih tab</span><select class="inp" id="wTab">${opsi(tabs, W.t.TabNama, '— pilih tab —')}</select></label>`}`;
  }
  if (!tahan && st === 3) {
    const H = W.header || [], hdr = W.hdrRow ? H[W.hdrRow - 1] || [] : [], cols = hdr.map((h, i) => [i, String(h || '').trim()]).filter(x => x[1]);
    const sample = j => { const i = hdr.findIndex(h => SKD.normHeader(h) === SKD.normHeader(j)); if (i < 0) return ''; return H.slice(W.hdrRow).map(r => r[i]).filter(Boolean).slice(0, 2).map(esc).join(' · '); };
    const sel = (attr, val) => `<select class="inp" ${attr} style="min-width:190px;width:100%"><option value="">— tidak dipakai —</option>${cols.map(([i, h]) => `<option value="${esc(h)}" ${SKD.normHeader(h) === SKD.normHeader(val) && val ? 'selected' : ''}>${SKD.huruf(i + 1)} · ${esc(h)}</option>`).join('')}</select>`;
    const kol = wzKolom(), err = SKD.validasi(kol);
    if (W.t.FilterJudul && !cols.some(x => SKD.normHeader(x[1]) === SKD.normHeader(W.t.FilterJudul))) err.push('Kolom filter "' + W.t.FilterJudul + '" tidak ada di baris judul ini. Pilih ulang kolomnya, atau matikan filter.');   // v5.16.0
    if (W.filterOn && !W.t.FilterJudul) err.push('Pilih kolom untuk filter baris milik FF, atau matikan filter.');
    bisaLanjut = !err.length;
    body = `<div class="row"><span class="muted" style="font-size:13px;flex:1 1 300px">Judul kolom dibaca dari 15 baris teratas tab <span class="mono">${esc(wzTab())}</span>. Kolom dikenali dari <b>judul</b>, bukan dari hurufnya, jadi tetap benar walau pemilik sheet menyisipkan kolom.</span>
     <label class="of" style="width:170px"><span>Baris judul kolom</span><select class="inp" id="wHdr">${H.map((r, i) => `<option value="${i + 1}" ${W.hdrRow === i + 1 ? 'selected' : ''}>Baris ${i + 1}${(r || []).filter(Boolean).length ? '' : ' (kosong)'}</option>`).join('')}</select></label></div>
    <div class="tbl-wrap"><table class="t wzmap"><thead><tr><th>Field SKM</th><th>Arah</th><th style="min-width:200px">Kolom di sheet</th><th>Contoh isi</th></tr></thead><tbody>
     ${wzFields().map(([f, a, l]) => `<tr><td><b style="font-size:13px">${esc(l)}</b><div class="mono dim" style="font-size:12.5px">${esc(f)}</div></td><td><span class="pill ${a === 'TULIS' ? 'p-acc' : a === 'KUNCI' ? 'p-warn' : 'p-dim'}">${ARAH_KAL[a] || a}</span></td><td>${sel(`data-wmap="${esc(f)}" aria-label="Kolom untuk ${esc(l)}"`, W.map[f] || '')}</td><td class="muted" style="font-size:12px;max-width:260px">${W.map[f] ? sample(W.map[f]) : ''}</td></tr>`).join('')}
    </tbody></table></div>
    <div><div class="row"><div><div class="eyebrow">Info tambahan (hanya dibaca)</div><div class="muted" style="font-size:12.5px">Kolom apa pun dari sheet ini yang ingin ikut tampil di detail kontrak (mis. Periode tagih, AM). Tidak pernah ditulis SKM.</div></div><span class="sp"></span><button class="btn sm ton" id="wInfoAdd">${ic('add', 's')}Tambah kolom info</button></div>
     <div style="display:flex;flex-direction:column;gap:10px;margin-top:12px">${W.info.map(([l, h], i) => `<div class="row" style="flex-wrap:nowrap"><label class="of" style="flex:1"><span>Label di SKM</span><input class="inp" data-winfol="${i}" value="${esc(l)}"></label><div style="flex:1">${sel(`data-winfoh="${i}" aria-label="Kolom info ${i + 1}"`, h)}</div><button class="iconbtn" data-winfox="${i}" aria-label="Hapus">${ic('x', 's')}</button></div>`).join('')}</div></div>
    ${wzFilterHtml(cols)}${wzTerjemahHtml()}
    ${err.length ? err.map(e => `<div class="note crit">${ic('warn', 's')}<span class="tx">${esc(e)}</span></div>`).join('') : `<div class="note ok">${ic('check', 's')}<span class="tx">Pasangan kolom sudah benar: ${kol.filter(k => k.Arah === 'TULIS').length} kolom ditulis SKM, masing-masing ke judul kolom yang berbeda.</span></div>`}
    <div class="note info">${ic('link', 's')}<span class="tx"><b>Pengaman saat menulis:</b> setiap permintaan tulis membawa judul kolom yang diharapkan. Script penerima membaca ulang judul dan kolom nomor kontrak; kalau judul berubah, hilang, atau baris bergeser, seluruh penulisan tab dibatalkan dan muncul alarm <b>${esc(kalAlarm('KOLOM_BERUBAH'))}</b>.</span></div>
    <div class="grid g2"><label class="of"><span>Judul lain untuk kolom kunci (pisah koma, opsional)</span><input class="inp" id="wAlias" value="${esc(W.t.AliasHeaderKunci)}" placeholder="NO KL, NOMOR KONTRAK"></label>
     <label class="of"><span>Format tanggal yang ditulis</span><select class="inp" id="wFmt">${FMT_TGL.map(x => `<option ${W.t.FormatTanggal === x ? 'selected' : ''}>${x}</option>`).join('')}</select><small>Contoh hari ini: ${esc(SKD.fmtTanggal(D.hariIni || hariIniStr(), W.t.FormatTanggal))}</small></label></div>`;
  }
  if (!tahan && st === 4) {
    const r = W.cek;
    body = !r ? `<div class="loading"><div class="spinner"></div>Mengecek sheet…</div>` : `<div class="note info">${ic('eye', 's')}<span class="tx">Cek hanya membaca sheet dan menunjukkan apa yang akan ditulis, <b>tanpa menulis apa pun</b>.</span></div>
     ${r.batal ? '' : `<div class="row"><span class="pill p-dim">${r.n.baris} baris dibaca</span><span class="pill p-ok">${r.n.cocok} cocok</span><span class="pill p-acc">${r.n.tulis} sel akan ditulis</span><span class="pill p-warn">${angka(r.nAlarm ?? r.alarm.length)} alarm</span><span class="pill p-info">${angka(r.padat ? r.padat.kel.baru.nomor : nomorBeda(r.rows.filter(x => x.st === 'BARU')))} nomor belum terdaftar</span></div>`}
     ${gabungAlarm(r.alarm).slice(0, 12).map(a => `<div class="note ${a.j === 'DIUBAH_LUAR' ? 'warn' : 'crit'}">${ic('warn', 's')}<span class="tx"><b>${esc(kalAlarm(a.j))}</b>${barisAlarm(a)} · ${esc(a.txt)}</span></div>`).join('')}
     ${r.titikAwal && !r.batal ? `<div class="note ok">${ic('check', 's')}<span class="tx">Tab pertama kali dipakai: nilai yang ada dijadikan titik awal, tidak dianggap "diubah di luar SKM".</span></div>` : ''}
     ${r.batal ? `<div class="muted">Perbaiki pemetaan (Kembali) atau judul di sheet, lalu ulangi.</div>` : hasilCekHtml({ TargetID: 'WZ', kolom: wzKolom() }, r, S.gsF.WZ || 'tulis')}`;
    bisaLanjut = !!r && !r.batal;
  }
  if (!tahan && st === 5) body = `<div class="note ok">${ic('check', 's')}<span class="tx">Konfigurasi siap: <b>${esc(W.t.Nama)}</b> · ${W.t.ModeTab === 'TERBARU' ? 'tab terbaru pola ' + esc(W.t.TabNama) : 'tab ' + esc(W.t.TabNama)} · ${wzKolom().filter(k => k.Arah === 'TULIS').length} kolom ditulis SKM.</span></div>
    <label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" class="chk" id="wUpd" ${W.jalankanUpdate ? 'checked' : ''}> Langsung <b>tulis ke sheet</b> sesudah disimpan</label>
    <div class="muted" style="font-size:12.5px">Setelah ini, sheet ikut sinkron otomatis tiap 15 menit sesuai pengaturannya di halaman Sheet unit.</div>`;
  return `<div class="card" style="display:flex;flex-direction:column;gap:18px;max-width:980px">
   <div class="wiz-hp" role="progressbar" aria-valuemin="1" aria-valuemax="${L.length}" aria-valuenow="${st}" aria-label="Langkah ${st} dari ${L.length}: ${esc(L[st - 1])}"><span>Langkah ${st} dari ${L.length}: <b>${esc(L[st - 1])}</b></span><i><u style="width:${st / L.length * 100}%"></u></i></div>
   <div class="wiz-steps">${L.map((l, i) => `<span class="${i + 1 === st ? 'on' : i + 1 < st ? 'done' : ''}"><i>${i + 1 < st ? '✓' : i + 1}</i>${l}</span>`).join('')}</div>
   <div id="wDraf" class="wdraf">${tandaDraf(W)}</div>
   <div style="display:flex;flex-direction:column;gap:18px">${W.pulih && !tahan ? `<div class="note ${W.pulih[0]}">${ic(W.pulih[0] === 'ok' ? 'check' : 'warn', 's')}<span class="tx">${W.pulih[1]}</span></div>` : ''}${body}</div>
   <div class="row"><button class="btn" id="wBatal">Batal</button><span class="sp"></span>${tahan ? '' : st > 1 ? `<button class="btn" id="wPrev" ${sib ? 'disabled' : ''}>Kembali</button>` : ''}<button class="btn pri" id="wNext" ${!bisaLanjut || sib || tahan ? 'disabled' : ''} ${W.beda ? 'hidden' : ''}>${W.sibuk && W.sibuk !== 'tes' ? '<span class="bspin"></span>Memproses…' : st === 5 ? ('Simpan & aktifkan') : 'Lanjut'}</button></div></div>`;
}
function renderWz() { const c = document.getElementById('content'); if (!c || S.page !== 'wizard') return; const sc = window.scrollY, a = document.activeElement, id = a && a.id, pos = a && a.selectionStart; c.innerHTML = viewWizard(); bindWizard(); window.scrollTo(0, sc); if (id) { const n = document.getElementById(id); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* select */ } } } }
/** Isian selesai karena tombol lain ditekan: digambar ulang sesudah kliknya sampai (dulu klik pertama bisa hilang). */
let tekan = false; ['pointerdown', 'pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { tekan = n === 'pointerdown'; }, true));
const gambarNanti = W => { const g = () => { if (S.wz === W) renderWz(); }; if (tekan) document.addEventListener('pointerup', () => setTimeout(g), { once: true }); else g(); };
const sibukWz = async (W, jenis, fn) => { W.sibuk = jenis; renderWz(); try { await fn(); } catch (e) { if (S.wz === W || jenis === 'simpan') modalGagal(e); } finally { W.sibuk = ''; renderWz(); } };
function bindWizard() {
  const W = S.wz; if (!W) return;
  if (W.edit) { bindUbah(W); return; }   // v5.20.0
  const $w = s => document.querySelector('#content ' + s), $$w = s => document.querySelectorAll('#content ' + s);
  const sibuk = (jenis, fn) => sibukWz(W, jenis, fn);
  $w('#wBatal').onclick = batalWizard;
  if (W.beda) { bindBeda(W); return; }
  if (W.baca) return;
  drafCek(500);
  if ($w('#wPrev')) $w('#wPrev').onclick = () => { W.step--; W.pulih = null; W.tuju = 0; renderWz(); };
  bindIsianWz(W, $w, $$w, sibuk);
  if ($w('#wUpd')) $w('#wUpd').onchange = e => { W.jalankanUpdate = e.target.checked; };
  $$w('[data-gf]').forEach(b => b.onclick = () => { S.gsF.WZ = b.dataset.gf.split('|')[1]; renderWz(); });
  $$w('[data-gbuka]').forEach(b => b.onclick = () => { S.gsLipat.WZ = !S.gsLipat.WZ; renderWz(); });
  $$w('[data-gk]').forEach(a => a.onclick = e => { e.preventDefault(); if (kontrak(a.dataset.gk)) openDrawer(a.dataset.gk); });
  $w('#wNext').onclick = () => {
    W.pulih = null;
    if (W.step === 1) { W.step = 2; renderWz(); return; }
    if (W.step === 2) return sibuk('header', async () => {
      const r = await call('target.header', Object.assign(wzKoneksi(), { tab: wzTab() }));
      W.header = r.header;
      // baris judul: pakai yang tersimpan, atau baris dengan judul kunci yang dikenali
      if (!W.hdrRow || !r.header[W.hdrRow - 1]) { let best = 0, skor = -1; r.header.forEach((row, i) => { const s = Object.keys(SKD.sarankan(row)).length + (SKD.sarankan(row).KUNCI ? 5 : 0); if (s > skor) { skor = s; best = i + 1; } }); W.hdrRow = best || 1; }
      if (!Object.keys(W.map).length) { const sg = SKD.sarankan(r.header[W.hdrRow - 1]); Object.keys(sg).forEach(f => { W.map[f] = String(r.header[W.hdrRow - 1][sg[f] - 1]).trim(); }); }
      W.step = 3;
    });
    if (W.step === 3) { W.step = 4; return wzCek(W); }
    if (W.step === 4) { W.step = 5; renderWz(); return; }
    if (W.step === 5) return sibuk('simpan', () => simpanWz(W));
  };
}

/** Isian yang sama untuk Tambah (5 langkah) dan Ubah target (satu halaman). */
function bindIsianWz(W, $w, $$w, sibuk) {
  if ($w('#wNama')) $w('#wNama').oninput = e => { W.t.Nama = e.target.value; };
  if ($w('#wUrl')) $w('#wUrl').oninput = e => { W.t.WebAppUrl = e.target.value.trim(); W.t.WebAppUrlBaru = true; W.tes = null; const n = $w('#wNext'); if (n) n.disabled = true; if (W.edit) koneksiUbah(W); };
  if ($w('#wRahasia')) $w('#wRahasia').oninput = e => { W.rahasia = e.target.value.trim(); W.tes = null; const n = $w('#wNext'); if (n) n.disabled = true; if (W.edit) koneksiUbah(W); };
  if ($w('#wScript')) $w('#wScript').onclick = () => sibuk('script', async () => { W.script = W.script || await call('target.script'); copyText(W.script.kode, 'Script penerima disalin. Tempel di Apps Script sheet unit.', null); });
  if ($w('#wGen')) $w('#wGen').onclick = () => sibuk('gen', async () => { W.rahasia = (await call('target.rahasiaBaru')).rahasia; W.tes = null; if (W.edit) koneksiUbah(W); toast('Kode rahasia dibuat. Kirim ke pemilik sheet bersama script.'); });
  if ($w('#wCopyKode')) $w('#wCopyKode').onclick = () => copyText(W.rahasia, 'Kode rahasia disalin.', $w('#wRahasia'));
  if ($w('#wTes')) $w('#wTes').onclick = () => sibuk('tes', async () => { if (!W.t.Nama.trim()) throw { pesan: 'Isi nama target dulu.' }; W.tes = await call('target.tes', wzKoneksi(W)); if (S.wz !== W) return; toast('Koneksi berhasil.'); if (W.tuju > 1) { W.sibuk = ''; await pulihkanDraf(W, true); } else W.pulih = null; });
  $$w('input[name=wm]').forEach(x => x.onchange = () => { W.t.ModeTab = x.value; W.t.TabNama = x.value === 'TERBARU' ? (W.t.TabNama && /M/.test(W.t.TabNama) ? W.t.TabNama : 'MMM YYYY') : ''; if (W.awal && W.awal.t.ModeTab === x.value) W.t.TabNama = W.awal.t.TabNama; W.header = null; renderWz(); });
  if ($w('#wPola')) $w('#wPola').oninput = e => { W.t.TabNama = e.target.value; W.header = null; clearTimeout(W.tm); W.tm = setTimeout(renderWz, 300); };
  if ($w('#wCara')) $w('#wCara').onchange = e => { W.t.CaraTerbaru = e.target.value; W.header = null; renderWz(); };
  if ($w('#wTab')) $w('#wTab').onchange = e => { W.t.TabNama = e.target.value; W.header = null; renderWz(); };
  if ($w('#wHdr')) $w('#wHdr').onchange = e => { W.hdrRow = +e.target.value; renderWz(); };
  $$w('[data-wmap]').forEach(s => s.onchange = () => { W.map[s.dataset.wmap] = s.value; renderWz(); });
  $$w('[data-winfoh]').forEach(s => s.onchange = () => { W.info[+s.dataset.winfoh][1] = s.value; renderWz(); });
  $$w('[data-winfol]').forEach(s => s.oninput = () => { W.info[+s.dataset.winfol][0] = s.value.trim(); });
  $$w('[data-winfox]').forEach(b => b.onclick = () => { W.info.splice(+b.dataset.winfox, 1); renderWz(); });
  if ($w('#wInfoAdd')) $w('#wInfoAdd').onclick = () => { W.info.push(['', '']); renderWz(); };
  if ($w('#wAlias')) $w('#wAlias').oninput = e => { W.t.AliasHeaderKunci = e.target.value; };
  if ($w('#wFmt')) $w('#wFmt').onchange = e => { W.t.FormatTanggal = e.target.value; renderWz(); };
  if ($w('#wzFOn')) $w('#wzFOn').onclick = () => { const on = W.t.FilterJudul || W.filterOn; W.filterOn = !on; W.t.FilterJudul = on ? '' : W.map.UIC || String((W.header && W.header[W.hdrRow - 1] || []).find(h => SKD.normHeader(h) === 'UIC') || '').trim(); renderWz(); };   // v5.20.0: dulu tidak menyala bila kolom UIC belum dipasangkan
  if ($w('#wzFKol')) $w('#wzFKol').onchange = e => { W.t.FilterJudul = e.target.value; renderWz(); };
  if ($w('#wzFTeks')) $w('#wzFTeks').oninput = e => { W.t.FilterTeks = e.target.value; };
  $$w('[data-wztj-on]').forEach(b => b.onclick = () => { const f = b.dataset.wztjOn; W.terjemah[f] = !W.terjemah[f]; renderWz(); });
  $$w('[data-wztj]').forEach(x => { const isi = () => { const [f, v] = JSON.parse(x.dataset.wztj); (W.nilai[f] = W.nilai[f] || {})[v] = x.value.trim(); }; x.oninput = isi; x.onchange = () => { isi(); gambarNanti(W); }; });
  $$w('[data-wztj-na]').forEach(x => x.onclick = () => { const [f, v] = JSON.parse(x.dataset.wztjNa), m = W.nilai[f] = W.nilai[f] || {}; m[v] = m[v] === SKD.TIDAK_ADA ? '' : SKD.TIDAK_ADA; renderWz(); });
  $$w('[data-wztj-ulang]').forEach(x => x.onclick = () => { delete W.pilihan[x.dataset.wztjUlang]; renderWz(); });
  $$w('[data-wztj-tambah]').forEach(x => x.onclick = () => tambahNilaiSkm(x.dataset.wztjTambah));
  // saran terjemahan dimuat ulang bila kolom pemetaannya berganti
  if (!W.edit || (W.header && W.tes && W.buka === 'bar')) wzKolom().forEach(k => { if (W.terjemah[k.Field] && k.Arah === 'TULIS' && (!W.pilihan[k.Field] || W.pilihan[k.Field].kol !== k.JudulHeader)) muatPilihan(k.Field); });
}
/** Simpan target. tambah = pilihan dari Cek sebelum simpan (isi, bersih). */
async function simpanWz(W, tambah, tanpaUpdate) {
  clearTimeout(W.tmDraf); W.henti = true; if (W.kirimP) await W.kirimP;   // v5.16.0: draft tidak boleh menyusul sesudah target tersimpan
  let r; try { r = await call('target.simpan', { target: Object.assign({}, W.t, { TargetID: W.edit, BarisHeader: String(W.hdrRow || ''), VersiScript: W.tes && String(W.tes.versi), SpreadsheetID: W.tes && W.tes.id, NamaFile: W.tes && W.tes.nama }), kolom: wzKolom(), nilai: wzNilai(), rahasia: W.rahasia || undefined, sidik: W.sidik || undefined, ...tambah }); }
  catch (e) {
    W.henti = false; if (S.wz !== W) drafKirim(W); else if (e && e.kode === 'KONFLIK' && W.edit) { await muatGs(); if (S.wz === W) { drafBeda(W); return; } }
    throw e;
  }
  const jalan = W.jalankanUpdate && !tanpaUpdate, diSini = S.page === 'wizard' && S.wz === W; drafLepas(W); if (S.wz === W) S.wz = null; aturDraf(S.draf.filter(x => x.id !== W.edit)); S.gs = null; muatUlangRefDiam();
  toast(W.edit ? 'Perubahan target disimpan.' : 'Target disimpan.');
  if (diSini) go('gsheet');
  if (jalan) { S.gsBuka = r.id; S.gsSibuk[r.id] = 'update'; S.gsMulai[r.id] = Date.now(); try { await muatGs(); renderGs(); S.gsCek[r.id] = await callTahan('target.update', { id: r.id }); S.gsF[r.id] = fAwalGs(S.gsCek[r.id]); toast(S.gsCek[r.id].ditulis !== undefined ? S.gsCek[r.id].ditulis + ' sel ditulis ke sheet unit' + (S.gsCek[r.id].dikosongkan ? ', ' + S.gsCek[r.id].dikosongkan + ' sel di kolom lama dikosongkan.' : '.') : 'Belum ditulis. Lihat alarmnya.'); } catch (e) { modalGagal(e); } finally { delete S.gsSibuk[r.id]; try { await muatGs(); } catch (e2) { /* biarkan */ } renderGs(); muatUlangRefDiam(); } }
}

/** Langkah 4: Cek saja tanpa menyimpan. */
async function wzCek(W) {
  W.cek = null; S.gsF.WZ = 'tulis'; W.sibuk = 'cek'; renderWz();
  const konfig = { target: Object.assign({}, W.t, { TargetID: W.edit, BarisHeader: String(W.hdrRow), TabTerakhirDipakai: '', VersiScript: W.tes && String(W.tes.versi) }), kolom: wzKolom(), nilai: wzNilai(), rahasia: W.edit ? W.rahasia || undefined : W.rahasia };
  try { const r = await callTahan('target.cek', { konfig }); W.cek = r; } catch (e) { if (S.wz === W) { W.step = 3; modalGagal(e); } } finally { W.sibuk = ''; renderWz(); }
}

/* ---------------- F4a.1 · wizard: filter baris milik FF & terjemahan nilai ---------------- */
function wzFilterHtml(cols) {
  const W = S.wz, on = !!(W.t.FilterJudul || W.filterOn);
  return `<div class="card" style="background:var(--surface2);box-shadow:none;display:flex;flex-direction:column;gap:12px">
   <div class="row"><div style="flex:1"><div class="eyebrow">Filter baris milik FF (opsional)</div><div class="muted" style="font-size:12.5px">Hanya baris yang kolom tertentu berisi teks tertentu (mis. UIC berisi "FF") yang dibaca, ditulis, dan masuk Antrean. Baris unit lain tidak disentuh; kontrak SKM yang di sheet ini milik unit lain ditandai pindah unit.</div></div><button type="button" class="toggle ${on ? 'on' : ''}" id="wzFOn" aria-label="Pakai filter baris"></button></div>
   ${on ? `<div class="grid g2"><label class="of"><span>Kolom yang dicek</span><select class="inp" id="wzFKol">${cols.some(([i, h]) => SKD.normHeader(h) === SKD.normHeader(W.t.FilterJudul)) ? '' : `<option value="${esc(W.t.FilterJudul)}" selected>${W.t.FilterJudul ? 'Pilih ulang kolom' : 'Pilih kolom'}</option>`}${cols.map(([i, h]) => `<option value="${esc(h)}" ${SKD.normHeader(h) === SKD.normHeader(W.t.FilterJudul) ? 'selected' : ''}>${SKD.huruf(i + 1)} · ${esc(h)}</option>`).join('')}</select><small>Mis. kolom UIC minggu lalu.</small></label>
    <label class="of"><span>Berisi teks (pisah koma)</span><input class="inp" id="wzFTeks" value="${esc(W.t.FilterTeks)}" placeholder="FF"><small>Huruf besar/kecil tidak dibedakan. "FF" cocok dengan SO-FF.</small></label></div>` : ''}</div>`;
}
const PILIHAN_SKM = f => f === 'KENDALA_UMUM' || f === 'UPDATE_SI' ? [] : f === 'TAHAP' ? D.ref.tahap.filter(x => x.Aktif).map(x => x.Label)
  : f === 'UIC' ? aktifRef(D.ref.uic).map(x => x.Kode) : f === 'DOK_TAGIH' ? ['BAST', 'BAA'] : f === 'PIC' ? picList() : [];
function wzTerjemahHtml() {
  const W = S.wz, fs = wzKolom().filter(k => k.Arah === 'TULIS' && PILIHAN_SKM(k.Field).length);
  if (!fs.length) return '';
  const NA = SKD.TIDAK_ADA;
  return fs.map(k => { const f = k.Field, on = !!W.terjemah[f], pl = W.pilihan[f], siap = pl && pl.kol === k.JudulHeader && !pl.muat, map = W.nilai[f] || {}, src = PILIHAN_SKM(f), kurang = src.filter(v => !map[v]), na = src.filter(v => map[v] === NA);
    const daftar = siap && pl.daftar && pl.daftar.length ? pl.daftar : null, saran = siap ? (daftar ? daftar.map(v => ({ v, ket: 'daftar pilihan sheet' })) : []).concat(pl.nilai.filter(x => !daftar || daftar.indexOf(x.v) < 0).map(x => ({ v: x.v, ket: x.n + ' baris' }))) : [];
    const diLuar = v => daftar && map[v] && map[v] !== NA && daftar.indexOf(map[v]) < 0;
    return `<div class="card" style="background:var(--surface2);box-shadow:none;display:flex;flex-direction:column;gap:12px">
     <div class="row"><div style="flex:1"><div class="eyebrow">Terjemahan nilai · ${esc(labelField(f))} → ${esc(k.JudulHeader)}</div><div class="muted" style="font-size:12.5px">Nyalakan bila kolom ini sudah punya daftar nilai sendiri (mis. dropdown dashboard unit). SKM menulis nilai versi sheet.</div></div><button type="button" class="toggle ${on ? 'on' : ''}" data-wztj-on="${esc(f)}" aria-label="Terjemahan ${esc(labelField(f))}"></button></div>
     ${on ? `<datalist id="dl-${esc(f)}">${saran.map(x => `<option value="${esc(x.v)}">${esc(x.ket)}</option>`).join('')}</datalist>
      <div class="tbl-wrap"><table class="t"><thead><tr><th>Nilai di SKM</th><th style="min-width:240px">Ditulis di sheet sebagai</th><th></th></tr></thead><tbody>
      ${src.map(v => { const tdk = map[v] === NA; return `<tr><td class="mono" style="font-size:12px">${esc(v)}</td><td>${tdk ? `<span class="pill p-dim">Tidak tersedia di sheet · tidak ditulis</span>` : `<input class="inp" list="dl-${esc(f)}" data-wztj='${esc(JSON.stringify([f, v]))}' value="${esc(map[v] || '')}" placeholder="kosong = jangan tulis (alarm)" style="width:100%">${diLuar(v) ? `<small style="color:var(--warn)">Tidak ada di daftar pilihan sheet</small>` : ''}`}</td>
        <td><button type="button" class="btn sm ${tdk ? '' : 'ghost'}" data-wztj-na='${esc(JSON.stringify([f, v]))}' title="Nilai ini memang tidak ada di daftar sheet: sel dibiarkan, bukan alarm">${tdk ? 'Isi terjemahan' : 'Tidak ada di sheet'}</button></td></tr>`; }).join('')}</tbody></table></div>
      ${f === 'UIC' ? `<div class="row" style="gap:8px;flex-wrap:wrap"><input class="inp" id="wzUicBaru" placeholder="Nilai UIC baru di SKM, mis. COMM-XYZ" maxlength="40" style="flex:1 1 220px"><button type="button" class="btn sm" data-wztj-tambah="UIC">${ic('add', 's')} Tambah nilai</button></div>` : ''}
      <div class="muted" style="font-size:12px">${!siap ? '<span class="bspin" style="width:10px;height:10px"></span> Mengambil daftar pilihan kolom ' + esc(k.JudulHeader) + '…'
        : daftar ? `Saran dari <b>daftar pilihan (dropdown)</b> kolom ${esc(k.JudulHeader)}: ${daftar.length} nilai${pl.nilai.length ? ', plus isi sel yang ada' : ''}. Nilai SKM yang tidak ada di daftar otomatis ditandai <b>Tidak ada di sheet</b>.`
        : pl.daftar === null ? `Saran dari isi sel kolom ${esc(k.JudulHeader)} (${pl.nilai.length} nilai berbeda). Untuk membaca daftar dropdown, perbarui script penerima ke v3.`
        : `Kolom ${esc(k.JudulHeader)} tidak punya dropdown. Saran dari isi sel (${pl.nilai.length} nilai berbeda).`} Boleh diketik bebas. <a href="#" data-wztj-ulang="${esc(f)}">Muat ulang</a></div>
      ${kurang.length ? `<div class="note warn">${ic('warn', 's')}<span class="tx">${kurang.length} nilai SKM belum diterjemahkan. Kontrak dengan nilai itu tidak ditulis dan muncul sebagai alarm.</span></div>` : ''}
      ${na.length ? `<div class="note info">${ic('flag', 's')}<span class="tx">${na.length} nilai ditandai tidak tersedia di sheet (${na.map(esc).join(', ')}). Kontrak dengan nilai itu: sel dibiarkan apa adanya, status "Nilai tidak tersedia di sheet", bukan alarm.</span></div>` : ''}` : ''}</div>`; }).join('');
}
async function muatPilihan(f) {
  const W = S.wz, kol = W.map[f], hdr = W.header && W.header[W.hdrRow - 1] || [], c = hdr.findIndex(h => SKD.normHeader(h) === SKD.normHeader(kol)) + 1;
  if (W.pilihan[f] && W.pilihan[f].kol === kol) return;          // sudah/sedang dimuat untuk kolom ini
  W.pilihan[f] = { kol, muat: true, nilai: [], daftar: null };
  let hasil = { nilai: [], daftar: null };
  if (c) { try { hasil = await call('target.nilaiKolom', Object.assign(wzKoneksi(), { tab: wzTab(), hdrRow: W.hdrRow, c })); } catch (e) { /* saran kosong */ } }
  if (S.wz !== W || W.map[f] !== kol) return;
  W.pilihan[f] = { kol, nilai: hasil.nilai || [], daftar: hasil.daftar === undefined ? null : hasil.daftar };
  const d = W.pilihan[f].daftar;
  if (d && d.length) { const m0 = JSON.stringify(W.nilai[f] || {});   // isi otomatis: yang sama persis (huruf besar/kecil diabaikan) → nilai itu; yang tidak ada di daftar → Tidak ada di sheet
    const m = W.nilai[f] = W.nilai[f] || {}, up = {}; d.forEach(v => { up[v.toUpperCase()] = v; });
    PILIHAN_SKM(f).forEach(v => { if (!m[v]) m[v] = up[String(v).toUpperCase()] || SKD.TIDAK_ADA; });
    if (W.awal && W.awal.terjemah[f] && SKD.normHeader(W.awal.map[f]) === SKD.normHeader(kol) && JSON.stringify(W.awal.nilai[f] || {}) === m0) W.awal.nilai[f] = Object.assign({}, m);   // v5.20.0: isi otomatis bukan perubahan dari pengguna
  }
  renderWz();
}
async function tambahNilaiSkm(f) {
  const inp = document.getElementById('wzUicBaru'), kode = (inp && inp.value || '').trim().toUpperCase();
  if (!kode) return;
  if (D.ref.uic.some(x => x.Kode.toUpperCase() === kode)) { const x = D.ref.uic.find(y => y.Kode.toUpperCase() === kode); if (x.Aktif) { toast('Nilai ' + kode + ' sudah ada.'); return; } }
  const list = D.ref.uic.map(x => ({ Kode: x.Kode, Label: x.Label, Aktif: x.Kode.toUpperCase() === kode ? true : x.Aktif }));
  if (!list.some(x => x.Kode.toUpperCase() === kode)) list.push({ Kode: kode, Label: kode, Aktif: true });
  try { const r = await call('pengaturan.ref', { jenis: 'uic', list }); terimaRef(r.ref, D.cfg, D.users, D.targets, D.antrianBaru); toast('Nilai UIC ' + kode + ' ditambahkan.'); } catch (e) { modalGagal(e); return; }
  if (S.wz) { const d = S.wz.pilihan[f] && S.wz.pilihan[f].daftar, m = S.wz.nilai[f] = S.wz.nilai[f] || {}; if (d && d.length && !m[kode]) m[kode] = d.find(v => v.toUpperCase() === kode) || SKD.TIDAK_ADA; renderWz(); }
}
function wzNilai() {
  const W = S.wz, out = [];
  Object.keys(W.terjemah).forEach(f => { if (!W.terjemah[f]) return; Object.keys(W.nilai[f] || {}).forEach(v => { if (W.nilai[f][v]) out.push({ Field: f, NilaiSKM: v, NilaiSheet: W.nilai[f][v] }); }); });
  return out;
}

/* ---------------- F4a.1 · Antrian: kontrak baru dari sheet unit (baris milik FF) ---------------- */
/* v5.17.0 · cari & saring. antrF = pilihan saringan; antrH = hasil terakhir; antrInfo = nomor & UIC per ID (juga yang tidak digambar);
   antrCek = keterangan nomor yang tidak ada di Antrean; antrBuka = filter yang terbuka; antrHp = panel filter di HP. */
const antrKosong = () => ({ q: '', uic: [], fv: [], sh: [], th: [], ket: [] });
Object.assign(S, { antr: null, antrSel: new Set(), antrN: 200, antrF: antrKosong(), antrH: null, antrInfo: {}, antrCek: {}, antrBuka: '', antrHp: false, antrCari: false });
let antrSeq = 0, antrJeda = 0;
const antrId = n => 'A-' + String(n).padStart(4, '0');
function pasangAntr(A) {
  S.antr = A; S.antrH = null; S.antrCek = {}; S.antrCari = false; antrSeq++; clearTimeout(antrJeda); D.antrianBaru = jmlAntr(A);
  A.baru.forEach(a => { S.antrInfo[a.AntrianID] = { no: a.NoKontrak, u: a.U === undefined ? '' : String(dtAntr(a)._uic).trim(), k: a.U }; });
  (A.ids || []).forEach(g => { let n = 0; g.x = g.d ? g.d.split(',').map(d => antrId(n += +d)) : []; g.x.forEach(id => { S.antrInfo[id] = { ...S.antrInfo[id], u: g.u, k: g.k }; }); });
  if (!A.besar) { const ada = new Set(A.baru.map(a => a.AntrianID)); [...S.antrSel].forEach(id => { if (!ada.has(id)) S.antrSel.delete(id); }); }
}
const dtAntr = a => a.data || {};
/** Hasil saringan: dihitung di browser, atau (lebih dari 2.000 nomor) sudah disaring server dengan aturan yang sama. */
function hasilAntr() {
  if (S.antrH) return S.antrH;
  const A = S.antr, H = A.besar ? { rows: A.baru, n: A.n, opsi: A.opsi, lepas: A.lepas, tidak: A.tidak, judulFv: A.judulFv } : SKD.saringAntrian(A.baru, S.antrF);
  H.ids = A.besar ? A.ids.flatMap(g => g.x) : H.rows.map(a => a.AntrianID); H.set = new Set(H.ids);
  return S.antrH = H;
}
const NAMA_SARING = { uic: 'UIC di sheet', fv: '', sh: 'Sheet', th: 'Tahun', ket: 'Keterangan update' };
const namaSaring = k => k === 'fv' ? hasilAntr().judulFv || 'Kolom penanda FF' : NAMA_SARING[k];
const aktifSaring = () => SKD.SARING.filter(k => S.antrF[k].length);
const nilaiBukanFF = () => hasilAntr().opsi.uic.filter(o => SKD.bukanFF(o.l) && o.v).map(o => o.v);
function ringkasSaring(k) {
  const v = S.antrF[k], b = k === 'uic' ? nilaiBukanFF() : [];
  if (b.length > 1 && b.length === v.length && b.every(x => v.includes(x))) return 'semua yang bukan FF';
  return v.length > 2 ? v.length + ' pilihan' : v.map(x => (hasilAntr().opsi[k].find(o => o.v === x) || { l: x }).l).join(', ');
}
/** v5.16.1: jumlah sebenarnya; yang dikirim server paling banyak 2.000 nomor, yang digambar 200 per kali. */
const jmlAntr = A => (A.nBaru ?? A.baru.length) + (A.nMirip ?? (A.mirip || []).length);
/** v4.7.0: nomor yang diabaikan / bukan FF → dikembalikan ke Antrian (mis. UIC di sheet kembali ke FF). */
function bukaAntrianModal(a, selesai) {
  if (!can('kontrak.daftar')) { toast('Hanya MASTER/admin yang bisa mengembalikan nomor ke Antrean.', true); return; }
  modal('Kembalikan ' + esc(a.NoKontrak) + ' ke Antrean?', `<div class="muted" style="font-size:13px">Status sekarang <b>${esc(a.Status === 'BUKAN_FF' ? 'BUKAN FF' : 'DIABAIKAN')}</b>${a.Catatan ? ': ' + esc(a.Catatan) : ''}. Dari ${esc(a.NamaTarget || '')} · tab ${esc(a.Tab || '')} baris ${esc(a.Baris || '')}.</div>
    <div class="muted" style="font-size:12.5px">Nomor kembali ke daftar Antrean (status BARU) supaya bisa didaftarkan atau disamakan. Bila barisnya di sheet masih milik unit lain, Cek berikutnya menutupnya lagi otomatis (BUKAN FF).</div>
    <label class="of"><span>Keterangan (boleh kosong)</span><input class="inp" id="abKet" maxlength="200" placeholder="mis. UIC di sheet kembali ke FF"></label>`,
    [{ l: 'Batal' }, { l: 'Kembalikan ke Antrean', pri: true, fn: async d => {
      try { const r = await call('antrian.buka', { id: a.AntrianID, catatan: d.querySelector('#abKet').value.trim(), saring: S.antrF }); pasangAntr(r.antrian); perbaruiBadge();
        toast(a.NoKontrak + ' kembali ke Antrean.'); if (selesai) selesai(); else if (S.page === 'antrian') renderAntrian(); } catch (e) { modalGagal(e); return false; } } }]);
}
async function muatAntrian() { const s = ++antrSeq, A = await call('antrian.list', { saring: S.antrF }); if (s === antrSeq) pasangAntr(A); perbaruiBadge(); }
/** v4.6.1: angka polos → Rp bertitik ribuan; teks lain dibiarkan. */
const nilaiTampil = v => { const r = String(v || '').trim() ? KD.bacaRupiah(v) : null; return r && !r.e && r.v !== '' && r.v !== null && r.v !== undefined ? rp(r.v) : (v || ''); };
/** v4.6.1: isi kolom UIC & kolom penanda FF di baris sheet; diberi tanda bila bukan FF (mis. terlewat dipindah pemilik sheet). */
function uicSheetHtml(d) {
  const baris = [], bukanFF = v => String(v || '').trim() && !/FF/i.test(String(v));
  if (d._uj !== undefined) baris.push(`<div><span class="muted">${esc(d._uj)}:</span> <b>${esc(d._uic) || '<span class="muted">Kosong</span>'}</b>${bukanFF(d._uic) ? ' <span class="pill p-warn" style="font-size:12.5px">bukan FF?</span>' : ''}</div>`);
  if (d._fj) baris.push(`<div><span class="muted">${esc(d._fj)}:</span> ${esc(d._fv) || '<span class="muted">Kosong</span>'}</div>`);
  return baris.join('') || '<span class="muted">— (Cek ulang untuk mengisi)</span>';
}
/** F4b.2: nomor mirip nomor kontrak yang sudah ada → Samakan (nomor lama) atau Beda. */
function miripHtml(A) {
  const M = A.mirip || [], bisa = can('kontrak.daftar');
  if (!M.length) return '';
  return `<div class="card" style="display:flex;flex-direction:column;gap:12px;border-color:var(--warn)"><h2>Nomor mirip · perlu dikonfirmasi <small>${angka(A.nMirip ?? M.length)} nomor</small></h2>
   <div class="muted" style="font-size:12.5px">Sama dengan nomor kontrak yang sudah ada bila titik, garis miring, strip, dan spasi diabaikan. Tidak disamakan otomatis. <b>Samakan</b> = dicatat sebagai nomor lama kontrak itu (dikenali di semua sheet). <b>Beda</b> = kontrak lain, masuk Menunggu diproses.</div>
   <div class="tbl-wrap"><table class="t"><thead><tr><th style="min-width:220px">Nomor di sheet</th><th style="min-width:220px">Mirip dengan</th><th></th></tr></thead><tbody>
   ${M.map(a => `<tr><td><span class="no" style="overflow-wrap:anywhere">${esc(a.NoKontrak)}${copyNo(a.NoKontrak)}</span><span class="sub" style="font-size:12px">${esc(a.NamaTarget)} · tab ${esc(a.Tab)} · baris ${esc(a.Baris)}</span></td>
     <td><span class="no" style="overflow-wrap:anywhere">${esc((a.Mirip || {}).no || a.Catatan)}${copyNo((a.Mirip || {}).no)}</span><span class="sub" style="font-size:12px"><a href="#" data-ank="${esc(a.KontrakID)}">${esc(a.KontrakID)}</a> · ${esc((a.Mirip || {}).cust || '')}</span></td>
     <td style="white-space:nowrap">${bisa ? `<button class="btn sm pri" data-ansama="${esc(a.AntrianID)}">Samakan</button> <button class="btn sm" data-anbeda="${esc(a.AntrianID)}">Beda</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>`;
}
/** Bagian teks yang cocok dengan pencarian diberi latar. */
function sorotAntr(t) {
  const q = SKD.daftarCari(S.antrF.q), v = String(t ?? ''), p = q.length === 1 && q[0].length > 1 ? v.toLowerCase().indexOf(q[0].toLowerCase()) : -1;
  return p < 0 ? esc(v) : esc(v.slice(0, p)) + '<mark class="cr">' + esc(v.slice(p, p + q[0].length)) + '</mark>' + esc(v.slice(p + q[0].length));
}
function kepalaAntr() {
  const A = S.antr, H = hasilAntr(), total = A.nBaru ?? A.baru.length, sar = aktifSaring().length || SKD.daftarCari(S.antrF.q).length, semua = H.n && H.ids.every(id => S.antrSel.has(id));
  return `Menunggu diproses <small>${sar ? angka(H.n) + ' dari ' : ''}${angka(total)} nomor</small>${S.antrCari ? '<small class="cari"><span class="bspin" aria-hidden="true"></span>Mencari…</small>' : ''}<span class="sp"></span>${can('kontrak.daftar') && H.n ? `<button class="btn sm" id="anAll" ${S.antrCari ? 'disabled' : ''}>${semua ? 'Batal pilih' : sar ? 'Pilih ' + angka(H.n) + ' hasil saringan' : 'Pilih semua'}</button>` : ''}`;
}
function filterAntr() {
  const H = hasilAntr(), F = S.antrF, ak = aktifSaring(), ada = k => F[k].length || H.opsi[k].some(o => o.v);
  const pilihan = k => `<div class="anop" role="group" aria-label="${esc(namaSaring(k))}">${H.opsi[k].slice(0, 300).map(o => `<label><input type="checkbox" class="chk" data-anf="${k}" value="${esc(o.v)}" ${F[k].includes(o.v) ? 'checked' : ''}><span>${esc(o.l)}</span><b class="tnum">${angka(o.n)}</b></label>`).join('')}${H.opsi[k].length > 300 ? '<div class="muted">Pilihannya terlalu banyak; pakai kotak cari untuk sisanya.</div>' : ''}</div>`;
  const kotak = (id, ks, judul, isi, kls) => { const a = ks.filter(k => F[k].length); return `<div class="anfd ${kls || ''}"><button type="button" class="anfb ${a.length ? 'on' : ''}" data-anb="${id}" aria-expanded="${S.antrBuka === id}"><span>${esc(judul)}${a.length ? id === 'lain' ? ' (' + a.length + ')' : ': ' + esc(ringkasSaring(id)) : ''}</span>${ic('down', 's')}</button>${S.antrBuka === id ? `<div class="anp">${isi}</div>` : ''}</div>`; };
  const bf = nilaiBukanFF();
  return `<button type="button" class="btn anhp" id="anHp" aria-expanded="${S.antrHp}">${ic('filter', 's')}<span>Filter</span>${ak.length ? `<span class="bdg">${ak.length}</span>` : ''}</button>
   <div class="anfw ${S.antrHp ? 'buka' : ''}"><div class="anfh"><span class="grab"></span><div class="row"><b>Filter</b><span class="sp"></span><button type="button" class="btn sm ghost" data-anx="filter" ${ak.length ? '' : 'disabled'}>Reset</button></div></div>
    ${ada('uic') ? kotak('uic', ['uic'], F.uic.length ? 'UIC' : namaSaring('uic'), (bf.length ? `<label class="cepat"><input type="checkbox" class="chk" id="anBukan" ${bf.length === F.uic.length && bf.every(v => F.uic.includes(v)) ? 'checked' : ''}><span>Semua yang bukan FF</span></label>` : '') + pilihan('uic')) : ''}
    ${ada('fv') ? kotak('fv', ['fv'], namaSaring('fv'), pilihan('fv')) : ''}
    ${kotak('lain', ['sh', 'th', 'ket'], 'Filter lain', ['sh', 'th', 'ket'].map(k => `<div class="anj">${esc(namaSaring(k))}</div>${pilihan(k)}`).join(''), 'kanan')}
    <button type="button" class="btn pri ansel" id="anHpOk">Lihat ${angka(H.n)} nomor</button></div>`;
}
const POTONG_NO = 12;
/** Nomor yang dicari tapi tidak ada di Antrian: disebut keadaannya (sudah terdaftar, diabaikan, belum ada). */
function tidakAdaHtml(tidak, tanpaJudul) {
  const per = { TERDAFTAR: [], DIABAIKAN: [], BUKAN_FF: [], MIRIP: [], KOSONG: [], PENDEK: [], GAGAL: [], TUNGGU: [] };
  tidak.forEach(no => { const c = S.antrCek[no]; if (!c) per.TUNGGU.push({ no }); else if (c.st) per[c.st].push({ no }); else if (!c.x.length) per.KOSONG.push({ no }); else c.x.slice(0, 1).forEach(x => (per[x.st] || per.KOSONG).push(x)); });
  const daftar = (xs, f) => xs.slice(0, POTONG_NO).map(f || (x => esc(x.no))).join(', ') + (xs.length > POTONG_NO ? ', dan ' + angka(xs.length - POTONG_NO) + ' lagi' : '');
  const L = [['TERDAFTAR', 'sudah terdaftar di SKM', x => `${esc(x.no)} (<a href="#" data-ancari="${esc(x.no)}" data-ank="${esc(x.kid)}">${esc(x.kid)}</a>)`], ['MIRIP', 'menunggu dikonfirmasi di “Nomor mirip”'], ['DIABAIKAN', 'pernah diabaikan'], ['BUKAN_FF', 'ditutup karena barisnya bukan FF'], ['KOSONG', 'tidak ada di Antrean maupun SKM'], ['PENDEK', 'terlalu pendek untuk diperiksa di SKM'], ['GAGAL', 'belum bisa diperiksa di SKM karena sambungan bermasalah'], ['TUNGGU', 'sedang diperiksa di SKM…']];
  return `<div class="note warn">${ic('info', 's')}<span class="tx">${tanpaJudul ? '' : `<b>${angka(tidak.length)} nomor yang dicari tidak ada di Antrean.</b>`}${L.filter(l => per[l[0]].length).map(l => `<div>${angka(per[l[0]].length)} ${l[1]}: ${daftar(per[l[0]], l[2])}</div>`).join('')}</span></div>`;
}
function kosongAntr(H) {
  const q = SKD.daftarCari(S.antrF.q), ak = aktifSaring(), c = q.length === 1 && H.tidak.length ? S.antrCek[q[0]] : null, x = c ? c.x : [];
  if (q.length && H.tidak.length === q.length) {
    const st = { TERDAFTAR: y => `<b class="no">${esc(y.no)}</b> sudah terdaftar sebagai ${esc(y.kid)}${kontrak(y.kid) ? ', ' + (kontrak(y.kid).k.StatusKontrak === 'CLOSE' ? 'sudah Closed' : 'tahap ' + labelTahap(kontrak(y.kid).k.TahapKontrak)) : y.arsip ? ', tersimpan di arsip' : ''}.`, MIRIP: y => `<b class="no">${esc(y.no)}</b> menunggu dikonfirmasi di kartu “Nomor mirip” di atas.`, DIABAIKAN: y => `<b class="no">${esc(y.no)}</b> pernah diabaikan${y.cat ? ': ' + esc(y.cat) : ''}.`, BUKAN_FF: y => `<b class="no">${esc(y.no)}</b> ditutup: barisnya di sheet bukan FF.` };
    return `<div class="kksg"><i class="gbd">${ic('search')}</i><b>${q.length === 1 ? esc(q[0]) + ' tidak ada di Antrean' : 'Tidak satu pun dari ' + angka(q.length) + ' nomor itu ada di Antrean'}</b>${x.length ? x.map(y => `<span>${st[y.st] ? st[y.st](y) : ''}</span>`).join('') : q.length > 1 ? tidakAdaHtml(H.tidak, true) : `<span>${!c ? 'Sedang diperiksa apakah sudah terdaftar di SKM…' : c.st === 'GAGAL' ? 'Belum bisa diperiksa apakah sudah terdaftar di SKM karena sambungan bermasalah. Ubah pencarian untuk mencoba lagi.' : (c.st ? '' : 'Nomor ini juga tidak ada di SKM. ') + 'Mungkin salah ketik, atau belum terbaca. Jalankan Cek di menu Sheet unit bila barisnya baru ditambahkan.'}</span>`}
     <div class="row">${x.filter(y => y.st === 'TERDAFTAR').slice(0, 3).map(y => `<button type="button" class="btn sm ton" data-ancari="${esc(y.no)}" data-ank="${esc(y.kid)}">Buka ${esc(x.length > 1 ? y.kid : 'kontraknya')}</button>`).join('')}<button type="button" class="btn sm ${x.length ? '' : 'ton'}" data-anx="q">Hapus pencarian</button></div></div>`;
  }
  const lp = ['q'].concat(ak).filter(k => H.lepas[k]).sort((a, b) => H.lepas[b] - H.lepas[a]).slice(0, 3), nm = k => k === 'q' ? 'pencarian' : 'filter ' + namaSaring(k);
  return `<div class="kksg"><i class="gbd">${ic('filter')}</i><b>Tidak ada nomor dengan saringan ini</b><span>${lp.length ? 'Ada ' + lp.map(k => `${angka(H.lepas[k])} yang cocok bila ${esc(nm(k))} dilepas`).join(', ') + '.' : 'Coba longgarkan pilihannya.'}</span>
   <div class="row">${lp.map((k, i) => `<button type="button" class="btn sm ${i ? '' : 'ton'}" data-anx="${k}">Lepas ${esc(nm(k))}</button>`).join('')}<button type="button" class="btn sm ${lp.length ? '' : 'ton'}" data-anx="semua">Reset semua</button></div></div>`;
}
function isiAntr() {
  const A = S.antr, bisa = can('kontrak.daftar'), dt = dtAntr, H = hasilAntr(), ak = aktifSaring(), q = SKD.daftarCari(S.antrF.q), R = H.rows, total = A.nBaru ?? A.baru.length;
  if (!total) return '<div class="muted">Belum ada kontrak baru. Kontrak baru dari sheet unit akan muncul di sini.</div>';
  const luar = [...S.antrSel].filter(id => !H.set.has(id)).length;
  return `${ak.length || q.length ? `<div class="af">${q.length ? `<button type="button" class="afc" data-anx="q" title="Hapus pencarian">${q.length > 1 ? angka(q.length) + ' nomor dicari' : 'Cari: ' + esc(potongTengah(q[0], 40))} ${ic('x', 's')}</button>` : ''}${ak.map(k => `<button type="button" class="afc" data-anx="${k}" title="Hapus filter ini">${esc(namaSaring(k))}: ${esc(ringkasSaring(k))} ${ic('x', 's')}</button>`).join('')}<button type="button" class="btn sm ghost" data-anx="semua">Reset</button></div>` : ''}
   ${q.length > 1 && H.tidak.length && H.tidak.length <= q.length && (H.n || H.tidak.length < q.length) ? tidakAdaHtml(H.tidak) : ''}
   ${R.length ? `<div class="tbl-wrap"><table class="t"><thead><tr>${bisa ? `<th style="width:30px"><input type="checkbox" class="chk" id="anSemua" ${H.ids.every(id => S.antrSel.has(id)) ? 'checked' : ''} ${S.antrCari ? 'disabled' : ''} title="${ak.length || q.length ? 'Pilih ' + angka(H.n) + ' hasil saringan' : 'Pilih semua ' + angka(H.n) + ' nomor'}" aria-label="${ak.length || q.length ? 'Pilih semua hasil saringan' : 'Pilih semua nomor'}"></th>` : ''}<th style="min-width:200px">No. kontrak di sheet</th><th style="min-width:120px">Sumber</th><th style="min-width:130px">UIC di sheet</th><th style="min-width:170px">Data dari sheet</th><th style="min-width:130px">Keterangan update${R.some(a => !dt(a).KET_UPDATE) ? ' ' + tip('Keterangan update terakhir di sheet unit. Tanda — berarti selnya kosong, atau kolomnya belum dipilih di pengaturan target (menu Sheet unit).', 1) : ''}</th><th class="aklk"></th></tr></thead><tbody>
    ${R.slice(0, S.antrN).map(a => `<tr>${bisa ? `<td><input type="checkbox" class="chk" data-ansel="${esc(a.AntrianID)}" ${S.antrSel.has(a.AntrianID) ? 'checked' : ''} aria-label="Pilih ${esc(a.NoKontrak)}"></td>` : ''}
     <td><span class="no" style="overflow-wrap:anywhere">${sorotAntr(a.NoKontrak)}${copyNo(a.NoKontrak)}</span><span class="sub mono" style="font-size:12.5px">${esc(a.AntrianID)} · pertama ${esc(waktuPendek(a.PertamaDilihat))}</span></td>
     <td style="font-size:12.5px">${esc(a.NamaTarget)}<div class="muted">tab ${esc(a.Tab)} · baris ${esc(a.Baris)}</div></td>
     <td style="font-size:12.5px">${uicSheetHtml(dt(a))}</td>
     <td style="font-size:12.5px">${[['Customer', dt(a).PELANGGAN], ['End customer', dt(a).END_CUSTOMER], ['Judul', dt(a).JUDUL], ['Nilai', nilaiTampil(dt(a).NILAI) + (dt(a).__NILAI_BARIS ? ' (jumlah ' + dt(a).__NILAI_BARIS + ' baris)' : '')], ['Tahun', dt(a).TAHUN]].filter(x => x[1]).map((x, i) => `<div><span class="muted">${x[0]}:</span> ${x[0] === 'Nilai' ? esc(x[1]) : sorotAntr(x[1])}</div>`).join('') || '<span class="muted">—</span>'}</td>
     <td style="font-size:12.5px">${dt(a).KET_UPDATE ? sorotAntr(dt(a).KET_UPDATE) : '<span class="muted">—</span>'}</td>
     <td class="aklk" style="white-space:nowrap">${bisa ? `<span class="row" style="gap:6px;flex-wrap:nowrap;justify-content:flex-end"><button class="btn sm pri" data-andaf="${esc(a.AntrianID)}">Daftarkan</button><button class="iconbtn" data-anl="${esc(a.AntrianID)}" aria-haspopup="menu" aria-label="Aksi lain ${esc(a.NoKontrak)}">${ic('more', 's')}</button></span>` : ''}</td></tr>`).join('')}</tbody></table></div>
   ${H.n > S.antrN || H.n > R.length ? `<div class="row" style="gap:10px"><span class="muted" style="font-size:12.5px">Menampilkan ${angka(Math.min(S.antrN, R.length))} dari ${angka(H.n)} nomor.${S.antrN >= R.length ? ' Untuk melihat sisanya, persempit dengan pencarian atau filter.' : ''}</span>${R.length > S.antrN ? '<button class="btn sm" id="anLagi">Tampilkan 200 lagi</button>' : ''}</div>` : ''}` : kosongAntr(H)}
   ${bisa && S.antrSel.size ? `<div class="bulk"><b class="tnum">${angka(S.antrSel.size)} nomor dipilih</b>${luar ? `<span class="muted">${luar === S.antrSel.size ? 'semuanya' : angka(luar) + ' di antaranya'} di luar saringan ini</span>` : ''}<span class="sp"></span><button class="btn sm" id="anBatal">Batal pilih</button><button class="btn sm" id="anAbai">Abaikan…</button><button class="btn sm pri" id="anDaftar">Daftarkan ${angka(S.antrSel.size)} kontrak</button></div>` : ''}`;
}
function viewAntrian() {
  if (!S.antr) return '<div class="loading"><div class="spinner"></div>Memuat Antrean…</div>';
  const A = S.antr, q = S.antrF.q, total = A.nBaru ?? A.baru.length;
  return `${bannerMengerti('antrian')}
  ${miripHtml(A)}
  <div class="card ankt" style="display:flex;flex-direction:column;gap:12px"><h2 id="anKep">${kepalaAntr()}</h2>
   ${total ? `<div class="antl"><textarea class="inp ${SKD.daftarCari(q).length > 1 ? 'byk' : ''}" id="anQ" rows="1" spellcheck="false" autocomplete="off" aria-label="Cari di Antrean. Bisa menempel banyak nomor, satu per baris." placeholder="${matchMedia('(max-width:760px)').matches ? 'Cari / tempel nomor' : 'Cari, atau tempel banyak nomor'}">${esc(q)}</textarea><div class="anfil" id="anFil">${filterAntr()}</div></div>` : ''}
   <div id="anIsi">${isiAntr()}</div></div>
  ${A.selesai.length ? `<div class="card"><h2>Sudah diproses</h2><div class="tbl-wrap"><table class="t"><tbody>${A.selesai.map(a => `<tr><td class="no">${esc(a.NoKontrak)}${copyNo(a.NoKontrak)}</td><td><span class="pill ${({ DIDAFTARKAN: 'p-ok', DIALIASKAN: 'p-info', DIABAIKAN: 'p-warn', BUKAN_FF: 'p-vio' })[a.Status] || 'p-dim'}">${esc(({ DIDAFTARKAN: 'Didaftarkan', DIALIASKAN: 'Kontrak lama, ganti nomor', DIABAIKAN: 'Diabaikan', BUKAN_FF: 'Bukan FF' })[a.Status] || a.Status)}</span></td><td>${a.KontrakID ? `<a href="#" data-ank="${esc(a.KontrakID)}">${esc(a.KontrakID)}</a>` : esc(a.Catatan || '')}</td><td class="muted" style="font-size:12px">${esc(namaUser(a.DiprosesOleh))} · ${esc(waktuPendek(a.DiprosesPada))}</td>
   <td style="width:40px;text-align:right">${(a.Status === 'DIABAIKAN' || a.Status === 'BUKAN_FF') && can('kontrak.daftar') ? `<button class="iconbtn" data-anmenu="${esc(a.AntrianID)}" aria-label="Aksi ${esc(a.NoKontrak)}">${ic('more', 's')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>` : ''}`;
}
function renderAntrian() { const c = document.getElementById('content'); if (!c || S.page !== 'antrian') return; const sc = window.scrollY; c.innerHTML = viewAntrian(); bindAntrian(); window.scrollTo(0, sc); }
/** Yang digambar ulang hanya hasilnya; kotak cari tidak disentuh supaya ketikan (dan papan ketik HP) tidak terganggu. */
function segarAntr() {
  const k = document.getElementById('anKep'), f = document.getElementById('anFil'), h = document.getElementById('anIsi'); if (S.page !== 'antrian' || !k || !f || !h) { renderAntrian(); return; }
  const gulir = [...f.querySelectorAll('.anp,.anfw')].map(x => x.scrollTop), a = document.activeElement, fok = f.contains(a) ? a.dataset.anf ? `[data-anf="${a.dataset.anf}"][value="${CSS.escape(a.value)}"]` : a.dataset.anb ? `[data-anb="${a.dataset.anb}"]` : a.id ? '#' + a.id : '' : '', fokH = h.contains(a) ? a.id === 'anSemua' ? '#anSemua' : a.dataset.ansel ? `[data-ansel="${a.dataset.ansel}"]` : '' : '';
  k.innerHTML = kepalaAntr(); f.innerHTML = filterAntr(); h.innerHTML = isiAntr(); bindAntrian();
  [...f.querySelectorAll('.anp,.anfw')].forEach((x, i) => { x.scrollTop = gulir[i] || 0; }); if (fok) { const e = f.querySelector(fok); if (e) e.focus({ preventScroll: true }); }
  if (fokH) { const e = h.querySelector(fokH); if (e) e.focus({ preventScroll: true }); }
}
/** Saringan berubah: ≤ 2.000 nomor langsung dihitung di sini; lebih dari itu ditanyakan ke server setelah berhenti mengetik. */
function saringUlang(jeda) {
  S.antrN = 200; clearTimeout(antrJeda);
  if (!S.antr.besar) { S.antrH = null; if (jeda) antrJeda = setTimeout(segarAntr, 120); else segarAntr(); return; }
  S.antrCari = true; const s = ++antrSeq; segarAntr();
  antrJeda = setTimeout(async () => {
    try { const A = await call('antrian.list', { saring: S.antrF }); if (s !== antrSeq) return; pasangAntr(A); perbaruiBadge(); segarAntr(); }
    catch (e) { if (s === antrSeq) { S.antrCari = false; segarAntr(); modalGagal(e); } }
  }, jeda ? 450 : 0);
}
function hapusSaring(k) {
  if (k === 'semua') S.antrF = antrKosong(); else if (k === 'filter') S.antrF = { ...antrKosong(), q: S.antrF.q }; else S.antrF[k] = k === 'q' ? '' : [];
  const q = document.getElementById('anQ'); if (q && q.value !== S.antrF.q) { q.value = S.antrF.q; q.classList.remove('byk'); }
  saringUlang();
}
/** Nomor yang tidak ada di Antrian diperiksa ke server sekali: sudah jadi kontrak, diabaikan, atau memang belum ada. */
let antrPeriksa = 0;
function periksaTidakAda() {
  clearTimeout(antrPeriksa); if (!S.antr || S.antrCari) return;
  const perlu = hasilAntr().tidak.filter(no => !S.antrCek[no] && /\d/.test(no) && SKD.longgar(no).length >= 4).slice(0, 500), lain = hasilAntr().tidak.filter(no => !S.antrCek[no] && !(/\d/.test(no) && SKD.longgar(no).length >= 4));
  lain.forEach(no => { S.antrCek[no] = { x: [], st: 'PENDEK' }; });
  if (!perlu.length) { if (lain.length) segarAntr(); return; }
  antrPeriksa = setTimeout(async () => { const cek = S.antrCek; try { const r = await call('antrian.periksa', { no: perlu }); r.hasil.forEach(h => { cek[h.cari] = h; }); } catch (e) { perlu.forEach(no => { cek[no] = { x: [], st: 'GAGAL' }; }); } if (cek === S.antrCek) segarAntr(); }, 400);
}
const tutupFilterAntr = () => { if (!S.antrBuka && !S.antrHp) return false; S.antrBuka = ''; S.antrHp = false; if (S.page === 'antrian' && S.antr) segarAntr(); return true; };
document.addEventListener('click', e => { if ((S.antrBuka || S.antrHp) && !e.composedPath().some(x => x.id === 'anFil')) tutupFilterAntr(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') tutupFilterAntr(); });
/* v5.17.2 · progres pekerjaan yang dikirim bertahap (Daftarkan dari Antrian; v5.18.0: juga Upload Excel dan Import data lama).
   Angka = yang SUDAH dijawab server. Batang dan isi logo boleh mendahului sedikit di dalam kiriman yang sedang jalan (perkiraan waktu),
   tapi tidak pernah melewati ujung kiriman itu. Selama jalan, jendela tidak bisa ditutup dengan klik di luar atau Esc. */
const LOGO_ISI = 'M16 44 C16 24 46 24 50 42 C54 24 84 24 84 44 V76 Q84 86 74 86 H26 Q16 86 16 76 Z';
const sisaTeks = ms => ms < 6000 ? 'Sebentar lagi selesai' : ms < 57000 ? 'Kira-kira ' + Math.ceil(ms / 5000) * 5 + ' detik lagi' : 'Kira-kira ' + Math.ceil(ms / 60000) + ' menit lagi';
function panelMaju(d, judul, total, satuan) {
  const m = d.querySelector('.modal'), ombak = 'M-60 0' + ' q7.5 -5 15 0 t15 0'.repeat(8) + ' V100 H-60 Z';
  document.getElementById('root').inert = true;   // v5.18.0: tombol di belakang jendela tidak bisa dipencet lewat keyboard
  d.classList.add('jalan'); m.querySelector('h3').textContent = judul; [...m.children].forEach(x => { if (x.tagName !== 'H3' && !x.classList.contains('acts')) x.hidden = true; });
  m.querySelector('.acts').style.display = 'none';   // tidak muncul lagi saat jendela ini memudar
  const p = document.createElement('div'); p.className = 'mj';
  p.innerHTML = `<svg class="mjl" viewBox="8 18 84 76" aria-hidden="true"><defs><clipPath id="mjC"><path d="${LOGO_ISI}"/></clipPath><mask id="mjM"><rect width="100" height="100" fill="#fff"/><polygon points="100,50 80,61 100,72" fill="#000"/></mask></defs><g clip-path="url(#mjC)"><g class="mja"><path class="mjw" d="${ombak}"/></g></g><path class="mjg" d="${LOGO_ISI}" mask="url(#mjM)"/></svg>
   <div class="mjx"><div class="mjn"><b class="tnum" data-mj="n">0</b> dari ${angka(total)} ${satuan}</div><div class="mjb" role="progressbar" aria-label="${esc(judul)}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="0"><i></i></div><div class="mjt" data-mj="t" role="status">Kiriman pertama sedang diproses…</div><div class="muted mjk">Jangan tutup halaman ini.</div></div>`;
  m.querySelector('h3').after(p);
  const $n = p.querySelector('[data-mj=n]'), $t = p.querySelector('[data-mj=t]'), $b = p.querySelector('.mjb'), $i = $b.firstChild, $a = p.querySelector('.mja');
  let done = 0, tampil = 0, frac = 0, n = 0, est = 0, t0 = 0, akhir = 0;
  const teks = t => { if ($t.textContent !== t) $t.textContent = t; };
  const gambar = () => {
    const kini = Date.now(), k = n ? 0.92 * (1 - Math.exp(-1.8 * (kini - t0) / est)) : 0; frac = Math.max(frac, Math.min(1, (done + n * k) / total));
    $i.style.width = (frac * 100).toFixed(1) + '%'; $a.style.transform = `translateY(${(88 - 66 * frac).toFixed(1)}px)`;
    if (tampil !== done) { tampil = matchMedia('(prefers-reduced-motion:reduce)').matches ? done : Math.min(done, tampil + Math.max(1, Math.ceil((done - tampil) / 6))); $n.textContent = angka(tampil); }
    if (n && kini - t0 > Math.max(20000, est * 3)) teks('Server sedang sibuk. Masih menunggu jawabannya…'); else if (akhir) teks(sisaTeks(akhir - kini));
  };
  const jam = setInterval(() => { if (d.isConnected) gambar(); else clearInterval(jam); }, 80); gambar();
  return {
    /** v5.21.0 · Upload Excel / Import: backup dulu, sekali. Gagal → galat bertanda belumMulai, tidak ada kontrak yang dikirim. */
    async backup(langkah2) {
      const s = document.createElement('div'); s.className = 'mjs'; $n.parentNode.before(s);
      const tahap = (a, b) => { s.innerHTML = [['Membuat backup', a], [langkah2, b]].map(([l, k]) => `<div class="${k}"><i>${k === 'ok' ? '✓' : ''}</i><span>${l}</span></div>`).join(''); };
      p.classList.add('bk'); tahap('jalan', ''); $t.textContent = 'Membuat backup dulu. Belum ada data yang berubah.';
      try { await call('backup.sebelumUpload'); S.backup = null; } catch (e) { e.belumMulai = 1; throw e; }
      p.classList.remove('bk'); tahap('ok', 'jalan'); $t.textContent = 'Kiriman pertama sedang diproses…'; this.beres = () => tahap('ok', 'ok');
    },
    /** Satu kiriman berisi n mulai; est = perkiraan lamanya (ms); sisa = perkiraan sampai semuanya selesai (ms, 0 = belum tahu). */
    mulai(x, perkiraan, sisa) { n = x; est = Math.max(800, perkiraan); t0 = Date.now(); akhir = sisa ? t0 + sisa : 0; },
    dijawab(x) { done += x; n = 0; $b.setAttribute('aria-valuenow', done); gambar(); },
    async selesai() { clearInterval(jam); n = 0; tampil = done; frac = 1; $n.textContent = angka(done); $i.style.width = '100%'; $a.style.transform = 'translateY(22px)'; p.classList.add('ok'); $t.textContent = 'Selesai'; if (this.beres) this.beres(); await new Promise(r => setTimeout(r, 700)); },
    henti() { clearInterval(jam); d.classList.remove('jalan'); document.getElementById('root').inert = false; }
  };
}
/** v5.21.0: backup sebelum upload gagal → jelaskan data tidak berubah, bisa dicoba lagi di jendela yang sama. */
function backupUploadGagal(apa, e, ulang) {
  modal(`${apa} belum dimulai`, `<div class="note crit">${ic('warn', 's')}<span class="tx"><b>Backup gagal, jadi ${apa.toLowerCase()} belum dimulai.</b> Data Anda tidak berubah.</span></div><div class="muted" style="font-size:12.5px">Penyebab: ${esc(e.pesan || String(e))}</div>`,
    [{ l: 'Tutup' }, { l: 'Coba lagi', pri: true, fn: ulang }]);
}
window.addEventListener('beforeunload', e => { if (document.querySelector('.scrim.jalan')) { e.preventDefault(); e.returnValue = ''; } });
/** v5.18.0: kirim banyak item bertahap. Kiriman pertama kecil supaya angkanya cepat bergerak, berikutnya menyesuaikan kecepatan server.
    kirim(p, akhir) menyimpan satu kiriman; maju = panelMaju atau null. Berhenti di kegagalan pertama (galatnya diteruskan). */
async function kirimBertahap(items, maks, maju, kirim) {
  let n = 10, est = 4000, pernah = 0;
  for (let i = 0; i < items.length;) {
    const sisa = items.length - i, p = items.slice(i, i + (sisa <= n * 1.3 ? sisa : n)), t0 = Date.now(); i += p.length;
    if (maju) maju.mulai(p.length, est, pernah ? est * sisa / p.length : 0);
    await kirim(p, i >= items.length); if (maju) maju.dijawab(p.length);
    const ms = Date.now() - t0; n = kirimanBerikut(p.length, ms, maks); est = ms * (0.5 + 0.5 * n / p.length); pernah = 1;
  }
}
/** Besar kiriman berikutnya: mengejar ±8 detik per kiriman supaya angka sering bergerak, antara 25 dan maks. */
const kirimanBerikut = (n, ms, maks) => Math.min(maks, Math.max(25, Math.min(Math.round(n * 8000 / Math.max(1, ms)), Math.round(n * 2.5))));
function bindAntrian() {
  const $$a = s => document.querySelectorAll('#content ' + s), $a = s => document.querySelector('#content ' + s);
  $$a('[data-ansel]').forEach(c => c.onchange = () => { c.checked ? S.antrSel.add(c.dataset.ansel) : S.antrSel.delete(c.dataset.ansel); segarAntr(); });
  if ($a('#anLagi')) $a('#anLagi').onclick = () => { S.antrN += 200; segarAntr(); };
  // v5.17.1: kotak centang di kepala tabel = tombol "Pilih …": semua yang cocok dengan saringan, termasuk yang belum digambar
  const pilihSemua = () => { const ids = hasilAntr().ids, lepas = ids.every(id => S.antrSel.has(id)); ids.forEach(id => lepas ? S.antrSel.delete(id) : S.antrSel.add(id)); segarAntr(); };
  if ($a('#anAll')) $a('#anAll').onclick = pilihSemua;
  if ($a('#anSemua')) { const c = $a('#anSemua'); c.indeterminate = !c.checked && hasilAntr().ids.some(id => S.antrSel.has(id)); c.onchange = pilihSemua; }
  if ($a('#anBatal')) $a('#anBatal').onclick = () => { S.antrSel.clear(); segarAntr(); };
  if ($a('#anQ')) $a('#anQ').oninput = e => { S.antrF.q = e.target.value; Object.keys(S.antrCek).forEach(no => { if (S.antrCek[no].st === 'GAGAL') delete S.antrCek[no]; }); e.target.classList.toggle('byk', SKD.daftarCari(e.target.value).length > 1); saringUlang(true); };
  $$a('[data-anx]').forEach(b => b.onclick = e => { e.stopPropagation(); hapusSaring(b.dataset.anx); });
  $$a('[data-anb]').forEach(b => b.onclick = e => { e.stopPropagation(); S.antrBuka = S.antrBuka === b.dataset.anb ? '' : b.dataset.anb; segarAntr(); });
  if ($a('#anHp')) $a('#anHp').onclick = e => { e.stopPropagation(); document.getElementById('content').classList.remove('enter'); S.antrHp = !S.antrHp; S.antrBuka = S.antrHp ? hasilAntr().opsi.uic.some(o => o.v) ? 'uic' : 'lain' : ''; segarAntr(); };
  if ($a('#anHpOk')) $a('#anHpOk').onclick = e => { e.stopPropagation(); tutupFilterAntr(); };
  if ($a('#anBukan')) $a('#anBukan').onchange = e => { S.antrF.uic = e.target.checked ? nilaiBukanFF() : []; saringUlang(); };
  $$a('[data-anf]').forEach(c => c.onchange = () => { const F = S.antrF, k = c.dataset.anf; F[k] = F[k].filter(v => v !== c.value).concat(c.checked ? [c.value] : []); saringUlang(); });
  periksaTidakAda();
  $$a('[data-ank]').forEach(x => x.onclick = e => { e.preventDefault(); if (kontrak(x.dataset.ank)) openDrawer(x.dataset.ank); else if (x.dataset.ancari) { S.kf.q = x.dataset.ancari; S.kf.st = ''; go('kontrak'); } });   // v5.17.0: kontrak arsip lama → dicari di menu Kontrak
  $$a('[data-anmenu]').forEach(x => x.onclick = e => { e.stopPropagation(); const a = (S.antr.selesai || []).find(y => y.AntrianID === x.dataset.anmenu); if (a) menuAksi(x, [{ i: 'inbox', l: 'Kembalikan ke Antrean', fn: () => bukaAntrianModal(a) }]); });
  const pakaiAntr = r => { pasangAntr(r.antrian); renderAntrian(); perbaruiBadge(); };
  $$a('[data-ansama]').forEach(b => b.onclick = async () => { const a = S.antr.mirip.find(x => x.AntrianID === b.dataset.ansama); busy(b, true);
    try { const r = await call('antrian.alias', { id: a.AntrianID, kid: a.KontrakID, saring: S.antrF }); D.base[r.bundle.k.KontrakID] = r.bundle; hitungSemuaView(); pakaiAntr(r); toast(a.NoKontrak + ' disamakan dengan ' + a.KontrakID + ' (nomor lama).'); muatNotif(); } catch (e) { busy(b, false); modalGagal(e); } });
  $$a('[data-anbeda]').forEach(b => b.onclick = async () => { busy(b, true);
    try { const r = await call('antrian.beda', { id: b.dataset.anbeda, saring: S.antrF }); pakaiAntr(r); toast('Dicatat beda. Nomor masuk Menunggu diproses.'); } catch (e) { busy(b, false); modalGagal(e); } });
  // v5.14.0 (5C): tiap baris punya Daftarkan + ⋮ (kontrak lama ganti nomor, Abaikan); centang untuk banyak nomor sekaligus
  const satuan = id => S.antr.baru.find(x => x.AntrianID === id), nmr1 = ids => ids.length === 1 ? (S.antrInfo[ids[0]] || {}).no || '' : '';
  const selesaiPilih = ids => ids.forEach(id => S.antrSel.delete(id));
  // v5.17.0 (2A–2C): UIC di sheet yang bukan FF ditanya dulu. Bawaannya ikut sheet; dulu selalu SO-FF, lalu Update menimpa UIC di sheet.
  const daftarkan = ids => { const no = nmr1(ids), per = {};
    ids.forEach(id => { const x = S.antrInfo[id]; if (x && x.u) { const k = x.u.toUpperCase().replace(/\s+/g, ' '); (per[k] = per[k] || { v: x.u, n: 0, k: x.k, asing: 0 }).n++; if (!x.k) per[k].asing++; } });
    const B = Object.values(per).sort((a, b) => b.n - a.n), nB = B.reduce((a, x) => a + x.n, 0), asing = B.filter(x => x.asing), sisa = ids.length - nB, satu = ids.length === 1;
    const kenal = B.filter(x => !x.asing).map(x => x.k), ref = D.ref.uic.filter(u => u.Aktif).map(u => [u.Kode, u.Label]);
    modal(no ? 'Daftarkan kontrak ini?' : 'Daftarkan ' + angka(ids.length) + ' kontrak?', `${no ? `<div class="mono" style="overflow-wrap:anywhere;margin-bottom:8px"><b>${esc(no)}</b></div>` : ''}<div>Kontrak dibuat dari data sheet dengan <b>1 BAST di tahap ${esc(labelTahap(KD.tahapPertama(D.ref)))}</b>${nB ? '' : ', UIC <b>SO-FF</b>,'} dan Update detil dari keterangan update terakhir di sheet. PIC bisa menggeser tahap kapan saja.</div>
      ${nB ? `<div class="anuic" role="radiogroup" aria-label="UIC kontrak"><div>${satu ? `UIC-nya di sheet <b>${esc(B[0].v)}</b>, bukan FF.` : `${sisa ? `<b>${angka(nB)}</b> di antaranya` : 'Semuanya'} ber-UIC bukan FF di sheet: ${B.slice(0, 8).map(x => `${esc(x.v)} <b>${angka(x.n)}</b>`).join(', ')}${B.length > 8 ? ', dan lainnya' : ''}.${sisa ? ` ${angka(sisa)} lainnya jadi SO-FF.` : ''}`}</div>
       <label class="anrad"><input type="radio" name="anUic" value="SHEET" checked><span><b>Ikut UIC di sheet</b><small>${kenal.length ? `${esc(kenal[0])} tetap ${esc(kenal[0])}. UIC itu di sheet tidak berubah.` : 'Pilih padanannya di SKM di bawah ini.'}</small></span></label>
       ${asing.length ? `<div class="anpad" id="anPad">${asing.map((x, i) => `<label class="of"><span>“${esc(x.v)}”${satu ? '' : ' (' + angka(x.n) + ' nomor)'} tidak dikenal SKM. Disamakan dengan</span><select class="inp" data-anpad="${esc(x.v)}">${opsi(ref, '', 'Pilih UIC…')}</select></label>`).join('')}<small class="muted">UIC pilihan ini ditulis ke sheet pada penulisan berikutnya.</small></div>` : ''}
       <label class="anrad"><input type="radio" name="anUic" value="FF"><span><b>Jadikan SO-FF${satu ? '' : ' semua'}</b><small>Pada penulisan berikutnya, UIC di sheet diganti menjadi SO-FF${satu ? '' : ' untuk ' + angka(nB) + ' nomor itu'}.</small></span></label></div>` : ''}`,
      [{ l: 'Batal' }, { l: satu ? 'Daftarkan' : 'Daftarkan ' + angka(ids.length), pri: true, fn: d => {
        const p = d.querySelector('[name=anUic]:checked'), uic = p ? p.value : '', padan = {};
        if (uic === 'SHEET') { const kurang = [...d.querySelectorAll('[data-anpad]')].find(x => { padan[x.dataset.anpad] = x.value; return !x.value; }); if (kurang) { toast('Pilih UIC untuk “' + kurang.dataset.anpad + '” dulu.', true); kurang.focus(); return false; } }
        d.querySelectorAll('.anuic input,.anuic select').forEach(x => { x.disabled = true; });
        return (async () => { const r = { dibuat: [], gagal: [] }, maju = satu ? null : panelMaju(d, 'Mendaftarkan ' + angka(ids.length) + ' kontrak', ids.length, 'kontrak');
          try { let x;
            await kirimBertahap(ids, 100, maju, async (p, akhir) => { x = await call('antrian.daftar', { items: p.map(id => ({ id })), uic, padan, ringkas: !akhir, saring: S.antrF });
              r.dibuat.push(...x.dibuat); r.gagal.push(...x.gagal); (x.bundles || []).forEach(b => { D.base[b.k.KontrakID] = b; }); selesaiPilih(p); });
            hitungSemuaView(); pakaiAntr(x);
            if (maju) await maju.selesai();
            toast((no && r.dibuat.length === 1 ? no + ' didaftarkan' : angka(r.dibuat.length) + ' kontrak didaftarkan') + (r.gagal.length ? ', ' + angka(r.gagal.length) + ' gagal (' + r.gagal[0].pesan + ')' : '') + '.', !!r.gagal.length);
          } catch (e) { hitungSemuaView(); if (r.dibuat.length) e.pesan = `${angka(r.dibuat.length)} kontrak sudah terdaftar sebelum gagal. ` + (e.pesan || ''); modalGagal(e); muatAntrian().then(renderAntrian).catch(() => {}); } finally { if (maju) maju.henti(); } })(); } }]);
  };
  const abaikan = ids => { const no = nmr1(ids);
    modal(no ? 'Abaikan nomor ini?' : 'Abaikan ' + ids.length + ' nomor?', `${no ? `<div class="mono" style="overflow-wrap:anywhere;margin-bottom:8px"><b>${esc(no)}</b></div>` : ''}<label class="of"><span>Alasan</span><input class="inp" id="anAlasan" placeholder="mis. baris total, bukan kontrak"></label><div class="muted" style="font-size:12px">Nomor yang diabaikan tidak masuk Antrean lagi.</div>`,
      [{ l: 'Batal' }, { l: 'Abaikan', pri: true, fn: async d => { const alasan = d.querySelector('#anAlasan').value.trim(); if (!alasan) { toast('Isi alasannya.', true); return false; } try { const r = await call('antrian.abaikan', { ids, alasan, saring: S.antrF }); selesaiPilih(ids); pakaiAntr(r); } catch (e) { modalGagal(e); } } }]);
  };
  const gantiNomor = a => {
    const opsiK = kontrakAktif().slice(0, 3000).map(x => `<option value="${esc(x.k.KontrakID)}">${esc(x.k.NoKontrak)} · ${esc(custName(x.k))}</option>`).join('');
    let jenis = '';
    modal('Ini kontrak lama, ganti nomor', `<div class="muted">Nomor <span class="mono">${esc(a.NoKontrak)}</span> dari sheet milik kontrak di bawah.</div><label class="of"><span>Kontraknya di SKM (ketik nomor atau nama)</span><input class="inp" id="anK" list="anKl" placeholder="K-000123"><datalist id="anKl">${opsiK}</datalist></label>
      ${centangNomor('anJn', '', '')}<div class="muted" id="anKet" style="font-size:12.5px" aria-live="polite"></div>`,
      [{ l: 'Batal' }, { l: 'Simpan', pri: true, fn: async d => {
        const kid = d.querySelector('#anK').value.trim(), b = kontrak(kid); if (!b) { toast('Pilih kontrak dari daftar (ID K-…).', true); return false; }
        const kunci = jenis === 'GANTI' ? kunciGanti(b.k) : ''; if (kunci) { toast(kunci, true); return false; }
        if (jenis && D.antre.some(x => x.kid === kid)) { toast('Perubahan sebelumnya di kontrak itu masih disimpan. Coba lagi sebentar.', true); return false; }
        const lama = b.k.NoKontrak;
        try {
          const r = await call('antrian.alias', { id: a.AntrianID, kid, jenis, saring: S.antrF });
          if (r.bundles) terimaHasilGrup(r); else { D.base[r.bundle.k.KontrakID] = r.bundle; hitungSemuaView(); }
          delete S.posisi[kid]; selesaiPilih([a.AntrianID]); pakaiAntr(r);
          toast(jenis === 'GANTI' ? `${lama} cancel, diganti ${r.baru.k.NoKontrak}.` : jenis === 'ADENDUM' ? `Adendum dicatat. Nomor ${lama} sekarang ${r.bundle.k.NoKontrak}.` : 'Nomor disimpan sebagai nomor lain dari ' + kid + '.');
        } catch (e) { modalGagal(e); return false; } } }]);
    const d = document.querySelector('#overlay-root .scrim:last-child'), ket = () => { const b = kontrak(d.querySelector('#anK').value.trim()), no = `<span class="mono">${b ? esc(b.k.NoKontrak) : 'Kontrak awal'}</span>`;
      d.querySelector('#anKet').innerHTML = jenis === 'GANTI' ? `${no} jadi CANCEL dan diganti nomor dari Antrean.` : jenis === 'ADENDUM' ? `Nomor dari Antrean jadi nomor adendum ${no}.` : 'Tanpa centang: hanya beda penulisan, seperti sekarang.'; };
    ikatCentang(d, j => { jenis = j; ket(); }); d.querySelector('#anK').addEventListener('input', ket); ket();
  };
  if ($a('#anDaftar')) $a('#anDaftar').onclick = () => daftarkan([...S.antrSel]);
  if ($a('#anAbai')) $a('#anAbai').onclick = () => abaikan([...S.antrSel]);
  $$a('[data-andaf]').forEach(b => b.onclick = () => daftarkan([b.dataset.andaf]));
  $$a('[data-anl]').forEach(b => b.onclick = e => { e.stopPropagation(); const a = satuan(b.dataset.anl); if (a) menuAksi(b, [{ i: 'link', l: 'Ini kontrak lama, ganti nomor', fn: () => gantiNomor(a) }, { i: 'x', l: 'Abaikan', fn: () => abaikan([a.AntrianID]) }]); });
}
