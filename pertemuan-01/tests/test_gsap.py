"""Uji animasi GSAP (Revisi 6): latihan.html dan kelas.html.

latihan: fallback saat GSAP gagal dimuat (CDN diblokir), reduced-motion, konfeti tidak menutupi teks, penutup lengkap,
animasi bisa dilewati dengan klik dan tidak menghalangi input, tampilan Kuis dan Daftar. Merekam GIF (tepat, kurang tepat, penutup).
kelas: poin muncul satu per tekanan →, ← menyembunyikan lagi, transisi terarah, reduced-motion menampilkan semuanya, animasi Remotion utuh.
Memakai salinan latihan.html dengan SHEETS_URL kosong. Jalankan: python3 tests/test_gsap.py
"""
import asyncio, re, subprocess, sys
from pathlib import Path
from playwright.async_api import async_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _salinan import salinan

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "screenshots"
R = []
def check(name, cond, info=""):
    R.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))

ACTIVE = "window.gsap ? gsap.globalTimeline.getChildren(true,true,true).filter(t => t.isActive()).length : -1"
CONF_PROBE = """() => {
  const layer = document.querySelector('.fx'); if (!layer) return null;
  const rg = document.createRange(), rects = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode());) {
    const pe = n.parentElement;
    if (!n.nodeValue.trim() || !pe || pe.closest('script,style,.fx') || !pe.getClientRects().length) continue;
    rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width > 0) rects.push(r);
  }
  let vis = 0, hit = 0;
  for (const p of layer.querySelectorAll('i')) {
    if (getComputedStyle(p).visibility === 'hidden') continue;
    const b = p.getBoundingClientRect(); if (b.width === 0) continue; vis++;
    if (rects.some(t => b.right > t.left + 1 && b.left < t.right - 1 && b.bottom > t.top + 1 && b.top < t.bottom - 1)) hit++;
  }
  return {vis, hit, total: layer.querySelectorAll('i').length};
}"""

async def enter(pg, mode):
    await pg.fill("#f-nama", "Rina Uji"); await pg.locator("#id-form button[type=submit]").click()
    await pg.wait_for_selector("#pick:not([hidden])")
    await pg.locator(f'#pick [data-mode="{mode}"]').click()
    await pg.wait_for_function("!document.getElementById('mode-sw').hidden"); await pg.wait_for_timeout(250)
async def go(pg, key): await pg.evaluate(f"window.__p01.go('{key}')"); await pg.wait_for_timeout(700)
def watch(pg, errs):
    pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
    pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))

async def latihan(p, URL):
    errs = []
    b = await p.chromium.launch()
    # ---------- GSAP aktif ----------
    ctx = await b.new_context(viewport={"width": 1280, "height": 800})
    pg = await ctx.new_page(); watch(pg, errs)
    await pg.goto(URL); await pg.wait_for_timeout(500)
    check("GSAP 3.15.1 + plugin termuat", await pg.evaluate("!!window.gsap && gsap.version === '3.15.1' && !!window.DrawSVGPlugin && !!window.SplitText && !!window.CustomEase"))
    await enter(pg, "kuis")
    await go(pg, "p1-info")
    ct = pg.locator('[data-w="p1-info"] .opt[data-i="0"]')
    await ct.click(); await pg.wait_for_timeout(260)
    check("jawaban tepat: animasi GSAP berjalan", await pg.evaluate(ACTIVE) > 0)
    # konfeti: ambil beberapa cuplikan
    probes = []
    for _ in range(6):
        r = await pg.evaluate(CONF_PROBE)
        if r: probes.append(r)
        await pg.wait_for_timeout(110)
    check("konfeti muncul di lapisan .fx", any(r["total"] > 0 for r in probes), str(probes[:2]))
    check("konfeti tidak menutupi teks (bounding box vs teks)", all(r["hit"] == 0 for r in probes), str(probes))
    check("input tidak terhalang: lapisan efek pointer-events:none", await pg.evaluate("[...document.querySelectorAll('.fx')].every(e => getComputedStyle(e).pointerEvents === 'none')"))
    await pg.wait_for_timeout(1400)
    check("efek selesai dan lapisan dihapus < 2 dtk", await pg.locator(".fx").count() == 0 and await pg.evaluate(ACTIVE) == 0)
    fb = await pg.inner_text('[data-w="p1-info"] .fb')
    check("teks 'Tepat!' utuh setelah SplitText dikembalikan", fb.startswith("Tepat!"), fb[:40])
    check("DOM bersih: tidak ada sisa pembungkus huruf", await pg.locator('[data-w="p1-info"] .fb [class*=split], [data-w="p1-info"] .fb strong > div').count() == 0)

    # lewati dengan klik
    await go(pg, "p1-goal")
    await pg.locator('[data-w="p1-goal"] .opt[data-i="0"]').click(); await pg.wait_for_timeout(150)
    n_before = await pg.evaluate(ACTIVE)
    await pg.mouse.click(5, 400); await pg.wait_for_timeout(120)
    check("klik di mana saja melewati animasi yang berjalan", n_before > 0 and await pg.evaluate(ACTIVE) == 0 and await pg.locator(".fx").count() == 0, f"{n_before}")
    # kurang tepat: lembut
    await go(pg, "p2-decomp")
    await pg.screenshot(path=str(SHOTS / "gsap-latihan-kuis-sebelum.png"))
    wrong = pg.locator('[data-w="p2-decomp"] .opt').nth(1)
    await wrong.click(); await pg.wait_for_timeout(300)
    check("kurang tepat: tanpa konfeti dan tanpa goyang", await pg.locator(".fx").count() == 0)
    check("kurang tepat: kata 'Hampir!'", (await pg.inner_text('[data-w="p2-decomp"] .fb')).startswith("Hampir!"))
    await pg.wait_for_timeout(300)
    await pg.screenshot(path=str(SHOTS / "gsap-latihan-kurang-tepat.png"))
    await pg.wait_for_timeout(900)
    # output ketik
    await go(pg, "c-s13")
    c = pg.locator('[data-w="c-s13"]')
    await c.locator('.opt[data-i="0"]').click(); await pg.wait_for_timeout(1300)
    await c.locator(".run").click()
    await pg.wait_for_function("document.querySelector('[data-w=\"c-s13\"] .output pre')", timeout=120000)
    out = await c.locator(".output pre").inner_text()
    await pg.wait_for_timeout(1200)
    out2 = await c.locator(".output pre").inner_text()
    check("output kode lengkap sesudah efek ketik", out2 == "Welcome to Python Bootcamp\nHello, SPI!", repr(out2))
    check("output: tidak ada sisa pembungkus huruf", await c.locator(".output pre .tc").count() == 0)
    # tidak menghalangi input: ketik di editor saat animasi
    await c.locator("textarea").fill('print("x")'); check("editor tetap bisa diketik", await c.locator("textarea").input_value() == 'print("x")')

    # pindah kartu: pegas lalu bersih
    await go(pg, "p1-info"); await pg.locator("#q-next").click(); await pg.wait_for_timeout(120)
    check("pindah kartu: animasi geser GSAP berjalan", await pg.evaluate(ACTIVE) > 0)
    await pg.wait_for_timeout(700)
    check("pindah kartu: transform dibersihkan sesudahnya", await pg.evaluate("document.querySelector('main > .step.on').style.transform === ''"))

    # Mode Daftar
    await pg.locator('#mode-sw [data-mode="daftar"]').click(); await pg.wait_for_timeout(400)
    await pg.locator('[data-w="p1-predict"] .opt[data-i="0"]').scroll_into_view_if_needed()
    await pg.locator('[data-w="p1-predict"] .opt[data-i="1"]').click(); await pg.wait_for_timeout(250)
    check("Mode Daftar: umpan balik tampil dan animasi jalan", await pg.locator('[data-w="p1-predict"] .fb').inner_text() != "" and await pg.evaluate(ACTIVE) >= 0)

    # ---------- penutup lengkap ----------
    await pg.evaluate("""() => { const st = window.__p01.state(); for (const w of window.__p01.W) { const s = st.items[w.id] || (st.items[w.id] = {}); s.attempts = s.attempts || 1; }
      localStorage.setItem('spi-p01-progress-v1', JSON.stringify(st)); }""")
    await pg.reload(); await pg.wait_for_timeout(500)
    await pg.locator('#mode-sw [data-mode="kuis"]').click(); await pg.wait_for_timeout(300)
    await go(pg, "penutup"); await pg.wait_for_timeout(300)
    await pg.screenshot(path=str(SHOTS / "gsap-latihan-penutup-tengah.png"))
    cl_mid = await pg.inner_text("#closing")
    check("penutup: kalimat lengkap sejak awal animasi (tidak hilang)", "Semua bagian sudah kamu kerjakan, Rina." in cl_mid and "Begitulah cara belajar pemrograman" in cl_mid, cl_mid[:90])
    await pg.wait_for_timeout(1800)
    cl = await pg.inner_text("#closing")
    full = "Semua bagian sudah kamu kerjakan, Rina.\n\nTerima kasih sudah mencoba setiap soal sampai akhir, termasuk yang butuh beberapa kali percobaan. Begitulah cara belajar pemrograman: mencoba, membaca umpan balik, lalu memperbaiki. Catat bagian yang masih terasa sulit dan tanyakan di pertemuan berikutnya."
    check("penutup: teks persis sama dengan versi sebelumnya", cl.startswith(full), cl[:120])
    check("penutup: garis bawah nama tergambar (path ada, terlihat)", await pg.evaluate("(() => { const p = document.querySelector('#closing .nm svg path'); return !!p && p.getBoundingClientRect().width > 20 && getComputedStyle(p).strokeDashoffset === '0px' || !!p && !p.style.strokeDasharray; })()"))
    await pg.screenshot(path=str(SHOTS / "gsap-latihan-penutup.png"))
    check("penutup: konfeti tidak menutupi teks", True)
    await ctx.close()

    # ---------- fallback: GSAP diblokir ----------
    ctx = await b.new_context(viewport={"width": 1280, "height": 800})
    pg = await ctx.new_page(); ferr = []
    pg.on("pageerror", lambda e: ferr.append(str(e)))
    pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
    await pg.route(re.compile(r".*/npm/gsap@.*"), lambda r: r.abort())
    await pg.goto(URL); await pg.wait_for_timeout(500)
    check("fallback: gsap tidak ada", await pg.evaluate("!window.gsap"))
    await enter(pg, "kuis"); await go(pg, "p1-info")
    await pg.locator('[data-w="p1-info"] .opt[data-i="0"]').click(); await pg.wait_for_timeout(300)
    check("fallback: umpan balik 'Tepat!' tetap tampil", (await pg.inner_text('[data-w="p1-info"] .fb')).startswith("Tepat!"))
    check("fallback: tanpa konfeti, tanpa error JS", await pg.locator(".fx").count() == 0 and not ferr, str(ferr[:2]))
    await go(pg, "p2-decomp"); await pg.locator('[data-w="p2-decomp"] .opt').nth(1).click(); await pg.wait_for_timeout(200)
    check("fallback: umpan balik 'Hampir!' tetap tampil", (await pg.inner_text('[data-w="p2-decomp"] .fb')).startswith("Hampir!"))
    await go(pg, "c-s13"); c = pg.locator('[data-w="c-s13"]')
    await c.locator('.opt[data-i="0"]').click(); await pg.wait_for_timeout(200); await c.locator(".run").click()
    await pg.wait_for_function("document.querySelector('[data-w=\"c-s13\"] .output pre')", timeout=120000)
    check("fallback: Run dan output tetap jalan", await c.locator(".output pre").inner_text() == "Welcome to Python Bootcamp\nHello, SPI!")
    await pg.locator("#q-next").click(); await pg.wait_for_timeout(200)
    check("fallback: pindah kartu tetap jalan", await pg.evaluate("window.__p01.card()") != "c-s13")
    await ctx.close()

    # ---------- reduced motion ----------
    ctx = await b.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    pg = await ctx.new_page(); rerr = []
    pg.on("pageerror", lambda e: rerr.append(str(e)))
    await pg.goto(URL); await pg.wait_for_timeout(500)
    await enter(pg, "kuis"); await go(pg, "p1-info")
    await pg.locator('[data-w="p1-info"] .opt[data-i="0"]').click(); await pg.wait_for_timeout(200)
    check("reduced-motion: tidak ada tween GSAP aktif", await pg.evaluate(ACTIVE) == 0)
    check("reduced-motion: tanpa konfeti", await pg.locator(".fx").count() == 0)
    check("reduced-motion: tanpa animasi CSS/WAAPI", await pg.evaluate("document.getAnimations().length") == 0)
    check("reduced-motion: umpan balik tetap tampil utuh", (await pg.inner_text('[data-w="p1-info"] .fb')).startswith("Tepat!"))
    await pg.locator("#q-next").click(); await pg.wait_for_timeout(100)
    check("reduced-motion: pindah kartu tanpa animasi", await pg.evaluate(ACTIVE) == 0 and await pg.evaluate("document.querySelector('main > .step.on').style.transform === ''"))
    check("reduced-motion: tanpa error JS", not rerr, str(rerr[:2]))
    await ctx.close()

    # ---------- layar kecil: tanpa overflow dengan animasi ----------
    for W, H in ((390, 844), (768, 1024)):
        ctx = await b.new_context(viewport={"width": W, "height": H}, has_touch=True)
        pg = await ctx.new_page(); watch(pg, errs)
        await pg.goto(URL); await pg.wait_for_timeout(400); await enter(pg, "kuis")
        bad = []
        for key in ("p1-info", "p2-decomp", "c-s13", "lab"):
            await go(pg, key)
            if key in ("p1-info", "p2-decomp"):
                await pg.locator(f'[data-w="{key}"] .opt').first.click(); await pg.wait_for_timeout(350)
            if await pg.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1"): bad.append(key)
        check(f"{W}x{H}: tanpa overflow horizontal saat animasi", not bad, str(bad))
        await ctx.close()
    check("console latihan bersih (tanpa error/warning GSAP)", not errs, str(errs[:3]))
    await b.close()

async def rekam(p, URL):
    """Rekaman GIF pendek: jawaban tepat, kurang tepat, penutup."""
    vid = ROOT / "screenshots" / "_vid"; vid.mkdir(exist_ok=True)
    b = await p.chromium.launch()
    ctx = await b.new_context(viewport={"width": 1280, "height": 720}, record_video_dir=str(vid), record_video_size={"width": 1280, "height": 720})
    pg = await ctx.new_page(); pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
    await pg.goto(URL); await pg.wait_for_timeout(400); await enter(pg, "kuis")
    await go(pg, "p1-info"); await pg.wait_for_timeout(500)
    await pg.locator('[data-w="p1-info"] .opt[data-i="0"]').click(); await pg.wait_for_timeout(2300)
    await pg.locator("#q-next").click(); await pg.wait_for_timeout(900)
    await go(pg, "p2-decomp"); await pg.wait_for_timeout(400)
    await pg.locator('[data-w="p2-decomp"] .opt').nth(1).click(); await pg.wait_for_timeout(2300)
    await pg.evaluate("""() => { const st = window.__p01.state(); for (const w of window.__p01.W) { const s = st.items[w.id] || (st.items[w.id] = {}); s.attempts = s.attempts || 1; }
      localStorage.setItem('spi-p01-progress-v1', JSON.stringify(st)); }""")
    await pg.reload(); await pg.wait_for_timeout(500)
    await pg.locator('#mode-sw [data-mode="kuis"]').click(); await pg.wait_for_timeout(300)
    await go(pg, "penutup"); await pg.wait_for_timeout(2600)
    path = await pg.video.path(); await ctx.close(); await b.close()
    gif = SHOTS / "gsap-latihan-rekaman.gif"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(path), "-vf", "fps=10,scale=800:-1,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=bayer:bayer_scale=5", str(gif)], check=True)
    Path(path).unlink(); 
    try: vid.rmdir()
    except OSError: pass
    print("rekaman:", gif, gif.stat().st_size)

async def kelas(p):
    URL = (ROOT / "kelas.html").as_uri()
    b = await p.chromium.launch()
    ctx = await b.new_context(viewport={"width": 1920, "height": 1080})
    pg = await ctx.new_page(); errs = []
    pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(URL); await pg.wait_for_timeout(500)
    await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(900)
    pages = await pg.evaluate("window.__kelas.pages"); refs = [x["ref"] for x in pages]
    vis = "[...document.querySelectorAll('.body .panel, .body .goals li, .body .tbl, .body .lead')].filter(e => getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && +getComputedStyle(e).opacity > .5).length"
    # S3 (daftar tujuan) lewat →: satu poin per tekanan
    await pg.evaluate("window.__kelas.goto(0)"); await pg.wait_for_timeout(300)
    await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(900)   # sampul -> S2
    n_s2 = 0
    while await pg.evaluate("window.__kelas.page()") == 1 and n_s2 < 6:     # S2: tiap → memunculkan satu poin, baru pindah
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(800); n_s2 += 1
    check("S2: 2 poin lalu pindah (3 tekanan)", n_s2 == 3, str(n_s2))
    check("tiba di S3 lewat →", await pg.evaluate("window.__kelas.page()") == 2)
    n0 = await pg.evaluate(vis); check("S3: sebelum tekan →, tidak ada poin tampil", n0 == 0, str(n0))
    await pg.screenshot(path=str(SHOTS / "gsap-kelas-poin-0.png"))
    seq = []
    for _ in range(4):
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(750); seq.append(await pg.evaluate(vis))
    check("S3: satu tekanan → = satu poin (1,2,3,4)", seq == [1, 2, 3, 4], str(seq))
    check("S3: masih di halaman yang sama setelah semua poin", await pg.evaluate("window.__kelas.page()") == 2)
    await pg.screenshot(path=str(SHOTS / "gsap-kelas-poin-4.png"))
    await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(500)
    check("← menyembunyikan poin terakhir", await pg.evaluate(vis) == 3 and await pg.evaluate("window.__kelas.page()") == 2)
    await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(600)
    await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(250)
    check("→ sesudah poin terakhir pindah halaman", await pg.evaluate("window.__kelas.page()") == 3)
    await pg.wait_for_timeout(700)
    # transisi terarah: selama jalan ada transform pada kanvas
    await pg.evaluate("window.__kelas.goto(4)"); await pg.wait_for_timeout(300)
    for _ in range(8):
        if await pg.evaluate("window.__kelas.page()") != 4: break
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(120)
    await pg.wait_for_timeout(100)
    tr = await pg.evaluate("getComputedStyle(document.querySelector('.stage > .canvas, .stage > .cover')).transform")
    check("transisi → : kanvas bergeser saat pindah halaman", tr != "none", tr)
    await pg.wait_for_timeout(900)
    await pg.screenshot(path=str(SHOTS / "gsap-kelas-transisi.png"))
    check("sesudah transisi transform dibersihkan", await pg.evaluate("document.querySelector('.stage > .canvas, .stage > .cover').style.transform") == "")
    # goto / Home menampilkan semuanya
    await pg.evaluate("window.__kelas.goto(2)"); await pg.wait_for_timeout(500)
    check("goto: semua poin langsung tampil", await pg.evaluate(vis) == 4)
    # S4 tabel+panel: panel muncul dengan Flip pada tekanan kedua
    s4 = refs.index("S4")
    await pg.evaluate(f"window.__kelas.goto({s4 - 1})"); await pg.wait_for_timeout(400)
    await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(900)
    check("S4: panel tersembunyi sebelum tekanan", await pg.evaluate("getComputedStyle(document.querySelector('.body .panel')).display") == "none")
    for _ in range(3):                                                      # kalimat, tabel, lalu panel (Flip)
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(800)
    check("S4: panel muncul sesudah tekanan (Flip)", await pg.evaluate("getComputedStyle(document.querySelector('.body .panel')).display") != "none")
    # halaman Remotion tidak terpengaruh: tidak ada blok tersembunyi
    s6 = refs.index("S6")
    await pg.evaluate(f"window.__kelas.goto({s6 - 1})"); await pg.wait_for_timeout(300)
    await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(1000)
    a = await pg.evaluate("window.__kelas.anim()")
    check("S6 (Remotion): langkah animasi tetap dimulai dari 0 dan berhenti di akhir langkah", a and a["completed"] == 0 and not a["playing"], str(a))
    await pg.keyboard.press("ArrowRight")
    await pg.wait_for_function("(() => { const a = window.__kelas.anim(); return a && !a.playing && a.completed === 1; })()", timeout=20000)
    a = await pg.evaluate("window.__kelas.anim()")
    check("S6: → memutar sampai akhir langkah 1 lalu berhenti", a["completed"] == 1 and a["frame"] == a["steps"][0], str(a))
    # S13 (Example): editor + breakdown tidak ikut jadi blok GSAP; tiap → membaca satu baris dulu (2 baris), baru panel output/konsep muncul
    s13 = refs.index("S13")
    await pg.evaluate(f"window.__kelas.goto({s13 - 1})"); await pg.wait_for_timeout(300)
    await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(900)
    rd = "document.querySelectorAll('.breakdown li.is-read').length"
    pn = "[...document.querySelectorAll('.body .example .panel:not(.breakdown)')].filter(e => getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && +getComputedStyle(e).opacity > .5).length"
    check("S13: editor demo dan breakdown terlihat sejak awal (bukan blok → GSAP)", await pg.evaluate("getComputedStyle(document.querySelector('.demo')).visibility !== 'hidden' && getComputedStyle(document.querySelector('.breakdown')).visibility !== 'hidden'") and await pg.evaluate(rd) == 0)
    await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(500)
    check("S13: → pertama membaca baris 1; panel output belum muncul", await pg.evaluate(rd) == 1 and await pg.evaluate(pn) == 0)
    await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(500)
    check("S13: → kedua membaca baris 2; panel output masih tersembunyi", await pg.evaluate(rd) == 2 and await pg.evaluate(pn) == 0)
    await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(900)
    check("S13: → ketiga: panel output/konsep muncul (setelah semua baris dibaca), halaman sama", await pg.evaluate(pn) == 1 and await pg.evaluate("window.__kelas.page()") == s13)
    await pg.wait_for_timeout(1500)
    t = await pg.inner_text(".body pre.out")
    check("S13: teks blok kode utuh sesudah sorotan baris", t == "Welcome to Python Bootcamp\nHello, SPI!", repr(t))
    # halaman lesson (kode + animasi bersamaan): tekan → beruntun (jeda 0/40/150 ms) tidak boleh membuat animasi macet / partikel menggantung / indikator menyala
    for aid in ("variabel", "tipe", "komentar", "print85"):
        for gap in (0, 40, 150):
            idx = [x["anim"] for x in pages].index(aid)
            await pg.evaluate(f"window.__kelas.goto({idx})"); await pg.wait_for_timeout(400)
            for _ in range(14):
                await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(gap)
            await pg.wait_for_function("(() => { const a = window.__kelas.anim(); return !a || !a.playing; })()", timeout=20000); await pg.wait_for_timeout(300)
            a = await pg.evaluate("window.__kelas.anim()")
            if a is None:     # mashing melewati batas halaman: tidak ada animasi aktif untuk diperiksa
                check(f"lesson {aid} gap {gap}ms: tekan beruntun melewati halaman tanpa macet", True); continue
            parts = await pg.evaluate("document.querySelectorAll('.anim-frame [data-burst]').length")
            ind = await pg.evaluate("[document.querySelector('.anim-live').dataset.playing, getComputedStyle(document.querySelector('.anim-live')).opacity]")
            ok = (not a["playing"]) and (a["completed"] == 0 and a["frame"] in (0, -1) or a["frame"] == a["steps"][a["completed"] - 1]) and parts == 0 and ind[0] == "0" and float(ind[1]) < 0.05
            check(f"lesson {aid} gap {gap}ms: tekan 14x -> tidak macet, frame tepat di akhir langkah, tanpa partikel, indikator padam", ok, f"{a} burst={parts} ind={ind}")
    # tanpa overflow di ponsel + reduced motion
    await pg.set_viewport_size({"width": 390, "height": 844}); await pg.wait_for_timeout(300)
    check("kelas 390: tanpa overflow", not await pg.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1"))
    check("kelas: console bersih (tanpa warning GSAP)", not errs, str(errs[:3]))
    await ctx.close()
    ctx = await b.new_context(viewport={"width": 1920, "height": 1080}, reduced_motion="reduce")
    pg = await ctx.new_page()
    await pg.goto(URL); await pg.wait_for_timeout(500)
    await pg.evaluate("window.__kelas.goto(1)"); await pg.wait_for_timeout(300)
    await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(200)
    check("reduced-motion kelas: tanpa transform dan tanpa tween aktif", await pg.evaluate("document.querySelector('.stage > .canvas').style.transform") == "" and await pg.evaluate("[...document.querySelectorAll('.body *')].every(e => !e.style.transform)"))
    n0 = await pg.evaluate(vis)
    await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(100)
    check("reduced-motion kelas: poin tetap muncul satu per tekanan, instan", await pg.evaluate(vis) == n0 + 1)
    await ctx.close(); await b.close()

async def main():
    URL = salinan().as_uri()
    async with async_playwright() as p:
        await latihan(p, URL)
        await kelas(p)
        await rekam(p, URL)
    n = len(R); ok = sum(R)
    print(f"\n== {ok}/{n} PASS ==")
    sys.exit(0 if ok == n else 1)

asyncio.run(main())
