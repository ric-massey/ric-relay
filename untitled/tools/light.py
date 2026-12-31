"""The light version of him, for the game: first half, in Blender. The second half is togame.py.

  blender-launcher --background <opening.blend> --python untitled/tools/light.py -- <opening.npz> <moves folder> <out>

<opening.blend> and <opening.npz> are what `opening.py ... stage` makes: him, his clothes with a share of each bone for every point, and his pack both shut and
open. <moves folder> holds walk/walk.blend, run/run.blend and fall/fall.blend (person.py). Nothing is changed in any of them. <out> gets light.npz and light.log.

Every piece is taken back to his rest pose, thinned (`KEEP`), and given at most four bones a point. The clothes keep the folds they hung in, but no longer move by themselves:
they go with his bones. The pack's colors, dust and all, are painted on to its points, so only his skin, hair, shoes and clothes need pictures.
To bring in a move again after changing it, run both halves again: nothing here is made by hand. Climbing is left out (Ric, 2026-12-30: "climbing is the only thing i want you to hold off on")."""
import ast, bmesh, bpy, math, os, sys, time, traceback
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

NPZ, MOVES, OUT = sys.argv[sys.argv.index("--") + 1:][:3]
os.makedirs(OUT, exist_ok=True); BEGAN = time.time(); sys.stdout = sys.stderr = open(OUT + "/light.log", "w", buffering=1, encoding="utf8")
HERE = os.path.dirname(os.path.abspath(__file__))
KEEP = {"pants": 15000, "shirt": 13000, "shoes": 7000, "socks": 1200, "rig": .13}      # triangles; for the pack, the share of each piece's own
LAYER = {"skin": 0, "pants": 1, "shirt": 2, "shoe": 3, "hair": 4, "face": 5, "weave": 6, "plain": 7}      # which picture a point is painted from: body-skin in land.js
SMALL = {"grommets", "closing loop", "pin", "pin tie", "ring cable", "cable keeper", "stitches", "ring loop", "toggle keeper", "brake line"}      # on the pack, under a flap or too fine to see from behind him
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def coords(me): v = np.empty(len(me.vertices) * 3, "f4"); me.vertices.foreach_get("co", v); return v.reshape(-1, 3).astype(float)
def ways(me): v = np.empty(len(me.vertices) * 3, "f4"); me.vertices.foreach_get("normal", v); return v.reshape(-1, 3).astype(float)
def put(me, V): me.vertices.foreach_set("co", V.astype("f4").ravel()); me.update()
def tree(V): k = KDTree(len(V)); [k.insert(v, i) for i, v in enumerate(V.tolist())]; k.balance(); return k
def nearest(V, to): k = tree(V); return np.array([k.find(v)[1] for v in to.tolist()])


def thin(me, many):
    """The mesh again with about this many triangles; its pictures still fit."""
    o = bpy.data.objects.new("thin", me); bpy.context.scene.collection.objects.link(o); n = sum(len(p.vertices) - 2 for p in me.polygons)
    if many < n: m = o.modifiers.new("d", "DECIMATE"); m.ratio = many / n; m.use_collapse_triangulate = True
    q = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); return q


def groups(o, me):
    """Each point's share of each bone."""
    W = np.zeros((len(me.vertices), len(BONES))); names = [BONES.index(g.name) if g.name in BONES else -1 for g in o.vertex_groups]
    for v in me.vertices:
        for g in v.groups:
            if names[g.group] >= 0: W[v.index, names[g.group]] += g.weight
    return W


def color(mat):
    """What color a material is, and its picture if it has one (as rows of linear color)."""
    b = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"]; pic = None; seen = [b]
    while seen and pic is None:
        s = seen.pop(0)
        for l in s.links:
            if l.from_node.type == "TEX_IMAGE": pic = l.from_node.image
            else: seen += list(l.from_node.inputs)
    if pic is None:                                                      # a plain color, perhaps through the node that lays the dust on it
        n = b.links[0].from_node if b.links else None; own = [i for i in n.inputs if i.type == "RGBA" and not i.links and i.enabled] if n else []; return np.array((own[0] if own else b).default_value[:3]), None
    if pic.name not in PICS: w, h = pic.size; a = np.empty(w * h * 4, "f4"); pic.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., :3]; PICS[pic.name] = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4) if pic.colorspace_settings.name == "sRGB" else a
    return np.ones(3), PICS[pic.name]


PICS = {}


class Heap:
    """Points and triangles, gathered from many pieces."""
    def __init__(o): o.rows, o.tri, o.n = [], [], 0

    def add(o, me, N, W, layer, C, uv=None, drop=(), shift=None):
        """N, W, C: for each point the way it faces, its bones, its color. layer: a number, or one for each material. Points are split where the picture has a seam."""
        me.calc_loop_triangles(); T = np.empty(len(me.loop_triangles) * 3, "i4"); me.loop_triangles.foreach_get("loops", T); m = np.empty(len(me.loop_triangles), "i4"); me.loop_triangles.foreach_get("material_index", m); T = T.reshape(-1, 3)
        keep = ~np.isin(m, list(drop)); T, m = T[keep], m[keep]; li = np.empty(len(me.loops), "i4"); me.loops.foreach_get("vertex_index", li); U = np.zeros((len(li), 2), "f4")
        if me.uv_layers: q = np.empty(len(li) * 2, "f4"); me.uv_layers[uv or 0].data.foreach_get("uv", q); U = q.reshape(-1, 2)
        if shift: U = np.clip(U, 0, 1) * shift[0] + shift[1:]
        lay = np.zeros(len(li), int); lay[T] = (np.array(layer)[np.minimum(m, len(layer) - 1)] if hasattr(layer, "__len__") else np.full(len(m), layer))[:, None]
        used = np.unique(T); key = np.column_stack([li[used], np.round(U[used] * 8192), lay[used]]).astype("i8"); K, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True); loops = used[first]; at = np.full(len(li), -1); at[used] = back.ravel(); v = li[loops]
        w = W[v]; j = np.argsort(-w, 1)[:, :4]; s = np.take_along_axis(w, j, 1); s = s / np.maximum(s.sum(1, keepdims=True), 1e-9); col = C(lay[loops], v, U[loops]) if callable(C) else C[v]
        o.rows.append((coords(me)[v], N[v], U[loops], lay[loops], j, s, col)); o.tri.append(at[T] + o.n); o.n += len(v); return len(T)

    def done(o, name): return {name + ":" + k: np.concatenate([r[i] for r in o.rows]) for i, k in enumerate(("p", "n", "uv", "layer", "bone", "share", "color"))} | {name + ":tri": np.concatenate(o.tri)}


def person(rig, d):
    H = Heap(); dg = bpy.context.evaluated_depsgraph_get(); rest = np.array([np.array(WORLD @ b.matrix_local) for b in rig.data.bones]); R = rest @ np.linalg.inv(d["was"]); white = lambda me: np.ones((len(me.vertices), 3))
    man = bpy.data.objects["Human"]
    for m in man.modifiers: m.show_viewport = m.type in ("ARMATURE", "MASK")
    rig.data.pose_position = "REST"; bpy.context.view_layer.update(); whole = lambda o: bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()), preserve_all_data_layers=True, depsgraph=bpy.context.evaluated_depsgraph_get())
    raw = whole
    def whole(o): q = raw(o); q.transform(o.matrix_world); return q
    me = whole(man); print("skin", H.add(me, ways(me), groups(man, me), LAYER["skin"], white(me)))
    for name, lay, where in (("Human.short01", "hair", None), ("Human.low-poly", "face", (.5, 0, 0)), ("Human.eyebrow010", "face", (.5, .5, 0)), ("Human.eyelashes01", "face", (.5, 0, .5))): o = bpy.data.objects[name]; me = whole(o); print(name, H.add(me, ways(me), groups(o, me), LAYER[lay], white(me), shift=where))
    for name in ("shoes", "socks"):
        o = bpy.data.objects[name]; full = whole(o); W = groups(o, full); V, N = coords(full), ways(full); me = thin(full, KEEP[name]); i = nearest(V, coords(me)); look = [color(m) for m in full.materials]; lay = [LAYER["shoe" if p is not None else "plain"] for _, p in look]; cs = np.array([c for c, _ in look]); by = {l: cs[k] for k, l in enumerate(lay)}
        mi = np.zeros(len(me.vertices), int)
        for p in me.polygons: mi[list(p.vertices)] = p.material_index
        print(name, H.add(me, ways(me), W[i], lay, cs[mi]))
    # what of the pack his clothes have to lie under, in his rest pose
    F, P, n = [], [], 0
    for o in bpy.data.collections["rig shut"].objects:
        if o.name[5:].split(".")[0] in ("back pad", "mudflap", "leg pad", "leg pad front", "lateral", "main lift web", "chest strap", "leg strap"): v = placed(o); P += v.tolist(); F += [tuple(i + n for i in p.vertices) for p in o.data.polygons]; n += len(v)
    lid = BVHTree.FromPolygons(P, F)
    for k in ("pants", "shirt"):
        src = bpy.data.objects[k + " now"].data; h = len(d["w " + k]); W = d["w " + k].astype(float); M = np.einsum("nb,bij->nij", W, R); V = np.einsum("nij,nj->ni", M[:, :3, :3], d["V " + k][:h].astype(float)) + M[:, :3, 3]; In = np.einsum("nij,nj->ni", M[:, :3, :3], d["V " + k][h:].astype(float)) + M[:, :3, 3]; way = unit(V - In); c = 0
        for i in range(h):                                               # pressed in, as pack.press() does it, never by more than 4 cm
            q = lid.ray_cast(Vector(V[i] - way[i] * .036), Vector(way[i]), .0375)
            if q[0]: V[i] += way[i] * (q[3] - .036 - .003); c += 1
        # only its outside, and none of its thread: the stitches are in its bump picture as far as anyone can see from behind him
        n0 = len(src.polygons); big = np.empty(len(src.loops), "i4"); src.loops.foreach_get("vertex_index", big); start = np.empty(n0, "i4"); size = np.empty(n0, "i4"); mi = np.empty(n0, "i4"); src.polygons.foreach_get("loop_start", start); src.polygons.foreach_get("loop_total", size); src.polygons.foreach_get("material_index", mi)
        looks = [color(m) for m in src.materials]; thread = [i for i, m in enumerate(src.materials) if "thread" in m.name]; q = np.empty(len(src.loops) * 2, "f4"); src.uv_layers["UVMap"].data.foreach_get("uv", q); q = q.reshape(-1, 2); pick = [f for f in range(n0) if mi[f] not in thread and big[start[f]:start[f] + size[f]].max() < h]
        full = bpy.data.meshes.new(k); full.from_pydata(V.tolist(), [], [big[start[f]:start[f] + size[f]].tolist() for f in pick]); full.uv_layers.new(name="UVMap").data.foreach_set("uv", np.concatenate([q[start[f]:start[f] + size[f]] for f in pick]).ravel()); [full.materials.append(m) for m in src.materials]; full.polygons.foreach_set("material_index", mi[pick]); full.update()
        loose = bpy.data.meshes.new_from_object(bpy.data.objects.new("x", full)); N = ways(full); me = thin(loose, KEEP[k]); i = nearest(V, coords(me)); flip = np.sum(N[i] * way[i], 1) < 0; Nn = np.where(flip[:, None], -N[i], N[i]); lay = [LAYER[k if p is not None else "plain"] for _, p in looks]; cs = np.array([c_ for c_, _ in looks]); pm = np.zeros(len(me.vertices), int)
        for p in me.polygons: pm[list(p.vertices)] = p.material_index
        print(k, "pressed", c, "points,", H.add(me, Nn, W[i], lay, cs[pm]), "triangles")
    return H.done("man")


def rigged(name):
    H = Heap(); total = 0
    for o in bpy.data.collections[name].objects:
        base = o.name.removeprefix("shut ").split(".")[0]
        if base in SMALL or not len(o.data.polygons): continue
        src = o.data; V = placed(o); W = groups(o, src); wear = np.empty(len(V) * 4, "f4"); src.color_attributes["wear"].data.foreach_get("color", wear); wear = wear.reshape(-1, 4)[:, :3]; n = sum(len(p.vertices) - 2 for p in src.polygons); looks = [(lambda c, p: c if p is None else p.reshape(-1, 3).mean(0))(*color(m)) for m in src.materials]
        me = thin(bare(o), max(60, n * KEEP["rig"])); i = nearest(V, coords(me)); pm = np.zeros(len(me.vertices), int)
        for p in me.polygons: pm[list(p.vertices)] = p.material_index
        hard = [LAYER["plain" if any(k in m.name for k in ("steel", "knurl", "hole", "handle", "cable")) else "weave"] for m in src.materials]; total += H.add(me, ways(me), W[i], hard, np.array(looks)[pm] * wear[i])
    hung = total
    if name == "rig": total += hung_rings(H)
    print(name, total, "triangles", H.n, "points"); return H.done(name.replace("rig shut", "shut").replace("rig", "open")) | ({"hung": np.array(hung * 3)} if name == "rig" else {})      # hung: where the rings' triangles start, for the skydiving rig to use them too (cutaway.js)


def hung_rings(H):
    """The three rings on each shoulder once the canopy is out. opening.py's export leaves them off as too small, and the open pack never had them, so he flew on bare webbing (found 2026-12-31, when Ric
    asked for "an actual real good look" at them). They are taken as they lie at the end of the opening, in line with the risers, and go with his chest."""
    d = np.load(NPZ); back = np.array(WORLD @ bpy.data.objects["guy"].data.bones["spine_03"].matrix_local) @ np.linalg.inv(d["fin_spine"]); top = d["ring_c"][:, 2].max() + .12; total = 0
    for o in bpy.data.collections["open riser"].objects:
        if o.name.split(".")[0] not in ("three-ring", "ring tape", "ring loop"): continue
        V = coords(o.data); wear = np.empty(len(V) * 4, "f4"); o.data.color_attributes["wear"].data.foreach_get("color", wear); wear = wear.reshape(-1, 4)[:, :3]; me = o.data.copy(); b = bmesh.new(); b.from_mesh(me); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z > top], context="VERTS"); b.to_mesh(me); b.free()      # not the small ring higher up, on the back riser
        n = sum(len(p.vertices) - 2 for p in me.polygons); me = thin(me, n * .4); i = nearest(V, coords(me)); put(me, coords(me) @ back[:3, :3].T + back[:3, 3]); W = np.zeros((len(i), len(BONES))); W[:, BONES.index("spine_03")] = 1; c, p = color(o.data.materials[0])
        total += H.add(me, ways(me), W, LAYER["plain" if "steel" in o.data.materials[0].name else "weave"], (c if p is None else p.reshape(-1, 3).mean(0)) * wear[i])
    print("rings", total, "triangles"); return total


def bare(o):
    me = o.data.copy(); q = bpy.data.objects.new("b", me); q.shape_key_clear(); put(me, placed(o)); return me
def placed(o):
    """Where its points are in his rest pose. The open pack is as it hangs with its flaps open."""
    a = coords(o.data) if not o.data.shape_keys else key(o); w = np.array(o.matrix_world); return a @ w[:3, :3].T + w[:3, 3]
def key(o): k = o.data.shape_keys.key_blocks; b = k["open"] if o.name in bpy.data.collections["rig"].objects and "open" in k else k[0]; a = np.empty(len(o.data.vertices) * 3, "f4"); b.data.foreach_get("co", a); return a.reshape(-1, 3).astype(float)


def stood(rig):
    """How far each bone is turned from his rest pose, as seen from the bone it hangs from, and where his pelvis is."""
    bpy.context.view_layer.update(); w = rig.matrix_world; G = [(w @ p.matrix @ b.matrix_local.inverted() @ w.inverted()).to_quaternion() for p, b in zip(rig.pose.bones, rig.data.bones)]; return [[*(q if b.parent is None else G[BONES.index(b.parent.name)].inverted() @ q)] for b, q in zip(rig.data.bones, G)], (w @ rig.pose.bones["pelvis"].head)[:]


def moves(rig, d):
    rig.data.pose_position = "POSE"; hidden = [o for o in bpy.data.objects if o.type == "MESH"]; out = {}
    for o in hidden: o.hide_viewport = True
    def keep(name, poses): Q = np.array([p[0] for p in poses])[..., [1, 2, 3, 0]]; out[name + ":q"], out[name + ":t"] = Q.astype("f4"), np.array([p[1] for p in poses]).astype("f4"); print("move", name, len(poses), "frames")
    rig.animation_data_clear()
    for n in ("walk", "run", "fall"):
        with bpy.data.libraries.load(f"{MOVES}/{n}/{n}.blend") as (a, b): b.actions = [x for x in a.actions if x == n]
        for p in rig.pose.bones: p.rotation_mode = "QUATERNION"; p.matrix_basis = Matrix()
        rig.animation_data_create(); act = b.actions[0]; rig.animation_data.action = act
        if act.slots and rig.animation_data.action_slot is None: rig.animation_data.action_slot = act.slots[0]
        last = int(round(act.frame_range[1])); got = []
        for f in range(1, last): bpy.context.scene.frame_set(f); got.append(stood(rig))
        keep(n, got)
    rig.animation_data_clear()
    for way in ("belly", "dive", "back", "feet", "caught"):
        got = []
        for A in d[way + ":track"]:
            for b, v in zip(rig.pose.bones, A): b.matrix_basis = Matrix.Translation(v[:3]) @ Quaternion(v[3:]).to_matrix().to_4x4()
            got.append(stood(rig))
        keep("open_" + way, got); out[f"open_{way}:times"] = np.array([float(d[way + ":tight"]), float(d[way + ":stretch"])])
    src = open(HERE + "/person.py", encoding="utf8").read(); STAND = ast.literal_eval(next(l for l in src.splitlines() if l.startswith("STAND = "))[8:])
    for p in rig.pose.bones: p.matrix_basis = Matrix()
    for b, axis, deg in STAND: bpy.context.view_layer.update(); p = rig.pose.bones[b]; X = WORLD @ p.matrix; at = Matrix.Translation(X.translation); p.matrix = WORLD.inverted() @ at @ Matrix.Rotation(math.radians(deg), 4, axis) @ at.inverted() @ X
    keep("stand", [stood(rig)])
    F = np.linalg.inv(d["fin_spine"]); c = d["ring_c"].mean(0); out["ring"] = (np.array(WORLD @ rig.data.bones["spine_03"].matrix_local) @ F @ np.r_[c, 1])[:3]; return out      # the middle of the two big rings, on him in his rest pose: the canopy hangs from there


def pictures():
    """The pictures his skin, hair, shoes and clothes are painted from, saved plain for togame.py."""
    out = {}
    for m, k in (("Human.body", "skin"), ("climbing twill", "pants"), ("jersey", "shirt"), ("suede and rubber", "shoe"), ("Human.short01", "hair"), ("Human.low-poly", "eye"), ("Human.eyebrow010", "brow"), ("Human.eyelashes01", "lash")):
        for n in bpy.data.materials[m].node_tree.nodes:
            if n.type != "TEX_IMAGE" or not n.image: continue
            i = n.image; f = os.path.basename(i.filepath.replace("\\", "/")); kind = "bump" if "bumps" in f or "muscle" in f else "color" if not any(q in f for q in ("rough", "twill", "knit")) else None
            if kind and f"{k}_{kind}" not in out: i.filepath_raw = f"{OUT}/{k}_{kind}.png"; i.file_format = "PNG"; i.save(); out[f"{k}_{kind}"] = 1
    i = bpy.data.images.get("cordura_n") or next(x for x in bpy.data.images if x.name.startswith("cordura_n")); i.filepath_raw = OUT + "/weave_bump.png"; i.file_format = "PNG"; i.save(); print("pictures", list(out))


try:
    rig = bpy.data.objects["guy"]; WORLD = rig.matrix_world.copy(); print("his own place", [[round(v, 4) for v in r] for r in WORLD])
    BONES = [b.name for b in rig.data.bones]; d = dict(np.load(NPZ)); assert BONES == [str(b) for b in d["bones"]]; out = {"bones": np.array(BONES), "parent": np.array([BONES.index(b.parent.name) if b.parent else -1 for b in rig.data.bones]), "head": np.array([(WORLD @ b.head_local)[:] for b in rig.data.bones])}
    only = os.environ.get("ONLY", "")
    if only != "moves": pictures(); out |= person(rig, d); print("him", round(time.time() - BEGAN), "s"); out |= rigged("rig shut") | rigged("rig"); print("packs", round(time.time() - BEGAN), "s")
    if only != "shape": out |= moves(rig, d)
    np.savez(OUT + "/light" + ("_" + only if only else "") + ".npz", **out); print("done", round(time.time() - BEGAN), "s")
except Exception: traceback.print_exc()
