// Menjalankan validasiEvent dari sheets/Code.gs ASLI atas payload yang dibaca dari stdin (JSON array kiriman POST).
// Keluaran JSON: {total, diterima, ditolak:[pesan...]}. Dipakai tests/test_sandbox.py.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const SRC = readFileSync(new URL('../sheets/Code.gs', import.meta.url), 'utf8');
const ctx = {}; vm.createContext(ctx); vm.runInContext(SRC, ctx);
const posts = JSON.parse(readFileSync(0, 'utf8'));
let total = 0, diterima = 0; const ditolak = [];
for (const p of posts) {
  const r = ctx.parseKiriman(JSON.stringify(p), '');
  const n = (p.events || [p]).length; total += n;
  if (!r.ok) { ditolak.push(r.error); continue; }
  diterima += r.events.length; ditolak.push(...r.ditolak);
}
console.log(JSON.stringify({ total, diterima, ditolak }));
