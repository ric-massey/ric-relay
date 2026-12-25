"""The washerwoman's face at the edge of the floodgate's screen (draw/works.js, `peek`), from the same video of Ric's as her
close-up (docs/CLOSEUPS.md, 21): another frame of it, before the scream, cut out, leant over as if round a corner, and put in
the close-ups' own pixels and colours by pixelate-closeup.py. Her pupils are painted out: the game draws them, after your hand.

    python3 catacombs/tools/washer-peek.py      writes draw/washer-peek.png and prints where her eyes are in it

Needs Pillow and numpy.
"""
import importlib.util, math, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("pixelate", HERE / "pixelate-closeup.py")
P = importlib.util.module_from_spec(spec)
spec.loader.exec_module(P)
AT, LEAN, SCALE, SIZE = (340, 90), 22, 0.25, (150, 156)  # where the frame was cut from the video; degrees; to the game's pixels
EYES = [(541, 424), (705, 385)]
HEAD = [(650, 104), (712, 116), (790, 160), (808, 205), (846, 256), (856, 335), (866, 372), (912, 424), (900, 466), (846, 440), (822, 500),
        (782, 590), (745, 640), (728, 660), (700, 676), (640, 682), (600, 668), (572, 636), (535, 618), (500, 600), (440, 600), (416, 540),
        (400, 500), (384, 470), (388, 410), (374, 372), (370, 320), (402, 262), (408, 210), (480, 145), (560, 120)]

im = Image.open(HERE.parents[1] / "docs/mockups/catacombs/drawn/21-peek.webp").convert("RGB")
at = lambda p: (p[0] - AT[0], p[1] - AT[1])
d = ImageDraw.Draw(im)
for x, y in map(at, EYES):
    d.ellipse((x - 12, y - 12, x + 12, y + 12), fill=(206, 208, 184))
for x, y, r in ((448, 536, 26), (384, 470, 26), (404, 488, 18), (505, 600, 14), (448, 580, 24)):  # the video's splash, over her hair
    x, y = at((x, y))
    d.ellipse((x - r, y - r, x + r, y + r), fill=(0, 0, 0))
mask = Image.new("L", im.size)
ImageDraw.Draw(mask).polygon([at(p) for p in HEAD], fill=255)
big = (round(SIZE[0] / SCALE), round(SIZE[1] / SCALE))
mid, turn = (im.width / 2, im.height / 2), math.radians(LEAN)


def lay(src, fill):
    out = Image.new(src.mode, big, fill)
    out.paste(src, (round(big[0] / 2 - mid[0]), round(big[1] / 2 - mid[1])))
    return out.rotate(-LEAN, Image.BICUBIC, fillcolor=fill)


pic, mask = lay(im, (0, 0, 0)), lay(mask, 0)
pic.paste((0, 0, 0), (0, 0), mask.point(lambda v: 255 - v))
out, _ = P.pixelate(pic, *SIZE, P.ramps(), [13, 7, 3, 5, 6], 5, 7, False, "cover", 0, 0.14)
alpha = mask.resize(SIZE, Image.BOX).point(lambda v: 255 if v > 127 else 0)
out.putalpha(alpha)
out.save(HERE.parent / "draw/washer-peek.png", optimize=True)
co, si = math.cos(turn), math.sin(turn)
for x, y in map(at, EYES):
    x, y = x - mid[0], y - mid[1]
    print("eye", round((x * co - y * si + big[0] / 2) * SCALE, 1), round((x * si + y * co + big[1] / 2) * SCALE, 1))
print("box", alpha.getbbox())
