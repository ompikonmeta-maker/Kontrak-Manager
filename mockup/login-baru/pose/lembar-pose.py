# Lembar contoh semua pose (untuk dilihat mata): python lembar-pose.py keluar.png
import glob, os, sys
from PIL import Image, ImageDraw
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'keluaran', 'pose'); f = sorted(glob.glob(D + '/*-[0-9].png')); W, H, N = 230, 250, 8
O = Image.new('RGB', (N * W, -(-len(f) // N) * H), 'white'); d = ImageDraw.Draw(O)
for i, x in enumerate(f):
    a = Image.open(x).convert('RGBA'); k = min(W / a.width, (H - 18) / a.height); a = a.resize((round(a.width * k), round(a.height * k)), Image.LANCZOS); X, Y = i % N * W, i // N * H
    g = (i + i // N) % 2; d.rectangle([X, Y, X + W, Y + H], fill=(29, 38, 64) if g else (255, 255, 255)); O.paste(a, (X, Y + 18), a); d.text((X + 4, Y + 3), os.path.basename(x)[:-4], fill='white' if g else 'black')
O.save(sys.argv[1]); print(len(f), O.size)
