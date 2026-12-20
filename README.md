# SPI Python Bootcamp — Companion Pertemuan 01-03

Companion interaktif untuk SPI Python Bootcamp, berisi materi dan latihan untuk Pertemuan 01, 02, dan 03.

`index.html` di root adalah beranda statis (tanpa build step) yang menghubungkan ketiga pertemuan — dibuka langsung di browser atau disajikan oleh static host mana pun.

Setiap folder `pertemuan-0N/` berisi:
- `kelas.html` — hasil build companion materi + animasi (siap dibuka langsung di browser).
- `latihan.html` — soal interaktif (kalau tersedia untuk pertemuan tersebut; saat ini hanya ada di `pertemuan-01`).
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

## Cara test lokal (beranda + semua materi)

Tidak perlu install apa pun selain Python. Dari root repo:

```sh
python3 -m http.server 8123
```

Lalu buka `http://localhost:8123/index.html` di browser. Semua link di beranda (`./pertemuan-0N/kelas.html`, `./pertemuan-01/latihan.html`) pakai path relatif sehingga jalan sama persis di static host apa pun, tanpa command build tambahan.

## Opsi deploy (sekali-jalan, tanpa build step)

Root repo ini murni static files (`index.html` + 3 folder `pertemuan-0N/`) — siap disajikan apa adanya oleh static host mana pun sebagai document root. Belum dieksekusi, hanya catatan opsi untuk Bagar putuskan sendiri:

- **GitHub Pages** — hanya tersedia kalau repo ini dibikin *public* (plan gratis GitHub tidak mendukung Pages untuk repo privat, sudah dicoba dan gagal dengan pesan "Your current plan does not support GitHub Pages for this repository"). Kalau nanti repo dibikin public: Settings → Pages → Deploy from branch → pilih `main` / root.
- **Netlify** — drag-drop folder root ini ke app.netlify.com/drop, atau dari folder ini: `netlify deploy --prod --dir .` (perlu akun Netlify + `netlify login` sekali).
- **Vercel** — dari folder ini: `vercel deploy --prod` (perlu akun Vercel + `vercel login` sekali; Vercel otomatis mendeteksi sebagai static site, tidak perlu konfigurasi build).

File `netlify.toml` dan `vercel.json` minimal disertakan di root supaya kedua CLI di atas langsung mengenali ini sebagai static site tanpa command build, kalau Bagar mau pakai salah satunya.

## Catatan

- `pertemuan-01/latihan.html` dan `pertemuan-01/sheets/SETUP.md` memuat URL Google Apps Script (Sheets endpoint) untuk mencatat hasil latihan — perlakukan sebagai sensitif meski repo ini private.
- `pertemuan-02` dan `pertemuan-03` belum punya `latihan.html` — beranda menampilkan tombol latihan dalam keadaan nonaktif untuk keduanya sampai tersedia.
