/* Pemandangan piknik + tingkah empat burung (canvas 2D). Latar digambar sekali per ukuran; tiap bingkai hanya awan, ranting, rumput, dan burung. */
const PentasPiknik = (() => {
  const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), P = a => a[Math.random() * a.length | 0], mix = (a, b, f) => a + (b - a) * f, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), halus = f => f * f * (3 - 2 * f);
  const LANGIT = {
    pagi: { a: '#7CC9EC', b: '#FFF0C9', mat: [.60, .40, '#FFF3B8'], g1: '#A9CFE0', g2: '#8CC6B4', g3: '#6DB58A', padi: ['#8FCB74', '#74B963', '#A6D883'], rumput: ['#6FBF5A', '#3F9A4B'], lapis: 'rgba(255,214,120,.10)' },
    siang: { a: '#3FA9E6', b: '#D6F1FB', mat: [.66, .20, '#FFF6CF'], g1: '#9CC4E0', g2: '#7FC0AE', g3: '#5FAF7D', padi: ['#86CB68', '#68B757', '#9EDA78'], rumput: ['#63BE52', '#339145'], lapis: null },
    sore: { a: '#F2835C', b: '#FFE1A1', mat: [.62, .47, '#FFF0B0'], g1: '#C79AA8', g2: '#A88E8C', g3: '#7F9569', padi: ['#B7B75A', '#96A24D', '#CFC76A'], rumput: ['#8FA94A', '#567F3B'], lapis: 'rgba(255,140,60,.14)' }
  };
  const waktuKini = () => { const j = new Date().getHours(); return j < 10 ? 'pagi' : j < 16 ? 'siang' : 'sore'; };

  function buka(wadah, opt) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), bg = document.createElement('canvas'), lg = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; wadah.prepend(cv);
    let W = 0, H = 0, A = 0, u = 1, bu = 1, hp = false, S = 1, waktu = opt.waktu || waktuKini(), hidup = true, raf = 0, jeda = false, last = 0, T = 0, tempat = [], dahan = null, kain = null, suasana = 'diam', lihatK = null, nyanyiLagi = 1.2, remah = [], catat = [], daun = [], ranting = [], bilah = [], awan = [], uap = 0, biasa = false;
    const tenang = !!opt.tenang;

    /* ---------- latar ---------- */
    const acak = s => () => (s = s * 16807 % 2147483647) / 2147483647;
    const dahanXY = t => { const [a, b, d, e] = dahan, m = 1 - t; return [m * m * m * a[0] + 3 * m * m * t * b[0] + 3 * m * t * t * d[0] + t * t * t * e[0], m * m * m * a[1] + 3 * m * m * t * b[1] + 3 * m * t * t * d[1] + t * t * t * e[1]]; };
    const kainXY = (s, t) => { const [a, b, d, e] = kain, k = Math.pow(t, 1.25); const x0 = mix(a[0], e[0], k), x1 = mix(b[0], d[0], k), y0 = mix(a[1], e[1], k), y1 = mix(b[1], d[1], k); return [mix(x0, x1, s), mix(y0, y1, s) + Math.sin(s * 9 + t * 4) * 3 * u * t]; };
    function bukit(g, y, amp, f, fase, warna) { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, y + Math.sin(x / W * f + fase) * amp + Math.sin(x / W * f * 2.3 + fase * 2) * amp * .35); g.lineTo(W, H); g.closePath(); g.fillStyle = warna; g.fill(); }
    function lembar(g, x, y, r, a, warna, urat) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(-r * .1, -r * .62, r, 0); g.quadraticCurveTo(-r * .1, r * .62, -r, 0); g.fillStyle = warna; g.fill(); if (urat) { g.strokeStyle = 'rgba(255,255,255,.20)'; g.lineWidth = Math.max(.7, r * .06); g.beginPath(); g.moveTo(-r * .8, 0); g.lineTo(r * .7, 0); g.stroke(); } g.restore(); }
    function latar() {
      let g = lg.getContext('2d'); lg.width = W * S; lg.height = H * S; const L = LANGIT[waktu], r = acak(41); g.setTransform(S, 0, 0, S, 0, 0);
      let gr = g.createLinearGradient(0, 0, 0, H * .72); gr.addColorStop(0, L.a); gr.addColorStop(1, L.b); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      const mx = hp ? W * .80 : A * L.mat[0] + W * .02, my = H * L.mat[1]; for (const [k, a] of [[3.6, .10], [2.5, .16], [1.65, .26], [1, 1]]) { g.globalAlpha = a; g.fillStyle = L.mat[2]; g.beginPath(); g.arc(mx, my, 40 * u * k, 0, TAU); g.fill(); } g.globalAlpha = 1;
      if (L.lapis) { g.fillStyle = L.lapis; g.fillRect(0, 0, W, H); }
      // lapis depan (gunung sampai pohon) terpisah, supaya awan lewat di belakang gunung dan daun
      g = bg.getContext('2d'); bg.width = W * S; bg.height = H * S; g.setTransform(S, 0, 0, S, 0, 0);
      // gunung kembar
      const gn = (x, y, w, h, w1) => { g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w * .45, y - h * .28, x - w * .22, y - h * .86, x - w * .07, y - h); g.quadraticCurveTo(x, y - h * .95, x + w * .08, y - h * .985); g.bezierCurveTo(x + w * .24, y - h * .82, x + w * .5, y - h * .26, x + w, y); g.closePath(); g.fillStyle = w1; g.fill(); g.save(); g.clip(); g.beginPath(); g.moveTo(x, y - h); g.bezierCurveTo(x + w * .02, y - h * .6, x - w * .10, y - h * .3, x + w * .06, y); g.lineTo(x + w, y); g.lineTo(x + w, y - h); g.fillStyle = 'rgba(30,60,90,.09)'; g.fill(); g.restore(); };
      gn(W * (hp ? .22 : .66), H * .64, W * .34, H * .30, L.g1); gn(W * (hp ? .62 : .90), H * .64, W * .36, H * .38, L.g1);
      bukit(g, H * .585, H * .022, 7, .6, L.g2); bukit(g, H * .625, H * .02, 9, 2.4, L.g3);
      // sawah bertingkat
      for (let i = 0; i < 6; i++) { const y = H * (.655 + i * .022), am = H * .010; bukit(g, y, am, 5 + i * .3, 1.1 + i * .25, L.padi[i % 3]); g.beginPath(); for (let x = 0; x <= W + 8; x += 8) { const yy = y + Math.sin(x / W * (5 + i * .3) + 1.1 + i * .25) * am + Math.sin(x / W * (5 + i * .3) * 2.3 + 2.2 + i * .5) * am * .35; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.strokeStyle = 'rgba(255,255,230,.34)'; g.lineWidth = 1.4 * u + .4; g.stroke(); }
      // pondok kecil dan pohon kelapa di kejauhan
      const px = hp ? W * .53 : A * .72, py = H * .672, s = 24 * u + 5; g.fillStyle = '#F6E3BD'; g.fillRect(px - s * .5, py - s * .5, s, s * .55); g.fillStyle = '#7B4A33'; g.fillRect(px - s * .12, py - s * .32, s * .24, s * .37); g.fillStyle = '#B5533C'; g.beginPath(); g.moveTo(px - s * .78, py - s * .46); g.lineTo(px - s * .34, py - s * .98); g.lineTo(px + s * .34, py - s * .98); g.lineTo(px + s * .78, py - s * .46); g.fill();
      for (const [dx, h, b] of [[1.5, 2.2, .3], [2.1, 1.75, -.2]]) { const x = px + dx * s; g.strokeStyle = '#7A5B40'; g.lineWidth = s * .10; g.beginPath(); g.moveTo(x, py + 2); g.quadraticCurveTo(x + b * s * .2, py - h * s * .5, x + b * s, py - h * s); g.stroke(); for (let i = 0; i < 7; i++) { const a = -Math.PI * (.02 + i / 6 * .96), tx = x + b * s, ty = py - h * s; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * s * .5, ty + Math.sin(a) * s * .5 - s * .12, tx + Math.cos(a) * s * .82, ty + Math.sin(a) * s * .42 + s * .22); g.strokeStyle = L.rumput[1]; g.lineWidth = s * .12; g.stroke(); } }
      // padang rumput depan
      gr = g.createLinearGradient(0, H * .76, 0, H); gr.addColorStop(0, L.rumput[0]); gr.addColorStop(1, L.rumput[1]); bukit(g, H * .782, H * .010, 6, 4, gr);
      for (let i = 0; i < 150; i++) { const x = r() * W, y = H * (.80 + r() * .2), k = .5 + (y / H - .8) * 5; g.strokeStyle = r() < .5 ? 'rgba(255,255,220,.22)' : 'rgba(20,70,40,.20)'; g.lineWidth = 1.5 * k * u + .4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 * k * u, y - 9 * k * u); g.stroke(); }
      for (let i = 0; i < (hp ? 16 : 44); i++) { const x = r() * W, y = H * (.81 + r() * .18), k = (1.6 + (y / H - .8) * 11) * (u * .8 + .2); g.fillStyle = ['#FFFFFF', '#FFD84D', '#FF9FB2'][r() * 3 | 0]; for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(x + Math.cos(j * 1.257) * k, y + Math.sin(j * 1.257) * k * .7, k * .62, 0, TAU); g.fill(); } g.fillStyle = '#E88F1E'; g.beginPath(); g.arc(x, y, k * .5, 0, TAU); g.fill(); }
      gambarKain(g); barang(g); pohon(g, r); if (L.lapis) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = L.lapis; g.fillRect(0, 0, W, H); }
    }
    function gambarKain(g) {
      const N = 14, M = 8, tepi = (dy) => { g.beginPath(); for (let i = 0; i <= 20; i++) { const p = kainXY(i / 20, 0); i ? g.lineTo(p[0], p[1] + dy) : g.moveTo(p[0], p[1] + dy); } for (let i = 0; i <= 8; i++) { const p = kainXY(1, i / 8); g.lineTo(p[0], p[1] + dy); } for (let i = 20; i >= 0; i--) { const p = kainXY(i / 20, 1); g.lineTo(p[0], p[1] + dy); } g.closePath(); };
      tepi(7 * u); g.fillStyle = 'rgba(20,60,35,.32)'; g.fill(); tepi(0); g.fillStyle = '#FFFCF5'; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(222,56,58,.52)';
      for (let i = 0; i < N; i += 2) { g.beginPath(); for (let j = 0; j <= 10; j++) { const p = kainXY(i / N, j / 10); j ? g.lineTo(...p) : g.moveTo(...p); } for (let j = 10; j >= 0; j--) g.lineTo(...kainXY((i + 1) / N, j / 10)); g.fill(); }
      for (let j = 0; j < M; j += 2) { g.beginPath(); for (let i = 0; i <= 20; i++) { const p = kainXY(i / 20, j / M); i ? g.lineTo(...p) : g.moveTo(...p); } for (let i = 20; i >= 0; i--) g.lineTo(...kainXY(i / 20, (j + 1) / M)); g.fill(); } g.restore();
    }
    const K = {};   // letak barang
    function bayang(g, x, y, a, b) { g.fillStyle = 'rgba(80,20,30,.22)'; g.beginPath(); g.ellipse(x + a * .16, y, a, b, 0, 0, TAU); g.fill(); }
    function barang(g) {
      // keranjang
      { const [x, y, s] = K.keranjang; bayang(g, x, y, s * .74, s * .13); g.save(); g.translate(x, y); g.strokeStyle = '#8A5526'; g.lineWidth = s * .085; g.beginPath(); g.ellipse(0, -s * .62, s * .50, s * .64, 0, Math.PI, 0); g.stroke(); g.strokeStyle = '#C98A48'; g.lineWidth = s * .035; g.stroke();
        g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(-s * .54, -s * .62); g.quadraticCurveTo(-s * .3, -s * .92, 0, -s * .74); g.quadraticCurveTo(s * .3, -s * .94, s * .54, -s * .62); g.fill(); g.fillStyle = '#E7A33C'; g.beginPath(); g.ellipse(-s * .10, -s * .74, s * .30, s * .11, -.35, 0, TAU); g.fill(); g.strokeStyle = '#B9752A'; g.lineWidth = s * .022; for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(-s * .10 + i * s * .12 - 2, -s * .80 - i * s * .045); g.lineTo(-s * .06 + i * s * .12, -s * .70 - i * s * .045); g.stroke(); } g.fillStyle = '#D8403C'; g.beginPath(); g.arc(s * .28, -s * .70, s * .13, 0, TAU); g.fill();
        const bd = () => { g.beginPath(); g.moveTo(-s * .62, -s * .62); g.lineTo(s * .62, -s * .62); g.quadraticCurveTo(s * .60, -s * .1, s * .48, 0); g.quadraticCurveTo(0, s * .09, -s * .48, 0); g.quadraticCurveTo(-s * .60, -s * .1, -s * .62, -s * .62); g.closePath(); }; bd(); g.fillStyle = '#C98A48'; g.fill(); g.save(); g.clip(); for (let j = 0; j < 6; j++) for (let i = -7; i < 7; i++) { g.fillStyle = (i + j) % 2 ? '#DDA35F' : '#B87538'; g.beginPath(); g.roundRect(i * s * .10 + s * .008, -s * .60 + j * s * .112, s * .086, s * .096, s * .03); g.fill(); } g.fillStyle = 'rgba(70,30,10,.18)'; g.fillRect(s * .26, -s, s, s * 1.2); g.restore();
        g.fillStyle = '#A3652E'; g.beginPath(); g.roundRect(-s * .68, -s * .68, s * 1.36, s * .12, s * .06); g.fill(); g.restore(); }
      // rantang
      { const [x, y, s] = K.rantang; bayang(g, x, y, s * .42, s * .09); g.save(); g.translate(x, y); g.strokeStyle = '#6F8792'; g.lineWidth = s * .055; g.beginPath(); g.moveTo(-s * .41, -s * .06); g.lineTo(-s * .41, -s * 1.02); g.quadraticCurveTo(-s * .38, -s * 1.24, 0, -s * 1.24); g.quadraticCurveTo(s * .38, -s * 1.24, s * .41, -s * 1.02); g.lineTo(s * .41, -s * .06); g.stroke();
        ['#22A79C', '#F4F8F7', '#22A79C'].forEach((w, i) => { const yy = -s * .32 * (i + 1); g.fillStyle = w; g.beginPath(); g.roundRect(-s * .36, yy, s * .72, s * .31, s * .06); g.fill(); g.fillStyle = 'rgba(10,50,60,.16)'; g.beginPath(); g.roundRect(s * .12, yy, s * .24, s * .31, s * .06); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-s * .28, yy + s * .05, s * .05, s * .2); g.fillStyle = i === 1 ? '#E2574C' : '#FFFFFF'; g.beginPath(); g.arc(-s * .02, yy + s * .16, s * .055, 0, TAU); g.fill(); });
        g.fillStyle = '#178A81'; g.beginPath(); g.ellipse(0, -s * .96, s * .38, s * .10, 0, Math.PI, 0); g.fill(); g.restore(); }
      // semangka
      { const [x, y, s] = K.semangka; bayang(g, x, y, s * .55, s * .10); g.save(); g.translate(x, y); g.rotate(-.10); g.beginPath(); g.arc(0, -s * .52, s * .52, 0, Math.PI); g.closePath(); g.fillStyle = '#2E8B45'; g.fill(); g.beginPath(); g.arc(0, -s * .52, s * .455, 0, Math.PI); g.closePath(); g.fillStyle = '#EAF7CF'; g.fill(); g.beginPath(); g.arc(0, -s * .52, s * .40, 0, Math.PI); g.closePath(); g.fillStyle = '#F2505A'; g.fill(); g.fillStyle = '#3A1C22'; for (const [a, b] of [[-.22, -.42], [-.06, -.40], [.12, -.42], [.26, -.44], [-.12, -.27], [.06, -.25], [.17, -.31]]) { g.beginPath(); g.ellipse(a * s, b * s, s * .018, s * .032, 0, 0, TAU); g.fill(); } g.restore(); }
      // teh
      { const [x, y, s] = K.teh; bayang(g, x, y, s * .36, s * .10); g.save(); g.translate(x, y); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(-s * .26, -s * .74); g.lineTo(s * .26, -s * .74); g.lineTo(s * .20, 0); g.quadraticCurveTo(0, s * .06, -s * .20, 0); g.fill(); g.fillStyle = '#C9691E'; g.beginPath(); g.moveTo(-s * .23, -s * .58); g.lineTo(s * .23, -s * .58); g.lineTo(s * .185, -s * .05); g.quadraticCurveTo(0, 0, -s * .185, -s * .05); g.fill(); g.fillStyle = '#E48A38'; g.beginPath(); g.ellipse(0, -s * .58, s * .23, s * .05, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-s * .15, -s * .5, s * .045, s * .36); g.restore(); }
    }
    function pohon(g, r) {
      const d = dahan, w = 34 * u + 6; g.lineCap = 'round'; const kulit = '#7A5138', gelap = '#5C3B28';
      const bt = () => { const x = d[0][0]; g.beginPath(); g.moveTo(-10, -10); g.lineTo(x + w * .35, -10); g.bezierCurveTo(x + w * .5, H * .3, x + w * .3, H * .5, x + w * 1.0, H * .82); g.quadraticCurveTo(x + w * 1.4, H * .90, x + w * 2.3, H * .93); g.lineTo(-10, H * .95); g.closePath(); }; bt(); g.fillStyle = kulit; g.fill(); g.save(); g.clip(); g.strokeStyle = gelap; g.lineWidth = 3 * u + 1; for (let i = 0; i < 8; i++) { const x = d[0][0] - w * 1.4 + i * w * .32; g.beginPath(); g.moveTo(x, H * (.18 + r() * .2)); g.bezierCurveTo(x + 6, H * .4, x - 6, H * .6, x + w * .4, H * (.7 + r() * .15)); g.stroke(); } g.restore();
      // dahan mengecil ke ujung
      const ds = []; for (let i = 0; i <= 30; i++) ds.push(dahanXY(i / 30)); g.beginPath(); ds.forEach((p, i) => { const h = mix(w * .40, w * .10, i / 30); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0] - w * .3, p[1] - h * .3); }); ds.slice().reverse().forEach((p, i) => { const h = mix(w * .40, w * .10, 1 - i / 30) * 1.25; g.lineTo(p[0], p[1] + h); }); g.closePath(); g.fillStyle = kulit; g.fill(); g.beginPath(); ds.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1] + mix(w * .40, w * .10, i / 30) * 1.02)); g.strokeStyle = gelap; g.lineWidth = 3 * u; g.stroke();
      // tajuk daun: gelap di belakang, terang di depan. Merek SKM berdiri di atasnya
      const so = waktu === 'sore', warna = [['#1F6B43', '#246F45', '#1B6240'], ['#2F8C4E', '#2A8249', '#37965A'], ['#5BB45C', '#4AA854', '#74C264']], lebar = hp ? W * .98 : A * .98, tinggi = hp ? H * .27 : H * .205;
      for (let l = 0; l < 3; l++) { const n = [190, 150, 60][l]; for (let i = 0; i < n; i++) { const f = Math.pow(r(), .85), x = f * lebar, mk = tinggi * (1 - Math.pow(f, 1.7)) * (.86 + .22 * Math.sin(f * 21)), y = l === 2 ? mk * (.80 + r() * .28) : r() * mk * (l ? .96 : 1.08) - 8; const mk0 = x < (hp ? 262 : 285) && y < (hp ? 62 : 74); if (mk0 && l === 2) continue; lembar(g, x, y, (hp ? 15 : 24) * (.7 + r() * .6) * (l === 2 ? .82 : 1) * (hp ? 1 : u * .6 + .4), r() * TAU, mk0 ? ['#1B5F3D', '#1F6641', '#185838'][i % 3] : so && l ? ['#5E7F3A', '#6D8E40', '#547536'][i % 3] : warna[l][i % 3], l > 0 && !mk0); } }
      // daun kecil di ujung dahan
      for (let i = 0; i < 9; i++) { const p = dahanXY(.985 + r() * .015); lembar(g, p[0] + r() * 34 * u, p[1] + (r() - .5) * 34 * u, (11 + r() * 8) * (u * .7 + .3), (r() - .5) * 1.8, warna[1 + (i % 2)][i % 3], true); }
    }

    /* ---------- ukuran ---------- */
    function ukur() {
      const w = wadah.clientWidth, h = wadah.clientHeight; if (w < 40 || h < 40) return; W = w; H = h; hp = !!opt.hp(); A = hp ? W : W * (opt.bagian || .56); u = Math.min(A / 700, H / 700); bu = hp ? Math.max(.5, u * 1.24) : clamp(u, .55, 1.35); S = Math.min(window.devicePixelRatio || 1, 2); cv.width = W * S; cv.height = H * S; const o = bu;
      dahan = hp ? [[W * .02, H * .47], [W * .20, H * .425], [W * .42, H * .52], [W * .66, H * .455]] : [[A * .035, H * .47], [A * .22, H * .40], [A * .44, H * .52], [A * .70, H * .435]];
      kain = hp ? [[W * .15, H * .755], [W * .87, H * .74], [W * 1.02, H * 1.06], [-W * .03, H * 1.08]] : [[A * .19, H * .765], [A * .86, H * .75], [A * 1.02, H * 1.03], [A * .03, H * 1.05]];
      K.keranjang = hp ? [W * .30, H * .865, 78 * o] : [A * .37, H * .895, 112 * o]; K.rantang = hp ? [W * .68, H * .845, 62 * o] : [A * .68, H * .875, 84 * o]; K.semangka = hp ? [W * .86, H * .90, 56 * o] : [A * .82, H * .945, 86 * o]; K.teh = hp ? [W * .56, H * .90, 34 * o] : [A * .565, H * .925, 52 * o];
      const D = t => { const p = dahanXY(t); return [p[0], p[1] + 1]; }, ker = K.keranjang, ran = K.rantang;
      tempat = [{ id: 'd1', p: D(hp ? .30 : .34), dahan: 1 }, { id: 'd2', p: D(.62), dahan: 1 }, { id: 'd3', p: D(.93), dahan: 1 }, { id: 'ker', p: [ker[0], ker[1] - ker[2] * 1.285] }, { id: 'ran', p: [ran[0], ran[1] - ran[2] * 1.265] }, { id: 'k1', p: hp ? [W * .12, H * .90] : [A * .17, H * .965], tanah: 1 }, { id: 'k2', p: hp ? [W * .46, H * .915] : [A * .49, H * .975], tanah: 1 }];
      const r = acak(7); ranting = Array.from({ length: hp ? 5 : 8 }, (_, i) => ({ x: (hp ? W : A) * (.40 + i * (hp ? .13 : .072)), l: (hp ? 30 : 46) * (.6 + r() * .7) * (u * .6 + .4), p: r() * 6, y: -6 })); bilah = Array.from({ length: hp ? 26 : 70 }, () => ({ x: r() * W, h: (16 + r() * 22) * (u * .7 + .3), p: r() * 6, w: r() })).filter(b => { const a = kainXY(0, 1)[0], z = kainXY(1, 1)[0]; return b.x < a + 14 || b.x > z - 14; });
      awan = [[.10, .15, 1.1], [.46, .10, .8], [.82, .20, 1.25]].map(([x, y, k]) => ({ x: x * W, y: y * H + (hp ? H * .10 : 0), k: k * (hp ? .55 : u * .9 + .1) }));
      latar(); burung.forEach(b => { const t = tempat.find(q => q.id === b.di) || tempat[0]; if (b.m !== 'terbang') { b.x = t.p[0]; b.y = t.p[1]; } b.R = { kepodang: 43, jalak: 43, gelatik: 33, raja: 34 }[b.id] * bu; if (b.m === 'terbang') darat(b, t); }); gambar(0);
    }

    /* ---------- burung ---------- */
    const burung = [['kepodang', 'd2', 1], ['jalak', 'ker', 1], ['gelatik', 'k2', 1], ['raja', 'd1', 1]].map(([id, di, arah], i) => ({ id, di, arah, R: 40, m: 'diam', t: 0, x: 0, y: 0, lompat: 0, next: R(1, 4), kd: R(1, 4), kdT: 9, pola: null, polaT: 0, i, s: { arah, R: 40, kembang: 0, tutup: 0, terbang: 0, kepak: 0, kepalaA: 0, miring: 0, paruh: 0, kedip: 0, gx: 0, gy: 0, senyum: 0, ekor: .2, jambul: 0, jongkok: 0, napas: 0, maju: 0 }, tg: { kepalaA: 0, ekor: .2, jongkok: 0, maju: 0, miring: 0 }, patuk: 0, tolong: 0 }));
    const isi = id => burung.some(b => b.di === id), pan = b => clamp((b.x / Math.max(1, W)) * 2 - 1, -.8, .8);
    function darat(b, t) { b.m = 'diam'; b.x = t.p[0]; b.y = t.p[1]; b.di = t.id; b.s.terbang = 0; b.lompat = 0; b.t = 0; b.tg.miring = 0; b.jk = .9; }
    function terbang(b, t, lama, tinggi, cb) { b.m = 'terbang'; b.dari = [b.x, b.y]; b.ke = t; b.t = 0; const d = Math.hypot(t.p[0] - b.x, t.p[1] - b.y); b.lama = lama || clamp(d / (430 * bu + 90), .45, 1.5); b.puncak = tinggi != null ? tinggi : Math.min(110 * bu, 34 * bu + d * .22); b.di = t.id; if (Math.abs(t.p[0] - b.x) > 6) b.arah = Math.sign(t.p[0] - b.x); b.usai = cb; SuaraBurung.kepak(.5, pan(b)); }
    function kicau(b, id, k = 1) { b.pola = SuaraBurung.pola(id || b.id); b.polaT = 0; if (opt.suara !== false) SuaraBurung.mainkan(b.pola, (b.id === 'gelatik' ? .8 : 1) * k, pan(b)); if (opt.kicau) opt.kicau(b.id); }
    function lompatDi(b) { b.lompat = 1; }
    const bebas = () => suasana === 'diam' || suasana === 'ngetik';
    function pikir(b) {
      if (b.m !== 'diam' || b.pola) return; const j = Math.random();
      if (suasana === 'tunggu') { b.patuk = 1; b.next = R(.5, 1.1); return; } if (!bebas()) { b.next = R(.6, 1.4); return; }
      if (j < .30) { b.tg.kepalaA = R(-.28, .22); b.next = R(.8, 2.2); } else if (j < .48) { b.arah *= -1; lompatDi(b); b.next = R(1.4, 3); } else if (j < .60) { b.kibas = .5; b.next = R(1.2, 2.6); } else if (j < .74) { b.gemb = 1.6; b.next = R(2, 4); } else if (j < .86 && !tempat.find(t => t.id === b.di)?.dahan) { b.patuk = 2; b.next = R(1.6, 3); }
      else if (!remah.length && burung.filter(q => q.m === 'terbang').length < 1) { const k = tempat.filter(t => !isi(t.id)); if (k.length) terbang(b, P(k)); b.next = R(4, 8); } else b.next = R(1, 3);
    }
    function langkah(dt) {
      T += dt; const pr = Math.min(1, dt * 11);
      // satu penyanyi bergantian; kadang dibalas
      if (suasana === 'diam' || suasana === 'ngetik') { nyanyiLagi -= dt; if (nyanyiLagi <= 0) { const k = burung.filter(b => b.m === 'diam' && !b.pola && !b.patuk); if (k.length) { const b = P(k); kicau(b, null, suasana === 'ngetik' ? .45 : .8); if (Math.random() < .45 && k.length > 1) { const l = P(k.filter(q => q !== b)); l.tolong = R(.9, 1.4); } } nyanyiLagi = suasana === 'ngetik' ? R(5, 8) : R(3, 6.2); } }
      for (const b of burung) {
        const s = b.s; b.t += dt; b.next -= dt; if (b.next <= 0) pikir(b); if (b.tolong > 0 && (b.tolong -= dt) <= 0 && b.m === 'diam' && bebas()) kicau(b, null, .6);
        // kedip
        b.kd -= dt; if (b.kd <= 0) { b.kd = R(1.8, 5); b.kdT = 0; } b.kdT += dt; s.kedip = b.kdT < .16 ? Math.sin(b.kdT / .16 * Math.PI) : 0;
        // paruh mengikuti nada
        let buka = 0; if (b.pola) { b.polaT += dt; for (const n of b.pola) if (b.polaT >= n.t && b.polaT <= n.t + n.d) { buka = .45 + .55 * n.v; if (!n.x) { n.x = 1; if (catat.length < 26) catat.push({ x: b.x + b.arah * b.R * 1.55, y: b.y - b.R * 2.3, a: b.arah, t: 0, b: b.id }); } } const z = b.pola[b.pola.length - 1]; if (b.polaT > z.t + z.d + .1) b.pola = null; }
        s.paruh += (buka - s.paruh) * Math.min(1, dt * 30); s.jambul += ((b.pola || suasana === 'kaget' ? 1 : 0) - s.jambul) * pr;
        const ny = b.pola ? 1 : 0; let kA = b.tg.kepalaA - ny * .22, jg = ny ? .1 : 0, mj = 0, em = .22 + (ny ? -.12 : 0), mir = 0;
        // melihat
        let gx = .3, gy = 0; if (lihatK && b.m === 'diam') { const dx = lihatK[0] - b.x, dy = lihatK[1] - (b.y - b.R * 2); if (suasana === 'ngetik' || suasana === 'intip') { if (Math.sign(dx) !== b.arah && Math.abs(dx) > b.R) { b.arah = Math.sign(dx); lompatDi(b); } } const l = Math.hypot(dx, dy) || 1; gx = dx / l * b.arah; gy = dy / l; if (suasana === 'ngetik' || suasana === 'intip') kA = clamp(Math.atan2(dy, Math.abs(dx)) * .55, -.35, .45); }
        s.gx += (gx - s.gx) * pr; s.gy += (gy - s.gy) * pr;
        // mematuk
        if (b.patuk > 0 && b.m === 'diam') { b.pt = (b.pt || 0) + dt; const f = (b.pt % .42) / .42; mir = .62 * Math.sin(f * Math.PI); kA += .75 * Math.sin(f * Math.PI); jg = .8 * Math.sin(f * Math.PI); em = -.05; if (b.pt >= .42 * Math.ceil(b.patuk)) { b.patuk = 0; b.pt = 0; if (b.incar) { remah = remah.filter(q => q !== b.incar); b.incar = null; b.senang = 1; } } }
        if (b.kibas > 0) { b.kibas -= dt; em = .2 + Math.sin(b.kibas * 38) * .22; }
        b.gemb = Math.max(0, (b.gemb || 0) - dt); b.senang = Math.max(0, (b.senang || 0) - dt);
        const girang = suasana === 'senang' || b.senang > 0; s.kembang += ((b.gemb > 0 || girang ? 1 : suasana === 'malu' ? .4 : 0) - s.kembang) * Math.min(1, dt * 6); s.senyum = girang || (b.gemb > .5) || b.elus > 0 ? 1 : 0; if (b.elus > 0) b.elus -= dt;
        const tt = suasana === 'malu' ? 1 : suasana === 'intip' ? (b.i % 2 ? .70 : .80) : 0; b.tt = (b.tt || 0) + (tt - (b.tt || 0)) * Math.min(1, dt * (7 + b.i * 1.6)); s.tutup = b.m === 'diam' ? b.tt : 0; if (suasana === 'malu') { kA = .16; jg = .35; } if (suasana === 'sedih') { kA = .42; jg = .45; em = -.05; }
        s.kepalaA += (kA - s.kepalaA) * pr; s.maju += (mj - s.maju) * pr; s.ekor += (em - s.ekor) * Math.min(1, dt * 16); b.jk = Math.max(0, (b.jk || 0) - dt * 4); s.jongkok += (Math.max(jg, b.jk) - s.jongkok) * Math.min(1, dt * 18); s.napas = Math.sin(T * 2.6 + b.i * 1.7);
        if (b.m === 'terbang') { const f = clamp(b.t / b.lama, 0, 1), e = halus(f); const x0 = b.x; b.x = mix(b.dari[0], b.ke.p[0], e); b.y = mix(b.dari[1], b.ke.p[1], e) - Math.sin(f * Math.PI) * b.puncak; s.terbang = f > .02 && f < .97 ? 1 : 0; b.fp = (b.fp || 0) + dt * (f < .3 ? 62 : f > .75 ? 56 : 44); s.kepak = Math.sin(b.fp); mir = f < .55 ? -.30 : .06 - (f - .55) * 1.1; if (f >= 1) { const cb = b.usai; if (b.ke.keluar) { b.hilang = true; b.m = 'pergi'; } else darat(b, b.ke); if (cb) cb(b); } }
        s.miring += (mir - s.miring) * Math.min(1, dt * (b.patuk ? 40 : 12)); let hop = 0; if (b.lompat > 0) { b.lompat -= dt * 4.4; hop = Math.sin(clamp(b.lompat, 0, 1) * Math.PI) * b.R * .42; } s.arah = b.arah; s.R = b.R; b.hop = hop;
      }
      // remah: burung terdekat yang bebas menjemput
      for (const q of remah) { q.t += dt; if (q.vy != null) { q.y += q.vy * dt; q.vy += 900 * dt; if (q.y >= q.dasar) { q.y = q.dasar; q.vy = null; } } if (q.vy == null && !q.b && (suasana === 'diam' || suasana === 'ngetik')) { const k = burung.filter(b => b.m === 'diam' && !b.incar).sort((a, z) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(z.x - q.x, z.y - q.y))[0]; if (k) { q.b = k; k.incar = q; k.pola = null; const ar = Math.sign(q.x - k.x) || 1, t = { id: 'r' + Math.random(), tanah: 1, p: [q.x - ar * k.R * 1.25, q.y + 3] }; terbang(k, t, null, null, b => { b.arah = ar; b.patuk = 2; b.pt = 0; b.next = R(2.5, 4); b.pulang = R(3, 5); }); } } }
      remah = remah.filter(q => q.t < 14); burung.forEach(b => { if (b.pulang > 0 && b.m === 'diam' && !b.patuk && (b.pulang -= dt) <= 0) { b.incar = null; const k = tempat.filter(t => !isi(t.id)); if (k.length) terbang(b, P(k)); } });
      catat.forEach(q => q.t += dt); catat = catat.filter(q => q.t < .9);
      if (Math.random() < dt * .16 && daun.length < 3) daun.push({ x: R(0, (hp ? W : A) * .8), y: H * .15, t: 0, p: R(0, 6), r: R(6, 10) * (u * .6 + .4) }); daun.forEach(d => { d.t += dt; d.y += 34 * dt; d.x += Math.sin(d.t * 2 + d.p) * 34 * dt + 6 * dt; }); daun = daun.filter(d => d.y < H * .98);
      awan.forEach(a => { a.x += 5 * a.k * dt; if (a.x > W + 130 * a.k) a.x = -130 * a.k; });
    }

    /* ---------- gambar ---------- */
    function gambar() {
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(lg, 0, 0); c.setTransform(S, 0, 0, S, 0, 0);
      c.fillStyle = 'rgba(255,255,255,.82)'; for (const a of awan) { const x0 = a.x, y0 = a.y + H * .10, k = a.k; c.beginPath(); for (const [x, y, r] of [[-50, 6, 22], [-20, -8, 32], [20, -14, 36], [54, 5, 23]]) { c.moveTo(x0 + (x + r) * k, y0 + y * k); c.arc(x0 + x * k, y0 + y * k, r * k, 0, TAU); } c.roundRect(x0 - 72 * k, y0 + 2 * k, 149 * k, 26 * k, 13 * k); c.fill(); }
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); c.setTransform(S, 0, 0, S, 0, 0);
      // ranting gantung bergoyang
      for (const r of ranting) { const a = Math.sin(T * .9 + r.p) * .10, f = r.x / (hp ? W : A), y0 = (hp ? H * .27 : H * .205) * Math.max(0, 1 - Math.pow(f, 1.7)) * .7 - 10; c.save(); c.translate(r.x, y0); c.rotate(a); c.strokeStyle = '#3B7A45'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, r.l); c.stroke(); for (let i = 1; i < 6; i++) lembar(c, (i % 2 ? 1 : -1) * r.l * .12, r.l * i / 5.4, r.l * .19, (i % 2 ? .75 : Math.PI - .75) + a, i % 2 ? '#4AA854' : '#37965A', false); c.restore(); }
      // uap teh
      const [tx, ty, ts] = K.teh; c.lineCap = 'round'; for (let i = 0; i < 2; i++) { const f = (T * .35 + i * .5) % 1; c.strokeStyle = `rgba(255,255,255,${.55 * Math.sin(f * Math.PI)})`; c.lineWidth = ts * .06; c.beginPath(); for (let j = 0; j <= 8; j++) { const y = ty - ts * (.75 + f * .5 + j * .05), x = tx + (i ? 1 : -1) * ts * .08 + Math.sin(j * .9 + T * 2 + i) * ts * .05; j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      for (const q of remah) { c.fillStyle = '#B9752A'; for (const [x, y, r] of [[0, -2, 3.4], [5, -1, 2.4], [-5, -1, 2.6]]) { c.beginPath(); c.arc(q.x + x * bu, q.y + y * bu, r * bu + .4, 0, TAU); c.fill(); } }
      for (const b of burung.slice().sort((a, z) => a.y - z.y)) { if (b.hilang) continue; const t = b.m === 'diam' ? 1 : 0; const td = String(b.di)[0]; if (t && (td === 'k' && b.di !== 'ker' || td === 'r' && b.di !== 'ran')) { c.fillStyle = 'rgba(80,20,30,.20)'; c.beginPath(); c.ellipse(b.x, b.y + 1, b.R * (.95 - (b.hop || 0) / b.R * .4), b.R * .15, 0, 0, TAU); c.fill(); } Burung.gambar(c, b.id, b.x, b.y - (b.hop || 0), b.s); }
      // garis bunyi di depan paruh: kicau tetap terlihat saat suara dimatikan
      for (const q of catat) { const f = q.t / .9, w = Burung.JENIS[q.b]; c.strokeStyle = '#FFFFFF'; c.globalAlpha = (1 - f) * .95; c.lineWidth = 2.6 * bu + .6; const r = (8 + 26 * f) * bu; c.beginPath(); q.a > 0 ? c.arc(q.x, q.y, r, -.75, .45) : c.arc(q.x, q.y, r, Math.PI - .45, Math.PI + .75); c.stroke(); } c.globalAlpha = 1;
      for (const d of daun) lembar(c, d.x, d.y, d.r, Math.sin(d.t * 2.2 + d.p) * 1.2, '#74C264', true);
      const L = LANGIT[waktu]; for (const b of bilah) { const a = Math.sin(T * 1.3 + b.p + b.x * .01) * 5 * u; c.fillStyle = b.w < .5 ? L.rumput[1] : L.rumput[0]; c.beginPath(); c.moveTo(b.x - 3.5 * u - 1, H + 2); c.quadraticCurveTo(b.x, H - b.h * .6, b.x + a + 4 * u, H - b.h); c.quadraticCurveTo(b.x + 3 * u, H - b.h * .5, b.x + 4 * u + 1, H + 2); c.fill(); }
    }
    function bingkai(n) { raf = 0; if (!hidup || jeda) return; const dt = Math.min(.05, (n - (last || n)) / 1000); last = n; if (H !== wadah.clientHeight || W !== wadah.clientWidth) ukur(); langkah(dt); gambar(); raf = requestAnimationFrame(bingkai); }
    const jalan = () => { if (!raf && hidup && !jeda && !tenang) { last = 0; raf = requestAnimationFrame(bingkai); } };
    const kena = (x, y) => burung.filter(b => b.m === 'diam' && !b.hilang).find(b => Math.hypot(x - b.x, y - (b.y - b.R * 1.6)) < b.R * 1.45);
    ukur(); jalan();
    return {
      ukur, jeda(v) { jeda = v; if (v) { cancelAnimationFrame(raf); raf = 0; } else jalan(); },
      mood(m) { if (m === suasana) return; const lama = suasana; suasana = m; if (m === 'diam' && lama === 'malu') nyanyiLagi = R(.8, 1.6); if (m === 'malu' || m === 'intip') burung.forEach(b => { b.pola = null; b.patuk = 0; }); if (m === 'tunggu') burung.forEach(b => { b.next = R(0, .5); }); if (tenang) { for (let i = 0; i < 40; i++) langkah(.03); gambar(); } },
      get suasana() { return suasana; }, lihat(p) { lihatK = p; },
      kaget() { suasana = 'kaget'; kicau(burung[0], 'kaget', .9); burung.forEach((b, i) => { b.patuk = 0; b.incar = null; if (b.m !== 'diam') return; const t = tempat.find(q => q.id === b.di) || tempat.find(q => !isi(q.id)) || tempat[0]; if (!tenang) terbang(b, t, .75 + i * .08, (60 + i * 16) * bu); }); setTimeout(() => { if (suasana === 'kaget') suasana = 'sedih'; }, 950); setTimeout(() => { if (suasana === 'sedih') { suasana = 'diam'; nyanyiLagi = 1.5; } if (tenang) gambar(); }, 2900); },
      senang() { suasana = 'senang'; burung.forEach((b, i) => setTimeout(() => { if (!hidup) return; lompatDi(b); kicau(b, null, .8); }, i * 170)); },
      pergi() { burung.forEach((b, i) => setTimeout(() => { if (hidup && !tenang) terbang(b, { id: 'x' + i, keluar: 1, p: [W + 160, H * (.05 + i * .10)] }, 1.15, 30); }, i * 90)); },
      kembali() { burung.forEach((b, i) => { b.hilang = false; b.pola = null; darat(b, tempat[[1, 3, 6, 0][i]]); b.arah = 1; }); suasana = 'diam'; nyanyiLagi = 1; remah = []; gambar(); },
      sentuh(x, y, tekan) { const b = kena(x, y); if (!tekan) return b ? 'burung' : y > H * .80 && (hp || x < A * 1.02) ? 'remah' : ''; if (b) { b.elus = 1.3; b.gemb = 1.3; lompatDi(b); kicau(b, null, 1); return 'burung'; } if (y > H * .78 && (hp || x < A * 1.02) && remah.length < 5) { remah.push({ x, y: y - 40, dasar: clamp(y, H * .80, H * (hp ? .91 : .985)), vy: 0, t: 0 }); return 'remah'; } return ''; },
      waktu(w) { waktu = w || waktuKini(); latar(); gambar(); }, get waktuKini() { return waktu; }, burung, kicau: id => { const b = burung.find(q => q.id === id); if (b) { b.elus = 1; lompatDi(b); kicau(b, null, 1); } }, info: () => ({ remah: remah.length }), langkah(n) { for (let i = 0; i < n; i++) langkah(1 / 60); gambar(); },
      tutup() { hidup = false; cancelAnimationFrame(raf); cv.remove(); }
    };
  }
  return { buka, waktuKini };
})();
