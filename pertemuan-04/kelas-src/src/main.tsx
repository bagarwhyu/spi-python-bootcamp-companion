// Halaman kelas Pertemuan 04 (functions & parameters) sebagai slide 1920x1080 yang dinavigasi dengan
// panah kanan/kiri, pola yang sama dengan Pertemuan 01/02/03. Animasi konsep (Remotion) didaftarkan ke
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

/** Dua sel Colab berdampingan (S10): pengganti "simpan dua file di folder yang sama" ala VS Code --
 *  di Google Colab (yang dipakai bootcamp ini sejak Pertemuan 01), "file terpisah" dibuat lewat %%writefile
 *  di satu sel, lalu di-import dari sel lain. */
const ColabCells: React.FC = () => (
  <div className="colab-cells">
    <div className="colab-cell">
      <div className="colab-cell-h">Cell 1 — %%writefile grades.py</div>
      <pre>{'%%writefile grades.py\ndef get_grade(score):\n    if score >= 90:\n        return "A"\n    elif score >= 80:\n        return "B"\n    elif score >= 70:\n        return "C"\n    else:\n        return "D"\n\ndef is_passed(score):\n    return score >= 75'}</pre>
    </div>
    <div className="colab-cell">
      <div className="colab-cell-h">Cell 2</div>
      <pre>{'from grades import get_grade, is_passed\n\nscore = 74\nprint(get_grade(score))\nprint(is_passed(score))'}</pre>
    </div>
  </div>
);

const PAGES: Page[] = [
  {ref: 'S1', kind: '', title: 'Functions & Parameters', cover: true, body: () => null},
  {ref: 'S2', kind: 'Materi inti - bagian 1', title: 'Ulasan dan tujuan', body: () => (
    <div className="lead-wrap">
      <p className="lead">Di Pertemuan 03 kita sudah bisa bikin keputusan (if/elif) dan mengulang (loop). Tapi kalau logic yang sama -- misalnya mengecek nilai A/B/C/D -- harus dipakai berkali-kali di banyak tempat, apakah kita harus copy-paste kodenya terus-menerus?</p>
      <p className="lead muted" style={{marginTop: 18}}>Jawabannya: function. Di pertemuan ini kita akan mendefinisikan function sekali, memakai argument untuk mengirim data ke dalamnya, memakai return untuk mengambil hasilnya, memahami scope (ke mana saja sebuah variabel "terlihat"), dan memisahkan perhitungan dari tampilan.</p>
    </div>
  )},
  {ref: 'S3', kind: 'Lab kode - bagian 1', title: 'Mendefinisikan dan memanggil function', anim: 'defineCall', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s3"
          code={'def greet():\n    print("Welcome to Python")\n\ngreet()\ngreet()'}
          output={'Welcome to Python\nWelcome to Python'}
          lines={['def menandai PEMBUATAN function; isinya (body) belum berjalan sama sekali di baris ini.', 'Baris berindentasi ini adalah body -- baru jalan saat function benar-benar DIPANGGIL.', 'Pemanggilan pertama: baru sekarang body function dieksekusi dari awal.', 'Pemanggilan kedua: body dijalankan ulang, mencetak baris yang sama lagi.']}
          concept="def hanya membuat function dan menyimpannya; body baru benar-benar berjalan setiap kali dipanggil. Function sebaiknya punya satu tanggung jawab yang jelas." />
      </div>
      {ctx.stage('defineCall')}
    </div>
  )},
  {ref: 'S4', kind: 'Lab kode - bagian 2', title: 'Parameter dan argument', anim: 'paramArg', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s4"
          code={'def greet(name):\n    print("Hello,", name)\n\ngreet("Andi")\ngreet("Citra")'}
          output={'Hello, Andi\nHello, Citra'}
          lines={['name di sini adalah PARAMETER -- nama slot di definisi, belum punya nilai.', 'print memakai name, yaitu apa pun yang sedang diikat ke slot itu saat function berjalan.', '"Andi" adalah ARGUMENT: nilai nyata yang dikirim, lalu diikat ke name.', 'Argument diganti jadi "Citra" -- logic di dalam function tetap sama persis.']}
          concept="Ganti argument, function yang sama bisa dipakai ulang untuk data yang berbeda-beda -- itulah gunanya parameter." />
      </div>
      {ctx.stage('paramArg')}
    </div>
  )},
  {ref: 'S5', kind: 'Lab kode - bagian 3', title: 'Mengembalikan nilai dengan return', anim: 'returnValue', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s5"
          code={'def add(a, b):\n    return a + b\n\nresult = add(5, 3)\nprint(result)\nprint(result * 2)'}
          output={'8\n16'}
          lines={['def menerima dua parameter, a dan b.', 'return MENGHENTIKAN function seketika dan mengirim nilainya kembali ke pemanggil.', 'Pemanggilan ini mengikat a=5, b=3, lalu menyimpan hasil return ke result.', 'result sudah berupa angka 8 -- dicetak apa adanya.', 'Karena result adalah angka sungguhan, ia bisa dihitung lagi: 8 * 2 = 16.']}
          concept="return berbeda dari print: return membawa nilai keluar dari function supaya bisa dipakai lagi di tempat lain, print cuma menampilkan ke layar." />
      </div>
      {ctx.stage('returnValue')}
    </div>
  )},
  {ref: 'S6', kind: 'Materi inti - bagian 2', title: 'print bukan return', anim: 'printVsReturn', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s6"
          code={'def show_sum(a, b):\n    print(a + b)\n\ndef get_sum(a, b):\n    return a + b\n\nx = show_sum(2, 3)\ny = get_sum(2, 3)\nprint(x)\nprint(y * 2)'}
          output={'5\nNone\n10'}
          lines={['show_sum menampilkan hasilnya ke layar lewat print, tapi tidak punya return.', 'Body show_sum: langsung print, tidak ada return di function ini.', 'get_sum tidak menampilkan apa pun; ia mengembalikan hasilnya lewat return.', 'Body get_sum: mengembalikan hasilnya lewat return, bukan print.', 'show_sum mencetak "5" ke layar, TAPI karena tidak ada return eksplisit, x berakhir None.', 'get_sum tidak mencetak apa pun -- hasilnya cuma dikembalikan diam-diam, y menyimpan angka 5.', 'x memang None: function yang sampai akhir tanpa return eksplisit otomatis mengembalikan None.', 'y * 2 bisa dihitung karena y adalah angka sungguhan hasil return, bukan tampilan print.']}
          concept="Nilai yang di-print TIDAK otomatis menjadi hasil balik function. Untuk hasil yang mau dipakai lagi di tempat lain, WAJIB pakai return." />
      </div>
      {ctx.stage('printVsReturn')}
    </div>
  )},
  {ref: 'S7', kind: 'Materi inti - bagian 3', title: 'Alur kerja sebuah function', anim: 'workflowDiagram', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <p className="body-l"><b>Input</b><br />data masuk lewat argument.</p>
        <p className="body-l" style={{marginTop: 14}}><b>Proses</b><br />body function mengolahnya.</p>
        <p className="body-l" style={{marginTop: 14}}><b>Output</b><br />hasilnya keluar lewat return value.</p>
        <p className="body-l muted" style={{marginTop: 14, fontSize: 24}}>Pisahkan perhitungan (di dalam function) dari tampilan (print di luar) -- function yang sama bisa dipanggil ulang dengan input berbeda dan tetap menghasilkan output yang sesuai.</p>
      </div>
      {ctx.stage('workflowDiagram')}
    </div>
  )},
  {ref: 'S8', kind: 'Lab kode - bagian 4', title: 'Membuat grades.py (1/2): get_grade', anim: 'getGrade', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s8"
          code={'def get_grade(score):\n    if score >= 90:\n        return "A"\n    elif score >= 80:\n        return "B"\n    elif score >= 70:\n        return "C"\n    else:\n        return "D"'}
          output={'(dipanggil dari file lain, lihat slide berikutnya)'}
          lines={['score masuk sebagai parameter -- diasumsikan sudah berupa integer 0-100.', 'Ambang tertinggi diuji LEBIH DULU.', 'Kalau True, function BERHENTI di sini dan mengembalikan "A".', 'Ambang berikutnya, diuji hanya jika baris di atasnya False.', 'return "B" dan berhenti.', 'Ambang berikutnya lagi.', 'return "C" dan berhenti.', 'Jalur sisa, kalau semua ambang di atas False.', 'return "D".']}
          concept="Fungsi ini belum dipakai sendirian -- lanjut di slide berikutnya dengan is_passed, lalu dipanggil bersama dari file lain." />
      </div>
      {ctx.stage('getGrade')}
    </div>
  )},
  {ref: 'S9', kind: 'Lab kode - bagian 5', title: 'Membuat grades.py (2/2): is_passed', body: () => (
    <div className="no-reveal">
      <Example id="s9"
        code={'def is_passed(score):\n    return score >= 75'}
        output={'(dipanggil dari file lain, lihat slide berikutnya)'}
        lines={['def menerima satu parameter, score.', 'Satu baris: langsung return hasil perbandingan score >= 75 (True/False).']}
        concept="get_grade dan is_passed sama-sama mengasumsikan score sudah integer 0-100; validasi input yang lebih ketat dibahas di Pertemuan 05. Keduanya tidak perlu print di dalamnya -- itu urusan file yang memanggilnya." />
    </div>
  )},
  {ref: 'S10', kind: 'Lab kode - bagian 6', title: 'Memanggil function dari file lain (Google Colab)', body: () => (
    <div className="no-reveal">
      <p className="body-l muted" style={{marginBottom: 10}}>Karena bootcamp ini memakai Google Colab (bukan VS Code dengan beberapa file di folder yang sama), "file terpisah" dibuat dengan <code>%%writefile</code> di satu sel notebook, lalu diimpor dari sel lain.</p>
      <ColabCells />
      <div className="panel colab-out">
        <div className="panel-h">Output yang diharapkan (Cell 2 lanjutan)</div>
        <pre className="out">C{'\n'}False</pre>
        <p style={{marginTop: 6}}><code>%%writefile</code> menulis isi sel itu menjadi file sungguhan di lingkungan Colab, baru bisa di-<code>import</code> dari sel lain seperti modul Python biasa. Catatan: jangan beri nama file sama dengan library yang mau dipakai (misalnya <code>csv.py</code>).</p>
      </div>
    </div>
  )},
  {ref: 'S11', kind: 'Lab kode - bagian 7', title: 'Default argument dan keyword argument', anim: 'defaultKwArg', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s11"
          code={'def greet(name, greeting="Hello"):\n    return greeting + ", " + name\n\nprint(greet("Budi"))\nprint(greet("Budi", greeting="Good morning"))'}
          output={'Hello, Budi\nGood morning, Budi'}
          lines={['greeting="Hello" adalah DEFAULT VALUE -- dipakai kalau argument itu tidak diisi saat memanggil.', 'Isinya menggabungkan greeting dan name jadi satu kalimat sapaan.', 'Hanya name yang diisi; greeting otomatis memakai default "Hello".', 'greeting diisi lewat KEYWORD ARGUMENT (menyebut nama parameternya langsung), menggantikan default.']}
          concept="Default value membuat argument itu opsional. Keyword argument menyebut nama parameter saat memanggil, jadi urutannya tidak harus persis sama dengan definisi." />
      </div>
      {ctx.stage('defaultKwArg')}
    </div>
  )},
  {ref: 'S12', kind: 'Materi inti - bagian 4', title: 'Scope: ke mana variabel terlihat', anim: 'scopeDemo', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s12"
          code={'def calculate():\n    total = 10 + 5\n    return total\n\nprint(calculate())\nprint(total)'}
          output={'15\nNameError: name \'total\' is not defined'}
          lines={['def calculate() tidak menerima parameter apa pun.', 'total dibuat DI DALAM calculate -- ia hanya dikenal (local) di sana.', 'return mengirim nilainya keluar sebelum local scope itu dibuang.', 'Berjalan normal: calculate() mengembalikan 15, lalu dicetak.', 'total TIDAK dikenal di luar function -- baris ini sengaja memicu NameError.']}
          concept="Oper informasi lewat parameter dan return value, JANGAN mengandalkan variabel di dalam function 'bocor' keluar (atau sebaliknya)." />
      </div>
      {ctx.stage('scopeDemo')}
    </div>
  )},
  {ref: 'S13', kind: 'Lab kode - bagian 8', title: 'Docstring dan tanggung jawab yang fokus', body: () => (
    <div className="no-reveal">
      <Example id="s13"
        code={'def double(value):\n    """Return twice the given value."""\n    return value * 2\n\nprint(double(7))\nprint(double.__doc__)'}
        output={'14\nReturn twice the given value.'}
        lines={['def double(value): menerima satu parameter.', 'String tiga kutip di awal body adalah DOCSTRING -- mendokumentasikan apa yang dilakukan function ini.', 'Baris perhitungan yang sesungguhnya; docstring di atasnya tidak mengubah hasil apa pun.', 'Memanggil function seperti biasa; docstring tidak ikut dieksekusi sebagai pernyataan.', 'double.__doc__ mengambil teks docstring itu -- ini BUKAN comment biasa (#), bisa diakses lewat kode.']}
        concept="Docstring menjelaskan TUJUAN function dalam satu-dua kalimat, berguna terutama saat function punya satu tanggung jawab yang jelas dan fokus." />
    </div>
  )},
  {ref: 'S14', kind: 'Lab terpandu - bagian 1', title: 'Laporan modular (1/2): show_result', anim: 'modularReport', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s14"
          code={'from grades import get_grade, is_passed\n\ndef show_result(name, score):\n    if is_passed(score):\n        status = "Pass"\n    else:\n        status = "Retry"\n    print(name, get_grade(score), status)\n\nshow_result("Andi", 85)'}
          output={'Andi B Pass'}
          lines={['Mengimpor DUA function dari grades.py yang dibuat di S8-S9.', 'show_result menerima name dan score, lalu menggabungkan hasil dari function lain.', 'Memanggil is_passed dari grades.py -- tidak perlu ditulis ulang di sini.', 'status untuk kasus lulus.', 'Jalur alternatif kalau is_passed bernilai False.', 'status untuk kasus belum lulus.', 'Mencetak name, hasil get_grade(score), dan status dalam satu baris.', 'Memanggil show_result untuk data pertama: Andi dengan skor 85.']}
          concept="show_result tidak menghitung nilai huruf atau status kelulusan sendiri -- ia MEMANGGIL get_grade dan is_passed yang sudah dibuat sebelumnya. Lanjut di slide berikutnya dengan data kedua." />
      </div>
      {ctx.stage('modularReport')}
    </div>
  )},
  {ref: 'S15', kind: 'Lab terpandu - bagian 2', title: 'Laporan modular (2/2): data kedua', body: () => (
    <div className="no-reveal">
      <Example id="s15"
        code={'show_result("Budi", 70)'}
        output={'Andi B Pass\nBudi C Retry'}
        lines={['Memanggil show_result lagi untuk data kedua: Budi dengan skor 70 -- get_grade(70)="C", is_passed(70)=False jadi Retry.']}
        concept='Catatan (bukan wajib dipakai): baris if/else di show_result bisa disingkat dengan conditional expression, status = "Pass" if is_passed(score) else "Retry" -- hasilnya identik.' />
    </div>
  )},
  {ref: 'S16', kind: 'Lab kode - bagian 9', title: 'Menguji function dengan assert', anim: 'assertDemo', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s16"
          code={'from grades import get_grade, is_passed\n\nassert get_grade(89) == "B"\nassert get_grade(90) == "A"\nassert is_passed(74) == False\nassert is_passed(75) == True\nprint("Four checks passed")'}
          output={'Four checks passed'}
          lines={['Mengimpor function yang mau diuji.', 'assert MENGECEK kondisi ini; kalau False, program berhenti seketika dengan AssertionError.', 'Mengecek ambang tepat di 90.', 'Mengecek ambang tepat di 75 untuk status lulus -- harus False.', 'Mengecek ambang tepat di 75 -- harus True.', 'Baris ini hanya tercapai kalau KEEMPAT assert di atasnya True.']}
          concept="assert dipakai untuk MENGUJI kode kita sendiri (kasus batas termasuk), bukan untuk memvalidasi input dari pengguna." />
      </div>
      {ctx.stage('assertDemo')}
    </div>
  )},
  {ref: 'S17', kind: 'Lab terpandu', title: 'Lab terpandu dan tugas Hari 4', body: () => (
    <div className="lead-wrap">
      <p className="lead">10 poin tugas hari ini:</p>
      <ul className="qs">
        <li>Pindahkan function get_grade dan is_passed ke grades.py (4 poin).</li>
        <li>Buat laporan yang memanggil kedua function itu untuk 3 data siswa (3 poin).</li>
        <li>Uji dengan skor 70, 74, 75, 80, 90, 100 (2 poin).</li>
        <li>Jelaskan dengan kata-kata sendiri kenapa return mendukung reuse (1 poin).</li>
      </ul>
      <p className="lead muted" style={{marginTop: 28}}>Exit ticket: kalau nilai balik dari function yang CUMA print (bukan return) di-assign ke sebuah variabel, apa isinya? Prediksi jawabannya sebelum mengujinya sendiri.</p>
    </div>
  )},
  {ref: 'S18', kind: 'Penutup', title: 'Ekstensi opsional: rekursi', anim: 'recursionCountdown', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s18"
          code={'def countdown(n):\n    if n <= 0:\n        print("Finished")\n        return\n    print(n)\n    countdown(n - 1)\n\ncountdown(3)'}
          output={'3\n2\n1\nFinished'}
          lines={['def countdown(n): mendefinisikan function rekursif ini.', 'BASE CASE: syarat berhenti -- tanpa ini, rekursi tidak pernah selesai.', 'Mencetak "Finished" lalu return kosong, menghentikan panggilan ini.', 'return kosong menghentikan pemanggilan ini begitu base case tercapai.', 'Mencetak n untuk kasus biasa (belum mencapai base case).', 'Function memanggil DIRINYA SENDIRI dengan input yang lebih sederhana (n - 1).', 'Pemanggilan pertama, mulai dari n=3.']}
          concept="Function rekursif memanggil dirinya sendiri; WAJIB punya base case yang bisa tercapai supaya berhenti. Dipakai untuk integer di contoh ini -- pakai for/while kalau itu lebih simpel, tidak wajib untuk app akhir bootcamp." />
      </div>
      {ctx.stage('recursionCountdown')}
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
              <p className="cover-meta">Pertemuan 4 · def, parameter, argument, return, scope</p>
              <p className="cover-hint">{'\u2192'} berikutnya - {'\u2190'} sebelumnya</p>
            </section>
          ) : (
            <main className="canvas">
              <header className="head">
                <div className="kind-row">
                  <p className="kind">{p.kind}</p>
                  {p.ref === 'S18' && <span className="badge-opt">Bonus · Opsional</span>}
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
