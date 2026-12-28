#!/usr/bin/env python3
"""Olah gambar kiriman pengguna -> gambar siap pakai + peta gerak (R daun, G rumput, B<128 langit / B>128 air).
Jalankan: python3 mockup/login-piknik3/olah.py   (butuh opencv, numpy)"""
import tanaman
import cv2, numpy as np, json, os, sys
A = os.path.dirname(os.path.abspath(__file__)); W, H = 1344, 756
baca = lambda n: cv2.imread(f'{A}/sumber/{n}.webp')
def isi(polys, el=()):
    m = np.zeros((H, W), np.uint8)
    for p in polys: cv2.fillPoly(m, [np.array(p, np.int32)], 255)
    for x, y, a, b in el: cv2.ellipse(m, (x, y), (a, b), 0, 0, 360, 255, -1)
    return m
dalam = lambda m, a, b: np.clip((cv2.distanceTransform(m, cv2.DIST_L2, 5) - a) / (b - a), 0, 1)
luar = lambda m, a, b: np.clip((cv2.distanceTransform(255 - m, cv2.DIST_L2, 5) - a) / (b - a), 0, 1)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
KOMP = {
 'A': dict(
  daun=[[(0,0),(738,0),(760,55),(735,110),(730,215),(640,232),(585,265),(440,302),(330,300),(250,240),(120,240),(66,305),(0,275)]],
  jauh=[[(1155,470),(1160,380),(1200,335),(1250,332),(1298,390),(1290,440),(1250,475)],[(1035,440),(1070,392),(1112,430),(1090,470)],[(250,400),(300,330),(350,318),(412,380),(395,440),(330,465),(270,440)],[(535,440),(572,400),(605,430),(590,470)],[(0,320),(60,315),(125,350),(120,440),(0,480)]],
  batang=[[(150,240),(120,200),(80,130),(130,150),(165,200),(170,60),(215,60),(225,150),(300,60),(330,100),(265,190),(250,215),(340,190),(400,175),(330,225),(250,270),(228,330),(222,470),(262,585),(180,575),(80,575),(20,540),(110,480),(140,380)]],
  tikar=[[(155,622),(245,600),(238,515),(285,505),(330,515),(385,570),(388,590),(392,535),(425,530),(428,585),(470,580),(515,600),(560,612),(690,634),(610,668),(410,738),(300,690)]],
  air=[[(596,550),(700,524),(800,512),(868,503),(925,507),(893,537),(1000,556),(1100,580),(1200,592),(1344,598),(1344,756),(1235,756),(1190,705),(1090,645),(990,628),(880,636),(820,590),(700,574),(615,562)],[(600,695),(690,684),(760,692),(745,712),(660,716)]],
  batu=[(1105,560,42,14),(1175,574,32,13),(1260,582,45,13)],
  tanah=[[(0,500),(230,500),(300,470),(420,480),(740,482),(900,505),(1344,480),(1344,756),(0,756)]], ufuk=470,
  langit=[[(762,0),(1344,0),(1344,345),(1290,370),(1250,325),(1190,335),(1150,385),(1110,400),(1040,392),(930,415),(780,435),(620,415),(600,395),(550,398),(480,405),(425,400),(400,345),(355,316),(440,304),(600,266),(650,234),(735,222),(740,112),(765,55)]],
  burung=[(840,258,14,9),(872,279,11,7),(658,264,11,7),(700,290,10,6),(711,369,7,5),(765,367,8,5),(777,373,7,5)], alir=(1,.28)),
 'B': dict(
  daun=[[(0,0),(1105,0),(1062,95),(1010,118),(985,205),(925,215),(850,130),(790,150),(805,235),(790,285),(735,262),(700,238),(600,235),(510,215),(480,120),(400,140),(330,230),(130,230),(60,150),(0,150)]],
  jauh=[[(1150,330),(1140,250),(1200,180),(1240,130),(1344,120),(1344,370),(1230,372)],[(0,150),(130,230),(125,330),(0,330)],[(270,240),(480,170),(520,260),(500,300),(330,325),(265,310)],[(560,295),(575,240),(700,240),(850,265),(1000,240),(1190,215),(1140,290),(950,305),(760,312)]],
  batang=[[(125,130),(60,90),(180,90),(200,50),(250,60),(240,110),(330,60),(400,30),(330,110),(480,115),(600,165),(480,135),(330,140),(262,190),(250,300),(290,405),(200,412),(85,405),(125,330)]],
  tikar=[[(168,560),(262,545),(258,478),(328,460),(345,412),(415,412),(430,455),(492,462),(492,515),(500,447),(536,447),(540,512),(600,512),(640,500),(920,592),(860,625),(640,690),(390,736),(320,712),(250,640)]],
  air=[[(715,352),(800,362),(870,368),(950,385),(1060,428),(1150,442),(1250,446),(1344,452),(1344,602),(1250,580),(1160,530),(1060,520),(930,508),(852,470),(862,425),(800,395),(745,372)]],
  batu=[(993,487,58,34),(897,438,32,18),(1102,411,38,20),(867,452,21,12),(785,382,16,8),(1132,437,18,9),(830,380,14,6),(1262,430,18,12),(1310,436,34,12)],
  tanah=[[(0,340),(90,340),(300,335),(560,335),(720,350),(1344,330),(1344,756),(0,756)]], ufuk=320,
  langit=[[(1112,0),(1344,0),(1344,112),(1240,122),(1195,175),(1190,205),(1100,212),(1040,212),(930,232),(860,245),(812,250),(815,235),(798,155),(850,140),(920,222),(992,212),(1015,122),(1066,100)]],
  burung=[(858,228,13,13)], alir=(1,.30))}
import copy; C = copy.deepcopy(KOMP['B']); KOMP['C'] = C
C.update(
  # hanya daun pohon DEPAN; pohon belakang di bawah dan di sela dahan tidak ikut
  daun=[[(0,0),(285,0),(285,60),(255,118),(205,150),(172,165),(176,200),(145,206),(128,190),(112,220),(48,212),(0,188)],[(285,0),(610,0),(560,52),(490,62),(440,92),(400,96),(300,110),(285,60)],
   [(560,116),(640,98),(690,108),(700,140),(790,165),(808,215),(800,290),(738,266),(700,244),(655,250),(604,214),(560,170)],[(560,52),(600,0),(1095,0),(1064,60),(1062,120),(1010,156),(990,218),(930,218),(850,170),(790,175),(700,120),(640,98),(590,100)]],
  jauh=[[(1160,340),(1150,230),(1240,130),(1344,130),(1344,350),(1260,360)],[(0,210),(190,210),(180,330),(0,350)],[(380,260),(620,250),(640,300),(560,350),(400,330)],[(560,300),(660,250),(850,265),(1000,240),(1190,215),(1140,300),(950,305),(760,312)]],
  batang=[[(240,170),(180,130),(40,70),(170,100),(200,60),(300,0),(390,0),(390,90),(520,60),(560,90),(420,190),(350,260),(330,400),(350,470),(270,480),(150,520),(80,490),(190,430),(235,300)]],
  tikar=[[(168,560),(265,545),(258,478),(328,468),(345,410),(415,410),(430,455),(492,462),(492,515),(500,445),(536,445),(540,512),(600,502),(700,520),(925,592),(860,625),(640,690),(390,736),(320,712),(250,640)]],
  air=[[(712,358),(780,365),(850,378),(915,378),(1000,382),(1010,400),(975,418),(1060,432),(1130,460),(1240,466),(1344,472),(1344,545),(1250,520),(1160,512),(1060,512),(930,500),(852,470),(862,425),(800,398),(745,374)]],
  batu=[(993,487,58,32),(897,440,32,19),(867,452,21,12),(1155,440,45,24),(1203,455,24,12),(1230,446,26,14),(1097,452,18,9),(785,382,16,8),(948,415,20,8),(1290,450,40,10)],
  burung=[(857,227,12,10),(1040,167,26,17)],
  hinggap=[(430,163,30,22),(494,147,24,18),(711,81,24,19),(732,134,21,15)])
KOMP['A']['hinggap'] = [(323,190,16,15),(370,189,16,14)]
KOMP['S'] = KOMP['A']   # senja: susunannya sama dengan hujan, bunganya berbeda
# bunga yang tangkainya ikut bergoyang: (x, y, jari-jari, [elips kepala], [tangkai dari kepala ke pangkal], tebal tangkai)
BUNGA = {'C': [
  (141,567,28,[(141,567,25,25)],[(136,586),(129,612),(123,640),(119,672),(119,712)],6), (171.8,618,24,[(171.8,618,22,21)],[(166,634),(156,656),(149,676),(142,698)],6),
  (87.7,606,21,[(87,606,19,15)],[(87,620),(87,645),(82,672),(79,700)],5), (39,606,12,[(38,606,10,9)],[(39,615),(46,642),(57,662)],5),
  (57,559,25,[(48,554,10,7),(70,566,7,7)],[(49,561),(54,592),(60,620),(64,645)],5), (223.2,653.4,23,[],[(219,667),(211,698),(204,738)],6), (183.6,697,26,[],[(180,717),(178,750)],6),
  (254,708,11,[(253,708,9,10)],[(251,718),(238,750)],4), (62,677,14,[(63,677,12,10)],[(61,690),(70,712),(78,738)],5), (143,634,15,[(143,633,10,13)],[(134,645),(131,672),(126,702)],5),
  (1241,584.5,23,[(1241,584.5,20,19)],[(1237,599),(1233,618),(1231,640)],5), (972,621,14,[(972,621,12,8)],[(976,629),(983,660),(990,692)],4), (1009,620,14,[(1009,620,12,8)],[(1005,628),(997,660),(995,694)],4),
  (875,683,12,[(875,683,10,7)],[(879,689),(887,704),(900,718)],4), (909,675,13,[(909,675,11,7)],[(909,681),(909,704)],4), (943,621,10,[(943,621,8,7)],None,0), (927,646,11,[(927,645,10,8)],None,0),
  (1043,667,18,[],[(1047,680),(1055,696),(1060,714)],5), (1158,628,34,[(1153,606,7,11),(1165,618,10,11),(1148,636,11,10),(1168,645,10,12),(1160,632,6,24)],[(1161,655),(1163,692)],5), (1077,658,20,[(1066,646,7,8),(1076,658,10,10),(1086,670,9,9)],[(1089,676),(1096,706)],5),
  (1136.5,696,16,[],[(1141,709),(1149,738)],5), (1080,596,14,[(1079,596,8,10)],[(1080,592),(1090,616),(1102,645),(1113,668),(1116,694),(1112,722)],13), (1256,709,12,[(1256,709,9,6)],None,0), (1287,688,10,[(1287,688,4,8)],None,0), (1178,574,14,[(1177,574,8,11)],[(1177,572),(1194,600),(1206,632),(1220,678),(1229,724)],13)],
 'S': [(786,711,17,[(786,711,14,10)],None,0), (805,682,7,[(805,682,4,4)],None,0), (743,707,6,[(743,707,4,4)],None,0)],
 'A': [(x,y,r+3,[(x,y,r,r*.85)],None,0) for x,y,r in ((25,598,5),(48,595,7),(104,595,6),(27,660,7),(105,661,8),(118,655,9),(135,652,11),(147,663,5),(165,709,13),(325,720,11))]}
def peta(k, nama):
    c = KOMP[k]; tb = isi(c['batang']); d = dalam(isi(c['daun']), 0, 46) * luar(tb, 2, 60)
    j = dalam(isi(c['jauh']), 0, 16) * .34 * luar(tb, 4, 30) * luar(isi(c['tikar']), 4, 16)
    air = isi(c['air']); bt = isi([], c['batu']); w = dalam(cv2.bitwise_and(air, 255 - bt), 1, 11)
    r = dalam(isi(c['tanah']), 0, 4) * luar(isi(c['tikar']), 0, 2) * luar(air, 0, 2) * luar(bt, 0, 3) * luar(tb, 0, 5)
    s = dalam(isi(c['langit'], ()), 5, 26)
    b = 128 + 127 * w * (s < .01) - 127 * s; m = np.dstack([b, 255 * r, 255 * np.maximum(d, j)])
    m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.6); m = cv2.resize(m, (448, 252), interpolation=cv2.INTER_AREA).round().clip(0, 255).astype(np.uint8)
    cv2.imwrite(f'{A}/hasil/peta-{nama}.webp', m, [cv2.IMWRITE_WEBP_QUALITY, 101]); return m
def bersih(im, k):   # burung terbang yang beku dihapus; nanti digambar ulang supaya benar-benar terbang
    m = isi([], KOMP[k]['burung']); return cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA)
def lembut(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def warna(rgb): return np.array(rgb[::-1], np.float32)
def langit_nyata(im):
    f = im.astype(np.float32) / 255; b, g, r = cv2.split(f); v = f.max(2); s = (v - f.min(2)) / (v + 1e-6)
    m = (lembut(.46, .62, v) * lembut(-.11, -.05, b - g) * (yy < 262) * (xx > 440)).astype(np.float32); m = cv2.GaussianBlur(m, (0, 0), .7)
    lum = f @ np.array([.114, .587, .299], np.float32); hal = cv2.GaussianBlur(lum * m, (0, 0), 7) / (cv2.GaussianBlur(m, (0, 0), 7) + 1e-3)   # haluskan kotak-kotak kompresi di langit
    return m[..., None], f, hal[..., None]
def nyata_senja(im):
    m, f, LS = langit_nyata(im); y = (yy / H)[..., None]; lum = f @ np.array([.114, .587, .299], np.float32); L = lum[..., None]
    grad = np.zeros((H, W, 3), np.float32); st = [(0, (.29, .23, .47)), (.10, (.52, .34, .53)), (.20, (.80, .47, .48)), (.29, (1, .62, .36)), (.36, (1, .78, .46)), (1, (1, .78, .46))]
    for i in range(3): grad[..., i] = np.interp(yy / H, [p for p, _ in st], [c[2 - i] for _, c in st])
    awan = np.clip((LS - .74) * 2.4 + .5, 0, 1); lg = grad * (.74 + .36 * awan) + warna((.30, .10, .04)) * awan * lembut(.05, .3, y) * .5
    # tanah: gelap ungu di bayang, jingga di terang, cahaya datang dari ufuk kanan
    t = f * (.42 + .30 * L) * warna((1.22, .82, .72)) + warna((.055, .03, .085)) * (1 - L); hl = np.clip(L - .45, 0, 1); t = t + hl * warna((.62, .30, .06)) * .8
    d = np.exp(-(((xx - 960) / 560) ** 2 + ((yy - 285) / 170) ** 2))[..., None]; t = t * (1 + .75 * d) + d * warna((.20, .085, .015))
    k = KOMP['B']; w = cv2.GaussianBlur((isi(k['air']) & ~isi([], k['batu'])).astype(np.float32) / 255, (0, 0), 3)[..., None]; pant = np.interp(yy / H, [.45, .60, .80], [1, .75, .35])[..., None]; t = t * (1 - w * .25) + w * lembut(.30, .78, L) * pant * warna((1, .52, .30)) * .62
    o = t * (1 - m) + lg * m; gl = cv2.GaussianBlur(np.clip(o - .62, 0, 1), (0, 0), 22); return np.clip(o + gl * .55, 0, 1)
def nyata_hujan(im):
    m, f, LS = langit_nyata(im); L = (f @ np.array([.114, .587, .299], np.float32))[..., None]; aw = np.clip((LS - .74) * 2.6 + .45, 0, 1); g = np.interp(yy / H, [0, .2, .34, 1], [.47, .62, .80, .80])[..., None]
    lg = g * (.66 + .52 * aw) * warna((.90, .98, 1.08)); t = L + (f - L) * .74; t = t * .76 * warna((.93, 1.0, 1.02)); t = t + np.clip(L - .52, 0, 1) ** 1.2 * .55 * warna((.9, 1, 1.08))
    kab = (np.exp(-((yy - 262) / 62) ** 2) * .50 * (1 - .75 * dalam(isi(KOMP['B']['daun']), 0, 20)) * (1 - .9 * cv2.GaussianBlur((isi(KOMP['B']['batang']) > 0).astype(np.float32), (0, 0), 7)))[..., None]; o = t * (1 - m) + lg * m; return np.clip(o * (1 - kab) + kab * warna((.60, .67, .71)), 0, 1)
S = dict(k=('kartun', {}), n=('nyata', {}))
def simpan(n, im): cv2.imwrite(f'{A}/hasil/{n}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 84])
n97 = bersih(baca('nyata-cerah'), 'B')
G = {'kartun-cerah': bersih(baca('kartun-cerah'), 'C'), 'kartun-senja': cv2.inpaint(bersih(baca('kartun-senja'), 'A'), isi([], [(116,650,13,13),(49,602,8,8),(135,585,11,11),(171,581,13,13)]), 5, cv2.INPAINT_TELEA), 'kartun-hujan': bersih(baca('kartun-hujan'), 'A'), 'nyata-cerah': n97,
     'nyata-senja': (nyata_senja(n97) * 255).round().astype(np.uint8), 'nyata-hujan': (nyata_hujan(n97) * 255).round().astype(np.uint8)}
for n, im in G.items(): simpan(n, im)
P = {k: peta(k, k) for k in 'ABC'}; P['S'] = P['A']
json.dump({k: dict(batang=KOMP[k]['batang'], alir=KOMP[k]['alir'], burung=[b[:3] for b in KOMP[k]['burung']]) for k in 'ABC'}, open(f'{A}/hasil/komposisi.json', 'w'))
if len(sys.argv) > 1:
    o = []
    for n, k in (('kartun-hujan', 'A'), ('kartun-cerah', 'C'), ('nyata-cerah', 'B')):
        m = cv2.resize(P[k], (W, H)).astype(np.float32); b = m[..., 0]; c = np.dstack([np.abs(b - 128) * 2 * (b > 128) + np.abs(b - 128) * 2 * (b < 128) * .6, m[..., 1] + (128 - b).clip(0) * 2, m[..., 2]]).clip(0, 255); o.append((G[n] * .5 + c * .5).astype(np.uint8))
    cv2.imwrite(sys.argv[1] + '/peta.png', cv2.resize(np.vstack(o), (W * 2 // 3, H * 2)))
    cv2.imwrite(sys.argv[1] + '/nyata.png', cv2.resize(np.vstack([G['nyata-senja'], G['nyata-hujan']]), (1100, 1238)))
# ===== rev 5: helai rumput & daun digambar satu-satu di atas gambar yang diam. Rumput hanya hidup di bawah garis ZONA =====
# topeng-<komp>: R = tajuk pohon utama, G = kepala bunga, B = seberapa jauh dari tepi rumput. bawah-<gambar>: tanah tanpa bunga; di luar rumput diisi warna rumput terdekat
ZONA = 583
def topeng(k, im):
    c = KOMP[k]; f = im.astype(np.float32) / 255; b, g, r = cv2.split(cv2.GaussianBlur(f, (0, 0), .6)); v = f.max(2)
    hijau = np.minimum(lembut(-.012, .018, g - r + .055 * lembut(.35, .7, v)), lembut(.004, .035, g - b))
    d = cv2.GaussianBlur((hijau * dalam(isi(c['daun']), 0, 5) * luar(isi([], c.get('hinggap', ())), 0, 5)).astype(np.float32), (0, 0), .8)
    if k == 'S': d = D['A'][0]   # daun senja tidak hijau: pakai peta daun gambar hujan, susunannya sama
    gr = cv2.resize(P[k], (W, H))[..., 1]; rum = (gr > 60) & (yy > ZONA + 6); lab = cv2.cvtColor(f, cv2.COLOR_BGR2LAB); lk = cv2.GaussianBlur(lab, (0, 0), 16)
    put = (lab[..., 0] > 66) & (np.abs(lab[..., 2]) < 26) & (lab[..., 0] - lk[..., 0] > 17); kun = (r > .72) & (r - b > .42) & (r - g > .03) & (lab[..., 0] > 58) & (lab[..., 2] - lk[..., 2] > 17); ung = (lab[..., 1] > 6) & (lab[..., 2] < 6) & (v > .35)
    if k in 'AS': kun &= False; ung &= False
    if k == 'S': put &= False
    m = ((put | kun | ung) & rum).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); n, lb, st, ce = cv2.connectedComponentsWithStats(m)
    G2 = np.zeros((H, W), np.uint8); L = []
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if a < 34 or w > 90 or h > 90 or a / (w * h) < .28 or not .45 < w / h < 2.1 or y + h > H - 4: continue
        G2[lb == i] = 255
        if any(np.hypot(ce[i][0] - z[0], ce[i][1] - z[1]) < z[2] for z in BUNGA.get(k, ())): continue
        L.append([round(float(ce[i][0]), 1), round(float(ce[i][1]), 1), int(max(w, h) / 2 + 3), int(y + h)])
    G2 = cv2.GaussianBlur(cv2.dilate(G2, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))), (0, 0), .8); TG = np.zeros((H, W), np.uint8)
    for x, y, r, el, tk, tb in BUNGA.get(k, ()):
        m = np.zeros((H, W), np.uint8); p = [round(x, 1), round(y, 1), int(r), int(y + r)]
        for a in el: cv2.ellipse(m, (int(a[0] * 16), int(a[1] * 16)), (int(a[2] * 16), int(a[3] * 16)), 0, 0, 360, 255, -1, cv2.LINE_AA, 4)
        if tk:
            t = np.zeros((H, W), np.uint8); cv2.polylines(t, [np.int32(np.array(tk) * 16)], False, 255, tb, cv2.LINE_AA, 4); TG = np.maximum(TG, cv2.GaussianBlur((t * np.clip((tk[-1][1] - yy) / 16, 0, 1)).astype(np.uint8), (0, 0), .9)); p += [tk[-1][0], tk[-1][1], tb / 2 + 6]
        G2 = np.maximum(G2, cv2.GaussianBlur(m, (0, 0), .9)); L.append(p)
    tm, TN = tanaman.buat(k, im, G2); TG = np.maximum(TG, tm)
    jr = dalam((gr > 110).astype(np.uint8) * 255, 3, 48) * lembut(ZONA + 4, ZONA + 72, yy); jr = cv2.GaussianBlur(jr.astype(np.float32), (0, 0), 6)
    q = lambda a: (255 * a).round().clip(0, 255).astype(np.uint8)
    cv2.imwrite(f'{A}/hasil/topeng-{k}.webp', np.dstack([q(jr), G2, np.where(yy > 400, TG, q(d))]), [cv2.IMWRITE_WEBP_QUALITY, 90]); return d, np.maximum(G2, TG), L, TN, tm
def bawah(n, k, bunga, tm):
    # tikar/air di dekat bunga diganti warna rumput dulu, supaya bekas tempat bunga tidak ikut warna merah
    im = G[n]; lb = cv2.dilate((bunga > 8).astype(np.uint8), np.ones((7, 7), np.uint8)); rm = cv2.erode((cv2.resize(P[k], (W, H))[..., 1] > 150).astype(np.uint8), np.ones((5, 5), np.uint8)) * (1 - lb) * (yy > KOMP[k]['ufuk'] + 40); rm = rm.astype(np.float32); a0, a1 = 0, 0
    for sg, w in ((5, 1), (16, .02), (60, .0005)): a0 = a0 + w * cv2.GaussianBlur(im.astype(np.float32) * rm[..., None], (0, 0), sg); a1 = a1 + w * cv2.GaussianBlur(rm, (0, 0), sg)
    im = np.where((rm > 0)[..., None] | (lb > 0)[..., None], im, a0 / (a1[..., None] + 1e-7)).clip(0, 255).astype(np.uint8); ru = cv2.inpaint(im, lb, 5, cv2.INPAINT_TELEA).astype(np.float32)
    ada = (cv2.erode((cv2.resize(P[k], (W, H))[..., 1] > 150).astype(np.uint8), np.ones((7, 7), np.uint8)) * (yy > KOMP[k]['ufuk'] + 40)).astype(np.float32); num, den = 0, 0
    for sg, w in ((7, 1), (24, .02), (90, .0005)): num = num + w * cv2.GaussianBlur(ru * ada[..., None], (0, 0), sg); den = den + w * cv2.GaussianBlur(ada, (0, 0), sg)
    t = cv2.GaussianBlur(ada, (0, 0), 1.2)[..., None]; fl = cv2.dilate(lb, np.ones((5, 5), np.uint8))[..., None] > 0; o = np.where(fl, ru, ru * t + num / (den[..., None] + 1e-7) * (1 - t))
    # di balik daun yang menjulang di atas air atau tikar: pakai air atau tikarnya, bukan warna rumput
    tl = cv2.dilate((tm > 8).astype(np.uint8), np.ones((5, 5), np.uint8)); la = cv2.inpaint(G[n], tl, 4, cv2.INPAINT_TELEA).astype(np.float32); ba = cv2.GaussianBlur((tl * (cv2.resize(P[k], (W, H))[..., 1] < 120)).astype(np.float32), (0, 0), 1.5)[..., None]; o = o * (1 - ba) + la * ba
    cv2.imwrite(f'{A}/hasil/bawah-{n}.webp', cv2.resize(o.clip(0, 255).astype(np.uint8), (W // 2, H // 2), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 78]); return o
D = {'A': topeng('A', G['kartun-hujan']), 'B': topeng('B', G['nyata-cerah']), 'C': topeng('C', G['kartun-cerah'])}; D['S'] = topeng('S', G['kartun-senja'])
KM = {'kartun-cerah': 'C', 'kartun-senja': 'S', 'kartun-hujan': 'A', 'nyata-cerah': 'B', 'nyata-senja': 'B', 'nyata-hujan': 'B'}
BW = {n: bawah(n, k, D[k][1], D[k][4]) for n, k in KM.items()}
json.dump({k: dict(batang=KOMP[k]['batang'], alir=KOMP[k]['alir'], ufuk=KOMP[k]['ufuk'], bunga=D[k][2], tanaman=D[k][3]) for k in 'ABCS'}, open(f'{A}/hasil/komposisi.json', 'w'))
if len(sys.argv) > 1:
    v = []
    for n, k in (('kartun-hujan', 'A'), ('kartun-cerah', 'C'), ('nyata-cerah', 'B')):
        m = G[n].astype(np.float32) * .45; m[..., 2] += D[k][0] * 140; m[..., 0] += D[k][1] * .8 + cv2.imread(f'{A}/hasil/topeng-{k}.webp')[..., 0] * .6; m[..., 1] += D[k][1] * .8; v.append(np.hstack([m.clip(0, 255).astype(np.uint8), BW[n].clip(0, 255).astype(np.uint8)])); print(k, 'bunga', len(D[k][2]))
    cv2.imwrite(sys.argv[1] + '/topeng.png', cv2.resize(np.vstack(v), (1900, 1602)))
