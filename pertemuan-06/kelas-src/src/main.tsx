// Halaman kelas Pertemuan 06 (file handling: text files & CSV) sebagai slide 1920x1080 yang dinavigasi dengan
// panah kanan/kiri, pola yang sama dengan Pertemuan 01-05. Animasi konsep (Remotion) didaftarkan ke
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

/** Panel statis (bukan InterpreterReader) yang menampilkan isi FILE storage.py secara kumulatif di
 *  Google Colab -- konteks bahwa function baru ditambahkan DI ATAS function yang sudah ada, lewat
 *  %%writefile yang sama (lihat aturan #10); juga dipakai untuk cell non-%%writefile lain. */
const FileCell: React.FC<{title: string; code: string}> = ({title, code}) => (
  <div className="colab-cell file-cell">
    <div className="colab-cell-h">{title}</div>
    <pre>{code}</pre>
  </div>
);

/** Blok kode statis navy tanpa breakdown/InterpreterReader -- dipakai untuk slide "lanjutan" yang
 *  sengaja menunda outputnya ke slide berikutnya (S8), supaya tidak dobel dengan Example di slide lanjutannya. */
const CodeBlock: React.FC<{code: string}> = ({code}) => (
  <pre style={{background: '#162A40', color: '#F2F5F9', borderRadius: 6, padding: '28px 36px', fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, "Cascadia Mono", monospace', fontSize: 28, lineHeight: 1.6, whiteSpace: 'pre-wrap', margin: 0}}>{code}</pre>
);

/** Tabel S4: mode file (r/w/a/rb/wb) dan perilakunya. */
const FileModesTable: React.FC = () => (
  <table className="tbl">
    <thead><tr><th>Mode</th><th>Perilaku</th></tr></thead>
    <tbody>
      <tr><td><code>r</code></td><td>Membaca file yang sudah ada; kalau file tidak ada, muncul <code>FileNotFoundError</code>.</td></tr>
      <tr><td><code>w</code></td><td>Membuat file baru, atau MENGOSONGKAN isi file yang sudah ada.</td></tr>
      <tr><td><code>a</code></td><td>Menambah di akhir file; kalau file belum ada, dibuat baru.</td></tr>
      <tr><td><code>rb</code> / <code>wb</code></td><td>Baca/tulis dalam bentuk bytes, bukan teks.</td></tr>
    </tbody>
  </table>
);

const PAGES: Page[] = [
  {ref: 'S1', kind: '', title: 'File Handling: Text Files & CSV', cover: true, body: () => null},
  {ref: 'S2', kind: 'Materi inti - bagian 1', title: 'Ulasan dan tujuan', body: () => (
    <div className="lead-wrap">
      <p className="lead">Dari Pertemuan 01 sampai 05, semua nilai yang kita simpan di variabel hilang begitu program berhenti jalan. Bagaimana kalau kita mau data siswa TETAP ada walau program sudah ditutup (atau Colab-nya di-restart)?</p>
      <p className="lead muted" style={{marginTop: 18}}>Jawabannya: simpan ke FILE. Tujuan hari ini: paham path &amp; encoding, memilih mode r/w/a yang tepat, pakai with open, menulis &amp; membaca CSV, mengubah data teks CSV balik jadi angka, dan menangani file yang hilang atau rusak.</p>
    </div>
  )},
  {ref: 'S3', kind: 'Materi inti - bagian 2', title: 'Memory versus storage', body: () => (
    <div className="no-reveal">
      <p className="body-l muted" style={{marginBottom: 16}}>Program yang sedang jalan menyimpan variabelnya di memori (RAM) -- SEMENTARA, hilang begitu program berhenti. File tersimpan di disk, TETAP ADA setelah program selesai.</p>
      <p className="body-l muted" style={{marginBottom: 16}}>Bayangkan: tutup lalu jalankan ulang script yang sama -- variabel di memori mulai dari nol lagi, tapi file yang sudah ditulis sebelumnya tetap ada dan bisa dibaca ulang.</p>
      <p className="body-l muted">Untuk project nanti: data siswa akan disimpan di file CSV -- format yang juga bisa dibuka langsung pakai spreadsheet (Excel/Google Sheets).</p>
    </div>
  )},
  {ref: 'S4', kind: 'Materi inti - bagian 3', title: 'Mode membuka file', body: () => (
    <div className="no-reveal">
      <FileModesTable />
      <p className="body-l muted" style={{marginTop: 20}}>Pakai encoding UTF-8 untuk teks, dan kerja di file latihan saja -- mode w bisa MENGHAPUS isi lama tanpa peringatan apa pun.</p>
    </div>
  )},
  {ref: 'S5', kind: 'Lab kode - bagian 1', title: 'Ke mana relative path menunjuk (Colab)', body: () => (
    <div className="no-reveal">
      <Example id="s5"
        code={'from pathlib import Path\nprint(Path.cwd())\nprint(Path("notes.txt").resolve())'}
        output={'/content\n/content/notes.txt'}
        lines={['pathlib.Path menyediakan cara modern menangani path file & folder, lintas sistem operasi.', 'cwd() = current working directory, folder kerja SAAT INI -- di Google Colab biasanya /content.', 'resolve() mengubah path relatif "notes.txt" jadi path lengkap (absolut), relatif terhadap cwd di atas.']}
        concept={'Path relatif (seperti "notes.txt") selalu ditafsirkan relatif terhadap current working directory. Catatan penting: file yang dibuat di sesi Colab bersifat SEMENTARA -- akan hilang kalau runtime di-restart/disconnect, kecuali disimpan ke Google Drive.'} />
    </div>
  )},
  {ref: 'S6', kind: 'Lab kode - bagian 2', title: 'Menulis file latihan', body: () => (
    <div className="no-reveal">
      <Example id="s6"
        code={'with open("notes.txt", "w", encoding="utf-8") as file:\n    file.write("Python Bootcamp\\n")\n    file.write("Day 6: file handling\\n")\nprint("Saved")'}
        output={'Saved'}
        lines={['with open(..., "w", ...) membuka notes.txt untuk ditulis -- file otomatis DITUTUP saat blok with selesai, tidak perlu file.close() manual.', 'write() menulis baris pertama -- \\n artinya baris baru.', 'write() kedua menambah baris kedua, masih di DALAM file yang sama.', 'Baris ini di LUAR blok with -- file sudah tertutup rapi sebelum print ini jalan.']}
        concept="with selalu menutup file dengan aman begitu blok-nya selesai, bahkan kalau terjadi error di tengah jalan -- jauh lebih aman daripada memanggil file.close() sendiri secara manual." />
    </div>
  )},
  {ref: 'S7', kind: 'Lab kode - bagian 3', title: 'Membaca kembali file (lanjutan S6)', body: () => (
    <div className="no-reveal">
      <Example id="s7"
        code={'with open("notes.txt", "r", encoding="utf-8") as file:\n    content = file.read()\nprint(content, end="")'}
        output={'Python Bootcamp\nDay 6: file handling'}
        lines={['with open(..., "r", ...) membuka notes.txt untuk dibaca -- file yang sama yang ditulis di S6.', 'read() mengambil SELURUH isi file sekaligus sebagai satu string.', 'end="" supaya print tidak menambah baris kosong ekstra -- isi file sudah punya \\n sendiri di setiap barisnya.']}
        concept={'file.read() mengembalikan seluruh isi file sebagai satu string utuh, termasuk karakter baris baru (\\n) yang sudah ada di dalamnya.'} />
    </div>
  )},
  {ref: 'S8', kind: 'Lab kode - bagian 4', title: 'Menambah ke file (1/2, lanjutan S6)', body: () => (
    <div className="no-reveal">
      <CodeBlock code={'with open("notes.txt", "a", encoding="utf-8") as file:\n    file.write("Ready for CSV\\n")\nwith open("notes.txt", "r", encoding="utf-8") as file:\n    print(file.read(), end="")'} />
      <p className="body-l muted" style={{marginTop: 20}}>Lanjut ke slide berikutnya untuk melihat hasilnya.</p>
    </div>
  )},
  {ref: 'S9', kind: 'Lab kode - bagian 5', title: 'Menambah ke file (2/2)', anim: 'appendDemo', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s9"
          code={'with open("notes.txt", "a", encoding="utf-8") as file:\n    file.write("Ready for CSV\\n")\nwith open("notes.txt", "r", encoding="utf-8") as file:\n    print(file.read(), end="")'}
          output={'Python Bootcamp\nDay 6: file handling\nReady for CSV'}
          lines={['with open(..., "a", ...) membuka notes.txt untuk DITAMBAH -- isi lama (dua baris dari S6) TIDAK dihapus.', 'write() menambah baris baru di PALING AKHIR file, setelah baris-baris yang sudah ada.', 'with open(..., "r", ...) membuka file yang sama lagi, kali ini untuk dibaca.', 'print menampilkan ketiga baris -- dua baris lama plus satu baris baru hasil append.']}
          concept={'Kalau blok append ini dijalankan SEKALI LAGI, baris "Ready for CSV" akan muncul DUA KALI (duplikat) -- beda dengan mode w yang menghapus semuanya dulu sebelum menulis.'} />
      </div>
      {ctx.stage('appendDemo')}
    </div>
  )},
  {ref: 'S10', kind: 'Materi inti - bagian 4', title: 'Struktur CSV', body: () => (
    <div className="no-reveal">
      <p className="body-l muted" style={{marginBottom: 16}}>CSV (comma-separated values) adalah format teks yang merepresentasikan data tabel. Baris pertama (header) menamai kolom-kolomnya; tiap baris berikutnya adalah satu record/baris data.</p>
      <pre className="out">{'name,score\nAndi,85\nBudi,70\nCitra,75'}</pre>
      <p className="body-l muted" style={{marginTop: 16}}>Pakai modul bawaan Python csv supaya koma atau tanda kutip DI DALAM nilai tetap ditangani dengan benar (tidak bikin kolom berantakan). CSV BUKAN database relasional.</p>
    </div>
  )},
  {ref: 'S11', kind: 'Lab kode - bagian 6', title: 'Menulis CSV terstruktur', body: () => (
    <div className="no-reveal">
      <Example id="s11"
        code={'import csv\nrows = [["Andi", 85], ["Budi", 70], ["Citra", 75]]\nwith open("students.csv", "w", newline="", encoding="utf-8") as file:\n    writer = csv.writer(file)\n    writer.writerow(["name", "score"])\n    writer.writerows(rows)\nprint("CSV saved")'}
        output={'CSV saved'}
        lines={['import csv memuat modul bawaan Python untuk membaca/menulis CSV dengan benar.', 'rows berisi data siswa sebagai list of list -- tiap elemen dalam list adalah satu baris.', 'open(..., "w", newline="", ...) membuka students.csv untuk ditulis.', 'csv.writer dibuat dari file yang terbuka, siap menulis baris demi baris.', 'writerow menulis SATU baris header: "name" dan "score".', 'writerows menulis SEMUA baris data sekaligus dari list rows.', 'Pesan konfirmasi dicetak setelah blok with selesai (file sudah tertutup).']}
        concept={'newline="" membiarkan modul csv yang mengatur akhir-baris-nya sendiri -- menghindari baris kosong ekstra di Windows.'} />
    </div>
  )},
  {ref: 'S12', kind: 'Lab kode - bagian 7', title: 'Membaca & mengonversi CSV', anim: 'dictReaderConvert', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s12"
          code={'import csv\nwith open("students.csv", newline="", encoding="utf-8") as file:\n    for row in csv.DictReader(file):\n        score = int(row["score"])\n        print(row["name"], score + 1)'}
          output={'Andi 86\nBudi 71\nCitra 76'}
          lines={['import csv memuat modul yang sama dipakai untuk menulis di S11.', 'open file students.csv yang sudah ditulis sebelumnya, untuk dibaca.', 'csv.DictReader membaca tiap baris sebagai dictionary, memakai header sebagai key -- for mengulang untuk setiap baris.', 'row["score"] adalah STRING (mis. "85"), bukan angka -- int() WAJIB dipanggil dulu sebelum dihitung.', 'Mencetak nama dan skor yang sudah ditambah 1 -- diulang otomatis untuk setiap baris oleh loop for.']}
          concept="DictReader selalu mengembalikan nilai sebagai STRING (teks), walau kelihatan seperti angka -- (anggap file demo ini isinya sudah benar semua untuk sekarang)." />
      </div>
      {ctx.stage('dictReaderConvert')}
    </div>
  )},
  {ref: 'S13', kind: 'Lab kode - bagian 8', title: 'Membangun storage.py (1/2): save_students', body: () => (
    <div className="no-reveal">
      <FileCell title="Cell baru -- %%writefile storage.py"
        code={'import csv\nfrom grades import clean_name, validate_score\n\ndef save_students(path, records):\n    with open(path, "w", newline="", encoding="utf-8") as file:\n        writer = csv.DictWriter(file, fieldnames=["name", "score"])\n        writer.writeheader()\n        writer.writerows(records)'} />
      <Example id="s13"
        code={'import csv\nfrom grades import clean_name, validate_score\n\ndef save_students(path, records):\n    with open(path, "w", newline="", encoding="utf-8") as file:\n        writer = csv.DictWriter(file, fieldnames=["name", "score"])\n        writer.writeheader()\n        writer.writerows(records)'}
        output={'(dipanggil dari file lain sebelum proses klasifikasi nilai, lihat S15)'}
        lines={['import csv memuat modul CSV; dipakai di storage.py (file BARU, terpisah dari grades.py).', 'storage.py mengimpor dua function dari grades.py yang sudah dibuat di Pertemuan 05.', 'save_students menerima path file tujuan dan records yang SUDAH tervalidasi.', 'open(..., "w", ...) MENULIS ULANG SELURUH isi file, bukan menambah -- pakai path file latihan khusus.', 'csv.DictWriter dibuat dengan fieldnames -- urutan kolom yang pasti: name lalu score.', 'writeheader menulis baris header lebih dulu.', 'writerows menulis seluruh records sekaligus, masing-masing dictionary jadi satu baris CSV.']}
        concept="Function ini MENGHARAPKAN dictionary yang sudah tervalidasi, persis berisi name dan score. Jangan pakai mode w ke file yang tidak dikenal/penting -- selalu menimpa seluruh isi lama." />
    </div>
  )},
  {ref: 'S14', kind: 'Lab kode - bagian 9', title: 'Membangun storage.py (2/2): load_students', anim: 'loadRaiseDemo', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <FileCell title="Cell baru (lanjutan) -- %%writefile storage.py"
          code={'import csv\nfrom grades import clean_name, validate_score\n\ndef save_students(path, records):\n    ...\n\ndef load_students(path):\n    ...  (lihat breakdown lengkap di kanan)'} />
        <Example id="s14"
          code={'def load_students(path):\n    records = []\n    with open(path, newline="", encoding="utf-8") as file:\n        reader = csv.DictReader(file)\n        if reader.fieldnames != ["name", "score"]:\n            raise ValueError("Expected name,score header.")\n        for row in reader:\n            if None in row or row["name"] is None or row["score"] is None:\n                raise ValueError("Invalid CSV row.")\n            name = clean_name(row["name"])\n            score = validate_score(int(row["score"]))\n            records.append({"name": name, "score": score})\n    return records'}
          output={'(list of dict, dipanggil dari S15)'}
          lines={['load_students ditambahkan DI BAWAH save_students yang sudah ada, di cell %%writefile storage.py yang sama.', 'records kosong untuk menampung hasil, diisi bertahap lewat loop di bawah.', 'Membuka file yang sama yang ditulis save_students, untuk dibaca.', 'reader = csv.DictReader(file) membaca header dan tiap baris sebagai dictionary.', 'Mengecek header PERSIS cocok dengan ["name", "score"] -- urutan dan nama kolom harus tepat.', 'raise melempar exception kalau header tidak cocok -- function berhenti SEBELUM baris mana pun dibaca.', 'for row in reader mengulang untuk tiap baris data yang tersisa.', 'Mengecek sel kosong (None) -- CSV yang rusak bisa punya kolom kosong di tengah baris.', 'raise melempar exception kalau ada sel yang kosong/hilang -- baris ini ditolak, bukan dibiarkan jadi data salah.', 'clean_name membersihkan nama dari grades.py (Pertemuan 05).', 'validate_score(int(...)) mengonversi teks jadi angka DULU, baru divalidasi rentangnya.', 'Dictionary bersih ditambahkan ke records.', 'records yang sudah lengkap & tervalidasi dikembalikan.']}
          concept="Sel kosong, header yang salah, dan skor tidak valid SENGAJA ditolak (raise) daripada diam-diam jadi skor 0 yang menyesatkan." />
      </div>
      {ctx.stage('loadRaiseDemo')}
    </div>
  )},
  {ref: 'S15', kind: 'Lab kode - bagian 10', title: 'Menguji simpan & muat', anim: 'testSaveLoadDemo', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s16"
          code={'from storage import save_students, load_students\nfrom grades import get_grade\n\nstudents = [{"name": "Andi", "score": 85},\n            {"name": "Budi", "score": 70}]\nsave_students("students.csv", students)\ntry:\n    for student in load_students("students.csv"):\n        print(student["name"], get_grade(student["score"]))\nexcept FileNotFoundError:\n    print("Create students.csv first.")\nexcept ValueError as error:\n    print("Invalid CSV:", error)'}
          output={'Andi B\nBudi C'}
          lines={['Mengimpor kedua function dari storage.py (cell sebelumnya).', 'Mengimpor get_grade dari grades.py (Pertemuan 05).', 'students berisi dua dictionary siswa, masing-masing dengan name dan score.', 'Baris kedua list students -- masih bagian dari deklarasi yang sama.', 'save_students menulis students.csv yang VALID -- otomatis membuat file latihan ini.', 'try membungkus pemanggilan load_students yang berpotensi gagal.', 'for mengulang tiap record hasil load_students, memanggil get_grade untuk tiap skor.', 'print mencetak nama dan huruf nilainya.', 'except FileNotFoundError menangkap kalau file memang tidak ada -- TIDAK terjadi di sini karena baru saja dibuat.', 'Pesan ramah untuk kasus file hilang.', 'except ValueError menangkap kalau header/baris CSV tidak valid -- TIDAK terjadi karena datanya memang bersih.', 'Pesan ramah untuk kasus data CSV yang rusak.']}
          concept="Pemanggilan save_students di atas otomatis membuat file latihan yang valid. Untuk DEMO kegagalan, taruh pemanggilan load-SAJA di script terpisah (misal ganti nama file, atau coba skor yang salah) -- OSError dan csv.Error juga bisa muncul untuk masalah file lain." />
      </div>
      {ctx.stage('testSaveLoadDemo')}
    </div>
  )},
  {ref: 'S16', kind: 'Bonus', title: 'Opsional: bytes dan posisi di dalam file', anim: 'bytesSeekTellDemo', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s17"
          code={'with open("sample.bin", "wb") as file:\n    file.write(b"ABC123")\nwith open("sample.bin", "rb") as file:\n    print(file.read(3))\n    print(file.tell())\n    file.seek(0)\n    print(file.read())'}
          output={"b'ABC'\n3\nb'ABC123'"}
          lines={['with open(..., "wb", ...) membuka file untuk ditulis dalam bentuk BYTES (mode biner), bukan teks.', 'write(b"ABC123") menulis 6 byte mentah -- awalan b menandai literal bytes.', 'with open(..., "rb", ...) membuka file yang sama untuk dibaca sebagai bytes.', 'read(3) mengambil TEPAT 3 byte pertama -- hasilnya b\'ABC\'.', 'tell() melaporkan posisi baca/tulis SAAT INI -- sudah membaca 3 byte, jadi posisinya 3.', 'seek(0) memindahkan posisi balik ke AWAL file.', 'read() tanpa argumen sekarang membaca SEMUA byte dari posisi 0 -- hasilnya b\'ABC123\' utuh.']}
          concept="File biner bekerja dengan bytes (bukan teks biasa); posisi di mode teks TIDAK selalu sesederhana offset byte seperti ini. Tidak wajib dipakai di app akhir bootcamp." />
      </div>
      {ctx.stage('bytesSeekTellDemo')}
    </div>
  )},
  {ref: 'S17', kind: 'Lab terpandu', title: 'Lab terpandu: catatan nilai yang tahan lama', body: () => (
    <div className="lead-wrap">
      <p className="lead">Langkah-langkah lab hari ini:</p>
      <ul className="qs">
        <li>Buat 3 record tervalidasi dan simpan pakai storage.py.</li>
        <li>Muat ulang, cetak nama dan grade tiap siswa pakai grades.py.</li>
        <li>Hitung rata-rata skor HANYA kalau record-nya tidak kosong.</li>
        <li>Cek isi students.csv lewat file browser Colab (ikon folder di sidebar kiri), dan buka lagi setelah restart Python.</li>
        <li>Test juga header yang salah dan file yang hilang -- secara TERPISAH, bukan dicampur dengan percobaan yang valid.</li>
      </ul>
    </div>
  )},
  {ref: 'S18', kind: 'Penutup', title: 'Tugas Hari 6 dan exit ticket', body: () => (
    <div className="lead-wrap">
      <p className="lead">10 poin tugas hari ini:</p>
      <ul className="qs">
        <li>Tunjukkan mode w/r/a dengan isi file sebelum &amp; sesudah append (2 poin).</li>
        <li>Simpan 3 record ke students.csv (3 poin).</li>
        <li>Muat ulang dan klasifikasikan skor yang sudah dikonversi (3 poin).</li>
        <li>Tunjukkan test file-hilang atau baris-tidak-valid dan jelaskan hasilnya (2 poin).</li>
      </ul>
      <p className="lead muted" style={{marginTop: 20}}>Submit storage.py, students.csv, dan file catatan/diary.</p>
      <p className="lead muted" style={{marginTop: 28}}>Exit ticket: kenapa menambah 1 ke skor dari CSV perlu dikonversi dulu?</p>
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
              <p className="cover-meta">Pertemuan 6 - text files & CSV</p>
              <p className="cover-hint">{'\u2192'} berikutnya - {'\u2190'} sebelumnya</p>
            </section>
          ) : (
            <main className="canvas">
              <header className="head">
                <div className="kind-row">
                  <p className="kind">{p.kind}</p>
                  {p.ref === 'S16' && <span className="badge-opt">Bonus - Opsional</span>}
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
