/* ================= v5.15.0 · Login piknik: gambar mana, dari mana datangnya, dan hidup-matinya =================
   Gambar & suara (±1,7 MB) TIDAK ada di halaman ini. Disimpan di file piknik.html di project Apps Script, diminta seperlunya
   (login.piknik), lalu disimpan di browser (IndexedDB) supaya kunjungan berikutnya langsung tampil.
   File tidak ada → piknik tidak ditawarkan. Gagal di tengah jalan → gambar kecil buram tetap jadi latar; login tetap jalan. */
const LoginPiknik = (() => {
  const KECIL = /*PIKNIK_KECIL*/{}, TIGA_JAM = 3 * 3600e3;
  let versi = '', slot = [], tanya = 0;                      // slot = [[ms mulai, 1 bila hujan], …] prakiraan BMKG per 3 jam

  /* ---------- gambar mana ---------- */
  const hujanPada = (t, s = slot) => { let h = 0; for (const [a, x] of s) if (a <= t && t < a + TIGA_JAM) h = x; if (s.length && s[0][0] > t && s[0][0] - t < TIGA_JAM) h = s[0][1]; return !!h; };
  /** hujan menang di jam berapa pun; 05.00–14.59 cerah; sisanya senja */
  const pilih = (d = new Date(), s = slot) => hujanPada(+d, s) ? 'hujan' : d.getHours() >= 5 && d.getHours() < 15 ? 'cerah' : 'senja';
  const basi = () => !slot.length || slot[slot.length - 1][0] + TIGA_JAM < Date.now();
  /** cuaca dari server kita (server yang bertanya ke BMKG, dengan simpanan). Gagal → anggap tidak hujan. */
  async function cekCuaca() { if (!basi() && Date.now() - tanya < 36e5) return; if (Date.now() - tanya < 3e5) return; tanya = Date.now(); try { const r = await call('login.cuaca'); if (r && r.slot) slot = r.slot; } catch (e) { /* tetap ikut jam */ } }

  /* ---------- simpanan di browser ---------- */
  let db = null;
  const bukaDb = () => db = db || Promise.race([new Promise(ok => { try { const q = indexedDB.open('skm-piknik', 1); q.onupgradeneeded = () => q.result.createObjectStore('b'); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => ok(null); } catch (e) { ok(null); } }), new Promise(ok => setTimeout(ok, 1200, null))]);
  const tr = async (cara, f) => { const d = await bukaDb(); if (!d) return null; return new Promise(ok => { try { const t = d.transaction('b', cara), q = f(t.objectStore('b')); t.oncomplete = () => ok(q ? q.result : null); t.onerror = t.onabort = () => ok(null); } catch (e) { ok(null); } }); };
  const baca = n => tr('readonly', o => o.get(versi + '/' + n)), simpan = (n, v) => tr('readwrite', o => { o.put(v, versi + '/' + n); });
  const bersihkan = () => tr('readwrite', o => { const q = o.getAllKeys(); q.onsuccess = () => q.result.forEach(k => { if (String(k).indexOf(versi + '/') !== 0) o.delete(k); }); });
  const punya = {};
  /** ambil(['inti','cerah']) → {inti:{…}, cerah:{…}}. Urutan: memori → browser → server (yang kurang saja, satu panggilan). */
  async function ambil(nama) {
    const h = {}, kurang = [];
    for (const n of nama) { const v = punya[n] || await baca(n); if (v) h[n] = punya[n] = v; else kurang.push(n); }
    if (kurang.length) {
      const r = await call('login.piknik', { bagian: kurang });
      if (!r || r.versi !== versi) throw new Error('versi piknik.html berbeda');
      for (const n of kurang) { if (!r.isi || !r.isi[n]) throw new Error('bagian ' + n + ' tidak ada'); h[n] = punya[n] = JSON.parse(r.isi[n]); simpan(n, h[n]); }
    }
    return h;
  }

  /**
   * Hidupkan di wadah. opt = { box (#login), panel() → kotak kaca, tenang, on() suara nyala?, kapan() → Date (tes) }.
   * Kelas di box: pk-css = kaca dari CSS (selama gambar belum siap / tanpa WebGL). data-cuaca = cerah | senja | hujan.
   */
  function buka(wadah, opt) {
    const box = opt.box, kecil = document.createElement('div'), lapis = document.createElement('div'); kecil.className = 'pk-kecil'; lapis.className = 'pk-lapis'; wadah.append(kecil, lapis);
    let mati = false, jeda = false, pk = null, kini = '', gambarKini = '', jam = 0, giliran = 0;
    const kapan = opt.kapan || (() => new Date()), gbr = {}, uri = x => 'data:image/webp;base64,' + x;
    const css = v => box.classList.toggle('pk-css', v); css(true);
    async function pasang() {
      const c = pilih(kapan()); box.classList.toggle('pk-bmkg', slot.length > 0); if (c === kini) return; const awal = !kini, no = ++giliran; kini = c;
      box.dataset.cuaca = c; kecil.style.backgroundImage = `url(${KECIL[c]})`; SuaraPiknik.latar(c);
      try {
        const a = await ambil(['inti', c]); if (mati || no !== giliran) return; const I = a.inti, K = c === 'cerah' ? 'C' : 'A'; gbr[c] = { gambar: uri(a[c].gambar), bawah: uri(a[c].bawah), topeng: uri(a[c].topeng), peta: uri(I.peta[K]) };
        if (!pk) pk = Piknik.buka(lapis, { aset: x => gbr[x], komposisi: I.komposisi, panel: opt.panel, tenang: opt.tenang, bunyi: (n, k, x) => SuaraPiknik.bunyi(n, k, x), tanpaGL: () => css(true) });
        await pk.ganti(c, !gambarKini); if (mati) return; gambarKini = pk.nama; pk.kaca(opt.panel()); lapis.classList.add('ada'); if (pk.gl) css(false); if (jeda) pk.jeda(true);
      } catch (e) { console.warn('Login piknik: gambar belum bisa diambil.', e && (e.message || e.pesan)); if (no === giliran && !awal) box.dataset.cuaca = gambarKini || c; }
      suara();
    }
    // suara diambil setelah gambar, dan hanya bila suara menyala
    let sudah = {}; async function suara() { if (mati || !opt.on() || !kini) return; const n = ['suara', 'suara-' + kini].filter(x => !sudah[x]); if (!n.length) return; n.forEach(x => { sudah[x] = 1; }); try { const r = await ambil(n); n.forEach(x => SuaraPiknik.isi(r[x])); } catch (e) { n.forEach(x => { sudah[x] = 0; }); } }
    const cek = () => { if (mati || jeda || document.hidden) return; cekCuaca().then(() => { if (!mati && !jeda) pasang(); }); };
    function mulaiJam() { clearInterval(jam); jam = setInterval(cek, 6e4); }
    // sentuhan
    const ttk = e => { const r = wadah.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    wadah.onpointermove = e => { if (!pk || !pk.nama) return; const z = pk.gerak(...ttk(e)); wadah.style.cursor = e.buttons ? 'grabbing' : z === 'pohon' || z === 'rumput' ? 'grab' : z ? 'pointer' : ''; };
    wadah.onpointerdown = e => { if (e.button || !pk || !pk.nama) return; const p = ttk(e); pk.gerak(...p); if (pk.pegang(...p)) { try { wadah.setPointerCapture(e.pointerId); } catch (_) { /* penunjuk sudah lepas */ } if (e.pointerType === 'mouse') e.preventDefault(); } };
    wadah.onpointerup = e => { if (!pk) return; pk.lepas(); if (e.pointerType !== 'mouse') pk.pergi(); };
    wadah.onpointercancel = wadah.onpointerleave = () => { if (pk) pk.pergi(); };
    bersihkan(); pasang(); cekCuaca().then(() => { if (!mati && !jeda) pasang(); }); mulaiJam();
    return {
      ukur() { if (pk && pk.nama) { pk.ukur(); pk.kaca(opt.panel()); } }, kaca() { if (pk) pk.kaca(opt.panel()); }, suara,
      hembus(k, lama) { if (pk) pk.hembus(k, lama); },
      jeda(v) { jeda = v; if (pk) pk.jeda(v); if (v) clearInterval(jam); else { mulaiJam(); cek(); } },
      tutup() { mati = true; clearInterval(jam); if (pk) pk.tutup(); pk = null; wadah.textContent = ''; wadah.onpointermove = wadah.onpointerdown = wadah.onpointerup = wadah.onpointercancel = wadah.onpointerleave = null; },
      get mesin() { return pk; }, get cuaca() { return kini; }, get gambar() { return gambarKini; }
    };
  }
  return {
    buka, pilih, hujanPada, ambil,
    /** dari jawaban boot: { versi, slot } (versi kosong = piknik.html belum dipasang / tidak cocok) */
    atur(p) { p = p || {}; versi = p.versi || ''; if (p.slot) { slot = p.slot; tanya = Date.now(); } },
    get ada() { return !!versi; }, get slot() { return slot; }
  };
})();
