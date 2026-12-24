// Animasi materi Pertemuan 04 (functions & parameters), dibangun sebagai CERITA bertahap mengikuti
// pola Pertemuan 01/02/03. Semua 1920x1080, 30 fps. `steps` = frame akhir tiap langkah; kelas.html
// memutar satu langkah per tekanan panah kanan, serentak dengan InterpreterReader (lihat lineMap di
// registry di bawah; lineMap berpasangan dengan baris kode TAK-KOSONG saja -- lihat InterpreterReader.tsx).
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {AnimProps, Arrow, Box, Burst, C, Caption, FONT, Frame, MONO, OpChip, SETUP_BOX_H, SETUP_BOX_W, SETUP_BOX_X, SETUP_BOX_Y, gatedDim, mix, p, pBack, pOut} from './kit';

const Tag: React.FC<{x: number; y: number; w: number; children: React.ReactNode; color?: string; size?: number; opacity?: number}> = ({x, y, w, children, color = C.blue, size = 30, opacity = 1}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, textAlign: 'center', fontFamily: MONO, fontSize: size, fontWeight: 800, color, opacity}}>{children}</div>
);

/* ============================================================ 1. def vs call (S3) */
const DC_STEPS = [34, 100, 165];
export const DefineCall: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const defT = pOut(f, 0, 26);
  const call1T = p(f, 34, 58);
  const out1T = p(f, 46, 64);
  const call2T = p(f, 100, 124);
  const out2T = p(f, 112, 130);
  const op = f > DC_STEPS[1] ? 'greet()  → cetak lagi' : f > DC_STEPS[0] ? 'greet()  → MENJALANKAN body' : 'def greet(): ...  → hanya dibuat, belum jalan';
  return (
    <Frame label="Lab kode · S3" title="def membuat, call menjalankan" embedded={embedded}>
      <OpChip w={1000}>{op}</OpChip>
      <Box x={560} y={90} w={800} h={150} tone="pale" style={{opacity: defT, fontFamily: MONO, fontSize: 30, flexDirection: 'column', gap: 6}}>
        <span>def greet():</span>
        <span style={{color: C.muted, fontWeight: 500}}>print("Welcome to Python")</span>
      </Box>
      <div style={{position: 'absolute', left: 560, top: 250, width: 800, textAlign: 'center', fontSize: 22, color: C.muted, opacity: defT}}>function disimpan, BELUM dijalankan sama sekali</div>
      <Arrow x1={960} y1={250} x2={960} y2={340} t={call1T} />
      <Box x={760} y={350} w={400} h={90} tone="navy" style={{opacity: call1T, fontFamily: MONO, fontSize: 32}}>greet()</Box>
      <Arrow x1={960} y1={440} x2={960} y2={520} t={out1T} />
      <Box x={640} y={530} w={640} h={150} tone="ok" style={{opacity: out1T, fontFamily: MONO, fontSize: 28, flexDirection: 'column', gap: 10}}>
        <span>Welcome to Python</span>
        <span style={{opacity: out2T}}>Welcome to Python</span>
      </Box>
      <Box x={760} y={350} w={400} h={90} tone="navy" style={{opacity: call2T * 0.001 + (call2T > 0 ? 1 : 0), display: call2T > 0 ? 'flex' : 'none', fontFamily: MONO, fontSize: 32, boxShadow: call2T > 0.1 ? `0 0 40px 8px rgba(28,85,156,${0.5 * call2T})` : 'none'}}>greet()</Box>
      <Caption t={1}>
        {f > DC_STEPS[1] ? 'Dipanggil DUA kali → body-nya berjalan dari awal lagi dua kali, mencetak baris yang sama dua kali'
          : f > DC_STEPS[0] ? 'Baru sekarang, saat greet() DIPANGGIL, baris di dalam body benar-benar dieksekusi'
          : 'def hanya membuat function dan menyimpan body-nya -- belum ada yang tercetak ke layar'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 2. parameter vs argument (S4) */
const PA_STEPS = [30, 95, 160];
export const ParamArg: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const defT = pOut(f, 0, 22);
  const a1T = p(f, 30, 54); const bindAndi = p(f, 40, 60); const out1T = p(f, 58, 76);
  const a2T = p(f, 95, 119); const bindCitra = p(f, 105, 125); const out2T = p(f, 123, 141);
  const op = f > PA_STEPS[1] ? 'greet("Citra")  → name = "Citra"' : f > PA_STEPS[0] ? 'greet("Andi")  → name = "Andi"' : 'def greet(name): ...  → name adalah PARAMETER (slot kosong)';
  return (
    <Frame label="Lab kode · S4" title="Parameter adalah slot, argument isinya" embedded={embedded}>
      <OpChip w={1100}>{op}</OpChip>
      <Box x={660} y={160} w={600} h={110} tone="pale" style={{opacity: defT, fontFamily: MONO, fontSize: 32}}>def greet(name):</Box>
      <Box x={SETUP_BOX_X - 220} y={SETUP_BOX_Y + 160} w={SETUP_BOX_W + 40} h={SETUP_BOX_H} tone="muted" style={{opacity: defT, fontFamily: MONO, fontSize: 30}}>name = ?</Box>
      <Arrow x1={960} y1={270} x2={700} y2={400} t={a1T} />
      <Box x={460} y={410} w={480} h={110} tone="navy" style={{opacity: a1T, fontFamily: MONO, fontSize: 34}}>greet("Andi")</Box>
      <Box x={1000} y={410} w={340} h={110} tone="ok" style={{opacity: bindAndi, fontFamily: MONO, fontSize: 32}}>name = "Andi"</Box>
      <Arrow x1={700} y1={520} x2={700} y2={620} t={out1T} />
      <Box x={460} y={630} w={480} h={100} tone="ok" style={{opacity: out1T, fontFamily: MONO, fontSize: 32}}>Hello, Andi</Box>
      <Arrow x1={960} y1={270} x2={1220} y2={400} t={a2T} color={C.muted} opacity={a2T > 0 ? 1 : 0} />
      <Box x={1000} y={410} w={480} h={110} tone="navy" style={{opacity: a2T, fontFamily: MONO, fontSize: 34, display: a2T > 0.02 ? 'flex' : 'none'}}>greet("Citra")</Box>
      <Box x={1500} y={410} w={340} h={110} tone="ok" style={{opacity: bindCitra, fontFamily: MONO, fontSize: 32, display: bindCitra > 0.02 ? 'flex' : 'none'}}>name = "Citra"</Box>
      <Arrow x1={1180} y1={520} x2={1180} y2={620} t={out2T} />
      <Box x={960} y={630} w={480} h={100} tone="ok" style={{opacity: out2T, fontFamily: MONO, fontSize: 32, display: out2T > 0.02 ? 'flex' : 'none'}}>Hello, Citra</Box>
      <Caption t={1}>
        {f > PA_STEPS[1] ? 'Argument "Citra" MENGGANTI isi slot name -- logic di dalam function tidak berubah sama sekali, hanya datanya'
          : f > PA_STEPS[0] ? '"Andi" adalah ARGUMENT: nilai nyata yang dikirim saat memanggil, lalu diikat ke parameter name'
          : 'name di definisi hanyalah nama slot -- belum ada nilai sampai function benar-benar dipanggil'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 3. return membawa nilai balik (S5) */
const RV_STEPS = [28, 85, 130, 175];
export const ReturnValue: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const defT = pOut(f, 0, 22);
  const callT = p(f, 28, 50); const retT = p(f, 40, 62); const resultT = p(f, 58, 78);
  const print1T = p(f, 85, 107);
  const print2T = p(f, 130, 152);
  const op = f > RV_STEPS[2] ? 'print(result * 2)' : f > RV_STEPS[1] ? 'print(result)' : f > RV_STEPS[0] ? 'return a + b  → MENGHENTIKAN function, membawa nilai balik' : 'result = add(5, 3)';
  return (
    <Frame label="Lab kode · S5" title="return menghentikan & membawa nilai" embedded={embedded}>
      <OpChip w={1000}>{op}</OpChip>
      <Box x={660} y={90} w={600} h={80} tone="pale" style={{opacity: defT, fontFamily: MONO, fontSize: 28}}>def add(a, b):</Box>
      <Box x={700} y={190} w={520} h={80} tone="navy" style={{opacity: callT, fontFamily: MONO, fontSize: 28}}>add(5, 3)</Box>
      <Arrow x1={960} y1={270} x2={960} y2={330} t={retT} />
      <Box x={760} y={340} w={400} h={90} tone="ok" style={{opacity: retT, fontFamily: MONO, fontSize: 32, boxShadow: retT > 0.1 ? `0 0 40px 8px rgba(44,106,67,${0.4 * retT})` : 'none'}}>return 8</Box>
      <Arrow x1={960} y1={430} x2={960} y2={490} t={resultT} />
      <Box x={SETUP_BOX_X} y={SETUP_BOX_Y} w={SETUP_BOX_W} h={SETUP_BOX_H} tone="ok" style={{opacity: resultT, fontFamily: MONO, fontSize: 34}}>result = 8</Box>
      <Box x={760} y={500} w={400} h={80} tone="white" style={{opacity: resultT, fontFamily: MONO, fontSize: 28}}>result = 8</Box>
      <div style={{position: 'absolute', left: 0, top: 600, width: 1920, textAlign: 'center', fontFamily: MONO, fontSize: 30, color: print1T > 0.5 ? C.navy : '#CBD5E3', opacity: p(f, 85, 100)}}>print(result) → 8</div>
      <div style={{position: 'absolute', left: 0, top: 645, width: 1920, textAlign: 'center', fontFamily: MONO, fontSize: 30, color: print2T > 0.5 ? C.navy : '#CBD5E3', opacity: p(f, 130, 145)}}>print(result * 2) → 16</div>
      <Caption t={1}>
        {f > RV_STEPS[2] ? 'result masih bernilai 8 di luar function -- result * 2 dihitung belakangan, bukan di dalam add()'
          : f > RV_STEPS[1] ? 'result menyimpan ANGKA 8, bukan tampilan -- print di sini baru membuatnya terlihat'
          : f > RV_STEPS[0] ? 'return MENGHENTIKAN add() seketika dan mengirim nilai 8 kembali ke pemanggilnya'
          : 'add(5, 3) dipanggil; a dan b diikat ke 5 dan 3 di dalam function'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 4. print vs return (S6) -- miskonsepsi utama */
const PR_STEPS = [30, 85, 135, 180, 225];
export const PrintVsReturn: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const defT = pOut(f, 0, 24);
  const xCallT = p(f, 30, 52); const xPrintT = p(f, 40, 62); const xNoneT = p(f, 48, 70);
  const yCallT = p(f, 85, 107); const yRetT = p(f, 97, 119);
  const printXT = p(f, 135, 157);
  const printYT = p(f, 180, 202);
  const op = f > PR_STEPS[3] ? 'print(y * 2)  → 10' : f > PR_STEPS[2] ? 'print(x)  → None' : f > PR_STEPS[1] ? 'y = get_sum(2, 3)  → return diam-diam, y = 5' : f > PR_STEPS[0] ? 'x = show_sum(2, 3)  → mencetak "5", tapi x = None' : 'dua function: show_sum (print) vs get_sum (return)';
  return (
    <Frame label="Lab kode · S6" title="print menampilkan, return mengembalikan" embedded={embedded}>
      <OpChip w={1200}>{op}</OpChip>
      <Box x={200} y={140} w={620} h={100} tone="pale" style={{opacity: defT, fontFamily: MONO, fontSize: 28}}>def show_sum(a, b): print(a+b)</Box>
      <Box x={1050} y={140} w={620} h={100} tone="pale" style={{opacity: defT, fontFamily: MONO, fontSize: 28}}>def get_sum(a, b): return a+b</Box>
      <Box x={230} y={270} w={520} h={100} tone="navy" style={{opacity: xCallT, fontFamily: MONO, fontSize: 30}}>x = show_sum(2, 3)</Box>
      <Arrow x1={490} y1={370} x2={330} y2={470} t={xPrintT} color={C.ok} />
      <Box x={130} y={480} w={420} h={100} tone="ok" style={{opacity: xPrintT, fontFamily: MONO, fontSize: 30}}>layar: 5</Box>
      <Arrow x1={490} y1={370} x2={650} y2={470} t={xNoneT} color={C.bad} />
      <Box x={570} y={480} w={420} h={100} tone="bad" style={{opacity: xNoneT, fontFamily: MONO, fontSize: 30}}>x = None</Box>
      <Box x={1080} y={270} w={520} h={100} tone="navy" style={{opacity: yCallT, fontFamily: MONO, fontSize: 30}}>y = get_sum(2, 3)</Box>
      <Arrow x1={1340} y1={370} x2={1340} y2={470} t={yRetT} color={C.ok} />
      <Box x={1150} y={480} w={420} h={100} tone="ok" style={{opacity: yRetT, fontFamily: MONO, fontSize: 30}}>y = 5 (diam, tak tercetak)</Box>
      <div style={{position: 'absolute', left: 0, top: 650, width: 1920, textAlign: 'center', fontFamily: MONO, fontSize: 36, color: printXT > 0.5 ? C.navy : '#CBD5E3', opacity: p(f, 135, 150)}}>print(x) → None</div>
      <div style={{position: 'absolute', left: 0, top: 710, width: 1920, textAlign: 'center', fontFamily: MONO, fontSize: 36, color: printYT > 0.5 ? C.navy : '#CBD5E3', opacity: p(f, 180, 195)}}>print(y * 2) → 10</div>
      <Caption t={1}>
        {f > PR_STEPS[3] ? 'y menyimpan ANGKA 5 (hasil return), jadi y * 2 bisa dihitung lagi: 10'
          : f > PR_STEPS[2] ? 'x bukan 5! show_sum tidak punya return eksplisit, jadi otomatis mengembalikan None'
          : f > PR_STEPS[1] ? 'get_sum TIDAK mencetak apa pun ke layar -- nilainya cuma dikembalikan secara diam-diam ke y'
          : f > PR_STEPS[0] ? 'show_sum mencetak "5" ke layar, tapi function ini TIDAK PUNYA return -- x tidak pernah menerima angka itu'
          : 'show_sum pakai print di dalam body; get_sum pakai return -- keduanya terlihat mirip tapi efeknya beda total'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 5. alur function: input -> proses -> output (S7, konsep) */
const WF_STEPS = [40, 120, 190];
export const WorkflowDiagram: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const t1 = pOut(f, 0, 28); const arrow1 = p(f, 10, 32);
  const t2 = pOut(f, 40, 68); const arrow2 = p(f, 50, 72);
  const t3 = pOut(f, 70, 98);
  const call1T = p(f, 120, 144);
  const call2T = p(f, 155, 179);
  return (
    <Frame label="Konsep · S7" title="Alur function: input, proses, output" embedded={embedded}>
      <div style={{position: 'absolute', left: 150, top: 110, width: 440, opacity: t1, textAlign: 'center'}}>
        <Box x={0} y={0} w={440} h={120} tone="pale" style={{position: 'relative', margin: '0 auto', fontSize: 28}}>argument (input)</Box>
      </div>
      <Arrow x1={620} y1={170} x2={770} y2={170} t={arrow1} />
      <div style={{position: 'absolute', left: 790, top: 110, width: 440, opacity: t2, textAlign: 'center'}}>
        <Box x={0} y={0} w={440} h={120} tone="navy" style={{position: 'relative', margin: '0 auto', fontSize: 28}}>body (proses)</Box>
      </div>
      <Arrow x1={1260} y1={170} x2={1410} y2={170} t={arrow2} />
      <div style={{position: 'absolute', left: 1430, top: 110, width: 440, opacity: t3, textAlign: 'center'}}>
        <Box x={0} y={0} w={340} h={120} tone="ok" style={{position: 'relative', margin: '0 auto', fontSize: 28}}>return value (output)</Box>
      </div>
      <div style={{position: 'absolute', left: 0, top: 260, width: 1920, textAlign: 'center', fontSize: 24, color: C.muted, opacity: t3}}>function yang SAMA dipanggil ulang dengan input berbeda, hasilnya ikut berbeda</div>
      <Box x={260} y={340} w={620} h={90} tone="pale" style={{opacity: call1T, fontFamily: MONO, fontSize: 28, flexDirection: 'column', gap: 4}}>
        <span>get_grade(85)</span>
      </Box>
      <Arrow x1={880} y1={385} x2={1040} y2={385} t={call1T} />
      <Box x={1060} y={340} w={260} h={90} tone="ok" style={{opacity: call1T, fontFamily: MONO, fontSize: 36}}>"B"</Box>
      <Box x={260} y={450} w={620} h={90} tone="pale" style={{opacity: call2T, fontFamily: MONO, fontSize: 28, flexDirection: 'column', gap: 4}}>
        <span>get_grade(60)</span>
      </Box>
      <Arrow x1={880} y1={495} x2={1040} y2={495} t={call2T} />
      <Box x={1060} y={450} w={260} h={90} tone="ok" style={{opacity: call2T, fontFamily: MONO, fontSize: 36}}>"D"</Box>
      <Caption t={1}>
        {f > WF_STEPS[1] ? 'Logic di dalam get_grade tidak berubah sama sekali -- yang berubah cuma argument yang dikirim'
          : f > WF_STEPS[0] ? 'body menjalankan perhitungan, lalu return mengirim hasil akhirnya ke pemanggil sebagai output'
          : 'Setiap function menerima input lewat argument, memprosesnya di body, lalu mengirim output lewat return'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 6. get_grade: tangga elif (S8) */
const GG_STEPS = [30, 80, 140, 190];
export const GetGrade: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const scoreT = pOut(f, 0, 22);
  const test1T = p(f, 30, 54);
  const test2T = p(f, 80, 104); const retT = p(f, 92, 112);
  const stopT = p(f, 140, 164);
  const op = f > GG_STEPS[2] ? 'return "B"  → function BERHENTI di sini' : f > GG_STEPS[1] ? 'elif score >= 80:  → True' : f > GG_STEPS[0] ? 'if score >= 90:  → False' : 'score = 85 (parameter)';
  return (
    <Frame label="Lab kode · S8" title="get_grade: tangga if/elif/else" embedded={embedded}>
      <OpChip w={960}>{op}</OpChip>
      <Box x={SETUP_BOX_X} y={SETUP_BOX_Y} w={SETUP_BOX_W} h={SETUP_BOX_H} tone="pale" style={{opacity: scoreT, fontFamily: MONO, fontSize: 36}}>score = 85</Box>
      <div style={{position: 'absolute', left: 300, top: 160, width: 700, opacity: test1T}}>
        <Box x={0} y={0} w={700} h={100} tone="muted" style={{position: 'relative', fontFamily: MONO, fontSize: 30}}>score &gt;= 90 ?  → False</Box>
      </div>
      <div style={{position: 'absolute', left: 300, top: 300, width: 700, opacity: test2T}}>
        <Box x={0} y={0} w={700} h={100} tone="ok" style={{position: 'relative', fontFamily: MONO, fontSize: 30, boxShadow: test2T > 0.1 ? `0 0 40px 8px rgba(44,106,67,${0.35 * test2T})` : 'none'}}>score &gt;= 80 ?  → True</Box>
      </div>
      <Arrow x1={650} y1={400} x2={650} y2={480} t={retT} color={C.ok} />
      <Box x={450} y={490} w={400} h={120} tone="ok" style={{opacity: retT, fontFamily: MONO, fontSize: 40}}>return "B"</Box>
      <div style={{position: 'absolute', left: 1060, top: 300, width: 600, opacity: gatedDim(test2T, 1, 2)}}>
        <Box x={0} y={0} w={600} h={300} tone="muted" style={{position: 'relative', fontFamily: MONO, fontSize: 26, flexDirection: 'column', gap: 16}}>
          <span style={{textDecoration: 'line-through'}}>elif score &gt;= 70: ...</span>
          <span style={{textDecoration: 'line-through'}}>else: return "D"</span>
          <span style={{fontSize: 22, color: C.muted}}>tidak pernah dicek -- function sudah return</span>
        </Box>
      </div>
      <Caption t={1}>
        {f > GG_STEPS[2] ? 'Begitu return "B" jalan, get_grade LANGSUNG berhenti -- elif 70 dan else tidak pernah dicek sama sekali'
          : f > GG_STEPS[1] ? 'Ambang berikutnya (80) True: inilah cabang pemenang, hasilnya "B"'
          : f > GG_STEPS[0] ? 'Ambang tertinggi (90) diuji LEBIH DULU dan ternyata False'
          : 'Tangga if/elif/else diuji dari atas; score datang sebagai parameter'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 7. default & keyword argument (S11) */
const DK_STEPS = [30, 95, 160];
export const DefaultKwArg: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const defT = pOut(f, 0, 22);
  const call1T = p(f, 30, 54); const useDefaultT = p(f, 42, 64); const out1T = p(f, 62, 82);
  const call2T = p(f, 95, 119); const overrideT = p(f, 107, 129); const out2T = p(f, 127, 147);
  const op = f > DK_STEPS[1] ? 'greet("Budi", greeting="Good morning")  → greeting DIGANTI' : f > DK_STEPS[0] ? 'greet("Budi")  → greeting pakai DEFAULT' : 'def greet(name, greeting="Hello"): ...';
  return (
    <Frame label="Lab kode · S11" title="default value & keyword argument" embedded={embedded}>
      <OpChip w={1200}>{op}</OpChip>
      <Box x={520} y={140} w={880} h={100} tone="pale" style={{opacity: defT, fontFamily: MONO, fontSize: 30}}>def greet(name, greeting="Hello"):</Box>
      <Box x={320} y={280} w={480} h={100} tone="navy" style={{opacity: call1T, fontFamily: MONO, fontSize: 32}}>greet("Budi")</Box>
      <Arrow x1={560} y1={380} x2={560} y2={460} t={useDefaultT} />
      <Box x={320} y={470} w={480} h={100} tone="ok" style={{opacity: useDefaultT, fontFamily: MONO, fontSize: 28}}>greeting = "Hello" (default)</Box>
      <Box x={320} y={590} w={480} h={100} tone="white" style={{opacity: out1T, fontFamily: MONO, fontSize: 30}}>Hello, Budi</Box>
      <Box x={1100} y={280} w={760} h={100} tone="navy" style={{opacity: call2T, fontFamily: MONO, fontSize: 28, display: call2T > 0.02 ? 'flex' : 'none'}}>greet("Budi", greeting="Good morning")</Box>
      <Arrow x1={1480} y1={380} x2={1480} y2={460} t={overrideT} />
      <Box x={1240} y={470} w={480} h={100} tone="ok" style={{opacity: overrideT, fontFamily: MONO, fontSize: 27, display: overrideT > 0.02 ? 'flex' : 'none'}}>greeting = "Good morning"</Box>
      <Box x={1150} y={590} w={660} h={100} tone="white" style={{opacity: out2T, fontFamily: MONO, fontSize: 30, display: out2T > 0.02 ? 'flex' : 'none'}}>Good morning, Budi</Box>
      <Caption t={1}>
        {f > DK_STEPS[1] ? 'greeting=... di pemanggilan ini adalah KEYWORD ARGUMENT: menyebut nama parameter langsung, mengganti nilai default'
          : f > DK_STEPS[0] ? 'Karena greeting tidak diisi saat memanggil, Python memakai nilai DEFAULT "Hello" dari definisi'
          : 'greeting="Hello" di definisi adalah nilai bawaan -- dipakai HANYA kalau argument itu tidak diisi'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 8. scope: variabel lokal vs NameError (S12) -- miskonsepsi utama */
const SC_STEPS = [35, 95, 150];
export const ScopeDemo: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const defT = pOut(f, 0, 24);
  const callT = p(f, 35, 57); const totalT = p(f, 47, 69); const outT = p(f, 68, 86);
  const fadeT = p(f, 86, 100);
  const errT = p(f, 95, 119);
  const op = f > SC_STEPS[1] ? 'print(total)  → NameError (di luar function)' : f > SC_STEPS[0] ? 'calculate() → total dibuat DI DALAM function' : 'def calculate(): total = 10 + 5; return total';
  return (
    <Frame label="Lab kode · S12" title="scope: total hanya hidup di dalam" embedded={embedded}>
      <OpChip w={1200}>{op}</OpChip>
      <Box x={560} y={120} w={800} h={100} tone="pale" style={{opacity: defT, fontFamily: MONO, fontSize: 28}}>def calculate(): total = 10 + 5; return total</Box>
      <div style={{position: 'absolute', left: 660, top: 250, width: 600, height: 260, opacity: Math.max(callT, totalT) * (1 - fadeT), border: `3px dashed ${C.blue}`, borderRadius: 10}}>
        <div style={{position: 'absolute', left: 0, top: -34, width: 600, textAlign: 'center', fontSize: 22, fontWeight: 800, color: C.blue, textTransform: 'uppercase', letterSpacing: '.02em'}}>local scope: calculate()</div>
        <Box x={100} y={70} w={400} h={110} tone="ok" style={{opacity: totalT, fontFamily: MONO, fontSize: 32}}>total = 15</Box>
      </div>
      <Arrow x1={960} y1={520} x2={960} y2={600} t={outT} />
      <Box x={760} y={610} w={400} h={100} tone="white" style={{opacity: outT, fontFamily: MONO, fontSize: 32}}>print(calculate()) → 15</Box>
      <div style={{position: 'absolute', left: 660, top: 520, width: 600, textAlign: 'center', opacity: fadeT, fontSize: 24, color: C.muted}}>local scope sudah DIBUANG setelah function selesai</div>
      <Box x={660} y={740} w={600} h={130} tone="bad" style={{opacity: errT, fontFamily: MONO, fontSize: 30, flexDirection: 'column', gap: 4}}>
        <span>NameError</span>
        <span style={{fontSize: 22, fontWeight: 500}}>name 'total' is not defined</span>
      </Box>
      <Caption t={1}>
        {f > SC_STEPS[1] ? 'total cuma dikenal (local) DI DALAM calculate -- di luar function, nama itu tidak ada sama sekali'
          : f > SC_STEPS[0] ? 'total dibuat di dalam function; begitu function selesai, local scope-nya lenyap bersama isinya'
          : 'Oper informasi lewat parameter dan return value -- jangan andalkan variabel di dalam function "bocor" keluar'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 9. laporan modular: import + panggil function lain (S14) */
const MR_STEPS = [30, 75, 120, 170];
export const ModularReport: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const defT = pOut(f, 0, 24);
  const checkT = p(f, 30, 54);
  const statusT = p(f, 75, 99);
  const printT = p(f, 120, 144);
  const op = f > MR_STEPS[2] ? 'print(name, get_grade(score), status)' : f > MR_STEPS[1] ? 'status = "Pass"' : f > MR_STEPS[0] ? 'is_passed(85)  → True' : 'show_result("Andi", 85)';
  return (
    <Frame label="Lab kode · S14" title="Laporan modular memanggil function lain" embedded={embedded}>
      <OpChip w={1100}>{op}</OpChip>
      <Box x={200} y={120} w={700} h={90} tone="pale" style={{opacity: defT, fontFamily: MONO, fontSize: 24}}>from grades import get_grade, is_passed</Box>
      <Box x={1020} y={120} w={660} h={90} tone="pale" style={{opacity: defT, fontFamily: MONO, fontSize: 24}}>def show_result(name, score): ...</Box>
      <Box x={SETUP_BOX_X} y={SETUP_BOX_Y + 100} w={SETUP_BOX_W} h={SETUP_BOX_H} tone="navy" style={{opacity: pOut(f, 20, 44), fontFamily: MONO, fontSize: 30}}>Andi, 85</Box>
      <Box x={560} y={280} w={700} h={100} tone="ok" style={{opacity: checkT, fontFamily: MONO, fontSize: 30}}>is_passed(85) → True</Box>
      <Arrow x1={910} y1={380} x2={910} y2={460} t={statusT} />
      <Box x={660} y={470} w={500} h={100} tone="ok" style={{opacity: statusT, fontFamily: MONO, fontSize: 32}}>status = "Pass"</Box>
      <Arrow x1={910} y1={570} x2={910} y2={650} t={printT} />
      <Box x={560} y={660} w={700} h={110} tone="white" style={{opacity: printT, fontFamily: MONO, fontSize: 32}}>Andi B Pass</Box>
      <Caption t={1}>
        {f > MR_STEPS[2] ? 'print menggabungkan name, hasil get_grade(score), dan status -- tiga function/variabel bekerja sama lewat satu baris'
          : f > MR_STEPS[1] ? 'Karena is_passed bernilai True, cabang "Pass" yang dipakai'
          : f > MR_STEPS[0] ? 'show_result memanggil is_passed -- function yang di-import dari file lain, bukan ditulis ulang'
          : 'show_result("Andi", 85) memulai: name dan score diikat ke argumennya'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 10. assert: menguji function sendiri (S16) */
const AS_STEPS = [26, 68, 110, 152, 195, 230];
export const AssertDemo: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const defT = pOut(f, 0, 20);
  const checks = [
    {label: 'get_grade(89) == "B"', done: p(f, 26, 46), start: 26},
    {label: 'get_grade(90) == "A"', done: p(f, 68, 88), start: 68},
    {label: 'is_passed(74) == False', done: p(f, 110, 130), start: 110},
    {label: 'is_passed(75) == True', done: p(f, 152, 172), start: 152},
  ];
  const finalT = p(f, 195, 219);
  const activeIdx = f > AS_STEPS[2] ? 3 : f > AS_STEPS[1] ? 2 : f > AS_STEPS[0] ? 1 : 0;
  const op = f > AS_STEPS[3] ? 'print("Four checks passed")' : `assert ${checks[activeIdx].label}`;
  return (
    <Frame label="Lab kode · S16" title="assert: cek sendiri, berhenti jika salah" embedded={embedded}>
      <OpChip w={1000}>{op}</OpChip>
      <Box x={560} y={120} w={800} h={90} tone="pale" style={{opacity: defT, fontFamily: MONO, fontSize: 26}}>from grades import get_grade, is_passed</Box>
      <div style={{position: 'absolute', left: 310, top: 260, width: 1300, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 24}}>
        {checks.map((c, i) => {
          const appear = pOut(f, c.start, c.start + 14);
          return (
          <div key={i} style={{opacity: appear, transform: `scale(${mix(c.done, 0.9, 1)})`}}>
            <Box x={0} y={0} w={300} h={180} tone={c.done > 0.5 ? 'ok' : 'muted'} style={{position: 'relative', margin: '0 auto', flexDirection: 'column', gap: 10, fontFamily: MONO, fontSize: 20}}>
              <span>assert {c.label}</span>
              <span style={{fontSize: 32, fontWeight: 800}}>{c.done > 0.5 ? '✓ True' : '…'}</span>
            </Box>
          </div>
          );
        })}
      </div>
      <Box x={660} y={520} w={600} h={120} tone="ok" style={{opacity: finalT, fontFamily: MONO, fontSize: 34, boxShadow: finalT > 0.1 ? `0 0 40px 8px rgba(44,106,67,${0.35 * finalT})` : 'none'}}>Four checks passed</Box>
      <Caption t={1}>
        {f > AS_STEPS[3] ? 'Keempat assert bernilai True, jadi program lanjut sampai baris print terakhir'
          : f > AS_STEPS[2] ? 'assert MENGECEK kondisi saat program jalan -- kalau salah, program langsung berhenti dengan AssertionError'
          : 'assert dipakai untuk MENGUJI kode kita sendiri, bukan untuk memvalidasi input dari pengguna'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 11. rekursi: countdown (S18, bonus/opsional) */
const RC_STEPS = [30, 70, 110, 150, 195];
export const RecursionCountdown: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const defT = pOut(f, 0, 22);
  const frames = [3, 2, 1, 0];
  const frameStart = [30, 70, 110, 150];
  const frameAt = (i: number) => p(f, frameStart[i], frameStart[i] + 20);
  const doneT = p(f, 150, 172);
  const unwindT = p(f, 195, 219);
  const activeFrameIdx = f > RC_STEPS[2] ? 3 : f > RC_STEPS[1] ? 2 : f > RC_STEPS[0] ? 1 : 0;
  const op = f > RC_STEPS[3] ? 'n <= 0 → print("Finished"); return  → tumpukan mulai dibongkar' : f >= RC_STEPS[0] ? `countdown(${frames[activeFrameIdx]})` : 'def countdown(n): ...';
  return (
    <Frame label="Bonus · S18" title="Rekursi: function memanggil dirinya sendiri" embedded={embedded}>
      <OpChip w={1000}>{op}</OpChip>
      <Box x={620} y={110} w={680} h={90} tone="pale" style={{opacity: defT, fontFamily: MONO, fontSize: 26}}>def countdown(n): ...</Box>
      <div style={{position: 'absolute', left: 560, top: 230, width: 800}}>
        {frames.map((n, i) => {
          const t = frameAt(i);
          const base = 230 + i * 100;
          const isBase = n === 0;
          return (
            <div key={i} style={{position: 'absolute', left: 0, top: i * 108, width: 800, opacity: t, transform: `translateY(${mix(t, 24, 0)}px)`}}>
              <Box x={0} y={0} w={800} h={92} tone={isBase ? 'ok' : 'navy'} style={{position: 'relative', fontFamily: MONO, fontSize: 28}}>
                countdown({n}) {isBase ? '→ print("Finished"); return (base case)' : `→ print(${n}); countdown(${n - 1})`}
              </Box>
            </div>
          );
        })}
      </div>
      <div style={{position: 'absolute', left: 0, top: 700, width: 1920, textAlign: 'center', fontFamily: MONO, fontSize: 32, color: C.navy, opacity: unwindT}}>Output: 3, 2, 1, Finished</div>
      <Caption t={1}>
        {f > RC_STEPS[3] ? 'Base case (n &lt;= 0) tercapai: tidak ada panggilan baru lagi, tumpukan countdown berhenti bertambah'
          : f > RC_STEPS[0] ? 'Setiap panggilan memanggil dirinya sendiri dengan input yang LEBIH SEDERHANA (n - 1)'
          : 'countdown(3) memanggil countdown(2), yang memanggil countdown(1), dan seterusnya'}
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
  meta('defineCall', 'def vs call', DefineCall, DC_STEPS, ['def dibuat', 'call pertama', 'call kedua'], [1, 1, 2, 3]),
  meta('paramArg', 'parameter vs argument', ParamArg, PA_STEPS, ['def dengan slot', 'call Andi', 'call Citra'], [1, 1, 2, 3]),
  meta('returnValue', 'return membawa nilai', ReturnValue, RV_STEPS, ['def', 'call+return', 'print result', 'print result*2'], [1, 1, 2, 3, 4]),
  meta('printVsReturn', 'print vs return', PrintVsReturn, PR_STEPS, ['dua def', 'show_sum→None', 'get_sum→5 diam', 'print(x)=None', 'print(y*2)=10'], [1, 1, 1, 1, 2, 3, 4, 5]),
  meta('workflowDiagram', 'alur input-proses-output', WorkflowDiagram, WF_STEPS, ['3 kotak alur', 'get_grade(85)', 'get_grade(60)'], [1, 2, 3]),
  meta('getGrade', 'get_grade tangga elif', GetGrade, GG_STEPS, ['score=85', 'if 90 False', 'elif 80 True+return', 'berhenti'], [1, 2, 2, 3, 3, 4, 4, 4, 4]),
  meta('defaultKwArg', 'default & keyword argument', DefaultKwArg, DK_STEPS, ['def+default', 'call default', 'call keyword'], [1, 1, 2, 3]),
  meta('scopeDemo', 'scope lokal', ScopeDemo, SC_STEPS, ['def', 'calculate() lokal', 'NameError di luar'], [1, 1, 1, 2, 3]),
  meta('modularReport', 'show_result memanggil function lain', ModularReport, MR_STEPS, ['def+import', 'is_passed True', 'status Pass', 'print gabungan'], [1, 1, 1, 1, 1, 1, 1, 4]),
  meta('assertDemo', 'assert menguji function', AssertDemo, AS_STEPS, ['import', 'assert 1', 'assert 2', 'assert 3', 'assert 4', 'print lulus'], [1, 2, 3, 4, 5, 6]),
  meta('recursionCountdown', 'rekursi countdown', RecursionCountdown, RC_STEPS, ['def', 'countdown(3)', 'countdown(2)', 'countdown(1)', 'countdown(0) base case'], [1, 1, 1, 1, 1, 1, 5]),
];
