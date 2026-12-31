"""One stride of walking as plain numbers. No Blender in here: `python untitled/tools/gait.py` prints how good the walk is.

Angles are the usual clinical curves for an adult at an easy pace, in degrees, every 5% of a stride that starts as the RIGHT heel lands.
The curves say what the leg should look like; the feet are what must be exact. So a foot on the ground is pinned there (it rolls over the
heel, lies flat, then rolls over the ball and off the toe tip), the hips are carried over it, and the knee is whatever joins the two. In the air the
thigh and knee follow the curves, eased so that the foot leaves and meets the ground exactly."""
import math
import numpy as np

SPEED, STRIDE = 1.40, 1.46                                                # metres a second, metres for two steps: his natural pace at 6 ft
SECONDS = STRIDE / SPEED
THIGH, SHIN, HIP = .4590, .4545, .1134                                    # his own, measured from the skeleton; HIP is from the middle to one side
ANKLE, HEEL, BALL, TOES = .0990, .068, .1345, .076                          # ankle above the sole, ahead of the heel, behind the ball; ball to toe tip
TURNED, APART = 6, .062                                                   # degrees each foot points out; each ankle from the middle line
OFF = .62                                                                 # the toe leaves the ground here
THIGH_UP = [22, 21, 18.5, 15, 10.5, 5, -1, -6.5, -11.5, -15.5, -17.5, -15, -7.5, 1.5, 10, 17, 22.5, 26, 27.2, 25]     # from straight down, forward is +
KNEE = [4, 10, 16, 18, 17, 13.5, 10, 7, 6, 8, 13, 23, 37, 51, 60, 61, 54, 39, 21, 7]
TOE_UP = [18, 7, 0, 0, 0, 0, 0, 0, -4, -12, -24, -42, -60, -66, -58, -40, -20, -3, 9, 17]                               # the sole from flat, toe up is +
LEAN, FIST, WIDE = 1, (20, 34, 16), .17                                  # each of three spine joints leans this far ahead; how curled the fingers are; how far out the arms hang
TILT = 0                                                                 # and his whole body, from the ankles
HAND = dict(drag=7, up=-4, palm=.22, across=.09)                          # how far the hand trails the forearm, how it is set on the wrist, how far the palm looks behind him, how far the forearm comes across
rad = math.radians


def curve(points, p):
    """A smooth closed curve through points spread evenly round the stride."""
    n = len(points); x = (p % 1) * n; i = int(x); t = x - i; a, b, c, d = (points[(i + k) % n] for k in (-1, 0, 1, 2))
    return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))


def ease(t): t = min(1, max(0, t)); return t * t * t * (t * (6 * t - 15) + 10)


def wave(p, peak, times=1): return math.cos(2 * math.pi * times * (p - peak))


KNUCKLE = .032                                                           # the toes bend this far above the bottom of the sole
FIT = dict(high=[0.98851, -0.00801, 0.00008, 0.00377, 0.00066], ahead=0.305)      # solved by fit(), below


def waves(p): a = 4 * math.pi * p; return [1, math.cos(a), math.sin(a), math.cos(2 * a), math.sin(2 * a)]


def body(p, f=None):
    """The pelvis: how high its hip joints are, how far to his LEFT it sways, how far forward it surges, and how it turns (degrees)."""
    f = f or FIT
    return dict(high=sum(a * b for a, b in zip(f["high"], waves(p))), sway=-.025 * wave(p, .31), surge=.006 * math.sin(4 * math.pi * (p - .05)),
                yaw=6 * wave(p, .0), roll=4.2 * wave(p, .13) + .8 * wave(p, .10, 3), chest=-7 * wave(p, .07))


def hip(p, f=None):                                                       # of the right leg; the left is the same half a stride later
    b = body(p, f); return b["surge"] + HIP * math.sin(rad(b["yaw"])), b["high"] + HIP * math.sin(rad(b["roll"]))


def rolled(a, pivot):                                                     # the ankle, with the sole tipped by `a` about its heel or ball
    x = HEEL if pivot == "heel" else -BALL; c, s = math.cos(rad(a)), math.sin(rad(a)); k = 0 if pivot == "heel" else KNUCKLE; return x * c - (ANKLE - k) * s - x, x * s + (ANKLE - k) * c + k


TIP = 35                                                                 # degrees the toes have tipped by the time they leave the ground


def lift(p): return TIP * max(0, (p - OFF + .08) / .08) ** 2                     # not until the very end: before that they lie flat and the shoe bends at the ball. Ric, 2026-12-30: "pay attention to his feet": it had pushed off like a plank


def planted(p, f=None):
    f = f or FIT; a = curve(TOE_UP, p); x, z = rolled(a, "heel" if a > 0 else "ball"); g = rad(lift(p))
    return f["ahead"] - STRIDE * p + x + TOES * (1 - math.cos(g)), z + TOES * math.sin(g) - KNUCKLE * (1 - math.cos(g))


def joints(p, f=None):
    """Thigh from straight down and knee bend, in degrees, for a foot that is on the ground."""
    (x, z), (u, w) = hip(p, f), planted(p, f); d = math.hypot(x - u, z - w); most = THIGH + SHIN
    if d >= most: return math.degrees(math.atan2(u - x, z - w)), -990 * (d - most)
    k = math.pi - math.acos((THIGH ** 2 + SHIN ** 2 - d * d) / (2 * THIGH * SHIN)); return math.degrees(math.atan2(u - x, z - w) + math.asin(SHIN * math.sin(k) / d)), math.degrees(k)


def leg(p, f=None):
    p %= 1
    if p <= OFF: return joints(p, f)
    h = 1e-3; go = .5 * (1 - OFF); t, u = min(1, (p - OFF) / go), max(0, (p - 1 + go) / go); out = []; a0, a1, b0, b1 = joints(OFF - h, f), joints(OFF, f), joints(0, f), joints(h, f)
    for i, c in enumerate((THIGH_UP, KNEE)):                              # the gap at each end is closed in place and in speed
        a, b = a1[i] - curve(c, OFF), b0[i] - curve(c, 0); va = ((a1[i] - a0[i]) - (curve(c, OFF + h) - curve(c, OFF))) / h * go; vb = ((b1[i] - b0[i]) - (curve(c, 0) - curve(c, 1 - h))) / h * go
        va, vb = max(-60, min(60, va)), max(-15, min(15, vb)); out.append(curve(c, p) + a * (2 * t ** 3 - 3 * t * t + 1) + va * (t ** 3 - 2 * t * t + t) + b * (3 * u * u - 2 * u ** 3) + vb * (u ** 3 - u * u))
    return tuple(out)


def ankle(p, f=None):
    """Ahead of the middle of him, and above the ground."""
    p %= 1
    if p <= OFF: return planted(p, f)
    x, z = hip(p, f); t, k = leg(p, f); s = rad(t - k); return x + THIGH * math.sin(rad(t)) + SHIN * math.sin(s), z - THIGH * math.cos(rad(t)) - SHIN * math.cos(s) + .009 * ease((p - OFF) / .05) * ease((1 - p) / .08)      # lifted a hair more than the curves say, or his soles brush the ground


def knee(p, f=None): return leg(p, f)[1]


def out(p):
    """The feet point a little outward, so rolling over the ball also carries the ankle a little sideways: how far."""
    p %= 1; off = lambda q: planted(q)[0] - FIT["ahead"] + STRIDE * q; e = ease((p - OFF) / (1 - OFF)); return math.sin(rad(TURNED)) * (off(p) if p <= OFF else off(OFF) * (1 - e) + off(0) * e)


def arm(p):
    """The right arm: upper arm from straight down, forward is +, and elbow bend. It goes forward with the left leg."""
    return -3 + 15 * wave(p, .53) + 2.5 * wave(p, .55, 2), 21 + 11 * wave(p, .62) + 3 * wave(p, .60, 2)


STRIDES = 2                                                              # in a loop, no two alike
GIVE = 1.                                                                # how much of loose() he shows


def loose(p, k):
    """What keeps him from being a machine. Ric, of the first walk, where every joint was one even wave and his left was the mirror of his right:
    "he looks like a robot lol". Degrees unless it says otherwise; `k` is which stride of the loop this is. Every joint further from his hips moves
    a little later than the one before, he gives as each foot lands, his two sides differ, and nothing repeats until the loop does."""
    slow = 2 * math.pi * (p + k) / STRIDES; g = GIVE; land = max(0, wave(p, .09, 2)) ** 2      # just after each heel
    return dict(tip=g * (1.6 * wave(p, .08, 2) + .5 * math.sin(slow + 1)), side=g * (1.8 * wave(p, .22) + .6 * math.sin(slow)), sink=g * 2.6 * land,
                nod=g * (1.5 * wave(p, .15, 2) + 1.2 * math.sin(slow + 2.2)), look=g * (2.4 * wave(p, .16) + 3.0 * math.sin(slow + .4)), tilt=g * (1.3 * wave(p, .27) - 1.4 * math.sin(slow + 1.1)),
                drift=g * .004 * math.sin(slow + .9), swing=(1 + g * (.07 * math.sin(slow) + .03), 1 - g * (.13 + .06 * math.sin(slow + 1.7))), late=(0, .018 * g), crook=(3 * g, -2 * g))      # these three: right arm, left arm


def width(q, k, side):
    """How far each step lands from where the last one did, in metres sideways. It only changes while the foot is in the air."""
    n = lambda i: .007 * GIVE * math.sin(2.4 + 3.14159 * (i % STRIDES) + 1.9 * side); e = ease((q - OFF) / (1 - OFF)) if q > OFF else 0; return n(k) * (1 - e) + n(k + 1) * e


def toe(p):
    """How far the toes bend up at the ball: they stay on the ground while the heel lifts."""
    p %= 1; end = -curve(TOE_UP, OFF) - lift(OFF); a = ease((p - OFF) / .16); return max(0, -curve(TOE_UP, p) - lift(p)) if p <= OFF else end * (1 - a) + 6 * a * (1 - ease((p - .9) / .1))


def clear(p):
    """The lowest point of the sole above the ground."""
    x, z = ankle(p); a = rad(curve(TOE_UP, p)); t = a + rad(toe(p)); ball = z + BALL * math.sin(a) - (ANKLE - KNUCKLE) * math.cos(a)
    return min(ball - KNUCKLE * math.cos(t), ball - KNUCKLE * math.cos(t) + TOES * math.sin(t), z - HEEL * math.sin(a) - ANKLE * math.cos(a))


def fit():
    """How high the hips must ride, through the stride, for the knee of the standing leg to follow the measured curve. The rise and fall of a
    walk comes out of this by itself."""
    best = None
    for ahead in np.arange(.28, .36, .005):
        f = dict(FIT, ahead=float(ahead)); P = np.linspace(0, .6, 61); need = []
        for p in P: x, z = hip(p, dict(f, high=[0] * 5)); u, w = planted(p, f); k = math.pi - rad(curve(KNEE, p)); d2 = THIGH ** 2 + SHIN ** 2 - 2 * THIGH * SHIN * math.cos(k); need.append(math.sqrt(d2 - (x - u) ** 2) + w - z)
        A = np.array([waves(p) for p in P]); W = np.where(P > .5, .4, 1) * np.where(P < .02, 3, 1); c = np.linalg.lstsq(A * W[:, None], np.array(need) * W, rcond=None)[0]; f["high"] = [round(float(v), 5) for v in c]
        off = math.sqrt(np.mean([(knee(p, f) - curve(KNEE, p)) ** 2 for p in P]))
        if min(knee(p, f) for p in P) > 1 and (best is None or off < best[1]): best = (f, off)
    return best


if __name__ == "__main__":
    f, off = fit(); print("fit", f, "knee off the curve by", round(off, 1), "degrees"); FIT.update(f)
    print("  %  knee want | ankle x, z | sole above ground")
    for i in range(0, 100, 5): p = i / 100; print(f"{i:3d} {knee(p):5.1f} {curve(KNEE, p):5.1f} | {ankle(p)[0]:6.3f} {ankle(p)[1]:6.3f} | {100 * clear(p):5.1f} cm")
    q = np.linspace(0, 1, 401); H = [body(p)["high"] for p in q]; print("hips rise and fall", round(100 * (max(H) - min(H)), 1), "cm, highest at", round(100 * q[int(np.argmax(H[:200]))]), "%"); K = [knee(p) for p in q]; print("fastest knee", round(max(abs(np.diff(K))) * 400 / SECONDS), "deg/s; lowest swing sole", round(100 * min(clear(p) for p in q[270:380]), 1), "cm")
