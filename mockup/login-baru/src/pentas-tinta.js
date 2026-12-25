/* ================= Pentas: kucing tinta di halaman login =================
   buka(wadah, opt) → pengendali. opt: { tenang, hp(), bagian (lebar kolom kucing dibanding kanvas, desktop), ragam: 'empat' | 'satu', suara(nama, id, pan, kuat) }
   Tiap kucing punya sifat sendiri. Mata bergerak dulu, kepala menyusul, telinga dan kumis paling akhir. */
const PentasKucing = (() => {
const { sin, cos, min, max, PI, abs, exp, hypot, sqrt, pow, random, ceil } = Math, { campur, jepit, halus } = KucingTinta;
const A = (a, b) => a + (b - a) * random(), pilih = d => d[random() * d.length | 0];
/* x, y dalam satuan kepala; s = besar; z = urutan gambar (besar = di depan). ikut = seberapa jauh kepala menoleh; tunda = detik sebelum bereaksi; kantuk = kelopak saat santai */
const SIFAT = {
  biru: { warna: 'hitam', benih: 11, ikut: .80, tunda: .20, kantuk: .05, tidur: 1.25, diamLama: 1.5 },
  tosca: { warna: 'tosca', benih: 23, ikut: 1.12, tunda: .04, kantuk: 0, tidur: 1.1, diamLama: .8 },
  oren: { warna: 'oren', benih: 37, lebar: 1.10, badan: 1.20, ikut: 1, tunda: .10, kantuk: 0, tidur: 1, diamLama: 1 },
  kuning: { warna: 'kuning', benih: 53, badan: .94, ikut: .92, tunda: .15, kantuk: .20, tidur: .75, diamLama: 1.3 }
};
const SUSUN = {
  empat: { L: 6.5, atas: 3.0, d: [['tosca', 1.96, -.62, .96, 0], ['biru', -.70, -1.02, 1.02, 1], ['oren', -2.02, .16, .98, 2], ['kuning', .62, .36, .88, 3]],
    hp: { L: 7.0, atas: 2.85, Y: { tosca: -.10, biru: -.22, oren: .10, kuning: .14 }, X: { tosca: 2.42, biru: -.80, oren: -2.42, kuning: .82 } } },
  satu: { L: 3.5, atas: 3.15, d: [['biru', 0, 0, 1, 0]] }
};
const pegas = (o, k, tuju, w, z, dt) => { const v = 'v' + k; o[v] = (o[v] || 0) + ((tuju - o[k]) * w * w - 2 * z * w * (o[v] || 0)) * dt; o[k] += o[v] * dt; };

function buka(wadah, opt) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), tenang = !!opt.tenang, ragam = SUSUN[opt.ragam] ? opt.ragam : 'empat', SN = SUSUN[ragam]; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; wadah.append(cv);
  let W = 1, L = 1, H = 1, sk = 100, ox = 0, oy = 0, dpr = 1, bln = [0, 0, 1], raf = 0, lalu = 0, jeda = false, mati = false, t = 0, ms = 0, tuju = null, suasana = 'diam', moodT = 0, aktifT = 0, ketikT = -9, ketikN = 0, sentuh = null, bulan = null;
  const emote = [], suara = (n, c, k) => opt.suara && opt.suara(n, c.id, jepit(c.X / 2.6, -.7, .7), k);
  const kcg = SN.d.map(([id, X, Y, s, z], i) => { const K = SIFAT[id]; return { id, i, K, X, Y, X0: X, Y0: Y, s, z, g: KucingTinta.buat(K.warna, K), p: Object.assign(KucingTinta.DIAM(), { yw: 0, vyw: 0, tl: [0, 0], tw: [0, 0], A: [0, 0], tg: [0, 0], ts: [0, 0] }), muncul: 0, tundaMuncul: 0,
    pandang: [0, 0], look: [0, -.6], lookT: 0, kedip: null, kedipT: A(1, 4), ked: [0, 0], kedT: A(1, 6), aksi: null, aksiT: A(6, 16), elusK: 0, tidurK: 0, lompatV: 0, napas: A(0, 6), miring: A(-.05, .05), gaya: 0, ingat: [] }; });
  const urut = [...kcg].sort((a, b) => a.z - b.z);

  /* ---------- ukuran: satuan → layar ---------- */
  function ukur() {
    if (wadah.clientWidth < 40 || wadah.clientHeight < 40) return;          // sedang disembunyikan (mode tongkat)
    W = max(2, wadah.clientWidth); H = max(2, wadah.clientHeight); dpr = min(2.5, max(1, devicePixelRatio || 1)); cv.width = W * dpr | 0; cv.height = H * dpr | 0; const kecil = opt.hp(), atas = kecil ? 58 : 84; L = kecil ? W : W * (opt.bagian || 1);   // L = kolom kucing; kanvasnya sendiri selebar layar
    for (const c of kcg) { const h = kecil && SN.hp; c.X = h ? h.X[c.id] : c.X0; c.Y = h ? h.Y[c.id] : c.Y0; } sk = min(L / (kecil && SN.hp ? SN.hp.L : SN.L), (H - atas) / (kecil ? (SN.hp ? SN.hp.atas : SN.atas - .1) : SN.atas + .6)); ox = L / 2 + (ragam === 'satu' ? 0 : .02 * sk); const tinggi = kecil ? 1.02 : ragam === 'satu' ? min(2.1, (H / sk) * .42) : min(2.3, max(1.2, (H / sk) * .30)); oy = H - tinggi * sk;
    bln = [L / 2, oy - (kecil ? .1 : .25) * sk, (ragam === 'satu' ? 2.05 : 3.15) * sk]; bln[2] = min(bln[2], L * (kecil ? .56 : .47), bln[1] - (kecil ? 64 : 80)); bln[2] = max(20, bln[2]); latar();
  }
  /* ---------- latar: malam, bulan krem besar, bintang tinta. Digambar sekali. ---------- */
  function latar() {
    bulan = document.createElement('canvas'); bulan.width = cv.width; bulan.height = cv.height; const b = bulan.getContext('2d'), R = KucingTinta.acakBenih(7), [x, y, r] = bln; b.scale(dpr, dpr); b.fillStyle = '#101B29'; b.fillRect(0, 0, W, H);
    b.strokeStyle = '#8FA3BC'; b.lineCap = 'round'; for (let i = 0, n = 46 * W / L; i < n; i++) { const a = R() * W, c = R() * H * .9, q = .8 + R() * 2.4, d = R(), f = a > L; if (hypot(a - x, c - y) < r + 12 || c < 76 || (f && abs(a - (L + W) / 2) < 236)) continue; b.globalAlpha = (.25 + .5 * d) * (f ? .7 : 1); b.lineWidth = 1.1; b.beginPath(); if (d > .72) { b.moveTo(a - q * 1.6, c); b.lineTo(a + q * 1.6, c); b.moveTo(a, c - q * 1.6); b.lineTo(a, c + q * 1.6); } else { b.moveTo(a, c); b.lineTo(a + .1, c); } b.stroke(); } b.globalAlpha = 1;
    b.save(); b.beginPath(); b.arc(x, y, r, 0, 7); b.fillStyle = '#F3EAD3'; b.fill(); b.clip(); b.fillStyle = '#E9DDBF'; for (const [u, v, q] of [[-.52, -.62, .15], [.10, -.80, .085], [.60, -.50, .20], [-.80, -.18, .10], [.86, -.05, .09], [-.16, -.52, .05]]) { b.beginPath(); b.ellipse(x + u * r, y + v * r, q * r, q * r * .92, .3, 0, 7); b.fill(); }
    b.strokeStyle = '#D9CAA4'; b.lineWidth = 1.3; for (let i = 0; i < 70; i++) { const a = R() * 6.28, d = r * (.955 + .03 * R()), l = .02 + .03 * R(); b.beginPath(); b.arc(x, y, d, a, a + l); b.stroke(); } b.restore();
  }
  // warna kumis di luar badan: gelap di depan bulan, terang di depan malam
  const luar = g => { const m = g.getTransform().inverse(), c = m.transformPoint(new DOMPoint(bln[0] * dpr, bln[1] * dpr)), r = bln[2] * dpr * hypot(m.a, m.b), q = g.createRadialGradient(c.x, c.y, r * .995, c.x, c.y, r * 1.005); q.addColorStop(0, '#26262C'); q.addColorStop(1, '#D8E0EA'); return q; };

  /* ---------- bola benang (menunggu server): dioper dari kepala ke kepala ---------- */
  let bola = null; const ubun = c => [c.X + (c.p.hx || 0) * c.s, c.Y + ((c.p.hy || 0) - .80) * c.s - .20], RB = .27;
  function lempar(dari, ke, tinggi, lama) { bola.a = dari; bola.b = ke; bola.h = tinggi; bola.lama = lama; bola.u = 0; }
  function oper() { const n = kcg.length, urutX = [...kcg].sort((a, b) => a.X - b.X); if (n === 1) { bola.ke = kcg[0]; lempar([bola.x, bola.y], null, A(.7, 1.05), A(.62, .74)); return; } let i = urutX.indexOf(bola.ke); if (i < 0) i = 0; if (i + bola.arah < 0 || i + bola.arah >= n) bola.arah *= -1; const ke = random() < .16 ? bola.ke : urutX[i + bola.arah]; bola.ke = ke; lempar([bola.x, bola.y], null, A(.85, 1.2), A(.72, .86)); }
  function langkahBola(dt) {
    if (!bola) return; const b = bola; b.umur += dt; if (tenang) { const k = kcg[ragam === 'satu' ? 0 : 1], q = ubun(k); b.x = q[0]; b.y = q[1]; if (b.akhir) bola = null; return; }
    b.rot += b.vr * dt;
    if (b.jatuh || b.terbang) { b.vy += 9.5 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > 5 || b.y < -9) bola = null; }
    else { b.u += dt / b.lama; const c = b.b || ubun(b.ke), u = min(1, b.u); b.x = campur(b.a[0], c[0], u); b.y = campur(b.a[1], c[1], u) - b.h * 4 * u * (1 - u);
      if (b.u >= 1) { const k = b.ke; k.gaya = -1.9; k.elusK *= .5; suara('mendarat', k, .5); b.vr = b.arah * A(4, 7); if (b.akhir === 'lempar') { b.terbang = true; b.vy = -8.5; b.vx = (1.4 - b.x) * .7; } else if (b.akhir) { b.jatuh = true; b.vy = -1.2; b.vx = b.arah * 2.2; } else oper(); } }
    b.jejak.push([b.x, b.y]); if (b.jejak.length > 16) b.jejak.shift();
  }
  function gambarBola() {
    const b = bola; if (!b) return; g.save(); g.lineCap = 'round'; if (b.jejak.length > 3) { g.strokeStyle = '#D9495F'; g.lineWidth = .035; g.beginPath(); const luarB = b.jejak.filter(([x, y]) => hypot(x - b.x, y - b.y) > RB * .92); luarB.forEach(([x, y], i) => { const k = (luarB.length - i) / 16, w = .10 * k * sin(i * .9 + b.umur * 8); i ? g.lineTo(x + w, y + w * .6) : g.moveTo(x + w, y); }); g.stroke(); }
    g.translate(b.x, b.y); g.rotate(b.rot); g.fillStyle = '#E2566B'; g.beginPath(); g.arc(0, 0, RB, 0, 7); g.fill(); g.clip(); g.lineWidth = .022; g.strokeStyle = '#FFC9CF'; for (const [r, d] of [[0, .10], [1.05, .06], [2.1, .13]]) { g.save(); g.rotate(r); g.beginPath(); for (const o of [-.16, -.08, 0, .08]) { g.moveTo(-RB, o + d); g.quadraticCurveTo(0, o - .09, RB, o + d); } g.stroke(); g.restore(); } g.restore();
  }

  /* ---------- tanda kecil di atas kepala ---------- */
  const emo = (c, jenis, dx = 0) => { if (emote.length < 14) emote.push({ c, jenis, t: 0, m: jenis === 'z' ? 2.6 : 1.5, dx, f: random() * 6 }); };
  function gambarEmote() {
    for (const e of emote) { const c = e.c, u = e.t / e.m, z = e.jenis === 'z', x0 = c.X + (z ? .98 * c.s : e.dx), y0 = c.Y + c.p.hy * c.s - (z ? .92 : 1.02) * c.s, x = x0 + sin(e.t * 3 + e.f) * .07 + (z ? .35 * u : 0), y = y0 - (z ? .85 : .95) * u - .1, m = min(1, e.t / .2), k = m < 1 ? 1.2 * sin(m * PI * .62) : 1; g.save(); g.globalAlpha = u > .65 ? max(0, 1 - (u - .65) / .35) : 1; g.translate(x, y);
      if (e.jenis === 'hati') { g.rotate(sin(e.t * 3 + e.f) * .18); g.scale(.17 * k, .17 * k); g.fillStyle = '#E2566B'; g.beginPath(); g.moveTo(0, .95); g.bezierCurveTo(-1.5, -.1, -.95, -1.15, 0, -.42); g.bezierCurveTo(.95, -1.15, 1.5, -.1, 0, .95); g.fill(); g.strokeStyle = '#FFE3E6'; g.lineWidth = .13; g.lineCap = 'round'; g.beginPath(); g.moveTo(-.72, -.18); g.quadraticCurveTo(-.70, -.48, -.44, -.56); g.stroke(); }
      else { g.rotate(-.12 + .1 * sin(e.t * 2)); g.font = `600 ${(.24 + .22 * u) * (z ? 1 : 1.35)}px Poppins,"Segoe UI",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = .075; g.strokeStyle = '#1A1A20'; g.strokeText('z', 0, 0); g.fillStyle = '#FFF7E3'; g.fillText('z', 0, 0); }
      g.restore(); }
  }

  /* ---------- isi kepala tiap kucing ---------- */
  const AKSI = {
    telinga: [.5, (c, u) => { c.tuTw[c.sisi] = .34 * sin(u * PI) * (c.sisi ? 1 : 1) * (.6 + .4 * sin(u * 26)); }],
    miring: [2.2, (c, u) => { c.tuRl += .26 * c.arah * halus(0, .18, u) * (1 - halus(.8, 1, u)); }],
    nguap: [2.0, (c, u) => { const k = halus(.05, .32, u) * (1 - halus(.70, .95, u)); c.tuMul = k; c.tuA = max(c.tuA, halus(.08, .34, u) * (1 - halus(.80, 1, u))); c.tuPt += .30 * k; c.tuTl = max(c.tuTl, .32 * k); }],
    lirik: [1.8, (c, u) => { const k = halus(0, .1, u) * (1 - halus(.82, 1, u)), o = kcg[(c.i + (c.arah > 0 ? 1 : 2)) % kcg.length]; if (o !== c) { c.tuGx = campur(c.tuGx, .8 * Math.sign(o.X - c.X), k); c.tuGy = campur(c.tuGy, 0, k); } }],
    bersin: [1.5, (c, u) => { const a = halus(0, .45, u) * (1 - halus(.50, .56, u)), b = halus(.50, .56, u) * (1 - halus(.66, 1, u)); c.tuA = max(c.tuA, a * .8, b); c.tuPt += .34 * a - .5 * b; c.tuMul = max(.35 * a, .5 * b); c.tuTl = max(c.tuTl, .3 * a + .7 * b); if (u > .5 && !c.sudah) { c.sudah = true; suara('bersin', c, 1); c.gaya = -1.6; } }]
  };
  const mulaiAksi = (c, n) => { c.aksi = { n, t: 0 }; c.sisi = random() * 2 | 0; c.arah = random() < .5 ? -1 : 1; c.sudah = false; };
  function pikir(c, dt) {
    const p = c.p, K = c.K, lamaDiam = t - aktifT, mt = t - moodT, malu = suasana === 'malu', intip = suasana === 'intip', sedih = suasana === 'sedih', senang = suasana === 'senang';
    /* mengantuk lalu tidur bila lama ditinggal */
    const kapan = 22 * K.tidur + c.i * 2.2, mauTidur = !tenang && suasana === 'diam' && !bola && c.elusK < .2 && lamaDiam > kapan; c.tidurK = jepit(c.tidurK + (mauTidur ? dt / 2.6 : -dt / .5), 0, 1); const tdr = halus(.15, 1, c.tidurK), kantuk = suasana === 'diam' && !bola ? halus(kapan - 7, kapan, lamaDiam) * .45 : 0;
    /* ke mana melihat */
    let T = null; if (bola && !bola.akhir) T = [bola.x, bola.y]; else if (bola) T = [bola.x, max(-4, bola.y)]; else if (tuju && !malu && !senang) T = tuju;
    if (T) { c.ingat.push([t, T[0], T[1]]); while (c.ingat.length > 1 && t - c.ingat[1][0] > K.tunda) c.ingat.shift(); T = c.ingat[0].slice(1); } else c.ingat.length = 0;
    let dx, dy; if (T) { dx = (T[0] - c.X) / 1.9; dy = (T[1] - c.Y + .1) / 1.9; const l = hypot(dx, dy); if (l > 1.6) { dx *= 1.6 / l; dy *= 1.6 / l; } c.lookT = t + .6; c.look = [dx, dy]; }
    else { if (!tenang && t > c.lookT) { c.lookT = t + A(1.6, 4.2) * K.diamLama; const r = random(); c.look = r < .26 ? [0, -.02] : r < .55 ? [-1.25 * (c.X > 0 ? 1 : .7), -.55] : r < .8 ? [A(.4, 1.1), -.75] : [A(-1.2, 1.2), A(-.5, .3)]; if (r > .30 && random() < .5 && !c.kedip) c.kedip = { t: 0, a: .16, h: .10, b: .22 }; } [dx, dy] = c.look; }
    const kk = K.ikut; c.tuYw = jepit(.52 * dx * kk, -.74, .74); c.tuPt = jepit(-.34 * dy * kk, -.34, .46); c.tuRl = -.30 * c.tuYw * (1 + .5 * max(0, c.tuPt)) + c.miring; c.tuGx = jepit(dx * 1.05 - p.yw * 1.15, -1, 1); c.tuGy = jepit(dy * .95 + p.pt * 1.5, -1, 1); c.tuA = max(K.kantuk, kantuk); c.tuSn = 0; c.tuSe = 0; c.tuPup = .42; c.tuTl = 0; c.tuTw = [0, 0]; c.tuMul = 0; c.tuBasah = 0; c.tuSedih = 0; c.tuHx = p.yw * .10; c.tuHy = .10 * -p.pt; c.tuTg = [0, 0]; c.tuTs = [0, 0]; let w = 7.5;

    if (suasana === 'ngetik') { c.tuPup = .75; c.tuA = min(c.tuA, .02); c.tuRl += .10 * ((ketikN + c.i) % 4 < 2 ? 1 : -1); c.tuTw = [-.10, .10]; }
    if (bola) { c.tuPup = .95; c.tuA = 0; w = 11; }
    if (malu) { c.tuTg = [1, 1]; c.tuA = 1; c.tuYw *= .2; c.tuPt = -.10; c.tuRl = c.miring * 1.4; c.tuTl = .16; const u = (t + c.i * 1.7) % 6.4; if ((c.id === 'tosca' || ragam === 'satu') && mt > 1.1 && u < 1.7) { const s = c.X > 0 ? 0 : 1, k = halus(0, .3, u) * (1 - halus(1.3, 1.7, u)); c.tuTs[s] = .46 * k; if (k > .2) { c.buka = s; c.tuPup = .9; c.tuGx = s ? .5 : -.5; c.tuGy = .1; } else c.buka = -1; } else c.buka = -1; } else c.buka = -1;
    if (intip) { c.tuTg = [1, 1]; c.tuTs = [.52, .52]; c.tuA = 0; c.tuPup = .95; c.tuPt -= .02; c.tuYw *= .5; c.tuRl *= .6; }
    if (sedih) { const k = max(0, 1 - mt / 1.5); c.tuTl = 1; c.tuPup = 1; c.tuBasah = 1; c.tuSedih = 1; c.tuA = .05; c.tuYw = tenang ? 0 : sin(mt * 8.5 + c.i * .4) * .42 * k * k; c.tuPt = -.10; c.tuRl = c.miring + .05 * (c.X > 0 ? -1 : 1); c.tuGy = mt > 1.5 ? -.45 : .3; c.tuGx = 0; c.tuHy = .10; w = 13; }
    if (senang) { c.tuA = 1; c.tuSn = 1; c.tuSe = 1; c.tuYw = .1 * sin(mt * 5 + c.i); c.tuPt = .12; c.tuRl = tenang ? 0 : .13 * sin(mt * 9 + c.i * 1.3); if (!tenang && c.muncul >= 1 && p.lompat === 0 && c.lompatV === 0 && mt > .04 + c.i * .11 && mt < 1.2) { c.lompatV = -A(4.6, 5.4) * (opt.hp && opt.hp() ? .62 : 1); c.gaya = 1.4; } }
    /* dielus */
    if (sentuh && sentuh.c === c) { c.elusK = min(1, c.elusK + dt * (sentuh.gerak > 0 ? 2.6 : .0)); sentuh.gerak -= dt; if (t - sentuh.t > .5) sentuh = null; } else c.elusK = max(0, c.elusK - dt * .75);
    if (c.elusK > .08 && !malu && !sedih && !senang) { const e = halus(.08, .6, c.elusK), s = sentuh && sentuh.c === c ? jepit((sentuh.x - c.X) / c.s, -1, 1) : c.sisiE || 0; c.sisiE = s; c.tuA = campur(c.tuA, 1, e); c.tuSn = .75 * e; c.tuSe = e; c.tuRl = campur(c.tuRl, .22 * s + .05 * sin(t * 3.2), e); c.tuPt = campur(c.tuPt, .16, e); c.tuYw = campur(c.tuYw, .28 * s, e); c.tuTl = .20 * e; c.tuHx += .06 * s * e; if (random() < dt * .9 * e) { emo(c, 'hati', A(-.6, .6)); } if (random() < dt * .8 * e) suara('elus', c, 1); }
    /* kebiasaan kecil */
    if (!tenang && !malu && !intip && !sedih && !senang && !bola && tdr < .1 && c.elusK < .1) { if (!c.aksi && t > c.aksiT) { const n = pilih(c.id === 'kuning' ? ['nguap', 'telinga', 'miring', 'telinga'] : c.id === 'tosca' ? ['miring', 'telinga', 'lirik', 'miring'] : c.id === 'oren' ? ['telinga', 'lirik', 'bersin', 'miring', 'telinga'] : ['telinga', 'lirik', 'nguap', 'telinga']); mulaiAksi(c, n); c.aksiT = t + A(5, 13); if (n === 'nguap') suara('nguap', c, 1); else if (n === 'miring') suara('tanya', c, 1); } } else if (c.aksi && c.aksi.n !== 'bersin') c.aksi = null;
    if (c.aksi) { const a = AKSI[c.aksi.n]; c.aksi.t += dt / a[0]; if (c.aksi.t >= 1) c.aksi = null; else a[1](c, c.aksi.t); }
    /* tidur */
    if (tdr > 0) { c.tuA = campur(c.tuA, 1, tdr); c.tuYw = campur(c.tuYw, 0, tdr); c.tuPt = campur(c.tuPt, -.30, tdr); c.tuRl = campur(c.tuRl, .16 * (c.i % 2 ? 1 : -1), tdr); c.tuHy = campur(c.tuHy, .20 + .035 * sin(c.napas), tdr); c.tuTl = max(c.tuTl, .14 * tdr); if (c.tidurK >= 1) { c.zT = (c.zT || 0) - dt; if (c.zT <= 0) { c.zT = A(2.2, 3.4); emo(c, 'z'); } } w = 4.5; }
    /* kedip: pelan seperti di video, sesekali cepat */
    if (!c.kedip && (c.kedipT -= dt) < 0) { c.kedipT = A(2.4, 6.5); c.kedip = random() < .45 && !bola ? { t: 0, a: .25, h: .22, b: .32 } : { t: 0, a: .09, h: .04, b: .16 }; } let kd = 0; if (c.kedip) { const k = c.kedip; k.t += dt; kd = k.t < k.a ? halus(0, k.a, k.t) : k.t < k.a + k.h ? 1 : 1 - halus(0, k.b, k.t - k.a - k.h); if (k.t > k.a + k.h + k.b) c.kedip = null; }

    /* menuju sasaran */
    if (tenang) w = 16; pegas(p, 'yw', c.tuYw, w, .92, dt); pegas(p, 'pt', c.tuPt, w, .92, dt); pegas(p, 'rl', c.tuRl, w * .82, .80, dt); pegas(p, 'hx', c.tuHx, w * .8, .85, dt); pegas(p, 'hy', c.tuHy, w * .8, .85, dt);
    pegas(p, 'gx', c.tuGx, 26, 1, dt); pegas(p, 'gy', c.tuGy, 26, 1, dt); const e = 1 - exp(-dt * 11), e2 = 1 - exp(-dt * 7); p.pup += (c.tuPup - p.pup) * e2; p.sn += (c.tuSn - p.sn) * e; p.senyum += (c.tuSe - p.senyum) * e; p.basah += (c.tuBasah - p.basah) * e2; p.sedih += (c.tuSedih - p.sedih) * e2; p.mul += (c.tuMul - p.mul) * e;
    for (const s of [0, 1]) { c.ked[s] += ((c.buka === s ? 0 : c.tuA) - c.ked[s]) * e; p.A[s] = max(c.ked[s], kd); if (p.A[s] > .97) p.A[s] = 1; const L = c.lt || (c.lt = [{ f: 0, w: 0, g: 0, s: 0 }, { f: 0, w: 0, g: 0, s: 0 }]); pegas(L[s], 'f', c.tuTl, 13, .55, dt); pegas(L[s], 'w', c.tuTw[s] - (s ? 1 : -1) * (p.vyw || 0) * .035 + (p.vpt || 0) * .02, 17, .42, dt); pegas(L[s], 'g', c.tuTg[s], tenang ? 20 : 12 - c.i * .7, .78, dt); pegas(L[s], 's', c.tuTs[s], 12, .85, dt); p.tl[s] = jepit(L[s].f, -.1, 1.15); p.tw[s] = L[s].w; p.tg[s] = jepit(L[s].g, 0, 1.06); p.ts[s] = L[s].s; }
    pegas(p, 'ks', jepit(-(p.vhy || 0) * .10 - (p.vyw || 0) * .02 + (c.lompatV || 0) * -.03, -.3, .3), 15, .35, dt);
    /* empuk: gepeng saat mendarat atau kejatuhan bola */
    c.vg = (c.vg || 0) + ((1 - p.gp) * 380 - 17 * (c.vg || 0)) * dt + (c.gaya || 0); c.gaya = 0; p.gp = jepit(p.gp + c.vg * dt, .80, 1.16);
    if (c.lompatV || p.lompat < 0) { c.lompatV += 17 * dt; p.lompat += c.lompatV * dt; if (p.lompat >= 0) { p.lompat = 0; c.lompatV = 0; c.gaya = -2.6; suara('mendarat', c, .7); } }
    c.napas += dt * campur(1.9, 1.15, tdr); p.napas = tenang ? 0 : sin(c.napas) * campur(1, 1.8, tdr); p.t = tenang ? 0 : t;
    if (c.muncul < 1) { if (c.tundaMuncul > 0) c.tundaMuncul -= dt; else c.muncul = tenang ? 1 : min(1, c.muncul + dt / .75); }
  }

  /* ---------- gambar ---------- */
  const lenting = u => { const s = 1.35; u -= 1; return u * u * ((s + 1) * u + s) + 1; };
  function gambar() {
    if (!bulan) return ukur(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bulan, 0, 0); g.setTransform(sk * dpr, 0, 0, sk * dpr, ox * dpr, oy * dpr); const bawah = (H - oy) / sk;
    for (const c of urut) { if (c.muncul <= 0) continue; const p = c.p, y = c.Y + (1 - lenting(c.muncul)) * (bawah - c.Y + 1.6 * c.s); p.dasar = (bawah - c.Y) / c.s + .7; p.luar = luar; g.save(); g.translate(c.X, y); g.scale(c.s, c.s); c.g.gambar(g, p, .9 / (sk * c.s)); g.restore(); }
    gambarBola(); gambarEmote();
  }
  function langkah(dt) { t += dt; langkahBola(dt); for (const c of kcg) pikir(c, dt); for (let i = emote.length - 1; i >= 0; i--) if ((emote[i].t += dt) > emote[i].m) emote.splice(i, 1); }
  function bingkai(w) { raf = 0; if (mati || jeda) return; raf = requestAnimationFrame(bingkai); if (!lalu) lalu = w; let dt = (w - lalu) / 1000; lalu = w; if (dt > 0 && dt < .25) ms += (dt * 1000 - ms) * (ms ? .04 : 1); dt = min(dt, .06); const n = max(1, ceil(dt / .012)); for (let i = 0; i < n; i++) langkah(dt / n); gambar(); }
  const jalan = () => { if (!raf && !mati && !jeda) { lalu = 0; raf = requestAnimationFrame(bingkai); } };
  const satuan = (x, y) => { const r = cv.getBoundingClientRect(); return [(x - r.left - ox) / sk, (y - r.top - oy) / sk]; };
  function masuk() { kcg.forEach((c, i) => { c.muncul = 0; c.tundaMuncul = .10 + i * .13; }); }
  ukur(); masuk(); jalan();
  return {
    el: cv, kcg, ukur, masuk, jeda(v) { jeda = v; if (v) { cancelAnimationFrame(raf); raf = 0; } else jalan(); }, info: () => ({ ms }),
    /** titik layar yang dilihat (kursor, huruf yang diketik); null = melihat sesukanya */
    lihat(x, y) { tuju = x == null ? null : satuan(x, y); },
    mood(m) { if (m === suasana) return; suasana = m; moodT = t; if (m !== 'diam') aktifT = t; if (m === 'senang') kcg.forEach((c, i) => setTimeout(() => { if (!mati) { emo(c, 'hati', -.35); emo(c, 'hati', .4); } }, 160 + i * 110)); },
    ketik() { ketikT = t; ketikN++; aktifT = t; }, aktif() { aktifT = t; },
    bola(apa) { if (apa === 'mulai') { const k = kcg[ragam === 'satu' ? 0 : 2]; bola = { x: k.X - 2.2, y: -4.2, rot: 0, vr: 5, umur: 0, jejak: [], arah: 1, ke: k, a: [k.X - 1.2, -4.2], b: null, h: .1, lama: .75, u: 0, akhir: null }; aktifT = t; } else if (apa === 'bersih') bola = null; else if (bola) bola.akhir = apa; },
    /** dielus / disentuh. Mengembalikan { id, pan } kalau kena kucing */
    elus(x, y, tekan) { const [a, b] = satuan(x, y); for (const c of [...urut].reverse()) { const p = c.p, u = (a - c.X) / c.s - p.hx, v = (b - c.Y) / c.s - p.hy; if (abs(u) > 1.08 || v < -1.35 || v > .78 || (v < -.62 && abs(abs(u) - .72) > .42)) continue; aktifT = t; c.tidurK = min(c.tidurK, .1);
      const h = c.g.keBadan(p, 0, .10, .74); if (tekan && hypot((a - c.X) / c.s - h[0], (b - c.Y) / c.s - h[1]) < .22) { c.gaya = -1.2; if (random() < .4) { mulaiAksi(c, 'bersin'); } else { suara('boop', c, 1); emo(c, 'hati', .3); c.kedip = { t: 0, a: .06, h: .10, b: .3 }; } sentuh = null; }
      else { const d = sentuh && sentuh.c === c ? hypot(a - sentuh.x, b - sentuh.y) : 0; sentuh = { c, x: a, y: b, t, gerak: tekan ? .45 : (sentuh && sentuh.c === c ? max(0, sentuh.gerak) : 0) + min(.25, d * 1.6) }; if (sentuh.gerak > .5) sentuh.gerak = .5; } return { id: c.id, pan: jepit(c.X / 2.6, -.7, .7) }; } return null; },
    get dielus() { return !!(sentuh && sentuh.c.elusK > .35); }, /** hanya mockup */ tidurkan() { aktifT = t - 60; },
    tutup() { mati = true; cancelAnimationFrame(raf); cv.remove(); }
  };
}
return { buka };
})();
