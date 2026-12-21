/* surface3d.js : dependency-free rotatable 3D surface figures for EC224.
 *
 *   Surface3D.mount(el, spec)  -> controller { setFlat(bool), destroy() }
 *   Surface3D.specs.utility     Week 2, Cobb-Douglas utility hill + indifference curves
 *   Surface3D.specs.production  Week 5, Cobb-Douglas production hill + isoquants
 *
 * Rendering: canvas 2D, orthographic camera (yaw around the vertical axis,
 * tilt above the floor), painter's algorithm made exact with a two-plane BSP
 * split (the horizontal level plane and the vertical budget fence).
 */
(function () {
  'use strict';

  var C = {
    paper: '#eff1ee', ink: '#14181b', soft: '#4a5257', line: '#d3d8d4',
    plum: '#7a1f5c', red: '#c0392b'
  };
  var FONT = "'Libre Franklin', system-ui, sans-serif";
  var D2R = Math.PI / 180;
  var DOM = 10, HALF = 5, BOXH = 6.2, N = 24;
  var RAMP = [[0, [228, 233, 226]], [0.45, [164, 189, 186]], [1, [62, 99, 112]]];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function fmt(v) { return (Math.round(v * 10) / 10).toFixed(1); }

  function rampColor(t, shade) {
    t = clamp(t, 0, 1);
    var i = 0;
    while (i < RAMP.length - 2 && t > RAMP[i + 1][0]) i++;
    var a = RAMP[i], b = RAMP[i + 1], u = (t - a[0]) / (b[0] - a[0]);
    var r = lerp(a[1][0], b[1][0], u) * shade, g = lerp(a[1][1], b[1][1], u) * shade,
        bl = lerp(a[1][2], b[1][2], u) * shade;
    return 'rgb(' + Math.round(clamp(r, 0, 255)) + ',' + Math.round(clamp(g, 0, 255)) + ',' + Math.round(clamp(bl, 0, 255)) + ')';
  }

  /* split a 3D polygon by the sign of val(p); returns [negSide, posSide] */
  function clip(pts, val) {
    var neg = [], pos = [], n = pts.length;
    for (var i = 0; i < n; i++) {
      var a = pts[i], b = pts[(i + 1) % n], va = val(a), vb = val(b);
      if (va <= 0) neg.push(a);
      if (va >= 0) pos.push(a);
      if ((va < 0 && vb > 0) || (va > 0 && vb < 0)) {
        var t = va / (va - vb);
        var p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        neg.push(p); pos.push(p);
      }
    }
    return [neg.length >= 3 ? neg : null, pos.length >= 3 ? pos : null];
  }

  /* ---------- styles ---------- */
  var cssDone = false;
  function injectCSS() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement('style');
    s.textContent = [
      '.s3d{font-family:' + FONT + ';color:' + C.ink + ';width:100%;box-sizing:border-box}',
      '.s3d *{box-sizing:border-box}',
      '.s3d-stage{position:relative;width:100%}',
      '.s3d-stage canvas{display:block;width:100%;touch-action:none;cursor:grab;outline:none;border-radius:8px}',
      '.s3d-stage canvas:focus-visible{box-shadow:0 0 0 2px ' + C.plum + '}',
      '.s3d-stage canvas.drag{cursor:grabbing}',
      '.s3d-controls{display:flex;flex-wrap:wrap;gap:10px 22px;align-items:center;margin-top:10px}',
      '.s3d-sl{display:flex;align-items:center;gap:10px;flex:1 1 240px;font-size:14px;color:' + C.soft + '}',
      '.s3d-sl span{white-space:nowrap}',
      '.s3d-sl input[type=range]{flex:1;min-width:0;accent-color:' + C.plum + ';height:28px;margin:0}',
      '.s3d-sl output{font-variant-numeric:tabular-nums;min-width:2.4em;text-align:right;font-weight:600;color:' + C.ink + '}',
      '.s3d-pills{display:flex;gap:8px;flex-wrap:wrap}',
      '.s3d-pill{font:inherit;font-size:13.5px;font-weight:500;border:1px solid #c4cbc6;background:#fff;color:' + C.ink + ';border-radius:999px;padding:6px 15px;min-height:34px;cursor:pointer;transition:background .15s,color .15s,border-color .15s}',
      '.s3d-pill:hover{border-color:' + C.plum + '}',
      '.s3d-pill[aria-pressed=true]{background:' + C.plum + ';border-color:' + C.plum + ';color:#fff}',
      '.s3d-pill[hidden]{display:none}',
      '.s3d-readout{margin-top:10px;font-size:14.5px;line-height:1.5;color:' + C.soft + ';min-height:2.9em}',
      '.s3d-readout b{color:' + C.red + ';font-weight:700}',
      '.s3d-readout em{font-style:normal;white-space:nowrap;color:' + C.plum + ';font-weight:600}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ---------- mount ---------- */
  function mount(el, spec) {
    if (!el || !spec) return null;
    injectCSS();
    el.innerHTML = '';
    var root = document.createElement('div'); root.className = 's3d';
    var stage = document.createElement('div'); stage.className = 's3d-stage';
    var cv = document.createElement('canvas');
    cv.setAttribute('tabindex', '0');
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', spec.ariaLabel || 'Rotatable 3D surface. Drag or use arrow keys to rotate.');
    stage.appendChild(cv); root.appendChild(stage);
    var off = document.createElement('canvas'), ghost = document.createElement('canvas');
    var ctx = cv.getContext('2d'), octx = off.getContext('2d'), gctx = ghost.getContext('2d');

    var params = {};
    for (var k in spec.params) params[k] = spec.params[k];
    var st = {
      yaw: spec.view ? spec.view.yaw : 18, tilt: spec.view ? spec.view.tilt : 24,
      level: spec.level.value, budget: false, flat: false, prev: null,
      tween: null, auto: !matchMedia('(prefers-reduced-motion: reduce)').matches,
      autoT0: performance.now(), visible: true, touched: false
    };
    var baseYaw = st.yaw;

    /* controls */
    var controls = document.createElement('div'); controls.className = 's3d-controls';
    function slider(label, min, max, step, val, onInput) {
      var w = document.createElement('label'); w.className = 's3d-sl';
      var s = document.createElement('span'); s.innerHTML = label;
      var inp = document.createElement('input'); inp.type = 'range';
      inp.min = min; inp.max = max; inp.step = step; inp.value = val;
      var out = document.createElement('output'); out.textContent = fmt(val);
      inp.addEventListener('input', function () {
        out.textContent = fmt(+inp.value); stopAuto(); onInput(+inp.value);
      });
      w.appendChild(s); w.appendChild(inp); w.appendChild(out);
      controls.appendChild(w);
      return { inp: inp, out: out };
    }
    var lvl = slider(spec.level.label, spec.level.min, spec.level.max, spec.level.step, st.level,
      function (v) { st.level = v; refresh(); });
    (spec.sliders || []).forEach(function (d) {
      var s = slider(d.label, d.min, d.max, d.step, params[d.key], function (v) {
        params[d.key] = v; buildSurface(); refresh();
      });
      s.out.textContent = (+params[d.key]).toFixed(2);
      s.inp.addEventListener('input', function () { s.out.textContent = (+s.inp.value).toFixed(2); });
    });
    var pills = document.createElement('div'); pills.className = 's3d-pills';
    function pill(text, pressable) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 's3d-pill';
      b.textContent = text; if (pressable) b.setAttribute('aria-pressed', 'false');
      pills.appendChild(b); return b;
    }
    var flatBtn = pill('Flat view', true);
    var budBtn = spec.budget ? pill(spec.budget.toggleLabel, true) : null;
    var snapBtn = spec.budget ? pill(spec.budget.snapLabel, false) : null;
    if (snapBtn) snapBtn.hidden = true;
    controls.appendChild(pills);
    root.appendChild(controls);
    var readout = document.createElement('div'); readout.className = 's3d-readout';
    readout.setAttribute('aria-live', 'polite');
    root.appendChild(readout);
    el.appendChild(root);

    flatBtn.addEventListener('click', function () { stopAuto(); setFlat(!st.flat); });
    if (budBtn) budBtn.addEventListener('click', function () {
      stopAuto(); st.budget = !st.budget;
      budBtn.setAttribute('aria-pressed', String(st.budget));
      snapBtn.hidden = !st.budget; refresh();
    });
    if (snapBtn) snapBtn.addEventListener('click', function () {
      stopAuto();
      var o = optimum(), from = st.level, to = clamp(Math.round(o.z * 10) / 10, spec.level.min, spec.level.max), t0 = performance.now();
      (function step(now) {
        var u = clamp((now - t0) / 600, 0, 1);
        st.level = lerp(from, to, ease(u));
        lvl.inp.value = st.level; lvl.out.textContent = fmt(st.level);
        refresh();
        if (u < 1) requestAnimationFrame(step);
      })(t0);
    });

    /* ---------- model ---------- */
    var zs = BOXH / spec.zMax;
    function f(x, y) { return spec.f(x, y, params); }
    var quads = [];
    function buildSurface() {
      quads = [];
      var L = [-0.42, -0.5, 0.76], ll = Math.hypot(L[0], L[1], L[2]);
      L = [L[0] / ll, L[1] / ll, L[2] / ll];
      var h = DOM / N, v = [];
      for (var i = 0; i <= N; i++) {
        v[i] = [];
        for (var j = 0; j <= N; j++) v[i][j] = [i * h, j * h, f(i * h, j * h)];
      }
      for (i = 0; i < N; i++) for (j = 0; j < N; j++) {
        var a = v[i][j], b = v[i + 1][j], c = v[i + 1][j + 1], d = v[i][j + 1];
        var dzx = ((b[2] + c[2]) - (a[2] + d[2])) / 2 * zs / h;
        var dzy = ((d[2] + c[2]) - (a[2] + b[2])) / 2 * zs / h;
        var nl = Math.hypot(dzx, dzy, 1);
        var lam = Math.max(0, (-dzx * L[0] - dzy * L[1] + L[2]) / nl);
        var zc = (a[2] + b[2] + c[2] + d[2]) / 4;
        quads.push({ pts: [a, b, c, d], color: rampColor(zc / spec.zMax, 0.8 + 0.24 * lam) });
      }
    }
    buildSurface();

    function levelCurve(level) {
      var pts = [], M = 140;
      if (level <= 0 || level > f(DOM, DOM)) return pts;
      function solve(g, lo, hi) {
        for (var it = 0; it < 40; it++) { var m = (lo + hi) / 2; if (g(m) < level) lo = m; else hi = m; }
        return (lo + hi) / 2;
      }
      pts.push([DOM, solve(function (y) { return f(DOM, y); }, 0, DOM)]);
      for (var k = 1; k < M; k++) {
        var th = (Math.PI / 2) * k / M, c = Math.cos(th), s = Math.sin(th);
        var rmax = DOM / Math.max(c, s);
        if (f(rmax * c, rmax * s) < level) continue;
        var r = solve(function (r) { return f(r * c, r * s); }, 0, rmax);
        pts.push([r * c, r * s]);
      }
      pts.push([solve(function (x) { return f(x, DOM); }, 0, DOM), DOM]);
      return pts;
    }

    function budgetEnds() {
      var b = spec.budget, xa = Math.min(b.I / b.px, DOM), yb = Math.min(b.I / b.py, DOM);
      return [[xa, (b.I - b.px * xa) / b.py], [(b.I - b.py * yb) / b.px, yb]];
    }
    function optimum() {
      var e = budgetEnds(), best = null;
      for (var i = 0; i <= 2000; i++) {
        var t = i / 2000, x = lerp(e[0][0], e[1][0], t), y = lerp(e[0][1], e[1][1], t), z = f(x, y);
        if (!best || z > best.z) best = { x: x, y: y, z: z };
      }
      return best;
    }

    /* ---------- camera ---------- */
    var W = 0, H = 0, dpr = 1, cam = {};
    function setCamera() {
      var a = st.yaw * D2R, e = st.tilt * D2R;
      var ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(e), se = Math.sin(e);
      var flatT = clamp((st.tilt - 68) / 22, 0, 1);
      var hr = lerp(HALF * Math.SQRT2, HALF * (Math.abs(ca) + Math.abs(sa)), flatT);
      var narrow = W < 520;
      var padX = narrow ? 10 : 18, padT = narrow ? 22 : 30, padB = narrow ? 10 : 14;
      var hm = hr + lerp(1.5, 1.05, flatT);
      var upMin = -hm * se, upMax = hm * se + BOXH * ce;
      var sc = Math.min((W - 2 * padX) / (2 * hm), (H - padT - padB) / (upMax - upMin));
      cam = { ca: ca, sa: sa, ce: ce, se: se, s: sc, cx: W / 2,
              cy: padT + (H - padT - padB) / 2 + (upMax + upMin) / 2 * sc, flatT: flatT };
    }
    function P(x, y, z) {
      var X = x - HALF, Y = y - HALF, Z = z * zs;
      var x1 = X * cam.ca - Y * cam.sa, y1 = X * cam.sa + Y * cam.ca;
      return [cam.cx + x1 * cam.s, cam.cy - (Z * cam.ce + y1 * cam.se) * cam.s, Z * cam.se - y1 * cam.ce];
    }

    /* ---------- drawing helpers ---------- */
    function poly(g, pts, fill, stroke, lw) {
      g.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var p = P(pts[i][0], pts[i][1], pts[i][2]);
        if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]);
      }
      g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1; g.stroke(); }
    }
    function path3(g, pts, z, color, lw, dash, alpha) {
      if (pts.length < 2) return;
      g.save();
      g.globalAlpha = alpha == null ? 1 : alpha;
      g.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var p = P(pts[i][0], pts[i][1], z == null ? pts[i][2] : z);
        if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]);
      }
      g.strokeStyle = color; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round';
      g.setLineDash(dash || []); g.stroke(); g.restore();
    }
    function text(g, s, x, y, align, color, weight, size) {
      g.save();
      g.font = (weight || 500) + ' ' + (size || 12.5) + 'px ' + FONT;
      g.textAlign = align || 'center'; g.textBaseline = 'middle';
      g.lineWidth = 3.5; g.strokeStyle = 'rgba(239,241,238,0.92)'; g.lineJoin = 'round';
      g.strokeText(s, x, y);
      g.fillStyle = color || C.ink; g.fillText(s, x, y);
      g.restore();
    }
    function sortDraw(g, list) {
      for (var i = 0; i < list.length; i++) {
        var p = list[i].pts, d = 0;
        for (var j = 0; j < p.length; j++) d += P(p[j][0], p[j][1], p[j][2])[2];
        list[i].d = d / p.length;
      }
      list.sort(function (a, b) { return a.d - b.d; });
      for (i = 0; i < list.length; i++) {
        poly(g, list[i].pts, list[i].color, null);
        g.strokeStyle = list[i].color; g.lineWidth = 0.9; g.stroke();
        g.strokeStyle = 'rgba(20,24,27,0.16)'; g.lineWidth = 0.6; g.stroke();
      }
    }

    /* ---------- frame ---------- */
    function draw() {
      if (!W) return;
      setCamera();
      var g = ctx, ft = cam.flatT;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      var lvlZ = st.level, curve = levelCurve(st.level);
      var B = spec.budget && st.budget ? spec.budget : null;

      /* floor */
      poly(g, [[0, 0, 0], [DOM, 0, 0], [DOM, DOM, 0], [0, DOM, 0]], 'rgba(255,255,255,0.55)', C.line, 1);
      g.save(); g.strokeStyle = C.line; g.lineWidth = 0.8;
      for (var t = 2; t < DOM; t += 2) {
        var a1 = P(t, 0, 0), a2 = P(t, DOM, 0), b1 = P(0, t, 0), b2 = P(DOM, t, 0);
        g.beginPath(); g.moveTo(a1[0], a1[1]); g.lineTo(a2[0], a2[1]);
        g.moveTo(b1[0], b1[1]); g.lineTo(b2[0], b2[1]); g.stroke();
      }
      g.restore();
      (spec.floorLevels || []).forEach(function (L) {
        if (Math.abs(L - st.level) < 0.35) return;
        path3(g, levelCurve(L), 0, C.soft, 1.1, null, 0.5);
      });
      if (B) {
        var be = budgetEnds();
        path3(g, [[be[0][0], be[0][1]], [be[1][0], be[1][1]]], 0, C.plum, 2.2);
      }
      path3(g, curve, 0, C.red, 2.6);
      /* floor axes and ticks */
      path3(g, [[0, 0], [DOM, 0]], 0, C.ink, 1.3);
      path3(g, [[0, 0], [0, DOM]], 0, C.ink, 1.3);
      var narrow = W < 520, tickSize = narrow ? 11 : 12;
      [0, 5, 10].forEach(function (v) {
        var p = P(v, -0.6, 0); text(g, String(v), p[0], p[1], 'center', C.soft, 500, tickSize);
        if (v) { p = P(-0.6, v, 0); text(g, String(v), p[0], p[1], 'center', C.soft, 500, tickSize); }
      });
      var an = lerp(1.6, 0.8, ft), ax = P(DOM + an, 0, 0), ay = P(0, DOM + an, 0);
      text(g, spec.axes.x, ax[0], ax[1], 'center', C.ink, 700, 14);
      text(g, spec.axes.y, ay[0], ay[1], 'center', C.ink, 700, 14);

      /* surface layer (offscreen, composited translucent) */
      var o = octx;
      o.setTransform(dpr, 0, 0, dpr, 0, 0);
      o.clearRect(0, 0, W, H);
      var below = [], above = [];
      quads.forEach(function (q) {
        var s = clip(q.pts, function (p) { return p[2] - lvlZ; });
        if (s[0]) below.push({ pts: s[0], color: q.color });
        if (s[1]) above.push({ pts: s[1], color: q.color });
      });
      var planeA = 0.16 * (1 - ft);
      var plane = [[0, 0, lvlZ], [DOM, 0, lvlZ], [DOM, DOM, lvlZ], [0, DOM, lvlZ]];
      if (!B) {
        sortDraw(o, below);
        if (planeA > 0.005) poly(o, plane, 'rgba(122,31,92,' + planeA + ')', 'rgba(122,31,92,' + (planeA * 3) + ')', 1);
        path3(o, curve, lvlZ, C.red, 3);
        sortDraw(o, above);
      } else {
        var sv = function (p) { return B.px * p[0] + B.py * p[1] - B.I; };
        var frontPos = (B.px * -cam.sa + B.py * -cam.ca) > 0;
        var fence = [], be2 = budgetEnds(), M = 48;
        for (var i = 0; i < M; i++) {
          var x0 = lerp(be2[0][0], be2[1][0], i / M), y0 = lerp(be2[0][1], be2[1][1], i / M);
          var x1 = lerp(be2[0][0], be2[1][0], (i + 1) / M), y1 = lerp(be2[0][1], be2[1][1], (i + 1) / M);
          fence.push([[x0, y0, 0], [x1, y1, 0], [x1, y1, f(x1, y1)], [x0, y0, f(x0, y0)]]);
        }
        var top = [];
        for (i = 0; i <= 120; i++) {
          var xt = lerp(be2[0][0], be2[1][0], i / 120), yt = lerp(be2[0][1], be2[1][1], i / 120);
          top.push([xt, yt, f(xt, yt)]);
        }
        var layer = function (pieces, fenceSide) {
          var back = [], front = [];
          pieces.forEach(function (q) {
            var s = clip(q.pts, sv);
            var bk = frontPos ? s[0] : s[1], fr = frontPos ? s[1] : s[0];
            if (bk) back.push({ pts: bk, color: q.color });
            if (fr) front.push({ pts: fr, color: q.color });
          });
          sortDraw(o, back);
          fence.forEach(function (fq) {
            var s = clip(fq, function (p) { return p[2] - lvlZ; });
            var part = fenceSide < 0 ? s[0] : s[1];
            if (part) poly(o, part, 'rgba(122,31,92,0.40)', null);
          });
          var seg = top.filter(function (p) { return fenceSide < 0 ? p[2] <= lvlZ : p[2] >= lvlZ; });
          path3(o, seg, null, C.plum, 2.4);
          /* the part of the hill in front of the fence is ghosted so the fence reads */
          gctx.setTransform(dpr, 0, 0, dpr, 0, 0); gctx.clearRect(0, 0, W, H);
          sortDraw(gctx, front);
          o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = lerp(0.4, 1, ft); o.drawImage(ghost, 0, 0); o.restore();
        };
        layer(below, -1);
        if (planeA > 0.005) poly(o, plane, 'rgba(122,31,92,' + planeA + ')', 'rgba(122,31,92,' + (planeA * 3) + ')', 1);
        path3(o, curve, lvlZ, C.red, 3);
        layer(above, 1);
      }
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = lerp(0.9, 0.3, ft);
      g.drawImage(off, 0, 0);
      g.restore();

      /* overlay */
      if (ft < 1) {
        /* the dropped curve, faintly through the hill */
        path3(g, curve, 0, C.red, 1.6, [5, 4], 0.55 * (1 - ft));
        /* drop lines from the cut down to the floor */
        if (curve.length > 6) {
          [0.2, 0.5, 0.8].forEach(function (u) {
            var c = curve[Math.round(u * (curve.length - 1))];
            path3(g, [[c[0], c[1], lvlZ], [c[0], c[1], 0]], null, C.red, 1, [3, 3], 0.6 * (1 - ft));
          });
        }
        /* vertical axis */
        var z0 = P(0, 0, 0), z1 = P(0, 0, spec.zMax);
        g.save(); g.globalAlpha = 1 - ft;
        g.strokeStyle = C.ink; g.lineWidth = 1.3;
        g.beginPath(); g.moveTo(z0[0], z0[1]); g.lineTo(z1[0], z1[1]); g.stroke();
        g.restore();
        if (ft < 0.6) {
          text(g, spec.axes.z, z1[0], z1[1] - 11, 'center', C.ink, 700, 14);
          var zl = P(0, 0, lvlZ);
          g.save(); g.fillStyle = C.red; g.beginPath(); g.arc(zl[0], zl[1], 3, 0, 7); g.fill(); g.restore();
        }
      }
      if (B) {
        var op = optimum(), pt = P(op.x, op.y, ft > 0.5 ? 0 : op.z), pf = P(op.x, op.y, 0);
        if (ft < 0.5) path3(g, [[op.x, op.y, op.z], [op.x, op.y, 0]], null, C.plum, 1.2, [3, 3], 0.8);
        g.save();
        [pt, pf].forEach(function (p, idx) {
          g.beginPath(); g.arc(p[0], p[1], idx ? 3.5 : 5.5, 0, 7);
          g.fillStyle = C.plum; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
        });
        g.restore();
        text(g, 'Optimum (' + fmt(op.x) + ', ' + fmt(op.y) + ')', pt[0] + 10, pt[1] - 14, 'left', C.plum, 700, narrow ? 12 : 13);
      }
      if (!st.touched) text(g, 'Drag to rotate', 10, 14, 'left', C.soft, 500, 12);
    }

    function refresh() {
      var h = spec.readout(st.level, params);
      if (spec.budget && st.budget) {
        var op = optimum();
        h += ' ' + spec.budget.readout(op, params, fmt);
      }
      readout.innerHTML = h;
      schedule();
    }

    /* ---------- loop ---------- */
    var raf = 0;
    function schedule() { if (!raf) raf = requestAnimationFrame(frame); }
    function frame(now) {
      raf = 0;
      var again = false;
      if (st.tween) {
        var tw = st.tween, u = clamp((now - tw.t0) / tw.dur, 0, 1), e = ease(u);
        st.yaw = lerp(tw.y0, tw.y1, e); st.tilt = lerp(tw.t0v, tw.t1, e);
        if (u >= 1) st.tween = null; else again = true;
      } else if (st.auto && st.visible) {
        st.yaw = baseYaw + 11 * Math.sin((now - st.autoT0) / 4200 * 2 * Math.PI);
        again = true;
      }
      draw();
      if (again) schedule();
    }
    function stopAuto() { if (st.auto) { st.auto = false; } }
    function tweenTo(yaw, tilt) {
      st.tween = { t0: performance.now(), dur: 900, y0: st.yaw, y1: yaw, t0v: st.tilt, t1: tilt };
      schedule();
    }
    function setFlat(on) {
      if (on === st.flat) return;
      st.flat = on;
      flatBtn.setAttribute('aria-pressed', String(on));
      flatBtn.textContent = on ? '3D view' : 'Flat view';
      if (on) {
        st.prev = { yaw: st.yaw, tilt: st.tilt };
        tweenTo(Math.round(st.yaw / 360) * 360, 90);
      } else {
        var p = st.prev || { yaw: baseYaw, tilt: 24 };
        if (p.tilt > 70) p = { yaw: p.yaw + baseYaw, tilt: 24 };
        tweenTo(p.yaw, p.tilt);
      }
    }

    /* ---------- input ---------- */
    var drag = null;
    function interact() {
      stopAuto();
      if (!st.touched) { st.touched = true; }
    }
    cv.addEventListener('pointerdown', function (ev) {
      interact(); st.tween = null;
      drag = { x: ev.clientX, y: ev.clientY, id: ev.pointerId };
      try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
      cv.classList.add('drag'); ev.preventDefault();
    });
    cv.addEventListener('pointermove', function (ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      drag.x = ev.clientX; drag.y = ev.clientY;
      st.yaw += dx * 0.45;
      st.tilt = clamp(st.tilt + dy * 0.35, 4, 90);
      if (st.flat && st.tilt < 89.5) {
        st.flat = false; st.prev = null;
        flatBtn.setAttribute('aria-pressed', 'false'); flatBtn.textContent = 'Flat view';
      }
      schedule();
    });
    function endDrag() { drag = null; cv.classList.remove('drag'); }
    cv.addEventListener('pointerup', endDrag);
    cv.addEventListener('pointercancel', endDrag);
    cv.addEventListener('keydown', function (ev) {
      var k = ev.key, hit = true;
      if (k === 'ArrowLeft') st.yaw -= 6;
      else if (k === 'ArrowRight') st.yaw += 6;
      else if (k === 'ArrowUp') st.tilt = clamp(st.tilt - 4, 4, 90);
      else if (k === 'ArrowDown') st.tilt = clamp(st.tilt + 4, 4, 90);
      else hit = false;
      if (hit) { interact(); st.tween = null; ev.preventDefault(); schedule(); }
    });

    /* ---------- sizing / visibility ---------- */
    function resize() {
      var w = Math.round(stage.clientWidth);
      if (!w) return;
      var h = Math.round(Math.min(w * (w < 520 ? 0.94 : 0.74), 620));
      if (w === W && h === H) return;
      W = w; H = h; dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = off.width = ghost.width = Math.round(W * dpr);
      cv.height = off.height = ghost.height = Math.round(H * dpr);
      cv.style.height = H + 'px';
      draw();
    }
    var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(stage); else window.addEventListener('resize', resize);
    var io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(function (en) {
      st.visible = en[0].isIntersecting; if (st.visible) schedule();
    }) : null;
    if (io) io.observe(cv);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { draw(); });
    resize();
    refresh();

    return {
      setFlat: function (on) { stopAuto(); setFlat(!!on); },
      setView: function (yaw, tilt) { stopAuto(); st.tween = null; st.yaw = yaw; st.tilt = clamp(tilt, 4, 90); schedule(); },
      destroy: function () {
        if (ro) ro.disconnect(); if (io) io.disconnect();
        cancelAnimationFrame(raf); el.innerHTML = '';
      }
    };
  }

  /* ---------- specs ---------- */
  var specs = {
    utility: {
      ariaLabel: 'Rotatable 3D utility hill for U = X to the alpha times Y to the one minus alpha. Drag or use arrow keys to rotate.',
      f: function (x, y, p) { return Math.pow(x, p.alpha) * Math.pow(y, 1 - p.alpha); },
      params: { alpha: 0.5 },
      zMax: 10,
      axes: { x: 'X', y: 'Y', z: 'U' },
      level: { label: 'Utility level', min: 0.5, max: 9.5, step: 0.1, value: 4 },
      sliders: [{ key: 'alpha', label: '&alpha; (weight on X)', min: 0.2, max: 0.8, step: 0.05 }],
      floorLevels: [2, 4, 6, 8],
      readout: function (L) {
        return '<b>U = ' + fmt(L) + '</b>: every bundle on the red curve gives the same utility.';
      },
      budget: {
        px: 1, py: 1, I: 10,
        toggleLabel: 'Budget fence', snapLabel: 'Raise U to the top',
        readout: function (o, p, fmt) {
          return 'With P<sub>X</sub> = 1, P<sub>Y</sub> = 1, I = 10, the highest point on the fence is <em>X = ' +
            fmt(o.x) + ', Y = ' + fmt(o.y) + '</em>, where U = ' + fmt(o.z) + '.';
        }
      }
    },
    production: {
      ariaLabel: 'Rotatable 3D production hill for Q = 2 times L to the one half times K to the one half. Drag or use arrow keys to rotate.',
      f: function (x, y) { return 2 * Math.sqrt(x * y); },
      params: {},
      zMax: 20,
      axes: { x: 'L', y: 'K', z: 'Q' },
      level: { label: 'Output level', min: 1, max: 19, step: 0.1, value: 8 },
      floorLevels: [4, 8, 12, 16],
      readout: function (L) {
        return '<b>Q = ' + fmt(L) + '</b>: every mix of L and K on the red isoquant makes the same output.';
      },
      budget: {
        px: 1, py: 1, I: 10,
        toggleLabel: 'Isocost fence', snapLabel: 'Raise Q to the top',
        readout: function (o, p, fmt) {
          return 'With w = 1, r = 1, C = 10, the most output the fence allows is at <em>L = ' +
            fmt(o.x) + ', K = ' + fmt(o.y) + '</em>, where Q = ' + fmt(o.z) + '.';
        }
      }
    }
  };

  window.Surface3D = { mount: mount, specs: specs };
})();
