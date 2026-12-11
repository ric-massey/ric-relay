"""The King's Crown, baked into draw/papers.js (Ric, 2026-12-11: "The higher quality one is the one that should be used
everywhere else").

The crown is Ric's ornate front reference, docs/mockups/catacombs/crown/ornate-front.png, on the mockup's own grids
(crown.html `fitAsset`): its visible part fitted inside a 2-pixel border, nearest-neighbour, 144 x 128 for a close-up
and 48 x 44 for the pack. Same pixels as the mockup (checked against it 2026-12-11: every lit pixel the same; colours
are the PNG's own, where the mockup's canvas rounds some by one). The source's alpha is 250-254 almost everywhere, so a
pixel is lit (over half) or not.

It writes the two between the `crown-art` markers in draw/papers.js, as a lit-pixel bit mask and the lit pixels' colours,
both base64, which papers.js `unbake` turns back into a canvas at once (the game's pictures are drawn without waiting).
Run it again only if the PNG changes:

    python catacombs/tools/bake-crown.py            (needs Pillow)
    python catacombs/tools/bake-crown.py --check    (fails if papers.js is not what the PNG makes)
"""
import base64, pathlib, re, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / "docs/mockups/catacombs/crown/ornate-front.png"
PAPERS = ROOT / "catacombs/draw/papers.js"
SIZES = {"close": (144, 128), "small": (48, 44)}


def fit(im, W, H):
    """crown.html `fitAsset`: the visible part (alpha > 127) fitted inside W x H less 4, centred, nearest-neighbour."""
    w, h = im.size; px = im.load()
    x0, y0, x1, y1 = w, h, 0, 0
    for y in range(h):
        for x in range(w):
            if px[x, y][3] > 127: x0, y0, x1, y1 = min(x0, x), min(y0, y), max(x1, x + 1), max(y1, y + 1)
    k = min((W - 4) / (x1 - x0), (H - 4) / (y1 - y0)); dw, dh = (x1 - x0) * k, (y1 - y0) * k
    rnd = lambda v: int(v + .5)
    DX, DY, DW, DH = rnd((W - dw) / 2), rnd((H - dh) / 2), rnd(dw), rnd(dh)
    mask, rgb = bytearray((W * H + 7) // 8), bytearray()
    for y in range(H):
        for x in range(W):
            i, j = x - DX, y - DY
            if not (0 <= i < DW and 0 <= j < DH): continue
            r, g, b, a = px[min(w - 1, x0 + int((i + .5) * (x1 - x0) / DW)), min(h - 1, y0 + int((j + .5) * (y1 - y0) / DH))]
            if a > 127: n = y * W + x; mask[n >> 3] |= 1 << (n & 7); rgb += bytes((r, g, b))
    return base64.b64encode(bytes(mask)).decode() + "|" + base64.b64encode(bytes(rgb)).decode()


def block():
    im = Image.open(SRC).convert("RGBA")
    lines = [f'    {k}: [{W}, {H}, "{fit(im, W, H)}"],' for k, (W, H) in SIZES.items()]
    return "/* crown-art:start (tools/bake-crown.py writes this; never by hand) */\n  const CROWN = {\n" + "\n".join(lines) + "\n  };\n  /* crown-art:end */"


def main():
    text = PAPERS.read_text(encoding="utf-8")
    pat = re.compile(r"/\* crown-art:start.*?/\* crown-art:end \*/", re.S)
    if not pat.search(text): sys.exit("papers.js has no crown-art markers")
    new = pat.sub(lambda m: block(), text, count=1)
    if "--check" in sys.argv:
        if new != text: sys.exit("papers.js's crown is not what ornate-front.png makes: run tools/bake-crown.py")
        print("crown art matches ornate-front.png"); return
    PAPERS.write_text(new, encoding="utf-8", newline="")
    print("baked", ", ".join(f"{k} {W}x{H}" for k, (W, H) in SIZES.items()))


if __name__ == "__main__":
    main()
