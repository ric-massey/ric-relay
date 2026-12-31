"""Everything sewn on to his clothes: pockets, felled seams, waistband, belt loops, ribbed collar and every stitch. Each is real geometry lying on the cloth.
All of it is written as places on the pattern and a height above the cloth, so when the cloth folds it folds too. Lengths are metres."""
import math
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from clothes import CUFF, WAIST

CLOTH, THREAD, RIB = 0, 1, 2


def along(path, step):
    """The path again, with a point every `step`."""
    P = np.asarray(path, float); d = np.append(0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))); n = max(2, int(round(d[-1] / step)) + 1); s = np.linspace(0, d[-1], n); return np.column_stack([np.interp(s, d, P[:, k]) for k in (0, 1)]), s


def left(P): t = np.gradient(P, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); return np.column_stack([-t[:, 1], t[:, 0]]), t


class Pieces:
    """`piece` is which leg, or front and back. Places are (across, up) on the pattern."""
    def __init__(self): self.piece, self.spot, self.lift, self.faces, self.mat = [], [], [], [], []; self.n = 0

    def add(self, piece, spot, lift, faces, mat):
        spot = np.asarray(spot, float); self.piece.append(np.full(len(spot), piece)); self.spot.append(spot); self.lift.append(np.broadcast_to(lift, len(spot)).astype(float)); f = np.asarray(faces) + self.n; self.faces += [tuple(int(i) for i in q) for q in f]; self.mat += [mat] * len(f); self.n += len(spot)

    def done(self): return np.concatenate(self.piece), np.concatenate(self.spot), np.concatenate(self.lift)

    def strip(self, piece, path, a, b, high, step=.004, mat=CLOTH, wave=None):
        """A band beside a path, from `a` to `b` to its left, standing `high`."""
        P, s = along(path, step); n, _ = left(P); u = np.array([a, a + .0002, a + .0010, (a + b) / 2, b - .0010, b - .0002, b]); h = np.array([-.0008, high * .72, high, high * 1.05, high, high * .72, -.0008]); m = len(u); lift = np.tile(h, (len(P), 1))
        if wave is not None: lift = lift + wave(s)[:, None] * np.array([0, .7, 1, 1, 1, .7, 0])
        spot = P[:, None] + n[:, None] * u[None, :, None]; i = np.arange(len(P) - 1)[:, None] * m + np.arange(m - 1)[None]; i = i.ravel(); self.add(piece, spot.reshape(-1, 2), lift.ravel(), np.column_stack([i, i + m, i + m + 1, i + 1]), mat)

    def stitch(self, piece, path, off=0., high=.0, every=.0036, long=.0027, r=.00036, gape=None):
        """A row of stitches beside a path: each a short thread that comes up out of the cloth and goes back in."""
        P, s = along(path, .002); n, t = left(P); P = P + n * off; c = np.arange(every / 2, s[-1], every)
        if not len(c): return
        at = lambda v: np.column_stack([np.interp(c, s, v[:, k]) for k in (0, 1)]); C, N, D = at(P), at(n), at(t); ring = [(-.5, 0, -.9)] + [(x, y * k, z * k + q) for x, k, q in ((-.36, .8, -.1), (0, 1, .35), (.36, .8, -.1)) for y, z in ((1, 0), (0, 1), (-1, 0), (0, -1))] + [(.5, 0, -.9)]; R = np.array(ring)
        spot = C[:, None] + D[:, None] * (R[:, 0] * long)[None, :, None] + N[:, None] * (R[:, 1] * r)[None, :, None]; spot = spot.reshape(-1, 2); lift = np.tile(R[:, 2] * r + high, len(C)) + (gape(spot) if gape else 0); F = [(0, 1 + (k + 1) % 4, 1 + k, 1 + k) for k in range(4)] + [(1 + 4 * j + k, 1 + 4 * j + (k + 1) % 4, 5 + 4 * j + (k + 1) % 4, 5 + 4 * j + k) for j in (0, 1) for k in range(4)] + [(13, 9 + k, 9 + (k + 1) % 4, 9 + (k + 1) % 4) for k in range(4)]
        self.add(piece, spot, lift, (np.array(F)[None] + np.arange(len(C))[:, None, None] * 14).reshape(-1, 4), THREAD)

    def tack(self, piece, spot, way=(0, 1), size=.008):
        """A bar tack: the dense little bar that stops a pocket corner from tearing."""
        way = np.array(way) / np.hypot(*way); side = np.array((-way[1], way[0])); p = np.array(spot)
        for k in np.linspace(-.5, .5, 9): c = p + way * k * size; self.stitch(piece, [c - side * .0015, c + side * .0015], high=.0023, every=.0030, long=.0032, r=.00042)

    def patch(self, piece, outline, high, step=.0055, gape=None):
        """A pocket: a second layer of cloth with a rolled edge. `gape(points)` adds height, for an opening that stands off."""
        E, _ = along(list(outline) + [outline[0]], .004); E = E[:-1]; area = np.sum(E[:, 0] * np.roll(E[:, 1], -1) - np.roll(E[:, 0], -1) * E[:, 1]); E = E if area > 0 else E[::-1]; t = np.roll(E, -1, 0) - np.roll(E, 1, 0); t /= np.linalg.norm(t, axis=1, keepdims=True); n = np.column_stack([-t[:, 1], t[:, 0]]); A, B = E + n * .0003, E + n * .0014; lo, hi = B.min(0), B.max(0); G = np.array([(x + (j % 2) * step / 2, y) for j, y in enumerate(np.arange(lo[1], hi[1], step * .866)) for x in np.arange(lo[0], hi[0], step)]); X, Y = G.T; ins = np.zeros(len(G), bool)
        for (x0, y0), (x1, y1) in zip(B, np.roll(B, -1, 0)): ins ^= ((y0 > Y) != (y1 > Y)) & (X < (x1 - x0) * (Y - y0) / (y1 - y0 + 1e-15) + x0)
        G = G[ins & (np.min(np.hypot(X[:, None] - B[None, :, 0], Y[:, None] - B[None, :, 1]), axis=1) > step * .6)]; V = np.vstack([B, G]); k = len(B); v, _, tri, *_ = delaunay_2d_cdt([Vector(p) for p in V], [(i, (i + 1) % k) for i in range(k)], [list(range(k))], 1, 1e-7); V = np.array([tuple(p) for p in v]); m = len(V); tri = [q if np.cross(np.append(V[q[1]] - V[q[0]], 0), np.append(V[q[2]] - V[q[0]], 0))[2] > 0 else q[::-1] for q in tri]; more = gape or (lambda p: np.zeros(len(p)))
        spot = np.vstack([V, A, E]); lift = np.concatenate([np.full(m, high), np.full(k, high * .75), np.full(k, -.0008)]); lift[:m + k] += more(spot[:m + k]); i = np.arange(k); j = (i + 1) % k; F = [(a, b, c, c) for a, b, c in tri] + list(zip(m + i, m + j, j, i)) + list(zip(m + k + i, m + k + j, m + j, m + i)); self.add(piece, spot, lift, F, CLOTH)


def rounded(P, R):
    """A polygon with its corners rounded, each by its own radius."""
    P = np.array(P, float); out = []
    for i, r in enumerate(R):
        p, a, b = P[i], P[i - 1], P[(i + 1) % len(P)]
        if not r: out.append(p); continue
        u, v = (a - p) / np.linalg.norm(a - p), (b - p) / np.linalg.norm(b - p); s, e = p + u * r, p + v * r; out += [s * (1 - t) ** 2 + 2 * p * t * (1 - t) + e * t * t for t in np.linspace(0, 1, 9)]
    return np.array(out)


def pants(P):
    """`P` is tailor.Pants. Here a place on a leg is metres round it from the side seam, + being forward, and height."""
    g = lambda a, z: P.across(a, z); S = Pieces(); Z = lambda a, b, n=60: np.linspace(a, b, n); TOP = WAIST - .040; order = np.argsort(P.A); A, top, mid = P.A[order], P.top[order], P.mid[order]; f, b = mid & (A > 0), mid & (A < 0)
    front = np.column_stack([g(A[f], top[f] - 1e-4), top[f]]); back = np.column_stack([g(A[b], top[b] - 1e-4), top[b]]); centre = lambda z, L: np.interp(z, L[np.argsort(L[:, 1]), 1], L[np.argsort(L[:, 1]), 0])
    for leg in (0, 1):
        z = Z(CUFF + .001, TOP); side = np.column_stack([0 * z, z]); S.strip(leg, side, 0, .0090, .0008)                               # the side seam, felled and stitched twice
        S.stitch(leg, side, .0018, .0009); S.stitch(leg, side, .0074, .0009)
        z = Z(CUFF + .001, .60); ins = np.column_stack([g(.5, z), z]); S.strip(leg, ins, 0, .0080, .0007); S.stitch(leg, ins, .0018, .0008); S.stitch(leg, ins, .0064, .0008)
        for s in (1, -1):                                                # the gusset: a diamond of cloth between the legs, so he can get a foot up
            z = Z(.585, .800); w = .060 * np.sin(np.clip((z - .585) / .215, 0, 1) * math.pi / 2) ** .8; p = np.column_stack([g(s * .5, z) - s * w, z]); a, c = (0, .0085) if s > 0 else (-.0085, 0); S.strip(leg, p, a, c, .0008); S.stitch(leg, p, s * .0018, .0009); S.stitch(leg, p, s * .0068, .0009)
        d = np.linspace(.004, g(.5, .55) - .004, 60); knee = np.column_stack([d, .652 - .36 * d + .5 * d * d]); S.strip(leg, knee, 0, .0085, .0008); S.stitch(leg, knee, .0018, .0009); S.stitch(leg, knee, .0068, .0009)      # over the knee, slanting in
        for z0 in (.520, .488): d = np.linspace(-.006, -.070, 20); dart = np.column_stack([d, z0 + .10 * (d + .006)]); S.strip(leg, dart, 0, .0050, .0006); S.stitch(leg, dart, .0015, .0007)      # two darts, which bend the knee
        open_ = np.array([(.012, .900), (.104, TOP - .001)]); pocket = rounded([open_[0], (.012, .785), (.142, .785), (.142, TOP - .001), open_[1]], [0, .020, .058, 0, 0]); t = open_[1] - open_[0]; t /= np.linalg.norm(t); n = np.array((t[1], -t[0]))

        def gape(p): q = (p - open_[0]) @ n; u = np.clip((p - open_[0]) @ t / np.linalg.norm(open_[1] - open_[0]), 0, 1); return .0055 * np.exp(-(q / .014) ** 2) * np.sin(math.pi * u) ** 1.2
        S.patch(leg, pocket, .0015, gape=gape); seam = np.array([p for p in pocket if abs((p - open_[0]) @ n) > .003]); seam = np.vstack([open_[0], seam[:-1], [(.142, TOP - .004)]]); [S.stitch(leg, seam, o, .0016) for o in (.0020, .0080)]
        row = along(open_, .004)[0]
        for o in (.0040, .0100): S.stitch(leg, row, -o, .0016, gape=gape)
        S.tack(leg, open_[0] + (.004, -.003), (1, 0)); S.tack(leg, open_[1] + (.006, -.007), (0, 1))
        x0, x1 = -.040, -.160; bp = rounded([(x0, .972), (x1, .966), (x1 + .002, .860), ((x0 + x1) / 2, .843), (x0 - .002, .864)], [0, 0, .014, .03, .014]); S.patch(leg, bp, .0015, gape=lambda p: .0022 * np.exp(-((p[:, 1] - .969) / .010) ** 2) * np.clip(1 - np.abs(p[:, 0] + .100) / .058, 0, 1)); run = np.vstack([bp[1:], bp[:1]]); [S.stitch(leg, run, o, .0016) for o in (.0020, .0080)]; S.stitch(leg, [(x0 - .003, .950), (x1 + .003, .945)], 0, .0017)      # back pocket
        S.tack(leg, (x0 - .005, .966), (1, 0)); S.tack(leg, (x1 + .005, .961), (1, 0))
        z = CUFF + .019; w = np.linspace(g(-.5, z), g(.5, z), 90); hem = np.column_stack([w, 0 * w + z]); S.stitch(leg, hem, 0, .0004); S.stitch(leg, hem, .0045, .0004)
        ends = centre(WAIST - .02, back), centre(WAIST - .02, front); w = np.linspace(*ends, 120); band = np.column_stack([w, 0 * w + TOP]); S.strip(leg, band, 0, .0395, .0016); S.stitch(leg, band, .0022, .0018); S.stitch(leg, band, .0370, .0018)      # waistband
        for x in (.105, -.030, -.150): loop = np.column_stack([[x, x], [TOP - .008, WAIST - .001]]); S.strip(leg, loop, -.006, .006, .0042); S.stitch(leg, loop, -.0036, .0044); S.stitch(leg, loop, .0036, .0044); S.tack(leg, (x, TOP - .005), (1, 0))
    for line, off in ((front, 1), (back, -1)):                            # the middle seam, lapped on to his left leg
        line = line[np.argsort(line[:, 1])]; line = line[line[:, 1] < TOP + .002]; a, b_ = (0, .0085) if off > 0 else (-.0085, 0); S.strip(0, line, a, b_, .0009); [S.stitch(0, line, off * o, .0010) for o in (.0020, .0068)]
    z = Z(TOP, .900, 30); x = centre(z, front) - .036; j = np.linspace(0, math.pi / 2, 16); low = centre(.870, front); curl = np.column_stack([x[-1] + (low - x[-1]) * (1 - np.cos(j)) * .96, .900 - .030 * np.sin(j)]); fly = np.vstack([np.column_stack([x, z]), curl[1:]]); S.stitch(0, fly, 0, .0004); S.stitch(0, fly, .0055, .0004); S.tack(0, curl[-3], (1, 0))      # the fly
    return S


def tee(T):
    """`T` is tailor.Tee. Places are metres on the flat pattern."""
    S = Pieces(); q = np.linspace(-1, 1, 160)
    for f, depth in ((0, T.DROP), (1, T.BACK)):
        a = np.linspace(0, math.pi, 200); ring = np.column_stack([T.NECK * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .92, -depth * np.sin(a)]); P = 2 * math.pi / .0027      # from his left to his right, so the shirt is on the left of it
        S.strip(f, ring, -.0012, .0195, .0011, step=.00068, mat=RIB, wave=lambda s: .00030 * np.cos(s * P)); S.stitch(f, ring, .0215, .0003, every=.0032, long=.0024, r=.00028)
        hem = [(-T.CHEST + .004, -T.LONG + .0), (T.CHEST - .004, -T.LONG)]; [S.stitch(f, hem, o, .0003, every=.0032, long=.0024, r=.00030) for o in (.0200, .0262)]
        t = np.linspace(0, 1, 60); y = -T.SLOPE + (T.ARMPIT + T.SLOPE) * t; x = T.SHOULDER + (T.CHEST - T.SHOULDER) * t ** 2 - .026 * np.sin(math.pi * t) * (1 - .35 * t)
        for s in (1, -1): arm = np.column_stack([s * x, y]); S.strip(f, arm, -.0045 if s > 0 else 0, 0 if s > 0 else .0045, .0006); S.stitch(f, arm, -s * .0062, .0003, every=.0032, long=.0024, r=.00026)
        _, sh, end, low, pit, _ = T.outline(); d = T.dir
        for s in (1, -1):
            for o in (.0200, .0262): S.stitch(f, [(end - d * o) * (s, 1), (low - d * o) * (s, 1)], 0, .0003, every=.0032, long=.0024, r=.00030)
    for s in (1, -1): sh = np.column_stack([s * np.linspace(T.NECK + .018, T.SHOULDER - .004, 40), 0 * np.arange(40.)]); sh[:, 1] = -T.SLOPE * (np.abs(sh[:, 0]) - T.NECK) / (T.SHOULDER - T.NECK) - .0005; S.strip(1, sh, -.0075 if s > 0 else 0, 0 if s > 0 else .0075, .0006); [S.stitch(1, sh, -s * o, .0007, every=.0032, long=.0024, r=.00028) for o in (.0018, .0058)]
    return S
