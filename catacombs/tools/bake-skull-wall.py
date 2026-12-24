#!/usr/bin/env python3
"""Bakes the Innocents' wall, thirteen skulls by five, packed in with real human bones: draw/skull-wall-13.webp.

No two skulls are alike and each stands on the bone below it (Ric, 2026-12-24: "they shoudlnt all look the same",
"it should all fit together"): the art's thirty are one skull with other teeth, so `another` gives each its own
proportions, lean, colour, cracks and sometimes no jaw.

Ric, 2026-12-24: the bones the numbers are on should be "as realistic as the skulls". Bones drawn by code never were, so
these are photographs of real ones, made into the same pixels and tones as the skulls. The photographs are four from the
teaching collection of Charles University, Prague, by MAKY.OREL on Wikimedia Commons, CC0:
  femur-front.jpg    File:Femur - anterior view (sin, dex).jpg
  femur-back.jpg     File:Femur - posterior view (sin, dex).jpg
  tibia-fibula.jpg   File:Tibia, fibula (anterior).jpg
  humerus.jpg        File:Humerus - anterior.jpg
Beside the picture it writes draw/skull-cuts.js: which of its pixels are each skull's, and where the jaw parts, so a pressed
skull can move by itself (draw/skull-press.js). Always from the same run: one out of step with the other tears the skulls.
The photographs are kept out of the repo, in _photo-originals/catacombs-bones/. The skulls are draw/skull-wall.webp's own.

  python3 catacombs/tools/bake-skull-wall.py [out.webp]      needs numpy, scipy and Pillow
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = Path(__file__).resolve().parents[1]
PHOTOS = HERE.parent / "_photo-originals" / "catacombs-bones"
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "draw" / "skull-wall-13.webp"
U = 4.5  # one of the art's own pixels, in the picture's: a skull is 32 of them from the next
ACROSS = 13
JAWS = [17, 49, 81, 113, 144, 176]  # the middle of each skull across, in art pixels, repeating every 192
CUTS = [0, 244, 450, 650, 850, 1080]  # where the art is parted between its rows, in the picture's pixels
TOPS = [52, 261, 465, 666, 866]  # the top of each row's skulls, and the bottom of their jaws
CHINS = [229, 438, 637, 837, 1040]
GAP = 7  # how much further apart the rows stand, in art pixels, to make room for the bones
# the skulls' own tones, dark to light
TONES = np.array([[20, 14, 8], [76, 58, 36], [130, 103, 63], [161, 133, 86], [193, 165, 110], [216, 191, 137], [232, 209, 154]])
DIGITS = [
    [".##.", "#..#", "#..#", "#..#", "#..#", ".##."], [".#.", "##.", ".#.", ".#.", ".#.", "###"],
    [".##.", "#..#", "...#", "..#.", ".#..", "####"], ["###.", "...#", ".##.", "...#", "...#", "###."],
    ["#..#", "#..#", "#..#", "####", "...#", "...#"], ["####", "#...", "###.", "...#", "...#", "###."],
    [".##.", "#...", "###.", "#..#", "#..#", ".##."], ["####", "...#", "..#.", "..#.", ".#..", ".#.."],
    [".##.", "#..#", ".##.", "#..#", "#..#", ".##."], [".##.", "#..#", "#..#", ".###", "...#", ".##."],
]
rng = np.random.default_rng(1786)


def cut_out(name, count):
    """The bones in a photograph, each on its own, lying level: (colour, mask), largest `count`, top to bottom."""
    im = Image.open(PHOTOS / f"{name}.jpg").convert("RGB")
    im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)
    a = np.asarray(im).astype(float)
    s = nd.gaussian_filter(a, (1.2, 1.2, 0))
    warm = (s[..., 0] - s[..., 2] > 20) & (s.max(2) > 45)  # bone is warm, the backdrop grey
    warm = nd.binary_opening(warm, iterations=2)
    if name == "tibia-fibula":  # these two touch at both ends: part them along the line between
        xs = np.arange(1600)
        line = np.interp(xs, [0, 160, 330, 800, 1300, 1420, 1600], [310, 312, 325, 318, 285, 268, 262])
        warm[np.abs(np.arange(a.shape[0])[:, None] - line) < 2.5] = False
    lab, n = nd.label(warm)
    size = nd.sum(warm, lab, range(1, n + 1))
    out = []
    for q in sorted(np.argsort(size)[::-1][:count] + 1, key=lambda q: nd.center_of_mass(lab == q)[0]):
        m = nd.binary_fill_holes(nd.binary_closing(np.pad(lab == q, 8), iterations=5))[8:-8, 8:-8]
        c = a.copy()
        # the museum's paper labels, white and grey among warm bone: filled from the bone beside them
        pale = nd.binary_opening(m & (a[..., 0] - a[..., 2] < 34) & (a.min(2) > 128), iterations=5)
        pale = nd.binary_dilation(pale, iterations=12) & m
        if pale.any():
            near = nd.distance_transform_edt(pale | ~m, return_distances=False, return_indices=True)
            c[pale] = nd.gaussian_filter(c[tuple(near)], (5, 9, 0))[pale]
        ys, xs = np.nonzero(m)
        w, v = np.linalg.eigh(np.cov(xs, ys))
        ang = (np.degrees(np.arctan2(v[1, 1], v[0, 1])) + 90) % 180 - 90
        rgba = Image.fromarray(np.dstack([c.clip(0, 255), m * 255.0]).astype("uint8")).rotate(ang, Image.BICUBIC, expand=True)
        out.append(rgba.crop(rgba.getchannel("A").point(lambda v: 255 if v > 128 else 0).getbbox()))
    return out


def pixels(photo, length, stout=1.0, turn=0.0, flip=False, over=False, dim=0):
    """A bone as art pixels: tone numbers, 0 where there is none."""
    im = photo
    if flip:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if over:
        im = im.transpose(Image.FLIP_TOP_BOTTOM)
    im = im.resize((length * 6, max(6, round(im.height * length * 6 / im.width * stout))), Image.LANCZOS)
    if turn:
        im = im.rotate(turn, Image.BICUBIC, expand=True)
    h, w = -(-im.height // 6), -(-im.width // 6)
    a = np.zeros((h * 6, w * 6, 4))
    a[: im.height, : im.width] = np.asarray(im)
    a = a.reshape(h, 6, w, 6, 4)
    al = a[..., 3].mean((1, 3)) / 255
    lum = (a[..., :3] @ [0.35, 0.5, 0.15] * a[..., 3]).sum((1, 3)) / np.maximum(1, a[..., 3].sum((1, 3)))
    m = al > 0.5
    # the photograph's own light and marks, sharpened a little to survive being this small
    soft = nd.gaussian_filter(lum * m, 2) / np.maximum(1e-3, nd.gaussian_filter(m * 1.0, 2))
    v = lum + 0.7 * (lum - soft)
    v = (v - v[m].mean()) / v[m].std()
    # and the wall's light, from above: turned over, a photograph is lit from the wrong side
    up = nd.gaussian_filter(np.pad(m, 4) * 1.0, 1.5)[4:-4, 4:-4]
    v = v * 0.75 + np.gradient(up)[0] * 4.2
    rank = np.zeros_like(v)
    rank[m] = np.argsort(np.argsort(v[m])) / m.sum()
    t = 1 + np.searchsorted([0.1, 0.27, 0.45, 0.76, 0.9], rank)
    return np.where(m, np.maximum(1, t - dim), 0)


def cut_skulls(art):
    """The art's thirty skulls, each (colour, mask) 200 high by 150 across, crown at 8 and middle at 75; and where they were."""
    H, W = art.shape[:2]
    lum = art @ [0.35, 0.5, 0.15]
    yy, xx = np.mgrid[0:H, 0:W]
    out, gone = [], np.zeros((H, W), bool)
    for r in range(5):
        for x in JAWS:
            cx, t, c = (x + 0.4) * U, TOPS[r], CHINS[r]
            big = ((xx - cx) / 68) ** 2 + ((yy - t - 74) / 80) ** 2 < 1
            big &= (yy < t + 128) | (np.abs(xx - cx) < 43)
            big |= (np.abs(xx - cx) < 43 - np.maximum(0, yy - c + 12) * 0.9) & (yy > t + 100) & (yy < c + 4)
            core = (((xx - cx) / 58) ** 2 + ((yy - t - 72) / 68) ** 2 < 1) & ((yy < t + 120) | (np.abs(xx - cx) < 40))
            core |= (np.abs(xx - cx) < 38) & (yy > t + 72) & (yy < c - 10)
            m = nd.binary_opening(big & (lum > 48) | core, iterations=4)
            lab = nd.label(m)[0]
            m = lab == lab[t + 60, int(cx)]
            m = nd.binary_fill_holes(nd.binary_closing(np.pad(m, 9), iterations=7))[9:-9, 9:-9] & big
            gone |= nd.binary_dilation(m, iterations=4)
            y0, x0 = t - 8, int(cx) - 75
            pad = np.pad(np.dstack([art, m * 255.0]), ((60, 60), (90, 90), (0, 0)))
            out.append(pad[y0 + 60 : y0 + 260, x0 + 90 : x0 + 240])
    return out, gone


def another(skull, jawless, tilt, dim):
    """Somebody else's skull made of this one, as art pixels (tones): its own proportions, wear, teeth and lean."""
    # its proportions, by height: the crown, the brow, the cheekbones, the teeth, the chin
    at = np.array([0, 8, 60, 90, 112, 150, 183, 199.0])
    long = rng.uniform(0.96, 1.07) + (0.08 if jawless else 0)
    parts = np.diff(at) * np.array([1, rng.uniform(0.86, 1.1), rng.uniform(0.9, 1.1), rng.uniform(0.9, 1.12), rng.uniform(0.88, 1.08), rng.uniform(0.82, 1.1), 1]) * long
    to = np.concatenate([[0], np.cumsum(parts)])
    head, brow, cheek, chin = rng.uniform(0.95, 1.1), rng.uniform(0.93, 1.05), rng.uniform(0.9, 1.06), rng.uniform(0.82, 1.08)
    wide = np.array([head, head, brow, cheek, cheek, (cheek + chin) / 2, chin, chin])
    side = 1 if rng.random() < 0.5 else -1
    if jawless:
        skull = skull.copy()
        # the jaw is gone: the upper teeth end it, in a ragged line
        for c in range(0, 150, 5):
            skull[int(150 + abs(c - 75) * -0.25 + rng.integers(0, 6)) :, c : c + 5, 3] = 0
    h, w = 50, 44
    n = 4
    yy, xx = np.mgrid[0 : h * n, 0 : w * n] / n * U + U / n / 2
    cy, cx = 100.0, w * U / 2
    a = np.radians(tilt)
    u = (xx - cx) * np.cos(a) + (yy - cy) * np.sin(a)
    v = -(xx - cx) * np.sin(a) + (yy - cy) * np.cos(a) + cy
    # it leans its face a little to one side too
    sy = np.interp(v, to, at)
    sx = 75 + side * u / np.interp(v, to, wide)
    got = np.dstack([nd.map_coordinates(skull[..., q], [sy, sx], order=0, cval=0) for q in range(4)])
    got = got.reshape(h, n, w, n, 4)
    m = (got[..., 3].mean((1, 3)) > 127) & (np.interp(np.arange(h) * U, to, at)[:, None] < 199)
    mid = got[:, 1:3, :, 1:3, :3].mean((1, 3))
    lum = mid @ [0.35, 0.5, 0.15]
    t = np.abs(lum[..., None] - TONES @ [0.35, 0.5, 0.15]).argmin(-1)
    t = np.where(m, t, -1)
    # some are browner than others, and stained in patches
    stain = nd.gaussian_filter(rng.standard_normal((h, w)), 4)
    stain /= np.abs(stain).max()
    less = dim + (stain > rng.uniform(0.35, 0.9))
    t = np.where(t >= 2, np.maximum(1, t - less), t)
    top = np.nonzero(m.any(1))[0][0]
    # cracked across the crown
    if rng.random() < 0.45:
        y, x, d = top + rng.integers(0, 3), w / 2 + rng.uniform(-9, 9), rng.choice([-1, 1])
        for _ in range(rng.integers(6, 13)):
            if t[int(y), int(x)] > 1:
                t[int(y), int(x)] = 1
            y += rng.random() < 0.75
            x += d * (rng.random() < 0.6) - d * (rng.random() < 0.12)
    # and one in seven broken in
    if rng.random() < 0.15:
        y, x = top + rng.uniform(5, 9), w / 2 + rng.choice([-1, 1]) * rng.uniform(5, 8)
        gy, gx = np.mgrid[0:h, 0:w]
        d = ((gy - y) / rng.uniform(2, 3.2)) ** 2 + ((gx - x) / rng.uniform(2, 3.4)) ** 2 + rng.uniform(-0.3, 0.3, (h, w))
        t[(d < 1.9) & (t > 1)] = np.maximum(1, t - 1)[(d < 1.9) & (t > 1)]
        t[(d < 1) & (t >= 0)] = 0
    ys, xs = np.nonzero(t >= 0)
    # where the jaw parts from the teeth above it, for when it is made to clack; none if it has no jaw
    parts_at = 0 if jawless else round(float(np.interp(152, at, to)) / U) - ys.min()
    return t[ys.min() : ys.max() + 1], w / 2, int(parts_at)


def main():
    femurs = cut_out("femur-front", 2) + cut_out("femur-back", 2)
    fibula, tibia = cut_out("tibia-fibula", 2)
    (humerus,) = cut_out("humerus", 1)
    art = np.asarray(Image.open(HERE / "draw" / "skull-wall.webp").convert("RGB")).astype(float)
    skulls, gone = cut_skulls(art)
    bed = art.copy()
    bed[gone] = TONES[0]
    # the small bones between, turned about for the second six so they do not repeat
    bed = np.concatenate([bed, bed[:, ::-1], bed], 1)[:, : round(ACROSS * 32 * U)]
    hole = np.concatenate([gone, gone[:, ::-1], gone], 1)[:, : bed.shape[1]]
    gap = round(GAP * U)
    W, H = bed.shape[1], bed.shape[0] + gap * 4 + 9
    wall = np.zeros((H, W, 3))
    wall[:] = TONES[0]
    empty = np.ones((H, W), bool)
    for r in range(5):
        wall[CUTS[r] + gap * r : CUTS[r + 1] + gap * r] = bed[CUTS[r] : CUTS[r + 1]]
        empty[CUTS[r] + gap * r : CUTS[r + 1] + gap * r] = hole[CUTS[r] : CUTS[r + 1]]
    jaw = [(JAWS[k % 6] + 192 * (k // 6)) for k in range(ACROSS)]

    def lay(t, x, y, where=None):
        """Lays art pixels (-1 where there are none) with their top left at x, y, and the dark round them."""
        t = np.pad(t, 1, constant_values=-1)
        dark = nd.binary_dilation(t >= 0) & (t < 0)
        iy = np.floor(np.arange(H) / U - (y - 1)).astype(int)
        ix = np.floor(np.arange(W) / U - (x - 1)).astype(int)
        oky, okx = (iy >= 0) & (iy < t.shape[0]), (ix >= 0) & (ix < t.shape[1])
        a, b = np.ix_(oky, okx)
        g = np.ix_(iy[oky], ix[okx])
        tt, on = t[g], (t[g] >= 0) | dark[g]
        if where is not None:
            on &= where[a, b]
        now = wall[a, b]
        now[on] = TONES[np.maximum(0, tt)][on]
        wall[a, b] = now

    def bone(t):
        return np.where(t > 0, t, -1)

    mids = [(CUTS[r + 1] + gap * r + gap / 2) / U for r in range(5)]
    mids[4] = (CHINS[4] + gap * 4 + H) / 2 / U
    # packed in behind, wherever a skull or a parting left a hole: thin bones and broken lengths, in the dark
    for r, y in enumerate(mids):
        for d in rng.permutation(np.arange(-30, 7, 4)):
            x = -12.0 - rng.uniform(0, 30)
            while x < 32 * ACROSS:
                thin = rng.random() < 0.6
                L = int(rng.integers(36, 74))
                t = pixels(fibula if thin else [humerus, tibia][rng.integers(2)], L, 1.15 if thin else 0.8, rng.uniform(-24, 24), rng.random() < 0.5, rng.random() < 0.5, 2)
                if rng.random() < 0.4:  # snapped off
                    t = t[:, : int(t.shape[1] * 0.6)]
                lay(bone(t), x, y + d - t.shape[0] / 2 + rng.uniform(-3, 3), empty)
                x += t.shape[1] * rng.uniform(0.5, 0.9)
    # and over the crowns, where a short skull leaves room: these lie whole, some of them end on, as the art's own do
    for y in [8.0] + mids[:4]:
        for d in rng.permutation(np.arange(7, 22, 2.5)):
            x = -10.0 - rng.uniform(0, 20)
            while x < 32 * ACROSS:
                f = rng.random()
                if f < 0.4:  # a knuckle or a ball, end on
                    t = pixels(femurs[rng.integers(4)], int(rng.integers(44, 66)), 1.1, rng.uniform(-20, 20), dim=1)
                    t = t[:, : t.shape[1] // 5] if rng.random() < 0.5 else t[:, -(t.shape[1] // 5) :]
                else:
                    t = pixels(fibula if f < 0.7 else [humerus, tibia][rng.integers(2)], int(rng.integers(30, 56)), 1.25 if f < 0.7 else 1.0, rng.uniform(-14, 14), rng.random() < 0.5, rng.random() < 0.5, 1)
                lay(bone(t), x, y + d - t.shape[0] / 2 + rng.uniform(-1, 1))
                x += t.shape[1] * rng.uniform(0.7, 1.1)
    # the long bones the numbers are on. They lie as they were laid, one across the next, no two the same way
    n = 0
    laid = []
    for r, y in enumerate(mids):
        row, x = [], -32 * int(rng.integers(0, 3)) + rng.uniform(-4, 2)
        while x < 32 * ACROSS:
            kind = [0, 4, 2, 5, 1, 3, 6][n % 7]
            L = int(rng.integers(92, 112))
            lean, flip, over = rng.uniform(-1.8, 1.8), rng.random() < 0.5, rng.random() < 0.5
            if kind == 4 or kind == 6:
                t = pixels(humerus, min(L, 98), 1.2, lean, flip, over, kind == 6)
            elif kind == 5:
                t = pixels(tibia, L, 1.25, lean, flip, over)
            else:
                t = pixels(femurs[kind], L, 1.12, lean, flip, over, int(kind == 3))
            if n % 5 == 2:  # broken off short, in splinters
                keep = int(t.shape[1] * rng.uniform(0.62, 0.74))
                slant = rng.choice([-0.5, 0.5])
                for j in range(t.shape[0]):
                    t[j, keep + int(round(slant * (j - t.shape[0] / 2) + (j // 2 % 2) * 1.5)) :] = 0
                t = t[:, : keep + t.shape[0] // 4 + 2]
            n += 1
            col = [np.nonzero(c)[0].mean() for c in t.T[t.shape[1] // 3 : t.shape[1] * 3 // 5] if c.any()]
            row.append((t, round(x), round(y - np.mean(col) + rng.uniform(-0.8, 0.8))))
            # the next begins between two skulls, so no number is on a joint, and lies over this one's end or under it
            x = 32 * np.floor((x + t.shape[1] - 1) / 32) + rng.uniform(-3, 2)
        order = rng.permutation(len(row))
        for q in order:
            lay(bone(row[q][0]), *row[q][1:])
        laid.append([row[q] for q in order])

    def lies(r, x0, x1):
        """The bone on top at those columns of a row, as its rows of tones there and where they start."""
        for t, bx, by in reversed(laid[r]):
            a, b = max(0, x0) - bx, min(32 * ACROSS, x1) - bx
            if a >= 0 and b <= t.shape[1] and t[:, a:b].any(0).all():
                return t[:, a:b], by
        for t, bx, by in reversed(laid[r]):
            c = (x0 + x1) // 2 - bx
            if 0 <= c < t.shape[1] and t[:, c].any():
                return t[:, c : c + 1], by
        return None, None

    # the skulls, each stood on the bone below it
    pick = np.concatenate([rng.permutation(30), rng.permutation(30), rng.permutation(30)])[:65]
    marks, jaws = [], {}
    whose = np.full((-(-H // 4) + 9, 32 * ACROSS), -1)  # the skull on top at each art pixel
    for r in range(5):
        for k in rng.permutation(ACROSS):
            i = r * ACROSS + k
            jawless = rng.random() < 0.2
            t, mid, parts_at = another(skulls[pick[i]], jawless, rng.normal(0, 4.5), int(rng.choice([0, 0, 0, 1, 1, 2], p=[0.2, 0.2, 0.2, 0.15, 0.15, 0.1])))
            under, by = lies(r, jaw[k] - 5, jaw[k] + 6)
            solid = np.nonzero((under > 0).all(1))[0] if under is not None else [0]
            ground = by + solid[0] if under is not None else mids[r] - 4
            ground = min(max(ground, mids[r] - 6.5), mids[r] - 5)
            x, y = round(jaw[k] + 0.5 - mid + rng.uniform(-1.2, 1.2)), round(ground + 1 - t.shape[0])
            lay(t, x, y)
            edge = nd.binary_dilation(np.pad(t, 1, constant_values=-1) >= 0)
            for j, i in zip(*np.nonzero(edge)):
                if 0 <= x - 1 + i < whose.shape[1] and 0 <= y - 1 + j:
                    whose[y - 1 + j, x - 1 + i] = -1  # its dark edge is nobody's
            for j, i in zip(*np.nonzero(t >= 0)):
                if 0 <= x + i < whose.shape[1] and 0 <= y + j:
                    whose[y + j, x + i] = r * ACROSS + k
            jaws[r * ACROSS + k] = y + parts_at if parts_at else 0
            marks.append((r, k, ground))
    # the numbers, in brown ink that has sunk into the bone, which is worn pale round them
    for r, k, ground in marks:
        g = [DIGITS[int(d)] for d in str(k + 1)]
        wide = sum(len(d[0]) + 1 for d in g) - 1
        at = jaw[k] - wide // 2
        under, by = lies(r, at - 1, at + wide + 1)
        rows = np.nonzero((under > 0).all(1))[0] if under is not None else np.array([0])
        up = max(int(round((max(ground + 1, by + rows[0]) + by + rows[-1]) / 2 - 2.5)), int(ground) + 2)
        up = min(max(up, round(ground) + 3), int(mids[r]) + 1)
        if r == 4:
            up = min(up, int(H / U) - 7)
        dots = [(at + sum(len(e[0]) + 1 for e in g[:q]) + i, up + j) for q, d in enumerate(g) for j, line in enumerate(d) for i, v in enumerate(line) if v == "#"]
        near = {(i + a, j + b) for i, j in dots for a in (-1, 0, 1) for b in (-1, 0, 1)}

        def spot(i, j):
            return slice(max(0, int(np.ceil(j * U))), int(np.ceil((j + 1) * U))), slice(max(0, int(np.ceil(i * U))), int(np.ceil((i + 1) * U)))

        for i, j in near:
            if j > ground + 0.5:
                wall[spot(i, j)] = np.maximum(wall[spot(i, j)], TONES[3])
                if 0 <= i < whose.shape[1]:
                    whose[j, i] = -1
        for i, j in dots:
            wall[spot(i, j)] = [36, 21, 11]
    Image.fromarray(wall.clip(0, 255).astype("uint8")).save(OUT, quality=78, method=6)
    # each skull: the row it starts on, the row its jaw parts at (0: no jaw), and from and to across for every row
    cuts = []
    for q in range(5 * ACROSS):
        ys = np.nonzero((whose == q).any(1))[0]
        cut = [int(ys[0]), int(jaws[q])]
        for y in range(ys[0], ys[-1] + 1):
            xs = np.nonzero(whose[y] == q)[0]
            cut += [int(xs[0]), int(xs[-1]) + 1] if len(xs) else [0, 0]
        cuts.append(cut)
    OUT.with_name("skull-cuts.js").write_text(
        "/* Made by tools/bake-skull-wall.py with skull-wall-13.webp; never edit it by hand. Each skull of the wall, left to right\n"
        "   and down, in the art's own pixels: its first row, the row its jaw parts at (0: it has none), then from and to for\n"
        "   every row down it. */\n"
        f"(typeof self === \"object\" ? self : globalThis).CatacombsSkullCuts = {{ px: {U}, skulls: [\n"
        + ",\n".join(json.dumps(c, separators=(",", ":")) for c in cuts)
        + "\n] };\n"
    )
    print(OUT, W, H, OUT.stat().st_size)


main()
