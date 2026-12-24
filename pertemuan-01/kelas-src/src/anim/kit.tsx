// Komponen & helper bersama untuk semua animasi (gaya slide SPI).
import React from 'react';
import {AbsoluteFill, Easing, interpolate} from 'remotion';
import {tokenizeBlock} from '../CodeHighlight';

export const C = {
  navy: '#08264D',
  navy2: '#162A40',
  blue: '#1C559C',
  pale: '#D6E0EC',
  pale2: '#EEF4FC',
  ink: '#16202E',
  muted: '#4A5568',
  white: '#FFFFFF',
  ok: '#2C6A43',
  okBg: '#E6F2EA',
  bad: '#A23838',
  badBg: '#FAE9E7',
  codeMuted: '#93A6BF',
};
export const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
export const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Cascadia Mono", monospace';

export type AnimProps = {embedded?: boolean; score?: number};

const ease = Easing.inOut(Easing.cubic);
/** 0..1 dalam rentang frame [a, b], dengan easing, dijepit. */
export const p = (f: number, a: number, b: number) =>
  interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
export const mix = (t: number, a: number, b: number) => a + (b - a) * t;
const pw = (f: number, a: number, b: number, easing: (x: number) => number) =>
  interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing});
/** Berhenti mulus (ease-out). */
export const pOut = (f: number, a: number, b: number) => pw(f, a, b, Easing.out(Easing.cubic));
/** Dipercepat seperti jatuh (gravity). */
export const pIn = (f: number, a: number, b: number) => pw(f, a, b, Easing.in(Easing.quad));
/** Ease-out dengan overshoot kecil lalu settle (nilai sempat > 1). */
export const pBack = (f: number, a: number, b: number, s = 1.4) => pw(f, a, b, Easing.out(Easing.back(s)));
/** Linear 0..1. */
export const pLin = (f: number, a: number, b: number) => pw(f, a, b, (x) => x);
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Bingkai komposisi. Saat diekspor ke MP4 (embedded=false) menampilkan label + judul seperti slide. */
export const Frame: React.FC<{label: string; title: string; embedded?: boolean; children: React.ReactNode}> = ({label, title, embedded, children}) => (
  <AbsoluteFill style={{background: C.white, fontFamily: FONT, color: C.ink}}>
    {!embedded && (
      <div style={{position: 'absolute', left: 96, top: 64}}>
        <div style={{color: C.blue, fontWeight: 800, fontSize: 26, letterSpacing: '0.02em', textTransform: 'uppercase'}}>{label}</div>
        <div style={{color: C.navy, fontWeight: 800, fontSize: 60, letterSpacing: '-0.012em', marginTop: 4}}>{title}</div>
      </div>
    )}
    {/* area isi 1920x900; koordinat semua animasi relatif ke area ini */}
    <div style={{position: 'absolute', left: 0, width: 1920, height: 900, top: embedded ? 70 : 180}}>{children}</div>
  </AbsoluteFill>
);

/** Kotak / panel bergaya SPI. */
export const Box: React.FC<{
  x: number; y: number; w: number; h: number; children?: React.ReactNode;
  tone?: 'navy' | 'pale' | 'white' | 'ok' | 'bad' | 'muted'; style?: React.CSSProperties; dataName?: string; lit?: boolean;
}> = ({x, y, w, h, children, tone = 'white', style, dataName, lit}) => {
  const tones: Record<string, React.CSSProperties> = {
    navy: {background: C.navy, color: C.white, border: `2px solid ${C.navy}`},
    pale: {background: C.pale2, color: C.navy, border: `2px solid ${C.pale}`},
    white: {background: C.white, color: C.navy, border: `2px solid ${C.navy}`},
    ok: {background: C.okBg, color: C.ok, border: `2px solid ${C.ok}`},
    bad: {background: C.badBg, color: C.bad, border: `2px solid ${C.bad}`},
    muted: {background: '#F3F5F8', color: '#56617A', border: `2px dashed #A9B6C8`},
  };
  return (
    <div
      data-name={dataName}
      data-lit={lit ? '1' : '0'}
      style={{
        position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 4,
        display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
        fontWeight: 700, fontSize: 36, boxSizing: 'border-box', padding: '0 20px',
        ...tones[tone], ...style,
      }}
    >
      {children}
    </div>
  );
};

export const Caption: React.FC<{t: number; children: React.ReactNode; bottom?: number}> = ({t, children, bottom = 24}) => (
  <div
    style={{
      position: 'absolute', left: 160, right: 160, bottom, opacity: t, transform: `translateY(${mix(t, 16, 0)}px)`,
      background: C.pale2, border: `2px solid ${C.pale}`, borderRadius: 4, padding: '16px 28px',
      fontSize: 28, lineHeight: 1.25, fontWeight: 600, color: C.navy, textAlign: 'center',
    }}
  >
    {children}
  </div>
);

/** Warna token untuk blok kode gelap di dalam animasi (inline: ikut ke render MP4). Selaras dengan .tok-* di styles.css. */
export const TOK: Record<string, React.CSSProperties> = {
  'tok-kw': {color: '#8FB4FF', fontWeight: 700},
  'tok-fn': {color: '#F0C674'},
  'tok-str': {color: '#8FD19E'},
  'tok-num': {color: '#8FD6F2'},
  'tok-cmt': {color: C.codeMuted, fontStyle: 'italic'},
  'tok-var': {color: '#D7E3F4'},
};
export const lerpColor = (t: number, a: string, b: string) => {
  const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const A = h(a), B = h(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * clamp01(t))).join(',')})`;
};
export const GLOW = (a: number, color = '28,85,156') => `0 0 ${Math.round(46 * a)}px ${Math.round(10 * a)}px rgba(${color},${0.55 * a})`;

/** Blok kode navy dengan penyorot baris aktif + syntax highlighting. Baris `skipped` digambar ghost (garis putus-putus).
 *  `tags`: label kecil di ujung kanan baris. */
export const Code: React.FC<{
  x: number; y: number; w: number; lines: string[]; active?: number | number[]; activeT?: number; skipped?: number[]; fontSize?: number;
  tags?: Record<number, {text: string; color: string; t?: number}>;
}> = ({x, y, w, lines, active = -1, activeT = 1, skipped = [], fontSize = 34, tags = {}}) => {
  const lh = fontSize * 1.75;
  const act = Array.isArray(active) ? active : [active];
  const rows = tokenizeBlock(lines);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, background: C.navy2, borderRadius: 4, padding: '24px 0', fontFamily: MONO, fontSize}}>
      {lines.map((l, i) => {
        const on = act.includes(i);
        const skip = skipped.includes(i);
        const tag = tags[i];
        return (
          <div
            key={i}
            data-line={i}
            data-active={on ? '1' : '0'}
            data-skipped={skip ? '1' : '0'}
            style={{
              height: lh, lineHeight: `${lh - (skip ? 6 : 0)}px`, padding: '0 32px', whiteSpace: 'pre', boxSizing: 'border-box',
              color: '#F2F5F9', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: on ? `rgba(28,85,156,${0.85 * activeT})` : 'transparent',
              ...(skip ? {border: '2px dashed #5C7396', margin: '0 12px', padding: '0 20px', borderRadius: 6, opacity: 0.8} : {}),
            }}
          >
            <span>
              {l === '' ? ' ' : rows[i].map((tk, j) => (
                <span key={j} style={skip ? {color: C.codeMuted, fontStyle: 'italic'} : tk.cls ? TOK[tk.cls] : undefined}>{tk.text}</span>
              ))}
            </span>
            {tag && (tag.t ?? 1) > 0.01 && (
              <span style={{fontFamily: FONT, fontSize: fontSize * 0.52, fontWeight: 800, color: tag.color, opacity: tag.t ?? 1, letterSpacing: '0.02em', textTransform: 'uppercase'}}>{tag.text}</span>
            )}
          </div>
        );
      })}
    </div>
  );
};

/** Panel "Layar" (output). */
export const Screen: React.FC<{x: number; y: number; w: number; h: number; lines: {text: string; t: number}[]; title?: string}> = ({x, y, w, h, lines, title = 'Layar (output)'}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, border: `2px solid ${C.navy}`, borderRadius: 4, background: C.white, overflow: 'hidden'}}>
    <div style={{background: C.navy, color: C.white, fontSize: 24, fontWeight: 700, padding: '8px 20px'}}>{title}</div>
    <div style={{padding: '16px 24px', fontFamily: MONO, fontSize: 34, color: C.ink}} data-screen="1">
      {lines.filter((l) => l.t > 0).map((l, i) => (
        <div key={i} data-out={l.text} style={{opacity: l.t, whiteSpace: 'pre', lineHeight: 1.6}}>{l.text}</div>
      ))}
    </div>
  </div>
);

/** Pil kode kecil: baris Python yang sedang "dijalankan" oleh langkah animasi. */
export const OpChip: React.FC<{x?: number; y?: number; w: number; children: React.ReactNode}> = ({x, y = 10, w, children}) => (
  <div data-name="opchip" style={{position: 'absolute', left: x ?? (1920 - w) / 2, top: y, width: w, background: C.navy2, borderRadius: 999, padding: '14px 28px', boxSizing: 'border-box',
    fontFamily: MONO, fontSize: 32, color: '#F2F5F9', textAlign: 'center', fontWeight: 600, whiteSpace: 'nowrap'}}>
    {children}
  </div>
);

/** Panah SVG berkurva: digambar progresif (stroke-dashoffset + pathLength), kepala panah menyusul di ujung. */
export const Arrow: React.FC<{
  x1: number; y1: number; x2: number; y2: number; t: number; bend?: number; color?: string; width?: number;
  dashed?: boolean; glow?: number; opacity?: number;
}> = ({x1, y1, x2, y2, t, bend = 0, color = C.blue, width = 7, dashed, glow = 0, opacity = 1}) => {
  if (t <= 0) return null;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / len) * bend, cy = my + (dx / len) * bend;
  const ang = (Math.atan2(y2 - cy, x2 - cx) * 180) / Math.PI;
  const d = `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`;
  const head = clamp01((t - 0.85) / 0.15);
  const hs = width * 2.6;
  return (
    <svg width={1920} height={900} style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none', overflow: 'visible'}} opacity={opacity}>
      {glow > 0 && <path d={d} fill="none" stroke={color} strokeWidth={width + 22 * glow} opacity={0.28 * glow} strokeLinecap="round" />}
      {dashed
        ? <path d={d} fill="none" stroke={color} strokeWidth={width} strokeDasharray="16 12" opacity={t} />
        : <path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - Math.min(1, t)} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />}
      <g transform={`translate(${x2} ${y2}) rotate(${ang})`} opacity={dashed ? t : head}>
        <polygon points={`0,0 ${-hs},${-hs * 0.55} ${-hs},${hs * 0.55}`} fill={color} />
      </g>
    </svg>
  );
};

/** Ikon gembok. */
export const Lock: React.FC<{x: number; y: number; size?: number; color?: string; rot?: number; dx?: number}> = ({x, y, size = 1, color = C.blue, rot = 0, dx = 0}) => (
  <svg width={80 * size} height={96 * size} viewBox="0 0 80 96" style={{position: 'absolute', left: x - 40 * size + dx, top: y, transform: `rotate(${rot}deg)`, transformOrigin: '50% 80%', overflow: 'visible'}}>
    <path d="M20 44 V30 A20 20 0 0 1 60 30 V44" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" />
    <rect x="8" y="42" width="64" height="46" rx="8" fill={color} />
    <circle cx="40" cy="62" r="6" fill="#fff" />
    <rect x="37" y="64" width="6" height="14" rx="3" fill="#fff" />
  </svg>
);

/** Percikan partikel kecil memancar dari titik (cx, cy); t = 0..1 linear. */
export const Burst: React.FC<{cx: number; cy: number; t: number; n?: number; dist?: number; color?: string; size?: number}> = ({cx, cy, t, n = 12, dist = 130, color = C.blue, size = 12}) => {
  if (t <= 0 || t >= 1) return null;
  const e = 1 - (1 - t) * (1 - t);
  return (
    <div data-burst="1" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      {Array.from({length: n}).map((_, i) => {
        const a = (i / n) * Math.PI * 2 + ((i * 37) % 11) / 11 * 0.5;
        const d = dist * (0.55 + (((i * 53) % 7) / 7) * 0.7) * e;
        const r = size * (0.6 + ((i * 29) % 5) / 5) * (1 - t * 0.7);
        return <div key={i} style={{position: 'absolute', left: cx + Math.cos(a) * d - r / 2, top: cy + Math.sin(a) * d - r / 2, width: r, height: r,
          borderRadius: i % 3 === 0 ? 2 : '50%', background: i % 2 ? color : C.navy, opacity: 1 - t, transform: `rotate(${i * 40 + t * 120}deg)`}} />;
      })}
    </div>
  );
};
