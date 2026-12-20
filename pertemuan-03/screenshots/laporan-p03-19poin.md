# Laporan Revisi 19 Poin — Pertemuan 03 (Flow Control) companion kelas.html

Worktree: `~/orca/workspaces/spi-bootcamp/pertemuan-03`. Sumber materi: PPTX live export
`/Users/user/.hermes/cache/scratch/spi/PT03-google-slides-live.pptx` (dibaca via unzip + regex XML,
urutan fisik slide1..slide21 dipakai sebagai acuan, bukan nomor footer yang bisa stale).

File yang diubah:
- `kelas-src/src/main.tsx` (konten/judul semua halaman, 1 halaman baru `S8-list`)
- `kelas-src/src/anim/anims.tsx` (fix flowchart S3, hapus lingkaran S14, tulis ulang animasi break/continue S15, hapus kalimat ZeroDivisionError S12, ganti referensi S5→halaman 5)
- `kelas-src/src/LiveDemo.tsx` (fix root cause I/O error)
- `kelas-src/src/motion.ts` (tambah exclude class `.no-reveal` untuk memperbaiki bug laten panel Output/Konsep yang tidak pernah muncul pada halaman tanpa animasi)
- `tests/test_kelas.py`, `tests/test_anim_sync.py`, `tests/test_interpreter.py` (disesuaikan: 18 halaman, judul baru, lineMap breakContinue baru)
- `kelas.html` (hasil build akhir)

Verifikasi: `cd kelas-src && npx vite build` sukses tanpa error. Semua test Playwright yang ada
(`test_kelas.py`, `test_anim_sync.py`, `test_interpreter.py`, `test_responsif.py`, `scan_overflow.py`)
**PASS** pada build akhir. `scan_overflow.py` atas 18 slide @1920x1080: 0 slide bermasalah (tidak ada
overflow/token-split/horizontal-scroll). Setiap slide yang diubah juga di-screenshot & di-vision-check
manual selama sesi (lihat catatan per poin).

---

## 1. Judul utama deck — DONE
Judul cover diganti jadi **"Conditional Statement and Loops"**. Terverifikasi via screenshot cover (S1).

## 2. Halaman 2 — DONE
Teks diganti PERSIS sesuai permintaan: "Kita sudah bisa melakukan operasi pada variable, bagaimana jika
kita ingin melakukan operasi itu berulang-ulang sebanyak 1000x? ... Jawabannya yaitu menggunakan
conditional statement dan loop yang akan kita pelajari di bab ini." Terverifikasi screenshot S2.

## 3. Halaman 3 — DONE
- (a) "Sequence", "Selection", "Iteration" di-bold, masing-masing jadi elemen `<p>` terpisah (baris sendiri),
  bukan satu kalimat menyambung.
- (b) Kalimat "Flowchart hanya representasi visual; yang benar-benar menentukan jalannya program adalah
  kode Python itu sendiri." dihapus seluruhnya dari slide.
- (c) Bug visual flowchart: garis sequence sebelumnya menembus ke DALAM kotak kedua/ketiga (x1/x2 arrow
  tumpang tindih dengan box, bukan di celah antar-box) — diperbaiki dengan menggeser titik awal/akhir
  arrow persis ke tepi kotak (134→186 dan 294→344, sebelumnya 160→210 dan 320→370). Panah iterasi
  sebelumnya menghadap kiri (rotate -20°, tangent kurva memang mengarah kiri) — diubah paksa jadi
  `rotate(90)` sehingga kepala panah menghadap ke bawah. Kedua fix diverifikasi dengan screenshot zoom +
  `vision_analyze` eksplisit menanyakan arah garis/panah: garis sudah lurus & tidak menembus kotak, panah
  sudah menghadap bawah.

## 4. Halaman 4 — DONE
Judul diganti jadi **"Conditional Statement"**.

## 5. Halaman 5 — DONE
Judul diganti jadi **"Mengklasifikasikan Nilai"**.

## 6. Halaman 6 — DONE
Referensi "S5" diganti jadi "halaman 5" di SEMUA lokasi pada slide ini (ditemukan 2 lokasi, bukan 1):
teks body "Sama seperti S5: urutan ambang..." dan caption animasi NumberLineGrades "...batasnya persis
angka yang diuji tiap elif di S5 (70, 75, 80, 90)". Keduanya diganti. Referensi "S5" lain yang TIDAK
diubah (disengaja): komentar dev `/* ... tangga keputusan (S5) */` dan `Frame label="Lab kode · S5"`
di `anims.tsx` — keduanya tidak pernah dirender ke pengguna (label Frame hanya tampil saat export MP4
non-embedded), dan ref halaman `{ref: 'S5', ...}` di `main.tsx` adalah identifier internal, bukan konten.

## 7. Halaman 7 — DONE
- (a) **Root cause bug "I/O error" ditemukan dan diperbaiki.** Akar masalah: fungsi `run_code` di
  `LiveDemo.tsx` (demo Python live via Pyodide) mengeksekusi kode dengan `exec(..., {"__name__": "__main__"})`
  TANPA override `input()`. Saat kode memanggil `input()` (contoh kode di S7 memanggil `input()` dua kali),
  Pyodide mencoba memakai stdin yang tidak tersedia di sandbox browser ini, hasilnya `window.prompt()`
  sinkron yang MEMBEKUKAN seluruh tab (termasuk CDP — reproduksi nyata: klik "Run" lalu seluruh koneksi
  browser timeout/hang total, perlu `new_tab()` baru untuk recover). Ini persis bug "I/O error" yang
  dimaksud. Fix: tambah fungsi `_no_input(prompt='')` yang langsung `raise EOFError(...)` dengan pesan
  jelas ("input() tidak didukung pada demo browser ini — lihat panel Output yang diharapkan"), lalu
  disuntikkan sebagai override `input` di namespace exec: `exec(compile(src, "<kode>", "exec"),
  {"__name__": "__main__", "input": _no_input})`. Exception ini tertangkap oleh `except BaseException`
  yang sudah ada, ditampilkan rapi di panel output tanpa membekukan tab. **Diverifikasi ulang**: klik
  tombol Run pada S7 di build akhir — hasilnya pesan error bersih muncul di panel, tab tetap responsif,
  tidak ada freeze. Fix ini otomatis berlaku juga untuk halaman lain yang memakai `input()` (S14 loop menu).
- (b) Judul diganti jadi **"Input Konsol"**.

## 8. Halaman 8 — DONE
Judul diganti jadi **"For Loop"**. Animasi `forRange` dan kode `for number in range(1,6)` tidak diubah
(task hanya minta ganti judul).

## 9. Halaman 8 (lanjutan) — "For across list" — DONE
PPTX slide11 ("for across list", fisik setelah slide10 "for and range") berisi materi iterasi LANGSUNG
atas elemen list (bukan range/index) yang memang belum ada di companion. Ditambahkan sebagai **slide baru**
dengan ref `S8-list` (disisipkan tepat setelah S8, sebelum S9 — S-ref lain TIDAK digeser nomornya, hanya
posisi index halaman yang bertambah 1 dari S9 dan seterusnya). Kode PERSIS dari PPTX:
```python
fruits = [
    "Apel", "Jeruk", "Nangka", "Durian"
]
for fruit in fruits:
    print(fruit)
```
Output: `Apel / Jeruk / Nangka / Durian` (satu per baris), sama persis dengan PPTX. Breakdown per baris
dan konsep ditulis menjelaskan bahwa `for item in list` menyusuri ELEMEN langsung, beda dari
`for i in range(len(list))` yang menyusuri index.

**Catatan bug yang ditemukan & diperbaiki sekaligus:** panel "Output yang diharapkan / Konsep" pada
halaman tanpa animasi (`.with-anim` tidak dipakai) yang HANYA berisi satu `Example` — pola ini juga
sudah ada sebelumnya di S17 (grade_report) — punya bug laten: mekanisme reveal-per-tekanan-panah
(GSAP Flip + solo-left) membuat panel itu macet permanen di opacity 0 (terbukti direproduksi juga di S17
yang TIDAK saya sentuh — jadi ini bug lama, bukan regresi dari revisi ini). Karena S8-list dan Example
tambahan di S16 (poin 16) sama-sama memakai pola ini, saya exclude keduanya dari mekanisme reveal
(tambah `.no-reveal` ke exclude-list di `motion.ts`, bungkus kedua Example baru dengan
`<div className="no-reveal">`) sehingga panel langsung tampil penuh tanpa macet. S17 sendiri TIDAK
disentuh (di luar scope 19 poin) — bug lamanya masih ada di sana, dicatat sebagai temuan tambahan di
bagian "Catatan/pertanyaan terbuka" di bawah.

## 10. Halaman 9 — DONE
Judul diganti jadi **"For pada setiap dictionary"**. Kode/animasi `forListDict` tidak diubah (hanya judul
yang diminta).

## 11. Halaman 10 — DONE
Judul "Hitung data yang cocok + tabel telusur" dipotong jadi **"Hitung data yang cocok"** saja
(bagian "+ tabel telusur" dihapus, sisanya tetap).

## 12. Halaman 11 — DONE
- (a) Judul "Akumulasi nilai dan jaga kasus kosong" dipotong jadi **"Akumulasi nilai"** saja.
- (b) Kalimat "Pengaman len(scores) > 0 mencegah ZeroDivisionError saat list kosong" (ada di caption
  animasi `Accumulate`, bukan di body teks utama) dihapus seluruhnya, caption itu diganti jadi
  "Output: 76.67." saja. Kalimat lain yang serupa tapi beda kata-kata ("tanpa pengaman, list kosong
  akan membagi dengan nol") TIDAK dihapus karena bukan teks yang diminta secara eksplisit dan tidak
  menyebut ZeroDivisionError.

## 13. Halaman 12 — DONE
Judul diganti jadi **"while: berulang selama memenuhi kondisi"**.

## 14. Halaman 13 — DONE
Representasi "lingkaran" yang dimaksud: elemen SVG loop/circle dekoratif di animasi `WhileMenu` (pojok
kanan atas halaman "Loop menu"), berupa path melengkung membentuk setengah-lingkaran dengan label kecil
"jumlah iterasi tidak diketahui di awal". Elemen SVG + label ini dihapus seluruhnya. Layout sisanya
(kotak input, pesan Hello!/Goodbye, caption) tidak terpengaruh karena elemen yang dihapus posisinya
absolute terisolasi di sisi kanan, bukan bagian dari flow layout utama — diverifikasi lewat
`scan_overflow.py` (0 masalah) dan screenshot slide ini di build akhir.

## 15. Halaman 14 — DONE
Kode contoh S15 (break/continue) diganti PERSIS sesuai PPTX slide18, yaitu DUA loop terpisah (bukan satu
loop gabungan seperti versi lama):
```python
for number in range(1, 5):
    if number == 3:
        continue
    print(number)

for number in range(1, 5):
    if number == 3:
        break
    print(number)
```
Output: `1, 2, 4` (loop continue) lalu `1, 2` (loop break) — persis sesuai PPTX. Karena kode berubah total,
animasi `BreakContinue` ditulis ulang sepenuhnya (dari 1 angka 1-6 jadi 2 round terpisah: round pertama
angka 1-4 dengan continue di 3, round kedua angka 1-3 dengan break di 3), termasuk re-kalkulasi `lineMap`
(8 baris kode non-kosong → 9 langkah animasi) dan posisi vertikal semua elemen dihitung ulang supaya muat
dalam 1920x1080 tanpa clipping caption di bawah. Test `test_anim_sync.py` dan `test_interpreter.py`
disesuaikan ke nilai baru ini dan **PASS**.

## 16. Halaman 15 — DONE
PPTX slide19 ("for vs while") sendiri TIDAK punya contoh kode — hanya berisi bullet teks dan sebuah
catatan instruksi literal di slide itu sendiri: "@claude generate an example where for is better than
while, and otherwise". Sesuai instruksi di PPTX itu, saya buat contoh kode baru yang mengontraskan kasus
"for lebih baik" (iterasi atas data yang sudah diketahui) vs "while lebih baik" (pengulangan bergantung
kondisi yang jumlahnya belum pasti):
```python
nilai = [85, 70, 75]
for n in nilai:
    print(n)

sisa = 100
while sisa > 0:
    sisa -= 30
    print(sisa)
```
Output: `85, 70, 75` lalu `70, 40, 10, -20`. Ditambahkan sebagai Example baru di bawah tabel for-vs-while
yang sudah ada (tabel tidak dihapus/diubah). Lihat juga catatan bug `.no-reveal` di poin 9 — halaman ini
butuh fix yang sama supaya panel output tampil + urutan reveal (paragraf+tabel di atas, lalu Example di
bawah) tidak kacau karena prioritas reader membaca baris kode duluan sebelum blok teks di atasnya muncul;
solusinya seluruh body halaman ini dibungkus `.no-reveal` sehingga paragraf, tabel, dan Example semua
tampil langsung tanpa animasi reveal bertahap (sebelumnya paragraf S16 memang progresif-reveal; sekarang
semua tampil sekaligus, tapi tetap konsisten/tidak ada yang tersembunyi permanen).

---

## Build & Test — hasil nyata
```
cd kelas-src && npx vite build
  → ✓ built, tidak ada error (kelas.html 769.7 kB, gzip 258.3 kB)

/usr/bin/python3 tests/test_kelas.py        → PASS (exit 0, no assertion error)
/usr/bin/python3 tests/test_interpreter.py  → PASS ("INTERPRETER TEST OK")
/usr/bin/python3 tests/test_anim_sync.py    → PASS ("ANIM SYNC + MASH TEST OK")
/usr/bin/python3 tests/test_responsif.py    → PASS (exit 0)
/usr/bin/python3 tests/scan_overflow.py     → PASS (SLIDES BERMASALAH: 0, dari 18 slide)
```
Assertion yang disesuaikan karena perubahan konten (bukan asal lulus): jumlah halaman 17→18, daftar
`expect_refs` (+`S8-list`), teks judul h1 cover, substring judul per-halaman yang berubah kata-katanya
(mis. "Bandingkan"→"Conditional Statement", "range"→"For Loop", "tabel telusur"→"Hitung data", dll),
index `goto()` untuk S17 (15→16, karena S8-list menggeser posisi), dan `EXPECTED`/`want` lineMap
`breakContinue` (nilai lama `(7,6,[1,3,4,6,7,7])` → baru `(9,8,[1,3,4,5,6,8,9,9])` sesuai kode baru 8 baris
+ animasi 9 langkah).

---

## Catatan / pertanyaan terbuka (tidak ditebak)
1. **Bug laten di S17** (halaman Lab Colab, index terpisah dari 19 poin ini): panel "Output yang
   diharapkan/Konsep" pada S17 juga macet permanen di opacity 0 kalau ditekan panah sampai habis (bug yang
   SAMA yang saya temukan & perbaiki untuk S8-list dan S16, lihat poin 9). S17 di luar scope 19 poin
   sehingga TIDAK saya ubah — tapi karena ini efek samping yang sama persis dan sudah ketahuan
   root-cause-nya (mekanisme GSAP Flip/solo-left pada panel tunggal tanpa blok lain), kemungkinan besar
   Bagar mau fix yang sama (`.no-reveal`) diterapkan juga ke S17. Menunggu konfirmasi — tidak saya terapkan
   sepihak karena di luar 19 poin yang diminta.
2. Tidak ada mapping halaman→S-ref yang ambigu untuk ke-16 poin lain; semua jelas dari `main.tsx` yang
   sudah ada, sehingga semuanya DONE tanpa perlu tebak-tebak.
3. Belum commit/push (sesuai instruksi "belum perlu commit/push kecuali diminta").

## Screenshot bukti
Review visual (cover, S2, S3 sebelum/sesudah fix flowchart+arrow, S4–S9, S8-list, S10–S16) dilakukan
inline selama sesi dengan `vision_analyze` langsung terhadap screenshot runtime (disimpan di cache
browser-harness sementara, bukan folder `screenshots/` permanen). Kalau butuh file screenshot permanen di
folder ini untuk arsip, beri tahu — saya generate ulang satu per satu dan simpan ke
`screenshots/p03-<ref>.png`.
