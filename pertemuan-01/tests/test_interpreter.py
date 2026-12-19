"""Uji "Interpreter membaca" (InterpreterReader, disamakan dengan P02) di kelas.html P01.
Halaman statis: S13, S16. Halaman "with-anim lesson" yang DISINKRONKAN (mata + animasi Remotion dalam satu tekanan ->):
S14 Variabel, S15 Tipe, S17 Komentar, S19 Print85 (Exit ticket).
Jalankan: /usr/bin/python3 tests/test_interpreter.py"""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
URL = (ROOT / "kelas.html").as_uri()
OUT = ROOT / "screenshots" / "interpreter"
R = []


def check(name, cond, info=""):
    R.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))


EYE_VS_ROW = """() => {
  const eye = document.querySelector('.ir-eye');
  const cur = document.querySelector('.breakdown li.is-current code');
  if (!eye || !cur) return null;
  const e = eye.getBoundingClientRect(), c = cur.getBoundingClientRect();
  return {dy: Math.abs((e.top + e.height / 2) - (c.top + c.height / 2)), eyeRight: e.right, codeLeft: c.left};
}"""
ROW_VISIBLE = """() => {
  const panel = document.querySelector('.breakdown');
  const cur = document.querySelector('.breakdown li.is-current');
  if (!cur) return true;
  const p = panel.getBoundingClientRect(), c = cur.getBoundingClientRect();
  return c.top >= p.top - 1 && c.bottom <= p.bottom + 1;
}"""
STATE = """() => ({
  rows: document.querySelectorAll('.breakdown li').length,
  read: document.querySelectorAll('.breakdown li.is-read').length,
  eyeOn: !!document.querySelector('.ir-eye.is-on'),
  current: [...document.querySelectorAll('.breakdown li')].findIndex(li => li.classList.contains('is-current')),
  notesVisible: [...document.querySelectorAll('.breakdown li > .ir-note')].map(n => +getComputedStyle(n).opacity > 0.9 ? 1 : 0),
  page: window.__kelas.page(),
  anim: window.__kelas.anim(),
})"""

# halaman statis: ref -> jumlah baris
STATIC = {"S13": 2, "S16": 6}
# halaman sinkron: id animasi -> (ref, sync[]: jumlah langkah animasi yang selesai setelah baris ke-i dibaca)
SYNC = {
    "variabel": ("S14", [1, 2, 3, 4, 5]),
    "tipe": ("S15", [1, 2, 3, 4, 5, 6, 7, 8]),
    "komentar": ("S17", [1, 2, 3, 4, 5, 6, 7]),
    "print85": ("S19", [1, 2, 3, 4, 5, 6]),   # dicocokkan dengan meta.lineMap dari aplikasi (info().lineMap) di bawah
}


async def goto_idx(pg, i):
    await pg.evaluate(f"window.__kelas.goto({i})")
    await pg.wait_for_timeout(700)


async def press(pg, key="ArrowRight", wait=250):
    await pg.keyboard.press(key)
    await pg.wait_for_timeout(wait)


async def settled(pg):
    await pg.wait_for_function("(() => { const a = window.__kelas.anim(); return !a || !a.playing; })()", timeout=20000)
    await pg.wait_for_timeout(100)


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await (await b.new_context(viewport={"width": 1920, "height": 1080})).new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(URL)
        await pg.wait_for_timeout(1200)
        pages = await pg.evaluate("window.__kelas.pages")
        by_ref = {x["ref"]: i for i, x in enumerate(pages) if not x["anim"] or x["ref"] != "S19"}
        by_anim = {x["anim"]: i for i, x in enumerate(pages) if x["anim"]}

        # ---------- halaman statis ----------
        for ref, n in STATIC.items():
            idx = by_ref[ref]
            await goto_idx(pg, idx)
            s = await pg.evaluate(STATE)
            check(f"{ref}: awal, {n} baris, mata belum muncul, tidak ada catatan terlihat", s["rows"] == n and s["read"] == 0 and not s["eyeOn"] and sum(s["notesVisible"]) == 0, str(s))
            ok_eye = True
            for i in range(1, n + 1):
                await press(pg, wait=500)
                s = await pg.evaluate(STATE)
                ev = await pg.evaluate(EYE_VS_ROW)
                ok = s["read"] == i and s["current"] == i - 1 and s["eyeOn"] and sum(s["notesVisible"]) == i and ev and ev["dy"] < 6 and ev["eyeRight"] <= ev["codeLeft"] + 1
                ok_eye = ok_eye and ok
                if not ok:
                    print("   ", ref, i, s, ev)
            check(f"{ref}: tiap → membaca satu baris, mata di tengah baris, catatan muncul satu per satu", ok_eye)
            await pg.mouse.move(5, 5)
            await pg.screenshot(path=str(OUT / f"{ref.lower()}-akhir.png"))
            # blok output/konsep (poin teks) muncul dulu bila ada, baru pindah halaman
            for _ in range(4):
                if await pg.evaluate("window.__kelas.page()") != idx:
                    break
                await press(pg, wait=500)
            check(f"{ref}: → setelah baris terakhir (dan poin) pindah halaman", await pg.evaluate("window.__kelas.page()") == idx + 1)
            await press(pg, "ArrowLeft", 500)
            s = await pg.evaluate(STATE)
            check(f"{ref}: ← dari halaman berikutnya kembali dengan semua baris terbaca", s["read"] == n, str(s))
            await press(pg, "ArrowLeft", 500)
            s = await pg.evaluate(STATE)
            check(f"{ref}: ← membatalkan satu baris", s["read"] == n - 1 and sum(s["notesVisible"]) == n - 1, str(s))

        # ---------- halaman sinkron ----------
        for aid, (ref, sync) in SYNC.items():
            idx = by_anim[aid]
            await goto_idx(pg, idx)
            n = len(sync)
            s = await pg.evaluate(STATE)
            check(f"{ref} {aid}: awal: {n} baris, mata belum muncul, animasi di langkah 0", s["rows"] == n and s["read"] == 0 and not s["eyeOn"] and s["anim"]["id"] == aid and s["anim"]["completed"] == 0, str(s))
            check(f"{ref} {aid}: layout lesson (kode+breakdown kiri, animasi kanan)", await pg.evaluate("!!document.querySelector('.with-anim.lesson .anim-note .breakdown') && !!document.querySelector('.with-anim.lesson .anim-frame')"))
            total = s["anim"]["total"]
            check(f"{ref} {aid}: peta baris->langkah di aplikasi (lineMap) = peta yang diuji", s["anim"]["lineMap"] == sync, str(s["anim"]["lineMap"]))
            check(f"{ref} {aid}: langkah terakhir peta sinkron = total langkah animasi ({total})", sync[-1] == total, f"{sync} vs {total}")
            lockstep, tight = True, True
            for i in range(1, n + 1):
                await pg.keyboard.press("ArrowRight")
                await pg.wait_for_timeout(60)  # segera sesudah SATU tekanan: mata dan animasi sudah maju bersama
                s = await pg.evaluate(STATE)
                if not (s["anim"]["line"] == i and s["anim"]["completed"] == sync[i - 1] and s["read"] == i and s["current"] == i - 1 and s["anim"]["playing"] is not None):
                    lockstep = False
                    print("   lockstep", ref, i, s["anim"])
                await settled(pg)
                s = await pg.evaluate(STATE)
                ev = await pg.evaluate(EYE_VS_ROW)
                a = s["anim"]
                ends = a["steps"]   # frame akhir tiap langkah (durasi komposisi = langkah terakhir + 1)
                if not (a["completed"] == sync[i - 1] and a["frame"] == ends[a["completed"] - 1] and ev and ev["dy"] < 6 and sum(s["notesVisible"]) == i):
                    tight = False
                    print("   settle", ref, i, a, ev, s["notesVisible"])
                if not await pg.evaluate(ROW_VISIBLE):
                    tight = False
                    print("   baris di luar panel", ref, i)
                if i in (1, (n + 1) // 2, n):
                    await pg.mouse.move(5, 5)
                    await pg.screenshot(path=str(OUT / f"{ref.lower()}-{aid}-baris{i}.png"))
            check(f"{ref} {aid}: SATU tekanan → memajukan mata DAN animasi bersamaan (tiap baris, {n}x)", lockstep)
            check(f"{ref} {aid}: tiap langkah: animasi berhenti tepat di akhir langkah, mata di tengah baris, catatan terlihat", tight)
            check(f"{ref} {aid}: tidak pindah halaman sebelum baris & langkah habis", await pg.evaluate("window.__kelas.page()") == idx)
            await press(pg, wait=500)
            if idx < len(pages) - 1:
                check(f"{ref} {aid}: → setelah baris & langkah habis pindah halaman", await pg.evaluate("window.__kelas.page()") != idx)
                await press(pg, "ArrowLeft", 700)
                s = await pg.evaluate(STATE)
                check(f"{ref} {aid}: ← dari halaman berikutnya: baris & animasi di keadaan akhir", s["page"] == idx and s["read"] == n and s["anim"]["completed"] == total, str(s["anim"]))
            else:
                s = await pg.evaluate(STATE)
                check(f"{ref} {aid}: halaman terakhir: → setelah baris & langkah habis tidak merusak keadaan akhir", s["page"] == idx and s["read"] == n and s["anim"]["completed"] == total, str(s["anim"]))
            back_ok = True
            for i in range(n - 1, -1, -1):
                await press(pg, "ArrowLeft", 150)
                s = await pg.evaluate(STATE)
                want = sync[i - 1] if i > 0 else 0
                if not (s["anim"]["line"] == i and s["anim"]["completed"] == want and not s["anim"]["playing"]):
                    back_ok = False
                    print("   mundur", ref, i, s["anim"])
            check(f"{ref} {aid}: ← memundurkan mata dan animasi bersamaan sampai awal", back_ok)
            # tekan cepat: tekanan ke-2 saat animasi masih berputar hanya menyelesaikan gerakan itu (skip), tidak memajukan baris
            await press(pg, wait=80)
            await press(pg, wait=80)
            await settled(pg)
            s = await pg.evaluate(STATE)
            ends = s["anim"]["steps"]
            check(f"{ref} {aid}: tekan cepat 2x → gerakan diselesaikan (baris 1, animasi tepat di akhir langkah, tidak macet)", s["anim"]["line"] == 1 and s["anim"]["completed"] == sync[0] and s["anim"]["frame"] == ends[sync[0] - 1] and not s["anim"]["playing"], str(s["anim"]))
            await press(pg, wait=60)
            await settled(pg)
            s = await pg.evaluate(STATE)
            check(f"{ref} {aid}: tekanan berikutnya → baris 2 dan animasi sinkron", s["anim"]["line"] == 2 and s["anim"]["completed"] == sync[1] and s["read"] == 2, str(s["anim"]))

        await goto_idx(pg, by_anim["variabel"])
        await press(pg, wait=100)
        await pg.keyboard.press(" ")
        await pg.wait_for_timeout(300)
        await settled(pg)
        s = await pg.evaluate(STATE)
        check("S14: Spasi mengulang langkah animasi tanpa menggeser mata", s["anim"]["line"] == 1 and s["anim"]["completed"] == 1, str(s["anim"]))
        check("tidak ada error JavaScript", not errs, str(errs))
        await b.close()

    print(f"\n{sum(R)}/{len(R)} lulus")
    raise SystemExit(0 if all(R) else 1)


if __name__ == "__main__":
    asyncio.run(main())
