/* ================= v5.19.0 · nama customer mirip: satu keputusan per nama + halaman Nama customer ================= */
S.bakuSibuk = S.bakuSibuk || new Set();
S.cust = S.cust || { q: '', n: 40 };
/** Bagian nama yang tidak ada di nama satunya diberi warna. */
function bedaNama(a, b) {
  const kb = KD.kataBaku(b);
  return String(a).split(/\s+/).filter(Boolean).map(w => { const k = KD.normBaku(w); return k && !kb.includes(k) ? `<span class="bdn">${esc(w)}</span>` : esc(w); }).join(' ');
}
/** Nama yang menunggu keputusan, satu entri per nama: {n, tulis, baku, kids, end, pel, boleh}. semua = tanpa saringan lingkup & hak. */
function kelompokMirip(milikSaya, semua) {
  const id = ((D.ref || {}).customer || {}).id || {}, m = new Map(), al = S.me.alias, admin = String(S.me.role || '').toUpperCase() === 'ADMIN';
  semuaKontrak().forEach(({ k }) => {
    if (!k.CustMirip) return;
    KD.kolBaku(k).forEach(x => {
      const c = x.mirip && id[x.mirip]; if (!c) return;
      const n = KD.normBaku(x.tulis); let g = m.get(n);
      if (!g) m.set(n, g = { n, tulis: x.tulis, baku: c, kids: [], pel: false, end: false, aktif: false, saya: false });
      if (!g.kids.includes(k.KontrakID)) g.kids.push(k.KontrakID);
      g[x.kol] = true; if (x.dua) g.end = true;
      if (!KD.bool(k.Arsip)) g.aktif = true; if (al && k.PIC === al) g.saya = true;
    });
  });
  const L = [...m.values()].sort((a, b) => b.kids.length - a.kids.length || (a.tulis < b.tulis ? -1 : 1));
  return semua ? L : L.filter(g => g.aktif && can('kontrak.update') && (g.saya || (admin && !milikSaya)));
}
const peranMirip = g => g.pel && g.end ? 'Customer dan End customer' : g.end ? 'End customer' : 'Customer';
function barisMirip(g, kunci) {
  const buka = S.miripBuka === g.n, sibuk = S.bakuSibuk.has(g.n), N = g.kids.length;
  return `<div class="attn mrp" data-key="${esc(kunci)}" data-mrp="${esc(g.n)}"><div class="mrt"><b class="mrj">${bedaNama(g.tulis, g.baku.Nama)}</b><div class="muted">${peranMirip(g)} di <b>${N} kontrak</b>, mirip <b>${bedaNama(g.baku.Nama, g.tulis)}</b></div>
     <button type="button" class="lnkb" data-mrbuka="${esc(g.n)}" aria-expanded="${buka}">${buka ? 'Tutup' : `Lihat ${N} kontrak`}</button></div>
    <div class="pa">${sibuk ? '<span class="muted row" style="gap:7px"><span class="bspin"></span>Menyimpan…</span>' : `<button type="button" class="btn mrb" data-mrputus="${esc(g.n)}|1"><span>Sama</span><small>pakai ${esc(g.baku.Nama)}</small></button><button type="button" class="btn mrb" data-mrputus="${esc(g.n)}|0"><span>Customer beda</span><small>jadi nama sendiri</small></button>`}</div>
    ${buka ? `<ul class="mrl">${g.kids.slice(0, 60).map(kid => { const k = (kontrak(kid) || { k: {} }).k; return `<li><button type="button" class="lnkb" data-mrkid="${esc(kid)}">${esc(k.NoKontrak || kid)}</button></li>`; }).join('')}${N > 60 ? `<li class="muted">dan ${N - 60} lagi</li>` : ''}</ul>` : ''}</div>`;
}
function bindMirip($$c) {
  const cari = n => kelompokMirip(false, true).find(g => g.n === n);
  $$c('[data-mrputus]').forEach(b => b.onclick = () => { const [n, y] = b.dataset.mrputus.split('|'), g = cari(n); if (g) putusNama(g.tulis, g.baku.CustID, y === '1'); });
  $$c('[data-mrbuka]').forEach(b => b.onclick = () => { const n = b.dataset.mrbuka; S.miripBuka = S.miripBuka === n ? '' : n; segarkanTampilan(); const e = document.querySelector(`#content [data-mrbuka="${CSS.escape(n)}"]`); if (e) e.focus({ preventScroll: true }); });
  $$c('[data-mrkid]').forEach(b => b.onclick = () => { const g = cari(b.closest('[data-mrp]').dataset.mrp); openDrawer(b.dataset.mrkid, g ? g.kids : [b.dataset.mrkid]); });
}
/** Gambar ulang halaman Nama customer; saat sedang mengetik di kotak cari hanya daftarnya. */
function segarCustomer() {
  const el = document.getElementById('cuList');
  if (el && D.siap && (document.activeElement || {}).id === 'cuCari') { S.cust.L = daftarCustomer(); el.innerHTML = isiCustomer(); } else rerenderSet();
}
/** Kirim keputusan nama ke server (satu kali untuk semua kontraknya), lalu tombol Batalkan 8 detik. */
async function kirimBaku(aksi, payload, kunci, pesan) {
  if (S.bakuSibuk.has(kunci)) return false;
  S.bakuSibuk.add(kunci); segarkanTampilan();
  try {
    const r = await call(aksi, payload);
    terimaRef(r.ref); terimaBaku(r.baku); hitungSemuaView(); if (S.riw) r.baku.forEach(x => { delete S.riw[x[0]]; });
    S.bakuSibuk.delete(kunci); segarkanTampilan();
    if (S.drawer && S.dtab === 'riwayat' && typeof muatRiwayat === 'function') muatRiwayat(S.drawer, 'AKTIF');
    if (r.urung) toastUndo(pesan(r), () => kirimBaku('customer.batalkan', { id: r.urung }, kunci, () => 'Dibatalkan.')); else toast(pesan(r));
    return true;
  } catch (e) {
    S.bakuSibuk.delete(kunci); segarkanTampilan();
    if (e.kode === 'KOSONG') { toast(e.pesan, true); tarik(true); } else modalGagal(e);
    return false;
  }
}
const putusNama = (tulis, ke, sama) => kirimBaku('customer.putus', { nama: tulis, ke, sama }, KD.normBaku(tulis), r => sama ? `${r.n} kontrak memakai nama ${r.nama}. Diingat untuk kontrak baru.` : `"${r.nama}" jadi customer sendiri, ${r.n} kontrak. Diingat untuk kontrak baru.`);

/* ---------- Tahap & aturan › Nama customer ---------- */
/** Nama baku + semua tulisan yang dianggap sama (dari kontrak aktif & dari keputusan yang diingat). cek = angkanya beda dan belum dibenarkan. */
function daftarCustomer() {
  const cu = D.ref.customer, m = new Map(cu.list.map(c => [c.CustID, { c, kids: new Set(), tu: new Map() }])), ingat = new Set(cu.tulisan.map(x => cu.id[x.CustID].CustID + '|' + x.NamaNorm));
  cu.tulisan.forEach(x => m.get(cu.id[x.CustID].CustID).tu.set(x.NamaNorm, { n: x.NamaNorm, tulis: x.Nama, kids: new Set() }));
  semuaKontrak().forEach(({ k }) => KD.kolBaku(k).forEach(x => {
    const c = x.id && cu.id[x.id], g = c && m.get(c.CustID); if (!g) return;
    g.kids.add(k.KontrakID); const n = KD.normBaku(x.tulis); if (n === c.NamaNorm) return;
    let t = g.tu.get(n); if (!t) g.tu.set(n, t = { n, tulis: x.tulis, kids: new Set() }); t.kids.add(k.KontrakID);
  }));
  const L = [...m.values()].map(g => { const tu = [...g.tu.values()]; tu.forEach(t => { t.cek = KD.angkaBeda(t.tulis, g.c.Nama) && !ingat.has(g.c.CustID + '|' + t.n); t.baku = cu.list.some(c => c !== g.c && c.NamaNorm === t.n); }); return { c: g.c, kids: g.kids, tu, cek: tu.some(t => t.cek) }; });
  return L.sort((a, b) => b.cek - a.cek || a.c.Nama.localeCompare(b.c.Nama, 'id', { numeric: true, sensitivity: 'base' }));
}
function setCustomer() {
  if (!D.siap) return '<div class="card custs"><div class="empty muted"><span class="bspin"></span> Memuat data kontrak…</div></div>';
  const L = daftarCustomer(), nCek = L.reduce((a, g) => a + g.tu.filter(t => t.cek).length, 0), tunggu = kelompokMirip(false, true).filter(g => g.aktif).length;
  S.cust.L = L;
  return `<div class="card custs"><h2>Nama customer ${tip('Nama baku dipakai Laporan, Export, dan cari cepat. Di bawahnya: tulisan lain yang dianggap sama. Tulisan di kontrak dan di sheet unit tidak diubah.')}<span class="sp"></span><input class="inp" id="cuCari" type="search" placeholder="Cari nama" aria-label="Cari nama customer" value="${esc(S.cust.q)}" autocomplete="off"></h2>
   ${nCek ? `<div class="note warn">${ic('warn', 's')}<span class="tx"><b>${nCek} tulisan perlu dicek lagi.</b> Angkanya beda dari nama bakunya, mungkin dulu salah klik. Kalau memang customer lain, klik Pisahkan.</span></div>` : ''}
   ${tunggu ? `<div class="note info">${ic('info', 's')}<span class="tx">${tunggu} nama masih menunggu keputusan di Perlu Perhatian.</span><button type="button" class="btn sm" id="cuPP">Buka</button></div>` : ''}
   <div id="cuList">${isiCustomer()}</div></div>`;
}
function isiCustomer() {
  const q = S.cust.q.trim().toLowerCase(), L = (S.cust.L || []).filter(g => !q || g.c.Nama.toLowerCase().includes(q) || g.tu.some(t => t.tulis.toLowerCase().includes(q)));
  if (!L.length) return `<div class="empty muted">${q ? 'Tidak ada nama yang cocok dengan "' + esc(S.cust.q) + '".' : 'Belum ada nama customer.'}</div>`;
  const nk = s => `<span class="muted tnum">${s.size.toLocaleString('id-ID')} kontrak</span>`;
  return L.slice(0, S.cust.n).map(g => { const id = esc(g.c.CustID), sib = S.bakuSibuk.has(g.c.CustID); return `<div class="cub" data-cub="${id}"><div class="cuj"><b>${esc(g.c.Nama)}</b>${nk(g.kids)}<span class="sp"></span>${sib ? '<span class="bspin"></span>' : ''}<button type="button" class="btn sm danger" data-cugab="${id}" ${sib ? 'disabled' : ''}>Gabungkan…</button></div>
    ${g.tu.map((t, i) => `<div class="cut ${t.cek ? 'cek' : ''}"><span class="cun">${bedaNama(t.tulis, g.c.Nama)} ${nk(t.kids)}${t.cek ? '<small><b>Cek lagi:</b> angkanya beda dari nama baku</small>' : ''}</span>${t.cek && !t.baku ? `<button type="button" class="btn sm ghost" data-cuing="${id}|${i}" ${sib ? 'disabled' : ''}>Memang sama</button>` : ''}<button type="button" class="btn sm" data-cupis="${id}|${i}" ${sib ? 'disabled' : ''}>Pisahkan</button></div>`).join('')}</div>`; }).join('')
   + (L.length > S.cust.n ? `<button type="button" class="btn sm ghost" id="cuLagi">Lihat ${(L.length - S.cust.n).toLocaleString('id-ID')} lagi</button>` : '');
}
function bindCustomer() {
  if (!D.siap) { muatData(false).then(() => { if (S.page === 'pengaturan' && S.set.tab === 'customer') rerenderSet(); }).catch(gagal); return; }
  const el = document.getElementById('cuList'), q = document.getElementById('cuCari'), pp = document.getElementById('cuPP'); if (!el) return;
  const isi = () => { el.innerHTML = isiCustomer(); }, g = id => S.cust.L.find(x => x.c.CustID === id);
  q.oninput = () => { S.cust.q = q.value; S.cust.n = 40; isi(); };
  if (pp) pp.onclick = () => { S.dMine = false; bukaPerhatianGrup('mirip'); };
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'cuLagi') { S.cust.n += 100; isi(); return; }
    if (b.dataset.cugab) { gabungCustomer(g(b.dataset.cugab)); return; }
    const [id, i] = (b.dataset.cupis || b.dataset.cuing || '').split('|'), x = g(id); if (!x) return;
    const t = x.tu[+i], p = { CustID: id, nama: t.tulis };
    if (b.dataset.cupis) kirimBaku('customer.pisah', p, id, r => `"${t.tulis}" dipisahkan dari ${x.c.Nama}, ${r.n} kontrak ikut pindah.`);
    else kirimBaku('customer.ingat', p, id, () => `Dicatat: "${t.tulis}" sama dengan ${x.c.Nama}.`);
  };
}
function gabungCustomer(g) {
  if (!g) return;
  const lain = S.cust.L.filter(x => x !== g).map(x => x.c), dekat = lain.map(c => [KD.skorMirip(c.NamaNorm, g.c.NamaNorm), c]).filter(x => x[0] >= 0.6).sort((a, b) => b[0] - a[0]).slice(0, 5).map(x => x[1]), op = L => L.map(c => `<option value="${esc(c.CustID)}">${esc(c.Nama)}</option>`).join('');
  modal('Gabungkan nama customer', `<p style="margin:0"><b>${esc(g.c.Nama)}</b> · ${g.kids.size} kontrak</p>
    <label class="of"><span>Sama dengan</span><select class="inp" id="mGab"><option value="">Pilih nama baku…</option>${dekat.length ? `<optgroup label="Paling mirip">${op(dekat)}</optgroup>` : ''}<optgroup label="Semua nama">${op(lain)}</optgroup></select></label>
    <div class="muted" style="font-size:13px">Semua kontraknya memakai nama yang dipilih, termasuk milik PIC lain. Diingat untuk kontrak baru, dan bisa dipisahkan lagi.</div>`,
    [{ l: 'Batal' }, { l: 'Gabungkan', pri: true, bhy: 1, fn: d => {
      const ke = d.querySelector('#mGab').value; if (!ke) { toast('Pilih nama bakunya dulu.', true); return false; }
      const nm = D.ref.customer.id[ke].Nama; kirimBaku('customer.gabung', { dari: g.c.CustID, ke }, g.c.CustID, r => `"${g.c.Nama}" digabungkan ke ${nm}, ${r.n} kontrak.`);
    } }]);
}
