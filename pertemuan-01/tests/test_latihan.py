import asyncio, json, os, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent  # root repo
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from _salinan import salinan
from playwright.async_api import async_playwright
URL = salinan("").as_uri()  # salinan mode lokal: uji tidak boleh menulis ke Google Sheets mentor
SHOTS = str(ROOT / "screenshots")
os.makedirs(SHOTS, exist_ok=True)
R = []
def check(name, cond, info=""):
    R.append((bool(cond), name, info))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))

LAB_OK = '''# Profil siswa
name = "Andi"
score = 85
age = 17
height = 158.5
is_active = True
# Tampilkan
print("Name:", name)
print("Score:", score)
print("Age:", age)
print("Height:", height)
print("Active:", is_active)
print("Type of score:", type(score))
print("Type of height:", type(height))
print("Type of name:", type(name))
print("Type of is_active:", type(is_active))'''

LAB_BAD = {
  "bool_as_string": (LAB_OK.replace("is_active = True", 'is_active = "True"'), "types", "is_active berisi teks"),
  "one_comment": (LAB_OK.replace("# Tampilkan\n", ""), "comments", "Baru 1 komentar"),
  "missing_height": ("\n".join(l for l in LAB_OK.split("\n") if "height" not in l), "vars", "Belum ada variabel: height"),
  "syntax_error": (LAB_OK.replace('print("Age:", age)', 'print("Age:, age)'), "run", "SyntaxError"),
  "no_labels": (LAB_OK.replace('print("Name:", name)', 'print(name)').replace('print("Age:", age)', 'print(age)'), "labels", "Belum dicetak dengan label: name, age"),
  "no_type_calls": ("\n".join(l for l in LAB_OK.split("\n") if "type(" not in l), "typecheck", "Periksa tipe dengan type()"),
  "height_int_and_Name": (LAB_OK.replace("height = 158.5", "height = 158").replace('name = "Andi"', 'Name = "Andi"'), "vars", "case-sensitive"),
  "runtime_nameerror": (LAB_OK.replace('print("Score:", score)', 'print("Score:", scor)'), "run", "NameError"),
}

async def crit(pg):
    return await pg.evaluate("""() => Object.fromEntries([...document.querySelectorAll('[data-w=lab] .crit li')].map((li,i)=>[['run','vars','types','typecheck','labels','comments'][i], {st: li.querySelector('.st').className.replace('st ',''), msg: (li.querySelector('.m')||{}).textContent||''}]))""")

async def mcq(pg, wid, i):
    await pg.locator(f'[data-w="{wid}"] .opt[data-i="{i}"]').click()

async def rows_set(pg, wid, vals):
    w = pg.locator(f'[data-w="{wid}"]')
    for i, v in enumerate(vals):
        sel = w.locator(f'select.sel[data-i="{i}"]')
        if await sel.count():
            await sel.select_option(label=v)
        else:
            await w.locator(f'.seg[data-i="{i}"][data-v="{v}"]').click()
    await w.locator(".chk").click()
    return await w.locator(".fb").inner_text(), await w.locator(".fb").get_attribute("class")

async def score(pg):
    return await pg.evaluate("window.__p01.totals().map(x=>[x.id,x.got,x.max])")

# Teks yang terlihat peserta tidak boleh memuat angka skor: "x/y", "poin", persentase.
SCORE_RE = re.compile(r"\b\d+\s*/\s*\d+\b|\bpoin\b|\d+\s*%|\bskor kamu\b|\bnilai kamu\b", re.I)
# Kata yang terasa seperti ujian. "nilai" sebagai istilah Python (value) boleh; yang dilarang "nilai" dalam arti skor.
WORD_RE = re.compile(r"ujian|gagal|\b(ke)?salah(an)?\b|nilai(mu| kamu| akhir| ujian)|\btimer\b|hitung mundur|waktu habis", re.I)
async def visible_score_text(pg):
    txt = await pg.evaluate("document.body.innerText")
    return SCORE_RE.findall(txt) + [m.group(0) for m in WORD_RE.finditer(txt)]

async def enter(pg, nama="Peserta Uji", kode="SPI-HNY-A", mode="daftar"):
    await pg.fill("#f-nama", nama); await pg.fill("#f-kode", kode)
    await pg.locator("#id-form button[type=submit]").click()
    await pg.wait_for_selector("#pick:not([hidden])")
    await pg.locator(f'#pick [data-mode="{mode}"]').click()
    await pg.wait_for_selector("#mode-sw:not([hidden])")

async def set_code(pg, wid, code):
    await pg.locator(f'[data-w="{wid}"] textarea').fill(code)

async def wait_out(pg, wid):
    await pg.wait_for_function(f"""() => {{ const b=document.querySelector('[data-w="{wid}"] .output'); return b && (b.querySelector('pre') || b.querySelector('.pymsg[role=alert]')); }}""", timeout=120000)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1280, "height": 800})
        pg = await ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
        pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto(URL); await pg.wait_for_timeout(400)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(300)
        check("tanpa toggle mode (file khusus latihan)", await pg.locator(".modes").count() == 0)
        # ---------- layar nama ----------
        check("layar nama tampil saat pertama dibuka", await pg.locator("#gate").is_visible() and not await pg.locator(".shell").is_visible())
        check("fokus awal di input nama", await pg.evaluate("document.activeElement.id") == "f-nama")
        await pg.screenshot(path=f"{SHOTS}/latihan-1280-nama.png")
        await pg.locator("#id-form button[type=submit]").click()
        check("nama kosong ditolak dengan pesan", await pg.get_attribute("#f-nama", "aria-invalid") == "true" and "minimal 3" in await pg.inner_text("#f-nama-msg"))
        await pg.fill("#f-nama", " ab "); await pg.locator("#id-form button[type=submit]").click()
        check("nama 2 huruf ditolak", await pg.locator("#gate").is_visible())
        await pg.fill("#f-nama", "Peserta Uji"); await pg.fill("#f-kode", "kode kelas!"); await pg.locator("#id-form button[type=submit]").click()
        check("kode kelas tidak valid ditolak", await pg.get_attribute("#f-kode", "aria-invalid") == "true")
        await pg.screenshot(path=f"{SHOTS}/latihan-1280-nama-galat.png")
        await enter(pg, "  Peserta   Uji ", "spi-hny-a")
        pz = await pg.evaluate("window.__p01.peserta()")
        check("nama dirapikan, kode kelas kapital", pz["nama"] == "Peserta Uji" and pz["kode_kelas"] == "SPI-HNY-A", str(pz))
        check("participant_id berbentuk UUID", re.fullmatch(r"[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}", pz["participant_id"]) is not None, pz["participant_id"])
        check("nama tampil di header", await pg.inner_text("#who-name") == "Peserta Uji")
        check("mode lokal: indikator 'Tersimpan di browser ini'", await pg.inner_text("#sync") == "Tersimpan di browser ini")
        await pg.screenshot(path=f"{SHOTS}/latihan-1280-awal.png")
        check("awal: tidak ada angka skor terlihat", not await visible_score_text(pg), str(await visible_score_text(pg)))

        # ---------- PASS 1: semua salah ----------
        wrong = {"p1-predict":1, "p1-info":1, "p1-goal":1, "p2-decomp":1, "s12-cmd":1, "s12-repl":2, "s14-names":1, "p2-pattern":2, "t1":0, "t2":1, "t3":1, "t4":1, "t5":1}
        for w, i in wrong.items():
            await mcq(pg, w, i)
            cls = await pg.locator(f'[data-w="{w}"] .fb').get_attribute("class")
            check(f"mcq {w} salah -> feedback bad", "bad" in cls)
            check(f"mcq {w} terkunci", await pg.locator(f'[data-w="{w}"] .opt[aria-disabled="true"]').count() > 0)
        t, c = await rows_set(pg, "p2-pillars", ["Algoritma", "Pengenalan pola", "Abstraksi", "Dekomposisi"])
        check("pillars salah sebagian -> Hampir (tanpa angka)", "Hampir!" in t and "bad" in c and not re.search(r"\d", t), t)
        t, c = await rows_set(pg, "p2-abstraksi", ["Simpan"] * 8)
        check("abstraksi salah -> bad, tanpa x/8", "bad" in c and "/8" not in t, t)
        await pg.locator('[data-w="p2-order"] .chk').click()
        t = await pg.locator('[data-w="p2-order"] .fb').inner_text()
        check("order awal belum pas -> Hampir", "Hampir" in t, t)
        t, c = await rows_set(pg, "p2-test", ["Retry", "Retry", "Pass"])
        check("uji 74/75/76 keliru di 75 -> Hampir", "Hampir" in t and "/3" not in t, t)
        check("baris yang salah ditandai per baris", await pg.locator('[data-w="p2-test"] .row.bad').count() == 1)
        t, c = await rows_set(pg, "p3-symbols", ["Proses (aksi)", "Input / Output", "Mulai / Selesai (terminator)", "Arah alur kontrol", "Keputusan (kondisi)"])
        check("simbol sebagian keliru -> Hampir", "Hampir" in t, t)
        t, c = await rows_set(pg, "p3-trace", ["Ya", "Ya"])
        check("trace sebagian keliru -> Hampir", "Hampir" in t, t)
        await pg.locator('[data-w="p2-pillars"]').scroll_into_view_if_needed()
        await pg.screenshot(path=f"{SHOTS}/latihan-1280-umpan-balik.png")
        sc = await score(pg)
        print("score after wrong pass:", sc)
        check("umpan balik keliru: tanpa angka skor / kata terlarang", not await visible_score_text(pg), str(await visible_score_text(pg)))

        # ---------- flowchart ----------
        for v, node in (("74", "n-retry"), ("75", "n-pass"), ("76", "n-pass")):
            await pg.locator(f'[data-fc="{v}"]').click(); await pg.wait_for_timeout(3000)
            lit = await pg.evaluate("[...document.querySelectorAll('#fc .lit')].map(n=>n.id)")
            other = "n-pass" if node == "n-retry" else "n-retry"
            check(f"flowchart {v} -> {node}", node in lit and other not in lit and "n-end" in lit, str(lit))
        await pg.fill("#fc-score", "120"); await pg.click("#fc-run")
        check("flowchart skor invalid -> pesan", "0–100" in await pg.inner_text("#fc-status"))

        # ---------- live code cells ----------
        cells = {
          "c-s13": (0, "Welcome to Python Bootcamp\nHello, SPI!"),
          "c-s14": (1, "Student: Andi\nScore: 85"),
          "c-s15": (0, "<class 'int'>\n<class 'float'>\n<class 'str'>\n<class 'bool'>"),
          "c-s16": (2, "[85, 70, 75]\n{'name': 'Andi', 'score': 85}"),
          "c-s17": (0, "85\nWelcome to Python.\nLet us learn together."),
          "c-exit": (0, "85\n85\n<class 'str'>\n<class 'int'>"),
        }
        for wid, (g, exp) in cells.items():
            w = pg.locator(f'[data-w="{wid}"]')
            check(f"{wid} Run terkunci sebelum tebak", await w.locator(".run").is_disabled())
            await w.locator(f'.opt[data-i="{g}"]').click()
            check(f"{wid} Run terbuka setelah tebak", not await w.locator(".run").is_disabled())
            await w.locator(".run").click(); await wait_out(pg, wid)
            out = await w.locator(".output pre").inner_text()
            check(f"{wid} output benar", out == exp, repr(out))
            fbcls = await w.locator(".fb").first.get_attribute("class")
            check(f"{wid} tebakan dinilai setelah Run", ("ok" in fbcls) == (g == 0 and wid != "c-s14") or (wid == "c-s14" and "bad" in fbcls), fbcls)
        # S17 output tanpa kutip tiga, S15 kutip lurus
        check("S17 tanpa tanda kutip di output", '"""' not in await pg.locator('[data-w="c-s17"] .output pre').inner_text())
        # tasks
        await set_code(pg, "c-s13", 'print("Welcome to Python Bootcamp")\nprint("Hello, Bagar!")')
        await pg.locator('[data-w="c-s13"] .run').click(); await pg.wait_for_timeout(600)
        check("S13 tugas ganti nama selesai", "Selesai" in await pg.locator('[data-w="c-s13"] .task-fb').inner_text())
        check("S14 tugas belum selesai (masih 85)", "Selesai" not in await pg.locator('[data-w="c-s14"] .task-fb').inner_text())
        await set_code(pg, "c-s14", 'name = "Andi"\nscore = 75\nprint("Student:", name)\nprint("Score:", score)')
        await pg.locator('[data-w="c-s14"] .run').click(); await pg.wait_for_timeout(600)
        check("S14 tugas score 75 selesai", "Selesai" in await pg.locator('[data-w="c-s14"] .task-fb').inner_text())
        # error ramah
        await set_code(pg, "c-s15", "age = 17\nis_active = true\nprint(type(age))")
        await pg.locator('[data-w="c-s15"] .run').click(); await pg.wait_for_timeout(600)
        et = await pg.locator('[data-w="c-s15"] .pyerr').inner_text()
        check("error ramah: baris + NameError + petunjuk True", "Baris 2" in et and "NameError" in et and "True" in et, et)
        check("gutter tandai baris error", await pg.locator('[data-w="c-s15"] .gutter .err').inner_text() == "2")
        await set_code(pg, "c-s16", 'print("halo)')
        await pg.locator('[data-w="c-s16"] .run').click(); await pg.wait_for_timeout(600)
        et = await pg.locator('[data-w="c-s16"] .pyerr').inner_text()
        check("error ramah: SyntaxError kutip", "SyntaxError" in et and "kutip" in et, et)
        check("halaman masih hidup setelah error", await pg.evaluate("window.__p01.W.length") == 29)
        await pg.locator('[data-w="c-s16"] .reset-code').click()
        # expected output toggle
        await pg.locator('[data-w="c-s15"] .show-exp').click()
        exp15 = await pg.locator('[data-w="c-s15"] .expected pre').inner_text()
        check("S15 output diharapkan pakai kutip lurus <class 'bool'>", "<class 'bool'>" in exp15 and "’" not in exp15)

        # ---------- lab ----------
        lab = pg.locator('[data-w="lab"]')
        for name, (code, key, needle) in LAB_BAD.items():
            await set_code(pg, "lab", code)
            await lab.locator(".grade").click()
            await pg.wait_for_timeout(700)
            cr = await crit(pg)
            st = cr[key]
            check(f"lab salah [{name}] -> {key} gagal dengan pesan spesifik", st["st"] in ("bad",) and needle in st["msg"], json.dumps(st, ensure_ascii=False))
            allok = all(v["st"] == "ok" for v in cr.values())
            check(f"lab salah [{name}] -> tidak lulus semua", not allok)
        # hints
        for i in range(4):
            await lab.locator(".hint").click()
        check("4 petunjuk bertahap terbuka", await lab.locator(".hints li").count() == 4)
        check("tombol petunjuk habis", await lab.locator(".hint").is_disabled())
        await lab.locator(".ans").click()  # confirm accepted
        check("contoh jawaban tampil", "is_active = True" in await lab.locator(".answer pre").inner_text())
        await set_code(pg, "lab", LAB_OK)
        await lab.locator(".grade").click(); await pg.wait_for_timeout(700)
        cr = await crit(pg)
        check("lab benar -> 6/6 lulus", all(v["st"] == "ok" for v in cr.values()), json.dumps(cr, ensure_ascii=False))
        # contoh jawaban sendiri juga lulus
        ans = await lab.locator(".answer pre").inner_text()
        await set_code(pg, "lab", ans); await lab.locator(".grade").click(); await pg.wait_for_timeout(700)
        cr = await crit(pg)
        check("contoh jawaban lulus autograder", all(v["st"] == "ok" for v in cr.values()))

        # ---------- ekstra ----------
        X = {
          "x1": ('# x\nprint("Welcome to Python Bootcamp")\nprint(Hello, SPI!)', '# Perbaiki\nprint("Welcome to Python Bootcamp")\nprint("Hello, SPI!")'),
          "x2": ('print("Student: Citra")\nprint("Score: 75")\nprint("Active: True")', 'name = "Citra"\nscore = 75\nis_active = True\nprint("Student:", name)\nprint("Score:", score)\nprint("Active:", is_active)'),
          "x3": ('a = 85\nb = 85\nc = 85.0\nprint(a, b, c)\nprint(type(a), type(b), type(c))', 'a = "85"\nb = 85\nc = 85.0\nprint(a, b, c)\nprint(type(a), type(b), type(c))'),
        }
        for wid, (bad, good) in X.items():
            w = pg.locator(f'[data-w="{wid}"]')
            await set_code(pg, wid, bad); await w.locator(".grade").click(); await pg.wait_for_timeout(700)
            t = await w.locator(".fb").inner_text()
            check(f"{wid} keliru -> Hampir", t.startswith("Hampir"), t)
            print("   feedback:", t[:160])
            await set_code(pg, wid, good); await w.locator(".grade").click(); await pg.wait_for_timeout(700)
            t = await w.locator(".fb").inner_text()
            check(f"{wid} benar -> Pas", t.startswith("Pas"), t)

        sc1 = await score(pg)
        print("score sebelum reload:", sc1)
        await pg.reload(); await pg.wait_for_timeout(500)
        check("progres tersimpan setelah reload", await score(pg) == sc1)
        check("kode lab tersimpan", "is_active = True" in await pg.locator('[data-w="lab"] textarea').input_value())
        check("nama tetap setelah reload", await pg.inner_text("#who-name") == "Peserta Uji" and not await pg.locator("#gate").is_visible())
        check("lab: tanpa 'x/6 kriteria'", not re.search(r"\d+/6", await pg.inner_text('[data-w="lab"]')))
        check("setelah banyak soal: tidak ada angka skor terlihat", not await visible_score_text(pg), str(await visible_score_text(pg)))
        await pg.locator('#penutup').scroll_into_view_if_needed()
        await pg.screenshot(path=f"{SHOTS}/latihan-1280-penutup-belum.png")

        # ---------- reset ----------
        await pg.locator('#penutup [data-action=reset]').click(); await pg.wait_for_timeout(400)
        sc = await score(pg)
        check("reset -> semua 0", all(g == 0 for _, g, _ in sc), str(sc))
        check("reset -> localStorage kosong", await pg.evaluate("localStorage.getItem('spi-p01-progress-v1')") is None)
        check("reset -> kode lab kembali awal", "Langkah 1" in await pg.locator('[data-w="lab"] textarea').input_value())

        # ---------- PASS 2: semua benar ----------
        for w in ["p1-predict", "p1-info", "p1-goal", "p2-decomp", "s12-cmd", "s12-repl", "s14-names", "p2-pattern", "t2", "t3", "t4", "t5"]:
            await mcq(pg, w, 0)
            check(f"mcq {w} benar -> ok", "ok" in await pg.locator(f'[data-w="{w}"] .fb').get_attribute("class"))
        await mcq(pg, "t1", 2); check("mcq t1 benar -> ok", "ok" in await pg.locator('[data-w="t1"] .fb').get_attribute("class"))
        check("tabel pola terisi setelah jawab", await pg.locator("td.rep").first.inner_text() == "Bandingkan skor dengan 75")
        t, c = await rows_set(pg, "p2-pillars", ["Dekomposisi", "Pengenalan pola", "Abstraksi", "Algoritma"]); check("pillars semua benar -> Tepat", t.startswith("Tepat") and "ok" in c, t)
        t, c = await rows_set(pg, "p2-abstraksi", ["Simpan", "Abaikan", "Simpan", "Abaikan", "Simpan", "Abaikan", "Abaikan", "Abaikan"]); check("abstraksi semua benar", t.startswith("Tepat"), t)
        # order via buttons: start [2,4,0,3,1] -> target 0..4 ; use keyboard-focused buttons
        for _ in range(12):
            cur = await pg.evaluate("window.__p01.state().items['p2-order'].order")
            if cur == [0, 1, 2, 3, 4]: break
            pos = next(i for i, k in enumerate(cur) if k != i)
            src = cur.index(pos)
            await pg.locator(f'[data-w="p2-order"] .mv.up[data-pos="{src}"]').click()
        await pg.locator('[data-w="p2-order"] .chk').click()
        check("order disusun dengan tombol -> tepat", "Urutan tepat" in await pg.locator('[data-w="p2-order"] .fb').inner_text())
        t, c = await rows_set(pg, "p2-test", ["Retry", "Pass", "Pass"]); check("uji 74/75/76 semua benar", t.startswith("Tepat"), t)
        t, c = await rows_set(pg, "p3-symbols", ["Keputusan (kondisi)", "Input / Output", "Mulai / Selesai (terminator)", "Arah alur kontrol", "Proses (aksi)"]); check("simbol semua benar", t.startswith("Tepat"), t)
        t, c = await rows_set(pg, "p3-trace", ["Tidak", "Ya"]); check("trace semua benar", t.startswith("Tepat"), t)
        for wid, (g, exp) in cells.items():
            w = pg.locator(f'[data-w="{wid}"]')
            await w.locator('.opt[data-i="0"]').click()
        await set_code(pg, "c-s13", 'print("Welcome to Python Bootcamp")\nprint("Hello, Bagar!")')
        await set_code(pg, "c-s14", 'name = "Andi"\nscore = 75\nprint("Student:", name)\nprint("Score:", score)')
        for wid in cells:
            await pg.locator(f'[data-w="{wid}"] .run').click(); await pg.wait_for_timeout(500)
        await set_code(pg, "lab", LAB_OK); await pg.locator('[data-w="lab"] .grade').click(); await pg.wait_for_timeout(700)
        for wid, (bad, good) in X.items():
            await set_code(pg, wid, good); await pg.locator(f'[data-w="{wid}"] .grade').click(); await pg.wait_for_timeout(600)
        sc = await score(pg)
        check("semua benar -> skor penuh", all(g == m for _, g, m in sc), str(sc))
        closing = await pg.inner_text("#closing")
        check("penutup: pesan apresiasi tanpa angka", "Semua bagian sudah kamu kerjakan, Peserta" in closing and not re.search(r"\d", closing), closing)
        check("TOC: 8 bagian tercentang", await pg.locator(".toc .ck.on").count() == 8)
        check("TOC: tanpa angka", not re.search(r"\d", await pg.inner_text(".toc")))
        found = await visible_score_text(pg)
        check("skor penuh: tidak ada angka skor terlihat", not found, str(found))
        tot = sum(g for _, g, _ in sc); mx = sum(m for _, _, m in sc)
        body = await pg.evaluate("document.body.innerText")
        check(f"total skor ({tot}/{mx}) tidak muncul di halaman", f"{tot}/{mx}" not in body.replace(" ", "") and f"{mx} poin" not in body, f"{tot}/{mx}")
        await pg.locator('#penutup').scroll_into_view_if_needed()
        await pg.screenshot(path=f"{SHOTS}/latihan-1280-penutup.png")
        await pg.locator('#part-5').scroll_into_view_if_needed()
        await pg.screenshot(path=f"{SHOTS}/latihan-1280-livecode.png")
        await pg.locator('#part-6').scroll_into_view_if_needed(); await pg.evaluate("window.scrollBy(0, 380)")
        await pg.screenshot(path=f"{SHOTS}/latihan-1280-lab.png")

        await pg.set_viewport_size({"width": 1920, "height": 1080})
        ov = await pg.evaluate("document.documentElement.scrollWidth > window.innerWidth")
        check("1920 latihan: tidak ada overflow horizontal", not ov)
        await pg.set_viewport_size({"width": 1280, "height": 800})
        ov = await pg.evaluate("document.documentElement.scrollWidth > window.innerWidth")
        check("1280 latihan: tidak ada overflow horizontal", not ov)
        # anchor TOC tidak tertutup header
        await pg.locator('.toc a[href="#part-6"]').click(); await pg.wait_for_timeout(400)
        top = await pg.evaluate("document.querySelector('#part-6 .ref').getBoundingClientRect().top")
        check("anchor TOC: label bagian tidak tertutup header", top >= 64, str(top))
        # target size check (visible buttons/inputs >= 44px tall)
        small = await pg.evaluate("""() => [...document.querySelectorAll('button, select, .toc a, input[type=number]')].filter(e=>e.offsetParent && e.getBoundingClientRect().height>0 && e.getBoundingClientRect().height<44).map(e=>(e.className||e.tagName)+':'+Math.round(e.getBoundingClientRect().height)).slice(0,10)""")
        check("target klik >= 44px", not small, str(small))

        check("tidak ada error/warning console", not errs, str(errs))
        await b.close()

        # ---------- offline ----------
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1280, "height": 800})
        pg = await ctx.new_page()
        perrs = []
        pg.on("pageerror", lambda e: perrs.append(str(e)))
        await ctx.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        await pg.goto(URL); await pg.wait_for_timeout(300)
        await enter(pg)
        w = pg.locator('[data-w="c-s13"]')
        await w.locator('.opt[data-i="0"]').click()
        s5 = [g for i, g, m in await score(pg) if i == "5"][0]
        check("tebakan benar belum dihitung sebelum Run (tidak bocor di sidebar)", s5 == 0, str(s5))
        await w.locator(".run").click()
        await pg.wait_for_selector('[data-w="c-s13"] .pymsg[role=alert]', timeout=30000)
        t = await w.locator(".pymsg").inner_text()
        check("offline: pesan jelas", "internet" in t, t)
        check("offline: status header 'belum termuat'", "belum termuat" in await pg.inner_text("#pystatus"))
        await pg.locator('[data-w="p1-predict"] .opt[data-i="0"]').click()
        check("offline: kuis non-kode tetap jalan", "ok" in await pg.locator('[data-w="p1-predict"] .fb').get_attribute("class"))
        await pg.locator('[data-w="p1-predict"]').scroll_into_view_if_needed()
        check("offline: tidak ada pageerror", not perrs, str(perrs))
        await w.scroll_into_view_if_needed()
        await pg.screenshot(path=f"{SHOTS}/latihan-1280-offline.png")
        await b.close()

    bad = [r for r in R if not r[0]]
    print(f"\n== {len(R) - len(bad)}/{len(R)} PASS ==")
    for r in bad: print("FAIL:", r[1], r[2])
asyncio.run(main())
