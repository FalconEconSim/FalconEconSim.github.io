/* surface3d.js : dependency-free rotatable 3D surface figures for EC224.
 *
 *   Surface3D.mount(el, spec)  -> controller { setFlat(bool), setView(yaw, tilt), goView(id), destroy() }
 *   Surface3D.specs.utility     Week 2, Cobb-Douglas utility hill + indifference curves
 *   Surface3D.specs.production  Week 5, Cobb-Douglas production hill + isoquants + diminishing returns
 *   Surface3D.specs.cournot     Week 10, firm 1's profit over (q1, q2) + best-response ridge
 *   Surface3D.specs.pricedisc   Week 8, two-market monopoly profit over (Q1, Q2) + one-price fence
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
      level: hasLevel ? spec.level.value : BIG, wall: SL && SL.always ? 'slice' : null,
      slice: SL ? SL.value : 0, flags: {}, view: 'home',
      tween: null, auto: !matchMedia('(prefers-reduced-motion: reduce)').matches,
      autoT0: performance.now(), visible: true, touched: false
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
      spec.level.fmt || fmt, function (v) { st.level = v; refresh(); }) : null;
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
    function animateLevel(target) {
      if (!hasLevel) return;
      var from = st.level, to = clamp(Math.round(target * 10) / 10, spec.level.min, spec.level.max), t0 = performance.now();
      (function step(now) {
        var u = clamp((now - t0) / 600, 0, 1);
        st.level = lerp(from, to, ease(u));
        lvl.set(st.level);
        refresh();
        if (u < 1) requestAnimationFrame(step);
      })(t0);
    }

    /* ---------- model ---------- */
    var zs = BOXH / spec.zMax;
    function f(x, y) { return spec.f(x * sx, y * sy, params); }  /* internal coords in, real z out */
    var quads = [], grid = null, GM = 64, cCache = {};
    function buildSurface() {
      quads = []; grid = null; cCache = {};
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
      if (spec.contour === 'ray') return rayCurve(level);
      var key = level.toFixed(4);
      if (cCache[key]) return cCache[key];
      if (!grid) {
        grid = [];
        for (var i = 0; i <= GM; i++) {
          grid[i] = [];
          for (var j = 0; j <= GM; j++) grid[i][j] = f(i * DOM / GM, j * DOM / GM);
        }
      }
      var keys = Object.keys(cCache);
      if (keys.length > 40) cCache = {};
      return (cCache[key] = marching(grid, GM, DOM / GM, level));
    }

    /* the active vertical wall: {a, b, c, ends, kind} in internal coords, a x + b y = c */
    function getWall() {
      if (st.wall === 'budget' && spec.budget) {
        var B = spec.budget, a = B.px * sx, b = B.py * sy, c = B.I;
        var e = lineInBox(a, b, c, DOM, DOM);
        return e ? { a: a, b: b, c: c, ends: e, kind: 'budget', curve: C.plum, fill: 'rgba(122,31,92,0.40)' } : null;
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
      var e = wl.ends, best = null;
      for (var i = 0; i <= 2000; i++) {
        var t = i / 2000, x = lerp(e[0][0], e[1][0], t), y = lerp(e[0][1], e[1][1], t), z = f(x, y);
        if (!best || z > best.z) best = { ix: x, iy: y, z: z, t: t };
      }
      var lo = Math.max(0, best.t - 1 / 2000), hi = Math.min(1, best.t + 1 / 2000);
      var at = function (u) { return f(lerp(e[0][0], e[1][0], u), lerp(e[0][1], e[1][1], u)); };
      for (var it = 0; it < 40; it++) {
        var m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
        if (at(m1) < at(m2)) lo = m1; else hi = m2;
      }
      var tb = (lo + hi) / 2, zb = at(tb);
      if (zb >= best.z) best = { ix: lerp(e[0][0], e[1][0], tb), iy: lerp(e[0][1], e[1][1], tb), z: zb };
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
    /* canvas text with "_x" subscripts, e.g. 'q_1' */
    function text(g, s, x, y, align, color, weight, size) {
      size = size || 12.5;
      var runs = String(s).split(/(_[^_\s,)]+)/).filter(Boolean).map(function (r) {
        return r.charAt(0) === '_' && r.length > 1 ? { t: r.slice(1), sub: true } : { t: r, sub: false };
      });
      g.save();
      g.textBaseline = 'middle'; g.textAlign = 'left';
      g.lineWidth = 3.5; g.strokeStyle = 'rgba(239,241,238,0.92)'; g.lineJoin = 'round';
      var fMain = (weight || 500) + ' ' + size + 'px ' + FONT, fSub = (weight || 500) + ' ' + (size * 0.74).toFixed(1) + 'px ' + FONT;
      var wTot = 0;
      runs.forEach(function (r) { g.font = r.sub ? fSub : fMain; r.w = g.measureText(r.t).width; wTot += r.w; });
      var cx = align === 'left' ? x : align === 'right' ? x - wTot : x - wTot / 2;
      runs.forEach(function (r) {
        g.font = r.sub ? fSub : fMain;
        var yy = r.sub ? y + size * 0.3 : y;
        g.strokeText(r.t, cx, yy);
        g.fillStyle = color || C.ink; g.fillText(r.t, cx, yy);
        cx += r.w;
      });
      g.restore();
    }
    function dot(g, p, color, r) {
      g.save(); g.beginPath(); g.arc(p[0], p[1], r || 5, 0, 7);
      g.fillStyle = color; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); g.restore();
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
      var below = [], above = [];
      quads.forEach(function (q) {
        if (!hasLevel) { below.push(q); return; }
        var s = clip(q.pts, function (p) { return p[2] - lvlZ; });
        if (s[0]) below.push({ pts: s[0], color: q.color });
        if (s[1]) above.push({ pts: s[1], color: q.color });
      });
      var planeA = hasLevel ? 0.16 * (1 - ft) * clamp(st.ghost / 0.4, 0.4, 1) : 0;
      var plane = [[0, 0, lvlZ], [DOM, 0, lvlZ], [DOM, DOM, lvlZ], [0, DOM, lvlZ]];
      var cutLines = function () { curves.forEach(function (c) { path3(o, c, lvlZ, C.red, 3); }); };
      if (!WL) {
        sortDraw(o, below);
        if (planeA > 0.005) poly(o, plane, 'rgba(122,31,92,' + planeA + ')', 'rgba(122,31,92,' + (planeA * 3) + ')', 1);
        cutLines();
        sortDraw(o, above);
      } else {
        var sv = function (p) { return WL.a * p[0] + WL.b * p[1] - WL.c; };
        var frontPos = (WL.a * -cam.sa + WL.b * -cam.ca) > 0;
        var fence = [], e2 = WL.ends, M = 48;
        for (var i = 0; i < M; i++) {
          var x0 = lerp(e2[0][0], e2[1][0], i / M), y0 = lerp(e2[0][1], e2[1][1], i / M);
          var x1 = lerp(e2[0][0], e2[1][0], (i + 1) / M), y1 = lerp(e2[0][1], e2[1][1], (i + 1) / M);
          fence.push([[x0, y0, 0], [x1, y1, 0], [x1, y1, f(x1, y1)], [x0, y0, f(x0, y0)]]);
        }
        var top = [];
        for (i = 0; i <= 120; i++) {
          var xt = lerp(e2[0][0], e2[1][0], i / 120), yt = lerp(e2[0][1], e2[1][1], i / 120);
          top.push([xt, yt, f(xt, yt)]);
        }
        var ghostA = lerp(st.ghost, 1, ft);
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
            var part = fq;
            if (hasLevel) { var s = clip(fq, function (p) { return p[2] - lvlZ; }); part = fenceSide < 0 ? s[0] : s[1]; }
            if (part) poly(o, part, WL.fill, null);
          });
          var seg = top.filter(function (p) { return fenceSide < 0 ? p[2] <= lvlZ : p[2] >= lvlZ; });
          path3(o, seg, null, WL.curve, 2.6);
          /* the part of the hill in front of the wall is ghosted so the wall reads */
          if (front.length && ghostA > 0.01) {
            gctx.setTransform(dpr, 0, 0, dpr, 0, 0); gctx.clearRect(0, 0, W, H);
            sortDraw(gctx, front);
            o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = ghostA; o.drawImage(ghost, 0, 0); o.restore();
          }
        };
        layer(below, -1);
        if (hasLevel) {
          if (planeA > 0.005) poly(o, plane, 'rgba(122,31,92,' + planeA + ')', 'rgba(122,31,92,' + (planeA * 3) + ')', 1);
          cutLines();
          layer(above, 1);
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
        text(g, lab, pt[0] + (onRight ? 10 : -10), pt[1] - 14, onRight ? 'left' : 'right', WL.curve, 700, narrow ? 12 : 13);
      }
      if (!st.touched) text(g, 'Drag to rotate', 10, 14, 'left', C.soft, 500, 12);
    }

    function refresh() {
      var WL = getWall(), pk = WL ? wallPeak(WL) : null;
      var info = { slice: st.slice, wall: WL ? WL.kind : null, peak: pk, flags: st.flags, fmt: fmt, money: money, num: num };
      var h = spec.readout(hasLevel ? st.level : null, params, info);
      if (WL && WL.kind === 'budget') h += ' ' + spec.budget.readout(pk, params, fmt);
      if (WL && WL.kind === 'slice' && SL.readout) h += ' ' + SL.readout(pk, st.slice, params);
      readout.innerHTML = h;
      var v = curView();
      if (v && v.caption && !cap.hidden) cap.innerHTML = typeof v.caption === 'function' ? v.caption(info) : v.caption;
      schedule();
    }
    function curView() {
      for (var i = 0; i < views.length; i++) if (views[i].id === st.view) return views[i];
      return null;
    }

    /* ---------- loop ---------- */
    var raf = 0, TW = ['yaw', 'tilt', 'zoom', 'fw', 'ghost', 'fit'];
    function schedule() { if (!raf) raf = requestAnimationFrame(frame); }
    function frame(now) {
      raf = 0;
      var again = false;
      if (st.tween) {
        var tw = st.tween, u = clamp((now - tw.t0) / tw.dur, 0, 1), e = ease(u);
        TW.forEach(function (key) { st[key] = lerp(tw.a[key], tw.b[key], e); });
        st.fp = [0, 1, 2].map(function (i) { return lerp(tw.a.fp[i], tw.b.fp[i], e); });
        if (u >= 1) st.tween = null; else again = true;
      } else if (st.auto && st.visible) {
        st.yaw = baseYaw + 11 * Math.sin((now - st.autoT0) / 4200 * 2 * Math.PI);
        again = true;
      }
      draw();
      if (again) schedule();
    }
    function stopAuto() { if (st.auto) { st.auto = false; } }
    function tweenTo(b) {
      var a = {};
      TW.forEach(function (key) { a[key] = st[key]; if (b[key] == null) b[key] = st[key]; });
      a.fp = st.fp.slice(); b.fp = b.fp || st.fp.slice();
      /* keep the focus point from swinging when the focus weight starts at zero */
      if (a.fw < 0.001) a.fp = b.fp.slice();
      b.yaw = b.yaw + 360 * Math.round((st.yaw - b.yaw) / 360);
      var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      st.tween = { t0: performance.now(), dur: reduce ? 1 : 900, a: a, b: b };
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
        refresh();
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
      refresh();
    }

    /* ---------- input ---------- */
    var drag = null;
    function interact(keepView) {
      stopAuto();
      if (!st.touched) { st.touched = true; }
      if (!keepView && st.view) { markView(null); cap.hidden = true; }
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
      setFlat: function (on) { goView(on ? 'above' : 'home'); },
      setView: function (yaw, tilt) { stopAuto(); st.tween = null; st.yaw = yaw; st.tilt = clamp(tilt, 4, 90); schedule(); },
      goView: goView,
      views: views.map(function (v) { return v.id; }),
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
    production: {
      ariaLabel: 'Rotatable 3D production hill for Q = 2 times L to the one half times K to the one half. Drag or use arrow keys to rotate.',
      f: function (x, y) { return 2 * Math.sqrt(x * y); },
      params: {},
      contour: 'ray',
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
      },
      slice: {
        label: 'Capital held at K', min: 1, max: 9, step: 1, value: 4, steps: 2,
        color: C.gold, fill: 'rgba(226,204,170,0.78)',
        fmt: function (v) { return String(Math.round(v)); },
        peakLabel: function (o, K) { return 'K = ' + Math.round(K) + ', L = 10: Q = ' + fmt(o.z); },
        readout: function (o, K) {
          var a = 2 * Math.sqrt(2 * K), b = 2 * Math.sqrt(10 * K) - 2 * Math.sqrt(8 * K);
          return 'Holding <i>K = ' + Math.round(K) + '</i>, the first 2 workers add ' + fmt(a) +
            ' units of output but the last 2 add only ' + fmt(b) + ': the marginal product of labour falls.';
        }
      },
      views: [
        { id: 'slice', label: 'See the isoquant', yaw: 45, tilt: 11, wall: null,
          caption: 'Side-on to the cutting plane: the red edge of the cut is the isoquant, every mix of L and K that makes exactly this much output.' },
        { id: 'budget', label: 'Look along the isocost line', yaw: 'wall', tilt: 6, zoom: 1.08, wall: 'budget', ghost: 0.22,
          level: function (c) { return c.peak.z; },
          focus: function (c) { return c.peak ? [c.peak.x, c.peak.y, c.peak.z * 0.55] : null; },
          caption: 'Square-on to the isocost fence, the line becomes one hump; the cut rises to just touch its top, the most output this budget can buy.' },
        { id: 'dr', label: 'Diminishing returns', yaw: 'wall', tilt: 5, zoom: 1.05, wall: 'slice', ghost: 0.05,
          focus: function (c) { return [5, c.slice, 7]; },
          caption: function (c) {
            return 'Capital is fixed at K = ' + Math.round(c.slice) + ' and labour grows in equal steps of 2: each step adds less output than the one before, so the gold curve flattens.';
          } },
        { id: 'above', label: 'From above',
          caption: 'From above, the hill becomes the isoquant map from Week 5: each ring of the hill is one output level.' }
      ]
    },

    /* Week 10: the course's own duopoly, P = 120 - Q, MC = 0 (Fig 10.1). */
    cournot: {
      ariaLabel: 'Rotatable 3D surface of firm 1 profit over its own output q1 and the rival output q2, with demand P = 120 minus total output and zero cost. Drag or use arrow keys to rotate.',
      f: function (q1, q2) { return q1 * Math.max(0, 120 - q1 - q2); },
      params: {},
      domain: { x: 60, y: 60 },
      grid: { x: 10, y: 10 },
      ticks: { x: [0, 20, 40, 60], y: [0, 20, 40, 60] },
      zMax: 3600,
      view: { yaw: 214, tilt: 30 },
      axes: { x: 'q_1', y: 'q_2', z: '\u03c0_1' },
      floorLevels: [800, 1600, 2400, 3200],
      toggles: [{ key: 'br2', label: 'Add firm 2\u2019s best response', value: false }],
      slice: {
        always: true, label: 'Firm 2 makes q<sub>2</sub> =', min: 0, max: 60, step: 1, value: 20,
        color: C.red, fill: 'rgba(232,200,194,0.78)',
        fmt: function (v) { return String(Math.round(v)); },
        peakLabel: function (o) { return 'Best response q_1 = ' + Math.round(o.x); },
        readout: function (o, q2) {
          var r = Math.round(q2);
          return 'Firm 2 makes <b>q<sub>2</sub> = ' + r + '</b>. Firm 1\u2019s profit curve for that q<sub>2</sub> peaks at <em>q<sub>1</sub> = ' +
            fmt(60 - r / 2).replace('.0', '') + '</em>, its best response 60 &minus; q<sub>2</sub>/2, earning ' + money(o.z) + '.' +
            (r === 40 ? ' At q<sub>2</sub> = 40 the best response is also 40: neither firm wants to move, the Cournot-Nash equilibrium.' : '');
        }
      },
      readout: function () { return ''; },
      floor: function (A) {
        /* firm 1's best response on the floor */
        A.path([[60, 0], [30, 60]], 0, C.plum, 2.4);
        if (A.st.flags.br2) {
          A.path([[0, 60], [60, 30]], 0, C.teal, 2.4);
          A.dot(40, 40, 0, C.ink, 5);
          if (A.st.tilt > 40) {
            var n = A.P(40, 40, 0);
            A.text(A.g, 'Nash (40, 40)', n[0] + 9, n[1] + 14, 'left', C.ink, 700, A.narrow ? 12 : 13);
          }
          var t2 = A.P(12, 50, 0);
          if (A.st.tilt > 15) A.text(A.g, 'BR_2', t2[0], t2[1], 'center', C.teal, 700, 13);
        }
        var t1 = A.P(40, 55, 0);
        if (A.st.tilt > 15) A.text(A.g, 'BR_1', t1[0], t1[1], 'center', C.plum, 700, 13);
        /* where the slice meets the best response, on the floor */
        var q2 = A.st.slice;
        A.dot(60 - q2 / 2, q2, 0, C.plum, 3.5);
      },
      overlay: function (A) {
        /* the ridge: firm 1's best response drawn on the surface */
        var ridge = [], q2s = A.st.slice;
        var back = [], front = [];
        for (var i = 0; i <= 60; i++) {
          var q1 = 60 - i / 2;
          var p = [q1, i, A.f(q1, i)];
          ridge.push(p);
          (i >= q2s ? back : front).push(p);
        }
        var cut = A.st.ghost < 0.3;
        A.path(back, null, C.plum, 2.8, null, (cut ? 0.35 : 1) * (1 - 0.6 * A.ft));
        A.path(front, null, C.plum, 2.8, null, (cut ? 0.2 : 1) * (1 - 0.6 * A.ft));
      },
      views: [
        { id: 'q1', label: 'Look along q<sub>1</sub>', yaw: 'wall', tilt: 5, zoom: 1.05, ghost: 0.04,
          focus: function (c) { return [30, c.slice, 1900]; },
          caption: 'Square-on to the slice, firm 1\u2019s profit for this q<sub>2</sub> is one hump, and the top of the hump is firm 1\u2019s best response. Move the q<sub>2</sub> slider and watch the top slide along the plum ridge.' },
        { id: 'ridge', label: 'Follow the ridge', yaw: 63.43, tilt: 14, fit: 1, ghost: 0.4,
          caption: 'Side-on to the plum ridge, which joins the top of every slice: it is firm 1\u2019s best-response line lifted onto the profit hill, and it slopes down because the more firm 2 makes, the less firm 1 should make and the less it earns.' },
        { id: 'above', label: 'From above', flags: { br2: true },
          caption: 'From above you get the textbook Cournot diagram: firm 1\u2019s best response runs through the top of each faint isoprofit curve, and it crosses firm 2\u2019s best response at the Nash equilibrium, 40 units each.' }
      ]
    },

    /* Week 8: the course's airline (Fig 8.9): business P1 = 100 - Q1, leisure P2 = 50 - Q2/2, MC = 20. */
    pricedisc: {
      ariaLabel: 'Rotatable 3D profit hill for a monopolist selling in two markets, profit over Q1 and Q2. Drag or use arrow keys to rotate.',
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
          return 'Charging one price in both markets keeps you on the fence (Q<sub>2</sub> = 2Q<sub>1</sub> &minus; 100). Its top is <em>P = ' +
            '$' + P.toFixed(2) + ', profit ' + money(o.z) + '</em>, ' + money(2050 - o.z) + ' short of the peak.';
        }
      },
      slice: {
        label: 'Leisure seats Q<sub>2</sub> =', min: 0, max: 60, step: 1, value: 30,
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
        { id: 'm1', label: 'Business market alone', yaw: 'wall', tilt: 5, zoom: 1.05, wall: 'slice', slice: 30, ghost: 0.05,
          focus: function () { return [40, 30, 1150]; },
          caption: 'Square-on to a slice at fixed Q<sub>2</sub>, profit from business seats is one hump peaking at Q<sub>1</sub> = 40. Slide Q<sub>2</sub>: the hump rises and falls but its peak never moves, so each market can be priced on its own.' },
        { id: 'fence', label: 'Look along the one-price line', yaw: 'wall', tilt: 7, wall: 'budget', ghost: 0.3,
          level: function (c) { return c.peak.z; },
          caption: 'Square-on to the one-price fence: its top, $1,633, sits on the cutting plane while the hill behind rises to $2,050, and that gap is what price discrimination earns.' },
        { id: 'above', label: 'From above',
          caption: 'From above, the rings are isoprofit curves centred on the peak at Q<sub>1</sub> = 40, Q<sub>2</sub> = 30, the point where MR<sub>1</sub> = MR<sub>2</sub> = MC.' }
      ]
    }
  };

  window.Surface3D = { mount: mount, specs: specs };
})();
