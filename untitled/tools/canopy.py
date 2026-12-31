"""His canopy, open and flying: a seven-cell BASE wing with its lines, slider, risers, brakes, bridle and pilot chute (Ric, 2026-12-30: "Start the canopy").

  blender-launcher --background <out>/still.blend --python untitled/tools/canopy.py -- <out> wing [names from VIEWS]     the wing alone, quickly
  blender-launcher --background <walking.blend> --python untitled/tools/canopy.py -- <out> fly [save] [names]            him hanging under it, his container open

It uses pack.py's helpers, so it logs to pack.log too. RIG.md says what it was measured against. Metres; he faces -Y, so it flies that way; X is his left."""
import bpy, math, os, sys, time
import numpy as np
from mathutils import Matrix, Vector
from mathutils.geometry import delaunay_2d_cdt

sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import cordura, pack
from pack import ARGS, BEGAN, MID, OUT, WEB, Part, bind, circle, curve, ease, even, lerp, quads, sheet, stitches, strip, sweep, unit
AREA, SPAN = 240 * .3048 ** 2, None                                      # 240 square feet: about right for him with his gear
ASPECT = 2.0                                                             # span over chord, judged from photographs taken straight up at one
CHORD = math.sqrt(AREA / ASPECT); FLAT = CHORD * ASPECT; CELL = FLAT / 7
TRIM = math.radians(7)                                                   # its nose sits this far below its tail
LINE = 3.15                                                              # links to cloth; judged
OVER = .33                                                               # this much of the chord is ahead of the point he hangs under
AT = dict(A=.094, B=.310, C=.531, D=.750)                                # where the lines meet the bottom, as shares of the chord
TOP = np.array([(0, .0606), (.030, .101), (.072, .1316), (.114, .148), (.177, .1567), (.218, .159), (.281, .1557), (.403, .1337), (.605, .092), (.694, .073), (.79, .052), (1, .006)])     # the wing's outline, in chords
MOUTH = .092                                                             # the open nose slopes from the top's front edge back to here on the bottom
PORTS = ((.187, .216, .026, .092), (.406, .436, .026, .092), (.632, .650, .024, .061))      # holes in the ribs that let air pass from cell to cell
# Ric, 2026-12-30: "make the parachoot look cooler keep it real but dark colors". Then "remove the orange. dust it up a but this is a game." Black at the front, a swept V of ash gray and midnight blue, charcoal behind it, black tail.
# The underside is the lighter one, because it is the side in shadow and all-black cloth there lost the design.
ABOVE, UNDER = ("black", "smoke", "black", "ash", "night", "smoke", "black"), ("slate", "ash", "night", "black", "slate")


def cuts(s, under):
    """Where one color of cloth is sewn to the next, as shares of the chord from the nose: straight cuts swept back from the middle to the tips. Underneath they start behind the vents."""
    x = abs(np.asarray(s, float) - 7) / 7; b1 = (.36 + .34 * x) if under else (.24 + .46 * x); b2 = b1 + (.075 if under else .055) * (1 - .62 * x); b3 = b2 + .185 * (1 - .70 * x); tail = .845 + .105 * x
    return [b1, b2, b3, tail] if under else [b1 - .062 * (1 - .4 * x), b1 - .040 * (1 - .4 * x), b1, b2, b3, tail]


VENTED = (1, 3, 5)


def top(a): return np.interp(a, PROFILE[0], PROFILE[1])
_p = curve(np.column_stack([TOP, np.zeros(len(TOP))]), 400); PROFILE = (np.maximum.accumulate(_p[:, 0]), _p[:, 1])
def low(a): return np.clip((MOUTH - np.asarray(a, float)) / MOUTH, 0, 1) * TOP[0, 1]


class Wing:
    """Where every point of the canopy is. `s` runs across it, 0 to 14, a half cell each: even ribs carry lines, odd ones float a little higher between them.
    `a` is the share of the chord from the nose, `h` the height off its flat bottom in chords."""
    def __init__(w, links, pull=.04):
        w.links = links; w.pull = pull; mid = (links[0] + links[1]) / 2; half = abs(links[0][0] - links[1][0]) / 2; w.mid = mid; k = CELL * .978; ang = math.asin((k / 2 - half) / LINE); pts = []
        for i in range(4): pts.append((half + LINE * math.sin(ang), LINE * math.cos(ang))); ang += 2 * math.asin(k / 2 / LINE)
        w.pts = np.array([(-x, z) for x, z in pts[::-1]] + pts); w.fore = np.array([0, -math.cos(TRIM), -math.sin(TRIM)])

    def base(w, s):
        """Across: the bottom's own line, straight between lined ribs but for the arch of each cell, and the way out of it."""
        s = np.asarray(s, float); c = np.clip((s // 2).astype(int), 0, 6); t = s / 2 - c; A, B = w.pts[c], w.pts[c + 1]; d = B - A; n = np.stack([-d[..., 1], d[..., 0]], -1) / np.linalg.norm(d, axis=-1, keepdims=True); arch = .075 * (1 - (2 * t - 1) ** 2); p = A + d * t[..., None] + n * arch[..., None]
        ang = lambda i: np.arctan2(w.pts[i][..., 0], w.pts[i][..., 1] + .6); q = lerp(ang(c), ang(c + 1), t); return p, np.stack([np.sin(q), np.cos(q)], -1)

    def at(w, s, a, h):
        s, a, h = np.broadcast_arrays(np.asarray(s, float), np.asarray(a, float), np.asarray(h, float)); p, n = w.base(s); up = np.array([0, -w.fore[2], 0]) * 0; c, sn = math.cos(TRIM), math.sin(TRIM); y = (a - OVER) * CHORD; z = h * CHORD
        droop = -w.pull * ease((a - .78) / .22) * np.clip(abs(s - 7) / 5, 0, 1); z = z + droop                                                      # the tail's corners, held down a little by the brakes
        return np.stack([w.mid[0] + p[..., 0] + n[..., 0] * z, w.mid[1] + y * c - n[..., 1] * z * sn, w.mid[2] + p[..., 1] + y * sn + n[..., 1] * z * c], -1)

    def out(w, s, a, e=.002): return unit(w.at(s, a, .05) - w.at(s, a, 0.))

    def puffed(w, s, a, under):
        """How far the cloth of a half cell swells between its ribs."""
        t = np.asarray(s, float) % 1; f = (4 * t * (1 - t)) ** .72; thick = np.clip((top(a) - low(a)) / .159, 0, 1); return f * CELL / 2 * (.115 if under else .165) * thick ** .55 / CHORD

    def upper(w, s, a, off=0.): return w.at(s, a, top(a) + w.puffed(s, a, False) + off / CHORD)

    def lower(w, s, a, off=0.):
        tug = 0
        for q in AT.values(): tug = tug + .0045 * np.exp(-(((np.asarray(a) - q) / .022) ** 2)) * np.exp(-((np.minimum(np.asarray(s) % 2, 2 - np.asarray(s) % 2)) / .16) ** 2)
        return w.at(s, a, low(a) - w.puffed(s, a, True) - tug - off / CHORD)


def grid(part, P, uv, flip=False):
    f = quads(*P.shape[:2]); part.add(P, f[:, ::-1] if flip else f, uv)


def skins(w):
    m = 15; nose = lambda k: np.r_[np.linspace(0, .30, 18)[:-1], np.linspace(.30, 1, k - 17)]
    for i in range(14):
        t = np.linspace(0, 1, m)[None]; edge = lambda x: np.clip(i + x, i + 1e-6, i + 1 - 1e-6)
        for under in (False, True):
            seams = [np.full_like(t, MOUTH if under else 0)] + cuts(i + t, under) + [np.ones_like(t)]
            for k, c in enumerate(UNDER if under else ABOVE):
                rows = max(5, int(90 * float((seams[k + 1] - seams[k]).max()))); e = (nose(max(rows, 34)) if k == 0 and not under else np.linspace(0, 1, rows))[:, None]; a = lerp(seams[k], seams[k + 1], e)
                if k == 0 and under: a = np.vstack([np.linspace(MOUTH, .335, 27)[:, None] * np.ones((1, m)), lerp(.335, seams[1], np.linspace(0, 1, max(4, int(90 * float((seams[1] - .335).max()))))[1:, None])])      # square to the cell as far as the vents, then out to the cut
                off = np.zeros_like(a)
                if k: a = np.vstack([a[:1] - .0018, a]); off = np.zeros_like(a); off[0] = -.0007      # tucked under the panel ahead of it, as a sewn seam is: no light between them
                uv = np.stack([(i + t * np.ones_like(a)) * CELL / 2, a * CHORD], -1); P = (w.lower if under else w.upper)(edge(t * np.ones_like(a)), a, off)
                if not (k == 0 and under and i // 2 in VENTED): grid(Part("bottom skin" if under else "top skin", "canopy " + c, "back"), P, uv, not under)
                else: front = (a, P, uv)
            for b in cuts(np.linspace(i, i + 1, 24), under): tape(w, np.linspace(i, i + 1, 24), b, .011, "tape seam", 1, not under)
        if i // 2 in VENTED:                                             # the bottom is cut away behind a hood; air gets in there while the nose is still shut
            a, P, uv = front; n = len(a); mat = "canopy slate"; t = t * np.ones_like(a)
            v0, v1 = .240, .302; r0, r1 = np.argmin(abs(a[:, 0] - v0)), np.argmin(abs(a[:, 0] - v1)); c0, c1 = (1, m - 1) if i % 2 == 0 else (0, m - 2); hole = np.zeros((n - 1, m - 1), bool); hole[r0:r1, c0:c1] = True; f = quads(n, m)[~hole.ravel()]; Part("bottom skin", mat, "back").add(P, f, uv)
            # the flap inside: sewn along the front edge and the sides, lifted by the air coming in, with a row of holes ahead of it
            e = np.linspace(0, 1, 14)[:, None]; tt = t[:1, c0:c1 + 1]; av = lerp(a[r0, 0], a[r1, 0] + .012, e) * np.ones_like(tt); sv = np.clip(i + tt, i + 1e-6, i + 1 - 1e-6) * np.ones_like(e); q = (tt - tt.min()) / (tt.max() - tt.min()); lift = .030 * np.sin(e * math.pi * .62) * (4 * q * (1 - q)) ** .5 + .0012
            V = w.at(sv, av, low(av) - w.puffed(sv, av, True) + lift); grid(Part("vent flap", mat, "back"), V, np.stack([sv * CELL / 2, av * CHORD], -1))
            for x in np.linspace(.17, .83, 4):
                g = np.linspace(0, 2 * math.pi, 20, endpoint=False); C = np.vstack([w.lower(i + x + .062 * np.cos(g), .213 + .0088 * np.sin(g), .0012), w.lower(i + x, .213, .0012)[None]]); Part("vent holes", "vent mesh", "back").add(C, [[k, (k + 1) % 20, 20, 20] for k in range(20)], np.vstack([np.stack([np.cos(g), np.sin(g)], 1) * .02, [[0, 0]]]))
            for aa in (a[r0, 0], a[r1, 0], .194): tape(w, np.linspace(i, i + 1, 24), np.full(24, aa), .012, "tape gray", 1)
    # hems along the front edges, and the tail
    s = np.linspace(0, 14, 14 * 14 + 1)
    for i in range(14):
        ss = np.clip(np.linspace(i, i + 1, 16), i + 1e-6, i + 1 - 1e-6); mat = "canopy black"
        for fn, a0, a1 in ((w.upper, 0, .006), (w.lower, MOUTH, MOUTH + .006)): E = np.stack([fn(ss, np.full(16, lerp(a0, a1, e)), .0016 * o) for e, o in ((1, 1), (.3, 1.2), (0, 0), (.3, -1.2), (1, -1))]); grid(Part("nose hem", mat, "back"), E, np.stack([np.tile(ss * CELL / 2, (5, 1)), np.linspace(0, .04, 5)[:, None] * np.ones((1, 16))], -1))
        E = np.stack([w.upper(ss, np.full(16, .992), .0008), w.at(ss, np.full(16, 1.004), .005), w.at(ss, np.full(16, 1.004), 0.), w.lower(ss, np.full(16, .992), .0008)]); grid(Part("tail hem", mat, "back"), E, np.stack([np.tile(ss * CELL / 2, (4, 1)), np.linspace(0, .06, 4)[:, None] * np.ones((1, 16))], -1), True)


def tape(w, s, a, wide, mat, off=0, upper=False):
    """Tape sewn flat on the wing along any line of it."""
    s = np.clip(s, 1e-6, 14 - 1e-6); fn = w.upper if upper else w.lower; L = fn(s, a, .0010 + .0002 * off); N = unit(fn(s, a, .02) - fn(s, a, 0.)); sweep(Part("wing tape", mat, "back"), L, N, [(-wide / 2, 0), (-wide * .47, .0007), (wide * .47, .0007), (wide / 2, 0)], ends=False)


def ribs(w):
    """The walls between cells, cut to the wing's outline with their ports, and on the lined ones the tapes that spread each line's pull up to the top."""
    a = np.r_[np.linspace(0, .12, 14)[:-1], np.linspace(.12, 1, 60)]; edge = [(x, float(top(x))) for x in a] + [(x, 0.) for x in np.linspace(1, MOUTH, 50)]; holes = []
    for x0, x1, y0, y1 in PORTS: r = (x1 - x0) * .32; c = [(x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180), (x1 - r, y0 + r, 270)]; holes.append([(cx + r * math.cos(math.radians(g + d)), cy + r * math.sin(math.radians(g + d))) for cx, cy, g in c for d in (0, 30, 60, 90)])
    ins = [(x, y) for x in np.arange(.03, .98, .022) for y in np.arange(.012, .15, .022) if y < top(x) - .008 and y > low(x) + .008 and not any(x0 - .006 < x < x1 + .006 and y0 - .006 < y < y1 + .006 for x0, x1, y0, y1 in PORTS)]
    V = [Vector(p) for p in edge]; F = [list(range(len(edge)))]
    for h in holes: F.append(list(range(len(V), len(V) + len(h)))[::-1]); V += [Vector(p) for p in h]
    V += [Vector(p) for p in ins]; v, _, f, *_ = delaunay_2d_cdt(V, [], F, 1, 1e-6); v = np.array(v); cen = np.array([v[list(q)].mean(0) for q in f]); keep = np.array([not any(x0 < c[0] < x1 and y0 < c[1] < y1 for x0, x1, y0, y1 in PORTS) for c in cen]); f = np.array([(*q, q[2]) for q in f])[keep]
    every = np.array([(*q, q[2]) for q in delaunay_2d_cdt([Vector(p) for p in edge + ins], [], [list(range(len(edge)))], 1, 1e-6)[2]]); solid = np.array(edge + ins)
    for i in range(15):
        s = np.clip(float(i), 1e-6, 14 - 1e-6); mat = "canopy black" if i in (0, 14) else "canopy night"; vv, ff = (solid, every) if i in (0, 14) else (v, f); Part("rib", mat, "back").add(w.at(s, vv[:, 0], vv[:, 1]), ff, vv * CHORD)
        for u in ((True, False) if i % 2 == 0 else (True,)): x = np.linspace(.006 if u else MOUTH + .004, .994, 90); tape(w, np.full(90, s), x, .011, "tape seam", 2, u)
        if i % 2: continue
        for q, (f0, f1) in zip(AT.values(), ((None, .20), (.18, .43), (.405, .60), (.69, .787))):
            for x in (f0, f1):
                if x is None: continue
                e = np.linspace(0, 1, 12); L = w.at(s, lerp(q, x, e), lerp(.002, float(top(x)) - .002, e))
                for side in (1, -1): N = unit(np.repeat((w.at(s + .01, .3, .05) - w.at(s - .01, .3, .05))[None], 12, 0)) * side; sweep(Part("rib tape", "tape gray", "back"), L + N * .0006, N, [(-.008, 0), (-.0075, .0005), (.0075, .0005), (.008, 0)], ends=False)


def ends(w):
    """The stabilisers: a skirt of cloth below each end, held by the outer lines and blown out in lobes between them."""
    knots = [.05, AT["A"], AT["B"], AT["C"], AT["D"], .93]; deep = [.03, .34, .36, .34, .26, .03]; W = []
    for S, s in ((1, 14 - 1e-6), (-1, 1e-6)):
        a = np.concatenate([np.linspace(knots[k], knots[k + 1], 15)[:-1] for k in range(5)] + [[knots[-1]]]); k = np.clip(np.searchsorted(knots, a, "right") - 1, 0, 4); t = (a - np.array(knots)[k]) / (np.array(knots)[k + 1] - np.array(knots)[k]); lobe = 4 * t * (1 - t)
        d = np.interp(a, knots, deep) * (1 - .20 * lobe * (np.isin(k, (1, 2, 3)))); e = np.linspace(0, 1, 16)[None]; P0 = w.at(s, np.maximum(a, 0), np.maximum(low(a), 0.)); near = 0 if S < 0 else 1; link = w.links[near]; run = unit(link - P0); outw = np.array([S * 1., 0, .15]); outw = unit(outw - run * np.sum(outw * run, 1, keepdims=True))
        P = P0[:, None] + run[:, None] * (d[:, None, None] * e[..., None]) + outw[:, None] * (.085 * lobe[:, None] * np.sin(np.pi * (.12 + .70 * e)) * e ** .35 * np.minimum(d / .2, 1)[:, None])[..., None]; uv = np.stack([d[:, None] * e, np.repeat(a[:, None] * CHORD, 16, 1)], -1); grid(Part("stabiliser", "canopy black", "back"), P, uv, S > 0); N = outw; bind("stabiliser edge", P[:, -1], N, .0004, "back", -S, mat="tape gray", sew=False)
        W.append({q: P[int(np.argmin(abs(a - x))), -1] for q, x in AT.items()})
        for q in AT: j = int(np.argmin(abs(a - AT[q]))); sweep(Part("wing tape", "tape gray", "back"), P[j] + N[j] * .0010, np.repeat(N[j][None], 16, 0), [(-.008, 0), (-.0075, .0006), (.0075, .0006), (.008, 0)], ends=False)
    return {14: W[0], 0: W[1]}


def pocket(w):
    """On top at the middle of the tail: the pocket the lines are stowed in when it is packed. And further forward, where the bridle is sewn on."""
    a, t = np.meshgrid(np.linspace(.905, .985, 14), np.linspace(-1, 1, 24), indexing="ij"); s = 7 + t * .36; q = (a - .905) / .08; P = w.upper(s, a, .0016 + .016 * (1 - t ** 4) * np.sin(np.pi * np.clip(q, 0, 1)) ** .6 * (1 - .4 * q)); grid(Part("tail pocket", "canopy smoke", "back"), P, np.stack([s * CELL / 2, a * CHORD], -1), True)
    for L in (P[0], P[-1], P[:, 0], P[:, -1]): sweep(Part("wing tape", "tape seam", "back"), L, np.repeat(w.out(7., .95)[None], len(L), 0), [(-.008, 0), (-.0075, .0009), (.0075, .0009), (.008, 0)], ends=False)
    for g in (-.06, .06): tape(w, np.full(20, 7.) + g + np.linspace(-g, g, 20) * 2, np.linspace(.30, .42, 20), .018, "tape gray", 3, True)
    return w.upper(7., .36, .004)


# --- lines
def line(p, q, r=.0016, mat="line", sag=0., n=None):      # the brakes are kept apart, so what they touch can be checked
    d = np.linalg.norm(q - p); n = n or max(4, int(d / .12)); t = np.linspace(0, 1, n)[:, None]; L = p + (q - p) * t + np.array([0, 1, .15]) * (sag * 4 * t * (1 - t)); N = np.repeat(np.array([[1., .3, 0]]), n, 0); sweep(Part("brake lines" if mat == "line ash" else "lines", mat, "back"), L, N, circle(r, 6, .7)); return float(np.linalg.norm(np.diff(L, axis=0), axis=1).sum())


def cord(P, r, mat="line", name="lines"):
    """A line that bends: through each of these points, turning over a couple of centimetres where it is held."""
    P = np.asarray(P, float); L = curve(P, max(24, int(np.linalg.norm(np.diff(P, axis=0), axis=1).sum() / .004))); sweep(Part(name, mat, "back"), L, np.repeat(np.array([[.1, 1., 0]]), len(L), 0), circle(r, 8, .8)); return float(np.linalg.norm(np.diff(L, axis=0), axis=1).sum())


RISE = .050                                                              # how far over a link the slider's ring sits


def gathered(foot, tops):
    """The ring of the slider over one link: where it is, and which way its lines go through it."""
    c = foot + np.array([0, 0, RISE]); return c, unit(unit(np.mean([unit(t - c) for t in tops], 0)) + [0, 0, 1.2])


def tab(p, up, across, mat="tape gray"):
    """The loop of tape a line is tied to."""
    g = np.linspace(-.25 * math.pi, 1.25 * math.pi, 14)[:, None]; c = p - up * .012; L = c - (np.sin(g) * up * .011 - np.cos(g) * across * .006); sweep(Part("line tabs", mat, "back"), L, -np.sin(g) * up + np.cos(g) * across, strip(.012, .0011)); return p - up * .023


def link(c, up, across):
    """A stainless link: a long loop of rod with a nut on one side."""
    g = np.linspace(0, 2 * math.pi, 40, endpoint=False); x, y = .0125 * np.cos(g), .0155 * np.sin(g) + .009 * np.tanh(4 * np.sin(g)); out = np.cross(up, across); L = c + across * x[:, None] + up * y[:, None]; sweep(Part("links", "steel", "back"), L, np.repeat(out[None], 40, 0), circle(.0024, 10), True); q = np.linspace(-.0075, .0075, 6)[:, None]; sweep(Part("links", "steel", "back"), c + across * .0125 + up * q, np.repeat(out[None], 6, 0), circle(.0042, 6))


def solid(name):
    """What has been made so far under this name, to measure distances to."""
    from mathutils.bvhtree import BVHTree; V, F, n = [], [], 0
    for q in [q for k, L in pack.PARTS.items() if k.split("|")[0] == name for q in L]: V += np.vstack(q.v).tolist(); F += (np.vstack(q.f) + n).tolist(); n += q.n
    return BVHTree.FromPolygons(V, F)


def taut(p, q, r=.0019):
    """The brake line between its two rings, pulled tight: straight, but for resting on the back of the strap, the link and the knots where they are in its way."""
    n = 80; L = lerp(p, q, np.linspace(0, 1, n)[:, None]); over = [solid(k) for k in ("riser", "riser loop", "links", "line loops")]; y = np.full(n, -9.)
    for i in range(4, n - 3):
        for b in over:
            for o in (-r, 0, r):
                h = b.ray_cast(Vector(L[i] + [o, .06, 0]), Vector((0, -1, 0)), .09)[0]
                if h: y[i] = max(y[i], h[1] + r)
    y[0], y[-1] = L[0, 1], L[-1, 1]; keep = []
    for i in range(n):      # the string: every point that would only be a dent is dropped
        while len(keep) > 1 and (y[keep[-1]] - y[keep[-2]]) * (i - keep[-2]) <= (y[i] - y[keep[-2]]) * (keep[-1] - keep[-2]): keep.pop()
        keep.append(i)
    L[:, 1] = np.interp(np.arange(n), keep, y[keep]); print("BRAKE rests", round(1000 * float(np.abs(L[:, 1] - np.linspace(p[1], q[1], n)).max()), 1), "mm off straight"); return L[::4].tolist() + [q]


def rigging(w, hang, skirt, guides):
    """Every line. Beside each other the front two (A, B) of a rib join into one on the way down, and so do the back two (C, D); four of each reach a link.
    Each is looped round its link and goes up through the slider's ring just over it, and only then fans out.
    The pale ones are the brakes: from the outer half of the tail down through the slider's back ring, then the ring on the back riser, to his hands."""
    long = {}; count = 0; rings = {}
    for S in (0, 1):
        for pair, e in (("AB", "front"), ("CD", "rear")):
            foot = hang[(S, e)]; every = [i for i in range(0, 15, 2) if (i >= 7) == bool(S)]; every = sorted(every, key=lambda i: w.at(float(i), .3, 0)[0]); made = []
            for i in every:
                s = np.clip(float(i), 1e-6, 14 - 1e-6); tops = []
                for q in pair: a = skirt[i][q] if i in skirt else w.lower(s, AT[q], .001); up = unit(a - foot); tops.append(tab(a, up, unit(np.cross(up, [1, 0, 0]))))
                made.append((i, tops, lerp(foot, sum(tops) / 2, .74)))
            c, n = gathered(foot, [k for _, _, k in made]); rings[(S, e)] = (c, n); ax = unit(np.array([1., 0, 0]) - n * n[0]); ay = np.cross(n, ax)
            for k, (i, tops, knot) in enumerate(made):
                x = (k - 1.5) * .0045; sin = math.sqrt(1 - (x / .0125) ** 2); rod = foot + np.array([x, 0, .0155 * sin + .009 * math.tanh(4 * sin)]); g = np.linspace(0, 2 * math.pi, 22)[:, None]; sweep(Part("line loops", "line", "back"), rod + .0044 * (np.array([0, 1., 0]) * np.sin(g) + np.array([0, 0, 1.]) * np.cos(g)), np.repeat([[1., 0, 0]], 22, 0), circle(.0019, 8, 1.1))      # round the link itself
                toe = rod + [0, 0, .0046]; hole = c + ax * (k - 1.5) * .0040 + ay * (.0016 if k % 2 else -.0016); u = unit(knot - hole); d = cord([toe, lerp(toe, hole, .5), hole, hole + u * .012, hole + u * .06, hole + u * .13], .0021); d += line(hole + u * .13, knot, .0018); count += 1
                for q, t in zip(pair, tops): long[(q, i)] = d + line(knot, t); count += 1
                sweep(Part("lines", "line", "back"), knot + u * np.linspace(-.06, .01, 6)[:, None], np.repeat([[1., 0, 0]], 6, 0), circle(.0024, 8, .8))
        at = [s if S == 0 else 14 - s for s in (.02, 1, 2, 4)]; P = [w.at(s, 1.002, .0025) for s in at]; c, n = rings[(S, "rear")]; ax = unit(np.array([1., 0, 0]) - n * n[0]);
        g = guides[S]; mid = np.mean(P, 0); hole = c + np.cross(n, ax) * .0084; down = taut(g, hole)
        k0 = lerp(hole, mid, .52); inner, outer = np.mean(P[2:], 0), np.mean(P[:2], 0); k1, k2 = lerp(k0, outer, .5), lerp(k0, inner, .5); u = unit(k0 - hole); cord([*down, hole + u * .012, hole + u * .06, hole + u * .13], .0017, "line ash", "brake lines"); line(hole + u * .13, k0, .0018, "line ash"); line(k0, k1, .0016, "line ash"); line(k0, k2, .0016, "line ash"); count += 3
        for p, k in zip(P, (k1, k1, k2, k2)): up = unit(p - k); line(k, tab(p, up, np.array([1., 0, 0]), "tape gray"), .0016, "line ash"); count += 1
    for q in "ABCD": v = [long[(q, i)] for i in range(0, 15, 2)]; print(f"LINES {q}: {min(v):.2f} to {max(v):.2f} m from link to cloth")
    print("LINES", count, "pieces"); return rings


def slider(rings):
    """The square of mesh that rides down the lines and slows the opening. Down, it is far too big for the space, so it blows back in a bag."""
    inn = lambda S, e: rings[(S, e)][0] + np.array([(1 if S == 0 else -1) * .021, .021 if e == "front" else -.010, .004]); c = [inn(0, "front"), inn(1, "front"), inn(0, "rear"), inn(1, "rear")]; up = np.zeros(3); n = 40; u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n), indexing="ij"); B = lambda x: x[..., None]; P = B((1 - u) * (1 - v)) * c[0] + B(u * (1 - v)) * c[1] + B((1 - u) * v) * c[2] + B(u * v) * c[3] + up
    X, Y = 4 * u * (1 - u), 4 * v * (1 - v); bag = .15 * Y * (.45 + .55 * X) + .05 * X * (1 - Y) ; back = .15 * Y * (.4 + .6 * X) + .05 * X * v + .02 * X; w = pack.lumps(u * .6, v * .5, .16, 9) * .014 * X * Y ** .5; P = P + np.stack([w * .4, back + w, bag + w], -1); N = pack.normals(P); N *= np.sign(N[..., 2].mean() or 1); uv = np.stack([u * .66, v * .52], -1); grid(Part("slider", "slider mesh", "back"), P, uv)
    r = np.vstack([P[:, 0], P[-1, 1:-1], P[::-1, -1], P[0, -2:0:-1]]); q = np.vstack([N[:, 0], N[-1, 1:-1], N[::-1, -1], N[0, -2:0:-1]]); q = unit(np.tile(q, (3, 1)).astype(float)); q = unit(pack.blur(q, 4, 0))[len(r):2 * len(r)]; bind("slider edge", r, q, .0006, "back", 1, True, width=2.2)
    for ((S, e), (g, n)), p in zip(((k, rings[k]) for k in ((0, "front"), (1, "front"), (0, "rear"), (1, "rear"))), c):      # an open steel ring at each corner, on a tab of webbing: its lines run through it
        a = unit(np.array([1., 0, 0]) - n * n[0]); b = np.cross(n, a); q = np.linspace(0, 2 * math.pi, 41)[:-1, None]; d = a * np.cos(q) + b * np.sin(q); prof = [(.0112, -.0010), (.0106, 0), (.0112, .0016), (.0128, .0024), (.0160, .0022), (.0190, .0008), (.0190, -.0006), (.0160, -.0018), (.0128, -.0018)]; R = np.stack([g + d * u + n * v for u, v in prof + prof[:1]]); Part("slider rings", "steel", "back").add(R, quads(len(R), 40, True), np.zeros((len(R) * 40, 2)))
        way = p - g; way = unit(way - n * way.dot(n)); t = np.cross(n, way); q = np.linspace(.0135, .046, 12)[:, None]; sweep(Part("slider edge", "tape", "back"), g + way * q + n * .0002, np.repeat(n[None], 12, 0), strip(.030, .0026))


def chute(w, start):
    """The pilot chute on its bridle, which pulled everything out and now trails behind. Both pins are still on the bridle."""
    end = w.at(7., 1.40, .09); L = curve([start, start + [0, .10, .05], w.upper(7., .70, .07), w.upper(7., 1.0, .13), lerp(w.at(7., 1., .06), end, .55) + [.03, 0, .05], end], 160); T = np.gradient(L, axis=0); g = np.linspace(0, 1, 160); tw = 2.2 * np.sin(g * 5) * ease(g * 3); N0 = np.stack([np.sin(tw), 0 * g, np.cos(tw)], 1); sweep(Part("bridle", "webbing", "back"), L, N0, strip(.0254, .0011), across=1 / .0254 / 1.6); d = unit(L[-1] - L[-8]); print(f"BRIDLE {np.linalg.norm(np.diff(L, axis=0), axis=1).sum():.2f} m")
    for j in (52, 60): p = L[j]; t = unit(T[j]); o = unit(np.cross(t, [1, 0, 0])); x = np.linspace(-1, 1, 25)[:, None]; C = p + o * .006 + t * x * .015 + np.array([1., 0, 0]) * .0034 * x ** 2; sweep(Part("pin", "steel", "back"), C, np.repeat(o[None], 25, 0), circle(.0012, 8)); pack.ring("pin", C[-1] + t * .005, o, t, .0044, .0011, carry="back")
    R = .34; x = unit(np.cross(d, [0, 0, 1.])); y = np.cross(x, d); n, m = 30, 96; g = np.linspace(0, 2 * math.pi, m + 1); lob = abs(np.sin(g * 4)) ** .8; mouth = end + d * .42

    def dome(e, off=0.): r = R * np.sin(e * math.pi / 2) ** .85; r = r[:, None] * (.90 + .10 * lob * np.sin(e * math.pi / 2)[:, None] + off); return mouth + d * (R * .72 * np.cos(e * math.pi / 2))[:, None, None] + x * (r * np.cos(g))[..., None] + y * (r * np.sin(g))[..., None]
    e = np.linspace(.0, 1.08, n); P = dome(e); uv = np.stack([np.broadcast_to(g[None] * R, P.shape[:2]), np.broadcast_to(e[:, None] * R * 1.4, P.shape[:2])], -1); grid(Part("pilot chute", "canopy black", "back"), P, uv)
    k = np.linspace(0, 1, 16)[:, None, None]; rim = P[-1]; cone = rim[None] * (1 - k) + end * k + (rim - mouth)[None] * (.10 * np.sin(k * math.pi)); grid(Part("pilot chute mesh", "slider mesh", "back"), cone, np.stack([np.broadcast_to(g[None] * R, cone.shape[:2]), np.broadcast_to(k[..., 0] * .5, cone.shape[:2])], -1))
    for j in range(0, m, 12): o = unit(P[:, j] - (mouth - d * .1)); sweep(Part("wing tape", "tape gray", "back"), P[:, j] + o * .0008, o, [(-.009, 0), (-.0085, .0008), (.0085, .0008), (.009, 0)], ends=False); o = unit(cone[:, j] - mouth + d * .2); sweep(Part("wing tape", "tape seam", "back"), cone[:, j] + o * .0008, o, [(-.007, 0), (-.0065, .0008), (.0065, .0008), (.007, 0)], ends=False)
    sweep(Part("wing tape", "tape seam", "back"), rim[:-1], unit(rim[:-1] - mouth), [(-.010, 0), (-.0095, .001), (.0095, .001), (.010, 0)], True); h = P[0].mean(0) + d * .012; q = np.linspace(-.055, .055, 24)[:, None]; sweep(Part("throw handle", "handle", "back"), h + x * q, np.repeat(d[None], 24, 0), circle(.011, 16), scale=np.sqrt(np.clip(1 - (abs(q[:, 0]) / .056) ** 8, .05, 1)))


def area(w):
    s = np.linspace(0, 14, 14 * 12 + 1); s = np.clip(s, 1e-6, 14 - 1e-6); P = w.lower(s, np.full(len(s), .6)); long = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); wide = abs(P[-1, 0] - P[0, 0]); print(f"WING {long:.2f} m of cloth across by {CHORD:.2f} m, {long * CHORD / .3048 ** 2:.0f} square feet laid flat, {wide:.2f} m tip to tip as it flies; tail to nose tilt {math.degrees(TRIM):.0f} degrees")


# --- cloth
def looks():
    """Ripstop nylon, seen with the light through it. The puckers along each seam are painted once, for one half cell."""
    M = {}; f = OUT; N = 512; g = (np.arange(N) + .5) / N; k = 16; line_ = lambda x: np.clip(1 - abs((x * k) % 1 - .5) / .07, 0, 1); rip = np.maximum(line_(g)[None], line_(g)[:, None]); r = np.random.default_rng(3); yarn = 1 + .02 * r.normal(size=(N, 1)) + .02 * r.normal(size=(1, N))
    h, w = 2048, 512; y, x = np.meshgrid((np.arange(h) + .5) / h * CHORD, (np.arange(w) + .5) / w * CELL / 2, indexing="ij"); near = np.minimum(x, CELL / 2 - x); hills = 0
    for q in range(7): a = 2 * math.pi * round(CHORD / r.uniform(.028, .085)) / CHORD; hills = hills + np.sin(a * y + r.uniform(0, 6) + .7 * np.sin(2 * math.pi * y / CHORD * r.integers(3, 9)) + 5 * near)
    hills = hills / 3 * np.exp(-near / .045) * np.clip(near / .006, 0, 1) * 2.6; soft = 0
    for q in range(10): a, b = r.integers(1, 4), r.integers(6, 30); soft = soft + np.sin(2 * math.pi * (a * x / CELL * 2 + b * y / CHORD) + r.uniform(0, 6)) / (3 + b * .25)
    H = hills + soft * 2.2; dy = np.gradient(H, CHORD / h * 1000, axis=0); dx = np.gradient(H, CELL / 2 / w * 1000, axis=1); nn = np.dstack([-dx, -dy, np.ones_like(H)]); nn /= np.linalg.norm(nn, axis=2, keepdims=True); bumps = cordura.image(f, "canopy_n", nn * .5 + .5, True)

    # what use has done to it, painted once for the whole wing: red dust in patches, along the seams and on the edges that touch the ground, streaked by the wind, and pale creases where it is folded to pack
    H_, W_ = 1024, 2048; y, x = np.meshgrid((np.arange(H_) + .5) / H_ * CHORD, (np.arange(W_) + .5) / W_ * FLAT, indexing="ij"); half = CELL / 2; near = np.minimum(x % half, half - x % half); big, small, run = cordura.cloud(H_, W_, 1.7, 21), cordura.cloud(H_, W_, .8, 22), cordura.cloud(H_, W_, 1.2, 23, 9); a = y / CHORD
    patch = np.clip(big * 1.5 - .35, 0, 1) * (.45 + .9 * small); dust = .13 * patch + .10 * np.clip(run * 2 - .9, 0, 1) + .16 * np.exp(-near / .016) * (.2 + big) * small * 1.6 + .30 * (np.exp(-a / .022) + np.exp(-(1 - a) / .035)) * small; dust = np.clip(dust, 0, .45)[..., None]
    crease = np.exp(-(((y + .012 * (big - .5) + .10) % .235 - .1175) / .0032) ** 2) * np.clip(small * 1.8 - .5, 0, 1) + .7 * np.exp(-(abs(near - half / 2 - .02 * (big - .5)) / .0030) ** 2) * np.clip(run * 2 - .8, 0, 1); gray = cordura.image(f, "ripstop", np.repeat((np.clip(yarn * (1 + .20 * rip), 0, 1.3) / 1.3)[..., None], 3, 2), True)

    def cloth(name, c, through=.45, lets=.9, rough=.42, seam=True):      # `lets`: how much light gets through to what is behind it
        m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = rough + .10; uv = t.nodes.new("ShaderNodeUVMap"); uv.uv_map = "UVMap"
        def picture(im, scale): mp = t.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (*scale, 1); t.links.new(uv.outputs[0], mp.inputs[0]); q = t.nodes.new("ShaderNodeTexImage"); q.image = im; t.links.new(mp.outputs[0], q.inputs[0]); return q
        c_ = np.array(c); used = (c_ * (.86 + .30 * big[..., None])) + crease[..., None] * (.030 + .10 * c_); used = used * (1 - dust) + cordura.DUST * dust; big_ = picture(cordura.image(f, name.replace(" ", "_"), np.clip(used, 0, 1)), (1 / FLAT, 1 / CHORD)); big_.name = "used"; fine_ = picture(gray, (12.5, 12.5)); i = t.nodes.new("ShaderNodeVectorMath"); i.operation = "MULTIPLY_ADD"; i.name = "cloth"; k_ = t.nodes.new("ShaderNodeVectorMath"); k_.operation = "SCALE"; k_.inputs["Scale"].default_value = 1.3; t.links.new(fine_.outputs[0], k_.inputs[0]); t.links.new(big_.outputs[0], i.inputs[0]); t.links.new(k_.outputs[0], i.inputs[1]); t.links.new(i.outputs[0], b.inputs["Base Color"])
        tr = t.nodes.new("ShaderNodeBsdfTranslucent"); t.links.new(i.outputs[0], tr.inputs[0]); mx = t.nodes.new("ShaderNodeMixShader"); mx.inputs[0].default_value = through; t.links.new(b.outputs[0], mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2])
        glow = t.nodes.new("ShaderNodeBsdfTransparent"); glow.inputs[0].default_value = (*[min(1, .30 + .70 * q) * lets for q in np.array(c) / max(c)], 1); lp = t.nodes.new("ShaderNodeLightPath"); sh = t.nodes.new("ShaderNodeMixShader"); t.links.new(lp.outputs["Is Shadow Ray"], sh.inputs[0]); t.links.new(mx.outputs[0], sh.inputs[1]); t.links.new(glow.outputs[0], sh.inputs[2]); t.links.new(sh.outputs[0], t.nodes["Material Output"].inputs[0]); m.use_transparent_shadow = True
        if seam: m2 = t.nodes.new("ShaderNodeMapping"); m2.inputs["Scale"].default_value = (2 / CELL, 1 / CHORD, 1); t.links.new(uv.outputs[0], m2.inputs[0]); j = t.nodes.new("ShaderNodeTexImage"); j.image = bumps; t.links.new(m2.outputs[0], j.inputs[0]); q = t.nodes.new("ShaderNodeNormalMap"); q.inputs[0].default_value = 1; t.links.new(j.outputs[0], q.inputs[1]); t.links.new(q.outputs[0], b.inputs["Normal"]); t.links.new(q.outputs[0], tr.inputs["Normal"])
        m.use_backface_culling = False; M[name] = m; return m
    cloth("canopy black", (.0125, .0130, .0150), .30, .12, .56); cloth("canopy smoke", (.085, .089, .098), .55, .45, .52); cloth("canopy slate", (.185, .195, .215), .55, .50, .52); cloth("canopy night", (.008, .042, .160), .60, .55, .50); cloth("canopy ash", (.250, .250, .243), .60, .85, .48)

    def plain(name, c, rough=.75, worn=True):
        m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = rough; M[name] = m; b.inputs["Base Color"].default_value = (*c, 1)
        if worn: cordura.BASE[name] = c; a = t.nodes.new("ShaderNodeVertexColor"); a.layer_name = "wear"; x = t.nodes.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; q = [k for k in x.inputs if k.type == "RGBA"]; t.links.new(a.outputs[0], q[1]); q[0].default_value = (*np.array(c) * cordura.gain(c), 1); t.links.new([k for k in x.outputs if k.type == "RGBA"][0], b.inputs["Base Color"])
    plain("line", (.085, .087, .092)); plain("line ash", (.30, .30, .29)); plain("tape gray", (.050, .052, .056)); plain("tape seam", (.017, .018, .020)); plain("vent mesh", (.004, .004, .005), worn=False)
    k = 128; X, Y = np.meshgrid((np.arange(k) + .5) / k * 4 % 1 - .5, (np.arange(k) + .5) / k * 4 % 1 - .5); solid = np.clip((np.maximum(abs(X), abs(Y)) - .33) * 40, 0, 1); im = bpy.data.images.new("slider_mesh", k, k, alpha=True); px = np.dstack([np.ones((k, k, 3)) * [.118, .100, .092], solid]).astype("f4"); im.pixels.foreach_set(px.ravel()); im.filepath_raw = f"{f}/slider_mesh.png"; im.file_format = "PNG"; im.save(); im.pack()
    m = bpy.data.materials.new("slider mesh"); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; uv = t.nodes.new("ShaderNodeUVMap"); uv.uv_map = "UVMap"; mp = t.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (90, 90, 1); i = t.nodes.new("ShaderNodeTexImage"); i.image = im; t.links.new(uv.outputs[0], mp.inputs[0]); t.links.new(mp.outputs[0], i.inputs[0]); t.links.new(i.outputs[0], b.inputs["Base Color"]); t.links.new(i.outputs[1], b.inputs["Alpha"]); b.inputs["Roughness"].default_value = .7; M["slider mesh"] = m; return M


def make(look, where="canopy"):
    """Its own collection, so the packed rig and this can be shown and saved apart."""
    top_ = bpy.data.collections.new(where); bpy.context.scene.collection.children.link(top_); byname = {}; tris = 0
    for key, ps in pack.PARTS.items(): byname.setdefault(key.split("|")[0], []).append((key.split("|")[1], ps))
    for name, group in byname.items():
        V, F, U, mi, C, n = [], [], [], [], [], 0; me = bpy.data.meshes.new(name)
        for k, (mat, ps) in enumerate(group):
            me.materials.append(look[mat])
            for p in ps:
                v = np.vstack(p.v); f = np.vstack([np.asarray(q).reshape(-1, 4) for q in p.f]) + n; V.append(v); C.append(cordura.wear(v, mat)); U.append(np.vstack(p.uv)); F.append(f); mi.append(np.full(len(f), k)); n += len(v)
        V, F, U, mi = np.vstack(V), np.vstack(F), np.vstack(U), np.concatenate(mi); tri = (F[:, 2] == F[:, 3]) | (F[:, 3] == F[:, 0]); size = np.where(tri, 3, 4); loops = np.concatenate([F[:, :3], F[:, 3:]], 1); pick = np.ones_like(loops, bool); pick[tri, 3] = False; idx = loops[pick]; me.vertices.add(len(V)); me.vertices.foreach_set("co", V.astype("f4").ravel()); me.loops.add(len(idx)); me.loops.foreach_set("vertex_index", idx.astype("i4")); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start", np.r_[0, np.cumsum(size)[:-1]].astype("i4")); me.polygons.foreach_set("material_index", mi.astype("i4")); uv = me.uv_layers.new(name="UVMap"); uv.data.foreach_set("uv", U[idx].astype("f4").ravel()); c = me.color_attributes.new("wear", "BYTE_COLOR", "POINT"); c.data.foreach_set("color", np.vstack(C).astype("f4").ravel()); me.validate(); me.update(calc_edges=True); me.shade_smooth(); o = bpy.data.objects.new(name, me); top_.objects.link(o); tris += int((size - 2).sum())
    pack.PARTS.clear(); print("MADE canopy", len(byname), "parts,", tris, "triangles")


def touching():
    """What goes through what: his skin against the risers, toggles and lines, and the lines against the wing. Counts crossing faces."""
    from mathutils.bvhtree import BVHTree; dg = bpy.context.evaluated_depsgraph_get(); trees = {}

    def tree(o): e = o.evaluated_get(dg); m = e.to_mesh(); V = [e.matrix_world @ v.co for v in m.vertices]; F = [tuple(p.vertices) for p in m.polygons]; e.to_mesh_clear(); return BVHTree.FromPolygons(V, F)
    get = lambda n: trees.setdefault(n, tree(bpy.data.objects[n]))
    for a, L in (("Human", ("riser", "lines", "three-ring", "slider", "links")), ("Human.short01", ("riser", "lines", "slider")), ("toggle", ("riser",)), ("lines", ("bottom skin", "riser", "slider", "slider edge", "slider rings", "links", "stabiliser")), ("brake lines", ("riser", "slider", "slider edge", "slider rings", "links", "lines")), ("Human", ("toggle", "brake lines"))):
        for b in L: k = get(a).overlap(get(b)); print(f"TOUCH {a} and {b}: {len(k)}")


def export(rig, c):
    """The canopy alone, its zero halfway between the rings on his chest; and the rig, open, on his skeleton. The glow through the cloth is only for pictures: glTF gets the plain cloth."""
    back = []
    for m in bpy.data.materials:
        if m.name.startswith("canopy "): t = m.node_tree; o = t.nodes["Material Output"].inputs[0]; back.append((t, o.links[0].from_socket, o)); t.links.new(t.nodes["Principled BSDF"].outputs[0], o); q = t.nodes["Principled BSDF"].inputs["Base Color"]; back.append((t, q.links[0].from_socket, q)); t.links.new(t.nodes["used"].outputs[0], q)      # the weave is too fine for a game file; the color, dust and creases go
    bpy.ops.object.select_all(action="DESELECT"); every = list(bpy.data.collections["canopy"].objects)
    for o in every: o.location = -Vector(c); o.select_set(True)
    bpy.context.view_layer.update(); bpy.ops.export_scene.gltf(filepath=f"{OUT}/canopy.glb", use_selection=True, export_format="GLB", export_image_format="WEBP", export_image_quality=85, export_animations=False); print("EXPORTED canopy", round(os.path.getsize(f"{OUT}/canopy.glb") / 1e6, 1), "MB")
    for o in every: o.location = (0, 0, 0)
    for t, a, o in back: t.links.new(a, o)
    pack.export(rig, "pack_open", ("stitches",))


# --- pictures
def sky():
    sc = bpy.context.scene; sc.render.engine = "BLENDER_EEVEE"; sc.eevee.taa_render_samples = 96 if "fine" in ARGS else 12; sc.view_settings.look = "AgX - Medium High Contrast"; w = bpy.data.worlds.new("sky"); sc.world = w; w.use_nodes = True; t = w.node_tree; bg = t.nodes["Background"]; co = t.nodes.new("ShaderNodeTexCoord"); sp = t.nodes.new("ShaderNodeSeparateXYZ"); ra = t.nodes.new("ShaderNodeValToRGB"); ra.color_ramp.elements[0].position = .0; ra.color_ramp.elements[0].color = (.16, .11, .08, 1); ra.color_ramp.elements[1].position = 1; ra.color_ramp.elements[1].color = (.07, .19, .50, 1)
    for p, c in ((.48, (.30, .22, .17, 1)), (.52, (.55, .68, .84, 1)), (.70, (.16, .34, .68, 1))): ra.color_ramp.elements.new(p).color = c
    mr = t.nodes.new("ShaderNodeMapRange"); mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1; t.links.new(co.outputs["Generated"], sp.inputs[0]); t.links.new(sp.outputs[2], mr.inputs[0]); t.links.new(mr.outputs[0], ra.inputs[0]); t.links.new(ra.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .9
    for o in [o for o in bpy.data.objects if o.type == "LIGHT"]: bpy.data.objects.remove(o)
    l = bpy.data.lights.new("sun", "SUN"); l.energy = 4.2; l.angle = .009; l.color = (1, .94, .85); o = bpy.data.objects.new("sun", l); o.rotation_euler = (math.radians(42), math.radians(18), math.radians(-35)); sc.collection.objects.link(o); c = bpy.data.objects.new("eye", bpy.data.cameras.new("eye")); sc.collection.objects.link(c); sc.camera = c


VIEWS = {"ahead": ((0, 0, 3.1), (3.2, -9.5, .6), 38), "below": ((0, .3, 4.2), (.4, .3, -3.4), 24), "behind": ((0, .4, 3.4), (-5.0, 9.0, 2.6), 36), "beside": ((0, .3, 3.1), (-11, .3, .3), 38), "above": ((0, .4, 4.4), (3.6, -4.2, 6.0), 36), "nose": ((1.0, -1.0, 4.45), (1.4, -2.6, -.9), 45), "vents": ((.9, -.2, 4.4), (-.2, -.7, -1.5), 35), "tip": ((2.7, .2, 3.4), (1.5, -2.2, -.3), 45), "tail": ((0, 2.3, 4.9), (.9, 1.8, 1.1), 40), "chute": ((0, 3.4, 5.0), (3.2, 1.6, .6), 45), "links": ((0, -.02, 2.02), (.55, -1.35, .15), 60)}


def draw(names):
    sky()
    for v in names: a, b, l = VIEWS[v]; pack.shot(v, a, b, l, 1000, 800)


def canopy(hang, guides):
    for (S, e), p in hang.items(): link(p, np.array([0, 0, 1.]), np.array([1. if S == 0 else -1., 0, 0]))      # the nuts inside, clear of the brake lines
    links = [(hang[(S, "front")] + hang[(S, "rear")]) / 2 for S in (0, 1)]; w = Wing(links); area(w); skins(w); ribs(w); skirt = ends(w); start = pocket(w); rings = rigging(w, hang, skirt, guides); slider(rings); chute(w, start)
    return w


def alone():
    """The wing and its lines, hung from where the risers would end."""
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    hang = {(S, e): np.array([MID + (.23 if S else -.23), y, 1.92]) for S in (0, 1) for e, y in (("front", -.10), ("rear", .03))}; canopy(hang, {S: hang[(S, "rear")] + [0, .01, -.12] for S in (0, 1)}); look = cordura.looks(OUT); look.update(looks()); make(look); print("built", round(time.time() - BEGAN), "s")


# --- him under it
def helpers():
    """person.py's own ways of posing him. It cannot be imported (it starts building), so only these are taken from it."""
    import ast, bmesh; from mathutils import Quaternion, noise; src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "person.py"), encoding="utf8").read(); want = {"turn", "pose", "at", "swing", "reach", "face", "hand", "tuck", "foot", "facing", "stiff"}; tree = ast.parse(src); tree.body = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in want]; space = dict(bpy=bpy, math=math, np=np, Matrix=Matrix, Quaternion=Quaternion, Vector=Vector, noise=noise); exec(compile(tree, "person.py", "exec"), space); return type("H", (), {k: staticmethod(space[k]) for k in want})


def bones(rig): bpy.context.view_layer.update(); return {b.name: np.array(rig.matrix_world @ b.matrix) for b in rig.pose.bones}


def dressed(rig):
    """His clothes as they hang in one frame of the walk, and which bones carry each point: those of the nearest skin."""
    sc = bpy.context.scene; body = bpy.data.objects["Human"]
    for m in body.modifiers:
        if m.name in ("covered", "smooth"): m.show_viewport = False
    dg = bpy.context.evaluated_depsgraph_get(); e = body.evaluated_get(dg); me = e.to_mesh(); skin = np.array([e.matrix_world @ v.co for v in me.vertices]); ways = np.array([v.normal[:] for v in me.vertices]); names = [g.name for g in body.vertex_groups]; keep = {b.name: i for i, b in enumerate(rig.data.bones)}; W = np.zeros((len(skin), len(keep)), "f4")
    for i, v in enumerate(me.vertices):
        for g in v.groups:
            if names[g.group] in keep: W[i, keep[names[g.group]]] = g.weight
    W /= np.maximum(W.sum(1, keepdims=True), 1e-6); from mathutils.kdtree import KDTree; main = np.array(list(keep))[W.argmax(1)]; out = []
    for n in ("shirt", "pants"):
        o = bpy.data.objects[n]; q = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); q.transform(o.matrix_world); V = np.empty(len(q.vertices) * 3, "f4"); q.vertices.foreach_get("co", V); V = V.reshape(-1, 3).astype(float); h = len(V) // 2; kept = f"{OUT}/{n}_weights3.npz"
        if os.path.exists(kept) and np.load(kept)["w"].shape[0] == h: w = np.load(kept)["w"]                          # it depends only on his shape and the frame, and takes a while
        else:
            ok = [i for i, b in enumerate(main) if b.startswith(("pelvis", "spine_01", "thigh", "calf", "foot") if n == "pants" else ("pelvis", "spine", "clavicle", "upperarm", "neck", "thigh"))]; kd = KDTree(len(ok)); [kd.insert(skin[i], i) for i in ok]; kd.balance()      # his hand hangs beside his pants, but doesn't carry them
            near = [kd.find_n(p, 48) for p in V[:h].tolist()]; J = np.array([[a[1] for a in q_] for q_ in near]); d = np.array([[a[2] for a in q_] for q_ in near]); face = np.einsum("nkj,nj->nk", ways[J], unit(V[:h] - V[h:])); d = d + .30 * np.clip(.35 - face, 0, None); k = np.argsort(d, 1)[:, :5]; J, d = np.take_along_axis(J, k, 1), 1 / (np.take_along_axis(d, k, 1) + .004)      # skin that faces the way the cloth does: a sleeve beside his ribs belongs to his arm
            print("nearest", round(time.time() - BEGAN), "s"); w = np.einsum("nk,nkb->nb", d, W[J]).astype("f4"); w[:, [i for b, i in keep.items() if b.startswith(("hand", "index", "middle", "ring", "pinky", "thumb"))]] = 0; use = np.where(w.max(0) > 0)[0]; x = w[:, use]; x /= x.sum(1, keepdims=True)
            E = np.empty(len(q.edges) * 2, "i4"); q.edges.foreach_get("vertices", E); E = E.reshape(-1, 2); E = E[(E < h).all(1)]; a, b = np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]]; k = np.argsort(a, kind="stable"); a, b = a[k], b[k]; deg = np.bincount(a, minlength=h); begin = np.minimum(np.r_[0, np.cumsum(deg)[:-1]], len(b) - 1); none = deg == 0
            for _ in range(60 if n == "shirt" else 25): y = np.add.reduceat(x[b], begin, axis=0) / np.maximum(deg, 1)[:, None]; y[none] = x[none]; x = .5 * x + .5 * y
            w = np.zeros((h, W.shape[1]), "f4"); w[:, use] = x / x.sum(1, keepdims=True); np.savez(kept, w=w)
        o.hide_render = True; c = bpy.data.objects.new(n + " now", q); sc.collection.objects.link(c); out.append((c, V, np.vstack([w, w])))
    for m in body.modifiers:
        if m.name in ("covered", "smooth"): m.show_viewport = True
    return out


def wear(clothes, rig, was, now):
    """Moves his clothes with his bones, then lets the cloth even itself out."""
    names = [b.name for b in rig.data.bones]; D = np.array([now[b] @ np.linalg.inv(was[b]) for b in names]); made = {}
    for c, V, w in clothes:
        M = np.einsum("nb,bij->nij", w, D); X = np.einsum("nij,nj->ni", M[:, :3, :3], V) + M[:, :3, 3]; c.data.vertices.foreach_set("co", X.astype("f4").ravel()); c.data.update(); made[c.name.split()[0]] = c
    return made


def hanging(h, rig):
    """Sat in the harness: chest up, knees a little forward, looking where he is going."""
    h.pose(rig, []); p = rig.pose.bones["pelvis"]; h.turn(rig, "pelvis", "X", -5)
    for b, d in (("spine_01", 2), ("spine_02", 2), ("spine_03", 2)): h.turn(rig, b, "X", d)
    for s, m in (("l", 1), ("r", -1)):
        h.turn(rig, "clavicle_" + s, "Y", -7 * m)
        k = 1 if s == "l" else .72; hip = h.at(rig, "thigh_" + s); ankle = h.at(rig, "foot_" + s); a, b = math.radians(24 * k), math.radians(14 * k); u = (h.at(rig, "calf_" + s) - hip).length; v = (ankle - h.at(rig, "calf_" + s)).length; goal = hip + Vector((m * .055, -u * math.sin(a) + v * math.sin(b), -u * math.cos(a) - v * math.cos(b))); h.reach(rig, "thigh_" + s, "calf_" + s, "foot_" + s, goal, (m * .12, -1, 0)); h.foot(rig, s, (m * .14, -.80, -.58), (0, .55, -.82))
    h.facing(rig, "neck_01", (0, -1, -.05), (0, 0, 1), .6); h.facing(rig, "head", (.03, -1, -.10), (0, 0, 1))


FINGERS = ("index", "middle", "ring", "pinky")


TIPS = {}


def measure(rig):
    """Where his thumbs really end. The skeleton's last bones stop short of it or point elsewhere, so it is taken from his skin, as he is shaped."""
    o = bpy.data.objects["Human"]; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh()
    for s in "lr":
        b = "thumb_03_" + s; g = o.vertex_groups[b].index; I = (rig.matrix_world @ rig.pose.bones[b].matrix).inverted() @ e.matrix_world; L = sorted((I @ v.co for v in me.vertices if any(q.group == g and q.weight > .6 for q in v.groups)), key=lambda v: -v.length); far = sum(L[:6], Vector()) / 6; TIPS[b] = far * .85; print("TIP", b, len(L), "points", round(far.length * 1000), "mm")
    e.to_mesh_clear()


def tip(rig, f, s): b = f"{f}_03_{s}"; return np.array(rig.matrix_world @ rig.pose.bones[b].matrix @ TIPS[b])


def inside(h, rig, s):
    """The hollow of his fist: under the first bone of each finger, where a strap that is pulling up lies. First finger to little one."""
    out = []
    for f in FINGERS: a, b, c = [np.array(h.at(rig, f"{f}_0{j}_{s}")) for j in (1, 2, 3)]; on = lerp(a, b, .32 if f == "pinky" else .44); w = unit(b - a); v = c - b; out.append(on + unit(v - w * v.dot(w)) * .0120)
    return np.array(out)


def fist(h, rig, s):
    """Fingers shut against each other, as they are round something that pulls."""
    side = unit(np.array(h.at(rig, "index_01_" + s) - h.at(rig, "pinky_01_" + s)))
    for f, k in (("index", -.0035), ("ring", .0035), ("pinky", .0075)): a = np.array(h.at(rig, f"{f}_01_{s}")); d = np.array(h.at(rig, f"{f}_02_{s}")) - a; h.swing(rig, f"{f}_01_{s}", Vector(d).rotation_difference(Vector(d + side * k)))


def clench(h, rig, s):
    """His thumb closed over the first two fingers, not stuck out."""
    J = lambda b: np.array(h.at(rig, b + "_" + s)); out = unit(J("index_02") - J("index_01")); down = unit(J("index_03") - J("index_02")); goal = lerp(lerp(J("index_02"), J("index_03"), .9), lerp(J("middle_02"), J("middle_03"), .9), 1.15) + out * .0175 + down * .002
    was = {j: rig.pose.bones[f"thumb_0{j}_{s}"].matrix_basis.to_quaternion() for j in (2, 3)}
    for _ in range(40):
        for j in (1, 2, 3): a = h.at(rig, f"thumb_0{j}_{s}"); q = (Vector(tip(rig, "thumb", s)) - a).rotation_difference(Vector(goal) - a); h.swing(rig, f"thumb_0{j}_{s}", type(q)().slerp(q, (.5, .35, .25)[j - 1]))
        for j, most in ((2, 38), (3, 42)):      # a thumb bends about this far at each joint, and the rest has to come from its root
            b = rig.pose.bones[f"thumb_0{j}_{s}"]; q = b.matrix_basis.to_quaternion(); d = was[j].rotation_difference(q).angle; d = min(d, 2 * math.pi - d)
            if d > math.radians(most): b.matrix_basis = was[j].slerp(q, math.radians(most) / d).to_matrix().to_4x4(); bpy.context.view_layer.update()
    print("THUMB", s, round(float(np.linalg.norm(tip(rig, "thumb", s) - goal)) * 1000, 1), "mm from where it should rest")


def holding(h, rig, guides):
    """A fist round each toggle, close under the ring its line runs through: with the brakes let up it can go no higher."""
    for side, s, m in ((1, "l", 1), (0, "r", -1)):
        want = guides[side] + np.array([m * .036, -.022, -.118]); goal = want + np.array([m * .01, .01, -.09]); mine = [b for b in rig.pose.bones if b.name.endswith("_" + s) and b.name.startswith(("upperarm", "lowerarm", "hand", "thumb") + FINGERS)]; was = [b.matrix_basis.copy() for b in mine]
        for go in range(3):      # his fist is measured closed, then the arm moved so that the strap, not his wrist, is under the ring
            for b, k in zip(mine, was): b.matrix_basis = k
            bpy.context.view_layer.update(); h.reach(rig, "upperarm_" + s, "lowerarm_" + s, "hand_" + s, goal, (m * 1, -.10, -.75)); h.hand(rig, s, (m * -.16, .05, 1), (m * -.30, -1, 0), (80, 100, 62), 0, (.98, .98, .95, .86), .85); fist(h, rig, s); off = want - inside(h, rig, s).mean(0); goal = goal + off
        clench(h, rig, s); print("HELD", s, round(float(np.linalg.norm(off)) * 1000, 1), "mm off")


def risers(rig, was, now):
    """From the rings on his harness up to the four links. Each side is one strap that parts in two: the front for the A and B lines, the back for C and D."""
    D = now["spine_03"] @ np.linalg.inv(was["spine_03"]); hang, guides = {}, {}; tops = {}
    for S in (1, -1): c, n = pack.RINGS[S]; tops[S] = (D[:3, :3] @ c + D[:3, 3], unit(D[:3, :3] @ n))
    high = np.mean([tops[S][0][2] for S in tops]) + .53; ahead = np.mean([tops[S][0][1] for S in tops]) + .085; mid = np.mean([tops[S][0][0] for S in tops])
    for S in (1, -1):
        c, n = tops[S]; side = 1 if S > 0 else 0; F, R = np.array([mid + S * .225, ahead - .065, high]), np.array([mid + S * .225, ahead + .060, high]); hang[(side, "front")], hang[(side, "rear")] = F, R; up = unit((F + R) / 2 - c); n = unit(n - up * n.dot(up)); start = c - n * .0040 - up * .009; fork = start + up * .215
        L = np.vstack([start + up * np.linspace(0, .215, 60)[:, None]]); N = unit(lerp(n, unit(np.array([S * .25, -1, .1])), ease(np.linspace(0, 1, 60) * 1.4 - .4)[:, None])); pack.riser(None, S, (L, N), D[:3, :3] @ pack.DOWN[S]); nn = N[-1]
        for e, T, o in (("front", F, .0036), ("rear", R, -.0036)):
            q = np.linspace(0, 1, 60)[:, None]; stop = T - [0, 0, .0140]; a = start + up * .150 + nn * o; d = unit(stop - a); k = np.linalg.norm(stop - a); P = curve([a, a + up * .050, lerp(a + up * .05, stop, .5) + nn * o * .6, stop - unit(stop - (a + up * .05)) * .022], 70); Q = np.repeat(nn[None], 70, 0); tp = np.interp(np.arange(70), [0, 50, 57, 69], [1, 1, .032 / WEB, .029 / WEB]); sweep(Part("riser", "webbing", "back"), P, Q, strip(WEB, .0030), across=1 / WEB, scale=tp); pack.fold("riser loop", stop + [0, 0, .0], nn, P[-8] - stop, .0024, .030, P[-14] + nn * .0032, nn, "back", start=.9); pack.sewn(P[8:20] + nn * .0031, Q[:12], "back", .1, .9)
            if e == "rear":
                j = 52; b = unit(np.cross(d, nn)); b *= np.sign(b[0] * S); g = P[j] + b * .0335 - nn * .0095; pack.ring("three-ring", g, d, nn, .0080, .0016, carry="back"); guides[side] = g; w = np.linspace(-.35, 1, 9)[:, None]; sweep(Part("ring tape", "tape", "back"), P[j] + b * w * .0265 - nn * (.0011 + .0080 * np.clip(w * 1.6 - .6, 0, 1)), np.repeat(-nn[None], 9, 0), strip(.010, .0009))      # behind the strap and out past the strap's edge, so the line never rubs on it
    return hang, guides


def toggles(h, rig, guides):
    """The brake handles, a loop of webbing through each fist, on the brake line that comes down through the ring on the back riser."""
    for side, s in ((1, "l"), (0, "r")):
        G = inside(h, rig, s); ax = unit(G[0] - G[-1]); g = guides[side]; mid = G.mean(0); up = unit(g - mid); knot = mid + up * .086; rise = unit(up - ax * up.dot(ax)); I, P = G[0] + ax * .0165, G[-1] - ax * .0155
        L = curve([knot, lerp(knot, I + rise * .034, .55) + ax * .006, I + rise * .032, I + rise * .006, *G, P + rise * .006, P + rise * .032, lerp(knot, P + rise * .034, .55) - ax * .006, knot], 120); out = unit(np.cross(ax, rise)); T = unit(np.gradient(L, axis=0)); N = np.cross(T, np.repeat(out[None], 120, 0)); sweep(Part("toggle", "handle", "back"), L, N, strip(.020, .0036)); B_ = np.cross(T, N); free = [k for k in (slice(5, 34), slice(-34, -5))]; [pack.stitches(L[k] + B_[k] * e + N[k] * h, N[k] * (1 if h > 0 else -1), "back", color="threadheavy") for k in free for e in (-.0072, .0072) for h in (.0037, -.0001)]; line(knot + up * .010, g, .0018, "line ash"); q = np.linspace(-.012, .016, 8)[:, None]; sweep(Part("toggle", "handle", "back"), knot + up * q, np.repeat(out[None], 8, 0), circle(.0056, 12))
        print("REACH", s, "toggle to ring", round(float(np.linalg.norm(knot - g)), 3))


def fly():
    """Him in the air under it: the rig built open on him as he stands in the walk, hung on his bones, then his bones posed."""
    pack.FLYING = True; sc = bpy.context.scene; sc.frame_set(pack.FRAME); rig = bpy.data.objects["guy"]; was = bones(rig); measure(rig); clothes = dressed(rig); print("dressed", round(time.time() - BEGAN), "s"); pack.build(); pack.bind_to(rig); pack.opened(1.); pack.PARTS.clear(); h = helpers(); rig.animation_data.action = None; heavy = [o for o in bpy.data.objects if o.type == "MESH" and o.name != "Plane"]; [setattr(o, "hide_viewport", True) for o in heavy]; hanging(h, rig); hang, guides = risers(rig, was, bones(rig)); holding(h, rig, guides); toggles(h, rig, guides); now = bones(rig); [setattr(o, "hide_viewport", False) for o in heavy]; print("limbs", round(time.time() - BEGAN), "s"); made = wear(clothes, rig, was, now); pack.press(made); print("posed", round(time.time() - BEGAN), "s")
    if "bare" not in ARGS: canopy(hang, guides)
    look = {m.name.replace("rig ", ""): m for m in bpy.data.materials if m.name.startswith("rig ")}; look.update(looks()); make(look); bpy.data.objects["Plane"].hide_render = True; print("built", round(time.time() - BEGAN), "s")
    if "bare" not in ARGS: touching()
    if "save" in ARGS: D = now["spine_03"] @ np.linalg.inv(was["spine_03"]); export(rig, np.mean([D[:3, :3] @ q[0] + D[:3, 3] for q in pack.RINGS.values()], 0))


HIM = {"whole": ((0, .25, 2.75), (4.5, -10.5, .2), 40), "whole2": ((0, .75, 3.0), (-6.5, 10.5, 1.8), 38), "his front": ((0, -.05, 1.45), (.9, -3.6, .1), 60), "his back": ((0, .1, 1.35), (-1.3, 3.4, .5), 60), "his side": ((0, 0, 1.35), (-3.8, -.4, .1), 60), "his hand": ((.32, -.12, 1.78), (.35, -1.1, .05), 75), "his grip": ((.27, -.10, 1.68), (.25, -1.0, .10), 110), "his grip2": ((.27, -.08, 1.68), (1.0, .25, .25), 110), "his grip3": ((-.27, -.08, 1.68), (-.55, -.85, .05), 110), "his grip4": ((.29, -.08, 1.66), (.75, -.9, -.25), 120), "his toggle": ((.275, -.10, 1.735), (.45, -.80, .22), 200), "his brake": ((.23, 0, 1.92), (.6, .95, .15), 110), "his links": ((.21, -.08, 2.02), (.35, -1.0, .30), 110), "his risers": ((.17, -.12, 1.68), (.25, -1.3, .1), 60), "his legs": ((-.1, .02, .75), (-2.6, .9, .1), 60), "up": ((0, .3, 4.0), (.25, -.75, -2.75), 20)}
VIEWS.update({k.replace(" ", "_"): v for k, v in HIM.items()})

if __name__ == "__main__":
    try:
        want = [a for a in ARGS[1:] if a in VIEWS]
        if "wing" in ARGS: alone(); draw(want)
        if "fly" in ARGS:
            fly()
            if want: draw(want)
            if "save" in ARGS: bpy.ops.wm.save_as_mainfile(filepath=OUT + "/canopy.blend", copy=True); print("saved")
        print("done")
    except Exception:
        import traceback; traceback.print_exc(); print("Error")
