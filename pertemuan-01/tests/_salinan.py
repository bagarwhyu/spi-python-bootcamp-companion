"""Salinan latihan.html untuk uji, dengan SHEETS_URL diganti.

latihan.html di repo sudah berisi URL web app Google Sheets milik mentor. Uji otomatis tidak boleh
menulis ke Sheet itu, jadi setiap uji memuat salinan di folder sementara dengan SHEETS_URL kosong
(mode lokal) atau diarahkan ke server tiruan.
"""
import re
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
_URL_RE = re.compile(r"^const SHEETS_URL = '[^']*';$", re.M)


def salinan(sheets_url: str = "") -> Path:
    src = (ROOT / "latihan.html").read_text(encoding="utf-8")
    assert len(_URL_RE.findall(src)) == 1, "baris const SHEETS_URL tidak ditemukan tepat satu kali"
    out = _URL_RE.sub(lambda _m: f"const SHEETS_URL = '{sheets_url}';", src)
    scratch = Path.home() / ".hermes/cache/scratch"
    base = scratch if scratch.is_dir() else None
    d = Path(tempfile.mkdtemp(prefix="spi-latihan-", dir=str(base) if base else None))
    p = d / "latihan.html"
    p.write_text(out, encoding="utf-8")
    return p
