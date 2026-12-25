/* ================= Kucing tinta: gambar datar seperti video rujukan pengguna =================
   Bentuk kepala = tiga bola pipih yang diputar (menoleh, mendongak), diratakan jadi satu warna; mata, hidung, kumis, telinga ikut berputar.
   Satuan: 1 = setengah lebar kepala. x ke kanan, y ke bawah, z ke arah penonton. Semua lewat canvas 2D: tidak butuh kartu grafis. */
const KucingTinta = (() => {
const { sin, cos, sqrt, abs, min, max, PI, exp, hypot, atan2, floor } = Math, TAU = PI * 2;
const campur = (a, b, t) => a + (b - a) * t, jepit = (v, a, b) => max(a, min(b, v)), halus = (a, b, x) => { const t = jepit((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const acakBenih = s => () => (s = s * 16807 % 2147483647) / 2147483647;

/* ---------- warna: b badan, d dalam telinga, i mata, h hidung, m mulut, j jahitan & mata tertutup, k kumis ---------- */
const WARNA = {
  hitam: { b: '#0B0B0E', d: '#2E2E32', i: '#F7DC82', i2: '#EBC45C', h: '#F6A9B8', m: '#43434A', j: '#F3EFE6', k: '#FFFFFF', g: '#55555F' },
  oren: { b: '#E88A3E', d: '#F9C79A', i: '#F9EFB4', i2: '#E9D77E', h: '#E0607A', m: '#6B2F10', j: '#FFE6C9', k: '#FFFFFF', g: '#B75F1E' },
  tosca: { b: '#2FA596', d: '#8FDACB', i: '#F9E596', i2: '#EBCB62', h: '#F9A7B2', m: '#0C4A44', j: '#D3F5EC', k: '#FFFFFF', g: '#1B766B' },
  kuning: { b: '#EDBE4B', d: '#FBE6AF', i: '#FFFBE2', i2: '#EFE0A2', h: '#E0607A', m: '#74501A', j: '#FFF4D2', k: '#FFFFFF', g: '#BC8D22' },
  abu: { b: '#7D8794', d: '#B4BCC6', i: '#F7DC82', i2: '#E6BF56', h: '#F6A9B8', m: '#343B45', j: '#E7ECF1', k: '#FFFFFF', g: '#59626E' }
};

/* ---------- bentuk kepala ---------- */
const BOLA = [[0, -.12, -.10, .95, .60, .74], [0, .22, -.04, 1, .60, .76], [0, .22, .34, .56, .40, .40]];      // tengkorak, pipi, moncong: pusat xyz lalu jari-jari
const TELINGA = [[1.0, .10, -.16], [1.05, -.64, -.16], [.775, -1.44, -.10], [.50, -1.04, .02], [.17, -.60, .06]];   // pangkal luar, tengah luar, ujung, tengah dalam, pangkal dalam
const DALAM = [[.88, -.40, -.05], [.80, -1.24, -.03], [.36, -.60, .10]];                                         // daun telinga bagian dalam: bawah luar, ujung, bawah dalam
const MATA = [.41, -.10, .60], RM = .262, KUMIS = [[.50, .15, 1.12, -.08, -.03], [.53, .22, 1.24, .21, -.05], [.51, .29, 1.14, .50, -.07]], ALIS = [[.27, -.56, .20, -.94], [.40, -.56, .46, -.90]];

function buat(warna, o = {}) {
  const W = WARNA[warna], R = acakBenih(o.benih || 11), lebar = o.lebar || 1, badan = o.badan || 1;
  // goresan bulu di tepi: letaknya tetap (dipilih sekali), jadi tidak berkedip saat bergerak
  const goresK = Array.from({ length: 38 }, (_, i) => ({ t: (i + R() * .9) / 38 * TAU, p: .03 + .05 * R(), m: .08 + .34 * R(), d: R() })), goresB = Array.from({ length: 30 }, (_, i) => ({ s: i % 2 ? 1 : -1, t: (i + R()) / 30, p: .05 + .07 * R(), m: .06 + .22 * R(), d: R() })),
    goresT = [0, 1].map(() => Array.from({ length: 18 }, (_, i) => ({ t: (i + R() * .9) / 18, p: .03 + .05 * R(), m: .10 + .3 * R(), d: R() }))), arsir = [0, 1].map(() => Array.from({ length: 15 }, (_, i) => ({ u: (i + .3 + .5 * R()) / 15, p: .09 + .30 * R() * R() + (i < 3 ? .12 : 0), l: (R() - .5) * .12 }))), bintik = Array.from({ length: 11 }, () => ({ x: (R() < .5 ? -1 : 1) * (.45 + .4 * R()), y: .10 + R() * .55, p: .03 + .03 * R() }));

  /** gambar satu kucing. p = pose; g sudah digeser ke titik tengah kepala saat diam, skala 1 satuan = 1 */
  function gambar(g, p, tebal) {
    const ca = cos(p.yw), sa = sin(p.yw), cp = cos(p.pt), sp = sin(p.pt), c5 = cos(p.yw * .5), s5 = sin(p.yw * .5);
    const T = (x, y, z) => { x *= lebar; const X = x * ca + z * sa, Z = -x * sa + z * ca; return [X, y * cp - Z * sp, y * sp + Z * cp]; };
    const garis = (w, c) => { g.lineWidth = max(w, tebal); g.strokeStyle = c; };
    g.lineCap = g.lineJoin = 'round';
    const lehY = .60, bw = (1.06 + p.napas * .016) * badan, dasar = p.dasar, hx = p.hx, hy = p.hy;

    /* ---- siluet kepala: elips hasil putaran tiap bola ---- */
    const E = BOLA.map(([x, y, z, a, b, c]) => { a *= lebar; const q = T(x / 1, y, z), m0 = ca * a, m2 = sa * c, n0 = sa * sp * a, n1 = cp * b, n2 = -ca * sp * c, A = m0 * m0 + m2 * m2, B = m0 * n0 + m2 * n2, C = n0 * n0 + n1 * n1 + n2 * n2, l1 = sqrt(A), l2 = B / l1, l3 = sqrt(max(1e-6, C - l2 * l2)); return { x: q[0], y: q[1], l1, l2, l3 }; });
    const pada = (e, t) => [e.x + e.l1 * cos(t), e.y + e.l2 * cos(t) + e.l3 * sin(t)], diDalam = (e, x, y, s = 1) => { const u = (x - e.x) / e.l1, v = (y - e.y - e.l2 * u) / e.l3; return u * u + v * v < s; };
    const kepala = new Path2D(); for (const e of E) { for (let i = 0; i <= 40; i++) { const q = pada(e, i / 40 * TAU); i ? kepala.lineTo(...q) : kepala.moveTo(...q); } kepala.closePath(); }

    /* ---- telinga ---- */
    const telinga = [-1, 1].map((k, i) => {
      const f = p.tl[i], w = p.tw[i], pv = [.60, -.52, -.05];                                                  // f = rebah ke samping (0…1), w = kedutan
      const put = ([x, y, z]) => { let a = x - pv[0], b = y - pv[1]; const r = .95 * f + w, c = cos(r), s = sin(r), l = halus(-.1, -.8, b); const xx = a * c - b * s, yy = a * s + b * c; a = campur(a, xx, .25 + .75 * l); b = campur(b, yy, .25 + .75 * l) * (1 - .16 * f); const o = T(k * pv[0], pv[1], pv[2]), X = k * a * lebar, Z = z - pv[2] - .10 * f * l; return [o[0] + X * c5 + Z * s5, o[1] + b * cp - (Z * c5 - X * s5) * sp]; };
      const q = TELINGA.map(put), d = DALAM.map(put), jl = new Path2D(), [L0, L1, U, D1, D0] = q, mm = (a, b, t) => [campur(a[0], b[0], t), campur(a[1], b[1], t)], u1 = mm(U, L1, .28), u2 = mm(U, D1, .34);
      jl.moveTo(L0[0], L0[1]); jl.quadraticCurveTo(L1[0], L1[1], u1[0], u1[1]); jl.quadraticCurveTo(U[0], U[1], u2[0], u2[1]); jl.quadraticCurveTo(D1[0], D1[1], D0[0], D0[1]); jl.lineTo(0, .1); jl.closePath();
      const bz = (a, b, c, t) => { const s = 1 - t; return [s * s * a[0] + 2 * s * t * b[0] + t * t * c[0], s * s * a[1] + 2 * s * t * b[1] + t * t * c[1]]; }, tepi = t => t < .5 ? bz(L0, L1, u1, t * 2) : bz(u2, D1, D0, t * 2 - 1);
      return { k, jl, tepi, d, U };
    });

    /* ---- badan: tiang yang melebar ke bawah, leher ikut kepala ---- */
    const lh = .80 * badan * (1 - .05 * abs(sin(p.yw))), nx = -sin(p.rl) * lehY + hx, ny = hy + cos(p.rl) * lehY - .02, sisi = (s, t) => { const x0 = nx + s * lh, x3 = s * bw, y3 = dasar, x1 = x0 + s * .07, y1 = ny + (y3 - ny) * .30, x2 = x3 - s * .02, y2 = ny + (y3 - ny) * .60, u = 1 - t; return [u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * ny + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]; };
    const tubuh = new Path2D(); tubuh.moveTo(nx, ny - .4); tubuh.lineTo(nx - lh * .86, ny - .16); for (let i = 0; i <= 14; i++) tubuh.lineTo(...sisi(-1, i / 14)); for (let i = 14; i >= 0; i--) tubuh.lineTo(...sisi(1, i / 14)); tubuh.lineTo(nx + lh * .86, ny - .16); tubuh.closePath();

    g.save(); g.translate(0, p.lompat);
    /* badan */
    g.fillStyle = W.b; g.fill(tubuh); garis(.013, W.b); g.beginPath();
    for (const r of goresB) { const a = sisi(r.s, r.t), b = sisi(r.s, min(1, r.t + .02)), n = atan2(b[1] - a[1], b[0] - a[0]) - r.s * r.m; g.moveTo(a[0] - r.s * .01, a[1]); g.lineTo(a[0] + cos(n) * r.p, a[1] + sin(n) * r.p); } g.stroke();
    garis(.012, W.j); g.globalAlpha = .9; g.beginPath(); for (const r of goresB) { if (r.d < .42 || r.t < .03) continue; const a = sisi(r.s, r.t), b = sisi(r.s, min(1, r.t + .018 * (1 + r.d))); g.moveTo(a[0] - r.s * .045, a[1]); g.lineTo(b[0] - r.s * .045, b[1]); } g.stroke();
    garis(.012, W.g); g.globalAlpha = .55; g.beginPath(); for (const b of bintik) { const x = nx * .6 + b.x * lh, y = ny + b.y; if (y < dasar) { g.moveTo(x, y); g.lineTo(x + b.x * .02, y + b.p); } } g.stroke(); g.globalAlpha = 1;

    /* kepala */
    g.save(); g.translate(hx, hy); g.rotate(p.rl); g.scale(1 / sqrt(p.gp), p.gp);
    const lancip = (a, m, b, w) => { const n = atan2(b[1] - a[1], b[0] - a[0]) + PI / 2, u = cos(n) * w, v = sin(n) * w; g.moveTo(a[0] - u * .5, a[1] - v * .5); g.quadraticCurveTo(m[0] - u, m[1] - v, b[0], b[1]); g.quadraticCurveTo(m[0] + u, m[1] + v, a[0] + u * .5, a[1] + v * .5); }, isi = (w, c) => { g.fillStyle = c; g.beginPath(); return max(w, tebal * .62); };
    const kumis = (c, w) => { w = isi(w, c); for (const k of [-1, 1]) for (const [x, y, x2, y2, lk] of KUMIS) { const a = T(k * x, y, .56), l = p.ks + .02 * sin(p.t * 1.7 + x2 * 9), b = T(k * x2, y2 + l * (y2 + .4) + p.sedih * .16, .30), m = T(k * (x + x2) * .5, (y + y2) * .5 + lk, .52); lancip(a, m, b, w); } g.fill(); };
    const alis = (c, w) => { w = isi(w, c); for (const k of [-1, 1]) for (const [x, y, x2, y2] of ALIS) { const a = T(k * x, y, .46), b = T(k * x2 + p.ks * .1, y2 + .22 * p.sedih, .42), m = T(k * (x + x2) * .5 - k * .02, (y + y2) * .5, .46); lancip(a, m, b, w); } g.fill(); };
    const wl = typeof p.luar === 'function' ? p.luar(g) : p.luar; kumis(wl, .0095); alis(wl, .008);                                                          // di luar badan: garis gelap
    g.fillStyle = W.b; for (const e of telinga) g.fill(e.jl); g.fill(kepala);
    for (const e of telinga) {                                                                         // bagian dalam telinga + arsiran
      const [a, u, b] = e.d, lebarD = abs((a[0] - b[0]) * (u[1] - b[1]) - (a[1] - b[1]) * (u[0] - b[0])); if (lebarD < .02) continue;
      const j = new Path2D(), m1 = [campur(a[0], u[0], .5) + (a[0] - b[0]) * .10, campur(a[1], u[1], .5)], m2 = [campur(b[0], u[0], .55) + (a[0] - b[0]) * -.02, campur(b[1], u[1], .55) + (a[1] - u[1]) * -.10], mb = [campur(a[0], b[0], .45), campur(a[1], b[1], .45) - .03], ua = [campur(u[0], a[0], .10), campur(u[1], a[1], .10)], ub = [campur(u[0], b[0], .12), campur(u[1], b[1], .12)], aa = [campur(a[0], u[0], .10), campur(a[1], u[1], .10)], ab = [campur(a[0], b[0], .16), campur(a[1], b[1], .16)];
      j.moveTo(aa[0], aa[1]); j.quadraticCurveTo(m1[0], m1[1], ua[0], ua[1]); j.quadraticCurveTo(u[0], u[1], ub[0], ub[1]); j.quadraticCurveTo(m2[0], m2[1], b[0], b[1]); j.quadraticCurveTo(mb[0], mb[1], ab[0], ab[1]); j.quadraticCurveTo(a[0], a[1], aa[0], aa[1]); j.closePath();
      g.fillStyle = W.d; g.fill(j); g.save(); g.clip(j); garis(.010, W.b); g.beginPath();
      for (const r of arsir[e.k < 0 ? 0 : 1]) { const x = campur(b[0], a[0], r.u * .92), y = campur(b[1], a[1], r.u * .92) + .02, ux = u[0] - x, uy = u[1] - y; g.moveTo(x, y); g.quadraticCurveTo(x + ux * r.p * .5 + r.l * .4, y + uy * r.p * .5, x + ux * r.p + r.l * .3, y + uy * r.p); } g.stroke(); g.restore();
    }
    /* bulu di tepi kepala & telinga */
    const tf = g.getTransform(), dlmTel = (x, y) => telinga.some(e => g.isPointInPath(e.jl, tf.a * x + tf.c * y + tf.e, tf.b * x + tf.d * y + tf.f)); garis(.013, W.b); g.beginPath(); const jt = [];
    E.forEach((e, n) => { if (n > 1) return; for (const r of goresK) { const a = pada(e, r.t), b = pada(e, r.t + (cos(r.t) > 0 ? .05 : -.05)); if (E.some((o, i) => i !== n && diDalam(o, a[0], a[1], .98))) continue; const s = a[0] > e.x ? 1 : -1, tg = atan2(b[1] - a[1], b[0] - a[0]) - s * r.m; g.moveTo(a[0], a[1]); g.lineTo(a[0] + cos(tg) * r.p, a[1] + sin(tg) * r.p); if (r.d > .4) jt.push([a, b, e]); } });
    for (const e of telinga) for (const r of goresT[e.k < 0 ? 0 : 1]) { const a = e.tepi(r.t), b = e.tepi(min(1, r.t + .03)), nk = r.t < .5 ? 1 : -1, tg = atan2((b[1] - a[1]) * nk, (b[0] - a[0]) * nk), s = e.k * (r.t < .5 ? 1 : -1); g.moveTo(a[0], a[1]); g.lineTo(a[0] + cos(tg + s * r.m) * r.p, a[1] + sin(tg + s * r.m) * r.p); if (r.d > .35 && r.t > .06 && r.t < .97) jt.push([a, b, null, s, tg]); }
    g.stroke(); garis(.012, W.j); g.globalAlpha = .92; const jh = [];
    for (const [a, b, e, s, tg] of jt) { let q, w; if (e) { q = [e.x + (a[0] - e.x) * .957, e.y + (a[1] - e.y) * .957]; w = [e.x + (b[0] - e.x) * .957, e.y + (b[1] - e.y) * .957]; if (dlmTel(a[0], a[1]) || a[1] > lehY - .06) continue; } else { const nx2 = -sin(tg) * -s * .042, ny2 = cos(tg) * -s * .042, d = hypot(b[0] - a[0], b[1] - a[1]) || 1; q = [a[0] + nx2, a[1] + ny2]; w = [q[0] + cos(tg) * min(.05, d), q[1] + sin(tg) * min(.05, d)]; if (E.some(o => diDalam(o, a[0], a[1], .96))) continue; } jh.push([q, w]); }
    g.beginPath(); for (const [q, w] of jh) { g.moveTo(q[0], q[1]); g.lineTo(campur(q[0], w[0], .55), campur(q[1], w[1], .55)); } g.stroke(); g.globalAlpha = 1;

    /* mata */
    for (const k of [-1, 1]) {
      const i = k < 0 ? 0 : 1, al = .30 * k, n = [sin(al), 0, cos(al)], c = T(k * MATA[0], MATA[1] + p.my, MATA[2]), vx = T(cos(al) / lebar, 0, -sin(al)), vy = T(0, 1, .06), nz = -n[0] * sa * 1 + n[2] * ca; if (nz * cp < .12) continue;
      const a = jepit(p.A[i], 0, 1), sn = jepit(p.sn, 0, 1), r = RM * (1 + .05 * p.pup);
      g.save(); g.transform(vx[0] * r, vx[1] * r, vy[0] * r, vy[1] * r, c[0], c[1]); g.fillStyle = W.b; g.beginPath(); g.arc(0, 0, 1.24, 0, TAU); g.fill();
      const yT = campur(-1.02, .10, a), yB = campur(1.02, .16, a), lkT = campur(-.02, .16, a) - .62 * sn * a, lkB = campur(.02, .16, a) - .62 * sn * a, tutup = a > .93;
      if (!tutup) {
        g.save(); if (a > .02) { g.beginPath(); g.moveTo(-1.1, yT - .02); g.quadraticCurveTo(0, yT + lkT, 1.1, yT + .06 * a); g.lineTo(1.1, yB); g.quadraticCurveTo(0, yB + lkB, -1.1, yB - .04 * a); g.closePath(); g.clip(); }
        g.fillStyle = W.i; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill();
        const rp = campur(.58, .78, p.pup), gl = hypot(p.gx, p.gy) || 1, mx = min(1, (1.0 - rp - .05) / gl), px = p.gx * mx, py = p.gy * mx; g.fillStyle = '#0A0A0C'; g.beginPath(); g.arc(px, py, rp, 0, TAU); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(px * .5 - .45, py * .5 - .41, .185 * (1 + .25 * p.basah), .245 * (1 + .25 * p.basah), .18, 0, TAU); g.fill(); g.beginPath(); g.arc(px * .5 - .22, py * .5 - .18, .040, 0, TAU); g.fill();
        if (p.basah > .03) { g.globalAlpha = p.basah; g.beginPath(); g.ellipse(px * .8 + .30, py * .8 + .36, .15, .11, -.5, 0, TAU); g.fill(); g.globalAlpha = 1; }
        g.restore(); if (a > .30) { g.lineWidth = .055; g.strokeStyle = W.j; g.beginPath(); g.moveTo(-.94, yT + .02); g.quadraticCurveTo(0, yT + lkT, .94, yT + .07 * a); g.stroke(); }
      } else { g.lineWidth = campur(.07, .115, sn); g.strokeStyle = warna === 'hitam' ? W.j : W.m; g.beginPath(); const q = campur(.10, .12, sn), l = campur(.26, -.62, sn); g.moveTo(-.86, q + .10 * sn); g.quadraticCurveTo(0, q + l, .86, q + .10 * sn); g.stroke(); }
      g.restore();
    }
    /* hidung & mulut */
    { const c = T(0, .085 + p.my, .74), l = T(-.052, .058 + p.my, .73), r = T(.052, .058 + p.my, .73), b = T(0, .112 + p.my, .73); g.fillStyle = g.strokeStyle = W.h; g.lineWidth = .02; g.beginPath(); g.moveTo(l[0], l[1]); g.quadraticCurveTo(c[0], c[1] - .055, r[0], r[1]); g.lineTo(b[0], b[1]); g.closePath(); g.fill(); g.stroke();
      const o = jepit(p.mul, 0, 1), sn = p.senyum, y0 = .165 + p.my, z = .72; garis(.016, W.m);
      if (o > .04) { const a = T(-.085 - .03 * o, .235 + p.my, z), d = T(.085 + .03 * o, .235 + p.my, z), e = T(0, .24 + .30 * o + p.my, z - .05), t = T(0, .205 + p.my, z); g.fillStyle = warna === 'hitam' ? '#7A2A38' : '#5A1524'; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(t[0], t[1], d[0], d[1]); g.bezierCurveTo(d[0] + .02, e[1], a[0] - .02, e[1], a[0], a[1]); g.fill(); g.save(); g.clip(); g.fillStyle = '#F28CA0'; g.beginPath(); g.ellipse(e[0], e[1] + .02 - .06 * o, .085, .08 * o + .01, 0, 0, TAU); g.fill(); g.restore(); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(t[0], t[1], d[0], d[1]); g.moveTo(t[0], t[1]); g.lineTo(...T(0, y0, z).slice(0, 2)); g.stroke(); }
      else { const a = T(0, y0, z), b2 = T(0, y0 + .065, z), sl = k => { const e = T(k * campur(.088, .125, sn), y0 + campur(.132, .055, sn), z - .03), m = T(k * campur(.045, .065, sn), y0 + campur(.082, .165, sn), z); g.moveTo(b2[0], b2[1]); g.quadraticCurveTo(m[0], m[1], e[0], e[1]); }; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b2[0], b2[1]); sl(-1); sl(1); g.stroke(); } }
    /* kumis & alis di atas badan: putih, dipotong tepi kucing */
    { const c = new Path2D(kepala); for (const e of telinga) c.addPath(e.jl); g.save(); g.clip(c); kumis(W.k, .0095); alis(W.k, .008); g.restore(); }
    g.restore();
    /* tangan */
    for (const k of [-1, 1]) {
      const u = p.tg[k < 0 ? 0 : 1]; if (u < .02) continue; const sh = p.ts[k < 0 ? 0 : 1], e = keBadan(p, k * .43, MATA[1] + p.my + sh, .60), a0 = [k * .70 * bw, max(ny + 1.0, dasar * .8) + (1 - u) * .5], b = [campur(k * .74, e[0], u), campur(dasar + .55, e[1] + .02, u)], c = [campur(k * .95 * badan, k * .62 * badan + b[0] * .42, u), campur(dasar, ny + .16, u)], a = campur(.7, atan2(b[1] - c[1], b[0] - c[0]) + PI / 2, u);
      const jl = new Path2D(); jl.moveTo(a0[0], a0[1] + .5); jl.quadraticCurveTo(c[0], c[1], b[0], b[1]);
      const tp = new Path2D(); tp.ellipse(b[0], b[1], .315, .285, a * .55, 0, TAU); g.save(); { const pot = new Path2D(); pot.rect(-9, -9, 18, 9 + dasar); g.clip(pot); } g.lineWidth = .505; g.strokeStyle = W.g; g.stroke(jl); g.lineWidth = .035; g.stroke(tp); g.lineWidth = .47; g.strokeStyle = W.b; g.stroke(jl); g.fillStyle = W.b; g.fill(tp);
      g.translate(b[0], b[1]); g.rotate(a * .55); garis(.020, W.g); g.beginPath(); for (const x of [-.10, .10]) { g.moveTo(x, -.262); g.quadraticCurveTo(x * .9, -.18, x * .92, -.11); } g.stroke(); garis(.012, W.j); g.globalAlpha = .85; g.beginPath(); for (const [x, y] of [[-.27, -.04], [-.265, .07], [.27, -.06], [.268, .05], [-.21, -.165], [.21, -.17]]) { g.moveTo(x, y); g.lineTo(x * 1.0, y + .035); } g.stroke(); g.restore();
    }
    g.restore();
  }
  /** titik di kepala (x, y, z) → koordinat badan setelah kepala menoleh, miring, dan bergeser */
  function keBadan(p, x, y, z) { const ca = cos(p.yw), sa = sin(p.yw), cp = cos(p.pt), sp = sin(p.pt), X = x * lebar * ca + z * sa, Z = -x * lebar * sa + z * ca, Y = y * cp - Z * sp, u = X / sqrt(p.gp), v = Y * p.gp, c = cos(p.rl), s = sin(p.rl); return [u * c - v * s + p.hx, u * s + v * c + p.hy]; }
  return { gambar, keBadan, W, lebar, badan };
}
const DIAM = () => ({ yw: 0, pt: 0, rl: 0, hx: 0, hy: 0, gp: 1, gx: 0, gy: 0, A: [0, 0], sn: 0, senyum: 0, pup: .5, basah: 0, my: 0, tl: [0, 0], tw: [0, 0], mul: 0, ks: 0, sedih: 0, tg: [0, 0], ts: [0, 0], napas: 0, lompat: 0, dasar: 2.2, t: 0, luar: '#15151a' });
return { buat, DIAM, WARNA, campur, jepit, halus, acakBenih, RM };
})();
