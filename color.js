/*
 * WarnaKu color engine — pure, deterministic, no randomness, no network.
 * Works in the browser (window.WarnaColor) and in Node (module.exports)
 * so the exact same code that scores outfits in the page is unit-tested.
 *
 * Color-vision-deficiency simulation uses the Machado, Oliveira & Fernandes
 * (2009) matrices at severity 1.0, applied to sRGB channel values.
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.WarnaColor = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- basic conversions ---------- */

  function hexToRgb(hex) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    var n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex(rgb) {
    function p(v) {
      var s = Math.max(0, Math.min(255, Math.round(v))).toString(16);
      return s.length === 1 ? '0' + s : s;
    }
    return '#' + p(rgb.r) + p(rgb.g) + p(rgb.b);
  }

  function rgbToHsl(rgb) {
    var r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var l = (max + min) / 2, h = 0, s = 0;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return { h: h, s: s, l: l };
  }

  function hueDistance(h1, h2) {
    var d = Math.abs(h1 - h2) % 360;
    return d > 180 ? 360 - d : d;
  }

  /* ---------- WCAG luminance & contrast ---------- */

  function linearize(v) {
    var c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function relativeLuminance(rgb) {
    return 0.2126 * linearize(rgb.r) + 0.7152 * linearize(rgb.g) + 0.0722 * linearize(rgb.b);
  }

  function contrastRatio(a, b) {
    var la = relativeLuminance(a), lb = relativeLuminance(b);
    var hi = Math.max(la, lb), lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }

  /* ---------- Lab space & Delta E (CIE76) ---------- */

  function rgbToXyz(rgb) {
    var r = linearize(rgb.r), g = linearize(rgb.g), b = linearize(rgb.b);
    return {
      x: (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047,
      y: (r * 0.2126 + g * 0.7152 + b * 0.0722) / 1.0,
      z: (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883
    };
  }

  function rgbToLab(rgb) {
    var xyz = rgbToXyz(rgb);
    function f(t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; }
    var fx = f(xyz.x), fy = f(xyz.y), fz = f(xyz.z);
    return { l: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
  }

  function deltaE(lab1, lab2) {
    var dl = lab1.l - lab2.l, da = lab1.a - lab2.a, db = lab1.b - lab2.b;
    return Math.sqrt(dl * dl + da * da + db * db);
  }

  /* ---------- CVD simulation (Machado et al. 2009, severity 1.0) ---------- */

  var CVD_MATRICES = {
    protanopia: [
      [0.567, 0.433, 0.000],
      [0.558, 0.442, 0.000],
      [0.000, 0.242, 0.758]
    ],
    deuteranopia: [
      [0.625, 0.375, 0.000],
      [0.700, 0.300, 0.000],
      [0.000, 0.300, 0.700]
    ],
    tritanopia: [
      [0.950, 0.050, 0.000],
      [0.000, 0.433, 0.567],
      [0.000, 0.475, 0.525]
    ]
  };

  var CVD_LABELS = {
    protanopia: 'Protanopia (no red vision)',
    deuteranopia: 'Deuteranopia (no green vision)',
    tritanopia: 'Tritanopia (no blue vision)'
  };

  function simulate(rgb, kind) {
    var m = CVD_MATRICES[kind];
    if (!m) throw new Error('Unknown CVD kind: ' + kind);
    var r = rgb.r, g = rgb.g, b = rgb.b;
    function clamp(v) { return Math.max(0, Math.min(255, v)); }
    return {
      r: clamp(m[0][0] * r + m[0][1] * g + m[0][2] * b),
      g: clamp(m[1][0] * r + m[1][1] * g + m[1][2] * b),
      b: clamp(m[2][0] * r + m[2][1] * g + m[2][2] * b)
    };
  }

  /* ---------- deterministic Harmony & Contrast Score ----------
   * Components (each 0..100):
   *  - contrast: WCAG contrast ratio mapped linearly, ratio 1 -> 0, ratio >= 7 -> 100.
   *  - harmony:  hue distance vs classic harmony anchors (0 analogous-same,
   *              30 analogous, 120 triadic, 150 split-complementary, 180 complementary),
   *              best anchor wins with a gentle falloff. Near-neutral colors
   *              (saturation < 0.08) get a fixed 75: neutrals pair with almost anything.
   *  - cvdSafety: for each of the 3 simulations, the Lab Delta E between the two
   *              simulated colors, mapped Delta E 0 -> 0, Delta E >= 40 -> 100,
   *              averaged across the three simulations.
   * Total = 0.35*contrast + 0.30*harmony + 0.35*cvdSafety, rounded.
   */

  var HARMONY_ANCHORS = [0, 30, 120, 150, 180];

  function contrastComponent(ratio) {
    return Math.max(0, Math.min(100, ((ratio - 1) / 6) * 100));
  }

  function harmonyComponent(hslA, hslB) {
    if (Math.min(hslA.s, hslB.s) < 0.08) return 75;
    var d = hueDistance(hslA.h, hslB.h);
    var best = 0;
    for (var i = 0; i < HARMONY_ANCHORS.length; i++) {
      var s = Math.max(0, 100 - Math.abs(d - HARMONY_ANCHORS[i]) * 2.2);
      if (s > best) best = s;
    }
    return best;
  }

  function cvdSafetyComponent(rgbA, rgbB) {
    var kinds = ['protanopia', 'deuteranopia', 'tritanopia'];
    var perSim = kinds.map(function (kind) {
      var de = deltaE(rgbToLab(simulate(rgbA, kind)), rgbToLab(simulate(rgbB, kind)));
      return { kind: kind, deltaE: de, score: Math.min(100, (de / 40) * 100) };
    });
    var avg = perSim.reduce(function (sum, s) { return sum + s.score; }, 0) / perSim.length;
    return { score: avg, perSim: perSim };
  }

  function verdictFor(total) {
    if (total >= 75) return 'Great match';
    if (total >= 50) return 'Risky';
    return 'Clashes';
  }

  function scorePair(hexA, hexB) {
    var a = hexToRgb(hexA), b = hexToRgb(hexB);
    var ratio = contrastRatio(a, b);
    var contrast = contrastComponent(ratio);
    var harmony = harmonyComponent(rgbToHsl(a), rgbToHsl(b));
    var cvd = cvdSafetyComponent(a, b);
    var total = Math.round(0.35 * contrast + 0.30 * harmony + 0.35 * cvd.score);
    return {
      total: total,
      verdict: verdictFor(total),
      contrastRatio: ratio,
      components: {
        contrast: Math.round(contrast * 10) / 10,
        harmony: Math.round(harmony * 10) / 10,
        cvdSafety: Math.round(cvd.score * 10) / 10
      },
      perSim: cvd.perSim.map(function (s) {
        return { kind: s.kind, deltaE: Math.round(s.deltaE * 10) / 10, score: Math.round(s.score * 10) / 10 };
      })
    };
  }

  /* ---------- plain-language explanations (screen-reader friendly) ---------- */

  function explainScore(result, nameA, nameB) {
    var lines = [];
    var r = result.contrastRatio;
    if (r >= 7) {
      lines.push('Contrast is very strong (' + r.toFixed(1) + ' to 1): ' + nameA + ' and ' + nameB +
        ' are easy to tell apart by lightness alone, even in dim light.');
    } else if (r >= 4.5) {
      lines.push('Contrast is good (' + r.toFixed(1) + ' to 1): the two pieces differ clearly in lightness.');
    } else if (r >= 3) {
      lines.push('Contrast is moderate (' + r.toFixed(1) + ' to 1): the pieces differ in lightness, but not by much.');
    } else {
      lines.push('Contrast is weak (' + r.toFixed(1) + ' to 1): the two pieces are close in lightness, so the outfit can look flat.');
    }

    if (result.components.harmony >= 80) {
      lines.push('Color harmony is strong: the hues sit in a classic pleasing relationship on the color wheel.');
    } else if (result.components.harmony >= 50) {
      lines.push('Color harmony is fair: the hues neither clash nor form a classic pairing.');
    } else {
      lines.push('Color harmony is weak: the hues sit in an awkward in-between zone on the color wheel.');
    }

    var worst = result.perSim.reduce(function (w, s) { return s.deltaE < w.deltaE ? s : w; }, result.perSim[0]);
    if (result.components.cvdSafety >= 70) {
      lines.push('Color-vision safety is high: under all three simulated deficiencies the two colors stay clearly distinct.');
    } else if (result.components.cvdSafety >= 40) {
      lines.push('Color-vision safety is medium: under ' + CVD_LABELS[worst.kind].split(' (')[0].toLowerCase() +
        ' the colors move closer together (difference ' + worst.deltaE.toFixed(1) + '), but remain distinguishable.');
    } else {
      lines.push('Color-vision safety is low: under ' + CVD_LABELS[worst.kind].split(' (')[0].toLowerCase() +
        ' the two colors nearly merge (difference only ' + worst.deltaE.toFixed(1) + '), so the top and bottom can look like one piece.');
    }
    return lines;
  }

  /* ---------- clash-free recommendations ----------
   * Rank palette partners for a fixed top color by CVD-safety + harmony,
   * tie-broken by total score, then palette order. Fully deterministic.
   */
  function recommendPartners(topHex, palette, count) {
    var scored = [];
    for (var i = 0; i < palette.length; i++) {
      if (palette[i].hex.toLowerCase() === String(topHex).toLowerCase()) continue;
      var res = scorePair(topHex, palette[i].hex);
      scored.push({
        color: palette[i],
        result: res,
        rank: 0.5 * res.components.cvdSafety + 0.5 * res.components.harmony,
        index: i
      });
    }
    scored.sort(function (x, y) {
      if (y.rank !== x.rank) return y.rank - x.rank;
      if (y.result.total !== x.result.total) return y.result.total - x.result.total;
      return x.index - y.index;
    });
    return scored.slice(0, count || 3);
  }

  return {
    hexToRgb: hexToRgb,
    rgbToHex: rgbToHex,
    rgbToHsl: rgbToHsl,
    hueDistance: hueDistance,
    relativeLuminance: relativeLuminance,
    contrastRatio: contrastRatio,
    rgbToLab: rgbToLab,
    deltaE: deltaE,
    simulate: simulate,
    CVD_LABELS: CVD_LABELS,
    scorePair: scorePair,
    explainScore: explainScore,
    recommendPartners: recommendPartners,
    verdictFor: verdictFor
  };
});
