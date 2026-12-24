#!/usr/bin/env python3
"""Mockup rev 1 · 3 ide animasi loading saat tombol Masuk ditekan (v5.12.1 → belum di-build).
Menulis artboard kanvas Design ke folder keluaran:  python3 gen.py <folder>
Warna, ukuran, logo, dan kucing diambil dari src/ui/login.css, login.js, app.js."""
import json, os, sys
OUT = os.path.join(sys.argv[1], 'project'); os.makedirs(OUT, exist_ok=True)
B = dict(navy_idle='a8e7f99e54ceb063871f0b4bf0acc97d', teal_idle='739e229dbca39ba1f733f0f51641f86f', oranye_idle='9004fd98547f642209177cf4ebd269a5', kuning_idle='18b2ea23fc925333a482499c156375d0',
 navy_happy='0abf42ae0e08770ceab6d0d55bdfd452', teal_happy='9a497bb43934ec682c6eb7993c1bf9b3', oranye_happy='e751e0148d423e4ece1b5677e68ee9b0', kuning_happy='c35484b3a6e3b75bf312b84c599ef28a',
 navy_sad='2e3bb4b338ea9cc794c0480778075e82', teal_sad='f4e31d2fb5ebcf474113282e05bf379f', oranye_sad='87581bd26c0442aa39310025532fd1fb', kuning_sad='f566067995f8107ac9684e018a53b8f4', tongkat='05c3f48bb00eebd31c27c9dbb03e576c')
# urutan tumpuk sama dengan app.js: x, eyeY, ex, er
KC = [('navy', 188, -194, 22, 16), ('teal', 292, -118, 14, 11.5), ('oranye', 150, -100, 33, 18.5), ('kuning', 368, -110, 15, 12.5)]
LOGO = 'M16 44 C16 24 46 24 50 42 C54 24 84 24 84 44 V76 Q84 86 74 86 H26 Q16 86 16 76 Z'
OMBAK = 'M-100 56 C-90 50 -80 50 -70 56 C-60 62 -50 62 -40 56 C-30 50 -20 50 -10 56 C0 62 10 62 20 56 C30 50 40 50 50 56 C60 62 70 62 80 56 C90 50 100 50 110 56 C120 62 130 62 140 56 C150 50 160 50 170 56 V140 H-100 Z'
def ombakTbl(l=44, a=4.5, n=6):   # muka air tegak: tepi kanan berombak di x=0, isi ke kiri
    return f'M0 {-l*2}' + ''.join(f' q{a} {l/4:g} 0 {l/2:g} q{-a} {l/4:g} 0 {l/2:g}' for _ in range(n)) + f' H-520 V{-l*2} Z'
FONT = "font-family: Poppins, 'Segoe UI', Roboto, Arial, sans-serif"

def logo(id, px, ref=False, lv=0):
    r = ' ref="{{ air }}"' if ref else ''
    return f'''<svg width="{px}" height="{px}" viewBox="0 0 100 100" aria-hidden="true" style="display: block; overflow: visible"><defs><clipPath id="{id}"><path d="{LOGO}"></path></clipPath><mask id="{id}m"><rect width="100" height="100" fill="#fff"></rect><polygon points="100,50 80,61 100,72" fill="#000"></polygon></mask></defs><g mask="url(#{id}m)"><g clip-path="url(#{id})"><path d="{OMBAK}" fill="#22C3B5" transform="translate(0 {lv})"{r}></path></g><path d="{LOGO}" fill="none" stroke="#e6ecf3" stroke-width="8" stroke-linejoin="round"></path></g></svg>'''
def merek(id, kiri=30, atas=26):
    return f'''<div style="position: absolute; z-index: 6; left: {kiri}px; top: {atas}px; display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 15px">{logo(id, 36)}<div>Status-Kontrak Manager<div style="font-weight: 400; font-size: 12px; line-height: 1.25; color: #b6c2d1">Fulfillment-Service Integration</div></div></div>'''
def alat(kucing, kanan=20, atas=22):
    g = '<path d="M4 20 14.5 9.5"></path><path d="M18 3v5M15.5 5.5h5M20.5 11.5v3M19 13h3M10 3v3M8.5 4.5h3"></path>' if kucing else '<path d="M5 9.2V4.4l4 2.7a9.4 9.4 0 0 1 6 0l4-2.7v4.8c.7 1 1 2.2 1 3.5 0 4.3-3.6 7.2-8 7.2s-8-2.9-8-7.2c0-1.3.3-2.5 1-3.5z"></path><path d="M9 12.6v.1M15 12.6v.1M11 15.6l1 .8 1-.8"></path>'
    s = 'width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: #b6c2d1; display: grid; place-items: center'
    v = 'width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"'
    return f'''<div style="position: absolute; z-index: 6; right: {kanan}px; top: {atas}px; display: flex; gap: 2px"><button type="button" aria-label="Ganti mode" style="{s}"><svg {v}>{g}</svg></button><button type="button" aria-label="Suara" style="{s}"><svg {v}><path d="M4 9.5v5h3.6L12.5 19V5L7.6 9.5z"></path><path d="M16 9.2a4 4 0 0 1 0 5.6"></path><path d="M18.7 6.6a7.7 7.7 0 0 1 0 10.8"></path></svg></button></div>'''

def kucing(diam=None):
    """diam=None: hidup (ref + hole). diam='idle'|'happy'|'sad': gambar tetap untuk papan keadaan, lirik=(x,y)."""
    h = ''
    for i, (n, x, ey, ex, er) in enumerate(KC):
        y, pr = 340 + ey, er * .38
        im = lambda m, op: f'<img src="/_blob/{B[n+"_"+m]}" alt="" style="position: absolute; inset: 0; width: 100%; height: 100%; opacity: {op}">'
        def mata(dx, dy): return ''.join(f'<circle cx="{x+s*ex+dx:.2f}" cy="{y+dy:.2f}" r="{pr:.2f}" fill="#16171c"></circle><circle cx="{x+s*ex+dx-pr*.38:.2f}" cy="{y+dy-pr*.4:.2f}" r="{pr*.32:.2f}" fill="#fff"></circle>' for s in (-1, 1))
        org = f'transform-origin: {x/4.4:.1f}% 100%'
        if diam:
            md, tx, ty = diam; d = max(1, ((tx-x)**2+(ty-y)**2)**.5); k = er*.42
            h += f'<div style="position: absolute; inset: 0; {org}">{im(md, 1)}' + ('' if md == 'happy' else f'<svg viewBox="0 0 440 340" aria-hidden="true" style="position: absolute; inset: 0; width: 100%; height: 100%">{mata((tx-x)/d*k, (ty-y)/d*k)}</svg>') + '</div>'
        else:
            h += f'<div ref="{{{{ k{i} }}}}" style="position: absolute; inset: 0; {org}">{im("idle", "{{ oIdle }}")}{im("happy", "{{ oHappy }}")}<img src="/_blob/{B[n+"_happy"]}" alt="" style="position: absolute; left: 0; top: 99.7%; width: 100%; height: 100%; opacity: {{{{ oHappy }}}}; transform: scaleY(-1)">{im("sad", "{{ oSad }}")}<svg viewBox="0 0 440 340" aria-hidden="true" style="position: absolute; inset: 0; width: 100%; height: 100%; opacity: {{{{ oMata }}}}"><g ref="{{{{ m{i} }}}}">{mata(er*.38, er*.12)}</g></svg></div>'
    return h
def bola(ref=True, x=188, y=67):
    r = ' ref="{{ bola }}"' if ref else ''
    b = f'<g{r} transform="translate({x} {y})" opacity="{0 if ref else 1}"><circle r="15" fill="#e6ecf3"></circle><g fill="none" stroke="#22A99E" stroke-width="1.7" stroke-linecap="round"><path d="M-13 -6C-5 -12 6 -12 13 -5"></path><path d="M-14.4 0C-5 -6 7 -6 14.3 1"></path><path d="M-13.4 6C-5 1 5 1 12 8"></path><path d="M-5 -14C2 -6 3 5 -2 14.6"></path><path d="M2 -14.6C9 -7 10 5 5 14"></path></g></g>'
    t = '<path ref="{{ benang }}" d="M0 0" fill="none" stroke="#e6ecf3" stroke-width="1.8" stroke-linecap="round" opacity=".55"></path>' if ref else ''
    return f'<svg viewBox="0 0 440 340" aria-hidden="true" style="position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible">{t}{b}</svg>'

CAT = '<path d="M12 8.2v5.2M12 16.6v.1"></path><circle cx="12" cy="12" r="9"></circle>'
def catatan(teks='Username atau password salah.', mb=18):
    return f'''<div role="alert" style="display: flex; gap: 9px; align-items: flex-start; text-align: left; margin-bottom: {mb}px; padding: 11px 14px; border-radius: 12px; background: #382c10; color: #f0c45f; font-size: 13.5px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex: none; margin-top: 1px">{CAT}</svg><span>{teks}</span></div>'''
def isian(id):
    inp = 'width: 100%; height: 44px; box-sizing: border-box; border: 0; border-bottom: 1.5px solid #566d8a; border-radius: 0; background: none; padding: 0; font: inherit; font-size: 16px; color: #e6ecf3; outline-offset: 4px'
    lab = 'display: block; font-size: 13px; font-weight: 500; color: #9aa8ba'
    return f'''<div style="text-align: left; margin-bottom: 22px"><label for="{id}u" style="{lab}">Username</label><input id="{id}u" type="text" value="95210101" readonly style="{inp}"></div>
<div style="text-align: left; margin-bottom: 22px"><label for="{id}p" style="{lab}">Password</label><div style="position: relative"><input id="{id}p" type="password" value="contoh123" readonly autocomplete="off" style="{inp}; padding-right: 46px"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9aa8ba" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="position: absolute; right: 4px; bottom: 12px"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"></path><circle cx="12" cy="12" r="3"></circle></svg></div><div style="color: #9aa8ba; font-size: 12px; margin-top: 6px">Lupa password? Minta admin FF untuk mereset.</div></div>'''

T0 = 'position: relative; display: block; width: 100%; height: 48px; padding: 0; border: 0; border-radius: 99px; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer'
CTR = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"></path></svg>'
def tombolAir(id, hidup=True, lv=1.06, teks='', W=368):
    """ide 1: air mengalir dari kiri. Teks digambar dua kali: terang di luar air, gelap di dalam air (dipotong bentuk ombak)."""
    x = lv * W; o = ombakTbl(); t = '{{ label }}' if hidup else teks
    a, b, c = (' ref="{{ air }}"', ' ref="{{ air2 }}"', ' ref="{{ air3 }}"') if hidup else ('', '', '')
    tx = lambda f: f'<text x="50%" y="29" text-anchor="middle" font-size="14" font-weight="600" fill="{f}">{t}</text>'
    gel = ''.join(f'<circle ref="{{{{ g{i} }}}}" cx="{p}%" cy="60" r="{r}" fill="#eafffb" opacity=".6"></circle>' for i, (p, r) in enumerate([(7, 2.4), (15, 1.6), (24, 2), (78, 2.6)])) if hidup else ''
    el, at = ('button', ' ref="{{ tmb }}" type="button" onClick="{{ tekan }}" aria-label="{{ label }}"') if hidup else ('div', '')
    return f'''<{el}{at} style="{T0}; background: #12353b; overflow: hidden; box-shadow: inset 0 0 0 1.5px rgba(34,195,181,.55){"" if hidup else "; cursor: default"}"><svg width="100%" height="48" aria-hidden="true" style="display: block"><defs><clipPath id="{id}w"><path d="{o}" transform="translate({x:.0f} 0)"{a}></path></clipPath></defs><path d="{o}" fill="#1b6f70" transform="translate({x+9:.0f} -20)"{b}></path>{tx("#e6ecf3")}<path d="{o}" fill="#22C3B5" transform="translate({x:.0f} 0)"{c}></path><g clip-path="url(#{id}w)">{gel}{tx("#062320")}</g></svg></{el}>'''
def titik(hidup=True):
    return '<span aria-hidden="true" style="display: inline-flex; gap: 4px; margin-left: 8px">' + ''.join(f'<span{" class=" + chr(34) + "ttk" + chr(34) if hidup else ""} style="width: 6px; height: 6px; border-radius: 50%; background: currentColor; animation-delay: {i*.14:.2f}s"></span>' for i in range(3)) + '</span>'
def tombolTitik():
    return f'''<button type="button" onClick="{{{{ tekan }}}}" style="{T0}; background: #22C3B5; color: #062320"><span style="display: flex; align-items: center; justify-content: center">{{{{ label }}}}<sc-if value="{{{{ jalan }}}}" hint-placeholder-val="{{{{ true }}}}">{titik()}</sc-if></span></button>'''
KOMET = [(34, 2.4, .16), (28, 2.6, .2), (22, 2.8, .26), (16, 3, .34), (10, 3.2, .5), (5, 3.6, .8), (1.2, 5, 1)]
def tepi(ref=True, off=0):
    """ide 2 tongkat: cahaya berlari di tepi tombol"""
    h = ''
    for i, (len_, w, op) in enumerate(KOMET):
        r = f' ref="{{{{ c{i} }}}}"' if ref else ''
        h += f'<rect x="0" y="0" width="100%" height="56" rx="28" pathLength="100" fill="none" stroke="{"#fff" if i > 3 else "#cfe2ff"}" stroke-width="{w}" stroke-linecap="{"round" if i > 4 else "butt"}" opacity="{op}" stroke-dasharray="{len_} {100-len_}" stroke-dashoffset="{len_-off}"{r}></rect>'
    return h

# ---------------- skrip ----------------
DASAR = r'''
class Component extends DCLogic {
  constructor(p) {
    super(p); this.state = { f: 'diam' }; this.n = 0; this.t0 = 0; this.R = {}; this.tenang = false;
    this.tekan = () => { if (this.state.f === 'tunggu' || this.state.f === 'lama') return; this.mulai(); };
  }
  r(k) { return this.R[k] || (this.R[k] = { current: null }); }
  componentDidMount() {
    this.mq = window.matchMedia('(prefers-reduced-motion: reduce)'); this.tenang = this.mq.matches;
    this.ganti = () => { this.tenang = this.mq.matches; clearTimeout(this.tm); cancelAnimationFrame(this.raf); if (this.tenang) { this.setState({ f: 'tunggu' }); this.diamkan(); } else { this.last = 0; this.ulang(); this.raf = requestAnimationFrame(this.detak); } };
    this.mq.addEventListener('change', this.ganti);
    this.detak = now => { const dt = Math.min(.034, (now - (this.last || now)) / 1000); this.last = now; this.gerak(dt, now / 1000, (performance.now() - this.t0) / 1000); this.raf = requestAnimationFrame(this.detak); };
    this.ganti();
  }
  componentWillUnmount() { clearTimeout(this.tm); cancelAnimationFrame(this.raf); if (this.mq) this.mq.removeEventListener('change', this.ganti); }
  nanti(f, ms) { clearTimeout(this.tm); this.tm = setTimeout(f, ms); }
  ke(f) { this.t0 = performance.now(); this.setState({ f }); if (this.masuk) this.masuk(f); if (this.tenang) requestAnimationFrame(() => this.diamkan()); }
  ulang() { this.ke('diam'); if (!this.tenang) this.nanti(() => this.mulai(), 1300); }
  mulai() {
    const a = this.props.akhir ?? 'Bergantian', salah = a === 'Password salah' || (a === 'Bergantian' && this.n++ % 2 === 1);
    const tutup = () => { this.ke(salah ? 'salah' : 'ok'); this.nanti(() => this.ulang(), salah ? 3400 : 2300); };
    this.ke('tunggu');
    if (a === 'Server lama') this.nanti(() => { this.ke('lama'); this.nanti(tutup, 5000); }, 3500); else this.nanti(tutup, 4800);
  }
  get label() { const e = this.titik ? '' : '…'; return { diam: 'Masuk', tunggu: 'Memeriksa akun' + e, lama: 'Masih menunggu server' + e, ok: 'Berhasil', salah: 'Masuk' }[this.state.f]; }
  set(k, a, v) { const e = this.R[k] && this.R[k].current; if (e) e.setAttribute(a, v); }
  css(k, a, v) { const e = this.R[k] && this.R[k].current; if (e) e.style[a] = v; }
  pegas(o, k, T, K, Z, dt) { const v = o['v' + k] || 0, nv = v + (K * (T - o[k]) - 2 * Z * Math.sqrt(K) * v) * dt; o['v' + k] = nv; o[k] += nv * dt; }
'''
KUCING_JS = r'''
  // kucing: mata mengikuti target, badan mengempis/loncat (angka dari app.js berdiriK)
  kucing(dt, T) {
    const D = [[188, 146, 22, 16], [292, 222, 14, 11.5], [150, 240, 33, 18.5], [368, 230, 15, 12.5]], f = this.state.f;
    this.K = this.K || D.map(() => ({ x: .8, y: .3, s: 0, h: 0, hv: 0, g: 0, t: 0 }));
    this.K.forEach((o, i) => {
      const c = D[i], dx = T[0] - c[0], dy = T[1] - c[1], d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 60);
      this.pegas(o, 'x', f === 'salah' ? 0 : dx / d * k, 260, .85, dt); this.pegas(o, 'y', f === 'salah' ? .8 : dy / d * k, 260, .85, dt);
      this.set('m' + i, 'transform', `translate(${((o.x - .905) * c[3] * .42).toFixed(2)} ${((o.y - .286) * c[3] * .42).toFixed(2)})`);
      if (f === 'ok') { o.t -= dt; if (o.h <= 0 && o.t <= 0) { o.hv = 300; o.t = .5 + Math.random() * .3; o.vs = (o.vs || 0) + 1.2; } }
      if (o.h > 0 || o.hv > 0) { o.hv -= 1500 * dt; o.h += o.hv * dt; if (o.h <= 0) { o.h = 0; o.hv = 0; o.vs = (o.vs || 0) - 2.2; } }
      this.pegas(o, 's', 0, 380, .4, dt); this.pegas(o, 'g', 0, 420, .14, dt);
      this.css('k' + i, 'transform', `translate(${(o.g / 4.4).toFixed(2)}%, ${(-o.h / 3.4).toFixed(2)}%) scale(${(1 - o.s * .55).toFixed(4)}, ${(1 + o.s).toFixed(4)})`);
    });
  }
  kucingMasuk(f) { if (!this.K) return; if (f === 'salah') this.K.forEach((o, i) => { o.vg = (i % 2 ? -1 : 1) * 130; }); if (f === 'ok') this.K.forEach((o, i) => { o.t = i * .075; }); }
  muka() { const f = this.state.f; return { oIdle: f === 'ok' || f === 'salah' ? 0 : 1, oHappy: f === 'ok' ? 1 : 0, oSad: f === 'salah' ? 1 : 0, oMata: f === 'ok' ? 0 : 1, k0: this.r('k0'), k1: this.r('k1'), k2: this.r('k2'), k3: this.r('k3'), m0: this.r('m0'), m1: this.r('m1'), m2: this.r('m2'), m3: this.r('m3') }; }
'''
AIR_JS = r'''
  // air di tombol: mundur saat ditekan → maju pelan ke kanan, melambat → penuh hanya bila server sudah menjawab
  air(dt, t, s) {
    const f = this.state.f, o = this.A = this.A || { l: 1.06 };
    const T = f === 'tunggu' ? .1 + .62 * (1 - Math.exp(-s / 2.6)) : f === 'lama' ? .68 + .2 * (1 - Math.exp(-s / 4)) : 1.06;
    this.pegas(o, 'l', T, f === 'tunggu' && s < .6 ? 70 : 30, .9, dt); this.tulisAir(o.l, t * 34);
    [[1.7, 0], [2.3, .7], [2, 1.2], [1.5, .4]].forEach(([d, m], i) => { const p = ((t + m) % d) / d; this.set('g' + i, 'cy', (52 - p * 58).toFixed(1)); });
  }
  tulisAir(l, y) { const b = this.r('tmb').current, x = l * (b ? b.clientWidth : 360), g = 'translate(' + x.toFixed(1) + ' ' + (-(y % 44)).toFixed(1) + ')'; this.set('air', 'transform', g); this.set('air3', 'transform', g); this.set('air2', 'transform', 'translate(' + (x + 9).toFixed(1) + ' ' + (y * 1.3 % 44 - 44).toFixed(1) + ')'); }
'''
BOLA_JS = r'''
  // bola benang dioper dari kepala ke kepala: oranye → biru → hijau → kuning → hijau → biru
  bolaMasuk(f) { const b = this.B = this.B || { x: 188, y: -30, i: 0, j: [], a: 0, p: 0 }; if (f === 'tunggu') { b.i = -1; b.s = 0; b.j = []; b.a = 1; b.x = 100; b.y = -60; } if (f === 'ok') { b.vy = -330; } if (f === 'salah') { b.vy = -60; } }
  bola(dt) {
    const H = [[96, 176, 2], [188, 66, 0], [292, 161, 1], [368, 166, 3], [292, 161, 1], [188, 66, 0]], f = this.state.f, b = this.B; if (!b) return [560, 210];
    if (f === 'tunggu' || f === 'lama') {
      const a = b.i < 0 ? [96, -70] : H[b.i], z = H[(b.i + 1) % 6]; b.s += dt / (b.i < 0 ? .45 : .66);
      const s = Math.min(1, b.s), top = Math.min(a[1], z[1]) - 46, h0 = a[1] - top, h1 = z[1] - top, A = Math.sqrt(h0), C = Math.sqrt(h1);
      b.x = a[0] + (z[0] - a[0]) * s; b.y = b.i < 0 ? a[1] + (z[1] - a[1]) * s * s : top + Math.pow(A - (A + C) * s, 2);
      b.p += (z[0] >= a[0] ? 1 : -1) * dt * 300;
      if (b.s >= 1) { b.s = 0; b.i = (b.i + 1) % 6; const o = this.K && this.K[H[b.i][2]]; if (o) o.vs = (o.vs || 0) - 1.7; }
    } else if (b.a) { b.vy += (f === 'ok' ? 60 : 900) * dt; b.y += b.vy * dt; b.p += dt * 200; if (b.y < -90 || b.y > 420) b.a = 0; }
    if (b.i >= 0) b.j.unshift([b.x, b.y]); if (b.j.length > 22) b.j.pop();
    this.set('bola', 'transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.p.toFixed(0)})`); this.set('bola', 'opacity', b.a);
    this.set('benang', 'd', b.a && b.j.length > 2 ? 'M' + b.j.map((p, i) => p[0].toFixed(1) + ' ' + (p[1] + Math.sin(i * .9) * Math.min(4, i * .4)).toFixed(1)).join('L') : 'M0 0');
    return b.a && f !== 'diam' ? [b.x, b.y] : null;
  }
'''
def props(p, w, h):
    return json.dumps({**p, '$preview': {'width': w, 'height': h}}, ensure_ascii=False).replace('&', '&amp;').replace("'", '&#39;')
AKHIR = {'akhir': {'editor': 'enum', 'options': ['Bergantian', 'Berhasil', 'Password salah', 'Server lama'], 'default': 'Bergantian', 'tsType': 'string', 'section': 'Hasil masuk'}}
def halaman(nama, judul, isi, js, w, h, p=AKHIR, css=''):
    if w < 500: js = js.replace("this.n = 0;", "this.n = 1;")   # HP mulai dari "password salah", laptop dari "berhasil"
    s = f'''<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>{judul}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&amp;display=swap">
<style>
body{{margin:0;background:#0c141e}}
a{{color:#9fd0ff}}a:hover{{color:#e6ecf3}}
{css}</style>
</helmet>
{isi}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{props(p, w, h)}'>
{js.strip()}
</script>
</body>
</html>
'''
    open(os.path.join(OUT, nama), 'w').write(s)
TTK = '''@keyframes ttk{0%,70%,100%{transform:none;opacity:.55}35%{transform:translateY(-5px);opacity:1}}
.ttk{animation:ttk .95s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.ttk{animation:none}}
'''

# ---------------- kerangka layar ----------------
def kepala(id, logoHtml):
    return f'''<div style="display: grid; place-items: center">{logoHtml}</div>
<h1 style="margin: 14px 0 0; font-size: 30px; font-weight: 600; line-height: 1.5">Selamat datang</h1>
<p style="margin: 6px 0 28px; color: #9aa8ba">Masuk untuk mengelola status kontrak.</p>'''
KAKI = '<div style="display: flex; align-items: center; min-height: 40px; margin-top: 18px; font-size: 12px; color: #9aa8ba">v5.12.1</div>'
NOTE = f'<sc-if value="{{{{ salah }}}}" hint-placeholder-val="{{{{ false }}}}">{catatan()}</sc-if>'
def formBiasa(id, tombol):
    return f'<form style="position: relative; width: 100%; max-width: 360px; text-align: center">{kepala(id, logo(id+"f", 54))}\n{NOTE}{isian(id)}\n{tombol}\n{KAKI}</form>'
def panggung(hp, dalam):
    if hp: return f'<div style="background: #0f1925; padding: 72px 16px 0; overflow: hidden"><div aria-hidden="true" style="position: relative; width: 273px; height: 211px; margin: 0 auto">{dalam}</div></div>'
    return f'<div style="flex: 1.1 1 0; min-width: min(420px, 100%); box-sizing: border-box; background: #0f1925; padding: 90px 30px 0; overflow: hidden; display: flex; align-items: flex-end; justify-content: center"><div aria-hidden="true" style="position: relative; width: 100%; max-width: 602px; aspect-ratio: 440 / 340">{dalam}</div></div>'
def layarKucing(id, hp, dalam, form):
    if hp: return f'<div style="{FONT}; position: relative; width: 390px; height: 844px; overflow: hidden; background: #131d2a; color: #e6ecf3; font-size: 14px; line-height: 1.5">{merek(id+"b", 16, 18)}{alat(True, 6, 14)}\n{panggung(True, dalam)}\n<div style="padding: 24px 32px 0">{form}</div></div>'
    return f'<div style="{FONT}; position: relative; min-height: 100vh; display: flex; flex-wrap: wrap; overflow: hidden; background: #131d2a; color: #e6ecf3; font-size: 14px; line-height: 1.5">{merek(id+"b")}{alat(True)}\n{panggung(False, dalam)}\n<div style="flex: 1 1 0; min-width: min(420px, 100%); box-sizing: border-box; padding: 40px 20px; display: grid; place-items: center">{form}</div></div>'
def layarTongkat(id, form, atas=''):
    return f'<div ref="{{{{ akar }}}}" style="{FONT}; position: relative; min-height: 100vh; display: flex; flex-wrap: wrap; overflow: hidden; background: #202b3a; color: #e6ecf3; font-size: 14px; line-height: 1.5"><img src="/_blob/{B["tongkat"]}" alt="" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover">{atas}{merek(id+"b")}{alat(False)}\n<div style="flex: 1.1 1 0; min-width: min(420px, 100%)"></div>\n<div style="position: relative; flex: 1 1 0; min-width: min(420px, 100%); box-sizing: border-box; padding: 40px 20px; display: grid; place-items: center">{form}</div></div>'
UMUM = "f: this.state.f, tekan: this.tekan, label: this.label, salah: this.state.f === 'salah', jalan: this.state.f === 'tunggu' || this.state.f === 'lama'"
G4 = "g0: this.r('g0'), g1: this.r('g1'), g2: this.r('g2'), g3: this.r('g3')"

# ===== IDE 1 =====
def ide1(nama, judul, id, hp):
    T = '[230, 620]' if hp else '[620, 160]'
    js = DASAR + KUCING_JS + AIR_JS + f'''
  masuk(f) {{ this.kucingMasuk(f); }}
  gerak(dt, t, s) {{ this.air(dt, t, s); this.kucing(dt, {T}); }}
  diamkan() {{ const f = this.state.f; this.tulisAir(f === 'tunggu' || f === 'lama' ? .5 : 1.06, 0); }}
  renderVals() {{ return {{ {UMUM}, ...this.muka(), tmb: this.r('tmb'), air: this.r('air'), air2: this.r('air2'), air3: this.r('air3'), {G4} }}; }}
}}'''
    w, h = (390, 844) if hp else (1280, 800)
    halaman(nama, judul, layarKucing(id, hp, kucing(), formBiasa(id, tombolAir(id))), js, w, h)
ide1('Main.dc.html', 'Ide 1 · Air di tombol (laptop)', 'a1', False)
ide1('1B-hp.dc.html', 'Ide 1 · Air di tombol (HP)', 'b1', True)

# ===== IDE 2 =====
def ide2(nama, judul, id, hp):
    T = '[230, 620]' if hp else '[620, 160]'
    js = DASAR + KUCING_JS + BOLA_JS + f'''
  get titik() {{ return true; }}
  masuk(f) {{ this.kucingMasuk(f); this.bolaMasuk(f); }}
  gerak(dt) {{ const p = this.bola(dt); this.kucing(dt, p || {T}); }}
  diamkan() {{ const j = this.state.f === 'tunggu' || this.state.f === 'lama'; this.set('bola', 'transform', 'translate(188 66)'); this.set('bola', 'opacity', j ? 1 : 0); }}
  renderVals() {{ return {{ {UMUM}, ...this.muka(), bola: this.r('bola'), benang: this.r('benang') }}; }}
}}'''
    w, h = (390, 844) if hp else (1280, 800)
    halaman(nama, judul, layarKucing(id, hp, kucing() + bola(), formBiasa(id, tombolTitik())), js, w, h, css=TTK)
ide2('2A-kucing.dc.html', 'Ide 2 · Kucing main benang (laptop)', 'a2', False)
ide2('2C-hp.dc.html', 'Ide 2 · Kucing main benang (HP)', 'c2', True)

tbl = f'''<div ref="{{{{ tbl }}}}" style="position: relative">{tombolTitik().replace('<sc-if value="{{ jalan }}" hint-placeholder-val="{{ true }}">' + titik() + '</sc-if>', '')}<svg aria-hidden="true" style="position: absolute; left: -4px; top: -4px; width: calc(100% + 8px); height: 56px; overflow: visible; pointer-events: none"><g ref="{{{{ komet }}}}" opacity="0" style="filter: drop-shadow(0 0 7px #bcd6ff)">{tepi()}</g></svg></div>'''
atas2 = '''<div ref="{{ ujung }}" aria-hidden="true" style="position: absolute; left: 36.7%; top: 22.9%; width: 420px; height: 420px; margin: -210px 0 0 -210px; border-radius: 50%; opacity: 0; background: radial-gradient(circle, rgba(225,238,255,.75), rgba(170,205,255,.28) 28%, rgba(150,190,250,0) 68%)"></div><div ref="{{ orb }}" aria-hidden="true" style="position: absolute; z-index: 5; left: 0; top: 0; width: 18px; height: 18px; margin: -9px 0 0 -9px; border-radius: 50%; opacity: 0; background: #fff; box-shadow: 0 0 10px 4px #e4efff, 0 0 34px 14px rgba(160,200,255,.55)"></div><div ref="{{ kilat }}" aria-hidden="true" style="position: absolute; z-index: 7; inset: 0; opacity: 0; pointer-events: none; background: radial-gradient(circle at 36.7% 22.9%, #fff, #dbe8fb 45%, #a9c4ea)"></div>'''
js = DASAR + f'''
  // cahaya lepas dari ujung tongkat → terbang ke tombol → berlari mengelilingi tepinya
  gerak(dt, t, s) {{
    const f = this.state.f, j = f === 'tunggu' || f === 'lama', o = this.C = this.C || {{ k: 0, u: 0, p: 0 }}, F = .55;
    if (f === 'tunggu' && s < dt * 2) o.p = 0;
    const terbang = f === 'tunggu' && s < F;
    if (terbang) {{
      const A = this.r('akar').current, B = this.r('tbl').current;
      if (A && B) {{ const a = A.getBoundingClientRect(), b = B.getBoundingClientRect(), z = a.width / A.clientWidth || 1, q = s / F, e = q * q * (3 - 2 * q), x0 = A.clientWidth * .367, y0 = A.clientHeight * .229, x1 = (b.left - a.left) / z + 24, y1 = (b.top - a.top) / z - 4;
        this.css('orb', 'transform', `translate(${{(x0 + (x1 - x0) * e).toFixed(1)}}px, ${{(y0 + (y1 - y0) * e - Math.sin(q * Math.PI) * 70).toFixed(1)}}px)`); }}
    }}
    this.css('orb', 'opacity', terbang ? 1 : 0);
    if (j && !terbang) o.p += dt * 58;
    this.pegas(o, 'k', j && !terbang ? 1 : 0, 90, 1, dt); this.pegas(o, 'u', j ? .55 + .45 * Math.sin(t * 3.4) : 0, 60, 1, dt);
    this.set('komet', 'opacity', Math.max(0, Math.min(1, o.k)).toFixed(2)); this.css('ujung', 'opacity', Math.max(0, o.u).toFixed(2));
    {[k[0] for k in KOMET]}.forEach((l, i) => this.set('c' + i, 'stroke-dashoffset', (l - o.p % 100).toFixed(2)));
    this.css('kilat', 'opacity', f === 'ok' ? (s < .35 ? s / .35 * .92 : Math.max(0, .92 - (s - .75) / 1)).toFixed(2) : 0);
  }}
  diamkan() {{ const j = this.state.f === 'tunggu' || this.state.f === 'lama'; this.set('komet', 'opacity', j ? 1 : 0); this.css('ujung', 'opacity', j ? .5 : 0); this.css('kilat', 'opacity', 0); this.css('orb', 'opacity', 0); }}
  renderVals() {{ return {{ {UMUM}, akar: this.r('akar'), tbl: this.r('tbl'), ujung: this.r('ujung'), orb: this.r('orb'), kilat: this.r('kilat'), komet: this.r('komet'), {', '.join(f"c{i}: this.r('c{i}')" for i in range(7))} }}; }}
}}'''
halaman('2B-tongkat.dc.html', 'Ide 2 · Cahaya tongkat (laptop)', layarTongkat('b2', formBiasa('b2', tbl), atas2), js, 1280, 800, css=TTK)

# ===== IDE 3 =====
def ide3(nama, judul, id, hp):
    f = f'''<form style="position: relative; width: 100%; max-width: 360px; text-align: center">
<div style="position: relative; z-index: 2; width: 54px; height: 54px; margin: 0 auto; transform: {{{{ tLogo }}}}; transition: {{{{ trLogo }}}}">{logo(id+"f", 54, True)}</div>
<div inert="{{{{ inert }}}}" style="opacity: {{{{ oForm }}}}; transform: {{{{ tForm }}}}; transition: {{{{ trForm }}}}"><h1 style="margin: 14px 0 0; font-size: 30px; font-weight: 600; line-height: 1.5">Selamat datang</h1><p style="margin: 6px 0 28px; color: #9aa8ba">Masuk untuk mengelola status kontrak.</p>
{NOTE}{isian(id)}
<button type="button" onClick="{{{{ tekan }}}}" style="{T0}; background: #22C3B5; color: #062320">Masuk</button>
{KAKI}</div>
<div role="status" aria-live="polite" style="position: absolute; left: 0; right: 0; top: 246px; opacity: {{{{ oMuat }}}}; transition: opacity .35s; pointer-events: none"><div style="height: {{{{ hHalo }}}}; overflow: hidden; transition: height .3s; font-size: 22px; font-weight: 600; line-height: 36px">{{{{ halo }}}}</div><p style="margin: 4px 0 16px; color: #b6c2d1">{{{{ teks }}}}</p><div style="width: 160px; height: 4px; margin: 0 auto; border-radius: 4px; background: #2f4157; overflow: hidden"><div ref="{{{{ bar }}}}" style="width: 100%; height: 100%; border-radius: 4px; background: #22C3B5; transform-origin: 0 50%; transform: scaleX(0)"></div></div></div></form>'''
    T = '[230, 520]' if hp else '[620, 90]'
    js = DASAR + ('' if not hp else KUCING_JS) + f'''
  // form mundur, logo maju ke tengah dan terisi air; lanjut ke layar "Memuat data kontrak" yang sudah ada
  masuk(f) {{ {"this.kucingMasuk(f);" if hp else ""} if (f === 'tunggu') this.b = 0; }}
  gerak(dt, t, s) {{
    const f = this.state.f, o = this.L = this.L || {{ y: 0, b: 0 }};
    const Y = f === 'tunggu' ? 26 - 30 * (1 - Math.exp(-s / 2.6)) : f === 'lama' ? -4 - 8 * (1 - Math.exp(-s / 4)) : f === 'ok' ? -40 : 0;
    const W = f === 'tunggu' ? .4 * (1 - Math.exp(-s / 2.2)) : f === 'lama' ? .4 + .12 * (1 - Math.exp(-s / 4)) : f === 'ok' ? Math.min(1, .55 + s * .24) : 0;
    this.pegas(o, 'y', Y, 34, .85, dt); this.pegas(o, 'b', W, 40, 1, dt);
    this.set('air', 'transform', `translate(${{(t * 46 % 60).toFixed(1)}} ${{o.y.toFixed(1)}})`); this.css('bar', 'transform', `scaleX(${{Math.max(0, Math.min(1, o.b)).toFixed(3)}})`);
    {"this.kucing(dt, " + T + ");" if hp else ""}
  }}
  diamkan() {{ const f = this.state.f, j = f === 'tunggu' || f === 'lama'; this.set('air', 'transform', 'translate(0 ' + (f === 'ok' ? -40 : 0) + ')'); this.css('bar', 'transform', `scaleX(${{f === 'ok' ? 1 : j ? .4 : 0}})`); }}
  renderVals() {{
    const f = this.state.f, m = f === 'tunggu' || f === 'lama' || f === 'ok', q = this.tenang;
    return {{ {UMUM}, {"...this.muka()," if hp else "akar: this.r('akar'),"} air: this.r('air'), bar: this.r('bar'), inert: m ? '' : undefined,
      tLogo: m ? 'translateY(150px) scale(1.926)' : 'translateY(0px) scale(1)', trLogo: q ? 'none' : 'transform .7s cubic-bezier(.65,0,.35,1)',
      oForm: m ? 0 : 1, tForm: m && !q ? 'translateY(14px)' : 'translateY(0px)', trForm: m ? 'opacity .3s, transform .3s' : 'opacity .45s .25s, transform .45s .25s', oMuat: m ? 1 : 0,
      hHalo: f === 'ok' ? '36px' : '0px', halo: f === 'ok' ? 'Halo, Budi!' : '', teks: f === 'ok' ? 'Memuat data kontrak' : f === 'lama' ? 'Masih menunggu server…' : 'Memeriksa akun…' }};
  }}
}}'''
    if hp: halaman(nama, judul, layarKucing(id, True, kucing(), f), js, 390, 844)
    else: halaman(nama, judul, layarTongkat(id, f), js, 1280, 800)
ide3('3A-laptop.dc.html', 'Ide 3 · Logo terisi air (laptop)', 'a3', False)
ide3('3B-hp.dc.html', 'Ide 3 · Logo terisi air (HP)', 'b3', True)

# ===== papan keadaan (diam) =====
KOSONG = 'class Component extends DCLogic {\n  renderVals() { return {}; }\n}'
def papan(nama, judul, w, h, kolom, sel):
    isi = ''.join(f'<section style="display: flex; flex-direction: column; gap: 14px; min-width: 0"><h2 style="margin: 0; font-size: 16px; font-weight: 600">{a}</h2><p style="margin: -10px 0 0; font-size: 13px; color: #9aa8ba">{b}</p>{c}</section>' for a, b, c in sel)
    halaman(nama, judul, f'<div style="{FONT}; width: {w}px; height: {h}px; box-sizing: border-box; padding: 40px 36px; background: #131d2a; color: #e6ecf3; font-size: 14px; line-height: 1.5; display: grid; grid-template-columns: repeat({kolom}, minmax(0, 1fr)); gap: 28px 32px; align-content: space-between">{isi}</div>', KOSONG, w, h, p={})
J = [('Menunggu', 'Langsung saat tombol ditekan'), ('Server lama', 'Setelah ±8 detik belum ada jawaban'), ('Password salah', 'Animasi berhenti, form siap diisi lagi'), ('Gerak dikurangi', 'Untuk HP atau laptop dengan setelan itu')]
papan('1C-keadaan.dc.html', 'Ide 1 · Keadaan', 440, 660, 1, [(*J[0], tombolAir('s1', False, .42, 'Memeriksa akun…')), (*J[1], tombolAir('s2', False, .82, 'Masih menunggu server…')), (*J[2], f'<div>{catatan(mb=14)}{tombolAir("s3", False, 1.06, "Masuk")}</div>'), (*J[3], tombolAir('s4', False, .5, 'Memeriksa akun…'))])
def tb(teks, dots): return f'<div style="{T0}; cursor: default; background: #22C3B5; color: #062320; display: flex; align-items: center; justify-content: center">{teks}{titik(False) if dots else ""}</div>'
def pg(m, bl=''): return f'<div aria-hidden="true" style="position: relative; width: 270px; aspect-ratio: 440 / 340; margin: 0 auto">{kucing(m)}{bl}</div>'
papan('2D-keadaan.dc.html', 'Ide 2 · Keadaan', 760, 844, 2, [(*J[0], pg(('idle', 240, 40), bola(False, 240, 38)) + tb('Memeriksa akun', True)), (*J[1], pg(('idle', 330, 110), bola(False, 330, 108)) + tb('Masih menunggu server', True)), (*J[2], pg(('sad', 200, 900)) + f'<div>{catatan(mb=14)}{tb("Masuk", False)}</div>'), (*J[3], pg(('idle', 188, 60), bola(False, 188, 66)) + tb('Memeriksa akun', True))])
def lg(id, lv, teks, bar): return f'<div style="display: grid; justify-items: center; padding-top: 6px">{logo(id, 104, False, lv)}<p style="margin: 14px 0 14px; color: #b6c2d1">{teks}</p><div style="width: 160px; height: 4px; border-radius: 4px; background: #2f4157; overflow: hidden"><div style="width: {bar}%; height: 100%; background: #22C3B5"></div></div></div>'
papan('3C-keadaan.dc.html', 'Ide 3 · Keadaan', 720, 600, 2, [(*J[0], lg('t1', 8, 'Memeriksa akun…', 30)), (*J[1], lg('t2', -10, 'Masih menunggu server…', 50)), (*J[2], f'<div style="display: grid; justify-items: center; gap: 14px">{logo("t3", 54)}{catatan(mb=0)}<div style="width: 100%">{tb("Masuk", False)}</div></div>'), (*J[3], lg('t4', 0, 'Memeriksa akun…', 40))])

# ---------------- indeks kanvas ----------------
Y2, Y3 = 1340, 2680
b = {}
def taruh(f, x, y, w, h, t, main=False): b[f] = dict(x=x, y=y, w=w, h=h, title=t, **({'is_interactive': True} if main else {}), **({'expand': 'fill'} if main and w == 1280 else {}))
taruh('Main.dc.html', 0, 0, 1280, 800, '1A · Air di tombol, laptop', True); taruh('1B-hp.dc.html', 1360, 0, 390, 844, '1B · HP', True); taruh('1C-keadaan.dc.html', 1830, 0, 440, 660, '1C · Keadaan')
taruh('2A-kucing.dc.html', 0, Y2, 1280, 800, '2A · Mode kucing, laptop', True); taruh('2B-tongkat.dc.html', 1360, Y2, 1280, 800, '2B · Mode tongkat, laptop', True); taruh('2C-hp.dc.html', 2720, Y2, 390, 844, '2C · HP', True); taruh('2D-keadaan.dc.html', 3190, Y2, 760, 844, '2D · Keadaan')
taruh('3A-laptop.dc.html', 0, Y3, 1280, 800, '3A · Logo terisi air, laptop', True); taruh('3B-hp.dc.html', 1360, Y3, 390, 844, '3B · HP', True); taruh('3C-keadaan.dc.html', 1830, Y3, 720, 600, '3C · Keadaan')
N = lambda x, y, t, w: dict(x=x, y=y, text=t, kind='title1', maxW=w)
S = lambda x, y, t, c: dict(x=x, y=y, text=t, w=420, size='m', fill=c)
notes = dict(j1=N(0, -350, 'Ide 1 · Air di tombol (rev 1)', 2270), j2=N(0, Y2-350, 'Ide 2 · Ikut mode: kucing main benang, cahaya tongkat (rev 1)', 3950), j3=N(0, Y3-350, 'Ide 3 · Form berubah jadi logo terisi air (rev 1)', 2470),
 s1=S(2350, 0, 'Ide 1. Tombol terisi air dari kiri ke kanan. Makin lama makin pelan. Penuh hanya kalau server sudah menjawab.\n\nPlus: mata tetap di tombol. Sama untuk kucing, tongkat, dan HP.\nMinus: paling sederhana dari tiga ide.', 'teal'),
 s2=S(4030, Y2, 'Ide 2. Kucing saling oper bola benang, semua mata ikut. Mode tongkat: cahaya pindah ke tombol dan berlari di tepinya.\n\nPlus: paling lucu.\nMinus: dua animasi berbeda untuk dirawat. Di HP kucing bisa tidak kelihatan kalau keyboard masih terbuka.', 'orange'),
 s3=S(2630, Y3, 'Ide 3. Form menghilang, logo maju dan terisi air. Sambung langsung ke layar "Memuat data kontrak" yang sudah ada.\n\nPlus: dua layar tunggu terasa jadi satu.\nMinus: kalau password salah, form harus muncul lagi.', 'blue'))
idx = dict(v=3, createdOnFiles=dict(v=1, at='2026-12-24T09:45:00Z'), title='Animasi loading masuk SKM', launch=dict(view='canvas'), pages=[], boards=b, order=list(b), notes=notes, designSystems=[])
json.dump(idx, open(os.path.join(OUT, 'canvas.json'), 'w'), ensure_ascii=False, indent=1)
print({f: os.path.getsize(os.path.join(OUT, f)) for f in sorted(os.listdir(OUT))})
