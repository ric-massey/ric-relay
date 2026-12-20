"""Turns a drawn or generated picture into a close-up in the game's own pixels (Ric, 2026-12-18: new close-ups from
Gemini, "how do we make it least looking like ai generated? i want it to have its own art style").

A generated picture gives itself away by its fake pixels (blocks of every size, soft edges), its hundreds of colours
and its noise. This puts it through what docs/mockups/catacombs/closeups.js already does to every close-up (its FS2
pass), so the new one ends up with the same pixels as the old ones:

  1. Fitted to a close-up's own size, shrunk by averaging, so every pixel is one real pixel. The three shapes are
     make-closeups.mjs's: a computer 320 x 190, a phone upright 190 x 404, a phone on its side 410 x 190.
  2. Near-black becomes the black of the screen's edge (#000000), so the background is nothing.
     Noise is taken out first, on the full-size picture, by a median that keeps edges (--smooth, 0 for none).
  3. Each pixel is given a material: one of closeups.js's RAMPS (read from that file, never a second list here), eight
     shades each. `auto` picks the few ramps that explain the picture best (at most --most); --ramps names them.
     A 3 x 3 vote then tidies the materials into areas, as a hand would.
  4. Within its ramp each pixel takes the shade nearest its lightness, with FS2's little checker only where two
     shades meet, so big areas stay clean.
  5. A pixel that agrees with none of its four neighbours takes their average (FS2's lone-pixel clean-up).
  6. A dark line (three shades down) where a shape meets the black on its left or below, and where it sits behind a
     brighter shape of another material. FS2 does this from depth; a flat picture has none, so brighter counts as in
     front. --no-outline leaves it out.

What comes out is a draft to finish by hand (eyes, teeth, fingers), not art for the game yet: getting a finished one
into the game is a separate step, still to decide (catacombs/docs/CLOSEUPS.md).

    python3 catacombs/tools/pixelate-closeup.py gemini.png                        all three shapes, ramps chosen
    python3 catacombs/tools/pixelate-closeup.py gemini.png --shape desktop --ramps 3,12 --compare 15
    python3 catacombs/tools/pixelate-closeup.py --ramps list                      the ramps and their numbers

It writes into <picture>-pixel/ beside the picture (or --out): <shape>.png at its true size, <shape>-x3.png blown up
with hard pixels to look at, and with --compare N, compare-<shape>.png: the new one beside close-up N as it is now.
Needs Pillow and numpy.
"""
import argparse, pathlib, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[2]
SOURCE = ROOT / "docs/mockups/catacombs/closeups.js"
FRAMES = ROOT / "catacombs/closeups"
SHAPES = {"desktop": (320, 190, 1), "phone": (190, 404, 0), "side": (410, 190, 2)}  # w, h, and the k of <n>-<k>.webp
NEVER = {8}  # the edge of the screen: closeups.js's own frame, not a material of a monster
ASKED = {11, 14}  # fire, and black that stays black: only when named (fire matches any orange; 14 eats every shadow)


def ramps():
    """closeups.js RAMPS: {number: (name, [8 hex])}."""
    block = re.search(r"const RAMPS = \{(.*?)\n\};", SOURCE.read_text(), re.S).group(1)
    out = {}
    for m in re.finditer(r'(\d+): \[([^\]]*)\],?\s*(?://\s*(.*))?', block):
        out[int(m.group(1))] = ((m.group(3) or "").strip(), re.findall(r'"([0-9a-f]{6})"', m.group(2)))
    return out


def lab(rgb):
    """sRGB 0-255 (..., 3) to CIE Lab, D65."""
    c = np.asarray(rgb, float) / 255
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    xyz = c @ np.array([[0.4124, 0.2126, 0.0193], [0.3576, 0.7152, 0.1192], [0.1805, 0.0722, 0.9505]])
    xyz /= np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def fit(im, w, h, how, smooth):
    """Contain (the whole picture, black round it) or cover (fill, cut what spills), shrunk by averaging. Before that a
    median as wide as about a third of one new pixel takes out the generated picture's grain without moving an edge."""
    s = (min if how == "contain" else max)(w / im.width, h / im.height)
    k = int(smooth / s / 3) | 1
    if smooth and k >= 3:
        im = im.filter(ImageFilter.MedianFilter(min(k, 9)))
    sw, sh = max(1, round(im.width * s)), max(1, round(im.height * s))
    small = im.resize((sw, sh), Image.BOX)
    out = Image.new("RGB", (w, h))
    out.paste(small, ((w - sw) // 2, (h - sh) // 2))
    return out


def shifts(a, fill):
    """The four neighbours of every pixel: right, left, below, above (on the screen), edges filled."""
    p = np.pad(a, 1, constant_values=fill)
    return [p[1:-1, 2:], p[1:-1, :-2], p[2:, 1:-1], p[:-2, 1:-1]]


def pixelate(im, w, h, R, use, most, black, outline, how, smooth, checker=0.28):
    px = np.asarray(fit(im, w, h, how, smooth), float)
    L = lab(px)
    bg = L[..., 0] < black
    nums = sorted(use)
    shade = {m: lab([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in R[m][1]]) for m in nums}
    # how well each ramp could stand for each pixel: its nearest shade, lightness counting half (the shade picks that)
    err = {}
    for m in nums:
        d = L[..., None, :] - shade[m][None, None]
        err[m] = np.sqrt((0.5 * d[..., 0]) ** 2 + d[..., 1] ** 2 + d[..., 2] ** 2).min(-1)
    fg = ~bg
    if len(nums) > most:  # auto: add the ramp that helps most until --most, or until one helps under 1%
        chosen, cur = [], np.full(L.shape[:2], 1e9)
        while len(chosen) < most:
            gain = {m: (cur - np.minimum(cur, err[m]))[fg].sum() for m in nums if m not in chosen}
            m = max(gain, key=gain.get)
            if chosen and gain[m] < 0.01 * cur[fg].sum():
                break
            chosen.append(m)
            cur = np.minimum(cur, err[m])
        nums = sorted(chosen)
    mat = np.array(nums)[np.argmin(np.stack([err[m] for m in nums]), 0)]
    mat[bg] = 0
    # the vote: each pixel takes the material most of its 3 x 3 have (the black counts as a material here)
    classes = [0] + nums
    p = np.pad(mat, 1, mode="edge")
    votes = np.stack([sum((p[1 + dy:1 + dy + h, 1 + dx:1 + dx + w] == c).astype(int)
                          for dy in (-1, 0, 1) for dx in (-1, 0, 1)) for c in classes])
    mat = np.array(classes)[np.argmax(votes, 0)]
    # the shade: where the pixel's lightness falls on its ramp's eight, with FS2's checker where two shades meet
    t = np.zeros((h, w))
    for m in nums:
        ls = shade[m][:, 0]
        o = np.argsort(ls)
        sel = mat == m
        t[sel] = np.interp(L[..., 0][sel], ls[o], o.astype(float))
    yy, xx = np.mgrid[0:h, 0:w]
    lv = np.clip(np.floor(t + 0.5 + np.where((xx + yy) % 2 == 0, checker, -checker)), 0, 7).astype(int)
    # FS2's clean-up: no neighbour of the same material at the same shade, and it takes their average
    nm, nl = shifts(mat, -1), shifts(lv, 0)
    same = sum(((a == mat) & (b == lv)).astype(int) for a, b in zip(nm, nl))
    avg = sum(np.where(a == mat, b, lv) for a, b in zip(nm, nl)) / 4
    lv = np.where((same == 0) & (mat != 0), np.floor(avg + 0.5).astype(int), lv)
    if outline:
        edge = np.zeros((h, w), bool)
        nm, nL = shifts(mat, 0), shifts(L[..., 0], 0)
        edge |= (nm[1] == 0) | (nm[2] == 0)  # the black on its left or below (FS2: i == 1 or 3, the far side)
        for a, b in zip(nm, nL):  # behind a brighter shape of another material
            edge |= (a != mat) & (a != 0) & (b > L[..., 0] + 8)
        edge &= (mat != 0) & (mat != 11)
        lv = np.where(edge, np.maximum(lv - 3, 0), lv)
    out = np.zeros((h, w, 3), np.uint8)
    for m in nums:
        pal = np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in R[m][1]], np.uint8)
        sel = mat == m
        out[sel] = pal[lv[sel]]
    return Image.fromarray(out), nums


def still(n, k, w, h):
    """Close-up n as it is now, at about the moment the sheet in CLOSEUPS.md shows (frame 8, 0.13 s)."""
    f = FRAMES / f"{n}-{k}.webp"
    if not f.exists():
        sys.exit(f"no close-up {n} in catacombs/closeups/ (make-closeups.mjs USED lists the ones there are)")
    sheet = Image.open(f).convert("RGB")
    c, r = 8 % 6, 8 // 6
    return sheet.crop((c * w, r * h, c * w + w, r * h + h))


def main():
    a = argparse.ArgumentParser(description=__doc__.split("\n\n")[0], formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("picture", nargs="?")
    a.add_argument("--shape", default="all", choices=["all", *SHAPES])
    a.add_argument("--ramps", default="auto", help="auto, list, or numbers like 3,12,1 (closeups.js RAMPS)")
    a.add_argument("--most", type=int, default=5, help="auto picks at most this many ramps (5)")
    a.add_argument("--fire", action="store_true", help="let auto use the fire ramp (11), for candle flames")
    a.add_argument("--black", type=float, default=7, help="lightness (0-100) under which it is background (7)")
    a.add_argument("--fit", default="contain", choices=["contain", "cover"], help="keep it all, or fill and cut (contain)")
    a.add_argument("--smooth", type=float, default=1, help="how hard to take out grain first, 0 for none (1)")
    a.add_argument("--no-outline", dest="outline", action="store_false")
    a.add_argument("--compare", type=int, help="put it beside this close-up as it is now (15, 50, 55...)")
    a.add_argument("--zoom", type=int, default=3)
    a.add_argument("--out")
    o = a.parse_args()
    R = ramps()
    if o.ramps == "list":
        for m, (name, cs) in sorted(R.items()):
            print(f"{m:>3}  {name:<24} {' '.join(cs)}{'  (never)' if m in NEVER else '  (only when named)' if m in ASKED else ''}")
        return
    if not o.picture:
        a.error("give a picture (or --ramps list)")
    src = pathlib.Path(o.picture)
    im = Image.open(src).convert("RGB")
    if o.ramps == "auto":
        use = [m for m in R if m not in NEVER and m not in ASKED] + ([11] if o.fire else [])
        most = o.most
    else:
        use = [int(x) for x in o.ramps.split(",")]
        bad = [m for m in use if m not in R]
        if bad:
            a.error(f"no ramp {bad} (--ramps list)")
        most = len(use)
    out = pathlib.Path(o.out) if o.out else src.with_name(src.stem + "-pixel")
    out.mkdir(parents=True, exist_ok=True)
    for name in (SHAPES if o.shape == "all" else [o.shape]):
        w, h, k = SHAPES[name]
        pic, nums = pixelate(im, w, h, R, use, most, o.black, o.outline, o.fit, o.smooth)
        pic.save(out / f"{name}.png")
        z = o.zoom
        pic.resize((w * z, h * z), Image.NEAREST).save(out / f"{name}-x{z}.png")
        print(f"{name}: {w} x {h}, ramps {', '.join(f'{m} {R[m][0]}' for m in nums)}  ->  {out / (name + '.png')}")
        if o.compare is not None:
            now = still(o.compare, k, w, h)
            gap = 8 * z
            board = Image.new("RGB", (2 * w * z + gap, h * z + 14 * z), (24, 22, 20))
            board.paste(pic.resize((w * z, h * z), Image.NEAREST), (0, 14 * z))
            board.paste(now.resize((w * z, h * z), Image.NEAREST), (w * z + gap, 14 * z))
            d = ImageDraw.Draw(board)
            d.text((4, 3 * z), "new", fill=(230, 220, 190))
            d.text((w * z + gap + 4, 3 * z), f"close-up {o.compare} now", fill=(230, 220, 190))
            board.save(out / f"compare-{name}.png")


if __name__ == "__main__":
    main()
