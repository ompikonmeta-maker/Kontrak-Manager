#!/usr/bin/env python3
"""python3 mockup/login-piknik/rakit.py -> mockup/login-piknik-rev1.html (satu berkas)"""
import base64, pathlib, re
D = pathlib.Path(__file__).resolve().parent; UI = D.parent.parent / 'src' / 'ui'
s = (D / 'halaman.html').read_text()
s = s.replace('/*FONT*/', '\n'.join('@font-face{font-family:Poppins;font-weight:%d;font-display:swap;src:url(data:font/woff2;base64,%s) format("woff2")}' % (w, base64.b64encode((UI / 'fonts' / f'poppins-{w}.woff2').read_bytes()).decode()) for w in (400, 500, 600, 700)))
svg = (UI / 'logo-isi.svg').read_text().replace('width="100" height="100"', 'aria-hidden="true"').replace('stroke="#0F2A4A"', 'stroke="var(--logo)"').replace('<polygon points="100,50 80,61 100,72" fill="#fff"/>', '')
n = [0]
def logo(m):
    n[0] += 1; g = svg.replace('isiclip', f'lg{n[0]}'); return g.replace('<svg ', '<svg width="54" height="54" style="--logo:#0F2A4A" ') if m.group(1) else g
s = re.sub(r'<!--LOGO(2?)-->', logo, s)
s = s.replace('/*JS*/', '\n'.join((D / f).read_text() for f in ('burung.js', 'suara-burung.js', 'pentas-piknik.js')))
(D.parent / 'login-piknik-rev1.html').write_text(s); print(len(s))
