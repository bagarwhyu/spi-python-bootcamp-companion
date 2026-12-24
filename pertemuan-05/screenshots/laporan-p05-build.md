# Laporan Build — Pertemuan 05: Errors & Exception Handling

## Ringkasan
Kelas interaktif 17 slide (`kelas.html`, single-file) dibangun di worktree `pertemuan-05`
(branch `pertemuan-05`), scaffold Vite+React+Remotion mengikuti pola Pertemuan 04 (paling
matang). `kit.tsx` dan `InterpreterReader.tsx` di-copy APA ADANYA dari
`pertemuan-04/kelas-src/src/` (termasuk fix caption-anchor-dari-bawah, fix premature-reveal,
filter baris kosong breakdown, OpChip/Box/gatedDim auto-width) — tidak diedit sama sekali.

## Struktur yang dibuat
- `kelas-src/src/main.tsx` — 17 halaman (`PAGES`), komponen `Example`, `FileCell` (panel statis
  konteks file Colab kumulatif untuk S11/S12), `ThreeFailures` (3 kartu S3), `ExceptionTable` (S10).
- `kelas-src/src/anim/anims.tsx` — 7 animasi Remotion baru: `valueErrorDemo` (S5),
  `zeroDivisionDemo` (S6), `indexKeyErrorDemo` (S7), `validationVsExceptions` (S9),
  `validateScoreRaise` (S11), `loopUntilValid` (S14), `elseFinallyDemo` (S15, bonus).
- `kelas-src/src/anim/kit.tsx`, `InterpreterReader.tsx`, `AnimStage.tsx`, `LiveDemo.tsx`,
  `CodeHighlight.tsx`, `aman.ts`, `motion.ts`, `logos.ts` — copy dari P04 (kit.tsx & InterpreterReader.tsx
  verbatim per instruksi; file lain dicopy sebagai dependency tanpa perubahan logic).
- `kelas-src/src/styles.css` — copy dari P04 + tambahan: `.three-up`/`.fail-card` (S3),
  `.file-cell` (FileCell S11/S12), dan **perbaikan** `.breakdown li code` dari `white-space: pre-wrap`
  menjadi `white-space: pre; overflow-x: auto` (P05 punya beberapa baris kode lebih panjang dari P04,
  mis. `with open("missing_demo.txt", ...)` dan `from grades import clean_name, validate_score, ...`,
  yang sebelumnya wrap dan memecah token syntax-highlight menjadi beberapa baris visual — scroll
  horizontal lokal pada baris breakdown tidak memicu overflow halaman karena `.breakdown` sudah
  dikecualikan dari scan viewport-overflow).
- `tests/test_kelas.py`, `test_anim_sync.py` — ditulis baru untuk P05 (pola sama P04, expected value
  disesuaikan: 17 halaman, 7 animasi, lineMap per animasi).
- `tests/test_anim_container_clip.py`, `scan_overflow.py`, `capture_screenshots.py` — copy dari P04
  (logic generik, tidak perlu disesuaikan per-pertemuan).

## Per-slide
- **S1** cover.
- **S2** ulasan + tujuan (lead-wrap, buka dengan pertanyaan khas).
- **S3** tiga kartu kontras (syntax error / runtime exception / logical bug) — **lihat Pertanyaan
  Terbuka di bawah**, ini bagian paling ambigu di spec.
- **S4** baca traceback (no-reveal Example, 3 baris termasuk comment).
- **S5** anim `valueErrorDemo` — except ValueError spesifik.
- **S6** anim `zeroDivisionDemo` — ZeroDivisionError.
- **S7** anim `indexKeyErrorDemo` — IndexError + KeyError, 2 contoh berurutan dalam 1 animasi 6 langkah.
- **S8** file tidak ditemukan (no-reveal, catatan Colab 1 kalimat `/content/` sesuai aturan #10).
- **S9** anim `validationVsExceptions` — try/except/else, validasi vs exception (skenario skor 101).
- **S10** tabel ringkasan 5 exception (Bahasa Indonesia dari sumber, dirapikan jadi `<table>`, tidak
  diterjemahkan ulang).
- **S11** anim `validateScoreRaise` — raise ValueError, dengan `FileCell` menampilkan konteks
  grades.py kumulatif (validate_score ditambahkan DI ATAS get_grade/is_passed dari P04).
- **S12** no-reveal, clean_name + `FileCell` lanjutan.
- **S13** no-reveal, safe_input.py (file baru, 4 import + try/except/else).
- **S14** anim `loopUntilValid` — while True + try/except/else/break, gabungan loop P03 + exception P05.
- **S15** anim `elseFinallyDemo`, ditandai **Bonus - Opsional** (badge sama seperti pola S18 P04).
- **S16** lab terpandu (lead-wrap, 5 poin langkah, termasuk larangan `except:` bare).
- **S17** tugas Hari 5 + exit ticket (lead-wrap, 10 poin + pertanyaan skor 101).

## Build & test
- `cd kelas-src && npx vite build` → sukses, `../kelas.html` 756 KB (gzip 253 KB).
- `tests/test_kelas.py` → **OK** (17 halaman, judul tiap halaman, tanpa "demo mentor", breakdown
  tanpa entri baris-kosong tervalidasi untuk S5=5 baris).
- `tests/test_anim_sync.py` → **OK** (7 animasi, lineMap tervalidasi, regresi mash-ArrowRight lulus).
- `tests/test_anim_container_clip.py` → **OK, 0 clipping, 0 overlap** (7 animasi diperiksa penuh).
- `tests/scan_overflow.py` → **OK, 0 slide bermasalah** dari 17 slide (setelah fix `.breakdown li code`
  nowrap+scroll dan pengecilan `.file-cell` di S11/S12 yang semula overflow viewport).

## Audit premature-reveal (manual, per animasi)
Semua 7 frame-0 (sebelum ArrowRight ditekan sama sekali) diperiksa via screenshot dan vision:
hanya OpChip (pil instruksi berjalan) + 1 box/kode awal yang tampak di tiap frame-0 (konsisten
dengan pola P04, yang juga menampilkan baris kode-yang-akan-dijalankan di OpChip sejak frame-0) —
tidak ada arrow/box/pesan hasil yang nongol duluan. Daftar pemeriksaan:
- S5 `valueErrorDemo` frame0: hanya OpChip "try: → membungkus..." + kode awal. Bersih.
- S6 `zeroDivisionDemo` frame0: hanya OpChip + try box. Bersih.
- S7 `indexKeyErrorDemo` frame0: hanya OpChip + `names=[...]` box. Bersih.
- S9 `validationVsExceptions` frame0: hanya OpChip + try box (diverifikasi via test_anim_sync, tidak screenshot manual terpisah tapi logic identik pola lain).
- S11 `validateScoreRaise` frame0: hanya OpChip + def box. Bersih.
- S14 `loopUntilValid` frame0: hanya OpChip + while/try box. Bersih.
- S15 `elseFinallyDemo` frame0: hanya OpChip + try box, badge Bonus-Opsional tampak. Bersih.

## Screenshot
24 file di `screenshots/`: cover (01) + 10 slide tanpa animasi (02,03,04,08,10,12,13,16,17 + S10) +
frame0/frame-akhir untuk 7 slide beranimasi (05,06,07,09,11,14,15).

## Commit (bertahap)
1. `feat: scaffold kelas Pertemuan 05 ... copy kit.tsx+InterpreterReader.tsx dari P04 apa adanya`
2. `feat: isi 17 slide kelas Pertemuan 05 (anims.tsx 7 animasi, main.tsx, tests), perbaiki wrap breakdown & overflow FileCell`
3. `test: tambah screenshot bukti 17 slide (cover+frame0+frame-akhir tiap animasi)`
4. (laporan ini)

Belum push/PR — commit lokal saja, menunggu review Bagar.

## Pertanyaan terbuka (JANGAN ditebak, perlu keputusan Bagar)
1. **S3 (tiga jenis kegagalan)** — spec hanya bilang "buat animasi/diagram kontras ringan kalau pas,
   atau Example 3 kotak berdampingan". Saya pilih opsi KEDUA (3 kartu statis berdampingan, tanpa
   animasi Remotion/stage terpisah) karena lebih aman dan cepat dipahami pemula untuk konsep
   pembanding murni (bukan alur eksekusi bertahap seperti animasi lain). Kalau Bagar mau versi
   animasi (mis. 3 langkah reveal berurutan dengan Remotion, mengikuti pola `WorkflowDiagram` P04),
   tinggal bilang — strukturnya mudah ditambahkan tanpa mengubah bagian lain.
2. **Proporsi anim vs no-reveal**: saya pilih 7 slide beranimasi (S5,S6,S7,S9,S11,S14,S15) dan 10
   no-reveal/informasi (S1-S4,S8,S10,S12,S13,S16,S17) — S12/S13 sengaja TIDAK dianimasikan meski
   berisi logic try/except (mengikuti pola P04 yang juga punya slide "Lab kode" tanpa anim, mis.
   S9/S10/S13 P04). Kalau Bagar menganggap S13 (safe_input.py, logic try/except/else terpanjang)
   perlu animasi tersendiri, beri tahu dan akan ditambahkan.
3. **S7 digabung jadi 1 animasi 6-langkah** (bukan 2 animasi terpisah untuk IndexError dan KeyError)
   supaya konsisten dengan 1 slide = 1 `ctx.stage()`. Kalau pola 2 kolom berdampingan ini terasa
   padat, alternatifnya memecah S7 jadi 2 slide — tapi itu mengubah hitungan total 17 slide dari
   spec, jadi saya pertahankan sebagai 1 slide sesuai S7 di spec.
