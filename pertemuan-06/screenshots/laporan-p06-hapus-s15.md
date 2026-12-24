# P06: Hapus slide S15, renumber jadi 18 slide

## Yang dihapus
- Entry slide S15 lama ("Menguji simpan & muat (1/2)") dihapus dari `kelas-src/src/main.tsx`. Slide ini hanya kode statis yang berhenti di tengah blok `try:` tanpa `except` (tidak valid Python berdiri sendiri), dan isinya sudah utuh di S16 lama.

## Yang diubah
- S16 lama (sekarang S15 baru): judul diganti dari "Menguji simpan & muat (2/2)" menjadi "Menguji simpan & muat" (tanpa suffix (2/2) karena sekarang berdiri sendiri). `kind` disesuaikan dari "Lab kode - bagian 11" menjadi "Lab kode - bagian 10" (menggantikan nomor bagian 10 yang kosong akibat penghapusan).
- Renumber ref: S16→S15, S17→S16, S18→S17, S19→S18 (termasuk kondisi badge "Bonus - Opsional" yang sebelumnya `p.ref === 'S17'` jadi `p.ref === 'S16'`).
- Footer "NN/18" otomatis ikut karena dihitung dari `PAGES.length` (tidak ada hardcode).
- Referensi silang disesuaikan: teks "lihat S15-S16" / "dipanggil dari S15-S16" di slide S13 dan S14 (lama) diringkas jadi "lihat S15" / "dipanggil dari S15", karena sekarang hanya satu slide tunggal.
- `kelas-src/src/anim/anims.tsx`: label frame animasi "Lab kode · S16" → "Lab kode · S15" (TestSaveLoadDemo), "Bonus · S17" → "Bonus · S16" (BytesSeekTellDemo).
- `kelas-src/src/styles.css`: komentar referensi slide bonus (S18 → S16).
- `tests/test_kelas.py`: total halaman 19→18, `expect_refs` dipangkas jadi S1..S18, daftar `titles` index digeser (slide gabungan "simpan & muat" sekarang index 14 tanpa suffix, "bytes dan posisi" index 15, "Lab terpandu" index 16, "Tugas Hari 6" index 17), pengecekan badge bonus dipindah ke index 15, loop "demo mentor" dipangkas `range(18)`.
- `tests/scan_overflow.py`: komentar header "17 slide" → "18 slide" (kosmetik, assertion-nya memang sudah dinamis lewat `window.__kelas.total`).
- `tests/test_anim_sync.py` dan `tests/test_anim_container_clip.py` tidak perlu diubah karena keduanya membaca jumlah/animasi secara dinamis dari `window.__kelas`.

## Hasil build + test
- `npx vite build` (dari `kelas-src/`): sukses, `../kelas.html` ter-generate ulang.
- `python3 tests/test_kelas.py` → `TEST_KELAS OK`
- `python3 tests/test_anim_sync.py` → `ANIM SYNC + MASH TEST OK`
- `python3 tests/test_anim_container_clip.py` → `ANIM CONTAINER CLIP/OVERLAP CHECK OK (5 animasi diperiksa penuh)`
- `python3 tests/scan_overflow.py` → `SLIDES BERMASALAH: 0` (18 slide di-scan)

## Bukti screenshot
- `screenshots/p06-new-s15.png`: slide "Menguji simpan & muat" (tanpa "(2/2)"), footer "S15 - 15/18".
- `screenshots/p06-new-s18-last.png`: slide terakhir "Tugas Hari 6 dan exit ticket", footer "S18 - 18/18".
