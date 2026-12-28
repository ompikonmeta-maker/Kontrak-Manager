/* Kicau burung buatan (WebAudio, tanpa rekaman). pola(id) mengembalikan daftar nada; dipakai suara DAN gerak paruh, jadi paruh tetap bergerak saat suara mati. */
const SuaraBurung = (() => {
  const R = (a, b) => a + Math.random() * (b - a), P = a => a[Math.random() * a.length | 0];
  // satu nada: t mulai, d lama, f titik frekuensi (kHz), v keras, tr getar [Hz, dalam], h nada atas
  const POLA = {
    kepodang() { const k = R(.94, 1.06), F = P([[[1.35, 1.75, 1.6], [1.9, 2.25, 1.55], [1.3, 1.5, 1.12]], [[1.7, 1.45], [1.45, 2.1, 1.9], [1.9, 1.25]], [[1.2, 1.6], [1.6, 1.3, 1.95, 1.4]]]); let t = 0; return F.map((f, i) => { const d = R(.2, .27) + (f.length > 3 ? .16 : 0), n = { t, d, f: f.map(x => x * k), v: .9, h: .22 }; t += d + R(.03, .08); return n; }); },
    jalak() { const o = []; let t = 0; for (let i = 0, n = 4 + Math.random() * 3 | 0; i < n; i++) { const a = R(2.1, 3.2), j = Math.random(), d = j < .4 ? R(.05, .08) : R(.12, .2); o.push({ t, d, f: j < .4 ? [a, a * 1.25] : P([[a, a * 1.3, a * .9], [a * 1.3, a * .85], [a, a * 1.05, a * 1.4]]), v: j < .4 ? .5 : .75, h: .12, tr: j > .75 ? [38, .5] : null }); t += d + R(.025, .09); } return o; },
    gelatik() { const o = [], a = R(3.3, 3.8); let t = 0; for (let i = 0; i < 3; i++) { o.push({ t, d: .05, f: [a * 1.25, a], v: .55, h: .08 }); t += .13; } const n = 7 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) { o.push({ t, d: .034, f: [a * .95, a * 1.18, a * .92], v: .36 + .2 * Math.sin(i / n * Math.PI), h: .06 }); t += .055; } o.push({ t: t + .03, d: .12, f: [a * 1.05, a * .78], v: .5, h: .1 }); return o; },
    raja() { const o = [], n = 5 + Math.random() * 2 | 0, a = R(2.7, 3.0); let t = 0; for (let i = 0; i < n; i++) { const k = 1 - i * .035; o.push({ t, d: .085, f: [a * k * .9, a * k * 1.18, a * k * .86], v: .62 - i * .04, h: .2 }); t += .125 + i * .006; } return o; },
    cicit() { const a = R(3, 4); return [{ t: 0, d: .06, f: [a, a * 1.3], v: .5, h: .06 }]; },
    kaget() { const a = R(3, 3.6); return [0, .09, .18].map(t => ({ t, d: .06, f: [a * 1.2, a * .8], v: .6, h: .2 })); }
  };
  let ctx, out, wet, bising, angin, on = true, vol = .5;
  function boot() {
    if (ctx) return true; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; ctx = new AC();
    const c = ctx.createDynamicsCompressor(); c.threshold.value = -18; c.ratio.value = 4; out = ctx.createGain(); out.gain.value = on ? vol : 0; out.connect(c).connect(ctx.destination);
    // gema ruang terbuka: pantulan jarang dan lembut
    const n = ctx.sampleRate * 1.5 | 0, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { const u = i / n; lp += .28 * (R(-1, 1) - lp); d[i] = lp * Math.pow(1 - u, 4) * (i < 900 ? 0 : 1) * .8; } }
    const cv = ctx.createConvolver(); cv.buffer = ir; wet = ctx.createGain(); wet.gain.value = .55; wet.connect(cv).connect(out);
    bising = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate); const d = bising.getChannelData(0); let lp = 0; for (let i = 0; i < d.length; i++) { lp += .12 * (R(-1, 1) - lp); d[i] = lp * 2.4; } for (let i = 0; i < 6000; i++) { const u = i / 6000; d[d.length - 6000 + i] = d[d.length - 6000 + i] * (1 - u) + d[i] * u; }
    return true;
  }
  function nada(t0, n, k, pan) {
    const a = t0 + n.t, g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null, d = n.d, v = n.v * k * .3;
    g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + Math.min(.018, d * .25)); g.gain.linearRampToValueAtTime(v * .7, a + d * .65); g.gain.linearRampToValueAtTime(0, a + d);
    let kel = g; if (p) { p.pan.value = pan; g.connect(p); kel = p; } kel.connect(out); kel.connect(wet);
    for (const [m, kv] of [[1, 1], [2, n.h || 0], [3, (n.h || 0) * .3]]) { if (!kv) continue; const o = ctx.createOscillator(), q = ctx.createGain(); q.gain.value = kv; o.type = 'sine';
      o.frequency.setValueCurveAtTime(Float32Array.from({ length: 24 }, (_, i) => { const u = i / 23 * (n.f.length - 1), j = Math.min(n.f.length - 2, u | 0), e = u - j, s = e * e * (3 - 2 * e); return 1000 * m * (n.f[j] + (n.f[j + 1] - n.f[j]) * s); }), a, d);
      if (n.tr) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = n.tr[0]; lg.gain.value = n.tr[1] * 380; l.connect(lg).connect(o.frequency); l.start(a); l.stop(a + d + .02); }
      o.connect(q).connect(g); o.start(a); o.stop(a + d + .02); }
  }
  return {
    pola: id => (POLA[id] || POLA.cicit)(),
    unlock() { if (boot() && ctx.state !== 'running') ctx.resume(); },
    mainkan(pola, k = 1, pan = 0) { if (!on || !ctx || ctx.state !== 'running') return; const t = ctx.currentTime + .02; pola.forEach(n => nada(t, n, k, pan)); },
    kepak(k = 1, pan = 0) { if (!on || !ctx || ctx.state !== 'running') return; for (let i = 0; i < 4; i++) { const t = ctx.currentTime + i * .075, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = bising; f.type = 'bandpass'; f.frequency.value = 700 + i * 60; f.Q.value = .8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16 * k * (1 - i * .18), t + .015); g.gain.linearRampToValueAtTime(0, t + .06); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 3); s.stop(t + .08); } },
    /** angin di daun: sangat pelan, k 0..1 (0 = berhenti) */
    angin(k) { if (!ctx || ctx.state !== 'running') return; if (!angin && k > 0) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); s.buffer = bising; s.loop = true; f.type = 'lowpass'; f.frequency.value = 620; g.gain.value = 0; l.frequency.value = .13; lg.gain.value = 240; l.connect(lg).connect(f.frequency); s.connect(f).connect(g).connect(out); s.start(); l.start(); angin = g; } if (angin) angin.gain.setTargetAtTime(k * .11, ctx.currentTime, k > .5 ? .15 : .9); },
    set(v) { on = v; if (ctx) out.gain.setTargetAtTime(on ? vol : 0, ctx.currentTime, .06); }, volume(v) { vol = v; if (ctx && on) out.gain.setTargetAtTime(v, ctx.currentTime, .05); }, get on() { return on; }, get ctx() { return ctx; }, POLA
  };
})();
