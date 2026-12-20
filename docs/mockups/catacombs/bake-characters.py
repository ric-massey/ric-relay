"""Writes characters.html from characters.src.html (the page and everybody from above), closeups.js (their faces).
The table on card 9 from your own chair is a future mockup with its own bake, bake-table.py.

    python docs/mockups/catacombs/bake-characters.py
    python docs/mockups/catacombs/bake-characters.py --only 55     draw only 55, re-sign the rest

The close-ups are traced in WebGL. Building those programs takes the better part of a minute the first time, which is
no use to a jump scare, so every frame is drawn once here, in headless Edge, and saved as a picture. The page only
copies. closeups.json keeps the pictures, and one is only drawn again when its own shape or the drawing has changed.
Needs Edge (Windows) or Chrome (Mac) and Pillow to bake; the page needs nothing. characters.html is GENERATED: edit the others."""
import base64, hashlib, io, json, pathlib, re, subprocess, tempfile
from PIL import Image

here = pathlib.Path(__file__).resolve().parent
import sys
# Edge on Windows, where it was first baked; Chrome on a Mac (2026-12-16, the third man was baked on Ric's Mac)
EDGE, ANGLE = ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "metal") if sys.platform == "darwin" else (r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", "d3d11")
SHAPES = [[190, 404], [320, 190], [410, 190]]  # a phone upright, a computer, a phone on its side
COLS, FPS = 6, 15
eng = (here / "closeups.js").read_text(encoding="utf8")
store = here / "closeups.json"
kept = json.loads(store.read_text(encoding="utf8")) if store.exists() else {}
JS = """
try{const n=@N,SH=@S,d=SCARES[n].dur,T=[0,1/60,2/60,IN];for(let t=IN+1/@F;t<d;t+=1/@F)T.push(t);
const blank=document.createElement('canvas');blank.width=blank.height=4;const cv=setup(blank),p0=pose;pose=(n,t)=>({...p0(n,t),sx:0,sy:0,out:0});
const r=SH.map(([w,h])=>{const c=document.createElement('canvas');c.width=w*@C;c.height=h*Math.ceil(T.length/@C);const x=c.getContext('2d');T.forEach((t,i)=>{drawScare(n,t,w,h);x.drawImage(cv,(i%@C)*w,Math.floor(i/@C)*h)});return c.toDataURL('image/png').slice(22)});
document.body.innerHTML='<pre id=o>'+JSON.stringify({d,t:T.map(t=>+t.toFixed(4)),s:r})+'</pre>'}catch(e){document.body.innerHTML='<pre id=o>ERR '+e.message+'</pre>'}
"""
a, b = eng.index("const SCARES = {"), eng.index("/* How each of them comes")
parts = {m[1]: m[0] for m in re.finditer(r"\n  (\d+): \{ name:.*?` \}", eng[a:b], re.S)}
shared = eng[:a] + eng[b:] + JS + str(SHAPES) + str(FPS)
# --only 55 [56 ...]: draw just those, and re-sign the rest as they are. For a change to the shared code that cannot move
# anybody else's frames, such as adding a new close-up's line to `key` (2026-12-16); otherwise bake them all.
ONLY = set(sys.argv[sys.argv.index("--only") + 1:]) if "--only" in sys.argv else set()
out = {}
for n, part in parts.items():
    sig = hashlib.sha1((shared + part).encode()).hexdigest()
    if ONLY and n not in ONLY and n in kept:
        kept[n]["sig"] = sig  # --only: a shared change that leaves this one's frames as they were (a new entry in `key`)
    elif kept.get(n, {}).get("sig") != sig:
        js = JS.replace("@N", n).replace("@S", json.dumps(SHAPES)).replace("@F", str(FPS)).replace("@C", str(COLS))
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            f = pathlib.Path(tmp) / "bake.html"
            f.write_text("<body><script>" + eng + js + "</script></body>", encoding="utf8")
            dom = subprocess.run([EDGE, "--headless=new", "--use-angle=" + ANGLE, "--user-data-dir=" + str(pathlib.Path(tmp) / "prof"), "--timeout=200000", "--dump-dom", f.as_uri()], capture_output=True, timeout=400).stdout.decode("utf8", "replace")
        m = re.search(r'<pre id="o">(.*?)</pre>', dom, re.S)
        if not m or m[1].startswith("ERR"):
            raise SystemExit(f"{n}: {m and m[1][:300]}")
        d, sheets = json.loads(m[1]), []
        for s in d["s"]:
            o = io.BytesIO()
            Image.open(io.BytesIO(base64.b64decode(s))).convert("RGB").save(o, "WEBP", lossless=True, quality=100, method=6)
            sheets.append(base64.b64encode(o.getvalue()).decode())
        kept[n] = {"sig": sig, "d": d["d"], "t": d["t"], "s": sheets}
        store.write_text(json.dumps(kept), encoding="utf8")
        print("baked", n, len(d["t"]), "frames", round(sum(map(len, sheets)) * .75 / 1024), "KB", flush=True)
    out[n] = {k: kept[n][k] for k in "dts"}
    drawn = [here / f"drawn/{n}-{k}.webp" for k in range(3)]  # made from Ric's own picture (catacombs/tools/drawn-closeup.py): the card shows what the game plays
    if all(f.exists() for f in drawn):
        out[n] = json.loads((here / "drawn/meta.json").read_text(encoding="utf8"))[n]
        out[n]["s"] = [base64.b64encode(f.read_bytes()).decode() for f in drawn]
store.write_text(json.dumps(kept), encoding="utf8")
html = (here / "characters.src.html").read_text(encoding="utf8")
assert html.count("/*BAKED*/") == 1
html = html.replace("/*BAKED*/", "const SHAPES=" + json.dumps(SHAPES) + ",COLS=" + str(COLS) + ",SHEETS=" + json.dumps(out) + ";")
(here / "characters.html").write_text(html.replace("<html", "<!-- GENERATED by bake-characters.py from characters.src.html -->\n<html", 1), encoding="utf8", newline="\n")
print(len(out), "close-ups, page", round(len(html) / 1048576, 1), "MB")
