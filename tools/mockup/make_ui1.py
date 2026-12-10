# Mockup UI rev 1: rombak tampilan (gaya dari docs/UI-REFERENSI-HANDOFF.md + logo "isi"), font Poppins ditanam base64.
import os, base64
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/'
body = open(R + 'tools/mockup/ui1_body.html', encoding='utf-8').read()
for w in ('400', '500', '600', '700'):
    b64 = base64.b64encode(open(R + 'src/ui/fonts/poppins-%s.woff2' % w, 'rb').read()).decode()
    body = body.replace('/*F%s*/' % w, b64)
head = ('<title>Mockup UI SKM</title>\n'
        '<meta name="claude:search" content="Interactive mockup of a redesigned contract-status web app: loading screen with a liquid-fill logo, login page with geometric cats that react to typing, a collapsible pill sidebar that expands on hover and can be pinned, a dashboard with KPI cards, hatched bar chart and aging donut, a dense contract table with filters and pagination, a contract detail drawer and a report page. Light and dark themes, numbered section labels for review.">\n'
        '<meta name="claude:viewport-fit-sides" content="cover">\n')
open(R + 'mockup/ui1.html', 'w', encoding='utf-8').write(head + body)
print('ok', len(head + body) // 1024, 'KB')
