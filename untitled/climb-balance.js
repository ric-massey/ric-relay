"use strict";
/* Reduced support-axis model for the practice studies, not a climbing dynamics
   validation. A hook matters only if its possible pull opposes gravity's moment
   about the remaining hand/foot axis. A flag changes centre of mass; it supplies
   no contact force. */
const ClimbBalance = (() => {
  const P = typeof Person === "object" ? Person : require("./person.js"), { turn, qmul, about } = P;
  const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, k) => a.map((v) => v * k), dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
  // Approximate distributed body mass, not the pelvis masquerading as the COM.
  const segments = [["pelvis", "spine_02", 0.28], ["spine_02", "neck_01", 0.24], ["neck_01", "head", 0.08]];
  for (const side of ["_l", "_r"]) segments.push(["upperarm" + side, "lowerarm" + side, 0.025], ["lowerarm" + side, "hand" + side, 0.025], ["thigh" + side, "calf" + side, 0.10], ["calf" + side, "foot" + side, 0.05]);
  function mass(guy, pose) { const samples = segments.map(([a, b, weight]) => ({ p: mul(add(pose.H[guy.id[a]], pose.H[guy.id[b]]), 0.5), weight })); return { samples, center: samples.reduce((p, s) => add(p, mul(s.p, s.weight)), [0, 0, 0]) }; }
  function solve({ hand, foot, hook, center, angle, available = true, hookDirection = [0, -1, 0], mass = 85, capacity = 0.65 * mass * 9.81 }) {
    const axis = unit(sub(hand, foot)), gravity = [0, Math.sin(angle * Math.PI / 180) * 9.81, -Math.cos(angle * Math.PI / 180) * 9.81], torque = mass * dot(axis, cross(sub(center, foot), gravity)), lever = dot(axis, cross(sub(hook, foot), unit(hookDirection))), needed = Math.abs(lever) > 0.001 ? -torque / lever : Infinity, useful = needed > 0 && Number.isFinite(needed), force = available && useful ? Math.min(capacity, needed) : 0;
    return { axis, origin: foot, torque, lever, needed, useful, force, residual: torque + lever * force };
  }
  const rotate = (pose, axis, origin, radians) => { const q = about(axis, radians); return { H: pose.H.map((p) => add(origin, turn(q, sub(p, origin)))), Q: pose.Q.map((r) => qmul(q, r)) }; };
  return { mass, solve, rotate };
})();
if (typeof module === "object") module.exports = ClimbBalance;
