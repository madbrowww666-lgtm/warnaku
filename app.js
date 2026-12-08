/*
 * WarnaKu UI — all computation client-side via window.WarnaColor (color.js).
 * No network requests, no storage, no randomness.
 */
(function () {
  'use strict';
  var C = window.WarnaColor;

  var PALETTE = [
    { name: 'Midnight Black', hex: '#191919' },
    { name: 'Crisp White', hex: '#FFFFFF' },
    { name: 'Charcoal', hex: '#3C4043' },
    { name: 'Stone Gray', hex: '#9AA0A6' },
    { name: 'Deep Navy', hex: '#1F3A5F' },
    { name: 'Sky Blue', hex: '#7FB3D5' },
    { name: 'Cherry Red', hex: '#C0392B' },
    { name: 'Burgundy', hex: '#7B241C' },
    { name: 'Burnt Orange', hex: '#CA6F1E' },
    { name: 'Mustard', hex: '#D4AC0D' },
    { name: 'Butter Yellow', hex: '#F7DC6F' },
    { name: 'Forest Green', hex: '#1E8449' },
    { name: 'Olive Brown', hex: '#8B5A2B' },
    { name: 'Blush Pink', hex: '#F2B8C6' },
    { name: 'Lavender', hex: '#9B7EB8' },
    { name: 'Camel', hex: '#C19A6B' }
  ];

  var state = {
    top: { hex: '#C0392B', name: 'Cherry Red' },
    bottom: { hex: '#1F3A5F', name: 'Deep Navy' }
  };

  function $(id) { return document.getElementById(id); }

  function paletteEntry(hex) {
    for (var i = 0; i < PALETTE.length; i++) {
      if (PALETTE[i].hex.toLowerCase() === String(hex).toLowerCase()) return PALETTE[i];
    }
    return null;
  }

  /* Nearest palette name — used to describe simulated colors in words. */
  function nearestName(hex) {
    var rgb = C.hexToRgb(hex), best = null, bestD = Infinity;
    PALETTE.forEach(function (p) {
      var q = C.hexToRgb(p.hex);
      var d = Math.pow(rgb.r - q.r, 2) + Math.pow(rgb.g - q.g, 2) + Math.pow(rgb.b - q.b, 2);
      if (d < bestD) { bestD = d; best = p; }
    });
    return best.name;
  }

  function describeColor(hex) {
    var entry = paletteEntry(hex);
    return entry ? entry.name + ' (' + entry.hex + ')' : nearestName(hex) + '-ish (' + hex.toUpperCase() + ')';
  }

  /* ---------- outfit figure (flat editorial illustration) ---------- */

  function outfitSVG(topHex, bottomHex) {
    return '' +
    '<svg viewBox="0 0 200 272" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
      '<circle cx="100" cy="27" r="16" fill="#E9C39B" stroke="rgba(42,32,25,.5)" stroke-width="1.5"/>' +
      '<rect x="93" y="40" width="14" height="12" fill="#E9C39B"/>' +
      '<path d="M62 52 L33 86 L50 99 L58 84 L58 152 L142 152 L142 84 L150 99 L167 86 L138 52 Q100 66 62 52 Z" ' +
        'fill="' + topHex + '" stroke="rgba(42,32,25,.5)" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<rect x="58" y="148" width="84" height="7" fill="rgba(42,32,25,.28)"/>' +
      '<path d="M58 155 L142 155 L147 244 L114 244 L100 178 L86 244 L53 244 Z" ' +
        'fill="' + bottomHex + '" stroke="rgba(42,32,25,.5)" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<ellipse cx="69" cy="253" rx="18" ry="6.5" fill="#2A2019"/>' +
      '<ellipse cx="131" cy="253" rx="18" ry="6.5" fill="#2A2019"/>' +
    '</svg>';
  }

  /* ---------- pickers ---------- */

  function buildSwatches(containerId, groupName, slot) {
    var box = $(containerId);
    PALETTE.forEach(function (p, i) {
      var label = document.createElement('label');
      label.className = 'swatch';
      var input = document.createElement('input');
      input.type = 'radio';
      input.name = groupName;
      input.value = p.hex;
      input.checked = state[slot].hex.toLowerCase() === p.hex.toLowerCase();
      input.setAttribute('aria-label', p.name + ' ' + p.hex);
      input.addEventListener('change', function () {
        setColor(slot, p.hex, p.name);
      });
      var sw = document.createElement('span');
      sw.className = 'sw';
      sw.style.setProperty('--c', p.hex);
      sw.setAttribute('aria-hidden', 'true');
      var sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = p.name;
      label.appendChild(input);
      label.appendChild(sw);
      label.appendChild(sr);
      box.appendChild(label);
    });
  }

  function syncRadios(slot) {
    var group = slot === 'top' ? 'top-color' : 'bottom-color';
    var inputs = document.querySelectorAll('input[name="' + group + '"]');
    inputs.forEach(function (inp) {
      inp.checked = inp.value.toLowerCase() === state[slot].hex.toLowerCase();
    });
    $(slot + '-custom').value = state[slot].hex;
  }

  function setColor(slot, hex, name) {
    state[slot] = { hex: hex, name: name || ('Custom ' + hex.toUpperCase()) };
    syncRadios(slot);
    update();
  }

  /* ---------- main update ---------- */

  var SIM_KINDS = [
    { kind: null, label: 'Normal vision' },
    { kind: 'protanopia', label: 'Protanopia' },
    { kind: 'deuteranopia', label: 'Deuteranopia' },
    { kind: 'tritanopia', label: 'Tritanopia' }
  ];

  function simHex(hex, kind) {
    if (!kind) return hex;
    return C.rgbToHex(C.simulate(C.hexToRgb(hex), kind));
  }

  function update() {
    var top = state.top, bottom = state.bottom;

    $('top-name').textContent = top.name + ' (' + top.hex.toUpperCase() + ')';
    $('bottom-name').textContent = bottom.name + ' (' + bottom.hex.toUpperCase() + ')';

    var main = $('outfit-main');
    main.innerHTML = outfitSVG(top.hex, bottom.hex);
    main.setAttribute('aria-label',
      'Outfit preview: top in ' + describeColor(top.hex) + ', bottom in ' + describeColor(bottom.hex) + '.');
    $('outfit-caption').textContent =
      'Top: ' + top.name + ' · Bottom: ' + bottom.name;

    /* score */
    var res = C.scorePair(top.hex, bottom.hex);
    $('score-number').textContent = res.total;
    var verdict = $('score-verdict');
    verdict.textContent = res.verdict;
    verdict.className = 'verdict ' + (res.verdict === 'Great match' ? 'good' : res.verdict === 'Risky' ? 'warn' : 'bad');

    $('bar-contrast').style.width = res.components.contrast + '%';
    $('bar-harmony').style.width = res.components.harmony + '%';
    $('bar-cvd').style.width = res.components.cvdSafety + '%';
    $('val-contrast').textContent = Math.round(res.components.contrast) + ' / 100';
    $('val-harmony').textContent = Math.round(res.components.harmony) + ' / 100';
    $('val-cvd').textContent = Math.round(res.components.cvdSafety) + ' / 100';

    var lines = C.explainScore(res, top.name, bottom.name);
    var ul = $('explain-list');
    ul.innerHTML = '';
    lines.forEach(function (line) {
      var li = document.createElement('li');
      li.textContent = line;
      ul.appendChild(li);
    });

    $('live-summary').textContent =
      'Score ' + res.total + ' out of 100. Verdict: ' + res.verdict + '. ' +
      top.name + ' top with ' + bottom.name + ' bottom. ' +
      'Lightness contrast ' + Math.round(res.components.contrast) + ', ' +
      'hue harmony ' + Math.round(res.components.harmony) + ', ' +
      'color-vision safety ' + Math.round(res.components.cvdSafety) + '. ' +
      lines.join(' ');

    /* simulation strip */
    var strip = $('sim-strip');
    strip.innerHTML = '';
    SIM_KINDS.forEach(function (s) {
      var tHex = simHex(top.hex, s.kind), bHex = simHex(bottom.hex, s.kind);
      var fig = document.createElement('figure');
      fig.className = 'sim-fig';
      var caption;
      if (!s.kind) {
        caption = '<strong>Normal vision</strong> Top ' + top.name + ', bottom ' + bottom.name + '.';
      } else {
        caption = '<strong>' + s.label + '</strong> Top appears ' + nearestName(tHex) +
          ', bottom appears ' + nearestName(bHex) + '.';
      }
      fig.innerHTML = outfitSVG(tHex, bHex) +
        '<figcaption>' + caption + '</figcaption>';
      strip.appendChild(fig);
    });

    /* recommendations */
    var recs = C.recommendPartners(top.hex, PALETTE, 3);
    var list = $('rec-list');
    list.innerHTML = '';
    recs.forEach(function (r) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rec-btn';
      btn.setAttribute('aria-label',
        'Apply ' + r.color.name + ' as the bottom color. It scores ' + r.result.total +
        ' out of 100 with your ' + top.name + ' top.');
      btn.innerHTML =
        '<span class="rec-sw" style="--c:' + r.color.hex + '" aria-hidden="true"></span>' +
        '<span>' + r.color.name + '</span>' +
        '<span class="rec-score">scores ' + r.result.total + ' / 100</span>';
      btn.addEventListener('click', function () { setColor('bottom', r.color.hex, r.color.name); });
      list.appendChild(btn);
    });
  }

  /* ---------- photo mode ---------- */

  var PW = 360, PH = 270;
  var source = document.createElement('canvas');
  source.width = PW; source.height = PH;
  var sctx = source.getContext('2d', { willReadFrequently: true });

  function renderPanels() {
    var img = sctx.getImageData(0, 0, PW, PH);
    var kinds = ['normal', 'protanopia', 'deuteranopia', 'tritanopia'];
    kinds.forEach(function (kind) {
      var cv = $('cv-' + kind);
      var ctx = cv.getContext('2d');
      if (kind === 'normal') {
        ctx.putImageData(img, 0, 0);
        return;
      }
      var out = new ImageData(new Uint8ClampedArray(img.data), PW, PH);
      var d = out.data;
      for (var i = 0; i < d.length; i += 4) {
        var s = C.simulate({ r: d[i], g: d[i + 1], b: d[i + 2] }, kind);
        d[i] = s.r; d[i + 1] = s.g; d[i + 2] = s.b;
      }
      ctx.putImageData(out, 0, 0);
    });
  }

  function dominantColors() {
    var img = sctx.getImageData(0, 0, PW, PH).data;
    var bins = {}, total = 0;
    for (var y = 0; y < PH; y += 3) {
      for (var x = 0; x < PW; x += 3) {
        var i = (y * PW + x) * 4;
        if (img[i + 3] < 200) continue;
        var key = (img[i] >> 5) + ',' + (img[i + 1] >> 5) + ',' + (img[i + 2] >> 5);
        if (!bins[key]) bins[key] = { r: 0, g: 0, b: 0, n: 0 };
        bins[key].r += img[i]; bins[key].g += img[i + 1]; bins[key].b += img[i + 2]; bins[key].n++;
        total++;
      }
    }
    return Object.keys(bins).map(function (k) {
      var b = bins[k];
      return {
        hex: C.rgbToHex({ r: b.r / b.n, g: b.g / b.n, b: b.b / b.n }),
        share: Math.round((b.n / total) * 100)
      };
    }).sort(function (a, b) { return b.share - a.share; }).slice(0, 3);
  }

  function showDominant() {
    var doms = dominantColors();
    var ul = $('dominant-list');
    ul.innerHTML = '';
    doms.forEach(function (d, idx) {
      var li = document.createElement('li');
      var name = nearestName(d.hex);
      li.innerHTML =
        '<span class="dom-sw" style="background:' + d.hex + '" aria-hidden="true"></span>' +
        '<span><strong>' + name + '</strong> ' + d.hex.toUpperCase() + ' · ' + d.share + '% of the photo</span>';

      var bTop = document.createElement('button');
      bTop.type = 'button';
      bTop.textContent = 'Use as top';
      bTop.setAttribute('aria-label', 'Use dominant color ' + (idx + 1) + ', ' + name + ', as the top color');
      bTop.addEventListener('click', function () { setColor('top', d.hex, name); });

      var bBot = document.createElement('button');
      bBot.type = 'button';
      bBot.textContent = 'Use as bottom';
      bBot.setAttribute('aria-label', 'Use dominant color ' + (idx + 1) + ', ' + name + ', as the bottom color');
      bBot.addEventListener('click', function () { setColor('bottom', d.hex, name); });

      li.appendChild(bTop);
      li.appendChild(bBot);
      ul.appendChild(li);
    });
    return doms;
  }

  function processPhoto(statusText, applyPair) {
    renderPanels();
    var doms = showDominant();
    if (applyPair && doms.length >= 2) {
      state.top = { hex: doms[0].hex, name: nearestName(doms[0].hex) + ' (from photo)' };
      state.bottom = { hex: doms[1].hex, name: nearestName(doms[1].hex) + ' (from photo)' };
      syncRadios('top'); syncRadios('bottom');
      update();
    }
    $('photo-status').textContent = statusText;
  }

  /* Demo garments, drawn locally on canvas (no image files needed). */
  function drawDemoA() {
    sctx.fillStyle = '#F3EDE2'; sctx.fillRect(0, 0, PW, PH);
    /* sleeves reach the frame edges so the garment dominates the reading */
    sctx.fillStyle = '#C0392B';
    sctx.fillRect(0, 74, 48, 44); sctx.fillRect(312, 74, 48, 44);
    /* body with red/green stripes */
    var stripes = ['#C0392B', '#1E8449'];
    for (var row = 0; row < 9; row++) {
      sctx.fillStyle = stripes[row % 2];
      sctx.fillRect(46, 28 + row * 26, 268, 26);
    }
    /* collar + hem */
    sctx.fillStyle = '#7B241C'; sctx.fillRect(46, 28, 268, 12); sctx.fillRect(46, 250, 268, 12);
    sctx.fillStyle = '#F3EDE2';
    sctx.beginPath(); sctx.ellipse(180, 30, 38, 12, 0, 0, Math.PI * 2); sctx.fill();
  }

  function drawDemoB() {
    sctx.fillStyle = '#EFE7D8'; sctx.fillRect(0, 0, PW, PH);
    /* sleeves + body — garment fills most of the frame */
    sctx.fillStyle = '#1F3A5F';
    sctx.fillRect(2, 78, 58, 42); sctx.fillRect(300, 78, 58, 42);
    sctx.fillRect(56, 26, 248, 232);
    /* collar */
    sctx.fillStyle = '#16293F';
    sctx.beginPath(); sctx.moveTo(142, 26); sctx.lineTo(218, 26); sctx.lineTo(180, 62); sctx.closePath(); sctx.fill();
    /* mustard pocket */
    sctx.fillStyle = '#D4AC0D'; sctx.fillRect(238, 112, 50, 44);
    sctx.strokeStyle = 'rgba(0,0,0,.35)'; sctx.strokeRect(238, 112, 50, 44);
    /* butter buttons */
    sctx.fillStyle = '#F7DC6F';
    [96, 134, 172, 210].forEach(function (y) {
      sctx.beginPath(); sctx.arc(180, y, 5, 0, Math.PI * 2); sctx.fill();
    });
  }

  function loadImageFile(file) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      /* cover-fit into 360x270 */
      var scale = Math.max(PW / img.width, PH / img.height);
      var w = img.width * scale, h = img.height * scale;
      sctx.fillStyle = '#FFFFFF'; sctx.fillRect(0, 0, PW, PH);
      sctx.drawImage(img, (PW - w) / 2, (PH - h) / 2, w, h);
      URL.revokeObjectURL(url);
      processPhoto('Photo loaded and analyzed on this device. Its two dominant colors were applied as the outfit pair above.', true);
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      $('photo-status').textContent = 'That file could not be read as an image. Please try a JPG or PNG photo.';
    };
    img.src = url;
  }

  /* ---------- share card (PNG export, drawn locally on canvas) ---------- */

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
    ctx.rect(x, y, w, h);
  }

  function drawShareCard() {
    var W = 1200, H = 630;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var top = state.top, bottom = state.bottom;
    var res = C.scorePair(top.hex, bottom.hex);

    ctx.fillStyle = '#faf5ec'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#2a2019'; ctx.lineWidth = 3; ctx.strokeRect(18, 18, W - 36, H - 36);

    ctx.fillStyle = '#a44a24';
    ctx.font = '700 25px Georgia, serif';
    ctx.fillText('W A R N A K U', 64, 84);
    ctx.fillStyle = '#2a2019';
    ctx.font = 'italic 30px Georgia, serif';
    ctx.fillText('Harmony & Contrast Score', 64, 126);

    /* pair blocks */
    function block(x, hex, label, name) {
      ctx.fillStyle = hex; rr(ctx, x, 168, 300, 168, 14); ctx.fill();
      ctx.strokeStyle = 'rgba(42,32,25,.55)'; ctx.lineWidth = 2; rr(ctx, x, 168, 300, 168, 14); ctx.stroke();
      ctx.fillStyle = '#5f5142'; ctx.font = '700 21px Georgia, serif';
      ctx.fillText(label, x, 372);
      ctx.fillStyle = '#2a2019'; ctx.font = '26px Georgia, serif';
      ctx.fillText(name, x, 406);
      ctx.fillStyle = '#5f5142'; ctx.font = '21px Georgia, serif';
      ctx.fillText(hex.toUpperCase(), x, 436);
    }
    block(64, top.hex, 'TOP', top.name);
    block(396, bottom.hex, 'BOTTOM', bottom.name);

    /* score */
    ctx.fillStyle = '#2a2019';
    ctx.font = '700 120px Georgia, serif';
    ctx.fillText(String(res.total), 792, 268);
    ctx.font = '30px Georgia, serif'; ctx.fillStyle = '#5f5142';
    ctx.fillText('/ 100', 796, 308);
    ctx.font = '700 37px Georgia, serif';
    ctx.fillStyle = res.verdict === 'Great match' ? '#1e6b34' : res.verdict === 'Risky' ? '#8a5a00' : '#9c1f1f';
    ctx.fillText(res.verdict, 796, 362);
    ctx.fillStyle = '#5f5142'; ctx.font = '21px Georgia, serif';
    ctx.fillText('Contrast ' + Math.round(res.components.contrast) +
      ' · Harmony ' + Math.round(res.components.harmony) +
      ' · Safety ' + Math.round(res.components.cvdSafety), 796, 404);

    /* simulation mini-pairs */
    ctx.fillStyle = '#2a2019'; ctx.font = '700 22px Georgia, serif';
    ctx.fillText('How this pair looks with color-vision deficiency:', 64, 492);
    var kinds = [
      { kind: 'protanopia', label: 'Protanopia' },
      { kind: 'deuteranopia', label: 'Deuteranopia' },
      { kind: 'tritanopia', label: 'Tritanopia' }
    ];
    kinds.forEach(function (s, i) {
      var x = 64 + i * 368;
      var tHex = simHex(top.hex, s.kind), bHex = simHex(bottom.hex, s.kind);
      ctx.fillStyle = tHex; rr(ctx, x, 512, 62, 44, 8); ctx.fill();
      ctx.fillStyle = bHex; rr(ctx, x + 70, 512, 62, 44, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(42,32,25,.45)'; ctx.lineWidth = 1.5;
      rr(ctx, x, 512, 62, 44, 8); ctx.stroke(); rr(ctx, x + 70, 512, 62, 44, 8); ctx.stroke();
      ctx.fillStyle = '#2a2019'; ctx.font = '700 20px Georgia, serif';
      ctx.fillText(s.label, x + 146, 532);
      ctx.fillStyle = '#5f5142'; ctx.font = '19px Georgia, serif';
      ctx.fillText('appears ' + nearestName(tHex), x + 146, 556);
      ctx.fillText('+ ' + nearestName(bHex), x + 146, 579);
    });

    ctx.fillStyle = '#5f5142'; ctx.font = 'italic 19px Georgia, serif';
    ctx.fillText('WarnaKu — the colorblind fashion & palette accessibility assistant. Guidance, not a diagnosis.', 64, 600);
    return cv;
  }

  function shareCard() {
    var cv = drawShareCard();
    var status = $('share-status');
    if (cv.toBlob) {
      cv.toBlob(function (blob) {
        if (!blob) { status.textContent = 'The share card could not be created in this browser.'; return; }
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'warnaku-card.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        status.textContent = 'Share card downloaded — a 1200 × 630 PNG of this pair, its score, and how it looks under all three deficiencies.';
      }, 'image/png');
    } else {
      status.textContent = 'The share card could not be created in this browser.';
    }
  }

  /* ---------- wire up ---------- */

  buildSwatches('top-swatches', 'top-color', 'top');
  buildSwatches('bottom-swatches', 'bottom-color', 'bottom');
  $('share-card-btn').addEventListener('click', shareCard);
  $('top-custom').addEventListener('input', function (e) { setColor('top', e.target.value); });
  $('bottom-custom').addEventListener('input', function (e) { setColor('bottom', e.target.value); });
  $('photo-input').addEventListener('change', function (e) {
    if (e.target.files && e.target.files[0]) loadImageFile(e.target.files[0]);
  });
  $('demo-a').addEventListener('click', function () {
    drawDemoA();
    processPhoto('Demo A loaded: a red and green striped sweater — a classic color-vision trap. Its dominant colors were applied as the outfit pair above.', true);
  });
  $('demo-b').addEventListener('click', function () {
    drawDemoB();
    processPhoto('Demo B loaded: a navy shirt with a mustard pocket. Its dominant colors were applied as the outfit pair above.', true);
  });

  drawDemoA();
  processPhoto('Showing Demo A (red–green striped sweater). Pick a demo or upload a photo to score a real garment.', false);
  update();
})();
