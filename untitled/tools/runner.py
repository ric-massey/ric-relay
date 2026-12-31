"""A runner from the University of Bath's recordings, in the shape mocap.py wants a person in. Plain Python with numpy; mocap.py calls it.

The recordings: Carter, Chen, Cazzola, Trewartha and Preatoni, 2024, "Full Body Kinematics and Ground Reaction Forces of Fifty Heterogeneous Runners Completing Treadmill Running at Various Speeds and
Gradients", https://doi.org/10.15125/BATH-01341, CC BY 4.0. PERSON.md, "Walking and running" says which files and where they are.

MEASURED: every marker, at 250 a second, and the belt's speed. WORKED OUT from them: where his joints are inside him (hips by Harrington's sums from the pelvis markers; knees and ankles midway between
the two sides of the joint; shoulders and elbows a set way in from one marker). NOT MEASURED: his head, which had no markers: it is kept nearly level over the back that was measured. And any speed past his
fastest is `trend()`: what he changed from his slow run to his fast one, carried on."""
import os, struct, zlib
import numpy as np

EASY = 15.3 / 3.6; SPEED = {"slow": .9 * EASY, "norm": EASY, "fast": 1.1 * EASY}      # P006, metres a second (Participant_Info.csv, FileNaming_Convention.txt)
TURN = np.array([[0., 1, 0], [-1, 0, 0], [0, 0, 1]])                       # theirs, facing +X with Z up, to his, facing -Y
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
T = lambda m: np.swapaxes(m, -1, -2)
mul = lambda m, v: np.einsum("...ij,...j->...i", m, v)
HANDS = {"Left": "L", "Right": "R"}


def opened(path):
    """The start of a zip's own file, however much of it is here: {marker: places}, frames a second."""
    b = open(path, "rb").read()
    if b[:4] == b"PK\x03\x04": n, e = struct.unpack("<HH", b[26:30]); b = zlib.decompressobj(-15).decompress(b[30 + n + e:])
    n, ana = struct.unpack("<HH", b[2:6]); scale = struct.unpack("<f", b[12:16])[0]; start = (struct.unpack("<H", b[16:18])[0] - 1) * 512; rate = struct.unpack("<f", b[20:24])[0]; i = (b[0] - 1) * 512 + 4; names = []
    assert scale < 0 and b[i - 1] == 84, "not the kind of .c3d this reads"
    while b[i]:
        k, g = struct.unpack("<bb", b[i:i + 2]); k = abs(k); at = i + 2 + k; go = struct.unpack("<H", b[at:at + 2])[0]
        if g > 0 and b[i + 2:at] == b"LABELS" and not names: w, m = b[at + 4], b[at + 5]; names = [b[at + 6 + j * w:at + 6 + (j + 1) * w].decode("latin1").strip() for j in range(m)]
        if not go: break
        i = at + go
    w = 4 * n + ana; F = (len(b) - start) // (w * 4); a = np.frombuffer(b, "<f4", F * w, start).reshape(F, w)[:, :4 * n].reshape(F, n, 4).astype(float); x = a[..., :3] / 1000; x[(a[..., 3] < 0) | (x == 0).all(-1)] = np.nan
    return {k: x[:, j] @ TURN.T for j, k in enumerate(names[:n])}, rate


def rigid(M, S, keys):
    """How a set of markers fixed to one part of him has turned and moved from where they were as he stood, frame by frame, by those that were seen."""
    keys = [k for k in keys if k in M and k in S]; X, Y = np.array([S[k] for k in keys]), np.stack([M[k] for k in keys], 1); F = len(Y); R, t, ok = np.zeros((F, 3, 3)), np.zeros((F, 3)), np.zeros(F, bool)
    for f in range(F):
        s = ~np.isnan(Y[f, :, 0])
        if s.sum() < 3: continue
        a, b = X[s].mean(0), Y[f, s].mean(0); u, _, v = np.linalg.svd((Y[f, s] - b).T @ (X[s] - a)); R[f] = u @ np.diag([1, 1, np.linalg.det(u @ v)]) @ v; t[f] = b - R[f] @ a; ok[f] = True
    assert ok.mean() > .6, f"{keys[0]}...: seen in only {ok.mean():.0%} of frames"; i = np.arange(F); fill = lambda v: np.interp(i, i[ok], v[ok])
    R = np.stack([fill(R[:, a, b]) for a in range(3) for b in range(3)], 1).reshape(F, 3, 3); u, _, v = np.linalg.svd(R); R = u @ v; return R, np.stack([fill(t[:, a]) for a in range(3)], 1), float(ok.mean())


class Runner:
    """As mocap.py's Person: where every joint is and how far it is turned from standing, 120 times a second, going over the ground as fast as the belt went back."""
    def __init__(o, folder, kind, m):
        st, _ = opened(f"{folder}/static.z"); S = {k: np.nanmean(v, 0) for k, v in st.items()}; M, rate = opened(f"{folder}/flat_{kind}.z"); o.kind, o.speed = kind, SPEED[kind]; o.seen = {}
        low = lambda v: m.smooth(v, .0085 * rate); F = len(next(iter(M.values()))); i = np.arange(F)                   # skin wobble and noise off: about 19 Hz
        def mark(k): v = M[k]; ok = ~np.isnan(v[:, 0]); o.seen[k] = round(float(ok.mean()), 2); return np.stack([np.interp(i, i[ok], v[ok, a]) for a in range(3)], 1)
        mid = lambda *k: np.mean([S[x] for x in k], 0); part = {n: rigid(M, S, k) for n, k in {"pelvis": ["RASIS", "LASIS", "RPSIS", "LPSIS"], **{a + b: [a + c + str(j) for j in range(1, 5)] for a in "LR" for b, c in (("thigh", "TH"), ("shank", "SK"))}, **{a + "foot": [a + "FT" + str(j) for j in range(1, 6)] + [a + "CAL"] for a in "LR"}}.items()}
        o.seen.update({k: round(v[2], 2) for k, v in part.items()}); on = lambda n, p: mul(part[n][0], p) + part[n][1]
        # his hip joints, inside the pelvis (Harrington and others, 2007)
        fore = mid("RASIS", "LASIS"); back = mid("RPSIS", "LPSIS"); side = unit(S["LASIS"] - S["RASIS"]); ahead = unit(fore - back - ((fore - back) @ side) * side); up = np.cross(side, -ahead); up = up * np.sign(up[2]); wide, deep = np.linalg.norm(S["LASIS"] - S["RASIS"]), np.linalg.norm(fore - back)
        hip = {a: fore + ahead * (-.24 * deep - .0099) + up * (-.30 * wide - .0109) + side * s * (.33 * wide + .0073) for a, s in (("L", 1), ("R", -1))}; P, D, P0 = {}, {}, {}
        for S_, a in HANDS.items():
            kn, an = mid(a + "FLE", a + "FME"), mid(a + "FAL", a + "TAM"); P0[S_ + "UpLeg"], P0[S_ + "Leg"], P0[S_ + "Foot"] = hip[a], kn, an
            P[S_ + "UpLeg"], P[S_ + "Leg"], P[S_ + "Foot"] = on("pelvis", hip[a]), (on(a + "shank", kn) * .65 + on(a + "thigh", kn) * .35), on(a + "shank", an)
            D[S_ + "UpLeg"], D[S_ + "Foot"] = part[a + "thigh"][0], part[a + "foot"][0]
        # his chest: the line from the back of his neck to his breastbone, level with his shoulders. What the shoulders do beyond it is their own
        chest = lambda s, c, l, r: m.frame(s - c, l - r); s, c, l, r = (mark(k) for k in ("SJN", "CV7", "LSAJ", "RSAJ")); W = chest(low(s), low(c), low(l), low(r)) @ chest(S["SJN"], S["CV7"], S["LSAJ"], S["RSAJ"]).T; D["Hips"] = part["pelvis"][0]; D["Spine1"] = W
        between = lambda A, B, w: A @ m.turn(m.vec(T(A) @ B) * w); D["LowerBack"], D["Spine"] = between(D["Hips"], W, 1 / 3), between(D["Hips"], W, 2 / 3); still = np.tile(m.mean(D["Hips"]) * 0 + np.eye(3), (F, 1, 1)); D["Head"], D["Neck1"] = between(still, W, .12), between(still, W, .5)
        for S_, a, sg in (("Left", "L", 1), ("Right", "R", -1)):
            tip, was = low(l if a == "L" else r) - low(s), mul(W, S[a + "SAJ"] - S["SJN"]); ax = np.cross(unit(was), unit(tip)); n = np.linalg.norm(ax, axis=1, keepdims=True); D[S_ + "Shoulder"] = m.turn(unit(ax) * np.arcsin(np.clip(n, 0, 1))) @ W
            sh, el, wr = mark(a + "SAJ") + mul(W, [0, 0, -.045]), mark(a + "HLE"), (mark(a + "RSP") + mark(a + "USP")) / 2; sh, el, wr = low(sh), low(el), low(wr); hinge = unit(np.cross(el - sh, wr - el)); el = el + hinge * sg * .035; hinge = unit(np.cross(el - sh, wr - el))
            P[S_ + "Arm"], P[S_ + "ForeArm"], P[S_ + "Hand"], D[S_ + "Arm"] = sh, el, wr, m.frame(el - sh, hinge)
        # when a foot is on the belt: its heel or its toe as low as they go, by the markers themselves
        o.down = {}
        for s, a in (("_l", "L"), ("_r", "R")):
            h = [low(mark(a + k))[:, 2] for k in ("CAL", "FT1")]; f = np.any([v < np.percentile(v, 2) + .015 for v in h], 0); sure = np.any([v < np.percentile(v, 2) + .007 for v in h], 0)
            for k in np.flatnonzero(f & ~np.r_[False, f[:-1]]):      # not landed until it is all but touching: from 1.5 cm up his leg would be stretched to reach the ground, and his knee snap as it did
                while k < F and f[k] and not sure[k]: f[k] = False; k += 1
            f = np.interp(np.arange(int((F - 1) / rate * 120)) / 120 * rate, i, f) > .5; e = np.flatnonzero(np.diff(np.r_[0, f.astype(int), 0])); o.down[s] = [(int(x), int(y) - 1) for x, y in zip(e[::2], e[1::2]) if y - x > 8]
        # how he carries himself, against how he stood: his hips, and the line from his hips to the bottom of his neck
        back_ = lambda p, q: np.degrees(np.arctan2(-(q - p)[..., 1], (q - p)[..., 2])); lean = float(np.mean(back_(on("pelvis", (fore + back) / 2), (mark("SJN") + mark("CV7")) / 2)) - back_((fore + back) / 2, mid("SJN", "CV7"))); tip = float(np.degrees(np.arctan2(-D["Hips"][:, 1, 2], D["Hips"][:, 2, 2])).mean())
        o.hold = {"pelvis": tip, "spine_01": tip + (lean - tip) * .5, "spine_02": lean, "spine_03": lean + 1, "neck_01": lean * .7 + 2, "head": 2}
        P["Hips"] = (P["LeftUpLeg"] + P["RightUpLeg"]) / 2; P0["Hips"] = (hip["L"] + hip["R"]) / 2
        t = np.arange(int((F - 1) / rate * 120)) / 120 * rate; i0 = np.floor(t).astype(int); w = (t - i0)[:, None]; pick = lambda v: v[i0] * (1 - w) + v[np.minimum(i0 + 1, F - 1)] * w; go = np.zeros((len(t), 3)); go[:, 1] = -o.speed * t / rate
        P = {k: pick(low(v)) + go for k, v in P.items()}
        def turns(v): u, _, z = np.linalg.svd(low(v.reshape(F, 9)).reshape(F, 3, 3)); v = u @ z; a, b = v[i0], v[np.minimum(i0 + 1, F - 1)]; return a @ m.turn(m.vec(T(a) @ b) * w)
        D = {k: turns(v) for k, v in D.items()}; o.at, o.of, o.rest, o.n = P.__getitem__, D.__getitem__, P0.__getitem__, len(t); o.leg = np.mean([np.linalg.norm(P0[s + "UpLeg"] - P0[s + "Leg"]) + np.linalg.norm(P0[s + "Leg"] - P0[s + "Foot"]) for s in HANDS])
