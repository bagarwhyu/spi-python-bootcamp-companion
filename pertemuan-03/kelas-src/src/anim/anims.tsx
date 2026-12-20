// Dua belas animasi materi Pertemuan 03 (kontrol alur: if/elif/else, for, while, break/continue),
// dibangun sebagai CERITA bertahap mengikuti pola Pertemuan 01/02. Semua 1920x1080, 30 fps.
// `steps` = frame akhir tiap langkah; kelas.html memutar satu langkah per tekanan panah kanan,
// serentak dengan InterpreterReader (lihat lineMap di registry di bawah).
import React from 'react';
import {Easing, useCurrentFrame} from 'remotion';
import {AnimProps, Arrow, Box, Burst, C, Caption, FONT, Frame, Lock, MONO, OpChip, SETUP_BOX_H, SETUP_BOX_W, SETUP_BOX_X, SETUP_BOX_Y, clamp01, gatedDim, mix, p, pBack, pIn, pLin, pOut} from './kit';

const PI = Math.PI;
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lerpColor = (t: number, a: string, b: string) => {
  const A = hex(a), B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * clamp01(t))).join(',')})`;
};
const GLOW = (a: number, color = '28,85,156') => `0 0 ${Math.round(46 * a)}px ${Math.round(10 * a)}px rgba(${color},${0.55 * a})`;

const Tag: React.FC<{x: number; y: number; w: number; children: React.ReactNode; color?: string; size?: number; opacity?: number; bg?: string}> = ({x, y, w, children, color = C.blue, size = 30, opacity = 1, bg}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, textAlign: 'center', fontFamily: MONO, fontSize: size, fontWeight: 800, color, opacity, background: bg, borderRadius: 999}}>{children}</div>
);

/* ============================================================ 1. Tiga struktur kontrol (S3) — konsep, tanpa kode */
const TC_STEPS = [46, 110, 185];
export const ThreeControls: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const t1 = pOut(f, 0, 30); const arrowT = p(f, 4, 28);
  const t2 = pOut(f, 46, 76); const diaT = p(f, 52, 70); const brT = p(f, 72, 100);
  const t3 = pOut(f, 110, 140); const loopT = p(f, 118, 170); const spin = pLin(f, 118, 178);
  const op = f > TC_STEPS[1] ? 'for ... / while ...: — mengulang blok' : f > TC_STEPS[0] ? 'if ... elif ... else: — memilih satu jalur' : 'baris demi baris, dari atas ke bawah';
  return (
    <Frame label="Konsep · S3" title="Sequence, seleksi, iterasi" embedded={embedded}>
      <OpChip w={900}>{op}</OpChip>
      <div style={{position: 'absolute', left: 90, top: 260, width: 520, opacity: t1}}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{position: 'absolute', left: 30 + i * 160, top: 40, width: 100, height: 72, borderRadius: 8, background: C.pale2, border: `2px solid ${C.blue}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 24, color: C.navy, fontWeight: 700}}>baris {i + 1}</div>
        ))}
        <Arrow x1={136} y1={76} x2={186} y2={76} t={arrowT} />
        <Arrow x1={296} y1={76} x2={344} y2={76} t={pOut(f, 10, 34)} />
        <div style={{position: 'absolute', left: 0, top: 150, width: 520, textAlign: 'center', fontWeight: 800, fontSize: 36, color: C.navy}}>Sequence</div>
        <div style={{position: 'absolute', left: 0, top: 200, width: 520, textAlign: 'center', fontSize: 26, color: C.muted}}>pernyataan berjalan berurutan</div>
      </div>
      <div style={{position: 'absolute', left: 700, top: 240, width: 540, opacity: t2}}>
        <svg width={540} height={210} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
          <polygon points="270,10 470,100 270,190 70,100" fill={C.pale2} stroke={C.blue} strokeWidth={4} opacity={diaT} />
          <text x={270} y={108} textAnchor="middle" fontSize={24} fontWeight={700} fill={C.navy}>kondisi?</text>
        </svg>
        <Arrow x1={270} y1={190} x2={160} y2={252} t={brT} color={C.ok} width={6} />
        <Arrow x1={270} y1={190} x2={380} y2={252} t={Math.min(brT, 0.9) * 0.6} color={C.muted} dashed />
        <div style={{position: 'absolute', left: 50, top: 258, fontSize: 24, fontWeight: 800, color: C.ok, opacity: brT}}>True</div>
        <div style={{position: 'absolute', left: 385, top: 258, fontSize: 24, fontWeight: 700, color: C.muted, opacity: brT * 0.6}}>False</div>
        <div style={{position: 'absolute', left: 0, top: 300, width: 540, textAlign: 'center', fontWeight: 800, fontSize: 36, color: C.navy}}>Seleksi</div>
        <div style={{position: 'absolute', left: 0, top: 350, width: 540, textAlign: 'center', fontSize: 26, color: C.muted}}>memilih jalur dari ekspresi</div>
      </div>
      <div style={{position: 'absolute', left: 1360, top: 260, width: 480, opacity: t3}}>
        <div style={{position: 'absolute', left: 160, top: 40, width: 160, height: 90, borderRadius: 8, background: C.pale2, border: `2px solid ${C.blue}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 22, color: C.navy, fontWeight: 700}}>blok</div>
        <svg width={480} height={230} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
          <path pathLength={1} d="M160,85 C40,85 40,220 240,220 C440,220 440,85 320,85" fill="none" stroke={C.blue} strokeWidth={6} strokeLinecap="round"
            strokeDasharray={1} strokeDashoffset={1 - Math.min(1, loopT)} />
          <g transform={`translate(320 85) rotate(90)`} opacity={loopT > 0.85 ? 1 : 0}><polygon points="0,0 -18,-10 -18,10" fill={C.blue} /></g>
        </svg>
        <div style={{position: 'absolute', left: 0, top: 230, width: 480, textAlign: 'center', fontWeight: 800, fontSize: 36, color: C.navy}}>Iterasi</div>
        <div style={{position: 'absolute', left: 0, top: 280, width: 480, textAlign: 'center', fontSize: 26, color: C.muted}}>mengulang sebuah blok</div>
      </div>
      <Caption t={1} y={820}>
        {f > TC_STEPS[1] ? 'Panah melingkar balik ke blok yang sama — itulah iterasi (for, while)'
          : f > TC_STEPS[0] ? 'Belah ketupat bercabang — hanya satu jalur yang berjalan (if/elif/else)'
          : 'Panah lurus: Python mengeksekusi baris berurutan dari atas'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 2. if/else: bandingkan & bercabang (S4) */
const IE_STEPS = [30, 70, 120, 160, 190];
export const IfElse: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const t0 = pOut(f, 0, 20);
  const diaT = p(f, 10, 28);
  const evalT = p(f, 30, 50);
  const passT = p(f, 70, 95); const dimT = p(f, 70, 95);
  const printT = p(f, 120, 140);
  const doneT = p(f, 160, 180);
  const op = f > IE_STEPS[3] ? 'print("Done")' : f > IE_STEPS[2] ? 'print("Pass")' : f > IE_STEPS[1] ? 'else: / print("Retry")  — dilewati' : f > IE_STEPS[0] ? 'if score >= 75:  → True' : 'score = 75';
  return (
    <Frame label="Lab kode · S4" title="Bandingkan dan bercabang" embedded={embedded}>
      <OpChip w={900}>{op}</OpChip>
      <Box x={SETUP_BOX_X} y={SETUP_BOX_Y} w={SETUP_BOX_W} h={SETUP_BOX_H} tone="pale" style={{opacity: t0, fontFamily: MONO, fontSize: 36}}>score = 75</Box>
      <svg width={540} height={210} style={{position: 'absolute', left: 690, top: 220, overflow: 'visible'}}>
        <polygon points="270,10 470,100 270,190 70,100" fill={C.pale2} stroke={C.blue} strokeWidth={4} opacity={diaT} />
        <text x={270} y={96} textAnchor="middle" fontSize={26} fontWeight={700} fill={C.navy} opacity={diaT}>score &gt;= 75 ?</text>
        <text x={270} y={128} textAnchor="middle" fontSize={24} fontWeight={700} fill={evalT > 0.5 ? C.ok : C.muted} opacity={evalT}>{evalT > 0.5 ? 'True' : ''}</text>
      </svg>
      <Arrow x1={960} y1={410} x2={700} y2={560} t={passT} color={C.ok} width={8} glow={passT} />
      <Arrow x1={960} y1={410} x2={1220} y2={560} t={evalT > 0 ? 0.55 : 0} color={C.muted} dashed opacity={1 - dimT * 0.55} />
      <Box x={480} y={570} w={440} h={120} tone="ok" style={{opacity: passT, fontFamily: MONO, fontSize: 38, boxShadow: passT > 0.1 ? GLOW(passT, '44,106,67') : 'none'}}>print("Pass")</Box>
      <Box x={1000} y={570} w={440} h={120} tone="muted" style={{opacity: gatedDim(evalT, 1) * (0.55 - dimT * 0.3), fontFamily: MONO, fontSize: 36}}>print("Retry") — tidak jalan</Box>
      <Box x={760} y={740} w={400} h={110} tone="navy" style={{opacity: printT, fontFamily: MONO, fontSize: 38}}>print("Done")</Box>
      <Arrow x1={700} y1={690} x2={960} y2={760} t={doneT} />
      <Arrow x1={1220} y1={690} x2={960} y2={760} t={doneT * 0.4} dashed color={C.muted} />
      <Caption t={1} y={858}>
        {f > IE_STEPS[3] ? 'Done dicetak di LUAR kedua blok if/else — ia berjalan terlepas dari cabang mana yang dipilih'
          : f > IE_STEPS[2] ? 'Hanya SATU cabang yang berjalan: Pass dicetak, Retry sama sekali tidak dieksekusi'
          : f > IE_STEPS[1] ? 'Ekspresi score >= 75 bernilai True, jadi jalur if yang dipilih, else dilewati'
          : f > IE_STEPS[0] ? 'Titik dua memulai blok; baris di dalamnya berindentasi empat spasi'
          : 'score diberi nilai 75 sebelum pengujian kondisi'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 3. if/elif/else: tangga keputusan (S5) */
const LAD_Y = [120, 290, 460, 630];
const LAD_LABEL = ['score >= 90 ?', 'score >= 80 ?', 'score >= 70 ?', 'else'];
const LAD_GRADE = ['A', 'B', 'C', 'D'];
const EL_STEPS = [26, 70, 118, 170, 210];
export const IfElifElse: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const scoreT = pOut(f, 0, 20);
  // ditest berurutan dari atas; cabang pertama true (indeks 1, score>=80) menang, sisanya tidak dicek
  const testAt = (i: number) => pOut(f, 26 + i * 48, 26 + i * 48 + 30);
  const winT = p(f, 70, 95);
  const assignT = p(f, 118, 140);
  const printT = p(f, 170, 195);
  const op = f > EL_STEPS[3] ? 'print(grade)' : f > EL_STEPS[2] ? 'grade = "B"' : f > EL_STEPS[1] ? 'elif score >= 80:  → True, berhenti di sini' : f > EL_STEPS[0] ? 'if score >= 90:  → False' : 'score = 85';
  return (
    <Frame label="Lab kode · S5" title="Tangga keputusan elif" embedded={embedded}>
      <OpChip w={960}>{op}</OpChip>
      <Box x={SETUP_BOX_X} y={SETUP_BOX_Y} w={SETUP_BOX_W} h={SETUP_BOX_H} tone="pale" style={{opacity: scoreT, fontFamily: MONO, fontSize: 36}}>score = 85</Box>
      {LAD_Y.map((y, i) => {
        const tst = testAt(i);
        const isWinner = i === 1;
        const checked = f > (26 + i * 48);
        const resultTrue = isWinner;
        const dim = i > 1 ? winT : 0;
        return (
          <React.Fragment key={i}>
            <Box x={160} y={y} w={520} h={120} tone={isWinner && winT > 0.1 ? 'ok' : 'pale'}
              style={{opacity: 1 - dim * 0.55, fontFamily: MONO, fontSize: 34,
                boxShadow: isWinner && winT > 0.3 ? GLOW(winT, '44,106,67') : 'none'}}>{i < 3 ? LAD_LABEL[i] : 'else: (tidak pernah dicek)'}</Box>
            {checked && i < 3 && (
              <div style={{position: 'absolute', left: 710, top: y + 35, fontFamily: MONO, fontWeight: 800, fontSize: 32, color: resultTrue ? C.ok : C.bad, opacity: Math.min(1, (tst) * 2)}}>{resultTrue ? '→ True' : '→ False'}</div>
            )}
            {i < 3 && i === 0 && <Arrow x1={420} y1={y + 120} x2={420} y2={LAD_Y[i + 1]} t={pOut(f, 46, 66)} color={C.muted} opacity={isWinner ? 0 : 0.7} />}
          </React.Fragment>
        );
      })}
      <Box x={900} y={300} w={420} h={140} tone="navy" style={{opacity: assignT, fontFamily: MONO, fontSize: 44, boxShadow: assignT > 0.1 ? GLOW(assignT) : 'none'}}>grade = "B"</Box>
      <Arrow x1={680} y1={350} x2={900} y2={370} t={winT} color={C.ok} width={7} />
      <Box x={900} y={500} w={420} h={120} tone="pale" style={{opacity: printT, fontFamily: MONO, fontSize: 42}}>print(grade) → B</Box>
      <Arrow x1={1110} y1={440} x2={1110} y2={500} t={printT} />
      <Caption t={1} y={820}>
        {f > EL_STEPS[3] ? 'Output: B. Cabang di BAWAH pemenang (score>=70, else) tidak pernah dievaluasi'
          : f > EL_STEPS[2] ? 'grade diisi "B" begitu cabang pertama bernilai True ditemukan'
          : f > EL_STEPS[1] ? 'score >= 80 True — tangga BERHENTI di sini; elif/else berikutnya dilewati sepenuhnya'
          : f > EL_STEPS[0] ? 'score >= 90 False — Python lanjut turun ke elif berikutnya'
          : 'Setiap elif dicoba berurutan dari ATAS; cabang TRUE pertama yang menang'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 4. Garis bilangan: kasus batas (S6) — konsep */
const NL_ZONES: [number, number, string, string, string][] = [
  [0, 69, 'D', 'Retry', C.bad], [70, 74, 'C', 'Retry', C.bad], [75, 79, 'C', 'Pass', C.ok], [80, 89, 'B', 'Pass', C.ok], [90, 100, 'A', 'Pass', C.ok],
];
const NL_X0 = 120, NL_W = 1680;
const nlX = (v: number) => NL_X0 + (v / 100) * NL_W;
const NL_STEPS = [40, 90, 140, 190, 240];
export const NumberLineGrades: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const zonesT = pOut(f, 0, 30);
  const boundAt = (i: number) => pOut(f, 40 + i * 50, 40 + i * 50 + 26);
  const sweepX = mix(clamp01((f - 40) / 230), nlX(70), nlX(90));
  const bounds = [70, 75, 80, 90];
  const activeB = f > NL_STEPS[3] ? 3 : f > NL_STEPS[2] ? 2 : f > NL_STEPS[1] ? 1 : f > NL_STEPS[0] ? 0 : -1;
  const op = activeB === 3 ? 'ambang 90 — mulai zona A/Pass' : activeB === 2 ? 'ambang 80 — mulai zona B/Pass' : activeB === 1 ? 'ambang 75 — mulai zona C/Pass' : activeB === 0 ? 'ambang 70 — mulai zona C/Retry' : 'garis bilangan skor 0..100';
  return (
    <Frame label="Konsep · S6" title="Kasus batas: tabel sebagai garis bilangan" embedded={embedded}>
      <OpChip w={900}>{op}</OpChip>
      <div style={{position: 'absolute', left: 0, top: 280, width: 1920, height: 180}}>
        <div style={{position: 'absolute', left: NL_X0, top: 70, width: NL_W, height: 10, background: '#DCE4EF', borderRadius: 6, opacity: zonesT}} />
        {NL_ZONES.map(([lo, hi, grade, status, col], i) => (
          <div key={i} style={{position: 'absolute', left: nlX(lo), top: 52, width: nlX(hi) - nlX(lo), height: 46, background: col, opacity: 0.22 * zonesT, borderRadius: 4}} />
        ))}
        {bounds.map((b, i) => (
          <div key={b} style={{position: 'absolute', left: nlX(b) - 2, top: 40, width: 4, height: 70, background: boundAt(i) > 0.05 ? C.navy : '#B9C6DA', opacity: boundAt(i)}} />
        ))}
        {bounds.map((b, i) => (
          <Tag key={b} x={nlX(b) - 50} y={10} w={100} size={26} opacity={boundAt(i)} color={C.navy}>{b}</Tag>
        ))}
        {NL_ZONES.map(([lo, hi, grade, status, col], i) => (
          <div key={i} style={{position: 'absolute', left: nlX(lo), top: 130, width: nlX(hi) - nlX(lo), textAlign: 'center', opacity: zonesT, fontFamily: MONO}}>
            <div style={{fontSize: 30, fontWeight: 800, color: col}}>{grade}</div>
            <div style={{fontSize: 22, fontWeight: 700, color: col}}>{status}</div>
          </div>
        ))}
        {activeB >= 0 && (
          <div style={{position: 'absolute', left: sweepX - 22, top: -40, width: 44, height: 44, borderRadius: '50%', background: C.blue, boxShadow: GLOW(1), opacity: 0.95}} />
        )}
      </div>
      <Caption t={1} y={760}>
        {activeB === 3 ? 'Sama seperti halaman 5: elif score>=90 diuji PERTAMA — kalau tidak, ambang 90 akan tertimpa oleh elif di bawahnya'
          : activeB === 2 ? '75-79 dan 80-89 sama-sama Pass, tapi nilai hurufnya beda — dua aturan terpisah, jangan dicampur'
          : activeB === 1 ? '70-74 dan 75-79 sama-sama nilai C, tapi status lulusnya beda: hanya >=75 yang Pass'
          : activeB === 0 ? 'Di bawah 70: nilai D dan status Retry'
          : 'Lima zona skor; batasnya persis angka yang diuji tiap elif di halaman 5 (70, 75, 80, 90)'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 5. Input dari pengguna (S7) */
const IN_STEPS = [40, 90, 140, 190];
export const InputDemo: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const nameChars = 'Andi'.split('');
  const scoreChars = '75'.split('');
  const typedName = Math.floor(clamp01((f - 10) / 30) * nameChars.length);
  const typedScore = Math.floor(clamp01((f - 50) / 30) * scoreChars.length);
  const boxT = pOut(f, 0, 20);
  const branchT = p(f, 90, 118);
  const printT = p(f, 140, 165);
  const condT = p(f, 70, 90);
  const op = f > IN_STEPS[2] ? 'print(name, "Pass")' : f > IN_STEPS[1] ? 'score = int(input(...))  → 75' : f > IN_STEPS[0] ? 'name = input(...)  → "Andi"' : 'menunggu input pengguna';
  return (
    <Frame label="Lab kode · S7" title="Mengetik input, lalu bercabang" embedded={embedded}>
      <OpChip w={900}>{op}</OpChip>
      <div style={{position: 'absolute', left: 300, top: 60, width: 560, opacity: boxT}}>
        <div style={{fontFamily: MONO, fontSize: 24, color: C.blue, fontWeight: 700, marginBottom: 8}}>Name:</div>
        <div style={{height: 76, border: `3px solid ${C.navy}`, borderRadius: 6, display: 'flex', alignItems: 'center', padding: '0 20px', fontFamily: MONO, fontSize: 40, background: '#fff'}}>
          {nameChars.slice(0, Math.max(0, typedName)).join('')}<span style={{opacity: f % 30 < 15 && typedName < nameChars.length ? 1 : 0}}>|</span>
        </div>
      </div>
      <div style={{position: 'absolute', left: 1040, top: 60, width: 420, opacity: boxT}}>
        <div style={{fontFamily: MONO, fontSize: 24, color: C.blue, fontWeight: 700, marginBottom: 8}}>Score:</div>
        <div style={{height: 76, border: `3px solid ${C.navy}`, borderRadius: 6, display: 'flex', alignItems: 'center', padding: '0 20px', fontFamily: MONO, fontSize: 40, background: '#fff'}}>
          {scoreChars.slice(0, Math.max(0, typedScore)).join('')}<span style={{opacity: f % 30 < 15 && typedScore < scoreChars.length && f > 50 ? 1 : 0}}>|</span>
        </div>
      </div>
      <svg width={540} height={210} style={{position: 'absolute', left: 690, top: 260, overflow: 'visible', opacity: condT}}>
        <polygon points="270,10 470,100 270,190 70,100" fill={C.pale2} stroke={C.blue} strokeWidth={4} />
        <text x={270} y={100} textAnchor="middle" fontSize={26} fontWeight={700} fill={C.navy}>score &gt;= 75 ?</text>
      </svg>
      <Arrow x1={960} y1={450} x2={700} y2={600} t={branchT} color={C.ok} width={8} glow={branchT} />
      <Arrow x1={960} y1={450} x2={1220} y2={600} t={Math.min(branchT, 0.9) * 0.5} dashed color={C.muted} />
      <Box x={480} y={610} w={440} h={120} tone="ok" style={{opacity: branchT, fontFamily: MONO, fontSize: 36, boxShadow: branchT > 0.1 ? GLOW(branchT, '44,106,67') : 'none'}}>print(name,"Pass")</Box>
      <Box x={1000} y={610} w={440} h={120} tone="muted" style={{opacity: gatedDim(condT, 0.5), fontFamily: MONO, fontSize: 34}}>print(name,"Retry")</Box>
      <Caption t={1} y={800}>
        {f > IN_STEPS[2] ? 'Output: Andi Pass. Contoh ini menganggap pengguna selalu mengetik bilangan bulat yang valid'
          : f > IN_STEPS[1] ? 'int(input(...)) mengonversi teks "75" menjadi angka 75 agar bisa dibandingkan'
          : f > IN_STEPS[0] ? 'input() SELALU mengembalikan teks (str), walau yang diketik angka'
          : 'Program berhenti sejenak menunggu pengguna mengetik Name lalu Score'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 6. for & range (S8) */
const FR_X0 = 220, FR_W = 1480;
const frX = (v: number) => FR_X0 + ((v - 1) / 4) * FR_W;
const FR_STEPS = [30, 70, 110, 150, 190, 220];
export const ForRange: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const lineT = pOut(f, 0, 24);
  const idx = Math.min(4, Math.floor(clamp01((f - 30) / 190) * 5 + 0.001));
  const n = f < 30 ? 0 : Math.min(5, Math.floor((f - 30) / 40) + 1);
  const cur = Math.min(4, n - 1);
  const hop = n > 0 ? pOut(f, 30 + (n - 1) * 40, 30 + (n - 1) * 40 + 24) : 0;
  const prevX = cur > 0 ? frX(cur) : frX(1);
  const dotX = n <= 0 ? frX(1) : mix(hop, cur > 0 ? frX(cur) : frX(1), frX(cur + 1));
  const printedUpTo = Math.max(0, Math.min(5, n));
  const op = n >= 5 ? 'print(number)  → 5 (selesai)' : n > 0 ? `print(number)  → ${n}` : 'for number in range(1, 6):';
  return (
    <Frame label="Lab kode · S8" title="for number in range(1, 6)" embedded={embedded}>
      <OpChip w={820}>{op}</OpChip>
      <div style={{position: 'absolute', left: 0, top: 300, width: 1920, height: 160, opacity: lineT}}>
        <div style={{position: 'absolute', left: FR_X0, top: 70, width: FR_W, height: 8, background: C.pale, borderRadius: 4}} />
        {[1, 2, 3, 4, 5].map((v) => (
          <React.Fragment key={v}>
            <div style={{position: 'absolute', left: frX(v) - 6, top: 60, width: 12, height: 28, background: v <= printedUpTo ? C.ok : C.navy, borderRadius: 3}} />
            <Tag x={frX(v) - 50} y={10} w={100} size={30} color={v <= printedUpTo ? C.ok : C.navy}>{v}</Tag>
          </React.Fragment>
        ))}
      </div>
      <div style={{position: 'absolute', left: dotX - 26, top: 280, width: 52, height: 52, borderRadius: '50%', background: C.blue, boxShadow: GLOW(1), opacity: n > 0 ? 1 : 0}} />
      <div style={{position: 'absolute', left: 0, top: 480, width: 1920, display: 'flex', justifyContent: 'center', gap: 20}}>
        {[1, 2, 3, 4, 5].map((v) => (
          <div key={v} style={{width: 90, height: 90, borderRadius: 8, border: `2px solid ${v <= printedUpTo ? C.ok : C.pale}`, background: v <= printedUpTo ? C.okBg : '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 36, fontWeight: 800, color: v <= printedUpTo ? C.ok : '#CBD5E3', opacity: v <= printedUpTo ? 1 : 0.6}}>{v <= printedUpTo ? v : ''}</div>
        ))}
      </div>
      <Caption t={1} y={780}>
        {n >= 5 ? 'range(1, 6) menghasilkan 1,2,3,4,5 — stop (6) TIDAK disertakan; step bawaannya 1'
          : n > 0 ? `Iterasi ke-${n}: number = ${n}, dicetak lalu lanjut ke nilai berikutnya`
          : 'range(start, stop) menghasilkan start, start+1, ..., sampai SEBELUM stop'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 7. for pada list of dict (S9) */
const SD_STUD: {name: string; score: number; color: string}[] = [
  {name: 'Andi', score: 85, color: C.blue}, {name: 'Budi', score: 70, color: '#7B4FA3'}, {name: 'Citra', score: 75, color: '#B4722B'},
];
const SD_CW = 380, SD_CG = 60, SD_CX0 = 420, SD_CY = 280, SD_CH = 320;
const sdX = (i: number) => SD_CX0 + i * (SD_CW + SD_CG);
const SD_STEPS = [40, 120, 200, 280];
const SDAvatar: React.FC<{color: string}> = ({color}) => (
  <svg width={120} height={120} viewBox="0 0 150 150"><circle cx="75" cy="75" r="72" fill={color} opacity="0.16" />
    <circle cx="75" cy="56" r="26" fill={color} /><path d="M24 128 C24 96 48 84 75 84 C102 84 126 96 126 128 A72 72 0 0 1 24 128 Z" fill={color} /></svg>
);
export const ForListDict: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const reveal = (i: number) => pOut(f, i * 10, i * 10 + 18);
  const cursorIdx = f > SD_STEPS[2] ? 2 : f > SD_STEPS[1] ? 1 : f > SD_STEPS[0] ? 0 : -1;
  const stepStart = cursorIdx < 0 ? 0 : SD_STEPS[Math.max(0, cursorIdx - 1)] ?? 0;
  const walkT = cursorIdx >= 0 ? pOut(f, stepStart, stepStart + 30) : 0;
  const cursorFrom = cursorIdx <= 0 ? sdX(0) + SD_CW / 2 : sdX(cursorIdx - 1) + SD_CW / 2;
  const cursorTo = sdX(Math.max(0, cursorIdx)) + SD_CW / 2;
  const cursorX = cursorIdx < 0 ? sdX(0) + SD_CW / 2 - 300 : mix(walkT, cursorFrom, cursorTo);
  const printedUpTo = Math.max(-1, cursorIdx);
  const op = cursorIdx === 2 ? 'print(student["name"], student["score"]) → Citra 75' : cursorIdx === 1 ? 'print(...) → Budi 70' : cursorIdx === 0 ? 'print(...) → Andi 85' : 'for student in students:';
  return (
    <Frame label="Lab kode · S9" title="Kursor berjalan di atas record" embedded={embedded}>
      <OpChip w={1000}>{op}</OpChip>
      {SD_STUD.map((s, i) => {
        const t = reveal(i);
        const printed = i <= printedUpTo;
        return (
          <div key={i} style={{position: 'absolute', left: sdX(i), top: SD_CY + (1 - t) * 40, width: SD_CW, height: SD_CH, opacity: t, border: `4px solid ${printed ? C.ok : C.navy}`, borderRadius: 16,
            background: printed ? C.okBg : C.pale2, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 20}}>
            <SDAvatar color={s.color} />
            <div style={{fontSize: 40, fontWeight: 800, color: C.navy, marginTop: 6}}>{s.name}</div>
            <div style={{marginTop: 10, fontFamily: MONO, fontSize: 30, fontWeight: 800, padding: '6px 22px', borderRadius: 999, background: printed ? C.ok : '#fff', color: printed ? '#fff' : C.navy, border: `2px solid ${C.navy}`}}>score {s.score}</div>
            <div style={{marginTop: 10, fontSize: 22, color: C.muted}}>students[{i}]</div>
          </div>
        );
      })}
      {cursorIdx >= 0 && (
        <div style={{position: 'absolute', left: cursorX - 60, top: SD_CY - 90, width: 120, textAlign: 'center', fontFamily: MONO, fontWeight: 800, fontSize: 24, color: C.blue}}>
          <div style={{width: 0, height: 0, margin: '0 auto', borderLeft: '16px solid transparent', borderRight: '16px solid transparent', borderTop: `22px solid ${C.blue}`}} />
          student
        </div>
      )}
      <Caption t={1} y={800}>
        {cursorIdx === 2 ? 'Setiap iterasi mengikat student ke dictionary BERIKUTNYA dalam list — kali ini Citra'
          : cursorIdx === 1 ? 'student sekarang menunjuk dictionary Budi; name dan score miliknya yang terbaca'
          : cursorIdx === 0 ? 'student mengikat ke dictionary pertama (Andi); student["name"] dan student["score"] mengambil field-nya'
          : 'students adalah list berisi tiga dictionary; for akan mengunjunginya satu per satu'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 8. Tally + tabel telusur (S10-S11 digabung) */
const TT_SCORES = [85, 70, 75];
const TT_X0 = 220, TT_W = 1260;
const ttX = (i: number) => TT_X0 + i * (TT_W / 3) + TT_W / 6;
const TT_STEPS = [24, 60, 110, 150, 200, 250, 290];
export const TallyTrace: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const setupT = pOut(f, 0, 20);
  const iter = f > TT_STEPS[5] ? 3 : f > TT_STEPS[4] ? 3 : f > TT_STEPS[3] ? 2 : f > TT_STEPS[2] ? 1 : 0; // berapa iterasi sudah DIMULAI (dibaca score-nya)
  const checkT = (i: number) => pOut(f, 60 + i * 50, 60 + i * 50 + 20);
  const passed = TT_SCORES.slice(0, Math.max(0, iter)).filter((s) => s >= 75).length;
  const bumpT = iter > 0 && TT_SCORES[iter - 1] >= 75 ? pBack(f, 60 + (iter - 1) * 50 + 20, 60 + (iter - 1) * 50 + 40, 1.8) : 1;
  const rows = [['Awal', '—', '—', '0'], ...TT_SCORES.map((s, i) => [String(i + 1), String(s), s >= 75 ? 'True' : 'False', String(TT_SCORES.slice(0, i + 1).filter((x) => x >= 75).length)])];
  const visibleRows = 1 + Math.max(0, iter);
  const op = iter >= 3 ? 'print("Passed:", passed) → 2' : iter > 0 ? `if score >= 75: passed += 1  — score=${TT_SCORES[iter - 1]}` : 'scores = [85, 70, 75]; passed = 0';
  return (
    <Frame label="Lab kode · S10-S11" title="Tally counter + tabel telusur" embedded={embedded}>
      <OpChip w={1000}>{op}</OpChip>
      <div style={{position: 'absolute', left: 0, top: 50, width: 1920, opacity: setupT}}>
        {TT_SCORES.map((s, i) => {
          const c = checkT(i);
          const isCur = i === iter - 1 && c > 0 && c < 1;
          const done = i < iter;
          const ok = s >= 75;
          return (
            <Box key={i} x={ttX(i) - 150} y={40} w={300} h={130} tone={done ? (ok ? 'ok' : 'bad') : 'pale'}
              style={{fontFamily: MONO, fontSize: 44, boxShadow: isCur ? GLOW(1) : 'none'}}>score {s}</Box>
          );
        })}
        <div style={{position: 'absolute', left: ttX(0) - 150, top: 200, width: TT_W, textAlign: 'left', fontFamily: MONO, fontSize: 26, color: C.muted}}>scores</div>
      </div>
      <div style={{position: 'absolute', left: 1540, top: 50, width: 300, height: 180, opacity: setupT, border: `3px solid ${C.navy}`, borderRadius: 10, textAlign: 'center', paddingTop: 16, transform: `scale(${mix(bumpT, 1, 1.08)})`}}>
        <div style={{fontSize: 20, fontWeight: 700, color: C.blue, textTransform: 'uppercase'}}>passed</div>
        <div style={{fontSize: 72, fontWeight: 800, color: C.navy, fontFamily: MONO}}>{passed}</div>
      </div>
      <div style={{position: 'absolute', left: 260, top: 280, width: 1400, border: `2px solid ${C.navy}`, borderRadius: 6, overflow: 'hidden'}}>
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1.4fr', background: C.navy, color: '#fff', fontWeight: 800, fontSize: 24}}>
          {['Iterasi', 'score', 'kondisi', 'passed sesudah'].map((h) => <div key={h} style={{padding: '12px 20px'}}>{h}</div>)}
        </div>
        {rows.slice(0, visibleRows).map((r, i) => (
          <div key={i} style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1.4fr', background: i % 2 ? C.pale2 : '#fff', fontFamily: MONO, fontSize: 26,
            opacity: i === 0 ? 1 : pOut(f, 60 + (i - 1) * 50, 60 + (i - 1) * 50 + 20)}}>
            {r.map((c, j) => <div key={j} style={{padding: '10px 20px', color: j === 2 ? (c === 'True' ? C.ok : C.bad) : C.ink, fontWeight: j === 2 ? 800 : 500}}>{c}</div>)}
          </div>
        ))}
      </div>
      <Caption t={1} y={1000}>
        {iter >= 3 ? 'Output: Passed: 2. Tabel telusur merekam setiap iterasi — baris terakhirnya cocok dengan hasil akhir'
          : iter > 0 ? `Iterasi ${iter}: score=${TT_SCORES[iter - 1]} ${TT_SCORES[iter - 1] >= 75 ? '>= 75 True, passed += 1' : '< 75 False, passed tetap'}`
          : 'passed dimulai dari 0; setiap baris tabel adalah satu iterasi for'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 9. Akumulasi + jaga list kosong (S12) */
const AC_SCORES = [85, 70, 75];
const AC_TOTALS = [0, 85, 155, 230];
const AC_STEPS = [26, 70, 120, 170, 220, 260];
export const Accumulate: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const setupT = pOut(f, 0, 20);
  const n = f > AC_STEPS[2] ? 3 : f > AC_STEPS[1] ? 2 : f > AC_STEPS[0] ? 1 : 0;
  const stepT = n > 0 ? pOut(f, 26 + (n - 1) * 44, 26 + (n - 1) * 44 + 30) : 0;
  const fromTotal = AC_TOTALS[Math.max(0, n - 1)], toTotal = AC_TOTALS[n];
  const shownTotal = n === 0 ? 0 : Math.round(mix(stepT, fromTotal, toTotal));
  const guardT = p(f, 170, 195);
  const avgT = p(f, 220, 250);
  const op = f > AC_STEPS[4] ? 'print(round(total/len(scores), 2)) → 76.67' : f > AC_STEPS[3] ? 'if len(scores) > 0:  → True' : n > 0 ? `total += score  → ${shownTotal}` : 'scores = [85, 70, 75]; total = 0';
  return (
    <Frame label="Lab kode · S12" title="Akumulasi total, lalu jaga kosong" embedded={embedded}>
      <OpChip w={1000}>{op}</OpChip>
      <div style={{position: 'absolute', left: 300, top: 70, opacity: setupT, display: 'flex', gap: 40}}>
        {AC_SCORES.map((s, i) => (
          <Box key={i} x={0} y={0} w={260} h={120} tone={i < n ? 'ok' : 'pale'} style={{position: 'relative', fontFamily: MONO, fontSize: 40}}>score {s}</Box>
        ))}
      </div>
      <div style={{position: 'absolute', left: 1460, top: 60, width: 340, height: 220, border: `3px solid ${C.navy}`, borderRadius: 10, textAlign: 'center', paddingTop: 20, opacity: setupT}}>
        <div style={{fontSize: 20, fontWeight: 700, color: C.blue, textTransform: 'uppercase'}}>total</div>
        <div style={{fontSize: 80, fontWeight: 800, color: C.navy, fontFamily: MONO}}>{shownTotal}</div>
        <div style={{fontSize: 22, color: C.muted, marginTop: 6}}>0 → 85 → 155 → 230</div>
      </div>
      <svg width={620} height={220} style={{position: 'absolute', left: 650, top: 330, overflow: 'visible', opacity: Math.min(1, guardT * 1.6 + 0.001) || (f > AC_STEPS[2] ? 0.3 : 0)}}>
        <polygon points="310,10 580,110 310,210 40,110" fill={C.pale2} stroke={C.blue} strokeWidth={4} />
        <text x={310} y={118} textAnchor="middle" fontSize={24} fontWeight={700} fill={C.navy}>len(scores) &gt; 0 ?</text>
      </svg>
      <Arrow x1={960} y1={560} x2={850} y2={690} t={guardT} color={C.ok} width={7} glow={guardT} />
      <Arrow x1={960} y1={560} x2={1340} y2={690} t={Math.min(guardT, 0.9) * 0.4} dashed color={C.muted} />
      <Box x={620} y={700} w={460} h={130} autoWidth tone="ok" style={{opacity: avgT, fontFamily: MONO, fontSize: 34, boxShadow: avgT > 0.1 ? GLOW(avgT, '44,106,67') : 'none'}}>round(total/len(scores),2) → 76.67</Box>
      <Box x={1340} y={700} w={370} h={130} tone="muted" style={{opacity: gatedDim(guardT, 0.45), fontFamily: MONO, fontSize: 32}}>print("No scores")</Box>
      <Caption t={1} y={870}>
        {f > AC_STEPS[4] ? 'Output: 76.67.'
          : f > AC_STEPS[3] ? 'len(scores) > 0 bernilai True (ada 3 skor), jadi rata-rata boleh dihitung'
          : n > 0 ? `total += score pada iterasi ke-${n}: ${fromTotal} + ${AC_SCORES[n - 1]} = ${toTotal}`
          : 'total dimulai 0; tanpa pengaman, list kosong akan membagi dengan nol'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 10. while: dasar (S13) */
const WB_STEPS = [40, 90, 140, 200, 250];
export const WhileBasic: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const setupT = pOut(f, 0, 20);
  const tries = [1, 2, 3, 4];
  const attemptNow = f > WB_STEPS[3] ? 4 : f > WB_STEPS[2] ? 3 : f > WB_STEPS[1] ? 2 : f > WB_STEPS[0] ? 1 : 0;
  const rejectT = p(f, 200, 230);
  const op = attemptNow === 4 ? 'while attempt <= 3:  → False, loop berhenti' : attemptNow > 0 ? `print("Attempt", ${attemptNow}); attempt += 1` : 'attempt = 1';
  return (
    <Frame label="Lab kode · S13" title="while: kondisi di depan pintu" embedded={embedded}>
      <OpChip w={1000}>{op}</OpChip>
      <div style={{position: 'absolute', left: 0, top: 100, width: 1920, display: 'flex', justifyContent: 'center', gap: 60, opacity: setupT}}>
        {tries.map((v) => {
          const checked = attemptNow >= v;
          const rejected = v === 4;
          const executed = v <= 3 && checked;
          return (
            <div key={v} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, position: 'relative'}}>
              <Box x={0} y={0} w={280} h={140} tone={executed ? 'ok' : rejected && checked ? 'bad' : 'pale'}
                style={{position: 'relative', fontFamily: MONO, fontSize: 38, opacity: checked ? 1 : 0.5,
                  transform: rejected && rejectT > 0 && rejectT < 1 ? `translateX(${Math.sin(f * 1.6) * 10 * (1 - rejectT)}px)` : 'none'}}>attempt = {v}</Box>
              <div style={{fontFamily: MONO, fontSize: 28, fontWeight: 800, color: executed ? C.ok : rejected && checked ? C.bad : C.muted, opacity: checked ? 1 : 0.3}}>
                {v <= 3 ? '<= 3 True' : '<= 3 False'}
              </div>
              {executed && <div style={{fontFamily: MONO, fontSize: 24, color: C.navy, background: C.pale2, padding: '6px 16px', borderRadius: 999}}>Attempt {v}</div>}
              {rejected && checked && <Lock x={0} y={10} size={0.9} color={C.bad} />}
            </div>
          );
        })}
      </div>
      <Caption t={1} y={760}>
        {attemptNow === 4 ? 'attempt menjadi 4: 4 <= 3 bernilai False, jadi baris cetak attempt 4 TIDAK PERNAH dijalankan — loop berhenti'
          : attemptNow > 0 ? `Kondisi diuji SEBELUM tiap iterasi: attempt=${attemptNow}, ${attemptNow} <= 3 True, jadi blok dijalankan`
          : 'attempt mulai di 1; while menguji kondisinya dulu sebelum menjalankan isi loop'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 11. while: loop menu (S14) */
const WM_STEPS = [40, 100, 150, 210, 260];
export const WhileMenu: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const setupT = pOut(f, 0, 20);
  const phase = f > WM_STEPS[3] ? 3 : f > WM_STEPS[2] ? 2 : f > WM_STEPS[1] ? 1 : f > WM_STEPS[0] ? 0 : -1;
  const typing1 = clamp01((f - 40) / 24);
  const typing0 = clamp01((f - 150) / 24);
  const op = phase === 3 ? 'print("Goodbye")' : phase === 2 ? 'choice = input(...) → "0"  — keluar loop' : phase === 1 ? 'elif choice != "0": / print("Hello!")' : phase === 0 ? 'choice = input(...) → "1"' : 'choice = ""; while choice != "0":';
  return (
    <Frame label="Lab kode · S14" title="Loop menu: ketik sampai keluar" embedded={embedded}>
      <OpChip w={1000}>{op}</OpChip>
      <div style={{position: 'absolute', left: 560, top: 100, width: 800, opacity: setupT}}>
        <div style={{fontFamily: MONO, fontSize: 24, color: C.blue, fontWeight: 700, marginBottom: 8}}>1=Hello, 0=Exit:</div>
        <div style={{height: 76, border: `3px solid ${C.navy}`, borderRadius: 6, display: 'flex', alignItems: 'center', padding: '0 20px', fontFamily: MONO, fontSize: 40, background: '#fff'}}>
          {phase >= 2 ? (typing0 >= 1 ? '0' : '') : phase >= 0 ? (typing1 >= 1 ? '1' : '') : ''}
        </div>
      </div>
      <div style={{position: 'absolute', left: 560, top: 250, width: 800, display: 'flex', flexDirection: 'column', gap: 18}}>
        {phase >= 1 && <div style={{opacity: pOut(f, 100, 120), fontFamily: MONO, fontSize: 36, background: C.okBg, color: C.ok, border: `2px solid ${C.ok}`, borderRadius: 8, padding: '14px 24px'}}>Hello!  (choice == "1")</div>}
        {phase >= 2 && <div style={{opacity: pOut(f, 150, 170), fontFamily: MONO, fontSize: 30, color: C.muted}}>choice sekarang "0" → while choice != "0" bernilai False</div>}
        {phase >= 3 && <div style={{opacity: pOut(f, 210, 230), fontFamily: MONO, fontSize: 36, background: C.pale2, color: C.navy, border: `2px solid ${C.navy}`, borderRadius: 8, padding: '14px 24px'}}>Goodbye  (di LUAR loop, selalu dicetak)</div>}
      </div>
      <Caption t={1} y={840}>
        {phase === 3 ? 'Goodbye dicetak sekali, di luar loop — tidak peduli berapa kali menu berulang sebelumnya'
          : phase === 2 ? 'choice == "0": loop berhenti karena kondisi while sekarang False'
          : phase === 1 ? 'choice == "1" → mencetak Hello!, lalu while menguji ulang choice != "0" (masih True)'
          : phase === 0 ? 'Pengguna mengetik "1": disimpan ke choice'
          : 'while cocok dipakai saat jumlah pengulangan BELUM diketahui sebelumnya — di sini tergantung input'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 12. break & continue (S15) — paling penting */
const bcX = (v: number, total: number) => 160 + ((v - 1) / (total - 1)) * 1600;
const BC_STEPS = [20, 55, 90, 125, 160, 195, 230, 265, 305];
export const BreakContinue: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const S = BC_STEPS;
  const lineT = pOut(f, 0, 20);
  const step = f >= S[8] ? 9 : f > S[7] ? 8 : f > S[6] ? 7 : f > S[5] ? 6 : f > S[4] ? 5 : f > S[3] ? 4 : f > S[2] ? 3 : f > S[1] ? 2 : f > S[0] ? 1 : 0;
  const round2On = step >= 6;
  // Loop 1 (continue): angka yang sedang diuji sepanjang 1..4
  const n1 = step >= 5 ? 4 : step === 4 ? 3 : step === 3 ? 2 : step === 2 ? 1 : 0;
  const skipT = step === 4 ? pBack(f, S[2], S[3], 1.6) : 1;
  const printed1UpTo = (v: number) => {
    const order: Record<number, number> = {1: S[1], 2: S[2], 4: S[4]};
    return f > (order[v] ?? 999999);
  };
  // Loop 2 (break): angka yang sedang diuji sepanjang 1..3
  const n2 = step >= 9 ? 3 : step === 8 ? 2 : step === 7 ? 1 : 0;
  const breakT = step === 9 ? p(f, S[7], S[8]) : 1;
  const printed2UpTo = (v: number) => {
    const order: Record<number, number> = {1: S[6], 2: S[7]};
    return f > (order[v] ?? 999999);
  };
  const op = !round2On
    ? (n1 === 3 ? 'if number == 3: continue' : n1 > 0 ? `print(number) → ${n1}` : 'for number in range(1, 5):  # loop 1')
    : (n2 === 3 ? 'if number == 3: break' : n2 > 0 ? `print(number) → ${n2}` : 'for number in range(1, 5):  # loop 2');
  return (
    <Frame label="Lab kode · S15" title="continue melompat, break berhenti" embedded={embedded}>
      <OpChip w={1200}>{op}</OpChip>
      <div style={{position: 'absolute', left: 0, top: 90, width: 1920, textAlign: 'center', fontFamily: MONO, fontWeight: 800, fontSize: 28, color: C.navy, opacity: lineT}}>Loop 1 · continue</div>
      <div style={{position: 'absolute', left: 0, top: 130, width: 1920, height: 150, opacity: lineT}}>
        <div style={{position: 'absolute', left: 160, top: 70, width: 1600, height: 8, background: C.pale, borderRadius: 4}} />
        {[1, 2, 3, 4].map((v) => {
          const isSkip = v === 3;
          const x = bcX(v, 4);
          const col = isSkip && n1 >= 3 ? C.bad : printed1UpTo(v) ? C.ok : C.navy;
          return (
            <React.Fragment key={v}>
              <div style={{position: 'absolute', left: x - 7, top: 55, width: 14, height: 38, background: col, borderRadius: 3, opacity: n1 === v ? 1 : 0.85,
                transform: isSkip && n1 === 3 ? `translateY(${mix(skipT, 0, -50)}px) scale(${1 - skipT * 0.3})` : 'none'}} />
              <Tag x={x - 46} y={100} w={92} size={30} color={col} opacity={isSkip && n1 === 3 ? 1 - skipT : 1}>{v}</Tag>
            </React.Fragment>
          );
        })}
      </div>
      <div style={{position: 'absolute', left: 0, top: 290, width: 1920, display: 'flex', justifyContent: 'center', gap: 18, opacity: lineT}}>
        {[1, 2, 4].map((v) => (
          <div key={v} style={{width: 86, height: 86, borderRadius: 10, border: `3px solid ${printed1UpTo(v) ? C.ok : C.pale}`, background: printed1UpTo(v) ? C.okBg : '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 36, fontWeight: 800, color: printed1UpTo(v) ? C.ok : '#CBD5E3'}}>{printed1UpTo(v) ? v : ''}</div>
        ))}
      </div>
      <div style={{position: 'absolute', left: 0, top: 410, width: 1920, textAlign: 'center', fontFamily: MONO, fontWeight: 800, fontSize: 28, color: round2On ? C.navy : '#CBD5E3'}}>Loop 2 · break</div>
      <div style={{position: 'absolute', left: 0, top: 450, width: 1920, height: 150, opacity: round2On ? 1 : 0.28}}>
        <div style={{position: 'absolute', left: 160, top: 70, width: 1600, height: 8, background: C.pale, borderRadius: 4}} />
        {[1, 2, 3].map((v) => {
          const isBreak = v === 3;
          const x = bcX(v, 3);
          const col = isBreak && n2 >= 3 ? '#6B2B2B' : printed2UpTo(v) ? C.ok : C.navy;
          return (
            <React.Fragment key={v}>
              <div style={{position: 'absolute', left: x - 7, top: 55, width: 14, height: 38, background: col, borderRadius: 3, opacity: n2 === v ? 1 : 0.85,
                transform: isBreak && n2 === 3 ? `scale(${1 - breakT * 0.5})` : 'none'}} />
              <Tag x={x - 46} y={100} w={92} size={30} color={col} opacity={isBreak && n2 === 3 ? 1 - breakT * 0.6 : 1}>{v}</Tag>
            </React.Fragment>
          );
        })}
      </div>
      <div style={{position: 'absolute', left: 0, top: 610, width: 1920, display: 'flex', justifyContent: 'center', gap: 18, opacity: round2On ? 1 : 0}}>
        {[1, 2].map((v) => (
          <div key={v} style={{width: 86, height: 86, borderRadius: 10, border: `3px solid ${printed2UpTo(v) ? C.ok : C.pale}`, background: printed2UpTo(v) ? C.okBg : '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 36, fontWeight: 800, color: printed2UpTo(v) ? C.ok : '#CBD5E3'}}>{printed2UpTo(v) ? v : ''}</div>
        ))}
      </div>
      <div style={{position: 'absolute', left: 0, top: 735, width: 1920, textAlign: 'center', fontFamily: MONO, fontSize: 24, color: C.muted}}>Output: 1, 2, 4  ·  lalu  1, 2</div>
      <Caption t={1} y={840}>
        {step >= 9 ? 'break menghentikan SELURUH loop seketika — angka 3 TIDAK PERNAH dicetak di loop kedua, loop langsung selesai'
          : step === 8 ? 'Angka 2 dicetak normal pada loop kedua — belum menyentuh number == 3'
          : step === 7 ? 'Loop kedua dimulai lagi dari number = 1 (loop yang terpisah dari loop pertama)'
          : step === 6 ? 'Loop pertama selesai (output 1, 2, 4) — sekarang bandingkan dengan break'
          : step === 4 ? 'continue hanya melompati SISA iterasi angka ini (print tidak dijalankan), lalu loop LANJUT ke angka 4'
          : step >= 2 ? `Angka ${n1} tidak memicu continue, jadi print(number) berjalan normal`
          : 'Jangan tertukar: continue = lewati satu putaran ini saja; break = keluar dari loop sepenuhnya'}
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
  meta('threeControls', 'Tiga struktur kontrol', ThreeControls, TC_STEPS, ['sequence', 'seleksi', 'iterasi'], [1, 2, 3]),
  meta('ifElse', 'if/else bercabang', IfElse, IE_STEPS, ['score=75', 'kondisi True', 'print Pass', 'print Done', 'print Done'], [1, 2, 3, 3, 4, 5]),
  meta('ifElifElse', 'Tangga elif', IfElifElse, EL_STEPS, ['score=85', 'if False', 'elif True, berhenti', 'grade=B', 'print grade'], [1, 2, 2, 3, 4, 4, 4, 4, 4, 5]),
  meta('numberLine', 'Garis bilangan batas', NumberLineGrades, NL_STEPS, ['zona', 'ambang 70', 'ambang 75', 'ambang 80', 'ambang 90'], [1, 2, 3, 4, 5]),
  meta('inputDemo', 'Input pengguna', InputDemo, IN_STEPS, ['ketik name', 'name tersimpan', 'score terkonversi', 'bercabang & print'], [1, 2, 3, 4, 4, 4]),
  meta('forRange', 'for & range', ForRange, FR_STEPS, ['mulai', '1', '2', '3', '4', '5'], [1, 6]),
  meta('forListDict', 'for list of dict', ForListDict, SD_STEPS, ['list dibuka', 'cursor Andi', 'cursor Budi', 'cursor Citra'], [1, 1, 1, 1, 1, 2, 4]),
  meta('tallyTrace', 'Tally + tabel telusur', TallyTrace, TT_STEPS, ['setup', 'iterasi 1', 'iterasi 2', 'iterasi 3', 'cetak passed', 'cetak passed', 'cetak passed'], [1, 1, 2, 3, 5, 7]),
  meta('accumulate', 'Akumulasi + jaga kosong', Accumulate, AC_STEPS, ['setup', '+85', '+70', '+75', 'cek kosong', 'rata-rata'], [1, 1, 2, 4, 5, 6, 6, 6]),
  meta('whileBasic', 'while dasar', WhileBasic, WB_STEPS, ['attempt=1', 'attempt 1', 'attempt 2', 'attempt 3', 'attempt 4 False'], [1, 2, 3, 5]),
  meta('whileMenu', 'while loop menu', WhileMenu, WM_STEPS, ['mulai', 'ketik 1', 'Hello!', 'ketik 0, keluar', 'Goodbye'], [1, 1, 2, 2, 3, 3, 3, 5]),
  meta('breakContinue', 'break & continue', BreakContinue, BC_STEPS, ['mulai continue', '1', '2', 'skip 3', '4', 'mulai break', '1', '2', 'berhenti di 3'], [1, 3, 4, 5, 6, 8, 9, 9]),
];
