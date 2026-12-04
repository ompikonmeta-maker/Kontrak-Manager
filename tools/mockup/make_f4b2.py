# Mockup F4b.2: gaya "Orbit" dari mockup/f4a3.html + isi tools/mockup/f4b2_body.html
import os, re
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/'
a = open(R + 'mockup/f4a3.html', encoding='utf-8').read()
gaya = re.search(r'<style>.*?</style>', a, re.S).group(0)
head = ('<title>Mockup F4b.2 Arsip dan Kendala</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n'
        '<link rel="preconnect" href="https://fonts.googleapis.com">\n'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap">\n')
body = open(R + 'tools/mockup/f4b2_body.html', encoding='utf-8').read()
open(R + 'mockup/f4b2.html', 'w', encoding='utf-8').write(head + gaya + '\n' + body)
print('ok')
