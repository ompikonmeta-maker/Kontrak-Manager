/* Empat burung Indonesia, digambar datar di canvas. Satuan: R = setengah panjang badan; titik (0,0) = telapak kaki. */
const Burung = (() => {
  const JENIS = {
    kepodang: { n: 'Kepodang', badan: '#FFC42B', gelap: '#EFA21B', perut: '#FFD866', sayap: '#25262B', garis: '#FFC42B', ekor: '#25262B', ujung: '#FFC42B', paruh: '#EF7F6B', paruh2: '#C95C4B', kaki: '#5D6872', panjang: 1.0, tebal: 1 },
    jalak: { n: 'Jalak Bali', badan: '#FFFDF6', gelap: '#D9E2E6', perut: '#FFFFFF', sayap: '#F4F4EF', garis: '#B9C7CE', ekor: '#F4F4EF', ujung: '#2B2D33', paruh: '#D9B65A', paruh2: '#A98A3A', kaki: '#7E97A6', panjang: 1.05, tebal: 1 },
    gelatik: { n: 'Gelatik Jawa', badan: '#93A4B8', gelap: '#7587A0', perut: '#F3C3B4', sayap: '#7E90A8', garis: '#64748C', ekor: '#25262B', ujung: '#25262B', paruh: '#EA4B42', paruh2: '#BF2F2B', kaki: '#E58F88', panjang: .72, tebal: 1.55 },
    raja: { n: 'Raja udang', badan: '#1E86CF', gelap: '#1568AB', perut: '#F58E3F', sayap: '#156FB8', garis: '#6CC5F2', ekor: '#156FB8', ujung: '#0F5490', paruh: '#D8402F', paruh2: '#A32A1F', kaki: '#D8402F', panjang: 1.9, tebal: 1.05 }
  };
  const TAU = Math.PI * 2;
  const badan = c => { c.beginPath(); c.moveTo(-.02, -.80); c.bezierCurveTo(-.48, -.62, -.96, -.16, -1.14, .30); c.bezierCurveTo(-1.02, .74, -.5, 1.0, -.02, 1.0); c.bezierCurveTo(.62, 1.0, 1.02, .52, .98, -.02); c.bezierCurveTo(.96, -.42, .80, -.72, .64, -.9); c.closePath(); };
  const lipat = c => { c.beginPath(); c.moveTo(.44, -.30); c.bezierCurveTo(.12, -.64, -.55, -.36, -1.36, .52); c.bezierCurveTo(-1.0, .60, -.86, .62, -.74, .60); c.bezierCurveTo(-.62, .74, -.44, .74, -.30, .68); c.bezierCurveTo(-.05, .72, .24, .58, .38, .30); c.bezierCurveTo(.56, .06, .56, -.14, .44, -.30); c.closePath(); };
  function sayapTerbang(c, J, a, jauh) {   // a -1 (bawah) … 1 (atas)
    const y = -1.85 * a - .1, w = Math.max(.35, Math.abs(a)); c.beginPath(); c.moveTo(.52, -.34);
    c.bezierCurveTo(.60, y * .45, .30, y * .86, -.10, y); const k = [[-.42, .97], [-.52, .80], [-.78, .74], [-.80, .56], [-1.02, .46], [-.98, .28], [-1.02, .16]];
    for (let i = 0; i < k.length - 1; i += 2) c.quadraticCurveTo(k[i][0], y * k[i][1], k[i + 1][0], y * k[i + 1][1]); c.quadraticCurveTo(-.9, .06, -.60, .10); c.closePath();
    c.fillStyle = jauh ? J.gelap : J.sayap; if (jauh && J.sayap === '#25262B') c.fillStyle = '#3C3D44'; c.fill();
    if (!jauh) { c.save(); c.clip(); c.strokeStyle = J.garis; c.lineWidth = .05; c.lineCap = 'round'; c.globalAlpha *= .75; [[.14, .55], [-.14, .52], [-.40, .45]].forEach(([x, q]) => { c.beginPath(); c.moveTo(x + .1, y * .22 * w); c.quadraticCurveTo(x, y * q * .9, x - .28, y * (q + .25)); c.stroke(); }); c.restore(); }
  }
  function lilin(c, J, id) { // ekor
    const L = id === 'raja' ? .55 : id === 'gelatik' ? .82 : id === 'jalak' ? 1.12 : 1.0; c.beginPath(); c.moveTo(.16, -.20); c.lineTo(-L, -.13); c.quadraticCurveTo(-L - .10, .02, -L + .02, .16); c.lineTo(.12, .22); c.closePath(); c.fillStyle = J.ekor; c.fill();
    c.save(); c.clip(); c.fillStyle = J.ujung; c.fillRect(-L - .2, -.3, .36, .7); c.strokeStyle = 'rgba(20,30,40,.22)'; c.lineWidth = .035; c.beginPath(); c.moveTo(-L, .02); c.lineTo(0, .02); c.stroke(); c.restore();
  }
  function kepala(c, J, id, s) {
    // jambul jalak Bali
    if (id === 'jalak') { const m = s.jambul; for (const [i, l, w] of [[2, .74, .13], [1, .86, .14], [0, .70, .15]]) { c.save(); c.translate(-.10 + i * .11, -.44 - i * .035); c.rotate(-.10 - i * .20 - m * (.35 + i * .20)); c.beginPath(); c.moveTo(.12, -w); c.quadraticCurveTo(-l * .6, -w * 1.5, -l, .02); c.quadraticCurveTo(-l * .5, w * 1.1, .10, w); c.closePath(); c.fillStyle = i === 1 ? '#E6ECEE' : '#FFFDF6'; c.fill(); c.restore(); } }
    // paruh
    const o = s.paruh, L = J.panjang * .52, B = .155 * J.tebal, px = .50;
    c.save(); c.translate(px, .06); c.save(); c.rotate(.42 * o); c.beginPath(); c.moveTo(0, -.02); c.lineTo(L * .92, .035); c.quadraticCurveTo(L * .4, B * 1.05, 0, B); c.closePath(); c.fillStyle = J.paruh2; c.fill(); c.restore();
    if (o > .15) { c.beginPath(); c.moveTo(0, -.03); c.lineTo(L * .5, -.02); c.lineTo(L * .42, .06 + .12 * o); c.lineTo(0, .10); c.closePath(); c.fillStyle = '#7A2430'; c.fill(); }
    c.save(); c.rotate(-.20 * o); c.beginPath(); c.moveTo(-.02, -B * 1.05); c.quadraticCurveTo(L * .55, -B * .95, L, .045); c.quadraticCurveTo(L * .5, .05, 0, .045); c.closePath(); c.fillStyle = J.paruh; c.fill(); c.restore(); c.restore();
    // tengkorak
    c.beginPath(); c.ellipse(0, 0, .62, .585, -.08, 0, TAU); c.fillStyle = id === 'gelatik' ? '#25262B' : J.badan; c.fill(); c.save(); c.clip();
    if (id === 'kepodang') { c.beginPath(); c.moveTo(.70, .10); c.bezierCurveTo(.42, -.24, .10, -.36, -.22, -.30); c.bezierCurveTo(-.5, -.24, -.7, -.1, -.8, .1); c.lineTo(-.72, .28); c.bezierCurveTo(-.4, .02, .05, .20, .66, .22); c.closePath(); c.fillStyle = '#25262B'; c.fill(); }
    if (id === 'gelatik') { c.beginPath(); c.ellipse(-.02, .24, .40, .30, -.18, 0, TAU); c.fillStyle = '#FFFFFF'; c.fill(); }
    if (id === 'raja') { c.beginPath(); c.ellipse(.36, .36, .46, .26, .2, 0, TAU); c.fillStyle = '#FFF6E8'; c.fill(); c.beginPath(); c.ellipse(-.34, .20, .30, .15, -.5, 0, TAU); c.fillStyle = J.perut; c.fill(); c.fillStyle = J.garis; for (const [x, y] of [[-.3, -.40], [-.08, -.48], [.14, -.46], [-.42, -.22], [-.18, -.28], [.05, -.31]]) { c.beginPath(); c.arc(x, y, .042, 0, TAU); c.fill(); } }
    if (id !== 'jalak') { c.beginPath(); c.arc(-.5, .62, .55, 0, TAU); c.fillStyle = 'rgba(20,40,60,.07)'; c.fill(); }
    c.restore();
    if (id === 'jalak') { c.beginPath(); c.moveTo(.50, .02); c.bezierCurveTo(.40, -.20, .02, -.28, -.18, -.02); c.bezierCurveTo(-.02, .16, .32, .20, .50, .02); c.closePath(); c.fillStyle = '#2C86DC'; c.fill(); }
    // mata
    const ex = .20, ey = -.06, r = .150, b = s.kedip; c.save(); c.translate(ex, ey);
    if (id === 'kepodang' || id === 'gelatik') { c.beginPath(); c.arc(0, 0, r * 1.34, 0, TAU); c.fillStyle = id === 'gelatik' ? '#EA4B42' : '#FFF3CF'; c.fill(); }
    if (id === 'raja' || id === 'jalak') { c.beginPath(); c.arc(0, 0, r * 1.22, 0, TAU); c.fillStyle = '#FFFFFF'; c.fill(); }
    if (s.senyum > .5) { c.beginPath(); c.arc(0, 0, r * 1.42, 0, TAU); c.fillStyle = id === 'gelatik' || id === 'kepodang' ? '#25262B' : id === 'jalak' ? '#2C86DC' : J.badan; c.fill(); c.beginPath(); c.arc(0, .07, r * .95, Math.PI * 1.08, -Math.PI * .08); c.strokeStyle = id === 'raja' ? '#0C2A44' : '#FFFFFF'; c.lineWidth = .075; c.lineCap = 'round'; c.stroke(); }
    else { c.beginPath(); c.ellipse(s.gx * .045, s.gy * .045, r, r * Math.max(.08, 1 - b), 0, 0, TAU); c.fillStyle = '#17181C'; c.fill(); if (b < .5) { c.beginPath(); c.arc(s.gx * .045 + .05, s.gy * .045 - .055, r * .34, 0, TAU); c.fillStyle = '#FFF'; c.fill(); } }
    c.restore();
  }
  /** s = { arah, R, kembang, tutup, terbang, kepak, kepalaA, miring, paruh, kedip, gx, gy, senyum, ekor, jambul, kaki } di (x,y) telapak kaki */
  function gambar(c, id, x, y, s) {
    const J = JENIS[id], R = s.R; c.save(); c.translate(x, y); c.scale(R * s.arah, R);
    const T = s.terbang, by = -1.36 + .28 * s.jongkok; 
    if (T < .5) { c.strokeStyle = J.kaki; c.lineWidth = .085; c.lineCap = c.lineJoin = 'round'; for (const k of [-.16, .20]) { c.beginPath(); c.moveTo(k - .06, by + .86); c.lineTo(k, -.02); c.moveTo(k - .17, 0); c.lineTo(k, -.02); c.lineTo(k + .22, .01); c.moveTo(k, -.02); c.lineTo(k + .13, -.07); c.stroke(); } }
    c.translate(0, by); c.rotate(s.miring); const kb = 1 + .10 * s.kembang; c.scale(kb * (1 + .03 * s.napas), kb * (1 - .02 * s.napas));
    if (T > .5) { c.strokeStyle = J.kaki; c.lineWidth = .08; c.lineCap = 'round'; c.beginPath(); c.moveTo(-.4, .82); c.lineTo(-.78, .98); c.moveTo(-.28, .88); c.lineTo(-.64, 1.06); c.stroke(); sayapTerbang(c, J, s.kepak * .92, true); }
    c.save(); c.translate(-.98, .26); c.rotate(s.ekor); lilin(c, J, id); c.restore();
    badan(c); c.fillStyle = J.badan; c.fill(); c.save(); c.clip();
    c.beginPath(); c.ellipse(.36, .56, .92, .70, -.55, 0, TAU); c.fillStyle = J.perut; c.fill();
    c.beginPath(); c.ellipse(-.30, 1.16, 1.2, .42, -.10, 0, TAU); c.fillStyle = J.gelap; c.globalAlpha *= id === 'jalak' ? .75 : .5; c.fill(); c.restore();
    if (s.kembang > .2) { c.strokeStyle = J.gelap; c.lineWidth = .05; c.lineCap = 'round'; c.globalAlpha = Math.min(1, s.kembang); for (const [a, b] of [[.62, .30], [.40, .62], [.70, .02], [.08, .78]]) { c.beginPath(); c.arc(a, b, .11, .3, 2.2); c.stroke(); } c.globalAlpha = 1; }
    const sy = () => { lipat(c); c.fillStyle = J.sayap; c.fill(); c.save(); c.clip(); c.strokeStyle = J.garis; c.lineWidth = .055; c.lineCap = 'round'; c.beginPath(); c.moveTo(.30, .18); c.quadraticCurveTo(-.2, .34, -.62, .42); c.moveTo(.16, .42); c.quadraticCurveTo(-.2, .52, -.48, .56); c.moveTo(.36, -.08); c.quadraticCurveTo(-.2, .04, -.86, .36); c.stroke(); if (id === 'jalak') { c.beginPath(); c.arc(-1.34, .52, .30, 0, TAU); c.fillStyle = '#2B2D33'; c.fill(); } c.restore(); };
    const tt = s.tutup;
    if (T < .5 && tt < .04) sy(); if (T > .5) sayapTerbang(c, J, s.kepak, false);
    c.save(); c.translate(.32, -.52); c.rotate(s.kepalaA); c.translate(.06 + .05 * s.maju, -.42 + .05 * s.maju); kepala(c, J, id, s); c.restore();
    if (T < .5 && tt >= .04) { c.save(); c.translate(.20, -.10); c.rotate(tt * 2.36); c.scale(1 - .10 * tt, 1 + .16 * tt); c.translate(-.20, .10); sy(); c.restore(); }
    c.restore();
  }
  return { JENIS, gambar };
})();
