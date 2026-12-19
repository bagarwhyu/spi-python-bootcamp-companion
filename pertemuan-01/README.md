# SPI Python Bootcamp: pendamping Pertemuan 01

Dua file mandiri di root repo, bisa dibuka langsung dari Finder (tanpa server):

| File | Untuk | Isi |
|---|---|---|
| `kelas.html` | Mentor, proyektor 16:9 | Materi per halaman mengikuti slide S1–S19, 8 animasi bertahap (Remotion), 2 demo live code (S13, S16). Tanpa kuis/skor. |
| `latihan.html` | Peserta, laptop | Hanya soal: kuis, tebak output, live code, lab `student_profile` dengan autograder, 3 tantangan ekstra, exit ticket. Meminta nama peserta di awal, menampilkan umpan balik per soal dan centang bagian yang sudah dikerjakan, tanpa angka skor. Progres di localStorage, dan dikirim ke Google Sheets mentor jika `SHEETS_URL` diisi. |

Kode Python di kedua file berjalan di browser lewat Pyodide 0.26.4 (CDN jsDelivr, dimuat saat Run pertama, butuh internet). Font Inter dimuat dari Google Fonts; offline jatuh ke font sistem.

## Progres ke Google Sheets

`sheets/Code.gs` adalah Web App Google Apps Script yang menulis tab `Jawaban`, `Peserta`, dan `Rekap`. Panduan klik demi klik: [`sheets/SETUP.md`](sheets/SETUP.md). Setelah deploy, tempel URL-nya ke `const SHEETS_URL = '';` di bagian atas `latihan.html`. Kosong = mode lokal (tidak ada yang dikirim).

Skor dihitung di browser dan hanya dikirim ke Sheets; halaman peserta tidak pernah menampilkannya. URL web app bisa dipakai siapa pun yang mengetahuinya, jadi jangan simpan data sensitif di Sheet itu.

`referensi/` berisi teks slide (ID & EN). `brand/` berisi logo SPI (render slide `brand/ppt-*` tidak di-commit).

## Latihan: dua tampilan

Setelah menulis nama, peserta memilih tampilan sekali (bisa diganti kapan pun lewat tombol Kuis / Daftar di bar atas; pilihan disimpan di localStorage):

| Tampilan | Isi |
|---|---|
| Kuis (disarankan) | Satu soal per kartu. Pindah dengan Lanjut / Kembali, panah ← →, geser di layar sentuh, atau peta bagian di atas kartu (strip per bagian, titik per soal). Soal boleh dilewati; penutup menawarkan soal yang dilewati. |
| Daftar | Semua soal dalam satu halaman bergulir, dengan daftar bagian di samping. |

Kedua tampilan memakai DOM dan state yang sama, jadi jawaban dan event ke Google Sheets identik. Tidak ada skor, timer, atau kata "ujian/nilai/gagal/salah" di halaman peserta ("nilai" hanya dipakai sebagai istilah Python, seperti di slide). Animasi kecil (CSS + Web Animations API, tanpa pustaka) hanya muncul sebagai jawaban atas aksi dan mati saat `prefers-reduced-motion: reduce`.

## Mode Kelas: kontrol

| Tombol | Aksi |
|---|---|
| → / PageDown | Putar langkah animasi berikutnya lalu berhenti. Jika semua langkah selesai: halaman berikutnya. Saat animasi berputar: langsung ke akhir langkah. |
| ← / PageUp | Kembali ke awal langkah sebelumnya. Di langkah 0: halaman sebelumnya (animasinya tampil di kondisi akhir). |
| Spasi | Putar ulang langkah saat ini. |
| Home / End | Halaman pertama / terakhir. |

Animasi tidak pernah berputar sendiri. Dengan `prefers-reduced-motion: reduce`, setiap → langsung menampilkan frame akhir langkah tanpa transisi.
Halaman S11 punya input skor: ketik 74/75/76 (atau tombol cepat), lalu tekan → untuk menelusuri jalurnya.

## Animasi (kelas-src/src/anim/anims.tsx)

| id | Slide | Langkah |
|---|---|---|
| `dekomposisi` | S6 | 3: masalah besar, pecah jadi 4 tugas, pertanyaan |
| `pola` | S7 | 4: Andi, Budi, Citra lewat aturan `skor ≥ 75?`, kesimpulan |
| `abstraksi` | S8 | 3: simpan, abaikan, tujuan berubah (kehadiran) |
| `flowchart` | S11 | 4: input, keputusan, output, selesai (prop `score`) |
| `variabel` | S14 | 5: `name`, `score = 85`, print, `score = 75`, print |
| `tipe` | S15 | 5: 17, 158.5, "Andi", True, ringkasan |
| `print85` | S19 | 3: output sama, kacamata tipe, `type()` |
| `komentar` | S17 | 5: komentar, assignment, print(score), string tiga kutip, print(message) |

## Build, dev, render

Semua dependensi lokal di `kelas-src/` (versi di-pin di `package.json` + `package-lock.json`). Node 20+.

```sh
cd kelas-src
npm ci                 # sekali
npm run dev            # pengembangan halaman kelas (Vite, http://localhost:5173/kelas.html)
npm run build          # menulis ../kelas.html (satu file, JS/CSS/logo inline)
npm run studio         # Remotion Studio untuk mengedit animasi
npm run render         # semua animasi -> ../video/<id>.mp4 (1920x1080, 30 fps, H.264)
npm run render -- flowchart-74 tipe   # hanya yang disebut; flowchart-<skor>
```

Render pertama mengunduh Chrome Headless Shell (sekitar 140 MB) ke cache Remotion. `video/` dan `node_modules/` di-.gitignore.
`src/logos.ts` dibuat oleh `node scripts/gen-logos.mjs` dari `brand/spi-logo-*.png`.

## Uji

```sh
python3 tests/test_latihan.py   # Playwright (Chromium), tampilan Daftar: layar nama, kuis, Run, autograder, tanpa angka skor, reset, offline
python3 tests/test_kuis.py      # tampilan Kuis: pilih tampilan, navigasi, lewati soal, ganti tampilan, payload identik, reduced-motion, overflow, rekaman GIF
python3 tests/test_sheets_sync.py  # server tiruan lokal sebagai SHEETS_URL: payload tiap event, antrean offline, ganti nama
node --test tests/test_code_gs.mjs  # sheets/Code.gs dengan SpreadsheetApp tiruan: kolom, upsert, validasi, rumus Rekap
python3 tests/test_kelas.py     # navigasi, langkah animasi, flowchart 74/75, reduced-motion, overflow
```
Uji Playwright memuat salinan `latihan.html` di folder sementara dengan `SHEETS_URL` dikosongkan atau diarahkan ke server tiruan (`tests/_salinan.py`), jadi tidak pernah menulis ke Sheet mentor. Uji menulis screenshot ke `screenshots/`.

## Lisensi Remotion

Remotion gratis untuk individu dan organisasi kecil. Organisasi dengan lebih dari 3 orang membutuhkan lisensi perusahaan (lihat https://www.remotion.dev/license). Catatan ini hanya informasi; tidak ada yang diubah terkait lisensi.
