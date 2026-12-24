"""Screenshot setiap slide (cover + tiap animasi frame-0 & frame-akhir) untuk bukti audit premature-reveal
dan laporan build. Disimpan permanen di screenshots/ (tidak masuk .gitignore)."""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'screenshots'
OUT.mkdir(exist_ok=True)

async def wait_idle(page, timeout_ms=9000):
    elapsed = 0
    while elapsed < timeout_ms:
        info = await page.evaluate('window.__kelas.anim()')
        if not info or not info['playing']:
            return
        await page.wait_for_timeout(50); elapsed += 50

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={'width': 1920, 'height': 1080})
        await page.goto((ROOT / 'kelas.html').as_uri())
        await page.wait_for_timeout(400)
        pages = await page.evaluate('window.__kelas.pages')
        for i, meta in enumerate(pages):
            ref = meta['ref']
            await page.evaluate(f'window.__kelas.goto({i})')
            await page.wait_for_timeout(350)
            if meta['anim']:
                await page.screenshot(path=str(OUT / f'{i+1:02d}-{ref}-frame0.png'))
                info = await page.evaluate('window.__kelas.anim()')
                nl = info['lines']
                for _ in range(nl):
                    await page.keyboard.press('ArrowRight')
                    await wait_idle(page)
                    await page.wait_for_timeout(120)
                await page.wait_for_timeout(300)
                await page.screenshot(path=str(OUT / f'{i+1:02d}-{ref}-frame-akhir.png'))
            else:
                await page.screenshot(path=str(OUT / f'{i+1:02d}-{ref}.png'))
        await b.close()
        print(f'Selesai: {len(pages)} slide discreenshot ke {OUT}')

asyncio.run(main())
