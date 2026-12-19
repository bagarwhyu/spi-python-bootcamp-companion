# Breakdown skema "Interpreter membaca" (InterpreterReader): mata menyusuri baris, catatan muncul progresif,
# panel scroll mengikuti mata, reset per slide, dan anim konsep (S8+) berjalan SERENTAK dengan baris yang dibaca (satu titik kontrol).
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'screenshots' / 'interpreter'

# Mata harus berada di tengah baris kode aktif (toleransi kecil), dan di dalam panel yang terlihat.
EYE_VS_ROW = """() => {
  const eye = document.querySelector('.ir-eye');
  const cur = document.querySelector('.breakdown li.is-current code');
  if (!eye || !cur) return null;
  const e = eye.getBoundingClientRect(), c = cur.getBoundingClientRect();
  return {dy: Math.abs((e.top + e.height / 2) - (c.top + c.height / 2)), eyeRight: e.right, codeLeft: c.left};
}"""

ROW_VISIBLE = """() => {
  const panel = document.querySelector('.breakdown');
  const cur = document.querySelector('.breakdown li.is-current');
  if (!cur) return true;
  const p = panel.getBoundingClientRect(), c = cur.getBoundingClientRect();
  return c.top >= p.top - 1 && c.bottom <= p.bottom + 1;
}"""

STATE = """() => ({
  rows: document.querySelectorAll('.breakdown li').length,
  read: document.querySelectorAll('.breakdown li.is-read').length,
  eyeOn: !!document.querySelector('.ir-eye.is-on'),
  current: [...document.querySelectorAll('.breakdown li')].findIndex(li => li.classList.contains('is-current')),
})"""


async def settle(page, ms=700):
    await page.wait_for_timeout(ms)


async def press(page, key='ArrowRight'):
    await page.keyboard.press(key)
    await settle(page)


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={'width': 1920, 'height': 1080})
        errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto((ROOT / 'kelas.html').as_uri())
        await settle(page, 500)

        # S3 (7 baris non-kosong; 2 baris kosong di kode tidak mendapat baris breakdown sendiri):
        # awal kosong, lalu tiap tekan → satu baris dibaca dan mata pindah ke baris itu
        await page.evaluate('window.__kelas.goto(2)')
        await settle(page, 400)
        s = await page.evaluate(STATE)
        assert s['rows'] == 7 and s['read'] == 0 and not s['eyeOn'], s
        for i in range(1, 8):
            await press(page)
            s = await page.evaluate(STATE)
            assert s['read'] == i and s['current'] == i - 1 and s['eyeOn'], (i, s)
            ev = await page.evaluate(EYE_VS_ROW)
            assert ev['dy'] < 6, (i, ev)
            assert ev['eyeRight'] <= ev['codeLeft'] + 1, ('mata menimpa kode', ev)
        await page.screenshot(path=str(OUT / 's3-akhir.png'))
        # tekan ke-8: baris habis, sekarang blok output/konsep muncul, halaman belum pindah
        await press(page)
        assert await page.evaluate('window.__kelas.page()') == 2
        # mundur: ArrowLeft membatalkan satu baris
        await press(page, 'ArrowLeft')
        s = await page.evaluate(STATE)
        assert s['read'] == 6, s
        await press(page)
        assert (await page.evaluate(STATE))['read'] == 7
        # pindah slide: blok output sudah terbuka di tekanan ke-8, jadi tekanan ini pindah ke S4;
        # reader S4 mulai dari nol lagi (tidak terbawa dari S3)
        await press(page)
        assert await page.evaluate('window.__kelas.page()') == 3
        s = await page.evaluate(STATE)
        assert s['rows'] == 7 and s['read'] == 0 and not s['eyeOn'], s

        # S17 (14 baris, lab): semua baris harus bisa dicapai, dan baris aktif selalu terlihat di dalam panel scroll
        await page.evaluate('window.__kelas.goto(16)')
        await settle(page, 400)
        s = await page.evaluate(STATE)
        assert s['rows'] == 14, s
        seen_hidden = []
        for i in range(1, 15):
            await press(page)
            s = await page.evaluate(STATE)
            assert s['read'] == i and s['current'] == i - 1, (i, s)
            if not await page.evaluate(ROW_VISIBLE):
                seen_hidden.append(i)
            ev = await page.evaluate(EYE_VS_ROW)
            assert ev['dy'] < 6, ('S17 baris', i, ev)
        assert not seen_hidden, ('baris aktif di luar panel', seen_hidden)
        await page.screenshot(path=str(OUT / 's17-akhir.png'))
        panel = await page.evaluate("(()=>{const b=document.querySelector('.breakdown');return [b.scrollHeight,b.clientHeight,b.scrollTop]})()")
        assert panel[0] > panel[1] and panel[2] > 0, ('S17 panel tidak scroll', panel)

        # S11 (4 baris, anim tuple): kode pendek pakai transisi cepat; baris & langkah animasi maju SERENTAK
        await page.evaluate('window.__kelas.goto(10)')
        await settle(page, 400)
        assert (await page.evaluate(STATE))['rows'] == 4
        want = [(1, 1), (2, 2), (3, 2), (4, 3)]   # (baris terbaca, langkah animasi) setelah tiap tekanan
        for i, (rd, st) in enumerate(want, 1):
            await press(page)
            await settle(page, 1500)
            s = await page.evaluate(STATE)
            info = await page.evaluate('window.__kelas.anim()')
            assert s['read'] == rd and info['completed'] == st and info['line'] == rd, (i, s, info)
            ev = await page.evaluate(EYE_VS_ROW)
            assert ev['dy'] < 6, ('S11 mata', i, ev)

        # S8 (5 baris + anim list): baris ke-k dibaca bersamaan dengan langkah animasi ke-min(k,4)
        await page.evaluate('window.__kelas.goto(7)')
        await settle(page, 400)
        for k, st in [(1, 1), (2, 2), (3, 3), (4, 4), (5, 4)]:
            await press(page)
            for _ in range(100):   # tunggu animasi selesai (tekanan saat berputar = lewati gerakan, bukan baris baru)
                if not (await page.evaluate('window.__kelas.anim()'))['playing']: break
                await page.wait_for_timeout(100)
            info = await page.evaluate('window.__kelas.anim()')
            assert (await page.evaluate(STATE))['read'] == k and info['completed'] == st, (k, info)

        # S9: ArrowLeft memundurkan baris dan animasi bersama-sama
        await page.evaluate('window.__kelas.goto(8)')
        await settle(page, 400)
        for _ in range(4):
            await press(page)
            for _ in range(100):
                if not (await page.evaluate('window.__kelas.anim()'))['playing']: break
                await page.wait_for_timeout(100)
        info = await page.evaluate('window.__kelas.anim()')
        assert info['line'] == 4 and info['completed'] == 4, info
        await press(page, 'ArrowLeft')
        info = await page.evaluate('window.__kelas.anim()')
        assert info['line'] == 3 and info['completed'] == 3 and (await page.evaluate(STATE))['read'] == 3, info

        # Spasi: ulangi breakdown (di halaman anim, lewat ctl) -- tidak boleh error
        await page.keyboard.press(' ')
        await settle(page, 300)

        assert not errs, errs
        print('INTERPRETER TEST OK')
        await b.close()


asyncio.run(main())
