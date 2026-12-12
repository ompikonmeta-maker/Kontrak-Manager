// Data contoh untuk gambar Panduan Pemula (bukan data asli). Dipakai oleh tools/manual/shots.js.
const { createGas } = require('../../test/helpers/fakegas');
const { createUnit } = require('../../test/helpers/fakeunit');
const ok = r => { if (!r.ok) throw new Error(JSON.stringify(r).slice(0, 400)); return r.data; };
const URL = 'https://script.google.com/macros/s/AKfycbCONTOH/exec';
const serial = d => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 864e5);
const hariLalu = n => serial(new Date(Date.now() - n * 864e5));
function seed() {
  const unit = createUnit({ url: URL, secret: 'r', nama: 'Mansol', tabs: { 'Data Mansol': [['No SPK', 'UIC TSAT 21/11', 'UIC TSAT', 'UPDATE SI', 'Nilai', 'SO'],
    ['KL.0112/TSAT/I/2026', 'SO-FF', '', '', 'Rp 2.480.000.000', ''], ['WO/0377/TSAT/X/2026', 'SO-FF', '', '', '5940000000', ''], ['KL.0140/TSAT/XI/2026', 'SO-FF', '', '', '780000000', '4100012345'],
    ['KL.0141/TSAT/XI/2026', 'FF', '', '', '325000000', ''], ['SPK-0052/TSAT/2026', 'SO-FF', '', '', '', ''], ['KL.0099/TSAT/IX/2026', 'COMM-ENS', '', '', '120000000', '']] } });
  const g = createGas({ units: [unit] }); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  const t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Sari Wulandari', alias: 'Sari', role: 'ADMIN' }));
  const akun = [['edo', 'Edo Pratama', 'Edo', 'STAFF'], ['bayu', 'Bayu Saputra', 'Bayu', 'STAFF'], ['rina', 'Rina Kusuma', 'Rina', 'VIEWER']];
  for (const [u, n, a, r] of akun) {
    ok(g.api(t, 'users.simpan', { baru: true, username: u, nama: n, alias: a, role: r, password: { mode: 'ketik', nilai: 'Sementara2026' } }));
    const tt = g.api(null, 'login', { username: u, password: 'Sementara2026' }).data.token; ok(g.api(tt, 'gantiPassword', { baru: 'Rahasia2026' }));
  }
  const pel = [['Dinkes NTT', 'Dinkes NTT'], ['PT Telkom Indonesia', 'PT Telkomsel'], ['Bank Jateng', 'Bank Jateng'], ['PT Pertamina', 'PT Pertamina Hulu'], ['Kemenkes', 'RSUD Kupang'],
    ['PT PLN', 'PLN UID Papua'], ['BPJS Kesehatan', 'BPJS Kesehatan'], ['PT Sawit Makmur', 'PT Sawit Makmur'], ['Pemprov Maluku', 'Diskominfo Maluku'], ['Bank BRI', 'Bank BRI']];
  const judul = ['Internet puskesmas 40 titik', 'Backhaul VSAT', 'Jaringan cabang', 'Link remote site', 'Telemedis RSUD', 'SCADA gardu', 'Kantor cabang 3T', 'Kebun & pabrik', 'Desa digital', 'ATM remote'];
  const tahap = ['Kompulir Eviden', 'Drafting Dokumen', 'Draft Review Customer', 'Sirkulir Dokumen', 'BAST Done'];
  const umur = [2, 5, 9, 12, 18, 25, 3, 7, 11, 16, 21, 30, 1, 4, 13, 8, 15, 6, 20, 10, 2, 17, 9, 27];
  const rows = umur.map((u, i) => {
    const p = pel[i % pel.length];
    const r = { baris: i + 2, no: `KL.${String(150 + i).padStart(4, '0')}/TSAT/${['IX', 'X', 'XI', 'XII'][i % 4]}/2026`, judul: judul[i % judul.length], pel: p[0], end: p[1],
      nilai: [2480, 5940, 780, 1250, 325, 610, 1900, 450, 3320, 870][i % 10] * 1e6, lok: (i % 7) * 5 + 3, pic: i % 3 === 2 ? 'Bayu' : 'Edo', tahap: tahap[i % 5], tgl: hariLalu(u) };
    if (i % 6 === 1) r.kend = 'Kendala Sisi Customer', r.ket = 'Menunggu tanda tangan pejabat customer';
    if (i % 9 === 4) r.kend = 'Revisi Dokumen', r.ket = 'Lampiran lokasi kurang 2 titik';
    if (i % 8 === 5) delete r.end, delete r.nilai;
    if (i % 11 === 7) r.pic = '';
    return r;
  });
  rows.push({ baris: 40, no: 'KL.0112/TSAT/I/2026', judul: 'Internet puskesmas', pel: 'Dinkes NTT', end: 'Dinkes NTT', nilai: 2480e6, lok: 40, pic: 'Edo', tahap: 'Kompulir Eviden', tgl: hariLalu(19) });
  rows.push({ baris: 41, no: 'WO/0377/TSAT/X/2026', judul: 'Backhaul', pel: 'PT Telkom Indonesia', end: 'PT Telkomsel', nilai: 5940e6, lok: 12, pic: 'Bayu', tahap: 'Draft Review Customer', tgl: hariLalu(9) });
  ok(g.api(t, 'upload.simpan', { mode: 'lewati', file: 'contoh.xlsx', rows, so: [{ baris: 40, no: 'KL.0112/TSAT/I/2026', j: 'SO', ono: 'SO-7310', lok: 40 }] }));
  const kol = [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: 'No SPK' }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: 'UIC TSAT' }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI' },
    { Field: 'NILAI', Arah: 'BACA', JudulHeader: 'Nilai' }, { Field: 'NO_ORDER', Arah: 'BACA', JudulHeader: 'SO' }];
  const id = ok(g.api(t, 'target.simpan', { target: { Nama: 'Mansol', WebAppUrl: URL, ModeTab: 'FIXED', TabNama: 'Data Mansol', FilterJudul: 'UIC TSAT 21/11', FilterTeks: 'FF' }, kolom: kol, rahasia: 'r' })).id;
  ok(g.api(t, 'target.tes', { id })); unit.ctx.skmPasang();
  ok(g.api(t, 'target.update', { id }));
  unit.edit('Data Mansol', 2, 4, 'BAST DONE', 'staf.mansol@contoh.co.id');
  ok(g.api(t, 'target.cek', { id }));
  return { g, t, unit, id };
}
module.exports = { seed };
