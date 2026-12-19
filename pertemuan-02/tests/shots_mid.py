# Bukti gerak: tangkap beberapa frame di tengah satu langkah (sheet kontak) untuk animasi tertentu.
import asyncio,sys
from pathlib import Path
from playwright.async_api import async_playwright
from PIL import Image
ROOT=Path(__file__).resolve().parent.parent
OUT=Path('/Users/user/.hermes/cache/scratch/mid'); OUT.mkdir(parents=True,exist_ok=True)
JOBS={'S9':(8,[(4,9),(5,9),(2,6)]),'S11':(10,[(3,9)]),'S12':(11,[(3,9),(5,9)]),'S13':(12,[(4,9),(6,9),(3,6)]),'S14':(13,[(2,9),(4,9)]),'S15':(14,[(4,9),(2,6)]),'S8':(7,[(2,6),(4,9)])}
DUR={'S8':{2:44,4:60},'S9':{2:50,4:75,5:75},'S11':{3:95},'S12':{3:85,5:70},'S13':{3:50,4:50,6:60},'S14':{2:70,4:70},'S15':{2:60,4:75}}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); page=await b.new_page(viewport={'width':1920,'height':1080})
    await page.goto((ROOT/'kelas.html').as_uri()); await page.wait_for_timeout(500)
    for ref,(ix,steps) in JOBS.items():
      for (k,nshots) in steps:
        await page.evaluate('window.__kelas.goto(0)'); await page.wait_for_timeout(300); await page.evaluate(f'window.__kelas.goto({ix})'); await page.wait_for_timeout(1000); print(ref,k,await page.evaluate('window.__kelas.page()'),await page.locator('.anim-frame').count())
        for _ in range(60):
          i=await page.evaluate('window.__kelas.anim()')
          if i and i['completed']>=k-1 and not i['playing']: break
          await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(150)
        await page.keyboard.press('ArrowRight')
        frames=[]; print(ref,k,(await page.locator('.anim-hint').inner_text()).split(chr(10))[0], await page.locator('.head h1').inner_text())
        for j in range(nshots):
          await page.wait_for_timeout(int(DUR[ref][k]/30*1000/nshots)) if j else None
          fr=page.locator('.anim-frame'); path=OUT/f'{ref}-{k}-{j}.png'; await fr.screenshot(path=str(path)); frames.append(path)
        ims=[Image.open(f).resize((640,360)) for f in frames]
        sh=Image.new('RGB',(1920,360*((len(ims)+2)//3)),'white')
        for i,im in enumerate(ims): sh.paste(im,((i%3)*640,(i//3)*360))
        sh.save(OUT/f'sheet-{ref}-{k}.png')
    await b.close()
asyncio.run(main())
