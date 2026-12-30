"""Makes the close-up surfaces in untitled/textures/: eight kinds of ground that tile, and the leaves.

    python untitled/tools/textures.py [preview.png]

Every one starts as a shape (how far each point sticks out, in metres); its color, its shading and the way it catches
the sun all come from that shape, which is what makes it read as rock. Nothing is a photograph. Needs numpy and Pillow.
"""
import math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / "textures"; OUT.mkdir(exist_ok=True)
N = 1024
rng = np.random.default_rng(29)
yy, xx = np.mgrid[0:N, 0:N].astype("f4") / N


def noise(lo, hi, slope=1.6, sx=1.0, sy=1.0):
    """Tiling noise with detail from lo to hi waves across; sx, sy squash it (sy < 1 draws it out down the wall)."""
    fy = np.fft.fftfreq(N)[:, None] * N / sy; fx = np.fft.rfftfreq(N)[None] * N / sx; f = np.hypot(fx, fy)
    a = np.where((f >= lo) & (f <= hi), np.maximum(f, 1e-3) ** -slope, 0)
    z = np.fft.irfft2(np.fft.rfft2(rng.standard_normal((N, N))) * a, (N, N)); return (z / z.std()).astype("f4")
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def blur(a, r):
    f = np.fft.rfftfreq(N)[None] ** 2 + np.fft.fftfreq(N)[:, None] ** 2
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * r) ** 2 * f), (N, N)).astype("f4")
def mixc(a, b, t): return a + (np.asarray(b, "f4") - a) * t[..., None]
def cells(n, wx=0, wy=0):
    """Scattered points, tiling: distance to the nearest and the next, and the nearest one's own number."""
    p = rng.random((n, n, 2)); idn = rng.random((n, n)); u, v = ((xx + wx) % 1) * n, ((yy + wy) % 1) * n; i, j = u.astype(int), v.astype(int)
    d1 = np.full((N, N), 9., "f4"); d2 = d1.copy(); who = np.zeros((N, N), "f4")
    for b in (-1, 0, 1):
        for a in (-1, 0, 1):
            q = p[(j + b) % n, (i + a) % n]; d = np.hypot(i + a + q[..., 0] - u, j + b + q[..., 1] - v); near = d < d1
            d2 = np.where(near, d1, np.minimum(d2, d)); who = np.where(near, idn[(j + b) % n, (i + a) % n], who); d1 = np.minimum(d1, d)
    return d1, d2, who


def shards(h, c, n, keep, tall, tints, flat=.5):
    """Broken stones lying on what is there: straight-sided, each tipped its own way, never round. n across the tile."""
    p = rng.random((n, n, 2)) * .8 + .1; own = rng.random((n, n, 5)); w = noise(6, 90, 1.5) * .05; u, v = (xx * n + w), (yy * n + w); i, j = np.floor(u).astype(int), np.floor(v).astype(int)
    d1 = np.full((N, N), 9., "f4"); d2 = d1.copy(); dx = np.zeros((N, N), "f4"); dy = dx.copy(); who = np.zeros((N, N, 5), "f4")
    for b in range(-2, 3):
        for a in range(-2, 3):
            J, I = (j + b) % n, (i + a) % n; q = p[J, I]; X, Y = u - (i + a + q[..., 0]), v - (j + b + q[..., 1]); d = np.maximum(np.maximum(np.abs(X), np.abs(Y)), np.abs(X * .72 + Y * .72) * 1.05); m = d < d1
            d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1); dx = np.where(m, X, dx); dy = np.where(m, Y, dy); who = np.where(m[..., None], own[J, I], who)
    on = who[..., 0] < keep; size = .24 + .26 * who[..., 1]; edge = np.minimum(d2 - d1, (size - d1) * 1.4); st = on * ss(.0, .05, edge); cell = 1. / n
    top = (flat + who[..., 2] * .8 + (who[..., 3] - .5) * 2.2 * dx + (who[..., 4] - .5) * 2.2 * dy) * tall + noise(20, 240, 1.3) * tall * .05
    h = h * (1 - st) + np.maximum(h + tall * .1, top * ss(0, .13, edge) + h * .3) * st; pick = (who[..., 2] * 7.3) % 1; col = np.zeros((N, N, 3), "f4")
    for k, t in enumerate(tints): col = np.where((np.floor(pick * len(tints)) == k)[..., None], np.array(t, "f4"), col)
    c = c * (1 - .55 * on * ss(-.13, .0, edge) * (1 - st))[..., None]
    return h, c * (1 - st[..., None]) + col * ((.86 + .3 * who[..., 3]) * st * (1 + noise(50, 480, .6) * .07))[..., None]


def save(name, h, col, tile, ao_gain=1.0):
    """h in metres across a tile of `tile` metres. Writes the color, and the slopes and hollows as one grey strip."""
    px = tile / N
    nx = -(np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); ny = -(np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px)
    l = np.sqrt(nx * nx + ny * ny + 1); nx, ny = nx / l, ny / l
    ao = np.ones_like(h)
    for r in (2, 6, 18, 48): ao *= 1 - np.clip((blur(h, r) - h) / (r * px * 2.2), 0, .6) * ao_gain
    Image.fromarray(np.clip(col * 255, 0, 255).astype("u1")).save(OUT / f"{name}.webp", quality=88, method=4)
    strip = np.concatenate([nx * .5 + .5, ny * .5 + .5, np.clip(ao, 0, 1)])
    Image.fromarray(np.clip(strip * 255 + .5, 0, 255).astype("u1")).convert("L").save(OUT / f"{name}-shape.webp", quality=90, method=4)
    light = np.clip(nx * -.5 + ny * -.55 + np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1)) * .67, 0, 1)
    return (np.clip(col * (light * 1.35 * ao + .12)[..., None], 0, 1) ** (1 / 1.25) * 255).astype("u1")


def chips(n, tilt, sx=1.0, sy=1.0):
    """Broken faces, as rock leaves when it snaps: every point gets a flat plane of its own, and the highest one wins."""
    p = rng.random((n, n, 2)); g = np.clip(rng.normal(0, tilt, (n, n, 2)), -1.6 * tilt, 1.6 * tilt); up = rng.random((n, n)) * tilt * .55
    nx, ny = max(1, round(n * sx)), max(1, round(n * sy)); w = noise(3, 40, 1.6) * .05; u, v = xx * nx + w, yy * ny + w; i, j = np.floor(u).astype(int), np.floor(v).astype(int); best = np.full((N, N), -9., "f4")
    for b in range(-3, 4):                                       # wide enough that a face never stops at a grid line: that scored the rock like brickwork
        for a in range(-3, 4):
            J, I = (j + b) % ny % n, (i + a) % nx % n; q = p[J, I]; dx, dy = u - (i + a + q[..., 0]), v - (j + b + q[..., 1])
            best = np.maximum(best, up[J, I] + g[J, I, 0] * dx + g[J, I, 1] * dy - tilt * 1.35 * np.hypot(dx, dy))
    return best / n


def wall():
    # a clean desert face: gritty as sandpaper, thin slanted dune bedding standing out where it is a little harder, a few small pits.
    # No cracks and no varnish: those are drawn by rock.js and land.js, where they belong on the wall
    h = noise(1, 6, 2.0) * .011 + noise(8, 60, 1.5) * .0017 + noise(60, 480, .6) * .0017
    ph = xx * 6 + yy * 23 + noise(1, 9, 1.9) * .34; hard = noise(1, 5, 1.5); lam = np.sin(2 * np.pi * ph) + .8 * np.sin(2 * np.pi * (ph * 3 + .2 + .1 * hard)) + .6 * noise(20, 260, .9, sy=.5); show = ss(-.6, 1.3, hard)
    rib = ss(.7, 1.5, lam) * show; h += lam * .0011 * show + rib * .0030
    d1, _, who = cells(34); pits = (who > .90) * ss(.34, .0, d1) * ss(-.5, .8, noise(1, 5, 1.4)); h -= pits * .016
    c = np.ones((N, N, 3), "f4") * (.600, .285, .168); c = mixc(c, (.665, .350, .218), ss(-.8, 1.8, noise(1, 10, 1.6))); c = mixc(c, (.500, .215, .127), ss(.1, 2.2, noise(2, 26, 1.5, sy=.4)) * .55)
    c = mixc(c, (.70, .40, .265), rib * .42); c = mixc(c, (.47, .20, .12), ss(-.6, -1.7, lam) * show * .32)
    c *= (1 + noise(80, 500, .4) * .060)[..., None] * (1 - pits * .35)[..., None]
    return h, c, 5.0


def beds():
    # thin layers stacked up, each worn round, some split deep and most barely, snapped across at odd places
    n = 15; t = rng.gamma(1.1, 1, n) + .12; t = t / t.sum(); tops = np.concatenate([[0], np.cumsum(t)])
    y = (yy + noise(1, 5, 1.9) * .011 + noise(6, 50, 1.5) * .0022) % 1; b = np.clip(np.searchsorted(tops, y, side="right") - 1, 0, n - 1)
    f = (y - tops[b]) / t[b]; out = rng.random(n); deep = rng.random(n) ** 1.7; e = np.minimum(f, 1 - f) * t[b]
    d = np.where(f < .5, deep[b], deep[(b + 1) % n]); d = d * ss(-1.4, .6, noise(1, 9, 1.4))                # a parting opens and closes along its length
    h = (blur(out[b] * .13, 3) + noise(1, 6, 1.6, sx=1.6) * .012); h -= (1 - ss(0, .016, e)) * .055 * (.18 + d); cut = np.zeros((N, N), "f4"); off = np.zeros((N, N), "f4"); wob = noise(1, 24, 2.0) * .0035
    for k in range(n):
        m = b == k; xs = np.sort(rng.random(rng.integers(1, 5))); q = (xx + wob + (f - .5) * t[b] * rng.normal(0, .35)) % 1; dd = np.min([np.abs((q - x0 + .5) % 1 - .5) for x0 in xs], axis=0)
        cut = np.where(m, (1 - ss(.0006, .0035, dd)) * rng.uniform(.2, 1), cut); off = np.where(m, rng.uniform(-.035, .035, len(xs))[np.searchsorted(xs, q) % len(xs)], off)
    cut *= ss(-.7, .5, noise(2, 14, 1.6)); h += off - cut * .030; h += chips(9, .9, 1, 1.6) * .55 + chips(26, .8, 1, 1.4) * .34 + noise(20, 120, 1.5) * .003 + noise(60, 400, .9) * .0014
    h = blur(h, 1.4)                                                                                      # a hard step draws as a staircase up close
    hue = rng.random(n)[b]; c = np.ones((N, N, 3), "f4") * (.52, .215, .125); c = mixc(c, (.62, .300, .175), ss(.35, .9, hue)); c = mixc(c, (.41, .150, .098), ss(.30, .05, hue)); c = mixc(c, (.66, .39, .255), (hue > .93) * .55)
    c = mixc(c, (.60, .29, .165), ss(0, 2, noise(2, 40, 1.4)) * .5); c = mixc(c, (.20, .085, .06), np.clip(cut * .7 + (1 - ss(0, .009, e)) * d, 0, 1) * .5); c = mixc(c, (.60, .31, .19), ss(.3, 1.8, noise(4, 60, 1.3, sx=.5)) * .35)
    c *= (1 + noise(50, 500, .7) * .055)[..., None]
    return h, c, 4.0


def slick():
    # --- slick: bare sandstone underfoot and on rounded domes. Old dunes, cut across at an angle, and a grain like sandpaper
    warp = noise(1, 5, 2) * .02; sets = 5; yv = (yy + warp) * sets; s = np.floor(yv).astype(int) % sets
    ph = np.zeros((N, N), "f4")
    for k, (a, m) in enumerate(zip((3, -2, 4, 2, -3), (31, 27, 38, 33, 29))): ph = np.where(s == k, (xx * a + yy * m) + noise(2, 14, 1.8) * .16, ph)
    lam = np.sin(2 * np.pi * ph) + .5 * np.sin(2 * np.pi * ph * 2 + 1.3)
    h = lam * .0022 * ss(-1.5, .8, noise(1, 5, 1.5)) + noise(2, 18, 1.9) * .010 + noise(50, 420, .7) * .0011
    d1, d2, who = cells(18, noise(3, 20, 1.5) * .006); pock = (who > .74) * ss(.42, .1, d1); h -= pock * .016
    g = np.abs(noise(1, 9, 1.9)); crack = .0 * ss(.0, .018, g + ss(-.6, .5, noise(1, 4, 1)) * .06); h -= crack * .014
    c = np.ones((N, N, 3), "f4") * (.68, .385, .240); c = mixc(c, (.78, .53, .37), ss(-.6, 1.4, lam) * .55); c = mixc(c, (.57, .27, .155), ss(-.2, 1.8, noise(1, 14, 1.5)) * .7)
    c = mixc(c, (.30, .20, .155), ss(1.2, 2.3, noise(5, 60, 1.1)) * .5); c = mixc(c, (.30, .14, .09), crack * .7); c *= (1 + noise(80, 500, .4) * .055)[..., None]
    return h, c, 3.0


RED = ((.50, .225, .135), (.60, .315, .195), (.56, .27, .16), (.40, .185, .125), (.66, .41, .28))


def dirt():
    # --- dirt: red sand, drifted a little, with broken bits of the walls lying in it
    h = noise(1, 12, 1.9) * .010 + noise(12, 160, 1.3) * .0030 + noise(160, 512, .3) * .0009
    c = np.ones((N, N, 3), "f4") * (.545, .250, .138); c = mixc(c, (.64, .345, .205), ss(-.8, 1.6, noise(2, 30, 1.5))); c = mixc(c, (.43, .175, .100), ss(.4, 2, noise(4, 80, 1.2)) * .5)
    c *= (1 + noise(150, 512, .1) * .10)[..., None]
    for n, keep, tall in ((90, .30, .004), (44, .26, .008), (20, .16, .017)): h, c = shards(h, c, n, keep, tall, RED)
    return h, c, 2.5


def rubble():
    # --- rubble: the slope under a cliff. Nothing but broken rock, big pieces resting on small ones
    h = noise(1, 10, 1.8) * .03 + noise(10, 200, 1.3) * .004; c = np.ones((N, N, 3), "f4") * (.47, .205, .118); c *= (1 + noise(100, 512, .2) * .11)[..., None]
    for n, keep, tall in ((96, .62, .010), (48, .52, .024), (24, .42, .055), (11, .26, .12)): h, c = shards(h, c, n, keep, tall, RED)
    return h, c, 5.0


def soil():
    # --- soil: the living crust between the bushes. Black-brown knobs a few centimetres tall, red sand showing between
    d1, d2, who = cells(30, noise(4, 60, 1.4) * .012, noise(4, 60, 1.4) * .012); e1, _, wh2 = cells(64, noise(9, 90, 1.3) * .006, 0); live = ss(-1.1, .5, noise(1, 7, 1.4))
    knob = ss(.75, .05, d1) * (.45 + .55 * who); small = ss(.8, .05, e1) * wh2; h = (knob * .030 + small * .012 + noise(60, 400, 1.0) * .0028) * live + noise(2, 30, 1.8) * .006
    c = np.ones((N, N, 3), "f4") * (.50, .235, .135); c = mixc(c, (.255, .150, .112), np.clip(knob * .8 + small * .6, 0, 1) * live); c = mixc(c, (.105, .078, .068), ss(.55, 1.1, knob + small * .45 + noise(20, 200, 1) * .1) * live * .85)
    c = mixc(c, (.46, .42, .36), ss(1.7, 2.4, noise(30, 200, .8)) * live * .5); c *= (1 + noise(120, 512, .2) * .10)[..., None]
    return h, c, 2.0


def crust():
    # --- crust: a wall where the smooth skin has come off. Scabby and pocked, holes in clusters along the beds, sharp grit
    h = chips(7, .8, 1, 1.5) * .60 + chips(22, .8, 1, 1.4) * .50 + noise(3, 40, 1.6) * .008 + noise(40, 500, .7) * .0030
    band = ss(-.1, 1.3, noise(1, 6, 1.4, sx=2.2, sy=.7)); c = np.ones((N, N, 3), "f4") * (.600, .290, .165); c = mixc(c, (.70, .400, .245), ss(-.4, 1.6, noise(2, 30, 1.3))); c = mixc(c, (.45, .185, .110), ss(.1, 1.9, noise(3, 50, 1.2)) * .6)
    for n, deep, keep in ((13, .055, .55), (30, .026, .50), (62, .011, .45)):
        d1, d2, who = cells(n, noise(4, 40, 1.5) * .008, noise(4, 40, 1.5) * .008); r = .22 + .34 * ((who * 31) % 1); hole = (who < keep) * ss(r, r * .45, d1) * band; h -= hole * deep; c = mixc(c, (.30, .115, .07), hole * .55)
    c *= (1 + noise(60, 512, .4) * .085)[..., None]
    return h, c, 3.0


def grain():
    # sandstone at arm's length, laid over everything else that is rock: sand you could count, thin slanted layers, small pits
    h = noise(3, 40, 1.5) * .0011 + noise(170, 512, .2) * .00042
    ph = yy * 58 + xx * 9 + noise(1, 14, 1.8) * .8; hard = noise(1, 6, 1.5); lam = np.sin(2 * np.pi * ph) + .7 * noise(60, 400, .6, sy=.4); h += lam * .00042 * ss(-.4, 1.2, hard)
    d1, _, who = cells(70); pits = (who > .955) * ss(.42, .0, d1) * ss(-.3, .9, noise(1, 7, 1.4)); h -= pits * .0050
    d1, _, who = cells(230); dark = (who > .90) * ss(.5, .25, d1); pale = (who < .13) * ss(.5, .25, d1)
    c = np.ones((N, N, 3), "f4") * (.545, .262, .155); c *= (1 + noise(2, 30, 1.4) * .045 + noise(120, 512, .2) * .075 + lam * .03 * ss(-.4, 1.2, hard))[..., None]
    c = mixc(c, (.25, .12, .08), dark * .40); c = mixc(c, (.80, .52, .38), pale * .40); c *= (1 - pits * .35)[..., None]
    return h, c, .8


def leaves():
    # --- leaves: six clumps on one picture (juniper, sage, Mormon tea; dry grass, blackbrush, rabbitbrush), drawn big and shrunk
    Q = 512; K = 4
    def sprig(draw, x, y, a, ln, wd, col, leaf, depth):
        """A twig that forks; leaf(draw, x, y, angle) hangs something along it."""
        n = max(3, int(ln / 34)); px, py = x, y
        for i in range(n):
            a += rng.normal(0, .10); nx, ny = px + math.cos(a) * ln / n, py - math.sin(a) * ln / n
            draw.line([(px, py), (nx, ny)], fill=col, width=max(1, int(wd * (1 - i / n * .6)))); px, py = nx, ny
            if leaf and (depth == 0 or i > n * .45): leaf(draw, px, py, a)
            if depth and i > 0 and rng.random() < .72: sprig(draw, px, py, a + rng.choice((-1, 1)) * rng.uniform(.45, .95), ln * rng.uniform(.42, .62), wd * .6, col, leaf, depth - 1)
    def shade(c, s=.16): k = rng.uniform(.42, 1.12) + rng.normal(0, s); return tuple(int(np.clip(v * k, 0, 255)) for v in c) + (255,)
    def scale_leaf(d, x, y, a):
        for _ in range(9):
            b = a + rng.normal(0, .62); l = rng.uniform(16, 44); d.line([(x, y), (x + math.cos(b) * l, y - math.sin(b) * l)], fill=shade((108, 116, 66) if rng.random() < .7 else (146, 146, 88)), width=int(rng.uniform(4, 7)))
    def sage_leaf(d, x, y, a):
        for _ in range(4):
            b = a + rng.normal(0, .8); l = rng.uniform(16, 40); w = 5; ex, ey = x + math.cos(b) * l, y - math.sin(b) * l; sx, sy = math.sin(b) * w, math.cos(b) * w
            d.polygon([(x, y), ((x + ex) / 2 + sx, (y + ey) / 2 + sy), (ex, ey), ((x + ex) / 2 - sx, (y + ey) / 2 - sy)], fill=shade((166, 162, 132), .10))
    def tiny_leaf(d, x, y, a):
        for _ in range(3):
            b = a + rng.normal(0, .9); l = rng.uniform(12, 40); d.line([(x, y), (x + math.cos(b) * l, y - math.sin(b) * l)], fill=shade((142, 134, 108)), width=4)
    atlas = Image.new("RGBA", (Q * 3, Q * 2))
    def clump(ix, iy, paint):
        im = Image.new("RGBA", (Q * K, Q * K)); d = ImageDraw.Draw(im); paint(d, Q * K)
        a = np.array(im).astype("f4") / 255; al = a[..., 3:]; rgb = a[..., :3] * al                       # color runs out past the edge, so no halo
        small = lambda v: v.reshape(Q, K, Q, K, -1).mean((1, 3), dtype='f4'); A, C = small(al), small(rgb); acc, w = C.copy(), A.copy()
        for r in (2, 6, 20, 80):
            fr = np.fft.rfftfreq(Q)[None] ** 2 + np.fft.fftfreq(Q)[:, None] ** 2; soft = np.exp(-2 * (np.pi * r * .6) ** 2 * fr)[..., None]
            g = lambda v: np.maximum(np.fft.irfft2(np.fft.rfft2(v, axes=(0, 1)) * soft, (Q, Q), axes=(0, 1)), 0)
            acc += g(C) * .02; w += g(A) * .02
        atlas.paste(Image.fromarray((np.clip(np.concatenate([acc / np.maximum(w, 1e-5), A], -1), 0, 1) * 255).astype("u1"), "RGBA"), (ix * Q, iy * Q))
    def many(leaf, col, n, spread, ln, wd, depth):
        def paint(d, S):
            for i in range(n): sprig(d, S / 2 + rng.normal(0, S * .03), S * .985, math.pi / 2 + (i / max(1, n - 1) - .5) * spread + rng.normal(0, .06), S * ln * rng.uniform(.8, 1.1), wd, col, leaf, depth)
        return paint
    def grass(d, S):
        for i in range(150):
            a = math.pi / 2 + rng.normal(0, .36); l = S * rng.uniform(.4, .93); x, y = S / 2 + rng.normal(0, S * .05), S * .99; bend = rng.normal(0, .5); w = rng.uniform(5, 10); col = shade((222, 196, 152) if rng.random() < .75 else (164, 152, 104), .10); p = [(x, y)]
            for k in range(1, 9): aa = a + bend * (k / 8) ** 2; p.append((p[-1][0] + math.cos(aa) * l / 8, p[-1][1] - math.sin(aa) * l / 8))
            for k in range(8): d.line([p[k], p[k + 1]], fill=col, width=max(2, int(w * (1 - k / 9))))
    def rabbit_leaf(d, x, y, a):
        for _ in range(4):
            b = a + rng.normal(0, .5); l = rng.uniform(18, 46); d.line([(x, y), (x + math.cos(b) * l, y - math.sin(b) * l)], fill=shade((134, 132, 92) if rng.random() < .8 else (184, 160, 84), .10), width=5)
    def tea(d, S):                                              # bare green stems, jointed, all pointing up
        for i in range(170):
            a = math.pi / 2 + rng.normal(0, .42); l = S * rng.uniform(.35, .88); x, y = S / 2 + rng.normal(0, S * .05), S * .99; col = shade((134, 140, 84), .12)
            for k in range(6): a += (math.pi / 2 - a) * .16 + rng.normal(0, .07); nx, ny = x + math.cos(a) * l / 6, y - math.sin(a) * l / 6; d.line([(x, y), (nx, ny)], fill=col, width=max(4, 7 - k)); x, y = nx, ny
    clump(0, 0, many(scale_leaf, (74, 58, 46, 255), 5, 1.35, .62, 10, 1)); clump(1, 0, many(sage_leaf, (112, 100, 84, 255), 8, 1.5, .58, 11, 1)); clump(0, 1, grass); clump(1, 1, many(tiny_leaf, (146, 136, 122, 255), 13, 2.0, .58, 9, 1)); clump(2, 0, tea); clump(2, 1, many(rabbit_leaf, (128, 124, 84, 255), 12, 1.3, .62, 8, 1))
    atlas.save(OUT / "leaves.webp", quality=90, method=4, exact=True)
    return np.array(atlas)


def make(name):
    global rng
    rng = np.random.default_rng(29 + len(name) * 7 + ord(name[0]))
    if name == "leaves": return leaves()
    h, c, tile = globals()[name](); return save(name, h, c, tile, .8 if name in ("dirt", "rubble") else 1.0)


if __name__ == "__main__":
    from concurrent.futures import ProcessPoolExecutor
    names = ["wall", "beds", "slick", "dirt", "crust", "soil", "rubble", "leaves", "grain"]
    with ProcessPoolExecutor(6) as ex: shown = list(ex.map(make, names))
    print({f.name: f.stat().st_size for f in sorted(OUT.iterdir())})
    if len(sys.argv) > 1:
        k = shown[7][..., 3:] / 255; leaf = (shown[7][..., :3] * k + np.array((150, 90, 60)) * (1 - k)).astype("u1")
        row = lambda v: np.concatenate([np.array(Image.fromarray(i).resize((700, 700), Image.LANCZOS)) for i in v], 1)
        Image.fromarray(np.concatenate([row([shown[0], shown[4], leaf[:, :1024]]), row([shown[1], shown[8], shown[6]])])).save(sys.argv[1])
