// v5.7.0 · palet warna baru (Mockup UI5 warna rev 4) + login dua mode (tongkat "Lumos" & kucing) dengan suara.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium = null; try { ({ chromium } = require('playwright')); } catch (e) { /* tanpa browser */ }

const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 400)); return r.data; };
// TANPA pengaturan mode di sini: tes ini memakai bawaan (tongkat) kecuali disebut
const BRIDGE = `<script>window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  return { g, t };
}
// hash rekaman (djb2-xor, base36) dari handoff: isi base64 tidak boleh berubah satu huruf pun
const BENAR = { h1: '13bd3s5', k1: '3goq7o', k2: '16m2s56', m3: 'f75i7s', m7: '85ylhv', p4: 'd7pptt' };   // v5.14.0: k1 & k2 baru (meong), sisanya dari paket lama
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h) ^ s.charCodeAt(i); return (h >>> 0).toString(36); };

test('v5.7.0: versi', () => { assert.equal(siapkan().g.ctx.APP.VERSI, '5.15.0'); });

test('UI_HTML v5.7.0: rekaman kucing utuh (6 hash cocok), tanpa cadangan internet, font mantra tertanam, login terbungkus', () => {
  const h = siapkan().g.ctx.UI_HTML;
  const re = /<script type="text\/plain" data-rek="(\w+)">([\s\S]*?)<\/script>/g; let m; const dapat = {};
  while ((m = re.exec(h))) dapat[m[1]] = hash(m[2].replace(/\s+/g, ''));
  assert.deepEqual(dapat, BENAR);
  assert.ok(!/cdn\.freesound|fetch\(FS|rekaman-lama|Ulangi demo/.test(h), 'cadangan MP3 internet, rekaman lama & demo dibuang');
  assert.ok(!/fonts\.googleapis|fonts\.gstatic/.test(h), 'tanpa Google Fonts');
  assert.ok(/font-family:"SKM Mantra";font-style:italic;font-weight:400;font-display:swap;src:url\(data:font\/woff2;base64,/.test(h));
  assert.ok(/const Lumos = \(\(\) => \{/.test(h), 'mesin login dalam satu objek');
  // token SKM tidak ditimpa oleh CSS login: semua aturan login di bawah #login / #lmflash / html.lm-on
  const css = h.slice(h.indexOf('/* ================= v5.7.0 · Login dua mode'), h.indexOf('/* ---- aplikasi ---- */'));
  const sel = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\([^)]*\)/g, '()').replace(/@media[^{]+\{/g, '').match(/(^|\})\s*([^{}@]+)\{/g).map(x => x.replace(/^\}?\s*/, '').replace(/\{$/, '').trim()).filter(Boolean);
  const liar = sel.flatMap(x => x.split(',')).map(x => x.trim()).filter(x => x && !/^(#login|#lmflash|html\.lm-on|#gpentas)/.test(x) && !/^(from|to|\d+%)$/.test(x));
  assert.deepEqual(liar, []);
});

async function buka(browser, g, opt = {}) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 760 } }, opt.ctx || {}));
  const page = await ctx.newPage(); const errors = [], luar = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (!/^http:\/\/skm\.test\//.test(r.url()) && !/^data:/.test(r.url())) luar.push(r.url()); });
  await page.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + (opt.pre || '') + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await page.goto('http://skm.test/'); await page.waitForSelector('#login');
  return { ctx, page, errors, luar };
}
const nyalakan = async page => { await page.focus('#wand'); await page.keyboard.press('Enter'); await page.waitForFunction(() => document.getElementById('login').classList.contains('lit')); await page.waitForTimeout(1600); };

test('UI v5.7.0: login tongkat — form muncul setelah tongkat menyala, padam lagi, salah = percikan + kotak merah, berhasil = layar putih → tema akun → Dashboard; mesin berhenti', { skip: !chromium, timeout: 120000 }, async () => {
  const { g, t } = siapkan();
  ok(g.api(t, 'ui.pref', { tema: 'dark' }));
  const browser = await chromium.launch();
  try {
    const { page, errors, luar } = await buka(browser, g);
    // bawaan tanpa file piknik.html: tongkat (v5.15.0); halaman login gelap; form belum terlihat; tanpa petunjuk
    // v5.14.1: satu tongkat saja, tanpa pilihan warna
    assert.equal(await page.locator('#kayuBtn, #lkayu').count(), 0); assert.equal(await page.locator('#login .lm-tools > button').count(), 2);
    assert.ok(await page.evaluate(() => document.documentElement.classList.contains('lm-on')));
    await page.waitForTimeout(500); assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(5, 8, 13)');
    assert.equal(await page.isVisible('#lu'), false);
    assert.equal(await page.$('.lm-hint'), null, 'v5.14.0: tanpa tulisan petunjuk');
    assert.equal(await page.$eval('#lform', f => f.inert), true, 'form tidak bisa diisi sebelum tongkat menyala');
    assert.match(await page.textContent('#versi'), /v5\.15\.0/);
    // ketuk tongkat (Enter) → Lumos: form muncul
    await nyalakan(page);
    assert.equal(await page.getAttribute('#wand', 'aria-pressed'), 'true');
    assert.ok(await page.isVisible('#lu'));
    // ketuk lagi → Nox: form hilang
    await page.focus('#wand'); await page.keyboard.press('Enter');
    await page.waitForFunction(() => !document.getElementById('login').classList.contains('show'), null, { timeout: 4000 });
    assert.equal(await page.isVisible('#lu'), false);
    // nyalakan lagi, salah password → pesan (teks biasa, bukan HTML), kotak password merah, fokus di password
    await nyalakan(page);
    await page.fill('#lu', 'admin'); await page.fill('#lp', '<b>salah</b>'); await page.click('#lbtn');
    await page.waitForSelector('#note:not([hidden])');
    assert.equal(await page.getAttribute('#note', 'class'), 'lm-note warn');
    assert.match(await page.textContent('#note .nt'), /Username atau password salah/);
    assert.equal(await page.$('#note .nt b'), null);
    assert.ok(await page.$eval('#lp', e => e.closest('.lm-f').classList.contains('bad') && e.getAttribute('aria-invalid') === 'true'));
    assert.equal(await page.evaluate(() => document.activeElement.id), 'lp');
    // ketik lagi → pesan hilang
    await page.fill('#lp', 'R'); await page.waitForSelector('#note[hidden]', { state: 'attached' });
    // kosong → pesan isi dulu, tanpa ke server
    const n0 = (g.panggilan || []).length;
    await page.fill('#lp', ''); await page.click('#lbtn');
    assert.match(await page.textContent('#note .nt'), /Isi username dan password/);
    // berhasil → layar putih penuh, lalu tema akun (gelap) + layar memuat + Dashboard; login hilang & berhenti
    await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('#lmflash.on', { timeout: 4000 });
    await page.waitForSelector('.loadov.lgo', { timeout: 6000 });
    // v5.7.2: layar memuat menyapa nama lengkap
    assert.equal(await page.textContent('.loadov.lgo .halo'), 'Halo, ' + (await page.evaluate(() => S.me.nama)) + '!');
    assert.equal(await page.isVisible('.loadov.lgo .halo'), true);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark', 'tema akun dipasang sebelum layar memuat');
    await page.waitForSelector('.loadov', { state: 'detached', timeout: 15000 }); await page.waitForSelector('.kpis');
    assert.equal(await page.$('#login'), null);
    assert.equal(await page.evaluate(() => Lumos.hidup), false);
    // v5.7.2: sapaan Beranda per role
    assert.equal(await page.evaluate(() => [sapaan({ role: 'ADMIN', alias: 'omPik', nama: 'X' }), sapaan({ role: 'STAFF', alias: 'Edo', nama: 'Y' }), sapaan({ role: 'VIEWER', alias: 'Z', nama: 'Z' }), sapaan({ role: 'ADMIN', alias: '', nama: 'Admin awal' })].join('|')), 'Admin omPik|MASTER Edo|Senior|Admin Admin awal');
    assert.match(await page.textContent('.top h1'), /^Selamat (pagi|siang|sore|malam), Admin /);
    assert.ok(!(await page.evaluate(() => document.documentElement.classList.contains('lm-on'))));
    await page.waitForFunction(() => document.getElementById('lmflash').className === '', null, { timeout: 3000 });
    // password tidak tersimpan di localStorage
    assert.ok(!(await page.evaluate(() => JSON.stringify(localStorage))).includes('Rahasia2026'));
    // keluar → login tongkat lagi (form tertutup)
    await page.evaluate(() => keluar()); await page.waitForSelector('#login');
    assert.equal(await page.isVisible('#lu'), false);
    assert.ok(await page.evaluate(() => Lumos.hidup));
    assert.deepEqual(luar, [], 'tanpa panggilan ke layanan luar');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('UI v5.7.0: tombol mode & suara diingat di perangkat; sesi berakhir terlihat di petunjuk; HP tongkat', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = siapkan();
  const browser = await chromium.launch();
  try {
    const { page, errors } = await buka(browser, g);
    // ganti ke kucing → kucing tampil, form langsung bisa diisi; diingat setelah muat ulang
    await page.click('#modeBtn'); await page.click('[data-mode=kucing]'); await page.waitForSelector('#login.mode-cat');
    assert.equal(await page.evaluate(() => localStorage.getItem('skm-login-mode')), 'kucing');
    assert.ok(await page.isVisible('#lu')); assert.equal(await page.evaluate(() => Lumos.kendali.pentas.kcg.length), 4);
    assert.equal(await page.isVisible('#wand'), false);
    await page.reload(); await page.waitForSelector('#login.mode-cat');
    // suara mati → diingat
    assert.equal(await page.getAttribute('#snd', 'aria-pressed'), 'true');
    await page.click('#snd');
    assert.equal(await page.getAttribute('#snd', 'aria-pressed'), 'false');
    assert.equal(await page.evaluate(() => localStorage.getItem('lumos-suara')), '0');
    // kembali ke tongkat → mesin kucing berhenti
    await page.click('#modeBtn'); await page.click('[data-mode=tongkat]'); await page.waitForFunction(() => !document.getElementById('login').classList.contains('mode-cat'));
    assert.equal(await page.evaluate(async () => { const c = Lumos.kendali.pentas.kcg[0], a = c.napas; await new Promise(r => setTimeout(r, 300)); return c.napas === a; }), true, 'kucing berhenti bergerak');
    // sesi berakhir saat di halaman lain → login tongkat dengan petunjuk khusus, pesan info di form
    await nyalakan(page);
    await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('.kpis', { timeout: 20000 });
    await page.evaluate(() => sesiHabis()); await page.waitForSelector('#login');
    assert.match(await page.textContent('.lm-hint'), /Sesi berakhir/);
    await nyalakan(page);
    assert.match(await page.textContent('#note.info .nt'), /Sesi Anda berakhir/);
    assert.deepEqual(errors, []);
    // HP: tongkat & form muat di layar 360×640
    const hp = await buka(browser, g, { ctx: { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true } });
    await nyalakan(hp.page);
    const b = await hp.page.$eval('#lbtn', e => e.getBoundingClientRect().bottom);
    assert.ok(b < 640 + 120, 'tombol Masuk dekat layar: ' + b);
    assert.equal(await hp.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'tanpa geser ke samping');
    assert.deepEqual(hp.errors, []);
  } finally { await browser.close(); }
});

test('UI v5.7.0: palet — terang Fog Grey/Ocean Teal/Coral, gelap Ink Navy/Mint/Hot Pink; menu aktif 30%, tombol utama 10%, logo garis 30% isi 10%', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = siapkan();
  const browser = await chromium.launch();
  try {
    const { page, errors } = await buka(browser, g, { pre: `<script>localStorage.setItem('skm-login-mode','kucing')</script>` });
    await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('.loadov', { state: 'detached', timeout: 15000 }); await page.waitForSelector('.kpis');
    const warna = () => page.evaluate(() => {
      const cs = el => getComputedStyle(document.querySelector(el));
      const shell = cs('.shell').backgroundColor, aktif = cs('.nav a.on'), rail = cs('.rail').backgroundColor;
      const lg = document.querySelector('#railLogo svg.logo'), liq = getComputedStyle(lg.querySelector('.liq')).fill, garis = getComputedStyle(lg.querySelector('path[stroke]')).stroke;
      const b = document.createElement('button'); b.className = 'btn pri'; b.textContent = 'x'; document.body.appendChild(b); const pri = getComputedStyle(b); const r = [pri.backgroundColor, pri.color]; b.remove();
      return { shell, rail, aktif: [aktif.backgroundColor, aktif.color], pri: r, liq, garis };
    });
    const T = await warna();
    assert.deepEqual(T, { shell: 'rgb(228, 232, 235)', rail: 'rgb(246, 248, 249)', aktif: ['rgb(21, 94, 99)', 'rgb(255, 255, 255)'], pri: ['rgb(201, 65, 39)', 'rgb(255, 255, 255)'], liq: 'rgb(255, 106, 77)', garis: 'rgb(21, 94, 99)' });
    await page.click('#themeBtn'); await page.waitForTimeout(400);
    const D = await warna();
    assert.deepEqual(D, { shell: 'rgb(20, 27, 45)', rail: 'rgb(35, 45, 75)', aktif: ['rgb(142, 227, 200)', 'rgb(15, 22, 38)'], pri: ['rgb(255, 61, 139)', 'rgb(20, 27, 45)'], liq: 'rgb(255, 61, 139)', garis: 'rgb(142, 227, 200)' });
    // layar memuat ikut tema akun (gelap)
    await page.waitForTimeout(700); await page.reload(); await page.waitForSelector('.loadov.lgo');
    await page.waitForFunction(() => { const h = document.querySelector('.loadov.lgo .halo'); return h && !h.hidden && /^Halo, .+!$/.test(h.textContent); }, null, { timeout: 8000 });   // v5.7.2: buka ulang dengan sesi tersimpan juga menyapa
    assert.equal(await page.$eval('.loadov.lgo', e => getComputedStyle(e).backgroundColor), 'rgb(20, 27, 45)');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
