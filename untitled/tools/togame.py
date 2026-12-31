"""The light version of him, for the game: second half, in plain Python with numpy and Pillow. The first is light.py.

  python untitled/tools/togame.py <light.py's out> <pictures folder> <openings folder> <untitled/person> [shape] [moves] [openings]

<pictures folder> is where person.py left pants_bumps.png and the rest (moves/walk). <openings folder> holds opening_<way>.glb, from opening.py's export. Name one or more of
the three to make only those: after changing a move, `moves` is enough. Writes guy.bin (him and his two packs), moves.bin, open_<way>.bin (the canopy
coming out, in stages) and the pictures. A .bin is gzip round: the length of a list, the list (JSON: what each array is, its type and where it starts), the arrays. person.js reads them."""
import gzip, hashlib, io, json, os, struct, sys
import numpy as np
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


def shape():
    d = np.load(LIGHT + "/shape/light_shape.npz"); out = {}
    for k in ("man", "shut", "open"): out[k], out[k + "Tri"] = loose(*(d[f"{k}:{q}"] for q in ("p", "n", "uv", "layer", "bone", "share", "color")), REACH), d[k + ":tri"].astype("<u4"); assert np.abs(d[k + ":p"]).max() < REACH; print(k, len(out[k]), "points", len(out[k + "Tri"]), "triangles")
    write("guy", out, {"reach": REACH, "bones": d["bones"].tolist(), "parent": d["parent"].tolist(), "head": d["head"].round(5).tolist()}); src = LIGHT + "/shape/"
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
        arrays[f"open_{way}:q"] = np.round(np.array(Q)*32767).astype("<i2"); arrays[f"open_{way}:t"] = np.array(T,"<f4")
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
    pos = np.zeros((k + 1, n, 4), "<i2"); nor = np.zeros((k + 1, n, 4), "i1"); same = np.unique(np.round(P, 5), axis=0, return_inverse=True)[1].ravel(); order = np.zeros(same.max() + 1, int); order[same] = np.arange(n)
    for i, p in enumerate(stages): assert np.abs(p).max() < SPAN, np.abs(p).max(); p = up(p); pos[i, :, :3] = np.round(p / SPAN * 32767); nor[i, :, :3] = np.round(ways(p, order[same][T])[order[same]] * 127)      # points split at a seam share one way
    source = hashlib.sha256(open(f"{OPEN}/opening_{way}.glb","rb").read()).hexdigest()
    print(way, n, "points", len(T), "triangles", k + 1, "stages, from", round(at[0], 2), "to", round(at[-1], 2)); write("open_" + way, {"p": steps(pos), "n": steps(nor), "c": np.column_stack([half(C), np.full(n, 255, "u1")]), "tri": T.astype("<u2" if n < 65536 else "<u4")}, {"at": [round(a, 4) for a in at], "span": SPAN, "source": source})


if "shape" in WANT: shape()
if "moves" in WANT: moves()
if "openings" in WANT:
    for w in MOVES:
        if not os.path.exists(f"{OPEN}/opening_{w}.glb"): raise FileNotFoundError("Missing opening_" + w + ".glb; export all five together")
    for w in WAYS: opening(w)
    opening_moves()
