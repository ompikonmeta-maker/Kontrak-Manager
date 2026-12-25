// Memotret kucing 3D dalam pose tertentu (latar tembus pandang, tanpa karpet) → keluaran/pose/<nama>-<urutan>.png ; jadikan.py menyusunnya jadi webp.
// node mockup/login-baru/pose/potret-pose.js [awalan nama …]     (perlu Playwright/Chromium; ±1 dtk per pose)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const AKAR = path.join(__dirname, '..'), OUT = path.join(AKAR, 'keluaran', 'pose'); fs.mkdirSync(OUT, { recursive: true });
const POSE = require('./daftar-pose'), SUMBER = fs.readFileSync(path.join(__dirname, 'daftar-pose.js'), 'utf8').replace('module.exports =', 'window.POSE =');
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(AKAR, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d || ''); }); }).listen(0); await new Promise(r => srv.on('listening', r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const antre = Object.keys(POSE).filter(n => process.argv.length < 3 || process.argv.slice(2).some(x => n.startsWith(x)));
  await Promise.all([0, 1, 2].map(async () => { const p = await b.newPage({ viewport: { width: 300, height: 300 } }); p.on('pageerror', e => console.log('ERR', e.message.slice(0, 600)));
    while (antre.length) { const nama = antre.shift();
      await p.goto(`http://127.0.0.1:${srv.address().port}/uji-kucing.html?w=200&h=200&d=3&p=.62&sd=7`); await p.waitForFunction(() => window.siap, null, { timeout: 30000 }); await p.addScriptTag({ content: SUMBER });
      const hasil = await p.evaluate(nama => {
        const o = POSE[nama], c = P.kcg[o.k], asli = P.langkah, V = Kucing3.V, n = o.n || 1; P.lantai = false; P.kcg.forEach(x => { x.siap = x === c; }); let t = 0;
        const tangan = (i, p, siku, uj) => { const g = c.tg[i]; P.tuju3(g.p, p); P.tuju3(g.siku, siku || [g.k * .18, -.12, .16]); P.tuju3(g.uj, uj || [0, 1, .2]); g.putar.t = 0; }, badan = (x, y, z, w = 0) => P.titik(c, [x, y, z], w);
        KU.tuju = [c.x.x, c.K.kpl[0], 9]; KU.mood = 'diam'; KU.emote.length = 0; const jejak = [], foto = () => {
          const w = o.w, h = o.h, tg = o.l * h / w; P.cam.lebar = o.l; P.cam.tinggi = tg; P.cam.tuju = [c.x.x + (o.x || 0), tg / 2 + o.y0 + c.y.x, 0]; P.ukur(w, h, 3); P.gambar(); jejak.push(document.getElementById('c').toDataURL('image/png').split(',')[1]); };
        P.langkah = dt => { t += dt; c.kedip = null; c.kedipT = 9; c.aksi = null; c.aksiT = 9; o.f(c, t, { tangan, badan, V, P, KU }); asli(dt); };
        const maju = s => { const k = Math.max(1, Math.round(s * 120)); for (let i = 0; i < k; i++) KU.langkah(s / k); };
        if (n === 1) { maju(1.6); foto(); } else { maju(o.d * 4 - 1e-6); for (let i = 0; i < n; i++) { foto(); maju(o.d / n); } } return jejak; }, nama);
      hasil.forEach((d, i) => fs.writeFileSync(path.join(OUT, `${nama}-${i}.png`), Buffer.from(d, 'base64'))); console.log(nama, hasil.length); } await p.close(); }));
  await b.close(); srv.close();
})();
