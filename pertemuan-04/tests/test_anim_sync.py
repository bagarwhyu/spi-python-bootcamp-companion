import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parent.parent

async def wait_idle(page, timeout_ms=9000):
  elapsed=0
  while elapsed<timeout_ms:
    info=await page.evaluate('window.__kelas.anim()')
    if not info or not info['playing']: return
    await page.wait_for_timeout(50); elapsed+=50

# (langkah animasi, baris kode, lineMap kumulatif): satu ArrowRight = satu baris dibaca + animasi ke lineMap[baris-1]
EXPECTED={
  'defineCall': (3,4,[1,1,2,3]),
  'paramArg': (3,4,[1,1,2,3]),
  'returnValue': (4,5,[1,1,2,3,4]),
  'printVsReturn': (5,8,[1,1,1,1,2,3,4,5]),
  'workflowDiagram': (3,3,[1,2,3]),
  'getGrade': (4,9,[1,2,2,3,3,4,4,4,4]),
  'defaultKwArg': (3,4,[1,1,2,3]),
  'scopeDemo': (3,5,[1,1,1,2,3]),
  'modularReport': (4,8,[1,1,1,1,1,1,1,4]),
  'assertDemo': (6,6,[1,2,3,4,5,6]),
  'recursionCountdown': (5,7,[1,1,1,1,1,1,5]),
}

async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); page=await b.new_page(viewport={"width":1920,"height":1080})
    await page.goto((ROOT/'kelas.html').as_uri()); await page.wait_for_timeout(300)
    anims=await page.evaluate("window.__kelas.pages.map((p,i)=>p.anim?i:null).filter(x=>x!==null)")
    assert len(anims)==11, anims
    for ix in anims:
      assert await page.locator('.anim-foot button').count()==0, 'tidak boleh ada tombol langkah terpisah'
      await page.evaluate(f'window.__kelas.goto({ix})'); await page.wait_for_timeout(150)
      hint=page.locator('.anim-hint')
      info=await page.evaluate('window.__kelas.anim()')
      total=info['total']; nl=info['lines']
      exp_steps,exp_lines,lmap=EXPECTED[info['id']]
      assert (total,nl,info['lineMap'])==(exp_steps,exp_lines,lmap), (info['id'], total, nl, info['lineMap'])
      assert await page.locator('.anim-steps li').count()==nl, 'indikator = hitungan gabungan (baris), bukan dua penghitung'
      assert info['completed']==0 and info['line']==0
      for k in range(1,nl+1):
        await page.keyboard.press('ArrowRight')
        info=await page.evaluate('window.__kelas.anim()')
        assert info['line']==k, ('baris tidak maju bersama', ix, k, info)
        assert info['completed']==lmap[k-1], ('animasi tidak selaras dgn baris', ix, k, info)
        ht=await hint.inner_text()
        if k<nl: assert ht.startswith(f'Langkah {k}/{nl}'), ht
        await wait_idle(page)
        info=await page.evaluate('window.__kelas.anim()')
        assert info['frame']==(info['steps'][info['completed']-1] if info['completed'] else 0), ('frame macet', ix, k, info)
        assert await page.evaluate('window.__kelas.page()')==ix, 'langkah tidak boleh memindah slide'
      await page.wait_for_timeout(1000)
      info=await page.evaluate('window.__kelas.anim()')
      assert info['completed']==total and info['line']==nl, ('animasi tidak boleh loop/ubah sendiri', info)
      ht=await hint.inner_text()
      assert f'Langkah {nl}/{nl}' in ht and 'selesai' in ht, ht
      # mundur satu: baris DAN animasi mundur bersama
      await page.keyboard.press('ArrowLeft'); await page.wait_for_timeout(300)
      info=await page.evaluate('window.__kelas.anim()')
      assert info['line']==nl-1 and info['completed']==lmap[nl-2], ('mundur tidak serentak', ix, info)
      await page.keyboard.press('ArrowRight'); await wait_idle(page)
      is_last_page = ix==len(await page.evaluate('window.__kelas.pages'))-1
      await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(300)
      if is_last_page:
        assert await page.evaluate('window.__kelas.page()')==ix, 'slide terakhir tidak boleh melompat ke luar jangkauan'
      else:
        assert await page.evaluate('window.__kelas.page()')==ix+1, 'ArrowRight sesudah langkah terakhir harus pindah slide'
        await page.keyboard.press('ArrowLeft'); await page.wait_for_timeout(300)
        assert await page.evaluate('window.__kelas.page()')==ix

    # --- Regresi: ArrowRight cepat tidak boleh membekukan partikel/frame di tengah langkah ---
    PART="[...document.querySelectorAll('.anim-frame div')].filter(d=>/^rotate\\(/.test(d.style.transform)&&d.style.borderRadius).length"
    for ix in anims:
      for gap in (0,40,150):
        await page.evaluate('window.__kelas.goto(0)'); await page.wait_for_timeout(150)
        await page.evaluate(f'window.__kelas.goto({ix})'); await page.wait_for_timeout(400)
        info0=await page.evaluate('window.__kelas.anim()')
        nl = info0['lines']
        for _ in range(nl+14):
          await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(gap)
        saw_live=False
        for _ in range(60):
          info=await page.evaluate('window.__kelas.anim()')
          if info and info['playing']:
            saw_live = saw_live or await page.locator('.anim-frame.is-playing').count()==1
          elif info: break
          await page.wait_for_timeout(100)
        await page.wait_for_timeout(400)
        info=await page.evaluate('window.__kelas.anim()')
        if info is None: continue
        assert not info['playing'], ('animasi macet', ix, gap, info)
        assert info['frame']==(info['steps'][info['completed']-1] if info['completed'] else 0), ('frame macet di tengah', ix, gap, info)
        assert await page.evaluate(PART)==0, ('partikel tertinggal', ix, gap)
        assert await page.locator('.anim-frame.is-playing').count()==0, 'indikator harus padam saat berhenti'
        op=await page.evaluate("getComputedStyle(document.querySelector('.anim-live')).opacity")
        assert float(op)==0, ('indikator tidak padam', op)
    print('ANIM SYNC + MASH TEST OK')
    await b.close()
asyncio.run(main())
