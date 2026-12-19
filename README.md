# SPI Python Bootcamp — Companion Pertemuan 01-03

Companion interaktif untuk SPI Python Bootcamp, berisi materi dan latihan untuk Pertemuan 01, 02, dan 03.

Setiap folder `pertemuan-0N/` berisi:
- `kelas.html` — hasil build companion materi + animasi (siap dibuka langsung di browser).
- `latihan.html` — soal interaktif (kalau tersedia untuk pertemuan tersebut).
- `kelas-src/` — source code sebelum di-build (Vite).
- `tests/`, `screenshots/`, `brand/`, `referensi/` — pendukung pengembangan dan bukti QA.

## Cara build ulang

Setiap pertemuan punya source Vite sendiri:

```sh
cd pertemuan-0N/kelas-src
npm install
npx vite build
```

Hasil build akan menghasilkan ulang `kelas.html` (dan `latihan.html` kalau ada) di folder induk `pertemuan-0N/`.

## Catatan

- `pertemuan-01/latihan.html` dan `pertemuan-01/sheets/SETUP.md` memuat URL Google Apps Script (Sheets endpoint) untuk mencatat hasil latihan — perlakukan sebagai sensitif meski repo ini private.
