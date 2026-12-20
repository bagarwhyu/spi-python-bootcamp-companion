# Laporan Review Animasi Visual — Pertemuan 03 (kelas.html)

Review sistematis semua 12 halaman beranimasi (S3, S4, S5, S6, S7, S8, S9, S10-S11, S12, S13, S14, S15),
termasuk yang TIDAK disentuh di revisi 19 poin sebelumnya, untuk mencari: (1) elemen yang muncul lebih
awal dari step yang seharusnya (premature reveal), (2) collision/overlap elemen, (3) desinkron
timeline animasi vs breakdown kode.

Metode: baca penuh `kelas-src/src/anim/anims.tsx` (633 baris, semua 12 komponen) untuk audit logika
opacity/reveal per elemen, lalu verifikasi tiap temuan dengan screenshot nyata di browser
(`window.__kelas.goto(n)` + `ArrowRight` per step, viewport 1920x1080), dibandingkan sebelum/sesudah fix.

## Ringkasan
- **4 bug premature-reveal ditemukan dan DIPERBAIKI** (root cause jelas, fix lokal/aman): S4, S5, S6, S7.
- **0 bug collision/overlap material ditemukan** pada pemeriksaan S3, S8, S9, S10-S11, S12, S13, S14, S15
  (termasuk saat step akhir/transisi penuh).
- **0 bug desinkron timeline vs lineMap ditemukan** — `test_anim_sync.py` (yang menguji tepat ini: setiap
  ArrowRight = satu baris breakdown + animasi melompat ke `lineMap` yang sama, untuk ke-12 animasi) tetap
  **PASS** sebelum dan sesudah semua fix di laporan ini.
- Build + semua test Playwright **PASS** pada build akhir (lihat bagian Verifikasi).
- Tidak ada pertanyaan terbuka baru dari sweep ini. S17 (bug panel macet, `.no-reveal`) TIDAK disentuh
  sesuai instruksi (masih menunggu jawaban Bagar dari laporan sebelumnya).

---

## Temuan 1 — S5 (halaman 5, `IfElifElse`): 2 dari 4 kotak tangga elif muncul sebelum step manapun ditekan

**Lokasi:** `kelas-src/src/anim/anims.tsx` baris ~137 (sebelum fix).
**Deskripsi spesifik:** Kotak "score >= 90 ?" dan "score >= 80 ?" (indeks 0 dan 1) selalu `opacity: 1`
sejak frame 0 (`Math.max(tst, i <= 1 ? 1 : tst)`), SEMENTARA kotak "score >= 70 ?" dan "else:" (indeks 2
dan 3) baru fade-in lewat `tst` di waktu stepnya sendiri. Akibatnya: begitu slide dibuka (Langkah 0/10,
belum ada panah ditekan sama sekali), pengguna sudah melihat SETENGAH tangga elif (2 dari 4 kotak)
tercetak penuh, sementara 2 kotak sisanya benar-benar tidak ada — persis pola "elemen muncul padahal step
belum ditekan" yang dilaporkan Bagar.
**Root cause:** ekspresi opacity tidak konsisten antar index kotak (`i <= 1 ? 1 : tst` hardcode untuk 2
kotak pertama saja).
**Fix:** opacity kotak disamakan untuk SEMUA index (`1 - dim * 0.55`) — seluruh 4 kotak tangga elif
sekarang tampil sebagai struktur statis sejak frame 0 (konsisten dengan pola di `WhileBasic`/`Accumulate`
yang sudah benar), sementara label `→ True`/`→ False` dan highlight pemenang tetap progresif sesuai step
(`checked`, `winT` tidak diubah).
**Bukti:**
- SEBELUM: `screenshots/p03-review-animasi/S5-ifElifElse-BEFORE-frame0-only2of4rungs.png`
- SESUDAH: `screenshots/p03-review-animasi/S5-ifElifElse-AFTER-frame0-all4rungs.png`

## Temuan 2 — S4 (halaman 4, `IfElse`): teks diamond "score >= 75 ?" melayang tanpa bentuknya

**Lokasi:** baris ~89 (sebelum fix).
**Deskripsi spesifik:** Bentuk diamond (polygon) diberi `opacity={diaT}` (fade-in bertahap), tapi `<text>`
"score >= 75 ?" DI DALAM svg yang sama sama sekali tidak diberi opacity — selalu tampil penuh sejak
frame 0. Hasilnya: sebelum step yang memunculkan diamond ditekan, teks pertanyaan sudah terlihat
melayang di kanvas kosong tanpa bentuk diamond di belakangnya (dikonfirmasi lewat zoom crop:
tidak ada border/fill apa pun di sekitar teks).
**Root cause:** elemen `<text>` lupa diberi binding opacity yang sama dengan `<polygon>` saudaranya.
**Fix:** tambah `opacity={diaT}` pada elemen `<text>` sehingga teks dan bentuk diamond fade-in bersamaan.
**Bukti:**
- SEBELUM: `screenshots/p03-review-animasi/S4-ifElse-BEFORE-frame0-floating-text.png`
- SESUDAH: `screenshots/p03-review-animasi/S4-ifElse-AFTER-frame0-diamond-fixed.png`

## Temuan 3 — S7 (halaman 7, `InputDemo`): bug identik dengan Temuan 2 (diamond "score >= 75 ?")

**Lokasi:** baris ~238-240 (sebelum fix).
**Deskripsi spesifik:** Sama persis dengan Temuan 2: `<svg>` pembungkus tidak punya opacity, `<polygon>`
diberi `opacity={p(f,70,90)}` langsung, tapi `<text>` "score >= 75 ?" di dalamnya tidak diberi opacity
sama sekali — tampil permanen sejak frame 0 sebelum diamond-nya sendiri muncul.
**Fix:** opacity dipindah ke level `<svg>` pembungkus (`style={{..., opacity: p(f, 70, 90)}}`), sehingga
polygon DAN text fade-in bersamaan sebagai satu kesatuan — pola ini lebih aman untuk mencegah bug yang
sama terulang di elemen svg lain yang mungkin ditambahkan nanti.
**Bukti:** `screenshots/p03-review-animasi/S7-inputDemo-AFTER-frame0-diamond-fixed.png` (before tidak
disimpan terpisah karena pola buktinya identik dengan Temuan 2 — untuk menghindari bolak-balik
build/revert yang bisa mengganggu test Playwright lain yang berjalan paralel di sesi yang sama).

## Temuan 4 — S6 (halaman 6, `NumberLineGrades`): garis batas (tick mark) tampil samar sebelum stepnya

**Lokasi:** baris ~185 (sebelum fix).
**Deskripsi spesifik:** Opacity tick mark garis batas (ambang 70/75/80/90) diberi `Math.max(0.5, boundAt(i))`
— artinya SELALU minimal 50% terlihat sejak frame 0, padahal `boundAt(i)` sendiri didesain progresif per
ambang (muncul satu-satu seiring Caption membahas "ambang 70", "ambang 75", dst). Dikonfirmasi lewat
screenshot zoom: 4 garis vertikal tipis abu-abu sudah terlihat di Langkah 0/5 (sebelum panah ditekan sama
sekali), padahal baseline garis bilangan dan label zona (yang sama-sama digerbang oleh `zonesT`) masih
sepenuhnya kosong — inkonsistensi ini membuat tampilan terlihat "setengah termuat"/aneh.
**Fix:** hapus floor `Math.max(0.5, ...)`, opacity murni `boundAt(i)` (0 di awal, progresif ke 1 sesuai
step masing-masing ambang).
**Bukti:**
- SEBELUM: `screenshots/p03-review-animasi/S6-numberLine-BEFORE-frame0-faint-ticks.png`
- SESUDAH: `screenshots/p03-review-animasi/S6-numberLine-AFTER-frame0-ticks-fixed.png`

---

## Slide yang diperiksa dan TIDAK ditemukan masalah (frame 0 + step kunci/akhir)

- **S3** (`ThreeControls`) — diperiksa ulang pasca-fix revisi sebelumnya (garis sequence lurus, panah
  iterasi ke bawah): tetap bersih, tidak ada elemen prematur, Caption tidak tumpang tindih dengan
  diagram manapun.
- **S8** (`ForRange`) — 5 kotak placeholder nilai memang tampil redup (opacity 0.6) sejak awal, ini
  pola terstruktur yang konsisten dengan S13/S12 (bukan bug — tidak ada ANGKA yang bocor sebelum
  waktunya, hanya outline kosong).
- **S9** (`ForListDict`) — diverifikasi: tiga kartu siswa (Andi/Budi/Citra) sama sekali tidak tampil di
  frame 0, lalu muncul bersamaan tepat di Langkah 1 ("list dibuka") tanpa overlap maupun kursor
  prematur.
- **S10-S11** (`TallyTrace`) — baris tabel telusur "Awal" memang statis sejak frame 0 (ini representasi
  "kondisi sebelum loop mulai", bukan prematur — nilainya benar untuk Langkah 0), kotak skor & counter
  passed baru muncul di Langkah 1 tanpa overlap dengan tabel di bawahnya.
- **S12** (`Accumulate`) — bersih; kotak skor/total tidak tampil sebelum setup step, placeholder
  "No scores" dibiarkan redup permanen (0.45 opacity) sebagai desain konsisten (showing the untaken
  branch), bukan bug.
- **S13** (`WhileBasic`) — diverifikasi sampai step terakhir (attempt 4 + ikon gembok merah): 4 kotak
  rapi sejajar tanpa saling timpa, ikon Lock tidak menimpa kotak lain.
- **S14** (`WhileMenu`) — lingkaran dekoratif sudah dihapus di revisi sebelumnya; diverifikasi ulang,
  layout tetap rapi tanpa elemen bocor.
- **S15** (`BreakContinue`) — kode & animasi 2-loop baru dari revisi sebelumnya diverifikasi ulang:
  label "Loop 2 · break" & rail-nya memang tampil redup (0.28 opacity, bukan 0) sebelum round 2 mulai —
  pola dim-tapi-terlihat ini konsisten dengan S13, BUKAN bug (tidak ada angka/hasil yang bocor, hanya
  kerangka track redup).

Audit kode (bukan hanya visual) juga dilakukan untuk seluruh pola `<text>` SVG tanpa opacity dan semua
pemakaian `Math.max(0.X, ...)` sebagai pencarian sistematis bug sejenis Temuan 2/3/4 — tidak ditemukan
instansi lain selain yang sudah diperbaiki (dicek dengan `search_files` pattern `<text ` dan
`Math.max\(0` di seluruh `anims.tsx`).

---

## Verifikasi
```
cd kelas-src && npx vite build       → ✓ built, tidak ada error
tests/test_kelas.py                  → PASS
tests/test_interpreter.py            → PASS ("INTERPRETER TEST OK")
tests/test_responsif.py              → PASS
tests/test_anim_sync.py              → PASS ("ANIM SYNC + MASH TEST OK") — termasuk setelah SEMUA fix
                                         animasi di laporan ini; test ini secara spesifik memvalidasi
                                         sinkronisasi step animasi vs lineMap breakdown untuk ke-12
                                         animasi, jadi temuan 1-4 di atas TIDAK merusak sinkronisasi yang
                                         sudah diverifikasi test ini.
tests/scan_overflow.py               → PASS, SLIDES BERMASALAH: 0 (run kedua; run pertama sempat
                                         menunjukkan 1 slide bermasalah secara transient/flaky akibat
                                         kontensi dengan test_anim_sync.py yang berjalan paralel di
                                         background pada saat yang sama — direproduksi ulang segera
                                         setelah test_anim_sync.py selesai dan hasilnya bersih/stabil,
                                         bukan regresi nyata dari perubahan di laporan ini)
```

## File yang diubah
- `kelas-src/src/anim/anims.tsx` (4 fix: `IfElifElse` baris opacity kotak, `IfElse` opacity text diamond,
  `InputDemo` opacity svg wrapper, `NumberLineGrades` opacity tick mark boundary)

## Screenshot bukti (permanen)
Folder: `screenshots/p03-review-animasi/`
- `S4-ifElse-BEFORE-frame0-floating-text.png`
- `S4-ifElse-AFTER-frame0-diamond-fixed.png`
- `S5-ifElifElse-BEFORE-frame0-only2of4rungs.png`
- `S5-ifElifElse-AFTER-frame0-all4rungs.png`
- `S6-numberLine-BEFORE-frame0-faint-ticks.png`
- `S6-numberLine-AFTER-frame0-ticks-fixed.png`
- `S7-inputDemo-AFTER-frame0-diamond-fixed.png`

## Pertanyaan terbuka
Tidak ada pertanyaan terbuka baru dari sweep ini — semua 4 temuan jelas root-cause-nya dan fix-nya lokal/
aman, sudah dikerjakan langsung. Pertanyaan terbuka dari laporan sebelumnya (S17 bug panel macet via
mekanisme reveal) masih berlaku dan belum dijawab Bagar — S17 sengaja TIDAK disentuh di sweep ini sesuai
instruksi eksplisit untuk menunggu jawaban dulu.
