"""Scan setiap step dari SETIAP animasi untuk clipping yang terjadi DI DALAM container-nya sendiri
(mis. .anim-frame{overflow:hidden}), bukan cuma overflow terhadap viewport browser seperti scan_overflow.py.

Bug kelas ini (caption/keterangan terpotong di tepi bawah panel animasi) LOLOS dari scan_overflow.py
sebelumnya karena checker itu hanya membandingkan posisi elemen terhadap window.innerHeight (tepi
viewport), bukan terhadap tepi clipping-ancestor terdekatnya (di sini: .anim-frame). Elemen bisa
clipped oleh container-nya sendiri padahal posisi absolutnya di halaman masih jauh di atas tepi
viewport, sehingga lolos dari scan_overflow.py tanpa terdeteksi.

Juga memeriksa tumpang-tindih (overlap) antara caption/keterangan dan elemen diagram lain di
dekatnya -- overlap teks tidak selalu "overflow" tapi tetap merusak keterbacaan.
"""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
ROOT = Path(__file__).resolve().parent.parent

async def wait_idle(page, timeout_ms=9000):
    elapsed = 0
    while elapsed < timeout_ms:
        info = await page.evaluate('window.__kelas.anim()')
        if not info or not info['playing']:
            return
        await page.wait_for_timeout(50); elapsed += 50

CLIP_JS = """() => {
  const results = [];
  document.querySelectorAll('.anim-frame').forEach((frame) => {
    const fr = frame.getBoundingClientRect();
    frame.querySelectorAll('*').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      const tol = 1;
      if (r.bottom > fr.bottom + tol || r.right > fr.right + tol || r.top < fr.top - tol || r.left < fr.left - tol) {
        results.push({text: (el.textContent || '').slice(0, 70), overflowBottom: Math.round(r.bottom - fr.bottom)});
      }
    });
  });
  return results;
}"""

# Caption diidentifikasi lewat atribut posisi `bottom` yang eksplisit di inline style (kit.tsx Caption
# satu-satunya elemen di .anim-frame yang dianchor lewat `bottom`, bukan `top`).
OVERLAP_JS = """() => {
  const frame = document.querySelector('.anim-frame');
  if (!frame) return null;
  const all = [...frame.querySelectorAll('div')];
  const caption = all.find((d) => d.style.position === 'absolute' && d.style.bottom);
  if (!caption) return {found: false};
  const cr = caption.getBoundingClientRect();
  if (cr.width === 0) return {found: true, visible: false};
  const overlaps = [];
  all.forEach((el) => {
    if (el === caption || caption.contains(el) || el.contains(caption)) return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    const ox = Math.max(0, Math.min(cr.right, r.right) - Math.max(cr.left, r.left));
    const oy = Math.max(0, Math.min(cr.bottom, r.bottom) - Math.max(cr.top, r.top));
    if (ox > 20 && oy > 20 && el.textContent && el.textContent.trim().length > 0 && el.children.length === 0) {
      overlaps.push({text: el.textContent.slice(0, 50), oy: Math.round(oy)});
    }
  });
  return {found: true, visible: true, overlapCount: overlaps.length, overlaps};
}"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={'width': 1920, 'height': 1080})
        await page.goto((ROOT / 'kelas.html').as_uri())
        await page.wait_for_timeout(400)
        anims = await page.evaluate("window.__kelas.pages.map((p,i)=>p.anim?i:null).filter(x=>x!==null)")
        assert len(anims) >= 1, 'tidak ada slide beranimasi ditemukan'
        bad_clip, bad_overlap = [], []
        for ix in anims:
            await page.evaluate(f'window.__kelas.goto({ix})')
            await page.wait_for_timeout(300)
            info = await page.evaluate('window.__kelas.anim()')
            nl = info['lines']; anim_id = info['id']
            for k in range(nl + 1):
                clips = [c for c in await page.evaluate(CLIP_JS) if c['overflowBottom'] > 2]
                if clips:
                    bad_clip.append((anim_id, k, clips))
                ov = await page.evaluate(OVERLAP_JS)
                if ov and ov.get('overlapCount'):
                    bad_overlap.append((anim_id, k, ov['overlaps']))
                if k < nl:
                    await page.keyboard.press('ArrowRight')
                    await wait_idle(page)
                    await page.wait_for_timeout(100)
        await b.close()
        if bad_clip:
            print('CLIPPING DI DALAM .anim-frame:')
            for row in bad_clip:
                print(' ', row)
        if bad_overlap:
            print('OVERLAP caption vs elemen lain:')
            for row in bad_overlap:
                print(' ', row)
        assert not bad_clip, f'{len(bad_clip)} kasus clipping di dalam container animasi'
        assert not bad_overlap, f'{len(bad_overlap)} kasus overlap caption dengan elemen lain'
        print(f'ANIM CONTAINER CLIP/OVERLAP CHECK OK ({len(anims)} animasi diperiksa penuh)')

asyncio.run(main())
