// Penyimpanan aman: localStorage di iframe sandbox tanpa allow-same-origin (mis. Orca artifacts) melempar SecurityError.
// Jatuh ke objek di memori tanpa error; di mode memori halaman terakhir tidak diingat setelah dimuat ulang.
const mem: Record<string, string> = {};
let ls: Storage | null = null;
try { ls = window.localStorage; const k = '__spi_probe'; ls.setItem(k, '1'); ls.removeItem(k); } catch { ls = null; }

export const aman = {
  memori: !ls,
  get(k: string): string | null { if (ls) { try { return ls.getItem(k); } catch { /* jatuh ke memori */ } } return k in mem ? mem[k] : null; },
  set(k: string, v: string) { if (ls) { try { ls.setItem(k, v); return; } catch { /* jatuh ke memori */ } } mem[k] = String(v); },
  remove(k: string) { if (ls) { try { ls.removeItem(k); } catch { /* abaikan */ } } delete mem[k]; },
};
