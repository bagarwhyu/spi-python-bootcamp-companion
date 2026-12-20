// Demo live code untuk mentor (S13, S16): kode bisa diedit lalu dijalankan di browser lewat Pyodide.
import React, {useRef, useState} from 'react';
import {CodeHighlightBlock} from './CodeHighlight';

// Batas baris yang langsung terlihat tanpa scroll; textarea & overlay keduanya scroll bareng lewat onScroll.
const MAX_VISIBLE_ROWS = 11;

const PY_INDEX = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
let pyPromise: Promise<any> | null = null;
function loadPy(): Promise<any> {
  if (pyPromise) return pyPromise;
  pyPromise = new Promise<void>((res, rej) => {
    if ((window as any).loadPyodide) return res();
    const s = document.createElement('script');
    s.src = PY_INDEX + 'pyodide.js';
    s.onload = () => res();
    s.onerror = () => rej(new Error('pyodide.js gagal diunduh'));
    document.head.appendChild(s);
  })
    .then(() => (window as any).loadPyodide({indexURL: PY_INDEX}))
    .then((py: any) => {
      py.runPython(`
import sys, io, json, traceback
def _no_input(prompt=''):
    # Demo browser tidak punya stdin interaktif; tanpa ini input() memicu
    # OSError: [Errno 29] I/O error (atau memanggil window.prompt sinkron
    # yang MEMBEKUKAN tab). Raise EOFError bersih agar tertangkap & ditampilkan.
    raise EOFError('input() tidak didukung pada demo browser ini -- lihat panel "Output yang diharapkan".')
def run_code(src):
    out = io.StringIO(); old = (sys.stdout, sys.stderr); sys.stdout = sys.stderr = out; err = None
    try:
        exec(compile(src, "<kode>", "exec"), {"__name__": "__main__", "input": _no_input})
    except SyntaxError as e:
        err = {"type": type(e).__name__, "msg": str(e.msg), "line": e.lineno}
    except BaseException as e:
        line = None
        for fr in traceback.extract_tb(e.__traceback__):
            if fr.filename == "<kode>": line = fr.lineno
        err = {"type": type(e).__name__, "msg": str(e), "line": line}
    finally:
        sys.stdout, sys.stderr = old
    return json.dumps({"out": out.getvalue(), "err": err})
`);
      return py;
    })
    .catch((e) => { pyPromise = null; throw e; });
  return pyPromise;
}

type Res = {out: string; err: null | {type: string; msg: string; line: number | null}};

export const LiveDemo: React.FC<{id: string; code: string}> = ({id, code}) => {
  const [src, setSrc] = useState(code);
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'fail'>('idle');
  const [res, setRes] = useState<Res | null>(null);
  const overlayRef = useRef<HTMLPreElement>(null);
  const run = async () => {
    setState('loading');
    try {
      const py = await loadPy();
      setRes(JSON.parse(py.globals.get('run_code')(src)));
      setState('done');
    } catch {
      setState('fail');
    }
  };
  const syncScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    const ov = overlayRef.current;
    if (ov) { ov.scrollTop = e.currentTarget.scrollTop; ov.scrollLeft = e.currentTarget.scrollLeft; }
  };
  return (
    <div className="demo" data-demo={id}>
      <div className="demo-h">Kode Python · demo mentor</div>
      <div className="code-surface">
        <pre ref={overlayRef} className="code-ov" aria-hidden="true"><CodeHighlightBlock code={src} /></pre>
        <textarea
          className="code-ta"
          aria-label="Kode Python yang bisa diedit"
          spellCheck={false}
          value={src}
          rows={Math.min(src.split('\n').length + 1, MAX_VISIBLE_ROWS)}
          onChange={(e) => setSrc(e.target.value)}
          onScroll={syncScroll}
          onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); } }}
        />
      </div>
      <div className="demo-bar">
        <button type="button" className="btn primary" onClick={run} disabled={state === 'loading'}>{state === 'loading' ? 'Menjalankan…' : 'Run'}</button>
        <button type="button" className="btn ghost" onClick={() => { setSrc(code); setRes(null); setState('idle'); }}>Kode awal</button>
        <span className="kb">Ctrl/⌘ + Enter</span>
      </div>
      <div className="demo-out" aria-live="polite">
        {state === 'loading' && !res && <p className="msg">Memuat Python di browser… Run pertama butuh beberapa detik dan koneksi internet.</p>}
        {state === 'fail' && <p className="msg bad" role="alert">Python tidak bisa dimuat (butuh internet untuk mengunduh Pyodide). Tunjukkan output di panel kanan.</p>}
        {res && (
          <>
            <pre data-testid={`out-${id}`}>{res.out ? res.out.replace(/\n$/, '') : '(tidak ada output)'}</pre>
            {res.err && <p className="msg bad">{res.err.line ? `Baris ${res.err.line} · ` : ''}{res.err.type}: {res.err.msg}</p>}
          </>
        )}
      </div>
    </div>
  );
};
