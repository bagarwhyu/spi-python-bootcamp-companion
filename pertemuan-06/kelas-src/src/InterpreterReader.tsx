// Breakdown kode skema "Interpreter membaca" (sama dengan Pertemuan 01-03): ikon mata menyusuri baris kode
// dari atas ke bawah, dan catatan tiap baris muncul satu per satu mengikuti posisi mata.
// Di slide dengan animasi, AnimStage-lah yang mengendalikan reader (set(line)) bersamaan dengan langkah animasi;
// next()/prev() di sini dipakai langsung hanya di slide tanpa animasi (true selama masih ada baris). Panel boleh scroll (maxHeight) dan mata ikut menggulir panel.
//
// P04: baris kosong (pemisah visual di kode, mis. antar fungsi atau antar sel Colab) TETAP tampil di blok kode
// tapi TIDAK PERNAH mendapat baris breakdown sendiri -- `visible` di bawah menyaring baris kosong sebelum
// dirender/dihitung sebagai langkah, sehingga tidak ada entri "baris kosong, hanya pemisah" di panel penjelasan.
// `notes[i]` berpasangan dengan POSISI ke-i di antara baris yang TIDAK kosong (bukan indeks baris mentah).
import React, {createContext, useContext, useLayoutEffect, useRef, useState} from 'react';
import {CodeHighlight} from './CodeHighlight';

export type ReaderCtl = {next: () => boolean; prev: () => boolean; replay: () => void; set: (line: number) => void};
type ReaderCtxValue = {reg: React.MutableRefObject<ReaderCtl | null>; entry: 'start' | 'end'};

/** App menyediakan registry ctl; setiap InterpreterReader di halaman mendaftarkan diri ke sana. */
export const ReaderCtx = createContext<ReaderCtxValue | null>(null);

const isSkipped = (line: string) => line.trim().startsWith('#');

const Eye: React.FC<{on: boolean; skip: boolean; top: number}> = ({on, skip, top}) => (
  <svg
    className={`ir-eye${on ? ' is-on' : ''}${skip ? ' is-skip' : ''}`}
    viewBox="0 0 64 64"
    aria-hidden="true"
    style={{top}}
  >
    <circle className="ir-ring" cx="32" cy="32" r="28" />
    <path d="M4 32 C14 14 50 14 60 32 C50 50 14 50 4 32 Z" fill="#fff" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
    <circle cx="32" cy="32" r="10" fill="currentColor" />
    <circle cx="35" cy="29" r="3" fill="#fff" />
  </svg>
);

/**
 * Satu baris kode NON-KOSONG = satu baris penjelasan (indeks sama, dihitung setelah baris kosong disaring).
 * `notes[i]` untuk baris tak-kosong ke-`i` (0-based), bukan untuk `code.split('\n')[i]` mentah.
 * Kode pendek (<= 3 baris tak-kosong) memakai transisi cepat supaya tidak terasa lambat.
 */
export const InterpreterReader: React.FC<{id: string; code: string; notes: string[]; maxHeight?: number}> = ({id, code, notes, maxHeight}) => {
  const ctx = useContext(ReaderCtx);
  const rawLines = code.split('\n');
  const visibleIdx = rawLines.reduce<number[]>((acc, l, i) => { if (l.trim() !== '') acc.push(i); return acc; }, []);
  const n = visibleIdx.length;
  const quick = n <= 3;

  const st = useRef(ctx?.entry === 'end' ? n : 0);
  const [k, setK] = useState(st.current);
  const [eyeTop, setEyeTop] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLOListElement>(null);
  const rowRefs = useRef<(HTMLLIElement | null)[]>([]);

  const move = (to: number) => { st.current = to; setK(to); };

  useLayoutEffect(() => {
    if (!ctx) return;
    const api: ReaderCtl = {
      next: () => { if (st.current >= n) return false; move(st.current + 1); return true; },
      prev: () => { if (st.current <= 0) return false; move(st.current - 1); return true; },
      replay: () => move(0),
      set: (to) => move(Math.max(0, Math.min(n, to))),   // dipanggil AnimStage: satu titik kontrol per slide
    };
    ctx.reg.current = api;
    return () => { if (ctx.reg.current === api) ctx.reg.current = null; };
  }, [ctx?.reg, n]); // eslint-disable-line react-hooks/exhaustive-deps

  // posisi mata = tengah baris kode TAK-KOSONG yang sedang dibaca (baris pertama saat belum mulai)
  useLayoutEffect(() => {
    const place = () => {
      const box = boxRef.current;
      const row = rowRefs.current[Math.max(0, k - 1)];
      const code_ = row?.querySelector('code');
      if (!box || !row || !code_) return;
      const eyeH = parseFloat(getComputedStyle(box).getPropertyValue('--ir-eye')) || 44; // ukuran mata dari CSS (unscaled)
      setEyeTop(row.offsetTop + code_.offsetTop + code_.offsetHeight / 2 - eyeH / 2);
      // panel yang di-scroll: baris yang sedang dibaca harus tetap terlihat
      const panel = panelRef.current;
      if (panel && k > 0 && panel.scrollHeight > panel.clientHeight) {
        const rowTop = box.offsetTop + row.offsetTop;
        const rowBottom = rowTop + row.offsetHeight;
        let target: number | null = null;
        if (rowTop < panel.scrollTop + 8) target = rowTop - 8;
        else if (rowBottom > panel.scrollTop + panel.clientHeight - 8) target = rowBottom - panel.clientHeight + 8;
        if (target !== null) {
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          panel.scrollTo({top: Math.max(0, target), behavior: reduced ? 'auto' : 'smooth'});
        }
      }
    };
    place();
    // font Inter bisa selesai dimuat setelah paint pertama, dan ukuran slide bisa berubah: ukur ulang
    const ro = typeof ResizeObserver !== 'undefined' && boxRef.current ? new ResizeObserver(place) : null;
    if (ro && boxRef.current) ro.observe(boxRef.current);
    return () => ro?.disconnect();
  }, [k, maxHeight, code]);

  return (
    <div className="panel breakdown interp" ref={panelRef} style={maxHeight ? {maxHeight} : undefined}>
      <div className="panel-h">Penjelasan per baris</div>
      <ol
        className="ir-rows"
        ref={boxRef}
        data-id={id}
        style={{'--ir-dur': quick ? '.18s' : '.45s'} as React.CSSProperties}
      >
        <Eye on={k > 0} skip={k > 0 && isSkipped(rawLines[visibleIdx[k - 1]])} top={eyeTop} />
        {visibleIdx.map((rawI, i) => {
          const line = rawLines[rawI];
          return (
            <li
              key={rawI}
              ref={(el) => { rowRefs.current[i] = el; }}
              className={`ir-row${i < k ? ' is-read' : ''}${i === k - 1 ? ' is-current' : ''}`}
            >
              <code><CodeHighlight line={line} /></code>
              <span className="ir-note">
                {isSkipped(line) && <em className="ir-tag">dilewati Python</em>}
                {notes[i] ?? ''}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
