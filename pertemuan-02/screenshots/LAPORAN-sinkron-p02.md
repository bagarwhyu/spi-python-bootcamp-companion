# Revisi sinkron: baris kode (mata) + langkah animasi berjalan serentak
Satu titik kontrol per slide: `AnimStage` (ctl) memegang `line` (baris terbaca) + `completed` (langkah anim). `next()` -> reader.set(line) DAN playRange ke `meta.lineMap[line-1]` pada panggilan yang sama. `prev()` memundurkan keduanya. Indikator "Langkah N/M" = baris gabungan (M = jumlah baris kode).
Pemetaan (lineMap kumulatif, per baris kode -> langkah anim selesai):
- S8 listIndex (5 baris/4 langkah): [1,2,3,4,4]
- S9 listEdit (7/6; langkah "scores[1]=72" dipisah dari "tiga kotak"): [1,2,3,4,5,6,6]
- S11 tuple (4/3; ditambah baris komentar `# coordinates[0] = 10` = tolak ubah): [1,2,2,3]
- S12 set (5/5): [3,3,4,5,5] (baris 1 = 3 langkah awal music/sports/music melebur sekaligus; len() tak punya langkah sendiri)
- S13 dict (6/6): [3,3,4,5,6,6]
- S14 mutable (8/6; anim dipecah jadi 6 langkah: name, other_name, upper, scores, other_scores, append): [1,2,3,4,5,6,6,6]
- S15 records (9/6; kode ditambah baris append Dina): [0,1,2,3,4,5,6,6,6]
Bukti: test_gsap.py/test_interpreter.py menegaskan tiap tekanan -> read==k, anim completed==lineMap[k-1] seketika; screenshots/sync/sync-*.png.
