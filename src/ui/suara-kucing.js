/* ================= Suara kucing: rekaman asli saja, tidak ada nada buatan komputer =================
   k1 anak kucing, k2 kucing dewasa (paket game-sound-effects, OpenGameArt, CC0 menurut paketnya); m3, m7, h1, p4 dari Freesound (CC0).
   Yang membuatnya hidup: tiap kucing punya rekaman sendiri, nadanya sedikit beda setiap kali, bersahutan bergantian (bukan serentak),
   dan dengkur disusun ulang per denyut mengikuti tarikan & hembusan napas, jadi tidak terdengar berulang. */
const SuaraKucing = (() => {
  const SIAPA = { tosca: ['k1', 1.0, .35], kuning: ['m3', .93, .55], biru: ['m7', .95, -.12], oren: ['k2', .90, -.5] };          // rekaman, tinggi nada, posisi kiri-kanan
  const NAMA = ['k1', 'k2', 'm3', 'm7', 'h1', 'p4'];
  // tiap denyut dengkur di rekaman p4: [mulai, panjang] dalam milidetik (diukur saat rekaman disiapkan)
  const DENYUT = [[109,37],[146,36],[183,37],[220,38],[257,36],[294,36],[330,37],[367,37],[404,37],[441,37],[478,36],[514,37],[551,37],[589,38],[626,37],[664,37],[700,38],[738,39],[777,38],[815,38],[853,38],[891,37],[929,36],[1002,37],[1039,36],[1216,39],[1255,37],[1293,36],[1329,34],[1363,35],[1398,37],[1435,36],[1470,36],[1506,35],[1541,38],[1653,39],[1692,38],[1730,32],[1879,38],[1917,37],[1954,37],[1992,38],[2030,38],[2068,38],[2105,37],[2142,36],[2178,37],[2361,37],[2398,38],[2436,37],[2473,37],[2510,37],[2546,37],[2583,37],[2620,36],[2656,36],[2692,37],[2729,37],[2766,37],[2803,37],[2840,37],[2876,37],[2914,38],[2951,34],[2986,35],[3065,40],[3104,35],[3139,34],[3174,34],[3208,34],[3242,36],[3369,36],[3405,32],[3438,35],[3472,38],[3511,38],[3549,35],[3584,34],[3618,36],[3653,37],[3690,33],[3724,35],[3833,36],[3869,36]];
  const A = (a, b) => a + Math.random() * (b - a);
  /** ctx = AudioContext; keluar = simpul tujuan; ambil(nama) → ArrayBuffer rekaman */
  function buat(ctx, keluar, ambil) {
    const rek = {}, T = () => ctx.currentTime;
    // gema ruangan kecil supaya tidak terasa ditempel
    const gema = ctx.createConvolver(), kirim = ctx.createGain(); { const n = ctx.sampleRate * .34 | 0, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += (.55 - .4 * t) * (A(-1, 1) - lp); d[i] = lp * Math.pow(1 - t, 3.2) * (i < 160 ? i / 160 : 1); } } gema.buffer = ir; kirim.gain.value = .16; kirim.connect(gema).connect(keluar); }
    const urai = ab => new Promise((ok, no) => { if (!ab) return no(new Error('kosong')); const p = ctx.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(() => {}); });
    const siap = Promise.all(NAMA.map(n => Promise.resolve(ambil(n)).then(urai).then(b => { const d = b.getChannelData(0); let mx = 0; for (const v of d) mx = Math.max(mx, Math.abs(v)); let a = 0, z = d.length; if (n !== 'p4') { while (a < z && Math.abs(d[a]) < mx * .025) a++; while (z > a && Math.abs(d[z - 1]) < mx * .025) z--; } let e = 0; for (let i = a; i < z; i++) e += d[i] * d[i]; rek[n] = { b, k: 1 / Math.sqrt(e / (z - a || 1)), a: a / b.sampleRate, z: z / b.sampleRate }; }).catch(() => {}))).then(() => { if (rek.p4) dengkurSiap(); });
    const letak = (dari, pan, basah = 1) => { let u = dari; if (ctx.createStereoPanner) { u = ctx.createStereoPanner(); u.pan.value = pan; dari.connect(u); } u.connect(keluar); if (basah) u.connect(kirim); };
    /** putar potongan rekaman: laju = [[waktu 0..1, pengali nada]…], gelombang keras a (masuk) & z (keluar) */
    function putar(n, o) {
      const r = rek[n]; if (!r) return 0; const s = ctx.createBufferSource(), g = ctx.createGain(), t0 = Math.max(T(), o.t0 || 0) + .005, dari = r.a + (o.dari || 0), pj = Math.min((o.sampai || 99) - (o.dari || 0), r.z - dari), L = o.laju, rt = L.reduce((a, l, i) => i ? a + (l[1] + L[i - 1][1]) / 2 * (l[0] - L[i - 1][0]) : 0, 0) || L[0][1], d = pj / rt;
      s.buffer = r.b; s.playbackRate.setValueAtTime(L[0][1], t0); L.slice(1).forEach(l => s.playbackRate.linearRampToValueAtTime(l[1], t0 + l[0] * d));
      const k = o.keras * r.k, a = o.a || .008, z = Math.min(o.z || .05, d * .6); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(k, t0 + a); g.gain.setValueAtTime(k, t0 + d - z); g.gain.linearRampToValueAtTime(.0001, t0 + d);
      let u = s; if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .4; f.frequency.setValueAtTime(o.lp[0], t0); f.frequency.exponentialRampToValueAtTime(o.lp[1], t0 + d); u.connect(f); u = f; } if (o.hp) { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = o.hp; u.connect(f); u = f; }
      if (o.getar) { const v = ctx.createGain(), l = ctx.createOscillator(), m = ctx.createGain(); v.gain.value = 1 - o.getar[1] / 2; l.frequency.setValueAtTime(o.getar[0], t0); l.frequency.linearRampToValueAtTime(o.getar[0] * 1.12, t0 + d); m.gain.setValueAtTime(o.getar[1] / 2, t0); m.gain.linearRampToValueAtTime(o.getar[1] * .12, t0 + d); l.connect(m).connect(v.gain); l.start(t0); l.stop(t0 + d + .05); u.connect(v); u = v; }
      u.connect(g); letak(g, o.pan || 0); s.start(t0, dari); s.stop(t0 + d + .02); return d;
    }
    const GAYA = {                                                             // lengkung nada tiap "kalimat" kucing
      biasa: r => ({ laju: [[0, r * .97], [.35, r * 1.03], [1, r * .95]], keras: .13 }),
      senang: r => ({ laju: [[0, r * 1.0], [.4, r * 1.09], [1, r * 1.04]], keras: .14 }),
      sedih: r => ({ laju: [[0, r * .95], [.3, r * .93], [1, r * .74]], keras: .085, lp: [5200, 1500], z: .16 }),
      tanya: r => ({ dari: .03, sampai: .33, laju: [[0, r * .80], [.45, r * .92], [1, r * 1.26]], keras: .055, getar: [27, .85], a: .02, z: .07, lp: [3800, 5200] }),          // "mrrp?"
      kecil: r => ({ dari: .10, sampai: .27, laju: [[0, r * 1.18], [1, r * 1.42]], keras: .07, a: .012, z: .06 }),                                                   // "mip!"
      nguap: r => ({ dari: .04, laju: [[0, r * .50], [.4, r * .56], [1, r * .42]], keras: .035, a: .22, z: .5, lp: [900, 420] })
    };
    function miaw(id, gaya = 'biasa', o = {}) { const [n, r0, pan] = SIAPA[id] || SIAPA.kuning, r = r0 * A(.965, 1.035), g = GAYA[gaya](r); return putar(n, { pan, ...g, ...o, keras: g.keras * (o.kuat || 1) }); }
    const acak = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
    /** berhasil masuk: berempat bersahutan. Yang berikut menyahut saat yang tadi hampir selesai */
    function sahut() { let t = T(); acak(Object.keys(SIAPA)).forEach((id, i) => { const d = miaw(id, i % 2 ? 'senang' : 'biasa', { t0: t }); t += d * A(.62, .80); }); }
    /** salah password: satu "miuu…" memelas, disusul satu lagi yang lebih pelan */
    function sedih() { const d = miaw('tosca', 'sedih'); miaw(Math.random() < .5 ? 'biru' : 'kuning', 'sedih', { t0: T() + d * .85, kuat: .6 }); }
    function buk(kuat = 1, f = 150, d = .09) { const t = T() + .004, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .5, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.11 * kuat, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); letak(g, 0, 0); o.start(t); o.stop(t + d + .02);
      const s = ctx.createBufferSource(), f2 = ctx.createBiquadFilter(), g2 = ctx.createGain(); if (!buk.n) { const n = ctx.sampleRate * .2 | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), q = b.getChannelData(0); for (let i = 0; i < n; i++) q[i] = A(-1, 1); buk.n = b; } s.buffer = buk.n; f2.type = 'lowpass'; f2.frequency.value = f * 3; g2.gain.setValueAtTime(.05 * kuat, t); g2.gain.exponentialRampToValueAtTime(.0001, t + d * .8); s.connect(f2).connect(g2); letak(g2, 0, 0); s.start(t); s.stop(t + d); }
    const bersin = pan => putar('h1', { dari: .06, sampai: .20, laju: [[0, 1.5], [1, 1.15]], keras: .05, hp: 1400, a: .004, z: .09, pan });
    /* ---------- dengkur: denyut asli disusun ulang mengikuti napas ---------- */
    let pita = null, dk = null, mau = 0, mauPan = 0;
    function dengkurSiap() {
      const src = rek.p4.b, sr = src.sampleRate, x = src.getChannelData(0), lama = 19, buatPita = biji => { const o = ctx.createBuffer(1, lama * sr | 0, sr), q = o.getChannelData(0), ov = .005 * sr | 0; let t = 0, f = 0, sisa = 0, pj = 1, hembus = true, ingat = []; const n = q.length;
        while (t < n - sr * .1) { if (sisa <= 0) { hembus = !hembus; pj = (hembus ? A(1.35, 1.75) : A(.95, 1.25)) * sr; sisa = pj; t += A(.03, .07) * sr | 0; } const u = 1 - sisa / pj, ksr = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(.04, u * .94 + .04))), .55) * (hembus ? 1 : .74) * A(.86, 1.12); let i; do i = Math.random() * DENYUT.length | 0; while (ingat.includes(i)); ingat.push(i); if (ingat.length > 14) ingat.shift();
          const [m, d] = DENYUT[i], a = m / 1000 * sr | 0, L = d / 1000 * sr | 0, laju = hembus ? 1 : 1.05, N = L / laju | 0; for (let j = -ov; j < N + ov; j++) { const p = a + j * laju, k = p | 0, w = p - k, y = t + j; if (y < 0 || y >= n || k < 0 || k + 1 >= x.length) continue; const e = j < ov ? (j + ov) / (2 * ov) : j > N - ov ? (N + ov - j) / (2 * ov) : 1; q[y] += (x[k] * (1 - w) + x[k + 1] * w) * ksr * Math.sin(Math.min(1, Math.max(0, e)) * Math.PI / 2); } t += N; sisa -= N; }
        const z = .25 * sr | 0; for (let i = 0; i < z; i++) { q[i] *= i / z; q[n - 1 - i] *= i / z; } return o; };
      pita = [buatPita(1), buatPita(2)]; if (mau) dengkur(mau, mauPan);
    }
    /** kuat 0 = diam, .4 = santai, 1 = sedang dielus */
    function dengkur(kuat, pan) {
      mau = kuat; if (pan != null) mauPan = pan; if (!pita) return; const t = T();
      if (!dk && kuat > 0) { const g = ctx.createGain(); g.gain.value = 0; g.connect(keluar); const s = pita.map((b, i) => { const q = ctx.createBufferSource(), v = ctx.createGain(); q.buffer = b; q.loop = true; q.playbackRate.value = i ? 1.07 : .95; v.gain.value = (i ? .55 : 1) * .10 * rek.p4.k; q.connect(v); let u = v; if (ctx.createStereoPanner) { u = ctx.createStereoPanner(); u.pan.value = i ? .4 : -.4; v.connect(u); } u.connect(g); q.start(t, A(0, 6)); return { q, u }; }); dk = { g, s }; }
      if (!dk) return; dk.g.gain.cancelScheduledValues(t); dk.g.gain.setTargetAtTime(kuat, t, kuat ? .35 : .12); if (dk.s[0].u.pan) dk.s[0].u.pan.setTargetAtTime(mauPan || -.35, t, .3);
      if (!kuat) { const d = dk; dk = null; d.s.forEach(x => { try { x.q.stop(t + .9); } catch (e) {} }); }
    }
    return { siap, miaw, sahut, sedih, buk, bersin, dengkur, SIAPA, get rek() { return rek; }, get pita() { return pita; } };
  }
  return { buat, NAMA };
})();
