// Halaman kelas Pertemuan 02 (tipe data & manipulasi data) sebagai slide 1920x1080 yang bisa
// dinavigasi dengan panah kanan/kiri, seperti Pertemuan 01. Animasi konsep (list/tuple/set/dict/
// mutable/records) didaftarkan ke `ctl` lewat AnimStage, supaya satu ArrowRight/ArrowLeft memajukan
// LANGKAH animasi dulu, baru pindah slide setelah langkahnya habis -- tidak ada tombol terpisah.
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

/** Blok "kode + penjelasan per baris" di sebelah kiri (skema Interpreter membaca: mata menyusuri baris,
 *  catatan muncul satu per satu lewat InterpreterReader), output & konsep di sebelah kanan.
 *  Tinggi panel breakdown dihitung dari ruang yang benar-benar tersisa di bawah blok kode
 *  (bukan konstanta tebakan), supaya kode berapa pun panjangnya (sampai ~14 baris di S17) tetap
 *  pas di dalam slide: kalau penjelasannya tidak muat, panel itu sendiri yang scroll (bukan slide). */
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
      const scale = canvasRect.height / 1000; // .canvas tingginya 1000px di ruang slide (1080 - bar 80px)
      if (scale <= 0) return;
      // di layout bertumpuk (.lesson) panel Output/Konsep berada DI BAWAH breakdown: sisakan ruangnya
      const outPanel = demoWrap.parentElement?.nextElementSibling as HTMLElement | null;
      const stacked = !!outPanel && outPanel.getBoundingClientRect().top >= demoRect.bottom - 1;
      const reserve = stacked ? outPanel!.getBoundingClientRect().height + 12 * scale : 0;
      const availableOnScreen = canvasRect.bottom - demoRect.bottom - 24 - reserve;
      setBreakdownMax(Math.max(120, Math.round(availableOnScreen / scale)));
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

const PAGES: Page[] = [
  {ref: 'S1', kind: '', title: 'Tipe Data & Manipulasi Data', cover: true, body: () => null},
  {ref: 'S2', kind: 'Materi inti - bagian 1', title: 'Pengingat dan tujuan', body: () => (
    <div className="lead-wrap">
      <p className="lead">Di Pertemuan 01, kita sudah kenal variabel dan empat tipe data dasar: teks (<span className="term">string</span>), bilangan bulat (<span className="term">int</span>), bilangan desimal (<span className="term">float</span>), dan true/false (<span className="term">boolean</span>) — namun satu variabel hanya menyimpan satu nilai, untuk satu siswa.</p>
      <p className="lead">Bagaimana kalau kita punya 30 siswa? Variabel satu-satu jelas terlalu merepotkan, karena kita perlu membuat banyak variable.</p>
      <p className="lead muted">Jawabannya ada di pertemuan ini: menyimpan banyak data sekaligus (<span className="term">list</span>, <span className="term">tuple</span>, <span className="term">set</span>, <span className="term">dict</span>), mengolah teks dan angka, mengubah satu tipe data ke tipe lain, dan membedakan mengganti variabel dengan mengubah isinya langsung.</p>
    </div>
  )},
  {ref: 'S3', kind: 'Materi inti - bagian 2', title: 'Method string: rapikan dan format', body: () => (
    <Example id="s3"
      code={'name = "  andi saputra  "\nprint(name)\nprint(repr(name))\n\nclean = name.strip()\nprint(clean)\nprint(repr(clean))\n\nprint(clean.title())'}
      output={'  andi saputra  \n\'  andi saputra  \'\nandi saputra\n\'andi saputra\'\nAndi Saputra'}
      lines={[
        'Assignment: membuat variabel bernama name dan mengisinya dengan teks "  andi saputra  " (ada dua spasi di depan dan dua spasi di belakang).',
        'print() menampilkan isi name apa adanya. Spasi di tepi ada, tetapi tidak terlihat jelas di layar.',
        'repr() menampilkan isi name beserta tanda kutip, jadi spasi di awal dan akhir kelihatan jelas.',
        'Method strip() menghapus spasi di awal dan akhir string. Hasilnya disimpan ke variabel baru bernama clean; name tidak berubah.',
        'print() menampilkan isi clean. Sekarang tidak ada spasi di tepi.',
        'repr() pada clean: tanda kutip menempel langsung ke teks, bukti spasi di tepi sudah hilang.',
        'Method title() mengubah huruf pertama tiap kata menjadi kapital, lalu hasilnya dicetak.',
      ]}
      concept="String adalah urutan karakter. Method dipanggil dengan titik dan menghasilkan nilai baru; string awal tetap. print() menampilkan isi untuk dibaca orang, repr() menampilkan isi apa adanya lengkap dengan tanda kutip." />
  )},
  {ref: 'S4', kind: 'Materi inti - bagian 2', title: 'Method string lainnya', body: () => (
    <Example id="s4"
      code={'name = "Andi Saputra"\nprint(name.upper())\nprint(name.lower())\nprint(name.replace("Andi", "Budi"))\nprint(name.find("Saputra"))\nprint(name.count("a"))\nprint("Saputra" in name)'}
      output={'ANDI SAPUTRA\nandi saputra\nBudi Saputra\n5\n2\nTrue'}
      lines={["Menyimpan value ke dalam variabel 'name'", 'Method upper() mengubah value string menjadi kapital semua', 'Method lower() mengubah value string menjadi huruf kecil semua', 'Mengganti substring Andi dengan Budi.', 'Mencari awal kata Saputra; indeksnya 5.', 'Menghitung kemunculan huruf a dengan case sensitive.', 'Memeriksa apakah Saputra terdapat di dalam variabel nama.']}
      concept={'find() menghasilkan -1 jika tidak ditemukan dan pencarian case sensitive. Setiap print menghasilkan satu baris output. Coba: cari "saputra" dan jelaskan hasilnya.'} />
  )},
  {ref: 'S5', kind: 'Materi inti - bagian 3', title: 'Operator numerik', body: () => (
    <Example id="s5"
      code={'a = 7\nb = 2\nprint(a + b, a - b, a * b)\nprint(a / b, a // b, a % b, a ** b)'}
      output={'9 5 14\n3.5 3 1 49'}
      lines={['Menyimpan bilangan pertama.', 'Menyimpan bilangan kedua.', 'Mencetak penjumlahan, pengurangan, dan perkalian.', 'Mencetak pembagian, hasil bagi bulat, sisa bagi, dan pangkat.']}
      concept="/ membagi, // mengambil hasil bagi ke bawah, % memberi sisa, ** memangkatkan. Untuk bilangan bulat positif, contoh ini menggambarkan hasil bagi bulat dan sisa bagi. Perkalian/pembagian mengikat lebih kuat daripada penjumlahan; tanda kurung memperjelas maksud." />
  )},
  {ref: 'S6', kind: 'Materi inti - bagian 3', title: 'Ekspresi Logika', body: () => (
    <Example id="s6"
      code={'score = 75\nage = 17\nprint(score >= 75 and age >= 16)\nprint(score < 75 or age < 16)\nprint(not (score >= 75))'}
      output={'True\nFalse\nFalse'}
      lines={['Menyimpan skor.', 'Menyimpan umur.', 'True jika kedua kondisi benar.', 'True jika minimal satu kondisi benar.', 'Membalik hasil kondisi skor.']}
      concept="Perbandingan menghasilkan Boolean. and mensyaratkan kedua kondisi; or membutuhkan minimal satu; not membalik nilai kebenaran. Gunakan == untuk menguji kesamaan; = menetapkan nilai." />
  )},
  {ref: 'S7', kind: 'Materi inti - bagian 4', title: 'Konversi tipe', body: () => (
    <Example id="s7"
      code={'score_text = "85"\nscore = int(score_text)\nprint(score + 5)\nprint(float("75.5"))\nprint("Score: " + str(score))'}
      output={'90\n75.5\nScore: 85'}
      lines={['Menyimpan digit sebagai teks.', 'Mengubah teks angka menjadi integer.', 'Menjumlahkan skor dengan integer.', 'Mengubah teks desimal menjadi float.', 'Mengubah integer kembali menjadi string untuk digabungkan.']}
      concept="Teks yang berisi angka tidak otomatis menjadi angka. String nonkosong seperti 'False' tetap truthy saat diubah ke bool. int('hello') memunculkan ValueError." />
  )},
  {ref: 'S8', kind: 'Materi inti - bagian 5', title: 'List: indeks dan slice', anim: 'listIndex', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <p>Indeks dimulai dari 0; indeks -1 menunjuk item terakhir.</p>
        <Example id="s8"
          code={'scores = [85, 70, 75]\nprint(scores[0])\nprint(scores[-1])\nprint(scores[0:2])\nprint(len(scores))'}
          output={'85\n75\n[85, 70]\n3'}
          lines={['Membuat list tiga skor berurutan.', 'Mengambil item di indeks 0.', 'Mengambil item terakhir dengan indeks -1.', 'Mengambil item dari indeks 0 sampai sebelum indeks 2.', 'Menghitung jumlah item.']}
          concept="List berurutan dan mutable. Batas akhir slice tidak ikut disertakan." />
      </div>
      {ctx.stage('listIndex')}
    </div>
  )},
  {ref: 'S9', kind: 'Materi inti - bagian 5', title: 'List: ubah dan susun', anim: 'listEdit', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s9"
          code={'scores = [85, 70, 75]\nscores[1] = 72\nscores.append(90)\nremoved = scores.pop()\nscores.remove(72)\nscores.sort()\nprint(removed, scores)'}
          output={'90 [75, 85]'}
          lines={['Membuat list skor.', 'Mengubah item pada indeks 1.', 'Menambahkan skor ke ujung list.', 'Menghapus dan menyimpan item terakhir.', 'Menghapus nilai 72 yang cocok pertama.', 'Mengurutkan list langsung di tempat.', 'Menampilkan item yang di-pop dan list setelah sort.']}
          concept="remove(value) memunculkan ValueError bila nilai tidak ada. pop() mengembalikan item terhapus; sort() memutasi list." />
      </div>
      {ctx.stage('listEdit')}
    </div>
  )},
  {ref: 'S10', kind: 'Materi inti - bagian 5', title: 'Ringkas isi list', body: () => (
    <Example id="s10"
      code={'scores = [85, 70, 75]\nprint(sum(scores))\nprint(len(scores))\ntotal = sum(scores)\naverage = total / len(scores)\nprint("Total:", total)\nprint("Average:", average)\nprint("Average:", round(average, 2))'}
      output={'230\n3\nTotal: 230\nAverage: 76.66666666666667\nAverage: 76.67'}
      lines={['Menyimpan tiga skor.', 'Mencetak jumlah seluruh skor dengan sum().', 'Mencetak jumlah item dengan len().', 'Menyimpan hasil penjumlahan ke variabel total.', 'Membagi total dengan jumlah item.', 'Mencetak total skor.', 'Mencetak rata-rata apa adanya (desimalnya panjang).', 'Mencetak rata-rata dengan dua angka desimal.']}
      concept="sum(), len(), dan round() merangkum list. Contoh rata-rata ini mengasumsikan ada setidaknya satu skor." />
  )},
  {ref: 'S11', kind: 'Materi inti - bagian 6', title: 'Tuple: slot tetap', anim: 'tuple', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s11"
          code={'coordinates = (3, 4)\nprint(coordinates[0])\nprint(len(coordinates))\n# coordinates[0] = 10   # TypeError: tuple tidak bisa diubah'}
          output={'3\n2'}
          lines={['Membuat tuple berisi dua koordinat.', 'Mencetak item pertama.', 'Mencetak jumlah slot.', 'Mencoba mengganti slot 0 ditolak dengan TypeError; di sini hanya komentar, jadi kode tetap aman.']}
          concept="Slot pada tuple tidak dapat di-assign ulang, tetapi tuple tetap dapat berisi objek mutable. Pilih tuple untuk sekelompok nilai yang tetap. Tuple satu item ditulis dengan koma, misalnya (3,)." />
      </div>
      {ctx.stage('tuple')}
    </div>
  )},
  {ref: 'S12', kind: 'Materi inti - bagian 6', title: 'Set: item unik', anim: 'set', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s12"
          code={'clubs = {"music", "sports", "music"}\nprint(len(clubs))\nclubs.add("coding")\nclubs.discard("sports")\nprint("coding" in clubs)'}
          output={'2\nTrue'}
          lines={['Membuat set; duplikat music dilebur.', 'Menghitung anggota unik.', 'Menambahkan anggota coding.', 'Menghapus sports jika ada.', 'Memeriksa keberadaan coding.']}
          concept="Set berisi anggota unik, tanpa indeks posisi atau jaminan urutan tampilan. Set kosong ditulis set(), sedangkan {} adalah dict." />
      </div>
      {ctx.stage('set')}
    </div>
  )},
  {ref: 'S13', kind: 'Materi inti - bagian 7', title: 'Dictionary: key yang bermakna', anim: 'dict', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s13"
          code={'student = {"name": "Andi", "score": 85}\nprint(student["name"])\nstudent["score"] = 88\nstudent["city"] = "Malang"\nprint(student.get("age", "Unknown"))\nprint(student["score"])'}
          output={'Andi\nUnknown\n88'}
          lines={['Membuat dictionary dengan dua pasangan key-value.', 'Mengambil value untuk key name.', 'Memperbarui skor.', 'Menambahkan field city.', 'Mencari age secara aman dengan nilai default.', 'Mencetak skor terbaru.']}
          concept="Key mengidentifikasi value. Akses key wajib menggunakan kurung siku; gunakan get() untuk key opsional dengan nilai default yang sesuai. Jangan otomatis menganggap nilai yang hilang sebagai nol." />
      </div>
      {ctx.stage('dict')}
    </div>
  )},
  {ref: 'S14', kind: 'Materi inti - bagian 8', title: 'Mutable dan immutable', anim: 'mutable', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s14"
          code={'name = "andi"\nother_name = name\nname = name.upper()\nprint(other_name, name)\nscores = [85, 70]\nother_scores = scores\nscores.append(75)\nprint(other_scores)'}
          output={'andi ANDI\n[85, 70, 75]'}
          lines={['Mengikat name ke string.', 'Mengikat nama kedua ke string yang sama.', 'Reassignment mengikat name ke string baru.', 'Mencetak dua nama string.', 'Membuat list skor.', 'Membuat nama lain yang menunjuk list yang sama.', 'Mutasi list yang sama dengan menambah skor.', 'Mencetak list yang terlihat lewat nama kedua.']}
          concept="Reassignment mengubah rujukan sebuah nama. Mutasi in-place mengubah objek yang sama sehingga semua nama yang menunjuknya melihat perubahan. Dua nama dapat merujuk ke satu list. String, integer, float, dan tuple bersifat immutable; list, dictionary, dan set bersifat mutable." />
      </div>
      {ctx.stage('mutable')}
    </div>
  )},
  {ref: 'S15', kind: 'Materi inti - bagian 7', title: 'List of dict: record siswa', anim: 'records', body: (ctx) => (
    <div className="with-anim lesson">
      <div className="anim-note">
        <Example id="s15"
          code={'students = [\n    {"name": "Andi", "score": 85},\n    {"name": "Budi", "score": 70},\n    {"name": "Citra", "score": 75}\n]\nstudents[1]["score"] = 72\nstudents.append({"name": "Dina", "score": 90})\nprint(students[1]["name"])\nprint(students[1]["score"])'}
          output={'Budi\n72'}
          lines={['Membuat list untuk record siswa.', 'Record pertama berisi nama dan skor Andi.', 'Record kedua berisi nama dan skor Budi.', 'Record ketiga berisi nama dan skor Citra.', 'Menutup list.', 'Memilih record indeks 1 lalu memperbarui key score.', 'Menambahkan record keempat (Dina) di ujung list.', 'Mengambil nama dari record kedua.', 'Mengambil skor terbaru dari record kedua.']}
          concept="Pilih posisi dalam list terlebih dahulu, lalu key dictionary. Inilah model data inti Student Grade Tracker." />
      </div>
      {ctx.stage('records')}
    </div>
  )},
  {ref: 'S16', kind: 'Materi inti - bagian 9', title: 'Pilih struktur yang tepat', body: () => (
    <div>
      <p className="body-l">Cocokkan kebutuhan data dengan sifat struktur yang paling berguna.</p>
      <table className="tbl">
        <thead><tr><th>Kebutuhan</th><th>Pilihan</th></tr></thead>
        <tbody>
          <tr><td>Urutan nilai yang dapat diedit</td><td><code>list</code></td></tr>
          <tr><td>Pasangan koordinat tetap</td><td><code>tuple</code></td></tr>
          <tr><td>Nama klub yang unik</td><td><code>set</code></td></tr>
          <tr><td>Field bernama milik seorang siswa</td><td><code>dict</code></td></tr>
          <tr><td>Banyak record siswa</td><td><code>list of dicts</code></td></tr>
        </tbody>
      </table>
    </div>
  )},
  {ref: 'S17', kind: 'Lab terpandu', title: 'Notebook Colab: student_data.ipynb', body: () => (
    <Example id="s17"
      code={'students = [\n    {"name": "  ANDI  ", "score": 85},\n    {"name": "Budi", "score": 70},\n    {"name": "Citra", "score": 75}\n]\nstudents[0]["name"] = students[0]["name"].strip().title()\nstudents[1]["score"] = 72\nstudents.append({"name": "Dina", "score": 90})\nfirst_name = students[0]["name"]\nlast_name = students[-1]["name"]\nscores = [85, 72, 75, 90]\naverage = sum(scores) / len(scores)\nprint(first_name, last_name)\nprint(round(average, 2))'}
      output={'Andi Dina\n80.5'}
      lines={['Membuat list yang akan berisi record siswa.', 'Record siswa pertama memakai nama ber-spasi dan huruf kapital.', 'Menambahkan record Budi.', 'Menambahkan record Citra.', 'Menutup list berisi tiga siswa.', 'Membersihkan nama pertama dengan strip dan title.', 'Memperbarui skor Budi menjadi 72.', 'Menambahkan record Dina.', 'Mengambil nama pertama.', 'Mengambil nama terakhir dengan indeks -1.', 'Menyiapkan list skor terpisah.', 'Menghitung rata-rata skor.', 'Menampilkan nama pertama dan terakhir.', 'Menampilkan rata-rata dengan dua desimal.']}
      concept="Di Colab, letakkan kode dalam satu cell notebook lalu jalankan. Aktivitas memakai tiga record awal, satu nama dibersihkan, satu skor diperbarui, dan satu record ditambahkan. Prediksi setiap hasil sebelum kamu menjalankannya." />
  )},
  {ref: 'S18', kind: 'Penutup', title: 'Rangkuman Student Grade Tracker', body: () => (
    <div className="lead-wrap">
      <p className="lead">Data rapi membuat perubahan dan perhitungan lebih mudah dipahami.</p>
      <ul className="qs">
        <li>String menyediakan method untuk normalisasi dan pencarian.</li>
        <li>List menyimpan record berurutan; dictionary memberi nama pada field.</li>
        <li>Set menjaga keunikan, tuple mempertahankan slot.</li>
        <li>Exit check: struktur mana yang tepat untuk menyimpan nama klub unik, dan mengapa?</li>
      </ul>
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

  // Satu titik kontrol per slide: di slide beranimasi, `ctl` (AnimStage) menggerakkan baris kode DAN langkah animasi
  // sekaligus; di slide kode biasa, reader berjalan sendiri. Lalu poin teks; baru pindah slide. prev() membalik urutan.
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
                <p className="cover-meta">Data Types &amp; Data Manipulation</p>
                <p className="cover-hint">{'\u2192'} berikutnya - {'\u2190'} sebelumnya</p>
              </section>
            ) : (
              <>
                <header className="head">
                  <p className="kind">{p.kind}</p>
                  <h1>{p.title}</h1>
                </header>
                {/* key={page}: setiap slide mulai dengan state breakdown sendiri (tidak terbawa dari slide sebelumnya) */}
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
