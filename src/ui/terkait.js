/* ================= v5.10.0 · kontrak saling terkait (Mockup v5.10 rev 4) =================
 * Adendum (di form Ubah kontrak), BAKD / BAST Eksepsi (induk + kontrak terkait), preceding (kendala "BAST Preceding" di kontrak perpanjangan).
 * Kontrak terkait tidak punya proses BAST sendiri: tahap, status & UPDATE SI disalin server dari induknya. */
const indukDari = b => (b && KD.t(b.k.IndukID) ? kontrak(b.k.IndukID) : null);
const anggotaDari = kid => semuaKontrak().filter(x => x.k.IndukID === kid);
/** v5.13.1: kode BAKD sudah berisi kata BAKD ("BAKD-0001"): tidak ditulis dua kali. */
const namaGrup = k => { const l = KD.LABEL_GRUP[k.Grup || k.Ikut] || '', kode = String(k.KodeGrup || ''); return l && kode.toUpperCase().indexOf(l.toUpperCase()) === 0 ? kode : (l + ' ' + kode).trim(); };
const ikutGrup = k => k.Ikut === 'BAKD' || k.Ikut === 'EKSEPSI';
/** Kontrak bebas: boleh dimasukkan ke BAKD / BAST Eksepsi / ditautkan ke preceding. */
const bebasGrup = b => !!b && !KD.t(b.k.IndukID) && !KD.t(b.k.Grup) && b.k.StatusKontrak !== 'CLOSE' && !KD.bool(b.k.Arsip);
const baruPreceding = k => k.SumberAwal === 'PRECEDING' && KD.hariSejak(k.CreatedAt, D.hariIni || hariIniStr()) <= 7;
/** BAKD yang belum punya No. BAKD Perikatan: BAST terkunci. */
const bakdTanpaNomor = k => k.Grup === 'BAKD' && !KD.adaPerikatan(k) && !KD.bool(k.Arsip);
/** UPDATE SI yang tampil di sheet unit: induk BAKD & kontrak terkait memakai nilai tersimpan (berawalan "BAST diproses dengan BAKD …"). */
function siTampil(b) { const k = b.k; if (KD.bool(k.Arsip) && KD.t(k.PenggantiID)) return siGanti(b); return KD.t(k.Grup) || KD.t(k.IndukID) ? KD.t(k.KendalaUmum) + (KD.t(k.KendalaDetil) ? '; ' + KD.t(k.KendalaDetil) : '') : KD.updateSI(b, D.ref); }

/* ---------- v5.22.0 · Ganti kontrak: kontrak awal cancel, diganti kontrak lain (Kontrak.PenggantiID) ---------- */
const penggantiDari = b => (b && KD.bool(b.k.Arsip) && KD.t(b.k.PenggantiID) ? kontrak(b.k.PenggantiID) : null);
/** Kontrak yang digantikan kontrak ini. Indeks dibuat sekali per muat data; kaitan yang sudah dilepas tidak ikut. */
function digantikan(kid) {
  if (!D.ganti) { D.ganti = {}; semuaKontrak().forEach(b => { if (KD.t(b.k.PenggantiID)) (D.ganti[b.k.PenggantiID] = D.ganti[b.k.PenggantiID] || []).push(b.k.KontrakID); }); }
  return (D.ganti[kid] || []).map(kontrak).filter(b => b && KD.bool(b.k.Arsip) && b.k.PenggantiID === kid);
}
/** Semua kontrak awal di belakang kontrak ini (juga pengganti dari pengganti). */
function asalGanti(kid, lihat) { lihat = lihat || {}; if (lihat[kid]) return []; lihat[kid] = 1; return digantikan(kid).reduce((o, b) => o.concat(b, asalGanti(b.k.KontrakID, lihat)), []); }
/** Kontrak pengganti yang terakhir (pengganti bisa diganti lagi); kontrak biasa = kontrak itu sendiri. */
function akhirGanti(b) { let r = b; const lihat = {}; while (penggantiDari(r) && !lihat[r.k.KontrakID]) { lihat[r.k.KontrakID] = 1; r = penggantiDari(r); } return r; }
/** UPDATE SI di baris sheet nomor awal: mengikuti kontrak pengganti yang terakhir. */
function siGanti(b) {
  const r = akhirGanti(b); if (r === b) return KD.updateSI(b, D.ref);
  const g = KD.salin(r); g.k.KendalaUmum = ''; const awal = SKD.siNomor('GANTI', g), kend = r.k.StatusKontrak !== 'CLOSE' && KD.kendalaAktif(r).length;
  return awal + (KD.t(r.k.IndukID) ? ', ' : kend ? ' kendala ' : ' tahap ') + siTampil(r);
}
const tautK = b => `<button type="button" class="golink mono" data-bukak="${esc(b.k.KontrakID)}">${esc(b.k.NoKontrak)}</button>`;
/** Pita di kepala detail: kontrak awal ↔ kontrak pengganti, bisa diklik. */
function gantiBanner(b) {
  const p = penggantiDari(b), l = digantikan(b.k.KontrakID), o = [];
  if (KD.bool(b.k.Arsip) && KD.t(b.k.PenggantiID)) o.push(`<div class="note warn" id="dGanti" style="margin-top:12px">${ic('link', 's')}<span class="tx"><b>Cancel. Diganti dengan kontrak ${p ? tautK(p) : esc(b.k.PenggantiID)}</b>. Riwayat, BAST dan SO/MI kontrak ini tetap tersimpan. ${p ? 'Baris nomor ini di sheet unit terus diisi, mengikuti kontrak penggantinya.' : 'Kontrak penggantinya sudah masuk arsip tahunan.'}</span></div>`);
  if (l.length) o.push(`<div class="note info" id="dMenggantikan" style="margin-top:12px">${ic('link', 's')}<span class="tx">Menggantikan kontrak ${l.map(tautK).join(', ')} (cancel).</span></div>`);
  return o.join('');
}
const catatanGanti = kid => `<div class="note info" style="font-size:12.5px">${ic('info', 's')}<span class="tx">Nomor ini belum ada di sheet unit. Sheet masih memakai nomor awal <b>${esc(asalGanti(kid).map(b => b.k.NoKontrak).join(', '))}</b>; baris itu yang diisi, mengikuti kontrak ini.</span></div>`;
/** Dua centang Ganti kontrak / Adendum kontrak; hanya satu yang aktif. id = awalan id kotaknya. */
function centangNomor(id, pilih, kunci) {
  const x = (j, l, s) => `<label class="cekn"><input type="checkbox" class="chk" id="${id}${j}" data-jn="${j}" ${pilih === j ? 'checked' : ''} ${j === 'GANTI' && kunci ? 'disabled' : ''}><span><b>${l}</b><small>${j === 'GANTI' && kunci ? esc(kunci) : s}</small></span></label>`;
  return `<div class="ceknomor" role="group" aria-label="Jenis nomor baru">${x('GANTI', 'Ganti kontrak', 'Kontrak awal cancel, diganti kontrak lain. Kontrak awal tidak dihapus.')}${x('ADENDUM', 'Adendum kontrak', 'Kontrak yang sama, nomornya berubah karena amandemen.')}</div>`;
}
function ikatCentang(root, fn) { const l = [...root.querySelectorAll('[data-jn]')]; l.forEach(c => { c.onchange = () => { if (c.checked) l.forEach(o => { if (o !== c) o.checked = false; }); fn(c.checked ? c.dataset.jn : ''); }; }); }
/** Kenapa kontrak ini belum bisa diganti ('' = bisa). Server memeriksa lagi. */
function kunciGanti(k) {
  return k.StatusKontrak === 'CLOSE' ? 'Kontrak ini sudah Closed, jadi tidak bisa diganti.' : KD.t(k.Grup) ? 'Ini nomor kelompok, bukan kontrak.' : KD.t(k.IndukID) ? `Kontrak ini ikut ${k.Ikut === 'PRECEDING' ? 'kontrak preceding' : namaGrup(k)}. Keluarkan dulu, baru diganti.` : '';
}
/** Kirim ke server; hasil = kontrak awal (cancel) + kontrak pengganti. */
async function kirimGanti(kid, no) {
  const lama = kontrak(kid).k.NoKontrak, r = await call('ganti.atur', { kid, no });
  terimaHasilGrup(r); delete S.updDraft[kid]; delete S.posisi[kid]; delete S.riw[kid];
  toast(r.dibuat ? `${lama} diganti ${r.baru.k.NoKontrak}. Kontrak baru dibuat, BAST mulai dari tahap awal.` : `${lama} diganti ${r.baru.k.NoKontrak}, yang sudah ada di SKM.`);
  return r;
}

function chipTerkait(b) {
  const k = b.k, o = [];
  if (KD.t(k.Grup)) o.push(`<span class="pill p-vio" title="Nomor ${esc(KD.LABEL_GRUP[k.Grup])}: memegang BAST untuk ${anggotaDari(k.KontrakID).length} kontrak">${ic('link', 's')}${esc(namaGrup(k))}</span>`);
  if (ikutGrup(k)) o.push(`<span class="pill p-vio">${ic('link', 's')}ikut ${esc(namaGrup(k))}</span>`);
  if (k.Ikut === 'PRECEDING') { const ib = indukDari(b); o.push(`<span class="pill p-info">${ic('link', 's')}ikut preceding ${esc(ib ? ib.k.NoKontrak : k.IndukID)}</span>`); }
  const ad = KD.adendumKe(b); if (ad) o.push(`<span class="pill p-info">Adendum ke-${ad}</span>`);
  if (baruPreceding(k)) o.push('<span class="pill p-warn">Kontrak baru · preceding</span>');
  return o.join(' ');
}

/** Detail kontrak terkait (ikut BAKD / BAST Eksepsi / preceding): BAST induk hanya dilihat. */
function dIkut(b, ro) {
  const k = b.k, ib = indukDari(b), pre = k.Ikut === 'PRECEDING', nama = pre ? 'kontrak preceding ' + (ib ? ib.k.NoKontrak : k.IndukID) : namaGrup(k);
  const basts = ib ? KD.hidup(ib.bast) : [];
  return `<div class="grid g64">
   <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
    <div class="card"><h2>Kontrak terkait</h2>
     <div class="note info">${ic('link', 's')}<span class="tx">BAST kontrak ini diproses lewat <b>${esc(nama)}</b>. Tahap dan status${pre ? '' : ', UPDATE SI, nilai total dan PIC'} ikut dari sana.${pre ? ' Saat preceding Closed, kontrak ini ikut Closed dengan tanggal yang sama.' : ''} Tahap diubah di ${pre ? 'kontrak preceding' : esc(k.KodeGrup)}.</span></div>
     <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">${basts.map(x => `<div class="row" style="gap:8px"><b title="${esc(x.BASTID)}">${esc(namaBast(x.BASTID))}</b>${tahapPill(x.KodeTahap)}${KD.bastClose(x, D.ref) ? '<span class="pill p-ok">Closed</span>' : ''}${x.TglBastDone ? `<span class="muted" style="font-size:12.5px">BAST ${esc(tglId(x.TglBastDone))}</span>` : ''}${x.TglSertimAR ? `<span class="muted" style="font-size:12.5px">Sertim ${esc(tglId(x.TglSertimAR))}</span>` : ''}</div>`).join('') || '<div class="muted">Belum ada BAST.</div>'}</div>
     ${ib && bakdTanpaNomor(ib.k) ? `<div class="kunciNote" style="margin-top:10px">${ic('lock', 's')}<span>${esc(KD.PESAN_PERIKATAN)}</span></div>` : ''}
     <div class="row" style="margin-top:12px">${ib ? `<button class="btn sm pri" data-bukak="${esc(ib.k.KontrakID)}">Buka ${esc(pre ? ib.k.NoKontrak : k.KodeGrup)}</button>` : ''}${ro ? '' : `<button class="btn sm" id="dKeluar">${pre ? 'Lepas preceding' : 'Keluarkan dari ' + esc(KD.LABEL_GRUP[k.Ikut])}</button>`}</div>
    </div>
   </div>
   <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
    <div class="card"><h2>Tampil di sheet unit</h2><div class="muted" style="font-size:12.5px;margin:-6px 0 8px">Akan ditulis ke sheet seperti ini (tanggal mengikuti format sheet):</div><div class="push">
     <div class="pushrow"><span class="k">UIC</span><span class="v">${esc(k.UIC) || '—'}</span></div>
     <div class="pushrow main"><span class="k">UPDATE SI</span><span class="v">${esc(siTampil(b))}</span></div></div>
     ${posisiSheetHtml(k.KontrakID)}</div>
   </div></div>`;
}
/** Tab "Kontrak" di detail induk BAKD / BAST Eksepsi. */
function dAnggota(b, ro) {
  const k = b.k, l = anggotaDari(k.KontrakID), bakd = k.Grup === 'BAKD';
  return `<div class="card"><h2>${esc(namaGrup(k))} <small>${l.length} kontrak</small></h2>
   <div class="muted" style="font-size:13px;margin-bottom:10px">${bakd ? 'Di Laporan dihitung <b>1 kontrak</b> (nomor BAKD ini). Kontrak di bawah tetap bisa dicari, ditandai "diselesaikan lewat BAKD", tidak dihitung.' : 'Di Laporan setiap kontrak dihitung. Nilai total dihitung sekali, di kontrak pertama.'}</div>
   <div class="tbl-wrap"><table class="t"><thead><tr><th>Kontrak</th><th>Customer</th><th>Tahap</th>${ro ? '' : '<th></th>'}</tr></thead><tbody>
   ${l.map(x => `<tr><td><button class="btn sm ghost mono" data-bukak="${esc(x.k.KontrakID)}">${esc(x.k.NoKontrak)}</button><span class="sub">${esc(x.k.JudulKontrak)}</span></td><td>${esc(custName(x.k))}</td><td>${tahapPill(x.k.TahapKontrak)}</td>${ro ? '' : `<td><button class="btn sm" data-keluar="${esc(x.k.KontrakID)}">Keluarkan</button></td>`}</tr>`).join('') || `<tr><td colspan="4" class="muted">Belum ada kontrak.</td></tr>`}
   </tbody></table></div>
   ${ro ? '' : `<div class="muted" style="font-size:12.5px;margin-top:8px">Tambah kontrak: centang di daftar Kontrak → <b>BAKD / Eksepsi ▾</b> → Masukkan ke ${esc(k.KodeGrup)}.</div>`}</div>`;
}

/* ---------- aksi server ---------- */
async function kirimGrup(payload, pesan) {
  try { const r = await call('grup.atur', payload); terimaHasilGrup(r); if (S.page === 'kontrak') rerenderKontrak(); if (S.drawer) renderDrawer(false); toast(pesan(r)); return r; }
  catch (e) { modalGagal(e); return false; }
}
function keluarModal(kids, selesai) {
  const l = kids.map(kontrak).filter(Boolean); if (!l.length) return;
  const pre = l.every(b => b.k.Ikut === 'PRECEDING'), satu = l.length === 1 ? l[0].k : null;
  modal(pre ? 'Lepas preceding?' : 'Keluarkan dari ' + esc(satu ? namaGrup(satu) : 'BAKD / BAST Eksepsi') + '?',
    `<div>${l.length === 1 ? `<span class="mono">${esc(satu.NoKontrak)}</span>` : l.length + ' kontrak'} kembali memakai BAST sendiri. Tahap dan UPDATE SI dihitung ulang dari BAST kontrak itu.${pre ? ' Kendala BAST Preceding ditutup.' : ''}</div>
     <label class="of"><span>Catatan (boleh kosong)</span><input class="inp" id="mKl" maxlength="200"></label>`,
    [{ l: 'Batal' }, { l: pre ? 'Lepas' : 'Keluarkan', pri: true, fn: d => kirimGrup({ aksi: 'keluar', kids, catatan: d.querySelector('#mKl').value.trim() }, () => l.length + ' kontrak dikeluarkan.').then(r => { if (r && selesai) selesai(); return r; }) }]);
}
/** Pilihan kelompok yang ada (untuk "Masukkan ke …"). */
const daftarGrup = () => semuaKontrak().filter(b => KD.t(b.k.Grup) && !KD.bool(b.k.Arsip) && b.k.StatusKontrak !== 'CLOSE');
function isiGrupBaru(id, nilaiAwal) {
  return `<div class="grid g2" style="gap:12px" id="${id}">
    <label class="of"><span>Jenis *</span><select class="inp" data-g="jenis">${opsi([['BAKD', 'BAKD'], ['EKSEPSI', 'BAST Eksepsi']], '', '— pilih —')}</select></label>
    <label class="of"><span>Nilai total *</span><input class="inp tnum" data-g="nilai" inputmode="numeric" value="${esc(nilaiAwal || '')}" placeholder="mis. 1.250.000.000"></label>
    <label class="of" data-gper hidden style="grid-column:1/-1"><span>No. BAKD Perikatan</span><input class="inp mono" data-g="perikatan" maxlength="120" placeholder="boleh menyusul"><small>Boleh menyusul. Selama kosong, BAST terkunci: ${esc(KD.PESAN_PERIKATAN)}</small></label></div>`;
}
function bacaGrupBaru(d) {
  const v = n => (d.querySelector(`[data-g="${n}"]`) || {}).value || '', jenis = v('jenis'), nilai = KD.bacaRupiah(v('nilai').replace(/\./g, ''));
  if (!jenis) { toast('Pilih jenis: BAKD atau BAST Eksepsi.', true); return null; }
  if (nilai.e || nilai.v === '') { toast('Nilai total wajib diisi (angka).', true); return null; }
  return { jenis, nilai: nilai.v, perikatan: jenis === 'BAKD' ? v('perikatan').trim() : '' };
}
function ikatGrupBaru(d) {
  const j = d.querySelector('[data-g="jenis"]'), p = d.querySelector('[data-gper]'); if (j && p) j.onchange = () => { p.hidden = j.value !== 'BAKD'; };
  const n = d.querySelector('[data-g="nilai"]'); if (n) n.oninput = () => { if (/^[\d.]*$/.test(n.value)) n.value = ribuan(n.value.replace(/\./g, '')); };
}
/** Daftar Kontrak → centang → BAKD / Eksepsi ▾ */
function grupMenu(btn, ids, selesai) {
  const l = ids.map(kontrak).filter(Boolean), bebas = l.filter(bebasGrup), ikut = l.filter(b => KD.t(b.k.IndukID));
  const it = [];
  if (bebas.length) it.push({ i: 'add', l: 'Buat BAKD / BAST Eksepsi baru…', s: bebas.length + ' kontrak', fn: () => grupBuatModal(bebas.map(b => b.k.KontrakID), selesai) });
  if (bebas.length && daftarGrup().length) it.push({ i: 'link', l: 'Masukkan ke yang sudah ada…', s: bebas.length + ' kontrak', fn: () => grupGabungModal(bebas.map(b => b.k.KontrakID), selesai) });
  if (ikut.length) it.push({ i: 'x', l: 'Keluarkan dari BAKD / Eksepsi / preceding…', s: ikut.length + ' kontrak', fn: () => keluarModal(ikut.map(b => b.k.KontrakID), selesai) });
  if (!it.length) it.push({ i: 'info', l: 'Tidak ada yang bisa diatur', s: 'kontrak Closed, diarsipkan, atau nomor BAKD sendiri', fn: () => {} });
  menuAksi(btn, it);
}
function grupBuatModal(kids, selesai) {
  const tot = kids.reduce((a, id) => a + (Number(kontrak(id).k.NilaiKontrak) || 0), 0);
  modal('BAKD / BAST Eksepsi baru', `<div class="muted" style="font-size:13px">${kids.length} kontrak: ${kids.slice(0, 6).map(id => `<span class="mono">${esc(kontrak(id).k.NoKontrak)}</span>`).join(', ')}${kids.length > 6 ? ', …' : ''}</div>
    ${isiGrupBaru('gBaru', tot ? ribuan(String(tot)) : '')}
    <div class="note info" style="font-size:12.5px">${ic('info', 's')}<span class="tx"><b>BAKD</b>: dihitung 1 kontrak (nomor BAKD), nilai total sekali. <b>BAST Eksepsi</b>: tiap kontrak dihitung, nilai total sekali. BAST diproses di nomor BAKD / kode Eksepsi; kontrak terkait ikut tahapnya.</span></div>`,
    [{ l: 'Batal' }, { l: 'Buat', pri: true, fn: d => { const g = bacaGrupBaru(d); if (!g) return false;
      return kirimGrup({ aksi: 'buat', kids, ...g }, r => namaGrup(r.induk.k) + ' dibuat · ' + kids.length + ' kontrak ikut.').then(r => { if (r) { if (selesai) selesai(); openDrawer(r.induk.k.KontrakID); } return r; }); } }]);
  setTimeout(() => { const d = document.querySelector('#overlay-root .scrim:last-child'); if (d) ikatGrupBaru(d); }, 30);
}
function grupGabungModal(kids, selesai) {
  const g = daftarGrup();
  modal('Masukkan ke BAKD / BAST Eksepsi', `<label class="of"><span>Tujuan</span><select class="inp" id="gTuju">${opsi(g.map(b => [b.k.KontrakID, namaGrup(b.k) + ' · ' + b.k.NoKontrak + ' · ' + anggotaDari(b.k.KontrakID).length + ' kontrak']), '', '— pilih —')}</select></label>
    <div class="muted" style="font-size:12.5px">${kids.length} kontrak ikut tahap, UPDATE SI, nilai total dan PIC tujuan.</div>`,
    [{ l: 'Batal' }, { l: 'Masukkan', pri: true, fn: d => { const tj = d.querySelector('#gTuju').value; if (!tj) { toast('Pilih tujuan dulu.', true); return false; }
      return kirimGrup({ aksi: 'gabung', induk: tj, kids }, () => kids.length + ' kontrak dimasukkan ke ' + namaGrup(kontrak(tj).k) + '.').then(r => { if (r && selesai) selesai(); return r; }); } }]);
}
/** Kendala "BAST Preceding": 4 kotak. Nomor sudah ada di SKM → langsung ditautkan. */
function precedingModal(b, batal) {
  const k = b.k;
  modal('BAST Preceding', `<div class="muted" style="font-size:13px"><span class="mono">${esc(k.NoKontrak)}</span> adalah kontrak perpanjangan. BAST-nya diproses lewat kontrak preceding. Customer, end customer, segment, jumlah lokasi, PIC dan tahap disalin dari kontrak ini.</div>
    <label class="of"><span>No. kontrak preceding *</span><input class="inp mono" id="pNo" maxlength="120" autocomplete="off"><small id="pAda"></small></label>
    <label class="of" data-pbaru><span>Judul *</span><input class="inp" id="pJudul" maxlength="200" value="${esc(k.JudulKontrak)}"></label>
    <div class="grid g2" style="gap:12px" data-pbaru><label class="of"><span>Tahun</span><input class="inp tnum" id="pTahun" maxlength="4" inputmode="numeric"></label><label class="of"><span>Nilai</span><input class="inp tnum" id="pNilai" inputmode="numeric"></label></div>
    <div class="note info" style="font-size:12.5px">${ic('info', 's')}<span class="tx">Kontrak preceding yang mengatur tahap. Kontrak ini ikut; saat preceding Closed, kontrak ini ikut Closed. Di Laporan preceding dihitung sebagai kontrak sendiri; kontrak ini tidak (selesai lewat preceding).</span></div>`,
    [{ l: 'Batal', fn: () => { if (batal) batal(); } }, { l: 'Simpan', pri: true, fn: d => {
      const no = d.querySelector('#pNo').value.trim(), judul = d.querySelector('#pJudul').value.trim();
      if (!no) { toast('No. kontrak preceding wajib diisi.', true); return false; }
      const ada = semuaKontrak().find(x => x.k.NoKontrakNorm === KD.normKey(no) || (x.alias || []).some(a => a.AliasNorm === KD.normKey(no)));
      if (!ada && !judul) { toast('Judul wajib diisi.', true); return false; }
      return call('preceding.atur', { kid: k.KontrakID, no, judul, tahun: d.querySelector('#pTahun').value.trim(), nilai: d.querySelector('#pNilai').value.replace(/\./g, '').trim() })
        .then(r => { terimaHasilGrup(r); if (S.drawer) renderDrawer(false); toast(r.dibuat ? 'Kontrak preceding ' + r.induk.k.NoKontrak + ' dibuat (' + r.induk.k.KontrakID + '). Kontrak ini ikut tahapnya.' : 'Ditautkan ke ' + r.induk.k.NoKontrak + ' yang sudah ada di SKM.'); return r; },
          e => { modalGagal(e); return false; });
    } }]);
  setTimeout(() => {
    const n = document.querySelector('#overlay-root #pNo'); if (!n) return;
    n.oninput = () => { const nk = KD.normKey(n.value), ada = nk && semuaKontrak().find(x => x.k.NoKontrakNorm === nk || (x.alias || []).some(a => a.AliasNorm === nk));
      document.querySelector('#overlay-root #pAda').innerHTML = ada ? `Sudah ada di SKM: <b>${esc(ada.k.KontrakID)}</b> (${esc(custName(ada.k))}) · langsung ditautkan` : '';
      document.querySelectorAll('#overlay-root [data-pbaru]').forEach(x => { x.hidden = !!ada; }); };
    const v = document.querySelector('#overlay-root #pNilai'); if (v) v.oninput = () => { if (/^[\d.]*$/.test(v.value)) v.value = ribuan(v.value.replace(/\./g, '')); };
  }, 30);
}
/** BAKD tanpa nomor perikatan → isi nomor (kode BAKD tetap bisa dicari). */
function perikatanModal(b) {
  const k = b.k;
  modal('No. BAKD Perikatan', `<label class="of"><span>No. BAKD Perikatan *</span><input class="inp mono" id="mPer" maxlength="120"><small>Jadi nomor kontrak ${esc(k.KodeGrup)}. Kode ${esc(k.KodeGrup)} tetap bisa dicari. Setelah diisi, BAST bisa diproses.</small></label>`,
    [{ l: 'Batal' }, { l: 'Simpan', pri: true, fn: d => { const no = d.querySelector('#mPer').value.trim(); if (!no) { toast('Isi nomornya dulu.', true); return false; }
      if (jalankanOp('kontrak.ubah', k.KontrakID, dariDetail({ f: { NoKontrak: no }, alasan: 'No. BAKD Perikatan terbit' }))) toast('No. BAKD Perikatan disimpan. BAST bisa diproses.'); else return false; } }]);
}
/** Ikatan tombol v5.10.0 di panel detail. */
function bindTerkait(root, b, ro) {
  root.querySelectorAll('[data-bukak]').forEach(x => x.onclick = () => openDrawer(x.dataset.bukak));
  if (ro) return;
  const kl = root.querySelector('#dKeluar'); if (kl) kl.onclick = () => keluarModal([b.k.KontrakID]);
  root.querySelectorAll('[data-keluar]').forEach(x => x.onclick = () => keluarModal([x.dataset.keluar]));
  const pr = root.querySelector('#dPerikatan'); if (pr) pr.onclick = () => perikatanModal(b);
}

/* ---------- form Tambah / Ubah kontrak ---------- */
/** Tambah kontrak: "BAKD / BAST Eksepsi (opsional)". Ubah kontrak: "No. kontrak baru" + centang Ganti kontrak / Adendum kontrak (v5.22.0). */
function kformTerkaitHtml(F, O) {
  if (!O) {
    const g = daftarGrup(), gb = F.grupBaru || {};
    return `<div class="sect"><div class="eyebrow">BAKD / BAST Eksepsi (opsional)</div>
     <label class="of"><span>Kontrak ini termasuk</span><select class="inp" id="fGrup">${opsi([['__baru', '+ Buat baru…']].concat(g.map(b => [b.k.KontrakID, namaGrup(b.k) + ' · ' + b.k.NoKontrak])), F.grup || '', '— kontrak biasa —')}</select></label>
     ${F.grup === '__baru' ? `<div class="grid g2" style="gap:12px">
       <label class="of"><span>Jenis *</span><select class="inp" id="fgJenis">${opsi([['BAKD', 'BAKD'], ['EKSEPSI', 'BAST Eksepsi']], gb.jenis || '', '— pilih —')}</select></label>
       <label class="of"><span>Nilai total *</span><input class="inp tnum" id="fgNilai" inputmode="numeric" value="${esc(ribuan(gb.nilai || ''))}" placeholder="mis. 1.250.000.000"></label>
       ${gb.jenis === 'BAKD' ? `<label class="of" style="grid-column:1/-1"><span>No. BAKD Perikatan</span><input class="inp mono" id="fgPer" maxlength="120" value="${esc(gb.perikatan || '')}" placeholder="boleh menyusul"><small>Selama kosong, BAST terkunci: ${esc(KD.PESAN_PERIKATAN)}</small></label>` : ''}</div>` : ''}
     ${F.grup ? `<div class="note info" style="font-size:12.5px">${ic('link', 's')}<span class="tx">Nilai, tahap, BAST dan PIC ikut ${F.grup === '__baru' ? 'BAKD / BAST Eksepsi baru' : esc(namaGrup(kontrak(F.grup).k))}. Kontrak ini dibuat tanpa BAST sendiri.</span></div>` : ''}</div>`;
  }
  const k = O.k, boleh = String(S.me.role || '').toUpperCase() === 'ADMIN' || (KD.t(S.me.alias) && KD.t(S.me.alias) === KD.t(k.PIC));
  if (KD.t(k.Grup) || !boleh) return '';
  return `<div class="sect"><div class="eyebrow">Nomor berganti</div>
   <label class="of"><span>No. kontrak baru</span><input class="inp mono" id="fAdd" value="${esc(F.adendum || '')}" maxlength="120" autocomplete="off" placeholder="isi hanya bila nomornya berganti"><small>Nomor awal <span class="mono">${esc(k.NoKontrak)}</span> tetap tersimpan dan tetap bisa dicari.</small></label>
   <div id="fJnBox" ${KD.t(F.adendum) ? '' : 'hidden'}><div class="muted" style="font-size:12.5px;margin:4px 0 8px">Pilih salah satu.</div>${centangNomor('fJn', F.jenisNomor || '', kunciGanti(k))}<div class="muted" id="fJnKet" style="font-size:12.5px;margin-top:8px" aria-live="polite"></div></div></div>`;
}
/** Akibat pilihan, satu kalimat di bawah centang. */
function ketNomorBaru(F) {
  const no = KD.t(F.adendum), O = S.kfmOrig, ada = dupeLokal(no);
  if (F.jenisNomor === 'ADENDUM') return ada ? '' : `Kontraknya tetap satu. Nomornya jadi <span class="mono">${esc(no)}</span> (adendum ke-${KD.adendumKe(O) + 1}). Nilai yang berubah diisi di kotak Nilai kontrak.`;
  if (F.jenisNomor !== 'GANTI') return '';
  return ada ? `<span class="mono">${esc(ada.k.NoKontrak)}</span> sudah ada di SKM (${esc(ada.k.KontrakID)}). Hanya dikaitkan, datanya tidak ditimpa.` : `Kontrak <span class="mono">${esc(no)}</span> dibuat baru: customer, judul, tahun, nilai, PIC dan SO/MI disalin. BAST mulai dari tahap awal.`;
}
function bindKFormTerkait(root, F) {
  const q = s => root.querySelector(s);
  if (q('#fGrup')) q('#fGrup').onchange = () => { F.grup = q('#fGrup').value; F.grupBaru = F.grupBaru || {}; renderKForm(false); };
  if (q('#fgJenis')) q('#fgJenis').onchange = () => { F.grupBaru.jenis = q('#fgJenis').value; renderKForm(false); };
  if (q('#fgNilai')) q('#fgNilai').oninput = () => { const el = q('#fgNilai'); if (/^[\d.]*$/.test(el.value)) el.value = ribuan(el.value.replace(/\./g, '')); F.grupBaru.nilai = el.value.replace(/\./g, ''); };
  if (q('#fgPer')) q('#fgPer').oninput = () => { F.grupBaru.perikatan = q('#fgPer').value; };
  if (q('#fAdd')) {
    const segar = () => { const ada = !!KD.t(F.adendum); q('#fJnBox').hidden = !ada; q('#fJnKet').innerHTML = ada ? ketNomorBaru(F) : ''; };
    q('#fAdd').oninput = () => { F.adendum = q('#fAdd').value; segar(); };
    ikatCentang(root, j => { F.jenisNomor = j; segar(); root.querySelectorAll('.ferr').forEach(e => e.remove()); }); segar();
  }
}
/** Simpan kontrak baru yang langsung masuk BAKD / BAST Eksepsi (lewat server). */
async function simpanKontrakGrup(F, f, err) {
  const baru = { f, orders: F.orders };
  let payload;
  if (F.grup === '__baru') {
    const gb = F.grupBaru || {}, n = KD.bacaRupiah(gb.nilai || '');
    if (!gb.jenis) return err('Pilih jenis: BAKD atau BAST Eksepsi.');
    if (n.e || n.v === '') return err('Nilai total BAKD / BAST Eksepsi wajib diisi (angka).');
    payload = { aksi: 'buat', jenis: gb.jenis, nilai: n.v, perikatan: gb.jenis === 'BAKD' ? KD.t(gb.perikatan) : '', kids: [], baru };
  } else payload = { aksi: 'gabung', induk: F.grup, kids: [], baru };
  const btn = document.querySelector('#kform-root #kfSave'); if (btn) busy(btn, true, 'Menyimpan…');
  try {
    const r = await call('grup.atur', payload); terimaHasilGrup(r);
    const kb = (r.kontrak || [])[0];
    closeKForm(); S.kfmDraft = null; S.kf.st = 'OPEN'; S.kf.q = ''; if (S.page !== 'kontrak') go('kontrak'); else rerenderKontrak();
    if (kb) setTimeout(() => openDrawer(kb.KontrakID), 320);
    toast('Kontrak didaftarkan dan ikut ' + namaGrup(r.induk.k) + '.');
  } catch (e) { if (btn) busy(btn, false); err(e.pesan || e.message || String(e)); }
}

/** Upload / import: sel No. kontrak berisi beberapa nomor → pilih jenis (tanpa bawaan). attr = data-ugrup / data-igrup. */
function pilihJenisSel(o, attr) {
  if (!o.multi) return '';
  return `<div style="margin-top:6px"><div class="muted" style="font-size:12.5px">${o.multi.length} nomor dalam satu sel → ${o.multi.length} kontrak + 1 kelompok. Nilai di baris ini = nilai total.</div>
   <select class="inp" ${attr}="${esc(o.baris)}" style="margin-top:4px;max-width:260px" aria-label="Jenis kelompok baris ${esc(o.baris)}">${opsi([['BAKD', 'BAKD'], ['EKSEPSI', 'BAST Eksepsi']], o.grupJenis || '', '— pilih BAKD / BAST Eksepsi —')}</select></div>`;
}
