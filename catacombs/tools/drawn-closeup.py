"""Makes a close-up's moving frames from a picture Ric made (2026-12-19: "i like the first picture that one is good lest
use that", then "its not just a picture of them its full on movement"), in place of the ones closeups.js traces.

Each picture, docs/mockups/catacombs/drawn/<n>.webp, is a puppet: cut into parts (head, jaw, hands, shovel, loose stones)
that move apart from each other, and bent where it is flesh (a mouth that opens, an eye that turns, fingers that work).
Each monster has its own performance, a function below. Every one is there at once, with no build-up, and has its
strongest pose by 0.3 s, the moment "Still picture" shows. Each frame is laid out from the full-size picture and only
then put through pixelate-closeup.py, so its pixels never turn or stretch.

    python3 catacombs/tools/drawn-closeup.py [50 15 55 21]   writes drawn/<n>-0/1/2.webp (phone, computer, phone on its
                                                          side) and drawn/meta.json (lengths, frame times, and `own`: they shake
                                                          themselves, so the player must not shake them again)
    python3 catacombs/tools/drawn-closeup.py --look 50    a sheet of every other frame, to look at (drawn/look-50.png)
    node catacombs/tools/make-closeups.mjs                then copies them into the game (its DRAWN list)

Needs Pillow and numpy. Points are in the picture's own pixels.
"""
import importlib.util, json, math, multiprocessing, pathlib, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = pathlib.Path(__file__).resolve().parent
DRAWN = HERE.parents[1] / "docs/mockups/catacombs/drawn"
spec = importlib.util.spec_from_file_location("pixelate", HERE / "pixelate-closeup.py")
P = importlib.util.module_from_spec(spec)
spec.loader.exec_module(P)
SHAPES, COLS, FPS = [(190, 404), (320, 190), (410, 190)], 6, 60  # 60 since Ric found 24 "pretty choppy"
BIG = [2, 3, 3]  # laid out this much larger, then shrunk


# ---- small tools ----
def at(t, *keys):
    """A value over time through (time, value) pairs, in one flowing curve: it slows only where it turns back, and never
    stops at a pair it is just passing through (stop and go between poses is what looks choppy)."""
    if t <= keys[0][0]:
        return keys[0][1]
    if t >= keys[-1][0]:
        return keys[-1][1]
    d = [(v - u) / (b - a) for (a, u), (b, v) in zip(keys, keys[1:])]
    m = [0.0] + [2 * p * q / (p + q) if p * q > 0 else 0.0 for p, q in zip(d, d[1:])] + [0.0]
    for i, ((a, u), (b, v)) in enumerate(zip(keys, keys[1:])):
        if t <= b:
            g = b - a
            x = (t - a) / g
            return (u * (1 + 2 * x) * (1 - x) ** 2 + v * x * x * (3 - 2 * x) + g * (m[i] * x * (1 - x) ** 2 - m[i + 1] * x * x * (1 - x)))


def wander(t, seed, speed=9.0):
    """-1 to 1, drifting smoothly: a shake with no steps in it."""
    return (math.sin(t * speed * 5.1 + seed * 2.4) + math.sin(t * speed * 7.7 + seed * 5.3)) / 2


def slow(t):
    """The fright itself at full speed, the rest a little slower, so it can be seen."""
    return t if t < 0.14 else 0.14 + (t - 0.14) * 0.85


def bump(x, y, cx, cy, r, ry=None):
    """1 at a point, 0 from r out, smooth between."""
    return np.clip(1 - ((x - cx) / r) ** 2 - ((y - cy) / (ry or r)) ** 2, 0, 1) ** 2


def nudge(cx, cy, r, dx, dy, ry=None):
    """Bend: push what is round a point by (dx, dy)."""
    def f(x, y):
        w = bump(x, y, cx, cy, r, ry)
        return x - dx * w, y - dy * w
    return f


def swell(cx, cy, r, k):
    """Bend: make what is round a point bigger (k > 0)."""
    def f(x, y):
        w = 1 - k * bump(x, y, cx, cy, r)
        return cx + (x - cx) * w, cy + (y - cy) * w
    return f


def mouth(cx, half, soft, top, low, slope, shut):
    """Bend: close a mouth drawn open. `top` and `low` are the edges of the two rows of teeth at cx; `shut` 1 brings them
    together, 0 is as drawn, below 0 opens it wider. Everything under it rides along, fading out past the cheeks."""
    def f(x, y):
        w = np.clip((half + soft - np.abs(x - cx)) / soft, 0, 1)
        w = w * w * (3 - 2 * w)
        a, b = top + slope * (x - cx), low + slope * (x - cx)
        g = (b - a) * 0.9 * shut * w
        inside = a + (y - a) * (b - a) / np.maximum(b - a - g, 1)
        return x, np.where(y <= a, y, np.where(y >= b - g, y + g, inside))
    return f


class Part:
    """A piece of the picture, with nothing round it. Colours are kept multiplied by how solid they are."""
    def __init__(self, im, mask, box=None):
        self.box = box or mask.getbbox()
        m = np.asarray(mask.crop(self.box), np.float32)[..., None] / 255
        self.a = np.pad(np.concatenate([np.asarray(im.crop(self.box), np.float32) * m, m], -1), ((1, 1), (1, 1), (0, 0)))

    def draw(self, out, cam, pin, to, s, turn=0.0, bends=(), dim=1.0):
        """Lay it on `out`: the picture's point `pin` goes to the screen's `to`, at scale s, turned; then the camera."""
        k, (qx, qy), (ox, oy), z = cam
        H, W = out.shape[:2]
        px, py = ((to[0] - qx) * k + qx + ox) * z, ((to[1] - qy) * k + qy + oy) * z
        S, co, si = s * k * z, math.cos(turn), math.sin(turn)
        x0, y0, x1, y1 = self.box
        pad = 90 if bends else 2
        cs = [((x - pin[0]) * S, (y - pin[1]) * S) for x in (x0 - pad, x1 + pad) for y in (y0 - pad, y1 + pad)]
        xs, ys = [px + a * co - b * si for a, b in cs], [py + a * si + b * co for a, b in cs]
        X0, X1 = max(0, int(min(xs))), min(W, int(max(xs)) + 2)
        Y0, Y1 = max(0, int(min(ys))), min(H, int(max(ys)) + 2)
        if X0 >= X1 or Y0 >= Y1:
            return
        Y, X = np.mgrid[Y0:Y1, X0:X1].astype(np.float32)
        X, Y = X + 0.5 - px, Y + 0.5 - py
        x, y = pin[0] + (X * co + Y * si) / S, pin[1] + (-X * si + Y * co) / S
        for b in bends:
            x, y = b(x, y)
        x, y = x - x0 + 0.5, y - y0 + 0.5  # + 1 for the empty edge, less half a pixel
        h, w = self.a.shape[:2]
        x, y = np.clip(x, 0, w - 1.001), np.clip(y, 0, h - 1.001)
        i, j = x.astype(np.int32), y.astype(np.int32)
        u, v = (x - i)[..., None], (y - j)[..., None]
        f, n = self.a.reshape(-1, 4), j * w + i
        c = (f[n] * (1 - u) + f[n + 1] * u) * (1 - v) + (f[n + w] * (1 - u) + f[n + w + 1] * u) * v
        d = out[Y0:Y1, X0:X1]
        out[Y0:Y1, X0:X1] = d * (1 - c[..., 3:]) + c[..., :3] * dim


def poly(size, *shapes):
    m = Image.new("L", size)
    for s in shapes:
        ImageDraw.Draw(m).polygon(s, fill=255)
    return m


def lit(im, area, over, grow=9):
    """The lit pixels of an area, its gaps closed, with the dark line round them."""
    m = Image.fromarray(((np.asarray(im).max(-1) > over) * 255).astype(np.uint8))
    m = Image.composite(m, Image.new("L", im.size), area)
    m = m.filter(ImageFilter.MaxFilter(grow)).filter(ImageFilter.MinFilter(max(3, grow - 4)))
    return Image.composite(m, Image.new("L", im.size), area)


def without(im, *masks):
    """The picture with those areas gone to black."""
    im = im.copy()
    for m in masks:
        im.paste((0, 0, 0), (0, 0), m)
    return im


def stones(im, boxes, over):
    out = []
    for b in boxes:
        area = Image.new("L", im.size)
        area.paste(255, b)
        out.append(Part(im, lit(im, area, over, 5)))
    return out


def burst(out, cam, bits, t, t0, where, s, n, seed, speed, life=0.34, up=0.0, near=2.0):
    """Loose pieces thrown at you from a point of the screen, growing as they come."""
    e = t - t0
    if not 0 <= e <= life:
        return
    r = random.Random(seed)
    for _ in range(n):
        an, v, b = r.uniform(0, math.tau), speed * r.uniform(0.55, 1) * 1.9, r.choice(bits)
        spin, big = r.uniform(-11, 11), r.uniform(0.25, 1)
        x = where[0] + math.cos(an) * v * e
        y = where[1] + (math.sin(an) * v - up) * e + 260 * e * e
        pin = ((b.box[0] + b.box[2]) / 2, (b.box[1] + b.box[3]) / 2)
        b.draw(out, cam, pin, (x, y), s * (0.35 + near * big * e / life), spin * e)


def jolts(t, *hits):
    """The whole screen knocked, dying away, at each (time, size in pixels)."""
    x = y = 0.0
    for h, a in hits:
        if t >= h:
            g = a * math.exp(-(t - h) * 13)
            x, y = x + g * math.sin((t - h) * 71 + 1), y + g * math.cos((t - h) * 89)
    return x, y


def hand(out, cam, part, side, w, y, s, t, land, again=None, curl=0.0, tips=()):
    """A hand thrown onto the screen's edge at `land`, let go and slammed down again at `again`, its fingers working."""
    x0, y0, x1, y1 = part.box
    off = at(t, (land - 0.05, 1), (land, 0))
    if again:
        off = max(off, at(t, (again - 0.17, 0), (again - 0.07, 0.5), (again, 0)))
    if off >= 0.99:
        return
    squeeze = 1 + 0.05 * math.exp(-max(0, t - land) * 14) * math.cos((t - land) * 60)
    wide = (x1 - x0) * s
    pin, to = ((x0, (y0 + y1) / 2), (-1.5 - off * wide, y)) if side < 0 else ((x1, (y0 + y1) / 2), (w + 1.5 + off * wide, y))
    bends = [nudge(px, py, 95, side * 5 * math.sin(t * 23 + i * 1.7), curl * math.sin(t * 19 + i * 1.9), 34) for i, (px, py) in enumerate(tips)]
    part.draw(out, cam, pin, to, s * squeeze, side * (0.16 * off + 0.03 * math.sin(t * 9 + side)), bends)


# ---- 50, the buried man: screams, crunches down on the stone in his mouth, spits it at you and swallows the screen ----
def cut50(im):
    z, left = im.size, [(0, 150), (285, 150), (285, 612), (0, 612)]
    right = [(1140, 268), (1140, 350), (1115, 380), (1100, 400), (1098, 435), (1075, 455), (1072, 480), (1077, 505), (1064, 540),
             (1062, 560), (1075, 592), (1095, 615), (1100, 650), (1112, 690), (1115, 718), (1130, 733), (1215, 730), (1343, 730), (1343, 268)]
    rocks = [(338, 595, 446, 695), (390, 508, 432, 542), (505, 684, 578, 756), (487, 650, 512, 680)]
    L, R = poly(z, left), poly(z, right)
    bits = stones(im, rocks, 45)
    face = np.asarray(without(im, L, R), np.float32).copy()
    for a, b, c, d in rocks:
        face[b:d, a:c] = 0
    face *= np.clip((1130 - np.arange(z[0])) / 170, 0, 1)[None, :, None]  # his coat into the dark, where the hand was
    return {"face": Part(Image.fromarray(face.astype(np.uint8)), Image.new("L", z, 255)), "bits": bits,
            "left": Part(im, lit(im, L, 38, 15)), "right": Part(im, lit(im, R, 38, 15))}


def play50(out, p, k, w, h, t, z):
    t = slow(t)
    s, c = [(0.5, (674, 380)), (0.2515, (672, 378)), (0.2515, (672, 378))][k]
    hs, hy = [(0.25, (0.80, 0.86)), (0.2515, (0.505, 0.667)), (0.2515, (0.505, 0.667))][k]
    to = (w / 2, h / 2)
    m = (to[0] + (735 - c[0]) * s, to[1] + (560 - c[1]) * s)  # his mouth, on the screen
    e = max(0, t - 1.12) / 0.24
    shut = at(t, (0, 0.95), (0.05, -0.12), (0.5, -0.05), (0.56, 0.9), (0.66, 0.8), (0.71, -0.3), (1.12, -0.12), (1.25, -0.45))
    shut += 0.07 * math.sin(t * 57) * (0.07 < t < 0.5 or 0.74 < t < 1.12)
    near = at(t, (0, 1.08), (0.05, 1.2), (0.12, 1.08), (0.5, 1.13), (0.62, 1.1), (0.71, 1.26), (0.8, 1.18), (1.12, 1.26)) * (1 + 2.6 * e * e)
    j = jolts(t, (0.04, 5), (0.13, 4), (0.56, 3), (0.71, 7), (0.95, 4))
    cam = (near, m, (j[0] + (w / 2 - m[0]) * min(1, e), j[1] + (h / 2 - m[1]) * min(1, e)), z)
    look = at(t, (0, -15), (0.08, -15), (0.12, 14), (0.18, 14), (0.22, 0), (0.56, 0), (0.6, 12), (0.68, -10), (0.71, 0))
    turn = at(t, (0, 0.10), (0.05, -0.05), (0.3, 0.03), (0.5, -0.04), (0.6, 0.11), (0.71, -0.07), (1.12, 0.04)) + 0.012 * math.sin(t * 43)
    squint = at(t, (0.5, 0), (0.56, -0.3), (0.66, -0.3), (0.71, 0.42), (1.3, 0.3))
    p["face"].draw(out, cam, c, to, s, turn, [
        mouth(700, 190, 120, 498, 606, -0.22, shut), nudge(774, 219, 50, look, 1.5 * math.sin(t * 61)),
        swell(774, 222, 110, 0.12 + squint), nudge(680, 170, 190, 0, at(t, (0, 14), (0.05, -10), (0.5, 0), (0.56, 20), (0.71, -16)), 70)])
    burst(out, cam, p["bits"], t, 0.02, m, s, 9, 4, w * 1.1)
    burst(out, cam, p["bits"], t, 0.70, m, s, 18, 11, w * 1.5, 0.42)
    hc = (1 + 0.04 * (near - 1) + 1.4 * e * e, (w / 2, h / 2), (j[0] * 0.6, j[1] * 0.6), z)
    hand(out, hc, p["left"], -1, w, hy[0] * h, hs, t, 0.03, 0.71, 7, [(90, 200), (70, 300), (60, 390), (85, 485)])
    hand(out, hc, p["right"], 1, w, hy[1] * h, hs, t, 0.12, 0.95, 7, [(1260, 310), (1275, 420), (1280, 515), (1250, 615)])


# ---- 15, the wall dead: the whole wall rattles, his teeth chatter, he cocks his head, and he bites ----
def cut15(im):
    z = im.size
    skull = [(575, 0), (530, 40), (495, 100), (478, 170), (476, 240), (470, 280), (461, 300), (463, 345), (485, 375), (500, 385), (520, 390),
             (555, 390), (562, 440), (558, 470), (572, 495), (600, 515), (640, 523), (675, 528), (705, 531), (738, 543), (765, 535),
             (792, 524), (801, 470), (815, 448), (855, 445), (880, 458), (905, 445), (935, 410), (946, 385), (937, 340), (962, 290), (987, 220),
             (988, 150), (968, 80), (930, 30), (905, 0)]
    jaw = [(496, 385), (500, 480), (490, 545), (518, 600), (522, 640), (560, 690), (595, 722), (640, 728), (690, 736), (735, 723), (800, 662),
           (832, 625), (836, 580), (882, 462), (852, 450), (812, 490), (797, 530), (767, 546), (738, 552), (700, 541), (640, 536), (600, 529),
           (565, 510), (553, 470), (548, 400), (530, 385)]
    left = [[(70, 300), (105, 262), (180, 259), (192, 268), (234, 325), (234, 347), (215, 344), (165, 302), (120, 302), (80, 312)],
            [(25, 388), (60, 345), (80, 335), (150, 318), (165, 318), (235, 345), (252, 355), (252, 382), (232, 388), (205, 386), (160, 367), (85, 382), (40, 398)],
            [(15, 460), (60, 425), (150, 398), (245, 390), (268, 405), (268, 437), (245, 446), (165, 446), (80, 466), (25, 476)],
            [(38, 530), (80, 508), (165, 487), (235, 455), (265, 453), (275, 480), (262, 502), (190, 528), (95, 546), (45, 546)],
            [(130, 595), (150, 582), (200, 585), (205, 550), (230, 510), (262, 503), (245, 560), (237, 572), (217, 625), (190, 632), (135, 607)],
            [(225, 383), (256, 383), (264, 457), (225, 457)]]
    right = [[(1110, 362), (1118, 335), (1155, 285), (1170, 278), (1240, 278), (1276, 315), (1270, 326), (1235, 319), (1222, 306), (1165, 316), (1137, 360)],
             [(1093, 370), (1130, 360), (1190, 338), (1205, 336), (1275, 360), (1321, 400), (1310, 416), (1270, 396), (1190, 380), (1135, 403), (1105, 406), (1093, 395)],
             [(1078, 415), (1110, 405), (1195, 412), (1210, 416), (1290, 440), (1331, 470), (1326, 491), (1290, 482), (1200, 462), (1110, 463), (1085, 447)],
             [(1073, 475), (1110, 474), (1185, 505), (1260, 520), (1309, 540), (1306, 561), (1245, 563), (1170, 548), (1095, 516), (1076, 508)],
             [(1083, 520), (1095, 520), (1125, 560), (1147, 570), (1162, 605), (1205, 598), (1221, 612), (1175, 642), (1150, 650), (1130, 630), (1105, 580)],
             [(1078, 400), (1110, 400), (1107, 480), (1082, 480)]]
    chips = [(418, 553, 468, 596), (392, 500, 428, 533), (888, 574, 922, 630), (910, 484, 934, 502), (920, 555, 941, 573)]
    S, J, L, R = poly(z, skull), poly(z, jaw), poly(z, *left), poly(z, *right)
    bits = stones(im, chips, 120)
    soft = [m.filter(ImageFilter.MaxFilter(7)) for m in (L, R)]
    wall = np.asarray(without(im, S, J, *soft), np.float32).copy()
    for a, b, c, d in chips:
        wall[b:d, a:c] = 0
    # the picture's wall stops dead at 168 and 1176: carry it on, mirrored, into the dark
    wall[:, :168] = wall[:, 168:336][:, ::-1] * np.linspace(0.12, 0.6, 168)[None, :, None]
    wall[:, 1176:] = wall[:, 1008:1176][:, ::-1] * np.linspace(0.6, 0.12, 168)[None, :, None]
    eyes = without(im, poly(z, [(596, 240), (626, 240), (626, 270), (596, 270)], [(806, 279), (836, 279), (836, 309), (806, 309)]))
    return {"wall": Part(Image.fromarray(wall.astype(np.uint8)), Image.new("L", z, 255)), "skull": Part(im, S), "blind": Part(eyes, S),
            "jaw": Part(im, J), "left": Part(im, lit(im, L, 34, 9)), "right": Part(im, lit(im, R, 34, 9)), "bits": bits}


def play15(out, p, k, w, h, t, z):
    s, c = [(0.5, (722, 380)), (0.2515, (672, 378)), (0.31, (672, 378))][k]
    hs, hy = [(0.25, (0.74, 0.86)), (0.2515, (0.60, 0.64)), (0.2515, (0.60, 0.64))][k]
    t, to = slow(t), (w / 2, h / 2)
    m = (to[0] + (680 - c[0]) * s, to[1] + (560 - c[1]) * s)
    e = max(0, t - 0.98) / 0.26
    chat = 0.36 < t < 0.64
    down = at(t, (0, -72), (0.05, 16), (0.12, 0), (0.36, -72), (0.64, -72), (0.9, -66), (1.0, 45), (1.1, 60), (1.17, 60), (1.23, -78))
    if chat:
        down = -38 - 34 * math.cos((t - 0.36) * math.tau / 0.07)
    near = at(t, (0, 1.08), (0.05, 1.2), (0.12, 1.1), (0.36, 1.12), (0.64, 1.1), (0.9, 1.1), (0.98, 1.14)) * (1 + 1.5 * min(1, e) ** 1.5)
    rattle = 1 if t < 0.64 else 0.25 if t < 0.95 else 1.4
    j = jolts(t, (0.04, 5), (0.11, 4), (0.4, 3), (0.5, 3), (0.6, 3), (1.0, 6))
    cam = (near, m, (j[0] + (w / 2 - m[0]) * min(1, e), j[1] + (h / 2 - m[1]) * min(1, e)), z)
    back = (1 + (near - 1) * 0.35, (w / 2, h / 2), (j[0] * 0.5, j[1] * 0.5), z)
    heads = [(255, 125, 105), (388, 128, 78), (388, 350, 78), (318, 468, 95), (1105, 135, 105), (1010, 150, 70), (1062, 382, 90), (975, 420, 70), (1062, 575, 70)]
    shake = [nudge(x, y, R, 9 * rattle * wander(t, x), 9 * rattle * wander(t, y + 7)) for x, y, R in heads]
    p["wall"].draw(out, back, c, to, s, 0, shake, 0.85)
    cock = at(t, (0, -0.09), (0.05, 0.05), (0.12, 0), (0.36, 0.02), (0.64, 0), (0.76, 0.25), (0.92, 0.25), (1.0, -0.06))
    cock += 0.02 * math.sin(t * 90) * chat
    if k == 0:
        cock *= 0.6
    tip = (to[0] + at(t, (0.64, 0), (0.76, 6), (0.92, 6), (1.0, 0)), to[1] + min(0, down) * 0.02 - abs(cock) * 300 * s)  # a tilted head rises, so its cut top stays off the screen
    co, si = math.cos(cock), math.sin(cock)
    p["jaw"].draw(out, cam, c, (tip[0] - si * down * s, tip[1] + co * down * s), s, cock + 0.0006 * down)
    awake = not (t < 0.06 or 0.64 < t < 0.70 or 0.74 < t < 0.78)  # the lights in his eyes: out, on you, out, on you
    glint = at(t, (0, 0), (0.12, 0.5), (0.3, 0), (0.9, 0), (1.0, 0.65))
    p["skull" if awake else "blind"].draw(out, cam, c, tip, s, cock, [swell(611, 255, 40, glint), swell(821, 294, 40, glint)])
    burst(out, cam, p["bits"], t, 0.02, (w / 2, h / 2), s, 14, 3, w * 1.3)
    burst(out, cam, p["bits"], t, 0.38, m, s, 9, 8, w * 0.8)
    burst(out, cam, p["bits"], t, 0.98, m, s, 12, 5, w * 1.5)
    hc = (1 + 1.2 * e * e, (w / 2, h / 2), (j[0] * 0.6, j[1] * 0.6), z)
    tap = 13 if t > 0.5 else 6
    hand(out, hc, p["left"], -1, w, hy[0] * h, hs, t, 0.03, None, tap, [(80, 290), (70, 370), (60, 445), (80, 525)])
    hand(out, hc, p["right"], 1, w, hy[1] * h, hs, t, 0.11, 0.92, tap, [(1250, 300), (1280, 385), (1290, 465), (1270, 545)])


# ---- 55, the third man: his head snaps up, his mouth opens further than it should, and he brings the shovel down on you ----
def cut55(im):
    z = im.size
    shovel = [(48, 170), (62, 85), (90, 58), (200, 52), (270, 85), (345, 160), (412, 220), (350, 288), (348, 308), (424, 384), (733, 697),
              (650, 697), (383, 430), (366, 402), (278, 352), (207, 417), (150, 385), (70, 270)]
    grip = [(122, 650), (150, 636), (186, 648), (190, 612), (215, 608), (262, 620), (275, 596), (312, 596), (330, 612), (358, 600), (400, 596),
            (418, 620), (422, 662), (500, 660), (508, 690), (480, 700), (420, 700), (418, 732), (380, 736), (335, 750), (240, 752), (160, 742)]
    clods = [(490, 350, 531, 387), (1104, 470, 1138, 507), (1058, 512, 1084, 538), (306, 456, 328, 474), (520, 415, 545, 434)]
    V, G = poly(z, shovel), poly(z, grip)
    bits = stones(im, clods, 40)
    a = np.asarray(im)
    coat = a.copy()
    wide, low = np.asarray(V.filter(ImageFilter.MaxFilter(9))) > 0, np.asarray(G.filter(ImageFilter.MaxFilter(9))) > 0
    ys, xs = np.nonzero(wide)
    coat[ys, xs] = np.where((ys > 440)[:, None], a[ys, np.maximum(xs - 100, 0)], 0)  # the coat behind the handle: more of the coat
    ys, xs = np.nonzero(low)
    coat[ys, xs] = np.where((ys < 697)[:, None], a[np.maximum(ys - 105, 0), xs], 0)
    for x0, y0, x1, y1 in clods:
        coat[y0:y1, x0:x1] = 0
    coat[697:] = 0
    # Ric's second picture of him, the same to the pixel but holding the shovel: a real arm, and the handle's lower end
    held = Image.open(DRAWN / "55-arm.webp").convert("RGB")
    arm = [(375, 633), (358, 640), (334, 675), (300, 694), (294, 756), (446, 756), (490, 702), (516, 690), (532, 670), (547, 640), (562, 614),
           (606, 585), (621, 562), (616, 545), (601, 533), (598, 514), (581, 496), (581, 470), (578, 456), (583, 440), (566, 434), (535, 417),
           (509, 420), (507, 431), (490, 423), (470, 429), (445, 454), (432, 474), (403, 499), (400, 520), (399, 590), (391, 625)]
    tool = im.copy()
    tool.paste(held.crop((0, 625, z[0], z[1])), (0, 625))
    low = [(660, 625), (795, 756), (706, 756), (575, 625)]
    return {"man": Part(Image.fromarray(coat), Image.new("L", z, 255)), "shovel": Part(tool, poly(z, shovel, low)), "arm": Part(held, poly(z, arm)), "bits": bits}


def play55(out, p, k, w, h, t, z):
    s, c, to = [(0.56, (815, 338), (w / 2, h * 0.49)), (0.2726, (655, 348), (w / 2, h / 2)), (0.2726, (655, 348), (w / 2, h / 2))][k]
    scr = lambda x, y: (to[0] + (x - c[0]) * s, to[1] + (y - c[1]) * s)
    m, HIT = scr(800, 480), 1.36
    near = at(t, (0, 1.02), (0.05, 1.15), (0.14, 1.06), (0.5, 1.12), (0.75, 1.06), (1.05, 1.05), (1.2, 1.1), (HIT, 1.28))
    j = jolts(t, (0.04, 4), (0.12, 3), (0.63, 5), (HIT, 16))
    fall = at(t, (HIT, 0), (1.72, 1))  # you go down: the picture slides up past you, into the dark
    j = (j[0] + 0.10 * w * fall, j[1] - 0.22 * h * fall)
    cam = (near, (m[0], m[1] - 20), j, z)
    # his head snaps about as if something else were moving it, looks at the shovel, then back at you
    nod = at(t, (0, 0.30), (0.06, -0.10), (0.15, 0.08), (0.25, -0.03), (0.36, 0.09), (0.48, -0.02), (0.60, -0.13), (0.74, -0.11), (0.86, 0.05),
             (1.06, 0.14), (1.2, 0.12), (HIT, -0.12)) + 0.008 * wander(t, 3)

    def head(x, y):  # turn his head and hat on his neck; his coat stays
        q = np.clip((640 - y) / 130, 0, 1)
        q = nod * q * q * (3 - 2 * q)
        co, si = np.cos(q), np.sin(q)
        return 810 + (x - 810) * co + (y - 610) * si, 610 - (x - 810) * si + (y - 610) * co
    shut = at(t, (0, 0.95), (0.07, 0.8), (0.2, -0.35), (0.4, -0.6), (0.56, 0.1), (0.74, 0.55), (0.9, 0.35), (1.08, -0.2), (1.22, -0.85), (HIT, -0.9))
    shut += 0.05 * wander(t, 1)
    dx = at(t, (0.40, 0), (0.47, -15), (0.66, -15), (0.74, 0))
    dy = at(t, (0, -17), (0.09, -17), (0.17, 0), (0.40, 0), (0.47, 7), (0.66, 7), (0.74, 0))
    bug = at(t, (0.1, 0), (0.18, 0.4), (0.5, 0.2), (0.9, 0.2), (1.15, 0.5))
    p["man"].draw(out, cam, c, to, s, 0, [
        head, mouth(800, 110, 90, 446, 528, 0.12, shut), nudge(752, 247, 44, dx, dy), nudge(915, 287, 44, dx, dy),
        swell(752, 247, 70, bug), swell(915, 287, 70, bug)])
    burst(out, cam, p["bits"], t, 0.02, m, s, 10, 2, w * 0.9)
    burst(out, cam, p["bits"], t, 0.18, m, s * 0.9, 12, 6, w * 0.7, 0.45)

    # The shovel leans beside him. His arm comes up from below, his fist closes on the handle, and from then on the two
    # are one piece turning about his elbow, which stays under the bottom of the screen. (On a phone there is no room for
    # the shovel beside his face: he brings it up with him.)
    elbow, blade, g = (340, 800), (215, 225), [0.36, s, s][k]
    GRAB = 0.64
    rest = scr(*elbow) if k else (w * 0.13, h * 1.04)
    come = at(t, (0.48, 1), (0.60, -0.04), (GRAB, 0))  # 1: below the screen, 0: on the handle
    if k == 0:
        come = at(t, (0.56, 1), (0.80, -0.03), (0.88, 0))
    hold = (rest[0] + at(t, (GRAB, 0), (0.68, 3), (1.08, 0.015 * w), (1.2, 0.01 * w)), rest[1] + at(t, (GRAB, 0), (0.69, 4), (1.08, -0.02 * h), (1.2, -0.01 * h)))
    turn = at(t, (GRAB, 0), (0.69, 0.05), (0.80, 0.02), (1.08, -0.21), (1.2, -0.25)) + 0.006 * wander(t, 5)
    if k == 0:  # upright, or it winds up off the side of a narrow screen
        turn = at(t, (0.60, -0.15), (0.88, 0.08), (1.08, 0.20), (1.2, 0.23)) + 0.006 * wander(t, 5)
    size = at(t, (GRAB, 1), (0.70, 1.03), (1.08, 0.90), (1.2, 0.87))
    e = min(1, max(0, (t - 1.2) / (HIT - 1.2)))
    e = e ** 2.2  # slow to leave, very fast to land
    turn += (0.42 - turn) * e
    big = size * (1 + 5.4 * e) * (1 + 0.10 * math.exp(-max(0, t - HIT) * 12) * (t >= HIT))
    S, co, si = g * big, math.cos(turn), math.sin(turn)
    vx, vy = (blade[0] - elbow[0]) * S, (blade[1] - elbow[1]) * S
    vx, vy = vx * co - vy * si, vx * si + vy * co
    tip = (hold[0] + vx, hold[1] + vy)  # the blade: from where he raised it, down into the middle of your face
    tip = (tip[0] + (w * 0.5 - tip[0]) * e, tip[1] + (h * 0.5 - tip[1]) * e)
    hold = (tip[0] - vx, tip[1] - vy)
    sc = (1 + (near - 1) * (1 - e), cam[1], j, z)
    below = (hold[0] - 0.10 * w * come, hold[1] + (400 if k else 800) * g * come)
    p["shovel"].draw(out, sc, elbow, hold if k else below, S, turn)
    p["arm"].draw(out, sc, elbow, below, S, turn - 0.35 * come * (k > 0), dim=1)
    if t >= HIT:
        burst(out, (1, (0, 0), (0, 0), z), p["bits"], t, HIT - 0.01, (w / 2, h / 2), s * 1.4, 22, 12, w * 1.6, 0.36)
        out *= at(t, (HIT, 1), (HIT + 0.05, 1), (1.70, 0.0))


# ---- 21, the washerwoman: up through the water, screams, shuts her mouth and tilts her head at you, and takes you under ----
# From one frame of a video Ric made (2026-12-25: "it looks ai. like the motion"): her face and hands are the video's, no
# movement is. 80 pixels are added on top, her cap from an earlier frame, so it is whole when she drops or tilts.
W21 = {"mouth": (690, 200, 130, 522, 606, -0.04), "eyes": [(564, 357, 62), (751, 317, 62)], "mid": 680, "hair": (190, 330), "neck": (690, 780), "chin": 700,
       "left": [(0, 500), (45, 505), (52, 425), (90, 412), (135, 420), (165, 455), (163, 400), (205, 366), (268, 372), (266, 412), (236, 438),
                (244, 530), (272, 598), (312, 588), (400, 584), (428, 612), (412, 645), (378, 676), (355, 676), (300, 668), (272, 706), (268, 752),
                (246, 752), (236, 722), (205, 740), (150, 836), (30, 836), (82, 740), (0, 690)],
       "right": [(1078, 326), (1098, 318), (1155, 348), (1168, 455), (1180, 440), (1200, 394), (1262, 398), (1268, 480), (1300, 482), (1322, 505),
                 (1316, 580), (1344, 588), (1344, 640), (1290, 702), (1262, 702), (1320, 836), (1200, 836), (1140, 700), (1100, 690), (1092, 738),
                 (1066, 738), (1068, 684), (1000, 654), (968, 664), (948, 664), (942, 632), (902, 606), (902, 572), (960, 562), (1050, 566),
                 (1086, 520), (1096, 470), (1090, 392), (1076, 370)]}
WATER = np.array([[8, 12, 16], [28, 48, 54], [72, 104, 100], [148, 178, 160], [200, 220, 196]], np.float32)


def cut21(im):
    z = im.size
    L, R = poly(z, W21["left"]), poly(z, W21["right"])
    face = np.asarray(without(im, L, R), np.float32).copy()
    y, x = np.mgrid[0:z[1], 0:z[0]].astype(np.float32)
    face *= (np.clip((z[1] - 14 - y) / 90, 0, 1) * np.clip((x - 200) / 130, 0, 1) * np.clip((1160 - x) / 130, 0, 1))[..., None]  # her shoulders into the dark: the water is drawn, not hers
    arms = np.asarray(im, np.float32) * np.clip((z[1] - 10 - y) / 90, 0, 1)[..., None]
    arms = Image.fromarray(arms.astype(np.uint8))
    return {"face": Part(Image.fromarray(face.astype(np.uint8)), Image.new("L", z, 255)), "left": Part(arms, lit(im, L, 20, 9)), "right": Part(arms, lit(im, R, 20, 9))}


def jaw21(shut):
    """Her mouth shut (1), as drawn (0) or wider (below 0). Unlike `mouth`, her whole lower face goes with the jaw and her
    cheeks take it up over their whole height: with only the mouth moving, the skin beside it bunched into a fold (Ric,
    2026-12-25). Her neck stays where it is."""
    cx, half, soft, top, low, slope = W21["mouth"]
    ease = lambda v: np.clip(v, 0, 1) ** 2 * (3 - 2 * np.clip(v, 0, 1))

    def f(x, y):
        d = np.abs(x - cx)
        g = (low - top) * 0.9 * shut * ease((half + soft - d) / soft)
        out = ease((d - 60) / 90)
        a, b = top + slope * (x - cx) - 150 * out, low + slope * (x - cx) + 70 * out
        inside = a + (y - a) * (b - a) / np.maximum(b - a - g, 1)
        q = ease((y - W21["chin"]) / 130)
        return x, np.where(y <= a, y, np.where(y >= b - g, y + g * (1 - q), inside))
    return f


def reach(out, cam, part, wrist, to, s, turn, curl, tips):
    """A hand held out at you, turning on its wrist. `curl` pulls the fingertips in to the palm."""
    (px, py) = tips[-1]
    bends = [nudge(x, y, 80, (px - x) * curl, (py - y) * curl) for x, y in tips[:-1]]
    part.draw(out, cam, wrist, to, s, turn, bends)


def drops(out, z, t, t0, seed, n, where, spread, speed, up, life, fall=900.0, fat=1.0):
    """Water thrown or dripping: hard streaks that lengthen as they fall. In screen pixels."""
    e = t - t0
    if not 0 <= e <= life * 1.6:
        return
    r, (H, W) = random.Random(seed), out.shape[:2]
    for _ in range(n):
        x0, y0 = where[0] + r.uniform(-1, 1) * spread[0], where[1] + r.uniform(-1, 1) * spread[1]
        vx, vy, own, big = r.uniform(-1, 1) * speed, -up * r.uniform(0.25, 1), life * r.uniform(0.6, 1.6), r.random() ** 2
        shade = WATER[r.choice([2, 2, 3, 3, 4])]
        if e > own:
            continue
        x, y, v = x0 + vx * e, y0 + vy * e + fall * e * e / 2, vy + fall * e
        size = (1 + 2.2 * big * (0.4 + e / own)) * fat
        tail = min(26, abs(v) * 0.022) + size
        for q in range(int(tail)):  # the head round, the tail one pixel and thinning
            f = q / tail
            a, b = x - vx * 0.022 * f * (tail > 3), y - math.copysign(q, v)
            wide = max(1.0, size * (1 - f))
            X0, X1, Y0, Y1 = int((a - wide / 2) * z), int((a + wide / 2) * z) + 1, int(b * z), int((b + 1) * z) + 1
            if X1 > 0 and Y1 > 0 and X0 < W and Y0 < H:
                out[max(0, Y0):Y1, max(0, X0):X1] = shade * (1 - 0.55 * f)


def flood(out, z, t, level, deep):
    """Everything under `level` (0 the top of the screen, 1 the bottom) is seen through moving water, its edge broken."""
    H, W = out.shape[:2]
    if level >= 1.06:
        return
    x = np.arange(W, dtype=np.float32) / z
    edge = level * H / z + 4 * np.sin(x * 0.061 + t * 17) + 2.6 * np.sin(x * 0.143 - t * 23) + 1.4 * np.sin(x * 0.37 + t * 31)
    Y, X = np.mgrid[0:H, 0:W]
    d = Y / z - edge[None, :]
    wob = (5 * np.sin(Y / z * 0.13 + t * 13) + 2.5 * np.sin(Y / z * 0.31 - t * 19 + X / z * 0.05)) * z * np.clip(d / 12, 0, 1)
    seen = out[Y, np.clip(X + wob.astype(np.int32), 0, W - 1)]
    lum = seen.mean(-1, keepdims=True) / 255
    see = np.clip(1 - d / (deep * H / z), 0, 1)[..., None]
    wet = (WATER[0] + (WATER[3] - WATER[0]) * lum) * 0.75 * see
    band = np.sin(X / z * 0.05 + 5 * np.sin(Y / z * 0.09 + t * 7) + t * 9) * np.sin(Y / z * 0.33 - t * 15)
    wet = np.where(((band > 0.86) & (d > 5))[..., None], np.maximum(wet, WATER[1] * see), wet)
    under = (d > 0)[..., None]
    foam = (d > -1.2) & (d < 1.6 + 1.8 * np.sin(X / z * 0.21 + t * 20))
    out[:] = np.where(under, wet, out)
    out[foam] = WATER[3]


def play21(out, p, k, w, h, t, z):
    t = slow(t)
    s, c = [(0.36, (680, 440)), (0.2515, (672, 450)), (0.27, (672, 455))][k]
    to, (mx, half, soft, top, low, slope) = (w / 2, h / 2), W21["mouth"]
    m = (to[0] + (mx - c[0]) * s, to[1] + ((top + low) / 2 - c[1]) * s)
    HUSH, TAKE = 0.74, 1.02
    e = min(1.0, max(0, (t - TAKE) / 0.30))
    rise = at(t, (0, 0.34), (0.055, -0.07), (0.13, 0.015), (0.22, 0)) * h  # out of the water past where she stops, and settles
    near = at(t, (0, 0.95), (0.06, 1.22), (0.16, 1.08), (HUSH - 0.06, 1.2), (HUSH + 0.08, 1.06), (TAKE, 1.05)) * (1 + 1.5 * e ** 1.6)
    j = jolts(t, (0.04, 6), (0.14, 4), (TAKE + 0.03, 6))
    loud = at(t, (0.05, 0), (0.12, 1), (HUSH - 0.05, 1), (HUSH, 0), (TAKE, 0), (TAKE + 0.06, 1))
    cam = (near, m, (j[0] + 1.4 * loud * wander(t, 2, 14) + (w / 2 - m[0]) * e, rise + j[1] + 1.4 * loud * wander(t, 9, 14) + (h * 0.42 - m[1]) * e), z)
    # a scream, then the kind face again with its head on one side, then all of it at once
    shut = at(t, (0, 0.75), (0.05, 0.55), (0.13, -0.75), (0.45, -0.5), (HUSH - 0.08, -0.65), (HUSH + 0.03, 0.92), (TAKE - 0.03, 0.96), (TAKE + 0.10, -1.2)) + 0.10 * loud * wander(t, 1, 12)
    nod = at(t, (0, 0.20), (0.06, -0.10), (0.15, 0.09), (0.26, 0.05), (0.33, -0.09), (0.45, -0.05), (0.52, 0.10), (HUSH - 0.06, 0.06), (HUSH + 0.11, -0.19), (TAKE - 0.02, -0.22), (TAKE + 0.09, 0.06))
    nod *= 0.7 if k == 0 else 1
    fly = at(t, (0, -0.8), (0.07, 0.2), (0.15, 1), (0.30, 0.25), (0.42, 0.45), (HUSH, 0.05), (TAKE, 0), (TAKE + 0.2, 1.1))  # her hair, late to everything
    h0, h1 = W21["hair"]
    (nx, ny), mid = W21["neck"], W21["mid"]

    def head(x, y):
        co, si = math.cos(nod), math.sin(nod)
        return nx + (x - nx) * co + (y - ny) * si, ny - (x - nx) * si + (y - ny) * co

    def hair(x, y):
        d = np.abs(x - mid)
        q = np.clip((d - h0) / (h1 - h0), 0, 1)
        g = q * q * (3 - 2 * q) * np.clip(y / 420, 0.15, 1.3)
        lash = np.sin(y * 0.013 - t * 15 + d * 0.006) * (10 + 16 * abs(fly))
        return x - np.sign(x - mid) * g * 85 * fly - g * lash, y + g * 95 * fly

    def strands(x, y):  # the hair over her face
        return x - 3.5 * np.sin(y * 0.021 - t * 13) * np.clip((y - 60) / 250, 0, 1), y
    a, b = W21["eyes"]
    bug = at(t, (0.05, 0), (0.12, 0.42), (HUSH - 0.05, 0.3), (HUSH + 0.05, 0.05), (TAKE, 0.05), (TAKE + 0.08, 0.5))
    roll = at(t, (0, -16), (0.10, -16), (0.19, 0), (0.44, 0), (0.50, 9), (0.60, -7), (HUSH, 0))
    big = w / 320 if k else 0.8
    # the water she brings up with her, behind her so none of it is on her face
    for i, (t0, n) in enumerate([(-0.03, 70), (0.02, 60), (0.06, 34)]):
        drops(out, z, t, t0, 30 + i, n, (w / 2, h * 0.62), (w * 0.34, h * 0.06), 330 * big, 560 * (h / 190) ** 0.5, 0.34, 1500, 1.4)
    p["face"].draw(out, cam, c, to, s, 0, [head, hair, jaw21(shut), strands,
                                         swell(*a, bug), swell(*b, bug), nudge(a[0], a[1], 40, roll * 0.7, roll), nudge(b[0], b[1], 40, roll * 0.5, roll)])
    # Her hands come up after her, one and then the other, and close on you as she takes you under.
    hc = (1, (w / 2, h / 2), (j[0] * 0.6, j[1] * 0.6), z)
    hs = [0.24, 0.2515, 0.27][k]
    for side, name, wrist, t0, tips in ((-1, "left", (110, 790), 0.03, [(110, 520), (70, 620), (60, 710), (215, 400), (390, 625), (190, 650)]),
                                        (1, "right", (1250, 790), 0.11, [(1210, 495), (1250, 600), (1290, 660), (1115, 350), (930, 590), (1140, 640)])):
        up = at(t, (t0 - 0.05, 1), (t0 + 0.03, -0.13), (t0 + 0.11, 0.03), (t0 + 0.2, 0))
        big = at(t, (t0, 0.8), (t0 + 0.05, 1.22), (t0 + 0.16, 1), (HUSH - 0.05, 1.08), (HUSH + 0.1, 0.97), (TAKE, 0.95), (TAKE + 0.16, 1.9))
        curl = at(t, (t0, -0.10), (t0 + 0.05, -0.12), (0.3, 0.05), (HUSH - 0.05, -0.06), (HUSH + 0.12, 0.12), (TAKE, 0.02), (TAKE + 0.05, -0.12), (TAKE + 0.18, 0.4))
        curl += 0.04 * loud * wander(t, 4 + side, 11)
        lean = side * at(t, (t0, 0.35), (t0 + 0.06, -0.08), (HUSH, 0.03), (TAKE, 0.05), (TAKE + 0.16, -0.32)) + 0.025 * wander(t, 6 + side, 6)
        x = w / 2 + side * (w * [0.40, 0.42, 0.40][k] - w * 0.12 * e)
        y = h * [0.93, 0.99, 1.02][k] + (h * 0.75 * up if k else h * 0.4 * up)
        reach(out, hc, p[name], wrist, (x, y), hs * big, lean, curl, tips)
    # what runs off her chin, and the water closing over
    chin = m[1] + (W21["chin"] - (top + low) / 2) * s * near
    for i in range(34):
        t0 = 0.10 + i * 0.027
        drops(out, z, t, t0, 90 + i, 3 if t0 < 0.5 else 1, (m[0], chin - 0.02 * h), (0.17 * w if k else 0.3 * w, 0.03 * h), 12, 20, 0.26, 1500, 1.2)
    lvl = at(t, (0, 0.40), (0.05, 0.72), (0.13, 1.12)) if t < 0.2 else at(t, (TAKE + 0.02, 1.12), (TAKE + 0.12, 0.80), (TAKE + 0.30, -0.12))
    flood(out, z, t, lvl, 0.75)
    out *= at(t, (TAKE + 0.24, 1), (TAKE + 0.36, 0))


BLUR = {55: (1.20, 1.37)}  # the swing: each frame is several moments laid together, as a camera's would be

# n: (cut, play, length, ramps)
CAST = {50: (cut50, play50, 1.57, [1, 12, 4, 5]), 15: (cut15, play15, 1.44, [3, 12]), 55: (cut55, play55, 1.72, [13, 6, 12, 4]),
        21: (cut21, play21, 1.58, [13, 7, 3, 5, 6])}


def times(d):
    """The first instants at 60 a second, since they are the fright, then FPS a second."""
    T = [0, 1 / 60, 2 / 60, 0.05]
    while T[-1] + 1 / FPS < d:
        T.append(T[-1] + 1 / FPS)
    return [round(t, 4) for t in T]


def sheet_of(job):
    n, k, look = job
    cut, play, d, ramps = CAST[n]
    (w, h), z, R, T = SHAPES[k], BIG[k], P.ramps(), times(d)
    parts = cut(Image.open(DRAWN / f"{n}.webp").convert("RGB"))
    if look:
        T = [0] + T[3::4]
    cols = 8 if look else COLS
    sheet = Image.new("RGB", (w * cols, h * math.ceil(len(T) / cols)))
    for i, t in enumerate(T):
        a, b = BLUR.get(n, (9, 9))
        moments = [t + u / 90 for u in (0, 0.33, 0.67)] if a <= t < b - 0.02 else [t]
        big = np.zeros((h * z, w * z, 3), np.float32)
        for u in moments:
            one = np.zeros_like(big)
            play(one, parts, k, w, h, u, z)
            big += one / len(moments)
        pic, _ = P.pixelate(Image.fromarray(np.clip(big, 0, 255).astype(np.uint8)), w, h, R, ramps, len(ramps), 7, False, "cover", 0, 0.14)  # half the checker: at 60 a second a full one crawls
        sheet.paste(pic, (i % cols * w, i // cols * h))
    if look:
        sheet.save(DRAWN / f"look-{n}-{k}.png")
        return f"look-{n}-{k}.png"
    out = DRAWN / f"{n}-{k}.webp"
    sheet.save(out, "WEBP", lossless=True, quality=80, method=4)
    return f"{out.name}: {len(T)} frames, {out.stat().st_size // 1024} KB"


if __name__ == "__main__":
    look = "--look" in sys.argv
    who = [int(a) for a in sys.argv[1:] if a.isdigit()] or list(CAST)
    with multiprocessing.Pool(min(9, multiprocessing.cpu_count())) as pool:
        for line in pool.imap_unordered(sheet_of, [(n, k, look) for n in who for k in range(3)]):
            print(line, flush=True)
    if not look:
        (DRAWN / "meta.json").write_text(json.dumps({n: {"d": c[2], "t": times(c[2]), "own": 1} for n, c in CAST.items()}) + "\n")
