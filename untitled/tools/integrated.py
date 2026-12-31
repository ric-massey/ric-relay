"""The BASE rig's risers are part of its harness. Ric, 2026-12-31: "On the base rig it doesn't need the three rings. It needs the built in integrated risers anyways", and of a first try with no metal at all:
"It has the first ring. Then it's strapped to the ring." So the big ring stays, folded into the lift web as pack.py has it, and the riser goes through it and is sewn back on itself. No small rings, no loop, no cable: nothing to let go of.

  python untitled/tools/integrated.py <untitled/person>      changes the guy.bin that is there; togame.py does it to every new one

pack.py still builds three rings, because the skydiving rig needs them: they stay at the end of the open pack, from `hung` on, and only that rig draws those (land.js, cutaway.js). RIG.md, "The risers".
Metres, his rest pose; X is his left, -Y ahead of him, Z up."""
import gzip, json, struct, sys
import numpy as np

POINT = [("p", "<i2", 3), ("l", "<i2"), ("n", "i1", 4), ("uv", "<f2", 2), ("b", "u1", 4), ("w", "u1", 4), ("c", "u1", 4)]
MIDDLE, SIDE, HIGH = .0038, .1115, 1.369                                 # where the big ring was: halfway between the two, how far out, how high
WEB, THICK, LAP = .0437, .0028, .054                                     # Type 8 webbing; how thick the loop is; how far up the riser it is sewn back
NARROW = .029                                                            # how far the webbing is drawn in where it goes through the ring, whose hole is 34 mm across. Judged
FLYING = np.array([[.1173, -.1613, 1.3845], [.1273, -.1525, 1.4310]]), np.array([.0324, .0157, -.0097])      # his left riser under an open canopy, all four openings within a millimetre: its foot, a place further up it, and across it
THREAD, STEEL = (122, 114, 104), (188, 187, 185)
unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)


def pieces(P, T):
    """Which piece of the pack each triangle is in: the ones that share a place."""
    _, u = np.unique(P, axis=0, return_inverse=True); u = u.ravel(); up = np.arange(u.max() + 1)
    def root(i):
        while up[i] != i: up[i] = up[up[i]]; i = up[i]
        return i
    for a, b, c in u[T]: r = root(a); up[root(b)] = r; up[root(c)] = r
    return np.array([root(i) for i in u])


def strap(p, P, points, lo, hi):
    """A flat strap's front, off its points: (start, along it for each metre of `v`, all the way across it)."""
    uv = p["uv"][points].astype(float); k = (uv[:, 0] > 1.03) & (uv[:, 0] < 2.06) & (uv[:, 1] >= lo) & (uv[:, 1] <= hi); uv, Q = uv[k], P[points][k]; m, *_ = np.linalg.lstsq(np.column_stack([np.ones(len(uv)), uv[:, 1], uv[:, 0] - 1.545]), Q, rcond=None); return m


def hole(Q, back):
    """The big ring, off its points: the middle of its hole, how big that is, which way it faces, which way is up it, how high its rim goes and half how thick it is."""
    m = Q.mean(0); n = np.linalg.svd(Q - m, full_matrices=False)[2][2]; n = n * np.sign(n @ [0, -1, 0]); u = unit(back - m); u = unit(u - n * (u @ n)); x = np.cross(u, n); D = np.column_stack([(Q - m) @ x, (Q - m) @ u]); g = np.stack(np.meshgrid(np.linspace(-.008, .008, 33), np.linspace(-.012, .012, 49)), -1).reshape(-1, 2)
    r = np.linalg.norm(D[None] - g[:, None], axis=2).min(1); c = g[r.argmax()]; near = np.abs(D[:, 0] - c[0]) < .008; top = near & (D[:, 1] > c[1]); return m + x * c[0] + u * c[1], r.max(), n, u, (D[top, 1].max() - c[1]), np.abs((Q[top] - m) @ n - np.mean((Q[top] - m) @ n)).max()


def forged(c, n, up):
    """The big ring drawn again, round: pack.py's plate() (a forged plate with a round hole over a wide flat foot), whose thinned copy has corners all round it. Rows of points, and which way each faces."""
    x = np.cross(up, n); q = np.linspace(0, 2 * np.pi, 73); hole_ = .0170 * np.column_stack([np.sin(q), np.cos(q)]); foot = np.array([(.0226, 0), (.0256, -.0225), (.0240, -.0255), (0, -.0255)]); edge = []
    for u, v in zip(np.sin(q), np.cos(q)):
        if v >= 0: edge.append((.0226 * u, .0226 * v)); continue
        d = np.array([abs(u), v]); best = 1.
        for a, b in zip(foot[:-1], foot[1:]):
            m = np.array([d, a - b]).T
            if abs(np.linalg.det(m)) > 1e-12:
                t, s = np.linalg.solve(m, a)
                if t > 0 and -1e-6 <= s <= 1 + 1e-6: best = min(best, t)
        edge.append((best * d[0] * (1 if u >= 0 else -1), best * d[1]))
    e = np.array(edge[:-1]); e = sum(w * np.roll(e, k, 0) for k, w in ((-2, .06), (-1, .24), (0, .40), (1, .24), (2, .06))); e = np.vstack([e, e[:1]]); prof = [(0, 0), (.02, .32), (.08, .62), (.20, .87), (.36, .98), (.50, 1), (.64, .98), (.80, .87), (.92, .62), (.98, .32), (1, 0)]; prof += [(t, -h) for t, h in prof[-2:0:-1]] + prof[:1]
    R = np.stack([c + ((1 - t) * hole_ + t * e) @ np.array([x, up]) + n * .0029 * h for t, h in prof]); ru = np.gradient(R, axis=0); rv = np.gradient(R, axis=1); ru[0] = ru[-1] = R[1] - R[-2]; rv[:, 0] = rv[:, -1] = R[:, 1] - R[:, -2]; W = unit(np.cross(ru, rv)); core = c + ((hole_ + e) / 2) @ np.array([x, up]); return R, W * np.sign(np.sum(W * (R - core)))


def smooth(P, n):
    """n points along a round line through P."""
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); s = np.linspace(0, len(P) - 1, n); i = np.minimum(s.astype(int), len(P) - 2); t = (s - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)


def loop(p, P, ring, riser, S, reach, bones, dark):
    """The end of the riser: down behind the ring, through it, up in front and sewn back on. ring, riser: their points; riser None under a canopy, where the riser is part of the canopy's file."""
    if riser is None: r0, r1 = (q * [S, 1, 1] + [MIDDLE * (1 - S), 0, 0] for q in FLYING[0]); up = unit(r1 - r0); a = FLYING[1] * [1, S, S]; skin = .0017
    else: r0, up, a = strap(p, P, riser, 0, .05); up = unit(up); skin = 0
    a = unit(a) * np.sign(a[0]); f = np.cross(up, a); f *= -np.sign(f[1]); c, r, n, u, rim, deep = hole(P[ring], r0 + up * .02); x = np.cross(u, n); x *= np.sign(x[0]); h = THICK / 2 + .0006; mid = (r + rim) / 2; half = (rim - r) / 2
    low = np.linalg.norm(P[ring] - c, axis=1); foot = unit(c - P[ring][low > .030].mean(0)); foot = unit(foot - n * (foot @ n)); rim, deep = .0226, .0029; mid = (r + rim) / 2; half = (rim - r) / 2
    line = np.array([r0 + up * .020 + f * (skin - .0022), r0 + up * .002 + f * (skin - .0022), c + u * mid - n * (deep + h), c + u * (r - h * .6) - n * (deep * .75), c + u * (r - h), c + u * (r - h * .6) + n * (deep * .75), c + u * mid + n * (deep + h), c + u * (rim + .006) + n * (deep * .6 + h), r0 + up * (LAP * .55) + f * (skin + h), r0 + up * LAP + f * (skin + h)])
    fine = smooth(line, 400); run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(fine, axis=0), axis=1))]; N = 44; run2 = np.linspace(0, run[-1], N); C = np.column_stack([np.interp(run2, run, fine[:, i]) for i in range(3)]); G = unit(np.gradient(C, axis=0)); far = np.linalg.norm(C - (c + u * mid), axis=1); t = np.clip((far - .006) / .016, 0, 1); t = (t * t * (3 - 2 * t))[:, None]
    A = unit(x * (1 - t) + a * t); A = unit(A - G * np.sum(A * G, 1)[:, None]); out = np.cross(G, A); out *= np.sign(out[-1] @ f); wide = (NARROW + (WEB + .0010 - NARROW) * t[:, 0]); V, F = [], []
    def sheet(Q, way, uv, tone, layer):
        r_, c_ = Q.shape[:2]; base = sum(len(v) for v in V); v = np.zeros(r_ * c_, POINT); v["p"] = np.round(Q.reshape(-1, 3) / reach * 32767); v["l"] = layer; v["n"][:, :3] = np.round(unit(way.reshape(-1, 3)) * 127); v["uv"] = uv.reshape(-1, 2); v["b"][:, 0] = bones.index("spine_03"); v["w"][:, 0] = 255; v["c"][:, :3] = np.clip(tone.reshape(-1, 3), 0, 255); v["c"][:, 3] = 255; V.append(v); q3, w3 = Q.reshape(-1, 3), way.reshape(-1, 3)
        for i in range(r_ - 1):
            for j in range(c_ - 1):
                q = [i * c_ + j, i * c_ + j + 1, (i + 1) * c_ + j + 1, (i + 1) * c_ + j]
                for k in ([q[0], q[1], q[2]], [q[0], q[2], q[3]]): F.append([base + z for z in (k if np.cross(q3[k[1]] - q3[k[0]], q3[k[2]] - q3[k[0]]) @ w3[k[0]] > 0 else k[::-1])])
    # its two faces and its two edges, worn a little lighter along the edges as pack.py's webbing is
    rng = np.random.default_rng(5 + S); e = np.array([-.5, -.47, -.25, 0, .25, .47, .5]); worn = 1 + .16 * (np.abs(e) > .45)[None] + rng.normal(0, .035, (N, len(e))); at = lambda k, z: C[:, None] + A[:, None] * (k[None, :, None] * wide[:, None, None]) + out[:, None] * z
    for z in (1, -1): sheet(at(e, z * THICK / 2), np.repeat(out[:, None] * z, len(e), 1), np.stack(np.broadcast_arrays(1.055 + (e + .5)[None], run2[:, None]), -1), dark * worn[..., None], 6)
    for z in (1, -1): Q = np.stack([C + A * (z * .5 * wide)[:, None] + out * (THICK / 2 * y) for y in (-1, 1)], 1); sheet(Q, np.repeat(A[:, None] * z, 2, 1), np.stack(np.broadcast_arrays(np.array([[1.02, 1.05]]), run2[:, None]), -1), np.broadcast_to(dark * 1.12, Q.shape), 6)
    Q = np.stack([C[-1] + A[-1] * (z * .5 * wide[-1]) + out[-1] * (THICK * y) for y in (.5, -.9) for z in (-1, 1)]).reshape(2, 2, 3); sheet(Q, np.broadcast_to(G[-1], Q.shape), np.array([[[1.055, 0], [2.05, 0]], [[1.055, .003], [2.05, .003]]]), np.broadcast_to(dark * 1.12, Q.shape), 6)
    R, W = forged(c, n, foot); sheet(R, W, np.zeros(R.shape[:2] + (2,)), np.broadcast_to(np.array(STEEL, float), R.shape), 7)
    # a box with a cross in it holds the end down: two rows of heavy thread, stitch by stitch
    def thread(p0, p1, shift):      # each: (metres along, metres across); shift: how far to its left, which is inside the box
        p0, p1 = np.array(p0, float), np.array(p1, float); d = unit(p1 - p0); side = np.array([-d[1], d[0]]); mid_ = np.array([(hi + lo) / 2, 0]); side *= np.sign(side @ (mid_ - (p0 + p1) / 2)) or 1; long = np.linalg.norm(p1 - p0) - 2 * abs(shift); k = max(2, round(long / .0031)); g = lambda y, X: np.column_stack([np.interp(y, run2, X[:, i]) for i in range(3)])
        for i in range(k):
            y = p0 + d * abs(shift) + side * shift + d * (np.array([.06, .3, .7, .94]) + i)[:, None] * long / k; w = np.array([.00025, .00055, .00055, .00025]); high = np.array([.0001, .0007, .0007, .0001]); o_ = g(y[:, 0], out); Q = np.stack([g((y + side * (w * z)[:, None])[:, 0], C) + g(y[:, 0], A) * (y + side * (w * z)[:, None])[:, 1:2] + o_ * (THICK / 2 + (high if z == 0 else high * .3) + .0002)[:, None] for z in (-1, 0, 1)], 1); W = np.stack([o_ + g(y[:, 0], A) * z * .7 for z in (-1, 0, 1)], 1); sheet(Q, W, np.zeros((4, 3, 2)), np.broadcast_to(np.array(THREAD, float), (4, 3, 3)), 7)
    hi = run2[-1] - .004; lo = max(hi - .030, run2[np.flatnonzero(t[:, 0] < .97)[-1]]); y = WEB * .5 - .0050; q = [(lo, -y), (lo, y), (hi, y), (hi, -y)]
    for i, j in ((0, 1), (1, 2), (2, 3), (3, 0), (0, 2), (1, 3)):
        for shift in ((0, .0022) if (i, j) != (1, 3) and (i, j) != (0, 2) else (-.0011, .0011)): thread(q[i], q[j], shift)
    print("loop", S, "hole", round(r * 2000), "mm, rim to", round(rim * 1000, 1), "half as thick as", round(deep * 1000, 1), "; strap", round(run2[-1] * 1000), "mm, box", round((hi - lo) * 1000)); return np.concatenate(V), np.array(F)


def sew(arrays, info):
    """arrays: shut, shutTri, open, openTri as togame.py writes them; info: its list. Both changed in place."""
    if info.get("integrated"): raise SystemExit("this guy.bin already has them")
    reach, bones = info["reach"], info["bones"]
    for k in ("shut", "open"):
        p = np.ascontiguousarray(arrays[k]).view(POINT)[:, 0]; T = arrays[k + "Tri"].reshape(-1, 3).astype(int); P = p["p"] / 32767 * reach; own = pieces(p["p"], T); hung = info["hung"] // 3 if k == "open" else len(T); gone = np.zeros(len(T), bool); more, tris = [], []
        web, riser, big = {}, {}, {}
        for c in np.unique(own):
            v = np.flatnonzero(own == c); Q = P[v]; lo, hi = Q.min(0), Q.max(0); S = 1 if Q[:, 0].mean() > MIDDLE else -1; spot = np.array([MIDDLE + S * SIDE, -.166, HIGH]); flat = p["uv"][v][:, 0].max() > 2; close = np.abs((lo + hi) / 2 - spot)[:2].max() < .022
            if flat and .08 < hi[2] - lo[2] < .095 and np.abs((lo + hi) / 2 - spot + [0, 0, .053])[[0, 2]].max() < .02: web[S] = v
            elif flat and k == "shut" and hi[1] - lo[1] > .2 and abs(lo[2] - 1.383) < .01 and hi[2] > 1.5: riser[S] = v
            elif not flat and close and .045 < hi[2] - lo[2] < .056 and abs((lo + hi)[2] / 2 - HIGH) < .008 and p["c"][v][:, :3].min() > 90: big[S] = v
            elif k == "shut" and not flat and close and (hi - lo).max() < .055 and lo[2] > 1.338 and hi[2] < 1.435: gone |= np.isin(own[T[:, 0]], c)      # the small rings, and the tape they are tied with
        assert len(web) == len(big) == 2 and (k == "open" or len(riser) == 2), f"{k}: found {len(web)} lift webs, {len(big)} big rings and {len(riser)} risers"; print(k, "small rings and tape taken off:", gone.sum(), "triangles")
        n = len(p)
        for S in (1, -1):
            V, F = loop(p, P, big[S], riser.get(S), S, reach, bones, np.median(p["c"][web[S]][:, :3], 0)); more.append(V); tris.append(F + n); n += len(V)
            if k == "shut": gone |= np.isin(T[:, 0], big[S])      # drawn again in loop(); in the open pack it is with the three only the other rig draws
        new = np.concatenate(tris); T2 = np.concatenate([T[:hung][~gone[:hung]], new, T[hung:]]); arrays[k] = np.concatenate([p, *more]).view("u1").reshape(-1, 28); arrays[k + "Tri"] = T2.astype("<u4")
        if k == "open": info["hung"] = int((hung - gone[:hung].sum() + len(new)) * 3)
    info["integrated"] = True


if __name__ == "__main__":
    f = sys.argv[1] + "/guy.bin"; b = gzip.open(f).read(); n = struct.unpack("<I", b[:4])[0]; j = json.loads(b[4:4 + n]); arrays = {k: np.frombuffer(b, "<" + t if t[0] in "iuf" and t[1] != "1" else t, int(np.prod(size)), 4 + n + at).reshape(size) for k, (t, size, at) in j.pop("arrays").items()}; sew(arrays, j)
    head, body = {}, bytearray()
    for k, a in arrays.items(): a = np.ascontiguousarray(a); body += b"\0" * (-len(body) % 4); head[k] = [a.dtype.str[1:], list(a.shape), len(body)]; body += a.tobytes()
    j = json.dumps({"arrays": head, **j}, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); z = gzip.compress(struct.pack("<I", len(j)) + j + bytes(body), 9, mtime=0); open(f, "wb").write(z); print("guy", round(len(z) / 1e6, 2), "MB")
