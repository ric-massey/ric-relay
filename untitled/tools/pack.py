"""His BASE rig, packed: the container on his back and the harness he wears it by. The canopy is canopy.py.

  blender-launcher --background <walking.blend> --python untitled/tools/pack.py -- <out> still     once: a copy of him, dressed and standing still
  blender-launcher --background <out>/still.blend --python untitled/tools/pack.py -- <out> [save] [look, or names from VIEWS]   builds it, and draws it
  blender-launcher --background <walking.blend> --python untitled/tools/pack.py -- <out> walk       puts it on the walk

<walking.blend> is what person.py makes; it is only read. <out> gets pack.blend, pack.glb, the textures and pack.log.
RIG.md says what each part is, what it was measured against and what is not known. Metres; X is his left, -Y ahead of him, Z up."""
import bmesh, bpy, math, os, sys, time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import cordura
ARGS = sys.argv[sys.argv.index("--") + 1:]; OUT = os.path.abspath(ARGS[0]).replace("\\", "/"); BEGAN = time.time()
os.makedirs(OUT, exist_ok=True); sys.stdout = sys.stderr = open(OUT + "/pack.log", "w", buffering=1, encoding="utf8")
FRAME = 8                                                                # of the walk: his legs pass each other, so he is nearly standing
MID = -.012                                                              # his spine is this far off the middle in that frame
WEB = .0437                                                              # Type 8 webbing: 1 23/32 inches wide
FLYING = False                                                           # canopy.py sets this: the container open and empty, as it is once the canopy is out
BOTTOM = 1.000                                                           # the bottom of the container, at his waist
rng = np.random.default_rng(7)
lerp = lambda a, b, t: a + (b - a) * t
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
ease = lambda t: (lambda u: u * u * (3 - 2 * u))(np.clip(t, 0, 1))


def curve(P, n):
    """n points evenly along a smooth line through P (Catmull-Rom)."""
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]; t = np.linspace(0, 1, 40, endpoint=False)[:, None]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return even(np.vstack(out + [P[-1:]]), n)


def even(P, n): s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return np.stack([np.interp(np.linspace(0, s[-1], n), s, P[:, i]) for i in range(P.shape[1])], 1)


def blur(a, r, ax):
    if r <= 0: return a
    k = np.exp(-.5 * (np.arange(-3 * int(r) - 1, 3 * int(r) + 2) / r) ** 2); k /= k.sum(); p = len(k) // 2; b = np.concatenate([np.repeat(a.take([0], ax), p, ax), a, np.repeat(a.take([-1], ax), p, ax)], ax); return np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), ax, b)


def lumps(u, v, size, seed):
    """Smooth lumps about `size` across, near -1 to 1: cloth never lies perfectly even."""
    r = np.random.default_rng(seed); out = 0
    for _ in range(14): a = r.uniform(0, 2 * math.pi); k = 2 * math.pi / size * r.uniform(.6, 1.5); out = out + np.sin(k * (u * math.cos(a) + v * math.sin(a)) + r.uniform(0, 7))
    return out / 3.7


# --- meshes. Each part is points, faces, a place on its cloth for every corner, a material and what carries it
PARTS = {}; RINGS = {}; DOWN = {}                                       # DOWN: which way the foot of each big ring points, along the strap it is sewn into


class Part:
    def __init__(s, name, mat, carry): s.name, s.mat, s.carry, s.v, s.f, s.uv, s.open, s.n = name, mat, carry, [], [], [], [], 0; PARTS.setdefault(name + "|" + mat, []).append(s)
    def add(s, v, f, uv, opened=None): v = np.asarray(v, float).reshape(-1, 3); s.v.append(v); s.f.append(np.asarray(f) + s.n); s.uv.append(np.asarray(uv, float).reshape(-1, 2)); s.open.append(v if opened is None else np.asarray(opened, float).reshape(-1, 3)); s.n += len(v)


def quads(n, m, wrap=False):
    i, j = np.meshgrid(np.arange(n - 1), np.arange(m if wrap else m - 1), indexing="ij"); k = (j + 1) % m; return np.stack([i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j], -1).reshape(-1, 4)


def normals(P): a, b = np.gradient(P, axis=0), np.gradient(P, axis=1); return unit(np.cross(a, b))


def flat(P): return np.stack([np.cumsum(np.r_[0, np.linalg.norm(np.diff(P[:, P.shape[1] // 2], axis=0), axis=1)])[:, None].repeat(P.shape[1], 1), np.concatenate([np.zeros((len(P), 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1)], -1)[..., ::-1]


def sheet(part, P, N, thick, opened=None, uv=None):
    """A piece of cloth `thick` through: P is its underside and N points out of it."""
    n, m = P.shape[:2]; uv = flat(P) if uv is None else uv; f = quads(n, m); flip = np.sum(normals(P) * N) > 0; f = f if flip else f[:, ::-1]; Q = P + N * thick; oQ = oP = None
    if opened is not None: on = normals(opened) * (1 if flip else -1); oP, oQ = opened, opened + on * thick
    part.add(Q, f, uv, oQ); part.add(P, f[:, ::-1], uv, oP); ring = np.r_[np.arange(m), np.arange(1, n) * m + m - 1, (n - 1) * m + np.arange(m - 2, -1, -1), np.arange(n - 2, 0, -1) * m]
    k = len(ring); r = np.arange(k); s = (r + 1) % k; e = np.stack([r, s, s + k, r + k], 1); e = e[:, ::-1] if not flip else e; flatv = lambda A, B: np.vstack([A.reshape(-1, 3)[ring], B.reshape(-1, 3)[ring]])
    part.add(flatv(Q, P), e[:, ::-1], np.tile(uv.reshape(-1, 2)[ring], (2, 1)), None if opened is None else flatv(oQ, oP))


def frames(L, N, closed=False):
    """For a line with a way out of the cloth at each point: the way along it and the way across."""
    T = np.roll(L, -1, 0) - np.roll(L, 1, 0) if closed else np.gradient(L, axis=0); T = unit(T); N = unit(N - T * np.sum(N * T, 1, keepdims=True)); return T, N, np.cross(N, T)


def sweep(part, L, N, shape, closed=False, scale=1., opened=None, ends=True, across=1.):
    """Draws an outline (across, out) along a line. Webbing, tape, piping, cord and wire are all this."""
    S = np.asarray(shape, float); m = len(S)

    def put(L, N):
        T, N, B = frames(L, N, closed); w = np.broadcast_to(np.asarray(scale, float).reshape(-1, 1, 1), (len(L), 1, 1)); return L[:, None] + (B[:, None] * S[None, :, :1] + N[:, None] * S[None, :, 1:]) * w
    P = put(L, N); O = None if opened is None else put(*opened)
    if closed: P = np.concatenate([P, P[:1]]); O = None if O is None else np.concatenate([O, O[:1]])
    LL = np.vstack([L, L[:1]]) if closed else L; run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(LL, axis=0), axis=1))]; ring = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([S, S[:1]]), axis=0), axis=1))]
    P = np.concatenate([P, P[:, :1]], 1); O = None if O is None else np.concatenate([O, O[:, :1]], 1); uv = np.stack(np.broadcast_arrays(ring[None] * across, run[:, None]), -1); part.add(P, quads(len(P), m + 1), uv, O)
    if ends and not closed:
        for r, o in ((P[0, :-1], 0), (P[-1, :-1], -1)):
            f = [[i, (i + 1) % m, m] for i in range(m)]; f = f if o else [q[::-1] for q in f]; part.add(np.vstack([r, r.mean(0)]), [[a, b, c, c] for a, b, c in f], np.zeros((m + 1, 2)), None if O is None else np.vstack([O[o, :-1], O[o, :-1].mean(0)]))


def strip(w, t, crown=.0):
    """The cut end of a piece of webbing: flat, with rounded edges, lying on its line."""
    x = np.array([-.5, -.36, -.18, 0, .18, .36, .5]) * w; top = [(a, t + crown * (1 - (2 * a / w) ** 2)) for a in x[1:-1]]; r = t * .5; return [(x[0], r * .35)] + [(a, 0) for a in x[1:-1]] + [(x[-1], r * .35), (x[-1] + .0004, r), (x[-1], t - r * .35)] + top[::-1] + [(x[0], t - r * .35), (x[0] - .0004, r)]


circle = lambda r, n=10, flatten=1.: [(r * math.cos(a), r * flatten * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]


def stitches(L, N, carry, long=.0030, gap=.0011, thick=.00048, color="thread", opened=None):
    """Real thread: a row of little bars, each sunk at both ends."""
    n = max(2, int(np.linalg.norm(np.diff(L, axis=0), axis=1).sum() / (long + gap))); ends = [(L, N)] + ([opened] if opened else []); made = []
    for (l, nn) in ends:
        l2 = even(np.hstack([l, nn]), n * 4 + 1); p, q = l2[:, :3], unit(l2[:, 3:]); T, q, B = frames(p, q); i = np.arange(n) * 4 + 2; c, t, b, u = p[i], T[i], B[i], q[i]; h = long / 2
        made.append(np.stack([c - t * h - u * .0003, c - t * h * .5 - b * thick + u * .0001, c - t * h * .5 + u * thick, c - t * h * .5 + b * thick + u * .0001, c + t * h * .5 - b * thick + u * .0001, c + t * h * .5 + u * thick, c + t * h * .5 + b * thick + u * .0001, c + t * h - u * .0003], 1))
    k = np.array([[1, 2, 0, 0], [2, 3, 0, 0], [4, 5, 2, 1], [5, 6, 3, 2], [7, 5, 4, 4], [7, 6, 5, 5]]); f = (np.arange(n)[:, None, None] * 8 + k[None]).reshape(-1, 4); Part("stitches", color, carry).add(made[0], f, np.zeros((n * 8, 2)), made[1] if opened else None)


TAPE = [(.0068, .0006), (.0035, .0010), (0, .0010), (-.0011, .0005)]


def bind(name, L, N, thick, carry, inward, closed=False, mat="tape", opened=None, sew=True, width=1.):
    """Binding tape folded over a raw edge, as on every edge of a real one, with its row of stitches. L is the edge, on the underside."""
    s = [(a * width * inward, b + thick) for a, b in TAPE] + [(a * width * inward, -b) for a, b in TAPE[::-1]]; s = s if inward < 0 else s[::-1]; sweep(Part(name, mat, carry), L, N, s, closed, opened=opened)
    if sew:
        def row(L, N): T, N2, B = frames(L, N, closed); return L + B * .0048 * width * inward + N2 * (thick + .00085), N2
        r = row(L, N); stitches(r[0], r[1], carry, color="threadtape", opened=row(*opened) if opened else None)


# --- him
class Body:
    def __init__(s, names):
        V, F, n = [], [], 0; dg = bpy.context.evaluated_depsgraph_get()
        for name in names:
            e = bpy.data.objects[name].evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); v = np.empty(len(me.vertices) * 3, "f4"); me.vertices.foreach_get("co", v); t = np.empty(len(me.loop_triangles) * 3, "i4"); me.loop_triangles.foreach_get("vertices", t); W = np.array(e.matrix_world); v = v.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]; V.append(v); F.append(t.reshape(-1, 3) + n); n += len(v); e.to_mesh_clear()
        s.v = np.vstack(V); s.tree = BVHTree.FromPolygons(s.v.tolist(), np.vstack(F).tolist())

    def far(s, o, d, reach=.5):
        """The outermost cloth along a ray from inside him: his arms are not in the tree."""
        p = Vector(o) + Vector(d) * reach; h = s.tree.ray_cast(p, -Vector(d), reach); return reach - h[3] if h[0] else 0.


def torso(body):
    """How far his shirt and pants reach from the middle of him, all round and at every height. Straps go over this, smoothed, since they do not follow every fold."""
    A, Z = np.linspace(0, 2 * math.pi, 121)[:-1], np.linspace(.86, 1.46, 61); R = np.array([[body.far((MID, -.035, z), (math.cos(a), math.sin(a), 0), .30) for a in A] for z in Z]); R = np.where(R > .215, np.nan, R)
    for r in R: ok = ~np.isnan(r); r[~ok] = np.interp(np.flatnonzero(~ok), np.flatnonzero(ok), r[ok], period=len(A))
    R3 = blur(np.concatenate([R] * 3, 1), 2, 1); R = np.maximum(R, R3[:, 120:240]); R = blur(R, 1.5, 0); return A, Z, R


def bilinear(G, u, v):
    n, m = G.shape[:2]; u, v = np.clip(u, 0, n - 1.0001), np.clip(v, 0, m - 1.0001); i, j = u.astype(int), v.astype(int); a, b = (u - i)[..., None], (v - j)[..., None]; G = G if G.ndim == 3 else G[..., None]; r = (G[i, j] * (1 - a) + G[i + 1, j] * a) * (1 - b) + (G[i, j + 1] * (1 - a) + G[i + 1, j + 1] * a) * b; return r if r.shape[-1] > 1 else r[..., 0]


def strap(body, points, up, n=60, clear=.0016, tight=260, pull=None):
    """A strap pulled tight: it takes the shortest way from end to end that stays outside him, and lies flat on what it touches."""
    L = curve(points, n); a, b = L[0].copy(), L[-1].copy(); pin = {int(round(k * (n - 1))): np.array(p, float) for k, p in (pull or {}).items()}

    def out(p):
        q, m, _, d = body.tree.find_nearest(Vector(p)); q, m = np.array(q), np.array(m); return q, m, float(np.dot(p - q, m))
    for it in range(tight):
        L[1:-1] += .5 * ((L[:-2] + L[2:]) / 2 - L[1:-1])
        for k, p in pin.items(): L[k] = lerp(L[k], p, .5)
        if it % 3 == 0 or it > tight - 6:
            for i in range(1, n - 1):
                q, m, d = out(L[i])
                if d < clear and np.linalg.norm(L[i] - q) < .06: L[i] = L[i] + m * (clear - d)
    L[0], L[-1] = a, b; N = np.array([out(p)[1] for p in L]); N = unit(blur(N, 4, 0)); L = blur(L, 1.2, 0); L[0], L[-1] = a, b; return even(np.hstack([L, N]), n)


def web(name, LN, carry, w=WEB, t=.0026, mat="webbing", rows=True, scale=1.):
    L, N = LN[:, :3], unit(LN[:, 3:]); sweep(Part(name, mat, carry), L, N, strip(w, t), across=1 / w if mat == "webbing" else 1.)
    return L, N


def sewn(L, N, carry, a, b, w=WEB, t=.0026, kind="W"):
    """The zigzag that holds two pieces of webbing together: it is what carries him."""
    T, N, B = frames(L, N); n = len(L); at = lambda s, x: np.stack([np.interp(s * (n - 1), np.arange(n), (L + N * (t + .0002))[:, i]) + x * w * np.interp(s * (n - 1), np.arange(n), B[:, i]) for i in range(3)], 1); nn = lambda s: np.stack([np.interp(s * (n - 1), np.arange(n), N[:, i]) for i in range(3)], 1)
    box = [(a, -.38), (a, .38), (b, .38), (b, -.38), (a, -.38)]; zig = [(a, -.38), (b, -.19), (a, 0), (b, .19), (a, .38)] if kind == "W" else [(a, -.38), (b, .38), (b, -.38), (a, .38)]
    for path in (box, zig): p = even(np.array(path, float) * [[1 / max(b - a, 1e-6), 1]], 80) * [[b - a, 1]]; stitches(at(p[:, 0], p[:, 1]), nn(p[:, 0]), carry, .0034, .0009, .00058, "threadheavy")


def ring(name, c, out, along, r, wire, mat="steel", carry="torso", squash=1., wide=1.):
    a, b = unit(np.array(along, float)), None; out = unit(np.array(out, float)); a = unit(a - out * a.dot(out)); b = np.cross(out, a); q = np.linspace(0, 2 * math.pi, 41)[:-1, None]; sweep(Part(name, mat, carry), np.asarray(c) + (a * np.cos(q) * wide + b * np.sin(q)) * r, np.repeat(out[None], 40, 0), circle(wire, 10, squash), True)


def plate(name, c, out, up, carry="back"):
    """The big ring of a three-ring: not a hoop but one forged piece, a round hole in a plate that widens to a flat foot, where the harness is folded through it.
    Its shape and size are read off photographs of real ones against the webbing beside them (RIG.md, "The three rings")."""
    out = unit(np.array(out, float)); a = unit(np.array(up, float)); a = unit(a - out * a.dot(out)); b = np.cross(out, a); q = np.linspace(0, 2 * math.pi, 73)[:-1]; x, y = np.sin(q), np.cos(q); hole = .0170 * np.stack([x, y], 1)
    foot = np.array([(.0226, 0), (.0256, -.0225), (.0240, -.0255), (0, -.0255)]); edge = []                 # round over the top, then straight out to the foot's corners
    for u, v in zip(x, y):
        if v >= 0: edge.append((.0226 * u, .0226 * v)); continue
        d = np.array([abs(u), v]); best = 1.
        for p, w in zip(foot[:-1], foot[1:]):
            m = np.array([d, p - w]).T
            if abs(np.linalg.det(m)) < 1e-12: continue
            t, s = np.linalg.solve(m, p)
            if t > 0 and -1e-6 <= s <= 1 + 1e-6: best = min(best, t)
        edge.append((best * d[0] * (1 if u >= 0 else -1), best * d[1]))
    edge = blur(np.vstack([edge] * 3), 1.0, 0)[72:144]; prof = [(0, 0), (.07, .55), (.24, .90), (.50, 1), (.76, .90), (.93, .55), (1, 0), (.93, -.55), (.76, -.90), (.50, -1), (.24, -.90), (.07, -.55)]
    R = np.stack([np.asarray(c) + b * p[:, :1] + a * p[:, 1:] + out * .0029 * h for t, h in prof + prof[:1] for p in [lerp(hole, edge, t)]]); Part(name, "steel", carry).add(R, quads(len(R), 72, True), np.zeros((len(R) * 72, 2)))


def fold(name, bar, out, way, wire, w, end, n_end, carry, t=.0024, start=1., mat="webbing", stiff=.5):
    """Webbing folded round a ring or a bar, which is the only thing that holds either: it comes from behind the bar, round the side away from `way`, and
    down on to the strap at `end`. So metal goes behind cloth here and nowhere else."""
    out = unit(np.asarray(out, float)); d = np.asarray(way, float); d = unit(d - out * d.dot(out)); R = wire + .0003; a = np.radians(np.linspace(0, 180, 17))[:, None]; arc = bar + R * (-out * np.cos(a) - d * np.sin(a)); an = -out * np.cos(a) - d * np.sin(a)
    back = bar + d * np.linspace(.010, .001, 5)[:, None] - out * R; e, ne = np.asarray(end, float), unit(np.asarray(n_end, float)); q = np.linspace(0, 1, 18)[1:, None]; k = np.linalg.norm(e - arc[-1]) * stiff; te = unit((e - arc[-1]) - ne * np.dot(e - arc[-1], ne)); h = lambda u: (2 * u ** 3 - 3 * u ** 2 + 1) * arc[-1] + (u ** 3 - 2 * u ** 2 + u) * d * 2 * k + (3 * u ** 2 - 2 * u ** 3) * e + (u ** 3 - u ** 2) * te * 2 * k
    L = np.vstack([back, arc, h(q)]); N = np.vstack([np.repeat(-out[None], 5, 0), an, unit(out * (1 - q) + ne * q)]); m = len(L); run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; run /= run[-1]; wide = np.where(np.arange(m) < 22, start, lerp(start, 1, ease((run - run[21]) / (1 - run[21]))))
    T, N, B = frames(L, N); S = np.array(strip(1., t)); P = L[:, None] + B[:, None] * (S[None, :, :1] * w * wide[:, None, None]) + N[:, None] * S[None, :, 1:]; P = np.concatenate([P, P[:, :1]], 1); ring_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([S * [w, 1], S[:1] * [w, 1]]), axis=0), axis=1))]
    Part(name, mat, carry).add(P, quads(m, len(S) + 1), np.stack(np.broadcast_arrays(ring_[None] / (w if mat == "webbing" else 1), (run * np.linalg.norm(np.diff(L, axis=0), axis=1).sum())[:, None]), -1)); P = P[-1, :-1]; Part(name, mat, carry).add(np.vstack([P, P.mean(0)]), [[i, (i + 1) % len(P), len(P), len(P)] for i in range(len(P))], np.zeros((len(P) + 1, 2)))


def buckle(name, c, out, along, w, long, wire, carry, near, near_n, far, far_n):
    """A friction adapter: a bent steel frame with a knurled bar across it. The strap goes under the near side of the frame and folds over the bar, which bites
    it, and its loose end goes back the same way (`near`, on the `along` side). A fixed tab folds round the far side (`far`)."""
    out = unit(np.array(out, float)); a = unit(np.array(along, float)); a = unit(a - out * a.dot(out)); b = np.cross(out, a); k = 5; r = .0055; x, y = w / 2 + wire * 1.9, long / 2; P = []
    for sx, sy, q0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for q in (range(k) if sx * sy > 0 else range(k - 1, -1, -1)): q = math.radians(q * 90 / (k - 1)); P.append((sx * (x - r + r * math.cos(q)), sy * (y - r + r * math.sin(q))))
    P = np.array(P); P3 = np.asarray(c) + b * P[:, :1] + a * P[:, 1:]; sweep(Part(name, "steel", carry), P3, np.repeat(out[None], len(P), 0), [(p * 1.2, q * .8) for p, q in circle(wire, 10)], True); bar = wire * .8
    L = np.asarray(c) + b * np.linspace(-x, x, 24)[:, None]; sweep(Part(name, "knurl", carry), L, np.repeat(out[None], 24, 0), circle(bar, 12)); fold(name + " strap", np.asarray(c), out, a, bar, w, near, near_n, carry, stiff=.4); fold(name + " tab", np.asarray(c) - a * y, out, -a, wire * 1.2, w, far, far_n, carry, stiff=.4)


# --- the container
def container(body):
    """The outside of the packed container as a grid: b runs from under it, up its back and over its top (0 to 1); c is across: 0 the middle, 1 the
    piped corner, 2 the edge that lies on his back. Every flap is laid on this, so no layer ever cuts through another."""
    side = curve([(.000, 0), (-.006, .022), (-.004, .055), (.016, .086), (.060, .104), (.135, .113), (.235, .112), (.325, .096), (.395, .071), (.445, .046), (.476, .024), (.486, .004)], 221); z = BOTTOM + side[:, 0]
    zz = np.linspace(BOTTOM - .02, BOTTOM + .5, 60); yy = np.array([max(body.far((MID + x, -.03, v), (0, 1, 0)) for x in (-.07, -.035, 0, .035, .07)) - .03 for v in zz]); yy = blur(yy, 3, 0); hull = [max(yy[i], max(lerp(yy[a], yy[b], (i - a) / (b - a)) for a in range(0, i + 1, 3) for b in range(i + 1, 60, 3)) if i < 59 else yy[i]) for i in range(60)]
    base = np.interp(z, zz, blur(np.array(hull), 2, 0)) + .012; wide = np.interp(z - BOTTOM, [-.01, .03, .12, .28, .40, .49], [.146, .152, .156, .150, .138, .120]); c = np.linspace(-2, 2, 321); g = abs(c); G = np.zeros((221, 321, 3))
    for i in range(221):
        w, d = wide[i], side[i, 1] * (.16 if FLYING else 1); g1 = np.clip(g - 1, 0, 1); x = np.where(g <= 1, g * w, w - .006 * g1 + .007 * np.sin(np.pi * g1) * min(1, d / .06)); y = d * np.where(g <= 1, .70 + .30 * (1 - g ** 2.3), .70 * (1 - g1))
        G[i] = np.stack([MID + np.sign(c) * x, base[i] - .022 * (x / .155) ** 2 + y, np.full(321, z[i])], 1)
    G = blur(blur(G, 3.2, 1), 1.5, 0); u, v = np.meshgrid(np.cumsum(np.r_[0, np.linalg.norm(np.diff(side, axis=0), axis=1)]), c * .15, indexing="ij"); N = normals(G); N *= np.sign(np.sum(N * [0, 1, 0], -1).mean()); fade = np.clip(np.minimum(side[:, 1] / .05, 1), 0, 1)[:, None] * np.clip((2 - g) / .6, 0, 1)
    G += N * (fade * (.0030 * lumps(u, v, .15, 3) + .0015 * lumps(u, v, .055, 4) + .0006 * lumps(u * .5, v, .024, 11)))[..., None]; N = normals(G); N *= np.sign(np.sum(N * [0, 1, 0], -1).mean()); return G, N, side


class Skin:
    """Lays a flat piece on the container. `at(z, x)`: z above its bottom, x across from the middle, both in metres."""
    def __init__(s, G, N, side): s.G, s.N, s.side = G, N, side; k = int(np.argmax(side[:, 1] > .08)); s.up, s.idx = side[k:, 0], np.arange(k, 221); s.wide = np.interp(np.arange(221), np.arange(221), abs(G[:, 80, 0] - MID))
    def b(s, z): return np.interp(z, s.up, s.idx)
    def pt(s, b, c, off=0.): u, v = np.asarray(b, float), (np.asarray(c, float) + 2) * 80; n = unit(bilinear(s.N, u, v)); return bilinear(s.G, u, v) + n * np.asarray(off, float)[..., None], n
    def at(s, z, x, off=0.): b = s.b(z); return s.pt(b, np.asarray(x) / np.interp(b, np.arange(221), s.wide), off)


def shoulders(body, G):
    """The surface the shoulder covers lie on: the container's top running on over his shoulders and down his chest, by angle round the shoulder."""
    f = quads(*G.shape[:2]); tree = BVHTree.FromPolygons(G.reshape(-1, 3).tolist(), f.tolist()); Q = (-.045, 1.36); phi = np.radians(np.linspace(-20, 215, 236)); X = np.linspace(-.19, .19, 77); R = np.zeros((236, 77))
    for i, p in enumerate(phi):
        d = Vector((0, math.cos(p), math.sin(p)))
        for j, x in enumerate(X): o = Vector((MID + x, *Q)); h = tree.ray_cast(o + d * .5, -d, .5); R[i, j] = max(body.far(o, d) + .0135, .5 - h[3] + .0028 if h[0] else 0)
    S = blur(blur(R, 7, 0), 1.6, 1); more = blur(blur(np.maximum(R - S, 0), 5, 0), 1.6, 1); S = S + more * 1.3
    def at(ph, x, off=0.):
        u = (np.degrees(ph) + 20); v = (np.asarray(x) + .19) / .005; r = bilinear(S, u, v); e = .5; ru = (bilinear(S, u + e, v) - bilinear(S, u - e, v)) / math.radians(1); rx = (bilinear(S, u, v + e) - bilinear(S, u, v - e)) / .005; c, s = np.cos(ph), np.sin(ph)
        n = unit(np.stack([-rx, c + ru / r * s, s - ru / r * c], -1)); return np.stack([MID + np.asarray(x), Q[0] + r * c, Q[1] + r * s], -1) + n * np.asarray(off, float)[..., None], n
    return at


def puff(n, m, size, edge=.014, sides=(1, 1, 1, 1), seed=1, L=(.3, .1), pucker=.0011):
    """How cloth sits between its seams: held down at the edges, fuller in the middle, and drawn into small puckers where it is sewn."""
    t, s = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing="ij"); far = [d for d, k in ((t * L[0], sides[0]), ((1 - t) * L[0], sides[1]), (s * L[1], sides[2]), ((1 - s) * L[1], sides[3])) if k]; d = np.min(far, 0); h = size * (1 - np.exp(-d / edge)); ride = np.exp(-((d - .011) / .008) ** 2); return h + pucker * ride * (.6 + .9 * lumps(t * L[0], s * L[1], .020, seed) + .4 * lumps(t * L[0], s * L[1], .011, seed + 9)).clip(-.6, 2)


def curl(P, N, hinge, turn, radius):
    """Lifts a flap about its hinge edge (a column), rolling it over: how it looks held open."""
    m = P.shape[1]; o = P[:, hinge]; run = np.abs(np.cumsum(np.concatenate([np.zeros((len(P), 1)), np.linalg.norm(np.diff(P, axis=1), axis=2)], 1), 1)); run = abs(run - run[:, [hinge]]); T = unit(np.gradient(o, axis=0)); away = P[:, m - 1 if hinge == 0 else 0] - o; away = unit(away - T * np.sum(away * T, 1, keepdims=True)); up = N[:, hinge]; up = unit(up - T * np.sum(up * T, 1, keepdims=True) - away * np.sum(up * away, 1, keepdims=True))
    a = np.minimum(run / radius, turn); left = run - a * radius; x, y = radius * np.sin(a) + left * np.cos(a), radius * (1 - np.cos(a)) + left * np.sin(a); return o[:, None] + away[:, None] * x[..., None] + up[:, None] * y[..., None]


GAP = .0235                                                              # half the slot down the middle, where the pins are
PINS = (.284, .176)                                                      # how high the two pins sit


def lifted(P, N, hinge, turn, radius, rows=False, seed=1):
    """A flap let go: rolled back about its sewn edge (a column, or with `rows` a row), and a little rumpled."""
    if rows: A, B = lifted(P.transpose(1, 0, 2), N.transpose(1, 0, 2), hinge, turn, radius, False, seed); return A.transpose(1, 0, 2), B.transpose(1, 0, 2)
    P = blur(P, 7, 0); even_ = unit(blur(N.mean(1), 12, 0)); C = curl(P, np.repeat(even_[:, None], P.shape[1], 1), hinge, turn, radius); M = normals(C); M *= np.sign(np.sum(normals(P) * N)); far = np.linalg.norm(P - P[:, [hinge]], axis=2); u = flat(P); C = C + M * (.007 * ease(far / .06) * lumps(u[..., 0], u[..., 1], .10, seed))[..., None]; M = normals(C); return C, M * np.sign(np.sum(normals(P) * N))


def outside(G, N, side, over):
    """The container's own cloth: sides, flaps, pin cover, pouch and shoulder covers."""
    K = Skin(G, N, side); core = Part("container", "side", "back"); thin = G[::2, ::4]; core.add(thin, quads(*thin.shape[:2])[:, ::-1], np.stack(np.meshgrid(np.r_[0, np.cumsum(np.linalg.norm(np.diff(side, axis=0), axis=1))][::2], np.linspace(-.27, .27, 81), indexing="ij"), -1))
    zc = lambda x: .340 + .128 * ease((abs(x) - .02) / .085) ** .9                                      # the edge where the shoulder pieces part, a V down to the middle
    # flap underneath at the top, and the one at the bottom, seen between the side flaps
    n, m = 40, 41; t, s = np.meshgrid(np.linspace(0, 1, n), np.linspace(-1, 1, m), indexing="ij"); x = s * lerp(.034, .094, t ** .8); z = lerp(.322 - .012 * np.cos(s * 1.5), .470, t); P, nn = K.at(z, x, .0008 + .0012 * (1 - s ** 2) + .0022 * (1 - ease(t / .2)))
    if FLYING: P, nn = lifted(P, nn, n - 1, 1.5, .03, True, 3); grommet(P[2, m // 2] - nn[2, m // 2] * .0004, -nn[2, m // 2])
    sheet(Part("top flap", "side", "back"), P, nn, .0012); bind("top flap edge", P[0], nn[0], .0012, "back", 1)
    x = s * lerp(.128, .034, t); z = lerp(.045, .122 - .005 * s ** 2, t); P, nn = K.at(z, x, .0008 + .0012 * (1 - s ** 2) + .0022 * ease((t - .7) / .3))
    if FLYING: P, nn = lifted(P, nn, 0, 2.5, .016, True, 4)
    sheet(Part("bottom flap", "side", "back"), P, nn, .0012); bind("bottom flap edge", P[-1], nn[-1], .0012, "back", -1)
    for S in (1, -1):
        # the side flap: from the piped corner over to the slot. Its lower edge runs down to the corner, its top is sewn over the shoulder piece
        n, m = 90, 44; t, s = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing="ij"); bi, bo = lerp(K.b(.116), K.b(.332), t), lerp(K.b(.0) - 22, K.b(.262), t); c0 = GAP / np.interp(bi, np.arange(221), K.wide); b = lerp(bi, bo, s) + 7 * np.sin(np.pi * s) * (1 - t); c = lerp(c0, .985, s); lay = .0034
        h = puff(n, m, .0034, .02, (1, 1, 1, 1), 20 + S, (.27, .135)) + .0030 * ease((t - .78) / .2) + .0030 * (1 - ease(s / .22)); P, nn = K.pt(b, S * c, lay + h); w = -S
        if FLYING:
            P, nn = lifted(P, nn, m - 1, 2.0 + .25 * S, .03, False, 6 + S); sheet(Part("flap lining", "side", "back"), P - nn * .0006, nn, .0004)
            for z in PINS: j = int(np.interp(z, [.116, .332], [0, n - 1])); g = 4; grommet(P[j, g] - nn[j, g] * .0008, -nn[j, g])
            if S > 0: cover(K, P, nn)
        sheet(Part("side flap", "main", "back"), P, nn, .0012)
        bind("side flap lower edge", P[0], nn[0], .0012, "back", -w, mat="tape"); bind("side flap inner edge", P[:, 0], nn[:, 0], .0012, "back", w, mat="main", width=.6)
        for k in (3, 5): r = P[-k] + nn[-k] * .0014; stitches(r, nn[-k], "back", color="threadmain")
        r, q = K.pt(lerp(K.b(0) - 12, 206, np.linspace(0, 1, 160)), np.full(160, S * 1.0), .0042); piping = [r, q]
        # a piece along the outside of the flap edge
        for g in (1.045, 1.93): r1, q1 = K.pt(np.linspace(K.b(0) - 20, 200, 160), np.full(160, S * g), .0002); stitches(r1, q1, "back", color="threadside")
        # the shoulder piece: starts under the side flap, goes over his shoulder and down his chest, padded
        n, m = 150, 30; t, s = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing="ij"); deg = lambda z: math.degrees(math.atan2(z + BOTTOM - 1.36, .255)); pin = lerp(deg(.322), 183, t); pout = lerp(deg(.245), 183, t); q = np.radians(pin * (1 - s) + pout * s); f = t[:, :1]
        xi = np.interp(f, [0, .05, .16, .30, .42, .62, .85, 1], [.0245, .0265, .052, .076, .082, .084, .076, .070]); xo = np.interp(f, [0, .15, .30, .45, .62, .85, 1], [.146, .146, .150, .164, .172, .166, .156]); xi, xo = blur(xi, 5, 0), blur(xo, 5, 0); zr = np.clip(over(q[:, -1], np.full(n, S * .12))[0][:, 2] - BOTTOM, 0, .47); on_it = (ease((.46 - zr) / .10) * (q[:, 0] < 1.4))[:, None]; xo = lerp(xo, np.interp(K.b(zr), np.arange(221), K.wide)[:, None] * .985, on_it); xi_all = (q[:, 0], xi[:, 0]); x = lerp(xi, xo, s)
        h = puff(n, m, .0050, .013, (0, 1, 1, 1), 40 + S, (.52, .095)) + .0004 + .0070 * np.exp(-((np.degrees(q) - 172) / 13) ** 2) * np.sin(np.pi * s) ** .7 - .0070 * (1 - ease((t - .012) / .04)); P, nn = over(q, S * x, h); u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing="ij")
        ko = 66                                                        # behind this row it is the container's; ahead of it, a cover that opens off the riser
        flip = curl(P[ko:], nn[ko:], m - 1, 2.5, .016); part = ease((np.arange(n - ko) - 4) / 22)[:, None, None]; opened = P.copy(); opened[ko:] = P[ko:] * (1 - part) + flip * part; on = normals(opened); on *= np.sign(np.sum(normals(P) * nn)); uv = flat(P); cut = int(n * .74)
        for name, a, z, mat in (("shoulder piece", 0, cut + 1, "yoke"), ("riser cover", cut, n, "main")): sheet(Part(name, mat, "back"), P[a:z], nn[a:z], .0030, opened[a:z], uv[a:z])
        edge = lambda A: np.vstack([A[4:, 0], A[-1, 1:]]); e, en = edge(P), edge(nn); bind("cover edge", e, en, .0030, "back", -S, opened=(edge(opened), edge(on)))
        k = cut; seam = P[k] + nn[k] * .0033; stitches(seam, nn[k], "back", color="threadmain", opened=(opened[k] + on[k] * .0033, on[k])); sweep(Part("piping", "piping", "back"), P[cut] + nn[cut] * .0030, nn[cut], circle(.0014, 8), opened=(opened[cut] + on[cut] * .0030, on[cut]))
        j = 9; stop = int(np.argmin(np.linalg.norm(piping[0] - P[j, -1], axis=1))) - 3; line = np.vstack([piping[0][:stop], P[j:, -1] + nn[j:, -1] * .002]); ln = np.vstack([piping[1][:stop], nn[j:, -1]]); opl = np.vstack([piping[0][:stop], opened[j:, -1] + on[j:, -1] * .002]); r = even(np.hstack([line, ln, opl]), 300); sweep(Part("piping", "piping", "back"), blur(r[:, :3], 2.5, 0), unit(blur(r[:, 3:6], 2.5, 0)), circle(.0017, 8), opened=(blur(r[:, 6:], 2.5, 0), unit(blur(r[:, 3:6], 2.5, 0))))
        # the mudflap: the pad between all this and his chest
        t, s = np.meshgrid(np.linspace(0, 1, 60), np.linspace(0, 1, 16), indexing="ij"); q = np.radians(lerp(78, 199, t)); x = lerp(np.interp(t, [0, .3, .8, 1], [.086, .078, .066, .070]), np.interp(t, [0, .3, .8, 1], [.156, .176, .160, .140]), s); P2, n2 = over(q, S * x, -.0110); sheet(Part("mudflap", "side", "back"), P2, n2, .0040); r = np.vstack([P2[:, 0], P2[-1, 1:-1], P2[::-1, -1]]); rn = np.vstack([n2[:, 0], n2[-1, 1:-1], n2[::-1, -1]]); bind("mudflap edge", r, rn, .0040, "back", -S)
        if not FLYING: riser(over, S)
    # the black panel between the shoulder pieces, from the V up to a curved edge at the back of his neck
    t, s = np.meshgrid(np.linspace(0, 1, 60), np.linspace(-1, 1, 41), indexing="ij"); q = lerp(xi_all[0][8], math.radians(66), t) - math.radians(9) * (1 - s ** 2) * ease((t - .6) / .4); x = s * (np.interp(q, *xi_all) + .014); P, nn = over(q, x, -.0032 + .0012 * (1 - s ** 2) - .0036 * (1 - ease(t / .05))); sheet(Part("yoke panel", "side", "back"), P, nn, .0014); bind("yoke panel edge", P[-1], nn[-1], .0014, "back", -1)
    if FLYING: loops(K)
    else: pins(K); cover(K)
    pouch(K)
    # what lies on his back
    n, m = 70, 40; zz = np.linspace(.004, .474, n); t, s = np.meshgrid(zz, np.linspace(-1, 1, m), indexing="ij"); b = np.interp(zz, side[np.argmin(side[:, 0]):, 0], np.arange(np.argmin(side[:, 0]), 221)); L, R = K.pt(b, np.full(n, 2.))[0], K.pt(b, np.full(n, -2.))[0]; w = (L[:, 0] - R[:, 0]) / 2; x = s * w[:, None]; y = L[:, 1][:, None] + .022 * (w[:, None] / .155) ** 2 - .022 * (x / .155) ** 2; P = np.stack([MID + x, y, BOTTOM + t], -1); nn = np.zeros_like(P); nn[..., 1] = -1; chan = .0022 * np.exp(-((abs(x) - .045) / .006) ** 2) + .0022 * np.exp(-(((t + .06) % .14 - .07) / .006) ** 2)
    Q = P + nn * (.0095 - chan)[..., None]; sheet(Part("back pad", "pad", "back"), Q, -nn, .0095); r = np.vstack([P[:, 0], P[-1, 1:-1], P[::-1, -1], P[0, -2:0:-1]]); rn = np.zeros_like(r); rn[:, 1] = 1; bind("back pad edge", r - rn * .004, rn, .0055, "back", -1, True)
    return K


def riser(over, S, path=None, down=None):
    """Under the cover: the riser that will carry the canopy, its three rings, and the steering toggle stowed on it. Each ring goes through the one below and folds
    up over it: the big one on the harness, the middle one tied to the riser's end, the small one, and a cord loop from that to the grommet. They lie close, nearly half of each over
    the one below (Ric, 2026-12-30: "kinda far away from each other get an actual real good look"): 24 mm and 15 mm from middle to middle, off a photograph (RIG.md, "The three rings")."""
    q = np.radians(np.linspace(189, 40, 120)); x = S * np.interp(np.degrees(q), [40, 90, 150, 189], [.108, .126, .118, .112]); L, N = path if path else over(q, x, -.0062); run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; T = unit(np.gradient(L, axis=0)); B = np.cross(N, T)
    at = lambda d, h: np.array([np.interp(d, run, L[:, i]) for i in range(3)]) + h * nn(d); nn = lambda d: unit(np.array([np.interp(d, run, N[:, i]) for i in range(3)])); m = lambda d: int(np.argmin(abs(run - d))); c0, r1, w1, r2, w2 = .009, .0147, .0023, .0089, .0014
    big = c0 + .0150; top_ = None if path is None else m(.200) + 1; sweep(Part("riser", "webbing", "back"), L[m(big):top_], N[m(big):top_], strip(WEB, .0034), across=1 / WEB); (None if path is None else plate("three-ring", at(c0, .0040), nn(c0), -down))      # packed, harness() has already put it on the strap

    def lie(lo, hl, r, w, hh, wide, end):                                     # a ring lying from `lo` along the riser, hl high there and hh high at its far side, tied by its low side
        a, b = at(lo, hl), at(lo + 2 * r, hh); al = unit(b - a); o = nn(lo + r); o = unit(o - al * o.dot(al)); mid = (a + b) / 2; ring("three-ring", mid, o, al, r, w, carry="back"); g = np.radians(np.linspace(0, 285, 25))[:, None]; R = w + .0003; sweep(Part("ring tape", "tape", "back"), a + R * (-o * np.cos(g) - al * np.sin(g)), -o * np.cos(g) - al * np.sin(g), strip(wide, .0008)); P = curve([a - o * R, at(lo + .0035, lerp(hl - R, end, .7)), at(lo + .0070, end), at(lo + .0150, end)], 12); sweep(Part("ring tape", "tape", "back"), P, np.repeat(-o[None], 12, 0), strip(wide, .0008))      # and under the ring below, back to the riser
    lo1 = c0 + .0240 - r1; lie(lo1, .0112, r1, w1, .0074, .0165, .0008); lo2 = c0 + .0240 + .0150 - r2; lie(lo2, .0156, r2, w2, .0086, .0100, .0024); top = lo2 + 2 * r2; g = top + .0100
    loop = curve([at(top - .0085, .0038), at(top - .0050, .0095), at(top + .0004, .0116), at(top + .0055, .0092), at(g - .0008, .0066), at(g, .0030)], 30); X = np.cross(unit(np.gradient(loop, axis=0)), np.repeat(B[m(top)][None], 30, 0)); [sweep(Part("ring loop", "cord", "back"), loop + B[m(top)] * k, X, circle(.0013, 8)) for k in (-.0015, .0015)]; grommet(at(g, .0050), nn(g), .0045, "back")
    d = np.linspace(g + .0095, g + .042, 12); sweep(Part("ring cable", "cable", "back"), np.array([at(v, .0054) for v in d]), np.array([nn(v) for v in d]), circle(.0014, 8))
    for v in (g + .012, g + .038): j = np.linspace(-1, 1, 9)[:, None]; sweep(Part("cable keeper", "elastic", "back"), at(v, .0036) + B[m(v)] * j * .0060 + nn(v) * .0034 * (1 - j ** 4), np.repeat(nn(v)[None], 9, 0), strip(.006, .0008))
    if path: return
    i = np.arange(44, 88); sweep(Part("toggle", "handle", "back"), L[i] + N[i] * .0044, N[i], strip(.030, .0030), scale=np.interp(np.arange(44), [0, 4, 30, 43], [.86, 1, 1, .62])); stitches(L[i[3:-3]] + N[i[3:-3]] * .0076, N[i[3:-3]], "back", color="threadside")
    for k in (50, 78): j = np.arange(-6, 7); c = L[k] + B[k] * (j[:, None] * .0039) + N[k] * (.0080 - .004 * (abs(j[:, None]) / 6) ** 4); sweep(Part("toggle keeper", "elastic", "back"), c, np.repeat(N[k][None], 13, 0), strip(.011, .0012))
    i = np.arange(84, 112); sweep(Part("brake line", "cord", "back"), L[i] + N[i] * .0050 + B[i] * .004 * np.sin(np.arange(28) / 6)[:, None], N[i], circle(.0012, 6))


def grommet(c, out, r=.0062, carry="back"):
    out = unit(np.asarray(out, float)); a = unit(np.cross(out, [.3, .1, 1])); b = np.cross(out, a); q = np.linspace(0, 2 * math.pi, 33)[:-1, None]; d = a * np.cos(q) + b * np.sin(q); prof = [(r * .62, -.0008), (r * .64, .0008), (r * .80, .0018), (r * 1.15, .0016), (r * 1.55, .0005), (r * 1.6, -.0004)]
    P = np.stack([np.asarray(c) + d * u + out * v for u, v in prof]); Part("grommets", "steel", carry).add(P, quads(6, 32, True), np.zeros((6 * 32, 2)))
    P = np.vstack([np.asarray(c) + d * r * .64 - out * .0004, [np.asarray(c) - out * .0004]]); Part("grommets", "hole", carry).add(P, [[i, (i + 1) % 32, 32, 32] for i in range(32)], np.zeros((33, 2)))


def pins(K):
    """What keeps it shut: a loop up through each grommet with a curved steel pin through the loop. Each pin's eye is tied to the bridle, whose slack is tucked
    under the side flap, so nothing lies over a pin but the cover."""
    for i, z in enumerate(PINS):
        c, n = K.at(np.array(z), np.array(0.), .0012); up = unit(K.at(np.array(z + .01), np.array(0.), .0012)[0] - c); x = np.cross(up, n); sx = np.sign(x[0]); grommet(c, n); q = np.linspace(0, math.pi, 17)[:, None]; sweep(Part("closing loop", "cord", "back"), c + x * np.cos(q) * .0023 + n * (np.sin(q) * .0078 - .001), np.repeat(up[None], 17, 0), circle(.0008, 8))
        s = np.linspace(-1, 1, 33); L = K.at(z + s * .0150 - .004, (.0034 * s ** 2 - .0003) * sx, .0060 + .0002 * (1 - s ** 2))[0]; sweep(Part("pin", "steel", "back"), L, np.repeat(n[None], 33, 0), circle(.00118, 10), scale=np.interp(s, [-1, .8, 1], [1, 1, .45])); down = unit(L[0] - L[2]); eye = L[0] + down * .0050; ring("pin", eye, n, up, .0044, .0011, carry="back")
        ze = z - .004 - .0150 - .0050 - .0044; xe = eye[0] - MID; end, ne = K.at(np.array(ze - .014), np.array(xe), .0040); fold("pin tie", eye + down * .0044, n, end - eye, .0011, .0052, end, ne, "back", t=.0009, mat="tape")
        if i == 0: Z, X = curve([(ze - .004, 0), (ze - .022, .002), (ze - .042, .014), (ze - .056, .036)], 40).T
        else: Z, X = np.linspace(ze - .004, .100, 30), np.zeros(30)
        X = X + xe * (1 if i else (1 - ease(X / .014))); off = np.full(len(Z), .0024) if i == 0 else .0024 - .0050 * ease((.136 - Z) / .010); off = off - (.0014 * ease((X - .014) / .008) if i == 0 else 0); L, N = K.at(Z, X, off); sweep(Part("bridle", "webbing", "back"), L, N, strip(.0205, .0011), across=1 / .0205 / 1.6); e, m = K.at(np.full(12, ze - .011), xe + np.linspace(-.0075, .0075, 12), .0038); stitches(e, m, "back", color="threadheavy")


def loops(K):
    """What is left where the pins were: the two closing loops, slack, standing out of the empty container."""
    for z in PINS: c, n = K.at(np.array(z), np.array(0.), .001); L = curve([c + [-.002, 0, 0], c + n * .020 + [-.006, 0, -.004], c + n * .038 + [0, 0, -.014], c + n * .020 + [.006, 0, -.006], c + [.002, 0, 0]], 40); sweep(Part("closing loop", "cord", "back"), L, np.repeat([[0., 0, 1]], 40, 0), circle(.0009, 8))


def cover(K, flap=None, nf=None):
    """The flap that covers the pins: sewn along his left side flap, wider than the slot, with a stiffener in it. Closed, its free side and both ends are tucked
    under the flaps round it, so no edge shows. Lifted, it lies over on his left side flap: rounded corners, a taped rim, and the black tab that tucks in at the top."""
    if FLYING:                                                           # hanging loose from the edge of his left side flap
        n, m, r = len(flap), 24, .022; d = unit(flap[:, 1] - flap[:, 5]); q = np.linspace(0, 1, m)[None]; run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(flap[:, 1], axis=0), axis=1))]; e = np.minimum(run, run[-1] - run).clip(0, r); wide = (.067 - r + np.sqrt(np.clip(r * r - (r - e) ** 2, 0, None)))[:, None] * q; P = flap[:, 1][:, None] + d[:, None] * wide[..., None] - nf[:, 1][:, None] * (3.2 * wide ** 2 + .003 * lumps(wide, run[:, None] * np.ones_like(q), .07, 8) * q)[..., None]; nn = normals(P); nn *= np.sign(np.sum(nn * nf[:, [1]])); k = int(n * .82)
        for mat, a, b in (("yoke", 0, k + 1), ("side", k, n)): sheet(Part("pin cover", mat, "back"), P[a:b], nn[a:b], .0016)
        bind("pin cover edge", np.vstack([P[0], P[1:-1, -1], P[-1, ::-1]]), np.vstack([nn[0], nn[1:-1, -1], nn[-1, ::-1]]), .0016, "back", 1, width=.7); return
    n, m, r, lo, hi = 110, 34, .022, .103, .345; t, s = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing="ij"); z = lerp(lo, hi, t); d = np.minimum(z - lo, hi - z).clip(0, r); x = lerp(-.042 + r - np.sqrt(r * r - (r - d) ** 2), .025, s)
    dome = (1 - np.clip(abs(x) / .022, 0, 1) ** 3) * ease((z - .120) / .013) * ease((.309 - z) / .013); P, nn = K.at(z, x, .0014 - .0060 * ease((.117 - z) / .008) - .0100 * ease((z - .314) / .010) + .0106 * dome + .0004 * dome * lumps(z, x, .06, 5)); up = curl(K.at(z, x, .0014)[0], nn, m - 1, 2.95, .008); on = normals(up); on *= np.sign(np.sum(normals(P) * nn)); uv = flat(P); k = int(n * (.313 - lo) / (hi - lo))
    for mat, a, b in (("yoke", 0, k + 1), ("side", k, n)): sheet(Part("pin cover", mat, "back"), P[a:b], nn[a:b], .0016, up[a:b], uv[a:b])
    e = lambda A: np.vstack([A[-1, ::-1], A[1:-1, 0][::-1], A[0]]); bind("pin cover edge", e(P), e(nn), .0016, "back", 1, opened=(e(up), e(on)), width=.7)


def pouch(K):
    """The stretch pouch along the bottom with the pilot chute rolled up in it, and the handle he throws it by, at his right hand."""
    n, m = 34, 90; t, s = np.meshgrid(np.linspace(0, 1, n), np.linspace(-1, 1, m), indexing="ij"); b0, b1 = 13., float(K.b(.058)); c = s * .78; round_ = np.sqrt(np.clip(1 - np.clip((abs(s) - .55) / .45, 0, 1) ** 2, 0, 1)); fat = np.sin(np.pi * np.clip(t, 0, 1)) ** .62 * lerp(.30, 1, round_); mouth = np.exp(-((s + 1) / .10) ** 2); b = lerp(b0, b1, t)
    h = .0010 + (.0045 if FLYING else .0215) * fat * (1 + .10 * lumps(t * .1, s * .12, .07, 6)) + .0010 * np.sin(np.pi * t) * lumps(t * .03, s * .12, .016, 8) + .004 * mouth * np.sin(np.pi * t); P, nn = K.pt(b, c, h); sheet(Part("pouch", "stretch", "back"), P, nn, .0011); bind("pouch edge", P[-1], nn[-1], .0011, "back", -1); bind("pouch mouth", P[:, 0], nn[:, 0], .0011, "back", -1); bind("pouch edge", P[0], nn[0], .0011, "back", 1); bind("pouch end", P[:, -1], nn[:, -1], .0011, "back", 1)
    if FLYING: return
    # the end of the rolled chute in the mouth, and the handle
    q, r = np.meshgrid(np.linspace(0, 2 * math.pi, 25), np.linspace(0, 1, 9), indexing="ij"); o, no = K.pt(np.array((b0 + b1) / 2), np.array(-.78), .009); tb = unit(P[-1, 0] - P[0, 0]); out = unit(np.cross(tb, no)); out *= np.sign(np.dot(out, [-1, 0, 0])); wob = 1 + .10 * np.sin(q * 7 + 3 * r); E = o + (tb * (np.cos(q) * .031 * r * wob)[..., None] + no * (np.sin(q) * .0095 * r * wob)[..., None]) + out * (.005 * (1 - r ** 2) + .0012 * np.sin(q * 5) * r)[..., None]; Part("pilot chute", "nylon", "back").add(E, quads(25, 9), np.stack([q, r], -1) * .02)
    e0, e1 = (K.pt(np.array(lerp(b0, b1, k)), np.array(-.875), .0105)[0] for k in (.22, .92)); c = (e0 + e1) / 2; tb = unit(e1 - e0); w = np.linspace(-1, 1, 31)[:, None]; L = c + tb * w * .044; rad = np.sqrt(np.clip(1 - np.clip((abs(w[:, 0]) - .80) / .2, 0, 1) ** 2, .02, 1)); sweep(Part("handle", "handle", "back"), L, np.repeat(no[None], 31, 0), circle(.0115, 20), scale=rad)
    for v in (-.80, .80): k = np.linspace(0, 2 * math.pi, 41)[:-1, None]; stitches(c + tb * v * .044 + (no * np.cos(k) + out * np.sin(k)) * .0114, no * np.cos(k) + out * np.sin(k), "back", color="threadside")


# --- the harness
def pad(name, body, A, B, n, m, thick, carry, S, mat="side", clear=.003, size=.004, seed=1, sides=(1, 1, 1, 1)):
    """A wide padded piece between two lines, laid on him point by point."""
    A, B = even(A, n), even(B, n); s = np.linspace(0, 1, m)[None, :, None]; P = A[:, None] * (1 - s) + B[:, None] * s; N = np.zeros_like(P)
    for it in range(14):
        P[1:-1, 1:-1] = .5 * P[1:-1, 1:-1] + .125 * (P[:-2, 1:-1] + P[2:, 1:-1] + P[1:-1, :-2] + P[1:-1, 2:])
        for i in range(n):
            for j in range(m):
                q, w, _, _ = body.tree.find_nearest(Vector(P[i, j])); q, w = np.array(q), np.array(w); d = np.dot(P[i, j] - q, w); N[i, j] = w
                if d < clear or it == 13 and d < clear + .003: P[i, j] += w * (clear - d)
    N = unit(blur(blur(N, 3, 0), 2, 1)); P = blur(blur(P, 1.2, 0), .8, 1); long = np.linalg.norm(np.diff(P[:, m // 2], axis=0), axis=1).sum(), np.linalg.norm(np.diff(P[n // 2], axis=0), axis=1).sum(); P = P + N * puff(n, m, size, .012, sides, seed, long, .0008)[..., None]; sheet(Part(name, mat, carry), P, N, thick)
    r = np.vstack([P[:, 0], P[-1, 1:-1], P[::-1, -1], P[0, -2:0:-1]]); rn = np.vstack([N[:, 0], N[-1, 1:-1], N[::-1, -1], N[0, -2:0:-1]]); T, n2, across = frames(r, rn, True); mid = P[n // 2, m // 2]; inward = np.sign(np.sum(across * (P.mean((0, 1)) - r))); bind(name + " edge", r, rn, thick, carry, inward, True); return P, N


def harness(body, K, over):
    chest = 1.272; mlw = {}
    for S in (1, -1):
        hip = np.array((MID + S * .1840, -.052, .990)); q, w, _, _ = body.tree.find_nearest(Vector(hip)); w = unit(np.array(w) * [1, 1, 0]); hip = np.array(q) + w * .0165; r, wire = .0265, .0031
        c, cn = over(np.radians(np.array(189 - 3.2)), np.array(S * .112), -.0062); c = c + cn * .0040; RINGS[S] = (c, cn); low, ln = over(np.radians(np.array(197.)), np.array(S * .113), -.0062)
        LN = strap(body, [low, (MID + S * .128, -.178, chest - .01), (MID + S * .158, -.130, 1.12), hip - w * .0045 + [0, 0, .046]], None, 80, .0022); L, N = LN[:, :3], unit(LN[:, 3:]); N[:12] = unit(lerp(ln, N[:12], ease(np.arange(12) / 11)[:, None])); L = L + N * (.0100 * ease((np.arange(80) - 50) / 22))[:, None] * (np.arange(80) < 80)[:, None]
        d = np.linalg.norm(L - c, axis=1); a = int(np.argmax(d > .0225 + .0033 + .006)); L, N = L[a:], N[a:]; web("main lift web", np.hstack([L[6:], N[6:]]), "mlw"); n = len(L); mlw[S] = (L, N); d = unit(L[4] - c); d = unit(d - cn * d.dot(cn)); DOWN[S] = d; (None if FLYING else plate("three-ring", c, cn, -d)); fold("ring keeper", c + d * .0225, cn, d, .0033, WEB, L[9] + N[9] * .0028, N[9], "mlw", start=.94); sewn(L + N * .0028, N, "mlw", 4 / n, 9 / n, kind="X")
        # the wide lower band, from the container's corner round to his hip
        b = np.array([K.b(.074), K.b(.010) - 12]); e0, e1 = K.pt(b, np.full(2, S * 1.90))[0]; at_hip = hip - w * .012; tail = at_hip + [0, 0, .098], at_hip + [0, 0, .040]; mid = [(MID + S * .186, .020, 1.062), (MID + S * .188, .020, 1.004)]; A, B = (strap(body, [e, c_, t], None, 40, .0034)[:, :3] for e, c_, t in zip((e0, e1), mid, tail)); pad("lateral", body, A, B, 40, 12, .0026, "mlw", S, "side", .0030, .0012, 60 + S, (0, 0, 1, 1))
        side = strap(body, [(e0 + e1) / 2, (MID + S * .188, .020, 1.030), at_hip + [0, 0, .066]], None, 50, .0085); L2, N2 = web("lateral web", side, "mlw"); sewn(L2, N2, "mlw", .80, .97); sewn(L2, N2, "mlw", .03, .16, kind="X")
        # the hip ring, held by three folds: the lift web above it, and the two ends of the leg strap below
        ring("hip ring", hip, w, (0, 0, 1), r, wire, carry="hip"); j = n - 9; fold("hip fold", hip + [0, 0, r], w, (0, 0, 1), wire, WEB, L[j] + N[j] * .0028, N[j], "mlw", start=.74); sewn(L + N * .0028, N, "mlw", (j + 1) / n, (n - 2) / n, kind="X"); leg(body, hip, w, S, r, wire)
    # across his chest
    pick = lambda S: (lambda L, N, k: (L[k] + N[k] * .0032))(*mlw[S], int(np.argmin(abs(mlw[S][0][:, 2] - chest)))); a, b = pick(-1), pick(1); LN = strap(body, [a, (MID - .06, -.200, chest), (MID + .06, -.200, chest), b], None, 110, .0040); LN[:, 5] *= .2; L, N = LN[:, :3], unit(LN[:, 3:]); lift = .0030 * np.maximum(1 - ease(np.arange(110) / 24), 1 - ease((109 - np.arange(110)) / 16)); L = L + N * lift[:, None]
    ds = np.linalg.norm(np.diff(L, axis=0), axis=1).mean(); hold = 109 - int(round(.052 / ds)); half = int(round(.017 / ds)); near = hold - int(half * .62); web("chest strap", np.hstack([L[:hold - 1], N[:hold - 1]]), "chest"); far = hold + half + 3; web("chest strap", np.hstack([L[far - 1:], N[far - 1:]]), "chest"); T = unit(L[hold - 1] - L[hold + 1]); k = hold - half - int(round(.012 / ds)); buckle("chest buckle", L[hold] + N[hold] * .0094, N[hold], T, WEB, .034, .0030, "chest", L[k] + N[k] * .0030, N[k], L[far + 6] + N[far + 6] * .0028, N[far + 6])
    j = np.arange(k + 1, k - int(round(.085 / ds)), -1); web("chest strap end", np.hstack([L[j] + N[j] * .0029, N[j]]), "chest")
    for g in (hold - half - int(round(.015 / ds)), hold - half - int(round(.065 / ds))): keeper(L[g], N[g], unit(L[g - 1] - L[g + 1]), "chest", .0062)
    sewn(L[:20], N[:20], "chest", .10, .55, kind="X")
    # the hook knife on his left lift web: for cutting a line that has caught him
    m = [p for p in PARTS["main lift web|webbing"] if p.v[0][:, 0].mean() > MID][0].v[0].reshape(-1, len(strip(WEB, .0026)) + 1, 3); k = np.argmin(abs(m[:, 9, 2] - 1.185)); L = m[k - 9:k + 10, [8, 9, 10]].mean(1); N = unit(np.cross(np.gradient(L, axis=0), m[k - 9:k + 10, 6] - m[k - 9:k + 10, 1])); N *= np.sign(np.sum(N * (L - [MID, -.03, 0]) * [1, 1, 0])); L = even(L, 40); N = even(N, 40)
    sweep(Part("knife pouch", "side", "mlw"), L[8:], N[8:], [(-.0165, 0), (.0165, 0), (.0170, .003), (.0130, .0075), (0, .0088), (-.0130, .0075), (-.0170, .003)]); sweep(Part("knife", "handle", "mlw"), L[:14] + N[:14] * .0022, N[:14], [(-.0105, 0), (.0105, 0), (.0115, .002), (.0095, .0042), (-.0095, .0042), (-.0115, .002)], scale=np.interp(np.arange(14), [0, 2, 14], [.72, 1, 1])); bind("knife pouch edge", np.array([L[8] + np.cross(N[8], unit(L[9] - L[8])) * x + N[8] * .0060 for x in np.linspace(-.0150, .0150, 9)]), np.repeat(N[8][None], 9, 0), .0026, "mlw", 1, sew=False)


def keeper(c, n, along, carry, high): b = np.cross(n, along); w = WEB / 2 + .002; P = np.array([c + b * (w * x) + n * y for x, y in ((-1.02, -.001), (-1.06, high * .5), (-.95, high), (0, high + .0004), (.95, high), (1.06, high * .5), (1.02, -.001))]); P = curve(P, 21); sweep(Part("keeper", "elastic", carry), P, unit(P - (c - n * .02)), strip(.019, .0013))


def thigh(body, S):
    """The outside of one thigh and hip, by angle round the leg and by height, smoothed: 0 is straight out to his side, 90 behind him, 180 between his legs, 270 in front."""
    A, Z = np.linspace(0, 2 * math.pi, 73)[:-1], np.linspace(.74, 1.02, 57); X = MID + S * .098; R = np.zeros((57, 72))
    for i, z in enumerate(Z):
        o = Vector((X, -.030, z))
        for j, a in enumerate(A):
            d = Vector((S * math.cos(a), math.sin(a), 0)); most = .092 / -math.cos(a) if math.cos(a) < -.3 else .30; h = body.tree.ray_cast(o + d * min(most, .30), -d, .30); inner = math.cos(a) < -.3; R[i, j] = most if inner and (not h[0] or h[3] > most * .6) else most - h[3] if h[0] else np.nan      # where his thighs touch there is no outside to find
    for r in R: ok = ~np.isnan(r); r[~ok] = np.interp(np.flatnonzero(~ok), np.flatnonzero(ok), r[ok], period=72)
    W = blur(np.concatenate([R] * 3, 1), 3, 1); W = blur(np.maximum(W, W * .3 + np.concatenate([R] * 3, 1) * .7), 2.5, 1); W = blur(W, 3.5, 0)

    def at(P, off):
        """The place on him nearest a point, by angle and height, and the way out of him there."""
        d = np.asarray(P) - [X, -.030, 0]; a = np.degrees(np.arctan2(d[..., 1], d[..., 0] * S)) % 360; u, v = (d[..., 2] - .74) / .005, a / 5 + 72; r = bilinear(W, u, v); ra = (bilinear(W, u, v + .5) - bilinear(W, u, v - .5)) / math.radians(5); rz = (bilinear(W, u + .5, v) - bilinear(W, u - .5, v)) / .005; q = np.radians(a); c, sn = np.cos(q), np.sin(q)
        n = unit(np.stack([S * (c + ra / r * sn), sn - ra / r * c, -rz], -1)); return np.stack([X + S * r * c, -.030 + r * sn, d[..., 2]], -1) + n * np.asarray(off, float)[..., None], n
    return at


def leg(body, hip, w, S, r, wire):
    """Round the thigh: a wide pad behind and under him, and webbing up the front through a buckle."""
    on = thigh(body, S); carry = "leg_l" if S > 0 else "leg_r"
    path = curve([(a, z) for a, z in ((21, .938), (44, .902), (80, .856), (120, .822), (160, .796), (200, .793), (238, .812), (275, .856), (310, .905), (333, .940))], 200); q = np.radians(path[:, 0]); P = np.stack([MID + S * (.098 + .1 * np.cos(q)), -.030 + .1 * np.sin(q), path[:, 1]], 1); L, N = on(P, np.zeros(200)); k = even(np.hstack([L, N]), 200); L = blur(k[:, :3], 3, 0); N = unit(blur(k[:, 3:], 5, 0)); T, N, B = frames(L, N)

    def wide(name, a, z, m, half, off, thick, size, seed):
        s = np.linspace(-1, 1, m)[None, :, None]; Q = L[a:z, None] + B[a:z, None] * s * np.interp(np.linspace(0, 1, z - a), *half)[:, None, None]; P, n = on(Q, np.zeros(Q.shape[:2])); P = blur(blur(P, 2, 0), 1, 1); n = unit(blur(blur(n, 4, 0), 2, 1)); long = .5 * (z - a) / 100, .1; P = P + n * (off + puff(z - a, m, size, .014, (1, 1, 1, 1), seed, long, .0008))[..., None]; sheet(Part(name, "side", carry), P, n, thick); g = lambda A: np.vstack([A[:, 0], A[-1, 1:-1], A[::-1, -1], A[0, -2:0:-1]]); r, rn = g(P), g(n); _, _, x = frames(r, rn, True); bind(name + " edge", r, rn, thick, carry, np.sign(np.sum(x * (P.mean((0, 1)) - r))), True)
        for e in (2, m - 3): stitches(P[4:-4, e] + n[4:-4, e] * (thick + .0002), n[4:-4, e], carry, color="threadside")
    wide("leg pad", 3, 104, 22, ([0, .12, .35, .72, 1], [.026, .040, .058, .046, .028]), .0030, .0050, .0035, 80 + S); wide("leg pad front", 150, 197, 14, ([0, .25, .8, 1], [.030, .038, .034, .026]), .0030, .0040, .0022, 90 + S)
    lift = lambda a, z, o: np.hstack([L[a:z] + N[a:z] * np.broadcast_to(o, z - a)[:, None], N[a:z]]); i = np.arange(200); hold = 170; ds = np.linalg.norm(np.diff(L, axis=0), axis=1).mean(); half = int(round(.020 / ds)); up = np.interp(i, [0, 92, 104, 144, 150, 200], [.0122, .0122, .0044, .0044, .0100, .0100])      # how high the webbing rides: over the pads, and down on him between them
    web("leg strap", lift(2, hold - 1, up[2:hold - 1]), carry); far = hold + half + 3; web("leg strap", lift(far - 1, 198, up[far - 1:198]), carry)
    for k, z in ((20, 60), (62, 96)): sewn(*np.split(lift(k, z, .0122), 2, 1), carry, .02, .98, kind="X")
    on_ = lambda k, h=0.: L[k] + N[k] * (up[k] + h); k = hold - half - int(round(.012 / ds)); buckle("leg buckle", on_(hold, .0098), N[hold], -T[hold], WEB, .040, .0034, carry, on_(k, .0030), N[k], on_(far + 5, .0028), N[far + 5])
    j = np.arange(k + 1, k - int(round(.080 / ds)), -1); web("leg strap end", np.hstack([L[j] + N[j] * (up[j] + .0029)[:, None], N[j]]), carry); g = hold - half - int(round(.060 / ds)); keeper(on_(g), N[g], T[g], carry, .0062)
    for a, z in ((2, 14), (197, 189)): d = unit(on_(a) - hip); d = unit(d - w * d.dot(w)); fold("hip fold", hip + d * r, w, d, wire, WEB, on_(z, .0028), N[z], carry, start=.52); lo, hi = sorted((a, z)); sewn(*np.split(lift(lo, hi, up[lo:hi] + .0028), 2, 1), carry, .35, .85, kind="X")


# --- into Blender
def finish(look):
    """One object for each kind of part, so any of them can be hidden or changed, with `open` shapes on the flaps that open."""
    made = []; groups = {}
    for key, parts in PARTS.items(): groups.setdefault(parts[0].name if parts[0].name != "stitches" else "stitches", []).extend(parts)
    top = bpy.data.collections.new("rig"); bpy.context.scene.collection.children.link(top); total = [0, 0]
    for name, parts in groups.items():
        mats = sorted({p.mat for p in parts}); V = np.vstack([v for p in parts for v in p.v]); O = np.vstack([v for p in parts for v in p.open]); UV = np.vstack([u for p in parts for u in p.uv]); F, M, n = [], [], 0; carry = []
        for p in parts: f = np.vstack(p.f); F.append(f + n); M += [mats.index(p.mat)] * len(f); n += p.n; carry += [p.carry] * p.n
        F = np.vstack(F); faces = [tuple(f) if f[2] != f[3] else tuple(f[:3]) for f in F.tolist()]; me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], faces); me.polygons.foreach_set("material_index", M); me.polygons.foreach_set("use_smooth", [True] * len(faces)); uv = me.uv_layers.new(name="UVMap"); idx = np.empty(len(me.loops), "i4"); me.loops.foreach_get("vertex_index", idx); uv.data.foreach_set("uv", UV[idx].astype("f4").ravel())
        for m in mats: me.materials.append(look[m])
        c = me.color_attributes.new("wear", "BYTE_COLOR", "POINT"); c.data.foreach_set("color", np.vstack([cordura.wear(np.vstack(p.v), p.mat) for p in parts]).astype("f4").ravel()); me.update(); o = bpy.data.objects.new(name, me); top.objects.link(o)
        if np.abs(O - V).max() > 1e-5: o.shape_key_add(name="Basis"); k = o.shape_key_add(name="open"); k.data.foreach_set("co", O.astype("f4").ravel()); k.value = 0
        o["carry"] = ",".join(sorted(set(carry))); at = me.attributes.new("carry", "INT", "POINT"); at.data.foreach_set("value", [CARRY.index(q) for q in carry]); made.append(o); total[0] += len(V); total[1] += sum(len(f) - 2 for f in faces)
    print("MADE", len(made), "parts,", total[0], "points,", total[1], "triangles"); return made


CARRY = ["back", "torso", "mlw", "chest", "hip", "leg_l", "leg_r"]


def opened(v):
    for o in bpy.data.collections["rig"].objects:
        if o.data.shape_keys: o.data.shape_keys.key_blocks["open"].value = v


def press(clothes=None):
    """Presses his clothes in under the rig, as straps do, so no cloth comes through it. Never by more than 4 cm."""
    F, V, n = [], [], 0
    for o in bpy.data.collections["rig"].objects:
        if o.name.split(".")[0] in ("back pad", "mudflap", "leg pad", "leg pad front", "lateral", "main lift web", "chest strap", "leg strap"): e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh(); V += [tuple(e.matrix_world @ v.co) for v in m.vertices]; F += [tuple(i + n for i in p.vertices) for p in o.data.polygons]; n = len(V)
    tree = BVHTree.FromPolygons(V, F)
    for name in ("shirt", "pants"):
        me = (clothes[name] if clothes else bpy.data.objects[name]).data; n = len(me.vertices); v = np.empty(n * 3, "f4"); me.vertices.foreach_get("co", v); v = v.reshape(-1, 3).astype(float); h = n // 2; out = unit(v[:h] - v[h:]); k = 0       # the cloth has a thickness: its second half is the inside, point for point
        for i in range(h):
            d = Vector(out[i]); q = tree.ray_cast(Vector(v[i]) - d * .036, d, .0375)
            if q[0]: move = out[i] * (q[3] - .036 - .0015); v[i] += move; v[h + i] += move; k += 1
        me.vertices.foreach_set("co", v.astype("f4").ravel()); me.update(); print("PRESSED", name, k, "points")


def weights(V, carry):
    """Which bones carry each point. The container is one stiff thing on his upper back; the straps give between his chest, his hips and his thighs."""
    z = V[:, 2]; W = {b: np.zeros(len(V)) for b in ("spine_03", "pelvis", "thigh_l", "thigh_r")}; k = np.array([CARRY[c] for c in carry]); is_ = lambda *n: np.isin(k, n)
    m = is_("back", "torso", "chest"); W["spine_03"][m] = 1; m = is_("mlw"); t = ease((z - 1.0) / .22); W["spine_03"][m] = t[m]; W["pelvis"][m] = 1 - t[m]; m = is_("hip"); W["pelvis"][m] = 1
    for s in "lr": m = is_("leg_" + s); t = .80 * ease((.965 - z) / .13); W["thigh_" + s][m] = t[m]; W["pelvis"][m] = 1 - t[m]
    return W


def bind_to(rig):
    """Hangs it on his skeleton. It was made on him as he stands in one frame, so each point is first taken back to where it is in the skeleton's own rest pose."""
    bpy.context.view_layer.update(); w = rig.matrix_world; B = {b: np.array(w @ rig.pose.bones[b].matrix @ rig.data.bones[b].matrix_local.inverted() @ w.inverted()) for b in ("spine_03", "pelvis", "thigh_l", "thigh_r")}
    for o in bpy.data.collections["rig"].objects:
        me = o.data; n = len(me.vertices); v = np.empty(n * 3, "f4"); me.vertices.foreach_get("co", v); v = v.reshape(-1, 3).astype(float); c = np.empty(n, "i4"); me.attributes["carry"].data.foreach_get("value", c); W = weights(v, c); I = np.linalg.inv(sum(W[b][:, None, None] * B[b][None] for b in W)); back = lambda a: np.einsum("nij,nj->ni", I[:, :3, :3], a) + I[:, :3, 3]
        if me.shape_keys:
            for k in me.shape_keys.key_blocks: a = np.empty(n * 3, "f4"); k.data.foreach_get("co", a); k.data.foreach_set("co", back(a.reshape(-1, 3)).astype("f4").ravel())
        me.vertices.foreach_set("co", back(v).astype("f4").ravel())
        for b in W:
            if W[b].max() > 0:
                g = o.vertex_groups.new(name=b); q = np.round(W[b], 2)
                for u in np.unique(q[q > 0]): g.add(np.flatnonzero(q == u).tolist(), float(u), "REPLACE")
        o.parent = rig; o.modifiers.new("Armature", "ARMATURE").object = rig; me.update()


def export(rig, name, skip=()):
    """A copy to load elsewhere: the rig alone, on his skeleton, with `open` shapes. No thread: the stitches are only for pictures."""
    bpy.ops.object.select_all(action="DESELECT"); rig.select_set(True); act = rig.animation_data.action if rig.animation_data else None
    if act: rig.animation_data.action = None
    for o in bpy.data.collections["rig"].objects: o.select_set(o.name not in skip)
    bpy.ops.export_scene.gltf(filepath=f"{OUT}/{name}.glb", use_selection=True, export_format="GLB", export_image_format="WEBP", export_image_quality=82, export_animations=False, export_morph=True, export_morph_normal=False, export_skins=True, export_all_influences=False, export_rest_position_armature=True)
    if act: rig.animation_data.action = act
    print("EXPORTED", name, round(os.path.getsize(f"{OUT}/{name}.glb") / 1e6, 1), "MB")


def walk():
    """Builds it on him as he walks, exports it, and checks it on other frames of the walk."""
    sc = bpy.context.scene; sc.frame_set(FRAME); rig = bpy.data.objects["guy"]; build(); dg = bpy.context.evaluated_depsgraph_get(); get = lambda o: (lambda e, m: np.array([m[0] @ v.co for v in m[1].vertices]))(None, (lambda e: (e.matrix_world, e.to_mesh()))(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))); test = [bpy.data.objects[n] for n in ("container", "leg pad", "main lift web")]; before = [get(o) for o in test]; bind_to(rig); bpy.context.view_layer.update(); print("BOUND moved by", [round(1000 * float(np.abs(get(o) - b).max()), 2) for o, b in zip(test, before)], "mm in the frame it was made in"); print("bound", round(time.time() - BEGAN), "s")
    export(rig, "pack", ("stitches",)); print("exported", round(time.time() - BEGAN), "s")
    if "save" in ARGS: bpy.ops.wm.save_as_mainfile(filepath=OUT + "/pack.blend", copy=True)
    todo = [int(a[1:]) for a in ARGS if a[0] == "f" and a[1:].isdigit()]
    if todo: studio(); bpy.data.objects["Plane"].hide_render = True
    for f in todo:
        sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get(); made = []
        for n in ("shirt", "pants"): o = bpy.data.objects[n]; me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); me.transform(o.matrix_world); o.hide_render = True; c = bpy.data.objects.new(n + " now", me); sc.collection.objects.link(c); made.append(c)
        press({"shirt": made[0], "pants": made[1]}); shot(f"walk{f:02d}b", *VIEWS["threequarter"]); shot(f"walk{f:02d}f", *VIEWS["frontleft"])
        for c in made: bpy.data.objects.remove(c)


HARD = {"pin": "back", "closing loop": "back", "grommets": "back", "three-ring": "back", "ring loop": "back", "ring cable": "back", "hip ring": "hip", "chest buckle": "chest", "leg buckle": "leg"}      # a fold round a ring or bar covers it on purpose, and is counted apart
MAY = {"pin cover", "pin cover edge", "riser cover", "shoulder piece", "cover edge", "piping", "stitches"}
HOLDS = {"pin tie", "ring tape", "ring keeper", "hip fold", "chest buckle strap", "chest buckle tab", "leg buckle strap", "leg buckle tab"}      # these are meant to lie over it


def sunk():
    """How much of each piece of metal and cord lies under cloth that should be beneath it. Looks straight out from every point of it."""
    V, F, who, n = [], [], [], 0
    for o in bpy.data.collections["rig"].objects:
        if o.name in MAY or o.name in HARD: continue
        k = [tuple(v.co) for v in o.data.vertices]; V += k; q = [tuple(i + n for i in p.vertices) for p in o.data.polygons]; F += q; who += [o.name] * len(q); n += len(k)
    tree = BVHTree.FromPolygons(V, F); out = {}
    for name in HARD:
        for i, p in enumerate(PARTS.get(name + "|steel", []) + PARTS.get(name + "|cord", []) + PARTS.get(name + "|cable", []) + PARTS.get(name + "|knurl", [])):
            v = np.vstack(p.v); mid = v.mean(0); q, m, _, _ = tree.find_nearest(Vector(mid)); a = v[:, :] - mid; w = np.linalg.svd(a[::3], full_matrices=False)[2][2]; away = np.array([0, 1, 0]) if p.carry == "back" and mid[1] > .1 else unit(mid - [MID, -.03, mid[2]]); w = w * np.sign(np.dot(w, away)); w = w if abs(np.dot(w, away)) > .5 else away; by = {}; deep = 0
            for x in v:
                h = tree.ray_cast(Vector(x) + Vector(w) * 1e-5, Vector(w), .012)
                if h[0]: by[who[h[2]]] = by.get(who[h[2]], 0) + 1; deep = max(deep, 0 if who[h[2]] in HOLDS else h[3])
            t = sum(c for k, c in by.items() if k not in HOLDS); print(f"SUNK {name} {i} at {np.round(mid, 2)}: {100 * t / len(v):.0f}%, up to {1000 * deep:.1f} mm", {k: round(100 * c / len(v)) for k, c in by.items()} if by else "")

    k = [p for q in ("yoke", "side") for p in PARTS["pin cover|" + q]]; V, F, n = [], [], 0
    for p in k:
        V += [tuple(a) for a in np.vstack(p.v)]; F += [tuple(int(i) + n for i in q) for f in p.f for q in f]; n = len(V)
    lid = BVHTree.FromPolygons(V, F)
    for name in ("pin|steel", "closing loop|cord"):
        for i, p in enumerate(PARTS[name]): v = np.vstack(p.v); h = [lid.ray_cast(Vector(x), Vector((0, 1, 0)), .03) for x in v]; got = [a[3] for a in h if a[0]]; print(f"COVERED {name} {i}: {100 * len(got) / len(v):.0f}% by the flap, {1000 * min(got, default=0):.1f} mm clear")


def studio():
    sc = bpy.context.scene; sc.render.engine = "BLENDER_EEVEE"; sc.eevee.taa_render_samples = 32 if "fine" in ARGS else 8; sc.view_settings.look = "AgX - Medium High Contrast"; w = bpy.data.worlds.new("studio"); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.62, .68, .76, 1); bg.inputs[1].default_value = .35
    for loc, e, size, col in (((-2.2, 2.6, 3.2), 150, 1.4, (1, .95, .88)), ((2.8, 1.6, 1.8), 45, 2, (.8, .9, 1)), ((1.6, -3, 2.6), 130, 1.4, (1, .95, .88)), ((-2.6, -1.6, 1.4), 40, 2, (.8, .9, 1))): l = bpy.data.lights.new("lamp", "AREA"); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new("lamp", l); o.location = loc; o.rotation_euler = (Vector((0, 0, 1.1)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o)
    c = bpy.data.objects.new("eye", bpy.data.cameras.new("eye")); sc.collection.objects.link(c); sc.camera = c


def shot(name, look, off, lens=70, x=800, y=1000): sc = bpy.context.scene; c = sc.camera; look = Vector(look); c.location = look + Vector(off); c.rotation_euler = (-Vector(off)).to_track_quat("-Z", "Y").to_euler(); c.data.lens = lens; c.data.clip_start = .02; sc.render.resolution_x, sc.render.resolution_y = x, y; sc.render.resolution_percentage = 150 if "fine" in ARGS else 80; sc.render.filepath = f"{OUT}/{name}.png"; bpy.ops.render.render(write_still=True); print("drew", name, round(time.time() - BEGAN), "s")


VIEWS = {"back": ((MID, 0, 1.16), (-.25, 3.0, .15), 95), "threequarter": ((0, 0, 1.16), (-2.0, 2.2, .35), 95), "side": ((0, .02, 1.12), (-3.0, .15, .1), 95), "front": ((0, 0, 1.14), (.35, -3.0, .15), 95), "frontleft": ((0, 0, 1.12), (1.9, -2.3, .3), 95),
         "pinhigh": ((MID, .22, 1.285), (-.06, .30, .06), 90), "pinlow": ((MID, .23, 1.143), (-.06, .30, .04), 90), "rings": ((.105, -.20, 1.375), (.10, -.36, .10), 75), "hipring": ((-.21, -.05, .985), (-.40, -.10, .06), 75), "legbuckle": ((-.165, -.13, .885), (-.18, -.42, .10), 75), "chestbuckle": ((.075, -.20, 1.272), (.08, -.36, .08), 75),
         "slot": ((MID, .2, 1.22), (-.25, .75, .12), 70), "pouch": ((MID - .05, .15, 1.03), (-.45, .7, .0), 70), "shoulder": ((.10, -.12, 1.36), (.25, -.75, .2), 70), "legsback": ((0, 0, .90), (-.5, 1.3, .1), 60), "legsfront": ((0, 0, .92), (.4, -1.3, .1), 60), "hip": ((-.17, -.02, .93), (-1.1, .25, .1), 60)}


def still():
    """Him in one frame of his walk, as plain meshes: quick to open, and nothing in it moves."""
    sc = bpy.context.scene; sc.frame_set(FRAME); dg = bpy.context.evaluated_depsgraph_get(); keep = []
    for o in [o for o in bpy.data.objects if o.type == "MESH" and o.name != "Plane"]: me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); me.transform(o.matrix_world); keep.append((o.name, me))
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for n, me in keep: sc.collection.objects.link(bpy.data.objects.new(n, me))
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    bpy.ops.outliner.orphans_purge(do_recursive=True); bpy.ops.wm.save_as_mainfile(filepath=OUT + "/still.blend", copy=True)


def build():
    body = Body(["shirt", "pants"]); print("read him", round(time.time() - BEGAN), "s"); G, N, side = container(body); over = shoulders(body, G); print("container", round(time.time() - BEGAN), "s"); K = outside(G, N, side, over); print("outside", round(time.time() - BEGAN), "s"); harness(body, K, over); print("harness", round(time.time() - BEGAN), "s")
    w = G[:, 80:241, 0].max() - G[:, 80:241, 0].min(); print(f"SIZE container {100 * (side[:, 0].max() - side[:, 0].min()):.1f} cm tall, {100 * w:.1f} wide, {100 * side[:, 1].max():.1f} deep and {1000 * float(np.trapezoid(side[:, 1], side[:, 0])) * w * .88:.1f} litres"); return finish(cordura.looks(OUT))


if __name__ == "__main__":
    try:
        if "still" in ARGS: still()
        elif "walk" in ARGS: walk()
        else:
            build(); sunk(); press(); print("built", round(time.time() - BEGAN), "s")
            if "save" in ARGS: bpy.ops.wm.save_as_mainfile(filepath=OUT + "/pack.blend", copy=True)
            want = [a for a in ARGS[1:] if a.replace("open:", "") in VIEWS] or (list(VIEWS) if "look" in ARGS else [])
            if want: studio()
            for v in want: opened(1. if v.startswith("open:") else 0.); a, b, l = VIEWS[v.replace("open:", "")]; shot(v.replace(":", "_"), a, b, l)
        print("done")
    except Exception:
        import traceback; traceback.print_exc(); print("Error")
