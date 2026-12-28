/* ================= v5.15.0 · Suara login piknik =================
   Rekaman asli CC0 (OpenGameArt, daftar di src/piknik/suara/SUMBER.md). Tiap benda punya suara sendiri, latar ikut cuaca.
   Rekamannya datang belakangan dari server lewat isi({nama: base64}); yang belum datang dilewati saja. */
const SuaraPiknik = (() => {
  const R = (a, b) => a + Math.random() * (b - a); let ctx, induk, lat, on = true, buf = {}, main = {}, akhir = {}, cuaca = 'cerah', kecil = 1, bahan = {}, bongkar = Promise.resolve(), jamTidur = 0;
  const LATAR = { cerah: { hutan: .60, sungai: .34 }, senja: { jangkrik: .55, sungai: .30 }, hujan: { hujan: .70, sungai: .20 } };
  const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  async function unlock() {
    clearTimeout(jamTidur); if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC();
    const k = ctx.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 4; induk = ctx.createGain(); induk.gain.value = on ? kecil : 0; lat = ctx.createGain(); lat.gain.value = 0; lat.connect(induk); induk.connect(k).connect(ctx.destination); lat.gain.setTargetAtTime(1, ctx.currentTime, 1.6);
    ctx.resume().catch(() => {}); return urai();
  }
  // rekaman pendek dibongkar dulu, supaya sentuhan pertama langsung berbunyi
  function urai() { return bongkar = bongkar.then(async () => { if (!ctx) return; for (const i of Object.keys(bahan).sort((a, b) => bahan[a].length - bahan[b].length)) { const x = bahan[i]; delete bahan[i]; try { buf[i] = await ctx.decodeAudioData(b64(x)); } catch (e) { /* rekaman ini dilewati */ } } latar(); }); }
  // latar diputar bersambung: potongan berikutnya masuk pelan sebelum yang lama habis
  function gulung(n, g) { const s = { g: ctx.createGain(), hidup: true }; s.g.gain.value = 0; s.g.connect(lat); s.g.gain.setTargetAtTime(g, ctx.currentTime, .9); const sambung = t => { if (!s.hidup) return; const q = ctx.createBufferSource(), e = ctx.createGain(), d = buf[n].duration, x = 1.6; q.buffer = buf[n]; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + x); e.gain.setValueAtTime(1, t + d - x); e.gain.linearRampToValueAtTime(0, t + d); q.connect(e).connect(s.g); q.start(t); q.stop(t + d); s.jam = setTimeout(() => sambung(t + d - x), Math.max(0, (t + d - x - ctx.currentTime - .4) * 1000)); }; sambung(ctx.currentTime + .05); return s; }
  function latar() { if (!ctx) return; const L = LATAR[cuaca]; for (const n in main) if (!(n in L)) { const s = main[n]; s.hidup = false; clearTimeout(s.jam); s.g.gain.setTargetAtTime(0, ctx.currentTime, .6); setTimeout(() => s.g.disconnect(), 4000); delete main[n]; } for (const n in L) if (!main[n] && buf[n]) main[n] = gulung(n, L[n]); else if (main[n]) main[n].g.gain.setTargetAtTime(L[n], ctx.currentTime, .6); }
  function putar(n, v, r, pan, tunda = 0, lp) { if (!buf[n]) return; const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = buf[n]; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; let a = s; if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; a = s.connect(f); } a.connect(g).connect(p).connect(induk); s.start(ctx.currentTime + tunda); }
  const jarang = (k, ms) => { const n = performance.now(); if (n - (akhir[k] || 0) < ms) return false; akhir[k] = n; return true; }, acak = a => a[Math.random() * a.length | 0];
  return {
    unlock, latar(c) { cuaca = c; latar(); },
    isi(m) { for (const n in m) if (!buf[n]) bahan[n] = m[n]; if (ctx) urai(); },
    set(v) { on = v; if (ctx) induk.gain.setTargetAtTime(v ? kecil : 0, ctx.currentTime, .15); },
    redam(k) { kecil = k; if (ctx && on) induk.gain.setTargetAtTime(k, ctx.currentTime, .4); },
    /** halaman login ditutup / mode lain: memudar, lalu mesin suara tidur */
    henti() { if (!ctx) return; this.redam(0); clearTimeout(jamTidur); jamTidur = setTimeout(() => { for (const n in main) { main[n].hidup = false; clearTimeout(main[n].jam); main[n].g.disconnect(); delete main[n]; } ctx.suspend(); }, 1800); },
    mulai() { kecil = 1; clearTimeout(jamTidur); if (ctx) { ctx.resume().catch(() => {}); if (on) induk.gain.setTargetAtTime(1, ctx.currentTime, .4); latar(); } },
    get on() { return on; }, get siap() { return !!ctx && ctx.state === 'running'; }, get punya() { return Object.keys(buf); }, get latarKini() { return Object.keys(main); },
    bunyi(n, k = 1, x = .5) { if (!ctx || !on || ctx.state !== 'running') return; const p = Math.max(-1, Math.min(1, x * 1.4 - .7));
      if (n === 'pohon') { if (!jarang('p', k > .9 ? 260 : 340)) return; putar(acak(['daun1', 'daun2', 'daun3']), .85 * k, R(.86, 1.02), p); putar(acak(['daun1', 'daun3']), .5 * k, R(.72, .86), p * .6, R(.12, .24)); if (k > .7) putar('ranting', .8, R(.7, .9), p, R(.03, .12)); }
      else if (n === 'rumput') { if (jarang('r', k < .3 ? 420 : 260)) putar(acak(['rumput1', 'rumput2', 'rumput3']), .42 * k, R(.88, 1.12), p, 0, 3000); }
      else if (n === 'buku-kiri' || n === 'buku-kanan') putar(acak(n === 'buku-kiri' ? ['kiri1', 'kiri2'] : ['kanan1', 'kanan2']), .75, R(.86, .98), n === 'buku-kiri' ? -.25 : .15, .12);
      else if (n === 'angin') putar('angin', .8, 1.25, -.2); } };
})();
