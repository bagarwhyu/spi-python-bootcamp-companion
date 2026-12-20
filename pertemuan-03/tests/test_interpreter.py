# Breakdown skema "Interpreter membaca" (InterpreterReader) untuk Pertemuan 03: mata menyusuri baris,
# catatan muncul progresif, panel scroll mengikuti mata, reset per slide, dan anim konsep (S4+) berjalan
# SERENTAK dengan baris yang dibaca (satu titik kontrol, lineMap boleh melompat).
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'screenshots' / 'interpreter'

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
})"""


async def settle(page, ms=700):
    await page.wait_for_timeout(ms)


async def press(page, key='ArrowRight'):
    await page.keyboard.press(key)
    await settle(page)


async def wait_idle(page, timeout_ms=9000):
    waited = 0
    while waited < timeout_ms:
        info = await page.evaluate('window.__kelas.anim()')
        if info and not info['playing']:
            return info
        await page.wait_for_timeout(150)
        waited += 150
    return await page.evaluate('window.__kelas.anim()')


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={'width': 1920, 'height': 1080})
        errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto((ROOT / 'kelas.html').as_uri())
        await settle(page, 500)

        # S4 if/else (6 baris + animasi): satu ArrowRight = satu baris + langkah animasi serentak,
        # lineMap [1,2,3,3,4,5] berarti baris ke-4 TIDAK menambah langkah baru (completed tetap 3).
        await page.evaluate('window.__kelas.goto(3)')
        await settle(page, 400)
        s = await page.evaluate(STATE)
        assert s['rows'] == 6 and s['read'] == 0 and not s['eyeOn'], s
        want = [(1, 1), (2, 2), (3, 3), (4, 3), (5, 4), (6, 5)]
        for i, (rd, st) in enumerate(want, 1):
            await press(page)
            info = await wait_idle(page)
            s = await page.evaluate(STATE)
            assert s['read'] == rd and s['current'] == rd - 1 and s['eyeOn'], (i, s)
            assert info['completed'] == st and info['line'] == rd, (i, info)
            ev = await page.evaluate(EYE_VS_ROW)
            assert ev['dy'] < 6, (i, ev)
            assert ev['eyeRight'] <= ev['codeLeft'] + 1, ('mata menimpa kode', ev)
        await page.screenshot(path=str(OUT / 's4-akhir.png'))
        # tekan ke-7: baris & langkah sudah habis, pindah slide
        await press(page)
        assert await page.evaluate('window.__kelas.page()') == 4
        s = await page.evaluate(STATE)
        assert s['read'] == 0 and not s['eyeOn'], s  # reader S5 mulai dari nol lagi

        # ArrowLeft membalik baris & animasi bersama
        await page.evaluate('window.__kelas.goto(3)')
        await settle(page, 400)
        for _ in range(6):
            await press(page); await wait_idle(page)
        await press(page, 'ArrowLeft')
        info = await wait_idle(page)
        s = await page.evaluate(STATE)
        assert s['read'] == 5 and info['line'] == 5 and info['completed'] == 4, (s, info)

        # S17 lab Colab (23 baris, tanpa animasi): panel harus scroll dan mata tetap terlihat
        await page.evaluate('window.__kelas.goto(16)')
        await settle(page, 400)
        s = await page.evaluate(STATE)
        assert s['rows'] == 23, s
        seen_hidden = []
        for i in range(1, 24):
            await press(page)
            s = await page.evaluate(STATE)
            assert s['read'] == i and s['current'] == i - 1, (i, s)
            if not await page.evaluate(ROW_VISIBLE):
                seen_hidden.append(i)
            ev = await page.evaluate(EYE_VS_ROW)
            assert ev['dy'] < 6, ('S17 baris', i, ev)
        assert not seen_hidden, ('baris aktif di luar panel', seen_hidden)
        await page.screenshot(path=str(OUT / 's17-akhir.png'))
        panel = await page.evaluate("(()=>{const b=document.querySelector('.breakdown');return [b.scrollHeight,b.clientHeight,b.scrollTop]})()")
        assert panel[0] > panel[1] and panel[2] > 0, ('S17 panel tidak scroll', panel)

        # S15 break/continue (8 baris + anim 9 langkah): lineMap [1,3,4,5,6,8,9,9] melompat lebih dari 1 langkah per baris
        await page.evaluate('window.__kelas.goto(14)')
        await settle(page, 400)
        want = [(1, 1), (2, 3), (3, 4), (4, 5), (5, 6), (6, 8), (7, 9), (8, 9)]
        for i, (rd, st) in enumerate(want, 1):
            await press(page)
            info = await wait_idle(page)
            s = await page.evaluate(STATE)
            assert s['read'] == rd and info['completed'] == st and info['line'] == rd, (i, s, info)

        # Spasi: ulangi langkah animasi terakhir -- tidak boleh error
        await page.keyboard.press(' ')
        await settle(page, 300)

        assert not errs, errs
        print('INTERPRETER TEST OK')
        await b.close()


asyncio.run(main())
