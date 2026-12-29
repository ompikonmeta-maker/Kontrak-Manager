/* ================= v5.15.0 · Login tiga mode: piknik (bawaan), tongkat ("Lumos") & kucing =================
   - Piknik: tepi sungai kartun yang bisa disentuh (piknik-login.js, piknik.js, suara-piknik.js). Gambar ikut jam & cuaca BMKG.
   - Tongkat: benda 3D berukir (tongkat.js). Cahaya merambat lewat ukiran sampai ke ujung, lalu setelah berhasil menulis sapaan.
   - Kucing: gambar tinta datar (kucing-tinta.js, pentas-tinta.js), canvas 2D biasa. Bisa dielus.
   - Suara kucing: rekaman asli CC0 di <script data-rek> yang disusun ulang (suara-kucing.js). Suara tongkat dibuat di sini.
   - Password hanya dikirim ke server lewat opt.login; tidak pernah disimpan di localStorage/log. */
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
    ctx.onstatechange = flush; siapKucing();
  }
  function flush() { if (!ctx || ctx.state !== 'running') return; const n = performance.now(); queue.filter(q => n - q.t < 700).forEach(q => q.f()); queue = []; if (dk) setelDengkur(); }   // v5.15.2: dengkur yang diminta sebelum suara diizinkan dimulai sekarang
  function unlock() { boot(); return ctx && ctx.state !== 'running' ? ctx.resume().then(flush, () => {}) : Promise.resolve(); }      // harus di dalam gerakan user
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
  let lastSwish = -9, lastTick = -9, K = null, mauK = false, dk = 0, dkPan = -.35;
  // ---------- kucing: semua dari rekaman asli (SuaraKucing) ----------
  const ambilRek = n => { const e = document.querySelector('[data-rek="' + n + '"]'); return e ? Uint8Array.from(atob(e.textContent.replace(/\s+/g, '')), c => c.charCodeAt(0)).buffer : null; };
  const siapKucing = () => { if (!K && ctx && mauK) K = SuaraKucing.buat(ctx, out, ambilRek); return K; };
  const kucing = f => play((...a) => { const k = siapKucing(); if (k) k.siap.then(() => f(k, ...a)); });
  const setelDengkur = kucing(k => { if (dk) k.dengkur(dk, dkPan); });
  return {
    get on() { return on; }, get siap() { return !!ctx && ctx.state === 'running'; }, unlock, siapkan() { mauK = true; siapKucing(); },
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
    /** dengkur: 0 = diam, .4 = santai, 1 = sedang dielus; pan = posisi kucing yang dielus */
    purr(v, pan) { if (v === dk && pan == null) return; dk = v; if (pan != null) dkPan = pan; if (!v) { if (K) K.dengkur(0); return; } setelDengkur(); },
    meow: kucing(k => k.sahut()), sedih: kucing(k => k.sedih()),
    miaw: kucing((k, id, gaya, kuat) => k.miaw(id, gaya, { kuat })), buk: kucing((k, kuat, f, d) => k.buk(kuat, f, d)), bersin: kucing((k, pan) => k.bersin(pan)),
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
/* v5.15.1 · ikon tema login di kanan atas (urutan dari pengguna); bunga = Piknik, hanya bila file piknik.html terpasang */
const MODE = [
  ['tongkat', 'Tongkat sihir', '<path d="M4 20 13.6 10.4"/><path d="M4 20l4-4" stroke-width="3.1"/><path d="M17.3 3.2l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"/><path d="M20 13.2v2.4M18.8 14.4h2.4M10.2 4.2v2.4M9 5.4h2.4"/>'],
  ['kucing', 'Kucing', '<path d="M4.6 4.2 8.3 7a10 10 0 0 1 7.4 0l3.7-2.8v8.6a7.4 7 0 0 1-14.8 0z"/><path d="M9.1 11.8v1M14.9 11.8v1" stroke-width="2.1"/><path d="M10.5 15.4q.75.9 1.5 0 .75.9 1.5 0"/>'],
  ['piknik', 'Piknik', '<path d="M10.2 5.7A2.5 2.5 0 1 1 13.8 5.7A2.5 2.5 0 1 1 14.9 9.2A2.5 2.5 0 1 1 12 11.3A2.5 2.5 0 1 1 9.1 9.2A2.5 2.5 0 1 1 10.2 5.7z"/><circle cx="12" cy="8.2" r="1.1"/><path d="M12 13.6V21M12 20.2c0-2.4 1.7-3.8 4.6-3.8 0 2.5-1.7 3.8-4.6 3.8z"/>']
];
/** HTML halaman login. a = { nama, sub, versi, info } (semua teks biasa; di-esc di sini). */
function html(a) {
  return `<div id="login"><canvas id="room" aria-hidden="true"></canvas><canvas id="fx" aria-hidden="true"></canvas>
<div class="lm-brand">${logoL()}<div>${esc(a.nama)}<small>${esc(a.sub)}</small></div></div>
<div class="lm-piknik" id="lpiknik" aria-hidden="true"></div>
<div class="lm-tools">
<div class="lm-tema" id="ltema" role="group" aria-label="Tema halaman login">${MODE.filter(([m]) => m !== 'piknik' || LoginPiknik.ada).map(([m, t, g]) => `<button class="lm-snd" type="button" aria-pressed="false" data-mode="${m}" aria-label="Tema ${t}" title="Tema ${t}"><svg viewBox="0 0 24 24" aria-hidden="true">${g}</svg></button>`).join('')}</div>
<i class="lm-batas" aria-hidden="true"></i>
<button class="lm-snd" id="snd" type="button" aria-pressed="true" aria-label="Suara">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L12.5 19V5L7.6 9.5z"/><g class="on"><path d="M16 9.2a4 4 0 0 1 0 5.6"/><path d="M18.7 6.6a7.7 7.7 0 0 1 0 10.8"/></g><g class="off"><path d="m16.3 9.7 4.6 4.6M20.9 9.7l-4.6 4.6"/></g></svg>
</button>
</div>
<button id="wand" type="button" aria-pressed="false" aria-label="Tongkat sihir. Nyalakan untuk membuka form masuk."></button>
<div class="lm-say" aria-hidden="true">${a.info ? `<p class="lm-hint">Sesi berakhir. Nyalakan tongkatnya untuk masuk lagi.</p>` : ''}</div>
<main class="lm"><div class="lm-stage" id="lpentas"></div><div class="lm-side">
  <form class="lm-form" id="lform" novalidate>
    <div class="lm-logo lm-rise" style="--n:0">${logoL()}</div>
    <h1 class="lm-rise" style="--n:1" id="lsalam">Selamat datang</h1>
    <p class="lm-lead lm-rise" style="--n:1">Masuk untuk mengelola status kontrak.</p>
    <div class="lm-note warn" id="note" role="alert" hidden><span class="ni"></span><span class="nt"></span></div>
    <div class="lm-f lm-rise" style="--n:2"><label for="lu">Username</label><input class="lm-u" id="lu" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" aria-describedby="note"></div>
    <div class="lm-f lm-rise" style="--n:3"><label for="lp">Password</label>
      <div class="lm-pw"><input class="lm-u" id="lp" name="password" type="password" autocomplete="current-password" aria-describedby="note">
        <button type="button" class="lm-eye" id="leye" aria-pressed="false" aria-label="Tampilkan password"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path class="x" d="M4 4l16 16"/></svg></button></div>
      <small class="lm-caps" id="lcaps" role="status" hidden>${ic('warn')}Caps Lock menyala</small>
      <small>Lupa password? Minta admin FF untuk mereset.</small></div>
    <div class="lm-rise" style="--n:4"><button class="lm-btn" id="lbtn" type="submit"><span class="lm-bt" aria-live="polite">Masuk</span>${airTombol()}</button></div>
    <div class="lm-foot lm-rise" style="--n:5"><span id="versi">v${esc(a.versi)}</span><span class="lm-bmkg">Cuaca: BMKG Kuningan Barat</span></div>
  </form>
</div></main></div>`;
}

/* derau halus −1…1 (dasar kelip cahaya) */
const derau = s => x => { const i = Math.floor(x), f = x - i, h = k => { const v = Math.sin(k * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }; return (h(i) + (h(i + 1) - h(i)) * f * f * (3 - 2 * f)) * 2 - 1; };

/**
 * Hidupkan halaman login yang sudah ada di DOM (box = #login).
 * opt.login(u, p, tunggu) → Promise {ok:true, …} / {ok:false, pesan, kind}; tunggu(teks) mengganti label tombol (mis. server sibuk).
 * opt.siap(r) dipanggil begitu server bilang berhasil (sebelum sapaan / loncat).
 * opt.selesai(r, soft) dipanggil tepat saat layar putih penuh (tongkat) / setelah kucing loncat: set tema akun DULU, lalu buka SKM.
 * opt.pesan = { msg, kind: 'warn'|'crit'|'info', field: 'u'|'p', u } untuk pesan awal (mis. sesi berakhir).
 */
function mulai(box, opt) {
  const $ = s => box.querySelector(s);
  const body = box, room = $('#room'), fx = $('#fx'), g2 = fx.getContext('2d');
  const wandBtn = $('#wand'), form = $('#lform'), say = $('.lm-say'), U = $('#lu'), P = $('#lp'), note = $('#note'), flash = kilat(), stage = $('#lpentas');
  const calm = opt.tenang != null ? opt.tenang : REDUCED;
  let hidup = true, raf = 0, jeda = false;
  // bingkai: seluruh jendela, atau wadah (mockup)
  const wd = opt.wadah || null, asal = () => { if (!wd) return [0, 0]; const r = wd.getBoundingClientRect(); return [r.left, r.top]; };
  const ukuran = () => wd ? [wd.clientWidth, wd.clientHeight] : [document.documentElement.clientWidth, innerHeight];
  const gulir = () => wd ? box.scrollTop : scrollY, kePuncak = halus => (wd ? box : window).scrollTo({ top: 0, behavior: halus ? 'smooth' : 'auto' });
  const kotak = el => { const r = el.getBoundingClientRect(), [x, y] = asal(); return { left: r.left - x, top: r.top - y, right: r.right - x, bottom: r.bottom - y, width: r.width, height: r.height }; };

  /* ---------- mesin tongkat: dibuat saat mode tongkat pertama kali dibuka ---------- */
  let wg = null, ok = true, muncul = 0;
  function pasangMesin() { if (wg || !ok) return; try { wg = TongkatHD.buka(room, { kecil: phone, ketat: opt.ketat }); if (!wg) throw new Error('WebGL2 tidak tersedia'); } catch (e) { gagalMesin(e); } }
  function gagalMesin(e) { console.warn('Lumos: pakai tampilan cadangan.', e && e.message); wg = null; ok = false; body.classList.add('nogl'); }
  room.addEventListener('webglcontextlost', e => { e.preventDefault(); wg = null; });
  room.addEventListener('webglcontextrestored', () => { if (hidup) { pasangMesin(); layout(); } });

  /* =====================================================================
     TATA LETAK
     ===================================================================== */
  let VW = 0, VH = 0, phone = false, q = 1, fxS = 1, reach = 300, pose = {}, tenangF = [1e5, 2e5, 1e5, 2e5];
  const deg = Math.PI / 180;
  const docPos = el => { let x = 0, y = 0; while (el && el !== wd) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return [x, y]; };
  const dprOf = () => Math.min(devicePixelRatio || 1, 2);
  const sizeRoom = () => { room.width = VW * dprOf() * q | 0; room.height = VH * dprOf() * q | 0; };
  function layout() {
    [VW, VH] = ukuran(); phone = VW < 760;
    const [fl, ft] = docPos(form);
    reach = phone ? Math.max(210, VW * .66) : Math.max(230, Math.min(VW * .26, VH * .52));
    if (phone) {
      const L = Math.min(VH * .56, VW * 1.2, 500), a = -64 * deg;
      pose.off = { tx: VW * .5 + Math.cos(a) * L * .5, ty: VH * .45 + Math.sin(a) * L * .5, a, L };
      const l2 = Math.min(VW * .80, 320), a2 = -23 * deg;
      pose.on = { tx: VW * .5 + Math.cos(a2) * l2 * .5 + 4, ty: Math.max(88, ft - 26 + Math.sin(a2) * l2), a: a2, L: l2 };
      say.style.left = say.style.top = ''; tenangF = [1e5, 2e5, ft - 60, ft + 60];
    } else {
      const low = VH < 600, L = Math.min(VW * .45, VH * (low ? .62 : .76), 720), cy = VH * (low ? .49 : .53);
      pose.off = { tx: VW * .385, ty: cy - L * .42, a: -57 * deg, L };
      pose.on = { tx: VW * .37, ty: cy - L * .42, a: -62 * deg, L };
      const beside = fl - VW * .34 > 230, foot = pose.off.ty + Math.sin(57 * deg) * L;
      say.style.left = (beside ? VW * .34 : Math.max(30, Math.min(VW * .2, fl - 230))) + 'px';
      say.style.top = (beside ? VH * .66 : Math.min(VH - 76, foot + (low ? 26 : 40))) + 'px';
      tenangF = [Math.max(VW * .40, fl - VW * .16), fl + 10, 1e5, 2e5];
    }
    fxS = Math.min(dprOf(), 1.5); fx.width = VW * fxS | 0; fx.height = VH * fxS | 0; if (ok) sizeRoom();
  }

  /* =====================================================================
     KEADAAN & GERAK
     ===================================================================== */
  const S = { x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, L: 1, r: 0, vr: 0, r0: 0 };
  let mode = 'tongkat', masuk = false, lit = false, I = 0, anim = null, revealT = 0, sput = -9, spk = 0, burst = 0, drag = null, flick = null, aim = null, ptr = null, busy = false, tip = [0, 0], tail = [0, 0], pTip = null, tipV = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, now = () => performance.now() / 1000;
  const ALIR = calm ? 0 : .34;                                                            // detik yang dibutuhkan cahaya untuk merambat dari cincin ke ujung
  const KEY = calm ? { lumos: [[0, 0], [.8, 1]], nox: [[0, 1], [.5, 0]], win: [[0, 1], [.6, 1.5]] } : {
    lumos: [[0, 0], [ALIR - .03, .02], [ALIR + .05, .95], [ALIR + .12, .42], [ALIR + .44, 1.5], [ALIR + .9, 1.1], [2.2, 1]],   // ukiran penuh dulu, baru ujungnya menyala
    nox: [[0, 1], [.06, 1.22], [.18, .40], [.48, .07], [.8, 0]],
    win: [[0, 1], [.12, .8], [.75, 2.4], [1.35, 7]]
  };
  function run(name) { anim = { k: KEY[name].map(x => x.slice()), t0: now(), name }; anim.k[0][1] = I; }
  function level(t) {
    if (!anim) return lit ? 1 : 0; const k = anim.k, e = t - anim.t0;
    if (e >= k[k.length - 1][0]) { const v = k[k.length - 1][1]; if (anim.name !== 'win') anim = null; return v; }
    let i = 1; while (k[i][0] < e) i++; const f = (e - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return mix(k[i - 1][1], k[i][1], f * f * (3 - 2 * f));
  }
  const setErr = (text, el, kind) => { kind = kind || 'warn'; note.hidden = !text; note.className = 'lm-note ' + kind; note.querySelector('.ni').innerHTML = ic(kind === 'crit' ? 'lock' : kind === 'info' ? 'person' : 'warn'); note.querySelector('.nt').textContent = text || ''; [U, P].forEach(i => { i.closest('.lm-f').classList.toggle('bad', i === el); if (i === el) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); }); };
  /* ---------- kelip: derau alami beberapa kecepatan + sesekali meredup sebentar seperti api tertiup ---------- */
  const n1 = derau(1), n2 = derau(2), n3 = derau(3), n4 = derau(4); let redup = null, redupNanti = now() + 6;
  function kelip(t) {
    if (calm) return [1, .04]; if (t > redupNanti) { redup = { t0: t, d: .09 + Math.random() * .15 }; redupNanti = t + 4.5 + Math.random() * 7; }
    let w = 0; if (redup) { const e = t - redup.t0; w = e < .06 ? e / .06 : Math.exp(-(e - .06) / .15) * Math.cos((e - .06) * 15); if (e > 1.1) redup = null; else w *= redup.d; }
    return [1 + .050 * n1(t * .55) + .032 * n2(t * 1.7) + .020 * n3(t * 4.3) + .012 * n4(t * 11) - w, .06 + .05 * n1(t * .8 + 9) + 1.6 * Math.max(0, w)];
  }
  /* ---------- cahaya di dalam ukiran: cincin → jalinan → alur spiral → ujung ---------- */
  const TEAL = [.17, .92, .82], AMBER = [1.25, .44, .10], AWAL = .30; let ubahT = -9, pernah = false, denyut = [], ujung = 0, muka = AWAL, terangMuka = 0, tetap = 0, kaca = .04;
  const denyutkan = (lama, kuat, tiba) => { if (!calm && denyut.length < 4) denyut.push({ t0: now(), d: lama, k: kuat, tiba }); };
  function aliran(t) {
    const e = t - ubahT, h = x => x * x * (3 - 2 * x);
    if (lit) { const f = clamp(e / Math.max(.01, ALIR), 0, 1); muka = AWAL + .78 * Math.pow(f, 1.35); terangMuka = f < 1 ? 2.2 : 2.2 * Math.exp(-(e - ALIR) / .30); tetap = (burst ? .42 + 1.5 * clamp((t - burst) / .7, 0, 1) : .42) * clamp(e / .25, 0, 1); kaca = .34 + 1.1 * Math.exp(-Math.max(0, e) / .45); }
    else if (pernah) { const f = clamp(e / 1.7, 0, 1); muka = AWAL + .78 * (1 - h(f)); terangMuka = f < 1 ? .55 : 0; tetap = .42 * (1 - f * .55) * (f < 1 ? 1 : 0); kaca = .04 + .30 * Math.exp(-Math.max(0, e) / .9); }
    else { muka = AWAL; terangMuka = tetap = 0; kaca = .05 + .025 * Math.sin(t * 1.3); }
    for (const d of denyut) { d.u = AWAL + .74 * Math.pow(clamp((t - d.t0) / d.d, 0, 1), 1.25); kaca += .5 * d.k * Math.exp(-(t - d.t0) / .12); if (!d.sampai && t - d.t0 >= d.d) { d.sampai = true; if (d.tiba) d.tiba(); else { ujung = Math.min(.5, ujung + .16 * d.k); sparks(Math.random() < .6 ? 1 : 2, .13); } } }
    denyut = denyut.filter(d => t - d.t0 < d.d + .05);
  }


  let awal = null;                                  // pesan awal dari halaman sebelumnya (sesi berakhir)
  const tampilAwal = () => setErr(awal.msg, awal.kind === 'info' ? null : (awal.field === 'u' ? U : P), awal.kind);
  function cast(on) {
    if (busy || on === lit || mode !== 'tongkat') return;
    lit = on; pernah = true; ubahT = now(); denyut = []; run(on ? 'lumos' : 'nox'); revealT = now() + (on ? ALIR * .8 : 0); sput = -9;
    body.classList.toggle('lit', on); wandBtn.setAttribute('aria-pressed', on);
    wandBtn.setAttribute('aria-label', on ? 'Tongkat sihir menyala. Ketuk untuk memadamkan.' : 'Tongkat sihir. Nyalakan untuk membuka form masuk.');
    form.inert = !on; if (on && awal) tampilAwal(); else setErr('');
    spell(on ? 'Lumos' : 'Nox'); if (!calm) S.r0 += Math.PI;                          // tongkat berputar setengah lingkaran di tangan 
    if (on) {
      body.classList.add('show', 'wipe'); Sfx.lumos(); Sfx.humOn(); setTimeout(() => { if (lit && hidup) { sparks(calm ? 0 : 44, .8); sebar(300); } }, ALIR * 1000);
      if (!phone && matchMedia('(hover:hover)').matches) setTimeout(() => { if (hidup && lit && !drag && !form.contains(document.activeElement)) U.focus({ preventScroll: true }); }, 1700);
    } else {
      body.classList.add('wipe'); Sfx.nox(); Sfx.humOff(); aim = null; if (form.contains(document.activeElement)) document.activeElement.blur(); berasap(calm ? 0 : 11);
      if (gulir()) kePuncak(true);
    }
  }

  /* ---------- percikan ---------- */
  const parts = [], sprite = {};
  for (const [n, c] of [['cool', '190,214,255'], ['warm', '255,196,120'], ['gold', '255,168,70'], ['teal', '120,240,225']]) {
    const s = sprite[n] = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, '#fff'); r.addColorStop(.16, `rgba(${c},.95)`); r.addColorStop(.42, `rgba(${c},.22)`); r.addColorStop(1, `rgba(${c},0)`); x.fillStyle = r; x.fillRect(0, 0, 64, 64);
  }
  function sparks(n, pow, kind) {
    for (let i = 0; i < n && parts.length < 240; i++) {
      const a = Math.random() * 6.283, v = (50 + Math.pow(Math.random(), 2) * 520) * pow * (phone ? .72 : 1);
      parts.push({ x: tip[0], y: tip[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * pow, t: 0, m: .4 + Math.random() * 1.1, s: 1.5 + Math.random() * 3.1, k: kind ? (Math.random() < .25 ? 'warm' : kind) : (Math.random() < .25 ? 'warm' : 'cool') });
    }
  }
  { const s = sprite.asap = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(150,172,205,.55)'); r.addColorStop(.5, 'rgba(130,152,190,.18)'); r.addColorStop(1, 'rgba(120,140,180,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); }
  /* ---------- asap tipis saat padam ---------- */
  const asap = []; function berasap(n) { for (let i = 0; i < n; i++) asap.push({ x: tip[0], y: tip[1], t: -i * .085, m: 1.5 + Math.random() * .8, w: Math.random() * 6.3, s: 5 + Math.random() * 5, vx: (Math.random() - .5) * 10 }); }
  /* ---------- kunang-kunang: mengitari ujung tongkat, tertinggal saat tongkat diayun, tersedot saat berhasil ---------- */
  const kunang = Array.from({ length: 13 }, (_, i) => ({ a: Math.random() * 6.28, w: (.35 + Math.random() * .75) * (i % 3 ? 1 : -1), r: .05 + .15 * Math.pow(Math.random(), 1.2), e: .30 + Math.random() * .55, m: Math.random() * 3.14, x: 0, y: 0, vx: 0, vy: 0, s: 1.3 + Math.random() * 1.7, p: Math.random() * 9, v: 0 }));
  function sebar(v) { for (const k of kunang) { k.x = tip[0]; k.y = tip[1]; const a = Math.random() * 6.28, z = v * (.4 + Math.random()); k.vx = Math.cos(a) * z; k.vy = Math.sin(a) * z; } }
  /* ---------- jejak cahaya mengikuti ayunan ---------- */
  let jejak = [];

  /* tulisan mantra: tembus pandang, lalu buyar dari kiri ke kanan seperti debu tertiup */
  let spellFx = null;
  if (document.fonts && document.fonts.load) { document.fonts.load('italic 62px "SKM Mantra"').catch(() => {}); document.fonts.load('44px "SKM Sapaan"').catch(() => {}); }
  function spell(txt) {
    const px = phone ? 54 : 62, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), f = `italic 400 ${px}px "SKM Mantra","Palatino Linotype",Georgia,serif`;
    x.font = f; const w = Math.ceil(x.measureText(txt).width) + 16, h = Math.ceil(px * 1.4); c.width = w; c.height = h; x.font = f; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(txt, 6, h / 2);
    const d = x.getImageData(0, 0, w, h).data, p = [], s = 1.3;
    for (let j = 0; j < h; j += s) for (let i = 0; i < w; i += s) { const a = d[((j | 0) * w + (i | 0)) * 4 + 3] / 255; if (a > .2) { const r = Math.random();
      p.push({ x: i + Math.random() * .9 - .45, y: j + Math.random() * .9 - .45, a, t: .75 + i / w * .75 + Math.random() * .35, vx: 14 + r * 58, vy: -(8 + Math.random() * 40), m: .9 + Math.random() * 1.3, w: Math.random() * 6.3 }); } }
    const b = kotak(say); spellFx = { p, t0: now(), x: phone ? (lit ? VW - w - 18 : (VW - w) / 2) : b.left - 4, y: phone && lit ? docPos(form)[1] - h - 4 : b.top - h * .35 };   // HP: di celah antara tongkat dan logo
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
  /* ---------- 2H · berhasil: cahaya lepas dari ujung tongkat, menulis sapaan, kembali ke ujung, baru layar memutih ---------- */
  const SP = { pergi: .24, tulis: .85, pulang: .33 }; let sapa = null;
  const salam = () => { const j = new Date().getHours(); return 'Selamat ' + (j >= 4 && j < 11 ? 'pagi' : j >= 11 && j < 15 ? 'siang' : j >= 15 && j < 18 ? 'sore' : 'malam'); };
  function buatSapa(nama) {
    const n = String(nama || '').trim().replace(/\s+/g, ' ').slice(0, 32), b = kotak(form), cx = phone ? VW / 2 : b.left + b.width / 2, lebar = phone ? VW - 44 : Math.min(620, 2 * Math.min(cx - VW * .44, VW - 26 - cx)), F = px => `400 ${px}px Calibri,"SKM Sapaan",Carlito,sans-serif`, uk = document.createElement('canvas').getContext('2d');
    const garis = (n ? [[salam() + ',', phone ? 23 : 28], [n, phone ? 34 : 44]] : [[salam(), phone ? 30 : 38]]).map(([t, px]) => { uk.font = F(px); const w = uk.measureText(t).width; if (w > lebar) px = Math.max(16, px * lebar / w); uk.font = F(px); return { t, px, w: uk.measureText(t).width }; });
    const PD = 34, D = Math.min(2, dprOf()), tinggi = garis.reduce((a, g) => a + g.px * 1.12, 0); let y = phone ? Math.max(tip[1] + 70, VH * .44 - tinggi / 2) : VH * .47 - tinggi / 2;
    for (const g of garis) {
      const w = Math.ceil(g.w + PD * 2), h = Math.ceil(g.px * 1.5 + PD * 2), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = w; c.height = h; x.font = F(g.px); x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(g.t, PD, h / 2);
      const d = x.getImageData(0, 0, w, h).data; g.jalur = []; for (let i = PD - 4; i < w - PD + 6; i += 3) { let a = -1, z = -1; for (let j = 0; j < h; j += 2) if (d[(j * w + i) * 4 + 3] > 90) { if (a < 0) a = j; z = j; } g.jalur.push([i, a < 0 ? null : a, z]); }
      let s = [h / 2, h / 2]; for (const q of g.jalur) { if (q[1] == null) { q[1] = s[0]; q[2] = s[1]; } s = [q[1], q[2]]; }
      const k = g.c = document.createElement('canvas'); k.width = w * D; k.height = h * D; const q = k.getContext('2d'); q.scale(D, D); q.font = F(g.px); q.textBaseline = 'middle'; q.shadowColor = 'rgba(92,150,255,.95)'; q.shadowBlur = Math.min(20, g.px * .3) * D; q.fillStyle = 'rgba(150,190,255,.55)'; q.fillText(g.t, PD, h / 2); q.shadowBlur = Math.min(6, g.px * .09) * D; q.shadowColor = 'rgba(170,205,255,.9)'; q.fillStyle = '#eef4ff'; q.fillText(g.t, PD, h / 2);
      g.x = cx - g.w / 2 - PD; g.y = y - PD - g.px * .19; g.lw = w; g.lh = h; y += g.px * 1.12;
    }
    const tot = garis.reduce((a, g) => a + g.w, 0); let u = 0; for (const g of garis) { g.u0 = u; u += g.w / tot; g.u1 = u; }
    return { garis, t0: now(), total: calm ? .9 : SP.pergi + SP.tulis + SP.pulang, pena: null };
  }
  const titikSapa = (g, f) => { const i = Math.min(g.jalur.length - 1, Math.max(0, f * (g.jalur.length - 1) | 0)), q = g.jalur[i]; return [g.x + q[0], g.y + mix(q[1], q[2], .5 + .5 * Math.sin(q[0] * .21))]; };
  function gambarSapa(g, t, dt) {
    const s = sapa, e = t - s.t0; if (calm) { g.globalAlpha = clamp(e / .3, 0, 1); for (const l of s.garis) g.drawImage(l.c, l.x, l.y, l.lw, l.lh); g.globalAlpha = 1; return; }
    const u = clamp((e - SP.pergi) / SP.tulis, 0, 1), w = u < .5 ? u * (1.06 - .12 * u) : 1 - (1 - u) * (.94 + .12 * (1 - u)); let pena = null, kuat = 1;
    for (const l of s.garis) { const f = clamp((w - l.u0) / (l.u1 - l.u0), 0, 1); if (f <= 0) continue; const x1 = f >= 1 ? l.lw : 34 + (l.lw - 68) * f, D = l.c.width / l.lw, tepi = f >= 1 ? 0 : 26; g.globalAlpha = 1; if (x1 - tepi > 0) g.drawImage(l.c, 0, 0, (x1 - tepi) * D, l.c.height, l.x, l.y, x1 - tepi, l.lh);
      for (let i = 0; i < tepi; i += 2) { const a = x1 - tepi + i; if (a < 0) continue; g.globalAlpha = 1 - i / tepi; g.drawImage(l.c, a * D, 0, 2 * D, l.c.height, l.x + a, l.y, 2, l.lh); } if (f < 1 || w >= 1) pena = titikSapa(l, f); }
    const lengkung = (a, b, k, h) => { const m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - h], q = 1 - k; return [q * q * a[0] + 2 * q * k * m[0] + k * k * b[0], q * q * a[1] + 2 * q * k * m[1] + k * k * b[1]]; };
    if (e < SP.pergi) { const k = e / SP.pergi; pena = lengkung(tip, titikSapa(s.garis[0], 0), k * k * (3 - 2 * k), 40); }
    else if (u >= 1) { const k = clamp((e - SP.pergi - SP.tulis) / SP.pulang, 0, 1), z = titikSapa(s.garis[s.garis.length - 1], 1); pena = lengkung(z, tip, k * k * (3 - 2 * k), 90); if (burst) kuat = 0; }
    if (pena && kuat) { const a = s.pena || pena, d = Math.hypot(pena[0] - a[0], pena[1] - a[1]), n = Math.min(16, Math.ceil(d / 4)); for (let i = 1; i <= n; i++) if (parts.length < 230 && Math.random() < .5) { const r = Math.random() * 6.28, v = 8 + 34 * Math.random(); parts.push({ x: mix(a[0], pena[0], i / n), y: mix(a[1], pena[1], i / n), vx: Math.cos(r) * v, vy: Math.sin(r) * v - 12, t: 0, m: .35 + Math.random() * .6, s: .9 + Math.random() * 1.5, k: Math.random() < .2 ? 'warm' : 'cool' }); }
      g.globalAlpha = .9; g.drawImage(sprite.cool, pena[0] - 34, pena[1] - 34, 68, 68); g.globalAlpha = 1; g.drawImage(sprite.cool, pena[0] - 13, pena[1] - 13, 26, 26); s.pena = pena; }
    g.globalAlpha = 1;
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
    if (drag.v > .5) Sfx.swish(clamp(drag.v / 2.6, 0, 1), clamp((e.clientX - asal()[0]) / VW * 2 - 1, -.8, .8));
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
  let ptrT = -9;
  const onPtr = e => { const [ax, ay] = asal(), x = e.clientX - ax, y = e.clientY - ay; if (e.pointerType === 'mouse') { ptr = [x, y]; ptrT = now(); } };

  /* =====================================================================
     PUTARAN FRAME
     ===================================================================== */
  const BURST = calm ? .5 : 1.35; let lamaB = BURST, kali = 0, lewati = null;
  let last = now(), slow = 0, frames = 0, was = 0, tuned = false, nextNudge = now() + 1.6, msLayar = 0;
  function step(dt, t) {
    const p = lit ? pose.on : pose.off;
    const px = p.tx - Math.cos(p.a) * p.L * .75, py = p.ty - Math.sin(p.a) * p.L * .75 - (lit ? gulir() : 0);
    let ta = p.a, gx = px, gy = py, k = 62, c = 12.5, ka = 64, ca = 6.6;
    if (!calm) { gy += Math.sin(t * 1.15) * (phone ? 4 : 6); ta += Math.sin(t * .83) * .014; }
    if (sapa && !burst && !calm) { const e = t - sapa.t0; ta += e < .22 ? -.16 : e < SP.pergi + SP.tulis ? .10 + .05 * Math.sin((e - .22) * 9) : 0; }                 // tongkat ikut mengayun selama cahayanya menulis
    else if (burst) { if (!calm) { const f = clamp((t - burst) / .6, 0, 1); gy -= 26 * f; ta -= .12 * f; } }                 // tongkat terangkat saat berhasil
    else if (drag) { gx += drag.dx * .62; gy += drag.dy * .62; ta += clamp(drag.dx * .0044 + drag.dy * .0022, -.95, .95); k = 420; c = 36; ka = 270; ca = 20; }
    else if (flick) {
      const e = t - flick.t, lite = flick.on ? 1 : .45;
      if (e < .18) { ta -= .5 * lite; gy -= 12 * lite; } else if (e < .36) { ta += .34 * lite; gx += 16 * lite; gy += 8; }
      ka = 320; ca = 22; k = 240; c = 24; if (!flick.done && e > (calm ? 0 : flick.on ? .27 : .2)) { flick.done = true; cast(flick.on); } if (e > .4) flick = null;
    } else if (aim) { const b = kotak(aim); ta += clamp((Math.atan2(b.top + b.height / 2 - S.y, b.left + b.width * .4 - S.x) - p.a) * .14, -.02, .16); }
    else if (ptr && !phone) ta += clamp((ptr[0] - VW * .4) / VW, -.5, .6) * .09 + clamp((ptr[1] - VH * .5) / VH, -.5, .5) * .07;
    S.vx += ((gx - S.x) * k - S.vx * c) * dt; S.vy += ((gy - S.y) * k - S.vy * c) * dt; S.va += ((ta - S.a) * ka - S.va * ca) * dt;
    { const rt = S.r0 + (calm ? 0 : .10 * Math.sin(t * .46) + (drag ? clamp(drag.dx * .010, -.8, .8) : 0)); S.vr += ((rt - S.r) * 46 - S.vr * 9.5) * dt; S.r += S.vr * dt; }
    S.x += S.vx * dt; S.y += S.vy * dt; S.a += S.va * dt; S.L += (p.L - S.L) * (1 - Math.exp(-dt * 5.5));
  }
  function frame() {
    raf = 0; if (!hidup || jeda || mode !== 'tongkat') return; raf = requestAnimationFrame(frame);      // berhenti sendiri setelah masuk / di mode kucing
    const t = now(); let dt = t - last; last = t;
    if (dt < .25 && muncul >= 1) { frames++; slow += dt; if (frames === 45) { const ms = slow / 45; msLayar = ms * 1000; frames = slow = 0;       // kualitas menyesuaikan perangkat
      if (ok && !tuned) { if (was && ms > was * .88) { q = Math.min(1, q + .15); tuned = true; sizeRoom(); } else if (ms > .024 && q > .5) { was = ms; q -= .18; sizeRoom(); } else if (was) tuned = true; } } }
    dt = Math.min(dt, .05); const n = Math.ceil(dt / .008); for (let i = 0; i < n; i++) step(dt / n, t);
    const ca = Math.cos(S.a), sa = Math.sin(S.a);
    tip = [S.x + ca * S.L * .75, S.y + sa * S.L * .75]; tail = [S.x - ca * S.L * .25, S.y - sa * S.L * .25];
    if (pTip) tipV = mix(tipV, Math.hypot(tip[0] - pTip[0], tip[1] - pTip[1]) / Math.max(dt, .004), .3); pTip = tip;
    aliran(t); ujung *= Math.exp(-dt * 7); const [kl, hg] = lit ? kelip(t) : [1, 0];
    I = level(t); let In = I * (anim && anim.name === 'win' ? 1 : kl) * (1 + ujung);

    // gagal: ukiran menyala jingga, ujung tongkat memercik seperti kembang api kecil, cahaya ruang hanya goyang sedikit
    const se = t - sput; spk = 0; let am = 0;
    if (se < 1.3) { const e = Math.pow(1 - se / 1.3, .8), w = .5 + .5 * Math.sin(se * 31 + 2 * Math.sin(se * 17)); am = Math.min(1, e * 1.5) * (calm ? 1 : .72 + .28 * w); spk = e * (.45 + .75 * w) * (calm ? .4 : 1); In *= 1 - e * (calm ? .15 : .2 + .22 * w); if (!calm && se < .95) sparks(Math.random() < .75 ? 1 + (Math.random() * 2.4 * e | 0) : 0, .34 + .3 * Math.random(), 'gold'); }

    wandBtn.style.width = S.L + 46 + 'px'; wandBtn.style.transform = `translate(${tail[0]}px,${tail[1]}px) rotate(${S.a}rad) translateX(-20px)`;
    if (body.classList.contains('wipe')) {
      const b = kotak(form), e = Math.max(0, t - revealT), far = Math.hypot(Math.max(Math.abs(tip[0] - b.left), Math.abs(tip[0] - b.right)), Math.max(Math.abs(tip[1] - b.top), Math.abs(tip[1] - b.bottom))) + 260;
      const f = lit ? clamp((e - .22) / 1.25, 0, 1) : 1 - clamp(e / .55, 0, 1), r = far * (lit ? 1 - Math.pow(1 - f, 2) : f * f);
      form.style.setProperty('--mx', tip[0] - b.left + 'px'); form.style.setProperty('--my', tip[1] - b.top + 'px'); form.style.setProperty('--r', r + 'px');
      if (lit && f === 1) body.classList.remove('wipe'); if (!lit && f === 0) body.classList.remove('wipe', 'show');
    }
    // berhasil: pendar di ujung tongkat membesar sampai layar putih penuh
    if (burst && flash.className === 'on') {
      const f = clamp((t - burst) / lamaB, 0, 1), far = Math.hypot(Math.max(tip[0], VW - tip[0]), Math.max(tip[1], VH - tip[1]));
      if (calm) { flash.style.background = '#fff'; flash.style.opacity = f; }
      else { const r = far * 1.05 * Math.pow(f, 2.7), soft = 30 + far * .55 * Math.sin(Math.min(1, f * 1.15) * Math.PI * .5) * (1 - Math.pow(f, 6));
        const [ox, oy] = asal(), fr = flash.getBoundingClientRect(); flash.style.background = f >= 1 ? '#fff' : `radial-gradient(circle at ${tip[0] + ox - fr.left}px ${tip[1] + oy - fr.top}px,#fff ${r}px,rgba(236,244,255,${.35 + .6 * f}) ${r + soft * .35}px,rgba(214,230,255,0) ${r + soft}px)`; }
    }

    let ember = 0;
    if (!lit && !drag && !flick) {
      ember = .42 + .22 * Math.sin(t * 2.2) + .5 * Math.exp(-(t - ubahT) / .5) * (pernah ? 1 : 0);
      // undangan: seberkas cahaya kecil merambat di ukiran, sampai di ujung, lalu berpercik dan padam lagi
      if (!calm && t > nextNudge) { nextNudge = t + 4.4; denyutkan(.85, .55, () => { if (!lit && !drag) { S.va += 1.4; ujung = .5; sparks(7, .24); } }); }
      ember += ujung * 1.6;
    }
    if (!lit && drag) ember = .9 + clamp(tipV / 900, 0, 1.6);
    if (tipV > 420 && !calm && Math.random() < clamp(tipV / 2600, .1, .85)) { sparks(1 + (tipV > 1400), .22); if (drag) Sfx.tick(); }
    if (!calm && (tipV > 240 || jejak.length)) { if (tipV > 240) jejak.push([tip[0], tip[1], t, Math.min(1, tipV / 1500)]); while (jejak.length && t - jejak[0][2] > .42) jejak.shift(); }
    let siapG = false;
    if (ok) { try { pasangMesin(); if (wg) siapG = wg.gambar({ VW, VH, tip, tail, L: S.L, t, I: In, ember, spk, roll: S.r, reach, hangat: hg, muncul, gemuk: S.L < 340 ? 1.22 : 1, tenang: tenangF, alir: [muka, terangMuka, tetap * kl, kaca], denyut: [0, 1, 2, 3].map(i => denyut[i] ? denyut[i].u : -1), kuat: [0, 1, 2, 3].map(i => denyut[i] ? denyut[i].k : 0), ukir: TEAL.map((v, i) => mix(v, AMBER[i], am)) }); } catch (e) { gagalMesin(e); } }
    if (siapG || !ok) muncul = Math.min(1, muncul + dt * 1.6);
    if (!ok) { body.style.setProperty('--lx', tip[0] + 'px'); body.style.setProperty('--ly', tip[1] + 'px'); body.style.setProperty('--i', Math.min(In, 1.4)); }
    drawFx(dt, t, In, ember, am);
  }
  function drawFx(dt, t, In, ember, am) {
    const g = g2; g.setTransform(fxS, 0, 0, fxS, 0, 0); g.clearRect(0, 0, VW, VH); g.globalCompositeOperation = 'lighter'; if (!ok) drawPlainWand(g, In, ember); if (spellFx) drawSpell(g, t); if (sapa) gambarSapa(g, t, dt);
    // debu di udara: hanya terlihat kalau tersorot
    for (const d of dust) { const x = (d.x * VW + Math.sin(t * .16 + d.p) * 42 + t * 5 * d.z) % VW, y = ((d.y * VH - t * 6 * d.z) % VH + VH) % VH, e = Math.hypot(x - tip[0], y - tip[1]);
      const a = Math.min(1, In) * .55 * d.z / (1 + (e / reach) ** 2) * (.6 + .4 * Math.sin(t * 1.3 + d.p)); if (a < .02) continue; g.globalAlpha = a; const s = 5 + 6 * d.z; g.drawImage(sprite.cool, x - s / 2, y - s / 2, s, s); }
    // jejak ayunan
    for (let i = 1; i < jejak.length; i++) { const a = jejak[i - 1], b = jejak[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.min(24, Math.ceil(d / 4)); for (let j = 0; j < n; j++) { const f = j / n, u = 1 - (t - mix(a[2], b[2], f)) / .42, v = mix(a[3], b[3], f); if (u <= 0) continue; const s = (5 + 20 * v) * u + 2; g.globalAlpha = .17 * u * u * (.35 + v); g.drawImage(sprite[i % 3 ? 'cool' : 'teal'], mix(a[0], b[0], f) - s / 2, mix(a[1], b[1], f) - s / 2, s, s); } }
    // kunang-kunang
    if (!calm && (In > .03 || kunang[0].v > .02)) { const isap = burst ? clamp((t - burst) / .7, 0, 1) : 0, Lr = S.L * (phone ? 1.25 : 1);
      for (const k of kunang) { k.a += k.w * dt * (1 + isap * 6); const r = k.r * Lr * (1 - .92 * isap), cx = Math.cos(k.a) * r, cy = Math.sin(k.a) * r * k.e, c = Math.cos(k.m), s = Math.sin(k.m), tx = tip[0] + cx * c - cy * s, ty = tip[1] + cx * s + cy * c, dp = .5 + .5 * Math.sin(k.a);
        k.vx += ((tx - k.x) * 24 - k.vx * 4.4) * dt; k.vy += ((ty - k.y) * 24 - k.vy * 4.4 + (am > .1 ? 260 * am : 0)) * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.v += ((lit ? 1 : 0) - k.v) * (1 - Math.exp(-dt * (lit ? 3 : 1.6)));
        const a = k.v * (.30 + .70 * dp) * (.72 + .28 * Math.sin(t * 3.1 + k.p)) * (1 + ujung), z = k.s * (3.4 + 2.2 * dp), l = 1 + Math.min(2.4, Math.hypot(k.vx, k.vy) / 190); g.globalAlpha = Math.min(1, .85 * a); g.save(); g.translate(k.x, k.y); g.rotate(Math.atan2(k.vy, k.vx)); g.drawImage(sprite[am > .25 ? 'gold' : k.p > 6 ? 'teal' : 'cool'], -z * l / 2, -z / 2, z * l, z); g.restore(); } }
    // percikan
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.m) { parts.splice(i, 1); continue; }
      const k = Math.exp(-dt * 2.3); p.vx *= k; p.vy = p.vy * k + 210 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const f = 1 - p.t / p.m, s = p.s * (2 + 3 * f);
      g.globalAlpha = f * f * (.75 + .25 * Math.sin(p.t * 40 + i)); const st = 1 + Math.min(3.4, Math.hypot(p.vx, p.vy) / 130); g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.vy, p.vx)); g.drawImage(sprite[p.k], -s * st / 2, -s / 2, s * st, s); g.restore(); }
    // asap
    for (let i = asap.length - 1; i >= 0; i--) { const p = asap[i]; p.t += dt; if (p.t < 0) { p.x = tip[0]; p.y = tip[1]; continue; } if (p.t > p.m) { asap.splice(i, 1); continue; } const u = p.t / p.m; p.y -= (34 - 12 * u) * dt; p.x += (p.vx + 26 * Math.sin(p.t * 2.6 + p.y * .03) * u) * dt; const s = p.s + 46 * u; g.globalAlpha = .20 * Math.min(1, p.t / .12) * (1 - u) ** 1.6; g.drawImage(sprite.asap, p.x - s / 2, p.y - s / 2, s, s); }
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
     KUCING
     ===================================================================== */
  let pentas = null, ketikK = -9, sedihK = -9, elusT = -9, elusPan = null, bunyiT = -9, jam = 0;
  const kucingDiHP = () => phone;
  function bunyi(n, id, pan, k = 1) {
    const t = now();
    if (n === 'tanya' || n === 'nguap') { if (t - bunyiT < 11) return; bunyiT = t; Sfx.miaw(id, n, .8 * k); }       // celoteh kecil: jarang saja, supaya tidak mengganggu
    else if (n === 'boop') Sfx.miaw(id, 'kecil', 1); else if (n === 'bersin') Sfx.bersin(pan);
    else if (n === 'mendarat') Sfx.buk(.30 * k, 170, .07);
    else if (n === 'elus') { elusT = t; elusPan = pan; if (Math.random() < .3) Sfx.miaw(id, 'kecil', .7); }
  }
  function bukaPentas() {
    if (pentas) { pentas.jeda(false); pentas.ukur(); return; }
    pentas = PentasKucing.buka(stage, { hp: kucingDiHP, bagian: 1.1 / 2.1, tenang: calm, suara: bunyi });
  }
  function tutupPentas() { if (pentas) { pentas.tutup(); pentas = null; } }
  const ukurK = document.createElement('canvas').getContext('2d');
  const posisiHuruf = el => { ukurK.font = getComputedStyle(el).font; const r = el.getBoundingClientRect(); return [r.left + Math.min(r.width - 8, ukurK.measureText(el.type === 'password' ? '•'.repeat(el.value.length) : el.value).width), r.top + r.height / 2]; };
  function suasana() {
    if (mode !== 'kucing' || !pentas) return; const f = document.activeElement, t = now(); let m = 'diam', l = null;
    if (masuk) m = 'senang';
    else if (busy) m = 'diam';
    else if (t - sedihK < 3.4) m = 'sedih';
    else if (f === P) m = P.type === 'password' ? 'malu' : 'intip';
    else if (P.type === 'text' && P.value) m = 'intip';
    else if (f === U && t - ketikK < 2.2) m = 'ngetik';
    if (m === 'intip' || (m === 'malu')) l = posisiHuruf(P); else if (m === 'ngetik') l = posisiHuruf(U);
    else if (ptr && t - ptrT < 5) l = [ptr[0] + asal()[0], ptr[1] + asal()[1]]; else if (f === U) l = posisiHuruf(U);
    pentas.mood(m); if (l) pentas.lihat(l[0], l[1]); else pentas.lihat(null);
  }
  stage.addEventListener('pointermove', e => { if (mode === 'kucing' && pentas) stage.style.cursor = pentas.elus(e.clientX, e.clientY, false) ? 'grab' : ''; });
  stage.addEventListener('pointerdown', e => { if (mode === 'kucing' && pentas) { Sfx.unlock(); if (pentas.elus(e.clientX, e.clientY, true)) { stage.style.cursor = 'grabbing'; if (e.pointerType === 'mouse') e.preventDefault(); } } });
  stage.addEventListener('pointerup', () => { stage.style.cursor = ''; });

  /* =====================================================================
     FORM
     ===================================================================== */
  const snd = $('#snd'), paintSnd = () => { snd.setAttribute('aria-pressed', Sfx.on); const t = tertahan(); snd.classList.toggle('tunggu', t); snd.title = t ? 'Klik di mana saja untuk memulai suara' : Sfx.on ? 'Matikan suara' : 'Nyalakan suara'; };
  /* v5.15.2 · browser menahan suara sampai pengguna mengklik atau mengetik di halaman. Selama tertahan ikon speaker berdenyut,
     dan klik pertama di speaker MEMULAI suara (dulu: malah mematikan, harus diklik dua kali). */
  function tertahan() { return Sfx.on && !(mode === 'piknik' ? SuaraPiknik.siap : Sfx.siap); }
  let tadiDiam = null, sudahMulai = false; const jamSuara = setInterval(() => { if (snd.classList.contains('tunggu') !== tertahan()) paintSnd(); }, 300);
  const mulaiSuara = () => { if (!hidup || jeda || document.hidden || !Sfx.on) return; if (mode === 'piknik') SuaraPiknik.unlock(); else Sfx.unlock(); };
  snd.onclick = () => { const d = tadiDiam; tadiDiam = null; if (Sfx.on && d && !sudahMulai) { sudahMulai = true; mulaiSuara(); if (mode === 'tongkat') Sfx.unlock().then(() => { if (hidup) Sfx.swish(1, 0); }); purrSync(); return; }
    Sfx.set(!Sfx.on); SuaraPiknik.set(Sfx.on); if (pik) pik.suara(); paintSnd(); if (!Sfx.on) Sfx.humOff(); else if (lit) Sfx.humOn(); purrSync(); }; paintSnd();
  form.addEventListener('focusin', e => { if (e.target.matches('input')) aim = e.target; purrSync(); suasana(); });
  form.addEventListener('focusout', () => { aim = null; setTimeout(() => { if (hidup) { purrSync(); suasana(); caps(false); } }, 60); });
  // Caps Lock: penyebab umum "password salah"
  const elCaps = $('#lcaps'), caps = v => { elCaps.hidden = !v; };
  ['keydown', 'keyup'].forEach(n => P.addEventListener(n, e => { if (e.getModifierState) caps(e.getModifierState('CapsLock')); }));

  /* ---------- mode tongkat / kucing ---------- */
  // dengkur: terus ada sebelum login, lebih keras saat dielus, diam saat kotak password dipakai dan setelah berhasil
  function purrSync() { const main = mode === 'kucing' && Sfx.on && !masuk && !busy && !jeda && document.activeElement !== P, e = now() - elusT < 1.6 || (pentas && pentas.dielus); Sfx.purr(main ? (e ? 1 : .4) : 0, main && e ? elusPan : null); }
  const onGerak = e => { if (e && e.target && e.target.closest && e.target.closest('#snd')) tadiDiam = tertahan() || (mode === 'piknik' && !SuaraPiknik.latarKini.length); if (lewati && sapa && now() - sapa.t0 > .3) lewati(); if (mode === 'kucing') { Sfx.unlock(); purrSync(); if (pentas) pentas.aktif(); } };
  const onKetuk = () => { if (tertahan()) mulaiSuara(); };   // browser baru mengizinkan suara setelah gerakan user (HP: setelah jari diangkat)
  function pasTongkat() { const p = lit ? pose.on : pose.off; S.L = p.L; S.a = p.a; S.x = p.tx - Math.cos(p.a) * p.L * .75; S.y = p.ty - Math.sin(p.a) * p.L * .75; S.vx = S.vy = S.va = S.vr = 0; jejak = []; pTip = null; }
  const detak = v => { clearInterval(jam); jam = v && !jeda ? setInterval(() => { suasana(); purrSync(); }, 260) : 0; };
  function setMode(m) {
    mode = m;
    Sfx.humOff(); kali++; sapa = lewati = null; body.classList.remove('sapa'); burst = 0; anim = null; I = 0; lit = pernah = false; ubahT = -9; denyut = []; drag = flick = aim = spellFx = null; sput = -9; parts.length = asap.length = 0; masuk = busy = false; sedihK = -9;
    const cat = m === 'kucing', pikn = m === 'piknik';
    body.classList.remove('lit', 'show', 'wipe'); body.classList.toggle('mode-cat', cat); body.classList.toggle('mode-piknik', pikn); tema.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m)); $('#lsalam').textContent = pikn ? salam() : 'Selamat datang';
    wandBtn.setAttribute('aria-pressed', 'false'); wandBtn.setAttribute('aria-label', 'Tongkat sihir. Nyalakan untuk membuka form masuk.');
    setErr(''); caps(false); form.inert = m === 'tongkat'; layout(); kePuncak(false); pasTongkat(); last = now();
    if (pik && !pikn) { pik.jeda(true); SuaraPiknik.henti(); }
    if (pikn) { if (pentas) pentas.jeda(true); detak(false); bukaPiknik(); if (!phone && !opt.tanpaFokus) U.focus({ preventScroll: true }); }
    else if (cat) { Sfx.siapkan(); bukaPentas(); detak(true); if (!phone && !opt.tanpaFokus) U.focus({ preventScroll: true }); suasana(); }
    else { if (pentas) pentas.jeda(true); detak(false); jalan(); }
    purrSync(); if (!opt.wadah) mulaiSuara(); paintSnd();       // langsung bunyi bila browser sudah mengizinkan (mis. sesudah Keluar)
  }
  /* v5.15.1 · tiga ikon tema (dulu menu). Hanya pilihan pengguna yang disimpan ('skm-login-mode' + tanda 'skm-login-pilih') */
  const tema = $('#ltema');
  tema.onclick = e => {
    const b = e.target.closest('[data-mode]'), m = b && b.dataset.mode; if (!m || busy || m === mode) return;
    try { localStorage.setItem(opt.kunci || 'skm-login-mode', m); localStorage.setItem('skm-login-pilih', '1'); } catch (_) { /* tidak diingat */ }
    if (m !== 'piknik') Sfx.unlock(); const ganti = () => { setMode(m); onKetuk(); }; if (document.startViewTransition && !calm) document.startViewTransition(ganti); else ganti();
  };

  /* ---------- v5.15.0 · piknik (gambar, cuaca & simpanan: piknik-login.js; mesin: piknik.js) ---------- */
  let pik = null; const wadahP = $('#lpiknik');
  const kacaP = () => { if (!hidup || form.hidden || !form.offsetWidth) return null; const f = kotak(form); return { x: f.left, y: f.top, w: f.width, h: f.height, r: phone ? 26 : 30 }; };
  function ukurPiknik() { wadahP.style.height = VH + 'px'; wadahP.style.touchAction = matchMedia('(pointer:coarse)').matches && document.documentElement.scrollHeight > VH + 2 ? 'pan-y' : 'none'; if (pik) pik.ukur(); }
  const roK = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (pik && mode === 'piknik') pik.kaca(); }) : null; if (roK) roK.observe(form);
  const onGulir = () => { if (pik && mode === 'piknik') pik.kaca(); }; (wd ? box : window).addEventListener('scroll', onGulir, { passive: true });
  function bukaPiknik() {
    ukurPiknik(); SuaraPiknik.set(Sfx.on); SuaraPiknik.mulai();
    if (pik) { pik.jeda(!!jeda); return; }
    pik = LoginPiknik.buka(wadahP, { box, panel: kacaP, tenang: calm, on: () => Sfx.on && mode === 'piknik', kapan: opt.kapan });
  }
  function pergiPiknik(lanjut) {       // berhasil: angin sepoi ±2,5 detik, cahaya melebar, SKM terbuka
    pik.hembus(1, 4.4); SuaraPiknik.bunyi('angin'); SuaraPiknik.bunyi('pohon', .6, .3); const k = kali;
    setTimeout(() => {
      if (!hidup || k !== kali) return; flash.style.background = '#fffdf4'; flash.style.opacity = ''; flash.className = 'on'; flash.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1000, easing: 'ease-in-out', fill: 'backwards' });
      setTimeout(() => { if (!hidup || k !== kali) return; lanjut(false); setTimeout(() => { flash.className = 'on out'; }, 160); setTimeout(() => { flash.className = ''; flash.style.background = ''; }, 900); }, 1010);
    }, 2500);
  }
  $('#leye').onclick = e => { const b = e.currentTarget, s = P.type === 'password'; P.type = s ? 'text' : 'password'; b.setAttribute('aria-pressed', s); b.setAttribute('aria-label', s ? 'Sembunyikan password' : 'Tampilkan password'); P.focus(); suasana(); };
  [U, P].forEach(i => i.addEventListener('input', () => { if (!note.hidden) setErr(''); }));
  U.addEventListener('input', () => { ketikK = now(); if (pentas) pentas.ketik(); suasana(); if (lit) denyutkan(.42, .8); });
  P.addEventListener('input', () => { suasana(); if (lit) denyutkan(.42, .8); });
  function fail(text, el, kind) { setErr(text, el, kind); if (mode === 'kucing') { sedihK = now(); suasana(); Sfx.purr(0); Sfx.sedih(); el.focus(); return; } if (mode === 'piknik') { pik.hembus(.3, 2.2); el.focus({ preventScroll: true }); return; } sput = now(); Sfx.fail(); sparks(calm ? 0 : 16, .5, 'gold'); if (!calm) S.va += 1.6; el.focus(); }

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
    e.preventDefault(); if (busy || (!lit && mode === 'tongkat')) return; if (mode === 'piknik') SuaraPiknik.unlock(); else Sfx.unlock();
    const u = U.value.trim(), p = P.value; if (!u || !p) return fail('Isi username dan password.', u ? P : U);
    busy = true; sedihK = -9; Air.mulai(); if (mode === 'kucing') { suasana(); purrSync(); if (pentas) pentas.bola('mulai'); } let r;
    try { r = await opt.login(u, p, Air.teks); } catch (_) { r = { ok: false, pesan: 'Server tidak menjawab. Coba lagi.' }; }
    if (!hidup) return; Air.selesai(r && r.ok ? 'Berhasil' : 'Masuk'); if (pentas) pentas.bola(r && r.ok ? 'lempar' : 'jatuh');
    if (!r || !r.ok) { busy = false; return fail((r && r.pesan) || 'Belum bisa masuk. Coba lagi.', P, r && r.kind); }
    if (opt.siap) opt.siap(r);       // data mulai diambil selama kucing loncat / cahaya menulis sapaan
    masuk = true; if (document.activeElement) document.activeElement.blur(); sput = -9; setErr('');
    const lanjut = soft => { form.reset(); P.type = 'password'; $('#leye').setAttribute('aria-pressed', 'false'); opt.selesai(r, soft); };
    if (mode === 'kucing') { Sfx.purr(0); Sfx.meow(); suasana(); setTimeout(() => lanjut(true), calm || !pentas ? 300 : 1500); return; }
    if (mode === 'piknik') { if (calm) setTimeout(() => lanjut(true), 300); else pergiPiknik(lanjut); return; }
    const k = kali, putih = () => {
     if (!hidup || burst || k !== kali) return; lewati = null; lamaB = sapa && !calm ? .92 : BURST; run('win'); anim.k.forEach(x => { x[0] *= lamaB / BURST; }); Sfx.humOff(); Sfx.lumos(1.35); sparks(calm ? 0 : 40, .9); burst = now(); flash.style.opacity = ''; flash.className = 'on';
     setTimeout(() => {
      if (!hidup || k !== kali) return; flash.style.background = '#fff'; lanjut(false);
      setTimeout(() => { flash.style.opacity = ''; flash.className = 'on out'; }, 160); setTimeout(() => { flash.className = ''; }, 900);
     }, lamaB * 1000 + 60);
    };
    // sapaan memakai nama yang dikembalikan server; klik atau tombol apa saja melewatinya
    if (opt.sapaan === false) { putih(); return; } sapa = buatSapa(r.user && r.user.nama); body.classList.add('sapa'); denyutkan(.24, 1.2); if (!calm) sparks(14, .4); lewati = putih; setTimeout(putih, sapa.total * 1000);
  });
  /* ---------- mulai ---------- */
  function jalan() { if (!raf && hidup && !jeda && mode === 'tongkat') { last = now(); raf = requestAnimationFrame(frame); } }
  [U, P].forEach(i => i.addEventListener('input', () => { awal = null; sedihK = -9; }));
  // v5.15.0: bawaan = Piknik. Sebelum v5.15.0 'tongkat' tersimpan sendiri tanpa dipilih, jadi hanya dihormati bila ada tanda 'skm-login-pilih'; 'kucing' pasti pilihan pengguna.
  { let m = null, dipilih = false; try { m = localStorage.getItem(opt.kunci || 'skm-login-mode'); dipilih = localStorage.getItem('skm-login-pilih') === '1'; } catch (e) { /* tanpa simpanan */ }
    if (m !== 'kucing' && !(m === 'tongkat' && dipilih)) m = 'piknik'; if (opt.mode) m = opt.mode; if (m === 'piknik' && !LoginPiknik.ada) m = 'tongkat'; layout(); setMode(m); }
  awal = opt.pesan || null; if (awal) { tampilAwal(); if (awal.u) U.value = awal.u; }
  let rz;
  const onResize = () => { clearTimeout(rz); rz = setTimeout(() => { if (!hidup) return;
    if (phone && ukuran()[0] === VW && form.contains(document.activeElement)) return;   // keyboard HP terbuka
    const w = VW, h = VH; layout(); if (pentas) pentas.ukur(); if (mode === 'piknik') ukurPiknik(); if (Math.abs(w - VW) + Math.abs(h - VH) > 90) pasTongkat(); }, 120); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (hidup) { layout(); if (pik) pik.kaca(); } });
  return {
    ptr: onPtr, gerak: onGerak, ketuk: onKetuk, resize: onResize,
    /** tab disembunyikan / ditampilkan lagi */
    tidur(h) { if (mode === 'piknik' && pik && !masuk) { pik.jeda(h); SuaraPiknik.redam(h ? 0 : 1); } if (!h) onKetuk(); }, get piknik() { return pik; },
    /** hanya mockup: jeda saat tab lain dibuka, tombol keadaan, angka kecepatan */
    jeda(v) { jeda = v; detak(!v && mode === 'kucing'); if (v) { if (raf) cancelAnimationFrame(raf); raf = 0; if (pentas) pentas.jeda(true); Sfx.humOff(); Sfx.purr(0); } else { if (mode === 'kucing') { if (pentas) { pentas.jeda(false); pentas.ukur(); } } else { layout(); jalan(); } purrSync(); } },
    cast, get lit() { return lit; }, get mode() { return mode; }, get sibuk() { return busy; }, setMode, el: { U, P, form, mata: $('#leye') }, suasana, get pentas() { return pentas; },
    info: () => mode === 'kucing' ? (pentas ? { fps: pentas.info().ms ? 1000 / pentas.info().ms : 0 } : null) : { fps: msLayar ? 1000 / msLayar : 0, tajam: Math.round(q * 100), ok },
    ulang() { masuk = busy = false; burst = 0; sedihK = -9; Air.stop(); Air.teks('Masuk'); $('#lbtn').disabled = false; flash.className = ''; if (pentas) pentas.bola('bersih'); setMode(mode); },
    stop() {       // halaman login ditutup (berhasil masuk / pindah halaman): semua gerak & suara berhenti
      hidup = false; if (raf) cancelAnimationFrame(raf); raf = 0; Air.stop(); Sfx.purr(0); Sfx.humOff(); clearTimeout(rz); clearInterval(jam); clearInterval(jamSuara); tutupPentas(); if (roK) roK.disconnect(); (wd ? box : window).removeEventListener('scroll', onGulir); if (pik) { pik.tutup(); pik = null; SuaraPiknik.henti(); } if (wg) { wg.buang(); wg = null; }
    }
  };
}

let cur = null;
// pendengar global dipasang sekali; hanya bekerja saat halaman login hidup
addEventListener('pointermove', e => { if (cur) cur.ptr(e); }, { passive: true });
['pointerdown', 'keydown'].forEach(n => addEventListener(n, e => { if (cur) cur.gerak(e); }, true));
addEventListener('resize', () => { if (cur) cur.resize(); });
['pointerdown', 'pointerup', 'click', 'keydown'].forEach(n => addEventListener(n, () => { if (cur) cur.ketuk(); }, true));   // suara piknik: browser HP baru mengizinkan setelah jari diangkat
document.addEventListener('visibilitychange', () => { Sfx.tidur(document.hidden); if (cur) cur.tidur(document.hidden); });
return {
  html, Sfx,
  buka(box, opt) { if (cur) cur.stop(); if (!opt.wadah) document.documentElement.classList.add('lm-on'); return cur = mulai(box, opt); },
  tutup() { if (!cur) return; cur.stop(); cur = null; document.documentElement.classList.remove('lm-on'); },
  get hidup() { return !!cur; }, get kendali() { return cur; }
};
})();
