import asyncio, os
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent  # root repo
from playwright.async_api import async_playwright
URL = (ROOT / "kelas.html").as_uri()
SHOTS = str(ROOT / "screenshots")
R = []
def check(name, cond, info=""):
    R.append((bool(cond), name, info))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))

async def anim(pg): return await pg.evaluate("window.__kelas.anim()")
async def page(pg): return await pg.evaluate("window.__kelas.page()")
async def settle(pg):
    await pg.wait_for_function("(() => { const a = window.__kelas.anim(); return !a || !a.playing; })()", timeout=20000)
    await pg.wait_for_timeout(120)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1920, "height": 1080})
        pg = await ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
        await pg.goto(URL); await pg.wait_for_timeout(800)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1500)
        pages = await pg.evaluate("window.__kelas.pages")
        total = len(pages)
        check("mulai di sampul", await page(pg) == 0)
        check("nomor halaman tampil", (await pg.inner_text('[data-testid=num]')) == f"01/{total}")
        await pg.mouse.move(5, 5)
        await pg.screenshot(path=f"{SHOTS}/kelas-1920-00-sampul.png")
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(200)
        check("→ pindah ke halaman 2", await page(pg) == 1)
        await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(200)
        check("← kembali ke halaman 1", await page(pg) == 0)
        await pg.keyboard.press("End"); await pg.wait_for_timeout(200)
        check("End ke halaman terakhir", await page(pg) == total - 1)
        await pg.keyboard.press("Home"); await pg.wait_for_timeout(200)
        check("Home ke sampul", await page(pg) == 0)

        # urutan halaman mengikuti slide
        refs = [x["ref"] for x in pages]
        nums = [int(r[1:]) for r in refs]
        check("urutan halaman mengikuti slide S1..S19", nums == sorted(nums) and set(nums) == set(range(1, 20)), str(refs))

        # telusuri semua halaman dengan → saja
        anim_ids = []
        await pg.keyboard.press("Home"); await pg.wait_for_timeout(200)
        guard = 0
        while guard < 200:
            guard += 1
            i = await page(pg)
            a = await anim(pg)
            if a and a["completed"] == 0:
                aid = a["id"]; anim_ids.append(aid)
                steps = a["steps"]; D = steps[-1]
                ends = list(steps)   # durasi komposisi = langkah terakhir + 1, jadi frame akhir tiap langkah = batas langkah itu sendiri
                ok_all = True
                for k in range(len(steps)):
                    start = 0 if k == 0 else ends[k - 1]
                    await pg.keyboard.press("ArrowRight")
                    if k == len(steps) // 2:
                        mid = (start + ends[k]) // 2
                        await pg.wait_for_function(f"window.__kelas.anim().frame >= {mid}", timeout=20000)
                        await pg.screenshot(path=f"{SHOTS}/kelas-1920-{aid}-tengah.png")
                    await settle(pg)
                    a2 = await anim(pg)
                    if not (a2["frame"] == ends[k] and a2["completed"] == k + 1 and not a2["playing"]):
                        ok_all = False; print("   ", aid, k, a2, ends[k])
                    if k == 0:
                        await pg.wait_for_timeout(1200)
                        a3 = await anim(pg)
                        check(f"{aid}: berhenti dan menunggu (tanpa loop)", a3["frame"] == ends[0] and not a3["playing"], str(a3))
                check(f"{aid}: berhenti tepat di akhir setiap langkah ({len(steps)} langkah)", ok_all)
                await pg.screenshot(path=f"{SHOTS}/kelas-1920-{aid}-akhir.png")
                # ← mundur ke awal langkah terakhir, Spasi memutar ulang
                await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(150)
                a4 = await anim(pg)
                check(f"{aid}: ← kembali ke awal langkah terakhir", a4["completed"] == len(steps) - 1 and a4["frame"] == (ends[-2] if len(ends) > 1 else 0), str(a4))
                await pg.keyboard.press("ArrowRight"); await settle(pg)
                await pg.keyboard.press(" "); await pg.wait_for_timeout(100)
                playing = (await anim(pg))["playing"]
                await settle(pg)
                a5 = await anim(pg)
                check(f"{aid}: Spasi memutar ulang langkah saat ini", playing and a5["frame"] == ends[-1] and a5["completed"] == len(steps), str(a5))
                await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(250)
                check(f"{aid}: → setelah langkah terakhir pindah halaman (atau tetap di halaman terakhir)", await page(pg) == min(i + 1, total - 1))
                continue
            if i == total - 1:
                break
            await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(250)
        check("8 animasi wajib ada", sorted(anim_ids) == sorted(["dekomposisi", "pola", "abstraksi", "flowchart", "variabel", "tipe", "print85", "komentar"]), str(anim_ids))

        # ← dari halaman berikutnya masuk ke animasi pada kondisi akhir
        fc = refs.index("S11")
        await pg.evaluate(f"window.__kelas.goto({fc + 1})"); await pg.wait_for_timeout(300)
        await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(300)
        a = await anim(pg)
        check("← dari halaman sesudahnya: animasi tampil di akhir", a and a["id"] == "flowchart" and a["completed"] == a["total"], str(a))

        # flowchart 74 vs 75
        async def run_flow(score):
            await pg.evaluate(f"window.__kelas.goto({fc})"); await pg.wait_for_timeout(300)
            await pg.fill("#flow-score", str(score)); await pg.click("text=Pakai"); await pg.wait_for_timeout(200)
            a = await anim(pg)
            assert a["completed"] == 0
            for _ in a["steps"]:
                await pg.keyboard.press("ArrowRight"); await settle(pg)
            return await pg.evaluate("""() => Object.fromEntries([...document.querySelectorAll('.anim-frame [data-name]')].map(e => [e.dataset.name, e.dataset.lit]))""")
        d74 = await run_flow(74)
        check("flowchart 74: jalur Tidak → Retry", d74.get("n-retry") == "1" and d74.get("n-pass") == "0" and d74.get("e-no") == "1" and d74.get("e-yes") == "0", str(d74))
        out74 = await pg.inner_text('.anim-frame [data-name=output]')
        d75 = await run_flow(75)
        check("flowchart 75: jalur Ya → Pass", d75.get("n-pass") == "1" and d75.get("n-retry") == "0" and d75.get("e-yes") == "1" and d75.get("e-no") == "0", str(d75))
        out75 = await pg.inner_text('.anim-frame [data-name=output]')
        check("flowchart: output layar berbeda (Retry vs Pass)", out74 == "Retry" and out75 == "Pass", f"{out74}/{out75}")
        await pg.screenshot(path=f"{SHOTS}/kelas-1920-flowchart-75-akhir.png")
        await pg.fill("#flow-score", "120"); await pg.click("text=Pakai"); await pg.wait_for_timeout(200)
        check("flowchart: skor di luar 0–100 ditolak dengan pesan", "0–100" in await pg.inner_text(".err"))

        # demo live code S13
        s13 = refs.index("S13")
        await pg.evaluate(f"window.__kelas.goto({s13})"); await pg.wait_for_timeout(300)
        await pg.click('[data-demo=s13] .btn.primary')
        await pg.wait_for_selector('[data-testid=out-s13]', timeout=120000)
        check("demo S13 menjalankan Python", await pg.inner_text('[data-testid=out-s13]') == "Welcome to Python Bootcamp\nHello, SPI!")
        before = await page(pg)
        await pg.click('[data-demo=s13] textarea'); await pg.keyboard.press("ArrowRight"); await pg.keyboard.press("ArrowLeft")
        check("panah di editor demo tidak pindah halaman", await page(pg) == before)
        await pg.mouse.move(5, 5)
        await pg.screenshot(path=f"{SHOTS}/kelas-1920-s13-demo.png")

        # tombol footer
        await pg.evaluate("window.__kelas.goto(2)"); await pg.wait_for_timeout(200)
        await pg.click(".bar .btn.primary"); await pg.wait_for_timeout(200)
        check("tombol Berikutnya di footer", await page(pg) == 3)
        await pg.click(".bar .btn:not(.primary)"); await pg.wait_for_timeout(200)
        check("tombol Sebelumnya di footer", await page(pg) == 2)

        # label "demo mentor" tidak boleh ada di mana pun pada seluruh deck
        no_demo_mentor = True
        for i in range(total):
            await pg.evaluate(f"window.__kelas.goto({i})"); await pg.wait_for_timeout(60)
            txt = (await pg.inner_text(".canvas, .cover")).lower()
            if "demo mentor" in txt:
                no_demo_mentor = False
        check("tidak ada label 'demo mentor' di seluruh deck", no_demo_mentor)

        # overflow + panggung muat di 1920 dan 1280
        for w, h in ((1920, 1080), (1280, 720), (1280, 800)):
            await pg.set_viewport_size({"width": w, "height": h}); await pg.wait_for_timeout(200)
            for i in range(total):
                await pg.evaluate(f"window.__kelas.goto({i})"); await pg.wait_for_timeout(60)
                bad = await pg.evaluate("""() => {
                  const st = document.querySelector('.stage').getBoundingClientRect();
                  const over = document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight;
                  const outside = st.left < -1 || st.top < -1 || st.right > innerWidth + 1 || st.bottom > innerHeight + 1;
                  // konten tidak keluar dari kanvas putih (1000px) / panggung
                  const cv = document.querySelector('.canvas, .cover').getBoundingClientRect();
                  // isi .breakdown punya daerah scroll sendiri (panelnya tetap diperiksa; hanya turunannya dikecualikan)
                  const kids = [...document.querySelectorAll('.body *, .cover *')].filter(e => e.getBoundingClientRect().height > 0 && !e.closest('.breakdown') || e.classList.contains('breakdown'));
                  const leak = kids.filter(e => e.getBoundingClientRect().bottom > cv.bottom + 1 || e.getBoundingClientRect().right > cv.right + 1).map(e => e.className || e.tagName).slice(0, 3);
                  return over || outside || leak.length ? {over, outside, leak} : null; }""")
                if bad: check(f"{w}x{h} halaman {i + 1} tanpa overflow", False, str(bad))
            check(f"{w}x{h}: semua halaman tanpa overflow", True)
        await pg.set_viewport_size({"width": 1280, "height": 720})
        await pg.evaluate(f"window.__kelas.goto({refs.index('S7')})"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f"{SHOTS}/kelas-1280-pola.png")
        check("tanpa error/warning console", not errs, str(errs))
        await b.close()

        # reduced motion
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1920, "height": 1080}, reduced_motion="reduce")
        pg = await ctx.new_page()
        await pg.goto(URL); await pg.wait_for_timeout(1000)
        await pg.evaluate(f"window.__kelas.goto({refs.index('S6')})"); await pg.wait_for_timeout(300)
        a = await anim(pg)
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(60)
        a1 = await anim(pg)
        check("reduced-motion: langsung frame akhir langkah tanpa diputar", a1["frame"] == a["steps"][0] and not a1["playing"], str(a1))
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(60)
        a2 = await anim(pg)
        check("reduced-motion: langkah 2 juga langsung", a2["frame"] == a["steps"][1] and a2["completed"] == 2, str(a2))
        await b.close()

    bad = [r for r in R if not r[0]]
    print(f"\n== {len(R) - len(bad)}/{len(R)} PASS ==")
    for r in bad: print("FAIL:", r[1], r[2])
asyncio.run(main())
