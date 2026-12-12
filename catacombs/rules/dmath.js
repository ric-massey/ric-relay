/* The same maths on every device (2026-12-04, Ric: "is there anyway to make it so servers made by a pc work on
   mobile too?").

   A server's world is run on every player's own device from the same steps (rules/multi.js), so every copy has to come
   out the same to the last bit. + - * / and Math.sqrt do, on any engine: IEEE 754 rounds each of them exactly. But
   Math.sin, cos, atan2, exp, pow, hypot and `**` are left to each engine, and Chrome's (V8) and an iPhone's (Safari's
   JavaScriptCore) give different last bits. A world hosted on a computer and played on an iPhone came apart within
   seconds, and the guest was handed the whole world again every two seconds.

   So the rules use these instead: fdlibm's methods (Sun, 1993; the msun versions in FreeBSD), written only in + - * /
   and sqrt, so they are the same everywhere. Accurate to within an ulp or so, and `test/dmath.test.mjs` holds them to
   the engine's own. Each rules file starts `const Math = CatacombsMath.math;`, so the rest of it reads as before.
   Anything new in the rules uses Math.* as usual; never `**` (it is the engine's pow), and never sort by dice
   (`shuffle` here instead): how often a sort calls its comparer differs from engine to engine. */
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make();
  else (root.CatacombsMath = make()).source = String(make);
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const N = globalThis.Math,
    sqrt = N.sqrt,
    abs = N.abs,
    trunc = N.trunc;

  /* ---- sin and cos: msun's k_sin.c, k_cos.c and the medium case of e_rem_pio2.c ---- */
  const S1 = -1.66666666666666324348e-1,
    S2 = 8.33333333332248946124e-3,
    S3 = -1.98412698298579493134e-4,
    S4 = 2.75573137070700676789e-6,
    S5 = -2.50507602534068634195e-8,
    S6 = 1.58969099521155010221e-10;
  const C1 = 4.16666666666666019037e-2,
    C2 = -1.38888888888741095749e-3,
    C3 = 2.48015872894767294178e-5,
    C4 = -2.75573143513906633035e-7,
    C5 = 2.0875723212981748279e-9,
    C6 = -1.13596475577881948265e-11;
  function ksin(x, y, iy) {
    const z = x * x,
      w = z * z,
      r = S2 + z * (S3 + z * S4) + z * w * (S5 + z * S6),
      v = z * x;
    return iy === 0 ? x + v * (S1 + z * r) : x - (z * (0.5 * y - v * r) - y - v * S1);
  }
  function kcos(x, y) {
    const z = x * x;
    let w = z * z;
    const r = z * (C1 + z * (C2 + z * C3)) + w * w * (C4 + z * (C5 + z * C6)),
      hz = 0.5 * z;
    w = 1 - hz;
    return w + (1 - w - hz + (z * r - x * y));
  }
  const invpio2 = 6.36619772367581382433e-1,
    pio2_1 = 1.57079632673412561417,
    pio2_1t = 6.07710050650619224932e-11,
    pio2_2 = 6.0771005063039659766e-11,
    pio2_2t = 2.02226624879595063154e-21,
    pio2_3 = 2.0222662487111664558e-21,
    pio2_3t = 8.47842766036889956997e-32,
    PIO4 = 7.85398163397448278999e-1;
  const TWO52 = 4503599627370496;
  /* x less a whole number of quarter turns, as a pair (hi, lo), and the number of quarter turns. Cody and Waite with pi/2
     in three parts, each a product that is exact while |n| < 2^20; past that (never, in the rules: the largest angle
     measured was under 300) it first takes whole turns off with the same three parts. */
  const red = [0, 0];
  function rem(x) {
    const fn = N.round(x * invpio2); // Math.round is exact, and the same everywhere
    if (abs(fn) >= 1048576) {
      // huge: deterministic, and accurate enough for an angle nobody will ever pass
      const turns = trunc(x / (4 * pio2_1));
      x = x - turns * 4 * pio2_1 - turns * 4 * pio2_1t - turns * 4 * pio2_2t;
      return rem(x);
    }
    let r = x - fn * pio2_1,
      w = fn * pio2_1t,
      t;
    t = r;
    w = fn * pio2_2;
    r = t - w;
    w = fn * pio2_2t - (t - r - w);
    t = r;
    w = fn * pio2_3;
    r = t - w;
    w = fn * pio2_3t - (t - r - w);
    const y0 = r - w;
    red[0] = y0;
    red[1] = r - y0 - w;
    return ((fn % 4) + 4) % 4;
  }
  function sin(x) {
    x = +x;
    if (x !== x || x === Infinity || x === -Infinity) return NaN;
    if (abs(x) <= PIO4) return abs(x) < 7.450580596923828e-9 ? x : ksin(x, 0, 0);
    const n = rem(x),
      a = red[0],
      b = red[1];
    return n === 0 ? ksin(a, b, 1) : n === 1 ? kcos(a, b) : n === 2 ? -ksin(a, b, 1) : -kcos(a, b);
  }
  function cos(x) {
    x = +x;
    if (x !== x || x === Infinity || x === -Infinity) return NaN;
    if (abs(x) <= PIO4) return abs(x) < 7.450580596923828e-9 ? 1 : kcos(x, 0);
    const n = rem(x),
      a = red[0],
      b = red[1];
    return n === 0 ? kcos(a, b) : n === 1 ? -ksin(a, b, 1) : n === 2 ? -kcos(a, b) : ksin(a, b, 1);
  }

  /* ---- atan and atan2: s_atan.c and e_atan2.c ---- */
  const atanhi = [
      4.63647609000806093515e-1, 7.85398163397448278999e-1, 9.82793723247329054082e-1, 1.570796326794896558
    ],
    atanlo = [
      2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17
    ],
    aT = [
      3.33333333333329318027e-1, -1.99999999998764832476e-1, 1.42857142725034663711e-1, -1.1111110405462355788e-1,
      9.09088713343650656196e-2, -7.69187620504482999495e-2, 6.66107313738753120669e-2, -5.83357013379057348645e-2,
      4.97687799461593236017e-2, -3.6531572744216915527e-2, 1.62858201153657823623e-2
    ];
  function atan(x) {
    x = +x;
    if (x !== x) return NaN;
    const neg = x < 0 || (x === 0 && 1 / x < 0);
    let ax = abs(x),
      id;
    if (ax >= 7.378697629483821e19) return neg ? -(atanhi[3] + atanlo[3]) : atanhi[3] + atanlo[3]; // 2^66
    if (ax < 0.4375) {
      if (ax < 3.725290298461914e-9) return x;
      id = -1;
      ax = x;
    } else if (ax < 1.1875) {
      if (ax < 0.6875) {
        id = 0;
        ax = (2 * ax - 1) / (2 + ax);
      } else {
        id = 1;
        ax = (ax - 1) / (ax + 1);
      }
    } else if (ax < 2.4375) {
      id = 2;
      ax = (ax - 1.5) / (1 + 1.5 * ax);
    } else {
      id = 3;
      ax = -1 / ax;
    }
    const z = ax * ax,
      w = z * z,
      s1 = z * (aT[0] + w * (aT[2] + w * (aT[4] + w * (aT[6] + w * (aT[8] + w * aT[10]))))),
      s2 = w * (aT[1] + w * (aT[3] + w * (aT[5] + w * (aT[7] + w * aT[9]))));
    if (id < 0) return ax - ax * (s1 + s2);
    const r = atanhi[id] - (ax * (s1 + s2) - atanlo[id] - ax);
    return neg ? -r : r;
  }
  const PI = 3.141592653589793116,
    PI_LO = 1.2246467991473531772e-16,
    PIO2 = 1.570796326794896558;
  function atan2(y, x) {
    y = +y;
    x = +x;
    if (x !== x || y !== y) return NaN;
    if (x === 1) return atan(y);
    const yneg = y < 0 || (y === 0 && 1 / y < 0),
      xneg = x < 0 || (x === 0 && 1 / x < 0),
      m = (yneg ? 1 : 0) + (xneg ? 2 : 0);
    if (y === 0) return m === 0 || m === 1 ? y : m === 2 ? PI : -PI;
    if (x === 0) return yneg ? -PIO2 : PIO2;
    const xi = x === Infinity || x === -Infinity,
      yi = y === Infinity || y === -Infinity;
    if (xi) {
      if (yi) return m === 0 ? PIO4 : m === 1 ? -PIO4 : m === 2 ? 3 * PIO4 : -3 * PIO4;
      return m === 0 ? 0 : m === 1 ? -0 : m === 2 ? PI : -PI;
    }
    if (yi) return yneg ? -PIO2 : PIO2;
    const q = abs(y / x);
    let z;
    if (q > 1.152921504606847e18)
      z = PIO2 + 0.5 * PI_LO; // |y/x| > 2^60
    else if (xneg && q < 8.673617379884035e-19)
      z = 0; // |y|/x < -2^-60
    else z = atan(q);
    return m === 0 ? z : m === 1 ? -z : m === 2 ? PI - (z - PI_LO) : z - PI_LO - PI;
  }

  /* ---- exp: e_exp.c ---- */
  const P1 = 1.66666666666666019037e-1,
    P2 = -2.77777777770155933842e-3,
    P3 = 6.61375632143793436117e-5,
    P4 = -1.6533902205465251539e-6,
    P5 = 4.13813679705723846039e-8,
    LN2HI = 6.9314718036912381649e-1,
    LN2LO = 1.90821492927058770002e-10,
    INVLN2 = 1.442695040888963387;
  const POW2 = [];
  {
    let v = 1;
    for (let k = 0; k <= 1023; k++) {
      POW2[1074 + k] = v;
      v *= 2;
    }
    v = 1;
    for (let k = 0; k >= -1074; k--) {
      POW2[1074 + k] = v;
      v /= 2;
    }
  }
  const two = k => POW2[1074 + k]; // 2^k, exactly
  function exp(x) {
    x = +x;
    if (x !== x) return NaN;
    if (x > 7.09782712893383973096e2) return Infinity;
    if (x < -7.4513321910194110842e2) return 0;
    let hi = 0,
      lo = 0,
      k = 0;
    const ax = abs(x),
      neg = x < 0;
    if (ax > 0.34657359027997264) {
      // 0.5 ln2
      if (ax < 1.0397207708399179) {
        hi = x - (neg ? -LN2HI : LN2HI);
        lo = neg ? -LN2LO : LN2LO;
        k = neg ? -1 : 1;
      } else {
        k = trunc(INVLN2 * x + (neg ? -0.5 : 0.5));
        hi = x - k * LN2HI;
        lo = k * LN2LO;
      }
      x = hi - lo;
    } else if (ax < 3.725290298461914e-9) return 1 + x;
    const t = x * x,
      c = x - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
    if (k === 0) return 1 - ((x * c) / (c - 2) - x);
    const y = 1 - (lo - (x * c) / (2 - c) - hi);
    if (k >= -1021) return k === 1024 ? y * 2 * two(1023) : y * two(k);
    return y * two(k + 1000) * two(-1000);
  }

  /* ---- log: e_log.c, with the exponent taken out by halving rather than by reading the bits ---- */
  const Lg1 = 6.66666666666673513e-1,
    Lg2 = 3.999999999940941908e-1,
    Lg3 = 2.857142874366239149e-1,
    Lg4 = 2.222219843214978396e-1,
    Lg5 = 1.818357216161805012e-1,
    Lg6 = 1.531383769920937332e-1,
    Lg7 = 1.479819860511658591e-1,
    LN2_HI = 6.9314718036912381649e-1,
    LN2_LO = 1.90821492927058770002e-10;
  function log(x) {
    x = +x;
    if (x !== x || x < 0) return NaN;
    if (x === 0) return -Infinity;
    if (x === Infinity) return x;
    let k = 0;
    if (x < 2.2250738585072014e-308) {
      x *= 18014398509481984;
      k -= 54;
    } // subnormal: times 2^54
    while (x >= 18446744073709551616) {
      x /= 18446744073709551616;
      k += 64;
    } // whole powers of two, exactly
    while (x >= 2) {
      x /= 2;
      k++;
    }
    while (x < 5.421010862427522e-20) {
      x *= 18446744073709551616;
      k -= 64;
    }
    while (x < 1) {
      x *= 2;
      k--;
    }
    // now 1 <= x < 2; fdlibm keeps f in [sqrt(2)/2, sqrt(2)) - 1
    if (x > 1.4142135623730951) {
      x /= 2;
      k += 1;
    }
    const f = x - 1;
    if (f === 0) return k === 0 ? 0 : k * LN2_HI + k * LN2_LO;
    const s = f / (2 + f),
      z = s * s,
      w = z * z,
      t1 = w * (Lg2 + w * (Lg4 + w * Lg6)),
      t2 = z * (Lg1 + w * (Lg3 + w * (Lg5 + w * Lg7))),
      R = t2 + t1,
      hfsq = 0.5 * f * f;
    return k * LN2_HI - (hfsq - (s * (hfsq + R) + k * LN2_LO) - f);
  }

  /* ---- pow: exact by multiplying for whole powers, else exp(y log x). Good to a few ulp, the same everywhere ---- */
  function pow(x, y) {
    x = +x;
    y = +y;
    if (y === 0) return 1;
    if (x !== x || y !== y) return NaN;
    if (y === 1) return x;
    if (y === 2) return x * x;
    if (y === 0.5 && x >= 0 && x !== Infinity) return sqrt(x);
    if (y === trunc(y) && abs(y) <= 64) {
      let n = abs(y),
        b = x,
        r = 1;
      while (n) {
        if (n & 1) r *= b;
        n = trunc(n / 2);
        if (n) b *= b;
      }
      return y < 0 ? 1 / r : r;
    }
    if (x === 0 || x === Infinity || x === -Infinity || x < 0) return N.pow(x, y); // edge cases only: exactly specified
    return exp(y * log(x));
  }

  /* ---- hypot: scaled only where the squares would overflow or underflow ---- */
  function hypot2(a, b) {
    a = abs(a);
    b = abs(b);
    if (a === Infinity || b === Infinity) return Infinity;
    if (a !== a || b !== b) return NaN;
    const m = a > b ? a : b;
    if (m === 0) return 0;
    if (m < 1e150 && m > 1e-150) return sqrt(a * a + b * b);
    a /= m;
    b /= m;
    return sqrt(a * a + b * b) * m;
  }
  function hypot(...v) {
    if (v.length === 2) return hypot2(v[0], v[1]);
    let m = 0,
      nan = false;
    for (let i = 0; i < v.length; i++) {
      const a = abs(+v[i]);
      if (a === Infinity) return Infinity;
      if (a !== a) nan = true;
      else if (a > m) m = a;
    }
    if (nan) return NaN;
    if (m === 0) return 0;
    let s = 0;
    for (let i = 0; i < v.length; i++) {
      const a = abs(+v[i]) / m;
      s += a * a;
    }
    return sqrt(s) * m;
  }

  /* A shuffle by the world's own dice that asks them the same number of times everywhere (Fisher and Yates), for the
     sorts by `rnd() - .5` that were here: how often a sort calls its comparer is the engine's business. */
  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = N.floor(rnd() * (i + 1)),
        t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  const math = Object.freeze(Object.assign(Object.create(N), { sin, cos, atan, atan2, exp, log, pow, hypot }));
  return { math, shuffle, sin, cos, atan, atan2, exp, log, pow, hypot };
});
