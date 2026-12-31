"""His black approach shoes, built round his own feet: rubber sole and rand, charcoal suede, lace to toe. person.py calls this.

The marks are real approach shoes: La Sportiva's TX4 Evo stands 29 mm at the heel and 21 mm at the ball and laces to the toe. No maker's marks.
Everything is worked out for the left foot in its own frame (f ahead of the ankle, x to its outside, z up from the bare sole) and mirrored."""
import bmesh, bpy, math
import numpy as np
from mathutils import Matrix, Vector

SOLE = .024                                                              # under the bare foot; the ground is this far below it
F0, F1 = -.069, .226                                                     # back of the heel, tip of the toe
OPEN = .050                                                              # the front of the opening for the ankle
ROWS, ACROSS = 76, 41
E = [.060, .078, .096, .114, .132, .150]                                 # rows of eyelets


def lerp(x, xs, ys): return np.interp(x, xs, ys)


def last(f):
    """The shape he stands on: how far the shoe reaches inward and outward of the ankle line at `f`, and how high the upper is."""
    u = np.clip((f - F0) / (F1 - F0), 0, 1); back = np.sqrt(np.clip(1 - np.clip(1 - u / .13, 0, 1) ** 2, 0, 1)); front = np.clip(1 - np.clip((u - .73) / .27, 0, 1) ** 2.4, 0, 1) ** .5
    outer = lerp(u, [0, .13, .35, .55, .72, .85, 1], [.031, .035, .037, .046, .051, .049, .036]) ; inner = lerp(u, [0, .13, .35, .5, .72, .85, 1], [.030, .034, .032, .034, .046, .049, .038]); mid = lerp(u, [.7, .85, 1], [0, -.002, -.008])
    high = lerp(f, [OPEN, .075, .10, .13, .16, .185, .205, .226], [.103, .093, .079, .064, .053, .046, .040, .024]); return mid - inner * back * front, mid + outer * back * front, high


def collar(f): return lerp(f, [F0, -.050, -.025, .0, .025, OPEN], [.092, .086, .072, .067, .080, .103])


def upper(f, v):
    """A point of the upper: v runs 0 to 1 from the sole on the outside, over the foot, to the sole on the inside."""
    a, b, h = last(f); m, w = (a + b) / 2, (b - a) / 2
    if f < OPEN:                                                         # two walls round the ankle, padded at the top
        side = 1 if v < .5 else -1; t = (v if v < .5 else 1 - v) * 2; top = collar(f); lean = lerp(f, [F0, -.04, 0, OPEN], [.0, .10, .20, .30]); pad = .0035 * math.exp(-((t - .88) / .13) ** 2)
        return Vector((m + side * (w * (1 - lean * t ** 1.8) + pad + .0015 * math.sin(math.pi * t)), f + (.004 * t if f < -.05 else 0), top * t))
    p = math.pi * v; n = lerp(f, [OPEN, .12, .2], [2.5, 2.25, 2.5]); c, s = math.cos(p), math.sin(p); x = math.copysign(abs(c) ** (2 / n), c); z = abs(s) ** (2 / n); blend = min(1, (f - OPEN) / .02)
    if blend < 1: q = upper(OPEN - 1e-6, v); e = Vector((m + w * x, f, h * z)); return Vector((q.x, f, q.z)).lerp(e, blend) if abs(v - .5) > .16 else e
    return Vector((m + w * x * (1 - .06 * z), f, h * z))


def normal(f, v): d = 1e-3; a = upper(f, min(1, v + d)) - upper(f, max(0, v - d)); b = upper(min(F1 - 1e-4, f + d), v) - upper(f, v); n = b.cross(a); n.normalize(); return n if n.z > 0 else -n


def tube(bm, pts, r, flat=.62, sides=8, uv=None, slot=2):
    rings = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); s = t.cross(Vector((0, .25, 1))).normalized(); u = s.cross(t); k = .55 if i in (0, len(pts) - 1) else 1
        rings.append([bm.verts.new(p + (s * math.cos(a) + u * math.sin(a) * flat) * r * k) for a in (2 * math.pi * j / sides for j in range(sides))])
    for i, (a, b) in enumerate(zip(rings, rings[1:])):
        for j in range(sides):
            f = bm.faces.new((a[j], a[(j + 1) % sides], b[(j + 1) % sides], b[j])); f.material_index = slot; f.smooth = True
            for l, (q, w) in zip(f.loops, ((j, i), (j + 1, i), (j + 1, i + 1), (j, i + 1))): l[uv].uv = (q / sides, w * .25)
    for r_ in (rings[0], rings[-1]): f = bm.faces.new(r_); f.material_index = slot


def hang(points, n=14):
    """A smooth line through a few points."""
    P = [points[0]] + list(points) + [points[-1]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for k in range(n): t = k / n; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-1]]


def build():
    """One left shoe as a bmesh: material 0 the upper, 1 the sole, 2 the laces, 3 the lining."""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap"); k = np.linspace(0, 1, ROWS); fs = F0 + (F1 - F0) * (k - .115 * np.sin(2 * np.pi * k) / 1.0 * .9); fs[0], fs[-1] = F0 + .0002, F1 - .0002
    j = int(np.argmin(abs(fs - OPEN))); fs[j] = OPEN; vs = np.linspace(0, 1, ACROSS + 1)
    grid = [[bm.verts.new(upper(float(f), float(v))) for v in vs] for f in fs]; mid = ACROSS // 2
    for i in range(ROWS - 1):
        for q in range(ACROSS):
            if fs[i + 1] <= OPEN and q == mid: continue
            f = bm.faces.new((grid[i][q], grid[i][q + 1], grid[i + 1][q + 1], grid[i + 1][q])); f.smooth = True
            for l, (a, b) in zip(f.loops, ((i, q), (i, q + 1), (i + 1, q + 1), (i + 1, q))): l[uv].uv = (vs[b], (fs[a] - F0) / (F1 - F0))
    for v in bm.verts:                                                   # the tongue lies a little lower between the eyelet rows
        f, x, z = v.co.y, v.co.x, v.co.z; a, b, h = last(f)
        if f >= OPEN: t = abs(x - (a + b) / 2) / .0125; v.co.z -= .0028 * max(0, 1 - t ** 4) * float(lerp(f, [OPEN, .056, .156, .166], [0, 1, 1, 0]))
    # the sole: the outline, let out, in layers
    side = [(last(float(f))[1], float(f)) for f in fs] + [(last(float(f))[0], float(f)) for f in fs[::-1]]; layers = [(.0125, .0010), (.0125, .0032), (.0095, .0042), (-.003, .0046), (-.0065, .0036), (-.008, .0052), (-.0165, .0050), (-.0215, .0036), (-SOLE, .0008), (-SOLE, -.010)]; rings = []; n = len(side)
    for z, out in layers:
        ring = []
        for i, (x, f) in enumerate(side):
            (xa, fa), (xb, fb) = side[i - 1], side[(i + 1) % n]; d = Vector((fb - fa, -(xb - xa), 0)); d.normalize(); d = -d if d.dot(Vector((x, f - .07, 0))) < 0 and abs(f - .07) > .09 else d; m = (last(f)[0] + last(f)[1]) / 2
            if d.x * (x - m) < 0 and abs(x - m) > .01: d = -d
            low = max(0, -z) / SOLE; spring = .011 * max(0, (f - .165) / .061) ** 2 * low + .004 * max(0, (-.045 - f) / .024) ** 2 * low; ring.append(bm.verts.new((x + d.x * out, f + d.y * out, z + spring + (.008 * max(0, (f - .17) / .056) if z > .009 else 0))))
        rings.append(ring)
    for r, (a, b) in enumerate(zip(rings, rings[1:])):
        for i in range(n):
            f = bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n])); f.material_index = 1; f.smooth = True
            for l, (x, y) in zip(f.loops, ((i, r), (i, r + 1), (i + 1, r + 1), (i + 1, r))): l[uv].uv = (x / n * 3, .5 + .5 * y / len(layers))
    b = rings[-1]
    for i in range(ROWS - 1): f = bm.faces.new((b[i], b[i + 1], b[n - 2 - i], b[n - 1 - i])); f.material_index = 1; [setattr(l[uv], "uv", (l.vert.co.x * 4 + .5, l.vert.co.y * 1.4 + .15)) for l in f.loops]
    # laces
    on = lambda f, x, up: (lambda a, b, h: (lambda v: upper(f, v) + normal(f, v) * up)(min((abs(upper(f, w).x - x), w) for w in np.linspace(.28, .72, 90))[1]))(*last(f)); wide = lambda f: float(lerp(f, [E[0], E[-1]], [.0215, .0155])); c = lambda f: sum(last(f)[:2]) / 2
    for i, f in enumerate(E):
        w = wide(f); tube(bm, [on(f + .001 * math.cos(t * 3), c(f) + t * (w + .002), .0030 - .0035 * t ** 8) for t in np.linspace(-1, 1, 15)], .0024, uv=uv)
        if i:
            g = E[i - 1]; u = wide(g)
            for s in (1, -1): tube(bm, [on(f + (g - f) * t, c(f) + s * (w - (w + u) * t), .0036 + .0022 * math.sin(math.pi * t) * (1 if s > 0 else .3) - .004 * abs(2 * t - 1) ** 9) for t in np.linspace(.02, .98, 17)], .0021, uv=uv)
    k = on(E[0] - .004, c(E[0]), .006)
    for s in (1, -1):
        tube(bm, hang([k, k + Vector((s * .020, .004, .010)), k + Vector((s * .040, .018, .000)), k + Vector((s * .038, .030, -.012)), k + Vector((s * .018, .016, .001)), k]), .0019, uv=uv)
        tube(bm, hang([k, k + Vector((s * .014, .014, .004)), k + Vector((s * .031, .036, -.014)), k + Vector((s * .036, .046, -.028))]), .0019, uv=uv)
    tube(bm, [k + Vector((x, 0, .001)) for x in (-.006, -.003, 0, .003, .006)], .0042, .8, uv=uv)
    # the tongue stands up out of the opening, and a pull tab at the heel
    rows = []
    for i, t in enumerate(np.linspace(0, 1, 7)): rows.append([bm.verts.new((c(OPEN) + x * (.026 - .002 * t), OPEN + .004 - .016 * t + .012 * x * x, last(OPEN)[2] - .004 + .026 * t - .010 * x * x * (1 - .5 * t))) for x in np.linspace(-1, 1, 11)])
    for a, b in zip(rows, rows[1:]):
        for q in range(10): f = bm.faces.new((a[q], a[q + 1], b[q + 1], b[q])); f.smooth = True; [setattr(l[uv], "uv", (.5 + l.vert.co.x * .5, .40)) for l in f.loops]
    tube(bm, hang([Vector((0, F0 - .001, .066)), Vector((0, F0 - .007, .084)), Vector((0, F0 - .004, .100)), Vector((0, F0 + .004, .088))]), .0052, .28, uv=uv)
    return bm


def paint(N=1536):
    """The upper's color, roughness and bumps, flat: across is over the foot from sole to sole, up is heel to toe."""
    rng = np.random.default_rng(4); v, u = np.meshgrid((np.arange(N) + .5) / N, (np.arange(N) + .5) / N); f = F0 + u * (F1 - F0); side = np.minimum(v, 1 - v); a, b, h = last(f)
    girth = np.where(f < OPEN, 2 * collar(f) + .02, np.pi * np.sqrt(((b - a) ** 2 / 4 + h ** 2) / 2)); up = side * girth                   # metres up from the sole
    edge = lambda d, w=.0007: np.clip(.5 + d / w, 0, 1); rand = lerp(f, [F0, -.05, -.02, .06, .14, .175, .20, F1], [.030, .026, .017, .016, .021, .029, .042, .07]); r = edge(rand - up)
    fine = rng.normal(size=(N, N)); soft = sum(np.roll(np.roll(fine, i, 0), j, 1) for i in range(-1, 2) for j in range(-1, 2)) / 9; k = np.fft.rfft2(rng.normal(size=(N, N))); fy, fx = np.fft.fftfreq(N)[:, None], np.fft.rfftfreq(N)[None]; cloud = np.fft.irfft2(k / (np.hypot(fx, fy) + .004) ** 1.3, (N, N)); cloud /= cloud.std()
    heel = edge(-.022 - f + .25 * (up - .03)); toe = edge(f - .150 + .35 * (up - .03)); lace = np.abs(v - .5) * girth; stay = edge(lerp(f, [OPEN, .16], [.034, .026]) - lace) * edge(f - OPEN + .004) * edge(.170 - f); tongue = edge(lerp(f, [OPEN, .16], [.0165, .0115]) - lace) * edge(f - OPEN) * edge(.163 - f)
    high = .00035 * soft + .0016 * r + .0009 * (heel + toe - heel * toe) * (1 - r) + .0010 * stay * (1 - r) - .0022 * tongue; stitch = np.zeros((N, N))

    def sew(d, along, keep):
        nonlocal high, stitch; dash = (np.mod(along, .0030) < .0021); line = np.exp(-(d / .00042) ** 2) * keep; stitch = np.maximum(stitch, line * dash); high = high - .0005 * np.exp(-(d / .0009) ** 2) * keep + .0005 * line * dash
    no = (1 - r) * (1 - tongue)
    for gap in (.0022, .0044): sew((-.022 - f + .25 * (up - .03)) - gap, up, no); sew((f - .150 + .35 * (up - .03)) - gap, up, no * (1 - stay))
    sew(lerp(f, [OPEN, .16], [.034, .026]) - lace - .0022, f, no * edge(f - OPEN) * edge(.168 - f)); sew(collar(f) - up - .006, f, no * edge(OPEN - f)); sew(collar(f) - up - .020, f, no * edge(OPEN - f) * (1 - heel))
    for e in E:
        for s in (1, -1): d = np.hypot((f - e), lace - lerp(e, [E[0], E[-1]], [.0225, .0165])); high += .0009 * np.exp(-((d - .0030) / .0009) ** 2) - .002 * (d < .0022)
    suede = np.array((.034, .036, .040)); dark = np.array((.020, .021, .023)); rubber = np.array((.0105, .0105, .011)); col = suede * (1 + .10 * cloud + .16 * soft)[..., None]; panel = np.clip(heel + toe + stay, 0, 1)[..., None]; col = col * (1 - panel) + dark * (1 + .10 * cloud + .14 * soft)[..., None] * panel
    t = tongue[..., None]; col = col * (1 - t) + np.array((.016, .016, .018)) * (1 + .2 * soft)[..., None] * t; q = r[..., None]; col = col * (1 - q) + rubber * (1 + .15 * cloud * .6)[..., None] * q; col = col * (1 - .75 * stitch[..., None]) + np.array((.085, .088, .092)) * .75 * stitch[..., None]
    dust = np.clip(.55 - up / .035 + .16 * cloud, 0, 1) * .16; col = col * (1 - dust[..., None]) + np.array((.30, .15, .085)) * dust[..., None]                                                      # red dirt, low down, from walking
    rough = .93 * (1 - r) + .55 * r; return np.clip(col, 0, 1), rough, high, girth, (F1 - F0)


def fit(joint, rig, sidename):
    """Places a shoe on a foot of the skeleton as it was built, and hands it to the foot and toe bones."""
    s = 1 if sidename == "l" else -1; ankle, ball = joint["foot_" + sidename][0], joint["ball_" + sidename][0]; d = ball - ankle; d.z = 0; d.normalize(); long = Vector((d.x, d.y, 0)); wide = Vector((-d.y, d.x, 0)) * (1 if s > 0 else -1); wide = -wide if wide.x * s < 0 else wide
    bm = build(); at = Vector((ankle.x, ankle.y, 0)); reach = (Vector((ball.x, ball.y, 0)) - at).length; bend = [0.] * len(bm.verts)
    for i, v in enumerate(bm.verts): v.index = i; t = min(1, max(0, (v.co.y - reach + .016) / .032)); bend[i] = t * t * (3 - 2 * t); v.co = at + wide * v.co.x + long * v.co.y + Vector((0, 0, v.co.z))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new("shoe_" + sidename); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new("shoe_" + sidename, me); bpy.context.scene.collection.objects.link(o)
    foot, toe = (o.vertex_groups.new(name=n + sidename) for n in ("foot_", "ball_"))
    for i, t in enumerate(bend): foot.add([i], 1 - t, "REPLACE"); toe.add([i], t, "REPLACE")
    o.parent = rig; o.modifiers.new("Armature", "ARMATURE").object = rig; return o
