"""His pants and T-shirt: tailored, sewn and hung on him by a real cloth simulation. person.py calls this.

The first try was his own skin puffed out, with pockets and seams painted on. Ric, 2026-12-29: "clothes do not fit well in my opinioon. you didnt
spoend enough time on the clothes themsleves on the details". It clung to him like a leotard. So now the shirt is what a shirt is, a flat front and a
flat back sewn at the edges (`Tee`), and the pants are an even net of cloth over a tailored form, with every pocket, seam, loop and hem a
layer of its own on top (`Pants`).

The free garments were tried and are too crude (the cargo pants have 211 points). Ric, 2026-12-29: "go look at real pants. use real gear as the
mark". So the cut follows real climbing pants: slim, tapered to a 39 cm hem (Rupe Pirenei, size M: 19.5 cm across) that just meets the shoe, a curved
patch pocket, a slanting seam above the knee and a gusset (La Sportiva Roots' photographs). The shirt is a men's medium: 20 inches across, hem
about 12 cm under the waistband. No maker's marks."""
import bmesh, bpy, math
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from mathutils.bvhtree import BVHTree

WAIST, CUFF = 1.035, .105                                                # the pants, metres off the ground


def ramp(x, xs, ys): return float(np.interp(x, xs, ys))


def skin(body, rig):
    """His whole body as he was built (arms out), without MakeHuman's helper shapes, with bone weights."""
    was = rig.data.pose_position; rig.data.pose_position = "REST"; off = [m for m in body.modifiers if m.type in ("SUBSURF",) or m.name == "covered"]
    for m in off: m.show_viewport = False
    bpy.context.view_layer.update(); e = body.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = bpy.data.meshes.new_from_object(e, preserve_all_data_layers=True, depsgraph=bpy.context.evaluated_depsgraph_get()); me.transform(body.matrix_world)
    for m in off: m.show_viewport = True
    joint = {b.name: (rig.matrix_world @ b.head_local, rig.matrix_world @ b.tail_local) for b in rig.data.bones}; rig.data.pose_position = was; bpy.context.view_layer.update(); return me, joint


def tree(me): return BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])


def even(bm, times, keep=0.):
    """Smooths a cloth so that it bridges the dips between muscles. Its edges only slide along themselves."""
    vs = bm.verts[:]; vs_i = {v: i for i, v in enumerate(vs)}; P = np.array([v.co for v in vs]); near = []
    for v in vs: edge = [e.other_vert(v) for e in v.link_edges if e.is_boundary]; near.append([vs_i[w] for w in (edge if v.is_boundary else [e.other_vert(v) for e in v.link_edges])])
    n = max(map(len, near)); I = np.array([a + [a[0]] * (n - len(a)) for a in near]); W = np.array([[1.] * len(a) + [0.] * (n - len(a)) for a in near]); W /= W.sum(1)[:, None]
    for _ in range(times): P = P * (.4 + keep) + (P[I] * W[:, :, None]).sum(1) * (.6 - keep)
    for v, p in zip(vs, P): v.co = p


def outside(bm, bvh, gap):
    """No part of the cloth is nearer the skin than `gap` (a number, or a function of the point)."""
    for v in bm.verts:
        q, n, _, d = bvh.find_nearest(v.co); g = gap(v.co) if callable(gap) else gap; h = (v.co - q).dot(n)
        if h < g: v.co = q + n * g if d < .05 else v.co


def cut(bm, co, no, where=lambda c: True):
    on = [v for v in bm.verts if where(v.co)]; vs = set(on); bmesh.ops.bisect_plane(bm, geom=on + [e for e in bm.edges if vs.issuperset(e.verts)] + [f for f in bm.faces if vs.issuperset(f.verts)], plane_co=co, plane_no=no, clear_outer=True)


def finish(bm, name, rig, me0):
    if name == "pants": bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.0025); largest(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces: f.smooth = True; f.material_index = 0
    me = bpy.data.meshes.new(name); bm.to_mesh(me); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o


def largest(bm):
    seen, best = set(), []
    for v in bm.verts:
        if v in seen: continue
        todo, part = [v], []; seen.add(v)
        while todo:
            q = todo.pop(); part.append(q)
            for e in q.link_edges:
                w = e.other_vert(q)
                if w not in seen: seen.add(w); todo.append(w)
        if len(part) > len(best): best = part
    keep = set(best); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in keep], context="VERTS")


def axis(joint, z):
    """The middle of the left leg at this height."""
    h, k, a = joint["thigh_l"][0], joint["calf_l"][0], joint["foot_l"][0]
    p = h.lerp(k, (h.z - z) / (h.z - k.z)) if z > k.z else k.lerp(a, (k.z - z) / (k.z - a.z)); return p


def form(me, joint):
    """The shape the pants are tailored to: his legs with ease, below the knee plain tapered tubes."""
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if abs(v.co.x) > .30], context="VERTS")
    cut(bm, (0, 0, WAIST + .02), (0, 0, 1)); cut(bm, (0, 0, CUFF - .02), (0, 0, -1)); largest(bm)
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .008], cuts=1, use_grid_fill=True, smooth=0); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .011], cuts=1, use_grid_fill=True, smooth=0); bvh = tree(me); bm.normal_update()
    ease = lambda z: ramp(z, [.08, .20, .34, .50, .62, .80, .92, 1.0], [.016, .020, .017, .024, .024, .022, .016, .006])      # tapered, with room at the knee to step up high
    for v in bm.verts: v.co += v.normal * ease(v.co.z)
    even(bm, 26); bm.normal_update(); outside(bm, bvh, lambda c: ease(c.z) * .75)
    for v in bm.verts:                                                   # below the knee the cloth is a plain round tube, not a calf
        z = v.co.z
        if z < .80:
            s = 1 if v.co.x > 0 else -1; c = axis(joint, z); c = Vector((c.x * s, c.y, z)); d = v.co - c; r = d.length; tube = ramp(z, [.08, .20, .32, .42, .52, .80], [.0655, .0655, .067, .069, .074, .100]); t = ramp(z, [.08, .22, .45, .62, .80], [1, .95, .6, .35, 0]); goal = r + (tube - r) * t; v.co = c + d * (goal / r)
    even(bm, 8); outside(bm, bvh, lambda c: ease(c.z) * .6); bm.normal_update(); t = BVHTree.FromBMesh(bm); bm.free(); return t


def weigh(o, hard, rig):
    """The bone weights of the nearest skin, for the parts that are held and for the start."""
    bpy.context.view_layer.objects.active = o; t = o.modifiers.new("weights", "DATA_TRANSFER"); t.object = hard; t.use_vert_data = True; t.data_types_verts = {"VGROUP_WEIGHTS"}; t.vert_mapping = "POLYINTERP_NEAREST"; t.layers_vgroup_select_src = "ALL"; t.layers_vgroup_select_dst = "NAME"
    was = rig.data.pose_position; rig.data.pose_position = "REST"; bpy.context.view_layer.update(); bpy.ops.object.datalayout_transfer(modifier="weights"); bpy.ops.object.modifier_apply(modifier="weights"); rig.data.pose_position = was
    for g in [g for g in o.vertex_groups if g.name not in rig.data.bones]: o.vertex_groups.remove(g)
    o.modifiers.new("a", "ARMATURE").object = rig


def smooth(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)


# --- fabric you can see: color, roughness and bumps, made with numpy and kept as PNGs beside the Blender file
def png(folder, name, a, color=True):
    a = np.clip(np.nan_to_num(a), 0, 1); a = a if a.ndim == 3 else np.repeat(a[..., None], 3, 2)
    if color: a = np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
    h, w = a.shape[:2]; im = bpy.data.images.new(name, w, h); im.colorspace_settings.name = "sRGB" if color else "Non-Color"; im.pixels.foreach_set(np.dstack([a, np.ones((h, w))]).astype("f4").ravel()); im.filepath_raw = f"{folder}/{name}.png"; im.file_format = "PNG"; im.save(); return im


def bumps(high, across, along):
    """A normal map from heights in metres; `across` and `along` are the size of a pixel, a number or an array."""
    x = (np.roll(high, -1, 1) - np.roll(high, 1, 1)) / (2 * across); y = (np.roll(high, -1, 0) - np.roll(high, 1, 0)) / (2 * along); n = np.dstack([-x, -y, np.ones_like(x)]); return n / np.linalg.norm(n, axis=2, keepdims=True) * .5 + .5


def cloth_look(name, color, rough, normal, weave=None, tile=1, much=1.5, sheen=.0, much_weave=.0006):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; new = t.nodes.new

    def tex(im, uv=None): n = new("ShaderNodeTexImage"); n.image = im; (t.links.new(uv, n.inputs[0]) if uv else None); return n.outputs[0]
    t.links.new(tex(color), b.inputs["Base Color"]); k = new("ShaderNodeNormalMap"); k.uv_map = "UVMap"; k.inputs[0].default_value = much; t.links.new(tex(normal), k.inputs[1]); out = k.outputs[0]
    if hasattr(rough, "pixels"): t.links.new(tex(rough), b.inputs["Roughness"])
    else: b.inputs["Roughness"].default_value = rough
    if weave: g = new("ShaderNodeUVMap"); g.uv_map = "weave"; w = new("ShaderNodeBump"); w.inputs["Strength"].default_value = .5; w.inputs["Distance"].default_value = much_weave; t.links.new(tex(weave, g.outputs[0]), w.inputs["Height"]); t.links.new(out, w.inputs["Normal"]); out = w.outputs[0]
    t.links.new(out, b.inputs["Normal"]); b.inputs["Specular IOR Level"].default_value = .3
    if sheen: b.inputs["Sheen Weight"].default_value = sheen; b.inputs["Sheen Roughness"].default_value = .5
    return m


def dull(name, color, rough): m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough; return m


def shod(joint, rig, folder):
    """Puts the shoes on him."""
    import shoes; c, r, h, girth, long = shoes.paint(); N = len(c); m = cloth_look("suede and rubber", png(folder, "shoe", c), png(folder, "shoe_rough", r, False), png(folder, "shoe_bumps", bumps(h, girth / N, long / N), False)); mats = [m, dull("sole", (.013, .013, .014), .7), dull("laces", (.040, .042, .046), .85)]
    pair = [shoes.fit(joint, rig, s) for s in "lr"]
    for o in pair: [o.data.materials.append(x) for x in mats]
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in pair]; bpy.context.view_layer.objects.active = pair[0]; bpy.ops.object.join(); pair[0].name = "shoes"; return pair[0]


edge = lambda d, w=.0007: np.clip(.5 + d / w, 0, 1)


def noise2(N, power, seed):
    k = np.fft.rfft2(np.random.default_rng(seed).normal(size=(N, N))); a = np.fft.irfft2(k / (np.hypot(np.fft.fftfreq(N)[:, None], np.fft.rfftfreq(N)[None]) + 2 / N) ** power, (N, N)); return a / a.std()


class Sewing:
    """A pattern's own small bumps, in metres, and where it has worn."""
    def __init__(self, N): self.high = np.zeros((N, N)); self.worn = np.zeros((N, N)); self.n = noise2(N, .4, 5)


def twill(N=512, threads=64):                                            # 4 cm of it
    y, x = np.mgrid[:N, :N] / N * threads; return np.clip(.5 + .35 * np.sin((x + y) * math.pi) + .15 * np.sin(x * 2 * math.pi) * .6 + .05 * np.random.default_rng(1).normal(size=(N, N)), 0, 1)


def knit(N=512, wales=40):                                               # 4 cm of it: little v's in columns
    y, x = np.mgrid[:N, :N] / N; c = x * wales; k = np.abs(np.mod(c, 1) - .5) * 2; return np.clip(.5 * np.sin(k * math.pi) + .5 * (.5 + .5 * np.sin((y * 56 + k * .55) * 2 * math.pi)) * .8 + .04 * np.random.default_rng(2).normal(size=(N, N)), 0, 1)


def skins(rig, me, frames):
    """Him, without clothes, at every frame of the walk."""
    o = bpy.data.objects.new("him, frame by frame", me); bpy.context.scene.collection.objects.link(o); o.modifiers.new("a", "ARMATURE").object = rig; out = []
    for f in range(1, frames + 1): bpy.context.scene.frame_set(f); out.append(BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o); return out


def socks(me, rig):
    """Short black socks: his ankles show between shoe and cuff when a leg swings."""
    bm = bmesh.new(); bm.from_mesh(me); cut(bm, (0, 0, .19), (0, 0, 1)); cut(bm, (0, 0, .035), (0, 0, -1)); bmesh.ops.delete(bm, geom=[v for v in bm.verts if abs(v.co.x) > .34], context="VERTS"); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True); bm.normal_update()
    for v in bm.verts: v.co += v.normal * .0025
    even(bm, 3); o = finish(bm, "socks", rig, me); hard = bpy.data.objects.new("skin", me); bpy.context.scene.collection.objects.link(hard); weigh(o, hard, rig); bpy.data.objects.remove(hard); o.data.materials.append(dull("sock", (.012, .012, .014), .95)); return o


def cover(body, me_points):
    """Hides the skin that clothes cover, so that it can never show through. `me_points` is where each of his points is as he was built."""
    g = body.vertex_groups["covered"]; arm = {x.index for x in body.vertex_groups if any(k in x.name for k in ("upperarm", "lowerarm", "hand", "index", "middle", "ring", "pinky", "thumb"))}
    for v, c in zip(body.data.vertices, me_points):
        on = any(x.group in arm and x.weight > .25 for x in v.groups); g.add([v.index], 1, "REPLACE") if not on and c[2] < 1.43 else g.remove([v.index])


def play(o, points, loop=True):
    """One shape key a frame."""
    n = len(points); o.data.vertices.foreach_set("co", points[0].astype("f4").ravel()); o.shape_key_add(name="Basis")
    for f in range(n):
        k = o.shape_key_add(name=f"walk {f + 1}", from_mix=False); k.data.foreach_set("co", points[f].astype("f4").ravel())
        for q in (f, f + 1, f + 2): k.value = float(q == f + 1); k.keyframe_insert("value", frame=q)
        if f == 0 and loop: k.value = 1; k.keyframe_insert("value", frame=n + 1)
    for l in o.data.shape_keys.animation_data.action.layers:
        for c in [c for t in l.strips for b in t.channelbags for c in b.fcurves]:
            for q in c.keyframe_points: q.interpolation = "LINEAR"
