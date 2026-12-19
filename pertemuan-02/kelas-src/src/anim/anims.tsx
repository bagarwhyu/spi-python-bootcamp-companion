// Tujuh animasi materi Pertemuan 02 (tipe data & struktur data), dibangun ulang sebagai CERITA bergerak.
// Semua 1920x1080, 30 fps. `steps` = frame akhir tiap langkah; kelas.html memutar satu langkah per
// tekanan panah kanan. Keadaan di frame akhir sebuah langkah = keadaan awal langkah berikutnya,
// jadi tiap langkah dihitung dari jendela frame miliknya sendiri (lihat konstanta S* per animasi).
import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {AnimProps, Arrow, Box, Burst, C, Caption, FONT, Frame, Lock, MONO, OpChip, clamp01, mix, p, pBack, pIn, pLin, pOut} from './kit';

const PI = Math.PI;
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Campur dua warna #RRGGBB. */
const lerpColor = (t: number, a: string, b: string) => {
  const A = hex(a), B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * clamp01(t))).join(',')})`;
};
const GLOW = (a: number, color = '28,85,156') => `0 0 ${Math.round(46 * a)}px ${Math.round(10 * a)}px rgba(${color},${0.55 * a})`;

/** Slot kosong bergaris putus-putus (penanda posisi). */
const Ghost: React.FC<{x: number; y: number; w: number; h: number; opacity?: number}> = ({x, y, w, h, opacity = 1}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, border: `3px dashed #A9B6C8`, borderRadius: 6, boxSizing: 'border-box', opacity}} />
);
const Tag: React.FC<{x: number; y: number; w: number; children: React.ReactNode; color?: string; size?: number; opacity?: number; bg?: string}> = ({x, y, w, children, color = C.blue, size = 32, opacity = 1, bg}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, textAlign: 'center', fontFamily: MONO, fontSize: size, fontWeight: 800, color, opacity, background: bg, borderRadius: 999}}>{children}</div>
);

/* ============================================================ 1. List: indeks & slice (S8) — "Rak buku bernomor" */
const IDX_VALS = ['85', '70', '75'];
const LI_STEPS = [36, 80, 125, 185];
export const ListIndex: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const w = 420, gap = 60, startX = 270, y = 310, h = 170;
  const bx = (i: number) => startX + i * (w + gap);
  const cx = (i: number) => bx(i) + w / 2;
  const appear = (i: number) => pOut(f, i * 5, i * 5 + 20);
  const chipT = pOut(f, 16, 36);
  // sorotan: masuk dari kiri ke indeks 0, meluncur ke indeks -1, lalu padam saat slice
  const spIn = pOut(f, 38, 62), spMove = pOut(f, 84, 114), spOff = pOut(f, 128, 140);
  const spX = mix(spMove, mix(spIn, cx(0) - 520, cx(0)), cx(2));
  const spA = spIn * (1 - spOff);
  const ribbonT = pOut(f, 128, 152); // pita menyapu kotak 0 dan 1
  const liftT = pOut(f, 156, 178); // potongan terangkat sebagai salinan
  const lit = [spIn * (1 - spMove) * (1 - ribbonT), 0, spMove * (1 - ribbonT)];
  const sliceLit = [ribbonT, ribbonT, 0];
  const ribbonW = (bx(1) + w + 24) - (bx(0) - 24);
  const rows: [string, string, number][] = [['scores[0]', '85', p(f, 46, 62)], ['scores[-1]', '75', p(f, 96, 112)], ['scores[0:2]', '[85, 70]', p(f, 160, 176)]];
  const op = f > LI_STEPS[2] ? 'print(scores[0:2])' : f > LI_STEPS[1] ? 'print(scores[-1])' : f > LI_STEPS[0] ? 'print(scores[0])' : 'scores = [85, 70, 75]';
  return (
    <Frame label="List · S8" title="Indeks memilih posisi dalam list" embedded={embedded}>
      <OpChip w={780}>{op}</OpChip>
      {/* papan rak */}
      <div style={{position: 'absolute', left: startX - 30, top: y + h + 6, width: 3 * (w + gap) - gap + 60, height: 12, borderRadius: 6, background: C.pale, opacity: appear(0)}} />
      {IDX_VALS.map((v, i) => {
        const a = appear(i);
        const l = Math.max(lit[i], sliceLit[i] * 0.85);
        const dim = i === 2 ? ribbonT * 0.5 : 0;
        return (
          <Box key={i} x={bx(i)} y={y} w={w} h={h} tone="pale"
            style={{opacity: a * (1 - dim), transform: `translateY(${(1 - a) * 40}px)`, fontSize: 64, fontFamily: MONO,
              background: lerpColor(l, C.pale2, C.navy), color: lerpColor(l, C.navy, '#FFFFFF'), borderColor: lerpColor(l, C.pale, C.navy),
              boxShadow: l > 0.05 ? GLOW(lit[i]) : 'none'}}>{v}</Box>
        );
      })}
      {/* indeks POSITIF di atas dan NEGATIF di bawah, bersamaan */}
      {IDX_VALS.map((_, i) => (
        <React.Fragment key={i}>
          <Tag x={bx(i) + w / 2 - 70} y={y - 80} w={140} opacity={chipT} bg={C.pale2} color={C.blue}><div style={{padding: '6px 0', border: `2px solid ${C.blue}`, borderRadius: 999}}>{i}</div></Tag>
          <Tag x={bx(i) + w / 2 - 70} y={y + h + 30} w={140} opacity={chipT} color={C.muted}><div style={{padding: '6px 0', border: `2px solid #A9B6C8`, borderRadius: 999, background: '#F3F5F8'}}>{i - 3}</div></Tag>
        </React.Fragment>
      ))}
      <Tag x={startX - 190} y={y - 74} w={160} size={22} opacity={chipT} color={C.blue}>indeks +</Tag>
      <Tag x={startX - 190} y={y + h + 40} w={160} size={22} opacity={chipT} color={C.muted}>indeks −</Tag>
      {/* lampu sorot: lingkaran glow yang meluncur */}
      {spA > 0.01 && (
        <div style={{position: 'absolute', left: spX - 260, top: y + h / 2 - 260, width: 520, height: 520, borderRadius: '50%', pointerEvents: 'none',
          background: 'radial-gradient(circle, rgba(255,214,102,0.55) 0%, rgba(255,214,102,0.22) 38%, rgba(255,214,102,0) 70%)', opacity: spA}} />
      )}
      {spA > 0.01 && <div style={{position: 'absolute', left: spX - 14, top: y - 12, width: 28, height: 28, borderRadius: '50%', background: '#F4B400', opacity: spA, boxShadow: '0 0 24px 6px rgba(244,180,0,.6)'}} />}
      {/* pita transparan menyapu kotak 0 dan 1 */}
      {ribbonT > 0 && ribbonT * (1 - liftT) > 0.001 && (
        <div style={{position: 'absolute', left: bx(0) - 24, top: y - 18, width: ribbonW * ribbonT, height: h + 36, overflow: 'hidden', opacity: 1 - liftT}}>
          <div style={{width: ribbonW, height: h + 36, background: 'rgba(28,85,156,0.22)', border: `4px solid ${C.blue}`, borderRadius: 12, boxSizing: 'border-box'}} />
        </div>
      )}
      {/* salinan potongan: terangkat + bayangan, rak asli tetap utuh di bawahnya */}
      {liftT > 0 && [0, 1].map((i) => (
        <Box key={i} x={bx(i)} y={y} w={w} h={h} tone="navy"
          style={{opacity: liftT, transform: `translateY(${-46 * liftT}px) scale(${1 + 0.02 * liftT})`, fontSize: 64, fontFamily: MONO,
            boxShadow: `0 ${Math.round(26 * liftT)}px ${Math.round(30 * liftT)}px rgba(8,38,77,0.38)`, background: C.blue, borderColor: C.navy}}>{IDX_VALS[i]}</Box>
      ))}
      {liftT > 0 && [0, 1].map((i) => <Ghost key={`g${i}`} x={bx(i)} y={y} w={w} h={h} opacity={liftT} />)}
      {liftT > 0 && <Tag x={bx(0)} y={y - 150} w={2 * w + gap} size={26} opacity={liftT} color={C.blue}>salinan: sub-list baru</Tag>}
      {/* panel hasil */}
      <div style={{position: 'absolute', left: 360, top: 628, width: 1200, height: 150, border: `2px solid ${C.navy}`, borderRadius: 4, background: C.white, overflow: 'hidden', opacity: pOut(f, 40, 56)}}>
        <div style={{background: C.navy, color: C.white, fontSize: 22, fontWeight: 700, padding: '6px 20px'}}>Hasil</div>
        <div style={{padding: '8px 24px', fontFamily: MONO, fontSize: 30, lineHeight: '34px'}}>
          {rows.map(([k, v, t], i) => t > 0 && (
            <div key={i} style={{opacity: t, transform: `translateX(${(1 - t) * -24}px)`, whiteSpace: 'pre'}}>
              <span style={{color: C.blue}}>{k.padEnd(13)}</span><span style={{color: C.muted}}>{'→ '}</span><b style={{color: C.navy}}>{v}</b>
            </div>
          ))}
        </div>
      </div>
      <Caption t={1} y={800}>
        {f > LI_STEPS[2] ? 'scores[0:2] mengambil indeks 0 dan 1 — batas akhir (2) tidak ikut; hasilnya salinan list baru'
          : f > LI_STEPS[1] ? 'scores[-1] = 75 — indeks negatif menghitung mundur dari item terakhir'
          : f > LI_STEPS[0] ? 'scores[0] = 85 — indeks dimulai dari 0, bukan dari 1'
          : 'Satu rak, tiga kotak: tiap kotak punya nomor positif (dari kiri) dan nomor negatif (dari kanan)'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 2. List: mutasi (S9) */
const LE_STEPS = [32, 50, 100, 140, 215, 290];
const LW = 340, LGAP = 40, LY = 290, LH = 170;
const slotX = (i: number) => 220 + i * (LW + LGAP);
export const ListEdit: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const ap = (i: number) => pOut(f, i * 6, i * 6 + 20);
  const setT = p(f, 34, 50); // scores[1] = 72
  const appT = pBack(f, 54, 90, 1.7); // append(90): meluncur dari luar frame kanan
  const popT = pOut(f, 104, 134); // pop(): terangkat + fade
  const shakeT = pLin(f, 142, 170);
  const shake = shakeT > 0 && shakeT < 1 ? Math.sin(f * 1.7) * 18 * (1 - shakeT * 0.6) : 0;
  const vanishT = pOut(f, 168, 182);
  const fillT = pOut(f, 180, 208); // kotak di kanan geser ke kiri
  const sortT = pLin(f, 224, 272);
  const sortE = Easing.inOut(Easing.cubic)(sortT);
  const arc = Math.sin(sortE * PI) * 90;
  const slotOfA = mix(sortE, 0, 1), slotOfC = mix(sortE, mix(fillT, 2, 1), 0);
  const isSorted = sortT >= 1;
  const bval = setT >= 0.5 ? '72' : '70';
  const opText = f > LE_STEPS[4] ? 'scores.sort()' : f > LE_STEPS[3] ? 'scores.remove(72)' : f > LE_STEPS[2] ? 'removed = scores.pop()' : f > LE_STEPS[1] ? 'scores.append(90)' : f > LE_STEPS[0] ? 'scores[1] = 72' : 'scores = [85, 70, 75]';
  return (
    <Frame label="List · S9" title="Setiap method mengubah list, satu langkah" embedded={embedded}>
      <OpChip w={900}>{opText}</OpChip>
      {[0, 1, 2, 3].map((i) => <Ghost key={i} x={slotX(i)} y={LY} w={LW} h={LH} opacity={i === 3 ? 0.9 : ap(i) * 0.7} />)}
      {[0, 1, 2, 3].map((i) => <Tag key={i} x={slotX(i)} y={LY + LH + 24} w={LW} size={30} color={C.blue} opacity={0.85}>{i}</Tag>)}
      {/* 85 */}
      <Box x={mix(slotOfA, slotX(0), slotX(1))} y={LY + arc * -1} w={LW} h={LH} tone="pale"
        style={{opacity: ap(0), fontSize: 56, fontFamily: MONO, boxShadow: sortT > 0 && sortT < 1 ? '0 18px 28px rgba(8,38,77,.25)' : 'none'}}>85</Box>
      {/* 70 -> 72, lalu dihapus */}
      {vanishT < 1 && (
        <Box x={slotX(1) + shake} y={LY} w={LW} h={LH} tone="pale"
          style={{opacity: ap(1) * (1 - vanishT), fontSize: 56, fontFamily: MONO, transform: `scale(${1 - vanishT * 0.4})`,
            background: lerpColor(Math.max(Math.sin(setT * PI), shakeT > 0 ? Math.min(1, shakeT * 4) : 0), C.pale2, shakeT > 0 ? C.badBg : C.okBg),
            borderColor: lerpColor(Math.max(Math.sin(setT * PI), shakeT > 0 ? Math.min(1, shakeT * 4) : 0), C.pale, shakeT > 0 ? C.bad : C.ok),
            color: shakeT > 0 ? C.bad : C.navy}}>{bval}</Box>
      )}
      {/* 75 */}
      <Box x={slotX(0) + slotOfC * (LW + LGAP)} y={LY + arc} w={LW} h={LH} tone="pale"
        style={{opacity: ap(2), fontSize: 56, fontFamily: MONO, boxShadow: sortT > 0 && sortT < 1 ? '0 18px 28px rgba(8,38,77,.25)' : 'none',
          background: isSorted ? C.okBg : undefined, borderColor: isSorted ? C.ok : undefined, color: isSorted ? C.ok : undefined}}>75</Box>
      {/* 90: masuk dari luar kanan, lalu pop terangkat */}
      {appT > 0 && popT < 1 && (
        <Box x={mix(appT, 2000, slotX(3))} y={LY - popT * 120} w={LW} h={LH} tone="navy" style={{opacity: 1 - popT, fontSize: 56, fontFamily: MONO, transform: `rotate(${popT * 6}deg)`}}>90</Box>
      )}
      {popT > 0.2 && <Tag x={slotX(3)} y={LY - 190} w={LW} size={30} opacity={Math.min(1, (popT - 0.2) * 2) * (1 - pOut(f, 142, 156))} color={C.blue}>removed → 90</Tag>}
      {isSorted && <Tag x={slotX(0)} y={LY + LH + 90} w={2 * LW + LGAP} size={30} opacity={pOut(f, 272, 286)} color={C.ok}>[75, 85]  — terurut</Tag>}
      <Caption t={1} y={780}>
        {f > LE_STEPS[4] ? 'sort() mengurutkan langsung di tempat: 85 dan 75 bertukar posisi (list yang sama, bukan list baru)'
          : f > LE_STEPS[3] ? 'remove(72) menghapus kemunculan pertama nilai itu — item di kanannya bergeser mengisi slot kosong'
          : f > LE_STEPS[2] ? 'pop() mengambil item terakhir dan mengembalikannya — item lain tidak bergerak'
          : f > LE_STEPS[1] ? 'append(90) menambah satu slot baru di ujung kanan list'
          : f > LE_STEPS[0] ? 'scores[1] = 72 mengganti isi slot 1 tanpa membuat slot baru'
          : 'Tiga kotak di slot 0-2: list scores dibuat dengan 85, 70, 75'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 3. Tuple: "Laci terkunci" (S11) */
const TU_STEPS = [40, 80, 175];
export const Tuple: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const trayT = pOut(f, 0, 20);
  const slotT = (i: number) => pOut(f, 10 + i * 8, 32 + i * 8);
  const readT = p(f, 44, 60);
  const readOn = readT * (1 - p(f, 74, 80));
  const tryT = pLin(f, 90, 124);
  const shake = tryT > 0 && tryT < 1 ? Math.sin(f * 1.7) * 22 * (1 - tryT * 0.5) : 0;
  const blink = tryT > 0 && f < 150 ? clamp01(0.5 + 0.5 * Math.sin(f * 0.9)) * (tryT < 1 ? 1 : 1 - pLin(f, 124, 148)) : 0;
  const toastT = pOut(f, 100, 112) * (1 - pOut(f, 152, 168));
  const vign = clamp01(pOut(f, 98, 106) * (1 - pOut(f, 108, 140)));
  const vals = ['3', '4'];
  const sx = (i: number) => 530 + i * 460;
  const op = f > TU_STEPS[1] ? 'coordinates[0] = 10' : f > TU_STEPS[0] ? 'print(coordinates[0])' : 'coordinates = (3, 4)';
  return (
    <Frame label="Tuple · S11" title="Slot tetap — tidak bisa diganti setelah dibuat" embedded={embedded}>
      <OpChip w={780}>{op}</OpChip>
      <div style={{position: 'absolute', left: 460, top: 140, width: 1000, height: 470, borderRadius: 18, border: `4px solid ${C.navy}`, background: C.pale2, opacity: trayT, transform: `translateY(${(1 - trayT) * 24}px)`}}>
        <div style={{position: 'absolute', left: 28, top: 10, fontFamily: MONO, fontSize: 26, fontWeight: 700, color: C.blue}}>coordinates  (tuple)</div>
      </div>
      {vals.map((v, i) => {
        const t = slotT(i);
        const lit = i === 0 ? readOn : 0;
        const bad = i === 0 ? blink : 0;
        return (
          <React.Fragment key={i}>
            <Lock x={sx(i) + 200} y={206 + (1 - t) * 20} size={0.9} color={lerpColor(bad, C.blue, C.bad)} rot={i === 0 ? shake * 0.9 : 0} dx={i === 0 ? shake : 0} />
            {t > 0 && <Box x={sx(i)} y={310} w={400} h={170} tone="pale"
              style={{opacity: t, transform: `translateY(${(1 - t) * 24}px) translateX(${i === 0 ? shake * 0.6 : 0}px)`, fontSize: 72, fontFamily: MONO,
                background: lerpColor(Math.max(lit, bad * 0.9), C.pale2, bad > lit ? C.badBg : C.navy), color: lerpColor(Math.max(lit, bad), C.navy, bad > lit ? C.bad : '#FFFFFF'),
                borderColor: lerpColor(Math.max(lit, bad), C.pale, bad > lit ? C.bad : C.navy), boxShadow: lit > 0.05 ? GLOW(lit) : bad > 0.05 ? GLOW(bad, '162,56,56') : 'none'}}>{v}</Box>}
            <Tag x={sx(i)} y={500} w={400} size={30} color={C.muted} opacity={t}>[{i}]</Tag>
          </React.Fragment>
        );
      })}
      {/* hasil baca */}
      {readT > 0 && f <= TU_STEPS[1] + 4 && (
        <div style={{position: 'absolute', left: 660, top: 660, width: 600, textAlign: 'center', opacity: readT, transform: `translateY(${(1 - readT) * 14}px)`, fontFamily: MONO, fontSize: 34, fontWeight: 700, color: C.navy,
          background: C.white, border: `2px solid ${C.navy}`, borderRadius: 6, padding: '12px 0'}}>coordinates[0]  →  <span style={{color: C.blue}}>3</span></div>
      )}
      {toastT > 0.01 && (
        <div style={{position: 'absolute', left: 560, top: 655, width: 800, textAlign: 'center', opacity: toastT, transform: `translateY(${(1 - toastT) * 24}px)`, fontFamily: MONO, fontSize: 32, fontWeight: 800,
          color: C.white, background: C.bad, borderRadius: 10, padding: '16px 0', boxShadow: '0 12px 30px rgba(162,56,56,.35)'}}>TypeError: tuple tidak bisa diubah</div>
      )}
      {vign > 0.01 && <div style={{position: 'absolute', left: 0, top: -180, width: 1920, height: 1080, pointerEvents: 'none', opacity: vign, background: 'radial-gradient(ellipse at center, rgba(162,56,56,0) 45%, rgba(162,56,56,0.42) 100%)'}} />}
      <Caption t={1} y={780}>
        {f > TU_STEPS[1] ? 'Mengubah isi slot ditolak: gembok tidak terbuka, tuple tetap (3, 4)'
          : f > TU_STEPS[0] ? 'Membaca boleh: coordinates[0] memberi 3 dan gembok tetap diam'
          : 'Tuple = laci dengan slot terkunci: nilai dan posisinya ditetapkan saat dibuat'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 4. Set: "Mesin peleburan duplikat" (S12) */
const SE_STEPS = [40, 80, 165, 215, 285];
const TW = 300, TH = 130, TY = 420;
const tokX = [400, 820, 1240];
const tokStyle = (x: number, y: number, kind: 'navy' | 'ghost' | 'ok', scale: number, opacity: number): React.CSSProperties => ({
  position: 'absolute', left: x, top: y, width: TW, height: TH, borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box',
  fontSize: 40, fontWeight: 700, fontFamily: MONO, transform: `scale(${scale})`, opacity,
  background: kind === 'navy' ? C.navy : kind === 'ok' ? C.okBg : C.white, color: kind === 'navy' ? C.white : kind === 'ok' ? C.ok : C.blue,
  border: kind === 'ghost' ? `4px dashed ${C.blue}` : `3px solid ${kind === 'ok' ? C.ok : C.navy}`,
});
/** y token jatuh dari atas lalu memantul kecil saat mendarat. */
const dropY = (f: number, a: number, b: number, target: number) => {
  const fall = pIn(f, a, b);
  const bounce = f > b ? -Math.sin(pLin(f, b, b + 10) * PI) * 18 : 0;
  return target - 270 * (1 - fall) + bounce;
};
export const SetAnim: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const fadeIn = (a: number) => pLin(f, a, a + 6);
  const dupHit = 106;
  const pulse = f >= dupHit ? Math.sin(pLin(f, dupHit, dupHit + 22) * PI) : 0;
  const dupShrink = pOut(f, dupHit, dupHit + 14);
  const sportsGone = pOut(f, 220, 242);
  const count = f >= 245 ? 2 : f >= 191 ? 3 : f >= 66 ? 2 : f >= 26 ? 1 : 0;
  const cntPulse = [[26, 1], [66, 1], [dupHit + 4, 1], [191, 1], [245, 1]].reduce((m, [a]) => Math.max(m, f >= a ? Math.sin(pLin(f, a, a + 14) * PI) : 0), 0);
  const cntGreen = f >= dupHit && f < 150 ? pOut(f, dupHit, dupHit + 6) * (1 - pOut(f, 140, 160)) : 0;
  const op = f > SE_STEPS[3] ? 'clubs.discard("sports")' : f > SE_STEPS[2] ? 'clubs.add("coding")' : f > SE_STEPS[1] ? 'clubs = {"music", "sports", "music"}' : f > SE_STEPS[0] ? 'clubs = {"music", "sports", ...}' : 'clubs = {"music", ...}';
  return (
    <Frame label="Set · S12" title="Anggota unik saja — duplikat otomatis melebur" embedded={embedded}>
      <OpChip w={900}>{op}</OpChip>
      <div style={{position: 'absolute', left: 330, top: 300, width: 1260, height: 330, borderRadius: 40, border: `4px dashed ${C.blue}`, background: C.pale2, boxSizing: 'border-box'}}>
        <div style={{position: 'absolute', left: 36, bottom: 14, fontFamily: MONO, fontSize: 28, fontWeight: 700, color: C.blue}}>clubs  (set)</div>
        <div style={{position: 'absolute', right: 32, top: 12, fontFamily: MONO, fontSize: 30, fontWeight: 800, padding: '6px 20px', borderRadius: 999, transform: `scale(${1 + cntPulse * 0.18})`,
          color: lerpColor(cntGreen, C.navy, C.ok), background: lerpColor(cntGreen, C.white, C.okBg), border: `3px solid ${lerpColor(cntGreen, C.navy, C.ok)}`}}>len = {count}</div>
      </div>
      {/* music: jatuh pertama */}
      <div style={tokStyle(tokX[0], dropY(f, 4, 26, TY), 'navy', 1 + pulse * 0.2, fadeIn(4))}>music</div>
      {/* sports */}
      {f >= 44 && sportsGone < 1 && <div style={tokStyle(tokX[1], dropY(f, 44, 66, TY), 'navy', 1 - sportsGone * 0.5, fadeIn(44) * (1 - sportsGone))}>sports</div>}
      {/* music kedua: jatuh menimpa, melebur, lalu hilang */}
      {f >= 84 && dupShrink < 1 && <div style={tokStyle(tokX[0], dropY(f, 84, dupHit, TY), 'ghost', 1 - dupShrink * 0.5, fadeIn(84) * (1 - dupShrink))}>music</div>}
      {f >= dupHit && f < 160 && (
        <div style={{position: 'absolute', left: tokX[0] - 20, top: TY - 62, width: TW + 40, textAlign: 'center', fontFamily: MONO, fontSize: 26, fontWeight: 800, color: C.ok,
          opacity: pOut(f, dupHit + 4, dupHit + 14) * (1 - pOut(f, 142, 160)), transform: `translateY(${pOut(f, dupHit, dupHit + 14) * -6}px)`}}>sudah ada → melebur</div>
      )}
      <Burst cx={tokX[0] + TW / 2} cy={TY + TH / 2} t={pLin(f, dupHit, dupHit + 30)} n={16} dist={200} color={C.blue} size={18} />
      {/* coding */}
      {f >= 169 && <div style={tokStyle(tokX[2], dropY(f, 169, 191, TY), 'ok', 1, fadeIn(169))}>coding</div>}
      {/* partikel discard sports */}
      <Burst cx={tokX[1] + TW / 2} cy={TY + TH / 2} t={pLin(f, 222, 266)} n={22} dist={230} color="#5C86B8" size={16} />
      <Caption t={1} y={780}>
        {f > SE_STEPS[3] ? 'discard("sports") melarutkan token itu jadi serpihan — anggota tersisa: music dan coding'
          : f > SE_STEPS[2] ? 'add("coding") menjatuhkan anggota baru ke slot kosong — jumlahnya jadi 3'
          : f > SE_STEPS[1] ? '"music" kedua menimpa yang lama lalu melebur: set tetap berisi 2 anggota'
          : f > SE_STEPS[0] ? '"sports" mendarat di sebelah "music" — anggota ke-2'
          : '"music" jatuh ke dalam set — anggota pertama'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 5. Dict: "Kartu nama berlabel" (S13) */
const DI_STEPS = [30, 62, 112, 160, 212, 270];
const KX = 300, VX = 1280, KW = 340, VW = 340, RH = 120;
const rowY = [110, 260, 410, 560];
const Pair: React.FC<{y: number; k: string; v: React.ReactNode; kT: number; vT: number; arrowT: number; valueStyle?: React.CSSProperties; keyStyle?: React.CSSProperties; valueBox?: React.ReactNode; ghost?: boolean}> = ({y, k, v, kT, vT, arrowT, valueStyle, keyStyle, valueBox, ghost}) => (
  <>
    {kT > 0 && <Box x={KX} y={y} w={KW} h={RH} tone={ghost ? 'muted' : 'navy'} style={{opacity: kT, transform: `translateX(${(1 - kT) * -60}px)`, fontFamily: MONO, fontSize: 40, ...keyStyle}}>{k}</Box>}
    {vT > 0 && !valueBox && <Box x={VX} y={y} w={VW} h={RH} tone={ghost ? 'muted' : 'pale'} style={{opacity: vT, transform: `translateX(${(1 - vT) * 60}px)`, fontFamily: MONO, fontSize: 40, ...valueStyle}}>{v}</Box>}
    {valueBox}
    <Arrow x1={KX + KW + 10} y1={y + RH / 2} x2={VX - 12} y2={y + RH / 2} t={arrowT} dashed={ghost} color={ghost ? '#8EA0B8' : C.blue} opacity={ghost ? 0.9 : 1} />
  </>
);
export const Dict: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const nameK = pOut(f, 2, 16), nameV = pOut(f, 12, 28);
  const nameA = pLin(f, 36, 58);
  const scK = pOut(f, 66, 80), scV = pOut(f, 74, 90), scA = pLin(f, 92, 110);
  const updT = pOut(f, 118, 150); // 85 geser keluar, 88 masuk dari arah yang sama
  const ctK = pOut(f, 164, 180), ctV = pOut(f, 170, 186), ctA = pLin(f, 190, 210);
  const gK = pOut(f, 216, 232), gV = pOut(f, 226, 244), gA = pLin(f, 246, 266);
  const op = f > DI_STEPS[4] ? 'student.get("age", "Unknown")' : f > DI_STEPS[3] ? 'student["city"] = "Malang"' : f > DI_STEPS[2] ? 'student["score"] = 88' : f > DI_STEPS[1] ? 'student = {"name": "Andi", "score": 85}' : f > DI_STEPS[0] ? 'student = {"name": "Andi", ...}' : 'student = {"name": "Andi", ...}';
  const stay = updT > 0 ? pOut(f, 118, 130) * (1 - pOut(f, 150, 160)) : 0;
  const oldV = (
    <Box x={VX + updT * 140} y={rowY[1]} w={VW} h={RH} tone="pale" style={{opacity: scV * (1 - updT), fontFamily: MONO, fontSize: 40}}>85</Box>
  );
  const newV = updT > 0 ? (
    <Box x={VX + (1 - updT) * 140} y={rowY[1]} w={VW} h={RH} tone="ok" style={{opacity: updT, fontFamily: MONO, fontSize: 40, boxShadow: GLOW(Math.sin(updT * PI), '44,106,67')}}>88</Box>
  ) : null;
  return (
    <Frame label="Dictionary · S13" title="Key mengarahkan ke value yang bisa dicari ulang" embedded={embedded}>
      <OpChip w={1000}>{op}</OpChip>
      <Pair y={rowY[0]} k="name" v="Andi" kT={nameK} vT={nameV} arrowT={nameA} />
      <Pair y={rowY[1]} k="score" v="" kT={scK} vT={scV} arrowT={scA}
        valueBox={<>{oldV}{newV}</>} keyStyle={updT > 0 ? {boxShadow: `0 0 0 ${Math.round(6 * stay)}px rgba(28,85,156,${0.35 * stay})`} : undefined} />
      {stay > 0.01 && <Tag x={KX - 40} y={rowY[1] + RH + 10} w={KW + 80} size={28} opacity={stay} color={C.blue}>key diam — hanya value berubah</Tag>}
      <Pair y={rowY[2]} k="city" v="Malang" kT={ctK} vT={ctV} arrowT={ctA} keyStyle={{background: C.blue, borderColor: C.blue}} />
      {ctK > 0 && <Tag x={KX + KW + 150} y={rowY[2] + RH + 6} w={300} size={28} opacity={ctK} color={C.blue}>pasangan BARU</Tag>}
      <Pair y={rowY[3]} k={'"age"'} v={'"Unknown"'} kT={gK * 0.55} vT={gV * 0.55} arrowT={gA * 0.55} ghost keyStyle={{fontSize: 36}} valueStyle={{fontSize: 36}} />
      {gK > 0 && <Tag x={KX + KW + 40} y={rowY[3] + RH + 8} w={760} size={28} opacity={gA} color={C.muted}>bukan key asli di dict — hanya jawaban default</Tag>}
      <Caption t={1} y={800}>
        {f > DI_STEPS[4] ? 'get("age", "Unknown"): key "age" tidak ada, jadi Python mengembalikan default — dict tidak berubah'
          : f > DI_STEPS[3] ? 'Key baru "city" ditambahkan sebagai pasangan baru — beda dengan mengganti value'
          : f > DI_STEPS[2] ? 'student["score"] = 88: key "score" tidak bergerak, hanya valuenya yang diganti'
          : f > DI_STEPS[1] ? 'Pasangan kedua: key "score" mengarah ke value 85'
          : f > DI_STEPS[0] ? 'Panah menggambar relasi: key "name" → value "Andi"'
          : 'Key (kiri) dan value (kanan) mulai sebagai dua hal terpisah'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 6. Mutable vs immutable (S14) */
const MU_STEPS = [44, 80, 152, 190, 218, 286];
export const Mutable: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const lbl = pOut(f, 0, 16), bub = pOut(f, 10, 26), a1 = pLin(f, 26, 44), lblO = pOut(f, 46, 60), a2 = pLin(f, 60, 78);
  const newB = pBack(f, 84, 104, 1.5);
  const detach = pOut(f, 106, 116); // ujung panah terlepas
  const move = pOut(f, 114, 144);
  const dim = pOut(f, 156, 172) * 0.32; // fokus pindah ke list
  const lblL = pOut(f, 158, 172), listT = pOut(f, 160, 176), b1 = pLin(f, 174, 190), lblL2 = pOut(f, 192, 206), b2 = pLin(f, 200, 216);
  const grow = pBack(f, 222, 252, 1.2);
  const pulseT = pLin(f, 246, 284);
  const pulse = pulseT > 0 && pulseT < 1 ? Math.sin(pulseT * PI * 3) * Math.sin(pulseT * PI) : 0; // berkedip bersamaan
  const pu = Math.max(0, pulse);
  // string
  const oldBX = 900, newBX = 1380, bubY = 150;
  // arah panah "name": dari bubble lama ke bubble baru
  const nameTipX = mix(move, oldBX - 8, newBX - 8), nameTipY = mix(move, 205, 190);
  const nameBend = mix(pOut(f, 110, 132), 0, -150);
  const op = f > MU_STEPS[4] ? 'scores.append(75)' : f > MU_STEPS[3] ? 'other_scores = scores' : f > MU_STEPS[2] ? 'scores = [85, 70]' : f > MU_STEPS[1] ? 'name = name.upper()' : f > MU_STEPS[0] ? 'other_name = name' : 'name = "andi"';
  const listX = 1000, listY = 520, slotW = 180, listN = 2 + grow;
  const listW = 40 + listN * (slotW + 20) - 20 + 20;
  const strOp = 1 - dim;
  return (
    <Frame label="Mutable vs immutable · S14" title="Reassignment mengganti rujukan, mutasi mengubah objek" embedded={embedded}>
      <OpChip w={780}>{op}</OpChip>
      <div style={{opacity: strOp}}>
        <Box x={200} y={110} w={300} h={90} tone="pale" style={{opacity: lbl, fontFamily: MONO, fontSize: 36, transform: `translateX(${(1 - lbl) * -40}px)`}}>name</Box>
        <Box x={200} y={250} w={300} h={90} tone="pale" style={{opacity: lblO, fontFamily: MONO, fontSize: 36, transform: `translateX(${(1 - lblO) * -40}px)`}}>other_name</Box>
        <Box x={oldBX} y={bubY} w={300} h={130} tone="navy" style={{opacity: bub, borderRadius: 65, fontFamily: MONO, fontSize: 40, transform: `scale(${0.8 + 0.2 * bub})`}}>"andi"</Box>
        {newB > 0 && <Box x={newBX} y={bubY - 40} w={300} h={130} tone="navy" style={{opacity: Math.min(1, newB), borderRadius: 65, fontFamily: MONO, fontSize: 40, transform: `scale(${0.5 + 0.5 * newB})`, boxShadow: GLOW(Math.sin(clamp01(newB) * PI) * 0.8)}}>"ANDI"</Box>}
        {/* other_name selalu ke bubble lama */}
        <Arrow x1={510} y1={295} x2={oldBX - 10} y2={252} t={a2} bend={0} />
        {/* name: bubble lama dulu, lalu ujungnya pindah ke bubble baru */}
        {f < 106 ? <Arrow x1={510} y1={155} x2={oldBX - 10} y2={205} t={a1} />
          : <Arrow x1={510} y1={155} x2={nameTipX} y2={nameTipY} t={1} bend={nameBend} glow={Math.sin(move * PI)} />}
        {detach > 0 && detach < 1 && <Burst cx={oldBX - 10} cy={205} t={detach} n={8} dist={60} color={C.blue} size={10} />}
        {newB > 0.6 && f < 156 && <Tag x={oldBX - 40} y={bubY + 140} w={380} size={24} opacity={pOut(f, 138, 152)} color={C.muted}>string lama tetap ada (other_name)</Tag>}
      </div>
      {/* list */}
      {lblL > 0 && <>
        <Box x={200} y={500} w={300} h={90} tone="pale" style={{opacity: lblL, fontFamily: MONO, fontSize: 36, transform: `translateX(${(1 - lblL) * -40}px)`}}>scores</Box>
        <Box x={200} y={640} w={300} h={90} tone="pale" style={{opacity: lblL2, fontFamily: MONO, fontSize: 32, transform: `translateX(${(1 - lblL2) * -40}px)`}}>other_scores</Box>
        <div style={{position: 'absolute', left: listX, top: listY, width: listW, height: 200, border: `4px solid ${C.navy}`, borderRadius: 16, background: C.pale2, boxSizing: 'border-box',
          opacity: listT, boxShadow: pu > 0 ? GLOW(pu * 0.7) : 'none'}}>
          <div style={{position: 'absolute', left: 16, top: 6, fontFamily: MONO, fontSize: 20, color: C.blue, fontWeight: 700}}>list</div>
          {[0, 1].map((i) => (
            <div key={i} style={{position: 'absolute', left: 20 + i * (slotW + 20), top: 40, width: slotW, height: 130, background: C.white, border: `3px solid ${C.navy}`, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 48, fontWeight: 700, color: C.navy}}>{i === 0 ? 85 : 70}</div>
          ))}
          {grow > 0 && (
            <div style={{position: 'absolute', left: 20 + 2 * (slotW + 20), top: 40, width: slotW, height: 130, background: C.okBg, border: `3px solid ${C.ok}`, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: MONO, fontSize: 48, fontWeight: 700, color: C.ok, opacity: clamp01(grow * 1.4), transform: `translateX(${(1 - grow) * 160}px) scale(${0.7 + 0.3 * clamp01(grow)})`}}>75</div>
          )}
        </div>
        <Arrow x1={510} y1={545} x2={listX - 10} y2={590} t={b1} width={7 + pu * 8} glow={pu} />
        <Arrow x1={510} y1={685} x2={listX - 10} y2={650} t={b2} width={7 + pu * 8} glow={pu} />
        {pulseT > 0.05 && f > 251 && <Tag x={listX} y={listY + 215} w={listW} size={26} opacity={pOut(f, 252, 268)} color={C.blue}>satu objek, dua nama</Tag>}
      </>}
      <Caption t={1} y={800}>
        {f > MU_STEPS[4] ? 'append(75) mengubah list itu sendiri — scores dan other_scores sama-sama melihat [85, 70, 75]'
          : f > MU_STEPS[3] ? 'other_scores = scores: dua nama menunjuk SATU list yang sama persis'
          : f > MU_STEPS[2] ? 'scores = [85, 70]: sebuah list dibuat dan nama scores menunjuk ke sana'
          : f > MU_STEPS[1] ? 'name.upper() membuat string BARU; name pindah ke sana, other_name tetap ke "andi"'
          : f > MU_STEPS[0] ? 'other_name = name: dua nama menunjuk string yang sama'
          : 'name = "andi": nama name menunjuk string "andi"'}
      </Caption>
    </Frame>
  );
};

/* ============================================================ 7. List of dict: Student Tracker (S15) */
const STUDENTS = [
  {name: 'Andi', score: 85, color: '#1C559C'},
  {name: 'Budi', score: 70, color: '#2C6A43'},
  {name: 'Citra', score: 75, color: '#B7791F'},
  {name: 'Dina', score: 90, color: '#7B4FA3'},
];
const RC_STEPS = [26, 54, 82, 134, 194, 274];
const CW = 380, CH = 330, CG = 50, CX0 = 110, CY = 230;
const cardX = (i: number) => CX0 + i * (CW + CG);
const Avatar: React.FC<{color: string}> = ({color}) => (
  <svg width={150} height={150} viewBox="0 0 150 150">
    <circle cx="75" cy="75" r="72" fill={color} opacity="0.16" />
    <circle cx="75" cy="56" r="26" fill={color} />
    <path d="M24 128 C24 96 48 84 75 84 C102 84 126 96 126 128 A72 72 0 0 1 24 128 Z" fill={color} />
  </svg>
);
const StudentCard: React.FC<{i: number; x: number; y: number; scale?: number; opacity?: number; score: number; flipT?: number; shadow?: string}> = ({i, x, y, scale = 1, opacity = 1, score, flipT = 0, shadow}) => {
  const s = STUDENTS[i];
  const rot = flipT < 0.5 ? flipT * 180 : (flipT - 1) * 180; // 0 -> 90 | -90 -> 0
  const shown = flipT >= 0.5 ? score : s.score;
  const hot = Math.sin(clamp01(flipT) * PI);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: CW, height: CH, opacity, transform: `scale(${scale})`, border: `4px solid ${C.navy}`, borderRadius: 16, background: C.pale2, boxSizing: 'border-box',
      display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 22, boxShadow: shadow}}>
      <div style={{position: 'absolute', left: 16, top: 10, fontFamily: MONO, fontSize: 20, color: C.blue, fontWeight: 700}}>{`{ }`}</div>
      <Avatar color={s.color} />
      <div style={{fontSize: 44, fontWeight: 800, color: C.navy, marginTop: 8, fontFamily: FONT}}>{s.name}</div>
      <div style={{marginTop: 14, perspective: 600}}>
        <div style={{transform: `rotateX(${rot}deg)`, fontFamily: MONO, fontSize: 34, fontWeight: 800, padding: '6px 28px', borderRadius: 999,
          background: lerpColor(flipT > 0 ? 1 : 0, C.white, C.okBg), color: flipT > 0 ? C.ok : C.navy, border: `3px solid ${flipT > 0 ? C.ok : C.navy}`, boxShadow: hot > 0.05 ? GLOW(hot, '44,106,67') : 'none'}}>
          score {shown}
        </div>
      </div>
    </div>
  );
};
export const Records: React.FC<AnimProps> = ({embedded}) => {
  const f = useCurrentFrame();
  const reveal = (i: number) => pOut(f, i * 28, i * 28 + 24);
  const frameT = pLin(f, 88, 128);
  const flipT = pOut(f, 138, 180);
  const inT = pBack(f, 200, 250, 1.3); // kartu ke-4 masuk dari tepi kanan
  const inP = pLin(f, 200, 250);
  const widen = pOut(f, 242, 272);
  const welcome = f >= 250 ? 1 + 0.08 * Math.sin(pLin(f, 250, 274) * PI) : 1;
  const nCards = 3 + widen;
  const fx = CX0 - 40, fy = CY - 70, fw = nCards * (CW + CG) - CG + 80, fh = CH + 140;
  const perim = 2 * (fw + fh);
  const op = f > RC_STEPS[4] ? 'students.append({"name": "Dina", "score": 90})' : f > RC_STEPS[3] ? 'students[1]["score"] = 72' : f > RC_STEPS[2] ? ']  — list ditutup' : f > RC_STEPS[1] ? '{"name": "Citra", "score": 75}' : f > RC_STEPS[0] ? '{"name": "Budi", "score": 70}' : f > 0 ? '{"name": "Andi", "score": 85}' : 'students = [';
  return (
    <Frame label="Student Grade Tracker · S15" title="List of dicts = barisan record siswa" embedded={embedded}>
      <OpChip w={1000}>{op}</OpChip>
      {/* bingkai list: menggambar dirinya lalu melebar */}
      {frameT > 0 && (
        <svg width={1920} height={900} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}>
          <rect x={fx} y={fy} width={fw} height={fh} rx={26} fill="none" stroke={C.blue} strokeWidth={6} strokeDasharray={`${perim * frameT} ${perim}`} strokeLinecap="round" opacity={0.95} />
        </svg>
      )}
      {frameT > 0.4 && <>
        <div style={{position: 'absolute', left: fx + 24, top: fy - 18, background: C.white, padding: '0 16px', fontFamily: MONO, fontSize: 30, fontWeight: 800, color: C.blue, opacity: pOut(f, 114, 132)}}>students  (satu list)</div>
      </>}
      {[0, 1, 2].map((i) => {
        const t = reveal(i);
        if (t <= 0) return null;
        return <StudentCard key={i} i={i} x={cardX(i)} y={CY + (1 - t) * 50} opacity={t} score={72} flipT={i === 1 ? flipT : 0} />;
      })}
      {inP > 0 && <StudentCard i={3} x={mix(inT, 2000, cardX(3))} y={CY} opacity={Math.min(1, inP * 4)} score={90} scale={welcome}
        shadow={f >= 250 && f < 274 ? GLOW(Math.sin(pLin(f, 250, 274) * PI) * 0.8, '123,79,163') : undefined} />}
      {[0, 1, 2, 3].map((i) => {
        const vis = i < 3 ? reveal(i) : clamp01(inP * 3);
        return vis > 0 ? <Tag key={i} x={i < 3 ? cardX(i) : mix(inT, 2000, cardX(3))} y={CY + CH + 14} w={CW} size={26} color={C.muted} opacity={vis}>students[{i}]</Tag> : null;
      })}
      <Caption t={1} y={790}>
        {f > RC_STEPS[4] ? 'append({...}) menambah record ke-4 di ujung list — bingkai ikut melebar, kartu lain tidak tergeser'
          : f > RC_STEPS[3] ? 'students[1]["score"] = 72: hanya skor di kartu ke-2 yang berubah, kartu lain diam'
          : f > RC_STEPS[2] ? 'Kurung ] menutup list: bingkai menandai ketiga kartu ada di dalam SATU list'
          : f > RC_STEPS[1] ? 'Record ketiga (dictionary Citra) menyusul di sebelah kanan'
          : f > RC_STEPS[0] ? 'Record kedua (dictionary Budi) masuk di samping Andi'
          : f > 0 ? 'Record pertama: satu kartu = satu dictionary (name + score)'
          : 'students = [ membuka list; belum ada record'}
      </Caption>
    </Frame>
  );
};

/* ---------------------------------------------------------------- registry */
/** `lineMap[i]` = jumlah langkah animasi yang SUDAH selesai begitu baris kode ke-(i+1) dibaca (kumulatif, naik terus).
 *  Satu tekanan → = satu baris dibaca + animasi maju ke lineMap[i] (bisa melompati beberapa langkah, bisa tetap di tempat). */
export type AnimMeta = {id: string; title: string; component: React.FC<AnimProps>; durationInFrames: number; steps: number[]; stepNames: string[]; lineMap: number[]};
const meta = (id: string, title: string, component: React.FC<AnimProps>, steps: number[], stepNames: string[], lineMap: number[]): AnimMeta => {
  if (lineMap.some((v, i) => v > steps.length || (i > 0 && v < lineMap[i - 1])) || lineMap[lineMap.length - 1] !== steps.length) throw new Error(`lineMap ${id} tidak valid`);
  return {id, title, component, steps, stepNames, lineMap, durationInFrames: steps[steps.length - 1] + 1};
};
export const ANIMS: AnimMeta[] = [
  meta('listIndex', 'Indeks list', ListIndex, LI_STEPS, ['rak bernomor', 'indeks 0', 'indeks -1', 'slice [0:2]'], [1, 2, 3, 4, 4]),
  meta('listEdit', 'Mutasi list', ListEdit, LE_STEPS, ['tiga kotak', 'scores[1] = 72', 'append', 'pop', 'remove', 'sort'], [1, 2, 3, 4, 5, 6, 6]),
  meta('tuple', 'Tuple', Tuple, TU_STEPS, ['laci terkunci', 'baca boleh', 'ubah ditolak'], [1, 2, 2, 3]),
  meta('set', 'Set', SetAnim, SE_STEPS, ['music', 'sports', 'music kedua melebur', 'add coding', 'discard sports'], [3, 3, 4, 5, 5]),
  meta('dict', 'Dictionary', Dict, DI_STEPS, ['key & value', 'name → Andi', 'score → 85', 'update score', 'tambah city', 'get default'], [3, 3, 4, 5, 6, 6]),
  meta('mutable', 'Mutable vs immutable', Mutable, MU_STEPS, ['name → "andi"', 'other_name = name', 'reassignment', 'scores = list', 'other_scores = scores', 'mutasi terlihat bersama'], [1, 2, 3, 3, 4, 5, 6, 6]),
  meta('records', 'List of dict', Records, RC_STEPS, ['record Andi', 'record Budi', 'record Citra', 'list ditutup', 'update Budi', 'tambah Dina'], [0, 1, 2, 3, 4, 5, 6, 6, 6]),
];
