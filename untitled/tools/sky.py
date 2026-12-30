"""Makes the night sky in untitled/textures/ from the one in How Speed Affects Time: stars.bin and milkyway.webp.

    python untitled/tools/sky.py

stars.bin: 9,096 real stars from the Yale Bright Star Catalogue, 8 bytes each: which way it is (x, y, z as 16 bit
whole numbers, J2000), how bright (magnitude + 2, times 25) and its color (B-V + .5, times 100).
milkyway.webp: ESO/S. Brunier's photograph (eso0932a, CC BY 4.0: the credit on the page has to stay), with its own
stars smoothed out, since the real ones are drawn on top, and its dark background taken off. Needs numpy and Pillow.
"""
import re
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parents[1]; FROM = HERE.parent / "how-speed-affects-time"; OUT = HERE / "textures"

text = (FROM / "data/stars.js").read_text(encoding="utf-8"); text = text[text.index("Float32Array([") + 14:]; text = text[:text.index("])")]
s = np.array([float(v) for v in re.split(r"[,\s]+", text.strip().strip(","))]).reshape(-1, 5)
o = np.zeros(len(s), dtype=[("p", "<i2", 3), ("v", "u1"), ("c", "u1")])
o["p"] = np.round(s[:, :3] * 32767); o["v"] = np.clip(np.round((s[:, 3] + 2) * 25), 0, 255); o["c"] = np.clip(np.round((s[:, 4] + .5) * 100), 0, 255)
o.tofile(OUT / "stars.bin")

im = Image.open(FROM / "assets/milky-way-eso.jpg").convert("RGB").filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(.8)).resize((2048, 1024), Image.LANCZOS)
a = np.asarray(im).astype("f4") / 255; low = np.percentile(a.reshape(-1, 3), 20, axis=0); a = np.clip((a - low) / (1 - low), 0, 1)
# the photograph caught planets, which are not there now, and the very brightest stars leave a smudge: fill in small bright spots away from the band
wide = np.asarray(Image.fromarray((a * 255 + .5).astype("u1")).filter(ImageFilter.MedianFilter(41))).astype("f4") / 255; over = (a - wide).mean(axis=2)
lat = np.abs(np.linspace(90, -90, 1024))[:, None]; hot = Image.fromarray(((over > .035) & (lat > 9)).astype("u1") * 255).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(3))
m = np.asarray(hot).astype("f4")[..., None] / 255; a = a * (1 - m) + wide * m; print("smudges covered:", round(float((m > .5).mean()) * 100, 2), "% of the sky")
Image.fromarray((a * 255 + .5).astype("u1")).save(OUT / "milkyway.webp", quality=88, method=6)
print(len(s), "stars", (OUT / "stars.bin").stat().st_size, "bytes; milky way", (OUT / "milkyway.webp").stat().st_size, "bytes; floor", low)
