"""A FUTURE MOCKUP: bakes table.js (the spiritists' table on card 9, from your own chair) into table.json, two views,
each in small separate jobs. Nothing loads the result yet; see projects/catacombs/README.md, "Later: the spiritists'
table in first person". Split off characters.html on 2026-12-01 when card 9 went back to the view from above.

    python docs/mockups/catacombs/bake-table.py"""
import base64, hashlib, io, json, pathlib, re, subprocess, tempfile
from PIL import Image

here = pathlib.Path(__file__).resolve().parent
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
eng = (here / "closeups.js").read_text(encoding="utf8")
a, b = eng.index("const SCARES = {"), eng.index("/* How each of them comes")
store = here / "table.json"
kept = json.loads(store.read_text(encoding="utf8")) if store.exists() else {}
# the table on card 9, first person: two views (L wide, P a phone upright), each baked as small separate jobs (the room,
# each of the five, and your hands with the gun and the prize), in parallel. One program holding everything took a
# graphics card over seventeen minutes; split up, the slowest piece is under a minute. Every frame is cut to what is in it.
from concurrent.futures import ThreadPoolExecutor
tab = (here / "table.js").read_text(encoding="utf8")
GROUPS = {"room": "^room$", **{f"s{i}": f"^s{i}" for i in range(5)}, "mine": "^(gun|reach|mine|prize)"}
base = hashlib.sha1((eng[:a] + eng[b:]).encode()).hexdigest()
tkept = kept if "L" in kept else {"L": {}, "P": {}}
def bake_table(view, g):
    sig = hashlib.sha1((base + tab + view + g).encode()).hexdigest()
    if tkept[view].get(g, {}).get("sig") == sig:
        return view, g, tkept[view][g], False
    tjs = """try{const blank=document.createElement('canvas');blank.width=blank.height=4;const cv=setup(blank),o={},re=new RegExp(%s);for(const [n,k] of TFRAMES){if(!re.test(n))continue;drawTable(%s,k);const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;c.getContext('2d').drawImage(cv,0,0);o[n]=c.toDataURL('image/png').slice(22)}document.body.innerHTML='<pre id=o>'+JSON.stringify(o)+'</pre>'}catch(e){document.body.innerHTML='<pre id=o>ERR '+e.message+'</pre>'}""" % (json.dumps(GROUPS[g]), json.dumps(view))
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        f = pathlib.Path(tmp) / "bake.html"
        f.write_text("<body><script>" + eng + tab.replace('"use strict";', "", 1) + tjs + "</script></body>", encoding="utf8")
        dom = subprocess.run([EDGE, "--headless=new", "--use-angle=d3d11", "--user-data-dir=" + tmp + r"\prof", "--timeout=300000", "--dump-dom", f.as_uri()], capture_output=True, timeout=600).stdout.decode("utf8", "replace")
    m = re.search(r'<pre id="o">(.*?)</pre>', dom, re.S)
    if not m or m[1].startswith("ERR"):
        raise SystemExit(f"table {view} {g}: {m and m[1][:300]}")
    fr = {}
    for n, s in json.loads(m[1]).items():
        im = Image.open(io.BytesIO(base64.b64decode(s))).convert("RGBA")
        box = (0, 0, im.width, im.height) if n == "room" else im.getbbox()
        if not box:
            continue
        im, o = im.crop(box), io.BytesIO()
        im.save(o, "WEBP", lossless=True, quality=100, method=6)
        fr[n] = {"x": box[0], "y": box[1], "w": im.width, "h": im.height, "d": base64.b64encode(o.getvalue()).decode()}
    return view, g, {"sig": sig, "f": fr}, True
with ThreadPoolExecutor(4) as ex:
    for view, g, r, new in ex.map(lambda vg: bake_table(*vg), [(v, g) for v in "LP" for g in GROUPS]):
        tkept[view][g] = r
        if new:
            store.write_text(json.dumps(tkept), encoding="utf8")
            print("baked the table", view, g, len(r["f"]), "frames", round(sum(len(x["d"]) for x in r["f"].values()) * .75 / 1024), "KB", flush=True)
VIEWS = {"L": (540, 310), "P": (250, 420)}  # as TVIEW in table.js
table = {v: {"w": VIEWS[v][0], "h": VIEWS[v][1], "f": {n: x for g in GROUPS for n, x in tkept[v][g]["f"].items()}} for v in "LP"}
print("table.json:", {v: len(table[v]["f"]) for v in "LP"}, "frames")
