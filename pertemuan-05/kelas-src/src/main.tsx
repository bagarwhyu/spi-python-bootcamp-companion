// Halaman kelas Pertemuan 05 (errors & exception handling) sebagai slide 1920x1080 yang dinavigasi dengan
// panah kanan/kiri, pola yang sama dengan Pertemuan 01-04. Animasi konsep (Remotion) didaftarkan ke
// `ctl` lewat AnimStage: satu ArrowRight memajukan SATU baris kode (mata InterpreterReader) dan langkah
// animasi yang dipetakan sekaligus -- tidak ada tombol terpisah.
import React, {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import './styles.css';
import {ANIMS} from './anim/anims';
import {AnimCtl, AnimStage} from './AnimStage';
import {LiveDemo} from './LiveDemo';
import {LOGO_WHITE} from './logos';
import {InterpreterReader, ReaderCtl, ReaderCtx} from './InterpreterReader';
import {collectBlocks, hide, pageIn, show, showAll, titleIn, unhide} from './motion';

const animMap = Object.fromEntries(ANIMS.map((a) => [a.id, a]));

type Ctx = {stage: (id: string) => React.ReactNode};
type Page = {ref: string; kind: string; title: string; anim?: string; cover?: boolean; body: (ctx: Ctx) => React.ReactNode};

/** Blok "kode + penjelasan per baris" (skema Interpreter membaca) di kiri, output & konsep di kanan.
 *  Tinggi panel breakdown dihitung dari ruang yang benar-benar tersisa di bawah blok kode. */
const Example: React.FC<{id: string; code: string; output: string; lines: string[]; concept: string}> = ({id, code, output, lines, concept}) => {
  const demoWrapRef = useRef<HTMLDivElement>(null);
  const [breakdownMax, setBreakdownMax] = useState<number | undefined>(undefined);

  useLayoutEffect(() => {
    const recalc = () => {
      const demoWrap = demoWrapRef.current;
      const canvas = demoWrap?.closest('.canvas') as HTMLElement | null;
      if (!demoWrap || !canvas) return;
      const canvasRect = canvas.getBoundingClientRect();
      const demoRect = demoWrap.getBoundingClientRect();
      const scale = canvasRect.height / 1000;
      if (scale <= 0) return;
      const outPanel = demoWrap.parentElement?.nextElementSibling as HTMLElement | null;
      const stacked = !!outPanel && outPanel.getBoundingClientRect().top >= demoRect.bottom - 1;
      const reserve = stacked ? outPanel!.getBoundingClientRect().height + 12 * scale : 0;
      const availableOnScreen = canvasRect.bottom - demoRect.bottom - 24 - reserve;
      setBreakdownMax(Math.max(120, Math.round(availableOnScreen / scale)));
    };
    recalc();
    const settle = window.setTimeout(recalc, 300);
    window.addEventListener('resize', recalc);
    return () => { window.clearTimeout(settle); window.removeEventListener('resize', recalc); };
  }, [id, code]);

  return (
    <div className="example two">
      <div>
        <div ref={demoWrapRef}><LiveDemo key={id} id={id} code={code} /></div>
        <InterpreterReader id={id} code={code} notes={lines} maxHeight={breakdownMax} />
      </div>
      <div className="panel">
        <div className="panel-h">Output yang diharapkan</div>
        <pre className="out">{output}</pre>
        <div className="panel-h">Konsep</div>
        <p>{concept}</p>
      </div>
    </div>
  );
};

/** Panel statis (bukan InterpreterReader) yang menampilkan isi FILE grades.py secara kumulatif di
 *  Google Colab -- konteks bahwa function baru ditambahkan DI ATAS function yang sudah ada dari
 *  Pertemuan 04, lewat %%writefile yang sama (lihat aturan #10). */
const FileCell: React.FC<{title: string; code: string}> = ({title, code}) => (
  <div className="colab-cell file-cell">
    <div className="colab-cell-h">{title}</div>
    <pre>{code}</pre>
  </div>
);

/** Dua sel Colab berdampingan untuk tiga kegagalan (S3): tiap panel contoh ringkas + label jenis. */
const ThreeFailures: React.FC = () => (
  <div className="three-up">
    <div className="fail-card fail-syntax">
      <p className="fail-tag">Syntax error</p>
      <pre>{'if score > 75\n    print("Lulus")'}</pre>
      <p className="fail-note">Lupa titik dua (<code>:</code>) setelah <code>if</code> -- program bahkan TIDAK BISA MULAI, gagal di-parse sebelum baris mana pun dijalankan.</p>
    </div>
    <div className="fail-card fail-runtime">
      <p className="fail-tag">Runtime exception</p>
      <pre>{'score = int("eighty")'}</pre>
      <p className="fail-note">Program MULAI jalan, tapi berhenti di TENGAH karena <code>ValueError</code> -- baris sebelum ini sempat tereksekusi.</p>
    </div>
    <div className="fail-card fail-logic">
      <p className="fail-tag">Logical bug</p>
      <pre>{'if score > 75:\n    return "Pass"  # maksudnya >='}</pre>
      <p className="fail-note">Program JALAN SAMPAI SELESAI tanpa error apa pun -- tapi skor 75 dicap "Retry" padahal seharusnya lolos. Paling susah ditemukan karena tidak ada pesan error.</p>
    </div>
  </div>
);

/** Tabel S10: ringkasan jenis exception, sudah Bahasa Indonesia di sumber -- dirapikan jadi tabel. */
const ExceptionTable: React.FC = () => (
  <table className="tbl">
    <thead><tr><th>Nama Error</th><th>Penyebab</th></tr></thead>
    <tbody>
      <tr><td><code>KeyError</code></td><td>Field yang dimasukkan tidak ditemukan dalam dictionary.</td></tr>
      <tr><td><code>ValueError</code></td><td>Input yang seharusnya berupa angka bulat diisi dengan nilai yang tidak valid, misalnya huruf.</td></tr>
      <tr><td><code>IndexError</code></td><td>Indeks yang dimasukkan berada di luar batas indeks list.</td></tr>
      <tr><td><code>ZeroDivisionError</code></td><td>Melakukan pembagian dengan angka nol.</td></tr>
      <tr><td><code>Exception</code></td><td>Terjadi error lain yang tidak ditangani secara spesifik oleh except sebelumnya.</td></tr>
    </tbody>
  </table>
);

const PAGES: Page[] = [
  {ref: 'S1', kind: '', title: 'Errors & Exception Handling', cover: true, body: () => null},
  {ref: 'S2', kind: 'Materi inti - bagian 1', title: 'Ulasan dan tujuan', body: () => (
    <div className="lead-wrap">
      <p className="lead">Function get_grade kita bekerja mulus untuk skor yang valid. Tapi bagaimana kalau seorang guru salah ketik "delapan puluh" alih-alih angka, atau memasukkan -1, atau 101?</p>
      <p className="lead muted" style={{marginTop: 18}}>Di pertemuan ini kita akan: membedakan syntax error, exception (runtime), dan logical bug; belajar membaca error lewat traceback; lalu menggabungkan validasi (memeriksa logika nilai) dengan exception handling (menangkap kegagalan saat program berjalan) yang tepat sasaran -- bukan asal menangkap semua error.</p>
    </div>
  )},
  {ref: 'S3', kind: 'Materi inti - bagian 2', title: 'Tiga jenis kegagalan yang berbeda', body: () => (
    <div className="no-reveal">
      <p className="body-l muted" style={{marginBottom: 16}}>Program bisa gagal dengan cara yang terlihat mirip, tapi penyebab dan efeknya jauh berbeda:</p>
      <ThreeFailures />
    </div>
  )},
  {ref: 'S4', kind: 'Lab kode - bagian 1', title: 'Membaca traceback', body: () => (
    <div className="no-reveal">
      <Example id="s4"
        code={'# Error yang disengaja -- jalankan terpisah.\nscore = int("eighty")\nprint(score)'}
        output={'Traceback (most recent call last):\n  ...\nValueError: invalid literal for int() with base 10: \'eighty\''}
        lines={['Comment -- ditulis sebagai catatan untuk pembaca, DILEWATI Python sepenuhnya, bukan bagian dari error di bawah ini.', 'int("eighty") gagal karena "eighty" bukan representasi angka -- exception dilempar di baris ini.', 'Baris ini TIDAK PERNAH dicapai -- program sudah berhenti pada baris sebelumnya, sebelum print sempat jalan.']}
        concept="Baca traceback dari BAWAH ke atas: baris terakhir biasanya jenis exception + pesannya, baris-baris di atasnya menunjukkan baris kode (nomor baris) yang memicunya. Cari dulu baris yang menunjuk ke kode kita sendiri, pahami PENYEBABNYA, baru putuskan apakah perlu try/except -- tampilan detail traceback bisa sedikit berbeda tergantung environment, termasuk di Google Colab." />
    </div>
  )},
  {ref: 'S5', kind: 'Lab kode - bagian 2', title: 'Menangani ValueError secara spesifik', anim: 'valueErrorDemo', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s5"
          code={'try:\n    score = int("eighty")\n    print(score)\nexcept ValueError:\n    print("Enter a whole number.")'}
          output={'Enter a whole number.'}
          lines={['try membungkus operasi yang BERPOTENSI gagal -- kode di dalamnya tetap dicoba dijalankan dulu.', 'int("eighty") gagal mengonversi; exception ValueError dilempar DI SINI, baris setelahnya langsung dilewati.', 'Baris ini TIDAK PERNAH dicapai -- try berhenti seketika begitu exception muncul.', 'except ValueError HANYA menangkap jenis itu -- exception lain yang tidak terkait tetap akan muncul apa adanya.', 'Pesan ramah yang ditampilkan ke pengguna, menggantikan traceback mentah.']}
          concept="except ValueError MENANGANI jenis exception itu saja; exception lain (mis. TypeError) tidak ikut tertangkap oleh except ini, jadi tetap akan muncul sebagai error." />
      </div>
      {ctx.stage('valueErrorDemo')}
    </div>
  )},
  {ref: 'S6', kind: 'Lab kode - bagian 3', title: 'Pembagian dengan nol', anim: 'zeroDivisionDemo', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s6"
          code={'try:\n    print(10 / 0)\nexcept ZeroDivisionError:\n    print("Cannot divide by zero.")'}
          output={'Cannot divide by zero.'}
          lines={['try membungkus pembagian yang penyebutnya BISA SAJA nol.', '10 / 0 tidak pernah valid di Python -- ZeroDivisionError dilempar seketika sebelum print menampilkan apa pun.', 'except ZeroDivisionError menangkap TEPAT jenis error ini.', 'Pesan ramah tercetak; program tidak berhenti paksa.']}
          concept="Penyebut yang tidak valid sebenarnya bisa dicegah lebih awal dengan if-check untuk kasus yang sudah diketahui (mis. mengecek penyebut == 0 sebelum membagi) -- except di sini tetap berguna sebagai jaring pengaman." />
      </div>
      {ctx.stage('zeroDivisionDemo')}
    </div>
  )},
  {ref: 'S7', kind: 'Lab kode - bagian 4', title: 'Indeks dan key yang tidak valid', anim: 'indexKeyErrorDemo', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s7"
          code={'names = ["Andi", "Budi"]\ntry:\n    print(names[5])\nexcept IndexError:\n    print("Invalid index.")\n\nstudent = {"name": "Andi"}\ntry:\n    print(student["score"])\nexcept KeyError:\n    print("Missing score.")'}
          output={'Invalid index.\nMissing score.'}
          lines={['names hanya punya dua elemen, indeks valid 0 dan 1 (plus indeks negatif -1, -2).', 'try membungkus akses indeks yang mungkin di luar jangkauan.', 'names[5] memicu IndexError karena indeks 5 tidak ada di list ini.', 'except IndexError menangkap tepat jenis error akses-indeks ini.', 'Pesan ramah untuk kasus indeks di luar jangkauan.', 'student hanya punya key "name", tidak punya key "score".', 'try membungkus akses key yang mungkin tidak ada.', 'student["score"] memicu KeyError karena key itu tidak ada di dictionary ini.', 'except KeyError menangkap tepat jenis error akses-key ini.', 'Pesan ramah untuk kasus key yang hilang.']}
          concept="Indeks list valid dari 0 sampai len(list)-1 (plus indeks negatif valid); key dictionary yang WAJIB ada sebaiknya divalidasi secara eksplisit -- pakai .get() hanya untuk key yang memang opsional." />
      </div>
      {ctx.stage('indexKeyErrorDemo')}
    </div>
  )},
  {ref: 'S8', kind: 'Lab kode - bagian 5', title: 'File yang tidak ditemukan', body: () => (
    <div className="no-reveal">
      <Example id="s8"
        code={'try:\n    with open("missing_demo.txt", "r", encoding="utf-8") as file:\n        print(file.read())\nexcept FileNotFoundError:\n    print("File not found.")'}
        output={'File not found.'}
        lines={['try membungkus pembukaan file yang mungkin belum ada.', 'with/open membuka file ini dengan aman -- baru PREVIEW singkat di sini, dibahas lengkap di Pertemuan 06.', 'Baris ini tidak pernah dicapai kalau file-nya memang belum ada.', 'except FileNotFoundError menangkap kasus file yang tidak ditemukan.', 'Pesan ramah menggantikan traceback mentah.']}
        concept="Di Google Colab, file biasanya hidup sementara di /content/ (hilang saat runtime di-reset) kecuali Google Drive di-mount -- detail mounting Drive di luar cakupan pertemuan ini." />
    </div>
  )},
  {ref: 'S9', kind: 'Materi inti - bagian 3', title: 'Validasi versus exception handling', anim: 'validationVsExceptions', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s9"
          code={'try:\n    score = int(input("Score: "))\nexcept ValueError:\n    print("Enter a whole number.")\nelse:\n    if 0 <= score <= 100:\n        print("Valid score:", score)\n    else:\n        print("Score must be 0-100.")'}
          output={'input 101 -> Score must be 0-100.\ninput "abc" -> Enter a whole number.\ninput 75 -> Valid score: 75'}
          lines={['try membungkus konversi input yang bisa gagal FORMATnya.', 'int(input()) menangani masalah FORMAT, misalnya kalau diisi "abc".', 'except ValueError menangkap kalau konversi gagal.', 'Pesan untuk input yang formatnya tidak valid.', 'else jalan HANYA kalau try di atasnya TIDAK ADA exception sama sekali.', 'Validasi rentang (0-100) menangani nilai yang formatnya benar tapi SECARA LOGIKA tidak masuk akal.', 'Pesan untuk skor yang valid dan masuk rentang.', 'Jalur alternatif kalau rentangnya salah.', 'Pesan untuk skor yang formatnya benar tapi di luar rentang (mis. -1 atau 101).']}
          concept="Konversi (int()) menangani masalah FORMAT input, sementara validasi rentang menangani nilai yang formatnya benar tapi secara logika tidak masuk akal -- dua hal berbeda, butuh penanganan berbeda." />
      </div>
      {ctx.stage('validationVsExceptions')}
    </div>
  )},
  {ref: 'S10', kind: 'Materi inti - bagian 4', title: 'Ringkasan jenis exception', body: () => (
    <div className="no-reveal">
      <p className="body-l muted" style={{marginBottom: 16}}>Lima jenis exception yang sudah kita pakai sejauh ini:</p>
      <ExceptionTable />
    </div>
  )},
  {ref: 'S11', kind: 'Lab kode - bagian 6', title: 'Update grades.py (1/2): validate_score', anim: 'validateScoreRaise', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <FileCell title="Cell 1 (lanjutan) -- %%writefile grades.py"
          code={'%%writefile grades.py\ndef validate_score(score):\n    if type(score) is not int or not 0 <= score <= 100:\n        raise ValueError("...")\n    return score\n\ndef get_grade(score):\n    ...\n\ndef is_passed(score):\n    ...'} />
        <Example id="s11"
          code={'def validate_score(score):\n    if type(score) is not int or not 0 <= score <= 100:\n        raise ValueError("Score must be a whole number from 0 to 100.")\n    return score'}
          output={'(dipanggil dari file lain sebelum proses klasifikasi nilai, lihat S13-S14)'}
          lines={['validate_score ditambahkan DI ATAS get_grade dan is_passed yang sudah ada dari Pertemuan 04, di cell %%writefile grades.py yang sama.', 'Dua syarat sekaligus: type(score) is int SENGAJA menolak float dan Boolean juga (bukan cuma non-angka), dan rentang 0-100.', 'raise melempar exception itu sendiri -- function bilang "saya tidak bisa lanjut karena input ini tidak valid" (berbeda dari except yang MENANGKAP).', 'Baris ini hanya tercapai kalau kedua syarat di atas aman -- score dikembalikan apa adanya.']}
          concept="raise dipakai function untuk melempar exception sendiri, bukan menangkapnya. Dalam project nanti, panggil validate_score SEBELUM proses klasifikasi nilai, tepat di titik input-nya." />
      </div>
      {ctx.stage('validateScoreRaise')}
    </div>
  )},
  {ref: 'S12', kind: 'Lab kode - bagian 7', title: 'Update grades.py (2/2): clean_name', body: () => (
    <div className="no-reveal">
      <FileCell title="Cell 1 (lanjutan lagi) -- %%writefile grades.py"
        code={'%%writefile grades.py\ndef validate_score(score):\n    ...\n\ndef clean_name(name):\n    name = name.strip()\n    if not name:\n        raise ValueError("Enter a student name.")\n    return name\n\ndef get_grade(score):\n    ...\n\ndef is_passed(score):\n    ...'} />
      <Example id="s12"
        code={'def clean_name(name):\n    name = name.strip()\n    if not name:\n        raise ValueError("Enter a student name.")\n    return name\n\nprint(clean_name("  Andi  "))'}
        output={'Andi'}
        lines={['clean_name mengharapkan input berupa string -- function ini ditambahkan juga ke grades.py, di cell yang sama.', 'strip() membuang spasi di depan dan belakang nama.', 'Nama yang isinya CUMA spasi akan jadi string kosong setelah strip() -- harus ditolak juga, bukan cuma nama yang benar-benar kosong.', 'Nama yang sudah bersih dikembalikan.', 'Memanggil clean_name dengan nama yang ada spasi ekstra di kedua sisinya.']}
        concept="clean_name menolak nama kosong ATAU nama yang isinya cuma spasi -- keduanya tidak berguna sebagai nama siswa." />
    </div>
  )},
  {ref: 'S13', kind: 'Lab kode - bagian 8', title: 'Membangun safe_input.py (file baru)', body: () => (
    <div className="no-reveal">
      <Example id="s13"
        code={'from grades import clean_name, validate_score, get_grade, is_passed\n\ntry:\n    name = clean_name(input("Name: "))\n    score = validate_score(int(input("Score: ")))\nexcept ValueError:\n    print("Enter a nonblank name and a whole-number score from 0 to 100.")\nelse:\n    print(name, get_grade(score))\n    print("Pass" if is_passed(score) else "Retry")'}
        output={'Andi, 75 -> "Andi C" lalu "Pass"\nAndi, 101 atau Andi, "abc" -> pesan error ramah yang sama'}
        lines={['Mengimpor EMPAT function dari grades.py -- file baru ini (safe_input.py) adalah cell terpisah di Colab.', 'try membungkus HANYA operasi yang memang diperkirakan bisa gagal -- bukan seluruh program.', 'clean_name menolak nama kosong SEBELUM sampai ke prompt skor -- kalau nama gagal, skor tidak pernah ditanyakan.', 'validate_score menolak skor yang bukan 0-100 atau bukan angka bulat.', 'except ValueError menangkap KEDUA jenis kegagalan di atas (nama kosong atau skor tidak valid) dengan satu pesan.', 'Pesan ramah tunggal untuk kedua jenis kegagalan validasi.', 'else jalan hanya kalau try di atasnya benar-benar bersih dari exception.', 'Mencetak nama dan huruf nilai.', 'Mencetak status lulus berdasarkan is_passed.']}
        concept="Jaga blok try tetap fokus HANYA ke operasi yang memang diperkirakan bisa gagal (clean_name dan validate_score) -- jangan taruh seluruh program di dalam try." />
    </div>
  )},
  {ref: 'S14', kind: 'Lab kode - bagian 9', title: 'Mengulang sampai input valid', anim: 'loopUntilValid', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s14"
          code={'from grades import validate_score\n\nwhile True:\n    try:\n        score = validate_score(int(input("Score: ")))\n    except ValueError:\n        print("Enter a whole number from 0 to 100.")\n    else:\n        break\n\nprint("Accepted:", score)'}
          output={'"abc", 101, 75 -> dua pesan ramah, lalu "Accepted: 75"'}
          lines={['Mengimpor validate_score dari grades.py.', 'while True: loop yang terus berulang sampai ada break.', 'try membungkus satu percobaan input.', 'validate_score(int(input())) -- bisa gagal di dua tempat: konversi int() atau validate_score sendiri.', 'except ValueError menangkap kegagalan dari percobaan ini.', 'Pesan ramah, lalu loop kembali ke atas karena belum ada break.', 'else jalan HANYA kalau try di atasnya tidak melempar exception sama sekali.', 'break keluar dari while True -- satu-satunya jalan keluar loop ini.', 'Baris ini dicapai setelah loop berhenti, score sudah pasti valid.']}
          concept="break keluar dari loop HANYA setelah input valid diterima (lewat else) -- menggabungkan konsep loop Pertemuan 03 dengan exception handling Pertemuan 05." />
      </div>
      {ctx.stage('loopUntilValid')}
    </div>
  )},
  {ref: 'S15', kind: 'Lab kode - bagian 10', title: 'Opsional: else dan finally', anim: 'elseFinallyDemo', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s15"
          code={'try:\n    score = int("80")\nexcept ValueError:\n    print("Invalid score")\nelse:\n    print("Score:", score)\nfinally:\n    print("Validation finished")'}
          output={'Score: 80\nValidation finished'}
          lines={['try mengonversi "80" -- berhasil tanpa exception.', 'score = int("80") berjalan mulus.', 'except ValueError di sini TIDAK dieksekusi karena tidak ada exception yang muncul.', 'Baris ini juga tidak dieksekusi di jalur ini.', 'else jalan karena try di atasnya bersih dari exception.', 'Mencetak hasil konversi yang berhasil.', 'finally SELALU jalan, apa pun yang terjadi di try/except/else.', 'Pesan "beres-beres" yang pasti tercetak.']}
          concept="finally SELALU jalan saat keluar dari try (baik exception ketangkep, tidak ketangkep, atau tidak ada exception sama sekali) -- biasa dipakai untuk cleanup; untuk urusan file, with (S8) lebih disarankan daripada finally manual." />
      </div>
      {ctx.stage('elseFinallyDemo')}
    </div>
  )},
  {ref: 'S16', kind: 'Lab terpandu', title: 'Lab terpandu: input nilai yang tangguh', body: () => (
    <div className="lead-wrap">
      <p className="lead">Langkah-langkah lab hari ini:</p>
      <ul className="qs">
        <li>Mulai dengan input yang VALID dulu, pastikan alurnya benar sebelum menguji kasus gagal.</li>
        <li>Sengaja masukkan "abc", nama kosong, -1, dan 101 -- identifikasi check mana yang menangkap tiap kasus.</li>
        <li>Uji juga batas-batas: 0, 74, 75, 100 -- pastikan grade dan status pass-nya benar persis di ambang.</li>
        <li>Pastikan input valid tetap menghasilkan grade yang benar, tidak terganggu oleh validasi baru.</li>
        <li>Tambahkan HANYA handler yang spesifik/bertarget (mis. except ValueError), hindari except: polos/bare tanpa jenis exception -- itu akan menelan semua error termasuk yang tidak terduga, menyulitkan debugging.</li>
      </ul>
    </div>
  )},
  {ref: 'S17', kind: 'Penutup', title: 'Tugas Hari 5 dan exit ticket', body: () => (
    <div className="lead-wrap">
      <p className="lead">10 poin tugas hari ini:</p>
      <ul className="qs">
        <li>Tunjukkan 2 contoh kegagalan yang berbeda dan jelaskan pesan errornya (2 poin).</li>
        <li>Validasi skor harus bilangan bulat dan nama tidak boleh kosong (4 poin).</li>
        <li>Hasilkan grade dan status pass yang benar untuk nilai valid, dengan minimal 6 test (3 poin).</li>
        <li>Jelaskan beda validasi vs exception handling dengan kata-kata sendiri (1 poin).</li>
      </ul>
      <p className="lead muted" style={{marginTop: 20}}>Submit safe_input.py dan grades.py.</p>
      <p className="lead muted" style={{marginTop: 28}}>Exit ticket: kenapa skor 101 tetap harus ditolak oleh validasi, padahal int("101") berhasil (tidak error)?</p>
    </div>
  )},
];

type Fit = {scale: number; areaH: number; touch: boolean; portrait: boolean};
function computeFit(): Fit {
  const vw = document.documentElement.clientWidth;
  const vh = window.visualViewport?.height || window.innerHeight;
  const portrait = vh > vw;
  const touch = portrait || matchMedia('(pointer: coarse)').matches;
  const navH = touch && !portrait ? 68 : 0;
  const areaH = portrait ? Math.round((1080 * vw) / 1920) : vh - navH;
  const scale = portrait ? vw / 1920 : Math.min(vw / 1920, areaH / 1080);
  return {scale, areaH, touch, portrait};
}

const App: React.FC = () => {
  const [page, setPage] = useState(0);
  const [entry, setEntry] = useState<'start' | 'end'>('start');
  const [fit, setFit] = useState<Fit>(() => computeFit());
  const pageRef = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const blocks = useRef<HTMLElement[]>([]);
  const shown = useRef(0);
  const ctl = useRef<AnimCtl | null>(null);
  const reader = useRef<ReaderCtl | null>(null);

  useEffect(() => {
    const calc = () => setFit(computeFit());
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);

  const go = useCallback((n: number, how: 'start' | 'end' = 'start') => {
    const x = Math.max(0, Math.min(PAGES.length - 1, n));
    pageRef.current = x;
    ctl.current = null;
    reader.current = null;
    setEntry(how);
    setPage(x);
  }, []);

  const next = useCallback(() => {
    if (ctl.current ? ctl.current.next() : reader.current?.next()) return;
    if (shown.current < blocks.current.length) { show(blocks.current[shown.current++]); return; }
    go(pageRef.current + 1, 'start');
  }, [go]);
  const prev = useCallback(() => {
    if (ctl.current ? ctl.current.prev() : reader.current?.prev()) return;
    if (shown.current > 0) { unhide(blocks.current[--shown.current]); return; }
    go(pageRef.current - 1, 'end');
  }, [go]);

  useEffect(() => {
    const stage = root.current?.querySelector('.stage') as HTMLElement | null;
    const list = collectBlocks(root.current?.querySelector('.body') || null);
    blocks.current = list;
    shown.current = 0;
    if (list.length) hide(list); else showAll(list);
    pageIn(stage, 0);
    titleIn(stage);
  }, [page]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('textarea, input, button')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(PAGES.length - 1);
      else if (e.key === ' ') { e.preventDefault(); (ctl.current ?? reader.current)?.replay(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, go]);

  useEffect(() => {
    (window as any).__kelas = {
      page: () => pageRef.current,
      total: PAGES.length,
      pages: PAGES.map((p) => ({ref: p.ref, title: p.title, anim: p.anim || null})),
      anim: () => (ctl.current ? ctl.current.info() : null),
      goto: (n: number) => go(n),
    };
  }, [go]);

  const p = PAGES[page];
  const ctx: Ctx = {
    stage: (id) => <AnimStage key={`${page}-${id}`} ref={(r) => { ctl.current = r; }} meta={animMap[id]} initial={entry} />,
  };
  const readerCtx = {reg: reader, entry};

  return (
    <div className={`viewport${fit.portrait ? ' portrait' : ''}`}>
      <div className="stage-area" style={{height: fit.areaH}}>
        <div className="stage" ref={root} style={{transform: `translate(-50%, -50%) scale(${fit.scale})`}}>
          {p.cover ? (
            <section className="cover">
              <img className="cover-logo" src={LOGO_WHITE} alt="Sekolah Programming Indonesia" />
              <p className="cover-kicker">Holiday New Year Bootcamp</p>
              <h1>{p.title}</h1>
              <p className="cover-meta">Pertemuan 5 - try, except, else, finally, raise</p>
              <p className="cover-hint">{'\u2192'} berikutnya - {'\u2190'} sebelumnya</p>
            </section>
          ) : (
            <main className="canvas">
              <header className="head">
                <div className="kind-row">
                  <p className="kind">{p.kind}</p>
                  {p.ref === 'S15' && <span className="badge-opt">Bonus - Opsional</span>}
                </div>
                <h1>{p.title}</h1>
              </header>
              <ReaderCtx.Provider value={readerCtx}>
                <div className="body" key={page}>{p.body(ctx)}</div>
              </ReaderCtx.Provider>
            </main>
          )}
          <footer className="bar">
            <img src={LOGO_WHITE} alt="Sekolah Programming Indonesia" />
            <span className="bt">Holiday New Year Bootcamp</span>
            <span className="meta">{p.ref} - {String(page + 1).padStart(2, '0')}/{PAGES.length}</span>
            <nav className="nav">
              <button className="btn" onClick={prev} disabled={page === 0}>Sebelumnya</button>
              <button className="btn primary" onClick={next}>Berikutnya</button>
            </nav>
          </footer>
        </div>
      </div>
      {fit.touch && (
        <nav className="touchnav">
          <button className="tn-b" onClick={prev} aria-label="Sebelumnya">{'\u2039'}</button>
          <p className="tn-pos">
            <b>{p.ref}</b> - {page + 1}/{PAGES.length}
            {fit.portrait && <span>Geser kiri atau kanan untuk berpindah.</span>}
          </p>
          <button className="tn-b primary" onClick={next} aria-label="Berikutnya">{'\u203a'}</button>
        </nav>
      )}
    </div>
  );
};

createRoot(document.getElementById('root')!).render(<App />);
