// Data contoh untuk PPT pengenalan SKM (semua nama, nomor, dan nilai karangan). Jam server tiruan digeser,
// jadi riwayat Feb-Des 2026 terbentuk lewat aksi SKM yang asli. "Hari ini" = Senin 28 Des 2026, 08.20 WIB.
const { createGas } = require('../../test/helpers/fakegas');
const { createUnit } = require('../../test/helpers/fakeunit');
const URL1 = 'https://script.google.com/macros/s/AKfycbCONTOH1/exec', URL2 = 'https://script.google.com/macros/s/AKfycbCONTOH2/exec';
const KINI = Date.parse('2026-12-28T08:20:00+07:00');
const ok = (r, k) => { if (!r.ok) throw new Error((k || '') + ' ' + JSON.stringify(r).slice(0, 500)); return r.data; };
// [no, judul, customer, end customer, nilai juta, lokasi, segment, pic, SO/MI, [tgl masuk tiap tahap: K D R S B T], kendala {jenis, tgl, detil}, detil]
const DATA = [
  ['KL.0021/TSAT/I/2026', 'Internet 12 kantor cabang', 'Bank Nusa Raya', 'Bank Nusa Raya', 1480, 12, 'ENS', 'Edo', 'SO 4100010021', ['02-03', '02-10', '02-16', '02-23', '03-02', '03-05']],
  ['KL.0024/TSAT/I/2026', 'VSAT kebun sawit', 'PT Sawit Makmur Abadi', 'PT Sawit Makmur Abadi', 860, 6, 'ENS', 'Bayu', 'SO 4100010024', ['02-12', '02-20', '02-27', '03-09', '03-16', '03-20']],
  ['WO/0033/TSAT/II/2026', 'Backhaul seluler 8 site', 'PT Lintas Seluler', 'PT Lintas Seluler', 3250, 8, 'OLOS', 'Dewi', 'MI 22-0133', ['03-04', '03-13', '03-23', '04-01', '04-09', '04-14']],
  ['KL.0038/TSAT/III/2026', 'Telemedis puskesmas', 'Dinkes Provinsi Timur', 'Dinkes Provinsi Timur', 2140, 24, 'GOS', 'Edo', 'SO 4100010038', ['04-06', '04-16', '04-27', '05-06', '05-15', '05-20']],
  ['SPK-0041/TSAT/2026', 'Link remote tambang', 'PT Tambang Cahaya', 'PT Tambang Cahaya', 1920, 3, 'ENS', 'Bayu', 'SO 4100010041', ['05-05', '05-13', '05-21', '05-29', '06-08', '06-11']],
  ['KL.0052/TSAT/V/2026', 'Internet sekolah terpencil', 'Dinas Pendidikan Selatan', 'Dinas Pendidikan Selatan', 1175, 30, 'GOS', 'Dewi', 'SO 4100010052', ['06-03', '06-15', '06-24', '07-02', '07-10', '07-15']],
  ['KL.0060/TSAT/VI/2026', 'Jaringan ATM remote', 'Bank Nusa Raya', 'Bank Nusa Raya', 940, 15, 'ENS', 'Edo', 'SO 4100010060', ['07-06', '07-14', '07-22', '07-30', '08-07', '08-12']],
  ['WO/0067/TSAT/VII/2026', 'Backhaul kepulauan', 'PT Lintas Seluler', 'PT Lintas Seluler', 4100, 11, 'OLOS', 'Bayu', 'MI 22-0167', ['08-04', '08-13', '08-24', '09-02', '09-11', '09-16']],
  ['KL.0074/TSAT/VIII/2026', 'SCADA gardu induk', 'PT Listrik Persada', 'UID Papua', 690, 5, 'ENS', 'Dewi', 'SO 4100010074', ['09-07', '09-15', '09-23', '10-01', '10-08', '10-13']],
  ['KL.0081/TSAT/IX/2026', 'Desa digital tahap 1', 'Diskominfo Kepulauan', 'Diskominfo Kepulauan', 2875, 40, 'GOS', 'Edo', 'SO 4100010081', ['10-05', '10-14', '10-22', '11-02', '11-10', '11-13']],
  ['KL.0088/TSAT/X/2026', 'Internet kapal patroli', 'Dinas Kelautan Utara', 'Dinas Kelautan Utara', 730, 4, 'GOS', 'Bayu', 'SO 4100010088', ['10-20', '10-28', '11-05', '11-13', '11-23', '11-27']],
  ['KL.0093/TSAT/X/2026', 'Kantor cabang 3T', 'BPR Mitra Desa', 'BPR Mitra Desa', 515, 9, 'LBCS', 'Dewi', 'SO 4100010093', ['11-02', '11-10', '11-18', '11-26', '12-04', '12-09']],
  ['KL.0096/TSAT/X/2026', 'Telemedis RSUD', 'RSUD Harapan Kupang', 'RSUD Harapan Kupang', 620, 2, 'GOS', 'Edo', 'SO 4100010096', ['11-04', '11-12', '11-20', '11-30', '12-08', '12-15']],
  // OPEN
  ['KL.0101/TSAT/XI/2026', 'Internet puskesmas 40 titik', 'Dinkes Provinsi Timur', 'Dinkes Provinsi Timur', 2480, 40, 'GOS', 'Edo', 'SO 4100010101', ['12-22'], null, 'Eviden 28/40 lokasi, sisa menunggu foto instalasi'],
  ['WO/0102/TSAT/XI/2026', 'Backhaul VSAT 12 site', 'PT Lintas Seluler', 'PT Lintas Seluler', 5940, 12, 'OLOS', 'Bayu', 'MI 22-0202', ['11-24', '12-07'], null, 'Draft BAST 80%, menunggu data teknis site 11'],
  ['KL.0103/TSAT/XI/2026', 'Jaringan cabang pembantu', 'Bank Nusa Raya', 'Bank Nusa Raya', 780, 8, 'ENS', 'Edo', 'SO 4100010103', ['11-18', '11-30', '12-10'], null, 'Draft dikirim ke customer 10 Des'],
  ['KL.0104/TSAT/XI/2026', 'Link remote site', 'PT Migas Hulu Jaya', 'PT Migas Hulu Jaya', 1250, 4, 'ENS', 'Dewi', 'SO 4100010104', ['11-16', '11-25', '12-03', '12-19'], null, 'Tanda tangan pihak 1 selesai'],
  ['KL.0105/TSAT/XI/2026', 'Telemedis RSUD tahap 2', 'Kemitraan Sehat', 'RSUD Harapan Kupang', 325, 3, 'GOS', 'Bayu', 'SO 4100010105', ['11-12', '11-20', '11-30', '12-08', '12-18'], null, 'BAST ditandatangani, siap serah terima AR'],
  ['KL.0106/TSAT/XI/2026', 'SCADA gardu tahap 2', 'PT Listrik Persada', 'UID Papua', 610, 5, 'ENS', 'Edo', 'SO 4100010106', ['11-10', '11-20'], ['REV_DOKUMEN', '12-09'], 'Lampiran lokasi kurang 2 titik'],
  ['KL.0107/TSAT/XII/2026', 'Kantor cabang 3T tahap 2', 'BPR Mitra Desa', 'BPR Mitra Desa', 1900, 14, 'LBCS', 'Dewi', 'SO 4100010107', ['12-14'], null, 'Eviden 9/14 lokasi'],
  ['KL.0108/TSAT/XII/2026', 'Internet kebun & pabrik', 'PT Sawit Makmur Abadi', 'PT Sawit Makmur Abadi', 450, 3, 'ENS', 'Bayu', 'SO 4100010108', ['12-01', '12-11'], ['KENDALA_CUST', '12-11'], 'Pejabat penanda tangan sedang cuti sampai 4 Jan'],
  ['KL.0109/TSAT/XII/2026', 'Desa digital tahap 2', 'Diskominfo Kepulauan', 'Diskominfo Kepulauan', 3320, 36, 'GOS', 'Dewi', 'SO 4100010109', ['12-02', '12-10', '12-20'], null, 'Review oleh PPK, target selesai 30 Des'],
  ['KL.0110/TSAT/XII/2026', 'ATM remote 20 titik', 'Bank Nusa Raya', 'Bank Nusa Raya', 870, 20, 'ENS', 'Edo', 'SO 4100010110', ['11-25', '12-03', '12-10', '12-16', '12-23'], null, 'Berkas lengkap di map biru'],
  ['KL.0111/TSAT/XII/2026', 'Internet sekolah tahap 2', 'Dinas Pendidikan Selatan', 'Dinas Pendidikan Selatan', 1340, 25, 'GOS', 'Dewi', 'SO 4100010111', ['12-04', '12-15'], null, ''],
  ['SPK-0112/TSAT/2026', 'Link cadangan tambang', 'PT Tambang Cahaya', 'PT Tambang Cahaya', 560, 2, 'ENS', 'Bayu', 'SO 4100010112', ['12-08', '12-17', '12-24'], null, 'Draft dikirim lewat email'],
  ['KL.0113/TSAT/XII/2026', 'Internet kapal penumpang', 'PT Pelayaran Biru', 'PT Pelayaran Biru', 2210, 7, 'ENS', 'Edo', 'SO 4100010113', ['12-17'], null, 'Menunggu eviden dari teknisi lapangan'],
  ['KL.0114/TSAT/XII/2026', 'Backup link kantor pusat', 'BPR Mitra Desa', 'BPR Mitra Desa', 295, 1, 'LBCS', 'Bayu', '', ['12-18'], null, ''],
  ['KL.0115/TSAT/XII/2026', 'Internet balai desa', 'Diskominfo Kepulauan', '', 0, 18, '', 'Dewi', '', ['12-21'], null, ''],
  ['KL.0116/TSAT/XII/2026', 'Telemedis kapal ambulans', 'RSUD Harapan Kupang', 'RSUD Harapan Kupang', 410, 2, 'GOS', '', 'SO 4100010116', ['12-23'], null, ''],
  // dipakai di contoh BAKD
  ['KL.0117/TSAT/XII/2026', 'Radio link pelabuhan A', 'PT Pelayaran Biru', 'PT Pelayaran Biru', 380, 2, 'ENS', 'Edo', 'SO 4100010117', ['12-22'], null, ''],
  ['KL.0118/TSAT/XII/2026', 'Radio link pelabuhan B', 'PT Pelayaran Biru', 'PT Pelayaran Biru', 420, 2, 'ENS', 'Edo', 'SO 4100010118', ['12-22'], null, ''],
];
const TAHAP = ['KOMPULIR', 'DRAFTING', 'REVIEW_CUST', 'SIRKULIR', 'BAST_DONE', 'TAKEOUT'];
function seed() {
  const H = ['No SPK', 'Customer', 'Pekerjaan', 'UIC TSAT', 'UPDATE SI', 'Nilai', 'SO', 'UIC TSAT 21/11'];
  const rp = j => j ? 'Rp ' + (j * 1e6).toLocaleString('id-ID') : '';
  const op = DATA.filter(d => d[9].length < 6), bar = d => [d[0], d[2], d[1], 'SO-FF', '', rp(d[4]), d[8], 'SO-FF'];
  const m = [H].concat(op.slice(0, 11).map(bar), [
    ['KL.0121/TSAT/XII/2026', 'Bank Nusa Raya', 'Kantor kas baru 6 titik', 'SO-FF', '', rp(675), 'SO 4100010121', 'SO-FF'],
    ['KL-0104-TSAT-XI-2026', 'PT Migas Hulu Jaya', 'Link remote site', 'SO-FF', '', rp(1250), 'SO 4100010104', 'SO-FF'],
    ['SPK-0122/TSAT/2026', 'PT Tambang Cahaya', 'Sewa perangkat darurat', 'SO-FF', '', rp(180), '', 'SO-FF'],
    ['KL.0090/TSAT/IX/2026', 'PT Lain Unit', 'Bukan milik FF', 'COMM-ENS', '', rp(120), '', 'COMM-ENS']]);
  const b = [['NO KONTRAK', 'PELANGGAN', 'UIC', 'UPDATE SI', 'NILAI', 'PIC UNIT']].concat(op.slice(9).map(d => [d[0], d[2], 'SO-FF', '', rp(d[4]), 'SO-FF']));
  const u1 = createUnit({ url: URL1, secret: 'r1', nama: 'Mansol', id: 'ID-MANSOL', tabs: { 'Data Mansol': m } });
  const u2 = createUnit({ url: URL2, secret: 'r2', nama: 'Billcom', id: 'ID-BILLCOM', tabs: { 'DES 2026': b } });
  const g = createGas({ units: [u1, u2] });
  const ke = (s, jam) => { const x = Date.parse('2026-' + s + 'T' + (jam || '09:00') + ':00+07:00'); g.clock.tambah(x - g.clock.now()); };
  ke('01-26'); g.ctx.setup();
  const pw = g.logs.join('\n').match(/password sementara: (\S+)/)[1];
  let t = g.api(null, 'login', { username: 'admin', password: pw }).data.token; ok(g.api(t, 'gantiPassword', { baru: 'Rahasia2026' }));
  ok(g.api(t, 'users.simpan', { username: 'admin', nama: 'Sari Wulandari', alias: 'Sari', role: 'ADMIN' }));
  for (const [u, n, a, r] of [['edo', 'Edo Pratama', 'Edo', 'STAFF'], ['bayu', 'Bayu Saputra', 'Bayu', 'STAFF'], ['dewi', 'Dewi Lestari', 'Dewi', 'STAFF'], ['rina', 'Rina Kusuma', '', 'VIEWER']]) {
    ok(g.api(t, 'users.simpan', { baru: true, username: u, nama: n, alias: a, role: r, password: { mode: 'ketik', nilai: 'Sementara2026' } }));
    const tt = g.api(null, 'login', { username: u, password: 'Sementara2026' }).data.token; ok(g.api(tt, 'gantiPassword', { baru: 'Rahasia2026' }));
  }
  let tok = {}, hari = '';
  const T = (u, tgl) => { if (hari !== tgl) { hari = tgl; tok = {}; } return tok[u] || (tok[u] = g.api(null, 'login', { username: u, password: 'Rahasia2026' }).data.token); };
  const akun = p => ({ Edo: 'edo', Bayu: 'bayu', Dewi: 'dewi' })[p] || 'admin';
  const K = no => g.tab('Kontrak').find(x => x.NoKontrak === no);
  const kop = (tk, no, o, data) => { const k = K(no), id = k.KontrakID, dari = n => g.tab(n).filter(x => x.KontrakID === id);
    return ok(g.api(tk, 'kontrak.op', { op: o, kid: id, versi: k.Version, bundle: { bast: dari('BAST'), order: dari('OrderInternal'), kend: dari('Kendala'), alias: dari('KontrakAlias') }, data }), no + ' ' + o); };
  const ev = [];
  DATA.forEach((d, i) => {
    const [no, judul, cust, end, nilai, lok, seg, pic, so, tgl, kd, detil] = d, mnt = String(5 + i).padStart(2, '0');
    tgl.forEach((x, n) => ev.push([x, '09:' + mnt, () => {
      if (n === 0) return ok(g.api(T('admin', x), 'kontrak.op', { op: 'kontrak.buat', data: { f: { NoKontrak: no, JudulKontrak: judul, NamaPelanggan: cust, EndCustomer: end, NilaiKontrak: nilai ? String(nilai * 1e6) : '', JumlahLokasi: String(lok), Segment: seg, PIC: pic, UIC: 'SO-FF', TahunProject: nilai ? '2026' : '' },
        orders: so ? so.split(', ').map(z => ({ JenisOrder: z.split(' ')[0], NoOrder: z.split(' ')[1] })) : [] } }), no);
      const id = g.tab('BAST').find(q => q.KontrakID === K(no).KontrakID).BASTID, data = { id, ke: TAHAP[n] };
      if (n === 4) data.TglBastDone = '2026-' + x; if (n === 5) { data.TglSertimAR = '2026-' + x; data.PenerimaAR = 'Tim AR'; }
      kop(T(akun(pic), x), no, 'bast.tahap', data);
    }]));
    if (kd) ev.push([kd[1], '10:' + mnt, () => kop(T(akun(pic), kd[1]), no, 'kendala.pilih', { Jenis: kd[0] })]);
    if (detil) { const x = kd ? kd[1] : tgl[tgl.length - 1]; ev.push([x, '11:' + mnt, () => kop(T(akun(pic), x), no, 'kontrak.ubah', { f: { UpdateDetil: detil } })]); }
  });
  ev.sort((a, c) => (a[0] + a[1] < c[0] + c[1] ? -1 : 1)).forEach(e => { ke(e[0], e[1]); e[2](); });
  // sheet unit
  ke('12-24', '14:00'); t = T('admin', '12-24b');
  const kol = (a, x) => [{ Field: 'KUNCI', Arah: 'KUNCI', JudulHeader: a[0] }, { Field: 'UIC', Arah: 'TULIS', JudulHeader: a[1] }, { Field: 'UPDATE_SI', Arah: 'TULIS', JudulHeader: 'UPDATE SI' }].concat(x);
  const tg = (Nama, WebAppUrl, TabNama, kolom, rahasia, FilterJudul) => { const id = ok(g.api(t, 'target.simpan', { target: { Nama, WebAppUrl, ModeTab: 'FIXED', TabNama, FilterJudul, FilterTeks: 'FF' }, kolom, rahasia })).id; ok(g.api(t, 'target.tes', { id })); return id; };
  const id1 = tg('Mansol', URL1, 'Data Mansol', kol(['No SPK', 'UIC TSAT'], [{ Field: 'NILAI', Arah: 'BACA', JudulHeader: 'Nilai' }, { Field: 'PELANGGAN', Arah: 'BACA', JudulHeader: 'Customer' }, { Field: 'JUDUL', Arah: 'BACA', JudulHeader: 'Pekerjaan' }, { Field: 'NO_ORDER', Arah: 'BACA', JudulHeader: 'SO' }]), 'r1', 'UIC TSAT 21/11');
  const id2 = tg('Billcom', URL2, 'DES 2026', kol(['NO KONTRAK', 'UIC'], [{ Field: 'NILAI', Arah: 'BACA', JudulHeader: 'NILAI' }, { Field: 'PELANGGAN', Arah: 'BACA', JudulHeader: 'PELANGGAN' }]), 'r2', 'PIC UNIT');
  u1.ctx.skmPasang(); u2.ctx.skmPasang();
  const upd = () => [id1, id2].forEach(id => ok(g.api(t, 'target.update', { id })));
  upd();
  [id1, id2].forEach(id => { const r = g.api(t, 'target.otomatis', { id, mode: 'UPDATE' }); if (!r.ok) console.log('otomatis', JSON.stringify(r).slice(0, 200)); });
  const iB = m.findIndex(r => r[0] === 'KL.0103/TSAT/XI/2026') + 1; u1.edit('Data Mansol', iB, 5, 'BAST DONE', 'staf.mansol@contoh.co.id');
  ke('12-27', '02:00'); t = T('admin', '12-27'); const bk = g.api(t, 'backup.jalankan', {}); if (!bk.ok) console.log('backup', JSON.stringify(bk).slice(0, 200));
  ke('12-28', '07:05'); try { g.ctx.sinkronOtomatis(); } catch (e) { console.log('oto', e.message); }
  g.clock.tambah(KINI - g.clock.now());
  return { g, u1, u2, id1, id2, K, kop, T, KINI, m, b };
}
module.exports = { seed, KINI };
if (require.main === module) { const t0 = Date.now(), x = seed(); console.log(Date.now() - t0, 'ms', x.g.tab('Kontrak').length); console.log(x.g.tab('Kontrak').map(k => [k.NoKontrak, k.TahapKontrak, k.StatusKontrak, k.PIC].join(' ')).join('\n')); console.log(x.g.tab('Antrian').map(a => a.NoKontrak + ' ' + a.Status)); console.log(x.g.tab('Notifikasi').map(n => n.Untuk + ' | ' + n.Judul).slice(0, 30)); console.log(x.g.tab('Ref_Kendala').map(k => k.Kode + '|' + k.Label + '|' + k.UicOtomatis + '|' + k.Arsipkan + '|' + k.MemicuReopen).join('\n')); console.log(x.u1.ss.sheets[0].data.map(r => r.join(' ; ')).join('\n')); }
