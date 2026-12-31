"""The canopy the game draws, built clean (Ric, 2026-12-31: "lets make the parachute itself better and more realistic please"). togame.py calls it; it needs numpy and nothing else.

The openings come out of Blender as one light mesh, thinned to 24,000 triangles without knowing what was a cell and what was a seam: the colors ran into each other in teeth, the open front of the wing closed up,
and the sky showed through the vents. So the wing is laid out again from the same measurements as canopy.py's, in rows and columns: the top, the bottom, the walls between the cells, the stabilisers and the lines. Each new
point then goes through the opening with the old points it lies among on the open wing, so nothing about how it opens has changed. land.js works out color, seams and vents from where a point is on the wing (`e`).

What was changed in its shape, against photographs of real BASE canopies in the air: the front of the top skin is higher and blunter, so the seven cells stand open to the wind as pairs of dark mouths, and the cloth swells more between its ribs,
most at the front.

Metres from between the rings on his harness; Z up, his left +X, the tail +Y, as canopy.py has it less where the rings are."""
import math
import numpy as np

AREA = 240 * .3048 ** 2; CHORD = math.sqrt(AREA / 2.); CELL = CHORD * 2 / 7; TRIM = math.radians(7); LINE = 3.15; OVER = .33; AT = dict(A=.094, B=.310, C=.531, D=.750)      # canopy.py's
TOP = np.array([(0, .078), (.012, .100), (.035, .124), (.072, .1455), (.114, .157), (.177, .1635), (.218, .164), (.281, .159), (.403, .1355), (.605, .092), (.694, .073), (.79, .052), (.90, .026), (1, 0)]); MOUTH = .070
LINK = np.array([.2245, .080, .532])                                      # between the front and back links of his left side
CLOTH, LINE_, BRAKE, STILL, TOGGLE, SLIDER, BRIDLE, PILOT = range(8)      # person.js: PIECE
SKIN, UNDER, RIB, END, SKIRT = range(5)                                   # which cloth: land.js draws each its own way
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
ease = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1))


def smooth(xy, n=600):      # a round curve through the outline's points, by how far along it they are
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(xy, axis=0), axis=1))]; m = np.gradient(xy, d, axis=0); g = np.linspace(0, d[-1], n); i = np.clip(np.searchsorted(d, g, "right") - 1, 0, len(d) - 2); h = (d[i + 1] - d[i])[:, None]; t = ((g - d[i]) / h[:, 0])[:, None]
    return (2 * t**3 - 3 * t**2 + 1) * xy[i] + (t**3 - 2 * t**2 + t) * h * m[i] + (3 * t**2 - 2 * t**3) * xy[i + 1] + (t**3 - t**2) * h * m[i + 1]


_c = smooth(TOP); _c = np.column_stack([np.maximum.accumulate(_c[:, 0]), _c[:, 1]])
top = lambda a: np.interp(a, _c[:, 0], _c[:, 1]); low = lambda a: np.clip((MOUTH - np.asarray(a, float)) / MOUTH, 0, 1) * TOP[0, 1]


class Wing:
    """`s` runs across it, 0 (his right) to 14, a half cell each: even ribs carry lines. `a` is the share of the chord from the nose, `h` the height off the flat bottom in chords. The same sums as canopy.py's."""
    def __init__(w, pull=.04):
        w.pull = pull; half = LINK[0]; w.mid = np.array([0, LINK[1], LINK[2]]); k = CELL * .978; ang = math.asin((k / 2 - half) / LINE); pts = []
        for i in range(4): pts.append((half + LINE * math.sin(ang), LINE * math.cos(ang))); ang += 2 * math.asin(k / 2 / LINE)
        w.pts = np.array([(-x, z) for x, z in pts[::-1]] + pts)

    def at(w, s, a, h):
        s, a, h = np.broadcast_arrays(*(np.asarray(q, float) for q in (s, a, h))); c = np.clip((s // 2).astype(int), 0, 6); t = s / 2 - c; A, B = w.pts[c], w.pts[c + 1]; d = B - A; n = unit(np.stack([-d[..., 1], d[..., 0]], -1)); p = A + d * t[..., None] + n * (.075 * (1 - (2 * t - 1) ** 2))[..., None]
        ang = lambda i: np.arctan2(w.pts[i][..., 0], w.pts[i][..., 1] + .6); q = ang(c) * (1 - t) + ang(c + 1) * t; n = np.stack([np.sin(q), np.cos(q)], -1); C, S = math.cos(TRIM), math.sin(TRIM)
        y = (a - OVER) * CHORD; z = h * CHORD - w.pull * ease((a - .78) / .22) * np.clip(abs(s - 7) / 5, 0, 1); return np.stack([w.mid[0] + p[..., 0] + n[..., 0] * z, w.mid[1] + y * C - n[..., 1] * z * S, w.mid[2] + p[..., 1] + y * S + n[..., 1] * z * C], -1)

    def puff(w, s, a, under):
        """How far the cloth swells between two ribs: near a half circle at the front, less where the wing is thin."""
        t = np.asarray(s, float) % 1; f = (4 * t * (1 - t)) ** .62; thick = np.clip((top(a) - low(a)) / .164, 0, 1); front = 1 + .35 * np.exp(-np.asarray(a, float) / .10)
        return f * CELL / 2 * (.115 if under else .215 * front) * thick ** .55 / CHORD

    def upper(w, s, a): return w.at(s, a, top(a) + w.puff(s, a, False))

    def lower(w, s, a):
        near = np.minimum(np.asarray(s) % 2, 2 - np.asarray(s) % 2); tug = sum(.0055 * np.exp(-(((np.asarray(a) - q) / .026) ** 2)) for q in AT.values()) * np.exp(-(near / .16) ** 2); return w.at(s, a, low(a) - w.puff(s, a, True) - tug)


class Mesh:
    def __init__(m): m.P, m.E, m.C, m.K, m.F, m.n = [], [], [], [], [], 0
    def add(m, P, e, c, kind, F):
        P = np.asarray(P, float).reshape(-1, 3); m.P.append(P); m.E.append(np.asarray(e, float).reshape(-1, 2)); m.C.append(np.broadcast_to(np.asarray(c, float), (len(P), 3))); m.K.append(np.full(len(P), kind)); m.F.append(np.asarray(F, int) + m.n); m.n += len(P); return np.arange(m.n - len(P), m.n)
    def grid(m, P, s, a, sub, flip):
        r, c = P.shape[:2]; i = np.arange(r * c).reshape(r, c); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); F = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); s, a = np.broadcast_arrays(s, a)
        return m.add(P, np.stack([s / 14, a], -1), (sub * 40 / 255, 0, 0), CLOTH, F[:, ::-1] if flip else F)


def cloth(w, m):
    t = .5 - .5 * np.cos(np.linspace(0, math.pi, 11)); up = np.r_[0, .006, np.linspace(.016, .12, 8), np.linspace(.15, 1, 24)][:, None]; dn = np.r_[MOUTH, MOUTH + .008, np.linspace(.09, 1, 20)][:, None]
    for i in range(14):      # each half cell by itself, so that light turns sharply where it is sewn to the rib
        s = np.clip(i + t, i + 1e-7, i + 1 - 1e-7)[None]
        m.grid(w.upper(s, up), s, up, SKIN, True); m.grid(w.lower(s, dn), s, dn, UNDER, False)
    a = np.r_[np.linspace(0, .12, 6), np.linspace(.18, 1, 14)][:, None]
    for i in range(15):
        e = i in (0, 14); s = min(max(float(i), 1e-7), 14 - 1e-7); h = np.linspace(0, 1, 6 if e else 3)[None]; H = low(a) * (1 - h) + top(a) * h; P = w.at(s, a, H)
        if e: P = P + np.array([(1 if i else -1) * .030, 0, 0]) * (4 * h * (1 - h) * np.clip((top(a) - low(a)) / .1, 0, 1))[..., None]
        m.grid(P, np.full_like(H, i), a + 0 * H, END if e else RIB, i == 0)


def skirts(w, m):
    """The stabilisers, as in canopy.py: cloth hanging below each end from the outer lines, blown out in lobes between them. Where each line is tied to it."""
    knots = [.05, *AT.values(), .93]; deep = [.03, .34, .36, .34, .26, .03]; tied = {}
    for S, s in ((1, 14 - 1e-7), (-1, 1e-7)):
        a = np.concatenate([np.linspace(knots[k], knots[k + 1], 9)[:-1] for k in range(5)] + [[knots[-1]]]); k = np.clip(np.searchsorted(knots, a, "right") - 1, 0, 4); t = (a - np.array(knots)[k]) / (np.array(knots)[k + 1] - np.array(knots)[k]); lobe = 4 * t * (1 - t)
        d = np.interp(a, knots, deep) * (1 - .20 * lobe * np.isin(k, (1, 2, 3))); e = np.linspace(0, 1, 7)[None]; P0 = w.at(s, a, low(a)); run = unit(LINK * [S, 1, 1] - P0); out = np.array([S, 0, .15]); out = unit(out - run * np.sum(out * run, 1, keepdims=True))
        P = P0[:, None] + run[:, None] * (d[:, None, None] * e[..., None]) + out[:, None] * (.085 * lobe[:, None] * np.sin(np.pi * (.12 + .70 * e)) * e ** .35 * np.minimum(d / .2, 1)[:, None])[..., None]
        m.grid(P, 14 * e, a[:, None] + 0 * e, SKIRT, S > 0); tied[14 if S > 0 else 0] = {q: P[int(np.argmin(abs(a - x))), -1] for q, x in AT.items()}
    return tied


def strings(w, tied):
    """Every line, as [the ends it is tied to, with `share` saying where between them each corner is]. Two to a rib at the front (A, B) join on the way down, and two at the back (C, D); the brakes run from the outer half of the tail to his hands. The lowest part has a point every 5 cm: line twists wind it round and round (land.js, wrong())."""
    out = []
    for S in (-1, 1):
        for pair, y in (("AB", .022), ("CD", .140)):
            for k, i in enumerate([0, 2, 4, 6] if S < 0 else [8, 10, 12, 14]):
                s = min(max(float(i), 1e-7), 14 - 1e-7); foot = np.array([S * .2245 + (k - 1.5) * .0045, y, .548]); tops = [tied[i][q] if i in tied else w.lower(s, AT[q]) for q in pair]; ends = np.array([foot, *tops]); knot = np.array([.26, .37, .37]); out.append((LINE_, .0013, ends, [(np.array([1., 0, 0]), knot, 44), (knot, np.array([0, 1., 0]), 5), (knot, np.array([0, 0, 1.]), 5)]))
        P = [w.at(s if S < 0 else 14 - s, 1.0, 0.) for s in (.02, 1, 2, 4)]; ends = np.array([[S * .235, .125, .400], *P]); I = np.eye(5); k0 = .48 * I[0] + .13 * I[1:].sum(0); k1, k2 = .5 * k0 + .25 * (I[1] + I[2]), .5 * k0 + .25 * (I[3] + I[4])
        out.append((BRAKE, .0011, ends, [(I[0], k0, 44), (k0, k1, 6), (k0, k2, 6), (k1, I[1], 5), (k1, I[2], 5), (k2, I[3], 5), (k2, I[4], 5)]))
    return out


def label(P, T):
    """person.js's label(): which part of the old canopy each point is, by where its piece is on the open wing."""
    same = np.unique(np.round(P, 5), axis=0, return_inverse=True)[1].ravel(); up = np.arange(same.max() + 1); t = same[T]
    while True:
        lo = up[t].min(1); new = up.copy(); np.minimum.at(new, t.ravel(), np.repeat(lo, 3)); new = new[new]
        if (new == up).all(): break
        up = new
    piece = np.unique(up[same], return_inverse=True)[1].ravel(); k = piece.max() + 1; lo, hi = np.full((k, 3), 99.), np.full((k, 3), -99.); np.minimum.at(lo, piece, P); np.maximum.at(hi, piece, P); tall = hi[:, 2] - lo[:, 2]
    is_ = np.select([lo[:, 1] > 3, (lo[:, 2] > 3.9) & (hi[:, 1] > 3), lo[:, 2] > 1.8, lo[:, 2] > .56, (tall > 1) & (lo[:, 2] < .48), tall > 1, (lo[:, 2] > .2) & (hi[:, 2] < .45)], [PILOT, BRIDLE, CLOTH, SLIDER, BRAKE, LINE_, TOGGLE], STILL); return is_[piece]


def among(new, old, k=10, ways=None):
    """For each new point, the old ones it lies among on the open wing, how much it goes with each, and how far off it is from where they would put it."""
    I, W = np.zeros((len(new), k), int), np.zeros((len(new), k))
    for a in range(0, len(new), 400):
        d = np.linalg.norm(new[a:a + 400, None] - old[None], axis=2)
        if ways is not None: d = d + .05 * (1 - ways[0][a:a + 400] @ ways[1].T)      # the top goes with the top, where the two are close
        j = np.argpartition(d, k, 1)[:, :k]; e = np.take_along_axis(d, j, 1); I[a:a + 400] = j; W[a:a + 400] = (np.maximum(1 - e / (e.max(1, keepdims=True) * 1.05), 0) / (e + .012)) ** 1.5
    W /= W.sum(1, keepdims=True); return I, W, new - np.einsum("nk,nkj->nj", W, old[I])


def turn(A, B, W):
    """The turn that best takes each little cloud A to its cloud B."""
    M = np.einsum("nk,nki,nkj->nij", W, B, A) + 1e-9 * np.eye(3); u, _, v = np.linalg.svd(M); s = np.linalg.det(u @ v); u[:, :, 2] *= s[:, None]; return u @ v


DIP = {5.2: .014, 5.6: .24, 6.: .025}; TIGHT = 2.                         # person.js: the brakes being let off is played live, and a line is straight once it is tight


def rebuild(stages, T, C, at, normals):
    """stages: the old canopy at each moment (metres, Z up), the last the open wing. Gives the new one: places, ways, colors (square of what is kept), kinds, e, triangles."""
    P = stages[-1]; kind = label(P, T); w, m = Wing(), Mesh(); cloth(w, m); tied = skirts(w, m); n0 = m.n; N0 = np.concatenate([x for x in m.P]); F0 = np.concatenate(m.F); old = np.flatnonzero(kind == CLOTH); on = normals(P, T)[old]
    nn = normals(N0, F0); sub = np.concatenate(m.C)[:, 0] * 255 / 40; nn[np.isin(np.round(sub), (RIB,))] = 0; I, W, off = among(N0, P[old], 10, (nn, on)); print("  new wing", n0, "points, off the old one by", (np.percentile(np.linalg.norm(off, axis=1), [50, 95, 100]) * 1000).round(), "mm")
    kept = np.isin(kind, (STILL, TOGGLE, BRIDLE, PILOT)); keep = np.flatnonzero(kept); back = np.full(len(P), -1); back[keep] = np.arange(len(keep)); tk = T[kept[T].all(1)]; m.add(P[keep], np.zeros((len(keep), 2)), 0, 0, back[tk]); m.C[-1] = np.sqrt(np.clip(C[keep], 0, 1)); m.K[-1] = kind[keep]
    # the lines: strips two points wide, spread to face the eye as they are drawn. e: which side, and how thick
    S, runs = strings(w, tied), []
    for q, (k, r, ends, parts) in enumerate(S):
        for a, b, c in parts:
            g = np.linspace(0, 1, c)[:, None]; share = a * (1 - g) + b * g; L = share @ ends; i = np.arange(c - 1) * 2; F = np.concatenate([np.stack([i, i + 1, i + 3], 1), np.stack([i, i + 3, i + 2], 1)]); ids = m.add(np.repeat(L, 2, 0), np.column_stack([np.tile([0, 1], c), np.full(2 * c, r / .01)]), np.sqrt((.30, .29, .26) if k == LINE_ else (.36, .30, .17)), k, F); runs.append((q, ids, share, L))
    ends = np.concatenate([s[2] for s in S]); first = np.cumsum([0] + [len(s[2]) for s in S]); isfoot = np.zeros(len(ends), bool); isfoot[first[:-1]] = True; Ie, We, offe = among(ends, P[old]); strung = np.flatnonzero(np.isin(kind, (LINE_, BRAKE))); If, Wf, offf = among(ends[isfoot], P[strung], 6); LL = np.concatenate([r[3] for r in runs]); Il, Wl, offl = among(LL, P[strung], 8)
    N, F = m.n, np.concatenate(m.F); pos, nor = np.zeros((len(stages), N, 3)), np.zeros((len(stages), N, 3)); mid = np.einsum("nk,nkj->nj", W, P[old][I]); A = P[old][I] - mid[:, None]; wide = np.ptp(P[old], 0)[0]
    for s, Q in enumerate(stages):
        Q = Q.copy(); d = next((v for t, v in DIP.items() if abs(at[s] - t) < .02), 0)
        if d: Q[(kind == TOGGLE) | ((kind == BRAKE) & (P[:, 2] < .45)), 2] += d
        q = Q[old]; spread = min(1., np.ptp(q, 0)[0] / wide); B = q[I]; c = np.einsum("nk,nkj->nj", W, B); R = turn(A, B - c[:, None], W); size = np.clip(np.sqrt(np.einsum("nk,nki,nki->n", W, B - c[:, None], B - c[:, None]) / np.einsum("nk,nki,nki->n", W, A, A)), 0, 1)
        X = np.zeros((N, 3)); X[:n0] = c + np.einsum("nij,nj->ni", R, off) * (size * spread ** .5)[:, None]; X[n0:n0 + len(keep)] = Q[keep]
        if s == len(stages) - 1: X[:n0] = N0
        E = np.einsum("nk,nkj->nj", We, q[Ie]) + offe * spread; E[isfoot] = np.einsum("nk,nkj->nj", Wf, Q[strung][If]) + offf; straight = np.clip((at[s] - TIGHT) / .15, 0, 1); loose_ = np.einsum("nk,nkj->nj", Wl, Q[strung][Il]) + offl * spread; o = 0
        nor[s, :n0 + len(keep)] = normals(X[:n0 + len(keep)], F[(F < n0 + len(keep)).all(1)])
        for k, ids, share, L in runs:
            Y = share @ E[first[k]:first[k + 1]]; Y = Y * straight + loose_[o:o + len(L)] * (1 - straight); o += len(L); X[ids] = np.repeat(Y, 2, 0); nor[s, ids] = np.repeat(unit(np.gradient(Y, axis=0) + 1e-9), 2, 0)
        pos[s] = X
    return pos, nor, np.concatenate(m.C), np.concatenate(m.K), np.concatenate(m.E), F
