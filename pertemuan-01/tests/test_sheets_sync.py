"""Uji pengiriman latihan.html ke Google Sheets memakai server tiruan lokal.

Server http kecil mencatat setiap POST (pengganti Web App Apps Script). latihan.html disalin ke folder
sementara dengan SHEETS_URL diarahkan ke server itu. Diperiksa: payload tiap event, antrean saat offline
lalu terkirim saat online, antrean bertahan setelah reload, ganti nama -> participant_id baru, event selesai,
dan payload yang diterima lolos validasi sheets/Code.gs (Node).
Jalankan: python3 tests/test_sheets_sync.py
"""
import asyncio, json, re, shutil, subprocess, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.async_api import async_playwright
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from _salinan import salinan

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "screenshots"
R = []
def check(name, cond, info=""):
    R.append((bool(cond), name, info))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))

LOG = {"posts": [], "options": 0, "gets": 0}
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_OPTIONS(self):
        LOG["options"] += 1; self.send_response(204); self.end_headers()
    def do_GET(self):
        LOG["gets"] += 1; self._ok({"status": "ok"})
    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(n).decode("utf-8")
        LOG["posts"].append({"ctype": self.headers.get("Content-Type", ""), "size": n, "raw": raw, "body": json.loads(raw)})
        self._ok({"ok": True})
    def _ok(self, obj):
        b = json.dumps(obj).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)

def events():
    return [e for p in LOG["posts"] for e in p["body"]["events"]]

async def wait_events(pg, pred, timeout=15):
    for _ in range(int(timeout * 10)):
        if pred(events()): return True
        await pg.wait_for_timeout(100)
    return False

async def enter(pg, nama, kode="", mode="daftar"):
    await pg.fill("#f-nama", nama); await pg.fill("#f-kode", kode)
    await pg.locator("#id-form button[type=submit]").click()
    await pg.wait_for_selector("#pick:not([hidden])")
    await pg.locator(f'#pick [data-mode="{mode}"]').click()
    await pg.wait_for_selector("#mode-sw:not([hidden])")

async def main():
    srv = ThreadingHTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{srv.server_address[1]}/exec"
    page = salinan(url); tmp = page.parent
    page_url = page.as_uri()

    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1280, "height": 800})
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto(page_url); await pg.wait_for_timeout(300)
        check("sebelum nama diisi: tidak ada kiriman", not LOG["posts"])

        # ---------- buka sesi ----------
        await enter(pg, "Rina Uji", "spi-hny-a")
        ok = await wait_events(pg, lambda es: any(e["jenis"] == "buka_sesi" for e in es))
        check("event buka_sesi terkirim", ok)
        pid1 = (await pg.evaluate("window.__p01.peserta()"))["participant_id"]
        e = next(e for e in events() if e["jenis"] == "buka_sesi")
        check("buka_sesi: identitas lengkap", e["participant_id"] == pid1 and e["nama"] == "Rina Uji" and e["kode_kelas"] == "SPI-HNY-A" and e["pertemuan"] == "01", json.dumps(e)[:300])
        check("buka_sesi: ringkasan nol", e["ringkasan"]["soal_dijawab"] == 0 and e["ringkasan"]["skor"] == 0 and e["ringkasan"]["skor_maks"] > 0, str(e["ringkasan"]))
        await pg.wait_for_function("document.querySelector('#sync').dataset.s === 'ok'", timeout=10000)
        check("indikator 'Tersimpan' setelah terkirim", await pg.inner_text("#sync") == "Tersimpan")
        await pg.screenshot(path=str(SHOTS / "latihan-1280-tersimpan.png"), clip={"x": 0, "y": 0, "width": 1280, "height": 400})
        p0 = LOG["posts"][0]
        check("POST memakai Content-Type text/plain", p0["ctype"].startswith("text/plain"), p0["ctype"])

        # ---------- periksa: MCQ ----------
        await pg.locator('[data-w="p1-predict"] .opt[data-i="1"]').click()
        await wait_events(pg, lambda es: any(e["id_soal"] == "p1-predict" for e in es))
        e = [e for e in events() if e["id_soal"] == "p1-predict"][-1]
        check("mcq: periksa, bagian 1, benar False, percobaan 1", e["jenis"] == "periksa" and e["bagian"] == "1" and e["benar"] is False and e["percobaan_ke"] == 1, json.dumps(e)[:300])
        check("mcq: jawaban berisi teks pilihan", e["jawaban"] == "B. Ulang (Retry)", e["jawaban"])
        check("mcq: ringkasan soal_dijawab 1, skor 0", e["ringkasan"]["soal_dijawab"] == 1 and e["ringkasan"]["skor"] == 0)

        # ---------- periksa: rows dua kali ----------
        w = pg.locator('[data-w="p2-test"]')
        await w.locator('.seg[data-i="0"][data-v="Retry"]').click(); await w.locator('.seg[data-i="1"][data-v="Retry"]').click(); await w.locator('.seg[data-i="2"][data-v="Pass"]').click()
        await w.locator(".chk").click()
        await w.locator('.seg[data-i="1"][data-v="Pass"]').click(); await w.locator(".chk").click()
        await wait_events(pg, lambda es: len([e for e in es if e["id_soal"] == "p2-test"]) >= 2)
        es = [e for e in events() if e["id_soal"] == "p2-test"]
        check("rows: dua percobaan tercatat (1 salah, 2 benar)", [(e["percobaan_ke"], e["benar"]) for e in es] == [(1, False), (2, True)], str([(e["percobaan_ke"], e["benar"]) for e in es]))
        check("rows: jawaban per baris", "Skor 75 = Pass" in es[-1]["jawaban"], es[-1]["jawaban"])
        check("skor naik di ringkasan (hanya untuk mentor)", es[-1]["ringkasan"]["skor"] == 3, str(es[-1]["ringkasan"]))

        # ---------- lab: periksa, petunjuk, lihat jawaban ----------
        lab = pg.locator('[data-w="lab"]')
        await lab.locator(".grade").click()
        await wait_events(pg, lambda es: any(e["id_soal"] == "lab" and e["jenis"] == "periksa" for e in es), 120)
        e = [e for e in events() if e["id_soal"] == "lab"][-1]
        check("lab diperiksa: event periksa, kode terkirim", e["jenis"] == "periksa" and e["benar"] is False and "name = \"Andi\"" in e["jawaban"] and e["bagian"] == "6", json.dumps(e)[:300])
        await lab.locator(".hint").click()
        await wait_events(pg, lambda es: any(e["jenis"] == "petunjuk" for e in es))
        e = [e for e in events() if e["jenis"] == "petunjuk"][-1]
        check("petunjuk: pakai_petunjuk True", e["id_soal"] == "lab" and e["pakai_petunjuk"] is True and e["benar"] is None)
        await lab.locator(".ans").click()
        await wait_events(pg, lambda es: any(e["jenis"] == "lihat_jawaban" for e in es))
        e = [e for e in events() if e["jenis"] == "lihat_jawaban"][-1]
        check("lihat jawaban: lihat_contoh_jawaban True", e["id_soal"] == "lab" and e["lihat_contoh_jawaban"] is True)

        # ---------- offline: antrean ----------
        n_before = len(events())
        await ctx.set_offline(True)
        await pg.locator('[data-w="p1-info"] .opt[data-i="0"]').click()
        await pg.locator('[data-w="p1-goal"] .opt[data-i="0"]').click()
        await pg.wait_for_function("document.querySelector('#sync').dataset.s === 'wait'", timeout=15000)
        check("offline: indikator 'Menunggu koneksi'", await pg.inner_text("#sync") == "Menunggu koneksi")
        await pg.screenshot(path=str(SHOTS / "latihan-1280-menunggu-koneksi.png"), clip={"x": 0, "y": 0, "width": 1280, "height": 400})
        q = await pg.evaluate("window.__p01.antrean().length")
        check("offline: 2 event menunggu di antrean localStorage", q == 2 and len(events()) == n_before, f"antrean={q} terkirim={len(events()) - n_before}")
        await pg.reload(); await pg.wait_for_timeout(500)
        q = await pg.evaluate("window.__p01.antrean().length")
        check("offline + reload: antrean bertahan (2 + buka_sesi)", q == 3, str(q))
        await ctx.set_offline(False)
        ok = await wait_events(pg, lambda es: {"p1-info", "p1-goal"} <= {e["id_soal"] for e in es}, 20)
        await pg.wait_for_timeout(300)
        check("online lagi: antrean terkirim otomatis", ok and await pg.evaluate("window.__p01.antrean().length") == 0)
        check("online lagi: indikator 'Tersimpan'", await pg.inner_text("#sync") == "Tersimpan")
        eids = [e["eid"] for e in events()]
        check("tidak ada event terkirim ganda", len(eids) == len(set(eids)), f"{len(eids)} vs {len(set(eids))}")
        seqs = [e["seq"] for e in events() if e["participant_id"] == pid1]
        check("seq naik berurutan tanpa celah", sorted(seqs) == list(range(1, len(seqs) + 1)), str(sorted(seqs)))

        # ---------- event selesai ----------
        # Tandai semua soal kecuali satu sudah dicoba lewat state, lalu jawab yang terakhir di UI.
        await pg.evaluate("""() => { const st = window.__p01.state(); for (const w of window.__p01.W) { if (w.id === 't5') continue; const s = st.items[w.id] || (st.items[w.id] = {}); s.attempts = s.attempts || 1; }
            localStorage.setItem('spi-p01-progress-v1', JSON.stringify(st)); }""")
        await pg.reload(); await pg.wait_for_timeout(500)
        check("TOC: bagian 7 belum tercentang sebelum t5", await pg.locator('.toc a[href="#part-7"] .ck.on').count() == 0)
        await pg.locator('[data-w="t5"] .opt[data-i="0"]').click()
        ok = await wait_events(pg, lambda es: any(e["jenis"] == "selesai" for e in es))
        sel = [e for e in events() if e["jenis"] == "selesai"]
        check("event selesai terkirim sekali dengan ringkasan selesai=True", ok and len(sel) == 1 and sel[0]["ringkasan"]["selesai"] is True, str(len(sel)))
        await pg.locator('[data-w="t4"] .opt[data-i="0"]').click(); await pg.wait_for_timeout(1500)
        check("selesai tidak dikirim ulang", len([e for e in events() if e["jenis"] == "selesai"]) == 1)
        closing = await pg.inner_text("#closing")
        check("penutup: apresiasi tanpa angka", "Semua bagian sudah kamu kerjakan, Rina" in closing and not re.search(r"\d", closing), closing)
        body = await pg.evaluate("document.body.innerText")
        found = re.findall(r"\b\d+\s*/\s*\d+\b|\bpoin\b|\d+\s*%", body, re.I)
        check("tidak ada angka skor di DOM yang terlihat", not found, str(found))
        await pg.locator("#penutup").scroll_into_view_if_needed(); await pg.wait_for_timeout(200)
        await pg.screenshot(path=str(SHOTS / "latihan-1280-penutup-tersimpan.png"))

        # ---------- ganti nama ----------
        await pg.locator("#who-x").click()
        await pg.wait_for_selector("#gate:not([hidden])")
        check("ganti nama: kembali ke layar nama, progres lokal kosong", await pg.evaluate("Object.values(window.__p01.state().items).filter(s => s.attempts || s.choice != null || s.crit || s.ran || s.checked).length") == 0)
        await enter(pg, "Rina Uji")
        pid2 = (await pg.evaluate("window.__p01.peserta()"))["participant_id"]
        check("ganti nama (nama sama): participant_id baru", pid2 != pid1)
        ok = await wait_events(pg, lambda es: any(e["participant_id"] == pid2 and e["jenis"] == "buka_sesi" for e in es))
        e2 = [e for e in events() if e["participant_id"] == pid2]
        check("sesi baru: buka_sesi dengan id baru, seq mulai 1, tanpa kode kelas", ok and e2[0]["seq"] == 1 and e2[0]["kode_kelas"] == "", json.dumps(e2[0])[:200] if e2 else "")
        check("TOC sesi baru: belum ada centang", await pg.locator(".toc .ck.on").count() == 0)

        # ---------- batas ukuran ----------
        big = "x = 1\n" * 3000
        # fill() Playwright sangat lambat untuk teks ribuan baris; isi langsung lalu picu event input seperti mengetik/tempel.
        await pg.evaluate("big => { const ta = document.querySelector('[data-w=x1] textarea'); ta.value = big; ta.dispatchEvent(new Event('input')); }", big)
        await pg.locator('[data-w="x1"] .grade').click()
        await wait_events(pg, lambda es: any(e["id_soal"] == "x1" and e["participant_id"] == pid2 for e in es), 120)
        e = [e for e in events() if e["id_soal"] == "x1"][-1]
        check("jawaban panjang dipotong 5000 karakter di klien", len(e["jawaban"]) == 5000, str(len(e["jawaban"])))
        check("setiap POST < 50 KB", max(p["size"] for p in LOG["posts"]) < 50 * 1024, str(max(p["size"] for p in LOG["posts"])))
        check("tanpa preflight OPTIONS (no-cors + text/plain)", LOG["options"] == 0)
        check("tidak ada pageerror", not errs, str(errs))
        await b.close()
    srv.shutdown()

    # ---------- payload asli lolos validasi Code.gs ----------
    dump = tmp / "posts.json"
    dump.write_text(json.dumps([p["raw"] for p in LOG["posts"]]), encoding="utf-8")
    js = r"""
const fs = require('fs'), vm = require('vm');
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(process.argv[1], 'utf8'), ctx);
const posts = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
let n = 0, bad = [];
for (const raw of posts) { const r = ctx.parseKiriman(raw, ''); if (!r.ok) bad.push(r.error); else { n += r.events.length; bad.push(...r.ditolak); } }
console.log(JSON.stringify({n, bad}));
"""
    out = subprocess.run(["node", "-e", js, str(ROOT / "sheets/Code.gs"), str(dump)], capture_output=True, text=True)
    res = json.loads(out.stdout or "{}")
    check("semua event yang dikirim lolos validasi Code.gs", res.get("n") == len(events()) and not res.get("bad"), out.stdout + out.stderr)
    jenis = sorted({e["jenis"] for e in events()})
    print("jenis event terkirim:", jenis, "| total event:", len(events()), "| POST:", len(LOG["posts"]))
    shutil.rmtree(tmp, ignore_errors=True)

    bad = [r for r in R if not r[0]]
    print(f"\n== {len(R) - len(bad)}/{len(R)} PASS ==")
    for r in bad: print("FAIL:", r[1], r[2])

asyncio.run(main())
