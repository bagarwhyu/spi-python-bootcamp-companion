# Bukti sinkron: screenshot tiap tekanan → (baris kode terbaca + animasi di langkah yang dipetakan), nama sync-<slide>-baris-N.png
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parent.parent
JOBS={'s9-listedit':8,'s12-set':11,'s14-mutable':13,'s15-records':14}
async def idle(page):
  for _ in range(200):
    i=await page.evaluate('window.__kelas.anim()')
    if not i or not i['playing']: return
    await page.wait_for_timeout(50)
async def main():
  out=ROOT/'screenshots'/'sync'; out.mkdir(exist_ok=True)
  for f in out.glob('sync-*.png'): f.unlink()
  async with async_playwright() as p:
    b=await p.chromium.launch(); page=await b.new_page(viewport={'width':1920,'height':1080})
    await page.goto((ROOT/'kelas.html').as_uri()); await page.wait_for_timeout(500)
    for name,ix in JOBS.items():
      await page.evaluate(f'window.__kelas.goto({ix})'); await page.wait_for_timeout(1000)
      n=(await page.evaluate('window.__kelas.anim()'))['lines']
      for k in range(1,n+1):
        await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(300); await idle(page); await page.wait_for_timeout(250)
        i=await page.evaluate('window.__kelas.anim()')
        cur=await page.evaluate("document.querySelector('.breakdown li.is-current code').innerText")
        op=await page.evaluate("(document.querySelector('.anim-frame')?.innerText||'').split('\\n')[0]")
        print(name,k,'| kode:',cur.strip(),'| anim langkah',i['completed'],'frame',i['frame'],'|',op[:60])
        await page.screenshot(path=str(out/f'sync-{name}-baris-{k}.png'))
    await b.close()
asyncio.run(main())
