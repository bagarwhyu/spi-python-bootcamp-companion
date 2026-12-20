// Halaman kelas Pertemuan 03 (kontrol alur: if/elif/else, for, while, break/continue) sebagai slide
// 1920x1080 yang dinavigasi dengan panah kanan/kiri, pola yang sama dengan Pertemuan 01/02. Animasi
// konsep (Remotion) didaftarkan ke `ctl` lewat AnimStage: satu ArrowRight memajukan SATU baris kode
// (mata InterpreterReader) dan langkah animasi yang dipetakan sekaligus -- tidak ada tombol terpisah.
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

const PAGES: Page[] = [
  {ref: 'S1', kind: '', title: 'Conditional Statement and Loops', cover: true, body: () => null},
  {ref: 'S2', kind: 'Materi inti - bagian 1', title: 'Ulasan dan tujuan', body: () => (
    <div className="lead-wrap">
      <p className="lead">Kita sudah bisa melakukan operasi pada variable, bagaimana jika kita ingin melakukan operasi itu berulang-ulang sebanyak 1000x? dan bagaimana jika kita ingin melakukan sebuah operasi dalam suatu kondisi tertentu? Jawabannya yaitu menggunakan conditional statement dan loop yang akan kita pelajari di bab ini.</p>
    </div>
  )},
  {ref: 'S3', kind: 'Materi inti - bagian 2', title: 'Tiga struktur kontrol', anim: 'threeControls', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <p className="body-l"><b>Sequence</b><br />pernyataan berjalan berurutan.</p>
        <p className="body-l"><b>Selection</b><br />memilih jalur berdasarkan ekspresi.</p>
        <p className="body-l"><b>Iteration</b><br />mengulang sebuah blok.</p>
      </div>
      {ctx.stage('threeControls')}
    </div>
  )},
  {ref: 'S4', kind: 'Lab kode - bagian 1', title: 'Conditional Statement', anim: 'ifElse', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s4"
          code={'score = 75\nif score >= 75:\n    print("Pass")\nelse:\n    print("Retry")\nprint("Done")'}
          output={'Pass\nDone'}
          lines={['Menyimpan skor yang akan diuji.', 'Titik dua memulai blok; isinya berindentasi empat spasi.', 'Baris ini berjalan karena kondisinya True.', 'Jalur alternatif jika kondisi False.', 'Baris ini TIDAK berjalan pada kasus ini.', 'Done berada di luar kedua blok, jadi selalu dicetak.']}
          concept="Hanya satu cabang if/else yang berjalan. Tebak output untuk score = 74 sebelum menguji sendiri." />
      </div>
      {ctx.stage('ifElse')}
    </div>
  )},
  {ref: 'S5', kind: 'Lab kode - bagian 2', title: 'Mengklasifikasikan Nilai', anim: 'ifElifElse', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s5"
          code={'score = 85\nif score >= 90:\n    grade = "A"\nelif score >= 80:\n    grade = "B"\nelif score >= 70:\n    grade = "C"\nelse:\n    grade = "D"\nprint(grade)'}
          output={'B'}
          lines={['Menyimpan skor yang akan diklasifikasikan.', 'Ambang tertinggi diuji LEBIH DULU: 85 >= 90 bernilai False.', 'Dilewati karena baris if-nya False.', 'Ambang berikutnya: 85 >= 80 bernilai True — inilah cabang pemenang.', 'grade diisi "B"; tangga BERHENTI di sini.', 'Tidak pernah dicek karena cabang di atasnya sudah True.', 'Tidak pernah dijalankan.', 'Tidak pernah dicek.', 'Tidak pernah dijalankan.', 'Mencetak nilai huruf hasil akhir.']}
          concept="Cabang True PERTAMA yang menang. Nilai huruf dan status lulus adalah dua aturan terpisah: 70-74 bernilai C tapi Retry." />
      </div>
      {ctx.stage('ifElifElse')}
    </div>
  )},
  {ref: 'S6', kind: 'Materi inti - bagian 3', title: 'Kasus batas', anim: 'numberLine', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <table className="tbl" style={{fontSize: 22}}>
          <thead><tr><th>Skor</th><th>Nilai</th><th>Status</th></tr></thead>
          <tbody>
            <tr><td>0 - 69</td><td>D</td><td>Retry</td></tr>
            <tr><td>70 - 74</td><td>C</td><td>Retry</td></tr>
            <tr><td>75 - 79</td><td>C</td><td>Pass</td></tr>
            <tr><td>80 - 89</td><td>B</td><td>Pass</td></tr>
            <tr><td>90 - 100</td><td>A</td><td>Pass</td></tr>
          </tbody>
        </table>
        <p className="body-l muted" style={{marginTop: 14, fontSize: 24}}>Sama seperti halaman 5: urutan ambang (90, 80, 70) dari tangga elif adalah batas-batas zona ini. Tanya: apa yang terjadi jika urutannya dibalik? Mengapa -1 dan 101 harus ditolak sebelum diklasifikasi?</p>
      </div>
      {ctx.stage('numberLine')}
    </div>
  )},
  {ref: 'S7', kind: 'Lab kode - bagian 3', title: 'Input Konsol', anim: 'inputDemo', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s7"
          code={'name = input("Name: ")\nscore = int(input("Score: "))\nif score >= 75:\n    print(name, "Pass")\nelse:\n    print(name, "Retry")'}
          output={'Andi Pass'}
          lines={['input() SELALU mengembalikan teks, meski diketik angka.', 'int() mengonversi teks menjadi bilangan bulat agar bisa dibandingkan.', 'Membandingkan skor yang sudah menjadi angka.', 'Berjalan jika kondisinya True.', 'Jalur alternatif.', 'Tidak berjalan pada contoh ini.']}
          concept="Contoh input: Andi, 75. Contoh ini menganggap pengguna selalu mengetik bilangan bulat yang valid." />
      </div>
      {ctx.stage('inputDemo')}
    </div>
  )},
  {ref: 'S8', kind: 'Lab kode - bagian 4', title: 'For Loop', anim: 'forRange', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s8"
          code={'for number in range(1, 6):\n    print(number)'}
          output={'1\n2\n3\n4\n5'}
          lines={['range(start, stop) menghasilkan start, start+1, ..., sampai SEBELUM stop; step bawaan 1.', 'Dicetak sekali untuk setiap nilai number (1 sampai 5).']}
          concept="range(1, 6) tidak menyertakan 6. Tebak hasil range(0, 6, 2) sebelum menguji sendiri." />
      </div>
      {ctx.stage('forRange')}
    </div>
  )},
  {ref: 'S8-list', kind: 'Lab kode - bagian 4b', title: 'For Loop: iterasi langsung atas list', body: () => (
    <div className="no-reveal">
      <Example id="s8b"
        code={'fruits = [\n    "Apel", "Jeruk", "Nangka", "Durian"\n]\nfor fruit in fruits:\n    print(fruit)'}
        output={'Apel\nJeruk\nNangka\nDurian'}
        lines={['Membuka list fruits.', 'Isi list: empat nama buah, dari Apel sampai Durian.', 'Menutup list; for langsung menyusuri ELEMENnya, bukan index/range.', 'Setiap iterasi mengikat fruit ke elemen berikutnya tanpa perlu range()/index.', 'Mencetak fruit yang sedang aktif.']}
        concept="for item in list menyusuri ELEMEN list secara langsung -- berbeda dari for i in range(len(list)) yang menyusuri index satu per satu." />
    </div>
  )},
  {ref: 'S9', kind: 'Lab kode - bagian 5', title: 'For pada setiap dictionary', anim: 'forListDict', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s9"
          code={'students = [\n    {"name": "Andi", "score": 85},\n    {"name": "Budi", "score": 70},\n    {"name": "Citra", "score": 75}\n]\nfor student in students:\n    print(student["name"], student["score"])'}
          output={'Andi 85\nBudi 70\nCitra 75'}
          lines={['Membuka list yang akan berisi record siswa.', 'Record pertama: dictionary Andi.', 'Record kedua: dictionary Budi.', 'Record ketiga: dictionary Citra; list ditutup.', 'Menutup list berisi tiga siswa.', 'Setiap iterasi mengikat student ke dictionary berikutnya.', 'Mengambil field name dan score dari student yang sedang aktif.']}
          concept="Satu iterasi = satu dictionary. Inilah model data Student Grade Tracker: list of dicts." />
      </div>
      {ctx.stage('forListDict')}
    </div>
  )},
  {ref: 'S10-S11', kind: 'Lab kode - bagian 6', title: 'Hitung data yang cocok', anim: 'tallyTrace', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s10"
          code={'scores = [85, 70, 75]\npassed = 0\nfor score in scores:\n    if score >= 75:\n        passed += 1\nprint("Passed:", passed)'}
          output={'Passed: 2'}
          lines={['Tiga skor yang akan diperiksa satu per satu.', 'passed dimulai dari 0 sebelum loop berjalan.', 'Setiap iterasi mengikat score ke nilai berikutnya.', 'Diuji untuk setiap score: True untuk 85 dan 75, False untuk 70.', 'passed += 1 setara dengan passed = passed + 1; hanya berjalan saat kondisinya True.', 'Dicetak sekali, setelah loop selesai — nilai akhirnya 2.']}
          concept="Tabel telusur merekam iterasi/score/kondisi/passed sesudah untuk setiap putaran loop, baris demi baris." />
      </div>
      {ctx.stage('tallyTrace')}
    </div>
  )},
  {ref: 'S12', kind: 'Lab kode - bagian 7', title: 'Akumulasi nilai', anim: 'accumulate', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s11"
          code={'scores = [85, 70, 75]\ntotal = 0\nfor score in scores:\n    total += score\nif len(scores) > 0:\n    print(round(total / len(scores), 2))\nelse:\n    print("No scores")'}
          output={'76.67'}
          lines={['Tiga skor yang akan dijumlahkan.', 'total dimulai dari 0 sebelum loop berjalan.', 'Setiap iterasi mengikat score ke nilai berikutnya.', 'total bertambah setiap putaran: 0 → 85 → 155 → 230.', 'Pengaman ini mencegah pembagian dengan nol saat scores kosong.', 'Berjalan karena ada 3 skor: 230 / 3 dibulatkan jadi 76.67.', 'Jalur alternatif untuk list kosong.', 'Tidak berjalan pada contoh ini — tapi WAJIB diuji dengan list kosong.']}
          concept="Telusuri total secara manual (0, 85, 155, 230) sebelum menjalankan kode, lalu uji dengan list kosong." />
      </div>
      {ctx.stage('accumulate')}
    </div>
  )},
  {ref: 'S13', kind: 'Lab kode - bagian 8', title: 'while: berulang selama memenuhi kondisi', anim: 'whileBasic', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s12"
          code={'attempt = 1\nwhile attempt <= 3:\n    print("Attempt", attempt)\n    attempt += 1'}
          output={'Attempt 1\nAttempt 2\nAttempt 3'}
          lines={['attempt dimulai dari 1.', 'Kondisi diuji SEBELUM setiap iterasi, termasuk yang keempat kalinya (saat attempt menjadi 4, hasilnya False).', 'Berjalan selama kondisinya True.', 'Tanpa baris ini, attempt tidak pernah berubah — infinite loop.']}
          concept="Telusuri nilai 1, 2, 3, lalu 4 saat kondisinya False dan loop berhenti." />
      </div>
      {ctx.stage('whileBasic')}
    </div>
  )},
  {ref: 'S14', kind: 'Lab kode - bagian 9', title: 'Loop menu', anim: 'whileMenu', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s13"
          code={'choice = ""\nwhile choice != "0":\n    choice = input("1=Hello, 0=Exit: ")\n    if choice == "1":\n        print("Hello!")\n    elif choice != "0":\n        print("Unknown option")\nprint("Goodbye")'}
          output={'Hello!\nGoodbye'}
          lines={['choice diberi nilai awal yang pasti bukan "0" agar loop sempat dimulai.', 'Loop berjalan selama choice belum "0".', 'Meminta input baru pada SETIAP iterasi.', 'Diuji tiap putaran.', 'Berjalan saat pengguna mengetik "1".', 'Jalur untuk pilihan lain yang bukan "0".', 'Tidak berjalan pada contoh ini.', 'Berada di LUAR loop; dicetak sekali setelah loop berhenti.']}
          concept="Contoh input: 1, lalu 0. while cocok dipakai saat jumlah pengulangan tidak diketahui di awal." />
      </div>
      {ctx.stage('whileMenu')}
    </div>
  )},
  {ref: 'S15', kind: 'Lab kode - bagian 10', title: 'break dan continue', anim: 'breakContinue', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s14"
          code={'for number in range(1, 5):\n    if number == 3:\n        continue\n    print(number)\nfor number in range(1, 5):\n    if number == 3:\n        break\n    print(number)'}
          output={'1\n2\n4\n1\n2'}
          lines={['Loop pertama: menyusuri number dari 1 sampai 4.', 'Diuji tiap iterasi.', 'continue melompati SISA iterasi ini saja — number=3 tidak pernah dicetak, loop lanjut ke 4.', 'Berjalan untuk 1, 2, 4 (output loop pertama).', 'Loop kedua: menyusuri number dari 1 sampai 4 lagi.', 'Diuji tiap iterasi.', 'break menghentikan SELURUH loop — number=3 tidak pernah dicetak, loop berakhir total di situ.', 'Berjalan untuk 1, 2 saja (output loop kedua); 4 tidak pernah tercapai karena loop sudah berhenti.']}
          concept="continue di angka 3: melompati sisa iterasi (hasil 1, 2, 4). break di angka 3: keluar dari seluruh loop (hasil 1, 2). Jangan tertukar: continue = lewati putaran ini saja, break = keluar dari loop sepenuhnya." />
      </div>
      {ctx.stage('breakContinue')}
    </div>
  )},
  {ref: 'S16', kind: 'Materi inti - bagian 4', title: 'for versus while', body: () => (
    <div className="no-reveal">
      <p className="body-l">Cocokkan kebutuhan pengulangan dengan sifat struktur yang paling sesuai.</p>
      <table className="tbl">
        <thead><tr><th>Kapan dipakai</th><th>Pilihan</th><th>Alasan</th></tr></thead>
        <tbody>
          <tr><td>Menyusuri iterable yang sudah diketahui (list, range)</td><td><code>for</code></td><td>Jumlah iterasi sudah pasti</td></tr>
          <tr><td>Mengulang selama suatu kondisi masih terpenuhi</td><td><code>while</code></td><td>Jumlah iterasi belum diketahui</td></tr>
          <tr><td>Keduanya butuh mekanisme berhenti yang tepat</td><td><code>for</code> / <code>while</code></td><td>Tugas yang harus benar-benar selesai</td></tr>
        </tbody>
      </table>
      <Example id="s15b"
        code={'nilai = [85, 70, 75]\nfor n in nilai:\n    print(n)\n\nsisa = 100\nwhile sisa > 0:\n    sisa -= 30\n    print(sisa)'}
        output={'85\n70\n75\n70\n40\n10\n-20'}
        lines={['for LEBIH BAIK di sini: jumlah data (3 skor) sudah diketahui sebelumnya.', 'Menyusuri setiap n di nilai; jumlah iterasi otomatis = panjang list.', 'Mencetak setiap nilai.', 'while LEBIH BAIK di sini: belum tahu berapa kali pengurangan dibutuhkan sampai habis.', 'Diuji ulang sebelum setiap iterasi -- jumlah putaran tidak diketahui di awal.', 'sisa dikurangi tiap putaran.', 'Mencetak sisa setelah setiap pengurangan.']}
        concept="for cocok untuk iterable yang sudah diketahui (list, range). while cocok saat pengulangan bergantung pada kondisi yang berubah, jumlah putarannya belum pasti di awal." />
    </div>
  )},
  {ref: 'S17', kind: 'Lab terpandu', title: 'Notebook Colab: grade_report.ipynb', body: () => (
    <Example id="s16"
      code={'scores = [85, 70, 75]\npassed = 0\ntotal = 0\nhighest = None\nfor score in scores:\n    if score >= 75:\n        status = "Pass"\n        passed += 1\n    else:\n        status = "Retry"\n    print(score, status)\n    total += score\n    if highest is None:\n        highest = score\n    elif score > highest:\n        highest = score\nif len(scores) > 0:\n    average = round(total / len(scores), 2)\nelse:\n    average = 0\nprint("Passed:", passed)\nprint("Average:", average)\nprint("Highest:", highest)'}
      output={'85 Pass\n70 Retry\n75 Pass\nPassed: 2\nAverage: 76.67\nHighest: 85'}
      lines={[
        'Tiga skor uji untuk dibangun bertahap, sesuai instruksi lab.',
        'Mulai di 0; bertambah setiap kali seorang siswa lulus.',
        'Mulai di 0; dipakai untuk menghitung rata-rata.',
        'Mulai None (belum ada skor tertinggi) — belum boleh dibandingkan dulu.',
        'Menyusuri setiap skor satu per satu.',
        'Seleksi pass/retry di dalam loop, seperti S4.',
        'Status untuk skor yang lulus.',
        'Menambah jumlah yang lulus.',
        'Jalur alternatif untuk skor yang belum lulus.',
        'Status untuk skor yang belum lulus.',
        'Mencetak nama/skor dan statusnya untuk tiap siswa (langkah pertama di lab).',
        'Menambah total untuk rata-rata nanti.',
        'highest diisi skor PERTAMA hanya setelah dipastikan belum terisi.',
        'Mengisi highest dengan skor pertama.',
        'Baru dibandingkan pada skor-skor berikutnya.',
        'Memperbarui highest jika skor ini lebih besar.',
        'Pengaman pembagian dengan nol.',
        'Rata-rata dibulatkan dua desimal.',
        'Jalur list kosong.',
        'Rata-rata 0 jika tidak ada skor.',
        'Jumlah yang lulus.',
        'Rata-rata akhir.',
        'Skor tertinggi akhir.',
      ]}
      concept={'Dibangun bertahap: (1) cetak nama/skor, (2) tambah seleksi pass/retry dalam loop, (3) hitung jumlah lulus & total, (4) rata-rata dengan pengaman kosong, (5) skor tertinggi. Uji [85, 70, 75] → 2 lulus, rata-rata 76.67, tertinggi 85.'} />
  )},
  {ref: 'S18', kind: 'Penutup', title: 'Tugas Hari 3 dan cek akhir', body: () => (
    <div className="lead-wrap">
      <p className="lead">10 poin tugas hari ini:</p>
      <ul className="qs">
        <li>Klasifikasikan 5 skor valid ke nilai huruf (3 poin).</li>
        <li>Tampilkan status lulus dan jumlah yang lulus memakai loop (3 poin).</li>
        <li>Hitung rata-rata dengan pengaman list kosong (2 poin).</li>
        <li>Tulis loop menu, atau telusuri loop dengan akurat (2 poin).</li>
      </ul>
      <p className="lead muted" style={{marginTop: 18}}>Kumpulkan grade_report.ipynb dengan uji kasus batas dan kasus kosong.</p>
      <p className="lead" style={{marginTop: 28}}>Exit ticket: Mengapa skor 75 dihitung lulus? Apa yang berubah jika <code>&gt;=</code> diganti menjadi <code>&gt;</code>?</p>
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
          <main className="canvas">
            {p.cover ? (
              <section className="cover">
                <img className="cover-logo" src={LOGO_WHITE} alt="" />
                <p className="cover-kicker">SPI Python Bootcamp</p>
                <h1>{p.title}</h1>
                <p className="cover-meta">Flow Control: Decisions &amp; Loops</p>
                <p className="cover-hint">{'\u2192'} berikutnya - {'\u2190'} sebelumnya</p>
              </section>
            ) : (
              <>
                <header className="head">
                  <p className="kind">{p.kind}</p>
                  <h1>{p.title}</h1>
                </header>
                <ReaderCtx.Provider value={readerCtx}>
                  <div className="body" key={page}>{p.body(ctx)}</div>
                </ReaderCtx.Provider>
              </>
            )}
          </main>
          <footer className="bar">
            <img src={LOGO_WHITE} alt="" />
            <span className="bt">SPI Python Bootcamp</span>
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
