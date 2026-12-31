"""His other moves, one pose for any moment `t` (0 to 1) of a loop: falling belly to earth, and climbing a plain wall. The run is a stride, like the
walk: running.py. `h` is person.py's own helpers. He faces -Y, his left is +X."""
import math
from mathutils import Matrix, Quaternion, Vector

FALL_FRAMES, CLIMB_FRAMES = 72, 36                                       # at 30 a second
WALL_Y, RISE = -.36, .92                                                 # the wall, and the metres climbed in a loop
TURNOUT, HEEL_LOW, HEEL_RISE, TO_WALL = 10, 5, 36, .030                    # degrees each foot points out, toe up as it lands, and heel up by the time it goes; how far the part of the sole he stands on is from the wall
LIMBS = {"foot_l": (-.47, 0.), "hand_r": (-.42, .03), "foot_r": (.03, .50), "hand_l": (.08, .53)}      # the share of the loop at which each starts for its next hold, and has it: opposite hand and foot together, as on a ladder
FREE = {k: go % 1 for k, (go, _) in LIMBS.items() if "foot" in k}         # when a foot lets go


def wave(t, times, at=0.): return math.sin(2 * math.pi * (times * t + at))


def root(h, rig, place, R):
    """Stands his hips at a place, turned by `R` from how he was built."""
    p = rig.pose.bones["pelvis"]; rest = (rig.matrix_world @ rig.data.bones["pelvis"].matrix_local).to_3x3(); p.matrix = rig.matrix_world.inverted() @ Matrix.Translation(Vector(place)) @ (R @ rest).to_4x4(); h.bpy.context.view_layer.update()


def aim(h, rig, bone, end, way): h.swing(rig, bone, (h.at(rig, end) - h.at(rig, bone)).rotation_difference(Vector(way)))


def fall(h, rig, t):
    """The box position every skydiver is taught: hips pushed down, chin up, arms and shins out in the wind, all of it held loosely. The wind never
    holds still, so he rocks a little and his hands and feet correct for it, each in its own time."""
    h.pose(rig, []); rot = lambda d, a: Matrix.Rotation(math.radians(d), 3, a)
    root(h, rig, (.012 * wave(t, 1), .010 * wave(t, 1, .3), 1.0 + .018 * wave(t, 1, .1) + .006 * wave(t, 3, .4)), rot(2.5 * wave(t, 1, .2) + .8 * wave(t, 3), "Y") @ rot(1.5 * wave(t, 1, .6), "Z") @ rot(84 + 2 * wave(t, 2, .15), "X"))
    for b, d in (("spine_01", -7), ("spine_02", -8), ("spine_03", -8), ("neck_01", -20), ("head", -30)): h.turn(rig, b, "X", d + .8 * wave(t, 2, .1))
    for s, m, k in (("r", -1, 0.), ("l", 1, .37)):
        f = lambda n, a: wave(t, n, a + k)
        aim(h, rig, "upperarm_" + s, "lowerarm_" + s, (m * .96, -.02 + .05 * f(1, .1), .20 + .05 * f(2, .3) + .018 * f(7, .2))); aim(h, rig, "lowerarm_" + s, "hand_" + s, (m * (.16 + .07 * f(2, .5)), -.92, .30 + .07 * f(2, .45) + .03 * f(7, .35)))
        # The wind lifts his hands: flat to it, palms down, wrists bent back a little, fingers long, a little apart and hardly curled. Ric, 2026-12-30: "fix the hands in the freefall": they hung off the wrists like claws
        h.hand(rig, s, (m * (.20 + .05 * f(3, .5)), -.90, .58 + .07 * f(3, .2) + .03 * f(8, .1)), (m * (.10 + .08 * f(2, .8)), -.55, -.84), (-3 + 3 * f(4, .6), 9 + 3 * f(3, .2), 6), 0, (.7, .9, 1.15, 1.5), .42)
        long = (h.at(rig, "middle_01_" + s) - h.at(rig, "hand_" + s)).normalized(); h.swing(rig, "thumb_01_" + s, Quaternion(long, math.radians(-m * (38 + 4 * f(3, .7)))))      # and the thumb out level with the palm, not hanging under it
        aim(h, rig, "thigh_" + s, "calf_" + s, (m * (.36 + .03 * f(1, .7)), .93, .02 + .03 * f(2, .2))); aim(h, rig, "calf_" + s, "foot_" + s, (m * (.20 + .03 * f(2, .1)), .50, .84 + .06 * f(1, .4) + .02 * f(6, .1)))
        # each foot goes by its own shin: `front` is where the shin faces, so 0 degrees of point is standing and 90 is a dancer's toe. Ric, 2026-12-30: "i think his feet are sideways on the skydive" (they were)
        knee = h.at(rig, "calf_" + s); shin = (h.at(rig, "foot_" + s) - knee).normalized(); thigh = knee - h.at(rig, "thigh_" + s); front = (thigh - shin * thigh.dot(shin)).normalized(); side = front.cross(shin)
        point = math.radians(38 + 5 * f(2, .55) + 3 * f(3, .1)); front = (front + side * (.10 + .05 * f(3, .4)) * m).normalized(); toes = front * math.cos(point) + shin * math.sin(point); bottom = shin * math.cos(point) - front * math.sin(point)
        R = Matrix((toes.cross(bottom), -toes, -bottom)).transposed(); h.stiff(rig, "foot_" + s, R); h.stiff(rig, "ball_" + s, R @ rot(-6, "X"))


def eased(q): q = min(1, max(0, q)); return q * q * q * (q * (6 * q - 15) + 10)


HIGH, STEP, LEAN, SPLAY = 2.0, .515, 5, .30                                # where a hand catches and a foot lands, how far he pitches in to the wall, and how far out his knees go
DRIVE = .80                                                                # how much of the climbing is done in the pushes; 0 is a steady glide


def thrown(w, share):
    """0 to 1 for a hand or foot between holds: it leaves and arrives moving at the speed the rock comes down, so there is no jerk as it lets go or catches."""
    v = -RISE * share / (RISE * (1 - share)); return w * v + (1 - v) * eased(w)


def held(name, t):
    """How far a hand or foot has come down since it took its hold, in metres: on the rock it comes down at the speed he climbs. And how far through its time there it is."""
    a = LIMBS[name][1]; q = (t - a) % 1; stay = ((FREE.get(name, LIMBS[name][0]) - a) % 1) or 1; return -RISE * q, q / stay


def push(t):
    """How far each push has carried him ahead of the steady speed of the wall, in metres. He goes up in surges: a leg takes his weight, drives him up, and there is a beat before the next."""
    x = (2 * t) % 1; q = min(1, max(0, (x - .08) / .66)); return RISE / 2 * (DRIVE * (q * q * (3 - 2 * q)) + (1 - DRIVE) * x - x - .045)


def climb(h, rig, t):
    """Up a wall as if it were a ladder, going nowhere while the wall comes down. One step with each side to a loop, and his legs do the work.

    Ric, 2026-12-30, of a sprint at 2.3 m/s: "the climb needs to be slowed down hes legs need to propel him a but more like he is does a super strict latter. like look at the legend of zelda game for the
    climbing a bit". Link's climb, frame by frame: about a second to a loop, the opposite hand and foot together, and the body goes up in surges with a beat between. So here a foot is placed high with
    the knee well bent, he sits in over it, and that leg drives long under him while the other knee and the far hand go up; hands and feet each keep to their own straight line, and his hips stay
    square. Not a spider: knees point up the wall, not out to the sides."""
    h.pose(rig, []); rot = lambda d, a: Matrix.Rotation(math.radians(d), 3, a); c = lambda n, at: math.cos(2 * math.pi * n * (t - at))
    left = lambda late: c(1, .24 + late); up = lambda late: c(2, .36 + late)      # +1 as he drives up on his left foot, right knee rising; +1 at the top of each push, -1 sat down over the next
    place = Vector((.032 * left(0), .150 - .040 * up(0), 1.066 + push(t)))                 # over the foot that pushes; out from the wall to load the leg, in to it as he stands
    root(h, rig, place, rot(-4 * left(.02), "Y") @ rot(5 * left(.02), "Z") @ rot(LEAN - 4.5 * up(0), "X"))
    for n, b in enumerate(("spine_01", "spine_02", "spine_03")): late = left(.03 + .02 * n); h.turn(rig, b, "Y", 3.2 * late); h.turn(rig, b, "Z", -4 * late); h.turn(rig, b, "X", -1.8 * up(.02 + .02 * n))      # he folds a little as he loads and opens as he drives
    for s, m in (("r", -1), ("l", 1)):
        down, u = held("hand_" + s, t); go, got = LIMBS["hand_" + s]; w = ((t - go) % 1) / (got - go); fly = w if w < 1 else 0
        hold = Vector((m * .175, WALL_Y + .085, HIGH)); last = hold + Vector((0, 0, -RISE * (1 - (got - go)))); off = 0; spot = hold + Vector((0, 0, down))
        if w < 1: k = thrown(fly, got - go); off = math.sin(math.pi * fly) ** 1.3; spot = last.lerp(hold, k) + Vector((m * .055, .17, 0)) * off      # it lets go still travelling with the rock, whips up close past his face, and is already coming down as it catches
        high = eased((spot.z - 1.20) / .75); h.turn(rig, "clavicle_" + s, "Y", -m * (2 + 26 * high)); A, B, C, D = (h.at(rig, k + s) for k in ("clavicle_", "upperarm_", "lowerarm_", "hand_")); short = (spot - B).length / ((C - B).length + (D - C).length)
        h.swing(rig, "clavicle_" + s, Quaternion().slerp((B - A).rotation_difference(spot - A), .42 * eased((short - .86) / .20)))
        h.reach(rig, "upperarm_" + s, "lowerarm_" + s, "hand_" + s, spot, (m * .55, .35, -.85))
        way = (spot - h.at(rig, "lowerarm_" + s)).normalized(); h.hand(rig, s, Vector((way.x * .55, -.16 - .30 * off, .95)), (0, -1, -.16 + .1 * off), (26 - 14 * off, 64 - 44 * off, 10), 8, (.94, 1, 1.02, .96), .7 - .3 * off)
        down, u = held("foot_" + s, t); go, got = LIMBS["foot_" + s]; w = ((t - go) % 1) / (got - go); stand = Vector((m * .105, WALL_Y + TO_WALL, STEP)); left_at = stand + Vector((0, 0, -RISE * (1 - (got - go))))
        if w < 1: k = thrown(w, got - go); ball = left_at.lerp(stand, k) + Vector((m * .02, .20, 0)) * math.sin(math.pi * w) ** 1.2; tip = (HEEL_LOW - HEEL_RISE) * (1 - eased(min(1, w * 1.25))) + HEEL_LOW * eased(min(1, w * 1.25)) - 16 * math.sin(math.pi * w) ** 2      # peeled off the rock, toe trailing, knee driving up
        else: ball, tip = stand + Vector((0, 0, down)), HEEL_LOW - HEEL_RISE * eased((u - .30) / .70)
        A = rot(m * TURNOUT, "Z"); heel, toes = A @ rot(-tip, "X"), A @ rot(-max(tip, -5 - .5 * max(0, -tip - 19)), "X"); ankle = ball - toes @ Vector((0, -.070, -.033)) - heel @ Vector((0, -.135, -.066))
        h.reach(rig, "thigh_" + s, "calf_" + s, "foot_" + s, ankle, (m * SPLAY, -.80, .45)); h.stiff(rig, "foot_" + s, heel); h.stiff(rig, "ball_" + s, toes)
    gaze = Vector((-.10 * left(.0), -.62, .62)); h.facing(rig, "neck_01", gaze, (0, .1, 1), .5); h.facing(rig, "head", gaze, (-.05 * left(.05), .3, 1))      # eyes on the top the whole way
