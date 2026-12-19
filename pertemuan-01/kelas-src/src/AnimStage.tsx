// Pemutar animasi bertahap di atas @remotion/player.
// SATU titik kontrol per slide: → membaca SATU baris kode (InterpreterReader.set) dan SERENTAK memutar animasi
// ke langkah yang dipetakan `meta.lineMap[baris-1]` (kumulatif; bisa melompati beberapa langkah atau tetap di tempat).
// ← memundurkan keduanya. Spasi memutar ulang langkah animasi saat ini. Tidak pernah loop sendiri.
import React, {forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState} from 'react';
import {Player, PlayerRef} from '@remotion/player';
import type {AnimMeta} from './anim/anims';
import {ReaderCtx} from './InterpreterReader';

export type AnimCtl = {
  next: () => boolean;
  prev: () => boolean;
  replay: () => void;
  info: () => {id: string; line: number; lines: number; completed: number; total: number; playing: boolean; frame: number; steps: number[]; lineMap: number[]};
};

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Props = {meta: AnimMeta; initial: 'start' | 'end'; extraProps?: Record<string, unknown>; resetKey?: string | number};

export const AnimStage = forwardRef<AnimCtl, Props>(({meta, initial, extraProps, resetKey}, ref) => {
  const player = useRef<PlayerRef>(null);
  const n = meta.steps.length;           // langkah animasi
  const nLines = meta.lineMap.length;    // baris kode = hitungan "Langkah" gabungan
  const readerCtx = useContext(ReaderCtx);
  const mapTo = (line: number) => (line <= 0 ? 0 : meta.lineMap[line - 1]);
  const last = meta.durationInFrames - 1;
  const endOf = (k: number) => Math.min(meta.steps[k], last);
  const startOf = (k: number) => (k === 0 ? 0 : endOf(k - 1));
  const st = useRef({line: initial === 'end' ? nLines : 0, completed: initial === 'end' ? n : 0, playing: false, target: 0});
  const [view, setView] = useState({line: st.current.line, completed: st.current.completed, playing: false});
  const sync = () => setView({line: st.current.line, completed: st.current.completed, playing: st.current.playing});

  // Pemutaran digerakkan SENDIRI lewat requestAnimationFrame + seekTo(frame dari jam nyata), bukan Player.play():
  // pause()/play() milik Player asinkron (state React), sehingga ArrowRight beruntun membuat play() "tertelan"
  // dan frame macet di tengah langkah (partikel Burst membeku). Dengan begini frame = fungsi murni dari waktu,
  // dan loop lama SELALU dibatalkan sebelum langkah berubah.
  const raf = useRef<number | null>(null);
  const cancelLoop = () => { if (raf.current !== null) { cancelAnimationFrame(raf.current); raf.current = null; } };

  const stop = useCallback(() => {
    const p = player.current; if (!p) return;
    cancelLoop();
    st.current.playing = false;
    p.pause(); p.seekTo(st.current.target); sync();
  }, []);

  const playRange = (from: number, to: number) => {
    const p = player.current; if (!p) return;
    cancelLoop();
    st.current.target = to;
    p.pause();
    if (reducedMotion() || to <= from) { p.seekTo(to); st.current.playing = false; sync(); return; }
    p.seekTo(from); st.current.playing = true; sync();
    const t0 = performance.now(), fps = 30;
    const tick = (now: number) => {
      raf.current = null;
      if (!st.current.playing || st.current.target !== to) return;
      const fr = from + Math.floor(((now - t0) / 1000) * fps);
      if (fr >= to) { stop(); return; }
      p.seekTo(fr);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  // posisi awal & saat props (mis. skor flowchart) berubah
  useEffect(() => {
    const p = player.current; if (!p) return;
    cancelLoop();
    const c = initial === 'end' ? n : 0;
    st.current = {line: initial === 'end' ? nLines : 0, completed: c, playing: false, target: c ? last : 0};
    p.pause(); p.seekTo(c ? last : 0); sync();
  }, [resetKey, initial]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => cancelLoop(), []);

  // Satu fungsi memajukan/memundurkan KEDUANYA (baris kode + langkah animasi) dalam panggilan yang sama.
  useImperativeHandle(ref, () => ({
    next: () => {
      const s = st.current;
      if (s.playing) { stop(); return true; }            // sedang berputar: selesaikan gerakan ini (tekanan ini habis untuk skip)
      if (s.line >= nLines) return false;               // semua baris & langkah selesai: slide berikutnya
      s.line += 1;
      readerCtx?.reg.current?.set(s.line);              // mata membaca baris ini ...
      const to = mapTo(s.line);                         // ... dan animasi maju ke langkah yang memvisualisasikannya
      if (to > s.completed) {
        const from = s.completed === 0 ? 0 : endOf(s.completed - 1);
        s.completed = to;
        playRange(from, endOf(to - 1));
      } else sync();
      return true;
    },
    prev: () => {
      const s = st.current;
      cancelLoop(); if (s.playing) { player.current?.pause(); s.playing = false; }
      if (s.line <= 0) return false;
      s.line -= 1;
      readerCtx?.reg.current?.set(s.line);
      s.completed = mapTo(s.line);
      const f = s.completed === 0 ? 0 : endOf(s.completed - 1);
      s.target = f; player.current?.pause(); player.current?.seekTo(f); sync();
      return true;
    },
    replay: () => {
      const s = st.current;
      if (s.completed <= 0) return;
      const k = s.completed - 1;
      playRange(startOf(k), endOf(k));
    },
    info: () => ({id: meta.id, line: st.current.line, lines: nLines, completed: st.current.completed, total: n, playing: st.current.playing, frame: player.current?.getCurrentFrame() ?? -1, steps: meta.steps, lineMap: meta.lineMap}),
  }));

  const inputProps = useMemo(() => ({embedded: true, ...(extraProps || {})}), [extraProps]);
  return (
    <div className="anim">
      <div className={`anim-frame${view.playing ? ' is-playing' : ''}`}>
        <span className="anim-live" data-playing={view.playing ? '1' : '0'} aria-hidden="true" />
        <Player
          ref={player}
          component={meta.component}
          inputProps={inputProps}
          durationInFrames={meta.durationInFrames}
          compositionWidth={1920}
          compositionHeight={1080}
          fps={30}
          controls={false}
          loop={false}
          clickToPlay={false}
          doubleClickToFullscreen={false}
          spaceKeyToPlayOrPause={false}
          moveToBeginningWhenEnded={false}
          acknowledgeRemotionLicense
          style={{width: '100%', height: '100%'}}
        />
      </div>
      <div className="anim-foot">
      <ol className="anim-steps" aria-label={`Langkah ${meta.title}`}>
        {Array.from({length: nLines}, (_, i) => (
          <li key={i} className={i < view.line ? 'done' : ''} aria-current={i === view.line - 1 ? 'step' : undefined}>
            <span className="dot" aria-hidden="true" />
            <span className="sr-only">{`Baris ${i + 1}`}</span>
          </li>
        ))}
      </ol>
      <p className="anim-hint">
        {view.line >= nLines
          ? `Langkah ${nLines}/${nLines} · ${meta.stepNames[n - 1]} · selesai, → slide berikutnya`
          : view.line === 0
            ? `Langkah 0/${nLines} · → mulai`
            : `Langkah ${view.line}/${nLines} · ${view.completed ? meta.stepNames[view.completed - 1] : 'siap'} · → lanjut`}
        <br />Spasi: ulangi · ←: mundur
      </p>
      </div>
    </div>
  );
});
