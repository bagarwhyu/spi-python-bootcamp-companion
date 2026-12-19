// Soft syntax highlighter untuk cuplikan kode Python di kelas.html.
// Bukan parser Python lengkap — cukup pola umum yang dipakai di materi P02:
// komentar, string literal, angka, keyword, dan pemanggilan fungsi/method.
// Dipakai di breakdown statis (<CodeHighlight>) dan di overlay demo langsung yang bisa diedit.
import React from 'react';

const KEYWORDS = new Set([
  'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or', 'is',
  'def', 'return', 'import', 'from', 'class', 'break', 'continue', 'pass',
  'try', 'except', 'finally', 'as', 'with', 'lambda', 'True', 'False', 'None',
]);

// Urutan alternatif menentukan prioritas pencocokan pada posisi yang sama:
// komentar / string / angka diutamakan, lalu nama.method(, lalu nama(, lalu identifier biasa.
const TOKEN_RE = /(#.*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\d+\.?\d*)|(\.[A-Za-z_]\w*)(?=\()|([A-Za-z_]\w*)(?=\s*\()|([A-Za-z_]\w*)/g;

type Token = {text: string; cls?: string};

function tokenizeLine(line: string): Token[] {
  const out: Token[] = [];
  let last = 0;
  TOKEN_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TOKEN_RE.exec(line))) {
    if (m.index > last) out.push({text: line.slice(last, m.index)});
    const [, comment, str, num, dotCall, call, ident] = m;
    if (comment) out.push({text: comment, cls: 'tok-cmt'});
    else if (str) out.push({text: str, cls: 'tok-str'});
    else if (num) out.push({text: num, cls: 'tok-num'});
    else if (dotCall) { out.push({text: '.'}); out.push({text: dotCall.slice(1), cls: 'tok-fn'}); }
    else if (call) out.push({text: call, cls: KEYWORDS.has(call) ? 'tok-kw' : 'tok-fn'});
    else if (ident) out.push({text: ident, cls: KEYWORDS.has(ident) ? 'tok-kw' : 'tok-var'});
    last = TOKEN_RE.lastIndex;
  }
  if (last < line.length) out.push({text: line.slice(last)});
  return out;
}

/** Highlight satu baris kode. Dipakai di dalam elemen inline seperti <code>. */
export const CodeHighlight: React.FC<{line: string}> = ({line}) => (
  <>
    {tokenizeLine(line).map((t, i) => (t.cls ? <span key={i} className={t.cls}>{t.text}</span> : <React.Fragment key={i}>{t.text}</React.Fragment>))}
  </>
);

/** Highlight blok kode multi-baris (dipakai sebagai overlay di belakang textarea yang bisa diedit). */
export const CodeHighlightBlock: React.FC<{code: string}> = ({code}) => (
  <>
    {code.split('\n').map((line, i) => (
      <React.Fragment key={i}>
        {i > 0 && '\n'}
        <CodeHighlight line={line} />
      </React.Fragment>
    ))}
  </>
);
