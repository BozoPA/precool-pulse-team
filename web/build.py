"""Pack the web demo into one file: page.html + model.js + app.js + the measured orange data. Run: python web/build.py"""
import base64
import csv
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = next(p for p in (HERE.parent / "benchmark_data" / "lab_fac_pulp_10min.csv", HERE.parent / "work/repo/benchmark_data/lab_fac_pulp_10min.csv") if p.exists())
rows = [[float(x) for x in r] for r in list(csv.reader(DATA.open()))[2:] if r]
fonts = "".join(f"@font-face{{font-family:Mulish;font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{base64.b64encode(f.read_bytes()).decode()}) format('woff2')}}"
                for w in (500, 600, 700, 800) if (f := HERE / "fonts" / f"mulish-{w}.woff2").exists())
page = (HERE / "page.html").read_text(encoding="utf-8")
for mark, text in (("/*FONTS*/", fonts), ("/*MODEL*/", (HERE / "model.js").read_text(encoding="utf-8")),
                   ("/*DATA*/", json.dumps(rows, separators=(",", ":"))), ("/*APP*/", (HERE / "app.js").read_text(encoding="utf-8"))):
    assert page.count(mark) == 1, mark
    page = page.replace(mark, text)
(HERE / "index.html").write_text(page, encoding="utf-8")
print(f"index.html: {len(page.encode()) / 1000:.0f} kB")
