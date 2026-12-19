import React, {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import './styles.css';
import {ANIMS} from './anim/anims';
import {AnimCtl, AnimStage} from './AnimStage';
import {LOGO_NAVY, LOGO_WHITE} from './logos';
import {LiveDemo} from './LiveDemo';
import {InterpreterReader, ReaderCtl, ReaderCtx} from './InterpreterReader';
import {aman} from './aman';
import {collectBlocks, hide, pageIn, show, showAll, titleIn, unhide} from './motion';

const A = Object.fromEntries(ANIMS.map((a) => [a.id, a]));

type PageDef = {ref: string; kind: string; title: string; anim?: string; cover?: boolean; body: (ctx: Ctx) => React.ReactNode};
type Ctx = {stage: (id: string, extra?: Record<string, unknown>, resetKey?: string | number) => React.ReactNode; score: number; setScore: (n: number) => void};

/** Blok "kode + penjelasan per baris" (skema Interpreter membaca: mata menyusuri baris, catatan muncul satu per satu lewat
 *  InterpreterReader) dan output & konsep. Sama dengan Pertemuan 02. Tinggi panel breakdown dihitung dari ruang yang
 *  benar-benar tersisa di bawah blok kode, jadi kode berapa pun panjangnya tetap pas di slide: kalau penjelasan tidak
 *  muat, panel itu sendiri yang scroll (bukan slide). */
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
      const scale = canvasRect.height / canvas.offsetHeight; // skala panggung (tinggi kanvas bisa 920..1360 di ruang slide)
      if (!(scale > 0)) return;
      // di layout lesson panel Output/Konsep ada di BAWAH breakdown (bukan di kolom sebelah): sisihkan tingginya
      const out = demoWrap.closest('.example')?.lastElementChild as HTMLElement | null;
      const stacked = !!out && getComputedStyle(demoWrap.closest('.example') as HTMLElement).display === 'block';
      const below = stacked && out ? out.getBoundingClientRect().height + 12 * scale : 0;
      const availableOnScreen = canvasRect.bottom - demoRect.bottom - 24 * scale - 28 * scale - below;   // 28 = padding bawah .body
      setBreakdownMax(Math.max(90, Math.round(availableOnScreen / scale)));
    };
    recalc();
    // jaga-jaga: font Inter baru selesai dimuat / layout belum sepenuhnya settle pada paint pertama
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

const Shape: React.FC<{k: string}> = ({k}) => {
  const s = {fill: '#fff', stroke: '#08264D', strokeWidth: 3};
  return (
    <svg width="150" height="76" viewBox="0 0 150 76" aria-hidden="true">
      {k === 'oval' && <rect x="4" y="8" width="142" height="60" rx="30" {...s} />}
      {k === 'para' && <polygon points="28,8 146,8 122,68 4,68" {...s} />}
      {k === 'rect' && <rect x="4" y="8" width="142" height="60" {...s} />}
      {k === 'dia' && <polygon points="75,4 146,38 75,72 4,38" {...s} />}
      {k === 'arrow' && <><path d="M8 38 H130" stroke="#08264D" strokeWidth="4" /><path d="M124 26 L146 38 L124 50 z" fill="#08264D" /></>}
    </svg>
  );
};

const ColabLink: React.FC = () => {
  const [copyMessage, setCopyMessage] = useState('');

  const copyLink = async () => {
    const url = 'https://colab.research.google.com/';
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setCopyMessage('Link berhasil disalin.');
        return;
      }
    } catch {
      // Sandboxed artifact origins may deny Clipboard API access; try the legacy copy command.
    }

    const textarea = document.createElement('textarea');
    textarea.value = url;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    const copied = document.execCommand('copy');
    textarea.remove();
    setCopyMessage(copied ? 'Link berhasil disalin.' : 'Link belum bisa disalin. Silakan salin URL secara manual.');
  };

  return (
    <div className="colab-copy">
      <p className="body-l">Mulai belajar Python di Google Colab, lingkungan coding yang berjalan di browser.</p>
      <p className="colab-url"><code>https://colab.research.google.com/</code></p>
      <button className="btn" type="button" onClick={copyLink}>Salin link</button>
      <p className="colab-instructions">Buka tab baru sendiri (Ctrl/Cmd+T), lalu tempel link ini (Ctrl/Cmd+V) dan Enter.</p>
      <p className="colab-independent">Ini membuat tab benar-benar independen, bukan dibuka dari sini.</p>
      <span className="colab-copy-status" role="status" aria-live="polite">{copyMessage}</span>
    </div>
  );
};

const PAGES: PageDef[] = [
  {ref: 'S1', kind: '', title: 'Computational Thinking & Dasar Python', cover: true, body: () => null},
  {ref: 'S2', kind: 'Materi inti', title: 'Selamat datang: berpikir sebelum coding', body: () => (
    <div className="lead-wrap">
      <p className="lead">Bayangkan seorang guru punya skor tiga siswa dan harus menentukan siapa yang lulus. Bagaimana komputer bisa membantu?</p>
      <p className="lead muted">Di akhir pertemuan ini, kamu akan mendeskripsikan masalah, merencanakan solusi, dan menulis script Python pertamamu.</p>
    </div>
  )},
  {ref: 'S3', kind: 'Materi inti', title: 'Tujuan pembelajaran', body: () => (
    <ol className="goals">
      <li>Menerapkan dekomposisi, pengenalan pola, abstraksi, dan perancangan algoritma pada masalah nyata.</li>
      <li>Menggambar flowchart dengan simbol dan cabang keputusan yang tepat.</li>
      <li>Menjalankan file Python; membuat variabel, menampilkan nilai, dan mengidentifikasi tipenya.</li>
      <li>Menjelaskan perbedaan antara komentar dan string.</li>
    </ol>
  )},
  {ref: 'S4', kind: 'Materi inti', title: 'Masalahnya: grade tracker milik guru', body: () => (
    <div className="two">
      <div>
        <p className="body-l">Guru menerima nama dan skor. Guru ingin menampilkan nama, skor, dan status kelulusan setiap siswa.</p>
        <table className="tbl"><thead><tr><th>Nama</th><th>Skor</th><th>Status</th></tr></thead>
          <tbody><tr><td>Andi</td><td>85</td><td>?</td></tr><tr><td>Budi</td><td>70</td><td>?</td></tr><tr><td>Citra</td><td>75</td><td>?</td></tr></tbody></table>
      </div>
      <div className="panel">
        <div className="panel-h">Tanyakan ke kelas</div>
        <ul className="qs"><li>Informasi apa yang kita perlukan?</li><li>Langkah apa yang berulang?</li><li>Apa yang harus terjadi jika skornya tepat 75?</li></ul>
      </div>
    </div>
  )},
  {ref: 'S5', kind: 'Materi inti', title: 'Computational thinking', body: () => (
    <>
      <p className="body-l">Computational thinking membantu kita merancang solusi sebelum menulis kode.</p>
      <div className="pillars">
        {[['01', 'Dekomposisi', 'Pecah masalah besar menjadi tugas-tugas yang lebih kecil.'], ['02', 'Pengenalan pola', 'Temukan langkah yang berulang dan kesamaannya.'], ['03', 'Abstraksi', 'Pilih detail yang penting bagi tujuan.'], ['04', 'Algoritma', 'Tulis langkah-langkah yang tepat dan berurutan.']].map(([n, t, d]) => (
          <div key={n}><b>{n}</b><strong>{t}</strong><span>{d}</span></div>
        ))}
      </div>
    </>
  )},
  {ref: 'S6', kind: 'Materi inti', title: 'Dekomposisi: pecah masalahnya', anim: 'dekomposisi', body: ({stage}) => (
    <div className="with-anim">
      <div className="side"><p>Pecah tracker menjadi tugas-tugas yang lebih kecil. Setiap tugas bisa dikerjakan dan diuji sendiri.</p></div>
      {stage('dekomposisi')}
    </div>
  )},
  {ref: 'S7', kind: 'Materi inti', title: 'Pengenalan pola: temukan yang berulang', anim: 'pola', body: ({stage}) => (
    <div className="with-anim">
      <div className="side"><p>Setiap siswa diperlakukan dengan operasi yang sama: <b>bandingkan skor dengan 75</b>.</p></div>
      {stage('pola')}
    </div>
  )},
  {ref: 'S8', kind: 'Materi inti', title: 'Abstraksi: simpan detail yang relevan', anim: 'abstraksi', body: ({stage}) => (
    <div className="with-anim">
      <div className="side"><p>Apa yang dibutuhkan grade tracker untuk menentukan lulus atau ulang?</p><p className="muted">Tanya: apakah usia diperlukan untuk perhitungan nilai?</p></div>
      {stage('abstraksi')}
    </div>
  )},
  {ref: 'S9', kind: 'Materi inti', title: 'Algoritma: tulis solusi yang berurutan', body: () => (
    <div className="two">
      <div>
        <p className="body-l">Untuk skor yang sudah valid:</p>
        <ol className="algo"><li>Mulai.</li><li>Terima skor siswa.</li><li>Jika skor minimal 75, tampilkan “Pass”.</li><li>Jika tidak, tampilkan “Retry”.</li><li>Selesai.</li></ol>
      </div>
      <div className="panel">
        <div className="panel-h">Uji dengan 74, 75, dan 76</div>
        <p>Telusuri langkahnya untuk setiap skor bersama kelas. Algoritma harus punya operasi yang jelas dan titik berhenti.</p>
      </div>
    </div>
  )},
  {ref: 'S10', kind: 'Materi inti', title: 'Simbol flowchart', body: () => (
    <table className="tbl symbols">
      <thead><tr><th>Bentuk</th><th>Nama</th><th>Arti</th><th>Contoh</th></tr></thead>
      <tbody>
        <tr><td><Shape k="oval" /></td><td>Terminator</td><td>Memulai atau mengakhiri proses</td><td>Mulai / Selesai</td></tr>
        <tr><td><Shape k="para" /></td><td>Input / Output</td><td>Input atau output</td><td>Terima skor, tampilkan hasil</td></tr>
        <tr><td><Shape k="rect" /></td><td>Proses</td><td>Aksi</td><td><code>total = total + score</code></td></tr>
        <tr><td><Shape k="dia" /></td><td>Keputusan</td><td>Kondisi</td><td><code>score ≥ 75?</code></td></tr>
        <tr><td><Shape k="arrow" /></td><td>Panah</td><td>Arah alur kontrol</td><td>Ya / Tidak</td></tr>
      </tbody>
    </table>
  )},
  {ref: 'S11', kind: 'Materi inti', title: 'Flowchart: lulus atau ulang', anim: 'flowchart', body: ({stage, score, setScore}) => <FlowPage stage={stage} score={score} setScore={setScore} />},
  {ref: 'S12', kind: 'Materi inti', title: 'Siapkan lingkungan coding-mu', body: () => (
    <div className="two">
      <div>
        <ColabLink />
        <ol className="algo colab-steps">
          <li>Login dengan akun Google jika diminta.</li>
          <li>Buat notebook baru dari menu <b>File → New notebook</b>.</li>
          <li>Tulis kode Python di sebuah cell, misalnya <code>print("Halo!")</code>.</li>
          <li>Tekan <b>Shift + Enter</b> untuk menjalankan cell.</li>
        </ol>
      </div>
      <div className="panel">
        <div className="panel-h">Opsi cepat</div>
        <p><a href="https://colab.research.google.com/" target="_blank" rel="noreferrer">Buka Google Colab</a></p>
        <p className="colab-warning">Kalau halaman kosong atau muncul error setelah klik, pakai cara salin-link di atas.</p>
        <div className="panel-h">Tips memakai Colab</div>
        <ul className="qs small">
          <li>Login ke akun Google jika diminta.</li>
          <li>Jika notebook belum terbuka, pilih <b>New notebook</b> dari halaman Colab.</li>
          <li>Jika cell belum berjalan, hubungkan runtime lalu tekan <b>Shift + Enter</b>.</li>
        </ul>
      </div>
    </div>
  )},
  {ref: 'S13', kind: 'Lab kode', title: 'Program pertamamu', body: () => (
    <Example id="s13"
      code={'print("Welcome to Python Bootcamp")\nprint("Hello, SPI!")'}
      output={'Welcome to Python Bootcamp\nHello, SPI!'}
      lines={['print: menampilkan teks di dalam kurung.', 'print kedua: baris berikutnya di layar.']}
      concept="Coba ganti SPI dengan namamu sendiri, lalu Run." />
  )},
  {ref: 'S14', kind: 'Latihan', title: 'Variabel dan assignment', anim: 'variabel', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <p>Variabel adalah nama yang merujuk ke sebuah nilai. <code>=</code> mengikat nama ke sebuah nilai.</p>
        <Example id="s14"
          code={'name = "Andi"\nscore = 85\nprint("Score:", score)\nscore = 75\nprint("Score:", score)'}
          output={'Score: 85\nScore: 75'}
          lines={['Membuat variabel name dan mengikatnya ke teks "Andi".', 'Membuat variabel score berisi 85.', 'print membaca isi score saat baris ini dijalankan: tampil 85.', 'Mengikat ulang score ke 75; nilai 85 diganti.', 'print membaca isi score lagi: sekarang tampil 75.']}
          concept="Nama variabel tidak boleh diawali angka atau mengandung spasi; nama bersifat case-sensitive." />
      </div>
      {ctx.stage('variabel')}
    </div>
  )},
  {ref: 'S15', kind: 'Lab kode', title: 'Tipe dasar', anim: 'tipe', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s15"
          code={'age = 17\nheight = 158.5\nname = "Andi"\nis_active = True\nprint(type(age))\nprint(type(height))\nprint(type(name))\nprint(type(is_active))'}
          output={"<class 'int'>\n<class 'float'>\n<class 'str'>\n<class 'bool'>"}
          lines={['age: bilangan bulat (int).', 'height: pecahan (float).', 'name: teks (str).', 'is_active: True/False (bool).', 'Menampilkan tipe age: int.', 'Menampilkan tipe height: float.', 'Menampilkan tipe name: str.', 'Menampilkan tipe is_active: bool.']}
          concept="Boolean ditulis True/False dengan huruf kapital T dan F." />
      </div>
      {ctx.stage('tipe')}
    </div>
  )},
  {ref: 'S16', kind: 'Lab kode', title: 'Sekilas tipe koleksi', body: () => (
    <Example id="s16"
      code={'scores = [85, 70, 75]\npoint = (3, 4)\nclubs = {"music", "sports"}\nstudent = {"name": "Andi", "score": 85}\nprint(scores)\nprint(student)'}
      output={"[85, 70, 75]\n{'name': 'Andi', 'score': 85}"}
      lines={['list: urutan nilai, bisa diubah.', 'tuple: seperti list, tapi tidak bisa diubah.', 'set: kumpulan nilai unik.', 'dict: pasangan kunci dan nilai.', 'Menampilkan isi list.', 'Menampilkan isi dict.']}
      concept="“Primitif” dan “non-primitif” adalah label pengajaran, bukan pembagian tipe resmi Python." />
  )},
  {ref: 'S17', kind: 'Lab kode', title: 'Komentar dan teks multi-baris', anim: 'komentar', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <p>Komentar baris diawali <code>#</code> di luar string.</p>
        <Example id="s17"
          code={'# Store the student\'s score.\nscore = 85\n# Display the score.\nprint(score)\nmessage = """Welcome to Python.\nLet us learn together."""\nprint(message)'}
          output={'85\nWelcome to Python.\nLet us learn together.'}
          lines={['Komentar: Python melewati baris ini.', 'Menyimpan 85 di variabel score.', 'Komentar lagi: dilewati.', 'Menampilkan isi score: 85.', 'Membuka string tiga kutip; isinya berlanjut ke baris berikutnya.', 'Menutup string tiga kutip: dua baris tersimpan di message.', 'Menampilkan isi message dalam dua baris.']}
          concept="Untuk beberapa baris komentar, gunakan # di setiap baris. Tanda kutip tiga membuat string multi-baris, bukan sintaks komentar khusus." />
      </div>
      {ctx.stage('komentar')}
    </div>
  )},
  {ref: 'S18', kind: 'Latihan', title: 'Lab terpandu: profil siswa', body: () => (
    <div className="two">
      <div>
        <p className="body-l">Buat notebook <code>student_profile.ipynb</code>.</p>
        <ol className="algo">
          <li>Mulai dengan <code>name</code> dan <code>score</code> saja.</li>
          <li>Tambahkan <code>age</code>, <code>height</code>, <code>is_active</code> satu demi satu.</li>
          <li>Cetak label yang bermakna dan periksa empat tipe dengan <code>type()</code>.</li>
          <li>Tambahkan dua komentar <code>#</code>.</li>
          <li>Tunjukkan program berjalan tanpa error.</li>
        </ol>
      </div>
      <div className="panel">
        <div className="panel-h">Untuk peserta</div>
        <p>Kerjakan di <b>latihan.html</b>, bagian Lab. Tombol Periksa mengecek keenam kriteria dan memberi petunjuk bertahap.</p>
      </div>
    </div>
  )},
  {ref: 'S19', kind: 'Latihan', title: 'Tugas mandiri dan cek akhir', body: () => (
    <div className="two">
      <table className="tbl">
        <thead><tr><th>Hari 1 (10 poin)</th><th>Poin</th></tr></thead>
        <tbody>
          <tr><td>Flowchart dengan rute Ya/Tidak yang benar; uji manual untuk 74 dan 75</td><td>4</td></tr>
          <tr><td>Script profil siswa: minimal lima nilai dari empat tipe dasar</td><td>4</td></tr>
          <tr><td>Dua komentar yang bermakna dan demonstrasi output yang benar</td><td>2</td></tr>
        </tbody>
      </table>
      <div className="panel">
        <div className="panel-h">Exit ticket</div>
        <ul className="qs"><li>Praktik CT mana yang membuang informasi yang tidak relevan?</li><li>Prediksi <code>print("85")</code> versus <code>print(85)</code>.</li></ul>
      </div>
    </div>
  )},
  {ref: 'S19', kind: 'Latihan', title: 'Exit ticket: print("85") versus print(85)', anim: 'print85', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <p>Keduanya menampilkan 85, tetapi nilainya bertipe berbeda. Prediksi dulu, lalu periksa dengan <code>type()</code>.</p>
        <Example id="s19"
          code={'print("85")\nprint(85)\nprint(type("85"))\nprint(type(85))\nprint(85 + 15)\nprint("85" + 15)'}
          output={"85\n85\n<class 'str'>\n<class 'int'>\n100\nTypeError"}
          lines={['Teks "85" tampil sebagai 85.', 'Angka 85 tampil sama persis: 85.', 'type() menunjukkan "85" bertipe str (teks).', 'type() menunjukkan 85 bertipe int (angka).', 'Angka + angka: 85 + 15 menghasilkan 100.', 'Teks + angka: Python menolak dengan TypeError.']}
          concept="Tampilan di layar sama, tetapi tipenya berbeda. Teks dan angka tidak otomatis nyambung." />
      </div>
      {ctx.stage('print85')}
    </div>
  )},
];

const FlowPage: React.FC<{stage: Ctx['stage']; score: number; setScore: (n: number) => void}> = ({stage, score, setScore}) => {
  const [draft, setDraft] = useState(String(score));
  const [err, setErr] = useState('');
  const apply = (v: string) => {
    const n = Number(v);
    if (!v.trim() || !Number.isFinite(n) || n < 0 || n > 100) { setErr('Masukkan skor 0–100. Flowchart ini menganggap skor sudah valid.'); return; }
    setErr(''); setDraft(String(n)); setScore(n);
    (document.activeElement as HTMLElement | null)?.blur();
  };
  return (
    <div className="with-anim">
      <div className="side">
        <label className="score-l" htmlFor="flow-score">Skor yang ditelusuri</label>
        <div className="score-row">
          <input id="flow-score" type="number" min={0} max={100} value={draft} onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') apply(draft); }} />
          <button type="button" className="btn primary" onClick={() => apply(draft)}>Pakai</button>
        </div>
        <div className="score-quick">
          {[74, 75, 76].map((v) => <button key={v} type="button" className="btn" aria-pressed={score === v} onClick={() => apply(String(v))}>{v}</button>)}
        </div>
        <p className="err" role="alert">{err}</p>
        <p className="muted">Telusuri skor 74 dan 75. Rute mana yang diambil masing-masing?</p>
      </div>
      {stage('flowchart', {score}, score)}
    </div>
  );
};

/* --------------------------------------------------------------- app */
const App: React.FC = () => {
  const [page, setPage] = useState(() => {
    const n = Number(aman.get('spi-p01-kelas-page'));
    return Number.isInteger(n) && n >= 0 && n < PAGES.length ? n : 0;
  });
  const [entry, setEntry] = useState<'start' | 'end'>('start');
  const [score, setScore] = useState(74);
  const [fit, setFit] = useState<Fit>(() => computeFit());
  const ctl = useRef<AnimCtl | null>(null);        // animasi Remotion halaman ini
  const reader = useRef<ReaderCtl | null>(null);   // InterpreterReader halaman ini (mata + catatan per baris)
  const pageRef = useRef(page);
  pageRef.current = page;

  useEffect(() => {
    const onResize = () => setFit(computeFit());
    const mq = window.matchMedia('(pointer: coarse)');
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    mq.addEventListener('change', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      mq.removeEventListener('change', onResize);
    };
  }, []);
  useEffect(() => { aman.set('spi-p01-kelas-page', String(page)); }, [page]);

  // Kulit GSAP: arah transisi, dan poin yang muncul satu per tekanan → (hanya saat tiba lewat →; goto/Home/End/← menampilkan semuanya)
  const arrive = useRef<{dir: number; prog: boolean}>({dir: 0, prog: false});
  const blocks = useRef<{list: HTMLElement[]; shown: number; prog: boolean}>({list: [], shown: 0, prog: false});
  const go = useCallback((n: number, how: 'start' | 'end', dir = 0, prog = false) => {
    if (n < 0 || n >= PAGES.length) return;
    arrive.current = {dir, prog}; ctl.current = null; reader.current = null; setEntry(how); setPage(n);
  }, []);
  // Satu titik kontrol per slide: di slide beranimasi, `ctl` (AnimStage) menggerakkan baris kode (mata InterpreterReader)
  // DAN langkah animasi sekaligus lewat meta.lineMap; di slide kode biasa, reader berjalan sendiri.
  // Lalu poin teks; baru pindah slide. prev() membalik urutan.
  const next = useCallback(() => {
    if (ctl.current ? ctl.current.next() : reader.current?.next()) return;
    const b = blocks.current;
    if (b.prog && b.shown < b.list.length) { show(b.list[b.shown++]); return; }
    go(pageRef.current + 1, 'start', 1, true);
  }, [go]);
  const prev = useCallback(() => {
    if (ctl.current ? ctl.current.prev() : reader.current?.prev()) return;
    const b = blocks.current;
    if (b.prog && b.shown > 0) { unhide(b.list[--b.shown]); return; }
    go(pageRef.current - 1, 'end', -1, false);
  }, [go]);
  useLayoutEffect(() => {
    const st = document.querySelector<HTMLElement>('.stage');
    const root = st?.querySelector<HTMLElement>(':scope > .canvas, :scope > .cover') ?? null;
    const list = collectBlocks(st?.querySelector<HTMLElement>('.body') ?? null);
    const prog = arrive.current.prog && list.length > 0;
    blocks.current = {list, shown: 0, prog};
    if (prog) hide(list); else showAll(list);
    pageIn(root, arrive.current.dir);
    if (arrive.current.dir) titleIn(st);
  }, [page]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select')) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (t.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
      else if (e.key === 'Home') { e.preventDefault(); go(0, 'start', -1); }
      else if (e.key === 'End') { e.preventDefault(); go(PAGES.length - 1, 'start', 1); }
      else if (e.key === ' ') { e.preventDefault(); (ctl.current ?? reader.current)?.replay(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, go]);

  useEffect(() => {
    (window as any).__kelas = {
      page: () => pageRef.current, total: PAGES.length, pages: PAGES.map((p) => ({ref: p.ref, title: p.title, anim: p.anim || null})),
      anim: () => (ctl.current ? ctl.current.info() : null), goto: (n: number) => go(n, 'start'),
    };
  }, [go]);

  const P = PAGES[page];
  const ctx: Ctx = {
    score, setScore,
    stage: (id, extra, resetKey) => <AnimStage key={`${page}-${id}`} ref={(r) => { ctl.current = r; }} meta={A[id]} initial={entry} extraProps={extra} resetKey={resetKey} />,
  };
  const readerCtx = {reg: reader, entry};
  const num = `${String(page + 1).padStart(2, '0')}/${PAGES.length}`;
  // geser kiri/kanan di layar sentuh = Berikutnya/Sebelumnya (kecuali di editor dan kolom isian)
  const touch0 = useRef<{x: number; y: number; t: number} | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.target as HTMLElement;
    touch0.current = e.touches.length === 1 && !t.closest('textarea, input, select') ? {x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now()} : null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = touch0.current; touch0.current = null;
    if (!s) return;
    const p = e.changedTouches[0], dx = p.clientX - s.x, dy = p.clientY - s.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy) && Date.now() - s.t < 800) (dx < 0 ? next : prev)();
  };
  return (
    <div className={`viewport${fit.portrait ? ' portrait' : ''}${fit.touch ? ' touch' : ''}`} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="stage-area" style={{height: fit.areaH}}>
      <div className={`stage${fit.h > 1080 ? ' tall' : ''}`} style={{width: fit.w, height: fit.h, transform: `translate(-50%, -50%) scale(${fit.scale})`}}>
        {P.cover ? (
          <section className="cover" aria-labelledby="ttl">
            <img className="cover-logo" src={LOGO_WHITE} alt="Sekolah Programming Indonesia" width={285} height={79} />
            <p className="cover-kicker">Bootcamp Libur Tahun Baru</p>
            <h1 id="ttl" tabIndex={-1}>Computational Thinking &amp; Dasar Python</h1>
            <p className="cover-meta">Python / Pertemuan 01/08</p>
            <p className="cover-hint">Navigasi: → / ← · Spasi mengulang langkah animasi · Home / End</p>
          </section>
        ) : (
          <main className="canvas" aria-labelledby="ttl">
            <div className="wm" aria-hidden="true" style={{backgroundImage: `url("${wmTile()}")`}} />
            <header className="head">
              <p className="kind">{P.kind}</p>
              <h1 id="ttl" tabIndex={-1}>{P.title}</h1>
            </header>
            {/* key={page}: setiap slide mulai dengan state breakdown sendiri (tidak terbawa dari slide sebelumnya) */}
            <ReaderCtx.Provider value={readerCtx}>
              <div className="body" key={page}>{P.body(ctx)}</div>
            </ReaderCtx.Provider>
          </main>
        )}
        <footer className="bar">
          <img src={LOGO_WHITE} alt="Sekolah Programming Indonesia" width={108} height={30} />
          <span className="bt">Holiday New Year Bootcamp</span>
          <span className="meta">Python / Pertemuan 01 dari 08 · <b>{P.ref}</b> · <span data-testid="num">{num}</span></span>
          <nav className="nav" aria-label="Navigasi halaman">
            <button type="button" className="btn" onClick={prev} disabled={page === 0}>Sebelumnya</button>
            <button type="button" className="btn primary" onClick={next}>Berikutnya</button>
          </nav>
        </footer>
      </div>
      </div>
      {fit.touch && (
        <nav className="touchnav" aria-label="Navigasi sentuh">
          <button type="button" className="tn-b" onClick={prev} disabled={page === 0} aria-label="Sebelumnya">‹</button>
          <p className="tn-pos"><b>{P.ref}</b> · {num}{fit.portrait && <span>Putar perangkat ke lanskap untuk tampilan lebih besar. Geser kiri/kanan untuk pindah.</span>}</p>
          <button type="button" className="tn-b primary" onClick={next} aria-label="Berikutnya">›</button>
        </nav>
      )}
    </div>
  );
};

/* Ukuran panggung. Panggung logis 1920 lebar; tingginya ikut rasio layar dari 16:9 sampai 4:3 supaya
   kanvas putih memenuhi layar 16:10 dan 4:3 tanpa letterbox. Layar potret (ponsel/tablet tegak)
   memakai 16:9 selebar layar, dengan tombol sentuh besar di bawahnya. */
type Fit = {w: number; h: number; scale: number; areaH: number; touch: boolean; portrait: boolean};
function computeFit(): Fit {
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const vh = window.visualViewport?.height || window.innerHeight;
  const portrait = vh > vw;
  const touch = portrait || window.matchMedia('(pointer: coarse)').matches;
  const navH = touch && !portrait ? 68 : 0;
  const w = 1920;
  if (portrait) {
    const scale = vw / w, h = 1080;
    return {w, h, scale, areaH: Math.round(h * scale), touch, portrait};
  }
  const areaH = vh - navH;
  const h = Math.round(Math.min(1440, Math.max(1080, (w * areaH) / vw)));
  const scale = Math.min(vw / w, areaH / h);
  return {w, h, scale, areaH, touch, portrait};
}

let wmCache = '';
function wmTile() {
  if (wmCache) return wmCache;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="620" height="320"><image xlink:href="${LOGO_NAVY}" x="20" y="30" width="230" height="64"/><image xlink:href="${LOGO_NAVY}" x="330" y="190" width="230" height="64"/></svg>`;
  wmCache = `data:image/svg+xml;base64,${btoa(svg)}`;
  return wmCache;
}

createRoot(document.getElementById('root')!).render(<App />);
