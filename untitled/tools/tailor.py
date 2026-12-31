"""How his clothes are cut, and how they are put on. clothes.py has the parts this uses; person.py calls `dress`."""
import bmesh, bpy, math, struct
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import convex_hull_2d, delaunay_2d_cdt
from clothes import CUFF, WAIST, axis, form, play, smooth, weigh

TAU = 2 * math.pi


def spline(P, rows, j):
    """Points between the points of a net, smoothly. `P` is rows x columns x 3, closed across. `rows(k)` is how far up column k each place is; past the
    end the column simply goes on."""
    n, m = P.shape[:2]; b = np.floor(j).astype(int); u = (j - b)[:, None]; w = lambda t: (-.5 * t + t * t - .5 * t ** 3, 1 - 2.5 * t * t + 1.5 * t ** 3, .5 * t + 2 * t * t - 1.5 * t ** 3, -.5 * t * t + .5 * t ** 3); out = 0
    for y, q in zip(w(u), (-1, 0, 1, 2)):
        k = (b + q) % m; i = rows(k); c = np.clip(i, 0, n - 1); a = np.minimum(c.astype(int), n - 2); t = (c - a)[:, None]; g = sum(x * P[np.clip(a + p, 0, n - 1), k] for x, p in zip(w(t), (-1, 0, 1, 2)))
        g = g + np.maximum(i - (n - 1), 0)[:, None] * (P[n - 1, k] - P[n - 2, k]) + np.minimum(i, 0)[:, None] * (P[1, k] - P[0, k]); out = out + y * g
    return out


def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


class Pants:
    """Each leg is a net: columns run up from the hem, to the waistband on the outside and to the middle seam on the inside, so both halves meet
    point for point. A place on a leg is (turn, height): turn 0 is the side seam, + is forward, .5 the inseam."""
    COLS, ROWS = 84, 128

    def __init__(self, me, joint):
        shape = form(me, joint); self.joint = joint

        def middle(z): c = axis(joint, min(z, .90)); t = smooth(.80, .97, z); return Vector((c.x * (1 - t) + .072 * t, c.y * (1 - t) - .010 * t, z))

        def on(a, z):
            if z < .15: return on(a, .15) + middle(z) - middle(.15)         # straight down from here: his heel and instep are the shoe's business
            c = middle(z); d = Vector((math.cos(TAU * a), -math.sin(TAU * a), 0)); q = shape.ray_cast(c, d, .4)[0]
            return q if q is not None else c + d * .1
        inner = lambda a, z: on(a, z).x < 0

        def top(a):
            if not inner(a, WAIST): return WAIST
            lo, hi = .60, WAIST
            for _ in range(18): m = (lo + hi) / 2; lo, hi = (lo, m) if inner(a, m) else (m, hi)
            return lo
        A = np.arange(self.COLS) / self.COLS - .5
        knots = [(0, -.5), (self.COLS // 2, 0.), (self.COLS, .5)]
        for sign in (1, -1):                                             # a column has to reach the very corner where the middle seam meets the waist
            lo, hi = .02 * sign, .49 * sign
            for _ in range(24): m = (lo + hi) / 2; lo, hi = (lo, m) if inner(m, WAIST) else (m, hi)
            knots.append((int(np.argmin(abs(A - lo))), lo))
        A = np.interp(np.arange(self.COLS), *zip(*sorted(knots)))                # evenly spaced up to it: one column moved by itself kinked every seam that crossed it
        self.A = A; self.top = np.array([top(a) for a in A]); T = np.linspace(0, 1, self.ROWS); self.Z = CUFF + T[:, None] * (self.top - CUFF)[None]
        P = np.array([[on(a, z) for a, z in zip(A, row)] for row in self.Z]); mid = self.top < WAIST - 1e-4
        for _ in range(6):                                               # the ray's little stumbles, not the shape
            Q = P.copy(); Q[1:-1] = (P[1:-1] * 2 + P[:-2] + P[2:]) / 4; L = [np.roll(Q, d, 1) for d in (1, -1)]; same = [np.exp(-((np.roll(self.top, d) - self.top) / .006) ** 2)[None, :, None] for d in (1, -1)]; Q = Q + sum(k * (q - Q) for k, q in zip(same, L)) / 4; Q[-1] = P[-1]; Q[0, :, 2] = CUFF; P = Q
        ends = [k for k in range(self.COLS) if abs(A[k]) > .02 and not mid[k] and (mid[(k + 1) % self.COLS] or mid[k - 1])]; self.mid = mid.copy()
        for k in ends: self.mid[k] = True
        P[-1, self.mid, 0] = 0; self.leg = P; n = self.ROWS * self.COLS; idx = np.arange(n).reshape(self.ROWS, self.COLS); other = idx + n; seam = idx[-1][self.mid]
        far = np.arange(2 * n); far[other[-1][self.mid]] = seam; use = np.unique(far); small = np.full(2 * n, -1); small[use] = np.arange(len(use)); self.where = small[far].reshape(2, self.ROWS, self.COLS)      # leg, row, column -> point of the cloth
        both = np.concatenate([P.reshape(-1, 3), P.reshape(-1, 3) * (-1, 1, 1)]); self.points = both[use]; F = []
        for s in (0, 1):
            w = self.where[s]
            for i in range(self.ROWS - 1):
                for k in range(self.COLS): q = (w[i, k], w[i, (k + 1) % self.COLS], w[i + 1, (k + 1) % self.COLS], w[i + 1, k]); F.append(q[::-1] if s == 0 else q)
        self.faces = [tuple(int(x) for x in f) for f in F]; R = self.points.copy(); z = R[:, 2]; R[:, 2] = np.where(z < .80, .80 - (.80 - z) * 1.045, z); self.rest = R      # cut 3 cm long in the leg, so that it breaks over the shoe and creases at the knee
        self.around = np.array([np.linalg.norm(np.diff(np.vstack([r, r[:1]]), axis=0), axis=1).sum() for r in P]); self.grid = self.chart()

    def doubled(self):
        """1 where the cloth is folded double or more: hems and waistband."""
        z = self.points[:, 2]; return ((z < CUFF + .022) | (z > WAIST - .042)) * 1.

    def measure(self):
        g = lambda z: round(100 * float(np.interp(z, self.Z[:, self.COLS // 2], self.around)), 1); return dict(hem=g(CUFF), calf=g(.32), knee=g(.52), thigh=g(.74))

    def chart(self):
        """Distance round a leg from the side seam, over the cloth, for a grid of heights and turns."""
        a, z = np.linspace(-.5, .5, 169), np.linspace(CUFF, WAIST, 97); G, H = np.meshgrid(a, z); p = self.at(self.points, 0, G.ravel(), H.ravel())[0].reshape(97, 169, 3); s = np.zeros((97, 169)); s[:, 1:] = np.cumsum(np.maximum(np.linalg.norm(np.diff(p, axis=1), axis=2), 1e-5), axis=1); return a, z, s - s[:, 84:85]

    def across(self, a, z):
        """Metres round from the side seam (forward is +) at a turn and a height, from arrays of any shape."""
        A, H, s = self.grid; a, z = np.broadcast_arrays(np.asarray(a, float), np.asarray(z, float)); i = np.clip((z - H[0]) / (H[1] - H[0]), 0, 95.999); j = np.clip((a + .5) * 168, 0, 167.999); m, n = i.astype(int), j.astype(int); u, v = i - m, j - n; return (s[m, n] * (1 - u) + s[m + 1, n] * u) * (1 - v) + (s[m, n + 1] * (1 - u) + s[m + 1, n + 1] * u) * v

    def turn(self, d, z):
        """The other way: metres round to turns. A little past the inside seam is fine."""
        lo, hi = np.full(np.shape(d), -.5), np.full(np.shape(d), .5); d = np.asarray(d, float); over = np.where(d > 0, np.maximum(d - self.across(.5, z), 0), np.minimum(d - self.across(-.5, z), 0))
        for _ in range(26): m = (lo + hi) / 2; up = self.across(m, z) < d; lo, hi = np.where(up, m, lo), np.where(up, hi, m)
        return (lo + hi) / 2 + over / .45

    def at(self, cloth, leg, a, z):
        """Where places on a leg are, and which way is out, with the cloth's points at `cloth`."""
        G = cloth[self.where[leg]]; a = np.asarray(a, float); z = np.asarray(z, float)

        def pos(a, z): b = (a + .5) % 1 - .5; j = np.interp(b, np.append(self.A, self.A[0] + 1), np.arange(self.COLS + 1.)); return spline(G, lambda k: (z - CUFF) / (self.top[k] - CUFF) * (self.ROWS - 1), j)
        p = pos(a, z); e = .004; n = unit(np.cross(pos(a + e, z) - pos(a - e, z), pos(a, np.minimum(z + e, WAIST)) - pos(a, np.maximum(z - e, CUFF)))); return p, n * (-1 if leg == 0 else 1)


class Tee:
    """A men's medium, cut a little roomy, laid flat, in metres from the high point of the shoulder. His chest is 102 cm round and the shirt 106: at 100
    it was smaller than he is, and at 34 cm a sleeve rode up his arm in a crumple. A front and a back that share their seams."""
    CHEST, LONG, NECK, DROP, BACK, SHOULDER, SLOPE = .265, .720, .083, .088, .022, .222, .046
    ANGLE, SLEEVE, OPEN, ARMPIT, STEP = 37, .215, .192, -.258, .0078

    def find(self, f, X, Y):
        """Which three points of the cloth a place on the pattern lies between, and how much of each. A little past an edge is fine."""
        tri = np.zeros((len(X), 3), int); w = np.zeros((len(X), 3)); T = np.array(self.faces)
        for side in (0, 1):
            t = T[((self.side[T] == side) | (self.side[T] == 2)).all(1) & (self.front == (side == 0))]; tree = BVHTree.FromPolygons([Vector((x, y, 0)) for x, y in self.flat], [tuple(int(i) for i in q) for q in t]); at = np.flatnonzero(f == side)
            if len(at): tri[at] = t[[tree.find_nearest(Vector((X[i], Y[i], 0)))[2] for i in at]]
        a, b, c = (self.flat[tri[:, k]] for k in range(3)); p = np.column_stack([X, Y]); cross = lambda u, v: u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]; A = cross(b - a, c - a); w[:, 1] = cross(p - a, c - a) / A; w[:, 2] = cross(b - a, p - a) / A; w[:, 0] = 1 - w[:, 1] - w[:, 2]; return tri, w

    def at(self, cloth, spot):
        """Where places found by `find` are now and which way is out, on a smooth surface through the points."""
        T = np.array(self.faces); n = np.cross(cloth[T[:, 1]] - cloth[T[:, 0]], cloth[T[:, 2]] - cloth[T[:, 0]]); N = np.zeros_like(cloth); [np.add.at(N, T[:, k], n) for k in range(3)]; N = unit(N); tri, w = spot; w = w[..., None]; p, m = cloth[tri], N[tri]; q = (w * p).sum(1)
        flat = q[:, None] - ((q[:, None] - p) * m).sum(2, keepdims=True) * m; return q * .3 + (w * flat).sum(1) * .7, unit((w * m).sum(1))

    def outline(self):
        """Right half, from the neck round to the middle of the hem: the seams front and back share, then the open hems."""
        t = math.radians(self.ANGLE); sh = np.array((self.SHOULDER, -self.SLOPE)); d = np.array((math.cos(t), -math.sin(t))); end = sh + d * self.SLEEVE; low = end + np.array((-math.sin(t), -math.cos(t))) * self.OPEN; pit = np.array((self.CHEST, self.ARMPIT)); return np.array((self.NECK, 0.)), sh, end, low, pit, np.array((self.CHEST - .004, -self.LONG))

    def __init__(self, me, joint, below):
        a, sh, end, low, pit, hem = self.outline(); s = self.STEP; self.dir = unit(end - sh); self.joint = joint

        def line(p, q): n = max(1, round(np.linalg.norm(q - p) / s)); return [p + (q - p) * k / n for k in range(n)]

        def bend(pts, amount=.35): Q = np.array(pts); [Q.__setitem__(slice(1, -1), Q[1:-1] * (1 - amount) + (Q[:-2] + Q[2:]) * amount / 2) for _ in range(12)]; return list(Q)
        over = bend(line(a, sh) + line(sh, end)) ; cuff = line(end, low); under = bend(line(low, pit) + line(pit, hem) + [hem]); under[-1] = hem; flip = lambda P: [p * (-1, 1) for p in P]

        def neck(depth): k = 26; q = np.linspace(0, math.pi / 2, k); return [np.array((self.NECK * math.cos(x) ** .92 if x < 1.57 else 0, -depth * math.sin(x) ** 1.0)) for x in q]
        base = line(hem, hem * (-1, 1)); P2, keep, side, faces, which = [], {}, [], [], []

        def add(p, f, shared): key = (round(p[0], 5), round(p[1], 5), "both" if shared else f); return keep[key] if key in keep else keep.setdefault(key, (P2.append(np.array(p)), side.append(2 if shared else f), len(P2) - 1)[2])
        for f, depth in ((0, self.DROP), (1, self.BACK)):
            n = neck(depth); ring = [(p, True) for p in over] + [(end, True)] + [(p, False) for p in cuff[1:]] + [(p, True) for p in under] + [(p, False) for p in base[1:]] + [(p, True) for p in flip(under)[::-1]] + [(p, False) for p in flip(cuff[1:])[::-1]] + [(end * (-1, 1), True)] + [(p, True) for p in flip(over)[::-1]] + [(p, False) for p in flip(n[1:])] + [(p, False) for p in n[1:-1][::-1]]
            E = np.array([p for p, _ in ring]); inside = []; H = s * .866
            for r_ in range(int(-.02 / H) - 100, 4):
                for c in range(-62, 63): inside.append((c * s + (r_ % 2) * s / 2, r_ * H))
            I = np.array(inside); X, Y = I.T; hit = np.zeros(len(I), bool)
            for (x0, y0), (x1, y1) in zip(E, np.roll(E, -1, 0)): hit ^= ((y0 > Y) != (y1 > Y)) & (X < (x1 - x0) * (Y - y0) / (y1 - y0 + 1e-15) + x0)
            far = np.min(np.hypot(I[:, None, 0] - E[None, :, 0], I[:, None, 1] - E[None, :, 1]), axis=1); I = I[hit & (far > s * .62)]; allp = [Vector(p) for p in E] + [Vector(p) for p in I]; v, _, tri, *_ = delaunay_2d_cdt(allp, [(k, (k + 1) % len(E)) for k in range(len(E))], [list(range(len(E)))], 1, 1e-6)
            ids = [add(np.array(p), f, k < len(ring) and ring[k][1]) for k, p in enumerate(v)]
            for t in tri: c = [ids[k] for k in t]; q = np.array([P2[k] for k in c]); up = np.cross(q[1] - q[0], q[2] - q[0]); faces.append(tuple(c if (up > 0) == (f == 0) else c[::-1])); which.append(f == 0)
        self.flat = np.array(P2); self.side = np.array(side); self.faces = faces; self.front = np.array(which); self.place(me, below)

    def place(self, me, below):
        """Holds the two pieces up against his front and his back, edges together, for the cloth to be let go from. `below` is the pants: it has to start outside
        them, or it snags."""
        sh = np.array((self.SHOULDER, -self.SLOPE)); X, Y = self.flat.T; j = self.joint; arm = j["lowerarm_l"][0] - j["upperarm_l"][0]; more = math.atan2(-arm.z, arm.x) - math.radians(self.ANGLE); far = (np.abs(X) - sh[0]) * self.dir[0] + (Y - sh[1]) * self.dir[1]; w = np.array([smooth(-.05, .05, f) for f in far]) * np.array([smooth(-.34, -.22, y) for y in Y]) * more
        x, y = np.abs(X) - sh[0] + .03, Y - sh[1] + .03; qx = x * np.cos(w) + y * np.sin(w) + sh[0] - .03; qy = -x * np.sin(w) + y * np.cos(w) + sh[1] - .03; X3 = np.sign(X) * qx; bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons]); worn = BVHTree.FromPolygons([Vector(p) for p in below.points], below.faces); rise = []
        for px in np.linspace(.085, .20, 24): hit = bvh.ray_cast(Vector((px, -.015, 1.75)), Vector((0, 0, -1)))[0]; rise.append(hit.z - np.interp(px, (self.NECK, sh[0]), (0, sh[1]))) if hit else None
        self.high = max(rise) + .010; print("TEE shoulder at", round(self.high, 3)); Z3 = self.high + qy; g = .010; gx, gz = np.arange(-.46, .461, g), np.arange(.74, 1.66, g); field = []
        for f, d in ((0, 1), (1, -1)):
            F = np.array([[(lambda h: h.y if h else np.nan)(bvh.ray_cast(Vector((a, -d * .6, b)), Vector((0, d, 0)))[0]) for a in gx] for b in gz]) * d; G = np.array([[(lambda h: h.y if h else np.nan)(worn.ray_cast(Vector((a, -d * .6, b)), Vector((0, d, 0)))[0]) if b < WAIST + .01 else np.nan for a in gx] for b in gz]) * d; F = np.fmin(F, G - .006); F = np.where(np.isnan(F), .5, F)
            for _ in range(2): F = np.minimum.reduce([np.roll(np.roll(F, a, 0), b, 1) for a in (-1, 0, 1) for b in (-1, 0, 1)])
            low = gz < 1.32; F[low] = np.minimum.accumulate(F[low][::-1], axis=0)[::-1]      # below his chest it hangs straight down. Cloth remembers the bends it starts with, and following him in under the belt curled the hem
            F = np.minimum(F, .012)
            for _ in range(5): F = (F * 4 + np.roll(F, 1, 0) + np.roll(F, -1, 0) + np.roll(F, 1, 1) + np.roll(F, -1, 1)) / 8
            field.append(F * d - .008 * d)
        i = np.clip(np.round((Z3 - gz[0]) / g).astype(int), 0, len(gz) - 1); k = np.clip(np.round((X3 - gx[0]) / g).astype(int), 0, len(gx) - 1); front, back = field[0][i, k], field[1][i, k]; Y3 = np.where(self.side == 0, front, np.where(self.side == 1, back, (front + back) / 2)); self.points = np.column_stack([X3, Y3, Z3])
        t = 1 / 3; E = np.array([(f[a], f[b]) for f in self.faces for a, b in ((0, 1), (1, 2), (2, 0))])
        for _ in range(30): S = np.zeros((len(Y3), 1)); np.add.at(S, E[:, 0], self.points[E[:, 1]][:, 1:2]); c = np.maximum(np.bincount(E[:, 0], minlength=len(Y3)), 1)[:, None]; self.points[:, 1:2] = self.points[:, 1:2] * (1 - t) + S / c * t
        self.rest = np.column_stack([self.flat[:, 0], np.where(self.side == 0, -.0005, np.where(self.side == 1, .0005, 0)), self.flat[:, 1]])

    def doubled(self):
        X, Y = self.flat.T; f = np.where(self.side == 1, 1, 0); return ((Y < -self.LONG + .024) | (self.cuff(X, Y) < .024) | (self.neckline(X, Y, f) < .018)) * 1.

    # places on the pattern, in metres from each edge
    def neckline(self, X, Y, f): d = np.where(f == 0, self.DROP, self.BACK); q = np.hypot(X / self.NECK, np.minimum(Y, 0) / d); return np.where(Y < .004, (q - 1) / np.maximum(np.hypot(X / self.NECK ** 2, Y / d ** 2) / np.maximum(q, 1e-6), 1e-6), np.abs(X) - self.NECK)

    def cuff(self, X, Y): return np.where((self.armhole(X, Y) > .01) & (Y > self.ARMPIT - .10), self.SLEEVE - ((np.abs(X) - self.SHOULDER) * self.dir[0] + (Y + self.SLOPE) * self.dir[1]), 9)      # only on a sleeve: the line runs on across his belly

    def armhole(self, X, Y): t = np.clip((-Y - self.SLOPE) / (-self.ARMPIT - self.SLOPE), 0, 1); return np.abs(X) - (self.SHOULDER + (self.CHEST - self.SHOULDER) * t ** 2 - .026 * np.sin(math.pi * t) * (1 - .35 * t))


# --- cloth. mass in kg a square metre, times about 1.3 because Blender's cloth is too light otherwise; `rub` is friction on skin
TWILL = dict(mass=.65, stiff=60, shear=18, bend=6, rub=8, thick=.0019, air=3)      # sturdy 280 g cotton. Ric, of a thinner one: "make the fabrick thicker a bit"
JERSEY = dict(mass=.50, stiff=34, shear=8, bend=3.6, rub=4, thick=.0016, air=3)      # a heavy T-shirt cotton
HANG, LEAD = 22, 22                                                      # frames to fall into place with his arms out, then to walk in


def held(kind, points):
    """How firmly each point goes with his bones. Pants are held by their waistband. A shirt just hangs from his shoulders."""
    return np.array([smooth(WAIST - .050, WAIST - .020, z) for z in points[:, 2]]) if kind is TWILL else np.zeros(len(points))


def near(kind): return (lambda c: abs(c.x) < .34 and .04 < c.z < 1.12) if kind is TWILL else (lambda c: .78 < c.z < 1.64 and abs(c.x) < .56 and not (c.z < .99 and abs(c.x) < .22))      # for the shirt he ends at the belt: a point caught between pants and skin left a dent


def hips(rig):
    """How his pelvis has moved from where it was built."""
    return np.array(rig.matrix_world @ rig.pose.bones["pelvis"].matrix @ rig.data.bones["pelvis"].matrix_local.inverted() @ rig.matrix_world.inverted())


def wrapped(every, where, height):
    """The pants as the shirt feels them: at each height one smooth line drawn tight round the outside, for every frame given. The pants themselves
    fold into the crotch, and there the simulation threw single points of the shirt inward. It is all done as if his hips were upright, from `where`
    they are at each frame, and only with cloth cut above mid thigh (`height`), so he can lie on the wind or lift a knee. Gives the faces and the points."""
    Z = np.arange(.76, 1.045, .012); T = np.linspace(0, 2 * math.pi, 96, endpoint=False); way = np.column_stack([np.cos(T), np.sin(T)]); out = []
    for P, M in zip(every, where):
        P = ((P - M[:3, 3]) @ M[:3, :3])[height > .72]; top = P[:, 2].max() - .014; C, R = [], []
        for z in Z:
            off = abs(P[:, 2] - min(z, top)); q = P[off <= max(.012, np.partition(off, 40)[40])][:, :2]; h = q[convex_hull_2d([Vector(v) for v in q])]; c = (h.max(0) + h.min(0)) / 2; e = np.roll(h, -1, 0) - h; n = np.column_stack([e[:, 1], -e[:, 0]]); d = ((h - c) * n).sum(1); n = np.where(d[:, None] < 0, -n, n); s = n @ way.T; C.append(c); R.append(np.min(np.where(s > 1e-9, np.abs(d)[:, None] / np.maximum(s, 1e-9), 9), axis=0))
        C, R = np.array(C), np.array(R)
        for _ in range(3): R = np.maximum(R, (np.roll(R, 1, 1) + np.roll(R, -1, 1)) / 2); R[1:-1] = np.maximum(R[1:-1], (R[2:] + R[:-2]) / 2); C[1:-1] = (C[2:] + C[:-2] + 2 * C[1:-1]) / 4
        out.append(np.dstack([C[:, None] + R[..., None] * way[None], np.repeat(Z[:, None], len(T), 1)]).reshape(-1, 3) @ M[:3, :3].T + M[:3, 3])
    m = len(T); return [(i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k) for i in range(len(Z) - 1) for k in range(m)], np.array(out)


def blunt(shoes):
    """His shoes without their laces and edges, for a cuff to rest on: each wrapped tight."""
    out = shoes.copy(); out.data = shoes.data.copy(); out.name = "shoes, wrapped"; bpy.context.scene.collection.objects.link(out); bm = bmesh.new(); bm.from_mesh(out.data)
    for s in (1, -1): v = [v for v in bm.verts if v.co.x * s > 0]; g = bmesh.ops.convex_hull(bm, input=v)["geom_interior"]; bmesh.ops.delete(bm, geom=[x for x in g if isinstance(x, bmesh.types.BMVert)], context="VERTS")
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .03], cuts=2); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(out.data); bm.free(); out.hide_viewport = False; return out


def simulate(rig, me, name, piece, kind, frames, rounds=2, only=0, shoes=None, over=None, wind=0, care=8, slow=1):
    """Hangs a garment on him and walks him in it. `piece.rest` is the garment as cut: the size every bit of cloth wants to be. Gives its points in the last
    stride, made to loop, at every frame from the start, and where his hips were. `wind` blows straight up at him, `care` is small steps a frame. `over` is what it lies on, as (faces, points at every frame). `only` stops early.
    `slow` hangs it on him moving that many times slower and gives back the frames asked for: a leg going up the wall at 6 m/s went straight through its trouser."""
    points, faces, rest = piece.points, piece.faces, piece.rest; sc = bpy.context.scene; walk = rig.animation_data.action; keep = []
    for f in range(frames * slow): sc.frame_set(1 + f // slow, subframe=f % slow / slow); keep.append({b.name: (b.location.copy(), b.rotation_quaternion.copy()) for b in rig.pose.bones})
    asked, frames = frames, frames * slow; rig.animation_data.action = bpy.data.actions.new("walking in"); start = HANG + LEAD; before = (rounds - 1) * frames if asked < 40 else int(.42 * frames) + 1; end = start + before + frames      # of a long loop, only as much of the time before as the join needs
    for f in range(end + 1):
        t = smooth(HANG, start - 3, f); pose = keep[max(-before, f - start - before) % frames]
        for b in rig.pose.bones: l, q = pose[b.name]; b.location = l * t; b.rotation_quaternion = q.__class__().slerp(q, t); b.keyframe_insert("rotation_quaternion", frame=f + 1); b.keyframe_insert("location", frame=f + 1)
    lean = me.copy(); bm = bmesh.new(); bm.from_mesh(lean); ok = near(kind); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not ok(v.co)], context="VERTS"); bm.to_mesh(lean); bm.free()
    hard = bpy.data.objects.new("him, for the cloth to touch", lean); sc.collection.objects.link(hard); hard.modifiers.new("a", "ARMATURE").object = rig; hard.modifiers.new("c", "COLLISION"); c = hard.collision; c.thickness_outer = .002; c.thickness_inner = .02; c.cloth_friction = kind["rub"]; c.damping = .5
    more = []
    if wind:
        sc.frame_set(1); bpy.ops.object.effector_add(type="WIND"); blow = bpy.context.object; blow.field.noise = wind * .35; blow.field.flow = 0; more.append(blow)
        for f, v in ((1, 0), (HANG, 0), (start, wind)): blow.field.strength = v; blow.field.keyframe_insert("strength", frame=f)

    def solid(o, out, rub): o.modifiers.new("c", "COLLISION"); c = o.collision; c.thickness_outer = out; c.thickness_inner = .012; c.cloth_friction = rub; c.damping = .5; more.append(o)
    if shoes: solid(blunt(shoes), .002, 4)
    if over:
        q, all_ = over; m = bpy.data.meshes.new("under"); m.from_pydata([tuple(p) for p in all_[0]], [], q); u = bpy.data.objects.new("under", m); sc.collection.objects.link(u); play(u, all_, loop=False); solid(u, .003, 3)
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(p) for p in points], [], faces); o = bpy.data.objects.new(name, m); sc.collection.objects.link(o); grip = held(kind, points)
    if grip.any(): o.vertex_groups.new(name="pelvis").add(list(range(len(points))), 1, "REPLACE"); o.modifiers.new("a", "ARMATURE").object = rig; g = o.vertex_groups.new(name="held"); [g.add([i], float(w), "REPLACE") for i, w in enumerate(grip) if w]
    o.shape_key_add(name="Basis"); k = o.shape_key_add(name="as cut", from_mix=False); k.data.foreach_set("co", np.asarray(rest, "f4").ravel()); [(setattr(k, "value", v), k.keyframe_insert("value", frame=q)) for v, q in ((0, 1), (1, 12))]
    # `use_dynamic_mesh`: the mesh going into the cloth sets its size, frame by frame, so it is eased from where it was held up to how it was cut.
    # Blender 5.3 paid no attention to `rest_shape_key`. Only the pelvis moves it, or bent knees would count as the cut.
    f_ = o.modifiers.new("fabric", "CLOTH"); s = f_.settings; s.quality = care; s.mass = kind["mass"]; s.tension_stiffness = s.compression_stiffness = kind["stiff"]; s.shear_stiffness = kind["shear"]; s.bending_stiffness = kind["bend"]; s.tension_damping = s.compression_damping = 8; s.shear_damping = 5; s.bending_damping = .6; s.air_damping = 1.2 if wind else kind["air"]; s.use_dynamic_mesh = True
    if wind:                                                             # falling at full speed the air holds him up, so nothing he wears weighs anything to him: with its weight left on, his pants slid down his raised shins to the knee
        for f, v in ((1, 1), (HANG, 1), (start - 6, 0)): s.effector_weights.gravity = v; s.effector_weights.keyframe_insert("gravity", frame=f)
    if grip.any(): s.vertex_group_mass = "held"; s.pin_stiffness = 1
    g = o.vertex_groups.new(name="doubled"); [g.add([int(i)], 1, "REPLACE") for i in np.flatnonzero(piece.doubled())]; s.vertex_group_bending = "doubled"; s.bending_stiffness_max = kind["bend"] * 5
    h = f_.collision_settings; h.distance_min = .003; h.collision_quality = 3; h.use_self_collision = False; last = only or end; f_.point_cache.frame_start, f_.point_cache.frame_end = 1, last + 1; sc.frame_start, sc.frame_end = 1, last + 1; got, went = [], []
    for f in range(1, last + 1):
        sc.frame_set(f)
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); a = np.empty(len(e.data.vertices) * 3, "f4"); e.data.vertices.foreach_get("co", a); got.append(a.reshape(-1, 3)); went.append(hips(rig))
        if f % 10 == 0: print(name, "frame", f, "of", last)
    rig.animation_data.action = walk; sc.frame_start, sc.frame_end = 1, asked; [bpy.data.objects.remove(x) for x in [o, hard] + more]; a = np.array(got)
    if only: return a[-1:], a, went
    one, two = a[-2 * frames:-frames], a[-frames:]; w = np.array([smooth(.6, 1 - 1 / frames, f / frames) for f in range(frames)])[:, None, None]; far = np.linalg.norm(one - two, axis=2)
    print("CLOTH", name, "strides apart by", round(float(far.max() * 1000), 1), "mm at most,", round(float(far.mean() * 1000), 1), "on average"); return (two * (1 - w) + one * w)[::slow], a, went      # the end of the last stride eases into the end of the one before, which leads to its start


def follow(rig, me, piece):
    """How each point of a garment goes with his bones, eased from one to the next: the bones' names, and each point's share of each. This alone is
    a garment that never swings: the ragdoll's pictures use it, and the game's light clothes can."""
    hard = bpy.data.objects.new("hard", me); m = bpy.data.meshes.new("o"); m.from_pydata([tuple(p) for p in piece.points], [], piece.faces); o = bpy.data.objects.new("o", m); [bpy.context.scene.collection.objects.link(x) for x in (hard, o)]; weigh(o, hard, rig); n = len(m.vertices); G = [v.name for v in o.vertex_groups]; W = np.zeros((n, len(G)))
    for v in m.vertices:
        for e in v.groups: W[v.index, e.group] = e.weight
    if hasattr(piece, "armhole"):                                        # beside his ribs the nearest skin may be his arm's, and the shirt tore after it
        X, Y = np.asarray(piece.flat).T; arm = np.clip((piece.armhole(X, Y) + .05) / .07, 0, 1)
        for i, b in enumerate(G):
            if b.startswith("upperarm"): W[:, i] *= arm
            elif not b.startswith(("spine", "pelvis", "clavicle", "neck")): W[:, i] = 0
    lost = W.sum(1) < .15; W[lost] = 0; W[lost, G.index("spine_02" if hasattr(piece, "armhole") else "pelvis")] = 1; E = np.array([e.vertices[:] for e in m.edges]); c = np.maximum(np.bincount(E.ravel(), minlength=n), 1)[:, None]
    for _ in range(25): W = .5 * W + .5 * mean(W, E, c)
    [bpy.data.objects.remove(x) for x in (o, hard)]; return G, W / W.sum(1, keepdims=True)


def on_him(rig, G, W, n):
    """The turn and move his bones give each point of a garment, at every frame of a loop."""
    M = []; w = rig.matrix_world
    for f in range(n): bpy.context.scene.frame_set(f + 1); B = np.array([np.array(w @ rig.pose.bones[b].matrix @ rig.data.bones[b].matrix_local.inverted() @ w.inverted()) for b in G]); M.append(np.einsum("pb,bij->pij", W, B))
    return np.array(M)


def sleeves(rig, me, T, kept, down=.85):
    """Puts his sleeves back down his arms. With his arms up the simulation let them slide to the shoulder, until a T-shirt looked like a vest: a real sleeve
    is caught by the arm's own shape. They go most of the way (`down`) back to where they were cut to sit, and keep whatever moves in them."""
    G, W = follow(rig, me, T); M = on_him(rig, G, W, len(kept)); here = np.einsum("fpij,fpj->fpi", np.linalg.inv(M[..., :3, :3]), kept - M[..., :3, 3]); X, Y = np.asarray(T.flat).T; w = np.array([smooth(-.05, .04, a) for a in T.armhole(X, Y)]) * down
    mid = here.mean(0); here = here + (w[:, None] * (np.asarray(T.points) - mid))[None] - (w[:, None] * .5)[None] * (here - mid); print("SLEEVES let down by", round(100 * float(np.linalg.norm((np.asarray(T.points) - mid)[w > .8], axis=1).mean()) * down, 1), "cm on average"); return np.einsum("fpij,fpj->fpi", M[..., :3, :3], here) + M[..., :3, 3]


def hem(rig, me, T, kept, back=.07, front=.112):
    """Brings the bottom of his shirt back over his belt. Reaching up pulls it up and nothing in the simulation brings it down, so on the climb there was a gap at his waist with nothing in it,
    because the skin under his clothes is left out. It may still ride up by `back` and `front`, in metres, from where it was cut to hang, 12 cm under the waistband: all the way down it was a
    tunic, and his thigh came through it. The lower down the shirt, the more it is held to that, so the chest moves as it did."""
    G, W = follow(rig, me, T); M = on_him(rig, G, W, len(kept)); here = np.einsum("fpij,fpj->fpi", np.linalg.inv(M[..., :3, :3]), kept - M[..., :3, 3]); cut = np.asarray(T.points); chest = np.array([smooth(-.05, .04, a) for a in T.armhole(*np.asarray(T.flat).T)])
    w = np.array([1 - smooth(1.0, 1.34, z) for z in cut[:, 2]]) * (1 - chest); ahead = np.array([smooth(-.04, .08, cut[:, 1].mean() - y) for y in cut[:, 1]]); may = back + (front - back) * ahead; up = here[..., 2] - cut[None, :, 2]; low = w > .9
    k = w[None] * np.clip(1 - may[None] / np.maximum(up, 1e-6), 0, 1) * (up > may[None]); here = here + k[..., None] * (cut[None] - here); print("HEM had ridden up", round(100 * float(up[:, low].mean()), 1), "cm on average and", round(100 * float(up[:, low].max()), 1), "at most; now", round(100 * float((here[..., 2] - cut[None, :, 2])[:, low].mean()), 1), "and", round(100 * float((here[..., 2] - cut[None, :, 2])[:, low].max()), 1))
    return np.einsum("fpij,fpj->fpi", M[..., :3, :3], here) + M[..., :3, 3]


def settle(rig, me, piece, kept, swing):
    """Heavy cloth goes with the body and does not sway. Ric, 2026-12-30, of the walk: "it really shouldnt be swinging thats the problem for walking it
    kinda stays still just moves with the body". So the simulation's cloth is measured from the body under it, and only `swing` of what changes there
    is kept: how it hangs stays, swaying goes. Folds at his knees and the tops of his thighs come from bending, not swinging, so more of those stays."""
    G, W = follow(rig, me, piece); n = len(kept); M = on_him(rig, G, W, n); here = np.einsum("fpij,fpj->fpi", np.linalg.inv(M[..., :3, :3]), kept - M[..., :3, 3]); z = np.asarray(piece.points)[:, 2]; keep = np.full(len(z), float(swing))
    if not hasattr(piece, "armhole"): keep += (1 - swing) * .55 * np.maximum(np.exp(-((z - .53) / .09) ** 2), np.exp(-((z - .90) / .07) ** 2))
    d = np.arange(n); d = np.minimum(d, n - d); g = np.exp(-(d / 2.2) ** 2); g /= g.sum(); calm = np.fft.irfft(np.fft.rfft(here, axis=0) * np.fft.rfft(g)[:, None, None], n, axis=0); mid = here.mean(0); now = mid + keep[None, :, None] * (calm - mid)      # and whatever stays is slow: heavy cloth does not flicker
    sway = lambda a: float(1000 * np.linalg.norm(a - a.mean(0), axis=2).mean()); print("SETTLE cloth moves against his body by", round(sway(here), 1), "mm on average as simulated,", round(sway(now), 1), "now"); return np.einsum("fpij,fpj->fpi", M[..., :3, :3], now) + M[..., :3, 3]


def taut(P, kept, him, most=.024, give=.2):
    """A straight leg pulls its trouser flat. Cloth bunches behind a bent knee, and when the leg snapped straight (the climb) it was left there as a bubble 7 cm off him. Around the knee, whatever stands
    further off his skin than `most` is drawn in to `give` of the rest, more softly toward the edges."""
    z = np.asarray(P.points)[:, 2]; here = np.array([smooth(.36, .46, a) * (1 - smooth(.66, .78, a)) for a in z]); F = np.array(P.faces); e = np.unique(np.sort(np.concatenate([F[:, [k, (k + 1) % F.shape[1]]] for k in range(F.shape[1])]), axis=1), axis=0); c = np.maximum(np.bincount(e.ravel(), minlength=len(z)), 1)[:, None]; at = np.flatnonzero(here > 0); out, was, now = [], [], []
    for f, K in enumerate(kept):
        move = np.zeros_like(K); far = []
        for i in at:
            q, _, _, d = him[f].find_nearest(Vector(K[i]), .5)
            if q is None: continue
            far.append(d)
            if d > most: move[i] = (np.array(q) - K[i]) / d * (d - most) * (1 - give) * here[i]
        for _ in range(6): move = .5 * move + .5 * mean(move, e, c)
        new = K + move; out.append(new); was.append(np.percentile(far, 99)); now.append(np.percentile([him[f].find_nearest(Vector(new[i]), .5)[3] or .5 for i in at], 99))
    print("TAUT cloth off his knees by", round(100 * max(was), 1), "cm at most as simulated,", round(100 * max(now), 1), "now"); return np.array(out)


def mean(P, e, c): a = np.zeros_like(P); np.add.at(a, e[:, 0], P[e[:, 1]]); np.add.at(a, e[:, 1], P[e[:, 0]]); return a / c


def clear(piece, kept, under, gap, calm=2):
    """Nothing shows through: every point of cloth stays `gap` outside each of `under`, which gives surfaces for a frame. Open edges are trued a little,
    and `calm` rounds take out creases too small for cloth this thick."""
    F = piece.faces; n = len(piece.points); uses = {}
    for f in F:
        for a, b in zip(f, f[1:] + f[:1]): k = (min(a, b), max(a, b)); uses[k] = uses.get(k, 0) + 1
    E = np.array(list(uses)); rim = np.array([k for k, c in uses.items() if c == 1]); on = np.zeros(n, bool); on[rim.ravel()] = True; c, rc = (np.maximum(np.bincount(e.ravel(), minlength=n), 1)[:, None] for e in (E, rim)); out, moved = [], 0
    net = len(F[0]) == 4; Q = np.array(F)

    def out_(P):                                                         # the pants' net is slanted by the fly, so they are smoothed in and out only: sliding cloth along itself bent the seams there
        if not net: return lambda move: move
        m = np.cross(P[Q[:, 2]] - P[Q[:, 0]], P[Q[:, 3]] - P[Q[:, 1]]); N = np.zeros_like(P); [np.add.at(N, Q[:, k], m) for k in range(4)]; N = unit(N); return lambda move: N * (move * N).sum(1, keepdims=True)
    for f, P in enumerate(kept):
        P = P.astype(float).copy(); level = out_(P)
        for _ in range(calm): P = P + .5 * level(mean(P, E, c) - P) * ~on[:, None]; P = P - .52 * level(mean(P, E, c) - P) * ~on[:, None]
        for _ in range(5 if net else 14): P[on] = (P * .5 + mean(P, rim, rc) * .5)[on]
        if not net:                                                      # a single point still caught is let go: it sits where the points round it do
            for _ in range(12): m = mean(P, E, c); bad = (np.linalg.norm(m - P, axis=1) > .0016) & ~on; P[bad] = m[bad]
        for last in (0, 1):
            push = np.zeros(n)
            for tree, g in zip(under(f), gap):
                for i in range(n):
                    q, m, _, d = tree.find_nearest(P[i], .03)
                    if q is None: continue
                    h = (P[i][0] - q[0]) * m[0] + (P[i][1] - q[1]) * m[1] + (P[i][2] - q[2]) * m[2]
                    if h < g: P[i] += np.array(m) * (g - h); push[i] = 1; moved += 1
            if not last: w = np.maximum(push, 0)[:, None]; w = np.maximum(w, mean(w, E, c)); P = P + .4 * w * level(mean(P, E, c) - P)
        out.append(P)
    print("CLEAR", round(100 * moved / (n * len(kept) * 2 * len(gap)), 1), "% of points moved out"); return np.array(out)


def trees(o, frames):
    """An object's surface at every frame."""
    out = []; hid = o.hide_viewport; o.hide_viewport = False
    for f in range(1, frames + 1): bpy.context.scene.frame_set(f); out.append(BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get()))
    o.hide_viewport = hid; return out
