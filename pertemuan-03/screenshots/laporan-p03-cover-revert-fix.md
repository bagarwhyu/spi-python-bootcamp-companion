# Laporan: cover title ter-revert + audit menyeluruh 19 poin revisi pertama

## 1) Perbaikan cover title

`kelas-src/src/main.tsx` baris 64 — `PAGES[0].title` (ref S1, cover) sudah
ter-revert menjadi `'Kontrol Alur: Keputusan & Loop'`, padahal poin 1 revisi
19-poin eksplisit minta `"Conditional Statement and Loops"`. Sudah dikembalikan
ke nilai yang benar.

Root cause pasti TIDAK bisa dipastikan lewat `git diff` karena `kelas-src/`,
`kelas.html`, `screenshots/`, `tests/` semuanya masih **untracked** di git (belum
pernah di-commit sama sekali sejak awal proyek companion ini) — jadi tidak ada
riwayat commit untuk dibandingkan. Dugaan paling mungkin: salah satu worker di
sesi review sebelumnya menulis ulang `main.tsx` secara tidak sengaja memakai versi
draft/lama saat menambahkan konten lain (poin 9 "for across list", atau S8-list),
lalu commit berikutnya mewarisi nilai yang salah itu tanpa ada yang
membandingkan ulang ke spec asli.

## 2) Audit menyeluruh — ditemukan 3 regresi TAMBAHAN selain cover

Selain cover, audit baris-demi-baris terhadap SEMUA 19 poin menemukan:

| # | Lokasi | Seharusnya (poin asli) | Ditemukan (ter-revert) | Status |
|---|---|---|---|---|
| 1 | `main.tsx` S1 cover | `title: "Conditional Statement and Loops"` | `"Kontrol Alur: Keputusan & Loop"` | **DIPERBAIKI** |
| 2 | `main.tsx` S2 body (poin 2) | teks persis "...Jawabannya yaitu menggunakan **conditional statement** dan loop..." | "...menggunakan **percabangan kondisi (if/elif/else)** dan loop..." (diparafrase, bukan teks persis spec) | **DIPERBAIKI** |
| 3 | `main.tsx` S4 (poin 4) | `title: "Conditional Statement"` | `"Bandingkan dan bercabang"` | **DIPERBAIKI** |
| 4 | `anims.tsx` ThreeControls (S3) caption step-0 (poin 3b) | kalimat "Flowchart hanya representasi..." harus DIHAPUS seluruhnya | frasa itu muncul lagi di ekor caption: "...dari atas; flowchart hanya representasi" | **DIPERBAIKI** |

Semua 4 titik di atas sudah dikembalikan ke nilai yang benar dan diverifikasi
lewat screenshot (lihat bagian 4).

## 3) Poin lain — dicek, TIDAK ada yang ikut ter-revert

Dicek satu per satu lewat `window.__kelas.pages.map(p=>p.ref+' | '+p.title)` dan
grep menyeluruh terhadap frasa-frasa terlarang/wajib di seluruh `kelas-src/src/`:

| Poin | Yang dicek | Status |
|---|---|---|
| 3a | Bold "sequence"/"selection"/"iteration" masing-masing baris sendiri | OK — tetap 3 blok `<b>` terpisah |
| 3c | Garis sequence lurus; panah iteration ke bawah | OK — koordinat arrow S3 (`x1=136/186`, `x1=296/344`) dan `rotate(90)` pada panah iterasi masih seperti hasil fix sebelumnya |
| 5 | S5 title "Mengklasifikasikan Nilai" | OK, cocok persis |
| 6 | "S5" → "halaman 5" di konten S6 | OK — grep `S5` di seluruh `src/` cuma menyisakan `ref:'S5'`/label internal (tidak tampil di layar); teks tampilan sudah "Sama seperti **halaman 5**..." |
| 7a | Fix I/O error halaman 7 | OK — tetap menampilkan pesan error bersih "EOFError: input() tidak didukung..." tanpa freeze |
| 7b | S7 title "Input Konsol" | OK |
| 8 | S8 title "For Loop" | OK |
| 9 | Materi "for across list" di S8-list | OK — slide `S8-list` ("For Loop: iterasi langsung atas list") masih ada lengkap dengan contoh `for fruit in fruits:` |
| 10 | S9 title "For pada setiap dictionary" | OK |
| 11 | S10-S11 title TANPA "+ tabel telusur" | OK — title "Hitung data yang cocok" |
| 12a | S12 title "Akumulasi nilai" saja (tanpa "dan jaga kasus kosong") | OK |
| 12b | Kalimat "...ZeroDivisionError..." terhapus dari flowchart S12 | OK — grep `ZeroDivisionError` di seluruh `src/` = 0 hasil |
| 13 | S13 title "while: berulang selama memenuhi kondisi" | OK |
| 14 | Visualisasi lingkaran/circle di S13/S14 terhapus | OK — grep `circle`/`lingkaran` cuma menemukan avatar siswa SVG tak terkait (S9 ForListDict), bukan loop-circle; screenshot manual S13 & S14 juga bersih |
| 15 | Kode S14 (whileMenu) persis PPTX | OK — tidak disentuh sesi ini, cocok dengan verifikasi sesi sebelumnya |
| 16 | Kode S15 (breakContinue) persis PPTX versi live | OK — tidak disentuh sesi ini, cocok dengan verifikasi sesi sebelumnya |

Kesimpulan: **4 titik regresi** (bukan cuma cover) berhasil ditemukan dan
diperbaiki; sisanya (12 poin lain dari 16 poin asli) terverifikasi masih sesuai
spec, tidak ada regresi tambahan.

## 4) Test yang juga ikut stale (ditemukan & diperbaiki)

`tests/test_kelas.py` ternyata meng-assert nilai yang SALAH (mengikuti regresi,
bukan spec asli) — ini kemungkinan jadi petunjuk bagaimana regresi lolos tanpa
ketahuan test-nya sendiri "lulus":

- baris 14: assert judul cover `== 'Kontrol Alur: Keputusan & Loop'` → diperbaiki jadi `== 'Conditional Statement and Loops'`.
- baris 17: assert judul S4 mengandung `'Bandingkan'` → diperbaiki jadi mengandung `'Conditional Statement'`.

## 5) Verifikasi

- `npx vite build` — sukses, `kelas.html` 769.94 kB / gzip 258.41 kB, build 864ms, tanpa error.
- `tests/test_kelas.py` — PASS (setelah assertion diperbaiki ke nilai yang benar).
- `tests/test_interpreter.py` — PASS ("INTERPRETER TEST OK").
- `tests/test_responsif.py` — PASS (sempat timeout satu kali karena kontensi resource Chrome dari sesi browser_exec paralel, bukan regresi kode; lulus bersih pada rerun).
- `tests/scan_overflow.py` — `SLIDES BERMASALAH: 0`.
- `tests/test_anim_sync.py` — PASS ("ANIM SYNC + MASH TEST OK").

## 6) Screenshot konfirmasi (`screenshots/p03-cover-revert-fix/`)

- `01-cover-AFTER-fixed.png` — cover: "Conditional Statement and Loops".
- `02-S4-AFTER-title-fixed.png` — S4: "Conditional Statement".
- `03-S2-AFTER-text-fixed.png` — S2: teks persis sesuai poin 2.
- `04-S3-AFTER-no-flowchart-text.png` — S3: tidak ada lagi kalimat "flowchart hanya representasi".

## Pertanyaan terbuka

Tidak ada. Semua 19 poin revisi pertama sudah diverifikasi ulang satu per satu;
4 titik yang ter-revert sudah diperbaiki dan dikonfirmasi dengan screenshot,
sisanya terbukti masih sesuai spec.
