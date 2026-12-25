/* ================= Halaman mockup: tab, panggung login, suara, contoh animasi, usul, jawaban ================= */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], KUNCI = 'skm-mockup-login-3';
const REV2 = { 2: 'Pakai', 3: 'Baru', '4A': 'Mau', '4B': 'Mau', '4C': 'Mau', '4G': 'Mau', '4I': 'Mau', '4J': 'Mau', '5C': 'Setuju', '5D': 'Setuju', '5E': 'Setuju', '5F': 'Setuju', '5G': 'Setuju', '5H': 'Setuju', '5I': 'Setuju', '5J': 'Setuju', '5K': 'Setuju', '5L': 'Setuju', '6A': 'Mau', '6B': '1,5 detik' };   // jawaban omPik di rev 2
let S = { tab: 1, jw: { ...REV2 }, cat: '', kcg: 'empat' };
const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(S)); } catch (e) {} };
let kbT; const kabar = t => { const k = $('#kabar'); k.textContent = t; k.classList.add('on'); clearTimeout(kbT); kbT = setTimeout(() => k.classList.remove('on'), 2600); };
const teksBiasa = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');

/* ---------- pertanyaan ---------- */
const PAKAI = ['Pakai', 'Ubah sedikit', 'Tetap yang lama'], MAU = ['Mau', 'Tidak'], SETUJU = ['Setuju', 'Tidak'], GAYA = ['Pakai', 'Ubah sedikit', 'Tidak'];
const TANYA = [['Masih perlu jawaban', [['1', 'Login kucing', ['Berempat', 'Satu hitam', 'Ubah sedikit', 'Tetap yang lama']], ['2H', 'Sapaan cahaya (±2,4 detik)', GAYA], ['2J', 'Pilih kayu, diingat di perangkat', GAYA], ['5B', 'BAKD dan Eksepsi: pilih satu PIC di form', ['Setuju', 'Ubah sedikit']], ['6C', 'Halaman Ganti password ikut memakai kucing baru', ['Ikut', 'Tanpa kucing', 'Tetap yang lama']]]],
  ['Sudah dijawab di rev 2: login', [['2', 'Login tongkat baru', PAKAI], ['3', 'Suara kucing', ['Baru', 'Lama', 'Campur']], ['6A', 'Tulisan "Caps Lock menyala" muncul di bawah password', MAU], ['6B', 'Kucing loncat setelah berhasil: 1,5 detik (sekarang 1 detik)', ['1,5 detik', '1 detik']]]],
  ['Sudah dijawab: animasi di dalam SKM', CONTOH.DAFTAR.map(c => [c.id, c.t, MAU])], ['Sudah dijawab: usul kemudahan', USUL.filter(u => u.id !== '5B').map(u => [u.id, u.t, SETUJU])]];
const OPSI = {}; TANYA.forEach(([, d]) => d.forEach(([id, , o]) => { OPSI[id] = o; }));
const pil = id => `<span class="pl" role="radiogroup" aria-label="Jawaban ${id}" data-q="${id}">${OPSI[id].map((o, i) => `<button type="button" role="radio" aria-checked="${S.jw[id] === o}" data-o="${esc(o)}"${/^(Tidak|Tetap yang lama)$/.test(o) ? ' data-n="1"' : ''}>${esc(o)}</button>`).join('')}</span>`;
function segarJawaban() {
  $$('.pl[data-q]').forEach(p => $$('button', p).forEach(b => b.setAttribute('aria-checked', S.jw[p.dataset.q] === b.dataset.o)));
  const kurang = TANYA[0][1].filter(([k]) => !S.jw[k]).length; $('#jml').textContent = kurang ? `${kurang} belum dijawab` : 'Lengkap'; $('#jml').className = 'pil' + (kurang ? ' wr' : ' ok');
  $('#teks').textContent = teksJawaban(); simpan();
}
function teksJawaban() {
  const b = ['Jawaban mockup Login baru rev 3']; TANYA.forEach(([j, d]) => { b.push('', j + ':'); d.forEach(([id, t]) => b.push(`${id} ${teksBiasa(t)}: ${S.jw[id] || 'belum dipilih'}`)); });
  if (S.cat.trim()) b.push('', 'Catatan: ' + S.cat.trim()); return b.join('\n');
}
document.addEventListener('click', e => { const b = e.target.closest('.pl button'); if (!b) return; const id = b.parentElement.dataset.q; if (S.jw[id] === b.dataset.o) delete S.jw[id]; else S.jw[id] = b.dataset.o; segarJawaban(); });
document.addEventListener('keydown', e => { const b = e.target.closest && e.target.closest('.pl button'); if (!b || !/^Arrow(Left|Right)$/.test(e.key)) return; const k = $$('button', b.parentElement), i = (k.indexOf(b) + (e.key === 'ArrowRight' ? 1 : k.length - 1)) % k.length; k[i].focus(); e.preventDefault(); });

/* ---------- panggung login (tab 1 & 2) ---------- */
const layar = $('#layar'), isiL = $('#lgIsi'); let K = null, hp = false, tenang = REDUCED, longgar = !!window.UJI, sesi = 0, sesiForm = 0, tidurJ = 0, aktif = '', jawab = { ok: null, lama: 1100 };
const modeTab = () => S.tab === 2 ? 'tongkat' : 'kucing', nanti = (ms, f) => { const s = sesi; setTimeout(() => { if (s === sesi) f(); }, ms); };
function bukaLogin() {
  sesi++; clearInterval(tidurJ); layar.classList.toggle('hp', hp); isiL.innerHTML = Lumos.html({ nama: 'Status-Kontrak Manager', sub: 'Fulfillment-Service Integration', versi: '@VERSI@' });
  K = Lumos.buka(isiL.firstElementChild, { wadah: layar, mode: modeTab(), tenang, kucing: S.kcg, ketat: !longgar, tanpaFokus: true, kunci: 'skm-mockup-login-mode', kunciKayu: 'skm-mockup-login-kayu',
    login: (u, p) => new Promise(ya => { const s = ++sesiForm, ok = jawab.ok == null ? !/salah/i.test(p) : jawab.ok; setTimeout(() => { if (s === sesiForm) ya(ok ? { ok: true, user: { nama: 'omPik' } } : { ok: false, pesan: 'Username atau password salah.' }); }, jawab.lama); jawab = { ok: null, lama: 1100 }; }),
    selesai: () => { const b = $('#skmb'); b.innerHTML = logo('#E4E8EB') + '<b>SKM terbuka</b><span>Di SKM asli, layar "Memuat data kontrak" muncul di sini.</span>'; b.classList.add('on'); nanti(1900, () => { keadaan(''); K.ulang(); b.classList.remove('on'); }); } });
  const m = $('#login', isiL); new MutationObserver(() => { const t = m.classList.contains('mode-cat') ? 1 : 2; if (S.tab < 3 && t !== S.tab) pindah(t, true); }).observe(m, { attributes: true, attributeFilter: ['class'] });
  $$('input', m).forEach(i => i.addEventListener('pointerdown', () => { i.removeAttribute('inputmode'); if (aktif) { sesi++; keadaan(''); } }));   // orang mengetik sendiri: keyboard HP boleh muncul
}
const U = () => K.el.U, P = () => K.el.P, sentuh = matchMedia('(hover:none)').matches;
const fokus = i => { if (sentuh) i.setAttribute('inputmode', 'none'); i.focus({ preventScroll: true }); };
function ketik(i, teks, jeda, lalu) { fokus(i); i.value = ''; let n = 0; const s = sesi, maju = () => { if (s !== sesi) return; if (n >= teks.length) { if (lalu) lalu(); return; } i.value += teks[n++]; i.dispatchEvent(new Event('input', { bubbles: true })); setTimeout(maju, tenang ? 0 : jeda * (.7 + Math.random() * .7)); }; maju(); }
const isiDua = (p, lalu) => { U().value = 'ompik'; ketik(P(), p, 55, lalu); }, kirim = (ok, lama) => { jawab = { ok, lama }; K.el.form.requestSubmit(); };
const lepas = () => { if (document.activeElement && layar.contains(document.activeElement)) document.activeElement.blur(); };
/** bersihkan panggung sebelum satu keadaan dimulai */
function mulaiLagi() { sesi++; sesiForm++; clearInterval(tidurJ); $('#skmb').classList.remove('on'); K.ulang(); K.el.form.reset(); if (P().type === 'text') { P().type = 'password'; K.el.mata.setAttribute('aria-pressed', 'false'); } lepas(); Lumos.Sfx.unlock(); }
const nyala = lalu => { if (K.lit) { lalu(); return; } nanti(250, () => { K.cast(true); nanti(tenang ? 300 : 1500, lalu); }); };
const KEADAAN = {
  kucing: [['1A', 'Santai', () => { if (K.pentas) K.pentas.masuk(); }],
    ['1B', 'Username', () => ketik(U(), 'ompik.fulfillment', 170)],
    ['1C', 'Password', () => { U().value = 'ompik'; ketik(P(), 'rahasiaku', 230); }],
    ['1D', 'Password dilihat', () => isiDua('rahasiaku', () => nanti(500, () => K.el.mata.click()))],
    ['1E', 'Menunggu server', () => isiDua('rahasiaku', () => kirim(true, 7000))],
    ['1F', 'Password salah', () => isiDua('salah', () => kirim(false, 1000))],
    ['1G', 'Berhasil', () => isiDua('rahasiaku', () => kirim(true, 1000))],
    ['1H', 'Tertidur', () => { const f = () => { const p = K.pentas; if (p && !p.dielus) p.tidurkan(); }; f(); tidurJ = setInterval(f, 200); }]],
  tongkat: [['2A', 'Padam', () => { }], ['2B', 'Menyala (Lumos)', () => nyala(() => { })],
    ['2C', 'Mengetik', () => nyala(() => ketik(U(), 'ompik', 200, () => ketik(P(), 'rahasiaku', 180)))],
    ['2D', 'Menunggu server', () => nyala(() => isiDua('rahasiaku', () => kirim(true, 7000)))],
    ['2E', 'Password salah', () => nyala(() => isiDua('salah', () => kirim(false, 1000)))],
    ['2F', 'Berhasil: cahaya menyapa', () => nyala(() => isiDua('rahasiaku', () => kirim(true, 1000)))],
    ['2G', 'Dipadamkan (Nox)', () => nyala(() => nanti(700, () => K.cast(false)))],
    ['2K', 'Pilih kayu', () => nyala(() => K.bukaKayu(true))]] };
const keadaan = id => { aktif = id; $$('.kb[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === id)); };
const lebar = matchMedia('(min-width:1000px)');
function tombolKeadaan() {
  const alat = `<button type="button" class="kb" data-a="penuh">Layar penuh</button>${innerWidth > 640 ? `<button type="button" class="kb" data-a="hp" aria-pressed="${hp}">Ukuran HP</button>` : ''}<button type="button" class="kb" data-a="tenang" aria-pressed="${tenang}">Gerakan dikurangi</button>`;
  $('#ragam').innerHTML = [['1I', 'empat', 'Berempat'], ['1J', 'satu', 'Satu kucing hitam']].map(([l, k, t]) => `<button type="button" class="kb" data-r="${k}" aria-pressed="${S.kcg === k}"><i class="lb">${l}</i>${t}</button>`).join('');
  $('#kd').innerHTML = KEADAAN[modeTab()].map(([id, t]) => `<button type="button" class="kb" data-k="${id}" aria-pressed="false"${id === '1H' && tenang ? ' disabled title="Gerakan dikurangi: kucing tetap duduk"' : ''}><i class="lb">${id}</i>${t}</button>`).join('') + (lebar.matches ? '' : `<span class="kd-g">${alat}</span>`); $('#alat').innerHTML = lebar.matches ? alat : '';
}
lebar.addEventListener('change', () => { if (S.tab < 3) { const k = aktif; tombolKeadaan(); keadaan(k); } });
[$('#kd'), $('#alat')].forEach(w => w.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !K) return;
  if (b.dataset.k) { const f = KEADAAN[modeTab()].find(k => k[0] === b.dataset.k); mulaiLagi(); keadaan(b.dataset.k); f[2](); return; }
  if (b.dataset.a === 'penuh') { penuh(true); return; } if (b.dataset.a === 'hp') hp = !hp; else tenang = !tenang; tombolKeadaan(); bukaLogin(); }));
$('#ragam').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; S.kcg = b.dataset.r; simpan(); tombolKeadaan(); keadaan(''); bukaLogin(); });
function penuh(v) { layar.classList.toggle('penuh', v); $('#keluar').hidden = !v; document.body.style.overflow = v ? 'hidden' : ''; const d = document.documentElement; try { if (v && d.requestFullscreen) d.requestFullscreen().catch(() => { }); else if (!v && document.fullscreenElement) document.exitFullscreen().catch(() => { }); } catch (e) { } if (K) K.resize(); if (v) $('#keluar').focus({ preventScroll: true }); }
$('#keluar').onclick = () => penuh(false); document.addEventListener('keydown', e => { if (e.key === 'Escape' && layar.classList.contains('penuh')) penuh(false); }); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && layar.classList.contains('penuh')) penuh(false); });
new ResizeObserver(() => { if (K && S.tab < 3) K.resize(); }).observe(layar);
setInterval(() => { if (!K || S.tab > 2 || document.hidden) return; const i = K.info(), a = $('#angka'), catat = '<span>Ketik apa saja di form. Tidak ada yang dikirim atau disimpan; jangan pakai password asli.</span>';
  if (!i || i.ok === false) { a.innerHTML = catat; return; } const f = i.fps ? `<b>${Math.min(240, Math.round(i.fps))}</b> gambar per detik` : 'Mengukur…';
  a.innerHTML = (S.tab === 1 ? `<span>${f}</span>` : `<span>${f}</span><span>ketajaman <b>${i.tajam}%</b></span>`) + catat; }, 700);

/* ---------- 3 · suara ---------- */
const bunyi = f => () => { Lumos.Sfx.set(true); SfxLama.set(true); Lumos.Sfx.siapkan(); SfxLama.siapkan(); Lumos.Sfx.unlock(); SfxLama.unlock(); const s = $('#snd'); if (s) s.setAttribute('aria-pressed', 'true'); f(); };
let dkT; const diam = () => { clearTimeout(dkT); Lumos.Sfx.purr(0); SfxLama.purr(false); }, B = Lumos.Sfx, L = SfxLama;
const SUARA = [['3A', 'Berhasil masuk', 'Berempat bersahutan.', [['Lama', () => L.meow()], ['Baru', () => B.meow(), 1]]],
  ['3B', 'Mendengkur', 'Bunyi terus selama login terbuka, lebih keras waktu dielus. Diputar 7 detik.', [['Lama', () => { diam(); L.purr(true); dkT = setTimeout(diam, 7000); }], ['Baru', () => { diam(); B.purr(1); dkT = setTimeout(diam, 7000); }, 1], ['Stop', diam]]],
  ['3C', 'Password salah', 'Dulu kucing marah. Sekarang memelas.', [['Lama', () => L.growl()], ['Baru', () => B.sedih(), 1]]],
  ['3D', 'Menyapa', 'Suara kecil "mrrp?" waktu ada yang menarik. Dulu tidak ada.', [['Baru', () => B.miaw('tosca', 'tanya', 1), 1]]],
  ['3E', 'Menguap dan bersin', 'Menguap waktu mengantuk. Bersin kalau hidungnya diklik.', [['Menguap', () => B.miaw('kuning', 'nguap', 1), 1], ['Bersin', () => B.bersin(0), 1]]],
  ['3F', 'Suara tiap kucing', 'Klik satu nama beberapa kali: nadanya sedikit beda terus.', [['Biru', () => B.miaw('biru', 'biasa', 1), 1], ['Tosca', () => B.miaw('tosca', 'biasa', 1), 1], ['Oren', () => B.miaw('oren', 'biasa', 1), 1], ['Kuning', () => B.miaw('kuning', 'biasa', 1), 1]]],
  ['3G', 'Tongkat: menyala dan padam', 'Tidak saya ubah.', [['Lumos', () => B.lumos()], ['Nox', () => B.nox()]]]];
const PUTAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
$('#sr').innerHTML = SUARA.map(([id, t, k, b], i) => `<div class="sr-b"><i class="lb">${id}</i><div class="sr-t"><b>${t}</b><span>${k}</span></div><div class="sr-a">${b.map(([l, , c], j) => `<button type="button" class="bt main${c ? ' c2' : ''}" data-s="${i},${j}" aria-label="${l}: ${t}">${l === 'Stop' ? '' : PUTAR}${l}</button>`).join('')}</div></div>`).join('');
$('#sr').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; const [i, j] = b.dataset.s.split(',').map(Number); bunyi(SUARA[i][3][j][1])(); });

/* ---------- 4 · contoh animasi ---------- */
const hidup = {};
$('#dm').innerHTML = CONTOH.DAFTAR.map(c => `<article class="dk" id="c${c.id}"><div class="dk-k"><i class="lb">${c.id}</i><h2>${c.t}</h2><span class="srn${c.saran ? '' : ' t'}">${c.saran ? 'Saya sarankan' : 'Boleh, boleh tidak'}</span></div><div class="dk-p"></div><dl class="dk-c"><dt>Kapan</dt><dd>${c.kapan}</dd><dt>Sekarang</dt><dd>${c.skg}</dd><dt>Gunanya</dt><dd>${c.guna}</dd><dt>Lama</dt><dd>${c.lama}</dd></dl><div class="dk-b"><button type="button" class="bt kecil" data-u="${c.id}">Putar lagi</button>${pil(c.id)}</div></article>`).join('');
CONTOH.DAFTAR.forEach(c => { hidup[c.id] = CONTOH.hidupkan($('#c' + c.id + ' .dk-p'), c); });
$('#dm').addEventListener('click', e => { const b = e.target.closest('[data-u]'); if (b) hidup[b.dataset.u].ulang(true); });
if (!CONTOH.TENANG) { const io = new IntersectionObserver(x => x.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); hidup[e.target.closest('.dk').id.slice(1)].ulang(true); }), { threshold: .75 }); $$('#dm .dk-p').forEach(e => io.observe(e)); }

/* ---------- 5 · sapu bersih ---------- */
$('#ftbBesar').innerHTML = FOTO.besar.map(foto).join(''); $('#ftbKecil').innerHTML = FOTO.kecil.map(foto).join('');
function foto([n, c, w, h]) { return `<figure class="foto"><img src="${GAMBAR[n]}" width="${w}" height="${h}" loading="lazy" alt="${esc(teksBiasa(c))}"><figcaption>${c}</figcaption></figure>`; }
$('#bugKiri').innerHTML = BUG.slice(0, Math.ceil(BUG.length / 2)).map(x => `<li>${x}</li>`).join(''); $('#bugKanan').innerHTML = BUG.slice(Math.ceil(BUG.length / 2)).map(x => `<li>${x}</li>`).join(''); $('#bugLagi').innerHTML = BUG_LAGI.map(x => `<li>${x}</li>`).join('');
$('#us').innerHTML = USUL.map(u => `<article class="us${u.bug ? ' lbr' : ''}"><div class="us-k"><i class="lb">${u.id}</i><h3>${u.t}</h3><span class="pil${u.bug ? ' c2' : ''}">${u.bug ? 'Diubah di rev 3' : u.b}</span></div><div class="sb2"><div class="pn skg"><span class="pn-j">Sekarang</span>${u.skg}</div><div class="pn usl"><span class="pn-j">Usulan</span>${u.usl}</div></div>${pil(u.id)}</article>`).join('');
const lukis5 = () => { const v = $('#pic5').value; $('#ang5').innerHTML = [['Nomor Eksepsi', ''], ['Kontrak 1', 'Belum ada PIC'], ['Kontrak 2', 'Bagas'], ['Kontrak 3', 'Sari']].map(([n, p], i) => `<div class="brs"><span>${i ? n : '<b>' + n + '</b>'}</span>${v ? `<span class="brsp">${p && p !== v ? `<s class="mu">${p}</s>` : ''}<span class="pil c2">${v}</span></span>` : p ? `<span class="pil${i === 1 ? ' wr' : ''}">${p}</span>` : '<span class="mu">menunggu PIC</span>'}</div>`).join(''); };
$('#pic5').onchange = lukis5; lukis5();

/* ---------- 6 · jawaban ---------- */
$('#jwIsi').innerHTML = TANYA.map(([j, d]) => `<h3 class="kc-s" style="margin:16px 0 2px;font-weight:600">${j}</h3>${d.map(([id, t]) => `<div class="jw-b"><i class="lb">${id}</i><span>${t}</span>${pil(id)}</div>`).join('')}`).join('');
$$('[data-pil]').forEach(e => { e.outerHTML = pil(e.dataset.pil); });
$('#salin').onclick = async () => { const t = teksJawaban(); try { await navigator.clipboard.writeText(t); kabar('Jawaban disalin. Tempel di chat.'); } catch (e) { const r = document.createRange(); r.selectNodeContents($('#teks')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { } kabar(ok ? 'Jawaban disalin. Tempel di chat.' : 'Teks sudah diblok. Tekan Ctrl+C.'); } };
$('#ctt').addEventListener('input', e => { S.cat = e.target.value; segarJawaban(); });

/* ---------- tab ---------- */
const TAB = [['kucing', 'Login kucing'], ['tongkat', 'Login tongkat'], ['suara', 'Suara'], ['animasi', 'Animasi SKM'], ['sapu', 'Hasil sapu bersih'], ['jawaban', 'Jawaban']], HAL = ['hLogin', 'hLogin', 'hSuara', 'hAnimasi', 'hSapu', 'hJawab'];
$('#kpLogo').innerHTML = logo('var(--out)');
$('#tb').innerHTML = TAB.map(([, t], i) => `<button type="button" class="tb-b" role="tab" data-t="${i + 1}" aria-selected="false" aria-controls="${HAL[i]}"><b>${i + 1}</b>${t}</button>`).join('');
$('#tb').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) pindah(+b.dataset.t); });
$('#tb').addEventListener('keydown', e => { if (!/^Arrow(Left|Right)$/.test(e.key)) return; const n = (S.tab - 1 + (e.key === 'ArrowRight' ? 1 : 5)) % 6 + 1; pindah(n); $(`[data-t="${n}"]`).focus(); e.preventDefault(); });
function pindah(n, dariLogin, awal) {
  const dulu = S.tab, ganti = n !== dulu || awal; S.tab = n; $$('#tb [data-t]').forEach(b => { const v = +b.dataset.t === n; b.setAttribute('aria-selected', v); b.tabIndex = v ? 0 : -1; if (v && !awal) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  $('#alat').hidden = n > 2; [...new Set(HAL)].forEach(h => { $('#' + h).hidden = HAL[n - 1] !== h; }); if (n !== 3) diam();
  if (n < 3) { $$('[data-untuk]').forEach(e => { e.hidden = e.dataset.untuk !== modeTab(); }); if (ganti) { sesi++; clearInterval(tidurJ); $('#skmb').classList.remove('on'); tombolKeadaan(); keadaan(''); }
    if (!K) bukaLogin(); else { K.jeda(false); if (!dariLogin && K.mode !== modeTab()) { sesiForm++; K.ulang(); K.setMode(modeTab()); } K.resize(); } } else if (K) { K.jeda(true); if (layar.classList.contains('penuh')) penuh(false); }
  if (ganti && !awal && !dariLogin) scrollTo(0, 0); if (!awal) { try { history.replaceState(null, '', '#' + TAB[n - 1][0]); } catch (e) { } } simpan();
}
const dariHash = () => TAB.findIndex(t => '#' + t[0] === location.hash) + 1;
addEventListener('hashchange', () => { const n = dariHash(); if (n && n !== S.tab) pindah(n); });

/* ---------- mulai ---------- */
function mulai(d) { let l = {}; try { l = JSON.parse(localStorage.getItem(KUNCI) || '{}'); } catch (e) { } const a = d && d.jw ? d : l; if (a && a.kcg === 'satu') S.kcg = 'satu'; if (a && a.jw) { S.jw = Object.fromEntries(Object.entries(a.jw).filter(([k, v]) => OPSI[k] && OPSI[k].includes(v))); S.cat = String(a.cat || ''); if (a.tab >= 1 && a.tab <= 6) S.tab = a.tab; } $('#ctt').value = S.cat; segarJawaban(); pindah(dariHash() || S.tab, false, true); }
window.HAL = { get K() { return K; }, pindah, get S() { return S; } };
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ tab: S.tab, jw: S.jw, cat: S.cat, kcg: S.kcg })); if (hot && hot.ready) hot.ready(mulai); else mulai(hot && hot.data);
})();
