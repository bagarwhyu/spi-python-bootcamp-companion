// Delapan animasi materi Pertemuan 01. Semua 1920x1080, 30 fps.
// Setiap animasi punya daftar `steps` = frame akhir tiap langkah. Kelas memutar satu langkah per tekanan →.
// Gerak dipakai untuk menunjukkan alur/perpindahan yang sedang dijelaskan (panah menggambar diri, nilai jatuh, percikan saat sesuatu terjadi).
// Tanpa Math.random: setiap frame deterministik supaya render MP4 sama dengan yang tampil di kelas.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {AnimProps, Arrow, Box, Burst, C, Caption, Code, FONT, Frame, GLOW, Lock, MONO, OpChip, Screen, clamp01, lerpColor, mix, p, pBack, pIn, pLin, pOut} from './kit';

const pulse = (f: number, a: number, b: number) => Math.sin(Math.PI * pLin(f, a, b));

/* ---------------------------------------------------------------- 1. Dekomposisi */
const TASKS = ['Kumpulkan nama dan skor', 'Periksa skor valid (0–100)', 'Tentukan lulus atau ulang memakai 75', 'Tampilkan hasilnya'];
export const DEKOMP_STEPS = [28, 80, 128];
const DK_W = 300, DK_GAP = 70, DK_X0 = 120, DK_Y = 340, DK_H = 210;
const dkX = (i: number) => DK_X0 + i * (DK_W + DK_GAP);
export const Dekomposisi: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const up = p(f, 0, 26);
  const pw = mix(up, 640, 560), ph = mix(up, 180, 130);
  const px = 960 - pw / 2, py = mix(up, 300, 30);
  const doneX = dkX(3) + DK_W + DK_GAP;       // kotak "Selesai" di ujung pipeline
  const endT = pOut(f, 90, 104);
  const glow = f > 100 ? 0.55 + 0.45 * Math.sin((f - 100) * 0.32) : 0;
  return (
    <Frame label="Materi inti · S6" title="Dekomposisi: pecah masalahnya" embedded={embedded}>
      <Box x={px} y={py} w={pw} h={ph} tone="navy" style={{fontSize: mix(up, 64, 52), fontWeight: 800}} dataName="parent">Grade tracker</Box>
      {TASKS.map((_, i) => {
        const t = p(f, 32 + i * 10, 48 + i * 10);
        return <Arrow key={`fan${i}`} x1={960} y1={py + ph + 6} x2={dkX(i) + DK_W / 2} y2={DK_Y - 8} t={t} width={4} color="#7A8CA5" />;
      })}
      {/* panah pipeline antar-tugas: digambar setelah kotak tujuannya muncul */}
      {[0, 1, 2].map((i) => (
        <Arrow key={`pipe${i}`} x1={dkX(i) + DK_W + 6} y1={DK_Y + DK_H / 2} x2={dkX(i + 1) - 8} y2={DK_Y + DK_H / 2} t={p(f, 46 + i * 10, 62 + i * 10)} width={7} color={C.blue} />
      ))}
      <Arrow x1={dkX(3) + DK_W + 6} y1={DK_Y + DK_H / 2} x2={doneX - 8} y2={DK_Y + DK_H / 2} t={p(f, 84, 98)} width={7} color={C.blue} />
      {TASKS.map((txt, i) => {
        const t = p(f, 32 + i * 10, 48 + i * 10);
        const x = dkX(i), y = mix(t, DK_Y - 90, DK_Y);
        return (
          <Box key={i} x={x} y={y} w={DK_W} h={DK_H} tone="pale" dataName={`task-${i + 1}`} lit={t >= 1}
            style={{opacity: t, flexDirection: 'column', fontSize: 30, lineHeight: 1.25, padding: '0 16px'}}>
            <div style={{color: C.blue, fontSize: 44, fontWeight: 800, marginBottom: 6}}>{i + 1}</div>
            {txt}
          </Box>
        );
      })}
      <Box x={doneX} y={DK_Y + DK_H / 2 - 60} w={200} h={120} tone={endT > 0.5 ? 'ok' : 'pale'} dataName="done" lit={endT >= 1}
        style={{opacity: endT, borderRadius: 60, fontSize: 36, transform: `scale(${mix(endT, 0.8, 1) + glow * 0.06})`,
          boxShadow: glow > 0 ? GLOW(glow, '44,106,67') : 'none'}}>Selesai</Box>
      <Caption t={p(f, 106, 124)} y={650}>Setiap tugas bisa dikerjakan dan diuji sendiri, lalu disambung jadi satu alur. Tugas mana yang bisa diuji lebih dulu?</Caption>
    </Frame>
  );
};

/* ---------------------------------------------------------------- 2. Pengenalan pola */
const STUDENTS = [
  {name: 'Andi', score: 85},
  {name: 'Budi', score: 70},
  {name: 'Citra', score: 75},
];
export const POLA_STEPS = [40, 80, 120, 150];
const ZX = 1400, ZW = 440, LINE_Y = 350;
const SLOT_Y: Record<string, number> = {Andi: 92, Citra: 212, Budi: 396};
export const Pola: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  // Per siswa (jendela 40 frame, = satu langkah): masuk 0-12, PENGECEKAN 12-24 (warna + shake), pindah ke zona 22-32, percikan 30-39.
  // Semua animasi (termasuk percikan) selesai sebelum akhir langkah, jadi tidak ada partikel tersisa saat berhenti di batas langkah.
  let machineText = 'skor ≥ 75?';
  let flash = 0;
  let ruleRes = -1;
  STUDENTS.forEach((s, i) => {
    const b = i * 40;
    if (f >= b + 12 && f < b + 32) {
      machineText = `${s.score} ≥ 75? ${s.score >= 75 ? 'Ya' : 'Tidak'}`;
      flash = 1;
      ruleRes = s.score >= 75 ? 1 : 0;
    }
  });
  const lineT = pOut(f, 0, 20);               // garis batas 75 menyapu masuk
  const zoneT = pOut(f, 4, 22);
  return (
    <Frame label="Materi inti · S7" title="Pengenalan pola: temukan yang berulang" embedded={embedded}>
      <div style={{position: 'absolute', left: 80, top: 10, fontSize: 32, fontWeight: 800, color: C.blue, textTransform: 'uppercase'}}>Data siswa</div>
      <div style={{position: 'absolute', left: 760, top: 10, width: 400, textAlign: 'center', fontSize: 32, fontWeight: 800, color: C.blue, textTransform: 'uppercase'}}>Satu aturan</div>
      <div style={{position: 'absolute', left: ZX + 10, top: 10, fontSize: 32, fontWeight: 800, color: C.blue, textTransform: 'uppercase'}}>Hasil</div>
      {/* zona pass (hijau) dan retry (merah) dibagi garis batas 75 */}
      <div data-name="zone-pass" style={{position: 'absolute', left: ZX, top: 50, width: ZW, height: LINE_Y - 50, background: C.okBg, border: `2px solid ${C.ok}`, borderBottom: 'none', borderRadius: '6px 6px 0 0', opacity: zoneT * 0.9}}>
        <div style={{position: 'absolute', right: 16, top: 8, fontSize: 22, fontWeight: 800, color: C.ok, letterSpacing: '0.04em'}}>PASS · skor ≥ 75</div>
      </div>
      <div data-name="zone-retry" style={{position: 'absolute', left: ZX, top: LINE_Y, width: ZW, height: 210, background: C.badBg, border: `2px solid ${C.bad}`, borderTop: 'none', borderRadius: '0 0 6px 6px', opacity: zoneT * 0.9}}>
        <div style={{position: 'absolute', right: 16, top: 8, fontSize: 22, fontWeight: 800, color: C.bad, letterSpacing: '0.04em'}}>RETRY · skor &lt; 75</div>
      </div>
      <div data-name="threshold" style={{position: 'absolute', left: ZX - 20, top: LINE_Y - 3, width: (ZW + 40) * lineT, height: 6, background: C.navy, borderRadius: 3}} />
      <div style={{position: 'absolute', left: ZX - 20, top: LINE_Y - 24, width: 84, height: 48, marginLeft: -42, borderRadius: 24, background: C.navy, color: C.white, fontFamily: MONO, fontWeight: 800, fontSize: 30,
        display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: lineT, transform: `scale(${mix(lineT, 0.6, 1)})`}}>75</div>
      <Box x={760} y={210} w={400} h={220} tone={flash ? 'navy' : 'white'} dataName="rule"
        style={{fontSize: 52, fontWeight: 800, flexDirection: 'column', ...(ruleRes >= 0 ? {background: ruleRes ? C.ok : C.bad, borderColor: ruleRes ? C.ok : C.bad} : {})}}>
        <div style={{fontFamily: MONO}}>{machineText}</div>
      </Box>
      {STUDENTS.map((s, i) => {
        const b = i * 40;
        const tin = p(f, b, b + 12);
        const tout = p(f, b + 22, b + 32);
        const yRow = 90 + i * 170;
        const ySlot = SLOT_Y[s.name];
        // kartu berhenti tepat di atas kotak aturan agar hasil perbandingan tetap terbaca
        // momen keputusan: warna berubah (hijau/merah) + getar horizontal, untuk lolos maupun tidak
        const pass = s.score >= 75;
        const chk = pLin(f, b + 13, b + 17);
        const shk = f >= b + 14 && f < b + 25 ? Math.sin((f - b - 14) * 2.4) * 16 * (1 - (f - b - 14) / 11) : 0;
        const x = (tout > 0 ? mix(tout, 790, ZX + 30) : mix(tin, 80, 790)) + shk;
        const y = tout > 0 ? mix(tout, 70, ySlot) : mix(tin, yRow, 70);
        const done = tout >= 1;
        const fg = lerpColor(chk, C.navy, pass ? C.ok : C.bad);
        return (
          <React.Fragment key={s.name}>
            <Box x={x} y={y} w={mix(tout, 340, 380)} h={112} dataName={`out-${s.name}`} lit={done}
              tone={chk >= 1 ? (pass ? 'ok' : 'bad') : 'pale'}
              style={chk > 0 && chk < 1
                ? {fontSize: 40, justifyContent: 'space-between', background: lerpColor(chk, C.pale2, pass ? C.okBg : C.badBg), borderColor: fg, color: fg}
                : {fontSize: 40, justifyContent: 'space-between', opacity: tin > 0 && tin < 1 ? 0.92 : 1}}>
              <span>{s.name}</span>
              <span style={{fontFamily: MONO}}>{s.score}</span>
              {done && <span style={{fontSize: 34, fontWeight: 800}}>{pass ? 'Pass' : 'Retry'}</span>}
            </Box>
            <Burst cx={ZX + 14} cy={ySlot + 56} t={pLin(f, b + 30, b + 39)} n={8} dist={46} color={pass ? C.ok : C.bad} size={10} />
          </React.Fragment>
        );
      })}
      <Burst cx={960} cy={320} t={pLin(f, 122, 148)} n={16} dist={240} color={C.blue} size={16} />
      <Burst cx={ZX + ZW / 2} cy={LINE_Y} t={pLin(f, 124, 148)} n={12} dist={120} color={C.navy} size={12} />
      <Caption t={p(f, 124, 146)} y={640}>Satu aturan bersama berlaku untuk ketiga siswa. Nanti, sebuah loop mengulang aturan itu secara otomatis.</Caption>
    </Frame>
  );
};

/* ---------------------------------------------------------------- 3. Abstraksi */
const ATTRS = [
  {t: 'Nama siswa', keep: true},
  {t: 'Warna favorit', keep: false},
  {t: 'Skor', keep: true},
  {t: 'Ukuran sepatu', keep: false},
  {t: 'Aturan lulus/ulang (75)', keep: true},
  {t: 'Usia', keep: false},
  {t: 'Kehadiran', keep: false},
  {t: 'Alamat rumah', keep: false},
];
export const ABS_STEPS = [36, 76, 124, 166];
export const Abstraksi: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const goal = p(f, 126, 140);
  const modelT = pOut(f, 96, 110);
  const modelGlow = Math.max(pulse(f, 100, 126), pulse(f, 146, 166));
  const ignOpacity = 1 - pOut(f, 100, 110);
  const simpanOp = 1 - 0.75 * pOut(f, 104, 124);
  let k = 0, g = 0;
  const items = ATTRS.map((a) => {
    const slot = a.keep ? k++ : g++;
    return {...a, slot};
  });
  const hadir = items.find((a) => a.t === 'Kehadiran')!;
  return (
    <Frame label="Materi inti · S8" title="Abstraksi: simpan detail yang relevan" embedded={embedded}>
      <Box x={510} y={0} w={900} h={80} tone="pale" style={{fontSize: 32}} dataName="goal">
        <span style={{opacity: 1 - goal, position: 'absolute'}}>Tujuan: menentukan lulus atau ulang</span>
        <span style={{opacity: goal, position: 'absolute'}}>Tujuan baru: menghitung kehadiran</span>
      </Box>
      <div style={{position: 'absolute', left: 120, top: 400, width: 780, height: 360, background: C.pale2, border: `2px solid ${C.pale}`, borderRadius: 4, opacity: simpanOp}}>
        <div style={{padding: '14px 24px', fontSize: 32, fontWeight: 800, color: C.blue, textTransform: 'uppercase'}}>Simpan</div>
      </div>
      <div style={{position: 'absolute', left: 1020, top: 400, width: 780, height: 360, background: '#F6F7F9', border: `2px dashed #B8C3D2`, borderRadius: 4, opacity: ignOpacity}}>
        <div style={{padding: '14px 24px', fontSize: 32, fontWeight: 800, color: C.muted, textTransform: 'uppercase'}}>Abaikan untuk tugas ini</div>
      </div>
      {/* kotak "model": hasil abstraksi yang bersih */}
      <div data-name="model" data-lit={modelT >= 1 ? '1' : '0'} style={{position: 'absolute', left: 1020, top: 400, width: 780, height: 360, borderRadius: 6, overflow: 'hidden', background: C.white,
        border: `3px solid ${lerpColor(modelGlow, C.navy, '#3C7BD6')}`, opacity: modelT, transform: `scale(${mix(modelT, 0.94, 1)})`, boxShadow: modelGlow > 0.02 ? GLOW(modelGlow) : 'none'}}>
        <div style={{background: C.navy, color: C.white, padding: '10px 24px', fontSize: 28, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.02em'}}>Model siswa (sederhana)</div>
      </div>
      {items.map((a) => {
        const sx = 120 + (items.indexOf(a) % 4) * 430, sy = 120 + Math.floor(items.indexOf(a) / 4) * 110;
        if (a.keep) {
          const t = p(f, 2 + a.slot * 8, 20 + a.slot * 8);
          const mv = pOut(f, 100 + a.slot * 5, 118 + a.slot * 5);
          const tx = mix(mv, 150 + (a.slot % 2) * 370, 1200), ty = mix(mv, 480 + Math.floor(a.slot / 2) * 92, 470 + a.slot * 72);
          const x = mix(t, sx, tx), y = mix(t, sy, ty);
          return <Box key={a.t} x={x} y={y} w={mix(mv, 350, 420)} h={mix(mv, 76, 62)} tone="white" style={{fontSize: 28}} dataName={`attr-${a.t}`} lit={t >= 1}>{a.t}</Box>;
        }
        if (a.t === 'Kehadiran') return null;       // muncul lagi di langkah 4
        const t = p(f, 38 + a.slot * 5, 56 + a.slot * 5);
        const tx = 1050 + (a.slot % 2) * 370, ty = 480 + Math.floor(a.slot / 2) * 92;
        const d = pLin(f, 78 + a.slot * 3, 96 + a.slot * 3);        // larut jadi partikel
        if (d >= 1) return null;
        const cx = mix(t, sx, tx) + 175, cy = mix(t, sy, ty) + 38;
        return (
          <React.Fragment key={a.t}>
            <Box x={mix(t, sx, tx)} y={mix(t, sy, ty)} w={350} h={76} tone={t >= 1 ? 'muted' : 'pale'} style={{fontSize: 28, opacity: 1 - pIn(f, 78 + a.slot * 3, 96 + a.slot * 3),
              transform: `scale(${1 - d * 0.35})`, filter: `blur(${d * 3}px)`}} dataName={`attr-${a.t}`} lit={t >= 1}>{a.t}</Box>
            {d > 0 && <Burst cx={cx} cy={cy} t={d} n={9} dist={80} color="#8FA2BC" size={11} />}
          </React.Fragment>
        );
      })}
      {(() => {
        const a = pOut(f, 130, 144), mv = pOut(f, 146, 164);
        if (a <= 0) return null;
        const sx = 980, sy = 230;
        const x = mix(mv, sx, 1200), y = mix(mv, sy, 470 + 3 * 72);
        return (
          <>
            <Box x={x} y={y} w={mix(mv, 350, 420)} h={mix(mv, 76, 62)} tone="white" style={{fontSize: 28, opacity: a, transform: `scale(${mix(a, 0.8, 1)})`}} dataName="attr-Kehadiran" lit={mv >= 1}>{hadir.t}</Box>
            <Burst cx={1410} cy={470 + 3 * 72 + 31} t={pLin(f, 154, 162)} n={10} dist={80} color={C.blue} size={12} />
          </>
        );
      })()}
      <Caption t={p(f, 4, 14)} y={790}>
        {f > ABS_STEPS[2] ? 'Abstraksi bergantung pada tujuan: jika tujuannya menghitung kehadiran, kehadiran menjadi relevan.'
          : f > ABS_STEPS[1] ? 'Yang tidak relevan larut. Yang tersisa: model sederhana yang cukup untuk memutuskan lulus atau ulang.'
          : f > ABS_STEPS[0] ? 'Detail lain (warna, sepatu, usia, alamat) tidak membantu keputusan: diabaikan.'
          : 'Simpan hanya yang dibutuhkan tujuan: nama, skor, dan aturan 75.'}
      </Caption>
    </Frame>
  );
};

/* ---------------------------------------------------------------- 4. Flowchart */
type Pt = [number, number];
const along = (pts: Pt[], t: number): Pt => {
  const segs = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  const total = segs.reduce((a, b) => a + b, 0);
  let d = t * total;
  for (let i = 0; i < segs.length; i++) {
    if (d <= segs[i] || i === segs.length - 1) {
      const r = segs[i] ? Math.min(1, d / segs[i]) : 1;
      return [mix(r, pts[i][0], pts[i + 1][0]), mix(r, pts[i][1], pts[i + 1][1])];
    }
    d -= segs[i];
  }
  return pts[pts.length - 1];
};
export const FLOW_STEPS = [30, 62, 100, 130];
export const Flowchart: React.FC<AnimProps> = ({embedded, score = 74}) => {
  const f = useCurrentFrame();
  const yes = score >= 75;
  const t1 = p(f, 2, 28), t2 = p(f, 32, 50), t3 = p(f, 66, 94), t4 = p(f, 104, 126);
  // titik diam di tepi node (bukan di atas teksnya); hanya melintas node saat bergerak
  const branch: Pt[] = yes ? [[320, 208], [210, 270], [150, 270], [150, 370]] : [[320, 208], [430, 270], [490, 270], [490, 370]];
  const tail: Pt[] = yes ? [[150, 428], [150, 508], [243, 508]] : [[490, 428], [490, 508], [397, 508]];
  const dotAt = (ff: number): Pt => {
    const a1 = p(ff, 2, 28), a2 = p(ff, 32, 50), a3 = p(ff, 66, 94), a4 = p(ff, 104, 126);
    if (a4 > 0) return along(tail, a4);
    if (a3 > 0) return along(branch, a3);
    if (a2 > 0) return along([[320, 176], [320, 208]], a2);
    return along([[320, 76], [320, 120]], a1);
  };
  const dot = dotAt(f);
  // ekor komet tipis: posisi titik beberapa frame lalu, mengecil dan memudar
  const trail = [1, 2, 3, 4, 5, 6, 7, 8].map((j) => ({q: dotAt(Math.max(0, f - j * 2)), j})).filter(({q}) => Math.hypot(q[0] - dot[0], q[1] - dot[1]) > 1.5);
  // percikan di diamond tepat saat cabang dipilih
  const spark = pLin(f, 64, 88);
  const lit = {
    'n-start': true,
    'n-input': t1 >= 1,
    'n-dec': t2 >= 1,
    'n-pass': yes && t3 >= 1,
    'n-retry': !yes && t3 >= 1,
    'n-end': t4 >= 1,
  } as Record<string, boolean>;
  const edgeLit = {
    'e-start': t1 > 0, 'e-input': t2 > 0, 'e-yes': yes && t3 > 0, 'e-no': !yes && t3 > 0,
    'e-pass': yes && t4 > 0, 'e-retry': !yes && t4 > 0,
  } as Record<string, boolean>;
  const decided = p(f, 50, 60);
  const shown = p(f, 92, 100);
  const node = (id: string) => ({
    'data-name': id, 'data-lit': lit[id] ? '1' : '0',
    fill: lit[id] ? C.pale : C.white, stroke: lit[id] ? C.blue : C.navy, strokeWidth: lit[id] ? 4 : 2.5,
  });
  const edge = (id: string) => ({
    'data-name': id, 'data-lit': edgeLit[id] ? '1' : '0',
    fill: 'none', stroke: edgeLit[id] ? C.blue : '#7A8CA5', strokeWidth: edgeLit[id] ? 5 : 2.5,
    markerEnd: `url(#${edgeLit[id] ? 'arl' : 'ar'})`,
  });
  const txt = {fontFamily: 'Inter, system-ui, sans-serif', fontSize: 20, fontWeight: 700, fill: C.navy, textAnchor: 'middle', dominantBaseline: 'middle'} as const;
  return (
    <Frame label="Materi inti · S11" title="Flowchart: lulus atau ulang" embedded={embedded}>
      <svg viewBox="0 0 640 560" width={1029} height={900} style={{position: 'absolute', left: 120, top: 0}} data-score={score}>
        <defs>
          <marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#7A8CA5" /></marker>
          <marker id="arl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill={C.blue} /></marker>
        </defs>
        <path d="M320 76 V118" {...edge('e-start')} />
        <path d="M320 176 V206" {...edge('e-input')} />
        <path d="M210 270 H150 V370" {...edge('e-yes')} />
        <path d="M430 270 H490 V370" {...edge('e-no')} />
        <path d="M150 428 V508 H243" {...edge('e-pass')} />
        <path d="M490 428 V508 H397" {...edge('e-retry')} />
        <rect x="245" y="20" width="150" height="56" rx="28" {...node('n-start')} /><text x="320" y="48" {...txt}>Mulai</text>
        <polygon points="222,120 438,120 418,176 202,176" {...node('n-input')} /><text x="320" y="148" {...txt}>Input skor valid</text>
        <polygon points="320,208 430,270 320,332 210,270" {...node('n-dec')} /><text x="320" y="270" {...txt}>Skor ≥ 75?</text>
        <polygon points="62,372 258,372 238,428 42,428" {...node('n-pass')} /><text x="150" y="400" {...txt}>Tampilkan Pass</text>
        <polygon points="402,372 598,372 578,428 382,428" {...node('n-retry')} /><text x="490" y="400" {...txt}>Tampilkan Retry</text>
        <rect x="245" y="480" width="150" height="56" rx="28" {...node('n-end')} /><text x="320" y="508" {...txt}>Selesai</text>
        <text x="178" y="252" {...txt} fill={yes && t3 > 0 ? C.blue : C.muted}>Ya</text>
        <text x="462" y="252" {...txt} fill={!yes && t3 > 0 ? C.blue : C.muted}>Tidak</text>
        {trail.map(({q, j}) => <circle key={j} cx={q[0]} cy={q[1]} r={11 - j * 1.1} fill={C.blue} opacity={0.6 - j * 0.07} data-name="trail" />)}
        {spark > 0 && spark < 1 && (
          <g data-name="spark">
            {Array.from({length: 12}).map((_, i) => {
              const ang = (i / 12) * Math.PI * 2 + 0.2, d = 12 + 52 * (1 - (1 - spark) * (1 - spark)) * (0.7 + ((i * 5) % 4) * 0.1);
              return <circle key={i} cx={320 + Math.cos(ang) * (d + 26)} cy={270 + Math.sin(ang) * (d + 26)} r={5.5 * (1 - spark)} fill={i % 2 ? (yes ? C.ok : C.bad) : C.blue} opacity={1 - spark} />;
            })}
            <circle cx={320} cy={270} r={30 + spark * 56} fill="none" stroke={yes ? C.ok : C.bad} strokeWidth={3 * (1 - spark)} opacity={0.8 * (1 - spark)} />
          </g>
        )}
        <circle cx={dot[0]} cy={dot[1]} r={11} fill={C.blue} stroke={C.white} strokeWidth={3} data-name="dot" />
      </svg>
      <div style={{position: 'absolute', left: 1240, top: 40, width: 580}}>
        <div style={{fontSize: 28, fontWeight: 800, color: C.blue, textTransform: 'uppercase'}}>Skor</div>
        <div style={{fontSize: 120, fontWeight: 800, color: C.navy, lineHeight: 1.1}} data-name="score">{score}</div>
        <div style={{marginTop: 40, fontSize: 28, fontWeight: 800, color: C.blue, textTransform: 'uppercase', opacity: decided}}>Keputusan</div>
        <div style={{fontSize: 48, fontWeight: 700, color: C.navy, fontFamily: MONO, opacity: decided}} data-name="decision">
          {score} ≥ 75? {yes ? 'Ya' : 'Tidak'}
        </div>
        <div style={{marginTop: 40, border: `2px solid ${C.navy}`, borderRadius: 4, opacity: shown}}>
          <div style={{background: C.navy, color: C.white, fontSize: 24, fontWeight: 700, padding: '8px 20px'}}>Layar (output)</div>
          <div style={{fontFamily: MONO, fontSize: 56, padding: '16px 24px', color: yes ? C.ok : C.bad, fontWeight: 700}} data-name="output">{yes ? 'Pass' : 'Retry'}</div>
        </div>
      </div>
    </Frame>
  );
};


/* ---------------------------------------------------------------- 5. Variabel
   Disinkronkan 1:1 dengan InterpreterReader (S14): tiap tekanan → memajukan SATU baris kode dan SATU langkah animasi.
   Kode Python tidak digambar lagi di sini (sudah ada di panel kiri); OpChip hanya menunjukkan baris yang sedang dijalankan. */
/** Indeks langkah yang sedang berjalan: jumlah batas langkah yang sudah dilewati (f > batas, bukan >=, agar frame akhir langkah k menampilkan langkah k). */
const stepIdx = (f: number, steps: number[]) => steps.filter((s) => f > s).length;
const VarBox: React.FC<{x: number; y: number; name: string; t: number; glow?: number; children: React.ReactNode}> = ({x, y, name, t, glow = 0, children}) => (
  <div data-name={`var-${name}`} data-glow={glow > 0.05 ? '1' : '0'} style={{position: 'absolute', left: x, top: y, width: 360, opacity: t, transform: `scale(${mix(t, 0.9, 1)})`}}>
    <div style={{display: 'inline-block', background: lerpColor(glow, C.navy, '#3C7BD6'), color: C.white, fontFamily: MONO, fontSize: 32, fontWeight: 700, padding: '6px 20px', borderRadius: '4px 4px 0 0'}}>{name}</div>
    <div style={{height: 150, border: `3px solid ${lerpColor(glow, C.navy, '#3C7BD6')}`, background: lerpColor(glow * 0.6, C.pale2, '#FFFFFF'), borderRadius: '0 4px 4px 4px', position: 'relative', overflow: 'hidden', fontFamily: MONO, fontSize: 56, fontWeight: 700, color: C.navy,
      boxShadow: glow > 0.02 ? GLOW(glow) : 'none'}}>
      {children}
    </div>
  </div>
);
const VAR_LINES = ['name = "Andi"', 'score = 85', 'print("Score:", score)', 'score = 75', 'print("Score:", score)'];
export const VAR_STEPS = [30, 60, 95, 135, 170];
export const Variabel: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const old = p(f, 100, 116), neu = p(f, 112, 130);
  const g1 = p(f, 64, 84), g2 = p(f, 140, 160);
  const a1 = pOut(f, 62, 80) * (1 - pOut(f, 96, 106));
  const a2 = pOut(f, 138, 154);
  // kotak memori di kiri, layar di kanan; nilai terbang dari kotak score ke layar saat print membacanya
  const ghost = (t: number, v: string, y2: number) =>
    t > 0 && t < 1 ? (
      <div style={{position: 'absolute', left: mix(t, 790, 1210), top: mix(t, 130, y2), fontFamily: MONO, fontSize: 48, fontWeight: 800, color: C.blue}}>{v}</div>
    ) : null;
  return (
    <Frame label="Latihan · S14" title="Variabel dan assignment" embedded={embedded}>
      <div style={{opacity: p(f, 0, 6)}}><OpChip w={900}>{VAR_LINES[stepIdx(f, VAR_STEPS)]}</OpChip></div>
      <div style={{position: 'absolute', left: 150, top: 120, fontSize: 28, fontWeight: 800, color: C.blue, textTransform: 'uppercase'}}>Memori</div>
      <VarBox x={150} y={170} name="name" t={p(f, 4, 24)} glow={pulse(f, 14, 34)}><div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>"Andi"</div></VarBox>
      <VarBox x={610} y={170} name="score" t={p(f, 34, 54)} glow={Math.max(pulse(f, 44, 64), pulse(f, 108, 140))}>
        <div data-val="85" style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 1 - old, transform: `translateY(${-old * 60}px)`}}>85</div>
        <div data-val="75" style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: neu, transform: `translateY(${(1 - neu) * 60}px)`}}>75</div>
      </VarBox>
      {/* print(...) memanggil: panah menggambar diri dari kotak score ke layar */}
      <Arrow x1={980} y1={290} x2={1190} y2={300} t={a1} bend={-30} width={6} />
      <Arrow x1={980} y1={290} x2={1190} y2={360} t={a2} bend={-30} width={6} />
      {ghost(g1, '85', 230)}
      {ghost(g2, '75', 300)}
      <Screen x={1200} y={170} w={600} h={300} lines={[{text: 'Score: 85', t: p(f, 84, 94)}, {text: 'Score: 75', t: p(f, 160, 168)}]} />
      <Caption t={p(f, 150, 168)} y={560}>print membaca isi kotak saat baris itu dijalankan. Kotak score sekarang berisi 75.</Caption>
    </Frame>
  );
};

/* ---------------------------------------------------------------- 6. Tipe data
   8 langkah = 8 baris kode (S15): 4 baris pertama membuat nilai (jatuh ke bin tipenya), 4 baris print(type(...)) menulis hasil ke layar. */
const VALUES = [{v: '17', bin: 1}, {v: '158.5', bin: 3}, {v: '"Andi"', bin: 0}, {v: 'True', bin: 2}];
const TIPE_LINES = ['age = 17', 'height = 158.5', 'name = "Andi"', 'is_active = True', 'print(type(age))', 'print(type(height))', 'print(type(name))', 'print(type(is_active))'];
const BINS = [
  {t: 'str', d: 'teks'},
  {t: 'int', d: 'bilangan bulat'},
  {t: 'bool', d: 'True / False'},
  {t: 'float', d: 'bisa punya pecahan'},
];
export const TIPE_STEPS = [30, 60, 90, 120, 146, 172, 198, 224];
const tipePrint = (j: number) => 120 + j * 26;   // frame awal langkah print ke-j
export const Tipe: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const desc = p(f, 200, 222);
  return (
    <Frame label="Lab kode · S15" title="Tipe dasar" embedded={embedded}>
      <div style={{opacity: p(f, 0, 6)}}><OpChip w={900}>{TIPE_LINES[stepIdx(f, TIPE_STEPS)]}</OpChip></div>
      {BINS.map((b, i) => {
        const filled = VALUES.some((v, k) => v.bin === i && f >= k * 30 + 26);
        const hitDrop = Math.max(0, ...VALUES.map((v, k) => (v.bin === i ? pulse(f, k * 30 + 20, k * 30 + 30) : 0)));   // bin menyala saat menerima nilai
        const hitType = Math.max(0, ...VALUES.map((v, k) => (v.bin === i ? pulse(f, tipePrint(k) + 2, tipePrint(k) + 20) : 0)));   // dan saat type() menyebut tipenya
        const hit = Math.max(hitDrop, hitType);
        return (
          <div key={b.t} data-name={`bin-${b.t}`} data-lit={filled ? '1' : '0'}
            style={{position: 'absolute', left: 120 + i * 430, top: 270, width: 390, height: 250, border: `3px solid ${lerpColor(hit, filled ? C.blue : C.navy, '#3C7BD6')}`, borderTop: 'none', background: filled ? C.pale2 : C.white, borderRadius: '0 0 4px 4px',
              boxShadow: hit > 0.02 ? GLOW(hit) : 'none'}}>
            <div style={{position: 'absolute', bottom: 16, left: 0, right: 0, textAlign: 'center'}}>
              <div style={{fontFamily: MONO, fontSize: 48, fontWeight: 800, color: lerpColor(hit, C.navy, '#3C7BD6'), transform: `scale(${1 + hit * 0.18})`, textShadow: hit > 0.05 ? `0 0 ${Math.round(18 * hit)}px rgba(60,123,214,${0.6 * hit})` : 'none'}}>{b.t}</div>
              <div style={{fontSize: 28, color: C.muted, opacity: desc}}>{b.d}</div>
            </div>
          </div>
        );
      })}
      {VALUES.map((v, k) => {
        const s = k * 30;
        const glide = pOut(f, s + 2, s + 10);            // geser ke atas bin tujuan
        const fall = pIn(f, s + 10, s + 20);             // jatuh makin cepat
        const hop = Math.sin(Math.PI * pLin(f, s + 20, s + 29)) * 42;   // pantulan kecil lalu settle
        const sx = 210 + k * 430, tx = 120 + v.bin * 430 + 45;
        const landed = f >= s + 20;
        const squash = landed ? 1 + Math.sin(Math.PI * pLin(f, s + 20, s + 25)) * 0.08 : 1;
        return (
          <Box key={v.v} x={mix(glide, sx, tx)} y={mix(fall, 100, 290) - hop} w={300} h={100} tone={f >= s + 24 ? 'white' : 'pale'} dataName={`val-${v.v}`} lit={f >= s + 24}
            style={{fontFamily: MONO, fontSize: 50, opacity: pOut(f, s + 2, s + 8), transform: `scaleY(${squash})`}}>{v.v}</Box>
        );
      })}
      <Screen x={120} y={560} w={1680} h={310} title="Output print(type(...))"
        lines={VALUES.map((v, k) => ({text: `type(${v.v}) → <class '${BINS[v.bin].t}'>`, t: p(f, tipePrint(k) + 6, tipePrint(k) + 18)}))} />
    </Frame>
  );
};

/* ---------------------------------------------------------------- 7. print("85") vs print(85)
   6 langkah = 6 baris kode (S19): print("85"), print(85), type("85"), type(85), 85 + 15, "85" + 15. */
const QuoteIcon: React.FC<{size?: number; color?: string}> = ({size = 64, color = C.blue}) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="29" fill={color} />
    <text x="32" y="50" textAnchor="middle" fontFamily={FONT} fontSize="60" fontWeight="800" fill="#fff">“”</text>
  </svg>
);
const NumIcon: React.FC<{size?: number; color?: string}> = ({size = 64, color = C.ok}) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <rect x="3" y="3" width="58" height="58" rx="12" fill={color} />
    <text x="32" y="42" textAnchor="middle" fontFamily={MONO} fontSize="28" fontWeight="800" fill="#fff">123</text>
  </svg>
);
export const P85_STEPS = [30, 60, 95, 130, 165, 215];
export const Print85: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const outL = p(f, 4, 22), outR = p(f, 34, 52);                       // langkah 1, 2: print menampilkan 85
  const same = p(f, 50, 60) * (1 - p(f, 64, 72));                      // keterangan "tampilan sama" (langkah 2)
  const lensLt = p(f, 62, 86), lensLin = p(f, 62, 68), tlineL = p(f, 84, 94);       // langkah 3: type("85")
  const lensRt = p(f, 97, 121), lensRin = p(f, 97, 103), tlineR = p(f, 119, 129);   // langkah 4: type(85)
  const exprR = pOut(f, 132, 146), okT = pOut(f, 146, 160);            // langkah 5: 85 + 15 = 100
  const exprL = pOut(f, 167, 180);                                     // langkah 6: "85" + 15
  const tryT = pLin(f, 180, 205);
  const shake = tryT > 0 && tryT < 1 ? Math.sin(f * 1.8) * 16 * (1 - tryT * 0.4) : 0;
  const bad = tryT > 0 ? clamp01(tryT * 3) : 0;
  const toastT = pOut(f, 190, 202);
  const col = (x: number, code: string, shown: string, tname: string, lensText: string, tint: string, tintBg: string, icon: React.ReactNode, kind: string, out: number, lens: number, lensIn: number, tline: number, typeArg: string, activeCode: boolean) => (
    <>
      <Code x={x} y={10} w={760} lines={[code]} active={activeCode ? 0 : -1} fontSize={46} />
      <div style={{position: 'absolute', left: x, top: 160, width: 760, height: 230, border: `2px solid ${lerpColor(lensIn, C.navy, tint)}`, borderRadius: 4, background: C.white}}>
        <div style={{background: lerpColor(lensIn, C.navy, tint), color: C.white, fontSize: 24, fontWeight: 700, padding: '8px 20px'}}>Layar (output)</div>
        <div style={{fontFamily: MONO, fontSize: 96, fontWeight: 700, color: C.ink, textAlign: 'center', marginTop: 20, opacity: out * (1 - lensIn)}} data-out={shown}>{shown}</div>
      </div>
      <div data-name={`lens-${tname}`} data-lit={lens >= 1 ? '1' : '0'}
        style={{position: 'absolute', left: x + 60, top: 200, width: 640, height: 170, border: `5px solid ${tint}`, borderRadius: 85, background: tintBg,
          opacity: lensIn, transform: `translateY(${mix(lens, 40, 0)}px)`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 28}}>
        {icon}
        <span style={{fontFamily: MONO, fontSize: 72, fontWeight: 800, color: C.navy}}>{lensText}</span>
        <span style={{fontSize: 40, fontWeight: 800, color: C.white, background: tint, padding: '4px 22px', borderRadius: 4}}>{tname} · {kind}</span>
      </div>
      <div style={{position: 'absolute', left: x, top: 420, width: 760, fontFamily: MONO, fontSize: 40, color: C.navy, opacity: tline}}>
        type({typeArg}) → &lt;class '{tname}'&gt;
      </div>
    </>
  );
  const exprBox = (x: number, line: string) => <Code x={x} y={500} w={760} lines={[line]} fontSize={40} />;
  const stp = stepIdx(f, P85_STEPS);
  return (
    <Frame label="Latihan · S19" title='print("85") versus print(85)' embedded={embedded}>
      {col(160, 'print("85")', '85', 'str', '"85"', C.blue, 'rgba(214,224,236,0.96)', <QuoteIcon />, 'teks', outL, lensLt, lensLin, tlineL, '"85"', stp === 0)}
      {col(1000, 'print(85)', '85', 'int', '85', C.ok, 'rgba(230,242,234,0.97)', <NumIcon />, 'angka', outR, lensRt, lensRin, tlineR, '85', stp === 1)}
      <Caption t={same} y={540}>Tampilan di layar sama, tetapi nilainya bertipe berbeda: teks (str) dan bilangan bulat (int).</Caption>
      {exprR > 0 && (
        <>
          <div style={{opacity: exprR, transform: `translateY(${(1 - exprR) * 20}px)`}}>{exprBox(1000, '85 + 15')}</div>
          <div style={{position: 'absolute', left: 1000, top: 640, width: 760, textAlign: 'center', opacity: okT, transform: `translateY(${(1 - okT) * 20}px)`, fontFamily: MONO, fontSize: 64, fontWeight: 800,
            color: C.ok, background: C.okBg, border: `2px solid ${C.ok}`, borderRadius: 6, padding: '10px 0'}} data-name="sum-ok">100</div>
        </>
      )}
      {exprL > 0 && (
        <>
          <div style={{opacity: exprL, transform: `translateY(${(1 - exprL) * 20}px)`}}>{exprBox(160, '"85" + 15')}</div>
          <Lock x={540 + shake * 0.5} y={630} size={0.8} color={lerpColor(bad, C.blue, C.bad)} rot={shake * 0.8} dx={0} />
          {toastT > 0.01 && (
            <div data-name="toast" style={{position: 'absolute', left: 160, top: 722, width: 760, textAlign: 'center', opacity: toastT, transform: `translateY(${(1 - toastT) * 20}px)`, fontFamily: MONO, fontSize: 34, fontWeight: 800,
              color: C.white, background: C.bad, borderRadius: 10, padding: '12px 0', boxShadow: '0 12px 30px rgba(162,56,56,.35)'}}>TypeError: str tidak bisa + int</div>
          )}
        </>
      )}
      <Caption t={pOut(f, 204, 214)} y={812}>Teks "85" dan angka 15 tidak otomatis nyambung: Python menolak, sedangkan 85 + 15 menghasilkan 100.</Caption>
    </Frame>
  );
};

/* ---------------------------------------------------------------- 8. Komentar vs string
   7 langkah = 7 baris kode (S17): komentar (dilewati) berselang-seling dengan kode yang benar-benar dijalankan. */
const KS_LINES = ["# Store the student's score.", 'score = 85', '# Display the score.', 'print(score)', 'message = """Welcome to Python.', 'Let us learn together."""', 'print(message)'];
export const KOM_STEPS = [26, 52, 78, 112, 146, 184, 226];
export const Komentar: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const idx = stepIdx(f, KOM_STEPS);
  const skipLine = idx === 0 || idx === 2;
  // komentar: kartu ghost putus-putus, dilewati (memori tidak berubah)
  const ghost = (a: number, b: number, c: number, d: number, text: string) => {
    const t = p(f, a, b), out = p(f, c, d);
    if (t <= 0 || out >= 1) return null;
    return (
      <div data-name="ghost" style={{position: 'absolute', left: 150, top: 410, width: 1020, height: 90, opacity: t * (1 - out), transform: `translateX(${mix(out, 0, 160)}px)`, border: '3px dashed #A9B6C8', borderRadius: 8, background: '#F3F5F8',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px', boxSizing: 'border-box', fontFamily: MONO, fontSize: 32, color: '#56617A', fontStyle: 'italic'}}>
        <span>{text}</span>
        <span style={{fontFamily: FONT, fontStyle: 'normal', fontSize: 22, fontWeight: 800, textTransform: 'uppercase', color: C.bad, opacity: p(f, a + 8, a + 16)}}>dilewati Python</span>
      </div>
    );
  };
  const scoreT = p(f, 30, 46);
  const msgT = p(f, 114, 126);
  const closed = f > KOM_STEPS[4];
  const closeP = pulse(f, 156, 180);
  const a1 = pOut(f, 82, 98) * (1 - pOut(f, 114, 124));
  const a2 = pOut(f, 186, 202);
  const ghostVal = (t: number, v: string, x1: number, x2: number, y2: number) =>
    t > 0 && t < 1 ? <div style={{position: 'absolute', left: mix(t, x1, x2), top: mix(t, 330, y2), fontFamily: MONO, fontSize: 40, fontWeight: 800, color: C.blue}}>{v}</div> : null;
  const skipped = (f >= 14 ? 1 : 0) + (f >= 62 ? 1 : 0);
  const executed = (f >= 40 ? 1 : 0) + (f >= 96 ? 1 : 0) + (f >= 166 ? 1 : 0) + (f >= 204 ? 1 : 0);
  return (
    <Frame label="Lab kode · S17" title="Komentar dan teks multi-baris" embedded={embedded}>
      <div style={{opacity: p(f, 0, 6)}} data-skip={skipLine ? '1' : '0'}>
        {skipLine
          ? <div data-name="opchip" style={{position: 'absolute', left: (1920 - 1000) / 2, top: 10, width: 1000, background: '#F3F5F8', border: '2px dashed #A9B6C8', borderRadius: 999, padding: '12px 28px', boxSizing: 'border-box', fontFamily: MONO, fontSize: 32, color: '#56617A', textAlign: 'center', fontStyle: 'italic', whiteSpace: 'nowrap'}}>{KS_LINES[idx]}</div>
          : <OpChip w={1000}>{KS_LINES[idx]}</OpChip>}
      </div>
      <div style={{position: 'absolute', left: 150, top: 110, fontSize: 28, fontWeight: 800, color: C.blue, textTransform: 'uppercase'}}>Memori</div>
      <VarBox x={150} y={150} name="score" t={scoreT} glow={pulse(f, 38, 60)}>
        <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>85</div>
      </VarBox>
      {msgT > 0 && (
        <div data-name="var-message" data-closed={closed ? '1' : '0'} style={{position: 'absolute', left: 610, top: 150, width: 560, opacity: msgT, transform: `scale(${mix(msgT, 0.9, 1)})`}}>
          <div style={{display: 'inline-block', background: C.navy, color: C.white, fontFamily: MONO, fontSize: 32, fontWeight: 700, padding: '6px 20px', borderRadius: '4px 4px 0 0'}}>message</div>
          <div style={{height: 150, border: `3px ${closed ? 'solid' : 'dashed'} ${lerpColor(closeP, C.navy, '#3C7BD6')}`, background: C.pale2, borderRadius: '0 4px 4px 4px', boxSizing: 'border-box', padding: '14px 24px', fontFamily: MONO, fontSize: 34, fontWeight: 700, color: C.navy, lineHeight: 1.45,
            boxShadow: closeP > 0.02 ? GLOW(closeP) : 'none'}}>
            <div style={{opacity: p(f, 120, 134)}}>Welcome to Python.</div>
            <div style={{opacity: closed ? p(f, 150, 166) : 0}}>Let us learn together.</div>
          </div>
          <div style={{position: 'absolute', left: 0, top: 218, width: 560, fontFamily: FONT, fontSize: 22, lineHeight: 1.25, fontWeight: 800, textTransform: 'uppercase', color: closed ? C.ok : C.blue, opacity: closed ? p(f, 166, 178) : p(f, 128, 140)}}>
            {closed ? 'string selesai: tetap dijalankan, bukan komentar' : '""" membuka string, baris berikutnya masih bagiannya'}
          </div>
        </div>
      )}
      <Burst cx={890} cy={225} t={pLin(f, 160, 176)} n={10} dist={90} color={C.ok} size={12} />
      {ghost(4, 16, 28, 38, KS_LINES[0])}
      {ghost(56, 68, 80, 90, KS_LINES[2])}
      {/* counter: komentar dilewati, kode dijalankan */}
      <Box x={1260} y={150} w={540} h={96} tone="muted" dataName="count-skipped" style={{fontSize: 30, justifyContent: 'space-between'}}><span>Baris # dilewati</span><span style={{fontFamily: MONO, fontSize: 44}}>{skipped}</span></Box>
      <Box x={1260} y={270} w={540} h={96} tone="ok" dataName="count-run" style={{fontSize: 30, justifyContent: 'space-between'}}><span>Perintah dijalankan</span><span style={{fontFamily: MONO, fontSize: 44}}>{executed}</span></Box>
      <Arrow x1={330} y1={375} x2={330} y2={540} t={a1} bend={-20} width={6} />
      <Arrow x1={890} y1={375} x2={890} y2={540} t={a2} bend={-20} width={6} />
      {ghostVal(p(f, 84, 100), '85', 300, 290, 560)}
      <Screen x={150} y={520} w={1020} h={260} lines={[
        {text: '85', t: p(f, 96, 106)},
        {text: 'Welcome to Python.', t: p(f, 202, 212)},
        {text: 'Let us learn together.', t: p(f, 208, 218)},
      ]} />
      <Caption t={p(f, 206, 222)} y={800}>Baris # tidak dijalankan. Tanda kutip tiga membuat string, dan tanda kutipnya tidak ikut tampil.</Caption>
    </Frame>
  );
};

/* ---------------------------------------------------------------- registry */
/** `lineMap[i]` = jumlah langkah animasi yang SUDAH selesai begitu baris kode ke-(i+1) dibaca (kumulatif, naik terus).
 *  Satu tekanan → = satu baris dibaca + animasi maju ke lineMap[i] (bisa melompati beberapa langkah, bisa tetap di tempat). */
export type AnimMeta = {id: string; title: string; component: React.FC<AnimProps>; durationInFrames: number; steps: number[]; stepNames: string[]; lineMap: number[]};
const meta = (id: string, title: string, component: React.FC<AnimProps>, steps: number[], stepNames: string[], lineMap: number[] = steps.map((_, i) => i + 1)): AnimMeta => {
  // tanpa lineMap (animasi konsep tanpa kode Python): satu tekanan = satu langkah animasi
  if ((lineMap.some((v, i) => v > steps.length || (i > 0 && v < lineMap[i - 1])) || lineMap[lineMap.length - 1] !== steps.length)) throw new Error(`lineMap ${id} tidak valid`);
  return {id, title, component, steps, stepNames, lineMap, durationInFrames: steps[steps.length - 1] + 1};
};
export const ANIMS: AnimMeta[] = [
  meta('dekomposisi', 'Dekomposisi', Dekomposisi, DEKOMP_STEPS, ['Masalah besar', 'Pipeline 4 tugas', 'Selesai']),
  meta('pola', 'Pengenalan pola', Pola, POLA_STEPS, ['Andi', 'Budi', 'Citra', 'Kesimpulan']),
  meta('abstraksi', 'Abstraksi', Abstraksi, ABS_STEPS, ['Simpan', 'Abaikan', 'Model bersih', 'Tujuan berubah']),
  meta('flowchart', 'Flowchart', Flowchart, FLOW_STEPS, ['Input', 'Keputusan', 'Output', 'Selesai']),
  meta('variabel', 'Variabel', Variabel, VAR_STEPS, ['name = "Andi"', 'score = 85', 'print', 'score = 75', 'print lagi'], [1, 2, 3, 4, 5]),
  meta('tipe', 'Tipe data', Tipe, TIPE_STEPS, ['age', 'height', 'name', 'is_active', 'type(age)', 'type(height)', 'type(name)', 'type(is_active)'], [1, 2, 3, 4, 5, 6, 7, 8]),
  meta('print85', 'print("85") vs print(85)', Print85, P85_STEPS, ['print("85")', 'print(85)', 'type("85")', 'type(85)', '85 + 15', '"85" + 15'], [1, 2, 3, 4, 5, 6]),
  meta('komentar', 'Komentar vs string', Komentar, KOM_STEPS, ['Komentar 1', 'score = 85', 'Komentar 2', 'print(score)', 'Buka tiga kutip', 'Tutup tiga kutip', 'print(message)'], [1, 2, 3, 4, 5, 6, 7]),
];
