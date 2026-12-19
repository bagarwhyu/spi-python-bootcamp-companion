# Scan overflow 18 slide @1920x1080 + cek token highlight breakdown tidak pecah baris + panel breakdown S4/S17 scrollable.
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parent.parent
JS="""()=>[...document.querySelectorAll('.stage *')].filter(e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return r.bottom>window.innerHeight+2&&r.height>20&&cs.position!=='fixed'&&cs.overflow!=='hidden'&&!e.closest('.breakdown')}).map(e=>e.className||e.tagName).slice(0,5)"""
TOK="""()=>{const bad=[];document.querySelectorAll('.breakdown li code').forEach(c=>{const li=c.closest('li');const h=c.getBoundingClientRect().height;const spans=[...c.children];const tops=new Set(spans.map(s=>Math.round(s.getBoundingClientRect().top)));if(tops.size>1)bad.push(c.textContent)});return bad}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); page=await b.new_page(viewport={'width':1920,'height':1080})
    await page.goto((ROOT/'kelas.html').as_uri()); await page.wait_for_timeout(500)
    n=await page.evaluate('window.__kelas.total'); bad=0
    for i in range(n):
      await page.evaluate(f'window.__kelas.goto({i})'); await page.wait_for_timeout(700)
      o=await page.evaluate(JS); t=await page.evaluate(TOK)
      sw=await page.evaluate('document.documentElement.scrollWidth>document.documentElement.clientWidth')
      scroll=await page.evaluate("(()=>{const b=document.querySelector('.breakdown');return b?[b.scrollHeight,b.clientHeight,getComputedStyle(b).overflowY]:null})()")
      print(i+1,'overflow',o,'token-split',t,'hscroll',sw,'breakdown',scroll)
      bad+=bool(o or t or sw)
    print('SLIDES BERMASALAH:',bad); await b.close()
asyncio.run(main())
