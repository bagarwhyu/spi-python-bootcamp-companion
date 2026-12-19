# Setup Google Sheets untuk latihan.html

Hasilnya: setiap jawaban peserta masuk ke Google Sheet milikmu. Peserta tidak melihat skor; skor hanya ada di Sheet.
Waktu: sekitar 10 menit, sekali saja. Butuh akun Google.

## Langkah

1. Buka https://sheets.new, lalu beri nama spreadsheet, mis. `SPI Bootcamp Latihan`.
2. Klik menu **Ekstensi → Apps Script**. Tab baru terbuka berisi file `Kode.gs` (atau `Code.gs`).
3. Hapus semua isi editor, lalu tempel seluruh isi `sheets/Code.gs` dari repo ini. Klik ikon **Simpan** (disket).
4. Opsional, sebelum kelas: pilih fungsi `siapkan` di dropdown atas editor, klik **Jalankan**, lalu klik **Tinjau izin → pilih akunmu → Lanjutan → Buka (tidak aman) → Izinkan**. Tab `Jawaban`, `Peserta`, dan `Rekap` langsung dibuat. Kalau dilewati, tab dibuat saat kiriman pertama masuk.
5. Klik **Terapkan (Deploy) → Deployment baru**. Klik ikon roda gigi di samping "Pilih jenis", pilih **Aplikasi web (Web app)**.
6. Isi: **Jalankan sebagai (Execute as): Saya (Me)**, **Yang memiliki akses (Who has access): Siapa saja (Anyone)**. Klik **Terapkan**, lalu izinkan akses jika diminta (sama seperti langkah 4).
7. Salin **URL aplikasi web** (berakhiran `/exec`). Buka URL itu di browser: harus tampil `{"status":"ok",...}`.
8. Buka `latihan.html` dengan editor teks. Di bagian paling atas, isi `const SHEETS_URL = '';` dengan URL tadi, mis. `const SHEETS_URL = 'https://script.google.com/macros/s/AKfy.../exec';`. Simpan.
9. Uji: buka `latihan.html`, isi nama `Uji Mentor`, jawab satu soal. Indikator di bar atas harus berubah menjadi **Tersimpan**. Di Sheet, tab `Jawaban` berisi baris baru dan tab `Peserta` berisi `Uji Mentor`. Hapus baris uji itu sebelum kelas.
10. Bagikan `latihan.html` yang sudah diisi URL ke peserta.

## Ekspor ke Excel

Di Google Sheet: **File → Download → Microsoft Excel (.xlsx)**. Ketiga tab ikut terunduh; tab `Rekap` berisi nilai hasil rumus saat diunduh.

## Isi tiap tab

| Tab | Isi |
|---|---|
| `Jawaban` | Satu baris per kiriman: `waktu_server`, `participant_id`, `nama`, `kode_kelas`, `pertemuan`, `id_soal`, `bagian`, `benar`, `percobaan_ke`, `pakai_petunjuk`, `lihat_contoh_jawaban`, `jawaban` (maks 5000 karakter), lalu `jenis` (`buka_sesi`, `periksa`, `petunjuk`, `lihat_jawaban`, `selesai`, `reset`), `waktu_klien`, `event_id`. Kolom `benar` hanya terisi untuk `periksa`. |
| `Peserta` | Satu baris per peserta per pertemuan, diperbarui setiap kiriman: `nama`, `kode_kelas`, `pertama_dibuka`, `terakhir_aktif`, `soal_dijawab`, `soal_benar`, `skor`, `skor_maks`, `selesai`, skor per bagian (`bagian_1` … `bagian_7`, `ekstra`), `seq_terakhir`. |
| `Rekap` | Hanya rumus: per kelas (jumlah peserta, rata-rata soal dijawab, rata-rata/terendah/tertinggi skor), jumlah peserta yang selesai per kelas, dan per soal (kali diperiksa, diperiksa benar, peserta mencoba, lihat jawaban). |

Skor maksimum Pertemuan 01 adalah 57 poin. Kuis pilihan ganda dihitung dari pilihan pertama, soal cocokkan/susun dari Periksa terakhir, lab dari jumlah kriteria yang lulus (6).

## Perlu diketahui

- **URL web app bisa dipakai siapa pun yang mengetahuinya.** URL itu tertulis di `latihan.html`, jadi peserta yang membuka kode sumber bisa melihatnya dan mengirim data palsu. Jangan simpan data sensitif (nomor HP, alamat, nilai rapor) di Sheet ini.
- Token kelas (opsional): isi `KELAS_TOKEN` di Code.gs dan `SHEETS_TOKEN` di latihan.html dengan teks yang sama. Ini hanya menyaring kiriman nyasar, bukan pengaman, karena token juga terbaca di `latihan.html`.
- Code.gs menolak kiriman di atas 50 KB, nama di luar 3–60 karakter, dan jenis event yang tidak dikenal. Teks yang diawali `=`, `+`, `-`, `@` disimpan sebagai teks, bukan rumus.
- Jika internet peserta putus, jawaban menunggu di browser peserta (indikator **Menunggu koneksi**) dan terkirim otomatis saat tersambung lagi atau saat halaman dibuka lagi. Jawaban yang belum terkirim hilang jika peserta menghapus data browser sebelum online.
- Mengubah Code.gs setelah deploy: **Terapkan → Kelola deployment → ikon pensil → Versi: Versi baru → Terapkan**. URL tetap sama.
- Apps Script punya kuota untuk akun gratis (lihat https://developers.google.com/apps-script/guides/services/quotas). latihan.html mengirim event secara berkelompok (maks 25 per kiriman), jadi satu peserta biasanya memakai puluhan kiriman per pertemuan. Untuk kelas yang sangat besar, cek kuota itu dulu.
