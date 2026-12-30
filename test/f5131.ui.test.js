// v5.13.1 · hasil sapu bersih: panel Filter & bar aksi tidak tertutup menu bawah (HP), pesan salah di kotaknya, menu kiri muat di laptop pendek, kode mesin jadi kalimat.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { chromium = null; }
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r).slice(0, 500)); return r.data; };
const BRIDGE = `<script>try{localStorage.setItem('skm-login-mode','kucing')}catch(e){}window.__jedaAntre=0.3;window.google={script:{get run(){let s,f;const p=new Proxy({},{get(t,k){if(k==='withSuccessHandler')return h=>{s=h;return p;};if(k==='withFailureHandler')return h=>{f=h;return p;};return(...a)=>{window.__gas(k,JSON.stringify(a)).then(r=>s&&s(JSON.parse(r)),e=>f&&f(e));};}});return p;}}};</script>`;
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Admin', alias: 'omPik', role: 'ADMIN' }));
  for (let i = 1; i <= 5; i++) ok(g.api(t, 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: 'KL.' + i + '/2026', JudulKontrak: 'Uji ' + i, EndCustomer: 'RSUD Contoh', NamaPelanggan: 'Telkom', NilaiKontrak: '640000000', JumlahLokasi: '31', UIC: 'SO-FF', PIC: i < 4 ? 'omPik' : '' } } }));
  return { g, t };
}
async function buka(g, opsi) {
  const browser = await chromium.launch(), ctx = await browser.newContext(opsi), page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(9000); page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.exposeFunction('__gas', async (k, a) => JSON.stringify(g.api(...JSON.parse(a))));
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + BRIDGE + g.ctx.UI_HTML;
  await page.route('http://skm.test/**', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  await page.goto('http://skm.test/'); await page.fill('#lu', 'admin'); await page.fill('#lp', 'Rahasia2026'); await page.click('#lbtn');
  await page.waitForSelector('.kpis', { timeout: 20000 }); await page.waitForSelector('.loadov', { state: 'detached', timeout: 15000 }).catch(() => {});
  return { browser, page, errors };
}
const kotak = (page, s) => page.$eval(s, e => { const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right }; });
const tenang = page => page.waitForTimeout(450);

test('HP v5.13.1: Filter & bar aksi bebas dari menu bawah, form tidak meloncat, pesan salah di kotaknya, ⋮ di kanan', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = siapkan(), { browser, page, errors } = await buka(g, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    // panel Filter: menu bawah menyingkir, isian terakhir (Segment) terlihat dan bisa disentuh
    await page.evaluate(() => go('kontrak')); await page.waitForSelector('#kfBtn'); await page.click('#kfBtn'); await tenang(page);   // langsung ditekan: halaman masih dalam animasi masuk
    assert.equal(await page.$eval('.bnav', e => getComputedStyle(e).display), 'none', 'menu bawah menyingkir saat Filter terbuka');
    assert.equal(await page.evaluate(() => { const r = document.querySelector('#kfseg').getBoundingClientRect(); return !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest('#kfPanel'); }), true, 'Segment tidak tertutup');
    await page.click('#kfTutup'); await tenang(page);
    assert.notEqual(await page.$eval('.bnav', e => getComputedStyle(e).display), 'none');
    // form: judul utuh, Simpan terlihat, pesan salah menempel di kotaknya
    await page.evaluate(() => openKontrakForm(null)); await page.waitForSelector('#kfSave'); await tenang(page);
    const s = await kotak(page, '#kfSave'); assert.ok(s.b <= 844 && s.t > 700, 'Simpan selalu terlihat ' + JSON.stringify(s));
    await page.click('#kfSave'); await page.waitForSelector('#fErrDekat');
    assert.equal(await page.textContent('#fErrDekat'), 'No. kontrak wajib diisi.');
    assert.equal(await page.getAttribute('#fNo', 'aria-invalid'), 'true');
    await page.fill('#fNo', 'UJI/1/2026'); assert.equal(await page.$('#fErrDekat'), null, 'pesan hilang saat diisi');
    await page.evaluate(() => { document.querySelector('#kform-root .drawer').scrollTop = 900; });
    await page.click('#kfSave'); await page.waitForSelector('#fErrDekat');
    assert.equal(await page.textContent('#fErrDekat'), 'Judul kontrak wajib diisi.');
    const j = await kotak(page, '#fJudul'); assert.ok(j.t > 50 && j.b < 780, 'form bergulir ke kotak yang salah ' + JSON.stringify(j));
    await page.fill('#fJudul', 'Judul'); await page.$eval('#fAddO', e => e.scrollIntoView({ block: 'center' }));
    const a = await page.$eval('#kform-root .drawer', e => e.scrollTop); await page.click('#fAddO');
    assert.ok(a > 300 && Math.abs(await page.$eval('#kform-root .drawer', e => e.scrollTop) - a) < 3, 'form tidak meloncat ke atas');
    await page.evaluate(() => closeKForm()); await tenang(page);
    // bar aksi: di atas menu bawah
    await page.evaluate(() => { document.querySelector('#content').insertAdjacentHTML('beforeend', '<div class="bulk" id="ujiBar"><b>1 nomor dipilih</b><span class="sp"></span><button class="btn sm pri">Daftarkan</button></div>'); window.scrollTo(0, 0); });
    const bar = await kotak(page, '#ujiBar'), nav = await kotak(page, '.bnav'); assert.ok(bar.b <= nav.t, 'bar tidak di belakang menu bawah');
    // detail satu kontrak: ⋮ di ujung kanan
    await page.evaluate(() => openDrawer(semuaKontrak()[0].k.KontrakID)); await page.waitForSelector('#dmore'); await tenang(page);
    assert.ok((await kotak(page, '#dmore')).r > 370, '⋮ di kanan');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('Laptop v5.13.1: menu kiri muat, bar pilih tidak menutup saringan, angka lencana lengkap, kode jadi kalimat, validasi merah', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = siapkan(), { browser, page, errors } = await buka(g, { viewport: { width: 1366, height: 768 } });
  try {
    // isi sheet unit menyusul sendiri → angka Perlu Perhatian di menu lengkap tanpa membuka halamannya
    await page.waitForFunction(() => !!S.sr, null, { timeout: 15000 });
    for (const h of [768, 620]) {
      await page.setViewportSize({ width: 1366, height: h }); await page.evaluate(() => go('sistem')); await tenang(page);
      assert.deepEqual(await page.evaluate(() => { const v = document.querySelector('#rail .nav').getBoundingClientRect(); return [...document.querySelectorAll('#rail .nav a')].filter(a => { const r = a.getBoundingClientRect(); return r.bottom > v.bottom + 1 || r.top < v.top - 1; }).map(a => a.dataset.full); }), [], 'semua menu terlihat di tinggi ' + h);
    }
    // sangat pendek: menu aktif tetap digulir ke layar + tanda masih ada menu lain
    await page.setViewportSize({ width: 1366, height: 440 }); await page.evaluate(() => go('sistem')); await tenang(page);
    assert.equal(await page.evaluate(() => { const v = document.querySelector('#rail .nav'), r = v.getBoundingClientRect(), a = v.querySelector('a.on').getBoundingClientRect(); return a.bottom <= r.bottom + 1 && a.top >= r.top - 1 && v.classList.contains('adaatas'); }), true);
    await page.setViewportSize({ width: 1366, height: 768 });
    // bar pilih di bawah saringan; rupiah satu baris
    await page.evaluate(() => go('kontrak')); await page.waitForSelector('.rowchk'); await page.click('.rowchk'); await page.waitForSelector('.bulk.kbk');
    assert.ok((await kotak(page, '.bulk.kbk')).t >= (await kotak(page, '.qk')).b, 'bar tidak menutup saringan');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('td.num')].filter(e => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map(z => Math.round(z.top))).size > 1; }).length), 0, 'rupiah tidak patah dua baris');
    // validasi = merah, bukan centang hijau
    await page.evaluate(() => { document.querySelectorAll('.toast').forEach(t => t.remove()); }); await page.click('#bulkGo');
    await page.waitForSelector('.toast.err'); assert.match(await page.textContent('.toast.err'), /Pilih PIC dulu/);
    // teks
    const r = await page.evaluate(() => ({
      si: ['BAST diproses dengan BAKD BAKD/12 (nomor perikatan menyusul) tahap BAST DONE tanggal 01/03/2026', 'BAST diproses dengan BAKD 12 / 2026 tahap Drafting Dokumen'].map(kelompokSI),
      grup: [namaGrup({ Grup: 'BAKD', KodeGrup: 'BAKD-0001' }), namaGrup({ Grup: 'EKSEPSI', KodeGrup: 'EKS-0002' })],
      huruf: ['MENUNGGU TTD', 'AO_SID NOK', 'DOKUMEN DI AR', 'REVISI BAST'].map(kalimat), tanpaUbah: bisaKecil('SID NOK'),
      gs: [pesanGs('Update ditahan: KOLOM_BERUBAH'), pesanGs('Update ditahan: PINDAH_UIC'), pesanGs('KOLOM_BERUBAH: tab dilewati'), pesanGs('3 baris cocok · 2 sel ditulis'), pesanGs('957 baris cocok · 0 sel akan ditulis · 51 alarm'), pesanGs('480 baris cocok · 3 sel akan ditulis · 12 alarm'), pesanGs('66 baris cocok · 0 sel akan ditulis')],
      gagal: gagalPerAlasan([{ baris: 9, no: '', err: ['No. kontrak kosong'] }]).replace(/<[^>]+>/g, ''),
      menu: menuList()[0][1], cari: (openPalette(), document.querySelector('#palq').value = 'dashboard', document.querySelector('#palq').dispatchEvent(new Event('input')), document.querySelector('#palr').textContent)
    }));
    assert.deepEqual(r.si, ['BAST Done', 'Drafting Dokumen']);
    assert.deepEqual(r.grup, ['BAKD-0001', 'BAST Eksepsi EKS-0002']);
    assert.deepEqual(r.huruf, ['Menunggu TTD', 'AO SID NOK', 'Dokumen di AR', 'Revisi BAST']);
    assert.equal(r.tanpaUbah, false, 'tidak menyarankan apa pun bila isinya singkatan semua');
    assert.deepEqual(r.gs, ['Belum ditulis: judul kolom di sheet berubah', 'Belum ditulis: UIC di sheet bukan FF', 'Judul kolom di sheet berubah: tab dilewati', '3 baris cocok dengan SKM. 2 sel ditulis.', '957 baris cocok dengan SKM. 51 perlu dicek.', '480 baris cocok dengan SKM. 3 sel akan ditulis. 12 perlu dicek.', '66 baris cocok dengan SKM. Tidak ada yang perlu ditulis.']);
    assert.match(r.gagal, /baris 9 · No\. kontrak kosong/);
    assert.equal(r.menu, 'Beranda'); assert.match(r.cari, /Beranda/, 'tetap ketemu dengan kata "dashboard"');
    // induk BAKD: tidak disuruh "aliaskan"
    const k = await page.evaluate(() => { const b = semuaKontrak()[0]; b.k.Grup = 'BAKD'; b.k.KodeGrup = 'BAKD-0001'; D.targets = [{ TargetID: 'T9', Nama: 'Mansol', Aktif: true }]; S.posisi[b.k.KontrakID] = { posisi: [], push: [], luarFF: [] }; return posisiSheetHtml(b.k.KontrakID); });
    assert.match(k, /tidak ada di sheet unit\. Itu wajar/); assert.doesNotMatch(k, /aliaskan/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('Laptop v5.13.1: tabel Kontrak ikut lebar kotaknya — menu terkunci / jendela sempit tidak menghilangkan kolom Umur & Nilai', { skip: !chromium, timeout: 120000 }, async () => {
  const { g } = siapkan(), { browser, page, errors } = await buka(g, { viewport: { width: 1366, height: 768 } });
  try {
    await page.evaluate(() => { if (!document.querySelector('.side').classList.contains('open')) document.querySelector('.nb.lock').click(); go('kontrak'); }); await page.waitForSelector('.kt-wrap tbody tr');
    const lihat = async w => { await page.setViewportSize({ width: w, height: 720 }); await tenang(page); return page.evaluate(() => {
      const k = document.querySelector('.kt-wrap').getBoundingClientRect(), tampak = e => e.getBoundingClientRect().width > 0;
      return { kolom: [...document.querySelectorAll('.kt-wrap thead th')].filter(tampak).filter(e => e.getBoundingClientRect().right <= k.right + 1).map(e => e.innerText.trim().split('\n')[0]).filter(Boolean), kartu: tampak(document.querySelector('.kcards')), geser: document.documentElement.scrollWidth - innerWidth }; }); };
    for (const [w, ada] of [[1440, ['Kontrak', 'Tahap', 'PIC', 'UIC', 'Umur di tahap', 'Nilai']], [1366, ['Kontrak', 'Tahap', 'PIC', 'UIC', 'Umur di tahap', 'Nilai']], [1280, ['Kontrak', 'Tahap', 'PIC', 'Umur di tahap', 'Nilai']]]) {
      const r = await lihat(w); for (const n of ada) assert.ok(r.kolom.includes(n), `lebar ${w}: kolom ${n} terlihat (${r.kolom})`); assert.equal(r.kartu, false); assert.ok(r.geser <= 0);
    }
    const s = await lihat(1024); assert.deepEqual([s.kartu, s.kolom.length, s.geser <= 0], [true, 0, true], 'sangat sempit → kartu');
    await page.click('.kcards .kc'); await page.waitForSelector('#dmore');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
