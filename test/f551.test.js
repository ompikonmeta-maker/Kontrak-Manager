// v5.5.1 · login tidak terhalang proses lain yang memegang kunci; pesan sibuk menyebut pemegang kunci.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGas } = require('./helpers/fakegas');
function siapkan() {
  const g = createGas(); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token;
  assert.equal(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }).ok, true);
  return g;
}
function kunciDipegang(g, oleh) {
  // proses lain memegang kunci: tryLock selalu gagal; pemegang tercatat di cache
  g.ctx.LockService = { getScriptLock: () => ({ tryLock: () => false, waitLock() { throw new Error('timeout'); }, releaseLock() {}, hasLock: () => false }) };
  g.ctx.CacheService.getScriptCache().put('kunciOleh', JSON.stringify({ n: oleh, t: Date.now() - 95000 }), 600);
}

test('v5.5.1: versi', () => { assert.equal(siapkan().ctx.APP.VERSI, '5.11.0'); });

test('v5.5.1: password benar tetap bisa login walau kunci dipegang proses lain', () => {
  const g = siapkan(); kunciDipegang(g, 'sinkron otomatis');
  const r = g.api(null, 'login', { username: 'admin', password: 'Rahasia2026' });
  assert.equal(r.ok, true, JSON.stringify(r)); assert.ok(r.data.token); assert.equal(r.data.user.username || r.data.user.Username || 'admin', 'admin');
  // sesi yang didapat bisa dipakai membaca
  assert.equal(g.api(r.data.token, 'me').ok, true);
});

test('v5.5.1: password salah saat kunci dipegang → SIBUK menyebut pemegangnya (hitungan salah tidak hilang diam-diam)', () => {
  const g = siapkan(); kunciDipegang(g, 'scan pagi Perlu Perhatian');
  const r = g.api(null, 'login', { username: 'admin', password: 'salah-sekali' });
  assert.equal(r.ok, false); assert.equal(r.kode || (r.error && r.error.kode), 'SIBUK', JSON.stringify(r));
  assert.match(JSON.stringify(r), /scan pagi Perlu Perhatian, sudah 1 menit 3\d detik/);
});

test('v5.5.1: kunci normal → login mencatat LoginTerakhir & penanda kunci dilepas', () => {
  const g = siapkan();
  assert.equal(g.api(null, 'login', { username: 'admin', password: 'Rahasia2026' }).ok, true);
  assert.ok(g.tab('Users')[0].LoginTerakhir);
  assert.equal(g.ctx.CacheService.getScriptCache().get('kunciOleh'), null);
});
