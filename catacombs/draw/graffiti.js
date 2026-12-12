/* What people have written and painted down there, drawn once into one picture
   the walls and floors read from. Every pixel of it is one pixel of the world
   (29 mm), so it sits on the same grid as the stone. Nothing is copied from a
   real wall: the names are made up, and the street plaques name real streets
   because the real quarry inspectors cut real street names into the rock.

   The top half is writing on walls: 336 strips, 128 x 12 pixels, in groups by
   who wrote them (see GROUPS). Most are made up here from syllables, words,
   years and spray colours, so no two walls say quite the same thing (Ric,
   2026-11-30: "I don't want anything to really feel like the same thing"),
   and the picture recolours each one again where it is painted. The bottom
   half is 32 pictures on floors, 128 x 128. */
(function (root) {
  "use strict";
  const W = 1024,
    H = 1024,
    TW = 128,
    TH = 12,
    COLS = 8,
    PICS = 32;
  /* [first, how many] of the strips each kind of level writes. `people` are recoloured where they are painted */
  const GROUPS = { cata: [0, 220], plaque: [220, 40], wet: [260, 24], war: [284, 26], wrong: [310, 26], people: 220 };
  const HAND = [
    // the people who come down here for the night
    ["KATA", "bubble", "#e8e2d0", "#c0392b"],
    ["SOMBRE", "bubble", "#1a1a1a", "#e9c46a"],
    ["LES TAUPES", "tag", "#d62828"],
    ["ZAZOU", "bubble", "#f1faee", "#3a86ff"],
    ["→ LA PLAGE", "plain", "#f1e9d2"],
    ["NE PAS DESCENDRE", "plain", "#1c1c1c"],
    ["ICI 1987", "tag", "#2a9d8f"],
    ["MAMIE ROSE", "tag", "#e76f51"],
    ["♥ L+M ♥", "tag", "#d62828"],
    ["ORPHÉE", "bubble", "#fdf0d5", "#6a040f"],
    ["NUIT 23/06", "plain", "#f4f1de"],
    ["LES RATS", "tag", "#111111"],
    ["Ⓐ", "tag", "#111111"],
    ["→ SALLE Z", "plain", "#e9c46a"],
    ["ÇA PUE", "tag", "#7b2cbf"],
    ["FAKIR", "bubble", "#ffbe0b", "#3d405b"],
    ["NOX", "bubble", "#e0e1dd", "#0d1b2a"],
    ["→ SORTIE", "plain", "#f1e9d2"],
    ["MERCI LES GARS", "plain", "#e63946"],
    ["1995", "tag", "#f4a261"],
    ["BRANLOU", "tag", "#264653"],
    ["CATAFLIC = 0", "plain", "#e63946"],
    ["☺", "tag", "#ffd60a"],
    ["VIVE LA CATA", "tag", "#06d6a0"],
    ["ROUTE 66 →", "plain", "#e9d8a6"],
    ["LUNE", "bubble", "#caf0f8", "#03045e"],
    ["PAS DE FEU", "plain", "#ffffff"],
    ["ON EST BIEN", "tag", "#ff006e"],
    // the inspectors of the quarries cut the street above into the rock, and the year
    ["RUE ST JACQUES", "plaque"],
    ["RUE D'ENFER", "plaque"],
    ["R. DE LA TOMBE ISSOIRE", "plaque"],
    ["BD ST MICHEL 1809", "plaque"],
    ["RUE HALLÉ 1859", "plaque"],
    ["Gq 1777", "plaque"],
    ["RUE DAREAU", "plaque"],
    ["AV. DU MAINE 1842", "plaque"],
    // the flood of 1910 rose into the quarries, and somebody marked it
    ["CRUE 1910 ———", "plain", "#f1faee"],
    ["EAU", "plain", "#e9f5db"],
    ["DANGER", "stencil", "#d62828"],
    ["NIVEAU 1955", "plain", "#e0e1dd"],
    ["NE PAS BOIRE", "plain", "#ffb703"],
    ["PUITS", "plaque"],
    ["IL FAIT FROID", "tag", "#8ecae6"],
    ["≈≈≈", "plain", "#a8dadc"],
    // the shelters of the war
    ["ABRI", "stencil", "#f1faee"],
    ["SORTIE →", "stencil", "#f1faee"],
    ["RAUCHEN VERBOTEN", "stencil", "#e9edc9"],
    ["NOTAUSGANG →", "stencil", "#fefae0"],
    ["DÉFENSE DE FUMER", "stencil", "#e9edc9"],
    ["LUFTSCHUTZRAUM", "stencil", "#fefae0"],
    ["← 12", "stencil", "#ffd166"],
    ["1944", "plain", "#f1faee"],
    ["GAZ", "stencil", "#ffd166"],
    ["SECTEUR 4", "stencil", "#e9edc9"],
    // and at the bottom, nobody knows
    ["ICI", "plain", "#e9e4d4"],
    ["TU ES DÉJÀ VENU", "plain", "#e9e4d4"],
    ["COMPTE TES PAS", "plain", "#8a1c1c"],
    ["IL N'Y A PAS DE FOND", "plain", "#e9e4d4"],
    ["REVIENS", "plain", "#8a1c1c"],
    ["|||| |||| |||| ||", "plain", "#e9e4d4"],
    ["✋", "tag", "#8a1c1c"],
    ["NE TE RETOURNE PAS", "plain", "#e9e4d4"],
    ["◉", "tag", "#e9e4d4"],
    ["ENCORE", "plain", "#e9e4d4"]
  ];
  const h = (a, b) => {
    let n = (a * 374761393 + b * 668265263) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  /* ---- making up the rest ---- */
  const SYL = [
    "ka",
    "ta",
    "zo",
    "ri",
    "mu",
    "no",
    "lu",
    "pa",
    "ki",
    "se",
    "ra",
    "to",
    "be",
    "li",
    "vo",
    "ne",
    "gu",
    "fa",
    "do",
    "sha",
    "ko",
    "mi",
    "rax",
    "tek",
    "zul",
    "nox",
    "pi",
    "ze",
    "or",
    "an",
    "ul",
    "ix",
    "ga",
    "bo",
    "fe",
    "ju",
    "ly",
    "ston",
    "mor",
    "vik"
  ];
  const PLACES = [
    "LA PLAGE",
    "SALLE Z",
    "LE BUNKER",
    "LA CHAPELLE",
    "LE CHÂTEAU",
    "LES PUITS",
    "LA CROIX",
    "SORTIE",
    "LE TRAIN",
    "L'OSSUAIRE",
    "LE CINÉMA",
    "LA SOURCE",
    "MONTSOURIS",
    "LE BAR",
    "LA CAVE",
    "LE LABO",
    "VAL DE GRÂCE",
    "LE GRAND RÉSEAU"
  ];
  const SAY = [
    "JE SUIS PASSÉ",
    "ON REVIENDRA",
    "PAS DE LUMIÈRE",
    "BIENVENUE",
    "À GAUCHE",
    "TOUT DROIT",
    "ICI REPOSE",
    "LIBERTÉ",
    "NO FUTURE",
    "LA NUIT EST À NOUS",
    "RESTEZ GROUPÉS",
    "CHUT",
    "ATTENTION PUITS",
    "PARIS SOUS PARIS",
    "LES FANTÔMES",
    "DORMIR ICI",
    "FÊTE",
    "PERDU",
    "QUI EST LÀ",
    "PAS PAR LÀ",
    "BONNE CHANCE",
    "IL Y A QUELQU'UN",
    "PLUS BAS",
    "J'AI FAIM",
    "4H DU MAT",
    "RAMÈNE TES DÉCHETS",
    "CATA = LIBRE",
    "SOUS LA VILLE",
    "FRAGILE",
    "ÉBOULEMENT",
    "HELLO",
    "NE PAS TOUCHER",
    "VIVE LES TAUPES",
    "TROP LOIN",
    "ON S'EST PERDUS",
    "TOI AUSSI",
    "ÉTEINS TA LAMPE",
    "ÉCOUTE"
  ];
  const INK = [
    "#d62828",
    "#f77f00",
    "#fcbf49",
    "#eae2b7",
    "#e63946",
    "#f1faee",
    "#a8dadc",
    "#457b9d",
    "#3a86ff",
    "#8338ec",
    "#ff006e",
    "#fb5607",
    "#ffbe0b",
    "#06d6a0",
    "#118ab2",
    "#ef476f",
    "#111111",
    "#2b2d42",
    "#8d99ae",
    "#edf2f4",
    "#9ef01a",
    "#70e000",
    "#ff70a6",
    "#ff9770",
    "#70d6ff",
    "#e9ff70",
    "#c1121f",
    "#669bbc",
    "#fdf0d5",
    "#7400b8"
  ];
  const STREETS = [
    "RUE ST JACQUES",
    "RUE D'ENFER",
    "R. DE LA TOMBE ISSOIRE",
    "BD ST MICHEL",
    "RUE HALLÉ",
    "RUE DAREAU",
    "AV. DU MAINE",
    "R. DENFERT ROCHEREAU",
    "RUE D'ALÉSIA",
    "RUE DE LA SANTÉ",
    "BD ARAGO",
    "R. DU FG ST JACQUES",
    "RUE BOISSONADE",
    "RUE CASSINI",
    "RUE MÉCHAIN",
    "AV. DE L'OBSERVATOIRE",
    "RUE ST GOTHARD",
    "RUE DE LA GLACIÈRE",
    "RUE BROCA",
    "RUE MOUFFETARD",
    "RUE DE VAUGIRARD",
    "R. NOTRE DAME DES CHAMPS",
    "BD DU MONTPARNASSE",
    "R. CAMPAGNE PREMIÈRE",
    "RUE DAGUERRE",
    "RUE FROIDEVAUX"
  ];
  const WAR = [
    "ABRI 50 PERSONNES",
    "VERS SORTIE →",
    "MASQUES",
    "LUFTSCHUTZ",
    "AUSGANG →",
    "NICHT RAUCHEN",
    "RUHE",
    "PC",
    "FFI 1944",
    "→ 7",
    "← 3",
    "SALLE 9",
    "SILENCE",
    "ABRI",
    "RÉSERVÉ",
    "EAU →",
    "ÉCLAIRAGE",
    "TÉLÉPHONE",
    "COULOIR B",
    "DÉFENSE PASSIVE",
    "1943",
    "LIBÉRATION",
    "KEIN ZUTRITT",
    "VENTILATION",
    "INTERDIT",
    "ALARME"
  ];
  const WET = [
    "CRUE 1910",
    "NIVEAU 1924",
    "EAU POTABLE ?",
    "GLISSANT",
    "POMPE",
    "NE PAS BOIRE",
    "≈ ≈ ≈",
    "SOURCE",
    "1955",
    "PROFOND",
    "BOTTES !",
    "MARÉE BASSE",
    "NAGE",
    "LAC"
  ];
  const ODD = [
    "ICI",
    "ENCORE ICI",
    "TU ES DÉJÀ VENU",
    "COMPTE TES PAS",
    "IL N'Y A PAS DE FOND",
    "REVIENS",
    "|||| |||| ||||",
    "NE TE RETOURNE PAS",
    "ENCORE",
    "C'EST TOI ?",
    "TU AS OUBLIÉ",
    "IL DORT",
    "QUI A ÉCRIT ÇA",
    "ON T'ATTENDAIT",
    "PLUS BAS PLUS BAS",
    "ÉTEINS",
    "◉ ◉",
    "✋ ✋ ✋",
    "MÊME ENDROIT",
    "1859 1859 1859",
    "TU ES EN RETARD",
    "RIEN",
    "TOUT VA BIEN",
    "AU REVOIR",
    "BONJOUR",
    "TROP TARD"
  ];
  const STYLE = ["bubble", "bubble", "tag", "tag", "tag", "plain", "plain", "wide", "outline", "stencil"];
  function makeUp() {
    const o = HAND.slice(0, 28),
      r = (n, k) => h(n * 7 + 1, k * 13 + 5),
      pick = (a, n, k) => a[Math.floor(r(n, k) * a.length)];
    for (let n = 0; o.length < 220; n++) {
      const name = () => {
        let t = "";
        const k = 2 + Math.floor(r(n, 1) * 2);
        for (let i = 0; i < k; i++) t += pick(SYL, n, 10 + i);
        return t.toUpperCase();
      };
      const yr = 1962 + Math.floor(r(n, 2) * 64),
        t = r(n, 3),
        nm = name();
      let text =
        t < 0.26
          ? nm
          : t < 0.36
            ? nm + " " + yr
            : t < 0.43
              ? "LES " + nm + "S"
              : t < 0.49
                ? nm + " CREW"
                : t < 0.58
                  ? "→ " + pick(PLACES, n, 4)
                  : t < 0.76
                    ? pick(SAY, n, 5)
                    : t < 0.82
                      ? nm[0] + " ♥ " + pick(SYL, n, 6).toUpperCase()[0]
                      : t < 0.88
                        ? nm + " ÉTAIT LÀ"
                        : t < 0.92
                          ? yr + "-" + (yr + 1 + Math.floor(r(n, 7) * 30))
                          : t < 0.96
                            ? pick(["☺", "Ⓐ", "◉", "✋", "♥ ♥", "☺ ☺ ☺"], n, 8)
                            : nm + " " + pick(PLACES, n, 9);
      let style = pick(STYLE, n, 11);
      const len = text.length;
      if ((style === "wide" && len > 13) || (style === "bubble" && len > 20) || (style === "outline" && len > 20))
        style = len > 28 ? "plain" : "tag";
      if (len > 29) text = text.slice(0, 29);
      const ink = pick(INK, n, 12);
      let fill = pick(INK, n, 13);
      if (fill === ink) fill = "#f1faee";
      o.push([text, style, ink, fill]);
    }
    for (let n = 0; n < 40; n++)
      o.push([
        STREETS[n % STREETS.length] +
          (n >= STREETS.length || h(n, 3) < 0.5 ? " " + (1777 + Math.floor(h(n, 4) * 100)) : ""),
        "plaque"
      ]);
    for (let n = 0; n < 24; n++)
      o.push([
        WET[n % WET.length],
        n % 5 === 4 ? "plaque" : n % 3 ? "plain" : "stencil",
        ["#f1faee", "#a8dadc", "#ffb703", "#d62828", "#e9f5db"][n % 5]
      ]);
    for (let n = 0; n < 26; n++)
      o.push([
        WAR[n],
        n % 4 === 3 ? "plain" : "stencil",
        ["#f1faee", "#e9edc9", "#fefae0", "#ffd166", "#d62828"][n % 5]
      ]);
    for (let n = 0; n < 26; n++) o.push([ODD[n], n % 7 === 6 ? "tag" : "plain", n % 3 === 1 ? "#8a1c1c" : "#e9e4d4"]);
    return o;
  }
  const STRIPS = makeUp();

  /* Letters five pixels high, because seen from above only the top 20 cm or so
     of a wall shows, and writing has to fit in that. Three wide, and five for a
     few signs. */
  const FONT = {
    A: "010101111101101",
    B: "110101110101110",
    C: "011100100100011",
    D: "110101101101110",
    E: "111100110100111",
    F: "111100110100100",
    G: "011100101101011",
    H: "101101111101101",
    I: "111010010010111",
    J: "001001001101010",
    K: "101101110101101",
    L: "100100100100111",
    M: "101111111101101",
    N: "110101101101101",
    O: "010101101101010",
    P: "110101110100100",
    Q: "010101101110011",
    R: "110101110101101",
    S: "011100010001110",
    T: "111010010010010",
    U: "101101101101111",
    V: "101101101101010",
    W: "101101111111101",
    X: "101101010101101",
    Y: "101101010010010",
    Z: "111001010100111",
    0: "111101101101111",
    1: "010110010010111",
    2: "110001010100111",
    3: "110001010001110",
    4: "101101111001001",
    5: "111100110001110",
    6: "011100111101111",
    7: "111001010010010",
    8: "111101111101111",
    9: "111101111001110",
    "'": "010010000000000",
    ".": "000000000000010",
    "/": "001001010100100",
    "=": "000111000111000",
    "+": "000010111010000",
    "-": "000000111000000",
    "—": "000000111000000",
    "|": "010010010010010",
    ":": "000010000010000",
    " ": "000000000000000",
    "→": "0010000010111110001000100",
    "←": "0010001000111110100000100",
    "♥": "0101011111111110111000100",
    "≈": "0100110110000000100110110",
    "☺": "0111010101111111000101110",
    "◉": "0111010001101011000101110",
    "✋": "1010110101111111111101110",
    "Ⓐ": "0111010101111111010101110"
  };
  const plain = c => ({ É: "E", È: "E", Ê: "E", À: "A", Â: "A", Ç: "C", Ù: "U", Ô: "O", Î: "I" })[c] || c;
  /* The text as a grid of on and off, `gap` pixels between letters. */
  function word(text, gap = 1) {
    const cols = [];
    for (const ch of [...text.toUpperCase()].map(plain)) {
      const g = FONT[ch] || FONT[" "],
        w = g.length / 5;
      for (let x = 0; x < w; x++) {
        const c = [];
        for (let y = 0; y < 5; y++) c.push(g[y * w + x] === "1");
        cols.push(c);
      }
      for (let k = 0; k < gap; k++) cols.push([0, 0, 0, 0, 0]);
    }
    return { w: cols.length, at: (x, y) => x >= 0 && y >= 0 && y < 5 && x < cols.length && !!cols[x][y] };
  }
  function strip(ctx, n, [text, style, ink, fill]) {
    const ox = (n % COLS) * TW,
      oy = Math.floor(n / COLS) * TH,
      put = (x, y, c) => {
        if (x >= 0 && y >= 0 && x < TW && y < TH) {
          ctx.fillStyle = c;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      };
    if (style === "plaque") {
      // a cut stone plate, pale, with the letters cut dark into it
      const g = word(text),
        bw = Math.min(TW - 4, g.w + 5),
        x0 = 2;
      for (let y = 0; y < 9; y++)
        for (let x = 0; x < bw; x++)
          put(
            x0 + x,
            y,
            y === 0 || x === 0
              ? "#ddd3ba"
              : y === 8 || x === bw - 1
                ? "#6f6552"
                : h(x, y + n) < 0.12
                  ? "#b9ae94"
                  : "#c8bea4"
          );
      for (let y = 0; y < 5; y++)
        for (let x = 0; x < g.w; x++) if (g.at(x, y) && x0 + 3 + x < x0 + bw - 1) put(x0 + 3 + x, y + 2, "#2b2620");
      return;
    }
    const big = style === "bubble" || style === "outline",
      wide = style === "wide",
      g = word(text, big ? 2 : 1),
      lean = style === "tag" ? 0.5 : 0,
      y0 = 2;
    const at = (x, y) => g.at(wide ? Math.floor(x / 2) : Math.round(x + (y - 2) * lean), y);
    for (let y = -1; y < 7; y++)
      for (let x = -1; x < Math.min(TW - 4, g.w * (wide ? 2 : 1) + 3); x++) {
        const inside = at(x, y);
        if (big) {
          let near = false;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (at(x + dx, y + dy)) near = true;
          if (inside) {
            if (style === "bubble") put(x + 3, y + y0, fill);
          } else if (near) put(x + 3, y + y0, ink);
        } else if (inside && (style !== "stencil" || y !== 2)) put(x + 3, y + y0, ink);
      }
    // paint runs where it was laid on thick
    if (style !== "stencil")
      for (let k = 0; k < 5; k++) {
        const x = Math.floor(h(n, k) * Math.max(4, g.w));
        if (at(x, 4) && h(n, k + 9) < 0.7)
          for (let d = 1; d < 2 + h(n, k + 5) * 3 && 4 + y0 + d < TH; d++)
            put(x + 3, 4 + y0 + d + (big ? 1 : 0), style === "bubble" ? fill : ink);
      }
  }
  /* The pictures on floors, each drawn at full size and made into hard pixels. */
  function picture(ctx, d) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d");
    x.translate(64, 64);
    x.lineCap = x.lineJoin = "round";
    const line = (w, col) => {
      x.lineWidth = w;
      x.strokeStyle = col;
      x.stroke();
    };
    if (d === 0) {
      // an eye, as big as a door, painted where you would stand
      x.beginPath();
      x.moveTo(-58, 0);
      x.quadraticCurveTo(0, -46, 58, 0);
      x.quadraticCurveTo(0, 46, -58, 0);
      x.fillStyle = "#efe8d8";
      x.fill();
      line(5, "#141414");
      x.beginPath();
      x.arc(0, 0, 21, 0, 7);
      x.fillStyle = "#2a6f97";
      x.fill();
      x.beginPath();
      x.arc(0, 0, 10, 0, 7);
      x.fillStyle = "#0b0b0b";
      x.fill();
      x.beginPath();
      x.arc(-6, -7, 4, 0, 7);
      x.fillStyle = "#fff";
      x.fill();
      for (let k = -4; k <= 4; k++) {
        x.beginPath();
        x.moveTo(k * 12, -30 + Math.abs(k) * 3);
        x.lineTo(k * 15, -48 + Math.abs(k) * 4);
        line(3, "#141414");
      }
    } else if (d === 1) {
      // a spiral in white
      x.beginPath();
      for (let a = 0; a < 30; a += 0.08) {
        const r = a * 1.95;
        a ? x.lineTo(Math.cos(a) * r, Math.sin(a) * r) : x.moveTo(0, 0);
      }
      line(5, "#f0ebe0");
    } else if (d === 2) {
      // a sun with a face
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8;
        x.beginPath();
        x.moveTo(Math.cos(a) * 34, Math.sin(a) * 34);
        x.lineTo(Math.cos(a + 0.1) * 58, Math.sin(a + 0.1) * 58);
        line(k % 2 ? 4 : 7, "#f4a300");
      }
      x.beginPath();
      x.arc(0, 0, 32, 0, 7);
      x.fillStyle = "#ffcf33";
      x.fill();
      line(3, "#8a4b00");
      for (const s of [-1, 1]) {
        x.beginPath();
        x.arc(s * 11, -6, 4, 0, 7);
        x.fillStyle = "#3a1d00";
        x.fill();
      }
      x.beginPath();
      x.arc(0, 6, 13, 0.3, Math.PI - 0.3);
      line(3, "#3a1d00");
    } else if (d === 3) {
      // somebody drew round somebody, in chalk
      x.beginPath();
      x.arc(0, -40, 12, 0, 7);
      x.moveTo(-14, -26);
      x.lineTo(-40, -10);
      x.lineTo(-48, 14);
      x.moveTo(14, -26);
      x.lineTo(30, -6);
      x.lineTo(52, -12);
      x.moveTo(-12, -28);
      x.lineTo(-12, 16);
      x.lineTo(-24, 58);
      x.moveTo(12, -28);
      x.lineTo(12, 16);
      x.lineTo(30, 54);
      x.moveTo(-12, 16);
      x.lineTo(12, 16);
      line(3, "#e8e6df");
    } else if (d === 4) {
      // hopscotch, in chalk, and the numbers go the wrong way
      const box = (a, b, n) => {
        x.strokeStyle = "#ecebe4";
        x.lineWidth = 2.5;
        x.strokeRect(a, b, 22, 22);
        x.fillStyle = "#ecebe4";
        x.font = "bold 13px Georgia";
        x.textAlign = "center";
        x.textBaseline = "middle";
        x.fillText(n, a + 11, b + 12);
      };
      box(-11, 36, 1);
      box(-11, 14, 2);
      box(-22, -8, 3);
      box(0, -8, 4);
      box(-11, -30, 5);
      box(-22, -52, 6);
      box(0, -52, 7);
      x.beginPath();
      x.arc(0, -60, 9, Math.PI, 0);
      line(2.5, "#ecebe4");
    } else if (d === 5) {
      // a compass rose, cut into the floor by the quarrymen
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4,
          r = k % 2 ? 34 : 56;
        x.beginPath();
        x.moveTo(0, 0);
        x.lineTo(Math.cos(a - 0.2) * 12, Math.sin(a - 0.2) * 12);
        x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        x.closePath();
        x.fillStyle = k % 2 ? "#6b5d48" : "#2d261e";
        x.fill();
      }
      x.beginPath();
      x.arc(0, 0, 44, 0, 7);
      line(2, "#2d261e");
      x.fillStyle = "#2d261e";
      x.font = "bold 14px Georgia";
      x.textAlign = "center";
      x.fillText("N", 0, -50 + 4);
    } else if (d === 6) {
      // a sea painted on the floor of a room as dry as bone
      for (let r = 0; r < 6; r++) {
        x.beginPath();
        for (let k = -64; k <= 64; k += 2) {
          const y = -50 + r * 20 + Math.sin(k * 0.09 + r) * 7;
          k === -64 ? x.moveTo(k, y) : x.lineTo(k, y);
        }
        line(9, ["#0b3d61", "#155e8a", "#2a7fb0", "#155e8a", "#0b3d61", "#2a7fb0"][r]);
      }
      for (let k = 0; k < 7; k++) {
        x.beginPath();
        x.arc(-48 + k * 16, -44 + (k % 3) * 34, 7, Math.PI, 2 * Math.PI);
        line(3, "#f2f5f7");
      }
    } else if (d >= 8) {
      // made up, from what people paint and chalk on floors
      const r = k => h(d * 31 + 7, k),
        col = k => INK[Math.floor(r(k) * INK.length)],
        kind = (d - 8) % 12;
      if (kind === 0) {
        x.beginPath();
        x.moveTo(-50, 8);
        x.lineTo(20, 8);
        x.lineTo(20, 26);
        x.lineTo(56, 0);
        x.lineTo(20, -26);
        x.lineTo(20, -8);
        x.lineTo(-50, -8);
        x.closePath();
        x.fillStyle = col(1);
        x.fill();
        line(3, "#141414");
      } else if (kind === 1) {
        for (let k = 0; k < 7; k++) {
          const fx = -54 + k * 17,
            fy = k % 2 ? 10 : -10;
          x.beginPath();
          x.ellipse(fx, fy, 7, 4, 0, 0, 7);
          x.fillStyle = col(2);
          x.fill();
          for (let t = 0; t < 4; t++) {
            x.beginPath();
            x.arc(fx + 8, fy - 3 + t * 2, 1.3, 0, 7);
            x.fill();
          }
        }
      } else if (kind === 2) {
        x.fillStyle = col(3);
        for (let k = 0; k < 40; k++) {
          const a = r(k + 10) * 6.28,
            rr = Math.pow(r(k + 60), 2) * 54;
          x.beginPath();
          x.arc(Math.cos(a) * rr, Math.sin(a) * rr, 2 + (1 - rr / 54) * 14 * r(k + 90), 0, 7);
          x.fill();
        }
      } else if (kind === 3) {
        const t = [["ICI", "STOP", "DORS", "NON", "OUI", "ZONE", "FIN", "MOI"][Math.floor(r(4) * 8)]][0],
          g = word(t, 1),
          s2 = Math.min(6, Math.floor(118 / g.w));
        x.fillStyle = col(5);
        for (let yy = 0; yy < 5; yy++)
          for (let xx = 0; xx < g.w; xx++)
            if (g.at(xx, yy)) x.fillRect((-g.w * s2) / 2 + xx * s2, -15 + yy * s2, s2, s2);
      } else if (kind === 4) {
        const n2 = 6 + Math.floor(r(6) * 10),
          c1 = col(7),
          c2 = col(8);
        for (let ring = 4; ring > 0; ring--)
          for (let k = 0; k < n2; k++) {
            const a = (k / n2) * 6.283 + ring * 0.3;
            x.beginPath();
            x.ellipse(Math.cos(a) * ring * 11, Math.sin(a) * ring * 11, ring * 5, ring * 2.6, a, 0, 7);
            x.fillStyle = (ring + k) % 2 ? c1 : c2;
            x.fill();
          }
      } else if (kind === 5) {
        const c1 = col(9),
          c2 = col(10);
        x.fillStyle = c1;
        x.fillRect(-56, -36, 112, 72);
        x.fillStyle = c2;
        x.fillRect(-48, -28, 96, 56);
        x.fillStyle = c1;
        for (let k = -3; k <= 3; k++) {
          x.beginPath();
          x.moveTo(k * 13, -20);
          x.lineTo(k * 13 + 6, 0);
          x.lineTo(k * 13, 20);
          x.lineTo(k * 13 - 6, 0);
          x.closePath();
          x.fill();
        }
        for (let k = -6; k <= 6; k++) {
          x.fillRect(k * 9 - 1, -40, 2, 4);
          x.fillRect(k * 9 - 1, 36, 2, 4);
        }
      } else if (kind === 6) {
        x.beginPath();
        x.arc(0, 0, 46, 0, 7);
        line(3, "#e8e6df");
        for (let k = 0; k < 9; k++) {
          const a = (k / 9) * 6.283;
          x.beginPath();
          x.moveTo(Math.cos(a) * 40, Math.sin(a) * 40);
          x.lineTo(Math.cos(a + 0.25) * 52, Math.sin(a + 0.25) * 52);
          line(3, "#e8e6df");
        }
      } else if (kind === 7) {
        x.beginPath();
        x.moveTo(-40, -40);
        x.lineTo(40, 40);
        x.moveTo(40, -40);
        x.lineTo(-40, 40);
        line(11, col(11));
      } else if (kind === 8) {
        for (let k = 5; k > 0; k--) {
          x.beginPath();
          x.arc(0, 0, k * 11, 0, 7);
          x.fillStyle = k % 2 ? col(12) : "#f1faee";
          x.fill();
        }
      } else if (kind === 9) {
        x.beginPath();
        x.arc(0, 0, 44, -1.2, 1.9);
        x.arc(14, -6, 36, 1.7, -1.0, true);
        x.closePath();
        x.fillStyle = "#f2eccb";
        x.fill();
      } else if (kind === 10) {
        x.fillStyle = col(13);
        x.beginPath();
        x.ellipse(0, 12, 26, 30, 0, 0, 7);
        x.fill();
        for (let k = 0; k < 5; k++) {
          const a = -2.6 + k * 0.5;
          x.beginPath();
          x.ellipse(Math.cos(a) * 40, 6 + Math.sin(a) * 40, 8, 16, a + 1.57, 0, 7);
          x.fill();
        }
      } else {
        x.beginPath();
        for (let k = 0; k < 4; k++) {
          x.moveTo(-50 + k * 25, -50);
          x.lineTo(-50 + k * 25, 50);
        }
        for (let k = 0; k < 4; k++) {
          x.moveTo(-50, -50 + k * 25);
          x.lineTo(50, -50 + k * 25);
        }
        line(2.5, "#ecebe4");
        for (let k = 0; k < 5; k++) {
          const cx = -37 + (k % 3) * 25 * 1.5,
            cy = -37 + Math.floor(k / 2) * 25;
          x.beginPath();
          k % 2
            ? x.arc(cx, cy, 8, 0, 7)
            : (x.moveTo(cx - 7, cy - 7), x.lineTo(cx + 7, cy + 7), x.moveTo(cx + 7, cy - 7), x.lineTo(cx - 7, cy + 7));
          line(2.5, "#ecebe4");
        }
      }
    } else if (d === 7) {
      // a hole. It is paint
      for (let r = 56; r > 0; r -= 4) {
        x.beginPath();
        x.ellipse(0, 0, r, r * 0.92, 0, 0, 7);
        const k = r / 56;
        x.fillStyle = `rgb(${(10 + 46 * k * k) | 0},${(9 + 40 * k * k) | 0},${(8 + 34 * k * k) | 0})`;
        x.fill();
      }
      x.beginPath();
      x.ellipse(0, 0, 57, 52.5, 0, 0, 7);
      line(2, "#1a1612");
    }
    const img = x.getImageData(0, 0, 128, 128),
      p = img.data;
    for (let i = 3; i < p.length; i += 4) p[i] = p[i] > 110 ? 255 : 0;
    ctx.putImageData(img, (d % COLS) * 128, 512 + Math.floor(d / COLS) * 128);
  }
  function atlas() {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const x = c.getContext("2d");
    x.imageSmoothingEnabled = false;
    STRIPS.forEach((s, n) => strip(x, n, s));
    for (let d = 0; d < PICS; d++) picture(x, d);
    return c;
  }
  root.CatacombsGraffiti = { atlas, GROUPS, W, H, TW, TH, COLS, PICS, count: STRIPS.length };
})(self);
