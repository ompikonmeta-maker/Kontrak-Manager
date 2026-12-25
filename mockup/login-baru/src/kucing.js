/* ================= Kucing 3D berbulu helai (WebGL2) =================
   Empat kucing SKM: Biru (tinggi), Tosca (kecil), Oren (besar), Kuning. Tiap helai bulu = satu pita runcing yang dihitung GPU,
   jadi bulu ikut bergerak saat kucing bernapas, menoleh, loncat, dan saat dielus.
   Semua nama di dalam satu objek (Kucing3) supaya tidak bentrok saat dipindah ke SKM. */
const Kucing3 = (() => {
const TAU = Math.PI * 2, { min, max, abs, sin, cos, sqrt, exp, pow, PI } = Math;
const jepit = (v, a, b) => v < a ? a : v > b ? b : v, campur = (a, b, t) => a + (b - a) * t;
const halus = (a, b, x) => { const t = jepit((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = { t: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], k: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], s: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  d: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], x: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  n: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, c: (a, b, t) => [campur(a[0], b[0], t), campur(a[1], b[1], t), campur(a[2], b[2], t)] };
const RX = (a, p) => { const c = cos(a), s = sin(a); return [p[0], c * p[1] - s * p[2], s * p[1] + c * p[2]]; };
const RY = (a, p) => { const c = cos(a), s = sin(a); return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]]; };
const RZ = (a, p) => { const c = cos(a), s = sin(a); return [c * p[0] - s * p[1], s * p[0] + c * p[1], p[2]]; };
const acakan = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const lin = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => pow(v / 255, 2.2)); };
/* derau nilai 3D (untuk gumpalan bulu dan corak) */
const HS = (x, y, z) => { let n = x * 374761393 + y * 668265263 + z * 1274126177 | 0; n = (n ^ n >>> 13) * 1274126177 | 0; return ((n ^ n >>> 16) >>> 0) / 4294967295; };
function derau(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(HS(i, j, k), HS(i + 1, j, k), u), L(HS(i, j + 1, k), HS(i + 1, j + 1, k), u), v), L(L(HS(i, j, k + 1), HS(i + 1, j, k + 1), u), L(HS(i, j + 1, k + 1), HS(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
}

/* ---------- empat kucing. Satuan: 1 = kira-kira 100 px di gambar lama ----------
   kpl/bdn = [y, z, rx, ry, rz] · kaki = panjang kaki depan yang tampak */
const RAS = [
  { id: 'biru', nama: 'Biru', x: -.17, z: -1.10, kpl: [1.98, .06, .62, .52, .52], bdn: [.88, -.06, .57, .94, .50], paha: [.40, .30, .10, .26, .30, .34], kaki: .52, warna: { a: '#5b7db8', b: '#2f4a7d', c: '#9db6e2', p: '#e9eff9' }, iris: ['#ffb52e', '#b85c07'], pola: 'polos', ekor: [1, .9], n: 1 },
  { id: 'tosca', nama: 'Tosca', x: .90, z: .34, kpl: [.93, .08, .50, .43, .43], bdn: [.42, -.04, .39, .40, .36], paha: [.28, .20, .10, .17, .18, .24], kaki: .26, warna: { a: '#2fc4b4', b: '#0d7f78', c: '#93efe2', p: '#eefcf8' }, iris: ['#ffd23f', '#c9790c'], pola: 'loreng', ekor: [-1, .62], n: .62 },
  { id: 'oren', nama: 'Oren', x: -1.32, z: .22, kpl: [1.20, .16, .80, .62, .62], bdn: [.60, -.05, .96, .62, .70], paha: [.66, .30, .22, .34, .30, .40], kaki: .36, warna: { a: '#f7872f', b: '#cf4d09', c: '#ffc07a', p: '#fff1df' }, iris: ['#b6e04a', '#3f8a1d'], pola: 'loreng', ekor: [-1, .95], n: 1.35 },
  { id: 'kuning', nama: 'Kuning', x: 1.86, z: -.12, kpl: [1.10, .08, .58, .49, .49], bdn: [.52, -.04, .52, .50, .45], paha: [.36, .25, .14, .22, .23, .29], kaki: .30, warna: { a: '#f7c83e', b: '#d0940f', c: '#ffe899', p: '#fffaf0' }, iris: ['#5cc3f2', '#1c6fb0'], pola: 'belang', ekor: [1, .78], n: .8 }
];

/* =====================================================================
   BENTUK: gabungan elips yang dilebur halus. Permukaan dicari dengan menembak dari luar ke sumbu badan.
   ===================================================================== */
function elips(p, c, r) { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / r[0], y / r[1], z / r[2]); return k1 < 1e-6 ? -min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1; }
const lebur = (a, b, k) => { const h = max(0, k - abs(a - b)) / k; return min(a, b) - h * h * k * .25; };
function bentuk(K) {
  const [hy, hz, hx, hh, hd] = K.kpl, [by, bz, bx, bh, bd] = K.bdn, q = K.paha, s = K.s = hx / .5;      // s = skala wajah
  K.tinggi = hy + hh; K.dasar = K.kaki * .30;
  const ey = hy - hh * .10, my = ey - .205 * s;                                       // tinggi mata, tinggi moncong
  K.sd = p => {
    const a = [abs(p[0]), p[1], p[2]];
    let d = elips(p, [0, by, bz], [bx, bh, bd]);
    d = lebur(d, elips(p, [0, hy, hz], [hx, hh, hd]), .30 * s);
    d = lebur(d, elips(a, [q[0], q[1], q[2]], [q[3], q[4], q[5]]), .16);              // paha
    d = lebur(d, elips(a, [hx * .56, hy - hh * .34, hz + hd * .34], [hx * .46, hh * .46, hd * .5]), .16 * s);   // pipi
    d = lebur(d, elips(a, [.066 * s, my - .058 * s, hz + hd * .86], [.105 * s, .092 * s, .115 * s]), .07 * s);    // moncong
    return lebur(d, elips(p, [0, my - .125 * s, hz + hd * .76], [.085 * s, .06 * s, .10 * s]), .06 * s);          // dagu
  };
  K.depan = (x, y) => { let z = 3; for (let i = 0; i < 60; i++) { const d = K.sd([x, y, z]); if (d < .0008) break; z -= d * .9; if (z < -2) break; } return z; };
  K.nor = p => { const e = .004, f = K.sd; return V.n([f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])]); };
  // mata
  const ex = .218 * s, re = .142 * s; K.re = re; K.mata = [-1, 1].map(k => { const c = [k * ex, ey, K.depan(k * ex, ey)], n = K.nor(c), F = V.n(V.c(n, [0, .03, 1], .52)), R = V.n(V.x([0, 1, 0], F)), U = V.x(F, R); return { c: V.t(c, V.s(F, -.012 * s)), R, U, F }; });
  K.hdg = [0, my, K.depan(0, my)]; K.mul = [0, my - .066 * s];
  // jaring kulit
  const NU = 60, NV = 72, P = [], N = []; const yb = K.dasar + min(bh, .5) * .55, yt = hy;
  for (let i = 0; i <= NU; i++) { const u = PI * jepit(i / NU, .004, .996), o = [0, campur(yb, yt, halus(.06, .94, i / NU)), campur(bz, hz, i / NU)];
    for (let j = 0; j <= NV; j++) { const f = j / NV * TAU, d = [sin(u) * sin(f), -cos(u), sin(u) * cos(f)]; let r = 2.2; for (let k = 0; k < 70; k++) { const h = K.sd([o[0] + d[0] * r, o[1] + d[1] * r, o[2] + d[2] * r]); if (h < .0012) break; r -= h * .82; }
      const p = [o[0] + d[0] * r, o[1] + d[1] * r, o[2] + d[2] * r]; P.push(p); N.push(K.nor(p)); } }
  Object.assign(K, { NU, NV, P, N });
  // leher: batas badan–kepala untuk menoleh
  K.lhr = [hy - hh * .72, hy - hh * 1.28, hy - hh * .42, by];
  // telinga
  K.tel = [-1, 1].map(k => { const x = k * hx * .60, y = hy + hh * .70, z = hz - .02, U = V.n([k * .34, 1, -.03]), F = V.n([k * .20, .02, 1]), R = V.n(V.x(U, F)); return { k, pv: [x, y, z], U, F: V.x(R, U), R, w: hx * .37, h: hx * .62, d: hx * .20 }; });
  return K;
}
/* corak bulu: warna linear di titik p (n = normal) */
function corak(K, p, n, W) {
  const s = K.s, [hy, hz, hx, hh] = K.kpl, ny = K.hdg[1], x = p[0], y = p[1], dpn = halus(-.1, .5, n[2]), kep = halus(K.lhr[1], K.lhr[2], y);
  let c = W.a.slice(); const nz = derau(x * 3.1 + 7, y * 3.1, p[2] * 3.1), nk = derau(x * 9, y * 9, p[2] * 9);
  c = V.c(c, W.c, .16 + .16 * nz + .08 * nk); c = V.c(c, W.b, .30 * halus(.35, -.5, n[1]));
  let g = 0;                                                                          // garis gelap
  if (K.pola !== 'polos') {
    const w = K.pola === 'belang' ? .55 : 1;
    if (kep > .5) {                                                                  // dahi "M", pipi
      const d = halus(ny + .30 * s, ny + .44 * s, y), xx = x / s; g = max(g, d * halus(.036, .014, abs(abs(xx) - .070 - .02 * (y - ny) / s)) * .95); g = max(g, d * halus(.034, .010, abs(abs(xx) - .185 - .10 * ((y - ny) / s - .4))) * .85); g = max(g, d * halus(.018, .006, abs(xx)) * .7 * halus(ny + .42 * s, ny + .6 * s, y));
      const pp = halus(.27 * s, .36 * s, abs(x)); g = max(g, pp * halus(.024, .008, abs((y - ny) / s - .12 + .16 * (abs(xx) - .3))) * .8); g = max(g, pp * halus(.024, .008, abs((y - ny) / s + .02 + .10 * (abs(xx) - .3))) * .7);
    }
    const bd = 1 - halus(K.lhr[1] - .1, K.lhr[0], y), a = Math.atan2(p[0], p[2]), t = sin(y * 15 / pow(s, .8) + 1.7 * derau(x * 1.6, y * 1.6 + 5, p[2] * 1.6) + 1.2 * abs(a)); g = max(g, bd * halus(.35, .85, t) * .82 * halus(.42, .95, abs(a)));
    g = max(g, halus(.3, -.4, n[2]) * kep * halus(.3, .8, sin(y * 17)) * .6); g *= w;
  }
  c = V.c(c, W.b, g);
  // putih: moncong, dagu, dada
  const mx = x / (.200 * s), myy = (y - (ny - .075 * s)) / (.150 * s); let p1 = halus(1.12, .72, Math.hypot(mx, myy) + .10 * nk) * dpn;
  p1 = max(p1, halus(.050 * s, .012 * s, abs(x)) * halus(ny - .02, ny + .05 * s, y) * halus(ny + .32 * s, ny + .16 * s, y) * dpn * (K.pola === 'polos' ? .0 : .85));
  const dy = K.lhr[0] - .10 * s, bib = halus(1.1, .55, Math.hypot(x / (K.bdn[2] * .50), (y - dy + K.bdn[3] * .34) / (K.bdn[3] * .62)) + .12 * nk) * halus(.15, .6, n[2]); p1 = max(p1, bib * (K.pola === 'polos' ? .80 : 1));
  c = V.c(c, W.p, p1 * .94);
  // rona pipi
  const rn = halus(1, .15, Math.hypot((abs(x) - .335 * s) / (.105 * s), (y - ny - .012 * s) / (.072 * s))) * dpn; c = V.c(c, [.95, .22, .22], rn * (K.id === 'tosca' ? .10 : .34));
  return c;
}
const garisMulut = (K, x, y) => {                                                       // jarak ke garis mulut "ω" (skala wajah)
  const s = K.s, X = abs(x) / s, Y = (y - K.mul[1]) / s; let d = Y > 0 ? Math.hypot(X, max(0, Y - .024)) : 9; const qx = X - .045, qy = Y, r = .045;
  d = min(d, qy < .004 ? abs(Math.hypot(qx, qy) - r) : min(Math.hypot(qx - r, qy), Math.hypot(qx + r, qy))); return d;
};

/* =====================================================================
   BULU: tiap helai = [akar xyz, bagian][normal × tegak, panjang][arah rebah, acak][warna, lebar]
   bagian: 0 badan, 1–2 telinga, 3–7 tabung (tangan ki/ka, kaki ki/ka, ekor), 8–9 kelopak mata, 10 kumis
   ===================================================================== */
/* generator: berhenti sebentar tiap ±500 helai supaya halaman tetap lancar (form bisa langsung diketik) */
function* tanamBulu(K, W, padat) {
  const R = acakan(K.id.length * 7919 + K.id.charCodeAt(0) * 131), o = [], s = K.s, { NU, NV, P, N } = K, [hy, hz, hx, hh] = K.kpl, ny = K.hdg[1];
  const helai = (p, bg, n, tegak, L, f, c, w) => o.push(p[0], p[1], p[2], bg, n[0] * tegak, n[1] * tegak, n[2] * tegak, L, f[0], f[1], f[2], R(), c[0], c[1], c[2], w);
  const datar = (f, n) => { const d = V.d(f, n); return V.n([f[0] - n[0] * d, f[1] - n[1] * d, f[2] - n[2] * d]); };
  // --- badan + kepala: acak merata menurut luas, lebih rapat di wajah
  const cdf = new Float64Array(NU * NV); let tot = 0;
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = P[i * (NV + 1) + j], b = P[i * (NV + 1) + j + 1], c = P[(i + 1) * (NV + 1) + j], x = V.x(V.k(b, a), V.k(c, a)); const kep = halus(K.lhr[1], K.lhr[2], a[1]) * halus(-.35, .3, N[i * (NV + 1) + j][2]);
    tot += Math.hypot(...x) * (1 + 1.5 * kep) * (a[1] < K.dasar ? .25 : 1); cdf[i * NV + j] = tot; }
  const jml = tot * 5600 * padat | 0;
  for (let m = 0; m < jml; m++) {
    if (!(m & 511)) yield;
    const t = R() * tot; let lo = 0, hi = cdf.length - 1; while (lo < hi) { const q = lo + hi >> 1; if (cdf[q] < t) lo = q + 1; else hi = q; }
    const i = lo / NV | 0, j = lo % NV, a = R(), b = R(), A = i * (NV + 1) + j, B = A + 1, C = A + NV + 1, D = C + 1, mx = k => { const q = [0, 0, 0]; for (let e = 0; e < 3; e++) q[e] = (k[A][e] * (1 - b) + k[B][e] * b) * (1 - a) + (k[C][e] * (1 - b) + k[D][e] * b) * a; return q; };
    const p = mx(P), n = V.n(mx(N)), x = p[0], y = p[1], kep = halus(K.lhr[1], K.lhr[2], y), dpn = n[2] > -.1;
    let potong = 1, dm = 9;
    if (dpn && kep > .3) {
      for (const e of K.mata) { const q = V.k(p, e.c), u = V.d(q, e.R) / K.re, v = V.d(q, e.U) / K.re, r = Math.hypot(u, v / 1.03); dm = min(dm, r); }
      if (dm < .94) continue;
      const hx0 = abs(x) / s, hy0 = (y - ny) / s; if (hy0 < .032 && hy0 > -.032 && hx0 < .042 * (hy0 + .042) / .07 + .006) continue;      // hidung
      const g = garisMulut(K, x, y); if (g < .012) continue; potong = campur(.55, 1, halus(.012, .070, g));
    }
    if (y > hy && K.tel.some(e => { const q = V.k(p, e.pv); return abs(V.d(q, e.R)) < e.w * .62 && abs(q[2]) < e.d * .8; }) && R() < .8) continue;
    // arah rebah: wajah menyebar dari hidung, badan ke bawah
    const dr = V.n(V.k(p, [0, ny + .05 * s, hz + K.kpl[4] * .72])), nzx = derau(x * 5.2, y * 5.2, p[2] * 5.2 + 11), nzy = derau(x * 5.2 + 31, y * 5.2, p[2] * 5.2), gx = derau(x * 15, y * 15, p[2] * 15 + 3);
    let f = V.c([x * .35 / K.bdn[2], -1, .05], [dr[0], dr[1] + .10, dr[2] * 1.0 - .22], kep); f = datar([f[0] + nzx * .42 + gx * .22, f[1] + nzy * .26, f[2] + nzx * .2], n);
    const jn = Math.hypot(x, y - ny, (p[2] - K.hdg[2]) * .7) / s, muka = kep * halus(-.05, .4, n[2]);
    let L = campur(.165, .125, kep) * pow(s, .55); L = campur(L, campur(.030, .115, halus(.05, .46, jn)) * pow(s, .8), muka);
    const pipi = muka * halus(.30, .44, abs(x) / s) * halus(.22, .02, abs(y - ny - .01) / s); L += pipi * .085 * s;                                    // bulu pipi mengembang
    const dada = (1 - kep) * halus(.3, .8, n[2]) * halus(K.bdn[2] * .55, 0, abs(x)) * halus(K.lhr[0] - K.bdn[3] * 1.1, K.lhr[0] - .1, y); L += dada * .065 * s;
    L *= campur(.72, 1.22, R()) * potong * (dm < 1.35 ? campur(.62, 1, halus(.94, 1.35, dm)) : 1);
    let tegak = campur(.62, .40, muka) + .16 * nzy + (R() - .5) * .22; const dkt = dpn && kep > .5 ? halus(.11, .03, garisMulut(K, x, y)) : 0; tegak *= 1 - .72 * dkt; if (dm < 1.3) { const e = K.mata[x < 0 ? 0 : 1], q = V.k(p, e.c); f = datar(V.t(f, V.s(V.n([V.d(q, e.R) * e.R[0], V.d(q, e.U), 0]), 1.6)), n); tegak *= .7; }
    if (dpn && kep > .5 && abs(x) < .17 * s && abs(y - K.mul[1]) < .16 * s) for (let q = .1; q <= 1.2; q += .1) if (garisMulut(K, x + (n[0] * tegak * q * .7 + f[0] * q * .85) * L, y + (n[1] * tegak * q * .7 + f[1] * q * .85) * L) < .021) { L *= max(.10, q * .66); break; }
    const c = corak(K, p, n, W), tr = .86 + .28 * R() + .12 * gx; helai(p, 0, n, max(.10, tegak), L, f, V.s(c, tr), campur(.0047, .0034, muka) * pow(s, .35) * campur(.8, 1.25, R()));
  }
  // --- kumis
  for (const k of [-1, 1]) for (let i = 0; i < 5; i++) { const a = i % 3, b = i / 3 | 0, x = k * (.105 + .034 * b + .008 * a) * s, y = ny + (-.030 - .026 * a + .006 * b) * s, p = [x, y, K.depan(x, y)], n = K.nor(p); helai(p, 10, n, .30, (.50 - .09 * b + .05 * R()) * s, V.n([k, .20 - .17 * a + .05 * b, .10]), V.s([1, 1, 1], .95), .0036); }
  // --- telinga: punggung & tepi berbulu, dalam merah muda + jumbai
  K.tel.forEach((e, ei) => {
    const n1 = 1700 * padat * s | 0; for (let m = 0; m < n1; m++) { const u = pow(R(), 1.25), v = R() * 2 - 1, tepi = m % 5 < 2, vv = tepi ? (v < 0 ? -1 : 1) * (1 - .07 * R()) : v, q = titikTel(e, u, vv, 1), n = V.n(V.t(V.t(V.s(e.R, vv * 1.0), V.s(e.U, .55)), V.s(e.F, tepi ? .35 : -.45))), c = corak(K, V.k(q, [0, .1, 0]), [0, 1, -.4], W);
      helai(q, 1 + ei, n, tepi ? .55 : .4, (.050 + .040 * R()) * s * (tepi ? 1 : 1), V.n(V.t(V.s(e.U, 1), V.s(e.R, vv * .5))), V.s(V.c(c, W.b, .04 + .30 * u * u), .9 + .25 * R()), .0036 * pow(s, .3)); }
    const n2 = 420 * padat * s | 0; for (let m = 0; m < n2; m++) { const sis = R() < .62 ? -e.k : e.k, u = R() * .30, vv = sis * campur(.35, .95, R()), q = titikTel(e, u, vv, 0); helai(q, 1 + ei, e.F, .55, campur(.10, .20, R()) * s, V.n(V.t(V.s(e.U, 1), V.s(e.R, -sis * .55))), V.s(V.c(W.p, W.c, .25), 1), .0034); }
    const n3 = 1000 * padat * s | 0; for (let m = 0; m < n3; m++) { const vv = (R() < .5 ? -1 : 1) * campur(.86, 1, R()), u = R() * .97, q = titikTel(e, u, vv, 0); helai(q, 1 + ei, V.n(V.t(V.t(e.F, V.s(e.U, .6)), V.s(e.R, vv * .8))), .50, campur(.035, .065, R()) * s, V.n(V.t(V.s(e.U, 1), V.s(e.R, vv * .75))), V.s(V.c(W.a, W.c, .30 + .3 * R()), 1.05), .0032); }
  });
  // --- tabung: tangan, kaki belakang, ekor
  for (let ti = 0; ti < K.tab.length; ti++) { const T = K.tab[ti];
    const n = T.luas * (ti < 4 ? 13000 : 5600) * padat | 0; for (let m = 0; m < n; m++) { if (!(m & 511)) yield; const r = R(), th = R() * TAU, u = T.pilih(r, R()), [q, nn, c, L, buang] = T.titik(u, th, W, K); if (buang) continue; const nz = derau(u * 16 + ti * 9, cos(th) * 2.2, sin(th) * 2.2);
      const f = V.n([1, nz * .35 + nn[1] * .1, derau(u * 16, cos(th) * 3, 7 + sin(th) * 3) * .35]); helai(q, 3 + ti, nn, .52 + .25 * nz, L * campur(.75, 1.2, R()), f, V.s(c, .86 + .28 * R()), T.lebar || .0042); }
  }
  yield;
  // --- kelopak mata: tumbuh hanya di bagian yang sedang tertutup
  K.mata.forEach((e, i) => { const n = 2600 * padat * s | 0; for (let m = 0; m < n; m++) { const r = sqrt(R()), a = R() * TAU, u = r * cos(a), v = r * sin(a), q = titikMata(K, e, u, v, .012), nn = V.n(V.t(V.t(V.s(e.R, u * .45), V.s(e.U, v * .3 + .42)), e.F)); const c = corak(K, [q[0], K.hdg[1] + .30 * s, q[2]], [0, 0, 1], { ...W }); helai(q, 8 + i, nn, .30, (.024 + .014 * R()) * s, V.n(V.t(V.s(e.U, -.55), V.s(e.R, u * .8))), V.s(V.c(c, W.c, .06), .86 + .26 * R()), .0025); } });
  yield;
  // acak urutan supaya "gambar sebagian" = bulu lebih jarang merata (untuk perangkat lambat)
  const B = 16, n = o.length / B, D = new Float32Array(o.length), ix = Uint32Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = R() * (i + 1) | 0, t = ix[i]; ix[i] = ix[j]; ix[j] = t; } for (let i = 0; i < n; i++) for (let k = 0; k < B; k++) D[i * B + k] = o[ix[i] * B + k];
  return { D, n };
}
/* telinga: cangkang melengkung. u 0..1 pangkal→ujung, v −1..1 lebar, blk 1 = punggung */
function titikTel(e, u, v, blk) { const w = e.w * pow(1 - u, .66) * (1 + .06 * sin(u * PI)), cek = (1 - v * v) * e.d * pow(1 - u, .7), z = -cek * (blk ? 1 : .55) + (u * u) * e.d * .25; return V.t(e.pv, V.t(V.t(V.s(e.R, v * w), V.s(e.U, (u * 1.10 - .10) * e.h)), V.s(e.F, z))); }
const titikMata = (K, e, u, v, naik) => { const h = sqrt(max(0, 1 - .93 * (u * u + v * v))); return V.t(e.c, V.t(V.t(V.s(e.R, u * K.re), V.s(e.U, v * K.re * 1.03)), V.s(e.F, h * K.re * .52 - .022 * K.s + (naik || 0)))); };

/* tabung: lengan & kaki (telapak + bantalan merah muda), ekor. titik lokal = (s, B, D); s > 1 = ujung bulat */
function tabung(K) {
  const s = K.s, ra = .112 * pow(s, .85), rp = ra * 1.26, W0 = (W, k) => V.c(W.a, W.p, k);
  const lengan = pj => { const cap = rp * .95, tot = pj + cap; return { pj, ra, rp, luas: TAU * ra * tot * 1.25, pilih: (r) => r * tot,
    titik(d, th, W, KK, kulit) { let sx, r, nt = 0; if (d < pj) { const u = d / pj; sx = u; r = campur(ra * 1.02, rp, halus(.52, .92, u)); nt = -.25 * halus(.5, .7, u) * halus(1, .85, u); } else { const e = (d - pj) / cap; sx = 1 + (d - pj); r = rp * sqrt(max(kulit ? 0 : .0004, 1 - e * e)); nt = e; }
      const b = cos(th), c = sin(th), pipih = b > 0 ? .80 : 1, nn = V.n([nt * 1.2, b * sqrt(max(0, 1 - nt * nt * .8)), c * sqrt(max(0, 1 - nt * nt * .8))]), u2 = d / pj;
      // sela jari: alur gelap di ujung punggung telapak
      const jr = halus(.90, 1.02, u2) * halus(.018, .004, abs(abs(c * r) - rp * .34)) * halus(.35, -.2, b);
      const putih = halus(.62, .78, u2 + .05 * derau(th * 2, d * 9, 3)), col = V.c(W0(W, .94 * putih), [.10, .05, .05], jr * .5);
      const telapak = b > .30 && u2 > .86; return [[sx, r * b * pipih, r * c], nn, col, campur(.085, .045, halus(.6, 1, u2)) * pow(s, .6) * (jr > .4 ? .4 : 1), !kulit && telapak && R0(d, th) < .93]; } }; };
  const kaki = () => { const pj = .16 * s, cap = rp * .95, r0 = rp * 1.02, tot = pj + cap; return { pj, ra: r0, rp, luas: TAU * r0 * tot, pilih: r => r * tot,
    titik(d, th, W, KK, kulit) { let sx, r, nt = 0; if (d < pj) { sx = d / pj; r = campur(r0 * .8, r0, halus(0, .6, sx)); } else { const e = (d - pj) / cap; sx = 1 + (d - pj); r = r0 * sqrt(max(kulit ? 0 : .0004, 1 - e * e)); nt = e; } const b = cos(th), c = sin(th), nn = V.n([nt * 1.2, b, c]), u2 = d / pj, jr = halus(1.05, 1.25, u2) * halus(.018, .004, abs(abs(c * r) - rp * .34)) * halus(.5, -.1, b);
      return [[sx, r * b * .86, r * c * 1.12], nn, V.c(W0(W, .94 * halus(.2, .5, u2)), [.10, .05, .05], jr * .5), .05 * pow(s, .6), !kulit && b > .45 && u2 > .9 && R0(d, th) < .93]; } }; };
  const [, pjE] = K.ekor, re0 = .088 * pow(s, .8);
  const ekor = { pj: pjE, ra: re0, rp: re0, luas: TAU * re0 * (pjE * s + .1) * 1.7, lebar: .0048, pilih: r => r * (1 + re0 * .9 / pjE),
    titik(u, th, W, KK) { let sx = min(u, 1), r = re0 * campur(.95, .82, u) * (1 + .12 * sin(u * 9)), nt = 0; if (u > 1) { const e = (u - 1) / (re0 * .9 / pjE); sx = 1 + e * re0 * .9; r *= sqrt(max(.0004, 1 - e * e)); nt = e; } const b = cos(th), c = sin(th); let col = V.c(W.a, W.c, .15); if (K.pola !== 'polos') col = V.c(col, W.b, .85 * halus(.2, .7, sin(u * 24 + .5 * derau(th, u * 5, 1)))); col = V.c(col, W.p, (K.pola === 'polos' ? 0 : .95) * halus(.80, .90, u)); return [[sx, r * b, r * c], V.n([nt, b, c]), col, .150 * pow(s, .6) * campur(.8, 1.12, halus(0, .7, u)), false]; } };
  const R0 = (a, b) => HS(a * 9973 | 0, b * 7919 | 0, 5);
  K.tab = [lengan(K.kaki), lengan(K.kaki), kaki(), kaki(), ekor]; return K;
}

/* =====================================================================
   KULIT: jaring badan, telinga, tabung (di bawah bulu) + mata
   ===================================================================== */
function kulit(K, W) {
  const v = [], ix = [], tmb = (p, bg, n, c, a = 0, b = 0) => { v.push(p[0], p[1], p[2], bg, n[0], n[1], n[2], a, c[0], c[1], c[2], b); return v.length / 12 - 1; }, { NU, NV, P, N } = K;
  const jala = (nu, nv, f) => { const o = v.length / 12; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) f(i / nu, j / nv); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1; ix.push(a, b, c, b, d, c); } };
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const k = i * (NV + 1) + j; tmb(P[k], 0, N[k], corak(K, P[k], N[k], W)); } for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + 1, c = a + NV + 1, d = c + 1; ix.push(a, b, c, b, d, c); }
  K.tel.forEach((e, ei) => { for (const blk of [0, 1]) jala(10, 10, (u, w) => { const x = w * 2 - 1, uu = min(u, .985), q = titikTel(e, uu, x, blk), n = blk ? V.n(V.t(V.s(e.F, -1), V.s(e.R, x))) : V.n(V.t(e.F, V.s(e.R, -x * .7))); tmb(q, 1 + ei, n, blk ? W.a : V.c([.90, .36, .34], W.a, .30 * pow(abs(x), 3) + .15 * u), blk ? 0 : 3); }); });
  K.tab.forEach((T, ti) => { const ek = ti === 4, tot = ek ? 1 + T.ra * .9 / T.pj : T.pj + T.rp * .95; jala(ek ? 40 : 26, 18, (u, w) => { const d = u * tot * (ek ? .9995 : 1), [q, n, c] = T.titik(d, w * TAU, W, K, true); tmb([q[0], q[1] * .97, q[2] * .97], 3 + ti, n, c, ek ? 0 : 4, ti < 2 ? T.rp : ti < 4 ? T.rp : 0); }); });
  const mt = [], im = []; K.mata.forEach((e, i) => { const o = mt.length / 8, nr = 10, na = 28; for (let r = 0; r <= nr; r++) for (let a = 0; a <= na; a++) { const q = r / nr, u = q * cos(a / na * TAU), w = q * sin(a / na * TAU), p = titikMata(K, e, u, w); mt.push(p[0], p[1], p[2], i, u, w, 0, 0); } for (let r = 0; r < nr; r++) for (let a = 0; a < na; a++) { const A = o + r * (na + 1) + a, B = A + 1, C = A + na + 1; im.push(A, C, B, B, C, C + 1); } });
  return { v: new Float32Array(v), ix: new Uint32Array(ix), m: new Float32Array(mt), im: new Uint16Array(im) };
}

/* =====================================================================
   SHADER
   ===================================================================== */
const UMUM = `#version 300 es
precision highp float;precision highp int;
uniform mat4 uVP;uniform vec3 uCam,uL1,uL2;uniform float uT,uTerang;
uniform vec4 uPos;   // x, y, z, putar badan
uniform vec4 uBdn;   // gepeng, napas, miring, condong
uniform vec4 uKep;   // toleh, angguk, miring kepala, tinggi
uniform vec4 uLhr;   // pivot, y0, y1, dada
uniform vec3 uTg[30];uniform vec3 uRf[5];uniform mat3 uTel[2];uniform vec3 uTpv[2];
uniform vec4 uMt[2]; // lirik x, y, kelopak atas, kelopak bawah
uniform vec4 uMl;    // mulut: tinggi, buka, skala wajah, senyum
float sq(float x){return x*x;}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float lidA(float x,float a,float b){return mix(1.14,mix(-.36+.40*x*x,.17-.58*x*x,smoothstep(.25,.95,b)),a);}
float lidB(float x,float a,float b){float s=smoothstep(.25,.95,b);return mix(-1.14,mix(-.37+.40*x*x,.15-.58*x*x,s),max(b,smoothstep(.70,1.,a)));}
`;
const TEMPAT = `
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}
mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0,-s,c,0,0,0,1);}
void badan(inout vec3 p,inout vec3 n,inout vec3 f,out float w){
 w=smoothstep(uLhr.y,uLhr.z,p.y);
 float sk=uMl.z,by=uMl.x;                                                  // rahang turun saat mulut terbuka
 if(uMl.y>.002&&p.z>0.&&p.y<by){float d=length((p.xy-vec2(0.,by-.07*sk))/(vec2(.17,.16)*sk));p.y-=uMl.y*.085*sk*smoothstep(1.15,.15,d);p.z-=uMl.y*.02*sk*smoothstep(1.15,.15,d);}
 float nb=1.+uBdn.y*exp(-sq((p.y-uLhr.w)/(.55*uLhr.w+.1)))*(1.-w);p.x*=nb;p.z*=nb;
 mat3 R=ry(uKep.x*w)*rx(uKep.y*w)*rz(uKep.z*w);vec3 c=vec3(0.,uLhr.x,0.);p=c+R*(p-c);n=R*n;f=R*f;
 float k=clamp(p.y/uKep.w,0.,1.3);mat3 B=rz(uBdn.z*k)*rx(uBdn.w*k);p=B*p;n=B*n;f=B*f;
 float g=inversesqrt(uBdn.x);p*=vec3(g,uBdn.x,g);
 mat3 Y=ry(uPos.w);p=Y*p+uPos.xyz;n=Y*n;f=Y*f;
}
void tempat(int bg,vec3 q,vec3 n0,vec3 f0,out vec3 P,out vec3 N,out vec3 F,out float w){
 P=q;N=n0;F=f0;w=1.;
 if(bg>=3&&bg<=7){int k=bg-3;float s=clamp(q.x,0.,.9999)*4.;int i=int(s);float u=s-float(i);int o=k*6+i;vec3 a=uTg[o],b=uTg[o+1],c=uTg[o+2];
  vec3 C=a*.5*(1.-u)*(1.-u)+b*(.5+u*(1.-u))+c*.5*u*u,T=normalize(mix(b-a,c-b,u)),B=normalize(uRf[k]-T*dot(uRf[k],T)),D=cross(T,B);
  P=C+T*max(0.,q.x-1.)+B*q.y+D*q.z;N=T*n0.x+B*n0.y+D*n0.z;F=T*f0.x+B*f0.y+D*f0.z;w=0.;return;}
 if(bg==1||bg==2){int k=bg-1;P=uTpv[k]+uTel[k]*(q-uTpv[k]);N=uTel[k]*n0;F=uTel[k]*f0;}
 badan(P,N,F,w);
}
`;
const SINAR = `
vec3 nada(vec3 c){c*=1.18;c=c*(1.+c*.12)/(1.+c*.62);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 langit(vec3 N){return mix(vec3(.175,.145,.140),vec3(.36,.41,.52),N.y*.5+.5);}
`;
const VS_BULU = UMUM + TEMPAT + SINAR + `
layout(location=0) in vec2 aV;layout(location=1) in vec4 aP;layout(location=2) in vec4 aN;layout(location=3) in vec4 aF;layout(location=4) in vec4 aC;
uniform vec3 uLgK,uLgB;uniform vec4 uEl[4];uniform vec3 uElA[4];uniform float uTebal,uPx;uniform vec3 uMc[2],uMr[2],uMu[2];uniform float uMs;uniform vec4 uTet[4];
out vec3 vC;
void main(){
 float t=aV.x,L=aN.w,rnd=aF.w,teg=length(aN.xyz);int bg=int(aP.w+.5);vec3 P,N,F;float w;vec3 n0=aN.xyz/teg,f0=aF.xyz;
 if(bg==0){                                                                  // elusan: bulu rebah menjauh dari tangan
  for(int i=0;i<4;i++){float k=uEl[i].w;if(k<.01)continue;vec3 d=aP.xyz-uEl[i].xyz;float g=k*exp(-dot(d,d)/.035);teg*=1.-.72*g;f0=normalize(mix(f0,uElA[i]+normalize(d+1e-4)*.55,min(.9,g)));}
  float sk=uMl.z;if(uMl.y>.02&&aP.z>0.){vec2 e=(aP.xy-vec2(0.,uMl.x-.055*sk*uMl.y))/(vec2(.050+.018*uMl.y,.010+.062*uMl.y)*sk);L*=smoothstep(.95,1.25,length(e));}
 }
 if(bg>=8&&bg<=9){int i=bg-8;vec3 d=aP.xyz-uMc[i];vec2 u=vec2(dot(d,uMr[i]),dot(d,uMu[i])/1.03)/uMs;float x=u.x/max(.3,sqrt(1.-u.y*u.y*.6));float a=u.y-lidA(u.x,uMt[i].z,uMt[i].w),b=lidB(u.x,uMt[i].z,uMt[i].w)-u.y;L*=smoothstep(.03,.16,max(a,b));if(b>a)f0.y=-f0.y;}
 tempat(bg,aP.xyz,n0,f0,P,N,F,w);
 vec3 lag=mix(uLgB,uLgK,w);if(bg==7)lag=vec3(0);
 float kumis=bg==10?1.:0.;
 vec3 ay=(lag*mix(.55,.20,kumis)+vec3(sin(uT*1.25+P.x*2.6+P.y*2.1+rnd*1.6),.35*sin(uT*.9+P.x*3.),cos(uT*1.05+P.y*2.4+rnd*2.))*.050)*L*(.7+.6*rnd);
 if(kumis>.5)ay+=vec3(0.,sin(uT*7.+rnd*9.)*.012*sin(uT*.8+rnd*5.),0.)*L-vec3(0,.13*L,0);
 vec3 c=P+L*(N*teg*t*(1.-.30*t)+F*(.22*t+.78*t*t))+ay*t*t;
 vec3 T=normalize(N*teg*(1.-.60*t)+F*(.22+1.56*t)+2.*t*ay/max(L,.001));
 vec3 V=normalize(uCam-c),S=normalize(cross(T,V));float lb=aC.w*uTebal*(1.-mix(.94,.80,kumis)*t*t);lb=max(lb,.42*uPx*(1.-.8*t));if(L<.004)lb=0.;
 c+=S*aV.y*lb;gl_Position=uVP*vec4(c,1.);
 // cahaya
 vec3 al=aC.rgb;float nl=dot(N,uL1),df=clamp(nl*.62+.38,0.,1.);df*=df;float tl=dot(T,uL1),kd=sqrt(max(0.,1.-tl*tl));
 vec3 H=normalize(uL1+V);float th=dot(T,H),sp=pow(max(0.,1.-th*th),34.)*smoothstep(-.1,.6,nl);
 float ao=mix(mix(.24,.50,smoothstep(.4,.95,dot(al,vec3(.33)))),1.,pow(t,.75))*1.0,nv=clamp(dot(N,V),0.,1.),rm=pow(1.-nv,2.2);
 if(bg>=8&&bg<=9)ao=mix(.50,1.,t);float lantai=mix(.56,1.,smoothstep(-.05,.50,P.y));
 float tet=1.;for(int i=0;i<4;i++){vec3 d=uTet[i].xyz-P;float l=length(d),r=uTet[i].w;if(r>0.)tet*=1.-.62*clamp(dot(N,d/l)*.75+.25,0.,1.)*clamp(r*r/(l*l),0.,1.);}
 vec3 col=al*(vec3(1.95,1.74,1.50)*df*(.45+.55*kd)+langit(N)*1.05)*ao*lantai*tet;
 col+=mix(vec3(1.),al,.55)*vec3(1.,.95,.86)*sp*.20*t*lantai*tet;
 float bl=clamp(dot(N,uL2)*.65+.35,0.,1.);col+=(al*.75+.10)*vec3(.70,.92,1.15)*rm*bl*smoothstep(.15,1.,t)*1.25*mix(.5,1.,lantai);
 if(kumis>.5)col=vec3(.92,.95,1.)*(.55+.45*df)*mix(.55,.9,t);
 vC=nada(col*uTerang);
}`;
const FS_BULU = `#version 300 es
precision mediump float;in vec3 vC;out vec4 o;void main(){o=vec4(vC,1.);}`;
const VS_KULIT = UMUM + TEMPAT + `
layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;
out vec3 vR,vN,vW,vC;out vec2 vK;flat out float vB;
void main(){vec3 P,N,F;float w;int bg=int(aP.w+.5);tempat(bg,aP.xyz,aN.xyz,vec3(0,-1,0),P,N,F,w);vR=aP.xyz;vN=N;vW=P;vC=aC.rgb;vK=vec2(aN.w,aC.w);vB=aP.w;gl_Position=uVP*vec4(P,1.);}`;
const FS_KULIT = UMUM + SINAR + `
in vec3 vR,vN,vW,vC;in vec2 vK;flat in float vB;out vec4 o;
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
void main(){
 vec3 N=normalize(vN),V=normalize(uCam-vW),al=vC*mix(.55,1.02,smoothstep(.35,.95,dot(vC,vec3(.33))));float kil=0.,tebal=1.;
 float sk=uMl.z;
 if(vB<.5&&vR.z>0.){
  vec2 q=vec2(vR.x,vR.y-uMl.x)/sk;float X=abs(q.x);                          // garis mulut ω + mulut terbuka
  float bk=uMl.y,d=q.y>0.?length(vec2(X,max(0.,q.y-.030))):9.;vec2 e=vec2(X-.045,q.y);d=min(d,e.y<.004?abs(length(e)-.045):min(length(e-vec2(.045,0)),length(e+vec2(.045,0))));
  al=mix(al,vec3(.030,.010,.012),smoothstep(.0135,.0065,d)*mix(1.,smoothstep(.088,.050,X),min(1.,bk*2.)));
  if(bk>.02){vec2 m=(q-vec2(0.,-.055*bk))/vec2(.050+.018*bk,.010+.062*bk);float r=length(m);float dl=smoothstep(1.04,.94,r);vec3 dm=mix(vec3(.20,.022,.030),vec3(.06,.006,.010),smoothstep(.9,-.6,m.y));
   float ld=smoothstep(.95,.70,length((m-vec2(0.,-.62))/vec2(.74,.62)));dm=mix(dm,vec3(.86,.20,.22),ld);float tr=smoothstep(.05,-.05,abs(abs(m.x)-.52)-.12*smoothstep(.40,.95,m.y))*smoothstep(.38,.46,m.y);dm=mix(dm,vec3(.95,.93,.88),tr*bk);al=mix(al,dm,dl);kil=mix(kil,.35*ld,dl);}
  vec2 h=vec2(vR.x,vR.y-uMl.x-.066*sk)/sk;                                    // hidung segitiga tumpul
  float hd=max(abs(h.x)*.86-(h.y+.030)*.62-.006,abs(h.y)-.026)-.008+.35*sq(max(0.,abs(h.x)-.02)*3.);float hm=smoothstep(.004,-.003,hd);
  al=mix(al,vec3(.86,.26,.24),hm);kil=max(kil,hm*.8);N=normalize(mix(N,normalize(vec3(h.x*22.,h.y*26.,1.)),hm*.55));tebal=mix(tebal,1.7,hm);
 }
 if(vK.x>2.5&&vK.x<3.5){al=vC*(.55+.45*smoothstep(0.,.3,1.-abs(N.x)));tebal=1.1;}
 if(vK.x>3.5){                                                               // bantalan telapak (toe beans)
  float rp=vK.y,u=vR.x>1.?(vR.x-1.):(vR.x-1.)*.36*sk;vec2 p=vec2(u,vR.z)/rp;if(vR.y>0.){
   float d=length((p-vec2(-.10,0.))/vec2(.40,.52));for(int i=0;i<4;i++){float a=(float(i)-1.5)*.62;vec2 c=vec2(.36+.34*cos(a*1.15),.62*sin(a*1.25));d=min(d,length((p-c)/vec2(.215,.185)));}
   float m=smoothstep(1.06,.92,d);al=mix(al*1.5,vec3(.95,.38,.40),m);kil=.5*m;tebal=mix(1.1,1.5,m);}
 }
 float nl=dot(N,uL1),df=clamp(nl*.62+.38,0.,1.);df*=df;float lantai=mix(.54,1.,smoothstep(-.05,.50,vW.y));
 vec3 c=al*(vec3(1.95,1.74,1.50)*df+langit(N))*.62*tebal*lantai;vec3 H=normalize(uL1+V);c+=vec3(1.,.95,.9)*pow(max(0.,dot(N,H)),38.)*kil*.8;
 o=vec4(nada(c*uTerang),1.);
}`;
const VS_MATA = UMUM + TEMPAT + `
layout(location=0) in vec4 aP;layout(location=1) in vec4 aU;out vec2 vU;out vec3 vW,vN;flat out int vI;
void main(){vec3 P=aP.xyz,N=vec3(aU.xy*.8,.75),F=vec3(0,-1,0);float w;badan(P,N,F,w);vU=aU.xy;vW=P;vN=N;vI=int(aP.w+.5);gl_Position=uVP*vec4(P,1.);}`;
const FS_MATA = UMUM + SINAR + `
in vec2 vU;in vec3 vW,vN;flat in int vI;out vec4 o;uniform vec3 uIr1,uIr2,uKlp;uniform float uPup,uBasah;
void main(){
 vec4 m=uMt[vI];vec2 u=vU;float r=length(u);
 vec3 c=vec3(.90,.92,.90)*(1.-.45*smoothstep(.55,1.05,r));                     // putih mata (tampak saat melirik)
 vec2 g=(u-m.xy)*(1.+.10*dot(u,u));float ri=length(g)/1.06,an=atan(g.y,g.x);
 float st=vn(vec2(an*7.,ri*2.2))*.6+vn(vec2(an*19.+3.,ri*4.))*.4;
 vec3 ir=mix(uIr2*.75,uIr1*1.12,smoothstep(.95,.34,ri))*(.66+.62*st);ir*=.55+.95*smoothstep(.55,-.85,g.y);ir=mix(ir,uIr2*.10,smoothstep(.78,1.,ri));
 c=mix(c,ir,smoothstep(1.02,.96,ri));
 vec2 pr=vec2(mix(.13,.80,uPup),mix(.58,.82,uPup));float pp=length(g/pr);c=mix(vec3(.004,.005,.010),c,smoothstep(.93,1.06,pp));
 c+=uIr1*.10*smoothstep(1.25,.95,pp)*smoothstep(.9,1.05,pp);
 float ya=lidA(u.x,m.z,m.w),yb=lidB(u.x,m.z,m.w);
 c*=mix(.34,1.,smoothstep(ya+.02,ya-.42,u.y));                                // bayangan kelopak
 c*=1.18;
 vec2 k=u-m.xy*.35;c+=vec3(1.,.98,.95)*1.35*smoothstep(1.,.72,length((k-vec2(-.27,.36))/vec2(.215,.235)));c+=vec3(.80,.92,1.)*.62*smoothstep(1.,.5,length((k-vec2(.30,-.36))/vec2(.135,.115)));
 c+=vec3(.55,.70,.95)*.20*smoothstep(.62,.86,r)*smoothstep(.1,-.7,u.y)*smoothstep(1.,.9,r);
 c+=vec3(.9,.95,1.)*uBasah*.5*smoothstep(.10,.02,abs(u.y-yb-.13+.05*sin(u.x*9.+uT*2.)))*smoothstep(.9,.5,abs(u.x));   // mata berkaca-kaca
 c=mix(c,vec3(.012,.010,.014),smoothstep(.875,.955,r));                       // garis tepi mata
 float ttp=max(smoothstep(-.012,.012,u.y-ya),smoothstep(-.012,.012,yb-u.y));
 float gr=.72+.40*vn(vec2(u.x*16.,u.y*5.));vec3 N=normalize(vN);float df=clamp(dot(N,uL1)*.6+.4,0.,1.);vec3 kl=uKlp*gr*(vec3(1.9,1.7,1.5)*df*df+langit(N))*.50;
 float tepi=min(abs(u.y-ya),m.w>.03?abs(u.y-yb):9.);kl=mix(kl,vec3(.012,.009,.010),smoothstep(.105,.055,tepi)*smoothstep(1.02,.86,abs(u.x))*step(.02,max(m.z,m.w)));
 c=mix(c,kl,ttp);
 o=vec4(nada(c*mix(uTerang,1.,.4)),1.);
}`;
/* lantai: bayangan lembut di bawah tiap kucing + kolam cahaya hangat */
const VS_LANTAI = `#version 300 es
precision highp float;layout(location=0) in vec2 aP;uniform mat4 uVP;uniform float uZ;out vec3 vP;void main(){vP=vec3(aP.x*7.,0.,aP.y*3.2+uZ);gl_Position=uVP*vec4(vP,1.);}`;
const FS_LANTAI = `#version 300 es
precision highp float;in vec3 vP;out vec4 o;uniform vec4 uByg[9];uniform float uTerang;
/* karpet bundar anyaman: baris kepang melingkar, warna berselang */
vec4 karpet(vec2 p){vec2 q=(p-vec2(.34,.20))/vec2(3.02,1.66);float r=length(q);if(r>1.04)return vec4(0.);
 float br=r*8.,i=floor(min(br,7.99)),f=br-i-.5,hs=fwidth(br);float s=atan(q.y,q.x)*(11.+i*9.)+i*2.1;
 float kp=abs(sin(s+f*2.4*(mod(i,2.)<1.?1.:-1.))),hal=smoothstep(1.2,.35,fwidth(s));float sd=mix(.72,(.42+.58*kp),hal)*mix(1.,1.-2.2*f*f,smoothstep(1.,.4,hs));
 float w=mod(i,4.);vec3 c=w<.5?vec3(.030,.135,.150):w<1.5?vec3(.205,.225,.235):w<2.5?vec3(.036,.066,.115):vec3(.020,.225,.215);
 return vec4(c*sd,smoothstep(1.03,1.01,r));}
void main(){float g=0.;for(int i=0;i<9;i++){vec4 b=uByg[i];if(b.w<=0.)continue;vec2 d=(vP.xz-b.xy)/vec2(b.z,b.z*.62);float r=dot(d,d);g=max(g,b.w*(.72*exp(-r*1.05)+.28*exp(-r*.30)));}
 float k=exp(-dot(vP.xz*vec2(.34,.62),vP.xz*vec2(.34,.62)));vec3 c=vec3(.115,.170,.235)*k*uTerang;float a=k*.55;vec4 dasar=vec4(c*(1.-g)*a*1.6,max(a*.55,g*.92*smoothstep(0.,.25,k+.2)));
 vec4 kr=karpet(vP.xz);float jt=length((vP.xz-vec2(.34,.23))/vec2(3.10,1.80));dasar=mix(dasar,vec4(0.,0.,0.,max(dasar.a,.55*smoothstep(1.06,.97,jt))),smoothstep(1.06,.97,jt)*.6);
 float ln=(.42+.75*exp(-dot((vP.xz-vec2(-.6,-.1))*vec2(.34,.5),(vP.xz-vec2(-.6,-.1))*vec2(.34,.5))))*uTerang;vec3 kc=pow(kr.rgb*ln*2.1*(1.-.88*g),vec3(1./2.2));o=mix(dasar,vec4(kc,1.),kr.a);}`;
/* bola benang: benang tergulung ke banyak arah */
const VS_BOLA = `#version 300 es
precision highp float;layout(location=0) in vec2 aP;uniform mat4 uVP;uniform vec4 uBl;uniform vec3 uKn,uAt;out vec2 vU;void main(){vU=aP*1.12;gl_Position=uVP*vec4(uBl.xyz+(uKn*aP.x+uAt*aP.y)*uBl.w*1.12,1.);}`;
const FS_BOLA = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform vec3 uKn,uAt,uMk,uL1,uWr;uniform mat3 uPt;uniform float uTerang;
float gl(vec3 n,vec3 a,float f){float d=dot(n,a);return abs(sin(acos(clamp(d,-1.,1.))*f));}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){float r=length(vU);float an=atan(vU.y,vU.x);float bl=h2(vec2(floor(an*46.),3.));if(r>1.+.09*bl*bl)discard;float z=sqrt(max(0.,1.-r*r));vec3 nv=vec3(vU,z),nw=uKn*nv.x+uAt*nv.y+uMk*nv.z,n=uPt*nw;
 vec3 A[5];A[0]=normalize(vec3(1,.2,.1));A[1]=normalize(vec3(.1,1,.3));A[2]=normalize(vec3(-.4,.2,1));A[3]=normalize(vec3(.8,-.7,.4));A[4]=normalize(vec3(-.6,-.6,.7));
 float b=-1.,g=0.,sh=1.;for(int i=0;i<5;i++){float d=1.-abs(dot(n,A[i]))+.05*sin(float(i)*7.);if(d>b){sh=smoothstep(0.,.05,d-b);b=d;g=gl(n,A[i],15.);}}
 float t=pow(g,.6);vec3 c=uWr*(.30+.95*t)*(.65+.35*sh);float df=clamp(dot(nw,uL1)*.62+.38,0.,1.);c*=vec3(1.95,1.74,1.5)*df*df+vec3(.16,.2,.27);c+=vec3(.55,.75,.95)*pow(1.-z,3.)*.22;if(r>1.)c=uWr*.5;c=c*1.18;c=c/(1.+c*.6);o=vec4(pow(c*uTerang,vec3(1./2.2)),1.);}`;
/* benang yang menjuntai */
const VS_BENANG = `#version 300 es
precision highp float;layout(location=0) in vec4 aP;uniform mat4 uVP;uniform vec2 uLyr;out float vS;void main(){vec4 a=uVP*vec4(aP.xyz,1.);a.xy+=vec2(0.,aP.w)*a.w*uLyr;vS=aP.w;gl_Position=a;}`;
const FS_BENANG = `#version 300 es
precision mediump float;in float vS;out vec4 o;uniform vec3 uWr;void main(){o=vec4(pow(uWr*(.55+.3*vS)*1.5,vec3(1./2.2)),1.);}`;

return { RAS, V, RX, RY, RZ, jepit, campur, halus, acakan, lin, derau, HS, bentuk, tabung, tanamBulu, kulit, corak, sh: { VS_BULU, FS_BULU, VS_KULIT, FS_KULIT, VS_MATA, FS_MATA, VS_LANTAI, FS_LANTAI, VS_BOLA, FS_BOLA, VS_BENANG, FS_BENANG } };
})();
