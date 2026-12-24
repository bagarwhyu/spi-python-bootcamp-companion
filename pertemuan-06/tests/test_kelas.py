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
    assert await page.locator('h1').inner_text()=='File Handling: Text Files & CSV'
    await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(100)
    assert 'Ulasan' in await page.locator('h1').inner_text()
    titles=[(2,'Memory versus'),(3,'Mode membuka'),(4,'relative path'),(5,'Menulis file'),(6,'Membaca kembali'),
            (7,'Menambah ke file (1/2'),(8,'Menambah ke file (2/2'),(9,'Struktur CSV'),(10,'Menulis CSV'),
            (11,'Membaca & mengonversi'),(12,'save_students'),(13,'load_students'),(14,'simpan & muat'),
            (15,'bytes dan posisi'),(16,'Lab terpandu'),(17,'Tugas Hari 6')]
    for n,title in titles:
      await page.evaluate(f'window.__kelas.goto({n})'); await page.wait_for_timeout(150)
      assert title.lower() in (await page.locator('h1').inner_text()).lower(), (n,title,await page.locator('h1').inner_text())
      assert await page.locator('.body').count()==1
    # S9 (ref index 8) mode a: Example textarea + breakdown (4 baris non-kosong) + output
    await page.evaluate('window.__kelas.goto(8)'); await page.wait_for_timeout(150)
    assert '"a"' in await page.locator('.demo textarea').input_value()
    assert await page.locator('.breakdown li').count()==4, await page.locator('.breakdown li').count()
    assert 'Ready for CSV' in (await page.locator('.out').inner_text())
    # S4 (index 3) tabel mode file: 4 baris data
    await page.evaluate('window.__kelas.goto(3)'); await page.wait_for_timeout(150)
    assert await page.locator('.tbl tbody tr').count()==4
    assert 'FileNotFoundError' in await page.locator('.tbl').inner_text()
    # S10 (index 9) contoh isi CSV
    await page.evaluate('window.__kelas.goto(9)'); await page.wait_for_timeout(150)
    assert 'name,score' in (await page.locator('.out').inner_text())
    # S16 (index 15) bonus bytes/seek/tell: badge bonus/opsional wajib tampak
    await page.evaluate('window.__kelas.goto(15)'); await page.wait_for_timeout(150)
    assert await page.locator('.badge-opt').count()==1
    assert 'opsional' in (await page.locator('.badge-opt').inner_text()).lower()
    # Tidak boleh ada label "demo mentor" di mana pun pada seluruh deck
    for i in range(18):
      await page.evaluate(f'window.__kelas.goto({i})'); await page.wait_for_timeout(80)
      assert 'demo mentor' not in (await page.locator('.canvas, .cover').inner_text()).lower(), i
    assert not errs, errs
    await b.close()
    print('TEST_KELAS OK')
asyncio.run(main())
