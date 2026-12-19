"""Uji tata letak full viewport dan responsif (latihan.html + kelas.html) di Chromium dan WebKit.

Ukuran: ponsel 360x640 & 390x844, tablet 768x1024 & 1024x768, laptop 1280x800 & 1366x768, desktop 1920x1080, lebar 2560x1440.
Diperiksa per ukuran: tanpa scroll horizontal halaman, header tidak terpotong dan tidak saling tumpuk, area sentuh >= 44px,
editor font >= 16px dengan scroll horizontal di dalam editor, kartu Kuis memenuhi area di bawah header, konten memakai lebar
layar, menu ringkas di ponsel, kelas.html: panggung memenuhi viewport. Menulis screenshot ke screenshots/responsif/.
Memakai salinan latihan.html dengan SHEETS_URL kosong (tidak pernah menulis ke Sheet mentor).
Jalankan: python3 tests/test_responsif.py
"""
import asyncio, sys
from pathlib import Path
from playwright.async_api import async_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _salinan import salinan

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "screenshots" / "responsif"
OUT.mkdir(parents=True, exist_ok=True)
SIZES = [(360, 640), (390, 844), (768, 1024), (1024, 768), (1280, 800), (1366, 768), (1920, 1080), (2560, 1440)]
R = []
def check(name, cond, info=""):
    R.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))

KEYS = ["mulai", "p1-info", "p2-pillars", "p2-test", "p3-trace", "s12-cmd", "c-s13", "c-s16", "lab", "x1", "t1", "penutup"]

async def overflow(pg): return await pg.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")

async def header_report(pg):
    return await pg.evaluate("""() => {
      const vw = document.documentElement.clientWidth, top = document.querySelector('.top');
      const bad = [];
      const vis = [...top.querySelectorAll('img,strong,button,small,.sync,.pystatus,.who,.mode-sw')].filter(e => e.offsetParent !== null && e.getBoundingClientRect().width > 0);
      for (const e of vis) {
        const r = e.getBoundingClientRect();
        if (r.right > vw + 1 || r.left < -1) bad.push('luar:' + (e.id || e.className || e.tagName));
        if (['STRONG','SMALL'].includes(e.tagName) && e.scrollWidth > e.clientWidth + 1) bad.push('terpotong:' + e.tagName + ':' + e.textContent.slice(0, 24));
      }
      // tumpuk: kotak direct child top-level tidak boleh beririsan
      const kids = [...top.children].filter(e => e.offsetParent !== null && getComputedStyle(e).position !== 'fixed');
      for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
        const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect();
        if (a.right > b.left + 1 && b.right > a.left + 1 && a.bottom > b.top + 1 && b.bottom > a.top + 1) bad.push('tumpuk:' + kids[i].className + '/' + kids[j].className);
      }
      return bad;
    }""")

async def small_targets(pg):
    return await pg.evaluate("""() => [...document.querySelectorAll('button, select, input:not([type=hidden]), a.skip-list, .qm, .toc a')]
      .filter(e => e.offsetParent && !e.closest('[hidden]') && getComputedStyle(e).visibility !== 'hidden')
      .filter(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.height < 43.5; })
      .map(e => (e.id || e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().height))""")

async def stack_overlap(pg):
    # elemen anak langsung kartu aktif tidak boleh saling tumpuk
    return await pg.evaluate("""() => {
      const bad = [];
      const roots = [...document.querySelectorAll('main > .step.on .task.on, main > .step.on > .ctx > *')];
      const rs = roots.filter(e => e.offsetParent).map(e => [e, e.getBoundingClientRect()]);
      for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
        if (rs[i][0].contains(rs[j][0]) || rs[j][0].contains(rs[i][0])) continue;
        const a = rs[i][1], b = rs[j][1];
        if (a.width && b.width && a.right > b.left + 2 && b.right > a.left + 2 && a.bottom > b.top + 2 && b.bottom > a.top + 2) bad.push((rs[i][0].className || rs[i][0].tagName) + '/' + (rs[j][0].className || rs[j][0].tagName));
      }
      return bad;
    }""")

async def latihan(b, eng, W, H, URL):
    tag = f"{eng}-{W}x{H}"
    touch = W < 1100
    ctx = await b.new_context(viewport={"width": W, "height": H}, has_touch=touch, is_mobile=touch and eng == "chromium" and W < 800)
    pg = await ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(URL); await pg.wait_for_timeout(300)
    check(f"{tag} nama: tanpa overflow", not await overflow(pg))
    await pg.fill("#f-nama", "Rina Uji"); await pg.locator("#id-form button[type=submit]").click()
    await pg.wait_for_selector("#pick:not([hidden])")
    check(f"{tag} pilih tampilan: tanpa overflow", not await overflow(pg))
    await pg.locator('#pick [data-mode="kuis"]').click(); await pg.wait_for_function("!document.getElementById('mode-sw').hidden")
    await pg.wait_for_timeout(250)
    narrow = W <= 860
    if narrow:
        check(f"{tag} header: tombol Menu tampil, kontrol tersembunyi", await pg.locator("#menu-btn").is_visible() and not await pg.locator("#mode-sw").is_visible())
        await pg.locator("#menu-btn").click(); await pg.wait_for_timeout(150)
        ok = await pg.locator("#mode-sw").is_visible() and await pg.locator("#who-x").is_visible()
        inside = await pg.evaluate("(() => { const r = document.getElementById('top-r').getBoundingClientRect(); return r.left >= 0 && r.right <= document.documentElement.clientWidth + 1 && r.bottom <= innerHeight + 1; })()")
        check(f"{tag} menu terbuka: Tampilan + Ganti nama terlihat dalam layar", ok and inside)
        if (W, H) in ((390, 844), (768, 1024)): await pg.screenshot(path=str(OUT / f"latihan-{tag}-menu.png"))
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(100)
        check(f"{tag} Esc menutup menu, fokus ke tombol", not await pg.locator("#mode-sw").is_visible() and await pg.evaluate("document.activeElement.id") == "menu-btn")
    else:
        check(f"{tag} header: tombol Tampilan terlihat langsung", await pg.locator("#mode-sw").is_visible() and not await pg.locator("#menu-btn").is_visible())
    title = (await pg.locator(".brand strong span:visible").inner_text()).strip()
    check(f"{tag} judul header utuh: '{title}'", title == ("Pertemuan 01" if W < 1100 else "Computational Thinking & Dasar Python"))
    check(f"{tag} header tidak terpotong / tumpuk", not await header_report(pg), str(await header_report(pg)))

    bad_of, bad_ov, bad_fill = [], [], []
    for key in KEYS:
        await pg.evaluate(f"window.__p01.go('{key}')"); await pg.wait_for_timeout(330)
        if await overflow(pg): bad_of.append(key)
        o = await stack_overlap(pg)
        if o: bad_ov.append(key + str(o))
        if key not in ("mulai",):
            # kartu memenuhi area antara qmap dan qnav
            f = await pg.evaluate("""() => { const s = document.querySelector('main > .step.on').getBoundingClientRect(), n = document.querySelector('.qnav').getBoundingClientRect();
              return {gap: n.top - s.bottom, cw: s.width, vw: document.documentElement.clientWidth}; }""")
            if f["gap"] > 40 and key not in ("t1",): bad_fill.append((key, round(f["gap"])))
    check(f"{tag} kuis: tanpa overflow horizontal di {len(KEYS)} kartu", not bad_of, str(bad_of))
    check(f"{tag} kuis: elemen tidak saling tumpuk", not bad_ov, str(bad_ov))
    check(f"{tag} kuis: kartu memenuhi area bawah header (celah < 40px)", not bad_fill, str(bad_fill))
    f = await pg.evaluate("(() => { const s = document.querySelector('main > .step.on').getBoundingClientRect(); return [s.width, document.documentElement.clientWidth]; })()")
    check(f"{tag} kuis: kartu memakai lebar layar (>= 90%)", f[0] >= f[1] * 0.9, str(f))

    # tabel masuk dalam kartu yang sama
    await pg.evaluate("window.__p01.go('p1-info')"); await pg.wait_for_timeout(330)
    same = await pg.evaluate("(() => { const t = document.querySelector('main > .step.on table.data'); return !!t && t.closest('.step') === document.querySelector('main > .step.on'); })()")
    check(f"{tag} kuis: tabel konteks ada di kartu soal yang sama", same)
    await pg.screenshot(path=str(OUT / f"latihan-kuis-pilihan-ganda-{tag}.png"))
    sm = await small_targets(pg)
    check(f"{tag} kuis: area sentuh >= 44px", not sm, str(sm[:6]))

    # live code
    await pg.evaluate("window.__p01.go('c-s13')"); await pg.wait_for_timeout(330)
    ed = await pg.evaluate("""() => { const t = document.querySelector('main > .step.on textarea'); const cs = getComputedStyle(t);
       return {fs: parseFloat(cs.fontSize), ox: cs.overflowX, tw: t.clientWidth, sw: t.scrollWidth}; }""")
    check(f"{tag} editor: font >= 16px (iOS tidak zoom)", ed["fs"] >= 16, str(ed))
    check(f"{tag} editor: scroll horizontal di dalam editor", ed["ox"] in ("auto", "scroll"), str(ed))
    await pg.screenshot(path=str(OUT / f"latihan-kuis-live-code-{tag}.png"))
    # panjangkan satu baris: halaman tidak ikut melebar
    await pg.locator("main > .step.on textarea").fill('print("' + "x" * 160 + '")\nprint(1)')
    await pg.wait_for_timeout(150)
    check(f"{tag} editor: baris panjang tidak melebarkan halaman", not await overflow(pg))
    # lab 2 kolom di layar lebar
    await pg.evaluate("window.__p01.go('lab')"); await pg.wait_for_timeout(330)
    if W >= 1100:
        cols = await pg.evaluate("(() => { const c = document.querySelector('main > .step.on > .ctx').getBoundingClientRect(), p = document.querySelector('main > .step.on > .pane').getBoundingClientRect(); return [c.right <= p.left + 1, c.top, p.top]; })()")
        check(f"{tag} lab: soal kiri, editor kanan", cols[0], str(cols))
    await pg.screenshot(path=str(OUT / f"latihan-kuis-lab-{tag}.png"))

    # mode daftar
    if narrow:
        await pg.locator("#menu-btn").click(); await pg.wait_for_timeout(100)
    await pg.locator('#mode-sw [data-mode="daftar"]').click(); await pg.wait_for_timeout(400)
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.wait_for_timeout(100)
    check(f"{tag} daftar: tanpa overflow", not await overflow(pg))
    ws = await pg.evaluate("(() => { const m = document.querySelector('.shell').getBoundingClientRect(); return [m.width, document.documentElement.clientWidth]; })()")
    check(f"{tag} daftar: kerangka memakai lebar layar (>= 90%)", ws[0] >= ws[1] * 0.9, str(ws))
    await pg.screenshot(path=str(OUT / f"latihan-daftar-atas-{tag}.png"))
    bad = []
    for sel in ("#part-1", "#part-3", "#part-5", "#part-6", "#part-7", "#penutup"):
        await pg.evaluate(f"document.querySelector('{sel}').scrollIntoView()"); await pg.wait_for_timeout(60)
        if await overflow(pg): bad.append(sel)
    check(f"{tag} daftar: tanpa overflow di semua bagian", not bad, str(bad))
    check(f"{tag} console bersih", not errs, str(errs[:3]))
    await ctx.close()

async def kelas(b, eng, W, H):
    tag = f"{eng}-{W}x{H}"
    touch = W < 1100
    ctx = await b.new_context(viewport={"width": W, "height": H}, has_touch=touch, is_mobile=touch and eng == "chromium" and W < 800)
    pg = await ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto((ROOT / "kelas.html").as_uri()); await pg.wait_for_timeout(600)
    await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(900)
    check(f"kelas {tag}: tanpa overflow horizontal", not await overflow(pg))
    portrait = H > W
    r = await pg.evaluate("""() => { const e = document.querySelector('.stage-area').getBoundingClientRect(), s = document.querySelector('.stage').getBoundingClientRect();
       return {vw: document.documentElement.clientWidth, vh: innerHeight, aw: e.width, ah: e.height, sw: s.width, sh: s.height}; }""")
    if portrait:
        check(f"kelas {tag}: panggung selebar layar", abs(r["sw"] - r["vw"]) <= 2, str(r))
    else:
        fill = max(r["sw"] / r["vw"], r["sh"] / r["ah"])
        check(f"kelas {tag}: panggung memenuhi lebar atau tinggi area (letterbox 1 sisi)", fill >= 0.985, str(r))
    n = await pg.evaluate("[...document.querySelectorAll('.touchnav')].length")
    if touch:
        check(f"kelas {tag}: tombol sentuh ‹ › ada", n == 1)
        bt = await pg.evaluate("[...document.querySelectorAll('.tn-b')].map(e => { const r = e.getBoundingClientRect(); return [r.width, r.height]; })")
        check(f"kelas {tag}: tombol sentuh >= 44px", bt and all(w >= 44 and h >= 44 for w, h in bt), str(bt))
        await pg.locator(".tn-b.primary").tap(); await pg.wait_for_timeout(250)
        check(f"kelas {tag}: tombol › pindah halaman", await pg.evaluate("window.__kelas.page()") == 1)
        # geser kiri = berikutnya
        has_touch_api = await pg.evaluate("typeof Touch === 'function' && (() => { try { new Touch({identifier: 1, target: document.body}); return true; } catch (e) { return false; } })()")
        if not has_touch_api:
            print(f"SKIP kelas {tag}: swipe sintetis (Touch tidak ada di {eng})")
        else:
          for _ in range(8):  # halaman bertahap: tiap geser = satu poin, baru pindah halaman
            if await pg.evaluate("window.__kelas.page()") == 2: break
            await pg.evaluate("""() => { const v = document.querySelector('.viewport'); const mk = (t, x, y) => new Touch({identifier: 1, target: v, clientX: x, clientY: y});
            const w = innerWidth;
            v.dispatchEvent(new TouchEvent('touchstart', {touches: [mk(0, w * .8, 200)], bubbles: true}));
            v.dispatchEvent(new TouchEvent('touchend', {changedTouches: [mk(0, w * .2, 205)], touches: [], bubbles: true})); }""")
            await pg.wait_for_timeout(250)
          check(f"kelas {tag}: geser kiri pindah ke halaman berikutnya", await pg.evaluate("window.__kelas.page()") == 2)
    # satu halaman animasi (flowchart)
    pages = await pg.evaluate("window.__kelas.pages")
    fc = next(i for i, p in enumerate(pages) if p.get("anim") == "flowchart")
    await pg.evaluate(f"window.__kelas.goto({fc})"); await pg.wait_for_timeout(500)
    for _ in range(3):
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(350)
    await pg.wait_for_timeout(800)
    check(f"kelas {tag}: halaman animasi tanpa overflow", not await overflow(pg))
    await pg.screenshot(path=str(OUT / f"kelas-animasi-{tag}.png"))
    check(f"kelas {tag}: tanpa error JS", not errs, str(errs[:3]))
    await ctx.close()

async def main():
    URL = salinan().as_uri()
    async with async_playwright() as p:
        for eng in ("chromium", "webkit"):
            try:
                b = await getattr(p, eng).launch()
            except Exception as e:
                print(f"SKIP {eng}: {e}"); continue
            print(f"=== {eng} ===")
            for W, H in SIZES:
                await latihan(b, eng, W, H, URL)
                await kelas(b, eng, W, H)
            await b.close()
    n = len(R); ok = sum(R)
    print(f"\n== {ok}/{n} PASS ==")
    sys.exit(0 if ok == n else 1)

asyncio.run(main())
