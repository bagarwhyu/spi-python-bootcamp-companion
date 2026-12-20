import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parent.parent
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); page=await b.new_page(viewport={"width":1920,"height":1080})
    errs=[]; page.on('pageerror',lambda e:errs.append(str(e)))
    await page.goto((ROOT/'kelas.html').as_uri()); await page.wait_for_timeout(500)
    pages=await page.evaluate('window.__kelas.pages')
    assert len(pages)==18, len(pages)
    expect_refs=['S1','S2','S3','S4','S5','S6','S7','S8','S8-list','S9','S10-S11','S12','S13','S14','S15','S16','S17','S18']
    assert [x['ref'] for x in pages]==expect_refs, [x['ref'] for x in pages]
    assert await page.locator('h1').inner_text()=='Conditional Statement and Loops'
    await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(100)
    assert 'Ulasan' in await page.locator('h1').inner_text()
    titles=[(2,'Tiga struktur'),(3,'Conditional Statement'),(4,'Klasifikasikan'),(5,'Kasus batas'),(6,'input'),(7,'For Loop'),(8,'iterasi langsung'),
            (9,'setiap dictionary'),(10,'Hitung data'),(11,'Akumulasi nilai'),(12,'berulang selama'),(13,'Loop menu'),(14,'break'),(15,'versus'),
            (16,'grade_report'),(17,'Tugas Hari 3')]
    for n,title in titles:
      await page.evaluate(f'window.__kelas.goto({n})'); await page.wait_for_timeout(150)
      assert title.lower() in (await page.locator('h1').inner_text()).lower(), (n,title,await page.locator('h1').inner_text())
      assert await page.locator('.body').count()==1
    # kode S4 if/else: textarea + breakdown + output
    await page.evaluate('window.__kelas.goto(3)'); await page.wait_for_timeout(150)
    assert 'score = 75' in await page.locator('.demo textarea').input_value()
    assert await page.locator('.breakdown li').count()==6
    assert (await page.locator('.out').inner_text()).splitlines()==['Pass','Done']
    # kode S17 lab Colab (longest code block, checks scroll panel exists)
    await page.evaluate('window.__kelas.goto(16)'); await page.wait_for_timeout(150)
    assert await page.locator('.breakdown li').count()==23
    assert '76.67' in await page.locator('.out').inner_text()
    # kode S15 break/continue: dua loop terpisah, tanpa baris kosong nyasar di breakdown
    await page.evaluate('window.__kelas.goto(14)'); await page.wait_for_timeout(150)
    assert await page.locator('.breakdown li').count()==8
    assert (await page.locator('.out').inner_text()).splitlines()==['1','2','4','1','2']
    assert not errs, errs
    await b.close()
asyncio.run(main())
