// Alat rekam layar SKM untuk PPT: tiap langkah = gambar + titik klik + kotak sorot (piksel layar).
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { seed, KINI } = require('./seed-ppt');
const W = 1280, H = 720, DPR = 2;
const BRIDGE = mode => `<script>{const O=Date,sel=${'__SEL__'};class F extends O{constructor(...a){if(a.length)super(...a);else super(O.now()+sel);}static now(){return O.now()+sel;}}window.Date=F;}
try{localStorage.setItem('skm-login-mode','${mode}')}catch(e){}window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
async function halaman(br, g, mode, vp) {
  const c = await br.newContext(Object.assign({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, timezoneId: 'Asia/Jakarta', locale: 'id-ID' }, vp)), p = await c.newPage();
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
  await p.route('http://skm.test/**', r => r.fulfill({ body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE(mode || 'kucing').replace('__SEL__', KINI - Date.now()) + g.ctx.UI_HTML, contentType: 'text/html; charset=utf-8' }));
  await p.goto('http://skm.test/'); await p.waitForSelector('#login'); return p;
}
async function masuk(br, g, user, mode, vp) {
  const p = await halaman(br, g, mode, vp); await p.waitForTimeout(400);
  await p.fill('#lu', user || 'edo'); await p.fill('#lp', 'Rahasia2026'); await p.click('#lbtn');
  await p.waitForSelector('.kpis', { timeout: 20000 }); await p.waitForSelector('.loadov', { state: 'detached' }); await p.waitForTimeout(1800); return p;
}
const potret = (p, f) => p.screenshot({ path: f, type: 'jpeg', quality: 84 });
const kotakDari = async (p, s) => { const l = typeof s === 'string' ? p.locator(s).first() : s; await l.scrollIntoViewIfNeeded().catch(() => {}); const b = await l.boundingBox(); if (!b) throw new Error('kotak tidak ada: ' + s); return b; };
module.exports = { W, H, DPR, halaman, masuk, potret, kotakDari, chromium, seed, KINI, fs, path };
