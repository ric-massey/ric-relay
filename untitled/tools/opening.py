"""The opening: he falls, throws his pilot chute, and the canopy comes out and fills (Ric, 2026-12-30: "now make the opening, pilot chute throw to full canopy").

  blender-launcher --background <walking.blend> --python untitled/tools/opening.py -- <out> stage <falling.blend>     builds everything once: <out>/opening.blend and opening.npz
  blender-launcher --background <out>/opening.blend --python untitled/tools/opening.py -- <own folder> film <out>/opening.npz <frame,frame,...> [view] [way] [fine|rough]     draws frames of it
  blender-launcher --background <out>/opening.blend --python untitled/tools/opening.py -- <own folder> export <out>/opening.npz <way>     <own folder>/opening_<way>.glb
<way> is belly, dive, back or feet: how he is falling. Or caught or tangled: ways it goes wrong. The game uses only how he moves in caught; its canopy and all of tangled were replaced by faults.js (RIG.md).

How it works: every point of the finished canopy (canopy.py) knows its place on the wing. The wing is carried by the 32 points its lines are tied to, and those are placed by the slider alone:
a line runs from its link through the slider's ring and only then fans out, and never changes length. Slider up, there is little line above it, so the cloth is bunched and balloons; as the
slider comes down the wing spreads. With the slider all the way down every point is exactly where canopy.py put it. RIG.md says what is known of the order and what is judged."""
import math, os, sys, time
import numpy as np
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import canopy as C, pack
from canopy import *
FPS, END = 30, 6.6
# seconds. The order is real, the lengths are judged: for Ric's brother to check
REACH, GRIP, THROW, LET_GO = .50, .86, .96, 1.20                         # right hand back to the handle, holds it, pulls, lets go. The game starts at REACH (AT_ONCE in body.js): change both
PULL = 30.                                                               # how hard the pilot chute lifts the canopy off his back, m/s each second
HELD, DOWN = .50, 1.00                                                   # after the lines come tight: how long the slider stays up, then how long it takes to come down
TOGGLES, UNSTOW, FLYING_ = 4.55, 5.15, 6.1                               # hands to the toggles, pulls them down to let the brakes off, and lets them up
# Ric, 2026-12-30: "when the parachute catches air it should be kinda violent no?" It hits twice: the lines snap tight and wrench him round, then the canopy bites and yanks him upright. RIG.md has what was read
HIT = .34                                                                # the second hit, after the lines come tight
JUMP = (.30, .95)                                                        # how far each hit leaves the camera behind, metres. Only in the pictures: in the game his own fall does this
UNEVEN = {"belly": .08, "dive": .55, "back": -.9, "feet": .35, "caught": 0., "tangled": 0.}           # thrown from a bad position the lines load one side first, and the wing fills lopsided, tips and turns: how badly, and to which side
STOP = .46                                                               # line left above the slider when it is all the way up
# Ric, 2026-12-30: "create a few different animations for a few different ways its deployed depending on the position your in when falling."
# For each: how far he is pitched (0 standing, 90 face down, -90 face up), how far he swings past upright and how long he takes to come up, and where the canopy has to go round him, from his harness
WAYS = {"belly": (84, -30, .62, None), "dive": (134, -46, .80, None), "back": (-80, 24, .75, (-.85, .05, .10)), "feet": (-6, -10, .60, (-.05, .62, .30)), "caught": (-80, 0, .75, (-.75, .05, .35)), "tangled": (134, 0, .80, None)}
# Ric, 2026-12-30: "if he is in a bad position he has a change of catching his chute and crashing". The two ways it goes wrong, made from film of real ones where the jumper lived (RIG.md), and the way of falling each starts as.
# `caught`: on his back, the strap winds round his right foot and the canopy jams against it, still folded. `tangled`: from a dive the lines wind up and the canopy never opens. Both go round and round from LOOP to END until he hits
SAME = {"caught": "back", "tangled": "dive"}; LOOP, WINDS = 4.6, 2                    # WINDS: whole turns wound into the lines
smooth = lambda t, a, b: float(ease(np.array((t - a) / (b - a))))
rx = lambda g: np.array([[1, 0, 0], [0, math.cos(g), -math.sin(g)], [0, math.sin(g), math.cos(g)]])
ring_ = lambda x, f, d: math.sin(f * x) * math.exp(-d * x) if x > 0 else 0.          # a knock that swings back and forth and dies away
bump = lambda x, a, b: smooth(x, 0, a) * (1 - smooth(x, a, b))                       # one that comes on in `a` seconds and has gone by `b`
KN_S, KN_A = np.arange(0, 15, 2.), np.array([0, AT["A"], AT["B"], AT["C"], AT["D"], 1.])


def spline(x, k):
    """The share of each knot in a smooth line through all of them at x, and in its slope."""
    I = np.eye(len(k)); m = np.gradient(I, k, axis=0); i = np.clip(np.searchsorted(k, x, "right") - 1, 0, len(k) - 2); h = (k[i + 1] - k[i])[:, None]; t = np.clip((x - k[i])[:, None] / h, -.2, 1.2)
    return ((2 * t ** 3 - 3 * t ** 2 + 1) * I[i] + (t ** 3 - 2 * t ** 2 + t) * h * m[i] + (3 * t ** 2 - 2 * t ** 3) * I[i + 1] + (t ** 3 - t ** 2) * h * m[i + 1]).astype("f4"), (((6 * t ** 2 - 6 * t) * I[i] + (6 * t - 6 * t ** 2) * I[i + 1]) / h + (3 * t ** 2 - 4 * t + 1) * m[i] + (3 * t ** 2 - 2 * t) * m[i + 1]).astype("f4")


def places(w, V):
    """Where on the wing each point is: across it (0 to 14) and back along it (0 to 1). canopy.Wing.at, backwards."""
    S = np.linspace(0, 14, 1121); p, n = w.base(np.clip(S, 1e-6, 14 - 1e-6)); c, k = math.cos(TRIM), math.sin(TRIM); s_, a_ = [], []
    for i in range(0, len(V), 3000):
        X = V[i:i + 3000] - w.mid; q = ((X[:, 2:3] - p[None, :, 1]) * c - X[:, 1:2] * k) / n[None, :, 1]; r = X[:, :1] - p[None, :, 0] - n[None, :, 0] * q; j = np.clip(abs(r).argmin(1), 1, len(S) - 2); g = np.arange(len(X)); slope = (r[g, j + 1] - r[g, j - 1]) / 2; f = np.clip(-r[g, j] / np.where(abs(slope) < 1e-9, 1, slope), -1, 1)
        s = np.clip(S[j] + f * (S[1] - S[0]), 0, 14); s_.append(s); a_.append((X[:, 1] * c + (X[:, 2] - np.interp(s, S, p[:, 1])) * k) / CHORD + OVER)
    return np.concatenate(s_), np.concatenate(a_)


class Cloth:
    """The finished wing's points, ready to be put wherever the 8 x 6 points that carry it are."""
    def __init__(o, V, s, a, P):
        o.s, o.a = s, a; o.ws, o.ds = spline(s, KN_S); o.wa, o.da = spline(np.clip(a, 0, 1), KN_A); o.final = P; B, F = o.frame(P); d = V - B; o.local = np.einsum("nij,ni->nj", F, d); o.long = [np.linalg.norm(np.diff(P, axis=k), axis=2) for k in (0, 1)]
        o.i = np.clip((s // 2).astype(int), 0, 6); o.ti = s / 2 - o.i; o.j = np.clip(np.searchsorted(KN_A, a, "right") - 1, 0, 4); o.tj = np.clip((a - KN_A[o.j]) / (KN_A[o.j + 1] - KN_A[o.j]), 0, 1)

    def frame(o, P):
        one = lambda x, y: np.einsum("nj,njk->nk", y, np.einsum("ni,ijk->njk", x, P)); B, S, A = one(o.ws, o.wa), one(o.ds, o.wa), one(o.ws, o.da); N = np.cross(S, A); N = unit(N); N = N * np.sign(np.sum(o.final[4, 2] - o.final[4, 2]) + 1); S = unit(S); return B, np.stack([S, np.cross(N, S), N], -1)

    def put(o, P, fat, t, loose, swell=1.):
        """`fat`: how full each point's cell is. `loose`: how much the slack cloth shakes."""
        B, F = o.frame(P); up = np.sign(F[:, 2, 2].mean()); slack = [.5 * L * np.sqrt(np.clip(1 - (np.linalg.norm(np.diff(P, axis=k), axis=2) / L) ** 2, 0, 1)) for k, L in enumerate(o.long)]
        x = slack[0][o.i, o.j] * (1 - o.tj) + slack[0][o.i, o.j + 1] * o.tj; y = slack[1][o.i, o.j] * (1 - o.ti) + slack[1][o.i + 1, o.j] * o.ti; h = x * np.sin(np.pi * o.ti) ** .75 * (1 - .22 * np.exp(-((o.ti - .5) / .10) ** 2)) + .75 * y * np.sin(np.pi * o.tj) ** .8 * (.45 + .55 * np.sin(np.pi * o.ti) ** .5)
        L = o.local.copy(); L[:, 2] *= np.where(L[:, 2] * up > 0, fat, .5 + .5 * fat); free = np.maximum(ease((o.a - .70) / .3), .8 * ease((.12 - o.a) / .12)); shake = loose * (.045 * (.35 + free) * np.sin(9.1 * o.s * .5 + 31.4159 * t + 5 * o.a) + .030 * np.sin(23 * o.a - 43.9823 * t + 2.7 * o.s) * (.4 + free) + .012 * np.sin(61 * o.a + 7 * o.s + 56.5487 * t))      # each comes round in 2 seconds, so that the bad openings can loop
        
        L[:, 2] += (h * up * swell + shake); return B + np.einsum("nij,nj->ni", F, L)


# --- building it all, once
def pose_now(rig): return np.array([[*b.matrix_basis.to_translation(), *b.matrix_basis.to_quaternion()] for b in rig.pose.bones])


def between(A, B, k):
    """From one pose to another: each bone turned the short way. `k` may be one share, or one for each bone."""
    k = np.broadcast_to(np.asarray(k, float), len(A))[:, None]; q, r = A[:, 3:], B[:, 3:] * np.where(np.sum(A[:, 3:] * B[:, 3:], 1, keepdims=True) < 0, -1, 1); g = np.arccos(np.clip(np.sum(q * r, 1, keepdims=True), -1, 1)); s = np.maximum(np.sin(g), 1e-6); m = np.where(g < 1e-3, q + (r - q) * k, (np.sin((1 - k) * g) * q + np.sin(k * g) * r) / s); return np.hstack([lerp(A[:, :3], B[:, :3], k), unit(m)])


def strike(rig, A):
    from mathutils import Quaternion
    for b, v in zip(rig.pose.bones, A): b.matrix_basis = Matrix.Translation(v[:3]) @ Quaternion(v[3:]).to_matrix().to_4x4()


def falling(kind, h, rig, t):
    """How he falls before he throws. Face down is the character's own freefall; the others are made the same way, held loosely against the same wind from below."""
    import moves; wave = moves.wave; kind = SAME.get(kind, kind)
    if kind == "belly": return moves.fall(h, rig, t)
    pitch = WAYS[kind][0]; h.pose(rig, []); rot = lambda d, a: Matrix.Rotation(math.radians(d), 3, a); moves.root(h, rig, (.012 * wave(t, 1), .010 * wave(t, 1, .3), 1. + .018 * wave(t, 1, .1)), rot(3 * wave(t, 1, .2) + .8 * wave(t, 3), "Y") @ rot(2 * wave(t, 1, .6), "Z") @ rot(pitch + 2 * wave(t, 2, .15), "X")); G = rx(math.radians(pitch)); w = lambda *v: tuple(G @ np.array(v, float))
    bend = {"dive": (-3, -3, -4, -10, -16), "back": (5, 5, 4, 8, 12), "feet": (1, 1, 1, 6, 10)}[kind]
    for b, d in zip(("spine_01", "spine_02", "spine_03", "neck_01", "head"), bend): h.turn(rig, b, "X", d + .8 * wave(t, 2, .1))
    for s, m, k in (("r", -1, 0.), ("l", 1, .37)):
        f = lambda n, a: wave(t, n, a + k); u, l, th, ca, toe = {"dive": ((m * .50, .16 + .03 * f(2, .1), -.86), (m * .34, -.02, -.94), (m * .15, .06, -1), (m * .13, .16 + .03 * f(3, .2), -1), (0, -.35, -.94)),
            "back": ((m * .92, -.34 + .05 * f(2, .1), .10), (m * .42, -.80, .34 + .06 * f(3, .3)), (m * .24, -.62 + .03 * f(1, .4), -.74), (m * .16, -.34 + .05 * f(2, .6), -.93), (m * .1, -.8, -.6)),
            "feet": ((m * .90, -.12, .30 + .05 * f(2, .1)), (m * .42, -.34, .84 + .05 * f(3, .2)), (m * .16, -.24 + .03 * f(1, .2), -1), (m * .11, .26 + .05 * f(2, .5), -1), (m * .15, -.86, -.5))}[kind]
        moves.aim(h, rig, "upperarm_" + s, "lowerarm_" + s, w(*u)); moves.aim(h, rig, "lowerarm_" + s, "hand_" + s, w(*l)); fingers, palm = np.array(l, float), {"dive": (m * -.9, -.1, -.3), "back": (m * -.75, .10, -.65), "feet": (m * .1, -.75, -.6)}[kind]; h.hand(rig, s, w(*(fingers + [m * .1, 0, .05 * f(4, .5)])), w(*palm), (18, 24 + 3 * f(3, .2), 15) if kind == "back" else (8, 14 + 3 * f(3, .2), 9), 4, (.8, .9, 1.1, 1.3), .85 if kind == "back" else .4)
        moves.aim(h, rig, "thigh_" + s, "calf_" + s, w(*th)); moves.aim(h, rig, "calf_" + s, "foot_" + s, w(*ca)); tv = np.array(toe, float); sole = np.array([0, -tv[2], tv[1]]) * -1; h.foot(rig, s, w(*tv), w(*(sole if sole[2] < 0 or kind == "dive" else -sole)))


def in_trouble(h, rig, kind, u, final):
    """The loop he is in once it has gone wrong, `u` from 0 to 1 and round again. How the real ones look: on his back with a foot caught, both legs are blown straight up and he
    grabs at it; under a wound-up canopy he is thrown out from under it, kicks, and pulls the risers apart over his head."""
    import moves; w = lambda n, a=0.: moves.wave(u, n, a)
    if kind == "caught":
        rot = lambda d, a: Matrix.Rotation(math.radians(d), 3, a); h.pose(rig, []); moves.root(h, rig, (0, 0, 1.), rot(9 * w(1), "Y") @ rot(8 * w(1, .3), "Z") @ rot(-98 + 10 * w(1, .15) + 4 * w(3), "X"))
        for b, d in (("spine_01", 6), ("spine_02", 8), ("spine_03", 7), ("neck_01", 12), ("head", 14)): h.turn(rig, b, "X", d + 3 * w(2, .2))
        aim = lambda a, b, *v: moves.aim(h, rig, a, b, v); pull = .5 + .5 * w(3, .1)
        aim("thigh_r", "calf_r", -.08, -.30 + .06 * w(2), .95); aim("calf_r", "foot_r", -.06 + .05 * w(1), .02, 1.); aim("thigh_l", "calf_l", .26 + .08 * w(1, .4), -.42 + .16 * w(2, .3), .86); aim("calf_l", "foot_l", .14, .26 + .22 * w(2, .55), .92)
        for s_, m in (("r", -1), ("l", 1)): t_ = (m * .05, -.25 + .1 * w(2, .1 * m), .95); h.foot(rig, s_, t_, (0, .97, .25))
        aim("upperarm_r", "lowerarm_r", -.12, -.52 - .10 * pull, .80); aim("lowerarm_r", "hand_r", .10, -.42 + .22 * pull, .90); h.hand(rig, "r", (.10, -.40 + .2 * pull, .9), (.9, -.1, -.1), (44 + 26 * pull, 56 + 24 * pull, 34), 12, (1, 1, 1, 1), .8)
        aim("upperarm_l", "lowerarm_l", .62 + .15 * w(2, .6), -.30, .62); aim("lowerarm_l", "hand_l", .10 + .20 * w(2, .75), -.38 + .12 * w(3), .88); h.hand(rig, "l", (.08 + .2 * w(2, .8), -.36, .9), (-.85, .1, -.35), (22 + 10 * w(3), 28, 18), 6, (.9, 1, 1.05, 1.15), .8)
    else:
        strike(rig, final); h.turn(rig, "pelvis", "X", -20 + 6 * w(1)); h.turn(rig, "pelvis", "Y", 5 * w(1, .2))
        for s_, k in (("l", 0.), ("r", .5)): h.turn(rig, "thigh_" + s_, "X", -24 - 26 * w(2, k)); h.turn(rig, "calf_" + s_, "X", 30 + 28 * w(2, k + .2))
        h.turn(rig, "neck_01", "X", -9 + 3 * w(1, .4)); h.turn(rig, "head", "X", -13 + 4 * w(2, .4)); h.turn(rig, "head", "Z", 10 * w(1, .1))
    return pose_now(rig)


def acting(h, rig, kind, final, spine, hang, guides, handle, stop=None):
    """His whole move, one pose a frame. The falling is the character's own freefall (moves.py); only what the throw and the opening need is new."""
    n = int((stop or END) * FPS) + 1; pitch, swing_by, rise, _ = WAYS[kind]; G = rx(math.radians(pitch - 84)); g_ = lambda *v: tuple(G @ np.array(v, float)); names = [b.name for b in rig.pose.bones]; is_ = lambda *k: np.array([any(b.startswith(q) for q in k) for b in names]); arm = lambda s: is_(*[f + "_" + s for f in ("clavicle", "upperarm", "lowerarm", "hand")], *[f"{f}_0{j}_{s}" for f in FINGERS + ("thumb",) for j in (1, 2, 3)]); h.bpy = bpy
    falls = []; onback = SAME.get(kind, kind) == "back"
    for i in range(int(min(stop or 9, 2.95) * FPS) + 1): falling(kind, h, rig, (i / 72) % 1); falls.append(pose_now(rig))
    fall = lambda t: falls[min(int(round(t * FPS)), len(falls) - 1)]; strike(rig, fall(GRIP)); bpy.context.view_layer.update(); M = np.array(rig.matrix_world @ rig.pose.bones["spine_03"].matrix) @ np.linalg.inv(spine); goal = M[:3, :3] @ handle[0] + M[:3, 3]; along = M[:3, :3] @ handle[1]; back = M[:3, :3] @ np.array([0, 1., 0]); print("HANDLE at", goal.round(3), "when he reaches")
    # hand on the handle: palm in to his side, fingers round behind it
    def at_(place, fingers, palm, curl, bend, thumb=15):
        goal_ = Vector(place)
        def lead():      # on his back his wrist was bent square at the handle: his hand goes on in line with his forearm as far as it can
            f = (h.at(rig, "hand_r") - h.at(rig, "lowerarm_r")).normalized(); to = Vector(fingers).normalized(); a = f.angle(to); return tuple(f.slerp(to, min(1, math.radians(28) / max(a, 1e-4)))) if onback else fingers
        mine = [b for b in rig.pose.bones if b.name.endswith("_r") and b.name.startswith(FINGERS + ("thumb",))]; was_ = [b.matrix_basis.copy() for b in mine]
        for _ in range(4):
            for b, k in zip(mine, was_): b.matrix_basis = k      # h.hand() bends each finger further from where it is: four times over, they went right round and backward (found 2026-12-31)
            h.reach(rig, "upperarm_r", "lowerarm_r", "hand_r", goal_, bend); h.hand(rig, "r", lead(), palm, curl, thumb, (1, 1, 1, 1), .8); goal_ = goal_ + (Vector(place) - Vector(inside(h, rig, "r").mean(0))); h.reach(rig, "upperarm_r", "lowerarm_r", "hand_r", goal_, bend)
    h.swing(rig, "clavicle_r", Vector(g_(0, 0, 1)).rotation_difference(Vector(g_(0, 0, 1))) if 0 else __import__("mathutils").Quaternion(Vector(g_(0, 0, 1)), math.radians(12))); at_(goal, tuple(back * .8 + G @ np.array([.45, .35, 0])), g_(.75, -.1, -.5), (62, 78, 45), g_(-1, .1, .55)); print("HAND to handle", round(1000 * float(np.linalg.norm(inside(h, rig, "r").mean(0) - goal))), "mm")
    head = h.at(rig, "head"); h.reach(rig, "upperarm_l", "lowerarm_l", "hand_l", head + Vector(g_(.20, -.30, .02)), g_(1, .1, .2)); h.hand(rig, "l", g_(-.35, -.9, .2), g_(0, -.2, -1), (8, 12, 8), 0, (1, 1, 1, 1), .4); grip = pose_now(rig)
    strike(rig, fall(THROW)); sh = np.array(h.at(rig, "upperarm_r")); at_(sh + G @ np.array([-.40, .26, .06]), g_(-.7, .6, .3), g_(.3, .3, -.9), (62, 78, 45), g_(-.6, .3, .8)); pulled = pose_now(rig); strike(rig, fall(LET_GO)); at_(sh + G @ np.array([-.60, .02, 0]) + [0, 0, .08], tuple(G @ np.array([-1, -.05, 0]) + [0, 0, .15]), g_(0, -.35, -.9), (30, 40, 22), g_(-.3, .6, .5)); out = pose_now(rig)
    # hanging, before he has the toggles: arms thrown up and forward by the jolt, hands open
    hanging(h, rig)
    for s, m in (("l", 1), ("r", -1)): u = h.at(rig, "upperarm_" + s); h.reach(rig, "upperarm_" + s, "lowerarm_" + s, "hand_" + s, u + Vector((m * .20, -.36, .16)), (m * 1, .1, -.6)); h.hand(rig, s, (m * -.1, -.6, .8), (m * -.35, -.8, -.4), (16, 24, 14), 5, (.8, .9, 1.1, 1.2), .3)
    jolt = pose_now(rig); hanging(h, rig)
    # the canopy has bitten: his harness is yanked up and the rest of him is left behind. Chin to chest, legs thrown out in front, arms flung down
    for b, d in (("spine_01", 5), ("spine_02", 6), ("spine_03", 5), ("neck_01", 15), ("head", 20), ("thigh_l", -46), ("thigh_r", -36), ("calf_l", 8), ("calf_r", 16)): h.turn(rig, b, "X", d)
    for s, m in (("l", 1), ("r", -1)): u = h.at(rig, "upperarm_" + s); h.reach(rig, "upperarm_" + s, "lowerarm_" + s, "hand_" + s, u + Vector((m * .30, -.34, -.24 - .06 * m)), (m * 1, .5, .1)); h.hand(rig, s, (m * .35, -.7, -.55), (m * -.3, .3, -.9), (10, 14, 9), 5, (.8, .9, 1.1, 1.2), .3)
    slam = pose_now(rig); low = {k: g + np.array([0, -.01, -.24]) for k, g in guides.items()}; hanging(h, rig); holding(h, rig, low); off = pose_now(rig); off[is_("hand_")] = final[is_("hand_")]; track = []; R, L = arm("r"), arm("l"); tight = STRETCH
    round_ = [in_trouble(h, rig, kind, j / 60, final) for j in range(60)] if kind in SAME else []
    for i in range(n):
        t = i / FPS; P = fall(t); Q = P.copy()
        k = smooth(t, REACH, GRIP); Q = between(P, grip, np.where(R | (L if not onback else False), k, 0)); Q = between(Q, pulled, np.where(R, smooth(t, THROW, THROW + .13), np.where(L, 0, 0))); Q = between(Q, out, np.where(R, smooth(t, THROW + .08, LET_GO), 0)); Q = between(Q, P, np.where(R | L, smooth(t, LET_GO + .06, LET_GO + .55), 0))
        if kind in SAME:
            q = t - tight; Q = between(Q, round_[i % 60], smooth(q, -.04, .20 if kind == "caught" else .42)); strike(rig, Q); yank = ring_(q, 8., 2.6)
            if q > 0: h.turn(rig, "pelvis", "X", (-24 if kind == "caught" else -30) * yank); h.turn(rig, "head", "X", 20 * ring_(q - .03, 9., 3.)); h.turn(rig, "thigh_l", "X", 26 * ring_(q - .05, 7., 2.2)); h.turn(rig, "calf_l", "X", 30 * abs(ring_(q - .08, 6., 2.)))
            track.append(pose_now(rig)); continue
        q = t - tight; x = q - HIT; up = .55 * smooth(q, -.02, .50 * rise) + .45 * smooth(q, HIT - .03, HIT + .32 * rise); limbs = smooth(q, 0, .26); Q = between(Q, jolt, np.where(R | L, limbs, up)); Q = between(Q, slam, .92 * bump(x, .09, .75)); Q = between(Q, final, np.where(R | L, smooth(t, TOGGLES - .5 , TOGGLES + .35), smooth(t, 3.6, TOGGLES))); Q = between(Q, off, np.where(R | L, smooth(t, UNSTOW, UNSTOW + .35) * (1 - smooth(t, UNSTOW + .45, FLYING_)), 0)); strike(rig, Q)
        bpy.context.view_layer.update()
        if q > 0:
            way = {"belly": 1, "dive": 1, "back": -1, "feet": .4}[kind]; g = x - .05; one = bump(q, .08, HIT + .08)      # the first hit: his chest is snatched round, his head and legs come after it
            h.turn(rig, "pelvis", "X", 1.4 * swing_by * ring_(g, 4.0, 1.05) * smooth(g, 0, .15)); h.turn(rig, "pelvis", "Z", {"belly": 13, "dive": -17, "back": 15, "feet": -11}[kind] * ring_(q - .04, 5.2, 1.5)); h.turn(rig, "pelvis", "Y", {"belly": -6, "dive": 9, "back": 8, "feet": 6}[kind] * ring_(x, 6.1, 1.7))
            for b, d in (("spine_02", -5), ("neck_01", 13), ("head", 17), ("thigh_l", 20), ("thigh_r", 13), ("calf_l", 24), ("calf_r", 34)): h.turn(rig, b, "X", d * way * one if not b.startswith("calf") else d * abs(way) * one)
            for s, d in (("l", -24), ("r", -17)): h.turn(rig, "thigh_" + s, "X", d * ring_(x - .22, 4.6, 1.2)); h.turn(rig, "calf_" + s, "X", 30 * max(0, ring_(x - .34 - (.07 if s == "r" else 0), 5.0, 1.3)))
            h.turn(rig, "head", "X", -16 * ring_(x - .22, 7.5, 3.0))
        track.append(pose_now(rig))
    return np.array(track)


def pilot(hand, base, long, n):
    """The pilot chute once he lets go: the wind takes it up until its bridle is tight. Worked out in small steps; returns its lower end each frame and when the bridle came tight."""
    dt = 1 / 600; k0 = int(round(LET_GO * FPS)); p = hand[k0].copy(); v = (hand[k0] - hand[k0 - 2]) * FPS / 2; v = v * .8 + [-1.5, .3, 1.]; out, tight = {}, None; t = LET_GO
    while tight is None and t < 3:
        i = (t * FPS); 
        if abs(i - round(i)) < 1e-3 * FPS: out[int(round(i))] = p.copy()
        v = v + ((np.array([0, 0, 21.]) - v) * (2.0 + 9 * min(1, (t - LET_GO) / .25)) * .55) * dt; p = p + v * dt; t += dt
        if np.linalg.norm(p - base) > long: tight = t
    return out, tight


def group(tag, want=None):
    """Tags every part made since the last call."""
    for L in pack.PARTS.values():
        for p in L:
            if not hasattr(p, "tag"): p.tag = tag


def coords(o): v = np.empty(len(o.data.vertices) * 3, "f4"); o.data.vertices.foreach_get("co", v); return v.reshape(-1, 3).astype(float)


def stage(freefall):
    global STRETCH, FALLS; sc = bpy.context.scene; sc.frame_set(pack.FRAME); rig = bpy.data.objects["guy"]; was = bones(rig); measure(rig); clothes = dressed(rig); data = {}
    pack.build(); pack.bind_to(rig); bpy.data.collections["rig"].name = "rig shut"; pack.PARTS.clear(); shut = {o.name: o for o in bpy.data.collections["rig shut"].objects}; v = np.array([(shut["handle"].evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world @ q.co)[:] for q in shut["handle"].evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices]); mid = v.mean(0); handle = (mid, np.linalg.svd(v - mid, full_matrices=False)[2][0]); print("shut", round(time.time() - BEGAN), "s")
    for o in list(shut.values()): o.name = "shut " + o.name
    pack.FLYING = True; pack.build(); pack.bind_to(rig); pack.opened(1.); pack.PARTS.clear(); print("open", round(time.time() - BEGAN), "s")
    # his cloth in the freefall, as it was worked out for that move: what it adds to simply hanging on his bones
    with bpy.data.libraries.load(freefall) as (src, dst): dst.objects = ["shirt", "pants"]
    flap = {o.name.split(".")[0]: o for o in dst.objects}; blow = {k: [q for q in o.data.shape_keys.key_blocks if q.name != "Basis"] for k, o in flap.items()}; print("FALL cloth", {k: (len(q), q[0].name, len(flap[k].data.vertices), len([c for c in clothes if c[0].name.startswith(k)][0][1]) // 2) for k, q in blow.items()})
    h = helpers(); rig.animation_data.action = None; heavy = [o for o in bpy.data.objects if o.type == "MESH" and o.name != "Plane" and o not in flap.values()]; [setattr(o, "hide_viewport", True) for o in heavy]
    hanging(h, rig); hang, guides = risers(rig, was, bones(rig)); group("riser"); holding(h, rig, guides); toggles(h, rig, guides); group("toggle"); final = pose_now(rig); now = bones(rig); D = now["spine_03"] @ np.linalg.inv(was["spine_03"]); rings = {S: D[:3, :3] @ q[0] + D[:3, 3] for S, q in pack.RINGS.items()}; H = (rings[1] + rings[-1]) / 2
    for (S, e), p in hang.items(): link(p, np.array([0, 0, 1.]), np.array([1. if S == 0 else -1., 0, 0]))
    group("riser"); links = [(hang[(S, "front")] + hang[(S, "rear")]) / 2 for S in (0, 1)]; w = Wing(links); skins(w); ribs(w); skirt = ends(w); start = pocket(w); group("wing"); at = rigging(w, hang, skirt, guides)
    for L in pack.PARTS.values():
        for p in L:
            if not hasattr(p, "tag"): p.tag = "wing" if p.name == "line tabs" else "riser" if p.name == "line loops" else "drop"
    slider(at); group("slider"); chute(w, start)
    for L in pack.PARTS.values():
        for p in L:
            if not hasattr(p, "tag"): p.tag = "bridle" if p.name == "bridle" else "pins" if p.name == "pin" else "chute"
    bridle = np.vstack(next(p for p in pack.PARTS["bridle|webbing"] if p.tag == "bridle").v); every = pack.PARTS.copy(); look = {m.name.replace("rig ", ""): m for m in bpy.data.materials if m.name.startswith("rig ") and "." not in m.name}; look.update(looks()); made = {}
    for tag in ("riser", "toggle", "wing", "slider", "chute", "pins", "bridle"):
        pack.PARTS.clear(); pack.PARTS.update({k: q for k, q in ((k, [p for p in L if p.tag == tag]) for k, L in every.items()) if q})
        if tag != "bridle": made[tag] = [k for k in (make(look, "open " + tag), bpy.data.collections["open " + tag].objects)[1]]
    # the points that carry the wing, and the length of each line
    P = np.array([[skirt[i][q] if i in skirt and 0 else w.lower(np.clip(float(i), 1e-6, 14 - 1e-6), AT[q], .001) for q in "ABCD"] for i in range(0, 15, 2)]); N_, T_ = [np.array([w.at(np.clip(float(i), 1e-6, 14 - 1e-6), a, 0.) for i in range(0, 15, 2)]) for a in (0., 1.)]; data["carry"] = np.concatenate([N_[:, None], P, T_[:, None]], 1)
    tie = np.array([[(skirt[i][q] if i in skirt else P[i // 2, j]) for j, q in enumerate("ABCD")] for i in range(0, 15, 2)]); data["tie"] = tie; brake = np.array([[w.at(s if S == 0 else 14 - s, 1.002, .0025) for s in (.02, 1, 2, 4)] for S in (0, 1)]); data["brake"] = brake
    for k, q in (("tie", tie.reshape(-1, 3)), ("brake", brake.reshape(-1, 3))): data[k + "_s"], data[k + "_a"] = places(w, q)
    for o in made["wing"]: v = coords(o); data["s " + o.name], data["a " + o.name] = places(w, v)
    # the bridle's own middle line, tight: how long it is, and where the pins sit on it
    end = w.at(7., 1.40, .09); mid_ = curve([start, start + [0, .10, .05], w.upper(7., .70, .07), w.upper(7., 1.0, .13), lerp(w.at(7., 1., .06), end, .55) + [.03, 0, .05], end], 160); long = float(np.linalg.norm(np.diff(mid_, axis=0), axis=1).sum()); d = unit(mid_[-1] - mid_[-8]); print("BRIDLE", round(long, 2)); data.update(bridle=mid_, chute_end=end, chute_way=d, start=start)
    data.update(H=H, hang=np.array([[hang[(S, e)] for e in ("front", "rear")] for S in (0, 1)]), rings=np.array([[at[(S, e)][0] for e in ("front", "rear")] for S in (0, 1)]), guide=np.array([guides[0], guides[1]]), ring_c=np.array([rings[-1], rings[1]]), mid=w.mid, was_spine=was["spine_03"], fin_spine=now["spine_03"], final=final)
    print("made", round(time.time() - BEGAN), "s"); STRETCH = 2.2
    # he moves; then the pilot chute answers his hand, and that sets when the lines come tight; then he moves again to that
    pins_at = np.array(pack.MID * np.array([1, 0, 0]) + [0, .17, pack.BOTTOM + .23]); data.update(long=long, pins_at=pins_at); FALLS = []
    for kind in [q for q in WAYS if q in os.environ.get("ONLY", " ".join(WAYS)).split()]:
        track = acting(h, rig, kind, final, was["spine_03"], hang, guides, handle, LET_GO + .5); hand, base, ankle = [], [], []
        for i in range(int((LET_GO + .5) * FPS)): strike(rig, track[i]); bpy.context.view_layer.update(); M = np.array(rig.matrix_world @ rig.pose.bones["spine_03"].matrix) @ np.linalg.inv(was["spine_03"]); f = lambda p: M[:3, :3] @ p + M[:3, 3]; shift = H - sum(f(q[0]) for q in pack.RINGS.values()) / 2; hand.append(inside(h, rig, "r").mean(0) + shift); base.append(f(pins_at) + shift); ankle.append(np.array(h.at(rig, "foot_r")) + shift)
        path, tight = pilot(np.array(hand), *((ankle[int(LET_GO * FPS) + 8], 1.5) if kind == "caught" else (base[int(LET_GO * FPS) + 8], long)), 0); far = 3.35 + (.5 if WAYS[kind][3] else 0); pull = tight + .03; STRETCH = pull + (.24 if kind == "caught" else math.sqrt(2 * far / PULL)); print("TIMES", kind, "let go", LET_GO, "bridle tight", round(tight, 2), "lines tight", round(STRETCH, 2)); track = acting(h, rig, kind, final, was["spine_03"], hang, guides, handle)
        data.update({kind + ":" + k: v for k, v in dict(track=track, hand=np.array(hand), base=np.array(base), path_i=np.array(sorted(path)), path=np.array([path[k] for k in sorted(path)]), tight=pull, stretch=STRETCH).items()}); print(kind, round(time.time() - BEGAN), "s")
    if "ONLY" in os.environ: np.savez(OUT + "/opening.npz", **{**dict(np.load(OUT + "/opening.npz")), **data}); return print("staged again", os.environ["ONLY"], round(time.time() - BEGAN), "s")
    for i in range(int(3.3 * FPS)): falling("belly", h, rig, (i / 72) % 1); FALLS.append(pose_now(rig))
    STRETCH = float(data["belly:stretch"])
    names = [b.name for b in rig.data.bones]; m = int((STRETCH + .3) * FPS); fade = lambda t: 1 - smooth(t, STRETCH - .1, STRETCH + .3)
    for c, V, W in clothes:
        k = c.name.split()[0]; hf = len(V) // 2; ok = len(flap[k].data.vertices) == hf; print("cloth", k, "matches" if ok else "DOES NOT MATCH"); data["V " + k], data["w " + k] = V.astype("f4"), W[:hf].astype("f4"); add = np.zeros((m, hf, 3), "f2")
        if ok:
            for i in range(m):
                moves_t = i % 72; strike(rig, FALLS[i]); bpy.context.view_layer.update(); B = np.array([np.array(rig.matrix_world @ rig.pose.bones[b].matrix) @ np.linalg.inv(was[b]) for b in names]); M = np.einsum("nb,bij->nij", W[:hf], B); X = np.empty(hf * 3, "f4"); blow[k][moves_t].data.foreach_get("co", X); X = X.reshape(-1, 3); r = np.einsum("nij,nj->ni", np.linalg.inv(M[:, :3, :3]), X - M[:, :3, 3]) - V[:hf]
                if i == 0: print("FLAP", k, "typical", round(1000 * float(np.median(np.linalg.norm(r, axis=1)))), "mm, most", round(1000 * float(np.linalg.norm(r, axis=1).max())), "mm")
                far_ = np.linalg.norm(r, axis=1, keepdims=True); add[i] = r * np.minimum(1, .14 / np.maximum(far_, 1e-6)) * fade(i / FPS)
        data["flap " + k] = add
    data["bones"] = np.array(names); data["was"] = np.array([was[b] for b in names]); [bpy.data.objects.remove(o) for o in flap.values()]; [setattr(o, "hide_viewport", False) for o in heavy]; bpy.data.objects["Plane"].hide_render = True
    np.savez(OUT + "/opening.npz", **data); sky(); bpy.ops.wm.save_as_mainfile(filepath=OUT + "/opening.blend", copy=True); print("staged", round(time.time() - BEGAN), "s")


# --- one moment of it
def tube(n, k): return quads(n, k, True)


class Film:
    def __init__(o, path, kind):
        o.d = d = dict(np.load(path)); o.kind = kind; o.bad = kind in SAME; d.update({k.split(":")[1]: v for k, v in d.items() if k.startswith(kind + ":")}); o.round = None if WAYS[kind][3] is None else d["H"] + WAYS[kind][3]; o.rig = bpy.data.objects["guy"]; o.rig.animation_data_clear(); o.H = d["H"]; o.ts = float(d["stretch"]); o.tp = float(d["tight"]); o.wing, o.rest = {}, {}
        for x in bpy.data.collections["open wing"].objects: o.wing[x.name] = Cloth(coords(x), d["s " + x.name], d["a " + x.name], d["carry"])
        o.tie, o.brake = Cloth(d["tie"].reshape(-1, 3), d["tie_s"], d["tie_a"], d["carry"]), Cloth(d["brake"].reshape(-1, 3), d["brake_s"], d["brake_a"], d["carry"]); up = unit(d["tie"] - d["hang"].mean((0, 1)))
        for tag in ("riser", "toggle", "slider", "chute", "pins"):
            for x in bpy.data.collections["open " + tag].objects: o.rest[x.name] = coords(x)
        hang, ring = d["hang"], d["rings"]; o.path = np.array([[np.linalg.norm(ring[int(i >= 4), int(j >= 2)] - hang[int(i >= 4), int(j >= 2)]) + np.linalg.norm(d["carry"][i, j + 1] - ring[int(i >= 4), int(j >= 2)]) for j in range(4)] for i in range(8)]); inn = np.array([[[(1 if S == 0 else -1) * .021, .021 if e == 0 else -.010, .004] for e in (0, 1)] for S in (0, 1)]); o.inn = inn
        n = 40; u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n), indexing="ij"); o.uv = u.ravel()[:, None], v.ravel()[:, None]; o.sheet = o.rest["slider"]; o.bag = o.sheet - o.four(ring + inn); from mathutils.kdtree import KDTree; kd = KDTree(len(o.sheet)); [kd.insert(q, i) for i, q in enumerate(o.sheet.tolist())]; kd.balance(); o.near = {k: np.array([kd.find(q)[1] for q in V.tolist()]) for k, V in o.rest.items() if k.startswith("slider edge") or k.split(".")[0] in ("stitches",) and bpy.data.objects[k].users_collection[0].name == "open slider"}
        o.lines = o.cords("open lines", 32, 44, .0018, "line"); o.brakes = o.cords("open brakes", 8, 60, .0016, "line ash"); o.strap = o.cords("open bridle", 1, 160, 0, "webbing", strip(.0254, .0011)); o.spots = [float(q) for q in (52 / 160, 60 / 160)]; o.B = d["bridle"]

    def four(o, c): u, v = o.uv; return (1 - u) * (1 - v) * c[0, 0] + u * (1 - v) * c[1, 0] + (1 - u) * v * c[0, 1] + u * v * c[1, 1]

    def cords(o, name, many, n, r, mat, shape=None):
        S = np.array(shape or circle(r, 5)); k = len(S); me = bpy.data.meshes.new(name); F = np.concatenate([tube(n, k) + q * n * k for q in range(many)]); me.from_pydata(np.zeros((many * n * k, 3)).tolist(), [], F.tolist()); me.materials.append(next(m for m in bpy.data.materials if m.name in (mat, "rig " + mat))); x = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(x); me.shade_smooth()
        g = cordura.gain(cordura.BASE[mat]) if mat in cordura.BASE else 2.; c = me.color_attributes.new("wear", "BYTE_COLOR", "POINT"); c.data.foreach_set("color", np.tile([1 / g, 1 / g, 1 / g, 1], (len(me.vertices), 1)).astype("f4").ravel()); uv = me.uv_layers.new(name="UVMap"); idx = np.empty(len(me.loops), "i4"); me.loops.foreach_get("vertex_index", idx); uv.data.foreach_set("uv", np.stack([(idx % k) / k * .6, (idx // k % n) * .018], 1).astype("f4").ravel()); return x, S

    def draw(o, cord, Ls, N=None):
        """Lays each cord along its line."""
        x, S = cord; L = np.asarray(Ls); T = unit(np.gradient(L, axis=1)); N = np.broadcast_to(np.array([.94, .34, .02]), L.shape) if N is None else N; N = unit(N - T * np.sum(N * T, -1, keepdims=True)); B = np.cross(N, T); P = L[:, :, None] + B[:, :, None] * S[None, None, :, :1] + N[:, :, None] * S[None, None, :, 1:]; o.put(x, P.reshape(-1, 3))

    def put(o, x, V): x.data.vertices.foreach_set("co", np.asarray(V, "f4").ravel()); x.data.update()

    def stand(o, i):
        """His bones, moved so that the rings on his harness stay in one place: everything hangs from those."""
        d = o.d; rig = o.rig; strike(rig, d["track"][min(i, len(d["track"]) - 1)]); bpy.context.view_layer.update(); spine = lambda: np.array(rig.matrix_world @ rig.pose.bones["spine_03"].matrix) @ np.linalg.inv(d["fin_spine"]); M = spine(); c = d["ring_c"].mean(0); p = rig.pose.bones["pelvis"]; p.matrix = rig.matrix_world.inverted() @ Matrix.Translation(Vector(o.H - (M[:3, :3] @ c + M[:3, 3]))) @ rig.matrix_world @ p.matrix; bpy.context.view_layer.update(); o.M = spine(); o.W = o.M @ d["fin_spine"] @ np.linalg.inv(d["was_spine"])

    def him(o, i):
        """His bones, and his clothes on them."""
        d = o.d; rig = o.rig; o.stand(i)
        now = np.array([np.array(rig.matrix_world @ rig.pose.bones[str(b)].matrix) for b in d["bones"]]); D = np.einsum("bij,bjk->bik", now, np.linalg.inv(d["was"])); made = {}
        for k in ("shirt", "pants"):
            V, w = d["V " + k].astype(float), d["w " + k]; add = d["flap " + k]; a = (add[i].astype(float) if i < len(add) else 0) if o.kind == "belly" else o.ripple(k, V[:len(w)], V[len(w):], i / FPS); h_ = len(w); M_ = np.einsum("nb,bij->nij", w, D); X = np.concatenate([np.einsum("nij,nj->ni", M_[:, :3, :3], V[q] + a) + M_[:, :3, 3] for q in (slice(0, h_), slice(h_, None))]); X = o.under(k, X, V); x = bpy.data.objects[k + " now"]; o.put(x, o.sleeves(X, V, w, h_) if k == "shirt" else X); made[k] = x
        return made

    def sleeves(o, X, V, w, h_):
        """With his arms up his skin would come through the shoulders of his shirt: there the cloth is lifted to lie on it."""
        from mathutils.bvhtree import BVHTree
        if not hasattr(o, "arm"): B = [str(b) for b in o.d["bones"]]; o.arm = np.flatnonzero(w[:, [j for j, b in enumerate(B) if b.startswith(("upperarm", "clavicle"))]].sum(1) > .12)
        e = bpy.data.objects["Human"].evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); v = np.empty(len(me.vertices) * 3, "f4"); me.vertices.foreach_get("co", v); W = np.array(e.matrix_world); v = v.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]; tree = BVHTree.FromPolygons(v.tolist(), [tuple(p.vertices) for p in me.polygons]); e.to_mesh_clear(); move = np.zeros((h_, 3))
        for i in o.arm:
            c, n, _, dist = tree.find_nearest(Vector(X[i]), .035)
            if c is not None: r = Vector(X[i]) - c; d = r.dot(n); move[i] = np.array(n) * max(0, .006 - d) if abs(d) > .5 * dist or dist < .004 else 0
        X = X.copy(); X[:h_] += move; X[h_:] += move; return X

    def ripple(o, k, V, W, t):
        """The freefall's own cloth was worked out for lying face down. The other ways only shake: ripples running up them with the wind."""
        a = 1. if o.bad else 1 - smooth(t, o.ts - .1, o.ts + .4); return unit(V - W) * (a * .0055 * (np.sin(38 * V[:, 2] - 43.9823 * t + 9 * V[:, 0]) + .7 * np.sin(61 * V[:, 2] + 25 * V[:, 1] - 62.8319 * t)))[:, None] if a > 0 else 0

    def under(o, k, X, V):
        """Where the pack lies on his back, his clothes stay between it and him, whatever the wind and his arched back do."""
        if not hasattr(o, "held"): o.held = {}
        if k not in o.held: o.held[k] = ease((V[:, 1] - .02) / .05) * ease((.20 - abs(V[:, 0] - pack.MID)) / .04) * ease((V[:, 2] - .96) / .04) * ease((1.52 - V[:, 2]) / .05)
        m = o.held[k]; I = np.linalg.inv(o.W); L = X @ I[:3, :3].T + I[:3, 3]; L[:, 1] -= m * np.maximum(L[:, 1] - V[:, 1] + .004, 0); return L @ o.W[:3, :3].T + o.W[:3, 3]

    def moment(o, i):
        d = o.d; t = i / FPS; ts, tp = o.ts, o.tp; made = o.him(i); q = t - ts; H = o.H; W = o.W; on = lambda p: W[:3, :3] @ p + W[:3, 3]
        # which of the two packs, and the pin flap thrown open
        out = t >= tp + .05; hold = t >= THROW; flap = smooth(t, tp - .07, tp + .05)
        for x in bpy.data.collections["rig shut"].objects:
            n = x.name[5:].split(".")[0]; x.hide_render = out or (hold and (n in ("handle", "pilot chute") or n.startswith("pouch")))
            if x.data.shape_keys: x.data.shape_keys.key_blocks["open"].value = flap
        for x in bpy.data.collections["rig"].objects: x.hide_render = not (out or (hold and x.name.startswith("pouch")))
        # the slider, all the way up until the wing has some air in it, then down; and how full each cell is, the middle ones first
        k = np.clip((q - HELD) / DOWN, 0, 1); bit = q - HIT; end_ = q - HELD - DOWN; up = 1 - float(k ** 1.5 * (2.5 - 1.5 * k)); up = min(1., max(0., up - .05 * abs(math.sin(27 * q)) * bump(bit, .1, HELD + .5) * min(1, 4 * up) + .11 * abs(ring_(end_, 8.5, 3.2)))); sway = math.radians(-17 * bump(bit, .30, 1.0) + 12 * bump(bit - .62, .42, 1.15) - 5 * bump(bit - 1.5, .5, 1.4));      # it chatters while it is held, and bounces when it gets to the bottom
        hang, ring, C0 = d["hang"], d["rings"], d["carry"]; lop = UNEVEN[o.kind]; roll, yaw = math.radians(17 * lop * ring_(bit, 3.3, 1.5)), math.radians(34 * lop * ring_(bit, 2.1, 1.35)); ry = np.array([[math.cos(roll), 0, math.sin(roll)], [0, 1, 0], [-math.sin(roll), 0, math.cos(roll)]]); rz = np.array([[math.cos(yaw), -math.sin(yaw), 0], [math.sin(yaw), math.cos(yaw), 0], [0, 0, 1]]); tilt = rz @ ry @ rx(sway); wind = 0.; ankle = np.array(o.rig.matrix_world @ o.rig.pose.bones["foot_r"].head); shin = unit(ankle - np.array(o.rig.matrix_world @ o.rig.pose.bones["calf_r"].head)); snag = o.kind == "caught"
        if o.bad: up = 1 - .04 * abs(math.sin(18.8496 * t)); sway = 0. if snag else math.atan2(-o.M[1, 2], o.M[2, 2]) * smooth(q, 0, .4); wind = 0. if snag else 2 * math.pi * WINDS * smooth(q, .10, 1.9); tilt = rx(sway) @ np.array([[math.cos(wind), -math.sin(wind), 0], [math.sin(wind), math.cos(wind), 0], [0, 0, 1]])
        swing_ = lambda V: (V - H) @ tilt.T + H
        mid = hang.mean((0, 1)); top_ = np.array([[mid + [(-1 if S == 0 else 1) * .29, -.23 if e == 0 else .25, float(np.mean(o.path)) - STOP] for e in (0, 1)] for S in (0, 1)]); R = lerp(ring, top_, up); P = C0.copy(); flare = lerp(1., 2.1, up ** .8)
        for a in range(8):
            for b in range(4): S, e = int(a >= 4), int(b >= 2); way = C0[a, b + 1] - ring[S, e]; way = unit(way * [flare, flare, 1]); P[a, b + 1] = R[S, e] + way * max(.12, o.path[a, b] - np.linalg.norm(R[S, e] - hang[S, e]))
        w_ = up ** .7; nose, tail = np.linalg.norm(C0[:, 0] - C0[:, 1], axis=1), np.linalg.norm(C0[:, 5] - C0[:, 4], axis=1); side = np.linspace(-.5, .5, 8)[:, None] * [1., 0, 0]; P[:, 0] = P[:, 1] + unit(lerp(unit(C0[:, 0] - C0[:, 1]), unit(side + [0, -.75, .55]), w_)) * nose[:, None]; P[:, 5] = P[:, 4] + unit(lerp(unit(C0[:, 5] - C0[:, 4]), unit(side + [0, .55, .80]), w_)) * (tail * lerp(1, .72, w_))[:, None]
        first = lambda s: abs(s - 7) / 7; full = lambda s: lerp(.22, 1, ease((q - HIT + .12 - .30 * first(s) ** 1.4 - .16 * UNEVEN[o.kind] * (s - 7) / 7) / .42)); loose = (1 - smooth(q, .9, 2.3)) * (1 if q > -.1 else .4) + .05 + 1.1 * bump(bit + .04, .06, .7)
        # before the lines are tight it is still the folded canopy, on its way up off his back
        g = np.clip((t - tp) / (ts - tp), 0, 1); home = on(np.array([pack.MID, .11, pack.BOTTOM + .24])); C1 = np.array([mid[0], mid[1], top_[..., 2].mean() + .30]); go = g ** 2; centre = lerp(home, C1, go) if o.round is None else np.array([np.interp(go, np.linspace(0, 1, 60), z) for z in curve([home, o.round, C1], 60).T]); pop = ring_(bit, 11., 4.2); wide = lerp(.26, .42, smooth(q, -.06, HIT - .10)) + .58 * smooth(q, HIT - .10, HIT + .07) + .16 * pop; tall = lerp(lerp(.13, .95, smooth(g, .15, 1.)), 1, smooth(q, -.02, .20)) - .07 * pop + .05 * ring_(q, 24., 9.); swell = lerp(.5, 1, smooth(q, .05, HIT + .05)) + .35 * bump(bit, .08, .5)
        if o.bad:      # it never opens. Wound up, it streams and flogs above him; caught, it is still folded, jammed on his foot
            loose, swell = 1.3, .62; full = lambda s: .22 + .10 * abs(np.sin(6.28319 * t + .6 * s)); wide, tall = (.25, .14) if snag else (lerp(.26, .34, smooth(q, -.06, .3)) * (1 + .09 * math.sin(18.8496 * t) * smooth(q, 0, .3)), tall if q < 0 else .95)
            if snag: go = float(ease(np.array(g))); to = ankle + shin * .17 + [.03 * math.sin(6.28319 * t), .06, .02]; centre = np.array([np.interp(go, np.linspace(0, 1, 60), z) for z in curve([home, lerp(home, o.round, .6), to], 60).T])
        def streamer(V):
            """Never opened: wrung round itself into a long rope of cloth that snakes in the wind, thin where the lines hold it and fatter up where the air gets in."""
            k = smooth(q, -.05, .45); X = (V - C1) * [wide, wide, tall * (1 + 1.1 * k)]; z = X[:, 2]; a = k * (1.05 * z + .5 * math.sin(6.28319 * t)); fat = 1 + k * (.30 * np.tanh(1.4 * z) + .16 * np.sin(3.1 * z - 12.5664 * t)); x, y = X[:, 0] * fat, X[:, 1] * fat; up_ = np.clip(z + 1, 0, 4)
            return centre + np.stack([x * np.cos(a) - y * np.sin(a) + k * .10 * up_ * np.sin(2.3 * z - 12.5664 * t), x * np.sin(a) + y * np.cos(a) + k * .08 * up_ * np.cos(1.9 * z - 9.42478 * t), z + k * .75], 1)
        squash = lambda V: swing_(streamer(V) if o.bad and not snag else centre + (V - C1) * ([lerp(wide, .10, smooth(g, .2, 1)), wide * .72, lerp(tall, .30, smooth(g, .3, 1))] if snag else [wide, wide, tall])) if q < 3 or o.bad else swing_(V)
        for n, c in o.wing.items(): x = bpy.data.objects[n]; x.hide_render = t < tp - .02; o.put(x, squash(c.put(P, full(c.s), t, loose, swell))) if not x.hide_render else None
        tie = squash(o.tie.put(P, full(o.tie.s), t, loose, swell)).reshape(8, 4, 3); tails = squash(o.brake.put(P, full(o.brake.s), t, loose, swell)).reshape(2, 4, 3); R_ = squash(R.reshape(-1, 3)).reshape(2, 2, 3)
        # the risers: with him at the rings on his chest, bent up over his shoulder, then straight to the links. They come up out of the pack as the lines pull
        turn_ = math.atan2(-o.M[1, 2], o.M[2, 2]); long = lerp(.25, 1., smooth(g, .05, .6)); ell = np.linspace(0, .75, 151); bend = lambda e: lerp(turn_, sway, ease((e - .02) / .20)); c_ = np.cumsum(np.stack([0 * ell, -np.sin(bend(ell)), np.cos(bend(ell))], 1) * .005, 0) - np.array([0, 0, .005])

        def strap(V):
            S = (V[:, 0] > H[0]).astype(int); c0 = d["ring_c"][S]; c1 = c0 @ o.M[:3, :3].T + o.M[:3, 3]; r = V - c0; e = np.where(r[:, 2] > .02, r[:, 2] * long, r[:, 2]); f = bend(np.clip(e, 0, .75)); at = np.stack([np.interp(e, ell, c_[:, j]) for j in range(3)], 1); over = np.minimum(e, 0) + np.maximum(e - .75, 0); y = r[:, 1]; return c1 + at + np.stack([r[:, 0], y * np.cos(f) - over * np.sin(f), y * np.sin(f) + over * np.cos(f)], 1)
        for x in bpy.data.collections["open riser"].objects: x.hide_render = not out; o.put(x, strap(o.rest[x.name]))
        foot = strap(hang.reshape(-1, 3)).reshape(2, 2, 3); guide = strap(d["guide"])
        # the toggles: stowed up against their rings until he has them, pulled down to let the brakes off, then let up
        low = 0. if o.bad else .24 * smooth(t, UNSTOW, UNSTOW + .35) * (1 - smooth(t, UNSTOW + .45, FLYING_)); o.low = low
        for x in bpy.data.collections["open toggle"].objects: V = strap(o.rest[x.name]); V[:, 2] -= low; x.hide_render = not out; o.put(x, V)
        # the lines: from each link through the slider's ring, together as far as the knot, then to the cloth. Loose, they snake
        e = np.linspace(0, 1, 44)[:, None]; Ls = []; wave = .10 * np.clip(1 - g, 0, 1) * (g > .02) + .02 * (1 - smooth(q, 0, .3)) + .045 * abs(ring_(q, 70., 8.)) + .060 * abs(ring_(bit, 60., 6.))      # snapped tight, they hum
        lean = rx(sway); below, above = foot.mean((0, 1)), R_.mean((0, 1))

        def wound(L, s):
            """The lines wound round each other between him and the canopy. `s`: how far up to the slider each point is, 0 to 1."""
            if not wind: return L
            s = np.clip(s, 0, 1)[:, None]; X = (L - H) @ lean; c = lerp((below - H) @ lean, (above - H) @ lean, s); c = c - X * 0; back = -wind * (1 - s); X = X - c; pinch = 1 - .84 * np.sin(np.pi * s) ** .6 * min(1., wind / 6); X = np.hstack([X[:, :1] * np.cos(back) - X[:, 1:2] * np.sin(back), X[:, :1] * np.sin(back) + X[:, 1:2] * np.cos(back), X[:, 2:]]) * [1, 1, 1]; X[:, :2] *= pinch; return (X + c) @ lean.T + H
        for a in range(8):
            for b in range(4):
                S, f = int(a >= 4), int(b >= 2); r0 = foot[S, f] + [(a % 4 - 1.5) * .0045, 0, .012]; r0_ = r0; r0 = (((r0 - H) @ lean) @ np.array([[math.cos(wind), math.sin(wind), 0], [-math.sin(wind), math.cos(wind), 0], [0, 0, 1]])) @ lean.T + H if wind else r0; r1 = R_[S, f] + [(a % 4 - 1.5) * .004, 0, 0]; pq = tie[a, [0, 1] if b < 2 else [2, 3]].mean(0); l1, l2 = np.linalg.norm(r1 - r0), np.linalg.norm(tie[a, b] - r1); kn = lerp(r1, pq, np.clip((.74 * (l1 + l2) - l1) / max(l2, 1e-6), .02, .9)); pts = np.array([r0, r1, kn, tie[a, b]]); run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; run = run / run[-1]; tt = np.sort(np.r_[np.linspace(0, 1, 42), run[1:3]]); L = np.stack([np.interp(tt, run, pts[:, j]) for j in range(3)], 1); u_ = tt[:, None]
                if snag: sl = float(smooth(g, .1, 1.)) * np.sin(np.pi * u_) ** .8; Ls.append(L + sl * np.hstack([.34 * np.sin(4.4 * u_ + .9 * a + 6.28319 * t) - .10, .26 * np.cos(5.2 * u_ + 1.3 * b + 12.5664 * t + a), .34 + .10 * math.sin(2.1 * a + b) + 0 * u_])); continue
                L = wound(L, tt / run[1])
                Ls.append(L + wave * np.sin(np.pi * u_) * np.hstack([np.sin(9 * u_ + a + 14 * t), np.cos(7 * u_ + b * .8 + 11 * t + S), 0 * u_]))
        o.draw(o.lines, Ls); o.lines[0].hide_render = not out; Ls = []
        for S in (0, 1):
            m = tails[S].mean(0); r0 = guide[S] - [0, 0, low]; r1 = R_[S, 1]; g0 = guide[S]; k0 = lerp(r1, m, .52 * (1 - .6 * up)); slack = .20 * up + .10 * (1 - smooth(t, UNSTOW + .2, FLYING_)) * 0
            for b in range(4): k1 = lerp(k0, tails[S][[0, 1] if b < 2 else [2, 3]].mean(0), .5); spun = (lambda p: (((p - H) @ lean) @ np.array([[math.cos(wind), math.sin(wind), 0], [-math.sin(wind), math.cos(wind), 0], [0, 0, 1]])) @ lean.T + H) if wind else (lambda p: p); pts = np.array([spun(r0), spun(g0) + 1e-4, r1, k0, k1, tails[S, b]]); run = np.r_[0, np.cumsum(np.maximum(np.linalg.norm(np.diff(pts, axis=0), axis=1), 1e-5))]; run /= run[-1]; tt = np.sort(np.r_[np.linspace(0, 1, 56), run[1:5]]); u_ = tt[:, None]; bow = np.where(u_ > run[2], np.sin(np.pi * (u_ - run[2]) / (1 - run[2])), 0); Ls.append(wound(np.stack([np.interp(tt, run, pts[:, j]) for j in range(3)], 1), (tt - run[1]) / (run[2] - run[1])) + (np.sin(np.pi * u_) * [.12 * math.sin(6.28319 * t + b), .1, .42 + .05 * b] * smooth(g, .1, 1.) if snag else 0) + bow * np.array([0, slack, slack * .3]) + wave * np.sin(np.pi * u_) * np.hstack([np.cos(8 * u_ + 12 * t), np.sin(7 * u_ + 9 * t + S), 0 * u_]))
        o.draw(o.brakes, Ls); o.brakes[0].hide_render = not out
        # the slider: a taut square held up under the cloth, bellied by the air, that ends as a small bag behind his head
        flat_ = squash((R + o.inn).reshape(-1, 3)).reshape(2, 2, 3); u, v = o.uv; dome = 16 * u * (1 - u) * v * (1 - v); s_ = float(np.linalg.norm(flat_[1, 0] - flat_[0, 0])); Q = o.four(flat_) + o.bag * (1 - up ** .5) + np.array([0, 0, 1.]) * dome * (.16 * min(1, 2.2 * up) * min(1, s_ / .5) + .012 * math.sin(38 * t) * min(1, 3 * up))
        for n in [x.name for x in bpy.data.collections["open slider"].objects]:
            x = bpy.data.objects[n]; V = o.rest[n]; x.hide_render = not out
            if n == "slider": o.put(x, Q)
            elif n in o.near: o.put(x, Q[o.near[n]] + V - o.sheet[o.near[n]])
            else: j = np.argmin(np.linalg.norm(V[:, None] - ring.reshape(1, 4, 3), axis=2), 1); o.put(x, V + (R_.reshape(4, 3) - ring.reshape(4, 3))[j])
        # the pilot chute and its bridle
        long = float(d["long"]); base = on(d["pins_at"]); pi = d["path_i"]; c = next(iter(o.wing.values())); s_ = Cloth(d["start"][None], np.array([7.]), np.array([.36]), C0) if not hasattr(o, "sew") else o.sew; o.sew = s_; sewn = squash(s_.put(P, np.array([full(7.)]), t, 0., swell))[0]; root = lerp(base, sewn, smooth(g, 0, .12)) if t >= tp else lerp(on(np.array([-.17, .15, pack.BOTTOM + .04])), base, smooth(t, LET_GO + .10, tp - .03))      # it peels out from under the flaps, from the pouch up to the pins
        fly_ = 0. if o.bad else smooth(q, 1.0, 2.9); wob = np.array([.34 * math.sin(6.28319 * t), .28 * math.cos(9.42478 * t), 0]) if o.bad else np.array([.10 * math.sin(7 * t), .10 * math.cos(5.3 * t), 0]) * (1 - .7 * fly_); far = swing_(d["chute_end"]); taut_ = float(np.linalg.norm(d["chute_end"] - d["start"])); way0 = unit(np.array([0, 0, 1.]) + wob)
        if t < LET_GO + 1e-6: hnd = d["hand"][min(i, len(d["hand"]) - 1)]; way = unit(np.array([.15, -.12, -1.])); fill, size = 0., .30; end = hnd - way * .235 if hold else hnd      # he has it by the handle, and the wind blows the rest up
        elif t < tp and i <= pi[-1]: end = d["path"][list(pi).index(i)]; z = smooth(t, LET_GO, tp - .08); side_ = np.array([-1., .15, .1]); way = unit(lerp(lerp(np.array([.15, -.12, -1.]), side_, min(1, 2 * z)), unit(end - root + [0, 0, 1.2]), max(0, 2 * z - 1))); fill, size = smooth(t, LET_GO + .12, tp + .06), lerp(.30, 1, smooth(t, LET_GO, LET_GO + .14)); 
        else: a = unit(d["path"][-1] - d["base"][int(tp * FPS)]); lean = unit(lerp(a, way0, smooth(t, tp, tp + .35))); way = unit(lerp(lean, unit(far - sewn), fly_)); end = root + way * lerp(long * .985, taut_, fly_); fill, size = lerp(.78, 1, smooth(t, tp, tp + .25)) - .10 * abs(math.sin(9.42478 * t)) * (1 - fly_), 1.; way = unit(lerp(way, d["chute_way"] @ tilt.T, fly_))
        if snag and t >= tp: end = ankle + way * 1.5; fill = .66 + .24 * math.sin(12.5664 * t)      # it flops about, half shut
        E0, a0 = d["chute_end"], d["chute_way"]; from mathutils import Quaternion; T = np.array(Vector(a0).rotation_difference(Vector(way)).to_matrix())
        for x in bpy.data.collections["open chute"].objects:
            r = o.rest[x.name] - E0; l = r @ a0; rad = r - l[:, None] * a0; x.hide_render = not hold
            if x.name.startswith("throw handle"): top = float(l.mean()); V = rad + a0 * ((l - top) + top * size * lerp(1.12, 1, fill))[:, None]
            else: g_ = np.arctan2(rad @ np.cross(a0, [0, 0, 1.]), rad[:, 2]); V = rad * (lerp(.10, 1, fill) * (1 + .25 * (1 - fill) * np.sin(5 * g_ + 9 * l + 21 * t)))[:, None] * lerp(.8, 1, size) + a0 * (l * size * lerp(1.12, 1, fill))[:, None]
            o.put(x, V @ T.T + end)
        e = np.linspace(0, 1, 160)[:, None]; L = root + (end - root) * e if o.round is None or t < LET_GO or go > .3 else curve([root, lerp(o.round, lerp(root, end, .25), smooth(go, .08, .3)), end], 160); gap = max(0, long - .07 - np.linalg.norm(end - root)) if q < 1 else 0; amp = min(.16, .30 * math.sqrt(gap * max(np.linalg.norm(end - root), .05))); L = L + np.sin(np.pi * e) * amp * np.hstack([np.sin(11 * e - 16 * t), np.cos(8 * e - 13 * t), .4 * np.sin(13 * e)]); L = lerp(L, swing_(o.B), fly_ ** 2) if fly_ > 0 else L; tw = 2.2 * np.sin(e * 5) * ease(e * 3); N = np.stack([np.sin(tw), .2 + 0 * e, np.cos(tw)], -1)[:, 0]
        if snag and t > ts - .12:      # from the folded canopy to his ankle, twice and a bit round it, and up to the pilot chute
            z = smooth(t, ts - .12, ts); X = unit(np.cross(shin, [0, 1., .1])); Y = np.cross(shin, X); th = np.linspace(0, 2 * np.pi * 2.3, 70)[:, None]; coil = ankle + shin * np.linspace(-.13, .02, 70)[:, None] + (X * np.cos(th) + Y * np.sin(th)) * .066; ramp = np.linspace(0, 1, 34)[:, None]; far_ = np.linspace(0, 1, 56)[:, None]; W_ = np.vstack([lerp(sewn, coil[0], ramp) + np.sin(np.pi * ramp) * [-.16, -.10, .12], coil, lerp(coil[-1], end, far_)]); Nw = N.copy(); Nw[34:104] = X * np.cos(th) + Y * np.sin(th); L, N = lerp(L, W_, z), lerp(N, Nw, z)
        o.draw(o.strap, [L], [N]); o.strap[0].hide_render = not hold
        for x in bpy.data.collections["open pins"].objects:
            V = o.rest[x.name].copy(); x.hide_render = not out; j = np.argmin(np.stack([np.linalg.norm(V - o.B[k], axis=1) for k in (52, 60)]), 0)
            for m, k in enumerate((52, 60)): A, Z = [np.stack([unit(np.gradient(Y, axis=0)[k]), unit(np.cross(unit(np.gradient(Y, axis=0)[k]), [1, .1, 0]))]) for Y in (o.B, L)]; A, Z = [np.vstack([Y, np.cross(Y[0], Y[1])]) for Y in (A, Z)]; V[j == m] = (o.rest[x.name][j == m] - o.B[k]) @ A.T @ Z + L[k]
            o.put(x, V)
        bpy.context.view_layer.update(); o.up, o.q, o.g = up, q, g; o.top = float(max(end[2], (centre[2] if q < 0 else P[..., 2].max()))); return made


def light(o, many):
    """Fewer points for the same shape, each of them one of the full one's, so it can follow the full one through the opening. Returns the faces, their places and which points."""
    from mathutils.kdtree import KDTree; me = o.data; n = len(me.vertices)
    if o.name in TUBES:
        k, long, side = TUBES[o.name]; keep = np.unique(np.r_[np.arange(0, long, 4), long - 1]); pick = [0, side // 3, 2 * side // 3]; idx = np.concatenate([[c * long * side + r * side + q for r in keep for q in pick] for c in range(k)]); return np.concatenate([tube(len(keep), 3) + c * len(keep) * 3 for c in range(k)]).tolist(), idx
    c = o.copy(); c.data = me.copy(); bpy.context.scene.collection.objects.link(c); c.hide_viewport = False; w = c.modifiers.new("w", "WELD"); w.merge_threshold = .0004; m = c.modifiers.new("d", "DECIMATE"); m.ratio = min(1, many / n); e = c.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); kd = KDTree(n); [kd.insert(v.co, i) for i, v in enumerate(me.vertices)]; kd.balance(); idx = np.array([kd.find(v.co)[1] for v in q.vertices]); F = [tuple(p.vertices) for p in q.polygons]; mats = [p.material_index for p in q.polygons]; e.to_mesh_clear(); bpy.data.objects.remove(c); LIGHT[o.name] = mats; return F, idx


LIGHT, TUBES = {}, {"open lines": (32, 44, 5), "open brakes": (8, 60, 5), "open bridle": (1, 160, len(strip(.0254, .0011)))}
WANT = {"top skin": 5200, "bottom skin": 3000, "rib": 1500, "stabiliser": 500, "slider": 260, "pilot chute": 420, "pilot chute mesh": 260, "throw handle": 60, "riser": 500, "links": 200, "toggle": 160}      # points; everything else on it is too small to see from outside


def export(path, kind):
    """One opening for the game: his skeleton moving, and a light canopy whose shape goes through `KEYS` stages (morph targets) in step with him. Zero is halfway between the rings on his harness."""
    f = Film(path, kind); sc = bpy.context.scene; rig = f.rig; H = Vector(f.H); sc.render.fps = FPS; base = lambda x: x.name.split(".")[0]; last = int(END * FPS); parts = [x for x in bpy.data.objects if x.type == "MESH" and (x.name in TUBES or base(x) in WANT and x.users_collection[0].name.startswith("open "))]; f.moment(last); full = []; F, M, at, n = [], [], [], 0; mats = []
    for x in parts:
        fs, idx = light(x, WANT.get(base(x), 0)); full.append((x, idx)); own = LIGHT.get(x.name, [0] * len(fs)); F += [tuple(q + n for q in p) for p in fs]
        for m in x.data.materials:
            if m not in mats: mats.append(m)
        M += [mats.index(x.data.materials[k]) for k in own]; n += len(idx)
    uvs = []
    for x, idx in full: u = np.zeros((len(x.data.vertices), 2)); li = np.empty(len(x.data.loops), "i4"); x.data.loops.foreach_get("vertex_index", li); q = np.empty(len(li) * 2, "f4"); x.data.uv_layers[0].data.foreach_get("uv", q); u[li] = q.reshape(-1, 2); uvs.append(u[idx])
    wear_ = np.vstack([(lambda c: (x.data.color_attributes["wear"].data.foreach_get("color", c), c.reshape(-1, 4))[1])(np.empty(len(x.data.vertices) * 4, "f4"))[idx] for x, idx in full]); shape = lambda: np.vstack([np.where(x.hide_render, np.nan, coords(x)[idx]) for x, idx in full]); start = int(THROW * FPS); quick = int((f.ts - .07) * FPS), int((f.ts + HIT + .5) * FPS); keys = sorted({*range(start, quick[0], 2), *range(*quick), *range(quick[1], int(4.0 * FPS), 3), *range(int(4.0 * FPS), last, 3 if f.bad else 12), last}); S = []
    for i in keys: f.moment(i); S.append(shape())
    for a in range(len(S) - 2, -1, -1): hole = np.isnan(S[a]); S[a] = np.where(hole, (S[a + 1] if hole.all() else np.nanmean(S[a], 0)[None]), S[a])      # what is not out yet waits, too small to see, where the rest is. Before anything is out, all of it does as in the next stage: left blank, it was written as the open canopy, and flashed over him
    me = bpy.data.meshes.new("canopy light"); me.from_pydata((S[-1] - f.H).tolist(), [], F); [me.materials.append(m) for m in mats]; me.polygons.foreach_set("material_index", M); me.shade_smooth(); li = np.empty(len(me.loops), "i4"); me.loops.foreach_get("vertex_index", li); me.uv_layers.new(name="UVMap").data.foreach_set("uv", np.vstack(uvs)[li].astype("f4").ravel()); me.color_attributes.new("wear", "BYTE_COLOR", "POINT").data.foreach_set("color", wear_.astype("f4").ravel()); o = bpy.data.objects.new("canopy light", me); sc.collection.objects.link(o); o.shape_key_add(name="full")
    for j, i in enumerate(keys[:-1]):
        k = o.shape_key_add(name=f"t{i / FPS:.2f}"); k.data.foreach_set("co", (S[j] - f.H).astype("f4").ravel())
        for t, v in ((keys[j - 1] if j else 0, 0 if j else 1), (i, 1), (keys[j + 1], 0)): k.value = v; k.keyframe_insert("value", frame=t + 1)
    for c in curves(o.data.shape_keys.animation_data): [setattr(p, "interpolation", "LINEAR") for p in c.keyframe_points]
    for b in rig.pose.bones: b.rotation_mode = "QUATERNION"
    old = None
    for i in range(last + 1):
        f.stand(i); A = pose_now(rig)
        if old is not None: A[:, 3:] *= np.where(np.sum(A[:, 3:] * old[:, 3:], 1, keepdims=True) < 0, -1, 1)
        old = A
        for b, v in zip(rig.pose.bones, A):
            b.location, b.rotation_quaternion = v[:3], v[3:]; b.keyframe_insert("rotation_quaternion", frame=i + 1)
            if b.name == "pelvis": b.keyframe_insert("location", frame=i + 1)
    rig.animation_data.action.name = o.data.shape_keys.animation_data.action.name = "opening " + kind; [bpy.data.actions.remove(a) for a in list(bpy.data.actions) if a not in (rig.animation_data.action, o.data.shape_keys.animation_data.action)]; rig.location = -H; sc.frame_start, sc.frame_end = 1, last + 1
    for m in mats:
        t = m.node_tree
        if m.name.startswith("canopy "): t.links.new(t.nodes["Principled BSDF"].outputs[0], t.nodes["Material Output"].inputs[0]); t.links.new(t.nodes["used"].outputs[0], t.nodes["Principled BSDF"].inputs["Base Color"])
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); rig.select_set(True); name = f"{OUT}/opening_{kind}.glb"; bpy.ops.export_scene.gltf(filepath=name, use_selection=True, export_format="GLB", export_image_format="WEBP", export_image_quality=75, export_animations=True, export_animation_mode="ACTIVE_ACTIONS", export_morph=True, export_morph_normal=False, export_morph_animation=True, export_rest_position_armature=True, export_optimize_animation_size=True); print("EXPORTED", kind, n, "points,", sum(len(p) - 2 for p in F), "triangles,", len(keys), "stages,", round(os.path.getsize(name) / 1e6, 1), "MB")


def curves(a):
    """An action's curves, wherever this Blender keeps them."""
    act = a.action; return list(act.fcurves) if hasattr(act, "fcurves") else [c for l in act.layers for s in l.strips for b in s.channelbags for c in b.fcurves]


SHOTS = {      # where the camera looks, and from where, second by second
    "main": [(0, (0, -.05, 1.35), (-2.5, -3.0, .7), 50), (1.1, (0, -.05, 1.4), (-2.5, -3.0, .8), 50), (1.6, (0, 0, 2.7), (-4.4, -5.4, .2), 36), (2.1, (0, 0, 3.1), (-5.4, -6.8, -.6), 34), (3.0, (0, .1, 3.3), (-5.2, -7.2, -1.0), 35), (4.3, (0, .25, 3.0), (-4.4, -8.6, -.4), 38), (6.6, (0, .25, 2.9), (-3.4, -9.2, -.1), 40)],
    "close": [(0, (-.1, .1, 1.35), (-2.2, 1.6, 1.0), 45), (1.2, (-.1, .1, 1.4), (-2.2, 1.6, 1.0), 45), (2.0, (0, .1, 1.6), (-2.4, 1.9, .9), 32), (6.6, (0, .1, 1.6), (-2.4, 1.9, .9), 32)],
    "front": [(0, (0, 0, 1.2), (-1.7, -2.6, .3), 42), (6.6, (0, 0, 1.2), (-1.7, -2.6, .3), 42)],
    "hands": [(0, (0, -.1, 1.45), (-1.5, -1.5, .9), 45), (6.6, (0, -.1, 1.45), (-1.5, -1.5, .9), 45)],
    "below": [(0, (0, 0, 3.0), (1.6, -2.6, -2.4), 20), (6.6, (0, .2, 3.4), (1.6, -2.6, -2.4), 20)]}


def aimed(view, t, ts, kind="belly"):
    K = SHOTS[view]; T = [k[0] for k in K]; g = lambda j: sum(w * h for w, h in zip((.25, .5, .25), [np.array([np.interp(t + dt, T, [k[j][m] for k in K]) for m in range(3)]) for dt in (-.25, 0, .25)])); c = bpy.context.scene.camera; look, off = g(1), g(2); off = off * (1 - .42 * float(smooth(t, ts, ts + .8))) if kind == "caught" else off; late = [max(0, t - ts) / .13, max(0, t - ts - HIT) / .17]; look = look - [0, 0, sum(j * x * math.exp(1 - x) for j, x in zip(JUMP if kind not in SAME else (.55, 0), late))]; shake = .30 * math.exp(-1.1 * late[0]) * (late[0] > 0) + math.exp(-.75 * late[1]) * (late[1] > 0) * (kind not in SAME); look = look + .075 * shake * np.array([math.sin(83 * t), 0, math.sin(97 * t + 1)]); c.location = Vector(look + off); c.rotation_euler = (-Vector(off)).to_track_quat("-Z", "Y").to_euler(); c.data.lens = float(np.interp(t, T, [k[3] for k in K])); c.data.clip_start = .02; c.data.clip_end = 500
    if kind in SAME and t > ts - .1:      # he spins, and rocks: here the camera goes round him instead, in the game he does
        a = t - ts + .1; k = smooth(a, 0, .8); at = Matrix.Translation(Vector(look)); bpy.context.view_layer.update(); m = Matrix.LocRotScale(c.location, c.rotation_euler, None); c.matrix_world = at @ Matrix.Rotation(math.radians((95 if kind == "caught" else 250) * k * a), 4, "Z") @ Matrix.Rotation(math.radians(16 * k * math.sin(2.6 * a)), 4, "X") @ at.inverted() @ m


def film(path, frames, view, kind):
    f = Film(path, kind); sc = bpy.context.scene; print("ready", round(time.time() - BEGAN), "s"); fine = "fine" in ARGS; sc.eevee.taa_render_samples = 20 if fine else 10; sc.render.resolution_x, sc.render.resolution_y = (720, 720) if fine else (520, 520); sc.render.resolution_percentage = 100
    for i in frames:
        made = f.moment(i); "rough" in ARGS or pack.press(made);      # `rough`: for a quick look. His cloth may show through the straps
        aimed(view, i / FPS, f.ts, kind); sc.render.filepath = f"{OUT}/{kind}_{view}{i:03d}.png"; bpy.ops.render.render(write_still=True); print("FRAME", i, "slider", round(f.up, 2), "lines", round(f.g, 2), round(time.time() - BEGAN, 1), "s")


if __name__ == "__main__":
    try:
        if "stage" in ARGS: stage(ARGS[ARGS.index("stage") + 1])
        if "film" in ARGS:
            k = ARGS.index("film"); view = next((a for a in ARGS if a in SHOTS), "main"); film(ARGS[k + 1], [int(q) for q in ARGS[k + 2].split(",")], view, next((a for a in ARGS if a in WAYS), "belly"))
        if "export" in ARGS: k = ARGS.index("export"); export(ARGS[k + 1], ARGS[k + 2])
        print("done")
    except Exception:
        import traceback; traceback.print_exc(); print("Error")
