// Animasi materi Pertemuan 06 (file handling: text files & CSV), dibangun sebagai CERITA bertahap mengikuti
// pola Pertemuan 01-05. Semua 1920x1080, 30 fps. `steps` = frame akhir tiap langkah; kelas.html
// memutar satu langkah per tekanan panah kanan, serentak dengan InterpreterReader (lihat lineMap di
// registry di bawah; lineMap berpasangan dengan baris kode TAK-KOSONG saja -- lihat InterpreterReader.tsx).
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {AnimProps, Arrow, Box, C, Caption, FONT, Frame, MONO, OpChip, gatedDim, mix, p, pOut} from './kit';

/* ============================================================ 1. mode a: menambah tanpa menghapus (S9) */
const AP_STEPS = [30, 90, 150];
export const AppendDemo: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const existT = pOut(f, 0, 22);
  const arrowT = p(f, 30, 52); const newLineT = p(f, 42, 64);
  const readT = p(f, 90, 112); const warnT = p(f, 104, 136);
  const op = f > AP_STEPS[1] ? 'open(..., "r", ...)  \u2192 baca ULANG, lihat hasil akhir'
    : f > AP_STEPS[0] ? 'file.write("Ready for CSV\\n")  \u2192 ditambahkan di AKHIR file'
    : 'open("notes.txt", "a", ...)  \u2192 siap menambah, isi lama TIDAK dihapus';
  return (
    <Frame label="Lab kode · S9" title="Mode a: menambah tanpa menghapus isi lama" embedded={embedded}>
      <OpChip w={1300}>{op}</OpChip>
      <Box x={460} y={110} w={1000} h={190} tone="pale" style={{opacity: existT, fontFamily: MONO, fontSize: 28, flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', padding: '18px 28px'}}>
        <div>Python Bootcamp</div>
        <div>Day 6: file handling</div>
      </Box>
      <Arrow x1={960} y1={310} x2={960} y2={380} t={arrowT} color={C.ok} />
      <Box x={460} y={390} w={1000} h={70} tone="ok" style={{opacity: newLineT, fontFamily: MONO, fontSize: 26, justifyContent: 'flex-start', textAlign: 'left', padding: '0 28px'}}>Ready for CSV  ← baris BARU, ditambahkan di akhir</Box>
      <Arrow x1={960} y1={470} x2={960} y2={540} t={readT} />
      <Box x={460} y={550} w={1000} h={230} tone="navy" style={{opacity: readT, fontFamily: MONO, fontSize: 28, flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', padding: '18px 28px'}}>
        <div>Python Bootcamp</div>
        <div>Day 6: file handling</div>
        <div>Ready for CSV</div>
      </Box>
      <Caption t={1}>
        {f > AP_STEPS[1] ? 'Kalau append ini dijalankan SEKALI LAGI, baris "Ready for CSV" akan muncul DUA KALI (duplikat) -- beda dengan mode w yang menghapus semuanya dulu sebelum menulis'
          : f > AP_STEPS[0] ? 'write() pada mode a selalu menambah di AKHIR file -- baris-baris sebelumnya tidak tersentuh'
          : 'File sudah berisi dua baris dari percobaan sebelumnya (S6) -- mode a akan menambah, BUKAN mengosongkan'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 2. DictReader selalu string (S12) */
const DR_STEPS = [30, 80, 140];
export const DictReaderConvert: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const rowT = pOut(f, 0, 22);
  const convArrowT = p(f, 30, 52); const convT = p(f, 42, 64);
  const printArrowT = p(f, 80, 102); const printT = p(f, 92, 114);
  const op = f > DR_STEPS[1] ? 'print(row["name"], score + 1)  \u2192 Andi 86'
    : f > DR_STEPS[0] ? 'int(row["score"])  \u2192 "85" jadi 85 (angka asli)'
    : 'row["score"]  \u2192 "85" (STRING, bukan angka, walau kelihatan angka)';
  return (
    <Frame label="Lab kode · S12" title="DictReader selalu mengembalikan STRING" embedded={embedded}>
      <OpChip w={1300}>{op}</OpChip>
      <Box x={560} y={110} w={800} h={150} tone="bad" style={{opacity: rowT, fontFamily: MONO, fontSize: 26, flexDirection: 'column', padding: '16px 24px'}}>
        <div>{'row = {"name": "Andi", "score": "85"}'}</div>
        <div style={{fontSize: 20, marginTop: 10, fontStyle: 'italic'}}>"85" di sini STRING, bukan int</div>
      </Box>
      <Arrow x1={960} y1={270} x2={960} y2={340} t={convArrowT} color={C.ok} />
      <Box x={760} y={350} w={400} h={100} tone="ok" style={{opacity: convT, fontFamily: MONO, fontSize: 30}}>score = 85 (int)</Box>
      <Arrow x1={960} y1={460} x2={960} y2={540} t={printArrowT} />
      <Box x={660} y={550} w={600} h={110} tone="navy" style={{opacity: printT, fontFamily: MONO, fontSize: 30}}>Andi 86</Box>
      <Caption t={1}>
        {f > DR_STEPS[1] ? 'Langkah yang sama berulang untuk setiap baris -- Budi 71, Citra 76 -- karena for membaca seluruh file satu per satu'
          : f > DR_STEPS[0] ? 'int() WAJIB dipanggil dulu sebelum dihitung -- "85" + 1 akan error (TypeError), 85 + 1 baru valid'
          : 'row["score"] kelihatan seperti angka, tapi DictReader SELALU mengembalikan nilai sebagai teks (string)'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 3. raise pada header salah & baris tidak valid (S14) */
const LR_STEPS = [26, 80, 140, 190];
export const LoadRaiseDemo: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const setupT = pOut(f, 0, 20);
  const headerT = p(f, 26, 48); const headerGate = gatedDim(headerT, 1, 4);
  const rowT = p(f, 80, 102);
  const resultT = p(f, 140, 162);
  const finalT = p(f, 190, 212);
  const activeIdx = f > LR_STEPS[2] ? 3 : f > LR_STEPS[1] ? 2 : f > LR_STEPS[0] ? 1 : 0;
  const ops = [
    'with open(path, ...) as file:  \u2192 reader = csv.DictReader(file)',
    'if reader.fieldnames != ["name", "score"]:  \u2192 False, header benar',
    'clean_name + validate_score  \u2192 DITOLAK kalau tidak valid, raise ValueError',
    'return records  \u2192 list dict yang sudah bersih & tervalidasi',
  ];
  const op = ops[activeIdx];
  return (
    <Frame label="Lab kode · S14" title="raise menolak header salah & baris tidak valid" embedded={embedded}>
      <OpChip w={1300}>{op}</OpChip>
      <Box x={460} y={100} w={1000} h={90} tone="pale" style={{opacity: setupT, fontFamily: MONO, fontSize: 26}}>reader = csv.DictReader(file)</Box>
      <Arrow x1={960} y1={190} x2={960} y2={260} t={headerT} color={C.ok} />
      <Box x={460} y={270} w={1000} h={90} tone="ok" style={{opacity: headerT, fontFamily: MONO, fontSize: 26}}>header cocok -- ["name", "score"]</Box>
      <Box x={460} y={380} w={1000} h={90} tone="bad" style={{opacity: headerGate, fontFamily: MONO, fontSize: 22}}>kalau TIDAK cocok: raise ValueError("Expected name,score header.")</Box>
      <Arrow x1={960} y1={470} x2={960} y2={540} t={rowT} />
      <Box x={420} y={550} w={1080} h={110} tone="white" style={{opacity: rowT, fontFamily: MONO, fontSize: 23}}>clean_name(row["name"]) + validate_score(int(row["score"])) \u2192 {'{"name": "Andi", "score": 85}'}</Box>
      <Arrow x1={960} y1={660} x2={960} y2={720} t={resultT} />
      <Box x={560} y={730} w={800} h={100} tone="navy" style={{opacity: finalT, fontFamily: MONO, fontSize: 26}}>return [3 record tervalidasi]</Box>
      <Caption t={1}>
        {f > LR_STEPS[2] ? 'Header yang salah DAN baris yang tidak valid SENGAJA ditolak (raise) daripada diam-diam jadi skor 0 yang menyesatkan'
          : f > LR_STEPS[1] ? 'Tiap baris dibersihkan & divalidasi SEBELUM masuk ke records -- baris rusak akan menghentikan load_students seketika'
          : f > LR_STEPS[0] ? 'Kalau header tidak cocok persis, function berhenti lebih awal lewat raise -- tidak lanjut membaca baris apa pun'
          : 'load_students membuka file dan membaca headernya lebih dulu sebelum memproses baris mana pun'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 4. try/except/else: path sukses vs gagal (S16) */
const TS_STEPS = [30, 90, 150, 200];
export const TestSaveLoadDemo: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const saveT = pOut(f, 0, 22);
  const loadT = p(f, 30, 52); const printT = p(f, 42, 64);
  const fnfT = p(f, 90, 112); const fnfGate = gatedDim(fnfT, 1, 4);
  const veT = p(f, 150, 172); const veGate = gatedDim(veT, 1, 4);
  const activeIdx = f > TS_STEPS[2] ? 3 : f > TS_STEPS[1] ? 2 : f > TS_STEPS[0] ? 1 : 0;
  const ops = [
    'save_students("students.csv", students)  \u2192 file ditulis ulang, VALID',
    'try: for student in load_students(...):  \u2192 Andi B, Budi C',
    'except FileNotFoundError:  \u2192 jalur TIDAK diambil (file memang ada)',
    'except ValueError as error:  \u2192 jalur TIDAK diambil (data memang valid)',
  ];
  const op = ops[activeIdx];
  return (
    <Frame label="Lab kode · S15" title="try/except/else: jalur sukses vs jalur gagal" embedded={embedded}>
      <OpChip w={1400}>{op}</OpChip>
      <Box x={460} y={100} w={1000} h={90} tone="pale" style={{opacity: saveT, fontFamily: MONO, fontSize: 24}}>save_students("students.csv", students)</Box>
      <Arrow x1={960} y1={190} x2={960} y2={260} t={loadT} color={C.ok} />
      <Box x={460} y={270} w={1000} h={100} tone="ok" style={{opacity: loadT, fontFamily: MONO, fontSize: 26}}>try: load_students("students.csv")</Box>
      <Box x={660} y={390} w={600} h={100} tone="navy" style={{opacity: printT, fontFamily: MONO, fontSize: 28, display: printT > 0.02 ? 'flex' : 'none'}}>Andi B  ·  Budi C</Box>
      <Box x={420} y={520} w={700} h={100} tone="bad" style={{opacity: fnfGate, fontFamily: MONO, fontSize: 20}}>except FileNotFoundError: print("Create students.csv first.")</Box>
      <Box x={1180} y={520} w={700} h={100} tone="bad" style={{opacity: veGate, fontFamily: MONO, fontSize: 20}}>except ValueError as error: print("Invalid CSV:", error)</Box>
      <Caption t={1}>
        {f > TS_STEPS[2] ? 'Kedua except di atas JUSTRU tidak dieksekusi di jalur ini -- untuk mendemonstrasikannya, jalankan load_students TERPISAH dengan file yang dihapus/diganti nama, atau data yang salah'
          : f > TS_STEPS[1] ? 'except FileNotFoundError hanya tertangkap kalau file memang tidak ada -- di sini save_students baru saja membuatnya'
          : f > TS_STEPS[0] ? 'save_students di atas otomatis membuat file yang valid -- loop berhasil mencetak nama dan grade tiap siswa'
          : 'Memanggil save_students dulu untuk MEMASTIKAN file-nya ada dan valid sebelum dites load_students'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 5. bytes, tell(), seek() (S17, bonus/opsional) */
const BT_STEPS = [30, 80, 130, 190];
export const BytesSeekTellDemo: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const writeT = pOut(f, 0, 22);
  const readT = p(f, 30, 52);
  const tellT = p(f, 80, 102);
  const seekT = p(f, 130, 152); const finalT = p(f, 142, 164);
  const activeIdx = f > BT_STEPS[2] ? 3 : f > BT_STEPS[1] ? 2 : f > BT_STEPS[0] ? 1 : 0;
  const ops = [
    'file.write(b"ABC123")  \u2192 ditulis sebagai bytes',
    "file.read(3)  \u2192 b'ABC' (3 byte pertama)",
    'file.tell()  \u2192 3 (posisi baca sekarang)',
    'file.seek(0) + file.read()  \u2192 balik ke awal, baca semuanya',
  ];
  const op = ops[activeIdx];
  return (
    <Frame label="Bonus · S16" title="bytes, tell(), dan seek(): posisi di dalam file" embedded={embedded}>
      <OpChip w={1100}>{op}</OpChip>
      <Box x={660} y={100} w={600} h={90} tone="pale" style={{opacity: writeT, fontFamily: MONO, fontSize: 28}}>b"ABC123"  (6 byte)</Box>
      <Arrow x1={960} y1={190} x2={960} y2={260} t={readT} color={C.ok} />
      <Box x={660} y={270} w={600} h={100} tone="ok" style={{opacity: readT, fontFamily: MONO, fontSize: 28}}>read(3) {'\u2192'} b'ABC'</Box>
      <Arrow x1={960} y1={370} x2={960} y2={440} t={tellT} />
      <Box x={660} y={450} w={600} h={100} tone="white" style={{opacity: tellT, fontFamily: MONO, fontSize: 30}}>tell() {'\u2192'} 3</Box>
      <Arrow x1={960} y1={550} x2={960} y2={620} t={seekT} />
      <Box x={660} y={630} w={600} h={100} tone="navy" style={{opacity: finalT, fontFamily: MONO, fontSize: 26}}>seek(0) {'\u2192'} read() = b'ABC123'</Box>
      <Caption t={1}>
        {f > BT_STEPS[2] ? 'seek(0) memindahkan posisi baca/tulis balik ke awal file -- read() setelahnya membaca ULANG dari byte pertama'
          : f > BT_STEPS[1] ? 'tell() melaporkan posisi SAAT INI (sudah membaca 3 byte, jadi posisinya 3) -- di mode teks posisi tidak selalu sesederhana ini'
          : f > BT_STEPS[0] ? 'Mode rb membaca dalam bentuk bytes, bukan teks -- read(3) mengambil TEPAT 3 byte pertama'
          : 'Mode wb menulis bytes mentah -- tidak wajib dipakai untuk app akhir bootcamp, tapi berguna untuk file non-teks'}
      </Caption>
    </Frame>
  );
};

/* ---------------------------------------------------------------- registry */
export type AnimMeta = {id: string; title: string; component: React.FC<AnimProps>; durationInFrames: number; steps: number[]; stepNames: string[]; lineMap: number[]};
const meta = (id: string, title: string, component: React.FC<AnimProps>, steps: number[], stepNames: string[], lineMap: number[]): AnimMeta => {
  if (lineMap.some((v, i) => v > steps.length || (i > 0 && v < lineMap[i - 1])) || lineMap[lineMap.length - 1] !== steps.length) throw new Error(`lineMap ${id} tidak valid`);
  return {id, title, component, steps, stepNames, lineMap, durationInFrames: steps[steps.length - 1] + 1};
};
export const ANIMS: AnimMeta[] = [
  meta('appendDemo', 'mode a: menambah', AppendDemo, AP_STEPS, ['isi lama', 'append', 'baca ulang+peringatan'], [1, 2, 3, 3]),
  meta('dictReaderConvert', 'DictReader selalu string', DictReaderConvert, DR_STEPS, ['row string', 'int()', 'print hasil'], [1, 1, 1, 2, 3]),
  meta('loadRaiseDemo', 'raise pada header/baris salah', LoadRaiseDemo, LR_STEPS, ['setup', 'cek header', 'cek+bersihkan baris', 'return'], [1, 1, 1, 1, 2, 2, 3, 3, 3, 3, 3, 3, 4]),
  meta('testSaveLoadDemo', 'try/except/else save+load', TestSaveLoadDemo, TS_STEPS, ['save', 'try+load sukses', 'except FileNotFoundError (dim)', 'except ValueError (dim)'], [1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4]),
  meta('bytesSeekTellDemo', 'bytes, tell, seek', BytesSeekTellDemo, BT_STEPS, ['write bytes', 'read(3)', 'tell()', 'seek(0)+read()'], [1, 1, 2, 2, 3, 4, 4]),
];
