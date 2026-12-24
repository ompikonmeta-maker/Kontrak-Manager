/* ================= v5.7.0 · Login dua mode: tongkat ("Lumos") & kucing =================
   Asal: lumos-login.html + SKM-LOGIN-HANDOFF.md. Dibungkus satu objek (Lumos) supaya nama di dalamnya tidak bentrok dengan SKM.
   - Tongkat: diayun/diketuk → menyala (Lumos) → form muncul. Ketuk lagi → padam (Nox). Gagal → percikan api. Berhasil → cahaya memenuhi layar.
     Gambar WebGL (tanpa WebGL: tampilan cadangan), suara disintesis.
   - Kucing: kucing berbulu SKM (mulaiKucing/KC di app.js) + rekaman asli CC0 di <script data-rek> (tanpa efek).
   - Halaman login selalu gelap. Setelah masuk: tema akun (pakaiPref) lalu layar memuat SKM.
   - Password hanya dikirim ke server lewat opt.login; tidak pernah disimpan di localStorage/log. Pilihan mode & suara di localStorage (skm-login-mode, lumos-suara). */
const Lumos = (() => {
const VOL = .7;

/* =====================================================================
   SUARA  (tongkat: disintesis. Kucing: rekaman asli)
   ===================================================================== */
const Sfx = (() => {
  let ctx, out, wet, noise, hum, queue = [], on = true;
  try { on = localStorage.getItem('lumos-suara') !== '0'; } catch (e) {}
  const R = (a, b) => a + Math.random() * (b - a);
  function boot() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    out = ctx.createGain(); out.gain.value = on ? VOL : 0; out.connect(comp).connect(ctx.destination);
    const n = ctx.sampleRate * 2.8 | 0, ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += (.42 - .34 * t) * (R(-1, 1) - lp); d[i] = lp * Math.pow(1 - t, 2.8); } }
    const conv = ctx.createConvolver(); conv.buffer = ir; wet = ctx.createGain(); wet.gain.value = .9; wet.connect(conv).connect(out);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R(-1, 1);
    ctx.onstatechange = flush; muatRek();
  }
  function flush() { if (!ctx || ctx.state !== 'running') return; const n = performance.now(); queue.filter(q => n - q.t < 700).forEach(q => q.f()); queue = []; }
  function unlock() { boot(); if (ctx && ctx.state !== 'running') ctx.resume().then(flush, () => {}); }      // harus di dalam gerakan user
  const play = f => (...a) => { if (!ctx || !on) return; if (ctx.state === 'running') f(...a); else queue.push({ t: performance.now(), f: () => f(...a) }); };
  function env(peak, a, d, t0, send, pan) {
    const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(.0001, t0 + a + d);
    let o = g; if (pan && ctx.createStereoPanner) { o = ctx.createStereoPanner(); o.pan.value = pan; g.connect(o); }
    o.connect(out); if (send) { const s = ctx.createGain(); s.gain.value = send; o.connect(s).connect(wet); } return g;
  }
  function hiss(t0, peak, a, d, f0, f1, q, send, type, pan) {
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + a + d); s.connect(f).connect(env(peak, a, d, t0, send, pan)); s.start(t0, R(0, 1.5)); s.stop(t0 + a + d + .05);
  }
  function tone(t0, freq, peak, a, d, send, type, f1) {
    const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + a + d);
    o.connect(env(peak, a, d, t0, send)); o.start(t0); o.stop(t0 + a + d + .05);
  }
  // lapisan nada yang mengembang lalu pudar; trem = getar halus
  function swell(t0, parts, peak, a, hold, d, send, glide, trem) {
    const g = ctx.createGain(), end = t0 + a + hold + d; g.gain.setValueAtTime(0, t0);
    g.gain.setValueCurveAtTime(Float32Array.from({ length: 24 }, (_, i) => peak * Math.pow(Math.sin(i / 23 * Math.PI / 2), 2)), t0 + .001, a);
    g.gain.setTargetAtTime(peak * .55, t0 + a + .01, .35); g.gain.setTargetAtTime(0, t0 + a + hold, d / 4);
    const vca = ctx.createGain(), lfo = ctx.createOscillator(), amt = ctx.createGain(); lfo.frequency.value = 5.2; amt.gain.value = trem; lfo.connect(amt).connect(vca.gain); lfo.start(t0); lfo.stop(end);
    g.connect(vca).connect(out); const s = ctx.createGain(); s.gain.value = send; vca.connect(s).connect(wet);
    for (const [f, v] of parts) { const o = ctx.createOscillator(), k = ctx.createGain(); k.gain.value = v;
      o.frequency.setValueAtTime(f * glide, t0); o.frequency.exponentialRampToValueAtTime(f * .985, t0 + a + .35); o.frequency.exponentialRampToValueAtTime(f, t0 + a + 1.1);
      o.connect(k).connect(g); o.start(t0); o.stop(end); }
    return { g, end };
  }
  const CORE = [[726, .3], [737, 1], [741.5, .7], [752, .26], [1478, .085], [1112, .04], [2104, .02]], PAD = [[246.5, .8], [329, 1], [493, .75], [563, .3]];
  const snap = (t0, p) => hiss(t0, p, .0015, R(.012, .05), R(2200, 7000), R(900, 2600), R(1, 2.4), .22, 'bandpass', R(-.5, .5));
  let lastSwish = 0, lastTick = 0, pur = null, mauPur = false, siapRek = null;
  // ---------- kucing: rekaman asli (lihat <script data-rek>), cuma dipotong dan disamakan kerasnya. Tidak ada efek pengubah suara ----------
  const DENGKUR = ['p1', 'p4'], MIAW = ['m2', 'm7', 'm3', 'm6'], DESIS = 'h1';
  // SKM: tanpa cadangan MP3 dari internet (tidak ada panggilan ke layanan luar). Browser yang tidak bisa membaca Opus = kucing tanpa suara.
  const rek = {}, NAMA = ['p1', 'p4', 'm2', 'm3', 'm6', 'm7', 'h1'];
  let mentah = null;
  function ambilRek() {                           // dimuat lebih dulu saat mode kucing dibuka, jadi tidak telat saat login
    if (mentah) return;
    mentah = NAMA.map(n => { try { return [n, Uint8Array.from(atob(document.querySelector('[data-rek=' + n + ']').textContent.replace(/\s+/g, '')), c => c.charCodeAt(0)).buffer]; } catch (e) { return [n, null]; } });
    if (ctx) muatRek();
  }
  const urai = ab => new Promise((ok, no) => { if (!ab) return no(); const p = ctx.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(() => {}); });
  const pakaiRek = (n, b, dari, sampai) => { const x = DENGKUR.includes(n) ? lingkar(potong(b, dari, sampai, 0)) : potong(b, dari, sampai, .03);
    const d = x.getChannelData(0); let e = 0; for (const v of d) e += v * v; rek[n] = { b: x, k: 1 / Math.sqrt(e / d.length || 1) }; };      // k = penyama keras
  function muatRek() {
    siapRek = Promise.all((mentah || []).map(([n, ab]) => urai(ab).then(b => pakaiRek(n, b, DENGKUR.includes(n) ? .1 : 0, b.duration - .01))
      .catch(() => {})));
  }
  function potong(b, dari, sampai, sunyi) {       // ambil bagian berisi suara, ratakan puncaknya ke 1, tepi dihaluskan
    const sr = b.sampleRate, d = b.getChannelData(0).slice(dari * sr | 0, Math.min(b.length, sampai * sr | 0)); let mx = 0; for (const v of d) mx = Math.max(mx, Math.abs(v));
    let i0 = 0, i1 = d.length; if (sunyi) { while (i0 < i1 && Math.abs(d[i0]) < mx * sunyi) i0++; while (i1 > i0 && Math.abs(d[i1 - 1]) < mx * sunyi) i1--; i0 = Math.max(0, i0 - .01 * sr | 0); i1 = Math.min(d.length, i1 + .04 * sr | 0); }
    const n = i1 - i0, o = ctx.createBuffer(1, n, sr), q = o.getChannelData(0), a = .008 * sr, z = .05 * sr; for (let i = 0; i < n; i++) q[i] = d[i0 + i] / (mx || 1) * (sunyi ? Math.min(1, i / a, (n - i) / z) : 1);
    return o;
  }
  function lingkar(b) {                           // ujung dilebur ke awal supaya ulangan dengkur tidak terdengar putus
    const d = b.getChannelData(0), x = .7 * b.sampleRate | 0, n = d.length - x, o = ctx.createBuffer(1, n, b.sampleRate), q = o.getChannelData(0);
    for (let i = 0; i < n; i++) { const k = i / x; q[i] = k >= 1 ? d[i] : d[i] * Math.sin(k * Math.PI / 2) + d[n + i] * Math.cos(k * Math.PI / 2); } return o;
  }
  const letak = (dari, pan, ke) => { if (!ctx.createStereoPanner) return dari.connect(ke); const p = ctx.createStereoPanner(); p.pan.value = pan; dari.connect(p).connect(ke); };
  function putar(n, keras, t0, pan) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = rek[n].b; g.gain.value = keras * rek[n].k; s.connect(g); letak(g, pan, out); s.start(t0); return s.buffer.duration; }
  // empat kucing bersahutan: urutan diacak, yang berikut menyahut sebelum yang tadi selesai
  const sahut = play(() => siapRek.then(() => { let t = ctx.currentTime + .02; MIAW.filter(n => rek[n]).map(n => [Math.random(), n]).sort((a, b) => a[0] - b[0]).forEach(([, n], i) => { t += putar(n, .15, t, [-.5, .5, -.2, .25][i]) * .55; }); }));
  // dua kucing mendengkur bersama: satu agak keras, yang lain pelan, bergantian tiap ±4,5 detik
  const startPurr = play(() => siapRek.then(() => { const ada = DENGKUR.filter(n => rek[n]); if (pur || !mauPur || !ada.length) return; const g = ctx.createGain(), gilir = ctx.createOscillator(); gilir.frequency.value = .11;
    const s = ada.map((n, i) => { const q = ctx.createBufferSource(), v = ctx.createGain(), a = ctx.createGain(), k = .1 * rek[n].k; q.buffer = rek[n].b; q.loop = true; v.gain.value = .64 * k; a.gain.value = (i ? -.36 : .36) * k; gilir.connect(a).connect(v.gain); q.connect(v); letak(v, i ? .4 : -.4, g); q.start(); return q; });
    gilir.start(); s.push(gilir); g.gain.value = 0; g.connect(out); g.gain.setTargetAtTime(1, ctx.currentTime, .5); pur = { s, g }; }));
  return {
    get on() { return on; }, unlock, siapkan: ambilRek,
    set(v) { on = v; try { localStorage.setItem('lumos-suara', v ? '1' : '0'); } catch (e) {} if (v) unlock(); if (out) out.gain.setTargetAtTime(v ? VOL : 0, ctx.currentTime, .04); },
    swish: play((v, pan) => { const t = ctx.currentTime; if (t - lastSwish < .16) return; lastSwish = t; hiss(t, .04 + .12 * v, .07, .2, 380 + 420 * v, 1300 + 1900 * v, 1.1, .25, 'bandpass', pan); }),
    tick: play(() => { const t = ctx.currentTime; if (t - lastTick < .05) return; lastTick = t; snap(t, .02); }),
    // k = 1 saat tongkat menyala, 1.35 saat berhasil masuk (lebih lebar dan lebih panjang)
    lumos: play((k = 1) => { const t = ctx.currentTime + .01, big = k > 1, a = big ? .6 : .36, hold = big ? .9 : .5, d = big ? 2.8 : 2.2;
      tone(t, 100, .46 * k, .045, big ? 1.3 : .85, .35, 'sine', 72); hiss(t, .2 * k, .05, .6, 520, 110, .6, .45, 'lowpass');
      hiss(t + .02, .09 * k, a, 1.1, 460, 1700, .7, .9); hiss(t + .04, .03 * k, a * .6, .9, 3200, 6200, .6, .8);
      const c = swell(t, CORE, .24 * k, a, hold, d, .65, 1.032, .16);
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 738; f.Q.value = 24; v.gain.value = 3.4; s.connect(f).connect(v).connect(c.g); s.start(t); s.stop(c.end);
      swell(t + .12, PAD, .035 * k, a + .35, hold + .3, d + .5, .8, 1.004, .06);
      if (big) swell(t + .25, [[984, .6], [1476, .5], [1968, .16]], .035, .75, .8, 2.4, .9, 1.006, .12);
    }),
    nox: play(() => { const t = ctx.currentTime; hiss(t, .13, .04, .45, 1800, 150, .7, .5, 'lowpass'); tone(t, 92, .3, .03, .45, .3, 'sine', 48); tone(t, 738, .07, .03, .55, .8, 'sine', 420); tone(t, 329, .03, .03, .7, .8, 'sine', 246); }),
    humOn: play(() => { if (hum) return; const t = ctx.currentTime, g = ctx.createGain(); g.gain.value = .0001; g.connect(out); g.connect(wet);
      const nodes = [[246.5, .006], [329, .006], [329.8, .005], [737, .0034], [741, .0026]].map(([f, v]) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = f; a.gain.value = v; o.connect(a).connect(g); o.start(); return o; });
      g.gain.setTargetAtTime(1, t + 1.6, .8); g.gain.setTargetAtTime(.3, t + 7, 3); hum = { g, nodes }; }),
    humOff() { if (!hum) return; const h = hum; hum = null; h.g.gain.cancelScheduledValues(ctx.currentTime); h.g.gain.setTargetAtTime(0, ctx.currentTime, .09); setTimeout(() => h.nodes.forEach(o => o.stop()), 700); },
    // percikan api: letupan kecil yang makin jarang + desis
    fail: play(() => { const t = ctx.currentTime; hiss(t, .06, .02, 1.05, 5200, 3000, .7, .2, 'bandpass'); tone(t, 130, .13, .005, .2, .15, 'triangle', 60);
      for (let i = 0; i < 30; i++) { const x = Math.pow(i / 30, 1.5) * 1.15 + R(0, .04); snap(t + x, R(.07, .3) * (1 - x * .55)); } }),
    // ---------- kucing ----------
    purr(v) { mauPur = v; if (!v) { if (pur) { const p = pur; pur = null; p.g.gain.cancelScheduledValues(ctx.currentTime); p.g.gain.setTargetAtTime(0, ctx.currentTime, .12); setTimeout(() => p.s.forEach(x => x.stop()), 900); } return; } startPurr(); },
    meow: sahut,
    growl: play(() => siapRek.then(() => { if (rek[DESIS]) putar(DESIS, .17, ctx.currentTime, 0); })),
    tidur(h) { if (ctx) h ? ctx.suspend() : ctx.resume().then(flush, () => {}); }
  };
})();

/* layar putih "cahaya penuh": di luar #login supaya tetap ada saat halaman SKM sudah tampil, lalu memudar */
function kilat() { let f = document.getElementById('lmflash'); if (!f) { f = document.createElement('div'); f.id = 'lmflash'; f.setAttribute('aria-hidden', 'true'); document.body.appendChild(f); } return f; }
/* logo SKM; takik kanan dilubangi dengan mask supaya cocok di latar apa pun */
function logoL() {
  const id = 'lgl' + (++LOGO_N);
  const w = 'M-100 56 C-90 50 -80 50 -70 56 C-60 62 -50 62 -40 56 C-30 50 -20 50 -10 56 C0 62 10 62 20 56 C30 50 40 50 50 56 C60 62 70 62 80 56 C90 50 100 50 110 56 C120 62 130 62 140 56 V120 H-100 Z';
  return `<svg class="logo" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${id}"><path d="${LOGO_D}"/></clipPath><mask id="${id}m"><rect width="100" height="100" fill="#fff"/><polygon points="100,50 80,61 100,72" fill="#000"/></mask></defs><g mask="url(#${id}m)"><g clip-path="url(#${id})"><g class="lv"><path class="liq" d="${w}" fill="#22C3B5"/></g></g><path d="${LOGO_D}" fill="none" stroke="var(--logo)" stroke-width="8" stroke-linejoin="round"/></g></svg>`;
}
/* v5.13.0 · air di tombol Masuk selama menunggu server. Muka air tegak (tepi kanan berombak di x=0, isi ke kiri).
   Teks digambar dua kali: terang di luar air, gelap di dalam air (dipotong bentuk ombak) → selalu terbaca. */
function airTombol() {
  let o = 'M0 -88'; for (let i = 0; i < 6; i++) o += ' q4.5 11 0 22 q-4.5 11 0 22'; o += ' H-620 V-88 Z';
  const t = c => `<text class="${c}" x="50%" y="50%" dy=".35em" text-anchor="middle"></text>`;
  return `<svg class="lm-air" aria-hidden="true"><defs><clipPath id="lmairc"><path class="a1" d="${o}"/></clipPath></defs><path class="a2 bl" d="${o}"/>${t('tl')}<path class="a1 dp" d="${o}"/><g clip-path="url(#lmairc)">${[[7, 2.4], [15, 1.6], [24, 2], [78, 2.6]].map(([x, r]) => `<circle class="gb" cx="${x}%" cy="70" r="${r}"/>`).join('')}${t('tg')}</g></svg>`;
}
/** HTML halaman login. a = { nama, sub, versi, info } (semua teks biasa; di-esc di sini). */
function html(a) {
  return `<div id="login"><canvas id="room" aria-hidden="true"></canvas><canvas id="fx" aria-hidden="true"></canvas>
<div class="lm-brand">${logoL()}<div>${esc(a.nama)}<small>${esc(a.sub)}</small></div></div>
<div class="lm-tools">
<button class="lm-snd" id="modeBtn" type="button">
  <svg class="lm-cat-off" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9.2V4.4l4 2.7a9.4 9.4 0 0 1 6 0l4-2.7v4.8c.7 1 1 2.2 1 3.5 0 4.3-3.6 7.2-8 7.2s-8-2.9-8-7.2c0-1.3.3-2.5 1-3.5z"/><path d="M9 12.6v.1M15 12.6v.1M11 15.6l1 .8 1-.8"/></svg>
  <svg class="lm-cat-on" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 14.5 9.5"/><path d="M18 3v5M15.5 5.5h5M20.5 11.5v3M19 13h3M10 3v3M8.5 4.5h3"/></svg>
</button>
<button class="lm-snd" id="snd" type="button" aria-pressed="true" aria-label="Suara">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L12.5 19V5L7.6 9.5z"/><g class="on"><path d="M16 9.2a4 4 0 0 1 0 5.6"/><path d="M18.7 6.6a7.7 7.7 0 0 1 0 10.8"/></g><g class="off"><path d="m16.3 9.7 4.6 4.6M20.9 9.7l-4.6 4.6"/></g></svg>
</button>
</div>
<button id="wand" type="button" aria-pressed="false" aria-label="Tongkat sihir. Nyalakan untuk membuka form masuk."></button>
<div class="lm-say"><p class="lm-hint">${a.info ? 'Sesi berakhir. Ayunkan tongkatnya untuk masuk lagi' : 'Ayunkan tongkatnya'}</p></div>
<main class="lm"><div class="lm-stage"><svg id="lcats" viewBox="0 0 440 340" preserveAspectRatio="xMidYMax meet" aria-hidden="true"></svg></div><div class="lm-side">
  <form class="lm-form" id="lform" novalidate>
    <div class="lm-logo lm-rise" style="--n:0">${logoL()}</div>
    <h1 class="lm-rise" style="--n:1">Selamat datang</h1>
    <p class="lm-lead lm-rise" style="--n:1">Masuk untuk mengelola status kontrak.</p>
    <div class="lm-note warn" id="note" role="alert" hidden><span class="ni"></span><span class="nt"></span></div>
    <div class="lm-f lm-rise" style="--n:2"><label for="lu">Username</label><input class="lm-u" id="lu" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" aria-describedby="note"></div>
    <div class="lm-f lm-rise" style="--n:3"><label for="lp">Password</label>
      <div class="lm-pw"><input class="lm-u" id="lp" name="password" type="password" autocomplete="current-password" aria-describedby="note">
        <button type="button" class="lm-eye" id="leye" aria-pressed="false" aria-label="Tampilkan password"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path class="x" d="M4 4l16 16"/></svg></button></div>
      <small>Lupa password? Minta admin FF untuk mereset.</small></div>
    <div class="lm-rise" style="--n:4"><button class="lm-btn" id="lbtn" type="submit"><span class="lm-bt" aria-live="polite">Masuk</span>${airTombol()}</button></div>
    <div class="lm-foot lm-rise" style="--n:5"><span id="versi">v${esc(a.versi)}</span></div>
  </form>
</div></main></div>`;
}

/**
 * Hidupkan halaman login yang sudah ada di DOM (box = #login).
 * opt.login(u, p, tunggu) → Promise {ok:true, …} / {ok:false, pesan, kind}; tunggu(teks) mengganti label tombol (mis. server sibuk).
 * opt.selesai(r, soft) dipanggil tepat saat layar putih penuh (tongkat) / setelah kucing loncat: set tema akun DULU, lalu buka SKM.
 * opt.pesan = { msg, kind: 'warn'|'crit'|'info', field: 'u'|'p', u } untuk pesan awal (mis. sesi berakhir).
 */
function mulai(box, opt) {
  const $ = s => box.querySelector(s);
  const body = box, room = $('#room'), fx = $('#fx'), g2 = fx.getContext('2d');
  const wandBtn = $('#wand'), form = $('#lform'), say = $('.lm-say'), U = $('#lu'), P = $('#lp'), note = $('#note'), flash = kilat();
  const calm = REDUCED;
  let hidup = true, raf = 0;

  const VS = `attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}`;
  const FS = `precision highp float;
  uniform vec2 uRes,uView,uTip,uTail;uniform float uTime,uI,uL,uFat,uEmber,uReach,uSpk;
  float h1(vec2 p){p=mod(floor(p+.5),289.);float a=mod((34.*p.x+1.)*p.x,289.)+p.y;a=mod((34.*a+1.)*a,289.);return mod((34.*a+1.)*a,289.)/289.;}
  float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
  float sq(float x){return x*x;}
  float G(float u,float c,float w){return exp(-sq((u-c)/w));}
  // DESAIN SENDIRI: dahan walnut melengkung, gagang tiga sulur terpilin, pangkal bulat, cincin kaca teal, dua mata kayu di sisi berbeda
  float bend(float u){return .034*u*(1.-u)*sin(u*8.2+.5);}
  float knot(float u){return smoothstep(.045,.062,u)*smoothstep(.252,.232,u);}      // daerah gagang terpilin
  const float PIL=150.;
  float side=0.;                                                                    // -1 / +1: sisi tongkat yang sedang digambar
  float rad(float u){
   float g=.0150+.0040*sin(clamp((u-.05)/.20,0.,1.)*3.1416)+.0016*sin(u*PIL+side*2.36);
   float r=mix(g,mix(.0132,.0040,pow(clamp((u-.27)/.73,0.,1.),.8)),smoothstep(.245,.262,u));
   r=max(r,sqrt(max(0.,sq(.0215)-sq(u-.0225)))*step(u,.06));
   r=max(r,.0178*smoothstep(.0075,.0055,abs(u-.266)));r+=.0016*(G(u,.2555,.003)+G(u,.2765,.003));
   r+=.0062*G(u,.402,.016)*(.5+.5*side)+.0048*G(u,.588,.013)*(.5-.5*side)+.0022*G(u,.79,.010)*(.5+.5*side);
   r+=.0006*sin(u*47.+side)*smoothstep(.3,.4,u)*(1.-u);
   return r*sqrt(clamp((1.-u)/.006,0.,1.))*sqrt(clamp((u+.0015)/.004,0.,1.))*uFat;}
  void main(){
   vec2 p=vec2(gl_FragCoord.x/uRes.x,1.-gl_FragCoord.y/uRes.y)*uView;
   vec2 dl=uTip-p;float d=length(dl);vec3 tint=vec3(.90,.97,1.08);
   float on=min(uI,1.);
   // dinding polos warna panel SKM
   vec2 q=p/uView-.5;
   vec3 base=mix(vec3(.0010,.0018,.0032),vec3(.0037,.0069,.0131),on)*(1.-.5*dot(q,q));
   float att=1./pow(1.+sq(d/(uReach*.62)),1.35);
   vec3 wall=vec3(.056,.102,.178)*tint*att*uI;
   // bayangan tongkat jatuh di dinding
   vec2 ax=normalize(uTip-uTail),pn=vec2(-ax.y,ax.x);vec2 rl=p-uTail;float u=dot(rl,ax)/uL,v=dot(rl,pn),back=1.-u;
   float sw=uL*(.014+.05*max(0.,back));
   wall*=1.-.5*smoothstep(sw,sw*.2,abs(v))*smoothstep(.02,.22,back)*smoothstep(2.2,.9,back);
   vec3 col=base+wall;
   // sisa cahaya samar saat gelap
   col+=vec3(.0016,.0030,.0056)*exp(-sq(length((p-(uTip+uTail)*.5)/(uL*.75))))*(1.-on);
   // pendar di udara
   float fog=.8+.4*(vn(p*.006+vec2(uTime*.05,-uTime*.035))*.65+vn(p*.015-vec2(uTime*.06,0.))*.35);
   float ang=atan(dl.y,dl.x),ray=.88+.24*vn(vec2(ang*5.+9.+uTime*.12,uTime*.22))*smoothstep(0.,60.,d);
   float gl=.62*exp(-d/(uReach*.075))+.21*exp(-d/(uReach*.28))*fog*ray+.012*exp(-d/uReach)*fog;
   col+=mix(tint*vec3(.58,.80,1.14),tint,exp(-d/(uReach*.1)))*gl*uI;
   col+=vec3(.75,.86,1.)*uEmber*(.5*exp(-d/5.)+.045*exp(-d/36.));
   col+=vec3(1.,.60,.24)*uSpk*(.75*exp(-d/(uReach*.07))+.13*exp(-d/(uReach*.3)));

   float px=uView.x/uRes.x;
   if(u>-.01&&u<1.01&&abs(v)<uL*.05){
    float uc=clamp(u,0.,1.),vv=v/uL-bend(uc);side=clamp(vv/.006,-1.,1.);float r=rad(uc);
    float a=smoothstep(.75*px,-.75*px,(abs(vv)-r)*uL)*step(-.0015,u)*step(u,1.);
    if(a>0.){
     float s=clamp(vv/max(r,.0004),-.999,.999),ph=asin(s),e=.0018,k=knot(uc);
     float nu=-(rad(uc+e)-rad(max(0.,uc-e)))/(2.*e),nv=s;
     // gagang: tiga sulur kayu terpilin; batang: satu alur ukir spiral yang menipis
     float tw=ph*1.5+uc*PIL,strand=sqrt(abs(cos(tw*.5)));
     nu+=k*sin(tw)*.95;nv+=k*sin(tw)*.55;
     float cg=abs(fract((ph+uc*150.)/6.2832)-.5),carve=smoothstep(.085,.03,cg)*smoothstep(.285,.30,uc)*smoothstep(.56,.36,uc);
     nv+=carve*.35;
     float gr=vn(vec2(uc*34.,ph*2.6+uc*6.))*.55+vn(vec2(uc*210.,ph*10.))*.45;
     nv+=(gr-.5)*.34*(1.-k);
     vec3 N=normalize(vec3(ax*nu+pn*nv,sqrt(max(.03,1.-s*s))));
     vec3 wood=mix(vec3(.120,.058,.034),vec3(.34,.175,.085),smoothstep(.28,.95,uc))*(.5+.95*gr);
     wood*=mix(1.,.20+.95*strand,k)*(1.-.62*carve);
     wood*=1.-.45*exp(-sq((length(vec2((uc-.402)*55.,s*1.1-.55))-.32)/.14))*G(uc,.402,.03)-.45*exp(-sq((length(vec2((uc-.588)*62.,s*1.1+.5))-.30)/.14))*G(uc,.588,.03);   // mata kayu
     float ring=smoothstep(.2595,.2610,uc)*smoothstep(.2725,.2710,uc);      // cincin kaca teal SKM
     float rim=max(G(uc,.2555,.0030),G(uc,.2765,.0030));
     vec3 al=mix(mix(wood,vec3(.50,.33,.15),rim),vec3(.03,.34,.31),ring);
     float dd=(1.-uc)*uL;vec3 Lw=normalize(vec3(uTip-p,uL*.085));
     float df=max(0.,(dot(N,Lw)+.25)/1.25),fa=1./(1.+sq(dd/(uL*.40)));
     float ss=pow(max(0.,dot(N,normalize(Lw+vec3(0,0,1)))),18.);
     vec3 wc=al*tint*(df*2.5*fa+.42*fa+.10)*uI+tint*ss*mix(.20,.10,k)*fa*uI;
     vec3 Md=normalize(vec3(-.5,-.72,.5));float mo=max(0.,dot(N,Md));
     float dark=mix(1.,.32,on);
     wc+=(al*.8+.012)*vec3(.46,.60,.88)*(mo*.85+.06)*dark+vec3(.45,.62,.95)*pow(max(0.,dot(N,normalize(Md+vec3(0,0,1)))),20.)*.10*dark;
     wc+=al*vec3(1.,.6,.26)*uSpk*1.6*fa;
     wc+=ring*vec3(.02,.46,.41)*(.10+.75*on)*(.55+.45*(1.-s*s));                     // cincin ikut menyala
     wc+=tint*uI*1.5*exp(-dd/(uL*.022));
     col=mix(col,wc,a);
    }
   }
   col+=tint*uI*2.6*exp(-sq(d/(uL*.0135+2.)));
   col=pow(1.-exp(-col*1.75),vec3(1./2.2));
   col+=(h1(gl_FragCoord.xy+floor(fract(uTime)*61.))-.5)/128.;
   gl_FragColor=vec4(col,1);
  }`;

  let gl, prog;
  function program(fs) {
    const s = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, s(gl.VERTEX_SHADER, VS)); gl.attachShader(p, s(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u };
  }
  function glInit() {
    gl = room.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL tidak tersedia');
    prog = program(FS); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  let ok = true;
  try { glInit(); } catch (e) { console.warn('Lumos: pakai tampilan cadangan.', e.message); ok = false; body.classList.add('nogl'); }
  room.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; });
  room.addEventListener('webglcontextrestored', () => { try { glInit(); ok = true; layout(); } catch (e) { body.classList.add('nogl'); } });

  /* =====================================================================
     TATA LETAK
     ===================================================================== */
  let VW = 0, VH = 0, phone = false, q = 1, fxS = 1, reach = 300, pose = {};
  const deg = Math.PI / 180;
  const docPos = el => { let x = 0, y = 0; while (el) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return [x, y]; };
  const dprOf = () => Math.min(devicePixelRatio || 1, 2);
  const sizeRoom = () => { room.width = VW * dprOf() * q | 0; room.height = VH * dprOf() * q | 0; };
  function layout() {
    VW = document.documentElement.clientWidth; VH = innerHeight; phone = VW < 760;
    const [fl, ft] = docPos(form);
    reach = phone ? Math.max(210, VW * .66) : Math.max(230, Math.min(VW * .26, VH * .52));
    if (phone) {
      const L = Math.min(VH * .52, VW * 1.12, 460), a = -66 * deg;
      pose.off = { tx: VW * .5 + Math.cos(a) * L * .5, ty: VH * .44 + Math.sin(a) * L * .5, a, L };
      const l2 = Math.min(VW * .74, 300), a2 = -23 * deg;
      pose.on = { tx: VW * .5 + Math.cos(a2) * l2 * .5 + 4, ty: Math.max(88, ft - 22 + Math.sin(a2) * l2), a: a2, L: l2 };
      say.style.left = say.style.top = '';
    } else {
      const low = VH < 600, L = Math.min(VW * .42, VH * (low ? .58 : .7), 660), cy = VH * (low ? .47 : .52);
      pose.off = { tx: VW * .385, ty: cy - L * .42, a: -57 * deg, L };
      pose.on = { tx: VW * .37, ty: cy - L * .42, a: -62 * deg, L };
      const beside = fl - VW * .34 > 230, foot = pose.off.ty + Math.sin(57 * deg) * L;
      say.style.left = (beside ? VW * .34 : Math.max(30, Math.min(VW * .2, fl - 230))) + 'px';
      say.style.top = (beside ? VH * .66 : Math.min(VH - 76, foot + (low ? 26 : 40))) + 'px';
    }
    fxS = Math.min(dprOf(), 1.5); fx.width = VW * fxS | 0; fx.height = VH * fxS | 0; if (ok) sizeRoom();
  }

  /* =====================================================================
     KEADAAN & GERAK
     ===================================================================== */
  const S = { x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, L: 1 };
  let mode = 'tongkat', masuk = false, lit = false, I = 0, anim = null, revealT = 0, sput = -9, spk = 0, burst = 0, drag = null, flick = null, aim = null, ptr = null, busy = false, tip = [0, 0], tail = [0, 0], pTip = null, tipV = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, now = () => performance.now() / 1000;
  const KEY = calm ? { lumos: [[0, 0], [.8, 1]], nox: [[0, 1], [.5, 0]], win: [[0, 1], [.6, 1.5]] } : {
    lumos: [[0, 0], [.07, .34], [.16, .14], [.62, 1.42], [1.05, 1.1], [2, 1]],        // mengembang bersama suara
    nox: [[0, 1], [.07, 1.25], [.2, .42], [.5, .07], [.8, 0]],
    win: [[0, 1], [.12, .8], [.75, 2.4], [1.35, 7]]
  };
  function run(name) { anim = { k: KEY[name].map(x => x.slice()), t0: now(), name }; anim.k[0][1] = I; }
  function level(t) {
    if (!anim) return lit ? 1 : 0; const k = anim.k, e = t - anim.t0;
    if (e >= k[k.length - 1][0]) { const v = k[k.length - 1][1]; if (anim.name !== 'win') anim = null; return v; }
    let i = 1; while (k[i][0] < e) i++; const f = (e - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return mix(k[i - 1][1], k[i][1], f * f * (3 - 2 * f));
  }
  const setErr = (text, el, kind) => { kind = kind || 'warn'; note.hidden = !text; note.className = 'lm-note ' + kind; note.querySelector('.ni').innerHTML = ic(kind === 'crit' ? 'lock' : kind === 'info' ? 'person' : 'warn'); note.querySelector('.nt').textContent = text || ''; [U, P].forEach(i => { i.closest('.lm-f').classList.toggle('bad', i === el); if (i === el) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); }); };

  let awal = null;                                  // SKM: pesan awal dari halaman sebelumnya (sesi berakhir)
  const tampilAwal = () => setErr(awal.msg, awal.kind === 'info' ? null : (awal.field === 'u' ? U : P), awal.kind);
  function cast(on) {
    if (busy || on === lit || mode === 'kucing') return;
    lit = on; run(on ? 'lumos' : 'nox'); revealT = now(); sput = -9;
    body.classList.toggle('lit', on); wandBtn.setAttribute('aria-pressed', on);
    wandBtn.setAttribute('aria-label', on ? 'Tongkat sihir menyala. Ketuk untuk memadamkan.' : 'Tongkat sihir. Nyalakan untuk membuka form masuk.');
    form.inert = !on; if (on && awal) tampilAwal(); else setErr('');      // SKM: pesan awal (mis. sesi berakhir) tampil saat form muncul
    spell(on ? 'Lumos' : 'Nox');
    if (on) {
      body.classList.add('show', 'wipe'); Sfx.lumos(); Sfx.humOn(); sparks(calm ? 0 : 40, .8);
      if (!phone && matchMedia('(hover:hover)').matches) setTimeout(() => { if (lit && !drag && !form.contains(document.activeElement)) U.focus({ preventScroll: true }); }, 1500);
    } else {
      body.classList.add('wipe'); Sfx.nox(); Sfx.humOff(); aim = null; if (form.contains(document.activeElement)) document.activeElement.blur();
      if (scrollY) scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  /* ---------- percikan ---------- */
  const parts = [], sprite = {};
  for (const [n, c] of [['cool', '190,214,255'], ['warm', '255,196,120'], ['gold', '255,168,70']]) {
    const s = sprite[n] = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, '#fff'); r.addColorStop(.16, `rgba(${c},.95)`); r.addColorStop(.42, `rgba(${c},.22)`); r.addColorStop(1, `rgba(${c},0)`); x.fillStyle = r; x.fillRect(0, 0, 64, 64);
  }
  function sparks(n, pow, kind) {
    for (let i = 0; i < n && parts.length < 240; i++) {
      const a = Math.random() * 6.283, v = (50 + Math.pow(Math.random(), 2) * 520) * pow * (phone ? .72 : 1);
      parts.push({ x: tip[0], y: tip[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * pow, t: 0, m: .4 + Math.random() * 1.1, s: 1.5 + Math.random() * 3.1, k: kind ? (Math.random() < .25 ? 'warm' : kind) : (Math.random() < .25 ? 'warm' : 'cool') });
    }
  }
  /* tulisan mantra: tembus pandang, lalu buyar dari kiri ke kanan seperti debu tertiup */
  let spellFx = null;
  if (document.fonts && document.fonts.load) document.fonts.load('italic 62px "SKM Mantra"').catch(() => {});
  function spell(txt) {
    const px = phone ? 54 : 62, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), f = `italic 400 ${px}px "SKM Mantra","Palatino Linotype",Georgia,serif`;
    x.font = f; const w = Math.ceil(x.measureText(txt).width) + 16, h = Math.ceil(px * 1.4); c.width = w; c.height = h; x.font = f; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(txt, 6, h / 2);
    const d = x.getImageData(0, 0, w, h).data, p = [], s = 1.3;
    for (let j = 0; j < h; j += s) for (let i = 0; i < w; i += s) { const a = d[((j | 0) * w + (i | 0)) * 4 + 3] / 255; if (a > .2) { const r = Math.random();
      p.push({ x: i + Math.random() * .9 - .45, y: j + Math.random() * .9 - .45, a, t: .75 + i / w * .75 + Math.random() * .35, vx: 14 + r * 58, vy: -(8 + Math.random() * 40), m: .9 + Math.random() * 1.3, w: Math.random() * 6.3 }); } }
    const b = say.getBoundingClientRect(); spellFx = { p, t0: now(), x: phone ? (lit ? VW - w - 18 : (VW - w) / 2) : b.left - 4, y: phone && lit ? docPos(form)[1] - h - 4 : b.top - h * .35 };   // HP: di celah antara tongkat dan logo
  }
  function drawSpell(g, t) {
    const e = t - spellFx.t0, masuk = clamp((e - .16) / .35, 0, 1); let hidup = false; g.fillStyle = '#d3e2ff';
    for (const q of spellFx.p) {
      const k = calm ? 0 : Math.max(0, e - q.t), z = calm ? clamp((e - 1) / .8, 0, 1) : k / q.m; if (z >= 1) continue; hidup = true;
      const s = 1.5 - .7 * z; g.globalAlpha = .3 * q.a * masuk * Math.pow(1 - z, 1.6);
      g.fillRect(spellFx.x + q.x + q.vx * k * (.35 + k) + Math.sin(k * 4 + q.w) * 5 * z, spellFx.y + q.y + q.vy * k * (.35 + k * .6) + Math.cos(k * 3 + q.w) * 4 * z, s, s);
    }
    g.globalAlpha = 1; if (!hidup) spellFx = null;
  }
  const dust = Array.from({ length: 36 }, () => ({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .7, p: Math.random() * 9 }));

  /* ---------- sentuhan ---------- */
  function speedOf(e) { const t = e.timeStamp, d = Math.hypot(e.clientX - drag.lx, e.clientY - drag.ly), dt = Math.max(1, t - drag.lt); drag.v = mix(drag.v, d / dt, .5); drag.max = Math.max(drag.max, drag.v); drag.way += d; drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = t; }
  const swung = () => drag.max > .62 && drag.way > 46;
  wandBtn.addEventListener('pointerdown', e => {
    if (busy || e.button) return; Sfx.unlock(); flick = null;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, lt: e.timeStamp, v: 0, max: 0, way: 0, dx: 0, dy: 0, cast: false, touch: e.pointerType !== 'mouse' };
    try { wandBtn.setPointerCapture(e.pointerId); } catch (_) {}
  });
  wandBtn.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return; speedOf(e); drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y;
    if (drag.v > .5) Sfx.swish(clamp(drag.v / 2.6, 0, 1), clamp(e.clientX / VW * 2 - 1, -.8, .8));
    if (!lit && !drag.cast && !drag.touch && swung()) { drag.cast = true; cast(true); }
  });
  function drop(e) {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; Sfx.unlock();
    if (e.type === 'pointerup' && !d.cast) {
      if (d.way < 9) { flick = { t: now(), done: false, on: !lit }; Sfx.swish(lit ? .25 : .6, 0); }
      else if (!lit && (swung() || d.way > 70)) cast(true);      // di HP mantra lepas saat jari diangkat, supaya suara diizinkan browser
    }
    drag = null;
  }
  wandBtn.addEventListener('pointerup', drop); wandBtn.addEventListener('pointercancel', drop);
  wandBtn.addEventListener('click', e => { if (e.detail === 0 && !drag && !busy) { Sfx.unlock(); flick = { t: now(), done: false, on: !lit }; Sfx.swish(.5, 0); } });
  wandBtn.addEventListener('contextmenu', e => e.preventDefault());
  const onPtr = e => { if (e.pointerType === 'mouse') ptr = [e.clientX, e.clientY]; };

  /* =====================================================================
     PUTARAN FRAME
     ===================================================================== */
  const BURST = calm ? .5 : 1.35;
  let last = now(), slow = 0, frames = 0, was = 0, tuned = false, nextNudge = now() + 1.6;
  function step(dt, t) {
    const p = lit ? pose.on : pose.off;
    const px = p.tx - Math.cos(p.a) * p.L * .75, py = p.ty - Math.sin(p.a) * p.L * .75 - (lit ? scrollY : 0);
    let ta = p.a, gx = px, gy = py, k = 62, c = 12.5, ka = 64, ca = 6.6;
    if (!calm) { gy += Math.sin(t * 1.15) * (phone ? 4 : 6); ta += Math.sin(t * .83) * .014; }
    if (burst) { if (!calm) { const f = clamp((t - burst) / .6, 0, 1); gy -= 26 * f; ta -= .12 * f; } }                 // tongkat terangkat saat berhasil
    else if (drag) { gx += drag.dx * .62; gy += drag.dy * .62; ta += clamp(drag.dx * .0044 + drag.dy * .0022, -.95, .95); k = 420; c = 36; ka = 270; ca = 20; }
    else if (flick) {
      const e = t - flick.t, lite = flick.on ? 1 : .45;
      if (e < .18) { ta -= .5 * lite; gy -= 12 * lite; } else if (e < .36) { ta += .34 * lite; gx += 16 * lite; gy += 8; }
      ka = 320; ca = 22; k = 240; c = 24; if (!flick.done && e > (calm ? 0 : flick.on ? .27 : .2)) { flick.done = true; cast(flick.on); } if (e > .4) flick = null;
    } else if (aim) { const b = aim.getBoundingClientRect(); ta += clamp((Math.atan2(b.top + b.height / 2 - S.y, b.left + b.width * .4 - S.x) - p.a) * .14, -.02, .16); }
    else if (ptr && !phone) ta += clamp((ptr[0] - VW * .4) / VW, -.5, .6) * .09 + clamp((ptr[1] - VH * .5) / VH, -.5, .5) * .07;
    S.vx += ((gx - S.x) * k - S.vx * c) * dt; S.vy += ((gy - S.y) * k - S.vy * c) * dt; S.va += ((ta - S.a) * ka - S.va * ca) * dt;
    S.x += S.vx * dt; S.y += S.vy * dt; S.a += S.va * dt; S.L += (p.L - S.L) * (1 - Math.exp(-dt * 5.5));
  }
  function frame() {
    raf = 0; if (!hidup || mode === 'kucing') return; raf = requestAnimationFrame(frame);      // berhenti sendiri setelah masuk / di mode kucing
    const t = now(); let dt = t - last; last = t;
    if (dt < .25 && t > 2) { frames++; slow += dt; if (frames === 50) { const ms = slow / 50; frames = slow = 0;       // kualitas menyesuaikan perangkat
      if (ok && !tuned) { if (was && ms > was * .88) { q = Math.min(1, q + .2); tuned = true; sizeRoom(); } else if (ms > .027 && q > .55) { was = ms; q -= .2; sizeRoom(); } else if (was) tuned = true; } } }
    dt = Math.min(dt, .05); const n = Math.ceil(dt / .008); for (let i = 0; i < n; i++) step(dt / n, t);
    const ca = Math.cos(S.a), sa = Math.sin(S.a);
    tip = [S.x + ca * S.L * .75, S.y + sa * S.L * .75]; tail = [S.x - ca * S.L * .25, S.y - sa * S.L * .25];
    if (pTip) tipV = mix(tipV, Math.hypot(tip[0] - pTip[0], tip[1] - pTip[1]) / Math.max(dt, .004), .3); pTip = tip;
    I = level(t); let In = I * (lit && !anim && !calm ? 1 + .035 * Math.sin(t * 2.1) + .02 * Math.sin(t * 5.3) : 1);

    // gagal: ujung tongkat memercik seperti kembang api kecil, cahaya ruang hanya goyang sedikit
    const se = t - sput; spk = 0;
    if (se < 1.3) { const e = Math.pow(1 - se / 1.3, .8), w = .5 + .5 * Math.sin(se * 31 + 2 * Math.sin(se * 17)); spk = e * (.45 + .75 * w) * (calm ? .4 : 1); In *= 1 - e * (calm ? .15 : .2 + .22 * w); if (!calm && se < .95) sparks(Math.random() < .75 ? 1 + (Math.random() * 2.4 * e | 0) : 0, .34 + .3 * Math.random(), 'gold'); }

    wandBtn.style.width = S.L + 46 + 'px'; wandBtn.style.transform = `translate(${tail[0]}px,${tail[1]}px) rotate(${S.a}rad) translateX(-20px)`;
    if (body.classList.contains('wipe')) {
      const b = form.getBoundingClientRect(), e = t - revealT, far = Math.hypot(Math.max(Math.abs(tip[0] - b.left), Math.abs(tip[0] - b.right)), Math.max(Math.abs(tip[1] - b.top), Math.abs(tip[1] - b.bottom))) + 260;
      const f = lit ? clamp((e - .22) / 1.25, 0, 1) : 1 - clamp(e / .55, 0, 1), r = far * (lit ? 1 - Math.pow(1 - f, 2) : f * f);
      form.style.setProperty('--mx', tip[0] - b.left + 'px'); form.style.setProperty('--my', tip[1] - b.top + 'px'); form.style.setProperty('--r', r + 'px');
      if (lit && f === 1) body.classList.remove('wipe'); if (!lit && f === 0) body.classList.remove('wipe', 'show');
    }
    // berhasil: pendar di ujung tongkat membesar sampai layar putih penuh
    if (burst && flash.className === 'on') {
      const f = clamp((t - burst) / BURST, 0, 1), far = Math.hypot(Math.max(tip[0], VW - tip[0]), Math.max(tip[1], VH - tip[1]));
      if (calm) { flash.style.background = '#fff'; flash.style.opacity = f; }
      else { const r = far * 1.05 * Math.pow(f, 2.7), soft = 30 + far * .55 * Math.sin(Math.min(1, f * 1.15) * Math.PI * .5) * (1 - Math.pow(f, 6));
        flash.style.background = f >= 1 ? '#fff' : `radial-gradient(circle at ${tip[0]}px ${tip[1]}px,#fff ${r}px,rgba(236,244,255,${.35 + .6 * f}) ${r + soft * .35}px,rgba(214,230,255,0) ${r + soft}px)`; }
    }

    let ember = 0;
    if (!lit && !drag && !flick) { ember = .5 + .3 * Math.sin(t * 2.2); if (!calm && t > nextNudge) { nextNudge = t + 3.6; S.va += 1.5; sparks(6, .24); } }
    if (!lit && drag) ember = .9 + clamp(tipV / 900, 0, 1.6);
    if (tipV > 420 && !calm && Math.random() < clamp(tipV / 2600, .1, .85)) { sparks(1 + (tipV > 1400), .22); if (drag) Sfx.tick(); }
    if (ok) drawRoom(t, In, ember); else { body.style.setProperty('--lx', tip[0] + 'px'); body.style.setProperty('--ly', tip[1] + 'px'); body.style.setProperty('--i', Math.min(In, 1.4)); }
    drawFx(dt, t, In, ember);
  }
  function drawRoom(t, In, ember) {
    const u = prog.u; gl.viewport(0, 0, room.width, room.height); gl.useProgram(prog.p);
    gl.uniform2f(u.uRes, room.width, room.height); gl.uniform2f(u.uView, VW, VH); gl.uniform2f(u.uTip, ...tip); gl.uniform2f(u.uTail, ...tail);
    gl.uniform1f(u.uTime, t % 1000); gl.uniform1f(u.uI, In); gl.uniform1f(u.uL, S.L); gl.uniform1f(u.uFat, S.L < 340 ? 1.16 : 1); gl.uniform1f(u.uEmber, ember); gl.uniform1f(u.uReach, reach); gl.uniform1f(u.uSpk, spk);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function drawFx(dt, t, In, ember) {
    const g = g2; g.setTransform(fxS, 0, 0, fxS, 0, 0); g.clearRect(0, 0, VW, VH); g.globalCompositeOperation = 'lighter'; if (!ok) drawPlainWand(g, In, ember); if (spellFx) drawSpell(g, t);
    for (const d of dust) { const x = (d.x * VW + Math.sin(t * .16 + d.p) * 42 + t * 5 * d.z) % VW, y = ((d.y * VH - t * 6 * d.z) % VH + VH) % VH, e = Math.hypot(x - tip[0], y - tip[1]);
      const a = Math.min(1, In) * .55 * d.z / (1 + (e / reach) ** 2) * (.6 + .4 * Math.sin(t * 1.3 + d.p)); if (a < .02) continue; g.globalAlpha = a; const s = 5 + 6 * d.z; g.drawImage(sprite.cool, x - s / 2, y - s / 2, s, s); }
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.m) { parts.splice(i, 1); continue; }
      const k = Math.exp(-dt * 2.3); p.vx *= k; p.vy = p.vy * k + 210 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const f = 1 - p.t / p.m, s = p.s * (2 + 3 * f);
      g.globalAlpha = f * f * (.75 + .25 * Math.sin(p.t * 40 + i)); const st = 1 + Math.min(3.4, Math.hypot(p.vx, p.vy) / 130); g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.vy, p.vx)); g.drawImage(sprite[p.k], -s * st / 2, -s / 2, s * st, s); g.restore(); }
    g.globalAlpha = 1;
  }
  function drawPlainWand(g, In, ember) {      // hanya kalau WebGL mati
    const L = S.L, P = (u, r, s) => [tail[0] + Math.cos(S.a) * L * u - Math.sin(S.a) * r * L * s, tail[1] + Math.sin(S.a) * L * u + Math.cos(S.a) * r * L * s];
    const pr = [[0, .006], [.008, .018], [.022, .022], [.042, .016], [.09, .017], [.15, .020], [.21, .017], [.255, .016], [.266, .019], [.277, .014], [.38, .012], [.402, .016], [.43, .011], [.588, .011], [.8, .007], [1, .004]];
    g.globalCompositeOperation = 'source-over'; const gr = g.createLinearGradient(...tail, ...tip); gr.addColorStop(0, '#33231a'); gr.addColorStop(.4, '#4e3322'); gr.addColorStop(1, In > .1 ? '#cfe0fb' : '#6b4a31'); g.fillStyle = gr; g.beginPath();
    pr.forEach(([u, r], i) => g[i ? 'lineTo' : 'moveTo'](...P(u, r, 1))); pr.slice().reverse().forEach(([u, r]) => g.lineTo(...P(u, r, -1))); g.fill(); g.globalCompositeOperation = 'lighter';
    const s = 40 + 200 * Math.min(In, 1.5); g.globalAlpha = Math.min(1, In + ember * .4); g.drawImage(sprite[spk > .3 ? 'gold' : 'cool'], tip[0] - s / 2, tip[1] - s / 2, s, s);
  }

  /* =====================================================================
     FORM
     ===================================================================== */
  const snd = $('#snd'), paintSnd = () => { snd.setAttribute('aria-pressed', Sfx.on); snd.title = Sfx.on ? 'Matikan suara' : 'Nyalakan suara'; };
  snd.onclick = () => { Sfx.set(!Sfx.on); paintSnd(); if (!Sfx.on) Sfx.humOff(); else if (lit) Sfx.humOn(); purrSync(); }; paintSnd();
  form.addEventListener('focusin', e => { if (e.target.matches('input')) aim = e.target; purrSync(); });
  form.addEventListener('focusout', () => { aim = null; setTimeout(purrSync, 60); });

  /* ---------- mode tongkat / kucing ---------- */
  // dengkur: terus ada sebelum login, diam saat kotak password dipakai dan setelah berhasil
  function purrSync() { Sfx.purr(mode === 'kucing' && Sfx.on && !masuk && document.activeElement !== P); }
  const onGerak = () => { if (mode === 'kucing') { Sfx.unlock(); purrSync(); } };   // browser baru mengizinkan suara setelah gerakan user
  const modeBtn = $('#modeBtn');
  function pasTongkat() { const p = lit ? pose.on : pose.off; S.L = p.L; S.a = p.a; S.x = p.tx - Math.cos(p.a) * p.L * .75; S.y = p.ty - Math.sin(p.a) * p.L * .75; S.vx = S.vy = S.va = 0; pTip = null; }
  function setMode(m) {
    mode = m; try { localStorage.setItem('skm-login-mode', m); } catch (e) {}
    Sfx.humOff(); burst = 0; anim = null; I = 0; lit = false; drag = flick = aim = spellFx = null; sput = -9; parts.length = 0; masuk = busy = false;
    const cat = m === 'kucing', ke = cat ? 'Ganti ke mode tongkat' : 'Ganti ke mode kucing';
    body.classList.remove('lit', 'show', 'wipe'); body.classList.toggle('mode-cat', cat); modeBtn.title = ke; modeBtn.setAttribute('aria-label', ke);
    wandBtn.setAttribute('aria-pressed', 'false'); wandBtn.setAttribute('aria-label', 'Tongkat sihir. Nyalakan untuk membuka form masuk.');
    setErr(''); form.inert = !cat; layout(); scrollTo(0, 0); pasTongkat(); last = now();
    if (cat) { Sfx.siapkan(); KC.mood = 'idle'; mulaiKucing(); if (!phone) U.focus({ preventScroll: true }); }
    else { if (KC.E) KC.E.mati = true; jalan(); }      // kucing SKM berhenti di mode tongkat
    purrSync();
  }
  modeBtn.onclick = () => { if (busy) return; Sfx.unlock(); const ganti = () => setMode(mode === 'kucing' ? 'tongkat' : 'kucing'); if (document.startViewTransition && !calm) document.startViewTransition(ganti); else ganti(); };
  $('#leye').onclick = e => { const b = e.currentTarget, s = P.type === 'password'; P.type = s ? 'text' : 'password'; b.setAttribute('aria-pressed', s); b.setAttribute('aria-label', s ? 'Sembunyikan password' : 'Tampilkan password'); P.focus(); };
  [U, P].forEach(i => i.addEventListener('input', () => { if (!note.hidden) setErr(''); }));
  function fail(text, el, kind) { setErr(text, el, kind); if (mode === 'kucing') { kucingSedih(); Sfx.purr(false); Sfx.growl(); el.focus(); return; } sput = now(); Sfx.fail(); sparks(calm ? 0 : 16, .5, 'gold'); if (!calm) S.va += 1.6; el.focus(); }

  /* v5.13.0 · loading tombol (dua mode): ditekan → air surut ke kiri, lalu maju ke kanan makin pelan; penuh HANYA bila server sudah menjawab.
     Kurangi gerakan: air diam di tengah, teks tetap memberi tahu. */
  const LAMA = 8000;   // ms tanpa jawaban → "Masih menunggu server…"
  const Air = (() => {
    const b = $('#lbtn'), t = $('.lm-bt'), sv = $('.lm-air'), tx = [...sv.querySelectorAll('text')], a1 = [...sv.querySelectorAll('.a1')], a2 = sv.querySelector('.a2'), gb = [...sv.querySelectorAll('.gb')];
    let id = 0, tm = 0, l = 1.06, v = 0, t0 = 0, lalu = 0, W = 360, isi = false;
    const teks = s => { t.textContent = s; tx.forEach(e => { e.textContent = s; }); };
    const tulis = (n, y) => { const x = n * W; a1.forEach(e => e.setAttribute('transform', `translate(${x.toFixed(1)} ${(-(y % 44)).toFixed(1)})`)); a2.setAttribute('transform', `translate(${(x + 9).toFixed(1)} ${(y * 1.3 % 44 - 44).toFixed(1)})`); };
    const lepas = () => { cancelAnimationFrame(id); id = 0; clearTimeout(tm); b.classList.remove('air'); };
    const detik = n => {
      const dt = Math.min(.034, (n - (lalu || n)) / 1000), s = (n - t0) / 1000, y = n / 1000 * 34, L = LAMA / 1000; lalu = n;
      const T = isi ? 1.06 : .1 + .62 * (1 - Math.exp(-s / 2.6)) + (s > L ? .18 * (1 - Math.exp(-(s - L) / 4)) : 0), K = isi || s < .6 ? 70 : 30;
      v += (K * (T - l) - 1.8 * Math.sqrt(K) * v) * dt; l += v * dt; tulis(l, y);
      gb.forEach((g, i) => { const d = [1.7, 2.3, 2, 1.5][i], p = ((n / 1000 + i * .45) % d) / d; g.setAttribute('cy', (54 - p * 60).toFixed(1)); });
      if (isi && l > 1.03) { lepas(); return; }
      id = requestAnimationFrame(detik);
    };
    return {
      teks,
      mulai() {
        lepas(); W = b.clientWidth || 360; isi = false; l = 1.06; v = 0; lalu = 0; t0 = performance.now(); b.disabled = true; teks('Memeriksa akun…'); b.classList.add('air');
        tm = setTimeout(() => teks('Masih menunggu server…'), LAMA);
        if (calm) tulis(.5, 0); else { tulis(l, 0); id = requestAnimationFrame(detik); }
      },
      selesai(s) { clearTimeout(tm); isi = true; b.disabled = false; teks(s); if (calm) lepas(); },
      stop: lepas
    };
  })();

  form.addEventListener('submit', async e => {
    e.preventDefault(); if (busy || (!lit && mode !== 'kucing')) return; Sfx.unlock();
    const u = U.value.trim(), p = P.value; if (!u || !p) return fail('Isi username dan password.', u ? P : U);
    busy = true; Air.mulai(); if (mode === 'kucing') { KC.mood = 'idle'; KC.main = true; if (KC.E) KC.E.bola('mulai'); } let r;
    try { r = await opt.login(u, p, Air.teks); } catch (_) { r = { ok: false, pesan: 'Server tidak menjawab. Coba lagi.' }; }
    Air.selesai(r && r.ok ? 'Berhasil' : 'Masuk'); KC.main = false; if (KC.E) KC.E.bola(r && r.ok ? 'lempar' : 'jatuh');
    if (!r || !r.ok) { busy = false; return fail((r && r.pesan) || 'Belum bisa masuk. Coba lagi.', P, r && r.kind); }
    masuk = true; if (document.activeElement) document.activeElement.blur(); sput = -9; setErr('');
    const lanjut = soft => { form.reset(); P.type = 'password'; $('#leye').setAttribute('aria-pressed', 'false'); opt.selesai(r, soft); };
    if (mode === 'kucing') { Sfx.purr(false); Sfx.meow(); KC.mood = 'happy'; if (KC.E) KC.E.loncat(phone); setTimeout(() => lanjut(true), calm ? 300 : 1050); return; }
    run('win'); Sfx.humOff(); Sfx.lumos(1.35); sparks(calm ? 0 : 40, .9); burst = now(); flash.style.opacity = ''; flash.className = 'on';
    setTimeout(() => {
      flash.style.background = '#fff'; lanjut(false);
      setTimeout(() => { flash.style.opacity = ''; flash.className = 'on out'; }, 160); setTimeout(() => { flash.className = ''; }, 900);
    }, BURST * 1000 + 60);
  });
  /* ---------- mulai ---------- */
  function jalan() { if (!raf && hidup && mode !== 'kucing') { last = now(); raf = requestAnimationFrame(frame); } }
  [U, P].forEach(i => i.addEventListener('input', () => { awal = null; if (KC.mood === 'sad') KC.mood = 'idle'; }));
  { let m = 'tongkat'; try { m = localStorage.getItem('skm-login-mode') || m; } catch (e) {} layout(); setMode(m === 'kucing' ? 'kucing' : 'tongkat'); }
  awal = opt.pesan || null; if (awal) { tampilAwal(); if (awal.u) U.value = awal.u; }
  let rz;
  const onResize = () => { clearTimeout(rz); rz = setTimeout(() => { if (!hidup) return;
    if (phone && document.documentElement.clientWidth === VW && form.contains(document.activeElement)) return;   // keyboard HP terbuka
    const w = VW, h = VH; layout(); if (Math.abs(w - VW) + Math.abs(h - VH) > 90) pasTongkat(); }, 120); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (hidup) layout(); });
  return {
    ptr: onPtr, gerak: onGerak, resize: onResize,
    stop() {       // dipanggil saat halaman login ditutup (berhasil masuk / pindah halaman): semua gerak & suara dengkur berhenti
      hidup = false; if (raf) cancelAnimationFrame(raf); raf = 0; Air.stop(); KC.main = false; Sfx.purr(false); Sfx.humOff(); clearTimeout(rz);
      if (KC.E) KC.E.mati = true;
      try { const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {}
    }
  };
}

let cur = null;
// pendengar global dipasang sekali; hanya bekerja saat halaman login hidup
addEventListener('pointermove', e => { if (cur) cur.ptr(e); }, { passive: true });
['pointerdown', 'keydown'].forEach(n => addEventListener(n, () => { if (cur) cur.gerak(); }, true));
addEventListener('resize', () => { if (cur) cur.resize(); });
document.addEventListener('visibilitychange', () => Sfx.tidur(document.hidden));
return {
  html,
  buka(box, opt) { if (cur) cur.stop(); document.documentElement.classList.add('lm-on'); cur = mulai(box, opt); },
  tutup() { if (!cur) return; cur.stop(); cur = null; document.documentElement.classList.remove('lm-on'); },
  get hidup() { return !!cur; }
};
})();
