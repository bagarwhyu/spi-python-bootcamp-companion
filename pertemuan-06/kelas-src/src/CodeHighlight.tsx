// Highlighter ringan untuk cuplikan kode Python di kelas.html (tanpa CDN, tanpa library).
// Bukan parser Python penuh: komentar, string (termasuk tiga kutip lintas baris), angka, keyword,
// pemanggilan fungsi/method, dan identifier. Satu sumber untuk SEMUA tampilan kode:
// blok statis (<CodeHighlightBlock>), overlay demo langsung, dan blok kode di dalam animasi Remotion (lewat tokenizeBlock).
import React from 'react';

export const KEYWORDS = new Set([
  'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or', 'is',
  'def', 'return', 'import', 'from', 'class', 'break', 'continue', 'pass',
  'try', 'except', 'finally', 'as', 'with', 'lambda', 'True', 'False', 'None',
]);

// Urutan alternatif = prioritas: komentar, string, angka, .method(, nama(, identifier.
const TOKEN_RE = /(#.*)|("""|'''|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\d+\.?\d*)|(\.[A-Za-z_]\w*)(?=\()|([A-Za-z_]\w*)(?=\s*\()|([A-Za-z_]\w*)/g;

export type Token = {text: string; cls?: string};

/** Tokenisasi blok kode multi-baris; `"""` / `'''` boleh melintasi baris. */
export function tokenizeBlock(lines: string[]): Token[][] {
  let open: string | null = null; // delimiter tiga kutip yang sedang terbuka
  return lines.map((line) => {
    const out: Token[] = [];
    let pos = 0;
    // string tiga kutip: baca sampai delimiter penutup di baris ini, kalau tidak ada tetap terbuka
    const eatTriple = (from: number, q: string, skip: number) => {
      const end = line.indexOf(q, from + skip);
      if (end < 0) { out.push({text: line.slice(from), cls: 'tok-str'}); open = q; pos = line.length; }
      else { out.push({text: line.slice(from, end + 3), cls: 'tok-str'}); open = null; pos = end + 3; }
    };
    if (open) eatTriple(0, open, 0);
    while (pos < line.length) {
      TOKEN_RE.lastIndex = pos;
      const m = TOKEN_RE.exec(line);
      if (!m) break;
      if (m.index > pos) out.push({text: line.slice(pos, m.index)});
      const [, comment, str, num, dotCall, call, ident] = m;
      pos = m.index + m[0].length;
      if (comment) out.push({text: comment, cls: 'tok-cmt'});
      else if (str === '"""' || str === "'''") eatTriple(m.index, str, 3);
      else if (str) out.push({text: str, cls: 'tok-str'});
      else if (num) out.push({text: num, cls: 'tok-num'});
      else if (dotCall) { out.push({text: '.'}); out.push({text: dotCall.slice(1), cls: 'tok-fn'}); }
      else if (call) out.push({text: call, cls: KEYWORDS.has(call) ? 'tok-kw' : 'tok-fn'});
      else if (ident) out.push({text: ident, cls: KEYWORDS.has(ident) ? 'tok-kw' : 'tok-var'});
    }
    if (pos < line.length) out.push({text: line.slice(pos)});
    return out;
  });
}

export function tokenizeLine(line: string): Token[] {
  return tokenizeBlock([line])[0];
}

const renderTokens = (toks: Token[]) =>
  toks.map((t, i) => (t.cls ? <span key={i} className={t.cls}>{t.text}</span> : <React.Fragment key={i}>{t.text}</React.Fragment>));

/** Highlight satu baris kode (dipakai di dalam elemen inline seperti <code>). */
export const CodeHighlight: React.FC<{line: string}> = ({line}) => <>{renderTokens(tokenizeLine(line))}</>;

/** Highlight blok multi-baris. Baris dipisah '\n' polos supaya lebar mono-space identik dengan teks asli. */
export const CodeHighlightBlock: React.FC<{code: string}> = ({code}) => {
  const rows = tokenizeBlock(code.split('\n'));
  return (
    <>
      {rows.map((toks, i) => (
        <React.Fragment key={i}>
          {i > 0 && '\n'}
          {renderTokens(toks)}
        </React.Fragment>
      ))}
    </>
  );
};
