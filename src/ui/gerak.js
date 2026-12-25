/* ================= v5.14.0 · Gerak kecil di dalam SKM =================
   Semua lewat Web Animations API: tidak menahan klik, mati bila perangkat minta gerakan dikurangi. Tanpa kucing (kucing hanya di login & Ganti password). */
const Gerak = (() => {
const TENANG = REDUCED, PEGAS = 'cubic-bezier(.34,1.45,.64,1)', HALUS = 'cubic-bezier(.2,.8,.2,1)';
const acak = (a, b) => a + Math.random() * (b - a);
/** el.animate yang aman: tanpa el → diam; gerakan dikurangi → langsung ke keadaan akhir */
const g = (el, kf, o) => {
  o = typeof o === 'number' ? { duration: o } : Object.assign({}, o); if (TENANG) { o.duration = 1; o.delay = 0; }
  if (!el || !el.animate) return { finished: Promise.resolve(), cancel() {} };
  const sejak = o.sejak; delete o.sejak;
  const a = el.animate(kf, Object.assign({ fill: 'backwards', easing: HALUS }, o)); a.finished.catch(() => {});
  if (sejak && !TENANG) a.currentTime = Math.max(0, performance.now() - sejak);   // layar digambar ulang di tengah gerakan → lanjut, bukan mulai lagi
  return a;
};
const CEN = '<svg class="gcen" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.8l4.2 4.2 8.8-9.6" pathLength="1"/></svg>';
const centang = (el, o) => g(el && el.querySelector('.gcen path'), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], o);
/** angka bergulir: hanya digit yang berubah yang bergerak (naik bila bertambah, turun bila berkurang) */
function gulir(el, lama, baru, o = {}) {
  lama = String(lama); baru = String(baru); if (!el || lama === baru) return;
  if (TENANG || !el.animate) { el.textContent = baru; return; }
  const angka = s => +s.replace(/\D/g, ''), s = o.arah || (angka(baru) >= angka(lama) ? 1 : -1), n = Math.max(lama.length, baru.length), L = lama.padStart(n, '\u2007'), B = baru.padStart(n, '\u2007'), id = el._gulir = (el._gulir || 0) + 1;
  el.innerHTML = `<span class="gkw"><span class="gsr">${esc(baru)}</span>` + [...B].map((c, i) => `<span class="gk" aria-hidden="true"><i>${esc(c)}</i>${c === L[i] ? '' : `<i class="l">${esc(L[i])}</i>`}</span>`).join('') + '</span>';
  let akhir = null;
  el.querySelectorAll('.l').forEach((l, i) => {
    const w = { duration: o.lama || 420, delay: (o.tunda || 0) + i * 50, fill: 'both', sejak: o.sejak };
    g(l, [{ transform: 'translateY(0)' }, { transform: `translateY(${-100 * s}%)` }], w);
    akhir = g(l.previousElementSibling, [{ transform: `translateY(${100 * s}%)` }, { transform: 'translateY(0)' }], w);
  });
  const beres = () => { if (el._gulir === id) el.textContent = baru; };
  if (akhir) akhir.finished.then(beres, beres); else beres();
}
/** kertas warna: sekali semprot dari titik (x, y) layar, lalu jatuh dan hilang */
function kertas(x, y, n = 18) {
  if (TENANG) return;
  const W = ['var(--c2)', 'var(--hl)', '#FFC857', '#5FC9AA', '#8FA2F0'];
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'), a = acak(-Math.PI * .95, -Math.PI * .05), r = acak(40, 120), dx = Math.cos(a) * r, dy = Math.sin(a) * r * .8, q = acak(-360, 360);
    e.className = 'gkertas'; e.style.cssText = `left:${x}px;top:${y}px;background:${W[i % 5]}`; document.body.appendChild(e);
    const buang = () => e.remove();
    g(e, [{ opacity: 1, transform: 'translate(-50%,-50%) scale(.4)' }, { opacity: 1, transform: `translate(${dx}px,${dy}px) rotate(${q * .5}deg)`, offset: .32, easing: 'cubic-bezier(.3,0,.8,.6)' }, { opacity: 0, transform: `translate(${dx * 1.35}px,${dy + acak(90, 150)}px) rotate(${q}deg)` }], { duration: acak(850, 1250), easing: 'cubic-bezier(.1,.7,.3,1)' }).finished.then(buang, buang);
  }
}
const masuk = (el, o) => g(el, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], Object.assign({ duration: 300 }, o));
const jam = d => pad2(d.getHours()) + ':' + pad2(d.getMinutes());
return { TENANG, PEGAS, HALUS, g, CEN, centang, gulir, kertas, masuk, jam };
})();
