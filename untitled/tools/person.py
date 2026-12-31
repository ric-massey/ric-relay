"""Makes the 6 ft guy, in Blender, out of MakeHuman's parts (the MPFB add-on). Every part used is CC0.

  blender-launcher --background --python untitled/tools/person.py -- <mpfb data> <out folder> [walk | run | fall | climbing | stand | climb] [film]

<mpfb data> is MPFB's own data folder once these packs are loaded into it: makehuman_system_assets, skins01, skins02, hair01,
eyebrows01, eyelashes01 (static.makehumancommunity.org/assets/assetpacks). The CC-BY packs are not used: they need a credit.
<out folder> gets the Blender file, its textures and, if asked, pictures. `walk`, `run`, `fall` and `climbing` are
loops with his clothes simulated, from six minutes each; `film` draws every frame. `climb` is an old still pose. Prints go to <out folder>/person.log, because
the Microsoft Store's Blender shows none. MPFB must be installed in a SHORT folder: in the Store's own, its longest file
names reach Windows' limit of 260 letters and "do not exist".
"""
import bmesh, bpy, math, os, sys, time, traceback
import numpy as np
from importlib import import_module
from mathutils import Matrix, Quaternion, Vector, noise
from mathutils.bvhtree import BVHTree

DATA, OUT = sys.argv[sys.argv.index("--") + 1:][:2]
PICTURES = any(k in sys.argv for k in ("climb", "stand", "walk", "run", "fall", "climbing"))
HERE = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/"); sys.path.insert(0, HERE); sys.dont_write_bytecode = True; import gait, fabric, moves, running, types
BEGAN = time.time()
TALL = 1.8288                                                            # 6 ft
OUT = os.path.abspath(OUT).replace("\\", "/"); os.makedirs(OUT, exist_ok=True)
sys.stdout = sys.stderr = open(OUT + "/person.log", "w", buffering=1, encoding="utf8")


def mpfb(path, name):
    root = next(m for m in sys.modules if m.startswith("bl_ext.") and m.endswith(".mpfb"))
    return getattr(import_module(root + "." + path), name)


def only(folder, end):
    return folder + "/" + next(f for f in sorted(os.listdir(folder)) if f.endswith(end))


# --- textures: read and written with Blender's own image code, so nothing else needs installing
def read(path):
    im = bpy.data.images.load(path); im.colorspace_settings.name = "Non-Color"; w, h = im.size
    a = np.empty(w * h * 4, "f4"); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)


def write(name, a):
    h, w = a.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True); im.colorspace_settings.name = "Non-Color"
    im.pixels.foreach_set(np.clip(a, 0, 1).astype("f4").ravel()); im.filepath_raw = OUT + "/" + name + ".png"; im.file_format = "PNG"; im.save(); bpy.data.images.remove(im)
    return OUT + "/" + name + ".png"


def soft(a, r):                                                          # three box blurs, near enough a round one
    for _ in range(3):
        for ax in (0, 1):
            c = np.cumsum(np.concatenate([np.repeat(a.take([0], ax), r + 1, ax), a, np.repeat(a.take([-1], ax), r, ax)], ax), ax, dtype="f8")
            n = c.shape[ax]; a = (c.take(range(2 * r + 1, n), ax) - c.take(range(0, n - 2 * r - 1), ax)) / (2 * r + 1)
    return a


def shape(body):
    """Where his skin really is. The mesh's own points are MakeHuman's average person; his shape is in sliders on top."""
    k = body.shape_key_add(name="now", from_mix=True); c = [p.co.copy() for p in k.data]; body.shape_key_remove(k); return c


def spread(mesh, where, inside, size):
    """A soft mask in the skin's own flat layout: 1 where the body's points pass `inside`."""
    n = 256; g = np.zeros((n, n)); uv = mesh.uv_layers.active.data
    for l in mesh.loops:
        if inside(where[l.vertex_index]): u = uv[l.index].uv; g[min(n - 1, int(u.y * n)), min(n - 1, int(u.x * n))] = 1
    g = np.clip(soft(g, 2) * 30, 0, 1); g = soft(g, 1); i = np.arange(size) * n // size; return soft(g[i][:, i], size // n)


def textures(mesh, where):
    skins = DATA + "/skins/"
    face = spread(mesh, where, lambda c: c.z > 1.55 and abs(c.x) < .13, 2048)[..., None]
    # muscles: aksel_skin's surface map. Its face is an old man's, so there it is turned well down
    n = read(skins + "mindfront_aksel_skin/Aksel_Skin_NRM.png"); v = n[..., :3] * 2 - 1; low = np.stack([soft(v[..., i], 3) for i in range(2)], 2); v[..., :2] = (low * 1.4 + (v[..., :2] - low) * .3) * (1 - .93 * face); v /= np.linalg.norm(v, axis=2, keepdims=True)
    n[..., :3] = v * .5 + .5; n[..., 3] = 1; muscle = write("muscle", n)
    dip = np.gradient(v[..., 0], axis=1) + np.gradient(v[..., 1], axis=0); dip = soft(dip, 2); dip = np.clip(dip / (dip.std() * 3), -1, 1)[..., None] * (1 - face)      # + on a ridge or - in a groove
    # color: a young skin and a little of aksel's on the body, tanned, a touch darker in the grooves
    y = read(only(skins + "young_caucasian_male2", ".png")); k = read(skins + "mindfront_aksel_skin/Aksel_Skin_diffuse.png")[..., :3]; c = y[..., :3]
    c = c * (.6 + .4 * face) + k * .4 * (1 - face); wide = np.stack([soft(c[..., i], 70) for i in range(3)], 2); c = c * (1 + (np.clip(np.median(wide, axis=(0, 1)) / np.maximum(wide, .05), .75, 1.35) - 1) * .7 * (1 - face))      # his knees and shins came out red
    c = np.clip(c, 0, 1) ** 1.25 * np.array([.90, .77, .67]); c = c * (1 + .03 * dip)
    y[..., :3] = c; y[..., 3] = 1; skin = write("skin", y)
    e = read(DATA + "/eyes/materials/brownlight_eye.png"); eye = write("eye", e)
    h = read(only(DATA + "/hair/short01", "diffuse.png")); g = h[..., :3] @ np.array([.3, .59, .11]); h[..., :3] = np.array([.13, .095, .075]) * (g / max(.05, np.median(g[h[..., 3] > .5])))[..., None] ** 1.2; hair = write("hair", h)
    return dict(muscle=muscle, skin=skin, eye=eye, hair=hair)


def paint(mat, png, normal=None):
    for n in mat.node_tree.nodes:
        if n.type != "TEX_IMAGE" or not n.image: continue
        name = n.image.name.lower(); bump = any(k in name for k in ("norm", "nrm", "bump"))
        if bump and normal: n.image = bpy.data.images.load(normal, check_existing=True); n.image.colorspace_settings.name = "Non-Color"
        elif not bump and not any(k in name for k in ("_ao", "spec")): n.image = bpy.data.images.load(png, check_existing=True)


def plain(name, color, rough):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough; return m


both = lambda n, v: {"l-" + n: v, "r-" + n: v}
# Solved, not judged by eye (Ric: "lats too big shoulders too wide research human anatomy"): chest 94 cm, waist 79, neck 38.5, forearm 30,
# relaxed arm 33, thigh 56, calf 38, which is an international climber (Draga et al. 2025, PMC12611891 and PMC12198683) made 6 ft tall. PERSON.md has the table.
SHAPE = {"torso-muscle-dorsi-incr": .26, "torso-muscle-pectoral-incr": .33, "torso-scale-depth-incr": .39, "measure-shoulder-dist-decr": .44, "measure-waist-circ-incr": .10, "stomach-tone-incr": .8, "pelvis-tone-incr": .6, "neck-scale-horiz-decr": .72, "neck-scale-depth-decr": .9,
         **both("lowerarm-scale-horiz-incr", .25), **both("lowerarm-scale-depth-incr", 1), **both("lowerarm-muscle-incr", 1), **both("lowerarm-fat-decr", .3), **both("upperarm-muscle-incr", .76), **both("upperarm-shoulder-muscle-incr", .32), **both("upperarm-fat-decr", .4),
         **both("upperleg-muscle-incr", .62), **both("lowerleg-muscle-incr", .22), "chin-width-incr": .25, "chin-bones-incr": .35, "head-rectangular": .2, **both("cheek-bones-incr", .3)}


def build():
    Human, Target, Obj = mpfb("services.humanservice", "HumanService"), mpfb("services.targetservice", "TargetService"), mpfb("services.objectservice", "ObjectService")
    Props = mpfb("entities.objectproperties", "HumanObjectProperties")
    m = Target.get_default_macro_info_dict(); m.update(gender=1.0, age=0.56, muscle=0.88, weight=0.33, proportions=0.5); m["race"].update(african=0., asian=0., caucasian=1.)      # the peak of human fitness, but lean: a climber, not a bodybuilder
    body = Human.create_human(macro_detail_dict=m)
    for k, v in SHAPE.items(): Target.load_target(body, Target.target_full_path(k), weight=v, name=k)

    def tall():
        e = body.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); z = [v.co.z for v in me.vertices]; e.to_mesh_clear(); return max(z) - min(z)
    lo, hi = .2, .95                                                     # MakeHuman's height is a slider, not a length: feel for 6 ft
    for _ in range(10):
        mid = (lo + hi) / 2; Props.set_value("height", mid, entity_reference=body); Target.reapply_macro_details(body); bpy.context.view_layer.update()
        lo, hi = (mid, hi) if tall() < TALL else (lo, mid)
    print("height", tall())
    low = Obj.get_lowest_point(body); rig = Human.add_builtin_rig(body, "game_engine"); rig.location.z -= low; rig.name = "guy"; bpy.context.view_layer.update()
    print('body', round(time.time() - BEGAN), 's'); look = textures(body.data, shape(body)); aksel = DATA + "/skins/mindfront_aksel_skin"
    Human.set_character_skin(only(aksel, ".mhmat"), body, skin_type="GAMEENGINE"); paint(body.data.materials[0], look["skin"], look["muscle"])
    for n in body.data.materials[0].node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            for l in list(n.inputs["Roughness"].links): body.data.materials[0].node_tree.links.remove(l)
            n.inputs["Roughness"].default_value = .62
    print('textures', round(time.time() - BEGAN), 's')
    for kind, name, typ in [("eyes", "low-poly", "Eyes"), ("eyebrows", "eyebrow010", "Eyebrows"), ("eyelashes", "eyelashes01", "Eyelashes"), ("hair", "short01", "Hair")]:
        o = Human.add_mhclo_asset(only(f"{DATA}/{kind}/{name}", ".mhclo"), body, asset_type=typ, subdiv_levels=0, material_type="GAMEENGINE")
        if kind == "eyes": paint(o.data.materials[0], look["eye"])
        if kind == "hair": paint(o.data.materials[0], look["hair"])
        for x in [x for x in body.modifiers if x.name.startswith("Delete")]: body.modifiers.remove(x)      # MakeHuman hides all the skin under its shirt, which he is not wearing
    body.vertex_groups.new(name="covered")                               # skin under his clothes is left out; `cover` in clothes.py says which
    k = body.modifiers.new("covered", "MASK"); k.vertex_group = "covered"; k.invert_vertex_group = True
    for p in body.data.polygons: p.use_smooth = True
    s = body.modifiers.new("smooth", "SUBSURF"); s.levels = 0; s.render_levels = 1
    print('dressed', round(time.time() - BEGAN), 's'); return rig, body


def turn(rig, bone, axis, deg):
    """Turns a bone about one of the WORLD's axes, where its joint is: X is his left, -Y is ahead of him, Z is up."""
    bpy.context.view_layer.update(); p = rig.pose.bones[bone]; W = rig.matrix_world @ p.matrix; at = Matrix.Translation(W.translation)
    p.matrix = rig.matrix_world.inverted() @ at @ Matrix.Rotation(math.radians(deg), 4, axis) @ at.inverted() @ W; bpy.context.view_layer.update()


def pose(rig, turns):
    for p in rig.pose.bones: p.matrix_basis = Matrix()
    for t in turns: turn(rig, *t)


STAND = [("clavicle_l", "Y", 7), ("clavicle_r", "Y", -7), ("upperarm_l", "Y", 24), ("upperarm_r", "Y", -24), ("upperarm_l", "X", 6), ("upperarm_r", "X", 6), ("lowerarm_l", "Y", 7), ("lowerarm_r", "Y", -7), ("hand_l", "Z", 25), ("hand_r", "Z", -25), ("thigh_l", "Y", 7), ("thigh_r", "Y", -7), ("foot_l", "Y", -5), ("foot_r", "Y", 5)]


def at(rig, bone, tail=False):
    bpy.context.view_layer.update(); p = rig.pose.bones[bone]; return rig.matrix_world @ (p.tail if tail else p.head)


def swing(rig, bone, q):
    """Turns a bone where it stands by a quaternion in the world."""
    bpy.context.view_layer.update(); p = rig.pose.bones[bone]; W = rig.matrix_world @ p.matrix; o = Matrix.Translation(W.translation); p.matrix = rig.matrix_world.inverted() @ o @ q.to_matrix().to_4x4() @ o.inverted() @ W; bpy.context.view_layer.update()


def reach(rig, upper, lower, end, goal, bend):
    """Puts a hand or foot exactly at `goal`, with the elbow or knee toward `bend`. The game will need this same sum."""
    goal, bend = Vector(goal), Vector(bend); a = at(rig, upper); b = at(rig, lower); c = at(rig, end); u, v = (b - a).length, (c - b).length; way = goal - a; d = min(way.length, (u + v) * .998)
    if way.length > d: print("short by", round(way.length - d, 3), end)
    way.normalize(); out = (bend - way * bend.dot(way)).normalized(); x = (u * u - v * v + d * d) / (2 * d); knee = a + way * x + out * math.sqrt(max(0, u * u - x * x))
    swing(rig, upper, (b - a).rotation_difference(knee - a)); b, c = at(rig, lower), at(rig, end); swing(rig, lower, (c - b).rotation_difference(a + way * d - b))


def face(rig, bone, along, across, to_along, to_across):
    """Turns a hand, foot or head so that `along` and `across`, two ways it has now, point the ways given."""
    def frame(a, b): a = Vector(a).normalized(); b = Vector(b); b = (b - a * b.dot(a)).normalized(); return Matrix((a, b, a.cross(b))).transposed()
    swing(rig, bone, (frame(to_along, to_across) @ frame(along, across).transposed()).to_quaternion())


def hand(rig, s, fingers, palm, curl, thumb=15, fan=(1, 1, 1, 1), close=0):
    """Points the fingers and the palm, then curls each finger's three joints. `fan` is each finger's share of the curl, first finger to little one, and
    `close` brings them together. Ric, 2026-12-30: "phocus on hands and arms too lol": fingers all bent alike and spread apart looked like a claw."""
    k = at(rig, "middle_01_" + s) - at(rig, "hand_" + s); side = at(rig, "index_01_" + s) - at(rig, "pinky_01_" + s); n = k.cross(side) * (1 if s == "l" else -1); lower = rig.pose.bones["lowerarm_" + s]; rest = rig.pose.bones["hand_" + s].matrix_basis.copy()
    face(rig, "hand_" + s, k, n, fingers, palm); q = rig.pose.bones["hand_" + s].matrix_basis.to_quaternion(); roll = 2 * math.atan2(q.y, q.w); roll = (roll + math.pi) % (2 * math.pi) - math.pi; print("wrist roll", s, round(math.degrees(roll)))
    way = (at(rig, "hand_" + s) - at(rig, "lowerarm_" + s)).normalized(); rig.pose.bones["hand_" + s].matrix_basis = rest; swing(rig, "lowerarm_" + s, Quaternion(way, roll * .7))      # a palm turns over with the whole forearm, not at the wrist
    k = at(rig, "middle_01_" + s) - at(rig, "hand_" + s); side = at(rig, "index_01_" + s) - at(rig, "pinky_01_" + s); face(rig, "hand_" + s, k, k.cross(side) * (1 if s == "l" else -1), fingers, palm); bpy.context.view_layer.update()
    along = lambda f: (at(rig, f"{f}_02_{s}") - at(rig, f"{f}_01_{s}")).normalized(); mid = along("middle")
    for f in ("index", "ring", "pinky") if close else (): d = along(f); swing(rig, f"{f}_01_{s}", d.rotation_difference(d.lerp(mid, close)))
    for f, share in zip(("index", "middle", "ring", "pinky"), fan):
        for j, deg in enumerate(curl, 1):
            deg *= share; side = at(rig, "index_01_" + s) - at(rig, "pinky_01_" + s); swing(rig, f"{f}_0{j}_{s}", Quaternion(side.normalized(), math.radians(deg) * (-1 if s == "l" else 1)))
    for j in (2, 3): side = at(rig, "index_01_" + s) - at(rig, "pinky_01_" + s); swing(rig, f"thumb_0{j}_{s}", Quaternion((at(rig, "middle_01_" + s) - at(rig, "hand_" + s)).normalized(), math.radians(thumb) * (1 if s == "l" else -1)))


def tuck(rig, s):
    """Lays the thumb against the side of the first finger, as it is in a grip or a fist."""
    a = at(rig, "thumb_01_" + s); goal = at(rig, "index_02_" + s, True) + (at(rig, "index_01_" + s) - at(rig, "pinky_01_" + s)).normalized() * .012; swing(rig, "thumb_01_" + s, (at(rig, "thumb_03_" + s, True) - a).rotation_difference(goal - a))


def foot(rig, s, toes, sole):
    a, b = at(rig, "foot_" + s), at(rig, "ball_" + s); k = b - a; face(rig, "foot_" + s, k, (0, 0, -1), toes, sole)


WALL = -.62                                                              # the wall stands on his right, this far from where he starts


HOLDS = [(0, 1.50, .085), (.25, 1.40, .04), (.16, .37, .045)]            # hand, right foot, left foot: how far along the wall, how high, how deep an edge


def rock(y, z):
    """How far out the wall is here: rough rock, with an edge under each of the three holds."""
    p = Vector((y, z, 3)); x = WALL - .02 + .05 * noise.fractal(p * 1.1, 1, 2, 4) + .010 * noise.fractal(p * 7, 1, 2, 3)
    for hy, hz, deep in HOLDS:
        a = max(0, 1 - ((y - hy) / .11) ** 4); d = hz - z; x += deep * a * (0 if d < -.012 else min(1, (d + .012) / .024)) * math.exp(-max(0, d) / .10)
    return x


def facing(rig, bone, ahead, up, share=1):
    """Turns his head (or neck, part of the way) so that he looks `ahead`."""
    bpy.context.view_layer.update(); now = (rig.matrix_world @ rig.pose.bones[bone].matrix).to_3x3() @ (rig.matrix_world @ rig.data.bones[bone].matrix_local).to_3x3().inverted(); a, u = now @ Vector((0, -1, 0)), now @ Vector((0, 0, 1))
    if share < 1: ahead = a.normalized().lerp(Vector(ahead).normalized(), share); up = u.normalized().lerp(Vector(up).normalized(), share)
    face(rig, bone, a, u, ahead, up)


def climb(rig):
    """Hanging off one straight arm, a foot up beside his hand, looking for the next hold. From a photograph Ric sent.

    Built in the order the weight goes: hips turned in to the wall, chest twisted back out of it, then the whole body moved until the
    holding arm is stretched straight, then the feet. Hands and feet are placed by their TIPS, which are what touch the rock."""
    pose(rig, [])
    for v in rig.pose.bones: v.rotation_mode = "QUATERNION"
    for b, ax, d in [("pelvis", "Z", -40), ("pelvis", "Y", -2), ("pelvis", "X", 0), ("spine_01", "Z", 12), ("spine_02", "Z", 15), ("spine_03", "Z", 15), ("spine_01", "Y", 11), ("spine_02", "Y", 12), ("spine_03", "Y", 10), ("spine_02", "X", 5), ("spine_03", "X", 3),
                     ("clavicle_r", "Y", 20), ("clavicle_r", "Z", 6), ("clavicle_l", "Y", 6), ("clavicle_l", "X", -4)]: turn(rig, b, ax, d)
    (hy, hz, hd), (ry, rz, rd), (ly, lz, ld) = HOLDS; root = rig.pose.bones["pelvis"]
    tip = Vector((rock(hy, hz + .03) + .012, hy, hz + .010)); wrist = tip + Vector((.13, 0, -.05)); arm = at(rig, "hand_r") - at(rig, "lowerarm_r"); long = arm.length + (at(rig, "lowerarm_r") - at(rig, "upperarm_r")).length; first = {b: rig.pose.bones[b].matrix_basis.copy() for b in rig.pose.bones.keys() if b.endswith("_r") and b[:4] in ("uppe", "lowe", "hand", "inde", "midd", "ring", "pink", "thum")}
    for _ in range(4):
        for b, m in first.items(): rig.pose.bones[b].matrix_basis = m
        move = wrist + Vector((.95, .06, -.24)).normalized() * long * .985 - at(rig, "upperarm_r"); root.matrix = rig.matrix_world.inverted() @ Matrix.Translation(move) @ rig.matrix_world @ root.matrix
        reach(rig, "upperarm_r", "lowerarm_r", "hand_r", wrist, (0, .5, -1)); hand(rig, "r", (-.76, -.26, .58), (-.60, 0, -.80), (28, 62, 34), 0); tuck(rig, "r"); wrist = wrist + tip - at(rig, "middle_03_r", True)
    fingers(rig, hy, hz)
    # knees are given as places, from the hand: a photograph hides how far off the rock a knee is, and a first try had it nearly touching
    for s, y, z, toes, sole, knee in (("r", ry, rz, (-.80, -.12, .42), (-.55, 0, -.80), (.14, .55, -.58)), ("l", ly, lz, (-.80, -.10, -.42), (-.42, 0, -.85), (.30, -.20, -.80))):
        end = Vector((rock(y, z + .03) + .025, y, z + .022)); ankle = end + Vector((.17, 0, .05))
        for turn_ in range(14):
            reach(rig, "thigh_" + s, "calf_" + s, "foot_" + s, ankle, tip + Vector(knee) - at(rig, "thigh_" + s)); foot(rig, s, toes, sole); ankle = ankle + end - at(rig, "ball_" + s, True)
            if turn_ in (4, 7, 10): end.x -= shoe_gap(rig, s) + .002                 # pressed 2 mm in, as rubber is
    reach(rig, "upperarm_l", "lowerarm_l", "hand_l", at(rig, "upperarm_l") + Vector((.80, -.10, -.56)).normalized() * long * .97, (0, .8, -.4)); hand(rig, "l", at(rig, "hand_l") - at(rig, "lowerarm_l") + Vector((0, 0, .04)), (-.45, -.25, -.85), (66, 82, 52), 20); tuck(rig, "l")
    facing(rig, "neck_01", (-.45, -.60, .55), (.25, .1, 1), .4); facing(rig, "head", (-.50, -.62, .60), (.22, .25, 1))
    k = mpfb("services.targetservice", "TargetService"); d = mpfb("services.locationservice", "LocationService").get_mpfb_data("targets") + "/expression/units/caucasian/"
    k.load_target(body, d + "mouth-open.target.gz", weight=.16, name="effort")
    distances(rig, tip)


def fingers(rig, y, z):
    """Bends each finger of the holding hand by itself until its tip is on the rock: they are not all the same length."""
    for f in ("index", "middle", "ring", "pinky"):
        first = [rig.pose.bones[f"{f}_0{j}_r"].matrix_basis.copy() for j in (1, 2, 3)]; best = None
        for deg in range(-30, 41, 5):
            for j, m in zip((1, 2, 3), first): rig.pose.bones[f"{f}_0{j}_r"].matrix_basis = m
            side = (at(rig, "index_01_r") - at(rig, "pinky_01_r")).normalized(); swing(rig, f + "_01_r", Quaternion(side, math.radians(deg))); q = at(rig, f + "_03_r", True); off = abs(q.x - rock(q.y, max(q.z, z + .014)) - .009) + .7 * abs(q.z - z - .010)
            if best is None or off < best[0]: best = (off, [rig.pose.bones[f"{f}_0{j}_r"].matrix_basis.copy() for j in (1, 2, 3)])
        for j, m in zip((1, 2, 3), best[1]): rig.pose.bones[f"{f}_0{j}_r"].matrix_basis = m


def shoe_gap(rig, s):
    """The closest any of his shoe is to the rock, straight out from the wall. Less than nothing: it is inside."""
    o = bpy.data.objects["shoes"]; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); a, b = at(rig, "ball_r"), at(rig, "ball_l"); W = e.matrix_world; gap = 9
    for v in list(me.vertices)[::3]:
        c = W @ v.co
        if ((c - a).length < (c - b).length) == (s == "r"): gap = min(gap, c.x - rock(c.y, c.z))
    e.to_mesh_clear(); return gap


def distances(rig, tip):
    """Everything that has to be right in all three directions, in cm, in the log."""
    cm = lambda v: round(100 * v); off = lambda v: v.x - rock(v.y, v.z)
    for n, b, t in (("right hip", "thigh_r", 0), ("right knee", "calf_r", 0), ("right ankle", "foot_r", 0), ("right toes", "ball_r", 1), ("left hip", "thigh_l", 0), ("left knee", "calf_l", 0), ("left toes", "ball_l", 1), ("right shoulder", "upperarm_r", 0), ("head", "head", 0)):
        q = at(rig, b, bool(t)); d = q - tip; print(f"DIST {n}: {cm(off(q))} off the rock, {cm(d.y)} along from the hand, {cm(d.z)} above it")
    for s in "rl": h, k, a = (at(rig, b + s) for b in ("thigh_", "calf_", "foot_")); print(f"DIST {s} knee bent {round(math.degrees((k - h).angle(a - k)))} degrees, thigh {cm((k - h).length)}, shin {cm((a - k).length)}, shoe to rock {round(100 * shoe_gap(rig, s), 1)}")
    for f in ("index", "middle", "ring", "pinky"): q = at(rig, f + "_03_r", True); print(f"DIST {f} fingertip bone {round(100 * (q.x - rock(q.y, max(q.z, HOLDS[0][1] + .014))), 1)} off the rock, {round(100 * (q.z - HOLDS[0][1]), 1)} above the edge")


def stiff(rig, bone, R):
    """Turns a bone to `R` from how it stands in his rest pose, whatever the bones above it do."""
    bpy.context.view_layer.update(); p = rig.pose.bones[bone]; rest = (rig.matrix_world @ rig.data.bones[bone].matrix_local).to_3x3(); p.matrix = rig.matrix_world.inverted() @ Matrix.Translation(rig.matrix_world @ p.head) @ (R @ rest).to_4x4(); bpy.context.view_layer.update()


GROUND = -.024                                                           # the bottom of his shoes when he stands


RELAXED = (.68, .95, 1.18, 1.35)                                         # a hand doing nothing curls more toward the little finger


def stride(rig, t, gait=gait):
    """Puts him at `t` (0 to 1) of a loop of strides. All the numbers are in gait.py, or running.py; he walks on the spot and the ground is what moves."""
    p = t * gait.STRIDES; k = int(p); p -= k
    pose(rig, STAND); b = gait.body(p); o = gait.loose(p, k); rot = lambda deg, axis: Matrix.Rotation(math.radians(deg), 3, axis); root = rig.pose.bones["pelvis"]; mid = (at(rig, "thigh_l") + at(rig, "thigh_r")) / 2
    root.matrix = rig.matrix_world.inverted() @ Matrix.Translation(Vector((b["sway"] + o["drift"], -b["surge"], b["high"] + GROUND - .004)) - mid) @ rig.matrix_world @ root.matrix
    turn(rig, "pelvis", "Y", b["roll"]); turn(rig, "pelvis", "Z", b["yaw"]); turn(rig, "pelvis", "X", gait.TILT) if gait.TILT else None
    for i, share in ((1, .3), (2, .35), (3, .35)): n = f"spine_0{i}"; c = gait.body(p - .02 * (3 - i))["chest"]; turn(rig, n, "Z", (c - b["yaw"]) * share); turn(rig, n, "Y", (-b["roll"] * 1.15 - o["side"]) * share); turn(rig, n, "X", gait.LEAN + o["tip"] * share)
    turn(rig, "neck_01", "Z", -b["chest"] * .5 + o["look"] * .4); turn(rig, "neck_01", "X", -9 + o["nod"] * .4); stiff(rig, "head", rot(o["look"], "Z") @ rot(o["tilt"], "Y") @ rot(1 + o["nod"], "X"))    # neck back over his shoulders: MakeHuman's pokes forward
    for n, (s, m, q, kk) in enumerate((("r", -1, p, k), ("l", 1, (p + .5) % 1, k + int(p + .5)))):
        late = o["late"][n]; up, bend = gait.arm(q - late); mean = gait.arm(.28)[0]; up = mean + (up - mean) * o["swing"][n]; bend += o["crook"][n]; ahead = gait.wave(q, .55 + late)
        turn(rig, "clavicle_" + s, "Z", -m * 4.5 * ahead * gait.GIVE); turn(rig, "clavicle_" + s, "Y", m * (o["sink"] - 1))
        way = lambda deg, side: Vector((m * side, -math.sin(math.radians(deg)), -math.cos(math.radians(deg)))); swing(rig, "upperarm_" + s, (at(rig, "lowerarm_" + s) - at(rig, "upperarm_" + s)).rotation_difference(way(up, gait.WIDE - .03 * ahead)))
        low = way(up + bend, .05 - gait.HAND["across"] * ahead * gait.GIVE); swing(rig, "lowerarm_" + s, (at(rig, "hand_" + s) - at(rig, "lowerarm_" + s)).rotation_difference(low))
        drag = -gait.wave(q, .36 + late) * gait.HAND["drag"] * gait.GIVE; hang = way(up + bend + drag + gait.HAND["up"], .02 - .06 * ahead); curl = [c + 5 * gait.GIVE * gait.wave(q, .40) + 3 * n for c in gait.FIST]; hand(rig, s, hang, (-m, gait.HAND["palm"] * (1 + ahead), 0), curl, 10, RELAXED, .8); tuck(rig, s)      # the hand trails behind the arm that carries it
        x, z = gait.ankle(q); a = gait.curve(gait.TOE_UP, q); reach(rig, "thigh_" + s, "calf_" + s, "foot_" + s, (m * (gait.APART + gait.out(q) + gait.width(q, kk, n)), -x, z + GROUND), (m * .10, -1, 0))
        yaw = rot(m * gait.TURNED, "Z") @ rot(m * 6 * math.sin(math.pi * max(0, q - gait.OFF) / (1 - gait.OFF)), "Y"); stiff(rig, "foot_" + s, yaw @ rot(-a, "X")); stiff(rig, "ball_" + s, yaw @ rot(-a - gait.toe(q), "X"))      # a foot in the air hangs a little on its outer edge


FRAMES = 32                                                              # to a stride, at 30 a second: 1.04 s wants 31.3, so the file plays 2% slow and the game goes by the stride


def keyed(rig, name, frames, put):
    """Keys a loop on him as an action called `name`. `put(t)` stands him as he is at `t`, 0 to 1."""
    sc = bpy.context.scene; hidden = [o for o in bpy.data.objects if o.type == "MESH"]; rig.animation_data_create(); act = bpy.data.actions.new(name); act.use_fake_user = True; rig.animation_data.action = act
    for o in hidden: o.hide_viewport = True
    for b in rig.pose.bones: b.rotation_mode = "QUATERNION"
    last = {}
    for i in range(frames + 1):
        put(i / frames % 1)
        for b in rig.pose.bones:
            l, q, _ = b.matrix_basis.decompose(); q = -q if b.name in last and last[b.name].dot(q) < 0 else q; last[b.name] = q.copy(); b.rotation_quaternion = q; b.keyframe_insert("rotation_quaternion", frame=i + 1)
            if b.name == "pelvis": b.location = l; b.keyframe_insert("location", frame=i + 1)
    for h in hidden: h.hide_viewport = False
    sc.frame_start, sc.frame_end, sc.render.fps = 1, frames, 30


H = types.SimpleNamespace(**{k: v for k, v in globals().items() if callable(v) or k == "bpy"})      # what moves.py may use
MOVES = {"walk": (FRAMES * gait.STRIDES, lambda rig, t: stride(rig, t)), "run": (running.FRAMES * running.g.STRIDES, lambda rig, t: stride(rig, t, running.g)), "fall": (moves.FALL_FRAMES, lambda rig, t: moves.fall(H, rig, t)), "climbing": (moves.CLIMB_FRAMES, lambda rig, t: moves.climb(H, rig, t))}


def move(rig, name): n, put = MOVES[name]; keyed(rig, name, n, lambda t: put(rig, t)); return n


def tread(rig, frames=FRAMES, long=gait.STRIDE):
    """Measures his real shoes over the stride: in the ground, sliding, and whether the loop closes."""
    sc = bpy.context.scene; o = bpy.data.objects["shoes"]; hidden = [x for x in bpy.data.objects if x.type == "MESH" and x != o]; shoe = []
    for x in hidden: x.hide_viewport = True
    for i in range(frames + 1): sc.frame_set(i + 1); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); shoe.append(np.array([e.matrix_world @ v.co for v in me.vertices])); e.to_mesh_clear()
    for x in hidden: x.hide_viewport = False
    deep = [100 * (a[:, 2].min() - GROUND) for a in shoe]; print("WALK lowest point of the shoes, cm above the ground, each frame:", [round(float(d), 1) for d in deep]); slip = []
    for a, b in zip(shoe, shoe[1:]):
        on = (a[:, 2] < GROUND + .004) & (b[:, 2] < GROUND + .004); d = b[on] - a[on] - np.array((0, long / frames, 0)); slip.append(round(float(100 * np.linalg.norm(d[:, :2], axis=1).max()), 1) if on.any() else None)
    print("WALK most any part of a sole on the ground slides, cm a frame:", slip); print("WALK loop closes to", round(float(1000 * np.abs(shoe[0] - shoe[-1]).max()), 3), "mm"); sc.frame_set(1)


def path(frames=FRAMES, long=gait.STRIDE):
    """Ground for the picture, in squares a quarter of a stride wide, going by at his own speed: a sliding foot shows at once."""
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, GROUND)); o = bpy.context.object; m = plain("path", (.5, .3, .2), .95); t = m.node_tree; c = t.nodes.new("ShaderNodeTexChecker"); g = t.nodes.new("ShaderNodeTexCoord"); c.inputs["Scale"].default_value = 1 / (gait.STRIDE / 4)
    c.inputs["Color1"].default_value = (.42, .20, .11, 1); c.inputs["Color2"].default_value = (.30, .14, .08, 1); t.links.new(g.outputs["Object"], c.inputs["Vector"]); t.links.new(c.outputs["Color"], t.nodes["Principled BSDF"].inputs["Base Color"]); o.data.materials.append(m)
    for i in range(frames + 1): o.location.y = i / frames * long; o.keyframe_insert("location", frame=i + 1)


def sole(rig, side, frame):
    """Every point of one of his shoes at a frame."""
    bpy.context.scene.frame_set(frame); o = bpy.data.objects["shoes"]; hid = o.hide_viewport; o.hide_viewport = False; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); v = np.array([e.matrix_world @ p.co for p in me.vertices]); e.to_mesh_clear(); o.hide_viewport = hid
    c = (at(rig, "foot_l").x + at(rig, "foot_r").x) / 2; return v[(v[:, 0] > c) == (side == "l")]


def wall(rig, frames):
    """A wall for the picture, with a ledge wherever a hand or foot of his comes down, all of it going down as he goes up. Says how near he is to it."""
    bpy.ops.mesh.primitive_plane_add(size=9, location=(0, moves.WALL_Y, 1.2), rotation=(math.radians(90), 0, 0)); bpy.context.object.data.materials.append(plain("wall", (.36, .17, .10), .95)); look = plain("ledge", (.23, .11, .07), .95)
    for name, (_, got) in moves.LIMBS.items():
        side = name[-1]; f0 = 1 + round(got * frames) % frames; bpy.context.scene.frame_set(f0)
        if "hand" in name: p = sum((at(rig, f"{k}_03_{side}", True) for k in ("index", "middle", "ring")), Vector()) / 3; z = p.z - .012
        else:                                                            # by the shoe itself, not the bone in it
            V = [sole(rig, side, 1 + (f0 - 1 + k) % frames) for k in range(0, int(((moves.FREE[name] - got) % 1) * frames))]; near = V[0][V[0][:, 1] < moves.WALL_Y + .045]; p = Vector((near[:, 0].mean(), V[0][:, 1].min(), 0)); z = float(near[:, 2].min())
            low = [float(v[v[:, 1] < moves.WALL_Y + .045][:, 2].min()) + moves.RISE * k / frames - z for k, v in enumerate(V)]; print("CLIMB", name, "shoe to the wall while it stands, cm:", [round(100 * float(v[:, 1].min() - moves.WALL_Y), 1) for v in V], "off its hold, cm:", [round(100 * d, 1) for d in low])
        if "hand" in name: print("CLIMB", name, "tip is", round(100 * (p.y - moves.WALL_Y), 1), "cm from the wall")
        for k in range(-5, 7):
            bpy.ops.mesh.primitive_cube_add(size=1, location=(p.x, moves.WALL_Y, 0)); o = bpy.context.object; o.scale = (.13, .075, .05); o.data.materials.append(look); b = o.modifiers.new("b", "BEVEL"); b.width = .012; b.segments = 3
            for f in (1, frames + 1): o.location.z = z - .025 + moves.RISE * (k - (f - f0) / frames); o.keyframe_insert("location", frame=f)
            for c in [c for l in o.animation_data.action.layers for t in l.strips for g in t.channelbags for c in g.fcurves]:
                for q in c.keyframe_points: q.interpolation = "LINEAR"


def light(sun=((50, 0, 40), 4.0, (1, .92, .8)), sky=.45):
    sc = bpy.context.scene; sc.render.engine = "BLENDER_EEVEE"; sc.eevee.taa_render_samples = 32; sc.view_settings.look = "AgX - Medium High Contrast"
    w = bpy.data.worlds.new("sky"); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes.get("Background"); bg.inputs[0].default_value = (.5, .6, .78, 1); bg.inputs[1].default_value = sky
    l = bpy.data.lights.new("sun", "SUN"); l.energy = sun[1]; l.color = sun[2]; l.angle = .02; o = bpy.data.objects.new("sun", l); o.rotation_euler = [math.radians(v) for v in sun[0]]; sc.collection.objects.link(o)
    cam = bpy.data.cameras.new("cam"); c = bpy.data.objects.new("cam", cam); sc.collection.objects.link(c); sc.camera = c


def shot(name, look, off, lens, x=620, y=900, blur=None):
    sc = bpy.context.scene; c = sc.camera; look = Vector(look); c.location = look + Vector(off); c.rotation_euler = (look - c.location).to_track_quat("-Z", "Y").to_euler(); c.data.lens = lens
    c.data.dof.use_dof = bool(blur); c.data.dof.focus_distance = Vector(off).length; c.data.dof.aperture_fstop = blur or 5; sc.render.resolution_x, sc.render.resolution_y = x, y; sc.render.filepath = f"{OUT}/{name}.png"; bpy.ops.render.render(write_still=True); print(name, round(time.time() - BEGAN), "s")


def cliff():
    """A bit of wall for the picture only, with the game's own rock surface on it."""
    n = 300; bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=n, y_segments=n, size=4); me = bpy.data.meshes.new("cliff")
    for v in bm.verts: y, z = (4 * math.copysign(abs(q / 4) ** 1.7, q) for q in v.co[:2]); v.co = (rock(y, z + 1.2), y, z + 1.2)
    for f in bm.faces: f.smooth = True
    uv = bm.loops.layers.uv.new()
    for f in bm.faces:
        for l in f.loops: l[uv].uv = (l.vert.co.y / 2.4, l.vert.co.z / 2.4)
    bm.to_mesh(me); bm.free(); m = plain("rock", (.5, .3, .2), .95); t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.abspath(HERE + "/../textures/wall.webp")); m.node_tree.links.new(t.outputs[0], m.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
    me.materials.append(m); bpy.context.scene.collection.objects.link(bpy.data.objects.new("cliff", me))
    bpy.ops.mesh.primitive_plane_add(size=300, location=(0, 0, -22)); f = plain("far", (.26, .13, .07), 1); t = f.node_tree; a = t.nodes.new("ShaderNodeTexNoise"); a.inputs["Scale"].default_value = 160; a.inputs["Detail"].default_value = 6; b = t.nodes.new("ShaderNodeValToRGB")
    b.color_ramp.elements[0].position = .42; b.color_ramp.elements[0].color = (.045, .06, .03, 1); b.color_ramp.elements[1].position = .56; b.color_ramp.elements[1].color = (.36, .17, .09, 1); t.links.new(a.outputs[0], b.inputs[0]); t.links.new(b.outputs[0], t.nodes["Principled BSDF"].inputs["Base Color"]); bpy.context.object.data.materials.append(f)


WIND = 22                                                                # up at him as he falls, in Blender's units: enough to press his clothes to his front and shake them behind
VIEWS = {"walk": ((0, 0, .92), (4.6, -.3, .1), (1.5, -4.4, .35), 78), "run": ((0, 0, .95), (4.6, -.3, .1), (1.7, -4.3, .35), 72), "fall": ((0, .05, 1.05), (4.4, -1.2, .7), (1.3, -3.4, 2.6), 60), "climbing": ((0, -.1, 1.15), (1.9, 4.1, .5), (4.5, .7, .1), 66)}


def film(name, frames, first=1, step=1):
    look, a, b, lens = VIEWS[name]
    for i in range(first, frames + 1, step):
        bpy.context.scene.frame_set(i)
        for k, off in (("a", a), ("b", b)): shot(f"{name}_{k}{i:02d}", look, off, lens, 440, 640 if name != "fall" else 440)


def sheet(body):                                                             # one Blender at a time: two fight over the graphics card and take four times as long
    sc = bpy.context.scene
    if "climb" in sys.argv or "stand" in sys.argv: fabric.dress(rig, body, OUT)
    if "climb" in sys.argv:
        light(((48, 0, -52 + 90), 4.2, (1, .93, .82))); cliff(); climb(rig); bpy.ops.wm.save_as_mainfile(filepath=OUT + "/climb.blend")
        shot("climb", (WALL + .66, 0, 1.13), (.15, -2.35, 1.95), 50, 1200, 807, 3.2); shot("climb2", (-.05, 0, 1.1), (.1, -3.2, .1), 48, 1000, 900); shot("above", (-.05, .1, 1.2), (.0, -.35, 3.1), 48, 1000, 900); shot("outside", (-.3, .1, 1.1), (3.2, -.3, .3), 48, 1000, 900)
        shot("torso", at(rig, "spine_03"), (.45, -1.25, .55), 50, 1000, 900); h = at(rig, "hand_r"); shot("grip", h, (.25, -.6, .35), 55, 700, 700); shot("feet", at(rig, "foot_l"), (.4, -.9, .4), 55, 700, 700); shot("foothigh", at(rig, "foot_r"), (.35, -.9, .55), 50, 700, 700); shot("hips", (WALL + .42, -.1, 1.0), (.5, -1.5, .7), 50, 800, 800); shot("climbback", (0, 0, 1.1), (2.4, 1.9, .9), 45, 800, 900)
    for name in [k for k in MOVES if k in sys.argv]:
        n = move(rig, name); fabric.dress(rig, body, OUT, n, **dict(walk=dict(swing=.12), run=dict(care=12, swing=.25), climbing=dict(care=12, swing=.6, raised=True, taut=True, hem=True), fall=dict(wind=WIND, raised=True, air=float(os.environ.get("AIR", 55))))[name], made_before=os.environ.get("CLOTH")); print("dressed to", name, round(time.time() - BEGAN), "s"); light(((50, 0, 50), 4, (1, .93, .82)))
        if name in ("walk", "run"): v = gait if name == "walk" else running.g; long = v.STRIDE * v.STRIDES; tread(rig, n, long); path(n, long)
        if name == "climbing": wall(rig, n); bpy.data.objects["sun"].rotation_euler = (.8, 0, 2.6)
        sc.eevee.taa_render_samples = 12; sc.frame_set(1); bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=OUT + "/" + name + ".blend")
        if "film" in sys.argv: film(name, n)
    if "stand" in sys.argv:
        bpy.ops.wm.save_as_mainfile(filepath=OUT + "/guy.blend")
        light(((55, 0, 48), 4, (1, .92, .8))); pose(rig, STAND); shot("front", (0, 0, .93), (.7, -4.3, .2), 72); shot("belt", (0, 0, 1.05), (.5, -1.2, .5), 60, 700, 700); shot("face", (0, -.02, 1.67), (.3, -.95, .03), 70); shot("shoe", (.1, -.05, .1), (.55, -.75, .4), 60, 700, 700)
        bpy.data.objects["sun"].rotation_euler = [math.radians(v) for v in (55, 0, 228)]; shot("back", (0, 0, .93), (-1, 4.2, .4), 72)


try:
    bpy.ops.wm.read_homefile(use_empty=True); rig, body = build(); pose(rig, STAND)
    if not PICTURES: fabric.dress(rig, body, OUT); bpy.ops.wm.save_as_mainfile(filepath=OUT + "/guy.blend")
    else: sheet(body)
    print("done")
except Exception: traceback.print_exc()
