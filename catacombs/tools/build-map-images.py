"""Bake the carried maps from map/floors.js. Offline only; the game needs no Pillow.

Run after build-floors.mjs when the ground changes:
    python catacombs/tools/build-map-images.py [--check]
The 1290 x 930 paper coordinates stay unchanged, so pencil strokes, map pieces
and the live first-floor markers line up with these 2x PNGs exactly.
"""
import argparse
import hashlib
import io
import json
import math
from pathlib import Path
import re

from PIL import Image, ImageDraw, ImageFont, PngImagePlugin

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "map/floors.js"
PW, PH, K = 1290, 930, 2
FONT = ROOT / "fonts/JacquesFrancois-Regular.ttf"
RING = 10  # a shaft's ring as the page draws it, in paper pixels, which names keep clear of: room for two figures, and floor 2's closest pair (25 px apart) still apart

# Names read from the shipped 1859 survey, in that image's 2150 x 1550 pixels.
# These are drawing positions, not geographic coordinates. Keep floors 3 and 4
# unnamed for now (Ric, 2026-12-04); floor 2 takes its names from the ground data.
FIRST_NAMES = [
    ("Avenue d'Enfer", (260, 950), (1000, 65)),
    ("Rue de la Santé", (505, 590), (2050, 500)),
    ("Rue Neuve d'Orléans", (340, 1050), (1900, 895)),
    ("Rue des Catacombes", (250, 1415), (1790, 1340)),
    ("Rue de la Tombe-Issoire", (2010, 665), (1870, 1490)),
    ("Port-Mahon", (1780, 120), (1840, 120)),
]


def names_for(floor):
    if floor["L"] == 0:
        return [(name, (a[0] * PW / 2150 * K, a[1] * PH / 1550 * K),
                 (b[0] * PW / 2150 * K, b[1] * PH / 1550 * K)) for name, a, b in FIRST_NAMES]
    return []  # lower-floor street names are converted from metres inside render


def place_names(names, avoid=()):
    """Where each name goes: along its passage, kept apart from the others, the title, key and shafts.

    Since 2026-12-14 the names are not painted into the picture: the page draws them (`marks` in
    draw/papers.js) from map/names.js, so they keep their size on the screen as the map zooms (Ric: "Do
    words as well please", after the shafts' rings). This only measures them, in the same font and size
    the page uses, so they still dodge each other. Returns the name, its centre in paper pixels and its
    angle in degrees, clockwise."""
    font = ImageFont.truetype(str(FONT), 22 * K)
    occupied = [(0, 0, PW * K, 58 * K), *avoid]  # keep the title, key and shaft markers clear
    drawn = []
    for name, a, b in names:
        angle = math.atan2(b[1] - a[1], b[0] - a[0])
        if angle > math.pi / 2:
            angle -= math.pi
        elif angle < -math.pi / 2:
            angle += math.pi
        left, top, right, bottom = font.getbbox(name)
        pad = 6 * K
        label = Image.new("RGBA", (right - left + pad * 2, bottom - top + pad * 2))
        # an empty box the size of the haloed name, turned, is all the placing needs
        label = label.rotate(-math.degrees(angle), resample=Image.Resampling.BICUBIC, expand=True)
        # Prefer the middle of the passage; move along it or to its other side
        # when a neighbouring name would overlap. No solid boxes over the map.
        choices = []
        for fraction in [.5, .35, .65, .22, .78, .1, .9]:
            for offset in [20, -20, 38, -38, 58, -58]:
                cx = a[0] + (b[0] - a[0]) * fraction + math.sin(angle) * offset * K
                cy = a[1] + (b[1] - a[1]) * fraction - math.cos(angle) * offset * K
                x, y = round(cx - label.width / 2), round(cy - label.height / 2)
                rect = (x, y, x + label.width, y + label.height)
                overlap = sum(max(0, min(rect[2], r[2]) - max(rect[0], r[0])) *
                              max(0, min(rect[3], r[3]) - max(rect[1], r[1])) for r in occupied)
                outside = (max(0, -x) + max(0, -y) + max(0, rect[2] - PW * K) +
                           max(0, rect[3] - PH * K)) * PW * K
                choices.append((overlap + outside, len(choices), x, y, rect))
        _, _, x, y, rect = min(choices)
        occupied.append(rect)
        drawn.append({"n": name, "x": round((x + label.width / 2) / K, 1), "y": round((y + label.height / 2) / K, 1),
                      "a": round(math.degrees(angle), 2)})
    return drawn


def render(floor, digest):
    image = Image.new("RGB", (PW * K, PH * K), "#cdbd98")
    draw = ImageDraw.Draw(image)
    box = floor["box"]
    bw, bh = box[2] - box[0], box[3] - box[1]
    scale = min(PW / bw, PH / bh)
    x0, y0 = (PW - bw * scale) / 2, (PH - bh * scale) / 2

    def point(p):
        return ((x0 + (p[0] - box[0]) * scale) * K,
                (y0 + (p[1] - box[1]) * scale) * K)

    draw.rectangle((x0 * K, y0 * K, (x0 + bw * scale) * K,
                    (y0 + bh * scale) * K), fill="#ddd0ae")
    runs = []
    px = floor["res"] * scale * K
    for j, row in enumerate(floor["rows"].split(";")):
        at = 0
        for i, n in enumerate(map(int, row.split(","))) if row else []:
            if i % 2:
                runs.append((x0 * K + at * px, y0 * K + j * px, n * px + .6, px + .6))
            at += n
    # The same outlined ink as the former browser painter, rasterised once here.
    for dx, dy, color in [(-1.6, 0, "#4a321c"), (1.6, 0, "#4a321c"),
                          (0, -1.6, "#4a321c"), (0, 1.6, "#4a321c"), (0, 0, "#efe5c8")]:
        for x, y, w, h in runs:
            # Canvas fillRect's right and bottom are exclusive; Pillow's are inclusive.
            draw.rectangle((round(x + dx), round(y + dy), round(x + dx + w) - 1,
                            round(y + dy + h) - 1), fill=color)
    small = ImageFont.truetype(str(FONT), 11 * K)
    names = names_for(floor) if floor["L"] == 0 else [
        (w["name"], point(w["a"]), point(w["b"])) for w in floor["ways"]
    ] if floor["L"] == 1 else []
    shafts = [point(p) for p in floor["ups"] + floor["downs"]]
    reach = (RING + 3) * K
    drawn_names = place_names(names, [(x - reach, y - reach, x + reach, y + reach) for x, y in shafts])
    # The shafts' numbered rings are not baked here since 2026-12-14: the page draws them (marks in
    # draw/papers.js) so they keep their size on the screen as the map zooms (Ric: they "block a bit of
    # the map ... have it change as you zoom out and in"). The names above still keep clear of them.
    draw.text((18 * K, 26 * K), f"Floor {floor['L'] + 1}",
              font=ImageFont.truetype(str(FONT), 15 * K), fill="#3a2c1e", anchor="ls")
    legend_font = ImageFont.truetype(str(FONT), 14 * K)
    legend = "Red: up · "
    draw.text((18 * K, 46 * K), legend, font=legend_font, fill="#5f1812", anchor="ls")
    draw.text((18 * K + draw.textlength(legend, font=legend_font), 46 * K), "Blue: down",
              font=legend_font, fill="#1e3a5a", anchor="ls")
    info = PngImagePlugin.PngInfo()
    info.add_text("floors-sha256", digest)
    info.add_text("floor", str(floor["L"] + 1))
    info.add_text("map-key", "Red: up | Blue: down; numbered rings drawn by the page")
    out = io.BytesIO()
    image.quantize(colors=128).save(out, format="PNG", optimize=True, pnginfo=info)
    return out.getvalue(), drawn_names


NAMES = ROOT / "map/names.js"


def names_js(placed, digest):
    """map/names.js: every floor's street names and where they go, for the page to draw (`marks` in papers.js)."""
    data = json.dumps({"sha": digest, **{str(L): v for L, v in placed.items() if v}}, ensure_ascii=False, separators=(",", ":"))
    return ("/* The map's street names and where they lie on each sheet, in paper pixels and degrees, made by "
            "tools/build-map-images.py. Never edit by hand. */\n"
            f"(function (r) {{ const N = {data}; if (typeof module === \"object\" && module.exports) module.exports = N; "
            "else r.CATACOMBS_NAMES = N; })(typeof self !== \"undefined\" ? self : this);\n").encode("utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    source = SOURCE.read_bytes()
    floors = json.loads(re.search(r"const F = (\[.*\]); if", source.decode("utf-8")).group(1))
    digest = hashlib.sha256(source).hexdigest()
    placed = {}
    for floor in floors:
        path = ROOT / f"map/floor-{floor['L'] + 1}.png"
        png, placed[floor["L"]] = render(floor, digest)
        if args.check:
            if not path.exists() or path.read_bytes() != png:
                raise SystemExit(f"Stale map image: {path.name}; rerun this builder")
        else:
            path.write_bytes(png)
        print(f"{path.name}: {len(png) / 1024:.1f} KB" + (" (checked)" if args.check else ""))
    js = names_js(placed, digest)
    if args.check:
        if not NAMES.exists() or NAMES.read_bytes() != js:
            raise SystemExit("Stale map/names.js; rerun this builder")
    else:
        NAMES.write_bytes(js)
    print(f"names.js: {sum(len(v) for v in placed.values())} names" + (" (checked)" if args.check else ""))


if __name__ == "__main__":
    main()
