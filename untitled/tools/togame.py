"""The light version of him, for the game: second half, in plain Python with numpy and Pillow. The first is light.py.

  python untitled/tools/togame.py <light.py's out> <pictures folder> <openings folder> <untitled/person> [shape] [moves] [openings] [bodies]

<pictures folder> is where person.py left pants_bumps.png and the rest (moves/walk). <openings folder> holds opening_<way>.glb, from opening.py's export. Name one or more of
the three to make only those: after changing a move, `moves` is enough. Writes guy.bin (him and his two packs), moves.bin, open_<way>.bin (the canopy
coming out, in stages) and the pictures. A .bin is gzip round: the length of a list, the list (JSON: what each array is, its type and where it starts), the arrays. person.js reads them."""
import gzip, hashlib, heapq, io, json, os, struct, sys
import numpy as np
sys.dont_write_bytecode = True; import integrated, wing
from PIL import Image

LIGHT, PICS, OPEN, OUT = sys.argv[1:5]; WANT = sys.argv[5:] or ["shape", "moves", "openings"]; os.makedirs(OUT, exist_ok=True)
REACH, SPAN, N = 2.2, 16., 1024                                          # metres that a whole number's full range stands for: him, the canopy; points across a picture
WAYS = ("belly", "dive", "back", "feet"); MOVES = WAYS + ("caught",)      # `caught` is only how he moves with the line round his foot: his pack stays shut, and the line is flown live (faults.js)
half = lambda a: np.clip(np.round(np.sqrt(np.clip(a, 0, 1)) * 255), 0, 255).astype("u1")      # colors are kept as their square roots, which spends the steps on the dark ones


def write(name, arrays, more=None):
    head, body, at = {}, [], 0
    for k, a in arrays.items(): a = np.ascontiguousarray(a); at += -at % 4; b = a.tobytes(); head[k] = [a.dtype.str[1:], list(a.shape), at]; body.append((at, b)); at += len(b)
    raw = bytearray(at)
    for o, b in body: raw[o:o + len(b)] = b
    j = json.dumps({"arrays": head, **(more or {})}, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); z = gzip.compress(struct.pack("<I", len(j)) + j + bytes(raw), 9, mtime=0); open(f"{OUT}/{name}.bin", "wb").write(z); print(name, round(len(z) / 1e6, 2), "MB, unpacked", round(at / 1e6, 1))


def loose(p, n, uv, layer, bone, share, color, reach):
    """28 bytes a point: place and picture, way, place on the picture, bones, their shares, color."""
    v = np.zeros(len(p), [("p", "<i2", 3), ("l", "<i2"), ("n", "i1", 4), ("uv", "<f2", 2), ("b", "u1", 4), ("w", "u1", 4), ("c", "u1", 4)]); v["p"] = np.round(p / reach * 32767); v["l"] = layer; v["n"][:, :3] = np.round(n * 127); v["uv"] = uv; v["b"] = bone; w = np.round(share * 255).astype(int); w[:, 0] += 255 - w.sum(1); v["w"] = w; v["c"][:, :3] = half(color); v["c"][:, 3] = 255; return v.view("u1").reshape(len(p), 28)


def unhung(pts, tri, reach):
    """Him without four thin seams inside his thighs: each hangs from one thigh's bone, so once his knees are out they dangle between his legs (seen 2026-12-30). A piece is what shares a corner or a place."""
    P = np.ascontiguousarray(pts[:, :8]).view("<i2"); place = np.unique(P, axis=0, return_inverse=True)[1].reshape(-1); T = place[tri]; up = np.arange(place.max() + 1)
    while True:
        low = up[T].min(1); new = up.copy(); np.minimum.at(new, T.ravel(), np.repeat(low, 3)); new = new[new]
        if (new == up).all(): break
        up = new
    piece = up[place]; at = np.abs(P[:, :3] / 32767 * reach); most = np.zeros(len(up)); low = np.full(len(up), 9.); high = np.zeros(len(up)); np.maximum.at(most, piece, at[:, 0]); np.minimum.at(low, piece, at[:, 2]); np.maximum.at(high, piece, at[:, 2])
    p = piece[tri[:, 0]]; hung = (P[tri[:, 0], 3] == 1) & (most[p] < .09) & (low[p] > .55) & (high[p] < .81); print("loose thigh seams left out:", len(set(p[hung])), "pieces,", hung.sum(), "triangles"); return tri[~hung]


SEAT = (.04, .10, 80, 3)      # sewn(): how far out from the middle the seat's cloth is evened out fully, over how many more metres that fades, how many times, and how many times everywhere
def sewn(pts, tri, reach, bones):
    """His pants as one piece of cloth. They were made in halves, left and right, that only lay side by side along the middle, and a tuck pulled them 15 cm apart (seen 2026-12-30). Here the middle seam and
    the two inside the legs are closed with triangles, each point's share of the bones is evened out with its neighbours' over the seat (so both sides of the seam go the same way) and a little everywhere, and
    pockets, belt and seams go with the cloth they lie on."""
    P = pts[:, :8].copy().view("<i2"); X = P[:, :3] / 32767 * reach; B, S_, UV = pts[:, 16:20], pts[:, 20:24] / 255., pts[:, 12:16].copy().view("<f2").astype(float)
    mine = np.flatnonzero(P[:, 3] == 1); _, first, back = np.unique(np.round(X[mine] * 2000).astype(int), axis=0, return_index=True, return_inverse=True); of = np.full(len(pts), -1); of[mine] = back.reshape(-1); at = mine[first]; Y = X[at]; n = len(at)
    T = tri[P[tri[:, 0], 3] == 1]; Q = of[T]; Q = Q[(Q[:, 0] != Q[:, 1]) & (Q[:, 1] != Q[:, 2]) & (Q[:, 0] != Q[:, 2])]; E = np.concatenate([Q[:, [0, 1]], Q[:, [1, 2]], Q[:, [2, 0]]]); E, many = np.unique(np.sort(E, 1), axis=0, return_counts=True)
    up = np.arange(n)
    while True:
        low = np.minimum(up[E[:, 0]], up[E[:, 1]]); new = up.copy(); np.minimum.at(new, E.ravel(), np.repeat(low, 2)); new = new[new]
        if (new == up).all(): break
        up = new
    size = np.bincount(up, minlength=n); used = np.zeros(n, bool); used[E.ravel()] = True; cloth = size[up] > 2000; edge = {}
    for a, b in E[many == 1]:
        if cloth[a]: edge.setdefault(a, set()).add(b); edge.setdefault(b, set()).add(a)
    rim = np.array(sorted(edge)); half_ = lambda s: rim[(X[at[rim], 0] * 0 + np.sign(np.bincount(up, Y[:, 0], n)[up[rim]])) == s]
    close = lambda R, p: R[np.argmin(np.linalg.norm(Y[R] - p, axis=1))]
    def path(a, b, ok=lambda i: True, no=()):      # the shortest way along an open edge
        far, come, todo = {a: 0.}, {}, [(0., a)]
        while todo:
            d, i = heapq.heappop(todo)
            if i == b: break
            if d > far[i]: continue
            for j in edge[i]:
                e = d + np.linalg.norm(Y[i] - Y[j])
                if (j == b or ok(j)) and (i, j) not in no and e < far.get(j, 9e9): far[j] = e; come[j] = i; heapq.heappush(todo, (e, j))
        if b not in come: return None
        w = [b]
        while w[-1] != a: w.append(come[w[-1]])
        return w[::-1]
    def close_up(a, b):      # the triangles between two edges that run the same way
        i = j = 0; out = []
        while i < len(a) - 1 or j < len(b) - 1:
            on = j == len(b) - 1 or (i < len(a) - 1 and np.linalg.norm(Y[a[i + 1]] - Y[b[j]]) < np.linalg.norm(Y[a[i]] - Y[b[j + 1]])); t = (a[i], a[i + 1], b[j]) if on else (a[i], b[j + 1], b[j]); out.append(t); i, j = (i + 1, j) if on else (i, j + 1)
        return [t for t in out if len(set(t)) == 3]
    side, sew = {}, []
    for s in (1, -1):
        R = half_(s); C = sorted((i for i in R if np.linalg.norm(Y[i] - [s * .008, -.004, .880]) < .035), key=lambda i: np.linalg.norm(Y[i] - [s * .008, -.004, .880])); first_ = lambda tries: min((w for w in tries if w), key=lambda w: np.linalg.norm(np.diff(Y[w], axis=0), axis=1).sum() + 2 * np.linalg.norm(Y[w[0]] - [s * .008, -.004, .880])); f, b = close(R, [0, -.143, 1.035]), close(R, [0, .083, 1.034]); side[s] = first_(path(c, f, lambda i: Y[i, 1] < 0 and abs(Y[i, 0]) < .03) for c in C), first_(path(c, b, lambda i: Y[i, 1] > -.006 and abs(Y[i, 0]) < .03) for c in C)
        # inside the leg the two edges already touch here and there: from the lowest place that has a way up on both sides
        top = [np.linalg.norm(Y[i] - [s * .008, -.004, .880]) for i in C]; leg = lambda i: .15 < Y[i, 2] < .89 and abs(Y[i, 1]) < .06
        for hem in sorted((i for i in R if .15 < Y[i, 2] < .7 and abs(Y[i, 1]) < .045 and abs(Y[i, 0]) < .175), key=lambda i: Y[i, 2]):
            one = first_([(path(hem, c, leg) or [])[::-1] for c in C] + [[]]) if any(path(hem, c, leg) for c in C) else None
            if not one: continue
            no = {(i, j) for i, j in zip(one, one[1:])} | {(j, i) for i, j in zip(one, one[1:])}; both = [w[::-1] for w in (path(hem, c, leg, no) for c in C) if w]
            if both: two = first_(both); sew += close_up(one, two); print("inside leg", s, "from", round(Y[hem, 2], 2), "m up,", len(one), len(two)); break
    for a, b in zip(side[1], side[-1]): sew += close_up(a, b); print("middle seam", len(a), len(b), "widest", round(max(np.linalg.norm(Y[b] - Y[i], axis=1).min() for i in a) * 1000, 1), "mm")
    # where the four edges meet between his legs a small hole is left: closed from its middle point
    M = np.array(sew); F, c = np.unique(np.sort(np.concatenate([E.repeat(many, 0), M[:, [0, 1]], M[:, [1, 2]], M[:, [2, 0]]]), 1), axis=0, return_counts=True); F = F[(c == 1) & (np.linalg.norm(Y[F] - [0, -.004, .879], axis=2) < .025).all(1)]; F = F[cloth[F].all(1)]
    if len(F): mid = min(set(F.ravel()), key=lambda i: np.linalg.norm(Y[F.ravel()] - Y[i], axis=1).sum()); sew += [(a, b, mid) for a, b in F if mid not in (a, b)]; print("hole between his legs:", len(F), "edges")
    W = np.zeros((n, len(bones))); np.add.at(W, (np.repeat(np.arange(n), 4), B[at].reshape(-1)), S_[at].reshape(-1)); E2 = np.concatenate([E] + [np.array(sew)[:, k] for k in ([0, 1], [1, 2], [2, 0])]); E2 = np.unique(np.sort(E2, 1), axis=0); E2 = E2[cloth[E2].all(1)]
    ease = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); seat = (1 - ease((np.abs(Y[:, 0]) - SEAT[0]) / SEAT[1])) * ease((Y[:, 2] - .74) / .08) * (1 - ease((Y[:, 2] - .95) / .07)); count = np.bincount(E2.ravel(), minlength=n)
    for k in range(SEAT[2]):
        A = np.zeros_like(W); np.add.at(A, E2[:, 0], W[E2[:, 1]]); np.add.at(A, E2[:, 1], W[E2[:, 0]]); A /= np.maximum(count, 1)[:, None]; g = (cloth * (.5 * seat + (.5 * (1 - seat) if k < SEAT[3] else 0)))[:, None]; W = W * (1 - g) + A * g
    C_ = np.flatnonzero(cloth)
    for i in np.flatnonzero(~cloth & used): d = np.linalg.norm(Y[C_] - Y[i], axis=1); m = np.argsort(d)[:4]; w = 1 / (d[m] + .002); W[i] = (W[C_[m]] * w[:, None]).sum(0) / w.sum()
    best = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, best, 1); w /= w.sum(1, keepdims=True); w = np.round(w * 255).astype(int); w[:, 0] += 255 - w.sum(1)
    out = pts.copy(); out[mine, 16:20] = best[of[mine]]; out[mine, 20:24] = w[of[mine]]
    # each closing triangle is painted from its first side's bit of the picture: the sides lie far apart on it
    more, T2, lefts = [], [], set(side[1][0] + side[1][1])
    for t in sew:
        a = [i for i in t if i in lefts] or list(t); base = len(out) + len(more)
        for i in t: r = out[at[i]].copy(); k = min(a, key=lambda q: np.linalg.norm(Y[q] - Y[i])); r[12:16] = (UV[at[k]] + (np.linalg.norm(Y[i] - Y[k]) * np.array([.7, .4]) if k != i else 0)).astype("<f2").view("u1"); more.append(r)
        T2.append([base, base + 1, base + 2])
    # the strips sewn over the middle seam crumpled in a tuck, and the cloth under them is whole now
    wide = np.zeros(n); np.maximum.at(wide, up, np.abs(Y[:, 0])); at_ = of[tri[:, 0]]; strip = (at_ >= 0) & (wide[up[at_]] < .02) & (Y[at_][:, 2] > .8) & ~cloth[at_]; print("strips over the middle seam left out:", strip.sum(), "triangles"); tri = tri[~strip]
    return np.concatenate([out, np.array(more, "u1")]), np.concatenate([tri, np.array(T2, tri.dtype)])


def shape():
    d = np.load(LIGHT + "/shape/light_shape.npz"); out = {}
    for k in ("man", "shut", "open"): out[k], out[k + "Tri"] = loose(*(d[f"{k}:{q}"] for q in ("p", "n", "uv", "layer", "bone", "share", "color")), REACH), d[k + ":tri"].astype("<u4"); assert np.abs(d[k + ":p"]).max() < REACH; (out["man"], out["manTri"]) = sewn(out["man"], unhung(out["man"], out["manTri"], REACH), REACH, d["bones"]) if k == "man" else (out[k], out[k + "Tri"]); print(k, len(out[k]), "points", len(out[k + "Tri"]), "triangles")
    more = {"reach": REACH, "hung": int(d["hung"]), "bones": d["bones"].tolist(), "parent": d["parent"].tolist(), "head": d["head"].round(5).tolist()}; integrated.sew(out, more); write("guy", out, more); src = LIGHT + "/shape/"
    def pic(path, size=N, mode="RGB"): return Image.open(path).convert(mode).resize((size, size), Image.LANCZOS)
    def save(im, name, q): im.save(f"{OUT}/{name}.webp", quality=q, method=6, alpha_quality=60); print(name, os.path.getsize(f"{OUT}/{name}.webp") // 1000, "KB")
    for k in ("skin", "pants", "shirt", "shoe"): save(pic(f"{src}{k}_color.png"), k, 88)
    save(pic(src + "hair_color.png", mode="RGBA"), "hair", 85)
    face = Image.new("RGBA", (N, N)); face.paste(pic(src + "eye_color.png", N // 2, "RGBA"), (0, N // 2)); face.paste(pic(src + "brow_color.png", N // 2, "RGBA"), (N // 2, N // 2)); face.paste(pic(src + "lash_color.png", N // 2, "RGBA"), (0, 0)); save(face, "face", 88)      # light.py put each in its own quarter
    for k, f in (("skin", PICS + "/muscle.png"), ("pants", PICS + "/pants_bumps.png"), ("shirt", PICS + "/shirt_bumps.png"), ("shoe", PICS + "/shoe_bumps.png"), ("weave", src + "weave_bump.png")): save(pic(f, 512 if k == "weave" else N), k + "-bend", 78 if k in ("shoe", "weave") else 90)


def moves():
    d = np.load(LIGHT + "/moves/light_moves.npz"); out, more = {}, {}
    for k in d.files:
        if k.endswith(":q"): n = k[:-2]; out[n + ":q"] = np.round(d[k] * 32767).astype("<i2"); out[n + ":t"] = d[n + ":t"].astype("<f4")
        elif k.endswith(":times"): more[k.split(":")[0][5:]] = d[k].round(3).tolist()
    old = f"{OUT}/moves.bin"; kept = {}
    if os.path.exists(old):      # the recorded walk and run that mocap.py put there stay, unless `handmade` is asked for
        b = gzip.open(old).read(); n = struct.unpack("<I", b[:4])[0]; j = json.loads(b[4:4 + n])
        if "gait" in j and "handmade" not in WANT: kept = {"gait": j["gait"]}; out |= {k: np.frombuffer(b, "<" + t, int(np.prod(size)), 4 + n + at).reshape(size) for k, (t, size, at) in j["arrays"].items() if k.split(":")[0] in j["gait"]}; print("kept the recorded", *j["gait"])
    write("moves", out, {**kept, "times": more, "ring": d["ring"].round(5).tolist(), "bones": d["bones"].tolist(), "parent": d["parent"].tolist(), "head": d["head"].round(5).tolist()})


KIND = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}; WIDE = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
class Glb:
    def __init__(o, path): b = open(path, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; o.j = json.loads(b[20:20 + n]); o.b = b[28 + n:]
    def view(o, i): v = o.j["bufferViews"][i]; return o.b[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]], v.get("byteStride")
    def get(o, i):
        a = o.j["accessors"][i]; t = np.dtype(KIND[a["componentType"]]); w = WIDE[a["type"]]; n = a["count"]; r = np.zeros((n, w), t)
        if "bufferView" in a: b, step = o.view(a["bufferView"]); s = step or t.itemsize * w; r = np.ndarray((n, w), t, b, a.get("byteOffset", 0), (s, t.itemsize)).copy()
        if "sparse" in a: s = a["sparse"]; k = np.frombuffer(o.view(s["indices"]["bufferView"])[0], KIND[s["indices"]["componentType"]], s["count"], s["indices"].get("byteOffset", 0)); r[k] = np.frombuffer(o.view(s["values"]["bufferView"])[0], t, s["count"] * w, s["values"].get("byteOffset", 0)).reshape(-1, w)
        return r / np.iinfo(t).max if a.get("normalized") else r
    def picture(o, i): im = Image.open(io.BytesIO(o.view(o.j["images"][i]["bufferView"])[0])).convert("RGB"); a = np.asarray(im) / 255.; return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)


def readbin(path):
    b = gzip.open(path, "rb").read(); n = struct.unpack_from("<I", b)[0]; j = json.loads(b[4:4+n])
    return j, {k: np.frombuffer(b, "<" + t, int(np.prod(s)), 4+n+a).reshape(s).copy() for k, (t, s, a) in j["arrays"].items()}


def rotation(q):
    x, y, z, w = q / np.linalg.norm(q)
    return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])


def quaternion(R):
    # Symmetric eigenproblem avoids a division by zero at half turns.
    x, y, z = R; K = np.array([[x[0]-y[1]-z[2], x[1]+y[0], x[2]+z[0], z[1]-y[2]], [x[1]+y[0], y[1]-x[0]-z[2], y[2]+z[1], x[2]-z[0]], [x[2]+z[0], y[2]+z[1], z[2]-x[0]-y[1], y[0]-x[1]], [z[1]-y[2], x[2]-z[0], y[0]-x[1], x[0]+y[1]+z[2]]]) / 3
    return np.linalg.eigh(K)[1][:, -1]


def mended(way, Q, bones):
    """Two faults of opening.py in the openings made before 2026-12-31, put right here because making those again means making every canopy again (Ric: "Fix the backwards and wrists").
    His right fingers were curled four times over as he takes the pilot chute's handle: 62 degrees became 248, which is 112 backward. And his arms pulled the toggles down in the recording with his
    fingers held straight up, which broke his wrists: body.js pulls them live, so here his arms wait. The times are opening.py's. An opening made after the script was mended has nothing to put right, and passes through the first part as it is."""
    REACH, GRIP, THROW, LET_GO, UNSTOW, FLYING = .50, .86, .96, 1.20, 5.15, 6.1; at = lambda t: int(round(t * 30)); ease = lambda t, a, b: (lambda x: x * x * (3 - 2 * x))(min(1, max(0, (t - a) / (b - a)))); Q = Q.copy()
    def mix(a, b, k): b = b if a @ b >= 0 else -b; q = a * (1 - k) + b * k; return q / np.linalg.norm(q)
    def turned(q, side): v = q[:3] @ side; return 2 * np.arctan2(v, q[3]) % (2 * np.pi)      # how far round `side`, from 0 to a whole turn
    a, b, held, out, back = at(REACH) - 1, at(LET_GO + .55) + 1, at(GRIP) + 1, at(LET_GO) + 1, at(LET_GO + .06)
    for f in ("index", "middle", "ring", "pinky"):
        j = [bones.index(f"{f}_0{k}_r") for k in (1, 2, 3)]; side = Q[out, j[0], :3]; side = side / np.linalg.norm(side) * (1 if Q[out, j[0], 3] > 0 else -1)      # what it bends about: letting go, 4 x 30 degrees, is the one that is still the right way round
        if turned(Q[held, j[0]], side) < np.pi: continue
        for i in j:
            fist, open_ = [np.append(side * np.sin(g / 2), np.cos(g / 2)) for g in (turned(Q[k, i], side) / 4 for k in (held, out))]; first, last = Q[a, i].copy(), Q[b, i].copy()
            for n in range(a, b): t = n / 30; q = mix(first, fist, ease(t, REACH, GRIP)); q = mix(q, open_, ease(t, THROW + .08, LET_GO)); Q[n, i] = mix(q, last, ease(t, LET_GO + .06, LET_GO + .55))
    if way != "caught":
        a, b = at(UNSTOW) - 1, at(FLYING) + 1
        for i, n in enumerate(bones):
            if n.startswith(("clavicle", "upperarm", "lowerarm", "hand", "thumb", "index", "middle", "ring", "pinky")): first, last = Q[a, i].copy(), Q[b, i].copy(); Q[a:b, i] = [mix(first, last, (k - a) / (b - a)) for k in range(a, b)]
    return Q


def opening_moves():
    """The body and canopy MUST come from the same GLB. Previously light_moves.npz could silently be an older opening (Ric, 2026-12-30). Keep all other moves, including mocap."""
    info, arrays = readbin(f"{OUT}/moves.bin"); sources = {}; C = np.array([[1,0,0], [0,0,-1], [0,1,0]])
    for way in MOVES:
        path = f"{OPEN}/opening_{way}.glb"; g = Glb(path); j = g.j; nodes = j["nodes"]; skin = j["skins"][0]
        by = {x.get("name"): i for i,x in enumerate(nodes)}; ids = [by[b] for b in info["bones"]]; parent = {c:i for i,x in enumerate(nodes) for c in x.get("children", [])}
        inv = {i:m.reshape(4,4).T for i,m in zip(skin["joints"], g.get(skin["inverseBindMatrices"]))}
        tracks = {}
        for a in j["animations"]:
            for c in a["channels"]:
                target = c["target"]; n = target.get("node"); prop = target["path"]
                if n not in ids or prop == "weights": continue
                s = a["samplers"][c["sampler"]]; assert s.get("interpolation", "LINEAR") in ("LINEAR", "STEP")
                tracks[n,prop] = g.get(s["input"]).ravel(), g.get(s["output"]), s.get("interpolation", "LINEAR")
        def value(i, prop, t, default):
            if (i,prop) not in tracks: return np.asarray(nodes[i].get(prop,default), float)
            ts, vs, mode = tracks[i,prop]; k = int(np.clip(np.searchsorted(ts,t,side="right")-1,0,len(ts)-1)); b = min(k+1,len(ts)-1); u = 0 if mode == "STEP" or k == b else np.clip((t-ts[k])/(ts[b]-ts[k]),0,1); a, v = vs[k], vs[b]
            if prop == "rotation" and a @ v < 0: v = -v
            return a*(1-u)+v*u
        last = max(ts[-1] for ts,_,_ in tracks.values()); count = int(round(last*30)); Q, T = [], []
        rig = next(i for i,x in enumerate(nodes) if x.get("name") == "guy"); origin = np.array(nodes[rig].get("translation", [0,0,0]))
        for f in range(count):
            t = (f+1)/30; world = {}
            def matrix(i):
                if i not in world:
                    x = nodes[i]; M = np.array(x["matrix"]).reshape(4,4).T if "matrix" in x else np.eye(4)
                    if "matrix" not in x: M[:3,:3] = rotation(value(i,"rotation",t,[0,0,0,1])) @ np.diag(value(i,"scale",t,[1,1,1])); M[:3,3] = value(i,"translation",t,[0,0,0])
                    world[i] = matrix(parent[i]) @ M if i in parent else M
                return world[i]
            R = [C @ (matrix(i) @ inv[i])[:3,:3] @ C.T for i in ids]
            # Unit rotations only; tiny export scale roundoff is removed by polar decomposition.
            R = [(lambda u,s,v: u@v)(*np.linalg.svd(r)) for r in R]
            q = np.array([quaternion(r if p < 0 else R[p].T @ r) for r,p in zip(R,info["parent"])])
            if Q: q *= np.where(np.sum(q*Q[-1],axis=1)<0,-1,1)[:,None]
            Q.append(q); T.append(C @ (matrix(by["pelvis"])[:3,3]-origin))
        Q = mended(way, np.array(Q), info["bones"]); Q *= np.cumprod(np.vstack([np.ones((1, Q.shape[1])), np.where(np.sum(Q[1:] * Q[:-1], 2) < 0, -1, 1)]), 0)[:, :, None]; arrays[f"open_{way}:q"] = np.round(Q*32767).astype("<i2"); arrays[f"open_{way}:t"] = np.array(T,"<f4")
        sources[way] = hashlib.sha256(open(path,"rb").read()).hexdigest(); print("body",way,count,"frames, same source as canopy")
    info.pop("arrays"); info["openings"] = sources; write("moves",arrays,info)


def ways(P, T):
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); n = np.zeros_like(P); [np.add.at(n, T[:, k], f) for k in range(3)]; return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def steps(a):
    """Each stage as what changed since the one before, all the low bytes and then all the high ones, x, y and z apart: it packs to about half. person.js undoes it."""
    a = a[..., :3]; d = np.concatenate([a[:1], np.diff(a, axis=0)]).transpose(0, 2, 1); return np.ascontiguousarray(d).view("u1").reshape(*d.shape, a.itemsize).transpose(0, 1, 3, 2)


def opening(way):
    g = Glb(f"{OPEN}/opening_{way}.glb"); j = g.j; up = lambda a: np.column_stack([a[:, 0], -a[:, 2], a[:, 1]])      # their Y up to his Z up
    mesh = next(i for i, m in enumerate(j["meshes"]) if m["name"].startswith("canopy")); node = next(i for i, x in enumerate(j["nodes"]) if x.get("mesh") == mesh); s = next((c, a) for a in j["animations"] for c in a["channels"] if c["target"].get("node") == node and c["target"]["path"] == "weights"); s = s[1]["samplers"][s[0]["sampler"]]; when = g.get(s["input"]).ravel(); prims = j["meshes"][mesh]["primitives"]; k = len(prims[0]["targets"]); share = g.get(s["output"]).reshape(len(when), k)
    P, T, C, S, n = [], [], [], [[] for _ in range(k)], 0
    for q in prims:
        a = q["attributes"]; p = g.get(a["POSITION"]).astype(float); P.append(p); T.append(g.get(q["indices"]).reshape(-1, 3).astype(int) + n); n += len(p); m = j["materials"][q["material"]]["pbrMetallicRoughness"]; c = g.get(a["COLOR_0"])[:, :3] * np.array(m.get("baseColorFactor", [1, 1, 1, 1]))[:3]
        if "baseColorTexture" in m: t = m["baseColorTexture"]; i = j["textures"][t["index"]]; i = i.get("source", i.get("extensions", {}).get("EXT_texture_webp", {}).get("source")); im = g.picture(i); h, w, _ = im.shape; uv = g.get(a["TEXCOORD_0"]); tiled = np.ptp(uv, 0).max() > 1.5 or "extensions" in t; c = c * (im.reshape(-1, 3).mean(0) if tiled else im[np.clip((uv[:, 1] % 1 * h).astype(int), 0, h - 1), np.clip((uv[:, 0] % 1 * w).astype(int), 0, w - 1)])
        C.append(c)
        for i, t in enumerate(q["targets"]): S[i].append(p + g.get(t["POSITION"]))
    P, T, C = np.vstack(P), np.vstack(T), np.vstack(C); stages = [np.vstack(x) for x in S] + [P]
    # when each stage is all there is: the last moment its share is 1; the full canopy, when every share is 0. Blender's first frame is 1, which is 0 seconds
    at = [float(when[np.flatnonzero(share[:, i] > .999)[-1]]) - 1 / 30 for i in range(k)] + [float(when[-1]) - 1 / 30]; assert all(b > a for a, b in zip(at, at[1:])), at
    # the wing itself is laid out again in clean rows (wing.py), and goes through the opening with these points
    source = hashlib.sha256(open(f"{OPEN}/opening_{way}.glb","rb").read()).hexdigest();
    X, N, C, kinds, e, T = wing.rebuild([up(p) for p in stages], T, C, at, ways); n = X.shape[1]; assert np.abs(X).max() < SPAN, np.abs(X).max(); pos = np.zeros((k + 1, n, 4), "<i2"); nor = np.zeros((k + 1, n, 4), "i1"); pos[..., :3] = np.round(X / SPAN * 32767); nor[..., :3] = np.round(N * 127)
    print(way, n, "points", len(T), "triangles", k + 1, "stages, from", round(at[0], 2), "to", round(at[-1], 2)); write("open_" + way, {"p": steps(pos), "n": steps(nor), "c": np.column_stack([np.round(np.clip(C, 0, 1) * 255), kinds]).astype("u1"), "e": np.round(np.clip(e, 0, 1) * 65535).astype("<u2"), "tri": T.astype("<u2" if n < 65536 else "<u4")}, {"at": [round(a, 4) for a in at], "span": SPAN, "source": source})


if "shape" in WANT: shape()
if "moves" in WANT: moves()
if "bodies" in WANT: opening_moves()      # only how he moves in them, from the same files as the canopies already here
if "openings" in WANT:
    for w in MOVES:
        if not os.path.exists(f"{OPEN}/opening_{w}.glb"): raise FileNotFoundError("Missing opening_" + w + ".glb; export all five together")
    for w in WAYS: opening(w)
    opening_moves()
