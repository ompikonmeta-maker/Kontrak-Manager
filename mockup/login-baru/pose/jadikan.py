# keluaran/pose/*.png → pose/<rangkai>.webp (deretan gambar) + pose/pose.json. python jadikan.py  (perlu Pillow)
import glob, json, os
from PIL import Image
S = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(S, '..', 'keluaran', 'pose')
# nama rangkaian: (lebar satu gambar dalam piksel, mutu, [pose …])
R = {
    'tosca-lompat': (150, 74, ['tosca-lompat-%d' % i for i in range(6)]),
    'tosca': (220, 76, ['tosca-duduk-0', 'tosca-senang-0', 'tosca-bingung-0']),
    'kuning': (260, 76, ['kuning-tidur-0', 'kuning-tidur2-0', 'kuning-bangun-0']),
    'oren': (300, 76, ['oren-lihat-0', 'oren-raih-0', 'oren-bangga-0']),
    'biru': (230, 76, ['biru-intip-0', 'biru-angkat-0', 'biru-cap-0', 'biru-puas-0']),
    'biru-tunjuk': (230, 76, ['biru-tunjuk-0', 'biru-tunjuk2-0']),
}
info, total = {}, 0
for nama, (w, q, daftar) in R.items():
    g = [Image.open(os.path.join(D, x + '.png')).convert('RGBA') for x in daftar]; h = round(g[0].height * w / g[0].width)
    O = Image.new('RGBA', (w * len(g), h))
    for i, a in enumerate(g):
        # kecilkan dengan alpha premultiplied supaya tepi bulu tidak bergaris gelap/terang
        a = a.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA'); O.paste(a, (i * w, 0))
    f = os.path.join(S, nama + '.webp'); O.save(f, 'WEBP', quality=q, alpha_quality=70, method=6, exact=False); b = os.path.getsize(f); total += b
    info[nama] = {'n': len(g), 'w': w, 'h': h}; print(f'{nama:14} {len(g)} gambar {w}x{h}  {b/1024:.0f} KB')
json.dump(info, open(os.path.join(S, 'pose.json'), 'w'), indent=0); print('jumlah', round(total / 1024), 'KB')
