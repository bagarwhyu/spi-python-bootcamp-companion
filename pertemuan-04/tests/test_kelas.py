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
    expect_refs=['S1','S2','S3','S4','S5','S6','S7','S8','S9','S10','S11','S12','S13','S14','S15','S16','S17','S18']
    assert [x['ref'] for x in pages]==expect_refs, [x['ref'] for x in pages]
    assert await page.locator('h1').inner_text()=='Functions & Parameters'
    await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(100)
    assert 'Ulasan' in await page.locator('h1').inner_text()
    titles=[(2,'Mendefinisikan'),(3,'Parameter dan argument'),(4,'Mengembalikan nilai'),(5,'print bukan return'),(6,'Alur kerja'),
            (7,'grades.py (1/2)'),(8,'grades.py (2/2)'),(9,'file lain'),(10,'Default argument'),(11,'Scope'),(12,'Docstring'),
            (13,'modular (1/2)'),(14,'modular (2/2)'),(15,'assert'),(16,'Lab terpandu dan tugas'),(17,'rekursi')]
    for n,title in titles:
      await page.evaluate(f'window.__kelas.goto({n})'); await page.wait_for_timeout(150)
      assert title.lower() in (await page.locator('h1').inner_text()).lower(), (n,title,await page.locator('h1').inner_text())
      assert await page.locator('.body').count()==1
    # S3 (ref index 2) define/call: textarea + breakdown (4 baris non-kosong) + output
    await page.evaluate('window.__kelas.goto(2)'); await page.wait_for_timeout(150)
    assert 'def greet' in await page.locator('.demo textarea').input_value()
    assert await page.locator('.breakdown li').count()==4
    assert (await page.locator('.out').inner_text()).splitlines()==['Welcome to Python','Welcome to Python']
    # S6 (index 5) print vs return: 8 baris non-kosong di breakdown (2 blank disaring dari 10 baris mentah)
    await page.evaluate('window.__kelas.goto(5)'); await page.wait_for_timeout(150)
    assert await page.locator('.breakdown li').count()==8, await page.locator('.breakdown li').count()
    assert (await page.locator('.out').inner_text()).splitlines()==['5','None','10']
    # S10 (index 9) Colab dua-cell: dua panel colab-cell, bukan file tree
    await page.evaluate('window.__kelas.goto(9)'); await page.wait_for_timeout(150)
    assert await page.locator('.colab-cell').count()==2
    assert 'writefile' in await page.locator('.colab-cell').first.inner_text()
    # S14 (index 13) laporan modular 1/2: 8 baris breakdown (1 blank disaring dari 9 baris mentah definisi, 1 blank pemisah call)
    await page.evaluate('window.__kelas.goto(13)'); await page.wait_for_timeout(150)
    assert await page.locator('.breakdown li').count()==8, await page.locator('.breakdown li').count()
    assert 'Andi B Pass' in await page.locator('.out').inner_text()
    # S18 (index 17) rekursi: badge bonus/opsional wajib tampak
    await page.evaluate('window.__kelas.goto(17)'); await page.wait_for_timeout(150)
    assert await page.locator('.badge-opt').count()==1
    assert 'opsional' in (await page.locator('.badge-opt').inner_text()).lower()
    # Tidak boleh ada label "demo mentor" di mana pun pada seluruh deck
    for i in range(18):
      await page.evaluate(f'window.__kelas.goto({i})'); await page.wait_for_timeout(80)
      assert 'demo mentor' not in (await page.locator('.canvas, .cover').inner_text()).lower(), i
    assert not errs, errs
    await b.close()
asyncio.run(main())
