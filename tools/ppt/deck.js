// PPT pengenalan SKM. node deck.js <folder rekaman> <keluaran.pptx> → deck dasar + gerak.json (disuntik gerak.py)
const P = require('pptxgenjs'), fs = require('fs'), path = require('path'), sharp = require('sharp');
const { KASUS } = require('./kasus'), MENU = require('./menu');
const [, , SRC, OUT] = process.argv, SKILL = process.env.PPTX_SKILL, { applyTheme } = require(SKILL + '/scripts/apply_theme.js');
const THEME = { name: 'SKM', headFontFace: 'Calibri', bodyFontFace: 'Calibri', colors: { dk1: '16302F', lt1: 'FFFFFF', dk2: '123B3F', lt2: 'EEF4F4', accent1: '155E63', accent2: 'C94127', accent3: '1F7A4D', accent4: 'A86400', accent5: 'D3E6E6', accent6: '55696A', hlink: '155E63', folHlink: '55696A' } };
const pres = new P(), C = pres.SchemeColor, R = pres.ShapeType; pres.layout = 'LAYOUT_WIDE'; pres.title = 'Mengenal SKM'; pres.theme = { headFontFace: 'Calibri', bodyFontFace: 'Calibri' };
const T = C.text1, W = C.background1, G = C.text2, S = C.background2, A = C.accent1, M = C.accent2, H = C.accent3, K = C.accent4, L = C.accent5, X = C.accent6;
const jud = o => ({ placeholder: { options: Object.assign({ name: 'title', type: 'title', x: .5, y: .32, w: 12.33, h: .72, fontSize: 36, bold: true, color: G, align: 'left', valign: 'middle', margin: 0 }, o), text: '' } });
const kaki = [{ text: { text: 'SKM · semua data di gambar adalah contoh', options: { x: .5, y: 7.03, w: 8, h: .28, fontSize: 10, color: X, margin: 0 } } }];
const no = c => ({ x: 12.23, y: 7.03, w: .6, h: .28, fontSize: 10, color: c, align: 'right' });
pres.defineSlideMaster({ title: 'ISI', background: { color: W }, objects: [jud()].concat(kaki), slideNumber: no(X) });
pres.defineSlideMaster({ title: 'BAB', background: { color: G }, objects: [jud({ x: .9, y: 2.75, w: 7, h: 1.1, fontSize: 48, color: W }), { placeholder: { options: { name: 'body', type: 'body', x: .9, y: 3.95, w: 6.2, h: 1.2, fontSize: 20, color: L, margin: 0, valign: 'top' }, text: '' } }], slideNumber: no(L) });
pres.defineSlideMaster({ title: 'SAMPUL', background: { color: G }, objects: [jud({ x: 7.35, y: 2.35, w: 5.5, h: 1.5, fontSize: 54, color: W, valign: 'bottom' }), { placeholder: { options: { name: 'body', type: 'body', x: 7.35, y: 4.0, w: 5.3, h: 1.6, fontSize: 20, color: L, margin: 0, valign: 'top' }, text: '' } }] });
let sek, n = 0, u = 0; const gerak = {}, TMP = OUT + '.img'; fs.mkdirSync(TMP, { recursive: true });
const sec = t => { sek = t; pres.addSection({ title: t }); };
const sl = (m, judul, cat) => { const s = pres.addSlide({ masterName: m, sectionTitle: sek }); n++; s.no = n; if (judul) s.addText(judul, { placeholder: 'title' }); s.addNotes(cat || ''); return s; };
const nm = p => p + ' ' + (++u);
const tx = (s, t, o) => { const q = Object.assign({ isTextBox: true, margin: 0, fontSize: 14, color: T, valign: 'top' }, o); q.objectName = q.objectName || nm('Teks'); s.addText(t, q); return q.objectName; };
const kotak = (s, o, sh) => { const q = Object.assign({ objectName: nm('Bidang') }, o); s.addShape(sh || R.roundRect, q); return q.objectName; };
const kartu = (s, x, y, w, h, c) => kotak(s, { x, y, w, h, rectRadius: .1, fill: { color: c || S } });
const bul = (s, t, x, y, d, c, o) => tx(s, String(t), Object.assign({ isTextBox: false, shape: R.ellipse, x, y, w: d, h: d, fill: { color: c || A }, color: W, bold: true, align: 'center', valign: 'middle', fontSize: Math.round(d * 34), objectName: nm('Nomor') }, o));
async function img(f, o = {}) { const k = path.basename(f, '.jpg') + (o.crop ? '-' + o.crop.map(Math.round).join('_') : '') + (o.w ? 'w' + o.w : '') + '.jpg', q = path.join(TMP, k); if (!fs.existsSync(q)) { let z = sharp(f); if (o.crop) { const [l, t, w, h] = o.crop.map(v => Math.round(v * 2)); z = z.extract({ left: l, top: t, width: w, height: h }); } await z.resize({ width: o.w || 1760, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toFile(q); } return q; }
const pic = (s, f, x, y, w, h, alt, name, bingkai) => { const q = name || nm('Gambar'); s.addImage(Object.assign({ path: f, x, y, w, h, altText: alt, objectName: q }, bingkai ? { shadow: { type: 'outer', color: '000000', opacity: .28, blur: 8, offset: 2, angle: 90 } } : {})); return q; };
const F = (d, i) => `${SRC}/${d}/${i}.jpg`;
const bab = async (j, d, f, cat) => { const s = sl('BAB', j, cat); s.addText(d, { placeholder: 'body' }); pic(s, await img(f, { w: 1500 }), 7.2, 2.1, 5.63, 3.167, 'Cuplikan layar ' + j); return s; };
/** Slide menu: gambar + nomor penunjuk + penjelasan. Nomor muncul satu per satu sendiri. */
async function menu(id, judul, cat, ekstra) {
  const d = JSON.parse(fs.readFileSync(`${SRC}/m/${id}.json`)).filter(z => z.b), s = sl('ISI', judul, cat), x0 = .5, y0 = 1.35, w = 8.85, h = w * .5625, sk = w / 1280;
  kotak(s, { x: x0 - .02, y: y0 - .02, w: w + .04, h: h + .04, fill: { color: X } }, R.rect); pic(s, await img(F('m', id)), x0, y0, w, h, 'Layar SKM: ' + judul);
  const ef = [], py = 5.35 / Math.max(d.length, 4);
  d.forEach((z, i) => { let bx = x0 + z.b.x * sk - .3, by = y0 + (z.b.y + Math.min(z.b.height, 40) / 2) * sk - .16; bx = Math.max(x0 + .03, bx); by = Math.max(y0 + .02, by);
    const a = bul(s, i + 1, bx, by, .32, M, { line: { color: W, width: 1.5 } }), y = y0 + i * py; const b = bul(s, i + 1, 9.65, y + .02, .36, M);
    const c = tx(s, [{ text: z.j, options: { bold: true, fontSize: 16, color: G, breakLine: true } }, { text: z.k, options: { fontSize: 14, color: T } }], { x: 10.12, y, w: 2.75, h: py - .08 });
    ef.push({ n: a, e: 'masuk', g: 'zoom', d: 300 + i * 650, t: 350 }, { n: b, e: 'masuk', g: 'fade', d: 300 + i * 650, t: 300 }, { n: c, e: 'masuk', g: 'fade', d: 400 + i * 650, t: 350 }); });
  gerak[s.no] = { auto: true, klik: [ef] }; if (ekstra) tx(s, ekstra, { x: x0, y: 6.45, w, h: .45, fontSize: 14, color: X, valign: 'middle' }); return s;
}
/** Slide beberapa gambar berdampingan dengan keterangan. */
async function galeri(judul, cat, items, o = {}) {
  const s = sl('ISI', judul, cat), k = o.kol || items.length, rw = Math.ceil(items.length / k), gp = .35, w = (12.33 - gp * (k - 1)) / k, ef = [];
  const ih = o.ih || w * .5625, bh = o.bh || (5.55 / rw);
  for (const [i, z] of items.entries()) { const x = .5 + (i % k) * (w + gp), y = 1.35 + Math.floor(i / k) * bh, wi = o.iw || w; const g = pic(s, await img(z.f, { crop: z.crop, w: 1300 }), x, y, wi, ih, z.j, null, true);
    const tdi = o.samping ? { x: x + wi + .2, y, w: w - wi - .2, h: ih } : { x, y: y + ih + .22, w, h: bh - ih - .3 }, fz = o.samping ? [18, 14] : [22, 18];
    const c = tx(s, [{ text: z.j, options: { bold: true, fontSize: fz[0], color: G, breakLine: true } }, { text: z.k, options: { fontSize: fz[1], color: T } }], tdi);
    ef.push({ n: g, e: 'masuk', g: 'fade', d: 200 + i * 500, t: 450 }, { n: c, e: 'masuk', g: 'fade', d: 350 + i * 500, t: 400 }); }
  gerak[s.no] = { auto: true, klik: [ef] }; return s;
}
/** Slide simulasi: layar di kiri, langkah di kanan. Klik = kursor bergerak, menekan, layar berganti, hasil disorot. */
let kursor;
async function simulasi(k, nomor) {
  const d = JSON.parse(fs.readFileSync(`${SRC}/k/${k.id}.json`)), LL = d.langkah, X0 = .5, Y0 = 1.72, w = 8.95, h = w * .5625, sk = w / 1280, SW = 13.333, SH = 7.5;
  const cat = `CONTOH KASUS ${nomor}: ${k.judul}\n\nCerita: ${k.cerita}\n\nCara main: tekan spasi atau klik untuk tiap langkah (${LL.length} klik). Tunggu gambar berhenti sebelum bicara.\n\n` + LL.map((l, i) => `${i + 1}. ${l.t}`).join('\n') + `\n\nTutup dengan: ${k.hasil}`;
  const s = sl('ISI', `${nomor}. ${k.judul}`, cat);
  tx(s, k.cerita, { x: .5, y: 1.08, w: 12.33, h: .42, fontSize: 18, color: X, valign: 'middle' });
  kotak(s, { x: X0 - .02, y: Y0 - .02, w: w + .04, h: h + .04, fill: { color: X } }, R.rect);
  pic(s, await img(F('k', `${k.id}-0`)), X0, Y0, w, h, 'Layar awal: ' + k.judul, 'Layar 0');
  const px = 9.75, pw = 3.08, nh = .95, ph = (h - nh - .12) / LL.length, bh = ph - .08;
  const sorot = kotak(s, { x: px, y: Y0, w: pw, h: bh, rectRadius: .08, fill: { color: L }, objectName: 'Sorot langkah' });
  LL.forEach((l, i) => { bul(s, i + 1, px + .08, Y0 + i * ph + .08, .32, A); tx(s, l.t, { x: px + .48, y: Y0 + i * ph + .04, w: pw - .54, h: bh - .06, fontSize: 14, valign: 'top', lineSpacingMultiple: .93, objectName: 'Langkah ' + (i + 1) }); });
  const hs = tx(s, [{ text: 'Hasil  ', options: { bold: true } }, { text: k.hasil }], { isTextBox: false, shape: R.roundRect, rectRadius: .08, x: px, y: Y0 + h - nh, w: pw, h: nh, fill: { color: H }, color: W, fontSize: 14, margin: 7, valign: 'middle', objectName: 'Hasil' });
  const klik = [], cw = .34, ch = .46; let pos = [X0 + w * .5, Y0 + h * .55], sisa = [], tampil = false; const tj = LL.map(l => l.klik ? [X0 + Math.min(Math.max((l.klik.x + l.klik.width * (l.klik.width > 500 ? .3 : .5)) * sk, .1), w - .3), Y0 + Math.min((l.klik.y + l.klik.height / 2) * sk, h - .3)] : null);
  const akhir = tj.filter(Boolean).pop() || pos; let y0 = 0;
  for (const [i, l] of LL.entries()) {
    const e = [], ada = s_ => fs.existsSync(F('k', s_)); let t0 = 0;
    e.push(i ? { n: sorot, e: 'jalur', d: 0, t: 350, p: [0, y0, 0, i * ph / SH] } : { n: sorot, e: 'masuk', g: 'fade', d: 0, t: 250 }); y0 = i * ph / SH;
    sisa.forEach(z => e.push({ n: z, e: 'keluar', d: 0, t: 150 })); sisa = [];
    const gbr = async (f, nama) => { const q = pic(s, await img(F('k', path.basename(f, '.jpg'))), X0, Y0, w, h, `Layar langkah ${i + 1}: ${l.t}`, nama); return q; };
    if (l.praGambar) { const q = await gbr(l.praGambar, `Layar ${i + 1} awal`); e.push({ n: q, e: 'masuk', g: 'fade', d: 100, t: 250 }); t0 = 550; }
    if (tj[i]) { const [cx, cy] = tj[i], r = kotak(s, { x: cx - .24, y: cy - .24, w: .48, h: .48, fill: { color: M, transparency: 45 }, line: { color: M, width: 2 }, objectName: `Klik ${i + 1}` }, R.ellipse);
      if (!tampil) { e.push({ n: 'Kursor', e: 'masuk', g: 'muncul', d: t0, t: 1 }); tampil = true; }
      e.push({ n: 'Kursor', e: 'jalur', d: t0, t: 700, p: [(pos[0] - akhir[0]) / SW, (pos[1] - akhir[1]) / SH, (cx - akhir[0]) / SW, (cy - akhir[1]) / SH] }); pos = [cx, cy];
      e.push({ n: r, e: 'masuk', g: 'zoom', d: t0 + 700, t: 250 }); t0 += 1050; if (!l.gambar) sisa.push(r); }
    if (l.gambar) { const q = await gbr(l.gambar, `Layar ${i + 1}`); e.push({ n: q, e: 'masuk', g: 'fade', d: t0, t: 300 }); t0 += 400; }
    if (l.kotak && l.kotak.y < 715 && l.kotak.x < 1275) {
      const b = { x: Math.max(2, l.kotak.x - 6), y: Math.max(2, l.kotak.y - 6) }; b.w = Math.min(1278, l.kotak.x + l.kotak.width + 6) - b.x; b.h = Math.min(718, l.kotak.y + l.kotak.height + 6) - b.y;
      const r = kotak(s, { x: X0 + b.x * sk, y: Y0 + b.y * sk, w: b.w * sk, h: b.h * sk, rectRadius: .06, line: { color: M, width: 3 }, objectName: `Sorot ${i + 1}` }); e.push({ n: r, e: 'masuk', g: 'fade', d: t0, t: 250 }); sisa.push(r);
      if (b.w < 640 && b.h < 130) { // kaca pembesar supaya terbaca dari belakang ruangan
        const lw = Math.min(560, Math.max(420, b.w + 40)), lh = Math.max(130, Math.min(170, b.h + 40)), lx = Math.min(1280 - lw, Math.max(0, b.x + b.w / 2 - lw / 2)), ly = Math.min(720 - lh, Math.max(0, b.y + b.h / 2 - lh / 2));
        const skala = Math.min(1.75, 960 / lw), vw = lw * skala, vh = lh * skala, vx = Math.min(1280 - vw - 14, Math.max(14, b.x + b.w / 2 - vw / 2)), atas = b.y + b.h / 2 > 360, vy = atas ? Math.max(12, b.y - vh - 22) : Math.min(708 - vh, b.y + b.h + 22);
        if (atas ? vy + vh < b.y : vy > b.y + b.h) { const g = `Bingkai besar ${i + 1}`, q = `Besar ${i + 1}`, src = l.gambar || [...LL].slice(0, i).reverse().map(z => z.gambar).find(Boolean) || `${k.id}-0.jpg`;
          kotak(s, { x: X0 + vx * sk - .05, y: Y0 + vy * sk - .05, w: vw * sk + .1, h: vh * sk + .1, rectRadius: .06, fill: { color: M }, objectName: g });
          pic(s, await img(F('k', path.basename(src, '.jpg')), { crop: [lx, ly, lw, lh], w: 1100 }), X0 + vx * sk, Y0 + vy * sk, vw * sk, vh * sk, 'Diperbesar: ' + l.t, q);
          e.push({ n: g, e: 'masuk', g: 'zoom', d: t0 + 250, t: 300 }, { n: q, e: 'masuk', g: 'zoom', d: t0 + 250, t: 300 }); sisa.push(g, q); } } }
    if (i === LL.length - 1) e.push({ n: hs, e: 'masuk', g: 'naik', d: t0 + 700, t: 450 });
    klik.push(e);
  }
  if (tampil) s.addImage({ data: kursor, x: akhir[0] - .04, y: akhir[1] - .03, w: cw, h: ch, altText: 'Kursor', objectName: 'Kursor' });
  gerak[s.no] = { klik };
}
const tabel = (s, rows, o) => s.addTable(rows, Object.assign({ x: .5, y: 1.35, w: 12.33, fontSize: 14, color: T, border: { type: 'solid', pt: .75, color: L }, margin: [.06, .12, .06, .12], valign: 'middle', objectName: nm('Tabel') }, o));
const kep = a => a.map(t => ({ text: t, options: { bold: true, color: W, fill: { color: A } } }));
const urut = (s, daftar, o = {}) => { gerak[s.no] = Object.assign({ auto: o.auto !== false }, { klik: o.klik ? daftar.map(g => g.map((q, i) => ({ n: q, e: 'masuk', g: 'naik', d: i * 60, t: 400 }))) : [daftar.flatMap((g, k) => g.map(q => ({ n: q, e: 'masuk', g: 'naik', d: 200 + k * (o.j || 450), t: 400 })))] }); };
module.exports = { pres, C: { T, W, G, S, A, M, H, K, L, X }, R, sec, sl, tx, kotak, kartu, bul, img, pic, F, bab, menu, galeri, simulasi, tabel, kep, urut, gerak, nm, KASUS, MENU };
if (require.main === module) (async () => {
  kursor = 'image/png;base64,' + (await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="272" height="368" viewBox="0 0 34 46"><path d="M4 3v32l8-7 5 13 6-2.500-5-12.500h11z" fill="#111" stroke="#fff" stroke-width="2.600" stroke-linejoin="round"/></svg>')).png().toBuffer()).toString('base64');
  await require('./isi')(module.exports); await pres.writeFile({ fileName: OUT }); await applyTheme(OUT, THEME); fs.writeFileSync(OUT + '.json', JSON.stringify(gerak)); console.log(n, 'slide');
})().catch(e => { console.error(e); process.exit(1); });
