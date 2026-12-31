"""Makes the real rock and ground surfaces in untitled/textures/ from scans of real cliffs and ground (README, "Real rock").

    python untitled/tools/scans.py <folder with the scans> [preview.jpg]

The scans are six from polyhaven.com, all CC0 (free to use, no credit needed): cliff_side, rock_face_03, rock_face and
worn_rock_natural_01 for the walls, rocky_trail and dry_ground_rocks for the ground. The folder holds each one's 2k JPGs: _diff, _nor_gl, _disp and _ao. None of them is from Moab, so only their
pattern is kept: the color is evened out here to one red-brown, and land.js tints it by country and height. Needs numpy and Pillow.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[1] / "textures"
N = 1024
MEAN = np.array((.545, .262, .155), "f4")        # what land.js takes a rock surface to be on average
# name: scan, how much of its own light and dark to keep, and of its own hues
KINDS = {"face": ("rock_face", 1.0, .45), "broken": ("rock_face_03", 1.0, .40), "ledge": ("cliff_side", .85, .40), "grit": ("worn_rock_natural_01", 1.1, .30),
         "talus": ("rocky_trail", 1.45, .22), "gravel": ("dry_ground_rocks", .95, .15)}
GROUND = {"talus": np.array((.500, .232, .140), "f4"), "gravel": np.array((.560, .272, .160), "f4")}


def blur(a, r):                                  # wraps round, as the surface does
    f = np.fft.rfftfreq(a.shape[1])[None] ** 2 + np.fft.fftfreq(a.shape[0])[:, None] ** 2; g = np.exp(-2 * (np.pi * r) ** 2 * f)
    return np.fft.irfft2(np.fft.rfft2(a, axes=(0, 1)) * (g if a.ndim == 2 else g[..., None]), a.shape[:2], axes=(0, 1)).astype("f4")


def make(src, name):
    scan, light, hue = KINDS[name]; MEAN = GROUND.get(name, globals()["MEAN"])
    pic = lambda k, mode: np.asarray(Image.open(src / f"{scan}_{k}_2k.jpg").convert(mode).resize((N, N), Image.LANCZOS)).astype("f4") / 255
    c, n, h, ao = pic("diff", "RGB"), pic("nor_gl", "RGB"), pic("disp", "L"), pic("ao", "L")
    grey = c.mean(-1); wide = blur(grey, N / 5); g = grey / (wide * .7 + grey.mean() * .3)                     # big blotches are what give a repeat away
    tone = c / np.maximum(grey, .02)[..., None]; tone = tone / tone.mean((0, 1)); tone = np.clip(tone, .5, 1.8)
    col = MEAN * np.clip(1 + (g / g.mean() - 1) * light, .12, 2.1)[..., None] * (1 + (tone - 1) * hue); col = np.clip(col * MEAN / col.mean((0, 1)), 0, 1)
    h = h - blur(h, N / 4); h = np.clip(.5 + h / (np.abs(h).max() + 1e-6) * .5, 0, 1)
    Image.fromarray((col * 255 + .5).astype("u1")).save(OUT / f"{name}.webp", quality=88, method=4)
    strip = np.concatenate([n[..., 0], 1 - n[..., 1], ao, h])                                                 # which way it bends (across, down), hollows, height
    Image.fromarray((np.clip(strip, 0, 1) * 255 + .5).astype("u1")).convert("L").save(OUT / f"{name}-shape.webp", quality=90, method=4)
    return np.asarray(Image.fromarray((col * 255).astype("u1")))


if __name__ == "__main__":
    src = Path(sys.argv[1]); shown = [make(src, k) for k in KINDS]
    print({k: [(OUT / f"{k}{e}.webp").stat().st_size for e in ("", "-shape")] for k in KINDS})
    if len(sys.argv) > 2: Image.fromarray(np.concatenate(shown, 1)).resize((2000, 500)).save(sys.argv[2])
