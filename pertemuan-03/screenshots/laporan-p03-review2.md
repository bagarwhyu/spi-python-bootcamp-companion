# Laporan Review 2 — 3 Masalah Visual Konkret (dari screenshot Bagar)

Investigasi dan perbaikan untuk 3 masalah visual spesifik yang dilaporkan Bagar lewat screenshot
(catatan: nama file screenshot acuan Bagar tertukar dengan isinya — `img1-S12-accumulate.png` ternyata
berisi slide S4, `img3-S4-ifelse.png` ternyata berisi slide S12; `img2-S5-ifelifelse.png` sudah benar S5.
Laporan ini mengacu ke ISI gambar yang sebenarnya, sesuai nomor masalah di task, bukan nama filenya).

## 1. S4 (IfElse), langkah final "print(Done)" — overlap pill vs kotak score

**Root cause:** `OpChip` (pil banner) punya tinggi efektif ~66px (padding `14px 28px` + font 32px),
berarti rentang vertikalnya y=10 sampai y≈76 (lihat `kit.tsx` baris 141-146, top default=10). Kotak
"score = 75" di `IfElse` diposisikan di `y=60` (`anims.tsx` baris 86) — 16px MASUK ke dalam rentang
bawah pil, sehingga tepi atas kotak memotong/menimpa teks pil persis seperti di screenshot Bagar
(dikonfirmasi reproduksi ulang: teks "print(\"Done\")" separuh tertutup kotak "score = 75").

**Fix:** kotak digeser dari `y=60` → `y=100`, memberi jarak bersih ~24px di bawah pil (pil berakhir ~76,
kotak baru mulai 100). Tidak ada elemen lain di bawahnya yang jadi bertabrakan akibat pergeseran ini
(diamond svg di bawahnya mulai di `top=220`, masih jauh).

**Bukti:**
- SEBELUM: `screenshots/p03-review2/S4-ifElse-BEFORE-overlap.png`
- SESUDAH: `screenshots/p03-review2/S4-ifElse-AFTER-step6of6-no-overlap.png`

## 2. S5 (IfElifElse), langkah final "print(grade)" — konsistensi layout pill+kotak

**Audit pola di seluruh slide if/elif sejenis (S4 dan S5, satu-satunya slide dengan pola
"pil banner hasil akhir + kotak nilai variabel di dekatnya"):**
- S4 (sebelum fix lain-lain): pil `OpChip w={900}` (otomatis center, x=510-1410) + kotak `score=75` di
  `x=760` (di BAWAH pil, kurang-lebih center).
- S5 (sebelum fix): pil `OpChip w={960}` (otomatis center, x=480-1440) TAPI kotak `score=85` di
  `x=1480, y=40` — TERPISAH jauh di kanan atas, bukan di bawah pil seperti S4. Ini bukan bug overlap
  (secara piksel memang tidak bertabrakan — ada jarak), tapi memang terasa asimetris/tidak konsisten
  dibanding S4 persis seperti yang Bagar amati.

**Fix:** posisi kotak `score=85` di S5 disamakan PERSIS dengan pola S4 — `x=760, y=100, w=400, h=110`
(identik koordinat dengan kotak `score=75` di S4). Sekarang kedua slide if/elif memakai pola yang sama:
pil di atas (center), kotak nilai tepat di bawahnya dengan jarak aman yang sama. Diverifikasi tidak ada
overlap baru dengan kotak tangga elif di bawahnya (ladder box pertama mulai `x=160-680`, kotak baru
`x=760-1160` — ada jarak 80px, tidak bersinggungan) maupun dengan label "→ False" di sampingnya
(dicek via zoom crop: ada jarak visual yang jelas, tidak bersentuhan).

**Bukti:**
- SEBELUM: `screenshots/p03-review2/S5-ifElifElse-BEFORE-asymmetric.png`
- SESUDAH: `screenshots/p03-review2/S5-ifElifElse-AFTER-step10of10-consistent.png`

## 3. S12 (Accumulate), langkah 4/8 — "No scores" mengambang sendirian

**Root cause:** kotak placeholder `print("No scores")` punya `opacity: 0.45` KONSTAN (tidak digerbang
oleh frame animasi sama sekali) — artinya SELALU tampil sejak frame 0, padahal elemen-elemen
di sekitarnya yang seharusnya menjadi "konteks"-nya (diamond `len(scores) > 0 ?`, panah dari diamond,
dan kotak "saudara"-nya `round(total/len(scores),2) → 76.67`) baru muncul jauh lebih lambat (digerbang
oleh `guardT = p(f, 170, 195)` dan `avgT = p(f, 220, 250)`). Akibatnya, pada langkah 4/8 (frame 70,
jauh sebelum `guardT`/`avgT` mulai), "No scores" adalah SATU-SATUNYA elemen yang tampil di area
kosong besar kanan-bawah — persis kesan "elemen nyasar/orphan" yang dilaporkan Bagar. Posisinya
sendiri sebenarnya sudah cukup dekat dengan kotak "round(...)" di sebelahnya (jarak ~40px, sebaris) —
masalah sebenarnya BUKAN jarak posisi, melainkan TIMING kemunculan yang tidak sinkron dengan
elemen tetangganya.

**Fix:** opacity "No scores" diikat ke `guardT` yang sama dengan diamond/panah di dekatnya —
`opacity: Math.min(1, guardT * 3) * 0.45` — sehingga elemen ini baru muncul BERSAMAAN dengan
diamond "len(scores) > 0 ?" dan panahnya (sebagai pasangan "cabang yang tidak diambil"), bukan
tampil sendirian sejak awal. Diverifikasi: pada langkah 4/8, "No scores" sudah TIDAK tampil sama
sekali (area kosong, konsisten dengan elemen lain di sekitarnya yang juga belum muncul); pada
langkah 6/8 (saat `guardT` aktif), "No scores" muncul BERSAMAAN dengan diamond, panah dashed, dan
kotak "round(...)" — terlihat jelas sebagai sepasang cabang True/False, bukan orphan.

**Bukti:**
- SEBELUM (orphan): `screenshots/p03-review2/S12-accumulate-BEFORE-step4of8-orphan.png`
- SESUDAH langkah 4/8 (tidak ada orphan lagi): `screenshots/p03-review2/S12-accumulate-AFTER-step4of8-no-orphan.png`
- SESUDAH langkah 6/8 (muncul berpasangan dengan konteksnya): `screenshots/p03-review2/S12-accumulate-AFTER-step6of8-paired-reveal.png`

---

## File yang diubah
- `kelas-src/src/anim/anims.tsx`:
  - `IfElse`: kotak "score = 75" `y: 60 → 100`
  - `IfElifElse`: kotak "score = 85" dipindah dari `x=1480,y=40,w=360,h=100` → `x=760,y=100,w=400,h=110`
    (menyamakan posisi persis dengan pola S4)
  - `Accumulate`: opacity kotak "No scores" dari konstanta `0.45` → `Math.min(1, guardT * 3) * 0.45`

## Verifikasi
```
cd kelas-src && npx vite build       → ✓ built, tidak ada error
tests/test_kelas.py                  → PASS
tests/test_interpreter.py            → PASS ("INTERPRETER TEST OK")
tests/test_responsif.py              → PASS
tests/scan_overflow.py               → PASS, SLIDES BERMASALAH: 0
tests/test_anim_sync.py              → PASS ("ANIM SYNC + MASH TEST OK") — dijalankan di background
                                         setelah build final berisi SEMUA 3 fix di atas; test ini tetap
                                         lulus karena ketiga fix hanya mengubah KOORDINAT/OPACITY visual,
                                         tidak mengubah jumlah baris kode, lineMap, atau step count
                                         animasi manapun.
```
Tidak ada assertion test yang perlu disesuaikan — ketiga fix murni kosmetik (posisi & opacity), tidak
menyentuh struktur halaman, jumlah baris breakdown, atau lineMap.

## Pertanyaan terbuka
Tidak ada. Ketiga masalah jelas root-cause-nya dan fix-nya lokal/aman, langsung dikerjakan.
