// Animasi materi Pertemuan 05 (errors & exception handling), dibangun sebagai CERITA bertahap mengikuti
// pola Pertemuan 01-04. Semua 1920x1080, 30 fps. `steps` = frame akhir tiap langkah; kelas.html
// memutar satu langkah per tekanan panah kanan, serentak dengan InterpreterReader (lihat lineMap di
// registry di bawah; lineMap berpasangan dengan baris kode TAK-KOSONG saja -- lihat InterpreterReader.tsx).
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {AnimProps, Arrow, Box, C, Caption, FONT, Frame, MONO, OpChip, gatedDim, mix, p, pOut} from './kit';

/* ============================================================ 1. except ValueError spesifik (S5) */
const VE_STEPS = [30, 90, 150];
export const ValueErrorDemo: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const tryT = pOut(f, 0, 22);
  const attemptT = p(f, 30, 52); const failT = p(f, 42, 64);
  const exceptT = p(f, 90, 112); const printT = p(f, 104, 126);
  const op = f > VE_STEPS[1] ? 'except ValueError:  → DITANGKAP, cocok jenisnya' : f > VE_STEPS[0] ? 'int("eighty")  → gagal, exception dilempar' : 'try:  → membungkus operasi yang berpotensi gagal';
  return (
    <Frame label="Lab kode · S5" title="except ValueError: menangani jenis tertentu" embedded={embedded}>
      <OpChip w={1100}>{op}</OpChip>
      <Box x={660} y={110} w={600} h={100} tone="pale" style={{opacity: tryT, fontFamily: MONO, fontSize: 28}}>try: score = int("eighty")</Box>
      <Arrow x1={960} y1={210} x2={960} y2={290} t={attemptT} />
      <Box x={660} y={300} w={600} h={110} tone="bad" style={{opacity: attemptT, fontFamily: MONO, fontSize: 28, display: attemptT > 0.02 ? 'flex' : 'none'}}>ValueError: invalid literal for int()</Box>
      <div style={{position: 'absolute', left: 0, top: 440, width: 1920, textAlign: 'center', fontSize: 22, color: C.muted, opacity: failT}}>exception dilempar DI DALAM try -- Python langsung mencari except yang cocok</div>
      <Arrow x1={960} y1={410} x2={960} y2={520} t={exceptT} color={C.ok} />
      <Box x={660} y={530} w={600} h={100} tone="ok" style={{opacity: exceptT, fontFamily: MONO, fontSize: 28}}>except ValueError:</Box>
      <Arrow x1={960} y1={630} x2={960} y2={700} t={printT} />
      <Box x={560} y={710} w={800} h={100} tone="white" style={{opacity: printT, fontFamily: MONO, fontSize: 30}}>Enter a whole number.</Box>
      <Caption t={1}>
        {f > VE_STEPS[1] ? 'except ValueError HANYA menangkap jenis itu -- exception lain (mis. TypeError) tetap akan muncul apa adanya, tidak ikut "ketelan"'
          : f > VE_STEPS[0] ? 'int("eighty") gagal karena "eighty" bukan representasi angka -- Python melempar ValueError seketika'
          : 'try membungkus operasi yang BERPOTENSI gagal; kode di dalamnya tetap dicoba dijalankan dulu'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 2. ZeroDivisionError (S6) */
const ZD_STEPS = [30, 90, 150];
export const ZeroDivisionDemo: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const tryT = pOut(f, 0, 22);
  const attemptT = p(f, 30, 52); const failT = p(f, 42, 64);
  const exceptT = p(f, 90, 112); const printT = p(f, 104, 126);
  const op = f > ZD_STEPS[1] ? 'except ZeroDivisionError:  → DITANGKAP' : f > ZD_STEPS[0] ? '10 / 0  → gagal, penyebut nol' : 'try:  → membungkus 10 / 0';
  return (
    <Frame label="Lab kode · S6" title="ZeroDivisionError: membagi dengan nol" embedded={embedded}>
      <OpChip w={1000}>{op}</OpChip>
      <Box x={710} y={110} w={500} h={100} tone="pale" style={{opacity: tryT, fontFamily: MONO, fontSize: 32}}>try: print(10 / 0)</Box>
      <Arrow x1={960} y1={210} x2={960} y2={290} t={attemptT} />
      <Box x={660} y={300} w={600} h={110} tone="bad" style={{opacity: attemptT, fontFamily: MONO, fontSize: 30, display: attemptT > 0.02 ? 'flex' : 'none'}}>ZeroDivisionError: division by zero</Box>
      <div style={{position: 'absolute', left: 0, top: 440, width: 1920, textAlign: 'center', fontSize: 22, color: C.muted, opacity: failT}}>penyebut yang tidak valid bisa dicegah lebih awal dengan if-check untuk kasus yang sudah diketahui</div>
      <Arrow x1={960} y1={410} x2={960} y2={520} t={exceptT} color={C.ok} />
      <Box x={660} y={530} w={600} h={100} tone="ok" style={{opacity: exceptT, fontFamily: MONO, fontSize: 28}}>except ZeroDivisionError:</Box>
      <Arrow x1={960} y1={630} x2={960} y2={700} t={printT} />
      <Box x={560} y={710} w={800} h={100} tone="white" style={{opacity: printT, fontFamily: MONO, fontSize: 30}}>Cannot divide by zero.</Box>
      <Caption t={1}>
        {f > ZD_STEPS[1] ? 'except ZeroDivisionError menangkap TEPAT jenis error ini -- pesan ramah tercetak, program tidak berhenti paksa'
          : f > ZD_STEPS[0] ? '10 / 0 tidak pernah valid di Python -- exception dilempar seketika sebelum print sempat menampilkan apa pun'
          : 'try membungkus pembagian yang penyebutnya BISA SAJA nol'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 3. IndexError & KeyError (S7) */
const IK_STEPS = [26, 68, 110, 152, 195, 230];
export const IndexKeyErrorDemo: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const listT = pOut(f, 0, 20);
  const idxFailT = p(f, 26, 48);
  const idxCatchT = p(f, 68, 90); const idxPrintT = p(f, 80, 100);
  const dictT = pOut(f, 110, 130);
  const keyFailT = p(f, 152, 174);
  const keyCatchT = p(f, 195, 217); const keyPrintT = p(f, 207, 227);
  const activeIdx = f > IK_STEPS[3] ? 4 : f > IK_STEPS[2] ? 3 : f > IK_STEPS[1] ? 2 : f > IK_STEPS[0] ? 1 : 0;
  const ops = ['names[5]  → IndexError (di luar 0..1)', 'except IndexError:  → DITANGKAP', 'student["score"]  → KeyError ("score" tidak ada)', 'student["score"]  → KeyError ("score" tidak ada)', 'except KeyError:  → DITANGKAP'];
  const op = f > IK_STEPS[4] ? 'except KeyError:  → DITANGKAP' : ops[activeIdx];
  return (
    <Frame label="Lab kode · S7" title="IndexError dan KeyError: indeks/kunci tidak ada" embedded={embedded}>
      <OpChip w={1200}>{op}</OpChip>
      <Box x={140} y={100} w={760} h={90} tone="pale" style={{opacity: listT, fontFamily: MONO, fontSize: 26}}>names = ["Andi", "Budi"]</Box>
      <Arrow x1={520} y1={190} x2={520} y2={260} t={idxFailT} />
      <Box x={140} y={270} w={760} h={110} tone="bad" style={{opacity: idxFailT, fontFamily: MONO, fontSize: 26, display: idxFailT > 0.02 ? 'flex' : 'none'}}>IndexError: list index out of range</Box>
      <Arrow x1={520} y1={380} x2={520} y2={460} t={idxCatchT} color={C.ok} />
      <Box x={140} y={470} w={760} h={90} tone="ok" style={{opacity: idxCatchT, fontFamily: MONO, fontSize: 26}}>except IndexError:</Box>
      <Box x={140} y={580} w={760} h={90} tone="white" style={{opacity: idxPrintT, fontFamily: MONO, fontSize: 28}}>Invalid index.</Box>
      <Box x={1020} y={100} w={760} h={90} tone="pale" style={{opacity: dictT, fontFamily: MONO, fontSize: 26}}>student = {'{'}"name": "Andi"{'}'}</Box>
      <Arrow x1={1400} y1={190} x2={1400} y2={260} t={keyFailT} color={C.bad} />
      <Box x={1020} y={270} w={760} h={110} tone="bad" style={{opacity: keyFailT, fontFamily: MONO, fontSize: 26, display: keyFailT > 0.02 ? 'flex' : 'none'}}>KeyError: 'score'</Box>
      <Arrow x1={1400} y1={380} x2={1400} y2={460} t={keyCatchT} color={C.ok} />
      <Box x={1020} y={470} w={760} h={90} tone="ok" style={{opacity: keyCatchT, fontFamily: MONO, fontSize: 26, display: keyCatchT > 0.02 ? 'flex' : 'none'}}>except KeyError:</Box>
      <Box x={1020} y={580} w={760} h={90} tone="white" style={{opacity: keyPrintT, fontFamily: MONO, fontSize: 28, display: keyPrintT > 0.02 ? 'flex' : 'none'}}>Missing score.</Box>
      <Caption t={1}>
        {f > IK_STEPS[4] ? 'Index list valid dari 0 sampai len(list)-1 (plus index negatif); key dictionary yang WAJIB ada sebaiknya divalidasi, pakai .get() hanya untuk key yang memang opsional'
          : f > IK_STEPS[2] ? 'student["score"] memicu KeyError karena dictionary ini tidak punya key "score" sama sekali'
          : f > IK_STEPS[0] ? 'names[5] memicu IndexError karena list ini cuma punya indeks 0 dan 1'
          : 'Dua struktur data, dua jenis exception: list yang indeksnya meleset, dictionary yang key-nya tidak ada'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 4. validasi vs exception, try/except/else (S9) */
const VX_STEPS = [30, 80, 140, 190];
export const ValidationVsExceptions: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const convT = pOut(f, 0, 22);
  const okT = p(f, 30, 52);
  const elseT = p(f, 80, 102);
  const rangeT = p(f, 140, 162);
  const badT = p(f, 190, 212);
  const op = f > VX_STEPS[2] ? '0 <= 101 <= 100  → False' : f > VX_STEPS[1] ? 'else:  → berjalan HANYA kalau try tidak ada exception' : f > VX_STEPS[0] ? 'int("101")  → berhasil, score = 101' : 'score = int(input("Score: "))';
  return (
    <Frame label="Materi inti · S9" title="Validasi FORMAT vs validasi LOGIKA (range)" embedded={embedded}>
      <OpChip w={1100}>{op}</OpChip>
      <Box x={660} y={100} w={600} h={100} tone="pale" style={{opacity: convT, fontFamily: MONO, fontSize: 28}}>try: score = int(input())</Box>
      <Arrow x1={960} y1={200} x2={960} y2={270} t={okT} color={C.ok} />
      <Box x={760} y={280} w={400} h={90} tone="ok" style={{opacity: okT, fontFamily: MONO, fontSize: 30}}>score = 101</Box>
      <Arrow x1={960} y1={370} x2={960} y2={440} t={elseT} />
      <Box x={660} y={450} w={600} h={90} tone="white" style={{opacity: elseT, fontFamily: MONO, fontSize: 28}}>else: if 0 &lt;= score &lt;= 100:</Box>
      <Arrow x1={960} y1={540} x2={960} y2={600} t={rangeT} />
      <Box x={660} y={610} w={600} h={90} tone="bad" style={{opacity: rangeT, fontFamily: MONO, fontSize: 28}}>0 &lt;= 101 &lt;= 100  → False</Box>
      <Arrow x1={960} y1={700} x2={960} y2={760} t={badT} />
      <Box x={560} y={770} w={800} h={100} tone="white" style={{opacity: badT, fontFamily: MONO, fontSize: 28}}>Score must be 0-100.</Box>
      <Caption t={1}>
        {f > VX_STEPS[2] ? 'int() berhasil mengonversi "101" (FORMATnya benar), tapi 101 SECARA LOGIKA di luar rentang yang masuk akal -- dua pemeriksaan yang berbeda, butuh penanganan berbeda'
          : f > VX_STEPS[1] ? 'else pada try/except jalan HANYA kalau try di atasnya tidak melempar exception sama sekali'
          : f > VX_STEPS[0] ? 'Konversi int() menangani masalah FORMAT input (mis. "abc" akan gagal); di sini formatnya valid'
          : 'Validasi rentang (0-100) adalah masalah berbeda dari exception konversi -- keduanya dicek terpisah'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 5. raise ValueError dari validate_score (S11) */
const RS_STEPS = [30, 90, 150];
export const ValidateScoreRaise: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const defT = pOut(f, 0, 22);
  const checkT = p(f, 30, 52);
  const raiseT = p(f, 90, 112); const burstGate = gatedDim(raiseT, 1, 4);
  const op = f > RS_STEPS[1] ? 'raise ValueError(...)  → melempar exception, FUNCTION BERHENTI' : f > RS_STEPS[0] ? 'type(score) is not int or not 0 <= score <= 100  → True' : 'def validate_score(score): ...';
  return (
    <Frame label="Lab kode · S11" title="raise: function bilang 'input ini tidak valid'" embedded={embedded}>
      <OpChip w={1300}>{op}</OpChip>
      <Box x={420} y={100} w={1080} h={90} tone="pale" style={{opacity: defT, fontFamily: MONO, fontSize: 24}}>def validate_score(score):</Box>
      <Box x={420} y={220} w={1080} h={110} tone="muted" style={{opacity: checkT, fontFamily: MONO, fontSize: 22, display: checkT > 0.02 ? 'flex' : 'none'}}>if type(score) is not int or not 0 &lt;= score &lt;= 100:</Box>
      <Arrow x1={960} y1={340} x2={960} y2={420} t={raiseT} color={C.bad} />
      <Box x={660} y={430} w={600} h={120} tone="bad" style={{opacity: raiseT, fontFamily: MONO, fontSize: 28, boxShadow: raiseT > 0.1 ? `0 0 ${30 * burstGate}px ${6 * burstGate}px rgba(162,56,56,${0.4 * burstGate})` : 'none'}}>ValueError: Score must be a whole number from 0 to 100.</Box>
      <div style={{position: 'absolute', left: 0, top: 620, width: 1920, textAlign: 'center', fontSize: 22, color: C.muted, opacity: raiseT}}>return score di baris terakhir TIDAK PERNAH dicapai pada jalur ini -- raise menghentikan function seketika</div>
      <Caption t={1}>
        {f > RS_STEPS[1] ? 'raise melempar exception itu sendiri -- berbeda dari except yang MENANGKAP; dipanggil SEBELUM proses klasifikasi nilai, di titik input-nya'
          : f > RS_STEPS[0] ? 'type(score) is int sengaja menolak float dan Boolean juga -- bukan cuma menolak yang bukan angka sama sekali'
          : 'validate_score belum memvalidasi apa-apa -- baru memeriksa dua syarat sekaligus: tipe data dan rentang nilai'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 6. loop sampai valid (S14) */
const LV_STEPS = [26, 68, 110, 152, 195, 230];
export const LoopUntilValid: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const loopT = pOut(f, 0, 20);
  const failT = p(f, 26, 48);
  const catchT = p(f, 68, 90); const msgT = p(f, 80, 100);
  const retryT = p(f, 110, 132);
  const okT = p(f, 152, 174);
  const breakT = p(f, 195, 217); const doneT = p(f, 207, 227);
  const activeIdx = f > LV_STEPS[4] ? 5 : f > LV_STEPS[3] ? 4 : f > LV_STEPS[2] ? 3 : f > LV_STEPS[1] ? 2 : f > LV_STEPS[0] ? 1 : 0;
  const ops = ['validate_score(int("abc"))  → ValueError', 'except ValueError:  → DITANGKAP, loop ULANG', 'while True:  → mencoba lagi', 'validate_score(int("75"))  → OK, score = 75', 'else: break  → keluar dari loop'];
  const op = f > LV_STEPS[4] ? 'print("Accepted:", score)' : ops[activeIdx];
  return (
    <Frame label="Lab kode · S14" title="while True + try/except: ulangi sampai valid" embedded={embedded}>
      <OpChip w={1200}>{op}</OpChip>
      <Box x={660} y={90} w={600} h={80} tone="pale" style={{opacity: loopT, fontFamily: MONO, fontSize: 26}}>while True: try: validate_score(...)</Box>
      <Arrow x1={960} y1={170} x2={960} y2={240} t={failT} color={C.bad} />
      <Box x={660} y={250} w={600} h={100} tone="bad" style={{opacity: failT, fontFamily: MONO, fontSize: 26, display: failT > 0.02 ? 'flex' : 'none'}}>ValueError (input "abc")</Box>
      <Arrow x1={960} y1={350} x2={960} y2={410} t={catchT} color={C.ok} />
      <Box x={660} y={420} w={600} h={90} tone="ok" style={{opacity: catchT, fontFamily: MONO, fontSize: 26, display: catchT > 0.02 ? 'flex' : 'none'}}>except ValueError: print(...)</Box>
      <div style={{position: 'absolute', left: 660, top: 520, width: 600, textAlign: 'center', fontSize: 20, color: C.muted, opacity: msgT}}>loop BELUM break -- while True mengulang dari atas</div>
      <Arrow x1={1340} y1={130} x2={1620} y2={130} t={retryT} bend={-60} color={C.blue} />
      <Box x={1320} y={90} w={520} h={90} tone="navy" style={{opacity: retryT, fontFamily: MONO, fontSize: 24, display: retryT > 0.02 ? 'flex' : 'none'}}>percobaan ke-2: "75"</Box>
      <Arrow x1={1560} y1={180} x2={1560} y2={260} t={okT} color={C.ok} />
      <Box x={1260} y={270} w={600} h={100} tone="ok" style={{opacity: okT, fontFamily: MONO, fontSize: 28, display: okT > 0.02 ? 'flex' : 'none'}}>score = 75  → TIDAK ada exception</Box>
      <Arrow x1={1560} y1={370} x2={1560} y2={430} t={breakT} />
      <Box x={1260} y={440} w={600} h={90} tone="white" style={{opacity: breakT, fontFamily: MONO, fontSize: 28, display: breakT > 0.02 ? 'flex' : 'none'}}>else: break</Box>
      <Box x={660} y={650} w={1200} h={110} tone="navy" style={{opacity: doneT, fontFamily: MONO, fontSize: 32, display: doneT > 0.02 ? 'flex' : 'none'}}>Accepted: 75</Box>
      <Caption t={1}>
        {f > LV_STEPS[4] ? 'break keluar dari loop HANYA setelah input valid diterima (lewat else, yang jalan kalau try tidak ada error) -- gabungan loop Pertemuan 03 dengan exception handling Pertemuan 05'
          : f > LV_STEPS[2] ? 'Karena belum ada break, while True kembali ke atas dan mencoba input berikutnya'
          : f > LV_STEPS[0] ? 'except menangkap ValueError, mencetak pesan ramah, TAPI tidak menghentikan loop'
          : 'Setiap percobaan dibungkus try; kalau validate_score melempar ValueError, loop mengulang dari awal'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 7. else & finally (S15, bonus/opsional) */
const EF_STEPS = [30, 90, 150];
export const ElseFinallyDemo: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const tryT = pOut(f, 0, 22);
  const elseT = p(f, 30, 52);
  const finallyT = p(f, 90, 112); const alwaysT = p(f, 104, 126);
  const op = f > EF_STEPS[1] ? 'finally: print("Validation finished")  → SELALU jalan' : f > EF_STEPS[0] ? 'else: print("Score:", score)  → try tanpa exception' : 'try: score = int("80")  → berhasil';
  return (
    <Frame label="Bonus · S15" title="else dan finally: opsional, untuk kasus khusus" embedded={embedded}>
      <OpChip w={1100}>{op}</OpChip>
      <Box x={660} y={100} w={600} h={90} tone="pale" style={{opacity: tryT, fontFamily: MONO, fontSize: 28}}>try: score = int("80")</Box>
      <Arrow x1={960} y1={190} x2={960} y2={260} t={elseT} color={C.ok} />
      <Box x={660} y={270} w={600} h={90} tone="ok" style={{opacity: elseT, fontFamily: MONO, fontSize: 28}}>else: print("Score:", score)</Box>
      <Arrow x1={960} y1={360} x2={960} y2={430} t={finallyT} />
      <Box x={660} y={440} w={600} h={90} tone="navy" style={{opacity: finallyT, fontFamily: MONO, fontSize: 28}}>finally: print("Validation finished")</Box>
      <div style={{position: 'absolute', left: 0, top: 580, width: 1920, textAlign: 'center', fontSize: 22, color: C.muted, opacity: alwaysT}}>finally berjalan baik exception ketangkap, tidak ketangkep, atau tidak ada exception sama sekali</div>
      <Caption t={1}>
        {f > EF_STEPS[1] ? 'finally SELALU jalan saat keluar dari try, dipakai untuk "beres-beres" (cleanup) -- untuk urusan file, with (lihat S8) lebih disarankan daripada finally manual'
          : f > EF_STEPS[0] ? 'else jalan karena try di atasnya tidak melempar exception sama sekali'
          : 'try berhasil mengonversi "80" tanpa exception'}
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
  meta('valueErrorDemo', 'except ValueError spesifik', ValueErrorDemo, VE_STEPS, ['try', 'gagal konversi', 'except+print'], [1, 2, 2, 3, 3]),
  meta('zeroDivisionDemo', 'ZeroDivisionError', ZeroDivisionDemo, ZD_STEPS, ['try', 'gagal bagi nol', 'except+print'], [1, 2, 3, 3]),
  meta('indexKeyErrorDemo', 'IndexError & KeyError', IndexKeyErrorDemo, IK_STEPS, ['list+try', 'IndexError', 'except+print', 'dict+try', 'KeyError', 'except+print'], [1, 1, 2, 3, 3, 4, 4, 5, 6, 6]),
  meta('validationVsExceptions', 'validasi vs exception', ValidationVsExceptions, VX_STEPS, ['try+konversi', 'except', 'else+if range', 'range salah+pesan'], [1, 1, 2, 2, 3, 3, 4, 4, 4]),
  meta('validateScoreRaise', 'raise ValueError', ValidateScoreRaise, RS_STEPS, ['def', 'cek kondisi', 'raise'], [1, 2, 3, 3]),
  meta('loopUntilValid', 'while True + try/except', LoopUntilValid, LV_STEPS, ['import+loop', 'try', 'gagal+except', 'except+print', 'else', 'break+selesai'], [1, 1, 2, 3, 4, 4, 5, 5, 6]),
  meta('elseFinallyDemo', 'else & finally', ElseFinallyDemo, EF_STEPS, ['try', 'else', 'finally'], [1, 1, 1, 1, 2, 2, 3, 3]),
];
