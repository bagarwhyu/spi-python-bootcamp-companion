# Laporan build — Pertemuan 04: Functions & Parameters

Worktree: `pertemuan-04` (branch `pertemuan-04`, child dari `main` repo spi-bootcamp).
Struktur mengikuti pola Pertemuan 03 persis: `kelas-src/` (Vite + React 19 + Remotion, build single-file ke `kelas.html`), 18 slide dinavigasi dengan panah kanan/kiri, satu titik kontrol per slide (`AnimStage` menggerakkan InterpreterReader + animasi Remotion bersamaan).

## Ringkasan per slide

| # | Ref | Judul | Anim | Catatan |
|---|-----|-------|------|---------|
| 1 | S1 | Functions & Parameters (cover) | - | Cover standar, hint navigasi |
| 2 | S2 | Ulasan dan tujuan | - | Pola tanya-dulu sesuai arahan Bagar |
| 3 | S3 | Mendefinisikan dan memanggil function | `defineCall` | def vs call, 2x panggilan |
| 4 | S4 | Parameter dan argument | `paramArg` | slot vs nilai nyata |
| 5 | S5 | Mengembalikan nilai dengan return | `returnValue` | return menghentikan + membawa nilai |
| 6 | S6 | print bukan return | `printVsReturn` | miskonsepsi utama: None implisit |
| 7 | S7 | Alur kerja sebuah function | `workflowDiagram` | konsep input→proses→output, tanpa kode |
| 8 | S8 | Membuat grades.py (1/2): get_grade | `getGrade` | tangga if/elif/else, trace score=85 |
| 9 | S9 | Membuat grades.py (2/2): is_passed | - | statis, Example tanpa anim |
| 10 | S10 | Memanggil function dari file lain (Google Colab) | - | **Adaptasi konteks Colab** (bukan VS Code): dua panel `%%writefile` berdampingan, bukan file-tree |
| 11 | S11 | Default argument dan keyword argument | `defaultKwArg` | default value vs override keyword |
| 12 | S12 | Scope: ke mana variabel terlihat | `scopeDemo` | miskonsepsi utama: NameError di luar function |
| 13 | S13 | Docstring dan tanggung jawab yang fokus | - | statis, `.__doc__` |
| 14 | S14 | Laporan modular (1/2): show_result | `modularReport` | memanggil get_grade+is_passed, trace Andi/85 |
| 15 | S15 | Laporan modular (2/2): data kedua | - | statis, lanjutan Budi/70 + catatan conditional expression |
| 16 | S16 | Menguji function dengan assert | `assertDemo` | 4 assert + print lulus |
| 17 | S17 | Lab terpandu dan tugas Hari 4 | - | 10 poin tugas + exit ticket |
| 18 | S18 | Ekstensi opsional: rekursi | `recursionCountdown` | **badge Bonus · Opsional**, base case + call stack |

11 animasi Remotion dibangun dari nol (pola `kit.tsx` persis dari P03, termasuk `OpChip` auto-width, `Box` autoWidth, `gatedDim`, `SETUP_BOX_*`).

## Aturan wajib — status penerapan

1. **Istilah teknis tidak diterjemahkan**: function, parameter, argument, return, scope, docstring, assert, default/keyword argument, import, module, recursion, base case dibiarkan apa adanya di semua 18 slide; penjelasan di sekitarnya ditulis ulang dengan bahasa percakapan (bukan translate literal dari PPTX).
2. **Tanpa label "demo mentor"**: `LiveDemo.tsx` diubah dari `"Kode Python · demo mentor"` menjadi `"Kode Python"`. Diverifikasi otomatis lewat `test_kelas.py` (loop 18 slide, assert `'demo mentor' not in ...`).
3. **Baris kosong tidak dapat entri breakdown sendiri**: `InterpreterReader.tsx` diubah (berbeda dari P03) — menyaring baris kosong (`visibleIdx`) sebelum dirender sebagai `<li>` dan sebelum dihitung sebagai langkah; baris kosong tetap tampil di blok kode kiri (untuk kerapian visual) tapi sama sekali tidak muncul sebagai baris/entri di panel "Penjelasan per baris". Diverifikasi jumlah `.breakdown li` di S3 (4, dari 5 baris mentah dgn 1 blank) dan S6 (8, dari 10 baris mentah dgn 2 blank).
4. **OpChip/Box/gatedDim/SETUP_BOX_\* dipakai konsisten**: semua animasi memakai `kit.tsx` yang di-copy langsung dari P03 (tidak ditulis ulang), pola pil hasil + kotak value dan placeholder cabang-tidak-diambil (mis. S8 elif70/else dimmed) pakai `gatedDim`/`Box tone="muted"`, tanpa koordinat pixel hardcode per slide baru.
5. **Audit premature-reveal**: dilakukan untuk ke-11 animasi lewat screenshot frame-0 (`screenshots/NN-SX-frame0.png`) sebelum ArrowRight ditekan sama sekali. Ditemukan 1 bug saat audit: `assertDemo` (S16) menampilkan ke-4 kartu assert (placeholder "…") sejak frame 0 — diperbaiki dengan menggerbang opacity kartu per `pOut(f, start_frame, ...)` sehingga setiap kartu baru muncul tepat saat langkahnya dimulai. Diverifikasi ulang dengan screenshot baru, sekarang bersih.
6. **Commit bertahap**: 3 commit di branch `pertemuan-04` — (1) scaffold awal 18 slide, (2) test suite + perbaikan overflow S10 & lineMap assertDemo, (3) perbaikan premature-reveal S16 + screenshot bukti. Belum push/PR (sesuai instruksi, commit lokal saja).
7. **Skema Interpreter Membaca**: dipakai persis seperti P01-03 (ikon mata, highlight baris, catatan per baris), hanya ditambah penyaringan baris kosong (lihat poin 3).
8. **Footer & brand**: footer "SPI Python Bootcamp" + `SN - NN/18` dipertahankan dari P03; `styles.css` di-copy dari P03 lalu ditambah aturan khusus P04 (panel dua-sel Colab, badge bonus/opsional) tanpa mengubah styling dasar.

## Hasil build & test

- `cd kelas-src && npx vite build` → sukses, `kelas.html` 761 KB (gzip 255 KB), 1 file tunggal.
- `python3 tests/test_kelas.py` → **OK** (18 halaman, ref S1-S18, judul tiap halaman, breakdown S3=4/S6=8 baris tanpa entri baris-kosong, badge bonus S18, tanpa label "demo mentor" di semua slide).
- `python3 tests/test_anim_sync.py` → **OK** (ke-11 animasi: hitungan langkah = hitungan baris non-kosong, lineMap selaras, mundur/maju serentak, replay tidak macet/bocor partikel saat ArrowRight ditekan cepat berulang, termasuk kasus S18 sebagai slide terakhir).
- `python3 tests/scan_overflow.py` → **0 slide bermasalah** (tidak ada overflow, token highlight tidak terpecah baris, tidak ada horizontal-scroll). Ditemukan 1 overflow di S10 (panel dua-cell Colab terlalu tinggi) saat audit pertama — sudah diperbaiki (font/padding diperkecil).

## Daftar screenshot bukti (`screenshots/`)

- `01-S1.png` — cover.
- `02-S2.png` (frame0, blok disembunyikan) + `02-S2-revealed.png` (2 blok tampil).
- `03..08, 11, 12, 14, 16, 18` — pasangan `-frame0.png` (sebelum ArrowRight ditekan sama sekali) dan `-frame-akhir.png` (setelah semua langkah) untuk tiap slide beranimasi.
- `09-S9.png`, `10-S10.png`, `13-S13.png`, `15-S15.png` — slide statis (Example tanpa anim / panel Colab), tampil penuh tanpa reveal (pakai `.no-reveal`).
- `17-S17.png` (frame0) + `17-S17-revealed.png` (daftar tugas penuh).

Total 29 (+1 tambahan S2-revealed) screenshot.

## Pertanyaan terbuka / keputusan yang diambil sendiri (mohon konfirmasi Bagar)

1. **S10 visualisasi dua-cell Colab**: dibangun sebagai dua panel statis bergaya kode (bukan Remotion/animasi langkah), karena isinya adalah "salin kode ke dua sel" — tidak ada urutan eksekusi bertahap yang perlu ditelusuri baris-per-baris seperti slide lain. Kalau Bagar mau versi beranimasi (mis. panah dari Cell 1 ke Cell 2 menunjukkan proses `%%writefile` → `import`), saya bisa tambahkan sebagai animasi ke-12.
2. **S8/S9 dan S14/S15 dipisah jadi slide sendiri-sendiri** (bukan digabung seperti pola `S10-S11` di P03), karena task menyebut keduanya eksplisit sebagai slide (1/2) dan (2/2) terpisah mengikuti urutan asli PPTX. Hasilnya tetap 18 halaman seperti PPTX asli (tidak menambah slide bonus seperti `S8-list` di P03).
3. **S13 (docstring) dan S9/S15 tidak diberi animasi Remotion** — dianggap cukup sederhana untuk ditangani lewat Example + breakdown statis saja, konsisten dengan pola P03 untuk slide non-miskonsepsi yang sederhana. Total 11 animasi dibangun (vs 12 di P03) karena S9/S15 adalah slide "lanjutan" pendek yang memang tidak butuh animasi baru.

## Yang belum dilakukan (di luar scope task ini)

- Belum push ke GitHub / belum buat PR (sesuai instruksi task, commit lokal saja).
- Belum menjalankan Pyodide live-demo end-to-end (perlu koneksi internet runtime nyata di browser pengguna; textarea+Run button sudah ada dan memakai komponen yang sama persis dengan P01-03 yang sudah terbukti jalan).

## Addendum — perbaikan bug "semua animasi terpotong" (laporan Bagar)

**Root cause pasti**: komponen `Caption` di `kit.tsx` (dipakai bersama oleh SEMUA animasi) memposisikan diri dengan `top: y` tetap (`y={960}` di-pass dari tiap animasi di `anims.tsx`), hanya 10 px dari tepi bawah area konten (900 px tinggi di dalam komposisi 1080 px yang di-crop `overflow:hidden` oleh `.anim-frame`). Caption di P04 berisi kalimat penjelasan panjang (bukan 1 baris pendek seperti P01-03) yang WAJIB wrap ke 2-3 baris — tinggi rendernya jadi 140-190 px, jauh melebihi sisa ruang 10-110 px yang tersedia, sehingga baris terakhir terpotong oleh `.anim-frame{overflow:hidden}`.

**Scope sebenarnya (diverifikasi, bukan diasumsikan dari 3 contoh Bagar)**: ke-SEMUA 11 animasi kena, di SEMUA langkah (0 sampai langkah terakhir) — dibuktikan dengan scan otomatis seluruh step tiap animasi via DOM, bukan cuma 3 slide yang dicek manual.

**Perbaikan sistematis** (di komponen bersama, bukan tambal per-slide):
- `Caption` di `kit.tsx` diubah dari `top: y` (fixed, mepet ke bawah) menjadi `bottom` (anchor dari bawah area konten), sehingga caption tumbuh ke ATAS saat teks panjang/wrap, tidak pernah lagi menembus tepi bawah container berapa pun jumlah barisnya. Font diperkecil 32→28, line-height dirapatkan, supaya makin jarang wrap ke banyak baris.
- 11 pemanggilan `<Caption t={1} y={960}>` di `anims.tsx` diseragamkan jadi `<Caption t={1}>` (pakai default baru), tidak ada lagi posisi hardcode per-slide.
- 3 animasi (`defineCall`/S3, `returnValue`/S5, `workflowDiagram`/S7) punya elemen lain (box hasil/print) yang sebelumnya diposisikan terlalu dekat ke tepi bawah juga — dikompres ulang tata letaknya (dipindah ke atas, box lebih ringkas) supaya tidak bentrok dengan Caption yang sekarang tumbuh dari bawah.

**Perbaikan metode verifikasi** (supaya bug sejenis tidak lolos lagi): `scan_overflow.py` lama hanya membandingkan posisi elemen terhadap `window.innerHeight` (tepi viewport browser) — caption yang terklip oleh container `.anim-frame` di tengah halaman TIDAK terdeteksi karena posisi absolutnya di halaman masih jauh di atas tepi viewport. Ditambahkan `tests/test_anim_container_clip.py`: untuk SETIAP langkah SETIAP animasi, membandingkan rect semua elemen di dalam `.anim-frame` terhadap rect `.anim-frame` itu SENDIRI (bukan viewport), plus pengecekan overlap caption-vs-elemen-lain. Test ini dijalankan sebagai bagian dari suite dan lulus (11 animasi diperiksa penuh, 0 clipping, 0 overlap).

**Bukti sebelum/sesudah**: `screenshots/fix-caption-clip/{S3,S4,S5,S6,S7,S12,S18}-before.png` (3 contoh Bagar: S4/S7/S12, plus S3/S5/S6/S18 — sebagian hanya -after karena ditemukan via scan otomatis, bukan reproduksi manual sebelum fix) dan pasangan `-after.png` untuk semua tujuh.

**Hasil re-test setelah fix**: `test_kelas.py`, `test_anim_sync.py`, `scan_overflow.py` (0 slide bermasalah) tetap lulus; `test_anim_container_clip.py` (baru) lulus 0 clipping/0 overlap di ke-11 animasi.
