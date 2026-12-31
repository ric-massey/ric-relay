"""The look of his clothes: color, wear, chalk and dust, and the puckers beside the seams, painted straight on to the patterns. Then it puts cloth and
sewing together into the two objects he wears."""
import bpy, math
import numpy as np
import ripple
import sewing
import tailor
from clothes import CUFF, WAIST, Sewing, bumps, cloth_look, cover, dull, edge, knit, noise2, play, png, shod, skin, skins, socks, twill
from mathutils.bvhtree import BVHTree
from tailor import JERSEY, TWILL

SIZE = 2048
PANTS_UV = lambda leg, a, z: np.column_stack([(np.asarray(leg) + .02 + (np.asarray(a) + .5) * .96) * .5, (z - .06) / 1.0])
TEE_UV = lambda f, X, Y: np.column_stack([(np.asarray(f) + (X + .43) / .86) * .5, (Y + .74) / .76])


def streaks(seed, x=18, y=2.5): N = SIZE; a = np.fft.irfft2(np.fft.rfft2(noise2(N, 0, seed)) * np.exp(-(np.fft.fftfreq(N)[:, None] * y) ** 2 - (np.fft.rfftfreq(N)[None] * x) ** 2), (N, N)); return a / a.std()


def pants_cloth(P, folder):
    N = SIZE; v, u = (np.mgrid[:N, :N] + .5) / N; leg = (u >= .5) * 1.; a = ((u * 2 - leg) - .02) / .96 - .5; Z = v + .06; d = P.across(np.clip(a, -.5, .5), np.clip(Z, CUFF, WAIST)); end = P.across(.5, np.clip(Z, CUFF, WAIST)); w = Sewing(N); one = np.ones_like(Z); wide = np.gradient(d, axis=1)

    def beside(q, along, keep, size=.00032, reach=.012): w.high += size * np.sin(along / .011 * 6.283 + 2.6 * w.n) * np.exp(-np.abs(q) / reach) * keep; w.worn = np.maximum(w.worn, np.exp(-(q / .0022) ** 2) * keep)      # the cloth draws up along a seam, and its ridge wears pale
    beside(d + .0045, Z, one); beside(end - d - .004, Z, edge(.60 - Z)); knee = Z - (.652 - .36 * d + .5 * d * d) - .004; beside(knee, d, edge(d))
    for s in (1, -1): wd = .060 * np.sin(np.clip((Z - .585) / .215, 0, 1) * math.pi / 2) ** .8; q = s * P.across(s * .5, np.clip(Z, CUFF, WAIST)) - wd - s * d; beside(q, Z, edge(Z - .585) * edge(.80 - Z))
    for q, k in ((Z - .785, edge(d - .012) * edge(.142 - d)), (d - .142, edge(Z - .80)), (Z - .856, edge(-.040 - d) * edge(d + .160)), (d + .040, edge(Z - .856) * edge(.972 - Z)), (d + .160, edge(Z - .856) * edge(.972 - Z))): beside(q, d + Z, k, .00025)
    beside(Z - CUFF - .019, d, one, .0005, .012); w.worn = np.maximum(w.worn, np.exp(-((Z - CUFF) / .0025) ** 2))
    big, mid, tiny, slub = noise2(N, 1.6, 7), noise2(N, .8, 8), noise2(N, 0, 9), streaks(6, 2.5, 22); w.high += .00002 * mid; c = np.array((.128, .118, .074)) * (1 + .035 * big + .02 * mid + .05 * tiny + .035 * slub)[..., None]; bend = lambda x, y, sx, sy: np.exp(-((d - x) / sx) ** 2 - ((Z - y) / sy) ** 2)
    c = c * (1 + .20 * bend(.105, .52, .06, .10) + .14 * bend(-.12, .87, .08, .07) + .10 * bend(.10, .72, .05, .12))[..., None] * (1 + w.worn * (.30 + .14 * mid)).clip(.7, 1.6)[..., None]      # faded over knee, seat and thigh, and pale along the seams
    chalk = np.clip(bend(.09, .80, .055, .055) * (big * .45 + mid * .55 + .15), 0, 1) * .26 * np.where(leg > 0, 1, .6); c = c * (1 - chalk[..., None]) + .60 * chalk[..., None]                                       # chalk, where he wipes his hands
    dust = (np.clip(.7 - (Z - CUFF) / .13 + .25 * big, 0, 1) * .28 + np.clip(bend(.105, .50, .05, .06) * (.5 + .5 * big), 0, 1) * .12)[..., None]; c = c * (1 - dust) + np.array((.30, .145, .08)) * dust       # red dirt on cuffs and knees
    return [cloth_look("climbing twill", png(folder, "pants", c), .88, png(folder, "pants_bumps", bumps(w.high, np.maximum(wide, 5e-5), 1 / N), False), png(folder, "twill", twill(), False), sheen=.05, much_weave=.00025, much=1.), dull("olive thread", (.215, .200, .140), .6)]


def tee_cloth(T, folder):
    N = SIZE; v, u = (np.mgrid[:N, :N] + .5) / N; f = (u >= .5) * 1; X = (u * 2 - f) * .86 - .43; Y = v * .76 - .74; w = Sewing(N); one = np.ones_like(X)

    def beside(q, along, keep, size=.00025, reach=.009): w.high += size * np.sin(along / .010 * 6.283 + 2.6 * w.n) * np.exp(-np.abs(q) / reach) * keep; w.worn = np.maximum(w.worn, np.exp(-(q / .0018) ** 2) * keep)
    neck, cuff, arm, low = T.neckline(X, Y, f), T.cuff(X, Y), T.armhole(X, Y), Y + T.LONG; on = edge(T.CHEST + .02 - np.abs(X)) + edge(arm); beside(arm, Y, edge(Y - T.ARMPIT)); beside(neck - .020, np.arctan2(Y, X) * .1, one, .0002, .008); beside(low - .023, X, one, .0004); beside(cuff - .023, Y, edge(arm), .0003)
    for q in (low, cuff * np.where(arm > 0, 1, 9)): w.high += .0005 * edge(.0265 - q, .0015) * (q > -.01)                                  # hems are double, so they stand a little proud
    big, mid, tiny = noise2(N, 1.6, 17), noise2(N, .8, 18), noise2(N, 0, 19); c = np.array((.098, .152, .188)) * (1 + .04 * big + .05 * streaks(19) + .04 * tiny)[..., None] * (1 + .20 * w.worn)[..., None]
    chalk = np.clip(np.exp(-((Y + .60) / .05) ** 2 - ((np.abs(X) - .10) / .05) ** 2) * (f == 0) * (.5 * big + .5 * mid), 0, 1)[..., None] * .10; c = c * (1 - chalk) + .6 * chalk; damp = np.exp(-((Y + .16) / .10) ** 2 - (X / .05) ** 2) * (f == 1); c = c * (1 - .06 * damp[..., None])
    return [cloth_look("jersey", png(folder, "shirt", c), .92, png(folder, "shirt_bumps", bumps(w.high, .86 * 2 / N, .76 / N), False), png(folder, "knit", knit(), False), sheen=.08, much_weave=.00004, much=1.), dull("blue thread", (.135, .195, .235), .6), dull("rib", (.086, .134, .167), .92)]


def garment(name, base, sew, place, uv, weave, looks, kind, kept):
    """One object: the cloth, drawn finer than it was simulated, then everything sewn on. `base` is (piece, places, faces, fold) and `place` says where
    places are when the cloth is at some points. Its thickness is the solidify modifier's; the sewing starts at the outer face."""
    pc, spot, faces, fold = base; bn = len(spot); sp, ss, lift = sew.done(); at = place(np.concatenate([pc, sp]), np.vstack([spot, ss])); frames = []; thick = kind["thick"]
    for P in kept: p, n = at(P); p[bn:] += n[bn:] * (lift + thick)[:, None]; frames.append(p.astype("f4"))
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in frames[0]], [], faces + [tuple(dict.fromkeys(int(i) + bn for i in f)) for f in sew.faces]); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.polygons.foreach_set("material_index", [0] * len(faces) + sew.mat); [me.materials.append(m) for m in looks]
    vert = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", vert); ap, as_ = np.concatenate([pc, sp])[vert], np.vstack([spot, ss])[vert]
    for n_, w in (("UVMap", uv(ap, as_)), ("weave", weave(ap, as_) / .04)): me.uv_layers.new(name=n_).data.foreach_set("uv", w.astype("f4").ravel())
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); g = o.vertex_groups.new(name="thick"); [g.add([i], float(.55 + .45 * k), "REPLACE") for i, k in enumerate(fold)]; m = o.modifiers.new("thickness", "SOLIDIFY"); m.vertex_group = "thick"; m.thickness = thick / .55; m.offset = 1; m.use_rim = True
    if len(kept) > 1: play(o, frames)
    print("SEWN", name, len(me.vertices), "points,", sum(k == 1 for k in sew.mat) // 16, "stitches"); return o


def pants(P, folder, kept):
    """The pants as an object. Twice as fine as they were simulated."""
    up = 2; J, I = P.COLS * up, (P.ROWS - 1) * up + 1; j = np.arange(J + 1) / up; A = np.interp(j, np.arange(P.COLS + 1), np.append(P.A, P.A[0] + 1)); top = np.interp(j, np.arange(P.COLS + 1), np.append(P.top, P.top[0])); t = np.linspace(0, 1, I); a = np.tile(A, (I, 1)); z = CUFF + t[:, None] * (top - CUFF)[None]; i, k = np.meshgrid(np.arange(I - 1), np.arange(J), indexing="ij"); q = (i * (J + 1) + k).ravel(); F = np.column_stack([q, q + 1, q + J + 2, q + J + 1]); n = I * (J + 1); spot = np.column_stack([a.ravel(), z.ravel()]); fold = ((spot[:, 1] < CUFF + .020) | (spot[:, 1] > WAIST - .04)) * 1.
    base = np.repeat([0, 1], n), np.vstack([spot, spot]), [tuple(int(x) for x in f[::-1]) for f in F] + [tuple(int(x) + n for x in f) for f in F], np.tile(fold, 2); S = sewing.pants(P); sp, ss, _ = S.done(); turned = P.turn(ss[:, 0], ss[:, 1]); flip = [f[::-1] if sp[f[0]] == 0 else f for f in S.faces]; S.faces = flip; S.piece, S.spot, S.lift = [sp], [np.column_stack([turned, ss[:, 1]])], [np.concatenate(S.lift)]

    def place(pc, s):
        def at(C):
            p, n = np.empty((len(s), 3)), np.empty((len(s), 3))
            for l in (0, 1): m = pc == l; p[m], n[m] = P.at(C, l, s[m, 0], s[m, 1])
            return p, n
        return at
    return garment("pants", base, S, place, lambda pc, s: PANTS_UV(pc, s[:, 0], s[:, 1]), lambda pc, s: np.column_stack([P.across(np.clip(s[:, 0], -.5, .5), s[:, 1]), s[:, 1]]), pants_cloth(P, folder), TWILL, kept)


def tee(T, folder, kept):
    """The T-shirt as an object. Each little triangle becomes four."""
    F = np.array(T.faces); front = T.front; spots, pcs, faces = [], [], []; n = 0
    for f in (0, 1):
        t = F[front == (f == 0)]; ids, inv = np.unique(t, return_inverse=True); t = inv.reshape(-1, 3); V = T.flat[ids]; E = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), axis=1); e, back = np.unique(E, axis=0, return_inverse=True); m = back.reshape(3, -1).T + len(V); V = np.vstack([V, V[e].mean(1)]); q = np.concatenate([np.column_stack([t[:, 0], m[:, 0], m[:, 2]]), np.column_stack([m[:, 0], t[:, 1], m[:, 1]]), np.column_stack([m[:, 2], m[:, 1], t[:, 2]]), m]); faces += [tuple(int(x) + n for x in k) for k in q]; spots.append(V); pcs.append(np.full(len(V), f)); n += len(V)
    pc, spot = np.concatenate(pcs), np.vstack(spots); X, Y = spot.T; fold = ((Y < -T.LONG + .025) | (T.cuff(X, Y) < .025)) * 1.; S = sewing.tee(T); sp, _, _ = S.done(); S.faces = [f if sp[f[0]] == 0 else f[::-1] for f in S.faces]

    def place(p, s): spot = T.find(p, s[:, 0], s[:, 1]); return lambda C: T.at(C, spot)
    turn = lambda pc, s: np.where((T.armhole(s[:, 0], s[:, 1]) > 0)[:, None], np.column_stack([-(np.abs(s[:, 0]) * T.dir[1] - s[:, 1] * T.dir[0]), np.abs(s[:, 0]) * T.dir[0] + s[:, 1] * T.dir[1]]), s)      # the knit runs down the body and down the sleeve
    return garment("shirt", (pc, spot, faces, fold), S, place, lambda p, s: TEE_UV(p, s[:, 0], s[:, 1]), turn, tee_cloth(T, folder), JERSEY, kept)


def dress(rig, body, folder, frames=0, swing=1, raised=False, made_before=None, air=0, taut=False, hem=False, **how):
    """Everything he wears. With `frames` the clothes are simulated over the loop he is keyed with, pants first and then the shirt lying on them, and
    played back as shape keys (`how`: wind and care, for tailor.simulate; `swing`: how much it may move against his body, for tailor.settle; `raised`: his arms
    are up, so the sleeves need letting down; `air`: metres a second of wind, for ripple.py; `taut`: his legs snap straight, for tailor.taut; `hem`: his shirt rides up as he reaches, for tailor.hem; `made_before`: a cloth.npz to use instead of simulating): about six minutes for the walk, and the result is kept in cloth.npz. Without, he is walked in and stopped, for a still picture in
    the pose he stands in."""
    was = rig.data.pose_position; rig.data.pose_position = "REST"; shown = [(m, m.show_viewport) for m in body.modifiers]
    for m, _ in shown: m.show_viewport = False
    bpy.context.view_layer.update(); built = [body.matrix_world @ v.co for v in body.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices]
    for m, v in shown: m.show_viewport = v
    rig.data.pose_position = was; me, joint = skin(body, rig); socks(me, rig); feet = shod(joint, rig, folder); cover(body, built); P = tailor.Pants(me, joint); T = tailor.Tee(me, joint, P); print("CUT pants, cm round:", P.measure()); others = [(o, o.hide_viewport) for o in bpy.data.objects if o.type == "MESH"]
    for o, _ in others: o.hide_viewport = True
    n = frames or 1; made = None
    if not frames and not rig.animation_data: rig.animation_data_create()
    if not frames:                                                       # the pose he is in, held
        made = bpy.data.actions.new("standing"); rig.animation_data.action = made
        for b in rig.pose.bones: b.rotation_mode = "QUATERNION"; b.keyframe_insert("rotation_quaternion", frame=1); b.keyframe_insert("location", frame=1)
    rounds = 2 if frames else 12; high = np.asarray(P.points)[:, 2]
    if made_before: z = np.load(made_before); pk, tk = z["pants"].astype(float), z["shirt"].astype(float); swing = 1
    else: pk, pa, went = tailor.simulate(rig, me, "pants", P, TWILL, n, rounds, shoes=feet, **how); tk, _, _ = tailor.simulate(rig, me, "shirt", T, JERSEY, n, rounds, over=tailor.wrapped(pa, went, high), **how)
    if air: swing = min(swing, .12 + .88 * ripple.size(air))              # the simulation blows a gale: in less wind than that its shaking is calmed too
    went = []
    for f in range(n): bpy.context.scene.frame_set(f + 1); went.append(tailor.hips(rig))
    if frames and swing < 1: pk = tailor.settle(rig, me, P, pk, swing)
    him = skins(rig, me, n); pk = tailor.taut(P, pk, him) if taut else pk; wrapped = tailor.blunt(feet); shoe = tailor.trees(wrapped, n); bpy.data.objects.remove(wrapped); pk = ripple.ripple(P, pk, him, air, ripple.PANTS, rig) if frames and air else pk; pk = tailor.clear(P, pk, lambda f: (him[f], shoe[f]), (.0030, .0020), 3); F, W = tailor.wrapped(pk, went, high); tk = tailor.settle(rig, me, T, tk, swing) if frames and swing < 1 else tk; tk = tailor.sleeves(rig, me, T, tk) if raised else tk; tk = tailor.hem(rig, me, T, tk) if hem else tk; tk = ripple.ripple(T, tk, him, air, ripple.SHIRT, rig) if frames and air else tk; top = [BVHTree.FromPolygons([tuple(v) for v in p], F) for p in W]; tk = tailor.clear(T, tk, lambda f: (him[f], top[f]), (.0030, .0050), 8)
    np.savez_compressed(folder + "/cloth.npz", pants=pk.astype("f4"), shirt=tk.astype("f4"))
    for o, h in others: o.hide_viewport = h
    return pants(P, folder, pk), tee(T, folder, tk), feet
