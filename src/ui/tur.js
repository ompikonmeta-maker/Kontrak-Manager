/* v5.8.0 · Tur kenalan SKM: menyorot bagian layar asli satu per satu (Lewati / Kembali / Lanjut).
   Mesin dari demo tur-skm.html (konsep BAA.flow), ditambah langkah tanpa sasaran (kartu tengah) dan teks per role.
   Otomatis sekali per akun (tanda "tur" di pilihan tampilan akun, disimpan di server). Putar ulang: tombol Tur di menu kiri / menu Lainnya (HP).
   Selama tur seluruh layar tertutup lapisan #tur: klik & ketikan tidak sampai ke SKM, jadi data tidak berubah. */
const Tur = (() => {
  let aktif = false;
  const jeda = ms => new Promise(r => setTimeout(r, ms));
  const tampak = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const sasaran = b => [].concat((b.target && b.target()) || []).filter(tampak);
  const el = (tag, cls, isi) => { const e = document.createElement(tag); if (cls) e.className = cls; if (isi) e.textContent = isi; return e; };
  async function cari(b) {                       // tunggu halaman selesai dimuat
    if (!b.target) return [];
    for (let t = 0; t < (b.tunggu || 3000); t += 100) { const l = sasaran(b); if (l.length) return l; await jeda(100); }
    return [];
  }
  function kotak(l) {
    const p = 8, r = l.map(e => e.getBoundingClientRect());
    const x = Math.max(6, Math.min(...r.map(k => k.left)) - p), y = Math.max(6, Math.min(...r.map(k => k.top)) - p);
    const x2 = Math.min(innerWidth - 6, Math.max(...r.map(k => k.right)) + p), y2 = Math.min(innerHeight - 6, Math.max(...r.map(k => k.bottom)) + p);
    return { x, y, w: Math.max(0, x2 - x), h: Math.max(0, y2 - y) };
  }
  async function mulai({ bab, pulihkan, selesai }) {
    if (aktif) return 'sibuk';
    bab = bab.filter(b => !b.bila || b.bila());
    if (!bab.length) return 'kosong';
    aktif = true;
    const fokusLama = document.activeElement;
    const akar = el('div'), lubang = el('div', 'tur-lubang'), tip = el('div', 'tur-kartu'), no = el('div', 'tur-no'), jdl = el('h2'), teks = el('p'), aksi = el('div', 'tur-aksi');
    const lewati = el('button', '', 'Lewati'), mundur = el('button', '', 'Kembali'), maju = el('button', 'tur-maju', 'Lanjut');
    akar.id = 'tur'; jdl.id = 'turJudul'; teks.id = 'turTeks';
    tip.setAttribute('role', 'dialog'); tip.setAttribute('aria-modal', 'true');
    tip.setAttribute('aria-labelledby', 'turJudul'); tip.setAttribute('aria-describedby', 'turTeks');
    [lewati, mundur, maju].forEach(b => { b.type = 'button'; aksi.append(b); });
    tip.append(no, jdl, teks, aksi); akar.append(lubang, tip); document.body.append(akar);
    let pilih = null, batal = false;
    const jawab = v => { if (v === 'lewati') batal = true; if (pilih) { const p = pilih; pilih = null; p(v); } };
    lewati.onclick = () => jawab('lewati'); mundur.onclick = () => jawab(-1); maju.onclick = () => jawab(1);
    const tombol = e => {                        // ketikan tidak boleh bocor ke SKM di belakang
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); return jawab('lewati'); }
      if (e.key === 'ArrowRight') { e.preventDefault(); return jawab(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); return mundur.hidden ? null : jawab(-1); }
      if (e.key === 'Tab') {
        e.preventDefault(); const b = [lewati, mundur, maju].filter(x => !x.hidden), i = b.indexOf(document.activeElement);
        return b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
      }
      if (!akar.contains(e.target) || (e.key !== 'Enter' && e.key !== ' ')) { e.preventDefault(); if (e.key === 'Enter' || e.key === ' ') return; maju.focus({ preventScroll: true }); }
    };
    document.addEventListener('keydown', tombol, true);
    function pasang(l) {
      const W = innerWidth, H = innerHeight, tw = tip.offsetWidth, th = tip.offsetHeight, g = 16;
      if (!l.length) {                           // langkah tanpa sasaran: kartu di tengah, layar diredupkan penuh
        akar.classList.add('tur-tengah');
        tip.style.left = Math.max(10, (W - tw) / 2) + 'px'; tip.style.top = Math.max(10, (H - th) / 2) + 'px'; return;
      }
      akar.classList.remove('tur-tengah');
      const k = kotak(l);
      Object.assign(lubang.style, { left: k.x + 'px', top: k.y + 'px', width: k.w + 'px', height: k.h + 'px' });
      let x, y = k.y;
      if (k.x + k.w + g + tw < W - 10) x = k.x + k.w + g;
      else if (k.x - g - tw > 10) x = k.x - g - tw;
      else { x = k.x + k.w / 2 - tw / 2; y = k.y + k.h + g + th < H - 10 ? k.y + k.h + g : k.y - g - th; }
      tip.style.left = Math.max(10, Math.min(W - tw - 10, x)) + 'px';
      tip.style.top = Math.max(10, Math.min(H - th - 10, y)) + 'px';
    }
    let hasil = 'selesai', i = 0, arah = 1, terakhir = -1;
    try {
      while (i < bab.length) {
        const b = bab[i];
        tip.style.visibility = 'hidden';
        if (b.buka) await b.buka();
        let l = await cari(b);
        if (batal) { hasil = 'lewati'; break; }
        if (b.target && !l.length) {             // sasaran tidak ada (izin / layar HP): lewati bab ini
          i += arah;
          if (i < 0) { if (terakhir < 0) break; i = terakhir; arah = 1; }
          continue;
        }
        terakhir = i;
        if (l.length) l[0].scrollIntoView({ block: 'center', behavior: 'instant' });
        no.textContent = `${i + 1} dari ${bab.length}`; jdl.textContent = b.judul; teks.textContent = typeof b.teks === 'function' ? b.teks() : b.teks;
        mundur.hidden = i === 0; maju.textContent = i === bab.length - 1 ? 'Selesai' : 'Lanjut';
        pasang(l); tip.style.visibility = 'visible'; maju.focus({ preventScroll: true });
        const ikut = setInterval(() => { if (!b.target) return pasang([]); l = sasaran(b); if (l.length) pasang(l); }, 200);   // tata letak bisa bergeser
        const v = await new Promise(r => { pilih = r; });
        clearInterval(ikut);
        if (v === 'lewati') { hasil = 'lewati'; break; }
        arah = v; i = Math.max(0, i + v);
      }
    } catch (e) { console.error('tur', e); hasil = 'galat'; }
    document.removeEventListener('keydown', tombol, true);
    akar.remove();
    try { if (pulihkan) await pulihkan(); } catch (e) { console.error('tur', e); }
    aktif = false;
    if (fokusLama && fokusLama.isConnected) fokusLama.focus({ preventScroll: true });
    if (selesai) selesai(hasil);
    return hasil;
  }
  return { mulai, get aktif() { return aktif; } };
})();

/* ---- isi tur SKM ---- */
const $q = s => document.querySelector(s), $qa = s => [...document.querySelectorAll(s)];
async function turKe(p) { if (S.drawer) closeDrawer(true); if (S.page !== p) { go(p); await jeda_(400); } }
const jeda_ = ms => new Promise(r => setTimeout(r, ms));
async function turDetail() {
  await turKe('kontrak');
  for (let t = 0; t < 15 && !$q('#content tbody tr[data-k]'); t++) await jeda_(100);
  const tr = $q('#content tbody tr[data-k]'); if (!tr) return;
  if (S.drawer !== tr.dataset.k) { openDrawer(tr.dataset.k, [tr.dataset.k]); await jeda_(500); }
  const b = $q('#sheet-root .dbody'); if (b) b.scrollTop = 0;
}
const ubah = () => can('kontrak.update');
const adaKontrak = () => semuaKontrak().length > 0;   // v5.8.1: database kosong → langkah detail kontrak dilewati (dulu layar redup ±20 dtk tanpa kartu)
function babTur() {
  const nav = (h) => () => $qa(`[data-go="${h}"],[data-bgo="${h}"]`);
  const B = [
    { judul: 'Beranda', teks: 'Kondisi kontrak hari ini: berapa yang berjalan, yang berkendala, dan yang selesai. Klik angkanya untuk membuka daftarnya.', buka: () => turKe('beranda'), target: () => $q('.kpis') },
    { judul: 'Cari cepat', teks: 'Ketik nomor kontrak, SO/MI, atau nama pelanggan. Pintas: Ctrl K.', buka: () => turKe('beranda'), target: () => $q('#palBtn') },
    { judul: 'Daftar kontrak', teks: 'Semua kontrak ada di menu Kontrak. Klik satu baris untuk membuka detailnya.', buka: () => turKe('kontrak'), target: () => [$q('#content table')].filter(tampakEl).concat([$q('#content .kcards')].filter(tampakEl)) },
    { judul: 'Pindah tahap', teks: () => ubah() ? 'Klik tahap berikutnya untuk memindahkan kontrak. Tersimpan otomatis, tanpa tombol Simpan.' : 'Posisi kontrak di tahap BAST. Viewer hanya bisa melihat, tidak mengubah.', bila: adaKontrak, tunggu: 1500, buka: turDetail, target: () => { const l = $qa('#sheet-root .ost').filter(tampakEl); return l.length ? l : $qa('#sheet-root .ostm').slice(0, 1); } },
    { judul: 'Perlu Perhatian', teks: 'Daftar kerja harian. Kontrak hilang sendiri dari daftar saat sudah beres.', buka: () => turKe('beranda'), target: nav('perhatian') },
    { judul: 'Putar lagi kapan saja', teks: () => tampakEl($q('#turBtn')) ? 'Tombol Tur di menu kiri memutar tur ini lagi. Halaman lain punya satu kartu kecil waktu pertama kali dibuka.' : 'Tur ini bisa diputar lagi dari menu Lainnya › Tur kenalan SKM. Halaman lain punya satu kartu kecil waktu pertama kali dibuka.', buka: () => turKe('beranda'), target: () => $qa('#turBtn, [data-bgo="lain"]') }
  ];
  return B;
}
const tampakEl = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
var turDicoba = false;   // var: render() bisa terpanggil sebelum file ini dievaluasi
/** Mulai tur. manual = dari tombol (selalu jalan); otomatis = sekali per akun. */
async function turMulai(manual) {
  if (Tur.aktif || !S.me || S.me.wajibGanti) return;
  if (D.antre && D.antre.length) { toast('Tunggu penyimpanan selesai dulu, lalu putar tur.', true); return; }
  const asal = S.page, gulir = scrollY;
  document.querySelectorAll('.menu,.msheet').forEach(m => m.remove());
  await Tur.mulai({ bab: babTur(),
    pulihkan: async () => { if (S.drawer) closeDrawer(true); if (S.page !== asal) go(asal); await jeda_(200); scrollTo(0, gulir); },
    selesai: () => { if (S.ux.tur !== 2) uxSet('tur', 2); } });   // 2 = tur singkat v5.14.0 (1 = tur panjang lama)
}
/** Dipanggil setelah halaman tampil: tur otomatis sekali untuk akun yang belum pernah melihatnya. */
function turOtomatis() {
  if (turDicoba || !S.me || S.me.wajibGanti || S.ux.tur || S.page !== 'beranda') return;
  if (navigator.webdriver && !window.__SKM_TUR_TES) return;   // tes otomatis lama: tanpa tur (tes tur sendiri menyalakannya)
  turDicoba = true;
  setTimeout(() => turMulai(false), 900);
}

/* v5.14.0 (5E): halaman lain dikenalkan lewat satu kartu kecil, sekali saja, waktu pertama kali dibuka.
   Akun yang dulu sudah melihat tur panjang (tur = 1) tidak diganggu lagi. Antrean memakai banner "Mengerti" yang sudah ada. */
const KENAL = {
  upload: ['Upload Excel', 'Tambah banyak kontrak sekaligus. Unduh template, isi, lalu upload. Tidak ada yang tersimpan sebelum kamu menyetujui hasil ceknya.'],
  laporan: ['Laporan', 'Rekap per tahun, triwulan, atau bulan. Bisa dicetak dan diunduh ke Excel.'],
  gsheet: ['Sheet unit', 'SKM menulis status ke sheet unit lain. Cek saja dulu untuk melihat hasilnya, lalu Update untuk menulis.'],
  pengaturan: ['Tahap & aturan', 'Tahap dan batas umurnya, jenis kendala, referensi, dan nama customer (memisahkan atau menggabungkan nama yang mirip). Perubahan tersimpan otomatis dan berlaku untuk semua orang.']
};
function kartuKenal(page) {
  document.querySelectorAll('.kenal').forEach(e => e.remove());
  const x = KENAL[page]; if (!x || S.page !== page || !S.me || S.me.wajibGanti || Tur.aktif || S.ux.tur === 1 || S.ux['k:' + page] || !can((PAGES[page] || {}).izin)) return;
  if (navigator.webdriver && !window.__SKM_TUR_TES) return;
  const e = document.createElement('div'); e.className = 'kenal'; e.setAttribute('role', 'note');
  e.innerHTML = `<b>${esc(x[0])}</b><p>${esc(x[1])}</p><button type="button" class="btn sm ton">Mengerti</button>`; document.body.appendChild(e);
  e.querySelector('button').onclick = () => { uxSet('k:' + page, 1); e.remove(); };
  Gerak.g(e, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 350 });
}
