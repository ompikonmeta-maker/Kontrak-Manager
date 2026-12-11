// v5.0.0 · rombak UI: tampilan per akun (tema & menu dikunci) di server, nama aplikasi baru, font tertanam, layar logo setelah masuk.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium = null; try { ({ chromium } = require('playwright')); } catch (e) { /* tanpa browser */ }

const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 400)); return r.data; };
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  const r = ok(g.api(t, 'users.simpan', { baru: true, username: 'edo', nama: 'Edo', alias: 'Edo', role: 'STAFF' }));
  const te = g.api(null, 'login', { username: 'edo', password: r.passwordAcak }).data.token;
  ok(g.api(te, 'gantiPassword', { baru: 'Rahasia2026x' }));
  return { g, t, te };
}

test('ui.pref: tersimpan per akun di Script Properties; bawaan terang & tidak dikunci; ikut di boot dan login', () => {
  const { g, t, te } = siapkan();
  assert.deepEqual(ok(g.api(t, 'boot', {})).pref, { tema: 'light', kunci: false, ada: false });
  ok(g.api(t, 'ui.pref', { tema: 'dark' }));
  ok(g.api(t, 'ui.pref', { kunci: true }));
  assert.deepEqual(ok(g.api(t, 'boot', {})).pref, { tema: 'dark', kunci: true, ada: true });
  // akun lain tidak terpengaruh
  assert.deepEqual(ok(g.api(te, 'boot', {})).pref, { tema: 'light', kunci: false, ada: false });
  // nilai aneh diabaikan
  ok(g.api(te, 'ui.pref', { tema: '<b>x', kunci: 'ya' }));
  assert.deepEqual(ok(g.api(te, 'boot', {})).pref, { tema: 'light', kunci: false, ada: true });
  const lg = ok(g.api(null, 'login', { username: 'admin', password: 'Rahasia2026' }));
  assert.deepEqual(lg.pref, { tema: 'dark', kunci: true, ada: true });
  assert.equal(g.ctx.PropertiesService.getScriptProperties().getProperty('UIPREF_admin'), '{"tema":"dark","kunci":true}');
  // tidak dicatat di Log (bukan perubahan data)
  assert.equal(g.tab('Log').filter(l => /pref/i.test(l.Aksi)).length, 0);
  // tanpa sesi ditolak
  assert.equal(g.api(null, 'ui.pref', { tema: 'dark' }).ok, false);
});

test('nama aplikasi: Status-Kontrak Manager; nilai Config bawaan lama ikut berganti; nama buatan admin tetap', () => {
  const { g, t } = siapkan();
  assert.equal(ok(g.api(null, 'status', {})).app.nama, 'Status-Kontrak Manager');
  // database lama: APP_NAMA masih nama bawaan lama
  const cfg = g.tab('Config').find(c => c.Key === 'APP_NAMA'); cfg.Nilai = 'Status Kontrak Manager';
  g.ctx.Repo._reset();
  assert.equal(ok(g.api(null, 'status', {})).app.nama, 'Status-Kontrak Manager');
  ok(g.api(t, 'config.simpan', { key: 'APP_NAMA', nilai: 'SKM Tim FF' }));
  assert.equal(ok(g.api(null, 'status', {})).app.nama, 'SKM Tim FF');
});

test('UI_HTML: font Poppins tertanam (tanpa Google Fonts), tema gelap hanya lewat data-theme', () => {
  const { g } = siapkan();
  const h = g.ctx.UI_HTML;
  assert.ok(!/fonts\.googleapis|fonts\.gstatic/.test(h), 'tidak memanggil Google Fonts');
  assert.equal((h.match(/font-family:Poppins;font-style:normal;font-weight:\d00;font-display:block;src:url\(data:font\/woff2;base64,/g) || []).length, 4);
  assert.ok(/font-family:"SKM Simbol"/.test(h));
  assert.ok(!/prefers-color-scheme/.test(h), 'tema tidak mengikuti pengaturan HP/OS');
});

const BRIDGE = `<script>window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
test('UI v5: login kucing, layar logo setelah masuk, tema per akun ikut saat masuk lagi', { skip: !chromium, timeout: 120000 }, async () => {
  const { g, t } = siapkan();
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.0001/2026', JudulKontrak: 'K', UIC: 'SO-FF', Segment: 'ENS', PIC: 'Edo' }, buatBast: true } }));
  ok(g.api(t, 'ui.pref', { tema: 'dark', kunci: true }));
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 1300, height: 860 } })).newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
    const html = '<!doctype html><meta charset="utf-8">' + BRIDGE + g.ctx.UI_HTML;
    await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
    await page.goto('http://skm.test/'); await page.waitForSelector('#lu');
    // sebelum masuk: tidak ada layar logo, langsung login; kucing tampil; tema bawaan terang
    assert.equal(await page.$('.loadov'), null);
    assert.equal(await page.$$eval('#lcats .kt', e => e.length), 4);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
    assert.match(await page.textContent('.lgn-brand'), /Status-Kontrak Manager\s*Fulfillment-Service Integration/);
    // salah password: pesan + kucing sedih
    await page.fill('#lu', 'admin'); await page.fill('#lp', 'salah123'); await page.click('#lbtn');
    await page.waitForSelector('.lgn-form .note.warn');
    // masuk: layar logo memuat data, lalu Dashboard; tema & kunci milik akun admin dipakai
    await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('.loadov.lgo svg.logo');
    await page.waitForSelector('.loadov', { state: 'detached', timeout: 15000 });
    await page.waitForSelector('.pnode');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    assert.ok(await page.evaluate(() => document.querySelector('#side').classList.contains('locked')));
    assert.match(await page.textContent('.side .brand'), /Status-Kontrak Manager/);
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).fontFamily.split(',')[0].replace(/"/g, '')), 'Poppins');
    assert.ok(await page.evaluate(() => document.fonts.check('600 16px Poppins')));
    // ganti tema → tersimpan di akun
    await page.click('#themeBtn'); await page.waitForTimeout(900);
    assert.equal(JSON.parse(g.ctx.PropertiesService.getScriptProperties().getProperty('UIPREF_admin')).tema, 'light');
    // buka ulang halaman (token tersimpan): layar logo tampil lagi saat memuat
    await page.reload(); await page.waitForSelector('.loadov.lgo'); await page.waitForSelector('.loadov', { state: 'detached', timeout: 15000 });
    await page.waitForSelector('.pnode');
    // Kontrak: panel Filter tersembunyi sampai tombol Filter diklik
    await page.click('[data-go="kontrak"]'); await page.waitForSelector('tr[data-k]');
    assert.equal(await page.isVisible('#kfPanel'), false);
    await page.click('#kfBtn'); assert.equal(await page.isVisible('#kfPanel'), true);
    await page.selectOption('#kft', 'KOMPULIR'); await page.waitForSelector('.af [data-krm="tahap"]');
    assert.equal(await page.isVisible('#kfPanel'), true);
    await page.click('#kfTutup'); assert.equal(await page.isVisible('#kfPanel'), false);
    await page.click('.af [data-krm="tahap"]'); await page.waitForFunction(() => !S.kf.tahap);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('UI v5: daftar kontrak 40 baris per halaman; HP memakai menu bawah & kartu', { skip: !chromium, timeout: 120000 }, async () => {
  const { g, t } = siapkan();
  for (let i = 1; i <= 45; i++) ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.' + String(i).padStart(4, '0') + '/2026', JudulKontrak: 'K' + i, UIC: 'SO-FF', Segment: 'ENS', PIC: 'Edo' }, buatBast: true } }));
  const browser = await chromium.launch();
  try {
    for (const hp of [false, true]) {
      const ctx = await browser.newContext(hp ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1300, height: 860 } });
      const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
      await page.route('http://skm.test/**', r => r.fulfill({ body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML, contentType: 'text/html; charset=utf-8' }));
      await page.goto('http://skm.test/'); await page.waitForSelector('#lu');
      await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
      await page.waitForSelector('.loadov', { state: 'detached', timeout: 15000 }); await page.waitForSelector('.kpis');
      if (!hp) {
        await page.click('[data-go="kontrak"]'); await page.waitForSelector('tr[data-k]');
        assert.equal(await page.$$eval('tr[data-k]', e => e.length), 40);
        assert.match(await page.textContent('#kcount'), /1–40 dari 45 kontrak/);
        await page.click('[data-kpg="2"]'); await page.waitForFunction(() => document.querySelectorAll('tr[data-k]').length === 5);
        await page.click('#kselAll'); assert.equal(await page.evaluate(() => S.sel.size), 5, 'pilih semua = halaman ini saja');
      } else {
        assert.equal(await page.isVisible('#side'), false); assert.equal(await page.isVisible('#bnav'), true);
        await page.click('[data-bgo="kontrak"]'); await page.waitForSelector('[data-kc]');
        assert.equal(await page.isVisible('tr[data-k]'), false);
        assert.equal(await page.$$eval('[data-kc]', e => e.length), 40);
        await page.click('[data-kc]'); await page.waitForSelector('.drawer');
        await page.keyboard.press('Escape'); await page.waitForSelector('.drawer', { state: 'detached' });
        await page.click('[data-bgo="lain"]'); await page.waitForSelector('.msheet [data-mgo="users"]');
        await page.click('.msheet [data-mgo="users"]'); await page.waitForFunction(() => S.page === 'users');
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); }
});

// v5.3.0 · login kucing berbulu (Mockup UI2 rev 10)
test('UI v5.3: login HP — kucing berbulu berjajar mengintip dari garis; password diam & tutup mata; salah cemberut; berhasil loncat-loncat', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = siapkan();
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
    const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
    await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
    await page.goto('http://skm.test/'); await page.waitForSelector('#lu');
    await page.waitForSelector('html.bulu', { state: 'attached', timeout: 15000 });   // bulu selesai digambar
    const kb = () => page.evaluate(() => document.querySelector('.lgn').classList.contains('kb'));
    const tf = () => page.$$eval('#lcrowd .kt', a => a.map(e => e.getAttribute('transform')).join('|'));
    // awal: kucing berdiri (4, bulu dari canvas), tanpa fokus otomatis, tanpa kerumunan
    assert.equal(await kb(), false);
    assert.equal(await page.evaluate(() => document.activeElement.id || ''), '');
    assert.ok(await page.isVisible('#lcats')); assert.equal(await page.isVisible('#lcrowd'), false); assert.equal(await page.isVisible('.lgn-mb'), false);
    assert.equal(await page.$$eval('#lcats .kt', e => e.length), 4);
    assert.ok(await page.$$eval('#kdefs image', a => a.length === 4 && a.every(e => e.getAttribute('href').startsWith('data:image/png'))), 'gambar bulu 4 kucing');
    // sentuh username → keyboard dianggap naik: 4 kucing nongol dari balik garis atas form, bergerak, merek kecil di atas form
    await page.tap('#lu'); await page.waitForSelector('.lgn.kb');
    assert.ok(await page.isVisible('#lcrowd')); assert.equal(await page.isVisible('#lcats'), false); assert.ok(await page.isVisible('.lgn-mb'));
    assert.equal(await page.isVisible('.lgn-form h1'), false);
    assert.equal(await page.$$eval('#lcrowd .kt', e => e.length), 4);
    await page.keyboard.type('admin'); await page.waitForTimeout(1200);
    const a1 = await tf(); await page.waitForTimeout(400); assert.notEqual(await tf(), a1, 'kucing bergerak');
    // mata tepat di atas garis (tepi bawah panggung): kepala kelihatan, badan di bawah garis
    const jarak = await page.evaluate(() => { const b = document.querySelector('.lgn-stage').getBoundingClientRect().bottom;
      return [...document.querySelectorAll('#lcrowd .kt')].map(k => { const r = k.querySelector('.eo').getBoundingClientRect(); return r.top + r.height / 2 - b; }); });
    assert.ok(jarak.every(d => d > -70 && d < 8), 'mata di atas garis: ' + jarak.map(d => d.toFixed(0)).join(','));
    // password → semua diam, mata tertutup
    await page.tap('#lp'); await page.waitForTimeout(2600);
    assert.ok(await kb());
    const b1 = await tf(); await page.waitForTimeout(700); assert.equal(await tf(), b1, 'diam saat password');
    assert.equal(await page.$$eval('#lcrowd .kt[data-mata="tutup"]', e => e.length), 4, 'mata tertutup');
    // ikon mata → fokus tetap di password; navy & teal membuka mata, oranye & kuning tetap tertutup
    await page.tap('#leye');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'lp');
    await page.waitForFunction(() => { const m = k => document.querySelector(`#lcrowd .kt[data-k="${k}"]`).dataset.mata; return m('navy') === 'buka' && m('teal') === 'buka' && m('oranye') === 'tutup' && m('kuning') === 'tutup'; }, null, { timeout: 4000 });
    await page.tap('#leye');
    // salah password (Enter di keyboard) → keyboard turun, kucing berdiri, cemberut (kelopak & alis), tidak loncat
    await page.keyboard.type('salah123'); await page.keyboard.press('Enter');
    await page.waitForSelector('.lgn-form .note.warn'); await page.waitForTimeout(800);
    assert.equal(await kb(), false);
    assert.ok(await page.isVisible('#lcats'));
    assert.equal(await page.getAttribute('#lcats', 'data-mood'), 'sad');
    assert.ok(await page.$$eval('#lcats .al', a => a.every(e => +e.getAttribute('opacity') > .8)), 'alis cemberut tampil');
    assert.ok(await page.$$eval('#lcats .ln', a => a.every(e => e.getAttribute('transform').startsWith('translate(0 0.00)'))), 'tidak loncat');
    assert.equal(await page.evaluate(() => document.activeElement.id || ''), '', 'tanpa fokus otomatis setelah salah');
    // sentuh password lagi → kucing mengintip lagi
    await page.tap('#lp'); await page.waitForSelector('.lgn.kb');
    await page.keyboard.type('Rahasia2026');
    // berhasil (tombol Masuk) → keyboard turun, kucing berdiri lalu loncat-loncat, lalu layar logo
    await page.tap('#lbtn');
    await page.waitForSelector('#lcats[data-mood="happy"]');
    assert.equal(await kb(), false);
    assert.equal(await page.$('.lgn-form .note'), null, 'pesan salah lama hilang saat berhasil');
    await page.waitForFunction(() => [...document.querySelectorAll('#lcats .ln')].some(e => { const m = /^translate\(0 (-?[\d.]+)\)/.exec(e.getAttribute('transform')); return m && +m[1] < -10; }), null, { timeout: 3000 });
    await page.waitForSelector('.loadov.lgo svg.logo', { timeout: 6000 });
    await page.waitForSelector('.loadov', { state: 'detached', timeout: 15000 });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('UI v5.3: login laptop — ikut kursor, tutup mata saat password, navy & teal mengintip, cemberut & geleng saat salah, loncat saat berhasil, tanpa kerumunan', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = siapkan();
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 1300, height: 860 } })).newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
    await page.route('http://skm.test/**', r => r.fulfill({ body: '<!doctype html><meta charset="utf-8">' + BRIDGE + g.ctx.UI_HTML, contentType: 'text/html; charset=utf-8' }));
    await page.goto('http://skm.test/'); await page.waitForSelector('#lu');
    await page.waitForSelector('html.bulu', { state: 'attached', timeout: 15000 });
    assert.equal(await page.evaluate(() => document.activeElement.id), 'lu');
    await page.waitForTimeout(600);
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('lcats')).opacity), '1', 'kucing tampil setelah bulu siap');
    // ikut kursor: pupil navy ke kanan saat kursor di kanan, ke kiri saat di kiri
    const px = () => page.$eval('#lcats .kt[data-k="navy"] .pp', e => +/translate\((-?[\d.]+)/.exec(e.getAttribute('transform'))[1]);
    await page.mouse.move(1280, 420); await page.waitForTimeout(700); const kanan = await px();
    await page.mouse.move(5, 420); await page.waitForTimeout(700); const kiri = await px();
    assert.ok(kanan > 2 && kiri < -2, `pupil ikut kursor: ${kanan} / ${kiri}`);
    // password: semua tutup mata
    await page.click('#lp'); await page.waitForTimeout(500);
    assert.equal(await page.$$eval('#lcats .kt[data-mata="tutup"]', e => e.length), 4);
    // ikon mata (password terisi) → navy & teal melihat, oranye & kuning tetap tutup mata
    await page.fill('#lp', 'salah123'); await page.click('#leye'); await page.waitForTimeout(500);
    assert.deepEqual(await page.$$eval('#lcats .kt', a => a.map(e => e.dataset.mata)), ['buka', 'buka', 'tutup', 'tutup']);
    await page.click('#leye');
    // laptop: tanpa kerumunan
    assert.equal(await page.evaluate(() => document.querySelector('.lgn').classList.contains('kb')), false);
    assert.equal(await page.isVisible('#lcrowd'), false); assert.ok(await page.isVisible('#lcats'));
    // salah → cemberut + kepala menggeleng
    await page.fill('#lu', 'admin'); await page.click('#lbtn');
    await page.waitForSelector('.lgn-form .note.warn');
    const xs = []; for (let i = 0; i < 10; i++) { xs.push(await page.$eval('#lcats .kt[data-k="oranye"] .mk', e => +/translate\((-?[\d.]+)/.exec(e.getAttribute('transform'))[1])); await page.waitForTimeout(35); }
    assert.ok(Math.max(...xs) - Math.min(...xs) > 3, 'geleng: ' + xs.join(','));
    await page.waitForTimeout(1200);
    assert.equal(await page.getAttribute('#lcats', 'data-mood'), 'sad');
    assert.ok(await page.$$eval('#lcats .al', a => a.every(e => +e.getAttribute('opacity') > .8)), 'alis cemberut tampil');
    // berhasil → loncat, lalu layar logo
    await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForFunction(() => [...document.querySelectorAll('#lcats .ln')].some(e => { const m = /^translate\(0 (-?[\d.]+)\)/.exec(e.getAttribute('transform')); return m && +m[1] < -10; }), null, { timeout: 3000 });
    await page.waitForSelector('.loadov.lgo svg.logo', { timeout: 6000 });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

// v5.2.1 · perbaikan dari review UX
test('UI v5.2.1: Esc tutup notif, huruf pertama cari tidak hilang, angka Perlu Perhatian sama, donut ber-BAST, tab Sheet unit rapi, aging lewat batas merah', { skip: !chromium, timeout: 120000 }, async () => {
  const { g, t } = siapkan();
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.0001/2026', JudulKontrak: 'K', UIC: 'SO-FF', Segment: 'ENS' }, buatBast: true } }));
  ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.0002/2026', JudulKontrak: 'Tanpa BAST', UIC: 'SO-FF', Segment: 'GOS' }, buatBast: false } }));
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
    await page.route('http://skm.test/**', r => r.fulfill({ body: '<!doctype html><meta charset="utf-8">' + BRIDGE + g.ctx.UI_HTML, contentType: 'text/html; charset=utf-8' }));
    await page.goto('http://skm.test/'); await page.waitForSelector('#lu');
    await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
    await page.waitForSelector('.loadov', { state: 'detached', timeout: 15000 }); await page.waitForSelector('.dn .dc');
    // donut: yang dihitung kontrak ber-BAST; sisanya tertulis
    assert.match(await page.textContent('.dn .dc'), /^1\s*kontrak$/);
    assert.match(await page.textContent(".dnote"), /1 kontrak belum ada BAST/);   // v5.5.0: catatan di bawah donut
    // kotak cari: klik lalu langsung ketik → huruf pertama masuk
    await page.click('#palBtn'); await page.keyboard.type('KL.0002');
    assert.equal(await page.inputValue('#palq'), 'KL.0002');
    await page.keyboard.press('Escape'); await page.waitForSelector('.pal', { state: 'detached' });
    // Esc menutup panel notifikasi
    await page.click('#bellBtn'); await page.waitForSelector('#notifPanel.open');
    await page.keyboard.press('Escape'); await page.waitForSelector('#notifPanel', { state: 'detached' });
    // Perlu Perhatian: angka di halaman = angka di menu
    await page.click('[data-go="perhatian"]'); await page.waitForSelector('#content .attn');
    const n = await page.evaluate(() => document.querySelector('[data-cnt="perhatian"]').textContent);
    assert.match(await page.textContent('#content .pphit'), new RegExp('^' + n + ' kontrak perlu ditindaklanjuti'));
    // tab Sheet unit: bagian tidak memakai gaya label menu (tidak bertumpuk, tanpa geser samping)
    await page.click('[data-go="kontrak"]'); await page.waitForSelector('tr[data-k]'); await page.click('tr[data-k]');
    await page.click('[data-dtab="sheet"]'); await page.waitForSelector('#dbody .sec h3');
    assert.equal(await page.$eval('#dbody .sec', e => getComputedStyle(e).display), 'block');
    assert.ok(await page.$eval('#dbody .note .tx', e => e.getBoundingClientRect().height > 10));
    assert.ok(await page.evaluate(() => { const d = document.getElementById('dbody'); return d.scrollWidth <= d.clientWidth; }));
    // menu kiri: label bagian tetap bergaya label menu
    assert.equal(await page.$eval('.nav .sec', e => getComputedStyle(e).display), 'flex');
    // aging: lewat batas tahap = merah (a-cold), walau di bawah batas umum
    assert.equal(await page.evaluate(() => { const h = document.createElement('div'); h.innerHTML = ageChip(18, 14); return h.firstChild.className; }), 'age a-cold');
    assert.equal(await page.evaluate(() => { const h = document.createElement('div'); h.innerHTML = ageChip(11, 14); return h.firstChild.className; }), 'age a-stale');   // v5.5.0: kuning mulai 75% batas (11 dari 14)
    // status sinkron: jam terakhir dilihat otomatis (tanpa perubahan) ikut tampil
    const kartu = await page.evaluate(() => { D.targets = [{ TargetID: 'X', Nama: 'Unit A', Aktif: true, StatusTerakhir: 'OK', TerakhirCek: '2026-12-11 07:06:00', TerakhirUpdate: '2026-12-11 07:06:00', DilihatOtomatis: '2026-12-11 10:50:00', HasilOtomatis: 'LEWAT' }]; const h = document.createElement('div'); h.innerHTML = syncKartu(); return h.textContent; });
    assert.match(kartu, /Dicek (Hari ini|Kemarin|11 Des,) 10:50 · tak berubah[\s\S]*Terakhir menulis (Hari ini|Kemarin|11 Des,) 07:06/);   // v5.5.0: format 3A
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('sinkron: daftar sheet unit memuat jam terakhir dilihat sinkron otomatis', () => {
  const { g, t } = siapkan();
  const kolom = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'NO KONTRAK' }, { Field: 'KENDALA_UMUM', Arah: 'TULIS', JudulHeader: 'STATUS BAST FF' }];
  const id = ok(g.api(t, 'target.simpan', { target: { Nama: 'Unit A', WebAppUrl: 'https://script.google.com/macros/s/unit-a/exec', ModeTab: 'FIXED', TabNama: 'DATA', FormatTanggal: 'dd/MM/yyyy' }, kolom, rahasia: 'r' })).id;
  const tg = () => ok(g.api(t, 'data.ref')).targets.find(x => x.TargetID === id);
  assert.equal(tg().DilihatOtomatis, undefined);   // belum pernah ada putaran otomatis
  g.ctx.PropertiesService.getScriptProperties().setProperty('AUTO_TERAKHIR', JSON.stringify({ waktu: '2026-12-11 10:50:00', sheet: [{ id, st: 'LEWAT' }] }));
  assert.equal(tg().DilihatOtomatis, '2026-12-11 10:50:00');
  assert.equal(tg().HasilOtomatis, 'LEWAT');
});
