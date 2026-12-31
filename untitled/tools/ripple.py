"""How his clothes ripple in the wind. Ric, 2026-12-30: "make the clothes ripple in the wind based on how fast the wind is."

One rule for every speed, so the game can use the same sum live: `wind` is the speed of the air past him in metres a second, whatever makes it (falling, a gust,
his own running). Two things grow with it: how far the cloth moves (`size`, with the push of the air, which goes by speed squared, until the cloth is as full as it
gets) and how fast the ripples run (`beat`). At a walk it is nothing, at 15 m/s a shiver, at 55 (a skydiver at full speed, belly to earth) hard flapping."""
import math
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

FULL = 55.                                                               # m/s
SHIRT = dict(far=.031, edge=1.7, tight=(1.40, 1.49), hem=(1.02, .92))    # how far the loosest cloth moves at full speed, how much more its edge does, where it is held (heights as he stands), and where its edge is
PANTS = dict(far=.019, edge=1.5, tight=(.84, .95), hem=(.26, .10))
REACH = .13                                                             # metres a fold runs before it is gone
WAVES = [(.27, .6, 0.), (.17, 1., 1.9), (.115, .55, 4.1)]                 # metres from crest to crest, share, and where each starts


def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def size(wind): q = (wind / FULL) ** 2; return 1.3 * q / (q + .3)          # 0 in still air, 1 at full speed
def beat(wind): return 1.5 + 5. * wind / FULL                              # ripples passing a point each second. Real cloth goes faster yet, but at 30 pictures a second that only looks like noise


def normals(P, F):
    a = np.cross(P[F[:, 2]] - P[F[:, 0]], P[F[:, -1]] - P[F[:, 1]]) if F.shape[1] == 4 else np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    N = np.zeros_like(P); [np.add.at(N, F[:, k], a) for k in range(F.shape[1])]; return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)


def blur(P, near, times):
    """Points eased toward their neighbours, then given back what that shrank: the cloth without its folds."""
    who, there = near; ease = lambda a: a + .6 * ((a[who] * there).sum(1) / there.sum(1) - a)
    a = P
    for _ in range(times): a = ease(a)
    lost = P - a
    for _ in range(times): lost = ease(lost)
    return a + lost


def neighbours(F, count):
    e = np.unique(np.sort(np.concatenate([F[:, [k, (k + 1) % F.shape[1]]] for k in range(F.shape[1])]), axis=1), axis=0); e = np.concatenate([e, e[:, ::-1]]); e = e[np.argsort(e[:, 0], kind="stable")]
    first = np.searchsorted(e[:, 0], np.arange(count)); place = np.arange(len(e)) - first[e[:, 0]]; who = np.zeros((count, place.max() + 1), int); there = np.zeros(who.shape); who[e[:, 0], place] = e[:, 1]; there[e[:, 0], place] = 1; return who, there[..., None]


def travel(kept, F, way, free, wind, up, fps):
    """Lets the wind carry the folds. Ric, 2026-12-30: "ripples are good bit thw wrinkles are to stagnant. it doesnt look right." The simulation settles into one set of folds and
    keeps it, so a ripple on top only pushed the same creases in and out. Here the folds are lifted off the cloth and slid along it the way the air goes. Each lot swells up,
    runs `REACH` metres toward the hem and flattens while the next, starting elsewhere, is swelling. Folds pressed in by a bent knee, or where the cloth is held, mostly stay."""
    n = len(kept); near = neighbours(F, kept.shape[1]); flat = np.array([blur(P, near, 16) for P in kept]); N = np.array([normals(P, F) * way for P in flat]); off = kept - flat; high = np.einsum("fpi,fpi->fp", off, N); side = off - high[..., None] * N
    mid = flat.mean(0); nm = normals(mid, F); flow = np.array(up, float) + np.array([0, .75, 0]) + .35 * np.sign(mid[:, :1]) * np.array([1., 0, 0]); flow = flow - (flow * nm).sum(1, keepdims=True) * nm; flow /= np.maximum(np.linalg.norm(flow, axis=1, keepdims=True), .25)
    tree = KDTree(len(mid)); [tree.insert(p, i) for i, p in enumerate(mid)]; tree.balance(); at = mid.copy(); steps = int((REACH + .09) / .01) + 2; src, wt = [], []
    for _ in range(steps):                                               # walk upwind from every point, a centimetre at a time, and note the cloth found there
        q = [tree.find_n(p, 3) for p in at]; i = np.array([[a[1] for a in r] for r in q]); w = 1 / (np.array([[a[2] for a in r] for r in q]) + .0015) ** 2; w /= w.sum(1, keepdims=True); src.append(i); wt.append(w); on = (mid[i] * w[..., None]).sum(1); d = flow[i[:, 0]]; same = (nm[i[:, 0]] * nm).sum(1, keepdims=True) > -.2; at = on - .01 * d * same
    much = smooth(.12, .55, free) * min(1, .15 + size(wind)); lots = max(2, round(n / fps * (.7 + 2. * wind / FULL))); lots += lots % 2; x, y, z = mid.T; late = .45 * np.sin(8 * x + 5 * y + 1) + .4 * np.sin(6.5 * z - 7 * x + 2) + .3 * np.sin(13 * y + 9 * z); rng = np.random.default_rng(4); begin = rng.permutation(np.linspace(0, .09, 2 * lots)); from_ = rng.permutation(2 * lots) * n // (2 * lots); all_ = np.arange(len(mid)); src, wt = np.array(src), np.array(wt); out = []
    for f in range(n):
        new = np.zeros(len(mid))
        for half in (0, 1):
            c = lots * f / n + late + .5 * half; lot = np.floor(c); u = c - lot; k = ((lot.astype(int) % lots) * 2 + half); s = (begin[k] + REACH * u) / .01; j = s.astype(int); r = s - j; h = 0
            for jj, share in ((j, 1 - r), (j + 1, r)): h = h + share * (high[from_[k][:, None], src[jj, all_]] * wt[jj, all_]).sum(1)
            new += h * np.sin(math.pi * u)                               # the two halves together always hold as much fold as there was
        out.append(flat[f] + N[f] * (high[f] * (1 - much) + 1.25 * new * much)[:, None] + side[f] * (1 - much)[:, None])
    out = np.array(out); lift = np.einsum("fpi,fpi->fp", out - flat, N); loose = much > .5; stay = lambda a: round(float(np.corrcoef(a[0][loose], a[n // 3][loose])[0, 1]), 2) if loose.sum() > 9 else None
    print("FOLDS", lots, "lots a loop; how alike the folds are a third of a loop apart, 1 being frozen:", stay(high), "as simulated,", stay(lift), "now"); return out


def ripple(piece, kept, him, wind, cloth, rig, up=(0, 0, 1), fps=30):
    """Adds the ripples to a loop of cloth. They run the way the air does, along him and off the edges; cloth pressed on to him by the wind stays put, cloth
    in the lee of him and at the hems is free. It only ever swells outward from where it lay, since there is a body inside."""
    F = np.array(piece.faces); z = np.asarray(piece.points)[:, 2]; n = len(kept); up = np.array(up, float); step = max(1, n // 6); away, lee = [], []
    for f in range(0, n, step):
        P = kept[f]; N = normals(P, F); near = [him[f].find_nearest(Vector(p), .2) for p in P]; d = np.array([q[3] if q[0] is not None else .2 for q in near]); out = np.array([(Vector(p) - q[0]).dot(Vector(v)) if q[0] is not None else 0 for p, q, v in zip(P, near, N)]); way = 1 if out.mean() > 0 else -1
        away.append(d); lee.append((N * way) @ up)
    away, lee = np.mean(away, 0), np.mean(lee, 0); edge = smooth(*cloth["hem"], z)
    if hasattr(piece, "armhole"): X, Y = np.asarray(piece.flat).T; edge = np.maximum(edge, .7 * np.array([float(smooth(.02, .16, a)) for a in piece.armhole(X, Y)]))
    free = (.35 + .65 * smooth(.004, .022, away)) * (.10 + .90 * smooth(-.55, .15, lee)) * (1 - smooth(*cloth["tight"], z)) * (1 + (cloth["edge"] - 1) * edge)
    kept = travel(kept, F, way, free, wind, up, fps); mid = np.mean(kept, 0); run = mid @ up + .75 * mid[:, 1] + .35 * np.abs(mid[:, 0]) + .025 * np.sin(23 * mid[:, 0] + 9 * mid[:, 1]); out = []; far = cloth["far"] * size(wind)
    for f in range(n):
        t = f / n; w = np.zeros(len(z))
        for long, share, start in WAVES: turns = max(1, round(beat(wind) * (.2 / long) ** .5 * n / fps)); w += share * np.sin(2 * math.pi * (run / long - turns * t) + start + 2.2 * np.sin(5 * mid[:, 0] + start))      # a whole number of beats in the loop, so it closes
        gust = 1 + .35 * np.sin(2 * math.pi * (2 * t - 1.1 * run) + 7 * mid[:, 0]) + .2 * np.sin(2 * math.pi * (3 * t + .8 * mid[:, 1]) + 1); d = far * free * gust * (.55 + .62 * w); out.append(kept[f] + normals(kept[f], F) * way * np.maximum(d, -.3 * far)[:, None])
    out = np.array(out); add = out - kept; print("RIPPLE wind", wind, "m/s: moves", round(1000 * float(np.linalg.norm(add - add.mean(0), axis=2).mean()), 1), "mm on average,", round(1000 * float(np.percentile(np.linalg.norm(add - add.mean(0), axis=2), 99)), 1), "at the loosest; beats", round(beat(wind), 1), "a second"); return out
