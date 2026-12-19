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
    assert [x['ref'] for x in pages]==[f'S{i}' for i in range(1,19)]
    assert await page.locator('h1').inner_text()=='Tipe Data & Manipulasi Data'
    await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(100)
    assert 'Pengingat' in await page.locator('h1').inner_text()
    for n,title in [(2,'Method string'),(3,'Method string'),(4,'Operator numerik'),(5,'Ekspresi Logika'),(6,'Konversi tipe'),(7,'List: indeks'),(8,'List: ubah'),(9,'Ringkas isi'),(10,'Tuple'),(11,'Set'),(12,'Dictionary'),(13,'Mutable'),(14,'List of dict'),(15,'Pilih struktur'),(16,'student_data.ipynb')]:
      await page.evaluate(f'window.__kelas.goto({n})'); await page.wait_for_timeout(150)
      assert title.lower() in (await page.locator('h1').inner_text()).lower(), title
      assert await page.locator('.body').count()==1
    await page.evaluate('window.__kelas.goto(2)'); await page.wait_for_timeout(150)
    assert 'name = \"  andi saputra  \"' in await page.locator('.demo textarea').input_value()
    assert await page.locator('.breakdown li').count()==7
    assert 'Andi Saputra' in await page.locator('.out').inner_text()
    await page.evaluate('window.__kelas.goto(3)'); await page.wait_for_timeout(150)
    assert 'name = \"Andi Saputra\"' in await page.locator('.demo textarea').input_value()
    assert (await page.locator('.out').inner_text()).splitlines()==['ANDI SAPUTRA','andi saputra','Budi Saputra','5','2','True']
    assert not errs, errs
    await b.close()
asyncio.run(main())
