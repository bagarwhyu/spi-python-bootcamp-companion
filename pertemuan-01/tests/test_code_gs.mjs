// Uji sheets/Code.gs di Node dengan SpreadsheetApp, LockService, CacheService, ContentService tiruan.
// Jalankan: node --test tests/test_code_gs.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../sheets/Code.gs', import.meta.url), 'utf8');

// Sheets menyimpan teks berawalan apostrof sebagai teks tanpa apostrofnya; tiruan meniru itu.
const asCell = v => (typeof v === 'string' && v.startsWith("'") ? v.slice(1) : v);

function makeSheet(name) {
  const cells = []; // cells[r][c], 0-based
  const formulas = {};
  const sh = {
    name, cells, formulas, frozen: 0,
    getLastRow: () => cells.length,
    setFrozenRows: n => { sh.frozen = n; },
    getRange(a, b, nr = 1, nc = 1) {
      let r0, c0;
      if (typeof a === 'string') {
        const m = /^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/.exec(a);
        const col = s => [...s].reduce((x, ch) => x * 26 + ch.charCodeAt(0) - 64, 0) - 1;
        r0 = +m[2] - 1; c0 = col(m[1]);
        if (m[3]) { nr = +m[4] - +m[2] + 1; nc = col(m[3]) - c0 + 1; }
      } else { r0 = a - 1; c0 = b - 1; }
      const range = {
        setValues(vals) {
          assert.equal(vals.length, nr, `jumlah baris setValues ${name}`);
          vals.forEach((row, i) => {
            assert.equal(row.length, nc, `jumlah kolom setValues ${name}`);
            cells[r0 + i] = cells[r0 + i] || [];
            row.forEach((v, j) => { cells[r0 + i][c0 + j] = asCell(v); });
          });
          return range;
        },
        setValue(v) { return range.setValues([[v]]); },
        setFormula(f) { formulas[`${r0},${c0}`] = f; return range; },
        setFontWeight() { return range; },
        getValues() {
          return Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => {
            const v = (cells[r0 + i] || [])[c0 + j];
            return v === undefined ? '' : v;
          }));
        },
      };
      return range;
    },
  };
  return sh;
}

function load() {
  const sheets = {};
  const ss = {
    getSheetByName: n => sheets[n] || null,
    insertSheet: n => (sheets[n] = makeSheet(n)),
  };
  const cacheStore = {};
  const lockLog = [];
  const ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss },
    LockService: { getScriptLock: () => ({ tryLock: ms => { lockLog.push('lock:' + ms); return true; }, releaseLock: () => lockLog.push('release') }) },
    CacheService: { getScriptCache: () => ({
      getAll: keys => Object.fromEntries(keys.filter(k => k in cacheStore).map(k => [k, cacheStore[k]])),
      putAll: obj => Object.assign(cacheStore, obj),
    }) },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: t => ({ text: t, setMimeType() { return this; } }),
    },
  };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return { ctx, sheets, lockLog, cacheStore };
}

const PID = '3f2b8c1e-1d2a-4c3b-9e8f-0a1b2c3d4e5f';
const ev = (o = {}) => ({
  eid: crypto.randomUUID(), seq: 1, waktu_klien: '2026-12-14T08:00:00.000Z', participant_id: PID,
  nama: 'Peserta Uji', kode_kelas: 'SPI-HNY-A', pertemuan: '01', jenis: 'periksa', id_soal: 'p1-info', bagian: '1',
  benar: true, percobaan_ke: 1, pakai_petunjuk: false, lihat_contoh_jawaban: false, jawaban: 'A. Nama dan skor',
  ringkasan: { soal_dijawab: 1, soal_benar: 1, skor: 1, skor_maks: 57, selesai: false, bagian: { 1: 1, 2: 0, E: 0 } },
  ...o,
});
const post = (ctx, body) => JSON.parse(ctx.doPost({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) } }).text);

test('doGet mengembalikan status ok', () => {
  const { ctx } = load();
  assert.equal(JSON.parse(ctx.doGet().text).status, 'ok');
});

test('kiriman pertama membuat tiga tab, header, dan rumus Rekap', () => {
  const { ctx, sheets, lockLog } = load();
  const r = post(ctx, { events: [ev()] });
  assert.deepEqual(r, { ok: true, ditulis: 1, ditolak: 0 });
  assert.deepEqual(Object.keys(sheets).sort(), ['Jawaban', 'Peserta', 'Rekap']);
  assert.deepEqual(sheets.Jawaban.cells[0].slice(0, 12), ['waktu_server', 'participant_id', 'nama', 'kode_kelas', 'pertemuan',
    'id_soal', 'bagian', 'benar', 'percobaan_ke', 'pakai_petunjuk', 'lihat_contoh_jawaban', 'jawaban']);
  const fs = Object.values(sheets.Rekap.formulas);
  assert.ok(fs.length >= 6 && fs.every(f => f.startsWith('=')), 'Rekap berisi rumus');
  assert.ok(fs.some(f => f.includes('QUERY(Peserta!')) && fs.some(f => f.includes('COUNTIFS(Jawaban!')));
  assert.equal(sheets.Rekap.cells.flat().filter(v => typeof v === 'number').length, 0, 'Rekap tidak diisi angka oleh skrip');
  assert.deepEqual(lockLog, ['lock:20000', 'release']);
});

test('baris Jawaban sesuai kolom', () => {
  const { ctx, sheets } = load();
  post(ctx, { events: [ev({ jawaban: 'x'.repeat(7000) })] });
  const row = sheets.Jawaban.cells[1];
  const H = sheets.Jawaban.cells[0];
  const get = k => row[H.indexOf(k)];
  assert.equal(Object.prototype.toString.call(get('waktu_server')), '[object Date]'); // Date dari realm vm
  assert.equal(get('participant_id'), PID);
  assert.equal(get('nama'), 'Peserta Uji');
  assert.equal(get('kode_kelas'), 'SPI-HNY-A');
  assert.equal(get('pertemuan'), '01');
  assert.equal(get('id_soal'), 'p1-info');
  assert.equal(get('bagian'), '1');
  assert.equal(get('benar'), true);
  assert.equal(get('percobaan_ke'), 1);
  assert.equal(get('pakai_petunjuk'), false);
  assert.equal(get('lihat_contoh_jawaban'), false);
  assert.equal(get('jawaban').length, 5000, 'jawaban dipotong 5000 karakter');
  assert.equal(get('jenis'), 'periksa');
});

test('Peserta: upsert per participant_id, pertama_dibuka tetap, ringkasan terbaru', () => {
  const { ctx, sheets } = load();
  post(ctx, { events: [ev({ jenis: 'buka_sesi', id_soal: '', bagian: '', benar: null, seq: 1, ringkasan: { soal_dijawab: 0, soal_benar: 0, skor: 0, skor_maks: 57, selesai: false, bagian: {} } })] });
  const H = sheets.Peserta.cells[0];
  const first = sheets.Peserta.cells[1][H.indexOf('pertama_dibuka')];
  post(ctx, { events: [ev({ seq: 3, ringkasan: { soal_dijawab: 5, soal_benar: 4, skor: 9, skor_maks: 57, selesai: false, bagian: { 1: 5, 2: 4 } } })] });
  // event lama (seq 2) datang terlambat: tidak boleh menimpa ringkasan seq 3
  post(ctx, { events: [ev({ seq: 2, nama: 'Peserta Uji Baru', ringkasan: { soal_dijawab: 2, soal_benar: 2, skor: 2, skor_maks: 57, selesai: false, bagian: { 1: 2 } } })] });
  assert.equal(sheets.Peserta.cells.length, 2, 'tetap satu baris peserta');
  const row = sheets.Peserta.cells[1];
  const get = k => row[H.indexOf(k)];
  assert.equal(get('pertama_dibuka'), first);
  assert.equal(get('nama'), 'Peserta Uji Baru');
  assert.equal(get('soal_dijawab'), 5);
  assert.equal(get('skor'), 9);
  assert.equal(get('bagian_1'), 5);
  assert.equal(get('bagian_2'), 4);
  assert.equal(get('seq_terakhir'), 3);
  assert.equal(sheets.Jawaban.cells.length, 4, 'semua kiriman tetap tercatat di Jawaban');
});

test('dua peserta bernama sama tetap dua baris', () => {
  const { ctx, sheets } = load();
  post(ctx, { events: [ev(), ev({ participant_id: '00000000-1111-4222-8333-444444444444' })] });
  assert.equal(sheets.Peserta.cells.length, 3);
});

test('event_id ganda tidak ditulis dua kali', () => {
  const { ctx, sheets } = load();
  const e = ev();
  post(ctx, { events: [e] });
  const r = post(ctx, { events: [e] });
  assert.equal(r.ditulis, 0);
  assert.equal(sheets.Jawaban.cells.length, 2);
});

test('validasi: tolak payload > 50 KB, JSON rusak, nama pendek, jenis asing, token salah', () => {
  const { ctx, sheets } = load();
  assert.match(post(ctx, 'x'.repeat(51 * 1024)).error, /50 KB/);
  assert.match(post(ctx, '{rusak').error, /JSON/);
  assert.match(post(ctx, { events: [ev({ nama: 'ab' })] }).error, /nama/);
  assert.match(post(ctx, { events: [ev({ jenis: 'hapus_semua' })] }).error, /jenis/);
  assert.match(post(ctx, { events: [ev({ participant_id: 'bukan id' })] }).error, /participant_id/);
  assert.match(post(ctx, { events: Array.from({ length: 51 }, () => ev()) }).error, /terlalu banyak/);
  assert.equal(sheets.Jawaban, undefined, 'tidak ada yang ditulis');
  vm.runInContext("KELAS_TOKEN = 'rahasia-kelas'", ctx);
  assert.match(post(ctx, { token: 'salah', events: [ev()] }).error, /token/);
  assert.equal(post(ctx, { token: 'rahasia-kelas', events: [ev()] }).ok, true);
});

test('amankan rumus: teks berawalan = tidak menjadi rumus', () => {
  const { ctx } = load();
  assert.equal(ctx.amankan('=HYPERLINK("x")'), '\'=HYPERLINK("x")');
  assert.equal(ctx.amankan('+62'), "'+62");
  assert.equal(ctx.amankan('print(1)'), 'print(1)');
  const row = ctx.barisJawaban(ctx.validasiEvent(ev({ nama: '=IMPORTXML(1)', jawaban: '@x' })).ev, new Date());
  assert.ok(row[2].startsWith("'=") && row[11] === "'@x");
});

test('benar hanya diisi untuk jenis periksa', () => {
  const { ctx } = load();
  assert.equal(ctx.validasiEvent(ev({ jenis: 'petunjuk', benar: true })).ev.benar, '');
  assert.equal(ctx.validasiEvent(ev({ benar: false })).ev.benar, false);
});

test('participant_id mode memori n-<hash> diterima; karakter aneh, spasi, titik, > 64 ditolak', () => {
  const { ctx, sheets } = load();
  const sha = 'n-' + 'a1b2c3d4'.repeat(4);          // 34 karakter, bentuk SHA-256 terpotong 16 byte
  const js = 'n-' + '0123abcd89ef4567';              // 18 karakter, bentuk jsHash cadangan
  assert.equal(post(ctx, { events: [ev({ participant_id: sha })] }).ok, true);
  assert.equal(post(ctx, { events: [ev({ participant_id: js, eid: crypto.randomUUID() })] }).ok, true);
  assert.equal(sheets.Peserta.cells.length, 3, 'dua peserta mode memori + header');
  assert.equal(post(ctx, { events: [ev({ participant_id: PID })] }).ok, true, 'UUID tetap diterima');
  for (const bad of ['n-abc de123456', 'n-abc.de123456', 'n-abc_de123456', 'n-' + 'a'.repeat(63), 'n-abc', 'n-abc/../1234', '']) {
    assert.match(post(ctx, { events: [ev({ participant_id: bad })] }).error, /participant_id|ditolak/, `harus ditolak: ${bad}`);
  }
});
