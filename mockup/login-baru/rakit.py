#!/usr/bin/env python3
"""Merakit CSS & bagian bersama mockup login baru dari berkas SKM yang asli, supaya pemindahan ke SKM nanti kecil.
   python3 mockup/login-baru/rakit.py  → keluaran/uji-login.html (dan keluaran/login-baru-rev1.html bila halaman.html ada)"""
import base64, json, pathlib, re, sys
D = pathlib.Path(__file__).resolve().parent; AKAR = D.parent.parent; UI = AKAR / 'src' / 'ui'
def b64(p): return base64.b64encode(pathlib.Path(p).read_bytes()).decode()
def ganti(s, lama, baru):
    assert s.count(lama) == 1, (s.count(lama), lama[:90]); return s.replace(lama, baru)

def css_login():
    s = (UI / 'login.css').read_text()
    s = ganti(s, "#login.mode-cat .lm-stage{display:flex;align-items:flex-end;justify-content:center;background:#0f1925;padding:90px 30px 0;overflow:hidden}",
      "#login.mode-cat .lm-stage{display:block;position:relative;pointer-events:auto;touch-action:pan-y;background:radial-gradient(90% 60% at 50% 78%,#21384c 0,#16273a 38%,#0f1925 78%);overflow:hidden;-webkit-user-select:none;user-select:none}")
    s = ganti(s, "#login #lcats{display:block;width:100%;max-width:640px;max-height:74vh;overflow:visible;opacity:0;transition:opacity .45s ease}\nhtml.bulu #login #lcats{opacity:1}\n", "")
    s = ganti(s, "#login .lm-pw{position:relative}", "#login .lm-f small.lm-caps{display:flex;align-items:center;gap:6px;color:var(--warn);font-weight:500}\n#login .lm-f small.lm-caps[hidden]{display:none}\n#login .lm-caps svg{width:15px;height:15px;flex:none;fill:currentColor}\n#login .lm-pw{position:relative}")
    s = ganti(s, "  #login.mode-cat .lm-stage{padding:72px 16px 0}\n  #login #lcats{max-height:clamp(120px,25vh,220px)}\n", "  #login.mode-cat .lm-stage{height:calc(66px + clamp(150px,25vh,220px))}\n")
    s = ganti(s, "  #login.mode-cat .lm-stage{padding-top:62px}\n  #login.mode-cat #lcats{max-height:108px}\n", "  #login.mode-cat .lm-stage{height:196px}\n")
    s = ganti(s, "  #login.mode-cat .lm-stage{padding-top:76px}\n", "")
    s = ganti(s, "color:var(--ink);transition:opacity .6s;transition-delay:2.7s}\n#login.lit .lm-hint{transition:opacity .2s;opacity:0}", "color:var(--ink);opacity:0;transition:opacity .2s}\n#login.bisik .lm-hint{opacity:1;transition:opacity .9s}")
    return s

def wadah(css):
    """versi di dalam bingkai: ukuran mengikuti bingkai, bukan jendela"""
    css = css.replace("html.lm-on,html.lm-on body{background:#05080d;color-scheme:dark}\n", "")
    css = ganti(css, "position:relative;min-height:100vh;min-height:100dvh;color:var(--ink)", "position:relative;height:100%;overflow-y:auto;background:var(--bg);color:var(--ink)")
    css = ganti(css, "min-height:100vh;min-height:100dvh;pointer-events:none}", "min-height:100%;pointer-events:none}")
    css = re.sub(r'(\d)dvh', r'\1cqh', css); css = re.sub(r'(\d)vh', r'\1cqh', css); css = re.sub(r'(\d)vw', r'\1cqw', css); css = re.sub(r'(\d)vmax', r'\1cqmax', css)
    css = re.sub(r'@media (\((?:min|max)-(?:width|height):\d+px\)(?: and \((?:min|max)-(?:width|height):\d+px\))*)', r'@container layar \1', css)
    css = ganti(css, "#lmflash{position:fixed;", "#lmflash{position:absolute;")
    return css

def font_css():
    f = UI / 'fonts'; w = lambda fam, st, wt, n, d='block': '@font-face{font-family:%s;font-style:%s;font-weight:%s;font-display:%s;src:url(data:font/woff2;base64,%s) format("woff2")}' % (fam, st, wt, d, b64(f / n))
    return '\n'.join([w('Poppins', 'normal', n, 'poppins-%d.woff2' % n) for n in (400, 500, 600, 700)] + [w('"SKM Simbol"', 'normal', '100 900', 'skm-simbol.woff2'), w('"SKM Mantra"', 'italic', 400, 'fell-mantra.woff2', 'swap')])
JS = ['kucing.js', 'kucing-gerak.js', 'kucing-otak.js', 'suara-kucing.js', 'pentas-kucing.js', 'tongkat.js', 'login.js']
def rekaman(): return '\n'.join('<script type="text/plain" data-rek="%s">%s</script>' % (p.stem, b64(p)) for p in sorted((D / 'suara').glob('*.mp3')))
def lama():
    """suara login yang sekarang (v5.13), untuk pembanding di tab Suara"""
    s = (UI / 'login.js').read_text(); a = s.index('const Sfx = (() => {'); z = s.index('\n})();\n', a) + 6
    s = ganti(s[a:z], '[data-rek=', '[data-lama='); s = s.replace("'lumos-suara'", "'skm-mockup-suara-lama'")
    r = (UI / 'rekaman-kucing.html').read_text().replace('data-rek="', 'data-lama="')
    return 'const SfxLama = (() => { const VOL = .7; %s; return Sfx; })();' % s, r[r.index('<script'):]

def halaman():
    P = json.loads((D / 'pose' / 'pose.json').read_text()); G = {p.stem: 'data:image/webp;base64,' + b64(p) for p in sorted((D / 'gambar').glob('*.webp'))}
    pose = '\n'.join('.k-%s{background-image:url(data:image/webp;base64,%s)}' % (n, b64(D / 'pose' / (n + '.webp'))) for n in P)
    versi = re.search(r"VERSI: '([\d.]+)'", (AKAR / 'src' / 'server' / '00_Config.js').read_text())[1]
    jsl, rekl = lama(); mesin = '\n'.join((D / 'src' / f).read_text() for f in JS)
    # tambahan ukuran Code.gs bila login baru dipakai: naskah + rekaman baru menggantikan yang lama (tanpa gambar kucing kecil untuk animasi)
    tambah = round((len(mesin.encode()) + len(rekaman()) - (UI / 'login.js').stat().st_size - (UI / 'rekaman-kucing.html').stat().st_size) / 1024 / 5) * 5; kecil = round(len(pose) / 1024 / 5) * 5
    foto = {k: v for k, v in G.items() if not k.startswith('lama-')}
    js = '\n'.join([(UI / 'icons.js').read_text(), 'const POSE = %s, GAMBAR = %s;' % (json.dumps(P), json.dumps(foto)), jsl, mesin, (D / 'demo.js').read_text(), (D / 'isi.js').read_text(), ganti((D / 'halaman.js').read_text(), '@VERSI@', versi)])
    assert '</script' not in js
    h = (D / 'halaman.html').read_text()
    for k in ('lama-kucing', 'lama-tongkat'): h = ganti(h, '@G:%s@' % k, G[k])
    h = ganti(ganti(h, '@TAMBAH@', str(tambah)), '@KECIL@', str(kecil))
    h = ganti(h, '/*@GAYA@*/', '\n'.join([font_css(), (D / 'halaman.css').read_text(), wadah(css_login()), pose])); h = ganti(h, '<!--@REKAMAN@-->', rekaman() + '\n' + rekl)
    a, z = h.split('/*@NASKAH@*/'); h = a + js + z
    assert '@G:' not in h; return h, tambah, kecil

if __name__ == '__main__':
    k = D / 'keluaran'; k.mkdir(exist_ok=True); js = '\n'.join((D / 'src' / f).read_text() for f in JS)
    bersama = (UI / 'icons.js').read_text()
    (k / 'uji-login.html').write_text('<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}%s\n%s</style><body>%s<script>%s\n%s\n%s</script></body></html>' % (font_css(), css_login(), rekaman(), bersama, js,
      "const Q=new URLSearchParams(location.search);const w=document.createElement('div');document.body.appendChild(w);w.innerHTML=Lumos.html({nama:'Status Kontrak Manager',sub:'Unit Fulfillment',versi:'5.13.0'});window.jawab={ok:false,pesan:'Username atau password salah.'};window.lama=900;Lumos.buka(w.firstElementChild,{mode:Q.get('m')||'tongkat',tenang:Q.get('tenang')==='1',login:()=>new Promise(r=>setTimeout(()=>r(window.jawab),window.lama)),selesai(){window.berhasil=1;}});"))
    print('uji-login.html', (k / 'uji-login.html').stat().st_size // 1024, 'KB')
    h, tambah, kecil = halaman(); (D.parent / 'login-baru-rev1.html').write_text(h); print('login-baru-rev1.html', len(h.encode()) // 1024, 'KB · Code.gs +%d KB, animasi +%d KB' % (tambah, kecil))
