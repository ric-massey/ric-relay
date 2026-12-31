"use strict";
/* Ric, 2026-12-30: "make a realistic plane that people would jump out of".
   A Twin Otter-inspired airframe, in metres: +X starboard, +Y up, nose -Z.
   The port jump door is a hole in both skins, not a black rectangle. No downloaded model or library.
   Dimensions and the deliberate approximations are recorded in PLANE.md. */
const JumpPlane = (() => {
  const TAU = Math.PI * 2;
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const mul = (a, k) => a.map((v) => v * k);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
  const C = { white: [.81, .83, .80], blue: [.025, .135, .20], orange: [.91, .22, .045], rubber: [.025, .028, .031], metal: [.36, .40, .43], dark: [.025, .035, .041], cabin: [.28, .30, .29], seat: [.13, .17, .16], glass: [.065, .15, .19], cream: [.58, .57, .49] };
  // z, half-width, vertical radius, centre height. DHC-6's blunt nose, constant cabin, rising tail cone.
  const stations = [[-7.885, .035, .055, .13], [-7.6, .33, .29, .20], [-6.9, .67, .51, .32], [-6.0, .88, .76, .59], [-5.1, .96, .91, .75], [-4.1, .97, .94, .76], [2.3, .97, .94, .76], [3.3, .78, .79, .83], [5.1, .43, .49, 1.12], [7.0, .20, .26, 1.40], [7.885, .035, .09, 1.52]];
  function section(z) {
    let i = 1; while (i < stations.length - 1 && z > stations[i][0]) i++;
    const a = stations[i - 1], b = stations[i], k = (z - a[0]) / (b[0] - a[0]);
    return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
  }
  const door = (z, angle) => z > .30 && z < 2.15 && Math.cos(angle) < -.59 && Math.sin(angle) > -.77 && Math.sin(angle) < .89;
  const windowAt = (z, angle) => z > -4.05 && z < .05 && Math.abs(Math.cos(angle)) > .72 && Math.sin(angle) > .16 && Math.sin(angle) < .66 && ((z + 4.05) % .83) < .49;
  function geometry() {
    const out = [], glass = [], blades = [], haze = []; let dest = out;
    // Interleaved position, normal, linear colour, material, moving part, opacity.
    const vertex = (p, n, c, mat = 0, part = 0, alpha = 1) => dest.push(...p, ...n, ...c, mat, part, alpha);
    function tri(a, b, c, color, mat = 0, part = 0, alpha = 1) {
      const raw = cross(sub(b, a), sub(c, a)); if (Math.hypot(...raw) < 1e-12) return;
      const n = unit(raw); for (const p of [a, b, c]) vertex(p, n, color, mat, part, alpha);
    }
    function quad(a, b, c, d, color, mat = 0, part = 0, alpha = 1) { tri(a, b, c, color, mat, part, alpha); tri(a, c, d, color, mat, part, alpha); }
    function box(p, s, color, mat = 0) {
      const v = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => p.map((x, i) => x + ((k >> i & 1) ? 1 : -1) * s[i] / 2));
      for (const f of [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]]) quad(...f.map((k) => v[k]), color, mat);
    }
    function tube(a, b, r, color, mat = 1, r1 = r, count = 16, part = 0) {
      const axis = unit(sub(b, a)), u = unit(cross(axis, Math.abs(axis[1]) > .8 ? [1, 0, 0] : [0, 1, 0])), v = cross(axis, u);
      const ring = (at, r, t) => add(at, add(mul(u, r * Math.cos(t)), mul(v, r * Math.sin(t))));
      for (let i = 0; i < count; i++) {
        const t = i * TAU / count, t1 = (i + 1) * TAU / count, n = add(mul(u, Math.cos(t)), mul(v, Math.sin(t))), n1 = add(mul(u, Math.cos(t1)), mul(v, Math.sin(t1))), p = ring(a, r, t), q = ring(a, r, t1), s = ring(b, r1, t1), d = ring(b, r1, t);
        for (const [pt, norm] of [[p, n], [q, n1], [s, n1], [p, n], [s, n1], [d, n]]) vertex(pt, norm, color, mat, part);
        tri(a, q, p, color, mat, part); tri(b, d, s, color, mat, part);
      }
    }
    function torus(p, radius, thick, width, color) {
      const point = (u, v) => [p[0] + Math.sin(v) * width, p[1] + (radius + Math.cos(v) * thick) * Math.sin(u), p[2] + (radius + Math.cos(v) * thick) * Math.cos(u)];
      const normal = (u, v) => unit([Math.sin(v) * thick / width, Math.cos(v) * Math.sin(u), Math.cos(v) * Math.cos(u)]);
      for (let i = 0; i < 40; i++) for (let j = 0; j < 12; j++) {
        const a = i * TAU / 40, b = (i + 1) * TAU / 40, c = j * TAU / 12, d = (j + 1) * TAU / 12;
        for (const [u, v] of [[a, c], [b, c], [b, d], [a, c], [b, d], [a, d]]) vertex(point(u, v), normal(u, v), color, 3);
      }
    }
    // The fuselage uses small rings so its curved skin and window edges hold up close to the door.
    const zs = [...new Set([...stations.map((a) => a[0]), ...Array.from({ length: 200 }, (_, i) => -7.885 + i * 15.77 / 199), .30, 2.15])].sort((a, b) => a - b);
    const at = (z, t, inner = 0) => { const [w, h, y] = section(z); return [(w - inner) * Math.cos(t), y + (h - inner) * Math.sin(t), z]; };
    const norm = (z, t) => { const e = .001; return unit(cross(sub(at(z + e, t), at(z - e, t)), sub(at(z, t + e), at(z, t - e)))); };
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < 80; i++) {
      const z = zs[j], z1 = zs[j + 1], t = i * TAU / 80, t1 = (i + 1) * TAU / 80, zm = (z + z1) / 2, tm = (t + t1) / 2;
      if (door(zm, tm)) continue;
      const cockpit = zm > -6.20 && zm < -5.35 ? Math.sin(tm) > .43 && Math.sin(tm) < .88 : zm >= -5.35 && zm < -4.45 && Math.abs(Math.cos(tm)) > .75 && Math.sin(tm) > .18 && Math.sin(tm) < .68;
      const win = windowAt(zm, tm) || cockpit;
      const stripe = Math.sin(tm) > -.44 && Math.sin(tm) < -.16 && zm < 4.8;
      const c = win ? C.glass : stripe ? C.blue : Math.sin(tm) < -.44 ? C.cream : C.white;
      dest = win ? glass : out;
      for (const [Z, T] of [[z, t], [z1, t], [z1, t1], [z, t], [z1, t1], [z, t1]]) vertex(at(Z, T), norm(Z, T), c, win ? 2 : 0);
      if (!win && zm > -4.2 && zm < 2.4) { // inward-facing lining, actually visible through the open door
        dest = out;
        for (const [Z, T] of [[z, t], [z1, t1], [z1, t], [z, t], [z, t1], [z1, t1]]) vertex(at(Z, T, .045), mul(norm(Z, T), -1), C.cabin, 4);
      }
    }
    dest = out;
    // The windshield mullions follow the surface instead of floating over the nose.
    for (const t of [.31, .88, 1.57, 2.26, 2.83]) { let last = at(-6.19, t); for (let z = -6.10; z < -4.43; z += .09) { const p = at(z, t); tube(last, p, .023, C.white); last = p; } }
    for (const z of [-6.20, -4.45]) { for (let i = 4; i < 36; i++) tube(at(z, i * Math.PI / 40), at(z, (i + 1) * Math.PI / 40), .021, C.white); }
    // Cabin floor, tie-down rails, longitudinal padded benches and cockpit furniture.
    box([0, .025, -1.0], [1.73, .08, 6.45], C.dark, 4);
    for (const x of [-.48, .48]) { box([x, .075, -1], [.043, .016, 6.25], C.metal, 1); for (let z = -3.8; z < 2; z += .24) box([x, .086, z], [.024, .005, .045], C.dark); }
    for (const x of [-.62, .62]) {
      const end = x < 0 ? -.25 : 1.90;
      for (let z = -3.35; z < end; z += .66) {
        box([x, .37, z], [.37, .15, .62], C.seat, 4);
        box([x * 1.22, .59, z], [.10, .43, .61], C.seat, 4);
        for (const dz of [-.23, .23]) tube([x, .08, z + dz], [x, .31, z + dz], .025, C.metal);
        tube([x - .11, .46, z - .19], [x + .11, .46, z + .13], .018, C.dark);
        box([x, .479, z], [.065, .024, .07], C.metal, 1);
      }
    }
    for (const x of [-.43, .43]) {
      box([x, .40, -4.45], [.52, .17, .61], C.dark, 4); box([x, .75, -4.16], [.52, .70, .12], C.dark, 4);
      tube([x, .25, -5.05], [x, .64, -5.02], .029, C.metal);
      tube([x - .13, .66, -5.02], [x + .13, .66, -5.02], .023, C.dark);
    }
    box([0, .65, -5.35], [1.47, .44, .20], C.dark, 4);
    for (const x of [-.57, -.34, -.10, .14, .38, .60]) { tube([x, .71, -5.235], [x, .71, -5.21], .079, C.metal); tube([x, .71, -5.205], [x, .71, -5.20], .066, C.dark); tube([x, .71, -5.19], [x + .027, .746, -5.19], .004, C.cream); }
    // Jump door jambs, sill, outside step, hand rail, and the rolled-up door above it.
    for (const z of [.30, 2.15]) { tube([-.95, .04, z], [-.95, 1.51, z], .035, C.metal); tube([-.88, .12, z], [-.88, 1.47, z], .019, C.cream); }
    box([-.93, .03, 1.225], [.17, .08, 1.85], C.metal, 1);
    tube([-.89, 1.54, .30], [-.89, 1.54, 2.15], .066, C.metal);
    for (let z = .34; z < 2.14; z += .048) tube([-.86, 1.57, z], [-.86, 1.57, z + .02], .079, C.cream);
    box([-1.14, -.25, 1.21], [.43, .055, 1.77], C.metal, 1);
    for (let z = .41; z < 2.06; z += .14) box([-1.14, -.217, z], [.35, .008, .035], C.dark);
    for (const z of [.49, 1.99]) tube([-.86, -.08, z], [-1.24, -.25, z], .026, C.metal);
    tube([-1.025, 1.36, .43], [-1.025, 1.36, 2.00], .021, C.orange);
    // True airfoil cross sections, with a rounded leading edge, a thin trailing edge and wing-tip taper.
    function wing(side, root, span, chord, thickness, y, z, tail = false) {
      const X = [root, root + .13, span * .45, span * .85, span - .12, span];
      const shape = (x, u, upper) => {
        const k = x / span, c = chord * (k > .87 ? 1 - (k - .87) * 1.65 : 1), thick = 5 * thickness * (.2969 * Math.sqrt(u) - .126 * u - .3516 * u * u + .2843 * u ** 3 - .1036 * u ** 4);
        return [side * x, y + k * (tail ? .15 : .14) + c * (.018 * Math.sin(Math.PI * u) + (upper ? thick : -thick)), z + (tail ? k * .38 : 0) + (u - .26) * c];
      };
      for (let i = 0; i < X.length - 1; i++) for (const top of [true, false]) for (let j = 0; j < 40; j++) {
        const u = (1 - Math.cos(j * Math.PI / 40)) / 2, v = (1 - Math.cos((j + 1) * Math.PI / 40)) / 2;
        const ps = [shape(X[i], u, top), shape(X[i + 1], u, top), shape(X[i + 1], v, top), shape(X[i], v, top)];
        if ((side > 0) === top) ps.reverse();
        const color = !tail && X[i] > span - .15 ? C.orange : tail && j > 29 ? C.blue : C.white;
        quad(...ps, color, 0);
      }
      for (let j = 0; j < 40; j++) { const u = j / 40, v = (j + 1) / 40; quad(shape(span, u, true), shape(span, v, true), shape(span, v, false), shape(span, u, false), C.orange); }
      // Thin inset control-surface seams, hinge covers and flap actuator fairings.
      for (const frac of [.73, .985]) for (let x = root + .2; x < span - .13; x += .20) tube(shape(x, frac, true), shape(Math.min(x + .20, span - .12), frac, true), .005, C.dark, 3, .005, 6);
      if (!tail) for (const x of [2.2, 3.7, 5.2, 6.8]) { box([side * x, y - .10, z + chord * .53], [.07, .08, .32], C.white); }
    }
    for (const side of [-1, 1]) {
      wing(side, 0, 9.905, 2.15, .145, 1.82, -1.78);
      wing(side, .10, 3.10, 1.52, .11, 1.56, 6.42, true);
      tube([side * .82, -.15, -1.4], [side * 4.05, 1.76, -1.48], .047, C.white, 0, .035);
      // Nacelle, black intake lip, spinner, exhaust pipe and cooling louvers.
      const ex = side * 2.94, ey = 1.60;
      const engine = [[-4.20, .11], [-4.00, .30], [-3.45, .40], [-2.45, .40], [-1.45, .31], [-.70, .11]];
      for (let i = 0; i < engine.length - 1; i++) tube([ex, ey, engine[i][0]], [ex, ey, engine[i + 1][0]], engine[i][1], C.white, 0, engine[i + 1][1], 40);
      tube([ex, 1.28, -3.94], [ex, 1.28, -4.06], .17, C.dark, 3, .15, 28);
      tube([ex + side * .30, 1.40, -2.88], [ex + side * .47, 1.35, -2.48], .11, C.metal, 1, .13, 24);
      tube([ex + side * .47, 1.35, -2.48], [ex + side * .49, 1.34, -2.43], .10, C.dark, 3);
      for (let z = -2.4; z < -1.3; z += .13) box([ex + side * .337, 1.53, z], [.018, .17, .027], C.dark);
      tube([ex, ey, -4.14], [ex, ey, -4.51], .205, C.metal, 1, .015, 40);
      // Three twisted, tapered blades per engine. The shader turns them about their shaft.
      dest = blades;
      for (let blade = 0; blade < 3; blade++) {
        const a = blade * TAU / 3, c = Math.cos(a), s = Math.sin(a);
        const p = (r, w, depth) => [ex + c * r - s * w, ey + s * r + c * w, -4.205 + depth];
        for (let j = 0; j < 16; j++) {
          const r = .16 + j * 1.12 / 16, R = .16 + (j + 1) * 1.12 / 16, w = .083 * Math.sin((r / 1.28) * Math.PI * .8) + .025, W = .083 * Math.sin((R / 1.28) * Math.PI * .8) + .025;
          const col = r > 1.10 ? C.cream : C.dark;
          quad(p(r, -w, -.035), p(R, -W, -.017), p(R, W, .017), p(r, w, .035), col, 3, side < 0 ? 1 : 2);
        }
      }
      dest = haze;
      for (let j = 0; j < 80; j++) { const a = j * TAU / 80, b = (j + 1) * TAU / 80; quad([ex + Math.cos(a) * .22, ey + Math.sin(a) * .22, -4.21], [ex + Math.cos(a) * 1.28, ey + Math.sin(a) * 1.28, -4.21], [ex + Math.cos(b) * 1.28, ey + Math.sin(b) * 1.28, -4.21], [ex + Math.cos(b) * .22, ey + Math.sin(b) * .22, -4.21], C.dark, 3, 0, .10); }
      dest = out;
      // Fixed main undercarriage: angled oleo, torque links, brake disc and tyre sidewalls.
      tube([side * .77, -.18, -.35], [side * 1.93, -1.22, -.25], .084, C.white, 0, .061, 20);
      tube([side * 1.46, -.82, -.29], [side * 1.92, -1.24, -.25], .043, C.metal);
      tube([side * .82, -.12, .64], [side * 1.91, -1.22, -.25], .033, C.white);
      torus([side * 2.05, -1.30, -.25], .325, .115, .15, C.rubber);
      tube([side * 1.87, -1.30, -.25], [side * 2.23, -1.30, -.25], .207, C.metal, 1, .207, 32);
      tube([side * 2.235, -1.30, -.25], [side * 2.25, -1.30, -.25], .092, C.dark);
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; tube([side * 2.25, -1.30 + Math.cos(a) * .145, -.25 + Math.sin(a) * .145], [side * 2.26, -1.30 + Math.cos(a) * .145, -.25 + Math.sin(a) * .145], .014, C.dark, 1, .014, 8); }
      // Wing-tip lights and their metal bases.
      tube([side * 9.86, 1.96, -1.88], [side * 9.94, 1.96, -1.88], .045, side < 0 ? [.65, .015, .008] : [.015, .40, .16], 5);
    }
    tube([0, -.22, -5.70], [0, -1.35, -5.91], .062, C.metal);
    for (const x of [-.12, .12]) tube([x, -1.05, -5.81], [x, -1.38, -5.91], .025, C.white);
    torus([0, -1.40, -5.91], .245, .075, .105, C.rubber);
    tube([-.12, -1.40, -5.91], [.12, -1.40, -5.91], .14, C.metal);
    // Swept vertical fin, separate rudder, leading-edge cap. Height with wheels: 5.94 m.
    const fin = [[4.65, 1.52], [6.21, 4.19], [7.14, 4.19], [7.75, 1.52]];
    for (const side of [-1, 1]) {
      const pts = fin.map(([z, y]) => [side * .065, y, z]); if (side < 0) pts.reverse(); quad(...pts, C.blue);
      quad([side * .069, 1.56, 7.20], [side * .069, 4.13, 6.87], [side * .069, 4.13, 7.12], [side * .069, 1.56, 7.70], C.orange);
      tube([side * .072, 1.65, 7.2], [side * .072, 4.08, 6.86], .007, C.dark, 3, .007, 6);
    }
    for (let i = 0; i < fin.length; i++) { const a = fin[i], b = fin[(i + 1) % fin.length]; quad([-.065, a[1], a[0]], [.065, a[1], a[0]], [.065, b[1], b[0]], [-.065, b[1], b[0]], C.white); }
    tube([0, 1.69, 1.0], [0, 2.13, 1.29], .017, C.dark);
    tube([0, 1.02, -6.0], [0, 1.10, -6.77], .012, C.dark);
    return { solid: new Float32Array(out), glass: new Float32Array(glass), blades: new Float32Array(blades), haze: new Float32Array(haze) };
  }

  function flight(size, high) {
    const radius = Math.min(...size) * .22, speed = 45, height = high + 2800;
    let phase = .45;
    const me = { p: [0, height, 0], yaw: 0, roll: -Math.atan(speed * speed / radius / 9.81), speed, radius };
    me.step = (dt) => { phase += dt * speed / radius; me.p = [size[0] * .5 + Math.cos(phase) * radius, height, size[1] * .5 + Math.sin(phase) * radius]; me.yaw = -phase - Math.PI; return me; };
    me.vector = (p) => { const c = Math.cos(me.yaw), s = Math.sin(me.yaw), cr = Math.cos(me.roll), sr = Math.sin(me.roll), x = p[0] * cr - p[1] * sr, y = p[0] * sr + p[1] * cr; return [c * x + s * p[2], y, -s * x + c * p[2]]; };
    me.point = (p) => add(me.p, me.vector(p));
    me.velocity = () => [-Math.sin(me.yaw) * speed, 0, -Math.cos(me.yaw) * speed];
    // Exit is outboard of the real port opening and behind the wing/propellers.
    me.exit = () => { const side = me.vector([-1, 0, 0]); return { p: me.point([-1.65, .10, 1.18]), v: add(me.velocity(), me.vector([-2.2, .7, 0])), yaw: Math.atan2(side[0], -side[2]) }; };
    return me.step(0);
  }

  function renderer(gl) {
    const compile = (kind, src) => { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
    const vs = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aM; layout(location=4) in float aPart; layout(location=5) in float aAlpha;
uniform mat4 uVP; uniform mat3 uTurn; uniform vec3 uFrom; uniform float uTime;
out vec3 vP,vN,vC,vLocal; out float vM,vAlpha;
void main(){ vec3 p=aP,n=aN; if(aPart>.5){ vec2 shaft=vec2(aPart<1.5?-2.94:2.94,1.60); float a=uTime*145.; mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a)); p.xy=shaft+r*(p.xy-shaft); n.xy=r*n.xy; }
vLocal=p; vP=uFrom+uTurn*p; vN=uTurn*n; vC=aC; vM=aM; vAlpha=aAlpha; gl_Position=uVP*vec4(vP,1.); }`;
    const fs = `#version 300 es
precision highp float;
in vec3 vP,vN,vC,vLocal; in float vM,vAlpha; uniform vec3 uSun; out vec4 o;
float line(float x,float stepSize,float width){ float d=abs(fract(x/stepSize+.5)-.5)*stepSize; return 1.-smoothstep(width,width+fwidth(x)*1.2,d); }
void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing)n=-n; vec3 v=normalize(-vP),sun=normalize(uSun); float day=smoothstep(-.14,.17,sun.y),diff=max(dot(n,sun),0.); vec3 c=vC;
if(vM<.5){ float circum=atan(vLocal.y-.76,vLocal.x); float seam=max(line(vLocal.z,.83,.002),line(circum,.7854,.002)); vec2 r=vec2(vLocal.z/.061,circum/.062); vec2 d=(fract(r+.5)-.5)*vec2(.061,.062); float rivet=1.-smoothstep(.002,.0035+length(fwidth(d)),length(d)); float edge=max(line(vLocal.z,.83,.021),line(circum,.7854,.020)); c*=1.-.22*seam-.20*rivet*edge; float dirt=.5+.5*sin(vLocal.z*31.+sin(circum*21.)); c*=1.-.025*dirt; }
float cabin=vM>3.5&&vM<4.5?.40:1.; vec3 amb=mix(vec3(.10,.13,.19),vec3(.43,.52,.63),day)*(.56+.44*max(n.y,0.))+vec3(.16,.10,.06)*day*max(-n.y,0.);
vec3 l=c*(amb*cabin+diff*vec3(2.1,1.85,1.52)*day*cabin); vec3 h=normalize(v+sun); float spec=pow(max(dot(n,h),0.),vM>1.5&&vM<2.5?100.:vM>.5&&vM<1.5?72.:32.);
l+=spec*diff*day*(vM>2.5?.025:.25); if(vM>1.5&&vM<2.5){ float fr=.07+.93*pow(1.-max(dot(n,v),0.),5.); vec3 reflection=mix(vec3(.12,.13,.12),vec3(.42,.59,.76),max(reflect(-v,n).y,0.)); l=mix(l,reflection*(.3+day),fr*.83); }
if(vM>4.5)l+=c*.9; l*=.72; l=l*(2.51*l+.03)/(l*(2.43*l+.59)+.14); l=pow(clamp(l,0.,1.),vec3(1./2.2)); float fog=1.-exp(-length(vP)*.000055); o=vec4(mix(l,vec3(.65,.71,.76)*(.12+.88*day),fog),vAlpha); }`;
    const program = gl.createProgram(), vert = compile(gl.VERTEX_SHADER, vs), frag = compile(gl.FRAGMENT_SHADER, fs); gl.attachShader(program, vert); gl.attachShader(program, frag); gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program)); gl.deleteShader(vert); gl.deleteShader(frag);
    const u = Object.fromEntries(["VP", "Turn", "From", "Time", "Sun"].map((k) => [k, gl.getUniformLocation(program, "u" + k)]));
    const previous = gl.getParameter(gl.VERTEX_ARRAY_BINDING), array = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
    const parts = Object.fromEntries(Object.entries(geometry()).map(([key, data]) => {
      const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      let at = 0; [3, 3, 3, 1, 1, 1].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, at * 4); at += n; }); return [key, { vao, b, n: data.length / 12 }];
    })); gl.bindVertexArray(previous); gl.bindBuffer(gl.ARRAY_BUFFER, array);
    return {
      triangles: Object.values(parts).reduce((n, p) => n + p.n / 3, 0),
      draw(land, plane, time) {
        if (Math.hypot(...sub(plane.p, land.eye)) > 3800) return;
        // land.js caches its active program. Restore it, and all state we change, or the next frame silently uses this shader for the ground.
        const saved = { program: gl.getParameter(gl.CURRENT_PROGRAM), vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING), depth: gl.getParameter(gl.DEPTH_RANGE), mask: gl.getParameter(gl.DEPTH_WRITEMASK), cull: gl.isEnabled(gl.CULL_FACE), blend: gl.isEnabled(gl.BLEND), depthTest: gl.isEnabled(gl.DEPTH_TEST), src: gl.getParameter(gl.BLEND_SRC_RGB), dst: gl.getParameter(gl.BLEND_DST_RGB), srcA: gl.getParameter(gl.BLEND_SRC_ALPHA), dstA: gl.getParameter(gl.BLEND_DST_ALPHA) };
        gl.useProgram(program); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true); gl.depthRange(0, .9);
        gl.uniformMatrix4fv(u.VP, false, land.near); gl.uniformMatrix3fv(u.Turn, false, [...plane.vector([1, 0, 0]), ...plane.vector([0, 1, 0]), ...plane.vector([0, 0, 1])]); gl.uniform3fv(u.From, sub(plane.p, land.eye)); gl.uniform3fv(u.Sun, land.sun); gl.uniform1f(u.Time, time);
        for (const key of ["solid", "glass", "blades"]) { const p = parts[key]; gl.bindVertexArray(p.vao); gl.drawArrays(gl.TRIANGLES, 0, p.n); }
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(parts.haze.vao); gl.drawArrays(gl.TRIANGLES, 0, parts.haze.n);
        gl.bindVertexArray(saved.vao); gl.useProgram(saved.program); gl.depthRange(...saved.depth); gl.depthMask(saved.mask); gl.blendFuncSeparate(saved.src, saved.dst, saved.srcA, saved.dstA);
        for (const [cap, on] of [[gl.CULL_FACE, saved.cull], [gl.BLEND, saved.blend], [gl.DEPTH_TEST, saved.depthTest]]) on ? gl.enable(cap) : gl.disable(cap);
      },
      dispose() { for (const p of Object.values(parts)) { gl.deleteVertexArray(p.vao); gl.deleteBuffer(p.b); } gl.deleteProgram(program); },
    };
  }
  return { geometry, flight, renderer, section, door };
})();
if (typeof module !== "undefined") module.exports = JumpPlane;
