"""Joins four real places into the Moab map and writes untitled/maps/moab/.

    python untitled/tools/stitch.py <folder> [preview.png]

<folder> holds the downloads, which stay out of the repo (README.md, "Making the map").
Every piece keeps its true size and is only moved, raised or lowered. Where two meet, the broad slopes
blend over kilometres and the fine rock changes over at a line (a Laplacian pyramid), so no wall is
smeared across a seam. Needs numpy and Pillow. All public land; no place of Ric's is in it.
"""
import gzip, json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

SRC = Path(sys.argv[1]); OUT = Path(__file__).resolve().parents[1] / "maps" / "moab"
P = 5.5                        # metres between heights
W, H = 4608, 4416              # the map, in heights: 25.3 by 24.3 km
KM = 1000 / P

# name: heights file, OSM file, its top left corner (UTM 12N), where that corner lands on the map (km), metres raised
PIECES = {
    "canyon": ("dem11.npy", "osm-lines.json", (586000, 4269000), (-0.2, -2.0), 0),
    "arches": ("arches.npy", "osm-arches.json", (616000, 4295998), (10.2, -0.1), 130),
    "castle": ("castle.npy", "osm-castle.json", (637000, 4290996), (11.8, 11.3), 0),
    "creek": ("creek.npy", "osm-creek.json", (620000, 4217994), (-0.15, 14.1), -190),
}
# Who owns what, in map km; later ones win. Everything else is the canyon's.
OWN = [
    ("arches", [(13.4, -1), (26, -1), (26, 15), (17.6, 18), (16.4, 19.2), (14.6, 19.3), (13.9, 17), (13.1, 8)]),
    ("castle", [(26, 13.6), (21.5, 13.6), (18.8, 14.6), (17.2, 17.8), (16.2, 18.9), (12.9, 19.6), (12.6, 25), (26, 25)]),
    ("creek", [(2.6, 15.0), (6, 14.6), (10.6, 14.9), (12.7, 16.2), (13.0, 19.5), (12.6, 25), (-1, 25), (-1, 18.6), (2.0, 17.6)]),
]


# Arches and a balanced rock, which the survey cannot see, are traced by hand and live in map.json itself (README.md, "Arches"). Kept as they are
FORMS = json.loads((OUT / "map.json").read_text(encoding="utf-8")).get("forms", []) if (OUT / "map.json").exists() else []


def utm(lat, lon, l0=-111):
    a = 6378137.0; f = 1 / 298.257222101; e2 = f * (2 - f); ep = e2 / (1 - e2); k = .9996
    p = math.radians(lat); dl = math.radians(lon - l0)
    N = a / math.sqrt(1 - e2 * math.sin(p) ** 2); T = math.tan(p) ** 2; C = ep * math.cos(p) ** 2; A = dl * math.cos(p)
    M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * math.sin(2 * p)
             + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * math.sin(4 * p) - (35 * e2 ** 3 / 3072) * math.sin(6 * p))
    x = k * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep) * A ** 5 / 120) + 500000
    y = k * (M + N * math.tan(p) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep) * A ** 6 / 720))
    return x, y


def smooth(a, ax):             # 1 4 6 4 1, the pyramid's own blur
    p = np.pad(a, [(2, 2) if i == ax else (0, 0) for i in (0, 1)], mode="edge"); n = a.shape[ax]
    t = lambda k: np.take(p, range(k, k + n), ax)
    return (t(0) + t(4) + 4 * (t(1) + t(3)) + 6 * t(2)) / 16
def down(a): return smooth(smooth(a, 0), 1)[::2, ::2]
def up(a, shape):
    for ax in (0, 1):
        n = shape[ax]; i = np.arange(n) / 2; lo = np.minimum(i.astype(int), a.shape[ax] - 1); hi = np.minimum(lo + 1, a.shape[ax] - 1)
        t = (i - i.astype(int)).astype("f4").reshape((-1, 1) if ax == 0 else (1, -1))
        a = np.take(a, lo, ax) * (1 - t) + np.take(a, hi, ax) * t
    return a


# --- the pieces, laid on the map's grid
lay, raised = {}, {}
for n, (f, _, _, (kx, ky), lift) in PIECES.items():
    z = np.load(SRC / f); ox, oy = round(kx * KM), round(ky * KM)
    r = np.clip(np.arange(H) - oy, 0, z.shape[0] - 1); c = np.clip(np.arange(W) - ox, 0, z.shape[1] - 1)
    lay[n] = z[np.ix_(r, c)] + lift
    has = np.zeros((H, W), bool); has[max(0, oy):oy + z.shape[0], max(0, ox):ox + z.shape[1]] = True; raised[n] = has
names = list(PIECES)
im = Image.new("L", (W, H), 0); d = ImageDraw.Draw(im)
for n, poly in OWN: d.polygon([(x * KM, y * KM) for x, y in poly], fill=names.index(n))
own = np.array(im)
# seams wander, so none is a straight line
rng = np.random.default_rng(7)
def wander(amp):
    a = np.zeros((H, W), "f4")
    for cells, k in ((9, 1), (28, .45), (90, .18)):
        a += k * np.array(Image.fromarray((rng.random((cells, cells)) * 2 - 1).astype("f4")).resize((W, H), Image.BICUBIC))
    return a * amp
yy, xx = np.mgrid[0:H, 0:W]
own = own[np.clip(yy + wander(110), 0, H - 1).astype(int), np.clip(xx + wander(110), 0, W - 1).astype(int)]
for i, n in enumerate(names):
    gap = (own == i) & ~raised[n]
    if gap.any(): print("NO GROUND for", n, gap.sum(), "heights; first at km", [round(float(v[0]) / KM, 1) for v in np.nonzero(gap)[::-1]])

LEV = 10
tot = [0] * (LEV + 1); wt = [0] * (LEV + 1)
for i, n in enumerate(names):
    g = lay[n]; m = (own == i).astype("f4")
    for l in range(LEV + 1):
        nx = down(g) if l < LEV else None
        band = g - up(nx, g.shape) if l < LEV else g
        tot[l] = tot[l] + band * m; wt[l] = wt[l] + m
        if l < LEV: g, m = nx, down(m)
z = None
for l in range(LEV, -1, -1):
    b = tot[l] / np.maximum(wt[l], 1e-6); z = b if z is None else up(z, b.shape) + b
z = z.astype("f4")
bent = np.zeros_like(z)
for i, n in enumerate(names): bent[own == i] = (z - lay[n])[own == i]
gy, gx = np.gradient(bent, P)
tilt = np.degrees(np.arctan(np.hypot(gx, gy)))
print(f"ground {z.min():.0f} to {z.max():.0f} m; moved up or down by {np.percentile(bent,1):.0f} to {np.percentile(bent,99):.0f} m; tilted by {np.percentile(tilt,50):.2f} deg typically, {np.percentile(tilt,99):.1f} at worst (99%)")

# --- roads and water, moved with their piece
def to_map(n, lat, lon):
    _, _, (ux, uy), (kx, ky), _ = PIECES[n]; x, y = utm(lat, lon)
    return (x - ux) / 1000 + round(kx * KM) / KM, (uy - y) / 1000 + round(ky * KM) / KM
# half as fine as the ground is plenty for these
mw, mh = W // 2, H // 2; mown = own[::2, ::2]; K = 1
masks = {k: np.zeros((mh, mw), "u1") for k in ("road", "path", "water")}
for i, n in enumerate(names):
    els = json.load(open(SRC / PIECES[n][1], encoding="utf8"))["elements"]
    L = {k: Image.new("L", (W * K, H * K), 0) for k in masks}; D = {k: ImageDraw.Draw(v) for k, v in L.items()}
    pix = lambda g: [tuple(v * KM * K for v in to_map(n, q["lat"], q["lon"])) for q in g]
    for e in els:
        t = e.get("tags", {}); h = t.get("highway")
        if e["type"] == "way" and h in ("primary", "secondary", "secondary_link", "tertiary", "unclassified", "track", "service", "residential"):
            D["road"].line(pix(e["geometry"]), fill=255 if h in ("primary", "secondary", "secondary_link", "tertiary") else 150, width=3)
        elif e["type"] == "way" and h in ("path", "footway"): D["path"].line(pix(e["geometry"]), fill=255, width=1)
        elif t.get("natural") == "water" and t.get("water") in ("river", None):
            if e["type"] == "way": D["water"].polygon(pix(e["geometry"]), fill=255)
            else:
                for role, v in (("outer", 255), ("inner", 0)):
                    segs = [pix(m["geometry"]) for m in e["members"] if m.get("role") == role and "geometry" in m]
                    while segs:
                        r = segs.pop(0); go = True
                        while go and r[0] != r[-1]:
                            go = False
                            for j, s in enumerate(segs):
                                if s[0] == r[-1] or s[-1] == r[-1]: r = r + (s[1:] if s[0] == r[-1] else s[::-1][1:]); segs.pop(j); go = True; break
                        if len(r) > 2: D["water"].polygon(r, fill=v)
    for k in masks:
        a = np.array(L[k].resize((mw, mh), Image.BOX)); masks[k] = np.where(mown == i, a, masks[k])

# --- the files the page reads
OUT.mkdir(parents=True, exist_ok=True)
BASE, STEP = 1150, .05          # heights are whole steps of 5 cm above BASE
q = np.round((z - BASE) / STEP).astype("i4"); assert q.min() >= 0 and q.max() < 65536
e = np.diff(np.diff(q, axis=0, prepend=0), axis=1, prepend=0)                 # each against its neighbours
e = ((e << 1) ^ (e >> 31)).astype("u2")                                       # small numbers either way
(OUT / "heights.bin").write_bytes(gzip.compress((e & 255).astype("u1").tobytes() + (e >> 8).astype("u1").tobytes(), 9, mtime=0))
Image.fromarray(np.stack([masks["road"], masks["path"], masks["water"]], -1)).save(OUT / "marks.png", optimize=True)
# which rock is where, and how far the ground was raised (so a rock layer keeps its own height), small and soft
def soft(a, n=5):
    for _ in range(n): a = down(a)
    return a
def softer(a):                  # colors change over a couple of kilometres, so no seam shows as a line
    for _ in range(40): a = smooth(smooth(a, 0), 1)
    return a
g = [softer(soft((own == i).astype("f4"))) for i in (1, 2, 3)]; lift = softer(soft(bent))
Image.fromarray(np.clip(np.stack([v * 255 for v in g], -1), 0, 255).astype("u1")).save(OUT / "rock.png", optimize=True)
Image.fromarray(np.clip((lift + 256) / 2, 0, 255).astype("u1")).save(OUT / "lift.png", optimize=True)
json.dump({"name": "Moab", "width": W, "height": H, "spacing": P, "base": BASE, "step": STEP,
           "credit": "Ground: USGS 3D Elevation Program. Roads and water: © OpenStreetMap contributors.", "forms": FORMS},
          open(OUT / "map.json", "w", encoding="utf8"), indent=1, ensure_ascii=False)
print({f.name: f.stat().st_size for f in OUT.iterdir()})

if len(sys.argv) > 2:
    gy, gx = np.gradient(z, P); s = np.clip((-1.2 * gx * -.55 + 1.2 * gy * .55 + .62) / np.sqrt(1 + 1.44 * (gx ** 2 + gy ** 2)), 0, 1)
    rgb = np.stack([s * 255] * 3, -1); hue = np.array([(255, 215, 180), (190, 230, 255), (225, 255, 190), (255, 190, 220)]) / 255
    rgb *= hue[own]
    Image.fromarray(rgb.astype("u1")).resize((W // 4, H // 4), Image.LANCZOS).save(sys.argv[2])
