/* ================= Contoh animasi di dalam SKM (tab 4) =================
   Tiap contoh = potongan layar SKM yang benar-benar bisa diklik. Semua lewat Web Animations API: tidak menahan klik, mati bila perangkat minta gerakan dikurangi.
   Tanpa kucing (permintaan pengguna rev 2); kucing hanya di halaman login. */
const CONTOH = (() => {
const TENANG = REDUCED, PEGAS = 'cubic-bezier(.34,1.45,.64,1)', HALUS = 'cubic-bezier(.2,.8,.2,1)';
const tunggu = ms => new Promise(r => setTimeout(r, TENANG ? Math.min(ms, 20) : ms)), acak = (a, b) => a + Math.random() * (b - a);
const g = (el, kf, o) => { o = typeof o === 'number' ? { duration: o } : { ...o }; if (TENANG) { o.duration = 1; o.delay = 0; } return el.animate(kf, { fill: 'both', easing: HALUS, ...o }); };
const CEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.8l4.2 4.2 8.8-9.6" pathLength="1"/></svg>';
const gambarCentang = (svg, o) => g(svg.querySelector('path'), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], o);
/* angka bergulir: digit yang berubah saja yang bergerak (naik bila bertambah, turun bila berkurang) */
function gulir(el, baru, o = {}) {
  const lama = (el.dataset.v || el.textContent).trim(); baru = String(baru); if (lama === baru) return; el.dataset.v = baru; el.setAttribute('aria-label', baru);
  const naik = +baru.replace(/\D/g, '') >= +lama.replace(/\D/g, ''), n = Math.max(lama.length, baru.length), L = lama.padStart(n, '\u2007'), B = baru.padStart(n, '\u2007');
  el.innerHTML = [...B].map((c, i) => `<span class="gk" aria-hidden="true"><i>${c}</i>${c === L[i] ? '' : `<i class="l">${L[i]}</i>`}</span>`).join('');
  let akhir; el.querySelectorAll('.l').forEach((l, i) => { const w = { duration: o.lama || 420, delay: (o.tunda || 0) + i * 50 }, s = naik ? 1 : -1; g(l, [{ transform: 'translateY(0)' }, { transform: `translateY(${-100 * s}%)` }], w); akhir = g(l.previousElementSibling, [{ transform: `translateY(${100 * s}%)` }, { transform: 'translateY(0)' }], w); });
  if (akhir) akhir.finished.then(() => { if (el.dataset.v === baru) el.textContent = baru; }, () => {});
}
/* bilah kertas kecil: sekali semprot dari satu titik, lalu jatuh */
function kertas(wadah, x, y, n = 16) {
  if (TENANG) return; const W = ['var(--c2)', 'var(--hl)', '#FFC857', '#5FC9AA', '#8FA2F0'];
  for (let i = 0; i < n; i++) { const e = document.createElement('i'), a = acak(-Math.PI * .95, -Math.PI * .05), r = acak(34, 92), dx = Math.cos(a) * r, dy = Math.sin(a) * r * .8, q = acak(-360, 360); e.className = 'd-kft'; e.style.cssText = `left:${x}px;top:${y}px;background:${W[i % 5]}`; wadah.appendChild(e);
    g(e, [{ opacity: 1, transform: 'translate(-50%,-50%) scale(.4)' }, { opacity: 1, transform: `translate(${dx}px,${dy}px) rotate(${q * .5}deg)`, offset: .32, easing: 'cubic-bezier(.3,0,.8,.6)' }, { opacity: 0, transform: `translate(${dx * 1.35}px,${dy + acak(80, 130)}px) rotate(${q}deg)` }], { duration: acak(850, 1250), easing: 'cubic-bezier(.1,.7,.3,1)' }).finished.then(() => e.remove(), () => e.remove()); }
}
const jamKini = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

/* ---------- 4A ---------- */
const TAHAP = ['Kompulir Eviden', 'Drafting Dokumen', 'Draft Review Customer', 'Sirkulir Dokumen', 'BAST Done', 'Takeout'];
const A4 = { id: '4A', t: 'Tahap bergeser', saran: 1, lama: '0,8 detik',
  kapan: 'Klik lingkaran tahap berikutnya di detail kontrak.', skg: 'Tampilan langsung berganti, tidak kelihatan apa yang berubah.', guna: 'Mata langsung tahu: tahap mana selesai, sekarang di mana, umur mulai dari 0 lagi.',
  html: () => `<div class="sk"><div class="d-atas"><b>BAST 1</b><span class="pil">OPEN</span><span class="pil wr j d-hari"><span class="gl">12</span>&nbsp;hari</span><span class="mu d-kc">di tahap ini</span></div>
   <ol class="d-lk">${TAHAP.map((n, i) => `<li class="${i < 2 ? 'ok' : i === 2 ? 'kini' : i === 3 ? 'bisa' : ''}"><i class="d-ln"><u></u></i><button type="button" class="d-bl" aria-label="${n}">${CEN}<b>${i === 5 ? '…' : i + 1}</b></button><em>${n}</em></li>`).join('')}</ol>
   <div class="d-ak"><button type="button" class="bt c2 kecil" data-g>Pindah ke ${TAHAP[3]}</button></div></div>`,
  pasang(el) {
    const li = [...el.querySelectorAll('.d-lk li')], bt = el.querySelector('[data-g]'), pil = el.querySelector('.d-hari');
    const maju = () => { const k = li.findIndex(x => x.classList.contains('kini')); if (k >= 4) return;
      const a = li[k], b = li[k + 1]; a.className = 'ok'; b.className = 'kini'; if (k + 2 < 5) li[k + 2].classList.add('bisa');
      g(a.querySelector('.d-bl'), [{ transform: 'scale(.78)' }, { transform: 'scale(1.18)', offset: .5 }, { transform: 'scale(1)' }], 380); gambarCentang(a, { duration: 260, delay: 90 });
      g(b.querySelector('u'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 340, delay: 190, easing: 'cubic-bezier(.5,0,.2,1)' });
      g(b.querySelector('.d-bl'), [{ transform: 'scale(1)', boxShadow: '0 0 0 0 transparent', borderColor: 'var(--line2)', color: 'var(--mute)' }, { transform: 'scale(1.2)', offset: .5 }, { transform: 'scale(1)', boxShadow: '0 0 0 5px var(--c2soft)', borderColor: 'var(--c2)', color: 'var(--c2)' }], { duration: 340, delay: 460 });
      gulir(pil.firstElementChild, 0, { tunda: 420, lama: 360 }); setTimeout(() => { pil.classList.remove('wr'); pil.classList.add('ok'); }, TENANG ? 0 : 600);
      if (k + 1 < 4) bt.textContent = 'Pindah ke ' + TAHAP[k + 2]; else { bt.textContent = 'BAST Done tercapai'; bt.disabled = true; } };
    bt.onclick = maju; li.forEach(x => { x.querySelector('button').onclick = () => { if (x.classList.contains('bisa')) maju(); }; }); return maju;
  } };

/* ---------- 4B ---------- */
const B4 = { id: '4B', t: 'Kontrak selesai dicap CLOSE', saran: 1, lama: '0,8 detik, klik tetap jalan',
  kapan: 'Tanggal Sertim AR disimpan, kontrak jadi CLOSE.', skg: 'Hanya pesan kecil di bawah layar.', guna: 'Penutupan kontrak terasa seperti hasil kerja, bukan sekadar isi tanggal. Banyak kontrak sekaligus = cukup sekali.',
  html: () => `<div class="d-kpl"><small>K.TEL.1298/HK.810/DES-00/2026</small><b>PT Semen Gresik</b><span class="pil c2" data-st>OPEN</span></div>
   <div class="d-bwh"><div class="sk"><div class="d-atas"><b>BAST 1</b><span class="pil c2">BAST Done</span></div><div class="brs" style="margin-top:20px"><span class="mu">Tanggal Sertim AR</span><b>25 Des 2026</b></div><div class="d-hs">Selesai dalam 43 hari</div><button type="button" class="bt ac kecil" data-g>Simpan tanggal Sertim AR</button><span class="d-cap">CLOSE</span></div></div>`,
  pasang(el) {
    const kartu = el.querySelector('.sk'), cap = el.querySelector('.d-cap'), st = el.querySelector('[data-st]'), bt = el.querySelector('[data-g]'), hs = el.querySelector('.d-hs'); let jalan = false;
    const main = async () => { if (jalan) return; jalan = true; bt.disabled = true; bt.textContent = 'Tersimpan'; await tunggu(160);
      g(cap, [{ opacity: 0, transform: 'rotate(-9deg) scale(1.55)' }, { opacity: 1, transform: 'rotate(-9deg) scale(.95)', offset: .6 }, { opacity: 1, transform: 'rotate(-9deg) scale(1)' }], 200); await tunggu(110);
      g(kartu, [{ transform: 'none' }, { transform: 'translateY(4px) rotate(.25deg)' }, { transform: 'translateY(-1px)' }, { transform: 'none' }], { duration: 210, easing: 'ease-out' });
      g(st, [{ transform: 'rotateX(0)' }, { transform: 'rotateX(90deg)' }, { transform: 'rotateX(0)' }], 260); setTimeout(() => { st.textContent = 'CLOSE'; st.className = 'pil ok'; }, TENANG ? 0 : 130);
      const r = kartu.getBoundingClientRect(), c = cap.getBoundingClientRect(); kertas(kartu, c.left - r.left + c.width / 2, c.top - r.top + 6, 18); g(hs, [{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 140 }); };
    bt.onclick = main; return main;
  } };

/* ---------- 4C ---------- */
const C4 = { id: '4C', t: 'Perlu Perhatian habis satu-satu', saran: 1, lama: '0,5 detik tiap baris',
  kapan: 'Masalah satu kontrak sudah beres, atau semuanya sudah beres. Tombol "Bereskan" hanya ada di contoh ini.', skg: 'Baris hilang begitu saja. Kalau kosong: tulisan "Semua beres."', guna: 'Terasa berkurang. Kalau sudah 0, centang besar: tidak perlu mencari-cari lagi.',
  html: () => `<div class="sk"><div class="d-atas"><b>BAST lewat batas umur di tahap</b><span class="pil cr" style="min-width:26px;justify-content:center"><span class="gl">3</span></span></div><div data-d>
   ${[['K.TEL.1228/HK.810/DES-04/2026', 'PT Kereta Cepat Jawa', 36], ['K.TEL.1256/HK.810/DES-01/2026', 'Bank Jateng', 33], ['SPK-0117/TSAT/2026', 'Dinas Kominfo Jateng', 17]].map(([n, c, h]) => `<div class="d-br"><div class="d-br-i"><div>${n}<b>${c}</b>Di BAST Done sudah ${h} hari</div><button type="button" class="bt kecil">Bereskan</button></div></div>`).join('')}</div></div>`,
  pasang(el, H) {
    const d = el.querySelector('[data-d]'), n = el.querySelector('.gl'); let sisa = 3;
    const beres = async b => { if (b.dataset.x) return; b.dataset.x = 1; const i = b.querySelector('.d-br-i'), t = b.querySelector('button'); i.classList.add('ok'); t.disabled = true; t.innerHTML = CEN.replace('<svg', '<svg style="width:20px;height:20px;stroke:var(--ok);stroke-width:3;stroke-dasharray:1"'); gambarCentang(t, 240);
      gulir(n, --sisa, { tunda: 160 }); await tunggu(330); g(i, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(34px)', opacity: 0 }], 240); const h = b.offsetHeight; b.style.overflow = 'hidden'; await g(b, [{ height: h + 'px' }, { height: '0px' }], { duration: 280, delay: 90 }).finished.catch(() => {}); b.remove(); if (!d.querySelector('.d-br')) habis(); };
    const habis = () => { n.parentElement.className = 'pil ok'; d.innerHTML = `<div class="d-hbs"><i class="d-bd ok">${CEN}</i><b>Semua beres</b><span class="mu">Tidak ada kontrak yang lewat batas.</span></div>`; const w = d.firstElementChild; g(w, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: PEGAS }); gambarCentang(w, { duration: 380, delay: 200 }); };
    d.querySelectorAll('.d-br').forEach(b => { b.querySelector('button').onclick = () => beres(b); });
    return async () => { for (const b of [...d.querySelectorAll('.d-br')]) { if (!H.hidup()) return; await beres(b); await tunggu(160); } };
  } };

/* ---------- 4D ---------- */
const SH = [['K.TEL.1228/HK.810', 'FF', 'BAST DONE 19/11/2026'], ['SPK-0117/TSAT', 'SO-FF', 'Drafting Dokumen', 2, 'BAST DONE 17/12/2026'], ['K.TEL.1298/HK.810', 'FF', 'Sirkulir Dokumen'], ['SPK-0234/TSAT', '(kosong)', 'Sirkulir Dokumen', 1, 'SO-FF']];
const D4 = { id: '4D', t: 'Data jalan ke sheet unit', saran: 1, lama: 'Selama menunggu server',
  kapan: 'Tombol Cek saja dan Update di Sheet unit.', skg: 'Roda putar dan tulisan.', guna: 'Bedanya kelihatan: Cek saja hanya menyinari, Update benar-benar mengisi sel.',
  html: () => `<div class="d-ds"><div class="d-dr">${logo('var(--bg)')}<div data-t><b>Mansol</b> · tab Data Mansol</div></div><div class="d-sh"><div><span>No. kontrak</span><span>UIC</span><span>UPDATE SI</span></div>${SH.map(r => `<div><span>${r[0]}</span><span>${r[1]}</span><span>${r[2]}</span></div>`).join('')}<i class="d-spu"></i></div><div class="d-ak" style="margin:0"><button type="button" class="bt kecil" data-c>Cek saja</button><button type="button" class="bt ac kecil" data-u>Update</button></div></div>`,
  pasang(el) {
    const w = el.querySelector('.d-ds'), sh = el.querySelector('.d-sh'), t = el.querySelector('[data-t]'), sp = el.querySelector('.d-spu'), lg = el.querySelector('.logo'), c = el.querySelector('[data-c]'), u = el.querySelector('[data-u]'), br = [...sh.children].slice(1), beda = SH.map((r, i) => r[3] ? { s: br[i].children[r[3]], v: r[4] } : null).filter(Boolean); let sibuk = false, sudah = false;
    const kunci = v => { sibuk = v; c.disabled = u.disabled = v; };
    const cek = async () => { if (sibuk) return; kunci(true); t.innerHTML = 'Mengecek <b>4 baris</b>, belum menulis apa pun…'; const H0 = sh.offsetHeight, L = 1150; g(sp, [{ opacity: 1, transform: 'translateY(-40px)' }, { opacity: 1, transform: `translateY(${H0 - 20}px)`, offset: .92 }, { opacity: 0, transform: `translateY(${H0}px)` }], { duration: L, easing: 'linear' });
      if (!sudah) for (const b of beda) setTimeout(() => { b.s.classList.add('beda'); g(b.s, [{ filter: 'brightness(1.35)' }, { filter: 'none' }], 380); }, TENANG ? 0 : L * (b.s.parentElement.offsetTop + 24) / (H0 + 20)); await tunggu(L + 60); t.innerHTML = sudah ? '<b>Sudah sama semua.</b>' : '<b>2 sel berbeda.</b> Belum ada yang ditulis.'; kunci(false); };
    const tulis = async () => { if (sibuk) return; if (sudah) { t.innerHTML = '<b>Tidak ada yang perlu ditulis.</b>'; return; } kunci(true); let n = 0; t.innerHTML = 'Menulis <b><span class="gl">0</span> dari 2</b> sel…'; const q = w.getBoundingClientRect(), a = lg.getBoundingClientRect(), x0 = a.left - q.left + a.width / 2 - 7, y0 = a.top - q.top + a.height / 2 - 7;
      g(lg, [{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }], 360);
      await Promise.all(beda.map(async (b, i) => { await tunggu(120 + i * 330); const s = b.s.getBoundingClientRect(), x1 = s.left - q.left + s.width / 2 - 7, y1 = s.top - q.top + s.height / 2 - 7, e = document.createElement('i'); e.className = 'd-pkt'; w.appendChild(e);
        await g(e, [{ opacity: 0, transform: `translate(${x0}px,${y0}px) scale(.4)` }, { opacity: 1, transform: `translate(${x0 + (x1 - x0) * .22}px,${y0 + (y1 - y0) * .04}px) scale(1.1)`, offset: .25 }, { opacity: 1, transform: `translate(${x0 + (x1 - x0) * .74}px,${y0 + (y1 - y0) * .42}px) scale(1)`, offset: .66 }, { opacity: 1, transform: `translate(${x1}px,${y1}px) scale(.8)` }], { duration: 560, easing: 'cubic-bezier(.45,0,.4,1)' }).finished.catch(() => {}); e.remove();
        b.s.textContent = b.v; b.s.className = 'isi'; g(b.s, [{ transform: 'scale(1.07)', filter: 'brightness(1.25)' }, { transform: 'none', filter: 'none' }], { duration: 420, easing: PEGAS }); const m = t.querySelector('.gl'); if (m) gulir(m, ++n, { lama: 240 }); }));
      await tunggu(420); sudah = true; t.innerHTML = `<b>2 sel ditulis.</b> Terakhir ditulis hari ini ${jamKini()}`; kunci(false); };
    c.onclick = cek; u.onclick = tulis; return async () => { await cek(); await tunggu(700); await tulis(); };
  } };

/* ---------- 4G ---------- */
const G4 = { id: '4G', t: 'Tanda tersimpan di tempatnya', saran: 1, lama: '0,4 detik',
  kapan: 'Semua isian yang tersimpan otomatis di detail kontrak.', skg: 'Pesan kecil di bawah layar, jauh dari isian yang diketik.', guna: 'Jawaban ada di tempat mata melihat. Tidak perlu menebak "ini sudah tersimpan belum?"',
  html: () => `<div class="sk d-fd"><div class="d-fd-a"><label for="d4g">Update detil</label><span class="d-st" data-s>Tersimpan otomatis</span></div><textarea class="d-in" id="d4g" data-i autocomplete="off">Draft sudah dikirim ke customer</textarea><p class="kc-s" style="margin-top:8px">Coba ketik sesuatu, lalu berhenti sebentar.</p></div>`,
  pasang(el, H) {
    const i = el.querySelector('[data-i]'), s = el.querySelector('[data-s]'); let t = 0;
    const simpan = async () => { s.className = 'd-st'; s.innerHTML = 'Menyimpan <span class="d-tt"><i></i><i></i><i></i></span>'; await tunggu(620); if (!H.hidup()) return; s.className = 'd-st ok'; s.innerHTML = CEN + 'Tersimpan ' + jamKini(); gambarCentang(s, 280); g(i, [{ borderColor: 'var(--ok)', boxShadow: '0 0 0 0 color-mix(in srgb,var(--ok) 55%,transparent)' }, { borderColor: 'var(--ok)', boxShadow: '0 0 0 7px transparent', offset: .7 }, { borderColor: 'var(--line2)', boxShadow: '0 0 0 0 transparent' }], { duration: 700, fill: 'none' }); };
    i.oninput = () => { clearTimeout(t); s.className = 'd-st'; s.textContent = 'Mengetik…'; t = setTimeout(simpan, 700); };
    return async () => { for (const h of ', menunggu tanda tangan') { if (!H.hidup() || document.activeElement === i) return; i.value += h; await tunggu(34); } await simpan(); };
  } };

/* ---------- 4I ---------- */
const KP = [['Kontrak OPEN', 56, 54, 1], ['Kendala aktif', 5, 6, 0], ['Close bulan ini', 10, 12, 1]];
const I4 = { id: '4I', t: 'Angka bergulir saat data baru', saran: 1, lama: '0,5 detik',
  kapan: 'Beranda, setelah data diperbarui.', skg: 'Angka langsung berganti, tidak ketahuan mana yang berubah.', guna: 'Yang berubah saja yang bergerak, plus selisihnya. Hijau = kabar baik, merah = perlu dilihat.',
  html: () => `<div class="d-kp">${KP.map(k => `<div><small>${k[0]}</small><b>${k[1]}</b><em></em></div>`).join('')}</div><div class="d-ak"><button type="button" class="bt c2 kecil" data-g>Perbarui data</button></div>`,
  pasang(el) {
    const k = [...el.querySelectorAll('.d-kp>div')]; let x = 0, t = 0; const main = () => { x ^= 1; clearTimeout(t); KP.forEach((d, i) => { const b = k[i].children[1], e = k[i].children[2], a = d[x ? 1 : 2], c = d[x ? 2 : 1], s = c - a, baik = (s > 0) === (d[0] === 'Close bulan ini'); gulir(b, c, { tunda: i * 90 }); e.textContent = (s > 0 ? '+' : '−') + Math.abs(s); e.className = baik ? 'n' : 'b'; g(e, [{ opacity: 0, transform: 'translateY(7px) scale(.7)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 330 + i * 90, easing: PEGAS }); }); t = setTimeout(() => k.forEach(q => g(q.children[2], [{ opacity: 1 }, { opacity: 0 }], 500)), 4200); };
    el.querySelector('[data-g]').onclick = main; return main;
  } };

/* ---------- 4J ---------- */
const KACA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
const J4 = { id: '4J', t: 'Daftar kosong yang menolong', saran: 1, lama: '0,3 detik, lalu diam',
  kapan: 'Pencarian atau filter tidak menemukan apa-apa.', skg: '"Tidak ada kontrak yang cocok. Coba hapus filter."', guna: 'Menyebut apa yang dicari, dan tombol jalan keluarnya langsung ada.',
  html: () => `<div class="sk"><div class="d-cr">${KACA}<span data-c>SPK-9999</span></div><div data-d></div></div>`,
  pasang(el, H) {
    const c = el.querySelector('[data-c]'), d = el.querySelector('[data-d]'); let ada = false;
    const kosong = () => { ada = false; c.textContent = 'SPK-9999'; c.className = ''; d.innerHTML = `<div class="d-ks"><i class="d-bd">${KACA}</i><b>Tidak ada kontrak bernomor SPK-9999</b><span>Mungkin salah ketik, atau sudah masuk arsip.</span><div class="d-ak"><button type="button" class="bt c2 kecil" data-h>Hapus pencarian</button><button type="button" class="bt kecil" data-h>Cari di arsip</button></div></div>`; g(d.firstElementChild, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 300); d.querySelectorAll('[data-h]').forEach(b => { b.onclick = isi; }); };
    const isi = () => { if (ada) return; ada = true; c.textContent = 'Cari nomor, SO/MI, pelanggan'; c.className = 'mu'; d.innerHTML = `<div class="d-ls">${[['K.TEL.1228/HK.810/DES-04/2026', 'PT Kereta Cepat Jawa', 'BAST Done'], ['K.TEL.1256/HK.810/DES-01/2026', 'Bank Jateng', 'Drafting Dokumen'], ['SPK-0117/TSAT/2026', 'Dinas Kominfo Jateng', 'BAST Done']].map(r => `<div><div><b>${r[0]}</b>${r[1]}</div><span class="pil c2">${r[2]}</span></div>`).join('')}</div>`; [...d.firstElementChild.children].forEach((e, i) => g(e, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay: i * 55 })); };
    kosong(); return null;
  } };

const DAFTAR = [A4, B4, C4, D4, G4, I4, J4];
/** pasang satu contoh ke wadah; mengembalikan { ulang(main) } */
function hidupkan(w, c) {
  let sesi = 0, jam = [];
  const ulang = main => { const s = ++sesi; jam.forEach(clearInterval); jam = []; w.innerHTML = c.html(); const m = c.pasang(w, { hidup: () => s === sesi && w.isConnected, jam: (f, ms) => { jam.push(setInterval(() => { if (!document.hidden && w.offsetParent) f(); }, ms)); } }); if (main && m) setTimeout(() => { if (s === sesi) m(); }, 260); };
  ulang(false); return { ulang };
}
return { DAFTAR, hidupkan, TENANG, gulir, g };
})();
