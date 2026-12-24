# Laporan build — Pertemuan 06: File Handling: Text Files & CSV

## Ringkasan per slide (19 slide fisik, footer PPTX "20/20" diabaikan sesuai instruksi)

| Slide | Judul | Jenis | Catatan |
|---|---|---|---|
| S1 | File Handling: Text Files & CSV | Cover | — |
| S2 | Ulasan dan tujuan | Statis (reveal bertahap) | Pola buka-dengan-pertanyaan dari task |
| S3 | Memory versus storage | Statis | Konsep RAM vs disk |
| S4 | Mode membuka file | Tabel statis | r/w/a/rb/wb |
| S5 | Relative path di Colab | Example statis | Adaptasi Colab: `Path.cwd()` → `/content`, catatan file sementara |
| S6 | Menulis file latihan | Example statis | `with open(..., "w", ...)` |
| S7 | Membaca kembali file | Example statis | Lanjutan S6 |
| S8 | Menambah ke file (1/2) | Kode statis (tanpa output) | Sengaja menunda hasil ke S9 |
| S9 | Menambah ke file (2/2) | **Animasi** `appendDemo` | Misconception: append berulang → duplikat |
| S10 | Struktur CSV | Konsep + contoh isi file | Bukan code lab |
| S11 | Menulis CSV terstruktur | Example statis | `csv.writer` |
| S12 | Membaca & mengonversi CSV | **Animasi** `dictReaderConvert` | Misconception: `DictReader` selalu string |
| S13 | storage.py (1/2): save_students | FileCell + Example statis | File baru, konteks Colab `%%writefile` |
| S14 | storage.py (2/2): load_students | FileCell (ringkas) + Example + **Animasi** `loadRaiseDemo` | raise pada header salah & baris invalid |
| S15 | Menguji simpan & muat (1/2) | FileCell statis (tanpa except) | Sengaja menunda ke S16 |
| S16 | Menguji simpan & muat (2/2) | Example + **Animasi** `testSaveLoadDemo` | try/except/else, jalur except di-dim (gatedDim) karena tidak diambil |
| S17 | Opsional: bytes & posisi file | Example + **Animasi** `bytesSeekTellDemo` | Badge Bonus-Opsional, seperti S15 P05 |
| S18 | Lab terpandu | Statis (reveal bertahap) | Termasuk instruksi cek file browser Colab |
| S19 | Tugas Hari 6 & exit ticket | Statis (reveal bertahap) | — |

5 animasi total (appendDemo, dictReaderConvert, loadRaiseDemo, testSaveLoadDemo, bytesSeekTellDemo) — proporsi mengikuti pola P05: slide dengan alur eksekusi bertahap/miskonsepsi dianimasikan (append vs mode w, DictReader string, raise validasi, try/except/else jalur sukses-vs-gagal, bytes/seek/tell), slide "lanjutan file"/konsep murni (S5-S8, S10, S11, S13, S15) cukup statis.

## File yang dibuat/diubah

- `pertemuan-06/kelas-src/src/main.tsx` — 19 PAGES, komponen `Example`, `FileCell`, `CodeBlock` (baru, untuk kode statis tanpa breakdown), `FileModesTable`.
- `pertemuan-06/kelas-src/src/anim/anims.tsx` — 5 komponen animasi Remotion + registry `ANIMS`.
- `pertemuan-06/kelas-src/src/anim/kit.tsx`, `InterpreterReader.tsx`, `AnimStage.tsx`, `CodeHighlight.tsx`, `LiveDemo.tsx`, `logos.ts`, `aman.ts`, `motion.ts`, `styles.css` — di-copy apa adanya dari Pertemuan 05 (sumber paling matang), tidak diubah.
- `pertemuan-06/kelas-src/kelas.html`, `vite.config.ts`, `package.json` — scaffold vite single-file build, judul disesuaikan.
- `pertemuan-06/tests/test_kelas.py`, `test_anim_sync.py` — disesuaikan untuk 19 slide & 5 animasi; `scan_overflow.py`, `test_anim_container_clip.py`, `capture_screenshots.py` dipakai apa adanya (generik, tidak hardcode referensi slide).
- `pertemuan-06/screenshots/` — 24 file (cover + frame0/frame-akhir tiap 5 animasi + 14 slide statis).
- `pertemuan-06/.gitignore` — `kelas-src/node_modules/`.

## Hasil build & test

- `npx vite build` — **sukses** (752 KB, gzip 252 KB) menghasilkan `pertemuan-06/kelas.html` single-file.
- `tests/test_kelas.py` — **OK**: 19 halaman, judul tiap halaman benar, tanpa label "demo mentor", breakdown S9 = 4 baris (tanpa entri baris kosong), tabel mode file = 4 baris, badge Bonus-Opsional tampil di S17.
- `tests/test_anim_sync.py` — **OK**: 5 animasi, lineMap & step count sesuai desain, navigasi maju/mundur serentak dengan InterpreterReader, tidak macet saat ArrowRight ditekan cepat berulang (mash test).
- `tests/test_anim_container_clip.py` — **OK, 0 clipping/overlap** di dalam `.anim-frame` untuk ke-5 animasi (termasuk caption anchor-dari-bawah).
- `tests/scan_overflow.py` — **0 slide bermasalah** (sempat 1 masalah di S14: FileCell cumulative yang terlalu panjang + Example duplikat membuat kolom kiri overflow viewport — diperbaiki dengan meringkas FileCell S14 jadi skeleton `def load_students(path): ...  (lihat breakdown lengkap di kanan)`, breakdown lengkap tetap ada di Example di bawahnya).
- Audit premature-reveal manual (vision) pada frame-0 kelima animasi (S9, S12, S14, S16, S17): tidak ada kotak/hasil animasi yang tampil sebelum ArrowRight pertama ditekan — hanya OpChip & Caption narasi awal yang memang didesain selalu terlihat (identik dengan pola P05). Panel "Output yang diharapkan" di kiri-bawah Example memang selalu statis/terlihat penuh (bukan bagian animasi) — ini pola yang sama persis dengan Pertemuan 04/05, bukan regresi baru.

## Catatan implementasi

- Konteks Colab diterapkan di S5 (cwd `/content`, catatan file sementara sampai Drive di-mount — satu kalimat saja, tanpa detail cara mount) dan S18 (cek `students.csv` lewat file browser Colab, bukan VS Code Explorer).
- S13 dan S14 (storage.py) memakai pola FileCell seperti S11/S12 P05 untuk konteks multi-cell Colab. S13 FileCell menampilkan `save_students` penuh; S14 FileCell diringkas jadi skeleton (menghindari duplikasi kode 13 baris yang sama dengan Example di bawahnya — lihat perbaikan overflow di atas).
- S8/S9 dan S15/S16 masing-masing adalah SATU contoh kode yang dipecah 2 slide untuk pacing (meniru pola S4/S5 split P05): slide pertama kode saja tanpa output ("lanjut ke slide berikutnya"), slide kedua Example lengkap (kode+breakdown+output) + animasi.
- Istilah teknis (file, path, encoding, mode, with, open, read, write, append, CSV, csv.writer, csv.DictWriter, csv.DictReader, fieldnames, header, raise, ValueError, FileNotFoundError, OSError, csv.Error, bytes, seek, tell, module, import) dibiarkan dalam Bahasa Inggris di semua 19 slide.

## Pertanyaan terbuka

Tidak ada keraguan besar soal pembagian animasi vs statis — proporsinya mengikuti pola P05 dengan baik (5 dari 19 slide, semua yang punya alur eksekusi bertahap atau miskonsepsi). Satu catatan kecil untuk Bagar: S13 dan S15 sengaja TIDAK dianimasikan (sekadar kode sekuensial tanpa cabang/miskonsepsi, seperti S6/S11 P05) — kalau ternyata peserta sering salah paham soal `save_students` MENULIS ULANG SELURUH file (bukan menambah), itu bisa jadi kandidat animasi tambahan di revisi berikutnya, tapi untuk sekarang penjelasan di panel "Konsep" dianggap cukup.
