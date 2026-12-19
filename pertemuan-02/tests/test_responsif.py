import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parent.parent
SIZES=[(360,640),(390,844),(768,1024),(1024,768),(1280,800),(1366,768),(1920,1080),(2560,1440)]
async def main():
  async with async_playwright() as p:
    for engine in (p.chromium,p.webkit):
      b=await engine.launch()
      for w,h in SIZES:
        ctx=await b.new_context(viewport={"width":w,"height":h},device_scale_factor=1,has_touch=True); page=await ctx.new_page()
        await page.goto((ROOT/'kelas.html').as_uri()); await page.wait_for_timeout(200)
        stage=page.locator('.stage'); box=await stage.bounding_box()
        assert box and box['width']>0 and box['height']>0,(engine.name,w,h,box)
        assert await page.locator('.tn-b').count()==2
        for control in await page.locator('.tn-b').all():
          size=await control.evaluate('(e)=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height})')
          assert size['w']>=44 and size['h']>=44,(engine.name,w,h,size)
        if (w,h)==(1920,1080):
          (ROOT/'screenshots').mkdir(exist_ok=True)
          await page.evaluate('window.__kelas.goto(1)'); await page.wait_for_timeout(200)
          await page.screenshot(path=str(ROOT/f'screenshots/responsif-{engine.name}-{w}x{h}.png'))
        await page.close()
      await b.close()
asyncio.run(main())
