"""His walk and run, from recordings of real people. Plain Python with numpy.

  python untitled/tools/mocap.py <folder of .bvh recordings> [out.bin]

Replaces the walk and the run in untitled/person/moves.bin (or writes out.bin) and leaves every other move in it as it was. Run it again after togame.py has made moves.bin, or the old
hand-made walk and run are back. The recordings are Carnegie Mellon's (mocap.cs.cmu.edu; PERSON.md, "Walking" says how they came here and on what terms). They are not in the project.
The run is not theirs since 2026-12-31 but the University of Bath's: runner.py reads it, and `faster()` below takes it on to PACE.

What it does to one: finds where each foot lands and leaves; turns his bones the way the person's went, bone by bone, so different proportions don't matter; closes the loop; and then
puts his feet right, since a recording's feet always slide a little: a shoe on the ground stays there, heel first, then flat, then rolling off the ball. A loop is two strides and starts
as his right heel lands, with the four landings a quarter apart, which feet.js counts on."""
import gzip, json, os, struct, sys
import numpy as np
import runner

UNIT = .05644                                                            # metres in one of Carnegie Mellon's units
PICK = {"walk": ("35_01", 128), "run": ("P006", 128)}                      # the recording, and frames in the finished loop
PACE = 1609.344 / 300                                                    # what the run is made for, metres a second: a five minute mile (Ric, 2026-12-31). RUN in body.js is the same
SOLE = .0236; HEEL, TIP = -.055, .085                                    # as feet.js has his shoe: its bottom under the ankle bone's lowest, how far behind the ankle and past the toes it goes
SPARE = {"walk": .03, "run": .02}                                      # metres his hips may dip for a leg that can't reach: more is a taller walk
BENDS = .35                                                              # how far his toes bend back in a shoe before he goes up on the tips of them, radians
PEEL = 22                                                                # the most degrees his heel may come up past the recording's for a leg that would not reach, running
EVEN = {"walk": 0, "run": .8}                                            # how alike his two sides are made, 0 to 1: this runner carries one arm much higher
HERE = os.path.dirname(os.path.abspath(__file__)); BIN = HERE + "/../person/moves.bin"
C = np.array([[1., 0, 0], [0, 0, -1], [0, 1, 0]])                        # their Y up, facing +Z, to his Z up, facing -Y
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


# ---- turns, as matrices and as x y z w
def about(axis, a):
    axis = unit(np.asarray(axis, float)); a = np.asarray(a, float); x, y, z = np.moveaxis(np.broadcast_to(axis, a.shape + (3,)), -1, 0); c, s = np.cos(a), np.sin(a); t = 1 - c
    return np.stack([np.stack([t * x * x + c, t * x * y - s * z, t * x * z + s * y], -1), np.stack([t * x * y + s * z, t * y * y + c, t * y * z - s * x], -1), np.stack([t * x * z - s * y, t * y * z + s * x, t * z * z + c], -1)], -2)
def quat(R):
    m = np.asarray(R).reshape(-1, 3, 3); d = np.stack([m[:, 0, 0], m[:, 1, 1], m[:, 2, 2]], 1); t = d.sum(1); q = np.zeros((len(m), 4)); pick = np.argmax(np.column_stack([d, t]), 1)
    for k in range(4):
        i = np.flatnonzero(pick == k); M = m[i]
        if k == 3: q[i] = np.column_stack([M[:, 2, 1] - M[:, 1, 2], M[:, 0, 2] - M[:, 2, 0], M[:, 1, 0] - M[:, 0, 1], 1 + t[i]])
        else: a, b, c = k, (k + 1) % 3, (k + 2) % 3; q[i, a] = 1 + 2 * d[i, a] - t[i]; q[i, b] = M[:, a, b] + M[:, b, a]; q[i, c] = M[:, a, c] + M[:, c, a]; q[i, 3] = M[:, c, b] - M[:, b, c]
    return unit(q).reshape(np.shape(R)[:-2] + (4,))
def matrix(q): x, y, z, w = np.moveaxis(unit(np.asarray(q, float)), -1, 0); return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1), np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1), np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)
def vec(R): q = quat(R); q = np.where(q[..., 3:] < 0, -q, q); s = np.linalg.norm(q[..., :3], axis=-1, keepdims=True); return np.where(s > 1e-9, q[..., :3] / np.maximum(s, 1e-9) * 2 * np.arctan2(s, q[..., 3:]), 0)      # a turn as an axis as long as its angle
def turn(v): v = np.asarray(v, float); a = np.linalg.norm(v, axis=-1); return about(np.where(a[..., None] > 1e-9, v, [1., 0, 0]), a)
def mean(R): u, _, w = np.linalg.svd(np.asarray(R).reshape(-1, 3, 3).mean(0)); return u @ np.diag([1, 1, np.linalg.det(u @ w)]) @ w
T = lambda m: np.swapaxes(m, -1, -2)
mul = lambda m, v: np.einsum("...ij,...j->...i", m, v)
def frame(d, x): d = unit(d); x = unit(x - (x * d).sum(-1, keepdims=True) * d); return np.stack([d, x, np.cross(d, x)], -1)      # a bone by the way it points and the axis its joint bends about
def smooth(v, s, loop=False): r = int(s * 3 + 1); k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum(); w = np.pad(v, [(r, r)] + [(0, 0)] * (v.ndim - 1), "wrap" if loop else "edge"); return np.apply_along_axis(lambda c: np.convolve(c, k, "valid"), 0, w)
ease = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1))


class Person:
    """A recording: where every joint is and how far it is turned from standing with arms out, 120 times a second."""
    def __init__(o, path):
        names, par, off, ch, st, end = [], [], [], [], [], False; L = open(path).read().split("\n")
        for i, l in enumerate(L):
            w = l.split()
            if not w: continue
            if w[0] in ("ROOT", "JOINT"): names.append(w[1]); par.append(st[-1] if st else -1); cur, end = len(names) - 1, False
            elif w[0] == "End": end = True
            elif w[0] == "{": st.append(-1 if end else cur)
            elif w[0] == "}": st.pop(); end = False
            elif w[0] == "OFFSET" and not end: off.append([float(x) for x in w[1:]])
            elif w[0] == "CHANNELS": ch.append(w[2:])
            elif w[0] == "MOTION": break
        D = np.array([[float(x) for x in l.split()] for l in L[i + 3:] if l.strip()]); off = np.array(off); G, P, c = [], [], 0
        for j in range(len(names)):
            R, t = np.tile(np.eye(3), (len(D), 1, 1)), np.tile(off[j], (len(D), 1))
            for k in ch[j]:
                if k.endswith("position"): t[:, "XYZ".index(k[0])] += D[:, c]
                else: R = R @ about(np.eye(3)["XYZ".index(k[0])], np.radians(D[:, c]))
                c += 1
            u = par[j]; G.append(R if u < 0 else G[u] @ R); P.append(t if u < 0 else P[u] + mul(G[u], off[j]))
        at = {n: j for j, n in enumerate(names)}; o.at = lambda n: o.P[at[n]]; o.of = lambda n: o.D[at[n]]; o.rest = lambda n: o.P0[at[n]]
        P = np.array(P) @ C.T * UNIT; G = np.array(G); o.P0, o.P = P[:, 0], P[:, 1:]; o.D = C @ G[:, 1:] @ T(G[:, :1]) @ C.T; o.n = len(D) - 1
        o.leg = np.mean([np.linalg.norm(o.rest(s + "Leg") - o.rest(s + "UpLeg")) + np.linalg.norm(o.rest(s + "Foot") - o.rest(s + "Leg")) for s in ("Left", "Right")])


class Guy:
    def __init__(o, info): o.names, o.parent, o.head = info["bones"], info["parent"], np.array(info["head"]); o.id = {b: i for i, b in enumerate(o.names)}; h = lambda b: o.head[o.id[b]]; o.l1, o.l2 = np.linalg.norm(h("calf_l") - h("thigh_l")), np.linalg.norm(h("foot_l") - h("calf_l")); o.h = h
    def solve(o, L, t):
        """Every bone's own turn and place, from its turn as seen from the bone above."""
        n = len(t); Q, H = np.zeros((n, len(o.names), 3, 3)), np.zeros((n, len(o.names), 3))
        for i, u in enumerate(o.parent):
            if u < 0: Q[:, i] = np.eye(3); H[:, i] = o.head[i]
            else: Q[:, i] = Q[:, u] @ L[:, i]; H[:, i] = t if o.names[i] == "pelvis" else H[:, u] + mul(Q[:, u], o.head[i] - o.head[u])
        return Q, H


def fitted(m, g):
    """His bones, turned as the person's were. Also where the person's hips went, at his size."""
    n = m.n; Q = {}; size = (g.l1 + g.l2) / m.leg; h = m.at("Hips"); way = h[-1] - h[0]; face = T(about([0, 0, 1], np.arctan2(way[0], -way[1])))      # turned to go -Y
    D = lambda k: face @ m.of(k)
    Q["pelvis"] = D("Hips"); Q["spine_01"] = D("LowerBack"); Q["spine_02"] = D("Spine"); Q["spine_03"] = D("Spine1"); Q["neck_01"] = D("Neck1"); Q["head"] = D("Head")
    for s, S in (("_l", "Left"), ("_r", "Right")):
        Q["clavicle" + s] = D(S + "Shoulder")
        for a, b, c, A, B, E in (("upperarm", "lowerarm", "hand", "Arm", "ForeArm", "Hand"), ("thigh", "calf", "foot", "UpLeg", "Leg", "Foot")):
            u, f = mul(face, m.at(S + B) - m.at(S + A)), mul(face, m.at(S + E) - m.at(S + B)); hinge = np.cross(u, f); knee = a == "thigh"
            own = np.array([1., 0, 0]) if knee else unit((mul(T(D(S + A)), hinge)).sum(0))      # the axis his joint bends about, kept with the bone: a straight arm or leg doesn't show it
            x = mul(D(S + A), own); his = np.array([1., 0, 0]) if knee else np.cross(g.h(b + s) - g.h(a + s), g.h(c + s) - g.h(b + s))
            Q[a + s] = frame(u, x) @ T(frame(g.h(b + s) - g.h(a + s), his)); Q[b + s] = frame(f, x) @ T(frame(g.h(c + s) - g.h(b + s), his))
        Q["foot" + s] = D(S + "Foot")
    mid = mul(face, (m.at("LeftUpLeg") + m.at("RightUpLeg")) / 2 - h[0] * [1, 1, 0]) * size      # by the middle of the hip joints: what the recording calls the hips is 10 cm above them
    return Q, mid - mul(Q["pelvis"], (g.h("thigh_l") + g.h("thigh_r")) / 2 - g.h("pelvis"))


def landings(Q, H, g, s, fps=120.):
    """When a foot is on the ground: the lowest of its heel, ball and toe near the floor, and still. As [first frame, last frame]."""
    pts = shoe(Q["foot" + s], Q["foot" + s], H, g, s); low = pts[..., 2].min(1); floor = np.percentile(low, 4); k = pts[..., 2].argmin(1); p = pts[np.arange(len(k)), k]; v = np.linalg.norm(np.gradient(smooth(pts, 1.5), 1 / fps, axis=0)[np.arange(len(k)), k], axis=1)
    on = (low < floor + .03) & (v < 1.3); on = smooth(on.astype(float)[:, None], 2)[:, 0] > .5; e = np.flatnonzero(np.diff(np.r_[0, on.astype(int), 0])); return [(a, b - 1) for a, b in zip(e[::2], e[1::2]) if b - a > 8], floor


def shoe(F, B, ankle, g, s):
    """The bottom of his shoe: heel, ball and tip of the toe, for a foot and toes turned F and B with its ankle there."""
    a, b = g.h("foot" + s), g.h("ball" + s); d = unit((b - a) * [1, 1, 0]); ball = ankle + mul(F, b - a); heel = a + d * HEEL; heel[2] = -SOLE; under = b * [1, 1, 0] + [0, 0, -SOLE]; tip = b + d * TIP; tip[2] = -.0179
    return np.stack([ankle + mul(F, heel - a), ball + mul(B, under - b), ball + mul(B, tip - b)], 1)


def strides(name, clip, m, g, N, first=0):
    """Whole strides of a recording as one loop of his: every bone, where his hips are, metres a loop, metres a second, and the share of a stride a foot is down."""
    Q, hip = fitted(m, g); print(f"\n{name}: {clip}, {m.n} frames, his size {(g.l1 + g.l2) / m.leg:.3f}")
    # the feet: level where the person's were flat on the ground
    ankle = {}; H = hip
    def legs(Q, hip): return {s: hip + mul(Q["pelvis"], g.h("thigh" + s) - g.h("pelvis")) + mul(Q["thigh" + s], g.h("calf" + s) - g.h("thigh" + s)) + mul(Q["calf" + s], g.h("foot" + s) - g.h("calf" + s)) for s in ("_l", "_r")}
    down = {}
    for _ in range(2):
        ankle = legs(Q, hip)
        for s in ("_l", "_r"):
            down[s] = m.down[s] if hasattr(m, "down") else landings(Q, ankle[s], g, s)[0]; mid = np.concatenate([np.arange(int(a + .3 * (b - a)), int(a + .55 * (b - a))) for a, b in down[s]]); M = mean(Q["foot" + s][mid]); f = M @ [0, -1, 0]; yaw = about([0, 0, 1], np.arctan2(f[0], -f[1])); Q["foot" + s] = Q["foot" + s] @ T(M) @ yaw
            print(" ", s, "down", down[s], "toes out %.0f degrees" % np.degrees(np.arctan2(f[0], -f[1]) * (1 if s == "_l" else -1)))
    # whole strides, from one landing of his right foot to another
    R, L = [a for a, _ in down["_r"]], [a for a, _ in down["_l"]]; R = [a for a in R if a > 2][first:]; k = min(2, len(R) - 1); assert k > 0, "no whole stride in it: too short, or a landing was missed"; a, b = R[0], R[k]; left = [x for x in L if a < x < b]; marks = [a]; [marks.extend([x, y]) for x, y in zip(left, R[1:k + 1])]
    want = np.linspace(0, 1, len(marks)); got = (np.array(marks) - a) / (b - a); print("  strides", k, "landings at", got.round(3), "in %.2f s" % ((b - a) / 120))
    # the landings a quarter of a loop apart: slower here, quicker there, by a hair
    u = np.arange(N // (3 - k)) / (N // (3 - k)); bend = lambda x: np.interp(x, want, got - want); fine = np.linspace(0, 1, 400, endpoint=False); fix = smooth(bend(fine)[:, None], 22, True)[:, 0]; fix = fix - np.interp(0, fine, fix) * 1; when = a + (u + np.interp(u, fine, fix, period=1)) * (b - a)
    i = np.floor(when).astype(int); w = when - i
    def sample(R): q0, q1 = R[i], R[np.minimum(i + 1, m.n - 1)]; q = q0 @ turn(vec(T(q0) @ q1) * w[:, None]); e = vec(T(R[b]) @ R[a]); return q @ turn(e * u[:, None])      # what is left over at the end is shared out along the way, so it closes
    P = {k_: sample(v) for k_, v in Q.items()}; far = hip[b] - hip[a]; hp = hip[i] * (1 - w[:, None]) + hip[np.minimum(i + 1, m.n - 1)] * w[:, None]; hp = hp - hip[a] - far * u[:, None]; hp[:, 2] += hip[a, 2]; hp[:, :2] -= hp[:, :2].mean(0); loop = -far[1]
    if k == 1: P = {k_: np.concatenate([v, v]) for k_, v in P.items()}; hp = np.concatenate([hp, hp]); loop *= 2
    speed = loop / ((b - a) / 120 * (3 - k)); off = {s: np.mean([(y - x + 1) for x, y in down[s] if x > 2 and y < m.n - 4]) / ((b - a) / k) for s in down}; share = float(np.mean(list(off.values())))
    if hasattr(m, "speed"): speed = m.speed; loop = speed * (b - a) / 120 * (3 - k)      # on a belt it is known, and needs no scaling to his size
    print("  %.2f m a loop, %.2f m/s, foot down for %.3f of a stride" % (loop, speed, share), {s: round(float(v), 3) for s, v in off.items()})
    return P, hp, loop, speed, share


def faster(name, folder, g, N):
    """The Bath runner at PACE. His fastest was 4.68 m/s, so the last of it is not recorded: it is what he himself changed between his slower runs and that one, carried on. His own two fast strides stay as they are under it."""
    runs = {}
    for kind in ("slow", "norm", "fast"):
        if os.path.exists(f"{folder}/bath/parts/flat_{kind}.z"): m = runner.Runner(f"{folder}/bath/parts", kind, sys.modules[__name__]); runs[kind] = strides(name, "P006 " + kind, m, g, N) + (m.speed,); runs[kind] = [runs[kind]] + [strides(name, "P006 " + kind, m, g, N, i) + (m.speed,) for i in range(2, len([x for x, _ in m.down["_r"] if x > 2]) - 2, 2)]
    P, hp, loop, _, share, v0 = runs["fast"][0]; both = lambda R: R @ turn(vec(T(R) @ np.roll(R, -N // 2, 0)) / 2); pair = lambda h: (h + np.roll(h, -N // 2, 0)) / 2; rest = [r for k, r in runs.items() if k != "fast"]; assert rest, "a second speed is needed to see what he changes"
    # every whole pair of strides there is, each against this one, and how that changes with speed: a straight line through them all
    every = [r for l in runs.values() for r in l]; mid = np.mean([r[5] for r in every]); w = sum((r[5] - mid) ** 2 for r in every); on = lambda f: sum(f(r) * (r[5] - mid) for r in every) / w * (PACE - v0); add = {k: smooth(on(lambda r: vec(T(both(P[k])) @ both(r[0][k]))), N / 40, True) for k in P}; hop = smooth(on(lambda r: pair(r[1]) - pair(hp)), N / 40, True); far, less = on(lambda r: r[2] - loop), on(lambda r: r[4] - share)
    print("\n  from %.2f to %.2f m/s, by %d loops of %s: %.2f m a loop to %.2f, foot down %.3f to %.3f; most any joint is moved: %s" % (v0, PACE, len(every), ", ".join(runs), loop, loop + far, share, share + less, ", ".join("%s %.0f" % (k, a) for a, k in sorted(((np.degrees(np.linalg.norm(v, axis=1).max()), k) for k, v in add.items()), reverse=True)[:5])))
    return {k: v @ turn(add[k]) for k, v in P.items()}, hp + hop, loop + far, PACE, share + less, m.hold


def made(name, folder, g, hands):
    clip, N = PICK[name]; hold = None
    if clip == "P006": P, hp, loop, speed, share, hold = faster(name, folder, g, N)
    else: P, hp, loop, speed, share = strides(name, clip, Person(f"{folder}/{clip}.bvh"), g, N)
    even = 0 if hold else EVEN[name]
    # how he holds himself: his own back is straight, and he looks ahead
    pitch = lambda R: np.degrees(np.arctan2(-(R @ [0, 0, 1])[1], (R @ [0, 0, 1])[2])); print("  leans", {k_: round(float(pitch(mean(P[k_]))), 1) for k_ in ("pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head")})
    hold_ = hold; hold = hold or {"walk": {"pelvis": 2, "spine_01": 1, "spine_02": 2, "spine_03": 2, "neck_01": 4, "head": 1}, "run": {"pelvis": 8, "spine_01": 8, "spine_02": 9, "spine_03": 11, "neck_01": 13, "head": 3}}[name]
    for k_, p in hold.items(): P[k_] = about([1, 0, 0], np.radians(p)) @ T(mean(P[k_])) @ P[k_]
    for s in ("_l", "_r"): c = mean(P["clavicle" + s]); P["clavicle" + s] = P["spine_03"] @ T(mean(P["spine_03"])) @ turn(vec(T(c) @ P["clavicle" + s]))      # his shoulders give as theirs did, from where his own hang
    n = N; phase = np.arange(n) / n
    if even:                                                       # partway to his own mirror image half a stride later
        F = np.diag([-1., 1, 1]); other = lambda k_: k_[:-2] + {"_l": "_r", "_r": "_l"}[k_[-2:]] if k_[-2:] in ("_l", "_r") else k_; far_ = {k_: F @ np.roll(v, -n // 4, 0) @ F for k_, v in P.items()}; P = {k_: v @ turn(vec(T(v) @ far_[other(k_)]) * even / 2) for k_, v in P.items()}; m_ = np.roll(hp, -n // 4, 0) * [-1, 1, 1]; hp = hp + (m_ - hp) * even / 2
    while True:                                                          # a foot leaves the ground at the latest when his leg can't reach it
        P_, hp_ = dict(P), hp.copy(); short = ground(P_, hp_, g, phase, loop, share, name, bool(hold_))
        if short <= SPARE[name] + .003 or share < .2: P, hp = P_, hp_; break
        share -= .005
    print("  foot down for %.3f" % share)
    # as seen from the bone above, and his hands and fingers as they were
    ids = {b_: i_ for i_, b_ in enumerate(g.names)}; G = np.tile(np.eye(3), (n, len(g.names), 1, 1)); out = np.tile(np.eye(3), (n, len(g.names), 1, 1)); src = np.arange(n) / n * len(hands); j = np.round(src).astype(int) % len(hands)
    for i_, b_ in enumerate(g.names):
        p = g.parent[i_]
        if b_ in P: G[:, i_] = P[b_]; out[:, i_] = T(G[:, p]) @ P[b_]
        elif p >= 0: out[:, i_] = matrix(hands[j, i_] / 32767); G[:, i_] = G[:, p] @ out[:, i_]
    q = quat(out); q = np.where(q[..., 3:] < 0, -q, q); check(name, out, hp, g, loop, share)
    return np.round(q * 32767).astype("<i2"), hp.astype("<f4"), {"far": round(float(loop), 4), "speed": round(float(speed), 3), "down": round(float(np.floor(share * N / 2 + 1e-6) / (N / 2)), 5), "from": clip}


def ground(P, hp, g, phase, loop, share, name, own=False):
    """Puts his feet on the ground (z = 0 is under his bare feet, the bottom of his shoes SOLE below it) and his legs between them and his hips."""
    n = len(phase); st = {}; peel = {s: np.zeros(n) for s in ("_l", "_r")}; slip = {"_l": 0., "_r": 0.}; F0 = {s: P["foot" + s] for s in peel}
    def stand(s):
        q = (phase * 2 + (0 if s == "_r" else .5)) % 1; F = F0[s]; a, b = g.h("foot" + s), g.h("ball" + s); turned = lambda R: np.arctan2((R @ [0, -1, 0])[..., 0], -(R @ [0, -1, 0])[..., 1]); up = lambda R: np.arcsin(np.clip((R @ [0, -1, 0])[..., 2], -1, 1))
        on = q <= share; flat = (q > share * .2) & (q < share * .5); yaw = np.arctan2(np.sin(turned(F))[flat].mean(), np.cos(turned(F))[flat].mean()); level = about([0, 0, 1], yaw); rise = np.minimum(up(F), .33)      # toes up, radians; higher and the ball of his foot slaps down
        # down, a foot only pitches: toes up as the heel lands, flat, heel up as it leaves. In the air it goes as the person's did
        w = np.where(on, 1., 1 - np.minimum(ease((q - share) / .12), ease((1 - q) / .1))); lie = np.where((q > share * (.16 if name == "walk" else .3)) & (q < share * .5), 0, rise); lie = smooth(lie[:, None], n / 58, True)[:, 0] - peel[s]; pitched = level @ about([1, 0, 0], -lie); F = F @ turn(vec(T(F) @ pitched) * w[:, None])
        # its toes stay flat while the heel comes up, and straighten as they leave
        toe = np.clip(-up(F), 0, BENDS if own else .95) * np.where(on, 1., 1 - ease((q - share) / .16)); toe = smooth(toe[:, None], n / 80, True)[:, 0]; B = F @ about([1, 0, 0], -toe); st[s] = (q, on, F, B, level)
    for s in peel: stand(s)
    def feet(hp):
        out = {}
        for s, (q, on, F, B, level) in st.items():
            hipj = hp + mul(P["pelvis"], g.h("thigh" + s) - g.h("pelvis")); an = hipj + mul(P["thigh" + s], g.h("calf" + s) - g.h("thigh" + s)) + mul(P["calf" + s], g.h("foot" + s) - g.h("calf" + s)); go = np.zeros((n, 3)); go[:, 1] = loop / 2 * q      # the ground goes back under him
            sh = shoe(F, B, np.zeros((n, 3)), g, s); low = sh[..., 2].min(1); heel = sh[:, 0, 2] < sh[:, 1, 2] - .002; tip = own & (sh[:, 2, 2] < sh[:, 1, 2] - .004); reach = np.where(heel[:, None], sh[:, 0], sh[:, 1])      # what it stands on: the heel, then the ball
            lying = shoe(level[None], level[None], np.zeros((1, 3)), g, s)[0]; reach = reach + np.where(heel[:, None], (lying[1] - lying[0]) * [1, 1, 0], 0); reach = np.where(tip[:, None], sh[:, 2] - (lying[2] - lying[1]) * [1, 1, 0], reach)      # and last of all the tip of his toe, once his toes will bend no further
            spot = (an + reach - go)[on]; spot = np.median(spot, 0) + [0, slip[s], 0]; to = spot + go - reach; to[:, 2] = -SOLE - low; miss = to - an; e = miss.copy()
            # in the air: off by what it was as it left, turning into what it will be as it lands
            for t0 in np.flatnonzero(on & ~np.roll(on, -1)):
                t1 = t0 + 1
                while not on[t1 % n]: t1 += 1
                for t in range(t0 + 1, t1): e[t % n] = miss[t0 % n] + (miss[t1 % n] - miss[t0 % n]) * ease((t - t0) / (t1 - t0))
            to = an + e; clear = to[:, 2] + low + SOLE; mid = np.where(on, 0, np.sin(np.pi * np.clip((q - share) / (1 - share), 0, 1))); need = np.maximum(0, .016 * np.minimum(1, mid * 2.2) - clear); to[:, 2] += np.where(on, 0, smooth(need[:, None], n / 53, True)[:, 0]); out[s] = (hipj, to, an)
        return out
    def height():
        """How far to move his hips up or down so that his knees bend as the person's did."""
        best = None
        for dz in np.arange(-.12, .121, .004):
            c = 0
            for s, (hipj, to, an) in feet(hp + [0, 0, dz]).items(): on = st[s][1]; c += np.abs(np.linalg.norm(to - hipj, axis=1) - np.linalg.norm(an - hipj, axis=1))[on].mean()
            if best is None or c < best[0]: best = (c, dz)
        return best
    if own: hp[:, 2] += height()[1]      # before asking whether his leg reaches
    if name == "run":
        # A runner's leg is nearly straight as he leaves, and what is still missing comes from the heel peeling up and the shoe rolling over its toes. Without this the foot was lifted early instead: down for 22%
        # of a stride where the person's was down for 30%, which took the push out of him (2026-12-31). First the spot he stands on, then the heel, a little at a time
        most = .994 * (g.l1 + g.l2) + SPARE[name] * .5; gap = lambda s: (lambda hipj, to, an: np.linalg.norm(hipj - to, axis=1) - np.linalg.norm(hipj - an, axis=1))(*feet(hp)[s])      # how much longer his leg has to be than the person's was
        over = lambda s: np.where(st[s][1], gap(s) - .006, -1) if own else (lambda hipj, to, an: np.where(st[s][1], np.linalg.norm(hipj - to, axis=1) - most, -1))(*feet(hp)[s])
        for s in peel:
            tries = []
            for y in np.arange(-.08, .081, .01) if own else np.arange(-.05, .051, .01): slip[s] = y; tries.append(((gap(s)[st[s][1]] ** 2).mean() if own else max(0, over(s).max()) + abs(y) * .05, y))
            slip[s] = min(tries)[1]; q = st[s][0]
            for _ in range(PEEL):
                far = (over(s) > 0) & (q > share * .55)
                if not far.any(): break
                peel[s] = np.where(far, peel[s] + np.radians(1), peel[s]); peel[s] = np.where(st[s][1], np.maximum(peel[s], smooth(peel[s][:, None], n / 80, True)[:, 0]), 0); last = peel[s][np.flatnonzero(st[s][1] & ~np.roll(st[s][1], -1))[0]]; peel[s] = np.where(st[s][1], peel[s], last * (1 - ease((q - share) / .14))); stand(s)
    # his hips that high, then lower wherever a leg can't reach
    best = height(); hp[:, 2] += best[1]; most = .994 * (g.l1 + g.l2); drop = np.zeros(n)
    for s, (hipj, to, an) in feet(hp).items(): r2 = ((hipj - to)[:, :2] ** 2).sum(1); drop = np.maximum(drop, np.where(st[s][1], (hipj - to)[:, 2] - np.sqrt(np.maximum(most ** 2 - r2, .01)), -1))
    up = 0 if own else max(0, SPARE[name] - drop.max()); hp[:, 2] += up; drop += up; best = (0, best[1] + up)      # and as tall as he can go without tiptoeing: the recorded legs are a little bent all the time
    drop = np.maximum(drop, 0); wide = np.maximum.reduce([np.roll(drop, k) for k in range(-n // 32, n // 32 + 1)]); hp[:, 2] -= smooth(wide[:, None], n / 40, True)[:, 0]; hips = "  hips moved %.1f cm to fit, and at most %.1f more to reach" % (best[1] * 100, drop.max() * 100)
    for s, (hipj, to, an) in feet(hp).items():
        q, on, F, B, _ = st[s]; d = to - hipj; r = np.clip(np.linalg.norm(d, axis=1), .3, (g.l1 + g.l2) * .998); d = unit(d); x = P["thigh" + s] @ [1, 0, 0]; old = unit(an - hipj); swing = np.cross(old, d); ang = np.arcsin(np.clip(np.linalg.norm(swing, axis=1), 0, 1)); x = mul(about(np.where(ang[:, None] > 1e-7, swing, [1., 0, 0]), ang), x)      # his knee stays pointed where the person's was
        side = unit(np.cross(d, x)); side = np.where((side * [0, -1, 0]).sum(1, keepdims=True) < 0, side, side); along = (g.l1 ** 2 + r ** 2 - g.l2 ** 2) / (2 * r); out_ = np.sqrt(np.maximum(0, g.l1 ** 2 - along ** 2)); fwd = -unit(np.cross(x, d)) if (np.cross(x, d)[:, 1].mean() > 0) else unit(np.cross(x, d)); knee = d * along[:, None] + fwd * out_[:, None]
        P["thigh" + s] = frame(knee, x) @ T(frame(g.h("calf" + s) - g.h("thigh" + s), np.array([1., 0, 0]))); P["calf" + s] = frame(d * r[:, None] - knee, x) @ T(frame(g.h("foot" + s) - g.h("calf" + s), np.array([1., 0, 0]))); P["foot" + s], P["ball" + s] = F, B
    print(hips); return drop.max()


def check(name, L, t, g, loop, share):
    """What feet.js and an eye would mind: feet that slide or sink, knees that snap or bend back, anything that jumps."""
    Q, H = g.solve(L, t); n = len(t); phase = np.arange(n) / n; dt = 1 / n
    for s in ("_l", "_r"):
        q = (phase * 2 + (0 if s == "_r" else .5)) % 1; f, b = g.id["foot" + s], g.id["ball" + s]; p = shoe(Q[:, f], Q[:, b], H[:, f], g, s); low = p[..., 2].min(1) + SOLE; on = q <= share; k = p[..., 2].argmin(1); go = (np.roll(p, -1, 0) - p)[np.arange(n), k]; go[:, 1] -= loop / n; slide = np.linalg.norm(go[:, :2], axis=1)[on & np.roll(on, -1) & (q > .04)]
        th, ca = Q[:, g.id["thigh" + s]], Q[:, g.id["calf" + s]]; u, v = unit(mul(th, g.h("calf" + s) - g.h("thigh" + s))), unit(mul(ca, g.h("foot" + s) - g.h("calf" + s))); kn = np.degrees(np.arccos(np.clip((u * v).sum(1), -1, 1)))
        print("  %s soles %.1f to %.1f cm on the ground, lowest in the air %.1f; slides at most %.1f cm a frame; knee %.0f to %.0f degrees" % (s, low[on].min() * 100, low[on].max() * 100, low[~on].min() * 100, slide.max() * 100, kn.min(), kn.max()))
    A = np.degrees(np.linalg.norm(vec(T(L) @ np.roll(L, -1, 0)), axis=-1)); j = np.abs(np.roll(A, -1, 0) - A).max(0); w = np.argsort(-j)[:4]; print("  sharpest changes:", ", ".join(f"{g.names[i]} {j[i]:.0f}" for i in w), "degrees; hips up and down %.1f cm, side to side %.1f" % (np.ptp(t[:, 2]) * 100, np.ptp(t[:, 0]) * 100))


def read(path):
    b = gzip.open(path).read(); n = struct.unpack("<I", b[:4])[0]; j = json.loads(b[4:4 + n]); return j, {k: np.frombuffer(b, "<" + t, int(np.prod(size)), 4 + n + at).reshape(size) for k, (t, size, at) in j.pop("arrays").items()}
def write(path, arrays, more):                                           # as togame.py does
    head, body, at = {}, [], 0
    for k, a in arrays.items(): a = np.ascontiguousarray(a); at += -at % 4; b = a.tobytes(); head[k] = [a.dtype.str[1:], list(a.shape), at]; body.append((at, b)); at += len(b)
    raw = bytearray(at)
    for o, b in body: raw[o:o + len(b)] = b
    j = json.dumps({"arrays": head, **more}, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); z = gzip.compress(struct.pack("<I", len(j)) + j + bytes(raw), 9, mtime=0); open(path, "wb").write(z); print("\n" + path, len(z) // 1000, "KB")


if __name__ == "__main__":
    folder, out = sys.argv[1], (sys.argv[2:] or [BIN])[0]; PICK.update({k: (v, PICK[k][1]) for k, v in (x.split("=") for x in sys.argv[3:])}); info, arrays = read(BIN); g = Guy(info); arrays, info["gait"] = dict(arrays), {}
    for k in PICK: arrays[k + ":q"], arrays[k + ":t"], info["gait"][k] = made(k, folder, g, arrays[k + ":q"].astype(float))
    write(out, arrays, info)
