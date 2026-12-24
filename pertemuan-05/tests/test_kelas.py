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
    assert len(pages)==17, len(pages)
    expect_refs=['S1','S2','S3','S4','S5','S6','S7','S8','S9','S10','S11','S12','S13','S14','S15','S16','S17']
    assert [x['ref'] for x in pages]==expect_refs, [x['ref'] for x in pages]
    assert await page.locator('h1').inner_text()=='Errors & Exception Handling'
    await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(100)
    assert 'Ulasan' in await page.locator('h1').inner_text()
    titles=[(2,'Tiga jenis'),(3,'traceback'),(4,'ValueError'),(5,'nol'),(6,'Indeks dan key'),(7,'File yang tidak'),
            (8,'Validasi versus'),(9,'Ringkasan jenis'),(10,'validate_score'),(11,'clean_name'),(12,'safe_input'),
            (13,'valid'),(14,'else dan finally'),(15,'Lab terpandu'),(16,'Tugas Hari 5')]
    for n,title in titles:
      await page.evaluate(f'window.__kelas.goto({n})'); await page.wait_for_timeout(150)
      assert title.lower() in (await page.locator('h1').inner_text()).lower(), (n,title,await page.locator('h1').inner_text())
      assert await page.locator('.body').count()==1
    # S5 (ref index 4) except ValueError: textarea + breakdown (5 baris non-kosong) + output
    await page.evaluate('window.__kelas.goto(4)'); await page.wait_for_timeout(150)
    assert 'except ValueError' in await page.locator('.demo textarea').input_value()
    assert await page.locator('.breakdown li').count()==5, await page.locator('.breakdown li').count()
    assert (await page.locator('.out').inner_text()).strip()=='Enter a whole number.'
    # S10 (index 9) tabel ringkasan exception: 5 baris data
    await page.evaluate('window.__kelas.goto(9)'); await page.wait_for_timeout(150)
    assert await page.locator('.tbl tbody tr').count()==5
    assert 'KeyError' in await page.locator('.tbl').inner_text()
    # S3 (index 2) tiga kartu kegagalan
    await page.evaluate('window.__kelas.goto(2)'); await page.wait_for_timeout(150)
    assert await page.locator('.fail-card').count()==3
    # S15 (index 14) else & finally: badge bonus/opsional wajib tampak
    await page.evaluate('window.__kelas.goto(14)'); await page.wait_for_timeout(150)
    assert await page.locator('.badge-opt').count()==1
    assert 'opsional' in (await page.locator('.badge-opt').inner_text()).lower()
    # Tidak boleh ada label "demo mentor" di mana pun pada seluruh deck
    for i in range(17):
      await page.evaluate(f'window.__kelas.goto({i})'); await page.wait_for_timeout(80)
      assert 'demo mentor' not in (await page.locator('.canvas, .cover').inner_text()).lower(), i
    assert not errs, errs
    await b.close()
    print('TEST_KELAS OK')
asyncio.run(main())
