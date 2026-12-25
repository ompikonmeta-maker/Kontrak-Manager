const R = require('./rekam'), { KASUS } = require('./kasus'), OUT = process.argv[2], hanya = (process.argv[3] || '').split(',').filter(Boolean);
(async () => {
  R.fs.mkdirSync(OUT, { recursive: true });
  const br = await R.chromium.launch({ args: ['--lang=id-ID'], env: Object.assign({}, process.env, { LANGUAGE: 'id_ID', LANG: 'id_ID.UTF-8' }) }), antre = KASUS.filter(k => !hanya.length || hanya.includes(k.id)), kerja = async () => { for (let k; (k = antre.shift());) await satu(k).catch(e => console.log('!!', k.id, e.message.slice(0, 300))); };
  const kot = async (p, s) => { const l = p.locator(s).first(); if (!await l.count()) return null; return l.evaluate(e => { // bagian yang benar-benar terlihat: dipotong wadah gulir, dan tidak tertutup lapisan lain
    let r = e.getBoundingClientRect(), a = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) if (/(auto|scroll|hidden)/.test(getComputedStyle(q).overflowY)) { const z = q.getBoundingClientRect(); a = { l: Math.max(a.l, z.left), t: Math.max(a.t, z.top), r: Math.min(a.r, z.right), b: Math.min(a.b, z.bottom) }; }
    a.t = Math.max(0, a.t); a.b = Math.min(innerHeight, a.b); if (a.r - a.l < 4 || a.b - a.t < 4) return null;
    const x = document.elementFromPoint((a.l + a.r) / 2, (a.t + a.b) / 2); if (x && !e.contains(x) && !x.contains(e)) return null;
    return { x: a.l, y: a.t, width: a.r - a.l, height: a.b - a.t }; }, null, { timeout: 1500 }).catch(() => null); };
  const lihat = async (p, s) => { if (s) await p.locator(s).first().scrollIntoViewIfNeeded({ timeout: 1500 }).catch(() => {}); };
  async function satu(k) {
    const x = R.seed(); if (k.siap) k.siap(x);
    const p = k.login ? await R.halaman(br, x.g, 'kucing') : await R.masuk(br, x.g, k.user), out = { id: k.id, gambar: [], langkah: [] };
    p.setDefaultTimeout(6000);
    if (k.login) { await p.waitForTimeout(2500); await p.fill('#lu', 'edo'); await p.fill('#lp', 'Rahasia2026'); }
    if (k.awal) await k.awal(p); await p.waitForTimeout(1000);
    const L = k.langkah, foto = async (i) => { const f = `${k.id}-${i}.jpg`; await R.potret(p, OUT + '/' + f); return f; };
    await lihat(p, L[0].b ? L[0].z : L[0].k); await p.waitForTimeout(300); out.gambar.push(await foto(0));
    for (let i = 0; i < L.length; i++) {
      const s = L[i], r = { t: s.t };
      if (s.auto) { const ada = await kot(p, s.auto); if (ada) { r.klik = ada; await p.locator(s.auto).first().click(); await p.waitForTimeout(s.tunggu || 900); } }
      else if (!s.b) {
        if (s.pra) { await s.pra(p); await p.waitForTimeout(900); await lihat(p, s.k); await p.waitForTimeout(200); r.praGambar = await foto(i + 'p'); }
        r.klik = await kot(p, s.k); if (!r.klik) console.log('  ? klik', k.id, i, s.k);
        if (s.f) await s.f(p); else await p.locator(s.k).first().click();
        await p.waitForTimeout(s.tunggu || 900);
      }
      const n = L[i + 1]; if (s.tengah) await p.locator(s.z).first().evaluate(e => e.scrollIntoView({ block: 'center' })); else if (s.gulung || s.b) await lihat(p, s.z); else if (n && !n.pra && !s.tetap) await lihat(p, n.b ? n.z : n.k); await p.waitForTimeout(250);
      if (!s.b || s.gulung) r.gambar = await foto(i + 1);
      if (s.z) { r.kotak = await kot(p, s.z); if (!r.kotak) console.log('  ? sorot', k.id, i, s.z); }
      out.langkah.push(r);
    }
    R.fs.writeFileSync(`${OUT}/${k.id}.json`, JSON.stringify(out)); console.log('ok', k.id); await p.context().close();
  }
  await Promise.all([1, 2, 3, 4].map(kerja)); await br.close();
})();
