#!/usr/bin/env python3
"""Merakit CSS & bagian bersama mockup login baru dari berkas SKM yang asli, supaya pemindahan ke SKM nanti kecil.
   python3 mockup/login-baru/rakit.py  → keluaran/uji-login.html (dan keluaran/login-baru-rev4.html bila halaman.html ada)"""
import base64, json, pathlib, re, sys
D = pathlib.Path(__file__).resolve().parent; AKAR = D.parent.parent; UI = AKAR / 'src' / 'ui'
def b64(p): return base64.b64encode(pathlib.Path(p).read_bytes()).decode()
def ganti(s, lama, baru):
    assert s.count(lama) == 1, (s.count(lama), lama[:90]); return s.replace(lama, baru)

def css_login():
    s = (UI / 'login.css').read_text()
    s = ganti(s, "#login.mode-cat .lm-stage{display:flex;align-items:flex-end;justify-content:center;background:#0f1925;padding:90px 30px 0;overflow:hidden}",
      "#login.mode-cat .lm-stage{display:block;position:relative;pointer-events:auto;touch-action:pan-y;background:#101B29;overflow:hidden;-webkit-user-select:none;user-select:none}")
    s = ganti(s, "#login #lcats{display:block;width:100%;max-width:640px;max-height:74vh;overflow:visible;opacity:0;transition:opacity .45s ease}\nhtml.bulu #login #lcats{opacity:1}\n", "")
    s = ganti(s, "#login .lm-pw{position:relative}", "#login .lm-f small.lm-caps{display:flex;align-items:center;gap:6px;color:var(--warn);font-weight:500}\n#login .lm-f small.lm-caps[hidden]{display:none}\n#login .lm-caps svg{width:15px;height:15px;flex:none;fill:currentColor}\n#login .lm-pw{position:relative}")
    s = ganti(s, "  #login.mode-cat .lm-stage{padding:72px 16px 0}\n  #login #lcats{max-height:clamp(120px,25vh,220px)}\n", "  #login.mode-cat .lm-stage{height:calc(66px + clamp(150px,25vh,220px))}\n")
    s = ganti(s, "  #login.mode-cat .lm-stage{padding-top:62px}\n  #login.mode-cat #lcats{max-height:108px}\n", "  #login.mode-cat .lm-stage{height:196px}\n")
    s = ganti(s, "  #login.mode-cat .lm-stage{padding-top:76px}\n", "")
    s = ganti(s, "#login .lm-hint{font-size:17px;font-weight:500;line-height:1.35;color:var(--ink);transition:opacity .6s;transition-delay:2.7s}\n#login.lit .lm-hint{transition:opacity .2s;opacity:0}\n", "")   # ajakan dihapus
    s = ganti(s, "#login .lm-say{position:absolute;", "#login .lm-say{height:23px;position:absolute;")
    s += """
/* desktop: langit malam selebar layar, tanpa garis pembatas. HP tetap terbagi: kucing di atas, form di bawah */
@media (min-width:760px){
  #login.mode-cat .lm-stage{position:absolute;inset:0}
  #login.mode-cat .lm-side{position:relative;z-index:1;background:transparent}
}
/* 2H · form menyingkir selama cahaya menulis sapaan */
#login.sapa .lm-form{opacity:0;transition:opacity .3s ease .06s}
/* 2J · pilih kayu tongkat */
#login.mode-cat .lm-kyb,#login.mode-cat .lm-kayu,#login.nogl .lm-kyb{display:none}
#login .lm-kyb i{width:19px;height:19px;border-radius:50%;box-shadow:0 0 0 1.7px currentColor;outline:3px solid transparent}
#login .lm-kayu{position:absolute;right:0;top:50px;display:grid;gap:2px;padding:7px;border-radius:20px;background:#17212e;box-shadow:0 14px 34px rgba(0,0,0,.5),inset 0 0 0 1px rgba(230,236,243,.12);min-width:148px}
#login .lm-kayu[hidden]{display:none}
#login .lm-kayu button{display:flex;align-items:center;gap:11px;height:44px;border:0;border-radius:14px;background:transparent;padding:0 14px 0 10px;font-size:14px;color:#cdd7e3;text-align:left}
#login .lm-kayu button:hover{background:rgba(230,236,243,.07)}
#login .lm-kayu button[aria-checked=true]{background:rgba(34,195,181,.17);color:#fff;font-weight:600}
#login .lm-kayu i{width:24px;height:24px;border-radius:50%;flex:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}
@media (max-width:759px){
  #login .lm-tools{left:0;justify-content:flex-end;pointer-events:none}
  #login .lm-tools>*{pointer-events:auto}
  #login .lm-kyb{position:absolute;left:14px;top:46px}
  #login .lm-kayu{left:16px;right:auto;top:92px}
}
"""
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
    return '\n'.join([w('Poppins', 'normal', n, 'poppins-%d.woff2' % n) for n in (400, 500, 600, 700)] + [w('"SKM Simbol"', 'normal', '100 900', 'skm-simbol.woff2'), w('"SKM Mantra"', 'italic', 400, 'fell-mantra.woff2', 'swap'), w('"SKM Sapaan"', 'normal', 400, D / 'huruf' / 'carlito-sapaan.woff2', 'swap')])
JS = ['kucing-tinta.js', 'pentas-tinta.js', 'suara-kucing.js', 'tongkat.js', 'login.js']
def rekaman(): return '\n'.join('<script type="text/plain" data-rek="%s">%s</script>' % (p.stem, b64(p)) for p in sorted((D / 'suara').glob('*.mp3')))
def lama():
    """suara login yang sekarang (v5.13), untuk pembanding di tab Suara"""
    s = (UI / 'login.js').read_text(); a = s.index('const Sfx = (() => {'); z = s.index('\n})();\n', a) + 6
    s = ganti(s[a:z], '[data-rek=', '[data-lama='); s = s.replace("'lumos-suara'", "'skm-mockup-suara-lama'")
    r = (UI / 'rekaman-kucing.html').read_text().replace('data-rek="', 'data-lama="')
    return 'const SfxLama = (() => { const VOL = .7; %s; return Sfx; })();' % s, r[r.index('<script'):]

def halaman():
    G = {p.stem: 'data:image/webp;base64,' + b64(p) for p in sorted((D / 'gambar').glob('*.webp'))}
    versi = re.search(r"VERSI: '([\d.]+)'", (AKAR / 'src' / 'server' / '00_Config.js').read_text())[1]
    jsl, rekl = lama(); mesin = '\n'.join((D / 'src' / f).read_text() for f in JS)
    # tambahan ukuran Code.gs bila login baru dipakai: naskah + rekaman baru menggantikan yang lama
    tambah = round((len(mesin.encode()) + len(rekaman()) - (UI / 'login.js').stat().st_size - (UI / 'rekaman-kucing.html').stat().st_size + (D / 'huruf' / 'carlito-sapaan.woff2').stat().st_size * 4 / 3) / 1024 / 5) * 5
    foto = {k: v for k, v in G.items() if not k.startswith(('lama-', 'rujukan'))}
    js = '\n'.join([(UI / 'icons.js').read_text(), 'const GAMBAR = %s;' % json.dumps(foto), jsl, mesin, (D / 'demo.js').read_text(), (D / 'isi.js').read_text(), ganti((D / 'halaman.js').read_text(), '@VERSI@', versi)])
    assert '</script' not in js
    h = (D / 'halaman.html').read_text()
    for k in ('lama-kucing', 'lama-tongkat', 'rujukan'): h = ganti(h, '@G:%s@' % k, G[k])
    h = ganti(h, '@TAMBAH@', str(tambah))
    h = ganti(h, '/*@GAYA@*/', '\n'.join([font_css(), (D / 'halaman.css').read_text(), wadah(css_login())])); h = ganti(h, '<!--@REKAMAN@-->', rekaman() + '\n' + rekl)
    a, z = h.split('/*@NASKAH@*/'); h = a + js + z
    assert '@G:' not in h; return h, tambah

if __name__ == '__main__':
    k = D / 'keluaran'; k.mkdir(exist_ok=True); js = '\n'.join((D / 'src' / f).read_text() for f in JS)
    bersama = (UI / 'icons.js').read_text()
    (k / 'uji-login.html').write_text('<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}%s\n%s</style><body>%s<script>%s\n%s\n%s</script></body></html>' % (font_css(), css_login(), rekaman(), bersama, js,
      "const Q=new URLSearchParams(location.search);const w=document.createElement('div');document.body.appendChild(w);w.innerHTML=Lumos.html({nama:'Status Kontrak Manager',sub:'Unit Fulfillment',versi:'5.13.0'});window.jawab={ok:false,pesan:'Username atau password salah.'};window.lama=900;Lumos.buka(w.firstElementChild,{mode:Q.get('m')||'tongkat',tenang:Q.get('tenang')==='1',kucing:Q.get('k')||'empat',login:()=>new Promise(r=>setTimeout(()=>r(Object.assign({user:{nama:Q.get('nama')||'omPik'}},window.jawab)),window.lama)),selesai(){window.berhasil=1;}});"))
    print('uji-login.html', (k / 'uji-login.html').stat().st_size // 1024, 'KB')
    h, tambah = halaman(); (D.parent / 'login-baru-rev4.html').write_text(h); print('login-baru-rev4.html', len(h.encode()) // 1024, 'KB · Code.gs +%d KB' % tambah)
