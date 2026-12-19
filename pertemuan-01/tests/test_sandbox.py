"""Uji Revisi 7: halaman jalan di iframe sandbox TANPA allow-same-origin (seperti Orca artifacts), tempat localStorage melempar SecurityError.

Pembungkus dan berkas disajikan lewat server lokal; iframe memakai sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads".
Diperiksa: console bersih, kelas.html merender slide 1 dan → pindah halaman, latihan.html: nama, jawab soal, event terkirim ke server tiruan,
muat ulang iframe + masuk ulang dengan nama yang sama = participant_id yang sama (n-...), kalimat mode memori tampil, tidak ada angka skor.
Mode normal (dengan localStorage) tetap memakai UUID. Tidak pernah menulis ke Google Sheets asli.
Jalankan: python3 tests/test_sandbox.py
"""
import asyncio, json, re, subprocess, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.async_api import async_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _salinan import salinan

ROOT = Path(__file__).resolve().parent.parent
R = []
def check(name, cond, info=""):
    R.append(bool(cond)); print(("PASS " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))

POSTS = []
FILES = {}
SB = "allow-scripts allow-forms allow-modals allow-popups allow-downloads"
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _send(self, body, ctype):
        self.send_response(200); self.send_header("Content-Type", ctype); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        n = self.path.split("?")[0]
        if n.startswith("/wrap/"):
            f = n[6:]; sb = "" if "normal" in self.path else f' sandbox="{SB}"'
            self._send(f'<!doctype html><body style="margin:0"><iframe id="f" src="/{f}"{sb} style="border:0;width:100vw;height:100vh"></iframe></body>'.encode(), "text/html; charset=utf-8")
        elif n.lstrip("/") in FILES: self._send(FILES[n.lstrip("/")], "text/html; charset=utf-8")
        else: self._send(b'{"ok":true}', "application/json")
    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0)); POSTS.append(json.loads(self.rfile.read(n).decode("utf-8")))
        self._send(b'{"ok":true}', "application/json")
def validasi_asli(posts):
    """Jalankan semua POST yang ditangkap lewat parseKiriman/validasiEvent dari sheets/Code.gs yang asli (Node)."""
    out = subprocess.run(["node", str(ROOT / "tests" / "validasi_code_gs.mjs")], input=json.dumps(posts), capture_output=True, text=True, check=True)
    return json.loads(out.stdout)
def events(): return [e for p in POSTS for e in p["events"]]

async def main():
    srv = ThreadingHTTPServer(("127.0.0.1", 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}"
    FILES["latihan.html"] = salinan(f"{base}/exec").read_bytes()
    FILES["kelas.html"] = (ROOT / "kelas.html").read_bytes()
    errs = []
    def watch(pg):
        pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") and "favicon" not in m.text else None)
        pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
        pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
    async with async_playwright() as p:
        for eng in ("chromium", "webkit"):
            b = await getattr(p, eng).launch(); print(f"=== {eng} ===")
            ctx = await b.new_context(viewport={"width": 1280, "height": 800}); pg = await ctx.new_page(); watch(pg)
            await pg.goto(f"{base}/wrap/kelas.html"); await pg.wait_for_timeout(1500)
            fr = pg.frame_locator("#f")
            blocked = await pg.frames[1].evaluate("(() => { try { localStorage.getItem('x'); return false; } catch (e) { return e.name; } })()")
            check(f"{eng} sandbox: localStorage memang terblokir ({blocked})", blocked == "SecurityError")
            check(f"{eng} kelas: slide 1 (sampul) tampil, tidak kosong", await fr.locator(".cover h1").count() == 1 and "Computational Thinking" in await fr.locator(".cover h1").inner_text())
            await fr.locator("body").click(position={"x": 5, "y": 5}); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(900)
            check(f"{eng} kelas: → pindah ke halaman 2", await fr.locator('[data-testid=num]').inner_text() == "02/20")
            await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(700); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(700)
            check(f"{eng} kelas: navigasi terus jalan (halaman 3)", (await fr.locator('[data-testid=num]').inner_text()) in ("02/20", "03/20"))
            await pg.reload(); await pg.wait_for_timeout(1500)
            check(f"{eng} kelas: reload = mulai dari halaman 1 tanpa error", await pg.frame_locator("#f").locator('[data-testid=num]').inner_text() == "01/20")
            check(f"{eng} kelas: console bersih", not errs, str(errs[:3])); errs.clear(); await ctx.close()

            # ---------- latihan ----------
            POSTS.clear()
            ctx = await b.new_context(viewport={"width": 1280, "height": 800}); pg = await ctx.new_page(); watch(pg)
            async def masuk(pg, nama):
                fr = pg.frame_locator("#f")
                await fr.locator("#f-nama").fill(nama); await fr.locator("#id-form button[type=submit]").click()
                await fr.locator("#pick:not([hidden])").wait_for(); await fr.locator('#pick [data-mode="kuis"]').click()
                await fr.locator("#mode-sw:not([hidden])").wait_for(); await pg.wait_for_timeout(300); return fr
            await pg.goto(f"{base}/wrap/latihan.html"); await pg.wait_for_timeout(800)
            fr = pg.frame_locator("#f")
            gt = await fr.locator("#gate-store").inner_text()
            check(f"{eng} latihan: kalimat mode memori tampil di layar nama", "tidak tersimpan setelah halaman dimuat ulang" in gt and "tetap terkirim ke mentor" in gt, gt)
            check("latihan: kalimat mode memori tanpa angka skor dan kata menakutkan", not re.search(r"\d|gagal|error|hilang|bahaya", gt, re.I), gt)
            fr = await masuk(pg, "  Rina   Uji ")
            check(f"{eng} latihan: kalimat mode memori tampil di sapaan", "tidak tersimpan setelah halaman dimuat ulang" not in await fr.locator("#cover-store").inner_text() and "dikirim ke mentor" in await fr.locator("#cover-store").inner_text())
            await pg.frames[1].evaluate("window.__p01.go('p1-info')"); await pg.wait_for_timeout(500)
            await fr.locator('[data-w="p1-info"] .opt[data-i="0"]').click(); await pg.wait_for_timeout(1500)
            ev = events(); pid1 = ev[0]["participant_id"] if ev else None
            check(f"{eng} latihan: event terkirim ke server tiruan ({len(ev)})", any(e["jenis"] == "periksa" and e["id_soal"] == "p1-info" for e in ev), str([e["jenis"] for e in ev]))
            check("latihan: participant_id mode memori berawalan n-", bool(pid1) and pid1.startswith("n-") and len(pid1) > 10, str(pid1))
            sync = await fr.locator("#sync").inner_text()
            check(f"{eng} latihan: indikator Tersimpan bekerja ('{sync}')", sync == "Tersimpan")
            check("latihan: header tidak bilang 'di browser ini' yang menyesatkan", "browser ini" not in await fr.locator("#sync").inner_text())
            await pg.reload(); await pg.wait_for_timeout(800)
            fr = pg.frame_locator("#f")
            check(f"{eng} latihan: setelah reload kembali ke layar nama (memori kosong)", await fr.locator("#f-nama").is_visible())
            await masuk(pg, "rina uji")
            await pg.wait_for_timeout(1500)
            pids = {e["participant_id"] for e in events()}
            check(f"{eng} latihan: nama sama (beda huruf besar/spasi) -> participant_id sama", len(pids) == 1, str(pids))
            await pg.reload(); await pg.wait_for_timeout(600)
            fr = pg.frame_locator("#f"); await fr.locator("#f-nama").fill("Budi Santoso"); await fr.locator("#id-form button[type=submit]").click(); await pg.wait_for_timeout(1500)
            check("latihan: nama lain -> participant_id lain", len({e["participant_id"] for e in events()}) == 2)
            v = validasi_asli(list(POSTS)); print("   Code.gs asli:", v)
            check(f"{eng} latihan: SEMUA event diterima validasi Code.gs asli ({v['diterima']}/{v['total']})", v["total"] > 0 and v["diterima"] == v["total"] and not v["ditolak"], str(v["ditolak"][:3]))
            check(f"{eng} latihan: console bersih di sandbox", not errs, str(errs[:3])); errs.clear(); await ctx.close()

            # ---------- mode normal tidak berubah ----------
            POSTS.clear()
            ctx = await b.new_context(viewport={"width": 1280, "height": 800}); pg = await ctx.new_page(); watch(pg)
            await pg.goto(f"{base}/latihan.html"); await pg.wait_for_timeout(500)
            check(f"{eng} normal: kalimat mode memori TIDAK tampil", "tidak tersimpan setelah" not in await pg.inner_text("#gate-store"))
            await pg.fill("#f-nama", "Rina Uji"); await pg.locator("#id-form button[type=submit]").click(); await pg.wait_for_selector("#pick:not([hidden])"); await pg.wait_for_timeout(1500)
            pid = events()[0]["participant_id"]
            v = validasi_asli(list(POSTS))
            check(f"{eng} normal: event diterima validasi Code.gs asli", v["total"] > 0 and v["diterima"] == v["total"], str(v))
            check(f"{eng} normal: participant_id tetap UUID", re.fullmatch(r"[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}", pid) is not None, pid)
            await pg.reload(); await pg.wait_for_timeout(500)
            check(f"{eng} normal: reload tetap masuk (tersimpan)", await pg.locator("#pick").is_visible())
            await ctx.close(); await b.close()
    n = len(R); ok = sum(R); print(f"\n== {ok}/{n} PASS =="); sys.exit(0 if ok == n else 1)
asyncio.run(main())
