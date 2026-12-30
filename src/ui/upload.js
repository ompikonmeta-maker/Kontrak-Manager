/* ================= F2 · Upload Excel dengan template SKM (§11.0) ================= */
S.up = { step: 1, file: '', rowsRaw: [], soRaw: [], rows: [], so: [], mode: 'lewati', f: 'all', alasan: '', bukaAda: false, tab: 'kontrak', hasil: null, ada: {} };
const BAGIAN = 150;   // terbanyak per kiriman (batas server 300)
const ST_UP = { baru: ['p-ok', 'Baru'], peringatan: ['p-warn', 'Baru · peringatan'], ada: ['p-dim', 'Sudah ada'], error: ['p-crit', 'Error'] };
/* v5.11.0 · hasil pemeriksaan per kelompok (dipakai juga oleh import.js & sync.js) */
const ALASAN = [[/Tidak tersimpan/i, 'Gagal tersimpan (koneksi)'], [/sama dengan baris|juga ada di baris|Dobel dengan baris/i, 'Dobel di file'], [/pilih BAKD/i, 'Pilih BAKD / Eksepsi'],
  [/sudah ada di SKM/i, 'Nomor sudah ada di SKM'], [/bukan angka|tidak terbaca|bilangan bulat/i, 'Angka / tanggal tidak terbaca'], [/wajib|kosong/i, 'Kolom wajib kosong'], [/masa depan|sebelum|maksimal/i, 'Isi tidak sesuai aturan']];
function alasanErr(m) { m = String(m || ''); const a = ALASAN.find(x => x[0].test(m)); return a ? a[1] : 'Lainnya'; }
/** Pesan dobel berulang → satu: "Dobel dengan baris 168 di file ini (7 nomor kontrak, 6 MI)". */
function ringkasPesan(errs) {
  const dob = {}, out = [];
  (errs || []).forEach(m => {
    let x = /^Nomor (.+) sama dengan baris (\d+) di file ini$/.exec(m), j = 'nomor';
    if (!x) { const y = /^No\. (SO|MI) (.+) juga ada di baris (\d+)$/.exec(m); if (y) { j = y[1]; x = [0, y[2], y[3]]; } }
    if (!x) { out.push(m); return; }
    const b = x[2]; if (!dob[b]) { dob[b] = { nomor: 0, SO: 0, MI: 0, n: 0, asli: m }; out.push({ b }); }
    dob[b][j]++; dob[b].n++;
  });
  return out.map(o => { if (typeof o === 'string') return o; const d = dob[o.b]; if (d.n === 1) return d.asli;
    return `Dobel dengan baris ${o.b} di file ini (${[d.nomor && d.nomor + ' nomor kontrak', d.SO && d.SO + ' SO', d.MI && d.MI + ' MI'].filter(Boolean).join(', ')})`; });
}
/** Kotak tab kelompok: list [[kunci, jumlah, label, kelas, keterangan]]. */
function tabKelompok(list, cur, attr) {
  return `<div class="utiles ukel">${list.map(([f, n, l, c, sub]) => `<button class="utile ${c} ${cur === f ? 'on' : ''}" ${typeof attr === 'function' ? attr(f) : `${attr}="${f}"`}><b class="tnum">${Number(n).toLocaleString('id-ID')}</b><span>${l}</span>${sub ? `<span>${sub}</span>` : ''}${cur === f ? '' : '<i class="ulihat">Lihat ›</i>'}</button>`).join('')}</div>`;
}
const WARNA_KEL = { error: 'var(--crit)', peringatan: 'var(--warn)', siap: 'var(--ok)', ada: 'var(--mute)', baru: 'var(--crit)', alarm: 'var(--warn)', tulis: 'var(--ok)', sama: 'var(--mute)' };
/** Baris judul kelompok di dalam tabel. lipat: null = tidak bisa dilipat; true/false = tertutup/terbuka (klik attr). */
function judulKelompok(cols, kel, label, n, lipat, attr, satuan) {
  const bisa = lipat !== null && lipat !== undefined;
  return `<tr class="ugh${bisa ? ' lipat' : ''}" ${bisa ? `${attr}="${kel}" tabindex="0" role="button" aria-expanded="${!lipat}"` : ''}><td colspan="${cols}"><span class="udot" style="background:${WARNA_KEL[kel]}"></span><b>${label}</b> <span class="muted">${Number(n).toLocaleString('id-ID')} ${satuan || 'baris'}</span>${bisa ? `<span class="utog">${lipat ? 'Tampilkan ▾' : 'Sembunyikan ▴'}</span>` : ''}</td></tr>`;
}
/** Tombol alasan error (klik = saring). */
function chipAlasan(cols, rows, cur, attr) {
  const c = {}; rows.forEach(o => { const a = alasanErr(o.err[0]); c[a] = (c[a] || 0) + 1; });
  if (rows.length < 2 && !cur) return '';
  return `<tr class="ugh2"><td colspan="${cols}"><div class="ualasan"><span class="muted">Alasan:</span>${Object.keys(c).map(a => `<button class="chipf ${cur === a ? 'on' : ''}" ${attr}="${esc(a)}">${esc(a)} <b>${c[a]}</b></button>`).join('')}${cur ? `<button class="chipf" ${attr}="">Semua alasan</button>` : ''}</div></td></tr>`;
}
/** Layar hasil: baris gagal per alasan. */
function gagalPerAlasan(gagal) {
  if (!gagal.length) return '';
  const g = {}; gagal.forEach(x => { const a = alasanErr((x.err || [])[0]); (g[a] = g[a] || []).push(x); });
  return `<div class="ugagal"><b>${gagal.length} baris tidak disimpan</b>${Object.keys(g).map(a => `<div class="ugrp"><div class="ugh"><span class="udot" style="background:var(--crit)"></span><b>${esc(a)}</b> <span class="muted">${g[a].length} baris</span></div><ul>${g[a].slice(0, 50).map(x => `<li><span class="muted">baris ${x.baris}</span> · ${x.no ? `<span class="mono">${esc(x.no)}</span> · ` : ''}${ringkasPesan(x.err).map(esc).join('; ')}</li>`).join('')}${g[a].length > 50 ? `<li class="muted">… ${g[a].length - 50} baris lagi (lihat laporan error)</li>` : ''}</ul></div>`).join('')}</div>`;
}
const LBL_KOL = { JudulKontrak: 'Judul', TahunProject: 'Tahun', NamaPelanggan: 'Customer', EndCustomer: 'End customer', Segment: 'Segment', NilaiKontrak: 'Nilai', JumlahLokasi: 'Jumlah lokasi', PIC: 'PIC' };

function resetUpload() { S.up = { step: 1, file: '', rowsRaw: [], soRaw: [], rows: [], so: [], mode: 'lewati', f: 'all', alasan: '', bukaAda: false, tab: 'kontrak', hasil: null, ada: {} }; }
function cariNomorUpload(nk) {
  const lokal = semuaKontrak().find(b => b.k.NoKontrakNorm === nk || (b.alias || []).some(a => a.AliasNorm === nk));
  if (lokal) return { KontrakID: lokal.k.KontrakID, NoKontrak: lokal.k.NoKontrak, lokasi: 'AKTIF', viaAlias: lokal.k.NoKontrakNorm !== nk };
  return S.up.ada[nk] || null;
}
function periksaUlang() {
  const U = S.up;
  U.rows = KD.periksaUpload(U.rowsRaw, { ref: D.ref, cfg: D.cfg, pic: picList(), bolehPic: can('pic.atur'), alias: S.me.alias || '', hariIni: D.hariIni || hariIniStr(), cariNomor: cariNomorUpload });
  U.so = KD.periksaSO(U.soRaw, U.rows, cariNomorUpload);
}
function ringkasUpload() {
  const U = S.up, r = U.rows, c = st => r.filter(o => o.st === st).length, ada = r.filter(o => o.st === 'ada');
  const bisaUbah = o => o.ada && o.ada.lokasi === 'AKTIF' && KD.perubahanUpload(o, (kontrak(o.ada.KontrakID) || {}).k).length > 0;
  const upd = U.mode === 'perbarui' ? ada.filter(bisaUbah).length : 0;
  return { total: r.length, baru: c('baru'), warn: c('peringatan'), ada: ada.length, upd, lewat: ada.length - upd, err: c('error'),
           soOk: U.so.filter(s => s.st === 'ok').length + r.filter(o => o.st !== 'error' && (o.st !== 'ada' || U.mode === 'perbarui')).reduce((a, o) => a + (o.orders || []).length, 0), soErr: U.so.filter(s => s.st === 'error').length };
}
function tabAwalUpload() { const R = ringkasUpload(); return R.err ? 'error' : R.warn ? 'peringatan' : R.baru + R.upd ? 'siap' : 'all'; }
async function bacaFileUpload(file) {
  const U = S.up;
  if (!/\.xlsx$/i.test(file.name)) { modal('Bukan file .xlsx', `<div class="note warn">${ic('warn', 's')}<span class="tx">Pilih file Excel berakhiran <b>.xlsx</b>. File .xls lama: buka di Excel lalu <i>Save As → Excel Workbook (.xlsx)</i>.</span></div>`, [{ l: 'Mengerti', pri: true }]); return; }
  const lp = layarProgres('Membaca ' + file.name, ['Membuka file Excel', 'Mengenali kolom', 'Mencocokkan nomor dengan semua kontrak (termasuk arsip)', 'Memeriksa setiap baris']);
  try {
    lp.langkah(0);
    const sheets = await XLSXR.baca(await file.arrayBuffer());
    lp.langkah(1);
    const shK = sheets.find(x => x.nama.toLowerCase() === 'kontrak') || sheets.find(x => KD.barisDariAoa(x.aoa, KD.KOL_UPLOAD));
    const rows = shK ? KD.barisDariAoa(shK.aoa, KD.KOL_UPLOAD) : null, abai = shK ? KD.kolomDiabaikan(shK.aoa[0]) : [];   // v5.9.0: kolom template lama diabaikan
    if (!rows) { lp.selesai(); modal('Bukan template SKM', `<div class="note warn">${ic('warn', 's')}<span class="tx">Tidak ada tab <b>Kontrak</b> dengan kolom <b>No. Kontrak</b> di file <span class="mono">${esc(file.name)}</span>. Unduh template dari halaman ini, isi, lalu upload lagi.</span></div><div class="muted" style="font-size:12px">Sheet FF format lama (kolom NO WO/SPK/KL, STATUS AWAL, …) dibaca lewat <b>Import data lama</b>.</div>`, [{ l: 'Tutup' }, { l: 'Buka Import data lama', pri: true, fn: () => go('import') }]); return; }
    if (!rows.length) { lp.selesai(); toast('Tab Kontrak masih kosong.', true); return; }
    if (rows.length > 1000) { lp.selesai(); toast(`File berisi ${rows.length} baris. Maksimal 1.000 per upload; pecah jadi beberapa file.`, true); return; }
    const soSheet = sheets.find(x => /^so[_ ]?mi$/i.test(x.nama)), so = soSheet ? (KD.barisDariAoa(soSheet.aoa, KD.KOL_SO) || []) : [];
    lp.langkah(2);
    const nomor = [...new Set(rows.map(r => KD.normKey(r.no)).concat(so.map(r => KD.normKey(r.no))).filter(Boolean))];
    const ada = {};
    for (let i = 0; i < nomor.length; i += 500) Object.assign(ada, (await call('upload.cekNomor', { nomor: nomor.slice(i, i + 500) })).ada);
    lp.langkah(3);
    Object.assign(U, { file: file.name, rowsRaw: rows, soRaw: so, ada, step: 3, f: 'all', alasan: '', bukaAda: false, tab: 'kontrak', abai });
    periksaUlang();
    U.f = tabAwalUpload();   // v5.11.0: buka di yang perlu diperiksa
    lp.selesai();
    renderUpload();
  } catch (e) { lp.selesai(); modalGagal({ kode: e.kode, pesan: e.pesan || e.message || String(e) }); }
}
function stepperUpload(cur) {
  return `<div class="ustep">${['Unduh template', 'Pilih file', 'Periksa', 'Selesai'].map((s, i) => `<div class="${i + 1 < cur ? 'done' : (i + 1 === cur || (cur === 1 && i === 1)) ? 'on' : ''}"><i>${i + 1 < cur ? '✓' : i + 1}</i><span>${s}</span></div>`).join('<b></b>')}</div>`;
}
/** v5.11.0: satu baris tabel pemeriksaan upload. */
function barisUp(x) {
  const { o, kAda, ch } = x, U = S.up;
  return `<tr class="u-${o.st}"><td class="tnum muted">${o.baris}</td><td><span class="pill ${ST_UP[o.st][0]}">${o.st === 'ada' && ch.length ? 'Diperbarui' : o.st === 'ada' ? 'Dilewati' : ST_UP[o.st][1]}</span></td>
        <td><span class="no">${esc(o.no) || '<span class="muted">(kosong)</span>'}</span><span class="sub">${esc(o.judul) || (kAda ? esc(kAda.k.JudulKontrak) : '')}</span><span class="sub">${o.ada ? esc(kAda ? custName(kAda.k) : (o.ada.NoKontrak || '')) : `${esc(o.end || o.pel || '—')} ${custPill({ NamaPelanggan: o.pel, EndCustomer: o.end })}`}</span>${(o.orders || []).length ? `<span class="sub mono" style="font-size:12.5px">${o.orders.map(x => esc(x.JenisOrder + ' ' + x.NoOrder)).join(', ')}</span>` : ''}${o.st !== 'ada' ? pilihJenisSel(o, 'data-ugrup') : ''}
         ${o.ada ? `<span class="ahit">${ic('link', 's')}<span>${o.ada.viaAlias ? `Nomor lama dari <b>${esc(o.ada.KontrakID)}</b>; nomor sekarang <span class="mono">${esc(o.ada.NoKontrak)}</span>` : `Sudah terdaftar sebagai <b>${esc(o.ada.KontrakID)}</b>`}${o.ada.lokasi && o.ada.lokasi !== 'AKTIF' ? ' · di arsip ' + esc(o.ada.lokasi.replace('ARSIP_', '')) : ''}</span></span>` : ''}</td>
        <td><ul class="umsg">${ringkasPesan(o.err).map(e => `<li class="e">${esc(e)}</li>`).join('')}${o.warn.map(e => `<li class="w">${esc(e)}</li>`).join('')}${o.info.map(e => `<li>${esc(e)}</li>`).join('')}
          ${ch.map(([c, a, b]) => `<li>${LBL_KOL[c] || c}: <s class="muted">${esc(a === '' ? '(kosong)' : c === 'NilaiKontrak' ? rp(a) : a)}</s> → <b>${esc(c === 'NilaiKontrak' ? rp(b) : b)}</b></li>`).join('')}
          ${o.st === 'ada' && U.mode === 'perbarui' && !ch.length && (!o.ada || o.ada.lokasi === 'AKTIF') ? '<li>Tidak ada perbedaan</li>' : ''}${!o.err.length && !o.warn.length && !o.info.length && o.st === 'baru' ? '<li class="ok">Lengkap</li>' : ''}</ul></td>
        <td class="num" data-l="Nilai">${o.nilai ? rp(o.nilai) : '<span class="muted">—</span>'}</td>
        <td data-l="BAST-1">${o.ada ? '<span class="muted">tidak diubah</span>' : o.st === 'error' ? '<span class="muted">—</span>' : `${tahapPill(o.tahap)}<div class="muted" style="font-size:12.5px;margin-top:3px">${esc(o.docFinal || '')}${o.tglBast ? ' · BAST ' + esc(tglId(o.tglBast)) : ''}${o.tglSertim ? ' · Sertim ' + esc(tglId(o.tglSertim)) + (o.penerima ? ' (' + esc(o.penerima) + ')' : '') : ''}${o.sertimTunda ? ' · <span style="color:var(--warn)">menunggu tanggal BAST</span>' : ''}</div>`}<div style="font-size:12px;margin-top:3px">PIC: ${o.pic ? esc(o.pic) : '<span class="muted">—</span>'}</div></td></tr>`;
}
function viewUpload() {
  if (!D.siap) return '<div class="loading"><div class="spinner"></div>Memuat data aktif…</div>';
  const U = S.up;
  if (U.step === 1) return `<div class="card" style="display:flex;flex-direction:column;gap:16px">${stepperUpload(1)}
   <div class="grid g2">
    <div class="ucard"><div class="uic">${ic('doc')}</div><div><h3>1. Unduh template</h3><div class="muted">Satu baris = satu kontrak, termasuk kolom <b>No. SO</b> dan <b>No. MI</b> (banyak nomor dipisah koma). Tahap BAST-1 dibaca dari tanggal: <b>Tanggal BAST</b> → BAST Done; ditambah <b>Tanggal Sertim BAST</b> &amp; <b>Penerima Sertim</b> → Sertim AR (Closed); kosong → tahap pertama. Kolom merah wajib.</div>
      <div class="row" style="margin-top:12px"><button class="btn pri" id="upTpl">${ic('dl', 's')}Unduh template</button></div></div></div>
    <label class="drop" id="upDrop" tabindex="0"><input type="file" id="upFile" accept=".xlsx" hidden>
      <div class="uic big">${ic('up2')}</div><h3>2. Upload file yang sudah diisi</h3><div class="muted">Tarik file .xlsx ke sini, atau <b style="color:var(--accent)">klik untuk memilih</b>.</div>
      <div class="dim" style="font-size:12px">Belum ada yang disimpan sampai Anda menekan <b>Simpan</b> di langkah berikutnya.</div></label>
   </div>
   <div class="ucard" style="align-items:center"><div class="uic">${ic('dl')}</div><div style="flex:1"><h3>Punya sheet FF format lama?</h3><div class="muted">Untuk memindahkan data lama sekali jalan (kolom STATUS AWAL, KENDALA UMUM, dst.) tidak perlu menyalin ke template. Pakai <b>Import data lama</b>.</div></div><button class="btn ton" data-go2="import">Import sheet FF lama ${ic('chevR', 's')}</button></div>
   <div class="note info">${ic('shield', 's')}<span class="tx">Aturan: nomor yang sudah ada di SKM (termasuk <b>nomor lama</b> dan kontrak di arsip) dilewati atau diperbarui sesuai pilihan Anda; baris error tidak disimpan; setiap kontrak dapat BAST-1 otomatis; semua tercatat di Log atas nama <b>${esc(S.me.nama)}</b>. Maksimal 1.000 kontrak per file.</span></div>
  </div>`;
  if (U.step === 3) {
    const R = ringkasUpload(), simpanN = R.baru + R.warn + R.upd;
    // v5.11.0: kelompok error → peringatan → siap → sudah ada; tab = kelompok
    const X = U.rows.map(o => { const kAda = o.ada && kontrak(o.ada.KontrakID), ch = U.mode === 'perbarui' && o.ada && o.ada.lokasi === 'AKTIF' ? KD.perubahanUpload(o, kAda ? kAda.k : null) : [];
      return { o, kAda, ch, g: o.st === 'error' ? 'error' : o.st === 'peringatan' ? 'peringatan' : o.st === 'baru' || ch.length ? 'siap' : 'ada' }; });
    const KEL = [['error', 'Error · tidak disimpan'], ['peringatan', 'Peringatan · tetap disimpan'], ['siap', 'Siap disimpan'], ['ada', 'Sudah ada · dilewati']];
    const tbody = KEL.filter(([k]) => U.f === 'all' || U.f === k).map(([k, l]) => {
      let rs = X.filter(x => x.g === k); if (!rs.length) return '';
      const lipat = k === 'ada' && U.f === 'all' ? !U.bukaAda : null;
      let h = judulKelompok(6, k, l, rs.length, lipat, 'data-ubuka');
      if (k === 'error') { h += chipAlasan(6, rs.map(x => x.o), U.alasan, 'data-ual'); if (U.alasan) rs = rs.filter(x => alasanErr(x.o.err[0]) === U.alasan); }
      return h + (lipat ? '' : rs.map(barisUp).join(''));
    }).join('');
    return `<div class="card" style="display:flex;flex-direction:column;gap:14px">${stepperUpload(3)}
     <div class="row"><span class="pill p-dim">${ic('doc', 's')} ${esc(U.file)}</span><span class="muted">${R.total} baris kontrak · ${U.rows.reduce((a, o) => a + (o.orders || []).length, 0) + U.so.length} SO/MI</span><span class="sp"></span><button class="btn sm" id="upGanti">Ganti file</button></div>
     ${U.abai && U.abai.length ? `<div class="note info">${ic('info', 's')}<span class="tx">File memakai template lama. Kolom ini <b>diabaikan</b> (tidak dipakai lagi): ${U.abai.map(esc).join(', ')}. Tahap BAST-1 dibaca dari Tanggal BAST / Tanggal Sertim BAST.</span></div>` : ''}
     ${tabKelompok([['error', R.err, 'Error · tidak disimpan', 'crit'], ['peringatan', R.warn, 'Peringatan · tetap disimpan', 'warn'], ['siap', R.baru + R.upd, 'Siap disimpan', 'ok', R.upd ? `${R.baru} baru · ${R.upd} diperbarui` : ''], ['ada', R.lewat, 'Sudah ada · dilewati', 'dim'], ['all', R.total, 'Semua baris', '']], U.f, 'data-uf')}
     <div class="row"><span style="font-weight:600">Bila nomor sudah ada di SKM:</span>
      <div class="seg" role="group">${[['lewati', 'Lewati'], ['perbarui', 'Perbarui kolom yang diisi']].map(([v, l]) => `<button data-umode="${v}" class="${U.mode === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      <span class="muted" style="font-size:12px">${U.mode === 'perbarui' ? 'Sel kosong di Excel tidak menghapus data. Tahap &amp; kendala kontrak lama tidak diubah. Kontrak di arsip tidak diubah.' : 'Data kontrak lama tidak disentuh.'}</span></div>
     ${U.soRaw.length ? `<div class="dtabs" style="margin:0"><button data-utab="kontrak" class="${U.tab === 'kontrak' ? 'on' : ''}">Tab Kontrak <span class="pill p-dim">${R.total}</span></button><button data-utab="so" class="${U.tab === 'so' ? 'on' : ''}">Tab SO_MI (template lama) <span class="pill ${R.soErr ? 'p-crit' : 'p-dim'}">${U.so.length}${R.soErr ? ' · ' + R.soErr + ' error' : ''}</span></button></div>` : ''}
     ${U.tab === 'kontrak' ? `<div class="tbl-wrap utw"><table class="t utbl"><thead><tr><th>Baris</th><th>Hasil</th><th style="min-width:var(--k1,260px)">Kontrak</th><th style="min-width:var(--k2,280px)">Catatan pemeriksaan</th><th class="num">Nilai</th><th>BAST-1 &amp; PIC</th></tr></thead><tbody>
      ${tbody || '<tr><td colspan="6" class="muted" style="text-align:center;padding:28px">Tidak ada baris di kategori ini.</td></tr>'}
      </tbody></table></div>`
     : `<div class="tbl-wrap utw"><table class="t utbl"><thead><tr><th>Baris</th><th>Hasil</th><th>No. kontrak</th><th>Jenis</th><th>No. order</th><th>Layanan</th><th class="num">Lokasi</th><th>Catatan pemeriksaan</th></tr></thead><tbody>
      ${U.so.map(s => `<tr class="u-${s.st}"><td class="tnum muted">${s.baris}</td><td><span class="pill ${s.st === 'ok' ? 'p-ok' : 'p-crit'}">${s.st === 'ok' ? 'OK' : 'Error'}</span></td><td class="mono" style="font-size:12px">${esc(s.no)}</td><td data-l="Jenis">${esc(s.j)}</td><td class="mono" style="font-size:12px" data-l="No. order">${esc(s.ono)}</td><td data-l="Layanan">${esc(s.lay)}</td><td class="num" data-l="Lokasi">${esc(s.lok)}</td><td><ul class="umsg">${s.err.map(e => `<li class="e">${esc(e)}</li>`).join('') || '<li class="ok">Ikut disimpan bersama kontraknya</li>'}</ul></td></tr>`).join('') || '<tr><td colspan="8" class="muted" style="text-align:center;padding:28px">Tab SO_MI kosong (boleh).</td></tr>'}
      </tbody></table></div>`}
     <div class="bulk"><b>${simpanN} kontrak akan ${R.upd ? 'dibuat/diperbarui' : 'dibuat'}</b><span class="muted" style="font-size:12.5px">${[R.baru && R.baru + ' lengkap', R.warn && R.warn + ' dengan peringatan', R.upd && R.upd + ' diperbarui'].filter(Boolean).join(' + ')}${simpanN ? ' · ' : ''}${R.err ? R.err + ' error dilewati · ' : ''}${R.lewat ? R.lewat + ' sudah ada dilewati · ' : ''}${R.soOk} SO/MI ikut</span><span class="sp"></span>
      ${R.err + R.soErr ? `<button class="btn sm" id="upLap">${ic('dl', 's')}Unduh laporan error</button>` : ''}<button class="btn sm pri" id="upSave" ${simpanN ? '' : 'disabled'}>Simpan ${simpanN} kontrak</button></div>
     ${R.err ? `<div class="note warn">${ic('warn', 's')}<span class="tx">Baris error tidak disimpan. Perbaiki di Excel lalu upload file yang sama lagi: baris yang sudah tersimpan akan terbaca <b>Sudah ada</b> sehingga tidak dobel.</span></div>` : ''}
    </div>`;
  }
  const H = U.hasil;
  return `<div class="card" style="display:flex;flex-direction:column;gap:16px">${stepperUpload(4)}
   <div class="udone"><div class="uic big ${H.henti ? 'henti' : 'ok'}">${ic(H.henti ? 'warn' : 'check')}</div><div><h3>${H.henti ? 'Upload berhenti di tengah' : 'Upload selesai'}</h3><div class="muted">${H.henti ? 'Upload file yang sama lagi untuk melanjutkan. ' : ''}${esc(U.file)} · disimpan atas nama ${esc(S.me.nama)} · tercatat di Log</div></div></div>
   <div class="utiles">${[['ok', H.dibuat.length, 'Kontrak dibuat'], ['dim', H.diperbarui.length, 'Diperbarui'], ['dim', H.dilewati, 'Sudah ada, dilewati'], ['crit', H.gagal.length, 'Error, tidak disimpan'], ['', H.so, 'SO/MI ditambahkan']].map(([c, n, l]) => `<div class="utile ${c}"><b class="tnum">${n}</b><span>${l}</span></div>`).join('')}</div>
   ${H.dibuat.length ? `<div><div class="eyebrow" style="margin-bottom:6px">Kontrak baru</div><div class="row">${H.dibuat.slice(0, 60).map(x => `<button class="chipf" data-openk="${esc(x.KontrakID)}"><b class="mono" style="font-size:12.5px">${esc(x.KontrakID)}</b> ${esc(x.no)}</button>`).join('')}${H.dibuat.length > 60 ? `<span class="muted">… dan ${H.dibuat.length - 60} lainnya</span>` : ''}</div></div>` : ''}
   ${gagalPerAlasan(H.gagal)}
   <div class="row"><button class="btn pri" id="upList">Lihat daftar kontrak</button><button class="btn" id="upLagi">Upload file lain</button>${H.gagal.length ? `<button class="btn ghost" id="upLap">${ic('dl', 's')}Unduh laporan error</button>` : ''}</div>
  </div>`;
}
function renderUpload() { const c = document.getElementById('content'); if (!c || S.page !== 'upload') return; c.innerHTML = viewUpload(); bindUpload(); }
function bindUpload() {
  const U = S.up, $u = s => document.querySelector('#content ' + s), $$u = s => document.querySelectorAll('#content ' + s);
  if (!D.siap) { muatData(false).then(renderUpload).catch(gagal); return; }
  const f = $u('#upFile'), drop = $u('#upDrop');
  if (f) f.onchange = () => { if (f.files[0]) bacaFileUpload(f.files[0]); };
  if (drop) {
    ['dragenter', 'dragover'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', ev => { const x = ev.dataTransfer.files[0]; if (x) bacaFileUpload(x); });
    drop.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.click(); } };
  }
  if ($u('#upTpl')) $u('#upTpl').onclick = async () => {
    const b = $u('#upTpl'); busy(b, true, 'Membuat template…');
    try { const r = await call('upload.template'); unduhBase64(r.nama, r.base64); toast('Template diunduh. Cek folder Downloads.'); }
    catch (e) { modalGagal(e); } finally { busy(b, false); }
  };
  $$u('[data-ugrup]').forEach(s => s.onchange = () => { const r = U.rowsRaw.find(x => String(x.baris) === s.dataset.ugrup); if (r) { r.grupJenis = s.value; periksaUlang(); renderUpload(); } });   // v5.10.0
  $$u('[data-uf]').forEach(b => b.onclick = () => { U.f = b.dataset.uf; U.tab = 'kontrak'; U.alasan = ''; renderUpload(); });
  $$u('[data-ual]').forEach(b => b.onclick = () => { U.alasan = b.dataset.ual; renderUpload(); });   // v5.11.0
  $$u('[data-ubuka]').forEach(b => { b.onclick = () => { U.bukaAda = !U.bukaAda; renderUpload(); }; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); } }; });
  $$u('[data-umode]').forEach(b => b.onclick = () => { U.mode = b.dataset.umode; renderUpload(); });
  $$u('[data-utab]').forEach(b => b.onclick = () => { U.tab = b.dataset.utab; renderUpload(); });
  $$u('[data-openk]').forEach(b => b.onclick = () => openDrawer(b.dataset.openk));
  if ($u('#upGanti')) $u('#upGanti').onclick = () => { resetUpload(); renderUpload(); };
  if ($u('#upLagi')) $u('#upLagi').onclick = () => { resetUpload(); renderUpload(); };
  if ($u('#upList')) $u('#upList').onclick = () => { S.kf.st = 'OPEN'; S.kf.q = ''; resetUpload(); go('kontrak'); };
  if ($u('#upLap')) $u('#upLap').onclick = unduhLaporanUpload;
  if ($u('#upSave')) $u('#upSave').onclick = () => {
    const R = ringkasUpload(), n = R.baru + R.warn + R.upd;
    modal('Simpan hasil upload?', `<div>${R.baru + R.warn} kontrak baru${R.upd ? `, ${R.upd} kontrak diperbarui` : ''}, ${R.soOk} SO/MI.${R.err ? ` <b>${R.err}</b> baris error tidak disimpan.` : ''}</div><div class="muted" style="font-size:12px">SKM membuat backup dulu, lalu menyimpan bertahap. Bila koneksi terputus di tengah, upload file yang sama lagi: yang sudah tersimpan terbaca "Sudah ada".</div>`,
      [{ l: 'Batal' }, { l: `Simpan ${n} kontrak`, pri: true, fn: d => simpanUpload(d) }]);
  };
}
async function simpanUpload(d) {
  // baris yang memang dilewati tidak ikut dikirim, supaya angka progres = baris yang benar-benar disimpan
  const U = S.up, lewat = o => U.mode !== 'perbarui' && o.st === 'ada', kirim = U.rows.filter(o => o.st !== 'error' && !lewat(o)).map(o => U.rowsRaw.find(r => r.baris === o.baris));
  const H = { dibuat: [], diperbarui: [], dilewati: U.rows.filter(lewat).length, gagal: U.rows.filter(o => o.st === 'error').map(o => ({ baris: o.baris, no: o.no, err: o.err })), so: 0 };
  const maju = panelMaju(d, 'Menyimpan hasil upload', kirim.length, 'baris'); let n = 0, ke = 0;
  const selesai = () => { hitungSemuaView(); H.gagal.sort((a, b) => a.baris - b.baris); U.hasil = H; U.step = 4; renderUpload(); };
  try {
    await maju.backup('Menyimpan kontrak');
    await kirimBertahap(kirim, BAGIAN, maju, async p => {
      const nos = new Set(p.map(r => KD.normKey(r.no))), so = U.soRaw.filter(s => nos.has(KD.normKey(s.no)));
      const r = await call('upload.simpan', { mode: U.mode, file: U.file, rows: p, so, bagian: ++ke });
      H.dibuat.push(...r.dibuat); H.diperbarui.push(...r.diperbarui); H.dilewati += r.dilewati; H.gagal.push(...r.gagal); H.so += r.so; n += p.length;
      (r.bundles || []).forEach(b => { D.base[b.k.KontrakID] = b; });
    });
    selesai(); await maju.selesai();
    toast(`${angka(H.dibuat.length)} kontrak dibuat${H.diperbarui.length ? ', ' + angka(H.diperbarui.length) + ' diperbarui' : ''}.`);
  } catch (e) {
    if (e.belumMulai) { if (e.kode !== 'SESI_HABIS') backupUploadGagal('Upload', e, simpanUpload); return; }
    H.henti = 1; kirim.slice(n).forEach(x => H.gagal.push({ baris: x.baris, no: x.no, err: ['Tidak tersimpan: ' + (e.pesan || e)] })); selesai();
    if (e.kode !== 'SESI_HABIS') modal('Upload terhenti', `<div class="note crit">${ic('warn', 's')}<span class="tx">${esc(e.pesan || String(e))}</span></div><div class="muted" style="font-size:12.5px">${angka(H.dibuat.length + H.diperbarui.length)} kontrak sudah tersimpan. Upload file yang sama lagi untuk melanjutkan; yang sudah tersimpan terbaca "Sudah ada".</div>`, [{ l: 'Mengerti', pri: true }]);
  } finally { maju.henti(); }
}
async function unduhLaporanUpload() {
  const U = S.up, gagal = U.hasil ? U.hasil.gagal : U.rows.filter(o => o.st === 'error').map(o => ({ baris: o.baris, no: o.no, err: o.err }));
  const tabs = [{ nama: 'Kontrak error', aoa: [['Baris', 'No. Kontrak', 'Masalah']].concat(gagal.map(g => [g.baris, g.no, g.err.join('; ')])) },
                { nama: 'SO_MI error', aoa: [['Baris', 'No. Kontrak', 'No. Order', 'Masalah']].concat(U.so.filter(s => s.st === 'error').map(s => [s.baris, s.no, s.ono, s.err.join('; ')])) }];
  const b = document.querySelector('#upLap'); busy(b, true, 'Membuat…');
  try { const r = await call('upload.laporan', { tabs }); unduhBase64(r.nama, r.base64); } catch (e) { modalGagal(e); } finally { busy(b, false); }
}
