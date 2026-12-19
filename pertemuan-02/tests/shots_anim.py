# Screenshot tiap langkah tiap animasi di 1920x1080 (ArrowRight global), nama: anim-<nama>-langkah-N.png
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parent.parent
NAMES={'listIndex':'list-indeks','listEdit':'list-mutasi','tuple':'tuple','set':'set','dict':'dict','mutable':'mutable','records':'records'}
async def idle(page):
  for _ in range(200):
    i=await page.evaluate('window.__kelas.anim()')
    if not i or not i['playing']: return
    await page.wait_for_timeout(50)
async def main():
  out=ROOT/'screenshots'
  for f in out.glob('anim-*.png'): f.unlink()
  async with async_playwright() as p:
    b=await p.chromium.launch(); page=await b.new_page(viewport={'width':1920,'height':1080})
    errs=[]; page.on('pageerror',lambda e:errs.append(str(e))); page.on('console',lambda m: m.type=='error' and errs.append(m.text))
    await page.goto((ROOT/'kelas.html').as_uri()); await page.wait_for_timeout(500)
    pages=await page.evaluate('window.__kelas.pages')
    for ix,pg in enumerate(pages):
      if not pg['anim']: continue
      await page.evaluate(f'window.__kelas.goto({ix})'); await page.wait_for_timeout(1200)
      info=await page.evaluate('window.__kelas.anim()'); n=info['total']
      await page.screenshot(path=str(out/f"anim-{NAMES[pg['anim']]}-langkah-0-awal.png"))
      for k in range(1,n+1):
        await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(120); await idle(page); await page.wait_for_timeout(250)
        await page.screenshot(path=str(out/f"anim-{NAMES[pg['anim']]}-langkah-{k}.png"))
        print(pg['ref'],k,'/',n,(await page.locator('.anim-hint').inner_text()).split('\n')[0])
    print('errors',errs)
    await b.close()
asyncio.run(main())
