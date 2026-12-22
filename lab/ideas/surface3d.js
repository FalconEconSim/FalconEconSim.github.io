/* surface3d.js : dependency-free rotatable 3D surface figures for EC224.
 *
 *   Surface3D.mount(el, spec)  -> controller { setFlat(bool), setView(yaw, tilt), goView(id), destroy() }
 *   Surface3D.specs.utility     Week 2, Cobb-Douglas utility hill + indifference curves
 *   Surface3D.specs.production  Week 5, Maria's kitchen q = sqrt(KL) + isoquants + diminishing marginal product
 *   Surface3D.specs.cournot     Week 10, firm A's profit over (q_A, q_B) + best-response ridge
 *   Surface3D.specs.pricedisc   Week 8, two-group monopoly profit over (Q1, Q2) + one-price fence
 *   Surface3D.specs.lrac        Week 6, bakery-chain average cost over (q, s): ATC slices, LAC as the valley floor
 *   Surface3D.specs.stackelberg Week 10, leader profit + the follower best-response fence
 *   Surface3D.specs.abatement   Week 11, two-plant cleanup cost bowl over (a_A, a_B) + the 100-ton target fence
 *
 * Rendering: canvas 2D, orthographic camera (yaw around the vertical axis,
 * tilt above the floor, zoom, focus point), painter's algorithm made exact with
 * a two-plane BSP split (the horizontal level plane and one vertical wall: a
 * budget-style fence or a fixed-variable slice).
 *
 * Specs work in real units; the engine maps the domain onto an internal 10 x 10
 * floor. Named camera views ("focus buttons") tween yaw, tilt, zoom, focus point
 * and how much of the hill in front of a wall is ghosted.
 */
(function () {
  'use strict';

  var C = {
    paper: '#eff1ee', ink: '#14181b', soft: '#4a5257', line: '#d3d8d4',
    plum: '#7a1f5c', red: '#c0392b', gold: '#a8650f', teal: '#2f6f7e'
  };
  var FONT = "'Libre Franklin', system-ui, sans-serif";
  var D2R = Math.PI / 180;
  var DOM = 10, HALF = 5, BOXH = 6.2, N = 24, BIG = 1e12;
  var SWAY = 4200, SWAY_FULL = 2, SWAY_FADE = 1;  /* idle sway: period ms, full cycles, then fade to rest */
  var SPIN_TAU = 120, SPIN_MAX = 0.5;               /* drag inertia: decay ms, cap in degrees per ms */
  function REDUCE() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  var RAMP = [[0, [228, 233, 226]], [0.45, [164, 189, 186]], [1, [62, 99, 112]]];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function fmt(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function num(v) { return Math.round(v).toLocaleString('en-US'); }
  function money(v) { return '$' + num(v); }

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

  /* the segment of the line a x + b y = c inside [0,X] x [0,Y], or null */
  function lineInBox(a, b, c, X, Y) {
    var pts = [];
    function add(x, y) {
      if (x < -1e-9 || x > X + 1e-9 || y < -1e-9 || y > Y + 1e-9) return;
      for (var i = 0; i < pts.length; i++) if (Math.abs(pts[i][0] - x) < 1e-7 && Math.abs(pts[i][1] - y) < 1e-7) return;
      pts.push([clamp(x, 0, X), clamp(y, 0, Y)]);
    }
    if (b) { add(0, c / b); add(X, (c - a * X) / b); }
    if (a) { add(c / a, 0); add((c - b * Y) / a, Y); }
    if (pts.length < 2) return null;
    pts.sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; });
    return [pts[0], pts[pts.length - 1]];
  }

  /* marching squares on a value grid G[i][j] (i along x), cell size h; returns polylines [[x,y],...] */
  var MS = {
    1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]],
    9: [[0, 2]], 11: [[1, 2]], 12: [[1, 3]], 13: [[0, 1]], 14: [[3, 0]]
  };
  function marching(G, M, h, L) {
    var pt = {}, adj = {};
    function eid(i, j, e) {
      return e === 0 ? 'h' + i + '_' + j : e === 1 ? 'v' + (i + 1) + '_' + j : e === 2 ? 'h' + i + '_' + (j + 1) : 'v' + i + '_' + j;
    }
    function epos(i, j, e) {
      var x0, y0, x1, y1;
      if (e === 0) { x0 = i; y0 = j; x1 = i + 1; y1 = j; }
      else if (e === 1) { x0 = i + 1; y0 = j; x1 = i + 1; y1 = j + 1; }
      else if (e === 2) { x0 = i; y0 = j + 1; x1 = i + 1; y1 = j + 1; }
      else { x0 = i; y0 = j; x1 = i; y1 = j + 1; }
      var va = G[x0][y0] - L, vb = G[x1][y1] - L, t = va / (va - vb);
      return [(x0 + (x1 - x0) * t) * h, (y0 + (y1 - y0) * t) * h];
    }
    function link(i, j, e1, e2) {
      var a = eid(i, j, e1), b = eid(i, j, e2);
      if (!pt[a]) pt[a] = epos(i, j, e1);
      if (!pt[b]) pt[b] = epos(i, j, e2);
      (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a);
    }
    for (var i = 0; i < M; i++) for (var j = 0; j < M; j++) {
      var k = (G[i][j] >= L ? 1 : 0) | (G[i + 1][j] >= L ? 2 : 0) | (G[i + 1][j + 1] >= L ? 4 : 0) | (G[i][j + 1] >= L ? 8 : 0);
      if (k === 0 || k === 15) continue;
      if (k === 5 || k === 10) {
        var cin = (G[i][j] + G[i + 1][j] + G[i + 1][j + 1] + G[i][j + 1]) / 4 >= L;
        if ((k === 5) === cin) { link(i, j, 0, 1); link(i, j, 2, 3); } else { link(i, j, 3, 0); link(i, j, 1, 2); }
        continue;
      }
      MS[k].forEach(function (pr) { link(i, j, pr[0], pr[1]); });
    }
    var used = {}, lines = [];
    function walk(start) {
      var line = [pt[start]], prev = null, cur = start;
      used[cur] = true;
      for (;;) {
        var nx = (adj[cur] || []).filter(function (n) { return n !== prev && !used[n]; })[0];
        if (!nx) {
          /* close a loop */
          if ((adj[cur] || []).indexOf(start) >= 0 && line.length > 2) line.push(pt[start]);
          break;
        }
        used[nx] = true; line.push(pt[nx]); prev = cur; cur = nx;
      }
      if (line.length > 1) lines.push(line);
    }
    var id;
    for (id in adj) if (!used[id] && adj[id].length === 1) walk(id);
    for (id in adj) if (!used[id]) walk(id);
    return lines;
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
      '.s3d-views{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}',
      '.s3d-views-k{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:' + C.soft + ';margin-right:2px}',
      '.s3d-cap{margin-top:9px;font-size:14.5px;line-height:1.5;color:' + C.ink + ';border-left:3px solid ' + C.plum + ';padding:2px 0 2px 11px;transition:opacity .25s}',
      '.s3d-cap[hidden]{display:none}',
      '.s3d-cap sub,.s3d-readout sub,.s3d-pill sub,.s3d-sl sub{font-size:.72em;line-height:0}',
      '.s3d-controls{display:flex;flex-wrap:wrap;gap:10px 22px;align-items:center;margin-top:12px}',
      '.s3d-sl{display:flex;align-items:center;gap:10px;flex:1 1 240px;font-size:14px;color:' + C.soft + '}',
      '.s3d-sl[hidden]{display:none}',
      '.s3d-sl span{white-space:nowrap}',
      '.s3d-sl input[type=range]{flex:1;min-width:0;accent-color:' + C.plum + ';height:28px;margin:0}',
      '.s3d-sl output{font-variant-numeric:tabular-nums;min-width:2.4em;text-align:right;font-weight:600;color:' + C.ink + '}',
      '.s3d-pills{display:flex;gap:8px;flex-wrap:wrap}',
      '.s3d-pill{font:inherit;font-size:13.5px;font-weight:500;border:1px solid #c4cbc6;background:#fff;color:' + C.ink + ';border-radius:999px;padding:6px 15px;min-height:34px;cursor:pointer;transition:background .15s,color .15s,border-color .15s}',
      '.s3d-pill:hover{border-color:' + C.plum + '}',
      '.s3d-pill[aria-pressed=true]{background:' + C.plum + ';border-color:' + C.plum + ';color:#fff}',
      '.s3d-pill.s3d-view[aria-pressed=true]{background:' + C.ink + ';border-color:' + C.ink + '}',
      '.s3d-pill[hidden]{display:none}',
      '.s3d-readout{margin-top:10px;font-size:14.5px;line-height:1.5;color:' + C.soft + ';min-height:2.9em}',
      '.s3d-readout b{color:' + C.red + ';font-weight:700}',
      '.s3d-readout em{font-style:normal;white-space:nowrap;color:' + C.plum + ';font-weight:600}',
      '.s3d-readout i{font-style:normal;font-weight:700;color:' + C.gold + '}',
      '@media (max-width:520px){.s3d-pill{font-size:13px;padding:6px 12px}.s3d-views{gap:6px}}'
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

    /* real-unit domain -> internal 0..10 floor */
    var XM = spec.domain ? spec.domain.x : DOM, YM = spec.domain ? spec.domain.y : DOM;
    var sx = XM / DOM, sy = YM / DOM;
    var hasLevel = !!spec.level, SL = spec.slice || null;

    var params = {};
    for (var k in spec.params) params[k] = spec.params[k];
    var home = { yaw: spec.view ? spec.view.yaw : 18, tilt: spec.view ? spec.view.tilt : 24 };
    var st = {
      yaw: home.yaw, tilt: home.tilt, zoom: 1, fw: 0, fit: 0, fp: [HALF, HALF, 0], ghost: 0.4,
      level: hasLevel ? spec.level.value : BIG, wall: SL && SL.always ? 'slice' : spec.budget && spec.budget.on ? 'budget' : null,
      slice: SL ? SL.value : 0, flags: {}, view: 'home',
      tween: null, auto: !REDUCE(), autoT: 0, visible: true, touched: false,
      lt: null, spin: null, glide: null, lastT: 0, stale: false
    };
    (spec.toggles || []).forEach(function (t) { st.flags[t.key] = !!t.value; });
    var baseYaw = st.yaw;

    /* ---------- views ---------- */
    var views = [{ id: 'home', label: '3D view' }].concat(spec.views || []);
    if (!views.some(function (v) { return v.id === 'above'; })) views.push({ id: 'above', label: 'From above' });
    views.forEach(function (v) {
      if (v.id === 'above') { v.tilt = 90; v.yaw = v.yaw == null ? 0 : v.yaw; }
    });

    var viewRow = document.createElement('div'); viewRow.className = 's3d-views';
    viewRow.setAttribute('role', 'group'); viewRow.setAttribute('aria-label', 'Camera views');
    var vk = document.createElement('span'); vk.className = 's3d-views-k'; vk.textContent = 'Turn to';
    viewRow.appendChild(vk);
    var viewBtns = {};
    views.forEach(function (v) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 's3d-pill s3d-view';
      b.innerHTML = v.label; b.setAttribute('aria-pressed', v.id === 'home' ? 'true' : 'false');
      b.addEventListener('click', function () { goView(v.id); });
      viewRow.appendChild(b); viewBtns[v.id] = b;
    });
    root.appendChild(viewRow);
    var cap = document.createElement('div'); cap.className = 's3d-cap'; cap.hidden = true;
    cap.setAttribute('aria-live', 'polite');
    root.appendChild(cap);

    /* ---------- controls ---------- */
    var controls = document.createElement('div'); controls.className = 's3d-controls';
    function slider(label, min, max, step, val, show, onInput) {
      var w = document.createElement('label'); w.className = 's3d-sl';
      var s = document.createElement('span'); s.innerHTML = label;
      var inp = document.createElement('input'); inp.type = 'range';
      inp.min = min; inp.max = max; inp.step = step; inp.value = val;
      var out = document.createElement('output'); out.textContent = show(val);
      inp.addEventListener('input', function () {
        out.textContent = show(+inp.value); stopAuto(); onInput(+inp.value);
      });
      w.appendChild(s); w.appendChild(inp); w.appendChild(out);
      controls.appendChild(w);
      return { wrap: w, inp: inp, out: out, set: function (v) { inp.value = v; out.textContent = show(v); } };
    }
    var lvl = hasLevel ? slider(spec.level.label, spec.level.min, spec.level.max, spec.level.step, st.level,
      spec.level.fmt || fmt, function (v) { st.lt = null; st.level = v; refresh(); }) : null;
    var sls = SL ? slider(SL.label, SL.min, SL.max, SL.step, st.slice, SL.fmt || fmt,
      function (v) { st.slice = v; refresh(); }) : null;
    (spec.sliders || []).forEach(function (d) {
      slider(d.label, d.min, d.max, d.step, params[d.key], function (v) { return (+v).toFixed(2); }, function (v) {
        params[d.key] = v; buildSurface(); refresh();
      });
    });
    var pills = document.createElement('div'); pills.className = 's3d-pills';
    function pill(text, pressable) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 's3d-pill';
      b.innerHTML = text; if (pressable) b.setAttribute('aria-pressed', 'false');
      pills.appendChild(b); return b;
    }
    var budBtn = spec.budget ? pill(spec.budget.toggleLabel, true) : null;
    var snapBtn = spec.budget && hasLevel ? pill(spec.budget.snapLabel, false) : null;
    var togBtns = {};
    (spec.toggles || []).forEach(function (t) {
      var b = pill(t.label, true);
      b.setAttribute('aria-pressed', String(st.flags[t.key]));
      b.addEventListener('click', function () {
        stopAuto(); st.flags[t.key] = !st.flags[t.key];
        b.setAttribute('aria-pressed', String(st.flags[t.key])); refresh();
      });
      togBtns[t.key] = b;
    });
    if (pills.children.length) controls.appendChild(pills);
    root.appendChild(controls);
    var readout = document.createElement('div'); readout.className = 's3d-readout';
    readout.setAttribute('aria-live', 'polite');
    root.appendChild(readout);
    el.appendChild(root);

    function setWall(w) {
      if (SL && SL.always) w = 'slice';
      st.wall = w;
      if (budBtn) budBtn.setAttribute('aria-pressed', String(w === 'budget'));
      if (snapBtn) snapBtn.hidden = w !== 'budget';
      if (sls) sls.wrap.hidden = w !== 'slice';
    }
    setWall(st.wall);

    if (budBtn) budBtn.addEventListener('click', function () {
      stopAuto(); setWall(st.wall === 'budget' ? null : 'budget'); refresh();
    });
    if (snapBtn) snapBtn.addEventListener('click', function () {
      stopAuto(); animateLevel(wallPeak().z);
    });
    /* level glides are time-based and run inside the one render loop */
    function animateLevel(target) {
      if (!hasLevel) return;
      var to = clamp(Math.round(target * 10) / 10, spec.level.min, spec.level.max);
      st.lt = { from: st.level, to: to, t0: performance.now(), dur: REDUCE() ? 1 : 600 };
      schedule();
    }

    /* ---------- model ---------- */
    var zs = BOXH / spec.zMax;
    function f(x, y) { return spec.f(x * sx, y * sy, params); }  /* internal coords in, real z out */
    var quads = [], grid = null, GM = 64, cCache = {}, pv = 0, geo = null, peakCache = {};
    /* a drawable face: 3D points (internal x, y, real z) plus its centroid, used as the depth key */
    function piece(pts, color) {
      var cx = 0, cy = 0, cz = 0, n = pts.length;
      for (var i = 0; i < n; i++) { cx += pts[i][0]; cy += pts[i][1]; cz += pts[i][2]; }
      return { pts: pts, color: color, cx: cx / n, cy: cy / n, cz: cz / n, zlo: 0, zhi: 0 };
    }
    function buildSurface() {
      quads = []; grid = null; cCache = {}; geo = null; peakCache = {}; pv++;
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
        var q = piece([a, b, c, d], rampColor(zc / spec.zMax, 0.8 + 0.24 * lam));
        q.zlo = Math.min(a[2], b[2], c[2], d[2]); q.zhi = Math.max(a[2], b[2], c[2], d[2]);
        quads.push(q);
      }
    }
    buildSurface();

    /* level curves as a list of polylines (internal coords) */
    function rayCurve(level) {
      var pts = [], M = 140;
      if (level <= 0 || level > f(DOM, DOM)) return [];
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
      return [pts];
    }
    function levelCurves(level) {
      if (level >= BIG) return [];
      var key = level.toFixed(4);
      if (cCache[key]) return cCache[key];
      if (Object.keys(cCache).length > 40) cCache = {};
      if (spec.contour === 'ray') return (cCache[key] = rayCurve(level));
      if (!grid) {
        grid = [];
        for (var i = 0; i <= GM; i++) {
          grid[i] = [];
          for (var j = 0; j <= GM; j++) grid[i][j] = f(i * DOM / GM, j * DOM / GM);
        }
      }
      return (cCache[key] = marching(grid, GM, DOM / GM, level));
    }

    /* the active vertical wall: {a, b, c, ends, kind} in internal coords, a x + b y = c */
    function getWall() {
      if (st.wall === 'budget' && spec.budget) {
        var B = spec.budget, a = B.px * sx, b = B.py * sy, c = B.I;
        var e = lineInBox(a, b, c, DOM, DOM);
        return e ? { a: a, b: b, c: c, ends: e, kind: 'budget', curve: B.color || C.plum, fill: B.fill || 'rgba(122,31,92,0.40)' } : null;
      }
      if (st.wall === 'slice' && SL) {
        var yv = st.slice / sy;
        return { a: 0, b: 1, c: yv, ends: [[0, yv], [DOM, yv]], kind: 'slice',
                 curve: SL.color || C.red, fill: SL.fill || 'rgba(192,57,43,0.24)' };
      }
      return null;
    }
    function wallPeak(wl) {
      wl = wl || getWall() || (spec.budget ? { ends: lineInBox(spec.budget.px * sx, spec.budget.py * sy, spec.budget.I, DOM, DOM) } : null);
      if (!wl || !wl.ends) return { x: 0, y: 0, z: 0, ix: 0, iy: 0 };
      var e = wl.ends, pkey = e[0][0] + ',' + e[0][1] + ',' + e[1][0] + ',' + e[1][1];
      if (peakCache[pkey]) return peakCache[pkey];
      if (Object.keys(peakCache).length > 60) peakCache = {};
      return (peakCache[pkey] = scanPeak(e));
    }
    /* the wall's top, or its bottom for specs with seek: 'min' (cost bowls and valleys) */
    var SEEK = spec.seek === 'min' ? -1 : 1;
    function scanPeak(e) {
      var best = null;
      for (var i = 0; i <= 2000; i++) {
        var t = i / 2000, x = lerp(e[0][0], e[1][0], t), y = lerp(e[0][1], e[1][1], t), z = f(x, y);
        if (!best || SEEK * z > SEEK * best.z) best = { ix: x, iy: y, z: z, t: t };
      }
      var lo = Math.max(0, best.t - 1 / 2000), hi = Math.min(1, best.t + 1 / 2000);
      var at = function (u) { return f(lerp(e[0][0], e[1][0], u), lerp(e[0][1], e[1][1], u)); };
      for (var it = 0; it < 40; it++) {
        var m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
        if (SEEK * at(m1) < SEEK * at(m2)) lo = m1; else hi = m2;
      }
      var tb = (lo + hi) / 2, zb = at(tb);
      if (SEEK * zb >= SEEK * best.z) best = { ix: lerp(e[0][0], e[1][0], tb), iy: lerp(e[0][1], e[1][1], tb), z: zb };
      best.x = best.ix * sx; best.y = best.iy * sy;
      return best;
    }
    /* yaw that puts the camera square-on to a wall (horizontal axis runs along it, x increasing) */
    function wallYaw(wl) {
      var dx = wl.b, dy = -wl.a, n = Math.hypot(dx, dy);
      dx /= n; dy /= n;
      if (dx < -1e-9 || (Math.abs(dx) < 1e-9 && dy < 0)) { dx = -dx; dy = -dy; }
      return Math.atan2(-dy, dx) / D2R;
    }

    /* ---------- camera ---------- */
    var W = 0, H = 0, dpr = 1, cam = {};
    function setCamera() {
      var a = st.yaw * D2R, e = st.tilt * D2R;
      var ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(e), se = Math.sin(e);
      var flatT = clamp((st.tilt - 68) / 22, 0, 1);
      var hrFit = HALF * (Math.abs(ca) + Math.abs(sa));
      var hr = lerp(lerp(HALF * Math.SQRT2, hrFit, st.fit), hrFit, flatT);
      var narrow = W < 520;
      var padX = narrow ? 10 : 18, padT = narrow ? 22 : 30, padB = narrow ? 10 : 14;
      var hm = hr + lerp(lerp(1.5, 1.75, st.fit), 1.05, flatT);
      var upMin = -hm * se, upMax = hm * se + BOXH * ce;
      var sc = Math.min((W - 2 * padX) / (2 * hm), (H - padT - padB) / (upMax - upMin));
      var s = sc * st.zoom, midY = padT + (H - padT - padB) / 2;
      var cx = W / 2, cy = midY + (upMax + upMin) / 2 * s;
      if (st.fw > 0.001) {
        var X = st.fp[0] - HALF, Y = st.fp[1] - HALF, Z = st.fp[2] * zs;
        var x1 = X * ca - Y * sa, y1 = X * sa + Y * ca, up = Z * ce + y1 * se;
        cx = lerp(cx, W / 2 - x1 * s, st.fw);
        cy = lerp(cy, midY + up * s, st.fw);
      }
      cam = { ca: ca, sa: sa, ce: ce, se: se, s: s, cx: cx, cy: cy, flatT: flatT };
      /* the same projection as P(), unrolled into affine coefficients so hot loops allocate nothing */
      KX = ca * s; KY = -sa * s; OX = cx - HALF * (KX + KY);
      LX = -se * sa * s; LY = -se * ca * s; LZ = -ce * zs * s; OY = cy - HALF * (LX + LY);
      DX = -ce * sa; DY = -ce * ca; DZ = zs * se;
    }
    var KX = 0, KY = 0, OX = 0, LX = 0, LY = 0, LZ = 0, OY = 0, DX = 0, DY = 0, DZ = 0;
    function P(x, y, z) {
      var X = x - HALF, Y = y - HALF, Z = z * zs;
      var x1 = X * cam.ca - Y * cam.sa, y1 = X * cam.sa + Y * cam.ca;
      return [cam.cx + x1 * cam.s, cam.cy - (Z * cam.ce + y1 * cam.se) * cam.s, Z * cam.se - y1 * cam.ce];
    }

    /* ---------- drawing helpers ---------- */
    function trace(g, pts, z) {
      g.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i], pz = z == null ? p[2] : z;
        var X = OX + p[0] * KX + p[1] * KY, Y = OY + p[0] * LX + p[1] * LY + pz * LZ;
        if (i) g.lineTo(X, Y); else g.moveTo(X, Y);
      }
    }
    function poly(g, pts, fill, stroke, lw) {
      trace(g, pts);
      g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1; g.stroke(); }
    }
    var NODASH = [];
    function path3(g, pts, z, color, lw, dash, alpha) {
      if (pts.length < 2) return;
      g.save();
      g.globalAlpha = alpha == null ? 1 : alpha;
      trace(g, pts, z);
      g.strokeStyle = color; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round';
      g.setLineDash(dash || NODASH); g.stroke(); g.restore();
    }
    /* canvas text with "_x" subscripts, e.g. 'q_1' */
    /* parsed runs and widths are memoised per string, size and weight (cleared when fonts load) */
    var textMemo = {}, textMemoN = 0;
    function text(g, s, x, y, align, color, weight, size) {
      size = size || 12.5;
      var fMain = (weight || 500) + ' ' + size + 'px ' + FONT, fSub = (weight || 500) + ' ' + (size * 0.74).toFixed(1) + 'px ' + FONT;
      var mk = fMain + '|' + s, m = textMemo[mk];
      g.save();
      g.textBaseline = 'middle'; g.textAlign = 'left';
      g.lineWidth = 3.5; g.strokeStyle = 'rgba(239,241,238,0.92)'; g.lineJoin = 'round';
      if (!m) {
        var runs = String(s).split(/(_[^_\s,)]+)/).filter(Boolean).map(function (r) {
          return r.charAt(0) === '_' && r.length > 1 ? { t: r.slice(1), sub: true } : { t: r, sub: false };
        });
        var wTot = 0;
        runs.forEach(function (r) { g.font = r.sub ? fSub : fMain; r.w = g.measureText(r.t).width; wTot += r.w; });
        if (++textMemoN > 400) { textMemo = {}; textMemoN = 0; }
        m = textMemo[mk] = { runs: runs, w: wTot };
      }
      var cx = align === 'left' ? x : align === 'right' ? x - m.w : x - m.w / 2;
      g.fillStyle = color || C.ink;
      for (var i = 0; i < m.runs.length; i++) {
        var r = m.runs[i];
        g.font = r.sub ? fSub : fMain;
        var yy = r.sub ? y + size * 0.3 : y;
        g.strokeText(r.t, cx, yy);
        g.fillText(r.t, cx, yy);
        cx += r.w;
      }
      g.restore();
    }
    function dot(g, p, color, r) {
      g.save(); g.beginPath(); g.arc(p[0], p[1], r || 5, 0, 7);
      g.fillStyle = color; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); g.restore();
    }
    /* a face list keeps its draw order between frames, so re-sorting a slowly turning view is
       nearly free (the engine's merge sort is adaptive); depth is linear, so a face's mean
       projected depth is just the depth of its centroid */
    function faceList(items) {
      var order = new Array(items.length);
      for (var i = 0; i < items.length; i++) order[i] = i;
      return { items: items, order: order, depth: new Float64Array(items.length), cmp: null };
    }
    function sortDraw(g, L) {
      var it = L.items, dp = L.depth, n = it.length;
      for (var i = 0; i < n; i++) dp[i] = it[i].cx * DX + it[i].cy * DY + it[i].cz * DZ;
      if (!L.cmp) L.cmp = function (a, b) { return dp[a] - dp[b]; };
      L.order.sort(L.cmp);
      var dark = 'rgba(20,24,27,0.16)';
      for (i = 0; i < n; i++) {
        var q = it[L.order[i]];
        trace(g, q.pts); g.closePath();
        g.fillStyle = q.color; g.fill();
        g.strokeStyle = q.color; g.lineWidth = 0.9; g.stroke();
        g.strokeStyle = dark; g.lineWidth = 0.6; g.stroke();
      }
    }
    /* helpers handed to spec hooks: they take real units */
    function api(g, extra) {
      var o = {
        g: g, C: C, ft: cam.flatT, narrow: W < 520, st: st, params: params, text: text, money: money, num: num,
        f: function (x, y) { return spec.f(x, y, params); },
        P: function (x, y, z) { return P(x / sx, y / sy, z); },
        path: function (pts, z, color, lw, dash, alpha) {
          path3(g, pts.map(function (p) { return [p[0] / sx, p[1] / sy, p.length > 2 ? p[2] : 0]; }), z, color, lw, dash, alpha);
        },
        dot: function (x, y, z, color, r) { dot(g, P(x / sx, y / sy, z), color, r); }
      };
      for (var key in extra) o[key] = extra[key];
      return o;
    }

    /* ---------- cached geometry ----------
       Splitting the mesh by the level plane and the wall does not depend on the camera, so it is
       done once per (params, level, wall) and reused while the view turns. Faces that do not
       straddle a cut are passed through whole; only the straddlers are clipped. */
    function split(list, val, lo, hi) {
      var neg = [], pos = [];
      for (var i = 0; i < list.length; i++) {
        var q = list[i], p = q.pts, mn = Infinity, mx = -Infinity;
        for (var j = 0; j < p.length; j++) { var v = val(p[j]); if (v < mn) mn = v; if (v > mx) mx = v; }
        if (mx < 0) neg.push(q);
        else if (mn > 0) pos.push(q);
        else {
          var s = clip(p, val);
          if (s[0]) neg.push(piece(s[0], q.color));
          if (s[1]) pos.push(piece(s[1], q.color));
        }
      }
      return [neg, pos];
    }
    function geometry(lvlZ, WL) {
      var key = pv + '|' + (hasLevel ? lvlZ : '-') + '|' + (WL ? WL.a + ',' + WL.b + ',' + WL.c : '-');
      if (geo && geo.key === key) return geo;
      var byLevel = function (p) { return p[2] - lvlZ; };
      var lv = hasLevel ? split(quads, byLevel) : [quads, []];
      var G = { key: key, plane: [[0, 0, lvlZ], [DOM, 0, lvlZ], [DOM, DOM, lvlZ], [0, DOM, lvlZ]] };
      if (!WL) {
        G.below = faceList(lv[0]); G.above = faceList(lv[1]);
      } else {
        var sv = function (p) { return WL.a * p[0] + WL.b * p[1] - WL.c; };
        var fence = [], e2 = WL.ends, M = 48, i;
        for (i = 0; i < M; i++) {
          var x0 = lerp(e2[0][0], e2[1][0], i / M), y0 = lerp(e2[0][1], e2[1][1], i / M);
          var x1 = lerp(e2[0][0], e2[1][0], (i + 1) / M), y1 = lerp(e2[0][1], e2[1][1], (i + 1) / M);
          fence.push([[x0, y0, 0], [x1, y1, 0], [x1, y1, f(x1, y1)], [x0, y0, f(x0, y0)]]);
        }
        var top = [];
        for (i = 0; i <= 120; i++) {
          var xt = lerp(e2[0][0], e2[1][0], i / 120), yt = lerp(e2[0][1], e2[1][1], i / 120);
          top.push([xt, yt, f(xt, yt)]);
        }
        var side = function (pieces, fenceSide) {
          var s = split(pieces, sv), fparts = [];
          fence.forEach(function (fq) {
            var part = fq;
            if (hasLevel) { var c = clip(fq, byLevel); part = fenceSide < 0 ? c[0] : c[1]; }
            if (part) fparts.push(part);
          });
          return {
            neg: faceList(s[0]), pos: faceList(s[1]), fence: fparts,
            top: top.filter(function (p) { return fenceSide < 0 ? p[2] <= lvlZ : p[2] >= lvlZ; })
          };
        };
        G.lo = side(lv[0], -1);
        if (hasLevel) G.hi = side(lv[1], 1);
      }
      return (geo = G);
    }

    /* ---------- frame ---------- */
    function draw() {
      if (!W) return;
      setCamera();
      var g = ctx, ft = cam.flatT, narrow = W < 520;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      var lvlZ = hasLevel ? st.level : BIG, curves = levelCurves(lvlZ);
      var WL = getWall();
      var main = curves.reduce(function (m, c) { return c.length > m.length ? c : m; }, []);

      /* floor */
      poly(g, [[0, 0, 0], [DOM, 0, 0], [DOM, DOM, 0], [0, DOM, 0]], 'rgba(255,255,255,0.55)', C.line, 1);
      g.save(); g.strokeStyle = C.line; g.lineWidth = 0.8;
      var gx = spec.grid ? spec.grid.x : 2, gy = spec.grid ? spec.grid.y : 2;
      for (var t = gx; t < XM - 1e-9; t += gx) {
        var a1 = P(t / sx, 0, 0), a2 = P(t / sx, DOM, 0);
        g.beginPath(); g.moveTo(a1[0], a1[1]); g.lineTo(a2[0], a2[1]); g.stroke();
      }
      for (t = gy; t < YM - 1e-9; t += gy) {
        var b1 = P(0, t / sy, 0), b2 = P(DOM, t / sy, 0);
        g.beginPath(); g.moveTo(b1[0], b1[1]); g.lineTo(b2[0], b2[1]); g.stroke();
      }
      g.restore();
      (spec.floorLevels || []).forEach(function (L) {
        if (hasLevel && Math.abs(L - st.level) < spec.zMax * 0.035) return;
        levelCurves(L).forEach(function (c) { path3(g, c, 0, C.soft, 1.1, null, 0.5); });
      });
      if (WL) path3(g, WL.ends, 0, WL.curve, 2.2, WL.kind === 'slice' ? [6, 4] : null);
      curves.forEach(function (c) { path3(g, c, 0, C.red, 2.6); });
      if (spec.floor) spec.floor(api(g));
      /* floor axes and ticks */
      path3(g, [[0, 0], [DOM, 0]], 0, C.ink, 1.3);
      path3(g, [[0, 0], [0, DOM]], 0, C.ink, 1.3);
      var tickSize = narrow ? 11 : 12;
      var tk = spec.ticks || { x: [0, 5, 10], y: [0, 5, 10] };
      var o0 = P(0, 0, 0), oX = P(DOM, 0, 0), oY = P(0, DOM, 0);
      var showX = Math.hypot(oX[0] - o0[0], oX[1] - o0[1]) > 70, showY = Math.hypot(oY[0] - o0[0], oY[1] - o0[1]) > 70;
      if (showX) tk.x.forEach(function (v) { var p = P(v / sx, -0.6, 0); text(g, String(v), p[0], p[1], 'center', C.soft, 500, tickSize); });
      if (showY) tk.y.forEach(function (v) { if (v) { var p = P(-0.6, v / sy, 0); text(g, String(v), p[0], p[1], 'center', C.soft, 500, tickSize); } });
      var an = lerp(1.6, 0.8, ft), ax = P(DOM + an, 0, 0), ay = P(0, DOM + an, 0);
      if (showX) text(g, spec.axes.x, ax[0], ax[1], 'center', C.ink, 700, 14);
      if (showY) text(g, spec.axes.y, ay[0], ay[1], 'center', C.ink, 700, 14);

      /* surface layer (offscreen, composited translucent) */
      var o = octx;
      o.setTransform(dpr, 0, 0, dpr, 0, 0);
      o.clearRect(0, 0, W, H);
      var G = geometry(lvlZ, WL);
      var planeA = hasLevel ? 0.16 * (1 - ft) * clamp(st.ghost / 0.4, 0.4, 1) : 0;
      var plane = G.plane;
      var cutLines = function () { for (var ci = 0; ci < curves.length; ci++) path3(o, curves[ci], lvlZ, C.red, 3); };
      if (!WL) {
        sortDraw(o, G.below);
        if (planeA > 0.005) poly(o, plane, 'rgba(122,31,92,' + planeA + ')', 'rgba(122,31,92,' + (planeA * 3) + ')', 1);
        cutLines();
        sortDraw(o, G.above);
      } else {
        var frontPos = (WL.a * -cam.sa + WL.b * -cam.ca) > 0;
        var ghostA = lerp(st.ghost, 1, ft);
        var layer = function (side) {
          var back = frontPos ? side.neg : side.pos, front = frontPos ? side.pos : side.neg;
          sortDraw(o, back);
          for (var fi = 0; fi < side.fence.length; fi++) poly(o, side.fence[fi], WL.fill, null);
          path3(o, side.top, null, WL.curve, 2.6);
          /* the part of the hill in front of the wall is ghosted so the wall reads */
          if (front.items.length && ghostA > 0.01) {
            gctx.setTransform(dpr, 0, 0, dpr, 0, 0); gctx.clearRect(0, 0, W, H);
            sortDraw(gctx, front);
            o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = ghostA; o.drawImage(ghost, 0, 0); o.restore();
          }
        };
        layer(G.lo);
        if (hasLevel) {
          if (planeA > 0.005) poly(o, plane, 'rgba(122,31,92,' + planeA + ')', 'rgba(122,31,92,' + (planeA * 3) + ')', 1);
          cutLines();
          layer(G.hi);
        }
      }
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = lerp(0.9, 0.3, ft);
      g.drawImage(off, 0, 0);
      g.restore();

      /* overlay */
      if (ft < 1) {
        if (hasLevel) {
          /* the dropped curve, faintly through the hill */
          curves.forEach(function (c) { path3(g, c, 0, C.red, 1.6, [5, 4], 0.55 * (1 - ft)); });
          /* drop lines from the cut down to the floor */
          if (main.length > 6) {
            [0.2, 0.5, 0.8].forEach(function (u) {
              var c = main[Math.round(u * (main.length - 1))];
              path3(g, [[c[0], c[1], lvlZ], [c[0], c[1], 0]], null, C.red, 1, [3, 3], 0.6 * (1 - ft));
            });
          }
        }
        /* vertical axis */
        var z0 = P(0, 0, 0), z1 = P(0, 0, spec.zMax);
        g.save(); g.globalAlpha = 1 - ft;
        g.strokeStyle = C.ink; g.lineWidth = 1.3;
        g.beginPath(); g.moveTo(z0[0], z0[1]); g.lineTo(z1[0], z1[1]); g.stroke();
        g.restore();
        if (ft < 0.6) {
          text(g, spec.axes.z, z1[0], z1[1] - 11, 'center', C.ink, 700, 14);
          if (hasLevel) {
            var zl = P(0, 0, lvlZ);
            g.save(); g.fillStyle = C.red; g.beginPath(); g.arc(zl[0], zl[1], 3, 0, 7); g.fill(); g.restore();
          }
        }
      }
      /* diminishing-returns staircase on a slice */
      if (WL && WL.kind === 'slice' && SL.steps && ft < 0.5) {
        var yv = WL.c, stepN = Math.round(XM / SL.steps), prevZ = 0, prevX = 0;
        for (var si = 1; si <= stepN; si++) {
          var xr = si * SL.steps, xi = xr / sx, zN = f(xi, yv), px = prevX / sx;
          path3(g, [[px, yv, prevZ], [xi, yv, prevZ]], null, WL.curve, 1.4, [3, 3], 0.9);
          path3(g, [[xi, yv, prevZ], [xi, yv, zN]], null, WL.curve, 3.2);
          var lp = P(xi, yv, (prevZ + zN) / 2);
          text(g, '+' + fmt(zN - prevZ), lp[0] + 5, lp[1], 'left', WL.curve, 700, narrow ? 11 : 12.5);
          prevZ = zN; prevX = xr;
        }
      }
      if (spec.overlay) spec.overlay(api(g, { wall: WL ? WL.kind : null }));
      if (WL) {
        var op = wallPeak(WL), pt = P(op.ix, op.iy, ft > 0.5 ? 0 : op.z), pf = P(op.ix, op.iy, 0);
        if (ft < 0.5) path3(g, [[op.ix, op.iy, op.z], [op.ix, op.iy, 0]], null, WL.curve, 1.2, [3, 3], 0.8);
        dot(g, pt, WL.curve, 5.5); dot(g, pf, WL.curve, 3.5);
        var lab = WL.kind === 'budget'
          ? (spec.budget.peakLabel ? spec.budget.peakLabel(op) : 'Optimum (' + fmt(op.x) + ', ' + fmt(op.y) + ')')
          : (SL.peakLabel ? SL.peakLabel(op, st.slice) : 'Peak');
        var onRight = pt[0] < W * 0.62;
        /* a minimum sits at the bottom of a U, so its label goes underneath, clear of the curve */
        text(g, lab, pt[0] + (onRight ? 10 : -10), pt[1] + (SEEK < 0 ? 18 : -14), onRight ? 'left' : 'right', WL.curve, 700, narrow ? 12 : 13);
      }
      if (!st.touched) text(g, 'Drag to rotate', 10, 14, 'left', C.soft, 500, 12);
    }

    /* text updates (readout, caption) are coalesced into the next frame, and skipped when unchanged */
    var textDirty = false, lastReadout = null, lastCap = null;
    function refresh() { textDirty = true; schedule(); }
    function refreshNow() { updateText(); schedule(); }
    function updateText() {
      textDirty = false;
      var WL = getWall(), pk = WL ? wallPeak(WL) : null;
      var info = { slice: st.slice, wall: WL ? WL.kind : null, peak: pk, flags: st.flags, fmt: fmt, money: money, num: num };
      var h = spec.readout(hasLevel ? st.level : null, params, info);
      if (WL && WL.kind === 'budget') h += ' ' + spec.budget.readout(pk, params, fmt);
      if (WL && WL.kind === 'slice' && SL.readout) h += ' ' + SL.readout(pk, st.slice, params);
      if (h !== lastReadout) { readout.innerHTML = h; lastReadout = h; }
      var v = curView();
      if (v && v.caption && !cap.hidden) {
        var c = typeof v.caption === 'function' ? v.caption(info) : v.caption;
        if (c !== lastCap || cap.innerHTML === '') { cap.innerHTML = c; lastCap = c; }
      }
    }
    function curView() {
      for (var i = 0; i < views.length; i++) if (views[i].id === st.view) return views[i];
      return null;
    }

    /* ---------- loop ----------
       One requestAnimationFrame per figure at most, and only while something is moving: input,
       a camera tween, drag inertia, a key glide, a level glide or the opening sway. Every motion
       is driven by elapsed time, so it looks the same at 60, 120 or 144 Hz. Figures off screen
       skip drawing and catch up when they scroll back in. */
    var raf = 0, TW = ['yaw', 'tilt', 'zoom', 'fw', 'ghost', 'fit'];
    function schedule() { if (!raf) raf = requestAnimationFrame(frame); }
    function frame(now) {
      raf = 0;
      var dt = st.lastT ? clamp(now - st.lastT, 1, 64) : 16.7;
      st.lastT = now;
      var again = false, k;
      if (st.tween) {
        var tw = st.tween, u = clamp((now - tw.t0) / tw.dur, 0, 1), e = ease(u);
        for (k = 0; k < TW.length; k++) st[TW[k]] = lerp(tw.a[TW[k]], tw.b[TW[k]], e);
        st.fp = [lerp(tw.a.fp[0], tw.b.fp[0], e), lerp(tw.a.fp[1], tw.b.fp[1], e), lerp(tw.a.fp[2], tw.b.fp[2], e)];
        if (u >= 1) st.tween = null; else again = true;
      } else if (st.spin) {
        /* exact integral of an exponentially decaying velocity over dt: frame-rate independent */
        var sp = st.spin, dec = Math.exp(-dt / SPIN_TAU), gain = SPIN_TAU * (1 - dec);
        st.yaw += sp.vy * gain;
        var nt = st.tilt + sp.vt * gain;
        st.tilt = clamp(nt, 4, 90);
        if (st.tilt !== nt) sp.vt = 0;
        sp.vy *= dec; sp.vt *= dec;
        if (Math.abs(sp.vy) < 0.003 && Math.abs(sp.vt) < 0.003) st.spin = null; else again = true;
      } else if (st.glide) {
        var gl = st.glide, kk = 1 - Math.exp(-dt / 65);
        st.yaw += (gl.yaw - st.yaw) * kk; st.tilt += (gl.tilt - st.tilt) * kk;
        if (Math.abs(gl.yaw - st.yaw) < 0.02 && Math.abs(gl.tilt - st.tilt) < 0.02) {
          st.yaw = gl.yaw; st.tilt = gl.tilt; st.glide = null;
        } else again = true;
      } else if (st.auto && st.visible) {
        /* the opening sway: a few gentle swings, then it eases to rest on the home view */
        st.autoT += dt;
        var full = SWAY * SWAY_FULL, end = SWAY * (SWAY_FULL + SWAY_FADE), env = 1;
        if (st.autoT >= end) { st.auto = false; st.yaw = baseYaw; }
        else {
          if (st.autoT > full) { var w = (st.autoT - full) / (end - full); env = 1 - w * w * (3 - 2 * w); }
          st.yaw = baseYaw + 11 * env * Math.sin(st.autoT / SWAY * 2 * Math.PI);
          again = true;
        }
      }
      if (st.lt) {
        var lt = st.lt, lu = clamp((performance.now() - lt.t0) / lt.dur, 0, 1);
        st.level = lerp(lt.from, lt.to, ease(lu));
        if (lvl) lvl.set(st.level);
        textDirty = true;
        if (lu >= 1) st.lt = null; else again = true;
      }
      if (textDirty) updateText();
      if (st.visible) { draw(); st.stale = false; } else st.stale = true;
      if (again) schedule(); else st.lastT = 0;
    }
    function stopAuto() { if (st.auto) { st.auto = false; } }
    function tweenTo(b) {
      var a = {};
      TW.forEach(function (key) { a[key] = st[key]; if (b[key] == null) b[key] = st[key]; });
      a.fp = st.fp.slice(); b.fp = b.fp || st.fp.slice();
      /* keep the focus point from swinging when the focus weight starts at zero */
      if (a.fw < 0.001) a.fp = b.fp.slice();
      b.yaw = b.yaw + 360 * Math.round((st.yaw - b.yaw) / 360);
      st.spin = null; st.glide = null;
      st.tween = { t0: performance.now(), dur: REDUCE() ? 1 : 900, a: a, b: b };
      schedule();
    }
    function markView(id) {
      st.view = id;
      for (var key in viewBtns) viewBtns[key].setAttribute('aria-pressed', String(key === id));
    }
    function goView(id) {
      var v = null;
      views.forEach(function (w) { if (w.id === id) v = w; });
      if (!v) return;
      stopAuto(); interact(true);
      if (id === 'home') {
        if (st.wall === 'slice' && !(SL && SL.always)) setWall(null);
        markView(id); cap.hidden = true; cap.innerHTML = '';
        tweenTo({ yaw: home.yaw, tilt: home.tilt, zoom: 1, fw: 0, ghost: 0.4, fit: 0 });
        refreshNow();
        return;
      }
      if (v.wall !== undefined) setWall(v.wall);
      if (v.slice != null && sls) { st.slice = v.slice; sls.set(v.slice); }
      if (v.flags) for (var fk in v.flags) {
        st.flags[fk] = v.flags[fk];
        if (togBtns[fk]) togBtns[fk].setAttribute('aria-pressed', String(v.flags[fk]));
      }
      var WL = getWall();
      var yaw = v.yaw === 'wall' ? (WL ? wallYaw(WL) : home.yaw) + (v.yawOffset || 0) : v.yaw == null ? st.yaw : v.yaw;
      if (id === 'above') yaw = 0;
      var fp = null, fw = 0;
      if (v.focus) {
        var pk = WL ? wallPeak(WL) : null;
        var fpt = v.focus({ peak: pk, level: st.level, slice: st.slice, wall: WL });
        if (fpt) { fp = [fpt[0] / sx, fpt[1] / sy, fpt[2]]; fw = 1; }
      }
      markView(id);
      cap.hidden = !v.caption;
      tweenTo({ yaw: yaw, tilt: v.tilt, zoom: v.zoom || 1, fw: fw, fp: fp, ghost: v.ghost == null ? 0.4 : v.ghost,
                fit: v.fit != null ? v.fit : v.yaw === 'wall' ? 1 : 0 });
      if (v.level != null && hasLevel) animateLevel(typeof v.level === 'function' ? v.level({ peak: wallPeak() }) : v.level);
      refreshNow();
    }

    /* ---------- input ---------- */
    var drag = null;
    function interact(keepView) {
      stopAuto();
      if (!st.touched) { st.touched = true; }
      if (!keepView && st.view) { markView(null); cap.hidden = true; }
    }
    function halt() { st.tween = null; st.spin = null; st.glide = null; }
    cv.addEventListener('pointerdown', function (ev) {
      interact(); halt();
      drag = { x: ev.clientX, y: ev.clientY, id: ev.pointerId, hist: [[ev.timeStamp, st.yaw, st.tilt]] };
      try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
      cv.classList.add('drag'); ev.preventDefault();
      schedule();
    });
    cv.addEventListener('pointermove', function (ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      drag.x = ev.clientX; drag.y = ev.clientY;
      st.yaw += dx * 0.45;
      st.tilt = clamp(st.tilt + dy * 0.35, 4, 90);
      /* recent (time, yaw, tilt) samples give a release velocity for the inertia */
      var hs = drag.hist; hs.push([ev.timeStamp, st.yaw, st.tilt]);
      while (hs.length > 2 && ev.timeStamp - hs[0][0] > 90) hs.shift();
      schedule();
    });
    function endDrag(ev, fling) {
      if (!drag) return;
      var hs = drag.hist, last = hs[hs.length - 1], first = hs[0];
      drag = null; cv.classList.remove('drag');
      if (!fling || REDUCE() || !ev || ev.timeStamp - last[0] > 60) return;
      var span = last[0] - first[0];
      if (span < 12) return;
      var vy = clamp((last[1] - first[1]) / span, -SPIN_MAX, SPIN_MAX), vt = clamp((last[2] - first[2]) / span, -SPIN_MAX, SPIN_MAX);
      if (Math.abs(vy) + Math.abs(vt) < 0.02) return;
      st.spin = { vy: vy, vt: vt * 0.6 };
      schedule();
    }
    cv.addEventListener('pointerup', function (ev) { endDrag(ev, true); });
    cv.addEventListener('pointercancel', function (ev) { endDrag(ev, false); });
    /* arrow keys glide to the next step instead of jumping; repeated presses add up */
    cv.addEventListener('keydown', function (ev) {
      var k = ev.key, dy = 0, dt = 0;
      if (k === 'ArrowLeft') dy = -6;
      else if (k === 'ArrowRight') dy = 6;
      else if (k === 'ArrowUp') dt = -4;
      else if (k === 'ArrowDown') dt = 4;
      else return;
      interact(); ev.preventDefault();
      var gl = st.glide || { yaw: st.yaw, tilt: st.tilt };
      st.tween = null; st.spin = null;
      gl.yaw += dy; gl.tilt = clamp(gl.tilt + dt, 4, 90);
      if (REDUCE()) { st.yaw = gl.yaw; st.tilt = gl.tilt; st.glide = null; } else st.glide = gl;
      schedule();
    });

    /* ---------- sizing / visibility ----------
       The backing store is sized in whole device pixels (devicePixelRatio, capped at 2 so 3x
       phones do not pay 9x the fill cost) and the CSS box is set to match exactly, so the
       canvas is never resampled and stays crisp at 125% and 150% display scaling. */
    function resize() {
      var rw = stage.getBoundingClientRect().width;
      if (!rw) return;
      var d = Math.min(window.devicePixelRatio || 1, 2);
      var pw = Math.max(1, Math.floor(rw * d + 0.01));
      var ph = Math.round(Math.round(Math.min(rw * (rw < 520 ? 0.94 : 0.74), 620)) * d);
      if (W && pw === cv.width && ph === cv.height && d === dpr) return;
      W = pw / d; H = ph / d; dpr = d;
      cv.width = off.width = ghost.width = pw;
      cv.height = off.height = ghost.height = ph;
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      watchDpr();
      draw(); st.stale = false;
    }
    var mq = null;
    function onDpr() { resize(); }
    function watchDpr() {
      if (!window.matchMedia) return;
      if (mq) { if (mq.removeEventListener) mq.removeEventListener('change', onDpr); else mq.removeListener(onDpr); }
      mq = matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
      if (mq.addEventListener) mq.addEventListener('change', onDpr); else mq.addListener(onDpr);
    }
    var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(stage);
    window.addEventListener('resize', resize);
    var io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(function (en) {
      st.visible = en[en.length - 1].isIntersecting;
      if (st.visible && (st.stale || st.auto || st.tween || st.spin || st.glide || st.lt)) schedule();
    }, { rootMargin: '80px 0px' }) : null;
    if (io) io.observe(cv);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { textMemo = {}; textMemoN = 0; draw(); });
    resize();
    refreshNow();

    return {
      setFlat: function (on) { goView(on ? 'above' : 'home'); },
      setView: function (yaw, tilt) { stopAuto(); halt(); st.yaw = yaw; st.tilt = clamp(tilt, 4, 90); schedule(); },
      goView: goView,
      views: views.map(function (v) { return v.id; }),
      destroy: function () {
        if (ro) ro.disconnect(); if (io) io.disconnect();
        window.removeEventListener('resize', resize);
        if (mq) { if (mq.removeEventListener) mq.removeEventListener('change', onDpr); else mq.removeListener(onDpr); }
        cancelAnimationFrame(raf); raf = -1; el.innerHTML = '';
      }
    };
  }

  /* ---------- specs ---------- */
  var specs = {
    utility: {
      ariaLabel: 'Rotatable 3D utility hill for U = X to the alpha times Y to the one minus alpha. Drag or use arrow keys to rotate.',
      f: function (x, y, p) { return Math.pow(x, p.alpha) * Math.pow(y, 1 - p.alpha); },
      params: { alpha: 0.5 },
      contour: 'ray',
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
      },
      views: [
        { id: 'slice', label: 'See the slice', yaw: 45, tilt: 11, wall: null,
          caption: 'Side-on to the cutting plane: the plane slices through the hill, the red edge of the cut is the indifference curve, and the cap poking above it holds every bundle the consumer likes more.' },
        { id: 'budget', label: 'Look along the budget line', yaw: 'wall', tilt: 6, zoom: 1.08, wall: 'budget', ghost: 0.22,
          level: function (c) { return c.peak.z; },
          focus: function (c) { return c.peak ? [c.peak.x, c.peak.y, c.peak.z * 0.55] : null; },
          caption: 'Square-on to the budget fence, the budget line becomes a single hump; the cut rises to just touch its top, the best bundle the consumer can afford.' },
        { id: 'above', label: 'From above',
          caption: 'From above the hill flattens into the indifference map you draw by hand: the red curve is the current slice and the faint ones are other utility levels.' }
      ]
    },
    /* Week 5: Maria's meal-prep kitchen (Example 5.1, Fig 5.2): q = sqrt(K L), L cooks, K oven-hours,
       q in hundreds of meals. Isocost fence at w = 4, r = 1, C = 16 (Chapter 6, Example 6.2): its top
       is A = (2, 8), q = 4. The slice holds oven time at K-bar = 8 (Fig 5.1). */
    production: {
      ariaLabel: 'Rotatable 3D production hill for Maria\u2019s kitchen, output q equals the square root of K times L, over cooks L and oven-hours K. Drag or use arrow keys to rotate.',
      f: function (x, y) { return Math.sqrt(x * y); },
      params: {},
      contour: 'ray',
      domain: { x: 8, y: 16 },
      grid: { x: 1, y: 2 },
      ticks: { x: [0, 2, 4, 6, 8], y: [0, 4, 8, 12, 16] },
      zMax: 12,
      axes: { x: 'L', y: 'K', z: 'q' },
      level: { label: 'Output level q', min: 1, max: 11, step: 0.1, value: 4 },
      floorLevels: [2, 4, 6],
      readout: function (L) {
        return '<b>q = ' + fmt(L) + '</b> (' + Math.round(L * 100) + ' meals): every mix of cooks and oven-hours on the red isoquant makes the same output.' +
          (Math.abs(L - 4) < 0.05 ? ' A = (2, 8), B = (4, 4) and C = (8, 2) all lie on it.' : '');
      },
      budget: {
        px: 4, py: 1, I: 16,
        toggleLabel: 'Isocost fence', snapLabel: 'Raise q to the top',
        peakLabel: function (o) { return 'A = (' + fmt(o.x) + ', ' + fmt(o.y) + ')'; },
        readout: function (o, p, fmt) {
          return 'With w = 4, r = 1 and C = 16 ($1,600 a day), the most output the fence allows is at <em>L = ' +
            fmt(o.x) + ', K = ' + fmt(o.y) + '</em>, where q = ' + fmt(o.z) + ': bundle A, the cheapest way to make 400 meals (Chapter 6).';
        }
      },
      slice: {
        label: 'Oven-hours held at K\u0304 =', min: 2, max: 16, step: 2, value: 8, steps: 2,
        color: C.gold, fill: 'rgba(226,204,170,0.78)',
        fmt: function (v) { return String(Math.round(v)); },
        peakLabel: function (o, K) { return 'K\u0304 = ' + Math.round(K) + ', L = 8: q = ' + fmt(o.z); },
        readout: function (o, K) {
          var a = Math.sqrt(2 * K), b = Math.sqrt(8 * K) - Math.sqrt(6 * K);
          return 'Holding oven time at <i>K\u0304 = ' + Math.round(K) + '</i>, the first 2 cooks make ' + Math.round(a * 100) +
            ' meals but the last 2 add only ' + Math.round(b * 100) + ': diminishing marginal product of labor.';
        }
      },
      overlay: function (A) {
        var z = A.ft > 0.5 ? 0 : 4, pts = [[2, 8, 'A'], [4, 4, 'B'], [8, 2, 'C']];
        if (A.wall && A.ft <= 0.5) return;   /* the fence and slice views have their own marks */
        pts.forEach(function (p) {
          A.dot(p[0], p[1], z, C.ink, 4.5);
          if (!A.wall || A.ft > 0.5) { var s = A.P(p[0], p[1], z); A.text(A.g, p[2], s[0] + 8, s[1] - 8, 'left', C.ink, 700, A.narrow ? 12 : 13); }
        });
      },
      views: [
        { id: 'slice', label: 'See the isoquant', yaw: 45, tilt: 11, wall: null,
          caption: 'Side-on to the cutting plane: the red edge of the cut is the isoquant, every mix of cooks and oven-hours that makes exactly this much output. At q = 4 it runs through A, B and C.' },
        { id: 'budget', label: 'Look along the isocost line', yaw: 'wall', tilt: 6, zoom: 1.08, wall: 'budget', ghost: 0.22,
          level: function (c) { return c.peak.z; },
          focus: function (c) { return c.peak ? [c.peak.x, c.peak.y, c.peak.z * 0.55] : null; },
          caption: 'Square-on to the isocost fence 4L + K = 16, the line becomes one hump; the cut rises to just touch its top, q = 4 at A = (2, 8), the most output $1,600 can buy.' },
        { id: 'dr', label: 'Diminishing marginal product', yaw: 'wall', tilt: 5, zoom: 1.05, wall: 'slice', ghost: 0.05,
          focus: function (c) { return [4, c.slice, 4]; },
          caption: function (c) {
            return 'Oven time is fixed at K\u0304 = ' + Math.round(c.slice) + ' and Maria adds cooks in equal steps of 2: each step adds less output than the one before, so the gold total product curve flattens (Fig 5.1).';
          } },
        { id: 'above', label: 'From above',
          caption: 'From above, the hill becomes the isoquant map of Fig 5.2: each ring of the hill is one output level, with A, B and C on the q = 4 isoquant.' }
      ]
    },

    /* Week 10: the course's own duopoly, P = 120 - Q, MC = 0 (Fig 10.1). */
    cournot: {
      ariaLabel: 'Rotatable 3D surface of firm A profit over its own output qA and the rival output qB, with demand P = 120 minus total output and zero cost. Drag or use arrow keys to rotate.',
      f: function (qA, qB) { return qA * Math.max(0, 120 - qA - qB); },
      params: {},
      domain: { x: 60, y: 60 },
      grid: { x: 10, y: 10 },
      ticks: { x: [0, 20, 40, 60], y: [0, 20, 40, 60] },
      zMax: 3600,
      view: { yaw: 214, tilt: 30 },
      axes: { x: 'q_A', y: 'q_B', z: '\u03c0_A' },
      floorLevels: [800, 1600, 2400, 3200],
      toggles: [{ key: 'br2', label: 'Add firm B\u2019s best response', value: false }],
      slice: {
        always: true, label: 'Firm B makes q<sub>B</sub> =', min: 0, max: 60, step: 1, value: 20,
        color: C.red, fill: 'rgba(232,200,194,0.78)',
        fmt: function (v) { return String(Math.round(v)); },
        peakLabel: function (o) { return 'Best response q_A = ' + Math.round(o.x); },
        readout: function (o, qB) {
          var r = Math.round(qB);
          return 'Firm B makes <b>q<sub>B</sub> = ' + r + '</b>. Firm A\u2019s profit curve for that q<sub>B</sub> peaks at <em>q<sub>A</sub> = ' +
            fmt(60 - r / 2).replace('.0', '') + '</em>, its best response 60 &minus; q<sub>B</sub>/2, earning ' + money(o.z) + '.' +
            (r === 40 ? ' At q<sub>B</sub> = 40 the best response is also 40: neither firm wants to move, the Cournot-Nash equilibrium.' : '');
        }
      },
      readout: function () { return ''; },
      floor: function (A) {
        /* firm A's best response on the floor */
        A.path([[60, 0], [30, 60]], 0, C.plum, 2.4);
        if (A.st.flags.br2) {
          A.path([[0, 60], [60, 30]], 0, C.teal, 2.4);
          A.dot(40, 40, 0, C.ink, 5);
          if (A.st.tilt > 40) {
            var n = A.P(40, 40, 0);
            A.text(A.g, 'Nash (40, 40)', n[0] + 9, n[1] + 14, 'left', C.ink, 700, A.narrow ? 12 : 13);
          }
          var t2 = A.P(12, 50, 0);
          if (A.st.tilt > 15) A.text(A.g, 'BR_B', t2[0], t2[1], 'center', C.teal, 700, 13);
        }
        var t1 = A.P(40, 55, 0);
        if (A.st.tilt > 15) A.text(A.g, 'BR_A', t1[0], t1[1], 'center', C.plum, 700, 13);
        /* where the slice meets the best response, on the floor */
        var qB = A.st.slice;
        A.dot(60 - qB / 2, qB, 0, C.plum, 3.5);
      },
      overlay: function (A) {
        /* the ridge: firm A's best response drawn on the surface */
        var ridge = [], q2s = A.st.slice;
        var back = [], front = [];
        for (var i = 0; i <= 60; i++) {
          var qA = 60 - i / 2;
          var p = [qA, i, A.f(qA, i)];
          ridge.push(p);
          (i >= q2s ? back : front).push(p);
        }
        var cut = A.st.ghost < 0.3;
        A.path(back, null, C.plum, 2.8, null, (cut ? 0.35 : 1) * (1 - 0.6 * A.ft));
        A.path(front, null, C.plum, 2.8, null, (cut ? 0.2 : 1) * (1 - 0.6 * A.ft));
      },
      views: [
        { id: 'q1', label: 'Look along q<sub>A</sub>', yaw: 'wall', tilt: 5, zoom: 1.05, ghost: 0.04,
          focus: function (c) { return [30, c.slice, 1900]; },
          caption: 'Square-on to the slice, firm A\u2019s profit for this q<sub>B</sub> is one hump, and the top of the hump is firm A\u2019s best response. Move the q<sub>B</sub> slider and watch the top slide along the plum ridge.' },
        { id: 'ridge', label: 'Follow the ridge', yaw: 63.43, tilt: 14, fit: 1, ghost: 0.4,
          caption: 'Side-on to the plum ridge, which joins the top of every slice: it is firm A\u2019s best-response line lifted onto the profit hill, and it slopes down because the more firm B makes, the less firm A should make and the less it earns.' },
        { id: 'above', label: 'From above', flags: { br2: true },
          caption: 'From above you get the textbook Cournot diagram: firm A\u2019s best response runs through the top of each faint isoprofit curve, and it crosses firm B\u2019s best response at the Nash equilibrium, 40 units each.' }
      ]
    },

    /* Week 8: third-degree price discrimination, textbook Example 8.6 (Fig 8.9): group 1 P1 = 100 - Q1 (less elastic),
       group 2 P2 = 50 - Q2/2 (more elastic), MC = 20. One price (Example 8.7) is the fence: $43.33, $1,633.33. */
    pricedisc: {
      ariaLabel: 'Rotatable 3D profit hill for a monopolist selling to two groups of buyers, profit over Q1 and Q2. Drag or use arrow keys to rotate.',
      f: function (q1, q2) { return (80 - q1) * q1 + (30 - q2 / 2) * q2; },
      params: {},
      domain: { x: 80, y: 60 },
      grid: { x: 10, y: 10 },
      ticks: { x: [0, 20, 40, 60, 80], y: [0, 20, 40, 60] },
      zMax: 2300,
      view: { yaw: 18, tilt: 26 },
      axes: { x: 'Q_1', y: 'Q_2', z: '\u03c0' },
      level: { label: 'Profit level', min: 100, max: 2040, step: 10, value: 1200, fmt: function (v) { return money(v); } },
      floorLevels: [500, 1000, 1500, 2000],
      readout: function (L) {
        return '<b>Profit = ' + money(L) + '</b>: every pair of quantities on the red ring earns the same profit. The hill tops out at ' +
          money(2050) + ' with Q<sub>1</sub> = 40 and Q<sub>2</sub> = 30.';
      },
      budget: {
        px: 2, py: -1, I: 100,
        toggleLabel: 'One-price fence', snapLabel: 'Raise profit to the top',
        peakLabel: function (o) { return 'One price: ' + money(o.z); },
        readout: function (o) {
          var P = 100 - o.x;
          return 'Charging both groups one price keeps you on the fence (Q<sub>2</sub> = 2Q<sub>1</sub> &minus; 100). Its top is <em>P = ' +
            '$' + P.toFixed(2) + ', profit ' + money(o.z) + '</em>, ' + money(2050 - o.z) + ' short of the peak.';
        }
      },
      slice: {
        label: 'Group 2 quantity Q<sub>2</sub> =', min: 0, max: 60, step: 1, value: 30,
        color: C.gold, fill: 'rgba(226,204,170,0.78)',
        fmt: function (v) { return String(Math.round(v)); },
        peakLabel: function (o) { return 'Q_1 = ' + Math.round(o.x) + ', P_1 = $' + Math.round(100 - o.x); },
        readout: function (o, q2) {
          return 'Holding <i>Q<sub>2</sub> = ' + Math.round(q2) + '</i>, profit peaks at <em>Q<sub>1</sub> = 40</em> (P<sub>1</sub> = $60), where MR<sub>1</sub> = 100 &minus; 2Q<sub>1</sub> = 20 = MC, whatever Q<sub>2</sub> is.';
        }
      },
      overlay: function (A) {
        var pk = A.P(40, 30, A.ft > 0.5 ? 0 : 2050);
        A.dot(40, 30, A.ft > 0.5 ? 0 : 2050, C.ink, 5);
        if (!A.wall || A.ft > 0.5) A.text(A.g, 'Peak: MR_1 = MR_2 = MC', pk[0] + 10, pk[1] - 14, 'left', C.ink, 700, A.narrow ? 12 : 13);
      },
      views: [
        { id: 'm1', label: 'Group 1 alone', yaw: 'wall', tilt: 5, zoom: 1.05, wall: 'slice', slice: 30, ghost: 0.05,
          focus: function () { return [40, 30, 1150]; },
          caption: 'Square-on to a slice at fixed Q<sub>2</sub>, profit from group 1 is one hump peaking at Q<sub>1</sub> = 40. Slide Q<sub>2</sub>: the hump rises and falls but its peak never moves, so each group can be priced on its own.' },
        { id: 'fence', label: 'Look along the one-price line', yaw: 'wall', tilt: 7, wall: 'budget', ghost: 0.3,
          level: function (c) { return c.peak.z; },
          caption: 'Square-on to the one-price fence: its top, $1,633, sits on the cutting plane while the hill behind rises to $2,050, and that gap is what price discrimination earns.' },
        { id: 'above', label: 'From above',
          caption: 'From above, the rings are isoprofit curves centred on the peak at Q<sub>1</sub> = 40, Q<sub>2</sub> = 30, the point where MR<sub>1</sub> = MR<sub>2</sub> = MC.' }
      ]
    },

    /* Week 6: the bakery chain of Fig 6.6. LAC = 0.25q^2 - 4q + 25; plant s (named by the output where
       its ATC touches LAC) has ATC_s(q) = LAC(s) + (0.5s - 4)(q - s) + 1.25(q - s)^2 = LAC(q) + (q - s)^2.
       So the valley floor runs along q = s and is LAC itself, lowest ($9) at the efficient scale q* = 8.
       The surface is squeezed smoothly under a $40 lid (within a cent below $25) so the walls fit. */
    lrac: {
      ariaLabel: 'Rotatable 3D surface of average cost over output q and plant size s for the textbook bakery chain. Each fixed-plant slice is a short-run ATC curve, and the floor of the valley is long-run average cost, LAC. Drag or use arrow keys to rotate.',
      f: function (q, s) {
        var lac = 0.25 * q * q - 4 * q + 25, ac = lac + (q - s) * (q - s);
        return ac / Math.pow(1 + Math.pow(ac / 40, 12), 1 / 12);
      },
      params: {},
      seek: 'min',
      domain: { x: 16, y: 16 },
      grid: { x: 2, y: 2 },
      ticks: { x: [0, 4, 8, 12, 16], y: [0, 4, 8, 12, 16] },
      zMax: 40,
      view: { yaw: 206, tilt: 28 },
      axes: { x: 'q', y: 's', z: 'ATC' },
      floorLevels: [10, 13, 18, 26],
      toggles: [{ key: 'plants', label: 'Fig 6.6 plants, s = 3, 4, 8, 12', value: false }],
      readout: function () {
        return 'Long-run average cost is the floor of the valley, <b>LAC = 0.25q<sup>2</sup> &minus; 4q + 25</b>: in the long run the chain builds the plant that suits each output (s = q), and LAC is lowest, <b>$9</b>, at the efficient scale q* = 8.';
      },
      slice: {
        label: 'Plant size s =', min: 2, max: 14, step: 1, value: 4,
        color: C.gold, fill: 'rgba(226,204,170,0.78)',
        fmt: function (v) { return String(Math.round(v)); },
        peakLabel: function (o) { return 'ATC low: $' + o.z.toFixed(2) + ' at q = ' + fmt(o.x); },
        readout: function (o, s) {
          var k = Math.round(s), lac = 0.25 * k * k - 4 * k + 25;
          var side = k < 8 ? 'on the falling part of this ATC, left of its own lowest point' : k > 8 ? 'on the rising part of this ATC, right of its own lowest point' : 'at the very bottom of this ATC, the efficient scale';
          return 'With the plant fixed at <i>s = ' + k + '</i>, short-run ATC is a U, lowest at <em>q = ' + fmt(o.x) + ', $' + o.z.toFixed(2) + '</em>. It touches LAC at q = ' + k +
            ' ($' + lac.toFixed(2) + '), ' + side + '.';
        }
      },
      floor: function (A) {
        A.path([[0, 0], [16, 16]], 0, C.plum, 2, [6, 4], 0.9);
      },
      overlay: function (A) {
        var i, fade = A.wall ? 0.55 : 1, lac = function (q) { return 0.25 * q * q - 4 * q + 25; };
        if (A.st.flags.plants) {
          [3, 4, 8, 12].forEach(function (s) {
            var pts = [];
            for (i = 0; i <= 320; i++) { var q = 0.05 * i, v = lac(q) + (q - s) * (q - s); if (v < 34) pts.push([q, s, A.f(q, s)]); }
            A.path(pts, null, C.gold, 2.2, null, fade * (1 - 0.5 * A.ft));
          });
        }
        var floorPts = [];
        for (i = 0; i <= 160; i++) { var x = 0.1 * i; floorPts.push([x, x, A.f(x, x)]); }
        A.path(floorPts, null, C.plum, 3, null, fade * (1 - 0.4 * A.ft));
        A.dot(8, 8, A.ft > 0.5 ? 0 : 9, C.ink, 4.5);
        if (A.ft < 0.5) {
          var lp = A.P(8, 8, 9);
          A.text(A.g, 'LAC, min $9 at q* = 8', lp[0] + 8, lp[1] + 18, 'left', C.plum, 700, A.narrow ? 12 : 13);
        }
      },
      views: [
        { id: 'plant', label: 'One plant size', yaw: 'wall', tilt: 5, zoom: 1.05, wall: 'slice', ghost: 0.05,
          focus: function (c) { return [8, c.slice, 20]; },
          caption: function (c) {
            var k = Math.round(c.slice);
            return 'With the plant fixed at s = ' + k + ', average cost along the slice is a U, the short-run ATC. It touches the valley floor (LAC) at q = ' + k +
              (k < 8 ? ', but its own lowest point lies further right: left of the efficient scale the touch is on the falling part of the U (Table 6.1).' : k > 8 ? ', but its own lowest point lies further left: right of the efficient scale the touch is on the rising part of the U.' : ', at the very bottom of the U: only at the efficient scale q* = 8 does LAC touch an ATC at its minimum.');
          } },
        { id: 'envelope', label: 'See the envelope', yaw: 0, tilt: 0.4, fit: 1, wall: null, ghost: 0.4, flags: { plants: true },
          caption: 'Looking straight along the plant-size axis, every short-run U lines up and the bottom edge of the whole surface is the U-shaped LAC: the lower envelope of the short-run ATC curves, as in Fig 6.6. Its lowest point, $9 at q* = 8, is the efficient scale.' },
        { id: 'above', label: 'From above',
          caption: 'From above, the plum line q = s is the plant built for each output, and the rings are average-cost levels centered on the efficient scale: plant 8 making q* = 8 at $9 a dozen.' }
      ]
    },

    /* Week 10: Stackelberg on the course's duopoly (Fig 10.4): P = 120 - Q, MC = 0. The leader's
       profit surface is the Cournot one; firm B's reply qB = 60 - qA/2 is the fence it must stand on.
       Fence top: qA = 60, qB = 30, P = $30, $1,800 (Cournot: 40 each, $1,600).
       Domain stops at qB = 40 so qA + qB never passes 120 (no kink where profit hits zero). */
    stackelberg: {
      ariaLabel: 'Rotatable 3D surface of the leader profit over its own output qA and the follower output qB, with demand P = 120 minus total output and zero cost, and a fence along the follower best response. Drag or use arrow keys to rotate.',
      f: function (qA, qB) { return qA * Math.max(0, 120 - qA - qB); },
      params: {},
      domain: { x: 80, y: 40 },
      grid: { x: 10, y: 10 },
      ticks: { x: [0, 20, 40, 60, 80], y: [0, 20, 40] },
      zMax: 3600,
      view: { yaw: 214, tilt: 30 },
      axes: { x: 'q_A', y: 'q_B', z: '\u03c0_A' },
      floorLevels: [800, 1600, 1800, 2800],
      readout: function () { return ''; },
      budget: {
        on: true, px: 0.5, py: 1, I: 60,
        color: C.teal, fill: 'rgba(47,111,126,0.30)',
        toggleLabel: 'Firm B\u2019s reply fence',
        peakLabel: function (o) { return 'Leader: q_A = ' + Math.round(o.x) + ', ' + money(o.z); },
        readout: function (o) {
          return 'If firm A moves first, firm B answers with its best response q<sub>B</sub> = 60 &minus; q<sub>A</sub>/2, so firm A can only stand on the teal fence. Its top is <em>q<sub>A</sub> = ' +
            Math.round(o.x) + ', q<sub>B</sub> = ' + Math.round(o.y) + ', P = $' + Math.round(120 - o.x - o.y) + ', profit ' + money(o.z) +
            '</em>, above the Cournot point (40, 40) at $1,600.';
        }
      },
      floor: function (A) {
        A.path([[60, 0], [40, 40]], 0, C.plum, 2.2);
        if (A.st.tilt > 15) {
          var t1 = A.P(56, 9, 0);
          A.text(A.g, 'BR_A', t1[0] + 12, t1[1], 'left', C.plum, 700, 13);
        }
        A.dot(40, 40, 0, C.ink, 3.5);
      },
      overlay: function (A) {
        /* firm A's own best-response ridge, and the Cournot point where it crosses the fence */
        var ridge = [];
        for (var i = 0; i <= 40; i++) { var qA = 60 - i / 2; ridge.push([qA, i, A.f(qA, i)]); }
        A.path(ridge, null, C.plum, 2.6, null, (A.wall ? (A.st.ghost < 0.3 ? 0.3 : 0.6) : 1) * (1 - 0.6 * A.ft));
        var z = A.ft > 0.5 ? 0 : 1600, p = A.P(40, 40, z);
        A.dot(40, 40, z, C.ink, 4.5);
        A.text(A.g, 'Cournot $1,600', p[0] + 10, p[1] + 17, 'left', C.ink, 700, A.narrow ? 12 : 13);
      },
      views: [
        { id: 'fence', label: 'Look along firm B\u2019s reply', yaw: 'wall', tilt: 6, zoom: 1.3, wall: 'budget', ghost: 0.06,
          focus: function () { return [60, 30, 1000]; },
          caption: 'Square-on to firm B\u2019s best response, firm A\u2019s profit along it is one hump. The leader climbs to its top, q<sub>A</sub> = 60, and earns $1,800; the Cournot point, where the plum ridge crosses the fence, is lower at $1,600.' },
        { id: 'ridge', label: 'Ridge vs fence', yaw: 75.96, tilt: 16, fit: 1, ghost: 0.4, wall: 'budget',
          caption: 'Side-on to the plum ridge (firm A\u2019s best response if it moved second) with the teal fence behind it: they meet only at the Cournot point. Moving first lets firm A leave its own ridge and pick the best spot on firm B\u2019s fence instead.' },
        { id: 'above', label: 'From above',
          caption: 'From above you get the textbook Stackelberg picture: the leader picks the point on firm B\u2019s best response that touches the highest isoprofit curve, (60, 30), instead of the Cournot crossing at (40, 40).' }
      ]
    },

    /* Week 11: the course's cap on two plants (Example 11.5, Fig 11.5): abatement a_A, a_B; MAC_A = 2a_A, MAC_B = 8a_B,
       so total cost is a_A^2 + 4 a_B^2; the target a_A + a_B = 100 is the fence. Cheapest: A 80, B 20,
       $8,000, both MACs $160 (the permit price); equal shares cost $12,500. */
    abatement: {
      ariaLabel: 'Rotatable 3D bowl of total cleanup cost over the tons abated by plant A, a_A, and plant B, a_B, with a fence along the target of 100 tons in total. Drag or use arrow keys to rotate.',
      f: function (a, b) { return a * a + 4 * b * b; },
      params: {},
      seek: 'min',
      domain: { x: 100, y: 60 },
      grid: { x: 20, y: 20 },
      ticks: { x: [0, 20, 40, 60, 80], y: [0, 20, 40, 60] },
      zMax: 24400,
      view: { yaw: 24, tilt: 30 },
      axes: { x: 'a_A', y: 'a_B', z: 'Cost' },
      level: { label: 'Total cost', min: 500, max: 24000, step: 100, value: 12500, fmt: function (v) { return money(v); } },
      floorLevels: [4000, 8000, 16000],
      readout: function (L) {
        return '<b>Cost = ' + money(L) + '</b>: every split of the cleanup on the red ring costs the two plants the same in total.';
      },
      budget: {
        on: true, px: 1, py: 1, I: 100,
        toggleLabel: '100-ton target', snapLabel: 'Lower the cost onto the target',
        peakLabel: function (o) { return 'Cheapest: ' + money(o.z); },
        readout: function (o) {
          return 'Cutting 100 tons in total keeps you on the fence. Its lowest point is <em>a<sub>A</sub> = ' + Math.round(o.x) + ', a<sub>B</sub> = ' + Math.round(o.y) +
            ', ' + money(o.z) + '</em>, where both plants\u2019 next ton costs $' + Math.round(2 * o.x) + ' (MAC<sub>A</sub> = MAC<sub>B</sub> = \u03bb, the permit price). Equal cuts (50 each) cost $12,500.';
        }
      },
      overlay: function (A) {
        var z = A.ft > 0.5 ? 0 : 12500, p = A.P(50, 50, z);
        A.dot(50, 50, z, C.ink, 4.5);
        if (A.ft < 0.5 || !A.wall) A.text(A.g, 'Equal shares $12,500', p[0] + 10, p[1] - 12, 'left', C.ink, 700, A.narrow ? 12 : 13);
      },
      views: [
        { id: 'fence', label: 'Look along the target', yaw: 'wall', tilt: 6, zoom: 1.05, wall: 'budget', ghost: 0.2,
          level: function (c) { return c.peak.z; },
          focus: function () { return [70, 30, 9000]; },
          caption: 'Square-on to the 100-ton fence, total cost along it is a U. The cost plane drops until it just touches the bottom: plant A abates a<sub>A</sub> = 80 tons, plant B a<sub>B</sub> = 20, for $8,000, where each plant\u2019s next ton costs $160 (Fig 11.5).' },
        { id: 'above', label: 'From above',
          caption: 'From above, the rings are splits with the same total cost. The cheapest way to hit the target is where a ring just touches the fence, which is where MAC<sub>A</sub> = MAC<sub>B</sub>.' }
      ]
    }
  };

  window.Surface3D = { mount: mount, specs: specs };
})();
