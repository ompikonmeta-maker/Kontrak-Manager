/* ================= Otak kucing: suasana hati, kebiasaan kecil, bola benang, elusan =================
   KU.mood: 'diam' | 'ngetik' (username) | 'malu' (password) | 'intip' (password ditampilkan) | 'sedih' | 'senang'
   KU.main(true) = bola benang selama menunggu server. */
const KucingHidup = (() => {
const { V, RY, jepit, campur, halus } = Kucing3, { sin, cos, sqrt, exp, min, max, abs, PI } = Math, TAU = PI * 2;
const R = (a, b) => a + Math.random() * (b - a), pilih = a => a[Math.random() * a.length | 0];
const SIFAT = {                                                                // tiap kucing punya sifat sendiri
  biru: { kedip: [3.2, 7], aksi: ['kedipLambat', 'telinga', 'lirik', 'lirik', 'miring', 'toleh'], tidur: 34, lelap: 1.1 },
  tosca: { kedip: [1.8, 4.6], aksi: ['miring', 'miring', 'telinga', 'toleh', 'cium', 'garuk', 'lirik'], tidur: 30, lelap: 1.5 },
  oren: { kedip: [2.4, 6], aksi: ['nguap', 'colek', 'jilat', 'telinga', 'lirik', 'goyangKaki', 'miring'], tidur: 26, lelap: .95 },
  kuning: { kedip: [2, 5], aksi: ['ngantuk', 'telinga', 'toleh', 'jilat', 'kedipLambat', 'nguap'], tidur: 19, lelap: 1.2 }
};
function hidupkan(P, opt = {}) {
  const kcg = P.kcg, suara = opt.suara || (() => {}), tenang = P.tenang;
  const KU = { mood: 'diam', bungkam: false, tuju: null, field: null, ketikT: -9, sentuh: null, sejak: 0, tidur: false, aktifT: 0, emote: [] };
  const emo = (c, jenis, dy = 0) => KU.emote.push({ c, jenis, t: 0, dy, x: R(-.12, .12), m: jenis === 'z' ? 2.6 : 1.5 });
  kcg.forEach(c => Object.assign(c, { sifat: SIFAT[c.K.id], kedipT: R(.6, 3), kedip: null, aksiT: R(1.5, 5) + c.i, aksi: null, masuk: { t: -1e9 }, elusK: 0, bobo: 0, bangun: 0, gesit: R(.85, 1.15), tatap: null, loncatT: -1, acuh: R(0, 9), tl: [0, 0], mulT: 0, zT: 0 }));

  /* ---------- kelopak mata ---------- */
  function berkedip(c, lama = .10, dobel) { if (!c.kedip) c.kedip = { t: 0, lama, dobel }; }
  const lelapkan = (c, a, b, i = null) => { for (const j of [0, 1]) if (i == null || i === j) { c.A[j].t = a; c.B[j].t = b; } };

  /* ---------- tangan ---------- */
  function tanganDiam(c, i) { const g = c.tg[i]; let q = RY(c.yaw.x * .5, g.lt); q = [q[0] + c.x.x, g.lt[1] + max(0, c.y.x), q[2] + c.z.x]; P.tuju3(g.p, q); P.tuju3(g.siku, [0, 0, 0]); g.putar.t = 0; P.tuju3(g.uj, [g.k * .10, -.18, 1]); }
  function tanganKe(c, i, p, siku, uj, putar) { const g = c.tg[i]; P.tuju3(g.p, p); P.tuju3(g.siku, siku || [g.k * .18, -.12, .16]); P.tuju3(g.uj, uj || [0, 1, .2]); g.putar.t = putar || 0; }
  function tutupMata(c, i, turun = 0) { const e = c.K.mata[i], k = i ? 1 : -1, p = P.titik(c, V.t(e.c, [k * .010 * c.s, (-.055 - turun) * c.s, .150 * c.s]), 1); tanganKe(c, i, p, [k * .30 * c.s, -.16 * c.s, .20 * c.s], [-k * .42, 1, .10], 0); }

  /* ---------- kebiasaan kecil: fungsi(c, t detik, a) → true bila selesai ---------- */
  const AKSI = {
    kedipLambat: (c, t) => { const a = halus(0, .5, t) * halus(1.7, 1.1, t); lelapkan(c, a, a * .15); c.kP.t += a * .05; return t > 1.8; },
    telinga: (c, t, a) => { if (!a.i) a.i = pilih([1, 2]); const k = a.i - 1, w = t < .42 ? sin(t * 48) * exp(-t * 4) : 0; c.tz[k].t += .42 * w; c.ty[k].t += .5 * w; return t > .6; },
    lirik: (c, t, a) => { if (!a.g) a.g = [pilih([-1, 1]) * R(.14, .24), R(-.05, .10)]; const k = halus(0, .1, t) * halus(1.9, 1.7, t); c.gx.t = campur(c.gx.t, a.g[0], k); c.gy.t = campur(c.gy.t, a.g[1], k); return t > 1.9; },
    miring: (c, t, a) => { if (!a.k) { a.k = pilih([-1, 1]) * R(.20, .34); suara('tanya', c, .5); } const k = halus(0, .3, t) * halus(2.1, 1.7, t); c.kR.t += a.k * k; c.pup.t += .3 * k; c.tz[a.k > 0 ? 1 : 0].t += .15 * k; return t > 2.2; },
    toleh: (c, t, a) => { if (!a.o) { const l = kcg.filter(o => o !== c && !o.masuk); if (!l.length) return true; a.o = pilih(l); a.d = R(1.2, 2.2); } const d = P.arahKe(c, P.titik(a.o, [0, a.o.K.kpl[0], 0], 1)), k = halus(0, .3, t) * halus(a.d + .4, a.d, t); c.kY.t = campur(c.kY.t, jepit(Math.atan2(d[0], max(.35, d[2])), -.75, .75), k); c.kP.t = campur(c.kP.t, jepit(-d[1] * .16, -.2, .25), k); c.gx.t = campur(c.gx.t, jepit(d[0] * .3, -.22, .22), k); return t > a.d + .5; },
    nguap: (c, t, a) => { const k = halus(0, .55, t) * halus(1.75, 1.35, t); c.mul.t = 1.05 * k; lelapkan(c, k * 1, 0); c.kP.t -= .26 * k; c.tz[0].t += .35 * k; c.tz[1].t += .35 * k; c.sy.t += .035 * k; if (!a.s && t > .2) { a.s = 1; suara('nguap', c); } return t > 2; },
    cium: (c, t) => { const k = halus(0, .2, t) * halus(1.3, 1, t); c.kP.t += .16 * k; c.con.t += .06 * k; c.kP.t += .035 * sin(t * 26) * k; return t > 1.4; },
    ngantuk: (c, t, a) => { const k = halus(0, 1.2, t) * halus(3.3, 3.05, t); lelapkan(c, .85 * k, 0); c.kP.t += .30 * k; if (t > 3.05 && !a.s) { a.s = 1; c.kP.v -= 5; c.sy.v += .5; berkedip(c, .08, true); } return t > 3.6; },
    jilat: (c, t, a) => { if (!a.k) a.k = pilih([1, 2]); const i = a.k - 1, k = halus(0, .3, t) * halus(2.6, 2.3, t), s = c.s, m = P.titik(c, [(i ? .05 : -.05) * s, c.K.mul[1] - .02 * s, c.K.hdg[2] + .10 * s], 1), g = c.tg[i];
      if (k > .02) { const w = sin(t * 9); tanganKe(c, i, V.t(m, [0, .045 * w * s, 0]), [(i ? 1 : -1) * .24 * s, -.10 * s, .16 * s], [i ? -.5 : .5, .8, .1], 0); c.kP.t += .22 * k + .07 * w * k; c.kR.t += (i ? -.16 : .16) * k; lelapkan(c, .55 * k, .10 * k); c.mul.t = .20 * k * (.5 + .5 * w); } return t > 2.7; },
    garuk: (c, t, a) => { if (!a.k) a.k = pilih([1, 2]); const i = a.k - 1, k = halus(0, .25, t) * halus(1.9, 1.6, t), s = c.s, e = c.K.tel[i], m = P.titik(c, V.t(e.pv, [(i ? .10 : -.10) * s, -.10 * s, .12 * s]), 1); if (k > .02) { const w = sin(t * 34); tanganKe(c, i, V.t(m, [.03 * w * s, .035 * w * s, 0]), [(i ? 1 : -1) * .34 * s, -.10 * s, .10 * s], [i ? -.3 : .3, 1, 0], 0); c.kR.t += (i ? .24 : -.24) * k + .03 * w * k; c.tz[i].t += .25 * k + .2 * w * k; lelapkan(c, .9 * k, .2 * k); } return t > 2; },
    goyangKaki: (c, t) => { const k = halus(0, .2, t) * halus(2.4, 2.1, t); c.kk[0].goy.t = sin(t * 7) * .9 * k; c.kk[1].goy.t = sin(t * 7 + 1.3) * .9 * k; if (t > 2.4) c.kk.forEach(g => { g.goy.t = 0; }); return t > 2.5; },
    colek: (c, t, a) => {                                                            // si Oren iseng mencolek tetangganya
      if (!a.o) { a.o = kcg.filter(o => o !== c && !o.masuk).sort((x, y) => abs(x.x.x - c.x.x) - abs(y.x.x - c.x.x))[0]; if (!a.o) return true; a.i = a.o.x.x > c.x.x ? 1 : 0; a.n = 0; }
      const o = a.o, s = c.s, sis = a.i ? -1 : 1, m = P.titik(o, [sis * o.K.kpl[2] * .92, o.K.kpl[0] - o.K.kpl[3] * (o.K.id === 'biru' ? 2.0 : .1), o.K.kpl[4] * .55], o.K.id === 'biru' ? 0 : 1), k = halus(.2, .5, t) * halus(2.5, 2.2, t), ketuk = max(0, sin((t - .5) * 9)) * (t > .5 && t < 2 ? 1 : 0);
      if (k > .02) tanganKe(c, a.i, V.t(m, [sis * (.16 - .15 * ketuk) * s, 0, .06]), [(a.i ? 1 : -1) * .16 * s, .02, .20 * s], [-sis, .10, .1], 0); c.kY.t = campur(c.kY.t, a.i ? .55 : -.55, k); c.gx.t = campur(c.gx.t, a.i ? .22 : -.22, k);
      const kn = Math.floor((t - .5) * 9 / TAU + .25); if (t > .5 && t < 2 && kn > a.n) { a.n = kn; o.mir.v += -sis * 1.3; o.kR.v += -sis * 1.6; berkedip(o, .09); if (kn === 2) { suara('tanya', o, .8); emo(o, '?'); o.tatap = { p: () => P.titik(c, [0, c.K.kpl[0], 0], 1), t: P.st.t + 1.7 }; } } return t > 2.7; }
  };

  /* ---------- loncat ---------- */
  function loncat(c, tinggi = 1) { if (tenang) return; c.loncatT = 0; c.loncatK = tinggi; }

  /* ---------- masuk panggung: melompat-lompat dari tepi layar; Oren paling berat, temannya ikut terpental ---------- */
  function masuk(c, tunda = 0) {
    const kn = c.K.id === 'tosca' || c.K.id === 'kuning'; if (tenang) { c.masuk = null; c.x.x = c.x.t = c.K.x; c.x.v = c.y.x = c.y.v = 0; return; }     // gerakan dikurangi: langsung duduk di tempatnya
    c.masuk = { t: -tunda, n: c.K.id === 'tosca' ? 4 : 3, d: c.K.id === 'tosca' ? .27 : c.K.id === 'oren' ? .38 : .33, h: c.K.id === 'tosca' ? .62 : c.K.id === 'oren' ? .46 : .55, x0: P.cam.tuju[0] + (kn ? 1 : -1) * (P.cam.lihat / 2 + 1.5), k: -1, arah: kn ? -1 : 1 };
  }
  function langkahMasuk(c, dt) {
    const m = c.masuk; m.t += dt; if (m.t < 0) { c.x.x = c.x.t = m.x0 == null ? -99 : m.x0; c.x.v = 0; c.y.x = 0; return; }
    const k = Math.floor(m.t / m.d), u = m.t / m.d - k, akhir = k >= m.n; if (k !== m.k) { m.k = k; if (k > 0) { c.sy.v -= akhir ? 3.2 : 2.2; for (const j of [0, 1]) c.tz[j].v += 5; suara(akhir && c.K.id === 'oren' ? 'gedebuk' : 'mendarat', c, akhir ? 1 : .5);
      if (akhir && c.K.id === 'oren') for (const o of kcg) if (o !== c && !o.masuk) { o.y.v += R(1.5, 2.1); o.sy.v += 1.1; o.kP.v -= 2.5; o.tz[0].v -= 5; o.tz[1].v -= 5; o.tatap = { p: () => P.titik(c, [0, c.K.kpl[0], 0], 1), t: st.t + 1.5 }; } } }
    if (akhir) { c.x.x = c.x.t = c.K.x; c.y.x = 0; c.y.v = 0; c.masuk = null; c.kR.v += R(-2, 2); c.aksiT = R(1.4, 3.5); return; }
    c.x.x = c.x.t = campur(m.x0, c.K.x, (k + u) / m.n); c.x.v = 0; c.y.x = 4 * m.h * u * (1 - u); c.y.v = 0; c.yaw.t = m.arah * .62 * (k < m.n - 1 ? 1 : 1 - u); c.sy.t = u < .5 ? 1.07 : 1.02; c.kP.t -= .10; c.kk.forEach(g => { g.goy.t = -.8 * sin(PI * u); });
    for (const i of [0, 1]) { const g = c.tg[i], p = P.titik(c, [g.lt[0], g.lt[1] + .16 * sin(PI * u) * c.s, g.lt[2] + .10 * c.s], 0); tanganKe(c, i, p, [0, 0, .1], [0, -.2, 1], 0); for (let j = 0; j < 3; j++) { g.p[j].x += (p[j] - g.p[j].x) * .5; } }
  }

  /* ---------- bola benang ---------- */
  const st = P.st; let bola = null;
  const putar3 = (m, ax, a) => { const c = cos(a), s = sin(a), t = 1 - c, [x, y, z] = ax, r = [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c], o = new Float32Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = m[j] * r[i * 3] + m[3 + j] * r[i * 3 + 1] + m[6 + j] * r[i * 3 + 2]; return o; };
  const OPER = () => { const [b, t, o, k] = kcg; return [k, t, o, t, k, o, b === o ? t : t]; };
  function mulaiBola() {
    if (tenang || st.bola) return; const r = .185, x0 = P.cam.tuju[0] + P.cam.lebar * .62;
    bola = st.bola = { p: [x0, 1.5, .95], v: [-1.9, .6, 0], r, sk: P.pg(1, 240, .3), pt: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), w: [0, 0, 1], wv: 6, br: [], n: 0, urut: OPER(), ke: null, tLepas: 0, fase: 'terbang' }; for (let i = 0; i < 26; i++) bola.br.push([x0 + .3, .5, .95]); oper();
  }
  const titikPukul = c => { const kk = c.K; return [c.x.x + (kk.id === 'oren' ? .62 : kk.id === 'kuning' ? -.10 : 0), kk.id === 'oren' ? .62 : .46, c.z.x + kk.bdn[4] + kk.bdn[1] + .48 * c.s ** .5]; };
  function oper() { const b = bola, c = b.urut[b.n++ % b.urut.length], g = 5.2, q = titikPukul(c), T = R(.78, .98); b.ke = c; b.T = T; b.t = 0; b.v = [(q[0] - b.p[0]) / T, (q[1] - b.p[1]) / T + g * T / 2, (q[2] - b.p[2]) / T]; b.wv = -b.v[0] * 3.2 + R(-2, 2); b.w = V.n([R(-.3, .3), R(-.3, .3), 1]); b.sisi = q[0] >= c.x.x ? 1 : 0; b.pukul = 0; }
  function langkahBola(dt) {
    const b = bola; if (!b) return; const g = 5.2; b.t += dt; P.maju(b.sk, dt);
    if (b.fase === 'terbang') { b.v[1] -= g * dt; b.p = V.t(b.p, V.s(b.v, dt)); if (b.t > b.T - .16) b.pukul = 1; if (b.t >= b.T) { b.sk.v -= 3; b.ke.kena = { t: 0, i: b.sisi }; b.ke.sy.v -= .55; b.ke.lgB[0].v += 2; suara('tepuk', b.ke); oper(); } }
    else if (b.fase === 'lepas') { b.v[1] -= g * dt; b.p = V.t(b.p, V.s(b.v, dt)); if (b.p[1] < b.r && b.v[1] < 0) { b.p[1] = b.r; b.v[1] *= -.5; b.sk.v -= 4; } b.t2 = (b.t2 || 0) + dt; if (b.t2 > 2.6) { bola = st.bola = null; return; } }
    else { b.v[1] -= g * dt * 1.5; b.p = V.t(b.p, V.s(b.v, dt)); if (b.p[1] < b.r) { b.p[1] = b.r; if (b.v[1] < -.4) { b.sk.v -= 3; b.v[1] *= -.42; } else b.v[1] = 0; b.v[0] *= 1 - 1.1 * dt; b.v[2] *= 1 - 2 * dt; b.wv = -b.v[0] / b.r; } b.t2 = (b.t2 || 0) + dt; if (b.t2 > 3.2) { b.sk.t = 0; b.sk.k = 60; b.sk.c = 1; if (b.sk.x < .05) { bola = st.bola = null; return; } } }
    b.pt = putar3(b.pt, b.w, b.wv * dt);
    const s = b.br, L = .095; s[0] = V.t(b.p, [0, -b.r * .6, 0]); for (let i = 1; i < s.length; i++) { s[i][1] -= 1.5 * dt; if (s[i][1] < .02) s[i][1] = .02; const d = V.k(s[i], s[i - 1]), l = Math.hypot(...d); if (l > L) s[i] = V.t(s[i - 1], V.s(d, L / l)); }
  }

  /* ---------- elusan ---------- */
  function elus(sx, sy, tekan) {
    const h = P.kena(sx, sy); if (!h) { KU.sentuh = null; return null; }
    const c = h.c, t = st.t, q = h.p, l = KU.sentuh && KU.sentuh.c === c ? KU.sentuh : null, d = l ? V.k(q, l.p) : [0, 0, 0], j = Math.hypot(...d); if (l && j > .025) { const e = c.el[c.elN++ % 4]; e.p = q; e.a = V.s(V.n(d), .9); e.k = 1; c.elusK = min(1.25, c.elusK + j * .9); }
    KU.sentuh = { c, p: q, t, kepala: h.kepala };
    if (tekan && h.kepala && Math.hypot(q[0], q[1] - c.K.hdg[1]) < .13 * c.s) { c.boop = { t: 0 }; suara('boop', c); emo(c, '!', -.1); }                    // boop hidung
    else if (tekan) { const e = c.el[c.elN++ % 4]; e.p = q; e.a = [0, -.6, .2]; e.k = 1; c.sy.v -= .7; c.elusK = min(1.25, c.elusK + .45); suara('elus', c); }
    return c;
  }

  /* ---------- satu langkah ---------- */
  function langkah(dt) {
    const t = st.t, m = KU.mood, lama = t - KU.sejak; if (m !== KU.moodL) { KU.moodL = m; KU.sejak = t; KU.aktifT = t; }
    const sibuk = !!bola && bola.fase === 'terbang', kosong = t - KU.aktifT;
    for (const c of kcg) {
      const S = c.sifat, K = c.K, s = c.s, sm = lama - c.i * .07;
      { const dy = c.y.x - (c.yL || 0); c.yL = c.y.x; if (!c.masuk) for (const g of c.tg) g.p[1].x += dy * .86; }                     // saat meloncat, tangan ikut badan (tidak tertinggal menutupi muka)
      // dasar: menoleh ke arah tujuan
      let tj = KU.tuju; if (c.tatap && t < c.tatap.t) tj = c.tatap.p(); else c.tatap = null; if (bola && (sibuk || lama < 1)) tj = bola.p;
      const d = tj ? P.arahKe(c, tj) : [0, 0, 5], jz = max(.9, d[2]), yw = jepit(Math.atan2(d[0], jz), -.80, .80), pt = jepit(-Math.atan2(d[1], Math.hypot(d[0], jz)), -.45, .42), ikut = sibuk ? .8 : .55;
      c.kY.t = yw * ikut; c.kP.t = pt * ikut * .9; c.kR.t = sin(t * .31 + c.acuh) * .035 - yw * .05; c.gx.t = jepit(yw * .34, -.24, .24); c.gy.t = jepit(-pt * .42, -.20, .20); c.mir.t = sin(t * .43 + c.acuh * 2) * .012; c.con.t = 0; c.yaw.t = yw * .10; c.sy.t = 1; c.pup.t = sibuk ? .95 : .64; c.mul.t = 0; c.basah.t = 0; c.lajuNapas = 1.55; c.dalamNapas = 1;
      for (const k of [0, 1]) { c.tz[k].t = .02 * sin(t * .7 + k * 2 + c.i); c.tx[k].t = 0; c.ty[k].t = yw * (k ? -.12 : .12); tanganDiam(c, k); } lelapkan(c, .06, .05);
      c.ek.ayun.t = .55; c.ek.naik.t = 0; c.ek.cepat.t = 1;
      if (c.masuk) { langkahMasuk(c, dt); continue; }
      if (c.y.x < 0) { c.y.x = 0; c.y.v *= -.25; }
      // elusan tangan pengguna
      c.elusK *= exp(-dt * .55); const el = halus(.12, .55, c.elusK) * (m === 'malu' || sibuk ? .3 : 1), sis = KU.sentuh && KU.sentuh.c === c ? jepit(KU.sentuh.p[0] / K.kpl[2], -1, 1) : 0;
      if (el > .01) { lelapkan(c, .06 + .94 * el, .05 + .95 * el); c.kR.t += sis * .16 * el; c.kP.t += -.10 * el; c.kY.t += sis * .12 * el; c.mir.t += sis * .05 * el; c.tz[0].t += .20 * el; c.tz[1].t += .20 * el; c.lajuNapas = 1.2; c.ek.naik.t = .5 * el; c.zT -= dt * el; if (c.zT <= 0 && c.elusK > .7) { c.zT = 1.15; emo(c, 'hati'); } }
      // suasana hati
      if (!sibuk) {
        if (m === 'ngetik') { c.pup.t = .82; const kt = exp(-(t - KU.ketikT) * 9); c.kP.t += .055 * kt * (c.i % 2 ? 1 : -.6); c.tz[0].t -= .06; c.tz[1].t -= .06; c.ek.cepat.t = 1.5; }
        else if (m === 'malu') {
          const intip = K.id === 'oren' && !tenang ? halus(2.0, 2.35, sm % 7.5) * halus(4.4, 4.15, sm % 7.5) : 0; c.kP.t = .13 + (K.id === 'biru' ? .02 : 0); c.kY.t = yw * .12; c.kR.t = (c.i % 2 ? .05 : -.05); c.con.t = .03; c.tz[0].t = c.tz[1].t = .30; c.ek.ayun.t = .35; lelapkan(c, 1, 0);
          tutupMata(c, 0); tutupMata(c, 1, .17 * intip); if (intip > .02) { lelapkan(c, 1 - .62 * intip, .28 * intip, 1); c.gx.t = .22; c.gy.t = -.02; c.kY.t += .16 * intip; c.pup.t = .9; }
          if (K.id === 'tosca' && sm % 7.5 > 2.9 && sm % 7.5 < 4.5) { c.kY.t = -.42; c.kR.t = -.1; }                                             // Tosca merasa ada yang mengintip
        }
        else if (m === 'intip') { c.kP.t = .10; c.con.t = .03; tutupMata(c, 0, .19 + .02 * sin(t * 1.3 + c.i)); tutupMata(c, 1, .19 + .02 * sin(t * 1.1 + c.i)); lelapkan(c, .04, .04); c.pup.t = .98; c.tz[0].t = c.tz[1].t = .10; }
        else if (m === 'sedih') { const g = sm < .75 && !tenang ? sin(sm * 21) * exp(-sm * 2.6) : 0; c.kP.t = .24; c.kY.t = yw * .25 + .42 * g; c.tz[0].t = c.tz[1].t = .95; c.tx[0].t = c.tx[1].t = -.25; lelapkan(c, .30, 0); c.pup.t = 1.02; c.basah.t = 1; c.sy.t = .965; c.ek.ayun.t = .15; c.ek.naik.t = -.2; c.mul.t = sm > .25 && sm < .8 ? .30 : 0; c.gy.t = .12; }
        else if (m === 'senang') { lelapkan(c, 1, 1); c.kP.t = -.12; c.mul.t = .75 * halus(.05, .2, sm) * (.75 + .25 * sin(t * 9 + c.i)); c.tz[0].t = c.tz[1].t = -.10; c.ek.naik.t = 1.0; c.ek.cepat.t = 3; c.ek.ayun.t = 1; for (const k of [0, 1]) { const g = k ? 1 : -1, w = sin(t * 11 + k * PI + c.i), b = P.titik(c, [g * K.bdn[2] * .62, K.kpl[0] - K.kpl[3] * .55 + .06 * w, K.kpl[4] + .30 * s], 0); tanganKe(c, k, b, [g * .30 * s, -.10, .10], [g * .16, 1, .06], PI * .96); } }
      }
      // tidur kalau lama tidak disentuh
      const mauTidur = m === 'diam' && !sibuk && kosong > S.tidur && c.elusK < .2 && !tenang; c.bobo += ((mauTidur ? 1 : 0) - c.bobo) * (1 - exp(-dt * (mauTidur ? .9 : 9)));
      if (c.bobo > .02) { const b = c.bobo; lelapkan(c, max(.06, b), 0); c.kP.t = campur(c.kP.t, .34, b); c.kY.t *= 1 - b; c.kR.t = campur(c.kR.t, c.i % 2 ? .13 : -.12, b); c.sy.t = campur(1, .965, b); c.lajuNapas = campur(1.55, 1.05, b); c.dalamNapas = 1 + .9 * b; c.ek.ayun.t *= 1 - .7 * b; c.tz[0].t += .12 * b; c.tz[1].t += .12 * b; if (b > .9 && mauTidur) { c.zT -= dt; if (c.zT <= 0) { c.zT = 2.4 + c.i * .35; emo(c, 'z'); } } if (!mauTidur && !c.bangun && b > .5) { c.bangun = 1; c.sy.v += 1.1; c.kP.v -= 4; c.tz[0].v -= 5; c.tz[1].v -= 5; } } else c.bangun = 0;
      // kebiasaan kecil (hanya saat santai)
      if (!tenang && !sibuk && c.bobo < .1 && (m === 'diam' || m === 'ngetik') && el < .2) { c.aksiT -= dt; if (!c.aksi && c.aksiT <= 0) { const n = m === 'ngetik' ? pilih(['telinga', 'miring', 'lirik']) : pilih(S.aksi); c.aksi = { n, t: 0, a: {} }; } } else if (c.aksi && c.aksi.n !== 'telinga') c.aksi = null;
      if (c.aksi) { c.aksi.t += dt; if (AKSI[c.aksi.n](c, c.aksi.t, c.aksi.a)) { c.aksi = null; c.aksiT = R(2.2, 6.5); } }
      // bola: tangan memukul
      if (bola && bola.ke === c && bola.fase === 'terbang' && bola.pukul) { const g = bola.sisi, q = bola.p; tanganKe(c, g, V.t(q, [g ? -.05 : .05, -bola.r * .4, -.12]), [(g ? 1 : -1) * .10, -.05, .22], [0, .7, .8], 0); c.tg[g].p.forEach(p => { p.k = 520; }); }
      if (c.kena) { c.kena.t += dt; const g = c.kena.i; if (c.kena.t < .16) { const q = titikPukul(c); tanganKe(c, g, V.t(q, [0, .22, .10]), [(g ? 1 : -1) * .10, -.05, .2], [0, 1, .5], 0); } else { c.tg[g].p.forEach(p => { p.k = 120; }); c.kena = null; } }
      if (sibuk && bola.ke !== c) { c.con.t += .02; c.ek.cepat.t = 2.2; }
      // boop hidung
      if (c.boop) { c.boop.t += dt; const b = c.boop.t; if (b < .5) { lelapkan(c, .55, .35); c.kP.t = -.20; c.gx.t = 0; c.gy.t = -.2; } if (b > .5 && !c.boop.s) { c.boop.s = 1; c.kP.v += 7; c.sy.v -= 1; suara('bersin', c); } if (b > .5 && b < .85) lelapkan(c, 1, .2); if (b > 1) c.boop = null; }
      // kedip
      c.kedipT -= dt; if (c.kedipT <= 0) { c.kedipT = R(...S.kedip); if (c.A[0].t < .5 && c.B[0].t < .5) berkedip(c, R(.08, .13), Math.random() < .2); }
      if (c.kedip) { const k = c.kedip; k.t += dt; if (k.t < k.lama) { c.A[0].t = c.A[1].t = 1; c.A[0].v = max(c.A[0].v, 14 * (1 - c.A[0].x)); c.A[1].v = max(c.A[1].v, 14 * (1 - c.A[1].x)); } else { if (k.dobel) c.kedipT = .16; c.kedip = null; } }
      // loncat
      if (c.loncatT >= 0) { c.loncatT += dt; const L = c.loncatT, k = c.loncatK, T0 = .16, T = .52 * sqrt(k), h = .95 * k; if (L < T0) c.sy.t = .78; else if (L < T0 + T) { const u = (L - T0) / T; c.y.x = 4 * h * u * (1 - u); c.y.v = 0; c.y.t = 0; c.sy.t = 1.10 - .06 * u; } else { c.y.x = 0; c.y.v = 0; if (!c.mendarat) { c.mendarat = 1; c.sy.v -= 2.4; } if (L > T0 + T + .1) { c.loncatT = -1; c.mendarat = 0; } } }
    }
    if (bola && KU.mood !== 'x') langkahBola(dt);
    KU.emote = KU.emote.filter(e => (e.t += dt) < e.m);
    P.langkah(dt);
  }
  Object.assign(KU, { P, langkah, elus, emo, masuk, loncatSemua(k = 1) { kcg.forEach((c, i) => setTimeout(() => !c.masuk && loncat(c, k * (c.K.id === 'oren' ? .78 : c.K.id === 'tosca' ? 1.15 : 1)), opt.serempak ? 0 : i * 90)); }, loncat, mulaiBola, akhirBola(menang) { const b = bola; if (!b || b.fase !== 'terbang') return; b.pukul = 0; b.t2 = 0; if (menang) { b.fase = 'lepas'; b.v = [b.v[0] * .2, 5.7, .5]; b.wv = 14; } else { b.fase = 'jatuh'; b.v = [b.v[0] * .3, min(b.v[1], .3), b.v[2] * .3]; } }, get bola() { return bola; }, bersihBola() { bola = st.bola = null; }, aktif() { KU.aktifT = st.t; }, AKSI });
  return KU;
}
return { hidupkan };
})();
