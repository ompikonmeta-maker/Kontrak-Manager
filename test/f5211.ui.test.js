// v5.21.1: kolom "Terakhir diubah" di tabel Kontrak (waktu + nama pengubah), bisa diurutkan, ikut di kartu HP.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { createGas } = require('./helpers/fakegas'); const { chromium } = require('playwright');
const BRIDGE = fs.readFileSync(path.join(__dirname, 'f4a.ui.test.js'), 'utf8').match(/const BRIDGE = `([\s\S]*?)`;/)[1].replace(/\\\//g, '/');
const ok = r => { assert.ok(r.ok, JSON.stringify(r).slice(0, 400)); return r.data; };

function siapkan() {
  const g = createGas(); g.ctx.setup(); const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1], t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }); g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin Fulfillment', alias: 'omPik', role: 'ADMIN' });
  const id = []; for (let i = 1; i <= 5; i++) { id.push(ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: `KL.00${i}/HK.810/DES-0${i}/2026`, NamaPelanggan: 'PT Contoh Pelanggan ' + i, EndCustomer: 'PT Contoh Pelanggan ' + i, JudulKontrak: 'Penyediaan Layanan Transponder Occasional Use nomor ' + i, PIC: 'omPik', UIC: 'SO-FF', NilaiKontrak: '1319759699' }, tahapAwal: 'KOMPULIR' } })).bundle.k.KontrakID); g.clock.tambah(60000); }
  const pn = ok(g.api(t, 'users.simpan', { baru: true, username: 'nadya', nama: 'Nadya P', alias: 'Nadya', role: 'STAFF', mode: 'acak' })).passwordAcak, tn = g.api(null, 'login', { username: 'nadya', password: pn }).data.token; ok(g.api(tn, 'gantiPassword', { baru: 'Rahasia2026' }));
  return { g, t, id, nadya: tn };
}
async function buka(g, br, opsi) {
  const c = await br.newContext(opsi), page = await c.newPage(); page.galat = []; page.on('pageerror', e => page.galat.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); await page.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
  await page.route('http://skm.test/**', r => r.fulfill({ body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML, contentType: 'text/html; charset=utf-8' }));
  await page.goto('http://skm.test/'); await page.waitForSelector('#lform'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
  await page.waitForFunction(() => typeof S !== 'undefined' && S.me && D.siap, null, { timeout: 15000 }); await page.waitForFunction(() => !document.querySelector('#login:not([hidden]) #lform') && !document.querySelector('.loadov.lgo'));
  await page.evaluate(() => { document.querySelectorAll('#tur').forEach(x => x.remove()); S.kf.st = ''; go('kontrak'); }); await page.waitForSelector('.ktk'); await page.waitForTimeout(700); return page;
}
const foto = async (p, n) => { if (process.env.FOTO) { await p.waitForTimeout(400); await p.screenshot({ path: process.env.FOTO + '/' + n + '.png' }); } };

test('v5.21.1 · Terakhir diubah di tabel Kontrak', { timeout: 150000 }, async t => {
  const X = siapkan(), { g, id } = X, br = await chromium.launch();
  try {
    const p = await buka(g, br, { viewport: { width: 1720, height: 800 } });
    const baris = kid => p.textContent(`tr[data-k="${kid}"] .ktb`);
    await t.test('kolom memuat waktu dan nama pengubah, sama dengan data server', async () => {
      const r = g.tab('Kontrak').find(x => x.KontrakID === id[2]);
      assert.equal((await baris(id[2])).trim(), await p.evaluate(([u, w]) => wkt(u) + 'dibuat ' + namaUser(w), [r.CreatedAt, r.CreatedBy])); assert.match(await baris(id[2]), /\d\d:\d\ddibuat (omPik|Admin)/);
      await foto(p, 'k1720');
    });
    await t.test('urut: klik pertama terbaru dulu, klik lagi terlama dulu', async () => {
      const urut = () => p.$$eval('.kt-wrap tbody tr[data-k]', l => l.map(e => e.dataset.k));
      await p.click('[data-ksort="ubah"]'); assert.deepEqual(await urut(), [...id].reverse()); assert.match(await p.textContent('#kcount'), /urut: Terakhir diubah, terbaru dulu/);
      await p.click('[data-ksort="ubah"]'); assert.deepEqual(await urut(), id); assert.match(await p.textContent('#kcount'), /terlama dulu/);
    });
    await t.test('kolom paling kanan, sesudah Status', async () => { const l = await p.$$eval('.kt-wrap thead th', x => x.map(e => e.innerText.trim().split('\n')[0])); assert.deepEqual(l.slice(-2), ['Status', 'Terakhir diubah']); });
    await t.test('PIC berpindah karena PIC baru mengubah kontrak → "omPik → Nadya" di bawah waktunya; diubah orang lain sesudahnya → dua-duanya; PIC diatur manual → hilang', async () => {
      const kerja = (tok, op, data) => ok(g.api(tok, 'kontrak.op', { op, kid: id[4], versi: g.tab('Kontrak').find(x => x.KontrakID === id[4]).Version, bundle: { bast: g.tab('BAST').filter(b => b.KontrakID === id[4]), order: [], kend: [], alias: [] }, data }));
      const segar = async () => { await p.evaluate(async () => { await muatData(true); rerenderKontrak(); }); return p.$$eval(`tr[data-k="${id[4]}"] .ktb .sub`, l => l.map(e => e.textContent)); };
      kerja(X.nadya, 'kontrak.ubah', { f: { JudulKontrak: 'diubah Nadya' }, ambil: true }); assert.equal(g.tab('Kontrak').find(x => x.KontrakID === id[4]).PicPindah, 'omPik → Nadya');
      assert.deepEqual(await segar(), ['omPik → Nadya']); await foto(p, 'kpic');
      kerja(X.t, 'kontrak.ubah', { f: { JudulKontrak: 'diubah admin' } }); assert.deepEqual(await segar(), ['omPik', 'PIC omPik → Nadya']);
      kerja(X.t, 'kontrak.pic', { PIC: 'omPik' }); assert.deepEqual(await segar(), ['omPik']);
      // v5.21.2: update teman tidak tertutup pembagian PIC oleh admin; perubahan nilai oleh admin tetap terlihat, PIC tetap
      kerja(X.nadya, 'kontrak.ubah', { f: { JudulKontrak: 'dari Nadya' } }); const w = () => p.textContent(`tr[data-k="${id[4]}"] .ktb .tnum`); assert.deepEqual(await segar(), ['Nadya']); const jam = await w();
      await new Promise(r => setTimeout(r, 1100)); kerja(X.t, 'kontrak.pic', { PIC: 'Nadya' }); assert.deepEqual(await segar(), ['Nadya']); assert.equal(await w(), jam); await foto(p, 'kbagi');
      kerja(X.t, 'kontrak.ubah', { f: { NilaiKontrak: '777' }, ambil: true }); assert.deepEqual(await segar(), ['omPik']); assert.match(await p.getAttribute(`tr[data-k="${id[4]}"] .ktb`, 'title'), / · Nilai$/);
      assert.equal(g.tab('Kontrak').find(x => x.KontrakID === id[4]).PIC, 'Nadya'); /* PIC tidak jadi admin */ await foto(p, 'knilai'); kerja(X.t, 'kontrak.pic', { PIC: 'omPik' });
      kerja(X.nadya, 'kontrak.ubah', { f: { JudulKontrak: 'lagi' }, ambil: true });
    });
    await t.test('mengubah kontrak memperbarui kolomnya', async () => {
      const dulu = await p.evaluate(k => kontrak(k).k.UpdatedAt, id[0]);
      await p.evaluate(k => { D.users.push({ username: 'uji', nama: 'Uji' }); jalankanOp('kontrak.ubah', k, { f: { UIC: 'AR' } }); rerenderKontrak(); }, id[0]);
      assert.notEqual(await p.evaluate(k => kontrak(k).k.UpdatedAt, id[0]), dulu); assert.equal((await baris(id[0])).trim(), await p.evaluate(k => wkt(kontrak(k).k.UpdatedAt) + namaUser(S.me.username), id[0]));
    });
    await t.test('lebar layar: tabel tidak pernah keluar kotaknya', async () => {
      for (const kunci of [false, true]) {
        await p.evaluate(k => { if (document.querySelector('.side').classList.contains('open') !== k) document.querySelector('.nb.lock').click(); }, kunci);
        for (const w of [1920, 1720, 1536, 1440, 1366, 1280, 1200, 1100]) {
          await p.setViewportSize({ width: w, height: 760 }); await p.waitForTimeout(450);
          const r = await p.evaluate(() => { const k = document.querySelector('.kt-wrap').getBoundingClientRect(), th = [...document.querySelectorAll('.kt-wrap thead th')].filter(e => e.getBoundingClientRect().width), no = document.querySelector('.kt-wrap .kt1');
            return { kotak: Math.round(k.width), kartu: !k.width, kolom: th.map(e => e.innerText.trim().split('\n')[0]).filter(Boolean), lewat: th.length ? Math.round(Math.max(...th.map(e => e.getBoundingClientRect().right)) - k.right) : 0, no: Math.round(no.getBoundingClientRect().width), geser: document.documentElement.scrollWidth - innerWidth }; });
          if (process.env.UKUR) console.log(kunci ? 'terkunci' : 'biasa', w, JSON.stringify(r));
          assert.ok(r.lewat <= 1 && r.geser <= 0, w + ' ' + JSON.stringify(r)); if (!r.kartu) assert.ok(r.kolom.includes('Umur di tahap') && r.kolom.includes('Nilai'), w + ' ' + r.kolom);
          if (!kunci && w >= 1280) assert.ok(r.kolom.includes('Terakhir diubah'), w + ' ' + r.kolom);
          if (!kunci && (w === 1366 || w === 1280)) await foto(p, 'k' + w);
        }
      }
    });
    assert.deepEqual(p.galat, []);
    const h = await buka(g, br, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await t.test('HP: kartu menulis "Diubah … · nama"', async () => { assert.match((await h.$$eval('.kcards .kc .kcu', l => l.map(e => e.textContent))).join('|'), /Dibuat .+\d\d:\d\d · \S+/); assert.ok(await h.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await foto(h, 'khp'); assert.deepEqual(h.galat, []); });
  } finally { await br.close(); }
});
