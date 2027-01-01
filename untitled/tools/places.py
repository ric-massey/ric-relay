"""Puts the names of real places on the map from above, and writes untitled/maps/moab/places.json.

    python untitled/tools/places.py <folder>            <folder> holds the downloads, which stay out of the repo
    python untitled/tools/places.py <folder> --fetch    gets them from OpenStreetMap (Overpass) first

LIST is the only thing to edit: what it is called here, its name in OpenStreetMap (or a GPS track in <folder> that ends there), which piece of the map it is in, what people do there,
and how far to look for the top of it. Where each place is comes from OpenStreetMap, moved with its piece just as stitch.py moves the ground, so what is
written is metres on the game's own map and never a real coordinate. Public, well-known places only: none of Ric's, and nothing that asks to be left alone
(False Kiva, rock art). A place the map does not reach stops it, so nothing can be pinned on the wrong ground.
"""
import gzip, json, math, re, sys, time, urllib.parse, urllib.request
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent; OUT = HERE.parent / "maps" / "moab"
# stitch.py does its work as it loads, so only its measurements are taken from it: one copy of where the pieces are
_s = (HERE / "stitch.py").read_text(encoding="utf-8"); S = {"math": math}
for a, b in (("P = 5.5", "# Arches and a balanced"), ("def utm", "def smooth"), ("def to_map", "# half as fine")): exec(_s[_s.index(a):_s.index(b)], S)
SPAN = {"canyon": (26000, 22000), "arches": (17996, 19998), "castle": (13992, 17996), "creek": (13992, 15994)}      # metres east and south from each piece's corner

# called, in OpenStreetMap, piece, what for, metres to look for its highest point (0: leave it where it is)
LIST = [
    # Jumped: Sweet Spot and Parriott Mesa are two of the cliffs allowed for tandems (GearJunkie); Ancient Art (Unofficial Networks, 2026-06-03); the Titan (Mountain Project's forum); Castleton (Steph Davis).
    # It is not allowed in Arches or Canyonlands, so nothing there says so
    ("The Sweet Spot", "Sweet Spot", "canyon", "base", 40),
    ("Mary's Gash", "marys-gash.gpx", "canyon", "base", 0),               # not in OpenStreetMap: the last point of the walk in, from Moab BASE Access's exit points page
    ("Mineral Bottom", "Mineral Bottom", "canyon", "base", 0),             # the river bottom under the cliffs, not an exit. BLM calls it a "Base-jumping Focus Area"
    ("Parriott Mesa", "Parriott Mesa", "castle", "base", 0),
    ("Castleton Tower", "Castleton Tower", "castle", "climb base", 60),
    ("Ancient Art", "Ancient Art", "castle", "climb base", 40),
    ("The Titan", "The Titan", "castle", "climb base", 60),
    ("Fruit Bowl", "Fruit Bowl Highline Area", "canyon", "highline", 0),
    # Towers
    ("The Rectory", "Rectory", "castle", "climb", 60),
    ("The Nuns", "Nuns", "castle", "climb", 30),
    ("The Priest", "Priest", "castle", "climb", 30),
    ("The Convent", "Convent", "castle", "climb", 0),
    ("Kingfisher", "Kingfisher", "castle", "climb", 40),
    ("Cottontail Tower", "Cottontail Tower", "castle", "climb", 40),
    ("Echo Tower", "Echo Tower", "castle", "climb", 40),
    ("The Oracle", "The Oracle", "castle", "climb", 40),
    ("Moses", "Moses", "canyon", "climb", 40),
    ("Zeus", "Zeus", "canyon", "climb", 40),
    ("Three Gossips", "Three Gossips", "arches", "climb", 40),
    ("The Organ", "The Organ", "arches", "climb", 60),
    ("Tower of Babel", "Tower of Babel", "arches", "climb", 60),
    ("Sheep Rock", "Sheep Rock", "arches", "climb", 40),
    ("Owl Rock", "Owl Rock", "arches", "climb", 20),
    ("Dark Angel", "Dark Angel", "arches", "climb hike", 20),
    # Indian Creek's walls
    ("Supercrack Buttress", "Supercrack Buttress", "creek", "climb", 0),
    ("Donnelly Canyon", "Donnelly Canyon Trail", "creek", "climb", 0),
    ("Scarface", "Scarface", "creek", "climb", 0),
    ("Cat Wall", "Catwall", "creek", "climb", 0),
    ("Reservoir Wall", "Reservoir Wall", "creek", "climb", 0),
    ("Blue Gramma Cliff", "Blue Gamma Cliff", "creek", "climb", 0),
    ("Critic's Choice", "Critic's Choice", "creek", "climb", 0),
    ("Rambo Wall", "Rambo Walls", "creek", "climb", 0),
    # On foot
    ("Delicate Arch", "Delicate Arch", "arches", "hike", 0),
    ("Devils Garden", "Devils Garden Trailhead", "arches", "hike", 0),
    ("Landscape Arch", "Landscape Arch", "arches", "hike", 0),
    ("Double O Arch", "Double O Arch", "arches", "hike", 0),
    ("Broken Arch", "Broken Arch", "arches", "hike", 0),
    ("Sand Dune Arch", "Sand Dune Arch", "arches", "hike", 0),
    ("Eye of the Whale", "Eye of the Whale Arch", "arches", "hike", 0),
    ("Fiery Furnace", "Fiery Furnace Trailhead (Permit Required)", "arches", "hike", 0),
    ("The Windows", "The Windows Trailhead", "arches", "hike", 0),
    ("Double Arch", "Double Arch", "arches", "hike", 0),
    ("Balanced Rock", "Balanced Rock", "arches", "hike", 0),
    ("Fisher Towers Trail", "Fisher Towers Trailhead", "castle", "hike", 0),
    ("Mary Jane Canyon", "Professor Creek / Mary Jane Canyon Trail", "castle", "hike", 0),
    ("Upheaval Dome", "Upheaval Dome second overlook", "canyon", "hike", 0),
    ("Syncline Loop", "Syncline Trail", "canyon", "hike", 0),
    ("Whale Rock", "Whale Rock", "canyon", "hike", 0),
    ("Mesa Arch", "Mesa Arch", "canyon", "hike", 0),
    ("Taylor Canyon", "Taylor Canyon Trailhead", "canyon", "hike", 0),
]
KINDS = {"base", "climb", "highline", "hike"}


def back(x, y):                # stitch.py's utm() the other way, by closing in on it
    la, lo = 38.4, -109.7
    for _ in range(30): a, b = S["utm"](la, lo); la += (y - b) / 111000; lo += (x - a) / (111320 * math.cos(math.radians(la)))
    return la, lo


def fetch(folder):
    for n, (_, _, (ux, uy), _, _) in S["PIECES"].items():
        w, h = SPAN[n]; c = [back(ux + i * w, uy - j * h) for i in (0, 1) for j in (0, 1)]
        box = ",".join(f"{v:f}" for v in (min(q[0] for q in c), min(q[1] for q in c), max(q[0] for q in c), max(q[1] for q in c)))
        ask = "".join(f'nwr["{k}"]["name"]({box});' for k in ("natural", "climbing", "sport", "tourism", "place")) + f'node["highway"="trailhead"]["name"]({box});way["highway"~"path|footway"]["name"]({box});'
        for tries in range(4):
            try:
                r = urllib.request.Request("https://overpass-api.de/api/interpreter", urllib.parse.urlencode({"data": f"[out:json][timeout:60];({ask});out tags center;"}).encode(), {"User-Agent": "map-builder/1.0"})
                got = urllib.request.urlopen(r, timeout=70).read(); json.loads(got); (folder / f"{n}.json").write_bytes(got); print("got", n); break
            except Exception as e: err = e; time.sleep(5)
        else: sys.exit(f"{n}: {err}")


def owner(x, z):               # which piece has this ground, before the seams wander
    who = "canyon"
    for n, poly in S["OWN"]:
        odd = False
        for (a, b), (c, d) in zip(poly, poly[1:] + poly[:1]):
            if (b > z) != (d > z) and x < (c - a) * (z - b) / (d - b) + a: odd = not odd
        if odd: who = n
    return who


def heights():                 # as land.js reads them: each against its neighbours, low bytes first
    W, H = S["W"], S["H"]; b = np.frombuffer(gzip.decompress((OUT / "heights.bin").read_bytes()), "u1").astype("i4"); e = b[:W * H] | (b[W * H:] << 8)
    return ((e >> 1) ^ -(e & 1)).reshape(H, W).cumsum(0).cumsum(1) * .05 + 1150


if __name__ == "__main__":
    folder = Path(sys.argv[1]); P = S["P"]
    if "--fetch" in sys.argv: fetch(folder)
    osm = {n: json.loads((folder / f"{n}.json").read_text(encoding="utf-8"))["elements"] for n in S["PIECES"]}; land = heights(); out = []
    for name, theirs, n, kinds, far in LIST:
        if theirs.endswith(".gpx"): la, lo = re.findall(r'<trkpt lat="([-\d.]+)" lon="([-\d.]+)"', (folder / theirs).read_text(encoding="utf-8", errors="replace"))[-1]; found = [{"tags": {}, "lat": float(la), "lon": float(lo)}]
        else: found = [e for e in osm[n] if e.get("tags", {}).get("name") == theirs and e["tags"].get("tourism") != "information"]
        if not found: sys.exit(f"{theirs} is not in {n}.json")
        assert set(kinds.split()) <= KINDS, name
        e = max(found, key=lambda e: ("natural" in e["tags"], "place" in e["tags"])); c = e.get("center", e); x, z = S["to_map"](n, c["lat"], c["lon"])
        if owner(x, z) != n or not (.06 < x < S["W"] * P / 1000 - .06 and .06 < z < S["H"] * P / 1000 - .06): sys.exit(f"{name}: the map does not reach it")
        i, j = round(x * 1000 / P), round(z * 1000 / P); k = int(far // P); was = land[j, i]
        if k: a = land[j - k:j + k + 1, i - k:i + k + 1]; dj, di = np.unravel_index(a.argmax(), a.shape); i += int(di) - k; j += int(dj) - k; x, z = i * P / 1000, j * P / 1000
        ring = land[max(0, j - 18):j + 19, max(0, i - 18):i + 19]; print(f"{name:22} {kinds:12} {x:6.2f} {z:6.2f} km  {land[j, i]:5.0f} m, moved up {land[j, i] - was:4.0f}, {land[j, i] - ring.min():4.0f} above the lowest ground within 100 m")
        out.append({"name": name, "for": kinds.split(), "x": round(x * 1000), "z": round(z * 1000)})
    (OUT / "places.json").write_text("[\n" + ",\n".join(" " + json.dumps(p, ensure_ascii=False) for p in out) + "\n]\n", encoding="utf-8", newline="\n"); print(len(out), "places")
