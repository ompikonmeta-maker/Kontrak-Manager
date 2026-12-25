/* ================= Panggung kucing: rangka, gerak, dan gambar ================= */
const PanggungKucing = (() => {
const { V, RX, RY, RZ, jepit, campur, halus, lin } = Kucing3, { sin, cos, sqrt, exp, min, max, abs, PI } = Math, TAU = PI * 2;
/* pegas: k = kekakuan, c = redaman (1 = tidak memantul) */
const pg = (x = 0, k = 60, c = .8) => ({ x, v: 0, t: x, k, c });
const maju = (p, dt) => { p.v += ((p.t - p.x) * p.k - 2 * p.c * sqrt(p.k) * p.v) * dt; p.x += p.v * dt; };
const pg3 = (a, k, c) => a.map(x => pg(x, k, c)), nil3 = p => [p[0].x, p[1].x, p[2].x], tuju3 = (p, a) => { p[0].t = a[0]; p[1].t = a[1]; p[2].t = a[2]; };
let geo = null;                                                     // bentuk & bulu dihitung sekali per halaman, dipakai ulang bila login dibuka lagi
function siapkan(padat) {
  if (geo && geo.padat === padat) return geo;
  geo = { padat, k: Kucing3.RAS.map(r => { const K = { ...r }, W = Object.fromEntries(Object.entries(r.warna).map(([k, v]) => [k, lin(v)])); Kucing3.tabung(Kucing3.bentuk(K)); return { K, W, bulu: null, kulit: null }; }) }; return geo;
}
function* kerjakan(g, padat) { if (!g.kulit) g.kulit = Kucing3.kulit(g.K, g.W); yield; if (!g.bulu) g.bulu = yield* Kucing3.tanamBulu(g.K, g.W, padat); }
const kaliM = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };

function buka(cv, opt = {}) {
  const gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !!opt.ketat });
  if (!gl) return null;
  const G = siapkan(opt.padat || .62), tenang = !!opt.tenang, S3 = Kucing3.sh;
  // semua shader disusun di latar (kalau browser bisa), supaya halaman tidak membeku saat dibuka
  const par = gl.getExtension('KHR_parallel_shader_compile'), semuaP = [];
  const prog = (vs, fs) => { const s = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; }, p = gl.createProgram(), a = s(gl.VERTEX_SHADER, vs), b = s(gl.FRAGMENT_SHADER, fs), o = { p, a, b, u: {} }; gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); semuaP.push(o); return o; };
  let shaderSiap = false;
  function cek() {
    if (shaderSiap) return true; if (par && !semuaP.every(o => gl.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR))) return false;
    for (const { p, a, b, u } of semuaP) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error((gl.getShaderInfoLog(a) || '') + (gl.getShaderInfoLog(b) || '') + (gl.getProgramInfoLog(p) || 'gagal menyusun shader')); const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, ''); u[k] = gl.getUniformLocation(p, k); } }
    return shaderSiap = true;
  }
  const PB = prog(S3.VS_BULU, S3.FS_BULU), PK = prog(S3.VS_KULIT, S3.FS_KULIT), PM = prog(S3.VS_MATA, S3.FS_MATA), PL = prog(S3.VS_LANTAI, S3.FS_LANTAI), PO = prog(S3.VS_BOLA, S3.FS_BOLA), PN = prog(S3.VS_BENANG, S3.FS_BENANG);
  const buf = (d, t = gl.ARRAY_BUFFER, g = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, g); return b; };
  const pita = buf(new Float32Array([0, -1, 0, 1, .33, -1, .33, 1, .68, -1, .68, 1, 1, 0])), kotak = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  const vao = f => { const v = gl.createVertexArray(); gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v; };
  const at = (i, n, st, of, div) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, of); if (div) gl.vertexAttribDivisor(i, div); };
  const vKotak = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, kotak); at(0, 2, 8, 0); });
  const benangBuf = gl.createBuffer(), vBenang = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, benangBuf); at(0, 4, 16, 0); });

  /* ---------- rangka tiap kucing ---------- */
  const kcg = G.k.map((g, i) => {
    const { K, W } = g;
    const s = K.s, [hy, hz, hx, hh, hd] = K.kpl, [by, bz, bx, bh, bd] = K.bdn, rp = K.tab[0].rp;
    const c = { K, W, i, geo: g, siap: false, n: 0, nIx: 0, nIm: 0, s,
      x: pg(K.x, 40, 1), y: pg(0, 90, .5), z: pg(K.z, 40, 1), yaw: pg(0, 30, .9), sy: pg(1, 210, .32), mir: pg(0, 46, .55), con: pg(0, 46, .6), kY: pg(0, 42, .78), kP: pg(0, 48, .74), kR: pg(0, 38, .6),
      gx: pg(0, 190, .9), gy: pg(0, 190, .9), A: [pg(0, 420, .95), pg(0, 420, .95)], B: [pg(0, 260, .9), pg(0, 260, .9)], pup: pg(.55, 26, .9), mul: pg(0, 170, .72), basah: pg(0, 12, 1), bdr: pg(1, 40, 1),
      tz: [pg(0, 260, .42), pg(0, 260, .42)], tx: [pg(0, 260, .42), pg(0, 260, .42)], ty: [pg(0, 200, .5), pg(0, 200, .5)],
      lgK: pg3([0, 0, 0], 95, .30), lgB: pg3([0, 0, 0], 95, .32), pK: null, pB: null, fase: i * 1.7, napas: 0, el: [0, 1, 2, 3].map(() => ({ p: [0, 0, 0], a: [0, 0, 0], k: 0 })), elN: 0 };
    // tangan: bahu & telapak di ruang diam
    const zS = K.depan(bx * .40, K.kaki) - bz * 0, zB = K.depan(bx * .40, .16 * s);
    c.tg = [-1, 1].map(k => { const bahu = [k * bx * .36, K.kaki, zS + .035 * s], lt = [k * bx * .35, rp * .84, max(zB, zS) + .175 * s]; return { k, bahu, lt, p: pg3(lt, 120, .72), siku: pg3([0, 0, 0], 90, .8), putar: pg(0, 80, .8), uj: pg3([0, -.25, 1], 90, .85), angkat: pg(0, 90, .8) }; });
    c.kk = [-1, 1].map(k => ({ k, p: [k * (K.paha[0] + K.paha[3] * .55), rp * .82, K.paha[2] + K.paha[5] * .62], goy: pg(0, 90, .5) }));
    const [ks, pj] = K.ekor; c.ek = { ks, pj, pk: [ks * bx * .42, .15, bz - bd * .62], t: Array.from({ length: 6 }, () => null), ayun: pg(.5, 8, 1), naik: pg(0, 14, .7), cepat: pg(1, 8, 1), ph: i * 2.1 };
    return c;
  });
  /** kirim kulit & bulu satu kucing ke kartu grafis */
  function pasangGeo(c) {
    const { bulu, kulit } = c.geo; c.n = bulu.n; c.nIx = kulit.ix.length; c.nIm = kulit.im.length;
    c.vBulu = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, pita); at(0, 2, 8, 0); buf(bulu.D); for (let a = 0; a < 4; a++) at(a + 1, 4, 64, a * 16, 1); });
    c.vKulit = vao(() => { buf(kulit.v); for (let a = 0; a < 3; a++) at(a, 4, 48, a * 16); buf(kulit.ix, gl.ELEMENT_ARRAY_BUFFER); });
    c.vMata = vao(() => { buf(kulit.m); at(0, 4, 32, 0); at(1, 4, 32, 16); buf(kulit.im, gl.ELEMENT_ARRAY_BUFFER); });
    c.siap = true;
  }
  /** cicil pembuatan bulu di sela-sela layar: ±7 ms per giliran. Urutan: yang kecil dulu, Oren (paling berat) terakhir */
  let mati = false;
  function tanam(adaSatu, sekaligus) {
    const antre = [1, 3, 0, 2]; let g = null, c = null; const ch = sekaligus ? null : new MessageChannel();
    const giliran = () => { if (mati) return; const t = performance.now(); while (sekaligus || performance.now() - t < 7) { if (!g) { const i = antre.shift(); if (i == null) return; c = kcg[i]; g = kerjakan(c.geo, G.padat); } if (g.next().done) { g = null; pasangGeo(c); if (adaSatu) adaSatu(c); if (!sekaligus) break; } } ch.port2.postMessage(0); };
    if (ch) ch.port1.onmessage = giliran; giliran();
  }

  /* titik di ruang diam → dunia (sama dengan badan() di shader) */
  function titik(c, p, w) {
    const K = c.K, L = K.lhr; if (w == null) w = halus(L[1], L[2], p[1]); const nb = 1 + c.napas * exp(-(((p[1] - L[3]) / (.55 * L[3] + .1)) ** 2)) * (1 - w); let q = [p[0] * nb, p[1] - L[0], p[2] * nb];
    q = RY(c.kY.x * w, RX(c.kP.x * w, RZ(c.kR.x * w, q))); q[1] += L[0]; const k = jepit(q[1] / K.tinggi, 0, 1.3); q = RZ(c.mir.x * k, RX(c.con.x * k, q)); const g = 1 / sqrt(c.sy.x); q = [q[0] * g, q[1] * c.sy.x, q[2] * g]; q = RY(c.yaw.x, q); return [q[0] + c.x.x, q[1] + c.y.x, q[2] + c.z.x];
  }
  const arahKe = (c, p) => { let d = RY(-c.yaw.x, [p[0] - c.x.x, p[1] - c.y.x, p[2] - c.z.x]); d[1] -= c.K.kpl[0]; d[2] -= c.K.kpl[1]; return d; };      // arah dari kepala ke titik dunia

  /* ---------- kamera ---------- */
  const cam = { VP: null, pos: [0, 1.7, 12], W: 1, H: 1, px: .01, kn: [1, 0, 0], at: [0, 1, 0], mk: [0, 0, 1], proj: null, tuju: [.06, 1.16, 0], lebar: 5.35, tinggi: 3.1 };
  function ukur(w, h, dpr) {
    cam.W = w; cam.H = h; cv.width = max(2, w * dpr | 0); cv.height = max(2, h * dpr | 0); const fov = .40, asp = w / h, jarak = max(cam.tinggi / 2 / Math.tan(fov / 2), cam.lebar / 2 / (Math.tan(fov / 2) * asp)); const tj = cam.tuju, el = .115; cam.pos = [tj[0], tj[1] + sin(el) * jarak, tj[2] + cos(el) * jarak];
    const mk = V.n(V.k(cam.pos, tj)), kn = V.n(V.x([0, 1, 0], mk)), a = V.x(mk, kn), f = 1 / Math.tan(fov / 2), n = max(.3, jarak - 5), r = jarak + 8;
    const view = [kn[0], a[0], mk[0], 0, kn[1], a[1], mk[1], 0, kn[2], a[2], mk[2], 0, -V.d(kn, cam.pos), -V.d(a, cam.pos), -V.d(mk, cam.pos), 1], pr = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0];
    Object.assign(cam, { VP: kaliM(pr, view), kn, at: a, mk, jarak, fov, asp, lihat: 2 * Math.tan(fov / 2) * asp * jarak, px: 2 * Math.tan(fov / 2) * jarak / cv.height, skala: h / (2 * Math.tan(fov / 2) * jarak) });
  }
  const layar = p => { const m = cam.VP, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(x / w * .5 + .5) * cam.W, (.5 - y / w * .5) * cam.H]; };
  const sinarDari = (sx, sy) => { const x = (sx / cam.W * 2 - 1) * Math.tan(cam.fov / 2) * cam.asp, y = (1 - sy / cam.H * 2) * Math.tan(cam.fov / 2); return V.n(V.t(V.t(V.s(cam.kn, x), V.s(cam.at, y)), V.s(cam.mk, -1))); };
  const bidang = (sx, sy, z) => { const d = sinarDari(sx, sy), t = (z - cam.pos[2]) / d[2]; return V.t(cam.pos, V.s(d, t)); };
  /** kucing yang kena titik layar (sx, sy): { c, p = titik ruang diam } */
  function kena(sx, sy) {
    const d = sinarDari(sx, sy); let best = null;
    for (const c of kcg) { const uji = (q, r, w) => { const o = titik(c, q, w), e = V.k(cam.pos, o), b = e[0] * d[0] / r[0] ** 2 + e[1] * d[1] / r[1] ** 2 + e[2] * d[2] / r[2] ** 2, a = d[0] ** 2 / r[0] ** 2 + d[1] ** 2 / r[1] ** 2 + d[2] ** 2 / r[2] ** 2, k = e[0] ** 2 / r[0] ** 2 + e[1] ** 2 / r[1] ** 2 + e[2] ** 2 / r[2] ** 2 - 1, D = b * b - a * k; if (D < 0) return; const t = (-b - sqrt(D)) / a; if (!best || t < best.t) { let h = V.k(V.t(cam.pos, V.s(d, t)), o); h = RY(-c.yaw.x - c.kY.x * w, h); best = { c, t, p: V.t(q, h), kepala: w > .5 }; } };
      const [hy, hz, hx, hh, hd] = c.K.kpl, [by, bz, bx, bh, bd] = c.K.bdn; uji([0, hy, hz], [hx * 1.08, hh * 1.12, hd * 1.08], 1); uji([0, by, bz], [bx * 1.08, bh * 1.05, bd * 1.08], 0); }
    return best;
  }

  const st = { t: 0, bola: null, terang: 1 };
  /* ---------- gambar ---------- */
  const U = { tg: new Float32Array(90), rf: new Float32Array(15), tel: new Float32Array(18), tpv: new Float32Array(6), el: new Float32Array(16), ela: new Float32Array(12) };
  function kurva(k, pts, ref) { for (let i = 0; i < 6; i++) { const p = pts[i], o = (k * 6 + i) * 3; U.tg[o] = p[0]; U.tg[o + 1] = p[1]; U.tg[o + 2] = p[2]; } U.rf[k * 3] = ref[0]; U.rf[k * 3 + 1] = ref[1]; U.rf[k * 3 + 2] = ref[2]; }
  const bz2 = (a, b, c, d, t) => { const u = 1 - t, x = u * u * u, y = 3 * u * u * t, z = 3 * u * t * t, w = t * t * t; return [a[0] * x + b[0] * y + c[0] * z + d[0] * w, a[1] * x + b[1] * y + c[1] * z + d[1] * w, a[2] * x + b[2] * y + c[2] * z + d[2] * w]; };
  const TT = [-.125, .125, .375, .625, .875, 1.125];
  function pasang(c) {
    const K = c.K, s = c.s, rp = K.tab[0].rp;
    c.tg.forEach((g, i) => { const T = nil3(g.p), nk = halus(.02, .30 * s, T[1] - c.y.x - g.lt[1]), S0 = titik(c, [g.bahu[0] * (1 + .22 * nk), g.bahu[1] + .13 * s * nk, g.bahu[2] - .15 * s * nk], 0), uj = V.n(nil3(g.uj)), an = V.s(uj, K.kaki * .36), sk = nil3(g.siku); const B1 = V.t(V.c(S0, T, .30), V.t(sk, [0, -.02, 0])), B2 = V.t(V.k(T, an), V.s(sk, .5));
      kurva(i, TT.map(t => bz2(S0, B1, B2, T, t)), (() => { const a = g.putar.x, r0 = [0, -.3, -1]; return [sin(a) * g.k * .9 * abs(cos(a)), r0[1], -cos(a)]; })()); });
    c.kk.forEach((g, i) => { const a = titik(c, g.p, 0); a[1] = max(a[1], c.y.x + rp * .82); const T = V.n([g.k * .30 + g.goy.x * .3, .10 + g.goy.x * .5, 1]), p = RY(c.yaw.x, T); kurva(2 + i, TT.map(t => V.t(a, V.s(p, (t - .55) * .20 * s))), [0, -1, .001]); });
    kurva(4, c.ek.t, [c.ek.ks, .15, .35]);
    K.tel.forEach((e, i) => { const R = p => { let q = [V.d(p, e.R), V.d(p, e.U), V.d(p, e.F)]; q = RZ(-c.tz[i].x * e.k, RX(c.tx[i].x, RY(c.ty[i].x * e.k, q))); return V.t(V.t(V.s(e.R, q[0]), V.s(e.U, q[1])), V.s(e.F, q[2])); }; [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((b, j) => { const v = R(b); U.tel.set(v, i * 9 + j * 3); }); U.tpv.set(e.pv, i * 3); });
  }
  const L1 = V.n([-.52, .78, .62]), L2 = V.n([.55, .55, -.75]);
  function umum(P, c) {
    const u = P.u, K = c.K; gl.uniformMatrix4fv(u.uVP, false, cam.VP); if (u.uCam) gl.uniform3fv(u.uCam, cam.pos); if (u.uL1) gl.uniform3fv(u.uL1, L1); if (u.uL2) gl.uniform3fv(u.uL2, L2); if (u.uT) gl.uniform1f(u.uT, st.t); if (u.uTerang) gl.uniform1f(u.uTerang, st.terang);
    gl.uniform4f(u.uPos, c.x.x, c.y.x, c.z.x, c.yaw.x); gl.uniform4f(u.uBdn, c.sy.x, c.napas, c.mir.x, c.con.x); gl.uniform4f(u.uKep, c.kY.x, c.kP.x, c.kR.x, K.tinggi); gl.uniform4fv(u.uLhr, K.lhr);
    if (u.uTg) gl.uniform3fv(u.uTg, U.tg); if (u.uRf) gl.uniform3fv(u.uRf, U.rf); if (u.uTel) gl.uniformMatrix3fv(u.uTel, false, U.tel); if (u.uTpv) gl.uniform3fv(u.uTpv, U.tpv);
    if (u.uMt) gl.uniform4fv(u.uMt, [c.gx.x, c.gy.x, jepit(c.A[0].x, 0, 1), jepit(c.B[0].x, 0, 1), c.gx.x, c.gy.x, jepit(c.A[1].x, 0, 1), jepit(c.B[1].x, 0, 1)]); if (u.uMl) gl.uniform4f(u.uMl, K.mul[1], jepit(c.mul.x, 0, 1.1), c.s, 0);
  }
  let kualitas = 1;
  function gambar() {
    if (!cek()) return false;
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (api.lantai !== false) { gl.useProgram(PL.p); gl.uniformMatrix4fv(PL.u.uVP, false, cam.VP); gl.uniform1f(PL.u.uZ, 0); gl.uniform1f(PL.u.uTerang, st.terang); const by = new Float32Array(36); kcg.forEach((c, i) => { if (!c.siap) return; const h = max(0, c.y.x), k = 1 / (1 + h * 2.4); by.set([c.x.x + .05, c.z.x + .02, (c.K.bdn[2] + c.K.paha[3] * .4) * 1.14 * (1 + h * .3), .95 * k], i * 4); by.set([c.x.x, c.z.x + c.K.bdn[4] * .85, c.K.bdn[2] * .72, .5 * k], 16 + i * 4); }); if (st.bola) by.set([st.bola.p[0], st.bola.p[2], st.bola.r * 1.15 / (1 + max(0, st.bola.p[1] - st.bola.r) * .6), .8 / (1 + max(0, st.bola.p[1] - st.bola.r) * 1.6)], 32); gl.uniform4fv(PL.u.uByg, by); gl.bindVertexArray(vKotak); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }     // lantai = false: hanya kucingnya (gambar tembus pandang untuk halaman lain)
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    const tt = kcg.map(c => { const [hy, hz, hx, hh] = c.K.kpl, [by2, bz, bx, bh] = c.K.bdn; return { k: [...titik(c, [0, hy, hz], 1), (hx + hh) * .5], b: [...titik(c, [0, by2, bz], 0), (bx + min(bh, bx)) * .5] }; });
    for (const c of kcg.filter(c => c.siap).sort((a, b) => b.z.x - a.z.x)) {
      pasang(c); const K = c.K;
      gl.useProgram(PK.p); umum(PK, c); gl.bindVertexArray(c.vKulit); gl.drawElements(gl.TRIANGLES, c.nIx, gl.UNSIGNED_INT, 0);
      gl.useProgram(PM.p); umum(PM, c); const u = PM.u; gl.uniform3fv(u.uIr1, lin(K.iris[0])); gl.uniform3fv(u.uIr2, lin(K.iris[1])); gl.uniform3fv(u.uKlp, V.c(c.W.a, c.W.b, K.pola === 'polos' ? .1 : .15)); gl.uniform1f(u.uPup, jepit(c.pup.x, 0, 1.1)); gl.uniform1f(u.uBasah, c.basah.x); gl.bindVertexArray(c.vMata); gl.drawElements(gl.TRIANGLES, c.nIm, gl.UNSIGNED_SHORT, 0);
      gl.useProgram(PB.p); umum(PB, c); const b = PB.u; gl.uniform3fv(b.uLgK, nil3(c.lgK)); gl.uniform3fv(b.uLgB, nil3(c.lgB)); c.el.forEach((e, i) => { U.el.set([...e.p, e.k], i * 4); U.ela.set(e.a, i * 3); }); gl.uniform4fv(b.uEl, U.el); gl.uniform3fv(b.uElA, U.ela);
      const nB = max(1, c.n * kualitas | 0); gl.uniform1f(b.uTebal, 1 / sqrt(kualitas) * (opt.tebal || 1)); gl.uniform1f(b.uPx, cam.px); const M = K.mata; gl.uniform3fv(b.uMc, [...M[0].c, ...M[1].c]); gl.uniform3fv(b.uMr, [...M[0].R, ...M[1].R]); gl.uniform3fv(b.uMu, [...M[0].U, ...M[1].U]); gl.uniform1f(b.uMs, K.re);
      const te = []; kcg.forEach((o, i) => { if (o !== c) { const d = Math.hypot(o.x.x - c.x.x, o.z.x - c.z.x); if (d < 2.6) te.push([d, tt[i].b], [d + .2, tt[i].k]); } }); te.sort((a, b) => a[0] - b[0]); const tf = new Float32Array(16); te.slice(0, 4).forEach((e, i) => tf.set(e[1], i * 4)); gl.uniform4fv(b.uTet, tf);
      gl.bindVertexArray(c.vBulu); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 7, nB);
    }
    if (st.bola) gambarBola();
  }
  const WR = lin(opt.warnaBola || '#e94f6b');
  function gambarBola() {
    const b = st.bola; if (b.br && b.br.length > 1) { const n = b.br.length, d = new Float32Array(n * 8); b.br.forEach((p, i) => { d.set([p[0], p[1], p[2], 1, p[0], p[1], p[2], -1], i * 8); }); gl.useProgram(PN.p); gl.uniformMatrix4fv(PN.u.uVP, false, cam.VP); gl.uniform2f(PN.u.uLyr, 0, 2.2 / cam.H); gl.uniform3fv(PN.u.uWr, WR); gl.bindVertexArray(vBenang); gl.bindBuffer(gl.ARRAY_BUFFER, benangBuf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2); }
    const u = PO.u; gl.useProgram(PO.p); gl.uniformMatrix4fv(u.uVP, false, cam.VP); gl.uniform4f(u.uBl, ...b.p, b.r * b.sk.x); gl.uniform3fv(u.uKn, cam.kn); gl.uniform3fv(u.uAt, cam.at); gl.uniform3fv(u.uMk, cam.mk); gl.uniform3fv(u.uL1, L1); gl.uniform3fv(u.uWr, WR); gl.uniform1f(u.uTerang, st.terang); gl.uniformMatrix3fv(u.uPt, false, b.pt); gl.bindVertexArray(vKotak); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /* ---------- fisika per langkah ---------- */
  function langkah(dt) {
    st.t += dt; const t = st.t;
    for (const c of kcg) {
      for (const p of [c.x, c.y, c.z, c.yaw, c.sy, c.mir, c.con, c.kY, c.kP, c.kR, c.gx, c.gy, ...c.A, ...c.B, c.pup, c.mul, c.basah, c.bdr, ...c.tz, ...c.tx, ...c.ty]) maju(p, dt);
      for (const g of c.tg) { for (const p of [...g.p, ...g.siku, ...g.uj, g.putar]) maju(p, dt); } for (const g of c.kk) maju(g.goy, dt);
      c.fase += dt * (c.lajuNapas || 1.55); c.napas = .020 * sin(c.fase) * (c.dalamNapas || 1);
      for (const e of c.el) e.k *= exp(-dt * (e.aktif ? 0 : 1.5));
      // inersia bulu
      const pk = titik(c, [0, c.K.kpl[0] + c.K.kpl[3] * .4, c.K.kpl[1]], 1), pb = titik(c, [0, c.K.bdn[0], c.K.bdn[1]], 0); if (c.pK) { const vk = V.s(V.k(pk, c.pK), 1 / dt), vb = V.s(V.k(pb, c.pB), 1 / dt); for (let i = 0; i < 3; i++) { c.lgK[i].t = jepit(-vk[i] * .30, -1.2, 1.2); c.lgB[i].t = jepit(-vb[i] * .30, -1.2, 1.2); maju(c.lgK[i], dt); maju(c.lgB[i], dt); } } c.pK = pk; c.pB = pb;
      // ekor: rantai yang mengejar bentuk sasaran, ujung paling lambat
      const E = c.ek; maju(E.ayun, dt); maju(E.naik, dt); maju(E.cepat, dt); E.ph += dt * 1.35 * E.cepat.x; const sg = E.pj * c.s / 4.4; let p = titik(c, E.pk, 0), a = .02; const ar = [];
      for (let i = 0; i < 6; i++) { ar.push(p); const f = i / 5; a = (.10 + .30 * i + E.naik.x * (1.1 - .1 * i)) + sin(E.ph - i * .72) * .34 * E.ayun.x * (f + .10) + .14 * sin(E.ph * .37 + 1); const zz = -.30 + .32 * f + .22 * sin(E.ph * .6 - i * .5) * f; p = V.t(p, V.s(V.n([E.ks * cos(a), sin(a), zz]), sg)); }
      for (let i = 0; i < 6; i++) { if (!E.t[i]) E.t[i] = ar[i].slice(); else { const k = 1 - exp(-dt * (26 - 3.4 * i)); for (let j = 0; j < 3; j++) E.t[i][j] += (ar[i][j] - E.t[i][j]) * k; E.t[i][1] = max(E.t[i][1], .085 * c.s); } if (i === 0) E.t[0] = ar[0].slice(); }
    }
  }
  const api = { gl, cv, cek, kcg, tanam, st, cam, titik, arahKe, layar, bidang, kena, ukur, gambar, langkah, tenang, pg, maju, tuju3, nil3, get kualitas() { return kualitas; }, set kualitas(v) { kualitas = v; }, buang() { mati = true; const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
  return api;
}
return { buka, siapkan, pg, maju };
})();
