"""His skydiving rig, packed (Ric, 2026-12-30: "look at the base jumping rig now make a skydiving rig make sure to do your research").

  blender-launcher --background <walking.blend> --python untitled/tools/pack.py -- <out> still                            once: him, standing still
  blender-launcher --background <out>/still.blend --python untitled/tools/skyrig.py -- <out> [save] [look, or names from VIEWS]   builds it, and draws it
  blender-launcher --background <walking.blend> --python untitled/tools/skyrig.py -- <out> walk [save]                    on his skeleton, and skyrig.glb
  blender-launcher --background <out>/pack.blend --python untitled/tools/skyrig.py -- <out> light <untitled/person>      after `walk save`: the game's light copy, sky.bin

Two parachutes where the BASE rig (pack.py) has one: the reserve above, the main below, one pin each. It is sewn with pack.py's helpers and cordura.py's cloth, and wears pack.py's harness,
so give it a folder of its own: it logs to pack.log there too. SKYRIG.md says what each part is, where it comes from and what is judged. Metres; X is his left, -Y ahead of him, Z up."""
import math, os, sys
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import cordura, pack
from pack import ARGS, MID, OUT, PARTS, WEB, Part, bilinear, bind, blur, circle, curl, curve, ease, even, fold, frames, grommet, lerp, lumps, normals, puff, quads, ring, sheet, stitches, strip, sweep, unit
BOTTOM = pack.BOTTOM = .966                                              # lower than the BASE rig's: it is taller, and sits down to the small of his back
TALL = .520
# Heights above the bottom, read as shares of the container off the maker's straight-on photograph of a Vector 3 (SKYRIG.md)
ARCH, TIP, LID, YOKE = .316, .128, (.297, .506), .502                     # top of the main's middle flap; where the main's side flaps meet; the reserve's pin cover; the yoke's edge
VEE = np.array([(-.02, .142), (.003, .142), (.020, .146), (.045, .158), (.100, .268), (.150, .372), (.165, .392)])      # the main side flap's upper edge: x, z
HEM = np.array([(-.02, .112), (.003, .112), (.030, .108), (.070, .092), (.110, .070), (.135, .060), (.165, .056)])      # and its lower one
ARC = np.array([(.300, .158), (.335, .153), (.360, .147), (.420, .128), (.470, .104), (.502, .088), (.520, .084)])      # the shoulder pieces' inner edge: z, x


def container(body):
    """pack.py's container with another outline: taller and flatter, with a slight waist where the wall between the two parachutes is."""
    side = curve([(.000, 0), (-.006, .022), (-.004, .055), (.014, .084), (.055, .098), (.125, .102), (.205, .099), (.285, .094), (.335, .101), (.395, .100), (.445, .084), (.482, .056), (.508, .027), (.520, .004)], 221); z = BOTTOM + side[:, 0]
    zz = np.linspace(BOTTOM - .02, BOTTOM + .54, 60); yy = np.array([max(body.far((MID + x, -.03, v), (0, 1, 0)) for x in (-.07, -.035, 0, .035, .07)) - .03 for v in zz]); yy = blur(yy, 3, 0); hull = [max(yy[i], max(lerp(yy[a], yy[b], (i - a) / (b - a)) for a in range(0, i + 1, 3) for b in range(i + 1, 60, 3)) if i < 59 else yy[i]) for i in range(60)]
    base = np.interp(z, zz, blur(np.array(hull), 2, 0)) + .012; wide = np.interp(z - BOTTOM, [-.01, .03, .12, .28, .40, .52], [.150, .158, .163, .162, .152, .128]); c = np.linspace(-2, 2, 321); g = abs(c); G = np.zeros((221, 321, 3))
    for i in range(221):
        w, d = wide[i], side[i, 1]; g1 = np.clip(g - 1, 0, 1); x = np.where(g <= 1, g * w, w - .006 * g1 + .007 * np.sin(np.pi * g1) * min(1, d / .06)); y = d * np.where(g <= 1, .74 + .26 * (1 - g ** 2.6), .74 * (1 - g1)); G[i] = np.stack([MID + np.sign(c) * x, base[i] - .022 * (x / .155) ** 2 + y, np.full(321, z[i])], 1)
    G = blur(blur(G, 3.2, 1), 1.5, 0); u, v = np.meshgrid(np.cumsum(np.r_[0, np.linalg.norm(np.diff(side, axis=0), axis=1)]), c * .15, indexing="ij"); out = lambda: (lambda N: N * np.sign(np.sum(N * [0, 1, 0], -1).mean()))(normals(G)); N = out(); fade = np.clip(np.minimum(side[:, 1] / .05, 1), 0, 1)[:, None] * np.clip((2 - g) / .6, 0, 1)
    G += N * (fade * (.0026 * lumps(u, v, .15, 13) + .0013 * lumps(u, v, .055, 14) + .0005 * lumps(u * .5, v, .024, 21)))[..., None]; return G, out(), side


def around(A): return np.vstack([A[:, 0], A[-1, 1:-1], A[::-1, -1], A[0, -2:0:-1]])


def hem(name, r, rn, P, thick, carry="back", closed=False, opened=None, mat="tape", width=1., sew=True):
    """Binding tape along an edge of P, folded toward the middle of it whichever way the edge runs."""
    T, N, B = frames(r, rn, closed); inward = float(np.sign(np.sum(B * (P.reshape(-1, 3).mean(0) - r)))) or 1.; bind(name, r, rn, thick, carry, inward, closed, mat, opened, sew, width)


def flap(name, K, Z, X, off, mat, thick=.0012): P, n = K.at(Z, X, off); sheet(Part(name, mat, "back"), P, n, thick); return P, n


def grid(n, m, lo=0.): return np.meshgrid(np.linspace(0, 1, n), np.linspace(lo, 1, m), indexing="ij")


def flipped(P, n, turn, radius):
    """A cover lifted about its top row, and the way out of it then."""
    A = curl(P.transpose(1, 0, 2), n.transpose(1, 0, 2), P.shape[0] - 1, turn, radius).transpose(1, 0, 2); M = normals(A); return A, M * np.sign(np.sum(normals(P) * n))


def pinned(K, z, x, off, along, eye):
    """One closing loop up through its grommet with a curved pin through the loop. `along` is the pin's way on the container (across, up); its eye, or its cable, is at the back end."""
    c, n = K.at(np.array(z), np.array(x), off); u = unit(K.at(np.array(z + along[1] * .01), np.array(x + along[0] * .01), off)[0] - c); u = unit(u - n * u.dot(n)); w = np.cross(u, n); grommet(c, n); q = np.linspace(0, math.pi, 17)[:, None]; sweep(Part("closing loop", "cord", "back"), c + w * np.cos(q) * .0023 + n * (np.sin(q) * .0078 - .001), np.repeat(u[None], 17, 0), circle(.0008, 8))
    s = np.linspace(-1, 1, 33)[:, None]; L = c + u * (s * .0165 - .003) + w * (.0036 * s ** 2 - .0003) + n * (.0049 + .0002 * (1 - s ** 2)); sweep(Part("pin", "steel", "back"), L, np.repeat(n[None], 33, 0), circle(.00122, 10), scale=np.interp(s[:, 0], [-1, .8, 1], [1, 1, .45]))
    if eye: ring("pin", L[0] - u * .0050, n, u, .0044, .0011, carry="back")
    return L[0], n, u


def outside(G, N, side, over):
    """The container's cloth. From underneath out: the reserve's side flaps, the main's bottom flap, the shoulder pieces, the main's middle flap, its side flaps, and the two pin covers."""
    K = pack.Skin(G, N, side); thin = G[::2, ::4]; Part("container", "side", "back").add(thin, quads(*thin.shape[:2])[:, ::-1], np.stack(np.meshgrid(np.r_[0, np.cumsum(np.linalg.norm(np.diff(side, axis=0), axis=1))][::2], np.linspace(-.27, .27, 81), indexing="ij"), -1))
    wide = lambda z: np.interp(K.b(z), np.arange(221), K.wide); arc = lambda z: np.interp(z, ARC[:, 0], ARC[:, 1])
    for S in (1, -1):      # the reserve's side flaps: they meet in the middle, under its pin cover
        t, s = grid(60, 40); z = lerp(.248, .510, t); x = lerp(.004, np.minimum(arc(z) + .016, wide(z) * .97), s); flap("reserve side flap", K, z, S * x, .0014 + puff(60, 40, .0030, .020, (1, 1, 1, 0), 120 + S, (.22, .14)), "yoke")
        z = np.linspace(.300, .505, 90); r, q = K.at(z, S * (arc(z) * .62 + .012), .0046); stitches(r, q, "back", color="threadside")
    t, s = grid(40, 60, -1); P, n = flap("bottom flap", K, lerp(.062, .124, t), s * lerp(.128, .050, t), .0012 + .0010 * (1 - s ** 2), "side"); hem("bottom flap edge", P[-1], n[-1], P, .0012)
    # the main's middle flap: an arch at the top, pleats fanning up from under its pin cover
    n_, m = 60, 113; t, s = grid(n_, m, -1); x = s * lerp(.050, .124, t ** .85); z = lerp(.116, ARCH - .058 * (abs(x) / .124) ** 1.9, t); ray = np.array([-.70, -.44, -.15, .15, .44, .70]); near = np.min(abs(s[..., None] - ray), -1); P, n = K.at(z, x, .0050 + .0022 * ease(near / .10) * ease(t / .3) + .0010 * ease(t / .15)); uv = pack.flat(P)
    cols = [0] + [int(round((r + 1) / 2 * (m - 1))) for r in ray] + [m - 1]
    for a, b, mat in zip(cols, cols[1:], ("side", "yoke", "side", "main", "side", "yoke", "side")): sheet(Part("middle flap", mat, "back"), P[:, a:b + 1], n[:, a:b + 1], .0012, uv=uv[:, a:b + 1])
    for c in cols[1:-1]: sweep(Part("piping", "piping", "back"), P[:, c] + n[:, c] * .0012, n[:, c], circle(.0011, 8))
    hem("middle flap edge", P[-1], n[-1], P, .0012); arch = P
    for S in (1, -1):      # the main's side flaps: a tip in the middle, wide at the outside
        t, s = grid(56, 70); w = float(wide(.2)) * .985; x = lerp(-.004 if S > 0 else .003, w, s); zu, zd = np.interp(x, *VEE.T), np.interp(x, *HEM.T); zu, zd = blur(zu, 2, 1), blur(zd, 2, 1); z = lerp(zd, zu, t); lay = .0088 + (.0014 if S > 0 else 0) + puff(56, 70, .0030, .018, (1, 1, 1, 1), 130 + S, (.20, .16)) - .0030 * ease((s - .75) / .25); P, n = K.at(z, S * np.minimum(x, wide(z) * .985), lay); sheet(Part("side flap", "side", "back"), P, n, .0012)
        hem("side flap edge", np.vstack([P[-1, ::-1], P[::-1, 0][1:-1], P[0]]), np.vstack([n[-1, ::-1], n[::-1, 0][1:-1], n[0]]), P, .0012); r, q = P[8:-8, 46] + n[8:-8, 46] * .0014, n[8:-8, 46]; stitches(r, q, "back", color="threadside")
        shoulder(K, S, over)
    # the yoke, between the shoulder pieces and up to the back of his neck
    t, s = grid(60, 41, -1); q0 = math.atan2(YOKE + BOTTOM - 1.36, .215); inner = lambda q: np.interp(np.degrees(q), [10, 26, 50, 66], [.104, .086, .080, .082]); q = lerp(q0, math.radians(66), t) - math.radians(9) * (1 - s ** 2) * ease((t - .6) / .4); P, n = over(q, s * (inner(q) + .014), -.0012 + .0012 * (1 - s ** 2)); sheet(Part("yoke panel", "side", "back"), P, n, .0014); hem("yoke panel edge", P[-1], n[-1], P, .0014); hem("yoke panel edge", P[0], n[0], P, .0014)
    reserve(K); main(K); pack.pouch(K)
    # what lies on his back
    n_, m = 70, 40; low = int(np.argmin(side[:, 0])); zz = np.linspace(.004, .508, n_); t, s = np.meshgrid(zz, np.linspace(-1, 1, m), indexing="ij"); b = np.interp(zz, side[low:, 0], np.arange(low, 221)); L, R = K.pt(b, np.full(n_, 2.))[0], K.pt(b, np.full(n_, -2.))[0]; w = (L[:, 0] - R[:, 0]) / 2; x = s * w[:, None]; y = L[:, 1][:, None] + .022 * (w[:, None] / .155) ** 2 - .022 * (x / .155) ** 2; P = np.stack([MID + x, y, BOTTOM + t], -1); n = np.zeros_like(P); n[..., 1] = -1; chan = .0022 * np.exp(-((abs(x) - .045) / .006) ** 2) + .0022 * np.exp(-(((t + .06) % .14 - .07) / .006) ** 2)
    sheet(Part("back pad", "pad", "back"), P + n * (.0095 - chan)[..., None], -n, .0095); r = around(P); rn = np.zeros_like(r); rn[:, 1] = 1; bind("back pad edge", r - rn * .004, rn, .0055, "back", -1, True); return K


def shoulder(K, S, over):
    """From beside the reserve, over his shoulder and down his chest, padded. Its lower half is the riser cover, which magnets hold shut; it opens off the riser."""
    n, m = 150, 30; t, s = grid(n, m); deg = lambda z: math.degrees(math.atan2(z + BOTTOM - 1.36, .250)); q = np.radians(lerp(deg(.335), 183, t) * (1 - s) + lerp(deg(.290), 183, t) * s); f = t[:, :1]
    xi = blur(np.interp(f, [0, .04, .095, .15, .19, .30, .62, .85, 1], [.153, .146, .128, .104, .088, .080, .084, .076, .070]), 3, 0); xo = blur(np.interp(f, [0, .15, .30, .45, .62, .85, 1], [.156, .152, .152, .164, .172, .166, .156]), 5, 0); zr = np.clip(over(q[:, -1], np.full(n, S * .12))[0][:, 2] - BOTTOM, .015, .505); on_it = (ease((.49 - zr) / .10) * (q[:, 0] < 1.4))[:, None]; xo = np.maximum(lerp(xo, np.interp(K.b(zr), np.arange(221), K.wide)[:, None] * .985, on_it), xi + .003); x = lerp(xi, xo, s)
    h = puff(n, m, .0050, .013, (0, 1, 1, 1), 140 + S, (.55, .09)) + .0004 + .0070 * np.exp(-((np.degrees(q) - 172) / 13) ** 2) * np.sin(np.pi * s) ** .7 - .0050 * (1 - ease((t - .012) / .04)); P, nn = over(q, S * x, h)
    ko = 66; flip = curl(P[ko:], nn[ko:], m - 1, 2.5, .016); part = ease((np.arange(n - ko) - 4) / 22)[:, None, None]; opened = P.copy(); opened[ko:] = P[ko:] * (1 - part) + flip * part; on = normals(opened); on *= np.sign(np.sum(normals(P) * nn)); uv = pack.flat(P); cut = int(n * .74)
    for name, a, z, mat in (("shoulder piece", 0, cut + 1, "yoke"), ("riser cover", cut, n, "main")): sheet(Part(name, mat, "back"), P[a:z], nn[a:z], .0030, opened[a:z], uv[a:z])
    e = lambda A: np.vstack([A[4:, 0], A[-1, 1:]]); bind("cover edge", e(P), e(nn), .0030, "back", -S, opened=(e(opened), e(on))); sweep(Part("piping", "piping", "back"), P[cut] + nn[cut] * .0030, nn[cut], circle(.0014, 8), opened=(opened[cut] + on[cut] * .0030, on[cut])); stitches(P[cut] + nn[cut] * .0033, nn[cut], "back", color="threadmain", opened=(opened[cut] + on[cut] * .0033, on[cut]))
    r, rq = K.pt(lerp(K.b(0) - 12, 206, np.linspace(0, 1, 160)), np.full(160, S * 1.0), .0042); j = 9; stop = max(4, int(np.argmin(np.linalg.norm(r - P[j, -1], axis=1))) - 3); k = even(np.hstack([np.vstack([r[:stop], P[j:, -1] + nn[j:, -1] * .002]), np.vstack([rq[:stop], nn[j:, -1]]), np.vstack([r[:stop], opened[j:, -1] + on[j:, -1] * .002])]), 300); up = unit(blur(k[:, 3:6], 2.5, 0)); sweep(Part("piping", "piping", "back"), blur(k[:, :3], 2.5, 0), up, circle(.0017, 8), opened=(blur(k[:, 6:], 2.5, 0), up))
    for g in (1.045, 1.93): r1, q1 = K.pt(np.linspace(K.b(0) - 20, 200, 160), np.full(160, S * g), .0002); stitches(r1, q1, "back", color="threadside")
    t, s = grid(60, 16); q = np.radians(lerp(78, 199, t)); x = lerp(np.interp(t, [0, .3, .8, 1], [.086, .078, .066, .070]), np.interp(t, [0, .3, .8, 1], [.156, .176, .160, .140]), s); P2, n2 = over(q, S * x, -.0110); sheet(Part("mudflap", "side", "back"), P2, n2, .0040); g = lambda A: np.vstack([A[:, 0], A[-1, 1:-1], A[::-1, -1]]); bind("mudflap edge", g(P2), g(n2), .0040, "back", -S); pack.riser(over, S)
    if S < 0: static_line(over, S)


def cover(name, K, Z, X, off, mats, split, turn, radius):
    """A pin cover: stiff cloth, taped round, sewn along its top edge and lifting there."""
    P, n = K.at(Z, X, off); flat_ = K.at(Z, X, float(off[-1].mean()))[0]; up, on = flipped(flat_, n, turn, radius); uv = pack.flat(P); k = int(len(P) * split)
    for mat, a, b in ((mats[0], 0, k + 1), (mats[1], k, len(P))): sheet(Part(name, mat, "back"), P[a:b], n[a:b], .0016, up[a:b], uv[a:b])
    e = lambda A: np.vstack([A[::-1, 0], A[0, 1:-1], A[:, -1]]); hem(name + " edge", e(P), e(n), P, .0016, opened=(e(up), e(on)))


def reserve(K):
    """The reserve's last flap, its one pin on the end of the ripcord's cable, the seal, the window over the automatic opener's display, and the cover over all of it. The cable comes from the top, by his neck."""
    t, s = grid(50, 24, -1); x = s * lerp(.034, .046, t); P, n = flap("reserve top flap", K, lerp(.318, .500, t), x, np.full_like(t, .0062), "side"); hem("reserve top flap edge", around(P), around(n), P, .0012, closed=True, width=.7)
    end, n, u = pinned(K, .372, 0., .0076, (0, -1), False); z = np.linspace(.372 + .0195, .474, 40); L = K.at(z, .010 * np.sin((z - .39) / .084 * math.pi) * ease((z - .392) / .02), .0098)[0]; L[0] = end; sweep(Part("ripcord cable", "steel", "back"), L, np.repeat(n[None], 40, 0), circle(.0012, 8)); sweep(Part("ripcord cable", "steel", "back"), L[:4], np.repeat(n[None], 4, 0), circle(.0022, 10))
    z = np.linspace(.466, .515, 30); L, m = K.at(z, np.zeros(30), np.interp(z, [.466, .488, .515], [.0104, .0092, -.004])); housing(L, m, "back")
    a, m = K.at(np.linspace(.366, .358, 12), np.linspace(.006, .015, 12), .0082 + .0016 * np.sin(np.linspace(0, math.pi, 12))); sweep(Part("seal", "red", "back"), a, m, circle(.0005, 6)); d, m = K.at(np.array(.355), np.array(.017), .0076); g = np.linspace(0, 2 * math.pi, 25)[:, None]; e = unit(np.cross(m, [0, 0, 1.])); f = np.cross(m, e); Part("seal", "steel", "back").add(np.stack([d + (e * np.cos(g) + f * np.sin(g)) * r + m * h for r, h in ((.0052, 0), (.0052, .0014), (.0042, .0020), (0, .0020))]), quads(4, 25), np.zeros((100, 2)))
    t, s = grid(8, 14, -1); P, n = flap("window", K, lerp(.428, .462, t), .0215 + s * .0115, np.full_like(t, .0078), "clear", .0006); hem("window edge", around(P), around(n), P, .0006, closed=True, width=.45, sew=False)
    t, s = grid(90, 44, -1); z = lerp(*LID, t); x = s * lerp(.052, .080, t); bump = np.exp(-(x / .020) ** 4) * ease((z - .325) / .02) * ease((.512 - z) / .016); cover("reserve pin cover", K, z, x, .0088 + .0085 * bump + .0040 * ease((.330 - z) / .022) + .0004 * lumps(z, x, .07, 31), ("main", "main"), .5, 1.9, .012)


def main(K):
    """The main's one pin: on the bridle, across, with the two grommets side by side and not lined up, as they should be. The bridle goes from it under his right side flap and out to the pouch."""
    pinned(K, TIP, .014, .0122, (1, 0), True); c, n = K.at(np.array(TIP), np.array(-.012), .0108); grommet(c, n)
    z = np.linspace(0, 1, 40); L, n = K.at(np.interp(z, [0, .3, 1], [TIP, TIP - .001, .100]), np.interp(z, [0, .3, 1], [-.0115, -.021, -.052]), np.interp(z, [0, .55, 1], [.0168, .0146, .0070])); sweep(Part("bridle", "webbing", "back"), L, n, strip(.0205, .0011), across=1 / .0205 / 1.6)
    z = np.linspace(0, 1, 40); L, n = K.at(lerp(.080, .040, z), lerp(-.098, -.130, z), np.interp(z, [0, .35, .7, 1], [.0050, .0052, .0100, .0060])); sweep(Part("bridle", "webbing", "back"), L, n, strip(.0205, .0011), across=1 / .0205 / 1.6)
    t, s = grid(70, 34, -1); z = lerp(.040, .166, t); x = s * lerp(.047, .031, t); r = np.clip((z - .040) / .012, 0, 1); x = x * (.86 + .14 * np.sqrt(1 - (1 - r) ** 2)); bump = np.exp(-(x / .034) ** 6) * ease((z - .098) / .016) * ease((.158 - z) / .016); low = np.interp(z, [.04, .075, .10, .15, .166], [.0215, .0150, .0140, .0140, .0100]); cover("pin cover", K, z, x, low + .0070 * bump + .0004 * lumps(z, x, .06, 32), ("main", "yoke"), .86, 2.3, .010)


def housing(L, N, carry, r=.0036, mat="steel"):
    """The wound steel tube a cable runs in, with a plain ferrule on each end."""
    d = np.linalg.norm(np.diff(L, axis=0), axis=1).sum(); n = max(24, int(d / .0011)); k = even(np.hstack([L, N]), n); wound = r * (1 + .10 * np.cos(np.arange(n) * math.pi)); sweep(Part("housing", mat, carry), k[:, :3], unit(k[:, 3:]), circle(1., 10), scale=wound)
    for a in (k[:9], k[-9:]): sweep(Part("housing", "steel", carry), a[:, :3], unit(a[:, 3:]), circle(r * 1.28, 12))


def static_line(over, S):
    """The reserve static line, on his right riser: if the main is cut away, it pulls the reserve's pin. A shackle on the riser's ring, a red lanyard back to the reserve, and the yellow tab that lets it off."""
    q = np.radians(np.linspace(163, 34, 120)); L, N = over(q, S * np.interp(np.degrees(q), [34, 90, 163], [.080, .097, .092]), -.0052); sweep(Part("static line", "red", "back"), L, N, strip(.0190, .0016), across=1 / .02)
    c, n = over(np.radians(np.array(166.)), np.array(S * .098), -.0030); a = unit(L[0] - L[6]); ring("shackle", c + a * .010, n, a, .0085, .0019, carry="back"); s = np.linspace(-.003, .012, 8)[:, None]; sweep(Part("shackle", "steel", "back"), c - a * s, np.repeat(n[None], 8, 0), circle(.0040, 12))
    P, m = over(np.radians(np.linspace(160, 167, 24)), S * np.linspace(.094, .050, 24), np.interp(np.arange(24), [0, 10, 23], [-.0045, -.0030, .0030])); sweep(Part("release tab", "yellow", "back"), P, m, strip(.0200, .0016))


# --- the harness
def lift(S):
    """Down the middle of one main lift web's face, the way out of it, and the way in toward his middle."""
    p = [p for p in PARTS["main lift web|webbing"] if np.sign(p.v[0][:, 0].mean() - MID) == S][0]; m = p.v[0].reshape(-1, len(strip(WEB, .0026)) + 1, 3); L = m[:, 9:14].mean(1); a = unit(m[:, 6] - m[:, 1]); N = unit(np.cross(np.gradient(L, axis=0), a)); N *= np.sign(np.sum(N * (L - [MID, -.03, 0]) * [1, 1, 0], 1, keepdims=True)); B = a * np.sign(np.sum(a * [-S, 0, 0], 1, keepdims=True)); return L, N, B


def clear(body, P, by):
    """Nudges a line of points out of him: his chest curves away under a stiff handle."""
    P = np.array(P, float)
    for i, p in enumerate(P):
        q, m, _, _ = body.tree.find_nearest(Vector(p)); d = float(np.dot(p - np.array(q), np.array(m)))
        if d < by: P[i] = p + np.array(m) * (by - d)
    return P


def handles(body):
    """Below his chest strap, one on each main lift web: on his right the red pillow that lets the main go, on his left the steel handle that opens the reserve. Each has its cable in a housing up under the shoulder cover."""
    for S in (-1, 1):
        L, N, B = lift(S); at = lambda z: np.argmin(abs(L[:, 2] - z)); k = at(1.196); o, n, inn = L[k], N[k], B[k]; up = unit(L[at(1.24)] - L[at(1.15)]); up = unit(up - n * up.dot(n)); inn = unit(np.cross(n, up)); inn *= np.sign(inn.dot([-S, 0, 0])); a, b = sorted((at(1.246), at(1.146)))
        sweep(Part("handle pocket", "side", "mlw"), L[a:b], N[a:b], strip(WEB + .008, .0074))
        for side in (-1, 1): r = L[a:b] + B[a:b] * side * (WEB / 2 + .0005) + N[a:b] * .0050; stitches(r, N[a:b], "mlw", color="threadside")
        if S > 0:
            xy = curve([(-.008, .041), (.020, .044), (.044, .041), (.058, .026), (.060, .000), (.053, -.026), (.040, -.040), (.018, -.046), (-.008, -.045)], 90); P = o + inn * xy[:, :1] + up * xy[:, 1:] + n * (.0010 + .0050 * ease((xy[:, :1] - .018) / .010)); P = blur(clear(body, P, .0075), 2, 0); sweep(Part("reserve handle", "steel", "mlw"), P, np.repeat(n[None], 90, 0), circle(.0034, 12)); start = o + inn * .010 + up * .050 + n * .0010
        else:
            u, v = np.meshgrid(np.linspace(-1, 1, 25), np.linspace(-1, 1, 41), indexing="ij"); c = o + inn * .030 + n * .004; fat = np.clip((1 - u ** 4) * (1 - v ** 6), 0, 1) ** .55; w = .0245 * (1 - .10 * v ** 2); face = c + inn * (u * w)[..., None] + up * (v * .0475 * (1 - .05 * u ** 2))[..., None]; face = clear(body, face.reshape(-1, 3), .0030).reshape(25, 41, 3); wr = .0009 * lumps(u * .025, v * .05, .022, 41) * fat
            for h, turn in ((.0125 * fat + wr + .0010, 1), (-.0030 * fat, -1)): P = face + n * h[..., None]; q = quads(25, 41); f = np.sum(normals(P) * n) * turn > 0; Part("cutaway handle", "red", "mlw").add(P, q if f else q[:, ::-1], np.stack([u * .025, v * .048], -1))
            r = around(face) + n * .0004; hem("cutaway handle edge", r, np.repeat(n[None], len(r), 0), face, .0012, "mlw", True, mat="red", width=.55); start = o + inn * .022 + up * .046 + n * .0040
        z = np.linspace(1.250, 1.345, 24); path = np.array([start] + [L[at(q)] + B[at(q)] * (WEB / 2 + .0055) + N[at(q)] * -.0010 for q in z if q < L[:, 2].max() - .004]); path = curve(path[::3], 80); path = blur(clear(body, path, .0045), 2, 0); m = unit(path - [MID, .02, 0]) * [1, 1, 0]
        for g in ((0,) if S > 0 else (-.0028, .0028)): j = path[:14] + inn * g; sweep(Part("ripcord cable" if S > 0 else "cutaway cable", "steel" if S > 0 else "cable", "mlw"), j, m[:14], circle(.0013 if S > 0 else .0016, 8))
        housing(path[12:], m[12:], "mlw", .0042 if S < 0 else .0036)
    for S in (-1, 1): L, N, B = lift(S); [stitches(L[4:-4] + B[4:-4] * g * (WEB / 2 - .0030) + N[4:-4] * .0003, N[4:-4], "mlw", .0034, .0016, .0005, "gold") for g in (-1, 1)]


def without(*names):
    for k in [k for k in PARTS if k.split("|")[0] in names]: del PARTS[k]


def looks():
    """cordura.py's cloths, and the four this rig adds."""
    M = cordura.looks(OUT)
    for name, like, color, rough in (("red", "stretch", (.235, .012, .012), .62), ("yellow", "tape", (.66, .42, .02), .7), ("gold", "thread", (.50, .33, .05), .55), ("clear", "steel", (.020, .034, .028), .12)):
        m = M[like].copy(); m.name = "rig " + name; t = m.node_tree; b = t.nodes["Principled BSDF"]; s = b.inputs["Base Color"]
        for l in list(s.links): t.links.remove(l)
        s.default_value = (*color, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = 0; M[name] = m
    return M


def covered():
    """Both pins must be under their covers when those are shut: how much of each is, and how far off the cover stays."""
    for lid, low, high in (("pin cover", 0, .25), ("reserve pin cover", .25, 1)):
        V, F, n = [], [], 0
        for k in [k for k in PARTS if k.split("|")[0] == lid]:
            for p in PARTS[k]: V += np.vstack(p.v).tolist(); F += (np.vstack(p.f) + n).tolist(); n += p.n
        tree = BVHTree.FromPolygons(V, F)
        for name in ("pin|steel", "closing loop|cord"):
            for p in PARTS[name]:
                v = np.vstack(p.v)
                if low < v[:, 2].mean() - BOTTOM < high: got = [h[3] for h in (tree.ray_cast(Vector(x), Vector((0, 1, 0)), .04) for x in v) if h[0]]; print(f"COVERED {name} by the {lid}: {100 * len(got) / len(v):.0f}%, {1000 * min(got, default=0):.1f} mm clear")


def build():
    body = pack.Body(["shirt", "pants"]); G, N, side = container(body); over = pack.shoulders(body, G); K = outside(G, N, side, over); pack.harness(body, K, over); c, n = pack.RINGS[1]; VIEWS["stack"] = (c - pack.DOWN[1] * .010, n * .34, 95); without("knife", "knife pouch", "knife pouch edge"); handles(body); covered()
    w = G[:, 80:241, 0].max() - G[:, 80:241, 0].min(); area = np.trapezoid(side[:, 1], side[:, 0]); wall = np.trapezoid(np.where(side[:, 0] < .295, side[:, 1], 0), side[:, 0]); print(f"SIZE container {100 * (side[:, 0].max() - side[:, 0].min()):.1f} cm tall, {100 * w:.1f} wide, {100 * side[:, 1].max():.1f} deep; about {1000 * wall * w * .88:.1f} litres for the main and {1000 * (area - wall) * w * .88:.1f} for the reserve"); return pack.finish(looks())


HID = {"grommets", "closing loop", "pin", "ring cable", "cable keeper", "stitches", "ring loop", "toggle keeper", "brake line", "seal", "window", "window edge", "reserve top flap", "reserve top flap edge", "static line", "shackle", "toggle"}      # under a cover, or too fine to see from behind him
SHARE = .115                                                             # of each piece's triangles that the game's copy keeps


# The game draws the rig in pieces, so it can show what he has let go of (person.js, SKY; Ric, 2026-12-31: "it should have two canopies and C should be the cutaway"). Everything named here is a piece of its own; the rest is `fixed`.
BOX = ("container", "piping", "middle flap", "side flap", "bottom flap", "pin cover", "reserve pin cover", "reserve side flap", "cover edge", "shoulder piece", "riser cover")
PIECES = {"red": ("cutaway handle", "cutaway cable"), "silver": ("reserve handle",), "pouched": ("handle", "pilot chute", "bridle"), "risers": ("riser", "ring tape", "three-ring"), **{f"box{k}": BOX for k in range(4)}}      # box: 0 shut, 1 the main gone, 2 both gone, 3 only the reserve
WALL = BOTTOM + .300                                                     # between the two parachutes


def emptied(name, P, O, k):
    """Where a flap or the container is once a parachute has left. P: shut; O: with its covers open. The empty half goes flat, and its flaps turn out on their hinges. Judged: there is no photograph behind the angles."""
    main, reserve = k in (1, 2), k in (2, 3); top = name.startswith("reserve"); Q = (O if (reserve if top else main or name in ("shoulder piece", "riser cover", "cover edge")) else P).copy(); up = ease((Q[:, 2] - WALL + .015) / .03) if not top else np.ones(len(Q)); up = np.zeros(len(Q)) if name in ("middle flap", "side flap", "bottom flap", "pin cover") else up
    flat = np.where(up > .5, reserve, main) * np.clip((np.where(up > .5, WALL + .19, 9) - Q[:, 2]) / .03, 0, 1); keep = 1 - .72 * flat * (Q[:, 1] > .118) * (name not in ("shoulder piece", "riser cover", "cover edge")); Q[:, 1] = .118 + (Q[:, 1] - .118) * keep
    if name == "piping": inner = (flat > .5) & (np.abs(Q[:, 0] - MID) < .140) & (P[:, 1] > .125); Q[inner, 1] = .110      # sewn to flaps that have swung away: put out of sight inside, or it hangs across the hole
    def swing(sel, axis, at, a):
        """Turned about a line along x (axis 0) or z (axis 2), bending over the first 3 cm rather than at a crease."""
        far = np.abs(Q[sel, 2 if axis == 0 else 0] - at[1]); t = a * ease(far / .03); u, v = Q[sel, 1] - at[0], Q[sel, 2 if axis == 0 else 0] - at[1]; Q[sel, 1] = at[0] + u * np.cos(t) - v * np.sin(t); Q[sel, 2 if axis == 0 else 0] = at[1] + u * np.sin(t) + v * np.cos(t)
    if main and name == "bottom flap": swing(np.ones(len(Q), bool), 0, (.135, BOTTOM + .068), -1.9)
    if main and name in ("middle flap", "pin cover"): swing(np.ones(len(Q), bool), 0, (.145, WALL + .015), 2.0)
    if (main and name == "side flap") or (reserve and name == "reserve side flap"):
        for S in (-1, 1): swing((P[:, 0] - MID) * S > 0, 2, (.135, MID + S * .155), 1.9 * S)
    return Q


def light(folder):
    """The packed rig for the game, in guy.bin's own form (tools/togame.py, `loose`), with its colors and dust on its points. It takes the place of the BASE pack: person.js, `rig`."""
    import gzip, json, struct
    raw = gzip.open(folder + "/guy.bin", "rb").read(); info = json.loads(raw[4:4 + struct.unpack_from("<I", raw)[0]]); names, reach = info["bones"], info["reach"]; rig = bpy.data.objects["guy"]; assert names == [b.name for b in rig.data.bones], "guy.bin has other bones"; made = {}
    def tint(m):
        b = m.node_tree.nodes["Principled BSDF"].inputs["Base Color"]; todo = [b]
        while todo:
            for l in todo.pop(0).links:
                if l.from_node.type == "TEX_IMAGE": i = l.from_node.image; a = np.empty(i.size[0] * i.size[1] * 4, "f4"); i.pixels.foreach_get(a); a = a.reshape(-1, 4)[:, :3]; return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).mean(0)
                todo += list(l.from_node.inputs)
        own = [i for i in b.links[0].from_node.inputs if i.type == "RGBA" and not i.links and i.enabled] if b.links else []; return np.array((own[0] if own else b).default_value[:3])
    def rings(src):
        """Of the three rings on each side, which triangles are the big one's: it is sewn to the harness, and stays when the risers go."""
        b = list(range(len(src.vertices)))
        def root(i):
            while b[i] != i: b[i] = b[b[i]]; i = b[i]
            return i
        for e in src.edges: b[root(e.vertices[0])] = root(e.vertices[1])
        R = np.array([root(i) for i in range(len(b))]); V = np.array([v.co for v in src.vertices]); low = {}
        for i in np.unique(R): S = V[R == i, 0].mean() > MID; low[S] = min(low.get(S, (9, 0)), (V[R == i, 2].mean(), i))
        return np.isin(R, [i for _, i in low.values()])
    jobs = []
    for o in bpy.data.collections["rig"].objects:
        base = o.name.split(".")[0]; plain_ = base.removesuffix(" edge")
        if base in HID: continue
        if base == "three-ring": big = rings(o.data); jobs += [("big", o, big, 0), ("risers", o, ~big, 0)]; continue
        jobs += [(k, o, None, int(k[3:]) if k.startswith("box") else 0) for k, l in PIECES.items() if base in l or plain_ in l] or [("fixed", o, None, 0)]
    for piece, o, only, state in jobs:
        rows, tris, n = made.setdefault(piece, [[], [], 0]); src = o.data
        if only is not None or state:
            import bmesh
            src = src.copy(); keys = o.data.shape_keys
            if state:
                P = np.array([v.co for v in o.data.vertices]); O = np.array([v.co for v in keys.key_blocks["open"].data]) if keys and "open" in keys.key_blocks else P; q = bpy.data.objects.new("state", src); q.shape_key_clear(); bpy.data.objects.remove(q); src.vertices.foreach_set("co", emptied(o.name.split(".")[0].removesuffix(" edge") if o.name.split(".")[0] != "cover edge" else "cover edge", P, O, state).astype("f4").ravel()); src.update()
            else: b = bmesh.new(); b.from_mesh(src); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[v for v in b.verts if not only[v.index]], context="VERTS"); b.to_mesh(src); b.free()
        count = sum(len(p.vertices) - 2 for p in src.polygons); W = np.zeros((len(src.vertices), len(names))); at = [names.index(g.name) for g in o.vertex_groups]
        for v in src.vertices:
            for g in v.groups: W[v.index, at[g.group]] = g.weight
        worn = np.empty(len(src.vertices) * 4, "f4"); src.color_attributes["wear"].data.foreach_get("color", worn); worn = worn.reshape(-1, 4)[:, :3]; me = src.copy(); q = bpy.data.objects.new("light", me); q.shape_key_clear(); bpy.context.scene.collection.objects.link(q); d = q.modifiers.new("d", "DECIMATE"); d.ratio = min(1, max(60, count * SHARE) / count); d.use_collapse_triangulate = True; me = bpy.data.meshes.new_from_object(q.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(q)
        k = KDTree(len(src.vertices)); [k.insert(v.co, v.index) for v in src.vertices]; k.balance(); old = np.array([k.find(v.co)[1] for v in me.vertices]); M = np.array(o.matrix_world); P = np.array([v.co for v in me.vertices]) @ M[:3, :3].T + M[:3, 3]; N = unit(np.array([v.normal for v in me.vertices]) @ M[:3, :3].T); me.calc_loop_triangles(); T = np.array([t.loops for t in me.loop_triangles]); part = np.array([t.material_index for t in me.loop_triangles]); L = np.array([l.vertex_index for l in me.loops]); U = np.array([u.uv for u in me.uv_layers[0].data]); mat = np.zeros(len(L), int); mat[T] = part[:, None]
        used = np.unique(T); _, first, back = np.unique(np.column_stack([L[used], np.round(U[used] * 8192), mat[used]]).astype("i8"), axis=0, return_index=True, return_inverse=True); pick = used[first]; to = np.zeros(len(L), int); to[used] = back.ravel(); v = L[pick]; m = mat[pick]; w = W[old[v]]; j = np.argsort(-w, 1)[:, :4]; w = np.take_along_axis(w, j, 1); w = np.round(w / w.sum(1, keepdims=True) * 255).astype(int); w[:, 0] += 255 - w.sum(1)
        plain = np.array([any(x in a.name for x in ("steel", "knurl", "hole", "handle", "cable", "clear")) for a in src.materials]); color = np.array([tint(a) for a in src.materials])[m] * worn[old[v]]; r = np.zeros(len(v), [("p", "<i2", 3), ("l", "<i2"), ("n", "i1", 4), ("uv", "<f2", 2), ("b", "u1", 4), ("w", "u1", 4), ("c", "u1", 4)]); assert abs(P).max() < reach
        r["p"] = np.round(P[v] / reach * 32767); r["l"] = np.where(plain[m], 7, 6); r["n"][:, :3] = np.round(N[v] * 127); r["uv"] = U[pick]; r["b"] = j; r["w"] = w; r["c"][:, :3] = np.clip(np.round(np.sqrt(np.clip(color, 0, 1)) * 255), 0, 255); r["c"][:, 3] = 255; rows.append(r); tris.append(to[T] + n); made[piece][2] = n + len(v)
    head, body, a = {}, b"", 0
    for name, x in [q for k, (rows, tris, _) in made.items() for q in ((k, np.concatenate(rows).view("u1").reshape(-1, 28)), (k + "Tri", np.concatenate(tris).astype("<u4")))]: head[name] = [x.dtype.str[1:], list(x.shape), a]; body += x.tobytes(); a = len(body)
    j = json.dumps({"arrays": head, "bones": names, "reach": reach, "pieces": list(made)}, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); z = gzip.compress(struct.pack("<I", len(j)) + j + body, 9, mtime=0); open(folder + "/sky.bin", "wb").write(z); print("LIGHT", {k: (v[2], sum(len(t) for t in v[1])) for k, v in made.items()}, len(z) // 1000, "KB")


Z = BOTTOM
VIEWS = {**pack.VIEWS, "back": ((MID, 0, 1.22), (-.15, 3.2, .10), 95), "threequarter": ((0, 0, 1.18), (-2.0, 2.4, .35), 90), "front": ((0, 0, 1.18), (.25, -3.2, .15), 90), "main": ((MID, .2, Z + .13), (-.10, .80, .06), 70), "reserve": ((MID, .2, Z + .41), (-.10, .80, .14), 70), "handles": ((0, -.18, 1.21), (.05, -1.0, .06), 75), "cutaway": ((-.11, -.18, 1.21), (-.08, -.50, .05), 75), "steel": ((.11, -.18, 1.21), (.08, -.50, .05), 75), "corner": ((MID - .10, .15, Z + .05), (-.45, .7, .0), 70)}

if __name__ == "__main__":
    try:
        if "walk" in ARGS: pack.build = build; plain = pack.export; pack.export = lambda rig, name, skip=(): plain(rig, "skyrig", skip); pack.walk()
        elif "light" in ARGS: light(ARGS[ARGS.index("light") + 1])
        else:
            build(); pack.press()
            if "save" in ARGS: bpy.ops.wm.save_as_mainfile(filepath=OUT + "/skyrig.blend", copy=True)
            want = [a for a in ARGS[1:] if a.replace("open:", "") in VIEWS] or (["back", "threequarter", "side", "front", "main", "reserve", "handles", "open:main", "open:reserve"] if "look" in ARGS else [])
            if want: pack.studio()
            for v in want: pack.opened(1. if v.startswith("open:") else 0.); a, b, l = VIEWS[v.replace("open:", "")]; pack.shot(v.replace(":", "_"), a, b, l)
        print("done")
    except Exception:
        import traceback; traceback.print_exc(); print("Error")
