"""Uji Mode Kuis (satu soal per kartu), pergantian tampilan, suasana tanpa tekanan, dan animasi.

Memakai salinan latihan.html dengan SHEETS_URL diarahkan ke server tiruan lokal (tidak pernah ke Sheet mentor).
Diperiksa: layar pilih tampilan, navigasi kuis (tombol, panah, peta bagian, geser), lewati soal lalu kembali
dari penutup, ganti tampilan di tengah tanpa kehilangan jawaban, payload event identik di kedua tampilan,
tidak ada angka skor / kata terlarang di teks yang terlihat, reduced-motion, overflow di 1280 / 1366x768 / 1920,
console bersih. Menulis screenshot ke screenshots/ dan rekaman ke screenshots/kuis-rekaman.gif.
Jalankan: python3 tests/test_kuis.py
"""
import asyncio, json, re, shutil, subprocess, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.async_api import async_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _salinan import salinan

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "screenshots"
R = []
def check(name, cond, info=""):
    R.append((bool(cond), name, info))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))

POSTS = []
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self): self._ok()
    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        POSTS.append(json.loads(self.rfile.read(n).decode("utf-8")))
        self._ok()
    def _ok(self):
        b = b'{"ok":true}'
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)

def events(pid=None):
    return [e for p in POSTS for e in p["events"] if pid is None or e["participant_id"] == pid]

# angka skor dan kata yang terasa seperti ujian. "nilai" sebagai istilah Python (value) boleh; yang dilarang
# adalah "nilai" dalam arti skor.
SCORE_RE = re.compile(r"\b\d+\s*/\s*\d+\b|\bpoin\b|\d+\s*%|\bskor (kamu|mu|akhir)\b|\bskormu\b", re.I)
WORD_RE = re.compile(r"ujian|gagal|\b(ke)?salah(an)?\b|nilai(mu| kamu| akhir| ujian)|\btimer\b|hitung mundur|waktu habis|sisa waktu", re.I)

async def visible_text(pg):
    return await pg.evaluate("document.body.innerText")

async def bad_words(pg):
    t = await visible_text(pg)
    return SCORE_RE.findall(t) + [m.group(0) for m in WORD_RE.finditer(t)]

async def enter(pg, nama, mode):
    await pg.fill("#f-nama", nama)
    await pg.locator("#id-form button[type=submit]").click()
    await pg.wait_for_selector("#pick:not([hidden])")
    await pg.locator(f'#pick [data-mode="{mode}"]').click()
    await pg.wait_for_selector("#mode-sw:not([hidden])")

async def card(pg): return await pg.evaluate("window.__p01.card()")
async def go(pg, key): await pg.evaluate(f"window.__p01.go('{key}')"); await pg.wait_for_timeout(320)
async def overflow(pg): return await pg.evaluate("document.documentElement.scrollWidth > window.innerWidth")
async def visible_cards(pg):
    return await pg.evaluate("""() => [...document.querySelectorAll('main > .step')].filter(s => s.offsetParent).length""")

async def wait_out(pg, wid):
    await pg.wait_for_function(f"""() => {{ const b=document.querySelector('[data-w="{wid}"] .output'); return b && (b.querySelector('pre') || b.querySelector('.pymsg[role=alert]')); }}""", timeout=120000)

LAB_OK = 'name = "Andi"\nscore = 85\nage = 17\nheight = 158.5\nis_active = True\n# Profil\n# Tampilkan\nprint("Name:", name)\nprint("Score:", score)\nprint("Age:", age)\nprint("Height:", height)\nprint("Active:", is_active)\nprint("Type of score:", type(score))\nprint("Type of height:", type(height))\nprint("Type of name:", type(name))\nprint("Type of is_active:", type(is_active))'

# urutan aksi yang sama dikerjakan di kedua tampilan untuk membandingkan payload
async def scenario(pg, kuis):
    async def show(key):
        if kuis: await go(pg, key)
    await show("p1-info"); await pg.locator('[data-w="p1-info"] .opt[data-i="1"]').click()
    await show("p1-goal"); await pg.locator('[data-w="p1-goal"] .opt[data-i="0"]').click()
    await show("p2-test")
    w = pg.locator('[data-w="p2-test"]')
    for i, v in enumerate(["Retry", "Retry", "Pass"]): await w.locator(f'.seg[data-i="{i}"][data-v="{v}"]').click()
    await w.locator(".chk").click()
    await w.locator('.seg[data-i="1"][data-v="Pass"]').click(); await w.locator(".chk").click()
    await show("p2-order"); await pg.locator('[data-w="p2-order"] .chk').click()
    await show("c-s13")
    c = pg.locator('[data-w="c-s13"]')
    await c.locator('.opt[data-i="0"]').click(); await c.locator(".run").click(); await wait_out(pg, "c-s13")
    await c.locator(".show-exp").click()
    await show("lab")
    lab = pg.locator('[data-w="lab"]')
    await lab.locator(".grade").click()
    await pg.wait_for_function("document.querySelector('[data-w=lab] .crit .st.bad, [data-w=lab] .crit .st.ok')", timeout=120000)
    await lab.locator(".hint").click(); await lab.locator(".ans").click()
    await show("x1")
    x = pg.locator('[data-w="x1"]')
    await x.locator("textarea").fill('print("Welcome to Python Bootcamp")\nprint("Hello, SPI!")'); await x.locator(".grade").click()
    await pg.wait_for_function("document.querySelector('[data-w=x1] > .fb.ok')", timeout=60000)
    await pg.wait_for_timeout(1500)

NORM_DROP = {"eid", "seq", "waktu_klien", "participant_id", "nama"}
def norm(evs): return [{k: v for k, v in e.items() if k not in NORM_DROP} for e in evs]

async def main():
    srv = ThreadingHTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    page = salinan(f"http://127.0.0.1:{srv.server_address[1]}/exec")
    URL = page.as_uri()
    errs = []
    def watch(pg):
        pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
        pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))

    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1280, "height": 800}, has_touch=True)
        pg = await ctx.new_page(); watch(pg)
        await pg.goto(URL); await pg.wait_for_timeout(300)

        # ---------- pilih tampilan ----------
        await pg.fill("#f-nama", "Rina Uji"); await pg.locator("#id-form button[type=submit]").click()
        await pg.wait_for_selector("#pick:not([hidden])")
        check("setelah nama: layar pilih tampilan, kuis disarankan", await pg.locator('#pick .pick-o.rec[data-mode="kuis"]').count() == 1)
        check("sapaan memakai nama", "Halo, Rina." in await pg.inner_text("#pick-h"))
        check("fokus di judul pilihan", await pg.evaluate("document.activeElement.id") == "pick-h")
        await pg.wait_for_timeout(200)
        await pg.screenshot(path=str(SHOTS / "kuis-1280-pilih-tampilan.png"))
        await pg.locator('#pick [data-mode="kuis"]').click(); await pg.wait_for_timeout(300)
        check("mode kuis aktif, kartu sapaan", await pg.evaluate("window.__p01.mode()") == "kuis" and await card(pg) == "mulai")
        check("tombol Kuis di header ditekan", await pg.get_attribute('#mode-sw [data-mode="kuis"]', "aria-pressed") == "true")
        check("sampul menyapa nama", "Halo, Rina!" in await pg.inner_text("#cover-hi"))
        check("hanya satu kartu terlihat", await visible_cards(pg) == 1)
        await pg.screenshot(path=str(SHOTS / "kuis-1280-sapaan.png"))

        # ---------- navigasi ----------
        check("Kembali nonaktif di kartu pertama", await pg.locator("#q-prev").is_disabled())
        await pg.locator("#q-next").click(); await pg.wait_for_timeout(300)
        check("Lanjut -> soal pertama p1-info", await card(pg) == "p1-info")
        check("satu soal per layar", await pg.evaluate("[...document.querySelectorAll('.task')].filter(t => t.offsetParent).length") == 1)
        check("posisi: soal 1 dari 3 di bagian ini", "Soal 1 dari 3 di bagian ini" in await pg.inner_text("#qpos"))
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(300)
        check("panah kanan -> p1-goal", await card(pg) == "p1-goal")
        await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(300)
        check("panah kiri -> p1-info", await card(pg) == "p1-info")
        await pg.locator('.qm[data-sec="5"]').click(); await pg.wait_for_timeout(300)
        check("peta bagian: lompat ke Live code (c-s13)", await card(pg) == "c-s13")
        check("peta bagian menandai bagian sekarang", await pg.get_attribute('.qm[data-sec="5"]', "aria-current") == "step")
        await pg.locator('[data-w="c-s13"] textarea').focus(); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(200)
        check("panah di dalam editor tidak memindah kartu", await card(pg) == "c-s13")
        # geser (layar sentuh) lewat CDP
        cdp = await ctx.new_cdp_session(pg)
        async def swipe(x0, x1, y=420):
            await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y}]})
            for k in range(1, 6):
                await cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x0 + (x1 - x0) * k / 5, "y": y}]})
            await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            await pg.wait_for_timeout(350)
        await go(pg, "p2-pillars")
        await swipe(900, 500, 200)
        check("geser kiri -> soal berikutnya (p2-decomp)", await card(pg) == "p2-decomp", await card(pg))
        await swipe(400, 800, 200)
        check("geser kanan -> soal sebelumnya (p2-pillars)", await card(pg) == "p2-pillars", await card(pg))

        # ---------- umpan balik ----------
        await go(pg, "p1-info")
        await pg.locator('[data-w="p1-info"] .opt[data-i="0"]').click(); await pg.wait_for_timeout(260)
        check("efek kilau muncul saat jawaban pas", await pg.locator(".fx i").count() > 0)
        await pg.screenshot(path=str(SHOTS / "kuis-1280-tepat.png"))
        fb = await pg.inner_text('[data-w="p1-info"] .fb')
        check("jawaban pas: 'Tepat!'", fb.startswith("Tepat!"), fb)
        await pg.wait_for_timeout(900)
        check("efek kilau hilang < 1 detik", await pg.locator(".fx").count() == 0)
        check("titik soal terisi di peta", await pg.locator('.qm[data-sec="1"] .qm-dots i.did').count() == 1)
        await pg.locator("#q-next").click(); await pg.wait_for_timeout(300)
        await pg.locator('[data-w="p1-goal"] .opt[data-i="1"]').click(); await pg.wait_for_timeout(420)
        await pg.screenshot(path=str(SHOTS / "kuis-1280-hampir.png"))
        fb = await pg.inner_text('[data-w="p1-goal"] .fb')
        check("belum pas: 'Hampir!' + arah", fb.startswith("Hampir!") and "Yang pas adalah pilihan A" in fb, fb)
        col = await pg.evaluate("getComputedStyle(document.querySelector('[data-w=\"p1-goal\"] .fb strong')).color")
        check("belum pas tanpa merah keras", col == "rgb(126, 74, 0)", col)
        fbb = await pg.evaluate("(() => { const r = document.querySelector('[data-w=\"p1-goal\"] .fb').getBoundingClientRect(); const n = document.querySelector('.qnav').getBoundingClientRect(); return r.bottom <= n.top + 1; })()")
        check("umpan balik tidak tertutup bar navigasi", fbb)

        # ---------- lewati lalu kembali dari penutup ----------
        await pg.locator("#q-next").click(); await pg.wait_for_timeout(250)   # p1-predict, dilewati
        for _ in range(40):
            if await card(pg) == "penutup": break
            await pg.locator("#q-next").click(); await pg.wait_for_timeout(60)
        check("Lanjut sampai penutup tanpa hukuman", await card(pg) == "penutup")
        check("Lanjut nonaktif di penutup", await pg.locator("#q-next").is_disabled())
        cl = await pg.inner_text("#closing")
        check("penutup menawarkan soal yang dilewati dengan ramah", "Mau coba lagi soal yang dilewati, Rina?" in cl and "Prediksi sebelum dijelaskan" in cl, cl[:200])
        await pg.wait_for_timeout(400)
        await pg.screenshot(path=str(SHOTS / "kuis-1280-penutup-dilewati.png"))
        await pg.locator("#closing [data-go-skip]").click(); await pg.wait_for_timeout(300)
        check("'Coba soal yang dilewati' membuka soal pertama yang dilewati", await card(pg) == "p1-predict")
        await go(pg, "penutup")
        await pg.locator('#closing a[href="#soal-p2-order"]').click(); await pg.wait_for_timeout(300)
        check("tautan di daftar lewati membuka kartunya", await card(pg) == "p2-order")

        # ---------- ganti tampilan di tengah ----------
        await go(pg, "p1-predict")
        await pg.locator('[data-w="p1-predict"] .opt[data-i="0"]').click(); await pg.wait_for_timeout(300)
        before = json.dumps(await pg.evaluate("window.__p01.state()"), sort_keys=True)
        await pg.locator('#mode-sw [data-mode="daftar"]').click(); await pg.wait_for_timeout(400)
        check("ganti ke Daftar: semua bagian terlihat", await pg.evaluate("window.__p01.mode()") == "daftar" and await visible_cards(pg) > 10)
        top = await pg.evaluate("document.querySelector('#soal-p1-predict').getBoundingClientRect().top")
        check("Daftar dibuka di soal yang sedang dikerjakan", 0 <= top < 300, str(top))
        check("jawaban tetap (state identik)", json.dumps(await pg.evaluate("window.__p01.state()"), sort_keys=True) == before)
        check("umpan balik p1-predict tetap tampil", (await pg.inner_text('[data-w="p1-predict"] .fb')).startswith("Tepat!"))
        await pg.locator("#soal-c-s14").scroll_into_view_if_needed(); await pg.evaluate("document.querySelector('#soal-c-s14').scrollIntoView({block:'start'})"); await pg.wait_for_timeout(200)
        await pg.locator('#mode-sw [data-mode="kuis"]').click(); await pg.wait_for_timeout(400)
        check("ganti ke Kuis: mulai dari soal yang terlihat (c-s14)", await card(pg) == "c-s14", await card(pg))
        await pg.reload(); await pg.wait_for_timeout(500)
        check("tampilan dan kartu diingat setelah reload", await pg.evaluate("window.__p01.mode()") == "kuis" and await card(pg) == "c-s14")

        # ---------- live code + lab di kartu ----------
        await go(pg, "c-s13")
        c = pg.locator('[data-w="c-s13"]')
        await c.locator('.opt[data-i="0"]').click()
        await c.locator(".run").click()
        check("Run: indikator berjalan hidup", await c.locator(".run .busy-dots").count() == 1)
        await wait_out(pg, "c-s13"); await pg.wait_for_timeout(120)
        await pg.screenshot(path=str(SHOTS / "kuis-1280-livecode-ketik.png"))
        await pg.wait_for_timeout(900)
        out = await c.locator(".output pre").inner_text()
        check("output lengkap setelah efek ketik", out == "Welcome to Python Bootcamp\nHello, SPI!", repr(out))
        await pg.screenshot(path=str(SHOTS / "kuis-1280-livecode.png"))
        await pg.set_viewport_size({"width": 1366, "height": 768}); await pg.wait_for_timeout(200)
        await pg.screenshot(path=str(SHOTS / "kuis-1366x768-livecode.png"))
        nav_ok = await pg.evaluate("document.querySelector('.qnav').getBoundingClientRect().bottom <= innerHeight + 1")
        check("1366x768: bar Lanjut/Kembali selalu terlihat", nav_ok)
        await go(pg, "lab")
        lab = pg.locator('[data-w="lab"]')
        await lab.locator("textarea").fill(LAB_OK); await lab.locator(".grade").click()
        await pg.wait_for_function("document.querySelectorAll('[data-w=lab] .crit .st.ok').length === 6", timeout=120000)
        await pg.wait_for_timeout(1300)
        await lab.locator(".crit").scroll_into_view_if_needed()
        await pg.screenshot(path=str(SHOTS / "kuis-1366x768-lab.png"))
        await pg.set_viewport_size({"width": 1280, "height": 800})

        # ---------- overflow ----------
        for vw, vh in ((1280, 800), (1366, 768), (1920, 1080)):
            await pg.set_viewport_size({"width": vw, "height": vh})
            bad = []
            for key in ("mulai", "p2-pillars", "p3-trace", "c-s13", "lab", "x1", "penutup"):
                await go(pg, key)
                if await overflow(pg): bad.append(key)
            check(f"kuis {vw}x{vh}: tanpa overflow horizontal", not bad, str(bad))
        await pg.set_viewport_size({"width": 390, "height": 844})
        bad = []
        for key in ("mulai", "p2-pillars", "c-s13", "lab", "penutup"):
            await go(pg, key)
            if await overflow(pg): bad.append(key)
        check("kuis 390 (ponsel): tanpa overflow horizontal", not bad, str(bad))
        await go(pg, "p2-test"); await pg.screenshot(path=str(SHOTS / "kuis-390-soal.png"))
        await pg.set_viewport_size({"width": 1280, "height": 800})
        small = await pg.evaluate("""() => [...document.querySelectorAll('button, select, a.skip-list, .qm')].filter(e=>e.offsetParent && e.getBoundingClientRect().height>0 && e.getBoundingClientRect().height<44).map(e=>(e.className||e.tagName)+':'+Math.round(e.getBoundingClientRect().height)).slice(0,10)""")
        check("kuis: target klik >= 44px", not small, str(small))

        # ---------- semua selesai: perayaan penutup ----------
        await pg.evaluate("""() => { const st = window.__p01.state(); for (const w of window.__p01.W) { if (w.id === 't5') continue; const s = st.items[w.id] || (st.items[w.id] = {}); s.attempts = s.attempts || 1; }
            localStorage.setItem('spi-p01-progress-v1', JSON.stringify(st)); }""")
        await pg.reload(); await pg.wait_for_timeout(500)
        await go(pg, "t5")
        await pg.locator('[data-w="t5"] .opt[data-i="0"]').click(); await pg.wait_for_timeout(200)
        check("bagian terakhir tercentang di peta", await pg.locator('.qm[data-sec="7"].done').count() == 1)
        check("semua 8 bagian tercentang", await pg.locator(".qm.done").count() == 8)
        await pg.wait_for_timeout(900)
        await pg.locator("#q-next").click(); await pg.wait_for_timeout(250)
        await pg.locator("#q-next").click(); await pg.wait_for_timeout(450)
        check("tiba di penutup", await card(pg) == "penutup")
        check("perayaan penutup berjalan", await pg.locator(".fx i").count() > 0)
        await pg.screenshot(path=str(SHOTS / "kuis-1280-penutup.png"))
        cl = await pg.inner_text("#closing")
        check("penutup: nama + apresiasi, tanpa angka", "Semua bagian sudah kamu kerjakan, Rina." in cl and not re.search(r"\d", cl), cl[:120])
        found = []
        for key in await pg.evaluate("window.__p01.cards()"):
            await pg.evaluate(f"window.__p01.go('{key}')")
            found += await bad_words(pg)
        check("kuis: tidak ada angka skor / kata terlarang di semua kartu", not found, str(sorted(set(found))))
        await ctx.close()

        # ---------- payload identik di kedua tampilan ----------
        pids = {}
        for mode in ("kuis", "daftar"):
            c2 = await b.new_context(viewport={"width": 1280, "height": 800})
            p2 = await c2.new_page(); watch(p2)
            await p2.goto(URL); await p2.wait_for_timeout(200)
            await enter(p2, f"Payload {mode.title()}", mode)
            pids[mode] = (await p2.evaluate("window.__p01.peserta()"))["participant_id"]
            await scenario(p2, mode == "kuis")
            for _ in range(60):
                if await p2.evaluate("window.__p01.antrean().length") == 0: break
                await p2.wait_for_timeout(200)
            if mode == "daftar":
                found = await bad_words(p2)
                check("daftar: tidak ada angka skor / kata terlarang", not found, str(sorted(set(found))))
            await c2.close()
        ek, ed = norm(events(pids["kuis"])), norm(events(pids["daftar"]))
        check("jumlah event sama di kedua tampilan", len(ek) == len(ed) and len(ek) > 8, f"{len(ek)} vs {len(ed)}")
        diff = [i for i, (a, c) in enumerate(zip(ek, ed)) if a != c]
        check("payload identik (selain id, nama, waktu)", not diff, json.dumps([ek[diff[0]], ed[diff[0]]], ensure_ascii=False)[:600] if diff else "")
        keys = {tuple(sorted(e.keys())) for e in events()}
        check("format payload tetap (satu set kolom)", len(keys) == 1, str(keys))
        print("jenis:", [e["jenis"] + ":" + e["id_soal"] for e in ek])

        # ---------- reduced motion ----------
        c3 = await b.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
        p3 = await c3.new_page(); watch(p3)
        await p3.goto(URL); await p3.wait_for_timeout(200)
        await enter(p3, "Tenang Uji", "kuis")
        await p3.locator("#q-next").click(); await p3.wait_for_timeout(50)
        n1 = await p3.evaluate("document.getAnimations().length")
        await p3.locator('[data-w="p1-info"] .opt[data-i="0"]').click(); await p3.wait_for_timeout(50)
        n2 = await p3.evaluate("document.getAnimations().length")
        check("reduced-motion: tanpa animasi saat pindah kartu dan menjawab", n1 == 0 and n2 == 0, f"{n1}, {n2}")
        check("reduced-motion: tanpa kilau", await p3.locator(".fx").count() == 0)
        check("reduced-motion: umpan balik tetap tampil", (await p3.inner_text('[data-w="p1-info"] .fb')).startswith("Tepat!"))
        await c3.close()

        # ---------- rekaman demo (tempo manusia) ----------
        c4 = await b.new_context(viewport={"width": 1280, "height": 800},
                                 record_video_dir=str(SHOTS / "_video"), record_video_size={"width": 1280, "height": 800})
        p4 = await c4.new_page(); watch(p4)
        await p4.goto(URL); await p4.wait_for_timeout(200)
        await p4.fill("#f-nama", "Rina"); await p4.wait_for_timeout(500)
        await p4.locator("#id-form button[type=submit]").click(); await p4.wait_for_timeout(1400)
        await p4.locator('#pick [data-mode="kuis"]').click(); await p4.wait_for_timeout(1400)
        await p4.locator("#q-next").click(); await p4.wait_for_timeout(1000)
        await p4.locator('[data-w="p1-info"] .opt[data-i="0"]').click(); await p4.wait_for_timeout(1500)
        await p4.keyboard.press("ArrowRight"); await p4.wait_for_timeout(1000)
        await p4.locator('[data-w="p1-goal"] .opt[data-i="2"]').click(); await p4.wait_for_timeout(1800)
        await p4.evaluate("window.__p01.go('c-s13')"); await p4.wait_for_timeout(900)
        c = p4.locator('[data-w="c-s13"]')
        await c.locator('.opt[data-i="0"]').click(); await p4.wait_for_timeout(600)
        await c.locator(".run").click(); await wait_out(p4, "c-s13"); await p4.wait_for_timeout(1800)
        await p4.evaluate("""() => { const st = window.__p01.state(); for (const w of window.__p01.W) { if (w.id === 't5') continue; const s = st.items[w.id] || (st.items[w.id] = {}); s.attempts = s.attempts || 1; } }""")
        await p4.evaluate("window.__p01.go('t5')"); await p4.wait_for_timeout(900)
        await p4.locator('[data-w="t5"] .opt[data-i="0"]').click(); await p4.wait_for_timeout(1500)
        await p4.locator("#q-next").click(); await p4.wait_for_timeout(700)
        await p4.locator("#q-next").click(); await p4.wait_for_timeout(1800)
        await c4.close()
        vid = await p4.video.path()
        await b.close()
    srv.shutdown()
    check("console bersih (tanpa error/warning)", not errs, str(errs[:5]))

    # ---------- rekaman -> GIF ----------
    if vid and Path(vid).exists():
        webm = SHOTS / "kuis-rekaman.webm"
        shutil.move(vid, webm)
        if shutil.which("ffmpeg"):
            gif = SHOTS / "kuis-rekaman.gif"
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(webm),
                            "-vf", "fps=10,scale=720:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle",
                            str(gif)], check=False)
            print("rekaman:", gif, gif.stat().st_size if gif.exists() else "gagal")
            if gif.exists(): webm.unlink()
    shutil.rmtree(SHOTS / "_video", ignore_errors=True)

    bad = [r for r in R if not r[0]]
    print(f"\n== {len(R) - len(bad)}/{len(R)} PASS ==")
    for r in bad: print("FAIL:", r[1], r[2])

asyncio.run(main())
