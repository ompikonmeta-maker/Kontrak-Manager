// v5.15.0 · login piknik: file piknik.html, cuaca BMKG, menu Halaman login, gambar ikut jam & hujan, berhasil/gagal, cadangan.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 400)); return r.data; };
const BERKAS = fs.readFileSync(path.join(__dirname, '..', 'dist', 'piknik.html'), 'utf8');
const JAM = 3600e3;
/** Jawaban BMKG tiruan: 8 slot per 3 jam mulai `mulai`; `hujan` = nomor slot yang hujan. */
function bmkg(mulai, hujan = []) {
  const s = Array.from({ length: 8 }, (_, i) => { const d = new Date(mulai + i * 3 * JAM), iso = d.toISOString().slice(0, 19), x = hujan.includes(i); return { datetime: iso + 'Z', t: 28, weather: x ? 61 : 3, weather_desc: x ? 'Hujan Ringan' : 'Berawan', utc_datetime: iso.replace('T', ' ') }; });
  return { lokasi: { adm4: '31.74.03.1005' }, data: [{ lokasi: {}, cuaca: [s.slice(0, 3), s.slice(3)] }] };
}
function siapkan(opts = { html: { piknik: BERKAS } }) {
  const g = createGas(opts); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  return { g, t };
}

test('server: file piknik ada / belum / beda; hanya bagian yang dikenal; catatan setup()', () => {
  const { g } = siapkan(); const V = g.ctx.PIKNIK_VERSI;
  assert.match(g.logs.join('\n'), /Login piknik: file piknik terpasang/);
  assert.equal(ok(g.api(null, 'boot', {})).piknik.versi, V);
  const r = ok(g.api(null, 'login.piknik', { bagian: ['inti', 'senja', 'suara-senja', '../rahasia', 'senja'] }));
  assert.equal(r.versi, V); assert.deepEqual(Object.keys(r.isi), ['inti', 'senja', 'suara-senja']);
  const inti = JSON.parse(r.isi.inti), senja = JSON.parse(r.isi.senja);
  assert.deepEqual(Object.keys(inti.komposisi).sort(), ['A', 'C', 'S']); assert.deepEqual(Object.keys(inti.peta), ['A', 'C']);
  assert.ok(Buffer.from(senja.gambar, 'base64').equals(fs.readFileSync(path.join(__dirname, '..', 'src/piknik/gambar/senja.webp'))), 'gambar utuh setelah baris digabung lagi');
  assert.equal(g.api(null, 'login.piknik', { bagian: ['Users'] }).kode, 'TIDAK_VALID');
  assert.equal(g.api(null, 'login.piknik', {}).kode, 'TIDAK_VALID');
  // belum ada file
  const b = siapkan({}).g; assert.equal(ok(b.api(null, 'boot', {})).piknik.versi, ''); assert.equal(b.api(null, 'login.piknik', { bagian: ['inti'] }).kode, 'PIKNIK_BELUM');
  assert.match(b.logs.join('\n'), /file "piknik" belum ada/);
  // terpotong saat ditempel, atau dari versi lain
  for (const x of [BERKAS.slice(0, 9e5), BERKAS.replace(/versi:\w+/, 'versi:0123456789')]) { const c = siapkan({ html: { piknik: x } }).g; assert.equal(ok(c.api(null, 'boot', {})).piknik.versi, ''); assert.match(c.logs.join('\n'), /tidak lengkap atau dari versi lain/); }
});

test('server: cuaca BMKG dibaca, disimpan 3 jam, gagal diingat 15 menit; permintaan tanpa data pengguna', () => {
  const kini = Date.now(), awal = Math.floor(kini / (3 * JAM)) * 3 * JAM; let n = 0, isi = bmkg(awal, [0, 2]);
  const { g } = siapkan({ bmkg: () => { n++; return isi; } });
  const s = ok(g.api(null, 'login.cuaca')).slot; assert.equal(s.length, 8); assert.deepEqual(s.map(x => x[1]), [1, 0, 1, 0, 0, 0, 0, 0]); assert.equal(s[0][0], awal);
  ok(g.api(null, 'login.cuaca')); assert.equal(n, 1); assert.deepEqual(ok(g.api(null, 'boot', {})).piknik.slot, s);
  g.clock.now = (f => () => f() + 3.1 * JAM)(g.clock.now); ok(g.api(null, 'login.cuaca')); assert.equal(n, 2);
  const f = g.fetches.filter(x => /bmkg/.test(x[0])); assert.deepEqual(f[0], ['https://www.bmkg.go.id/publik/cuaca/31.74.03.1005', f[0][1]]); assert.deepEqual(Object.keys(f[0][1]), ['muteHttpExceptions']);
  // jawaban asli BMKG (disimpan 28 Des 2026): tiap 3 jam, hujan sama dengan tulisan BMKG
  const asli = JSON.parse(fs.readFileSync(path.join(__dirname, 'contoh', 'bmkg-kuningan-barat.json'), 'utf8')), rata = asli.data[0].cuaca.flat(), a = g.ctx.cuacaSlot_(asli, Date.parse('2026-12-28T13:45:00Z'));
  assert.equal(asli.lokasi.desa, 'Kuningan Barat'); assert.equal(new Date(a[0][0]).toISOString(), '2026-12-28T14:00:00.000Z'); assert.ok(a.length >= 10);
  for (const [t, h] of a) { const x = rata.find(x => Date.parse(x.datetime) === t); assert.equal(h, /hujan|petir/i.test(x.weather_desc) ? 1 : 0, x.weather_desc); }
  // gagal: tetap jawab, tidak bertanya terus
  for (const b of [null, { kode: 503, isi: {} }, '<html>rusak', { data: 'aneh' }]) { let m = 0; const x = siapkan({ bmkg: () => { m++; if (!b) throw new Error('mati'); return b; } }).g; assert.deepEqual(ok(x.api(null, 'login.cuaca')).slot.length, 0); ok(x.api(null, 'login.cuaca')); assert.equal(m, 1); }
});

const BRIDGE = `<script>window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
async function buka(browser, g, opt = {}) {
  const c = opt.c || await browser.newContext(Object.assign({ viewport: { width: 1280, height: 720 } }, opt.ctx || {})), page = await c.newPage(), errors = [], luar = [], panggil = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('request', r => { if (!/^http:\/\/skm\.test\//.test(r.url()) && !/^(data|blob):/.test(r.url())) luar.push(r.url()); });
  await page.exposeFunction('__gas', async (k, a) => { const x = JSON.parse(a); panggil.push([x[1], x[2]]); if (opt.gagalAset && x[1] === 'login.piknik') throw new Error('putus'); return JSON.stringify(g.api(...x)); });
  // jam perangkat diatur; localStorage awal; tanpa WebGL bila diminta
  await page.addInitScript(o => { if (o.jam != null) { const h = o.jam; Date.prototype.getHours = function () { return h; }; } if (o.ls && !sessionStorage.x) { sessionStorage.x = 1; for (const k in o.ls) localStorage.setItem(k, o.ls[k]); }
    if (o.tanpaGL) { const a = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return t === 'webgl2' ? null : a.call(this, t, ...r); }; } }, { jam: opt.jam == null ? 9 : opt.jam, ls: opt.ls, tanpaGL: opt.tanpaGL });
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + (opt.awal ? BRIDGE.replace('window.__gas(k,JSON.stringify(a))', "fetch('/gas',{method:'POST',body:JSON.stringify(a)}).then(r=>r.text())") : BRIDGE) + g.ctx.UI_HTML;   // opt.awal: tanpa exposeFunction, yang jawabannya dihitung browser sebagai gerakan pengguna
  await page.route('http://skm.test/**', r => r.request().url().endsWith('/gas') ? r.fulfill({ body: JSON.stringify(g.api(...JSON.parse(r.request().postData()))), contentType: 'application/json' }) : r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  if (opt.awal) await page.addInitScript(opt.awal);
  await page.goto('http://skm.test/'); if (!opt.awal) await page.waitForSelector('#login'); return { c, page, errors, luar, panggil };
}
const siapGambar = (page, c) => page.waitForFunction(c => Lumos.kendali && Lumos.kendali.piknik && Lumos.kendali.piknik.gambar === c, c, { timeout: 30000 });
const bagian = p => p.filter(x => x[0] === 'login.piknik').flatMap(x => x[1].bagian);

test('UI: bawaan piknik; form langsung bisa diisi; gambar disimpan di browser; menu ganti mode diingat', { skip: !chromium, timeout: 150000 }, async () => {
  const { g } = siapkan(), browser = await chromium.launch();
  try {
    const { c, page, errors, luar, panggil } = await buka(browser, g, { jam: 9, ls: { 'skm-login-mode': 'tongkat' } });   // 'tongkat' lama = belum tentu dipilih → piknik
    assert.ok(await page.$('#login.mode-piknik')); await siapGambar(page, 'cerah');
    assert.equal(await page.textContent('#lsalam'), 'Selamat pagi'); assert.ok(await page.isVisible('#lu')); assert.equal(await page.isVisible('#wand'), false);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'lu'); assert.equal(await page.$eval('#lform', f => f.inert), false);
    assert.equal(await page.isVisible('.lm-bmkg'), false, 'cuaca belum ada → sumbernya tidak disebut');
    await page.waitForFunction(() => !document.querySelector('#login.pk-css')); assert.equal(await page.evaluate(() => Lumos.kendali.piknik.mesin.gl), true);
    await page.waitForTimeout(700); const b1 = bagian(panggil); assert.ok(b1.includes('inti') && b1.includes('cerah') && b1.includes('suara') && b1.includes('suara-cerah')); assert.ok(!b1.includes('senja') && !b1.includes('hujan'), 'gambar lain tidak diambil');
    // muat ulang: semua dari browser
    panggil.length = 0; await page.reload(); await siapGambar(page, 'cerah'); await page.waitForTimeout(600); assert.deepEqual(bagian(panggil), []);
    // v5.15.1: tiga ikon tema, garis tipis, lalu suara; pilihan diingat; isian tidak hilang saat ganti tema
    assert.deepEqual(await page.$$eval('#ltema button', l => l.map(b => b.title + ':' + b.getAttribute('aria-pressed'))), ['Tema Tongkat sihir:false', 'Tema Kucing:false', 'Tema Piknik:true']);
    const xs = await page.$$eval('#ltema button, .lm-batas, #snd', l => l.map(e => e.getBoundingClientRect().left)); assert.deepEqual(xs, [...xs].sort((a, b) => a - b)); assert.equal(await page.$eval('.lm-batas', e => e.getBoundingClientRect().width), 1);
    await page.fill('#lu', 'admin'); await page.fill('#lp', 'abc12345'); await page.click('[data-mode=kucing]'); await page.waitForSelector('#login.mode-cat'); assert.deepEqual(await page.evaluate(() => [document.getElementById('lu').value, document.getElementById('lp').value]), ['admin', 'abc12345']);
    await page.click('[data-mode=tongkat]'); await page.waitForFunction(() => !document.querySelector('#login.mode-piknik')); await page.waitForSelector('#wand:visible'); assert.equal(await page.isVisible('#lu'), false);
    assert.equal(await page.textContent('#lsalam'), 'Selamat datang');
    await page.reload(); await page.waitForSelector('#wand:visible'); assert.equal(await page.$('#login.mode-piknik'), null, 'tongkat yang dipilih tetap tongkat');
    await page.click('[data-mode=piknik]'); await siapGambar(page, 'cerah');
    await page.click('[data-mode=kucing]'); await page.waitForSelector('#login.mode-cat'); await page.reload(); await page.waitForSelector('#login.mode-cat');
    assert.deepEqual(luar, [], 'browser tidak memanggil layanan luar (BMKG lewat server)'); assert.deepEqual(errors, []); await c.close();
    // perangkat yang dulu memilih kucing tetap kucing
    const k = await buka(browser, g, { ls: { 'skm-login-mode': 'kucing' } }); assert.ok(await k.page.$('#login.mode-cat')); await k.c.close();
  } finally { await browser.close(); }
});

test('UI: gambar ikut jam, hujan menang; sumber BMKG tampil; sentuhan pohon, rumput, buku; satu tombol suara', { skip: !chromium, timeout: 150000 }, async () => {
  const awal = Math.floor(Date.now() / (3 * JAM)) * 3 * JAM, browser = await chromium.launch();
  try {
    const { g } = siapkan({ html: { piknik: BERKAS }, bmkg: bmkg(awal, []) });
    const a = await buka(browser, g, { jam: 16 }); await siapGambar(a.page, 'senja'); assert.equal(await a.page.textContent('#lsalam'), 'Selamat sore'); assert.equal(await a.page.textContent('.lm-bmkg'), 'Cuaca: BMKG Kuningan Barat'); await a.page.waitForSelector('.lm-bmkg:visible');
    assert.deepEqual(await a.page.evaluate(() => { const d = h => ({ getHours: () => h, valueOf: () => 1e6 }), p = (h, s) => LoginPiknik.pilih(d(h), s); return [p(4, []), p(5, []), p(14, []), p(15, []), p(23, []), p(9, [[0, 1]]), p(9, [[0, 0]]), p(9, [[-2e7, 1]]), p(9, [[2e6, 1]])]; }), ['senja', 'cerah', 'cerah', 'senja', 'senja', 'hujan', 'cerah', 'cerah', 'hujan']);
    // tiap benda dikenali di tempatnya, dan bergerak / dibalik
    const di = n => a.page.evaluate(n => { const m = Lumos.kendali.piknik.mesin, r = document.getElementById('lpiknik').getBoundingClientRect(), [x, y] = m.titik(n); return [x + r.left, y + r.top, m.apa(x, y)]; }, n);
    for (const n of ['pohon', 'rumput']) { const [x, y, z] = await di(n); assert.equal(z, n); await a.page.mouse.move(x, y); await a.page.mouse.down(); await a.page.mouse.move(x + 40, y + 6, { steps: 4 }); await a.page.mouse.up(); assert.equal(await a.page.evaluate(() => Lumos.kendali.piknik.mesin.giat), 1, n); }
    for (const n of ['buku-kanan', 'buku-kiri']) { const [x, y, z] = await di(n); assert.equal(z, n); await a.page.mouse.click(x, y); assert.ok(await a.page.evaluate(() => Lumos.kendali.piknik.mesin.membalik) > 0); }
    // suara: hidup setelah klik pertama, latar ikut gambar, satu tombol mematikan dan diingat
    await a.page.waitForFunction(() => SuaraPiknik.siap && SuaraPiknik.latarKini.includes('jangkrik') && SuaraPiknik.punya.includes('daun1'), null, { timeout: 15000 });
    await a.page.click('#snd'); assert.equal(await a.page.evaluate(() => SuaraPiknik.on + localStorage.getItem('lumos-suara')), 'false0');
    assert.deepEqual(a.errors, []); await a.c.close();
    // suara mati sejak awal → rekaman tidak diambil sama sekali
    const { g: g2 } = siapkan({ html: { piknik: BERKAS }, bmkg: bmkg(awal, [0]) }); const b = await buka(browser, g2, { jam: 9, ls: { 'lumos-suara': '0' } }); await siapGambar(b.page, 'hujan'); await b.page.waitForTimeout(500);
    assert.ok(!bagian(b.panggil).some(x => /^suara/.test(x))); assert.equal(await b.page.getAttribute('#login', 'data-cuaca'), 'hujan'); assert.deepEqual(b.errors, []); await b.c.close();
  } finally { await browser.close(); }
});

test('UI: gagal = kalimat pendek, berhasil = angin lalu cahaya lalu Beranda; password tidak tersimpan; HP', { skip: !chromium, timeout: 150000 }, async () => {
  const { g } = siapkan(), browser = await chromium.launch();
  try {
    const { c, page, errors } = await buka(browser, g); await siapGambar(page, 'cerah');
    await page.click('#lbtn'); assert.match(await page.textContent('#note .nt'), /Isi username dan password/);
    await page.fill('#lu', 'admin'); await page.fill('#lp', 'salah99'); await page.press('#lp', 'Enter'); await page.waitForFunction(() => /salah/.test(document.querySelector('#note .nt').textContent));
    assert.equal(await page.evaluate(() => document.activeElement.id), 'lp'); assert.equal(await page.textContent('#lbtn .lm-bt'), 'Masuk');
    const t0 = Date.now(); await page.fill('#lp', 'Rahasia2026'); await page.press('#lp', 'Enter');
    await page.waitForSelector('#lmflash.on', { timeout: 8000 }); assert.ok(Date.now() - t0 > 2200, 'angin sepoi dulu'); await page.waitForSelector('.kpis', { timeout: 20000 });
    assert.equal(await page.evaluate(() => Lumos.hidup), false); await page.waitForFunction(() => document.getElementById('lmflash').className === ''); await page.waitForFunction(() => !SuaraPiknik.siap, null, { timeout: 6000 });
    assert.ok(!(await page.evaluate(() => JSON.stringify(localStorage))).includes('Rahasia2026'));
    await page.evaluate(() => sesiHabis()); await siapGambar(page, 'cerah'); assert.match(await page.textContent('#note .nt'), /Sesi Anda berakhir/); assert.ok(await page.isVisible('#note'));
    assert.deepEqual(errors, []); await c.close();
    for (const vp of [{ width: 390, height: 800 }, { width: 360, height: 640 }, { width: 1024, height: 560 }]) {
      const h = await buka(browser, g, { ctx: { viewport: vp, reducedMotion: 'reduce' } }); await siapGambar(h.page, 'cerah');
      const o = await h.page.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(), f = r('#lform'), b = r('.lm-brand'), t = r('.lm-tools'); return { sx: document.documentElement.scrollWidth - innerWidth, f: [f.left, f.top, innerWidth - f.right, innerHeight - f.bottom], tindih: f.top < b.bottom && f.left < b.right || t.left < b.right && t.top < b.bottom, tool: t.bottom > f.top && t.right > f.left && t.left < f.right }; });
      assert.ok(o.sx <= 0 && o.f[0] >= 8 && o.f[1] >= 8 && o.f[2] >= 8 && o.f[3] >= 0, JSON.stringify([vp, o])); assert.ok(!o.tindih && !o.tool, JSON.stringify([vp, o]));
      if (vp.width === 390) { await h.page.fill('#lu', 'admin'); await h.page.fill('#lp', 'Rahasia2026'); const t = Date.now(); await h.page.press('#lp', 'Enter'); await h.page.waitForFunction(() => !document.getElementById('login'), null, { timeout: 15000 }); assert.ok(Date.now() - t < 2500, 'kurangi gerakan: tanpa menunggu angin'); }
      assert.deepEqual(h.errors, []); await h.c.close();
    }
  } finally { await browser.close(); }
});

test('UI: tanpa file → tongkat & menu dua pilihan; gambar gagal diambil / tanpa WebGL → login tetap jalan', { skip: !chromium, timeout: 150000 }, async () => {
  const browser = await chromium.launch(), masuk = async p => { await p.fill('#lu', 'admin'); await p.fill('#lp', 'Rahasia2026'); await p.press('#lp', 'Enter'); await p.waitForSelector('.kpis', { timeout: 25000 }); };
  try {
    const a = await buka(browser, siapkan({}).g); assert.equal(await a.page.isVisible('#wand'), true); assert.deepEqual(await a.page.$$eval('#ltema button', l => l.map(b => b.dataset.mode)), ['tongkat', 'kucing']); await a.c.close();
    const { g } = siapkan(); const b = await buka(browser, g, { gagalAset: true }); await b.page.waitForTimeout(600); assert.ok(await b.page.$('#login.mode-piknik.pk-css')); await masuk(b.page); assert.deepEqual(b.errors, []); await b.c.close();
    const d = await buka(browser, g, { tanpaGL: true }); await siapGambar(d.page, 'cerah'); assert.ok(await d.page.$('#login.pk-css')); await masuk(d.page); assert.deepEqual(d.errors, []); await d.c.close();
  } finally { await browser.close(); }
});

test('UI v5.15.2: suara mulai dari klik atau ketikan pertama; klik pertama di speaker menyalakan, bukan mematikan; sesudah Keluar langsung bunyi; HP', { skip: !chromium, timeout: 150000 }, async () => {
  const { g } = siapkan(), browser = await chromium.launch({ args: ['--autoplay-policy=document-user-activation-required'] });   // aturan Chrome pengguna; bawaan chromium tes lebih longgar
  // keras suara yang benar-benar menuju speaker (puncak ±0,7 detik terakhir), bukan hanya status mesinnya
  const UKUR = () => { const o = AudioNode.prototype.connect, an = []; AudioNode.prototype.connect = function (d, ...r) { if (d === this.context.destination) { const a = this.context.createAnalyser(); a.fftSize = 32768; o.call(this, a); an.push(a); } return o.call(this, d, ...r); };
    window.__keras = () => Math.max(0, ...an.map(a => { const x = new Float32Array(a.fftSize); a.getFloatTimeDomainData(x); return x.reduce((s, v) => Math.max(s, Math.abs(v)), 0); })); window.__puncak = 0; setInterval(() => { window.__puncak = Math.max(window.__puncak, window.__keras()); }, 80); };
  // Playwright menghitung page.evaluate / waitForSelector sebagai gerakan pengguna; jadi sebelum klik, halaman dibaca lewat CDP tanpa itu
  const baca = async (h, x) => { h.cdp = h.cdp || await h.c.newCDPSession(h.page); return (await h.cdp.send('Runtime.evaluate', { expression: x, returnByValue: true, userGesture: false })).result.value; };
  const bunyi = async (h, ket) => { const t = Date.now(); while (Date.now() - t < 12000) { if (await baca(h, 'window.__keras() > .01')) return; await new Promise(r => setTimeout(r, 60)); } assert.fail('tidak berbunyi: ' + ket + ' ' + await baca(h, "JSON.stringify([Lumos.Sfx.on, Lumos.Sfx.siap, SuaraPiknik.siap, document.querySelector('#snd').className, document.querySelector('#snd').title, window.__puncak])")); };
  const siap = async (mode, ctx) => { const h = await buka(browser, g, { ctx, awal: UKUR, ls: { 'skm-login-mode': mode, 'skm-login-pilih': '1' } }); const t = Date.now(); while (!(await baca(h, "!!document.querySelector('#snd')")) && Date.now() - t < 8000) await new Promise(r => setTimeout(r, 60)); return h; };
  const klik = async (h, sel, jari) => { const [x, y] = JSON.parse(await baca(h, `(r => JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]))(document.querySelector('${sel}').getBoundingClientRect())`)); if (jari) await h.page.touchscreen.tap(x, y); else await h.page.mouse.click(x, y); };   // page.click ikut membaca halaman dulu
  const diam = async h => { await new Promise(r => setTimeout(r, 900)); assert.ok(await baca(h, 'window.__keras()') < 1e-4); assert.equal(await baca(h, "document.querySelector('#snd').className + document.querySelector('#snd').getAttribute('aria-pressed')"), 'lm-snd tunggutrue'); };
  try {
    for (const m of ['piknik', 'kucing', 'tongkat']) {
      const a = await siap(m); await diam(a);
      await klik(a, m === 'tongkat' ? '#wand' : '#lu');
      await bunyi(a, m + ' klik'); await a.page.waitForFunction(() => !document.querySelector('#snd.tunggu')); assert.deepEqual(a.errors, [], m); await a.c.close();
      const b = await siap(m); await diam(b); await klik(b, '#snd'); await bunyi(b, m + ' speaker'); assert.equal(await b.page.evaluate(() => Lumos.Sfx.on), true, m + ': klik pertama menyalakan');
      await b.page.click('#snd'); assert.equal(await b.page.evaluate(() => Lumos.Sfx.on + localStorage.getItem('lumos-suara')), 'false0', m + ': klik kedua mematikan'); assert.equal(await b.page.getAttribute('#snd', 'aria-pressed'), 'false'); await b.c.close();
    }
    // HP: jari diangkat → bunyi. Suara dimatikan → tidak menunggu, tidak bunyi
    const h = await siap('kucing', { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }); await diam(h); await klik(h, '#lu', true); await bunyi(h, 'HP'); await h.c.close();
    const k = await siap('piknik'); await diam(k); await klik(k, '#snd'); await bunyi(k, 'sebelum dimatikan'); await klik(k, '#snd'); await k.page.reload(); await k.page.waitForTimeout(500); assert.equal(await k.page.$('#snd.tunggu'), null); await k.page.click('#lu'); await k.page.waitForTimeout(400); assert.ok(await k.page.evaluate(() => window.__keras()) < 1e-4); await k.c.close();
    // sudah pernah klik di halaman → login berikutnya (sesudah Keluar / sesi berakhir) bunyi tanpa klik lagi
    const l = await siap('piknik'); await l.page.fill('#lu', 'admin'); await l.page.fill('#lp', 'Rahasia2026'); await l.page.press('#lp', 'Enter'); await l.page.waitForSelector('.kpis', { timeout: 20000 }); await l.page.waitForFunction(() => !SuaraPiknik.siap, null, { timeout: 6000 });
    await l.page.evaluate(() => sesiHabis()); await bunyi(l, 'sesudah keluar'); assert.deepEqual(l.errors, []); await l.c.close();
  } finally { await browser.close(); }
});
