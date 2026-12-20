# Laporan Review 3 — Refactor Sistematis (bukan tambal per-titik)

## Pendekatan yang dipakai

Fix minggu lalu (review2) menambal koordinat S4/S5/S12 satu per satu dengan angka
pixel hardcode. Bagar benar: itu hanya menutup titik yang dilaporkan, bukan akar
polanya — pola yang sama ("pill + kotak value" dan "placeholder cabang tak
diambil") dipakai berulang di banyak slide lain dengan koordinat masing-masing
sendiri, jadi risiko regresi/munculnya instance baru tetap tinggi.

Kali ini di-REFACTOR ke komponen bersama di `kelas-src/src/anim/kit.tsx`, dipakai
di SEMUA slide yang punya pola sama, bukan di-hardcode ulang per slide:

1. **`OpChip` (pill hasil/baris aktif) dibuat auto-width** — sebelumnya `width` tetap
   dengan `whiteSpace: nowrap`, jadi teks yang kebetulan lebih panjang dari lebar
   yang ditebak bisa terpotong, dan pusatnya dihitung manual dari `w` (meleset kalau
   teks sebenarnya beda panjang dari estimasi). Sekarang: `minWidth: w, width:
   max-content`, dan saat `x` tidak diberikan dipusatkan beneran pakai
   `left:50%; transform:translateX(-50%)` — selalu center dan selalu muat,
   berapa pun panjang isinya. Dipakai di SEMUA 12 animasi tanpa perubahan API di
   titik pemanggilannya.

2. **`Box` dapat prop `autoWidth`** dan sekarang selalu punya
   `overflowWrap/wordBreak: break-word` sebagai jaring pengaman bawaan — kalau
   suatu saat ada teks yang lebih panjang dari `w` di slide mana pun, ia akan
   membungkus/patah kata alih-alih terpotong rata di tepi border (yang sebelumnya
   terjadi di kotak "round(total/len(scores),2) → 76.67" S12 karena teks itu satu
   "kata" panjang tanpa spasi internal yang bisa dipakai membungkus).

3. **`gatedDim(gateT, dim, speed)` helper baru** — mengganti SEMUA opacity statis
   (`0.5`, `0.55`, `Math.min(1, guardT*3)*0.45`, dst) pada kotak "placeholder
   cabang yang tidak diambil" (Retry/No-scores). Opacity-nya sekarang benar-benar
   diikat ke variabel gate yang sama dengan diamond/kondisi di dekatnya — kalau
   gate itu 0 (step belum ditekan), kotak placeholder ikut 0, baru naik ke nilai
   dim targetnya begitu gate mulai bergerak. Dipakai konsisten di S4 (Retry), S7
   (Retry), S12 (No scores) — tiga-tiganya instance dari pola yang sama.

4. **`SETUP_BOX_X/Y/W/H` konstanta posisi kanonik** — kotak "nilai setup" (mis.
   `score = 75`) sekarang selalu diposisikan DI SAMPING OpChip pada koordinat tetap
   yang sudah diverifikasi tidak pernah bertabrakan dengan OpChip auto-width
   manapun (OpChip center-origin max ~960px lebar, SETUP_BOX_X=1480 selalu
   di luar jangkauannya). Dipakai di S4 dan S5 — menghapus kebutuhan menghitung
   ulang posisi manual tiap slide beda ukuran teks.

Audit menyeluruh `anims.tsx` (grep `tone="muted"`, `const op = `, semua `<Box`)
mengonfirmasi HANYA ada 3 instance pola "placeholder cabang tak diambil" di
seluruh file (S4, S7, S12) — semuanya sudah dipindah ke `gatedDim`. OpChip dipakai
di 12 titik (S1-cover tidak pakai OpChip) dan semuanya otomatis ikut jadi
auto-width tanpa perlu sentuh titik pemanggilannya satu-satu.

## Reproduksi 3 bug yang dilaporkan

Direproduksi persis di browser sebelum menyimpulkan root cause (bukan menebak
dari screenshot saja):

- **img1-retry (S4, step 1/6 "score diberi nilai 75 sebelum pengujian kondisi")**
  — root cause: kotak "print(\"Retry\") — tidak jalan" memakai opacity KONSTAN
  `0.55` sejak frame 0, tidak terikat ke timing diamond/evaluasi sama sekali.
- **img2-overlap (S5, step 6-7/10, "grade = B")** — root cause: kotak
  "score = 85" dan OpChip "grade = \"B\"" dua-duanya dihitung dari posisi hardcode
  terpisah (`y=100` vs `OpChip y=10` dengan lebar OpChip yang berubah tergantung
  teks), tidak ada jaminan jarak aman di antara keduanya untuk SEMUA kemungkinan
  lebar teks OpChip.
- **img3-overflow (S12, step 6/8, hasil akhir)** — root cause: teks
  `round(total/len(scores),2) → 76.67` adalah satu "kata" (tanpa spasi sebelum
  koma) sepanjang ~49 karakter pada kotak lebar tetap 520px — monospace 34px
  per-karakter lebih lebar dari kotaknya, dan karena tidak ada spasi internal di
  bagian itu, browser tidak bisa membungkusnya, hasilnya terpotong rata di kedua
  tepi.

Ketiganya sudah DIPERBAIKI lewat refactor di atas (bukan tambal titik), dan
diverifikasi ulang persis di step/kondisi yang sama seperti screenshot Bagar —
hasil SEBELUM/SESUDAH ada di `screenshots/p03-review3/`.

## Slide yang tersentuh

| File | Perubahan |
|---|---|
| `kit.tsx` | `OpChip` auto-width + true-center; `Box` dapat `autoWidth` + word-break safety net; helper baru `gatedDim`, `SETUP_BOX_X/Y/W/H` |
| `anims.tsx` — IfElse (S4) | kotak `score=75` dipindah ke `SETUP_BOX_X/Y`; kotak Retry pakai `gatedDim(evalT,1)` |
| `anims.tsx` — IfElifElse (S5) | kotak `score=85` dipindah ke `SETUP_BOX_X/Y` (jarak aman dari OpChip "grade" apa pun lebarnya) |
| `anims.tsx` — InputDemo (S7) | kotak Retry pakai `gatedDim(condT, 0.5)` (sebelumnya opacity statis 0.5) |
| `anims.tsx` — Accumulate (S12) | kotak `round(...)` pakai `autoWidth` (tidak lagi terpotong); kotak "No scores" digeser ke `x=1340` + arrow disesuaikan, dan pakai `gatedDim(guardT,0.45)` (sebelumnya `Math.min(1,guardT*3)*0.45`, hasil sama tapi sekarang konsisten memakai helper bersama) |
| Semua 12 animasi lain (S1 cover tanpa OpChip, S3, S6, S8, S9, S10-S11, S13, S14, S15) | ikut mendapat OpChip auto-width + true-center otomatis tanpa perubahan kode di titik pemanggilan — sudah diverifikasi screenshot tidak ada regresi |

## Verifikasi

- `npx vite build` — sukses, `kelas.html` 769.99 kB / gzip 258.44 kB, build ~7.7s, tanpa error.
- `tests/test_kelas.py` — PASS.
- `tests/test_interpreter.py` — PASS ("INTERPRETER TEST OK").
- `tests/test_responsif.py` — PASS.
- `tests/scan_overflow.py` — `SLIDES BERMASALAH: 0` (sempat satu run menunjukkan 1 flag transien di slide 3 yang hilang pada rerun langsung — dicek dengan screenshot manual S3, tidak ada masalah visual nyata, pola flaky yang sama seperti di review-animasi minggu lalu, bukan regresi dari perubahan ini).
- `tests/test_anim_sync.py` — PASS ("ANIM SYNC + MASH TEST OK").

## Screenshot bukti (`screenshots/p03-review3/`)

- `01-S4-BEFORE-retry-floating.png` / `01-S4-AFTER-retry-not-floating.png` — step 1/6, kotak Retry tidak lagi mengambang sendirian.
- `02-S5-BEFORE-overlap.png` / `02-S5-AFTER-no-overlap.png` — step 6-7/10 "grade=B", kotak score=85 tidak lagi overlap pill.
- `03-S12-BEFORE-overflow.png` / `03-S12-AFTER-no-overflow-no-overlap.png` — step 6/8, teks round() tidak lagi terpotong dan tidak overlap dengan "No scores".
- `04-S7-OK-retry-gated.png` — S7 (pola sama dengan S4/S12, dicek turut aman).
- `00-cover-unaffected.png` — cover S1 (tidak memakai OpChip, dicek tidak terpengaruh refactor).

## Pertanyaan terbuka

Tidak ada. Audit `tone="muted"` dan `const op =` di seluruh `anims.tsx`
mengonfirmasi hanya 3 instance pola "placeholder cabang tak diambil" (semua sudah
diperbaiki) dan 12 instance `OpChip` (semua otomatis ikut fix lewat perubahan
komponen bersama). Tidak ditemukan slide lain dengan pola "pill+kotak" yang masih
hardcode-rawan di luar yang sudah disebut di atas.
