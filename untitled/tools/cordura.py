"""What the rig is made of: every cloth, tape, thread and metal, painted by code at its true size. pack.py calls this.

Places on the cloth (UVs) are in metres, so a yarn is as wide on a strap as on a flap. Webbing is the exception: there, across is 0 to 1 over its width."""
import bpy, math
import numpy as np

MAIN, YOKE, BLACK = (.020, .090, .235), (.100, .105, .112), (.0125, .0130, .0145)          # blue to be seen against red rock; the shoulders grey; the rest black


LEATHER = (.0150, .0138, .0130)
DUST, MOST = np.array([.300, .165, .095]), .50                          # red desert dust, and the most of it anything carries
BASE = {}                                                               # each worn material's own color, filled in by looks() and by canopy.py


def gain(c):
    """Dust has to show on black, and a tint that only multiplies cannot lighten black. So a worn material's picture is stored this much too bright, and the tint on its points brings it back
    down, less where it is dusty. A plain multiply is also all a game file keeps, so the dust goes with it."""
    return 1 - MOST + DUST * MOST / np.array(c)


def wear(V, name):
    """Use: patchy red dust, thicker low down, and cloth that has lost some of its color."""
    if name not in BASE: return np.ones((len(V), 4))
    z = V[:, 2]; wave = lambda a, b: np.sin(V @ a + b); r = wave([31, 17, 23], 0) * .5 + wave([-13, 41, 19], 2) * .3 + wave([71, -37, 53], 1) * .2; big = wave([9, 5, 12], 0) * .6 + wave([-7, 11, 15], 1) * .4; fine = wave([190, 140, -170], 0) * .5 + wave([-230, 90, 210], 1) * .5
    low = np.clip((1.12 - z) / .30, 0, 1); d = (.095 + .16 * low) * np.clip(.75 + .55 * r + .55 * big + .25 * fine, 0, 2.2); d = np.clip(d * dict(steel=0, handle=.55, thread=.8).get(name, 1), 0, MOST); c = 1 - .10 * np.clip(.5 + .5 * r, 0, 1) - .10 * np.clip(.5 + .5 * big, 0, 1)
    return np.concatenate([np.clip(c[:, None] * (1 - d[:, None] + DUST * d[:, None] / np.array(BASE[name])) / gain(BASE[name]), 0, 1), np.ones((len(V), 1))], 1)


def grain(N, count, seed):
    """Leather: small rounded pebbles with creases between, no two alike. It wraps."""
    r = np.random.default_rng(seed); P = r.random((count, 2)); g = (np.arange(N) + .5) / N; y, x = np.meshgrid(g, g, indexing="ij"); a = np.full((N, N), 9.); b = np.full((N, N), 9.)
    for q in P: dx, dy = abs(x - q[0]), abs(y - q[1]); d = np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy)); b = np.where(d < a, a, np.minimum(b, d)); a = np.minimum(a, d)
    return np.clip((b - a) * math.sqrt(count) * 1.5, 0, 1) ** .55


def cloud(h, w, power, seed, long=1):
    """Soft uneven patches, 0 to 1, that wrap; `long` draws them out down the picture."""
    r = np.random.default_rng(seed); f = np.hypot(np.fft.fftfreq(h)[:, None] * h * long, np.fft.rfftfreq(w)[None] * w); f[0, 0] = 1; a = np.fft.irfft2(np.fft.rfft2(r.normal(size=(h, w))) / f ** power, (h, w)); a = (a - a.mean()) / a.std(); return np.clip(.5 + a / 4, 0, 1)


def image(folder, name, a, data=False):
    h, w = a.shape[:2]; im = bpy.data.images.new(name, w, h); im.colorspace_settings.name = "Non-Color" if data else "sRGB"; a = np.dstack([a, np.ones((h, w))]).astype("f4")
    if not data: a[..., :3] = np.where(a[..., :3] <= .0031308, a[..., :3] * 12.92, 1.055 * np.clip(a[..., :3], 0, 1) ** (1 / 2.4) - .055)
    im.pixels.foreach_set(np.clip(a, 0, 1).ravel()); im.filepath_raw = f"{folder}/{name}.png"; im.file_format = "PNG"; im.save(); im.pack(); return im


def bumps(h, mm):
    """Heights in mm over a tile `mm` wide, as a normal map. It wraps."""
    k = h.shape[1] / mm; x = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * k; y = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * (h.shape[0] / mm); n = np.dstack([-x, -y, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True) * .5 + .5


def weave(N, ends, over, seed, step=1):
    """Threads over and under each other: `over` 1 is plain weave, 2 is a twill. Heights 0 to 1, and which thread is on top."""
    r = np.random.default_rng(seed); g = (np.arange(N) + .5) / N * ends; x, y = np.meshgrid(g, g); i, j = x.astype(int), y.astype(int); wob = r.normal(0, .05, (2, ends)); x = x + wob[0][j] * 0; fx, fy = x - i - .5, y - j - .5; k = (i * step + j) % (2 * over) < over
    along, side = np.where(k, y, x), np.where(k, fx, fy); bar = np.sqrt(np.clip(1 - (side * 2.05) ** 2, 0, 1)); f = np.where(k, fy, fx); arc = np.cos(f * math.pi / over * .9); tone = np.where(k, r.normal(1, .025, ends)[i], r.normal(1, .025, ends)[j]); strand = .06 * np.sin((side * 5 + along * .6) * 2 * math.pi); return bar * (.55 + .45 * arc) + strand * bar, tone * (.45 + .55 * bar)


def looks(folder):
    M = {}; N = 1024; r = np.random.default_rng(5)

    def mat(name, color=None, rough=.8, metal=0., tex=None, normal=None, scale=1., worn=True, sheen=0., bump=1., dyed=None):
        m = bpy.data.materials.new("rig " + name); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal; b.inputs["Sheen Weight"].default_value = sheen; out = None
        if tex or normal: uv = t.nodes.new("ShaderNodeUVMap"); uv.uv_map = "UVMap"; mp = t.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (*(scale if isinstance(scale, tuple) else (scale, scale)), 1); t.links.new(uv.outputs[0], mp.inputs[0])
        if tex: i = t.nodes.new("ShaderNodeTexImage"); i.image = tex; t.links.new(mp.outputs[0], i.inputs[0]); out = i.outputs[0]
        if worn:
            BASE[name] = dyed or color
            a = t.nodes.new("ShaderNodeVertexColor"); a.layer_name = "wear"; x = t.nodes.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; col = [q for q in x.inputs if q.type == "RGBA"]; t.links.new(a.outputs[0], col[1]); out2 = [q for q in x.outputs if q.type == "RGBA"][0]
            if out: t.links.new(out, col[0])
            else: col[0].default_value = (*np.clip(np.array(color) * gain(color), 0, 1), 1)
            out = out2
        if out: t.links.new(out, b.inputs["Base Color"])
        else: b.inputs["Base Color"].default_value = (*color, 1)
        if normal: i = t.nodes.new("ShaderNodeTexImage"); i.image = normal; t.links.new(mp.outputs[0], i.inputs[0]); q = t.nodes.new("ShaderNodeNormalMap"); q.inputs[0].default_value = bump; t.links.new(i.outputs[0], q.inputs[1]); t.links.new(q.outputs[0], b.inputs["Normal"])
        M[name] = m
    dye = lambda c, tone: np.clip(np.array(c) * gain(c) * tone[..., None], 0, 1)
    h, tone = weave(N, 32, 1, 1); mm = 32 * .72; cn = image(folder, "cordura_n", bumps(h * .26, mm), True)                     # 1000 denier Cordura: about 35 threads an inch
    for name, c in (("main", MAIN), ("yoke", YOKE), ("side", BLACK)): mat(name, rough=.82, tex=image(folder, "cordura_" + name, dye(c, tone)), normal=cn, scale=1000 / mm, sheen=.08, dyed=c)
    # Type 8 webbing: 44 cords across, floating over three, so it reads as fine slanting ribs; the edges are rounder
    h, tone = weave(N, 44, 3, 2, 1); wn = image(folder, "webbing_n", bumps(h * .30, 43.7), True); mat("webbing", rough=.62, tex=image(folder, "webbing", dye((.0140, .0145, .0155), tone)), normal=wn, scale=(1., 1000 / 43.7), sheen=.05, dyed=(.0140, .0145, .0155))
    # grosgrain tape: ribs straight across it
    g = (np.arange(256) + .5) / 256; rib = np.abs(np.sin(g * 16 * math.pi))[:, None] ** .6 * np.ones((1, 256)); fine = .15 * np.sin(g * 40 * math.pi)[None]; tn = image(folder, "tape_n", bumps((rib + fine) * .16, 9.6), True); mat("tape", rough=.7, tex=image(folder, "tape", dye((.0115, .0120, .0130), .6 + .4 * rib)), normal=tn, scale=1000 / 9.6, sheen=.05, dyed=(.0115, .0120, .0130))
    h, tone = weave(512, 40, 2, 3); kn = image(folder, "stretch_n", bumps(h * .10, 15), True); mat("stretch", (.0105, .0108, .0120), .66, normal=kn, scale=1000 / 15, sheen=.15); mat("elastic", (.012, .012, .013), .8, normal=tn, scale=1000 / 12)
    hole = np.hypot(*np.meshgrid((np.arange(256) / 32 % 1) - .5, (np.arange(256) / 32 % 1) - .5)); pn = image(folder, "mesh_n", bumps(np.clip(hole * 3, 0, 1) * .8, 24), True); mat("pad", rough=.9, tex=image(folder, "mesh", dye((.017, .018, .020), .25 + .75 * np.clip(hole * 3 - .3, 0, 1))), normal=pn, scale=1000 / 24, dyed=(.017, .018, .020))
    # Ric, 2026-12-30: "make the handles black and like a leather. remove the orange." Pebbled hide, rubbed a little brown on the high spots
    h = grain(512, 260, 11); rub = cloud(512, 512, 1.6, 12); ln = image(folder, "leather_n", bumps(h * .34 + rub * .5, 22), True); mat("handle", rough=.50, tex=image(folder, "leather", np.clip(np.array(LEATHER) * gain(LEATHER) * ((.45 + .55 * h) * (.8 + .5 * rub))[..., None] * (1 + np.array([.55, .30, .10]) * (np.clip(rub - .55, 0, 1) * 2 * h)[..., None]), 0, 1)), normal=ln, scale=1000 / 22, dyed=LEATHER)
    mat("nylon", (.15, .155, .16), .42); mat("piping", (.36, .37, .37), .38); mat("cord", (.55, .54, .50), .7); mat("cable", (.62, .44, .02), .35, worn=False)
    mat("steel", (.56, .555, .54), .27, 1., worn=False); kx = (np.arange(256) + .5) / 256; X, Y = np.meshgrid(kx, kx); kk = image(folder, "knurl_n", bumps(np.abs(np.sin((X + Y) * 16 * math.pi) * np.sin((X - Y) * 16 * math.pi)) * .25, 12), True); mat("knurl", (.45, .445, .43), .38, 1., normal=kk, scale=1000 / 12, worn=False); mat("hole", (.002, .002, .002), 1., worn=False)
    for name, c in (("thread", (.02, .02, .022)), ("threadtape", (.030, .031, .034)), ("threadside", (.045, .047, .05)), ("threadmain", (.030, .115, .28)), ("threadheavy", (.050, .052, .056))): mat(name, c, .55)
    return M
