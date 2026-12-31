"use strict";
/* Packing his parachute, by hand. Ric, 2026-12-31: "make it so you have to walk up to the chute after you land and hold e to put it up there should be an animation of him packing it. realistically."
   No page and no graphics in here: the steps, where his hands and knees are in each, and how far the canopy has got. body.js moves him by it, and lay() in land.js folds the canopy by it.

   The order is the Apex BASE owner's manual's (6th edition, 2.3 to 2.3-7, 6.3 and 15.3; it is the maker of a real vented seven-cell BASE canopy): the canopy in a straight line with the container, the cells flaked out left and
   right of the middle, both sides folded in to the width of the container, kneel on it and work the air out, the lines in S-folds across the tail pocket, two folds into the container, the flaps and the two pins, and the pilot
   chute folded small and into its pouch. A real one takes far longer than this, and he leaves out the clamps, the brakes and every check. It is a game's picture of packing, not a way to learn it.

   Where things are: metres [to his right, ahead, up] from where he first kneels, looking along the canopy to the container. */
const Packing = (() => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, part = (u, a, b) => ease((u - a) / (b - a));
  const STEPS = [["off", 2.4], ["flake", 4], ["left", 1.4], ["right", 1.4], ["press", 2.3], ["stow", 3.4], ["into", 2.7], ["close", 2.8], ["pilot", 2.6], ["on", 3.6]], INDEX = Object.fromEntries(STEPS.map(([n], i) => [n, i])), ALL = STEPS.reduce((n, [, t]) => n + t, 0);
  /* EDGE: the end of the folded canopy that the lines come out of. LONG, WIDE: how long it lies, and how far out each side goes before it is folded in at CREASE. These four are in lay() in land.js as well.
     RIG: where the middle of the container is, when he lays it down and once the lines are away: stowing them draws it to him. */
  const EDGE = 1.35, LONG = 0.85, WIDE = 0.5, CREASE = 0.19, RIG = [2.6, 1.72], STAND = 2.02, TOSSED = [0.68, 1.5, 0.05], POUCH = [0.02, 0.32, 0.07];
  const FOLDS = 6;                                                           // S-folds of line, each about a third of a metre
  /** How far each thing has got, at `u` (0 to 1) of a step. */
  function layout(step, u) {
    const i = INDEX[step], done = (n, f = (x) => x) => (i > INDEX[n] ? 1 : i < INDEX[n] ? 0 : f(u)), stow = done("stow", (x) => { const v = x * FOLDS, k = Math.floor(v); return Math.min(1, (k + ease((v - k - 0.35) / 0.6)) / FOLDS); });
    const into = done("into", (x) => 0.5 * part(x, 0.1, 0.48) + 0.5 * part(x, 0.6, 0.95)), rig = mix(...RIG, stow), away = done("pilot"), fold = part(away, 0.34, 0.7), hand = hands("pilot", away).r, got = part(away, 0.14, 0.2);
    return { flake: i < 1 ? 0 : done("flake", (x) => clamp(x * 1.06)), left: done("left", (x) => part(x, 0.22, 0.85)), right: done("right", (x) => part(x, 0.22, 0.85)), press: done("press"), stow, into, shut: done("close", (x) => part(x, 0.05, 0.5)), rig,
      pilot: got > 0 ? hand.map((v, a) => mix(TOSSED[a], v + (a === 2 ? -0.03 : 0), got)) : TOSSED, bunch: away >= 0.97 ? 2 : fold };
  }
  /** Where he kneels, metres ahead of where he began. */
  const ROOT = { flake: [0.36, 0.36], left: [0.36, 0.38], right: [0.38, 0.4], press: [0.4, 0.66], stow: [0.72, 0.80], into: [0.80, 1.02], close: [1.04, 1.08], pilot: [1.08, 1.32], on: [1.18, 1.18], off: [STAND, STAND] };
  const root = (step, u) => mix(...ROOT[step], ease(u * 1.6));
  /** Where his fists are, right and left. */
  function hands(step, u) {
    if (step === "flake") {      // three goes down its length: from the middle out to both sides, one hand a little after the other, and back
      const v = u * 3, one = (late) => { const x = Math.max(0, v - late), k = Math.min(2, Math.floor(x)), w = x - k, a = k === 2 && w > 0.62 ? 1 - part(w, 0.62, 1) * 0.4 : part(w, 0, 0.6) - part(w, 0.62, 1); return [0.07 + 0.40 * a, 1.02 - 0.17 * (k + (k < 2 ? part(w, 0.62, 1) : 0)) - 0.05 * a, 0.10 + 0.13 * Math.sin(Math.PI * clamp(w / 0.6)) + 0.05 * Math.sin(Math.PI * clamp((w - 0.62) / 0.38))]; };
      const r = one(0), l = one(0.16); return { r, l: [-l[0], l[1], l[2]] };
    }
    if (step === "left" || step === "right") {      // the outside edge lifted and laid over the middle in one long fold, both hands on it
      const m = step === "left" ? -1 : 1, a = 3 * part(u, 0.22, 0.85), out = WIDE - CREASE, at = [m * (CREASE + out * Math.cos(a)), 0, 0.07 + out * Math.sin(a) + 0.05 * part(u, 0.6, 0.9)], from = part(u, 0, 0.2), near = [at[0], 0.66, at[2]], far = [at[0] * 0.9, 0.86, at[2]], rest = (s) => [s * 0.14, 0.85, 0.2], go = (s, to) => rest(s).map((v, i) => mix(v, to[i], from));
      return m < 0 ? { l: go(-1, near), r: go(1, far) } : { l: go(-1, far), r: go(1, near) };
    }
    if (step === "press") {      // his weight through straight arms, from the tail pocket's end to the top and back
      const v = u * 6, k = Math.min(5, Math.floor(v)), w = v - k, up = 0.13 * Math.sin(Math.PI * clamp(w / 0.45)), f = mix(1.02, 1.24, Math.sin((k + ease(w / 0.45)) / 6 * Math.PI)), s = 0.10 + 0.05 * (k % 2); return { r: [s, f, 0.11 + up], l: [-s, f - 0.04, 0.11 + up * 0.8] };
    }
    if (step === "stow") {      // out along the lines for a bite, back with it, and laid across the pocket: this side and that side in turn
      const v = u * FOLDS, k = Math.min(FOLDS - 1, Math.floor(v)), w = v - k, m = k % 2 ? -1 : 1, g = part(w, 0, 0.35), b = part(w, 0.35, 0.95), last = EDGE - 0.05 - 0.028 * k, a = [mix(mix(m * 0.12, 0.02 * m, g), m * 0.13, b), mix(mix(last, EDGE + 0.17, g), last - 0.03, b), 0.16 + 0.09 * Math.sin(Math.PI * b) - 0.07 * g * (1 - b)], hold = [-m * 0.12, last, 0.17]; return m > 0 ? { r: a, l: hold } : { r: hold, l: a };
    }
    if (step === "into") {      // under it on both sides, up, over and down into the container; and again for the second fold
      const second = u > 0.52, g = second ? part(u, 0.52, 0.6) : part(u, 0, 0.1), b = second ? part(u, 0.6, 0.95) : part(u, 0.1, 0.48), from = second ? [0.15, 1.2, 0.08] : [0.15, 1.24, 0.08], to = second ? [0.13, 1.60, 0.2] : [0.14, 1.66, 0.15], begin = second ? [0.14, 1.66, 0.15] : [0.13, 1.2, 0.2], p = from.map((x, i) => mix(mix(begin[i], x, g), to[i], b)); p[2] += 0.24 * Math.sin(Math.PI * b) + 0.06 * Math.sin(Math.PI * g); return { r: p, l: [-p[0], p[1], p[2]] };
    }
    if (step === "close") {      // one side flap over, the other over it, the loop pulled up through the bottom one and the top one, and a pin into each
      const a = part(u, 0.02, 0.2), b = part(u, 0.2, 0.4), pull = (x, y) => Math.sin(Math.PI * clamp((u - x) / (y - x))), low = part(u, 0.4, 0.46) - part(u, 0.66, 0.72), f = mix(1.68, 1.78, low);
      return { l: [mix(-0.23, -0.03, a) - 0.04 * part(u, 0.4, 0.46), f, 0.13 + 0.10 * Math.sin(Math.PI * a)], r: [mix(0.23, 0.03, b), f - 0.02, 0.14 + 0.10 * Math.sin(Math.PI * b) + 0.16 * (pull(0.46, 0.58) + pull(0.72, 0.84)) + 0.015 * Math.sin(u * 60) * (u > 0.58 && u < 0.66 || u > 0.84 ? 1 : 0)] };
    }
    if (step === "pilot") {      // over to the right for it, folded and rolled small in front of him, and pushed into the pouch at the bottom of the container
      const g = part(u, 0, 0.16), b = part(u, 0.2, 0.36), p = part(u, 0.72, 0.95), roll = u > 0.36 && u < 0.72 ? (u - 0.36) / 0.36 : 0, spin = roll * Math.PI * 6, at = [0.09, 1.62, 0.24], end = [POUCH[0] + 0.03, RIG[1] + POUCH[1], POUCH[2] + 0.06];
      const r = [0.03, 1.66, 0.16].map((v, i) => mix(mix(mix(v, TOSSED[i] + (i === 2 ? 0.03 : 0), g), at[i], b), end[i], p)), l = [mix(mix(-0.12, -0.05, b), -0.14, p), mix(1.66, 1.62, b), mix(0.17, 0.24, b) - 0.06 * p]; if (roll) { r[0] += 0.03 * Math.sin(spin); r[2] += 0.035 * Math.cos(spin) - 0.035; l[0] -= 0.03 * Math.sin(spin); l[2] -= 0.03 * Math.cos(spin) - 0.03; } return { r, l };
    }
    return { r: [0.2, 1.2, 0.2], l: [-0.2, 1.2, 0.2] };
  }
  return { STEPS, INDEX, ALL, RIG, STAND, layout, root, hands, ease, part };
})();
if (typeof module === "object") module.exports = Packing;
