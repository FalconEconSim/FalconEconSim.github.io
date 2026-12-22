/* Week 3 figures as predict-then-see specs on the shared kit (../kit/kit.js, README there).
 * Economics lives in models.js; verify.js checks every randomized draw.
 * Defaults are the textbook's Chapter 3 examples (Maria, Jordan, the rice family): see models.js.
 * Colors follow the fig31 / fig32 films: budget lines orange (the original line in 3.2 blue),
 * indifference curves purple, demand curves blue, answers in ink. Plum always means "you".
 * 3.1 and 3.3 stack two panels in one SVG (choice on top, demand below, same X axis): see stack(). */
(function () {
  'use strict';
  var C = Kit.C, num = Kit.num, money = Kit.money, clamp = Kit.clamp, lerp = Kit.lerp, G = Kit.G, K = Kit.K, snapTo = Kit.snapTo;
  var M = window.W3, PLUM = C.plum;
  var BUD = C.orange, BUDT = C.tOrange, IC = C.purple, ICT = C.tPurple, ICF = '#c9c0e2', DEM = C.blue, DEMT = C.tBlue, VAL = C.tBlue;
  var AX = { xtitle: 'Good X', ytitle: 'Good Y' };
  var PX = 'P<sub>X</sub>', PY = 'P<sub>Y</sub>';

  function pt(x, y, dp) { return '(' + num(x, dp == null ? 2 : dp) + ', ' + num(y, dp == null ? 2 : dp) + ')'; }
  function signed(v, dp) { var s = num(v, dp == null ? 2 : dp); return s === '0' || s.charAt(0) === '-' ? s : '+' + s; }
  function uCD(a) { return 'X<sup>' + num(a, 2) + '</sup>Y<sup>' + num(1 - a, 2) + '</sup>'; }
  function segLabel(D, s, x1, y1, x2, y2, fracs, o) {
    var c = []; fracs.forEach(function (t) { c.push.apply(c, D.along(function () { return lerp(y1, y2, t); }, [lerp(x1, x2, t)], o && o.d, o && o.pref)); });
    return D.label(s, c, Object.assign({ size: D.S.fs }, o || {}));
  }
  // nearest x on y = fn(x) to a pointer at data (X, Y), measured in pixels
  function nearX(S, fn, a, b, X, Y) {
    var pts = G.sample(fn, a, b, 400).map(function (p) { return p && p[1] >= 0 && p[1] <= S.Y ? p : null; });
    var n = G.nearest(X, Y, pts, (S.x1 - S.x0) / S.X, (S.y0 - S.y1) / S.Y);
    return n.x == null ? null : n.x;
  }
  function youTag(f, D, x, y, s) { if (f.ghostOn() && f.gOp() > 0.5) D.near(x, y, s || 'you', { c: PLUM, size: D.S.ss, op: 0.85, ring: 70 }); }
  var fixed = Kit.fixed;
  function dol(v, dp) { return '$' + fixed(v, dp == null ? 2 : dp); }
  // is a handle that passes test() being dragged or keyed? (hide a static label that repeats its tag)
  function busy(f, test) { var d = f.drag; return !!((d && d.kind === 'handle' && test(d.h)) || (f.kbd && f._kh && test(f._kh))); }
  // rule 3 snap for a utility level: a power of ten near U / 40 (as week 2)
  function uStep(U) { return Math.pow(10, Math.floor(Math.log10(U / 40))); }

  /* ---------- two stacked panels in one frame ----------
   * The kit's data space is 0..100 in y. The top panel (good Y) sits on [tl, 100], the bottom panel
   * (price of X) on [0, bh], with a gap between them for the top panel's X ticks. X is shared, so a
   * bundle drops straight down onto its demand point. The domain carries Yt / yts (top) and P / ps
   * (bottom); dom.ys is huge so the kit draws no y ticks of its own. */
  function stack(f, S) {
    // in 3.3's Explore the bottom panel can be the Engel curve: income (0..EI) on its vertical axis
    var d = f.dom, eg = !!(f.exploring && f.ex && f.ex.engel), P = eg ? M.income.EI : d.P, ps = eg ? M.income.eis : d.ps;
    var ph = S.y0 - S.y1, gap = (S.narrow ? 70 : 78) / ph * 100, bh = (100 - gap) * 0.44, tl = bh + gap;
    return { gap: gap, bh: bh, tl: tl, P: P, ps: ps,
      ty: function (y) { return tl + y / d.Yt * (100 - tl); },
      by: function (p) { return p / P * bh; },
      iy: function (Y) { return (Y - tl) / (100 - tl) * d.Yt; },
      ip: function (Y) { return Y / bh * P; } };
  }
  function stackAxes(f, S, D, T, o) {
    var d = f.dom, fs = S.narrow ? 15 : 16, ts = S.narrow ? 16 : 17, s = '', v, yb = S.y(T.tl), yt = S.y(T.bh);
    var tick = function (x1, y1, x2, y2) { return K.pline(x1, y1, x2, y2, { c: C.soft, w: 2, cap: 'butt' }); };
    var lab = function (x, y, t, a) { return K.text(x, y, t, { size: fs, weight: 500, c: C.soft, anchor: a, hw: 5 }); };
    s += '<rect x="' + (S.x0 - 5) + '" y="' + (yb + 2).toFixed(1) + '" width="10" height="' + Math.max(0, yt - yb - 8).toFixed(1) + '" fill="' + C.paper + '"/>';
    s += K.pline(S.x0, yb, S.x1 + 4, yb, { c: C.ink, w: 2.5, cap: 'square' });
    for (v = d.xs; v <= d.X + 1e-9; v += d.xs) { var x = S.x(v); s += tick(x, yb, x, yb + 6) + lab(x, yb + 25, num(v, 2), 'middle'); }
    s += lab(S.x0 - 8, yb + 22, '0', 'end');
    for (v = d.yts; v <= d.Yt + 1e-9; v += d.yts) { var y = S.y(T.ty(v)); s += tick(S.x0 - 6, y, S.x0, y) + lab(S.x0 - 10, y + 5.5, num(v, 2), 'end'); }
    for (v = T.ps; v <= T.P + 1e-9; v += T.ps) { var y2 = S.y(T.by(v)); s += tick(S.x0 - 6, y2, S.x0, y2) + lab(S.x0 - 10, y2 + 5.5, num(v, 2), 'end'); }
    s += K.text(S.x1, yb + 50, o.ttitle || 'Good X', { size: ts, weight: 600, c: C.soft, anchor: 'end', halo: false });
    s += K.text(4, yt - 18, o.btitle || 'Price of X ($)', { size: ts, weight: 600, c: C.soft, anchor: 'start', halo: false });
    D.L.rect(S.x0 - 4, yb, S.x1 - S.x0 + 8, 30); D.L.rect(S.x1 - 120, yb + 30, 124, 26); D.L.rect(0, yt - 40, 190, 30);
    D.add('over', s);
  }
  // rule 1 / 2 in stacked panels: the kit's data y is the frame (0..100), so map it back to the panel under
  // it: { top: true, y: good Y } or { top: false, p: price of X }, null in the gap between the panels
  function panelAt(f, Yf) {
    var T = stack(f, f.S);
    if (Yf >= T.tl - 1e-6) return { top: true, y: Math.max(0, T.iy(Yf)) };
    if (Yf <= T.bh + 1e-6) return { top: false, p: Math.max(0, T.ip(Yf)) };
    return null;
  }
  // rounded to the shown decimals, so every value computed from them matches the text
  function r1(v) { return Math.round(v * 10) / 10; }
  function topText(x, y) { return 'X = ' + fixed(x, 1) + ', Y = ' + fixed(y, 1); }
  function botText(x, p) { return 'X = ' + fixed(x, 1) + ', P_X = ' + dol(p); }
  // fallback tag for any handle without its own: coordinates in the panel's own units
  // hover guides stop at the hovered panel's own axes (the top panel's quantity axis sits at frame y = tl)
  function stackGuides(f, x, Yf) { var q = panelAt(f, Yf); return { x: 0, y: q && q.top ? stack(f, f.S).tl : 0 }; }
  function stackCoords(f, x, y) { var q = panelAt(f, y); return !q ? null : q.top ? topText(x, q.y) : botText(x, q.p); }
  // the pull curve in the top panel: data <-> frame y, extent of the top panel
  function topPull(o) {
    return Kit.pull(Object.assign({ X: function (f) { return f.dom.X; }, Y: function (f) { return f.dom.Yt; },
      ty: function (f, y) { return stack(f, f.S).ty(y); }, iy: function (f, Y) { return Math.max(0, stack(f, f.S).iy(Y)); },
      // keep the dashed curve out of the gap and the demand panel (the frame clip is the whole stack)
      draw: function (f, S, D, L, P) {
        var tl = stack(f, S).tl;
        D.path(P.map(function (q) { return q && q[1] >= tl ? q : null; }), { c: C.plum, w: 4, dash: '11 7', op: 0.95 });
      } }, o));
  }
  // two panels share one frame: handles carry their own tags, the coords fallback maps frame units back (rule 1)
  function stackSpec(o) { return Object.assign({ aspect: 1.1, maxH: 820, narrowAspect: 1.8, coords: stackCoords }, o); }

  /* =====================================================================
     3.1  Two-panel demand derivation (has a film)
     ===================================================================== */
  // a placed point that stays in its own panel: top = {x, y} in goods, bottom = {x, p} quantity and price
  function placeIn(key, top) {
    return function (f, X, Y) {
      var T = stack(f, f.S), d = f.dom;
      if (top ? Y < T.tl - 1.5 : Y > T.bh + 1.5) return;   // a tap in the other panel does nothing
      if (top) f.g[key] = { x: clamp(snapTo(X, 0.5), 0.5, d.X), y: clamp(snapTo(T.iy(Y), 0.5), 0, d.Yt) };
      else f.g[key] = { x: clamp(snapTo(X, 0.5), 0.5, d.X), p: clamp(snapTo(T.ip(Y), 0.25), 0.25, d.P) };
    };
  }
  function f31Words(p) { return p.P1 < p.P0 ? 'falls' : 'rises'; }
  // rule 3: an indifference curve she can pull until it just touches the new budget line (top panel).
  // Starts inside (cutting the line); a tool, the answer is still her tap.
  var pull31 = topPull({ key: 'ic', name: 'U', active: true,
    curve: function (f, U) { return function (x) { return M.derive.ic(f.p, U, x); }; },
    levelAt: function (f, x, y) { return M.util.cdU(f.p.a, x, Math.max(y, 1e-6)); },
    range: function (f) { return [0.3 * f.sol.U1, 1.9 * f.sol.U1]; },
    start: function (f) { return 0.72 * f.sol.U1; },
    step: function (f) { return uStep(f.sol.U1); } });
  function f31Top(f, x, y) { var p = f.p; return topText(x, y) + '\nU = ' + fixed(M.util.cdU(p.a, x, y), 2) + ', costs ' + money(p.P1 * x + p.Py * y); }
  var f31 = stackSpec({
    key: 'f31', num: '3.2', book: 'Textbook Fig 3.1', topic: 'Two-panel demand derivation', short: 'Deriving demand', model: M.derive,
    axes: { xtitle: 'Rides, X', ytitle: 'Coffees, Y' },
    film: { name: 'fig31-demand', label: 'Animation: building a demand curve', title: 'Watch first, 36 seconds',
      caption: 'The price of a ride falls from $3 to $2 to $1. Each time the budget line pivots outward, Maria\'s best bundle moves right (10, 15, then 30 rides), and that bundle drops straight down onto her demand curve below.' },
    question: function (f) { return PX + ' ' + f31Words(f.p) + ' from ' + money(f.p.P0) + ' to ' + money(f.p.P1) + '. Where does she end up, on both graphs?'; },
    setup: function (f) {
      var p = f.p, s = f.sol;
      return 'Maria budgets <b>' + money(p.I) + '</b> a month for bike-share rides (X) and coffees (Y, ' + PY + ' = <b>' + money(p.Py) + '</b>), with U = ' + uCD(p.a) + '. At ' + PX + ' = ' + money(p.P0) + ' her best bundle is <b>A ' + pt(s.X0, s.Ys) +
        '</b> (top). Below, that choice is one point on her demand curve: at ' + money(p.P0) + ' she takes ' + num(s.X0, 2) + ' rides. The orange line is her budget line at the new price, ' + money(p.P1) + '. Pull the dashed curve by its knob to find the highest curve she can reach; point at any bundle to see its utility and its cost at ' + money(p.P1) + '.';
    },
    steps: [
      { kind: 'place', place: placeIn('opt', true), label: 'Her new best bundle',
        prompt: 'Pull the dashed curve until it just touches the orange line, then tap that bundle in the top graph. Drag to fine-tune.',
        check: function (f) { return f.g.opt ? true : 'Tap in the top graph.'; },
        kstart: function (f) { var T = stack(f, f.S); return { x: f.dom.X * 0.5, y: T.ty(f.dom.Yt * 0.7) }; } },
      { kind: 'place', place: placeIn('dem', false), label: function (f) { return 'Its point on the demand curve'; },
        prompt: function (f) { return 'Tap the bottom graph: the price is ' + money(f.p.P1) + ', and how much X does she buy?'; },
        check: function (f) { return f.g.dem ? true : 'Tap in the bottom graph.'; },
        kstart: function (f) { var T = stack(f, f.S); return { x: f.dom.X * 0.5, y: T.by(f.dom.P * 0.5) }; } }
    ],
    kbdHint: 'Keyboard: Enter drops a point, arrow keys move it, Enter confirms. Space picks the dashed curve; arrows then pull it.',
    // rule 2: top panel U and cost at the new price (what she would compute by hand); bottom panel the point,
    // plus her spending on X in Explore (in the question that would hand over the demand curve X = k / P)
    hover: { snap: { x: 0.1, y: 0.02 }, guides: stackGuides, text: function (f, x, Yf) {
      var q = panelAt(f, Yf); if (!q) return null; x = r1(x);
      if (q.top) return f31Top(f, x, r1(q.y));
      var pr = Math.round(q.p * 20) / 20;
      return botText(x, pr) + (f.exploring ? '\nspends ' + money(pr * x) + ' on X' : '');
    } },
    initGuess: function () { return { opt: null, dem: null }; },
    handles: function (f, S) {
      var T = stack(f, S), d = f.dom, g = f.g, hs = [];
      if (f.predicting) {
        if (g.opt) hs.push({ x: g.opt.x, y: T.ty(g.opt.y), step: 0, active: f.cur === 0, noAutoDone: true,
          tag: function (f) { return f31Top(f, f.g.opt.x, f.g.opt.y); },
          set: function (f, X, Y) { f.g.opt = { x: clamp(snapTo(X, 0.5), 0.5, d.X), y: clamp(snapTo(T.iy(Y), 0.5), 0, d.Yt) }; },
          key: function (f, dx, dy) { f.g.opt = { x: clamp(f.g.opt.x + 0.5 * dx, 0.5, d.X), y: clamp(f.g.opt.y + 0.5 * dy, 0, d.Yt) }; } });
        if (g.dem) hs.push({ x: g.dem.x, y: T.by(g.dem.p), step: 1, active: f.cur === 1, noAutoDone: true,
          tag: function (f) { return botText(f.g.dem.x, f.g.dem.p); },
          set: function (f, X, Y) { f.g.dem = { x: clamp(snapTo(X, 0.5), 0.5, d.X), p: clamp(snapTo(T.ip(Y), 0.25), 0.25, d.P) }; },
          key: function (f, dx, dy) { f.g.dem = { x: clamp(f.g.dem.x + 0.5 * dx, 0.5, d.X), p: clamp(f.g.dem.p + 0.25 * dy, 0.25, d.P) }; } });
        return hs.concat([pull31.handle(f, S)].filter(Boolean));
      }
      if (!f.exploring) return [];
      var p = f.p, s = f.sol, pmin = f31.pmin(f);
      var setP = function (f, P) { f.p.P1 = clamp(Math.round(P * 4) / 4, pmin, d.P); };
      return [
        { x: s.X1, y: T.by(p.P1), c: C.ink, grip: 'v', active: true, dem: true, set: function (f, X, Y) { setP(f, T.ip(Y)); },
          tag: function (f) { return 'P_X = ' + dol(f.p.P1) + '\nX* = ' + fixed(f.sol.X1, 2); },
          key: function (f, dx, dy) { setP(f, f.p.P1 + 0.25 * (dy || dx)); f.ex.touched = true; f.resolve(); } },
        { x: s.X1, y: T.ty(s.Ys), c: C.ink, grip: 'h', dem: true, set: function (f, X) { setP(f, s.k / Math.max(X, 0.5)); },
          tag: function (f) { return 'X* = ' + fixed(f.sol.X1, 2) + ', Y* = ' + fixed(f.sol.Ys, 2) + '\nP_X = ' + dol(f.p.P1); },
          key: function (f, dx, dy) { setP(f, f.p.P1 - 0.25 * (dx || dy)); f.ex.touched = true; f.resolve(); } }
      ];
    },
    pmin: function (f) { return Math.max(0.5, Math.ceil(f.sol.k / (0.96 * f.dom.X) * 4) / 4); },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, b = f.base(), d = f.dom, T = stack(f, S), ty = T.ty, by = T.by;
      stackAxes(f, S, D, T, { ttitle: 'Rides, X', btitle: 'Price of a ride ($)' });
      var icAt = function (U) { return function (x) { return ty(M.derive.ic(p, U, x)); }; };
      var demFn = function (x) { return s.k / x <= d.P ? by(s.k / x) : NaN; }, xlo = s.k / d.P;
      var s0 = M.derive.solve(f.p0);
      // top: faint ICs around the new optimum, the old line and A's curve, the new line
      if (!f.exploring) M.derive.LEVELS.forEach(function (k) { D.fn(icAt(s0.U1 * k), 0.05, d.X, { c: ICF, w: 3, pr: b }); });
      D.fn(icAt(s.U0), 0.05, d.X, { c: IC, w: 3.5, op: f.exploring ? 0.55 : 0.8, pr: b });
      D.line(0, ty(s.yI), s.xI0, ty(0), { c: C.grey, w: 3.5, dash: '9 8', pr: b });
      D.line(0, ty(s.yI), s.xI1, ty(0), { c: BUD, w: 5, pr: b });
      if (b > 0.9) {
        segLabel(D, money(p.P0), 0, ty(s.yI), s.xI0, ty(0), [0.86, 0.72, 0.6], { c: C.soft, size: S.ls, pref: 'below' });
        segLabel(D, money(p.P1), 0, ty(s.yI), s.xI1, ty(0), [0.55, 0.7, 0.4, 0.85], { c: BUDT, size: S.ls });
      }
      D.dot(s.X0, ty(s.Ys), { c: C.ink, r: 9, pr: b });
      if (b > 0.5) D.near(s.X0, ty(s.Ys), 'A', { c: C.ink, size: S.fs, d: 16 });
      // bottom: A's demand point, the dashed drop that links the panels
      D.line(s.X0, ty(s.Ys), s.X0, by(p.P0), { c: C.soft, w: 2.5, dash: '6 6', pr: b, reg: false });
      D.line(0, by(p.P0), s.X0, by(p.P0), { c: C.soft, w: 2.5, dash: '6 6', pr: b, layer: 'over' });
      D.dot(s.X0, by(p.P0), { c: DEM, r: 9, pr: b });
      if (b > 0.5) D.near(s.X0, by(p.P0), 'A', { c: DEMT, size: S.fs, d: 16 });
      if (f.predicting) { pull31.render(f, S, D); return; }
      var tan = f.t('tan'), dr = f.t('drop'), lp = f.t('pt'), cv = f.t('curve'), pc = f.t('pcc');
      if (f.ghostOn()) {
        if (g.opt) { D.ghost(g.opt.x, ty(g.opt.y), { op: f.gOp() }); youTag(f, D, g.opt.x, ty(g.opt.y)); }
        if (g.dem) { D.ghost(g.dem.x, by(g.dem.p), { op: f.gOp() }); youTag(f, D, g.dem.x, by(g.dem.p)); }
      }
      if (cv > 0) {
        D.fn(demFn, xlo, d.X, { c: DEM, w: 5, pr: cv });
        if (cv > 0.9) D.curveLabel('D', demFn, [0.95, 0.88, 0.8], { c: DEMT, pref: 'aboveOnly' });
      }
      if (pc > 0) {
        D.line(0, ty(s.Ys), d.X, ty(s.Ys), { c: C.soft, w: 2.5, dash: '8 7', op: 0.8 * pc, layer: 'under' });
        D.label('price-consumption curve', D.along(function () { return ty(s.Ys); }, [d.X * 0.62, d.X * 0.3, d.X * 0.8, d.X * 0.12], 8, 'below'), { c: C.soft, op: pc, size: S.ss, ring: 40 });
      }
      if (tan > 0) {
        D.fn(icAt(s.U1), 0.05, d.X, { c: IC, w: 5, pr: tan });
        D.dot(s.X1, ty(s.Ys), { c: C.ink, r: 10, pr: tan });
        if (tan > 0.6) D.near(s.X1, ty(s.Ys), 'B', { c: C.ink, size: S.fs, d: 16, op: tan });
      }
      if (dr > 0) D.line(s.X1, ty(s.Ys), s.X1, lerp(ty(s.Ys), by(p.P1), dr), { c: C.ink, w: 2.5, dash: '6 6', reg: false });
      if (lp > 0) {
        D.line(0, by(p.P1), s.X1, by(p.P1), { c: C.ink, w: 2.5, dash: '6 6', pr: lp, layer: 'over' });
        D.dot(s.X1, by(p.P1), { c: DEM, r: 10, pr: lp });
        D.near(s.X1, by(p.P1), 'B', { c: DEMT, size: S.fs, d: 16, op: lp });
        if (!busy(f, function (h) { return h.dem; })) D.xval(s.X1, 'X* = ' + num(s.X1, 2), { c: VAL, op: lp, anchor: 'start', dx: 8 });
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['tan', 300, 900], ['drop', 1200, 700], ['pt', 1850, 500], ['curve', 2350, 1100], ['pcc', 3300, 500]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, pct = Math.round(p.a * 100);
      return {
        rows: [['Best bundle', g.opt ? pt(g.opt.x, g.opt.y, 1) : '-', pt(s.X1, s.Ys)],
          ['Demand point', g.dem ? num(g.dem.x, 1) + ' at ' + money(g.dem.p) : '-', num(s.X1, 2) + ' at ' + money(p.P1)]],
        why: 'At ' + money(p.P1) + ' her budget line pivots ' + (p.P1 < p.P0 ? 'out' : 'in') + ' around its Y end. Her best bundle is where an indifference curve just touches it. With U = ' + uCD(p.a) +
          ' she always spends ' + pct + '% of her income on X, so X* = ' + num(p.a, 2) + ' x ' + num(p.I) + ' / ' + num(p.P1, 2) + ' = <b>' + num(s.X1, 2) + '</b>, and Y* stays ' + num(s.Ys, 2) +
          '. Drop straight down: at a price of ' + money(p.P1) + ' she buys ' + num(s.X1, 2) + '. That is a second point on her demand curve; every price gives one, and joined up they make D: X = ' + num(s.k, 2) + ' / ' + PX + '.'
      };
    },
    explore: {
      hint: 'Drag the blue point up or down her demand curve to set ' + PX + ' (or drag B sideways). The budget line pivots, and the best bundle above slides along the dashed price-consumption curve.',
      controls: function (f) {
        return [{ kind: 'stepper', label: 'P_X', get: function (f) { return f.p.P1; }, set: function (f, v) { f.p.P1 = v; }, step: 0.5, min: f31.pmin(f), max: f.dom.P, fmt: money, dur: 400 }];
      },
      readout: function (f) {
        var p = f.p, s = f.sol;
        return 'At ' + PX + ' = <b>' + money(p.P1) + '</b> she buys X* = <b>' + num(s.X1, 2) + '</b> and Y* = <b>' + num(s.Ys, 2) + '</b>. She spends ' + money(s.k) + ' on X at every price, so X* = ' + num(s.k, 2) + ' / ' + PX + '.';
      }
    }
  });

  /* =====================================================================
     3.2  Slutsky decomposition explorer (has a film). The textbook's construction:
     the compensated line has the NEW slope and just touches the ORIGINAL curve U1 at C.
     A to C is the substitution effect, C to B the income effect. Lettering as on the page.
     ===================================================================== */
  var CB = C.blue, CBT = C.tBlue, NB = C.orange, NBT = C.tOrange;
  function f32Line(p, M) { return function (x) { return (M - p.P1 * x) / p.Py; }; }
  // the arrows under the picture: SE (A to C) and IE (C to B). Labels are pinned over their arrows;
  // when the two would overlap, the IE label steps up a row.
  function f32Arrows(D, S, xa, xc, xb, o) {
    var row = S.y0 - (S.narrow ? 16 : 20), lab = row - 12, op = o.op == null ? 1 : o.op, size = S.ls, prev = null;
    var put = function (x1, x2, col, tcol, txt, pr) {
      if (pr <= 0 || Math.abs(S.x(x2) - S.x(x1)) < 6) return;
      D.arrowP(S.x(x1), row, S.x(lerp(x1, x2, pr)), row, { c: col, w: 5, head: 12, op: op });
      if (pr > 0.7 && txt) {
        var w = Kit.tw(txt, size), mx = clamp(S.x((x1 + x2) / 2), S.x0 + w / 2 + 4, S.x1 - w / 2), y = lab;
        if (prev && Math.abs(mx - prev.x) < (w + prev.w) / 2 + 8) y = prev.y - 24;
        D.label(txt, [{ x: mx, y: y, anchor: 'middle' }], { c: tcol, size: size, op: op, prio: 0, fixed: true });
        prev = { x: mx, w: w, y: y };
      }
    };
    put(xa, xc, IC, ICT, o.seT, o.se == null ? 1 : o.se);
    var top = prev ? prev.y : lab;
    put(xc, xb, NB, NBT, o.ieT, o.ie == null ? 1 : o.ie);
    if (o.tot > 0 && prev && !S.narrow) {   // phones: the total is in the verdict and the readout
      var tt = 'total ' + o.totT, tw2 = Kit.tw(tt, size), tx = clamp(S.x((xa + xb) / 2), S.x0 + tw2 / 2 + 4, S.x1 - tw2 / 2);
      D.label(tt, [{ x: tx, y: Math.min(top, prev.y) - 26, anchor: 'middle' }], { c: C.ink, size: size, op: o.tot, prio: 0, fixed: true });
    }
  }
  var f32 = {
    key: 'f32', num: '3.5', book: 'Textbook Fig 3.5, Example 3.2', topic: 'Hicks decomposition explorer', short: 'Hicks decomposition', model: M.slutsky, axes: { xtitle: 'Rides, X', ytitle: 'Coffees, Y' }, aspect: 0.86,
    // rule 2: U at the point always (which curve it is on); its cost at the new prices only in Explore,
    // since the cheapest point of U1 at the new prices IS the compensated income the question asks for
    hover: { snap: 0.1, value: function (f, x, y) {
      var p = f.p; return 'U = ' + fixed(M.util.cdU(p.a, x, y), 2) + (f.exploring ? ', costs ' + money(p.P1 * x + p.Py * y) + ' at ' + money(p.P1) : '');
    } },
    film: { name: 'fig32-slutsky', label: 'Animation: Hicks decomposition', title: 'Watch first, 39 seconds',
      caption: 'The price of a ride falls from $2 to $1 and Maria\'s best bundle moves from A = (15, 10) to B = (30, 10). A compensated budget line at the new prices, tangent to the original indifference curve at C = (21.21, 7.07), splits the move into a substitution effect (A to C, +6.21) and an income effect (C to B, +8.79).' },
    question: 'Split her move from A to B into a substitution effect and an income effect.',
    setup: function (f) {
      var p = f.p, s = f.sol;
      return 'Maria: income <b>' + money(p.I) + '</b>, coffee ' + PY + ' = <b>' + money(p.Py) + '</b>, U = ' + uCD(p.a) + '. The price of a ride, ' + PX + ', ' + (s.fall ? 'falls' : 'rises') + ' from <b>' + money(p.P0) + '</b> to <b>' + money(p.P1) +
        '</b>, so her best bundle moves from <b>A ' + pt(s.XA, s.YA) + '</b> on U1 (blue budget line) to <b>B ' + pt(s.XB, s.YB) + '</b> on U2 (orange line). Point at any bundle to see its utility.';
    },
    steps: [
      { kind: 'drag', label: 'The compensated budget line',
        prompt: function (f) { return 'The plum line has the new prices. Slide it ' + (f.sol.fall ? 'in' : 'out') + ' until it just touches U1, the curve through A.'; },
        check: function (f) { return f.g.mM ? (Math.abs(f.g.M - f.p.I) >= 0.5 ? true : 'Slide it further: that is still her new budget line.') : false; } },
      { kind: 'drag', label: 'Point C, and with it SE and IE',
        prompt: 'Slide the plum point along U1 to where your line touches it. The arrows under the graph are your SE (A to C) and IE (C to B).',
        check: function (f) { return f.g.mC; } }
    ],
    kbdHint: 'Keyboard: up and down arrows slide the line, Enter confirms. Then left and right slide C along U1, Enter confirms. Space switches between the two.',
    initGuess: function (f) { return { M: f.p.I, hx: 0.22 * Math.min(f.p.I / f.p.P1, f.dom.X), mM: false, cx: f.sol.XA, mC: false }; },
    lineHandleX: function (f, M) {
      var p = f.p, D = f.dom.X, hi = Math.min((M - p.Py * 0.06 * D) / p.P1, 0.94 * D), lo = Math.max((M - p.Py * 0.94 * D) / p.P1, 0.06 * D);
      return clamp(f.g.hx, lo, Math.max(lo, hi));
    },
    handles: function (f, S) {
      var p = f.p, s = f.sol, g = f.g, D = f.dom.X, u1 = function (x) { return M.slutsky.ic(p, s.UA, x); };
      var xmin = G.bisect(function (x) { return u1(x) - D; }, 0.01, D);
      if (f.predicting) {
        var hx = f32.lineHandleX(f, g.M), hs = [];
        hs.push({ x: hx, y: f32Line(p, g.M)(hx), step: 0, active: f.cur === 0,
          tag: function (f) { return 'income ' + dol(f.g.M) + '\nat P_X = ' + dol(f.p.P1); },
          set: function (f, X, Y) { f.g.M = clamp(Math.round((p.P1 * X + p.Py * Y) * 4) / 4, 0.25 * p.I, 1.8 * p.I); f.g.hx = X; f.g.mM = true; },
          key: function (f, dx, dy) { f.g.M = clamp(f.g.M + 0.25 * (dy || dx), 0.25 * p.I, 1.8 * p.I); f.g.mM = true; } });
        if (f.cur >= 1 || f.done[1]) hs.push({ x: g.cx, y: u1(g.cx), step: 1, active: f.cur === 1,
          tag: function (f) { var x = f.g.cx; return 'X = ' + fixed(x, 2) + ', Y = ' + fixed(u1(x), 2) + '\nSE ' + signed(x - f.sol.XA) + ', IE ' + signed(f.sol.XB - x); },
          set: function (f, X, Y) { var nx = nearX(S, u1, xmin, D, X, Y); if (nx != null) { f.g.cx = Math.round(nx * 20) / 20; f.g.mC = true; } },
          key: function (f, dx, dy) { f.g.cx = clamp(Math.round((f.g.cx + 0.1 * (dx || dy)) * 20) / 20, xmin, D); f.g.mC = true; } });
        return f.cur >= 1 ? hs.reverse() : hs;   // the new step's handle first, so keyboard focus moves to it
      }
      if (!f.exploring) return [];
      var lo = f32.pmin(f);
      return [{ x: s.XB, y: s.YB, c: C.ink, grip: 'h', active: true,
        tag: function (f) { var s = f.sol; return 'new P_X = ' + dol(f.p.P1) + ', X_B = ' + fixed(s.XB, 2) + '\nSE ' + signed(s.SE) + ', IE ' + signed(s.IE); },
        set: function (f, X) { f.p.P1 = clamp(Math.round(f.p.a * f.p.I / Math.max(X, 0.5) * 20) / 20, lo, 8); },
        key: function (f, dx, dy) { f.p.P1 = clamp(Math.round((f.p.P1 - 0.05 * (dx || dy)) * 20) / 20, lo, 8); f.ex.touched = true; f.resolve(); } }];
    },
    pmin: function (f) { return Math.ceil(f.p.a * f.p.I / (0.92 * f.dom.X) * 4) / 4; },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, b = f.base(), DX = f.dom.X, u = function (U) { return function (x) { return M.slutsky.ic(p, U, x); }; };
      // the two budget lines and the two curves
      D.line(0, s.yI, s.xIA, 0, { c: CB, w: 4.5, pr: b });
      D.line(0, s.yI, s.xIB, 0, { c: NB, w: 4.5, pr: b });
      D.fn(u(s.UA), 0.05, DX, { c: IC, w: 4.5, pr: b });
      D.fn(u(s.UB), 0.05, DX, { c: IC, w: 4.5, pr: b });
      if (b > 0.9) {
        D.curveLabel('U1', u(s.UA), [0.9, 0.82, 0.96, 0.7], { c: ICT, pref: 'belowOnly' });
        D.curveLabel('U2', u(s.UB), [0.9, 0.82, 0.96, 0.7], { c: ICT, pref: 'aboveOnly' });
        segLabel(D, 'at ' + money(p.P0), 0, s.yI, s.xIA, 0, [0.62, 0.5, 0.75, 0.3], { c: CBT, size: S.ls, pref: 'below' });
        segLabel(D, 'at ' + money(p.P1), 0, s.yI, s.xIB, 0, [0.35, 0.22, 0.5], { c: NBT, size: S.ls });
      }
      // drops from A and B mark where the arrows start and end
      D.drop(s.XA, s.YA, { y: false, pr: b, op: 0.8 }); D.drop(s.XB, s.YB, { y: false, pr: b, op: 0.8 });
      D.dot(s.XA, s.YA, { c: CB, r: 9, pr: b }); D.dot(s.XB, s.YB, { c: NB, r: 9, pr: b });
      if (b > 0.5) { D.near(s.XA, s.YA, 'A', { c: CBT, size: S.fs, d: 16 }); D.near(s.XB, s.YB, 'B', { c: NBT, size: S.fs, d: 16 }); }
      if (f.predicting) {
        var fl = f32Line(p, g.M);
        D.line(0, fl(0), g.M / p.P1, 0, { c: PLUM, w: 4.5, dash: '12 7' });
        segLabel(D, 'your compensated line', 0, fl(0), g.M / p.P1, 0, [0.12, 0.25, 0.08], { c: PLUM, size: S.ss, pref: 'below' });
        if (f.cur >= 1 || f.done[1]) {
          D.drop(g.cx, M.slutsky.ic(p, s.UA, g.cx), { y: false, c: PLUM, op: 0.8 });
          f32Arrows(D, S, s.XA, g.cx, s.XB, { seT: 'SE', ieT: 'IE' });
        }
        return;
      }
      var cm = f.t('comp'), cc = f.t('C'), se = f.t('se'), ie = f.t('ie'), tot = f.t('tot');
      if (f.ghostOn()) {
        var gl = f32Line(p, g.M);
        D.line(0, gl(0), g.M / p.P1, 0, { c: PLUM, w: 3, dash: '4 7', op: 0.6 * f.gOp(), reg: false });
        if (g.mC) { var gy = M.slutsky.ic(p, s.UA, g.cx); D.ghost(g.cx, gy, { op: f.gOp() }); youTag(f, D, g.cx, gy, 'your C'); }
      }
      if (cm > 0) {
        var Mv = f.exploring || f.skipped ? s.Mc : lerp(g.M, s.Mc, cm), cl = f32Line(p, Mv);
        D.line(0, cl(0), Mv / p.P1, 0, { c: IC, w: 4, dash: '12 8', op: f.exploring ? 1 : Math.min(1, cm * 3) });
        if (cm > 0.95) segLabel(D, 'compensated', 0, cl(0), Mv / p.P1, 0, [0.1, 0.2, 0.06, 0.3, 0.75, 0.85], { c: ICT, size: S.ls, pref: 'below', ring: 50 });
      }
      if (cc > 0) {
        D.drop(s.XC, s.YC, { y: false, pr: cc, op: 0.8 });
        D.dot(s.XC, s.YC, { c: IC, r: 9, pr: cc });
        D.near(s.XC, s.YC, 'C', { c: ICT, size: S.fs, d: 16, op: cc });
      }
      if (se > 0) {
        f32Arrows(D, S, s.XA, s.XC, s.XB, { se: se, ie: ie, seT: 'SE ' + signed(s.SE), ieT: 'IE ' + signed(s.IE), tot: tot, totT: signed(s.TE) });
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['comp', 350, 1100], ['C', 1450, 500], ['se', 1900, 650], ['ie', 2500, 650], ['tot', 3100, 450]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, gc = g.mC ? g.cx : null;
      var take = p.I - s.Mc;
      return {
        rows: [['Compensated income', money(g.M), money(s.Mc)], ['C', gc == null ? '-' : pt(gc, M.slutsky.ic(p, s.UA, gc)), pt(s.XC, s.YC)],
          ['SE, A to C', gc == null ? '-' : signed(gc - s.XA), signed(s.SE)], ['IE, C to B', gc == null ? '-' : signed(s.XB - gc), signed(s.IE)]],
        why: (take > 0 ? 'Take ' + money(take) + ' away' : 'Give her ' + money(-take) + ' more') + ' so that at the new prices she can just reach U1 again: the compensated line has the new slope, -' + num(p.P1, 2) + '/' + num(p.Py, 2) +
          ', and income ' + money(s.Mc) + (take > 0 ? ' (the price cut is worth ' + money(take) + ' to her)' : '') + '. It touches U1 at <b>C ' + pt(s.XC, s.YC) + '</b>. A to C is the substitution effect, <b>' + signed(s.SE) + '</b>: same happiness, ' +
          (s.fall ? 'and X is now relatively cheaper' : 'and X is now relatively dearer') + '. C to B is the income effect, <b>' + signed(s.IE) + '</b>. With Cobb-Douglas tastes X is a normal good, so both push the same way: ' +
          signed(s.SE) + ' ' + (s.IE >= 0 ? '+ ' + num(s.IE, 2) : '- ' + num(-s.IE, 2)) + ' = ' + signed(s.TE) + '.'
      };
    },
    explore: {
      hint: 'Drag B sideways (or step the new ' + PX + ') and watch C and both effects update. Try a price rise too: both arrows flip.',
      controls: function (f) {
        return [{ kind: 'stepper', label: 'New P_X', get: function (f) { return f.p.P1; }, set: function (f, v) { f.p.P1 = v; }, step: 0.25, min: f32.pmin(f), max: 8, fmt: money, dur: 400 }];
      },
      readout: function (f) {
        var s = f.sol;
        return 'SE <b class="c-purple">' + signed(s.SE) + '</b> (A to C) and IE <b class="c-orange">' + signed(s.IE) + '</b> (C to B) make the total <b>' + signed(s.TE) + '</b>. Compensated income ' + money(s.Mc) + '.';
      }
    }
  };

  /* =====================================================================
     3.3  Income effects and demand shifts (stacked panels): Maria's rides (normal), Jordan's bus rides
     (inferior). Explore can swap the demand panel for the Engel curve (quantity against income).
     ===================================================================== */
  function nm(p) { return p.type === 'normal' ? 'X' : 'Z'; }
  function who(p) { return p.type === 'normal' ? 'Maria' : 'Jordan'; }
  function pron(p) { return p.type === 'normal' ? 'she' : 'he'; }
  function goodW(p) { return p.type === 'normal' ? 'rides' : 'bus rides'; }
  function f33Type(p) {
    return p.type === 'normal' ? 'Rides are a <b>normal good</b> for Maria: with Cobb-Douglas tastes she spends half her income on them, <span class="nw">X* = I / (2' + PX + ') = I / 4</span>.'
      : 'Bus rides are an <b>inferior good</b> for Jordan: with more money he swaps the bus for rideshare. His choices, read off his indifference map, follow <span class="nw">Z* = 45 - 0.25 I</span>.';
  }
  function f33Ax(p) { return p.type === 'normal' ? { xtitle: 'Rides, X', ytitle: 'Coffees, Y' } : { xtitle: 'Bus rides, Z', ytitle: 'Rideshare trips, Y' }; }
  function engelOn(f) { return !!(f.exploring && f.ex && f.ex.engel); }
  function engelEq(p) { return p.type === 'normal' ? 'I = 4X' : 'I = 180 - 4Z'; }
  // rule 3: one of the consumer's indifference curves, pulled by its knob until it just touches the new budget line.
  // There is no utility number for Jordan's illustrative curves, so the level is what both types share:
  // the least income that reaches the curve at these prices (models.js income.icL / need).
  var pull33 = topPull({ key: 'ic', active: true,
    curve: function (f, L) { return M.income.icL(f.p.type, L); },
    levelAt: function (f, x, y) { return M.income.need(f.p.type, x, y); },
    range: function (f) { return M.income.pullRange(f.p.type, f.p.I1); },
    start: function (f) { return Math.round(0.75 * f.p.I1); },
    step: 1, label: function (f, L) { return 'costs at least ' + money(L); },
    ray: function (f) { return [0.9 * f.dom.X, 0.3 * f.dom.Yt]; } });   // knob low on the right, away from the plum point above A
  var f33 = stackSpec({
    key: 'f33', num: '3.3', book: 'Textbook Figs 3.2 to 3.4', topic: 'Income effects and demand shifts', short: 'Normal or inferior', model: M.income,
    axes: function (f) { return f33Ax(f.p); },
    question: function (f) { return who(f.p) + '\'s budget ' + (f.sol.rise ? 'rises' : 'falls') + ' to ' + money(f.p.I1) + '. Where do ' + (f.p.type === 'normal' ? 'her' : 'his') + ' bundle and demand curve go?'; },
    setup: function (f) {
      var p = f.p, s = f.sol, q = M.income.pr(p.type), L = nm(p);
      return f33Type(p) + ' P<sub>' + L + '</sub> = ' + money(q.Px) + ', ' + PY + ' = ' + money(q.Py) + '. With a budget of ' + money(p.I0) + ' ' + pron(p) + ' buys <b>A ' + pt(s.X0, s.Y0) + '</b> (top), so the demand curve passes through ' + num(s.X0, 2) + ' ' + goodW(p) + ' at $2 (bottom). The dashed curve is one of ' + (p.type === 'normal' ? 'her' : 'his') + ' indifference curves: pull it by its knob, and its tag shows the least it costs to reach it. Point at any bundle to see what it costs.';
    },
    steps: [
      { kind: 'drag', label: 'The new bundle', prompt: 'Pull the dashed curve until it just touches the new budget line (orange), then slide the plum point along the line to that bundle.',
        check: function (f) { return Math.abs(f.g.x - f.sol.X0) >= 0.25 ? true : 'Slide it: straight above A is only where it starts.'; } },
      { kind: 'drag', label: 'The new demand curve', prompt: function (f) { return 'Drag the plum demand curve left or right so it shows how many ' + goodW(f.p) + ' ' + pron(f.p) + ' buys at $2 now.'; },
        check: function (f) { return Math.abs(f.g.q - f.sol.X0) >= 0.25 ? true : 'Drag it: that is still the old demand curve.'; } }
    ],
    kbdHint: 'Keyboard: left and right arrows slide the point along the line, Enter confirms. Then left and right shift the demand curve, Enter confirms. Space picks the dashed curve; arrows then pull it.',
    // rule 2: the bundle and its cost in the top panel (cost is what she checks by hand: every bundle on the
    // orange line costs the new income), the point in the bottom panel (demand, or the Engel curve in Explore)
    hover: { snap: { x: 0.1, y: 0.02 }, guides: stackGuides, text: function (f, x, Yf) {
      var q = panelAt(f, Yf); if (!q) return null; x = r1(x);
      var L = nm(f.p), pr = M.income.pr(f.p.type);
      if (!q.top) return engelOn(f) ? L + ' = ' + fixed(x, 1) + ', I = ' + money(Math.round(q.p)) : L + ' = ' + fixed(x, 1) + ', P_' + L + ' = ' + dol(Math.round(q.p * 20) / 20);
      var y = r1(q.y); return L + ' = ' + fixed(x, 1) + ', Y = ' + fixed(y, 1) + '\ncosts ' + money(pr.Px * x + pr.Py * y);
    } },
    coords: function (f, x, y) { var q = panelAt(f, y), L = nm(f.p); return !q ? null : q.top ? L + ' = ' + fixed(x, 1) + ', Y = ' + fixed(q.y, 1) : engelOn(f) ? L + ' = ' + fixed(x, 1) + ', I = ' + money(Math.round(q.p)) : L + ' = ' + fixed(x, 1) + ', P_' + L + ' = ' + dol(q.p); },
    initGuess: function (f) { var pr = M.income.pr(f.p.type); return { x: clamp(f.sol.X0, 0.5, f.p.I1 / pr.Px - 0.5), q: f.sol.X0 }; },
    handles: function (f, S) {
      var p = f.p, g = f.g, d = f.dom, T = stack(f, S), pr = M.income.pr(p.type), Px = pr.Px, Py = pr.Py, L = nm(p);
      var bl = function (x) { return T.ty((p.I1 - Px * x) / Py); }, xmax = Math.min(d.X, p.I1 / Px);
      if (f.predicting) {
        var hs = [{ x: g.x, y: bl(g.x), step: 0, active: f.cur === 0,
          tag: function (f) { var x = f.g.x; return L + ' = ' + fixed(x, 1) + ', Y = ' + fixed((f.p.I1 - Px * x) / Py, 2); },
          set: function (f, X, Y) { var nx = nearX(S, bl, 0, xmax, X, Y); if (nx != null) f.g.x = clamp(snapTo(nx, 0.5), 0.5, xmax - 0.5); },
          key: function (f, dx, dy) { f.g.x = clamp(f.g.x + 0.5 * (dx || dy), 0.5, xmax - 0.5); } }];
        if (f.cur >= 1 || f.done[1]) hs.push({ x: g.q, y: T.by(Px), grip: 'h', step: 1, active: f.cur === 1,
          tag: function (f) { return L + ' = ' + fixed(f.g.q, 1) + ' at P_' + L + ' = $2'; },
          set: function (f, X) { f.g.q = clamp(snapTo(X, 0.5), 1, d.X - 1); },
          key: function (f, dx, dy) { f.g.q = clamp(f.g.q + 0.5 * (dx || dy), 1, d.X - 1); } });
        return (f.cur >= 1 ? hs.reverse() : hs).concat([pull33.handle(f, S)].filter(Boolean));   // the new step's handle first, so keyboard focus moves to it
      }
      return [];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, b = f.base(), d = f.dom, T = stack(f, S), ty = T.ty, by = T.by, pr = M.income.pr(p.type), Px = pr.Px, Py = pr.Py, L = nm(p), eg = engelOn(f);
      var ax = f33Ax(p);
      stackAxes(f, S, D, T, { ttitle: ax.xtitle, btitle: eg ? 'Income, I ($)' : 'Price of a ' + (p.type === 'normal' ? 'ride' : 'bus ride') + ' ($)' });
      var icA = M.income.ic(p.type, p.I0), icB = M.income.ic(p.type, p.I1);
      var icFn = function (ic) { return function (x) { var y = ic.fn(x); return x > ic.b ? NaN : ty(y); }; };
      var dem = function (k) { return function (x) { return k / x <= d.P ? by(k / x) : NaN; }; };
      var xI0 = p.I0 / Px, xI1 = p.I1 / Px;
      // top: the old and new budget lines, A and its curve
      D.line(0, ty(p.I0 / Py), xI0, ty(0), { c: C.grey, w: 3.5, dash: '9 8', pr: b });
      D.line(0, ty(p.I1 / Py), xI1, ty(0), { c: BUD, w: 5, pr: b });
      D.fn(icFn(icA), Math.max(icA.a, 0.05), Math.min(d.X, icA.b), { c: IC, w: 3.5, op: 0.8, pr: b });
      if (b > 0.9) {
        segLabel(D, money(p.I0), 0, ty(p.I0 / Py), xI0, ty(0), [0.15, 0.3, 0.08], { c: C.soft, size: S.ls, pref: 'below' });
        segLabel(D, money(p.I1), 0, ty(p.I1 / Py), xI1, ty(0), [0.12, 0.25, 0.06, 0.4], { c: BUDT, size: S.ls });
      }
      D.dot(s.X0, ty(s.Y0), { c: C.ink, r: 9, pr: b });
      if (b > 0.5) D.near(s.X0, ty(s.Y0), 'A', { c: C.ink, size: S.fs, d: 16 });
      if (!eg) {
        // bottom: the old demand curve through A's quantity at $2
        D.line(0, by(Px), d.X, by(Px), { c: C.soft, w: 2, dash: '4 7', pr: b, op: 0.8, layer: 'under' });
        D.fn(dem(s.k0), s.k0 / d.P, d.X, { c: DEM, w: 4.5, pr: b, op: f.truth ? 0.55 : 1 });
        D.dot(s.X0, by(Px), { c: DEM, r: 8, pr: b });
        if (b > 0.9) {
          D.curveLabel('D at ' + money(p.I0), dem(s.k0), [0.12, 0.2, 0.3], { c: DEMT, size: S.ls, op: f.truth ? 0.7 : 1 });
          D.label('P_' + L + ' = $2', [{ x: S.x1 - 4, y: S.y(by(Px)) - 8, anchor: 'end' }, { x: S.x1 - 4, y: S.y(by(Px)) + 24, anchor: 'end' }], { c: C.soft, size: S.ss });
        }
      }
      if (f.predicting) {
        if (f.cur >= 1 || f.done[1]) {
          D.fn(dem(Px * g.q), Px * g.q / d.P, d.X, { c: PLUM, w: 4.5 });
          D.curveLabel('yours', dem(Px * g.q), [0.82, 0.7, 0.92], { c: PLUM, size: S.ss });
        }
        pull33.render(f, S, D);
        return;
      }
      var mv = f.t('B'), ph = f.t('path'), dr = f.t('drop'), sh = f.t('shift'), R = M.income.IRANGE[p.type];
      if (f.ghostOn()) {
        var gy = (p.I1 - Px * g.x) / Py;
        D.ghost(g.x, ty(gy), { op: f.gOp() }); youTag(f, D, g.x, ty(gy));
        D.fn(dem(Px * g.q), Px * g.q / d.P, d.X, { c: PLUM, w: 3, dash: '4 7', op: 0.6 * f.gOp(), reg: false });
        D.ghost(g.q, by(Px), { op: f.gOp() });
      }
      if (ph > 0) {
        var path = [], i0 = p.type === 'normal' ? 20 : 62, i1 = p.type === 'normal' ? 180 : 178;
        for (var I = i0; I <= i1 + 1e-9; I += 2) path.push([M.income.x(p.type, I), ty(M.income.y(p.type, I))]);
        D.path(path, { c: IC, w: 3, dash: '7 7', pr: ph, layer: 'under' });
        if (ph > 0.9) D.pathLabel(S.narrow ? 'ICC' : 'income-consumption curve (ICC)', path, [0.9, 0.75, 0.6], { c: ICT, size: S.ss });
      }
      if (mv > 0) {
        D.fn(icFn(icB), Math.max(icB.a, 0.05), Math.min(d.X, icB.b), { c: IC, w: 4.5, pr: mv });
        D.dot(s.X1, ty(s.Y1), { c: C.ink, r: 10, pr: mv });
        if (mv > 0.6) D.near(s.X1, ty(s.Y1), 'B', { c: C.ink, size: S.fs, d: 16, op: mv });
      }
      if (eg) {
        // the Engel curve: quantity against income, prices fixed (chapter Figs 3.2b and 3.3b)
        var ep = [], e0 = p.type === 'normal' ? 0 : 60, e1 = p.type === 'normal' ? M.income.EI : 178;
        for (var J = e0; J <= e1 + 1e-9; J += 2) ep.push([M.income.x(p.type, J), by(J)]);
        D.path(ep, { c: DEM, w: 5 });
        D.pathLabel('Engel curve: ' + engelEq(p), ep, p.type === 'normal' ? [0.62, 0.5, 0.75] : [0.25, 0.35, 0.15], { c: DEMT, size: S.ls });
        D.line(s.X1, ty(s.Y1), s.X1, by(p.I1), { c: C.ink, w: 2.5, dash: '6 6', reg: false });
        D.line(0, by(p.I0), s.X0, by(p.I0), { c: C.soft, w: 2, dash: '4 7', layer: 'under' });
        D.line(0, by(p.I1), s.X1, by(p.I1), { c: C.soft, w: 2, dash: '4 7', layer: 'under' });
        D.dot(s.X0, by(p.I0), { c: DEM, r: 8 }); D.near(s.X0, by(p.I0), 'A', { c: DEMT, size: S.fs, d: 16 });
        D.dot(s.X1, by(p.I1), { c: DEM, r: 10 }); D.near(s.X1, by(p.I1), 'B', { c: DEMT, size: S.fs, d: 16 });
        return;
      }
      if (dr > 0) D.line(s.X1, ty(s.Y1), s.X1, lerp(ty(s.Y1), by(Px), dr), { c: C.ink, w: 2.5, dash: '6 6', reg: false });
      if (sh > 0) {
        var k = lerp(s.k0, s.k1, sh), xq = k / Px;
        D.fn(dem(k), k / d.P, d.X, { c: DEM, w: 5 });
        D.dot(xq, by(Px), { c: DEM, r: 10 });
        if (Math.abs(s.X1 - s.X0) > 0.3) D.arrowP(S.x(s.X0), S.y(by(Px)) - 18, S.x(lerp(s.X0, s.X1, sh)), S.y(by(Px)) - 18, { c: C.gold, w: 4 });
        if (sh > 0.9) {
          D.curveLabel('D at ' + money(p.I1), dem(s.k1), [0.55, 0.45, 0.7, 0.35], { c: DEMT, size: S.ls });
          D.xval(s.X1, L + '* = ' + num(s.X1, 2), { c: VAL, anchor: s.dir > 0 ? 'start' : 'end', dx: s.dir > 0 ? 8 : -8 });
        }
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['B', 300, 800], ['path', 1050, 700], ['drop', 1700, 600], ['shift', 2250, 1100]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, pr = M.income.pr(p.type), L = nm(p);
      var dirW = function (v) { return Math.abs(v) < 1e-9 ? 'no shift' : v > 0 ? 'right' : 'left'; };
      var why = p.type === 'normal'
        ? 'Maria spends half of every dollar on rides, so X* = ' + num(p.I1) + ' / 4 = <b>' + num(s.X1, 2) + '</b>: ' + (s.rise ? 'more' : 'fewer') + ' rides when income ' + (s.rise ? 'rises' : 'falls') +
          ' (each extra $4 buys one more ride). That is a normal good: the ICC is a ray from the origin and the Engel curve, I = 4X, slopes up. At the same $2 she buys ' + (s.rise ? 'more' : 'fewer') + ', and the same happens at every price, so the whole demand curve shifts <b>' + s.shift + '</b>.'
        : 'Z* = 45 - 0.25 &times; ' + num(p.I1) + ' = <b>' + num(s.X1, 2) + '</b>: ' + (s.rise ? 'richer, Jordan takes fewer' : 'poorer, he takes more') + ' bus rides, and the ' + (s.rise ? 'extra money goes to' : 'cut comes out of') +
          ' rideshare trips. That is an inferior good: the ICC bends back toward the Y axis and the Engel curve, I = 180 - 4Z, slopes down. His demand curve shifts <b>' + s.shift + '</b>, the opposite of a normal good.';
      return {
        rows: [['New ' + L + '*', num(g.x, 1), num(s.X1, 2)], ['New Y*', num((p.I1 - pr.Px * g.x) / pr.Py, 2), num(s.Y1, 2)], ['Demand shifts', dirW(g.q - s.X0), dirW(s.dX)]],
        why: why + ' A change in income moves the curve; only the good\'s own price moves the consumer along it.'
      };
    },
    explore: {
      hint: 'Step the income and switch the good. Watch B ride the income-consumption curve and the demand curve shift with it; switch the bottom graph to the Engel curve to plot quantity against income instead.',
      controls: function (f) {
        var R = M.income.IRANGE[f.p.type];
        return [
          { kind: 'stepper', label: 'Income', get: function (f) { return f.p.I1; }, set: function (f, v) { f.p.I1 = v; }, step: 10, min: R[0], max: R[1], fmt: money, dur: 400 },
          { kind: 'seg', label: 'Good', options: [['normal', 'Maria\'s rides'], ['inferior', 'Jordan\'s bus rides']], get: function (f) { return f.p.type; },
            set: function (f, v) { if (v !== f.p.type) { var d = M.income.defaults(); f.p.type = v; f.p.I0 = v === 'normal' ? d.I0 : 100; f.p.I1 = v === 'normal' ? d.I1 : 140; } f.resolve(true); } },
          { kind: 'seg', label: 'Bottom graph', options: [['demand', 'Demand curve'], ['engel', 'Engel curve']], get: function (f) { return f.ex.engel ? 'engel' : 'demand'; }, set: function (f, v) { f.ex.engel = v === 'engel'; } }
        ];
      },
      readout: function (f) {
        var p = f.p, s = f.sol, L = nm(p);
        return 'At ' + money(p.I1) + ' ' + who(p) + ' buys ' + L + '* = <b>' + num(s.X1, 2) + '</b>, Y* = <b>' + num(s.Y1, 2) + '</b>. Engel curve <b>' + engelEq(p) + '</b>: ' +
          (p.type === 'normal' ? 'more income, more rides, demand shifts right.' : 'more income, fewer bus rides, demand shifts left.');
      }
    }
  });

  /* =====================================================================
     3.4  Shift vs. movement drill
     ===================================================================== */
  var DRL = M.drill;
  function dLine(dq) { return function (q) { return (DRL.A + (dq || 0) - q) / DRL.B; }; }   // P as a function of Q
  function f34Psh(s) { return s.P0 >= 7 ? 2 : 9; }   // where the curve's own handle sits, away from the dot
  var f34 = {
    key: 'f34', num: '3.1', book: 'Textbook §3.1.2', topic: 'Shift vs. movement drill', short: 'Shift or movement', model: DRL,
    axes: { xtitle: 'Quantity of X', ytitle: 'Price of X ($)' }, aspect: 0.74,
    question: function (f) { return f.sol.sc.t + ' Show it on the graph.'; },
    setup: function (f) {
      var s = f.sol;
      return 'The blue line is her demand curve for X, Q = 24 - 2' + PX + '. The black dot is where she is now: ' + money(s.P0) + ', ' + num(s.Q0) + ' units. ' +
        '<b>Drag the dot</b> if she slides along the curve, or <b>drag the curve</b> by its handle if the whole curve moves.';
    },
    steps: [{ kind: 'drag', label: 'Movement along D, or a shift of D?', prompt: 'Drag the dot along the curve, or drag the curve itself. Moving one resets the other.',
      check: function (f) { var g = f.g; return g.mode === 'move' ? Math.abs(g.P - f.sol.P0) >= 0.25 : g.mode === 'shift' ? Math.abs(g.dq) >= 1 : false; } }],
    kbdHint: 'Keyboard: Space picks the dot or the curve. Up and down slide the dot along the curve; left and right shift the curve. Enter confirms.',
    initGuess: function (f) { return { mode: null, P: f.sol.P0, dq: 0 }; },
    handles: function (f, S) {
      var s = f.sol, g = f.g, st = f.predicting ? g : f.ex, ps = f34Psh(s), lineP = function (dq) { return dLine(dq); };
      if (!f.predicting && !f.exploring) return [];
      var dot = { x: DRL.q(st.P, st.dq), y: st.P, step: 0, active: f.predicting ? !f.done[0] : true, c: f.predicting ? PLUM : C.ink,
        tag: function (f) { var o = f.predicting ? f.g : f.ex; return 'Q = ' + fixed(DRL.q(o.P, o.dq), 1) + ', P_X = ' + dol(o.P); },
        set: function (f, X, Y) {
          var o = f.predicting ? f.g : f.ex;
          if (f.predicting && o.mode !== 'move') { o.mode = 'move'; o.dq = 0; }
          var nx = nearX(S, lineP(o.dq), 0, S.X, X, Y); if (nx == null) return;
          o.P = clamp(Math.round(lineP(o.dq)(nx) * 4) / 4, 0.5, 11.5);
        },
        key: function (f, dx, dy) {
          var o = f.predicting ? f.g : f.ex;
          if (f.predicting && o.mode !== 'move') { o.mode = 'move'; o.dq = 0; }
          o.P = clamp(o.P + 0.25 * (dy || dx), 0.5, 11.5); if (f.exploring) f.ex.touched = true;
        } };
      var crv = { x: DRL.q(ps, st.dq), y: ps, grip: 'h', step: 0, active: f.predicting ? !f.done[0] : true, c: f.predicting ? PLUM : C.ink,
        tag: function (f) { var o = f.predicting ? f.g : f.ex, q = f.predicting && o.mode !== 'shift' ? 0 : o.dq; return q ? 'shifted ' + (q > 0 ? 'right ' : 'left ') + Math.abs(q) + (Math.abs(q) === 1 ? ' unit' : ' units') : 'not shifted'; },
        set: function (f, X) {
          var o = f.predicting ? f.g : f.ex;
          if (f.predicting && o.mode !== 'shift') { o.mode = 'shift'; o.P = s.P0; }
          o.dq = clamp(Math.round(X - DRL.q(ps)), -14, 12);
        },
        key: function (f, dx, dy) {
          var o = f.predicting ? f.g : f.ex;
          if (f.predicting && o.mode !== 'shift') { o.mode = 'shift'; o.P = s.P0; }
          o.dq = clamp(o.dq + (dx || dy), -14, 12); if (f.exploring) f.ex.touched = true;
        } };
      return [dot, crv];
    },
    render: function (f, S, D) {
      var s = f.sol, g = f.g, b = f.base(), ps = f34Psh(s);
      D.line(0, DRL.A / DRL.B, DRL.A, 0, { c: DEM, w: 5, pr: b, op: f.exploring && f.ex.dq ? 0.45 : 1 });
      if (b > 0.9) D.curveLabel('D', dLine(0), [0.62, 0.5, 0.75], { c: DEMT, pref: 'below' });
      D.drop(s.Q0, s.P0, { pr: b, op: 0.7 });
      if (!(f.exploring)) D.dot(s.Q0, s.P0, { c: C.ink, r: 9, pr: b });
      if (b > 0.9 && !f.exploring) D.near(s.Q0, s.P0, 'now', { c: C.ink, size: S.ss, d: 18 });
      D.xval(s.Q0, num(s.Q0), { c: C.soft, size: S.ss, op: b > 0.9 ? 0.9 : 0 });
      D.yval(s.P0, money(s.P0), { c: C.soft, size: S.ss, op: b > 0.9 ? 0.9 : 0 });
      if (f.predicting) {
        if (g.mode === 'shift' && g.dq) {
          D.line(g.dq, DRL.A / DRL.B, DRL.A + g.dq, 0, { c: PLUM, w: 4.5 });
          D.curveLabel('your new D', dLine(g.dq), [0.72, 0.6, 0.85], { c: PLUM, size: S.ss });
        }
        if (!g.mode) {
          D.near(DRL.q(ps), ps, 'drag to shift D', { c: PLUM, size: S.ss, d: 22 });
        }
        return;
      }
      var an = f.t('ans'), tg = f.t('tag');
      if (f.ghostOn()) {
        if (g.mode === 'shift' && g.dq) D.line(g.dq, DRL.A / DRL.B, DRL.A + g.dq, 0, { c: PLUM, w: 3, dash: '4 7', op: 0.6 * f.gOp(), reg: false });
        if (g.mode) { D.ghost(DRL.q(g.P, g.dq), g.P, { op: f.gOp() }); youTag(f, D, DRL.q(g.P, g.dq), g.P); }
      }
      if (f.exploring) {
        var e = f.ex;
        if (e.dq) { D.line(e.dq, DRL.A / DRL.B, DRL.A + e.dq, 0, { c: DEM, w: 5 }); D.curveLabel(e.dq > 0 ? 'D shifted right' : 'D shifted left', dLine(e.dq), [0.75, 0.62, 0.86], { c: DEMT, size: S.ls }); }
        D.drop(DRL.q(e.P, e.dq), e.P, { op: 0.8 });
        D.xval(DRL.q(e.P, e.dq), num(DRL.q(e.P, e.dq)), { c: VAL });
        return;
      }
      if (s.kind === 'movement') {
        var Pm = lerp(s.P0, s.P1, an), Qm = DRL.q(Pm);
        if (an > 0) {
          D.arrow(s.Q0, s.P0, Qm, Pm, { c: C.gold, w: 4.5 });
          D.dot(Qm, Pm, { c: C.ink, r: 10 });
          if (an > 0.95) { D.drop(s.Q1, s.P1, { op: 0.8 }); D.near(s.Q1, s.P1, money(s.P1) + ', ' + num(s.Q1) + ' units', { c: VAL, d: 22 }); }
        }
        if (tg > 0) D.label('movement along D', [{ x: S.x1 - 4, y: S.y1 + 20, anchor: 'end' }], { c: C.tGold, op: tg, size: S.fs, prio: 0, fixed: true });
      } else {
        var dq = s.dq * an;
        if (an > 0) {
          D.line(dq, DRL.A / DRL.B, DRL.A + dq, 0, { c: DEM, w: 5 });
          D.arrow(s.Q0, s.P0, s.Q0 + dq, s.P0, { c: C.gold, w: 4.5 });
          D.dot(s.Q0 + dq, s.P0, { c: C.ink, r: 10 });
          if (an > 0.95) D.curveLabel('D′', dLine(s.dq), [0.75, 0.62, 0.86], { c: DEMT });
        }
        if (tg > 0) D.label('the whole curve shifts ' + (s.sc.dir > 0 ? 'right' : 'left'), [{ x: S.x1 - 4, y: S.y1 + 20, anchor: 'end' }], { c: C.tGold, op: tg, size: S.fs, prio: 0, fixed: true });
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['ans', 350, 1300], ['tag', 1650, 500]]; },
    verdict: function (f) {
      var s = f.sol, g = f.g;
      var you = g.mode === 'move' ? 'movement' : g.mode === 'shift' ? 'shift' : '-';
      var youDir = g.mode === 'move' ? (g.P > s.P0 ? 'up' : 'down') + ' to ' + money(g.P) : g.mode === 'shift' ? (g.dq > 0 ? 'right' : 'left') : '-';
      var ansDir = s.kind === 'movement' ? (s.P1 > s.P0 ? 'up' : 'down') + ' to ' + money(s.P1) + ', ' + num(s.Q1) + ' units' : (s.sc.dir > 0 ? 'right' : 'left');
      return {
        rows: [['What happens', you, s.kind === 'movement' ? 'movement along D' : 'shift of D'], ['Which way', youDir, ansDir]],
        why: Kit.rich(s.sc.why) + ' The demand curve holds income, other prices, tastes and the number of buyers fixed; only ' + PX + ' itself moves her along it.'
      };
    },
    explore: {
      init: function (f) { var s = f.sol; f.ex.P = s.P1; f.ex.dq = s.kind === 'shift' ? s.dq : 0; },
      hint: 'Both handles work now. Slide the dot to change ' + PX + ' (a movement), or drag the curve (anything else changing). Then try another scenario.',
      controls: [],
      readout: function (f) {
        var e = f.ex, q = DRL.q(e.P, e.dq);
        return 'At ' + PX + ' = <b>' + money(e.P) + '</b> she buys <b>' + num(q) + '</b>. ' +
          (e.dq ? 'The curve has shifted ' + (e.dq > 0 ? 'right' : 'left') + ' by ' + Math.abs(e.dq) + ': at every price she buys ' + Math.abs(e.dq) + ' ' + (e.dq > 0 ? 'more' : 'fewer') + ' units.' : 'The curve is where it started.');
      }
    }
  };

  /* =====================================================================
     3.5  Cross-price effects: substitutes and complements
     ===================================================================== */
  var CR = M.cross;
  function relText(p) {
    return p.rel === 'sub' ? 'X and Y are <b>substitutes</b> for her, like Pepsi and Coke.' : 'X and Y are <b>complements</b> for her, like coffee and milk.';
  }
  function shareEq(p) { return '<span class="nw">s = 0.5 ' + (p.rel === 'sub' ? '+' : '-') + ' 0.06 (' + PY + ' - 4)</span>'; }
  var f35 = {
    key: 'f35', num: '3.4', topic: 'Cross-price and demand function explorer', short: 'Substitutes or complements', model: CR,
    axes: { xtitle: 'Quantity of X', ytitle: 'Price of X ($)' }, aspect: 0.74,
    question: function (f) { var p = f.p; return PY + ' ' + (p.Py1 > p.Py0 ? 'rises' : 'falls') + ' from ' + money(p.Py0) + ' to ' + money(p.Py1) + '. Where does her demand curve for X go?'; },
    setup: function (f) {
      var p = f.p, s = f.sol;
      return relText(p) + ' Income <b>' + money(p.I) + '</b>, ' + PX + ' = <b>' + money(p.Px) + '</b>. She spends a share ' + shareEq(p) + ' of her income on X, so <span class="nw">X* = s I / ' + PX + '</span>' +
        '. At ' + PY + ' = ' + money(p.Py0) + ', s = ' + num(s.s0, 2) + ' and she buys <b>' + num(s.X0, 2) + '</b>: the blue curve.';
    },
    steps: [{ kind: 'drag', label: 'Her new demand curve', prompt: 'Drag the plum curve left or right to where it sits at the new ' + PY + '.',
      check: function (f) { return Math.abs(f.g.x - f.sol.X0) >= 0.5 ? true : 'Drag it: that is still the old curve.'; } }],
    kbdHint: 'Keyboard: left and right arrows shift the curve, Enter confirms.',
    initGuess: function (f) { return { x: f.sol.X0 }; },
    handles: function (f, S) {
      var g = f.g, p = f.p, s = f.sol, X = f.dom.X;
      if (f.predicting) return [{ x: g.x, y: p.Px, grip: 'h', step: 0, active: !f.done[0], sh: true,
        tag: function (f) { return 'X = ' + fixed(f.g.x, 1) + ' at P_X = ' + dol(f.p.Px); },
        set: function (f, Xv) { f.g.x = clamp(snapTo(Xv, 0.5), 1, X - 1); }, key: function (f, dx, dy) { f.g.x = clamp(f.g.x + 0.5 * (dx || dy), 1, X - 1); } }];
      if (!f.exploring) return [];
      return [{ x: s.X1, y: p.Px, c: C.ink, grip: 'v', active: true, sh: true,
        tag: function (f) { return 'P_X = ' + dol(f.p.Px) + '\nX* = ' + fixed(f.sol.X1, 2); },
        set: function (f, Xv, Y) { f.p.Px = clamp(Math.round(Y * 4) / 4, f35.pxmin(f), f.dom.Y - 0.25); },
        key: function (f, dx, dy) { f.p.Px = clamp(f.p.Px + 0.25 * (dy || dx), f35.pxmin(f), f.dom.Y - 0.25); f.ex.touched = true; f.resolve(); } }];
    },
    pxmin: function (f) { return Math.max(0.5, Math.ceil(Math.max(f.sol.k0, f.sol.k1) / (0.96 * f.dom.X) * 4) / 4); },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, b = f.base(), X = f.dom.X, P = f.dom.Y;
      var dem = function (k) { return function (x) { return k / x; }; };
      D.line(0, p.Px, X, p.Px, { c: C.soft, w: 2, dash: '4 7', op: 0.8 * b, layer: 'under' });
      D.fn(dem(s.k0), s.k0 / P, X, { c: DEM, w: 5, pr: b, op: f.truth ? 0.5 : 1, dash: f.truth ? '10 8' : null });
      if (b > 0.9) D.curveLabel('D at ' + 'P_Y' + ' = ' + money(p.Py0), dem(s.k0), [0.62, 0.75, 0.5, 0.86], { c: DEMT, size: S.ls, op: f.truth ? 0.75 : 1 });
      if (!f.exploring) D.dot(s.X0, p.Px, { c: C.ink, r: 9, pr: b });
      if (b > 0.9 && !(f.exploring && busy(f, function (h) { return h.sh; }))) D.label('P_X = ' + money(p.Px), [{ x: S.x1 - 4, y: S.y(p.Px) - 10, anchor: 'end' }, { x: S.x1 - 4, y: S.y(p.Px) + 26, anchor: 'end' }], { c: C.soft, size: S.ss });
      if (f.predicting) {
        if (Math.abs(g.x - s.X0) > 0.01) {
          D.fn(dem(p.Px * g.x), p.Px * g.x / P, X, { c: PLUM, w: 4.5 });
          D.curveLabel('yours', dem(p.Px * g.x), [0.3, 0.2, 0.42], { c: PLUM, size: S.ss });
        }
        if (!busy(f, function (h) { return h.sh; })) D.xval(g.x, num(g.x, 1), { c: PLUM, size: S.ss });
        return;
      }
      var sh = f.t('shift'), vl = f.t('vals');
      if (f.ghostOn()) {
        D.fn(dem(p.Px * g.x), p.Px * g.x / P, X, { c: PLUM, w: 3, dash: '4 7', op: 0.6 * f.gOp(), reg: false });
        D.ghost(g.x, p.Px, { op: f.gOp() }); youTag(f, D, g.x, p.Px);
      }
      var k = f.exploring ? s.k1 : lerp(s.k0, s.k1, sh), xq = k / p.Px;
      if (sh > 0) {
        D.fn(dem(k), k / P, X, { c: DEM, w: 5 });
        D.dot(xq, p.Px, { c: C.ink, r: 10 });
        if (!f.exploring && Math.abs(s.X1 - s.X0) > 0.3) D.arrowP(S.x(s.X0), S.y(p.Px) - 18, S.x(lerp(s.X0, s.X1, sh)), S.y(p.Px) - 18, { c: C.gold, w: 4 });
        if (sh > 0.9) D.curveLabel('D′ at P_Y = ' + money(p.Py1), dem(s.k1), [0.42, 0.3, 0.55, 0.2], { c: DEMT, size: S.ls, pref: s.dir > 0 ? 'aboveOnly' : 'below' });
      }
      if (vl > 0 && !busy(f, function (h) { return h.sh; })) D.xval(xq, 'X* = ' + num(xq, 2), { c: VAL, op: vl, anchor: s.dir > 0 ? 'start' : 'end', dx: s.dir > 0 ? 8 : -8 });
    },
    reveal: function () { return [['ghost', 0, 400], ['shift', 350, 1300], ['vals', 1600, 500]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, dw = function (v) { return Math.abs(v) < 1e-9 ? 'no shift' : v > 0 ? 'right' : 'left'; };
      var dPy = p.Py1 - p.Py0, pctX = Math.round((s.X1 / s.X0 - 1) * 100);
      var reason = p.rel === 'sub'
        ? (dPy > 0 ? 'A dearer substitute pushes her toward X' : 'A cheaper substitute pulls her away from X')
        : (dPy > 0 ? 'A dearer complement makes the pair costlier, so she wants less X' : 'A cheaper complement makes the pair cheaper, so she wants more X');
      return {
        rows: [['Quantity at ' + money(p.Px), num(g.x, 1), num(s.X1, 2)], ['Demand shifts', dw(g.x - s.X0), dw(s.X1 - s.X0)]],
        why: 'At ' + PY + ' = ' + money(p.Py1) + ' her share on X is ' + num(s.s1, 2) + ' instead of ' + num(s.s0, 2) + ', so at every ' + PX + ' she buys ' + Math.abs(pctX) + '% ' + (pctX > 0 ? 'more' : 'less') +
          ': at ' + money(p.Px) + ', X* = ' + num(s.s1, 2) + ' x ' + num(p.I) + ' / ' + num(p.Px, 2) + ' = <b>' + num(s.X1, 2) + '</b>. ' + reason + ', so her demand curve for X shifts <b>' + s.shift + '</b>. ' +
          PY + ' is on neither axis, so it shifts the curve; ' + PX + ' only moves her along it.'
      };
    },
    explore: {
      hint: 'Step ' + PY + ' to shift the curve, or drag the black point (or step ' + PX + ') to move along it. Switch to the other relationship and the shift reverses.',
      controls: function (f) {
        return [
          { kind: 'stepper', label: 'P_Y', get: function (f) { return f.p.Py1; }, set: function (f, v) { f.p.Py1 = v; }, step: 1, min: 1, max: 8, fmt: money, dur: 400 },
          { kind: 'stepper', label: 'P_X', get: function (f) { return f.p.Px; }, set: function (f, v) { f.p.Px = v; }, step: 0.5, min: f35.pxmin(f), max: f.dom.Y - 0.5, fmt: money, dur: 400 },
          { kind: 'seg', label: 'X and Y are', options: [['sub', 'Substitutes'], ['comp', 'Complements']], get: function (f) { return f.p.rel; }, set: function (f, v) { f.p.rel = v; } }
        ];
      },
      readout: function (f) {
        var p = f.p, s = f.sol;
        var eff = Math.abs(s.k1 - s.k0) < 1e-9 ? 'No shift: ' + PY + ' is back at ' + money(p.Py0) + '.' : 'The curve sits <b>' + s.shift + '</b> of where it started.';
        return PY + ' = ' + money(p.Py1) + ': s = <b>' + num(s.s1, 2) + '</b>, X* = ' + num(s.s1, 2) + ' x ' + num(p.I) + ' / ' + num(p.Px, 2) + ' = <b>' + num(s.X1, 2) + '</b>. ' + eff;
      }
    }
  };

  /* =====================================================================
     3.6  The full story: normal, ordinary inferior and Giffen (explore-first, SWITCHOVER rule 4).
     The chapter's three decompositions of a price fall (Figs 3.5, 3.6, 3.7) on one figure: nothing to
     guess, the point is to compare how SE and IE add up. Arrows sit on separate rows so a backward IE
     (inferior, Giffen) never hides the SE.
     ===================================================================== */
  var FU = M.full;
  function dpOf(v) { return Math.abs(v * 10 - Math.round(v * 10)) < 1e-6 ? (Math.abs(v - Math.round(v)) < 1e-6 ? 0 : 1) : 2; }
  function sg(v) { return signed(v, dpOf(+v.toFixed(2))); }
  function f36Arrows(D, S, xa, xc, xb, s, op) {
    var base = S.y0 - (S.narrow ? 16 : 20), gap = S.narrow ? 30 : 34, size = S.ls;
    var put = function (x1, x2, row, col, tcol, txt) {
      var y = base - row * gap;
      D.arrowP(S.x(x1), y, S.x(x2), y, { c: col, w: 5, head: 12, op: op });
      var w = Kit.tw(txt, size), right = x2 > x1, tx = right ? Math.max(S.x(x1), S.x(x2)) + 10 : Math.min(S.x(x1), S.x(x2)) - 10;
      var a = right ? 'start' : 'end';
      if (right && tx + w > S.x1) { tx = Math.min(S.x(x1), S.x(x2)) - 10; a = 'end'; }
      if (!right && tx - w < S.x0) { tx = Math.max(S.x(x1), S.x(x2)) + 10; a = 'start'; }
      D.label(txt, [{ x: tx, y: y + 6, anchor: a }], { c: tcol, size: size, op: op, prio: 0, fixed: true });
    };
    put(xa, xc, 0, IC, ICT, 'SE ' + sg(s.SE));
    put(xc, xb, 1, NB, NBT, 'IE ' + sg(s.IE));
    put(xa, xb, 2, C.ink, C.ink, 'total ' + sg(s.TE));
  }
  function f36Why(s) {
    var k = s.k;
    if (s.type === 'normal') return 'Both effects are positive, so they reinforce: SE ' + sg(s.SE) + ' + IE ' + sg(s.IE) + ' = ' + sg(s.TE) + ' rides. Rides are a normal good for Maria, and her demand curve slopes down.';
    if (s.type === 'inferior') return 'The income effect works against the substitution effect, but it is smaller (|SE| &gt; |IE|): ' + sg(s.SE) + ' ' + sg(s.IE) + ' = ' + sg(s.TE) + ' bus rides. Bus rides are an ordinary inferior good for Jordan; he still rides more when the fare falls, so his demand curve slopes down.';
    return 'The income effect works against the substitution effect and is larger (|IE| &gt; |SE|): ' + sg(s.SE) + ' ' + sg(s.IE) + ' = ' + sg(s.TE) + ' lb. Rice is a Giffen good for this family: it buys less rice at the lower price, so its demand curve slopes up. That needs a strongly inferior good that takes a large share of a poor household\'s budget (rice was ' + money(k.P0 * k.A[0]) + ' of ' + money(k.I) + ').';
  }
  var f36 = {
    key: 'f36', num: '3.6', book: 'Textbook Figs 3.5 to 3.7', topic: 'Normal, inferior and Giffen goods', short: 'Normal, inferior, Giffen', model: FU,
    axes: function (f) { var k = FU.FULL[f.p.c]; return { xtitle: k.xtitle, ytitle: k.ytitle }; }, aspect: 0.86,
    exploreFirst: true,
    question: 'A price falls. How do the substitution and income effects add up for a normal, an ordinary inferior and a Giffen good?',
    // the switch below changes the good without a new round, so the setup stays general and the readout carries the case
    setup: function () {
      return 'In each case a price falls. A is the old choice on U1, B the new one on U2, and C, on U1 at the new prices, splits the move: ' +
        '<b>SE = X<sub>C</sub> - X<sub>A</sub></b> (along U1) and <b>IE = X<sub>B</sub> - X<sub>C</sub></b> (to U2). Normal is Maria\'s rides (Example 3.2, her Cobb-Douglas curves); ' +
        'ordinary inferior is Jordan\'s bus rides and Giffen is rice for a poor household (Figures 3.6 and 3.7). As in the textbook, those two sets of indifference curves are illustrative, drawn to reproduce its bundles.';
    },
    steps: [],
    hover: { snap: 0.1, value: function (f, x, y) { var k = FU.FULL[f.p.c]; return 'costs ' + money(k.P1 * x + k.Py * y) + ' at the new prices'; } },
    initGuess: function () { return {}; },
    handles: function () { return []; },
    render: function (f, S, D) {
      var s = f.sol, k = s.k, b = f.base(), X = f.dom.X, A = k.A, Cc = k.C, B = k.B;
      D.line(0, s.yI, s.xI0, 0, { c: CB, w: 4.5, pr: b });
      D.line(0, s.yI, s.xI1, 0, { c: NB, w: 4.5, pr: b });
      D.line(0, k.Mc / k.Py, k.Mc / k.P1, 0, { c: IC, w: 4, dash: '12 8', pr: b });
      D.fn(s.u1, 0.05, X, { c: IC, w: 4.5, pr: b });
      D.fn(s.u2, 0.05, X, { c: IC, w: 4.5, pr: b });
      if (b > 0.9) {
        if (f.p.c === 'normal') {
          D.curveLabel('U1', s.u1, [0.9, 0.82, 0.96, 0.7, 0.1, 0.05], { c: ICT, pref: 'belowOnly' });
          D.curveLabel('U2', s.u2, [0.9, 0.82, 0.96, 0.7, 0.15], { c: ICT, pref: 'aboveOnly' });
        } else {
          // the two curves run close together low down: name them near the top, U1 left of the left one, U2 right of the right one
          [[s.u1, 'U1', -1, 0.86], [s.u2, 'U2', 1, 0.8]].forEach(function (q) {
            var yT = q[3] * f.dom.Y, lo = 0.05, hi = X;
            for (var i = 0; i < 60; i++) { var m = (lo + hi) / 2; if (q[0](m) > yT) lo = m; else hi = m; }
            var px = S.x(lo) + q[2] * 10;
            if (q[2] < 0 && px - S.x0 < 34) {   // no room left of U1 at the top (Jordan): name it where it meets the X axis instead
              var a = 0.05, z = X; for (var j = 0; j < 60; j++) { var mm = (a + z) / 2; if (q[0](mm) > 0.02 * f.dom.Y) a = mm; else z = mm; }
              D.label(q[1], [{ x: S.x(a) + 8, y: S.y(0) - 12, anchor: 'start' }], { c: ICT, fixed: true, prio: 0 });
            } else D.label(q[1], [{ x: px, y: S.y(yT) + 6, anchor: q[2] < 0 ? 'end' : 'start' }], { c: ICT, fixed: true, prio: 0 });
          });
        }
        // Jordan's and the rice budget lines are steep and close together: no room to name them on the plot without
        // sitting a name beside the wrong line, so those two cases name the lines in the readout (a key) instead
        if (f.p.c === 'normal' && !S.narrow) {
          segLabel(D, 'old, ' + money(k.P0), 0, s.yI, s.xI0, 0, [0.62, 0.5, 0.75, 0.3], { c: CBT, size: S.ls, pref: 'below' });
          segLabel(D, 'new, ' + money(k.P1), 0, s.yI, s.xI1, 0, [0.35, 0.22, 0.5], { c: NBT, size: S.ls });
          segLabel(D, 'compensated', 0, k.Mc / k.Py, k.Mc / k.P1, 0, [0.12, 0.22, 0.06, 0.3], { c: ICT, size: S.ss, pref: 'below', ring: 50 });
        }
      }
      [[A, CB, CBT, 'A'], [Cc, IC, ICT, 'C'], [B, NB, NBT, 'B']].forEach(function (q) {
        D.drop(q[0][0], q[0][1], { y: false, pr: b, op: 0.7 });
        D.dot(q[0][0], q[0][1], { c: q[1], r: 9, pr: b });
        if (b > 0.5) D.near(q[0][0], q[0][1], q[3], { c: q[2], size: S.fs, d: 16 });
      });
      if (b > 0.9) f36Arrows(D, S, A[0], Cc[0], B[0], s, Kit.seg(b, 0.9, 1));
    },
    reveal: function () { return []; },
    verdict: function () { return { why: 'A price fall: the substitution effect is always positive; the income effect is positive for a normal good and negative for an inferior one, and only for a Giffen good is it bigger than the substitution effect.' }; },
    explore: {
      hint: 'Switch between the three goods. The substitution effect (A to C, along U1) always raises the quantity when the price falls; the income effect (C to B) is what differs.',
      controls: [{ kind: 'seg', label: 'Good', options: [['normal', 'Normal: Maria\'s rides'], ['inferior', 'Inferior: Jordan\'s bus rides'], ['giffen', 'Giffen: rice']],
        get: function (f) { return f.p.c; }, set: function (f, v) { f.p.c = v; f.resolve(true); } }],
      readout: function (f) {
        var s = f.sol, k = s.k;
        var key = f.p.c === 'normal' && !f.S.narrow ? '' : '<br><span class="c-blue">Blue line</span>: old price, ' + money(k.P0) + '. <span class="c-orange">Orange line</span>: new price, ' + money(k.P1) + '. <span class="c-purple">Dashed</span>: compensated line, new price on U1.<br>';
        return '<b>' + k.name + '</b>, ' + k.good + ' ' + money(k.P0) + ' to ' + money(k.P1) + ': SE <b class="c-purple">' + sg(s.SE) + '</b> (A to C), IE <b class="c-orange">' + sg(s.IE) + '</b> (C to B), total <b>' + sg(s.TE) + '</b>. ' + f36Why(s) + key;
      }
    }
  };

  window.W3FIGS = [f34, f31, f33, f35, f32, f36];
})();
