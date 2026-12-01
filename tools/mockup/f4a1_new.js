/* ================= F4a.1: UIC, filter baris milik FF, terjemahan nilai per sheet ================= */
// UIC di panel detail
document.addEventListener('change', e => {
  if (e.target.id !== 'uicSel') return;
  const k = K.find(x => x.id === S.drawer); if (!k) return;
  const lama = k.uic; k.uic = e.target.value;
  log(me(), 'ATUR_UIC', 'Kontrak', k.id, 'UIC', lama, k.uic, '');
  hist(k, `<b>${esc(meName())}</b> mengganti UIC <b>${esc(lama || '—')}</b> → <b>${esc(k.uic || '—')}</b>`);
  toast(`UIC ${k.id}: ${lama || '—'} → ${k.uic || '—'}. Ikut terkirim ke kolom UIC di sheet unit saat Update.`);
});
// wizard langkah 3: filter baris & terjemahan nilai (contoh: sheet Komitmen Payment Plan Mansol)
S.wzFilter = { on: true, kolom: 'UIC TSAT 21/11', teks: 'FF' };
S.wzTerjemah = { on: true, map: Object.assign({}, SIM.T02.terjemah.KENDALA_UMUM) };
const PILIHAN_SHEET = SIM.T02.pilihanSheet;
const _viewWizard = viewWizard;
viewWizard = function () {
  let h = _viewWizard();
  if (S.wiz !== 3) return h;
  const F = S.wzFilter, Tj = S.wzTerjemah, nilaiSkm = RULES.filter(r => r.aktif).map(r => r.v);
  const kurang = nilaiSkm.filter(v => !Tj.map[v]);
  const ekstra = `
   <div class="card" style="background:var(--surface2);box-shadow:none;display:flex;flex-direction:column;gap:12px">
    <div class="row"><div style="flex:1"><div class="eyebrow">Filter baris (opsional)</div><div class="muted" style="font-size:12.5px">Hanya baris milik FF yang dibaca &amp; ditulis. Baris unit lain tidak disentuh, dan Cek saja jadi lebih cepat.</div></div><button class="toggle ${F.on ? 'on' : ''}" id="wzFOn" aria-label="Pakai filter"></button></div>
    ${F.on ? `<div class="grid g2"><label class="of"><span>Kolom yang dicek</span><select class="inp" id="wzFKol">${WHDR.map(([c, hh]) => `<option ${hh === F.kolom ? 'selected' : ''}>${esc(hh)}</option>`).join('')}</select><small>Mis. kolom UIC minggu lalu.</small></label>
     <label class="of"><span>Berisi teks</span><input class="inp" id="wzFTeks" value="${esc(F.teks)}"><small>Huruf besar/kecil tidak dibedakan. "FF" cocok dengan SO-FF.</small></label></div>
     <div class="muted" style="font-size:12px">Contoh di sheet ini: 412 baris → <b>57 baris</b> berisi "FF". Baris lain dilewati.</div>` : ''}
   </div>
   <div class="card" style="background:var(--surface2);box-shadow:none;display:flex;flex-direction:column;gap:12px">
    <div class="row"><div style="flex:1"><div class="eyebrow">Terjemahan nilai · Kendala Umum → UPDATE SI</div><div class="muted" style="font-size:12.5px">Nyalakan bila kolom ini sudah punya daftar nilai sendiri (dipakai dashboard unit). SKM menulis nilai versi sheet, bukan teks Nilai Push SKM.</div></div><button class="toggle ${Tj.on ? 'on' : ''}" id="wzTOn" aria-label="Pakai terjemahan"></button></div>
    ${Tj.on ? `<div class="tbl-wrap"><table class="t"><thead><tr><th>Nilai di SKM</th><th style="min-width:220px">Ditulis di sheet sebagai</th></tr></thead><tbody>
      ${nilaiSkm.map(v => `<tr><td class="mono" style="font-size:12px">${esc(v)}</td><td><select class="inp" data-wztj="${esc(v)}" style="width:100%"><option value="">— jangan tulis (alarm) —</option>${PILIHAN_SHEET.map(o => `<option ${Tj.map[v] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div>
      <div class="muted" style="font-size:12px">Pilihan di kanan diambil dari isi kolom UPDATE SI yang sudah ada (${PILIHAN_SHEET.length} nilai berbeda).</div>
      ${kurang.length ? `<div class="note warn">${ic('warn', 's')}<span class="tx">${kurang.length} nilai SKM belum diterjemahkan (${kurang.map(esc).join(', ')}). Kontrak dengan nilai itu tidak ditulis dan muncul sebagai alarm TANPA_TERJEMAH.</span></div>` : ''}` : ''}
   </div>`;
  return h.replace('<div class="grid g2"><label class="of"><span>Alias header kunci', ekstra + '<div class="grid g2"><label class="of"><span>Alias header kunci');
};
const _bindView = bindView;
bindView = function (base) {
  _bindView(base);
  if (base !== 'wizard' || S.wiz !== 3) return;
  const q = s => document.querySelector('#content ' + s);
  if (q('#wzFOn')) q('#wzFOn').onclick = () => { S.wzFilter.on = !S.wzFilter.on; renderPage(false); };
  if (q('#wzFKol')) q('#wzFKol').onchange = e => { S.wzFilter.kolom = e.target.value; };
  if (q('#wzFTeks')) q('#wzFTeks').oninput = e => { S.wzFilter.teks = e.target.value; };
  if (q('#wzTOn')) q('#wzTOn').onclick = () => { S.wzTerjemah.on = !S.wzTerjemah.on; renderPage(false); };
  document.querySelectorAll('#content [data-wztj]').forEach(x => x.onchange = () => { S.wzTerjemah.map[x.dataset.wztj] = x.value; renderPage(false); });
};
