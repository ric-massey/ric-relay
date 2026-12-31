"""One stride of running, by the same method as gait.py: `python untitled/tools/running.py` prints how good it is.

A strong pace: 5:55 a mile, for a man who can "run for miles". The curves are typical of a runner at this speed, from general knowledge, not one published table. A run is
not a fast walk: only one foot is ever down, for about a third of the stride, and twice a stride he is in the air. So the hips are lowest in the
middle of a step and highest in flight, as a ball that bounces, and the foot is pinned only while it is down."""
import importlib.util, math, os
import numpy as np

_s = importlib.util.spec_from_file_location("running_gait", os.path.join(os.path.dirname(os.path.abspath(__file__)), "gait.py")); g = importlib.util.module_from_spec(_s); _s.loader.exec_module(g)      # gait.py again, with other numbers
FRAMES = 22                                                              # to a stride, at 30 a second: 164 steps a minute
g.SPEED = 4.5; g.STRIDE = g.SPEED * FRAMES / 30; g.SECONDS = FRAMES / 30; g.OFF = .27; g.APART = .045; g.TURNED = 5; g.TIP = 24
# Ric, 2026-12-30, of the second run: "something is wrong with the running too". It was a fast walk: knees low, both feet skimming the ground in flight, back upright, and the front foot
# hanging there waiting to land. What makes it a run: the heel folds up under him, the knee drives through high, the foot reaches and is already swinging BACK as it lands, and he leans into it
g.THIGH_UP = [33, 29, 20, 8, -6, -18, -26, -25, -16, -2, 14, 30, 43, 52, 56, 55, 51, 45, 39, 36]
g.KNEE = [18, 32, 42, 42, 33, 20, 28, 42, 70, 95, 112, 116, 108, 90, 66, 42, 24, 14, 11, 13]
g.TOE_UP = [4, 0, 0, 0, -6, -32, -58, -72, -92, -104, -104, -90, -68, -40, -12, 8, 20, 21, 16, 10]
g.LEAN, g.FIST, g.WIDE, g.TILT = 1.6, (38, 58, 24), .19, 8              # the lean is all of him from the ankles, not a bend at the waist
BOUNCE = .034                                                            # half the rise and fall of his hips


def body(p, f=None):
    f = f or g.FIT; w = g.wave
    return dict(high=f["high"] - BOUNCE * w(p, .135, 2), sway=-.012 * w(p, .17), surge=.008 * math.sin(4 * math.pi * (p - .03)), yaw=9 * w(p, -.02), roll=6 * w(p, .14), chest=-17 * w(p, .01))


g.body = body
g.arm = lambda p: (-20 + 36 * g.wave(p, .52) + 1.5 * g.wave(p, .55, 2), 97 + 11 * g.wave(p, .56))
g.HAND = dict(drag=4, up=6, palm=.05, across=.12)                         # Ric, 2026-12-30, of the first run: "more focus on the hands in therunning animation i think he kina has bad running form lol". His elbow stays bent about
# 90 degrees and drives BACK; the hand goes from beside the hip to the bottom of the chest and never past the middle of him; thumb on top, wrist straight, fist loose
g.GIVE = .8


def fit():
    best = None
    for ahead in np.arange(.16, .36, .01):                                # at 3.5 m/s it was .18
        for high in np.arange(.82, .98, .004):
            f = dict(high=round(float(high), 4), ahead=round(float(ahead), 3)); K = [g.joints(p, f)[1] for p in np.linspace(0, g.OFF, 18)]
            if min(K) < 8: continue
            off = math.sqrt(np.mean([(k - g.curve(g.KNEE, p)) ** 2 for k, p in zip(K, np.linspace(0, g.OFF, 18))]))
            if best is None or off < best[1]: best = (f, off)
    return best


g.FIT = dict(high=.945, ahead=.31)                                       # near fit()'s, chosen so his knee never locks, the toe never drags and nothing jerks as the foot leaves


if __name__ == "__main__":
    f, off = fit(); print("fit", f, "knee off the curve by", round(off, 1), "degrees"); g.FIT = f; q = np.linspace(0, 1, 401); K = [g.knee(p) for p in q]
    for i in range(0, 100, 5): p = i / 100; print(f"{i:3d} {g.knee(p):6.1f} {g.curve(g.KNEE, p):5.1f} | {g.ankle(p)[0]:6.3f} {g.ankle(p)[1]:6.3f} | {100 * g.clear(p):5.1f} cm")
    print("in the air", round(100 * (1 - 2 * g.OFF)), "% of the time; fastest knee", round(max(abs(np.diff(K))) * 400 / g.SECONDS), "deg/s; lowest swing sole", round(100 * min(g.clear(p) for p in np.linspace(g.OFF + .02, .99, 99)), 1), "cm; pull upward in flight", round(BOUNCE * (4 * math.pi / g.SECONDS) ** 2, 1), "m/s2, where falling is 9.8")
