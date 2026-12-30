// v5.21.0 (UI, Bagian B): warna tombol (B4), nama tombol Sheet unit (Q4), kata Closed/Open/Antrean dan kalimat baru (B6).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { createGas } = require('./helpers/fakegas'); const { createUnit } = require('./helpers/fakeunit'); const { chromium } = require('playwright');
const baca = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), asal = baca('f5201.ui.test.js');
const BRIDGE = baca('f4a.ui.test.js').match(/const BRIDGE = `([\s\S]*?)`;/)[1].replace(/\\\//g, '/');
const ok = r => { assert.ok(r.ok, JSON.stringify(r).slice(0, 400)); return r.data; };
// data contoh & pembuka halaman yang sama dengan tes v5.20.1
const { siapkan, buka } = new Function('createUnit', 'createGas', 'ok', 'BRIDGE', 'assert', asal.match(/const URL = .*/)[0] + '\n' + asal.slice(asal.indexOf('function siapkan()'), asal.indexOf('const foto =')) + '\nreturn { siapkan, buka };')(createUnit, createGas, ok, BRIDGE, assert);
const foto = async (p, n) => { if (process.env.FOTO) { await p.waitForTimeout(500); await p.screenshot({ path: process.env.FOTO + '/' + n + '.png' }); } };
const warna = (p, s) => p.evaluate(q => { const e = [...document.querySelectorAll(q)].pop(), c = getComputedStyle(e); e.getAnimations().forEach(a => a.finish()); return [c.backgroundColor, c.color]; }, s);
const HIJAU = 'rgb(21, 94, 99)', PUTIH = 'rgb(255, 255, 255)';
const kontras = ([a, b]) => { const L = s => { const v = s.match(/[\d.]+/g).slice(0, 3).map(x => { x = (s.startsWith('color(') ? +x : x / 255); return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

test('v5.21.0 · Bagian B', { timeout: 200000 }, async t => {
  const X = siapkan(), br = await chromium.launch(); t.after(() => br.close());
  const p = await buka(X, br, { width: 1280, height: 860 });

  await t.test('Q4 + Q1: Sheet unit, dua langkah merah, tombol tutup putih', async () => {
    await p.waitForFunction(() => !document.querySelector('.loadov.lgo')); await p.evaluate(() => go('gsheet')); await p.waitForSelector('[data-gupd]');
    assert.match(await p.textContent('[data-gcek]'), /Cek dulu/); assert.match(await p.textContent('[data-gupd]'), /Tulis ke sheet/);
    assert.match(await p.textContent('.khas'), /^34 baris cocok dengan SKM\. 28 perlu dicek\.$/);
    const muda = await warna(p, '[data-gupd]'); assert.ok(kontras(muda) >= 4.5, 'merah muda terbaca ' + muda); await foto(p, 'b-sheet');
    await p.click('[data-gupd]'); await p.waitForSelector('.modal .btn.bhy');
    assert.match(await p.textContent('.modal h3'), /^Tulis ke sheet Billcom\?$/); assert.equal((await p.textContent('.modal .btn.bhy')).trim(), 'Tulis ke sheet');
    const penuh = await warna(p, '.modal .btn.bhy'); assert.notDeepEqual(penuh, muda); assert.ok(kontras(penuh) >= 4.5, 'merah penuh terbaca ' + penuh); await foto(p, 'b-sheet-yakin');
    await p.click('.modal .acts .btn:not(.pri)'); await p.waitForFunction(() => !document.querySelector('.modal'));
    await p.evaluate(() => modal('Contoh', 'isi', [{ l: 'Tutup', pri: true }])); await p.waitForSelector('.modal .polos'); assert.notEqual((await warna(p, '.modal .polos'))[0], HIJAU);
    await p.click('.modal .polos'); await p.waitForFunction(() => !document.querySelector('.modal'));
  });

  await t.test('B4: tombol utama hijau tua; di bar hijau tua putih; tema gelap mint', async () => {
    await p.evaluate(() => goKontrak({ st: 'OPEN' })); await p.waitForSelector('.ktabs');
    await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<div id="cw"><button class="btn pri">A</button></div>'); });
    assert.deepEqual(await warna(p, '#cw .btn'), [HIJAU, PUTIH]);
    await p.evaluate(() => { kontrakAktif().slice(0, 3).forEach(b => S.sel.add(b.k.KontrakID)); rerenderKontrak(); }); await p.waitForSelector('.bulk #bulkGo'); await p.waitForTimeout(500);
    const bar = await warna(p, '.bulk #bulkGo'); assert.deepEqual(bar, [PUTIH, HIJAU]); assert.ok(kontras(await warna(p, '#bulkArsip')) >= 4.5); await foto(p, 'b-kontrak');
    await p.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await p.waitForTimeout(500); const g = await warna(p, '#cw .btn'); assert.deepEqual(g, ['rgb(142, 227, 200)', 'rgb(15, 22, 38)']);
    for (const s of ['.bulk #bulkGo', '#bulkArsip']) assert.ok(kontras(await warna(p, s)) >= 4.5, 'gelap ' + s + ' ' + await warna(p, s)); await foto(p, 'b-kontrak-gelap');
    await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; S.sel.clear(); rerenderKontrak(); document.querySelector('#cw').remove(); });
  });

  await t.test('B6: tidak ada CLOSE, OPEN, Antrian, atau Update sheet di layar; data tetap CLOSE', async () => {
    const sisa = [], lihat = async nama => { await p.waitForTimeout(350); const x = await p.evaluate(() => [...document.querySelectorAll('.side,.top,#content,.drawer,.modal')].map(e => e.innerText + ' ' + [...e.querySelectorAll('[title],[data-tip],[aria-label]')].map(y => (y.title || '') + ' ' + (y.dataset.tip || '') + ' ' + (y.getAttribute('aria-label') || '')).join(' ')).join('\n')); (x.match(/.{0,30}(\bCLOSE\b|\bOPEN\b|Antrian|Update ke GSheet|Update semua|Cek semua\b(?! dulu)).{0,20}/g) || []).forEach(m => sisa.push(nama + ': ' + m)); };
    for (const h of ['beranda', 'kontrak', 'perhatian', 'antrian', 'laporan', 'gsheet', 'import', 'upload', 'users', 'role', 'sistem']) { await p.evaluate(x => go(x), h); await p.waitForTimeout(h === 'laporan' ? 1200 : 300); await lihat(h); }
    for (const s of ['CLOSE', '', 'ARSIP', 'OPEN']) { await p.evaluate(x => goKontrak({ st: x }), s); await lihat('kontrak ' + s); if (s === 'CLOSE') { assert.match(await p.textContent('.ktabs .on'), /^Closed/); await foto(p, 'b-closed'); } }
    for (const st of ['CLOSE', 'OPEN']) { await p.evaluate(x => openDrawer(semuaKontrak().find(b => b.k.StatusKontrak === x && !KD.bool(b.k.Arsip) && !b.k.Grup).k.KontrakID), st); await p.waitForSelector('.drawer'); for (const tab of ['detail', 'sheet', 'riwayat']) { await p.evaluate(x => { const e = document.querySelector('.drawer [data-dt="' + x + '"],.drawer [data-tab="' + x + '"]') || [...document.querySelectorAll('.drawer .dtabs button')].find(y => y.textContent.toLowerCase().startsWith(x === 'sheet' ? 'sheet unit' : x)); if (e) e.click(); }, tab); await p.waitForTimeout(500); await lihat('detail ' + st + ' ' + tab); } await p.keyboard.press('Escape'); await p.waitForTimeout(500); }
    assert.deepEqual([...new Set(sisa)], []);
    assert.ok(X.g.tab('Kontrak').some(k => k.StatusKontrak === 'CLOSE'), 'isi database tetap CLOSE');
  });

  await t.test('B6: kalimat baru di detail, Antrean kosong, Perlu Perhatian, lonceng, Beres-beres', async () => {
    await p.evaluate(() => { S.ux['m:perhatian'] = 0; go('antrian'); }); await p.waitForFunction(() => /Belum ada kontrak baru\. Kontrak baru dari sheet unit akan muncul di sini\./.test(document.querySelector('#content').textContent)); assert.match(await p.textContent('.top h1'), /^Antrean/); await foto(p, 'b-antrean');
    await p.evaluate(() => go('perhatian')); await p.waitForTimeout(400); assert.match(await p.textContent('#content'), /Kontrak muncul di sini bila terlambat, datanya kurang, atau berbeda dengan sheet unit\./);
    const n = X.g.tab('Notifikasi').find(x => x.Jenis === 'DIUBAH_LUAR'); assert.match(n.Pesan, /^Ada yang mengubah kolom UPDATE SI langsung di sheet\. SKM tidak menimpanya\. Cek dan pilih mana yang benar\. KL\./);
    const id = n.KontrakID; await p.evaluate(x => openDrawer(x), id); await p.waitForSelector('.drawer #dpushSI'); const h = await p.innerHTML('.drawer');
    for (const k of ['Pilih satu kendala yang paling menghambat. Setelah selesai, baru pilih yang berikutnya.', 'Beginilah tulisan yang akan muncul di sheet unit. Kalau ada kendala, kendalanya ditulis lebih dulu.', 'Ganti PIC di sini bisa dibatalkan dalam 8 detik.']) assert.ok(h.includes(k), k);
    assert.ok(!h.includes('otomatis menjadi PIC-nya'), 'ADMIN tidak otomatis jadi PIC'); await foto(p, 'b-detail'); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    const info = await p.evaluate(() => { const b = kontrakAktif().find(x => x.k.PIC === 'omPik'), r = S.me.role, a = S.me.alias; S.me.role = 'STAFF'; S.me.alias = 'Lain'; const x = infoPic(b.k); S.me.role = r; S.me.alias = a; return x; }); assert.match(info, /^Kalau Anda mengubah kontrak ini, Anda otomatis menjadi PIC-nya\./);
    // Beres-beres: belum mengisi → langsung tutup; sudah mengisi → kalimat ringkas
    await p.evaluate(() => bukaBeres()); await p.click('#bbMulai'); await p.waitForSelector('#bbKeluar'); await p.click('#bbKeluar'); await p.waitForFunction(() => !document.querySelector('.bbm'));
    await p.evaluate(() => bukaBeres()); await p.click('#bbMulai'); await p.waitForSelector('#bbSimpan'); await p.evaluate(() => { const c = document.querySelector('.bbm .chipf'); if (c) c.click(); }); await p.click('#bbSimpan'); await p.waitForFunction(() => /^2 dari/.test(document.querySelector('.bbtop b').textContent)); await p.click('#bbKeluar'); await p.waitForSelector('.bbdone');
    assert.match(await p.textContent('.bbdone'), /1 kontrak sudah lengkap\.\s*Sisanya bisa dilanjutkan nanti\./); await foto(p, 'b-beres'); await p.click('#bbTutup');
  });

  await t.test('HP: tombol Sheet unit utuh, tidak ada geser samping', async () => {
    const h = await buka(X, br, { width: 390, height: 844 }, true); await h.evaluate(() => go('gsheet')); await h.waitForSelector('[data-gupd]'); await h.waitForFunction(() => !document.querySelector('.loadov.lgo')); await h.waitForTimeout(600);
    const u = await h.evaluate(() => ({ luar: document.documentElement.scrollWidth - innerWidth, b: [...document.querySelectorAll('.gakt .btn,.gakt .iconbtn')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), e.scrollWidth - e.clientWidth]; }) }));
    assert.ok(u.luar <= 0); u.b.forEach(b => assert.ok(b[0] >= 0 && b[1] <= 390 && b[2] <= 1, JSON.stringify(u.b))); await h.evaluate(() => document.querySelector('.gakt').scrollIntoView({ block: 'center' })); await foto(h, 'b-hp'); assert.deepEqual(h.galat, []);
  });
  assert.deepEqual(p.galat, []);
});
