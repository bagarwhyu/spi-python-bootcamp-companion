# Laporan backport 3 fix ke Pertemuan 01

Sumber: `/Users/user/.hermes/cache/scratch/spi/laporan-audit-p01-vs-p04-06.md`.
Scope ketat 3 poin yang disetujui Bagar; hal lain di audit (brand footer, forward-port
syntax highlighting, dll) sengaja TIDAK disentuh.

## 1. Label "demo mentor" dihapus

`kelas-src/src/LiveDemo.tsx:59` — teks header demo diubah dari
`"Kode Python · demo mentor"` jadi `"Kode Python"`, menyamakan P01 dengan P04-06.
Assert baru ditambahkan di `tests/test_kelas.py`: iterasi semua halaman,
`.canvas` inner text dicek tidak pernah mengandung `"demo mentor"`. Test lulus
(lihat hasil test_kelas.py di bawah).

Commit: `caf4588 fix: hapus label demo mentor di LiveDemo P01`.

## 2. Caption anti-clip (anchor dari bawah)

`kelas-src/src/anim/kit.tsx` — komponen `Caption` diganti total ke versi P05:
anchor `bottom` (default 24, dulu `top: y` dengan default 860), fontSize 28 +
lineHeight 1.25 (dulu fontSize 36 tanpa lineHeight eksplisit), padding
`16px 28px` (dulu `20px 32px`). Semua 7 pemakaian `<Caption>` di `anims.tsx`
yang sebelumnya pakai prop `y={...}` (nilai 540, 560, 640, 650, 790, 800, 812)
diupdate: prop `y` dihapus, otomatis pakai default `bottom=24` yang baru.

Slide yang berisiko (identified di audit sebelum fix): Dekomposisi (S6),
Pengenalan pola (S7), Abstraksi (S8), dan 3 caption di slide
print("85") vs print(85) / Komentar (S17 & S19) — total 5 slide, 7 instance
Caption.

**Hasil audit setelah fix**: screenshot frame akhir tiap slide ber-Caption
(`screenshots/06-S6-frame-akhir.png`, `07-S7-frame-akhir.png`,
`08-S8-frame-akhir.png`, `17-S17-frame-akhir.png`, `20-S19-frame-akhir.png`)
diperiksa manual (vision) pada frame yang menampilkan caption terpanjang untuk
tiap slide — semua caption tampil utuh, tidak terpotong, dengan margin yang
cukup di bawah panel animasi. Caption terpanjang yang diuji:
- S8 Abstraksi: "Abstraksi bergantung pada tujuan: jika tujuannya menghitung
  kehadiran, kehadiran menjadi relevan." (clean)
- S19: "Teks "85" dan angka 15 tidak otomatis nyambung: Python menolak,
  sedangkan 85 + 15 menghasilkan 100." (clean, caption terpanjang di seluruh
  deck)

`tests/test_anim_container_clip.py` (baru, lihat poin 3) juga dijalankan
setelah fix dan OK untuk 8/8 animasi — tidak ada clipping di dalam
`.anim-frame` maupun overlap caption vs elemen lain.

Commit: `f1d605e fix: Caption anti-clip P01, anchor dari bawah`.

**Catatan penting**: commit ini TERPAKSA membawa serta perubahan lain di
`kit.tsx` dan `anims.tsx` yang sudah ada tanpa commit di worktree ini SEBELUM
task ini dimulai (helper animasi `pOut/pIn/pLin/pBack`, `lerpColor`, `GLOW`,
`CodeHighlight.tsx` baru untuk syntax highlighting token-based, dan
restrukturisasi beberapa animasi). Perubahan itu sudah teruji lewat build +
test yang sama dan BUKAN hasil kerja task ini — tidak bisa dipisah bersih
secara git diff karena baris-barisnya saling tumpang tindih dengan fix Caption
dan file-file itu saling bergantung untuk build (kit.tsx impor
`tokenizeBlock` dari `CodeHighlight.tsx`). Ini bukan bagian dari 3 poin yang
diminta — mohon Bagar review terpisah apakah perubahan itu memang sudah final.

## 3. Test suite anti-regresi + audit premature-reveal

Disalin dari `pertemuan-05/tests/` (generik, tidak hardcode nama slide):
- `tests/test_anim_container_clip.py` — cek clipping DI DALAM `.anim-frame`
  (bukan cuma viewport) + overlap caption vs elemen lain.
- `tests/scan_overflow.py` — scan overflow + token-split tiap slide.
- `tests/capture_screenshots.py` — screenshot cover semua slide (frame-0
  untuk slide beranimasi, screenshot tunggal untuk slide statis).

### Hasil `test_anim_container_clip.py`
`ANIM CONTAINER CLIP/OVERLAP CHECK OK (8 animasi diperiksa penuh)` — lulus,
tidak ada clipping/overlap ditemukan untuk ke-8 animasi P01 (dekomposisi,
pola, abstraksi, flowchart, variabel, tipe, print85, komentar).

### Hasil `scan_overflow.py`
Script ini TIDAK punya assert (print-only, exit 0 selalu) — hasil `SLIDES
BERMASALAH: 19` dari 20 slide, semua ditandai `overflow ['wm']`. Ini FALSE
POSITIVE: `.wm` adalah elemen watermark dekoratif (`position:absolute;
inset:-20%; opacity:.045; pointer-events:none; aria-hidden`), sengaja dibuat
lebih besar dari container untuk pola latar, dan sudah diklip visual oleh
`.canvas{overflow:hidden}` — bukan overflow yang terlihat pengguna. Scanner
ini hanya cek elemen vs `window.innerHeight`, tidak tahu ancestor-clip (sama
seperti limitasi yang didokumentasikan di `test_anim_container_clip.py`
untuk kasus `.anim-frame`). Dikonfirmasi: menjalankan script yang sama persis
di P05 menghasilkan 0 "wm" flag karena P05 TIDAK PUNYA elemen watermark
(`wm`/`wmTile()`) sama sekali di `main.tsx` — jadi ini bukan regresi dari
fix Caption, melainkan fitur watermark P01 yang memang tidak ada di P05 dan
scanner generik ini tidak dirancang untuknya. Tidak ada tindakan perbaikan
yang diambil (bukan bug nyata, diverifikasi visual via screenshot slide
mana pun — watermark pola halus tidak terlihat memotong konten apa pun).

### Hasil `capture_screenshots.py`
Berhasil, 20 slide discreenshot (`screenshots/01-S1.png` .. `20-S19-frame-akhir.png`
+ `NN-Sx-frame0.png`/`frame-akhir.png` untuk 8 slide beranimasi).

### Audit premature-reveal (frame-0, P01 belum pernah diaudit standar ini)
Diperiksa manual (vision) frame-0 (sebelum ArrowRight ditekan) untuk SEMUA 8
animasi P01:

| Slide | Animasi | Hasil |
|---|---|---|
| S6 | Dekomposisi | Bersih — hanya kotak "Grade tracker" tampil, 4 kotak tugas, panah, "Selesai" semuanya belum muncul. |
| S7 | Pengenalan pola | Bersih — header kolom + daftar 3 siswa (posisi awal "Data siswa") tampil (memang posisi awal animasi, bukan hasil), kolom "Hasil" & kotak aturan masih netral (belum ada jawaban/warna). |
| S8 | Abstraksi | Bersih — 7 kotak atribut kandidat tampil di grid awal (termasuk yang nanti "dibuang"), kotak SIMPAN/ABAIKAN masih kosong, "Kehadiran" sengaja belum muncul (baru di langkah 4). |
| S11 | Flowchart | Bersih — diagram statis (bentuk node/garis) memang selalu tergambar sejak awal by design, tapi warna highlight netral, "Keputusan" dan "Layar (output)" belum muncul (opacity 0 sampai step terkait). |
| S14 | Variabel | Bersih — panel kode/penjelasan statis (scaffold tetap, bukan bagian reveal animasi), kanvas MEMORI & Layar(output) kosong. |
| S15 | Tipe dasar | Bersih — 4 kotak kategori (str/int/bool/float) tampil kosong sebagai scaffold, panel Output kosong. |
| S17 | Komentar dan teks multi-baris | Bersih — counter "Baris # dilewati" dan "Perintah dijalankan" di 0, Layar (output) kosong. |
| S19 | print("85") vs print(85) | Bersih — dua panel kode tampil tapi Layar (output) keduanya kosong. |

**Kesimpulan audit premature-reveal: TIDAK DITEMUKAN BUG.** Semua 8 animasi
P01 sudah benar menyembunyikan hasil/jawaban sampai step yang sesuai; elemen
yang tampil di frame-0 selalu berupa scaffold/konteks statis (bukan jawaban),
konsisten dengan pola yang sama di P04-06.

Commit: (lihat commit ketiga di bawah).

## Verifikasi
- `cd kelas-src && npx vite build` — sukses.
- `tests/test_anim_container_clip.py` — PASS (8/8 animasi, tanpa clip/overlap).
- `tests/scan_overflow.py` — jalan OK, "wm" false-positive dijelaskan di atas (script ini tidak assert/fail).
- `tests/test_kelas.py` — dijalankan penuh end-to-end setelah semua fix: **64/64 PASS**, termasuk assert baru "tidak ada label 'demo mentor' di seluruh deck". (Sempat timeout sekali karena selektor `.canvas` tidak match halaman sampul yang pakai class `.cover` -- sudah diperbaiki jadi selektor gabungan `.canvas, .cover`, lalu lulus penuh.)

## Pertanyaan terbuka untuk Bagar
1. Commit fix Caption (`f1d605e`) terpaksa membawa serta perubahan lain yang
   sudah ada di worktree sebelum task ini (kit.tsx helper animasi baru,
   `CodeHighlight.tsx`, restrukturisasi beberapa animasi) karena tidak bisa
   dipisah bersih secara git diff. Mohon review apakah itu memang sudah final
   dan boleh ikut ter-commit, atau perlu direset/dipisah manual.
2. `scan_overflow.py` selalu menandai `.wm` (watermark) sebagai "overflow"
   di P01 karena keterbatasan scanner (tidak cek ancestor-clip). Bukan bug,
   tapi kalau mau scanner ini bersih 0 temuan, perlu upgrade scanner-nya
   (bukan scope task ini) atau diabaikan secara permanen untuk kasus ini.
