/**
 * SPI Python Bootcamp · penerima progres latihan.html ke Google Sheets.
 *
 * Tempel seluruh file ini di Ekstensi → Apps Script pada Google Sheet milik mentor,
 * lalu Deploy → Web app (Execute as: Me, Who has access: Anyone). Panduan: sheets/SETUP.md.
 *
 * Tab yang dibuat otomatis saat kiriman pertama (atau saat fungsi siapkan() dijalankan):
 *   Jawaban  satu baris per event dari peserta (append-only)
 *   Peserta  satu baris per participant_id + pertemuan (upsert, ringkasan terbaru)
 *   Rekap    hanya rumus; dihitung Sheets dari dua tab di atas
 *
 * Fungsi tanpa akhiran garis bawah dan tanpa SpreadsheetApp (parseKiriman, validasiEvent,
 * barisJawaban, gabungPeserta, amankan) murni dan diuji dengan Node: tests/test_code_gs.mjs.
 */

// Opsional. Jika diisi, latihan.html harus mengirim SHEETS_TOKEN yang sama.
// Ini hanya penyaring sederhana: siapa pun yang membuka latihan.html bisa membaca token-nya.
var KELAS_TOKEN = '';

var MAKS_BYTE = 50 * 1024;
var MAKS_JAWABAN = 5000;
var MAKS_EVENT = 50;
var TAB_JAWABAN = 'Jawaban';
var TAB_PESERTA = 'Peserta';
var TAB_REKAP = 'Rekap';

var KOLOM_JAWABAN = ['waktu_server', 'participant_id', 'nama', 'kode_kelas', 'pertemuan', 'id_soal', 'bagian',
  'benar', 'percobaan_ke', 'pakai_petunjuk', 'lihat_contoh_jawaban', 'jawaban', 'jenis', 'waktu_klien', 'event_id'];
// [kunci bagian dari latihan.html, judul kolom di tab Peserta]
var BAGIAN = [['1', 'bagian_1'], ['2', 'bagian_2'], ['3', 'bagian_3'], ['4', 'bagian_4'], ['5', 'bagian_5'],
  ['6', 'bagian_6'], ['E', 'ekstra'], ['7', 'bagian_7']];
var KOLOM_PESERTA = ['participant_id', 'pertemuan', 'nama', 'kode_kelas', 'pertama_dibuka', 'terakhir_aktif',
  'soal_dijawab', 'soal_benar', 'skor', 'skor_maks', 'selesai']
  .concat(BAGIAN.map(function (b) { return b[1]; }))
  .concat(['seq_terakhir']);
var JENIS = ['buka_sesi', 'periksa', 'petunjuk', 'lihat_jawaban', 'selesai', 'reset'];

/* ================= fungsi murni ================= */

function panjangUtf8(s) {
  var n = 0;
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xD800 && c <= 0xDBFF) { n += 4; i++; }
    else n += 3;
  }
  return n;
}

// Teks yang diawali = + - @ dibaca Sheets sebagai rumus; beri apostrof supaya tetap teks.
function amankan(v) {
  if (typeof v !== 'string') return v;
  return /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
}

function teks(v, maks) {
  if (v === null || v === undefined) return '';
  var s = String(v).replace(/\u0000/g, '');
  return s.length > maks ? s.slice(0, maks) : s;
}

function bilangan(v, min, maks) {
  var n = Number(v);
  if (!isFinite(n)) return 0;
  n = Math.round(n);
  return Math.max(min, Math.min(maks, n));
}

/**
 * Memecah body POST. Menerima {token, events:[...]} atau satu event.
 * Hasil: {ok:true, events:[...]} atau {ok:false, error:'...'}.
 */
function parseKiriman(body, tokenKelas) {
  if (typeof body !== 'string' || !body) return { ok: false, error: 'body kosong' };
  if (panjangUtf8(body) > MAKS_BYTE) return { ok: false, error: 'payload lebih dari 50 KB' };
  var data;
  try { data = JSON.parse(body); } catch (err) { return { ok: false, error: 'JSON tidak valid' }; }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: 'format tidak dikenal' };
  if (tokenKelas && data.token !== tokenKelas) return { ok: false, error: 'token kelas salah' };
  var list = Array.isArray(data.events) ? data.events : [data];
  if (!list.length) return { ok: false, error: 'tidak ada event' };
  if (list.length > MAKS_EVENT) return { ok: false, error: 'terlalu banyak event dalam satu kiriman' };
  var events = [], ditolak = [];
  for (var i = 0; i < list.length; i++) {
    var v = validasiEvent(list[i]);
    if (v.ok) events.push(v.ev); else ditolak.push(v.error);
  }
  if (!events.length) return { ok: false, error: 'semua event ditolak: ' + ditolak.join('; ') };
  return { ok: true, events: events, ditolak: ditolak };
}

/** Memeriksa dan merapikan satu event. Hasil: {ok, ev} atau {ok:false, error}. */
function validasiEvent(raw) {
  if (!raw || typeof raw !== 'object') return { ok: false, error: 'event bukan objek' };
  var pid = teks(raw.participant_id, 65); // 65: ID > 64 karakter tidak dipotong diam-diam, tetapi ditolak regex
  // UUID (mode normal) atau n-<hash> (mode memori: penyimpanan browser diblokir), jadi huruf+angka+strip.
  if (!/^[0-9A-Za-z-]{8,64}$/.test(pid)) return { ok: false, error: 'participant_id tidak valid' };
  var nama = teks(raw.nama, 200).replace(/\s+/g, ' ').trim();
  if (nama.length < 3 || nama.length > 60) return { ok: false, error: 'nama harus 3-60 karakter' };
  var kode = teks(raw.kode_kelas, 40).trim().toUpperCase();
  if (kode && !/^[A-Z0-9-]{1,20}$/.test(kode)) return { ok: false, error: 'kode_kelas tidak valid' };
  var pertemuan = teks(raw.pertemuan, 4);
  if (!/^\d{2}$/.test(pertemuan)) return { ok: false, error: 'pertemuan tidak valid' };
  var jenis = teks(raw.jenis, 20);
  if (JENIS.indexOf(jenis) < 0) return { ok: false, error: 'jenis tidak dikenal' };
  var idSoal = teks(raw.id_soal, 40);
  if (idSoal && !/^[A-Za-z0-9_-]+$/.test(idSoal)) return { ok: false, error: 'id_soal tidak valid' };
  var bagian = teks(raw.bagian, 4);
  if (bagian && !/^[A-Za-z0-9]+$/.test(bagian)) return { ok: false, error: 'bagian tidak valid' };
  var eid = teks(raw.eid, 65);
  if (eid && !/^[0-9a-fA-F-]{8,64}$/.test(eid)) return { ok: false, error: 'eid tidak valid' };

  var r = raw.ringkasan && typeof raw.ringkasan === 'object' ? raw.ringkasan : null;
  var ringkasan = null;
  if (r) {
    ringkasan = {
      soal_dijawab: bilangan(r.soal_dijawab, 0, 1000),
      soal_benar: bilangan(r.soal_benar, 0, 1000),
      skor: bilangan(r.skor, 0, 10000),
      skor_maks: bilangan(r.skor_maks, 0, 10000),
      selesai: r.selesai === true,
      bagian: {}
    };
    var rb = r.bagian && typeof r.bagian === 'object' ? r.bagian : {};
    BAGIAN.forEach(function (b) { if (rb[b[0]] !== undefined) ringkasan.bagian[b[0]] = bilangan(rb[b[0]], 0, 10000); });
  }
  return {
    ok: true,
    ev: {
      eid: eid,
      seq: bilangan(raw.seq, 0, 1e9),
      waktu_klien: teks(raw.waktu_klien, 40),
      participant_id: pid,
      nama: nama,
      kode_kelas: kode,
      pertemuan: pertemuan,
      jenis: jenis,
      id_soal: idSoal,
      bagian: bagian,
      benar: jenis === 'periksa' && typeof raw.benar === 'boolean' ? raw.benar : '',
      percobaan_ke: bilangan(raw.percobaan_ke, 0, 100000),
      pakai_petunjuk: raw.pakai_petunjuk === true,
      lihat_contoh_jawaban: raw.lihat_contoh_jawaban === true,
      jawaban: teks(raw.jawaban, MAKS_JAWABAN),
      ringkasan: ringkasan
    }
  };
}

/** Satu baris tab Jawaban, urutan sama dengan KOLOM_JAWABAN. */
function barisJawaban(ev, waktu) {
  return [waktu, ev.participant_id, amankan(ev.nama), teksTetap(ev.kode_kelas), teksTetap(ev.pertemuan), ev.id_soal, ev.bagian,
    ev.benar, ev.percobaan_ke, ev.pakai_petunjuk, ev.lihat_contoh_jawaban, amankan(ev.jawaban), ev.jenis,
    amankan(ev.waktu_klien), ev.eid];
}

/**
 * Baris tab Peserta setelah event diterapkan. `lama` = baris yang sudah ada (array) atau null.
 * Nama/kode kelas/terakhir_aktif selalu diperbarui; angka ringkasan hanya diganti oleh event
 * yang seq-nya tidak lebih lama dari yang sudah tercatat (kiriman antrean bisa datang terlambat).
 */
function gabungPeserta(lama, ev, waktu) {
  var idx = {};
  KOLOM_PESERTA.forEach(function (k, i) { idx[k] = i; });
  var row = lama ? lama.slice() : KOLOM_PESERTA.map(function () { return ''; });
  while (row.length < KOLOM_PESERTA.length) row.push('');
  row[idx.participant_id] = ev.participant_id;
  row[idx.pertemuan] = teksTetap(ev.pertemuan);
  row[idx.nama] = amankan(ev.nama);
  row[idx.kode_kelas] = teksTetap(ev.kode_kelas);
  if (!lama || row[idx.pertama_dibuka] === '' || row[idx.pertama_dibuka] === null) row[idx.pertama_dibuka] = waktu;
  row[idx.terakhir_aktif] = waktu;
  var seqLama = Number(row[idx.seq_terakhir]) || 0;
  if (ev.ringkasan && ev.seq >= seqLama) {
    var r = ev.ringkasan;
    row[idx.soal_dijawab] = r.soal_dijawab;
    row[idx.soal_benar] = r.soal_benar;
    row[idx.skor] = r.skor;
    row[idx.skor_maks] = r.skor_maks;
    row[idx.selesai] = r.selesai;
    BAGIAN.forEach(function (b) { if (r.bagian[b[0]] !== undefined) row[idx[b[1]]] = r.bagian[b[0]]; });
    row[idx.seq_terakhir] = ev.seq;
  }
  return row;
}

// Sheets mengubah teks "01" menjadi angka 1; kunci dinormalkan supaya baris yang sama tetap ditemukan.
function kunciPeserta(pid, pertemuan) {
  var p = String(pertemuan).replace(/^'/, '');
  return pid + '|' + (p.length < 2 ? ('00' + p).slice(-2) : p);
}

// Apostrof di depan membuat Sheets menyimpan "01" sebagai teks, bukan angka 1.
function teksTetap(s) { return s === '' ? '' : "'" + s; }

/* ================= lapisan Apps Script ================= */

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return jsonOut_({ status: 'ok', pesan: 'Penerima progres SPI aktif.' });
}

function doPost(e) {
  var body = e && e.postData && typeof e.postData.contents === 'string' ? e.postData.contents : '';
  var p = parseKiriman(body, KELAS_TOKEN);
  if (!p.ok) return jsonOut_({ ok: false, error: p.error });
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return jsonOut_({ ok: false, error: 'server sibuk, coba lagi' });
  try {
    var n = tulis_(SpreadsheetApp.getActiveSpreadsheet(), p.events, new Date());
    return jsonOut_({ ok: true, ditulis: n, ditolak: p.ditolak.length });
  } finally {
    lock.releaseLock();
  }
}

/** Jalankan sekali dari editor (opsional) untuk membuat tab dan rumus Rekap sebelum kelas. */
function siapkan() {
  siapkan_(SpreadsheetApp.getActiveSpreadsheet());
}

function siapkan_(ss) {
  var j = ss.getSheetByName(TAB_JAWABAN);
  if (!j) {
    j = ss.insertSheet(TAB_JAWABAN);
    j.getRange(1, 1, 1, KOLOM_JAWABAN.length).setValues([KOLOM_JAWABAN]).setFontWeight('bold');
    j.setFrozenRows(1);
  }
  var p = ss.getSheetByName(TAB_PESERTA);
  if (!p) {
    p = ss.insertSheet(TAB_PESERTA);
    p.getRange(1, 1, 1, KOLOM_PESERTA.length).setValues([KOLOM_PESERTA]).setFontWeight('bold');
    p.setFrozenRows(1);
  }
  if (!ss.getSheetByName(TAB_REKAP)) buatRekap_(ss.insertSheet(TAB_REKAP));
  return { jawaban: j, peserta: p };
}

// Rekap hanya berisi rumus; nilainya dihitung Sheets dari tab Peserta dan Jawaban.
// Kolom Peserta: A participant_id, B pertemuan, C nama, D kode_kelas, G soal_dijawab, I skor, J skor_maks, K selesai.
// Kolom Jawaban: F id_soal, H benar, M jenis.
function buatRekap_(sh) {
  sh.getRange('A1').setValue('Per kelas').setFontWeight('bold');
  sh.getRange('A2').setFormula('=IFERROR(QUERY(Peserta!A1:T, "select D, count(A), avg(G), avg(I), min(I), max(I), max(J) ' +
    'where A is not null group by D order by D label D \'kode_kelas\', count(A) \'peserta\', avg(G) \'rata-rata soal dijawab\', ' +
    'avg(I) \'rata-rata skor\', min(I) \'skor terendah\', max(I) \'skor tertinggi\', max(J) \'skor maks\'", 1), "Belum ada data")');
  sh.getRange('I1').setValue('Sudah selesai semua').setFontWeight('bold');
  sh.getRange('I2').setFormula('=IFERROR(QUERY(Peserta!A1:T, "select D, count(A) where A is not null and K = true ' +
    'group by D order by D label D \'kode_kelas\', count(A) \'peserta selesai\'", 1), "Belum ada")');
  sh.getRange('L1').setValue('Per soal').setFontWeight('bold');
  sh.getRange('L2:P2').setValues([['id_soal', 'kali diperiksa', 'diperiksa benar', 'peserta mencoba', 'lihat jawaban']]).setFontWeight('bold');
  sh.getRange('L3').setFormula('=IFERROR(SORT(UNIQUE(FILTER(Jawaban!F2:F, Jawaban!M2:M = "periksa"))), "")');
  sh.getRange('M3').setFormula('=ARRAYFORMULA(IF(L3:L = "", , COUNTIFS(Jawaban!F2:F, L3:L, Jawaban!M2:M, "periksa")))');
  sh.getRange('N3').setFormula('=ARRAYFORMULA(IF(L3:L = "", , COUNTIFS(Jawaban!F2:F, L3:L, Jawaban!M2:M, "periksa", Jawaban!H2:H, TRUE)))');
  sh.getRange('O3').setFormula('=ARRAYFORMULA(IF(L3:L = "", , COUNTIFS(Jawaban!F2:F, L3:L, Jawaban!M2:M, "periksa", Jawaban!I2:I, 1)))');
  sh.getRange('P3').setFormula('=ARRAYFORMULA(IF(L3:L = "", , COUNTIFS(Jawaban!F2:F, L3:L, Jawaban!M2:M, "lihat_jawaban")))');
  sh.setFrozenRows(2);
}

function tulis_(ss, events, waktu) {
  var t = siapkan_(ss);
  var cache = CacheService.getScriptCache();
  var keys = events.map(function (ev) { return ev.eid ? 'e:' + ev.eid : null; }).filter(Boolean);
  var sudah = keys.length ? cache.getAll(keys) : {};
  var baru = events.filter(function (ev) { return !(ev.eid && sudah['e:' + ev.eid]); });
  if (!baru.length) return 0;

  var j = t.jawaban;
  j.getRange(j.getLastRow() + 1, 1, baru.length, KOLOM_JAWABAN.length)
    .setValues(baru.map(function (ev) { return barisJawaban(ev, waktu); }));

  var p = t.peserta;
  var last = p.getLastRow();
  var data = last > 1 ? p.getRange(2, 1, last - 1, KOLOM_PESERTA.length).getValues() : [];
  var posisi = {};
  data.forEach(function (row, i) { posisi[kunciPeserta(row[0], String(row[1]))] = i; });
  var berubah = {};
  baru.forEach(function (ev) {
    var k = kunciPeserta(ev.participant_id, ev.pertemuan);
    var i = posisi[k];
    if (i === undefined) { i = data.length; data.push(null); posisi[k] = i; }
    data[i] = gabungPeserta(data[i], ev, waktu);
    berubah[i] = true;
  });
  Object.keys(berubah).forEach(function (i) {
    p.getRange(Number(i) + 2, 1, 1, KOLOM_PESERTA.length).setValues([data[i]]);
  });

  var tandai = {};
  baru.forEach(function (ev) { if (ev.eid) tandai['e:' + ev.eid] = '1'; });
  if (Object.keys(tandai).length) cache.putAll(tandai, 21600);
  return baru.length;
}
