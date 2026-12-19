"""Uji: Pola (warna+shake saat cek), partikel tidak freeze saat ArrowRight cepat, indikator 'animasi berjalan'. Jalankan: python3 tests/test_anim_burst.py"""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
ROOT = Path(__file__).resolve().parent.parent
URL = (ROOT / "kelas.html").as_uri()
SHOTS = ROOT / "screenshots" / "anim"
R = []
def check(name, cond, info=""):
    R.append(bool(cond)); print(("PASS " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))
async def to_anim(pg, aid):
    pages = await pg.evaluate("window.__kelas.pages")
    await pg.evaluate(f"window.__kelas.goto({[x.get('anim') for x in pages].index(aid)})"); await pg.wait_for_timeout(400)
async def settle(pg):
    await pg.wait_for_function("!window.__kelas.anim().playing", timeout=20000); await pg.wait_for_timeout(120)
BURST = "document.querySelectorAll('.anim-frame [data-burst]').length"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await (await b.new_context(viewport={"width": 1920, "height": 1080})).new_page()
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(1200)

        # 1) tiap akhir langkah, semua animasi: tidak ada partikel tersisa
        ids = [x.get("anim") for x in await pg.evaluate("window.__kelas.pages") if x.get("anim")]
        for aid in ids:
            await to_anim(pg, aid); left = []
            for k in range(8):
                await pg.keyboard.press("ArrowRight"); await settle(pg)
                info = await pg.evaluate("window.__kelas.anim()")
                left.append(await pg.evaluate(BURST))
                if info["completed"] >= info["total"]: break
            check(f"{aid}: tidak ada partikel tersisa di akhir tiap langkah", sum(left) == 0, str(left))

        # 2) ArrowRight cepat berulang (sebelum langkah selesai), lalu pastikan bersih
        for aid in ids:
            await to_anim(pg, aid)
            for _ in range(2):
                await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(35)
            await settle(pg)
            check(f"{aid}: ArrowRight cepat -> tidak freeze, tidak ada partikel", await pg.evaluate(BURST) == 0 and not (await pg.evaluate("window.__kelas.anim().playing")))
        # tekan tepat di tengah partikel Pola (frame ~30-39 langkah 1)
        await to_anim(pg, "pola"); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(1000)
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(60); await pg.keyboard.press("ArrowRight"); await settle(pg)
        check("pola: tekan di tengah partikel -> bersih", await pg.evaluate(BURST) == 0)

        # 3) Pola: warna + shake pada momen pengecekan, 3 siswa
        await to_anim(pg, "abstraksi"); await to_anim(pg, "pola")   # pindah dulu agar pola mulai dari awal
        res = []
        for i, name in enumerate(["Andi", "Budi", "Citra"]):
            await pg.keyboard.press("ArrowRight")
            xs, cols = [], []
            for t in range(26):
                await pg.wait_for_timeout(33)
                d = await pg.evaluate(f"(() => {{const e=document.querySelector('[data-name=out-{name}]'); const r=document.querySelector('[data-name=rule]'); return [e.getBoundingClientRect().left, getComputedStyle(e).borderColor, getComputedStyle(r).backgroundColor]}})()")
                xs.append(d[0]); cols.append((d[1], d[2]))
                if t in (6, 9, 12): await pg.screenshot(path=str(SHOTS / f"pola-cek-{name.lower()}-{t}.png"))
            await settle(pg)
            res.append((name, max(xs) - min(xs), cols))
        for name, sp, cols in res:
            check(f"pola {name}: ada getaran horizontal saat cek", sp > 20, f"rentang x={sp:.0f}")
        ok = lambda c: "44, 106, 67" in c[0]; bad = lambda c: "162, 56, 56" in c[0]
        check("pola Andi/Citra: kartu hijau saat cek", any(ok(c) for c in res[0][2]) and any(ok(c) for c in res[2][2]))
        check("pola Budi: kartu merah saat cek", any(bad(c) for c in res[1][2]))

        # 4) indikator
        await to_anim(pg, "abstraksi"); await to_anim(pg, "pola")
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(200)
        on = await pg.evaluate("document.querySelector('.anim-live').dataset.playing")
        await settle(pg); await pg.wait_for_timeout(500)
        off = await pg.evaluate("[document.querySelector('.anim-live').dataset.playing, getComputedStyle(document.querySelector('.anim-live')).opacity]")
        check("indikator: menyala saat berjalan, padam saat berhenti", on == "1" and off[0] == "0" and float(off[1]) < 0.05, f"{on} {off}")
        check("tanpa pageerror", not errs, str(errs))
        await b.close()
    print(f"\n{sum(R)}/{len(R)} lulus"); raise SystemExit(0 if all(R) else 1)
asyncio.run(main())
