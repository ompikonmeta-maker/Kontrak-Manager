/* ================= Pentas: menyambungkan kucing 3D ke halaman login =================
   buka(wadah, opt) → pengendali, atau null bila perangkat tidak punya WebGL2 (login memakai kucing lama).
   opt: { tenang, hp(), suara(nama, kucing, kuat), lemah (izinkan kartu grafis tiruan, untuk tes), menyerah() bila terlalu berat } */
const PentasKucing = (() => {
  const { min, max, sin, PI, pow, round } = Math;
  function buka(wadah, opt) {
    const cv = document.createElement('canvas'), ov = document.createElement('canvas'); for (const c of [cv, ov]) { c.setAttribute('aria-hidden', 'true'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; } ov.style.pointerEvents = 'none';
    const hp = opt.hp(), tenang = !!opt.tenang, P = PanggungKucing.buka(cv, { padat: hp ? .34 : .62, tenang, ketat: !opt.lemah }); if (!P) return null;
    wadah.append(cv, ov); const g = ov.getContext('2d'), KU = KucingHidup.hidupkan(P, { suara: (n, c, k) => { if (n === 'gedebuk') guncang = .22; if (opt.suara) opt.suara(n, c, k); } });
    let raf = 0, lalu = 0, mati = false, jeda = false, W = 1, H = 1, kotak = null, guncang = 0, fokus = null, bersih = true;
    /* ---------- kualitas menyesuaikan perangkat: bulu lebih sedikit & gambar lebih kecil kalau berat ---------- */
    const TK = [[1, 2], [.72, 1.6], [.5, 1.3], [.34, 1], [.22, .8]]; let t0Nilai = 2.2, tk = 0, jml = 0, tot = 0, ms = 0, buruk = 0, sudahNaik = false;
    const dprMau = () => { const d = devicePixelRatio || 1; return min(TK[tk][1], tk === 0 ? max(d, 1.5) : d); };
    function pakaiTingkat() { P.kualitas = TK[tk][0]; ukur(); }
    function nilai(dt) {
      if (dt > .25 || document.hidden || t0Nilai > 0 && (t0Nilai -= dt) > 0) return; jml++; tot += dt; if (jml < 40) return; ms = tot / jml * 1000; jml = tot = 0;
      if (ms > 25 && tk < TK.length - 1) { tk++; pakaiTingkat(); } else if (ms > 60 && tk === TK.length - 1 && ++buruk > 2 && opt.menyerah) { opt.menyerah(); } else if (ms < 11 && tk > 0 && !sudahNaik) { sudahNaik = true; tk--; pakaiTingkat(); }
    }
    /* ---------- kamera: empat kucing selalu utuh, karpet di bawah ---------- */
    function ukur() {
      const r = wadah.getBoundingClientRect(); W = max(2, r.width); H = max(2, r.height); kotak = r; const a = W / H, kecil = opt.hp(), lb = kecil ? 5.7 : 5.9, tg = kecil ? max(3.3, 3.08 / max(.4, 1 - 58 / H)) : 3.3, T = max(lb / a, tg); P.cam.lebar = lb; P.cam.tinggi = tg; P.cam.tuju = [.05, T / 2 - (kecil ? .30 : min(.95, T * .16)), 0]; const d = dprMau(); P.ukur(W, H, d); ov.width = W * min(2, max(1, devicePixelRatio || 1)) | 0; ov.height = H * min(2, max(1, devicePixelRatio || 1)) | 0;
    }
    /* ---------- emote: hati, Zzz, ?, ! ---------- */
    function emote() {
      if (!KU.emote.length) { if (!bersih) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ov.width, ov.height); bersih = true; } return; }
      bersih = false; const s = ov.width / W; g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, W, H);
      for (const e of KU.emote) {
        const c = e.c, K = c.K, u = e.t / e.m, z = P.cam.skala, naik = e.jenis === 'z' ? .85 : e.jenis === 'hati' ? .70 : .18, p = P.layar(P.titik(c, [(e.jenis === 'z' ? .52 : e.x * 2.2) * K.kpl[2], K.kpl[0] + K.kpl[3] * (e.jenis === 'z' ? .9 : 1.05) + e.dy * 0, K.kpl[1]], 1));
        const masuk = min(1, e.t / .22), pop = masuk < 1 ? 1.25 * sin(masuk * PI * .62) : 1 + .19 * pow(2, -9 * (e.t - .22)) * sin((e.t - .22) * 26), pudar = u > .62 ? 1 - (u - .62) / .38 : 1; let x = p[0], y = p[1] - (naik * u + .16) * z, r = .13 * z * pop;
        g.save(); g.globalAlpha = max(0, pudar);
        if (e.jenis === 'hati') { x += sin(e.t * 4 + e.x * 30) * .05 * z; g.translate(x, y); g.rotate(sin(e.t * 3 + e.x * 20) * .16); g.scale(r, r); const q = g.createLinearGradient(0, -1, 0, 1); q.addColorStop(0, '#ff9db4'); q.addColorStop(1, '#ee4467'); g.fillStyle = q; g.beginPath(); g.moveTo(0, .92); g.bezierCurveTo(-1.5, -.1, -.92, -1.15, 0, -.42); g.bezierCurveTo(.92, -1.15, 1.5, -.1, 0, .92); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-.46, -.42, .20, .12, -.7, 0, 7); g.fill(); }
        else if (e.jenis === 'z') { x += (.30 * u + .04 * sin(e.t * 2.4)) * z; g.translate(x, y); g.rotate(-.16 + .1 * sin(e.t * 2)); g.globalAlpha *= .92; g.fillStyle = '#cfe2ff'; g.font = `600 ${round((.15 + .20 * u) * z)}px Poppins,"Segoe UI",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('z', 0, 0); }
        else { g.translate(x, y); g.rotate(.10 * sin(e.t * 9) * (1 - u)); g.font = `700 ${round(.34 * z * pop)}px Poppins,"Segoe UI",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = .06 * z; g.strokeStyle = '#0f1925'; g.strokeText(e.jenis, 0, 0); g.fillStyle = e.jenis === '?' ? '#ffd166' : '#ff9db4'; g.fillText(e.jenis, 0, 0); }
        g.restore();
      }
    }
    /* ---------- putaran layar ---------- */
    function bingkai(t) {
      raf = 0; if (mati || jeda) return; raf = requestAnimationFrame(bingkai); if (!lalu) lalu = t; let dt = (t - lalu) / 1000; lalu = t; nilai(dt); dt = min(dt, .05); const n = max(1, Math.ceil(dt / .017)); for (let i = 0; i < n; i++) KU.langkah(dt / n);
      if (guncang > 0) { guncang -= dt; const k = max(0, guncang) * 22; cv.style.transform = guncang > 0 ? `translateY(${(sin(guncang * 70) * k).toFixed(1)}px)` : ''; }
      if (P.cek()) { while (antreMasuk.length) KU.masuk(antreMasuk.shift(), .05); P.gambar(); emote(); }
    }
    const jalan = () => { if (!raf && !mati && !jeda) { lalu = 0; raf = requestAnimationFrame(bingkai); } };
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!mati && opt.menyerah) opt.menyerah(); });
    const keDunia = (x, y, z) => P.bidang(x - kotak.left, y - kotak.top, z);
    pakaiTingkat(); jalan(); const antreMasuk = []; P.tanam(c => { antreMasuk.push(c); });                                       // kucing melompat masuk begitu bulunya siap
    return {
      P, KU, ukur, el: cv,
      /** titik layar yang dilihat kucing (kursor, huruf yang sedang diketik); null = lihat ke depan */
      lihat(x, y) { if (x == null) { KU.tuju = null; return; } kotak = wadah.getBoundingClientRect(); KU.tuju = keDunia(x, y, 3.4); },
      mood(m) { if (KU.mood === m) return; KU.mood = m; if (m === 'senang') { KU.loncatSemua(1); [0, 1, 2, 3].forEach(i => setTimeout(() => !mati && KU.emo(P.kcg[i], 'hati'), 180 + i * 130)); } },
      ketik() { KU.ketikT = P.st.t; KU.aktif(); }, aktif: KU.aktif,
      bola(apa) { if (apa === 'mulai') { KU.bersihBola(); KU.mulaiBola(); } else KU.akhirBola(apa === 'lempar'); },
      elus(x, y, tekan) { kotak = wadah.getBoundingClientRect(); const c = KU.elus(x - kotak.left, y - kotak.top, tekan); if (c) KU.aktif(); return c; },
      jeda(v) { jeda = v; if (v) { cancelAnimationFrame(raf); raf = 0; } else jalan(); },
      info: () => ({ ms, tingkat: tk, helai: P.kcg.reduce((a, c) => a + (c.siap ? round(c.n * P.kualitas) : 0), 0), siap: P.kcg.every(c => c.siap) }),
      tutup() { mati = true; cancelAnimationFrame(raf); P.buang(); cv.remove(); ov.remove(); }
    };
  }
  return { buka };
})();
