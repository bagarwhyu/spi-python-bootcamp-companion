"""Uji revisi animasi + syntax highlighting kelas.html (P01)."""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
ROOT = Path(__file__).resolve().parent.parent
URL = (ROOT / "kelas.html").as_uri()
SHOTS = ROOT / "screenshots" / "anim"
R = []
def check(name, cond, info=""):
    R.append(bool(cond)); print(("PASS " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))

async def to_anim(pg, aid):
    pages = await pg.evaluate("window.__kelas.pages")
    await pg.evaluate(f"window.__kelas.goto({[x.get('anim') for x in pages].index(aid)})"); await pg.wait_for_timeout(400)
async def step(pg):
    await pg.keyboard.press("ArrowRight")
    await pg.wait_for_function("(()=>{const a=window.__kelas.anim();return !a.playing})()", timeout=20000); await pg.wait_for_timeout(150)
async def frame_at(pg, n):  # seek lewat controller: tekan langkah sampai frame >= n lalu baca DOM
    pass

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await (await b.new_context(viewport={"width": 1920, "height": 1080})).new_page()
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(1200)
        pages = await pg.evaluate("window.__kelas.pages"); refs = [x["ref"] for x in pages]

        # --- syntax highlighting: S15 blok statis
        await pg.evaluate(f"window.__kelas.goto({refs.index('S15')})"); await pg.wait_for_timeout(500)
        for _ in range(3): pass
        # breakdown S15 (InterpreterReader): baris kode ber-highlight dari awal (catatan baru muncul saat dibaca)
        cls = await pg.evaluate("""() => { const pre = document.querySelector('[data-id="s15"]'); const o = {}; pre.querySelectorAll('li code span').forEach(s => o[s.className] = (o[s.className]||0)+1); return {o, text: [...pre.querySelectorAll('li code')].map(l => l.textContent).join('\\n')}; }""")
        check("S15 breakdown: ada token kw/fn/str/num/var", all(k in cls["o"] for k in ["tok-kw", "tok-fn", "tok-str", "tok-num", "tok-var"]), str(cls["o"]))
        check("S15 breakdown: teks utuh setelah highlight", cls["text"] == 'age = 17\nheight = 158.5\nname = "Andi"\nis_active = True\nprint(type(age))\nprint(type(height))\nprint(type(name))\nprint(type(is_active))')
        cols = await pg.evaluate("""() => { const q = c => { const e = document.querySelector('[data-id="s15"] li code .'+c); return e && getComputedStyle(e).color; }; return [q('tok-kw'), q('tok-str'), q('tok-num')]; }""")
        check("S15: warna token berbeda satu sama lain", len(set(cols)) == 3, str(cols))
        await pg.mouse.move(5, 5); await pg.screenshot(path=str(SHOTS / "kode-s15-highlight.png"))

        # --- live demo S13 / S16: overlay sejajar textarea
        for ref in ["S13", "S16"]:
            await pg.evaluate(f"window.__kelas.goto({refs.index(ref)})"); await pg.wait_for_timeout(500)
            r = await pg.evaluate("""() => { const ov = document.querySelector('.code-ov'), ta = document.querySelector('.code-ta');
              const a = ov.getBoundingClientRect(), b = ta.getBoundingClientRect(); const cs = getComputedStyle(ov), ct = getComputedStyle(ta);
              return {dx: Math.abs(a.left-b.left), dy: Math.abs(a.top-b.top), dw: Math.abs(a.width-b.width), dh: Math.abs(a.height-b.height),
                font: cs.fontFamily === ct.fontFamily && cs.fontSize === ct.fontSize && cs.lineHeight === ct.lineHeight && cs.padding === ct.padding,
                same: ov.textContent === ta.value, kw: ov.querySelectorAll('.tok-fn').length, str: ov.querySelectorAll('.tok-str').length, taColor: ct.color}; }""")
            check(f"{ref} demo: overlay sejajar textarea (posisi, ukuran, font)", r["dx"] < 1 and r["dy"] < 1 and r["dw"] < 1 and r["dh"] < 1 and r["font"], str(r))
            check(f"{ref} demo: teks overlay = isi textarea, ada token fn dan str", r["same"] and r["kw"] > 0 and r["str"] > 0, str(r))
            check(f"{ref} demo: teks textarea transparan (caret saja)", r["taColor"] in ("rgba(0, 0, 0, 0)", "transparent"), r["taColor"])
            await pg.click('.code-ta'); await pg.keyboard.press("End"); await pg.keyboard.type("  # coba")
            cmt = await pg.evaluate("document.querySelectorAll('.code-ov .tok-cmt').length")
            check(f"{ref} demo: ketik komentar -> token komentar muncul live", cmt >= 1)
            await pg.mouse.move(5, 5); await pg.screenshot(path=str(SHOTS / f"kode-{ref.lower()}-demo-highlight.png"))

        # --- Komentar (7 langkah = 7 baris): komentar -> kartu ghost putus-putus "dilewati Python"; kode -> memori/layar
        await to_anim(pg, "komentar")
        await step(pg)
        d = await pg.evaluate("""() => ({skip: document.querySelector('[data-skip="1"]') !== null, chip: document.querySelector('[data-skip] [data-name=opchip]')?.textContent || document.querySelector('[data-skip]')?.textContent,
          ghost: document.querySelector('[data-name=ghost]')?.textContent, ghostBorder: getComputedStyle(document.querySelector('[data-name=ghost]')).borderStyle,
          skipped: document.querySelector('[data-name=count-skipped]').textContent, run: document.querySelector('[data-name=count-run]').textContent})""")
        check("komentar langkah1: baris komentar -> kartu ghost 'dilewati Python' bergaris putus-putus", d["skip"] and "dilewati" in d["ghost"].lower() and "dashed" in d["ghostBorder"], str(d))
        check("komentar langkah1: pil baris aktif memuat komentar, counter 'dilewati' naik, 'dijalankan' masih 0", "Store the student" in d["chip"] and d["skipped"].endswith("1") and d["run"].endswith("0"), str(d))
        for _ in range(6): await step(pg)
        d = await pg.evaluate("""() => ({skipped: document.querySelector('[data-name=count-skipped]').textContent, run: document.querySelector('[data-name=count-run]').textContent,
          msg: document.querySelector('[data-name=var-message]')?.textContent, closed: document.querySelector('[data-name=var-message]')?.dataset.closed,
          out: [...document.querySelectorAll('.anim-frame [data-out]')].map(e => e.dataset.out), memBorder: document.querySelector('[data-name=var-message] > div:nth-child(2)') && getComputedStyle(document.querySelector('[data-name=var-message] > div:nth-child(2)')).borderStyle})""")
        check("komentar akhir: 2 komentar dilewati, 4 perintah dijalankan", d["skipped"].endswith("2") and d["run"].endswith("4"), str(d))
        check("komentar akhir: string tiga kutip utuh di variabel message (2 baris), tertutup, tanda kutip tidak tampil", d["closed"] == "1" and "Welcome to Python." in d["msg"] and "Let us learn together." in d["msg"] and '"""' not in d["msg"].replace('""" membuka', "").replace("string selesai", "") and "solid" in d["memBorder"], str(d))
        check("komentar akhir: layar menampilkan 85 + dua baris string", d["out"] == ["85", "Welcome to Python.", "Let us learn together."], str(d["out"]))

        # --- Print85 (6 langkah = 6 baris): lensa tipe str vs int, 85 + 15 = 100, "85" + 15 -> gembok + TypeError
        await to_anim(pg, "print85")
        for _ in range(4): await step(pg)
        l = await pg.evaluate("[document.querySelector('[data-name=lens-str] svg') !== null, document.querySelector('[data-name=lens-int] svg') !== null, document.querySelector('[data-name=lens-str]').textContent, document.querySelector('[data-name=lens-int]').textContent]")
        check("print85 langkah 4: lensa str (ikon kutip, 'teks') vs int (ikon angka, 'angka')", l[0] and l[1] and "teks" in l[2] and "angka" in l[3], str(l))
        for _ in range(2): await step(pg)
        t = await pg.evaluate("[document.querySelector('[data-name=toast]')?.textContent, document.querySelector('[data-name=sum-ok]')?.textContent, document.querySelectorAll('.anim-frame svg path[stroke-linecap=round]').length]")
        check("print85 langkah 6: toast TypeError + hasil 100 + gembok", t[0] and "TypeError" in t[0] and t[1] == "100" and t[2] >= 1, str(t))

        # --- Pola: garis batas 75 dan zona
        await to_anim(pg, "pola"); await step(pg)
        z = await pg.evaluate("[!!document.querySelector('[data-name=zone-pass]'), !!document.querySelector('[data-name=zone-retry]'), document.querySelector('[data-name=threshold]').getBoundingClientRect().width > 100]")
        check("pola: zona pass/retry + garis batas 75 tergambar", all(z), str(z))

        # --- Dekomposisi: panah pipeline + Selesai
        await to_anim(pg, "dekomposisi")
        for _ in range(3): await step(pg)
        dk = await pg.evaluate("[document.querySelector('[data-name=done]').dataset.lit, document.querySelectorAll('.anim-frame svg path[stroke-dashoffset=\"0\"]').length]")
        check("dekomposisi: kotak 'Selesai' menyala + >=4 panah tergambar penuh", dk[0] == "1" and dk[1] >= 4, str(dk))

        # --- Abstraksi: kotak model
        await to_anim(pg, "abstraksi")
        for _ in range(3): await step(pg)
        m = await pg.evaluate("[document.querySelector('[data-name=model]').dataset.lit, ['Nama siswa','Skor','Aturan lulus/ulang (75)'].every(n => !!document.querySelector(`[data-name=\"attr-${n}\"]`)), !document.querySelector('[data-name=\"attr-Usia\"]')]")
        check("abstraksi: model berisi atribut disimpan; atribut dibuang hilang", m[0] == "1" and m[1] and m[2], str(m))

        # --- Variabel (5 langkah = 5 baris): kotak memori + panah dari kotak score ke layar saat print membaca
        await to_anim(pg, "variabel")
        for _ in range(3): await step(pg)
        ar = await pg.evaluate("document.querySelectorAll('.anim-frame svg path[stroke-dashoffset=\"0\"]').length")
        check("variabel langkah 3 (print): panah tergambar dari kotak memori ke layar", ar >= 1, str(ar))
        v = await pg.evaluate("[document.querySelector('[data-name=opchip]').textContent, document.querySelector('.anim-frame [data-out]').dataset.out]")
        check("variabel langkah 3: pil menunjukkan baris print, layar 'Score: 85'", "print" in v[0] and v[1] == "Score: 85", str(v))

        check("tanpa error JS", not errs, str(errs[:3]))
        await b.close()
    print(f"\n== {sum(R)}/{len(R)} PASS ==")
    raise SystemExit(0 if all(R) else 1)
asyncio.run(main())
