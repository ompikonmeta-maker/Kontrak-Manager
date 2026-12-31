/* ================= F4b · lonceng notifikasi, tab Sheet unit, Perlu Perhatian dari sheet, sinkron otomatis ================= */
Object.assign(S, { notif: null, notifSeq: -1, notifBuka: false, notifF: 'semua', su: {}, sr: null, srT: 0 });
/** Tombol salin nomor kontrak (di mana pun nomor tampil). Klik tidak membuka baris/kontrak. */
const copyNo = no => no ? ` <button type="button" class="iconbtn" data-copyno="${esc(no)}" aria-label="Salin nomor ${esc(no)}" title="Salin nomor" style="width:22px;height:22px;display:inline-grid;vertical-align:middle">${ic('copy', 's')}</button>` : '';
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-copyno]'); if (!b) return; e.preventDefault(); e.stopPropagation(); copyText(b.dataset.copyno, 'Nomor disalin: ' + b.dataset.copyno); }, true);
const roleLabel = r => r === 'STAFF' ? 'MASTER' : r;
const NOTIF_IC = { DIUBAH_LUAR: ['warn', 'edit'], PINDAH_UIC: ['warn', 'arrow'], KEMBALI_FF: ['warn', 'sync'], DATA_BERUBAH: ['info', 'sync'], PERLU_PERHATIAN: ['warn', 'clock'], PERLU_LENGKAP: ['info', 'doc'],
  PIC_DITUGASKAN: ['acc', 'person'], ANTRIAN_BARU: ['info', 'inbox'], SINKRON_ERROR: ['crit', 'alert'], TAB_BERGANTI: ['warn', 'dash'], MODE_CEK: ['info', 'eye'], RINGKASAN: ['acc', 'chart'],
  BACKUP_GAGAL: ['crit', 'db'], LAPORAN_SIAP: ['acc', 'chart'] };   // v5.0.0: ikon garis (bukan karakter simbol)
const FIELD_SKM = { PELANGGAN: 'NamaPelanggan', END_CUSTOMER: 'EndCustomer', JUDUL: 'JudulKontrak', NILAI: 'NilaiKontrak', TAHUN: 'TahunProject', SEGMENT: 'Segment', NO_ORDER: 'OrderInternal' };
const LABEL_SHEET = { PELANGGAN: 'Customer', END_CUSTOMER: 'End customer', JUDUL: 'Judul', NILAI: 'Nilai kontrak', TAHUN: 'Tahun', SEGMENT: 'Segment', NO_ORDER: 'SO/MI', KET_UPDATE: 'Keterangan update terakhir', UIC: 'UIC', UPDATE_SI: 'UPDATE SI' };
const WAJIB_KE_SHEET = { Customer: 'PELANGGAN', EndCustomer: 'END_CUSTOMER', TahunProject: 'TAHUN', NilaiKontrak: 'NILAI', Segment: 'SEGMENT', OrderInternal: 'NO_ORDER', JudulKontrak: 'JUDUL' };
const labelSheet = f => LABEL_SHEET[f] || (String(f).indexOf('INFO:') === 0 ? 'Info · ' + f.slice(5) : labelField(f));

/* ---------------- lonceng ---------------- */
async function muatNotif() {
  if (!S.me || S.me.wajibGanti) return;
  try { const r = await call('notif.list'); pakaiNotif(r); } catch (e) { /* coba lagi pada tarikan berikutnya */ }
}
function pakaiNotif(r) { S.notif = r; S.notifSeq = r.seq; perbaruiBell(); if (S.notifBuka) renderNotif(); }
function perbaruiBell() {
  const b = document.getElementById('bellBtn'); if (!b) return;
  const n = S.notif ? S.notif.baru : 0, c = b.querySelector('.bcnt');
  c.hidden = !n; c.textContent = n > 99 ? '99+' : n; b.setAttribute('aria-label', 'Notifikasi' + (n ? ', ' + n + ' belum dibaca' : ''));
}
function bukaTutupNotif(e) { if (e) e.stopPropagation(); S.notifBuka = !S.notifBuka; renderNotif(); if (S.notifBuka) muatNotif(); }
function renderNotif() {
  let p = document.getElementById('notifPanel');
  if (!S.notifBuka) { if (p) { p.classList.remove('open'); setTimeout(() => { if (!S.notifBuka && p.isConnected) p.remove(); }, 300); } return; }
  if (!p) { p = document.createElement('div'); p.id = 'notifPanel'; p.className = 'notif'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Notifikasi'); p.style.position = 'fixed'; p.style.zIndex = 55; document.body.appendChild(p); p.onclick = e => e.stopPropagation(); requestAnimationFrame(() => p.classList.add('open')); }
  const L = S.notif ? S.notif.list : null, list = (L || []).filter(n => S.notifF === 'semua' || !n.Dibaca);
  p.innerHTML = `<div class="notif-h"><b>Notifikasi</b>${S.notif && S.notif.baru ? `<span class="pill p-crit" style="margin-left:8px">${S.notif.baru} baru</span>` : ''}<span class="sp"></span>
    <div class="seg" role="group" aria-label="Saring">${[['semua', 'Semua'], ['baru', 'Belum dibaca']].map(([v, l]) => `<button data-nf="${v}" class="${S.notifF === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
   <div style="max-height:min(560px,calc(100vh - 160px));overflow:auto">${L === null ? '<div class="loading" style="padding:24px"><div class="spinner"></div>Memuat…</div>'
     : list.length ? list.map(notifItem).join('') : `<div class="muted" style="padding:24px;text-align:center;font-size:13px">${S.notifF === 'baru' ? 'Semua sudah dibaca.' : 'Belum ada notifikasi.'}</div>`}</div>
   <div class="notif-h" style="border-top:1px solid var(--line);border-bottom:0;gap:8px"><button class="btn sm" id="nBacaSemua" ${S.notif && S.notif.baru ? '' : 'disabled'}>Tandai semua sudah dibaca</button><span class="sp"></span><span class="muted" style="font-size:12px">30 hari terakhir</span></div>`;
  p.querySelectorAll('[data-nf]').forEach(b => b.onclick = () => { S.notifF = b.dataset.nf; renderNotif(); });
  p.querySelector('#nBacaSemua').onclick = async () => { try { pakaiNotif(await call('notif.baca', { semua: true })); } catch (e) { gagal(e); } };
  p.querySelectorAll('[data-nid]').forEach(el => el.onclick = e => { if (e.target.closest('[data-nlink]')) { tandaiBaca(cariNotif(el.dataset.nid)); return; } if (e.target.closest('button')) return; bukaNotif(cariNotif(el.dataset.nid)); });
  p.querySelectorAll('[data-nact]').forEach(b => b.onclick = e => { e.stopPropagation(); jalanBusy(b, () => { const [id, a] = b.dataset.nact.split('|'); return aksiNotif(cariNotif(id), a); }); });
}
/** Tombol berputar selama aksi berjalan; klik berulang diabaikan (v4.6.1). */
function jalanBusy(b, fn) { if (b.classList.contains('busy')) return; const r = fn(); if (r && typeof r.then === 'function') { busy(b, true, 'Memproses…'); r.finally(() => { if (b.isConnected) busy(b, false); }); } }
const cariNotif = id => (S.notif && S.notif.list || []).find(n => n.NotifID === id);
function notifItem(n) {
  const m = NOTIF_IC[n.Jenis] || ['dim', 'bell'], d = n.Data || {};
  const tombol = aksiNotifHtml(n);
  return `<div class="notif-i ${n.Dibaca ? 'read' : 'new'}" data-nid="${esc(n.NotifID)}" tabindex="0" role="button" style="${n.Dibaca ? '' : 'background:var(--accent-bg)'}">
    <span class="nic ${m[0]}">${ic(m[1], 's')}</span><div style="min-width:0;flex:1"><b>${esc(n.Judul)}</b><div style="overflow-wrap:anywhere">${esc(n.Pesan)}</div>
    <div class="w">${esc(waktuPendek(n.Waktu))}${d.kids && d.kids.length > 1 ? ' · ' + d.kids.length + ' kontrak' : ''}</div>${tombol ? `<div class="row" style="margin-top:8px;gap:6px">${tombol}</div>` : ''}</div></div>`;
}
/** v5.11.1: notif dari sheet unit → tombol Buka sheet (file saja) di samping tombol lama. */
function aksiNotifHtml(n) {
  const t = n.Jenis !== 'MODE_CEK' && n.TargetID ? targetById(n.TargetID) : null;
  return aksiNotifHtml0(n) + (t && urlFileSheet(t) ? tombolSheet(t, 'data-nlink="1"') : '');
}
function aksiNotifHtml0(n) {
  const d = n.Data || {}, id = n.NotifID, boleh = can('kontrak.update'), b = (a, l, pri) => `<button class="btn sm ${pri ? 'pri' : ''}" data-nact="${id}|${a}">${l}</button>`;
  if (n.Jenis === 'DATA_BERUBAH' && boleh) return b('SALIN', 'Salin ke SKM', 1) + b('TIDAK', 'Tidak perlu');
  if (n.Jenis === 'KEMBALI_FF' && boleh) return b('BUKA', 'Buka kembali…', 1) + b('TETAP_CLOSE', 'Tetap Closed…');
  if (n.Jenis === 'PINDAH_UIC' && boleh) return b('IKUTI', 'Ikuti sheet' + (d.saran ? ' (UIC ' + esc(d.saran) + ')' : '') + '…', 1) + b('TETAP_FF', 'Tetap FF');
  if (n.Jenis === 'NOMOR_SHEET' && boleh) {   // v5.10.0: satu sel banyak nomor
    const ada = (d.nomor || []).filter(x => x.kid && kontrak(x.kid)), belum = d.belum || [];
    return (d.bebas && ada.length > 1 ? b('GRUP', 'Jadikan BAKD / Eksepsi…', 1) : '') + (belum.length === 1 && ada.length === 1 && !KD.t(kontrak(ada[0].kid).k.Grup) ? b('ADENDUM', 'Adendum dari ' + esc(kontrak(ada[0].kid).k.NoKontrak) + '…', 1) : '') + b('ABAIKAN', 'Abaikan');
  }
  if (n.Jenis === 'MODE_CEK' && can('target.kelola')) return b('MODE_UPDATE', 'Ganti ke Tulis ke sheet', 1);
  if (n.Jenis === 'LAPORAN_SIAP' && d.url) return `<a class="btn sm pri" href="${esc(d.url)}" target="_blank" rel="noopener" data-nlink="1">Buka file di Drive</a>`;
  return '';
}
async function tandaiBaca(n) { if (!n || n.Dibaca) return; n.Dibaca = 'x'; if (S.notif) S.notif.baru = Math.max(0, S.notif.baru - 1); perbaruiBell(); try { pakaiNotif(await call('notif.baca', { ids: [n.NotifID] })); } catch (e) { /* abaikan */ } }
/** Klik notif: buka kontrak (tab Sheet unit untuk notif dari sheet), halaman Google Sheet, Perlu Perhatian, atau Antrian. */
function bukaNotif(n) {
  if (!n) return;
  tandaiBaca(n); S.notifBuka = false; renderNotif();
  const d = n.Data || {}, sheet = ['DIUBAH_LUAR', 'PINDAH_UIC', 'KEMBALI_FF', 'DATA_BERUBAH'].indexOf(n.Jenis) >= 0;
  if (n.Jenis === 'ANTRIAN_BARU') { go('antrian'); return; }
  if (n.Jenis === 'RINGKASAN') { S.pMine = !!(S.me && S.me.alias); go('perhatian'); return; }
  if (n.Jenis === 'BACKUP_GAGAL') { go(can('user.kelola') ? 'sistem' : 'beranda'); return; }
  if (n.Jenis === 'LAPORAN_SIAP') { if (can('export')) bukaLaporanTahun(d.tahun); return; }
  if (['SINKRON_ERROR', 'TAB_BERGANTI', 'MODE_CEK'].indexOf(n.Jenis) >= 0) { if (n.TargetID) { S.gsBuka = n.TargetID; store.set('skm-gs-buka', n.TargetID); } go(can('sinkron.jalankan') ? 'gsheet' : 'beranda'); return; }
  const kid = n.KontrakID || (d.kids || [])[0];
  if (!kid) return;
  if (kontrak(kid)) { openDrawer(kid, d.kids && d.kids.length > 1 ? d.kids : null); if (sheet) { S.dtab = 'sheet'; renderDrawer(false, true); } }
  else bukaLama(kid);
}
async function putusNotif(n, pilih, catatan) {   // mengembalikan true bila berhasil
  try { pakaiNotif(await call('notif.putus', { id: n.NotifID, pilih, catatan: catatan || '' })); delete S.su[n.KontrakID]; S.sr = null; segarkanSheet(n.KontrakID); return true; }
  catch (e) { modalGagal(e); return false; }
}
/** Nilai dari sheet → kontrak di SKM (lewat operasi biasa: tampil langsung, tersimpan di latar, tercatat di Riwayat). */
function salinKeSkm(kid, f, v, detail) {   // detail = dari tab Sheet unit di detail kontrak (PIC bisa pindah)
  const am = d => detail ? dariDetail(d) : d;
  if (!kontrak(kid)) { toast('Kontrak tidak ada di data aktif.', true); return false; }
  if (f === 'NO_ORDER') return !!jalankanOp('order.daftar', kid, am({ teks: v }));
  let x = String(v).trim();
  if (f === 'NILAI') { const r = KD.bacaRupiah(x); if (r.v === null || r.v === undefined || r.v === '') { toast('Nilai "' + v + '" tidak bisa dibaca sebagai rupiah.', true); return false; } x = String(r.v); }
  if (f === 'TAHUN') { const m = x.match(/(19|20)\d\d/); if (!m) { toast('Tahun "' + v + '" tidak dikenali.', true); return false; } x = m[0]; }
  return !!jalankanOp('kontrak.ubah', kid, am({ f: { [FIELD_SKM[f]]: x } }));
}
function aksiNotif(n, a) {
  if (!n) return;
  const d = n.Data || {}, kid = n.KontrakID;
  if (a === 'SALIN') { if (salinKeSkm(kid, d.field, d.v)) { toast(labelSheet(d.field) + ' ' + kid + ' disalin dari sheet.'); return putusNotif(n, 'SALIN'); } return; }
  if (a === 'GRUP') { const kids = (d.nomor || []).map(x => x.kid).filter(x => x && kontrak(x)); grupBuatModal(kids, () => putusNotif(n, 'GRUP')); return; }
  if (a === 'ADENDUM') { const lama = (d.nomor || []).find(x => x.kid && kontrak(x.kid)), baru = (d.belum || [])[0]; if (!lama || !baru) return;
    modal('Catat sebagai adendum?', `<div><span class="mono">${esc(baru)}</span> dicatat sebagai nomor adendum <span class="mono">${esc(kontrak(lama.kid).k.NoKontrak)}</span>. Nomor lama disimpan sebagai nomor sebelum adendum. Hanya ADMIN atau PIC kontrak itu.</div>`,
      [{ l: 'Batal' }, { l: 'Catat adendum', pri: true, fn: () => { if (!jalankanOp('kontrak.ubah', lama.kid, { f: {}, adendum: baru })) return false; toast('Adendum dicatat.'); return putusNotif(n, 'ADENDUM'); } }]); return; }
  if (a === 'ABAIKAN') return putusNotif(n, 'ABAIKAN').then(okk => okk && toast('Diabaikan. Baris itu tetap tidak ditulis SKM.'));
  if (a === 'TIDAK') return putusNotif(n, 'TIDAK').then(okk => okk && toast('Nilai SKM tetap. Muncul lagi hanya bila sheet berubah lagi.'));
  if (a === 'TETAP_FF') return putusNotif(n, 'TETAP_FF').then(okk => okk && toast(d.filter ? 'Kontrak tetap FF. Kolom penanda (' + (d.judulFilter || 'filter') + ') tidak diisi SKM: hubungi pemilik sheet.' : 'Kontrak tetap FF. SO-FF ditulis lagi pada penulisan berikutnya.'));
  if (a === 'MODE_UPDATE') { return call('target.otomatis', { id: n.TargetID, mode: 'UPDATE' }).then(r => { if (S.gs) S.gs.targets = r.targets; toast('Sinkron otomatis kini menulis ke sheet.'); muatNotif(); }).catch(modalGagal); return; }
  if (a === 'TETAP_CLOSE') {
    modal('Kontrak tetap Closed?', `<div class="muted">${esc(n.Pesan)}</div><label class="of"><span>Keterangan (boleh kosong)</span><input class="inp" id="ntKet" maxlength="300" placeholder="mis. dikonfirmasi PIC Mansol: salah ketik di sheet"></label>
      <div class="muted" style="font-size:12.5px">Notif ditutup. Muncul lagi hanya bila sel itu berubah lagi.</div>`,
      [{ l: 'Batal' }, { l: 'Tetap Closed', pri: true, fn: dd => putusNotif(n, 'TETAP_CLOSE', dd.querySelector('#ntKet').value.trim()) }]);
    return;
  }
  if (a === 'IKUTI') {
    // semua UIC (juga yang nonaktif, mis. BILLCO) supaya nilai dari sheet bisa dipilih; saran dari sheet di paling atas
    const semuaU = (D.ref.uic || []).slice().sort((a, b2) => (KD.bool(b2.Aktif) - KD.bool(a.Aktif)) || (Number(a.Urutan) - Number(b2.Urutan)));
    const uic = semuaU.map(u => ({ Kode: u.Kode, Label: (u.Label || u.Kode) + (KD.bool(u.Aktif) ? '' : ' (nonaktif)') }));
    if (d.saran && !uic.some(u => u.Kode === d.saran)) uic.unshift({ Kode: d.saran, Label: d.saran + ' (dari sheet)' });
    if (!d.saran && d.now && !uic.some(u => u.Kode === d.now)) uic.unshift({ Kode: d.now, Label: d.now + ' (dari sheet, belum ada di daftar UIC)' });
    modal('Ikuti sheet: kontrak pindah unit?', `<div class="muted">${esc(n.Pesan)}</div>
      <label class="of"><span>UIC kontrak di SKM</span><select class="inp" id="niU">${opsi(uic.map(u => [u.Kode, u.Label || u.Kode]), d.saran || '', '— pilih UIC —')}</select><small>Kontrak diarsipkan sebagai <b>Pindah unit</b>: tetap tersimpan, tetap bisa dicari dan dibuka lagi. Ke sheet ditulis sekali: UIC ini + UPDATE SI dikosongkan.</small></label>
      <label class="of"><span>Keterangan (wajib)</span><input class="inp" id="niKet" maxlength="300" placeholder="mis. dikonfirmasi PIC Mansol 02/12: pindah ke COMM-ENS"></label>`,
      [{ l: 'Batal' }, { l: 'Ikuti sheet', pri: true, fn: dd => {
        const u = dd.querySelector('#niU').value, ket = dd.querySelector('#niKet').value.trim();
        if (!u) { toast('Pilih UIC.', true); return false; } if (!ket) { toast('Keterangan wajib diisi.', true); return false; }
        if (u === 'SO-FF') { toast('Pilih UIC unit lain (bukan SO-FF). Untuk tetap FF, pakai tombol Tetap FF.', true); return false; }
        const bk = kontrak(kid);
        if (bk && !KD.bool(bk.k.Arsip) && !jalankanOp('kontrak.pindahUnit', kid, { UIC: u, catatan: ket })) return false;
        toast(`${kid} pindah unit → ${u} (diarsipkan, bisa dibuka lagi).`); return putusNotif(n, 'IKUTI', ket + ' · UIC → ' + u);
      } }]);
    return;
  }
  if (a === 'BUKA') {
    S.notifBuka = false; renderNotif(); tandaiBaca(n);
    const b = kontrak(kid);
    if (b && KD.bool(b.k.Arsip)) { openDrawer(kid); bukaArsipModal(b, true); return; }
    if (b) { openDrawer(kid); kendalaModal(b, true); toast('Pilih kendala pemicu reopen dan isi keterangan hasil konfirmasi.'); }
    else { bukaLama(kid); toast('Kontrak dari arsip: klik "Buka kembali (reopen)" lalu isi keterangan hasil konfirmasi.'); }
  }
}
document.addEventListener('click', () => { if (S.notifBuka) { S.notifBuka = false; renderNotif(); } });

/* ---------------- tab Sheet unit (detail kontrak) ---------------- */
async function muatSheetKontrak(kid, paksa) {
  if (!paksa && S.su[kid] && Date.now() - S.su[kid].t < 60000) return;
  try { const r = await call('sheet.kontrak', { kid }); S.su[kid] = Object.assign(r, { t: Date.now() }); }
  catch (e) { S.su[kid] = { posisi: [], notif: [], push: [], targets: [], putus: {}, gagal: e.pesan || String(e), t: Date.now() }; }
  segarkanSheet(kid);
}
function segarkanSheet(kid) { if (S.drawer === kid && S.dtab === 'sheet') { const body = document.getElementById('dbody'), b = bundleDrawer(); if (body && b) { body.innerHTML = dSheet(b); bindSheetTab(b); } } }
const ST_SHEET = { TULIS: ['p-acc', 'akan ditulis'], SAMA: ['p-ok', 'sama'], LUAR: ['p-warn', 'diubah di luar'], SELESAI: ['p-ok', 'Closed · tidak ditulis lagi'], ARSIP_DITULIS: ['p-dim', 'diarsipkan · tidak ditulis lagi'], FORMULA: ['p-crit', 'berisi rumus'], TIDAK_ADA: ['p-dim', 'tidak tersedia di sheet'], TANPA_TERJEMAH: ['p-crit', 'belum ada terjemahan'], ARSIP: ['p-dim', 'kontrak lama (arsip)'] };
function dSheet(b) {
  const k = b.k, kid = k.KontrakID, x = S.su[kid];
  if (!x) return '<div class="loading"><div class="spinner"></div>Memuat data sheet unit…</div>';
  if (x.gagal) return `<div class="note crit">${ic('warn', 's')}<span class="tx">${esc(x.gagal)}</span></div>`;
  const lama = !!(S.lama && S.lama.bundle), boleh = can('kontrak.update') && !lama && !KD.bool(k.Arsip), notifF = f => x.notif.find(n => n.Jenis === 'DATA_BERUBAH' && (n.Data || {}).field === f);
  const kirim = can('sinkron.jalankan') && !lama && x.posisi.some(p => (S.gs ? S.gs.targets : D.targets || []).some(t => t.TargetID === p.TargetID));
  const tidakAda = (x.targets || []).filter(t => !x.posisi.some(p => p.TargetID === t.TargetID));
  const lain = x.notif.filter(n => n.Jenis === 'KEMBALI_FF' || n.Jenis === 'PINDAH_UIC');
  // posisi & kolom yang diisi SKM
  const pos = x.posisi.length ? `<div class="tbl-wrap dsk"><table class="t" style="font-size:12.5px"><thead><tr><th>Sheet · tab</th><th>Baris</th><th>Kolom</th><th>Di sheet sekarang</th><th>Dari SKM</th><th>Status</th></tr></thead><tbody>
    ${x.posisi.map(p => { const fs = Object.keys(p.d.t || {}); if (!fs.length) fs.push('');
      return fs.map((f, i) => { const v = (p.d.t || {})[f] || ['', '', p.d.s], st = ST_SHEET[v[2]] || ['p-dim', String(v[2] || '—').toLowerCase()], nl = x.notif.find(n => n.TargetID === p.TargetID && (n.Data || {}).field === f && (n.Jenis === 'DIUBAH_LUAR' || n.Jenis === 'PINDAH_UIC'));
        const pel = nl ? (String(nl.Pesan).match(/(oleh [^·]+· [\d\/ :]+|pelaku tidak tercatat[^.]*)/) || [])[1] : '';
        return `<tr>${i === 0 ? `<td rowspan="${fs.length}"><b>${esc(p.Nama)}</b><div class="muted" style="font-size:12px">${esc(p.Tab)} · cek ${esc(waktuPendek(p.Waktu))}</div></td><td rowspan="${fs.length}" class="tnum">${p.Baris.map(esc).join(', ')}</td>` : ''}
          <td>${f ? esc(labelSheet(f)) + (p.d.h && p.d.h[f] ? ` <span class="mono dim">· ${esc(p.d.h[f])}</span>` : '') : '—'}</td><td class="mono" style="font-size:12.5px">${esc(v[0]) || '<span class="dim">Kosong</span>'}</td><td class="mono" style="font-size:12.5px">${v[2] === 'ARSIP' ? '—' : esc(v[1]) || '<span class="dim">Kosong</span>'}</td>
          <td><span class="pill ${st[0]}">${st[1]}</span>${pel ? `<div class="muted" style="font-size:12.5px;margin-top:2px">${esc(pel)}</div>` : ''}</td></tr>`; }).join(''); }).join('')}
    ${tidakAda.map(t => { const z = luarFFdi(x, t.TargetID); return `<tr><td><b>${esc(t.Nama)}</b></td><td colspan="5" class="muted">${z ? ketLuarFF(z) : 'belum ditemukan di sheet ini' + (t.TerakhirCek ? '' : ' (belum pernah dicek)')}</td></tr>`; }).join('')}</tbody></table></div>${posHp(x, tidakAda)}`
    : (x.luarFF || []).length ? (x.luarFF || []).map(z => `<div class="note warn" style="font-size:12.5px">${ic('warn', 's')}<span class="tx"><b>${esc(z.Nama)}</b>: ${ketLuarFF(z)}.</span></div>`).join('')
    : indukSaja(kid) ? catatanInduk(kid) : asalGanti(kid).length ? catatanGanti(kid)
    : `<div class="note warn" style="font-size:12.5px">${ic('warn', 's')}<span class="tx">Belum ditemukan di sheet unit mana pun (dari Cek terakhir). Biasanya karena penulisan nomornya berbeda (samakan dari Antrean), atau sheet belum dicek.</span></div>`;
  const adaLuar = x.posisi.some(p => Object.keys(p.d.t || {}).some(f => p.d.t[f][2] === 'LUAR'));
  // data kontrak dari sheet
  const fields = Object.keys(FIELD_SKM).filter(f => x.posisi.some(p => p.d.b && p.d.b[f] !== undefined));
  const skmNilai = f => f === 'NO_ORDER' ? KD.hidup(b.order).map(o => o.NoOrder).join(', ') || (KD.bool(k.SOBelum) ? '' : '') : String(k[FIELD_SKM[f]] || '');
  const sama = (f, a, c) => { if (f === 'NILAI') { const p = KD.bacaRupiah(a).v, q = KD.bacaRupiah(c).v; if (p !== null && p !== '' && q !== null && q !== '' && p !== undefined && q !== undefined) return Math.abs(p - q) < 1; }
    if (f === 'NO_ORDER') { const st2 = v => KD.pecahNomor(v).map(z => KD.normKey(z.replace(/^(SO|MI)\b[\s:.\-]*/i, ''))).sort().join(','); return st2(a) === st2(c); }
    return String(a).replace(/\s+/g, ' ').trim().toUpperCase() === String(c).replace(/\s+/g, ' ').trim().toUpperCase(); };
  const dataHp = [];
  const rowsData = fields.map(f => {
    const skm = skmNilai(f), nil = x.posisi.map(p => (p.d.b || {})[f]), nn = notifF(f), isi = nil.filter(v => v !== undefined && String(v).trim());
    const v0 = nn ? nn.Data.v : isi[0], semuaSama = isi.every(v => sama(f, v, skm));
    let cls = '', ket = '', akt = '';
    if (nn) { cls = 'beda'; ket = `sebelumnya "${esc(nn.Data.dulu)}"`; akt = boleh ? `<button class="btn sm pri" data-ssalin="${f}|${nn.NotifID}">Salin ke SKM</button> <button class="btn sm" data-stidak="${nn.NotifID}">Tidak perlu</button>` : ''; }
    else if (!String(skm).trim() && isi.length) { cls = 'saran'; ket = 'SKM kosong, sheet terisi'; akt = boleh ? `<button class="btn sm ton" data-ssalin="${f}|">Salin ke SKM</button>` : ''; }
    else if (!isi.length || semuaSama) { ket = ''; akt = '<span class="pill p-ok">sama</span>'; }
    else { ket = 'beda sejak awal (tanpa notif)'; akt = boleh ? `<button class="btn sm" data-ssalin="${f}|">Salin ke SKM</button>` : ''; }
    dataHp.push({ f, cls, ket, akt, skm, nil, v0 });
    return `<tr class="${cls}" data-sv="${f}" data-svv="${esc(v0 || '')}"><td><b>${esc(LABEL_SHEET[f])}</b></td><td>${f === 'NILAI' && skm ? rp(skm) : esc(skm) || '<span class="dim">' + (f === 'NO_ORDER' && KD.bool(k.SOBelum) ? 'belum ditemukan' : 'Kosong') + '</span>'}</td>
      ${x.posisi.map((p, i) => `<td>${nil[i] === undefined ? '<span class="dim">–</span>' : (f === 'NILAI' ? esc(nilaiTampil(nil[i])) + ((p.d.b || {}).__NILAI_BARIS ? ` <span class="muted" style="font-size:12.5px">(jumlah ${esc(p.d.b.__NILAI_BARIS)} baris)</span>` : '') : esc(nil[i])) || '<span class="dim">Kosong</span>'}</td>`).join('')}<td class="muted" style="font-size:12px">${ket}</td><td style="white-space:nowrap;text-align:right">${akt}</td></tr>`;
  }).join('');
  const info = {}; x.posisi.forEach(p => Object.keys(p.d.b || {}).forEach(f => { if (FIELD_SKM[f] || f.indexOf('__') === 0 || !String(p.d.b[f]).trim()) return; (info[f] = info[f] || []).push(p.Nama + ': ' + p.d.b[f]); }));
  return `${lain.map(n => `<div class="note warn" style="margin-bottom:10px">${ic('warn', 's')}<span class="tx"><b>${esc(n.Judul)}.</b> ${esc(n.Pesan)}${boleh ? `<span class="row" style="margin-top:8px;gap:6px">${aksiNotifHtml(n).replace(/data-nact/g, 'data-snact')}</span>` : ''}</span></div>`).join('')}
   <div class="sec"><div class="row sposh"><h3 style="margin:0">Posisi di sheet unit</h3><span class="sp"></span>${kirim ? `<button class="btn sm danger skirim" id="sKirim">${ic('up2', 's')}Kirim ke sheet sekarang</button>${tip('Kirim ke sheet sekarang = menulis hanya kontrak ini, di semua sheet tempat ia muncul. Sel yang diubah di luar SKM tetap tidak ditimpa.', 1)}` : ''}<button class="iconbtn" id="sMuat" aria-label="Muat ulang" title="Muat ulang">${ic('sync', 's')}</button></div>
    ${pos}${adaLuar ? `<div class="note warn" style="font-size:12.5px;margin-top:8px">${ic('warn', 's')}<span class="tx">Sel yang diubah di luar SKM dibiarkan. Begitu tahap/kendala/Update detil kontrak ini berubah di SKM, nilai baru ditulis lagi (update FF menang).</span></div>` : ''}</div>
   ${fields.length ? `<div class="sec" style="margin-top:16px"><h3 style="margin:0 0 6px">Data kontrak dari sheet ${tip('Data SKM dianggap tetap. Bila isi sheet berubah dibanding Cek sebelumnya, PIC dapat notifikasi. Tidak ada yang ditimpa otomatis.')}</h3>
    <div class="tbl-wrap dsk"><table class="t sdata" style="font-size:12.5px"><thead><tr><th>Field</th><th>SKM</th>${x.posisi.map(p => `<th>${esc(p.Nama)}</th>`).join('')}<th></th><th></th></tr></thead><tbody>${rowsData}</tbody></table></div>${dataHpHtml(dataHp, x, k)}</div>` : ''}
   ${Object.keys(info).length ? `<div class="sec" style="margin-top:16px"><h3 style="margin:0 0 6px">Info tambahan dari sheet</h3><dl class="kv" style="font-size:12.5px">${Object.keys(info).map(f => `<dt>${esc(labelSheet(f))}</dt><dd>${info[f].map(esc).join('<br>')}</dd>`).join('')}</dl></div>` : ''}
   <div class="sec" style="margin-top:16px"><h3 style="margin:0 0 6px">Riwayat tulis SKM di sheet unit <small class="muted">bulan ini &amp; lalu</small></h3>${x.push.length ? `<div class="tbl-wrap dsk"><table class="t" style="font-size:12px"><thead><tr><th>Waktu</th><th>Sheet · baris</th><th>Kolom</th><th>Oleh</th><th>Lama → baru</th></tr></thead><tbody>
     ${x.push.map(r => `<tr><td class="tnum">${esc(waktuPendek(r.Waktu))}</td><td>${esc(x.nama[r.TargetID] || r.TargetID)} · ${esc(r.Baris)}</td><td>${esc(labelSheet(r.Field))}</td><td>${r.Oleh === 'otomatis' ? '<span class="pill p-dim">otomatis</span>' : esc(namaUser(r.Oleh))}</td><td class="mono" style="font-size:12.5px"><span class="diff-old">${esc(r.NilaiLama) || 'Kosong'}</span> → <span class="diff-new">${esc(r.NilaiBaru) || 'Kosong'}</span></td></tr>`).join('')}</tbody></table></div>${pushHp(x)}` : '<div class="muted" style="font-size:12.5px">Belum ada.</div>'}</div>`;
}
/* v5.4.0 (8B): tab Sheet unit di HP = kartu (tabel laptop tetap; CSS memilih satu) */
// v5.4.1: kontrak ada di sheet tapi baris itu bukan milik FF (kolom penanda diganti unit lain) → katakan apa adanya, bukan "belum ditemukan"
function luarFFdi(x, tid) { return (x.luarFF || []).find(z => z.TargetID === tid); }
function ketLuarFF(z) { return `ada di ${z.Tab ? 'tab ' + esc(z.Tab) + ' ' : ''}baris ${esc(z.Baris)}, tapi ${esc(z.Kolom)} = "${esc(z.Nilai)}" (bukan FF) → SKM tidak menulis baris ini`; }
function posHp(x, tidakAda) {
  return `<div class="hpv">${x.posisi.map(p => { const fs = Object.keys(p.d.t || {});
    return `<div class="scard"><div class="sch"><b>${esc(p.Nama)}</b><span class="muted">${esc(p.Tab)} · baris ${p.Baris.map(esc).join(', ')} · cek ${esc(waktuPendek(p.Waktu))}</span></div>
     ${fs.map(f => { const v = p.d.t[f], st = ST_SHEET[v[2]] || ['p-dim', String(v[2] || '—').toLowerCase()], nl = x.notif.find(n => n.TargetID === p.TargetID && (n.Data || {}).field === f && (n.Jenis === 'DIUBAH_LUAR' || n.Jenis === 'PINDAH_UIC'));
       const pel = nl ? (String(nl.Pesan).match(/(oleh [^·]+· [\d\/ :]+|pelaku tidak tercatat[^.]*)/) || [])[1] : '';
       return `<div class="sblk ${v[2] === 'LUAR' ? 'luar' : ''}"><div class="row" style="gap:6px"><b>${esc(labelSheet(f))}</b><span class="sp"></span><span class="pill ${st[0]}">${st[1]}</span></div>
        <div class="sdua"><span class="muted">Di sheet</span><span class="mono">${esc(v[0]) || '<span class="bd">Kosong</span>'}</span><span class="muted">Dari SKM</span><span class="mono">${v[2] === 'ARSIP' ? '—' : esc(v[1]) || '<span class="bd">Kosong</span>'}</span></div>${pel ? `<div class="muted" style="font-size:12.5px">${esc(pel)}</div>` : ''}</div>`; }).join('') || '<div class="muted" style="font-size:12.5px">Tidak ada kolom yang ditulis SKM.</div>'}</div>`; }).join('')}
    ${tidakAda.map(t => { const z = luarFFdi(x, t.TargetID); return `<div class="scard nf"><b>${esc(t.Nama)}</b> <span class="muted">· ${z ? ketLuarFF(z) : 'belum ditemukan' + (t.TerakhirCek ? '' : ' (belum pernah dicek)')}</span></div>`; }).join('')}</div>`;
}
function dataHpHtml(rows, x, k) {
  const tampil = rows.filter(r => r.cls || /beda/.test(r.ket)), sama = rows.filter(r => !(r.cls || /beda/.test(r.ket)));
  const nilai = (f, v) => v === undefined ? '–' : (f === 'NILAI' ? esc(nilaiTampil(v)) : esc(v)) || '<span class="bd">Kosong</span>';
  return `<div class="hpv">${tampil.map(r => `<div class="scard ${r.cls}" data-sv="${r.f}" data-svv="${esc(r.v0 || '')}"><div class="row" style="gap:6px"><b>${esc(LABEL_SHEET[r.f])}</b><span class="sp"></span><span class="muted" style="font-size:12.5px">${r.ket}</span></div>
     <div class="sdua"><span class="muted">SKM</span><span>${r.f === 'NILAI' && r.skm ? rp(r.skm) : esc(r.skm) || '<span class="bd">Kosong</span>'}</span>${x.posisi.map((p, i) => `<span class="muted">${esc(p.Nama)}</span><span>${nilai(r.f, r.nil[i])}</span>`).join('')}</div>
     ${r.akt ? `<div class="row" style="gap:6px;margin-top:6px">${r.akt}</div>` : ''}</div>`).join('')}
    ${sama.length ? `<details class="ssama"><summary>${ic('check', 's')}${sama.length} kolom sama dengan SKM</summary><dl class="kv">${sama.map(r => `<dt>${esc(LABEL_SHEET[r.f])}</dt><dd>${r.f === 'NILAI' && r.skm ? rp(r.skm) : esc(r.skm) || '<span class="bd">Kosong</span>'}</dd>`).join('')}</dl></details>` : ''}</div>`;
}
function pushHp(x) {
  const baris = r => `<div class="spush"><div class="row" style="gap:6px;font-size:12.5px"><b class="tnum">${esc(waktuPendek(r.Waktu))}</b><span class="muted">${esc(x.nama[r.TargetID] || r.TargetID)} · baris ${esc(r.Baris)}</span><span class="sp"></span>${r.Oleh === 'otomatis' ? '<span class="pill p-dim">otomatis</span>' : esc(namaUser(r.Oleh))}</div>
    <div style="font-size:12.5px"><b>${esc(labelSheet(r.Field))}</b></div><div class="mono" style="font-size:12.5px"><span class="diff-old">${esc(r.NilaiLama) || 'Kosong'}</span> → <span class="diff-new">${esc(r.NilaiBaru) || 'Kosong'}</span></div></div>`;
  return `<div class="hpv">${x.push.slice(0, 3).map(baris).join('')}${x.push.length > 3 ? `<details class="slagi"><summary>Lihat ${x.push.length - 3} lagi</summary>${x.push.slice(3).map(baris).join('')}</details>` : ''}</div>`;
}
function bindSheetTab(b) {
  const root = document.getElementById('sheet-root'), kid = b.k.KontrakID, x = S.su[kid] || { notif: [] }, q = s => root.querySelectorAll(s);
  const m = root.querySelector('#sMuat'); if (m) m.onclick = () => { delete S.su[kid]; segarkanSheet(kid); muatSheetKontrak(kid, true); };
  q('[data-ssalin]').forEach(bt => bt.onclick = () => { const [f, nid] = bt.dataset.ssalin.split('|'), tr = bt.closest('[data-svv]'), v = tr.dataset.svv;
    if (!salinKeSkm(kid, f, v, true)) return; toast(LABEL_SHEET[f] + ' disalin dari sheet: ' + v);
    const n = nid && x.notif.find(z => z.NotifID === nid); if (n) putusNotif(n, 'SALIN'); else segarkanSheet(kid); });
  q('[data-stidak]').forEach(bt => bt.onclick = () => jalanBusy(bt, () => { const n = x.notif.find(z => z.NotifID === bt.dataset.stidak); if (n) return putusNotif(n, 'TIDAK').then(okk => okk && toast('Nilai SKM tetap.')); }));
  q('[data-snact]').forEach(bt => bt.onclick = () => jalanBusy(bt, () => { const [id, a] = bt.dataset.snact.split('|'); return aksiNotif(x.notif.find(z => z.NotifID === id) || cariNotif(id), a); }));
  const kr = root.querySelector('#sKirim'); if (kr) kr.onclick = async () => {
    if (D.antre.some(a => a.kid === kid)) { toast('Tunggu perubahan kontrak ini tersimpan dulu.', true); return; }
    busy(kr, true, 'Mengirim…'); const hasil = [];
    for (const p of x.posisi) { try { const r = await callTahan('target.update', { id: p.TargetID, kid }); hasil.push(p.Nama + ': ' + (r.ditahan ? 'ditahan (' + kalAlarm((r.alarm[0] || {}).j) + ')' : r.batalTulis ? 'dibatalkan' : r.ditulis + ' sel')); } catch (e) { hasil.push(p.Nama + ': ' + (e.pesan || e)); } }
    busy(kr, false); toast('Kirim ke sheet: ' + hasil.join(' · ')); muatSheetKontrak(kid, true); };
}

/* ---------------- Perlu Perhatian: dari sheet unit ---------------- */
async function muatSheetRingkas(paksa, umur) {
  if (!paksa && S.sr && Date.now() - S.srT < (umur || 60000)) return;
  S.adaGagal = false;
  try { S.sr = await call('sheet.ringkas'); S.srT = Date.now(); const dulu = S.adaTeks; S.adaTeks = JSON.stringify(S.sr.ada || {});
    if (dulu !== S.adaTeks) { S.ada = {}; Object.keys(S.sr.ada || {}).forEach(t => { S.ada[t] = new Set(S.sr.ada[t].split(',').map(Number)); }); }
    if (S.page === 'perhatian' || (S.page === 'kontrak' && S.kf.sheet && dulu !== S.adaTeks)) segarkanTampilan(); perbaruiBadge(); } catch (e) { S.adaGagal = true; }
  segarFilterSheet();
}
function nilaiSheetTampil(f, v) { if (f === 'NILAI') { const r = KD.bacaRupiah(v); if (!r.e && r.v !== '') return rp(Number(r.v)); } return String(v); }
function dilengkapiItems(milikSaya) {
  if (!S.sr) return [];
  const it = [];
  kontrakAktif().filter(b => b.k.StatusKontrak === 'OPEN' && (!milikSaya || b.k.PIC === S.me.alias)).forEach(b => {
    const per = S.sr.per[b.k.KontrakID]; if (!per) return;
    KD.fieldKurang(b, D.cfg).forEach(w => { const f = WAJIB_KE_SHEET[w], xs = f && per[f]; if (!xs || !xs.length) return;
      const beda = new Set(xs.map(z => String(z[0]).trim().toUpperCase())).size > 1;
      it.push({ b, f, v: xs[0][0], dari: xs.map(z => z[1] + ' baris ' + z[2]).join(' · '), beda }); });
  });
  return it;
}
function berubahItems(milikSaya) { return S.sr ? S.sr.berubah.filter(n => { const b = kontrak(n.KontrakID); return b && (!milikSaya || b.k.PIC === S.me.alias); }) : []; }
function bindSheetPerhatian() {
  const $$c = s => document.querySelectorAll('#content ' + s);
  $$c('[data-pnact]').forEach(b => b.onclick = e => { e.stopPropagation(); jalanBusy(b, () => { const [id, a] = b.dataset.pnact.split('|'), n = (S.sr.berubah || []).find(z => z.NotifID === id); if (n) return aksiNotif(n, a); }); });
  // v5.4.1: tidak ada yang tercentang dulu; tombol menyebut jumlah yang dicentang
  const hitungPdl = () => { const cs = [...$$c('[data-pdl]')], n = cs.filter(c => c.checked).length, b = document.getElementById('pdlSalin'), a = document.getElementById('pdlAll');
    if (b) { b.disabled = !n; b.textContent = `Salin ke SKM (${n} dicentang)`; } if (a) { a.checked = !!n && n === cs.length; a.indeterminate = !!n && n < cs.length; } };
  $$c('[data-pdl]').forEach(c => { c.onclick = e => e.stopPropagation(); c.onchange = hitungPdl; });
  const all = document.getElementById('pdlAll'); if (all) all.onchange = () => { $$c('[data-pdl]').forEach(c => { c.checked = all.checked; }); hitungPdl(); };
  const s = document.getElementById('pdlSalin'); if (s) s.onclick = () => {
    const dl = dilengkapiItems(S.pMine), pilih = [...$$c('[data-pdl]')].filter(c => c.checked).map(c => dl[+c.dataset.pdl]).filter(Boolean);
    if (!pilih.length) { toast('Belum ada yang dicentang.', true); return; }
    let n = 0; pilih.forEach(x => { if (salinKeSkm(x.b.k.KontrakID, x.f, x.v)) n++; });
    toast(n + ' nilai disalin dari sheet ke SKM.'); segarkanTampilan(); perbaruiBadge();
  };
}

/* ---------------- halaman Google Sheet: sinkron otomatis ---------------- */
const MODE_OTO = [['UPDATE', 'Tulis ke sheet'], ['CEK', 'Cek saja'], ['MATI', 'Mati']];
function otomatisKartu(G) {
  const o = G.otomatis || {}, t = o.terakhir, kelola = can('target.kelola');
  const berikut = (() => { if (!o.aktif) return 'mati'; if (!t || !t.waktu) return '±15 menit lagi'; const d = new Date(t.waktu.replace(' ', 'T')); d.setMinutes(d.getMinutes() + 15); return '±' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); })();
  // v5.12.0 (3.4): paling banyak dua info; angka lengkap di title
  // v5.20.1: menyebut hasil putarannya saja. Dulu "tidak ada yang perlu dicek" terbaca seolah tidak ada alarm.
  const gagalN = t ? (t.sheet || []).filter(x => x.st === 'GAGAL').length : 0;
  const ringkas = t ? (t.catatan ? t.catatan : gagalN ? `${gagalN} sheet gagal dibaca` : t.diupdate ? `${t.diupdate} sheet diperbarui · ${t.sel || 0} sel` : t.dicek ? `${t.dicek} sheet dicek` : (t.sheet || []).length ? 'tidak ada sheet yang berubah' : 'tidak ada sheet yang ikut') : 'belum pernah jalan';
  const ringkasLengkap = t && !t.catatan ? `${t.dicek || 0} sheet dicek, ${t.diupdate || 0} diperbarui, ${t.sel || 0} sel${t.ms ? ', ' + dtk(t.ms) : ''}` : '';
  // v5.0.4: tata letak rapi & teks dipersingkat — kepala (judul, saklar, tombol), baris status, lalu 3 kolom sama lebar
  const brk = o.aktif && o.dalamJam ? berikut : o.aktif ? 'saat jam aktif' : '—';
  return `<div class="card oto" data-fold="g-oto" data-fsum="${o.aktif ? `Berikutnya ${esc(brk)} · terakhir ${esc(t ? waktuPendek(t.waktu) : '—')} · ${esc(String(o.jam || '').replace('-', '–'))}${o.hari === 'KERJA' ? ' Senin–Jumat' : ' setiap hari'}` : 'Mati · tombol manual tetap bisa'}"><div class="oto-h"><h2>Sinkron otomatis</h2>
    <label class="sw ${o.aktif ? '' : 'off'}" style="cursor:${kelola ? 'pointer' : 'default'}"><input type="checkbox" id="otoAktif" ${o.aktif ? 'checked' : ''} ${kelola ? '' : 'disabled'} hidden><i></i>${o.aktif ? 'Aktif' : 'Mati'}</label><span class="sp"></span>
    ${kelola ? `<button class="btn sm" id="otoJalan">${ic('sync', 's')}Jalankan sekarang</button>` : ''}</div>
   <div class="oto-st"><span><small>Berikutnya</small><b>${esc(brk)}</b></span><span><small>Terakhir</small><b>${esc(t ? waktuPendek(t.waktu) : '—')}</b></span><span class="oto-rk"><small>Hasil terakhir</small><b title="${esc(ringkasLengkap)}">${esc(ringkas)}</b></span></div>
   ${o.pemicu === false ? `<div class="note warn">${ic('warn', 's')}<span class="tx">Pemicu 15 menit belum terpasang. Jalankan <span class="mono">setup()</span> sekali di editor Apps Script${kelola ? ', atau klik <b>Pasang pemicu</b>' : ''}.</span>${kelola ? '<button class="btn sm" id="otoPasang">Pasang pemicu</button>' : ''}</div>` : ''}
   <div class="oto-g">
    <div class="otob"><b>Jam aktif</b><div class="oto-sel"><select class="inp" id="otoJam" aria-label="Jam aktif" ${kelola ? '' : 'disabled'}>${opsi([['07:00-20:00', '07:00–20:00'], ['06:00-21:00', '06:00–21:00'], ['00:00-23:59', '24 jam']].concat([[o.jam, String(o.jam).replace('-', '–')]]).filter((x, i, a) => a.findIndex(y => y[0] === x[0]) === i), o.jam)}</select>
     <select class="inp" id="otoHari" aria-label="Hari aktif" ${kelola ? '' : 'disabled'}>${opsi([['SETIAP', 'Setiap hari'], ['KERJA', 'Senin–Jumat']], o.hari)}</select></div><small>Di luar jam ini tidak ada yang dijalankan.</small></div>
    <div class="otob"><b>Kapan diproses ${tip('Dicek tiap 15 menit, hanya diproses bila ada perubahan (data SKM, edit di sheet, atau error), dan tetap dicek minimal tiap 6 jam. Dijalankan oleh pemicu waktu di akun FF; tercatat &quot;otomatis&quot; di riwayat.')}</b><small>Sheet diperbarui otomatis saat ada perubahan.</small></div>
    <div class="otob"><b>Manual</b><small>Tombol Cek dulu dan Tulis ke sheet tetap bisa dipakai kapan saja di bawah.</small></div></div>
   ${t && t.sheet && t.sheet.length ? `<div class="muted" style="font-size:12px">Putaran terakhir: ${t.sheet.map(x => `${esc(x.nama)} <b>${esc({ CEK: 'dicek', UPDATE: 'ditulis ke sheet' + (x.sel ? ' (' + x.sel + ' sel)' : ''), LEWAT: 'tidak ada perubahan', NANTI: 'putaran berikutnya', GAGAL: 'gagal', DITAHAN: 'ditahan' }[x.st] || x.st)}</b>`).join(' · ')}</div>` : ''}</div>`;
}
/** Dropdown kolom filter FF: judul dari Cek terakhir, yang mirip pilihan sekarang di atas (tanggal terbaru dulu). */
function opsiFilter(t) {
  let js = []; try { js = JSON.parse(t.DaftarJudul || '[]'); } catch (e) { js = []; }
  js = js.filter((x, i) => x && js.indexOf(x) === i);
  const akar = s => String(s || '').replace(/[\d\/\-.\s]+$/, '').trim().toUpperCase(), tgl = s => { const m = String(s).match(/(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?\s*$/); return m ? (m[3] ? +String(m[3]).slice(-2) : 0) * 10000 + +m[2] * 100 + +m[1] : -1; };
  const a = akar(t.FilterJudul), mirip = js.filter(x => a && akar(x) === a).sort((p, q) => tgl(q) - tgl(p)), lain = js.filter(x => mirip.indexOf(x) < 0);
  if (t.FilterJudul && js.indexOf(t.FilterJudul) < 0) mirip.unshift(t.FilterJudul);
  return `<option value="">— tanpa filter —</option>${mirip.length ? `<optgroup label="Mirip">${mirip.map(x => `<option ${x === t.FilterJudul ? 'selected' : ''}>${esc(x)}</option>`).join('')}</optgroup>` : ''}${lain.length ? `<optgroup label="Kolom lain">${lain.map(x => `<option ${x === t.FilterJudul ? 'selected' : ''}>${esc(x)}</option>`).join('')}</optgroup>` : ''}`;
}
function bindOtomatis() {
  const q = s => document.querySelector('#content ' + s), kirim = async p => { try { const r = await call('otomatis.atur', p); S.gs.otomatis = r.otomatis; renderGs(); toast('Pengaturan sinkron otomatis disimpan.'); } catch (e) { modalGagal(e); renderGs(); } };
  const a = q('#otoAktif'); if (a && !a.disabled) a.closest('label').onclick = e => { e.preventDefault(); kirim({ aktif: !S.gs.otomatis.aktif }); };
  const j = q('#otoJam'); if (j) j.onchange = () => kirim({ jam: j.value });
  const h = q('#otoHari'); if (h) h.onchange = () => kirim({ hari: h.value });
  const p = q('#otoPasang'); if (p) p.onclick = () => kirim({});
  const jl = q('#otoJalan'); if (jl) jl.onclick = async () => { busy(jl, true, 'Berjalan…'); try { const r = await call('otomatis.jalankan'); S.gs.otomatis = r.otomatis; S.gs.targets = r.targets; await muatGs(); toast('Putaran selesai: ' + ((r.hasil && r.hasil.sheet) || []).map(x => x.nama + ' ' + x.st.toLowerCase()).join(', ')); muatNotif(); } catch (e) { modalGagal(e); } finally { renderGs(); } };
  document.querySelectorAll('#content [data-gmode]').forEach(s => { s.onclick = e => e.stopPropagation(); s.onchange = async () => { try { const r = await call('target.otomatis', { id: s.dataset.gmode, mode: s.value }); S.gs.targets = r.targets; renderGs(); toast(s.value === 'UPDATE' ? 'Otomatis: menulis ke sheet.' : s.value === 'CEK' ? 'Otomatis: hanya mengecek, tidak menulis.' : 'Otomatis mati untuk sheet ini; manual tetap bisa.'); muatNotif(); } catch (e) { modalGagal(e); renderGs(); } }; });
  document.querySelectorAll('#content [data-gfilter]').forEach(s => { s.onclick = e => e.stopPropagation(); s.onchange = () => pratinjauFilter(s.dataset.gfilter, s.value); });
}
async function pratinjauFilter(id, judul) {
  const t = S.gs.targets.find(x => x.TargetID === id), lp = layarProgres('Pratinjau filter ' + t.Nama, ['Mengecek dengan kolom filter "' + (judul || 'tanpa filter') + '" (tidak menulis)']);
  lp.langkah(0); let r;
  try { r = await callTahan('target.cek', { id, konfig: { target: { FilterJudul: judul, FilterTeks: t.FilterTeks || 'FF' } } }); } catch (e) { lp.selesai(); modalGagal(e); renderGs(); return; }
  lp.selesai();
  const n = r.n || {};
  modal('Simpan kolom filter FF?', `<div>Dengan kolom <b>${esc(judul || '— tanpa filter —')}</b>${judul ? ` berisi "${esc(t.FilterTeks || 'FF')}"` : ''}: <b>${(n.cocok || 0) + (n.baru || 0)}</b> baris milik FF${judul ? `, <b>${n.diluarFilter || 0}</b> baris unit lain dilewati` : ''}, ${n.baru || 0} nomor belum terdaftar.</div>
    <div class="muted" style="font-size:12.5px">Ini pratinjau: tidak ada yang ditulis dan Antrean tidak diisi. Teks yang dicari diatur di wizard.</div>`,
    [{ l: 'Batal', fn: () => { renderGs(); } }, { l: 'Simpan filter', pri: true, fn: () => { return call('target.filter', { id, judul }).then(x => { S.gs.targets = x.targets; renderGs(); toast('Kolom filter FF: ' + (judul || 'tanpa filter') + '.'); }).catch(e => { modalGagal(e); renderGs(); }); } }]);
}
