/* A spot standing on each kind of ground: name, level, x, y, look, what it is. Read by floors.html and floors-lit.html.
   Also the lit shader, for floors-lit.html and floors-again.html. */
"use strict";
const PLACES = [
  ["Floor 1", [["The quarry", 0, 47.5, 159.1, 0, "Big stones and small, broken up at the edges, some missing. Some puddles are clear and shallow, some are mud holes with boot prints."],
    ["A way down", 0, 109.2, 187.7, 0, "A ring of cut stone round the shaft, polished by everybody who has climbed it."],
    ["The Innocents", 0, 234, 181.2, 0, "Square flags laid to the wall and from wall to wall, a kerb at each end, hollowed where people stand, soot and wax under the torches."]]],
  ["Floor 2", [
    ["Ordinary tunnels", 1, -128.8, 129.3, 0, "Older and rougher than floor 1: dark earth, one worn line down the middle, loose stone at the sides."],
    ["Galleries", 1, -9.8, 354.1, 0, "Pick strokes in the stone and chippings underfoot. Also the old clustered rooms and the raw ways."],
    ["Long-wall ways", 1, 111.4, -159.2, 0, "A path trodden pale down the middle, offcuts left along both sides."],
    ["Tubes", 1, -67.2, 11.3, 0, "Fine silt in ripples, smooth scooped rock where it is bare."],
    ["Canyons", 1, 217.5, -60.6, 0, "Bare rock that breaks in blocks and steps down to a channel of cobbles, gravel and sand. Also the braids and joints."],
    ["Cellars", 1, 77.9, 360, 0, "Big laid flags, worn and cracked, following the cellars' own angle, in sections turned against each other."],
    ["Ossuary", 1, 394.9, 110.9, 0, "Dark trodden earth with crumbs of bone, square flags that turn with the ways."],
    ["The plaque", 1, -31.9, 308.4, 0, "Small setts from wall to wall, a kerb at each end, trodden smooth where people stop to read it. As long one way as the other, so it gives nothing away."],
    ["The gravediggers' cellar", 1, -46.5, 286.5, 0, "Raw earth, spade cuts, and the lime they put on the dead."]]],
  ["Floor 3", [["Flooded", 2, 503.4, 82.9, 0, "Shallows where the ground shows, deeps where nothing does, silt by the walls, light in patches."],
    ["Bunkers", 2, 357.7, 329.9, 0, "Each bay poured on its own day: cracks from its corners, rust from its iron, a drain here and there, the painted line worn through."],
    ["The crypt", 2, 124.6, 333.6, 0, "Black and white stone laid cornerwise, a path worn round the coffin, all of it showing up through the water."]]],
  ["Floor 4", [["A big room", 3, 293, 182, 0, "A path worn round the pit."], ["The workings", 3, 466.1, 322.9, 0, "Bones in heaps and against the walls, plain trodden dust between, and the marks they were dragged in by."]]]
];

/* Only the light is changed in the game's shader. Each cut stops with an error if that code has moved. */
function litUp(src) {
  const cut = (from, to, put) => {
    const i = src.indexOf(from), j = src.indexOf(to, i);
    if (i < 0 || j < 0) throw new Error("floor-places.js: view2d.js's light is not where it was: " + from);
    src = src.slice(0, i) + put + src.slice(j);
  };
  // no eye to see from, no beam, no shadows: as if seen from 2 m, straight ahead, under an even light
  cut("  vec2 v=p-me; float L0=", "  float grain=", "  float L0=2., off=0., b=.8, t1=.56, pool=0., ob=0., l2=0., lit=.56; vec3 lc=vec3(0.); vec4 zn=zone(w);\n");
  cut("dot(g,(me-p)/max(L0,.01));\n  }", "\n  }", ".6;");
  return src;
}
